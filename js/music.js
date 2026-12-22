import { calm } from './site.js';
import { wave } from './wave.js';
const bar = document.querySelector('.player'), audio = bar.querySelector('audio'), pp = bar.querySelector('.pp'), seek = bar.querySelector('.seek'), time = bar.querySelector('.time'), title = bar.querySelector('.p-title');
let song = null, ear = null, bins = null; const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
wave(document.querySelector('.m-head .wave'), { y: .42, level: () => { if (!ear || audio.paused) return 0; ear.getByteTimeDomainData(bins); let m = 0; for (const b of bins) m = Math.max(m, Math.abs(b - 128)); return m / 80; } });
// One audio element, so only one song can ever play. The line on the page listens to it.
function listen() { if (ear || calm) return; try { const c = new AudioContext(), src = c.createMediaElementSource(audio); ear = c.createAnalyser(); ear.fftSize = 512; bins = new Uint8Array(ear.fftSize); src.connect(ear); ear.connect(c.destination); } catch { ear = null; } }
document.querySelectorAll('.song[data-src]').forEach(li => li.querySelector('.play').addEventListener('click', () => { if (song === li) { audio.paused ? audio.play() : audio.pause(); return; } song = li; audio.src = li.dataset.src; title.textContent = li.querySelector('h3').textContent; bar.hidden = false; listen(); audio.play(); }));
const paint = () => { const on = !audio.paused; bar.classList.toggle('on', on); pp.setAttribute('aria-label', on ? 'Pause' : 'Play'); document.querySelectorAll('.song').forEach(li => { const me = on && li === song; li.classList.toggle('on', me); li.querySelector('.play').setAttribute('aria-label', `${me ? 'Pause' : 'Play a sample of'} ${li.querySelector('h3').textContent}`); }); };
for (const e of ['play', 'pause', 'ended']) audio.addEventListener(e, paint);
pp.addEventListener('click', () => audio.paused ? audio.play() : audio.pause()); audio.addEventListener('loadedmetadata', () => { seek.max = audio.duration; });
audio.addEventListener('timeupdate', () => { seek.value = audio.currentTime; time.textContent = clock(audio.currentTime); seek.setAttribute('aria-valuetext', `${clock(audio.currentTime)} of ${clock(audio.duration || 0)}`); }); seek.addEventListener('input', () => { audio.currentTime = seek.value; });
