// Everything painted in Put It Back: sandstone, cork, crates, Orrun's twenty-seven signs, the pictures he carved, and the tiles. All of it is drawn here; no
// picture files.
import { WORDS } from './tongue.js';

export const C = { ink: '#2b1d12', paper: '#f6ebd3', cream: '#fff3da', red: '#a8281e', ocher: '#b4552b', gold: '#eeb23c', stone: '#dba56d', dark: '#5c3118', deep: '#3c1e0e', teal: '#2f7f83', blue: '#345f86', green: '#6b8a46', chalk: '#fffdf4', sand: '#efcf96' };
export const STENCIL = "'Stardos Stencil', 'Zilla Slab', serif", SLAB = "'Zilla Slab', Georgia, serif";
export const R = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const TAU = Math.PI * 2;

export function line(c, t, x, y, size, wide, { font = SLAB, weight = 700, color = C.ink, align = 'center' } = {}) {
  const f = (s) => `${weight} ${s}px ${font}`; c.font = f(size); const w = c.measureText(t).width; if (w > wide) c.font = f((size * wide) / w);
  c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(t, x, y);
}
export function para(c, t, x, y, wide, tall, size, { font = SLAB, weight = 500, color = C.ink, align = 'left', lead = 1.3 } = {}) {
  const rows = (s) => { c.font = `${weight} ${s}px ${font}`; const out = []; for (const part of String(t).split('\n')) { let row = ''; for (const word of part.split(' ')) { const next = row ? `${row} ${word}` : word; if (c.measureText(next).width > wide && row) { out.push(row); row = word; } else row = next; } out.push(row); } return out; };
  let s = size, all = rows(s); while ((all.length * s * lead > tall || all.some((q) => c.measureText(q).width > wide)) && s > 5) { s *= 0.95; all = rows(s); }
  c.fillStyle = color; c.textAlign = align; c.textBaseline = 'alphabetic'; let py = y + s; for (const q of all) { c.fillText(q, align === 'center' ? x + wide / 2 : x, py); py += s * lead; }
}

