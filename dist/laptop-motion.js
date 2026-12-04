import { createDrawable, createTimeline, spring, stagger } from './assets/vendor/anime-5.0.0.min.js';

// The camera's scroll position is the clock. Seeking keeps the hardware and
// its annotations deterministic on reverse scroll, resize and chapter jumps.
export function createLaptopMotion(overlay, closedLid, openLid) {
  const hardware = { lid: closedLid, power: 0, boot: 0, keyLight: 0 };
  const takeup = closedLid + (openLid - closedLid) * .46;
  const hinge = spring({ duration: 580, bounce: -.12 }).stretch(560);
  const traces = createDrawable([...overlay.querySelectorAll('.marker-trace')]);
  const timeline = createTimeline({ autoplay: false })
    .add(hardware, { lid: [closedLid, takeup], duration: 480, ease: 'inOutSine' }, 2020)
    .add(hardware, { lid: [takeup, openLid], ease: hinge }, 2500)
    .add(hardware, { keyLight: [0, .68], duration: 710, ease: 'inOutSine' }, 1030)
    .add(hardware, { keyLight: [.68, 0], duration: 920, ease: 'inOutSine' }, 1740)
    .add(hardware, { power: [0, 1], duration: 480, ease: 'inOutSine' }, 2620)
    .add(hardware, { boot: [0, 1], duration: 360, ease: 'outCubic' }, 2690)
    .add(traces, { draw: ['0 0', '0 1'], duration: 550, delay: stagger(120), ease: 'outCubic' }, 1120)
    .add(traces, { draw: ['0 1', '1 1'], duration: 260, delay: stagger(40), ease: 'inSine' }, 2810);
  return {
    seek(progress) {
      timeline.seek(progress * 10000, true);
      return hardware;
    },
    dispose() {
      timeline.revert();
    }
  };
}
