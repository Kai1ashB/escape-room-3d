// Bright City's streets: what's painted on the outside of each panel (a building front per panel), the
// scenes on the inside, and the things standing about in the gutters. All of it is decoration: nothing here
// can be used, and whatever stands on the ground is solid.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { raincoat, rubberBoots } from '../raincoat.js';
import { INK, PAPER, YELLOW, RED, BLUE, PINK, GREEN, ORANGE, PURPLE, drawHalftone, drawCover, drawSign, drawSfx, rng } from './textures.js';
import { bow } from '../shapes.js';

// One stretch of wall, in meters. A longer wall repeats it.
export const FACE_W = 4.5, FACE_H = 3.3;
const HEAD = (px) => `${Math.round(px)}px Bangers, 'Comic Neue', sans-serif`;

// Everything below draws in meters (0 to FACE_W, 0 at the top to FACE_H at the sidewalk)
function meters(c, w, h) { c.save(); c.scale(w / FACE_W, h / FACE_H); c.lineJoin = 'round'; c.lineCap = 'round'; return () => c.restore(); }
function shape(c, fill, line, path) { c.beginPath(); path(); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = INK; c.lineWidth = line; c.stroke(); } }
const rect = (c, x, y, w, h, fill, line = 0.035, r = 0) => shape(c, fill, line, () => (r ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h)));
const round = (c, x, y, r, fill, line = 0.03) => shape(c, fill, line, () => c.arc(x, y, r, 0, Math.PI * 2));
const poly = (c, pts, fill, line = 0.035) => shape(c, fill, line, () => { pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); });
const word = (c, text, x, y, size, fill = INK, rot = 0) => { c.save(); c.translate(x, y); c.rotate(rot); c.font = HEAD(100); c.scale(size / 100, size / 100); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = fill; c.fillText(text, 0, 0); c.restore(); };
function dots(c, x, y, w, h, color, step = 0.13, r0 = 0.045) { // a halftone fade, thicker toward the bottom
  c.fillStyle = color;
  for (let j = 0; j * step < h; j++) for (let i = 0; i * step * 1.1 < w; i++) { const r = r0 * Math.min(1, 0.15 + (j * step) / h); c.beginPath(); c.arc(x + (i + (j % 2) / 2) * step * 1.1, y + j * step, r, 0, 7); c.fill(); }
}
function bricks(c, base, line, y0 = 0, y1 = FACE_H, seed = 3) {
  c.fillStyle = base; c.fillRect(0, y0, FACE_W, y1 - y0);
  const r = rng(seed), bw = FACE_W / 10, bh = 0.165;
  for (let j = 0, y = y0; y < y1; j++, y += bh) for (let i = -1; i < 10; i++) {
    const x = i * bw + (j % 2) * (bw / 2), v = r();
    if (v > 0.72) { c.fillStyle = v > 0.87 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.1)'; c.fillRect(x, y, bw, bh); if (i === 9 && j % 2) c.fillRect(-bw / 2, y, bw / 2, bh); }
    if (v < 0.4) { c.strokeStyle = line; c.lineWidth = 0.016; c.beginPath(); c.moveTo(x + 0.02, y + bh); c.lineTo(x + bw * 0.9, y + bh); c.lineTo(x + bw * 0.9, y + 0.03); c.stroke(); }
  }
}
// a window: frame, glass with a shine, curtains or a silhouette, a sill
function pane(c, x, y, w, h, { frame = '#ffffff', glass = '#7fc8ff', arch = false, inside = null, sill = true } = {}) {
  const outline = (o) => { if (arch) { c.moveTo(x - o, y + h + o); c.lineTo(x - o, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2 + o, Math.PI, 0); c.lineTo(x + w + o, y + h + o); c.closePath(); } else c.rect(x - o, y - o, w + 2 * o, h + 2 * o); };
  shape(c, frame, 0.035, () => outline(0.08)); shape(c, glass, 0.028, () => outline(0));
  c.save(); c.beginPath(); outline(0); c.clip();
  inside?.(x, y, w, h);
  c.fillStyle = 'rgba(255,255,255,0.5)'; for (const [a, b] of [[0.1, 0.2], [0.38, 0.08]]) { c.beginPath(); c.moveTo(x + w * (a + 0.4), y); c.lineTo(x + w * (a + 0.4 + b), y); c.lineTo(x + w * (a + b - 0.1), y + h); c.lineTo(x + w * (a - 0.1), y + h); c.fill(); }
  c.restore();
  c.strokeStyle = INK; c.lineWidth = 0.024; c.beginPath(); c.moveTo(x + w / 2, y + (arch ? 0.02 : 0)); c.lineTo(x + w / 2, y + h); c.moveTo(x, y + h * 0.52); c.lineTo(x + w, y + h * 0.52); c.stroke();
  if (sill) rect(c, x - 0.16, y + h + 0.07, w + 0.32, 0.12, frame);
}
const curtains = (c, color) => (x, y, w, h) => { for (const s of [0, 1]) shape(c, color, 0.02, () => { const a = x + s * w, k = s ? -1 : 1; c.moveTo(a, y); c.lineTo(a + k * w * 0.42, y); c.quadraticCurveTo(a + k * w * 0.32, y + h * 0.6, a + k * w * 0.08, y + h); c.lineTo(a, y + h); c.closePath(); }); };
const sidewalk = (c, color = '#8f98a5') => { rect(c, -0.1, FACE_H - 0.2, FACE_W + 0.2, 0.3, color); for (let i = 0; i < 6; i++) { c.strokeStyle = 'rgba(17,17,17,0.55)'; c.lineWidth = 0.02; c.beginPath(); c.moveTo(i * 0.75 + 0.3, FACE_H - 0.2); c.lineTo(i * 0.75 + 0.3, FACE_H); c.stroke(); } };
const awning = (c, x, y, w, h, a, b, n = 8) => { for (let i = 0; i < n; i++) shape(c, i % 2 ? b : a, 0.03, () => { const p = w / n; c.moveTo(x + i * p, y); c.lineTo(x + (i + 1) * p, y); c.lineTo(x + (i + 1) * p, y + h); c.arc(x + (i + 0.5) * p, y + h, p / 2, 0, Math.PI); c.closePath(); }); };
const bunting = (c, y, colors, n = 9) => { c.strokeStyle = INK; c.lineWidth = 0.025; for (let i = 0; i < 3; i++) { const p = FACE_W / 3; c.beginPath(); c.moveTo(i * p, y); c.quadraticCurveTo((i + 0.5) * p, y + 0.36, (i + 1) * p, y); c.stroke(); } for (let i = 0; i < n; i++) { const t = ((i + 0.5) % 3) / 3, x = (i + 0.5) * FACE_W / n, s = y + 0.72 * t * (1 - t); poly(c, [[x - 0.14, s], [x + 0.14, s], [x, s + 0.3]], colors[i % colors.length], 0.025); } };
const mini = (c, x, y, w, h, draw) => { const q = document.createElement('canvas'); q.width = 256; q.height = Math.round(256 * h / w); draw(q.getContext('2d'), q.width, q.height); c.drawImage(q, x, y, w, h); rect(c, x, y, w, h, null, 0.03); };

