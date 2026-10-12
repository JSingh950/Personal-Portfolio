(() => {
  'use strict';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const toggle = document.querySelector('#motion-toggle');
  let paused = reduced.matches;
  try { paused = reduced.matches || sessionStorage.getItem('motion-paused') === 'true'; } catch {}
  let animationContext;

  function animatePage() {
    animationContext?.revert();
    if (paused || !window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    animationContext = gsap.context(() => {
      gsap.timeline({ defaults: { ease: 'power3.out', duration: 1 } })
        .from('.hero h1 > *', { y: 45, opacity: 0, stagger: .13 }, 0)
        .from('.hero-intro, .hero-description, .hero-cta, .hero-chapters', { y: 20, opacity: 0, stagger: .1 }, .2)
        .set('.hero h1 > *, .hero-intro, .hero-description, .hero-cta, .hero-chapters', { clearProps: 'transform,opacity' });
      gsap.utils.toArray('.statement, .section-heading, .perspective-heading, .human-copy h2').forEach(el => {
        gsap.from(el, { y: 28, opacity: 0, duration: .85, ease: 'power2.out',
          scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
      });
    });
  }
  function setMotion(value) {
    paused = value;
    document.documentElement.classList.toggle('motion-paused', paused);
    document.body.classList.toggle('motion-paused', paused);
    toggle.setAttribute('aria-pressed', String(paused));
    toggle.querySelector('.motion-label').textContent = paused ? 'Play motion' : 'Pause motion';
    toggle.querySelector('.motion-icon').textContent = paused ? '▷' : 'Ⅱ';
    try { sessionStorage.setItem('motion-paused', String(paused)); } catch {}
    window.dispatchEvent(new CustomEvent('motionchange', { detail: { paused } }));
    animatePage();
  }
  toggle.addEventListener('click', () => setMotion(!paused));
  reduced.addEventListener('change', e => setMotion(e.matches));
  setMotion(paused);

  const sceneModes = [['01 / Systems that work', 'Built from the ground up.'], ['02 / Business in perspective', 'See the bigger picture.'], ['03 / People, connected', 'Better things, together.']];
  const poseButtons = [...document.querySelectorAll('[data-scene-pose]')];
  poseButtons.forEach(button => button.addEventListener('click', () => {
    const pose = Number(button.dataset.scenePose);
    poseButtons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    document.querySelector('#scene-mode').textContent = sceneModes[pose][0];
    document.querySelector('#scene-thought').textContent = sceneModes[pose][1];
    window.dispatchEvent(new CustomEvent('scenepose', { detail: { pose } }));
  }));

  const menuButton = document.querySelector('.menu-toggle');
  const menu = document.querySelector('#mobile-menu');
  function closeMenu() {
    menu.hidden = true;
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Open navigation');
  }
  menuButton.addEventListener('click', () => {
    const open = menu.hidden;
    menu.hidden = !open;
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  });
  menu.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { closeMenu(); menuButton.focus(); } });
  window.matchMedia('(min-width: 701px)').addEventListener('change', e => { if (e.matches) closeMenu(); });

  const cards = [...document.querySelectorAll('.project-card')];
  const filters = [...document.querySelectorAll('[data-filter]')];
  filters.forEach(button => button.addEventListener('click', () => {
    filters.forEach(filter => {
      filter.classList.toggle('active', filter === button);
      filter.setAttribute('aria-pressed', String(filter === button));
    });
    cards.forEach(card => { card.hidden = button.dataset.filter !== 'all' && !card.dataset.category.split(' ').includes(button.dataset.filter); });
    window.ScrollTrigger?.refresh();
  }));

  const projects = {
    affinity: {
      title: 'Affinity (AI / GAIA)', role: 'Founder & Core AI Engineer · March 2026–present',
      subtitle: 'Agentic AI, with local deployment at its core.',
      why: 'Professional services teams need useful AI workflows without making the cloud a requirement. Affinity explores how autonomous agents can reason, plan, and act within a locally hosted platform.',
      build: ['Owned the full stack, from infrastructure through the user interface.', 'Engineered LLM reasoning and goal-directed, multi-step workflows.', 'Designed the platform around local hosting and zero cloud dependency.'],
      takeaway: 'This is where my interests in AI engineering, product ownership, and business problems come together.',
      tags: 'Agentic AI / LLM reasoning / Full-stack engineering / Local infrastructure',
      links: [['Explore the repository', 'https://github.com/JSingh950/AffinityAI']]
    },
    neurosim: {
      title: 'NeuroSim Pro', role: 'Hackathon team project · Kean University · 24-hour build',
      subtitle: 'Making complex learning more interactive.',
      why: 'Our team built an educational neurosurgery simulator that pairs a 3D environment with real-time AI voice guidance—a hands-on way to explore procedures and receive feedback.',
      build: ['Created an interactive 3D learning experience using Three.js.', 'Combined an AI voice mentor with action logging and a leaderboard.', 'Connected supporting services including Supabase, Snowflake, MongoDB, and Solana-based certificates.'],
      takeaway: 'A rapid team build at the intersection of spatial interaction, AI, and education.',
      tags: 'Three.js / Voice AI / Supabase / Educational simulation',
      note: 'Hackathon prototype for educational exploration; not a clinically validated training or medical device. Project artwork on this page is an original illustration, not a product screenshot.',
      links: [['Read my project updates', 'https://www.linkedin.com/in/jeeyanmhajan/']]
    },
    memory: {
      title: 'A memory assistant', role: 'HackPrinceton team project · 36-hour build',
      subtitle: 'A little help remembering, with privacy in mind.',
      why: 'Our team explored a context-aware assistant that can help answer everyday questions about past events. A Raspberry Pi camera observes objects, records structured events, and makes them accessible through conversational voice queries.',
      build: ['Used YOLOv8 for object detection and SQLite for event storage.', 'Connected an LLM and voice interface to the recorded context.', 'Designed around event text and blurred thumbnails rather than retaining raw video.'],
      takeaway: 'A hardware-and-software prototype built around a human problem, with privacy decisions embedded in its architecture.',
      tags: 'Raspberry Pi / YOLOv8 / SQLite / LLMs / Voice interface',
      note: 'Hackathon prototype, not a clinically validated memory aid. The device artwork is conceptual and does not depict the actual hardware.',
      links: [['Read my project updates', 'https://www.linkedin.com/in/jeeyanmhajan/']]
    },
    campus: {
      title: 'Campus Shield', role: 'iOS application project',
      subtitle: 'Making help easier to reach on campus.',
      why: 'Campus Shield is an iOS campus-safety project designed to connect NJIT students with public safety through more than a phone call, including location sharing and nonverbal communication.',
      build: ['Built a modular SwiftUI app with one-tap emergency access.', 'Integrated real-time GPS, background location, and deep links.', 'Developed alternative SOS triggers and chat with media sharing.'],
      takeaway: 'A product-focused exploration of how interface design and platform capabilities can reduce friction in urgent moments.',
      tags: 'Swift / SwiftUI / Core Location / iOS / Deep linking',
      note: 'Portfolio project; this page does not offer emergency services or establish an official NJIT endorsement. Artwork is illustrative.',
      links: [['Explore the repository', 'https://github.com/JSingh950/CampusShield']]
    },
    permit: {
      title: 'Permit & zoning compliance', role: 'AI-assisted compliance project',
      subtitle: 'Complex regulations, clearer workflows.',
      why: 'Permit and zoning reviews involve rule-heavy decisions and repetitive checks. This tool combines structured rules with machine learning to help surface potential violations and make queries easier to use.',
      build: ['Combined Python rule-based logic with machine-learning analysis.', 'Built a React and Firebase interface with no-code querying.', 'Reduced end-to-end review time by 40% in the project workflow.'],
      takeaway: 'A practical example of using AI to support a specialized workflow and measure its operational impact.',
      tags: 'Python / Machine learning / React / Firebase',
      note: 'The 40% improvement is reported in my resume for the project workflow. The tool supports review; it does not replace professional or regulatory judgment. Artwork is illustrative.',
      links: [['View my resume', 'assets/jeeyan-mhajan-resume.pdf']]
    },
    stock: {
      title: 'Autonomous RL & ML stock predictor', role: 'Machine-learning research project',
      subtitle: 'An experiment in learning from market signals.',
      why: 'This project explores how machine-learning models can extract patterns from financial time series, bringing together my interests in quantitative research, data engineering, and markets.',
      build: ['Developed LSTM ensembles with Python, NumPy, and Pandas.', 'Optimized the training workflow, reducing training time by 25%.', 'Used Matplotlib visualizations to evaluate and communicate model behavior.'],
      takeaway: 'An opportunity to connect financial questions with disciplined model development and evaluation.',
      tags: 'Python / LSTM / NumPy / Pandas / Matplotlib',
      note: 'Training-time improvement is reported in my resume. The chart is illustrative, not a performance result. This research makes no investment-return or predictive-accuracy claim.',
      links: [['Explore the repository', 'https://github.com/JSingh950/StockMarketAI']]
    }
  };
  const dialog = document.querySelector('#project-dialog');
  const content = document.querySelector('#dialog-content');
  let trigger;
  document.querySelectorAll('[data-project]').forEach(button => button.addEventListener('click', () => {
    const project = projects[button.dataset.project];
    if (!project) return;
    trigger = button;
    // All content is authored locally; no external or user-supplied HTML is inserted.
    content.innerHTML = `<div class="dialog-role">${project.role}</div><h2 id="dialog-title">${project.title}</h2><p class="dialog-subtitle">${project.subtitle}</p><h3>The idea</h3><p>${project.why}</p><h3>The build</h3><ul>${project.build.map(line => `<li>${line}</li>`).join('')}</ul><h3>Why it matters to me</h3><p>${project.takeaway}</p><div class="cap-tags">${project.tags}</div><div class="dialog-links">${project.links.map(([label,url]) => `<a class="text-link" href="${url}" target="_blank" rel="noopener">${label} ↗</a>`).join('')}</div><p class="dialog-note">${project.note || 'Project details drawn from my resume. The artwork is an original system illustration, not a product screenshot.'}</p>`;
    document.body.classList.add('modal-open');
    dialog.showModal();
    dialog.scrollTop = 0;
  }));
  document.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {
    const box = dialog.getBoundingClientRect();
    if (e.target === dialog && (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)) dialog.close();
  });
  dialog.addEventListener('close', () => { document.body.classList.remove('modal-open'); trigger?.focus({ preventScroll: true }); });
  document.querySelectorAll('details').forEach(detail => detail.addEventListener('toggle', () => window.ScrollTrigger?.refresh()));
  document.fonts.ready.then(() => window.ScrollTrigger?.refresh());
  document.querySelector('#year').textContent = new Date().getFullYear();
})();
