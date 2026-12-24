// What makes the airplane look lived in: galley fronts, exit and lavatory doors, avionics racks, the
// hold's walls, the overhead switches, blankets, bottles and trays. Nothing here can be used, nothing
// has a clue on it, and whatever sticks out is above head height or part of something already solid.
import * as THREE from 'three';
import { NAVY, TANGERINE, CREAM, INK, AMBER } from './textures.js';

const rr = (c, x, y, w, h, r, fill, line, lw = 3) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = lw; c.stroke(); } };
const dot = (c, x, y, r, fill) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const word = (c, t, x, y, size, color = INK, max) => { c.fillStyle = color; c.font = `700 ${Math.round(size)}px 'Barlow Condensed', sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y, max); };
// a red quarter-turn latch
const latch = (c, x, y, s) => { rr(c, x - s * 0.5, y - s * 0.5, s, s, s * 0.14, '#7d858e', '#59616a', 2); rr(c, x - s * 0.13, y - s * 0.42, s * 0.26, s * 0.84, s * 0.1, '#d0402a'); };

// Under a galley counter: cart bays, a drawer stack, a waste flap (`bays` across)
export const drawGalleyFront = (bays) => (c, w, h) => {
  c.fillStyle = '#7b838d'; c.fillRect(0, 0, w, h); const bw = w / bays, names = ['CART', 'DRAWERS', 'CART', 'WASTE', 'CART', 'ICE', 'CART', 'DRAWERS'];
  for (let i = 0; i < bays; i++) {
    const x = i * bw + bw * 0.03, a = bw * 0.94, kind = names[i % names.length]; rr(c, x, h * 0.03, a, h * 0.87, 8, '#c3c9d1', '#6a727c', 3); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x + 6, h * 0.04, a - 12, h * 0.012);
    if (kind === 'DRAWERS') for (let k = 0; k < 4; k++) { rr(c, x + a * 0.06, h * (0.07 + k * 0.205), a * 0.88, h * 0.185, 5, '#cfd5dc', '#7c848e', 2); rr(c, x + a * 0.33, h * (0.105 + k * 0.205), a * 0.34, h * 0.035, 4, '#6d757f'); latch(c, x + a * 0.85, h * (0.165 + k * 0.205), h * 0.07); }
    else if (kind === 'WASTE') { rr(c, x + a * 0.14, h * 0.1, a * 0.72, h * 0.22, 6, '#aeb5be', '#6a727c', 3); word(c, 'PUSH', x + a / 2, h * 0.21, h * 0.09, '#39414b'); rr(c, x + a * 0.08, h * 0.4, a * 0.84, h * 0.45, 6, '#ccd2d9', '#7c848e', 2); latch(c, x + a * 0.82, h * 0.48, h * 0.08); word(c, 'WASTE', x + a * 0.4, h * 0.48, h * 0.08, '#39414b'); }
    else { rr(c, x + a * 0.08, h * 0.1, a * 0.84, h * 0.75, 6, '#d2d7de', '#7c848e', 3); rr(c, x + a * 0.3, h * 0.17, a * 0.4, h * 0.13, 5, '#f3efe4', '#7c848e', 2); word(c, kind === 'ICE' ? 'ICE' : `CART ${i + 1}`, x + a / 2, h * 0.236, Math.min(h * 0.085, a * (kind === 'ICE' ? 0.2 : 0.13))); for (const y of [0.4, 0.45, 0.5]) rr(c, x + a * 0.26, h * y, a * 0.48, h * 0.018, 3, '#8b939d'); latch(c, x + a * 0.2, h * 0.07, h * 0.08); latch(c, x + a * 0.8, h * 0.07, h * 0.08); rr(c, x + a * 0.2, h * 0.74, a * 0.6, h * 0.04, 4, '#a7aeb7'); }
  }
  c.fillStyle = '#272c34'; c.fillRect(0, h * 0.92, w, h * 0.08); c.fillStyle = TANGERINE; c.fillRect(0, h * 0.905, w, h * 0.014);
};
// What's printed on the chart and on the key card (just the look of it: no answers)
export function drawChartFace(c, w, h) {
  c.fillStyle = '#f4f0e6'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2b3850'; c.lineWidth = 3; c.strokeRect(10, 10, w - 20, h - 20); c.beginPath(); for (const y of [0.13, 0.62, 0.74]) { c.moveTo(10, h * y); c.lineTo(w - 10, h * y); } c.stroke();
  c.fillStyle = '#2b3850'; c.fillRect(24, h * 0.05, w * 0.5, 12); c.fillRect(24, h * 0.085, w * 0.32, 7);
  c.fillStyle = '#d8e6ea'; c.fillRect(13, h * 0.13 + 2, w - 26, h * 0.49 - 4); c.fillStyle = '#e2ddc4'; c.beginPath(); c.ellipse(w * 0.42, h * 0.42, w * 0.26, h * 0.1, -0.3, 0, 7); c.fill();
  c.strokeStyle = '#2b3850'; c.lineWidth = 2; for (const r of [0.12, 0.21, 0.3]) { c.beginPath(); c.arc(w * 0.42, h * 0.42, w * r, 0, 7); c.stroke(); } c.lineWidth = 6; c.beginPath(); c.moveTo(w * 0.9, h * 0.3); c.lineTo(w * 0.42, h * 0.42); c.stroke(); c.lineWidth = 3; c.setLineDash([10, 8]); c.beginPath(); c.moveTo(w * 0.42, h * 0.42); c.quadraticCurveTo(w * 0.1, h * 0.52, w * 0.22, h * 0.2); c.stroke(); c.setLineDash([]);
  c.beginPath(); c.moveTo(w * 0.1, h * 0.65); c.lineTo(w * 0.5, h * 0.65); c.lineTo(w * 0.85, h * 0.72); c.stroke(); c.fillStyle = '#8b93a2'; for (let i = 0; i < 6; i++) c.fillRect(24, h * (0.78 + i * 0.03), w * (0.5 + ((i * 7) % 4) * 0.1), 6);
}
export function drawKeyCard(c, w, h) { c.fillStyle = '#f2f5fa'; c.fillRect(0, 0, w, h); c.fillStyle = '#2b4a86'; c.fillRect(0, 0, w, h * 0.3); c.fillStyle = '#e8a23a'; c.beginPath(); c.moveTo(w * 0.08, h * 0.23); c.lineTo(w * 0.3, h * 0.06); c.lineTo(w * 0.22, h * 0.23); c.fill(); c.fillStyle = '#c9ced8'; c.fillRect(w * 0.07, h * 0.42, w * 0.2, h * 0.42); c.fillStyle = '#2b3850'; c.font = `700 ${h * 0.17}px sans-serif`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('CREW', w * 0.34, h * 0.52); c.fillStyle = '#8b93a2'; c.fillRect(w * 0.34, h * 0.68, w * 0.5, h * 0.06); c.fillRect(w * 0.34, h * 0.79, w * 0.36, h * 0.06); }
// Over a galley counter: ovens and a coffee maker, all asleep
export function drawOvens(c, w, h) {
  c.fillStyle = '#8b939d'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) { const x = w * (0.012 + i * 0.247), a = w * 0.235; rr(c, x, h * 0.05, a, h * 0.9, 10, '#c9ced5', '#5f6771', 3); if (i === 2) { rr(c, x + a * 0.12, h * 0.14, a * 0.76, h * 0.2, 6, '#2a3038'); for (let k = 0; k < 3; k++) dot(c, x + a * (0.28 + k * 0.22), h * 0.24, h * 0.045, ['#ffb84a', '#5a636e', '#5a636e'][k]); rr(c, x + a * 0.36, h * 0.38, a * 0.28, h * 0.12, 5, '#39414b'); rr(c, x + a * 0.24, h * 0.56, a * 0.52, h * 0.3, 14, '#3f2a1c', '#aeb5be', 5); word(c, 'COFFEE', x + a / 2, h * 0.71, h * 0.095, CREAM, a * 0.46); } else { rr(c, x + a * 0.08, h * 0.12, a * 0.84, h * 0.17, 5, '#2a3038'); word(c, 'OVEN READY', x + a * 0.36, h * 0.208, h * 0.085, AMBER, a * 0.44); dot(c, x + a * 0.72, h * 0.205, h * 0.05, '#aeb5be'); dot(c, x + a * 0.84, h * 0.205, h * 0.05, '#aeb5be'); rr(c, x + a * 0.08, h * 0.35, a * 0.84, h * 0.54, 8, '#b5bcc5', '#5f6771', 3); rr(c, x + a * 0.2, h * 0.43, a * 0.6, h * 0.24, 8, '#1f252d', '#7c848e', 4); rr(c, x + a * 0.2, h * 0.76, a * 0.6, h * 0.05, 6, '#69717b'); } }
}
// An exit door: its little window, the big lever, the slide's hump
export function drawExit(c, w, h) {
  c.fillStyle = '#d6d0c3'; c.fillRect(0, 0, w, h); rr(c, w * 0.03, h * 0.012, w * 0.94, h * 0.976, 26, '#cfc9bb', '#8d877a', 6); rr(c, w * 0.33, h * 0.17, w * 0.34, h * 0.16, w * 0.13, '#0c1626', '#efe9dc', 14); rr(c, w * 0.33, h * 0.17, w * 0.34, h * 0.16, w * 0.13, null, '#8d877a', 4);
  rr(c, w * 0.12, h * 0.38, w * 0.76, h * 0.15, 18, '#bdb7a9', '#8d877a', 4); rr(c, w * 0.18, h * 0.435, w * 0.52, h * 0.04, 14, '#8d959f', '#5a626c', 4); dot(c, w * 0.72, h * 0.455, w * 0.055, '#d0402a'); word(c, 'CREW ONLY', w * 0.5, h * 0.402, h * 0.026, '#4c463c');
  c.strokeStyle = '#d0402a'; c.lineWidth = 7; c.beginPath(); c.arc(w * 0.45, h * 0.455, w * 0.3, -0.75, 0.1); c.stroke(); rr(c, w * 0.09, h * 0.6, w * 0.82, h * 0.32, 30, '#c4beb0', '#8d877a', 5); c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(w * 0.15, h * 0.615, w * 0.7, h * 0.012); word(c, 'SLIDE STOWED INSIDE', w / 2, h * 0.76, h * 0.032, '#5c564a');
}
// A folding lavatory door
export function drawLav(c, w, h) {
  c.fillStyle = '#b9b3a5'; c.fillRect(0, 0, w, h); for (const x of [0.03, 0.51]) { rr(c, w * x, h * 0.012, w * 0.46, h * 0.95, 10, '#d3cdbf', '#8d877a', 4); rr(c, w * (x + 0.05), h * 0.06, w * 0.36, h * 0.36, 8, null, 'rgba(120,112,98,0.6)', 3); rr(c, w * (x + 0.05), h * 0.52, w * 0.36, h * 0.38, 8, null, 'rgba(120,112,98,0.6)', 3); }
  c.fillStyle = '#6b6558'; c.fillRect(w * 0.49, h * 0.012, w * 0.02, h * 0.95); rr(c, w * 0.58, h * 0.445, w * 0.32, h * 0.05, 8, '#d0402a', '#5a2015', 3); word(c, 'OUT OF ORDER', w * 0.74, h * 0.471, h * 0.022, '#fff3e4', w * 0.29); rr(c, w * 0.1, h * 0.445, w * 0.28, h * 0.05, 10, '#8d959f', '#5a626c', 3); c.fillStyle = '#2a2f37'; c.fillRect(0, h * 0.965, w, h * 0.035);
}
// Two square meters of the holds' walls: quilted lining between riveted frames
export function drawHoldWall(c, w, h) {
  c.fillStyle = '#9aa3ad'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(60,70,82,0.28)'; c.lineWidth = 2.5; for (let i = -8; i <= 8; i++) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(i * w / 8, 0); c.lineTo(i * w / 8 + s * h, h); c.stroke(); }
  for (let i = 0; i < 8; i++) for (let j = 0; j < 9; j++) if ((i + j) % 2 === 0) dot(c, i * w / 8, j * h / 8, 4, 'rgba(230,236,242,0.55)');
  for (const x of [0, w]) { c.fillStyle = '#868f9a'; c.fillRect(x - w * 0.035, 0, w * 0.07, h); } for (const y of [0, h * 0.94]) { c.fillStyle = '#868f9a'; c.fillRect(0, y, w, h * 0.06); } for (let k = 0; k < 12; k++) for (const [x, y] of [[w * 0.018, (k + 0.5) * h / 12], [w * 0.982, (k + 0.5) * h / 12], [(k + 0.5) * w / 12, h * 0.03], [(k + 0.5) * w / 12, h * 0.97]]) { dot(c, x, y + 1.5, 5, 'rgba(30,36,44,0.45)'); dot(c, x, y, 4.4, '#bcc4cd'); }
}
// The holds' floor: tread plate and roller tracks
export function drawHoldFloor(c, w, h) {
  c.fillStyle = '#5f666f'; c.fillRect(0, 0, w, h); c.lineCap = 'round'; for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { const x = (i + 0.5) * w / 16, y = (j + 0.5) * h / 16, s = (i + j) % 2 ? 1 : -1; c.lineWidth = 6; c.strokeStyle = 'rgba(20,24,30,0.4)'; c.beginPath(); c.moveTo(x - 8, y - 8 * s + 2); c.lineTo(x + 8, y + 8 * s + 2); c.stroke(); c.strokeStyle = 'rgba(190,200,212,0.35)'; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 8, y - 8 * s); c.lineTo(x + 8, y + 8 * s); c.stroke(); }
  c.fillStyle = '#3f464f'; c.fillRect(w * 0.44, 0, w * 0.12, h); for (let j = 0; j < 8; j++) { rr(c, w * 0.455, (j + 0.2) * h / 8, w * 0.09, h * 0.055, 8, '#aab3bd', '#2a3038', 3); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(w * 0.462, (j + 0.27) * h / 8, w * 0.076, 4); }
}
// A rack of black boxes
export const drawRack = (cols) => (c, w, h) => {
  c.fillStyle = '#1c2128'; c.fillRect(0, 0, w, h); const names = ['FMC 1', 'ADIRU', 'VHF 3', 'TCAS', 'SATCOM', 'ACARS', 'XPDR', 'YAW DMP', 'CABIN', 'WXR', 'DME', 'SPARE'];
  for (let j = 0; j < 5; j++) for (let i = 0; i < cols; i++) { const x = (i + 0.03) * w / cols, y = (j + 0.05) * h / 5, a = w / cols * 0.94, b = h / 5 * 0.84, k = (i * 5 + j * 3) % 12; rr(c, x, y, a, b, 5, ['#3b424d', '#434b57', '#353c46'][(i + j) % 3], '#0f1318', 3); rr(c, x + a * 0.08, y + b * 0.1, a * 0.5, b * 0.18, 3, '#d8dde2'); word(c, names[k], x + a * 0.33, y + b * 0.2, b * 0.16, INK, a * 0.46); for (const [p, q] of [[0.05, 0.93], [0.95, 0.93], [0.95, 0.07]]) dot(c, x + a * p, y + b * q, 3.5, '#9aa3ad'); for (let v = 0; v < 5; v++) { c.fillStyle = '#14181e'; c.fillRect(x + a * 0.1, y + b * (0.42 + v * 0.085), a * 0.48, b * 0.04); } rr(c, x + a * 0.68, y + b * 0.38, a * 0.12, b * 0.46, 6, null, '#9aa3ad', 5); dot(c, x + a * 0.87, y + b * 0.3, 4.5, k % 3 ? '#4cff7a' : '#ffb000'); }
};
// The switches round the fuel panel over the pilots' heads (its own place left empty)
export function drawOverhead(c, w, h) {
  c.fillStyle = '#2f3641'; c.fillRect(0, 0, w, h); const groups = [[0.04, 0.05, 0.44, 0.27, 'HYDRAULIC'], [0.52, 0.05, 0.44, 0.27, 'ELECTRICAL'], [0.04, 0.35, 0.44, 0.22, 'AIR'], [0.52, 0.35, 0.44, 0.22, 'ANTI ICE'], [0.04, 0.6, 0.18, 0.36, 'LIGHTS'], [0.78, 0.6, 0.18, 0.36, 'WIPERS']];
  for (const [x, y, a, b, t] of groups) { rr(c, w * x, h * y, w * a, h * b, 8, '#39414d', '#8b95a3', 2); word(c, t, w * (x + a / 2), h * (y + 0.025), h * 0.022, '#cfd8e2', w * a * 0.9); const nx = Math.round(a / 0.07), ny = Math.max(2, Math.round((b - 0.06) / 0.075)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const px = w * (x + (i + 0.5) * a / nx), py = h * (y + 0.06 + (j + 0.5) * (b - 0.07) / ny); if ((i + j) % 3) { rr(c, px - w * 0.013, py - h * 0.013, w * 0.026, h * 0.026, 4, '#12161c', '#7b8593', 2); c.fillStyle = (i * 3 + j) % 4 ? '#24465e' : '#7a5a1c'; c.fillRect(px - w * 0.009, py - h * 0.007, w * 0.018, h * 0.006); } else { dot(c, px, py, w * 0.012, '#12161c'); c.strokeStyle = '#c9d2dc'; c.lineWidth = 4; c.beginPath(); c.moveTo(px, py); c.lineTo(px, py - h * 0.018); c.stroke(); } } }
}
// A meter of a freight crate
export function drawPlanks(c, w, h) {
  c.fillStyle = '#5e442c'; c.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { const y = i * h / 6 + 3, b = h / 6 - 6; c.fillStyle = ['#9a7650', '#8d6b47', '#a27e57'][i % 3]; c.fillRect(0, y, w, b); c.strokeStyle = 'rgba(70,45,22,0.3)'; c.lineWidth = 2; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(0, y + b * (0.2 + k * 0.2)); c.bezierCurveTo(w * 0.3, y + b * (0.1 + k * 0.22), w * 0.7, y + b * (0.32 + k * 0.17), w, y + b * (0.2 + k * 0.2)); c.stroke(); } }
  for (const x of [0.04, 0.9]) { c.fillStyle = '#7c5c3b'; c.fillRect(w * x, 0, w * 0.06, h); for (let i = 0; i < 6; i++) dot(c, w * (x + 0.03), (i + 0.5) * h / 6, 4, '#d3d8dd'); }
}
const drawDreams = (c, w, h) => { c.fillStyle = NAVY; c.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) dot(c, w * ((i * 0.37) % 1), h * ((i * 0.61) % 0.7), 1.5 + (i % 3), CREAM); dot(c, w * 0.68, h * 0.3, h * 0.17, '#ffe6a6'); dot(c, w * 0.75, h * 0.26, h * 0.15, NAVY); word(c, 'REST WELL', w / 2, h * 0.72, h * 0.16, TANGERINE); word(c, 'THE SKY WILL WAIT', w / 2, h * 0.87, h * 0.085, CREAM, w * 0.9); c.strokeStyle = '#d9d4ca'; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10); };

export function furnish({ m, add, bk, bbox, pic, M, G, U, L, HATCH_FWD, HATCH_AFT, theo, PANE }) {
  const H = Math.PI / 2, TOP = M('#d9d4ca', { roughness: 0.4 }), STEEL = M('#b9c0c8', { roughness: 0.4, metalness: 0.4 }), DARK = M('#2a2f37', { roughness: 0.6 }), GRAY = M('#8a929c', { roughness: 0.5, metalness: 0.3 }), RED = M('#d0402a', { roughness: 0.5 }), YELLOW = M('#f2c230', { roughness: 0.5 });
  // ----- The forward galley -----
  pic(3.4, 0.94, drawGalleyFront(7), [-2.288, 0.475, -26.3], [0, H, 0], 1536); pic(1.4, 0.94, drawGalleyFront(3), [2.488, 0.475, -27.3], [0, -H, 0], 768); pic(0.75, 0.94, drawGalleyFront(1), [2.875, 0.475, -26.588], [0, 0, 0], 384); pic(0.95, 0.94, drawGalleyFront(2), [-2.775, 0.475, -24.588], [0, 0, 0], 512);
  bbox([2.47, 0.95, -28], [3.25, 0.985, -26.57], TOP); pic(2.9, 0.72, drawOvens, [0, 1.56, -27.985], [0, 0, 0], 1280);
  for (let z = -27.6; z < -24.8; z += 0.55) bbox([-2.48, 1.46, z + 0.18], [-2.465, 1.5, z + 0.3], RED);
  for (let x = -1.45; x < 1.5; x += 0.42) { bbox([x + 0.12, 0.84, -27.29], [x + 0.26, 0.875, -27.275], GRAY); bbox([x + 0.05, 0.12, -27.29], [x + 0.33, 0.16, -27.28], GRAY); }
  for (const [x, col] of [[2.75, '#e6e0d2'], [2.95, '#f2a65a'], [3.1, '#7fb0d8']]) bk(G.cyl, M(col, { roughness: 0.5 }), [x, 1.1, -27.7], [0, 0, 0], [0.045, 0.23, 0.045]);
  // ----- The aft galley -----
  pic(6.5, 0.98, drawGalleyFront(12), [0, 0.49, 28.888], [0, Math.PI, 0], 2048);
  for (const s of [-1, 1]) { pic(3.4, 0.98, drawGalleyFront(7), [s * 2.388, 0.49, 27.2], [0, -s * H, 0], 1536); pic(0.85, 0.98, drawGalleyFront(2), [s * 2.825, 0.49, 25.488], [0, Math.PI, 0], 512); bbox([s > 0 ? 2.375 : -3.25, 1.0, 25.475], [s > 0 ? 3.25 : -2.375, 1.03, 28.9], TOP); }
  for (let x = -3.2; x < 3.2; x += 0.8) bbox([x + 0.6, 1.72, 29.172], [x + 0.68, 1.76, 29.186], RED);
  for (let i = 0; i < 5; i++) bk(G.cyl, M('#ffffff', { roughness: 0.4 }), [2.6 + (i % 2) * 0.12, 1.085, 26.2 + i * 0.12], [0, 0, 0], [0.04, 0.1, 0.04]); for (const z of [27.3, 27.65]) { bk(G.cyl, STEEL, [2.95, 1.17, z], [0, 0, 0], [0.09, 0.28, 0.09]); bk(G.cyl, DARK, [2.95, 1.325, z], [0, 0, 0], [0.06, 0.04, 0.06]); }
  for (let i = 0; i < 4; i++) bbox([-3.05, 1.03 + i * 0.05, 26.0], [-2.6, 1.07 + i * 0.05, 26.6], M(['#e6e0d2', '#c9d4e6'][i % 2], { roughness: 0.8 }));
  // ----- The two hatches: a lit shaft you can see down -----
  for (const [key, at, r] of [['holeFwd', HATCH_FWD, 0.48], ['holeAft', HATCH_AFT, 0.38]]) {
    const g = add(new THREE.Group()); g.position.set(at[0], 0, at[2]); const mat = M('#6d757f', { roughness: 0.7 }), edge = YELLOW;
    for (let k = 0; k < 4; k++) { const side = new THREE.Group(); side.rotation.y = k * H; const wall = new THREE.Mesh(new THREE.PlaneGeometry(2 * r, 0.35), mat); wall.position.set(0, -0.175, -r); const lip = new THREE.Mesh(new THREE.PlaneGeometry(2 * r, 0.05), edge); lip.position.set(0, -0.03, -r + 0.004); side.add(wall, lip); g.add(side); }
    m[key] = g; g.visible = false;
  }
  // ----- The lounge: cushions on the sofas, a paneled bar with juice bottles -----
  for (const s of [-1, 1]) for (const [z, col] of [[-19.3, TANGERINE], [-17.1, '#7fb0d8']]) { if (s > 0 && z < -19) continue; bk(G.box, M(col, { roughness: 0.95 }), [s * 2.1, U.floor + 0.64, z], [0, 0, s * 0.3], [0.1, 0.36, 0.36]); }
  pic(2.8, 1.02, (c, w, h) => { c.fillStyle = '#3a2a20'; c.fillRect(0, 0, w, h); for (let i = 0; i < 28; i++) { rr(c, (i + 0.1) * w / 28, h * 0.05, w / 28 * 0.8, h * 0.83, 6, i % 2 ? '#6b4a34' : '#5e402c'); c.fillStyle = 'rgba(255,220,180,0.13)'; c.fillRect((i + 0.18) * w / 28, h * 0.05, 4, h * 0.83); } c.fillStyle = TANGERINE; c.fillRect(0, h * 0.02, w, h * 0.02); c.fillStyle = '#1d150f'; c.fillRect(0, h * 0.92, w, h * 0.08); }, [-1.588, U.floor + 0.52, -12.4], [0, H, 0], 1024);
  ['#f2a65a', '#d66b6b', '#7aa35a', '#f2d27a', '#8a6ad0'].forEach((col, i) => { bk(G.cyl, M(col, { roughness: 0.25 }), [-2.24, U.floor + 1.22, -13.4 + i * 0.17], [0, 0, 0], [0.04, 0.26, 0.04]); bk(G.cyl, TOP, [-2.24, U.floor + 1.38, -13.4 + i * 0.17], [0, 0, 0], [0.018, 0.08, 0.018]); });
  for (let i = 0; i < 4; i++) bk(G.cyl, M('#dfe9f2', { roughness: 0.15 }), [-1.95, U.floor + 1.15, -12.1 + i * 0.13], [0, 0, 0], [0.035, 0.12, 0.035]);
  // ----- The crew rest: made-up top bunks, reading lamps, a ladder each side, a picture -----
  for (const s of [-1, 1]) {
    bk(G.box, M('#f4f0e6', { roughness: 0.95 }), [s * 1.75, U.floor + 1.49, -24.05], [0, 0, 0], [0.5, 0.12, 0.32]); for (let i = 0; i < 2; i++) bk(G.box, M(i ? '#e08a5a' : '#3a5a8a', { roughness: 0.95 }), [s * 1.75, U.floor + 1.475 + i * 0.09, -21.85], [0, 0, 0], [0.6 - i * 0.06, 0.08, 0.42 - i * 0.04]);
    bk(G.box, M('#3a5a8a', { roughness: 0.95 }), [s * 1.77, U.floor + 1.45, -22.75], [0, 0, 0], [1.14, 0.05, 1.3]);
    for (const y of [0.55, 0.85, 1.15]) bbox([s > 0 ? 1.105 : -1.145, U.floor + y, -21.95], [s > 0 ? 1.145 : -1.105, U.floor + y + 0.03, -21.55], GRAY); for (const z of [-21.97, -21.53]) bbox([s > 0 ? 1.105 : -1.145, U.floor + 0.05, z - 0.015], [s > 0 ? 1.145 : -1.105, U.floor + 1.6, z + 0.015], GRAY);
    bk(G.sphere, M('#ffe6b8', { emissive: '#ffcf8a', emissiveIntensity: 1.2 }), [s * 2.33, U.floor + 1.02, -24.0], [0, 0, 0], [0.05, 0.05, 0.05]);
  }
  pic(0.62, 0.4, drawDreams, [1.55, U.floor + 1.72, -20.562], [0, Math.PI, 0], 512);
  // ----- The cockpit: overhead switches, side windows, seat pockets -----
  pic(1.96, 1.96, drawOverhead, [0, U.ceil - 0.044, -26.2], [H, 0, 0], 1024);
  for (const s of [-1, 1]) { const x = s * 2.392; bk(new THREE.PlaneGeometry(0.62, 0.44), PANE, [s * 2.375, U.floor + 1.34, -26.72], [0, -s * H, 0]); for (const [y, z, a, b] of [[1.34, -27.05, 0.5, 0.05], [1.34, -26.39, 0.5, 0.05], [1.585, -26.72, 0.05, 0.71], [1.095, -26.72, 0.05, 0.71]]) bk(G.box, DARK, [x, U.floor + y, z], [0, 0, 0], [0.05, a, b]); bbox([s * 0.62 - 0.19, U.floor + 0.66, -25.915], [s * 0.62 + 0.19, U.floor + 0.92, -25.895], M('#59616c', { roughness: 0.9 })); }
  // ----- Below: racks, cable looms -----
  pic(1.3, 1.6, drawRack(4), [1.576, L.floor + 0.95, -24.9], [0, -H, 0], 1024); pic(1.7, 1.6, drawRack(5), [1.576, L.floor + 0.95, -23.1], [0, -H, 0], 1024);
  [[1.18, '#3a6ad6'], [1.26, '#e8e8e8'], [1.34, '#5a636e'], [1.42, '#e08a3a'], [1.5, '#5a636e']].forEach(([x, col], i) => bk(G.cyl, M(col, { roughness: 0.7 }), [x, L.ceil - 0.045 - (i % 2) * 0.02, -25], [H, 0, 0], [0.026, 5.9, 0.026])); for (let z = -27.6; z < -22.2; z += 0.9) bbox([1.14, L.ceil - 0.1, z], [1.54, L.ceil, z + 0.03], DARK);
  { const soot = pic(0.9, 0.7, (c, w, h) => { c.clearRect(0, 0, w, h); const g = c.createRadialGradient(w / 2, h * 0.6, 4, w / 2, h * 0.5, h * 0.5); g.addColorStop(0, 'rgba(12,10,8,0.95)'); g.addColorStop(0.5, 'rgba(20,16,12,0.75)'); g.addColorStop(1, 'rgba(20,16,12,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }, [1.568, L.floor + 1.2, -24.9], [0, -H, 0], 256); soot.material.transparent = true; soot.material.emissiveIntensity = 0; soot.material.depthWrite = false; }
  // ----- People: Mags's jacket, badge and arms; Winnie's and Theo's hands -----
  const part = (g, geo, mat, pos, rot = [0, 0, 0], scale = [1, 1, 1]) => { const o = new THREE.Mesh(geo, mat); o.position.set(...pos); o.rotation.set(...rot); o.scale.set(...scale); g.add(o); return o; };
  const arm = (g, from, to, r, mat, hand) => { const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), d = b.clone().sub(a), o = part(g, new THREE.CapsuleGeometry(r, d.length(), 5, 12), mat, a.clone().add(b).multiplyScalar(0.5).toArray()); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); part(g, new THREE.SphereGeometry(r * 1.12, 12, 10), hand, to); };
  { const g = m.npcs.mags, h = 1.55, sleeve = M('#253a63', { roughness: 0.8 }), glove = M('#e9b58c', { roughness: 0.6 }); arm(g, [-0.27, h - 0.62, 0], [-0.33, 0.62, -0.12], 0.055, sleeve, glove); arm(g, [0.27, h - 0.62, 0], [0.33, 0.94, -0.2], 0.055, sleeve, glove); for (let i = 0; i < 3; i++) part(g, new THREE.SphereGeometry(0.017, 8, 6), M('#e0b85a', { metalness: 0.6, roughness: 0.3 }), [0, 0.78 - i * 0.13, -0.272]); part(g, new THREE.TorusGeometry(0.274, 0.012, 6, 28), M(TANGERINE, { roughness: 0.7 }), [0, 0.36, 0], [H, 0, 0]); part(g, new THREE.CylinderGeometry(0.15, 0.17, 0.075, 20), M('#1f3157', { roughness: 0.8 }), [0.04, h - 0.01, 0.03], [0.12, 0, -0.12]); part(g, new THREE.TorusGeometry(0.168, 0.012, 6, 24), M(TANGERINE, { roughness: 0.7 }), [0.04, h - 0.035, 0.03], [H + 0.12, 0.12, 0]); }
  { const g = m.npcs.winnie, wool = M('#c9a0d0', { roughness: 0.95 }), hand = M('#f0cba8', { roughness: 0.6 }); for (const s of [-1, 1]) arm(g, [s * 0.215, 0.84, 0], [s * 0.1, 0.68, -0.25], 0.045, wool, hand); part(g, new THREE.SphereGeometry(0.07, 14, 10), M(TANGERINE, { roughness: 1 }), [0, 0.63, -0.27]); for (const s of [-1, 1]) part(g, new THREE.CylinderGeometry(0.006, 0.006, 0.26, 6), GRAY, [s * 0.05, 0.74, -0.28], [0.3, 0, s * 0.55]); }
  { const g = theo, sleeve = M('#5aa36a', { roughness: 0.8 }), hand = M('#f0cba8', { roughness: 0.6 }); for (const s of [-1, 1]) arm(g, [-0.02, 0.72, s * 0.17], [-0.24, 0.68, s * 0.1], 0.036, sleeve, hand); }
}
