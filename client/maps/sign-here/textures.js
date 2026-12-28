// Sign Here's painted surfaces: desert dirt, corrugated tin, neon letters, enamel sign faces, notes. All drawn on canvases.
import { rnd } from '../build-kit.js';

export const C = { ink: '#0b0614', acid: '#f2ff2b', pink: '#ff3f8e', blue: '#19e3ff', lime: '#a4ff4a', amber: '#ffb21f', red: '#ff3b2f', violet: '#b45cff', cream: '#f4ead2', soft: '#c9bcec' };
const TAU = Math.PI * 2;
const fill = (c, w, h, color) => { c.fillStyle = color; c.fillRect(0, 0, w, h); };
export const UI = (px, weight = 700) => `${weight} ${px}px "Chakra Petch", sans-serif`;
export const TUBE = (px) => `${px}px "Tilt Neon", "Chakra Petch", sans-serif`;
export function text(c, str, x, y, font, color, { align = 'center', max } = {}) { c.font = font; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(str, x, y, max); }
export function wrapped(c, str, x, y, width, line) {
  for (const para of String(str).split('\n')) {
    let row = '';
    for (const word of para.split(' ')) { const t = row ? `${row} ${word}` : word; if (row && c.measureText(t).width > width) { c.fillText(row, x, y); y += line; row = word; } else row = t; }
    c.fillText(row, x, y); y += line;
  }
  return y;
}
const specks = (c, w, h, n, colors, seed, size = 2) => { const r = rnd(seed); for (let i = 0; i < n; i++) { c.fillStyle = colors[Math.floor(r() * colors.length)]; c.globalAlpha = 0.25 + r() * 0.6; const s = 0.6 + r() * size; c.fillRect(r() * w, r() * h, s, s); } c.globalAlpha = 1; };

