// Paper Moon's drawings, all made in code on canvases: the bookworm's note, the printed pages, the
// flap creatures, the punch-out keys and the keyhole, the Village News, the volvelle clock, the
// fold diagram and the last page. Cream cardstock, peach, mint and butter yellow; Fraunces for
// print and Patrick Hand for handwriting. The close-up panels draw the same pictures bigger.
import { canvasTexture } from '../kit.js';
import { FLAPS, KEYS, HOUSES, FOLDS, SHAPES, STRIP_ORDER, STORY, STAMPS, timeText } from './data.js';

export const PAL = {
  paper: '#fff8ec', cream: '#f6e7cf', ink: '#4a3428', peach: '#e98b6d', coral: '#d9574a', mint: '#9ccfb4',
  butter: '#ffd166', sky: '#a9d3e8', night: '#2c3566', silver: '#dfe4ee', faint: 'rgba(74,52,40,0.35)', gold: '#c9973a',
};
export const HAND = '"Patrick Hand", cursive';
export const SERIF = '"Fraunces", serif';

const fontsReady = typeof document === 'undefined' ? Promise.resolve() : Promise.all([
  document.fonts?.load(`32px ${HAND}`), document.fonts?.load(`800 32px ${SERIF}`), document.fonts?.load(`400 32px ${SERIF}`),
]).catch(() => {});
// A canvas texture that draws itself again once the fonts are in (with its last arguments)
export function drawing(w, h, draw) {
  const tex = canvasTexture(w, h, draw);
  const redraw = tex.userData.redraw;
  tex.userData.redraw = (...args) => { tex.userData.args = args; redraw(...args); };
  fontsReady.then(() => tex.userData.redraw(...(tex.userData.args ?? [])));
  return tex;
}

// ---------- Paper, pen and lettering ----------
// Cardstock: a flat color with fine fibers and a soft deckle shadow at the edges
export function card(g, w, h, color = PAL.paper, { edge = true, seed = 1 } = {}) {
  g.fillStyle = color; g.fillRect(0, 0, w, h);
  let s = seed * 9301;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  g.strokeStyle = 'rgba(74,52,40,0.05)'; g.lineWidth = 1;
  for (let i = 0; i < (w * h) / 900; i++) {
    const x = rnd() * w, y = rnd() * h, a = rnd() * Math.PI;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7); g.stroke();
  }
  if (edge) {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, 'rgba(74,52,40,0.06)'); grd.addColorStop(0.08, 'rgba(74,52,40,0)');
    grd.addColorStop(0.92, 'rgba(74,52,40,0)'); grd.addColorStop(1, 'rgba(74,52,40,0.08)');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  }
}
// Text never runs off its canvas: it shrinks to fit `max` (or the room to the canvas edge)
export function write(g, str, x, y, { size = 24, font = HAND, color = PAL.ink, align = 'left', base = 'alphabetic', weight = 400, max } = {}) {
  g.font = `${weight} ${size}px ${font}`;
  const W = g.canvas?.width ?? Infinity;
  const t = g.getTransform?.();
  const room = max ?? (t && !t.isIdentity ? Infinity : align === 'center' ? 2 * Math.min(x, W - x) - 20 : align === 'right' ? x - 10 : W - x - 10);
  const wide = g.measureText(str).width;
  if (wide > room && room > 0) { size *= room / wide; g.font = `${weight} ${size}px ${font}`; }
  g.fillStyle = color; g.textAlign = align; g.textBaseline = base;
  g.fillText(str, x, y);
  return size;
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
// Paragraphs top-down inside a box, shrinking the lettering until they all fit
export function paragraphs(g, texts, x, y, w, h, { size = 26, font = HAND, color = PAL.ink, lead = 1.3, gap = 0.5, weight = 400, first } = {}) {
  const tall = (s) => texts.reduce((sum, t, i) => {
    const fs = i === 0 && first ? s * first.scale : s;
    g.font = `${i === 0 && first ? first.weight ?? 800 : weight} ${fs}px ${i === 0 && first ? first.font ?? SERIF : font}`;
    return sum + wrapLines(g, t, w).length * fs * lead + s * gap;
  }, 0);
  while (size > 8 && tall(size) > h) size *= 0.95;
  let yy = y + size;
  texts.forEach((t, i) => {
    const head = i === 0 && first;
    const fs = head ? size * first.scale : size;
    const f = head ? first.font ?? SERIF : font;
    const wt = head ? first.weight ?? 800 : weight;
    g.font = `${wt} ${fs}px ${f}`;
    for (const row of wrapLines(g, t, w)) { write(g, row, x, yy, { size: fs, font: f, weight: wt, color: head ? first.color ?? color : color, max: w }); yy += fs * lead; }
    yy += size * gap;
  });
  return yy;
}
function pen(g, color = PAL.ink, width = 3, dash = []) { g.strokeStyle = color; g.lineWidth = width; g.setLineDash(dash); g.lineCap = 'round'; g.lineJoin = 'round'; }
function line(g, x1, y1, x2, y2) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
function blob(g, x, y, rx, ry, fill) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill(); } }
const DASH = [14, 10];
const DASH_DOT = [16, 8, 3, 8];

