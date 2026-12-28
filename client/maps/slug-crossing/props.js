// Slug Crossing's bigger props: the overturned canoe, the beaver's lodge, moss that creeps over a log, and the
// picnic things on Picnic Flat. Each is one painted shape (see ../shapes.js), or a skin for world.js to bake.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bent, dye, hash, mix, rod, turned } from '../shapes.js';

const H = Math.PI / 2, clamp = (v) => Math.min(1, Math.max(-1, v)), box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
// smooth noise along a line, 0 to 1
const wavy = (x, seed) => { const i = Math.floor(x), t = x - i, s = t * t * (3 - 2 * t); return hash(i + seed * 57) * (1 - s) + hash(i + 1 + seed * 57) * s; };

// ---------- The canoe, keel up: sharp at both ends, its gunwales sweeping down toward them ----------
const LONG = 2.3, WIDE = 0.78, DEEP = 0.5;
const beam = (u) => WIDE * (1 - Math.abs(u) ** 2.5) ** 0.74, gunwale = (u) => -0.2 * Math.abs(u) ** 3, keel = (u) => DEEP - 0.12 * Math.abs(u) ** 4;
const skin = (u, s, thin = 0) => { // u along it, s across it (both -1 to 1); thin: that much inside the outer skin
  const a = s * H, t = Math.cos(a) ** 0.85, w = Math.max(0, beam(u) - thin), y0 = gunwale(u); return [LONG * u * (1 - 0.09 * t * t * u ** 6) * (thin ? 0.985 : 1), y0 + (keel(u) - thin - y0) * t, w * Math.sin(a)];
};
export const hullAt = (x, z) => { const u = x / LONG, a = Math.asin(clamp(z / beam(u))); return gunwale(u) + (keel(u) - gunwale(u)) * Math.max(0, Math.cos(a)) ** 0.85; };
export function canoe() {
  const shell = (thin, color, flip) => {
    const N = 44, K = 20, pos = [], id = []; for (let i = 0; i <= N; i++) for (let k = 0; k <= K; k++) pos.push(...skin(Math.sin(((i / N) * 2 - 1) * H), (k / K) * 2 - 1, thin));
    for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) { const a = i * (K + 1) + k, b = a + K + 1; id.push(...(flip ? [a, b, a + 1, a + 1, b, b + 1] : [a, a + 1, b, a + 1, b + 1, b])); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(id); g.computeVertexNormals(); return dye(g, color);
  };
  const LIGHT = '#c39a68', parts = [shell(0, '#2f7f93', false), shell(0.03, (x, y, z, i) => mix('#a9743f', '#c08a50', hash(i % 21)), true)];
  for (const s of [-1, 1]) parts.push(dye(bent(Array.from({ length: 25 }, (_, i) => { const u = (i / 24) * 2 - 1; return [LONG * u, gunwale(u), s * Math.max(0.012, beam(u))]; }), 0.03, 60, 8), LIGHT)); // the gunwales
  for (let i = -6; i <= 6; i++) { const u = i * 0.135; parts.push(dye(bent(Array.from({ length: 13 }, (_, k) => skin(u, (k / 12) * 1.96 - 0.98, 0.036)), 0.016, 20, 5), '#8a5c38')); } // the ribs
  for (const u of [-0.24, 0.24]) parts.push(dye(rod([LONG * u, gunwale(u) + 0.03, -beam(u)], [LONG * u, gunwale(u) + 0.03, beam(u)], 0.024, 0.024, 8), LIGHT)); // two bars across
  for (const u of [-0.62, 0.62]) { const w = beam(u); for (const e of [-0.15, 0.15]) parts.push(dye(rod([LONG * u + e, gunwale(u) + 0.05, -w], [LONG * u + e, gunwale(u) + 0.05, w], 0.02, 0.02, 7), LIGHT)); for (let k = -3; k <= 3; k++) parts.push(dye(box(0.3, 0.014, 0.06), k % 2 ? '#e3c88f' : '#c9a765', [LONG * u, gunwale(u) + 0.052, k * 0.075])); } // and two woven seats
  for (const s of [-1, 1]) { const f = new THREE.Shape(); f.moveTo(0, 0); f.lineTo(-0.3, beam(1 - 0.3 / LONG)); f.lineTo(-0.3, -beam(1 - 0.3 / LONG)); const g = new THREE.ShapeGeometry(f).rotateX(-H * s); parts.push(dye(g, LIGHT, [s * (LONG - 0.02), -0.165, 0], [0, s > 0 ? 0 : Math.PI, 0])); } // the little decks at the ends
  return mergeGeometries(parts);
}

