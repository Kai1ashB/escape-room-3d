// Out of the Wren's windows. One long picture per part of the flight (the apron at Port Ellery, the top of the clouds,
// the islands from above, Larkspur's little airport), and a window shows the piece of it that lies behind the pane from
// where you stand: walk along the aisle and it moves by, like the real thing. In flight it slides aft by itself. The
// wing and its winglet aren't in the picture: they stand outside at their true place, and the pane works them out.
import * as THREE from 'three';
import { SKY, DEEP, SUN, CORAL, CLOUD, INK, rng } from './textures.js';

const W = 2048, H = 512, SPAN = 0.9, LINE = 0.5, TAU = Math.PI * 2; // SPAN: the picture's width in radians; LINE: the horizon, from the top
const dot = (c, x, y, r, r2 = r) => { c.beginPath(); c.ellipse(x, y, r, r2, 0, 0, TAU); c.fill(); };
const grade = (c, y0, y1, ...stops) => { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach(([k, color]) => g.addColorStop(k, color)); return g; };
// (the picture goes round: what sticks out on one side comes in on the other)
const round = (w, x, draw) => { for (const d of [-w, 0, w]) if (x + d > -w * 0.25 && x + d < w * 1.25) draw(x + d); };

// a puffy cloud with a flat bottom, lit from above
function puff(c, x, y, s, top = '#f4f8fb', under = '#c9dbea', a = 1) {
  c.save(); c.globalAlpha = a; c.beginPath(); c.rect(x - s * 3, y - s * 3, s * 6, s * 3 + s * 0.34); c.clip();
  const lobes = [[-1.5, 0.05, 0.5], [-0.85, -0.2, 0.74], [-0.1, -0.5, 0.95], [0.75, -0.25, 0.8], [1.45, 0.02, 0.55]];
  c.fillStyle = under; for (const [dx, dy, r] of lobes) dot(c, x + dx * s, y + dy * s, r * s);
  c.fillStyle = top; for (const [dx, dy, r] of lobes) dot(c, x + dx * s - s * 0.05, y + dy * s - s * 0.13, r * s * 0.9);
  c.restore();
}
function palm(c, x, y, h, lean = 0) {
  c.strokeStyle = '#8a6a48'; c.lineWidth = h * 0.06; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + lean * h * 0.05, y - h * 0.5, x + lean * h * 0.24, y - h * 0.86); c.stroke();
  const tx = x + lean * h * 0.24, ty = y - h * 0.87;
  for (const [i, a] of [-2.9, -2.35, -1.8, -1.25, -0.75, -0.2, 0.35, 2.75].entries()) { const l = h * 0.4, ex = tx + Math.cos(a) * l, ey = ty + Math.sin(a) * l * 0.62 + l * 0.34; c.fillStyle = i % 2 ? '#4fae5c' : '#3a9450'; c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(tx + Math.cos(a) * l * 0.55, ty + Math.sin(a) * l * 0.62 - l * 0.22, ex, ey); c.quadraticCurveTo(tx + Math.cos(a) * l * 0.5, ty + Math.sin(a) * l * 0.62 + l * 0.05, tx, ty); c.fill(); }
  c.fillStyle = '#7a4e2c'; for (const d of [-0.035, 0.035]) dot(c, tx + d * h, ty + h * 0.035, h * 0.028);
}
const bags = ['#ff7f6b', '#5fb4ee', '#ffd23f', '#4cc38a', '#8a6fc0'];
function bagTrain(c, x, y, s) { // a tug and two carts of suitcases
  const wheel = (wx) => { c.fillStyle = '#2f3a46'; dot(c, wx, y, s * 0.13); c.fillStyle = '#c3ccd6'; dot(c, wx, y, s * 0.05); };
  c.fillStyle = SUN; c.beginPath(); c.roundRect(x, y - s * 0.62, s * 1.15, s * 0.5, s * 0.08); c.fill(); c.fillStyle = '#3a4652'; c.fillRect(x + s * 0.55, y - s * 1.02, s * 0.06, s * 0.42); c.fillRect(x + s * 1.02, y - s * 1.02, s * 0.06, s * 0.42); c.fillStyle = '#f6d873'; c.fillRect(x + s * 0.48, y - s * 1.1, s * 0.67, s * 0.1); wheel(x + s * 0.24); wheel(x + s * 0.92);
  for (let k = 0; k < 2; k++) { const bx = x + s * (1.45 + k * 1.75); c.strokeStyle = '#3a4652'; c.lineWidth = s * 0.05; c.beginPath(); c.moveTo(bx - s * 0.3, y - s * 0.2); c.lineTo(bx, y - s * 0.2); c.stroke(); c.fillStyle = '#7a8896'; c.fillRect(bx, y - s * 0.27, s * 1.45, s * 0.12); for (let i = 0; i < 4; i++) { c.fillStyle = bags[(i + k * 2) % 5]; const h = s * (0.34 + ((i * 7 + k * 3) % 3) * 0.09); c.beginPath(); c.roundRect(bx + s * (0.05 + i * 0.35), y - s * 0.27 - h, s * 0.31, h, s * 0.04); c.fill(); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(bx + s * (0.05 + i * 0.35), y - s * 0.27 - h * 0.6, s * 0.31, s * 0.03); } c.strokeStyle = '#aab6c2'; c.lineWidth = s * 0.035; c.strokeRect(bx, y - s * 0.95, s * 1.45, s * 0.68); wheel(bx + s * 0.28); wheel(bx + s * 1.17); }
}
function propPlane(c, x, y, s, color) { // somebody else's little airplane, parked
  c.fillStyle = '#2f3a46'; for (const d of [-0.62, 0.72]) dot(c, x + d * s, y, s * 0.1); c.fillStyle = CLOUD; c.beginPath(); c.moveTo(x - s * 1.6, y - s * 0.5); c.quadraticCurveTo(x - s * 1.5, y - s * 0.95, x - s * 0.9, y - s * 1.0); c.lineTo(x + s * 1.2, y - s * 0.95); c.lineTo(x + s * 1.75, y - s * 1.72); c.lineTo(x + s * 2.1, y - s * 1.72); c.lineTo(x + s * 1.95, y - s * 0.72); c.quadraticCurveTo(x + s * 0.9, y - s * 0.18, x - s * 0.9, y - s * 0.18); c.closePath(); c.fill();
  c.fillStyle = color; c.beginPath(); c.moveTo(x + s * 1.35, y - s * 1.14); c.lineTo(x + s * 1.75, y - s * 1.72); c.lineTo(x + s * 2.1, y - s * 1.72); c.lineTo(x + s * 2.0, y - s * 1.0); c.closePath(); c.fill(); c.fillRect(x - s * 1.5, y - s * 0.52, s * 3.3, s * 0.1); c.fillStyle = '#4d6b86'; for (let i = 0; i < 6; i++) c.fillRect(x - s * (0.75 - i * 0.29), y - s * 0.8, s * 0.16, s * 0.15); c.beginPath(); c.moveTo(x - s * 1.38, y - s * 0.74); c.lineTo(x - s * 1.12, y - s * 0.94); c.lineTo(x - s * 0.95, y - s * 0.94); c.lineTo(x - s * 0.98, y - s * 0.7); c.closePath(); c.fill();
  c.fillStyle = '#dbe3ea'; c.fillRect(x - s * 0.7, y - s * 1.08, s * 1.3, s * 0.1); c.fillStyle = color; c.beginPath(); c.roundRect(x - s * 0.85, y - s * 1.12, s * 0.75, s * 0.2, s * 0.09); c.fill(); c.strokeStyle = 'rgba(40,60,80,0.75)'; c.lineWidth = s * 0.035; c.beginPath(); c.moveTo(x - s * 0.87, y - s * 1.42); c.lineTo(x - s * 0.87, y - s * 0.66); c.stroke();
}
function apron(c, w, h, y, a, b) {
  c.fillStyle = grade(c, y, h, [0, a], [1, b]); c.fillRect(0, y, w, h - y);
  c.strokeStyle = 'rgba(70,82,94,0.22)'; c.lineWidth = 1.5; for (const k of [0.12, 0.3, 0.56, 0.86]) { c.beginPath(); c.moveTo(0, y + (h - y) * k); c.lineTo(w, y + (h - y) * k); c.stroke(); }
  c.fillStyle = SUN; c.fillRect(0, y + (h - y) * 0.42, w, h * 0.012); c.fillStyle = 'rgba(255,255,255,0.75)'; for (let x = 0; x < w; x += w / 32) c.fillRect(x, y + (h - y) * 0.74, w / 64, h * 0.012);
}
const board = (c, text, x, y, wide, tall) => { c.fillStyle = DEEP; c.beginPath(); c.roundRect(x, y, wide, tall, tall * 0.16); c.fill(); c.fillStyle = CLOUD; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${tall * 0.68}px 'Outfit', sans-serif`; c.fillText(text, x + wide / 2, y + tall * 0.54, wide * 0.9); };

const SCENES = {
  boarding(c, w, h) { // Port Ellery: a low terminal, a tower, other people's airplanes, a train of bags
    const y = h * 0.54, r = rng(8); c.fillStyle = grade(c, 0, y, [0, '#3f90d8'], [0.65, '#8cc6ee'], [1, '#d3e9f6']); c.fillRect(0, 0, w, y);
    for (let i = 0; i < 7; i++) { const x = w * ((i + r() * 0.5) / 7), q = h * (0.1 + r() * 0.24), s = h * (0.032 + r() * 0.022); round(w, x, (z) => puff(c, z, q, s, '#eff5fa', '#cbddec')); }
    c.fillStyle = '#a9c6bd'; for (let i = 0; i < 9; i++) round(w, (i / 9) * w, (q) => dot(c, q, y + h * 0.05, w * 0.1, h * (0.1 + (i % 3) * 0.02))); c.fillStyle = '#7fae8e'; for (let i = 0; i < 74; i++) dot(c, ((i + r()) / 74) * w, y, h * (0.018 + r() * 0.014), h * (0.016 + r() * 0.014));
    apron(c, w, h, y, '#a3abb3', '#87909a');
    const a = w * 0.17, b = w * 0.385, t = y - h * 0.15; c.fillStyle = '#e4e6e4'; c.fillRect(a, t, b - a, y - t); c.fillStyle = '#c0c7cc'; c.fillRect(a, y - h * 0.014, b - a, h * 0.014); c.fillStyle = CORAL; c.fillRect(a - 6, t - h * 0.012, b - a + 12, h * 0.016);
    c.fillStyle = '#6fa8cf'; for (let x = a + 12; x < b - 22; x += 28) { c.fillRect(x, t + h * 0.02, 20, h * 0.032); c.fillRect(x, t + h * 0.076, 20, h * 0.048); } c.fillStyle = '#f3e4c4'; for (let x = a + 12 + 28 * 2; x < b - 22; x += 28 * 5) c.fillRect(x, t + h * 0.076, 20, h * 0.048);
    c.fillStyle = '#5b6b7a'; c.fillRect(w * 0.268, t + h * 0.07, 50, y - t - h * 0.07); c.fillStyle = '#a9d3ec'; for (const d of [4, 27]) c.fillRect(w * 0.268 + d, t + h * 0.078, 19, y - t - h * 0.084); board(c, 'PORT ELLERY', w * 0.222, t - h * 0.083, w * 0.115, h * 0.07);
    { const x = w * 0.145, k = 1.5, tt = y - h * 0.27; c.fillStyle = '#dfe3e4'; c.beginPath(); c.moveTo(x - 11 * k, y); c.lineTo(x - 8 * k, tt + 20 * k); c.lineTo(x + 8 * k, tt + 20 * k); c.lineTo(x + 11 * k, y); c.fill(); c.fillStyle = '#4d7fa3'; c.beginPath(); c.moveTo(x - 20 * k, tt); c.lineTo(x + 20 * k, tt); c.lineTo(x + 14 * k, tt + 20 * k); c.lineTo(x - 14 * k, tt + 20 * k); c.fill(); c.fillStyle = 'rgba(255,255,255,0.4)'; for (const d of [-9, 0, 9]) c.fillRect(x + d * k - 1, tt, 2, 20 * k); c.fillStyle = CORAL; c.fillRect(x - 22 * k, tt - 6 * k, 44 * k, 7 * k); c.fillRect(x - 1, tt - 20 * k, 3, 15 * k); }
    propPlane(c, w * 0.6, y + h * 0.05, h * 0.06, '#4cc38a'); propPlane(c, w * 0.93, y + h * 0.03, h * 0.046, '#8a6fc0'); bagTrain(c, w * 0.71, y + h * 0.145, h * 0.075); propPlane(c, w * 0.055, y + h * 0.045, h * 0.05, '#ffb03a');
    for (const x of [0.03, 0.43, 0.66, 0.97]) { const cx = w * x, cy = y + h * 0.24; c.fillStyle = '#ff7a2a'; c.beginPath(); c.moveTo(cx - 9, cy); c.lineTo(cx, cy - 30); c.lineTo(cx + 9, cy); c.fill(); c.fillStyle = '#f3f5f7'; c.fillRect(cx - 6, cy - 17, 12, 6); c.fillStyle = '#ff7a2a'; c.fillRect(cx - 13, cy - 2, 26, 4); }
  },
  cruise(c, w, h) { // the top of the clouds, white as whipped cream
    const y = h * LINE, r = rng(3); c.fillStyle = grade(c, 0, y * 1.05, [0, '#2f7fd0'], [0.5, '#6db4ea'], [1, '#d5e9f6']); c.fillRect(0, 0, w, h);
    for (let i = 0; i < 7; i++) { c.fillStyle = 'rgba(240,247,252,0.32)'; const x = r() * w, q = h * (0.12 + r() * 0.24); round(w, x, (z) => { dot(c, z, q, w * (0.04 + i * 0.006), h * 0.005); dot(c, z + w * 0.02, q + h * 0.012, w * 0.03, h * 0.004); }); }
    c.fillStyle = grade(c, y, h, [0, '#dfeaf3'], [1, '#c4d7e8']); c.fillRect(0, y, w, h - y);
    for (let row = 0; row < 9; row++) { const k = row / 8, py = y + (h - y) * (0.01 + k * k * 0.99), s = h * (0.013 + k * 0.085), n = Math.round(46 - k * 33); for (let i = 0; i < n; i++) { const x = ((i + (r() - 0.5) * 0.8) / n) * w, up = r(); round(w, x, (z) => { c.fillStyle = grade(c, py - s * (0.9 + up * 0.5), py + s * 0.8, [0, '#f5f8fb'], [0.5, '#e6eef5'], [1, '#bdd1e4']); dot(c, z, py, s * (1.35 + up * 0.7), s * (0.75 + up * 0.35)); dot(c, z - s * 0.8, py + s * 0.16, s * 0.8, s * 0.55); dot(c, z + s * 0.9, py + s * 0.12, s * 0.9, s * 0.6); }); } }
  },
  descent(c, w, h) { // turquoise water, rings of sand, the islands getting nearer
    const y = h * 0.4, r = rng(12); c.fillStyle = grade(c, 0, y, [0, '#4a9ee2'], [0.7, '#a2d3f1'], [1, '#d9edf6']); c.fillRect(0, 0, w, y);
    for (let i = 0; i < 9; i++) { const x = w * ((i + r() * 0.6) / 9), q = h * (0.16 + r() * 0.16), s = h * (0.028 + r() * 0.03); round(w, x, (z) => puff(c, z, q, s)); }
    c.fillStyle = grade(c, y, h, [0, '#5fb6d4'], [0.25, '#31a7c4'], [1, '#2ab9c2']); c.fillRect(0, y, w, h - y);
    c.fillStyle = 'rgba(255,255,255,0.32)'; for (let i = 0; i < 210; i++) { const k = r(); c.fillRect(r() * w, y + 2 + k * k * (h - y), 4 + k * 13, 1 + k * 1.4); }
    const island = (x, k, a, seed) => { // k: how near, 0 at the horizon
      const q = rng(seed), py = y + (h - y) * k, sy = 0.12 + k * 0.3; round(w, x * w, (z) => {
        c.fillStyle = 'rgba(150,236,222,0.75)'; dot(c, z, py, a * 1.55, a * 1.55 * sy); c.fillStyle = '#f3e2ae'; dot(c, z, py, a * 1.15, a * 1.15 * sy); c.fillStyle = '#4da85a'; dot(c, z - a * 0.08, py - a * 0.03, a * 0.92, a * 0.88 * sy); c.fillStyle = '#6cc06a'; dot(c, z - a * 0.22, py - a * sy * 0.28, a * 0.56, a * 0.4 * sy); });
      const seeds = Array.from({ length: 16 }, () => [q(), q(), q()]);
      round(w, x * w, (z) => { for (const [u, v, s] of seeds) { const g = u * TAU, d = Math.sqrt(v) * a * 0.76; c.fillStyle = s > 0.5 ? '#358a49' : '#57b25f'; dot(c, z + Math.cos(g) * d, py + Math.sin(g) * d * sy - a * 0.05, a * (0.07 + s * 0.06), a * (0.05 + s * 0.05)); }
        for (const [u, v] of [[0.28, 0.1], [0.42, 0.2], [0.16, 0.24]]) { const px = z + a * u, pz = py + a * v * sy * 1.6; c.fillStyle = '#fbf5e6'; c.fillRect(px, pz - a * 0.07, a * 0.12, a * 0.07); c.fillStyle = CORAL; c.beginPath(); c.moveTo(px - a * 0.02, pz - a * 0.07); c.lineTo(px + a * 0.06, pz - a * 0.13); c.lineTo(px + a * 0.14, pz - a * 0.07); c.fill(); }
        c.strokeStyle = '#b08a5a'; c.lineWidth = Math.max(1.2, a * 0.03); c.beginPath(); c.moveTo(z + a * 0.72, py + a * 0.8 * sy); c.lineTo(z + a * 1.12, py + a * 1.32 * sy); c.stroke(); }); };
    island(0.9, 0.09, h * 0.12, 4); island(0.46, 0.13, h * 0.16, 9); island(0.68, 0.3, h * 0.26, 5); island(0.17, 0.42, h * 0.42, 6); island(0.52, 0.78, h * 0.55, 7); island(0.86, 0.66, h * 0.36, 8);
    for (const [x, k, s] of [[0.33, 0.3, 0.035], [0.6, 0.52, 0.05], [0.03, 0.72, 0.06], [0.76, 0.86, 0.066]]) { const z = x * w, py = y + (h - y) * k, q = h * s; c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = q * 0.13; c.beginPath(); c.moveTo(z + q * 2.6, py - q * 0.3); c.lineTo(z + q * 0.5, py); c.lineTo(z + q * 2.6, py + q * 0.42); c.stroke(); c.fillStyle = CLOUD; c.beginPath(); c.ellipse(z, py, q * 0.75, q * 0.24, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(z, py - q * 1.3); c.lineTo(z + q * 0.7, py - q * 0.18); c.lineTo(z, py - q * 0.18); c.fill(); }
  },
  landed(c, w, h) { // Larkspur Islands: a pink terminal between palm trees, the beach and the sea behind it
    const y = h * 0.56, r = rng(17); c.fillStyle = grade(c, 0, h * 0.44, [0, '#3f9ce4'], [0.7, '#92cdf3'], [1, '#d4ecf7']); c.fillRect(0, 0, w, y);
    for (let i = 0; i < 6; i++) puff(c, w * (0.1 + i / 6 + r() * 0.04), h * (0.1 + r() * 0.13), h * (0.035 + r() * 0.028), '#f1f6fa', '#cfe2ef');
    c.fillStyle = '#7fb6a8'; for (const [x, a, b] of [[0.62, 0.09, 0.11], [0.02, 0.07, 0.08], [0.79, 0.05, 0.06]]) round(w, x * w, (z) => { c.beginPath(); c.ellipse(z, h * 0.445, a * w, b * h, 0, Math.PI, TAU); c.fill(); });
    c.fillStyle = grade(c, h * 0.44, h * 0.52, [0, '#2fa3c6'], [1, '#6fdccf']); c.fillRect(0, h * 0.44, w, h * 0.08); c.fillStyle = 'rgba(255,255,255,0.6)'; for (let i = 0; i < 60; i++) c.fillRect(r() * w, h * (0.45 + r() * 0.06), 8 + r() * 14, 1.3);
    c.fillStyle = '#f3dfa8'; c.fillRect(0, h * 0.512, w, h * 0.05);
    apron(c, w, h, y, '#aeb4b7', '#949ca3');
    for (const [x, s, l] of [[0.035, 0.25, 1], [0.062, 0.19, -1], [0.17, 0.2, -1], [0.435, 0.26, -1], [0.46, 0.2, 1], [0.6, 0.18, 1], [0.66, 0.23, -1], [0.85, 0.24, 1], [0.875, 0.18, -1], [0.955, 0.22, 1]]) palm(c, x * w, y + 2, h * s, l);
    const a = w * 0.2, b = w * 0.415, t = y - h * 0.125; c.fillStyle = '#f2a9a5'; c.fillRect(a, t, b - a, y - t); c.fillStyle = '#e48f8c'; c.fillRect(a, y - h * 0.013, b - a, h * 0.013); c.fillStyle = '#fbf3e4'; c.fillRect(a, t + h * 0.008, b - a, h * 0.007);
    c.fillStyle = '#e8644f'; c.beginPath(); c.moveTo(a - 16, t); c.lineTo(a + 22, t - h * 0.05); c.lineTo(b - 22, t - h * 0.05); c.lineTo(b + 16, t); c.fill(); c.fillStyle = 'rgba(120,40,30,0.18)'; for (let x = a + 6; x < b; x += 13) c.fillRect(x, t - h * 0.05, 2, h * 0.05);
    for (let x = a + 18; x < b - 30; x += 52) { c.fillStyle = '#fbf3e4'; c.beginPath(); c.roundRect(x - 3, t + h * 0.03, 32, h * 0.074, [14, 14, 0, 0]); c.fill(); c.fillStyle = '#6fb1cf'; c.beginPath(); c.roundRect(x, t + h * 0.036, 26, h * 0.068, [12, 12, 0, 0]); c.fill(); }
    board(c, 'LARKSPUR ISLANDS', w * 0.243, t - h * 0.118, w * 0.13, h * 0.062);
    bagTrain(c, w * 0.7, y + h * 0.14, h * 0.075); propPlane(c, w * 0.53, y + h * 0.05, h * 0.05, '#ff7f9f');
    for (let i = 0; i < 34; i++) { const x = r() * w; if (x > a - 20 && x < b + 20) continue; c.fillStyle = ['#ff7f9f', '#ffd23f', '#ff7f6b'][i % 3]; dot(c, x, y - h * 0.012 + r() * 4, 3.4); }
  },
};
export const drawView = (c, w, h, { phase = 'boarding' } = {}) => { c.clearRect(0, 0, w, h); (SCENES[phase] ?? SCENES.boarding)(c, w, h); };

// the man in the orange vest, waving his arms at someone: two pictures side by side
const drawMarshal = (c, w, h) => {
  c.clearRect(0, 0, w, h);
  for (const f of [0, 1]) { const x = w * (0.25 + f * 0.5), y = h * 0.96, s = h * 0.62;
    c.fillStyle = 'rgba(40,50,60,0.3)'; dot(c, x, y, s * 0.3, s * 0.05); c.fillStyle = '#39465a'; c.beginPath(); c.roundRect(x - s * 0.21, y - s * 0.5, s * 0.42, s * 0.5, s * 0.2); c.fill(); c.fillStyle = '#e7b58f'; c.beginPath(); c.roundRect(x - s * 0.2, y - s * 1.12, s * 0.4, s * 0.8, s * 0.2); c.fill();
    c.fillStyle = '#ff7a2a'; c.fillRect(x - s * 0.225, y - s * 0.72, s * 0.45, s * 0.42); c.fillStyle = '#fff2a8'; c.fillRect(x - s * 0.225, y - s * 0.52, s * 0.45, s * 0.06); for (const d of [-1, 1]) c.fillRect(x + d * s * 0.12 - s * 0.025, y - s * 0.72, s * 0.05, s * 0.42);
    c.fillStyle = '#5a3a24'; c.beginPath(); c.ellipse(x, y - s * 0.97, s * 0.205, s * 0.17, 0, Math.PI, TAU); c.fill(); c.fillStyle = INK; for (const d of [-1, 1]) dot(c, x + d * s * 0.07, y - s * 0.88, s * 0.024); c.strokeStyle = '#3f4a56'; c.lineWidth = s * 0.04; c.beginPath(); c.arc(x, y - s * 0.96, s * 0.22, Math.PI * 1.02, TAU * 0.99); c.stroke(); c.fillStyle = '#3f4a56'; for (const d of [-1, 1]) dot(c, x + d * s * 0.215, y - s * 0.93, s * 0.05, s * 0.07);
    for (const d of [-1, 1]) { const up = (d > 0) === (f > 0), hx = x + d * s * (up ? 0.31 : 0.42), hy = y - s * (up ? 1.05 : 0.6); c.strokeStyle = '#ff5a2a'; c.lineCap = 'round'; c.lineWidth = s * 0.075; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + d * s * (up ? 0.05 : 0.3), hy - s * (up ? 0.36 : 0.02)); c.stroke(); c.fillStyle = '#e7b58f'; dot(c, hx, hy, s * 0.06); }
  }
};

// The pane. go: how far the scenery has slid by; air: 1 in flight; day: the marshal is out there; beat: seconds
export function outside(tex) {
  const map = tex(W, H, drawView); map.wrapS = THREE.RepeatWrapping; map.anisotropy = 4;
  const look = { go: { value: 0 }, man: { value: 1 }, beat: { value: 0 }, marshal: { value: tex(512, 256, drawMarshal) } };
  const mat = new THREE.MeshBasicMaterial({ map, toneMapped: false });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uGo: look.go, uMan: look.man, uBeat: look.beat, uMarshal: look.marshal });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOut;').replace('#include <project_vertex>', '#include <project_vertex>\nvOut = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vOut; uniform float uGo, uMan, uBeat; uniform sampler2D uMarshal;
float edge( float a, float b ) { float w = max( fwidth( b ), 0.0001 ); return smoothstep( a - w, a + w, b ); }
vec3 wing( vec3 col, vec3 e, vec3 d, float side ) {
	// out: meters from the wing's root. A flat plate, tilting up a little on its way out
	float k = ( -1.95 + 0.06 * ( side * e.x - 2.0 ) - e.y ) / min( -0.0001, d.y - 0.06 * side * d.x );
	vec3 p = e + d * k; float out_ = side * p.x - 2.0, front = -4.1 + out_ * 0.5, back = 1.9 + out_ * 0.26, chord = ( p.z - front ) / max( 0.1, back - front );
	float on = edge( 0.0, p.z - front ) * edge( 0.0, back - p.z ) * edge( 0.0, 13.0 - out_ ) * step( 0.0, out_ );
	vec3 top = mix( vec3( 0.50, 0.55, 0.61 ), vec3( 0.36, 0.42, 0.49 ), chord );
	top = mix( top, vec3( 0.66, 0.70, 0.74 ), 1.0 - edge( 0.09, chord ) );
	top += vec3( 0.12, 0.10, 0.05 ) * exp( - pow( ( chord - 0.34 ) * 5.0, 2.0 ) ) * smoothstep( 2.0, 12.0, out_ );
	float line = 1.0 - smoothstep( 0.0, 0.012 + fwidth( chord ), abs( chord - 0.74 ) );
	line = max( line, ( 1.0 - smoothstep( 0.0, 0.03 + fwidth( out_ ), abs( fract( out_ / 3.2 ) - 0.5 ) * 3.2 ) ) * step( 0.74, chord ) );
	line = max( line, ( 1.0 - smoothstep( 0.0, 0.01 + fwidth( chord ), abs( chord - 0.09 ) ) ) * 0.6 );
	top = mix( top, vec3( 0.17, 0.22, 0.29 ), line * 0.7 );
	col = mix( col, top, on );
	// the winglet, standing up at the tip
	float w = ( 15.0 - side * e.x ) / max( 0.0001, side * d.x ); vec3 q = e + d * w; float up = q.y + 1.17, f = 2.4 + up * 0.9, b = 5.28 + up * 0.35;
	float plate = edge( 0.0, up ) * edge( 0.0, 1.35 - up ) * edge( 0.0, q.z - f ) * edge( 0.0, b - q.z );
	vec3 tip = mix( vec3( 0.028, 0.212, 0.584 ), vec3( 0.11, 0.42, 0.83 ), clamp( up * 0.7, 0.0, 1.0 ) ); tip = mix( tip, vec3( 1.0, 0.62, 0.05 ), edge( 1.08, up ) );
	return mix( col, tip, plate );
}`).replace('#include <map_fragment>', `{
	vec3 to = vOut - cameraPosition, d = normalize( to ); float side = d.x < 0.0 ? -1.0 : 1.0, far_ = length( to );
	// (with your nose to the glass the picture shrinks a little, so that it still fills the pane)
	float zoom = min( 1.0, 0.54 * far_ ), middle = vOut.z < -10.8 || vOut.z > 6.9 ? 1.35 : 1.2;
	vec2 look = vec2( atan( d.z, max( 0.0001, abs( d.x ) ) ) * side * zoom / ${SPAN.toFixed(3)}, 0.5 + ( vOut.y - middle ) / far_ * zoom * ${(W / SPAN / H).toFixed(3)} + ( cameraPosition.y - 1.6 ) * 0.05 );
	vec2 at = vec2( look.x + 0.5 - side * uGo, clamp( look.y, 0.003, 0.997 ) ), dx = dFdx( look ), dy = dFdy( look );
	vec3 col = textureGrad( map, at, dx, dy ).rgb;
	// the man in the orange vest
	vec2 man = vec2( ( fract( at.x ) - 0.49 ) * ${(W / 110).toFixed(3)} + 0.5, ( at.y - 0.24 ) * ${(H / 110).toFixed(3)} );
	if ( uMan > 0.5 && man.x > 0.0 && man.x < 1.0 && man.y > 0.0 && man.y < 1.0 ) { vec4 him = textureLod( uMarshal, vec2( man.x * 0.5 + 0.5 * step( 0.5, fract( uBeat * 0.8 ) ), man.y ), 0.0 ); col = mix( col, him.rgb, him.a ); }
	diffuseColor.rgb = wing( col, cameraPosition, d, side );
}`);
  };
  mat.customProgramCacheKey = () => 'larkspur-window';
  return { mat, map, look };
}