export const FACADES = {
  hq(c) { // a brownstone with capes drying in the window
    bricks(c, '#e8894a', 'rgba(110,40,0,0.5)', 0, FACE_H, 5); dots(c, 0, 1.9, FACE_W, 1.2, 'rgba(120,40,0,0.22)');
    rect(c, -0.1, -0.1, FACE_W + 0.2, 0.32, '#fff1cc'); for (let i = 0; i < 12; i++) rect(c, i * 0.375 + 0.08, 0.22, 0.2, 0.13, '#fff1cc', 0.025);
    pane(c, 0.55, 0.75, 0.95, 1.2, { frame: '#fff1cc', glass: '#ffe680', inside: curtains(c, RED) });
    pane(c, 3.0, 0.75, 0.95, 1.2, { frame: '#fff1cc', glass: '#8fd8ff', inside: (x, y, w, h) => { shape(c, '#3a4a78', 0, () => { c.arc(x + w * 0.55, y + h * 0.5, 0.17, 0, 7); }); shape(c, '#3a4a78', 0, () => { c.moveTo(x + w * 0.2, y + h); c.quadraticCurveTo(x + w * 0.55, y + h * 0.45, x + w * 0.95, y + h); }); } });
    for (const x of [0.5, 2.95]) { rect(c, x - 0.05, 2.18, 1.15, 0.24, '#8a5a3a'); for (let i = 0; i < 6; i++) round(c, x + 0.08 + i * 0.18, 2.12, 0.1, i % 2 ? GREEN : '#2fae68', 0.022); for (const i of [0, 2, 5]) round(c, x + 0.1 + i * 0.18, 2.05, 0.055, [PINK, YELLOW, RED][i % 3], 0.018); }
    c.strokeStyle = INK; c.lineWidth = 0.022; c.beginPath(); c.moveTo(1.62, 0.72); c.quadraticCurveTo(2.25, 0.95, 2.86, 0.72); c.stroke();
    for (const [x, col] of [[1.95, YELLOW], [2.42, BLUE]]) poly(c, [[x - 0.13, 0.84], [x + 0.13, 0.84], [x + 0.24, 1.5], [x + 0.06, 1.42], [x - 0.08, 1.52], [x - 0.24, 1.42]], col, 0.028);
    mini(c, 1.93, 1.75, 0.62, 0.84, (q, w, h) => drawCover(q, w, h, { issue: '#27', bg: '#46b3ff' })); sidewalk(c, '#a08a78');
  },
  fire(c) { // red brick, arched windows, a crest and hoses
    bricks(c, '#d9423a', 'rgba(80,0,0,0.5)', 0, FACE_H, 9); dots(c, 0, 2.0, FACE_W, 1.1, 'rgba(90,0,0,0.25)');
    rect(c, -0.1, -0.1, FACE_W + 0.2, 0.36, '#f4f1e6'); rect(c, -0.1, 0.36, FACE_W + 0.2, 0.09, '#ffcc44'); rect(c, -0.1, 2.42, FACE_W + 0.2, 0.14, '#f4f1e6');
    pane(c, 0.35, 0.8, 0.8, 1.35, { frame: '#f4f1e6', arch: true, glass: '#9fdcff' }); pane(c, 3.35, 0.8, 0.8, 1.35, { frame: '#f4f1e6', arch: true, glass: '#9fdcff', inside: (x, y, w, h) => { round(c, x + w * 0.5, y + h * 0.62, 0.15, '#f6c9a0', 0.02); shape(c, RED, 0.02, () => { c.arc(x + w * 0.5, y + h * 0.58, 0.18, Math.PI, 0); c.closePath(); }); rect(c, x + w * 0.2, y + h * 0.75, w * 0.6, h * 0.3, ORANGE, 0.02); } });
    const s = [2.25, 1.4]; poly(c, [[s[0] - 0.55, s[1] - 0.55], [s[0], s[1] - 0.72], [s[0] + 0.55, s[1] - 0.55], [s[0] + 0.5, s[1] + 0.25], [s[0], s[1] + 0.7], [s[0] - 0.5, s[1] + 0.25]], '#ffcc44', 0.05); word(c, '9', s[0], s[1] - 0.02, 0.85, RED); word(c, 'BRIGHT CITY', s[0], s[1] - 0.47, 0.125);
    for (const x of [1.42, 3.08]) { rect(c, x - 0.05, 0.62, 0.1, 0.16, '#555b66', 0.02); poly(c, [[x - 0.17, 0.78], [x + 0.17, 0.78], [x + 0.12, 1.12], [x - 0.12, 1.12]], '#ffe680', 0.028); }
    rect(c, 0.45, 2.68, 0.7, 0.34, '#c0c8d0'); for (const x of [0.62, 0.98]) { round(c, x, 2.85, 0.1, '#ffcc44'); round(c, x, 2.85, 0.03, INK, 0); } word(c, 'NO PARKING. EVER.', 2.95, 2.83, 0.22, '#ffffff'); sidewalk(c);
  },
  fair(c) { // striped canvas, bulbs and bills
    for (let i = 0; i < 10; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#ff5a72'; c.fillRect(i * 0.45, 0, 0.46, FACE_H); c.strokeStyle = 'rgba(17,17,17,0.6)'; c.lineWidth = 0.02; c.beginPath(); c.moveTo(i * 0.45, 0); c.lineTo(i * 0.45, FACE_H); c.stroke(); } dots(c, 0, 1.9, FACE_W, 1.3, 'rgba(120,0,60,0.18)');
    awning(c, 0, -0.05, FACE_W, 0.34, BLUE, YELLOW, 10); bunting(c, 0.68, [YELLOW, GREEN, BLUE, PURPLE, ORANGE]);
    rect(c, 1.0, 1.32, 2.5, 0.82, PURPLE, 0.05, 0.12); for (let i = 0; i < 13; i++) for (const y of [1.4, 2.06]) round(c, 1.13 + i * 0.187, y, 0.042, (i + (y > 2 ? 1 : 0)) % 2 ? '#fff6c0' : YELLOW, 0.014); word(c, 'FUN THIS WAY', 2.25, 1.75, 0.42, '#ffffff', -0.04);
    for (const [x, t, col, r] of [[0.52, 'RINGS', YELLOW, -0.07], [3.98, 'DUCKS', '#9fe8ff', 0.06]]) { c.save(); c.translate(x, 1.75); c.rotate(r); rect(c, -0.32, -0.42, 0.64, 0.84, col); word(c, t, 0, -0.25, 0.2); round(c, 0, 0.12, 0.17, t === 'DUCKS' ? YELLOW : 'rgba(0,0,0,0)', 0.035); if (t === 'DUCKS') { poly(c, [[0.14, 0.08], [0.29, 0.13], [0.14, 0.18]], ORANGE, 0.02); round(c, 0.06, 0.06, 0.025, INK, 0); } else round(c, 0.02, 0.14, 0.1, null, 0.035); c.restore(); }
    for (let i = 0; i < 5; i++) { rect(c, i * 0.9 + 0.02, 2.45, 0.86, 0.62, i % 2 ? '#ffb14a' : '#ffd93b'); poly(c, [[i * 0.9 + 0.45, 2.52], [i * 0.9 + 0.72, 2.76], [i * 0.9 + 0.45, 3.0], [i * 0.9 + 0.18, 2.76]], i % 2 ? '#ffd93b' : '#ff7a3a', 0.025); } sidewalk(c, '#b0a0c8');
  },
  park(c) { // a low stone wall with railings, hedges and trees behind it
    c.fillStyle = '#8fd8ff'; c.fillRect(0, 0, FACE_W, FACE_H); for (const [x, y, s] of [[0.9, 0.45, 1], [3.3, 0.3, 0.8]]) shape(c, '#ffffff', 0.03, () => { c.arc(x, y, 0.2 * s, Math.PI * 0.6, Math.PI * 1.5); c.arc(x + 0.25 * s, y - 0.1 * s, 0.24 * s, Math.PI, Math.PI * 1.9); c.arc(x + 0.55 * s, y, 0.2 * s, Math.PI * 1.4, Math.PI * 0.4); c.closePath(); });
    for (const [x, s, col] of [[0.3, 1, '#38b860'], [1.9, 1.25, '#2fa553'], [3.45, 1.05, '#49c96f'], [4.8, 1, '#38b860']]) { rect(c, x - 0.09, 1.4, 0.18, 0.9, '#8a5a3a'); shape(c, col, 0.04, () => { for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; c.arc(x + Math.cos(a) * 0.38 * s, 1.15 + Math.sin(a) * 0.36 * s, 0.24 * s, a - 1, a + 1); } c.closePath(); }); dots(c, x - 0.3, 1.1, 0.6, 0.4, 'rgba(0,70,20,0.28)', 0.1, 0.032); }
    shape(c, '#5ed17e', 0.04, () => { c.moveTo(-0.1, 2.5); for (let i = 0; i < 10; i++) c.arc(i * 0.5, 2.0, 0.25, Math.PI, 0); c.lineTo(4.8, 2.5); c.closePath(); });
    for (let i = 0; i < 18; i++) { rect(c, i * 0.25 + 0.095, 1.62, 0.05, 0.92, '#2b3a55', 0.012); poly(c, [[i * 0.25 + 0.06, 1.64], [i * 0.25 + 0.18, 1.64], [i * 0.25 + 0.12, 1.48]], '#ffcc44', 0.016); } for (const y of [1.76, 2.34]) rect(c, -0.1, y, FACE_W + 0.2, 0.06, '#2b3a55', 0.014);
    c.fillStyle = '#cfd4da'; c.fillRect(0, 2.52, FACE_W, 0.7); const r = rng(4); for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) rect(c, i * 0.75 + (j ? 0.375 : 0) - 0.02, 2.62 + j * 0.27, 0.75, 0.27, r() > 0.5 ? '#c2c8d0' : '#dadfe4', 0.028, 0.05); rect(c, -0.375, 2.89, 0.75, 0.27, '#dadfe4', 0.028, 0.05); rect(c, -0.1, 2.5, FACE_W + 0.2, 0.13, '#eef1f4'); sidewalk(c);
  },
  shop(c) { // shop windows full of words
    c.fillStyle = '#ff8fb4'; c.fillRect(0, 0, FACE_W, FACE_H); dots(c, 0, 0, FACE_W, 3.2, 'rgba(255,255,255,0.4)', 0.2, 0.05);
    rect(c, -0.1, -0.1, FACE_W + 0.2, 0.52, '#b01b5a'); word(c, 'NOISES · BOUGHT · SOLD · SWAPPED', 2.25, 0.21, 0.27, YELLOW);
    for (const [x, list] of [[0.25, [['BOOM', RED, 0.55], ['zip', BLUE, 0.3], ['POP!', GREEN, 0.42]]], [2.45, [['SPLAT', PURPLE, 0.48], ['ding', ORANGE, 0.34], ['WHOOSH', BLUE, 0.36]]]]) {
      rect(c, x, 1.02, 1.8, 1.42, '#fff8dc', 0.06); c.save(); c.beginPath(); c.rect(x, 1.02, 1.8, 1.42); c.clip(); dots(c, x, 1.6, 1.8, 0.9, 'rgba(255,190,0,0.4)');
      list.forEach(([t, col, s], i) => { const px = x + [0.62, 1.32, 1.0][i], py = [1.4, 1.62, 2.1][i], rot = [-0.12, 0.1, -0.05][i]; for (const [dx, dy] of [[0.028, 0.028], [-0.015, 0], [0.015, 0], [0, 0.015], [0, -0.015]]) word(c, t, px + dx, py + dy, s, INK, rot); word(c, t, px, py, s, col, rot); });
      c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.moveTo(x + 1.3, 1.02); c.lineTo(x + 1.52, 1.02); c.lineTo(x + 0.92, 2.44); c.lineTo(x + 0.7, 2.44); c.fill(); c.restore(); rect(c, x - 0.06, 2.44, 1.92, 0.12, '#8a5a3a'); }
    awning(c, 0, 0.44, FACE_W, 0.4, '#ffffff', '#ff4d7e', 10); for (let i = 0; i < 6; i++) rect(c, i * 0.75 + 0.05, 2.64, 0.65, 0.4, '#e85d95', 0.03); sidewalk(c, '#c890a8');
  },
  mast(c) { // a riveted dockside hangar
    for (let i = 0; i < 15; i++) { c.fillStyle = i % 2 ? '#5b93c4' : '#76afdc'; c.fillRect(i * 0.3, 0, 0.31, FACE_H); } dots(c, 0, 1.8, FACE_W, 1.4, 'rgba(0,30,90,0.25)');
    rect(c, -0.1, -0.1, FACE_W + 0.2, 0.3, '#3a4a6a'); for (const y of [0.6, 2.5]) { rect(c, -0.1, y - 0.1, FACE_W + 0.2, 0.2, '#3f6a96'); for (let i = 0; i < 12; i++) round(c, i * 0.375 + 0.19, y, 0.035, '#cfe4f5', 0.014); }
    for (const x of [0.75, 3.75]) { round(c, x, 1.52, 0.48, '#ffcc44', 0.045); round(c, x, 1.52, 0.34, '#bfeaff', 0.035); for (let k = 0; k < 8; k++) round(c, x + Math.cos(k * Math.PI / 4) * 0.41, 1.52 + Math.sin(k * Math.PI / 4) * 0.41, 0.028, INK, 0); c.fillStyle = 'rgba(255,255,255,0.75)'; c.beginPath(); c.ellipse(x - 0.1, 1.42, 0.07, 0.16, 0.6, 0, 7); c.fill(); }
    word(c, 'DOCK 6', 2.25, 1.28, 0.62, '#ffffff'); word(c, 'ZEPPELINS · BLIMPS · KITES', 2.25, 1.72, 0.17, '#fff1a8'); poly(c, [[1.45, 2.0], [2.75, 2.0], [2.75, 1.9], [3.08, 2.08], [2.75, 2.26], [2.75, 2.16], [1.45, 2.16]], YELLOW, 0.032);
    for (let i = -1; i < 16; i++) poly(c, [[i * 0.3, 3.1], [i * 0.3 + 0.15, 3.1], [i * 0.3 + 0.33, 2.8], [i * 0.3 + 0.18, 2.8]], INK, 0); for (let i = -1; i < 16; i++) poly(c, [[i * 0.3 + 0.15, 3.1], [i * 0.3 + 0.3, 3.1], [i * 0.3 + 0.48, 2.8], [i * 0.3 + 0.33, 2.8]], YELLOW, 0); rect(c, -0.1, 2.8, FACE_W + 0.2, 0.3, null, 0.035); sidewalk(c, '#7d8896');
  },
};

