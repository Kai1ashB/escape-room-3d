// Wing It's pictures: watercolor washes, boards and grass, and everything that's drawn like a page of a
// field guide (signs, the wing chart, feathers, song strips). Each draws on a 2D canvas.
import * as THREE from 'three';
import * as D from './data.js';

export const WHITE = '#f7f4ea', EGG = '#8ecbd0', BUTTER = '#f3cf63', CORAL = '#e8765a', INK = '#35424c', SAGE = '#9db58a', STRAW = '#dcbc7c', PAPER = '#fdf8ea', TEAL = '#4f8f9a', RUST = '#a93f27', BLUSH = '#f3b8a4';
const HEAD = '"Young Serif", serif', BODY = 'Karla, sans-serif', HAND = 'Caveat, cursive';
export const rnd = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const TAU = Math.PI * 2;

export function text(c, str, x, y, font, color = INK, align = 'center', max) { c.font = font; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(str, x, y, max); }
export function wrap(c, str, width) { // the lines a text takes at the current font
  const out = [];
  for (const line of String(str).split('\n')) { let at = ''; for (const w of line.split(' ')) { const next = at ? `${at} ${w}` : w; if (at && c.measureText(next).width > width) { out.push(at); at = w; } else at = next; } out.push(at); }
  return out;
}
function lines(c, str, x, y, width, size, font, color = INK, align = 'center', gap = 1.3) { c.font = font(size); const all = wrap(c, str, width); all.forEach((l, i) => text(c, l, x, y + i * size * gap, font(size), color, align)); return y + all.length * size * gap; }

