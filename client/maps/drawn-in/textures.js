// Drawn In's drawings, all made in code on canvases: Wren's plan, the model's top view, the
// elevation, the tracing sheets, the title block, tags, notes and grid bubbles. White ink on
// blueprint blue, hand lettering in Architects Daughter, labels in IBM Plex Mono. The close-up
// panels draw the same pictures bigger.
import { canvasTexture } from '../kit.js';
import { GRID_COLS, KEY_CELL, PENCIL_CELLS, PEG_RADII, DATE_TEXT, STORY, NOTES, cellCenter } from './data.js';

export const PAL = { bp: '#1f5aa6', dark: '#17478a', deep: '#163f78', ink: '#eaf4ff', faint: 'rgba(234,244,255,0.35)', grid: 'rgba(234,244,255,0.12)', sun: '#ffd166', pencil: 'rgba(205,215,230,0.45)', red: '#ffb3a1' };
export const HAND = '"Architects Daughter", cursive';
export const MONO = '"IBM Plex Mono", monospace';

// The two fonts load on first use: everything drawn with text is drawn again once they're in
const fontsReady = typeof document === 'undefined' ? Promise.resolve() : Promise.all([
  document.fonts?.load(`32px ${HAND}`), document.fonts?.load(`400 32px ${MONO}`), document.fonts?.load(`600 32px ${MONO}`),
]).catch(() => {});
export function drawing(w, h, draw) {
  const tex = canvasTexture(w, h, draw);
  fontsReady.then(() => tex.userData.redraw(...(tex.userData.args ?? [])));
  // remember the last arguments, so a font reload draws the current state
  const redraw = tex.userData.redraw;
  tex.userData.redraw = (...args) => { tex.userData.args = args; redraw(...args); };
  return tex;
}

