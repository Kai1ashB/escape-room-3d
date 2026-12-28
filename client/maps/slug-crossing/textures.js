// Slug Crossing's painted surfaces, all drawn on canvas: bark, needles, moss, water, routed signs, the
// contour map, the trail strips, the mud and its tracks, tree rings, and the marks painted on top of things.
import * as D from './data.js';

export const WOOD = '#5b3a22', CREAM = '#f4dd9a', INK = '#33251a', PAPER = '#f3ead2', AMBER = '#f0a33c', FERN = '#4f8a3f', MOSS = '#7f9c3a', BARK = '#8d5038', PAINT = '#fff6dc';
export const HEAD = '"National Park", sans-serif';
export const rnd = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
export function fit(c, text, x, y, max, size, { color = CREAM, weight = 800, align = 'center' } = {}) { let s = size; c.textAlign = align; c.textBaseline = 'middle'; do { c.font = `${weight} ${s}px ${HEAD}`; s -= 1; } while (c.measureText(text).width > max && s > 8); c.fillStyle = color; c.fillText(text, x, y); }
export function lines(c, text, max) { const out = []; for (const par of String(text).split('\n')) { let row = ''; for (const w of par.split(' ')) { const next = row ? `${row} ${w}` : w; if (c.measureText(next).width > max && row) { out.push(row); row = w; } else row = next; } out.push(row); } return out; }

