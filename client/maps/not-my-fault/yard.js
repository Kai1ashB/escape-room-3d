// Two things that stand about on Storr Island: a rowboat lying on its head on the beach, and the hut for the instruments in the
// yard behind the hall. Both are only there to look at (the solids are in world.js).
import * as THREE from 'three';
import { bent, bow } from '../shapes.js';

const H = Math.PI / 2, HULL = '#e8703a', LOW = '#d25f2c', CREAM = '#f7f1e0', WOOD = '#b58450';

// The rowboat, upside down: planks that overlap, a keel with a skeg at the stern, a rail along what's now the lowest edge, and
// two benches you see if you look under it. Its bow is at +z. A list of colored pieces for painted()
export function dinghy() {
  const L = 3.2, N = 26, S = 6, parts = [], top = 0.6;
  // upright: k along the boat from stern to bow, t from the keel (0) up to the edge (1), out: a plank's thickness
  const wide = (k) => (k < 0.42 ? 0.45 + 0.25 * Math.sin((H * k) / 0.42) : 0.7 * (1 - ((k - 0.42) / 0.58) ** 2.3) + 0.012), keel = (k) => 0.05 * (1 - k) ** 3 + 0.17 * k ** 5, edge = (k) => 0.52 + 0.08 * (2 * k - 1) ** 2;
  const at = (k, t, out = 0) => { const w = wide(k), a = t * H, y0 = keel(k), y1 = edge(k), x = w * Math.sin(a) ** 0.82, y = y0 + (y1 - y0) * (1 - Math.cos(a)) ** 1.12; return [x + out * Math.sin(a), top - y + out * Math.cos(a), (k - 0.5) * L]; };
  const sheet = (color, f, g) => { // a strip along the boat between two lines, on both sides
    const pos = [], idx = []; for (const s of [-1, 1]) { const o = pos.length / 3; for (let i = 0; i <= N; i++) for (const q of [f(i / N), g(i / N)]) pos.push(s * q[0], q[1], q[2]); for (let i = 0; i < N; i++) { const a = o + i * 2; idx.push(...(s > 0 ? [a, a + 2, a + 1, a + 1, a + 2, a + 3] : [a, a + 1, a + 2, a + 1, a + 3, a + 2])); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); geo.setIndex(idx); geo.computeVertexNormals(); parts.push([geo, color]);
  };
  for (let j = 0; j < S; j++) { const a = j / S, b = (j + 1) / S; sheet(j % 2 ? HULL : '#ec7b45', (k) => at(k, a, j ? 0.014 : 0), (k) => at(k, b, 0)); if (j < S - 1) sheet(LOW, (k) => at(k, b, 0), (k) => at(k, b, 0.014)); }
  // the flat stern, cut to the hull's own shape
  { const s = new THREE.Shape(), half = Array.from({ length: 15 }, (_, i) => at(0, i / 14, 0.012)); half.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); [...half].reverse().forEach(([x, y]) => s.lineTo(-x, y)); parts.push([new THREE.ExtrudeGeometry(s, { depth: 0.045, bevelEnabled: false }), CREAM, [0, 0, -L / 2 - 0.035]]); }
  // keel and skeg, the rail, the stem at the bow
  const along = (fn, a = 0, b = 1, n = 20) => Array.from({ length: n + 1 }, (_, i) => fn(a + ((b - a) * i) / n));
  { const s = new THREE.Shape(), low = along((k) => [(k - 0.5) * L, top - keel(k) - 0.02], 0, 0.93), high = along((k) => [(k - 0.5) * L, top - keel(k) + 0.035 + 0.075 * Math.max(0, 1 - k / 0.3) ** 1.6], 0, 0.93); [...low, ...high.reverse()].forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y))); parts.push([new THREE.ExtrudeGeometry(s, { depth: 0.045, bevelEnabled: false }).translate(0, 0, -0.0225).rotateY(-H), CREAM]); }
  for (const s of [-1, 1]) parts.push([bent(along((k) => { const [x, y, z] = at(k, 1); return [s * (x + 0.012), y + 0.022, z]; }, 0, 1, 16), 0.026, 44, 8), CREAM]);
  parts.push([bent([[0, top - 0.6 + 0.022, L / 2 + 0.012], [0, 0.22, L / 2 + 0.02], [0, 0.4, L / 2 - 0.05], [0, 0.5, L / 2 - 0.22]], 0.03, 20, 8), CREAM]);
  for (const k of [0.3, 0.62]) parts.push([new THREE.BoxGeometry(wide(k) * 1.84, 0.028, 0.22), WOOD, [0, top - edge(k) + 0.15, (k - 0.5) * L]]);
  // a ring in the bow and the hole for a sculling oar in the stern's edge
  parts.push([bow(0.04, 0.009, 8, 20), '#9aa6a5', [0, 0.3, L / 2 + 0.05], [0, H, 0]]);
  return parts;
}

