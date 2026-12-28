// Afterimage's painted surfaces: towers, neon, screens and notes, all drawn on canvases when the map loads.
import { seeded, KINDS, NOOKS, NOOK_COLORS } from './data.js';

export const C = { ink: '#0b0614', night: '#150a26', acid: '#f2ff2b', pink: '#ff2e88', blue: '#19e3ff', lime: '#b6ff3a', violet: '#8a3dff', amber: '#ffb21f', red: '#ff4b3e', text: '#f6f1ff', soft: '#c9bcec' };
const TAU = Math.PI * 2;
const fill = (c, w, h, color) => { c.fillStyle = color; c.fillRect(0, 0, w, h); };
export function text(c, str, x, y, font, color, { align = 'center', max } = {}) { c.font = font; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(str, x, y, max); }
export const UI = (px, weight = 700) => `${weight} ${px}px "Chakra Petch", sans-serif`;
export function wrapped(c, str, x, y, width, line) {
  for (const para of String(str).split('\n')) {
    let row = '';
    for (const word of para.split(' ')) { const t = row ? `${row} ${word}` : word; if (row && c.measureText(t).width > width) { c.fillText(row, x, y); y += line; row = word; } else row = t; }
    c.fillText(row, x, y); y += line;
  }
  return y;
}
const slipped = (c, str, x, y, font, color = '#fff', d = 4) => { c.save(); c.globalCompositeOperation = 'lighter'; text(c, str, x - d, y, font, '#0b7f92'); text(c, str, x + d, y, font, '#a01350'); c.restore(); text(c, str, x, y, font, color); };

// ----- Towers: rows of windows, some lit, some with somebody's party in them -----
export function windows(c, w, h, { seed = 1, cols = 16, rows = 32, tint = C.blue, busy = 0.42, base = '#0d0820' } = {}) {
  const r = seeded(seed * 991 + 7), cw = w / cols, rh = h / rows; fill(c, w, h, base);
  for (let y = 0; y < rows; y++) {
    const party = r() < 0.07 ? [C.pink, C.blue, C.acid, C.violet][Math.floor(r() * 4)] : null, dark = r() < 0.14;
    for (let x = 0; x < cols; x++) {
      const on = !dark && r() < (party ? 0.9 : busy); c.fillStyle = on ? party ?? [tint, '#ffd9a0', '#bfe9ff', '#ffb0d5', tint][Math.floor(r() * 5)] : '#191034'; c.globalAlpha = on ? 0.35 + r() * 0.65 : 1; c.fillRect(x * cw + cw * 0.18, y * rh + rh * 0.24, cw * 0.64, rh * 0.5);
    }
    c.globalAlpha = 1; if (r() < 0.06) { c.fillStyle = [C.pink, C.blue, C.acid][Math.floor(r() * 3)]; c.fillRect(0, y * rh, w, Math.max(2, rh * 0.14)); }
  }
}
// The tower everybody works for: tidy, white and very sure of itself
export function smoothFacade(c, w, h) {
  fill(c, w, h, '#11172a'); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const k = (x * 7 + y * 13) % 11; c.fillStyle = k < 6 ? `rgba(196,232,255,${0.34 + k * 0.09})` : '#1c2640'; c.fillRect((x + 0.08) * w / 16, (y + 0.16) * h / 16, w / 16 * 0.84, h / 16 * 0.66); }
  c.fillStyle = '#e9f6ff'; c.fillRect(0, 0, w, h * 0.008); c.fillRect(0, h / 2, w, h * 0.008);
}