// ---------- Pen and paper ----------
export function paper(g, w, h, { step = 24, bg = PAL.bp } = {}) {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(234,244,255,0.08)'; g.lineWidth = 1;
  g.beginPath();
  for (let x = step; x < w; x += step) { g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, h); }
  for (let y = step; y < h; y += step) { g.moveTo(0, y + 0.5); g.lineTo(w, y + 0.5); }
  g.stroke();
}
function pen(g, color = PAL.ink, width = 2, dash = []) { g.strokeStyle = color; g.lineWidth = width; g.setLineDash(dash); g.lineCap = 'round'; g.lineJoin = 'round'; }
function line(g, x1, y1, x2, y2) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
function rect(g, x, y, w, h) { g.strokeRect(x, y, w, h); }
function circle(g, x, y, r, fill) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill(); } g.stroke(); }
// Text never runs off its canvas: if it's wider than `max` (by default, the room between x
// and the canvas edges for its alignment) the lettering shrinks to fit. Returns the size used.
export function write(g, str, x, y, { size = 24, font = HAND, color = PAL.ink, align = 'left', base = 'alphabetic', weight = 400, max } = {}) {
  g.font = `${weight} ${size}px ${font}`;
  const room = max ?? roomFor(g, x, align);
  const wide = g.measureText(str).width;
  if (wide > room && room > 0) {
    size *= room / wide;
    g.font = `${weight} ${size}px ${font}`;
  }
  g.fillStyle = color; g.textAlign = align; g.textBaseline = base;
  g.fillText(str, x, y);
  return size;
}
const EDGE = 14; // px kept clear at the canvas edges (and frames drawn near them)
function roomFor(g, x, align) {
  const t = g.getTransform?.();
  const W = g.canvas?.width;
  if (!W || (t && !t.isIdentity)) return Infinity; // rotated labels pass their own max
  if (align === 'center') return 2 * Math.min(x, W - x) - EDGE * 2;
  if (align === 'right' || align === 'end') return x - EDGE;
  return W - x - EDGE;
}
function wrapLines(g, text, maxWidth) {
  const out = [];
  for (const para of String(text).split('\n')) {
    let row = '';
    for (const word of para.split(' ')) {
      const next = row ? `${row} ${word}` : word;
      if (g.measureText(next).width > maxWidth && row) { out.push(row); row = word; } else row = next;
    }
    out.push(row);
  }
  return out;
}
// A paragraph in hand lettering; returns the y below it
export function paragraph(g, text, x, y, maxWidth, { size = 24, font = HAND, color = PAL.ink, lead = 1.3, weight = 400 } = {}) {
  g.font = `${weight} ${size}px ${font}`;
  for (const row of wrapLines(g, text, maxWidth)) { write(g, row, x, y, { size, font, color, weight, max: maxWidth }); y += size * lead; }
  return y;
}
// How tall a paragraph would be (rows × line height)
function paragraphHeight(g, text, maxWidth, { size = 24, font = HAND, lead = 1.3, weight = 400 } = {}) {
  g.font = `${weight} ${size}px ${font}`;
  return wrapLines(g, text, maxWidth).length * size * lead;
}
// An arrowed dimension line with its text in the middle
function dimension(g, x1, y1, x2, y2, text, { size = 20, color = PAL.ink } = {}) {
  pen(g, color, 1.5);
  line(g, x1, y1, x2, y2);
  const a = Math.atan2(y2 - y1, x2 - x1);
  for (const [x, y, s] of [[x1, y1, 1], [x2, y2, -1]]) {
    line(g, x, y, x + s * 10 * Math.cos(a - 0.4), y + s * 10 * Math.sin(a - 0.4));
    line(g, x, y, x + s * 10 * Math.cos(a + 0.4), y + s * 10 * Math.sin(a + 0.4));
  }
  if (text) {
    g.save();
    g.translate((x1 + x2) / 2, (y1 + y2) / 2);
    g.rotate(Math.abs(a) > Math.PI / 2 ? a + Math.PI : a);
    g.font = `600 ${size}px ${MONO}`;
    const tw = g.measureText(text).width + 10;
    g.fillStyle = PAL.bp; g.fillRect(-tw / 2, -size * 0.7, tw, size * 1.2);
    write(g, text, 0, 0, { size, font: MONO, weight: 600, color, align: 'center', base: 'middle' });
    g.restore();
  }
}
function cross(g, x, y, r, color, width) { pen(g, color, width); line(g, x - r, y - r, x + r, y + r); line(g, x - r, y + r, x + r, y - r); }
// A splash of spilt ink
function inkBlot(g, x, y, r) {
  g.fillStyle = '#0c2347';
  g.beginPath();
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2, k = r * (0.75 + 0.35 * Math.sin(i * 2.7) * Math.cos(i * 1.3));
    if (i) g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); else g.moveTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  g.fill();
  for (const [dx, dy, s] of [[r * 1.2, -r * 0.4, 0.18], [-r * 1.1, r * 0.5, 0.14], [r * 0.4, r * 1.15, 0.12], [-r * 0.5, -r * 1.2, 0.1]]) { g.beginPath(); g.arc(x + dx, y + dy, r * s, 0, Math.PI * 2); g.fill(); }
}

