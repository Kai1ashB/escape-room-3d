// Everything painted in Not My Fault: black sand, tin, syrup, the drum sheets, the striped sea floor, the island chart, the floor map and the hill. All of it
// is drawn here; no picture files.
import { LONG, TORN, MILE, darkAt, COLS, ROWS } from './data.js';
import { MAP, KM, SECTORS, VENT_X, VENT_Y } from './quakes.js';
import { waves } from './shaker.js';
import * as P from './plates.js';
import * as L from './lava.js';

export const C = { ink: '#1d2523', paper: '#fbf6e6', cream: '#fffdf4', mustard: '#e3a928', salmon: '#e8836b', green: '#6fb3a2', lilac: '#a996c9', deep: '#1f5a56', soot: '#23211f', yellow: '#efc04a', blue: '#4f86a8', sand: '#3a3d3e', red: '#b5402f', slate: '#2c4648' };
export const QUAKE = ['#f08d73', '#f2bd3f', '#c3aeea'], QUAKE_NAME = ['salmon', 'mustard', 'lilac'];
export const TITLE = "'Bitter', Georgia, serif", BODY = "'Overpass', 'Helvetica Neue', sans-serif";
export const R = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const TAU = Math.PI * 2;

export function line(c, t, x, y, size, wide, { font = BODY, weight = 700, color = C.ink, align = 'center' } = {}) {
  const f = (s) => `${weight} ${s}px ${font}`; c.font = f(size); const w = c.measureText(t).width; if (w > wide) c.font = f((size * wide) / w);
  c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(t, x, y);
}
export function para(c, t, x, y, wide, tall, size, { font = BODY, weight = 600, color = C.ink, align = 'left', lead = 1.32 } = {}) {
  const rows = (s) => { c.font = `${weight} ${s}px ${font}`; const out = []; for (const part of String(t).split('\n')) { let row = ''; for (const word of part.split(' ')) { const next = row ? `${row} ${word}` : word; if (c.measureText(next).width > wide && row) { out.push(row); row = word; } else row = next; } out.push(row); } return out; };
  let s = size, all = rows(s); while ((all.length * s * lead > tall || all.some((q) => c.measureText(q).width > wide)) && s > 5) { s *= 0.95; all = rows(s); }
  c.fillStyle = color; c.textAlign = align; c.textBaseline = 'alphabetic'; let py = y + s; for (const q of all) { c.fillText(q, align === 'center' ? x + wide / 2 : x, py); py += s * lead; }
}
const grain = (c, w, h, n, r, colors, a, b) => { for (let i = 0; i < n; i++) { c.fillStyle = colors[Math.floor(r() * colors.length)]; const s = a + r() * (b - a); c.fillRect(r() * w, r() * h, s, s); } };

