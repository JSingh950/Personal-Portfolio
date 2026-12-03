import { createPetSprite } from './pet-sprite.js?v=cloth-motion';
import { createPetPortrait } from './pet-portrait.js?v=tailored-sprite';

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
  let mouthTimer;
  let speaking = false;
  let pose = {};
  let mouth = false;
  const render = () => draw({ ...pose, speaking, mouth });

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
        clearMotion();
        render();
        return;
      }
      if (elapsed - lastPaint >= 1000 / 32) {
        pose = sample(Math.max(0, elapsed), Math.max(0, elapsed - 85));
        render();
        lastPaint = elapsed;
      }
      motionFrame = requestAnimationFrame(frame);
    }
    motionFrame = requestAnimationFrame(frame);
  }

  function wave() {
    const lift = (ms) => smooth(ms / 310) * (1 - smooth((ms - 1010) / 350));
    animate(1480, (ms, delayed) => {
      const raised = lift(ms);
      const flick = Math.sin((ms - 300) / 62);
      return {
        waveAngle: canvas.height === 90
          ? (raised > .13 ? 2.25 * (1 - raised) + .19 * flick * raised : null)
          : (raised > .08 ? (2.94 + .22 * flick) * raised : null),
        sway: -2 * raised,
        bob: -raised,
        fabric: 3 * (raised - lift(delayed)) + 1.35 * lift(delayed) * Math.sin((delayed - 300) / 62)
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

  function setOpen(open) {
    clearTimeout(greetingTimer);
    bubble.hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
    if (!open) audio.pause();
  }

  function setSpeaking(active) {
    speaking = active;
    clearInterval(mouthTimer);
    mouth = false;
    if (active && !reducedMotion.matches) {
      mouthTimer = setInterval(() => {
        if (document.hidden) return;
        mouth = !mouth;
        render();
      }, 150);
    }
    render();
    play.textContent = active ? 'Stop greeting' : 'Play greeting';
  }

  trigger.addEventListener('click', () => {
    setOpen(bubble.hidden);
    if (!bubble.hidden) wave();
  });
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
  audio.addEventListener('ended', () => setSpeaking(false));
  play.addEventListener('click', async () => {
    if (!audio.paused) {
      audio.pause();
      return;
    }
    clearTimeout(greetingTimer);
    status.textContent = '';
    audio.currentTime = 0;
    try {
      await audio.play();
    } catch {
      if (!bubble.hidden) status.textContent = 'Audio couldn’t play. The greeting is shown above.';
    }
  });

  reducedMotion.addEventListener('change', () => {
    clearMotion();
    setSpeaking(speaking);
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    clearMotion();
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
      shiftStance();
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
      const response = await fetch(source, { method: 'HEAD' }).catch(() => null);
      if (!response?.ok || !response.headers.get('content-type')?.startsWith('audio/')) continue;
      audio.preload = 'none';
      audio.src = source;
      play.hidden = false;
      return;
    }
  }
  loadGreeting();
})();