// ---------- The plan (Studio drafting table) and the model's top view (Workshop) ----------
// The house is drawn in a square; (x, z) in meters → canvas
export function drawPlan(g, w, h, { model = false } = {}) {
  paper(g, w, h, { bg: PAL.bp });
  const S = Math.min(w * 0.58, h * 0.82) / 10, X0 = h * 0.1, Y0 = h * 0.1;
  const P = (x, z) => [X0 + (x + 5) * S, Y0 + (z + 5) * S];
  // the grid, with bubbles (columns A..J along the top, rows 1..10 down the left)
  pen(g, PAL.grid, 1, [4, 6]);
  for (let i = 1; i < 10; i++) { line(g, ...P(-5 + i, -5), ...P(-5 + i, 5)); line(g, ...P(-5, -5 + i), ...P(5, -5 + i)); }
  for (let i = 0; i < 10; i++) {
    const [cx] = P(-4.5 + i, 0), [, ry] = P(0, -4.5 + i);
    pen(g, PAL.ink, 1.5);
    circle(g, cx, Y0 - S * 0.42, S * 0.28);
    write(g, GRID_COLS[i], cx, Y0 - S * 0.42, { size: S * 0.32, font: MONO, weight: 600, align: 'center', base: 'middle' });
    circle(g, X0 - S * 0.42, ry, S * 0.28);
    write(g, String(i + 1), X0 - S * 0.42, ry, { size: S * 0.3, font: MONO, weight: 600, align: 'center', base: 'middle' });
  }
  // walls
  pen(g, PAL.ink, 4);
  const wall = (x1, z1, x2, z2) => line(g, ...P(x1, z1), ...P(x2, z2));
  wall(-5, -5, 5, -5); wall(-5, -5, -5, 5); wall(5, -5, 5, 5);
  wall(-5, 5, -1.6, 5); wall(-0.4, 5, 5, 5); // the front door
  wall(0, -5, 0, 0);
  wall(-5, 0, -2.9, 0); wall(-2.1, 0, 2.05, 0); wall(2.95, 0, 5, 0);
  // door swings (thin arcs)
  const swing = (hx, hz, len, a0, a1) => { pen(g, PAL.faint, 1.5); g.beginPath(); const [px, py] = P(hx, hz); g.arc(px, py, len * S, a0, a1); g.stroke(); };
  if (model) swing(-2.9, 0, 0.8, Math.PI * 1.5, Math.PI * 2);
  else inkBlot(g, ...P(-2.5, -0.05), S * 0.95);
  if (model) {
    // Door B snapped off the model: a jagged break
    pen(g, PAL.ink, 2);
    g.beginPath();
    const pts = [[1.9, -0.1], [2.15, 0.08], [2.35, -0.12], [2.6, 0.1], [2.8, -0.08], [3.05, 0.06]];
    pts.forEach(([x, z], i) => { const [px, py] = P(x, z); if (i) g.lineTo(px, py); else g.moveTo(px, py); });
    g.stroke();
    write(g, 'snapped off', ...P(3.6, 0.65), { size: S * 0.3, align: 'center', color: PAL.sun });
  } else {
    swing(2.05, 0, 0.9, 0, Math.PI * 0.5);
    // an empty dimension for Door B: measure it
    const [ax, ay] = P(2.05, -0.55), [bx] = P(2.95, -0.55);
    dimension(g, ax, ay, bx, ay, '', { size: S * 0.22 });
    write(g, 'B', (ax + bx) / 2, ay - S * 0.18, { size: S * 0.3, align: 'center' });
  }
  swing(-1.6, 5, 1.2, Math.PI * 1.5, Math.PI * 2);
  // the stair (dashed: not drawn yet) and the gallery over the east of the Hall
  pen(g, PAL.ink, 1.5, [8, 6]);
  g.strokeRect(...P(1, 0.9), S, S * 4.1);
  for (let i = 1; i < 15; i++) line(g, ...P(1, 0.9 + i * 0.25), ...P(2, 0.9 + i * 0.25));
  g.strokeRect(...P(2, 0), S * 3, S * 5);
  g.setLineDash([]);
  write(g, 'GALLERY OVER', ...P(3.5, 4.4), { size: S * 0.26, font: MONO, align: 'center', color: PAL.faint });
  write(g, 'UP', ...P(1.5, 0.6), { size: S * 0.26, font: MONO, align: 'center' });
  // furniture, faint
  pen(g, PAL.faint, 1.5);
  const box = (x1, z1, x2, z2) => { const [a, b] = P(x1, z1), [c, d] = P(x2, z2); rect(g, a, b, c - a, d - b); };
  box(-3.25, -4.1, -1.75, -3.1); box(-5, -2.3, -4.2, -0.7); box(2.2, -2, 4.2, -1.2); box(-0.9, 1.7, 0.3, 2.5); box(3.8, -5, 4.8, -4.5);
  // the room names
  write(g, 'STUDIO', ...P(-2.5, -2.2), { size: S * 0.5 });
  write(g, 'WORKSHOP', ...P(2.5, -2.8), { size: S * 0.5, align: 'center' });
  write(g, 'HALL', ...P(-3.9, 1.3), { size: S * 0.5, align: 'center' });
  // the crosses: pencil (faint thoughts) and one in ink, on the plan only
  if (!model) {
    for (const cell of PENCIL_CELLS) { const [x, z] = cellCenter(cell); cross(g, ...P(x, z), S * 0.22, PAL.pencil, 1.5); }
    const [x, z] = cellCenter(KEY_CELL);
    cross(g, ...P(x, z), S * 0.26, PAL.ink, 4);
  }
  // the side column
  const cx = X0 + 10 * S + S * 0.8, cw = w - cx - S * 0.5;
  write(g, model ? 'MODEL · TOP VIEW' : 'PLAN', cx, Y0 + S * 0.2, { size: S * (model ? 0.42 : 0.55) });
  write(g, model ? 'SCALE 1:20' : 'SCALE 1:50', cx, Y0 + S * 0.85, { size: S * 0.34, font: MONO, weight: 600, color: PAL.sun });
  let y = Y0 + S * 1.6;
  const legend = [['ink', 'solid: drawn'], ['dash', 'dashed: still to draw'], ['pencil', 'pencil: just a thought']];
  for (const [kind, text] of legend) {
    if (kind === 'ink') pen(g, PAL.ink, 3); else if (kind === 'dash') pen(g, PAL.ink, 2, [8, 6]); else pen(g, PAL.pencil, 2);
    line(g, cx, y, cx + S * 0.8, y);
    g.setLineDash([]);
    write(g, text, cx + S, y + S * 0.12, { size: S * 0.3 });
    y += S * 0.55;
  }
  y = paragraph(g, model ? 'A 1:20 model in card and balsa. Measure solid things with calipers, then multiply by 20.' : 'Sheet 03 · The Lantern House. Measure lines with a scale rule, then multiply by 50.', cx, y + S * 0.3, cw, { size: S * 0.3 });
  // north arrow
  const [nx, ny] = [w - S * 0.9, Y0 + S * 0.6];
  pen(g, PAL.ink, 2);
  circle(g, nx, ny, S * 0.4);
  line(g, nx, ny + S * 0.3, nx, ny - S * 0.55);
  write(g, 'N', nx, ny - S * 0.6, { size: S * 0.32, font: MONO, weight: 600, align: 'center' });
}