// Inside: a pale scene for each panel, so signs and clues in front of it still read well
const faded = (c, base, dot) => { c.fillStyle = base; c.fillRect(0, 0, FACE_W, FACE_H); c.fillStyle = dot; for (let j = 0; j < 27; j++) for (let i = 0; i < 36; i++) { c.beginPath(); c.arc((i + (j % 2) / 2) * 0.125, j * 0.125, 0.026, 0, 7); c.fill(); } };
export const SCENES = {
  hq(c) { faded(c, '#ffe28a', 'rgba(255,140,0,0.3)'); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const x = i * 0.9 + (j % 2 ? 0.45 : 0) + 0.2, y = 0.45 + j * 0.72; poly(c, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => { const a = k * Math.PI / 5 - Math.PI / 2, r = k % 2 ? 0.055 : 0.13; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; }), '#ffc83a', 0); } rect(c, -0.1, 2.42, FACE_W + 0.2, 0.95, '#e8944a', 0.035); rect(c, -0.1, 2.36, FACE_W + 0.2, 0.12, '#fff1cc', 0.03); for (let i = 0; i < 6; i++) rect(c, i * 0.75 + 0.08, 2.6, 0.59, 0.5, '#f0a55c', 0.025); rect(c, -0.1, 3.16, FACE_W + 0.2, 0.2, '#fff1cc', 0.03); },
  fire(c) { bricks(c, '#ff8a7a', 'rgba(140,20,0,0.35)', 0, 2.3, 7); rect(c, -0.1, 2.24, FACE_W + 0.2, 0.16, '#ffcc44', 0.03); for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) rect(c, i * 0.375, 2.4 + j * 0.3, 0.375, 0.3, (i + j) % 2 ? '#ffffff' : '#ffd9d2', 0.018); },
  fair(c) { faded(c, '#8fd8ff', 'rgba(255,255,255,0.45)'); c.strokeStyle = '#5ea8dc'; c.lineWidth = 0.05; c.beginPath(); c.arc(1.2, 1.35, 0.85, 0, 7); c.stroke(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, x = 1.2 + Math.cos(a) * 0.85, y = 1.35 + Math.sin(a) * 0.85; c.lineWidth = 0.025; c.beginPath(); c.moveTo(1.2, 1.35); c.lineTo(x, y); c.stroke(); round(c, x, y + 0.09, 0.11, ['#ffb3c0', '#ffe68a', '#b9f0cc', '#d5c0ff'][k % 4], 0.02); } c.lineWidth = 0.05; c.beginPath(); c.moveTo(0.7, 2.6); c.lineTo(1.2, 1.35); c.lineTo(1.7, 2.6); c.stroke(); for (const [x, w, h, a] of [[2.75, 1.1, 1.0, '#ff9fb0'], [3.85, 1.0, 0.8, '#b9a2ff']]) { rect(c, x - w * 0.4, 2.6 - h * 0.45, w * 0.8, h * 0.6, '#fff6e2', 0.025); poly(c, [[x - w / 2, 2.6 - h * 0.45], [x, 2.6 - h * 1.15], [x + w / 2, 2.6 - h * 0.45]], a, 0.025); for (const q of [-0.2, 0.2]) poly(c, [[x + q * w - 0.07, 2.6 - h * 0.45], [x, 2.6 - h * 1.15], [x + q * w + 0.07, 2.6 - h * 0.45]], '#ffffff', 0); poly(c, [[x, 2.6 - h * 1.15], [x, 2.6 - h * 1.4], [x + 0.2, 2.6 - h * 1.3]], '#ffe68a', 0.02); } rect(c, -0.1, 2.6, FACE_W + 0.2, 0.8, '#c9a57a', 0.03); for (let i = 0; i < 9; i++) { c.strokeStyle = 'rgba(90,50,10,0.45)'; c.lineWidth = 0.02; c.beginPath(); c.moveTo(i * 0.5 + 0.1, 2.6); c.lineTo(i * 0.5 + 0.1, 3.3); c.stroke(); } },
  park(c) { faded(c, '#a8e4ff', 'rgba(255,255,255,0.5)'); for (const [x, y, s] of [[0.7, 0.7, 1], [3.2, 0.45, 1.2]]) shape(c, '#ffffff', 0, () => { c.arc(x, y, 0.2 * s, 0, 7); c.arc(x + 0.25 * s, y - 0.1 * s, 0.26 * s, 0, 7); c.arc(x + 0.55 * s, y, 0.2 * s, 0, 7); }); shape(c, '#b5ecc0', 0.025, () => { c.moveTo(-2.25, 3.4); c.lineTo(-2.25, 2.1); c.quadraticCurveTo(-1.12, 1.35, 0, 2.1); c.quadraticCurveTo(1.12, 1.3, 2.25, 2.1); c.quadraticCurveTo(3.38, 1.35, 4.5, 2.1); c.quadraticCurveTo(5.62, 1.3, 6.75, 2.1); c.lineTo(6.75, 3.4); c.closePath(); }); for (const [x, y, s] of [[0.5, 2.35, 0.9], [1.6, 2.45, 1.1], [2.9, 2.4, 1], [4.0, 2.42, 0.85]]) { rect(c, x - 0.045, y, 0.09, 0.45, '#b98a64', 0.02); round(c, x, y - 0.12 * s, 0.33 * s, '#86dc97', 0.028); } shape(c, '#96e39c', 0.028, () => { c.moveTo(-2.25, 3.4); c.lineTo(-2.25, 2.8); c.quadraticCurveTo(-1.12, 3.02, 0, 2.8); c.quadraticCurveTo(1.12, 2.58, 2.25, 2.8); c.quadraticCurveTo(3.38, 3.02, 4.5, 2.8); c.quadraticCurveTo(5.62, 2.58, 6.75, 2.8); c.lineTo(6.75, 3.4); c.closePath(); }); for (let i = 0; i < 9; i++) round(c, 0.25 + i * 0.5, 3.0 + (i % 3) * 0.08, 0.045, ['#ffffff', '#ffe066', '#ffb3c0'][i % 3], 0); },
  shop(c) { for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#ffb3c4' : '#ffc4d2'; c.fillRect(i * 0.5, 0, 0.51, FACE_H); } const r = rng(8); for (let i = 0; i < 9; i++) word(c, ['ba', 'da', 'BUM', 'ta', 'TA!', 'la'][i % 6], 0.35 + (i % 5) * 0.92 + (i > 4 ? 0.4 : 0), 0.5 + Math.floor(i / 5) * 0.95 + r() * 0.3, 0.2 + r() * 0.14, 'rgba(230,70,120,0.4)', (r() - 0.5) * 0.5); rect(c, -0.1, 2.45, FACE_W + 0.2, 0.95, '#d8709a', 0.035); rect(c, -0.1, 2.38, FACE_W + 0.2, 0.12, '#fff1cc', 0.03); for (let i = 0; i < 6; i++) rect(c, i * 0.75 + 0.08, 2.62, 0.59, 0.5, '#e58cb0', 0.025); },
  mast(c) { faded(c, '#9ad8ff', 'rgba(255,255,255,0.4)'); for (const [x, y, s] of [[1.0, 0.75, 1], [3.5, 1.2, 0.8]]) shape(c, '#ffffff', 0, () => { c.arc(x, y, 0.2 * s, 0, 7); c.arc(x + 0.25 * s, y - 0.1 * s, 0.26 * s, 0, 7); c.arc(x + 0.55 * s, y, 0.2 * s, 0, 7); }); c.strokeStyle = '#5a88b0'; c.lineWidth = 0.028; for (const [x, y] of [[2.2, 0.8], [2.6, 0.65], [2.9, 1.0]]) { c.beginPath(); c.arc(x - 0.08, y, 0.08, Math.PI * 1.1, Math.PI * 1.95); c.moveTo(x, y - 0.02); c.arc(x + 0.08, y, 0.08, Math.PI * 1.05, Math.PI * 1.9); c.stroke(); } rect(c, -0.1, 2.2, FACE_W + 0.2, 1.2, '#5fb2ea', 0.028); for (let j = 0; j < 3; j++) { c.strokeStyle = '#c4e9ff'; c.lineWidth = 0.028; c.beginPath(); for (let i = -1; i < 11; i++) c.arc(i * 0.5 + (j % 2) * 0.25, 2.42 + j * 0.2, 0.12, 0.2, Math.PI - 0.2); c.stroke(); } for (const [x, a] of [[0.9, '#ffb3a0'], [3.3, '#ffe68a']]) { poly(c, [[x - 0.4, 2.2], [x + 0.4, 2.2], [x + 0.28, 2.42], [x - 0.28, 2.42]], '#e8f1f8', 0.025); poly(c, [[x, 1.35], [x, 2.12], [x + 0.42, 2.12]], a, 0.025); poly(c, [[x - 0.05, 1.5], [x - 0.05, 2.12], [x - 0.32, 2.12]], '#ffffff', 0.025); } rect(c, -0.1, 2.98, FACE_W + 0.2, 0.4, '#d8c49a', 0.03); },
};
export const drawFace = (list, k) => (c, w, h) => { const done = meters(c, w, h); list[k](c); done(); };

