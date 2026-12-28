// The six kinds of chess piece, drawn once and used everywhere: turned on a lathe for the floor and the tables, and as
// a flat outline of the very same shape for the wall board, the glass, the score sheets and the panels.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bow } from '../shapes.js';

const FOOT = [[0.44, 0], [0.45, 0.05], [0.44, 0.12], [0.37, 0.17], [0.38, 0.23], [0.3, 0.31]];
// [radius, height] from the floor up, in meters, as tall as they stand on the big floor
const SHAPE = {
  P: [...FOOT, [0.2, 0.5], [0.16, 0.78], [0.26, 0.84], [0.27, 0.89], [0.17, 0.93], [0.2, 1.0], [0.27, 1.1], [0.285, 1.22], [0.25, 1.34], [0.15, 1.43], [0, 1.455]],
  R: [...FOOT, [0.25, 0.5], [0.23, 1.15], [0.33, 1.24], [0.34, 1.32], [0.3, 1.36], [0.35, 1.44], [0.35, 1.62], [0.27, 1.62], [0.27, 1.5], [0, 1.5]], // (hollow: a wall round the top, and a floor in it)
  N: [...FOOT, [0.31, 0.38], [0.33, 0.46], [0.27, 0.52]],
  B: [...FOOT, [0.2, 0.52], [0.155, 1.12], [0.27, 1.2], [0.28, 1.25], [0.18, 1.3], [0.24, 1.42], [0.265, 1.56], [0.22, 1.74], [0.1, 1.9], [0.05, 1.94], [0.075, 1.99], [0.05, 2.045], [0, 2.06]],
  Q: [...FOOT, [0.21, 0.56], [0.16, 1.34], [0.29, 1.43], [0.3, 1.49], [0.18, 1.55], [0.2, 1.68], [0.33, 2.0], [0.24, 1.98], [0.17, 2.07], [0.07, 2.12], [0.085, 2.19], [0.05, 2.255], [0, 2.265]],
  K: [...FOOT, [0.23, 0.6], [0.18, 1.42], [0.31, 1.51], [0.32, 1.58], [0.2, 1.64], [0.22, 1.76], [0.31, 2.1], [0.33, 2.13], [0.33, 2.2], [0.2, 2.28], [0.07, 2.33], [0.12, 2.42], [0.12, 2.5], [0.06, 2.56], [0, 2.57]],
};
export const HEIGHT = { P: 1.46, R: 1.72, N: 1.86, B: 2.06, Q: 2.27, K: 2.57 };
// The horse, looking to the left: outline from the front of the neck up, around the ears and down the mane
const HORSE = [[-0.24, 0.5], [-0.17, 0.72], [-0.06, 0.92], [-0.13, 1.02], [-0.26, 1.0], [-0.35, 1.06], [-0.42, 1.17], [-0.41, 1.27], [-0.3, 1.4], [-0.2, 1.53], [-0.11, 1.63], [-0.1, 1.84], [0.0, 1.69], [0.14, 1.6], [0.25, 1.4], [0.31, 1.12], [0.31, 0.82], [0.27, 0.5]];
const horse = () => { const s = new THREE.Shape(); s.moveTo(...HORSE[0]); s.splineThru(HORSE.slice(1, 10).map((p) => new THREE.Vector2(...p))); s.lineTo(...HORSE[11]); s.lineTo(...HORSE[12]); s.splineThru(HORSE.slice(13).map((p) => new THREE.Vector2(...p))); s.closePath(); return s; };