// ---------- Washes: pigment pooling at the edges, a little paper showing through ----------
export function wash(c, w, h, color, { seed = 5, n = 34, boards = 0, across = false, strong = 1 } = {}) {
  const r = rnd(seed), deep = new THREE.Color(color).offsetHSL(-0.01, 0.1, -0.11), pool = [deep.r, deep.g, deep.b].map((v) => Math.round(255 * v ** (1 / 2.2))).join(',');
  c.fillStyle = color; c.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, q = w * (0.08 + r() * 0.2), ink = i % 2 ? '255,253,244' : pool;
    for (const dx of [0, -w, w]) for (const dy of [0, -h, h]) {
      if (x + dx < -q || x + dx > w + q || y + dy < -q || y + dy > h + q) continue;
      const g = c.createRadialGradient(x + dx, y + dy, q * 0.35, x + dx, y + dy, q);
      g.addColorStop(0, `rgba(${ink},${0.05 * strong})`); g.addColorStop(0.9, `rgba(${ink},${0.12 * strong})`); g.addColorStop(1, `rgba(${ink},0)`);
      c.fillStyle = g; c.fillRect(x + dx - q, y + dy - q, q * 2, q * 2);
    }
  }
  for (let i = 0; i < boards; i++) {
    const at = (i * (across ? h : w)) / boards;
    c.fillStyle = 'rgba(60,74,82,0.34)'; if (across) c.fillRect(0, at, w, 4); else c.fillRect(at, 0, 4, h);
    c.fillStyle = 'rgba(255,255,255,0.45)'; if (across) c.fillRect(0, at + 4, w, 3); else c.fillRect(at + 4, 0, 3, h);
  }
}
export const washer = (color, o) => (c, w, h) => wash(c, w, h, color, o);
export function drawBoards(tones, line = 'rgba(110,84,52,0.42)', n = 8) {
  return (c, w, h) => {
    const r = rnd(31), b = w / n;
    for (let i = 0; i < n; i++) {
      c.fillStyle = tones[(i * 5) % tones.length]; c.fillRect(i * b, 0, b, h);
      for (let j = 0; j < 9; j++) { c.fillStyle = `rgba(120,86,50,${0.05 + r() * 0.08})`; c.fillRect(i * b + 6 + r() * (b - 12), r() * h, 2, 40 + r() * h * 0.35); }
      c.fillStyle = line; c.fillRect(i * b, 0, 3, h); c.fillStyle = 'rgba(255,250,235,0.35)'; c.fillRect(i * b + 3, 0, 2, h);
      const y = ((i * 397) % 1000) / 1000 * h; c.fillStyle = line; c.fillRect(i * b, y, b, 3);
      c.fillStyle = 'rgba(90,70,50,0.55)'; for (const d of [-9, 12]) for (const x of [0.2, 0.8]) { c.beginPath(); c.arc(i * b + b * x, y + d, 2.4, 0, TAU); c.fill(); }
    }
  };
}
export function drawHay(c, w, h) {
  wash(c, w, h, '#e0bf72', { seed: 9, n: 16 });
  const r = rnd(4);
  for (let i = 0; i < 900; i++) { const x = r() * w, y = r() * h, a = (r() - 0.5) * 0.9 + (i % 5 ? 0 : 1.3), l = 12 + r() * 34; c.strokeStyle = ['#f3dc9c', '#c89f4e', '#ecd086', '#b48a3e', '#fbeab6'][i % 5]; c.globalAlpha = 0.65; c.lineWidth = 1.6 + r() * 1.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
  c.globalAlpha = 1;
}
export function drawStraw(c, w, h) { // loose straw over boards
  drawBoards(['#e3cfa6', '#dcc698', '#e8d6b0'])(c, w, h);
  const r = rnd(8);
  for (let i = 0; i < 620; i++) { const x = r() * w, y = r() * h, a = r() * TAU, l = 14 + r() * 26; c.strokeStyle = ['#f0d890', '#d9b45e', '#f7e6b0'][i % 3]; c.globalAlpha = 0.8; c.lineWidth = 2.2; for (const dx of [0, -w, w]) for (const dy of [0, -h, h]) { c.beginPath(); c.moveTo(x + dx, y + dy); c.lineTo(x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l); c.stroke(); } }
  c.globalAlpha = 1;
}
export const drawGrass = (base, seed = 3) => (c, w, h) => {
  wash(c, w, h, base, { seed, n: 40, strong: 1.3 });
  const r = rnd(seed + 1), col = new THREE.Color(base), shade = (d) => `#${col.clone().offsetHSL(d * 0.02, 0.03, d).getHexString()}`, tones = [shade(-0.09), shade(-0.05), shade(0.06), shade(0.1)];
  for (let i = 0; i < 2100; i++) { const x = r() * w, y = r() * h, l = 6 + r() * 13; c.strokeStyle = tones[i % 4]; c.globalAlpha = 0.5; c.lineWidth = 1.4; for (const dy of [0, -h, h]) { c.beginPath(); c.moveTo(x, y + dy); c.lineTo(x + (r() - 0.5) * 6, y + dy - l); c.stroke(); } }
  c.globalAlpha = 1;
};
export function drawPlowed(c, w, h) { // black earth, warm already
  wash(c, w, h, '#5a4638', { seed: 14, n: 26 });
  for (let i = 0; i < 8; i++) { const x = (i * w) / 8; const g = c.createLinearGradient(x, 0, x + w / 8, 0); g.addColorStop(0, 'rgba(24,16,12,0.7)'); g.addColorStop(0.5, 'rgba(150,120,96,0.34)'); g.addColorStop(1, 'rgba(24,16,12,0.7)'); c.fillStyle = g; c.fillRect(x, 0, w / 8, h); }
}
export function drawRoof(c, w, h) {
  wash(c, w, h, '#7d98a3', { seed: 6, n: 18 });
  for (let j = 0; j < 6; j++) for (let i = -1; i < 7; i++) { const x = (i + (j % 2) / 2) * (w / 6), y = (j * h) / 6; c.strokeStyle = 'rgba(44,62,72,0.4)'; c.lineWidth = 3; c.strokeRect(x, y, w / 6, h / 6); c.fillStyle = `rgba(255,255,255,${((i * 7 + j * 5) % 4) * 0.03})`; c.fillRect(x, y, w / 6, h / 6); }
}
export function drawWire(c, w, h) {
  c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(96,110,114,0.92)'; c.lineWidth = w / 52;
  for (let i = -4; i <= 8; i++) { c.beginPath(); c.moveTo((i * w) / 4, 0); c.lineTo((i * w) / 4 + w, h); c.stroke(); c.beginPath(); c.moveTo((i * w) / 4, 0); c.lineTo((i * w) / 4 - w, h); c.stroke(); }
}
// The sky over Kansas, wrapped round once: v 0 is straight up, 1 is the horizon
export function drawSky(c, w, h) {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2f8fc4'); g.addColorStop(0.45, '#5fb3d6'); g.addColorStop(0.78, '#a4d8e4'); g.addColorStop(0.93, '#e2dcc4'); g.addColorStop(1, '#dbdebd'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  const r = rnd(77), puff = (x, y, q, tone, a) => { for (const dx of [0, -w, w]) { const gr = c.createRadialGradient(x + dx, y, q * 0.2, x + dx, y, q); gr.addColorStop(0, `rgba(${tone},${a})`); gr.addColorStop(0.7, `rgba(${tone},${a * 0.8})`); gr.addColorStop(1, `rgba(${tone},0)`); c.fillStyle = gr; c.fillRect(x + dx - q, y - q, q * 2, q * 2); } };
  for (let i = 0; i < 15; i++) { // fair-weather clouds: heaped on top, flat underneath, smaller toward the horizon
    const x = ((i + r() * 0.7) * w) / 15, low = r(), y = h * (0.5 + low * 0.34), s = h * (0.055 - low * 0.03) * (0.8 + r() * 0.6), n = 6 + Math.floor(r() * 5);
    for (let k = 0; k < n; k++) puff(x + (k - n / 2) * s * 0.85, y + s * 0.12, s * 0.8, '176,205,216', 0.35);
    for (let k = 0; k < n * 2; k++) { const f = (k % n) / (n - 1), top = Math.sin(f * Math.PI) * s * (0.5 + r() * 1.1); puff(x + (f - 0.5) * n * s * 0.8, y - top * (k < n ? 0.35 : 1), s * (0.45 + r() * 0.45), '223,221,213', 0.62); } // (no whiter: from here on they'd glow)
  }
  for (let i = 0; i < 9; i++) { const x = r() * w, y = h * (0.12 + r() * 0.25), l = w * (0.05 + r() * 0.08); c.strokeStyle = 'rgba(232,240,240,0.16)'; c.lineWidth = 2 + r() * 5; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + l * 0.3, y - 14, x + l * 0.6, y + 10, x + l, y - 8); c.stroke(); }
}

