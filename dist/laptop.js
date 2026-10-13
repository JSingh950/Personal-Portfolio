(() => {
  'use strict';
  const body = document.body, story = document.querySelector('.laptop-story');
  const stage = document.querySelector('.laptop-stage'), screen = document.querySelector('.screen-ui');
  const canvas = document.querySelector('.scene-canvas'), heading = document.querySelector('.story-heading');
  const tabs = [...document.querySelectorAll('[data-laptop-tab]')];
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
  const ids = ['about', 'work', 'experience', 'beyond', 'contact'];
  const starts = [.26, .4, .56, .72, .87];
  const names = ['ABOUT', 'PROJECTS', 'EXPERIENCE', 'BEYOND CODE', 'CONNECT'];
  const captions = ['Technical by training.\nHuman at the core.', 'Ideas become useful\nwhen you build them.', 'Different rooms.\nA wider perspective.', 'People make the\nwork meaningful.', 'Good things start\nwith a conversation.'];
  const caption = document.querySelector('#chapter-caption'), chapterNumber = document.querySelector('#chapter-number');
  const count = document.querySelector('#os-page-count'), percent = document.querySelector('#story-percent');
  const scrollLabel = document.querySelector('#story-scroll-label'), next = document.querySelector('[data-next-chapter]');
  const annotation = document.querySelector('.chapter-annotation'), sceneCaption = document.querySelector('.scene-caption');
  const daylight = document.querySelector('.scene-daylight'), ruler = document.querySelector('.progress-ruler i');
  let selected = 0, scene, timeline, context, staticMode = true, failed = false, disposed = false;
  let manualTab = null, lastScroll = window.scrollY, resizeFrame, drawFrame, configuring = false;
  let mobile = window.innerWidth <= 900, lastWidth = window.innerWidth, lastHeight = window.innerHeight;
  const initial = { p:0, x:2.6, y:.1, rx:.08, ry:-.2, rz:-.1, lid:1.53, cx:7, cy:6.5, cz:13, tx:0, ty:1, light:0 };
  const reading = { x:0, y:0, rx:0, ry:0, rz:0, lid:-.1, cx:.2, cy:4.0, cz:7.7, tx:0, ty:2.6, light:0 };
  const state = { ...initial };
  const clamp = v => Math.max(0, Math.min(1, v));
  const smooth = v => { v = clamp(v); return v * v * (3 - 2 * v); };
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
    if (staticMode) state.light = selected === 1 || selected === 2 ? 1 : 0;
    const p = staticMode ? starts[selected] + .04 : state.p;
    if (staticMode) state.p = p;
    const ready = staticMode || p >= .245;
    const focused = mobile && ready;
    if (!ready && screen.contains(document.activeElement)) document.querySelector('[data-open-laptop]').focus({ preventScroll:true });
    body.classList.toggle('screen-focus', focused);
    screen.classList.toggle('is-ready', ready); screen.inert = !ready;
    screen.style.opacity = staticMode ? 1 : ready ? smooth((p - .235) / .035) : 0;
    canvas.style.opacity = focused ? 1 - smooth((p - .225) / .045) : 1;
    heading.inert = staticMode || p > .13;
    if (!staticMode && manualTab === null) {
      let index = 0; starts.forEach((value, i) => { if (p >= value) index = i; });
      if (index !== selected) selectTab(index);
    }
    const introOpacity = staticMode ? 0 : 1 - smooth((p - .045) / .085);
    heading.style.opacity = introOpacity;
    heading.style.transform = `translateY(${-30 * (1 - introOpacity)}px)`;
    sceneCaption.style.opacity = 1 - smooth((p - .16) / .09);
    const progress = staticMode ? (selected + 1) / 5 : p;
    percent.textContent = `${Math.round(progress * 100).toString().padStart(2, '0')}%`;
    ruler.style.transform = `scaleX(${progress})`;
    scrollLabel.textContent = staticMode ? 'EXPLORE THE TABS' : ready ? names[selected] : p > .07 ? 'OPENING YOUR WORLD' : 'SCROLL TO OPEN';
    chapterNumber.textContent = `${String(selected + 1).padStart(2, '0')} — ${names[selected]}`;
    caption.textContent = captions[selected];
    caption.style.whiteSpace = 'pre-line';
    annotation.style.opacity = ready ? '1' : '0';
    next.innerHTML = `${!ready ? 'Enter' : selected === 4 ? 'Back to start' : 'Next chapter'} <span aria-hidden="true">${selected === 4 && ready ? '↑' : '↘'}</span>`;
    daylight.style.opacity = state.light;
    const tone = Math.round(238 - state.light * 195);
    body.style.setProperty('--ink', `rgb(${tone},${tone},${tone + 2})`);
    body.style.setProperty('--muted', state.light > .5 ? '#77736f' : '#9e9da4');
    story.dataset.progress = p.toFixed(3);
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
        const p = starts[index] + .045;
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
      Object.assign(state, reading, { p:starts[selected] + .04, light:selected === 1 || selected === 2 ? 1 : 0 });
      configuring = false; jumpTo(0); paint(); return;
    }
    window.gsap.registerPlugin(window.ScrollTrigger);
    if (mobile) Object.assign(state, { x:0, y:-3.2, cx:5, cy:5.5, cz:10.5, ty:0 });
    context = gsap.context(() => {
      timeline = gsap.timeline({
        defaults: { ease:'power1.inOut' }, onUpdate:paint,
        scrollTrigger: { id:'laptop-story', trigger:story, start:'top top', end:'bottom bottom', scrub:.45,
          invalidateOnRefresh:true, onRefresh:self => {
            if (!configuring) { timeline?.progress(self.progress); schedulePaint(); }
          }
        }
      });
      timeline.to(state, { p:1, duration:1, ease:'none' }, 0);
      timeline.to(state, { x:mobile ? 0 : 1.1, y:mobile ? -2.2 : .3, cx:-3.8, cy:5.4, cz:10.3, ry:.24, rz:.025, lid:.85, duration:.105 }, .025);
      timeline.to(state, { ...reading, cz:mobile ? 9 : reading.cz, duration:.12 }, .13);
      timeline.to(state, { cx:-.36, cy:3.8, cz:7.4, ry:.025, light:1, duration:.085 }, .325);
      timeline.to(state, { cx:.38, cy:4.1, cz:7.6, ry:-.025, duration:.075 }, .49);
      timeline.to(state, { cx:-.25, cy:3.8, cz:7.5, ry:.02, light:0, duration:.09 }, .645);
      timeline.to(state, { cx:0, cy:4, cz:7.8, ry:0, rz:0, duration:.08 }, .795);
      if (!mobile) timeline.to(state, { cx:.45, cy:5.4, cz:11.8, ty:1.7, ry:-.07, duration:.055 }, .945);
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
  listen(document.querySelector('[data-open-laptop]'), 'click', () => goTo(0, true, true));
  listen(next, 'click', () => goTo(screen.inert ? 0 : selected === 4 ? -1 : selected + 1, true, true));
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
    if (failed) return; failed = true; scene?.dispose(); scene = null;
    configure(); screen.inert = false;
    canvas.dataset.renderer = 'fallback';
  }
  selectTab(Math.max(0, ids.indexOf(location.hash.slice(1)))); body.classList.add('enhanced'); screen.inert = true;
  // A shareable reading view also exercises the exact fallback used when WebGL cannot start.
  const readingView = new URLSearchParams(location.search).get('view') === 'static';
  if (readingView) fallback();
  else import('./laptop-scene.js?v=20261013-1').then(({ createLaptopScene }) => {
    if (disposed) return;
    scene = createLaptopScene(canvas, screen, fallback);
    canvas.dataset.renderer = 'webgl';
    configure(false);
    if (location.hash && window.scrollY < 10) readHash();
  }).catch(fallback);
  document.fonts.ready.then(() => { window.ScrollTrigger?.refresh(); schedulePaint(); });
  listen(window, 'pagehide', event => {
    if (event.persisted) return;
    disposed = true; context?.revert(); scene?.dispose();
    cancelAnimationFrame(resizeFrame); cancelAnimationFrame(drawFrame); listeners.forEach(remove => remove());
  });
})();