// ---------- Forest stuff (all of these tile) ----------
export function drawBark(c, w, h, { base = BARK, seed = 4 } = {}) {
  const R = rnd(seed); c.fillStyle = base; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 300; i++) {
    const x = R() * w, y = R() * h, l = 140 + R() * 420, a = (R() - 0.5) * 28, b = (R() - 0.5) * 28, e = (R() - 0.5) * 12;
    c.strokeStyle = ['rgba(58,28,20,0.5)', 'rgba(196,122,84,0.36)', 'rgba(112,58,40,0.5)'][i % 3]; c.lineWidth = 3 + R() * 11;
    for (const dx of [0, -w, w]) for (const dy of [0, -h]) { c.beginPath(); c.moveTo(x + dx, y + dy); c.bezierCurveTo(x + dx + a, y + dy + l * 0.3, x + dx + b, y + dy + l * 0.7, x + dx + e, y + dy + l); c.stroke(); }
  }
}
export function drawLitter(c, w, h) { // needles and twigs, close to white: the ground's own colors show through it
  const R = rnd(9); c.fillStyle = '#d8d2c6'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { const x = R() * w, y = R() * h, r = 14 + R() * 46, k = i % 2; for (const dx of [0, w, -w]) for (const dy of [0, h, -h]) { const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); g.addColorStop(0, k ? 'rgba(255,252,240,0.4)' : 'rgba(146,136,118,0.36)'); g.addColorStop(1, k ? 'rgba(255,252,240,0)' : 'rgba(146,136,118,0)'); c.fillStyle = g; c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); } }
  for (let i = 0; i < 3000; i++) { c.strokeStyle = ['rgba(255,236,200,0.75)', 'rgba(96,78,58,0.55)', 'rgba(210,150,104,0.6)'][i % 3]; c.lineWidth = 1.6; const x = R() * w, y = R() * h, a = R() * 7, l = 7 + R() * 9; for (const dx of [0, w, -w]) for (const dy of [0, h, -h]) { if (x + dx < -20 || x + dx > w + 20 || y + dy < -20 || y + dy > h + 20) continue; c.beginPath(); c.moveTo(x + dx, y + dy); c.lineTo(x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l); c.stroke(); } }
}
export function drawMoss(c, w, h) { const R = rnd(3); c.fillStyle = '#7f9c3a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { c.fillStyle = ['rgba(168,192,84,0.5)', 'rgba(74,104,38,0.5)', 'rgba(120,150,58,0.6)'][i % 3]; const x = R() * w, y = R() * h, r = 2 + R() * 5; for (const dx of [0, w]) for (const dy of [0, h]) { c.beginPath(); c.arc(x + dx - (x > w / 2 ? w : 0), y + dy - (y > h / 2 ? h : 0), r, 0, 7); c.fill(); } } }
export function drawRipples(c, w, h, { base = '#6fa39d' } = {}) { const R = rnd(12); c.fillStyle = base; c.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { c.strokeStyle = i % 2 ? 'rgba(238,250,244,0.5)' : 'rgba(40,86,86,0.36)'; c.lineWidth = 2 + R() * 3; const x = 12 + R() * (w - 34), y = R() * h, l = 30 + R() * 70; for (const d of [0, -h]) { c.beginPath(); c.moveTo(x, y + d); c.quadraticCurveTo(x + 9, y + l / 2 + d, x, y + l + d); c.stroke(); } } }
export function drawPond(c, w, h) { const R = rnd(21); c.fillStyle = '#58796a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const x = R() * w, y = R() * h, r = 20 + R() * 60; for (const dx of [0, w, -w]) for (const dy of [0, h, -h]) { c.strokeStyle = i % 2 ? 'rgba(196,222,204,0.1)' : 'rgba(30,56,48,0.14)'; c.lineWidth = 5; c.beginPath(); c.ellipse(x + dx, y + dy, r, r * 0.22, 0, 0, 7); c.stroke(); } } }
export function drawPlanks(c, w, h, { base = '#a87a50', n = 4, seed = 8 } = {}) { const R = rnd(seed); for (let i = 0; i < n; i++) { c.fillStyle = base; c.fillRect(0, i * h / n, w, h / n); c.fillStyle = `rgba(${R() < 0.5 ? '255,226,180' : '60,34,18'},${0.05 + R() * 0.12})`; c.fillRect(0, i * h / n, w, h / n); for (let k = 0; k < 9; k++) { const y = (i + 0.1 + R() * 0.8) * h / n; c.strokeStyle = 'rgba(74,44,24,0.35)'; c.lineWidth = 1 + R() * 2; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + R() * 8 - 4, w * 0.7, y + R() * 8 - 4, w, y); c.stroke(); } c.fillStyle = 'rgba(40,22,12,0.75)'; c.fillRect(0, i * h / n, w, Math.max(2, h / n * 0.035)); } }

// ---------- Signs ----------
export function wood(c, w, h, seed = 5) { const R = rnd(seed); c.fillStyle = WOOD; c.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { c.fillStyle = i % 2 ? 'rgba(30,16,8,0.2)' : 'rgba(170,112,66,0.16)'; c.fillRect(R() * w - w * 0.2, R() * h, w * (0.2 + R() * 0.5), 2 + R() * 4); } }
export function drawBoard(c, w, h, { rows = [], seed = 5, frame = true } = {}) { // rows: [text, y 0..1, size of h, color]
  wood(c, w, h, seed); const m = Math.min(w, h);
  if (frame) { c.strokeStyle = CREAM; c.lineWidth = m * 0.022; c.beginPath(); c.roundRect(m * 0.05, m * 0.05, w - m * 0.1, h - m * 0.1, m * 0.09); c.stroke(); }
  for (const [text, y, size, color = CREAM] of rows) { fit(c, text, w / 2 + 2, h * y + 3, w - m * 0.24, Math.round(h * size), { color: 'rgba(20,10,4,0.65)' }); fit(c, text, w / 2, h * y, w - m * 0.24, Math.round(h * size), { color }); }
}
export function drawArm(c, w, h, { text = '', left = false } = {}) { wood(c, w, h, 7); fit(c, text, w / 2 + (left ? w * 0.04 : -w * 0.04) + 2, h * 0.53 + 3, w * 0.74, Math.round(h * 0.56), { color: 'rgba(20,10,4,0.65)' }); fit(c, text, w / 2 + (left ? w * 0.04 : -w * 0.04), h * 0.53, w * 0.74, Math.round(h * 0.56)); }
export function drawNote(c, w, h, { title = '' } = {}) { c.fillStyle = PAPER; c.fillRect(0, 0, w, h); c.strokeStyle = '#c9b88e'; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6); c.fillStyle = '#c4452a'; c.beginPath(); c.arc(w / 2, h * 0.07, w * 0.035, 0, 7); c.fill(); c.font = `800 ${Math.round(h * 0.1)}px ${HEAD}`; const rows = lines(c, title, w * 0.84); rows.forEach((r, i) => fit(c, r, w / 2, h * (0.2 + i * 0.12), w * 0.86, Math.round(h * 0.1), { color: INK })); c.fillStyle = 'rgba(70,52,34,0.4)'; for (let i = 0, y = 0.24 + rows.length * 0.12; y < 0.92; i++, y += 0.075) c.fillRect(w * 0.09, h * y, w * (i % 3 === 2 ? 0.5 : 0.82), h * 0.018); }
export function drawName(c, w, h, { text = '' } = {}) { c.fillStyle = '#efe2bb'; c.fillRect(0, 0, w, h); c.strokeStyle = '#7b5a35'; c.lineWidth = h * 0.05; c.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h - h * 0.12); fit(c, text, w / 2, h * 0.54, w * 0.86, Math.round(h * 0.5), { color: '#2f4a24' }); }

