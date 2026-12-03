import { createPetSprite } from './pet-sprite.js?v=cloth-motion';
import { createPetPortrait } from './pet-portrait.js?v=connected-wave';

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
  const draw = await createPetPortrait(canvas).catch(() => {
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
  let mouth = 0;
  let voiceLevel = 0;
  let position = 0;
  const render = () => draw({ ...pose, speaking: speaking && mouth > 0, mouth });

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
  }

  const smooth = (value) => {
    const t = Math.min(1, Math.max(0, value));
    return t * t * (3 - 2 * t);
  };

  function animate(duration, sample) {
    if (reducedMotion.matches || document.hidden) return;
    clearMotion();
    const start = performance.now();
    let lastPaint = -Infinity;
    function frame(now) {
      const elapsed = now - start;
      if (elapsed >= duration || document.hidden) {
        if (!document.hidden) pose = sample(duration, duration);
        if (pose.distance !== undefined) moveTo(pose.distance);
        clearMotion();
        render();
        return;
      }
      if (elapsed - lastPaint >= 1000 / 42) {
        pose = sample(Math.max(0, elapsed), Math.max(0, elapsed - 85));
        if (pose.distance !== undefined) moveTo(pose.distance);
        render();
        lastPaint = elapsed;
      }
      motionFrame = requestAnimationFrame(frame);
    }
    motionFrame = requestAnimationFrame(frame);
  }

  function wave() {
    // Codex greeting cadence: neutral, raised, turned out, then neutral.
    // Ease into each pose while keeping its 140 ms beat and 280 ms settle.
    const beat = 140;
    const lift = (ms) => smooth((ms - beat) / 108) *
      (1 - smooth((ms - 3 * beat) / 172));
    animate(5 * beat, (ms) => {
      const raised = lift(ms);
      const turnedOut = smooth((ms - 2 * beat) / 105);
      const follow = lift(ms - 48);
      return {
        waveAngle: canvas.height === 90
          ? (raised > .13 ? 2.25 * (1 - raised) + .12 * turnedOut : null)
          : (raised > .002 ? (2.52 - .15 * turnedOut) * raised : null),
        wrist: (0.10 - .28 * turnedOut) * raised,
        sway: -.7 * follow,
        bob: -.45 * follow,
        fabric: 2.2 * (raised - follow)
      };
    });
  }

  function shiftStance() {
    animate(1120, (ms, delayed) => {
      const stride = Math.sin(ms / 1030 * 2 * Math.PI);
      const follow = Math.sin(delayed / 1030 * 2 * Math.PI);
      const settle = 1 - smooth((ms - 880) / 150);
      return {
        sway: 5 * stride * settle,
        bob: -1.5 * Math.abs(stride) * settle,
        step: Math.abs(stride) > .55 && settle > .5 ? Math.sign(stride) : 0,
        stride: stride * settle,
        fabric: 4 * (stride - follow) * settle
      };
    });
  }

  function walk() {
    const limit = travelLimit();
    if (limit < 12) {
      shiftStance();
      return;
    }
    const from = position;
    const to = from > limit / 2 ? 0 : limit;
    const direction = Math.sign(to - from);
    const duration = 1650;
    animate(duration, (ms, delayed) => {
      const t = ms / duration;
      const envelope = Math.min(smooth(t * 6), smooth((1 - t) * 6));
      const gait = Math.sin(ms / 270 * Math.PI);
      const trailing = Math.sin(delayed / 270 * Math.PI);
      return {
        distance: from + (to - from) * smooth(t),
        stride: gait * envelope * direction,
        step: Math.abs(gait) > .6 ? Math.sign(gait) * direction : 0,
        bob: -2 * Math.abs(gait) * envelope,
        sway: direction * 2 * envelope,
        fabric: 3.5 * (gait - trailing) * envelope
      };
    });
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
      animate(720, (ms, delayed) => ({
        bob: -1.5 * Math.sin(ms / 720 * Math.PI),
        fabric: 1.8 * Math.sin(delayed / 720 * Math.PI)
      }));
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
