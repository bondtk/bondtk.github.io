import { gsap, ScrollTrigger, calm } from './site.js';
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)], box = $('.box'), b = q => box.querySelector(q), tiles = $$('.tile');

// ---- sun catchers come to life: the sun comes up as you scroll to one, or as soon as you point at it ----
$$('.sun').forEach((tile, i) => {
  const art = tile.querySelector('.t-art'), hang = tile.querySelector('.hang'), lit = tile.querySelector('.lit'), glow = () => { if (lit.currentSrc) art.style.setProperty('--glow', `url("${lit.currentSrc}")`); }; if (lit) lit.complete ? glow() : lit.addEventListener('load', glow, { once: true });  // a window photo has no thread to swing on: it just gets its sunrise
  if (calm) return; const s = { scroll: 0, dawn: 0, hover: 0, lit: 0 }, paint = () => art.style.setProperty('--lit', s.lit.toFixed(3)), to = gsap.quickTo(s, 'lit', { duration: .7, ease: 'power2.out', onUpdate: paint }), set = () => to(Math.max(s.hover, s.scroll * s.dawn)); paint();
  gsap.to(s, { dawn: 1, duration: 1.8, delay: .25 + i * .18, ease: 'power1.inOut', onUpdate: set });
  ScrollTrigger.create({ trigger: tile, start: 'top 96%', end: 'top 52%', onUpdate: t => { s.scroll = t.progress; set(); }, onRefresh: t => { s.scroll = t.progress; set(); } });
  const swing = hang ? gsap.quickTo(hang, 'rotation', { duration: 1.3, ease: 'elastic.out(1, .35)' }) : () => {};
  if (hang) gsap.fromTo(hang, { rotation: i % 2 ? 2 : -2 }, { rotation: 0, duration: 2.4, ease: 'elastic.out(1, .4)', scrollTrigger: { trigger: tile, start: 'top 92%', once: true } });
  if (matchMedia('(hover: hover)').matches) { tile.addEventListener('pointerenter', e => { const r = art.getBoundingClientRect(); s.hover = 1; set(); swing(e.clientX < r.left + r.width / 2 ? -2.4 : 2.4); clearTimeout(s.t); s.t = setTimeout(() => swing(0), 160); }); tile.addEventListener('pointerleave', () => { s.hover = 0; set(); }); }
  tile.addEventListener('focusin', () => { s.hover = 1; set(); }); tile.addEventListener('focusout', () => { s.hover = 0; set(); });
});

// ---- the filter row ----
const fit = n => { const c = $('.tiles').classList; c.toggle('odd', n % 2); c.toggle('one', n % 3 === 1); c.toggle('two', n % 3 === 2); }; fit(tiles.length);  // the how-to tile stretches to finish its row
const buttons = $$('.filters button'), count = $('#count'), known = c => buttons.some(k => k.dataset.show === c);
function filter(cat, move = true) {
  const go = () => { $$('[data-cat]').forEach(e => { e.hidden = !!cat && e.dataset.cat !== cat; }); buttons.forEach(k => k.setAttribute('aria-pressed', k.dataset.show === cat)); fit(tiles.filter(t => !t.hidden).length); ScrollTrigger.refresh(); };
  if (move && !calm && document.startViewTransition) { tiles.forEach((t, i) => { t.style.viewTransitionName = `tile-${i}`; }); document.startViewTransition(go).finished.finally(() => tiles.forEach(t => { t.style.viewTransitionName = ''; })); } else go();
}
buttons.forEach(k => k.addEventListener('click', () => { const c = k.dataset.show; filter(c); history.replaceState(null, '', c ? '#' + c : location.pathname); count.textContent = `${tiles.filter(t => t.querySelector('[data-piece]') && (!c || t.dataset.cat === c)).length} shown`; k.scrollIntoView({ block: 'nearest', inline: 'center', behavior: calm ? 'auto' : 'smooth' }); }));

