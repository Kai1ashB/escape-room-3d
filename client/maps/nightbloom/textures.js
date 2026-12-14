// Nightbloom's pictures and surfaces, drawn in code on canvases: Ottilie's leaded panes
// (irises and a dragonfly, moths, wisteria, ginkgo, poppies), the teal wall tiles and the
// mosaic compass floor, the colour plates (by ordinary and by red light), the lamps' moths,
// the light table's cartoon and its uranium-ink signs, the kiln's glaze tile, papers, and the
// picture the Lantern throws on the dome. Federant for display, EB Garamond for writing.
import { canvasTexture } from '../kit.js';
import { COMPASS } from './data.js';

export const PAL = {
  lead: '#0a0a0c', night: '#14121c', brass: '#b8872c', amber: '#f2a51a', ruby: '#b3122e', sapphire: '#1d4fb8', emerald: '#14875a',
  amethyst: '#6b2fa0', teal: '#0f8fa8', verdigris: '#3f8a74', vellum: '#efe3c4', paper: '#e9dcbc', ink: '#2a2016', uranium: '#7dff4a',
};
export const DISPLAY = 'Federant, serif';
export const BOOK = '"EB Garamond", serif';
const JEWELS = ['#b3122e', '#1d4fb8', '#14875a', '#f2a51a', '#6b2fa0', '#0f8fa8', '#d9541e'];
const SKY = ['#f2a51a', '#e8b84a', '#d9541e', '#f0c46a', '#c98a2a'];
const WATER = ['#0f8fa8', '#1d4fb8', '#126a7a', '#2a7fb0', '#0d5560'];
const LEAF = ['#14875a', '#2f9e4a', '#5aa83a', '#0f6a48'];
const PETAL = ['#6b2fa0', '#8a45c4', '#4a2a90', '#a05ad0'];

const fontsReady = typeof document === 'undefined' ? Promise.resolve() : Promise.all([
  document.fonts?.load(`32px ${DISPLAY}`), document.fonts?.load(`400 32px ${BOOK}`), document.fonts?.load(`italic 400 32px ${BOOK}`),
]).catch(() => {});
// A canvas texture that draws itself again once the fonts are in (with its last arguments)
export function drawing(w, h, draw) {
  const tex = canvasTexture(w, h, draw);
  const redraw = tex.userData.redraw;
  tex.userData.redraw = (...args) => { tex.userData.args = args; redraw(...args); };
  fontsReady.then(() => tex.userData.redraw(...(tex.userData.args ?? [])));
  return tex;
}
export const seeded = (seed) => { let s = (seed * 7919 + 13) % 2147483647 || 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };

// ---------- Writing ----------
export function write(g, str, x, y, { size = 24, color = PAL.ink, align = 'left', base = 'alphabetic', font = BOOK, weight = 400, italic = false, max } = {}) {
  const f = (s) => `${italic ? 'italic ' : ''}${weight} ${s}px ${font}`;
  g.font = f(size);
  if (max) { let s = size; while (s > 8 && g.measureText(str).width > max) { s -= 1; g.font = f(s); } }
  g.fillStyle = color; g.textAlign = align; g.textBaseline = base;
  g.fillText(str, x, y);
}
export function wrapLines(g, text, maxWidth) {
  const lines = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const next = line ? `${line} ${word}` : word;
      if (g.measureText(next).width > maxWidth && line) { lines.push(line); line = word; } else line = next;
    }
    lines.push(line);
  }
  return lines;
}
// A paper: cream, a brass rule, the words wrapped
export function drawPaper(g, w, h, { title, text, size = 26, hand = false } = {}) {
  g.fillStyle = PAL.paper; g.fillRect(0, 0, w, h);
  grain(g, w, h, 14);
  g.strokeStyle = PAL.verdigris; g.lineWidth = 3; g.strokeRect(10, 10, w - 20, h - 20);
  let y = 22;
  if (title) { write(g, title, w / 2, y + size * 1.3, { size: size * 1.25, font: DISPLAY, align: 'center', color: PAL.ruby, max: w - 40 }); y += size * 2.1; }
  g.font = `${hand ? 'italic ' : ''}400 ${size}px ${BOOK}`;
  g.fillStyle = PAL.ink; g.textAlign = 'left'; g.textBaseline = 'top';
  for (const line of wrapLines(g, text, w - 48)) { g.fillText(line, 24, y); y += size * 1.25; }
}
function grain(g, w, h, amount, alpha = 0.5) {
  const img = g.getImageData(0, 0, w, h);
  for (let i = 0; i < img.data.length; i += 4) { const n = (Math.random() - 0.5) * amount; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; img.data[i + 3] = Math.max(img.data[i + 3], 255 * alpha); }
  g.putImageData(img, 0, 0);
}