// The skyline far away round the page, in pale printer's blue
export function drawSkyline(c, w, h) {
  c.clearRect(0, 0, w, h); const r = rng(21);
  for (const [n, lo, hi, col, lit] of [[34, 0.35, 0.92, '#7fb9e6', '#a9d6f5'], [28, 0.2, 0.62, '#5b97cf', '#ffe68a']]) for (let i = 0; i < n; i++) {
    const bw = w / n, x = i * bw, bh = h * (lo + r() * (hi - lo)), y = h - bh; c.fillStyle = col; c.fillRect(x, y, bw * 1.02, bh); const top = Math.floor(r() * 4);
    if (top === 0) c.fillRect(x + bw * 0.3, y - h * 0.05, bw * 0.4, h * 0.06); else if (top === 1) { c.beginPath(); c.moveTo(x + bw * 0.2, y); c.lineTo(x + bw / 2, y - h * 0.09); c.lineTo(x + bw * 0.8, y); c.fill(); } else if (top === 2) c.fillRect(x + bw * 0.47, y - h * 0.1, bw * 0.06, h * 0.1);
    c.fillStyle = lit; for (let a = 0; a < 4; a++) for (let q = y + h * 0.04; q < h - 4; q += h * 0.055) if (r() > 0.45) c.fillRect(x + bw * (0.14 + a * 0.2), q, bw * 0.1, h * 0.028);
  }
}