// ---------- The elevation (Hall, west wall) ----------
export function drawElevation(g, w, h, { lit = false, glow = 0 } = {}) {
  paper(g, w, h);
  const S = h / 6.2, X0 = w * 0.08, Y0 = h - S * 0.6;
  const P = (x, y) => [X0 + x * S, Y0 - y * S]; // x: meters along the Hall (west → east), y: up
  write(g, 'ELEVATION · HALL, LOOKING EAST', w * 0.04, S * 0.55, { size: S * 0.32 });
  write(g, 'SCALE 1:50', w * 0.96, S * 0.55, { size: S * 0.22, font: MONO, weight: 600, align: 'right', color: PAL.sun });
  pen(g, PAL.ink, 3);
  line(g, ...P(0, 0), ...P(10, 0)); // floor
  line(g, ...P(0, 0), ...P(0, 5)); line(g, ...P(10, 0), ...P(10, 5)); line(g, ...P(0, 5), ...P(10, 5));
  // gallery slab and its rail
  g.fillStyle = 'rgba(234,244,255,0.15)';
  const [gx, gy] = P(7, 2.7), [gx2, gy2] = P(10, 2.6);
  g.fillRect(gx, gy, gx2 - gx, gy2 - gy);
  rect(g, gx, gy, gx2 - gx, gy2 - gy);
  pen(g, PAL.ink, 1.5);
  line(g, ...P(7, 2.7), ...P(7, 3.7)); line(g, ...P(7, 3.7), ...P(10, 3.7));
  // the stair, dashed
  pen(g, PAL.ink, 1.5, [7, 5]);
  g.beginPath(); g.moveTo(...P(6, 0));
  for (let i = 0; i < 15; i++) { g.lineTo(...P(6 + i * 0.065, (i + 1) * 0.18)); g.lineTo(...P(6 + (i + 1) * 0.065, (i + 1) * 0.18)); }
  g.stroke(); g.setLineDash([]);
  write(g, 'RISERS = ?', ...P(5.2, 1.6), { size: S * 0.28, align: 'center' });
  // the lantern
  pen(g, PAL.ink, 2);
  const [lx, ly] = P(8.6, 2.7);
  rect(g, lx - S * 0.25, ly - S * 0.3, S * 0.5, S * 0.3);
  rect(g, lx - S * 0.2, ly - S * 0.95, S * 0.4, S * 0.65);
  circle(g, lx, ly - S * 0.62, S * 0.13);
  write(g, 'LANTERN', lx, ly - S * 1.1, { size: S * 0.22, font: MONO, weight: 600, align: 'center' });
  // the front door and Door A, in elevation
  pen(g, PAL.faint, 1.5);
  // the height: from the Hall floor up to the gallery floor
  const [dx] = P(7.45, 0);
  dimension(g, dx, Y0, dx, gy, '2 700', { size: S * 0.26 });
  // light: once the lantern is lit, its beam writes Wren's signature and the date here
  if (lit) {
    const a = 0.55 + glow * 0.45;
    g.save();
    g.shadowColor = PAL.sun; g.shadowBlur = 10 + glow * 30;
    write(g, `W.H. · ${DATE_TEXT}`, ...P(3.0, 3.6), { size: S * 0.55, color: `rgba(255,209,102,${a})`, align: 'center' });
    g.restore();
    write(g, 'first drawn', ...P(3.0, 4.15), { size: S * 0.26, color: `rgba(255,209,102,${a * 0.8})`, align: 'center' });
  }
}

