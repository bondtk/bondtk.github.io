import { gsap, calm } from './site.js';
// rust lines draw across the timeline as you reach each year
if (!calm) { document.querySelectorAll('.ab-time li').forEach(li => gsap.fromTo(li, { '--p': 0 }, { '--p': 1, ease: 'none', scrollTrigger: { trigger: li, start: 'top 92%', end: 'top 55%', scrub: true } }));
  if (document.querySelector('.ab-head')) gsap.fromTo('.ab-head figure img', { scale: 1.12, clipPath: 'inset(0 0 100% 0)' }, { scale: 1, clipPath: 'inset(0 0 0% 0)', duration: 1.5, ease: 'power4.inOut' });
  document.querySelectorAll('.sv-steps h3').forEach(h => gsap.from(h, { x: 90, opacity: .5, ease: 'none', scrollTrigger: { trigger: h, start: 'top 95%', end: 'top 60%', scrub: true } })); }