// ---------- Surfaces ----------
export const blackSand = (c, w, h) => { const r = R(31); c.fillStyle = '#45484a'; c.fillRect(0, 0, w, h); grain(c, w, h, 9000, r, ['rgba(20,24,26,0.35)', 'rgba(150,156,156,0.2)', 'rgba(90,92,94,0.4)', 'rgba(232,131,107,0.1)'], w / 256, w / 110); };
export const tin = (a, b) => (c, w, h) => { const n = 8, q = w / n; for (let i = 0; i < n; i++) { const g = c.createLinearGradient(i * q, 0, (i + 1) * q, 0); g.addColorStop(0, b); g.addColorStop(0.5, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(i * q, 0, q + 1, h); } c.fillStyle = 'rgba(30,30,28,0.16)'; c.fillRect(0, h * 0.97, w, h * 0.03); for (let i = 0; i < n; i += 2) { c.beginPath(); c.arc((i + 0.5) * q, h * 0.94, w / 120, 0, TAU); c.fillStyle = 'rgba(40,40,36,0.45)'; c.fill(); } };
export const boards = (tones, seam = 'rgba(40,30,20,0.55)') => (c, w, h) => { const r = R(17), n = 6; for (let i = 0; i < n; i++) { const y = (i * h) / n; c.fillStyle = tones[i % tones.length]; c.fillRect(0, y, w, h / n + 1); for (let k = 0; k < 16; k++) { c.fillStyle = `rgba(50,36,20,${0.03 + r() * 0.06})`; c.fillRect(0, y + (r() * h) / n, w, h / 256); } c.fillStyle = seam; c.fillRect(0, y, w, h / 150); c.fillRect(((i * 0.37) % 1) * w, y, w / 170, h / n); } };
export const plaster = (tone) => (c, w, h) => { const r = R(9); c.fillStyle = tone; c.fillRect(0, 0, w, h); grain(c, w, h, 1800, r, ['rgba(255,255,255,0.1)', 'rgba(60,50,30,0.045)'], w / 200, w / 60); };
export const lino = (a, b) => (c, w, h) => { const n = 4, q = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { c.fillStyle = (i + j) % 2 ? a : b; c.fillRect(i * q, j * q, q, q); } grain(c, w, h, 2200, R(4), ['rgba(255,255,255,0.08)', 'rgba(30,30,30,0.05)'], w / 256, w / 100); };
export const syrup = (c, w, h) => { const r = R(77); c.fillStyle = '#d98a14'; c.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * h, s = w * (0.03 + r() * 0.12); for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, s); g.addColorStop(0, i % 3 ? 'rgba(255,205,92,0.34)' : 'rgba(150,70,8,0.26)'); g.addColorStop(1, 'rgba(255,190,70,0)'); c.fillStyle = g; c.fillRect(x + dx - s, y + dy - s, 2 * s, 2 * s); } } };
export const lava = (c, w, h) => { const r = R(55); c.fillStyle = '#ff7a1c'; c.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h, s = w * (0.02 + r() * 0.08); for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { c.fillStyle = i % 4 ? 'rgba(86,26,14,0.55)' : 'rgba(255,214,92,0.6)'; c.beginPath(); c.ellipse(x + dx, y + dy, s, s * (0.35 + 0.4 * ((i * 7) % 5) / 5), i, 0, TAU); c.fill(); } } };
export const frozen = (c, w, h) => { const r = R(21); c.fillStyle = '#2b2a2c'; c.fillRect(0, 0, w, h); grain(c, w, h, 3400, r, ['rgba(80,80,86,0.5)', 'rgba(12,12,14,0.5)', 'rgba(150,120,110,0.18)'], w / 200, w / 40); };
// Plates: thick land, painted like a map with layers; thin sea floor, striped
export const land = (seed) => (c, w, h) => { const r = R(seed), tones = seed % 2 ? ['#e8c15a', '#e8836b', '#a7c08a', '#f0d79a'] : ['#8fc0a8', '#a996c9', '#e6b66a', '#c7dcc0']; c.fillStyle = tones[0]; c.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { c.fillStyle = tones[1 + (i % 3)]; c.beginPath(); const x = r() * w, y = r() * h, s = h * (0.16 + r() * 0.26); for (let k = 0; k <= 12; k++) { const a = (k / 12) * TAU, q = s * (0.75 + 0.35 * Math.sin(a * 3 + i)); c[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q * 1.3, y + Math.sin(a) * q); } c.fill(); c.strokeStyle = 'rgba(29,37,35,0.55)'; c.lineWidth = w / 200; c.stroke(); } c.strokeStyle = C.ink; c.lineWidth = Math.min(w, h) / 34; c.strokeRect(0, 0, w, h); };
export const ocean = (c, w, h) => { const n = Math.round((w / h) * 9), q = w / n; for (let i = 0; i < n; i++) { const k = Math.abs(i - (n - 1) / 2); c.fillStyle = [0, 1, 3, 4].includes(Math.round(k) % 5) ? '#2f5f7a' : '#5e93ab'; c.fillRect(i * q, 0, q + 1, h); } grain(c, w, h, 700, R(3), ['rgba(255,255,255,0.08)', 'rgba(10,30,40,0.12)'], w / 120, w / 40); c.strokeStyle = C.ink; c.lineWidth = h / 34; c.strokeRect(0, 0, w, h); };

// ---------- Paper ----------
const sheetOf = (c, w, h, bg = C.paper) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(29,37,35,0.85)'; c.lineWidth = Math.max(2, w / 260); c.strokeRect(w / 90, w / 90, w - w / 45, h - w / 45); };
export const note = (c, w, h, { t, b, bg } = {}) => { sheetOf(c, w, h, bg ?? C.paper); if (!t) return; const u = w / 512; c.fillStyle = C.soot; c.fillRect(w / 90, w / 90, w - w / 45, 54 * u); line(c, t, w / 2, 33 * u, 31 * u, w * 0.88, { font: TITLE, weight: 800, color: C.cream }); para(c, b.join('\n'), 30 * u, 72 * u, w - 60 * u, h - 96 * u, 30 * u); };
export const sign = (text, bg, fg, font = TITLE) => (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.strokeStyle = fg; c.lineWidth = h / 22; c.strokeRect(h / 14, h / 14, w - h / 7, h - h / 7); line(c, text, w / 2, h * 0.54, h * 0.55, w - h * 0.5, { font, weight: 800, color: fg }); };