// ---------- The beaver's lodge: a heap of mud, and sticks leaning on it from every side ----------
export function lodge() {
  const R = 1.0, TALL = 0.92, at = (e) => [R * (1 - e) ** 0.72, TALL * e ** 0.94];
  const parts = [dye(turned([[R + 0.06, -0.3], ...Array.from({ length: 10 }, (_, i) => at((i / 9) * 0.985)), [0, TALL]], 32, (a, y) => 1 + 0.05 * Math.sin(a * 5 + y * 7)), (x, y, z, i) => mix('#54402c', '#735a3e', hash(i)))];
  for (let i = 0; i < 110; i++) {
    const h1 = hash(i * 3 + 1), h2 = hash(i * 3 + 2), h3 = hash(i * 3 + 3), a = i * 2.39996, e = 0.03 + (((i * 7) % 110) / 110) ** 1.25 * 0.86, [r, y] = at(e), [r2, y2] = at(e + 0.02), up = new THREE.Vector3((r2 - r) * Math.cos(a), y2 - y, (r2 - r) * Math.sin(a)).normalize(), side = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)), out = side.clone().cross(up).normalize(); if (out.y < 0) out.negate();
    const turn = (h1 - 0.5) * 2.1 + (i % 5 === 0 ? 1.2 : 0), dir = up.multiplyScalar(Math.cos(turn)).addScaledVector(side, Math.sin(turn)), long = (0.24 + h2 * 0.24) * (1.15 - e * 0.45), thick = 0.018 + h3 * 0.018, c = new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a)).addScaledVector(out, 0.012 + (i % 4) * 0.012);
    const end = (s, k = 1) => c.clone().addScaledVector(dir, s * long * k).toArray(), bark = ['#7d5434', '#5b3a22', '#94683f', '#6a4629'][i % 4];
    parts.push(dye(rod(end(-1), end(1), thick, thick * 0.86, 7), (x, yy, z, k) => mix(bark, '#3f2a19', hash(k + i) * 0.35)));
    for (const s of [-1, 1]) parts.push(dye(rod(end(s, 0.995), end(s, 1 + thick * 1.5 / long), thick * (s < 0 ? 0.98 : 0.84), 0.006, 7), (i + s) % 3 ? bark : '#c29a66')); // (some freshly gnawed)
  }
  return mergeGeometries(parts);
}

