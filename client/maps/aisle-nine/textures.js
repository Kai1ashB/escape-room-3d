// Cleanup on Aisle Nine's pictures, drawn in code: the speckled floor, the product packs (all 64,
// on one sheet), shelf tags with barcodes, aisle signs, posters, receipts, the freezer frost, the
// STORE READY board, the morning outside. Matte and a little off-white, so nothing glares.
import { PRODUCTS, MAKERS, CARDS, DEPARTMENTS, CHEESES, CHEESE_NAMES, SENSES, SENSE_NAMES, PLAN_SEEN, PYRAMID_ROWS, SMUDGED, money } from './data.js';

export const GREEN = '#1f9d55', GREEN_D = '#14703c', TOMATO = '#d8442f', BANANA = '#f5c93a', CREAM = '#ebe7db', INK = '#1d2430', PAPER = '#f1ede0', KRAFT = '#b98d5a';
export function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const F = (px, w = 700) => `${w} ${Math.round(px)}px Rubik, 'Trebuchet MS', sans-serif`;
const MONO = (px, w = 700) => `${w} ${Math.round(px)}px 'Courier Prime', 'Courier New', monospace`;
const center = (c) => { c.textAlign = 'center'; c.textBaseline = 'middle'; };
const mix = (hex, to, k) => { const a = parseInt(hex.slice(1), 16), b = parseInt(to.slice(1), 16); return `#${[16, 8, 0].map((s) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k).toString(16).padStart(2, '0')).join('')}`; };
export function wrapText(c, text, max) {
  const out = []; let row = '';
  for (const w of String(text).split(' ')) { const n = row ? `${row} ${w}` : w; if (row && c.measureText(n).width > max) { out.push(row); row = w; } else row = n; }
  if (row) out.push(row);
  return out;
}

// ---------- Surfaces ----------
export function drawFloor(c, w, h) { // 4 tiles across, 0.6 m each
  c.fillStyle = '#c9c7bd'; c.fillRect(0, 0, w, h);
  const r = rng(3), s = w / 4;
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { c.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '70,70,60'},${0.02 + r() * 0.04})`; c.fillRect(x * s, y * s, s, s); }
  for (let i = 0; i < 2600; i++) { c.fillStyle = ['rgba(90,88,78,0.28)', 'rgba(255,255,255,0.35)', 'rgba(150,120,90,0.25)'][i % 3]; c.fillRect(r() * w, r() * h, 1 + r() * 2.4, 1 + r() * 2.4); }
  c.strokeStyle = 'rgba(80,80,72,0.3)'; c.lineWidth = 2;
  for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * s, 0); c.lineTo(i * s, h); c.moveTo(0, i * s); c.lineTo(w, i * s); c.stroke(); }
}
export function drawConcrete(c, w, h) {
  c.fillStyle = '#9d9a93'; c.fillRect(0, 0, w, h);
  const r = rng(8);
  for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '60,58,52'},0.035)`; c.beginPath(); c.arc(r() * w, r() * h, 20 + r() * 60, 0, 7); c.fill(); }
  for (let i = 0; i < 1500; i++) { c.fillStyle = 'rgba(60,58,52,0.12)'; c.fillRect(r() * w, r() * h, 2, 2); }
  c.strokeStyle = 'rgba(60,58,52,0.35)'; c.lineWidth = 3; c.strokeRect(0, 0, w, h);
}
export function drawCeiling(c, w, h) { // 2 x 2 panels
  c.fillStyle = '#cfccc2'; c.fillRect(0, 0, w, h);
  const r = rng(5);
  for (let i = 0; i < 900; i++) { c.fillStyle = 'rgba(80,78,70,0.12)'; c.fillRect(r() * w, r() * h, 2, 2); }
  c.strokeStyle = '#b1aea3'; c.lineWidth = 6;
  for (const k of [0, 0.5, 1]) { c.beginPath(); c.moveTo(k * w, 0); c.lineTo(k * w, h); c.moveTo(0, k * h); c.lineTo(w, k * h); c.stroke(); }
}
export function drawMural(c, w, h) { // the strip of fruit round the top of the walls
  c.fillStyle = GREEN; c.fillRect(0, 0, w, h);
  c.fillStyle = GREEN_D; c.fillRect(0, 0, w, h * 0.1); c.fillRect(0, h * 0.9, w, h * 0.1);
  const n = 8, s = h * 0.27;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * (w / n), y = h / 2, k = i % 4;
    c.save(); c.translate(x, y);
    if (k === 0) { c.fillStyle = '#d8442f'; c.beginPath(); c.arc(-s * 0.32, s * 0.08, s * 0.72, 0, 7); c.arc(s * 0.32, s * 0.08, s * 0.72, 0, 7); c.fill(); c.fillStyle = '#6a4a28'; c.fillRect(-3, -s * 1.05, 6, s * 0.5); c.fillStyle = '#8fce5a'; c.beginPath(); c.ellipse(s * 0.35, -s * 0.8, s * 0.35, s * 0.16, -0.5, 0, 7); c.fill(); }
    if (k === 1) { c.strokeStyle = '#f5c93a'; c.lineWidth = s * 0.55; c.lineCap = 'round'; c.beginPath(); c.arc(0, -s * 0.9, s * 1.25, 0.6, 2.5); c.stroke(); }
    if (k === 2) { c.fillStyle = '#e8892b'; c.beginPath(); c.arc(0, 0, s, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 3; for (let a = 0; a < 6; a++) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a * 1.047) * s * 0.75, Math.sin(a * 1.047) * s * 0.75); c.stroke(); } }
    if (k === 3) { c.fillStyle = '#6f4aa0'; for (const [a, b] of [[-0.6, -0.4], [0, -0.45], [0.6, -0.4], [-0.32, 0.12], [0.32, 0.12], [0, 0.65]]) { c.beginPath(); c.arc(a * s, b * s, s * 0.36, 0, 7); c.fill(); } }
    c.restore();
  }
}
export function drawWood(c, w, h, base = '#a97b4a') {
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  const r = rng(21);
  for (let i = 0; i < 70; i++) { c.strokeStyle = `rgba(70,42,16,${0.05 + r() * 0.1})`; c.lineWidth = 1 + r() * 2; const y = r() * h; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + r() * 8 - 4, w * 0.6, y + r() * 8 - 4, w, y); c.stroke(); }
}
export function drawWaves(c, w, h) { c.fillStyle = '#3b8fc4'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 4; for (let y = 16; y < h; y += 32) { c.beginPath(); for (let x = 0; x <= w; x += 8) c.lineTo(x, y + Math.sin((x / w) * Math.PI * 8) * 5); c.stroke(); } }