// ---------- The three kinds of line printed in the book ----------
// Cut lines are solid and marked with little scissors; fold lines are never solid: dashes for
// a valley fold (toward you), dash-and-dot for a mountain fold (away from you).
export function scissors(g, x, y, s, { rot = 0, color = PAL.ink } = {}) {
  g.save();
  g.translate(x, y); g.rotate(rot);
  g.strokeStyle = color; g.fillStyle = color; g.lineWidth = Math.max(1.5, s * 0.09); g.lineCap = 'round'; g.setLineDash([]);
  for (const k of [-1, 1]) {
    g.beginPath(); g.ellipse(-s * 0.32, k * s * 0.2, s * 0.15, s * 0.11, 0, 0, Math.PI * 2); g.stroke(); // finger loops
    g.beginPath(); g.moveTo(-s * 0.18, k * s * 0.15); g.lineTo(s * 0.5, -k * s * 0.12); g.stroke(); // blades
  }
  g.beginPath(); g.arc(0, 0, s * 0.05, 0, Math.PI * 2); g.fill();
  g.restore();
}
export function lineSample(g, kind, x1, x2, y, width = 4, color = PAL.ink) {
  pen(g, color, width, kind === 'valley' ? DASH.map((d) => d * width / 4) : kind === 'mountain' ? DASH_DOT.map((d) => d * width / 4) : []);
  line(g, kind === 'cut' ? x1 + width * 6 : x1, y, x2, y);
  g.setLineDash([]);
  if (kind === 'cut') scissors(g, x1 + width * 2.2, y, width * 5, { color });
}
// The key to the lines, as a card of its own (and at the foot of the bookworm's note)
export function lineKey(g, x, y, w, h, { title = true } = {}) {
  const rows = [['cut', 'CUT', 'a solid line with scissors'], ['valley', 'VALLEY FOLD', 'dashes: fold it toward you'], ['mountain', 'MOUNTAIN FOLD', 'dash-dot: fold it away']];
  const top = title ? h * 0.24 : 0;
  if (title) write(g, 'The lines in this book', x + w / 2, y + h * 0.16, { size: h * 0.13, font: SERIF, weight: 800, align: 'center', color: PAL.peach });
  const rh = (h - top) / 3;
  rows.forEach(([kind, name, how], i) => {
    const cy = y + top + rh * (i + 0.5);
    lineSample(g, kind, x + w * 0.02, x + w * 0.3, cy, Math.max(3, rh * 0.09), kind === 'cut' ? PAL.ink : PAL.coral);
    write(g, name, x + w * 0.35, cy - rh * 0.06, { size: rh * 0.34, font: SERIF, weight: 800, color: PAL.ink, max: w * 0.63 });
    write(g, how, x + w * 0.35, cy + rh * 0.3, { size: rh * 0.3, color: PAL.ink, max: w * 0.63 });
  });
}
export function drawLineKey(g, w, h) { card(g, w, h, PAL.paper); lineKey(g, w * 0.06, h * 0.04, w * 0.88, h * 0.9); }