// ---------- Moss on a lying log: thicker in the middle, ragged and tucked into the bark all around ----------
// Like a cylinder of r1 (top) and r2 (bottom), before it's laid down. up: which way around is up
export function mossOn(r1, r2, long, { up = H, half = 1.25, seed = 1 } = {}) {
  const N = Math.max(18, Math.round(long * 7)), K = 14, pos = [], uv = [], id = [];
  for (let j = 0; j <= N; j++) for (let k = 0; k <= K; k++) {
    const u = (j / N) * 2 - 1, v = (k / K) * 2 - 1, s = v < 0 ? 1 : 2, wide = 0.5 + 0.5 * wavy((u + 1) * long * 1.5, seed + s) , far = 1 - 0.3 * wavy((v + 1) * 3.2, seed + (u < 0 ? 3 : 4)) * Math.abs(u);
    const a = up + v * half * wide, y = (u * far * long) / 2, t = y / long + 0.5, edge = Math.min(1, (1 - Math.abs(v)) * 3.5, (1 - Math.abs(u)) * N * 0.3), lump = 0.35 + 0.65 * wavy(u * long * 2.6 + v * 3, seed + 5) , r = (r2 + (r1 - r2) * t) * (0.975 + edge * (0.035 + 0.05 * lump));
    pos.push(Math.sin(a) * r, y, Math.cos(a) * r); uv.push((a * r) / 0.7, y / 0.7);
  }
  for (let j = 0; j < N; j++) for (let k = 0; k < K; k++) { const a = j * (K + 1) + k, b = a + K + 1; id.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals(); return g;
}

// ---------- Picnic Flat: a table that sat out the storm, and a blanket held down by four stones ----------
export function picnicTable() {
  const parts = [], wood = (n) => (x, y, z, i) => mix('#a5825a', '#8a6a48', 0.25 + 0.5 * hash(n) + 0.25 * hash(i + n)), board = (n, w, h, d, pos, rot) => parts.push(dye(box(w, h, d), wood(n), pos, rot));
  for (let i = 0; i < 5; i++) board(i, 1.8 - (i % 2) * 0.012, 0.045, 0.148, [0, 0.74, (i - 2) * 0.156]);
  for (const s of [-1, 1]) { for (const k of [0, 1]) board(9 + k + s, 1.8 - k * 0.012, 0.045, 0.13, [0, 0.44, s * (0.62 + k * 0.138)]); }
  for (const x of [-0.62, 0.62]) { board(20 + x, 0.05, 0.09, 0.76, [x, 0.67, 0]); board(24 + x, 0.05, 0.09, 1.5, [x, 0.37, 0]); for (const s of [-1, 1]) parts.push(dye(rod([x + 0.05, 0.7, s * 0.24], [x + 0.05, -0.06, s * 0.62], 0.04, 0.04, 4), wood(30 + s))); }
  // the basket on it, with its cloth
  const weave = (x, y, z, i) => mix('#c89a55', '#8f6530', (Math.floor((Math.atan2(z, x) * 14) / Math.PI) + Math.floor(y / 0.028)) & 1 ? 0.75 : 0.1);
  parts.push(dye(turned([[0, 0], [0.13, 0], [0.165, 0.1], [0.175, 0.17], [0.16, 0.17], [0.14, 0.12], [0, 0.12]], 28), weave, [-0.35, 0.763, 0.06], [0, 0.3, 0], [1.25, 1, 0.85]), dye(new THREE.TorusGeometry(0.178, 0.012, 6, 30).rotateX(H), '#a97a3c', [-0.35, 0.933, 0.06], [0, 0.3, 0], [1.25, 1, 0.85]), dye(new THREE.TorusGeometry(0.17, 0.011, 6, 22, Math.PI), '#a97a3c', [-0.35, 0.93, 0.06], [0, 0.3 + H, 0], [0.88, 1, 1]));
  parts.push(dye(new THREE.SphereGeometry(0.14, 18, 8, 0, 7, 0, H), (x, y, z) => ((Math.floor(x / 0.04) + Math.floor(z / 0.04)) & 1 ? new THREE.Color('#c4452a') : new THREE.Color('#f4e6bf')), [-0.35, 0.905, 0.06], [0, 0.3, 0], [1.2, 0.42, 0.85]));
  for (const [x, z, c] of [[0.12, 0.1, '#c23a2a'], [0.24, 0.02, '#b8c04a'], [0.17, 0.2, '#c23a2a']]) parts.push(dye(turned([[0, 0.012], [0.02, 0], [0.045, 0.02], [0.05, 0.045], [0.036, 0.078], [0.012, 0.082], [0, 0.072]], 14), c, [x, 0.763, z]), dye(rod([x, 0.83, z], [x + 0.008, 0.862, z], 0.004, 0.003, 5), '#5a3b20')); // three apples
  return mergeGeometries(parts);
}
export function blanket(size, ground) { // checked, and it lies perfectly flat; ground(x, z): how high the grass is there
  const N = 18, s = size / N, pos = [], col = [], id = [], c = new THREE.Color(), RED = new THREE.Color('#bf3b2c'), PALE = new THREE.Color('#f1e2c4'), parts = [];
  for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) { const x = -size / 2 + i * s, z = -size / 2 + k * s, n = pos.length / 3; c.copy(PALE).lerp(RED, ((i & 1) + (k & 1)) / 2); for (const [a, b] of [[0, 0], [0, s], [s, s], [s, 0]]) { pos.push(x + a, ground(x + a, z + b) + 0.022, z + b); col.push(c.r, c.g, c.b); } id.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(id); g.computeVertexNormals(); parts.push(g);
  for (const [a, b, k] of [[-1, -1, 0], [1, -1, 1], [1, 1, 2], [-1, 1, 3]]) { const x = a * (size / 2 - 0.1), z = b * (size / 2 - 0.1); parts.push(dye(new THREE.IcosahedronGeometry(1, 1), (px, py, pz, i) => mix('#8b9691', '#6d7873', hash(Math.round(px * 9) + Math.round(py * 7) + Math.round(pz * 5) + k)), [x, ground(x, z) + 0.05, z], [0.2 * k, k * 1.3, 0], [0.12, 0.075, 0.1])); } // a stone on every corner, for the wind
  return mergeGeometries(parts);
}