// ---- the big view: a native dialog, so the keyboard stays inside it and goes back where it came from ----
const links = $$('[data-piece]'), item = new Map(links.map(a => [a, JSON.parse(a.dataset.piece)])); let list = links, at = 0;
const knob = b('.toggle'), light = on => { knob.setAttribute('aria-checked', on); box.classList.toggle('off', !on); }; knob.addEventListener('click', () => light(knob.getAttribute('aria-checked') !== 'true'));
const src = (im, name, w) => { im.onerror = () => { im.onerror = null; im.src = `images/${name}-${w}.webp`; }; im.src = `images/${name}-${w}.avif`; };
const width = k => k.find(w => w >= innerWidth * devicePixelRatio * .62) || k[k.length - 1];
function photo(d, n) { const p = d.ph[n], im = b('.b-lit'), un = b('.b-unlit'), sun = !!p.s; box.classList.toggle('is-sun', sun); b('.b-sw').hidden = un.hidden = !sun; un.removeAttribute('src'); if (sun) src(un, p.i.replace(/-lit$/, '-unlit'), width(p.k)); light(true); im.classList.add('swap'); im.removeAttribute('src'); im.onload = () => im.classList.remove('swap'); src(im, p.i, width(p.k)); im.alt = p.a; [...b('.b-thumbs').children].forEach((t, i) => t.setAttribute('aria-pressed', i === n)); }
function show(i) { at = (i + list.length) % list.length; const d = item.get(list[at]), put = (q, v) => { b(q).textContent = v; };
  b('.b-thumbs').replaceChildren(...(d.ph.length > 1 ? d.ph.map((p, n) => { const t = document.createElement('button'), im = new Image(); t.type = 'button'; t.setAttribute('aria-label', `Picture ${n + 1} of ${d.ph.length}${p.s ? ', with a light switch' : ''}`); src(im, p.i, p.k[0]); im.alt = ''; t.append(im); t.addEventListener('click', () => photo(d, n)); return t; }) : [])); photo(d, 0);
  put('h2', d.n); put('.b-line', d.l); put('.b-story', d.s); put('.b-size', d.z); put('.b-panes', d.p); put('.b-made', d.m); b('.b-pr').hidden = !d.p; b('.b-how').hidden = !d.sun;
  const note = b('.b-note'), cut = d.q.indexOf('TODO(Troy)'); note.textContent = cut < 0 ? d.q : d.q.slice(0, cut); if (cut >= 0) { const x = document.createElement('span'); x.className = 'todo'; x.textContent = d.q.slice(cut); note.append(x); }
  const y = b('.b-etsy'); y.hidden = !d.e; y.replaceChildren(); if (d.e) { const l = document.createElement('a'); l.className = 'btn solid'; l.target = '_blank'; l.rel = 'noopener'; l.href = d.e; l.textContent = 'Buy on Etsy'; y.append(l); } box.scrollTop = 0; }
function open(a) { list = links.filter(l => !l.closest('[hidden]')); if (!list.includes(a)) list = links; show(list.indexOf(a)); box.showModal(); box.scrollTop = 0; window.__lenis?.stop(); document.documentElement.style.overflow = 'hidden'; }
links.forEach(a => a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); open(a); }));
box.addEventListener('close', () => { window.__lenis?.start(); document.documentElement.style.overflow = ''; list[at].focus({ preventScroll: true }); });
b('.b-close').addEventListener('click', () => box.close()); b('.b-prev').addEventListener('click', () => show(at - 1)); b('.b-next').addEventListener('click', () => show(at + 1));
box.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });

// a link can point at a category (making.html#sun-catchers) or at one print (making.html#dove)
const arrive = () => { const h = decodeURIComponent(location.hash.slice(1)); if (!h) return; if (known(h)) filter(h, false); else { const a = links.find(l => item.get(l).id === h); if (a && !box.open) open(a); } }; arrive(); addEventListener('hashchange', arrive);

// ---- the light switch: it is dark until you get there, then someone finds the switch ----
const sw = $('.switch'), sk = sw.querySelector('.toggle'); let touched = false; const lamp = on => { sk.setAttribute('aria-checked', on); sw.classList.toggle('off', !on); };
sk.addEventListener('click', () => { touched = true; lamp(sk.getAttribute('aria-checked') !== 'true'); });
if (!calm) { lamp(false); ScrollTrigger.create({ trigger: '.sw-art', start: 'center 62%', once: true, onEnter: () => { if (!touched) lamp(true); } }); }
// YouTube loads only after a click.
$$('.vid').forEach(v => v.addEventListener('click', () => { const f = document.createElement('iframe'); f.src = `https://www.youtube-nocookie.com/embed/${v.dataset.yt}?autoplay=1`; f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.allowFullscreen = true; f.title = v.getAttribute('aria-label'); const d = document.createElement('div'); d.className = 'vid'; d.append(f); v.replaceWith(d); f.focus(); }));
