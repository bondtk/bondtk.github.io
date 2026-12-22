import './site.js';
const form = document.querySelector('.ct form'), say = form.querySelector('.ct-say'), send = form.querySelector('button'), fields = ['name', 'email', 'message'].map(n => form.elements[n]);
const check = f => { const bad = !f.value.trim() ? { name: 'What should I call you?', email: 'I need an email to write back to.', message: 'Say a little something first.' }[f.name] : f.validity.typeMismatch ? 'That email doesn’t look right.' : ''; f.setAttribute('aria-invalid', !!bad); document.getElementById('e-' + f.name).textContent = bad; return !bad; };
fields.forEach(f => f.addEventListener('input', () => { if (f.getAttribute('aria-invalid') === 'true') check(f); }));
form.addEventListener('submit', async e => { e.preventDefault(); const bad = fields.filter(f => !check(f)); if (bad.length) { bad[0].focus(); return; }
  send.disabled = true; send.textContent = 'Sending…'; say.textContent = ''; let ok = false;
  try { ok = (await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })).ok; } catch { /* offline, or the service is down */ }
  if (ok) { [...form.children].forEach(c => { if (c !== say) c.hidden = true; }); say.textContent = say.dataset.ok; } else { send.disabled = false; send.textContent = 'Send message'; say.textContent = say.dataset.bad; } say.focus(); });
