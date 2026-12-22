// Guest Star's painted surfaces, all drawn on canvas: painted star tiles, stamped plaster, the frieze of
// threads, cedar, the night sky, the panel's tiles, the board of the old game, the scribe's rosettes, the
// birthday wall and the signs. Matte colors, nothing brighter than cream.
import * as D from './data.js';

export const COBALT = '#1d439c', NIGHT = '#101c44', TURQ = '#1f9f9e', CREAM = '#efe4cb', SAFF = '#e3a02c', CRIMSON = '#a83c52', CEDAR = '#6d3f22', BRASS = '#c9973d', LEAF = '#5f9a4a', PLASTER = '#d9c8a4', CLAY = '#b9673f';
const HEAD = '"Grandstander", sans-serif', BODY = '"Figtree", sans-serif';
export const rnd = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

// a plain five-pointed star, like a child draws. turn: 0 has a point straight up
export function starPath(c, x, y, r, turn = 0, inner = 0.55) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2 + turn, q = i % 2 ? r * inner : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); }
export function star(c, x, y, r, fill, line = 0, stroke = CREAM) { starPath(c, x, y, r); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = stroke; c.lineWidth = line; c.lineJoin = 'round'; c.stroke(); } }
export function fitText(c, text, x, y, max, font, color, weight = 600) { let s = Number(/(\d+)px/.exec(font)?.[1] ?? 40); const f = font.replace(/^\d+px /, ''); do { c.font = `${weight} ${s}px ${f}`; s -= 1; } while (c.measureText(text).width > max && s > 8); c.fillStyle = color; c.fillText(text, x, y); }
export function wrapText(c, text, x, y, max, lh) { let n = 0; for (const par of String(text).split('\n')) { let row = ''; for (const w of par.split(' ')) { const next = row ? `${row} ${w}` : w; if (c.measureText(next).width > max && row) { c.fillText(row, x, y + n++ * lh); row = w; } else row = next; } c.fillText(row, x, y + n++ * lh); } return n; }

