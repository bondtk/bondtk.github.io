import { gsap, ScrollTrigger, calm, capture } from './site.js';
import { Glass, run } from './glass.js';

const story = document.querySelector('.story'), canvas = story.querySelector('canvas'), root = document.documentElement;
if (!calm) try { start(new Glass(canvas)); } catch (e) { story.classList.remove('live'); console.info('Showing the illustrated version instead:', e.message); }

function start(glass) {
  story.started = true; story.classList.add('live'); glass.ready.catch(() => story.classList.remove('live')); canvas.addEventListener('glasslost', () => { story.classList.remove('live'); root.classList.remove('on-paper'); });
  const $ = q => story.querySelector(q), $$ = q => [...story.querySelectorAll(q)], s = glass.state;

  // The fifteen ways to stack four layers, and the colour each one measured held up to a light.
  const names = { C: 'cyan', M: 'magenta', Y: 'yellow' };
  const MIX = [['C4', '#0ac1e6'], ['C3M1', '#77a7df'], ['C3Y1', '#58c76d'], ['C2M2', '#ab91d7'], ['C2M1Y1', '#bdbe73'], ['C2Y2', '#88c825'], ['C1M3', '#df78c6'], ['C1M2Y1', '#eea062'], ['C1M1Y2', '#f6c40a'], ['C1Y3', '#b6cd00'], ['M4', '#ff5297'], ['M3Y1', '#ff6f3c'], ['M2Y2', '#ff8400'], ['M1Y3', '#ff9400'], ['Y4', '#ecc400']];
  const USED = new Set(['C4', 'C3M1', 'C3Y1', 'C2M2', 'C2Y2', 'C1M1Y2', 'C1Y3', 'M3Y1', 'M1Y3', 'Y4']); // the ones in the dove
  const say = id => id.match(/../g).map(p => `${p[1]}\u00a0${names[p[0]]}`).join(' + ');
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const tri = $('.tri'), label = $('.mix-name'); let hand = null, shown = '';
  MIX.forEach(([id, hex], i) => { let r = 0, c = i; while (c > r) { c -= r + 1; r++; } const b = document.createElement('button'); b.type = 'button'; b.style.cssText = `--k:${hex};--c:${5 - r + c * 2}`; b.setAttribute('aria-label', say(id)); b.dataset.id = id;
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hand = id; }); b.addEventListener('pointerleave', () => { hand = null; }); b.addEventListener('focus', () => { hand = id; }); b.addEventListener('blur', () => { hand = null; }); b.addEventListener('click', () => { hand = id; }); tri.append(b); });
  const swatch = Object.fromEntries([...tri.children].map(b => [b.dataset.id, b])), hexOf = Object.fromEntries(MIX);
  const showMix = id => { if (id === shown) return; shown = id; for (const k in swatch) swatch[k].classList.toggle('hit', k === id); label.textContent = id ? say(id) + (USED.has(id) ? '' : '. Not in this piece.') : 'Fifteen mixes, four layers each.'; };

  const steps = $$('.step'), rail = $$('.rail a'), tags = $$('.tags li'), lay = $('.lay'), mm10 = $('.mm');
  const AT = [1.1, 2.7, 5.0, 7.3, 9.9], END = 12.4; let k, tl, demo = { i: -1 };

  gsap.matchMedia().add({ wide: '(min-aspect-ratio: 1/1)', tall: '(max-aspect-ratio: 1/1)' }, c => {
    const wide = c.conditions.wide, home = wide ? { x: .34, y: -.03, scale: .86 } : { x: 0, y: .36, scale: .84 };
    k = { ...home, rx: 0, ry: 0, rz: 0, paper: 0, draw: 0, ink: 1, fill: 0, explode: 0, zs: 1, layers: 10, light: 0, front: 0, bed: 0, nozzle: 0, rays: 0, bloom: .5, thread: 0, glow: 0, rayX: wide ? .95 : .7, rayY: 1.35, tag: 0, mix: -1, mixAmt: 0 };
    tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: story, start: 'top top', end: 'bottom bottom', scrub: true } });
    const card = (i, from, to) => { const parts = steps[i].querySelectorAll('.say > *'); tl.set(steps[i], { visibility: 'visible' }, from).fromTo(parts, { y: 46, opacity: 0 }, { y: 0, opacity: 1, duration: .34, stagger: .05, ease: 'power3.out' }, from); if (to) tl.to(parts, { y: -34, opacity: 0, duration: .24, stagger: .02, ease: 'power2.in' }, to).set(steps[i], { visibility: 'hidden' }, to + .34); };

    // the light table comes on
    tl.to('.open .ln > span', { yPercent: -140, duration: .5, stagger: .07, ease: 'power2.in' }, .35).to('.open .label', { opacity: 0, duration: .3 }, .35)
      .to(k, { paper: 1, duration: .55, ease: 'power2.inOut' }, .65);
    // 1 draw
    card(0, AT[0], 2.35); tl.to(k, { draw: 1, duration: 1.45, ease: 'power1.inOut' }, 1.0);
    // 2 colour
    card(1, AT[1], 4.62); tl.to(k, { fill: 1, duration: .8 }, 2.55).to(k, { ink: 0, duration: .5 }, 2.6)
      .to(k, { mixAmt: 1, duration: .15 }, 3.4).set(k, { mix: 0 }, 3.38).set(k, { mix: 1 }, 3.68).set(k, { mix: 2 }, 3.96).set(k, { mix: 3 }, 4.24).to(k, { mixAmt: 0, duration: .16 }, 4.5).set(k, { mix: -1 }, 4.6);
    // 3 stack
    card(2, AT[2], 6.75); const apart = wide ? { x: .32, y: -.03, scale: .70 } : { x: -.21, y: .34, scale: .66 };
    tl.to(k, { rx: -1.10, rz: .40, ...apart, duration: .95, ease: 'power2.inOut' }, 4.72).to(k, { zs: 2, duration: .5 }, 4.75).to(k, { explode: wide ? .43 : .40, duration: .8, ease: 'power2.inOut' }, 5.05)
      .to(k, { tag: 1, duration: .2 }, 5.7).to(k, { rz: .62, duration: 1.1, ease: 'sine.inOut' }, 5.6).to(k, { tag: 0, duration: .15 }, 6.35).to(k, { explode: 0, duration: .6, ease: 'power2.inOut' }, 6.42);
    // 4 print: the table goes dark, the piece starts again from nothing
    const bed = wide ? { x: .37, y: -.02, scale: .95 } : { x: 0, y: .34, scale: .96 };
    tl.to(k, { paper: 0, duration: .5, ease: 'power1.inOut' }, 6.88).to(k, { rx: -.98, ...bed, duration: .8, ease: 'power2.inOut' }, 6.9).to(k, { bed: 1, duration: .45 }, 7.05).set(k, { layers: 0 }, 7.34)
      .to(k, { front: .62, duration: .3 }, 7.36).to(k, { nozzle: 1, duration: .2 }, 7.36);
    card(3, AT[3], 9.55); tl.to(k, { zs: 3.4, duration: .3 }, 7.0).to(k, { layers: 10, duration: 2.0 }, 7.42).to(k, { rz: -.42, duration: 2.5, ease: 'sine.inOut' }, 7.2).to(k, { nozzle: 0, duration: .15 }, 9.36);
    // 5 hang
    tl.to(k, { front: 0, duration: .45 }, 9.6).to(k, { bed: 0, duration: .45 }, 9.55).to(k, { rx: 0, rz: 0, ...home, scale: home.scale * 1.06, duration: 1.0, ease: 'power2.inOut' }, 9.6).to(k, { zs: 1, duration: .6 }, 9.9).to(k, { thread: 1, duration: .4 }, 10.1);
    card(4, 10.15); tl.to(k, { light: 1, duration: 1.5, ease: 'power1.inOut' }, 10.35).to(k, { rays: .95, glow: .55, duration: .8 }, 10.3).to(k, { rayX: wide ? .35 : .1, duration: 1.9, ease: 'sine.inOut' }, 10.4)
      .to('.story .shade', { opacity: 1, duration: .35, ease: 'power1.in' }, END - .35);
    return () => { gsap.set(steps, { clearProps: 'visibility' }); };
  });

  // The step links jump to the middle of each step.
  const MID = [2.0, 3.25, 5.95, 8.4, 11.9];
  rail.forEach((a, i) => a.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); const r = story.getBoundingClientRect(), y = scrollY + r.top + (r.height - innerHeight) * MID[i] / tl.duration(); window.__lenis ? window.__lenis.scrollTo(y, { duration: 1.6 }) : scrollTo(0, y); }));
  gsap.from('.open .ln', { yPercent: 40, opacity: 0, duration: 1.4, stagger: .12, ease: 'power3.out', delay: .2, paused: capture }).progress(capture ? 1 : 0);

  const tour = ['C3Y1', 'C3M1', 'C2M2', 'M1Y3']; let pick = [0, 0, 0], amt = 0, lastY = scrollY, vel = 0, was = {};
  run(glass, { frame(t, dt) {
    for (const n of ['x', 'y', 'scale', 'rx', 'ry', 'rz', 'paper', 'draw', 'ink', 'fill', 'explode', 'zs', 'layers', 'light', 'front', 'bed', 'nozzle', 'rays', 'bloom', 'thread', 'glow', 'rayX', 'rayY']) s[n] = k[n];
    const now = tl.time(), inColour = now > 2.9 && now < 4.7, id = inColour ? (hand || tour[k.mix] || '') : '';
    if (id) pick = rgb(hexOf[id]); const want = hand && inColour ? 1 : k.mixAmt; amt = capture ? want : amt + (want - amt) * Math.min(1, dt * 9); s.pick = pick; s.pickAmt = amt; showMix(id);
    const onPaper = k.paper > .5 && story.getBoundingClientRect().bottom > 60; if (was.paper !== onPaper) root.classList.toggle('on-paper', was.paper = onPaper);
    // labels sit on the right-hand rim of each sheet
    if (k.tag > 0 || was.tag) { was.tag = k.tag > 0; for (let j = 0; j < 5; j++) { const z = j === 0 ? s.explode * 2 + .02 : glass.slabZ(4 - j); let best = [-1, 0]; for (let a = 0; a < 6.283; a += .16) { const q = glass.project(Math.cos(a) * .915, Math.sin(a) * .915 - .047, z); if (q[0] > best[0]) best = q; } tags[j].style.transform = `translate(${best[0] + 8}px, ${best[1] - 6}px)`; tags[j].style.opacity = k.tag; } }
    const L = Math.min(10, Math.max(1, Math.ceil(k.layers))); if (was.L !== L) { was.L = L; lay.textContent = String(L).padStart(2, '0'); mm10.textContent = (L * .2).toFixed(1); }
    let cur = -1; AT.forEach((a, i) => { const e = i < 4 ? AT[i + 1] : END, p = Math.min(1, Math.max(0, (now - a + .15) / (e - a))); rail[i].style.setProperty('--p', p.toFixed(3)); if (now >= a - .15) cur = i; });
    if (was.cur !== cur) { was.cur = cur; steps.forEach((el, i) => el.classList.toggle('on', i === cur)); rail.forEach((a, i) => i === cur ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current')); }
    const v = (scrollY - lastY) / Math.max(dt, .001); lastY = scrollY; vel += (gsap.utils.clamp(-2600, 2600, v) - vel) * Math.min(1, dt * 4);
    glass.swing.z = k.thread * (Math.sin(t * .7) * .006 + vel * 5e-6); glass.swing.y = k.thread * (Math.sin(t * .43) * .05 + vel * 1.6e-5);
  } });
}
