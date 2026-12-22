// Small Hours' pictures and surfaces, drawn in code on canvases: the bedroom's wallpaper and
// floorboards, Gran's and Juno's papers (in two hands), the zoetrope's frames, Gran's photo
// album of Gull Cottage, Juno's height chart, the railway drawing, the alarm clock and the sky
// through the window from night to dawn. Fredoka for print, Patrick Hand for handwriting.
import { canvasTexture } from '../kit.js';
import { FRAMES, PHOTOS, SPOTS, ROOMS, HEIGHTS, BUTTON_NAMES } from './data.js';

export const PAL = {
  cream: '#fff6ec', paper: '#fffaf2', ink: '#3d2b4f', inkSoft: 'rgba(61,43,79,0.6)', grape: '#7f70ff', berry: '#ff6f96', mint: '#77d9ac',
  lemon: '#ffd25e', sky: '#7cc4ff', peach: '#ffb38a', caramel: '#e2a66b', caramelDark: '#c4844a', cocoa: '#8a5a44', rose: '#ffc2d4',
  lilac: '#cdbfff', sage: '#a9d8b8', night: '#2d2f6b', gran: '#9a8ea8',
};
export const FONT = '"Fredoka", sans-serif';
export const HAND = '"Patrick Hand", cursive';

const fontsReady = typeof document === 'undefined' ? Promise.resolve() : Promise.all([
  document.fonts?.load(`500 32px ${FONT}`), document.fonts?.load(`700 32px ${FONT}`), document.fonts?.load(`400 32px ${HAND}`),
]).catch(() => {});
// A canvas texture that draws itself again once the fonts are in (with its last arguments)
export function drawing(w, h, draw) {
  const tex = canvasTexture(w, h, draw);
  const redraw = tex.userData.redraw;
  tex.userData.redraw = (...args) => { tex.userData.args = args; redraw(...args); };
  fontsReady.then(() => tex.userData.redraw(...(tex.userData.args ?? [])));
  return tex;
}
export const seeded = (seed) => { let s = seed * 7919 + 13; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); };

// ---------- Writing ----------
export function write(g, str, x, y, { size = 24, color = PAL.ink, align = 'left', base = 'alphabetic', weight = 500, font = FONT, max } = {}) {
  g.font = `${weight} ${size}px ${font}`;
  if (max) { let s = size; while (s > 8 && g.measureText(str).width > max) { s -= 1; g.font = `${weight} ${s}px ${font}`; } }
  g.fillStyle = color; g.textAlign = align; g.textBaseline = base;
  g.fillText(str, x, y);
}
function wrapLines(g, text, maxWidth) {
  const lines = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const next = line ? `${line} ${word}` : word;
      if (line && g.measureText(next).width > maxWidth) { lines.push(line); line = word; } else line = next;
    }
    lines.push(line);
  }
  return lines;
}
// Paragraphs in a box, shrinking the type until they fit
export function paragraphs(g, texts, x, y, w, h, { size = 26, color = PAL.ink, lead = 1.3, gap = 0.45, weight = 500, align = 'left', font = FONT } = {}) {
  let s = Math.max(6, size), layout;
  for (;; s -= 1) {
    g.font = `${weight} ${s}px ${font}`;
    layout = texts.map((t) => wrapLines(g, t, w));
    const total = layout.reduce((a, ls) => a + ls.length * s * lead, 0) + (texts.length - 1) * s * gap;
    if (total <= h || s <= 6) break;
  }
  g.fillStyle = color; g.textAlign = align; g.textBaseline = 'top';
  let yy = y;
  const ax = align === 'center' ? x + w / 2 : x;
  for (const ls of layout) {
    for (const l of ls) { g.fillText(l, ax, yy); yy += s * lead; }
    yy += s * gap;
  }
  return yy;
}
const round = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