// ---------- Notes and pages ----------
export function drawNote(g, w, h, { title = '', lines = [], bg = PAL.paper, size = 30, titleColor = PAL.peach } = {}) {
  card(g, w, h, bg);
  paragraphs(g, title ? [title, ...lines] : lines, w * 0.08, h * 0.05, w * 0.84, h * 0.88, { size, first: title ? { scale: 1.35, color: titleColor } : null });
}
export function drawLetter(g, w, h) {
  card(g, w, h, PAL.paper);
  paragraphs(g, STORY.letter, w * 0.08, h * 0.04, w * 0.84, h * 0.66, { size: 30 });
  pen(g, PAL.faint, 2); line(g, w * 0.08, h * 0.71, w * 0.92, h * 0.71);
  lineKey(g, w * 0.08, h * 0.72, w * 0.84, h * 0.26);
}
export function drawPage(g, w, h, lines, { number } = {}) {
  card(g, w, h, PAL.paper);
  // a printed page: a serif heading, body in a book face, a page number at the foot
  const [head, ...body] = lines;
  paragraphs(g, [head, ...body], w * 0.08, h * 0.05, w * 0.84, h * 0.82, { size: 30, font: SERIF, first: { scale: 1.4, color: PAL.peach } });
  if (number) write(g, `· ${number} ·`, w / 2, h * 0.95, { size: h * 0.035, font: SERIF, align: 'center', color: PAL.faint });
}
export function drawNews(g, w, h) {
  card(g, w, h, '#fdf1dc');
  const [head, ...items] = STORY.news;
  paragraphs(g, [head, ...items.map((t) => `• ${t}`)], w * 0.07, h * 0.04, w * 0.86, h * 0.9, { size: 30, first: { scale: 1.3, font: SERIF, color: PAL.coral } });
}
export function drawReply(g, w, h) {
  card(g, w, h, '#f3ead9');
  const lines = STORY.reply.slice(0, -1);
  const end = paragraphs(g, lines, w * 0.08, h * 0.05, w * 0.84, h * 0.75, { size: 30 });
  stamp(g, w * 0.82, Math.min(h * 0.88, end + h * 0.06), h * 0.07, STAMPS[2]);
}
// A gold stamp: a letter and its page number in a scalloped seal
export function stamp(g, x, y, r, s) {
  g.save();
  g.beginPath();
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2, rr = r * (i % 2 ? 0.88 : 1);
    if (i) g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath(); g.fillStyle = PAL.gold; g.fill();
  blob(g, x, y, r * 0.72, r * 0.72, '#e3b65a');
  write(g, s.letter, x, y + r * 0.08, { size: r * 0.95, font: SERIF, weight: 800, color: '#fff8ec', align: 'center', base: 'middle' });
  write(g, `p.${s.page}`, x, y + r * 1.45, { size: r * 0.5, font: SERIF, color: PAL.ink, align: 'center', base: 'middle' });
  g.restore();
}
export function drawStamp(g, w, h, s) { g.clearRect(0, 0, w, h); stamp(g, w / 2, h * 0.38, Math.min(w, h) * 0.3, s); }
export function drawLabel(g, w, h, text = '', { color = PAL.ink, bg = null, font = HAND, size = h * 0.6 } = {}) {
  g.clearRect(0, 0, w, h);
  if (bg) { card(g, w, h, bg, { edge: false }); }
  write(g, text, w / 2, h / 2 + size * 0.05, { size, color, font, align: 'center', base: 'middle' });
}
export function drawLastPage(g, w, h, { word = '', lit = false, closed = false } = {}) {
  card(g, w, h, PAL.paper);
  write(g, 'The End', w / 2, h * 0.16, { size: h * 0.1, font: SERIF, weight: 800, color: PAL.peach, align: 'center' });
  paragraphs(g, [STORY.last], w * 0.1, h * 0.26, w * 0.8, h * 0.32, { size: h * 0.075, font: SERIF });
  const n = 4, bw = w * 0.13, gap = w * 0.04, x0 = w / 2 - (n * bw + (n - 1) * gap) / 2, y = h * 0.78;
  for (let i = 0; i < n; i++) {
    pen(g, lit ? PAL.gold : PAL.faint, 4); line(g, x0 + i * (bw + gap), y, x0 + i * (bw + gap) + bw, y);
    if (word[i]) write(g, word[i], x0 + i * (bw + gap) + bw / 2, y - h * 0.02, { size: h * 0.12, font: SERIF, weight: 800, align: 'center', color: closed ? PAL.peach : PAL.ink });
  }
  write(g, '.', x0 + n * (bw + gap) - gap * 0.6, y - h * 0.02, { size: h * 0.12, font: SERIF });
  if (lit && !closed) write(g, 'The line is glowing: write the last word', w / 2, h * 0.92, { size: h * 0.045, color: PAL.gold, align: 'center' });
}