// ---------- Surfaces ----------
const grain = (c, w, h, n, r, colors, a, b) => { for (let i = 0; i < n; i++) { c.fillStyle = colors[Math.floor(r() * colors.length)]; const s = a + r() * (b - a); c.fillRect(r() * w, r() * h, s, s); } };
export const blocks = (tones, seam, rows = 4, cols = 3) => (c, w, h) => {
  const r = R(11), bh = h / rows, bw = w / cols, g = w / 170; c.fillStyle = seam; c.fillRect(0, 0, w, h);
  for (let j = 0; j < rows; j++) for (let i = -1; i < cols; i++) { const x = i * bw + (j % 2 ? bw / 2 : 0), k = (((i + cols) % cols) + j * 2) % tones.length; for (const dx of [0, w]) { if (x + dx > w) continue; c.fillStyle = tones[k]; c.beginPath(); c.roundRect(x + dx + g, j * bh + g, bw - 2 * g, bh - 2 * g, g * 3); c.fill(); c.fillStyle = 'rgba(255,236,196,0.22)'; c.fillRect(x + dx + g * 3, j * bh + g * 1.5, bw - 6 * g, g * 1.4); c.fillStyle = 'rgba(70,30,10,0.2)'; c.fillRect(x + dx + g * 3, (j + 1) * bh - g * 3, bw - 6 * g, g * 1.4); } }
  grain(c, w, h, 2600, r, ['rgba(90,40,14,0.09)', 'rgba(255,235,195,0.12)', 'rgba(120,60,24,0.08)'], w / 256, w / 90);
};
export const slabs = (tones, seam) => (c, w, h) => { const r = R(5), n = 3, q = w / n, g = w / 150; c.fillStyle = seam; c.fillRect(0, 0, w, h); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { c.fillStyle = tones[(i * 2 + j * 5) % tones.length]; c.beginPath(); c.roundRect(i * q + g, j * q + g, q - 2 * g, q - 2 * g, g * 2); c.fill(); } grain(c, w, h, 3000, r, ['rgba(90,44,16,0.08)', 'rgba(255,238,205,0.13)'], w / 256, w / 80); };
export const strata = (c, w, h) => { const r = R(23), tones = ['#b5522f', '#c4633a', '#a94a2b', '#cf7647', '#bb5a34', '#d58a58', '#b04e2d']; let y = 0, i = 0; while (y < h) { const t = h * (0.03 + r() * 0.07); c.fillStyle = tones[i++ % tones.length]; c.fillRect(0, y, w, t + 1); c.fillStyle = 'rgba(80,26,10,0.28)'; c.fillRect(0, y + t - h / 180, w, h / 180); y += t; } for (let k = 0; k < 300; k++) { c.fillStyle = r() < 0.5 ? 'rgba(90,30,12,0.14)' : 'rgba(255,205,150,0.13)'; c.fillRect(r() * w, r() * h, w * (0.03 + r() * 0.2), h / 160); } grain(c, w, h, 2400, r, ['rgba(80,26,10,0.12)', 'rgba(255,215,165,0.12)'], w / 256, w / 100); };
export const sandy = (c, w, h) => { const r = R(31); c.fillStyle = '#dc9a62'; c.fillRect(0, 0, w, h); grain(c, w, h, 7000, r, ['rgba(255,226,170,0.28)', 'rgba(150,76,36,0.16)', 'rgba(196,112,62,0.24)'], w / 256, w / 110); };
export const boards = (tones) => (c, w, h) => { const r = R(17), n = 5; for (let i = 0; i < n; i++) { const x = (i * w) / n; c.fillStyle = tones[i % tones.length]; c.fillRect(x, 0, w / n, h); for (let k = 0; k < 26; k++) { c.fillStyle = `rgba(60,30,10,${0.04 + r() * 0.08})`; c.fillRect(x + (r() * w) / n, 0, w / 256, h); } c.fillStyle = 'rgba(40,18,6,0.6)'; c.fillRect(x, 0, w / 130, h); } };
export const cork = (c, w, h) => { const r = R(8); c.fillStyle = '#c89560'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { c.fillStyle = ['rgba(120,70,34,0.5)', 'rgba(236,196,142,0.5)', 'rgba(156,100,56,0.5)', 'rgba(90,50,24,0.4)'][Math.floor(r() * 4)]; c.beginPath(); c.ellipse(r() * w, r() * h, w * (0.003 + r() * 0.012), w * (0.002 + r() * 0.007), r() * 3, 0, TAU); c.fill(); } };
export const cloth = (a, b) => (c, w, h) => { c.fillStyle = a; c.fillRect(0, 0, w, h); c.strokeStyle = b; c.lineWidth = w / 26; for (let i = -4; i < 9; i++) { c.beginPath(); c.moveTo((i * w) / 4, 0); c.lineTo((i * w) / 4 + w, h); c.stroke(); } c.globalAlpha = 0.5; for (let i = 0; i < 13; i++) { c.beginPath(); c.moveTo((i * w) / 4, 0); c.lineTo((i * w) / 4 - w, h); c.stroke(); } c.globalAlpha = 1; };
export const band = (c, w, h) => { // a painted border: steps and waves, over and over
  c.fillStyle = '#7e2c1c'; c.fillRect(0, 0, w, h); c.fillStyle = '#eab765'; c.fillRect(0, 0, w, h * 0.09); c.fillRect(0, h * 0.91, w, h * 0.09); const n = 4, q = w / n;
  for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? '#eab765' : '#e8d9b8'; for (let k = 0; k < 3; k++) c.fillRect(i * q + k * q * 0.16, h * (0.68 - k * 0.19), q * (0.96 - k * 0.32), h * 0.14); c.fillStyle = '#2f7f83'; c.beginPath(); c.arc(i * q + q * 0.48, h * 0.24, h * 0.055, 0, TAU); c.fill(); }
};
export const crate = (lines) => (c, w, h) => { boards(['#cfa066', '#c5955a', '#d6a870'])(c, w, h); c.strokeStyle = '#8a5a2c'; c.lineWidth = w / 18; c.strokeRect(w / 36, w / 36, w - w / 18, h - w / 18); lines.forEach((t, i) => line(c, t, w / 2, h * (0.28 + (i * 0.5) / Math.max(1, lines.length - 1) * (lines.length > 1 ? 1 : 0) + (lines.length > 1 ? 0 : 0.22)), h * 0.2, w * 0.78, { font: STENCIL, color: '#4a2a12' })); };

