# Jeeyan Mhajan — Personal portfolio

A buildless, responsive portfolio with a procedural Three.js sculpture, GSAP motion, project filters, native accessible case-study dialogs, and a downloadable resume.

## Local preview

From this folder run `python3 -m http.server 4173 --bind 127.0.0.1 --directory dist`, then open `http://127.0.0.1:4173`.

No package installation or build step is required. All runtime dependencies and fonts are served locally. Hosting configuration is in `.openai/hosting.json`; preserve its project ID when updating this Site.

## Editing

- `dist/index.html`: profile, project cards, experience, contact details, metadata.
- `dist/app.js`: authored case studies and UI interactions.
- `dist/cinematic-scene.js`: original modular 3D sculpture, three interactive poses, shader grid, studio lighting, and rendering lifecycle.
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

The portrait is Jeeyan's LinkedIn profile photo. Project visuals and the hero sculpture are original illustrations, not screenshots of the underlying products. Unseen's portfolio, KIKK case study, and 2025 project collection informed the editorial pacing and mixed typography. The additional reference https://hubtown.co.in/ informed the midnight palette, geometric focal point, fine framing, chapter controls, and atmospheric grid. The 27-block instanced scene has three original compositions representing systems, business, and people. No reference-site code or proprietary artwork is copied.

## Motion and accessibility

Respects `prefers-reduced-motion`, offers a session-persisted motion toggle, pauses the 3D loop offscreen/in inactive tabs, caps DPR at 1.5, and disposes GPU resources. A CSS sculpture remains when WebGL cannot initialize. Native dialogs support Escape, focus trapping, and focus restoration. Semantic navigation, visible focus styling, and standard page scrolling are retained.

## Dependencies

- Three.js 0.182.0 — MIT, https://github.com/mrdoob/three.js
- GSAP / ScrollTrigger 3.15.0 — GSAP standard license, https://gsap.com/standard-license/
- DM Sans and Instrument Serif — SIL Open Font License, sourced from Google Fonts.

No analytics, form backend, cookies, or external runtime API calls. Contact uses a standard email link. The included resume contains the contact details from the user's supplied PDF. The initial hosted version is owner-private; public sharing requires a separate audience change.
