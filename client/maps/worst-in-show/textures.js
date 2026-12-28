// Worst in Show's painted surfaces, all drawn on canvas: knitting (walls, floors, everything), mittens,
// the sweaters and what's on them, count cards, presents and signs.
import * as D from './data.js';

export const RED = '#c8283c', GREEN = '#1f6a50', NAVY = '#1c2450', CREAM = '#fff3dc', MUSTARD = '#e0a02c', TEAL = '#2d97a8', PLUM = '#7d4a9c', PINK = '#e8558f', INK = '#3a1f28', BROWN = '#5b3426';
export const HEAD = 'Chango, sans-serif', TEXT = '"Baloo 2", sans-serif';
export const rnd = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
export function fit(c, text, x, y, max, size, { color = INK, weight = 700, align = 'center', font = TEXT } = {}) { let s = size; c.textAlign = align; c.textBaseline = 'middle'; do { c.font = `${font === HEAD ? 400 : weight} ${s}px ${font}`; s -= 1; } while (c.measureText(text).width > max && s > 8); c.fillStyle = color; c.fillText(text, x, y); }
export function lines(c, text, max) { const out = []; for (const par of String(text).split('\n')) { let row = ''; for (const w of par.split(' ')) { const next = row ? `${row} ${w}` : w; if (c.measureText(next).width > max && row) { out.push(row); row = w; } else row = next; } out.push(row); } return out; }
export const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (v) => Math.round(Math.max(0, Math.min(255, k < 0 ? v * (1 + k) : v + (255 - v) * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };

// ---------- Knitting: every stitch is a V, colored by at(column, row) ----------
export function knit(c, w, h, cols, rows, at) {
  const sw = w / cols, sh = h / rows;
  c.fillStyle = '#2a1820'; c.fillRect(0, 0, w, h); c.lineCap = 'round';
  for (let r = -1; r <= rows; r++) for (let k = 0; k < cols; k++) {
    const col = at(k, (r + rows) % rows), x = k * sw, y = r * sh;
    c.fillStyle = shade(col, -0.34); c.fillRect(x, y, sw + 0.6, sh + 0.6);
    for (const s of [-1, 1]) {
      const a = [x + sw * (0.5 + s * 0.36), y - sh * 0.16], b = [x + sw * (0.5 + s * 0.11), y + sh * 0.84];
      c.strokeStyle = shade(col, -0.16); c.lineWidth = sw * 0.42; c.beginPath(); c.moveTo(a[0], a[1] + sh * 0.07); c.lineTo(b[0], b[1] + sh * 0.07); c.stroke();
      c.strokeStyle = col; c.lineWidth = sw * 0.34; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke();
      c.strokeStyle = shade(col, 0.24); c.lineWidth = sw * 0.08; c.beginPath(); c.moveTo(a[0] - sw * 0.07, a[1] + sh * 0.12); c.lineTo(b[0] - sw * 0.07, b[1] - sh * 0.12); c.stroke();
    }
  }
}
export function rib(c, w, h, cols, rows, color) { knit(c, w, h, cols, rows, () => color); for (let k = 0; k < cols; k += 2) { const x = (k + 1) * w / cols, g = c.createLinearGradient(x - 2, 0, x + w / cols + 2, 0); g.addColorStop(0, 'rgba(40,10,20,0)'); g.addColorStop(0.5, 'rgba(40,10,20,0.4)'); g.addColorStop(1, 'rgba(40,10,20,0)'); c.fillStyle = g; c.fillRect(x - 2, 0, w / cols + 4, h); } }
const ART = {
  flake: ['....#....', '.#..#..#.', '..#.#.#..', '...###...', '#########', '...###...', '..#.#.#..', '.#..#..#.', '....#....'],
  tree: ['....#....', '...###...', '..#####..', '...###...', '..#####..', '.#######.', '#########', '....#....', '....#....'],
  deer: ['#.#......', '.##......', '..##.....', '.###.....', '#######..', '..######.', '..######.', '..#...#..', '..#...#..'],
  heart: ['.........', '.##...##.', '####.####', '#########', '.#######.', '..#####..', '...###...', '....#....', '.........'],
};
const inArt = (name, x, y) => ART[name][y]?.[x] === '#';
// The loud walls: a pattern per room, 32 stitches wide, that repeats in both directions
export const WALLS = {
  hall: (k, r) => { const y = r % 32; if (y < 2 || y > 29) return CREAM; if (y < 5) return (k + y) % 4 < 2 ? RED : CREAM; if (y > 26) return (k - y + 64) % 4 < 2 ? TEAL : CREAM; const x = k % 16; if (y >= 11 && y < 20 && x >= 3 && x < 12) return inArt(k < 16 ? 'flake' : 'deer', x - 3, y - 11) ? CREAM : NAVY; return (k * 7 + y * 13) % 41 === 0 ? CREAM : NAVY; },
  hem: (k, r) => { const y = r % 16; return y < 3 ? CREAM : y < 5 ? ((k + r) % 2 ? RED : CREAM) : (k % 8 === 4 && y === 10) ? MUSTARD : GREEN; },
  left: (k, r) => { const y = r % 16, z = Math.abs((k % 16) - 8); return Math.abs(y - z) < 2 ? CREAM : Math.abs(y - z - 4) < 1 ? PINK : RED; },
  right: (k, r) => { const x = k % 16, y = r % 16, d = Math.abs(x - 8) + Math.abs(y - 8); return d === 7 ? CREAM : d < 3 ? MUSTARD : d < 5 ? CREAM : GREEN; },
  collar: (k, r) => { const y = r % 32, x = k % 16; if (y >= 12 && y < 21 && x >= 3 && x < 12) return inArt('heart', x - 3, y - 12) ? PINK : PLUM; return y % 10 === 2 ? MUSTARD : PLUM; },
};
export const drawWall = (name) => (c, w, h) => knit(c, w, h, 32, 32, WALLS[name]);
export const drawFloor = (a, b, line = CREAM) => (c, w, h) => knit(c, w, h, 32, 32, (k, r) => (k % 16 === 0 || r % 16 === 0 ? line : (Math.floor(k / 16) + Math.floor(r / 16)) % 2 ? a : b));
export const drawPlain = (color, n = 12) => (c, w, h) => knit(c, w, h, n, n, () => color);
export const drawStripes = (list, n = 16) => (c, w, h) => knit(c, w, h, n, n, (k, r) => list[Math.floor(r / (n / list.length))]);
export const drawRib = (color, n = 12) => (c, w, h) => rib(c, w, h, n, n, color);
// A mountain: snow on top (v = 1), blue shade lower down, with a zigzag snow line
export const drawMountain = (c, w, h) => knit(c, w, h, 48, 28, (k, r) => (r + Math.abs((k % 8) - 4) < 13 ? '#f4f8ff' : (k * 5 + r * 3) % 17 === 0 ? '#aebce4' : '#7f90c4'));
export const drawTreeWool = (c, w, h) => knit(c, w, h, 48, 16, (k, r) => (r > 12 ? CREAM : (k * 5 + r * 11) % 37 === 0 ? MUSTARD : (k + r * 2) % 9 === 0 ? '#2f8a66' : GREEN));

// A soft overlay of little Vs, so flat pictures read as knitted too
export function wool(c, w, h, s = 14) { c.save(); c.globalCompositeOperation = 'source-atop'; c.lineCap = 'round'; for (let y = 0; y < h; y += s * 0.8) for (let x = 0; x < w; x += s) { c.strokeStyle = 'rgba(40,10,20,0.17)'; c.lineWidth = s * 0.16; c.beginPath(); c.moveTo(x, y); c.lineTo(x + s / 2, y + s * 0.72); c.lineTo(x + s, y); c.stroke(); c.strokeStyle = 'rgba(255,255,255,0.13)'; c.beginPath(); c.moveTo(x + s * 0.25, y); c.lineTo(x + s * 0.5, y + s * 0.4); c.stroke(); } c.restore(); }

// ---------- Mittens ----------
export function drawMitten(c, w, h, { c: col = 0, m = 0, s = 1, h: hand = 'L', n = 0, peg = 1 } = {}) {
  c.clearRect(0, 0, w, h); c.save(); if (hand === 'R') { c.translate(w, 0); c.scale(-1, 1); } // (palm side: a left mitten's thumb is on the right)
  const color = D.MITTEN_COLORS[col], u = w / 100, body = () => { c.beginPath(); c.moveTo(22 * u, 96 * u); c.lineTo(20 * u, 45 * u); c.bezierCurveTo(20 * u, 8 * u, 66 * u, 8 * u, 66 * u, 45 * u); c.lineTo(66 * u, 58 * u); c.bezierCurveTo(72 * u, 46 * u, 78 * u, 42 * u, 86 * u, 46 * u); c.bezierCurveTo(95 * u, 52 * u, 88 * u, 66 * u, 78 * u, 78 * u); c.lineTo(66 * u, 92 * u); c.lineTo(66 * u, 96 * u); c.closePath(); };
  c.lineJoin = 'round'; body(); c.fillStyle = color; c.fill();
  c.fillStyle = CREAM; const cell = 3.7 * u; const at = [43 * u - cell * 4.5, 34 * u];
  if (m === 2) { c.beginPath(); c.arc(43 * u, 51 * u, 15 * u, 0, 7); c.fill(); c.fillStyle = color; for (const [x, y] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) { c.beginPath(); c.arc((43 + x) * u, (51 + y) * u, 2.6 * u, 0, 7); c.fill(); } } else ART[m === 0 ? 'flake' : 'tree'].forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#') c.fillRect(at[0] + x * cell, at[1] + y * cell, cell + 0.5, cell + 0.5); }));
  c.fillStyle = CREAM; for (let i = 0; i < s; i++) c.fillRect(21 * u, (74 + i * 7.4) * u, 45 * u, 3.6 * u);
  wool(c, w, h * 0.72, 6 * u); body(); c.strokeStyle = shade(color, -0.45); c.lineWidth = 2 * u; c.stroke();
  c.fillStyle = CREAM; c.beginPath(); c.roundRect(17 * u, 96 * u, 53 * u, 25 * u, 6 * u); c.fill(); c.strokeStyle = shade('#fff3dc', -0.35); c.lineWidth = 1.4 * u; for (let x = 24; x < 68; x += 7) { c.beginPath(); c.moveTo(x * u, 98 * u); c.lineTo(x * u, 119 * u); c.globalAlpha = 0.35; c.stroke(); c.globalAlpha = 1; }
  c.restore(); const cx = hand === 'R' ? w - 43.5 * u : 43.5 * u; c.fillStyle = CREAM; c.beginPath(); c.arc(cx, 108.5 * u, 11 * u, 0, 7); c.fill(); fit(c, String(n), cx, 110 * u, 40 * u, 25 * u, { color: INK, font: HEAD }); void peg;
}

// ---------- A sweater, and everything a judge might look at ----------
const DUOS = [[RED, GREEN], ['#ee7b2d', '#ee6fa8'], [MUSTARD, PLUM], [TEAL, BROWN]];
// necks: how many neck holes; bare: what isn't there yet { wool, sleeves, lights, trim, front }
export function drawSweater(c, w, h, { look = [0, 0, 0, 0, 0], necks = 1, cells = null, missing = {}, sizes = null, t = 0 } = {}) {
  c.clearRect(0, 0, w, h);
  const [duo, pattern, neck, edge, extra] = look, [A, B] = missing.wool ? ['#e9dcc4', '#d9c8a8'] : DUOS[duo], u = h / 100, sl = 21 * u, x0 = w * 0.5 - (w - 2 * sl - 8 * u) / 2, x1 = w - x0, y0 = 20 * u, y1 = 90 * u, trimmed = !missing.trim;
  const paint = (path, k) => { c.save(); path(); c.fillStyle = A; c.fill(); c.clip(); c.fillStyle = B; const s = 11 * u;
    if (!missing.wool) {
      if (pattern === 0) for (let y = y0 + s * 0.4; y < y1 + s; y += s * 1.6) c.fillRect(0, y, w, s * 0.8);
      if (pattern === 1) for (let y = y0; y < y1 + s; y += s * 1.7) { c.beginPath(); for (let x = -s, i = 0; x < w + s; x += s * 0.7, i++) c.lineTo(x, y + (i % 2 ? s * 0.55 : -s * 0.05)); c.strokeStyle = B; c.lineWidth = s * 0.5; c.lineJoin = 'miter'; c.stroke(); }
      if (pattern === 2) for (let y = y0 + s * 0.4, j = 0; y < y1 + s; y += s * 1.05, j++) for (let x = (j % 2) * s * 0.7; x < w; x += s * 1.4) { c.beginPath(); c.arc(x, y, s * 0.31, 0, 7); c.fill(); }
      if (pattern === 3) for (let y = y0 + s * 0.6; y < y1 + s; y += s * 2) for (let x = s * 0.7; x < w + s; x += s * 1.5) { c.beginPath(); c.moveTo(x, y - s * 0.85); c.lineTo(x + s * 0.62, y); c.lineTo(x, y + s * 0.85); c.lineTo(x - s * 0.62, y); c.fill(); }
    }
    wool(c, w, h, 3.1 * u); c.restore(); path(); c.strokeStyle = shade(missing.wool ? '#b99f78' : RED, -0.6); c.lineWidth = 0.9 * u; if (missing.wool) c.setLineDash([3 * u, 2 * u]); c.stroke(); c.setLineDash([]); void k; };
  // sleeves: two on a sweater for one, four on ours
  const sleeves = necks > 1 ? [[-1, 0], [-1, 1], [1, 0], [1, 1]] : [[-1, 0.4], [1, 0.4]], tips = [];
  if (!missing.sleeves) sleeves.forEach(([s, k], i) => { const X = s < 0 ? x0 + 2 * u : x1 - 2 * u, ya = y0 + 3 * u + k * 26 * u, len = 19 * u, drop = necks > 1 ? 16 * u : 34 * u, wide = 15 * u, tip = [X + s * len, ya + drop + wide * 0.5]; tips.push(tip); paint(() => { c.beginPath(); c.moveTo(X, ya); c.lineTo(X + s * len, ya + drop); c.lineTo(X + s * (len - 5 * u), ya + drop + wide); c.lineTo(X, ya + wide * 1.35); c.closePath(); }, i); c.save(); c.translate(tip[0] - s * 1.6 * u, tip[1]); c.rotate(s * -0.32); c.fillStyle = CREAM; c.beginPath(); c.roundRect(-3 * u, -9 * u, 6 * u, 18 * u, 2 * u); c.fill(); c.strokeStyle = INK; c.lineWidth = 0.6 * u; c.stroke(); c.restore(); if (extra === 2 && trimmed) { const hx = X + s * len * 0.5, hy = ya + drop * 0.5 + wide * 0.62; c.fillStyle = '#d81e4a'; heart(c, hx, hy, 3.4 * u); c.lineJoin = 'round'; for (const [color, wide] of [[INK, 3], [CREAM, 1.9]]) { c.strokeStyle = color; c.lineWidth = wide * u; c.stroke(); } c.fill(); } });
  if (extra === 3 && trimmed) { c.strokeStyle = shade(B, -0.1); c.lineWidth = 3.4 * u; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1 - 6 * u, y1 - 3 * u); c.bezierCurveTo(x1 + 8 * u, y1 + 6 * u, x1 + 14 * u, y1 - 6 * u, x1 + 7 * u, y1 - 12 * u); c.stroke(); c.fillStyle = CREAM; c.beginPath(); c.arc(x1 + 7 * u, y1 - 12.5 * u, 3.2 * u, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 0.6 * u; c.stroke(); }
  paint(() => { c.beginPath(); c.moveTo(x0, y0 + 4 * u); c.quadraticCurveTo(x0 + 1 * u, y0, x0 + 6 * u, y0); c.lineTo(x1 - 6 * u, y0); c.quadraticCurveTo(x1 - 1 * u, y0, x1, y0 + 4 * u); c.lineTo(x1 - 1 * u, y1); c.lineTo(x0 + 1 * u, y1); c.closePath(); }, 9);
  // the front, stitch by stitch
  if (cells && !missing.front) { const s = (necks > 1 ? 4.7 : 4) * u, X = w / 2 - s * 4.5, Y = (necks > 1 ? 36 : 40) * u; c.fillStyle = CREAM; c.beginPath(); c.roundRect(X - 2.4 * u, Y - 2.4 * u, s * 9 + 4.8 * u, s * 9 + 4.8 * u, 3 * u); c.fill(); c.strokeStyle = INK; c.lineWidth = 0.6 * u; c.stroke(); cells.forEach((v, i) => { if (v === 1) { c.fillStyle = RED; c.fillRect(X + (i % 9) * s, Y + Math.floor(i / 9) * s, s + 0.4, s + 0.4); } }); }
  if (trimmed) {
    if (extra === 0) for (const X of [x0 + 7 * u, x1 - 23 * u]) { c.fillStyle = CREAM; c.beginPath(); c.roundRect(X, y1 - 24 * u, 16 * u, 15 * u, [0, 0, 4 * u, 4 * u]); c.fill(); c.strokeStyle = INK; c.lineWidth = 0.7 * u; c.stroke(); c.fillStyle = B; c.fillRect(X, y1 - 24 * u, 16 * u, 3.4 * u); }
    if (extra === 1) for (const y of [28, 52, 76]) for (const X of necks > 1 ? [x0 + 14 * u, x1 - 14 * u] : [x0 + 9 * u]) { c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(X, y * u, 5.2 * u, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 0.8 * u; c.stroke(); c.fillStyle = INK; for (const [a, b] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) { c.beginPath(); c.arc(X + a * u, y * u + b * u, 0.85 * u, 0, 7); c.fill(); } }
  }
  // necks
  for (let i = 0; i < necks; i++) { const X = necks === 1 ? w / 2 : x0 + ((i + 0.5) / necks) * (x1 - x0), nw = Math.min(11 * u, (x1 - x0) / necks * 0.33); drawNeck(c, X, y0, nw, u, missing.trim ? -1 : neck, A, B); }
  // the edge
  if (trimmed) { const n = Math.round((x1 - x0) / (7 * u)), at = (i) => x0 + 1 * u + ((i + 0.5) / n) * (x1 - x0 - 2 * u);
    c.fillStyle = B; c.fillRect(x0 + 1 * u, y1 - 3.6 * u, x1 - x0 - 2 * u, 3.6 * u);
    if (edge === 0) for (let i = 0; i < n; i++) { c.fillStyle = [CREAM, '#ffd23f', '#ff8fc7'][i % 3]; c.beginPath(); c.arc(at(i), y1 + 1.4 * u, 3.1 * u, 0, 7); c.fill(); c.strokeStyle = 'rgba(58,31,40,0.6)'; c.lineWidth = 0.5 * u; c.stroke(); }
    if (edge === 1) { c.strokeStyle = CREAM; c.lineWidth = 0.9 * u; for (let x = x0 + 2 * u; x < x1 - 1 * u; x += 1.9 * u) { c.beginPath(); c.moveTo(x, y1 - 1 * u); c.lineTo(x + Math.sin(x) * 0.6 * u, y1 + 8 * u); c.stroke(); } }
    if (edge === 2) { const R = rnd(7); for (let x = x0; x < x1; x += 0.8 * u) for (let k = 0; k < 2; k++) { c.strokeStyle = ['#e8f4ff', '#a9cfe8', '#ffffff', '#8fb6d6'][Math.floor(R() * 4)]; c.lineWidth = 0.6 * u; const a = R() * 6.3, l = 4.6 * u; c.beginPath(); c.moveTo(x, y1); c.lineTo(x + Math.cos(a) * l, y1 + Math.sin(a) * l); c.stroke(); } }
    if (edge === 3) for (let i = 0; i < n; i += 2) { const X = at(i); c.strokeStyle = '#ffd23f'; c.lineWidth = 0.9 * u; c.beginPath(); c.moveTo(X, y1); c.lineTo(X, y1 + 3 * u); c.stroke(); c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(X, y1 + 3.2 * u, 1.7 * u, 0, 7); c.fill(); c.beginPath(); c.moveTo(X - 1.2 * u, y1 + 4 * u); c.lineTo(X + 1.2 * u, y1 + 4 * u); c.lineTo(X + 2.8 * u, y1 + 9.4 * u); c.lineTo(X - 2.8 * u, y1 + 9.4 * u); c.fill(); }
  }
  if (necks > 1 && !missing.lights) { c.strokeStyle = '#20381f'; c.lineWidth = 0.7 * u; c.beginPath(); for (let i = 0; i <= 60; i++) c.lineTo(x0 + 3 * u + (i / 60) * (x1 - x0 - 6 * u), 29.5 * u + Math.abs(Math.sin(i / 60 * Math.PI * 5)) * 3 * u); c.stroke(); for (let i = 0; i < 16; i++) { const f = (i + 0.5) / 16, X = x0 + 3 * u + f * (x1 - x0 - 6 * u), Y = 31 * u + Math.abs(Math.sin(f * Math.PI * 5)) * 3 * u; c.fillStyle = D.BULB_COLORS[(i + t) % 5]; c.beginPath(); c.ellipse(X, Y, 1.4 * u, 2 * u, 0, 0, 7); c.fill(); } }
  if (sizes) sizes.forEach((s, i) => { const [sd, k] = [[-1, 0], [-1, 1], [1, 0], [1, 1]][i], X = sd < 0 ? 11 * u : w - 11 * u, Y = y0 + 11 * u + k * 34 * u; c.save(); c.translate(X, Y); c.rotate(sd * 0.05); c.fillStyle = D.SLEEVES[i].color; c.beginPath(); c.roundRect(-10 * u, -9 * u, 20 * u, 18 * u, 2 * u); c.fill(); c.fillStyle = CREAM; c.beginPath(); c.roundRect(-8.6 * u, -7.6 * u, 17.2 * u, 15.2 * u, 1.4 * u); c.fill(); fit(c, D.SLEEVES[i].name.toUpperCase(), 0, -4.4 * u, 15 * u, 4.4 * u, { weight: 800 }); fit(c, String(s), 0, 2.6 * u, 15 * u, 10 * u, { font: HEAD, color: RED }); c.restore(); });
}
function heart(c, x, y, r) { c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 2, y - r * 0.4, x - r * 0.9, y - r * 1.5, x, y - r * 0.45); c.bezierCurveTo(x + r * 0.9, y - r * 1.5, x + r * 2, y - r * 0.4, x, y + r); c.fill(); }
function drawNeck(c, x, y, r, u, kind, A, B) {
  const hole = (yy, ry) => { c.fillStyle = INK; c.beginPath(); c.ellipse(x, yy, r * 0.82, ry, 0, 0, 7); c.fill(); };
  c.strokeStyle = INK; c.lineWidth = 0.7 * u;
  if (kind === 0) { c.fillStyle = B; c.beginPath(); c.roundRect(x - r, y - 13 * u, r * 2, 16 * u, 3 * u); c.fill(); c.stroke(); c.strokeStyle = 'rgba(40,10,20,0.3)'; for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(x + k * r * 0.27, y - 9 * u); c.lineTo(x + k * r * 0.27, y + 2 * u); c.stroke(); } hole(y - 11.4 * u, 1.8 * u); return; }
  if (kind === 2) { c.fillStyle = B; c.beginPath(); c.moveTo(x - r * 1.5, y + 3 * u); c.bezierCurveTo(x - r * 1.7, y - 16 * u, x - r * 0.3, y - 18.5 * u, x, y - 18.5 * u); c.bezierCurveTo(x + r * 0.3, y - 18.5 * u, x + r * 1.7, y - 16 * u, x + r * 1.5, y + 3 * u); c.closePath(); c.fill(); c.stroke(); c.fillStyle = INK; c.beginPath(); c.ellipse(x, y - 6.4 * u, r * 0.86, 8.6 * u, 0, 0, 7); c.fill(); return; }
  c.fillStyle = CREAM; c.beginPath(); c.ellipse(x, y + 0.6 * u, r * 1.18, 3.6 * u, 0, 0, 7); c.fill(); c.stroke(); hole(y, 2.3 * u);
  if (kind === 1) { for (let k = 0; k < 15; k++) { const a = (k / 14) * Math.PI, X = x + Math.cos(a) * r * 1.35, Y = y + 1 * u + Math.sin(a) * 5 * u; c.fillStyle = k % 2 ? '#fff' : '#ffd9e8'; c.beginPath(); c.arc(X, Y, 2.7 * u, 0, 7); c.fill(); c.strokeStyle = 'rgba(58,31,40,0.55)'; c.lineWidth = 0.5 * u; c.stroke(); } }
  if (kind === 3) { const Y = y + 8 * u; c.fillStyle = '#ffd23f'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x, Y); c.lineTo(x + s * 9 * u, Y - 5 * u); c.lineTo(x + s * 9 * u, Y + 5 * u); c.closePath(); c.fill(); c.stroke(); } c.fillStyle = RED; c.beginPath(); c.arc(x, Y, 2.1 * u, 0, 7); c.fill(); c.stroke(); }
  void A;
}
// One of the last eight entries, framed, with its three scores
export function drawPast(c, w, h, { i = 0, look = [0, 0, 0, 0, 0], scores = [1, 1, 1] } = {}) {
  c.fillStyle = '#f7e7c4'; c.fillRect(0, 0, w, h); const [year, who] = D.PAST[i]; fit(c, `${year} · ${who}`, w / 2, h * 0.07, w * 0.9, h * 0.065, { font: HEAD, color: RED });
  const o = c.canvas.ownerDocument?.createElement('canvas') ?? document.createElement('canvas'); o.width = Math.round(w * 0.8); o.height = Math.round(h * 0.62); drawSweater(o.getContext('2d'), o.width, o.height, { look, cells: null }); c.drawImage(o, w * 0.1, h * 0.13);
  D.JUDGES.forEach((j, k) => { const x = w * (0.2 + k * 0.3), y = h * 0.875; c.fillStyle = j.color; c.beginPath(); c.arc(x, y - h * 0.02, h * 0.078, 0, 7); c.fill(); c.fillStyle = CREAM; c.beginPath(); c.arc(x, y - h * 0.02, h * 0.064, 0, 7); c.fill(); fit(c, String(scores[k]), x, y - h * 0.015, h * 0.11, h * 0.078, { font: HEAD, color: INK }); fit(c, j.name, x, y + h * 0.088, w * 0.28, h * 0.044, { weight: 700 }); });
}