// ---------- The flap creatures ----------
// Each one is cut paper in layers (every layer throws a soft shadow on the one below), drawn
// side on and facing right, its feet at (x, y), about s across. Returns where its front paw is,
// for the number placard it holds up.
function layer(g, s, draw) {
  g.save();
  g.shadowColor = 'rgba(74,52,40,0.32)'; g.shadowBlur = s * 0.025; g.shadowOffsetX = s * 0.006; g.shadowOffsetY = s * 0.012;
  draw();
  g.restore();
}
function path(g, pts, fill) { g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } }
function oval(g, x, y, rx, ry, fill, rot = 0) { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); }
// a friendly eye: dark with a shine
function eyeDot(g, x, y, r) { oval(g, x, y, r, r * 1.1, '#2b1f22'); oval(g, x + r * 0.35, y - r * 0.4, r * 0.35, r * 0.35, '#ffffff'); }
function cheek(g, x, y, r) { oval(g, x, y, r, r * 0.7, 'rgba(233,120,110,0.45)'); }
export function creature(g, kind, x, y, s) {
  const P = (px, py) => [x + px * s, y - py * s]; // creature units: right and up
  const L = (fn) => layer(g, s, fn);
  switch (kind) {
    case 'hedgehog': {
      // spines: three rows of pointed paper, darker behind
      for (const [col, k] of [['#6b4630', 1.06], ['#8a5a3c', 0.98], ['#a5704a', 0.9]]) L(() => {
        g.beginPath();
        const n = 15;
        for (let i = 0; i <= n; i++) {
          const a = Math.PI * (1.02 - (i / n) * 0.98), r = (i % 2 ? 0.44 : 0.33) * k;
          const [px, py] = P(-0.05 + Math.cos(a) * r, 0.04 + Math.sin(a) * r * 0.95);
          if (i) g.lineTo(px, py); else g.moveTo(px, py);
        }
        g.lineTo(...P(0.3, 0.04)); g.closePath(); g.fillStyle = col; g.fill();
      });
      // the face: a cream cone with a button nose
      L(() => path(g, [P(0.12, 0.3), P(0.48, 0.12), P(0.44, 0.06), P(0.12, 0.02)], '#f0d2ae'));
      oval(g, ...P(0.48, 0.1), s * 0.035, s * 0.03, '#2b1f22');
      eyeDot(g, ...P(0.3, 0.19), s * 0.03); cheek(g, ...P(0.3, 0.1), s * 0.035);
      L(() => oval(g, ...P(0.18, 0.28), s * 0.045, s * 0.055, '#e0b58c'));
      for (const fx of [-0.18, 0.12]) L(() => oval(g, ...P(fx, 0.02), s * 0.06, s * 0.03, '#6b4630'));
      return P(0.36, 0.2);
    }
    case 'frog': {
      for (const sx of [-1, 1]) L(() => oval(g, ...P(sx * 0.26, 0.08), s * 0.15, s * 0.09, '#4f9468')); // back legs
      L(() => oval(g, ...P(0, 0.2), s * 0.3, s * 0.21, '#64b07f'));
      L(() => oval(g, ...P(0, 0.15), s * 0.18, s * 0.13, '#d7efc0'));
      for (const sx of [-1, 1]) { L(() => oval(g, ...P(sx * 0.15, 0.4), s * 0.1, s * 0.1, '#64b07f')); oval(g, ...P(sx * 0.15, 0.41), s * 0.065, s * 0.065, '#ffffff'); eyeDot(g, ...P(sx * 0.15 + 0.01, 0.4), s * 0.035); }
      g.strokeStyle = '#2f5c40'; g.lineWidth = s * 0.018; g.lineCap = 'round';
      g.beginPath(); g.arc(...P(0, 0.3), s * 0.11, 0.25, Math.PI - 0.25); g.stroke();
      cheek(g, ...P(-0.19, 0.24), s * 0.04); cheek(g, ...P(0.19, 0.24), s * 0.04);
      L(() => oval(g, ...P(-0.14, 0.02), s * 0.08, s * 0.03, '#4f9468'));
      return P(0.24, 0.16);
    }
    case 'snail': {
      L(() => { g.beginPath(); g.moveTo(...P(-0.42, 0.02)); g.quadraticCurveTo(...P(-0.1, -0.02), ...P(0.3, 0.02)); g.quadraticCurveTo(...P(0.38, 0.06), ...P(0.36, 0.22)); g.quadraticCurveTo(...P(0.3, 0.3), ...P(0.24, 0.2)); g.quadraticCurveTo(...P(0.2, 0.1), ...P(-0.42, 0.09)); g.closePath(); g.fillStyle = '#e8cfa6'; g.fill(); });
      // the shell: rings of paper, each a little smaller
      [['#c8604a', 0.25], ['#e98b6d', 0.19], ['#f2a98c', 0.13], ['#f7c9a8', 0.07]].forEach(([col, r], k) => L(() => oval(g, ...P(-0.08 + k * 0.025, 0.28 - k * 0.012), s * r, s * r, col)));
      g.strokeStyle = '#a5482f'; g.lineWidth = s * 0.012; g.beginPath();
      for (let a = 0; a < Math.PI * 4.2; a += 0.15) { const r = 0.22 * (1 - a / (Math.PI * 4.6)); const [px, py] = P(-0.04 + Math.cos(a) * r, 0.27 + Math.sin(a) * r); if (a) g.lineTo(px, py); else g.moveTo(px, py); }
      g.stroke();
      g.strokeStyle = '#b8966a'; g.lineWidth = s * 0.022;
      for (const [tx, ty] of [[0.36, 0.44], [0.46, 0.4]]) { g.beginPath(); g.moveTo(...P(0.32, 0.22)); g.lineTo(...P(tx, ty)); g.stroke(); oval(g, ...P(tx, ty), s * 0.03, s * 0.03, '#e8cfa6'); eyeDot(g, ...P(tx + 0.005, ty), s * 0.017); }
      cheek(g, ...P(0.33, 0.14), s * 0.03);
      return P(0.34, 0.12);
    }
    case 'mouse': {
      g.strokeStyle = '#b79f96'; g.lineWidth = s * 0.02; g.lineCap = 'round';
      g.beginPath(); g.moveTo(...P(-0.3, 0.08)); g.bezierCurveTo(...P(-0.55, 0.0), ...P(-0.55, 0.3), ...P(-0.38, 0.32)); g.stroke();
      L(() => { g.beginPath(); g.moveTo(...P(-0.32, 0.02)); g.bezierCurveTo(...P(-0.36, 0.34), ...P(0.12, 0.4), ...P(0.36, 0.16)); g.lineTo(...P(0.42, 0.12)); g.bezierCurveTo(...P(0.3, 0.02), ...P(0.1, 0.0), ...P(-0.32, 0.02)); g.fillStyle = '#c7bdb3'; g.fill(); });
      L(() => oval(g, ...P(0.12, 0.36), s * 0.11, s * 0.12, '#c7bdb3'));
      oval(g, ...P(0.12, 0.36), s * 0.07, s * 0.08, '#f1b8b0');
      oval(g, ...P(0.42, 0.13), s * 0.03, s * 0.03, '#e98b8b');
      eyeDot(g, ...P(0.25, 0.2), s * 0.028); cheek(g, ...P(0.26, 0.11), s * 0.03);
      g.strokeStyle = 'rgba(74,52,40,0.55)'; g.lineWidth = s * 0.006;
      for (const d of [-0.04, 0, 0.04]) { g.beginPath(); g.moveTo(...P(0.4, 0.12)); g.lineTo(...P(0.52, 0.12 + d * 1.5)); g.stroke(); }
      return P(0.3, 0.08);
    }
    case 'beetle': {
      g.strokeStyle = '#24353f'; g.lineWidth = s * 0.02; g.lineCap = 'round';
      for (const lx of [-0.16, 0, 0.16]) { g.beginPath(); g.moveTo(...P(lx, 0.1)); g.lineTo(...P(lx - 0.06, 0.0)); g.stroke(); }
      for (const ax of [0.4, 0.46]) { g.beginPath(); g.moveTo(...P(0.3, 0.2)); g.quadraticCurveTo(...P(ax, 0.36), ...P(ax + 0.04, 0.38)); g.stroke(); }
      L(() => oval(g, ...P(0.28, 0.16), s * 0.09, s * 0.08, '#2f4a5c'));
      L(() => { g.beginPath(); g.moveTo(...P(-0.32, 0.08)); g.bezierCurveTo(...P(-0.3, 0.42), ...P(0.2, 0.42), ...P(0.24, 0.1)); g.closePath(); g.fillStyle = '#3f7fa0'; g.fill(); });
      oval(g, ...P(-0.08, 0.28), s * 0.1, s * 0.04, 'rgba(255,255,255,0.35)', -0.25);
      g.strokeStyle = '#2f5f78'; g.lineWidth = s * 0.012; g.beginPath(); g.moveTo(...P(-0.04, 0.33)); g.lineTo(...P(-0.04, 0.1)); g.stroke();
      eyeDot(g, ...P(0.32, 0.18), s * 0.022);
      return P(0.32, 0.08);
    }
    case 'robin': {
      L(() => path(g, [P(-0.2, 0.2), P(-0.44, 0.3), P(-0.4, 0.16)], '#7a5a42')); // tail
      L(() => { g.beginPath(); g.moveTo(...P(-0.22, 0.2)); g.bezierCurveTo(...P(-0.2, 0.5), ...P(0.22, 0.6), ...P(0.26, 0.36)); g.bezierCurveTo(...P(0.3, 0.16), ...P(0.1, 0.06), ...P(-0.22, 0.2)); g.fillStyle = '#8a6a4f'; g.fill(); });
      L(() => { g.beginPath(); g.moveTo(...P(0.02, 0.4)); g.bezierCurveTo(...P(0.22, 0.46), ...P(0.3, 0.24), ...P(0.1, 0.12)); g.bezierCurveTo(...P(0.04, 0.2), ...P(0.0, 0.3), ...P(0.02, 0.4)); g.fillStyle = '#e0573f'; g.fill(); });
      L(() => oval(g, ...P(-0.06, 0.3), s * 0.13, s * 0.07, '#6e523c', -0.3));
      path(g, [P(0.25, 0.42), P(0.34, 0.4), P(0.25, 0.37)], '#f2b340');
      eyeDot(g, ...P(0.17, 0.43), s * 0.022);
      g.strokeStyle = '#6e523c'; g.lineWidth = s * 0.012;
      for (const lx of [0.0, 0.08]) { g.beginPath(); g.moveTo(...P(lx, 0.14)); g.lineTo(...P(lx, 0.0)); g.stroke(); }
      return P(0.22, 0.22);
    }
  }
  return P(0.3, 0.2);
}
// The card behind each creature: the inside of the thing the flap was cut from
const FLAP_SCENES = {
  bush: { back: '#5e9c6f', ground: '#86bf86', dots: '#a7d39a' },
  rock: { back: '#a99f93', ground: '#cfc6b8', dots: '#bdb3a6' },
  log: { back: '#8a5c3e', ground: '#c99a6b', dots: '#b5835a' },
  lily: { back: '#7fb8d2', ground: '#9ccbe0', dots: '#c4e3ef' },
  hay: { back: '#d9a84a', ground: '#f0cf7c', dots: '#f7df9c' },
  cloud: { back: '#a9d3e8', ground: '#fff8ec', dots: '#e3f1f8' },
};
// The number placard: a cream card on a stick, held up in the creature's paw
function placard(g, x, y, w, h, n, tilt = -0.06) {
  g.save();
  g.translate(x, y); g.rotate(tilt);
  layer(g, h * 2, () => { g.fillStyle = '#c9a477'; g.fillRect(-w * 0.04, 0, w * 0.08, h * 1.15); });
  layer(g, h * 2, () => {
    g.beginPath();
    const r = w * 0.08, x0 = -w / 2, y0 = -h;
    g.moveTo(x0 + r, y0); g.arcTo(x0 + w, y0, x0 + w, y0 + h, r); g.arcTo(x0 + w, y0 + h, x0, y0 + h, r); g.arcTo(x0, y0 + h, x0, y0, r); g.arcTo(x0, y0, x0 + w, y0, r); g.closePath();
    g.fillStyle = '#fffaf0'; g.fill();
  });
  g.strokeStyle = PAL.peach; g.lineWidth = w * 0.02;
  g.strokeRect(-w * 0.4, -h * 0.9, w * 0.8, h * 0.8);
  write(g, String(n), 0, -h * 0.47, { size: h * 0.78, font: SERIF, weight: 800, align: 'center', base: 'middle', color: PAL.coral, max: w * 0.8 });
  g.restore();
}
// What's under a flap: a little cut-paper scene, the creature holding up its number
export function drawFlapInside(g, w, h, flapId) {
  const f = FLAPS.find((x) => x.id === flapId);
  const sc = FLAP_SCENES[flapId] ?? FLAP_SCENES.bush;
  card(g, w, h, sc.back, { edge: false });
  // a soft hollow of light behind the creature
  const glow = g.createRadialGradient(w * 0.4, h * 0.55, 0, w * 0.4, h * 0.55, w * 0.55);
  glow.addColorStop(0, 'rgba(255,248,236,0.55)'); glow.addColorStop(1, 'rgba(255,248,236,0)');
  g.fillStyle = glow; g.fillRect(0, 0, w, h);
  // speckles, then a scalloped ground cut from a second sheet
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 26; i++) oval(g, rnd() * w, rnd() * h * 0.7, w * 0.012, w * 0.012, sc.dots);
  layer(g, Math.min(w, h), () => {
    g.beginPath(); g.moveTo(0, h);
    const bumps = 5;
    g.lineTo(0, h * 0.8);
    for (let i = 0; i < bumps; i++) { const x0 = (i / bumps) * w, x1 = ((i + 1) / bumps) * w; g.quadraticCurveTo((x0 + x1) / 2, h * (i % 2 ? 0.72 : 0.76), x1, h * 0.8); }
    g.lineTo(w, h); g.closePath(); g.fillStyle = sc.ground; g.fill();
  });
  if (!f) return;
  const s = Math.min(w * 0.58, h * 1.0);
  const paw = creature(g, f.creature, w * 0.33, h * 0.86, s);
  placard(g, w * 0.79, Math.min(paw[1], h * 0.6), w * 0.24, h * 0.36, f.number);
  // a thin cream frame, like the edge of a pop-up page
  g.strokeStyle = 'rgba(255,248,236,0.85)'; g.lineWidth = Math.max(2, w * 0.008);
  g.strokeRect(w * 0.03, h * 0.04, w * 0.94, h * 0.92);
}