// ---------- The tracing sheets and the light table ----------
// Peg positions as on the gear wall (world.js PEGS): x in meters along the wall, all at one height
export const PEG_X = [0, 0.27, 0.57, 0.93];
export function drawOverlay(g, w, h, { s1 = false, s2 = false, bg = '#dbe9ff' } = {}) {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  const glowGrid = 'rgba(23,71,138,0.12)';
  g.strokeStyle = glowGrid; g.lineWidth = 1;
  g.beginPath();
  for (let x = 20; x < w; x += 20) { g.moveTo(x, 0); g.lineTo(x, h); }
  for (let y = 20; y < h; y += 20) { g.moveTo(0, y); g.lineTo(w, y); }
  g.stroke();
  const ink = '#17478a';
  const K = w / 1.6, X0 = w * 0.16, Y = h * 0.5; // P4 (the biggest) stays inside the sheet
  const r = (i) => PEG_RADII[i] * 0.006 * K;
  if (!s1 && !s2) { write(g, 'LIGHT TABLE · lay tracing sheets here', w / 2, h / 2, { size: h * 0.07, color: ink, align: 'center', base: 'middle' }); return; }
  if (s1) {
    PEG_X.forEach((px, i) => {
      const x = X0 + px * K;
      pen(g, ink, 3);
      circle(g, x, Y, r(i));
      g.fillStyle = ink; g.beginPath(); g.arc(x, Y, 5, 0, Math.PI * 2); g.fill();
      write(g, `P${i + 1}`, x, Y + r(i) + h * 0.09, { size: h * 0.07, font: MONO, weight: 600, color: ink, align: 'center' });
    });
    write(g, 'SHEET 1 · GEAR TRAIN', w * 0.04, h * 0.08, { size: h * 0.055, color: ink });
  }
  if (s2) {
    // the labels, jumbled across the top: arrows cross, so only with sheet 1 under them do they say which circle is which
    const slots = [2, 3, 0, 1]; // left to right: the labels for P3, P4, P1, P2
    slots.forEach((i, k) => {
      const x = X0 + PEG_X[i] * K;
      const tx = w * (0.13 + k * 0.245), ty = Y - h * (k % 2 ? 0.27 : 0.33);
      const a = Math.atan2(Y - ty, x - tx), ex = x - Math.cos(a) * 9, ey = Y - Math.sin(a) * 9; // each arrow ends at its circle's center
      pen(g, '#b23a48', 2);
      line(g, tx, ty + h * 0.08, ex, ey);
      line(g, ex, ey, ex - 12 * Math.cos(a - 0.4), ey - 12 * Math.sin(a - 0.4));
      line(g, ex, ey, ex - 12 * Math.cos(a + 0.4), ey - 12 * Math.sin(a + 0.4));
      write(g, `R${PEG_RADII[i]}`, tx, ty, { size: h * 0.075, font: MONO, weight: 600, color: '#b23a48', align: 'center' });
    });
    write(g, 'SHEET 2 · SIZES', w * 0.96, h * 0.08, { size: h * 0.055, color: '#b23a48', align: 'right' });
  }
  if (s1 && s2) write(g, 'P1 R15 · P2 R30 · P3 R20 · P4 R40', w / 2, h * 0.95, { size: h * 0.06, font: MONO, weight: 600, color: ink, align: 'center' });
}

