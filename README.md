# Jeeyan Mhajan — Curiosity in motion

An original, buildless Three.js portfolio. A closed laptop opens as visitors scroll — or when they click the laptop itself, which glides the same timeline open automatically — then its real HTML screen reveals About, Projects, Experience, Beyond Code, and Connect. The whole portfolio lives in that experience.

## Preview and checks

Run `python3 -m http.server 4173 --bind 127.0.0.1 --directory dist`, then open `http://127.0.0.1:4173/`.

Live site: https://jsingh950.github.io/Personal-Portfolio/ (the root `index.html` forwards to `dist/`).

No dependency install or build step is required. Runtime libraries, fonts, portrait, and resume are served locally. Preserve the existing project ID in `.openai/hosting.json`.

Checks:
- `node scripts/check.mjs`
- `node --check dist/app.js`
- `node --check dist/laptop.js`
- `node --check dist/laptop-scene.js`
- `node --check dist/laptop-motion.js`
- `git diff --check`

## Architecture and motion

- `dist/index.html`: semantic profile content, five linked tabpanels, six case-study entry points, contact links.
- `dist/laptop-scene.js`: procedural Three.js laptop, three-band charcoal shader, peach bevel lighting, ink contours, projected screen, layered hardware glow (keyboard backlight wave, trackpad rim, lid-badge and webcam glints, hinge end caps, finger notch), raycast hit-testing for click-to-open, hover glow, grounded contact shadow, dished keycaps, screen light spill, resizing, resource disposal.
- `dist/laptop-motion.js`: seekable Anime.js hardware timeline for the latch LED and press, spring hinge with chassis flex, lid-badge glow, keyboard backlight wave, trackpad/webcam/screen/hinge light, contact-shadow spread, power, and boot progress.
- `dist/laptop.js`: one reversible GSAP ScrollTrigger timeline for camera/chapters, click-to-open glide (raycast-verified, cancelled by any deliberate scroll input), hover cursor over the closed laptop, restrained desktop pointer lean, tab and focus state, anchors/history, static mode, mobile screen transition, failure handling.
- `dist/app.js`: sourced case studies, native dialogs, and session-persisted motion preferences.
- `dist/laptop.css`: typography, charcoal technical environment, dark screen interface, responsive and fallback views.

The normalized timeline has an arrival at 0–10% (camera dip-and-swing arc, arrival annotation, header and hint entrances, latch LED breathing, a gentle scroll-driven float), a closed-laptop orbit at 10–20% with foam and rings strengthening in the water during the sidewall pass, and a continuous hinge opening at 20–31%. The five chapter thresholds are 31%, 43%, 55%, 67%, and 79%; 86–100% pulls back in two stages — rise and widen, then settle — to the complete open laptop, with a finale annotation, a lid settle, hardware light warming back up, and the water surface widening with foam at the machine's footprint, sparkle glints, and a screen-reflection streak. All parts remain attached; only the lid hinges. Matte charcoal and peach remain consistent throughout.

Camera pose, rig rotation, lid angle, highlight direction, grid intensity, annotations, and screen power are explicit timeline state. GSAP is kept for ScrollTrigger camera/chapter choreography because it already handles scrubbing, refresh, and reversal well; Anime.js is used where its seekable timeline and spring easing are stronger: the physical hinge and synchronized hardware-light/boot sequence. Replacing GSAP wholesale would add risk without improving the scroll model. Chapter changes arc the camera past each new pose with a highlight sweep before settling, crossfade the outgoing and incoming panels over a short scroll window, dip the annotation and screen brightness at the swap, and fill a progress hairline under the tabs; all derive from scroll progress, including when reversing. manual tab, project, dialog, and disclosure interactions use short transform/color transitions in the existing palette. Desktop pointer lean eases back to neutral over the reading surface and header. The static mode uses the final open pose; small screens use the full-width semantic interface after opening.

The HTML screen is projected through the same world, view, and perspective matrices as the WebGL display. Text remains selectable and controls remain native DOM elements. Phones and narrow tablets transition from the opening model to a readable full-width screen. No screen content is baked into a texture.