// Where a turned piece is round from top to bottom, too: the stretches (first and last point) that get a flowing line instead of straight ones
const ROUND = { P: [[5, 7], [10, 16]], R: [[5, 7]], N: [], B: [[5, 7], [10, 14], [14, 18]], Q: [[5, 7], [10, 12], [13, 15], [15, 18]], K: [[5, 7], [10, 12], [14, 16], [16, 20]] };
function flowing(kind) {
  const pts = SHAPE[kind].map(([r, y]) => new THREE.Vector2(r, y)), out = [];
  for (let i = 0; i < pts.length; i++) {
    out.push(pts[i]); const span = ROUND[kind].find(([a, b]) => i >= a && i < b); if (!span) continue;
    const [a, b] = span, at = (k) => (k < a ? pts[a].clone().multiplyScalar(2).sub(pts[a + 1]) : k <= b ? pts[k] : pts[b].x === 0 ? new THREE.Vector2(-pts[b - 1].x, pts[b - 1].y) : pts[b].clone().multiplyScalar(2).sub(pts[b - 1])); // (over the top it comes down on the other side)
    const [p, q, r, s] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; for (let n = 1; n < 5; n++) { const t = n / 5, mix = (k) => 0.5 * (2 * q[k] + (r[k] - p[k]) * t + (2 * p[k] - 5 * q[k] + 4 * r[k] - s[k]) * t * t + (3 * q[k] - p[k] - 3 * r[k] + s[k]) * t ** 3); out.push(new THREE.Vector2(mix('x'), mix('y'))); }
  }
  return out;
}

const cache = new Map();
export function pieceGeo(kind, seg = 36) {
  const key = `${kind}${seg}`; if (cache.has(key)) return cache.get(key);
  const parts = [new THREE.LatheGeometry((seg < 30 ? SHAPE[kind].map(([r, y]) => new THREE.Vector2(r, y)) : flowing(kind)).map((p) => new THREE.Vector2(Math.max(p.x, 0.0001), p.y)), seg)], put = (g, x = 0, y = 0, z = 0) => parts.push(g.translate(x, y, z));
  if (kind === 'R') for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3, s = new THREE.Shape(); s.absarc(0, 0, 0.35, a, a + Math.PI / 5, false); s.absarc(0, 0, 0.27, a + Math.PI / 5, a, true); const g = new THREE.ExtrudeGeometry(s, { depth: 0.105, bevelEnabled: false, curveSegments: 6 }); g.rotateX(-Math.PI / 2); parts.push(g.translate(0, 1.62, 0)); }
  if (kind === 'Q') for (let i = 0; i < 9; i++) { const a = (i * Math.PI * 2) / 9; put(new THREE.ConeGeometry(0.058, 0.13, 8), Math.cos(a) * 0.3, 2.03, Math.sin(a) * 0.3); put(new THREE.SphereGeometry(0.043, 10, 8), Math.cos(a) * 0.3, 2.11, Math.sin(a) * 0.3); }
  if (kind === 'K') for (let i = 0; i < 4; i++) { const g = bow(0.2, 0.026, 8, 16, Math.PI / 2); g.rotateY((i * Math.PI) / 2); parts.push(g.scale(1.3, 1.1, 1.3).translate(0, 2.16, 0)); }
  if (kind === 'N') { put(new THREE.CircleGeometry(0.27, seg).rotateX(-Math.PI / 2), 0, 0.52, 0); /* (the foot's top, round the neck) */ const g = new THREE.ExtrudeGeometry(horse(), { depth: 0.2, bevelEnabled: true, bevelThickness: 0.075, bevelSize: 0.05, bevelSegments: 4, curveSegments: 8 }); g.translate(0, 0, -0.1); parts.push(g); for (const s of [-1, 1]) put(new THREE.SphereGeometry(0.034, 10, 8), -0.17, 1.4, s * 0.165); for (let i = 0; i < 6; i++) { const m = new THREE.CapsuleGeometry(0.05, 0.13, 4, 8); m.rotateX(Math.PI / 2); put(m, [0.215, 0.3, 0.342, 0.357, 0.355, 0.342][i], 1.56 - i * 0.17, 0); } } // (the mane, down the back of the neck)
  const flat = parts.map((g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); return n; });
  const geo = mergeGeometries(flat, false); for (const g of [...parts, ...flat]) g.dispose();
  cache.set(key, geo); return geo;
}

