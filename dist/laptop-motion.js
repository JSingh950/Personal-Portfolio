import { createTimeline, spring } from './assets/vendor/anime-5.0.0.min.js';

// Anime.js owns the hardware choreography because every value must seek
// forwards and backwards with scroll (or with the click-to-open glide, which
// animates that same scroll position). GSAP/ScrollTrigger still owns the
// camera and chapter timing in laptop.js; Three.js only renders the result.
export function createLaptopMotion(closedLid, openLid) {
  const hardware = {
    lid: closedLid,
    power: 0,
    boot: 0,
    keyLight: 0,
    deckGlow: 0,
    screenGlow: 0,
    hingeGlow: 0,
    latchGlow: 0,
    logoGlow: 0,
    keyWave: 0,
    trackGlow: 0,
    cameraGlow: 0,
    flex: 0,
    shadow: 0
  };
  const lidTravel = openLid - closedLid;
  const pressedLid = closedLid - lidTravel * .008;
  const takeup = closedLid + lidTravel * .46;
  // A restrained spring gives the hinge weight and a barely perceptible
  // settle without turning the lid into a cartoon bounce.
  const hinge = spring({ duration: 620, bounce: .07 }).stretch(600);

  const timeline = createTimeline({ autoplay: false })
    // The peach rim light finds the closed machine before anything moves,
    // and the lid badge answers it so the closed lid reads as a surface
    // with depth rather than a flat slab.
    .add(hardware, { keyLight: [0, .52], duration: 800, ease: 'inOutSine' }, 850)
    .add(hardware, { keyLight: [.52, .12], duration: 1000, ease: 'inOutSine' }, 1650)
    .add(hardware, { keyLight: [.12, 0], duration: 750, ease: 'outSine' }, 2650)
    .add(hardware, { logoGlow: [0, .8], duration: 900, ease: 'inOutSine' }, 950)
    .add(hardware, { logoGlow: [.8, .22], duration: 1100, ease: 'inOutSine' }, 2200)

    // The latch LED wakes first, then a tiny press reads as the latch
    // releasing before the hinge takes up the first half of travel and
    // the spring carries it home. A whisper of chassis flex sells the
    // torque transfer without bending the machine visibly.
    // Before the press, the latch LED breathes twice — the machine is
    // asleep, not off — then wakes fully for the release.
    .add(hardware, { latchGlow: [0, .38], duration: 420, ease: 'inOutSine' }, 380)
    .add(hardware, { latchGlow: [.38, .06], duration: 420, ease: 'inOutSine' }, 800)
    .add(hardware, { latchGlow: [.06, .42], duration: 400, ease: 'inOutSine' }, 1220)
    .add(hardware, { latchGlow: [.42, 1], duration: 260, ease: 'outCubic' }, 1620)
    .add(hardware, { latchGlow: [1, .3], duration: 700, ease: 'inOutSine' }, 2050)
    .add(hardware, { lid: [closedLid, pressedLid], duration: 180, ease: 'inSine' }, 1840)
    .add(hardware, { lid: [pressedLid, takeup], duration: 480, ease: 'inOutSine' }, 2020)
    .add(hardware, { lid: [takeup, openLid], ease: hinge }, 2500)
    .add(hardware, { flex: [0, 1], duration: 420, ease: 'outSine' }, 2020)
    .add(hardware, { flex: [1, 0], duration: 760, ease: 'inOutSine' }, 2520)
    // The contact shadow spreads and softens as the lid's mass moves
    // back over the hinge, grounding the machine through the opening.
    .add(hardware, { shadow: [0, 1], duration: 1150, ease: 'inOutSine' }, 2020)

    // Hardware light follows the mechanism rather than switching on with
    // the display: hinge first, keyboard deck second, screen last. A
    // single backlight wave crosses the keys diagonally as the deck
    // wakes, then the trackpad rim and webcam settle to a steady state.
    .add(hardware, { hingeGlow: [0, 1], duration: 650, ease: 'outCubic' }, 2050)
    .add(hardware, { hingeGlow: [1, .18], duration: 900, ease: 'inOutSine' }, 2700)
    .add(hardware, { deckGlow: [0, 1], duration: 700, ease: 'outCubic' }, 2350)
    .add(hardware, { deckGlow: [1, .38], duration: 850, ease: 'inOutSine' }, 3050)
    .add(hardware, { keyWave: [0, 1], duration: 980, ease: 'inOutSine' }, 2380)
    .add(hardware, { trackGlow: [0, 1], duration: 620, ease: 'outCubic' }, 2620)
    .add(hardware, { trackGlow: [1, .42], duration: 820, ease: 'inOutSine' }, 3240)
    .add(hardware, { power: [0, 1], duration: 520, ease: 'outCubic' }, 2550)
    .add(hardware, { screenGlow: [0, 1], duration: 600, ease: 'outCubic' }, 2580)
    .add(hardware, { screenGlow: [1, .45], duration: 1020, ease: 'inOutSine' }, 3180)
    .add(hardware, { cameraGlow: [0, 1], duration: 480, ease: 'outCubic' }, 2860)
    .add(hardware, { cameraGlow: [1, .55], duration: 700, ease: 'inOutSine' }, 3400)

    // Boot progress accelerates, then eases into the ready state instead
    // of arriving at a constant mechanical rate.
    .add(hardware, { boot: [0, .72], duration: 300, ease: 'outCubic' }, 2620)
    .add(hardware, { boot: [.72, 1], duration: 260, ease: 'inOutSine' }, 2920)

    // Finale: as the camera pulls back the lid settles a fraction and
    // returns, and the hardware light warms back up so the machine
    // reads as the subject of a closing shot rather than a document.
    .add(hardware, { lid: [openLid, openLid + .014], duration: 620, ease: 'inOutSine' }, 8720)
    .add(hardware, { lid: [openLid + .014, openLid], duration: 660, ease: 'inOutSine' }, 9340)
    .add(hardware, { deckGlow: [.38, .62], duration: 900, ease: 'inOutSine' }, 8680)
    .add(hardware, { screenGlow: [.45, .72], duration: 900, ease: 'inOutSine' }, 8680)
    .add(hardware, { hingeGlow: [.18, .42], duration: 900, ease: 'inOutSine' }, 8680)
    .add(hardware, { logoGlow: [.22, .5], duration: 900, ease: 'inOutSine' }, 8680)
    .add(hardware, { shadow: [1, 1.18], duration: 1000, ease: 'inOutSine' }, 8620);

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