// ---------- Keys and the keyhole ----------
// A key lying left to right: a round bow on the left, teeth hanging under the shaft
export function keyPath(g, x, y, len, teeth, { mirror = false } = {}) {
  const s = len / 10;
  g.save();
  g.translate(x, y);
  if (mirror) g.scale(-1, 1);
  g.beginPath();
  g.arc(-len / 2 + s * 1.5, 0, s * 1.5, 0, Math.PI * 2);
  g.moveTo(-len / 2 + s * 3, -s * 0.45);
  g.lineTo(len / 2, -s * 0.45);
  g.lineTo(len / 2, s * 0.45);
  const tw = s * 1.2;
  teeth.forEach((t, i) => {
    const tx = -len / 2 + s * 4.2 + i * s * 1.9;
    g.lineTo(tx + tw, s * 0.45); g.lineTo(tx + tw, s * 0.45 + t * s * 0.6); g.lineTo(tx, s * 0.45 + t * s * 0.6); g.lineTo(tx, s * 0.45);
  });
  g.lineTo(-len / 2 + s * 3, s * 0.45);
  g.closePath();
  g.restore();
}
// The punch-out card: four keys in dashed outlines (cut ones leave a hole)
export function drawCard(g, w, h, { cut = null } = {}) {
  // cut: the keys already cut out (a list, or one key)
  const isCut = (n) => (Array.isArray(cut) ? cut.includes(n) : cut === n);
  card(g, w, h, '#fdebd3');
  write(g, STORY.card, w / 2, h * 0.1, { size: h * 0.06, font: SERIF, weight: 800, align: 'center', color: PAL.coral });
  KEYS.forEach((k, i) => {
    const y = h * (0.22 + i * 0.18);
    write(g, String(k.n), w * 0.08, y + h * 0.03, { size: h * 0.08, font: SERIF, weight: 800, align: 'center', color: PAL.peach });
    keyPath(g, w * 0.55, y, w * 0.7, k.teeth);
    if (isCut(k.n)) { g.fillStyle = 'rgba(74,52,40,0.25)'; g.fill(); } else { g.fillStyle = '#fff8ec'; g.fill(); }
    pen(g, PAL.ink, 3); g.stroke();
    if (!isCut(k.n)) scissors(g, w * 0.94, y - h * 0.035, h * 0.05, { rot: Math.PI });
  });
  lineSample(g, 'cut', w * 0.1, w * 0.3, h * 0.955, 3);
  write(g, 'cut along the solid lines', w * 0.34, h * 0.97, { size: h * 0.042, color: PAL.ink });
}
// The padlock's keyhole as seen from the meadow: through the paper, back to front
export function drawKeyhole(g, w, h, { open = false } = {}) {
  card(g, w, h, '#f1dcc0');
  const fits = KEYS.find((k) => k.n === 2).teeth;
  if (open) {
    write(g, 'open', w / 2, h / 2, { size: h * 0.2, font: SERIF, weight: 800, align: 'center', base: 'middle', color: PAL.mint });
    return;
  }
  keyPath(g, w / 2, h * 0.45, w * 0.7, fits, { mirror: true });
  g.fillStyle = 'rgba(74,52,40,0.32)'; g.fill();
  write(g, '(seen through the paper)', w / 2, h * 0.9, { size: h * 0.07, align: 'center', color: PAL.faint });
}
// A single cut key (for the item)
export function drawKey(g, w, h, n) {
  g.clearRect(0, 0, w, h);
  const k = KEYS.find((x) => x.n === n) ?? KEYS[0];
  keyPath(g, w / 2, h * 0.4, w * 0.9, k.teeth);
  g.fillStyle = '#fff8ec'; g.fill(); pen(g, PAL.ink, 3); g.stroke();
}