// ---------- The Clacker's board and the count cards ----------
export function drawGrid(c, w, h, { grid = [], on = true, done = false } = {}) { c.fillStyle = on ? CREAM : '#a99a86'; c.fillRect(0, 0, w, h); const s = w / 9; for (let i = 0; i < 81; i++) { const x = (i % 9) * s, y = Math.floor(i / 9) * s; if (grid[i] === 1) { c.fillStyle = RED; c.fillRect(x, y, s, s); c.strokeStyle = shade(RED, 0.28); c.lineWidth = s * 0.16; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + s * 0.2, y + s * 0.22); c.lineTo(x + s * 0.5, y + s * 0.78); c.lineTo(x + s * 0.8, y + s * 0.22); c.stroke(); } else if (grid[i] === 2 && !done) { c.strokeStyle = 'rgba(58,31,40,0.45)'; c.lineWidth = s * 0.07; c.beginPath(); c.moveTo(x + s * 0.34, y + s * 0.34); c.lineTo(x + s * 0.66, y + s * 0.66); c.moveTo(x + s * 0.66, y + s * 0.34); c.lineTo(x + s * 0.34, y + s * 0.66); c.stroke(); } } c.strokeStyle = 'rgba(58,31,40,0.55)'; for (let k = 0; k <= 9; k++) { c.lineWidth = k % 3 ? w * 0.003 : w * 0.007; c.beginPath(); c.moveTo(k * s, 0); c.lineTo(k * s, h); c.moveTo(0, k * s); c.lineTo(w, k * s); c.stroke(); } }
export function drawCounts(c, w, h, { list = [], kind = 'ROW' } = {}) {
  c.fillStyle = kind === 'ROW' ? RED : GREEN; c.fillRect(0, 0, w, h); c.fillStyle = CREAM; c.fillRect(w * 0.03, h * 0.03, w * 0.94, h * 0.94); fit(c, kind === 'ROW' ? 'ROW COUNTS' : 'COLUMN COUNTS', w / 2, h * 0.095, w * 0.86, h * 0.072, { font: HEAD, color: kind === 'ROW' ? RED : GREEN });
  fit(c, kind === 'ROW' ? 'top to bottom, each read left to right' : 'left to right, each read top to bottom', w / 2, h * 0.158, w * 0.86, h * 0.04, {});
  list.forEach((r, i) => { const y = h * (0.235 + i * 0.083); c.fillStyle = i % 2 ? '#fbe6c4' : '#fff9ec'; c.fillRect(w * 0.06, y - h * 0.039, w * 0.88, h * 0.078); fit(c, `${kind === 'ROW' ? 'Row' : 'Column'} ${i + 1}`, w * 0.09, y, w * 0.34, h * 0.048, { align: 'left', color: '#7a5560' }); fit(c, r.join('   '), w * 0.7, y + h * 0.004, w * 0.44, h * 0.062, { font: HEAD }); });
}

