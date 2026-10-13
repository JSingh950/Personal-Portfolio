# Jeeyan Mhajan — Curiosity in motion

An original, buildless Three.js portfolio. A closed laptop opens as visitors scroll, then its real HTML screen reveals About, Projects, Experience, Beyond Code, and Connect. The whole portfolio lives in that experience.

## Preview and checks

Run `python3 -m http.server 4173 --bind 127.0.0.1 --directory dist`, then open `http://127.0.0.1:4173/`.

No dependency install or build step is required. Runtime libraries, fonts, portrait, and resume are served locally. Preserve the existing project ID in `.openai/hosting.json`.

Checks:
- `node scripts/check.mjs`
- `node --check dist/app.js`
- `node --check dist/laptop.js`
- `node --check dist/laptop-scene.js`
- `git diff --check`

## Architecture and motion

- `dist/index.html`: semantic profile content, five linked tabpanels, six case-study entry points, contact links.
- `dist/laptop-scene.js`: procedural Three.js laptop, studio reflection environment, lights, contact shadow, projected screen alignment, resizing, resource disposal.
- `dist/laptop.js`: one reversible GSAP ScrollTrigger timeline, tab and focus state, anchors/history, static mode, mobile screen transition, failure handling.
- `dist/app.js`: sourced case studies, native dialogs, and session-persisted motion preferences.
- `dist/laptop.css`: typography, charcoal/pale technical environments, real screen interface, responsive and fallback views.

The camera orbits during opening, then settles into steady reading compositions. Projects and Experience use a pale technical scene with fine geometry edges; Beyond Code returns to the dark palette. Connect ends with a pullback to the complete laptop. All parts remain attached; only the lid hinges.

The HTML screen is projected through the same world, view, and perspective matrices as the WebGL display. Text remains selectable and controls remain native DOM elements. Phones and narrow tablets transition from the opening model to a readable full-width screen. No screen content is baked into a texture.

No automatic camera drift, wheel interception, scroll snapping, or perpetual renderer loop is used. Scrolling controls a normalized timeline; rendering happens only when the scene changes. Initial model geometry is approximately 3,900 triangles. Dark scenes measured 21 draw calls, with extra technical edge passes in pale scenes. The two pinned Three.js modules total approximately 720 KB before compression, with no downloaded model or HDR image. Pixel ratio is capped at 1.75 on desktop and 1.25 on narrow screens.

## Accessibility and fallback

The five tabs support click, ArrowLeft/ArrowRight, Home, and End. Inactive panels are hidden, and the screen becomes interactive when the laptop is open. Direct section anchors select their tab. Native project dialogs trap focus, support Escape, and return focus to the originating button. Long content scrolls inside the screen with normal scroll chaining.

The manual static-view toggle and `prefers-reduced-motion` show an open laptop without scroll choreography. WebGL initialization failure or context loss uses a static HTML reading view. The same fallback is directly available at `?view=static`. Without JavaScript, all five semantic content panels remain in the document. The portrait, resume, and profile links remain ordinary local or external links.

## Content sources

Prepared from the supplied resume, Jeeyan’s LinkedIn profile and project posts, and public GitHub repositories:
- https://www.linkedin.com/in/jeeyanmhajan/
- https://github.com/JSingh950
- https://github.com/JSingh950/AffinityAI
- https://github.com/JSingh950/CampusShield
- https://github.com/JSingh950/StockMarketAI

Employment dates, founder title, and quantitative outcomes are based on the resume. NeuroSim Pro and the memory assistant are explicitly team hackathon prototypes, based on Jeeyan’s April 2026 posts. No clinical validation, investment returns, official NJIT endorsement, or third-party testimonials are claimed. Current roles should be reviewed when updating the site.

The portrait is Jeeyan’s LinkedIn profile photo. Project illustrations and laptop geometry are original. Anime.js informed the cinematic scroll language, dark-to-light environments, technical detail, and pacing. Its model, artwork, branding, and source code were not copied. Previous CSS laptop and conventional portfolio layouts have been replaced; old standalone styling/scene files remain unreferenced and are not requested at runtime.

## Verification

Browser QA covers desktop 1280×800, compact desktop, tablet 820×1180, phones 390×844 and 375×667, all project dialogs, keyboard tabs, natural forward/reverse scrolling, refresh at intermediate progress, responsive resizing, static-mode selection preservation, and the non-WebGL reading path. Physical low-power hardware, OS-level reduced-motion emulation, and cross-browser GPU performance were not available in this session; responsive testing is not a claim of physical-device profiling.

## Dependencies and hosting

- Three.js 0.182.0 — MIT, https://github.com/mrdoob/three.js
- GSAP / ScrollTrigger 3.15.0 — https://gsap.com/standard-license/
- DM Sans — SIL Open Font License; self-hosted font and license in assets.

No analytics, backend, audio, or external runtime service was added. Contact uses email. The supplied resume is preserved as a downloadable PDF. The existing owner-private Site and URL are reused.