// ---------- The volvelle clock ----------
export function drawClock(g, w, h, { hour = 12, minute = 0, stars = 0 } = {}) {
  g.clearRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.46;
  blob(g, cx, cy, R, R, PAL.paper); pen(g, PAL.ink, R * 0.03); g.stroke();
  blob(g, cx, cy, R * 0.74, R * 0.74, '#fdebd3'); pen(g, PAL.peach, R * 0.02); g.stroke();
  for (let i = 1; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    write(g, String(i), cx + Math.sin(a) * R * 0.86, cy - Math.cos(a) * R * 0.86, { size: R * 0.15, font: SERIF, weight: 800, align: 'center', base: 'middle' });
  }
  for (let i = 0; i < 60; i += 5) { const a = (i / 60) * Math.PI * 2; pen(g, PAL.faint, R * 0.015); line(g, cx + Math.sin(a) * R * 0.66, cy - Math.cos(a) * R * 0.66, cx + Math.sin(a) * R * 0.72, cy - Math.cos(a) * R * 0.72); }
  const hand = (a, len, width, color) => { pen(g, color, width); line(g, cx, cy, cx + Math.sin(a) * len, cy - Math.cos(a) * len); };
  hand(((hour % 12) + minute / 60) / 12 * Math.PI * 2, R * 0.45, R * 0.07, PAL.ink);
  hand((minute / 60) * Math.PI * 2, R * 0.66, R * 0.04, PAL.coral);
  blob(g, cx, cy, R * 0.06, R * 0.06, PAL.gold);
  void stars;
}