No automatic camera drift, wheel interception, scroll snapping, or perpetual renderer loop is used. Clicking the closed laptop (or its hint pill, which is a real button) animates the scroll position to the About reading pose over roughly 1.5–2.2 seconds; wheel, touch, or scroll keys cancel the glide instantly, and starting the glide sends one ripple through the water surface. Hovering the closed laptop warms its latch LED, badge, and hinge rings; the display glass reflection sweeps as the lid rises. Scrolling controls a normalized timeline; rendering happens only when the scene changes. Headless browser inspection measured up to 7,120 triangles and 42 draw calls including the water pass. Keys, vents, speakers, hinge collars and end caps, and microphone holes use instancing; key outlines share one geometry. The two pinned Three.js modules total approximately 720 KB before compression, with no downloaded model or HDR image. Pixel ratio is capped at 1.75 on desktop and 1.25 on narrow screens.

## Accessibility and fallback

The five tabs support click, ArrowLeft/ArrowRight, Home, and End. Inactive panels are hidden, and the screen becomes interactive when the laptop is open. Direct section anchors select their tab. Native project dialogs trap focus, support Escape, and return focus to the originating button. Long content scrolls inside the screen with normal scroll chaining; do not set `overscroll-behavior: contain` on `.os-panel`, because it stops the page scrolling while the pointer is over the display.

The manual static-view toggle and `prefers-reduced-motion` show an open laptop without scroll choreography. WebGL initialization failure or context loss uses a static HTML reading view. The same fallback is directly available at `?view=static`. Without JavaScript, all five semantic content panels remain in the document. The portrait, resume, and profile links remain ordinary local or external links.

## Content sources

Prepared from the supplied resume, Jeeyan’s LinkedIn profile and project posts, and public GitHub repositories:
- https://www.linkedin.com/in/jeeyanmhajan/
- https://github.com/JSingh950
- https://github.com/JSingh950/AffinityAI
- https://github.com/JSingh950/CampusShield
- https://github.com/JSingh950/StockMarketAI

Employment dates, founding member title, and quantitative outcomes are based on the resume. NeuroSim Pro and the memory assistant are explicitly team hackathon prototypes, based on Jeeyan’s April 2026 posts. No clinical validation, investment returns, official NJIT endorsement, or third-party testimonials are claimed. Current roles should be reviewed when updating the site.

The portrait is Jeeyan’s LinkedIn profile photo. Project illustrations and laptop geometry are original. Anime.js and the supplied reference screenshots informed the cinematic scroll language, matte charcoal rendering, peach edge highlights, technical detail, and pacing. Its model, artwork, branding, and source code were not copied. Previous CSS laptop and conventional portfolio layouts have been replaced; old standalone styling/scene files remain unreferenced and are not requested at runtime.

## Verification

The October 20 refinement was checked at desktop 1440×900, compact desktop 1024×650, tablet 820×1180, and phone 390×844. Checks cover all six project dialogs and focus restoration, keyboard tabs, natural scrolling, refresh at intermediate progress, browser history, responsive resizing, static-mode selection preservation, and the explicit non-WebGL reading path. Structural checks cover IDs, assets, anchors, five linked tabs, six case studies, CSS blocks, syntax, and hosting configuration.

Physical low-power hardware, OS-level reduced-motion emulation, an actual GPU context-loss event, and cross-browser GPU profiling were not available in this session. The equivalent static/fallback paths were exercised; no-JavaScript content and reduced-motion/context-loss handlers were inspected in source. Responsive testing is not a claim of physical-device profiling.

## Dependencies and hosting

- Three.js 0.182.0 — MIT, https://github.com/mrdoob/three.js
- GSAP / ScrollTrigger 3.15.0 — https://gsap.com/standard-license/
- Anime.js 5.0.0 — MIT, self-hosted in `dist/assets/vendor/` with its license
- DM Sans — SIL Open Font License; self-hosted font and license in assets.

No analytics, backend, audio, or external runtime service was added. Contact uses email. The supplied resume is preserved as a downloadable PDF. The existing owner-private Site and URL are reused.
