// The Vanishing Act's canvas pictures: marble chevrons and stage boards, black lacquer panels with
// gold sunbursts, the house curtain, the audience in the stalls, signs that fit their text,
// Henri's code book, his chalkboard of cues and the notepad, Mirabel's deck notes, playing cards
// (with their places penciled on the back), the revolve's degree ring and the playbill line.
import { CUES, CHALKBOARD_TITLE, RANKS, SUIT_NAMES, cardAt } from './data.js';

export const GOLD = '#d4af37';
export const GOLD_HI = '#f0d77a';
export const ONYX = '#0d0d0f';
export const IVORY = '#f4ecd8';
export const JADE = '#2f7a68';
export const GARNET = '#8c2f39';
export const HEAD = 'Limelight';
export const LABEL = 'Poiret One';
export const BODY = 'Josefin Sans';
export const HAND = 'Josefin Sans';

const TAU = Math.PI * 2;
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// ---------- Surfaces ----------
// Black and ivory marble chevrons with gold seams (the dressing room and the wings' apron)
export function drawMarble(c, w, h) {
  const s = w / 8;
  for (let y = -1; y < h / s + 1; y++) for (let x = 0; x < w / s; x++) {
    c.fillStyle = (x + y) % 2 ? '#141416' : '#e7e0cd';
    const yy = y * s + (x % 2 ? s / 2 : 0), dy = x % 2 ? -s / 2 : s / 2;
    c.beginPath(); c.moveTo(x * s, yy); c.lineTo(x * s + s, yy + dy); c.lineTo(x * s + s, yy + s + dy); c.lineTo(x * s, yy + s); c.closePath(); c.fill();
  }
  const r = rng(7);
  c.strokeStyle = 'rgba(150,150,150,0.25)'; c.lineWidth = 1;
  for (let i = 0; i < 50; i++) { c.beginPath(); let x = r() * w, y = r() * h; c.moveTo(x, y); for (let k = 0; k < 6; k++) c.lineTo((x += (r() - 0.3) * 40), (y += (r() - 0.5) * 30)); c.stroke(); }
  c.strokeStyle = GOLD; c.lineWidth = 3;
  for (let x = 0; x <= w; x += s) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
}
// Old stage boards (under the stage and the props room)
export function drawBoards(c, w, h, tone = 70) {
  const r = rng(tone);
  const rows = 8, bh = h / rows;
  for (let i = 0; i < rows; i++) {
    const l = tone + (r() - 0.5) * 14;
    c.fillStyle = `hsl(28, 32%, ${l * 0.42}%)`; c.fillRect(0, i * bh, w, bh);
    c.strokeStyle = `hsla(28, 30%, ${l * 0.3}%, 0.5)`; c.lineWidth = 1;
    for (let k = 0; k < 7; k++) { const y = i * bh + r() * bh; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + 3, w * 0.6, y - 3, w, y + 1); c.stroke(); }
    c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(0, i * bh, w, 2);
    const joint = r() * w; c.fillRect(joint, i * bh, 2, bh);
    c.fillStyle = 'rgba(30,20,10,0.6)'; for (const x of [joint - 8, joint + 8]) { c.beginPath(); c.arc(x, i * bh + bh / 2, 2, 0, TAU); c.fill(); }
  }
  // chalk marks and spike tape, the way stages are
  c.fillStyle = 'rgba(240,235,220,0.35)'; c.fillRect(w * 0.2, h * 0.3, 24, 4); c.fillRect(w * 0.2 + 10, h * 0.3 - 10, 4, 24);
  c.fillStyle = 'rgba(200,160,50,0.6)'; c.fillRect(w * 0.7, h * 0.65, 30, 5);
}
// Black lacquer with a gold sunburst rising from the dado, in a double gold frame
export function drawSunburst(c, w, h, { jade = true } = {}) {
  c.fillStyle = '#121216'; c.fillRect(0, 0, w, h);
  c.strokeStyle = GOLD; c.lineWidth = 4;
  const cx = w / 2, cy = h * 0.86;
  for (let i = 0; i <= 16; i++) { const a = Math.PI + (i / 16) * Math.PI; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * w * 0.46, cy + Math.sin(a) * w * 0.46); c.stroke(); }
  for (const rr of [0.14, 0.28, 0.42]) { c.beginPath(); c.arc(cx, cy, w * rr, Math.PI, 0); c.stroke(); }
  c.lineWidth = 6; c.strokeRect(10, 10, w - 20, h - 20); c.lineWidth = 2; c.strokeRect(26, 26, w - 52, h - 52);
  if (jade) { c.fillStyle = JADE; c.fillRect(0, cy + 4, w, 12); }
}
// Plain lacquer with gold pinstripes (the props room's racks and the wings' flats)
export function drawLacquer(c, w, h) {
  c.fillStyle = '#16161a'; c.fillRect(0, 0, w, h);
  c.strokeStyle = 'rgba(212,175,55,0.55)'; c.lineWidth = 2;
  for (let x = w / 8; x < w; x += w / 4) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
  const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(255,255,255,0.05)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0.04)');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
}
// Brick, painted cream, for the under-stage walls
export function drawBrick(c, w, h) {
  c.fillStyle = '#b9ab92'; c.fillRect(0, 0, w, h);
  const r = rng(11), bw = w / 4, bh = h / 12;
  for (let y = 0; y < 12; y++) for (let x = -1; x < 5; x++) {
    const ox = (y % 2) * bw / 2, l = 78 + (r() - 0.5) * 8;
    c.fillStyle = `hsl(38, 22%, ${l}%)`; c.fillRect(x * bw + ox + 2, y * bh + 2, bw - 4, bh - 4);
  }
}
// The house curtain: garnet velvet folds with a gold fringe at the foot
export function drawCurtain(c, w, h) {
  const g = c.createLinearGradient(0, 0, w, 0);
  for (let i = 0; i <= 12; i++) g.addColorStop(i / 12, i % 2 ? '#3d0f16' : '#8c2f39');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  const v = c.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(0,0,0,0.35)'); v.addColorStop(0.3, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.25)');
  c.fillStyle = v; c.fillRect(0, 0, w, h);
  c.fillStyle = GOLD; c.fillRect(0, h - 22, w, 8);
  for (let x = 2; x < w; x += 6) c.fillRect(x, h - 14, 2, 14);
}
// The stalls beyond the footlights: rows of heads and shoulders in the glow
export function drawAudience(c, w, h) {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#07070a'); g.addColorStop(1, '#2a1d10');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  const r = rng(23);
  for (let row = 0; row < 7; row++) {
    const y = h * 0.22 + row * h * 0.11, s = 6 + row * 2.6, lit = 0.08 + row * 0.05;
    for (let x = -s; x < w + s; x += s * 2.1) {
      const xx = x + (r() - 0.5) * s * 0.6;
      c.fillStyle = `rgba(${Math.round(30 + 160 * lit)}, ${Math.round(22 + 110 * lit)}, ${Math.round(12 + 50 * lit)}, 1)`;
      c.beginPath(); c.arc(xx, y, s * 0.55, 0, TAU); c.fill();
      c.fillRect(xx - s * 0.95, y + s * 0.45, s * 1.9, s * 1.4);
      if (r() < 0.06) { c.fillStyle = 'rgba(30,20,12,1)'; c.fillRect(xx - s * 0.6, y - s * 0.9, s * 1.2, s * 0.4); } // a hat
    }
  }
  // the gilt balcony front
  c.fillStyle = GOLD; c.fillRect(0, h * 0.14, w, 5);
}