// ---------- The fold diagram ----------
// The paper at each stage of the fold, centered on (x, y), about s across
export function shape(g, kind, x, y, s, fill = PAL.silver) {
  g.beginPath();
  const P = (px, py) => [x + px * s, y + py * s];
  const poly = (pts) => { pts.forEach(([px, py], i) => (i ? g.lineTo(...P(px, py)) : g.moveTo(...P(px, py)))); g.closePath(); };
  switch (kind) {
    case 'square': poly([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]); break;
    case 'triangle': poly([[-0.5, 0.35], [0.5, 0.35], [0, -0.45]]); break;
    case 'kite': poly([[0, -0.5], [0.32, 0], [0, 0.5], [-0.32, 0]]); break;
    case 'boat': poly([[-0.5, -0.1], [0.5, -0.1], [0.28, 0.3], [-0.28, 0.3]]); break;
    case 'crescent':
      g.arc(x, y, s * 0.45, Math.PI * 0.35, Math.PI * 1.65, false);
      g.arc(x + s * 0.2, y, s * 0.36, Math.PI * 1.55, Math.PI * 0.45, true);
      g.closePath();
      break;
  }
  g.fillStyle = fill; g.fill(); pen(g, PAL.ink, Math.max(2, s * 0.02)); g.stroke();
}
// Where a fold line crosses each shape (x1, y1, x2, y2 in shape units)
const FOLD_MARKS = {
  square: [-0.5, 0.5, 0.5, -0.5],
  triangle: [0, -0.45, 0, 0.35],
  kite: [-0.32, 0, 0.32, 0],
  boat: [-0.5, 0.1, 0.5, 0.1],
};
// One strip: before → fold line → after
export function drawStrip(g, w, h, i) {
  const f = FOLDS[i];
  const before = SHAPES[i], after = SHAPES[i + 1];
  card(g, w, h, '#fbf3e6');
  const s = h * 0.62, y = h * 0.5;
  shape(g, before, w * 0.2, y, s);
  const [x1, y1, x2, y2] = FOLD_MARKS[before];
  pen(g, PAL.coral, 4, f.type === 'valley' ? DASH : DASH_DOT);
  line(g, w * 0.2 + x1 * s * 1.15, y + y1 * s * 1.15, w * 0.2 + x2 * s * 1.15, y + y2 * s * 1.15);
  g.setLineDash([]);
  // the fold's letter by the line's end, kept inside the strip
  write(g, f.line, w * 0.2 + x2 * s * 1.2 + 6, Math.max(h * 0.22, y + y2 * s * 1.2 - 6), { size: h * 0.2, font: SERIF, weight: 800, color: PAL.coral });
  // the arrow
  pen(g, PAL.ink, 4); line(g, w * 0.42, y, w * 0.58, y); line(g, w * 0.58, y, w * 0.54, y - h * 0.07); line(g, w * 0.58, y, w * 0.54, y + h * 0.07);
  shape(g, after, w * 0.8, y, s);
}
// The whole diagram as found: the four strips, shuffled
export function drawDiagram(g, w, h) {
  card(g, w, h, PAL.paper);
  write(g, 'How to fold a moon · P. Hoot', w / 2, h * 0.07, { size: h * 0.05, font: SERIF, weight: 800, align: 'center', color: PAL.peach });
  const sh = h * 0.18; // (the four strips end at 0.9 h, leaving the key below them clear)
  STRIP_ORDER.forEach((idx, k) => {
    const y = h * 0.12 + k * (sh + h * 0.02);
    g.save(); g.translate(w * 0.06, y); g.rotate((k % 2 ? 1 : -1) * 0.012);
    const c = document.createElement('canvas'); c.width = Math.round(w * 0.88); c.height = Math.round(sh);
    drawStrip(c.getContext('2d'), c.width, c.height, idx);
    g.drawImage(c, 0, 0);
    pen(g, PAL.faint, 2); g.strokeRect(0, 0, c.width, c.height);
    g.restore();
  });
  // the two fold lines, drawn (fold lines are never cut)
  lineSample(g, 'valley', w * 0.05, w * 0.17, h * 0.935, 3, PAL.coral);
  write(g, 'valley: fold toward you', w * 0.19, h * 0.945, { size: h * 0.028, color: PAL.ink, max: w * 0.3 });
  lineSample(g, 'mountain', w * 0.52, w * 0.64, h * 0.935, 3, PAL.coral);
  write(g, 'mountain: fold away', w * 0.66, h * 0.945, { size: h * 0.028, color: PAL.ink, max: w * 0.3 });
}
// The moon paper on the folding table: a silver square with its six lines
export function drawMoonPaper(g, w, h) {
  g.clearRect(0, 0, w, h);
  card(g, w, h, PAL.silver, { edge: false });
  const L = { A: [0, 0, w, h], B: [w, 0, 0, h], C: [0, h / 2, w, h / 2], D: [w / 2, 0, w / 2, h], E: [0, h / 4, w, h / 4], F: [0, h * 0.75, w, h * 0.75] };
  for (const [k, [a, b, c, d]] of Object.entries(L)) {
    pen(g, 'rgba(74,52,40,0.3)', 2, [1, 7]); line(g, a, b, c, d); // faint creases
  }
  // each line's letter beside it, clear of the others: the diagonals near the top corners
  const AT = { A: [0.22, 0.17], B: [0.72, 0.17], C: [0.03, 0.47], D: [0.53, 0.08], E: [0.03, 0.22], F: [0.03, 0.72] };
  for (const [k, [ax, ay]] of Object.entries(AT)) {
    write(g, k, w * ax, h * ay, { size: h * 0.08, font: SERIF, weight: 800, color: 'rgba(74,52,40,0.6)' });
  }
  g.setLineDash([]);
}