// Hand-painted square tiles, two kinds in turn: a star, and a daisy. a, b: the two colors
export function drawTiles(c, w, h, { a = COBALT, b = '#14777c', gem = SAFF } = {}) {
  const n = 4, s = w / n; c.fillStyle = '#8f8468'; c.fillRect(0, 0, w, h);
  for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) {
    const X = (x + 0.5) * s, Y = (y + 0.5) * s, odd = (x + y) % 2; c.fillStyle = odd ? CREAM : (x % 2 ? a : b); c.beginPath(); c.roundRect(x * s + 3, y * s + 3, s - 6, s - 6, s * 0.08); c.fill();
    if (odd) { for (let k = 0; k < 5; k++) { const q = (k * Math.PI * 2) / 5 - Math.PI / 2; c.beginPath(); c.ellipse(X + Math.cos(q) * s * 0.19, Y + Math.sin(q) * s * 0.19, s * 0.13, s * 0.09, q, 0, 7); c.fillStyle = y % 2 ? a : b; c.fill(); } c.beginPath(); c.arc(X, Y, s * 0.08, 0, 7); c.fillStyle = gem; c.fill(); }
    else { star(c, X, Y + s * 0.02, s * 0.33, gem, s * 0.03); for (const [p, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { c.beginPath(); c.arc(X + p * s * 0.37, Y + q * s * 0.37, s * 0.035, 0, 7); c.fillStyle = CREAM; c.fill(); } }
  }
}
// Quiet floor tiles: small, so what's laid into the floor stands out
export function drawFloor(c, w, h, { a = '#8d7a5c', b = '#9c8968', line = '#76654a' } = {}) { const n = 4, s = w / n; for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) { c.fillStyle = (x + y) % 2 ? a : b; c.fillRect(x * s, y * s, s, s); } c.strokeStyle = line; c.lineWidth = 2; for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(i * s, 0); c.lineTo(i * s, h); c.moveTo(0, i * s); c.lineTo(w, i * s); c.stroke(); } for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) if ((x + y) % 2) star(c, (x + 0.5) * s, (y + 0.5) * s, s * 0.2, null, 2, line); }
export function drawPlaster(c, w, h) { c.fillStyle = PLASTER; c.fillRect(0, 0, w, h); const s = w / 2; for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) { const X = (x + 0.5) * s, Y = (y + 0.5) * s; if ((x + y) % 2) { c.fillStyle = '#cbb78f'; c.beginPath(); c.arc(X, Y, s * 0.045, 0, 7); c.fill(); } else star(c, X, Y, s * 0.13, '#cdb98f'); } }
export function drawCedar(c, w, h, base = CEDAR) { const r = rnd(7); c.fillStyle = base; c.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { c.strokeStyle = `rgba(${r() < 0.5 ? '40,20,8' : '170,110,66'},${0.05 + r() * 0.12})`; c.lineWidth = 1 + r() * 3; const y = r() * h; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + r() * 8 - 4, w * 0.7, y + r() * 8 - 4, w, y); c.stroke(); } }
export function drawDoor(c, w, h) { // cottage planks, three rails and a brass star
  drawCedar(c, w, h, '#7a4a2a'); c.fillStyle = '#4d2c17'; for (let i = 1; i < 6; i++) c.fillRect((i * w) / 6 - 2, 0, 4, h); for (const y of [0.14, 0.86]) { c.fillStyle = '#5d3720'; c.fillRect(0, h * y - h * 0.035, w, h * 0.07); for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(((i + 0.5) * w) / 6, h * y, 7, 0, 7); c.fillStyle = BRASS; c.fill(); } }
  c.beginPath(); c.arc(w / 2, h * 0.42, w * 0.25, 0, 7); c.fillStyle = COBALT; c.fill(); c.strokeStyle = BRASS; c.lineWidth = 10; c.stroke(); star(c, w / 2, h * 0.42, w * 0.18, SAFF, 5); c.strokeStyle = '#3e2212'; c.lineWidth = 12; c.strokeRect(6, 6, w - 12, h - 12);
}
export function drawCeiling(c, w, h) { drawCedar(c, w, h, '#5a341d'); const s = w / 2; for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) { c.fillStyle = '#3f2413'; c.fillRect(x * s, y * s, s, 8); c.fillRect(x * s, y * s, 8, s); c.fillStyle = '#1a357a'; c.fillRect(x * s + 26, y * s + 26, s - 44, s - 44); star(c, (x + 0.5) * s + 4, (y + 0.5) * s + 4, s * 0.3, BRASS); for (const [p, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { c.beginPath(); c.arc((x + 0.5) * s + 4 + p * s * 0.29, (y + 0.5) * s + 4 + q * s * 0.29, s * 0.025, 0, 7); c.fillStyle = CREAM; c.fill(); } } }

// ---------- The frieze ----------
export function drawFriezePlain(c, w, h) { c.fillStyle = '#1b3f93'; c.fillRect(0, 0, w, h); c.fillStyle = BRASS; c.fillRect(0, 0, w, h * 0.05); c.fillRect(0, h * 0.95, w, h * 0.05); const s = w / 4; for (let i = 0; i < 4; i++) { star(c, (i + 0.5) * s, h / 2, h * 0.3, TURQ, 5); star(c, (i + 0.5) * s, h / 2, h * 0.16, SAFF); star(c, i * s, h / 2, h * 0.1, CREAM); star(c, (i + 1) * s, h / 2, h * 0.1, CREAM); } }
const rowY = (h, i) => h * (0.13 + i * 0.148);
// Six threads crossing. signs: paint what each one starts from at the left end. fan: run on to the six hooks
export function drawThreads(c, w, h, { cross, signs = false }) {
  c.fillStyle = '#1b3f93'; c.fillRect(0, 0, w, h); c.fillStyle = BRASS; c.fillRect(0, 0, w, h * 0.035); c.fillRect(0, h * 0.965, w, h * 0.035);
  const x0 = signs ? h * 0.95 : 0, step = (w - x0) / (cross.length + 1), half = Math.min(step * 0.42, h * 0.32);
  const at = (k) => x0 + (k + 1) * step;
  // which thread is in which place, wall by wall, only matters where they cross: draw run by run
  const line = (pts, wide, col) => { c.strokeStyle = col; c.lineWidth = wide; c.lineJoin = 'round'; c.lineCap = 'butt'; c.beginPath(); pts(); c.stroke(); };
  const T = h * 0.05;
  const run = (y, a, b) => { line(() => { c.moveTo(a, y); c.lineTo(b, y); }, T * 1.5, NIGHT); line(() => { c.moveTo(a, y); c.lineTo(b, y); }, T, CREAM); };
  const swap = (x, ya, yb) => { const p = () => { c.moveTo(x - half - 1, ya); c.bezierCurveTo(x - half * 0.2, ya, x + half * 0.2, yb, x + half + 1, yb); }; line(p, T * 2.2, '#1b3f93'); line(p, T * 1.5, NIGHT); line(p, T, CREAM); };
  for (let i = 0; i < 6; i++) { let from = x0; cross.forEach((q, k) => { if (q === i || q + 1 === i) { run(rowY(h, i), from, at(k) - half); from = at(k) + half; } }); run(rowY(h, i), from, w); }
  cross.forEach((q, k) => { const a = rowY(h, q), b = rowY(h, q + 1); if (k % 2) { swap(at(k), a, b); swap(at(k), b, a); } else { swap(at(k), b, a); swap(at(k), a, b); } });
  // the signs stand in two columns, so they can be big enough to read from the floor
  if (signs) { D.SIGNS.forEach((q, i) => line(() => { c.moveTo(h * (i % 2 ? 0.7 : 0.32), rowY(h, i)); c.lineTo(x0 + 2, rowY(h, i)); }, T, CREAM)); D.SIGNS.forEach(([s], i) => { const x = h * (i % 2 ? 0.7 : 0.32), y = rowY(h, i); c.beginPath(); c.arc(x, y, h * 0.108, 0, 7); c.fillStyle = NIGHT; c.fill(); drawSign(c, s, x, y, h * 0.088, SAFF); }); }
}
// In the garden the threads leave the frieze one after another, the lowest first, each down to its hook.
// The picture covers u meters from the left end, y meters down to the hooks.
export function drawFan(c, w, h, { hooksAt, friezeH }) { // hooksAt: 0..1 along; friezeH: the frieze's share of the height
  const fh = h * friezeH, T = fh * 0.05;
  c.clearRect(0, 0, w, h); c.fillStyle = '#1b3f93'; c.fillRect(0, 0, w, fh); c.fillStyle = BRASS; c.fillRect(0, 0, w, fh * 0.035); c.fillRect(0, fh * 0.965, w, fh * 0.035);
  for (let i = 5; i >= 0; i--) { const x = hooksAt[5 - i] * w, y = rowY(fh, i); for (const [wide, col] of [[T * 1.5, NIGHT], [T, CREAM]]) { c.strokeStyle = col; c.lineWidth = wide; c.beginPath(); c.moveTo(0, y); c.lineTo(x - fh * 0.08, y); c.quadraticCurveTo(x, y, x, y + fh * 0.08); c.lineTo(x, h); c.stroke(); } }
}
export function drawSign(c, id, x, y, r, color) {
  c.save(); c.translate(x, y); c.scale(r, r); c.fillStyle = color; c.strokeStyle = color; c.lineWidth = 0.22; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
  if (id === 'sun') { c.arc(0, 0, 0.48, 0, 7); c.fill(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; c.beginPath(); c.moveTo(Math.cos(a) * 0.68, Math.sin(a) * 0.68); c.lineTo(Math.cos(a) * 0.98, Math.sin(a) * 0.98); c.stroke(); } }
  if (id === 'boat') { c.moveTo(-0.95, 0.3); c.lineTo(0.95, 0.3); c.quadraticCurveTo(0.7, 0.9, 0.4, 0.9); c.lineTo(-0.4, 0.9); c.quadraticCurveTo(-0.7, 0.9, -0.95, 0.3); c.fill(); c.beginPath(); c.moveTo(-0.06, -0.95); c.lineTo(-0.06, 0.1); c.lineTo(-0.75, 0.1); c.closePath(); c.fill(); c.beginPath(); c.moveTo(0.14, -0.7); c.lineTo(0.7, 0.1); c.lineTo(0.14, 0.1); c.closePath(); c.fill(); }
  if (id === 'fish') { c.moveTo(-0.95, 0); c.quadraticCurveTo(-0.2, -0.75, 0.45, 0); c.quadraticCurveTo(-0.2, 0.75, -0.95, 0); c.fill(); c.beginPath(); c.moveTo(0.35, 0); c.lineTo(0.95, -0.5); c.lineTo(0.95, 0.5); c.closePath(); c.fill(); }
  if (id === 'tulip') { c.moveTo(-0.5, -0.85); c.lineTo(-0.22, -0.45); c.lineTo(0, -0.95); c.lineTo(0.22, -0.45); c.lineTo(0.5, -0.85); c.quadraticCurveTo(0.62, 0.05, 0, 0.12); c.quadraticCurveTo(-0.62, 0.05, -0.5, -0.85); c.fill(); c.beginPath(); c.moveTo(0, 0.1); c.lineTo(0, 0.95); c.moveTo(0, 0.85); c.quadraticCurveTo(0.45, 0.75, 0.55, 0.3); c.stroke(); }
  if (id === 'bird') { c.moveTo(-0.95, -0.35); c.lineTo(-0.5, -0.55); c.quadraticCurveTo(-0.2, -0.8, 0, -0.4); c.quadraticCurveTo(0.5, -0.2, 0.98, 0.35); c.quadraticCurveTo(0.2, 0.75, -0.25, 0.35); c.quadraticCurveTo(-0.6, 0, -0.55, -0.25); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-0.05, 0.45); c.lineTo(-0.15, 0.95); c.stroke(); }
  if (id === 'key') { c.arc(-0.55, 0, 0.33, 0, 7); c.stroke(); c.beginPath(); c.moveTo(-0.2, 0); c.lineTo(0.92, 0); c.moveTo(0.55, 0); c.lineTo(0.55, 0.42); c.moveTo(0.88, 0); c.lineTo(0.88, 0.5); c.stroke(); }
  c.restore();
}
export function drawLampTag(c, w, h, id) { c.fillStyle = NIGHT; c.fillRect(0, 0, w, h); c.strokeStyle = SAFF; c.lineWidth = w * 0.05; c.strokeRect(w * 0.04, h * 0.04, w * 0.92, h * 0.92); drawSign(c, id, w / 2, h / 2, w * 0.33, '#ffd58a'); }