// ---------- The products: one sheet, 8 x 8 packs. Each cell has a margin the color of the pack, so far-off packs don't bleed ----------
export const SHEET = 2048, CELL = SHEET / 8, CELL_PAD = 14;
export const packUV = (n) => { const x = n % 8, y = Math.floor(n / 8), p = CELL_PAD / SHEET; return [x / 8 + p, 1 - (y + 1) / 8 + p, 1 / 8 - 2 * p]; };
export const packColor = (item) => mix(MAKERS[item.maker].color, ['#ffffff', '#1d2430', '#f5c93a', '#3b8fc4', '#ffffff'][item.n % 5], [0, 0.18, 0.28, 0.25, 0.3][item.n % 5]);
function motif(c, item, x, y, s) { // a plain picture of what's inside
  const k = item.cat, r = rng(item.n + 9);
  c.save(); c.translate(x, y);
  const dot = (dx, dy, q, col) => { c.fillStyle = col; c.beginPath(); c.arc(dx * s, dy * s, q * s, 0, 7); c.fill(); };
  if (k === 'COOKIES') { for (const [a, b] of [[-0.45, 0.1], [0.45, 0.1], [0, -0.25]]) { dot(a, b, 0.42, '#c98d4c'); for (let i = 0; i < 5; i++) dot(a + (r() - 0.5) * 0.5, b + (r() - 0.5) * 0.5, 0.06, '#5b3418'); } }
  else if (k === 'JAM') { for (const [a, b] of [[-0.4, 0], [0.4, 0], [0, 0.35], [0, -0.3]]) dot(a, b, 0.32, item.name.match(/Apr|Orange/) ? '#e8892b' : item.name.match(/Black|Blue|Grape/) ? '#4c3a86' : '#c22f3f'); dot(0.12, -0.42, 0.1, '#5aa845'); }
  else if (k === 'COFFEE') { for (const [a, b, q] of [[-0.4, 0.1, 0.5], [0.35, -0.15, -0.4], [0.1, 0.45, 0.2]]) { c.save(); c.translate(a * s, b * s); c.rotate(q); c.fillStyle = '#4a2b18'; c.beginPath(); c.ellipse(0, 0, 0.4 * s, 0.26 * s, 0, 0, 7); c.fill(); c.strokeStyle = '#c99a68'; c.lineWidth = 0.05 * s; c.beginPath(); c.moveTo(-0.32 * s, 0); c.quadraticCurveTo(0, 0.12 * s, 0.32 * s, 0); c.stroke(); c.restore(); } }
  else if (k === 'SOUP') { c.fillStyle = '#e9dfc8'; c.beginPath(); c.arc(0, 0, 0.75 * s, 0, Math.PI); c.fill(); c.fillStyle = item.name.match(/Tomato|Minest/) ? '#d8442f' : item.name.match(/Pea/) ? '#7ba843' : '#e3b04a'; c.beginPath(); c.ellipse(0, 0, 0.75 * s, 0.2 * s, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 0.06 * s; for (const a of [-0.3, 0, 0.3]) { c.beginPath(); c.moveTo(a * s, -0.3 * s); c.quadraticCurveTo((a + 0.12) * s, -0.5 * s, a * s, -0.75 * s); c.stroke(); } }
  else if (k === 'CEREAL') { c.fillStyle = '#3b6fb0'; c.beginPath(); c.arc(0, 0.05 * s, 0.8 * s, 0, Math.PI); c.fill(); c.fillStyle = '#f4efe2'; c.beginPath(); c.ellipse(0, 0.05 * s, 0.8 * s, 0.22 * s, 0, 0, 7); c.fill(); for (let i = 0; i < 12; i++) { c.strokeStyle = '#d6963c'; c.lineWidth = 0.08 * s; c.beginPath(); c.arc((r() - 0.5) * 1.2 * s, (0.02 - r() * 0.35) * s, 0.09 * s, 0, 7); c.stroke(); } }
  else if (k === 'PASTA') { c.strokeStyle = '#f0c75a'; c.lineWidth = 0.09 * s; for (let i = -5; i <= 5; i++) { c.beginPath(); c.moveTo(i * 0.1 * s, -0.7 * s); c.lineTo(i * 0.17 * s, 0.7 * s); c.stroke(); } c.fillStyle = '#c93b2c'; c.fillRect(-0.62 * s, -0.12 * s, 1.24 * s, 0.24 * s); }
  else if (k === 'SOAP') { for (const [a, b, q] of [[-0.3, 0.15, 0.42], [0.4, 0.25, 0.28], [0.15, -0.35, 0.33], [-0.5, -0.45, 0.18]]) { dot(a, b, q, 'rgba(255,255,255,0.75)'); dot(a - q * 0.3, b - q * 0.3, q * 0.25, '#ffffff'); } }
  else if (k === 'TEA') { c.fillStyle = '#f4efe2'; c.beginPath(); c.arc(-0.08 * s, -0.1 * s, 0.62 * s, 0, Math.PI); c.fill(); c.strokeStyle = '#f4efe2'; c.lineWidth = 0.11 * s; c.beginPath(); c.arc(0.55 * s, 0.1 * s, 0.2 * s, -1.4, 1.6); c.stroke(); c.fillStyle = '#a5602a'; c.beginPath(); c.ellipse(-0.08 * s, -0.1 * s, 0.62 * s, 0.14 * s, 0, 0, 7); c.fill(); c.fillStyle = '#5aa845'; c.beginPath(); c.ellipse(0, -0.55 * s, 0.34 * s, 0.15 * s, 0.5, 0, 7); c.fill(); }
  else if (k === 'RICE') { c.fillStyle = '#8b3f2a'; c.beginPath(); c.arc(0, 0.1 * s, 0.7 * s, 0, Math.PI); c.fill(); c.fillStyle = '#f7f3e8'; c.beginPath(); c.ellipse(0, 0.1 * s, 0.66 * s, 0.5 * s, 0, Math.PI, 0); c.fill(); c.strokeStyle = 'rgba(120,110,90,0.5)'; c.lineWidth = 0.03 * s; for (let i = 0; i < 16; i++) { const a = (r() - 0.5) * s, b = -r() * 0.3 * s; c.beginPath(); c.moveTo(a, b); c.lineTo(a + 0.1 * s, b - 0.03 * s); c.stroke(); } }
  else { dot(0, 0.22, 0.34, '#6a4a2f'); for (const a of [-0.45, -0.16, 0.16, 0.45]) dot(a, -0.3 + Math.abs(a) * 0.5, 0.15, '#6a4a2f'); }
  c.restore();
}
export function drawPack(c, item, x, y, s) {
  const col = packColor(item), light = mix(col, '#ffffff', 0.82), dark = mix(col, '#101418', 0.35);
  c.save(); c.beginPath(); c.rect(x, y, s, s); c.clip();
  c.fillStyle = col; c.fillRect(x, y, s, s);
  const style = item.n % 3;
  c.fillStyle = light;
  if (style === 0) { c.beginPath(); c.arc(x + s / 2, y + s * 0.63, s * 0.31, 0, 7); c.fill(); }
  else if (style === 1) c.fillRect(x, y + s * 0.36, s, s * 0.52);
  else { c.beginPath(); c.roundRect(x + s * 0.12, y + s * 0.37, s * 0.76, s * 0.5, s * 0.08); c.fill(); }
  motif(c, item, x + s / 2, y + s * 0.6, s * 0.2);
  c.fillStyle = dark; c.fillRect(x, y + s * 0.94, s, s * 0.06);
  center(c);
  c.fillStyle = '#fffdf5'; c.font = F(s * 0.15, 800); c.fillText(MAKERS[item.maker].name.toUpperCase(), x + s / 2, y + s * 0.16, s * 0.8);
  c.font = F(s * 0.078, 700); c.fillText(item.name.toUpperCase(), x + s / 2, y + s * 0.285, s * 0.82);
  c.restore();
}
export function drawSheet(c) {
  for (const it of PRODUCTS) {
    const x = (it.n % 8) * CELL, y = Math.floor(it.n / 8) * CELL;
    c.fillStyle = packColor(it); c.fillRect(x, y, CELL, CELL);
    drawPack(c, it, x + CELL_PAD, y + CELL_PAD, CELL - 2 * CELL_PAD);
  }
}

// ---------- Tags and barcodes ----------
export function drawBars(c, code, x, y, w, h) {
  const r = rng(Number(code.slice(3, 10)));
  c.fillStyle = INK;
  for (let q = 0; q < w;) { const b = 1 + Math.floor(r() * 4), g = 1 + Math.floor(r() * 4), u = w / 190; if (q + b * u > w) break; c.fillRect(x + q, y, b * u, h); q += (b + g) * u; }
}
export function drawTag(c, w, h, item, { close = false } = {}) {
  c.fillStyle = '#f0cf4a'; c.fillRect(0, 0, w, h);
  c.fillStyle = INK; c.textBaseline = 'middle'; c.textAlign = 'left';
  c.font = F(h * 0.2, 700); c.fillText(item.full, w * 0.04, h * 0.17, w * 0.92);
  c.font = F(h * 0.5, 800); c.fillText(money(item.price), w * 0.04, h * 0.6, w * 0.42);
  c.fillStyle = '#fbf6e2'; c.fillRect(w * 0.5, h * 0.32, w * 0.46, h * 0.6);
  drawBars(c, item.code, w * 0.53, h * 0.37, w * 0.4, h * (close ? 0.36 : 0.32));
  c.fillStyle = INK; c.textAlign = 'center';
  const bad = SMUDGED[item.id] ?? [], step = (w * 0.43) / 12, y = h * 0.825;
  c.font = MONO(step / 0.6); // (as wide as their places: they don't run into each other)
  [...item.code].forEach((d, i) => {
    const x = w * 0.515 + step * (i + 0.5);
    if (bad.includes(i)) { c.fillStyle = '#3a3f49'; c.beginPath(); c.ellipse(x, y, step * 0.62, h * 0.085, 0.3, 0, 7); c.fill(); c.fillStyle = INK; } else c.fillText(d, x, y);
  });
}

// ---------- Signs ----------
export function drawAisleSign(c, w, h, { aisle = 1, card = 'A', ok = false } = {}) {
  c.fillStyle = GREEN; c.fillRect(0, 0, w, h);
  c.fillStyle = GREEN_D; c.fillRect(0, h * 0.94, w, h * 0.06);
  c.fillStyle = '#f3efdf'; c.beginPath(); c.arc(w * 0.16, h * 0.47, h * 0.34, 0, 7); c.fill();
  center(c);
  c.fillStyle = GREEN_D; c.font = F(h * 0.52, 800); c.fillText(String(aisle), w * 0.16, h * 0.5);
  c.fillStyle = '#f7f3e6'; c.font = F(h * 0.21, 700);
  CARDS[card].forEach((t, i) => c.fillText(t, w * 0.64, h * (0.21 + i * 0.26), w * 0.62));
  if (ok) { c.fillStyle = BANANA; c.beginPath(); c.arc(w * 0.95, h * 0.12, h * 0.055, 0, 7); c.fill(); }
}
export function drawSign(c, w, h, { text = '', sub = '', bg = GREEN, fg = '#f7f3e6', edge = GREEN_D } = {}) {
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  c.fillStyle = edge; c.fillRect(0, h * 0.92, w, h * 0.08);
  center(c); c.fillStyle = fg;
  c.font = F(h * (sub ? 0.42 : 0.52), 800); c.fillText(text, w / 2, h * (sub ? 0.36 : 0.48), w * 0.92);
  if (sub) { c.font = F(h * 0.2, 600); c.fillText(sub, w / 2, h * 0.72, w * 0.92); }
}
export function drawPoster(c, w, h, { title = '', lines = [], bg = BANANA, fg = INK, band = TOMATO } = {}) {
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  c.fillStyle = band; c.fillRect(0, 0, w, h * 0.2);
  center(c); c.fillStyle = '#fbf6e2'; c.font = F(h * 0.11, 800); c.fillText(title, w / 2, h * 0.105, w * 0.9);
  c.fillStyle = fg; const s = Math.min(h * 0.1, (h * 0.7) / Math.max(1, lines.length) / 1.35); c.font = F(s, 600);
  lines.forEach((l, i) => c.fillText(l, w / 2, h * 0.24 + (h * 0.72) * ((i + 0.5) / lines.length), w * 0.9));
}
export function drawBoard(c, w, h, { done = {}, clock = '6:30', phase = 'work' } = {}) {
  c.fillStyle = '#1b2a22'; c.fillRect(0, 0, w, h);
  c.strokeStyle = GREEN; c.lineWidth = h * 0.03; c.strokeRect(c.lineWidth / 2, c.lineWidth / 2, w - c.lineWidth, h - c.lineWidth);
  const n = Object.values(done).filter(Boolean).length;
  c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillStyle = '#e9e4d2'; c.font = F(h * 0.13, 800);
  c.fillText(phase === 'open' ? 'WE ARE OPEN!' : `STORE READY: ${n} OF 9`, w * 0.04, h * 0.14, w * 0.66);
  c.textAlign = 'right'; c.fillStyle = BANANA; c.font = MONO(h * 0.17); c.fillText(`${clock} AM`, w * 0.96, h * 0.145);
  DEPARTMENTS.forEach(([id, name], i) => {
    const x = w * (0.045 + (i % 3) * 0.315), y = h * (0.37 + Math.floor(i / 3) * 0.225);
    c.fillStyle = done[id] ? '#3fbf6a' : '#7a3a30'; c.beginPath(); c.arc(x + h * 0.055, y, h * 0.055, 0, 7); c.fill();
    c.textAlign = 'left'; c.fillStyle = done[id] ? '#d8f0dc' : '#b9b4a4'; c.font = F(h * 0.095, 700); c.fillText(name, x + h * 0.15, y + 2, w * 0.235);
  });
}
export function drawReceipt(c, w, h, lines, { size = 0.06, bg = '#f3f0e4' } = {}) {
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  c.fillStyle = '#2b2b2b'; c.textAlign = 'left'; c.textBaseline = 'top'; const max = w * 0.88; let y = h * 0.06;
  for (const l of lines) {
    c.font = MONO(h * size); let rows = [l], k = 1;
    // (a remark that's too long: smaller, and on as many lines as it takes)
    if (c.measureText(l).width > max) { k = 0.72; c.font = MONO(h * size * k); rows = []; for (const word of l.trim().split(' ')) { const next = `${rows.at(-1) ?? ' '} ${word}`; if (rows.length && c.measureText(next).width > max) rows.push(`  ${word}`); else rows[Math.max(0, rows.length - 1)] = next; } }
    for (const row of rows) { c.fillText(row, w * 0.07, y, max); y += h * size * k * 1.35; }
  }
}

// ---------- The frost ----------
export function drawFrost(c, w, h, text = '') {
  c.clearRect(0, 0, w, h);
  const r = rng(text.length * 7 + 3);
  c.fillStyle = 'rgba(214,230,236,0.93)'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 240; i++) { c.strokeStyle = `rgba(255,255,255,${0.12 + r() * 0.25})`; c.lineWidth = 1 + r() * 2; const x = r() * w, y = r() * h, a = r() * 6.3, l = 10 + r() * 34; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
  if (!text) return;
  let s = w * 0.115, rows;
  do { c.font = `700 ${s}px 'Comic Neue', Rubik, sans-serif`; rows = wrapText(c, text, w * 0.86); s *= 0.94; } while (rows.length * s * 1.35 > h * 0.8);
  center(c); c.fillStyle = '#24505f';
  rows.forEach((l, i) => c.fillText(l, w / 2, h / 2 + (i - (rows.length - 1) / 2) * s * 1.35, w * 0.9));
}
export function drawFreezer(c, w, h, k) { // what's behind a freezer door, front view
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5f8595'); g.addColorStop(1, '#3f5f6e');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  const r = rng(k * 31 + 5), cols = ['#c94a3c', '#3f7fbf', '#e0b13a', '#5a9e56', '#8a5aa5', '#d9813a', '#d7d2c4'];
  for (let s = 0; s < 5; s++) {
    const y1 = h * (0.19 + s * 0.2);
    for (let x = w * 0.02; x < w * 0.93;) { const bw = w * (0.09 + r() * 0.07), bh = h * (0.09 + r() * 0.05), col = cols[Math.floor(r() * cols.length)]; c.fillStyle = col; c.fillRect(x, y1 - bh, bw - 3, bh); c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(x + bw * 0.12, y1 - bh * 0.72, bw * 0.66, bh * 0.3); x += bw; }
    c.fillStyle = '#c3cfd2'; c.fillRect(0, y1, w, h * 0.014);
  }
}

// ---------- Charts and plans ----------
export function drawCheeseChart(c, w, h) {
  c.fillStyle = '#26352c'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#a97b4a'; c.lineWidth = w * 0.02; c.strokeRect(w * 0.01, w * 0.01, w * 0.98, h - w * 0.02);
  center(c); c.fillStyle = '#f0e7cc'; c.font = F(h * 0.06, 800); c.fillText('KNOW YOUR CHEESE', w / 2, h * 0.075);
  c.font = F(h * 0.036, 700); SENSES.forEach((s, i) => c.fillText(SENSE_NAMES[s], w * (0.45 + i * 0.115), h * 0.15, w * 0.11));
  CHEESE_NAMES.forEach((n, r) => {
    const y = h * (0.21 + r * 0.063);
    if (r % 2) { c.fillStyle = 'rgba(255,255,255,0.05)'; c.fillRect(w * 0.03, y - h * 0.031, w * 0.94, h * 0.062); }
    c.textAlign = 'left'; c.fillStyle = '#f0e7cc'; c.font = F(h * 0.042, 600); c.fillText(n, w * 0.05, y, w * 0.32);
    CHEESES[n].forEach((v, i) => { for (let k = 0; k < 2; k++) { c.beginPath(); c.arc(w * (0.436 + i * 0.115 + k * 0.03), y, h * 0.015, 0, 7); c.fillStyle = k < v ? BANANA : 'rgba(255,255,255,0.13)'; c.fill(); } });
  });
}
const CAN_COL = { tomato: '#d8442f', corn: '#eab92e', peas: '#4d9a4a' };
export function drawPlan(c, w, h) {
  c.fillStyle = '#efe9d6'; c.fillRect(0, 0, w, h);
  center(c); c.fillStyle = INK; c.font = F(h * 0.07, 800); c.fillText('THE GREAT CAN PYRAMID (from the front)', w / 2, h * 0.08, w * 0.92);
  const s = Math.min(w / 7.6, h / 8.2);
  // the coffee: three mugs' rings, on the paper (the cans that were colored in still show)
  for (const [x, y, q, a] of [[0.36, 0.62, 0.2, 0.3], [0.62, 0.72, 0.17, 0.55], [0.52, 0.42, 0.15, 0.15]]) { c.fillStyle = 'rgba(130,85,40,0.12)'; c.beginPath(); c.arc(w * x, h * y, h * q, 0, 7); c.fill(); c.strokeStyle = 'rgba(110,68,30,0.3)'; c.lineWidth = h * 0.02; c.lineCap = 'round'; c.beginPath(); c.arc(w * x, h * y, h * q, a, a + 5.9); c.stroke(); } c.lineCap = 'butt';
  PYRAMID_ROWS.forEach((row, r) => row.forEach((can, i) => {
    const x = w / 2 + (i - (row.length - 1) / 2) * s, y = h * 0.88 - r * s, seen = PLAN_SEEN.some(([a, b]) => a === r && b === i);
    c.strokeStyle = 'rgba(29,36,48,0.55)'; c.lineWidth = 3; c.setLineDash(seen ? [] : [8, 7]);
    if (seen) { c.fillStyle = CAN_COL[can]; c.fillRect(x - s * 0.42, y - s * 0.42, s * 0.84, s * 0.84); }
    c.strokeRect(x - s * 0.42, y - s * 0.42, s * 0.84, s * 0.84);
    if (seen) { c.fillStyle = '#fffaf0'; c.font = F(s * 0.22, 800); c.fillText(can.toUpperCase(), x, y, s * 0.78); }
  }));
  c.setLineDash([]);
}
export function drawCanLabel(c, w, h, can) { // wraps right round, so it's drawn twice
  c.fillStyle = CAN_COL[can]; c.fillRect(0, 0, w, h);
  c.fillStyle = '#f3ecd8'; c.fillRect(0, h * 0.3, w, h * 0.4);
  center(c); c.fillStyle = mix(CAN_COL[can], '#101418', 0.35); c.font = F(h * 0.26, 800);
  for (const k of [0.25, 0.75]) c.fillText(can.toUpperCase(), w * k, h * 0.51, w * 0.27);
  c.fillStyle = '#fffaf0'; c.font = F(h * 0.12, 700); for (const k of [0.25, 0.75]) { c.fillText('TUTTLE\'S', w * k, h * 0.17); c.fillText('SINCE 1964', w * k, h * 0.84); }
}
export function drawTin(c, w, h, tin) { // a peach can's label, twice round
  for (const o of [0, w / 2]) {
    c.fillStyle = '#e59a4c'; c.fillRect(o, 0, w / 2, h);
    c.fillStyle = '#f7ecd2'; c.fillRect(o, h * 0.2, w / 2, h * 0.56);
    center(c); c.fillStyle = '#8a3f1c'; c.font = F(h * 0.13, 800); c.fillText('PEACHES', o + w / 4, h * 0.105, w * 0.44);
    c.fillStyle = INK; c.font = F(h * 0.1, 800); c.fillText(tin.cut, o + w * 0.34, h * 0.37, w * 0.27); c.font = F(h * 0.075, 700); c.fillText('IN', o + w * 0.34, h * 0.48); c.fillText(tin.pack, o + w * 0.34, h * 0.59, w * 0.27);
    c.save(); c.translate(o + w * 0.11, h * 0.48);
    if (tin.picture === 'bird') { c.fillStyle = '#2f6fa8'; c.beginPath(); c.ellipse(0, 0, w * 0.06, h * 0.1, -0.3, 0, 7); c.fill(); c.beginPath(); c.arc(w * 0.045, -h * 0.1, h * 0.06, 0, 7); c.fill(); c.fillStyle = '#e8892b'; c.beginPath(); c.moveTo(w * 0.066, -h * 0.12); c.lineTo(w * 0.1, -h * 0.095); c.lineTo(w * 0.066, -h * 0.07); c.fill(); c.fillStyle = '#1d4a73'; c.beginPath(); c.moveTo(-w * 0.04, h * 0.02); c.lineTo(-w * 0.1, h * 0.13); c.lineTo(-w * 0.02, h * 0.09); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(w * 0.05, -h * 0.115, h * 0.013, 0, 7); c.fill(); }
    else { c.fillStyle = '#8a4b2a'; c.beginPath(); c.arc(0, -h * 0.05, h * 0.115, 0, 7); c.fill(); c.fillStyle = '#eec19c'; c.beginPath(); c.arc(0, -h * 0.03, h * 0.08, 0, 7); c.fill(); c.fillStyle = '#c2433a'; c.beginPath(); c.moveTo(-w * 0.055, h * 0.2); c.quadraticCurveTo(0, h * 0.0, w * 0.055, h * 0.2); c.fill(); c.fillStyle = INK; for (const q of [-1, 1]) { c.beginPath(); c.arc(q * h * 0.03, -h * 0.035, h * 0.009, 0, 7); c.fill(); } }
    c.restore();
    c.fillStyle = '#8a3f1c'; c.font = F(h * 0.1, 700); c.fillText(tin.size === 'small' ? 'NET WT 8 OZ' : 'NET WT 29 OZ', o + w / 4, h * 0.88, w * 0.44);
  }
}
export function drawPhoto(c, w, h) { // Gus and Nell, 1964: black and white
  c.fillStyle = '#ddd9cf'; c.fillRect(0, 0, w, h); const x0 = w * 0.07, y0 = h * 0.07, W = w * 0.86, H = h * 0.86;
  c.fillStyle = '#a5a29a'; c.fillRect(x0, y0, W, H);
  c.fillStyle = '#5b5953'; c.fillRect(x0, y0, W, H * 0.2); center(c); c.fillStyle = '#e3dfd5'; c.font = F(H * 0.1, 800); c.fillText('TUTTLE\'S CORNER SHOP', w / 2, y0 + H * 0.105, W * 0.9);
  c.fillStyle = '#78756d'; c.fillRect(x0, y0 + H * 0.82, W, H * 0.18);
  const person = (x, coat, hair, girl) => { c.fillStyle = coat; c.beginPath(); c.roundRect(x - W * 0.09, y0 + H * 0.5, W * 0.18, H * 0.42, W * 0.05); c.fill(); if (girl) { c.fillStyle = hair; c.beginPath(); c.arc(x, y0 + H * 0.41, H * 0.115, 0, 7); c.fill(); } c.fillStyle = '#d8d3c7'; c.beginPath(); c.arc(x, y0 + H * 0.42, H * 0.09, 0, 7); c.fill(); if (!girl) { c.fillStyle = hair; c.beginPath(); c.arc(x, y0 + H * 0.395, H * 0.09, Math.PI, 0); c.fill(); } c.fillStyle = '#33312d'; for (const q of [-1, 1]) { c.beginPath(); c.arc(x + q * H * 0.032, y0 + H * 0.42, H * 0.011, 0, 7); c.fill(); } c.strokeStyle = '#33312d'; c.lineWidth = 3; c.beginPath(); c.arc(x, y0 + H * 0.435, H * 0.035, 0.4, 2.7); c.stroke(); };
  person(x0 + W * 0.3, '#e8e4da', '#3d3b36', false); person(x0 + W * 0.64, '#6b6860', '#4a4841', true);
  const tx = x0 + W * 0.79, ty = y0 + H * 0.5; c.fillStyle = '#efebe0'; c.fillRect(tx - W * 0.05, ty - H * 0.1, W * 0.1, H * 0.17); c.fillStyle = '#57544d'; c.fillRect(tx - W * 0.05, ty - H * 0.1, W * 0.1, H * 0.03); c.beginPath(); c.ellipse(tx - 2, ty, W * 0.022, H * 0.03, -0.3, 0, 7); c.fill(); c.beginPath(); c.arc(tx + W * 0.018, ty - H * 0.03, H * 0.018, 0, 7); c.fill();
}

// ---------- Outside ----------
export function drawMorning(c, w, h) {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5b97c4'); g.addColorStop(0.5, '#a9cbd6'); g.addColorStop(0.74, '#ecc995'); g.addColorStop(1, '#e0a873');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  const r = rng(12);
  c.fillStyle = 'rgba(255,244,226,0.45)'; for (let i = 0; i < 9; i++) { const x = r() * w, y = h * (0.15 + r() * 0.35); for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(x + k * 26, y + r() * 8, 34, 10 + r() * 8, 0, 0, 7); c.fill(); } }
  c.fillStyle = '#7f9a72'; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 16) c.lineTo(x, h * (0.83 + 0.035 * Math.sin(x * 0.009) + 0.02 * Math.sin(x * 0.031))); c.lineTo(w, h); c.fill();
  for (let i = 0; i < 26; i++) { const x = r() * w, bw = 26 + r() * 60, bh = 14 + r() * 34; c.fillStyle = ['#c9a98a', '#b98d78', '#a9b0a8', '#d2bf9e'][i % 4]; c.fillRect(x, h * 0.92 - bh, bw, bh + h * 0.1); c.fillStyle = '#8a5a48'; c.beginPath(); c.moveTo(x - 4, h * 0.92 - bh); c.lineTo(x + bw / 2, h * 0.92 - bh - 14); c.lineTo(x + bw + 4, h * 0.92 - bh); c.fill(); }
}
export function drawAsphalt(c, w, h) { c.fillStyle = '#6f6d69'; c.fillRect(0, 0, w, h); const r = rng(4); for (let i = 0; i < 2600; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.09)'; c.fillRect(r() * w, r() * h, 2, 2); } }

