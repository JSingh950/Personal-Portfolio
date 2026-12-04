import { createTimeline, spring } from './assets/vendor/anime-5.0.0.min.js';

// Seeking keeps the hinge and startup animation synchronized with the camera.
export function createLaptopMotion(closedLid, openLid) {
  const hardware = { lid: closedLid, power: 0, boot: 0, keyLight: 0 };
  const takeup = closedLid + (openLid - closedLid) * .46;
  const hinge = spring({ duration: 580, bounce: -.12 }).stretch(560);
  const timeline = createTimeline({ autoplay: false })
    .add(hardware, { lid: [closedLid, takeup], duration: 480, ease: 'inOutSine' }, 2020)
    .add(hardware, { lid: [takeup, openLid], ease: hinge }, 2500)
    .add(hardware, { keyLight: [0, .68], duration: 710, ease: 'inOutSine' }, 1030)
    .add(hardware, { keyLight: [.68, 0], duration: 920, ease: 'inOutSine' }, 1740)
    .add(hardware, { power: [0, 1], duration: 480, ease: 'inOutSine' }, 2620)
    .add(hardware, { boot: [0, 1], duration: 360, ease: 'outCubic' }, 2690);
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