// A needle's line on smoked paper: f(t) in -1..1 for t in 0..secs
function trace(c, x, y, wide, amp, secs, f, color = C.cream, thick = 2.4) { c.strokeStyle = color; c.lineWidth = thick; c.lineJoin = 'round'; c.beginPath(); const n = Math.round(wide * 1.5); for (let i = 0; i <= n; i++) c[i ? 'lineTo' : 'moveTo'](x + (i / n) * wide, y - amp * f((i / n) * secs)); c.stroke(); }
const jitter = (t, k) => 0.5 * Math.sin(t * 17.3 + k) + 0.3 * Math.sin(t * 29.1 + k * 2) + 0.2 * Math.sin(t * 43.7 + k * 3);
export const SECS = 20;
// What one station wrote down: three quakes, each with a quick wave and a slow one
export function sheet(c, w, h, { s = 0, quakes } = {}) {
  c.fillStyle = C.soot; c.fillRect(0, 0, w, h); if (!quakes) return; const u = w / 900, x0 = 70 * u, wide = w - 100 * u, row = (h - 104 * u) / 3, X = (t) => x0 + (t / SECS) * wide;
  line(c, `STATION ${s + 1}`, x0, 28 * u, 30 * u, 260 * u, { font: TITLE, weight: 800, color: C.cream, align: 'left' }); line(c, 'long lines: one second · short lines: half a second', w - 30 * u, 29 * u, 21 * u, wide * 0.68, { weight: 600, color: '#cfc8b8', align: 'right' });
  for (let k = 0; k <= SECS * 2; k++) { c.strokeStyle = k % 2 ? 'rgba(251,246,230,0.12)' : k % 10 ? 'rgba(251,246,230,0.27)' : 'rgba(251,246,230,0.5)'; c.lineWidth = 1.5 * u; const x = X(k / 2); c.beginPath(); c.moveTo(x, 54 * u); c.lineTo(x, h - (k % 2 ? 48 : 40) * u); c.stroke(); if (k % 4 === 0) line(c, String(k / 2), x, h - 22 * u, 23 * u, 40 * u, { color: '#e8e0ce' }); }
  for (let q = 0; q < 3; q++) {
    const y = 54 * u + row * (q + 0.5), p = quakes.at[q][s], e = p + quakes.lags[q][s]; c.fillStyle = QUAKE[q]; c.fillRect(20 * u, y - 20 * u, 26 * u, 40 * u);
    trace(c, x0, y, wide, row * 0.45, SECS, (t) => { let v = 0.025 * jitter(t, q); if (t >= p) v += 0.27 * Math.exp(-(t - p) * 0.55) * Math.cos((t - p) * 26); if (t >= e) v += 0.95 * Math.exp(-(t - e) * 0.42) * Math.cos((t - e) * 11.5) * (0.9 + 0.1 * jitter(t, 4)); return Math.max(-1, Math.min(1, v)); }, QUAKE[q], 2.6 * u);
    for (const [t, n] of [[p, 'P'], [e, 'S']]) line(c, n, X(t) - 13 * u, y - row * 0.33, 25 * u, 30 * u, { font: TITLE, weight: 800, color: C.cream });
  }
}
export const YEARS = [1911, 1934, 1957];
export function strip(c, w, h, { i, n = 0 } = {}) { // ten seconds of an old earthquake
  c.fillStyle = C.soot; c.fillRect(0, 0, w, h); if (i === undefined) return; const u = w / 900, x0 = 30 * u, wide = w - 60 * u;
  line(c, `THE BIG ONE OF ${YEARS[n]}`, x0, 32 * u, 32 * u, 520 * u, { font: TITLE, weight: 800, color: C.cream, align: 'left' }); line(c, 'ten seconds', w - 30 * u, 33 * u, 24 * u, 250 * u, { weight: 600, color: '#cfc8b8', align: 'right' });
  for (let k = 0; k <= 10; k++) { c.strokeStyle = 'rgba(251,246,230,0.3)'; c.lineWidth = 1.5 * u; const x = x0 + (k / 10) * wide; c.beginPath(); c.moveTo(x, 58 * u); c.lineTo(x, h - 36 * u); c.stroke(); line(c, String(k), Math.min(w - 12 * u, Math.max(12 * u, x)), h - 18 * u, 21 * u, 40 * u, { color: '#e8e0ce' }); }
  const y = (58 * u + h - 36 * u) / 2, amp = (h - 100 * u) / 2; trace(c, x0, y, wide, amp, 10, (t) => 0.9 * Math.sin((t / 10) * waves(i) * TAU) + 0.02 * jitter(t, i), QUAKE[n], 3.4 * u);
}