// ---------- The signs ----------
// Six ways to bend a line, six things to put in the bend: enough for twenty-seven that nobody mixes up. None of them looks like what it means, or like
// anybody's real writing.
const BENDS = [
  (c) => { c.moveTo(18, 88); c.lineTo(18, 46); c.bezierCurveTo(18, 2, 82, 2, 82, 46); c.lineTo(82, 88); },
  (c) => { c.moveTo(18, 12); c.lineTo(18, 50); c.bezierCurveTo(18, 98, 82, 98, 82, 50); c.lineTo(82, 30); },
  (c) => { c.moveTo(82, 16); c.lineTo(20, 16); c.lineTo(20, 86); c.lineTo(66, 86); },
  (c) => { c.moveTo(14, 30); c.lineTo(40, 12); c.lineTo(86, 34); c.moveTo(14, 90); c.lineTo(86, 90); },
  (c) => { c.moveTo(86, 12); c.lineTo(86, 88); c.moveTo(86, 88); c.bezierCurveTo(50, 60, 30, 100, 10, 72); },
  (c) => { c.moveTo(12, 14); c.lineTo(50, 34); c.lineTo(88, 14); c.moveTo(12, 14); c.lineTo(12, 86); },
];
const FILLS = [
  (c) => { c.fillStyle = c.strokeStyle; c.arc(50, 58, 11, 0, TAU); c.fill(); },
  (c) => { c.arc(50, 57, 14, 0, TAU); },
  (c) => { c.moveTo(35, 44); c.lineTo(65, 72); },
  (c) => { c.moveTo(33, 58); c.lineTo(67, 58); },
  (c) => { c.moveTo(36, 70); c.lineTo(50, 44); c.lineTo(64, 70); c.closePath(); },
  (c) => { c.moveTo(38, 44); c.lineTo(38, 70); c.lineTo(62, 70); },
];
// Which bend with what in it, 27 of the 36
const SHAPES = Array.from({ length: 36 }, (_, i) => [Math.floor(i / 6), i % 6]).filter(([a, b]) => ![[0, 3], [1, 0], [2, 5], [2, 3], [3, 2], [4, 1], [5, 4], [3, 5], [4, 4]].some(([x, y]) => x === a && y === b));
export function sign(c, s, x, y, size, color = C.deep, weight = 9.5) {
  const [a, b] = SHAPES[s]; c.save(); c.translate(x, y); c.scale(size / 100, size / 100); c.strokeStyle = color; c.lineWidth = weight; c.lineCap = c.lineJoin = 'round';
  c.beginPath(); BENDS[a](c); c.stroke(); c.beginPath(); FILLS[b](c); c.stroke(); c.restore();
}
const carved = (c, s, x, y, size) => { sign(c, s, x + size * 0.022, y + size * 0.026, size, 'rgba(255,238,205,0.8)', 10); sign(c, s, x, y, size, '#4a210e', 10); };
// Lines of signs that fill a box, with what people wrote under them in chalk. rows: [[sign, ...], ...]; words: { [sign]: word }
export function writing(c, rows, x, y, w, h, words = {}, { max = 1e9, chalk = true, gap = 0.16 } = {}) {
  const n = Math.max(1, ...rows.map((r) => r.length)), tall = 1 + (chalk ? 0.36 : 0) + gap, size = Math.min(max, w / (n * 1.14), h / (rows.length * tall)), rh = Math.min(h / rows.length, size * tall * 1.2);
  rows.forEach((row, j) => { const x0 = x + (w - (row.length * 1.14 - 0.14) * size) / 2, y0 = y + (h - rh * rows.length) / 2 + j * rh + (rh - size * (tall - gap)) / 2; row.forEach((s, i) => { carved(c, s, x0 + i * size * 1.14, y0, size); if (chalk && words[s]) line(c, words[s], x0 + (i * 1.14 + 0.5) * size, y0 + size * 1.17, size * 0.3, size * 1.1, { color: '#fffdf4', weight: 700 }); }); });
}
export const slab = (c, w, h, tone = '#d99f66') => { const r = R(41); c.fillStyle = tone; c.fillRect(0, 0, w, h); grain(c, w, h, 900, r, ['rgba(90,44,16,0.09)', 'rgba(255,238,205,0.16)'], w / 200, w / 70); c.strokeStyle = 'rgba(80,36,14,0.65)'; c.lineWidth = Math.min(w, h) / 40; const m = Math.min(w, h) / 26; c.strokeRect(m, m, w - 2 * m, h - 2 * m); };
export const tablet = (c, w, h, d) => { slab(c, w, h, d?.tone); if (d?.rows?.length) { const n = d.cols ?? 1, k = Math.ceil(d.rows.length / n), q = (w * 0.92) / n; for (let i = 0; i < n; i++) { writing(c, d.rows.slice(i * k, (i + 1) * k), w * 0.04 + i * q + q * 0.03, h * 0.06, q * 0.94, (h * 0.88 * Math.min(k, d.rows.length - i * k)) / k, d.words, d.opts); if (i) { c.fillStyle = 'rgba(80,36,14,0.4)'; c.fillRect(w * 0.04 + i * q - w / 400, h * 0.1, w / 200, h * 0.8); } } } };
export const guestBook = (c, w, h, d) => { c.fillStyle = '#e8d2a2'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(90,50,20,0.25)'; c.fillRect(w / 2 - w / 90, 0, w / 45, h); if (d?.rows?.length) writing(c, d.rows, w * 0.04, h * 0.2, w * 0.92, h * 0.6, d.words); };

// ---------- The four animals, Orrun, you, and the things ----------
// Each is drawn about one unit tall around the origin, looking to the right
const PAL = { bird: '#2f7f83', fish: '#345f86', snail: '#8b3f6b', goat: '#5d4630' };
const shape = (c, fill, f) => { c.beginPath(); f(c); c.fillStyle = fill; c.fill(); c.stroke(); };
const eye = (c, x, y, r = 0.045) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = '#fff6e0'; c.fill(); c.beginPath(); c.arc(x + r * 0.25, y, r * 0.5, 0, TAU); c.fillStyle = C.deep; c.fill(); };
const legs = (c, xs, y0, y1) => { c.beginPath(); for (const x of xs) { c.moveTo(x, y0); c.lineTo(x, y1); c.lineTo(x + 0.08, y1); } c.stroke(); };
const DRAW = {
  bird(c) { legs(c, [-0.08, 0.1], 0.2, 0.48); shape(c, PAL.bird, (k) => { k.moveTo(-0.52, -0.06); k.quadraticCurveTo(-0.3, 0.3, 0.05, 0.28); k.quadraticCurveTo(0.34, 0.22, 0.3, -0.1); k.quadraticCurveTo(0.42, -0.46, 0.16, -0.46); k.quadraticCurveTo(-0.02, -0.44, -0.02, -0.18); k.quadraticCurveTo(-0.26, -0.18, -0.52, -0.06); }); shape(c, C.gold, (k) => { k.moveTo(0.33, -0.38); k.lineTo(0.56, -0.28); k.lineTo(0.33, -0.22); k.closePath(); }); shape(c, '#56a5a2', (k) => { k.ellipse(-0.08, 0.03, 0.2, 0.1, 0.3, 0, TAU); }); eye(c, 0.2, -0.32); },
  fish(c) { legs(c, [-0.12, 0.1], 0.16, 0.48); shape(c, '#6f9cc0', (k) => { k.moveTo(-0.28, 0); k.lineTo(-0.56, -0.24); k.lineTo(-0.5, 0); k.lineTo(-0.56, 0.24); k.closePath(); }); shape(c, PAL.fish, (k) => { k.ellipse(0.08, 0, 0.42, 0.25, 0, 0, TAU); }); c.beginPath(); for (const x of [-0.12, 0.02]) { c.moveTo(x, -0.14); c.quadraticCurveTo(x + 0.09, 0, x, 0.14); } c.stroke(); eye(c, 0.31, -0.06, 0.05); },
  snail(c) { shape(c, '#e0b27c', (k) => { k.moveTo(-0.52, 0.46); k.quadraticCurveTo(-0.3, 0.28, 0.12, 0.3); k.quadraticCurveTo(0.24, 0.1, 0.28, -0.12); k.quadraticCurveTo(0.36, -0.26, 0.48, -0.12); k.quadraticCurveTo(0.52, 0.2, 0.4, 0.46); k.closePath(); }); c.beginPath(); c.moveTo(0.34, -0.18); c.lineTo(0.3, -0.44); c.moveTo(0.43, -0.18); c.lineTo(0.48, -0.42); c.stroke(); shape(c, PAL.snail, (k) => { k.arc(-0.08, 0.02, 0.32, 0, TAU); }); c.beginPath(); for (let a = 0; a < 13; a += 0.3) { const r = 0.27 - a * 0.019; const x = -0.08 + Math.cos(a) * r, y = 0.02 + Math.sin(a) * r; if (a) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); eye(c, 0.42, -0.02); },
  goat(c) { legs(c, [-0.36, -0.2, 0.06, 0.2], 0.14, 0.48); shape(c, PAL.goat, (k) => { k.moveTo(-0.46, -0.12); k.lineTo(0.14, -0.14); k.lineTo(0.22, -0.36); k.lineTo(0.4, -0.38); k.lineTo(0.56, -0.2); k.lineTo(0.5, -0.1); k.lineTo(0.34, -0.1); k.lineTo(0.26, 0.2); k.lineTo(-0.42, 0.22); k.quadraticCurveTo(-0.52, 0.02, -0.46, -0.12); }); shape(c, '#efe2c4', (k) => { k.moveTo(0.42, -0.09); k.lineTo(0.46, 0.12); k.lineTo(0.35, -0.09); k.closePath(); }); c.save(); c.lineWidth *= 1.7; c.beginPath(); c.moveTo(0.27, -0.36); c.quadraticCurveTo(0.2, -0.56, 0, -0.52); c.stroke(); c.restore(); eye(c, 0.4, -0.26, 0.04); c.beginPath(); c.moveTo(-0.46, -0.1); c.lineTo(-0.56, -0.24); c.stroke(); },
  // Orrun: a stout man with a great mustache, a tall knitted cap and a spoon on a string
  I(c) { legs(c, [-0.12, 0.08], 0.3, 0.48); shape(c, '#c8502e', (k) => { k.moveTo(-0.17, -0.12); k.quadraticCurveTo(-0.34, 0.34, -0.24, 0.34); k.lineTo(0.24, 0.34); k.quadraticCurveTo(0.34, 0.34, 0.17, -0.12); k.closePath(); }); shape(c, '#e8b98a', (k) => { k.arc(0.02, -0.2, 0.15, 0, TAU); }); shape(c, C.gold, (k) => { k.moveTo(-0.14, -0.26); k.lineTo(-0.1, -0.52); k.lineTo(0.12, -0.52); k.lineTo(0.17, -0.26); k.closePath(); }); shape(c, '#f6ecd6', (k) => { k.ellipse(0.0, -0.115, 0.095, 0.04, 0.25, 0, TAU); k.ellipse(0.13, -0.115, 0.095, 0.04, -0.25, 0, TAU); }); eye(c, 0.08, -0.22, 0.03); },
  // You: somebody in a brimmed hat, with polished brass where the face goes, so that whoever looks at it sees themselves
  you(c) { legs(c, [-0.12, 0.08], 0.3, 0.48); shape(c, '#8a8f98', (k) => { k.moveTo(-0.15, -0.1); k.lineTo(-0.2, 0.34); k.lineTo(0.2, 0.34); k.lineTo(0.15, -0.1); k.closePath(); }); const g = c.createLinearGradient(-0.15, -0.36, 0.18, -0.05); g.addColorStop(0, '#fff9e2'); g.addColorStop(0.45, '#d9b25a'); g.addColorStop(0.55, '#fff3c4'); g.addColorStop(1, '#a87b2b'); shape(c, g, (k) => { k.arc(0.01, -0.21, 0.165, 0, TAU); }); shape(c, '#7a4f2a', (k) => { k.ellipse(0.01, -0.34, 0.3, 0.05, 0, 0, TAU); }); shape(c, '#7a4f2a', (k) => { k.moveTo(-0.14, -0.35); k.lineTo(-0.1, -0.52); k.lineTo(0.12, -0.52); k.lineTo(0.16, -0.35); k.closePath(); }); },
  door(c) { shape(c, '#c98f56', (k) => { k.rect(-0.34, -0.5, 0.68, 0.98); }); shape(c, '#7c3f1f', (k) => { k.moveTo(-0.22, 0.48); k.lineTo(-0.22, -0.2); k.lineTo(-0.1, -0.36); k.lineTo(0.1, -0.36); k.lineTo(0.22, -0.2); k.lineTo(0.22, 0.48); k.closePath(); }); c.beginPath(); c.moveTo(0, -0.36); c.lineTo(0, 0.48); c.stroke(); shape(c, C.gold, (k) => { k.arc(0.09, 0.1, 0.035, 0, TAU); }); },
  stone(c) { shape(c, '#9c8b78', (k) => { k.moveTo(-0.44, 0.1); k.quadraticCurveTo(-0.42, -0.36, 0, -0.42); k.quadraticCurveTo(0.44, -0.36, 0.44, 0.08); k.quadraticCurveTo(0.4, 0.46, 0, 0.47); k.quadraticCurveTo(-0.42, 0.46, -0.44, 0.1); }); c.beginPath(); c.moveTo(-0.16, -0.24); c.lineTo(-0.04, -0.06); c.lineTo(-0.16, 0.1); c.moveTo(0.16, 0.1); c.lineTo(0.27, 0.22); c.stroke(); },
  spoon(c) { shape(c, C.gold, (k) => { k.moveTo(-0.045, 0.48); k.lineTo(-0.03, -0.06); k.lineTo(0.03, -0.06); k.lineTo(0.045, 0.48); k.closePath(); }); shape(c, C.gold, (k) => { k.ellipse(0, -0.26, 0.17, 0.23, 0, 0, TAU); }); c.beginPath(); c.ellipse(0, -0.25, 0.1, 0.15, 0, 0, TAU); c.stroke(); },
  sand(c) { shape(c, C.sand, (k) => { k.moveTo(-0.5, 0.47); k.quadraticCurveTo(-0.16, 0.38, 0, -0.02); k.quadraticCurveTo(0.16, 0.38, 0.5, 0.47); k.closePath(); }); c.fillStyle = C.dark; for (const [x, y] of [[-0.2, 0.38], [-0.04, 0.2], [0.05, 0.34], [0.22, 0.4], [0.02, 0.08], [-0.1, 0.41], [0.14, 0.3]]) { c.beginPath(); c.arc(x, y, 0.017, 0, TAU); c.fill(); } },
};
export function thingAt(c, k, x, y, size, { flip = false, ghost = false, tilt = 0 } = {}) {
  c.save(); c.translate(x, y); c.scale(flip ? -size : size, size); c.rotate(tilt); c.lineWidth = Math.max(0.022, 1.4 / size); c.strokeStyle = C.deep; c.lineJoin = c.lineCap = 'round'; if (ghost) { c.globalAlpha = 0.28; } DRAW[k](c); c.restore();
}
// Little arrowheads: which way it's going
const going = (c, x, y, size, dir, n = 3) => { c.save(); c.strokeStyle = C.red; c.lineWidth = size * 0.24; c.lineCap = c.lineJoin = 'round'; for (let i = 0; i < n; i++) { const q = x + dir * i * size * 0.72; c.beginPath(); c.moveTo(q - dir * size * 0.24, y - size * 0.46); c.lineTo(q + dir * size * 0.24, y); c.lineTo(q - dir * size * 0.24, y + size * 0.46); c.stroke(); } c.restore(); };
const some = (c, t, x, y, size, o = {}) => { // one or several of something
  const n = { one: 1, two: 2, three: 3, five: 5 }[t.c] ?? 1; if (n === 1) return thingAt(c, t.n, x, y, size, o);
  const at = n === 2 ? [[-0.3, 0], [0.3, 0]] : n === 3 ? [[0, -0.34], [-0.33, 0.28], [0.33, 0.28]] : [[-0.4, -0.3], [0.4, -0.3], [0, 0], [-0.4, 0.34], [0.4, 0.34]]; for (const [dx, dy] of at) thingAt(c, t.n, x + dx * size * 1.15, y + dy * size * 1.1, size * (n === 2 ? 0.62 : 0.56), o); return null;
};
// The scene on a picture, in a w × h box
function scene(c, x, w, h) {
  const { s, v, o, not } = x, g = h * 0.86, sz = h * 0.6, sy = g - sz / 2, big = (t) => (t?.a === 'big' ? 1.18 : t?.a === 'small' ? 0.62 : 1);
  c.strokeStyle = 'rgba(80,36,14,0.55)'; c.lineWidth = h / 90; c.beginPath(); c.moveTo(w * 0.06, g); c.lineTo(w * 0.94, g); c.stroke();
  if (x.is) { // five, two of them carried off, three left
    const q = h * 0.21, yy = h * 0.3; for (let i = 0; i < 5; i++) thingAt(c, 'stone', w * (0.14 + i * 0.18), yy, q, {}); going(c, w * 0.46, h * 0.53, h * 0.1, 1, 0); c.strokeStyle = C.red; c.lineWidth = h / 40; c.lineCap = 'round'; for (const i of [3, 4]) { c.beginPath(); c.moveTo(w * (0.14 + i * 0.18) - q * 0.6, yy + q * 0.6); c.lineTo(w * (0.14 + i * 0.18) + q * 0.6, yy - q * 0.6); c.stroke(); }
    c.beginPath(); c.moveTo(w * 0.5, h * 0.48); c.lineTo(w * 0.5, h * 0.6); c.lineTo(w * 0.47, h * 0.56); c.moveTo(w * 0.5, h * 0.6); c.lineTo(w * 0.53, h * 0.56); c.stroke(); for (let i = 0; i < 3; i++) thingAt(c, 'stone', w * (0.32 + i * 0.18), h * 0.74, q, {}); return;
  }
  const S = sz * big(s), sA = { x: w * 0.27, y: g - S / 2 }, twin = (t, X) => { if (t?.a === 'big' || t?.a === 'small') { const k = t.a === 'big' ? 0.5 : 0.85; thingAt(c, t.n, X, g - (sz * k) / 2, sz * k, { ghost: true }); } };
  if (v === 'push') { // (the pusher, the thing and the arrowheads side by side, in the middle)
    const O = sz * 0.95, X = Math.max(h * 0.05, (w - S * 0.92 - O * 0.92 - h * 0.37) / 2) + S / 2, e = X + S * 0.42 + O * 0.92; thingAt(c, s.n, X, sA.y, S, { tilt: 0.13 }); thingAt(c, o.n, e - O / 2, g - O / 2, O); going(c, e + h * 0.12, h * 0.48, h * 0.14, 1);
  }
  if (v === 'pull') { const O = sz * 0.95; c.strokeStyle = C.deep; c.lineWidth = h / 45; c.beginPath(); c.moveTo(w * 0.27 + S * 0.2, g - S * 0.42); c.lineTo(w * 0.74, g - O * 0.42); c.stroke(); thingAt(c, s.n, w * 0.22, sA.y, S, { tilt: -0.14 }); thingAt(c, o.n, w * 0.78, g - O / 2, O, { flip: true }); going(c, w * 0.6, h * 0.24, h * 0.15, -1); }
  if (v === 'take') { // off with it, and an empty stand
    c.fillStyle = '#c98f56'; c.strokeStyle = C.deep; c.lineWidth = h / 110; c.beginPath(); c.rect(w * 0.8, g - h * 0.2, w * 0.13, h * 0.2); c.fill(); c.stroke(); c.save(); c.setLineDash([h / 40, h / 40]); c.beginPath(); c.arc(w * 0.865, g - h * 0.31, h * 0.09, 0, TAU); c.stroke(); c.restore();
    const wee = s.a === 'small', X = w * (wee ? 0.4 : 0.34), O = h * (wee ? 0.36 : 0.42); if (wee) twin(s, w * 0.155); thingAt(c, s.n, X, sA.y, S, { flip: true }); some(c, o, X + (wee ? S * 0.5 + O * 0.7 : Math.max(S * 0.5, h * 0.18) + O * 0.32), g - h * 0.38, O); going(c, w * 0.22 - (s.a ? 0 : h * 0.02), h * 0.15, h * 0.13, -1, 2);
  }
  if (v === 'give') { // held out to open hands
    if (s.a === 'big') twin(s, w * 0.095); thingAt(c, s.n, w * (s.a ? 0.37 : 0.2), sA.y, S); some(c, o, w * (s.a ? 0.67 : 0.525), g - h * (s.a ? 0.54 : 0.42), h * (s.a ? 0.28 : 0.46)); if (s.a) going(c, w * 0.8, h * 0.2, h * 0.13, 1, 2); else going(c, w * 0.48, h * 0.13, h * 0.13, 1, 2);
    c.strokeStyle = C.deep; c.lineWidth = h / 110; c.fillStyle = '#e8b98a'; c.beginPath(); c.moveTo(w * 0.95, g - h * 0.24); c.lineTo(w * 0.8, g - h * 0.24); c.quadraticCurveTo(w * 0.72, g - h * 0.24, w * 0.73, g - h * 0.37); c.lineTo(w * 0.765, g - h * 0.37); c.quadraticCurveTo(w * 0.77, g - h * 0.31, w * 0.83, g - h * 0.32); c.lineTo(w * 0.95, g - h * 0.34); c.closePath(); c.fill(); c.stroke();
  }
  if (v === 'eat') { if (s.a === 'big') twin(s, w * 0.095); const X = w * (s.a ? 0.41 : 0.32); thingAt(c, s.n, X, sA.y, S); const O = h * 0.4, ox = X + S * 0.5 + O * 0.2, oy = o.n === 'sand' ? g - O / 2 : sA.y - S * 0.14; thingAt(c, o.n, ox, oy, O, o.n === 'spoon' ? { tilt: -1.25 } : {}); c.fillStyle = '#d99f66'; c.beginPath(); c.arc(ox - O * 0.3, oy + (o.n === 'sand' ? O * 0.2 : 0), O * 0.12, 0, TAU); c.fill(); c.fillStyle = C.red; for (const [a, b] of [[0, -0.34], [0.16, -0.46], [-0.1, -0.5], [0.3, -0.3]]) { c.beginPath(); c.arc(X + S * 0.46 + a * O, sA.y - S * 0.14 + b * O - O * 0.15, h * 0.014, 0, TAU); c.fill(); } }
  if (v === 'walk') {
    if (!o) { thingAt(c, s.n, w * 0.56, sA.y, S); going(c, w * 0.56 + S * 0.7, h * 0.5, h * 0.15, 1, 2); } else { const l = o.a === 'left', D2 = h * 0.62; thingAt(c, 'door', w * 0.17, g - D2 / 2, D2, { ghost: !l }); thingAt(c, 'door', w * 0.83, g - D2 / 2, D2, { ghost: l }); thingAt(c, s.n, w * 0.5, g - h * 0.24, h * 0.48, { flip: l }); going(c, w * (l ? 0.39 : 0.61), h * 0.29, h * 0.13, l ? -1 : 1, 2); }
    c.fillStyle = C.dark; if (!o) for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(w * (0.1 + i * 0.075), g + (i % 2 ? h * 0.05 : h * 0.015), h * 0.026, h * 0.013, 0, 0, TAU); c.fill(); }
  }
  if (not) { c.strokeStyle = 'rgba(168,40,30,0.92)'; c.lineWidth = h / 17; c.lineCap = 'round'; c.beginPath(); c.moveTo(w * 0.1, h * 0.9); c.lineTo(w * 0.9, h * 0.08); c.stroke(); }
}
// A picture with what it says under it. d: { x, rows, words }
export const picture = (c, w, h, d) => {
  slab(c, w, h, '#e3b27c'); if (!d) return; const k = h * 0.63; c.save(); c.translate(w * 0.05, h * 0.04); c.beginPath(); c.rect(0, 0, w * 0.9, k); c.clip(); c.fillStyle = 'rgba(255,240,206,0.4)'; c.fillRect(0, 0, w * 0.9, k); scene(c, d.x, w * 0.9, k); c.restore();
  if (d.rows.length > 1) { writing(c, [d.rows[0]], w * 0.05, h * 0.68, w * 0.62, h * 0.28, d.words, { max: h * 0.19 }); c.strokeStyle = 'rgba(80,36,14,0.6)'; c.lineWidth = h / 120; c.beginPath(); c.moveTo(w * 0.7, h * 0.71); c.lineTo(w * 0.7, h * 0.94); c.stroke(); writing(c, [d.rows[1]], w * 0.72, h * 0.68, w * 0.23, h * 0.28, d.words, { max: h * 0.19 }); } else writing(c, d.rows, w * 0.05, h * 0.68, w * 0.9, h * 0.28, d.words, { max: h * 0.19 });
};
// A tile with one, two or three of an animal on it, big or small
export const tile = (c, w, h, t, tone = '#e6bd88') => {
  c.fillStyle = tone; c.fillRect(0, 0, w, h); const r = R(77); grain(c, w, h, 260, r, ['rgba(90,44,16,0.08)', 'rgba(255,240,210,0.2)'], w / 130, w / 50); c.strokeStyle = '#7c3f1f'; c.lineWidth = w / 34; c.strokeRect(w / 24, h / 24, w - w / 12, h - h / 12); if (!t) return;
  const a = w * (t.big ? 0.72 : 0.35), b = w * (t.big ? 0.37 : 0.25); /* (a big one still keeps clear of the frame) */
  if (t.c === 1) thingAt(c, t.n, w / 2, h / 2, a); else for (const [x, y] of t.c === 2 ? [[0.31, 0.33], [0.69, 0.67]] : [[0.5, 0.29], [0.285, 0.7], [0.715, 0.7]]) thingAt(c, t.n, w * x, h * y, b);
};
export const emblem = (n, tone = '#c98f56') => (c, w, h) => { c.fillStyle = tone; c.fillRect(0, 0, w, h); thingAt(c, n, w / 2, h / 2, w * 0.74); };

