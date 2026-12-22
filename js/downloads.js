import { calm } from './site.js';
const rows = [...document.querySelectorAll('.files li')], none = document.querySelector('.none');
document.getElementById('find').addEventListener('input', e => { const q = e.target.value.trim().toLowerCase(); let n = 0; rows.forEach(r => { r.hidden = !r.dataset.find.includes(q); n += !r.hidden; }); none.hidden = n > 0; });
document.querySelectorAll('.look').forEach(b => { b.setAttribute('aria-expanded', 'false'); b.addEventListener('click', async () => {
  const li = b.closest('li'), open = li.querySelector('.stage3d'); if (open) { open.remove(); b.setAttribute('aria-expanded', 'false'); return; }
  const box = document.createElement('div'); box.className = 'stage3d'; box.innerHTML = '<canvas tabindex="0" role="img"></canvas><p role="status">Loading</p>'; box.querySelector('canvas').setAttribute('aria-label', `${b.dataset.name} in 3D. Arrow keys turn it.`); li.append(box); b.setAttribute('aria-expanded', 'true');
  try { await (await import('./model.js')).look(box, b.dataset.model, calm); box.querySelector('p').textContent = 'Drag to turn it'; } catch { box.querySelector('p').textContent = 'This browser can’t show it in 3D. The picture and the download still work.'; } }); });