// The sea floor on one side of the crack. Ida's (west) starts at the right edge, Bram's (east) at the left
export function chart(c, w, h, { west = true, speed } = {}) {
  sheetOf(c, w, h); if (!speed) return; const u = w / 1100, x0 = 50 * u, wide = w - 100 * u, X = (km) => (west ? x0 + wide - (km / LONG) * wide : x0 + (km / LONG) * wide), top = 74 * u, low = h - 84 * u;
  line(c, west ? 'THE SEA FLOOR, WEST SIDE (I. S.)' : 'THE SEA FLOOR, EAST SIDE (B. S.)', w / 2, 40 * u, 36 * u, wide, { font: TITLE, weight: 800 }); const dark = west ? '#8a5f0c' : '#24506b', light = west ? '#f6dc97' : '#c4dfe8';
  c.fillStyle = light; c.fillRect(x0, top, wide, low - top); c.fillStyle = dark; for (let k = 0; k < LONG * 20; k++) { const km = k / 20; if (darkAt(speed, km)) { const a = X(km), b = X(km + 0.05); c.fillRect(Math.min(a, b) - 0.6, top, Math.abs(a - b) + 1.2, low - top); } }
  // the ruler
  const step = west ? 1 : MILE, n = Math.floor(LONG / step + 1e-6); c.strokeStyle = C.ink; for (let k = 0; k <= n; k++) { const x = X(k * step), big = west ? k % 5 === 0 : k % 4 === 0; c.lineWidth = (big ? 3 : 1.6) * u; c.beginPath(); c.moveTo(x, low); c.lineTo(x, low + (big ? 22 : 12) * u); c.stroke(); if (big) line(c, String(k), x, low + 38 * u, 26 * u, 60 * u); }
  line(c, west ? 'kilometers from the crack' : 'MILES from the crack', w / 2, h - 18 * u, 24 * u, wide * 0.6, { weight: 700, color: C.deep });
  // the torn part
  c.fillStyle = '#c9c3ae'; const at = X(TORN), edge = west ? w : 0, dir = west ? 1 : -1; c.beginPath(); c.moveTo(edge, 0); c.lineTo(at, 0); for (let k = 0; k <= 14; k++) c.lineTo(at + dir * (k % 2 ? 13 : 0) * u, (k / 14) * h); c.lineTo(edge, h); c.closePath(); c.fill(); para(c, 'torn off', west ? at + 22 * u : 8 * u, h * 0.42, Math.abs(edge - at) - 30 * u, 60 * u, 28 * u, { font: TITLE, weight: 700, color: '#5d5a4b', align: 'center' });
}
export function isles(c, w, h, { rocks } = {}) {
  sheetOf(c, w, h, '#dcebe8'); if (!rocks) return; const u = w / 900, q = Math.min((w - 60 * u) / COLS, (h - 100 * u) / ROWS), x0 = (w - q * COLS) / 2, y0 = 74 * u;
  line(c, 'THE STORR ISLANDS', w / 2, 38 * u, 36 * u, w * 0.7, { font: TITLE, weight: 800 }); c.strokeStyle = 'rgba(31,90,86,0.35)'; c.lineWidth = 1.5 * u; for (let i = 0; i <= COLS; i++) { c.beginPath(); c.moveTo(x0 + i * q, y0); c.lineTo(x0 + i * q, y0 + ROWS * q); c.stroke(); } for (let i = 0; i <= ROWS; i++) { c.beginPath(); c.moveTo(x0, y0 + i * q); c.lineTo(x0 + COLS * q, y0 + i * q); c.stroke(); }
  const isle = ([x, y], name, color, seed) => { const cx = x0 + (x + 0.5) * q, cy = y0 + (y + 0.4) * q; c.fillStyle = color; c.strokeStyle = C.ink; c.lineWidth = 2.4 * u; c.beginPath(); for (let k = 0; k <= 14; k++) { const a = (k / 14) * TAU, s = q * (0.21 + 0.05 * Math.sin(a * 3 + seed)); c[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * s * 1.25, cy + Math.sin(a) * s); } c.closePath(); c.fill(); c.stroke(); line(c, name, cx, y0 + (y + 0.84) * q, q * 0.235, q * 0.94, { weight: 800 }); };
  rocks.isles.forEach((o, i) => isle(o.at, o.n, C.mustard, i * 2)); isle(rocks.home, 'STORR', C.salmon, 3);
  const rx = x0 + 0.62 * q, ry = y0 + 0.62 * q, clash = rocks.isles.some((o) => o.at[0] < 1.5 && o.at[1] < 1.5), bx = clash ? x0 + (COLS - 0.62) * q : rx; c.strokeStyle = C.ink; c.lineWidth = 3 * u; c.beginPath(); c.moveTo(bx, ry + q * 0.34); c.lineTo(bx, ry - q * 0.12); c.lineTo(bx - q * 0.09, ry + q * 0.02); c.moveTo(bx, ry - q * 0.12); c.lineTo(bx + q * 0.09, ry + q * 0.02); c.moveTo(bx - q * 0.22, ry + q * 0.14); c.lineTo(bx + q * 0.22, ry + q * 0.14); c.stroke(); line(c, 'N', bx, ry - q * 0.28, q * 0.27, q, { font: TITLE, weight: 800 });
}

