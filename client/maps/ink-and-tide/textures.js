// Ink & Tide's pictures and surfaces, all drawn in code on canvases, in the manner of a woodblock
// print: a few flat inks (indigo, vermilion, ochre, sage) on cream washi, sumi-black keylines,
// wave patterns and carved wood grain. The papers: Kaede's letter, the Seven Views, the pigment
// chart, the design sketch, the blocks (carved backwards), the screen's three paintings, the
// print as it's made, and tags. Shippori Mincho for everything.
import { canvasTexture } from '../kit.js';
import {
  VIEWS, CREST_NAMES, STORY, PIGMENTS, PIGMENT_IDS, COLOUR_HEX, DESIGN_COLOURS, KEY_BLOCKS, SKETCH, BELLS, BELL_NAMES, BELL_DIRS,
  COLOUR_BLOCKS, TIDE_MARKS, mixOf,
} from './data.js';

export const PAL = {
  paper: '#efe6d2', paperDark: '#e0d2b2', indigo: '#2c4a6e', pale: '#8fa8bf', red: '#c8402a', ochre: '#c99a3e', sage: '#8ea37a',
  sumi: '#23201c', wood: '#a8794a', woodDark: '#7f5a36', woodPale: '#d2b088', sea: '#3d6e8a', seaPale: '#a9c3cf', pink: '#e9a3ae',
  sky: '#c9d8de', night: '#1f2b45', sand: '#dcc28c', stone: '#8d8a83', faint: 'rgba(35,32,28,0.45)',
};
export const FONT = '"Shippori Mincho", serif';

