(() => {
  'use strict';
  const body = document.body, story = document.querySelector('.laptop-story');
  const screen = document.querySelector('.screen-ui');
  const canvas = document.querySelector('.scene-canvas');
  const tabs = [...document.querySelectorAll('[data-laptop-tab]')];
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
  panels.forEach(panel => {
    panel.querySelectorAll(':scope > :not(.os-projects), .os-projects > button').forEach((item, index) => {
      item.classList.add('chapter-beat');
      item.style.setProperty('--beat-delay', Math.min(index, 5) * .065);
    });
  });
  const ids = ['about', 'work', 'experience', 'beyond', 'contact'];
  const starts = [.31, .43, .55, .67, .79];
  const names = ['ABOUT', 'PROJECTS', 'EXPERIENCE', 'BEYOND CODE', 'CONNECT'];
  const captions = ['Technical by training.\nHuman at the core.', 'Ideas become useful\nwhen you build them.', 'Different rooms.\nA wider perspective.', 'People make the\nwork meaningful.', 'Good things start\nwith a conversation.'];
  const caption = document.querySelector('#chapter-caption'), chapterNumber = document.querySelector('#chapter-number');
  const count = document.querySelector('#os-page-count');
  const aboutLink = document.querySelector('.site-header a[href="#about"]');
  const annotation = document.querySelector('.chapter-annotation');
  const grid = document.querySelector('.scene-grid');
  const openHint = document.querySelector('.laptop-open-hint');
  let selected = 0, scene, motion, timeline, context, staticMode = true, failed = false, disposed = false;
  let manualTab = null, lastScroll = window.scrollY, resizeFrame, drawFrame, configuring = false;
  let opening = false, openFrame = 0, hoverFrame = 0, wasFinale = false;
  let pointerToX, pointerToY, hoverTo;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  let mobile = window.innerWidth <= 900, lastWidth = window.innerWidth, lastHeight = window.innerHeight;
  const initial = { p:0, x:0, y:0, rx:.24, ry:-.34, rz:-.38, lid:1.53, cx:6.3, cy:8.8, cz:12.6, tx:0, ty:.15,
    highlight:-.1, grid:0, annotations:0, screenPower:0, bootProgress:0, lightSweep:0,
    deckGlow:0, screenGlow:0, hingeGlow:0, latchGlow:0, logoGlow:0, keyWave:0,
    trackGlow:0, cameraGlow:0, flex:0, shadow:0, hover:0, finale:0, float:0, orbit:0, pointerX:0, pointerY:0 };
  const openLid = -.1;
  const reading = { x:0, y:0, rx:0, ry:0, rz:0, cx:.2, cy:4, cz:7.9, tx:0, ty:2.6,
    highlight:0, grid:.2 };
  const finale = { ...reading, cx:.5, cy:5.5, cz:12, ty:1.6, ry:-.1, rz:-.025, highlight:.18, grid:0, annotations:0 };
  const state = { ...initial };
  const clamp = v => Math.max(0, Math.min(1, v));
  const listeners = [];
  function listen(target, name, handler, options) {
    target.addEventListener(name, handler, options);
    listeners.push(() => target.removeEventListener(name, handler, options));
  }
  function selectTab(index, focus = false, animate = false) {
    index = Math.max(0, Math.min(tabs.length - 1, index));
    const oldPanel = panels[selected], moveFocus = oldPanel !== panels[index] && oldPanel.contains(document.activeElement);
    selected = index;
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index)); tab.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
    });
    count.textContent = `${String(index + 1).padStart(2, '0')} / 05`;
    story.dataset.chapter = ids[index];
    if (animate) {
      panels[index].classList.remove('panel-enter');
      void panels[index].offsetWidth;
      panels[index].classList.add('panel-enter');
    }
    if (focus || moveFocus) tabs[index].focus({ preventScroll: true });
  }
  function paint() {
    if (disposed || configuring) return;
    const p = staticMode ? starts[selected] + .035 : state.p;
    if (staticMode) state.p = p;
    else if (motion) {
      const hardware = motion.seek(p);
      state.lid = hardware.lid;
      state.screenPower = hardware.power;
      state.bootProgress = hardware.boot;
      state.lightSweep = hardware.keyLight;
      state.deckGlow = hardware.deckGlow;
      state.screenGlow = hardware.screenGlow;
      state.hingeGlow = hardware.hingeGlow;
      state.latchGlow = hardware.latchGlow;
      state.logoGlow = hardware.logoGlow;
      state.keyWave = hardware.keyWave;
      state.trackGlow = hardware.trackGlow;
      state.cameraGlow = hardware.cameraGlow;
      state.flex = hardware.flex;
      state.shadow = hardware.shadow;
    }
    const ready = staticMode || p >= .31;
    const focused = mobile && ready;
    if (!ready && screen.contains(document.activeElement)) aboutLink.focus({ preventScroll:true });
    body.classList.toggle('screen-focus', focused);
    screen.classList.toggle('is-ready', ready); screen.inert = !ready;
    // The real page crossfades in over the boot mark during the last part
    // of the hinge travel, instead of replacing it in a single frame.
    const screenReveal = staticMode ? 1 : clamp((p - .282) / .028);
    screen.style.opacity = screenReveal * state.screenPower;
    screen.style.setProperty('--screen-power', state.screenPower);
    screen.style.setProperty('--screen-reveal', screenReveal);
    screen.style.setProperty('--boot-progress', state.bootProgress);
    // The glass reflection sweeps across the display as the lid rises
    // through the reading angle, then rests.
    screen.style.setProperty('--glass-sweep', staticMode ? 1 : clamp((p - .235) / .13));
    if (!staticMode && manualTab === null) {
      let index = 0; starts.forEach((value, i) => { if (p >= value) index = i; });
      if (index !== selected) selectTab(index);
    }
    // Chapter crossfade: for a short scroll window around each chapter
    // threshold both panels render, the outgoing sliding left and
    // fading as the incoming arrives from the right. The formula is a
    // pure function of scroll progress, so reversing plays it backwards
    // exactly. Manual tab jumps skip it and use panel-enter instead.
    let chapterDip = 0;
    if (!staticMode && manualTab === null && p >= starts[0]) {
      for (let i = 1; i < starts.length; i++) {
        const t = (p - (starts[i] - .014)) / .028;
        if (t > 0 && t < 1) {
          const eased = t * t * (3 - 2 * t);
          const outgoing = panels[i - 1], incoming = panels[i];
          outgoing.hidden = false; incoming.hidden = false;
          outgoing.style.opacity = Math.max(0, 1 - eased * 1.18);
          outgoing.style.translate = `${-16 * eased}px 0`;
          outgoing.style.zIndex = 1;
          if (!outgoing.contains(document.activeElement)) {
            outgoing.inert = true;
            outgoing.setAttribute('aria-hidden', 'true');
          }
          incoming.style.opacity = Math.max(0, (eased - .14) / .86);
          incoming.style.translate = `${16 * (1 - eased)}px 0`;
          incoming.style.zIndex = 2;
          chapterDip = Math.sin(t * Math.PI);
          break;
        }
      }
    }
    if (!chapterDip) panels.forEach((panel, i) => {
      if (panel.style.opacity || panel.hasAttribute('aria-hidden')) {
        panel.style.opacity = ''; panel.style.translate = ''; panel.style.zIndex = '';
        panel.inert = false; panel.removeAttribute('aria-hidden');
        panel.hidden = i !== selected;
      }
    });
    screen.style.setProperty('--chapter-dip', chapterDip);
    const chapterSpan = (starts[selected + 1] ?? .86) - starts[selected];
    screen.style.setProperty('--chapter-progress',
      staticMode ? 1 : clamp((p - starts[selected]) / chapterSpan));
    const finaleReveal = staticMode ? 0 : clamp((p - .925) / .055);
    const arrivalReveal = staticMode ? 0
      : clamp(p / .045) * (1 - clamp((p - .155) / .045));
    state.float = staticMode ? 0 : Math.sin(p * 46) * .022 * clamp(1 - p / .3);
    state.orbit = staticMode ? 0 : clamp(1 - Math.abs(p - .15) / .07);
    state.finale = staticMode ? 0 : clamp((p - .86) / .14);
    if (finaleReveal > .5) {
      chapterNumber.textContent = '— FINALE';
      caption.textContent = 'Curiosity\nin motion.';
    } else if (!staticMode && p < .2) {
      chapterNumber.textContent = '00 — ARRIVAL';
      caption.textContent = 'A few open tabs.\nA much bigger picture.';
    } else {
      chapterNumber.textContent = `${String(selected + 1).padStart(2, '0')} — ${names[selected]}`;
      caption.textContent = captions[selected];
    }
    if (!staticMode && p > .905 && !wasFinale) { wasFinale = true; scene?.pulseWater?.(); }
    if (p < .85) wasFinale = false;
    caption.style.whiteSpace = 'pre-line';
    // Entrance state is derived from scroll, so reversing restores it exactly.
    const entrance = staticMode || manualTab !== null ? 1 : clamp((p - starts[selected]) / .034);
    annotation.style.opacity = Math.max(
      state.annotations * (.28 + entrance * .72) * (1 - chapterDip * .55),
      finaleReveal * .92,
      arrivalReveal * .9
    );
    annotation.style.translate = `0 ${(1 - Math.max(entrance, arrivalReveal, finaleReveal)) * 7}px`;
    annotation.style.setProperty('--annotation-reveal', entrance);
    panels[selected].style.setProperty('--chapter-reveal', entrance);
    grid.style.opacity = state.grid;
    story.dataset.progress = p.toFixed(3);
    story.dataset.phase = staticMode ? 'static' : p < .1 ? 'arrival' : p < .2 ? 'orbit' : p < .31 ? 'opening' : p < .86 ? 'chapters' : 'finale';
    const canOpen = !staticMode && !!scene && p < .305;
    openHint.hidden = !canOpen;
    openHint.disabled = opening;
    openHint.classList.toggle('is-opening', opening);
    openHint.lastChild.textContent = opening ? 'Opening…' : 'Click the laptop to open';
    story.classList.toggle('laptop-opening', opening);
    if (!canOpen) story.classList.remove('laptop-hover');
    if (scene) scene.update(state, ready, focused, !staticMode);
  }
  function schedulePaint() { cancelAnimationFrame(drawFrame); drawFrame = requestAnimationFrame(paint); }
  function jumpTo(y) {
    const old = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = 'auto';
    window.scrollTo({ top:y, behavior:'instant' });
    document.documentElement.style.scrollBehavior = old; lastScroll = y;
  }
  function goTo(index, focus = false, setHash = false) {
    cancelOpen();
    if (index < 0) {
      manualTab = null;
      if (staticMode) { selectTab(0, focus); paint(); }
      else { jumpTo(0); window.ScrollTrigger.update(); timeline.scrollTrigger.getTween()?.progress(1); timeline.progress(0); paint(); }
    } else {
      manualTab = index; selectTab(index, false, true);
      if (staticMode) paint();
      else {
        const p = starts[index] + .035;
        jumpTo(timeline.scrollTrigger.start + (timeline.scrollTrigger.end - timeline.scrollTrigger.start) * p);
        window.ScrollTrigger.update(); timeline.scrollTrigger.getTween()?.progress(1); timeline.progress(p); paint();
      }
      if (focus) tabs[index].focus({ preventScroll:true });
    }
    if (setHash) history.pushState(null, '', index < 0 ? '#home' : `#${ids[index]}`);
  }
  // Click-to-open glides the real scroll position to the About reading
  // pose, so the camera, Anime.js hinge, boot sequence, and chapter
  // state all stay on the one reversible timeline. Any deliberate scroll
  // input cancels the glide immediately and hands control back.
  function cancelOpen() {
    if (!opening) return;
    opening = false; cancelAnimationFrame(openFrame); paint();
  }
  function openLaptop() {
    if (staticMode || failed || !scene || opening || !timeline?.scrollTrigger) return;
    if (state.p >= .305) return;
    const trigger = timeline.scrollTrigger;
    const targetProgress = starts[0] + .035;
    const targetY = trigger.start + (trigger.end - trigger.start) * targetProgress;
    const fromY = window.scrollY;
    if (Math.abs(targetY - fromY) < 4) return;
    opening = true; manualTab = 0; selectTab(0);
    scene.pulseWater?.(); hoverTo?.(0);
    const distance = Math.abs(targetY - fromY) / Math.max(1, trigger.end - trigger.start);
    const duration = Math.max(1450, Math.min(2200, 750 + distance * 4200));
    const started = performance.now();
    // Wall-clock rAF glide: the opening takes the same time on a slow
    // frame as on a fast one, and cancellation is checked every frame.
    const step = now => {
      if (!opening) return;
      const t = Math.min(1, (now - started) / duration);
      const eased = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      jumpTo(fromY + (targetY - fromY) * eased);
      window.ScrollTrigger.update();
      timeline?.scrollTrigger?.getTween()?.progress(1);
      if (t < 1) { openFrame = requestAnimationFrame(step); return; }
      opening = false;
      history.replaceState(null, '', '#about');
      paint();
    };
    openFrame = requestAnimationFrame(step);
    paint();
  }
  function configure(keepProgress = true) {
    if (disposed) return;
    cancelOpen();
    configuring = true;
    const previous = timeline?.scrollTrigger?.progress ?? state.p;
    context?.revert(); context = null; timeline = null;
    pointerToX?.tween?.kill(); pointerToY?.tween?.kill(); hoverTo?.tween?.kill();
    pointerToX = pointerToY = hoverTo = null; state.hover = 0;
    mobile = window.innerWidth <= 900;
    staticMode = failed || !scene || body.classList.contains('motion-paused') || !window.gsap || !window.ScrollTrigger;
    body.classList.add('enhanced');
    body.classList.toggle('static-view', staticMode);
    body.classList.toggle('fallback-view', !scene || failed);
    body.classList.toggle('screen-focus', mobile && staticMode);
    Object.assign(state, initial);
    scene?.resize();
    if (staticMode) {
      Object.assign(state, finale, { lid:openLid, screenPower:1, deckGlow:.38, screenGlow:.45, hingeGlow:.18, latchGlow:.3, logoGlow:.22, keyWave:1, trackGlow:.42, cameraGlow:.55, flex:0, shadow:1, hover:0, p:starts[selected] + .035 });
      configuring = false; jumpTo(0); paint(); return;
    }
    window.gsap.registerPlugin(window.ScrollTrigger);
    if (!mobile && finePointer.matches) {
      pointerToX = window.gsap.quickTo(state, 'pointerX', { duration:.75, ease:'power3.out', onUpdate:schedulePaint });
      pointerToY = window.gsap.quickTo(state, 'pointerY', { duration:.75, ease:'power3.out', onUpdate:schedulePaint });
      hoverTo = window.gsap.quickTo(state, 'hover', { duration:.45, ease:'power2.out', onUpdate:schedulePaint });
    }
    const phone = window.innerWidth <= 700;
    if (mobile) Object.assign(state, { cx:3, cy:6.5, cz:phone ? 9.5 : 12, rz:-.2 });
    context = gsap.context(() => {
      timeline = gsap.timeline({
        defaults: { ease:'power2.inOut' }, onUpdate:paint,
        scrollTrigger: { id:'laptop-story', trigger:story, start:'top top', end:'bottom bottom', scrub:.5,
          invalidateOnRefresh:true, onRefresh:self => {
            if (!configuring) { timeline?.progress(self.progress); schedulePaint(); }
          }
        }
      });
      timeline.to(state, { p:1, duration:1, ease:'none' }, 0);
      timeline.addLabel('arrival', 0).addLabel('orbit', .1).addLabel('opening', .2).addLabel('about', .31)
        .addLabel('projects', .43).addLabel('experience', .55).addLabel('beyond', .67).addLabel('connect', .79).addLabel('finale', .86);
      // Arrival arc: dip toward the machine and swing the highlight
      // across the lid, then rise into the orbit's starting pose.
      timeline.to(state, { cx:mobile ? 2.3 : 6.05, cy:mobile ? 6.3 : 7.55,
        cz:mobile ? (phone ? 10.2 : 12.4) : 11.7, ry:-.43, rz:-.42,
        highlight:.16, grid:.05, duration:.052, ease:'power2.out' }, 0);
      timeline.to(state, { cx:mobile ? 2 : 5.7, cy:mobile ? 6.1 : 8.1,
        cz:mobile ? (phone ? 9.5 : 12) : 12.6, ry:-.25, rz:-.38,
        highlight:.07, grid:0, duration:.048, ease:'power2.inOut' }, .052);
      // Lower the camera toward the sidewall before the hinge begins to open.
      timeline.to(state, { y:mobile ? -.20 : .28, cx:mobile ? .6 : .45, cy:mobile ? 5 : 5.4,
        cz:mobile ? 10.2 : 11.2, ty:.35, rx:.13, ry:.04, rz:-.10,
        highlight:.27, grid:.12, duration:.067 }, .1);
      timeline.to(state, { cx:mobile ? -2.4 : -5.2, cy:mobile ? 5.8 : 6.3,
        cz:mobile ? 11.5 : 12.2, ty:.6, rx:.08, ry:.26, rz:.12,
        highlight:.32, duration:.033 }, .167);
      timeline.to(state, { ...reading, cz:mobile ? 10 : reading.cz, duration:.11 }, .2);
      timeline.to(state, { annotations:1, duration:.035 }, .285);
      // Each chapter change is a small camera arc: swing past the new
      // pose with a highlight sweep, then settle back to a stable
      // reading frame. Projects pushes in closest; Beyond opens widest.
      const chapterArc = (at, swing, pose) => {
        timeline.to(state, { ...swing, duration:.022, ease:'power2.out' }, at);
        timeline.to(state, { ...pose, duration:.03, ease:'power2.inOut' }, at + .022);
      };
      chapterArc(.408,
        { cx:-.62, cy:3.72, cz:7.42, ry:.055, highlight:-.42, grid:.58 },
        { cx:-.4, cy:3.85, cz:7.65, ry:.035, highlight:-.25, grid:.5 });
      chapterArc(.528,
        { cx:.64, cy:4.28, cz:8.05, ry:-.05, highlight:.4, grid:.24 },
        { cx:.42, cy:4.12, cz:7.85, ry:-.03, highlight:.22, grid:.32 });
      chapterArc(.648,
        { cx:-.48, cy:3.66, cz:8.3, ry:.045, highlight:-.3, grid:.06 },
        { cx:-.25, cy:3.8, cz:8.05, ry:.025, highlight:-.12, grid:.1 });
      chapterArc(.768,
        { cx:.3, cy:4.22, cz:8.25, ry:-.035, highlight:.26, grid:.14 },
        { cx:0, cy:4, cz:8, ry:0, rz:0, highlight:.08, grid:.2 });
      if (!mobile) {
        // Two-stage pullback: rise and widen first, then settle into
        // the closing pose so the move lands instead of just stopping.
        timeline.to(state, { cx:1.15, cy:6.4, cz:13.1, ty:1.35, ry:-.17, rz:-.045,
          highlight:.3, grid:0, annotations:0, duration:.075, ease:'power2.out' }, .86);
        timeline.to(state, { ...finale, duration:.065, ease:'power2.inOut' }, .935);
      } else {
        timeline.to(state, { grid:0, annotations:0, cz:11.4, cy:5.6, duration:.14 }, .86);
      }
    }, story);
    window.ScrollTrigger.refresh();
    if (keepProgress) {
      const p = clamp(previous);
      jumpTo(timeline.scrollTrigger.start + (timeline.scrollTrigger.end - timeline.scrollTrigger.start) * p);
      window.ScrollTrigger.update(); timeline.scrollTrigger.getTween()?.progress(1); timeline.progress(p);
    } else timeline.progress(timeline.scrollTrigger.progress);
    configuring = false; paint();
  }
  tabs.forEach((tab, index) => {
    listen(tab, 'click', () => goTo(index, false, true));
    listen(tab, 'keydown', event => {
      let target;
      if (event.key === 'ArrowRight') target = (index + 1) % 5;
      if (event.key === 'ArrowLeft') target = (index + 4) % 5;
      if (event.key === 'Home') target = 0;
      if (event.key === 'End') target = 4;
      if (target !== undefined) { event.preventDefault(); goTo(target, true, true); }
    });
  });
  document.querySelectorAll('a[href^="#"]').forEach(link => listen(link, 'click', event => {
    const hash = link.getAttribute('href').slice(1), index = ids.indexOf(hash);
    if (index >= 0 || hash === 'home') { event.preventDefault(); goTo(index, true, true); }
  }));
  listen(window, 'scroll', () => {
    if (configuring || staticMode) return;
    if (!opening && Math.abs(window.scrollY - lastScroll) > 6) manualTab = null;
    lastScroll = window.scrollY;
  }, { passive:true });
  listen(openHint, 'click', openLaptop);
  listen(story, 'click', event => {
    if (staticMode || opening || state.p >= .305 || !scene) return;
    if (event.target.closest('a, button, .screen-ui, .site-header, dialog')) return;
    if (scene.hitTest(event.clientX, event.clientY)) openLaptop();
  });
  listen(window, 'wheel', cancelOpen, { passive:true });
  listen(window, 'touchmove', cancelOpen, { passive:true });
  listen(window, 'keydown', event => {
    if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(event.key)) cancelOpen();
  });
  // A restrained pointer lean makes the closed/opening machine feel held in
  // space. It eases back to neutral over the reading surface and header, so
  // text and controls never chase the cursor.
  listen(story, 'pointermove', event => {
    if (!staticMode && scene && state.p < .305 && !opening && finePointer.matches
        && !event.target.closest('a, button, .screen-ui, .site-header')) {
      const { clientX, clientY } = event;
      cancelAnimationFrame(hoverFrame);
      hoverFrame = requestAnimationFrame(() => {
        const hit = !!scene?.hitTest(clientX, clientY);
        story.classList.toggle('laptop-hover', hit);
        hoverTo?.(hit ? 1 : 0);
      });
    } else { story.classList.remove('laptop-hover'); hoverTo?.(0); }
    if (staticMode || mobile || !pointerToX || document.querySelector('dialog[open]')) return;
    const readingSurface = event.target.closest('.screen-ui, .site-header');
    const x = readingSurface ? 0 : (event.clientX / window.innerWidth - .5) * 2;
    const y = readingSurface ? 0 : (event.clientY / window.innerHeight - .5) * 2;
    pointerToX(x); pointerToY(y);
  }, { passive:true });
  listen(story, 'pointerleave', () => { pointerToX?.(0); pointerToY?.(0); hoverTo?.(0); story.classList.remove('laptop-hover'); }, { passive:true });
  listen(window, 'resize', () => {
    if (window.innerWidth === lastWidth && Math.abs(window.innerHeight - lastHeight) < 3) return;
    lastWidth = window.innerWidth; lastHeight = window.innerHeight;
    cancelAnimationFrame(resizeFrame); resizeFrame = requestAnimationFrame(() => configure());
  }, { passive:true });
  listen(window, 'motionchange', () => configure());
  function readHash() {
    const id = location.hash.slice(1), index = ids.indexOf(id);
    if (index >= 0 || id === 'home') goTo(index);
  }
  listen(window, 'popstate', readHash);
  listen(window, 'hashchange', readHash);
  listen(document, 'visibilitychange', () => { if (!document.hidden) schedulePaint(); });
  listen(window, 'pageshow', event => { if (event.persisted) { window.ScrollTrigger?.refresh(); schedulePaint(); } });
  function fallback() {
    if (failed) return; failed = true; cancelOpen(); motion?.dispose(); motion = null; scene?.dispose(); scene = null;
    configure(); screen.inert = false;
    canvas.dataset.renderer = 'fallback';
  }
  selectTab(Math.max(0, ids.indexOf(location.hash.slice(1)))); body.classList.add('enhanced'); screen.inert = true;
  // A shareable reading view also exercises the exact fallback used when WebGL cannot start.
  const readingView = new URLSearchParams(location.search).get('view') === 'static';
  if (readingView) fallback();
  else Promise.all([
    import('./laptop-scene.js?v=detail-pass-5'),
    import('./laptop-motion.js?v=detail-pass-5')
  ]).then(([{ createLaptopScene }, { createLaptopMotion }]) => {
    if (disposed) return;
    scene = createLaptopScene(canvas, screen, fallback);
    motion = createLaptopMotion(initial.lid, openLid);
    canvas.dataset.renderer = 'webgl';
    configure(false);
    // A fresh deep link takes precedence over the browser's native anchor jump.
    // Reloads and history restoration keep their existing timeline position.
    const navigation = performance.getEntriesByType('navigation')[0];
    if (location.hash && (navigation?.type === 'navigate' || window.scrollY < 10)) readHash();
  }).catch(fallback);
  document.fonts.ready.then(() => { window.ScrollTrigger?.refresh(); schedulePaint(); });
  listen(window, 'pagehide', event => {
    if (event.persisted) return;
    disposed = true; cancelAnimationFrame(openFrame); context?.revert(); pointerToX?.tween?.kill(); pointerToY?.tween?.kill(); hoverTo?.tween?.kill(); motion?.dispose(); scene?.dispose();
    cancelAnimationFrame(resizeFrame); cancelAnimationFrame(drawFrame); cancelAnimationFrame(hoverFrame); listeners.forEach(remove => remove());
  });
})();