// ---------- The title block (on the plan's corner) ----------
export function drawTitleBlock(g, w, h, { approved = false, typed = '' } = {}) {
  paper(g, w, h, { bg: PAL.dark, step: 20 });
  pen(g, PAL.ink, 3); rect(g, 4, 4, w - 8, h - 8);
  pen(g, PAL.ink, 1.5);
  const r1 = h * 0.3, r2 = h * 0.55, r3 = h * 0.78;
  line(g, 4, r1, w - 4, r1); line(g, 4, r2, w - 4, r2); line(g, 4, r3, w - 4, r3); line(g, w * 0.55, r1, w * 0.55, h - 4);
  const left = w * 0.47, right = w * 0.39; // room in each column of cells
  write(g, 'THE LANTERN HOUSE · GULL POINT', w * 0.04, r1 * 0.62, { size: h * 0.11, font: MONO, weight: 600, max: w * 0.92 });
  write(g, 'SHEET 03 OF 03', w * 0.04, r1 + (r2 - r1) * 0.68, { size: h * 0.1, font: MONO, max: left });
  write(g, 'DRAWN  W.H.', w * 0.58, r1 + (r2 - r1) * 0.68, { size: h * 0.1, font: MONO, max: right });
  write(g, 'SCALE  1:50', w * 0.04, r2 + (r3 - r2) * 0.7, { size: h * 0.1, font: MONO, max: left });
  const date = approved ? DATE_TEXT : typed ? typed : '__ · __ · __';
  write(g, `DATE  ${date}`, w * 0.58, r2 + (r3 - r2) * 0.7, { size: h * 0.1, font: MONO, color: approved ? PAL.sun : PAL.ink, max: right });
  const stamped = write(g, 'APPROVED', w * 0.04, r3 + (h - r3) * 0.68, { size: h * 0.1, font: MONO, weight: 600, max: left * 0.6 });
  g.font = `600 ${stamped}px ${MONO}`;
  const boxX = w * 0.04 + g.measureText('APPROVED').width + w * 0.03;
  pen(g, PAL.ink, 1.5); rect(g, boxX, r3 + (h - r3) * 0.2, (h - r3) * 0.6, (h - r3) * 0.6);
  if (approved) {
    g.save();
    g.translate(w * 0.72, h * 0.62); g.rotate(-0.18);
    pen(g, PAL.sun, 4); rect(g, -w * 0.24, -h * 0.13, w * 0.48, h * 0.26);
    write(g, 'APPROVED', 0, 0, { size: h * 0.17, font: MONO, weight: 600, color: PAL.sun, align: 'center', base: 'middle', max: w * 0.44 });
    g.restore();
    cross(g, boxX + (h - r3) * 0.3, r3 + (h - r3) * 0.5, (h - r3) * 0.22, PAL.sun, 3);
  }
}