// ---------- The jump ----------
const mark = (c, x, base, v, u, color) => { c.fillStyle = color; if (v === 0) { c.beginPath(); c.arc(x, base - 7 * u, 8 * u, 0, TAU); c.fill(); return; } const t = [0, 46, 80, 132][v] * u; c.beginPath(); for (const [dx, y] of [[-26, 0], [-13, 0], [-8, -t], [0, t * 0.35], [8, -t * 0.8], [14, 0], [26, 0], [26, -7], [14, -7]]) c.lineTo(x + dx * u, base - 4 * u + y * (y < 0 ? 1 : 0.4)); c.closePath(); c.fill(); };
export function card(c, w, h, { card: list } = {}) {
  sheetOf(c, w, h); if (!list) return; const u = w / 640; line(c, 'DRAW THIS', w / 2, 40 * u, 38 * u, w * 0.8, { font: TITLE, weight: 800 }); const base = h - 78 * u; c.fillStyle = C.ink; c.fillRect(30 * u, base, w - 60 * u, 3 * u);
  list.forEach((v, i) => { const x = (70 + i * 100) * u; mark(c, x, base, v, u, v === 3 ? C.red : v ? C.deep : C.ink); line(c, ['nobody', 'one', 'some', 'everybody'][v], x, base + 26 * u, 20 * u, 94 * u, { weight: 700 }); line(c, String(i + 1), x, base + 54 * u, 20 * u, 40 * u, { color: '#6a736f' }); });
}
export function drum(c, w, h, { got = null, beat = null, ok = null, n = 0 } = {}) {
  c.fillStyle = C.soot; c.fillRect(0, 0, w, h); const u = w / 640; c.strokeStyle = 'rgba(251,246,230,0.16)'; c.lineWidth = 1.5 * u; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(0, (i * h) / 6); c.lineTo(w, (i * h) / 6); c.stroke(); } const base = h - 62 * u; c.fillStyle = C.cream; c.fillRect(20 * u, base, w - 40 * u, 3 * u);
  for (let i = 0; i < 6; i++) { const x = (70 + i * 100) * u, on = beat === i; line(c, String(i + 1), x, base + 34 * u, (on ? 36 : 23) * u, 50 * u, { color: on ? C.mustard : '#b9b2a2', weight: 800 }); if (got && got[i] !== undefined && got[i] !== null) mark(c, x, base, got[i], u, C.cream); }
  line(c, beat !== null ? 'Land on the numbers' : ok ? 'THAT\'S THE ONE' : got ? 'Not the same. Jump to start again.' : 'Jump to start', w / 2, 28 * u, 27 * u, w * 0.92, { font: TITLE, weight: 800, color: beat !== null ? C.mustard : C.cream }); void n;
}

// ---------- The floor of the yellow half ----------
export function floorMap(c, w, h, { quakes, arcs } = {}) {
  const u = w / MAP[0]; c.fillStyle = C.slate; c.fillRect(0, 0, w, h); if (!quakes) return;
  c.fillStyle = '#365457'; c.beginPath(); c.moveTo(0, 1.05 * u); for (let i = 0; i <= 32; i++) c.lineTo((i / 32) * w, (1.02 + 0.1 * Math.sin(i * 1.3) + 0.05 * Math.sin(i * 3.1)) * u); c.lineTo(w, 0); c.lineTo(0, 0); c.fill();
  for (let i = 0; i <= MAP[0]; i++) { c.fillStyle = 'rgba(251,246,230,0.24)'; c.fillRect(i * u - 1.5, 0, 3, h); if (i <= MAP[1]) c.fillRect(0, i * u - 1.5, w, 3); }
  c.strokeStyle = C.cream; c.lineWidth = u * 0.03; c.setLineDash([u * 0.12, u * 0.08]); c.beginPath(); c.moveTo(0, VENT_Y * u); c.lineTo(w, VENT_Y * u); c.stroke(); c.setLineDash([]); line(c, 'THE RIM', w * 0.5, 0.2 * u, 0.24 * u, w * 0.4, { font: TITLE, weight: 800, color: C.cream });
  for (let i = 0; i < 6; i++) { c.fillStyle = C.red; c.beginPath(); c.arc(VENT_X(i) * u, VENT_Y * u, 0.24 * u, 0, TAU); c.fill(); c.strokeStyle = C.cream; c.lineWidth = u * 0.02; c.stroke(); line(c, 'ABCDEF'[i], VENT_X(i) * u, (VENT_Y + 0.02) * u, 0.32 * u, u, { font: TITLE, weight: 800, color: C.cream }); }
  line(c, 'one square: 10 km', w - 0.15 * u, h - 0.17 * u, 0.21 * u, 3 * u, { color: C.cream, align: 'right' });
  quakes.pins.forEach(([x, y], s) => { c.fillStyle = C.cream; c.beginPath(); c.arc(x * u, y * u, 0.3 * u, 0, TAU); c.fill(); line(c, String(s + 1), (x + (x > 4 ? -0.48 : 0.48)) * u, y * u, 0.36 * u, u, { font: TITLE, weight: 800, color: C.cream }); });
  arcs?.forEach((list, s) => list.forEach((a, q) => { if (!a) return; const [x, y] = quakes.pins[s]; c.strokeStyle = QUAKE[q]; c.lineWidth = 0.055 * u; for (let k = 0; k < SECTORS; k++) if (a.mask & (1 << k)) { c.beginPath(); c.arc(x * u, y * u, (a.km / KM) * u, (k / SECTORS) * TAU, ((k + 1) / SECTORS) * TAU + 0.004); c.stroke(); } }));
}

