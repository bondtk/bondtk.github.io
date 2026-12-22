import { gsap, ScrollTrigger, calm } from './site.js';
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];

// The device stays put while the words go by; the screen and the ring follow along.
$$('.ways').forEach(sec => {
  const ways = $$('.way', sec), shots = $$('.shot', sec), ring = $('.ring', sec); let now = 0;
  const set = (i, d) => { now = i; const w = ways[i], k = shots.findIndex(s => s.dataset.screen === w.dataset.screen); shots.forEach((s, j) => s.classList.toggle('on', j <= k));
    if (ring && w.dataset.top) { const img = $('img', shots[k]), pad = shots[0].offsetTop, h = img.offsetHeight; gsap.to(ring, { y: pad + h * w.dataset.top / 100, height: h * w.dataset.h / 100, opacity: 1, duration: d, ease: 'power3.inOut', overwrite: true }); } };
  set(0, 0); addEventListener('resize', () => set(now, 0)); addEventListener('load', () => set(now, 0));
  ways.forEach((w, i) => ScrollTrigger.create({ trigger: w, start: 'top 60%', end: 'bottom 60%', onToggle: s => s.isActive && set(i, calm ? 0 : .7) }));
});

if (!calm) {
  gsap.from('.app-head h1 > span:last-child', { yPercent: 14, opacity: 0, duration: 1.3, ease: 'power3.out' });
  // the screens come up from below, one after another, and settle on one line
  const sh = $$('.shots li'); gsap.from(sh, { opacity: 0, duration: .9, stagger: .09, delay: .15, ease: 'power2.out' });
  gsap.matchMedia().add('(min-width: 768px)', () => { gsap.fromTo(sh.map(l => l.firstElementChild), { y: i => 40 + i * 56 }, { y: 0, ease: 'none', scrollTrigger: { trigger: '.shots', start: 'top bottom', end: 'top 22%', scrub: true } }); });
  if ($('.join')) {
    gsap.fromTo('.code i, .code b', { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, stagger: .12, duration: .5, ease: 'power2.out', scrollTrigger: { trigger: '.join', start: 'top 75%', end: 'top 15%', scrub: true } });
    gsap.from('.join .phone', { y: 160, ease: 'none', scrollTrigger: { trigger: '.join .phone', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  }
  if ($('.number')) gsap.fromTo('.number .fill', { attr: { width: 0 } }, { attr: { width: 1200 }, ease: 'none', scrollTrigger: { trigger: '.number', start: 'top 78%', end: 'top 22%', scrub: true } });
  if ($('.scan')) gsap.fromTo('.scan-code', { '--b': 0 }, { '--b': 1, ease: 'none', scrollTrigger: { trigger: '.scan-code', start: 'top 70%', end: 'bottom 35%', scrub: true } });
  if ($('.pair')) { const st = { trigger: '.pair', start: 'top bottom', end: 'bottom top', scrub: true }; gsap.fromTo('.pair-words span:first-child', { xPercent: 22 }, { xPercent: -12, ease: 'none', scrollTrigger: st }); gsap.fromTo('.pair-words span:last-child', { xPercent: -14 }, { xPercent: 16, ease: 'none', scrollTrigger: st }); }
}