// ---------- Tags, notes, bubbles, the clock ----------
export function drawTag(g, w, h, { title = '', blank = '', done = false, value = '' } = {}) {
  paper(g, w, h, { bg: PAL.dark, step: 16 });
  pen(g, done ? PAL.ink : PAL.sun, 3, done ? [] : [10, 7]); rect(g, 5, 5, w - 10, h - 10);
  g.setLineDash([]);
  write(g, title, w / 2, h * 0.38, { size: h * 0.22, font: MONO, weight: 600, align: 'center', base: 'middle' });
  write(g, done ? value : blank, w / 2, h * 0.72, { size: h * 0.24, font: done ? MONO : HAND, weight: done ? 600 : 400, align: 'center', base: 'middle', color: done ? PAL.sun : PAL.ink });
}
export function drawNote(g, w, h, { title = '', lines = [], size = 26, bg = PAL.dark } = {}) {
  paper(g, w, h, { bg, step: 20 });
  pen(g, PAL.ink, 2); rect(g, 4, 4, w - 8, h - 8);
  // Smaller lettering until every line fits on the sheet
  const tall = (s) => (title ? s * 2.9 : s * 1.4) + lines.reduce((sum, t) => sum + paragraphHeight(g, t, w - s * 1.4, { size: s }) + s * 0.25, 0) - s * 0.6;
  while (size > 8 && tall(size) > h - 12) size *= 0.95;
  let y = size * 1.4;
  if (title) { write(g, title, w / 2, y, { size: size * 1.05, align: 'center', color: PAL.sun }); y += size * 1.5; }
  for (const text of lines) y = paragraph(g, text, size * 0.7, y, w - size * 1.4, { size }) + size * 0.25;
}
export const NOTE_TEXT = {
  wren: STORY.note.slice(1),
  hall: STORY.hallNote.slice(1),
  rules: NOTES.rules.text.split('\n'),
};
export function drawTicket(g, w, h, done = []) {
  paper(g, w, h, { bg: '#e9f1ff', step: 20 });
  const ink = '#17478a';
  pen(g, ink, 2); rect(g, 4, 4, w - 8, h - 8);
  const [head, , ...rest] = STORY.ticket;
  const items = rest.slice(0, 7);
  write(g, head, w / 2, h * 0.08, { size: h * 0.04, font: MONO, weight: 600, color: ink, align: 'center' });
  // One size for every item: the largest that lets the longest one fit
  const itemX = w * 0.06 + h * 0.07;
  let itemSize = h * 0.042;
  g.font = `400 ${itemSize}px ${HAND}`;
  const longest = Math.max(...items.map((t) => g.measureText(t.replace('☐ ', '')).width));
  if (longest > w - itemX - EDGE) itemSize *= (w - itemX - EDGE) / longest;
  items.forEach((text, i) => {
    const y = h * (0.17 + i * 0.092);
    const label = text.replace('☐ ', '');
    pen(g, ink, 2); rect(g, w * 0.06, y - h * 0.035, h * 0.045, h * 0.045);
    if (done[i]) cross(g, w * 0.06 + h * 0.0225, y - h * 0.0125, h * 0.018, '#b23a48', 3);
    write(g, label, itemX, y, { size: itemSize, color: ink });
    if (done[i]) { pen(g, ink, 1.5); line(g, w * 0.06 + h * 0.07, y - h * 0.014, w * 0.06 + h * 0.07 + g.measureText(label).width, y - h * 0.014); }
  });
  // The tools note fills what's left under the list
  const tools = STORY.ticket[STORY.ticket.length - 1];
  let size = h * 0.032;
  while (size > 8 && h * 0.79 + paragraphHeight(g, tools, w * 0.88, { size }) > h * 0.975) size *= 0.95;
  paragraph(g, tools, w * 0.06, h * 0.79 + size, w * 0.88, { size, color: ink });
}
export function drawBubble(g, w, h, text = '') {
  g.clearRect(0, 0, w, h);
  pen(g, PAL.ink, w * 0.05);
  circle(g, w / 2, h / 2, w * 0.42, PAL.bp);
  write(g, text, w / 2, h * 0.53, { size: w * 0.48, font: MONO, weight: 600, align: 'center', base: 'middle' });
}
export function drawClock(g, w, h, text = '5:00 AM') {
  g.clearRect(0, 0, w, h);
  const [, hh, mm] = /^(\d+):(\d+)/.exec(text) ?? [0, 5, 0];
  const cx = w / 2, cy = h / 2, R = w * 0.44;
  pen(g, PAL.ink, 4); circle(g, cx, cy, R, PAL.bp);
  pen(g, PAL.ink, 2);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; line(g, cx + Math.sin(a) * R * 0.82, cy - Math.cos(a) * R * 0.82, cx + Math.sin(a) * R * 0.94, cy - Math.cos(a) * R * 0.94); }
  const mins = Number(mm), hours = (Number(hh) % 12) + mins / 60;
  const hand = (a, len, width) => { pen(g, PAL.ink, width); line(g, cx, cy, cx + Math.sin(a) * len, cy - Math.cos(a) * len); };
  hand((hours / 12) * Math.PI * 2, R * 0.5, 6);
  hand((mins / 60) * Math.PI * 2, R * 0.78, 3);
  write(g, text, cx, cy + R * 0.45, { size: R * 0.2, font: MONO, weight: 600, align: 'center', base: 'middle', color: PAL.sun });
}
// A label in hand lettering on clear paper
export function drawLabel(g, w, h, text = '', { size = h * 0.6, color = PAL.ink, font = HAND, weight = 400 } = {}) {
  g.clearRect(0, 0, w, h);
  write(g, text, w / 2, h / 2, { size, color, font, weight, align: 'center', base: 'middle' });
}
export const texture = (w, h, draw, ...args) => { const t = drawing(w, h, draw); t.userData.redraw(...args); return t; };
