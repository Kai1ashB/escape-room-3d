// The parts of Juniper Hill General nobody uses: cabinet fronts, the computer's back, the view through
// the foggy windows, the inside of Harold, posters, and what stands about in the corridors. Whatever
// stands on the floor is solid; nothing here can be used, and no poster has a clue on it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BUTTER, CORAL, CREAM, DEEP, MINT, NAVY, RED, SEA, WHITE, rng } from './textures.js';
import { bent, dye, mix, pulled, rod as bar, turned } from '../shapes.js';

// Draws a picture made for a small canvas onto a big one, so it's sharp close up
export const big = (draw, bw, bh = bw) => (c, w, h, ...a) => { c.save(); c.scale(w / bw, h / bh); draw(c, bw, bh, ...a); c.restore(); };
const rr = (c, x, y, w, h, r, fill, line, lw = 3) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = lw; c.stroke(); } };
const dot = (c, x, y, r, fill) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const text = (c, t, x, y, size, color = NAVY, font = 'Righteous', max) => { c.fillStyle = color; c.font = `${font === 'Lexend' ? 600 : 400} ${Math.round(size)}px ${font}, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y, max); c.textAlign = 'left'; };
const tint = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (v) => Math.round(Math.max(0, Math.min(255, k < 0 ? v * (1 + k) : v + (255 - v) * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };

// A meter of cupboard: a drawer over a door, chrome pulls, a dark kick
export const drawCupboard = (color, { drawer = true, metal = false } = {}) => (c, w, h) => {
  c.fillStyle = tint(color, -0.14); c.fillRect(0, 0, w, h);
  const pad = w * 0.025, y0 = drawer ? h * 0.27 : pad, panel = (x, y, a, b) => { rr(c, x, y, a, b, w * 0.02, color); c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(x + w * 0.015, y + 3, a - w * 0.03, h * 0.01); c.fillStyle = 'rgba(0,40,40,0.12)'; c.fillRect(x + w * 0.015, y + b - h * 0.012, a - w * 0.03, h * 0.012); };
  const pull = (x, y, a) => { rr(c, x, y + h * 0.012, a, h * 0.022, h * 0.01, 'rgba(0,40,40,0.25)'); rr(c, x, y, a, h * 0.022, h * 0.01, '#e9eef0', '#8a969b', 2); };
  for (const i of [0, 1]) { const x = i * w / 2 + pad / 2, a = w / 2 - pad; if (drawer) { panel(x, pad, a, h * 0.27 - pad * 1.5); pull(x + a * 0.3, h * 0.11, a * 0.4); } panel(x, y0, a, h * 0.9 - y0 - pad / 2); if (metal) { for (let k = 0; k < 4; k++) rr(c, x + a * 0.25, y0 + h * (0.2 + k * 0.045), a * 0.5, h * 0.015, 3, 'rgba(20,40,50,0.4)'); } pull(x + (i ? a * 0.08 : a * 0.62), y0 + h * 0.07, a * 0.3); }
  c.fillStyle = '#24403c'; c.fillRect(0, h * 0.91, w, h * 0.09); c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(0, h * 0.91, w, h * 0.01);
};
// A meter of the Nightingale's casing: screwed-on panels, louvers, a warning or two
export function drawCasing(c, w, h) {
  c.fillStyle = '#d5d2c6'; c.fillRect(0, 0, w, h); rr(c, w * 0.03, h * 0.02, w * 0.94, h * 0.56, w * 0.02, '#e5e2d7', '#b9b5a6', 4); rr(c, w * 0.03, h * 0.6, w * 0.94, h * 0.31, w * 0.02, '#e0ddd1', '#b9b5a6', 4);
  for (const [x, y] of [[0.07, 0.04], [0.93, 0.04], [0.07, 0.56], [0.93, 0.56], [0.07, 0.62], [0.93, 0.62], [0.07, 0.89], [0.93, 0.89]]) { dot(c, w * x, h * y, w * 0.013, '#8f9498'); c.strokeStyle = '#4d5458'; c.lineWidth = 2; c.beginPath(); c.moveTo(w * (x - 0.008), h * y); c.lineTo(w * (x + 0.008), h * y); c.stroke(); }
  for (let i = 0; i < 9; i++) { rr(c, w * 0.16, h * (0.64 + i * 0.026), w * 0.68, h * 0.013, 5, '#7e7c70'); rr(c, w * 0.16, h * (0.65 + i * 0.026), w * 0.68, h * 0.004, 2, '#fbf9f0'); }
  c.fillStyle = SEA; c.fillRect(w * 0.03, h * 0.12, w * 0.94, h * 0.035); c.fillStyle = CORAL; c.fillRect(w * 0.03, h * 0.16, w * 0.94, h * 0.012);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) dot(c, w * (0.62 + i * 0.075), h * (0.26 + j * 0.036), w * 0.017, ['#6f3a34', '#caa24a', '#3f7d6b', '#6f3a34'][(i + j * 2) % 4]);
  rr(c, w * 0.12, h * 0.23, w * 0.38, h * 0.13, 8, WHITE, NAVY, 3); text(c, 'NIGHTINGALE 7', w * 0.31, h * 0.27, w * 0.05, NAVY, 'Righteous', w * 0.34); text(c, 'warm, but friendly', w * 0.31, h * 0.32, w * 0.036, DEEP, 'Lexend', w * 0.34); rr(c, w * 0.3, h * 0.44, w * 0.4, h * 0.03, 6, '#c7c3b4', '#8f8b7c', 3);
  c.fillStyle = '#4a5054'; c.fillRect(0, h * 0.94, w, h * 0.06);
}
// Lead sheeting for the X-ray booth: riveted plates and a hazard stripe
export function drawLead(c, w, h) {
  c.fillStyle = '#6e787d'; c.fillRect(0, 0, w, h); const r = rng(6); for (let k = 0; k < 260; k++) { c.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'; c.fillRect(r() * w, r() * h, w * (0.03 + r() * 0.12), 2); }
  for (const y of [0.015, 0.515]) { rr(c, w * 0.02, h * y, w * 0.96, h * 0.47, 8, 'rgba(255,255,255,0.07)', '#4c565b', 4); for (let i = 0; i < 6; i++) for (const q of [y + 0.025, y + 0.445]) { dot(c, w * (0.07 + i * 0.172), h * q + 2, w * 0.016, 'rgba(0,0,0,0.3)'); dot(c, w * (0.07 + i * 0.172), h * q, w * 0.015, '#a8b2b6'); } }
  c.save(); c.beginPath(); c.rect(0, h * 0.47, w, h * 0.055); c.clip(); c.fillStyle = BUTTER; c.fillRect(0, h * 0.47, w, h * 0.055); c.fillStyle = '#26282c'; for (let i = -1; i < 9; i++) { c.beginPath(); c.moveTo(i * w / 8, h * 0.525); c.lineTo(i * w / 8 + w / 16, h * 0.525); c.lineTo(i * w / 8 + w / 8, h * 0.47); c.lineTo(i * w / 8 + w / 16, h * 0.47); c.fill(); } c.restore();
}
// What you can make out through the windows: night, fog, pines, a street lamp with a halo, drops on the glass
export const drawFog = (seed) => (c, w, h) => {
  const r = rng(seed * 977 + 5), g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#131f30'); g.addColorStop(0.6, '#2c4154'); g.addColorStop(1, '#233443'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  const lx = w * (0.22 + r() * 0.55), ly = h * 0.36, halo = (rad, a) => { const q = c.createRadialGradient(lx, ly, 2, lx, ly, rad); q.addColorStop(0, `rgba(255,214,138,${a})`); q.addColorStop(0.35, `rgba(240,196,128,${a * 0.42})`); q.addColorStop(1, 'rgba(200,170,130,0)'); c.fillStyle = q; c.fillRect(0, 0, w, h); };
  halo(h * 0.8, 0.42);
  for (let layer = 0; layer < 3; layer++) { c.fillStyle = ['rgba(48,68,84,0.7)', 'rgba(30,46,60,0.8)', 'rgba(13,23,33,0.92)'][layer]; const base = h * (0.72 + layer * 0.1); c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += w / 40) c.lineTo(x, base + Math.sin(x / w * 5 + seed + layer * 2) * h * 0.03); c.lineTo(w, h); c.fill(); for (let i = 0; i < 6 + layer; i++) { const x = r() * w, s = h * (0.16 + layer * 0.07 + r() * 0.12); for (let k = 0; k < 4; k++) { const y = base - s * (0.02 + k * 0.23), q = s * (0.3 - k * 0.06); c.beginPath(); c.moveTo(x - q, y); c.lineTo(x, y - s * 0.38); c.lineTo(x + q, y); c.fill(); } }
    for (let i = 0; i < 4; i++) { const x = w * r(), y = base - h * (0.02 + r() * 0.12), a = w * (0.28 + r() * 0.3), b = h * (0.05 + r() * 0.05); c.save(); c.translate(x, y); c.scale(a, b); const q = c.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, 'rgba(158,180,196,0.24)'); q.addColorStop(1, 'rgba(158,180,196,0)'); c.fillStyle = q; c.fillRect(-1, -1, 2, 2); c.restore(); } }
  // the street lamp, near enough to see its post
  c.fillStyle = '#0e1720'; c.fillRect(lx - w * 0.006, ly + h * 0.05, w * 0.012, h * 0.6); c.beginPath(); c.moveTo(lx - w * 0.03, ly - h * 0.035); c.lineTo(lx, ly - h * 0.085); c.lineTo(lx + w * 0.03, ly - h * 0.035); c.fill(); c.fillRect(lx - w * 0.016, ly + h * 0.045, w * 0.032, h * 0.02); c.fillStyle = '#ffe2a6'; c.beginPath(); c.moveTo(lx - w * 0.023, ly - h * 0.033); c.lineTo(lx + w * 0.023, ly - h * 0.033); c.lineTo(lx + w * 0.014, ly + h * 0.046); c.lineTo(lx - w * 0.014, ly + h * 0.046); c.fill(); halo(h * 0.3, 0.5);
  for (let k = 0; k < 80; k++) { const x = r() * w, y = r() * h, q = 1.2 + r() * 3.4, near = Math.max(0, 1 - Math.hypot(x - lx, y - ly) / (h * 0.7)); c.fillStyle = `rgba(${Math.round(150 + near * 100)},${Math.round(172 + near * 50)},${Math.round(190 - near * 20)},${0.2 + near * 0.3})`; c.beginPath(); c.ellipse(x, y, q * 0.8, q, 0, 0, 7); c.fill(); if (r() > 0.78) { c.fillStyle = 'rgba(160,182,198,0.1)'; c.fillRect(x - 1.5, y, 3, h * (0.05 + r() * 0.2)); } }
  const v = c.createRadialGradient(w / 2, h / 2, h * 0.34, w / 2, h / 2, w * 0.64); v.addColorStop(0, 'rgba(150,172,188,0)'); v.addColorStop(1, 'rgba(150,172,188,0.3)'); c.fillStyle = v; c.fillRect(0, 0, w, h);
};
// Inside Harold (3 m a picture, floor to ceiling): soft ridges of heart muscle
export const drawChamber = (base, seed) => (c, w, h) => {
  const r = rng(seed); c.fillStyle = base; c.fillRect(0, 0, w, h); c.lineCap = 'round';
  for (let i = 0; i < 26; i++) { const x = (i + 0.5) / 26 * w, a = (r() - 0.5) * w * 0.09, lw = w * (0.012 + r() * 0.02); for (const [dx, col] of [[lw * 0.32, tint(base, -0.2)], [0, tint(base, 0.1 + r() * 0.12)], [-lw * 0.22, 'rgba(255,255,255,0.18)']]) { c.strokeStyle = col; c.lineWidth = dx < 0 ? lw * 0.24 : lw; for (const o of [-w, 0, w]) { c.beginPath(); c.moveTo(x + dx + o, -10); c.bezierCurveTo(x + a + dx + o, h * 0.33, x - a + dx + o, h * 0.66, x + dx + o, h + 10); c.stroke(); } } }
  for (let i = 0; i < 15; i++) { const y = h * (0.12 + r() * 0.8), x = r() * w, l = w * (0.08 + r() * 0.16), lw = w * (0.009 + r() * 0.01); for (const [dy, col] of [[lw * 0.4, tint(base, -0.2)], [0, tint(base, 0.2)]]) { c.strokeStyle = col; c.lineWidth = lw; for (const o of [-w, 0, w]) { c.beginPath(); c.moveTo(x + o, y + dy); c.quadraticCurveTo(x + l / 2 + o, y - h * 0.04 + dy, x + l + o, y + h * 0.02 + dy); c.stroke(); } } }
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,0.16)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(40,10,40,0.2)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
};
const drawSnacks = (c, w, h) => {
  c.fillStyle = '#28303a'; c.fillRect(0, 0, w, h); const cols = [BUTTER, CORAL, SEA, '#e88ab0', '#8a6ad0', '#f2f0e6'], names = ['POPS', 'CRISPO', 'CHOC', 'MINTS', 'GUMMY', 'NUTS'];
  for (let j = 0; j < 5; j++) { const y = h * (0.03 + j * 0.193); c.fillStyle = '#c3ccd0'; c.fillRect(0, y + h * 0.158, w, h * 0.02); for (let i = 0; i < 4; i++) { const x = w * (0.05 + i * 0.237), k = (i * 2 + j) % 6; rr(c, x, y + h * 0.02, w * 0.19, h * 0.138, 6, cols[k], 'rgba(0,0,0,0.35)', 2); c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(x + 4, y + h * 0.026, w * 0.03, h * 0.12); text(c, names[k], x + w * 0.1, y + h * 0.085, w * 0.055, k === 5 || !k ? NAVY : '#ffffff', 'Righteous', w * 0.16); } }
};
const drawProcessor = (c, w, h) => { c.fillStyle = '#2b4266'; c.fillRect(0, 0, w, h); rr(c, w * 0.05, h * 0.06, w * 0.9, h * 0.4, 14, '#d8dcd6', '#101c30', 5); text(c, 'FILM PROCESSOR', w / 2, h * 0.14, h * 0.075, NAVY); for (const [x, t] of [[0.2, 'WARM'], [0.42, 'WET'], [0.64, 'DRY']]) { dot(c, w * x, h * 0.29, h * 0.075, '#ffffff'); c.strokeStyle = NAVY; c.lineWidth = 4; c.beginPath(); c.arc(w * x, h * 0.29, h * 0.075, 0, 7); c.stroke(); c.strokeStyle = RED; c.beginPath(); c.moveTo(w * x, h * 0.29); c.lineTo(w * x + h * 0.045, h * 0.25); c.stroke(); text(c, t, w * x, h * 0.41, h * 0.042, NAVY, 'Lexend'); } dot(c, w * 0.83, h * 0.24, h * 0.035, '#58c08a'); dot(c, w * 0.83, h * 0.34, h * 0.035, BUTTER); rr(c, w * 0.12, h * 0.54, w * 0.76, h * 0.09, 8, '#0f1726', '#8fa0b0', 4); text(c, 'FILMS IN HERE', w / 2, h * 0.685, h * 0.055, '#dfe8f0', 'Lexend'); for (let i = 0; i < 6; i++) rr(c, w * 0.2, h * (0.76 + i * 0.032), w * 0.6, h * 0.014, 4, '#16243c'); };

// Posters, 2:3, each a bold shape and a few words
const POSTERS = {
  hands(c, w, h) { c.fillStyle = '#bfe4f2'; c.fillRect(0, 0, w, h); for (const [x, y, r] of [[0.2, 0.3, 0.07], [0.8, 0.25, 0.09], [0.7, 0.66, 0.06], [0.22, 0.62, 0.09], [0.5, 0.2, 0.05], [0.86, 0.5, 0.05]]) { dot(c, w * x, h * y, w * r, 'rgba(255,255,255,0.75)'); dot(c, w * (x - r * 0.3), h * y - w * r * 0.35, w * r * 0.2, '#ffffff'); } for (const s of [-1, 1]) { c.save(); c.translate(w * (0.5 + s * 0.13), h * 0.45); c.scale(s, 1); c.rotate(0.22); rr(c, -w * 0.1, -h * 0.03, w * 0.22, h * 0.19, w * 0.06, '#e8a878', NAVY, 5); for (let i = 0; i < 4; i++) rr(c, -w * 0.1 + i * w * 0.057, -h * 0.13 + Math.abs(i - 1.5) * h * 0.012, w * 0.05, h * 0.14, w * 0.025, '#e8a878', NAVY, 5); rr(c, -w * 0.17, h * 0.01, w * 0.05, h * 0.09, w * 0.025, '#e8a878', NAVY, 5); c.restore(); } text(c, 'WASH THEM', w / 2, h * 0.08, w * 0.14, DEEP, 'Righteous', w * 0.9); text(c, 'for as long as it takes', w / 2, h * 0.83, w * 0.068, NAVY, 'Lexend', w * 0.9); text(c, 'to hum a whole song', w / 2, h * 0.9, w * 0.068, NAVY, 'Lexend', w * 0.9); },
  bones(c, w, h) { c.fillStyle = NAVY; c.fillRect(0, 0, w, h); c.save(); c.translate(w / 2, h * 0.46); c.rotate(-0.7); c.strokeStyle = CREAM; c.lineCap = 'round'; c.lineWidth = w * 0.12; c.beginPath(); c.moveTo(-w * 0.24, 0); c.lineTo(w * 0.24, 0); c.stroke(); for (const s of [-1, 1]) for (const q of [-1, 1]) dot(c, s * w * 0.28, q * w * 0.065, w * 0.085, CREAM); c.restore(); for (const s of [-1, 1]) dot(c, w * (0.5 + s * 0.06), h * 0.44, w * 0.022, NAVY); c.strokeStyle = NAVY; c.lineWidth = w * 0.014; c.beginPath(); c.arc(w / 2, h * 0.468, w * 0.045, 0.2, Math.PI - 0.2); c.stroke(); text(c, 'BE KIND TO', w / 2, h * 0.09, w * 0.12, BUTTER, 'Righteous', w * 0.9); text(c, 'YOUR BONES', w / 2, h * 0.17, w * 0.12, BUTTER, 'Righteous', w * 0.9); text(c, 'Drink milk. Climb trees.', w / 2, h * 0.84, w * 0.064, CREAM, 'Lexend', w * 0.9); text(c, 'Come down carefully.', w / 2, h * 0.91, w * 0.064, CREAM, 'Lexend', w * 0.9); },
  quiet(c, w, h) { c.fillStyle = CORAL; c.fillRect(0, 0, w, h); dot(c, w / 2, h * 0.42, w * 0.32, '#ffe0c0'); for (const s of [-1, 1]) { c.strokeStyle = NAVY; c.lineWidth = w * 0.018; c.lineCap = 'round'; c.beginPath(); c.arc(w * (0.5 + s * 0.12), h * 0.39, w * 0.045, 0.15, Math.PI - 0.15); c.stroke(); } dot(c, w / 2, h * 0.49, w * 0.035, NAVY); rr(c, w * 0.46, h * 0.45, w * 0.08, h * 0.2, w * 0.04, '#f0c49a', NAVY, 5); rr(c, w * 0.42, h * 0.59, w * 0.24, h * 0.1, w * 0.05, '#f0c49a', NAVY, 5); for (const y of [0.615, 0.64, 0.665]) { c.beginPath(); c.moveTo(w * 0.55, h * y); c.lineTo(w * 0.64, h * y); c.stroke(); } text(c, 'SHHH', w / 2, h * 0.11, w * 0.24, WHITE); text(c, 'Somebody is having', w / 2, h * 0.79, w * 0.07, WHITE, 'Lexend', w * 0.9); text(c, 'a very good nap', w / 2, h * 0.86, w * 0.07, WHITE, 'Lexend', w * 0.9); },
  veg(c, w, h) { c.fillStyle = BUTTER; c.fillRect(0, 0, w, h); c.save(); c.translate(w * 0.5, h * 0.48); c.rotate(0.25); c.beginPath(); c.moveTo(-w * 0.12, -h * 0.13); c.quadraticCurveTo(w * 0.02, -h * 0.2, w * 0.14, -h * 0.13); c.quadraticCurveTo(w * 0.1, h * 0.1, w * 0.01, h * 0.24); c.quadraticCurveTo(-w * 0.09, h * 0.1, -w * 0.12, -h * 0.13); c.fillStyle = '#ee7f3a'; c.fill(); c.strokeStyle = NAVY; c.lineWidth = 6; c.stroke(); for (const a of [-0.5, 0, 0.5]) { c.save(); c.translate(0, -h * 0.15); c.rotate(a); rr(c, -w * 0.03, -h * 0.13, w * 0.06, h * 0.13, w * 0.03, '#4fa36b', NAVY, 5); c.restore(); } for (const s of [-1, 1]) dot(c, s * w * 0.045, -h * 0.05, w * 0.018, NAVY); c.lineWidth = 5; c.beginPath(); c.arc(0, -h * 0.025, w * 0.04, 0.2, Math.PI - 0.2); c.stroke(); c.restore(); text(c, 'CRUNCH!', w / 2, h * 0.1, w * 0.17, RED); text(c, 'Bed-day food, get-well food,', w / 2, h * 0.84, w * 0.056, NAVY, 'Lexend', w * 0.92); text(c, 'any-day food', w / 2, h * 0.9, w * 0.056, NAVY, 'Lexend', w * 0.92); },
  visit(c, w, h) { c.fillStyle = MINT; c.fillRect(0, 0, w, h); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; dot(c, w / 2 + Math.cos(a) * w * 0.15, h * 0.37 + Math.sin(a) * w * 0.15, w * 0.1, i % 2 ? '#f6a8bc' : CORAL); } dot(c, w / 2, h * 0.37, w * 0.1, BUTTER); c.strokeStyle = DEEP; c.lineWidth = w * 0.03; c.beginPath(); c.moveTo(w / 2, h * 0.48); c.lineTo(w / 2, h * 0.68); c.stroke(); rr(c, w * 0.35, h * 0.62, w * 0.3, h * 0.12, 14, WHITE, NAVY, 5); text(c, 'VISITORS', w / 2, h * 0.09, w * 0.145, NAVY, 'Righteous', w * 0.9); text(c, 'are medicine too', w / 2, h * 0.16, w * 0.075, NAVY, 'Lexend', w * 0.9); text(c, 'Bring flowers. Bring jokes.', w / 2, h * 0.83, w * 0.058, NAVY, 'Lexend', w * 0.92); text(c, 'No geese.', w / 2, h * 0.9, w * 0.058, NAVY, 'Lexend', w * 0.92); },
  sun(c, w, h) { c.fillStyle = '#fffef4'; c.fillRect(0, 0, w, h); c.lineCap = 'round'; c.lineJoin = 'round'; const cr = (col, lw, pts) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(w * x, h * y) : c.moveTo(w * x, h * y))); c.stroke(); }; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; cr('#f2b51e', w * 0.022, [[0.76 + Math.cos(a) * 0.14, 0.2 + Math.sin(a) * 0.095], [0.76 + Math.cos(a) * 0.2, 0.2 + Math.sin(a) * 0.135]]); } dot(c, w * 0.76, h * 0.2, w * 0.11, '#ffcf3a'); cr('#4f9a58', w * 0.03, [[0.03, 0.82], [0.2, 0.79], [0.45, 0.82], [0.7, 0.79], [0.97, 0.82]]); cr('#c8513a', w * 0.022, [[0.12, 0.79], [0.12, 0.55], [0.31, 0.4], [0.5, 0.55], [0.5, 0.79]]); cr('#c8513a', w * 0.022, [[0.12, 0.55], [0.5, 0.55]]); cr('#4a6ac8', w * 0.018, [[0.25, 0.79], [0.25, 0.65], [0.36, 0.65], [0.36, 0.79]]); for (const [x, col] of [[0.64, '#8a4ac8'], [0.8, '#2f8f8f']]) { dot(c, w * x, h * 0.6, w * 0.045, '#f0c8a0'); cr(col, w * 0.024, [[x, 0.63], [x, 0.72], [x - 0.04, 0.79]]); cr(col, w * 0.024, [[x, 0.72], [x + 0.04, 0.79]]); cr(col, w * 0.02, [[x - 0.06, 0.69], [x, 0.655], [x + 0.06, 0.69]]); } text(c, 'GET WELL SOON', w / 2, h * 0.93, w * 0.095, '#c8513a', '"Comic Neue", Lexend', w * 0.92); },
};
export const drawPoster = (k) => (c, w, h) => { POSTERS[k](c, w, h); c.strokeStyle = 'rgba(34,56,90,0.85)'; c.lineWidth = w * 0.02; c.strokeRect(w * 0.01, w * 0.01, w - w * 0.02, h - w * 0.02); };

// ----- Clothes, hands, hair: what turns a round person into somebody -----
export function dress(who, { body, H2, at, std }) {
  const cloth = { pike: '#8fa4dc', lucy: '#f2cf6a', bertie: '#8ccfd6', manny: '#8a5f3c', opal: '#eef0ea', rosa: '#f0a9bf' }[who], skin = { pike: '#d8bfa4', lucy: '#e8a06a', bertie: '#f0c8a0', manny: '#c08a5c', opal: '#c98f68', rosa: '#c98a6a' }[who]; if (!cloth) return;
  const c2 = { pike: '#dfe6fb', lucy: '#ffffff', bertie: '#ffffff', manny: '#6d4828', opal: SEA, rosa: '#ffffff' }[who], fabric = std(cloth, { roughness: 0.95 }), trim = std(c2, { roughness: 0.9 }), flesh = std(skin, { roughness: 0.6 }), neck = H2 - 0.45;
  // the shirt or coat: a round shell over the body, with stripes or a hem
  const pts = [[0.001, -0.004], [0.17, 0.0], [0.262, 0.09], [0.294, 0.24], [0.292, neck - 0.1], [0.287, neck - 0.03], [0.279, neck - 0.004], [0.262, neck]].map(([x, y]) => new THREE.Vector2(x, y)); at(new THREE.LatheGeometry(pts, 28), fabric, [0, 0, 0], null, body);
  if (['pike', 'bertie'].includes(who)) for (let y = 0.28; y < neck - 0.1; y += 0.13) at(new THREE.TorusGeometry(0.291, 0.011, 6, 28), trim, [0, y, 0], [Math.PI / 2, 0, 0], body); else at(new THREE.TorusGeometry(0.293, 0.014, 6, 28), trim, [0, who === 'opal' ? 0.42 : 0.24, 0], [Math.PI / 2, 0, 0], body);
  at(who === 'manny' ? new THREE.TorusGeometry(0.276, 0.034, 10, 28) : new THREE.TorusGeometry(0.271, 0.02, 8, 28), who === 'manny' ? std(BUTTER, { roughness: 1 }) : trim, [0, neck, 0], [Math.PI / 2, 0, 0], body);
  for (let i = 0; i < 3; i++) at(new THREE.SphereGeometry(0.017, 8, 6), who === 'manny' ? std('#3a2a1a') : trim, [0, neck - 0.12 - i * 0.13, 0.283], null, body).visible = who !== 'manny';
  // two tiny hands, resting on the shirt
  for (const s of [-1, 1]) { if (who === 'lucy' && s > 0) continue; const o = at(new THREE.SphereGeometry(0.052, 14, 10), flesh, [s * 0.292, Math.max(0.2, neck - 0.4), 0.06], [0, s * 1.37, 0], body); o.scale.set(0.95, 1.1, 0.62); }
  // a nose, cheeks, ears
  at(new THREE.SphereGeometry(0.034, 12, 9), flesh, [0, H2 - 0.275, 0.27], null, body); for (const s of [-1, 1]) { const ck = at(new THREE.CircleGeometry(0.036, 14), std('#e88a7c', { roughness: 1, transparent: true, opacity: 0.55, depthWrite: false }), [s * 0.155, H2 - 0.3, 0.232], [0, s * 0.62, 0], body); ck.renderOrder = 1; at(new THREE.SphereGeometry(0.045, 10, 8), flesh, [s * 0.262, H2 - 0.27, 0], null, body).scale.set(0.5, 1, 0.8); }
  const hair = (col, x, y, z, r, sc = [1, 1, 1]) => at(new THREE.SphereGeometry(r, r > 0.2 ? 44 : 22, r > 0.2 ? 30 : 16), std(col, { roughness: 0.95 }), [x, y, z], null, body).scale.set(...sc);
  if (who === 'pike') { for (const s of [-1, 1]) hair('#e4e2dc', s * 0.2, H2 - 0.2, -0.06, 0.1, [0.8, 1.1, 1.2]); hair('#e4e2dc', 0, H2 - 0.325, 0.255, 0.055, [1.9, 0.6, 0.7]); }
  if (who === 'lucy') { hair('#5b3015', 0, H2 - 0.1, -0.05, 0.245, [1.06, 0.66, 1.02]); for (const s of [-1, 1]) at(new THREE.TorusGeometry(0.035, 0.014, 6, 12), std(RED), [s * 0.235, H2 - 0.09, -0.02], [0, Math.PI / 2, 0], body); }
  if (who === 'manny') { hair('#2c1c10', 0, H2 - 0.12, -0.04, 0.25, [1.05, 0.62, 1.02]); hair('#2c1c10', 0, H2 - 0.315, 0.262, 0.045, [1.9, 0.5, 0.6]); const knot = std(BUTTER, { roughness: 1 }); at(new THREE.BoxGeometry(0.09, 0.3, 0.03), knot, [0.12, neck - 0.17, 0.27], [0.06, 0.35, 0.1], body); at(new THREE.CylinderGeometry(0.3, 0.3, 0.055, 14, 1, true, Math.PI - 0.7, 1.4), std('#6d4828'), [0, 0.52, 0], null, body); for (const s of [-1, 1]) at(new THREE.SphereGeometry(0.02, 10, 8), std('#3a2a1a'), [s * 0.157, 0.52, -0.257], null, body); }
  if (who === 'opal') { hair('#6a4a34', 0, H2 - 0.13, -0.06, 0.25, [1.04, 0.72, 1.0]); hair('#6a4a34', 0, H2 - 0.17, -0.27, 0.11); at(new THREE.CircleGeometry(0.028, 14), std('#ffffff'), [-0.12, neck - 0.14, 0.272], [0, -0.4, 0], body); at(new THREE.TorusGeometry(0.03, 0.007, 6, 16), std('#d6b04a'), [-0.12, neck - 0.14, 0.274], [0, -0.4, 0], body); }
  if (who === 'bertie') { hair('#d8b04a', 0, H2 - 0.115, -0.045, 0.25, [1.05, 0.66, 1.02]); hair('#d8b04a', 0.05, H2 + 0.045, 0.04, 0.05, [1.5, 0.7, 1]); }
  if (who === 'rosa') hair('#2a1a12', 0, H2 - 0.11, -0.07, 0.255, [1.04, 0.72, 1.0]);
}

// ----- Posters on the walls and furniture along them -----
// a thin round bar from one point to another
function rod(at, a, b, r, mat, parent) {
  const p = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(p);
  const o = at(new THREE.CylinderGeometry(r, r, d.length(), 8), mat, p.addScaledVector(d, 0.5).toArray(), null, parent);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return o;
}
// a wheelchair, facing +z before it's turned
export function wheelchair({ add, at, M }, pos, rotY) {
  const g = add(new THREE.Group()); g.position.set(...pos); g.rotation.y = rotY;
  const bar = (a, b, r = 0.012, mat = M.chrome) => rod(at, a, b, r, mat, g);
  bar([-0.31, 0.31, -0.05], [0.31, 0.31, -0.05]); // the axle
  for (const s of [-1, 1]) {
    // the big wheel with its spokes and the rim you push
    at(new THREE.TorusGeometry(0.29, 0.022, 8, 26), M.rubber, [s * 0.29, 0.31, -0.05], [0, Math.PI / 2, 0], g);
    at(new THREE.TorusGeometry(0.24, 0.01, 6, 24), M.chrome, [s * 0.319, 0.31, -0.05], [0, Math.PI / 2, 0], g);
    for (let k = 0; k < 4; k++) at(new THREE.CylinderGeometry(0.004, 0.004, 0.56, 5), M.chrome, [s * 0.29, 0.31, -0.05], [(k * Math.PI) / 4, 0, 0], g);
    for (let k = 0; k < 4; k++) { const y = 0.31 + Math.sin((k * Math.PI) / 2) * 0.24, z = -0.05 + Math.cos((k * Math.PI) / 2) * 0.24; bar([s * 0.286, y, z], [s * 0.322, y, z], 0.005); }
    // the frame: back post, seat rail, front post down to the small wheel, a strut to the axle
    bar([s * 0.25, 0.41, -0.26], [s * 0.25, 1.03, -0.26], 0.013); bar([s * 0.25, 0.47, -0.26], [s * 0.25, 0.47, 0.22], 0.013);
    bar([s * 0.25, 0.47, 0.2], [s * 0.21, 0.06, 0.38], 0.011); bar([s * 0.25, 0.47, -0.05], [s * 0.25, 0.31, -0.05], 0.011);
    at(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 12), M.rubber, [s * 0.232, 0.06, 0.38], [0, 0, Math.PI / 2], g);
    at(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 8), M.rubber, [s * 0.25, 1.02, -0.32], [Math.PI / 2, 0, 0], g);
    // the armrest on its post, the footrest on its bar
    at(new THREE.BoxGeometry(0.05, 0.03, 0.45), M.rubber, [s * 0.262, 0.72, -0.04], null, g); bar([s * 0.25, 0.47, 0.13], [s * 0.255, 0.715, 0.13], 0.011);
    at(new THREE.BoxGeometry(0.13, 0.015, 0.16), M.chrome, [s * 0.122, 0.1, 0.46], null, g); bar([s * 0.234, 0.31, 0.27], [s * 0.17, 0.102, 0.42], 0.009);
  }
  at(new THREE.BoxGeometry(0.5, 0.045, 0.44), M.navy, [0, 0.5, 0], null, g);
  at(new THREE.BoxGeometry(0.5, 0.44, 0.03), M.navy, [0, 0.78, -0.25], null, g);
  return g;
}
export function furnish({ add, at, box, deco, stop, pic, M, std, root, CEIL, WT }) {
  const W = WT / 2 + 0.014, post = (k, pos, rot, w = 0.62) => pic(w, w * 1.5, drawPoster(k), pos, rot, 512);
  post('hands', [-7 + W, 1.72, -3.9], Math.PI / 2); post('quiet', [-7 + W, 1.72, 3.2], Math.PI / 2); post('bones', [7 - W, 1.72, 1.2], -Math.PI / 2); post('veg', [7 - W, 1.72, -4.6], -Math.PI / 2, 0.5);
  post('sun', [-11.8, 1.95, -5.5 - W], Math.PI, 0.5); post('visit', [-9.6, 1.85, -5.5 - W], Math.PI, 0.6); post('sun', [-8.6, 1.95, -5.5 - W], Math.PI, 0.44);
  post('visit', [6.2 + 1.6, 1.8, 5.5 + W], 0); post('veg', [12.2, 1.8, 5.5 + W], 0); post('bones', [-7.9, 1.85, 5.5 + W], 0, 0.6); post('hands', [-8 + W, 1.9, 20.2], Math.PI / 2, 0.8); post('bones', [8 - W, 1.9, 13.6], -Math.PI / 2, 0.8); post('quiet', [8 - W, 1.9, 16.2], -Math.PI / 2, 0.8); post('veg', [8 - W, 1.9, 18.8], -Math.PI / 2, 0.8);
  // a linen cart by the ward
  { const x = -6.62, z = -2.35, g = add(new THREE.Group()); g.position.set(x, 0, z); for (const sx of [-0.2, 0.2]) for (const sz of [-0.42, 0.42]) { at(new THREE.CylinderGeometry(0.014, 0.014, 0.92, 8), M.chrome, [sx, 0.54, sz], null, g); at(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 12), M.rubber, [sx, 0.05, sz], [0, 0, Math.PI / 2], g); } for (const y of [0.2, 0.58, 0.96]) at(new THREE.BoxGeometry(0.44, 0.025, 0.9), M.chrome, [0, y, 0], null, g); const cols = ['#ffffff', '#bfe3d4', '#f6c7d3', '#cfe0f4']; for (const [y, n] of [[0.21, 4], [0.59, 5], [0.97, 3]]) for (const s of [-1, 1]) for (let i = 0; i < n - (s > 0 ? 1 : 0); i++) { const t = at(new THREE.CapsuleGeometry(0.026, 0.3, 4, 8), std(cols[(i + (s > 0 ? 1 : 0)) % 4], { roughness: 1 }), [0, y + 0.03 + i * 0.053, s * 0.21], [0, 0, Math.PI / 2], g); t.scale.set(1, 1, 7); } stop([x - 0.23, 0, z - 0.46], [x + 0.23, 1.15, z + 0.46]); }
  // a water cooler and a bench on the east side
  { const x = 6.68, z = 0.25; box([x - 0.17, 0, z - 0.17], [x + 0.18, 0.95, z + 0.17], M.enamel); deco([x - 0.2, 0.93, z - 0.19], [x + 0.18, 0.98, z + 0.19], M.sea); at(new THREE.CylinderGeometry(0.14, 0.14, 0.34, 20), std('#8ccbe8', { transparent: true, opacity: 0.6, roughness: 0.1 }), [x, 1.24, z]); at(new THREE.CylinderGeometry(0.05, 0.14, 0.09, 20), std('#8ccbe8', { transparent: true, opacity: 0.6, roughness: 0.1 }), [x, 1.02, z]); for (const [s, col] of [[-1, M.red], [1, M.vein]]) { at(new THREE.BoxGeometry(0.05, 0.03, 0.03), M.chrome, [x - 0.19, 0.78, z + s * 0.07], null); at(new THREE.SphereGeometry(0.017, 8, 6), col, [x - 0.205, 0.805, z + s * 0.07]); } deco([x - 0.235, 0.58, z - 0.12], [x - 0.17, 0.6, z + 0.12], M.chrome); stop([x - 0.2, 0.95, z - 0.17], [x + 0.18, 1.42, z + 0.17]); }
  { const x = 6.66, z = -1.0; deco([x - 0.22, 0.42, z - 0.65], [x + 0.2, 0.5, z + 0.65], M.vinyl); deco([x + 0.14, 0.62, z - 0.65], [x + 0.21, 0.98, z + 0.65], M.vinyl); for (const s of [-0.55, 0.55]) { at(new THREE.CylinderGeometry(0.016, 0.016, 0.42, 8), M.chrome, [x - 0.17, 0.21, z + s]); at(new THREE.CylinderGeometry(0.016, 0.016, 0.95, 8), M.chrome, [x + 0.17, 0.48, z + s]); } stop([x - 0.22, 0, z - 0.65], [x + 0.21, 0.5, z + 0.65]); stop([x + 0.13, 0.5, z - 0.65], [x + 0.21, 0.98, z + 0.65]); }
  // a parked wheelchair and an extinguisher on the west side, and a cart with a plant
  { const x = -6.5, z = 3.3; wheelchair({ add, at, M }, [x, 0, z], Math.PI / 2); stop([x - 0.42, 0, z - 0.32], [x + 0.55, 0.96, z + 0.32]); }
  { const x = -6.85, z = 1.8, y = 1.03; /* (above the handrail) */ at(new THREE.CylinderGeometry(0.07, 0.066, 0.4, 20), M.red, [x, y + 0.2, z]); at(new THREE.SphereGeometry(0.07, 20, 8, 0, 7, 0, Math.PI / 2), M.red, [x, y + 0.4, z]); for (const k of [0.1, 0.32]) { at(new THREE.CylinderGeometry(0.073, 0.073, 0.018, 20), M.chrome, [x, y + k, z]); deco([-6.945, y + k - 0.02, z - 0.025], [x - 0.05, y + k + 0.02, z + 0.025], M.chrome); } at(new THREE.CylinderGeometry(0.02, 0.02, 0.08, 10), M.chrome, [x, y + 0.49, z]); at(new THREE.BoxGeometry(0.03, 0.02, 0.14), M.rubber, [x, y + 0.54, z + 0.03]); at(new THREE.TorusGeometry(0.1, 0.012, 8, 18, Math.PI), M.rubber, [x, y + 0.48, z - 0.1], [0, Math.PI / 2, 0]); at(new THREE.CylinderGeometry(0.012, 0.02, 0.16, 10), M.rubber, [x, y + 0.4, z - 0.2]); stop([x - 0.07, y - 0.02, z - 0.08], [x + 0.08, y + 0.56, z + 0.12]); }
  // folders, a lamp and flowers on the station's counter (well away from the phone, the intercom and the guides)
  for (const [i, col] of [[0, '#f0d38a'], [1, '#e9b9a4'], [2, '#b9d8c8'], [3, '#f0d38a']]) deco([2.0 + i * 0.012, 1.062 + i * 0.02, 2.06], [2.32 + i * 0.012, 1.08 + i * 0.02, 2.3], std(col, { roughness: 1 }));
  at(new THREE.CylinderGeometry(0.055, 0.045, 0.16, 18), M.sea, [2.62, 1.14, 2.22]); for (let i = 0; i < 7; i++) { const a = i * 2.4, q = 0.02 + (i % 3) * 0.028, head = [2.62 + Math.cos(a) * q * 2, 1.41 + (i % 2) * 0.03, 2.22 + Math.sin(a) * q * 2]; rod(at, [2.62 + Math.cos(a) * 0.02, 1.19, 2.22 + Math.sin(a) * 0.02], head, 0.004, std('#4f9a58')); at(new THREE.SphereGeometry(0.03, 10, 8), [M.coral, M.butter, std('#f6a8bc')][i % 3], head); }
  // the vending machine's front, the film processor's front, the sink in the delivery room
  pic(0.6, 1.06, drawSnacks, [13.982, 1.13, 6.57], -Math.PI / 2, 512); pic(0.78, 0.18, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); text(c, 'SNACK TIME', w / 2, h * 0.55, h * 0.72, RED, 'Righteous', w * 0.92); }, [13.965, 1.795, 6.6], -Math.PI / 2, 512); deco([13.965, 0.12, 6.32], [14.0, 0.4, 6.88], M.rubber); deco([13.96, 1.0, 6.94], [14.0, 1.2, 7.02], M.chrome);
  pic(0.96, 0.98, drawProcessor, [-14.4, 0.56, 3.888], Math.PI, 640); pic(1.24, 0.98, drawProcessor, [-13.888, 0.56, 4.55], Math.PI / 2, 640);
  { const x = 14.55; deco([x - 0.28, 0.9, -10.35], [x + 0.22, 0.915, -9.65], M.chrome); deco([x - 0.23, 0.912, -10.3], [x + 0.17, 0.92, -9.7], M.lead); at(new THREE.TorusGeometry(0.11, 0.016, 8, 16, Math.PI), M.chrome, [x + 0.12, 1.1, -10], [0, 0, 0]); at(new THREE.CylinderGeometry(0.016, 0.016, 0.2, 8), M.chrome, [x + 0.23, 1.0, -10]); for (const s of [-0.14, 0.14]) at(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 10), s < 0 ? M.red : M.vein, [x + 0.22, 0.918, -10 + s]); /* the soap: a bottle, its collar and the pump */ at(new THREE.CylinderGeometry(0.036, 0.04, 0.13, 24), M.butter, [x + 0.1, 0.97, -9.45]); at(new THREE.CylinderGeometry(0.018, 0.034, 0.025, 24), M.butter, [x + 0.1, 1.047, -9.45]); at(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 16), M.enamel, [x + 0.1, 1.07, -9.45]); at(new THREE.BoxGeometry(0.075, 0.014, 0.024), M.enamel, [x + 0.08, 1.09, -9.45]); }
  // the X-ray table: chrome edges and a foot; the exam table: a rolled pillow; the TV: knobs and ears
  for (const s of [-1, 1]) { deco([-13.12, 0.7, -1.5 + s * 0.46 - 0.012], [-10.88, 0.74, -1.5 + s * 0.46 + 0.012], M.chrome); deco([-13.12, 0.1, -1.5 + s * 0.46 - 0.012], [-10.88, 0.14, -1.5 + s * 0.46 + 0.012], M.chrome); }
  at(new THREE.CapsuleGeometry(0.075, 0.5, 6, 14), std('#dfe7e2', { roughness: 1 }), [-11.32, 0.965, 8.6], [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) { const e = at(new THREE.CylinderGeometry(0.006, 0.006, 0.5, 6), M.chrome, [14.55, 1.46, 9.5 + s * 0.14], [s * 0.55, 0, 0]); void e; at(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 12), M.rubber, [14.218, 0.76, 9.5 + s * 0.2], [0, 0, Math.PI / 2]); } at(new THREE.SphereGeometry(0.05, 12, 8, 0, 7, 0, Math.PI / 2), M.rubber, [14.55, 1.255, 9.5]);
  // two leafy plants to soften the corners
  for (const [x, z, k] of [[-3.62, 6.1, 1], [3.62, 6.1, 1], [6.55, -5.0, 0.8]]) { at(new THREE.CylinderGeometry(0.2 * k, 0.15 * k, 0.34 * k, 20), M.butter, [x, 0.17 * k, z]); at(new THREE.CylinderGeometry(0.18 * k, 0.18 * k, 0.02, 18), std('#5a4030', { roughness: 1 }), [x, 0.336 * k, z]); for (let i = 0; i < 11; i++) { const leaf = new THREE.SphereGeometry(0.5, 8, 8); leaf.scale(0.12 * k, 0.72 * k, 0.03 * k); leaf.translate(0, 0.36 * k, 0); const g = add(new THREE.Group()); g.position.set(x, 0.32 * k, z); g.rotation.y = i * 2.4; at(leaf, std(i % 2 ? '#5a9a5a' : '#46874f', { roughness: 0.8 }), [0, 0, 0.02], [0.15 + (i % 3) * 0.13, 0, 0], g); } stop([x - 0.19 * k, 0, z - 0.19 * k], [x + 0.19 * k, 0.95 * k, z + 0.19 * k]); }
}

// Dr. Lucy's surgery kit: the cart it's on (steel, on four little wheels, its handle toward +x) and the tools on their cloth
const steel = '#c6ced3', shade = '#8f999f';
export function kitCart() {
  const parts = [], put = (g, c, ...o) => parts.push(dye(g, c, ...o)), plate = (y, w, d) => { put(new THREE.BoxGeometry(w, 0.012, d), '#d3dadd', [0, y, 0]); for (const s of [-1, 1]) { put(new THREE.BoxGeometry(w, 0.03, 0.01), steel, [0, y + 0.012, s * (d / 2 - 0.005)]); put(new THREE.BoxGeometry(0.01, 0.03, d - 0.02), steel, [s * (w / 2 - 0.005), y + 0.012, 0]); } };
  plate(0.845, 0.54, 0.5); plate(0.5, 0.52, 0.48); plate(0.18, 0.52, 0.48);
  for (const x of [-0.25, 0.25]) for (const z of [-0.23, 0.23]) {
    put(bar([x, 0.1, z], [x, 0.87, z], 0.013, 0.013, 14), steel); put(new THREE.SphereGeometry(0.013, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), steel, [x, 0.87, z]);
    put(new THREE.CylinderGeometry(0.04, 0.04, 0.022, 24), '#3a4246', [x, 0.04, z], [0, 0.5, Math.PI / 2]); put(new THREE.CylinderGeometry(0.02, 0.02, 0.026, 16), shade, [x, 0.04, z], [0, 0.5, Math.PI / 2]);
    for (const s of [-1, 1]) put(new THREE.BoxGeometry(0.004, 0.07, 0.022), shade, [x + s * 0.0145 * Math.cos(0.5), 0.07, z - s * 0.0145 * Math.sin(0.5)], [0, 0.5, 0]); put(new THREE.BoxGeometry(0.038, 0.006, 0.026), shade, [x, 0.104, z], [0, 0.5, 0]);
  }
  put(bent([[0.25, 0.79, -0.23], [0.285, 0.8, -0.23], [0.302, 0.825, -0.22], [0.305, 0.84, -0.15], [0.305, 0.84, 0], [0.305, 0.84, 0.15], [0.302, 0.825, 0.22], [0.285, 0.8, 0.23], [0.25, 0.79, 0.23]], 0.011, 48, 12), steel);
  // on the shelves: folded towels, a bowl, a carton of cotton
  const towel = (x, y, z, c, r) => { const g = new THREE.CapsuleGeometry(0.018, 0.2, 6, 14); put(g, (px, py, pz) => mix(c, '#7f8f8a', Math.abs(pz) < 0.004 ? 0.25 : 0), [x, y, z], [0, r, Math.PI / 2], [1, 1, 4.4]); };
  for (const [i, c] of ['#bfe3d4', '#f3efe2', '#efc3ad'].entries()) towel(-0.1, 0.524 + i * 0.036, 0.02, c, (i - 1) * 0.05);
  put(turned([[0, 0.004], [0.045, 0], [0.05, 0.006], [0.085, 0.05], [0.089, 0.054], [0.084, 0.053], [0.047, 0.012], [0, 0.01]], 32), steel, [0.13, 0.506, 0.04]);
  put(new THREE.BoxGeometry(0.2, 0.15, 0.16), '#eceadf', [-0.1, 0.261, 0]); put(new THREE.BoxGeometry(0.202, 0.05, 0.162), '#d9674f', [-0.1, 0.262, 0]); for (const x of [0.09, 0.17]) { put(new THREE.CylinderGeometry(0.034, 0.034, 0.1, 24), '#a9d0c4', [x, 0.236, 0.03]); put(new THREE.CylinderGeometry(0.036, 0.036, 0.022, 24), '#f3efe2', [x, 0.292, 0.03]); }
  return mergeGeometries(parts);
}
export function kitTools() {
  const parts = [], put = (g, c, ...o) => parts.push(dye(g, c, ...o)), H = Math.PI / 2, blue = '#98a5ac';
  put(new THREE.BoxGeometry(0.48, 0.006, 0.42), '#bfe3d4', [0, 0.003, 0]); for (const s of [-1, 1]) put(new THREE.BoxGeometry(0.46, 0.0065, 0.006), '#8fc7b2', [0, 0.0034, s * 0.19]);
  // scissors, a little open: blade, shank and finger ring in one, twice, crossing at the screw
  for (const s of [-1, 1]) {
    const q = new THREE.Shape(); q.moveTo(-0.0065, -0.012); q.lineTo(0.0065, -0.012); q.lineTo(0.0062, 0.05); q.quadraticCurveTo(0.004, 0.088, -0.0045 * s, 0.1); q.quadraticCurveTo(-0.0065, 0.07, -0.0065, 0.04); q.closePath();
    const blade = new THREE.ExtrudeGeometry(q, { depth: 0.0035, bevelEnabled: false, curveSegments: 8 }), m = (g, y) => put(g.applyMatrix4(new THREE.Matrix4().makeRotationY(s * 0.2)), blue, [-0.13, y, -0.03], [0, 0.12, 0], [1.4, 1.4, 1.4]);
    m(blade.rotateX(-H), 0.0085 + (s > 0 ? 0.0055 : 0));
    m(bent([[0, 0, 0.01], [s * 0.004, 0, 0.035], [s * 0.012, 0, 0.055]], 0.0042, 8, 10), 0.0125 + (s > 0 ? 0.0045 : 0));
    m(new THREE.TorusGeometry(0.017, 0.0038, 10, 30).rotateX(H).scale(0.86, 1, 1.15).translate(s * 0.0145, 0, 0.074), 0.0125 + (s > 0 ? 0.002 : 0));
  }
  put(new THREE.CylinderGeometry(0.0065, 0.0065, 0.004, 18), '#5f6b71', [-0.13, 0.0202, -0.03]);
  // forceps: two springy arms joined at the back, ridges where the fingers go
  for (const s of [-1, 1]) put(pulled([[0, 0], [0.02, s * 0.003], [0.07, s * 0.0135], [0.115, s * 0.011], [0.15, s * 0.0045]], (t) => [0.0022, 0.0052 * (t < 0.6 ? 1 : 1 - 0.75 * ((t - 0.6) / 0.4) ** 1.2) * Math.min(1, 0.5 + t * 8)], 30, 10), (x) => mix(blue, '#5f6b71', x > 0.05 && x < 0.085 && Math.floor(x * 420) % 2 ? 0.7 : 0), [-0.035, 0.0134, 0.1], [-H, 1.36, 0], [1.35, 1.35, 1.35]);
  put(new THREE.BoxGeometry(0.02, 0.0142, 0.0125), blue, [-0.035, 0.0134, 0.1], [0, 1.36, 0]);
  // a reel of red thread, the needle it's threaded through
  const reel = [0.1, 0.006, -0.1], by = (l) => l.map(([x, y, z]) => [x + 0.045, y, z - 0.02]); put(turned([[0, 0], [0.02, 0], [0.021, 0.002], [0.021, 0.005], [0.0165, 0.007], [0.0165, 0.035], [0.021, 0.037], [0.021, 0.04], [0.02, 0.042], [0.0055, 0.042], [0.0055, 0.034], [0, 0.034]], 26), '#c9a06a', reel);
  put(turned(Array.from({ length: 15 }, (_, i) => [0.0178 + 0.0011 * (i % 2), 0.008 + i * 0.00186]), 26), (x, y) => mix('#c43c34', '#a22c28', Math.floor((y - 0.008) / 0.00186 + 0.5) % 2), reel);
  put(bent(by([[0.074, 0.022, -0.078], [0.084, 0.0085, -0.062], [0.1, 0.0074, -0.03], [0.082, 0.0074, 0.0], [0.1, 0.0074, 0.024], [0.128, 0.0074, 0.02]]), 0.0014, 40, 6), '#b83530');
  put(bar(...by([[0.122, 0.0082, 0.0205], [0.185, 0.0082, 0.002]]), 0.0022, 0.0005, 8), '#6d787e');
  // the bandage, its last turn hanging loose
  put(turned([[0, 0], ...Array.from({ length: 9 }, (_, i) => [0.006 + i * 0.0042, i % 2 ? 0.0012 : 0]), [0.042, 0.002], [0.042, 0.068], ...Array.from({ length: 9 }, (_, i) => [0.0396 - i * 0.0042, i % 2 ? 0.0688 : 0.07]), [0, 0.07]], 30), (x, y, z) => { const r = Math.hypot(x, z); return r < 0.041 ? mix('#fbf7ea', '#cfc7b2', Math.round((r - 0.006) / 0.0042) % 2 ? 0.8 : 0) : new THREE.Color('#f6f1e2'); }, [0.134, 0.048, 0.131], [0, 0.25, H]);
  { const g = new THREE.PlaneGeometry(0.066, 0.1, 1, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = 0.5 - p.getY(i) / 0.1; p.setXYZ(i, -p.getX(i), 0.0006 + 0.0012 * Math.sin(t * 7) ** 2, -t * 0.1); } g.computeVertexNormals(); put(g, (x, y, z) => mix('#f6f1e2', '#d8d0bb', z < -0.095 ? 0.8 : 0), [0.1, 0.0066, 0.1397], [0, 0.25, 0]); }
  return mergeGeometries(parts);
}
