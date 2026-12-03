(() => {
  const pet = document.querySelector('.site-pet');
  const bubble = pet.querySelector('.pet-bubble');
  const trigger = pet.querySelector('.pet-trigger');
  const play = pet.querySelector('.pet-play');
  const close = pet.querySelector('.pet-close');
  const status = pet.querySelector('.pet-status');
  const audio = new Audio();
  const voiceUrl = 'assets/byte-greeting.mp3';
  let greetingTimer;
  let waveTimer;

  function wave() {
    clearTimeout(waveTimer);
    pet.classList.add('pet-wave');
    waveTimer = setTimeout(() => pet.classList.remove('pet-wave'), 1000);
  }

  function setOpen(open) {
    clearTimeout(greetingTimer);
    bubble.hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
    if (!open) audio.pause();
  }

  function setSpeaking(speaking) {
    pet.classList.toggle('pet-talking', speaking);
    play.textContent = speaking ? 'Stop greeting' : 'Play greeting';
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

  pet.hidden = false;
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

  // Only offer playback when the generated audio is deployed.
  fetch(voiceUrl, { method: 'HEAD' })
    .then(response => {
      if (!response.ok || !response.headers.get('content-type')?.startsWith('audio/')) return;
      audio.preload = 'none';
      audio.src = voiceUrl;
      play.hidden = false;
    })
    .catch(() => {});
})();
