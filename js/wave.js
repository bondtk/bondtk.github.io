// A thin rust line that rests nearly flat, and wakes up when you scroll or when a song plays.
import { calm, capture } from './site.js';
export function wave(canvas, { color = '#c05b3b', level = () => 0, y = .62 } = {}) {
  const c = canvas.getContext('2d'); let w, h, d, on = false, energy = .3, last = scrollY, t0 = 0, raf = 0;
  const size = () => { d = Math.min(2, devicePixelRatio); w = canvas.clientWidth; h = canvas.clientHeight; canvas.width = w * d; canvas.height = h * d; draw(1.6); };
  function draw(t) {
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); c.lineWidth = 2; c.strokeStyle = color; c.lineJoin = 'round'; c.beginPath();
    for (let x = 0; x <= w; x += 3) { const u = x / w, env = Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.02)), 1.4); // packets of sound, not a tidy sine
      const v = Math.sin(u * 61 + t * 2.1) * Math.sin(u * 7.3 - t * .7) + .55 * Math.sin(u * 133 - t * 3.3) * Math.sin(u * 4.1 + t * .5) + .3 * Math.sin(u * 23 + t);
      const yy = h * y + v * env * h * .24 * energy; x ? c.lineTo(x, yy) : c.moveTo(x, yy); }
    c.stroke();
  }
  function tick(ms) { const t = ms / 1000, dt = Math.min(.05, t - t0); t0 = t; const speed = Math.min(1, Math.abs(scrollY - last) / 40); last = scrollY; const want = Math.max(.3, speed, level()); energy += (want - energy) * (want > energy ? .16 : 1.6 * dt); draw(t); if (on) raf = requestAnimationFrame(tick); }
  new ResizeObserver(size).observe(canvas); size();
  if (!calm && !capture) new IntersectionObserver(([e]) => { on = e.isIntersecting; cancelAnimationFrame(raf); if (on) raf = requestAnimationFrame(tick); }).observe(canvas);
}
