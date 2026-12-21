// Dead Heat's pictures, drawn on canvases: fingerprints (a ridge field per pattern), the print
// cards, the typewriter ribbon, Whitaker's photographs, the darkroom chart, signs and paper, and
// the surfaces of the hotel (striped wallpaper, carpet, lino, wood). Everything is gray: the noir
// look drains color anyway, and the close-up panels match the 3D room.
import { PRINT_CARDS, SURFACES, RIBBON, CHART, PHOTOS, THERMOMETER } from './data.js';

export const TYPE = '"Special Elite", "Courier New", monospace';
export const HEAD = 'Oswald, "Arial Narrow", sans-serif';
export const PAPER = '#e6e3dc';
export const INK = '#151515';

// A small repeatable random
export function seeded(seed) {
  let s = (seed * 9301 + 49297) % 233280 || 1;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}
export function grain(c, w, h, amount = 18, seed = 3) {
  const r = seeded(seed), img = c.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * amount; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  c.putImageData(img, 0, 0);
}
export function wrapText(c, text, maxW) {
  const out = [];
  for (const para of String(text).split('\n')) {
    let row = '';
    for (const word of para.split(' ')) {
      const next = row ? `${row} ${word}` : word;
      if (c.measureText(next).width > maxW && row) { out.push(row); row = word; } else row = next;
    }
    out.push(row);
  }
  return out;
}
// Lines of type on a page
export function typed(c, lines, x, y, maxW, size = 22, lead = 1.45) {
  c.font = `${size}px ${TYPE}`;
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  for (const line of lines) for (const row of wrapText(c, line, maxW)) { c.fillText(row, x, y); y += size * lead; }
  return y;
}

