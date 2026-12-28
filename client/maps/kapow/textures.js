// Kapow!'s pictures, drawn in code: halftone dots, sound effects in starbursts, comic lettering,
// captions, Snoozebot's rebus thought bubble, the Professor's silent six-panel manual, the SFX
// catalog, a cover poster, sky and clouds for the zeppelin's windows, the skyline's windows.
import { STRIP, TEA } from './data.js';

export const INK = '#111111', PAPER = '#fffdf4', YELLOW = '#ffd93b', RED = '#ff4d4d', BLUE = '#2f80ff', SKY = '#8fd8ff';
export const PINK = '#ff8fa3', GREEN = '#3ddc84', ORANGE = '#ff9f1c', PURPLE = '#b06cff';
export function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const FONT = (px) => `${Math.round(px)}px Bangers, 'Comic Neue', sans-serif`;
const BODY = (px, w = 700) => `${w} ${Math.round(px)}px 'Comic Neue', sans-serif`;

// A flat color with halftone dots
export function drawHalftone(c, w, h, { base = YELLOW, dot = 'rgba(0,0,0,0.14)', spacing = 16, r = 3 } = {}) {
  c.fillStyle = base; c.fillRect(0, 0, w, h); c.fillStyle = dot;
  for (let y = 0; y < h + spacing; y += spacing) for (let x = (y / spacing) % 2 ? spacing / 2 : 0; x < w + spacing; x += spacing) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
}
// The gutters: newsprint with a faint print grain (not white: a street of it fills half the screen and would glare)
export function drawGutter(c, w, h) {
  c.fillStyle = '#e9e0cb'; c.fillRect(0, 0, w, h);
  const r = rng(3);
  c.fillStyle = 'rgba(90,60,20,0.07)';
  for (let i = 0; i < 500; i++) c.fillRect(r() * w, r() * h, 2, 2);
}
// A starburst with jagged points
export function burstPath(c, cx, cy, rx, ry, spikes = 14, inner = 0.68, seed = 5) {
  const r = rng(seed);
  c.beginPath();
  for (let i = 0; i <= spikes * 2; i++) {
    const a = (i / (spikes * 2)) * Math.PI * 2;
    const k = i % 2 ? inner : 1 - r() * 0.12;
    c.lineTo(cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k);
  }
  c.closePath();
}
// A sound effect: its word in fat outlined letters (transparent around it)
export function drawSfx(c, w, h, { word = '', color = YELLOW, burst = true } = {}) {
  c.clearRect(0, 0, w, h);
  if (burst) {
    burstPath(c, w / 2, h / 2, w * 0.48, h * 0.46, 16, 0.72, word.length * 7);
    c.fillStyle = '#ffffff'; c.fill(); c.lineWidth = w * 0.018; c.strokeStyle = INK; c.stroke();
  }
  const size = Math.min(h * 0.5, (w * 1.35) / Math.max(3, word.length));
  c.font = FONT(size); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.save(); c.translate(w / 2, h / 2 + size * 0.05); c.rotate(-0.08);
  c.lineJoin = 'round'; c.lineWidth = size * 0.2; c.strokeStyle = INK; c.strokeText(word, 0, 0);
  c.fillStyle = color; c.fillText(word, 0, 0);
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillText(word, -size * 0.03, -size * 0.04);
  c.restore();
}
// A sign: comic lettering on a colored board with an ink border
// The largest font size, up to size, at which the text is no wider than max
export const fitSize = (c, text, size, font, max) => { c.font = font(size); return Math.min(size, (size * max) / Math.max(1, c.measureText(text).width)); };
export function drawSign(c, w, h, { text = '', sub = '', bg = YELLOW, fg = INK } = {}) {
  c.fillStyle = INK; c.fillRect(0, 0, w, h);
  c.fillStyle = bg; c.fillRect(h * 0.06, h * 0.06, w - h * 0.12, h - h * 0.12);
  c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
  const size = Math.min(h * (sub ? 0.5 : 0.66), (w * 1.6) / Math.max(4, text.length));
  c.font = FONT(fitSize(c, text, size, FONT, w - h * 0.24)); c.fillText(text, w / 2, sub ? h * 0.4 : h * 0.54);
  if (sub) { c.font = BODY(fitSize(c, sub, h * 0.2, BODY, w - h * 0.24)); c.fillText(sub, w / 2, h * 0.76); }
}
// A caption box (yellow, square, the narrator's voice)
export function drawCaption(c, w, h, { text = 'MEANWHILE...' } = {}) {
  c.fillStyle = INK; c.fillRect(0, 0, w, h);
  c.fillStyle = YELLOW; c.fillRect(6, 6, w - 12, h - 12);
  c.fillStyle = INK; c.font = FONT(fitSize(c, text, h * 0.42, FONT, w - h * 0.5)); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(text, w / 2, h / 2 + 2);
}
// A block of text on a page: a title and wrapped lines (for the catalog, posters, notices)
export function drawText(c, w, h, { title = '', lines = [], bg = PAPER, size = 0.05, accent = RED } = {}) {
  c.fillStyle = INK; c.fillRect(0, 0, w, h);
  c.fillStyle = bg; c.fillRect(8, 8, w - 16, h - 16);
  c.fillStyle = accent; c.font = FONT(w * 0.075); c.textAlign = 'center'; c.textBaseline = 'top';
  c.fillText(title, w / 2, h * 0.04);
  c.textAlign = 'left'; c.fillStyle = INK; c.font = BODY(w * size);
  let y = h * 0.04 + w * 0.1;
  const lh = w * size * 1.3;
  for (const line of lines) {
    const words = line.split(' ');
    let cur = '';
    for (const word of words) {
      const next = cur ? `${cur} ${word}` : word;
      if (c.measureText(next).width > w * 0.88) { c.fillText(cur, w * 0.06, y); y += lh; cur = word; } else cur = next;
    }
    c.fillText(cur, w * 0.06, y); y += lh * 1.25;
  }
}
// Snoozebot's thought bubble: PILL + [the OW!, or an empty burst]
export function drawThought(c, w, h, { ow = false } = {}) {
  c.clearRect(0, 0, w, h);
  c.fillStyle = '#ffffff'; c.strokeStyle = INK; c.lineWidth = 6;
  const puffs = [[0.5, 0.42, 0.44, 0.3], [0.22, 0.45, 0.2, 0.22], [0.78, 0.45, 0.2, 0.22], [0.36, 0.2, 0.18, 0.16], [0.64, 0.2, 0.18, 0.16], [0.36, 0.66, 0.2, 0.15], [0.64, 0.66, 0.2, 0.15]];
  for (const pass of [0, 1]) for (const [x, y, rx, ry] of puffs) {
    c.beginPath(); c.ellipse(x * w, y * h, rx * w, ry * h, 0, 0, Math.PI * 2);
    if (pass) c.fill(); else c.stroke();
  }
  for (const [x, y, r] of [[0.46, 0.86, 0.04], [0.42, 0.94, 0.025]]) { c.beginPath(); c.arc(x * w, y * h, r * w, 0, Math.PI * 2); c.fill(); c.stroke(); }
  // the pill
  c.save(); c.translate(w * 0.27, h * 0.43); c.rotate(-0.5);
  const pw = w * 0.17, ph = h * 0.1;
  c.beginPath(); c.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); c.fillStyle = '#ffffff'; c.fill(); c.lineWidth = 5; c.stroke();
  c.beginPath(); c.roundRect(-pw / 2, -ph / 2, pw / 2, ph, [ph / 2, 0, 0, ph / 2]); c.fillStyle = RED; c.fill(); c.stroke();
  c.restore();
  c.fillStyle = INK; c.font = FONT(h * 0.2); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('+', w * 0.47, h * 0.44);
  // the sound effect's place
  burstPath(c, w * 0.68, h * 0.43, w * 0.14, h * 0.17, 12, 0.7, 9);
  if (ow) { c.fillStyle = '#ffffff'; c.fill(); c.lineWidth = 4; c.stroke(); c.font = FONT(h * 0.17); c.lineWidth = 8; c.strokeText('OW!', w * 0.68, h * 0.44); c.fillStyle = '#ff6a3a'; c.fillText('OW!', w * 0.68, h * 0.44); }
  else { c.setLineDash([10, 8]); c.lineWidth = 4; c.stroke(); c.setLineDash([]); c.fillStyle = 'rgba(0,0,0,0.35)'; c.font = FONT(h * 0.14); c.fillText('?', w * 0.68, h * 0.44); }
}
// One panel of the Professor's silent manual (n: its place in the true order)
export function drawStrip(c, w, h, { n = 0, label = 'A' } = {}) {
  const act = STRIP[n].act;
  c.fillStyle = INK; c.fillRect(0, 0, w, h);
  c.fillStyle = '#e8e2ff'; c.fillRect(8, 8, w - 16, h - 16);
  // the window, the night sky and the moon crossing it
  const wx = w * 0.08, wy = h * 0.08, ww = w * 0.5, wh = h * 0.32;
  c.fillStyle = '#28306a'; c.fillRect(wx, wy, ww, wh); c.strokeStyle = INK; c.lineWidth = 5; c.strokeRect(wx, wy, ww, wh);
  const mx = wx + ww * (0.12 + n * 0.152), my = wy + wh * 0.42;
  c.fillStyle = '#fff6c0'; c.beginPath(); c.arc(mx, my, wh * 0.2, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.moveTo(wx + ww / 2, wy); c.lineTo(wx + ww / 2, wy + wh); c.moveTo(wx, wy + wh / 2); c.lineTo(wx + ww, wy + wh / 2); c.stroke();
  // the desk, the candle burning down, the teacup emptying
  c.fillStyle = '#b07a4a'; c.fillRect(w * 0.05, h * 0.72, w * 0.9, h * 0.06); c.strokeRect(w * 0.05, h * 0.72, w * 0.9, h * 0.06);
  const ch = h * (0.26 - n * 0.038), cx = w * 0.78;
  c.fillStyle = '#fffaf0'; c.fillRect(cx - w * 0.03, h * 0.72 - ch, w * 0.06, ch); c.strokeRect(cx - w * 0.03, h * 0.72 - ch, w * 0.06, ch);
  c.fillStyle = ORANGE; c.beginPath(); c.ellipse(cx, h * 0.72 - ch - h * 0.035, w * 0.018, h * 0.035, 0, 0, Math.PI * 2); c.fill();
  const tx = w * 0.62, ty = h * 0.72, tw = w * 0.1, th = h * 0.09;
  if (act !== 'tea') {
    c.fillStyle = '#ffffff'; c.fillRect(tx - tw / 2, ty - th, tw, th); c.strokeRect(tx - tw / 2, ty - th, tw, th);
    c.fillStyle = '#a0522d'; c.fillRect(tx - tw / 2 + 3, ty - th * TEA[n] + 2, tw - 6, th * TEA[n] - 4);
    c.beginPath(); c.arc(tx + tw / 2 + 6, ty - th / 2, th * 0.25, -Math.PI / 2, Math.PI / 2); c.stroke();
  }
  // the Professor: a round body in a dressing gown, a nightcap, little spectacles
  const px = w * 0.3, py = h * 0.62;
  c.fillStyle = '#7a6ad8'; c.beginPath(); c.ellipse(px, py, w * 0.13, h * 0.17, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  c.fillStyle = '#f2d2b0'; c.beginPath(); c.arc(px, py - h * 0.22, w * 0.08, 0, Math.PI * 2); c.fill(); c.stroke();
  c.fillStyle = '#4a8ad8'; c.beginPath(); c.moveTo(px - w * 0.08, py - h * 0.26); c.lineTo(px + w * 0.1, py - h * 0.42); c.lineTo(px + w * 0.07, py - h * 0.25); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#ffffff'; c.beginPath(); c.arc(px + w * 0.1, py - h * 0.42, w * 0.02, 0, Math.PI * 2); c.fill(); c.stroke();
  c.lineWidth = 3; for (const s of [-1, 1]) { c.beginPath(); c.arc(px + s * w * 0.03, py - h * 0.22, w * 0.018, 0, Math.PI * 2); c.stroke(); }
  c.lineWidth = 5;
  if (act === 'yawn') { c.fillStyle = INK; c.beginPath(); c.ellipse(px, py - h * 0.17, w * 0.025, h * 0.03, 0, 0, Math.PI * 2); c.fill(); c.font = FONT(h * 0.08); c.fillStyle = '#7a6ad8'; c.fillText('~', px + w * 0.12, py - h * 0.3); }
  else { c.beginPath(); c.arc(px, py - h * 0.18, w * 0.02, 0.2, Math.PI - 0.2); c.stroke(); }
  if (act === 'tea') {
    // the cup up at his mouth: a big sip
    c.fillStyle = '#ffffff'; c.fillRect(px + w * 0.05, py - h * 0.21, tw, th); c.strokeRect(px + w * 0.05, py - h * 0.21, tw, th);
    c.beginPath(); c.moveTo(px + w * 0.1, py - h * 0.04); c.lineTo(px + w * 0.1, py - h * 0.12); c.stroke();
  }
  if (['red', 'blue', 'yellow', 'green'].includes(act)) {
    // his arm on a lever of that color
    const col = { red: RED, blue: BLUE, yellow: YELLOW, green: GREEN }[act];
    c.beginPath(); c.moveTo(px + w * 0.1, py - h * 0.05); c.lineTo(w * 0.5, py - h * 0.1); c.stroke();
    c.fillStyle = '#9aa4a8'; c.fillRect(w * 0.47, py, w * 0.08, h * 0.1); c.strokeRect(w * 0.47, py, w * 0.08, h * 0.1);
    c.beginPath(); c.moveTo(w * 0.51, py); c.lineTo(w * 0.5, py - h * 0.12); c.lineWidth = 7; c.stroke(); c.lineWidth = 5;
    c.fillStyle = col; c.beginPath(); c.arc(w * 0.5, py - h * 0.13, w * 0.035, 0, Math.PI * 2); c.fill(); c.stroke();
  }
  // the label in the corner (where it hangs on the wall) and an empty caption box (the words are gone)
  c.fillStyle = YELLOW; c.fillRect(8, h - h * 0.14 - 8, w * 0.18, h * 0.14); c.strokeRect(8, h - h * 0.14 - 8, w * 0.18, h * 0.14);
  c.fillStyle = INK; c.font = FONT(h * 0.11); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, 8 + w * 0.09, h - h * 0.07 - 8);
  c.setLineDash([8, 6]); c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 3; c.strokeRect(w * 0.62, h * 0.08, w * 0.3, h * 0.16); c.setLineDash([]);
}
// A comic cover poster: THE MIGHTY MARIGOLD #1
export function drawCover(c, w, h, { title = 'THE MIGHTY MARIGOLD', issue = '#1', bg = ORANGE } = {}) {
  drawHalftone(c, w, h, { base: bg, dot: 'rgba(255,255,255,0.3)', spacing: 18, r: 4 });
  c.fillStyle = INK; c.lineWidth = 10; c.strokeStyle = INK; c.strokeRect(5, 5, w - 10, h - 10);
  c.fillStyle = RED; c.fillRect(10, 10, w - 20, h * 0.2);
  c.fillStyle = YELLOW; c.font = FONT(fitSize(c, title, h * 0.1, FONT, w * 0.86)); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineWidth = Math.min(8, h * 0.014); c.strokeText(title, w / 2, h * 0.11); c.fillText(title, w / 2, h * 0.11);
  c.fillStyle = '#fff'; c.font = FONT(h * 0.07); c.fillText(issue, w * 0.86, 10 + h * 0.25);
  // the hero, flying: a body, a cape, a fist forward
  c.fillStyle = YELLOW; c.beginPath(); c.ellipse(w * 0.5, h * 0.6, w * 0.22, h * 0.08, -0.3, 0, Math.PI * 2); c.fill(); c.lineWidth = 5; c.stroke();
  c.fillStyle = RED; c.beginPath(); c.moveTo(w * 0.42, h * 0.58); c.lineTo(w * 0.1, h * 0.75); c.lineTo(w * 0.2, h * 0.62); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#f2c8a0'; c.beginPath(); c.arc(w * 0.7, h * 0.52, w * 0.07, 0, Math.PI * 2); c.fill(); c.stroke();
  burstPath(c, w * 0.71, h * 0.82, w * 0.2, h * 0.1, 12, 0.76, 3); c.fillStyle = '#fff'; c.fill(); c.stroke();
  c.fillStyle = RED; c.font = FONT(fitSize(c, 'WHOOSH!', h * 0.07, FONT, w * 0.24)); c.fillText('WHOOSH!', w * 0.71, h * 0.825);
}
// Sky through a round window: blue with a puffy cloud
// The firehouse lockers: a gear locker with two doors, or the board the hoses hang on
export function drawLocker(c, w, h, { hoses = false } = {}) {
  c.fillStyle = hoses ? '#fff3cf' : '#f2f2f2'; c.fillRect(0, 0, w, h);
  c.strokeStyle = INK; c.lineWidth = w * 0.03; c.strokeRect(w * 0.05, h * 0.02, w * 0.9, h * 0.96);
  if (hoses) {
    c.fillStyle = RED; c.fillRect(w * 0.065, h * 0.43, w * 0.87, h * 0.09);
    c.fillStyle = '#ffffff'; c.font = `${h * 0.066}px Bangers, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('HOSES', w / 2, h * 0.478);
    return;
  }
  c.fillStyle = RED; c.fillRect(w * 0.065, h * 0.42, w * 0.87, h * 0.09);
  c.fillStyle = '#ffffff'; c.font = `${h * 0.066}px Bangers, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('GEAR', w * 0.27, h * 0.468); c.fillText('NO. 9', w * 0.73, h * 0.468);
  c.beginPath(); c.moveTo(w / 2, h * 0.02); c.lineTo(w / 2, h * 0.98); c.stroke();
  c.fillStyle = INK; for (const x of [0.16, 0.61]) for (const y of [0.09, 0.13, 0.17, 0.83, 0.87]) c.fillRect(w * x, h * y, w * 0.23, h * 0.016);
  for (const x of [0.4, 0.54]) { c.fillStyle = YELLOW; c.fillRect(w * x, h * 0.57, w * 0.06, h * 0.09); c.lineWidth = w * 0.016; c.strokeRect(w * x, h * 0.57, w * 0.06, h * 0.09); }
}

export function drawSkyWindow(c, w, h, { seed = 1 } = {}) {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5ab8ff'); g.addColorStop(1, '#c8ecff');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  const r = rng(seed);
  for (let k = 0; k < 2; k++) {
    const cx = w * (0.2 + r() * 0.6), cy = h * (0.3 + r() * 0.4);
    c.fillStyle = '#ffffff'; c.strokeStyle = INK; c.lineWidth = 4;
    const puffs = [[0, 0, 0.16], [-0.14, 0.04, 0.11], [0.14, 0.05, 0.12], [0.05, -0.08, 0.1]];
    for (const pass of [0, 1]) for (const [dx, dy, rr] of puffs) { c.beginPath(); c.arc(cx + dx * w, cy + dy * h, rr * w, 0, Math.PI * 2); if (pass) c.fill(); else c.stroke(); }
  }
}
// The skyline's buildings: a color with rows of windows
export function drawWindows(c, w, h, { base = BLUE, seed = 2 } = {}) {
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  const r = rng(seed);
  for (let y = 10; y < h - 10; y += 26) for (let x = 8; x < w - 8; x += 22) {
    c.fillStyle = r() > 0.3 ? 'rgba(255,255,200,0.85)' : 'rgba(0,0,0,0.25)'; c.fillRect(x, y, 12, 16);
    c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(x, y, 12, 16);
  }
  c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(0, 0, w, h);
}
// The elevator's letter dial under its gray Hush goo, or clean
export function drawDial(c, w, h, { goo = true, lit = false } = {}) {
  c.fillStyle = INK; c.fillRect(0, 0, w, h);
  c.fillStyle = '#d8dce0'; c.fillRect(6, 6, w - 12, h - 12);
  c.fillStyle = INK; c.font = FONT(h * 0.16); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('PASSWORD', w / 2, h * 0.17);
  for (let i = 0; i < 6; i++) { c.fillStyle = '#fff'; c.fillRect(w * (0.08 + i * 0.145), h * 0.35, w * 0.12, h * 0.36); c.strokeRect(w * (0.08 + i * 0.145), h * 0.35, w * 0.12, h * 0.36); c.fillStyle = INK; c.fillText('A', w * (0.14 + i * 0.145), h * 0.54); }
  c.fillStyle = lit ? GREEN : '#555'; c.beginPath(); c.arc(w * 0.5, h * 0.85, h * 0.06, 0, Math.PI * 2); c.fill();
  if (goo) {
    const r = rng(11);
    c.fillStyle = '#8a8f94';
    for (let i = 0; i < 30; i++) { c.beginPath(); c.arc(w * (0.1 + r() * 0.8), h * (0.25 + r() * 0.6), w * (0.06 + r() * 0.1), 0, Math.PI * 2); c.fill(); }
    c.fillStyle = '#6a6f74'; c.font = FONT(h * 0.13); c.fillText('shhh...', w * 0.5, h * 0.55);
  }
}