// ---------- The contour map ----------
export const MAP = { x0: -47, x1: 15, z0: -33, z1: 33 }; // what the board shows: the west side of the creek
let contours = null;
function contourLines() { // segments [level, x1, z1, x2, z2, hollow] at every meter
  if (contours) return contours;
  contours = []; const s = 0.5, land = (x, z) => (x > D.creekX(z) - 5.6 ? D.BASE : D.groundAt(x, z));
  for (let x = MAP.x0; x < MAP.x1; x += s) for (let z = MAP.z0; z < MAP.z1; z += s) {
    const q = [[x, z], [x + s, z], [x + s, z + s], [x, z + s]], v = q.map(([a, b]) => land(a, b));
    for (let lv = 0.7; lv < 10; lv++) { const p = []; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; if ((v[i] < lv) !== (v[j] < lv)) { const t = (lv - v[i]) / (v[j] - v[i]); p.push([q[i][0] + (q[j][0] - q[i][0]) * t, q[i][1] + (q[j][1] - q[i][1]) * t]); } } for (let i = 0; i + 1 < p.length; i += 2) contours.push([lv, ...p[i], ...p[i + 1]]); }
  }
  return contours;
}
export function drawMap(c, w, h, { letters = [] } = {}) {
  const X = (x) => ((x - MAP.x0) / (MAP.x1 - MAP.x0)) * w, Y = (z) => ((z - MAP.z0) / (MAP.z1 - MAP.z0)) * h, u = w / 1000;
  c.fillStyle = '#e9efcf'; c.fillRect(0, 0, w, h); c.fillStyle = '#d6e4b2'; for (const [x, z, r] of [[-31, -18, 11], [-9, -19, 14], [-20, 18, 9]]) { const g = c.createRadialGradient(X(x), Y(z), 0, X(x), Y(z), r * 16 * u); g.addColorStop(0, 'rgba(176,206,128,0.7)'); g.addColorStop(1, 'rgba(176,206,128,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
  c.lineCap = 'round'; for (const [lv, a, b, d, e] of contourLines()) {
    c.strokeStyle = '#a8703c'; c.lineWidth = (lv > 4.6 && lv < 4.8 ? 3.4 : 2) * u; c.beginPath(); c.moveTo(X(a), Y(b)); c.lineTo(X(d), Y(e)); c.stroke();
    const mx = (a + d) / 2, mz = (b + e) / 2; if (Math.hypot(mx - D.HILLS.dish[0], mz - D.HILLS.dish[1]) < 7 && Math.floor(Math.atan2(mz - 6, mx + 34) * 6.4) !== Math.floor(Math.atan2(e - 6, d + 34) * 6.4)) { const k = 1.1 / Math.hypot(D.HILLS.dish[0] - mx, D.HILLS.dish[1] - mz); c.beginPath(); c.moveTo(X(mx), Y(mz)); c.lineTo(X(mx + (D.HILLS.dish[0] - mx) * k), Y(mz + (D.HILLS.dish[1] - mz) * k)); c.stroke(); }
  }
  c.strokeStyle = '#5b9fc0'; c.lineWidth = 26 * u; c.lineJoin = 'round'; c.beginPath(); for (let z = MAP.z0 - 1; z <= MAP.z1 + 1; z += 0.5) c.lineTo(X(D.creekX(z)), Y(z)); c.stroke(); c.strokeStyle = '#bfe2ee'; c.lineWidth = 5 * u; c.stroke();
  c.strokeStyle = '#6b4423'; c.lineWidth = 9 * u; c.beginPath(); c.moveTo(X(D.BRIDGE.x0), Y(6)); c.lineTo(X(D.BRIDGE.x1), Y(6)); c.stroke();
  for (const t of D.TRAILS) {
    c.strokeStyle = t.color; c.fillStyle = t.color; c.lineWidth = 6.5 * u; c.setLineDash([17 * u, 11 * u]); c.beginPath(); t.pts.forEach(([x, z]) => c.lineTo(X(x), Y(z))); c.stroke(); c.setLineDash([]);
    const [sx, sz] = t.pts[0]; c.beginPath(); c.arc(X(sx), Y(sz), 11 * u, 0, 7); c.fill(); const n = t.pts.length, a = t.pts[n - 2], b = t.pts[n - 1], g = Math.atan2(b[1] - a[1], b[0] - a[0]); c.save(); c.translate(X(b[0]), Y(b[1])); c.rotate(g); c.beginPath(); c.moveTo(20 * u, 0); c.lineTo(-10 * u, 14 * u); c.lineTo(-10 * u, -14 * u); c.fill(); c.restore();
  }
  letters.forEach((id, i) => { const [x, z] = D.SPOT[id].at; c.fillStyle = '#fffbe9'; c.strokeStyle = INK; c.lineWidth = 3.5 * u; c.beginPath(); c.arc(X(x), Y(z), 23 * u, 0, 7); c.fill(); c.stroke(); fit(c, 'ABCDEF'[i], X(x), Y(z) + 2 * u, 40 * u, Math.round(34 * u), { color: INK }); });
  D.POSTS.forEach((p, i) => { const x = X(p.at[0]), y = Y(p.at[2]); c.fillStyle = WOOD; c.beginPath(); c.roundRect(x - 44 * u, y - 19 * u, 88 * u, 38 * u, 7 * u); c.fill(); fit(c, `POST ${i + 1}`, x, y + 2 * u, 80 * u, Math.round(25 * u)); });
  const kx = X(D.KIOSK[0]), ky = Y(D.KIOSK[2]); c.fillStyle = '#c4452a'; c.beginPath(); c.arc(kx, ky, 9 * u, 0, 7); c.fill(); fit(c, 'YOU ARE HERE', kx - 6 * u, ky + 30 * u, 190 * u, Math.round(25 * u), { color: '#c4452a', align: 'center' });
  c.save(); c.translate(w - 66 * u, 82 * u); c.fillStyle = INK; c.beginPath(); c.moveTo(0, -46 * u); c.lineTo(16 * u, 14 * u); c.lineTo(0, 3 * u); c.lineTo(-16 * u, 14 * u); c.fill(); fit(c, 'N', 0, 38 * u, 60 * u, Math.round(38 * u), { color: INK }); c.restore();
  c.strokeStyle = WOOD; c.lineWidth = 10 * u; c.strokeRect(5 * u, 5 * u, w - 10 * u, h - 10 * u);
}
export function drawStrip(c, w, h, { k = null, letter = '', name = '', color = INK } = {}) {
  c.fillStyle = k === null ? '#4a2f1b' : '#fbf5df'; c.fillRect(0, 0, w, h);
  if (k === null) { c.strokeStyle = 'rgba(244,221,154,0.55)'; c.setLineDash([12, 10]); c.lineWidth = 4; c.strokeRect(8, 8, w - 16, h - 16); c.setLineDash([]); if (name) fit(c, name, w / 2, h / 2, w * 0.8, Math.round(h * 0.26)); return; }
  const v = D.STRIPS[k], y = (q) => h * 0.88 - ((q - 0.4) / 8.6) * h * 0.76, x = (i) => w * 0.1 + (i / (v.length - 1)) * w * 0.86;
  c.strokeStyle = 'rgba(168,112,60,0.35)'; c.lineWidth = 1.5; for (let q = 1; q < 9; q += 2) { c.beginPath(); c.moveTo(x(0), y(q)); c.lineTo(x(60), y(q)); c.stroke(); }
  c.fillStyle = '#a9c07a'; c.beginPath(); c.moveTo(x(0), h * 0.94); v.forEach((q, i) => c.lineTo(x(i), y(q))); c.lineTo(x(60), h * 0.94); c.fill(); c.strokeStyle = '#3c5a26'; c.lineWidth = Math.max(3, h * 0.025); c.lineJoin = 'round'; c.beginPath(); v.forEach((q, i) => c.lineTo(x(i), y(q))); c.stroke();
  c.fillStyle = INK; c.beginPath(); c.arc(x(0), y(v[0]), h * 0.04, 0, 7); c.fill(); c.beginPath(); c.moveTo(x(60) + h * 0.05, y(v[60])); c.lineTo(x(60) - h * 0.03, y(v[60]) - h * 0.05); c.lineTo(x(60) - h * 0.03, y(v[60]) + h * 0.05); c.fill();
  fit(c, letter, w * 0.05, h * 0.2, w * 0.08, Math.round(h * 0.3), { color: '#c4452a' }); if (name) { c.fillStyle = color; c.fillRect(0, 0, w * 0.012, h); }
}

// ---------- Tracks ----------
// One print, about 1 unit long, toes toward -y. dark: the hollow; light: the rim the foot pushed up
const blob = (c, x, y, rx, ry, a = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, 7); c.fill(); };
export const PRINTS = {
  deer: (c) => { for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 0.05, -0.46); c.bezierCurveTo(s * 0.3, -0.2, s * 0.32, 0.3, s * 0.2, 0.42); c.bezierCurveTo(s * 0.1, 0.46, s * 0.05, 0.3, s * 0.05, -0.46); c.fill(); } },
  raccoon: (c) => { blob(c, 0, 0.2, 0.22, 0.16); for (let i = -2; i <= 2; i++) { c.save(); c.translate(i * 0.09, 0.08); c.rotate(i * 0.3); c.beginPath(); c.roundRect(-0.045, -0.5 + Math.abs(i) * 0.05, 0.09, 0.5, 0.045); c.fill(); c.restore(); } },
  bear: (c) => { blob(c, 0, 0.18, 0.36, 0.22); for (let i = -2; i <= 2; i++) { blob(c, i * 0.155, -0.15 + Math.abs(i) * 0.05, 0.072, 0.09); blob(c, i * 0.165, -0.38 + Math.abs(i) * 0.06, 0.025, 0.055); } },
  heron: (c) => { c.lineWidth = 0.07; c.lineCap = 'round'; for (const [x, y] of [[0, -0.48], [-0.3, -0.34], [0.3, -0.34], [0.03, 0.44]]) { c.beginPath(); c.moveTo(0, 0.08); c.lineTo(x, y); c.stroke(); } blob(c, 0, 0.08, 0.07, 0.07); },
  otter: (c) => { blob(c, 0, 0.16, 0.18, 0.15); for (let i = -2; i <= 2; i++) { const a = i * 0.52; blob(c, Math.sin(a) * 0.36, 0.12 - Math.cos(a) * 0.36, 0.075, 0.095, a); c.lineWidth = 0.05; c.beginPath(); c.moveTo(0, 0.1); c.lineTo(Math.sin(a) * 0.32, 0.12 - Math.cos(a) * 0.32); c.stroke(); } },
  boot: (c) => { c.beginPath(); c.roundRect(-0.17, -0.5, 0.34, 0.6, 0.17); c.fill(); c.beginPath(); c.roundRect(-0.14, 0.16, 0.28, 0.32, 0.1); c.fill(); },
};
const SIZE = { deer: 0.3, raccoon: 0.3, bear: 0.42, heron: 0.38, otter: 0.33, boot: 0.42 }, STEP = { deer: 0.46, raccoon: 0.42, bear: 0.58, heron: 0.52, otter: 0.48, boot: 0.58 };
export function stamp(c, who, x, y, angle, size, flip = 1) {
  c.save(); c.translate(x, y); c.rotate(angle); c.scale(size * flip, size);
  const wide = { deer: 0.36, raccoon: 0.4, bear: 0.46, heron: 0.36, otter: 0.45, boot: 0.25 }[who]; // the mud under the whole foot is pressed smooth first, wiping out what was there
  c.fillStyle = '#7d5c41'; c.beginPath(); c.ellipse(0, 0, wide, 0.56, 0, 0, 7); c.fill(); c.strokeStyle = '#a78060'; c.lineWidth = 0.045; c.stroke();
  c.fillStyle = c.strokeStyle = '#3a2618'; PRINTS[who](c);
  if (who === 'boot') { c.strokeStyle = '#8d694c'; c.lineWidth = 0.04; for (let q = -0.4; q < 0.44; q += 0.12) { if (q > 0.06 && q < 0.2) continue; c.beginPath(); c.moveTo(-0.12, q); c.lineTo(-0.04, q - 0.05); c.lineTo(0.04, q); c.lineTo(0.12, q - 0.05); c.stroke(); } }
  c.restore();
}
export function drawMud(c, w, h, { mud = null } = {}) {
  const R = rnd(31), s = w / D.MUD.w; c.fillStyle = '#6d4f37'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 240; i++) { const x = R() * w, y = R() * h, r = 12 + R() * 80, g = c.createRadialGradient(x, y, 0, x, y, r), q = i % 2 ? '142,106,78' : '74,50,34'; g.addColorStop(0, `rgba(${q},0.28)`); g.addColorStop(1, `rgba(${q},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  if (!mud) return;
  for (const { who, line, meets } of mud.lines) { // drawn in the order they walked
    const [x1, y1, x2, y2] = line, len = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1), at = [0, ...meets, 1], spots = [];
    for (let i = 0; i + 1 < at.length; i++) { const gap = (at[i + 1] - at[i]) * len, n = Math.max(1, Math.round(gap / STEP[who])); for (let k = i ? 0 : 1; k < n; k++) spots.push([at[i] + ((at[i + 1] - at[i]) * k) / n, i > 0 && k === 0]); }
    if (who === 'otter') { c.strokeStyle = '#4a3322'; c.lineWidth = 0.05 * s; c.lineCap = 'round'; c.beginPath(); for (let t = 0.02; t < 0.98; t += 0.01) { const q = Math.sin(t * len * 6) * 0.03, px = (x1 + (x2 - x1) * t - Math.sin(a) * q) * s, py = (y1 + (y2 - y1) * t + Math.cos(a) * q) * s; c.lineTo(px, py); } c.stroke(); }
    spots.forEach(([t, meet], i) => { const side = (meet ? 0.02 : who === 'heron' ? 0.03 : 0.09) * (i % 2 ? 1 : -1); stamp(c, who, (x1 + (x2 - x1) * t - Math.sin(a) * side) * s, (y1 + (y2 - y1) * t + Math.cos(a) * side) * s, a + Math.PI / 2, SIZE[who] * s, i % 2 ? 1 : -1); });
  }
}
export function drawTrackChart(c, w, h) { c.fillStyle = PAPER; c.fillRect(0, 0, w, h); D.ANIMALS.forEach((a, i) => { const x = (i % 3 + 0.5) * w / 3, y = (Math.floor(i / 3) + 0.42) * h / 2; stamp(c, a.id, x, y, 0, h * 0.3); fit(c, a.name, x, y + h * 0.235, w / 3 - 20, Math.round(h * 0.075), { color: INK }); }); }

// ---------- Tree rings ----------
const RING = [0, 0.32, 0.6, 1, 1.45];
export function drawLogEnd(c, w, h, { rings = null } = {}) { // the giant's cut end: its rings from 1884 (heart) to 1950 (bark)
  c.fillStyle = '#5d3222'; c.fillRect(0, 0, w, h); const R = w * 0.485, list = rings ? rings.slice(D.LOG_YEARS[0] - D.YEARS.from, D.LOG_YEARS[1] - D.YEARS.from + 1) : Array(67).fill(2), all = list.reduce((a, b) => a + RING[b], 0) + 3; c.fillStyle = '#d99a68'; c.beginPath(); c.arc(w / 2, h / 2, R * 0.94, 0, 7); c.fill();
  const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, R); g.addColorStop(0, 'rgba(150,64,40,0.75)'); g.addColorStop(0.72, 'rgba(186,96,58,0.45)'); g.addColorStop(0.95, 'rgba(240,208,150,0.6)'); c.fillStyle = g; c.beginPath(); c.arc(w / 2, h / 2, R * 0.94, 0, 7); c.fill();
  let r = 3; list.forEach((v, i) => { r += RING[v]; c.strokeStyle = (D.LOG_YEARS[0] + i) % 10 === 0 ? '#4a1d10' : 'rgba(96,42,24,0.8)'; c.lineWidth = v === 1 ? w * 0.0036 : w * 0.0024; const q = (r / all) * R * 0.94; c.beginPath(); for (let a = 0; a <= 64; a++) { const t = (a / 64) * Math.PI * 2, k = q * (1 + 0.012 * Math.sin(t * 5 + 1)); c.lineTo(w / 2 + Math.cos(t) * k, h / 2 + Math.sin(t) * k); } c.stroke(); });
  c.strokeStyle = '#3f1a10'; c.lineWidth = w * 0.006; for (const [t, a, b] of [[0.6, 0.1, 0.8], [2.8, 0, 0.6], [4.5, 0.2, 0.92]]) { c.beginPath(); c.moveTo(w / 2 + Math.cos(t) * R * a, h / 2 + Math.sin(t) * R * a); c.lineTo(w / 2 + Math.cos(t + 0.05) * R * b, h / 2 + Math.sin(t + 0.05) * R * b); c.stroke(); }
}
export function drawSawn(c, w) { // the log's other end, too far up the trunk to count anything on
  const R = rnd(41), m = w / 2; c.fillStyle = '#5d3222'; c.fillRect(0, 0, w, w); c.fillStyle = '#c98a5c'; c.beginPath(); c.arc(m, m, w * 0.465, 0, 7); c.fill(); const g = c.createRadialGradient(m, m, 0, m, m, w * 0.465); g.addColorStop(0, 'rgba(140,58,36,0.8)'); g.addColorStop(0.75, 'rgba(180,90,54,0.5)'); g.addColorStop(1, 'rgba(236,200,140,0.5)'); c.fillStyle = g; c.fill();
  for (let r = 0.02; r < 0.455; r += 0.014 + R() * 0.02) { c.strokeStyle = 'rgba(84,36,20,0.6)'; c.lineWidth = w * (0.002 + R() * 0.003); c.beginPath(); for (let a = 0; a <= 48; a++) { const t = (a / 48) * Math.PI * 2, k = w * r * (1 + 0.02 * Math.sin(t * 4 + 2)); c.lineTo(m + Math.cos(t) * k, m + Math.sin(t) * k); } c.stroke(); }
  c.strokeStyle = '#3f1a10'; c.lineWidth = w * 0.007; for (const [t, b] of [[1.1, 0.36], [3.4, 0.27], [5.3, 0.4]]) { c.beginPath(); c.moveTo(m, m); c.lineTo(m + Math.cos(t) * w * b, m + Math.sin(t) * w * b); c.stroke(); }
}
// A strip of rings, one column a year (each year the same width, so patterns can be compared): dark
// bands are thin years
export function drawRings(c, x, y, year, h, list, { dim = false } = {}) {
  const tone = ['', '#4b1d10', '#a65a34', '#d3935c', '#efc891'], tall = [0, 0.3, 0.55, 0.78, 1]; c.save(); if (dim) c.globalAlpha = 0.5;
  list.forEach((v, i) => { const X = x + i * year; c.fillStyle = '#f3dcb2'; c.fillRect(X, y, year, h); c.fillStyle = tone[v]; c.fillRect(X + 0.5, y + h * (1 - tall[v]), year - 1, h * tall[v]); }); c.strokeStyle = '#5b2c18'; c.lineWidth = 2; c.strokeRect(x, y, year * list.length, h); c.restore();
}
export function drawCore(c, w, h, { list = [], n = 1 } = {}) { c.fillStyle = '#c99a63'; c.fillRect(0, 0, w, h); fit(c, String(n), h * 0.5, h * 0.54, h * 0.7, Math.round(h * 0.7), { color: INK }); const y = (w - h * 1.25) / Math.max(1, list.length); if (list.length) drawRings(c, h, h * 0.2, y, h * 0.6, list); }

// ---------- Marks painted on top of things ----------
export function mark(c, id, x, y, r, color = PAINT) {
  c.save(); c.translate(x, y); c.scale(r, r); c.fillStyle = c.strokeStyle = color; c.lineWidth = 0.17; c.lineCap = c.lineJoin = 'round'; const P = (pts, close = true) => { c.beginPath(); pts.forEach(([a, b]) => c.lineTo(a, b)); if (close) { c.closePath(); c.fill(); } else c.stroke(); };
  switch (id) {
    case 'sun': c.beginPath(); c.arc(0, 0, 0.45, 0, 7); c.fill(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; c.beginPath(); c.moveTo(Math.cos(a) * 0.65, Math.sin(a) * 0.65); c.lineTo(Math.cos(a) * 0.92, Math.sin(a) * 0.92); c.stroke(); } break;
    case 'moon': c.beginPath(); c.arc(0, 0, 0.82, 0.75, Math.PI * 2 - 0.75); c.bezierCurveTo(-0.05, -0.35, -0.05, 0.35, 0.6, 0.56); c.fill(); break;
    case 'drop': c.beginPath(); c.moveTo(0, -0.92); c.bezierCurveTo(0.2, -0.4, 0.62, 0, 0.62, 0.32); c.arc(0, 0.32, 0.62, 0, Math.PI); c.bezierCurveTo(-0.62, 0, -0.2, -0.4, 0, -0.92); c.fill(); break;
    case 'leaf': c.beginPath(); c.moveTo(-0.75, 0.75); c.bezierCurveTo(-0.95, -0.5, 0.2, -0.95, 0.88, -0.88); c.bezierCurveTo(0.95, -0.1, 0.4, 0.95, -0.75, 0.75); c.fill(); c.globalCompositeOperation = 'destination-out'; c.lineWidth = 0.11; c.beginPath(); c.moveTo(-0.6, 0.6); c.lineTo(0.55, -0.55); c.stroke(); break;
    case 'fish': c.beginPath(); c.ellipse(-0.15, 0, 0.62, 0.4, 0, 0, 7); c.fill(); P([[0.35, 0], [0.92, -0.45], [0.92, 0.45]]); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(-0.45, -0.08, 0.09, 0, 7); c.fill(); break;
    case 'snail': c.lineWidth = 0.18; c.beginPath(); for (let a = 0; a < 11; a += 0.2) c.lineTo(-0.12 + Math.cos(a) * a * 0.055, -0.1 + Math.sin(a) * a * 0.055); c.stroke(); P([[-0.75, 0.7], [0.7, 0.7], [0.85, 0.05], [0.72, -0.3]], false); break;
    case 'bird': c.lineWidth = 0.22; c.beginPath(); c.moveTo(-0.92, -0.35); c.quadraticCurveTo(-0.4, -0.65, 0, 0.3); c.quadraticCurveTo(0.4, -0.65, 0.92, -0.35); c.stroke(); break;
    case 'bolt': P([[0.2, -0.95], [-0.6, 0.15], [-0.05, 0.15], [-0.25, 0.95], [0.6, -0.2], [0.05, -0.2], [0.5, -0.95]]); break;
  }
  c.restore();
}
export function drawMark(c, w, h, { id = null, bg = null } = {}) { c.clearRect(0, 0, w, h); if (bg) { c.fillStyle = bg; c.fillRect(0, 0, w, h); } if (!id) return; if (id === 'leaf' || id === 'fish') { const o = document.createElement('canvas'); o.width = w; o.height = h; mark(o.getContext('2d'), id, w / 2, h / 2, w * 0.4); c.drawImage(o, 0, 0); } else mark(c, id, w / 2, h / 2, w * 0.4); }
export function drawWheel(c, w, h, { id = 'sun', done = false } = {}) { drawMark(c, w, h, { id, bg: done ? '#3f6d35' : '#38210f' }); c.strokeStyle = CREAM; c.lineWidth = w * 0.03; c.strokeRect(w * 0.03, w * 0.03, w * 0.94, h * 0.94); }
export function drawBanner(c, w, h) { c.fillStyle = '#d9542b'; c.fillRect(0, 0, w, h); c.fillStyle = CREAM; c.fillRect(0, h * 0.06, w, h * 0.04); c.fillRect(0, h * 0.9, w, h * 0.04); fit(c, 'TRAIL OPEN', w / 2, h * 0.42, w * 0.86, Math.round(h * 0.5)); fit(c, 'PLEASE YIELD TO SLUGS', w / 2, h * 0.76, w * 0.8, Math.round(h * 0.16)); }