// ---------- The Syrup Sea, small ----------
export function tankMap(c, w, h, { pos, burners, ram = null } = {}) {
  c.fillStyle = C.paper; c.fillRect(0, 0, w, h); if (!pos) return; const q = Math.min((w * 0.9) / P.W, (h * 0.8) / P.H), x0 = (w - q * P.W) / 2, y0 = (h - q * P.H) / 2; c.fillStyle = '#e4a22d'; c.fillRect(x0, y0, q * P.W, q * P.H);
  c.strokeStyle = 'rgba(29,37,35,0.28)'; c.lineWidth = q / 50; for (let i = 0; i <= P.W; i++) { c.beginPath(); c.moveTo(x0 + i * q, y0); c.lineTo(x0 + i * q, y0 + P.H * q); c.stroke(); } for (let i = 0; i <= P.H; i++) { c.beginPath(); c.moveTo(x0, y0 + i * q); c.lineTo(x0 + P.W * q, y0 + i * q); c.stroke(); }
  line(c, 'NORTH DOCK (high)', w / 2, y0 / 2, y0 * 0.55, w * 0.9, { font: TITLE, weight: 800 }); line(c, 'you are down here', w / 2, h - y0 / 2, y0 * 0.55, w * 0.9, { font: TITLE, weight: 800 });
  for (const kind of ['o', 'c']) pos.forEach(([x, z], i) => { const o = P.PLATES[i]; if (o.k !== kind) return; const g = q * 0.05; c.fillStyle = kind === 'o' ? '#4d86a3' : i ? '#a9d0b9' : '#f1d98c'; c.strokeStyle = C.ink; c.lineWidth = q / (kind === 'o' ? 26 : 13); c.beginPath(); c.roundRect(x0 + x * q + g, y0 + z * q + g, o.w * q - 2 * g, o.d * q - 2 * g, q * 0.08); c.fill(); c.stroke(); line(c, kind === 'o' ? 'sea' : 'land', x0 + (x + o.w / 2) * q, y0 + (z + o.d / 2) * q + q * (o.w * o.d === 1 ? 0.3 : 0), q * 0.27, q * 0.9, { color: kind === 'o' ? '#ffffff' : C.ink, weight: 800 }); });
  if (ram) for (const [x, z, x2, z2] of P.seam(pos, ...ram)) { const a = x0 + ((x + x2) / 2 + 0.5) * q, b = y0 + ((z + z2) / 2 + 0.5) * q; c.fillStyle = C.red; c.beginPath(); c.moveTo(a, b - q * 0.3); c.lineTo(a + q * 0.3, b + q * 0.22); c.lineTo(a - q * 0.3, b + q * 0.22); c.fill(); }
  burners.forEach(([x, z], i) => { const a = x0 + (x + 0.5) * q, b = y0 + (z + 0.5) * q; c.fillStyle = C.soot; c.beginPath(); c.arc(a, b, q * 0.24, 0, TAU); c.fill(); line(c, String(i + 1), a, b + q * 0.02, q * 0.34, q, { font: TITLE, weight: 800, color: '#ffffff' }); });
}