// ---------- Presents, tags, signs, faces ----------
export const drawWrap = (k) => (c, w, h) => {
  const s = w / 8; c.fillStyle = [CREAM, TEAL, GREEN, PLUM, NAVY, '#d9a62e'][k]; c.fillRect(0, 0, w, h);
  if (k === 0) { c.fillStyle = RED; for (let i = 0; i < 8; i += 2) c.fillRect(i * s, 0, s, h); }
  if (k === 1) { c.fillStyle = CREAM; for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { c.beginPath(); c.arc((i * 2 + (j % 2) + 0.5) * s, (j + 0.5) * s, s * 0.32, 0, 7); c.fill(); } }
  if (k === 2) { c.fillStyle = 'rgba(200,40,60,0.6)'; for (let i = 0; i < 8; i += 4) { c.fillRect(i * s, 0, s * 1.6, h); c.fillRect(0, i * s, w, s * 1.6); } c.fillStyle = MUSTARD; for (let i = 2.6; i < 8; i += 4) { c.fillRect(i * s, 0, s * 0.18, h); c.fillRect(0, i * s, w, s * 0.18); } }
  if (k === 3) { c.strokeStyle = '#ffd23f'; c.lineWidth = s * 0.45; for (let y = s; y < h; y += s * 2) { c.beginPath(); for (let i = 0; i <= 8; i++) c.lineTo(i * s, y + (i % 2 ? s * 0.6 : -s * 0.3)); c.stroke(); } }
  if (k === 4) for (const [a, b] of [[0, 0], [4, 4], [0.5, 4.4], [4.4, 0.3]]) ART.flake.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#') { c.fillStyle = CREAM; c.fillRect((a + 0.35 + x * 0.34) * s, (b + 0.35 + y * 0.34) * s, s * 0.36, s * 0.36); } }));
  wool(c, w, h, w / 22);
};
export function drawTag(c, w, h, { text = '', sub = '', color = RED, bg = CREAM } = {}) { c.fillStyle = color; c.fillRect(0, 0, w, h); const e = Math.min(w, h) * 0.07; c.fillStyle = bg; c.fillRect(e, e, w - e * 2, h - e * 2); const room = Math.min(w * 0.86, w - e * 4); fit(c, text, w / 2, sub ? h * 0.4 : h * 0.53, room, h * (sub ? 0.4 : 0.56), { font: HEAD, color }); if (sub) fit(c, sub, w / 2, h * 0.76, room, h * 0.24, {}); }
export function drawNote(c, w, h, { title = '', text = '' } = {}) { c.fillStyle = CREAM; c.fillRect(0, 0, w, h); c.strokeStyle = RED; c.lineWidth = w * 0.014; c.setLineDash([w * 0.035, w * 0.022]); c.strokeRect(w * 0.035, w * 0.035, w * 0.93, h - w * 0.07); c.setLineDash([]); fit(c, title, w / 2, h * 0.105, w * 0.84, h * 0.085, { font: HEAD, color: RED }); let s = h * 0.05, rows; do { c.font = `600 ${s}px ${TEXT}`; rows = lines(c, text, w * 0.84); s -= 1; } while (rows.length * s * 1.28 > h * 0.76 && s > 9); c.fillStyle = INK; c.textAlign = 'left'; c.textBaseline = 'top'; rows.forEach((r, i) => c.fillText(r, w * 0.08, h * 0.18 + i * s * 1.28)); }
export function drawPoster(c, w, h) { knit(c, w, h, 44, Math.round(44 * h / w), (k, r) => (r < 2 || k < 2 || k > 41 || r > 44 * h / w - 3 ? CREAM : RED)); fit(c, 'UGLY SWEATER', w / 2, h * 0.24, w * 0.84, h * 0.19, { font: HEAD, color: CREAM }); fit(c, 'CONTEST', w / 2, h * 0.47, w * 0.84, h * 0.24, { font: HEAD, color: '#ffd23f' }); fit(c, 'Tonight, 9 o\'clock · Lower Purl', w / 2, h * 0.7, w * 0.8, h * 0.11, { color: CREAM }); fit(c, 'December 1976', w / 2, h * 0.84, w * 0.8, h * 0.1, { color: CREAM }); }
export function drawHeat(c, w, h, { n = 1, used = false } = {}) { c.fillStyle = used ? '#8d8794' : RED; c.beginPath(); c.arc(w / 2, h / 2, w * 0.48, 0, 7); c.fill(); c.fillStyle = CREAM; for (let i = 0; i < n; i++) { c.beginPath(); c.arc(w * (0.5 + (i - (n - 1) / 2) * 0.24), h / 2, w * 0.09, 0, 7); c.fill(); } }
export function drawScore(c, w, h, { text = '10', color = RED } = {}) { c.clearRect(0, 0, w, h); c.fillStyle = color; c.beginPath(); c.arc(w / 2, h / 2, w * 0.49, 0, 7); c.fill(); c.fillStyle = CREAM; c.beginPath(); c.arc(w / 2, h / 2, w * 0.41, 0, 7); c.fill(); fit(c, text, w / 2, h * 0.52, w * 0.7, h * 0.5, { font: HEAD, color }); }
export function drawFlag(c, w, h, { color = '#8d8794', text = '' } = {}) { c.fillStyle = color; c.fillRect(0, 0, w, h); fit(c, text.toUpperCase(), w / 2, h * 0.53, w * 0.86, h * 0.5, { font: HEAD, color: CREAM }); }
export function drawHouse(c, w, h, { color = RED } = {}) { knit(c, w, h, 28, 24, () => color); c.fillStyle = '#ffd873'; for (const x of [0.12, 0.62]) for (const y of [0.16, 0.56]) { c.fillStyle = CREAM; c.fillRect(w * (x - 0.02), h * (y - 0.02), w * 0.3, h * 0.3); c.fillStyle = '#ffd873'; c.fillRect(w * x, h * y, w * 0.26, h * 0.26); c.fillStyle = CREAM; c.fillRect(w * (x + 0.12), h * y, w * 0.02, h * 0.26); c.fillRect(w * x, h * (y + 0.12), w * 0.26, h * 0.02); } c.fillStyle = CREAM; c.fillRect(w * 0.415, h * 0.6, w * 0.17, h * 0.4); c.fillStyle = '#7a4a34'; c.fillRect(w * 0.435, h * 0.63, w * 0.13, h * 0.37); c.fillStyle = '#ffd873'; c.fillRect(w * 0.462, h * 0.67, w * 0.076, h * 0.1); c.beginPath(); c.arc(w * 0.545, h * 0.83, w * 0.009, 0, 7); c.fill(); }
// What a judge is shouting
export function drawBubble(c, w, h, { text = '', who = '', color = RED } = {}) { c.clearRect(0, 0, w, h); c.fillStyle = color; c.beginPath(); c.roundRect(4, 4, w - 8, h * 0.8, h * 0.2); c.fill(); c.beginPath(); c.moveTo(w * 0.45, h * 0.78); c.lineTo(w * 0.5, h * 0.99); c.lineTo(w * 0.55, h * 0.78); c.fill(); c.fillStyle = CREAM; c.beginPath(); c.roundRect(18, 18, w - 36, h * 0.8 - 28, h * 0.15); c.fill(); fit(c, who, w / 2, h * 0.2, w * 0.8, h * 0.17, { color }); fit(c, text, w / 2, h * 0.5, w * 0.9, h * 0.28, { font: HEAD }); }
// The washing machine's sides: pressed enamel with vents, screws, a maker's plate and a few old stickers
export function drawPanel(c, w, h, { text = '', back = false } = {}) {
  c.fillStyle = '#efe8dc'; c.fillRect(0, 0, w, h); const e = w * 0.07;
  for (const [y0, y1] of [[0.03, 0.62], [0.65, 0.97]]) { c.fillStyle = '#e2d9ca'; c.beginPath(); c.roundRect(e, h * y0, w - e * 2, h * (y1 - y0), w * 0.05); c.fill(); c.strokeStyle = '#fffaf0'; c.lineWidth = w * 0.014; c.stroke(); c.strokeStyle = 'rgba(70,50,60,0.35)'; c.lineWidth = w * 0.006; c.beginPath(); c.roundRect(e + w * 0.02, h * y0 + w * 0.02, w - e * 2 - w * 0.04, h * (y1 - y0) - w * 0.04, w * 0.04); c.stroke(); for (const x of [e + w * 0.06, w - e - w * 0.06]) for (const y of [h * y0 + w * 0.06, h * y1 - w * 0.06]) { c.fillStyle = '#a7a2a8'; c.beginPath(); c.arc(x, y, w * 0.014, 0, 7); c.fill(); } }
  c.fillStyle = '#5a4b58'; for (let i = 0; i < 6; i++) { c.beginPath(); c.roundRect(w * 0.26, h * (0.7 + i * 0.036), w * 0.48, h * 0.013, h * 0.006); c.fill(); }
  c.fillStyle = TEAL; c.beginPath(); c.roundRect(w * 0.17, h * 0.1, w * 0.66, h * 0.07, w * 0.02); c.fill(); fit(c, text, w / 2, h * 0.137, w * 0.6, h * 0.04, { color: CREAM, font: HEAD, weight: 400 });
  if (!back) { c.save(); c.translate(w * 0.36, h * 0.36); c.rotate(-0.16); c.fillStyle = MUSTARD; c.beginPath(); c.arc(0, 0, w * 0.15, 0, 7); c.fill(); fit(c, 'I GO', 0, -h * 0.014, w * 0.22, h * 0.032, { font: HEAD, weight: 400 }); fit(c, 'SPIN', 0, h * 0.022, w * 0.22, h * 0.032, { font: HEAD, weight: 400 }); c.restore(); c.save(); c.translate(w * 0.62, h * 0.5); c.rotate(0.12); c.fillStyle = PINK; c.fillRect(-w * 0.17, -h * 0.03, w * 0.34, h * 0.06); fit(c, 'SOCKS IN, SOCK OUT', 0, 0, w * 0.3, h * 0.024, { color: CREAM }); c.restore(); }
  else { c.fillStyle = '#c9c0b4'; for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(w * (0.34 + i * 0.08), h * (0.32 + k * 0.036), w * 0.018, 0, 7); c.fill(); } }
}