// ---------- The star floor ----------
export function drawStarFloor(c, w, h, { lit = [], show = [], glow = false, off = false } = {}) {
  const s = w / 7; c.fillStyle = '#13275f'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 49; i++) {
    const x = (i % 7) * s, y = Math.floor(i / 7) * s, on = lit.includes(i) && !off, hint = show.includes(i);
    c.fillStyle = (i % 2) ? '#182f70' : '#1c367e'; c.fillRect(x + 2, y + 2, s - 4, s - 4);
    if (on) { star(c, x + s / 2, y + s / 2, s * 0.43, glow ? '#ffd98c' : SAFF, 5, CREAM); star(c, x + s / 2, y + s / 2, s * 0.26, CREAM); star(c, x + s / 2, y + s / 2, s * 0.13, glow ? SAFF : CRIMSON); }
    else { star(c, x + s / 2, y + s / 2, s * 0.43, hint ? '#2f6f86' : '#10204f', 3, hint ? '#7fd6cf' : '#34509a'); star(c, x + s / 2, y + s / 2, s * 0.2, null, 2, '#2b4488'); }
  }
  c.strokeStyle = BRASS; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8);
}
export function drawSaying(c, w, h, { title = '', text = '' } = {}) {
  c.fillStyle = NIGHT; c.fillRect(0, 0, w, h); c.strokeStyle = SAFF; c.lineWidth = 10; c.strokeRect(12, 12, w - 24, h - 24); c.textAlign = 'center'; c.textBaseline = 'middle';
  fitText(c, title, w / 2, h * 0.22, w - 190, `74px ${HEAD}`, '#ffd58a', 700); for (const x of [58, w - 58]) star(c, x, h * 0.21, 26, SAFF);
  const words = text.split(' '), rows = ['', '']; c.font = `600 72px ${BODY}`; const half = c.measureText(text).width * 0.52; for (const q of words) { const k = c.measureText(`${rows[0]} ${q}`).width <= half && !rows[1] ? 0 : 1; rows[k] = `${rows[k]} ${q}`.trim(); }
  rows.forEach((t, i) => fitText(c, t, w / 2, h * (0.52 + i * 0.24), w - 110, `72px ${BODY}`, CREAM, 600));
}
export function drawPlaque(c, w, h, text, lit = false) { c.fillStyle = lit ? '#1f5a4e' : NIGHT; c.fillRect(0, 0, w, h); c.strokeStyle = lit ? '#ffd98c' : BRASS; c.lineWidth = 8; c.strokeRect(8, 8, w - 16, h - 16); star(c, 50, h / 2, 22, lit ? '#ffd98c' : BRASS); star(c, w - 50, h / 2, 22, lit ? '#ffd98c' : BRASS); c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, text, w / 2, h / 2 + 3, w - 170, `58px ${HEAD}`, lit ? '#ffe9bd' : CREAM, 600); }