// ---------- Text ----------
// A sign whose lines all shrink together until they fit (no text ever runs off a sign)
export function drawSign(c, w, h, { lines, bg = ONYX, fg = GOLD, font = HEAD, border = GOLD, sizes = null }) {
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  if (border) { c.strokeStyle = border; c.lineWidth = Math.max(2, h * 0.03); c.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h - h * 0.1); }
  let k = 1;
  const base = lines.map((_, i) => (sizes?.[i] ?? 1) * h * (0.62 / lines.length));
  const fits = () => {
    let total = 0;
    for (let i = 0; i < lines.length; i++) {
      c.font = `${base[i] * k}px "${font}"`;
      if (c.measureText(lines[i]).width > w * 0.84) return false;
      total += base[i] * k * 1.2;
    }
    return total <= h * 0.84;
  };
  while (!fits() && k > 0.1) k *= 0.92;
  c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
  const total = base.reduce((s, b) => s + b * k * 1.2, 0);
  let y = h / 2 - total / 2;
  lines.forEach((line, i) => { const sz = base[i] * k; c.font = `${sz}px "${font}"`; c.fillText(line, w / 2, y + sz * 0.6); y += sz * 1.2; });
}
// Wrap words to a width
export function wrap(c, text, maxWidth) {
  const rows = [];
  for (const para of String(text).split('\n')) {
    let row = '';
    for (const word of para.split(' ')) {
      const next = row ? `${row} ${word}` : word;
      if (c.measureText(next).width > maxWidth && row) { rows.push(row); row = word; } else row = next;
    }
    rows.push(row);
  }
  return rows;
}
// A page of writing that shrinks until it fits
export function drawPage(c, w, h, { title, lines, bg = IVORY, fg = '#2b2118', titleFont = HEAD, font = BODY, rule = GOLD }) {
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  c.strokeStyle = rule; c.lineWidth = 3; c.strokeRect(10, 10, w - 20, h - 20);
  let size = h * 0.055;
  const lay = () => {
    c.font = `${size}px "${font}"`;
    const rows = lines.flatMap((l) => [...wrap(c, l, w * 0.84), '']);
    return { rows, height: (title ? size * 2.2 : 0) + rows.length * size * 1.28 };
  };
  let L = lay();
  while (L.height > h * 0.88 && size > 6) { size *= 0.93; L = lay(); }
  c.fillStyle = fg; c.textBaseline = 'top'; c.textAlign = 'center';
  let y = h * 0.06;
  if (title) { c.font = `${size * 1.35}px "${titleFont}"`; c.fillText(title, w / 2, y, w * 0.9); y += size * 2.2; }
  c.textAlign = 'left'; c.font = `${size}px "${font}"`;
  for (const row of L.rows) { c.fillText(row, w * 0.08, y); y += size * 1.28; }
}
// Henri's chalkboard of cues, half rubbed out
export function drawChalkboard(c, w, h) {
  c.fillStyle = '#1f2a24'; c.fillRect(0, 0, w, h);
  const r = rng(5);
  for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(220,230,220,${0.03 + r() * 0.05})`; c.beginPath(); c.ellipse(r() * w, r() * h, 30 + r() * 80, 8 + r() * 20, r() * 3, 0, TAU); c.fill(); }
  c.fillStyle = '#e8eee6'; c.textBaseline = 'middle';
  c.font = `${h * 0.08}px "${HAND}"`; c.textAlign = 'center'; c.fillText(CHALKBOARD_TITLE, w / 2, h * 0.09);
  c.font = `${h * 0.045}px "${HAND}"`; c.textAlign = 'left';
  const col = [0.05, 0.19, 0.38, 0.56];
  ['CUE', 'REVOLVE', 'LIGHT', ''].forEach((t, i) => c.fillText(t, w * col[i], h * 0.2));
  CUES.forEach((q, i) => {
    const y = h * (0.3 + i * 0.11);
    c.font = `${h * 0.06}px "${HAND}"`;
    c.fillStyle = '#eef2ea';
    c.fillText(`Q${q.n}`, w * col[0], y);
    if (q.mark == null) { c.fillStyle = 'rgba(230,236,228,0.18)'; c.fillRect(w * col[1], y - h * 0.03, w * 0.12, h * 0.05); } else c.fillText(`${q.mark}°`, w * col[1], y);
    c.fillStyle = '#eef2ea';
    if (q.color == null) { c.fillStyle = 'rgba(230,236,228,0.18)'; c.fillRect(w * col[2], y - h * 0.03, w * 0.13, h * 0.05); } else c.fillText(q.color.toUpperCase(), w * col[2], y);
    c.fillStyle = '#cfd8cb'; c.font = `${h * 0.042}px "${HAND}"`; c.fillText(q.note, w * col[3], y, w * 0.42);
  });
  c.fillStyle = '#e6ecdf'; c.font = `${h * 0.04}px "${HAND}"`; c.textAlign = 'center';
  c.fillText('Finale cue: M. will tell me from the stage, as usual.  · H.', w / 2, h * 0.95, w * 0.92);
  c.strokeStyle = '#5b4630'; c.lineWidth = h * 0.03; c.strokeRect(0, 0, w, h);
}
// A playing card: its face, and in pencil on the back (shown in the corner) its place in the stack
export function drawCard(c, w, h, { n = null, rank = null, suit = null, back = false } = {}) {
  if (n != null && rank == null) ({ rank, suit } = cardAt(n));
  c.fillStyle = '#fbf8f0'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#c8c0ab'; c.lineWidth = 3; c.strokeRect(2, 2, w - 4, h - 4);
  if (back) {
    c.fillStyle = GARNET; c.fillRect(w * 0.08, h * 0.06, w * 0.84, h * 0.88);
    c.strokeStyle = GOLD; c.lineWidth = 2;
    for (let i = -h; i < w + h; i += 14) { c.beginPath(); c.moveTo(i, h * 0.06); c.lineTo(i + h, h * 0.94); c.stroke(); }
    if (n != null) { c.fillStyle = '#ece6d5'; c.fillRect(w * 0.2, h * 0.38, w * 0.6, h * 0.24); c.fillStyle = '#444'; c.font = `${h * 0.18}px "${HAND}"`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), w / 2, h / 2); }
    return;
  }
  const red = suit === 'hearts' || suit === 'diamonds';
  c.fillStyle = red ? '#b3202c' : '#141414';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = `${h * 0.16}px "${BODY}"`; c.fillText(rank, w * 0.16, h * 0.12);
  drawSuit(c, suit, w * 0.16, h * 0.25, h * 0.08);
  drawSuit(c, suit, w / 2, h / 2, h * 0.26);
  c.save(); c.translate(w, h); c.rotate(Math.PI); c.fillText(rank, w * 0.16, h * 0.12); drawSuit(c, suit, w * 0.16, h * 0.25, h * 0.08); c.restore();
  if (n != null) { c.fillStyle = '#6b6b6b'; c.font = `${h * 0.09}px "${HAND}"`; c.fillText(`#${n}`, w * 0.2, h * 0.92); }
}
export function drawSuit(c, suit, x, y, s) {
  c.save(); c.translate(x, y); c.beginPath();
  if (suit === 'hearts') {
    c.moveTo(0, s * 0.9); c.bezierCurveTo(-s * 1.2, 0, -s * 0.8, -s * 0.9, 0, -s * 0.35); c.bezierCurveTo(s * 0.8, -s * 0.9, s * 1.2, 0, 0, s * 0.9);
  } else if (suit === 'diamonds') {
    c.moveTo(0, -s); c.lineTo(s * 0.7, 0); c.lineTo(0, s); c.lineTo(-s * 0.7, 0); c.closePath();
  } else if (suit === 'spades') {
    c.moveTo(0, -s); c.bezierCurveTo(s * 1.2, -s * 0.1, s * 0.7, s * 0.8, 0, s * 0.3); c.bezierCurveTo(-s * 0.7, s * 0.8, -s * 1.2, -s * 0.1, 0, -s);
    c.moveTo(0, s * 0.2); c.lineTo(s * 0.3, s); c.lineTo(-s * 0.3, s); c.closePath();
  } else {
    for (const [dx, dy] of [[0, -0.45], [-0.45, 0.1], [0.45, 0.1]]) { c.moveTo(dx * s + s * 0.38, dy * s); c.arc(dx * s, dy * s, s * 0.38, 0, TAU); }
    c.moveTo(0, 0); c.lineTo(s * 0.28, s); c.lineTo(-s * 0.28, s); c.closePath();
  }
  c.fill(); c.restore();
}
export const cardLabel = (rank, suit) => `${['A', 'J', 'Q', 'K'].includes(rank) ? { A: 'Ace', J: 'Jack', Q: 'Queen', K: 'King' }[rank] : rank} of ${SUIT_NAMES[suit]}`;