// ---------- Dials and numbers ----------
export const dial = (c, w, h, { label = '', value = '', bg = C.paper } = {}) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.strokeStyle = C.ink; c.lineWidth = w / 50; c.strokeRect(w / 60, w / 60, w - w / 30, h - w / 30); line(c, value, w / 2, h * 0.42, h * 0.46, w * 0.86, { font: TITLE, weight: 800 }); para(c, label, w * 0.07, h * 0.68, w * 0.86, h * 0.28, h * 0.12, { align: 'center', weight: 700 }); };
export const clicksOf = (c, w, h, { n = null, name = '' } = {}) => { c.fillStyle = '#17211f'; c.fillRect(0, 0, w, h); line(c, n === null ? '--' : String(n), w / 2, h * 0.42, h * 0.6, w * 0.86, { font: TITLE, weight: 800, color: '#9ff0c8' }); line(c, name ? `${name} · clicks in 10 s` : 'clicks in 10 s', w / 2, h * 0.85, h * 0.15, w * 0.9, { color: '#d6ece2' }); };
export const gauge = (c, w, h, { k = 0 } = {}) => { c.fillStyle = C.paper; c.fillRect(0, 0, w, h); c.fillStyle = '#4f9fc4'; c.fillRect(w * 0.18, h * (0.86 - 0.72 * k), w * 0.64, h * 0.72 * k); c.strokeStyle = C.ink; c.lineWidth = w / 26; c.strokeRect(w * 0.18, h * 0.14, w * 0.64, h * 0.72); line(c, 'WATER', w / 2, h * 0.07, h * 0.08, w * 0.9, { font: TITLE, weight: 800 }); };