// ---------- Leaded glass ----------
// A pane with a botanical picture. motif: 'iris' (irises and a dragonfly over water), 'moth',
// 'wisteria', 'ginkgo', 'poppy'. shape: 'panel' (a soft curved head), 'rect', 'moon' (round).
export function drawPane(g, w, h, { seed = 1, motif = 'iris', shape = 'rect' } = {}) {
  const rnd = seeded(seed);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const leads = [];
  const cell = (path, fill) => { g.fillStyle = fill; g.fill(path); leads.push(path); };
  g.fillStyle = PAL.lead; g.fillRect(0, 0, w, h);
  g.save();
  const frame = new Path2D();
  if (shape === 'moon') frame.arc(w / 2, h / 2, w / 2 - 4, 0, Math.PI * 2);
  else if (shape === 'panel') { frame.moveTo(4, h - 4); frame.lineTo(4, w * 0.3); frame.bezierCurveTo(w * 0.3, -w * 0.02, w * 0.7, w * 0.22, w - 4, 6); frame.lineTo(w - 4, h - 4); frame.closePath(); }
  else frame.rect(4, 4, w - 8, h - 8);
  g.clip(frame);
  // the background: sky above, water below (or night, for the moth), in uneven pieces
  const horizon = motif === 'moth' || motif === 'wisteria' ? h * 2 : h * (shape === 'moon' ? 0.62 : 0.7);
  const sky = motif === 'moth' ? ['#1d2a6b', '#24357d', '#2a2a6a', '#16205a', '#2d3d8a'] : motif === 'wisteria' ? ['#e8c86a', '#f0d68a', '#d9b04a', '#f2e2a8'] : SKY;
  const cols = Math.max(3, Math.round(w / 60)), rows = Math.max(4, Math.round(h / 60)), pts = [];
  for (let y = 0; y <= rows; y++) for (let x = 0; x <= cols; x++) pts.push([x * (w / cols) + (x % cols ? (rnd() - 0.5) * (w / cols) * 0.45 : 0), y * (h / rows) + (y % rows ? (rnd() - 0.5) * (h / rows) * 0.35 : 0)]);
  const P = (x, y) => pts[y * (cols + 1) + x];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const q = new Path2D(); q.moveTo(...P(x, y)); q.lineTo(...P(x + 1, y)); q.lineTo(...P(x + 1, y + 1)); q.lineTo(...P(x, y + 1)); q.closePath();
    const cy = (P(x, y)[1] + P(x, y + 1)[1]) / 2;
    const grad = g.createLinearGradient(P(x, y)[0], P(x, y)[1], P(x + 1, y + 1)[0], P(x + 1, y + 1)[1]);
    grad.addColorStop(0, cy < horizon ? pick(sky) : pick(WATER)); grad.addColorStop(1, cy < horizon ? pick(sky) : pick(WATER));
    cell(q, grad);
  }
  const blade = (x0, lean, top, wd, color) => {
    const b = new Path2D(); b.moveTo(x0 - wd, h); b.bezierCurveTo(x0 - wd, (h + top) / 2, x0 + lean * 0.4, top + h * 0.1, x0 + lean, top); b.bezierCurveTo(x0 + lean * 0.4 + wd, top + h * 0.12, x0 + wd, (h + top) / 2, x0 + wd, h); b.closePath();
    cell(b, color);
  };
  if (motif === 'iris' || motif === 'poppy') {
    const moon = new Path2D(); moon.arc(w * 0.7, horizon * 0.3, w * 0.1, 0, Math.PI * 2); cell(moon, '#fff1c8');
    for (let i = 0; i < 6; i++) blade(w * (0.1 + rnd() * 0.8), (rnd() - 0.5) * w * 0.5, horizon - h * (0.12 + rnd() * 0.28), w * 0.035, pick(LEAF));
    for (let i = 0; i < 3; i++) {
      const fx = w * (0.2 + i * 0.3 + (rnd() - 0.5) * 0.1), fy = horizon - h * (0.06 + rnd() * 0.14), r = w * 0.09;
      const stem = new Path2D(); stem.rect(fx - w * 0.01, fy, w * 0.02, h - fy); cell(stem, '#2f9e4a');
      if (motif === 'poppy') {
        for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + 0.4; const pe = new Path2D(); pe.ellipse(fx + Math.cos(a) * r * 0.5, fy + Math.sin(a) * r * 0.5, r * 0.62, r * 0.45, a, 0, Math.PI * 2); cell(pe, k % 2 ? '#d9241e' : '#b3122e'); }
        const c = new Path2D(); c.arc(fx, fy, r * 0.22, 0, Math.PI * 2); cell(c, '#1a1414');
        continue;
      }
      for (const [ang, len, up] of [[-2.2, 1, 1], [-0.95, 1, 1], [-1.57, 1.15, 1], [2.5, 0.9, 0], [0.65, 0.9, 0], [1.57, 0.8, 0]]) {
        const tip = [fx + Math.cos(ang) * r * len * 1.3, fy + Math.sin(ang) * r * len * 1.3];
        const pe = new Path2D(); pe.moveTo(fx, fy); pe.quadraticCurveTo(fx + Math.cos(ang - 0.5) * r * 1.2, fy + Math.sin(ang - 0.5) * r * 1.2, ...tip); pe.quadraticCurveTo(fx + Math.cos(ang + 0.5) * r * 1.2, fy + Math.sin(ang + 0.5) * r * 1.2, fx, fy);
        cell(pe, up ? pick(PETAL) : PETAL[2]);
      }
      const beard = new Path2D(); beard.ellipse(fx, fy + r * 0.35, r * 0.18, r * 0.4, 0, 0, Math.PI * 2); cell(beard, PAL.amber);
    }
    if (motif === 'iris') dragonfly(cell, w * 0.42, horizon * 0.42, w * 0.32);
  } else if (motif === 'moth') {
    const moon = new Path2D(); moon.arc(w * 0.75, h * 0.16, w * 0.09, 0, Math.PI * 2); cell(moon, '#fff1c8');
    moth(cell, w / 2, h * 0.5, Math.min(w, h) * 0.42, rnd);
  } else if (motif === 'wisteria') {
    const vine = new Path2D(); vine.moveTo(0, h * 0.08); vine.bezierCurveTo(w * 0.3, h * 0.18, w * 0.6, -h * 0.02, w, h * 0.1); vine.lineTo(w, h * 0.13); vine.bezierCurveTo(w * 0.6, h * 0.02, w * 0.3, h * 0.22, 0, h * 0.11); cell(vine, '#5a3a1e');
    for (let k = 0; k < 4; k++) {
      const cx = w * (0.15 + k * 0.24), top = h * (0.12 + rnd() * 0.05), len = h * (0.45 + rnd() * 0.35);
      for (let j = 0; j < 9; j++) { const t = j / 9; const r = w * 0.07 * (1 - t * 0.7); const bud = new Path2D(); bud.ellipse(cx + Math.sin(j * 1.7) * r * 0.6, top + t * len, r, r * 0.8, 0, 0, Math.PI * 2); cell(bud, PETAL[(j + k) % 4]); }
      const lf = new Path2D(); lf.ellipse(cx + w * 0.08, top + h * 0.04, w * 0.06, w * 0.025, 0.6, 0, Math.PI * 2); cell(lf, pick(LEAF));
    }
  } else if (motif === 'ginkgo') {
    for (let k = 0; k < 3; k++) {
      const cx = w * (0.25 + k * 0.25 + (rnd() - 0.5) * 0.1), cy = h * (0.3 + rnd() * 0.4), r = w * 0.2, a = -Math.PI / 2 + (rnd() - 0.5);
      const fan = new Path2D(); fan.moveTo(cx, cy); fan.arc(cx, cy, r, a - 0.9, a + 0.9); fan.closePath(); cell(fan, k % 2 ? '#e8b84a' : '#f2c13a');
      const notch = new Path2D(); notch.moveTo(cx, cy); notch.lineTo(cx + Math.cos(a) * r * 1.02, cy + Math.sin(a) * r * 1.02); g.strokeStyle = PAL.lead; leads.push(notch);
      const stalk = new Path2D(); stalk.rect(cx - 2, cy, 4, h * 0.25); cell(stalk, '#7a5a2a');
    }
  }
  // the glass isn't even: streaks and seeds
  for (let i = 0; i < (w * h) / 160; i++) { g.fillStyle = `rgba(255,255,255,${rnd() * 0.1})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 7); }
  g.strokeStyle = PAL.lead; g.lineWidth = Math.max(3, w / 70); g.lineJoin = 'round'; g.lineCap = 'round';
  for (const path of leads) g.stroke(path);
  g.restore();
  g.lineWidth = Math.max(6, w / 36); g.strokeStyle = PAL.lead; g.stroke(frame);
}
function dragonfly(cell, dx, dy, L) {
  for (const [sx, sy, rot] of [[-1, -1, -0.25], [1, -1, 0.25], [-1, 1, 0.35], [1, 1, -0.35]]) {
    const wing = new Path2D(); wing.ellipse(dx + sx * L * 0.48, dy + (sy > 0 ? L * 0.1 : -L * 0.04), L * 0.5, L * 0.1, rot * sx, 0, Math.PI * 2);
    cell(wing, sy < 0 ? '#d8f0ea' : '#bfe3f0');
  }
  for (let k = 0; k < 6; k++) { const seg = new Path2D(); seg.ellipse(dx, dy - L * 0.08 + k * L * 0.09, L * 0.045 * (k === 0 ? 1.5 : 1), L * 0.05, 0, 0, Math.PI * 2); cell(seg, k === 0 ? PAL.emerald : PAL.teal); }
}
// A moth, wings spread: forewings, hindwings, a furry body. spots: dark spots to count
function moth(cell, cx, cy, L, rnd, { spots = 0, colors = ['#c9a46a', '#a87a42', '#e0c08a', '#8a6236'] } = {}) {
  for (const sx of [-1, 1]) {
    const fore = new Path2D(); fore.moveTo(cx, cy - L * 0.08); fore.bezierCurveTo(cx + sx * L * 0.5, cy - L * 0.6, cx + sx * L * 1.05, cy - L * 0.4, cx + sx * L * 0.95, cy - L * 0.05); fore.bezierCurveTo(cx + sx * L * 0.7, cy + L * 0.05, cx + sx * L * 0.3, cy + L * 0.02, cx, cy); cell(fore, colors[0]);
    const hind = new Path2D(); hind.moveTo(cx, cy); hind.bezierCurveTo(cx + sx * L * 0.35, cy + L * 0.05, cx + sx * L * 0.75, cy + L * 0.2, cx + sx * L * 0.55, cy + L * 0.55); hind.bezierCurveTo(cx + sx * L * 0.3, cy + L * 0.6, cx + sx * L * 0.1, cy + L * 0.3, cx, cy + L * 0.12); cell(hind, colors[1]);
    const band = new Path2D(); band.ellipse(cx + sx * L * 0.55, cy - L * 0.22, L * 0.22, L * 0.07, sx * -0.5, 0, Math.PI * 2); cell(band, colors[2]);
  }
  const body = new Path2D(); body.ellipse(cx, cy + L * 0.08, L * 0.07, L * 0.3, 0, 0, Math.PI * 2); cell(body, colors[3]);
  // spots: in a fixed pattern over both wings, left then right
  const places = [[-0.45, -0.32], [0.45, -0.32], [-0.7, -0.18], [0.7, -0.18], [-0.35, 0.3], [0.35, 0.3], [-0.25, -0.12], [0.25, -0.12], [0, -0.45]];
  for (let i = 0; i < spots; i++) { const [px, py] = places[i]; const s = new Path2D(); s.arc(cx + px * L, cy + py * L, L * 0.075, 0, Math.PI * 2); cell(s, '#1a1410'); }
  void rnd;
}

// ---------- Surfaces ----------
// Teal glazed wall tiles, each with a gold whiplash line
export function drawTiles(g, w, h) {
  g.fillStyle = '#0d2a2c'; g.fillRect(0, 0, w, h);
  const n = 4, s = w / n, rnd = seeded(5);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const v = rnd() * 10;
    g.fillStyle = `rgb(${16 + v},${52 + v},${56 + v})`; g.fillRect(x * s + 3, y * s + 3, s - 6, s - 6);
    g.strokeStyle = 'rgba(201,154,62,0.6)'; g.lineWidth = 3; g.beginPath();
    g.moveTo(x * s + 10, y * s + s - 10); g.bezierCurveTo(x * s + 30, y * s + 20, x * s + s - 28, y * s + s - 18, x * s + s - 10, y * s + 12); g.stroke();
  }
}
// The palm house's mosaic floor: dark tesserae with a compass rose in brass and teal, a ring of
// small tiles and the compass letters
export function drawMosaic(g, w, h) {
  g.fillStyle = '#0b0a0e'; g.fillRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2, R = w / 2, t = w / 96, rnd = seeded(9);
  for (let y = 0; y < h; y += t) for (let x = 0; x < w; x += t) {
    const d = Math.hypot(x - cx, y - cy) / R;
    if (d > 1) continue;
    const ring = Math.floor(d * 12) % 3, v = 22 + rnd() * 16;
    g.fillStyle = ring === 1 ? `rgb(${v + 26},${v + 16},${v})` : d > 0.92 ? `rgb(${v - 6},${v + 30},${v + 34})` : `rgb(${v},${v + 4},${v + 10})`;
    g.fillRect(x + 0.5, y + 0.5, t - 1, t - 1);
  }
  // the rose: eight points, long ones at N E S W
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 4, L = (i % 2 ? 0.45 : 0.78) * R, wd = (i % 2 ? 0.07 : 0.1) * R;
    for (const side of [-1, 1]) {
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * L, cy + Math.sin(a) * L);
      g.lineTo(cx + Math.cos(a + side * Math.PI / 2) * wd, cy + Math.sin(a + side * Math.PI / 2) * wd); g.closePath();
      g.fillStyle = side < 0 ? '#8a6a2c' : '#3f8a74'; g.fill();
    }
  }
  g.font = `${Math.round(R * 0.09)}px ${DISPLAY}`; g.fillStyle = '#b8872c'; g.textAlign = 'center'; g.textBaseline = 'middle';
  COMPASS.forEach((pt, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 4; g.fillText(pt, cx + Math.cos(a) * R * 0.86, cy + Math.sin(a) * R * 0.86); });
}
// Small dark floor tiles for the wings
export function drawFloorTiles(g, w, h) {
  g.fillStyle = '#121016'; g.fillRect(0, 0, w, h);
  const n = 8, s = w / n, rnd = seeded(3);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = 30 + rnd() * 14; g.fillStyle = (x + y) % 2 ? `rgb(${v + 8},${v},${v - 6})` : `rgb(${v},${v + 4},${v + 6})`; g.fillRect(x * s + 2, y * s + 2, s - 4, s - 4); }
}
// Rough grotto rock
export function drawRock(g, w, h) {
  g.fillStyle = '#1e2420'; g.fillRect(0, 0, w, h);
  const rnd = seeded(12);
  for (let i = 0; i < 260; i++) { const v = 26 + rnd() * 30; g.fillStyle = `rgb(${v},${v + 6},${v + 2})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 8 + rnd() * 40, 6 + rnd() * 26, rnd() * 3, 0, Math.PI * 2); g.fill(); }
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(80,130,90,${0.15 + rnd() * 0.25})`; g.beginPath(); g.arc(rnd() * w, rnd() * h, 3 + rnd() * 10, 0, Math.PI * 2); g.fill(); }
}
// Brick for the boiler cellar
export function drawBrick(g, w, h) {
  g.fillStyle = '#1a1210'; g.fillRect(0, 0, w, h);
  const rnd = seeded(4), bw = w / 4, bh = h / 10;
  for (let y = 0; y < 10; y++) for (let x = -1; x < 5; x++) { const v = 52 + rnd() * 26; g.fillStyle = `rgb(${v + 20},${v - 8},${v - 18})`; g.fillRect(x * bw + (y % 2) * bw / 2 + 2, y * bh + 2, bw - 4, bh - 4); }
}

// ---------- Ottilie's colour plates ----------
// A plate of coloured dots with a number in it. 'white': the number she sees, in warm dots among
// cool ones; 'red': what red light leaves, the number Anselm saw, in dark dots among washed-out
// ones. mark: 'moth' | 'dragonfly' | null, engraved on the rim
export function drawPlate(g, w, h, { white, red, mark, light = 'white', seed = 1 }) {
  g.clearRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2, R = w / 2 - 8, rnd = seeded(seed);
  g.fillStyle = light === 'red' ? '#2a0a0a' : '#151218'; g.beginPath(); g.arc(cx, cy, R + 6, 0, Math.PI * 2); g.fill();
  // the number as a mask
  const mask = document.createElement('canvas'); mask.width = w; mask.height = h;
  const mg = mask.getContext('2d');
  const digit = light === 'red' ? red : white;
  mg.font = `${Math.round(R * 1.35)}px ${DISPLAY}`; mg.textAlign = 'center'; mg.textBaseline = 'middle'; mg.fillStyle = '#fff'; mg.fillText(String(digit), cx, cy + R * 0.06);
  const md = mg.getImageData(0, 0, w, h).data;
  const inDigit = (x, y) => md[(Math.round(y) * w + Math.round(x)) * 4 + 3] > 100;
  const warm = ['#e2542a', '#d9771e', '#c9402a', '#e88a3a'], cool = ['#6fa84a', '#8ab84a', '#a8b84a', '#5a9a5a'];
  const pale = ['#ff6a5a', '#ff7a5a', '#ff5a4a'], dark = ['#3a0c0c', '#4a1010', '#2a0808'];
  for (let i = 0; i < 520; i++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * (R - 6), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, r = 4 + rnd() * 9;
    const on = inDigit(x, y);
    const set = light === 'red' ? (on ? dark : pale) : (on ? warm : cool);
    g.fillStyle = set[Math.floor(rnd() * set.length)];
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  g.strokeStyle = PAL.brass; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, R + 2, 0, Math.PI * 2); g.stroke();
  if (mark) {
    g.save(); g.translate(cx, cy + R - 4); g.fillStyle = PAL.vellum;
    if (mark === 'moth') { const p = new Path2D(); p.ellipse(-9, -3, 9, 6, -0.4, 0, Math.PI * 2); p.ellipse(9, -3, 9, 6, 0.4, 0, Math.PI * 2); p.ellipse(0, 0, 2.5, 8, 0, 0, Math.PI * 2); g.fill(p); }
    else { const p = new Path2D(); p.ellipse(-11, -4, 11, 3, -0.15, 0, Math.PI * 2); p.ellipse(11, -4, 11, 3, 0.15, 0, Math.PI * 2); p.ellipse(-10, 2, 9, 2.5, 0.2, 0, Math.PI * 2); p.ellipse(10, 2, 9, 2.5, -0.2, 0, Math.PI * 2); p.rect(-1.5, -8, 3, 18); g.fill(p); }
    g.restore();
  }
}

// ---------- The lamps' moths, thrown on the ceiling ----------
export function drawLampThrow(g, w, h, { spots, motif = 'dragonfly', seed = 1 }) {
  g.clearRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2, R = w / 2;
  // the shade's pattern, blown up: rings of leaded petals in its colours, fading at the edge
  const colors = { dragonfly: ['#4fb0c0', '#2a7fb0', '#d8f0ea'], wisteria: ['#8a45c4', '#a05ad0', '#e8c86a'], peacock: ['#14875a', '#1d4fb8', '#f2a51a'], poppy: ['#d9241e', '#f2a51a', '#5aa83a'] }[motif];
  for (let ring = 5; ring >= 1; ring--) for (let i = 0; i < 16; i++) {
    const a0 = (i / 16) * Math.PI * 2, a1 = ((i + 1) / 16) * Math.PI * 2, r = (ring / 5) * R * 0.98;
    g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, a0, a1); g.closePath();
    g.fillStyle = colors[(i + ring) % 3]; g.globalAlpha = 0.18 + (5 - ring) * 0.08; g.fill();
    g.globalAlpha = 1; g.strokeStyle = 'rgba(0,0,0,0.85)'; g.lineWidth = 5; g.stroke();
  }
  // the moth in the middle, with its spots
  const cell = (path, fill) => { g.fillStyle = fill; g.fill(path); g.strokeStyle = '#000'; g.lineWidth = 4; g.stroke(path); };
  moth(cell, cx, cy, R * 0.42, seeded(seed), { spots, colors: ['#f0e6c8', '#e0d0a8', '#fff6dc', '#c9b88a'] });
  // soft edge
  const fade = g.createRadialGradient(cx, cy, R * 0.6, cx, cy, R);
  fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,1)');
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = fade; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
}
// A gallery pane's moth, thrown on the floor: a pale silhouette with the point's letters
export function drawPaneThrow(g, w, h, { point }) {
  g.clearRect(0, 0, w, h);
  const cell = (path, fill) => { g.fillStyle = fill; g.fill(path); };
  moth(cell, w / 2, h / 2, w * 0.4, seeded(2), { colors: ['rgba(255,240,200,0.75)', 'rgba(255,230,180,0.65)', 'rgba(255,250,230,0.85)', 'rgba(255,235,190,0.8)'] });
  write(g, point, w / 2, h * 0.86, { size: w * 0.1, font: DISPLAY, align: 'center', color: 'rgba(255,240,200,0.8)' });
}
// A number lit in the mosaic where two moths cross
export function drawCrossing(g, w, h, { n }) {
  g.clearRect(0, 0, w, h);
  const glowG = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  glowG.addColorStop(0, 'rgba(255,230,160,0.55)'); glowG.addColorStop(1, 'rgba(255,230,160,0)');
  g.fillStyle = glowG; g.fillRect(0, 0, w, h);
  write(g, String(n), w / 2, h / 2 + h * 0.04, { size: h * 0.62, font: DISPLAY, align: 'center', base: 'middle', color: '#fff4d0' });
}
// A small etched moth for a gallery pane (in the glass itself)
export function drawEtchedPane(g, w, h, { point, seed = 1 }) {
  drawPane(g, w, h, { seed, motif: 'moth', shape: 'rect' });
  write(g, point, w / 2, h - 18, { size: 34, font: DISPLAY, align: 'center', color: PAL.amber });
}

// ---------- The light table's cartoon ----------
// lit: how much light comes from below (the drawing shows); uv: how much Wood's light is on the
// table (the uranium-ink signs glow). table: point -> sign
export function drawCartoon(g, w, h, { table, lit = 1, uv = 0 }) {
  g.fillStyle = '#1a1814'; g.fillRect(0, 0, w, h);
  g.globalAlpha = 0.15 + lit * 0.85;
  g.fillStyle = '#f1e7cf'; g.fillRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2 + 10, R = Math.min(w, h) * 0.34;
  g.strokeStyle = '#3a3020'; g.lineWidth = 3;
  // the lantern's octagon from above, and its eight gaps
  g.beginPath(); for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 - Math.PI / 8 + (i * Math.PI) / 4; const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
  g.beginPath(); g.arc(cx, cy, R * 0.25, 0, Math.PI * 2); g.stroke();
  COMPASS.forEach((pt, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 4;
    g.beginPath(); g.moveTo(cx + Math.cos(a) * R * 0.25, cy + Math.sin(a) * R * 0.25); g.lineTo(cx + Math.cos(a) * R * 0.92, cy + Math.sin(a) * R * 0.92); g.stroke();
    write(g, pt, cx + Math.cos(a) * R * 1.22, cy + Math.sin(a) * R * 1.22, { size: 30, font: DISPLAY, align: 'center', base: 'middle', color: '#7a1424' });
    g.strokeStyle = 'rgba(58,48,32,0.35)'; g.beginPath(); g.arc(cx + Math.cos(a) * R * 0.66, cy + Math.sin(a) * R * 0.66, R * 0.15, 0, Math.PI * 2); g.stroke(); g.strokeStyle = '#3a3020';
  });
  write(g, 'THE MOTH LANTERN · from above · O.H.', cx, 34, { size: 24, font: BOOK, italic: true, align: 'center', color: '#3a3020' });
  g.globalAlpha = 1;
  // the signs, in uranium ink: faint on the paper, blazing green under Wood's light
  COMPASS.forEach((pt, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 4;
    const x = cx + Math.cos(a) * R * 0.66, y = cy + Math.sin(a) * R * 0.66;
    g.save(); g.translate(x, y);
    g.globalAlpha = 0.04 + uv * 0.96;
    if (uv > 0.05) { g.shadowColor = PAL.uranium; g.shadowBlur = 18 * uv; }
    drawSign(g, table[pt], R * 0.11, uv > 0.05 ? PAL.uranium : '#d8ccb0');
    g.restore();
  });
}
// A wing's sign: crescent, star, eye, comet, leaf, wave, key, flame
export function drawSign(g, sign, s, color) {
  g.fillStyle = color; g.strokeStyle = color; g.lineWidth = Math.max(2, s * 0.16); g.lineCap = 'round'; g.lineJoin = 'round';
  const p = new Path2D();
  switch (sign) {
    case 'crescent': g.beginPath(); g.arc(0, 0, s, 0.5, Math.PI * 2 - 0.5); g.arc(s * 0.45, 0, s * 0.75, Math.PI * 2 - 0.9, 0.9, true); g.fill(); return;
    case 'star': for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? s * 0.45 : s; if (i) p.lineTo(Math.cos(a) * r, Math.sin(a) * r); else p.moveTo(Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); g.fill(p); return;
    case 'eye': g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * 0.9, s, 0); g.quadraticCurveTo(0, s * 0.9, -s, 0); g.stroke(); g.beginPath(); g.arc(0, 0, s * 0.32, 0, Math.PI * 2); g.fill(); return;
    case 'comet': g.beginPath(); g.arc(s * 0.45, -s * 0.45, s * 0.38, 0, Math.PI * 2); g.fill(); for (const o of [-0.25, 0, 0.25]) { g.beginPath(); g.moveTo(s * 0.2 + o * s, -s * 0.2 + o * s); g.lineTo(-s + o * s * 0.5, s - o * s * 0.5); g.stroke(); } return;
    case 'leaf': g.beginPath(); g.moveTo(0, s); g.quadraticCurveTo(-s, 0, 0, -s); g.quadraticCurveTo(s, 0, 0, s); g.fill(); return;
    case 'wave': g.beginPath(); for (let i = 0; i <= 24; i++) { const x = -s + (i / 24) * 2 * s; const y = Math.sin((i / 24) * Math.PI * 3) * s * 0.35; if (i) g.lineTo(x, y - s * 0.3); else g.moveTo(x, y - s * 0.3); } g.stroke(); g.beginPath(); for (let i = 0; i <= 24; i++) { const x = -s + (i / 24) * 2 * s; const y = Math.sin((i / 24) * Math.PI * 3) * s * 0.35; if (i) g.lineTo(x, y + s * 0.35); else g.moveTo(x, y + s * 0.35); } g.stroke(); return;
    case 'key': g.beginPath(); g.arc(-s * 0.5, 0, s * 0.4, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(-s * 0.1, 0); g.lineTo(s, 0); g.moveTo(s * 0.7, 0); g.lineTo(s * 0.7, s * 0.35); g.moveTo(s * 0.45, 0); g.lineTo(s * 0.45, s * 0.3); g.stroke(); return;
    case 'flame': g.beginPath(); g.moveTo(0, s); g.bezierCurveTo(-s * 0.9, s * 0.3, -s * 0.2, -s * 0.3, 0, -s); g.bezierCurveTo(s * 0.3, -s * 0.3, s * 0.9, s * 0.3, 0, s); g.fill(); return;
    default: g.beginPath(); g.arc(0, 0, s * 0.5, 0, Math.PI * 2); g.fill();
  }
}

// ---------- The kiln's test tile ----------
// mixes: { gold, rose, sea, white } how strongly each mix of light is on the tile (0..1)
export function drawKilnTile(g, w, h, { kiln, mixes = {} }) {
  g.fillStyle = '#e8e4dc'; g.fillRect(0, 0, w, h);
  grain(g, w, h, 10);
  g.strokeStyle = '#8a8478'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
  const spots = [['gold', '#f2b01a', 0.5, 0.42], ['rose', '#ff6fa0', 0.27, 0.72], ['sea', '#3ad6c8', 0.73, 0.72]];
  for (const [mix, color, fx, fy] of spots) {
    const k = mixes[mix] ?? 0;
    if (k <= 0.02) continue;
    g.globalAlpha = k;
    const glowG = g.createRadialGradient(w * fx, h * fy, 0, w * fx, h * fy, w * 0.3);
    glowG.addColorStop(0, color); glowG.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = glowG; g.fillRect(0, 0, w, h);
    write(g, String(kiln[mix]), w * fx, h * fy, { size: h * 0.24, font: DISPLAY, align: 'center', base: 'middle', color: mix === 'gold' ? '#6a3a00' : mix === 'rose' ? '#5a0a2a' : '#06403a' });
    g.globalAlpha = 1;
  }
}

// ---------- The ending: what the Lantern throws on the dome ----------
// Light and shadow only: two children in a night garden, a boy holding up a lamp, a girl with a
// net, moths in a ring around the light, and the words around the rim
export function drawNocturne(g, w, h) {
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  const cx = w / 2, cy = h * 0.5;
  // the lamp's light
  const halo = g.createRadialGradient(cx - w * 0.05, cy - h * 0.12, 0, cx - w * 0.05, cy - h * 0.12, w * 0.42);
  halo.addColorStop(0, 'rgba(255,250,235,1)'); halo.addColorStop(0.35, 'rgba(200,196,186,0.7)'); halo.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = halo; g.fillRect(0, 0, w, h);
  // the garden: grass, two trees, flowers, in shadow
  g.fillStyle = '#000';
  g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * 0.8); for (let x = 0; x <= w; x += w / 40) g.lineTo(x, h * 0.8 - Math.abs(Math.sin(x * 0.07)) * h * 0.04); g.lineTo(w, h); g.fill();
  for (const tx of [0.1, 0.88]) { g.fillRect(w * tx - 8, h * 0.35, 16, h * 0.5); g.beginPath(); g.arc(w * tx, h * 0.32, w * 0.1, 0, Math.PI * 2); g.fill(); }
  // the boy, holding the lamp up
  const kid = (x, s, armUp) => {
    g.beginPath(); g.arc(x, h * 0.6 - s * 1.55, s * 0.32, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(x - s * 0.35, h * 0.6 - s * 1.2); g.lineTo(x + s * 0.35, h * 0.6 - s * 1.2); g.lineTo(x + s * 0.45, h * 0.6 + s * 0.2); g.lineTo(x - s * 0.45, h * 0.6 + s * 0.2); g.fill();
    g.fillRect(x - s * 0.3, h * 0.6 + s * 0.2, s * 0.18, s * 0.9); g.fillRect(x + s * 0.12, h * 0.6 + s * 0.2, s * 0.18, s * 0.9);
    g.lineWidth = s * 0.16; g.strokeStyle = '#000'; g.beginPath(); g.moveTo(x + s * 0.3, h * 0.6 - s * 1.1); g.lineTo(x + s * (armUp ? 0.55 : 0.9), h * 0.6 - s * (armUp ? 2.1 : 0.9)); g.stroke();
  };
  const s = h * 0.13;
  kid(cx - w * 0.12, s, true);
  g.beginPath(); g.arc(cx - w * 0.12 + s * 0.55, h * 0.6 - s * 2.25, s * 0.2, 0, Math.PI * 2); g.fill(); // the lamp, dark against its own light
  kid(cx + w * 0.1, s * 0.92, false);
  g.lineWidth = s * 0.06; g.beginPath(); g.moveTo(cx + w * 0.1 + s * 0.8, h * 0.6 - s * 0.85); g.lineTo(cx + w * 0.1 + s * 1.5, h * 0.6 - s * 2.0); g.stroke();
  g.beginPath(); g.ellipse(cx + w * 0.1 + s * 1.65, h * 0.6 - s * 2.25, s * 0.35, s * 0.25, -0.5, 0, Math.PI * 2); g.lineWidth = s * 0.05; g.stroke();
  // moths around the light
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2, r = w * (0.12 + (i % 3) * 0.025);
    const mx = cx - w * 0.05 + Math.cos(a) * r, my = cy - h * 0.12 + Math.sin(a) * r * 0.7;
    g.beginPath(); g.ellipse(mx - 7, my, 8, 5, -0.4, 0, Math.PI * 2); g.ellipse(mx + 7, my, 8, 5, 0.4, 0, Math.PI * 2); g.fill();
  }
  // the words, around the rim
  g.save(); g.translate(cx, cy);
  const words = 'FOR ANSELM, WHO SAW BY MOONLIGHT';
  g.font = `${Math.round(h * 0.06)}px ${DISPLAY}`; g.fillStyle = 'rgba(255,250,235,0.95)'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const R = Math.min(w, h) * 0.46, span = Math.PI * 0.9;
  [...words].forEach((ch, i) => { const a = Math.PI / 2 + span / 2 - (i / (words.length - 1)) * span; g.save(); g.rotate(a); g.translate(R, 0); g.rotate(-Math.PI / 2); g.fillText(ch, 0, 0); g.restore(); });
  g.restore();
}