// ---------- The turning floors ----------
export function drawDisc(c, w, h, { a = '#2a4f9f', b = '#1f3c80', gem = SAFF }) { const m = w / 2; c.clearRect(0, 0, w, h); c.beginPath(); c.arc(m, m, m - 2, 0, 7); c.fillStyle = b; c.fill(); c.strokeStyle = BRASS; c.lineWidth = 14; c.beginPath(); c.arc(m, m, m - 9, 0, 7); c.stroke(); c.lineWidth = 5; c.beginPath(); c.arc(m, m, m * 0.84, 0, 7); c.stroke(); for (let i = 0; i < 15; i++) { const q = (i * Math.PI) / 7.5 - Math.PI / 2; star(c, m + Math.cos(q) * m * 0.91, m + Math.sin(q) * m * 0.91, m * 0.045, gem); } star(c, m, m, m * 0.8, a, 6, '#c9b98f'); star(c, m, m, m * 0.56, b, 4, '#c9b98f'); for (let i = 0; i < 5; i++) { const q = ((i + 0.5) * Math.PI) / 2.5 - Math.PI / 2; star(c, m + Math.cos(q) * m * 0.63, m + Math.sin(q) * m * 0.63, m * 0.09, gem, 3); } star(c, m, m, m * 0.34, a, 4, '#c9b98f'); }