// ---------- The hill, from above ----------
const BANDS = ['#5c9f90', '#7fb79f', '#a8c795', '#d3cf85', '#e9c059', '#e8a258', '#e8836b', '#cf7f93', '#a996c9', '#c9bce0', '#eee6f3'], DARK = ['#3d4a48', '#434d49', '#4b514a', '#565546', '#5e5743', '#625343', '#654c44', '#5d4b51', '#544f61', '#5f5b6c', '#73707e'];
export function heightAt(h, x, y) { const cx = Math.max(0, Math.min(L.W - 1, x - 0.5)), cy = Math.max(0, Math.min(L.H - 1, y - 0.5)), a = Math.min(L.W - 2, Math.floor(cx)), b = Math.min(L.H - 2, Math.floor(cy)), u = cx - a, v = cy - b; return (h[L.at(a, b)] * (1 - u) + h[L.at(a + 1, b)] * u) * (1 - v) + (h[L.at(a, b + 1)] * (1 - u) + h[L.at(a + 1, b + 1)] * u) * v; }
const reliefs = new Map();
function relief(h, dark) { // colors by height with a dark line at every step, and a little light from the northwest
  const k = `${dark}${h.join()}`; if (reliefs.has(k)) return reliefs.get(k); const q = 24, c = document.createElement('canvas'); c.width = L.W * q; c.height = L.H * q; const g = c.getContext('2d'), img = g.createImageData(c.width, c.height), lo = Math.min(...h), hi = Math.max(...h), list = (dark ? DARK : BANDS).map((s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)));
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) { const v = heightAt(h, (x + 0.5) / q, (y + 0.5) / q), e = 0.08, sx = heightAt(h, (x + 0.5) / q + e, (y + 0.5) / q) - v, sy = heightAt(h, (x + 0.5) / q, (y + 0.5) / q + e) - v, f = ((v - lo) / (hi - lo)) * (list.length - 0.01), i = Math.floor(f), l = 1 + Math.max(-0.28, Math.min(0.28, (sx + sy) * 1.7)), edge = Math.floor(f * 2) !== Math.floor((((v + Math.max(Math.abs(sx), Math.abs(sy)) * 0.55) - lo) / (hi - lo)) * (list.length - 0.01) * 2) ? 0.74 : 1; const p = (y * c.width + x) * 4; for (let n = 0; n < 3; n++) img.data[p + n] = Math.min(255, list[i][n] * l * edge); img.data[p + 3] = 255; }
  g.putImageData(img, 0, 0); if (reliefs.size > 6) reliefs.clear(); reliefs.set(k, c); return c;
}
export const slope = (c, w, h, { hill } = {}) => { if (!hill) { c.fillStyle = '#4b514a'; c.fillRect(0, 0, w, h); return; } c.imageSmoothingEnabled = true; c.drawImage(relief(hill, true), 0, 0, w, h); grain(c, w, h, 6000, R(12), ['rgba(15,18,18,0.22)', 'rgba(210,205,195,0.1)'], w / 256, w / 110); };
// The model: `edge` cells of paper around it for the numbers
export function model(c, w, h, { hill, clay = [], jug = 0, path = [], n = 0, edge = 0, sure = false } = {}) {
  c.fillStyle = C.paper; c.fillRect(0, 0, w, h); if (!hill) return; const q = w / (L.W + 2 * edge), x0 = edge * q, y0 = edge * q, X = (i) => x0 + (L.col(i) + 0.5) * q, Y = (i) => y0 + (L.row(i) + 0.5) * q; c.imageSmoothingEnabled = true; c.drawImage(relief(hill, false), x0, y0, L.W * q, L.H * q);
  if (edge) { c.strokeStyle = 'rgba(29,37,35,0.2)'; c.lineWidth = 1; for (let i = 0; i <= L.W; i++) { c.beginPath(); c.moveTo(x0 + i * q, y0); c.lineTo(x0 + i * q, y0 + L.H * q); c.stroke(); } for (let i = 0; i <= L.H; i++) { c.beginPath(); c.moveTo(x0, y0 + i * q); c.lineTo(x0 + L.W * q, y0 + i * q); c.stroke(); } }
  const shown = path.slice(0, n); c.fillStyle = 'rgba(150,72,4,0.95)'; for (const i of shown) { c.beginPath(); c.roundRect(X(i) - q * 0.5, Y(i) - q * 0.5, q, q, q * 0.18); c.fill(); } c.fillStyle = '#f2a51d'; for (const i of shown) { c.beginPath(); c.roundRect(X(i) - q * 0.41, Y(i) - q * 0.41, q * 0.82, q * 0.82, q * 0.24); c.fill(); }
  for (const i of clay) { c.fillStyle = '#a54a35'; c.strokeStyle = C.ink; c.lineWidth = q / 11; c.beginPath(); c.roundRect(X(i) - q * 0.46, Y(i) - q * 0.46, q * 0.92, q * 0.92, q * 0.14); c.fill(); c.stroke(); }
  L.VENTS.forEach((v, i) => { const x = x0 + (v + 0.5) * q, y = y0 + 0.5 * q, on = i === jug; c.fillStyle = on ? C.red : C.cream; c.strokeStyle = C.ink; c.lineWidth = q / 12; c.beginPath(); c.arc(x, y, q * (on ? 0.62 : 0.44), 0, TAU); c.fill(); c.stroke(); line(c, 'ABCDEF'[i], x, y + q * 0.03, q * (on ? 0.8 : 0.58), q, { font: TITLE, weight: 800, color: on ? C.cream : C.ink }); }); void sure;
  if (!edge) return; for (let i = 0; i < L.W; i++) line(c, String(i + 1), x0 + (i + 0.5) * q, y0 * 0.42, q * 0.44, q, { weight: 700 }); for (let i = 0; i < L.H; i++) line(c, String(i + 1), x0 * 0.45, y0 + (i + 0.5) * q, q * 0.44, q * 0.9, { weight: 700 });
  const foot = y0 + L.H * q; for (const [a, b, t, col] of [[0, 5, 'STATION', C.yellow], [5, 10, 'BEACH', '#c9c3ae'], [10, 14, 'BAY', '#8fc4d8']]) { c.fillStyle = col; c.fillRect(x0 + a * q, foot, (b - a) * q, y0); line(c, t, x0 + ((a + b) / 2) * q, foot + y0 * 0.52, q * 0.56, (b - a) * q * 0.9, { font: TITLE, weight: 800 }); }
}
// The door between the halves of the station and the beach
export const flagCloth = (q) => (c, w, h) => { c.fillStyle = QUAKE[q]; c.fillRect(0, 0, w, h); line(c, String(q + 1), w / 2, h / 2, h * 0.7, w * 0.8, { font: TITLE, weight: 800 }); };
export const platter = (c, w, h) => { c.fillStyle = '#fdf8ec'; c.fillRect(0, 0, w, h); for (const [r, col, t] of [[0.485, '#2f5f8f', 0.022], [0.45, '#2f5f8f', 0.008], [0.3, '#2f5f8f', 0.01]]) { c.strokeStyle = col; c.lineWidth = w * t; c.beginPath(); c.arc(w / 2, h / 2, w * r, 0, TAU); c.stroke(); } for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU, x = w / 2 + Math.cos(a) * w * 0.375, y = h / 2 + Math.sin(a) * w * 0.375; c.fillStyle = i % 2 ? '#2f5f8f' : '#e8836b'; c.beginPath(); c.ellipse(x, y, w * 0.032, w * 0.016, a, 0, TAU); c.fill(); } c.fillStyle = '#2f5f8f'; c.beginPath(); c.moveTo(w * 0.3, h * 0.62); c.quadraticCurveTo(w * 0.5, h * 0.2, w * 0.7, h * 0.62); c.fill(); c.fillStyle = '#e8836b'; c.fillRect(w * 0.28, h * 0.62, w * 0.44, h * 0.03); };