export function dirt(c, w, h) { fill(c, w, h, '#6d4a5e'); const r = rnd(5); for (let i = 0; i < 60; i++) { const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, i % 2 ? 'rgba(140,96,104,0.35)' : 'rgba(62,40,66,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); const x = r() * w, y = r() * h, s = 30 + r() * 90; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { c.save(); c.translate(x + dx, y + dy); c.scale(s, s * 0.7); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); } } specks(c, w, h, 2600, ['#8f6a78', '#4a3148', '#a57f80', '#3c2740'], 9, 2.4); }
export function slab(c, w, h) { fill(c, w, h, '#4a4366'); specks(c, w, h, 3000, ['#5d5680', '#393352', '#6a6390'], 3, 1.8); c.strokeStyle = '#2a2442'; c.lineWidth = 5; c.strokeRect(0, 0, w, h); c.strokeStyle = 'rgba(30,24,50,0.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(w * 0.1, h * 0.2); c.lineTo(w * 0.32, h * 0.41); c.lineTo(w * 0.36, h * 0.7); c.stroke(); }
export function tin(c, w, h) { for (let x = 0; x < w; x++) { const k = 0.5 + 0.5 * Math.sin((x / w) * TAU * 8); c.fillStyle = `rgb(${70 + k * 46},${62 + k * 44},${104 + k * 52})`; c.fillRect(x, 0, 1, h); } const r = rnd(21); for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, g = c.createLinearGradient(0, y, 0, y + 80); g.addColorStop(0, 'rgba(150,80,70,0.4)'); g.addColorStop(1, 'rgba(150,80,70,0)'); c.fillStyle = g; c.fillRect(x, y, 5 + r() * 12, 80); } c.fillStyle = 'rgba(20,14,36,0.55)'; c.fillRect(0, h * 0.49, w, 4); }
export function rock(c, w, h) { fill(c, w, h, '#6a3f62'); const r = rnd(13); for (let y = 0; y < h;) { const t = 8 + r() * 26; c.fillStyle = ['#7b4a68', '#5a3458', '#8a5670', '#4e2d50'][Math.floor(r() * 4)]; c.fillRect(0, y, w, t); y += t; } specks(c, w, h, 900, ['#94607a', '#3f2444'], 4, 3); }
// Evening: a last orange rim low in the west, stars from halfway up
export function sky(c, w, h) {
  const g = c.createLinearGradient(0, 0, 0, h); for (const [a, col] of [[0, '#0d0826'], [0.32, '#1c1046'], [0.44, '#4a1f6e'], [0.485, '#a03a7a'], [0.505, '#ff8a5c'], [0.52, '#3a2140'], [1, '#3a2140']]) g.addColorStop(a, col); c.fillStyle = g; c.fillRect(0, 0, w, h);
  const r = rnd(77); for (let i = 0; i < 1100; i++) { const y = r() ** 1.3 * h * 0.43, s = r() < 0.06 ? 2.6 : 1 + r() * 0.8; c.fillStyle = ['#ffffff', '#ffe9c8', '#cfe0ff'][Math.floor(r() * 3)]; c.globalAlpha = (0.35 + r() * 0.65) * (1 - y / (h * 0.46)); c.beginPath(); c.arc(r() * w, y, s * 0.7, 0, TAU); c.fill(); } c.globalAlpha = 1;
}

// ----- Neon letters: one per plane. on: lit; else the glass tube, gray and a little dusty -----
export function letter(c, w, h, { ch, color, on = false, gap = false }) {
  c.clearRect(0, 0, w, h);
  if (gap) { c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = w * 0.035; c.setLineDash([w * 0.09, w * 0.08]); c.strokeRect(w * 0.17, h * 0.15, w * 0.66, h * 0.7); c.setLineDash([]); return; }
  const f = TUBE(Math.round(h * 0.93)), x = w / 2, y = h * 0.54;
  if (!on) { text(c, ch, x, y + h * 0.012, f, '#1a1330', { max: w * 0.8 }); text(c, ch, x, y, f, '#a99fc4', { max: w * 0.8 }); return; }
  c.shadowColor = color; c.shadowBlur = w * 0.13; text(c, ch, x, y, f, color, { max: w * 0.8 }); text(c, ch, x, y, f, color, { max: w * 0.8 }); c.shadowBlur = 0; c.globalAlpha = 0.72; text(c, ch, x, y, f, '#ffffff', { max: w * 0.8 }); c.globalAlpha = 1;
}
// a loose letter from the rack: a painted tin plate with the tube on it
export function plate(c, w, h, { ch }) { fill(c, w, h, '#2b1f4a'); c.strokeStyle = '#8f83b8'; c.lineWidth = w * 0.04; c.strokeRect(w * 0.03, h * 0.025, w * 0.94, h * 0.95); text(c, ch, w / 2, h * 0.54, TUBE(Math.round(h * 0.86)), '#f3ecff', { max: w * 0.86 }); }

export function face(c, w, h, { base, edge }) { fill(c, w, h, base); const r = rnd(8); for (let i = 0; i < 30; i++) { c.fillStyle = `rgba(20,10,30,${0.05 + r() * 0.12})`; c.beginPath(); c.ellipse(r() * w, r() * h, 6 + r() * 60, 3 + r() * 16, r() * 3, 0, TAU); c.fill(); } c.strokeStyle = edge; c.lineWidth = h * 0.05; c.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h - h * 0.1); }
export function disc(c, w, h, { t, on = false, color = C.acid, ring = '#8f83b8' }) { c.clearRect(0, 0, w, h); c.beginPath(); c.arc(w / 2, h / 2, w * 0.46, 0, TAU); c.fillStyle = on ? color : '#1b1234'; c.fill(); c.lineWidth = w * 0.06; c.strokeStyle = on ? '#ffffff' : ring; c.stroke(); text(c, String(t), w / 2, h * 0.54, UI(Math.round(h * 0.56)), on ? '#14081f' : '#f3ecff'); }
export function tag(c, w, h, { t, sub = '', bg = '#160c26', fg = C.acid, edge = C.pink }) { fill(c, w, h, bg); c.fillStyle = edge; c.fillRect(0, 0, w, h * 0.07); text(c, t, w / 2, sub ? h * 0.4 : h * 0.54, UI(Math.round(h * (sub ? 0.36 : 0.48))), fg, { max: w * 0.9 }); if (sub) text(c, sub, w / 2, h * 0.76, UI(Math.round(h * 0.2), 600), C.soft, { max: w * 0.92 }); }
export function sheet(c, w, h, { title, body, size = 0.05 }) { fill(c, w, h, '#f6f1e4'); c.fillStyle = C.pink; c.fillRect(0, 0, w, h * 0.17); text(c, title, w / 2, h * 0.09, UI(Math.round(h * 0.085)), '#ffffff', { max: w * 0.92 }); c.font = UI(Math.round(h * size), 600); c.fillStyle = '#241536'; c.textAlign = 'left'; c.textBaseline = 'middle'; wrapped(c, body, w * 0.07, h * 0.26, w * 0.86, h * size * 1.4); }
export function gasChart(c, w, h, { gases }) { fill(c, w, h, '#f6f1e4'); c.fillStyle = '#241536'; c.fillRect(0, 0, w, h * 0.17); text(c, 'WHAT GLOWS WHAT', w / 2, h * 0.09, UI(Math.round(h * 0.085)), C.acid, { max: w * 0.92 }); gases.forEach((g, i) => { const y = h * (0.27 + i * 0.155); c.fillStyle = g.color; c.fillRect(w * 0.55, y - h * 0.052, w * 0.38, h * 0.104); c.strokeStyle = '#241536'; c.lineWidth = 3; c.strokeRect(w * 0.55, y - h * 0.052, w * 0.38, h * 0.104); text(c, g.name, w * 0.07, y, UI(Math.round(h * 0.085)), '#241536', { align: 'left' }); text(c, g.glows, w * 0.74, y, UI(Math.round(h * 0.065)), '#14081f'); }); }
// Big Red in black and white, as he looked in 1957
export function postcard(c, w, h) {
  fill(c, w, h, '#e9e4d6'); c.fillStyle = '#77736c'; c.fillRect(w * 0.04, h * 0.06, w * 0.92, h * 0.88); c.fillStyle = '#b9b4a8'; c.fillRect(w * 0.04, h * 0.7, w * 0.92, h * 0.24);
  c.strokeStyle = '#f4f1e8'; c.lineWidth = w * 0.018; c.lineCap = 'round'; const X = (x) => w * (0.5 + x * 0.105), Y = (y) => h * (0.76 - y * 0.17); const line = (pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y)))); c.stroke(); };
  for (const part of Object.values(ROOSTER_SHAPE)) for (const { pts } of part) line(pts); text(c, 'GREETINGS FROM BIG RED', w / 2, h * 0.875, UI(Math.round(h * 0.075)), '#4b473f', { max: w * 0.84 });
}
export function board(c, w, h, { lit = 0, on = false, word = '', done = false }) {
  fill(c, w, h, '#0d0718'); c.strokeStyle = on ? C.acid : '#4b3f72'; c.lineWidth = h * 0.035; c.strokeRect(h * 0.03, h * 0.03, w - h * 0.06, h * 0.94);
  text(c, done ? 'THAT\'S THE WORD' : on ? 'WHAT\'S THE MAGIC WORD?' : 'SIGNS LIT', w / 2, h * 0.2, UI(Math.round(h * 0.13)), on ? C.acid : C.soft, { max: w * 0.88 });
  if (on) for (let i = 0; i < 4; i++) { const x = w * (0.2 + i * 0.2); c.strokeStyle = C.blue; c.lineWidth = 5; c.strokeRect(x - w * 0.08, h * 0.36, w * 0.16, h * 0.42); text(c, done ? word[i] : String(i + 1), x, h * 0.585, UI(Math.round(h * (done ? 0.32 : 0.2))), done ? '#ffffff' : '#6f61a8', { max: w * 0.13 }); }
  else text(c, `${lit} of 6`, w / 2, h * 0.58, UI(Math.round(h * 0.34)), '#ffffff'); if (on && !done) text(c, 'one letter keeps going out in each numbered sign', w / 2, h * 0.88, UI(Math.round(h * 0.07), 600), C.soft, { max: w * 0.9 });
}