// ---------- The same shapes, flat ----------
// Draws one in a box of size s with its middle at x, y. color: 'w' or 'b'
export function drawPiece(c, kind, color, x, y, s) {
  const light = color === 'w', fill = light ? '#fffaf0' : '#2a2221', line = light ? '#26201f' : '#f4e9d2', k = (s * 0.86) / 2.62, px = (v) => x + v * k * 1.22, py = (v) => y + s * 0.43 - v * k * (kind === 'P' ? 1.2 : kind === 'N' || kind === 'R' ? 1.22 : 1);
  c.save(); c.lineJoin = c.lineCap = 'round'; c.lineWidth = Math.max(1.2, s * 0.026); c.strokeStyle = line; c.fillStyle = fill;
  const body = (pts) => { c.beginPath(); pts.forEach(([r, h], i) => (i ? c.lineTo(px(r), py(h)) : c.moveTo(px(r), py(h)))); for (let i = pts.length - 1; i >= 0; i--) c.lineTo(px(-pts[i][0]), py(pts[i][1])); c.closePath(); c.fill(); c.stroke(); };
  if (light) { c.shadowColor = 'rgba(0,0,0,0.25)'; c.shadowBlur = s * 0.02; }
  if (kind === 'N') { c.beginPath(); for (const [i, p] of horse().getPoints(8).entries()) { if (i) c.lineTo(px(p.x), py(p.y)); else c.moveTo(px(p.x), py(p.y)); } c.closePath(); c.fill(); c.stroke(); body(SHAPE.N); c.beginPath(); c.fillStyle = line; c.arc(px(-0.17), py(1.4), s * 0.022, 0, 7); c.fill(); c.beginPath(); for (let i = 0; i < 5; i++) { const a = [0.1 + Math.sin(i * 0.6 + 0.2) * 0.1, 1.48 - i * 0.19]; c.moveTo(px(a[0]), py(a[1])); c.lineTo(px(a[0] + 0.1), py(a[1] - 0.05)); } c.stroke(); }
  else {
    if (kind === 'Q') for (const v of [-0.33, -0.17, 0, 0.17, 0.33]) { const up = 2.2 - Math.abs(v) * 0.25; c.beginPath(); c.moveTo(px(v * 0.6 - 0.07), py(1.75)); c.lineTo(px(v * 1.12), py(up)); c.lineTo(px(v * 0.6 + 0.07), py(1.75)); c.fill(); c.stroke(); c.beginPath(); c.arc(px(v * 1.12), py(up + 0.06), s * 0.03, 0, 7); c.fill(); c.stroke(); }
    if (kind === 'R') { c.beginPath(); for (const [a, b] of [[-0.35, -0.19], [-0.08, 0.08], [0.19, 0.35]]) c.rect(px(a), py(1.74), px(b) - px(a), py(1.5) - py(1.74)); c.fill(); c.stroke(); }
    body(kind === 'Q' ? SHAPE.Q.slice(0, 13).concat([[0.33, 1.93]]) : SHAPE[kind].slice(0, kind === 'R' ? 13 : undefined));
    if (kind === 'B') { c.beginPath(); c.moveTo(px(0.02), py(1.52)); c.lineTo(px(0.17), py(1.76)); c.stroke(); }
    if (kind === 'K') { c.beginPath(); c.moveTo(px(-0.31), py(2.06)); c.lineTo(px(0.31), py(2.06)); c.moveTo(px(0), py(2.06)); c.lineTo(px(0), py(1.68)); c.stroke(); }
  }
  c.beginPath(); c.moveTo(px(-0.4), py(0.17)); c.lineTo(px(0.4), py(0.17)); c.stroke(); c.restore();
}
const urls = new Map();
export function pieceURL(man) { if (!urls.has(man)) { const el = document.createElement('canvas'); el.width = el.height = 160; drawPiece(el.getContext('2d'), man[1], man[0], 80, 80, 160); urls.set(man, el.toDataURL()); } return urls.get(man); }