// ---------- Cards and signs ----------
function plate(c, w, h, { bg = PAPER, wash: washes = true, frame = '#cbbd97' } = {}) {
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  if (washes) for (const [x, y, q, col] of [[w * 0.96, h * 0.04, Math.min(w, h) * 0.42, '142,203,208'], [w * 0.03, h * 0.97, Math.min(w, h) * 0.34, '243,207,99']]) { const g = c.createRadialGradient(x, y, q * 0.2, x, y, q); g.addColorStop(0, `rgba(${col},0.7)`); g.addColorStop(0.86, `rgba(${col},0.42)`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(0, 0, w, h); }
  const s = Math.min(w, h); c.strokeStyle = frame; c.lineWidth = Math.max(2, s * 0.012); c.strokeRect(s * 0.03, s * 0.03, w - s * 0.06, h - s * 0.06);
}
export const drawSign = (title, sub = '', color = RUST) => (c, w, h) => {
  plate(c, w, h, { wash: false }); c.strokeStyle = INK; c.lineWidth = h * 0.028; c.strokeRect(h * 0.07, h * 0.07, w - h * 0.14, h - h * 0.14);
  let size = h * (sub ? 0.36 : 0.44); c.font = `${size}px ${HEAD}`; const wide = c.measureText(title).width; if (wide > w * 0.86) size *= (w * 0.86) / wide;
  text(c, title, w / 2, h * (sub ? 0.42 : 0.53), `${size}px ${HEAD}`); if (sub) { let q = h * 0.17; c.font = `700 ${q}px ${BODY}`; const ww = c.measureText(sub).width; if (ww > w * 0.86) q *= (w * 0.86) / ww; text(c, sub, w / 2, h * 0.75, `700 ${q}px ${BODY}`, color); }
};
// A page pinned up somewhere: its first words big enough to read from across the room
export const drawNote = (title, body = '') => (c, w, h) => { // (what doesn't fit on the paper ends in dots; the close-up has it all)
  plate(c, w, h); const y = lines(c, title, w / 2, h * 0.17, w * 0.8, h * 0.105, (s) => `${s}px ${HEAD}`, RUST) + h * 0.05, size = h * 0.052, font = `500 ${size}px ${BODY}`, room = Math.floor((h * 0.93 - y) / (size * 1.32)) + 1;
  c.font = font; let all = wrap(c, body.split('\n').filter((l) => l && l.toUpperCase() !== l).join(' '), w * 0.8); if (all.length > room) all = [...all.slice(0, room - 1), `${all[room - 1].split(' ').slice(0, -2).join(' ')} …`];
  all.forEach((l, i) => text(c, l, w * 0.1, y + i * size * 1.32, font, INK, 'left'));
};
export const drawPlate = (label, sub = '') => (c, w, h) => { plate(c, w, h, { wash: false }); text(c, label, w / 2, h * (sub ? 0.4 : 0.54), `${h * (sub ? 0.4 : 0.56)}px ${HEAD}`, INK, 'center', w * 0.86); if (sub) text(c, sub, w / 2, h * 0.76, `700 ${h * 0.24}px ${HAND}`, RUST, 'center', w * 0.88); };
export function drawTag(c, w, h, { text: t } = {}) { // the name tag on a covered carrier
  plate(c, w, h, { wash: false, bg: t ? PAPER : '#f1e6c8' });
  if (t) { c.font = `${h * 0.34}px ${HEAD}`; const all = wrap(c, t, w * 0.86); all.forEach((l, i) => text(c, l, w / 2, h * (0.54 + (i - (all.length - 1) / 2) * 0.36), `${h * 0.34}px ${HEAD}`, INK, 'center', w * 0.88)); } else text(c, 'who?', w / 2, h * 0.54, `700 ${h * 0.6}px ${HAND}`, RUST);
}
export function drawBand(c, w, h, { n, on = true, color = BUTTER } = {}) { c.clearRect(0, 0, w, h); c.fillStyle = on ? color : '#d8d3c2'; c.beginPath(); c.arc(w / 2, h / 2, w * 0.47, 0, TAU); c.fill(); c.strokeStyle = INK; c.lineWidth = w * 0.05; c.stroke(); if (n) text(c, String(n), w / 2, h * 0.54, `${h * 0.62}px ${HEAD}`); }

// The board outside: who's still to go, and where they are
export function drawDepartures(c, w, h, { gone = [], open = false } = {}) {
  c.fillStyle = '#3d5257'; c.fillRect(0, 0, w, h); const r = rnd(12); for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(255,255,255,${r() * 0.05})`; c.beginPath(); c.ellipse(r() * w, r() * h, w * 0.16, h * 0.03, r() * 3, 0, TAU); c.fill(); }
  text(c, 'Departures', w / 2, h * 0.09, `${h * 0.095}px ${HEAD}`, '#fdf8ea'); text(c, 'Saturday, April 18 · all birds, all day', w / 2, h * 0.17, `700 ${h * 0.05}px ${HAND}`, BUTTER);
  D.PARTIES.forEach((p, i) => { const y = h * (0.27 + i * 0.118), off = gone.includes(i); c.globalAlpha = off ? 0.55 : 1; c.strokeStyle = 'rgba(253,248,234,0.3)'; c.lineWidth = 2; c.beginPath(); c.moveTo(w * 0.06, y + h * 0.055); c.lineTo(w * 0.94, y + h * 0.055); c.stroke(); text(c, `${i + 1}. ${p.name[0].toUpperCase()}${p.name.slice(1)}`, w * 0.07, y - h * 0.012, `${h * 0.052}px ${HEAD}`, '#fdf8ea', 'left', w * 0.5); text(c, off ? 'GONE!' : D.WHERE_NOW[i], off ? w * 0.93 : w * 0.07, y + (off ? 0 : h * 0.032), off ? `${h * 0.05}px ${HEAD}` : `500 ${h * 0.03}px ${BODY}`, off ? BUTTER : '#cfe3e2', off ? 'right' : 'left', w * 0.86); c.globalAlpha = 1; });
  text(c, open ? 'The hawk goes last.' : 'Not until the hawk has had her lesson.', w / 2, h * 0.965, `700 ${h * 0.042}px ${HAND}`, BLUSH);
}

// ---------- Songs, as a strip chart: time runs right, high notes are high, loud ones are dark ----------
export function drawSong(c, w, h, { notes, at = null }) {
  plate(c, w, h, { wash: false }); const x0 = w * 0.09, x1 = w * 0.97, y0 = h * 0.1, y1 = h * 0.86, total = Math.max(2.2, notes.reduce((n, a) => n + a[0], 0)), Y = (k) => y1 - (Math.log(k / 0.24) / Math.log(6.4 / 0.24)) * (y1 - y0);
  c.strokeStyle = 'rgba(79,143,154,0.4)'; c.lineWidth = 1.5; for (const k of [0.3, 0.5, 1, 2, 4, 6]) { c.beginPath(); c.moveTo(x0, Y(k)); c.lineTo(x1, Y(k)); c.stroke(); }
  for (let s = 0; s <= total; s += 0.5) { const x = x0 + (s / total) * (x1 - x0); c.strokeStyle = s % 1 ? 'rgba(79,143,154,0.22)' : 'rgba(79,143,154,0.5)'; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.stroke(); if (!(s % 1)) text(c, `${s} s`, x, h * 0.925, `700 ${h * 0.055}px ${BODY}`, TEAL); }
  text(c, 'high', x0 - w * 0.012, Y(5), `700 ${h * 0.085}px ${HAND}`, RUST, 'right'); text(c, 'low', x0 - w * 0.012, Y(0.34), `700 ${h * 0.085}px ${HAND}`, RUST, 'right');
  let t = 0;
  for (const [len, a, b, loud] of notes) { if (a) { const xa = x0 + (t / total) * (x1 - x0), xb = x0 + ((t + len) / total) * (x1 - x0), th = h * (0.018 + loud * 0.028); c.fillStyle = `rgba(53,66,76,${0.35 + loud * 0.6})`; c.beginPath(); c.moveTo(xa, Y(a) - th); c.quadraticCurveTo((xa + xb) / 2, (Y(a) + Y(b)) / 2 - th * 1.5, xb, Y(b) - th * 0.8); c.lineTo(xb, Y(b) + th * 0.8); c.quadraticCurveTo((xa + xb) / 2, (Y(a) + Y(b)) / 2 + th * 1.1, xa, Y(a) + th); c.closePath(); c.fill(); } t += len; }
  if (at !== null && at <= total) { const x = x0 + (at / total) * (x1 - x0); c.strokeStyle = CORAL; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y0 - 6); c.lineTo(x, y1 + 6); c.stroke(); }
}

// ---------- Feathers ----------
// One flight feather, quill at the bottom, tip up; u: pixels per inch. side R: the narrow edge is on the left.
export function feather(c, x, y, u, f, { outline = false, tint = null } = {}) {
  const L = f.len * u, narrow = u * 0.42, broad = u * 1.02, s = f.side === 'R' ? 1 : -1, top = y - L;
  const shape = () => { c.beginPath(); c.moveTo(x, y - u * 0.9); c.bezierCurveTo(x - s * narrow * 1.2, y - u * 2.2, x - s * narrow, top + L * 0.3, x - s * narrow * 0.72, top + u * 0.8); c.quadraticCurveTo(x - s * narrow * 0.4, top, x + s * u * 0.12, top); c.quadraticCurveTo(x + s * broad * 0.86, top + u * 0.35, x + s * broad, top + L * 0.24); c.bezierCurveTo(x + s * broad * 1.12, top + L * 0.55, x + s * broad * 1.15, y - u * 2.8, x, y - u * 0.9); c.closePath(); };
  if (outline) { c.save(); shape(); c.fillStyle = 'rgba(232,118,90,0.09)'; c.fill(); c.setLineDash([u * 0.22, u * 0.18]); c.strokeStyle = CORAL; c.lineWidth = u * 0.07; c.stroke(); c.restore(); return; }
  c.save(); shape(); const g = c.createLinearGradient(0, top, 0, y); g.addColorStop(0, tint ?? '#8b6a52'); g.addColorStop(0.55, '#c09a78'); g.addColorStop(1, '#eadcc4'); c.fillStyle = g; c.fill(); c.clip();
  c.strokeStyle = 'rgba(70,46,32,0.22)'; c.lineWidth = Math.max(1, u * 0.035); for (let i = 0; i < f.len * 6; i++) { const yy = y - u - (i * u) / 6; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(x, yy); c.lineTo(x + d * u * 1.3, yy - u * 0.55); c.stroke(); } }
  c.fillStyle = '#3d2a20'; for (const b of f.bands) { const yy = y - b * u; c.beginPath(); c.moveTo(x - u * 1.4, yy - u * 0.52); c.lineTo(x, yy - u * 0.16); c.lineTo(x + u * 1.4, yy - u * 0.52); c.lineTo(x + u * 1.4, yy - u * 0.16); c.lineTo(x, yy + u * 0.2); c.lineTo(x - u * 1.4, yy - u * 0.16); c.closePath(); c.fill(); }
  c.fillStyle = '#3d2a20'; c.fillRect(x - u * 1.4, top - 4, u * 2.8, u * 0.5); c.fillStyle = '#efe3cd'; c.fillRect(x - u * 1.4, top - 4, u * 2.8, u * 0.16);
  c.restore(); c.save(); shape(); c.strokeStyle = 'rgba(52,34,24,0.8)'; c.lineWidth = Math.max(1.2, u * 0.05); c.stroke(); c.restore();
  c.strokeStyle = '#f6edda'; c.lineWidth = u * 0.13; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - s * u * 0.05, y - L * 0.5, x + s * u * 0.08, top + u * 0.35); c.stroke();
}
// Duchess's wing, spread flat on the chart. gaps: which are missing; fitted: the feather in each gap, or null
export function drawWing(c, w, h, { wing, fitted = [null, null, null], done = false }) {
  plate(c, w, h); const x0 = w * 0.095, step = (w * 0.865) / D.PLUMES, u = Math.min(step / 2.3, (h * 0.75) / 15), y0 = h * 0.905, X = (i) => x0 + step * (i + 0.45);
  text(c, 'Duchess · right wing, from below', w * 0.52, h * 0.075, `${h * 0.045}px ${HEAD}`);
  for (let k = 0; k <= 15; k++) { const y = y0 - k * u; c.strokeStyle = k % 5 ? 'rgba(79,143,154,0.2)' : 'rgba(79,143,154,0.55)'; c.lineWidth = k % 5 ? 1 : 2; c.beginPath(); c.moveTo(x0, y); c.lineTo(w * 0.97, y); c.stroke(); for (const q of [0.25, 0.5, 0.75]) { if (k === 15) break; c.beginPath(); c.moveTo(x0, y - q * u); c.lineTo(x0 + (q === 0.5 ? 12 : 7), y - q * u); c.strokeStyle = 'rgba(79,143,154,0.7)'; c.lineWidth = 1; c.stroke(); } text(c, `${k}`, x0 - w * 0.008, y, `700 ${u * 0.62}px ${BODY}`, TEAL, 'right'); }
  text(c, 'inches', x0 + w * 0.012, y0 - u * 15.45, `700 ${u * 0.8}px ${HAND}`, RUST, 'left');
  for (let i = 0; i < D.PLUMES; i++) { const g = wing.gaps.indexOf(i), f = g < 0 ? { len: D.LENGTHS[i], bands: D.bandsOf(wing, i), side: 'R' } : fitted[g]; if (f) feather(c, X(i), y0, u, f, g >= 0 && !done ? { tint: '#a3785a' } : {}); else feather(c, X(i), y0, u, { len: D.LENGTHS[i], side: 'R', bands: [] }, { outline: true }); text(c, `${i + 1}`, X(i), h * 0.945, `700 ${u * 0.8}px ${BODY}`, g < 0 ? INK : RUST); }
}
export function drawDrawer(c, w, h, { f, taken = false }) { // one loose feather against the drawer's ruler
  plate(c, w, h, { wash: false, bg: '#fbf3dc' }); const u = (h * 0.86) / 16.2, y0 = h * 0.945, x0 = w * 0.17;
  for (let k = 0; k <= 16; k++) { const y = y0 - k * u; c.strokeStyle = k % 5 ? 'rgba(79,143,154,0.25)' : 'rgba(79,143,154,0.6)'; c.lineWidth = k % 5 ? 1.2 : 2.2; c.beginPath(); c.moveTo(x0, y); c.lineTo(w * 0.94, y); c.stroke(); for (const q of [0.25, 0.5, 0.75]) { if (k === 16) break; c.beginPath(); c.moveTo(x0, y - q * u); c.lineTo(x0 + (q === 0.5 ? 14 : 8), y - q * u); c.strokeStyle = 'rgba(79,143,154,0.8)'; c.lineWidth = 1.3; c.stroke(); } text(c, `${k}`, x0 - 7, y, `700 ${u * 0.66}px ${BODY}`, TEAL, 'right'); }
  if (taken) text(c, 'taken', w * 0.55, h * 0.5, `700 ${h * 0.09}px ${HAND}`, RUST); else feather(c, w * 0.56, y0, u, f);
}
export const drawFeather = (f) => (c, w, h) => { c.clearRect(0, 0, w, h); feather(c, w * 0.5, h * 0.97, (h * 0.92) / 14.5, f); };

// The pecking order so far, as a table of who gave way to whom
export function drawPecks(c, w, h, { pecks }) {
  plate(c, w, h, { wash: false }); const n = 6, x0 = w * 0.25, y0 = h * 0.2, s = Math.min((w * 0.72) / n, (h * 0.74) / n);
  text(c, 'stays', w * 0.05, y0 + s * 3, `700 ${s * 0.42}px ${HAND}`, RUST, 'left'); text(c, 'gives way', x0 + s * 3, h * 0.045, `700 ${s * 0.42}px ${HAND}`, RUST);
  D.PIGEONS.forEach((p, i) => { text(c, p.name, x0 - 10, y0 + s * (i + 0.5), `700 ${s * 0.27}px ${BODY}`, INK, 'right'); text(c, p.name, x0 + s * (i + 0.5), y0 - s * 0.24, `700 ${s * 0.2}px ${BODY}`, INK, 'center', s * 0.96); });
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const x = x0 + b * s, y = y0 + a * s, yes = pecks.some(([k, l]) => k === a && l === b), no = pecks.some(([k, l]) => k === b && l === a); c.fillStyle = a === b ? '#e6dbbd' : yes ? EGG : no ? '#f7ddd2' : '#fff'; c.fillRect(x, y, s, s); c.strokeStyle = '#cbbd97'; c.lineWidth = 2; c.strokeRect(x, y, s, s); if (yes) text(c, '✓', x + s / 2, y + s * 0.55, `700 ${s * 0.6}px ${BODY}`, INK); else if (no) text(c, '–', x + s / 2, y + s * 0.5, `700 ${s * 0.5}px ${BODY}`, RUST); }
}
export function drawRug(c, w) {
  const q = w / 512; c.save(); c.scale(q, q); c.clearRect(0, 0, 512, 512);
  for (const [r, col] of [[254, INK], [247, EGG], [196, PAPER], [184, EGG]]) { c.fillStyle = col; c.beginPath(); c.arc(256, 256, r, 0, TAU); c.fill(); }
  c.translate(256, 256); for (let i = 0; i < 3; i++) { c.save(); c.rotate((i * TAU) / 3); c.fillStyle = PAPER; c.beginPath(); c.moveTo(0, -20); c.bezierCurveTo(56, -46, 46, -128, 0, -160); c.bezierCurveTo(-46, -128, -56, -46, 0, -20); c.fill(); c.strokeStyle = EGG; c.lineWidth = 5; c.beginPath(); c.moveTo(0, -20); c.lineTo(0, -150); c.stroke(); c.lineWidth = 3; for (let j = 0; j < 8; j++) for (const d of [-1, 1]) { c.beginPath(); c.moveTo(0, -38 - j * 13); c.lineTo(d * 44, -62 - j * 13); c.stroke(); } c.restore(); }
  c.fillStyle = INK; c.font = `700 25px ${BODY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; const s = 'PLEASE WALK SOFTLY  ·  SOMEBODY IS NAPPING  ·  '; for (let i = 0; i < s.length; i++) { c.save(); c.rotate((i / s.length) * TAU); c.fillText(s[i], 0, -222); c.restore(); }
  c.restore();
}
export function drawBarnQuilt(c, w, h) { // the painted square over the big doors: a bird in flight
  c.fillStyle = PAPER; c.fillRect(0, 0, w, h); const s = w / 8, tri = (x, y, a, col) => { c.save(); c.translate((x + 0.5) * s, (y + 0.5) * s); c.rotate((a * Math.PI) / 2); c.fillStyle = col; c.beginPath(); c.moveTo(-s / 2, s / 2); c.lineTo(s / 2, s / 2); c.lineTo(-s / 2, -s / 2); c.closePath(); c.fill(); c.restore(); };
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const q = Math.min(i, j, 7 - i, 7 - j), a = i < 4 ? (j < 4 ? 1 : 0) : j < 4 ? 2 : 3; tri(i, j, a, [TEAL, BUTTER, CORAL, EGG][q]); }
  c.strokeStyle = INK; c.lineWidth = w * 0.02; c.strokeRect(w * 0.01, h * 0.01, w * 0.98, h * 0.98);
}
export function drawChart(c, w, h) { // a poster of silhouettes, for looks
  plate(c, w, h); text(c, 'Who goes there?', w / 2, h * 0.09, `${h * 0.07}px ${HEAD}`);
  const wing = (x, y, s, up, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - s * 0.5, y - s * up, x - s, y - s * 0.1); c.quadraticCurveTo(x - s * 0.5, y - s * 0.12, x, y + s * 0.2); c.quadraticCurveTo(x + s * 0.5, y - s * 0.12, x + s, y - s * 0.1); c.quadraticCurveTo(x + s * 0.5, y - s * up, x, y); c.fill(); c.beginPath(); c.ellipse(x, y + s * 0.06, s * 0.1, s * 0.3, 0, 0, TAU); c.fill(); };
  [['hawk', 0.7], ['crane', 0.5], ['swift', 0.9], ['pigeon', 0.6], ['pelican', 0.42], ['crow', 0.66]].forEach(([n, up], i) => { const x = w * (0.28 + (i % 2) * 0.44), y = h * (0.24 + Math.floor(i / 2) * 0.27); wing(x, y, w * 0.16, up, [INK, TEAL, RUST][i % 3]); text(c, n, x, y + h * 0.105, `700 ${h * 0.055}px ${HAND}`, INK); });
}