const fontsReady = typeof document === 'undefined' ? Promise.resolve() : Promise.all([
  document.fonts?.load(`500 32px ${FONT}`), document.fonts?.load(`700 32px ${FONT}`), document.fonts?.load(`800 32px ${FONT}`),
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
export function write(g, str, x, y, { size = 24, color = PAL.sumi, align = 'left', base = 'alphabetic', weight = 500, max } = {}) {
  g.font = `${weight} ${size}px ${FONT}`;
  g.fillStyle = color; g.textAlign = align; g.textBaseline = base;
  if (max && g.measureText(str).width > max) {
    let s = size;
    while (s > 8 && (g.font = `${weight} ${s}px ${FONT}`, g.measureText(str).width > max)) s -= 1;
  }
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
export function paragraphs(g, texts, x, y, w, h, { size = 26, color = PAL.sumi, lead = 1.35, gap = 0.5, weight = 500, align = 'left' } = {}) {
  let s = Math.max(6, size), layout;
  for (;; s -= 1) {
    g.font = `${weight} ${s}px ${FONT}`;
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

// ---------- Paper, wood, walls ----------
// Washi: cream paper with long soft fibres
export function washi(g, w, h, { seed = 1, color = PAL.paper, fibres = 260 } = {}) {
  const r = seeded(seed);
  g.fillStyle = color; g.fillRect(0, 0, w, h);
  for (let i = 0; i < fibres; i++) {
    const x = r() * w, y = r() * h, a = r() * Math.PI, len = 6 + r() * 26;
    g.strokeStyle = `rgba(${r() < 0.5 ? '120,100,70' : '255,255,250'},${0.08 + r() * 0.12})`; g.lineWidth = 0.8 + r();
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * len * 0.5 + (r() - 0.5) * 6, y + Math.sin(a) * len * 0.5, x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
  }
}
// A printed frame: a sumi rule inside the edge
export function frame(g, w, h, { inset = 10, width = 4, color = PAL.sumi } = {}) {
  g.strokeStyle = color; g.lineWidth = width; g.strokeRect(inset, inset, w - inset * 2, h - inset * 2);
}
// Carved wood: flat colour with grain lines cut in it, as a block would print them
export function drawWood(g, w, h, { seed = 2, base = PAL.wood, line = PAL.woodDark, planks = 0, gap = 'rgba(35,32,28,0.75)', wave = 3 } = {}) {
  const r = seeded(seed);
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  g.strokeStyle = line; g.lineWidth = 2;
  for (let y = 4 + r() * 6; y < h; y += 9 + r() * 6) {
    g.beginPath();
    const ph = r() * 10;
    for (let x = 0; x <= w; x += 12) g.lineTo(x, y + Math.sin(x / 40 + ph) * wave);
    g.stroke();
  }
  // knots
  for (let i = 0; i < 3; i++) {
    const x = r() * w, y = r() * h;
    g.beginPath(); g.ellipse(x, y, 10 + r() * 8, 4 + r() * 3, 0, 0, Math.PI * 2); g.stroke();
  }
  if (planks) {
    g.fillStyle = gap;
    for (let i = 0; i <= planks; i++) g.fillRect(0, Math.round((i * h) / planks) - 2, w, 4);
  }
}
// Seigaiha: rows of overlapping wave-scales
export function seigaiha(g, w, h, { r = 40, ink = PAL.indigo, paper = PAL.paper, rings = 4 } = {}) {
  g.fillStyle = paper; g.fillRect(0, 0, w, h);
  const rows = Math.ceil(h / (r * 0.5)) + 2;
  for (let row = 0; row <= rows; row++) {
    for (let col = -1; col < w / (r * 2) + 1; col++) {
      const x = col * r * 2 + (row % 2) * r, y = row * r * 0.5;
      for (let k = rings; k >= 1; k--) {
        g.beginPath(); g.arc(x, y, (r * k) / rings, Math.PI, 0); g.closePath();
        g.fillStyle = k % 2 ? ink : paper; g.fill();
      }
    }
  }
}
// Plaster and paper walls: pale clay with a wooden rail and a band of waves along the bottom
export function drawWall(g, w, h, { seed = 3, band = true } = {}) {
  washi(g, w, h, { seed, color: '#e8dcc0', fibres: 120 });
  if (band) {
    g.save(); g.beginPath(); g.rect(0, h * 0.72, w, h * 0.28); g.clip();
    g.translate(0, h * 0.72); seigaiha(g, w, h * 0.28, { r: 26, ink: PAL.pale, paper: '#e8dcc0', rings: 3 }); g.restore();
    g.fillStyle = PAL.woodDark; g.fillRect(0, h * 0.7, w, h * 0.025);
  }
}
// A shoji: a wooden lattice over paper that glows when lit from behind
export function drawShoji(g, w, h, { cols = 4, rows = 6, glow = '#f6ecd4' } = {}) {
  g.fillStyle = glow; g.fillRect(0, 0, w, h);
  g.strokeStyle = PAL.woodDark; g.lineWidth = Math.max(3, w / 60);
  for (let i = 0; i <= cols; i++) { const x = (i * w) / cols; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  for (let j = 0; j <= rows; j++) { const y = (j * h) / rows; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.strokeStyle = PAL.sumi; g.lineWidth = Math.max(5, w / 40); g.strokeRect(0, 0, w, h);
}
// The sea under the house: indigo with white curling crests (tiles both ways)
export function drawWater(g, w, h, { seed = 4 } = {}) {
  const r = seeded(seed);
  g.fillStyle = PAL.sea; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(28,52,78,0.8)'; g.lineWidth = 3;
  for (let y = 10; y < h; y += 22) {
    g.beginPath();
    for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin((x / w) * Math.PI * 4 + y) * 4);
    g.stroke();
  }
  g.strokeStyle = 'rgba(240,236,222,0.85)'; g.lineWidth = 3;
  for (let i = 0; i < 26; i++) {
    const x = r() * w, y = r() * h, s = 10 + r() * 14;
    g.beginPath(); g.arc(x, y, s, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
    g.beginPath(); g.arc(x + s * 0.9, y - s * 0.2, s * 0.35, Math.PI, Math.PI * 2.2); g.stroke();
  }
}
// The evening sky: bands of colour fading into each other (bokashi), indigo at the top
export function drawSky(g, w, h, { night = 0 } = {}) {
  const mix = (a, b, k) => {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const c = [16, 8, 0].map((s) => Math.round(((pa >> s) & 255) * (1 - k) + ((pb >> s) & 255) * k));
    return `rgb(${c.join(',')})`;
  };
  const grd = g.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, mix('#3c5a82', '#141c33', night));
  grd.addColorStop(0.32, mix('#8fa8bf', '#263a5c', night));
  grd.addColorStop(0.47, mix('#f0d6a8', '#6b4f6e', night));
  grd.addColorStop(0.5, mix('#e8955a', '#a4583e', night));
  grd.addColorStop(0.52, mix('#5d7d8f', '#1e2f48', night));
  grd.addColorStop(1, mix('#2c4a6e', '#111a2c', night));
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
  // a few long flat clouds, like a printed band
  g.fillStyle = `rgba(255,240,220,${0.35 * (1 - night)})`;
  for (const [x, y, l] of [[0.1, 0.38, 0.22], [0.45, 0.35, 0.3], [0.8, 0.41, 0.18], [0.3, 0.43, 0.12]]) {
    g.beginPath(); g.ellipse(x * w, y * h, l * w * 0.5, h * 0.008, 0, 0, Math.PI * 2); g.fill();
  }
  // stars come out
  if (night > 0.2) {
    const r = seeded(9);
    g.fillStyle = `rgba(255,248,230,${(night - 0.2) * 0.9})`;
    for (let i = 0; i < 160; i++) g.fillRect(r() * w, r() * h * 0.4, 2, 2);
  }
}

// ---------- Crests (mon) ----------
// Each crest: a simple shape in a ring, in sumi or vermilion
export function drawCrest(g, x, y, s, crest, { ink = PAL.sumi, paper = PAL.paper, ring = true } = {}) {
  g.save();
  g.translate(x, y);
  g.fillStyle = ink; g.strokeStyle = ink; g.lineCap = 'round'; g.lineJoin = 'round';
  if (ring) { g.lineWidth = s * 0.07; g.beginPath(); g.arc(0, 0, s * 0.48, 0, Math.PI * 2); g.stroke(); }
  const k = s * 0.36;
  g.lineWidth = s * 0.06;
  switch (crest) {
    case 'crane': { // a crane in flight, wings up
      g.beginPath(); g.ellipse(0, k * 0.15, k * 0.28, k * 0.16, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(-k * 0.1, 0); g.quadraticCurveTo(-k * 0.7, -k * 0.9, -k * 0.95, -k * 0.3); g.quadraticCurveTo(-k * 0.5, -k * 0.1, -k * 0.1, k * 0.1); g.fill();
      g.beginPath(); g.moveTo(k * 0.1, 0); g.quadraticCurveTo(k * 0.7, -k * 0.9, k * 0.95, -k * 0.3); g.quadraticCurveTo(k * 0.5, -k * 0.1, k * 0.1, k * 0.1); g.fill();
      g.beginPath(); g.moveTo(k * 0.2, k * 0.15); g.lineTo(k * 0.75, k * 0.6); g.stroke(); // neck
      g.fillStyle = PAL.red; g.beginPath(); g.arc(k * 0.78, k * 0.62, k * 0.1, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(-k * 0.25, k * 0.25); g.lineTo(-k * 0.7, k * 0.7); g.stroke(); // legs
      break;
    }
    case 'fan': { // a folding fan, open upward
      g.beginPath(); g.moveTo(0, k * 0.7); g.arc(0, k * 0.7, k * 1.3, Math.PI * 1.2, Math.PI * 1.8); g.closePath(); g.fill();
      g.strokeStyle = paper; g.lineWidth = s * 0.025;
      for (let i = 0; i <= 6; i++) { const a = Math.PI * (1.2 + (0.6 * i) / 6); g.beginPath(); g.moveTo(0, k * 0.7); g.lineTo(Math.cos(a) * k * 1.3, k * 0.7 + Math.sin(a) * k * 1.3); g.stroke(); }
      g.fillStyle = paper; g.beginPath(); g.arc(0, k * 0.7, k * 0.5, Math.PI * 1.15, Math.PI * 1.85); g.lineTo(0, k * 0.7); g.fill();
      g.fillStyle = ink; g.beginPath(); g.arc(0, k * 0.68, k * 0.12, 0, Math.PI * 2); g.fill();
      break;
    }
    case 'wave': { // three rings of seigaiha
      for (const [dx, dy] of [[-k * 0.5, k * 0.45], [k * 0.5, k * 0.45], [0, k * 0.05]]) {
        for (let r = 3; r >= 1; r--) { g.beginPath(); g.arc(dx, dy, (k * 0.5 * r) / 3, Math.PI, 0); g.closePath(); g.fillStyle = r % 2 ? ink : paper; g.fill(); }
      }
      break;
    }
    case 'moon': { // a crescent
      g.beginPath(); g.arc(0, 0, k * 0.85, 0, Math.PI * 2); g.fill();
      g.fillStyle = paper; g.beginPath(); g.arc(k * 0.38, -k * 0.2, k * 0.72, 0, Math.PI * 2); g.fill();
      break;
    }
    case 'boat': { // a little boat with a square sail
      g.beginPath(); g.moveTo(-k * 0.9, k * 0.3); g.lineTo(k * 0.9, k * 0.3); g.lineTo(k * 0.6, k * 0.7); g.lineTo(-k * 0.6, k * 0.7); g.closePath(); g.fill();
      g.fillRect(-k * 0.04, -k * 0.85, k * 0.08, k * 1.15);
      g.fillRect(-k * 0.55, -k * 0.7, k * 1.1, k * 0.8);
      g.fillStyle = paper; g.fillRect(-k * 0.45, -k * 0.6, k * 0.4, k * 0.6); g.fillRect(k * 0.05, -k * 0.6, k * 0.4, k * 0.6);
      break;
    }
    case 'pine': { // three tiers of pine
      for (let i = 0; i < 3; i++) {
        const y = -k * 0.75 + i * k * 0.45, wdt = k * (0.45 + i * 0.25);
        g.beginPath(); g.moveTo(0, y - k * 0.2); g.quadraticCurveTo(wdt * 0.5, y, wdt, y + k * 0.25); g.lineTo(-wdt, y + k * 0.25); g.quadraticCurveTo(-wdt * 0.5, y, 0, y - k * 0.2); g.fill();
      }
      g.fillRect(-k * 0.08, k * 0.5, k * 0.16, k * 0.4);
      break;
    }
    case 'plum': { // a five-petal plum blossom
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
        g.beginPath(); g.arc(Math.cos(a) * k * 0.5, Math.sin(a) * k * 0.5, k * 0.38, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = paper; g.beginPath(); g.arc(0, 0, k * 0.22, 0, Math.PI * 2); g.fill();
      g.fillStyle = ink; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + ((i + 0.5) * Math.PI * 2) / 5; g.beginPath(); g.arc(Math.cos(a) * k * 0.15, Math.sin(a) * k * 0.15, k * 0.05, 0, Math.PI * 2); g.fill(); }
      break;
    }
    case 'lantern': { // a round paper lantern
      g.beginPath(); g.ellipse(0, 0, k * 0.55, k * 0.75, 0, 0, Math.PI * 2); g.fill();
      g.fillRect(-k * 0.3, -k * 0.95, k * 0.6, k * 0.2); g.fillRect(-k * 0.3, k * 0.75, k * 0.6, k * 0.2);
      g.strokeStyle = paper; g.lineWidth = s * 0.025;
      for (const yy of [-0.45, -0.15, 0.15, 0.45]) { g.beginPath(); g.moveTo(-k * 0.5 * Math.sqrt(1 - yy * yy), yy * k); g.lineTo(k * 0.5 * Math.sqrt(1 - yy * yy), yy * k); g.stroke(); }
      break;
    }
  }
  g.restore();
}

// ---------- The Seven Views ----------
// The bay from the same headland in every view: far hills, the island, the causeway of stepping
// stones running out to it. At low water the stones show and there's a bare beach in front; at
// high water both are under. The season is in the sky and the motif.
const SEASON_SKY = {
  spring: ['#d9e3e3', '#f2e4dc'], summer: ['#9fc4d8', '#f4e7c4'], autumn: ['#e8c9a0', '#f1dfc0'], winter: ['#c9cfd6', '#e9ecee'],
};
export function drawView(g, w, h, view, { margin = true } = {}) {
  const r = seeded(view.id.length * 7 + view.crest.length);
  washi(g, w, h, { seed: view.id.length + 3 });
  const px = w * 0.07, py = h * 0.07, pw = w - px * 2, ph = h * (margin ? 0.72 : 0.86);
  g.save();
  g.beginPath(); g.rect(px, py, pw, ph); g.clip();
  const night = view.motif === 'fireflies';
  const [top, low] = night ? ['#1d2a48', '#34486e'] : SEASON_SKY[view.season];
  const sky = g.createLinearGradient(0, py, 0, py + ph * 0.55);
  sky.addColorStop(0, top); sky.addColorStop(1, low);
  g.fillStyle = sky; g.fillRect(px, py, pw, ph);
  const horizon = py + ph * 0.46;
  // far hills
  g.fillStyle = night ? '#2c3a52' : view.season === 'winter' ? '#b8c0c8' : '#7f9a8a';
  g.beginPath(); g.moveTo(px, horizon);
  for (let i = 0; i <= 8; i++) g.lineTo(px + (pw * i) / 8, horizon - ph * (0.06 + 0.08 * Math.abs(Math.sin(i * 1.7 + 1))));
  g.lineTo(px + pw, horizon); g.fill();
  if (view.season === 'winter') { // snow on the hilltops
    g.fillStyle = '#ffffff';
    for (let i = 1; i < 8; i++) { const x = px + (pw * i) / 8, y = horizon - ph * (0.06 + 0.08 * Math.abs(Math.sin(i * 1.7 + 1))); g.beginPath(); g.moveTo(x - pw * 0.03, y + ph * 0.025); g.lineTo(x, y); g.lineTo(x + pw * 0.03, y + ph * 0.025); g.fill(); }
  }
  // the sea
  const high = view.tide === 'high';
  g.fillStyle = night ? '#24365a' : PAL.sea;
  g.fillRect(px, horizon, pw, ph);
  g.strokeStyle = 'rgba(240,236,222,0.6)'; g.lineWidth = 2;
  for (let i = 0; i < 14; i++) { const x = px + r() * pw, y = horizon + ph * (0.05 + r() * 0.45); g.beginPath(); g.arc(x, y, 6 + r() * 6, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
  // the island, right of centre, with a little shrine gate
  const ix = px + pw * 0.66, iy = horizon + ph * 0.1;
  g.fillStyle = night ? '#2f4a3a' : '#5f7d55';
  g.beginPath(); g.ellipse(ix, iy, pw * 0.13, ph * 0.06, 0, Math.PI, 0); g.fill();
  g.fillStyle = PAL.red; g.fillRect(ix - pw * 0.02, iy - ph * 0.085, pw * 0.006, ph * 0.05); g.fillRect(ix + pw * 0.015, iy - ph * 0.085, pw * 0.006, ph * 0.05);
  g.fillRect(ix - pw * 0.03, iy - ph * 0.09, pw * 0.06, ph * 0.01);
  // the beach in front (bare at low water)
  const shore = py + ph * (high ? 1.02 : 0.8);
  if (!high) {
    g.fillStyle = PAL.sand;
    g.beginPath(); g.moveTo(px, shore); g.quadraticCurveTo(px + pw * 0.5, shore - ph * 0.06, px + pw, shore + ph * 0.02); g.lineTo(px + pw, py + ph); g.lineTo(px, py + ph); g.fill();
    // the stepping stones of the causeway, out to the island
    for (let i = 0; i < 9; i++) {
      const k = i / 8;
      const x = px + pw * (0.2 + k * 0.44), y = shore - k * (shore - iy - ph * 0.01) - ph * 0.01;
      const sw = pw * (0.045 - k * 0.025), sh = ph * (0.018 - k * 0.008);
      g.fillStyle = PAL.stone; g.strokeStyle = PAL.sumi; g.lineWidth = 2;
      g.beginPath(); g.ellipse(x, y, sw, sh, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    }
  } else {
    // high water: just the tops of two posts where the causeway starts
    g.fillStyle = PAL.sumi;
    g.fillRect(px + pw * 0.18, py + ph * 0.86, pw * 0.01, ph * 0.06);
    g.fillRect(px + pw * 0.24, py + ph * 0.84, pw * 0.01, ph * 0.06);
    g.strokeStyle = 'rgba(240,236,222,0.7)'; g.lineWidth = 2;
    for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(px + pw * (0.1 + i * 0.18), py + ph * 0.93, 10, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
  }
  motif(g, view.motif, px, py, pw, ph, horizon, shore, r);
  g.restore();
  g.strokeStyle = PAL.sumi; g.lineWidth = Math.max(3, w / 160); g.strokeRect(px, py, pw, ph);
  // the title in a cartouche, top right
  const cw = pw * 0.36, ch = ph * 0.1;
  g.fillStyle = PAL.paper; g.fillRect(px + pw - cw - pw * 0.03, py + ph * 0.03, cw, ch);
  g.strokeStyle = PAL.sumi; g.lineWidth = 2; g.strokeRect(px + pw - cw - pw * 0.03, py + ph * 0.03, cw, ch);
  paragraphs(g, [view.title], px + pw - cw - pw * 0.03 + 6, py + ph * 0.03 + 4, cw - 12, ch - 8, { size: Math.round(ch * 0.36), align: 'center', lead: 1.1, weight: 700 });
  if (margin) {
    // the crest in the margin, and the series name
    const cy = py + ph + (h - py - ph) * 0.45;
    drawCrest(g, px + w * 0.08, cy, Math.min(w * 0.13, (h - py - ph) * 0.75), view.crest, { ink: PAL.red });
    write(g, 'Eight Views of Kasumi Bay', px + w * 0.18, cy - h * 0.012, { size: Math.round(w * 0.04), weight: 700 });
    write(g, `crest: ${CREST_NAMES[view.crest]}`, px + w * 0.18, cy + h * 0.035, { size: Math.round(w * 0.034), color: PAL.faint });
    g.fillStyle = PAL.red; g.fillRect(px + pw - w * 0.08, cy - w * 0.04, w * 0.08, w * 0.08);
    write(g, '汐', px + pw - w * 0.04, cy + w * 0.002, { size: Math.round(w * 0.06), color: PAL.paper, align: 'center', base: 'middle', weight: 800 });
  }
}
function motif(g, kind, px, py, pw, ph, horizon, shore, r) {
  g.save();
  switch (kind) {
    case 'geese': { // a skein of geese and red maple-tinted hills
      g.strokeStyle = PAL.sumi; g.lineWidth = 3;
      for (let i = 0; i < 9; i++) {
        const x = px + pw * (0.25 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.04 + i * 0.01), y = py + ph * (0.14 + Math.ceil(i / 2) * 0.03);
        g.beginPath(); g.moveTo(x - 12, y - 5); g.lineTo(x, y); g.lineTo(x + 12, y - 5); g.stroke();
      }
      g.fillStyle = '#c5683a';
      g.beginPath(); g.ellipse(px + pw * 0.1, horizon - ph * 0.04, pw * 0.12, ph * 0.04, 0, Math.PI, 0); g.fill();
      break;
    }
    case 'diggers': { // a blazing sun and clam-diggers bent over on the sand
      g.fillStyle = PAL.red; g.beginPath(); g.arc(px + pw * 0.22, py + ph * 0.17, ph * 0.08, 0, Math.PI * 2); g.fill();
      for (let i = 0; i < 4; i++) {
        const x = px + pw * (0.3 + i * 0.17), y = shore + ph * 0.09 + (i % 2) * ph * 0.03;
        g.fillStyle = [PAL.indigo, PAL.red, PAL.indigo, PAL.ochre][i];
        g.beginPath(); g.ellipse(x, y, pw * 0.022, ph * 0.03, 0.9, 0, Math.PI * 2); g.fill();
        g.fillStyle = PAL.ochre; g.beginPath(); g.moveTo(x - pw * 0.03, y - ph * 0.035); g.lineTo(x + pw * 0.03, y - ph * 0.035); g.lineTo(x + pw * 0.005, y - ph * 0.06); g.fill(); // straw hat
        g.strokeStyle = PAL.sumi; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + ph * 0.02); g.lineTo(x - pw * 0.01, y + ph * 0.06); g.moveTo(x + pw * 0.01, y + ph * 0.02); g.lineTo(x + pw * 0.015, y + ph * 0.06); g.stroke();
        g.fillStyle = PAL.woodPale; g.fillRect(x + pw * 0.025, y + ph * 0.03, pw * 0.02, ph * 0.025); // basket
      }
      break;
    }
    case 'snow': { // snow falling, snow on the stones and beach
      g.fillStyle = '#ffffff';
      for (let i = 0; i < 160; i++) { g.beginPath(); g.arc(px + r() * pw, py + r() * ph, 1.5 + r() * 2.5, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(px, shore + ph * 0.02, pw, ph);
      break;
    }
    case 'blossom': { // cherry branches across the top and boats on the high water
      branch(g, px, py + ph * 0.1, pw * 0.5, PAL.pink, r);
      for (let i = 0; i < 3; i++) {
        const x = px + pw * (0.2 + i * 0.22), y = horizon + ph * (0.2 + (i % 2) * 0.12);
        g.fillStyle = PAL.woodDark; g.beginPath(); g.moveTo(x - pw * 0.05, y); g.lineTo(x + pw * 0.05, y); g.lineTo(x + pw * 0.035, y + ph * 0.025); g.lineTo(x - pw * 0.035, y + ph * 0.025); g.fill();
        g.fillStyle = PAL.pink; g.fillRect(x - pw * 0.015, y - ph * 0.05, pw * 0.03, ph * 0.05);
      }
      g.fillStyle = PAL.pink; for (let i = 0; i < 30; i++) { g.beginPath(); g.ellipse(px + r() * pw, py + r() * ph, 4, 2.5, r() * 3, 0, Math.PI * 2); g.fill(); }
      break;
    }
    case 'maples': { // red maple branches over the causeway
      branch(g, px + pw, py + ph * 0.08, -pw * 0.55, '#c8402a', r, true);
      g.fillStyle = '#c8402a';
      for (let i = 0; i < 18; i++) leaf(g, px + r() * pw, py + ph * (0.5 + r() * 0.45), 7, r() * 6);
      break;
    }
    case 'fireflies': { // night, fireflies over the water gate
      g.fillStyle = '#f4f0dc'; g.beginPath(); g.arc(px + pw * 0.15, py + ph * 0.16, ph * 0.05, 0, Math.PI * 2); g.fill();
      g.fillStyle = PAL.red; // a water gate (torii) standing in the high water
      const gx = px + pw * 0.38, gy = horizon + ph * 0.32;
      g.fillRect(gx - pw * 0.06, gy - ph * 0.22, pw * 0.014, ph * 0.22); g.fillRect(gx + pw * 0.046, gy - ph * 0.22, pw * 0.014, ph * 0.22);
      g.fillRect(gx - pw * 0.085, gy - ph * 0.24, pw * 0.17, ph * 0.02); g.fillRect(gx - pw * 0.065, gy - ph * 0.19, pw * 0.13, ph * 0.012);
      for (let i = 0; i < 40; i++) {
        const x = px + r() * pw, y = py + ph * (0.3 + r() * 0.6);
        g.fillStyle = 'rgba(240,230,120,0.25)'; g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#f6e88a'; g.beginPath(); g.arc(x, y, 2.5, 0, Math.PI * 2); g.fill();
      }
      break;
    }
    case 'rain': { // slanting rain, a pine on the spit, falling cherry petals
      g.fillStyle = '#4c6b4f';
      const tx = px + pw * 0.12, ty = horizon + ph * 0.05;
      for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(tx + i * pw * 0.03, ty - ph * (0.12 + i * 0.07), pw * (0.08 - i * 0.015), ph * 0.03, -0.2, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = PAL.woodDark; g.fillRect(tx, ty - ph * 0.12, pw * 0.012, ph * 0.14);
      g.fillStyle = PAL.pink; for (let i = 0; i < 24; i++) { g.beginPath(); g.ellipse(px + r() * pw, py + r() * ph, 4, 2.5, r() * 3, 0, Math.PI * 2); g.fill(); }
      g.strokeStyle = 'rgba(35,32,28,0.45)'; g.lineWidth = 1.5;
      for (let i = 0; i < 140; i++) { const x = px + r() * pw * 1.2, y = py + r() * ph; g.beginPath(); g.moveTo(x, y); g.lineTo(x - pw * 0.03, y + ph * 0.09); g.stroke(); }
      break;
    }
  }
  g.restore();
}
function branch(g, x, y, len, color, r, down = false) {
  g.strokeStyle = PAL.sumi; g.lineWidth = 7; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + len * 0.5, y + (down ? 40 : -10), x + len, y + 30); g.stroke();
  g.fillStyle = color;
  for (let i = 0; i < 22; i++) {
    const k = r(), bx = x + len * k, by = y + 10 + Math.sin(k * 3) * 14 + (r() - 0.5) * 34;
    if (color === PAL.pink) { for (let j = 0; j < 5; j++) { const a = (j * Math.PI * 2) / 5; g.beginPath(); g.arc(bx + Math.cos(a) * 5, by + Math.sin(a) * 5, 4, 0, Math.PI * 2); g.fill(); } } else leaf(g, bx, by, 9, r() * 6);
  }
}
function leaf(g, x, y, s, a) {
  g.save(); g.translate(x, y); g.rotate(a); g.beginPath();
  for (let i = 0; i < 5; i++) { const t = -Math.PI / 2 + (i - 2) * 0.55; g.lineTo(Math.cos(t) * s, Math.sin(t) * s); g.lineTo(Math.cos(t + 0.27) * s * 0.45, Math.sin(t + 0.27) * s * 0.45); }
  g.lineTo(0, s * 0.4); g.closePath(); g.fill(); g.restore();
}

// ---------- The Eighth View (the design) ----------
// Where things are in the design, as fractions of its box. Lanterns spread on the water.
const LANTERN_SPOTS = [[0.14, 0.72], [0.3, 0.8], [0.45, 0.68], [0.56, 0.86], [0.68, 0.74], [0.38, 0.92]];
export const DESIGN = { horizon: 0.55 };
// The design's outline: moon, horizon, the Tide-House on stilts, lanterns, a boat. `variant`
// changes it (six lanterns, the boat sailing right); `mirrored` draws it backwards.
export function drawDesign(g, x, y, w, h, { mirrored = false, lanterns = SKETCH.lanterns, boat = SKETCH.boat, color = PAL.sumi, width = 3, fill = null } = {}) {
  g.save();
  g.translate(x, y);
  if (mirrored) { g.translate(w, 0); g.scale(-1, 1); }
  g.strokeStyle = color; g.lineWidth = width; g.lineJoin = 'round'; g.lineCap = 'round';
  const H = h * DESIGN.horizon;
  // moon, top left
  g.beginPath(); g.arc(w * 0.2, h * 0.2, h * 0.1, 0, Math.PI * 2); g.stroke();
  // far hills and horizon
  g.beginPath(); g.moveTo(0, H); g.lineTo(w * 0.08, H - h * 0.05); g.lineTo(w * 0.2, H - h * 0.02); g.lineTo(w * 0.34, H - h * 0.08); g.lineTo(w * 0.48, H); g.lineTo(w, H); g.stroke();
  // the Tide-House on stilts at the right
  const hx = w * 0.76, hw = w * 0.2, hy = H - h * 0.12;
  g.strokeRect(hx, hy, hw, h * 0.1);
  g.beginPath(); g.moveTo(hx - w * 0.02, hy); g.lineTo(hx + hw / 2, hy - h * 0.09); g.lineTo(hx + hw + w * 0.02, hy); g.stroke();
  for (let i = 0; i < 4; i++) { const sx = hx + (hw * (i + 0.5)) / 4; g.beginPath(); g.moveTo(sx, hy + h * 0.1); g.lineTo(sx, H + h * 0.12); g.stroke(); }
  g.beginPath(); g.arc(hx + hw * 0.5, hy + h * 0.05, h * 0.025, 0, Math.PI * 2); g.stroke(); // its round moon window
  // waves
  for (let i = 0; i < 6; i++) { const wx = w * (0.08 + i * 0.15), wy = H + h * (0.1 + (i % 3) * 0.1); g.beginPath(); g.arc(wx, wy, w * 0.025, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
  // lanterns
  for (let i = 0; i < lanterns; i++) {
    const [lx, ly] = LANTERN_SPOTS[i];
    if (fill) { g.fillStyle = fill; g.fillRect(w * lx - w * 0.018, h * ly - h * 0.035, w * 0.036, h * 0.05); }
    g.strokeRect(w * lx - w * 0.018, h * ly - h * 0.035, w * 0.036, h * 0.05);
    g.beginPath(); g.moveTo(w * lx - w * 0.025, h * ly + h * 0.02); g.lineTo(w * lx + w * 0.025, h * ly + h * 0.02); g.stroke();
  }
  // a little boat, its sail and bow toward `boat`
  const bx = w * 0.33, by = H + h * 0.2, dir = boat === 'left' ? -1 : 1;
  g.beginPath(); g.moveTo(bx - w * 0.06 * dir, by); g.lineTo(bx + w * 0.08 * dir, by); g.lineTo(bx + w * 0.05 * dir, by + h * 0.04); g.lineTo(bx - w * 0.05 * dir, by + h * 0.04); g.closePath(); g.stroke();
  g.beginPath(); g.moveTo(bx + w * 0.08 * dir, by); g.lineTo(bx + w * 0.11 * dir, by - h * 0.025); g.stroke(); // the bow
  g.beginPath(); g.moveTo(bx, by); g.lineTo(bx, by - h * 0.14); g.lineTo(bx + w * 0.07 * dir, by - h * 0.03); g.closePath(); g.stroke();
  g.restore();
}
// The parts of the picture each colour block is raised in (in design coordinates)
function region(g, part, x, y, w, h, lanterns = SKETCH.lanterns) {
  const H = h * DESIGN.horizon;
  g.beginPath();
  if (part === 'sky') g.rect(x, y, w, H);
  if (part === 'sea') g.rect(x, y + H, w, h - H);
  if (part === 'lanterns') for (let i = 0; i < lanterns; i++) { const [lx, ly] = LANTERN_SPOTS[i]; g.rect(x + w * lx - w * 0.018, y + h * ly - h * 0.035, w * 0.036, h * 0.05); }
}
// The print as it's made: the layers so far, each laid down over the last (the colours mix where
// they overlap, as inks do). damp: darker paper. Used for the sheet, painting B and the ending.
export function drawPrint(g, w, h, { layers = [], damp = false, seal = false, names = '', margin = 0.06 } = {}) {
  washi(g, w, h, { seed: 31, color: damp ? '#ddd2b8' : PAL.paper });
  const x = w * margin, y = h * margin, pw = w - x * 2, ph = h - y * 2;
  g.save();
  g.beginPath(); g.rect(x, y, pw, ph); g.clip();
  // Each part takes the colour of the inks laid on it: one ink is its own colour, two mix as the
  // pigment chart says (anything else is mud)
  const colours = layers.filter(([b]) => COLOUR_BLOCKS[b]);
  for (const part of ['sky', 'sea', 'lanterns']) {
    const inks = colours.filter(([b]) => COLOUR_BLOCKS[b].includes(part)).map(([, pig]) => pig);
    if (!inks.length) continue;
    const mixed = inks.length === 2 ? mixOf(...inks) : null;
    g.fillStyle = inks.length === 1 ? PIGMENTS[inks[0]]?.colour ?? '#888' : mixed ? COLOUR_HEX[mixed] : '#5a4a3a';
    g.globalAlpha = inks.length === 1 ? 0.8 : 1;
    region(g, part, x, y, pw, ph); g.fill();
  }
  g.globalAlpha = 1;
  if (layers.length) drawDesign(g, x, y, pw, ph, { width: Math.max(2, w / 220) });
  g.restore();
  if (layers.length) { g.strokeStyle = PAL.sumi; g.lineWidth = Math.max(2, w / 200); g.strokeRect(x, y, pw, ph); }
  if (names) {
    const cw = pw * 0.36, ch = ph * 0.14;
    g.fillStyle = PAL.paper; g.fillRect(x + pw * 0.03, y + ph * 0.83, cw, ch);
    g.strokeStyle = PAL.sumi; g.lineWidth = 2; g.strokeRect(x + pw * 0.03, y + ph * 0.83, cw, ch);
    paragraphs(g, ['Lanterns at the Turning Tide', names], x + pw * 0.03 + 6, y + ph * 0.83 + 4, cw - 12, ch - 8, { size: Math.round(ch * 0.26), align: 'center', lead: 1.1, gap: 0.2, weight: 700 });
  }
  if (seal) {
    const s = Math.min(w, h) * 0.11;
    g.fillStyle = PAL.red; g.globalAlpha = 0.9; g.fillRect(x + pw - s * 1.3, y + ph - s * 1.3, s, s); g.globalAlpha = 1;
    seigaihaIn(g, x + pw - s * 1.3, y + ph - s * 1.3, s);
  }
}
function seigaihaIn(g, x, y, s) {
  g.strokeStyle = PAL.paper; g.lineWidth = Math.max(1.5, s / 20);
  for (const [dx, dy] of [[0.3, 0.7], [0.7, 0.7], [0.5, 0.45]]) for (let k = 1; k <= 3; k++) { g.beginPath(); g.arc(x + s * dx, y + s * dy, (s * 0.2 * k) / 3, Math.PI, 0); g.stroke(); }
}
// The colours the finished print should have (painting B), flat
export function drawNightPainting(g, w, h) {
  washi(g, w, h, { seed: 32 });
  const x = w * 0.04, y = h * 0.05, pw = w - x * 2, ph = h - y * 2;
  g.save(); g.beginPath(); g.rect(x, y, pw, ph); g.clip();
  const c = (k) => COLOUR_HEX[DESIGN_COLOURS[k]];
  region(g, 'sky', x, y, pw, ph); g.fillStyle = c('sky'); g.fill();
  region(g, 'sea', x, y, pw, ph); g.fillStyle = c('sea'); g.fill();
  region(g, 'lanterns', x, y, pw, ph); g.fillStyle = c('lanterns'); g.fill();
  drawDesign(g, x, y, pw, ph, { width: Math.max(3, w / 300), fill: c('lanterns') });
  g.restore();
  g.strokeStyle = PAL.sumi; g.lineWidth = 5; g.strokeRect(x, y, pw, ph);
}

// ---------- The key blocks and colour blocks ----------
// A block's carved face: the wood cut away, the lines left standing (and inked, if they are)
export function drawKeyBlock(g, w, h, id, { ink = null } = {}) {
  const b = KEY_BLOCKS[id];
  drawWood(g, w, h, { seed: 40 + id.length, base: '#b88a58', line: '#9c7244', wave: 1.5 });
  g.fillStyle = 'rgba(80,50,25,0.22)'; g.fillRect(w * 0.05, h * 0.06, w * 0.9, h * 0.88); // cut-away ground
  const variant = { lanterns: b.design === 'six-lanterns' ? 6 : SKETCH.lanterns, boat: b.design === 'boat-right' ? (SKETCH.boat === 'left' ? 'right' : 'left') : SKETCH.boat };
  // the lines a block prints come out mirrored; carved mirrored means the block shows it backwards
  drawDesign(g, w * 0.05, h * 0.06, w * 0.9, h * 0.88, { mirrored: b.mirrored, ...variant, color: ink ? PIGMENTS[ink].colour : '#e2c193', width: Math.max(3, w / 90) });
  g.strokeStyle = PAL.sumi; g.lineWidth = Math.max(3, w / 80); g.strokeRect(2, 2, w - 4, h - 4);
  // the block's number, inked on its edge (written the right way round)
  const n = id.slice(-1);
  g.fillStyle = PAL.paper; g.fillRect(w * 0.88, h * 0.02, w * 0.1, h * 0.14);
  g.strokeStyle = PAL.sumi; g.lineWidth = 2; g.strokeRect(w * 0.88, h * 0.02, w * 0.1, h * 0.14);
  write(g, n, w * 0.93, h * 0.095, { size: Math.round(h * 0.11), align: 'center', base: 'middle', weight: 800 });
}
const BLOCK_LABEL = { cloud: 'Cloud', wave: 'Wave', lamp: 'Lamp' };
export function drawColourBlock(g, w, h, id, { ink = null } = {}) {
  drawWood(g, w, h, { seed: 50 + id.length, base: '#b88a58', line: '#9c7244', wave: 1.5 });
  const x = w * 0.05, y = h * 0.06, pw = w * 0.9, ph = h * 0.88;
  g.fillStyle = 'rgba(80,50,25,0.3)'; g.fillRect(x, y, pw, ph);
  // the raised parts (carved backwards, so mirrored)
  g.save(); g.translate(x + pw, y); g.scale(-1, 1);
  for (const part of COLOUR_BLOCKS[id]) { region(g, part, 0, 0, pw, ph); g.fillStyle = ink ? PIGMENTS[ink].colour : '#d8b47e'; g.fill(); g.strokeStyle = PAL.sumi; g.lineWidth = 2; g.stroke(); }
  g.restore();
  g.strokeStyle = PAL.sumi; g.lineWidth = Math.max(3, w / 80); g.strokeRect(2, 2, w - 4, h - 4);
  g.fillStyle = PAL.paper; g.fillRect(w * 0.03, h * 0.02, w * 0.3, h * 0.14);
  g.strokeStyle = PAL.sumi; g.lineWidth = 2; g.strokeRect(w * 0.03, h * 0.02, w * 0.3, h * 0.14);
  write(g, BLOCK_LABEL[id], w * 0.18, h * 0.095, { size: Math.round(h * 0.1), align: 'center', base: 'middle', weight: 800, max: w * 0.27 });
}
// What the bronze mirror shows: the block's face, flipped
export function drawMirrored(g, w, h, draw) {
  g.save(); g.translate(w, 0); g.scale(-1, 1); draw(g, w, h); g.restore();
  // a bronze tint and a round rim
  g.globalCompositeOperation = 'multiply'; g.fillStyle = '#e8c890'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
}

// ---------- Papers ----------
export function drawLetter(g, w, h) {
  washi(g, w, h, { seed: 5 });
  frame(g, w, h, { inset: w * 0.04, width: 3 });
  write(g, 'To my apprentices', w * 0.09, h * 0.12, { size: Math.round(w * 0.055), weight: 800 });
  paragraphs(g, STORY.letter, w * 0.09, h * 0.17, w * 0.82, h * 0.68, { size: Math.round(w * 0.042) });
  g.fillStyle = PAL.red; g.fillRect(w * 0.78, h * 0.85, w * 0.1, w * 0.1);
  write(g, '楓', w * 0.83, h * 0.85 + w * 0.05, { size: Math.round(w * 0.075), color: PAL.paper, align: 'center', base: 'middle', weight: 800 });
}
export function drawTag(g, w, h, text, { seed = 7 } = {}) {
  washi(g, w, h, { seed, fibres: 60 });
  g.strokeStyle = PAL.sumi; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8);
  g.fillStyle = PAL.red; g.beginPath(); g.arc(w * 0.08, h / 2, Math.min(w, h) * 0.06, 0, Math.PI * 2); g.fill();
  paragraphs(g, [text], w * 0.16, h * 0.12, w * 0.78, h * 0.76, { size: Math.round(h * 0.2), weight: 700 });
}
export function drawSign(g, w, h, text, { bg = PAL.indigo, fg = PAL.paper } = {}) {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = PAL.sumi; g.lineWidth = Math.max(4, h / 14); g.strokeRect(0, 0, w, h);
  write(g, text, w / 2, h / 2 + h * 0.03, { size: Math.round(h * 0.5), color: fg, align: 'center', base: 'middle', weight: 800, max: w * 0.9 });
}
// The pigment chart: how blocks are carved, the three mixes, the order, damp paper
export function drawChart(g, w, h) {
  washi(g, w, h, { seed: 8 });
  frame(g, w, h, { inset: w * 0.025, width: 4 });
  write(g, 'The Pigment Chart of the Tide-House', w / 2, h * 0.09, { size: Math.round(h * 0.05), align: 'center', weight: 800, max: w * 0.9 });
  // 1. carved backwards: a little block and its print
  const y1 = h * 0.15, bw = w * 0.15, bh = h * 0.17;
  g.fillStyle = '#b88a58'; g.fillRect(w * 0.06, y1, bw, bh);
  write(g, 'F', w * 0.06 + bw / 2, y1 + bh / 2, { size: Math.round(bh * 0.7), align: 'center', base: 'middle', weight: 800, color: '#e2c193' });
  g.save(); g.translate(w * 0.06 + bw / 2, y1 + bh / 2); g.scale(-1, 1);
  g.restore();
  // (the F on the block is backwards)
  g.fillStyle = '#b88a58'; g.fillRect(w * 0.06, y1, bw, bh);
  g.save(); g.translate(w * 0.06 + bw / 2, y1 + bh / 2); g.scale(-1, 1);
  write(g, 'F', 0, 0, { size: Math.round(bh * 0.7), align: 'center', base: 'middle', weight: 800, color: '#e2c193' });
  g.restore();
  g.strokeStyle = PAL.sumi; g.lineWidth = 3; g.strokeRect(w * 0.06, y1, bw, bh);
  write(g, '→', w * 0.06 + bw + w * 0.035, y1 + bh / 2, { size: Math.round(bh * 0.4), align: 'center', base: 'middle' });
  g.fillStyle = PAL.paper; g.fillRect(w * 0.06 + bw + w * 0.07, y1, bw, bh); g.strokeRect(w * 0.06 + bw + w * 0.07, y1, bw, bh);
  write(g, 'F', w * 0.06 + bw * 1.5 + w * 0.07, y1 + bh / 2, { size: Math.round(bh * 0.7), align: 'center', base: 'middle', weight: 800 });
  paragraphs(g, [STORY.chart[0]], w * 0.48, y1, w * 0.46, bh, { size: Math.round(h * 0.034), weight: 700 });
  // 2. the mixes: swatch over swatch = result
  const rows = [['yellow', 'vermilion', 'orange'], ['vermilion', 'indigo', 'purple'], ['yellow', 'indigo', 'green']];
  const sy = h * 0.37, sh = h * 0.075, sw = w * 0.09;
  rows.forEach(([top, under, out], i) => {
    const yy = sy + i * (sh + h * 0.025);
    const sx = w * 0.06;
    g.fillStyle = PIGMENTS[top].colour; g.fillRect(sx, yy, sw, sh);
    write(g, 'over', sx + sw + w * 0.04, yy + sh / 2, { size: Math.round(sh * 0.4), align: 'center', base: 'middle' });
    g.fillStyle = PIGMENTS[under].colour; g.fillRect(sx + sw + w * 0.08, yy, sw, sh);
    write(g, '=', sx + sw * 2 + w * 0.11, yy + sh / 2, { size: Math.round(sh * 0.6), align: 'center', base: 'middle' });
    g.fillStyle = COLOUR_HEX[out]; g.fillRect(sx + sw * 2 + w * 0.14, yy, sw, sh);
    g.strokeStyle = PAL.sumi; g.lineWidth = 2;
    for (const k of [0, 1, 2]) g.strokeRect(sx + k * (sw + w * 0.07) + (k === 2 ? w * 0.0 : 0) + (k === 1 ? w * 0.01 : 0) + (k === 2 ? w * 0.0 : 0), yy, 0, 0);
    g.strokeRect(sx, yy, sw, sh); g.strokeRect(sx + sw + w * 0.08, yy, sw, sh); g.strokeRect(sx + sw * 2 + w * 0.14, yy, sw, sh);
    write(g, STORY.chart[i + 1], w * 0.5, yy + sh / 2, { size: Math.round(h * 0.034), base: 'middle', weight: 700, max: w * 0.45 });
  });
  paragraphs(g, STORY.chart.slice(4), w * 0.06, h * 0.69, w * 0.88, h * 0.26, { size: Math.round(h * 0.036), gap: 0.35 });
}
// The design sketch, hung as a scroll in the alcove
export function drawSketch(g, w, h) {
  washi(g, w, h, { seed: 9 });
  g.fillStyle = PAL.indigo; g.fillRect(0, 0, w, h * 0.06); g.fillRect(0, h * 0.94, w, h * 0.06);
  write(g, 'The Eighth View · design', w / 2, h * 0.12, { size: Math.round(w * 0.06), align: 'center', weight: 800, max: w * 0.9 });
  const x = w * 0.08, y = h * 0.16, pw = w * 0.84, ph = pw * 0.7;
  g.strokeStyle = PAL.faint; g.lineWidth = 2; g.strokeRect(x, y, pw, ph);
  drawDesign(g, x, y, pw, ph, { width: Math.max(2, w / 200) });
  paragraphs(g, [
    'Moon high, on the left. The Tide-House on its stilts, on the right.',
    `${SKETCH.lanterns} lanterns on the water. A little boat sailing ${SKETCH.boat}.`,
    'Sky purple, sea green, lanterns orange: see the screen.',
  ], x, y + ph + h * 0.03, pw, h * 0.92 - (y + ph + h * 0.03), { size: Math.round(w * 0.045) });
}
// The three paintings on the screen, each across all six panels
export function drawDayPainting(g, w, h) {
  // the bay by day, with the four bells named round it
  washi(g, w, h, { seed: 33 });
  const x = w * 0.04, y = h * 0.05, pw = w - x * 2, ph = h - y * 2;
  g.save(); g.beginPath(); g.rect(x, y, pw, ph); g.clip();
  const sky = g.createLinearGradient(0, y, 0, y + ph * 0.5); sky.addColorStop(0, '#9fc4d8'); sky.addColorStop(1, '#f1e6cc');
  g.fillStyle = sky; g.fillRect(x, y, pw, ph);
  g.fillStyle = PAL.sea; g.fillRect(x, y + ph * 0.45, pw, ph);
  g.fillStyle = '#7f9a8a';
  g.beginPath(); g.moveTo(x, y + ph * 0.45); for (let i = 0; i <= 12; i++) g.lineTo(x + (pw * i) / 12, y + ph * (0.45 - 0.05 - 0.06 * Math.abs(Math.sin(i * 1.3)))); g.lineTo(x + pw, y + ph * 0.45); g.fill();
  g.restore();
  g.strokeStyle = PAL.sumi; g.lineWidth = 5; g.strokeRect(x, y, pw, ph);
  // the four bells round the bay (painted as if you stood in the house, turning round)
  BELLS.forEach((bell, i) => {
    const cx = x + pw * (0.125 + i * 0.25), cy = y + ph * 0.42;
    drawBellTower(g, cx, cy, ph * 0.3, bell);
    g.fillStyle = PAL.paper; g.fillRect(cx - pw * 0.1, y + ph * 0.62, pw * 0.2, ph * 0.22);
    g.strokeStyle = PAL.sumi; g.lineWidth = 3; g.strokeRect(cx - pw * 0.1, y + ph * 0.62, pw * 0.2, ph * 0.22);
    paragraphs(g, [cap(BELL_NAMES[bell]), `to the ${BELL_DIRS[bell]}`], cx - pw * 0.095, y + ph * 0.64, pw * 0.19, ph * 0.18, { size: Math.round(ph * 0.06), align: 'center', weight: 700, gap: 0.1, lead: 1.15 });
  });
}
const cap = (s) => s[0].toUpperCase() + s.slice(1);
// A little picture of each tower (also on Kaede's box)
export function drawBellTower(g, cx, base, s, bell) {
  g.save(); g.translate(cx, base);
  g.fillStyle = PAL.sumi; g.strokeStyle = PAL.sumi; g.lineWidth = Math.max(2, s / 30);
  switch (bell) {
    case 'lighthouse':
      g.fillStyle = PAL.paper; g.beginPath(); g.moveTo(-s * 0.12, 0); g.lineTo(-s * 0.07, -s * 0.75); g.lineTo(s * 0.07, -s * 0.75); g.lineTo(s * 0.12, 0); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = PAL.red; for (const k of [0.2, 0.45]) g.fillRect(-s * 0.11 + k * s * 0.05, -s * (k + 0.1), s * 0.22 - k * s * 0.1, s * 0.1);
      g.fillStyle = PAL.ochre; g.fillRect(-s * 0.08, -s * 0.92, s * 0.16, s * 0.17); g.strokeRect(-s * 0.08, -s * 0.92, s * 0.16, s * 0.17);
      g.fillStyle = PAL.sumi; g.beginPath(); g.moveTo(-s * 0.1, -s * 0.92); g.lineTo(0, -s); g.lineTo(s * 0.1, -s * 0.92); g.fill();
      break;
    case 'temple':
      g.fillStyle = '#5f7d55'; g.beginPath(); g.ellipse(0, 0, s * 0.4, s * 0.18, 0, Math.PI, 0); g.fill();
      g.fillStyle = PAL.red; g.fillRect(-s * 0.12, -s * 0.55, s * 0.24, s * 0.4); g.strokeRect(-s * 0.12, -s * 0.55, s * 0.24, s * 0.4);
      g.fillStyle = PAL.sumi;
      for (const [yy, ww] of [[-0.55, 0.26], [-0.75, 0.2]]) { g.beginPath(); g.moveTo(-s * ww, s * yy); g.lineTo(0, s * (yy - 0.15)); g.lineTo(s * ww, s * yy); g.fill(); }
      g.fillRect(-s * 0.06, -s * 0.75, s * 0.12, s * 0.2);
      break;
    case 'harbour':
      g.fillStyle = PAL.woodDark; g.fillRect(-s * 0.35, -s * 0.12, s * 0.7, s * 0.12); g.strokeRect(-s * 0.35, -s * 0.12, s * 0.7, s * 0.12);
      g.fillRect(-s * 0.03, -s * 0.7, s * 0.06, s * 0.6);
      g.fillStyle = PAL.paper; g.fillRect(-s * 0.15, -s * 0.66, s * 0.3, s * 0.18); g.strokeRect(-s * 0.15, -s * 0.66, s * 0.3, s * 0.18);
      g.fillStyle = PAL.ochre; g.beginPath(); g.arc(0, -s * 0.75, s * 0.06, 0, Math.PI * 2); g.fill(); g.stroke();
      break;
    case 'pine':
      g.fillStyle = PAL.sand; g.beginPath(); g.ellipse(0, 0, s * 0.42, s * 0.1, 0, Math.PI, 0); g.fill();
      g.fillStyle = PAL.woodDark; g.beginPath(); g.moveTo(-s * 0.03, 0); g.quadraticCurveTo(s * 0.1, -s * 0.4, -s * 0.05, -s * 0.75); g.lineTo(s * 0.02, -s * 0.75); g.quadraticCurveTo(s * 0.16, -s * 0.4, s * 0.04, 0); g.fill();
      g.fillStyle = '#3f6a46';
      for (const [dx, dy, r] of [[-0.18, -0.62, 0.2], [0.14, -0.72, 0.17], [-0.02, -0.86, 0.15], [0.2, -0.5, 0.14]]) { g.beginPath(); g.ellipse(s * dx, s * dy, s * r, s * r * 0.4, 0, 0, Math.PI * 2); g.fill(); g.stroke(); }
      g.fillStyle = PAL.ochre; g.fillRect(-s * 0.04, -s * 0.38, s * 0.08, s * 0.1);
      break;
  }
  g.restore();
}
// Painting C: the Print Room, with the shelf of eight jars and a little key on the indigo one
export function drawRoomPainting(g, w, h) {
  washi(g, w, h, { seed: 34 });
  const x = w * 0.04, y = h * 0.05, pw = w - x * 2, ph = h - y * 2;
  g.save(); g.beginPath(); g.rect(x, y, pw, ph); g.clip();
  // wall and floor
  g.fillStyle = '#e8dcc0'; g.fillRect(x, y, pw, ph);
  g.save(); g.translate(x, y + ph * 0.55); seigaiha(g, pw, ph * 0.1, { r: 18, ink: PAL.pale, paper: '#e8dcc0', rings: 3 }); g.restore();
  g.fillStyle = PAL.woodPale; g.fillRect(x, y + ph * 0.65, pw, ph * 0.35);
  g.strokeStyle = PAL.woodDark; g.lineWidth = 2; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(x, y + ph * (0.65 + i * 0.06)); g.lineTo(x + pw, y + ph * (0.65 + i * 0.06)); g.stroke(); }
  // the moon window
  g.fillStyle = '#f4e0b0'; g.beginPath(); g.arc(x + pw * 0.86, y + ph * 0.3, ph * 0.18, 0, Math.PI * 2); g.fill(); g.lineWidth = 5; g.strokeStyle = PAL.sumi; g.stroke();
  // the shelf of jars
  const sx = x + pw * 0.06, sw = pw * 0.62, sy = y + ph * 0.42;
  g.fillStyle = PAL.wood; g.fillRect(sx, sy, sw, ph * 0.035); g.strokeRect(sx, sy, sw, ph * 0.035);
  PIGMENT_IDS.forEach((id, i) => {
    const jx = sx + (sw * (i + 0.5)) / PIGMENT_IDS.length, jw = sw * 0.075, jh = ph * 0.17;
    g.fillStyle = PIGMENTS[id].colour;
    g.beginPath(); g.moveTo(jx - jw / 2, sy); g.lineTo(jx - jw / 2, sy - jh * 0.8); g.quadraticCurveTo(jx - jw / 2, sy - jh, jx, sy - jh); g.quadraticCurveTo(jx + jw / 2, sy - jh, jx + jw / 2, sy - jh * 0.8); g.lineTo(jx + jw / 2, sy); g.closePath(); g.fill();
    g.lineWidth = 3; g.strokeStyle = PAL.sumi; g.stroke();
    if (id === 'indigo') { // a little brass key painted on it
      g.strokeStyle = '#e8c35a'; g.lineWidth = 5;
      g.beginPath(); g.arc(jx, sy - jh * 0.6, jw * 0.16, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(jx, sy - jh * 0.48); g.lineTo(jx, sy - jh * 0.15); g.moveTo(jx, sy - jh * 0.22); g.lineTo(jx + jw * 0.18, sy - jh * 0.22); g.moveTo(jx, sy - jh * 0.3); g.lineTo(jx + jw * 0.14, sy - jh * 0.3); g.stroke();
    }
  });
  // the press, the inking table
  g.fillStyle = PAL.woodDark; g.fillRect(x + pw * 0.2, y + ph * 0.72, pw * 0.3, ph * 0.08); g.strokeRect(x + pw * 0.2, y + ph * 0.72, pw * 0.3, ph * 0.08);
  g.fillStyle = PAL.paper; g.fillRect(x + pw * 0.27, y + ph * 0.7, pw * 0.14, ph * 0.03);
  g.fillStyle = PAL.wood; g.fillRect(x + pw * 0.62, y + ph * 0.7, pw * 0.2, ph * 0.06); g.strokeRect(x + pw * 0.62, y + ph * 0.7, pw * 0.2, ph * 0.06);
  g.restore();
  g.strokeStyle = PAL.sumi; g.lineWidth = 5; g.strokeRect(x, y, pw, ph);
  write(g, 'The Tide-House', x + pw * 0.04, y + ph * 0.1, { size: Math.round(ph * 0.07), weight: 800 });
}
// One panel's slice of a painting (panel i of n), drawn into a box
// (each painting is drawn once, whole, on a canvas of its own, and the slices copied from it)
const paintings = new Map();
export function slice(g, x, y, w, h, i, n, draw) {
  const W = Math.round(w * n), H = Math.round(h), key = draw;
  let c = paintings.get(key);
  if (!c || c.width !== W || c.height !== H || c.stale) {
    c = document.createElement('canvas');
    c.width = W; c.height = H;
    draw(c.getContext('2d'), W, H);
    paintings.set(key, c);
    // draw it again once the fonts are in
    fontsReady.then(() => { c.stale = true; });
  }
  g.drawImage(c, (W * i) / n, 0, W / n, H, x, y, w, h);
}
// The tide pillar: eight marks cut into a post
export function drawPillar(g, w, h) {
  drawWood(g, w, h, { seed: 60, base: '#8a6a48', line: '#6a4e34' });
  for (let i = 1; i <= TIDE_MARKS; i++) {
    const y = h - (h * i) / (TIDE_MARKS + 0.6);
    g.fillStyle = PAL.sumi; g.fillRect(0, y - 3, w, 6);
    g.fillStyle = PAL.paper; g.fillRect(w * 0.3, y - h * 0.035, w * 0.4, h * 0.03);
    write(g, String(i), w / 2, y - h * 0.02, { size: Math.round(h * 0.026), align: 'center', base: 'middle', weight: 800 });
  }
}
// A side of Kaede's box
export function drawBoxSide(g, w, h, bell, { slid = false } = {}) {
  drawWood(g, w, h, { seed: 70 + bell.length, base: slid ? '#c99a3e' : '#b07a48', line: '#8a5a32', wave: 1 });
  g.strokeStyle = PAL.sumi; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
  g.fillStyle = PAL.paper; g.fillRect(w * 0.15, h * 0.1, w * 0.7, h * 0.8);
  drawBellTower(g, w / 2, h * 0.82, h * 0.68, bell);
}
export function drawSketchbook(g, w, h) {
  g.fillStyle = PAL.indigo; g.fillRect(0, 0, w, h);
  seigaiha(g, w, h * 0.3, { r: 16, ink: '#3a5d86', paper: PAL.indigo, rings: 3 });
  g.fillStyle = PAL.paper; g.fillRect(w * 0.2, h * 0.2, w * 0.25, h * 0.6);
  write(g, 'Sketchbook', w * 0.325, h * 0.5, { size: Math.round(h * 0.1), align: 'center', base: 'middle', weight: 800, max: w * 0.22 });
  g.strokeStyle = PAL.sumi; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4);
}
export function drawCrestWheel(g, w, h, crest) {
  g.fillStyle = PAL.paper; g.fillRect(0, 0, w, h);
  drawCrest(g, w / 2, h / 2, Math.min(w, h) * 0.9, crest);
}
// The finished print, for the end card
export const drawFinished = (g, w, h, names) => drawPrint(g, w, h, { layers: [['block-1', 'sumi'], ['lamp', 'yellow'], ['cloud', 'vermilion'], ['wave', 'indigo']], seal: true, names });
export { VIEWS };