// The revolve's degree ring on its big gearwheel: 0 to 345 in steps of 15
export function drawDial(c, w, h) {
  c.fillStyle = '#1a1612'; c.fillRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2, R = w * 0.46;
  c.strokeStyle = GOLD; c.lineWidth = 6; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke();
  c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, R * 0.72, 0, TAU); c.stroke();
  c.fillStyle = GOLD_HI; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let d = 0; d < 360; d += 15) {
    const a = (d / 360) * TAU - Math.PI / 2;
    c.lineWidth = d % 45 ? 2 : 4;
    c.beginPath(); c.moveTo(cx + Math.cos(a) * R * 0.86, cy + Math.sin(a) * R * 0.86); c.lineTo(cx + Math.cos(a) * R * 0.98, cy + Math.sin(a) * R * 0.98); c.stroke();
    c.save(); c.translate(cx + Math.cos(a) * R * 0.78, cy + Math.sin(a) * R * 0.78); c.rotate(a + Math.PI / 2);
    c.font = `${w * (d % 45 ? 0.032 : 0.04)}px "${BODY}"`; c.fillText(String(d), 0, 0); c.restore();
  }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * R * 0.66, cy + Math.sin(a) * R * 0.66); c.stroke(); }
  c.beginPath(); c.arc(cx, cy, R * 0.12, 0, TAU); c.fillStyle = GOLD; c.fill();
}
// The lobby card and the playbill on the wings' wall
export function drawPlaybill(c, w, h) {
  c.fillStyle = IVORY; c.fillRect(0, 0, w, h);
  c.strokeStyle = GOLD; c.lineWidth = 8; c.strokeRect(12, 12, w - 24, h - 24); c.lineWidth = 2; c.strokeRect(30, 30, w - 60, h - 60);
  c.fillStyle = ONYX; c.textAlign = 'center'; c.textBaseline = 'middle';
  const fit = (text, font, size, y, maxW = w * 0.8) => { let s = size; c.font = `${s}px "${font}"`; while (c.measureText(text).width > maxW && s > 6) { s *= 0.94; c.font = `${s}px "${font}"`; } c.fillText(text, w / 2, y); };
  fit('THE AURUM THEATER · THE STRAND', LABEL, h * 0.04, h * 0.09);
  fit('SATURDAY MATINEE', LABEL, h * 0.035, h * 0.15);
  c.fillStyle = GARNET; fit('THE MARVELOUS', HEAD, h * 0.06, h * 0.3);
  fit('MIRABEL', HEAD, h * 0.14, h * 0.42);
  c.fillStyle = ONYX; fit('Greatest Illusionist in London', BODY, h * 0.04, h * 0.53);
  // a little sunburst
  c.strokeStyle = GOLD; c.lineWidth = 3;
  for (let i = 0; i <= 12; i++) { const a = Math.PI + (i / 12) * Math.PI; c.beginPath(); c.moveTo(w / 2, h * 0.74); c.lineTo(w / 2 + Math.cos(a) * w * 0.25, h * 0.74 + Math.sin(a) * w * 0.17); c.stroke(); }
  fit('and her famous', BODY, h * 0.035, h * 0.8);
  c.fillStyle = GARNET; fit('VANISHING VOLUNTEERS', HEAD, h * 0.055, h * 0.87);
}
