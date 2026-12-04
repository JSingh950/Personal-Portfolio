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
      item.style.setProperty('--beat-delay', Math.min(index, 5) * .085);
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
  const hardwareOverlay = document.querySelector('.hardware-overlay'), hingeValue = document.querySelector('#hinge-value');
  let selected = 0, scene, motion, timeline, context, staticMode = true, failed = false, disposed = false;
  let manualTab = null, lastScroll = window.scrollY, resizeFrame, drawFrame, configuring = false;
  let mobile = window.innerWidth <= 900, lastWidth = window.innerWidth, lastHeight = window.innerHeight;
  const initial = { p:0, x:0, y:0, rx:.24, ry:-.34, rz:-.38, lid:1.53, cx:6.3, cy:8.8, cz:12.6, tx:0, ty:.15,
    highlight:-.1, grid:0, annotations:0, markers:0, screenPower:0, bootProgress:0, lightSweep:0, water:.19, wake:.10 };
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
  function selectTab(index, focus = false) {
    index = Math.max(0, Math.min(tabs.length - 1, index));
    const oldPanel = panels[selected], moveFocus = oldPanel !== panels[index] && oldPanel.contains(document.activeElement);
    selected = index;
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index)); tab.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
    });
    count.textContent = `${String(index + 1).padStart(2, '0')} / 05`;
    story.dataset.chapter = ids[index];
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
    }
    const ready = staticMode || p >= .31;
    const focused = mobile && ready;
    if (!ready && screen.contains(document.activeElement)) aboutLink.focus({ preventScroll:true });
    body.classList.toggle('screen-focus', focused);
    screen.classList.toggle('is-ready', ready); screen.inert = !ready;
    screen.style.opacity = ready ? state.screenPower : 0;
    canvas.style.opacity = focused ? 0 : 1;
    if (!staticMode && manualTab === null) {
      let index = 0; starts.forEach((value, i) => { if (p >= value) index = i; });
      if (index !== selected) selectTab(index);
    }
    chapterNumber.textContent = `${String(selected + 1).padStart(2, '0')} — ${names[selected]}`;
    caption.textContent = captions[selected];
    caption.style.whiteSpace = 'pre-line';
    annotation.style.opacity = state.annotations;
    hardwareOverlay.style.opacity = staticMode || mobile ? 0 : state.markers;
    hingeValue.textContent = `${Math.round((Math.PI / 2 - state.lid) * 180 / Math.PI).toString().padStart(3, '0')}°`;
    // Entrance state is derived from scroll, so reversing restores it exactly.
    const entrance = staticMode || manualTab !== null ? 1 : clamp((p - starts[selected]) / .027);
    panels[selected].style.setProperty('--chapter-reveal', entrance);
    grid.style.opacity = state.grid;
    story.dataset.progress = p.toFixed(3);
    story.dataset.phase = staticMode ? 'static' : p < .1 ? 'arrival' : p < .2 ? 'orbit' : p < .31 ? 'opening' : p < .86 ? 'chapters' : 'finale';
    if (scene) scene.update(state, ready, focused);
  }
  function schedulePaint() { cancelAnimationFrame(drawFrame); drawFrame = requestAnimationFrame(paint); }
  function jumpTo(y) {
    const old = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = 'auto';
    window.scrollTo({ top:y, behavior:'instant' });
    document.documentElement.style.scrollBehavior = old; lastScroll = y;
  }
  function goTo(index, focus = false, setHash = false) {
    if (index < 0) {
      manualTab = null;
      if (staticMode) { selectTab(0, focus); paint(); }
      else { jumpTo(0); window.ScrollTrigger.update(); timeline.scrollTrigger.getTween()?.progress(1); timeline.progress(0); paint(); }
    } else {
      manualTab = index; selectTab(index, false);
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
  function configure(keepProgress = true) {
    if (disposed) return;
    configuring = true;
    const previous = timeline?.scrollTrigger?.progress ?? state.p;
    context?.revert(); context = null; timeline = null;
    mobile = window.innerWidth <= 900;
    staticMode = failed || !scene || body.classList.contains('motion-paused') || !window.gsap || !window.ScrollTrigger;
    body.classList.add('enhanced');
    body.classList.toggle('static-view', staticMode);
    body.classList.toggle('fallback-view', !scene || failed);
    body.classList.toggle('screen-focus', mobile && staticMode);
    Object.assign(state, initial);
    scene?.resize();
    if (staticMode) {
      Object.assign(state, finale, { lid:openLid, screenPower:1, water:0, wake:0, p:starts[selected] + .035 });
      configuring = false; jumpTo(0); paint(); return;
    }
    window.gsap.registerPlugin(window.ScrollTrigger);
    const phone = window.innerWidth <= 700;
    if (mobile) Object.assign(state, { cx:3, cy:6.5, cz:phone ? 9.5 : 12, rz:-.2 });
    context = gsap.context(() => {
      timeline = gsap.timeline({
        defaults: { ease:'sine.inOut' }, onUpdate:paint,
        scrollTrigger: { id:'laptop-story', trigger:story, start:'top top', end:'bottom bottom', scrub:.45,
          invalidateOnRefresh:true, onRefresh:self => {
            if (!configuring) { timeline?.progress(self.progress); schedulePaint(); }
          }
        }
      });
      timeline.to(state, { p:1, duration:1, ease:'none' }, 0);
      timeline.addLabel('arrival', 0).addLabel('orbit', .1).addLabel('opening', .2).addLabel('about', .31)
        .addLabel('projects', .43).addLabel('experience', .55).addLabel('beyond', .67).addLabel('connect', .79).addLabel('finale', .86);
      timeline.to(state, { cx:mobile ? 2 : 5.7, cy:mobile ? 6.1 : 8.1, ry:-.25,
        highlight:.07, water:.40, wake:.35, duration:.1 }, 0);
      // Lower the camera toward the sidewall before the hinge begins to open.
      timeline.to(state, { y:mobile ? -.20 : .28, cx:mobile ? .6 : .45, cy:mobile ? 5 : 5.4,
        cz:mobile ? 10.2 : 11.2, ty:.35, rx:.13, ry:.04, rz:-.10,
        highlight:.27, grid:.12, markers:.8, water:.78, wake:.93, duration:.067 }, .1);
      timeline.to(state, { cx:mobile ? -2.4 : -5.2, cy:mobile ? 5.8 : 6.3,
        cz:mobile ? 11.5 : 12.2, ty:.6, rx:.08, ry:.26, rz:.12,
        highlight:.32, markers:1, water:.9, wake:1, duration:.033 }, .167);
      timeline.to(state, { ...reading, cz:mobile ? 10 : reading.cz, duration:.11 }, .2);
      timeline.to(state, { water:.055, wake:.12, duration:.104 }, .213);
      timeline.to(state, { markers:0, annotations:1, duration:.035 }, .285);
      timeline.to(state, { cx:-.4, cy:3.85, cz:7.65, ry:.035, highlight:-.25, grid:.5, duration:.035 }, .395);
      timeline.to(state, { cx:.42, cy:4.12, cz:7.85, ry:-.03, highlight:.22, grid:.32, duration:.035 }, .515);
      timeline.to(state, { cx:-.25, cy:3.8, cz:7.8, ry:.025, highlight:-.12, grid:.1, duration:.035 }, .635);
      timeline.to(state, { cx:0, cy:4, cz:8, ry:0, rz:0, highlight:.08, grid:.2, duration:.035 }, .755);
      if (!mobile) timeline.to(state, { ...finale, duration:.14 }, .86)
        .to(state, { water:.62, wake:.56, duration:.10 }, .88)
        .to(state, { water:.50, wake:.38, duration:.02 }, .98);
      else timeline.to(state, { grid:0, annotations:0, duration:.14 }, .86);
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
    if (Math.abs(window.scrollY - lastScroll) > 6) manualTab = null;
    lastScroll = window.scrollY;
  }, { passive:true });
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
    if (failed) return; failed = true; motion?.dispose(); motion = null; scene?.dispose(); scene = null;
    configure(); screen.inert = false;
    canvas.dataset.renderer = 'fallback';
  }
  selectTab(Math.max(0, ids.indexOf(location.hash.slice(1)))); body.classList.add('enhanced'); screen.inert = true;
  // A shareable reading view also exercises the exact fallback used when WebGL cannot start.
  const readingView = new URLSearchParams(location.search).get('view') === 'static';
  if (readingView) fallback();
  else Promise.all([
    import('./laptop-scene.js?v=water-drift'),
    import('./laptop-motion.js?v=anime-5')
  ]).then(([{ createLaptopScene }, { createLaptopMotion }]) => {
    if (disposed) return;
    scene = createLaptopScene(canvas, screen, fallback);
    motion = createLaptopMotion(hardwareOverlay, initial.lid, openLid);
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
    disposed = true; context?.revert(); motion?.dispose(); scene?.dispose();
    cancelAnimationFrame(resizeFrame); cancelAnimationFrame(drawFrame); listeners.forEach(remove => remove());
  });
})();