// ---------- Paper ----------
export const formSheet = (lines) => (c, w, h) => { c.fillStyle = '#f7eed8'; c.fillRect(0, 0, w, h); line(c, 'RETURN OF AN OBJECT', w / 2, h * 0.09, h * 0.06, w * 0.86, { font: STENCIL }); c.strokeStyle = C.ink; c.lineWidth = w / 200; c.strokeRect(w * 0.05, h * 0.14, w * 0.9, h * 0.6); para(c, lines.slice(2).join('\n'), w * 0.09, h * 0.16, w * 0.82, h * 0.56, h * 0.042); c.save(); c.translate(w * 0.62, h * 0.86); c.rotate(-0.14); c.strokeStyle = C.red; c.lineWidth = w / 90; c.strokeRect(-w * 0.28, -h * 0.06, w * 0.56, h * 0.12); line(c, 'TO BE RETURNED', 0, 0, h * 0.065, w * 0.5, { font: STENCIL, color: C.red }); c.restore(); };
export const bookCover = (c, w, h) => { c.fillStyle = '#b5341f'; c.fillRect(0, 0, w, h); c.strokeStyle = C.gold; c.lineWidth = w / 50; c.strokeRect(w * 0.06, h * 0.05, w * 0.88, h * 0.9); line(c, 'I TOOK IT!', w / 2, h * 0.2, h * 0.14, w * 0.78, { font: STENCIL, color: C.gold }); thingAt(c, 'spoon', w * 0.5, h * 0.52, h * 0.42, { tilt: 0.4 }); line(c, 'BUCK HALLORAN', w / 2, h * 0.82, h * 0.075, w * 0.78, { font: STENCIL, color: '#f7eed8' }); line(c, '31 pictures of the author', w / 2, h * 0.895, h * 0.04, w * 0.7, { color: '#f7eed8' }); };
export const canLabel = (c, w, h) => { c.fillStyle = '#e8842c'; c.fillRect(0, 0, w, h); c.fillStyle = '#f7eed8'; c.fillRect(0, h * 0.08, w, h * 0.06); c.fillRect(0, h * 0.86, w, h * 0.06); for (const x of [0.25, 0.75]) { line(c, 'PEACHES', w * x, h * 0.4, h * 0.22, w * 0.4, { font: STENCIL, color: '#fff6dc' }); line(c, 'in heavy syrup', w * x, h * 0.62, h * 0.11, w * 0.36, { color: '#4a210e' }); } };
export const truckSide = (c, w, h) => { c.fillStyle = '#6b7f56'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e8c980'; c.lineWidth = h / 50; c.strokeRect(w * 0.03, h * 0.07, w * 0.94, h * 0.86); line(c, 'HALVORSEN MUSEUM', w / 2, h * 0.32, h * 0.2, w * 0.86, { font: STENCIL, color: '#f6e2ac' }); line(c, 'DEPARTMENT OF RETURNS', w / 2, h * 0.58, h * 0.14, w * 0.86, { font: STENCIL, color: '#f6e2ac' }); line(c, 'We bring it back.', w / 2, h * 0.79, h * 0.11, w * 0.7, { color: '#f6e2ac', weight: 600 }); };
export const campSign = (c, w, h) => { boards(['#cfa066', '#c5955a'])(c, w, h); para(c, 'HALLORAN WAS HERE\nMAY 1911', w * 0.06, h * 0.1, w * 0.88, h * 0.5, h * 0.24, { font: STENCIL, weight: 700, color: '#6b1a10', align: 'center' }); line(c, '(we know)', w / 2, h * 0.8, h * 0.17, w * 0.8, { weight: 600, color: C.ink }); };
export const wordOfIndex = (i) => WORDS[i];
