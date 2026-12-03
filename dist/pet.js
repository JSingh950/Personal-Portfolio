import { createPetSprite } from './pet-sprite.js';

(() => {
  const pet = document.querySelector('.site-pet');
  const bubble = pet.querySelector('.pet-bubble');
  const trigger = pet.querySelector('.pet-trigger');
  const play = pet.querySelector('.pet-play');
  const close = pet.querySelector('.pet-close');
  const status = pet.querySelector('.pet-status');
  const audio = new Audio();
  let greetingTimer;
  const draw = createPetSprite(pet.querySelector('canvas'));
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let waveTimers = [];
  let speaking = false;
  let arm = 0;
  const render = (pose = {}) => draw({ arm, speaking, ...pose });

  function wave() {
    if (reducedMotion.matches || document.hidden) return;
    waveTimers.forEach(clearTimeout);
    waveTimers = [1, 2, 1, 2, 0].map((pose, index) =>
      setTimeout(() => {
        arm = pose;
        render();
      }, index * 170)
    );
  }

  function setOpen(open) {
    clearTimeout(greetingTimer);
    bubble.hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
    if (!open) audio.pause();
  }

  function setSpeaking(active) {
    speaking = active;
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

  render();
  pet.hidden = false;
  let idleBeat = 0;
  setInterval(() => {
    if (document.hidden || reducedMotion.matches || arm) return;
    idleBeat += 1;
    if (idleBeat % 4 === 0 && !speaking) {
      wave();
      return;
    }
    render({ blink: true, step: idleBeat % 2 });
    setTimeout(() => render(), 180);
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