// Big Red, drawn with a few tubes. x from -2 (his tail) to 2 (his beak), y from 0 to 3.6
const arc = (x, y, r, a, b, n = 12, sy = 1) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * (i / n); return [x + Math.cos(t) * r, y + Math.sin(t) * r * sy]; });
export const ROOSTER_SHAPE = {
  comb: [{ pts: [[0.72, 2.9], [0.66, 3.25], [0.9, 3.08], [0.98, 3.46], [1.18, 3.12], [1.36, 3.4], [1.42, 3.02]], sharp: true }, { pts: [[1.42, 2.36], [1.52, 2.12], [1.4, 1.94], [1.28, 2.12], [1.34, 2.36]] }],
  neck: [{ pts: [[0.62, 1.55], [0.66, 2.1], [0.72, 2.72], [1.02, 2.98], [1.36, 2.84], [1.44, 2.62]] }, { pts: [[1.44, 2.76], [1.86, 2.6], [1.44, 2.46]], sharp: true }, { pts: [[1.36, 2.4], [1.24, 2.0], [1.4, 1.5]] }, { pts: arc(1.12, 2.68, 0.07, 0, TAU, 14), closed: true }],
  body: [{ pts: [[1.4, 1.5], [1.34, 0.98], [0.9, 0.62], [0.2, 0.56], [-0.42, 0.86], [-0.74, 1.4]] }, { pts: [[0.62, 1.55], [0.2, 1.42], [-0.3, 1.48], [-0.74, 1.4]] }, { pts: [[0.72, 1.24], [0.3, 0.98], [-0.2, 1.1]] }, { pts: [[0.56, 1.02], [0.2, 0.8], [-0.16, 0.9]] }],
  tail: [{ pts: [[-0.74, 1.4], [-0.9, 2.1], [-1.4, 2.5], [-1.86, 2.2]] }, { pts: [[-0.78, 1.36], [-1.05, 1.86], [-1.5, 2.08], [-1.94, 1.76]] }, { pts: [[-0.74, 1.24], [-1.1, 1.52], [-1.5, 1.62], [-1.9, 1.3]] }, { pts: [[-0.62, 1.44], [-0.66, 2.3], [-1.04, 2.84], [-1.56, 2.8]] }],
};
export const LEGS = [{ pts: [[0.3, 0.56], [0.26, 0.12], [0.62, 0.04]], sharp: true }, { pts: [[0.26, 0.12], [-0.06, 0.04]] }, { pts: [[0.74, 0.58], [0.78, 0.12], [1.14, 0.04]], sharp: true }, { pts: [[0.78, 0.12], [0.46, 0.04]] }];

