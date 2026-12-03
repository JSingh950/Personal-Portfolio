import { createLaptopScene } from './laptop-scene.js?v=20261203-3';

const mount = document.querySelector('.hero-laptop');
const visual = mount.parentElement;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const state = {
  x: 0, y: 0, rx: 0, ry: -.18, rz: 0,
  lid: .67, cx: 3.4, cy: 4.9, cz: 10.8, tx: 0, ty: 1.2,
  highlight: .15, screenPower: .85, markers: 0
};

let scene;
let frame;
let observer;
let lastProgress;

function render() {
  frame = undefined;
  if (!scene || document.hidden) return;
  const progress = reducedMotion.matches ? 1 : Math.min(1, Math.max(0, scrollY / 210));
  if (progress === lastProgress) return;
  lastProgress = progress;
  const eased = progress * progress * (3 - 2 * progress);
  state.lid = .67 - .76 * eased;
  state.ry = -.18 + .10 * eased;
  scene.update(state, false, false);
  visual.classList.add('has-laptop');
}

function scheduleRender() {
  if (frame === undefined && scene) frame = requestAnimationFrame(render);
}

function refresh() {
  lastProgress = undefined;
  scheduleRender();
}

function dispose() {
  cancelAnimationFrame(frame);
  observer?.disconnect();
  removeEventListener('scroll', scheduleRender);
  reducedMotion.removeEventListener('change', refresh);
  document.removeEventListener('visibilitychange', refresh);
  scene?.dispose();
  scene = undefined;
  visual.classList.remove('has-laptop');
}

try {
  scene = createLaptopScene(mount, null, dispose);
  observer = new ResizeObserver(() => {
    scene?.resize();
    refresh();
  });
  observer.observe(mount);
  addEventListener('scroll', scheduleRender, { passive: true });
  reducedMotion.addEventListener('change', refresh);
  document.addEventListener('visibilitychange', refresh);
  addEventListener('pagehide', event => { if (!event.persisted) dispose(); });
  scheduleRender();
} catch {
  dispose();
}