// ----- Neon -----
export function letter(c, w, h, { c: ch }) { c.clearRect(0, 0, w, h); text(c, ch, w / 2, h * 0.53, `${Math.round(h * 0.92)}px "Tilt Neon", "Chakra Petch", sans-serif`, '#ffffff'); }
export function neon(c, w, h, { t, color = C.pink, size = 0.7, sub = null, box = false }) {
  c.clearRect(0, 0, w, h); c.shadowColor = color; c.shadowBlur = h * 0.12; const y = sub ? h * 0.4 : h * 0.54;
  text(c, t, w / 2, y, `${Math.round(h * size)}px "Tilt Neon", sans-serif`, color, { max: w * 0.94 }); c.shadowBlur = 0; c.globalAlpha = 0.7; text(c, t, w / 2, y, `${Math.round(h * size)}px "Tilt Neon", sans-serif`, '#fff', { max: w * 0.94 }); c.globalAlpha = 1;
  if (sub) text(c, sub, w / 2, h * 0.84, UI(h * 0.15, 600), color, { max: w * 0.92 }); if (box) { c.strokeStyle = color; c.lineWidth = h * 0.03; c.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h * 0.9); }
}
// Bright screens for the city: big shapes, few words
export function billboard(c, w, h, { t, sub, bg = C.pink, fg = C.ink, art = null }) {
  fill(c, w, h, bg); c.save(); c.globalAlpha = 0.16; c.fillStyle = fg; for (let i = -4; i < 14; i++) { c.beginPath(); c.moveTo(i * w / 8, h); c.lineTo(i * w / 8 + w / 16, h); c.lineTo(i * w / 8 + w / 16 + h * 0.4, 0); c.lineTo(i * w / 8 + h * 0.4, 0); c.fill(); } c.restore();
  if (art) art(c, w, h, fg); text(c, t, w / 2, h * (art ? 0.76 : 0.46), `700 italic ${Math.round(Math.min(h * 0.24, (w / t.length) * 1.55))}px "Chakra Petch", sans-serif`, fg, { max: w * 0.9 }); if (sub) text(c, sub, w / 2, h * (art ? 0.91 : 0.72), UI(Math.min(h * 0.07, w * 0.065), 600), fg, { max: w * 0.9 });
  c.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = 0; y < h; y += 6) c.fillRect(0, y, w, 2);
}
export const bowl = (c, w, h, fg) => { const x = w / 2, y = h * 0.36, r = Math.min(w, h) * 0.24; c.fillStyle = fg; c.beginPath(); c.arc(x, y, r, 0, Math.PI); c.fill(); c.fillRect(x - r * 1.12, y - r * 0.12, r * 2.24, r * 0.2); c.fillRect(x - r * 0.4, y + r * 0.95, r * 0.8, r * 0.14); c.strokeStyle = fg; c.lineWidth = r * 0.12; for (const i of [-1, 0, 1]) { c.beginPath(); c.moveTo(x + i * r * 0.5, y - r * 0.3); c.bezierCurveTo(x + i * r * 0.5 + r * 0.3, y - r * 0.6, x + i * r * 0.5 - r * 0.3, y - r * 0.8, x + i * r * 0.5, y - r * 1.15); c.stroke(); } };
export const duck = (c, w, h, fg) => { const x = w / 2, y = h * 0.4, r = Math.min(w, h) * 0.2; c.fillStyle = fg; c.beginPath(); c.ellipse(x, y + r * 0.35, r * 1.25, r * 0.8, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(x + r * 0.75, y - r * 0.55, r * 0.55, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x + r * 1.2, y - r * 0.7); c.lineTo(x + r * 1.85, y - r * 0.42); c.lineTo(x + r * 1.15, y - r * 0.28); c.fill(); };
export const socks = (c, w, h, fg, bg) => { // a pair, one half behind the other
  const r = Math.min(w, h) * 0.2;
  for (const [x, y] of [[w / 2 - r * 0.65, h * 0.36 - r * 0.08], [w / 2 - r * 0.05, h * 0.36 + r * 0.08]]) {
    const at = (a, b) => [x + a * r, y + b * r]; c.beginPath(); c.moveTo(...at(-0.5, -1.3)); c.lineTo(...at(0.25, -1.3)); c.lineTo(...at(0.25, 0.1)); c.bezierCurveTo(...at(0.3, 0.45), ...at(0.9, 0.4), ...at(1.15, 0.65)); c.bezierCurveTo(...at(1.5, 1), ...at(1.2, 1.3), ...at(0.8, 1.3)); c.lineTo(...at(0.1, 1.3)); c.bezierCurveTo(...at(-0.45, 1.3), ...at(-0.6, 0.9), ...at(-0.5, 0.4)); c.closePath();
    c.strokeStyle = bg; c.lineWidth = r * 0.22; c.stroke(); c.fillStyle = fg; c.fill(); c.fillStyle = bg; for (const k of [-1.06, -0.82]) c.fillRect(x - r * 0.5, y + k * r, r * 0.75, r * 0.11);
  }
};
export const cloud = (c, w, h, fg) => { c.fillStyle = fg; const x = w / 2, y = h * 0.4, r = Math.min(w, h) * 0.14; for (const [dx, dy, k] of [[-1.2, 0.2, 1], [0, -0.3, 1.35], [1.2, 0.2, 1], [0, 0.35, 1.1]]) { c.beginPath(); c.arc(x + dx * r, y + dy * r, r * k, 0, TAU); c.fill(); } };

// ----- Holograms over the rooftops: light on black, drawn additively -----
export function mothWing(c, w, h) {
  c.clearRect(0, 0, w, h); const g = c.createRadialGradient(0, h * 0.5, 0, 0, h * 0.5, w); g.addColorStop(0, C.acid); g.addColorStop(0.45, C.pink); g.addColorStop(1, C.violet); c.fillStyle = g; c.globalAlpha = 0.85;
  c.beginPath(); c.moveTo(0, h * 0.5); c.bezierCurveTo(w * 0.3, h * 0.02, w * 0.95, -h * 0.02, w * 0.98, h * 0.16); c.bezierCurveTo(w, h * 0.38, w * 0.7, h * 0.52, w * 0.5, h * 0.54); c.bezierCurveTo(w * 0.78, h * 0.6, w * 0.72, h * 0.96, w * 0.44, h * 0.96); c.bezierCurveTo(w * 0.2, h * 0.94, w * 0.06, h * 0.72, 0, h * 0.5); c.fill();
  c.globalAlpha = 1; c.globalCompositeOperation = 'destination-out'; for (let y = 0; y < h; y += 7) c.fillRect(0, y, w, 2); c.beginPath(); c.arc(w * 0.62, h * 0.26, h * 0.075, 0, TAU); c.fill(); c.beginPath(); c.arc(w * 0.4, h * 0.74, h * 0.06, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over';
  c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.arc(w * 0.62, h * 0.26, h * 0.09, 0, TAU); c.stroke(); c.beginPath(); c.arc(w * 0.4, h * 0.74, h * 0.075, 0, TAU); c.stroke();
}
export function koi(c, w, h) {
  c.clearRect(0, 0, w, h); const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, C.blue); g.addColorStop(0.5, C.violet); g.addColorStop(1, C.pink); c.fillStyle = g; c.globalAlpha = 0.85;
  c.beginPath(); c.moveTo(w * 0.03, h * 0.5); c.bezierCurveTo(w * 0.16, h * 0.16, w * 0.5, h * 0.2, w * 0.76, h * 0.47); c.lineTo(w * 0.98, h * 0.2); c.quadraticCurveTo(w * 0.9, h * 0.5, w * 0.98, h * 0.82); c.lineTo(w * 0.76, h * 0.55); c.bezierCurveTo(w * 0.5, h * 0.82, w * 0.16, h * 0.84, w * 0.03, h * 0.5); c.fill(); c.beginPath(); c.moveTo(w * 0.34, h * 0.28); c.quadraticCurveTo(w * 0.48, h * 0.02, w * 0.62, h * 0.12); c.lineTo(w * 0.56, h * 0.36); c.fill();
  c.globalCompositeOperation = 'destination-out'; c.lineWidth = 3; for (let x = 0; x < 9; x++) for (let y = -3; y < 4; y++) { c.beginPath(); c.arc(w * (0.27 + x * 0.052), h * (0.5 + y * 0.085) + (x % 2) * h * 0.04, h * 0.055, -1.2, 1.2); c.stroke(); } for (let y = 0; y < h; y += 7) c.fillRect(0, y, w, 1.6); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = '#fff'; c.beginPath(); c.arc(w * 0.13, h * 0.44, h * 0.035, 0, TAU); c.fill();
}
export function band(c, w, h, { t, color }) { c.clearRect(0, 0, w, h); c.fillStyle = color; c.fillRect(0, h * 0.04, w, h * 0.05); c.fillRect(0, h * 0.91, w, h * 0.05); c.font = UI(h * 0.6); const n = Math.max(1, Math.floor(w / (c.measureText(t).width + h * 0.5))); for (let i = 0; i < n; i++) text(c, t, ((i + 0.5) * w) / n, h * 0.52, UI(h * 0.6), color, { max: w / n - h * 0.2 }); }

// ----- Floors and walls -----
export function wetRoof(c, w, h) {
  const r = seeded(41); fill(c, w, h, '#1d1730'); for (let i = 0; i < 2600; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.028)' : 'rgba(0,0,0,0.10)'; c.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 3); }
  c.strokeStyle = 'rgba(6,3,12,0.8)'; c.lineWidth = 4; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo((i * w) / 4, 0); c.lineTo((i * w) / 4, h); c.moveTo(0, (i * h) / 4); c.lineTo(w, (i * h) / 4); c.stroke(); }
  // puddles, with a little of every sign in them
  for (let i = 0; i < 9; i++) { const x = r() * w, y = r() * h, a = 40 + r() * 90, b = a * (0.35 + r() * 0.3), g = c.createLinearGradient(x, y - b, x, y + b); g.addColorStop(0, ['rgba(255,46,136,0.34)', 'rgba(25,227,255,0.3)', 'rgba(138,61,255,0.36)'][i % 3]); g.addColorStop(1, 'rgba(12,8,30,0.7)'); for (const ox of [0, w, -w]) for (const oy of [0, h, -h]) { c.save(); c.translate(ox, oy); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, a, b, r() * 0.02, 0, TAU); c.fill(); c.restore(); } }
}
export function hallFloor(c, w, h) { fill(c, w, h, '#161527'); c.strokeStyle = 'rgba(160,190,255,0.16)'; c.lineWidth = 3; c.strokeRect(0, 0, w, h); c.strokeStyle = 'rgba(160,190,255,0.06)'; c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.stroke(); const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(255,255,255,0.05)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
export function smoothWall(c, w, h) { fill(c, w, h, '#2b2f49'); c.fillStyle = '#343a59'; c.fillRect(6, 6, w - 12, h - 12); c.fillStyle = 'rgba(255,255,255,0.05)'; c.fillRect(6, 6, w - 12, 5); c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(6, h - 12, w - 12, 6); }
export function plateFloor(c, w, h) { fill(c, w, h, '#241d38'); c.strokeStyle = '#120d20'; c.lineWidth = 6; c.strokeRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,0.055)'; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { c.save(); c.translate((x + 0.5) * w / 8, (y + 0.5) * h / 8); c.rotate((x + y) % 2 ? 0.78 : -0.78); c.fillRect(-w * 0.026, -3, w * 0.052, 6); c.restore(); } for (const [x, y] of [[14, 14], [w - 14, 14], [14, h - 14], [w - 14, h - 14]]) { c.fillStyle = '#3d3358'; c.beginPath(); c.arc(x, y, 5, 0, TAU); c.fill(); } }
export function worksWall(c, w, h) { fill(c, w, h, '#30264a'); for (let x = 0; x < 4; x++) { c.fillStyle = x % 2 ? '#35294f' : '#2c2345'; c.fillRect((x * w) / 4, 0, w / 4, h); c.fillStyle = '#1a132c'; c.fillRect((x * w) / 4, 0, 4, h); } c.fillStyle = '#1a132c'; c.fillRect(0, h * 0.7, w, 5); const r = seeded(9); for (let i = 0; i < 14; i++) { c.fillStyle = 'rgba(10,5,20,0.16)'; c.fillRect(r() * w, r() * h * 0.6, 3 + r() * 5, 40 + r() * 120); } }
export function hazard(c, w, h) { fill(c, w, h, C.acid); c.fillStyle = '#17102a'; for (let i = -2; i < 6; i++) { c.beginPath(); c.moveTo(i * w / 2, h); c.lineTo(i * w / 2 + w / 4, h); c.lineTo(i * w / 2 + w / 4 + h, 0); c.lineTo(i * w / 2 + h, 0); c.fill(); } }
export function shutter(c, w, h) { fill(c, w, h, '#2a2145'); for (let y = 0; y < h; y += h / 12) { c.fillStyle = '#3c3060'; c.fillRect(0, y, w, h / 24); c.fillStyle = '#181028'; c.fillRect(0, y + h / 24, w, 3); } }
export function impoundFloor(c, w, h) { fill(c, w, h, '#211c36'); const r = seeded(77); for (let i = 0; i < 900; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.12)'; c.fillRect(r() * w, r() * h, 3, 3); } c.strokeStyle = 'rgba(8,4,16,0.75)'; c.lineWidth = 4; c.strokeRect(0, 0, w, h); }

// ----- Stickers and posters -----
export function sticker(c, w, h, { t, bg, fg = C.ink }) { fill(c, w, h, bg); c.strokeStyle = fg; c.lineWidth = h * 0.05; c.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h * 0.84); text(c, t, w / 2, h * 0.54, UI(h * 0.42), fg, { max: w * 0.84 }); }
export function poster(c, w, h, { t, sub = '', bg = '#e9f6ff', fg = '#11172a', art = null }) { fill(c, w, h, bg); if (art) art(c, w, h, fg, bg); c.fillStyle = fg; c.fillRect(0, h * 0.62, w, h * 0.012); c.font = UI(w * 0.105); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; const y = wrapped(c, t, w / 2, h * 0.7, w * 0.88, w * 0.125); c.font = UI(w * 0.058, 600); wrapped(c, sub, w / 2, y + w * 0.01, w * 0.86, w * 0.075); }

// ----- Notes: Nana's handwriting is a marker pen; the tower's is a form -----
export function note(c, w, h, { title, nana = false }) {
  fill(c, w, h, nana ? '#ffe98a' : '#eef6ff'); if (nana) { c.fillStyle = 'rgba(255,46,136,0.85)'; c.fillRect(w * 0.34, 0, w * 0.32, h * 0.07); } else { c.fillStyle = '#2b6cff'; c.fillRect(0, 0, w, h * 0.13); text(c, 'SMOOTH', w * 0.06, h * 0.068, `italic ${UI(h * 0.075)}`, '#fff', { align: 'left' }); }
  c.fillStyle = '#1a1026'; c.font = UI(w * 0.112); c.textAlign = 'center'; c.textBaseline = 'middle'; const y = wrapped(c, title.toUpperCase(), w / 2, h * 0.25, w * 0.86, w * 0.13); c.fillStyle = nana ? '#6b4a10' : '#5b6b8c'; const r = seeded(title.length * 31); for (let yy = y + h * 0.02; yy < h * 0.92; yy += h * 0.062) c.fillRect(w * 0.1, yy, w * (0.5 + r() * 0.3), h * 0.017);
}
export function breakerDoor(c, w, h, { off }) { fill(c, w, h, '#241a3c'); c.strokeStyle = C.pink; c.lineWidth = 6; c.strokeRect(6, 6, w - 12, h - 12); text(c, 'HALIDE ST. · SIGNS', w / 2, h * 0.11, UI(h * 0.075), C.acid, { max: w * 0.86 }); const ls = 'ADEHIKNOPQRSTUW'; [...ls].forEach((q, i) => { const x = w * (0.14 + (i % 5) * 0.18), y = h * (0.32 + Math.floor(i / 5) * 0.23), on = !off.includes(q); c.fillStyle = on ? '#ff2e88' : '#110a1f'; c.fillRect(x - w * 0.07, y - h * 0.09, w * 0.14, h * 0.18); text(c, q, x, y + 2, UI(h * 0.12), on ? '#fff' : '#7d6ba6'); }); }

// ----- The roof's plates, and the ring's -----
export function plate(c, w, h, { label = '', color = C.blue, on = false, need = true }) { fill(c, w, h, on ? '#0d3a46' : '#1a1230'); c.strokeStyle = need ? color : '#5a4a80'; c.lineWidth = w * 0.05; c.strokeRect(w * 0.06, h * 0.06, w * 0.88, h * 0.88); c.globalAlpha = need ? 1 : 0.55; for (const dx of [-0.13, 0.13]) { c.fillStyle = need ? color : '#8a7ab0'; c.beginPath(); c.ellipse(w * (0.5 + dx), h * 0.46, w * 0.08, h * 0.14, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(w * (0.5 + dx), h * 0.7, w * 0.06, h * 0.06, 0, 0, TAU); c.fill(); } c.globalAlpha = 1; if (label) text(c, label, w * 0.5, h * 0.2, UI(h * 0.11), need ? color : '#8a7ab0'); }
export function lightDeck(c, w, h) { c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(25,227,255,0.34)'; c.fillRect(0, 0, w, h); c.strokeStyle = '#d6fbff'; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6); c.strokeStyle = 'rgba(190,250,255,0.75)'; c.lineWidth = 3; c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke(); }
export function stripes(c, w, h) { c.clearRect(0, 0, w, h); for (let i = 0; i < 8; i++) { const x = ((i + 0.18) * w) / 8, g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f2ff2b'); g.addColorStop(0.5, '#ffffff'); g.addColorStop(1, '#f2ff2b'); c.fillStyle = g; c.fillRect(x, h * 0.04, (w / 8) * 0.64, h * 0.92); } c.fillStyle = 'rgba(255,255,255,0.16)'; c.fillRect(0, 0, w, h); }

// ----- The Hall of Eyes -----
export function iris(c, w, h, { kind }) {
  const col = KINDS[kind].color, x = w / 2, y = h / 2, r = w / 2; fill(c, w, h, '#f3f6ff'); const g = c.createRadialGradient(x, y, r * 0.12, x, y, r * 0.66); g.addColorStop(0, '#12081e'); g.addColorStop(0.42, '#12081e'); g.addColorStop(0.46, col); g.addColorStop(1, '#2a1a44'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 0.66, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = w * 0.012; for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU; c.beginPath(); c.moveTo(x + Math.cos(a) * r * 0.34, y + Math.sin(a) * r * 0.34); c.lineTo(x + Math.cos(a) * r * 0.58, y + Math.sin(a) * r * 0.58); c.stroke(); }
  c.fillStyle = '#fff'; c.beginPath(); c.arc(x - r * 0.16, y - r * 0.18, r * 0.1, 0, TAU); c.fill();
}
export function eyeTag(c, w, h, { kind }) { fill(c, w, h, '#0d0819'); const k = KINDS[kind]; c.fillStyle = k.color; c.fillRect(0, 0, w * 0.035, h); c.fillRect(0, h * 0.92, w, h * 0.08); text(c, k.name, w * 0.52, h * 0.48, `italic ${UI(h * 0.52)}`, k.color, { max: w * 0.86 }); }
export function ring(c, w, h, { color }) { c.clearRect(0, 0, w, h); c.strokeStyle = color; c.lineWidth = w * 0.03; c.beginPath(); c.arc(w / 2, h / 2, w * 0.47, 0, TAU); c.stroke(); c.globalAlpha = 0.28; c.fillStyle = color; c.beginPath(); c.arc(w / 2, h / 2, w * 0.45, 0, TAU); c.fill(); c.globalAlpha = 1; for (let i = 0; i < 4; i++) { const a = (i * TAU) / 4; c.fillStyle = color; c.beginPath(); c.arc(w / 2 + Math.cos(a) * w * 0.36, h / 2 + Math.sin(a) * w * 0.36, w * 0.022, 0, TAU); c.fill(); } }
export function dashed(c, w, h, { color }) { c.clearRect(0, 0, w, h); c.strokeStyle = color; c.lineWidth = w * 0.0065; c.setLineDash([w * 0.02, w * 0.016]); c.beginPath(); c.arc(w / 2, h / 2, w * 0.49, 0, TAU); c.stroke(); c.setLineDash([]); }
export function console_(c, w, h, { n, state }) { const col = { asleep: '#4a4168', seen: C.red, free: C.lime, held: C.acid, done: C.blue }[state]; fill(c, w, h, '#0b0716'); c.strokeStyle = col; c.lineWidth = w * 0.03; c.strokeRect(w * 0.05, h * 0.05, w * 0.9, h * 0.9); c.fillStyle = col; c.beginPath(); c.ellipse(w / 2, h * 0.56, w * 0.13, h * 0.13, 0, 0, TAU); c.fill(); for (let i = 0; i < 5; i++) { const a = [-2.75, -2.05, -1.57, -1.1, -0.45][i], l = [0.17, 0.27, 0.3, 0.27, 0.2][i]; c.lineWidth = w * 0.055; c.lineCap = 'round'; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * w * 0.08, h * 0.54 + Math.sin(a) * h * 0.08); c.lineTo(w / 2 + Math.cos(a) * w * l, h * 0.54 + Math.sin(a) * h * l); c.stroke(); } text(c, { asleep: 'ASLEEP', seen: 'BEING WATCHED', free: 'HOLD ME', held: 'HELD', done: 'THANK YOU' }[state], w / 2, h * 0.85, UI(h * 0.1), col, { max: w * 0.84 }); void n; }
export function screen(c, w, h, { lines, color = C.blue, bg = '#07131f', size = 0.2, foot = '' }) { fill(c, w, h, bg); c.fillStyle = 'rgba(255,255,255,0.035)'; for (let y = 0; y < h; y += 8) c.fillRect(0, y, w, 3); c.strokeStyle = color; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6); const n = lines.length, px = h * size; lines.forEach((l, i) => text(c, l, w / 2, h * (foot ? 0.44 : 0.52) + (i - (n - 1) / 2) * px * 1.18, UI(px), color, { max: w * 0.9 })); if (foot) text(c, foot, w / 2, h * 0.87, UI(h * 0.085, 600), color, { max: w * 0.9 }); }

// ----- The timetable, the headcount, the lift -----
export function tableTop(c, w, h, { routes = [], colors = [] } = {}) { fill(c, w, h, '#080f1f'); c.strokeStyle = 'rgba(25,227,255,0.3)'; c.lineWidth = 16; const X = (i) => w * (0.1 + (i % 5) * 0.2), Y = (i) => h * (0.125 + Math.floor(i / 5) * 0.25); for (let i = 0; i < 20; i++) { if (i % 5 < 4) { c.beginPath(); c.moveTo(X(i), Y(i)); c.lineTo(X(i + 1), Y(i)); c.stroke(); } if (i < 15) { c.beginPath(); c.moveTo(X(i), Y(i)); c.lineTo(X(i), Y(i + 5)); c.stroke(); } } for (let i = 0; i < 20; i++) { c.fillStyle = '#123049'; c.beginPath(); c.arc(X(i), Y(i), w * 0.03, 0, TAU); c.fill(); c.strokeStyle = '#6fe9ff'; c.lineWidth = 4; c.stroke(); }  routes.forEach((r, k) => { const o = (k - 2.5) * w * 0.0085; c.strokeStyle = colors[k]; c.globalAlpha = 0.75; c.lineWidth = w * 0.0055; c.lineJoin = 'round'; c.beginPath(); r.forEach((v, n) => (n ? c.lineTo(X(v) + o, Y(v) + o) : c.moveTo(X(v) + o, Y(v) + o))); c.closePath(); c.stroke(); }); c.globalAlpha = 1; }
// The board on the wall: eight seconds across, and what bumps in each of them
export function bumpBoard(c, w, h, { beat = 0, per = [0, 0, 0, 0, 0, 0, 0, 0], done = false, calm = 0 }) {
  const n = per.reduce((a, b) => a + b, 0), col = n ? C.red : C.lime; fill(c, w, h, '#07131f'); c.strokeStyle = col; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8); text(c, done ? 'ON TIME. FOREVER.' : n ? `BUMPS PER LOOP: ${n}` : `NO BUMPS. HOLD ON: ${calm}`, w / 2, h * 0.17, UI(h * 0.15), col, { max: w * 0.92 });
  for (let i = 0; i < 8; i++) { const x = w * (0.055 + i * 0.1125), cw = w * 0.1; c.fillStyle = i === beat ? '#15506a' : '#0d2436'; c.fillRect(x, h * 0.32, cw, h * 0.6); if (i === beat) { c.strokeStyle = C.blue; c.lineWidth = 5; c.strokeRect(x, h * 0.32, cw, h * 0.6); } text(c, String(i), x + cw / 2, h * 0.42, UI(h * 0.11), i === beat ? '#fff' : C.blue); for (let k = 0; k < per[i]; k++) { c.fillStyle = C.red; const y = h * (0.86 - k * 0.09); c.fillRect(x + cw * 0.14, y - h * 0.03, cw * 0.72, h * 0.06); } }
}
export function dialFace(c, w, h, { n, color, name, glued }) { fill(c, w, h, '#0b0716'); c.fillStyle = color; c.fillRect(0, 0, w, h * 0.24); text(c, name, w / 2, h * 0.13, UI(h * 0.135), '#0b0614', { max: w * 0.92 }); text(c, String(n), w / 2, h * 0.63, UI(h * 0.56), color); if (glued) text(c, 'GLUED', w / 2, h * 0.92, UI(h * 0.1), '#c9bcec'); else { for (const s of [-1, 1]) { c.fillStyle = color; c.beginPath(); c.moveTo(w * (0.5 + s * 0.43), h * 0.62); c.lineTo(w * (0.5 + s * 0.3), h * 0.5); c.lineTo(w * (0.5 + s * 0.3), h * 0.74); c.fill(); } } }
// Seen from one of the nooks: which way round the little map is depends on the side of the cube
export function heads(c, w, h, { n, turn = 0, calm = false }) {
  fill(c, w, h, calm ? '#062a1b' : '#0b0716'); const spots = [[0.27, 0.36], [0.73, 0.36], [0.73, 0.78], [0.27, 0.78]]; text(c, calm ? 'NIGHT MODE' : 'PEOPLE HERE', w / 2, h * 0.075, UI(h * 0.085), calm ? C.lime : C.text);
  for (let k = 0; k < 4; k++) { const [x, y] = spots[(k + turn) % 4]; c.strokeStyle = NOOK_COLORS[k]; c.lineWidth = w * 0.014; c.strokeRect(w * (x - 0.215), h * (y - 0.2), w * 0.43, h * 0.39); text(c, NOOKS[k], w * x, h * (y - 0.14), UI(h * 0.062), NOOK_COLORS[k], { max: w * 0.4 }); text(c, String(n[k]), w * x, h * (y + 0.05), UI(h * 0.24), '#fff'); }
}
export function gateSign(c, w, h, { a, b, open }) { fill(c, w, h, '#0b0716'); text(c, NOOKS[a], w * 0.22, h * 0.5, UI(h * 0.3), NOOK_COLORS[a], { max: w * 0.4 }); text(c, NOOKS[b], w * 0.78, h * 0.5, UI(h * 0.3), NOOK_COLORS[b], { max: w * 0.4 }); c.fillStyle = open ? C.lime : C.red; c.beginPath(); c.moveTo(w * 0.45, h * 0.3); c.lineTo(w * 0.55, h * 0.5); c.lineTo(w * 0.45, h * 0.7); c.fill(); }
export function nookFloor(c, w, h, { k }) { fill(c, w, h, '#1b1430'); c.strokeStyle = NOOK_COLORS[k]; c.globalAlpha = 0.8; c.lineWidth = w * 0.016; c.strokeRect(w * 0.03, h * 0.03, w * 0.94, h * 0.94); c.globalAlpha = 0.5; text(c, NOOKS[k], w / 2, h / 2, `italic ${UI(h * 0.15)}`, NOOK_COLORS[k], { max: w * 0.84 }); c.globalAlpha = 1; }

// ----- Amble -----
export function chest(c, w, h, { say }) {
  fill(c, w, h, '#0a0a12'); const x = w / 2, y = h / 2;
  if (say === 'walk') { c.fillStyle = '#eafff0'; c.strokeStyle = '#eafff0'; c.lineCap = c.lineJoin = 'round'; c.lineWidth = w * 0.085; c.beginPath(); c.arc(x + w * 0.03, h * 0.2, w * 0.075, 0, TAU); c.fill(); const L = (pts) => { c.beginPath(); pts.forEach(([a, b], i) => (i ? c.lineTo(w * a, h * b) : c.moveTo(w * a, h * b))); c.stroke(); }; L([[0.52, 0.34], [0.48, 0.58]]); L([[0.48, 0.58], [0.36, 0.72], [0.28, 0.86]]); L([[0.48, 0.58], [0.6, 0.7], [0.64, 0.87]]); c.lineWidth = w * 0.06; L([[0.52, 0.36], [0.36, 0.44], [0.32, 0.56]]); L([[0.52, 0.36], [0.64, 0.48], [0.74, 0.5]]); } else if (say === 'wait') { c.fillStyle = '#ff7a2f'; for (let i = 0; i < 4; i++) { c.beginPath(); c.roundRect(w * (0.3 + i * 0.105), h * (0.2 - (i === 1 || i === 2 ? 0.05 : 0) + (i === 3 ? 0.05 : 0)), w * 0.085, h * 0.42, w * 0.04); c.fill(); } c.beginPath(); c.roundRect(w * 0.3, h * 0.46, w * 0.4, h * 0.36, w * 0.09); c.fill(); c.save(); c.translate(w * 0.31, h * 0.66); c.rotate(-0.7); c.beginPath(); c.roundRect(-w * 0.17, -h * 0.05, w * 0.24, h * 0.1, w * 0.05); c.fill(); c.restore(); } else if (say === 'left' || say === 'right') { const s = say === 'left' ? -1 : 1; c.strokeStyle = C.acid; c.lineWidth = w * 0.11; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - s * w * 0.26, y); c.lineTo(x + s * w * 0.26, y); c.moveTo(x + s * w * 0.06, y - h * 0.2); c.lineTo(x + s * w * 0.27, y); c.lineTo(x + s * w * 0.06, y + h * 0.2); c.stroke(); } else if (say === 'heart') { c.fillStyle = C.pink; c.beginPath(); c.moveTo(x, h * 0.8); c.bezierCurveTo(w * 0.05, h * 0.5, w * 0.2, h * 0.14, x, h * 0.36); c.bezierCurveTo(w * 0.8, h * 0.14, w * 0.95, h * 0.5, x, h * 0.8); c.fill(); } else { c.fillStyle = '#6fe9ff'; c.font = UI(h * 0.3); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('z z z', x, y); }
}
export function progress(c, w, h, { k, label, color = C.blue }) { fill(c, w, h, '#07040f'); c.strokeStyle = color; c.lineWidth = 5; c.strokeRect(3, 3, w - 6, h - 6); c.fillStyle = color; c.fillRect(10, 10, (w - 20) * k, h - 20); c.globalCompositeOperation = 'difference'; text(c, label, w / 2, h * 0.53, UI(h * 0.46), '#ffffff', { max: w * 0.92 }); c.globalCompositeOperation = 'source-over'; }
export function vanSide(c, w, h) { fill(c, w, h, '#ff2e88'); c.fillStyle = '#f2ff2b'; c.fillRect(0, h * 0.72, w, h * 0.09); slipped(c, 'MOTH TEA', w * 0.5, h * 0.3, `italic ${UI(h * 0.3)}`, '#fff', 6); text(c, 'NOODLES · SOUP · GETAWAYS', w / 2, h * 0.58, UI(h * 0.1), '#2a0716', { max: w * 0.9 }); }
