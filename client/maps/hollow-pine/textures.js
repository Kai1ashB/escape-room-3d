// Hollow Pine's surfaces and papers, all made in code on canvases: weathered logs and floor
// planks, soot, frost; and the station's papers: Agnes's code, the timetable, the trail map, the
// chalkboard, the shoeing board, the stud book, the ledger, the telegraph tape, notes and
// tags. Old parchment, iron-gall ink and chalk; Cinzel for print, Alegreya for handwriting.
import { canvasTexture } from '../kit.js';
import { HORSES, CODE, encode, TIMETABLE, CHALKBOARD, SIGNALS, STORY } from './data.js';

export const PAL = {
  parch: '#e9dcbc', parchDark: '#d8c69c', ink: '#2e2418', faint: 'rgba(46,36,24,0.45)', oxblood: '#7a2e22', pine: '#2f4a35',
  brass: '#b08a3e', iron: '#4a4744', slate: '#2b2f2e', chalk: '#ecebe4', log: '#6b5a4a', logDark: '#3f342b', snow: '#e8eef5',
};
export const SERIF = '"Cinzel", serif';
export const HAND = '"Alegreya", serif';

const fontsReady = typeof document === 'undefined' ? Promise.resolve() : Promise.all([
  document.fonts?.load(`700 32px ${SERIF}`), document.fonts?.load(`400 32px ${HAND}`), document.fonts?.load(`italic 400 32px ${HAND}`),
]).catch(() => {});
// A canvas texture that draws itself again once the fonts are in (with its last arguments)
export function drawing(w, h, draw) {
  const tex = canvasTexture(w, h, draw);
  const redraw = tex.userData.redraw;
  tex.userData.redraw = (...args) => { tex.userData.args = args; redraw(...args); };
  fontsReady.then(() => tex.userData.redraw(...(tex.userData.args ?? [])));
  return tex;
}
const seeded = (seed) => { let s = seed * 7919 + 13; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); };