// Lamps, a newsstand, a mailbox: whatever a street needs. Everything keeps out of the ladder truck's way.
export function furnish({ root, add, at, box, solid, pic, toon }) {
  // Something made of many rounded parts ([geometry, color, position, rotation, scale]): one piece per color. Its ink line is the same shape, a little fatter
  const inked = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }), Q = new THREE.Quaternion(), E = new THREE.Euler(), M4 = new THREE.Matrix4();
  const made = (parts, pos, ry = 0, line = 0.012) => {
    const by = new Map(), fat = [], g = add(new THREE.Group()); g.position.set(...pos); g.rotation.y = ry;
    for (const [geo, color, p = [0, 0, 0], r = [0, 0, 0], k = [1, 1, 1]] of parts) {
      const o = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(M4.compose(new THREE.Vector3(...p), Q.setFromEuler(E.set(...r, 'YXZ')), new THREE.Vector3(...k)));
      if (!by.has(color)) by.set(color, []); by.get(color).push(o);
      const h = o.clone(), P = h.attributes.position, N = h.attributes.normal; for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) + N.getX(i) * line, P.getY(i) + N.getY(i) * line, P.getZ(i) + N.getZ(i) * line); fat.push(h);
    }
    for (const [color, list] of by) add(new THREE.Mesh(mergeGeometries(list), toon(color)), g);
    const o = add(new THREE.Mesh(mergeGeometries(fat), inked), g); o.userData.hull = true; return g;
  };
  const lamp = (x, z, dx) => {
    at(new THREE.CylinderGeometry(0.15, 0.19, 0.28, 24), toon('#2b3a55'), [x, 0.14, z]); at(new THREE.CylinderGeometry(0.05, 0.07, 3.3, 18), toon('#2b3a55'), [x, 1.9, z], null, root, 0.015); at(new THREE.CylinderGeometry(0.1, 0.1, 0.07, 20), toon(YELLOW), [x, 2.6, z], null, root, 0.012);
    at(new THREE.BoxGeometry(0.7, 0.06, 0.06), toon('#2b3a55'), [x + dx * 0.3, 3.5, z], null, root, 0.012); at(new THREE.CylinderGeometry(0.06, 0.2, 0.2, 26), toon('#2b3a55'), [x + dx * 0.58, 3.38, z], null, root, 0.015); at(new THREE.SphereGeometry(0.14, 14, 10), new THREE.MeshBasicMaterial({ color: '#fff3a8' }), [x + dx * 0.58, 3.25, z], null, root, 0.015); solid([x - 0.13, 0, z - 0.13], [x + 0.13, 3.2, z + 0.13]);
  };
  lamp(-7.5, -5.2, 1); lamp(-5.5, 3.4, -1); lamp(7.5, -7.6, -1); lamp(5.5, 5.6, 1); lamp(-19.9, 5.2, 1); lamp(20.0, -9.2, -1); lamp(-3.0, 10.4, -1); lamp(1.6, -15.4, 1);
  { // the newsstand, at the west end of Panel Street
    const g = add(new THREE.Group()); g.position.set(-20.05, 0, -2.5); const wood = toon('#8a5a3a'), green = toon('#2fae68'), b = (a, q, mat, line = 0.02) => box(a, q, mat, { collider: false, line, parent: g });
    b([-0.75, 0, -1.3], [0.35, 0.95, 1.3], green); b([-0.75, 0.95, -1.36], [0.42, 1.02, 1.36], wood); b([-0.75, 1.02, -1.3], [-0.62, 2.45, 1.3], green); for (const z of [-1.3, 1.18]) b([-0.75, 1.02, z], [0.0, 2.45, z + 0.12], green); b([-0.85, 2.45, -1.45], [0.75, 2.56, 1.45], toon(YELLOW));
    for (let i = 0; i < 7; i++) b([0.72, 2.2, -1.45 + i * 0.4143], [0.77, 2.46, -1.45 + (i + 1) * 0.4143], toon(i % 2 ? '#ffffff' : RED), 0.012);
    const titles = [['CAPTAIN TOAST', '#9'], ['GERTIE GO-CART', '#31'], ['THE NAPKIN', '#4'], ['DOG WITH A JOB', '#12'], ['MOON PLUMBER', '#88'], ['LADY LADDER', '#17']], bgs = [ORANGE, '#46b3ff', GREEN, PINK, PURPLE, YELLOW];
    titles.forEach(([title, issue], i) => pic(0.62, 0.62, (c, w, h) => drawCover(c, w, h, { title, issue, bg: bgs[i] }), [-0.6, 1.4 + (i % 2) * 0.68, -0.8 + Math.floor(i / 2) * 0.8], Math.PI / 2, 256, { parent: g }));
    for (let i = 0; i < 4; i++) { const h = 0.1 + (i % 3) * 0.06; b([-0.3, 1.02, -1.12 + i * 0.6], [0.18, 1.02 + h, -0.72 + i * 0.6], toon([PAPER, '#ffe9a8', PAPER, '#cdeaff'][i]), 0.012); }
    pic(2.2, 0.5, (c, w, h) => drawSign(c, w, h, { text: 'NEWS & COMICS', sub: 'BACK IN FIVE PANELS', bg: YELLOW }), [0.362, 0.52, 0], Math.PI / 2, 512, { parent: g }); solid([-20.8, 0, -3.8], [-19.65, 1.05, -1.2]); solid([-20.8, 1.05, -3.8], [-20.6, 2.5, -1.2]); solid([-20.8, 1.05, -3.8], [-20.05, 2.5, -3.66]); solid([-20.8, 1.05, -1.34], [-20.05, 2.5, -1.2]);
  }
  { // a billboard, at the east end
    const x = 20.55; for (const z of [-3.7, -1.3]) { at(new THREE.CylinderGeometry(0.07, 0.07, 1.2, 8), toon('#2b3a55'), [x, 0.6, z], null, root, 0.015); solid([x - 0.12, 0, z - 0.12], [x + 0.12, 1.1, z + 0.12]); }
    box([x - 0.06, 1.1, -4.3], [x + 0.1, 3.4, -0.7], toon('#ffffff'), { line: 0.03 }); pic(3.4, 2.1, (c, w, h) => { drawHalftone(c, w, h, { base: '#46b3ff', dot: 'rgba(255,255,255,0.3)', spacing: 26, r: 7 }); c.save(); c.translate(w * 0.5, h * 0.52); c.rotate(-0.05); drawSfx2(c, w); c.restore(); c.fillStyle = INK; c.fillRect(0, h * 0.84, w, h * 0.16); c.fillStyle = '#ffffff'; c.font = HEAD(h * 0.1); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('NOW WITH 20% MORE EXCLAMATION MARKS', w / 2, h * 0.925, w * 0.94); }, [x - 0.075, 2.25, -2.5], -Math.PI / 2, 1024);
  }
  { // a mailbox, trash cans, planters, a bench and crates
    const [x, z] = [-7.45, -10.9]; for (const [a, q] of [[-0.18, -0.15], [0.18, -0.15], [-0.18, 0.15], [0.18, 0.15]]) at(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 6), toon(INK), [x + a, 0.1, z + q], null, root, 0); at(new THREE.BoxGeometry(0.5, 0.8, 0.44), toon(BLUE), [x, 0.6, z]); at(new THREE.CylinderGeometry(0.22, 0.22, 0.5, 18), toon(BLUE), [x, 1.0, z], [0, 0, Math.PI / 2]); at(new THREE.BoxGeometry(0.02, 0.07, 0.34), toon('#ffffff'), [x + 0.262, 0.98, z], null, root, 0.012); pic(0.36, 0.3, (c, w, h) => drawSign(c, w, h, { text: 'MAIL', sub: 'FAN LETTERS', bg: '#ffffff' }), [x + 0.262, 0.6, z], Math.PI / 2, 256); solid([x - 0.27, 0, z - 0.24], [x + 0.27, 1.22, z + 0.24]);
    for (const [cx, cz, col] of [[5.5, -5.0, GREEN], [-5.5, 7.2, ORANGE], [19.8, 1.6, GREEN], [-19.7, -8.4, ORANGE]]) { at(new THREE.CylinderGeometry(0.27, 0.22, 0.78, 28), toon(col), [cx, 0.39, cz]); for (const y of [0.24, 0.52]) at(new THREE.TorusGeometry(y > 0.4 ? 0.262 : 0.243, 0.02, 6, 32), toon('#ffffff'), [cx, y, cz], [Math.PI / 2, 0, 0], root, 0); at(new THREE.SphereGeometry(0.28, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon('#ffffff'), [cx, 0.78, cz], null, root, 0.02).scale.y = 0.45; solid([cx - 0.25, 0, cz - 0.25], [cx + 0.25, 0.9, cz + 0.25]); }
    for (const [cx, cz, w, d] of [[-2.9, 8.6, 1.5, 0.5], [3.0, 8.6, 1.5, 0.5], [-13, -13.65, 1.8, 0.5], [13, -13.65, 1.8, 0.5]]) { box([cx - w / 2, 0, cz - d / 2], [cx + w / 2, 0.46, cz + d / 2], toon('#c8402e')); box([cx - w / 2 + 0.06, 0.44, cz - d / 2 + 0.06], [cx + w / 2 - 0.06, 0.48, cz + d / 2 - 0.06], toon('#6a4630'), { collider: false, line: 0 }); for (let i = 0; i < 5; i++) { const px = cx - w / 2 + 0.18 + i * (w - 0.36) / 4; at(new THREE.SphereGeometry(0.17, 20, 14), toon(i % 2 ? '#38b860' : GREEN), [px, 0.58, cz], null, root, 0.018); at(new THREE.SphereGeometry(0.07, 14, 10), toon([PINK, YELLOW, '#ffffff', RED, PURPLE][i]), [px + 0.03, 0.76, cz + (i % 2 ? 0.06 : -0.05)], null, root, 0.012); } solid([cx - w / 2, 0.46, cz - d / 2], [cx + w / 2, 0.75, cz + d / 2]); }
    { const bx = -20.2, bz = 0.9; box([bx - 0.3, 0.38, bz - 0.9], [bx + 0.25, 0.46, bz + 0.9], toon('#ffb35c')); box([bx - 0.36, 0.46, bz - 0.9], [bx - 0.26, 1.05, bz + 0.9], toon('#ffb35c')); for (const z2 of [bz - 0.7, bz + 0.7]) box([bx - 0.28, 0, z2 - 0.05], [bx + 0.2, 0.38, z2 + 0.05], toon('#2b3a55')); }
    for (const [cx, y, cz, s, t] of [[20.1, 0, 4.4, 0.8, 'HELIUM'], [20.15, 0, 5.4, 0.7, 'HATS'], [20.15, 0.8, 4.45, 0.6, 'ROPE']]) { box([cx - s / 2, y, cz - s / 2], [cx + s / 2, y + s, cz + s / 2], toon('#c98f55')); pic(s * 0.8, s * 0.4, (c, w, h) => drawSign(c, w, h, { text: t, bg: '#fff1cc' }), [cx - s / 2 - 0.012, y + s / 2, cz], -Math.PI / 2, 256); }
  }
  { // inside the fire station: coats on their hooks, helmets on the shelf above, the city map, a safety poster
    const x = 4.84, NAVY = '#2b3a55'; box([x - 0.46, 2.03, -10.1], [x, 2.07, -5.5], toon('#8a5a3a'), { collider: false, line: 0.012 }); box([x - 0.04, 1.88, -10.05], [x, 2.03, -5.55], toon('#a87648'), { collider: false, line: 0 });
    for (let i = 0; i < 5; i++) { const z = -9.7 + i * 0.95; made([[new THREE.CapsuleGeometry(0.014, 0.12, 4, 10), INK, [-0.07, 1.955, 0], [0, 0, Math.PI / 2 - 0.35]]], [x, 0, z], 0, 0.001);
      made(raincoat(0.5, 0.9, 0.52, i === 2 ? '#ff9f1c' : '#ffd05a', NAVY, i + 1, [[0.52, 0.59, '#ffffff'], [0.79, 0.86, '#ffffff']]), [x - 0.17, 1.95, z], -Math.PI / 2);
      // the helmet on the shelf: a brim that is longer at the back, the dome, its ridge and the badge in front
      made([[new THREE.CylinderGeometry(0.17, 0.185, 0.026, 36), RED, [0.012, 0.013, 0], [0, 0, 0], [1.16, 1, 1]], [new THREE.SphereGeometry(0.14, 30, 14, 0, Math.PI * 2, 0, Math.PI / 2), RED, [0, 0.022, 0], [0, 0, 0], [1.08, 1, 1]], [bow(0.146, 0.012, 8, 28, Math.PI), '#c8402e', [0, 0.022, 0], [0, 0, 0], [1.08, 1, 1.2]], [new THREE.TorusGeometry(0.142, 0.011, 8, 36), INK, [0, 0.032, 0], [Math.PI / 2, 0, 0], [1.08, 1, 1]], [new THREE.CylinderGeometry(0.052, 0.052, 0.014, 24), YELLOW, [-0.152, 0.092, 0], [0, 0, Math.PI / 2 - 0.42], [1.2, 1, 1]]], [x - 0.235, 2.073, z], 0, 0.009);
      made(rubberBoots(NAVY, YELLOW, INK), [x - 0.22, 0, z], -Math.PI / 2, 0.009); }
    solid([x - 0.46, 0, -10.05], [x, 2.3, -5.55]);
    pic(3.1, 1.75, (c, w, h) => { c.fillStyle = PAPER; c.fillRect(0, 0, w, h); const cols = [['#ffd98a', '#ff9f93', '#c8b0ff'], ['#9fe6ae', '#ffb8cc', '#a8dcff']]; c.lineWidth = 7; c.strokeStyle = INK; for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) { const px = w * (0.06 + i * 0.31), py = h * (0.2 + j * 0.39); c.fillStyle = cols[j][i]; c.fillRect(px, py, w * 0.26, h * 0.31); c.strokeRect(px, py, w * 0.26, h * 0.31); c.fillStyle = INK; c.font = HEAD(h * 0.075); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText([['CLUBHOUSE', 'YOU ARE HERE', 'FUNFAIR'], ['PARK', 'SFX SHOP', 'MAST']][j][i], px + w * 0.13, py + h * 0.155); } c.font = HEAD(h * 0.11); c.fillText('BRIGHT CITY · ONE PAGE, NO TRAFFIC', w / 2, h * 0.1); c.lineWidth = 12; c.strokeRect(6, 6, w - 12, h - 12); }, [-4.82, 1.75, -7.4], Math.PI / 2, 1024);
    pic(1.0, 1.35, (c, w, h) => { drawHalftone(c, w, h, { base: '#ffe680', spacing: 30, r: 6 }); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; [['STOP', 0.2], ['DROP', 0.42], ['ROLL', 0.64]].forEach(([t, y], i) => { c.save(); c.translate(w / 2, h * y); c.rotate([0, 0.12, -0.35][i]); c.font = HEAD(h * 0.19); c.fillStyle = INK; c.fillText(t, 5, 5); c.fillStyle = [RED, BLUE, GREEN][i]; c.fillText(t, 0, 0); c.restore(); }); c.fillStyle = INK; c.font = HEAD(h * 0.065); c.fillText('(THEN HAVE A SNACK)', w / 2, h * 0.87); c.lineWidth = 12; c.strokeStyle = INK; c.strokeRect(6, 6, w - 12, h - 12); }, [-4.82, 1.7, -10.6], Math.PI / 2, 512);
  }
  { // the clubhouse: pictures over the couch
    [['TEAM PHOTO', '#46b3ff', 0.95, 0.7, -6.7], ['DAY 1', '#ffb35c', 0.6, 0.6, -5.75], ['BEST CAPE', PINK, 0.7, 0.9, -4.9]].forEach(([t, bg, w0, h0, z], k) => pic(w0, h0, (c, w, h) => { drawHalftone(c, w, h, { base: bg, dot: 'rgba(255,255,255,0.35)', spacing: 26, r: 7 }); c.strokeStyle = INK; c.lineWidth = 6; const n = k ? 1 : 3; for (let i = 0; i < n; i++) { const x = w * (n === 1 ? 0.5 : 0.24 + i * 0.26), y = h * 0.45, r = h * 0.13; c.fillStyle = [RED, YELLOW, GREEN][(i + k) % 3]; c.beginPath(); c.moveTo(x, y); c.lineTo(x + r * 2, h * 0.86); c.lineTo(x - r * 2, h * 0.86); c.closePath(); c.fill(); c.stroke(); c.fillStyle = ['#f6c9a0', '#c98a5a', '#8a5a3a'][(i + k) % 3]; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); c.fillStyle = INK; c.fillRect(x - r, y - r * 0.35, r * 2, r * 0.45); } c.fillStyle = PAPER; c.fillRect(0, h * 0.84, w, h * 0.16); c.fillStyle = INK; c.font = HEAD(h * 0.12); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, w / 2, h * 0.92); c.lineWidth = 14; c.strokeRect(7, 7, w - 14, h - 14); }, [-17.82, 1.75, z], Math.PI / 2, 512));
  }
  { // the mast's yard: life rings, a coil of rope, barrels and an anchor against the west and south walls
    const arc = (r, n, from, to) => new THREE.TorusGeometry(0.36, r, 14, n, to - from).rotateZ(from), ring = [[new THREE.TorusGeometry(0.36, 0.1, 14, 40), RED]]; for (let k = 0; k < 4; k++) { const a = (k + 0.5) * Math.PI / 2; ring.push([arc(0.11, 8, a - 0.24, a + 0.24), '#ffffff'], [arc(0.114, 1, a - 0.27, a - 0.235), INK], [arc(0.114, 1, a + 0.235, a + 0.27), INK]); } /* (its white bands go around it, bent like the ring itself) */
    for (const z of [2.4, 4.6]) made(ring, [8.27, 1.55, z], Math.PI / 2, 0.016);
    for (const [cx, cz, col] of [[8.62, 7.42, '#c98f55'], [9.25, 7.45, '#8fb4d8'], [8.62, 6.8, '#c98f55']]) { at(new THREE.CylinderGeometry(0.28, 0.28, 0.85, 16), toon(col), [cx, 0.425, cz]); for (const y of [0.18, 0.67]) at(new THREE.TorusGeometry(0.283, 0.018, 6, 22), toon('#555b66'), [cx, y, cz], [Math.PI / 2, 0, 0], root, 0); at(new THREE.CylinderGeometry(0.24, 0.24, 0.02, 16), toon('#e8d0a8'), [cx, 0.86, cz], null, root, 0); solid([cx - 0.26, 0, cz - 0.26], [cx + 0.26, 0.87, cz + 0.26]); }
    for (let i = 0; i < 4; i++) at(new THREE.TorusGeometry(0.27 - i * 0.012, 0.05, 8, 22), toon('#e8d0a8'), [17.4, 0.06 + i * 0.09, 3.0], [Math.PI / 2, 0, i], root, 0.012); solid([17.12, 0, 2.72], [17.68, 0.36, 3.28]);
  }
  { // two crossings, flat on the paper
    for (const [cx, cz, along] of [[3.4, -2.5, 'x'], [-6.5, 0.6, 'z'], [6.5, 0.6, 'z']]) for (let i = 0; i < 5; i++) { const o = new THREE.Mesh(new THREE.PlaneGeometry(along === 'x' ? 1.4 : 0.32, along === 'x' ? 0.32 : 1.4), new THREE.MeshBasicMaterial({ color: '#c9ced6', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); o.rotation.x = -Math.PI / 2; const q = (i - 2) * 0.56; o.position.set(cx + (along === 'x' ? 0 : q), 0.008, cz + (along === 'x' ? q : 0)); add(o); }
  }
}
function drawSfx2(c, w) { const q = document.createElement('canvas'); q.width = 700; q.height = 380; drawSfx(q.getContext('2d'), 700, 380, { word: 'KA-BLAM!', color: YELLOW }); c.drawImage(q, -w * 0.38, -w * 0.24, w * 0.76, w * 0.41); }