// ---------- Surfaces ----------
// Wallpaper: cream with soft rose stripes and little pressed flowers, like rolled-out clay
export function drawWallpaper(g, w, h) {
  const r = seeded(3);
  g.fillStyle = '#fbe9e6'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += w / 6) { g.fillStyle = 'rgba(255,190,205,0.35)'; g.fillRect(x, 0, w / 14, h); }
  for (let i = 0; i < 18; i++) {
    const x = (i % 6) * (w / 6) + w / 12 + (Math.floor(i / 6) % 2) * (w / 12) * 0.2, y = Math.floor(i / 6) * (h / 3) + h / 6;
    const c = [PAL.mint, PAL.lemon, PAL.lilac, PAL.sky][i % 4];
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + i;
      g.fillStyle = c; g.beginPath(); g.ellipse(x + Math.cos(a) * 9, y + Math.sin(a) * 9, 7, 5, a, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = '#fff3c0'; g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(150,100,120,${0.03 + r() * 0.04})`; g.fillRect(r() * w, r() * h, 2, 2); }
}
// Floorboards: warm caramel clay planks, pressed seams and a little grain
export function drawPlanks(g, w, h, { planks = 4, base = PAL.caramel } = {}) {
  const r = seeded(11);
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  const ph = h / planks;
  for (let i = 0; i < planks; i++) {
    g.fillStyle = `rgba(${i % 2 ? '255,230,200' : '160,100,60'},0.12)`; g.fillRect(0, i * ph, w, ph);
    for (let k = 0; k < 7; k++) {
      g.strokeStyle = `rgba(150,90,50,${0.12 + r() * 0.12})`; g.lineWidth = 1.5 + r() * 2;
      g.beginPath(); const y = i * ph + ph * (0.2 + r() * 0.6); g.moveTo(0, y);
      for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x / 60 + k) * 3);
      g.stroke();
    }
    g.fillStyle = 'rgba(110,60,30,0.45)'; g.fillRect(0, i * ph, w, 3);
    const cut = r() * w;
    g.fillRect(cut, i * ph, 3, ph);
  }
}
// Cork board
export function drawCork(g, w, h) {
  const r = seeded(5);
  g.fillStyle = '#d9a86c'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '120,70,30' : '250,220,170'},${0.15 + r() * 0.25})`; g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3); }
}
// A sheet of paper, optionally ruled, with a soft clay edge
export function drawPaper(g, w, h, { color = PAL.paper, ruled = false, seed = 1 } = {}) {
  const r = seeded(seed);
  g.fillStyle = color; g.fillRect(0, 0, w, h);
  if (ruled) for (let y = h * 0.14; y < h; y += h / 14) { g.fillStyle = 'rgba(124,196,255,0.35)'; g.fillRect(0, y, w, 2); }
  for (let i = 0; i < 80; i++) { g.fillStyle = `rgba(140,110,90,${0.03 + r() * 0.04})`; g.fillRect(r() * w, r() * h, 3, 3); }
  g.strokeStyle = 'rgba(61,43,79,0.12)'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
}
// A note: a title and paragraphs, printed or in a hand
export function drawNote(g, w, h, { title = '', texts = [], hand = false, color = PAL.paper, ruled = false, size = 30, titleColor = PAL.grape, seed = 1 } = {}) {
  drawPaper(g, w, h, { color, ruled, seed });
  const font = hand ? HAND : FONT;
  let y = h * 0.08;
  if (title) { write(g, title, w / 2, y + size * 1.1, { size: size * 1.15, weight: 700, align: 'center', color: titleColor, max: w * 0.88, font: hand ? HAND : FONT }); y += size * 1.8; }
  paragraphs(g, texts, w * 0.08, y, w * 0.84, h - y - h * 0.06, { size, font, weight: hand ? 400 : 500 });
}
// A cardboard moving box's label, in marker
export function drawBoxLabel(g, w, h, text) {
  g.fillStyle = '#f7e9d2'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(200,170,120,0.5)'; g.fillRect(0, h * 0.1, w, h * 0.1);
  paragraphs(g, [text], w * 0.06, h * 0.25, w * 0.88, h * 0.7, { size: 64, font: HAND, weight: 400, align: 'center', color: '#3a2c4a' });
}

