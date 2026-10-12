# Jeeyan Mhajan — Personal portfolio

A buildless, responsive portfolio with a scroll-opening CSS 3D laptop, five interactive profile tabs, GSAP motion, project filters, native accessible case-study dialogs, and a downloadable resume.

## Local preview

From this folder run `python3 -m http.server 4173 --bind 127.0.0.1 --directory dist`, then open `http://127.0.0.1:4173`.

No package installation or build step is required. All runtime dependencies and fonts are served locally. Hosting configuration is in `.openai/hosting.json`; preserve its project ID when updating this Site.

## Editing

- `dist/index.html`: profile, project cards, experience, contact details, metadata.
- `dist/app.js`: authored case studies and UI interactions.
- `dist/laptop.js`: one reversible scroll timeline, laptop hinge/camera choreography, tab selection, keyboard navigation, responsive screen placement, and cleanup.
- `dist/laptop.css`: original CSS 3D laptop hardware, desktop screen interface, and readable mobile screen-focus layout.
- `dist/cinematic.css`: Hubtown-inspired midnight palette and interface framing.
- `dist/styles.css`: typography, visual design, responsive layouts.
- `dist/assets/`: portrait, original resume, self-hosted fonts, and pinned runtime libraries.

## Content sources and boundaries

Prepared October 12, 2026 from the supplied resume, Jeeyan's LinkedIn profile and authored project posts, and public GitHub repositories:

- https://www.linkedin.com/in/jeeyanmhajan/
- https://github.com/JSingh950
- https://github.com/JSingh950/AffinityAI
- https://github.com/JSingh950/CampusShield
- https://github.com/JSingh950/StockMarketAI

Employment dates and quantitative outcomes are based on the resume. NeuroSim Pro and the memory assistant are explicitly team hackathon prototypes, based on Jeeyan's April 2026 posts. No clinical validation, investment returns, official NJIT endorsement, or third-party testimonials are claimed. The founder title is taken from the supplied resume. Current roles should be reviewed whenever the site is updated.

The portrait is Jeeyan's LinkedIn profile photo. Project visuals are original illustrations, not screenshots of the underlying products. Unseen's portfolio, KIKK case study, and 2025 project collection informed the editorial pacing and mixed typography. https://hubtown.co.in/ informed the midnight palette, fine framing, and atmospheric grid. https://animejs.com/ informed the new scroll-as-playhead presentation: a closed laptop opens, the screen powers on, and five tabs reveal About, Work, Experience, Beyond Code, and Connect. The original laptop is built from CSS 3D planes so its screen can contain actual HTML controls rather than an inaccessible texture. No reference-site code or proprietary artwork is copied. The prior `cinematic-scene.js` sculpture is retained in source history/assets but is no longer loaded by the page.

## Motion and accessibility

Respects `prefers-reduced-motion` and offers a session-persisted static-view toggle. The laptop uses no WebGL renderer, model download, or continuous render loop. Its lid and perspective are tied to one GSAP ScrollTrigger timeline; reverse scrolling reverses the story. On phones, the laptop opens into a larger responsive screen view. Tabs support click/tap, ArrowLeft/ArrowRight, Home, and End, with linked tabpanels and roving focus. Inactive panels are hidden and the screen is inert until it opens. Static mode collapses the long scroll sequence and preserves all tabs; full semantic profile content remains below. Native dialogs support Escape, focus trapping, and focus restoration.

Run `node scripts/check.mjs`, `node --check dist/app.js`, and `node --check dist/laptop.js`. Browser QA should cover natural forward/reverse scrolling, all five tabs, project dialogs, keyboard focus, static mode, mobile/tablet resizing, and content clipping. Physical low-power-device performance is not established by desktop responsive testing.

## Dependencies

- Three.js 0.182.0 — retained for the prior scene, not requested at runtime by the current page; MIT, https://github.com/mrdoob/three.js
- GSAP / ScrollTrigger 3.15.0 — GSAP standard license, https://gsap.com/standard-license/
- DM Sans and Instrument Serif — SIL Open Font License, sourced from Google Fonts.

No analytics, form backend, cookies, or external runtime API calls. Contact uses a standard email link. The included resume contains the contact details from the user's supplied PDF. The initial hosted version is owner-private; public sharing requires a separate audience change.
