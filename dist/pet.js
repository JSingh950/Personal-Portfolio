import { createPetSprite } from './pet-sprite.js?v=cloth-motion';
import { createPetPortrait } from './pet-portrait.js?v=connected-wave';
import { createPetAtlas } from './pet-atlas.js?v=gentle-wave';
import { clipFrame, clips, sampleClip, smooth } from './pet-poses.js?v=gentle-wave';

(async () => {
  const pet = document.querySelector('.site-pet');
  const bubble = pet.querySelector('.pet-bubble');
  const trigger = pet.querySelector('.pet-trigger');
  const play = pet.querySelector('.pet-play');
  const close = pet.querySelector('.pet-close');
  const status = pet.querySelector('.pet-status');
  const audio = new Audio();
  let greetingTimer;
  const canvas = pet.querySelector('canvas');
  const atlas = await createPetAtlas(canvas).catch(() => null);
  const draw = atlas ? null : await createPetPortrait(canvas).catch(() => {
    canvas.width = 84;
    canvas.height = 90;
    return createPetSprite(canvas);
  });
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let motionFrame;
  let mouthFrame;
  let voiceLevels;
  let speaking = false;
  let autoGreeting = false;
  let pose = {};
  let frame = null;
  let mouth = 0;
  let voiceLevel = 0;
  let position = 0;
  function render() {
    if (atlas) {
      atlas(frame ?? { row: clips.speech.row, column: mouth }, mouth);
      return;
    }
    draw({
      ...pose,
      waveAngle: canvas.height === 90 ? pose.fallbackWaveAngle : pose.waveAngle,
      speaking: speaking && mouth > 0,
      mouth
    });
  }

  function moveTo(distance) {
    position = Math.min(distance, travelLimit());
    pet.style.transform = `translateX(${-position}px)`;
  }

  function travelLimit() {
    return Math.max(0, Math.min(124, innerWidth - 270, innerWidth * .2));
  }

  function clearMotion() {
    cancelAnimationFrame(motionFrame);
    motionFrame = undefined;
    pose = {};
    frame = null;
  }

  function animate(clipName, travel) {
    const { duration } = clips[clipName];
    if (reducedMotion.matches || document.hidden) return;
    clearMotion();
    const start = performance.now();
    let lastPaint = -Infinity;
    function tick(now) {
      const elapsed = now - start;
      if (elapsed >= duration || document.hidden) {
        if (!document.hidden && travel) moveTo(travel(1));
        clearMotion();
        render();
        return;
      }
      if (elapsed - lastPaint >= 1000 / 42) {
        const time = Math.max(0, elapsed);
        pose = sampleClip(clipName, time);
        frame = clipFrame(clipName, time);
        if (travel) {
          pose.distance = travel(time / duration);
          moveTo(pose.distance);
        }
        render();
        lastPaint = elapsed;
      }
      motionFrame = requestAnimationFrame(tick);
    }
    motionFrame = requestAnimationFrame(tick);
  }

  function wave() {
    animate('wave');
  }

  function shiftStance() {
    animate('stance');
  }

  function walk() {
    const limit = travelLimit();
    if (limit < 12) {
      shiftStance();
      return;
    }
    const from = position;
    const to = from > limit / 2 ? 0 : limit;
    animate(to > from ? 'walk-left' : 'walk-right', progress => from + (to - from) * smooth(progress));
  }

  function setOpen(open) {
    clearTimeout(greetingTimer);
    bubble.hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
    if (!open) audio.pause();
  }

  async function measureVoice(blob) {
    const AudioDecoder = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!AudioDecoder) return;
    try {
      const decoder = new AudioDecoder(1, 1, 22050);
      const buffer = await decoder.decodeAudioData(await blob.arrayBuffer());
      const signal = buffer.getChannelData(0);
      const windowSize = Math.round(buffer.sampleRate / 40);
      voiceLevels = new Float32Array(Math.ceil(signal.length / windowSize));
      for (let i = 0; i < voiceLevels.length; i += 1) {
        const start = i * windowSize;
        const end = Math.min(signal.length, start + windowSize);
        let energy = 0;
        for (let j = start; j < end; j += 1) energy += signal[j] ** 2;
        voiceLevels[i] = Math.sqrt(energy / (end - start));
      }
    } catch {
      // Playback remains independent of the mouth animation.
    }
  }

  function animateMouth() {
    if (!speaking || document.hidden || reducedMotion.matches) return;
    const level = voiceLevels?.[Math.floor(audio.currentTime * 40)] ?? 0;
    const weight = level > voiceLevel ? .72 : .33;
    voiceLevel += (level - voiceLevel) * weight;
    const next = voiceLevel > .105 ? 2 : voiceLevel > .03 ? 1 : 0;
    if (next !== mouth) {
      mouth = next;
      render();
    }
    mouthFrame = requestAnimationFrame(animateMouth);
  }

  function setSpeaking(active) {
    speaking = active;
    if (active) {
      if (pose.distance !== undefined) clearMotion();
      setOpen(true);
    }
    cancelAnimationFrame(mouthFrame);
    mouth = 0;
    voiceLevel = 0;
    if (active) animateMouth();
    render();
    play.textContent = active ? 'Stop greeting' : 'Play greeting';
  }

  trigger.addEventListener('click', () => {
    setOpen(bubble.hidden);
    if (!bubble.hidden) wave();
  });
  window.addEventListener('resize', () => moveTo(Math.min(position, travelLimit())), { passive: true });
  close.addEventListener('click', () => {
    setOpen(false);
    trigger.focus();
  });
  pet.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !bubble.hidden) close.click();
  });
  pet.addEventListener('focusin', () => clearTimeout(greetingTimer));
  audio.addEventListener('playing', () => setSpeaking(true));
  audio.addEventListener('pause', () => setSpeaking(false));
  audio.addEventListener('ended', () => {
    setSpeaking(false);
    if (autoGreeting && !pet.contains(document.activeElement)) {
      greetingTimer = setTimeout(() => setOpen(false), 3200);
    }
    autoGreeting = false;
  });
  async function playGreeting(automatic = false) {
    autoGreeting = automatic;
    if (!audio.paused) {
      audio.pause();
      return;
    }
    status.textContent = '';
    audio.currentTime = 0;
    try {
      await audio.play();
    } catch (error) {
      autoGreeting = false;
      if (!bubble.hidden && (!automatic || error.name !== 'NotAllowedError')) {
        status.textContent = 'Audio couldn’t play. The greeting is shown above.';
      }
    }
  }
  play.addEventListener('click', () => playGreeting());

  reducedMotion.addEventListener('change', () => {
    clearMotion();
    if (reducedMotion.matches) moveTo(0);
    setSpeaking(speaking);
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      if (speaking) animateMouth();
      return;
    }
    clearMotion();
    cancelAnimationFrame(mouthFrame);
    mouth = 0;
    render();
  });

  render();
  pet.hidden = false;
  let idleBeat = 0;
  setInterval(() => {
    if (document.hidden || reducedMotion.matches || motionFrame !== undefined) return;
    idleBeat += 1;
    if (speaking) return;
    if (idleBeat % 4 === 0) {
      wave();
      return;
    }
    if (idleBeat % 3 === 0) {
      if (bubble.hidden) walk();
      else shiftStance();
    } else {
      animate('idle');
    }
  }, 3700);
  let firstVisit = true;
  try {
    firstVisit = sessionStorage.getItem('byte-greeted') !== 'true';
    sessionStorage.setItem('byte-greeted', 'true');
  } catch {}
  if (firstVisit) {
    setOpen(true);
    wave();
    greetingTimer = setTimeout(() => setOpen(false), 10000);
  }

  // Prefer the ElevenLabs recording when available, then use the sample.
  async function loadGreeting() {
    const sources = ['assets/byte-greeting.mp3', 'assets/byte-greeting-sample.m4a'];
    for (const source of sources) {
      const response = await fetch(source).catch(() => null);
      if (!response?.ok || !response.headers.get('content-type')?.startsWith('audio/')) continue;
      const blob = await response.blob();
      audio.src = URL.createObjectURL(blob);
      measureVoice(blob);
      play.hidden = false;
      if (firstVisit && !bubble.hidden) playGreeting(true);
      return;
    }
  }
  loadGreeting();
})();