// ---------- Scenery ----------
// The night sky: dark paper with cut stars and the moon's dotted outline (or the moon)
export function drawSky(g, w, h, { moon = false } = {}) {
  const grd = g.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, '#1f2550'); grd.addColorStop(1, moon ? '#4c5a9a' : '#353f78');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
  let s = 7;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 70; i++) {
    const x = rnd() * w, y = rnd() * h * 0.8, r = 2 + rnd() * 4;
    g.fillStyle = moon ? '#fff6d8' : 'rgba(255,246,216,0.6)';
    star(g, x, y, r);
  }
  const mx = w * 0.5, my = h * 0.3, R = h * 0.16;
  if (moon) {
    g.save(); g.shadowColor = '#fff6d8'; g.shadowBlur = R * 0.6;
    shape(g, 'crescent', mx, my, R * 2.2, '#f4f1e6');
    g.restore();
  } else {
    pen(g, 'rgba(255,246,216,0.8)', 5, [4, 12]);
    g.beginPath(); g.arc(mx, my, R, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
  }
}
export function star(g, x, y, r) {
  g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i / 10) * Math.PI * 2, rr = i % 2 ? r * 0.45 : r; if (i) g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  g.closePath(); g.fill();
}
// Scalloped bunting along the top of a wall
export function drawBunting(g, w, h, color = PAL.mint) {
  g.clearRect(0, 0, w, h);
  g.fillStyle = color;
  g.fillRect(0, 0, w, h * 0.35);
  const r = h * 0.32;
  for (let x = r; x < w + r; x += r * 2) { g.beginPath(); g.arc(x, h * 0.35, r, 0, Math.PI); g.fill(); }
}
export function drawHouseFront(g, w, h, house, { lit = false } = {}) {
  void house; void lit;
  card(g, w, h, PAL.paper);
}
export { HOUSES, timeText };
