// Shared by every page: menu, header, smooth scrolling, and the one switch that turns motion off.
const root = document.documentElement, store = { get: () => { try { return localStorage.getItem('motion'); } catch { return null; } }, set: v => { try { localStorage.setItem('motion', v); } catch { /* private window */ } } };
export const calm = store.get() === 'off' || (store.get() !== 'on' && matchMedia('(prefers-reduced-motion: reduce)').matches);
root.classList.toggle('calm', calm);
export const capture = new URLSearchParams(location.search).has('capture'); // steady frame-by-frame recording
if (capture) window.__capture = true;
export const { gsap, ScrollTrigger, Lenis } = window;
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

if (!calm && !capture && matchMedia('(pointer: fine)').matches) { // touch scrolling is already smooth; leave it alone
  const lenis = new Lenis({ lerp: 0.11, anchors: true }); lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); window.__lenis = lenis;
}
const btn = document.querySelector('.menu-btn'), nav = document.getElementById('nav');
const setMenu = open => { root.classList.toggle('open', open); btn.setAttribute('aria-expanded', open); window.__lenis?.[open ? 'stop' : 'start'](); document.getElementById('main').inert = open; };
btn.addEventListener('click', () => setMenu(!root.classList.contains('open')));
addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('open')) { setMenu(false); btn.focus(); } });
nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
matchMedia('(min-width: 768px)').addEventListener('change', () => setMenu(false));

const top = document.querySelector('.top'); let y0 = 0;
addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - y0) > 6) { top.classList.toggle('away', y > y0 && y > 60); if (y <= 60) top.classList.remove('solid'); else if (y < y0) top.classList.add('solid'); y0 = y; } }, { passive: true });

// The motion button says what is going on, and the reload it needs brings you back to the same spot.
const m = document.querySelector('.motion'), memo = { take: () => { try { const v = JSON.parse(sessionStorage.getItem('motion-spot')); sessionStorage.removeItem('motion-spot'); return v; } catch { return null; } }, keep: v => { try { sessionStorage.setItem('motion-spot', JSON.stringify(v)); } catch { /* private window */ } } };
if (m) {
  if (calm) m.textContent = 'Motion is off. Turn it back on';
  m.addEventListener('click', e => { store.set(calm ? 'on' : 'off'); memo.keep({ page: location.pathname, top: m.getBoundingClientRect().top, keys: !e.detail }); location.reload(); });
  const back = memo.take();
  if (back && back.page === location.pathname) {  // pages are a different height with motion off, so line up the button itself, not the scroll number
    let mine = true; const put = () => { if (!mine) return; const y = m.getBoundingClientRect().top + scrollY - back.top; if (Math.abs(y - scrollY) < 1) return; window.__lenis ? window.__lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y); }, stop = () => { mine = false; ro.disconnect(); ScrollTrigger.removeEventListener('refresh', put); };
    const ro = new ResizeObserver(() => { window.__lenis?.resize(); put(); }); ro.observe(document.body); ScrollTrigger.addEventListener('refresh', put); addEventListener('load', () => { put(); setTimeout(() => { put(); stop(); }, 1500); });
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(k => addEventListener(k, stop, { once: true, passive: true }));
    if (back.keys) m.focus({ preventScroll: true });
    const say = document.createElement('span'); say.className = 'sr'; say.setAttribute('role', 'status'); m.after(say); setTimeout(() => { say.textContent = calm ? 'Motion is off.' : 'Motion is on.'; }, 600);
  }
}

// Split a sentence into words that brighten as it is read. Screen readers get the plain sentence.
export function words(el) { const text = el.textContent.trim(); el.innerHTML = `<span class="sr">${text}</span><span aria-hidden="true">${text.split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ')}</span>`; return el.querySelectorAll('.w'); }
document.fonts?.ready.then(() => ScrollTrigger.refresh());
