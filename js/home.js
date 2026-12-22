import { gsap, ScrollTrigger, calm, capture, words } from './site.js';
import { Glass, run } from './glass.js';

const hero = document.querySelector('.hero'), canvas = hero.querySelector('canvas');
const intro = document.querySelector('[data-words]');

if (!calm) {
  document.documentElement.classList.add('live-words'); const w = words(intro);
  gsap.fromTo(w, { opacity: .7, color: '#978e81' }, { opacity: 1, color: '#f4efe6', stagger: .1, duration: .35, ease: 'none', scrollTrigger: { trigger: '.intro', start: 'top 35%', end: 'bottom 130%', scrub: true } });
  try { start(new Glass(canvas)); } catch (e) { hero.classList.remove('live'); console.info('Showing the still picture instead:', e.message); }
}

function start(glass) {
  hero.started = true; hero.classList.add('live');
  glass.ready.then(() => { hero.classList.add('ready'); }).catch(() => hero.classList.remove('live'));
  canvas.addEventListener('glasslost', () => hero.classList.remove('live'));
  // the headline has an entrance and an exit; so each line has two spans in the page and they never fight
  const s = glass.state, dawn = { v: 0 }; let vel = 0, lastY = scrollY;
  Object.assign(s, { light: 0, rays: 0, glow: 0, bloom: .5 });

  // On arrival the first light just reaches the glass. After that, scrolling is the sun.
  const open = gsap.timeline({ paused: capture }).to(dawn, { v: 1, duration: 3.2, ease: 'power2.out' }, .2)
    .from('.hero h1 .ln > span', { yPercent: 140, duration: 1.3, stagger: .11, ease: 'power4.out' }, .35)
    .from('.brand', { opacity: 0, duration: 1.2 }, .1).from('.hero .cue', { opacity: 0, duration: 1 }, 1.6);
  window.__open = open;

  const mm = gsap.matchMedia();
  mm.add({ wide: '(min-aspect-ratio: 1/1)', tall: '(max-aspect-ratio: 1/1)' }, c => {
    const wide = c.conditions.wide, a = wide ? { x: .52, y: -.03, scale: .95 } : { x: .26, y: .30, scale: 1.02 };
    const b = wide ? { x: .06, y: -.02, scale: 1.34 } : { x: 0, y: .06, scale: 1.42 }, d = wide ? { x: -.50, y: -.03, scale: .93 } : { x: -.12, y: .30, scale: 1.0 };
    const k = { ...a, light: .17, rays: .95, rayX: wide ? .95 : .9, rayY: 1.35, sunX: .40, ry: wide ? -.10 : -.06, fade: 0 };
    const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom bottom', scrub: true } });
    tl.to(k, { light: 1, duration: 4.4, ease: 'power1.inOut' }, 0)
      .to('.hero .cue', { opacity: 0, duration: .5 }, .1)
      .to('.hero h1 .ln > span > span', { yPercent: -140, duration: 1.1, stagger: .16, ease: 'power2.in' }, 1.9)
      .to(k, { x: b.x, y: b.y, scale: b.scale, ry: 0, duration: 2.6, ease: 'power2.inOut' }, 1.9)
      // the sun crosses the sky, so the colour on the floor crosses the room
      .to(k, { rayX: wide ? -.95 : -.9, duration: 5, ease: 'sine.inOut' }, 2.9)
      .to(k, { sunX: .05, duration: 4, ease: 'sine.inOut' }, 3.2)
      .to(k, { x: d.x, y: d.y, scale: d.scale, ry: wide ? .10 : .06, duration: 2.6, ease: 'power2.inOut' }, 5.1)
      .set('.hero .beat2', { opacity: 1 }, 6.3)
      .fromTo('.hero .beat2 .ln > span', { yPercent: 140 }, { yPercent: 0, duration: 1.1, stagger: .18, ease: 'power3.out' }, 6.3)
      .to('.hero .shade', { opacity: 1, duration: 1.3, ease: 'power1.in' }, 8.7);
    c.k = k; start.k = k; return () => { gsap.set('.hero h1 .ln > span > span, .hero .beat2 .ln > span', { clearProps: 'transform' }); };
  });

  run(glass, { frame(t, dt) { const k = start.k; for (const n of ['x', 'y', 'scale', 'rayX', 'rayY', 'sunX', 'ry']) s[n] = k[n];
      s.light = k.light * dawn.v; s.rays = k.rays * dawn.v; s.glow = .55 * dawn.v;
      // it hangs on a thread: scrolling gives it a nudge, then it settles
      const v = (scrollY - lastY) / Math.max(dt, .001); lastY = scrollY; vel += (gsap.utils.clamp(-2600, 2600, v) - vel) * Math.min(1, dt * 4);
      glass.swing.z = Math.sin(t * .7) * .006 + vel * 5e-6; glass.swing.y = Math.sin(t * .43) * .045 + vel * 1.6e-5; } });
}

// ---- below the hero ----
// Phones have no hover: a touch lights the box, and while the boxes are stacked the one nearest the middle of the screen lights as you scroll.
const doors = [...document.querySelectorAll('.three a')], off = () => doors.forEach(d => d.classList.remove('touch'));
doors.forEach(d => { let t; const on = () => { clearTimeout(t); off(); d.classList.add('touch'); }, let_go = () => d.classList.remove('touch'); d.addEventListener('touchstart', on, { passive: true }); d.addEventListener('touchmove', let_go, { passive: true }); d.addEventListener('touchcancel', let_go); d.addEventListener('touchend', () => { t = setTimeout(let_go, 700); }); });
addEventListener('pageshow', off); // coming back with the Back button
if (!calm) gsap.matchMedia().add('(hover: none) and (max-width: 767px)', () => {
  const pick = () => { const mid = innerHeight * .52, near = doors.map(d => { const r = d.parentNode.getBoundingClientRect(); return Math.max(r.top - mid, mid - r.bottom); }), i = near.indexOf(Math.min(...near)); doors.forEach((d, n) => d.classList.toggle('lit', n === i && near[n] < 60)); };
  const st = ScrollTrigger.create({ trigger: '.three', start: 'top bottom', end: 'bottom top', onUpdate: pick, onRefresh: pick, onToggle: pick }); return () => { st.kill(); doors.forEach(d => d.classList.remove('lit')); };
});
if (!calm) {
  gsap.from('.three li', { opacity: 0, y: 36, duration: 1, stagger: .1, ease: 'power3.out', clearProps: 'all', scrollTrigger: { trigger: '.three', start: 'top 88%', once: true } });
  gsap.from('.close h2', { yPercent: 18, opacity: .45, ease: 'none', scrollTrigger: { trigger: '.close', start: 'top 85%', end: 'top 35%', scrub: true } });
}