// ---------- Fingerprints ----------
const RIDGE = { fine: 7.2, medium: 9.5, wide: 13 }; // pixels between ridges at 256 px
// The ridge phase at a point (x, y in -1..1, the core near the middle) for each pattern
function phase(card, x, y) {
  const arch = (k, tent) => y * 1.0 + k * (tent ? Math.exp(-Math.abs(x) * 3.2) : Math.exp(-x * x * 3)) * Math.max(0, 1 - y * 0.4);
  switch (card.pattern) {
    case 'arch': return arch(0.32, false);
    case 'tented': return arch(0.6, true);
    case 'whorl': {
      const r = Math.hypot(x * 1.05, y * 0.95 + 0.05);
      const w = Math.exp(-(r * r) / 0.33);
      return w * r * 1.25 + (1 - w) * arch(0.4, false) * 1.1 + w * 0.25 * Math.atan2(y, x) / Math.PI;
    }
    case 'loop': default: {
      // hairpins round a core, opening to one side; far away it turns into an arch
      const side = card.opens === 'left' ? -1 : 1, cx = -0.1 * side, cy = -0.05;
      const u = (x - cx) * side, v = y - cy;
      const d = u > 0 ? Math.abs(v) * 1.15 : Math.hypot(u, v * 1.15);
      const w = Math.exp(-(x * x + y * y) / 0.5);
      return w * d * 1.3 + (1 - w) * arch(0.35, false);
    }
  }
}
// One print: the whole card print, or a lift (partial: an off-center patch, turned, a bit smudged)
export function drawPrint(c, w, h, { who, turn = 0, lift = false, seed = 1 } = {}) {
  const card = PRINT_CARDS[who];
  c.fillStyle = lift ? '#1c1c1c' : '#f3f1ec'; c.fillRect(0, 0, w, h);
  if (!card) return;
  const img = c.createImageData(w, h), d = img.data;
  const period = (RIDGE[card.ridge] ?? 9.5) * (w / 256);
  const a = (turn * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
  const r = seeded(seed + who.length * 13);
  const off = lift ? [(r() - 0.5) * 0.35, (r() - 0.5) * 0.3] : [0, 0];
  const scale = 1 / (Math.min(w, h) * 0.42);
  // scar: a line where the ridges break
  const scar = card.scar === 'across' ? { nx: 0, ny: 1, c: 0.18 } : card.scar === 'slant' ? { nx: 0.7, ny: 0.7, c: -0.1 } : null;
  const blots = Array.from({ length: lift ? 7 : 2 }, () => [(r() - 0.5) * 1.6, (r() - 0.5) * 1.8, 0.05 + r() * 0.12]);
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
    let x = (px - w / 2) * scale, y = (py - h / 2) * scale;
    if (lift) { const x2 = x * ca - y * sa, y2 = x * sa + y * ca; x = x2 + off[0]; y = y2 + off[1]; }
    // the finger's oval
    const oval = (x * x) / 0.62 + ((y + 0.05) * (y + 0.05)) / 0.95;
    let ink = 0;
    if (oval < 1) {
      const ph = phase(card, x, y) * (Math.min(w, h) * 0.42) / period;
      ink = Math.pow(0.5 + 0.5 * Math.cos(ph * Math.PI * 2), 1.6);
      ink *= Math.min(1, (1 - oval) * 6);
      if (scar) { const s = Math.abs(x * scar.nx + y * scar.ny - scar.c); if (s < 0.025) ink *= s / 0.025 * 0.2; }
      for (const [bx, by, br] of blots) { const q = Math.hypot(x - bx, y - by) / br; if (q < 1) ink *= 0.25 + 0.75 * q; }
    }
    const i = (py * w + px) * 4;
    const v = lift ? 28 + ink * 200 : 243 - ink * 215;
    d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
  }
  c.putImageData(img, 0, 0);
  if (lift) {
    // only a patch of the lift took: fade the rest to the card's black
    const gx = w * (0.5 + (r() - 0.5) * 0.2), gy = h * (0.5 + (r() - 0.5) * 0.2);
    const g = c.createRadialGradient(gx, gy, Math.min(w, h) * 0.18, gx, gy, Math.min(w, h) * 0.5);
    g.addColorStop(0, 'rgba(28,28,28,0)'); g.addColorStop(1, 'rgba(28,28,28,1)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  }
}
// A print card from the corkboard: name, the print, the house detective's note
export function drawCard(c, w, h, who) {
  const card = PRINT_CARDS[who];
  c.fillStyle = '#efece5'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#555'; c.lineWidth = 2; c.strokeRect(6, 6, w - 12, h - 12);
  c.fillStyle = INK; c.font = `600 ${Math.round(w * 0.085)}px ${HEAD}`; c.textAlign = 'center';
  c.fillText(card.name.toUpperCase(), w / 2, h * 0.12);
  const s = Math.round(w * 0.7);
  const tmp = document.createElement('canvas'); tmp.width = tmp.height = s;
  drawPrint(tmp.getContext('2d'), s, s, { who });
  c.drawImage(tmp, (w - s) / 2, h * 0.16);
  c.font = `${Math.round(w * 0.05)}px ${TYPE}`; c.fillStyle = '#333';
  wrapText(c, `R. INDEX · ${card.note}`, w * 0.85).forEach((row, i) => c.fillText(row, w / 2, h * 0.16 + s + w * 0.08 + i * w * 0.065));
  grain(c, w, h, 14, who.length);
}
// The corkboard: the suspects and the print cards, pinned up
export function drawCorkboard(c, w, h, order) {
  c.fillStyle = '#6e6a62'; c.fillRect(0, 0, w, h);
  grain(c, w, h, 40, 11);
  c.strokeStyle = '#2b2a28'; c.lineWidth = 14; c.strokeRect(7, 7, w - 14, h - 14);
  const cw = Math.min((w * 0.9) / (1 + (order.length - 1) * 1.08), (h * 0.66) / 1.45), ch = cw * 1.45; // every card fits on the board
  order.forEach((who, i) => {
    const x = (w - cw * (1 + (order.length - 1) * 1.08)) / 2 + i * cw * 1.08, y = h * 0.26;
    const tmp = document.createElement('canvas'); tmp.width = 200; tmp.height = 290;
    drawCard(tmp.getContext('2d'), 200, 290, who);
    c.save(); c.translate(x + cw / 2, y + ch / 2); c.rotate(((i * 37) % 9 - 4) * 0.012);
    c.drawImage(tmp, -cw / 2, -ch / 2, cw, ch); c.restore();
    c.fillStyle = '#d8d8d8'; c.beginPath(); c.arc(x + cw / 2, y + 6, 5, 0, Math.PI * 2); c.fill();
  });
  c.fillStyle = PAPER; c.fillRect(w * 0.05, h * 0.05, w * 0.9, h * 0.15);
  c.fillStyle = INK; c.font = `700 ${Math.round(h * 0.09)}px ${HEAD}`; c.textAlign = 'center';
  c.fillText('PRINTS · ROOM 104 · AUG 18', w / 2, h * 0.16);
}

// ---------- The ribbon ----------
// A strip of the ribbon, starting at letter `from`, `count` letters across
export function drawRibbon(c, w, h, from = 0, count = 18) {
  c.fillStyle = '#0d0d0d'; c.fillRect(0, 0, w, h);
  const band = h * 0.62, top = (h - band) / 2;
  const g = c.createLinearGradient(0, top, 0, top + band);
  g.addColorStop(0, '#2a2a2a'); g.addColorStop(0.5, '#3a3a3a'); g.addColorStop(1, '#222');
  c.fillStyle = g; c.fillRect(0, top, w, band);
  const step = w / count;
  c.font = `${Math.round(band * 0.6)}px ${TYPE}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let i = 0; i < count; i++) {
    const ch = RIBBON[from + i];
    if (!ch) continue;
    // the letter is punched clear of carbon: it shows light through
    c.fillStyle = '#cfcfcf';
    c.fillText(ch, step * (i + 0.5), h / 2 + ((from + i) % 3 - 1) * 1.5);
  }
  c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(0, top + 3, w, 2);
}

// ---------- Photographs ----------
function figure(c, x, y, s, { hat = false, veil = false, cap = false, tone = 60 } = {}) {
  c.fillStyle = `rgb(${tone},${tone},${tone})`;
  c.beginPath(); c.ellipse(x, y - s * 0.55, s * 0.25, s * 0.55, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(x, y - s * 1.25, s * 0.17, 0, Math.PI * 2); c.fill();
  if (hat) { c.fillRect(x - s * 0.28, y - s * 1.38, s * 0.56, s * 0.05); c.fillRect(x - s * 0.15, y - s * 1.55, s * 0.3, s * 0.17); }
  if (cap) { c.beginPath(); c.ellipse(x + s * 0.06, y - s * 1.38, s * 0.22, s * 0.07, 0, 0, Math.PI * 2); c.fill(); }
  if (veil) { c.fillStyle = 'rgba(235,235,235,0.75)'; c.beginPath(); c.moveTo(x - s * 0.1, y - s * 1.42); c.lineTo(x + s * 0.4, y - s * 0.6); c.lineTo(x - s * 0.2, y - s * 0.7); c.fill(); }
}
export function drawPhoto(c, w, h, id, { developed = true } = {}) {
  c.fillStyle = '#f2f0ea'; c.fillRect(0, 0, w, h);
  const m = w * 0.06, iw = w - m * 2, ih = h - m * 2.6;
  if (!developed) { c.fillStyle = '#d9d7d0'; c.fillRect(m, m, iw, ih); return; }
  c.save(); c.beginPath(); c.rect(m, m, iw, ih); c.clip(); c.translate(m, m);
  const sky = c.createLinearGradient(0, 0, 0, ih);
  sky.addColorStop(0, '#9a9a9a'); sky.addColorStop(1, '#5a5a5a');
  c.fillStyle = sky; c.fillRect(0, 0, iw, ih);
  const s = ih * 0.55;
  if (id === 'track') {
    c.fillStyle = '#7a7a7a'; c.fillRect(0, ih * 0.62, iw, ih); // the track
    c.fillStyle = '#e8e8e8'; c.fillRect(0, ih * 0.58, iw, ih * 0.03); for (let x = 0; x < iw; x += iw / 14) c.fillRect(x, ih * 0.58, 4, ih * 0.12); // the rail
    figure(c, iw * 0.38, ih * 0.95, s, { hat: true, tone: 35 });
    figure(c, iw * 0.62, ih * 0.95, s * 0.95, { cap: true, tone: 70 });
    c.fillStyle = '#ececec'; c.fillRect(iw * 0.47, ih * 0.52, iw * 0.08, ih * 0.05); // the envelope
  } else if (id === 'wedding') {
    c.fillStyle = '#c8c8c8'; c.fillRect(iw * 0.1, ih * 0.1, iw * 0.8, ih * 0.6); // the chapel
    c.fillStyle = '#4a4a4a'; c.beginPath(); c.moveTo(iw * 0.4, ih * 0.7); c.lineTo(iw * 0.4, ih * 0.35); c.arc(iw * 0.5, ih * 0.35, iw * 0.1, Math.PI, 0); c.lineTo(iw * 0.6, ih * 0.7); c.fill();
    figure(c, iw * 0.38, ih * 0.98, s, { veil: true, tone: 220 });
    figure(c, iw * 0.6, ih * 0.98, s * 1.05, { tone: 30 });
  } else if (id === 'tips') {
    c.fillStyle = '#3a3a3a'; c.fillRect(0, 0, iw, ih);
    c.fillStyle = '#6a6a6a'; for (let i = 0; i < 7; i++) { c.beginPath(); c.ellipse(iw * 0.2 + i * 6, ih * 0.4, 14, 50, -0.6 + i * 0.2, 0, Math.PI * 2); c.fill(); } // the palm
    figure(c, iw * 0.6, ih * 0.98, s, { cap: true, tone: 150 });
    c.fillStyle = '#d0d0d0'; c.fillRect(iw * 0.66, ih * 0.5, iw * 0.07, ih * 0.1); // the jar
  } else if (id === 'corridor') {
    c.fillStyle = '#4a4a4a'; c.fillRect(0, 0, iw, ih);
    c.fillStyle = '#8a8a8a'; c.beginPath(); c.moveTo(iw * 0.2, ih); c.lineTo(iw * 0.42, ih * 0.6); c.lineTo(iw * 0.58, ih * 0.6); c.lineTo(iw * 0.8, ih); c.fill(); // the runner
    c.fillStyle = '#bdbdbd'; c.fillRect(iw * 0.36, ih * 0.38, iw * 0.12, ih * 0.24); // the ice machine
    figure(c, iw * 0.32, ih * 0.82, s * 0.6, { tone: 200 });
    figure(c, iw * 0.52, ih * 0.82, s * 0.58, { tone: 110 });
    // the clock over it: 12:41
    const cx = iw * 0.42, cy = ih * 0.25, r = ih * 0.07;
    c.fillStyle = '#efefef'; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#111'; c.lineWidth = 2; c.stroke();
    const hand = (a, l) => { c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.sin(a) * l, cy - Math.cos(a) * l); c.stroke(); };
    hand(((0 + 41 / 60) / 12) * Math.PI * 2, r * 0.5); hand((41 / 60) * Math.PI * 2, r * 0.85);
    // the door frame at the edge, with its numbers
    c.fillStyle = '#2a2a2a'; c.fillRect(iw * 0.88, 0, iw * 0.12, ih);
    c.fillStyle = '#c9c9c9'; c.font = `700 ${Math.round(ih * 0.08)}px ${HEAD}`; c.textAlign = 'center';
    c.fillText('1', iw * 0.94, ih * 0.38); c.fillText('0', iw * 0.94, ih * 0.47); c.fillText('4', iw * 0.94, ih * 0.56);
  }
  c.restore();
  grain(c, w, h, 22, id.length * 7);
  const ph = PHOTOS.find((p) => p.id === id);
  c.fillStyle = '#444'; c.font = `${Math.round(w * 0.045)}px ${TYPE}`; c.textAlign = 'center';
  if (ph) c.fillText(ph.title, w / 2, h - m * 0.75);
}

// ---------- Paper, signs and charts ----------
export function drawSign(c, w, h, { lines = [], size = 40, bg = PAPER, fg = INK, font = TYPE, border = true } = {}) {
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  if (border) { c.strokeStyle = fg; c.lineWidth = Math.max(2, w / 120); c.strokeRect(c.lineWidth, c.lineWidth, w - c.lineWidth * 2, h - c.lineWidth * 2); }
  c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
  // Shrink everything together until every row fits the width and the rows fit the height
  let rows, total;
  for (let k = 1; k > 0.2; k *= 0.92) {
    rows = lines.flatMap((l) => {
      const sz = Math.round((l.size ?? size) * k), f = l.font ?? font;
      c.font = `${sz}px ${f}`;
      return wrapText(c, l.text ?? l, w * 0.86).map((t) => ({ t, size: sz, font: f }));
    });
    total = rows.reduce((a, r) => a + r.size * 1.25, 0);
    const wide = rows.some((r) => { c.font = `${r.size}px ${r.font}`; return c.measureText(r.t).width > w * 0.9; });
    if (!wide && total <= h * 0.9) break;
  }
  let y = h / 2 - total / 2;
  for (const r of rows) { c.font = `${r.size}px ${r.font}`; c.fillText(r.t, w / 2, y + r.size * 0.62); y += r.size * 1.25; }
  if (bg === PAPER) grain(c, w, h, 12, w + h);
}
export function drawPage(c, w, h, { title = '', lines = [] } = {}) {
  c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
  c.fillStyle = INK; c.font = `700 ${Math.round(w * 0.055)}px ${HEAD}`; c.textAlign = 'left';
  c.fillText(title.toUpperCase(), w * 0.07, w * 0.1);
  c.fillRect(w * 0.07, w * 0.12, w * 0.86, 3);
  typed(c, lines, w * 0.07, w * 0.19, w * 0.86, Math.round(w * 0.034));
  grain(c, w, h, 12, 21);
}
export function drawChart(c, w, h) {
  drawPage(c, w, h, { title: CHART.title, lines: [...CHART.rows.map(([a, b]) => `${a} .......... ${b}`), '', ...CHART.rest] });
}
export function drawThermometer(c, w, h) {
  c.fillStyle = '#e8e8e8'; c.fillRect(0, 0, w, h);
  const x = w / 2, top = h * 0.06, bottom = h * 0.86;
  c.fillStyle = '#fafafa'; c.strokeStyle = '#222'; c.lineWidth = 3;
  c.beginPath(); c.roundRect(x - w * 0.09, top, w * 0.18, bottom - top, w * 0.09); c.fill(); c.stroke();
  c.beginPath(); c.arc(x, bottom + w * 0.06, w * 0.16, 0, Math.PI * 2); c.fillStyle = '#7a1010'; c.fill(); c.stroke();
  const lo = 40, hi = 110, at = (t) => bottom - ((t - lo) / (hi - lo)) * (bottom - top - w * 0.1);
  c.fillStyle = '#7a1010'; c.fillRect(x - w * 0.035, at(THERMOMETER), w * 0.07, bottom - at(THERMOMETER) + w * 0.05);
  c.fillStyle = '#222'; c.font = `${Math.round(w * 0.09)}px ${TYPE}`; c.textAlign = 'left'; c.textBaseline = 'middle';
  for (let t = 40; t <= 110; t += 10) { c.fillRect(x + w * 0.1, at(t) - 1, w * 0.08, 2); c.fillText(`${t}°`, x + w * 0.2, at(t)); }
  for (let t = 40; t <= 110; t += 2) c.fillRect(x + w * 0.1, at(t) - 0.5, w * 0.04, 1);
}
// A clock face (hours, minutes)
export function drawClock(c, w, h, hh, mm, { cage = false } = {}) {
  c.clearRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2, r = Math.min(w, h) * 0.47;
  const caseGradient = c.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  caseGradient.addColorStop(0, cage ? '#e5c986' : '#373633');
  caseGradient.addColorStop(0.48, cage ? '#8a6939' : '#171717');
  caseGradient.addColorStop(1, cage ? '#c7a45e' : '#45423d');
  c.fillStyle = caseGradient; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
  c.strokeStyle = cage ? '#27251f' : '#111'; c.lineWidth = r * 0.07; c.stroke();
  c.beginPath(); c.arc(cx, cy, r * 0.91, 0, Math.PI * 2);
  c.strokeStyle = cage ? '#ead59d' : '#99958c'; c.lineWidth = r * 0.025; c.stroke();
  const faceRadius = r * 0.84;
  const face = c.createRadialGradient(cx - r * 0.28, cy - r * 0.32, r * 0.08, cx, cy, faceRadius);
  face.addColorStop(0, '#fffdf4'); face.addColorStop(1, '#d8d1bd');
  c.fillStyle = face; c.beginPath(); c.arc(cx, cy, faceRadius, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#534b3a'; c.lineWidth = r * 0.018; c.stroke();

  c.save();
  c.translate(cx, cy);
  for (let i = 0; i < 60; i++) {
    const major = i % 5 === 0;
    c.save(); c.rotate((i / 60) * Math.PI * 2);
    c.fillStyle = major ? '#383226' : '#736a58';
    c.fillRect(-r * (major ? 0.014 : 0.006), -faceRadius * 0.91, r * (major ? 0.028 : 0.012), faceRadius * (major ? 0.12 : 0.045));
    c.restore();
  }
  const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  c.fillStyle = '#302b22'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = `700 ${Math.round(r * 0.15)}px Georgia, serif`;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    c.fillText(numerals[i], Math.sin(a) * faceRadius * 0.72, -Math.cos(a) * faceRadius * 0.72);
  }
  c.fillStyle = '#70664f'; c.font = `600 ${Math.round(r * 0.075)}px Georgia, serif`;
  c.fillText('CORVINA', 0, faceRadius * 0.38);
  const hand = (a, length, width, color) => {
    c.save(); c.rotate(a); c.fillStyle = color; c.strokeStyle = '#332d22'; c.lineWidth = r * 0.012;
    c.beginPath(); c.moveTo(0, r * 0.12); c.lineTo(-width * 0.6, -r * 0.12);
    c.lineTo(-width * 0.35, -r * length * 0.82); c.lineTo(0, -r * length);
    c.lineTo(width * 0.35, -r * length * 0.82); c.lineTo(width * 0.6, -r * 0.12);
    c.closePath(); c.fill(); c.stroke(); c.restore();
  };
  hand((((hh % 12) + mm / 60) / 12) * Math.PI * 2, 0.48, r * 0.08, '#242522');
  hand((mm / 60) * Math.PI * 2, 0.7, r * 0.045, '#4e3822');
  c.beginPath(); c.arc(0, 0, r * 0.045, 0, Math.PI * 2); c.fillStyle = '#b48a42'; c.fill();
  c.strokeStyle = '#382c19'; c.lineWidth = r * 0.012; c.stroke();
  c.restore();

  if (cage) {
    c.save();
    c.beginPath(); c.arc(cx, cy, r * 0.96, 0, Math.PI * 2); c.clip();
    c.strokeStyle = 'rgba(35,32,27,0.3)'; c.lineWidth = r * 0.009;
    for (let i = -1; i <= 1; i++) {
      const x = cx + i * r * 0.5;
      c.beginPath(); c.moveTo(x, cy - r); c.lineTo(x, cy + r); c.stroke();
      const y = cy + i * r * 0.5;
      c.beginPath(); c.moveTo(cx - r, y); c.lineTo(cx + r, y); c.stroke();
    }
    c.restore();
    c.beginPath(); c.arc(cx, cy, r * 0.96, 0, Math.PI * 2);
    c.strokeStyle = '#d7c18f'; c.lineWidth = r * 0.025; c.stroke();
  }
}
// The bar's ice bucket gauge on the HUD: how much of the ice is left (0..1)
export function iceText(left) {
  if (left == null) return '';
  const blocks = Math.ceil(left / 9);
  return `${'■'.repeat(blocks)}${'□'.repeat(Math.max(0, 5 - blocks))}`;
}

// ---------- Surfaces ----------
export function drawWallpaper(c, w, h) {
  c.fillStyle = '#8c8a84'; c.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += w / 8) { c.fillStyle = '#9d9b95'; c.fillRect(x, 0, w / 16, h); c.fillStyle = '#7f7d78'; c.fillRect(x + w / 16 - 2, 0, 2, h); }
  // a small repeating sprig between the stripes
  c.fillStyle = 'rgba(60,60,58,0.45)';
  for (let y = h / 16; y < h; y += h / 8) for (let x = w / 32 + w / 16; x < w; x += w / 8) { c.beginPath(); c.ellipse(x, y, 3, 6, 0.5, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(x + 4, y + 5, 3, 6, -0.5, 0, Math.PI * 2); c.fill(); }
  grain(c, w, h, 14, 5);
}
export function drawCarpet(c, w, h) {
  c.fillStyle = '#3b3a38'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#4c4b48'; c.lineWidth = 3;
  for (let y = 0; y < h; y += h / 4) for (let x = 0; x < w; x += w / 4) {
    c.beginPath(); c.moveTo(x + w / 8, y); c.lineTo(x + w / 4, y + h / 8); c.lineTo(x + w / 8, y + h / 4); c.lineTo(x, y + h / 8); c.closePath(); c.stroke();
  }
  grain(c, w, h, 26, 8);
}
export function drawRunner(c, w, h) {
  c.fillStyle = '#2d2c2a'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#5a5955'; c.fillRect(w * 0.08, 0, w * 0.04, h); c.fillRect(w * 0.88, 0, w * 0.04, h);
  c.strokeStyle = '#42413e'; c.lineWidth = 4;
  for (let y = 0; y < h; y += h / 4) { c.beginPath(); c.arc(w / 2, y + h / 8, w * 0.18, 0, Math.PI * 2); c.stroke(); }
  grain(c, w, h, 24, 9);
}
export function drawLino(c, w, h) {
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { c.fillStyle = (x + y) % 2 ? '#3a3a3a' : '#9a9a9a'; c.fillRect((x * w) / 4, (y * h) / 4, w / 4, h / 4); }
  grain(c, w, h, 30, 2);
}
export function drawTiles(c, w, h) {
  c.fillStyle = '#d8d6d0'; c.fillRect(0, 0, w, h);
  const n = 8, s = w / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    c.fillStyle = (x + y) % 2 ? '#c9c7c1' : '#e2e0da';
    c.fillRect(x * s + 1, y * s + 1, s - 2, s - 2);
    if ((x * 3 + y * 5) % 11 === 0) { c.fillStyle = '#222'; c.fillRect(x * s + s * 0.3, y * s + s * 0.3, s * 0.4, s * 0.4); }
  }
  grain(c, w, h, 16, 4);
}
export function drawWood(c, w, h, base = 70) {
  c.fillStyle = `rgb(${base},${base},${base})`; c.fillRect(0, 0, w, h);
  const r = seeded(base);
  for (let i = 0; i < 60; i++) {
    const y = r() * h, v = base + (r() - 0.5) * 30;
    c.strokeStyle = `rgba(${v},${v},${v},0.7)`; c.lineWidth = 1 + r() * 2;
    c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= w; x += w / 8) c.lineTo(x, y + Math.sin(x * 0.03 + i) * 3); c.stroke();
  }
}
// The venetian blinds: what the light through them looks like (a spotlight's map)
export function drawBlinds(c, w, h, slats = 11) {
  c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
  const g = c.createRadialGradient(w / 2, h / 2, w * 0.1, w / 2, h / 2, w * 0.5);
  g.addColorStop(0, '#fff'); g.addColorStop(0.85, '#ddd'); g.addColorStop(1, '#000');
  c.fillStyle = g;
  const step = h / slats;
  for (let i = 0; i < slats; i++) c.fillRect(w * 0.06, i * step + step * 0.12, w * 0.88, step * 0.52);
  c.fillStyle = '#000'; c.fillRect(w / 2 - w * 0.012, 0, w * 0.024, h); // the window's middle bar
}
export const SURFACE_LIST = SURFACES;