// ---------- The broken panel ----------
// Half a shape, cut by the edge y = 0 and reaching up to y = -1 (inside the tile)
function half(c, k, s) {
  c.save(); c.scale(s, s); c.beginPath(); c.rect(-1.1, -1.2, 2.2, 1.2); c.clip(); c.fillStyle = D.MOTIFS[k].hex; c.strokeStyle = k === 3 ? NIGHT : CREAM; c.lineWidth = 0.1;
  if (k === 0) { c.beginPath(); for (let i = 0; i < 24; i++) { const a = (i * Math.PI) / 12, q = i % 2 ? 0.55 : 0.9; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill(); c.stroke(); }
  if (k === 1) { for (const x of [-0.42, 0.42]) { c.beginPath(); c.moveTo(x, -0.95); c.quadraticCurveTo(x + 0.46, -0.25, x, 0.4); c.quadraticCurveTo(x - 0.46, -0.25, x, -0.95); c.fill(); c.stroke(); } }
  if (k === 2) { c.fillRect(-0.62, -0.62, 1.24, 1.24); c.strokeRect(-0.62, -0.62, 1.24, 1.24); c.fillStyle = CREAM; c.fillRect(-0.24, -0.24, 0.48, 0.48); }
  if (k === 3) { c.beginPath(); c.arc(0, 0, 0.82, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.arc(0, 0, 0.42, 0, 7); c.fillStyle = NIGHT; c.fill(); }
  if (k === 4) { for (const a of [-0.75, 0, 0.75]) { c.save(); c.rotate(a); c.beginPath(); c.moveTo(0, 0.1); c.quadraticCurveTo(0.34, -0.5, 0, -0.98); c.quadraticCurveTo(-0.34, -0.5, 0, 0.1); c.fill(); c.stroke(); c.restore(); } }
  c.restore();
}
export function drawPanelTile(c, w, h, t) {
  c.fillStyle = '#23479a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#0f1c49'; c.lineWidth = w * 0.02; c.strokeRect(0, 0, w, h);
  star(c, w / 2, h / 2, w * 0.17, NIGHT, w * 0.012); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = CREAM; c.font = `700 ${w * 0.15}px ${HEAD}`; c.fillText(String(t + 1), w / 2, h / 2 + w * 0.012);
  for (let s = 0; s < 4; s++) { c.save(); c.translate(w / 2, h / 2); c.rotate((s * Math.PI) / 2); c.translate(0, -h / 2); c.scale(1, -1); half(c, D.TILES[t][s], w * 0.24); c.restore(); }
}
export function drawPanelFrame(c, w, h) { // three tiles wide plus a border of 0.36 of a tile all round
  const b = 0.36, u = w / (3 + 2 * b); c.fillStyle = '#5a3a1f'; c.fillRect(0, 0, w, h); c.fillStyle = BRASS; c.fillRect(u * 0.05, u * 0.05, w - u * 0.1, h - u * 0.1); c.fillStyle = '#2b2350'; c.fillRect(u * 0.09, u * 0.09, w - u * 0.18, h - u * 0.18); c.fillStyle = '#c4b189'; c.fillRect(b * u, b * u, 3 * u, 3 * u);
  c.strokeStyle = '#a08c62'; c.lineWidth = 3; for (let i = 0; i <= 3; i++) { c.beginPath(); c.moveTo((b + i) * u, b * u); c.lineTo((b + i) * u, (b + 3) * u); c.moveTo(b * u, (b + i) * u); c.lineTo((b + 3) * u, (b + i) * u); c.stroke(); }
  const put = (k, x, y, a) => { c.save(); c.translate(x, y); c.rotate(a); half(c, k, u * 0.24); c.restore(); };
  for (let i = 0; i < 3; i++) { put(D.FRAME.n[i], (b + i + 0.5) * u, b * u, 0); put(D.FRAME.e[i], (b + 3) * u, (b + i + 0.5) * u, Math.PI / 2); put(D.FRAME.s[i], (b + i + 0.5) * u, (b + 3) * u, Math.PI); put(D.FRAME.w[i], b * u, (b + i + 0.5) * u, -Math.PI / 2); }
}

// ---------- The board ----------
export function drawBoard(c, w, h) { const b = w * 0.045, s = (w - 2 * b) / 5; drawCedar(c, w, h, '#4b2b17'); for (let i = 0; i < 25; i++) { const x = b + (i % 5) * s, y = b + Math.floor(i / 5) * s, cush = D.CUSHIONS.includes(i); c.fillStyle = (i % 2) ? '#b89a68' : '#a88a5a'; c.fillRect(x + 2, y + 2, s - 4, s - 4); if (cush) { c.fillStyle = CRIMSON; c.beginPath(); c.roundRect(x + s * 0.08, y + s * 0.08, s * 0.84, s * 0.84, s * 0.2); c.fill(); c.strokeStyle = SAFF; c.lineWidth = 5; c.stroke(); star(c, x + s / 2, y + s / 2, s * 0.24, null, 4, SAFF); } } }

// ---------- The scribe's star ----------
const node = (k) => D.NODES[k];
export function rosettePaths(c, cx, cy, R, strokes, turnOnly = null) {
  for (let q = 0; q < 10; q++) { if (turnOnly !== null && q !== turnOnly) continue; const base = Math.floor((q + 1) / 2) * 72 + 90, flip = q % 2 ? -1 : 1; for (const s of strokes) { const pt = (k) => { const [r, d] = node(k), a = ((base + flip * d) * Math.PI) / 180; return [cx + Math.cos(a) * r * R, cy - Math.sin(a) * r * R]; }; const [a, b] = D.STROKES[s].map(pt); c.moveTo(...a); c.lineTo(...b); } }
}
export function drawRosette(c, w, h, { strokes = [], part = 1, slate = false } = {}) { // part: how much of it is drawn
  const m = w / 2; c.fillStyle = slate ? '#22304f' : COBALT; c.fillRect(0, 0, w, h); if (!slate) { c.fillStyle = CREAM; c.fillRect(0, 0, w, h); c.beginPath(); c.arc(m, m, m * 0.99, 0, 7); c.fillStyle = COBALT; c.fill(); c.strokeStyle = BRASS; c.lineWidth = w * 0.02; c.stroke(); c.beginPath(); c.arc(m, m, m * 0.9, 0, 7); c.strokeStyle = TURQ; c.lineWidth = w * 0.01; c.stroke(); }
  c.strokeStyle = slate ? '#ffe2a8' : CREAM; c.lineWidth = w * 0.013; c.lineCap = 'round';
  const n = Math.max(0, Math.min(10, part * 10)); for (let q = 0; q < Math.floor(n); q++) { c.beginPath(); rosettePaths(c, m, m, m * 0.8, strokes, q); c.stroke(); }
  if (slate) { c.strokeStyle = BRASS; c.lineWidth = w * 0.02; c.strokeRect(w * 0.01, h * 0.01, w * 0.98, h * 0.98); }
}
export function drawSlice(c, w, h, pegs) { // the scribe's slice, large, with the strokes numbered
  c.fillStyle = '#22304f'; c.fillRect(0, 0, w, h); const R = Math.min(w * 0.9, h * 1.24), ox = w * 0.05, oy = h * 0.94; const pt = (k) => { const [r, d] = node(k), a = (d * Math.PI) / 180; return [ox + Math.cos(a) * r * R, oy - Math.sin(a) * r * R]; };
  c.strokeStyle = BRASS; c.lineWidth = 4; c.setLineDash([12, 9]); c.beginPath(); c.moveTo(...pt('O')); c.lineTo(...pt('C')); c.moveTo(...pt('O')); c.lineTo(...pt('F')); c.stroke(); c.setLineDash([]);
  D.STROKES.forEach(([a, b], i) => { const on = pegs.includes(i), A = pt(a), B = pt(b); c.strokeStyle = on ? '#ffd98c' : 'rgba(239,228,203,0.32)'; c.lineWidth = on ? 9 : 4; c.beginPath(); c.moveTo(...A); c.lineTo(...B); c.stroke(); });
  for (const k of Object.keys(D.NODES)) { c.beginPath(); c.arc(...pt(k), 8, 0, 7); c.fillStyle = CREAM; c.fill(); }
  c.textAlign = 'center'; c.textBaseline = 'middle'; D.STROKES.forEach(([a, b], i) => { const on = pegs.includes(i), A = pt(a), B = pt(b), x = A[0] * 0.5 + B[0] * 0.5, y = A[1] * 0.5 + B[1] * 0.5; c.beginPath(); c.arc(x, y, 19, 0, 7); c.fillStyle = on ? SAFF : '#3a4a70'; c.fill(); c.fillStyle = on ? NIGHT : CREAM; c.font = `700 21px ${BODY}`; c.fillText(String(i + 1), x, y + 1); });
}

// ---------- The sight ----------
export function drawSight(c, w, h, set) {
  const m = w / 2, R = w * 0.4; c.fillStyle = '#0b0f1f'; c.fillRect(0, 0, w, h); c.save(); c.beginPath(); c.arc(m, m, w * 0.485, 0, 7); c.clip(); c.fillStyle = '#1b3f93'; c.fillRect(0, 0, w, h);
  const P = ([x, y]) => [m + x * R, m - y * R], got = D.starsCovered(set);
  D.RAM.forEach((p, i) => star(c, ...P(p), w * 0.042, got[i] ? '#ffe9bd' : CREAM, 3, NIGHT));
  const all = D.beadsAt(set), n = 60;
  D.RINGS.forEach((ring, i) => { const pts = Array.from({ length: n + 1 }, (_, k) => pointOn(set, i, (k * 360) / n)); c.strokeStyle = ring.hex; c.lineWidth = w * 0.011; c.beginPath(); pts.forEach((p, k) => (k ? c.lineTo(...P(p)) : c.moveTo(...P(p)))); c.stroke(); });
  D.RINGS.forEach((ring, i) => all[i].forEach((p) => { c.beginPath(); c.arc(...P(p), w * 0.026, 0, 7); c.fillStyle = ring.hex; c.fill(); c.strokeStyle = NIGHT; c.lineWidth = 3; c.stroke(); }));
  c.restore(); c.strokeStyle = BRASS; c.lineWidth = w * 0.022; c.beginPath(); c.arc(m, m, w * 0.485, 0, 7); c.stroke();
}
export function pointOn(set, ring, deg) { const a = (deg * Math.PI) / 180, [A, B, C] = set.map((k) => (k * 2 * Math.PI) / D.RING_STEPS); let p = [Math.cos(a) * D.RINGS[ring].r, Math.sin(a) * D.RINGS[ring].r, 0]; if (ring === 2) p = [p[0] * Math.cos(C) - p[1] * Math.sin(C), p[0] * Math.sin(C) + p[1] * Math.cos(C), 0]; if (ring >= 1) p = [p[0], p[1] * Math.cos(B) - p[2] * Math.sin(B), p[1] * Math.sin(B) + p[2] * Math.cos(B)]; return [p[0] * Math.cos(A) + p[2] * Math.sin(A), p[1], -p[0] * Math.sin(A) + p[2] * Math.cos(A)]; }
export function drawRamWall(c, w, h) { c.fillStyle = '#1b3f93'; c.fillRect(0, 0, w, h); c.strokeStyle = BRASS; c.lineWidth = w * 0.015; c.strokeRect(w * 0.01, h * 0.01, w * 0.98, h * 0.98); for (const [x, y] of D.RAM) star(c, w / 2 + x * w * 0.4, h / 2 - y * w * 0.4, w * 0.036, CREAM, 3, NIGHT); }
export function drawCrank(c, w, h, { i = 0, n = 0 } = {}) { const m = w / 2; c.fillStyle = NIGHT; c.fillRect(0, 0, w, h); c.strokeStyle = D.RINGS[i].hex; c.lineWidth = w * 0.05; c.beginPath(); c.arc(m, m, m * 0.88, 0, 7); c.stroke(); for (let k = 0; k < 24; k++) { const a = (k * Math.PI) / 12 - Math.PI / 2, on = k === n; c.strokeStyle = CREAM; c.lineWidth = k % 6 ? 3 : 7; c.beginPath(); c.moveTo(m + Math.cos(a) * m * 0.8, m + Math.sin(a) * m * 0.8); c.lineTo(m + Math.cos(a) * m * 0.7, m + Math.sin(a) * m * 0.7); c.stroke(); if (on) { c.fillStyle = D.RINGS[i].hex; c.beginPath(); c.arc(m + Math.cos(a) * m * 0.6, m + Math.sin(a) * m * 0.6, m * 0.09, 0, 7); c.fill(); } } c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, String(n), m, m + 4, m, `${Math.round(w * 0.3)}px ${HEAD}`, CREAM, 700); }

// ---------- The years ----------
export function drawBirthdays(c, w, h) { c.fillStyle = '#c4b189'; c.fillRect(0, 0, w, h); const s = w / 10.6, r = rnd(5), cols = [COBALT, TURQ, CRIMSON, SAFF, LEAF, '#3f73c9']; for (let i = 0; i < D.BIRTHDAYS; i++) { const x = (0.8 + (i % 10)) * s, y = (0.8 + Math.floor(i / 10)) * s; c.fillStyle = '#efe4cb'; c.fillRect(x - s * 0.43, y - s * 0.43, s * 0.86, s * 0.86); star(c, x, y, s * 0.36, cols[Math.floor(r() * 6)]); star(c, x, y, s * 0.15, CREAM); } c.strokeStyle = CEDAR; c.lineWidth = s * 0.14; c.strokeRect(s * 0.07, s * 0.07, w - s * 0.14, h - s * 0.14); }
export function drawAnimals(c, w, h) {
  c.fillStyle = CREAM; c.fillRect(0, 0, w, h); c.strokeStyle = CRIMSON; c.lineWidth = 8; c.strokeRect(12, 12, w - 24, h - 24); const m = w / 2, y = h * 0.42, R = w * 0.35; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, 'How the years are named', m, h * 0.06, w - 80, `46px ${HEAD}`, NIGHT, 700);
  D.ANIMALS.forEach((n, i) => { const a = (i * Math.PI) / 6 - Math.PI / 2, x = m + Math.cos(a) * R, q = y + Math.sin(a) * R; c.beginPath(); c.arc(x, q, w * 0.082, 0, 7); c.fillStyle = i ? COBALT : CRIMSON; c.fill(); fitText(c, n, x, q + 2, w * 0.145, `30px ${BODY}`, CREAM, 600); const b = a + Math.PI / 12; c.fillStyle = '#8a7650'; c.beginPath(); c.arc(m + Math.cos(b) * R, y + Math.sin(b) * R, 5, 0, 7); c.fill(); });
  c.fillStyle = NIGHT; c.font = `600 32px ${BODY}`; c.fillText('twelve animals,', m, y - 22); c.fillText('one year each', m, y + 20);
  const s = (w - 100) / 10; D.YEAR_COLORS.forEach(([n, hex], i) => { for (const k of [0, 1]) { c.fillStyle = hex; c.fillRect(50 + (i * 2 + k) * s + 3, h * 0.835, s - 6, h * 0.05); c.strokeStyle = NIGHT; c.lineWidth = 2; c.strokeRect(50 + (i * 2 + k) * s + 3, h * 0.835, s - 6, h * 0.05); } fitText(c, n, 50 + (i * 2 + 1) * s, h * 0.915, s * 1.9, `28px ${BODY}`, NIGHT, 600); }); c.fillStyle = NIGHT; c.font = `600 28px ${BODY}`; c.fillText('five colors, two years each', m, h * 0.8);
  fitText(c, 'Tonight: the Red Mouse, first of the red years', m, h * 0.96, w - 80, `30px ${BODY}`, CRIMSON, 700);
}
export function drawYearDial(c, w, h, v) { const [n, hex] = v ? D.YEAR_COLORS[v.color] : ['', '#5a4a33']; c.fillStyle = CEDAR; c.fillRect(0, 0, w, h); c.beginPath(); c.arc(w / 2, h * 0.42, w * 0.36, 0, 7); c.fillStyle = hex; c.fill(); c.strokeStyle = BRASS; c.lineWidth = w * 0.035; c.stroke(); c.textAlign = 'center'; c.textBaseline = 'middle'; const dark = v && (v.color === 4 || v.color === 0 || v.color === 1); fitText(c, v ? D.ANIMALS[v.animal] : '?', w / 2, h * 0.43, w * 0.6, `46px ${HEAD}`, !v || dark ? CREAM : NIGHT, 700); fitText(c, v ? `${n} ${D.ANIMALS[v.animal]}` : 'not set', w / 2, h * 0.88, w * 0.9, `34px ${BODY}`, CREAM, 600); }
export function drawPage(c, w, h, { title, text }) { c.fillStyle = CREAM; c.fillRect(0, 0, w, h); c.strokeStyle = COBALT; c.lineWidth = 8; c.strokeRect(12, 12, w - 24, h - 24); c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, title, w / 2, h * 0.13, w - 70, `44px ${HEAD}`, CRIMSON, 700); let s = 34; c.fillStyle = NIGHT; const count = () => { let n = 0; for (const par of text.split('\n')) { let row = ''; for (const q of par.split(' ')) { const next = row ? `${row} ${q}` : q; if (c.measureText(next).width > w - 90 && row) { n++; row = q; } else row = next; } n++; } return n; }; do { c.font = `500 ${s}px ${BODY}`; s--; } while (count() * (s + 1) * 1.3 > h * 0.7 && s > 12); wrapText(c, text, w / 2, h * 0.27, w - 90, (s + 1) * 1.3); }
export function drawScrawl(c, w, h) { c.fillStyle = CREAM; c.fillRect(0, 0, w, h); c.strokeStyle = CLAY; c.lineWidth = 14; c.strokeRect(12, 12, w - 24, h - 24); star(c, w * 0.62, h * 0.4, w * 0.2, '#3f73c9'); c.strokeStyle = '#3f73c9'; c.lineCap = 'round'; c.lineWidth = 9; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(w * 0.42, h * 0.42 + i * 12); c.quadraticCurveTo(w * 0.26, h * 0.4 + i * 20, w * 0.13, h * 0.44 + i * 26); c.stroke(); } c.fillStyle = CREAM; for (const q of [-1, 1]) { c.beginPath(); c.arc(w * 0.62 + q * w * 0.045, h * 0.39, w * 0.014, 0, 7); c.fill(); } c.strokeStyle = CREAM; c.lineWidth = 5; c.beginPath(); c.arc(w * 0.62, h * 0.42, w * 0.045, 0.3, 2.84); c.stroke(); c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, 'Linus, age 8', w / 2, h * 0.79, w - 90, `56px ${HEAD}`, '#3f73c9', 700); }
export function drawHanging(c, w, h) { const cols = ['#7d2f43', '#28549f', '#5f9a4a', '#a8701c']; for (let y = 0; y < 6; y++) for (let q = 0; q < 4; q++) { c.fillStyle = cols[(q + y * 3) % 4]; c.fillRect((q * w) / 4, (y * h) / 6, w / 4, h / 6); } c.setLineDash([9, 7]); c.strokeStyle = CREAM; c.lineWidth = 2; for (let y = 1; y < 6; y++) { c.beginPath(); c.moveTo(0, (y * h) / 6); c.lineTo(w, (y * h) / 6); c.stroke(); } for (let q = 1; q < 4; q++) { c.beginPath(); c.moveTo((q * w) / 4, 0); c.lineTo((q * w) / 4, h); c.stroke(); } c.setLineDash([]); c.fillStyle = '#18306f'; c.fillRect(w * 0.06, h * 0.16, w * 0.88, h * 0.72); star(c, w * 0.5, h * 0.36, w * 0.13, '#ffe9bd', 4, SAFF); c.strokeStyle = '#ffe9bd'; c.lineCap = 'round'; for (let i = -3; i <= 3; i++) { c.lineWidth = 7; c.beginPath(); c.moveTo(w * 0.42, h * 0.36 + i * 7); c.quadraticCurveTo(w * 0.24, h * 0.33 + i * 17, w * 0.1, h * 0.27 + i * 24); c.stroke(); } const kid = (x, s, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x - s * 0.5, h * 0.84 - s * 2.1, s, s * 2.1, s * 0.5); c.fill(); }; kid(w * 0.44, w * 0.11, CREAM); kid(w * 0.58, w * 0.07, TURQ); c.strokeStyle = CREAM; c.lineWidth = 6; c.beginPath(); c.moveTo(w * 0.48, h * 0.75); c.lineTo(w * 0.56, h * 0.77); c.stroke(); }
export function drawChalk(c, w, h) { c.fillStyle = '#a98f68'; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle'; ['POSY SAW IT FIRST', 'over the goat shed', 'IT HAS LONG HAIR'].forEach((t, i) => fitText(c, t, w / 2, h * (0.2 + i * 0.2), w - 50, `46px ${HEAD}`, '#fff6df', 600)); star(c, w * 0.62, h * 0.82, w * 0.05, '#fff6df'); c.strokeStyle = '#fff6df'; c.lineWidth = 5; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(w * 0.56, h * 0.82 + i * 8); c.lineTo(w * 0.32, h * 0.8 + i * 20); c.stroke(); } }
export function drawRug(c, w, h, [a, b, g]) { const n = 14, s = h / n; for (let i = 0; i < n; i++) { c.fillStyle = [a, g, a, b][i % 4]; c.fillRect(0, i * s, w, s + 1); } c.fillStyle = g; for (let i = 0; i < 12; i++) for (const y of [0, h - 8]) c.fillRect((i + 0.25) * (w / 12), y, w / 24, 8); }

// ---------- The night ----------
export function drawSky(c, w, h) { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0a1233'); g.addColorStop(0.35, '#132050'); g.addColorStop(0.5, '#33406f'); g.addColorStop(1, '#33406f'); c.fillStyle = g; c.fillRect(0, 0, w, h); const r = rnd(11); for (let i = 0; i < 2600; i++) { const y = Math.acos(1 - r()) / Math.PI * h, k = r() ** 5; c.fillStyle = `rgba(${230 + r() * 25},${225 + r() * 25},${205 + r() * 50},${0.35 + r() * 0.6})`; c.beginPath(); c.ellipse(r() * w, y, (0.7 + k * 1.9) / Math.max(0.12, Math.sin((y / h) * Math.PI)), 0.7 + k * 1.9, 0, 0, 7); c.fill(); } }
export function drawGuest(c, w, h) { // the star with long hair; the head at the right end
  c.clearRect(0, 0, w, h); const hx = w * 0.84, hy = h * 0.5, r = rnd(3); for (let i = 0; i < 70; i++) { const a = (r() - 0.5) * 0.5, l = w * (0.35 + r() * 0.44); const g = c.createLinearGradient(hx, hy, hx - l, hy + Math.sin(a) * l); g.addColorStop(0, 'rgba(255,244,214,0.2)'); g.addColorStop(1, 'rgba(190,215,255,0)'); c.strokeStyle = g; c.lineWidth = 3 + r() * 9; c.beginPath(); c.moveTo(hx, hy); c.quadraticCurveTo(hx - l * 0.5, hy + Math.sin(a) * l * 0.35, hx - l, hy + Math.sin(a) * l); c.stroke(); } const g = c.createRadialGradient(hx, hy, 2, hx, hy, h * 0.3); g.addColorStop(0, 'rgba(255,252,240,1)'); g.addColorStop(0.16, 'rgba(255,244,214,0.75)'); g.addColorStop(0.4, 'rgba(255,240,205,0.22)'); g.addColorStop(0.7, 'rgba(255,240,200,0.05)'); g.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
export function drawLightStars(c, w, h) { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); for (let r = 44; r < 236; r += 40) for (let i = 0, n = Math.round(r / 14); i < n; i++) { const a = (i / n) * Math.PI * 2 + r; c.globalAlpha = 1 - r / 262; c.save(); c.translate(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); star(c, 0, 0, 6 + r / 28, '#ffc56b'); c.restore(); } c.globalAlpha = 1; }
export function drawPetal(c, w, h) { drawCedar(c, w, h, '#5a341d'); }