// ---------- The elevator's buttons and the zoetrope ----------
export function drawButton(g, x, y, s, button, lit = false) {
  g.save(); g.translate(x, y);
  g.fillStyle = lit ? '#fff07a' : '#f3e6ff';
  g.beginPath(); g.arc(0, 0, s, 0, Math.PI * 2); g.fill();
  g.lineWidth = s * 0.12; g.strokeStyle = lit ? '#e3ac2a' : '#b9a8e8'; g.stroke();
  if (lit) { g.fillStyle = 'rgba(255,240,120,0.35)'; g.beginPath(); g.arc(0, 0, s * 1.5, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = PAL.ink; g.strokeStyle = PAL.ink; g.lineWidth = s * 0.1;
  const k = s * 0.55;
  if (button === 'moon') { g.beginPath(); g.arc(0, 0, k, 0.6, Math.PI * 2 - 0.6, false); g.arc(k * 0.55, 0, k * 0.75, Math.PI * 2 - 1.1, 1.1, true); g.fill(); }
  if (button === 'star') { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? k * 0.45 : k; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fill(); }
  if (button === 'shell') { g.beginPath(); g.moveTo(0, k * 0.8); for (let i = 0; i <= 6; i++) { const a = Math.PI + (i / 6) * Math.PI; g.lineTo(Math.cos(a) * k, Math.sin(a) * k * 0.9 + k * 0.15); } g.closePath(); g.fill();
    g.strokeStyle = '#f3e6ff'; for (let i = 1; i < 6; i++) { const a = Math.PI + (i / 6) * Math.PI; g.beginPath(); g.moveTo(0, k * 0.7); g.lineTo(Math.cos(a) * k * 0.85, Math.sin(a) * k * 0.8 + k * 0.15); g.stroke(); } }
  if (button === 'heart') { g.beginPath(); g.moveTo(0, k * 0.8); g.bezierCurveTo(-k * 1.3, -k * 0.1, -k * 0.5, -k * 1.0, 0, -k * 0.35); g.bezierCurveTo(k * 0.5, -k * 1.0, k * 1.3, -k * 0.1, 0, k * 0.8); g.fill(); }
  g.restore();
}
const BUTTON_POS = { moon: [0, 0], star: [1, 0], shell: [0, 1], heart: [1, 1] };
// A zoetrope frame: Gran (in clay) at the Freight Elevator's buttons, the cage lower in each frame
export function drawFrame(g, w, h, frame) {
  g.fillStyle = '#fff3e4'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffe1ea'; g.fillRect(0, h * 0.82, w, h * 0.18);
  // the shaft and the cage (at frame.cage of 0..7)
  const sx = w * 0.66, sw = w * 0.26;
  g.fillStyle = '#e8d6f2'; g.fillRect(sx, h * 0.06, sw, h * 0.78);
  g.strokeStyle = '#a58fc8'; g.lineWidth = 4; g.strokeRect(sx, h * 0.06, sw, h * 0.78);
  const cy = h * 0.08 + (frame.cage / 7) * h * 0.56;
  g.strokeStyle = '#7f70ff'; g.beginPath(); g.moveTo(sx + sw / 2, h * 0.06); g.lineTo(sx + sw / 2, cy); g.stroke();
  round(g, sx + 6, cy, sw - 12, h * 0.18, 8); g.fillStyle = '#ffd25e'; g.fill(); g.strokeStyle = '#c99418'; g.stroke();
  for (let i = 1; i < 4; i++) { g.fillStyle = '#c99418'; g.fillRect(sx + 6 + (i * (sw - 12)) / 4, cy + 4, 3, h * 0.18 - 8); }
  // the button panel
  const px = w * 0.3, py = h * 0.24, bs = w * 0.065;
  round(g, px - bs * 1.9, py - bs * 1.9, bs * 5.8, bs * 5.8, 12); g.fillStyle = '#b9a8e8'; g.fill();
  for (const [b, [i, j]] of Object.entries(BUTTON_POS)) drawButton(g, px + i * bs * 2.3 - bs * 0.2 + bs * 0.2, py + j * bs * 2.3, bs, b, frame.press === b);
  // Gran: a clay figure in a cardigan with a gray bun, her arm out to a button
  const gx = w * 0.14, gy = h * 0.83;
  g.fillStyle = '#b48fd8'; round(g, gx - w * 0.08, gy - h * 0.36, w * 0.16, h * 0.36, 30); g.fill();
  g.fillStyle = '#ffd9c2'; g.beginPath(); g.arc(gx, gy - h * 0.44, w * 0.065, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#c8c0cc'; g.beginPath(); g.arc(gx - w * 0.01, gy - h * 0.51, w * 0.04, 0, Math.PI * 2); g.fill();
  g.fillStyle = PAL.ink; g.beginPath(); g.arc(gx + w * 0.02, gy - h * 0.45, 3, 0, Math.PI * 2); g.fill();
  const target = frame.press ?? frame.reach;
  const [bi, bj] = BUTTON_POS[target];
  const tx = px + bi * bs * 2.3, ty = py + bj * bs * 2.3;
  const reach = frame.press ? 1 : 0.62;
  const sxh = gx + w * 0.05, syh = gy - h * 0.28;
  g.strokeStyle = '#b48fd8'; g.lineWidth = w * 0.035; g.lineCap = 'round';
  g.beginPath(); g.moveTo(sxh, syh); g.lineTo(sxh + (tx - sxh) * reach, syh + (ty - syh) * reach); g.stroke();
  g.fillStyle = '#ffd9c2'; g.beginPath(); g.arc(sxh + (tx - sxh) * reach, syh + (ty - syh) * reach, w * 0.022, 0, Math.PI * 2); g.fill();
  // sprocket holes along the strip's edge
  g.fillStyle = 'rgba(61,43,79,0.25)';
  for (let x = 10; x < w; x += 34) g.fillRect(x, h - 12, 16, 7);
}
export const frameById = (id) => FRAMES.find((f) => f.id === id);

// ---------- Gran's photo album: Gull Cottage, summer by summer ----------
// A piece of doll's furniture, drawn small (x, y: the middle of its feet)
export function drawPiece(g, piece, x, y, s) {
  g.save(); g.translate(x, y); g.lineJoin = 'round';
  const stroke = () => { g.strokeStyle = 'rgba(40,25,45,0.55)'; g.lineWidth = s * 0.05; g.stroke(); };
  if (piece === 'trunk') { round(g, -s * 0.5, -s * 0.55, s, s * 0.55, s * 0.08); g.fillStyle = '#a86a3e'; g.fill(); stroke(); g.fillStyle = '#e3ac2a'; g.fillRect(-s * 0.32, -s * 0.55, s * 0.08, s * 0.55); g.fillRect(s * 0.24, -s * 0.55, s * 0.08, s * 0.55); }
  if (piece === 'horse') {
    g.strokeStyle = '#8a5a44'; g.lineWidth = s * 0.08; g.beginPath(); g.arc(0, -s * 0.1, s * 0.55, Math.PI * 0.15, Math.PI * 0.85); g.stroke();
    round(g, -s * 0.35, -s * 0.62, s * 0.6, s * 0.25, s * 0.12); g.fillStyle = '#f5f0e6'; g.fill(); stroke();
    round(g, s * 0.15, -s * 0.9, s * 0.22, s * 0.38, s * 0.1); g.fill(); stroke();
    g.fillStyle = '#ff6f96'; g.fillRect(-s * 0.1, -s * 0.66, s * 0.2, s * 0.08);
    g.strokeStyle = '#8a5a44'; g.lineWidth = s * 0.05; for (const lx of [-0.28, 0.12]) { g.beginPath(); g.moveTo(lx * s, -s * 0.4); g.lineTo(lx * s, -s * 0.12); g.stroke(); }
  }
  if (piece === 'bed') { round(g, -s * 0.6, -s * 0.38, s * 1.2, s * 0.3, s * 0.06); g.fillStyle = '#7cc4ff'; g.fill(); stroke(); g.fillStyle = '#fff'; round(g, -s * 0.55, -s * 0.48, s * 0.32, s * 0.14, s * 0.06); g.fill(); g.fillStyle = '#c4844a'; g.fillRect(-s * 0.66, -s * 0.7, s * 0.1, s * 0.7); g.fillRect(s * 0.56, -s * 0.5, s * 0.1, s * 0.5); }
  if (piece === 'crib') { g.fillStyle = '#ffe1ea'; g.fillRect(-s * 0.42, -s * 0.5, s * 0.84, s * 0.12); g.strokeStyle = '#e9a0b4'; g.lineWidth = s * 0.05; for (let i = 0; i <= 6; i++) { g.beginPath(); g.moveTo(-s * 0.42 + (i * s * 0.84) / 6, -s * 0.72); g.lineTo(-s * 0.42 + (i * s * 0.84) / 6, -s * 0.05); g.stroke(); } g.fillRect(-s * 0.45, -s * 0.75, s * 0.9, s * 0.06); }
  if (piece === 'table') { g.fillStyle = '#e2a66b'; round(g, -s * 0.55, -s * 0.55, s * 1.1, s * 0.12, s * 0.04); g.fill(); stroke(); g.fillRect(-s * 0.45, -s * 0.45, s * 0.08, s * 0.45); g.fillRect(s * 0.37, -s * 0.45, s * 0.08, s * 0.45); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, -s * 0.6, s * 0.14, s * 0.05, 0, 0, Math.PI * 2); g.fill(); }
  if (piece === 'dresser') { round(g, -s * 0.4, -s * 1.1, s * 0.8, s * 1.1, s * 0.05); g.fillStyle = '#77d9ac'; g.fill(); stroke(); g.fillStyle = '#4fae84'; g.fillRect(-s * 0.36, -s * 0.5, s * 0.72, s * 0.06); g.fillRect(-s * 0.36, -s * 0.8, s * 0.72, s * 0.05);
    for (const [px, c] of [[-0.2, '#7cc4ff'], [0.05, '#ff6f96'], [0.25, '#ffd25e']]) { g.fillStyle = c; g.beginPath(); g.arc(px * s, -s * 0.92, s * 0.09, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#e8f8ef'; g.fillRect(-s * 0.32, -s * 0.42, s * 0.64, s * 0.36); }
  g.restore();
}
// Where each spot is in a cross-section of the house (fractions of the room's box)
const SPOT_X = { window: 0.2, eaves: 0.82, middle: 0.5, fire: 0.82, range: 0.82 };
export function drawHouseSection(g, x, y, w, h, layout, { year = null, people = [] } = {}) {
  const roomH = h / 3;
  // the roof, the walls
  g.fillStyle = '#ffc2d4'; g.beginPath(); g.moveTo(x - w * 0.04, y + roomH * 0.55); g.lineTo(x + w / 2, y - roomH * 0.35); g.lineTo(x + w * 1.04, y + roomH * 0.55); g.closePath(); g.fill();
  g.fillStyle = '#fff3e4'; g.fillRect(x, y + roomH * 0.2, w, h - roomH * 0.2);
  g.strokeStyle = '#8a5a44'; g.lineWidth = 5;
  ROOMS.forEach((room, i) => {
    const ry = y + roomH * (i + 1);
    g.beginPath(); g.moveTo(x, ry); g.lineTo(x + w, ry); g.stroke();
    // a window on the left, a fire or range on the right
    g.fillStyle = '#bfe3ff'; g.fillRect(x + w * 0.06, ry - roomH * 0.75, w * 0.12, roomH * 0.36);
    g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(x + w * 0.06, ry - roomH * 0.75, w * 0.12, roomH * 0.36);
    if (room !== 'attic') { g.fillStyle = room === 'kitchen' ? '#6d6480' : '#c97b5a'; g.fillRect(x + w * 0.9, ry - roomH * 0.5, w * 0.08, roomH * 0.5); g.fillStyle = '#ffb347'; g.fillRect(x + w * 0.915, ry - roomH * 0.25, w * 0.05, roomH * 0.15); }
    write(g, room[0].toUpperCase() + room.slice(1), x + w * 0.5, ry - roomH * 0.82, { size: Math.round(roomH * 0.13), align: 'center', color: 'rgba(61,43,79,0.35)', weight: 600 });
    g.strokeStyle = '#8a5a44'; g.lineWidth = 5;
    for (const spot of SPOTS[room]) {
      const piece = layout[spot];
      if (!piece) continue;
      const kind = spot.split('-')[1];
      drawPiece(g, piece, x + w * SPOT_X[kind], ry - 4, roomH * 0.52);
    }
  });
  g.strokeStyle = '#8a5a44'; g.lineWidth = 6; g.strokeRect(x, y + roomH * 0.2, w, h - roomH * 0.2);
  // people in the photo: Juno as a baby (in the crib) or a child
  for (const pp of people) {
    const [room, fx, kind] = pp;
    const ry = y + roomH * (ROOMS.indexOf(room) + 1);
    const px = x + w * fx;
    if (kind === 'baby') { g.fillStyle = '#ffd9c2'; g.beginPath(); g.arc(px, ry - roomH * 0.42, roomH * 0.07, 0, Math.PI * 2); g.fill(); g.fillStyle = '#fff'; g.fillRect(px - roomH * 0.1, ry - roomH * 0.36, roomH * 0.2, roomH * 0.08); }
    if (kind === 'child') {
      g.fillStyle = '#ffb38a'; round(g, px - roomH * 0.08, ry - roomH * 0.42, roomH * 0.16, roomH * 0.32, 8); g.fill();
      g.fillStyle = '#ffd9c2'; g.beginPath(); g.arc(px, ry - roomH * 0.52, roomH * 0.09, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#6b3f2a'; g.beginPath(); g.arc(px, ry - roomH * 0.56, roomH * 0.09, Math.PI, 0); g.fill();
      g.fillStyle = '#6b3f2a'; g.beginPath(); g.arc(px - roomH * 0.1, ry - roomH * 0.5, roomH * 0.04, 0, Math.PI * 2); g.arc(px + roomH * 0.1, ry - roomH * 0.5, roomH * 0.04, 0, Math.PI * 2); g.fill();
    }
  }
  void year;
}
// Who's in each summer's photos
const PEOPLE = { '79': [['bedroom', 0.82, 'baby']], '98': [], '16': [['bedroom', 0.2, 'baby']], '21': [['bedroom', 0.62, 'child']] };
// One album photo: a polaroid of the cottage cut open, with Gran's caption
// The snapshots on the cork board
export function drawSnapshot(g, w, h, kind) {
  g.fillStyle = '#fffdf7'; g.fillRect(0, 0, w, h);
  const x0 = w * 0.07, y0 = h * 0.08, pw = w * 0.86, ph = h * 0.68;
  g.save(); g.beginPath(); g.rect(x0, y0, pw, ph); g.clip(); g.translate(x0, y0);
  const sky = { beach: '#bfe3ff', lighthouse: '#ffd9c2', cottage: '#d6ecff' }[kind];
  g.fillStyle = sky; g.fillRect(0, 0, pw, ph);
  g.fillStyle = '#fff3b0'; g.beginPath(); g.arc(pw * 0.82, ph * 0.22, ph * 0.12, 0, Math.PI * 2); g.fill();
  if (kind === 'cottage') {
    g.fillStyle = '#a9d8b8'; g.fillRect(0, ph * 0.7, pw, ph * 0.3);
    g.fillStyle = '#fff6ec'; g.fillRect(pw * 0.28, ph * 0.4, pw * 0.4, ph * 0.38);
    g.fillStyle = '#ff8fb8'; g.beginPath(); g.moveTo(pw * 0.22, ph * 0.42); g.lineTo(pw * 0.48, ph * 0.14); g.lineTo(pw * 0.74, ph * 0.42); g.fill();
    g.fillStyle = '#7cc4ff'; g.fillRect(pw * 0.33, ph * 0.48, pw * 0.09, ph * 0.12); g.fillRect(pw * 0.54, ph * 0.48, pw * 0.09, ph * 0.12);
    g.fillStyle = '#c4844a'; g.fillRect(pw * 0.44, ph * 0.58, pw * 0.08, ph * 0.2);
    for (let i = 0; i < 9; i++) { g.fillStyle = ['#ff6f96', '#ffd25e', '#ffffff'][i % 3]; g.beginPath(); g.arc(pw * (0.06 + i * 0.11), ph * (0.86 + (i % 2) * 0.05), ph * 0.03, 0, Math.PI * 2); g.fill(); }
  } else {
    g.fillStyle = '#7cb8e8'; g.fillRect(0, ph * 0.5, pw, ph * 0.5);
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = ph * 0.02;
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(pw * (0.08 + i * 0.22), ph * (0.58 + (i % 2) * 0.06)); g.lineTo(pw * (0.2 + i * 0.22), ph * (0.58 + (i % 2) * 0.06)); g.stroke(); }
    g.fillStyle = kind === 'beach' ? '#f6dca8' : '#8f9ab0'; g.beginPath(); g.moveTo(0, ph * 0.72); g.quadraticCurveTo(pw * 0.5, ph * 0.62, pw, ph * 0.82); g.lineTo(pw, ph); g.lineTo(0, ph); g.fill();
    if (kind === 'beach') {
      g.fillStyle = '#ff6f96'; g.beginPath(); g.arc(pw * 0.36, ph * 0.56, ph * 0.2, Math.PI, 0); g.fill();
      g.strokeStyle = '#fffdf7'; g.lineWidth = ph * 0.03; g.beginPath(); g.moveTo(pw * 0.36, ph * 0.56); g.lineTo(pw * 0.36, ph * 0.86); g.stroke();
      for (const [x, c] of [[0.56, '#7f70ff'], [0.68, '#77d9ac']]) { g.fillStyle = c; g.beginPath(); g.ellipse(pw * x, ph * 0.76, pw * 0.035, ph * 0.09, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#ffd9c2'; g.beginPath(); g.arc(pw * x, ph * 0.62, ph * 0.05, 0, Math.PI * 2); g.fill(); }
    } else {
      for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#ff6f96' : '#fff6ec'; g.fillRect(pw * 0.4, ph * (0.26 + i * 0.11), pw * 0.13, ph * 0.11); }
      g.fillStyle = '#ffd25e'; g.fillRect(pw * 0.42, ph * 0.17, pw * 0.09, ph * 0.09);
      g.fillStyle = '#7f70ff'; g.beginPath(); g.moveTo(pw * 0.39, ph * 0.17); g.lineTo(pw * 0.465, ph * 0.07); g.lineTo(pw * 0.54, ph * 0.17); g.fill();
    }
  }
  g.restore();
  write(g, { beach: 'the beach', lighthouse: 'the light', cottage: 'Gull Cottage' }[kind], w / 2, h * 0.9, { size: Math.round(w * 0.09), align: 'center', font: HAND, weight: 400, color: '#4a3a60' });
}
export function drawPhoto(g, w, h, year) {
  g.fillStyle = '#fffdf7'; g.fillRect(0, 0, w, h);
  g.fillStyle = year === '79' ? '#f4e3c8' : year === '98' ? '#eef0f7' : '#f7efe8'; g.fillRect(w * 0.06, w * 0.06, w * 0.88, h * 0.74);
  drawHouseSection(g, w * 0.12, h * 0.12, w * 0.76, h * 0.64, PHOTOS[year], { people: PEOPLE[year] ?? [] });
  if (year === '79') { g.fillStyle = 'rgba(255,200,120,0.18)'; g.fillRect(w * 0.06, w * 0.06, w * 0.88, h * 0.74); }
  write(g, `Gull Cottage, summer '${year}`, w / 2, h * 0.9, { size: Math.round(w * 0.07), align: 'center', font: HAND, weight: 400, color: '#4a3a60', max: w * 0.86 });
}
// The real cottage's photo, for the 3D album cover
export function drawAlbumCover(g, w, h) {
  g.fillStyle = '#7f70ff'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.18)'; for (let i = 0; i < w; i += 18) g.fillRect(i, 0, 6, h);
  round(g, w * 0.14, h * 0.2, w * 0.72, h * 0.42, 14); g.fillStyle = '#fff6ec'; g.fill();
  write(g, 'GULL COTTAGE', w / 2, h * 0.38, { size: Math.round(w * 0.09), align: 'center', weight: 700, max: w * 0.66 });
  write(g, 'photos · T. M.', w / 2, h * 0.52, { size: Math.round(w * 0.07), align: 'center', font: HAND, weight: 400, max: w * 0.66 });
}

// ---------- Juno's things ----------
// The height chart on the door frame: a pencil line and a label for every birthday
export function drawHeightChart(g, w, h) {
  g.fillStyle = '#fff3e4'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(196,132,74,0.25)'; g.fillRect(w * 0.82, 0, w * 0.18, h);
  for (let i = 0; i <= 20; i++) { const y = h - (i / 20) * h; g.fillStyle = 'rgba(61,43,79,0.25)'; g.fillRect(w * 0.82, y, w * 0.12, 2); }
  HEIGHTS.forEach(([age, year], i) => {
    const y = h * (0.92 - i * 0.1);
    g.strokeStyle = '#4a3a60'; g.lineWidth = 3; g.beginPath(); g.moveTo(w * 0.08, y); g.lineTo(w * 0.8, y); g.stroke();
    write(g, `Juno, ${age}  ·  ${year}`, w * 0.1, y - 8, { size: Math.round(w * 0.11), font: HAND, weight: 400, color: '#4a3a60', max: w * 0.7 });
  });
}
// Juno's drawing of the Night Mail's route
export function drawRailway(g, w, h) {
  drawPaper(g, w, h, { color: '#fffdf6', seed: 6 });
  write(g, 'THE NIGHT MAIL', w / 2, h * 0.11, { size: Math.round(w * 0.06), align: 'center', font: HAND, weight: 400, color: PAL.grape });
  const L = (pts, c = '#4a3a60', wd = 5) => { g.strokeStyle = c; g.lineWidth = wd; g.lineCap = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h))); g.stroke(); };
  // the line: Run's End → points → tunnel (up) / bridge (down) → lighthouse → points → toy box / cottage
  L([[0.08, 0.5], [0.24, 0.5]]);
  L([[0.24, 0.5], [0.32, 0.32], [0.46, 0.32], [0.54, 0.5]], '#9a8ea8');
  L([[0.24, 0.5], [0.32, 0.66], [0.46, 0.66], [0.54, 0.5]], '#ff6f96', 7);
  L([[0.54, 0.5], [0.72, 0.5]], '#ff6f96', 7);
  L([[0.72, 0.5], [0.84, 0.3], [0.9, 0.24]], '#9a8ea8');
  L([[0.72, 0.5], [0.82, 0.7], [0.9, 0.82]], '#ff6f96', 7);
  L([[0.08, 0.5], [0.24, 0.5]], '#ff6f96', 7);
  // the tunnel's hill, with a sleeping dog; the bridge; the lighthouse; the toy box; the cottage
  g.fillStyle = '#a9d8b8'; g.beginPath(); g.ellipse(w * 0.39, h * 0.31, w * 0.09, h * 0.08, 0, Math.PI, 0); g.fill();
  write(g, 'Biscuit zzz', w * 0.39, h * 0.21, { size: Math.round(w * 0.035), align: 'center', font: HAND, weight: 400 });
  g.strokeStyle = '#7cc4ff'; g.lineWidth = 12; g.beginPath(); g.moveTo(w * 0.39, h * 0.58); g.lineTo(w * 0.39, h * 0.78); g.stroke();
  write(g, 'bridge', w * 0.39, h * 0.74, { size: Math.round(w * 0.032), align: 'center', font: HAND, weight: 400 });
  g.fillStyle = '#fff'; g.fillRect(w * 0.62, h * 0.32, w * 0.03, h * 0.12); g.fillStyle = '#ff6f96'; g.fillRect(w * 0.62, h * 0.36, w * 0.03, h * 0.03); g.fillStyle = '#ffd25e'; g.fillRect(w * 0.615, h * 0.29, w * 0.04, h * 0.03);
  write(g, 'lighthouse', w * 0.635, h * 0.27, { size: Math.round(w * 0.032), align: 'center', font: HAND, weight: 400 });
  write(g, 'toy box', w * 0.9, h * 0.2, { size: Math.round(w * 0.032), align: 'center', font: HAND, weight: 400 });
  g.fillStyle = '#ffc2d4'; g.fillRect(w * 0.87, h * 0.82, w * 0.08, h * 0.08);
  write(g, 'Gull Cottage', w * 0.9, h * 0.96, { size: Math.round(w * 0.032), align: 'center', font: HAND, weight: 400 });
  write(g, 'Run\'s End', w * 0.08, h * 0.45, { size: Math.round(w * 0.032), align: 'center', font: HAND, weight: 400 });
  paragraphs(g, ['From Run\'s End over the Bridge, past the Lighthouse, never through the Tunnel (Biscuit\'s sleeping in there) and home to Gull Cottage.'], w * 0.06, h * 0.84, w * 0.68, h * 0.14, { size: Math.round(w * 0.034), font: HAND, weight: 400 });
}
// Juno's crayon drawings for the walls (decoration)
export function drawCrayon(g, w, h, kind) {
  drawPaper(g, w, h, { color: '#fffdf6', seed: kind.length });
  g.lineCap = 'round'; g.lineJoin = 'round';
  const scribble = (c, wd, pts) => { g.strokeStyle = c; g.lineWidth = wd; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h))); g.stroke(); };
  if (kind === 'gull') {
    scribble('#7cc4ff', 10, [[0.05, 0.8], [0.3, 0.76], [0.55, 0.82], [0.95, 0.78]]);
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(w * 0.5, h * 0.5, w * 0.2, h * 0.12, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#9a8ea8'; g.lineWidth = 4; g.stroke();
    scribble('#9a8ea8', 6, [[0.38, 0.45], [0.48, 0.3], [0.55, 0.45]]);
    g.fillStyle = '#ffb347'; g.beginPath(); g.moveTo(w * 0.7, h * 0.48); g.lineTo(w * 0.82, h * 0.5); g.lineTo(w * 0.7, h * 0.54); g.fill();
    write(g, 'Gran\'s gull', w / 2, h * 0.18, { size: Math.round(w * 0.08), align: 'center', font: HAND, weight: 400 });
  } else if (kind === 'family') {
    const cols = ['#ff6f96', '#7cc4ff', '#77d9ac', '#ffd25e'];
    cols.forEach((c, i) => { const x = 0.2 + i * 0.2; g.fillStyle = c; g.beginPath(); g.ellipse(x * w, 0.62 * h, w * 0.06, h * 0.16, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#ffd9c2'; g.beginPath(); g.arc(x * w, 0.38 * h, w * 0.05, 0, Math.PI * 2); g.fill(); });
    write(g, 'MOM  DAD  ME  GRAN', w / 2, h * 0.92, { size: Math.round(w * 0.07), align: 'center', font: HAND, weight: 400, max: w * 0.9 });
    scribble('#ffd25e', 8, [[0.8, 0.1], [0.9, 0.2]]);
  } else {
    g.fillStyle = '#ffc2d4'; g.beginPath(); g.moveTo(w * 0.2, h * 0.5); g.lineTo(w * 0.5, h * 0.22); g.lineTo(w * 0.8, h * 0.5); g.fill();
    g.fillStyle = '#fff3e4'; g.fillRect(w * 0.25, h * 0.5, w * 0.5, h * 0.36);
    g.fillStyle = '#7cc4ff'; g.fillRect(w * 0.3, h * 0.56, w * 0.1, h * 0.1); g.fillRect(w * 0.6, h * 0.56, w * 0.1, h * 0.1);
    g.fillStyle = '#c4844a'; g.fillRect(w * 0.46, h * 0.66, w * 0.08, h * 0.2);
    write(g, 'our new flat??', w / 2, h * 0.14, { size: Math.round(w * 0.08), align: 'center', font: HAND, weight: 400 });
  }
}

// ---------- The sky, the clock ----------
// The view through the window: rooftops and chimneys against the sky, from deep night (k 0)
// through gray to a pink and gold dawn (k 1)
export function drawSky(g, w, h, k = 0) {
  const mix = (a, b, t) => { const pa = a.match(/\w\w/g).map((x) => parseInt(x, 16)), pb = b.match(/\w\w/g).map((x) => parseInt(x, 16)); return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`; };
  const stops = [[0, '2d2f6b', '5a4f9a'], [0.55, '4a5a9a', 'a99cc8'], [0.8, '8a8fc8', 'f5b8c8'], [1, 'ffc8a8', 'ffe7a0']];
  let i = 0; while (i < stops.length - 2 && k > stops[i + 1][0]) i++;
  const [k0, top0, bot0] = stops[i], [k1, top1, bot1] = stops[i + 1];
  const t = Math.min(1, Math.max(0, (k - k0) / (k1 - k0)));
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, mix(top0, top1, t)); grad.addColorStop(1, mix(bot0, bot1, t));
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  // stars and the moon fade out
  const r = seeded(2);
  const starA = Math.max(0, 1 - k * 1.6);
  for (let s = 0; s < 70; s++) { g.fillStyle = `rgba(255,250,220,${starA * (0.4 + r() * 0.6)})`; const x = r() * w, y = r() * h * 0.6; g.beginPath(); g.arc(x, y, 1.2 + r() * 2, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = `rgba(255,248,215,${Math.max(0.15, 1 - k)})`; g.beginPath(); g.arc(w * 0.75, h * (0.2 + k * 0.25), w * 0.06, 0, Math.PI * 2); g.fill();
  if (k > 0.6) { g.fillStyle = `rgba(255,210,94,${(k - 0.6) * 1.8})`; g.beginPath(); g.arc(w * 0.25, h * 0.86, w * 0.14, Math.PI, 0); g.fill(); }
  // rooftops, chimneys and a tree, in clay-dark shapes, with a few lit windows
  const roof = mix('1e1d45', '8a6f8a', Math.min(1, k * 1.1));
  g.fillStyle = roof;
  const rr = seeded(9);
  let x = 0;
  while (x < w) {
    const rw = w * (0.12 + rr() * 0.12), rh = h * (0.18 + rr() * 0.14);
    g.beginPath(); g.moveTo(x, h); g.lineTo(x, h - rh); g.lineTo(x + rw / 2, h - rh - h * 0.08); g.lineTo(x + rw, h - rh); g.lineTo(x + rw, h); g.fill();
    g.fillRect(x + rw * 0.7, h - rh - h * 0.1, rw * 0.1, h * 0.08);
    if (rr() < 0.6) { g.fillStyle = `rgba(255,214,120,${0.9 - k * 0.6})`; g.fillRect(x + rw * 0.3, h - rh * 0.6, rw * 0.14, rh * 0.18); g.fillStyle = roof; }
    x += rw + w * 0.01;
  }
  g.beginPath(); g.ellipse(w * 0.08, h * 0.62, w * 0.09, h * 0.16, 0, 0, Math.PI * 2); g.fill();
  // birds at first light
  if (k > 0.78) { g.strokeStyle = 'rgba(70,50,90,0.6)'; g.lineWidth = 3; for (let b = 0; b < 3; b++) { const bx = w * (0.35 + b * 0.08), by = h * (0.3 + b * 0.05); g.beginPath(); g.moveTo(bx - 10, by); g.quadraticCurveTo(bx - 5, by - 6, bx, by); g.quadraticCurveTo(bx + 5, by - 6, bx + 10, by); g.stroke(); } }
}
// Juno's alarm clock: minutes past three
export function drawClock(g, w, h, minutes = 0) {
  g.clearRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2, R = w * 0.46;
  g.fillStyle = '#fffaf2'; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
  g.lineWidth = w * 0.03; g.strokeStyle = '#ff6f96'; g.stroke();
  for (let i = 1; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    write(g, String(i), cx + Math.cos(a) * R * 0.78, cy + Math.sin(a) * R * 0.78, { size: Math.round(w * 0.1), align: 'center', base: 'middle', weight: 600 });
  }
  const total = 180 + minutes; // since midnight
  const hA = ((total / 60) % 12) / 12 * Math.PI * 2 - Math.PI / 2, mA = ((total % 60) / 60) * Math.PI * 2 - Math.PI / 2;
  g.lineCap = 'round'; g.strokeStyle = PAL.ink;
  g.lineWidth = w * 0.045; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(hA) * R * 0.48, cy + Math.sin(hA) * R * 0.48); g.stroke();
  g.lineWidth = w * 0.03; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(mA) * R * 0.72, cy + Math.sin(mA) * R * 0.72); g.stroke();
  // the alarm hand at seven
  const aA = (7 / 12) * Math.PI * 2 - Math.PI / 2;
  g.strokeStyle = '#ff6f96'; g.lineWidth = w * 0.02; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(aA) * R * 0.6, cy + Math.sin(aA) * R * 0.6); g.stroke();
  g.fillStyle = PAL.ink; g.beginPath(); g.arc(cx, cy, w * 0.035, 0, Math.PI * 2); g.fill();
}
export const BUTTON_LABEL = (b) => BUTTON_NAMES[b] ?? b;
