import { gsap, calm } from './site.js';
if (!calm) document.querySelectorAll('.lab').forEach(s => {
  gsap.from(s.querySelector('h2'), { x: 90, opacity: .5, ease: 'none', scrollTrigger: { trigger: s, start: 'top 95%', end: 'top 45%', scrub: true } });
  s.querySelectorAll('.lab-shot > *').forEach(el => gsap.fromTo(el, { '--on': 0 }, { '--on': 1, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 78%' } }));
});