// Lola in five pictures. Each about a meter tall, around (0, 0)
const head = (x, y) => ({ pts: arc(x, y, 0.13, 0, TAU, 16), closed: true });
export const LOLA = [
  { y: 0, suit: [[[0.04, 0.24], [0.0, -0.16]]], skin: [head(0.1, 0.42), { pts: [[0.04, 0.2], [0.24, 0.3], [0.36, 0.46]] }, { pts: [[0.02, 0.12], [0.2, 0.1], [0.36, 0.18]] }, { pts: [[0, -0.16], [0.2, -0.3], [0.12, -0.56]] }, { pts: [[0, -0.16], [-0.06, -0.44], [-0.1, -0.72]] }] },
  { y: 1.35, suit: [[[0, 0.22], [-0.04, -0.18]]], skin: [head(0.04, 0.42), { pts: [[0, 0.2], [-0.2, 0.44], [-0.18, 0.68]] }, { pts: [[0, 0.2], [0.24, 0.42], [0.26, 0.68]] }, { pts: [[-0.04, -0.18], [-0.12, -0.44], [-0.3, -0.62]] }, { pts: [[-0.04, -0.18], [0.04, -0.46], [-0.08, -0.7]] }] },
  { y: 1.75, suit: [[[0.02, 0.24], [-0.2, 0.1], [-0.22, -0.12]]], skin: [head(0.2, 0.2), { pts: [[-0.22, -0.12], [0.1, -0.06], [0.24, -0.02]] }, { pts: [[0.24, -0.02], [0.14, -0.24], [-0.06, -0.3]] }, { pts: [[-0.02, 0.2], [0.12, 0.0], [0.2, -0.16]] }] },
  { y: 0.95, suit: [[[0.06, -0.16], [-0.1, 0.18]]], skin: [head(0.16, -0.36), { pts: [[0.06, -0.16], [0.2, -0.5], [0.34, -0.74]] }, { pts: [[0.1, -0.14], [0.32, -0.42], [0.44, -0.68]] }, { pts: [[-0.1, 0.18], [-0.24, 0.46], [-0.36, 0.7]] }, { pts: [[-0.06, 0.2], [-0.16, 0.48], [-0.26, 0.74]] }] },
  { y: -0.12, suit: [], skin: [{ pts: [[-0.06, -0.3], [-0.1, 0.0], [-0.04, 0.26]] }, { pts: [[0.1, -0.3], [0.12, 0.02], [0.06, 0.28]] }], splash: [{ pts: [[-0.2, -0.32], [-0.36, 0.1], [-0.56, 0.02]] }, { pts: [[0.24, -0.32], [0.4, 0.12], [0.6, 0.02]] }, { pts: [[-0.3, -0.36], [-0.52, -0.12], [-0.68, -0.2]] }, { pts: [[0.34, -0.36], [0.56, -0.12], [0.72, -0.2]] }] },
];
// The pictures on top of the word signs, and the old signs that light up along the way: { color: [strokes] }
const star = (x, y, r, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / n, q = i % 2 ? r * 0.42 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; });
export const PICTURES = {
  MOTEL: { '#19e3ff': [{ pts: [[-1, 0.08], [-1, 0.9]] }, { pts: [[-1, 0.3], [0.7, 0.3], [0.7, 0.08]], sharp: true }, { pts: [[-0.92, 0.42], [-0.76, 0.6], [-0.52, 0.44]] }, { pts: [[-0.5, 0.34], [-0.36, 0.62], [0.4, 0.56], [0.7, 0.32]] }], '#ffe27a': [{ pts: [...arc(0.66, 1.3, 0.34, 0.5, 4.9, 16), ...arc(0.86, 1.36, 0.25, 4.2, 1.2, 12)], closed: true }] },
  DINER: { '#f6f1ff': [{ pts: [[-0.4, 0.05], [-0.4, 0.8]] }, { pts: [[-0.62, 1.4], [-0.62, 0.98], [-0.4, 0.8], [-0.18, 0.98], [-0.18, 1.4]] }, { pts: [[-0.4, 0.84], [-0.4, 1.4]] }, { pts: [[0.4, 0.05], [0.4, 0.7], [0.62, 0.74], [0.6, 1.2], [0.4, 1.45], [0.4, 0.7]] }] },
  BOWL: { '#ff3f8e': [{ pts: arc(-0.45, 0.5, 0.43, 0, TAU, 26), closed: true }, { pts: arc(-0.55, 0.64, 0.05, 0, TAU, 10), closed: true }, { pts: arc(-0.36, 0.7, 0.05, 0, TAU, 10), closed: true }, { pts: arc(-0.42, 0.5, 0.05, 0, TAU, 10), closed: true }], '#f6f1ff': [{ pts: [[0.36, 0.06], [0.24, 0.5], [0.42, 0.95], [0.38, 1.25], [0.55, 1.42], [0.72, 1.25], [0.68, 0.95], [0.86, 0.5], [0.74, 0.06]], closed: true }], '#ff3b2f': [{ pts: [[0.42, 1.02], [0.68, 1.02]] }, { pts: [[0.44, 0.92], [0.66, 0.92]] }] },
  CAFE: { '#ffb21f': [{ pts: [[-0.6, 0.74], [-0.5, 0.2], [-0.2, 0.08], [0.2, 0.08], [0.46, 0.2], [0.56, 0.74], [-0.6, 0.74]] }, { pts: [[0.54, 0.62], [0.86, 0.6], [0.84, 0.3], [0.48, 0.28]] }], '#f6f1ff': [-0.3, 0, 0.3].map((x) => ({ pts: [[x, 0.88], [x + 0.1, 1.06], [x - 0.08, 1.24], [x + 0.04, 1.46]] })) },
  star: { '#ffe27a': [{ pts: star(0, 1, 1), closed: true, sharp: true }], '#ff3f8e': [{ pts: star(0, 1, 0.62), closed: true, sharp: true }] },
  boot: { '#ffb21f': [{ pts: [[-0.4, 2], [-0.34, 0.9], [-0.44, 0.1], [-0.1, 0.1], [0, 0.26], [0.8, 0.12], [0.98, 0.36], [0.42, 0.74], [0.3, 2]] }, { pts: [[-0.4, 2], [-0.04, 1.84], [0.3, 2]] }], '#ff3b2f': [{ pts: star(-0.03, 1.3, 0.22), closed: true, sharp: true }] },
  donut: { '#ff8fc0': [{ pts: arc(0, 1, 0.95, 0, TAU, 36), closed: true }, { pts: arc(0, 1, 0.34, 0, TAU, 20), closed: true }], '#19e3ff': [[0.62, 1.2], [-0.5, 1.45], [0.1, 0.4], [-0.62, 0.72]].map(([x, y]) => ({ pts: [[x, y], [x + 0.12, y + 0.1]] })), '#f2ff2b': [[0.3, 1.6], [0.6, 0.62], [-0.68, 1.1], [-0.2, 0.45]].map(([x, y]) => ({ pts: [[x, y], [x + 0.04, y + 0.15]] })) },
  flamingo: { '#ff5fa4': [{ pts: [[0.42, 1.9], [0.62, 2.06], [0.5, 2.22], [0.26, 2.14], [0.2, 1.86], [0.36, 1.5], [0.24, 1.2], [-0.1, 1.0], [-0.56, 1.1], [-0.72, 1.34], [-0.4, 1.5], [0, 1.44], [0.24, 1.2]] }, { pts: [[-0.12, 1.0], [-0.1, 0.5], [-0.14, 0.05]] }, { pts: [[-0.2, 1.0], [-0.42, 0.6], [-0.1, 0.5]] }], '#f6f1ff': [{ pts: [[0.62, 2.06], [0.76, 1.84]] }] },
  arrow: { '#f2ff2b': [{ pts: [[-1.4, 1.3], [0.4, 1.3], [0.4, 1.7], [1.3, 1], [0.4, 0.3], [0.4, 0.7], [-1.4, 0.7]], closed: true, sharp: true }], '#ff3b2f': [{ pts: [[-1.2, 1], [0.8, 1]] }] },
  cactus: { '#6dff57': [{ pts: [[-0.4, 0.1], [-0.4, 1.2], [-0.62, 1.2], [-1.0, 1.36], [-1.08, 1.9], [-1.3, 2.1], [-1.5, 1.9], [-1.44, 1.1], [-1.0, 0.8], [-0.4, 0.8]], sharp: false }, { pts: [[-0.4, 1.2], [-0.42, 3.1], [0, 3.55], [0.42, 3.1], [0.4, 1.8]] }, { pts: [[0.4, 1.8], [0.66, 1.8], [1.0, 1.96], [1.06, 2.5], [1.28, 2.7], [1.5, 2.5], [1.44, 1.7], [1.0, 1.36], [0.4, 1.36], [0.4, 0.1]] }, { pts: [[0, 0.3], [0, 3.1]] }], '#ff3f8e': [{ pts: star(0, 3.75, 0.24, 6), closed: true }, { pts: star(1.28, 2.88, 0.16, 6), closed: true }] },
  moon: { '#cfe0ff': [{ pts: [...arc(0, 1, 0.95, 0.9, 5.4, 22), ...arc(0.42, 1.06, 0.72, 4.9, 1.35, 16)], closed: true }], '#ffe27a': [{ pts: star(0.75, 1.35, 0.26), closed: true, sharp: true }] },
};