// The instrument hut: board walls, a door with a round window, a tin roof with its edges boarded, a pipe with a cap, and a mast with cups
// that turn when there's wind. x 11.8 to 14.6, z −17.8 to −15.6, the ridge along x
export function hut({ bb, bake, boxGeo, cyl, orb, rod, M, W }, X, roofB, sign) {
  const [x0, x1, z0, z1] = [11.8, 14.6, -17.8, -15.6], zc = (z0 + z1) / 2, eave = 1.56, ridge = 2.0, wall = W(256, 256, X.boards(['#d9a344', '#cf9738', '#dfac50'], 'rgba(90,54,14,0.45)'), { roughness: 0.88 }), white = M('#fbf7ea'), stone = M('#5b5f60', { roughness: 1 });
  bb([x0 - 0.05, -0.03, z0 - 0.05], [x1 + 0.05, 0.14, z1 + 0.05], stone); bb([x0, 0.14, z0], [x1, eave, z1], wall, 1.1);
  for (const [x, s] of [[x0 - 0.004, -1], [x1 + 0.004, 1]]) { const g = new THREE.ShapeGeometry(new THREE.Shape([[z0, eave], [z1, eave], [zc, ridge]].map(([z, y]) => new THREE.Vector2(-s * z, y)))), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 1.1, uv.getY(i) / 1.1); bake(g, wall, [x, 0, 0], [0, s * H, 0]); }
  const tilt = Math.atan2(ridge - eave, zc - z0), len = 1.35; for (const s of [-1, 1]) { bake(boxGeo(3.1 - (s > 0 ? 0 : 0.016), 0.06, len), roofB, [(x0 + x1) / 2, ridge + 0.05 - (len / 2) * Math.sin(tilt) + 0.004, zc + s * (len / 2 - 0.02) * Math.cos(tilt)], [s * tilt, 0, 0]); for (const x of [x0 - 0.13, x1 + 0.13]) bake(new THREE.BoxGeometry(0.04, 0.15, len - 0.02), white, [x, ridge - 0.03 - (len / 2) * Math.sin(tilt), zc + s * (len / 2 - 0.02) * Math.cos(tilt)], [s * tilt, 0, 0]); }
  cyl(0.05, x1 - x0 + 0.34, white, [(x0 + x1) / 2, ridge + 0.055, zc], [0, 0, H], 0.05, 12); for (const x of [x0, x1]) for (const z of [z0, z1]) bb([x - 0.05, 0.14, z - 0.05], [x + 0.05, eave - 0.02, z + 0.05], white);
  // the door is on the side that looks at the hall, a window on the other two sides you can see
  const d = zc - 0.05; bb([x0 - 0.035, 0.14, d - 0.44], [x0, 1.5, d + 0.44], white); bb([x0 - 0.05, 0.16, d - 0.37], [x0 - 0.03, 1.43, d + 0.37], M('#3f86ad')); cyl(0.13, 0.025, white, [x0 - 0.055, 1.12, d], [0, 0, H], 0.13, 24); cyl(0.1, 0.03, M('#24343c', { roughness: 0.3 }), [x0 - 0.056, 1.12, d], [0, 0, H], 0.1, 24); orb(0.028, M('#d3a53c', { metalness: 0.5, roughness: 0.38 }), [x0 - 0.075, 0.76, d + 0.28], undefined, 10); bb([x0 - 0.42, -0.03, d - 0.5], [x0 - 0.05, 0.1, d + 0.5], stone);
  bb([12.75, 0.62, z1], [13.65, 1.32, z1 + 0.035], white); bb([12.82, 0.69, z1 + 0.034], [13.58, 1.25, z1 + 0.04], M('#24343c', { roughness: 0.3 })); bb([13.18, 0.69, z1 + 0.034], [13.22, 1.25, z1 + 0.05], white); bb([12.82, 0.95, z1 + 0.034], [13.58, 0.99, z1 + 0.05], white); bb([12.7, 0.56, z1], [13.7, 0.62, z1 + 0.09], white); sign(x0, z1);
  cyl(0.07, 0.46, M('#9aa6a5', { metalness: 0.5, roughness: 0.42 }), [14.1, 2.0, zc - 0.5], undefined, 0.07, 18); cyl(0.12, 0.06, M('#9aa6a5', { metalness: 0.5, roughness: 0.42 }), [14.1, 2.25, zc - 0.5], undefined, 0.03, 18);
  rod([12.2, 1.9, zc], [12.2, 3.1, zc], 0.022, white, 10); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4, x = 12.2 + Math.cos(a) * 0.24, z = zc + Math.sin(a) * 0.24; rod([12.2, 3.08, zc], [x, 3.08, z], 0.01, white, 8); orb(0.05, M('#c9503a'), [x, 3.08, z], undefined, 12); } orb(0.035, white, [12.2, 3.1, zc], undefined, 12);
}