// ---------- Wood, iron and weather ----------
// Weathered logs, stacked: each a band with a rounded shading, checks (cracks along the grain),
// knots, and gray bleaching. Tiles vertically (one texture repeat = `logs` logs).
export function drawLogs(g, w, h, { logs = 4, seed = 1, tone = PAL.log } = {}) {
  const r = seeded(seed);
  const bh = h / logs;
  for (let i = 0; i < logs; i++) {
    const y0 = i * bh;
    const grd = g.createLinearGradient(0, y0, 0, y0 + bh);
    grd.addColorStop(0, '#2a221c'); grd.addColorStop(0.08, shade(tone, -0.15 + r() * 0.1)); grd.addColorStop(0.45, shade(tone, 0.12 + r() * 0.08));
    grd.addColorStop(0.85, shade(tone, -0.2)); grd.addColorStop(1, '#1c1713');
    g.fillStyle = grd; g.fillRect(0, y0, w, bh);
    // grain
    for (let k = 0; k < 40; k++) {
      const y = y0 + bh * (0.12 + r() * 0.76);
      g.strokeStyle = `rgba(${r() < 0.5 ? '30,22,16' : '160,150,135'},${0.08 + r() * 0.1})`; g.lineWidth = 1 + r() * 1.5;
      g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= w; x += w / 8) g.lineTo(x, y + (r() - 0.5) * 3);
      g.stroke();
    }
    // checks: long dark cracks
    for (let k = 0; k < 2; k++) {
      const y = y0 + bh * (0.3 + r() * 0.4), x = r() * w, len = w * (0.15 + r() * 0.3);
      g.strokeStyle = 'rgba(15,10,8,0.7)'; g.lineWidth = 1.5 + r() * 2;
      g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + len * 0.3, y + 2, x + len * 0.7, y - 2, x + len, y + 1); g.stroke();
    }
    // knots
    if (r() < 0.7) {
      const x = r() * w, y = y0 + bh * (0.35 + r() * 0.3), s = bh * (0.07 + r() * 0.06);
      g.fillStyle = 'rgba(30,20,14,0.75)'; g.beginPath(); g.ellipse(x, y, s * 1.6, s, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(30,20,14,0.35)'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, s * 2.6, s * 1.6, 0, 0, Math.PI * 2); g.stroke();
    }
    // bleached, silvery weathering at the top of each log
    g.fillStyle = `rgba(190,185,170,${0.06 + r() * 0.08})`; g.fillRect(0, y0 + bh * 0.1, w, bh * 0.25);
    // chinking between logs
    g.fillStyle = 'rgba(120,108,90,0.6)'; g.fillRect(0, y0 + bh - 3, w, 3);
  }
}
// Floor planks, worn pale where people walked, with nail heads and gaps
export function drawPlanks(g, w, h, { planks = 6, seed = 2, tone = '#5a4a3b' } = {}) {
  const r = seeded(seed);
  const pw = w / planks;
  for (let i = 0; i < planks; i++) {
    const x0 = i * pw;
    g.fillStyle = shade(tone, (r() - 0.5) * 0.25); g.fillRect(x0, 0, pw, h);
    for (let k = 0; k < 30; k++) {
      const x = x0 + pw * (0.05 + r() * 0.9);
      g.strokeStyle = `rgba(${r() < 0.6 ? '25,18,12' : '150,135,115'},${0.08 + r() * 0.12})`; g.lineWidth = 1 + r() * 2;
      g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= h; y += h / 10) g.lineTo(x + (r() - 0.5) * 4, y); g.stroke();
    }
    // butt joint and nails
    const jy = r() * h;
    g.fillStyle = 'rgba(10,8,6,0.8)'; g.fillRect(x0, jy, pw, 3);
    for (const ny of [jy - 10, jy + 12]) for (const nx of [x0 + pw * 0.25, x0 + pw * 0.75]) { g.fillStyle = 'rgba(40,36,34,0.9)'; g.beginPath(); g.arc(nx, ny, 3, 0, Math.PI * 2); g.fill(); g.fillStyle = 'rgba(140,80,40,0.35)'; g.beginPath(); g.arc(nx + 2, ny + 3, 4, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = 'rgba(8,6,4,0.9)'; g.fillRect(x0, 0, 2, h);
  }
  // scuffs: a paler band down the middle where boots go
  const grd = g.createLinearGradient(0, 0, w, 0);
  grd.addColorStop(0, 'rgba(200,180,150,0)'); grd.addColorStop(0.5, 'rgba(200,180,150,0.1)'); grd.addColorStop(1, 'rgba(200,180,150,0)');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
}
// Rough boards (doors, shelves, crates): vertical planks with a darker iron strap
export function drawBoards(g, w, h, { boards = 4, seed = 3, tone = '#5b4636', straps = [] } = {}) {
  drawPlanks(g, w, h, { planks: boards, seed, tone });
  for (const y of straps) {
    g.fillStyle = PAL.iron; g.fillRect(0, y * h - 10, w, 20);
    g.fillStyle = 'rgba(140,70,30,0.35)'; for (let x = 0; x < w; x += 9) g.fillRect(x, y * h - 10 + ((x * 7) % 13), 6, 4);
    for (let x = 18; x < w; x += 60) { g.fillStyle = '#2a2826'; g.beginPath(); g.arc(x, y * h, 5, 0, Math.PI * 2); g.fill(); }
  }
}
// Stone or brick for the forge and the chimney, sooty toward the top
export function drawStone(g, w, h, { seed = 4, soot = 0.6 } = {}) {
  const r = seeded(seed);
  g.fillStyle = '#3a3532'; g.fillRect(0, 0, w, h);
  const rows = 8, rh = h / rows;
  for (let i = 0; i < rows; i++) {
    let x = -r() * 40;
    while (x < w) {
      const sw = 50 + r() * 60;
      g.fillStyle = shade('#6d625a', (r() - 0.5) * 0.35);
      g.beginPath(); g.roundRect(x + 3, i * rh + 3, sw - 6, rh - 6, 8); g.fill();
      x += sw;
    }
  }
  const grd = g.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, `rgba(10,8,6,${soot})`); grd.addColorStop(0.6, 'rgba(10,8,6,0.1)'); grd.addColorStop(1, 'rgba(10,8,6,0)');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
}
// Soot (a dark smudge) and frost (white creeping in from a corner), as transparent decals
export function drawSoot(g, w, h) {
  g.clearRect(0, 0, w, h);
  const grd = g.createRadialGradient(w / 2, h * 0.2, 0, w / 2, h * 0.2, Math.max(w, h) * 0.6);
  grd.addColorStop(0, 'rgba(8,6,5,0.85)'); grd.addColorStop(0.5, 'rgba(8,6,5,0.35)'); grd.addColorStop(1, 'rgba(8,6,5,0)');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
}
export function drawFrost(g, w, h, { seed = 5, clear = true } = {}) {
  if (clear) g.clearRect(0, 0, w, h);
  const r = seeded(seed);
  const grd = g.createRadialGradient(0, 0, 0, 0, 0, Math.max(w, h));
  grd.addColorStop(0, 'rgba(225,235,245,0.6)'); grd.addColorStop(0.3, 'rgba(225,235,245,0.15)'); grd.addColorStop(1, 'rgba(225,235,245,0)');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(240,246,252,0.5)'; g.lineWidth = 1.5;
  for (let i = 0; i < 40; i++) {
    let x = r() * w * 0.5, y = r() * h * 0.5, a = r() * Math.PI / 2;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += Math.cos(a) * 14; y += Math.sin(a) * 14; a += (r() - 0.5) * 1.2; g.lineTo(x, y); }
    g.stroke();
  }
}
// A window at night: a storm outside, snow streaking past, a far ridge
export function drawStormWindow(g, w, h, { seed = 6, frame = true } = {}) {
  const r = seeded(seed);
  const grd = g.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, '#0d1420'); grd.addColorStop(0.6, '#1d2a3c'); grd.addColorStop(1, '#2f3e52');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
  g.fillStyle = '#121a26';
  g.beginPath(); g.moveTo(0, h * 0.75); for (let x = 0; x <= w; x += w / 10) g.lineTo(x, h * (0.55 + r() * 0.2)); g.lineTo(w, h); g.lineTo(0, h); g.fill();
  g.fillStyle = '#c9d4e2'; g.fillRect(0, h * 0.9, w, h * 0.1);
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(230,238,248,${0.3 + r() * 0.6})`; g.fillRect(r() * w, r() * h, 1.5 + r() * 2.5, 1.5 + r() * 2.5); }
  drawFrost(g, w, h, { seed, clear: false });
  if (frame) {
    g.strokeStyle = '#2a211a'; g.lineWidth = Math.max(8, w * 0.05);
    g.strokeRect(0, 0, w, h);
    g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
  }
}
// The view from the beacon: the pass at night, the road, the Fork, and the Drop
export function drawValley(g, w, h, { lit = false } = {}) {
  const r = seeded(9);
  const grd = g.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, '#05080e'); grd.addColorStop(0.5, '#111b2b'); grd.addColorStop(1, '#1a2536');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 3; i++) {
    g.fillStyle = ['#0c121c', '#151f2e', '#1e2a3b'][i];
    g.beginPath(); g.moveTo(0, h);
    for (let x = 0; x <= w; x += w / 14) g.lineTo(x, h * (0.25 + i * 0.15 + r() * 0.12));
    g.lineTo(w, h); g.fill();
  }
  // snow on the slopes
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(220,230,240,${0.05 + r() * 0.15})`; g.fillRect(r() * w, h * (0.4 + r() * 0.6), 2 + r() * 6, 1 + r() * 2); }
  // the road: up from the bottom left to the Fork, then the high road and the low road
  g.lineCap = 'round';
  const road = (pts, width, color) => { g.strokeStyle = color; g.lineWidth = width; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h))); g.stroke(); };
  road([[0.1, 1], [0.25, 0.85], [0.35, 0.78], [0.48, 0.7]], h * 0.012, 'rgba(200,210,225,0.35)');
  road([[0.48, 0.7], [0.55, 0.58], [0.62, 0.5], [0.7, 0.42]], h * 0.01, 'rgba(200,210,225,0.3)');
  road([[0.48, 0.7], [0.62, 0.72], [0.78, 0.7], [0.88, 0.66]], h * 0.01, 'rgba(200,210,225,0.2)');
  // the Drop: a black gash under the low road
  g.fillStyle = '#020305'; g.beginPath(); g.moveTo(0.6 * w, 0.76 * h); g.quadraticCurveTo(0.75 * w, 0.95 * h, 0.92 * w, 0.72 * h); g.lineTo(0.9 * w, 0.8 * h); g.quadraticCurveTo(0.74 * w, 1.02 * h, 0.58 * w, 0.8 * h); g.fill();
  if (lit) {
    const beam = g.createRadialGradient(w * 0.5, h * 0.15, 0, w * 0.5, h * 0.15, w * 0.6);
    beam.addColorStop(0, 'rgba(255,210,130,0.25)'); beam.addColorStop(1, 'rgba(255,210,130,0)');
    g.fillStyle = beam; g.fillRect(0, 0, w, h);
  }
  // falling snow
  for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(235,240,248,${0.2 + r() * 0.5})`; g.fillRect(r() * w, r() * h, 2, 2); }
}
// Where on the valley picture the coach is (0..1 coordinates): before the Fork, at it, and
// up either road
export const COACH_PATH = { start: [0.2, 0.9], fork: [0.47, 0.71], high: [0.7, 0.42], low: [0.86, 0.67] };

// ---------- Paper and ink ----------
// Old parchment: stained, foxed, darker at the edges, with a torn or nailed edge
export function parchment(g, w, h, { seed = 1, color = PAL.parch, nails = true } = {}) {
  const r = seeded(seed);
  g.fillStyle = color; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 18; i++) {
    const x = r() * w, y = r() * h, s = 10 + r() * Math.min(w, h) * 0.15;
    const grd = g.createRadialGradient(x, y, 0, x, y, s);
    grd.addColorStop(0, `rgba(140,100,50,${0.05 + r() * 0.12})`); grd.addColorStop(1, 'rgba(140,100,50,0)');
    g.fillStyle = grd; g.fillRect(x - s, y - s, s * 2, s * 2);
  }
  const edge = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
  edge.addColorStop(0, 'rgba(90,60,30,0)'); edge.addColorStop(1, 'rgba(90,60,30,0.45)');
  g.fillStyle = edge; g.fillRect(0, 0, w, h);
  // fibers
  g.strokeStyle = 'rgba(90,70,40,0.06)'; g.lineWidth = 1;
  for (let i = 0; i < (w * h) / 1500; i++) { const x = r() * w, y = r() * h, a = r() * Math.PI; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 8, y + Math.sin(a) * 8); g.stroke(); }
  if (nails) for (const [x, y] of [[0.04, 0.04], [0.96, 0.04], [0.04, 0.96], [0.96, 0.96]]) {
    g.fillStyle = '#2a2624'; g.beginPath(); g.arc(x * w, y * h, Math.min(w, h) * 0.012 + 3, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(130,60,20,0.35)'; g.beginPath(); g.arc(x * w + 3, y * h + 6, Math.min(w, h) * 0.02 + 3, 0, Math.PI * 2); g.fill();
  }
}
// Lettering that shrinks to fit the room it has (never runs off the canvas)
export function write(g, str, x, y, { size = 24, font = HAND, color = PAL.ink, align = 'left', base = 'alphabetic', weight = 400, style = '', max } = {}) {
  g.font = `${style} ${weight} ${size}px ${font}`;
  const W = g.canvas?.width ?? Infinity;
  const t = g.getTransform?.();
  const room = max ?? (t && !t.isIdentity ? Infinity : align === 'center' ? 2 * Math.min(x, W - x) - 28 : align === 'right' ? x - 14 : W - x - 14);
  const wide = g.measureText(str).width;
  if (wide > room && room > 0) { size *= room / wide; g.font = `${style} ${weight} ${size}px ${font}`; }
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
      if (row && g.measureText(next).width > maxWidth) { out.push(row); row = word; } else row = next;
    }
    out.push(row);
  }
  return out;
}
// Paragraphs that shrink until they fit the box; returns the y below the last line
export function paragraphs(g, texts, x, y, w, h, { size = 26, font = HAND, color = PAL.ink, lead = 1.3, gap = 0.45, style = '', first } = {}) {
  for (let s = size; s >= 8; s -= 1) {
    const layout = texts.map((t, i) => {
      const f = i === 0 && first ? first : {};
      const sz = s * (f.scale ?? 1);
      g.font = `${f.style ?? style} ${f.weight ?? 400} ${sz}px ${f.font ?? font}`;
      return { lines: wrapLines(g, t, w), sz, f };
    });
    const total = layout.reduce((sum, l) => sum + l.lines.length * l.sz * lead + l.sz * gap, 0);
    if (total <= h || s === 8) {
      let cy = y;
      for (const { lines, sz, f } of layout) {
        g.font = `${f.style ?? style} ${f.weight ?? 400} ${sz}px ${f.font ?? font}`;
        g.fillStyle = f.color ?? color; g.textAlign = f.align ?? 'left'; g.textBaseline = 'top';
        for (const ln of lines) { g.fillText(ln, f.align === 'center' ? x + w / 2 : x, cy, w); cy += sz * lead; }
        cy += sz * gap;
      }
      return cy;
    }
  }
  return y;
}
function rule(g, x1, y, x2, color = PAL.faint, width = 2) { g.strokeStyle = color; g.lineWidth = width; g.beginPath(); g.moveTo(x1, y); g.lineTo(x2, y); g.stroke(); }

// A note or tag: parchment with a heading and handwritten paragraphs
export function drawNote(g, w, h, { title = '', lines = [], seed = 1, size = 30, nails = true } = {}) {
  parchment(g, w, h, { seed, nails });
  const pad = Math.min(w, h) * 0.08;
  paragraphs(g, title ? [title, ...lines] : lines, pad, pad, w - pad * 2, h - pad * 2, { size, style: 'italic', first: title ? { font: SERIF, weight: 700, style: '', scale: 1.1, color: PAL.oxblood } : null });
}
export const drawAgnesNote = (g, w, h) => drawNote(g, w, h, { title: 'To whoever finds this', lines: STORY.agnes, seed: 2 });
export function drawTag(g, w, h, text, { seed = 3 } = {}) {
  parchment(g, w, h, { seed, nails: false });
  g.strokeStyle = PAL.faint; g.lineWidth = 2; g.beginPath(); g.arc(w * 0.08, h / 2, Math.min(w, h) * 0.08, 0, Math.PI * 2); g.stroke();
  paragraphs(g, [text], w * 0.17, h * 0.1, w * 0.78, h * 0.8, { size: h * 0.2, style: 'italic' });
}
// A painted sign board: dark wood with pale capitals
export function drawSign(g, w, h, text, { color = '#e3d2a8', bg = '#3b2d22', size = h * 0.42 } = {}) {
  drawBoards(g, w, h, { boards: 1, tone: bg, seed: 7 });
  write(g, text, w / 2, h / 2 + size * 0.05, { size, font: SERIF, weight: 700, color, align: 'center', base: 'middle' });
}

// Agnes's station code: letters and their marks, framed
export function marks(g, pattern, x, y, unit, color = PAL.ink) {
  g.fillStyle = color;
  let cx = x;
  for (const c of pattern) {
    if (c === '.') { g.beginPath(); g.arc(cx + unit * 0.35, y, unit * 0.32, 0, Math.PI * 2); g.fill(); cx += unit * 1.0; }
    else { g.beginPath(); g.roundRect(cx, y - unit * 0.28, unit * 1.8, unit * 0.56, unit * 0.2); g.fill(); cx += unit * 2.3; }
  }
  return cx;
}
export function drawCodeCard(g, w, h) {
  parchment(g, w, h, { seed: 11 });
  write(g, 'HOLLOW PINE · STATION CODE', w / 2, h * 0.08, { size: Math.min(h * 0.045, w * 0.052), font: SERIF, weight: 700, color: PAL.oxblood, align: 'center', max: w * 0.84 });
  write(g, 'our own, not the company\'s · A.T.', w / 2, h * 0.125, { size: h * 0.028, style: 'italic', color: PAL.faint, align: 'center' });
  const letters = Object.keys(CODE);
  const cols = 2, rows = Math.ceil(letters.length / cols);
  const top = h * 0.17, rh = (h * 0.79) / rows, unit = Math.min(rh * 0.5, w * 0.025);
  letters.forEach((c, i) => {
    const col = Math.floor(i / rows), row = i % rows;
    const x = w * (0.08 + col * 0.47), y = top + row * rh + rh / 2;
    write(g, c, x, y, { size: rh * 0.62, font: SERIF, weight: 700, base: 'middle' });
    marks(g, CODE[c], x + w * 0.07, y, unit);
    if (row < rows - 1) rule(g, x - 4, top + (row + 1) * rh, x + w * 0.38, 'rgba(46,36,24,0.12)', 1);
  });
}
// A length of telegraph tape with a message punched in marks (letters spaced, words wider)
export function drawTape(g, w, h, text) {
  g.fillStyle = '#efe6cf'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(46,36,24,0.25)'; g.lineWidth = 2; g.strokeRect(1, h * 0.12, w - 2, h * 0.76);
  const words = encode(text);
  const unit = h * 0.16;
  const len = words.reduce((s, word) => s + word.reduce((a, p) => a + [...p].reduce((b, c) => b + (c === '.' ? 1 : 2.3), 0) * unit + unit * 1.6, 0) + unit * 2.4, 0);
  const k = Math.min(1, (w - unit * 4) / len);
  let x = unit * 2;
  for (const word of words) {
    for (const p of word) { x = marks(g, p, x, h / 2, unit * k, '#3a2a1c') + unit * 1.6 * k; }
    x += unit * 2.4 * k;
    g.strokeStyle = 'rgba(46,36,24,0.2)'; g.beginPath(); g.moveTo(x - unit * 1.6 * k, h * 0.2); g.lineTo(x - unit * 1.6 * k, h * 0.8); g.stroke();
  }
}
// The Post's coach timetable
export function drawTimetable(g, w, h) {
  parchment(g, w, h, { seed: 12 });
  write(g, 'WIDOW\'S PASS COACHES', w / 2, h * 0.11, { size: h * 0.07, font: SERIF, weight: 700, color: PAL.oxblood, align: 'center' });
  write(g, 'up from the valley, through Hollow Pine', w / 2, h * 0.17, { size: h * 0.04, style: 'italic', align: 'center', color: PAL.faint });
  TIMETABLE.forEach((d, i) => {
    const y = h * (0.32 + i * 0.17);
    write(g, d.day.toUpperCase(), w * 0.1, y, { size: h * 0.055, font: SERIF, weight: 700 });
    write(g, d.times.join('   ·   '), w * 0.9, y, { size: h * 0.06, align: 'right' });
    rule(g, w * 0.1, y + h * 0.04, w * 0.9);
  });
  write(g, 'No coaches in deep snow. Ask at the counter.', w / 2, h * 0.68, { size: h * 0.04, style: 'italic', align: 'center' });
  // the penciled note
  g.save(); g.translate(w * 0.5, h * 0.84); g.rotate(-0.04);
  write(g, STORY.timetableNote, 0, 0, { size: h * 0.05, style: 'italic', color: '#5a5048', align: 'center', max: w * 0.84 });
  g.restore();
}
// The Smithy's chalkboard: Silas's jobs and notes in chalk
export function drawChalkboard(g, w, h) {
  g.fillStyle = PAL.slate; g.fillRect(0, 0, w, h);
  const r = seeded(13);
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(230,230,220,${0.02 + r() * 0.04})`; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 60, 6 + r() * 20, r(), 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = '#5a4433'; g.lineWidth = w * 0.03; g.strokeRect(0, 0, w, h);
  write(g, 'JOBS · S. THORNE', w / 2, h * 0.12, { size: h * 0.065, font: SERIF, weight: 700, color: PAL.chalk, align: 'center' });
  paragraphs(g, CHALKBOARD, w * 0.08, h * 0.2, w * 0.84, h * 0.74, { size: h * 0.07, color: PAL.chalk, style: 'italic', gap: 0.5 });
}
// The shoeing board: a horseshoe for each horse, its nails still in, on nameplates
export function drawShoeBoard(g, w, h) {
  drawBoards(g, w, h, { boards: 5, tone: '#4a3a2c', seed: 14 });
  write(g, 'SHOD AT HOLLOW PINE', w / 2, h * 0.12, { size: h * 0.08, font: SERIF, weight: 700, color: '#d9c49a', align: 'center' });
  const n = HORSES.length;
  HORSES.forEach((horse, i) => {
    const cx = w * ((i + 0.5) / n), cy = h * 0.47, R = Math.min(w / n * 0.33, h * 0.22);
    // the shoe (a U, open end down)
    g.strokeStyle = '#2c2a28'; g.lineWidth = R * 0.42; g.lineCap = 'butt';
    g.beginPath(); g.arc(cx, cy, R, Math.PI * 0.92, Math.PI * 2.08); g.stroke();
    g.strokeStyle = 'rgba(150,80,40,0.45)'; g.lineWidth = R * 0.12; g.beginPath(); g.arc(cx, cy, R * 1.1, Math.PI * 1.1, Math.PI * 1.6); g.stroke();
    // the nails, spaced round the shoe
    for (let k = 0; k < horse.nails; k++) {
      const a = Math.PI * 0.98 + (k + 0.5) * (Math.PI * 1.04) / horse.nails;
      g.fillStyle = '#c9c4ba'; g.beginPath(); g.arc(cx + Math.cos(a) * R, cy + Math.sin(a) * R, R * 0.09, 0, Math.PI * 2); g.fill();
    }
    // the nameplate
    g.fillStyle = PAL.brass; g.fillRect(cx - w / n * 0.4, h * 0.76, w / n * 0.8, h * 0.13);
    g.strokeStyle = '#6d5524'; g.lineWidth = 2; g.strokeRect(cx - w / n * 0.4, h * 0.76, w / n * 0.8, h * 0.13);
    write(g, horse.name.toUpperCase(), cx, h * 0.825, { size: h * 0.06, font: SERIF, weight: 700, color: '#2e2418', align: 'center', base: 'middle', max: w / n * 0.74 });
  });
}
// The stud book: an open ledger, a page per pair of horses
export function drawStudBook(g, w, h) {
  parchment(g, w, h, { seed: 15, nails: false });
  g.fillStyle = 'rgba(60,40,20,0.25)'; g.fillRect(w / 2 - 3, 0, 6, h);
  write(g, 'STUD BOOK · HOLLOW PINE', w / 2, h * 0.08, { size: h * 0.05, font: SERIF, weight: 700, color: PAL.oxblood, align: 'center' });
  const order = ['Duchess', 'Pepper', 'Clover', 'Ironside', 'Sable'].map((n) => HORSES.find((x) => x.name === n));
  order.forEach((horse, i) => {
    const left = i < 3, x = left ? w * 0.05 : w * 0.54, y = h * (0.16 + (left ? i : i - 3) * 0.27), cw = w * 0.41;
    write(g, horse.name, x, y + h * 0.05, { size: h * 0.055, font: SERIF, weight: 700, max: cw });
    write(g, `owner: ${horse.owner} Thorne · foaled ${horse.foaled}`, x, y + h * 0.11, { size: h * 0.038, style: 'italic', max: cw });
    paragraphs(g, [horse.note], x, y + h * 0.135, cw, h * 0.1, { size: h * 0.036, style: 'italic', color: '#4a3a2a' });
    rule(g, x, y + h * 0.245, x + cw);
  });
}
export function drawLedger(g, w, h) {
  parchment(g, w, h, { seed: 16, nails: false });
  const [head, ...rows] = STORY.ledger;
  write(g, head, w / 2, h * 0.12, { size: h * 0.07, font: SERIF, weight: 700, color: PAL.oxblood, align: 'center' });
  paragraphs(g, rows, w * 0.08, h * 0.2, w * 0.84, h * 0.72, { size: h * 0.065, style: 'italic', gap: 0.6 });
}
// The trail map of the pass, with Agnes's signal legend
export function drawTrailMap(g, w, h) {
  parchment(g, w, h, { seed: 17, color: '#e4d4ae' });
  write(g, 'WIDOW\'S PASS', w * 0.3, h * 0.1, { size: h * 0.075, font: SERIF, weight: 700, color: PAL.oxblood, align: 'center' });
  // the map on the left: Hollow Pine at the top, the road winding down
  const X = (x) => w * (0.04 + x * 0.52), Y = (y) => h * (0.15 + y * 0.8);
  g.strokeStyle = 'rgba(46,36,24,0.18)'; g.lineWidth = 1.5;
  for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(X(0.5), Y(0.15), w * 0.04 * (i + 1), h * 0.03 * (i + 1), 0.2, 0, Math.PI * 2); g.stroke(); }
  const road = (pts, dash = []) => { g.strokeStyle = PAL.ink; g.lineWidth = 4; g.setLineDash(dash); g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.stroke(); g.setLineDash([]); };
  road([[0.5, 0.08], [0.35, 0.3], [0.45, 0.45]]); // high road down to the fork
  road([[0.45, 0.45], [0.8, 0.4], [0.85, 0.2], [0.55, 0.1]], [10, 8]); // low road round the drop
  road([[0.45, 0.45], [0.3, 0.65], [0.4, 0.82], [0.25, 0.98]]); // down to the bridge and the valley
  const mark = (x, y, label, color = PAL.oxblood, drop = 0) => { g.fillStyle = color; g.beginPath(); g.arc(X(x), Y(y), 7, 0, Math.PI * 2); g.fill(); write(g, label, X(x) + 12, Y(y + drop) + 6, { size: h * 0.035, font: SERIF, weight: 700, color, max: w * 0.2 }); };
  mark(0.5, 0.08, 'Hollow Pine');
  mark(0.45, 0.45, 'the Fork', PAL.oxblood, 0.055);
  mark(0.4, 0.82, 'the Bridge');
  g.fillStyle = 'rgba(20,14,8,0.6)'; g.beginPath(); g.ellipse(X(0.88), Y(0.32), w * 0.03, h * 0.08, 0.3, 0, Math.PI * 2); g.fill();
  write(g, 'the Drop', X(0.6), Y(0.33), { size: h * 0.035, font: SERIF, weight: 700, color: '#1a120a', max: w * 0.12 });
  write(g, 'high road', X(0.18), Y(0.3), { size: h * 0.03, style: 'italic', max: w * 0.12 });
  write(g, 'low road', X(0.66), Y(0.47), { size: h * 0.03, style: 'italic', max: w * 0.12 });
  // the legend on the right
  const lx = w * 0.6, lw = w * 0.36;
  g.fillStyle = 'rgba(255,250,235,0.35)'; g.fillRect(lx - 10, h * 0.08, lw + 20, h * 0.86);
  write(g, 'BEACON SIGNALS · A.T.', lx + lw / 2, h * 0.15, { size: h * 0.045, font: SERIF, weight: 700, color: PAL.oxblood, align: 'center', max: lw });
  write(g, '● short flash   ▬ long flash', lx + lw / 2, h * 0.205, { size: h * 0.03, style: 'italic', align: 'center', max: lw });
  let y = h * 0.28;
  for (const s of SIGNALS) {
    write(g, `At ${s.place}:`, lx, y, { size: h * 0.04, font: SERIF, weight: 700, max: lw });
    y += h * 0.06;
    for (const sig of s.signals) {
      const end = flashes(g, sig.pattern, lx + 6, y - h * 0.012, h * 0.022);
      write(g, sig.meaning, end + 12, y, { size: h * 0.036, style: 'italic', max: lx + lw - end - 12 });
      y += h * 0.055;
    }
    y += h * 0.03;
  }
}
// Short and long flashes, drawn as dots and bars (for the legend and the shutter)
export function flashes(g, pattern, x, y, unit, color = PAL.ink) {
  g.fillStyle = color;
  let cx = x;
  for (const c of pattern) {
    if (c === 'S') { g.beginPath(); g.arc(cx + unit, y, unit * 0.8, 0, Math.PI * 2); g.fill(); cx += unit * 2.6; }
    else { g.beginPath(); g.roundRect(cx, y - unit * 0.7, unit * 4, unit * 1.4, unit * 0.5); g.fill(); cx += unit * 5.2; }
  }
  return cx;
}
// The station clock's face
export function drawClockFace(g, w, h, text = '11:00 PM') {
  g.clearRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.46;
  g.fillStyle = '#e8dcbf'; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#3a2a1c'; g.lineWidth = R * 0.08; g.stroke();
  for (let i = 1; i <= 12; i++) { const a = (i / 12) * Math.PI * 2; write(g, ['I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][i - 1], cx + Math.sin(a) * R * 0.76, cy - Math.cos(a) * R * 0.76, { size: R * 0.17, font: SERIF, weight: 700, align: 'center', base: 'middle', max: R * 0.4 }); }
  const [hm, ampm] = text.split(' ');
  void ampm;
  const [hh, mm] = hm.split(':').map(Number);
  const hand = (a, len, width) => { g.strokeStyle = '#1e1610'; g.lineWidth = width; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(a) * len, cy - Math.cos(a) * len); g.stroke(); };
  hand((((hh % 12) + mm / 60) / 12) * Math.PI * 2, R * 0.45, R * 0.07);
  hand((mm / 60) * Math.PI * 2, R * 0.68, R * 0.04);
  g.fillStyle = PAL.brass; g.beginPath(); g.arc(cx, cy, R * 0.06, 0, Math.PI * 2); g.fill();
}
// A label on a padlock or dial (a small brass plate)
export function drawPlate(g, w, h, text, { color = '#2e2418', bg = PAL.brass } = {}) {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(40,28,10,0.6)'; g.lineWidth = Math.max(2, h * 0.06); g.strokeRect(2, 2, w - 4, h - 4);
  write(g, text, w / 2, h / 2 + h * 0.04, { size: h * 0.5, font: SERIF, weight: 700, color, align: 'center', base: 'middle' });
}
// The almanac's cover
export function drawAlmanac(g, w, h) {
  g.fillStyle = '#4a2a20'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#b08a3e'; g.lineWidth = Math.max(3, w * 0.02); g.strokeRect(w * 0.06, h * 0.06, w * 0.88, h * 0.88);
  write(g, 'FARMER\'S', w / 2, h * 0.32, { size: h * 0.12, font: SERIF, weight: 700, color: '#d9b26a', align: 'center' });
  write(g, 'ALMANAC', w / 2, h * 0.5, { size: h * 0.15, font: SERIF, weight: 700, color: '#d9b26a', align: 'center' });
  write(g, '1887 · A. Thorne', w / 2, h * 0.72, { size: h * 0.08, style: 'italic', color: '#d9b26a', align: 'center' });
}

// ---------- helpers ----------
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => Math.max(0, Math.min(255, Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k))));
  return `rgb(${ch(n >> 16)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
}
export { shade };
