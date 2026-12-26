// Olive Has the Keys' painted surfaces: water with light in it, dark tiles, wave-striped walls, plates, dials. All canvases.
import { rnd } from '../build-kit.js';
import { DIALS } from './data.js';

export const C = { teal: '#3ff0d0', pink: '#ff4fd8', cyan: '#7fd8ff', foam: '#e6fbff', navy: '#04142a', deep: '#062443', coral: '#ff7d6b', gold: '#ffd76a' };
const TAU = Math.PI * 2;
export const HEAD = (px) => `800 ${px}px Syne, sans-serif`;
export const BODY = (px, weight = 700) => `${weight} ${px}px Nunito, sans-serif`;
const fill = (c, w, h, color) => { c.fillStyle = color; c.fillRect(0, 0, w, h); };
export function text(c, str, x, y, font, color, { align = 'center', max } = {}) { c.font = font; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(str, x, y, max); }
const round = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
function wrapped(c, str, x, y, width, line) { for (const para of String(str).split('\n')) { let row = ''; for (const word of para.split(' ')) { const t = row ? `${row} ${word}` : word; if (row && c.measureText(t).width > width) { c.fillText(row, x, y); y += line; row = word; } else row = t; } c.fillText(row, x, y); y += line; } return y; }

export function floor(c, w, h) { fill(c, w, h, '#12405a'); const r = rnd(3), n = 4, s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const k = r(); c.fillStyle = `rgb(${14 + k * 12},${58 + k * 18},${82 + k * 20})`; round(c, i * s + 2, j * s + 2, s - 4, s - 4, 7); c.fill(); } c.fillStyle = 'rgba(190,240,255,0.08)'; for (let i = 0; i < 260; i++) c.fillRect(r() * w, r() * h, 2, 2); }
// a wall: deep blue, with one long wave of light tiles at shoulder height (one picture is 2.5 m high)
export function wall(c, w, h) {
  fill(c, w, h, '#114366');
  c.strokeStyle = 'rgba(150,220,255,0.07)'; c.lineWidth = 2; for (let x = 0; x < w; x += w / 8) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
  [['#1c6f86', 0.6, 26], ['#2fb4b4', 0.655, 9], ['#154f70', 0.72, 20]].forEach(([col, y, t], k) => { c.strokeStyle = col; c.lineWidth = t; c.beginPath(); for (let x = -8; x <= w + 8; x += 6) { const v = h * y + Math.sin((x / w) * TAU * 2 + k * 0.9) * h * 0.022; if (x < 0) c.moveTo(x, v); else c.lineTo(x, v); } c.stroke(); });
}
export function ceiling(c, w, h) { fill(c, w, h, '#06203a'); const r = rnd(9); for (let i = 0; i < 46; i++) { const x = r() * w, y = r() * h, s = 1 + r() * 2.2; c.fillStyle = ['#7fd8ff', '#3ff0d0', '#ffffff'][i % 3]; c.globalAlpha = 0.25 + r() * 0.6; c.beginPath(); c.arc(x, y, s, 0, TAU); c.fill(); } c.globalAlpha = 1; }
// water seen from the side: light falling in from the top
export const water = (top, mid, low, rays = 0.22, seed = 5) => (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(0.45, mid); g.addColorStop(1, low); c.fillStyle = g; c.fillRect(0, 0, w, h);
  const r = rnd(seed); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) { const x = r() * w, t = 12 + r() * w * 0.09, d = w * (0.05 + r() * 0.12), q = c.createLinearGradient(0, 0, 0, h * 0.95); q.addColorStop(0, `rgba(190,250,255,${rays * (0.4 + r() * 0.6)})`); q.addColorStop(1, 'rgba(190,250,255,0)'); c.fillStyle = q; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + t, 0); c.lineTo(x + t * 1.7 - d, h); c.lineTo(x - t * 0.7 - d, h); c.fill(); }
  for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(200,250,255,${0.05 + r() * 0.16})`; c.beginPath(); c.arc(r() * w, r() * h, 1 + r() * 2.6, 0, TAU); c.fill(); } c.globalCompositeOperation = 'source-over';
};
// the net of light that water throws on a floor (tiles without a seam: every line is a sum of whole waves)
export function caustics(c, w, h) {
  const img = c.createImageData(w, h), d = img.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = (x / w) * TAU, v = (y / h) * TAU; let s = 0; for (const [a, b, p, q] of [[1, 2, 0, 1.3], [2, -1, 1, 1.1], [-1, 3, 2, 0.9], [3, 1, 4, 0.8]]) s += Math.sin(a * u + b * v + p + q * Math.sin(b * u - a * v + p)); const k = Math.max(0, 1 - Math.abs(s) * 1.5) ** 2.2, i = (y * w + x) * 4; d[i] = 120 * k; d[i + 1] = 235 * k; d[i + 2] = 255 * k; d[i + 3] = 255; }
  c.putImageData(img, 0, 0);
}
export function sand(c, w, h) { fill(c, w, h, '#c9b58c'); const r = rnd(8); for (let i = 0; i < 1500; i++) { c.fillStyle = ['#e6d6ad', '#a8946e', '#d9c599'][i % 3]; c.globalAlpha = 0.5; c.fillRect(r() * w, r() * h, 2, 2); } c.globalAlpha = 1; }
export function glint(c, w, h) { c.clearRect(0, 0, w, h); for (const [x, t, a] of [[0.12, 0.05, 0.5], [0.2, 0.015, 0.35], [0.72, 0.09, 0.3]]) { c.fillStyle = `rgba(220,250,255,${a})`; c.beginPath(); c.moveTo(w * (x + 0.12), 0); c.lineTo(w * (x + t + 0.12), 0); c.lineTo(w * (x + t - 0.06), h); c.lineTo(w * (x - 0.06), h); c.fill(); } }
export function blob(c, w, h) { const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(0,8,18,0.62)'); g.addColorStop(0.55, 'rgba(0,8,18,0.4)'); g.addColorStop(1, 'rgba(0,8,18,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
// one wet print: a curl of an arm and its suckers
export function print(c, w, h) { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(150,240,255,0.55)'; c.lineWidth = w * 0.13; c.lineCap = 'round'; c.beginPath(); c.arc(w * 0.5, h * 0.5, w * 0.3, 0.5, 4.9); c.stroke(); for (let i = 0; i < 8; i++) { const a = 0.55 + i * 0.6, x = w * 0.5 + Math.cos(a) * w * 0.3, y = h * 0.5 + Math.sin(a) * w * 0.3; c.fillStyle = '#e6fbff'; c.beginPath(); c.arc(x, y, w * 0.05, 0, TAU); c.fill(); c.fillStyle = '#1c6f86'; c.beginPath(); c.arc(x, y, w * 0.02, 0, TAU); c.fill(); } }

// ----- Signs, plates, screens -----
const card = (c, w, h, edge, bg = '#052038') => { fill(c, w, h, bg); c.strokeStyle = edge; c.lineWidth = Math.max(3, h * 0.025); round(c, w * 0.02 + 2, h * 0.03 + 2, w * 0.96 - 4, h * 0.94 - 4, h * 0.08); c.stroke(); };
export function sign(c, w, h, { t, sub = '', color = C.teal }) { card(c, w, h, color); text(c, t, w / 2, h * (sub ? 0.4 : 0.53), HEAD(h * (sub ? 0.36 : 0.5)), color, { max: w * 0.88 }); if (sub) text(c, sub, w / 2, h * 0.75, BODY(h * 0.19), C.foam, { max: w * 0.88 }); }
export function plate(c, w, h, { title = '', values = [0, 0, 0] } = {}) { card(c, w, h, C.cyan, '#e8f6f4'); text(c, title.toUpperCase(), w / 2, h * 0.19, HEAD(h * 0.15), '#07426a', { max: w * 0.88 }); DIALS.forEach((d, i) => { const x = w * (0.2 + i * 0.3); c.fillStyle = ['#ff7d6b', '#2fa8c9', '#e0a52c'][i]; round(c, x - w * 0.125, h * 0.34, w * 0.25, h * 0.5, h * 0.06); c.fill(); text(c, d.name, x, h * 0.45, BODY(h * 0.12, 800), '#fff'); text(c, `${d.values[values[i]]}${d.unit}`, x, h * 0.67, HEAD(h * 0.2), '#fff', { max: w * 0.23 }); }); }
export function lock(c, w, h, { open = false } = {}) { card(c, w, h, open ? '#7dff9a' : C.coral); text(c, open ? 'HALLS OPEN' : 'NIGHT LOCK', w / 2, h * 0.16, HEAD(h * 0.13), open ? '#7dff9a' : C.coral, { max: w * 0.86 }); for (let i = 0; i < 3; i++) { const x = w * (0.23 + i * 0.27); c.fillStyle = '#0c3a58'; round(c, x - w * 0.1, h * 0.32, w * 0.2, h * 0.32, h * 0.04); c.fill(); text(c, open ? '✓' : '?', x, h * 0.49, HEAD(h * 0.2), open ? '#7dff9a' : C.foam); } text(c, open ? 'good night, everybody' : 'how many friends?', w / 2, h * 0.82, BODY(h * 0.1), C.foam, { max: w * 0.86 }); }
export function deskNote(c, w, h) { fill(c, w, h, '#fff3c9'); c.fillStyle = '#23405a'; c.font = HEAD(h * 0.13); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('NIGHT LOCK', w / 2, h * 0.17, w * 0.86); c.font = BODY(h * 0.082); c.textAlign = 'left'; wrapped(c, 'For the new people:\nthe code is how many friends sleep in the front hall.', w * 0.09, h * 0.36, w * 0.84, h * 0.115); }
export function careCard(c, w, h) { fill(c, w, h, '#ffe3ef'); c.fillStyle = C.pink; c.fillRect(0, 0, w, h * 0.17); text(c, 'OLIVE', w / 2, h * 0.09, HEAD(h * 0.12), '#fff'); c.fillStyle = '#5b2a5c'; c.font = BODY(h * 0.062); c.textAlign = 'left'; wrapped(c, 'Octopus, 3 years old, too clever.\n\nHow she likes her water: press E to read.\n\nFavorite toy: the red crab.', w * 0.08, h * 0.25, w * 0.86, h * 0.082); }
export function gauge(c, w, h, { dial = 0, v = 0, ok = false } = {}) {
  const d = DIALS[dial], col = ok ? '#7dff9a' : [C.coral, C.cyan, C.gold][dial]; fill(c, w, h, '#052038'); c.strokeStyle = col; c.lineWidth = w * 0.03; round(c, w * 0.04, h * 0.03, w * 0.92, h * 0.94, w * 0.1); c.stroke();
  text(c, d.name.toUpperCase(), w / 2, h * 0.13, HEAD(h * 0.11), col); for (let i = 0; i < 5; i++) { const a = Math.PI * (0.82 + i * 0.34), on = i === v; c.fillStyle = on ? col : 'rgba(160,220,255,0.28)'; c.beginPath(); c.arc(w / 2 + Math.cos(a) * w * 0.34, h * 0.58 + Math.sin(a) * w * 0.34, w * (on ? 0.055 : 0.03), 0, TAU); c.fill(); }
  text(c, `${d.values[v]}${d.unit}`, w / 2, h * 0.58, HEAD(h * 0.2), C.foam, { max: w * 0.5 }); text(c, ok ? 'just right' : 'E up · Q down', w / 2, h * 0.88, BODY(h * 0.09), ok ? '#7dff9a' : C.foam, { max: w * 0.8 });
}
export function controls(c, w, h, { tokens = 0, done = false } = {}) {
  card(c, w, h, C.gold, '#0a2b45'); text(c, 'DRIVE PIP', w * 0.05, h * 0.25, HEAD(h * 0.27), C.gold, { align: 'left', max: w * 0.4 }); text(c, done ? 'thank you, captain' : tokens < 3 ? 'three tokens, please' : 'fetch the red crab', w * 0.05, h * 0.62, BODY(h * 0.18), C.foam, { align: 'left', max: w * 0.42 });
  for (let i = 0; i < 3; i++) { const x = w * (0.62 + i * 0.13), y = h * 0.48; c.fillStyle = i < tokens ? '#c98a2e' : '#041524'; c.strokeStyle = C.gold; c.lineWidth = h * 0.03; c.beginPath(); c.arc(x, y, h * 0.27, 0, TAU); c.fill(); c.stroke(); if (i < tokens) text(c, 'O', x, y + h * 0.02, HEAD(h * 0.34), '#ffe9a8'); }
}
export function arrow(c, w, h, { dir = 0, on = false } = {}) { c.clearRect(0, 0, w, h); c.translate(w / 2, h / 2); c.rotate([Math.PI, -Math.PI / 2, Math.PI / 2, 0][dir]); c.fillStyle = on ? '#3a1c00' : '#2c3d4a'; c.beginPath(); c.moveTo(w * 0.32, 0); c.lineTo(-w * 0.02, -h * 0.3); c.lineTo(-w * 0.02, -h * 0.12); c.lineTo(-w * 0.3, -h * 0.12); c.lineTo(-w * 0.3, h * 0.12); c.lineTo(-w * 0.02, h * 0.12); c.lineTo(-w * 0.02, h * 0.3); c.fill(); c.setTransform(1, 0, 0, 1, 0, 0); }
export function shutter(c, w, h, { t = '', sub = '', color = C.teal } = {}) {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#17506c'); g.addColorStop(1, '#103b56'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(4,20,40,0.55)'; c.lineWidth = 3; for (let y = 0; y < h; y += h / 14) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  c.strokeStyle = color; c.lineWidth = w * 0.02; c.beginPath(); c.arc(w / 2, h * 0.38, w * 0.24, 0, TAU); c.stroke(); c.fillStyle = color; c.beginPath(); c.ellipse(w * 0.48, h * 0.38, w * 0.13, w * 0.075, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(w * 0.58, h * 0.38); c.lineTo(w * 0.67, h * 0.38 - w * 0.07); c.lineTo(w * 0.67, h * 0.38 + w * 0.07); c.fill(); c.fillStyle = '#103b56'; c.beginPath(); c.arc(w * 0.41, h * 0.37, w * 0.014, 0, TAU); c.fill();
  text(c, t, w / 2, h * 0.64, HEAD(w * 0.11), C.foam, { max: w * 0.86 }); text(c, sub, w / 2, h * 0.73, BODY(w * 0.062), color, { max: w * 0.86 });
}
export const poster = (kind) => (c, w, h) => {
  const [bg, fg, t, sub] = { whale: ['#0f5f7d', '#ffd76a', 'BIG FRIENDS', 'every Sunday at two'], jelly: ['#4b1c62', '#ff8fe6', 'NO BONES', 'no brain, no worries'], olive: ['#0d3a5c', '#ff7d6b', 'HAVE YOU SEEN', 'this octopus? (you haven\'t)'], tide: ['#1c6f86', '#e6fbff', 'TOUCH POOL', 'two fingers, please'] }[kind]; fill(c, w, h, bg); c.fillStyle = fg;
  if (kind === 'whale') { c.beginPath(); c.ellipse(w * 0.46, h * 0.4, w * 0.3, h * 0.13, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(w * 0.7, h * 0.4); c.quadraticCurveTo(w * 0.84, h * 0.36, w * 0.9, h * 0.24); c.quadraticCurveTo(w * 0.78, h * 0.25, w * 0.76, h * 0.29); c.quadraticCurveTo(w * 0.7, h * 0.2, w * 0.64, h * 0.24); c.quadraticCurveTo(w * 0.72, h * 0.3, w * 0.62, h * 0.38); c.fill(); c.fillStyle = bg; c.beginPath(); c.arc(w * 0.28, h * 0.38, w * 0.018, 0, TAU); c.fill(); }
  if (kind === 'jelly' || kind === 'olive') { c.beginPath(); c.arc(w * 0.5, h * 0.33, w * 0.21, Math.PI, 0); c.lineTo(w * 0.71, h * 0.38); c.lineTo(w * 0.29, h * 0.38); c.fill(); c.strokeStyle = fg; c.lineWidth = w * 0.03; c.lineCap = 'round'; for (let i = 0; i < 6; i++) { const x = w * (0.32 + i * 0.072); c.beginPath(); c.moveTo(x, h * 0.38); c.bezierCurveTo(x - w * 0.05, h * 0.46, x + w * 0.06, h * 0.52, x, h * 0.6); c.stroke(); } if (kind === 'olive') { c.fillStyle = bg; for (const s of [-1, 1]) { c.beginPath(); c.arc(w * (0.5 + s * 0.08), h * 0.31, w * 0.03, 0, TAU); c.fill(); } } }
  if (kind === 'tide') { for (const [x, y, r, a] of [[0.36, 0.33, 0.17, 0], [0.66, 0.44, 0.14, 0.4]]) { c.beginPath(); for (let i = 0; i < 10; i++) { const q = a - Math.PI / 2 + i * Math.PI / 5, s = i % 2 ? 0.42 : 1; c.lineTo(w * x + Math.cos(q) * w * r * s, h * y + Math.sin(q) * w * r * s); } c.closePath(); c.fill(); } }
  text(c, t, w / 2, h * 0.75, HEAD(h * 0.085), fg, { max: w * 0.86 }); text(c, sub, w / 2, h * 0.85, BODY(h * 0.05), '#fff', { max: w * 0.86 });
};
export function street(c, w, h) {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0a1730'); g.addColorStop(0.6, '#1b2c4e'); g.addColorStop(1, '#2a3c5c'); c.fillStyle = g; c.fillRect(0, 0, w, h); const r = rnd(6);
  for (let x = 0; x < w;) { const t = 60 + r() * 90, q = h * (0.3 + r() * 0.42); c.fillStyle = ['#0b1428', '#101c36', '#0d1830'][Math.floor(r() * 3)]; c.fillRect(x, h - q, t, q); for (let a = x + 10; a < x + t - 14; a += 20) for (let b = h - q + 12; b < h - 14; b += 24) if (r() < 0.32) { c.fillStyle = ['#ffd28a', '#ffc46a', '#bfe4ff'][Math.floor(r() * 3)]; c.globalAlpha = 0.5 + r() * 0.5; c.fillRect(a, b, 10, 13); c.globalAlpha = 1; } x += t; }
}
export function pizza(c, w, h) { fill(c, w, h, '#e9d3b0'); c.strokeStyle = '#d2402f'; c.lineWidth = w * 0.04; c.strokeRect(w * 0.05, h * 0.05, w * 0.9, h * 0.9); text(c, 'PIZZA', w / 2, h * 0.45, HEAD(h * 0.25), '#d2402f', { max: w * 0.8 }); text(c, 'still hot (for now)', w / 2, h * 0.7, BODY(h * 0.1), '#7a3a2c', { max: w * 0.8 }); }
