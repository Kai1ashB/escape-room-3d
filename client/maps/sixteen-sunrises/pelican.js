// The Pelican, the small round capsule that brings Odile, from outside and from inside; and Odile herself.
// The capsule's middle is its group's origin: the grapple pin sticks out on top, the docking ring to port (-x).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { person } from '../pill-cast.js';
import { bent, dye, mix, rod, turned } from '../shapes.js';
import * as D from './data.js';
import * as X from './textures.js';

const H = Math.PI / 2, HOLE = 0.54, ball = (r, w = 16, h = 11) => new THREE.SphereGeometry(r, w, h);
const wide = (y) => 1.29 - ((y + 0.5) / 1.28) * 0.3; // how far the hull is from the middle, at a height between -0.5 and 0.78
const merged = (P) => { const g = mergeGeometries(P, false); for (const q of P) q.dispose(); return g; };
const lathe = (pts, seg = 48) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), seg);
const arc = (y0, y1, mid, w, off = 0.006, seg = 28) => { const a = w / wide((y0 + y1) / 2); return new THREE.CylinderGeometry(wide(y1) + off, wide(y0) + off, y1 - y0, seg, 1, true, mid - a / 2, a).translate(0, (y0 + y1) / 2, 0); }; // a piece of something thin lying on the hull

export function pelican({ M, HULL, QUILT, mats, tex, reg, add, mesh, deaf }) {
  const z = mats('out'), g = add(new THREE.Group()), q = (geo, mat, p, r, to = g) => deaf(mesh(geo, mat, p, to, r)), steel = M('out', '#a9b3b8', { roughness: 0.55 }), shield = M('out', '#4a3c36', { roughness: 0.9 });
  // ----- Outside: a hull like the station's, open where the docking ring sits -----
  { const pts = [[1.29, -0.62], [1.305, -0.56]]; for (let i = 0; i <= 22; i++) { const y = -0.5 + (1.28 * i) / 22; pts.push([wide(y), y]); } pts.push([0.965, 0.85], [0.91, 0.91], [0.5, 1.19], [0.45, 1.24], [0.43, 1.29], [0.0001, 1.29]);
    const geo = lathe(pts, 96), p = geo.attributes.position, uv = geo.attributes.uv, at = [0], keep = []; for (let j = 1; j < pts.length; j++) at.push(at[j - 1] + Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1])); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, at[i % pts.length] / 2.4);
    const inside = (i) => p.getX(i) < 0 && Math.hypot(p.getY(i), p.getZ(i)) < HOLE + 0.1, ix = geo.index.array; for (let i = 0; i < ix.length; i += 3) if (!(inside(ix[i]) && inside(ix[i + 1]) && inside(ix[i + 2]))) keep.push(ix[i], ix[i + 1], ix[i + 2]); geo.setIndex(keep); q(geo, HULL, [0, 0, 0]); }
  q(lathe([[0.0001, -1.04], [0.5, -1.015], [0.95, -0.93], [1.22, -0.8], [1.325, -0.69], [1.33, -0.62], [1.285, -0.6]]), shield, [0, 0, 0]); q(lathe([[1.32, -0.665], [1.345, -0.66], [1.345, -0.61], [1.29, -0.595]]), z.orange, [0, 0, 0]);
  for (const [y0, y1, a] of [[-0.2, -0.03, 0.62], [0.6, 0.66, 0]]) q(new THREE.CylinderGeometry(wide(y1) + 0.008, wide(y0) + 0.008, y1 - y0, 64, 1, true, -H + a, Math.PI * 2 - a * 2), z.orange, [0, (y0 + y1) / 2, 0]); // (the wide band stops at the docking ring)
  { const name = M('out', '#ffffff', { map: tex(768, 188, (c, w, h) => { c.clearRect(0, 0, w, h); X.fit(c, 'PELICAN', w / 2, h * 0.53, w * 0.94, 158); }), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }); for (const a of [H, 0, Math.PI]) q(arc(-0.5, -0.24, a, 1.06), name, [0, 0, 0]); }
  q(new THREE.CylinderGeometry(0.3, 0.36, 0.05, 32), steel, [0, 1.305, 0]); q(new THREE.CylinderGeometry(0.035, 0.05, D.PIN - 1.32, 14), steel, [0, (D.PIN + 1.32) / 2 - 0.02, 0]); q(ball(0.1, 20, 14), z.orange, [0, D.PIN, 0]);
  // a round window on each side, lit from inside, and four boxes of thrusters
  const glow = reg('out', new THREE.MeshBasicMaterial({ color: '#ffd98f' })), lean = Math.atan2(0.3, 1.28);
  for (const s of [-1, 1]) { const a = s < 0 ? Math.PI - 0.34 : 0.34, r = wide(0.36), o = add(new THREE.Group(), g); o.position.set(Math.sin(a) * r, 0.36, Math.cos(a) * r); o.rotation.set(-lean, a, 0, 'YXZ'); q(new THREE.CircleGeometry(0.17, 32), glow, [0, 0, 0.012], undefined, o); q(new THREE.TorusGeometry(0.18, 0.03, 10, 36), steel, [0, 0, 0.004], undefined, o); }
  for (const a of [0.95, Math.PI - 0.95, -0.78, Math.PI + 0.78]) { const y = 0.5, r = wide(y) + 0.02, o = add(new THREE.Group(), g); o.position.set(Math.sin(a) * r, y, Math.cos(a) * r); o.rotation.set(-lean, a, 0, 'YXZ'); q(new THREE.BoxGeometry(0.24, 0.2, 0.12), z.white, [0, 0, 0], undefined, o); for (const s of [-1, 1]) q(new THREE.CylinderGeometry(0.032, 0.055, 0.08, 14), steel, [s * 0.06, 0, 0.09], [H, 0, 0], o); }
  // the ring: a tube with a thick wall, six catches, and a lid at its far end that swings up under the ceiling
  q(lathe([[HOLE, 0.5], [HOLE, 0.02], [HOLE + 0.02, 0], [HOLE + 0.1, 0], [HOLE + 0.12, 0.02], [HOLE + 0.12, 0.5]], 56), steel, [-1.4, 0, 0], [0, 0, -H]); q(lathe([[HOLE + 0.025, 0.004], [HOLE + 0.03, -0.012], [HOLE + 0.09, -0.012], [HOLE + 0.095, 0.004]], 56), z.orange, [-1.4, 0, 0], [0, 0, -H]);
  for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 + 0.5; q(new THREE.BoxGeometry(0.16, 0.06, 0.1), z.white, [-1.27, Math.cos(a) * (HOLE + 0.14), Math.sin(a) * (HOLE + 0.14)], [a, 0, 0]); }
  const lid = add(new THREE.Group(), g); lid.position.set(-0.88, HOLE - 0.03, 0); q(new THREE.CylinderGeometry(HOLE - 0.012, HOLE - 0.012, 0.05, 48), z.white, [0, 0.03 - HOLE, 0], [0, 0, H], lid); q(new THREE.TorusGeometry(HOLE - 0.09, 0.012, 8, 44), steel, [-0.027, 0.03 - HOLE, 0], [0, H, 0], lid); q(new THREE.CapsuleGeometry(0.02, 0.36, 5, 10), z.orange, [-0.055, 0.03 - HOLE, 0], [0.6, 0, 0], lid);

  // ----- Inside: a padded cabin for one, seen through the ring once she's docked -----
  const cabin = add(new THREE.Group(), g), warm = { emissive: '#ffc98a', emissiveIntensity: 0.2 };
  { const pts = [[0.0001, -0.585], [1.14, -0.585], [1.19, -0.53], [wide(0.76) - 0.08, 0.72], [0.8, 0.84], [0.5, 0.98], [0.0001, 1.0]], geo = lathe(pts, 48), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 1.5); q(geo, M('out', '#f2e2c8', { map: QUILT, side: THREE.BackSide, ...warm }), [0, 0, 0], undefined, cabin); }
  const P = [], put = (...a) => P.push(dye(...a)), O = X.ORANGE, deep = mix(O, '#401808', 0.3), pale = '#ece6d8', seat = (pts, w, d, color, pos, rot) => put(new THREE.CapsuleGeometry(d, pts, 6, 18), color, pos, rot, [w, 1, 1]);
  put(new THREE.CylinderGeometry(1.15, 1.15, 0.02, 48), '#3d5a80', [0, -0.56, 0]); put(new THREE.CylinderGeometry(0.16, 0.24, 0.26, 28), '#8f999f', [0.42, -0.42, 0]);
  // her seat, looking at the door
  put(new THREE.BoxGeometry(0.1, 0.94, 0.6), '#d5d9d8', [0.71, 0.14, 0], [0, 0, -0.16]); put(new THREE.BoxGeometry(0.6, 0.08, 0.62), '#d5d9d8', [0.38, -0.27, 0]);
  for (let i = 0; i < 5; i++) seat(0.4, 0.8, 0.085, i % 2 ? deep : O, [0.58 + i * 0.0215, -0.115 + i * 0.133, 0], [H, 0, 0]); for (let i = 0; i < 4; i++) seat(0.42, 1, 0.075, i % 2 ? deep : O, [0.125 + i * 0.128, -0.195, 0], [H, 0, 0]);
  for (const s of [-1, 1]) { put(new THREE.CapsuleGeometry(0.035, 0.34, 6, 12), '#8f999f', [0.34, 0.05, s * 0.38], [0, 0, H]); put(rod([0.44, -0.24, s * 0.36], [0.44, 0.05, s * 0.38], 0.022), '#8f999f'); }
  seat(0.22, 1, 0.09, pale, [0.665, 0.6, 0], [H, 0, 0]);
  for (const s of [-1, 1]) { put(bent([[0.57, 0.5, s * 0.1], [0.47, 0.4, s * 0.14], [0.47, 0.22, s * 0.2], [0.44, 0.08, s * 0.27]], 0.014, 18, 6), '#33475f'); put(new THREE.BoxGeometry(0.02, 0.06, 0.05), '#d9dedd', [0.438, 0.06, s * 0.275], [0.3 * s, 0, 0.2]); }
  // a little desk on either side, with lamps and dials
  for (const s of [-1, 1]) { put(new THREE.BoxGeometry(0.34, 0.5, 0.2), '#dfe5e7', [0.3, 0.12, s * 0.78], [s * -0.12, s * 0.5, 0]); for (let i = 0; i < 6; i++) put(ball(0.022, 10, 7), ['#8fe8ff', '#ff8a4a', '#8ff0a8'][(i + (s > 0 ? 1 : 0)) % 3], [0.17 + (i % 3) * 0.085, 0.27 - Math.floor(i / 3) * 0.09, s * (0.715 - (i % 3) * 0.05)]); put(new THREE.CylinderGeometry(0.055, 0.055, 0.012, 20), '#16283c', [0.24, 0.02, s * 0.665], [s * -H, 0, s * -0.5]); }
  for (let i = 0; i < 9; i++) { const a = H + (i - 4) * 0.16; put(ball(0.028, 10, 7), i % 2 ? '#ffd08a' : '#fff2d6', [Math.sin(a) * 0.86, 0.72, Math.cos(a) * 0.86]); } // small lights along the ceiling
  q(merged(P), M('out', '#ffffff', { vertexColors: true, roughness: 0.75, ...warm }), [0, 0, 0], undefined, cabin);
  // a toy pelican on a string: when it floats, you're in space
  { const T = []; T.push(dye(ball(0.06), '#f6f2e6', [0, 0, 0], [0, 0, 0], [1.25, 0.9, 0.9]), dye(ball(0.034), '#f6f2e6', [-0.075, 0.055, 0]), dye(new THREE.ConeGeometry(0.02, 0.1, 10), '#f0942a', [-0.145, 0.045, 0], [0, 0, H + 0.15], [1, 1, 0.8]), dye(ball(0.007, 8, 6), '#22262b', [-0.09, 0.066, 0.028]), dye(ball(0.007, 8, 6), '#22262b', [-0.09, 0.066, -0.028]), dye(ball(0.04), '#d9dcd8', [0.02, 0.01, 0.045], [0, 0.3, 0.2], [1.2, 0.6, 0.35]), dye(ball(0.04), '#d9dcd8', [0.02, 0.01, -0.045], [0, -0.3, 0.2], [1.2, 0.6, 0.35]), dye(rod([0, 0.04, 0], [0.05, 0.42, 0], 0.003, 0.003, 5), '#8a7a62')); q(merged(T), M('out', '#ffffff', { vertexColors: true, roughness: 0.75, ...warm }), [-0.12, 0.44, 0.34], undefined, cabin); }
  return { g, lid, cabin };
}

// Odile: silver hair in a bun, big glasses, an orange suit, and a doormat she's brought all the way up. She looks toward -z;
// her middle is the group's origin, so she turns round it
export function odile({ PAINT, tex, picMat, add, deaf }) {
  const g = add(new THREE.Group()), body = add(new THREE.Group(), g), R = 0.24, TALL = 1.5, F = TALL - R - 0.02, O = X.ORANGE, pale = '#e9edee', NAVY = X.NAVY, a3 = (a, y, r) => [Math.sin(a) * r, y, Math.cos(a) * r];
  const K = { group: (at, parent, ry = 0) => { const o = add(new THREE.Group(), parent); o.position.set(...at); o.rotation.y = ry; return o; }, painted: (P) => new THREE.Mesh(merged(P.map(([geo, c, p, r, s]) => dye(geo, c, p, r, s))), PAINT('out')), keep: (o) => o, deaf };
  const hoop = (r, y, h, up = 0.006) => turned([[r - 0.003, y], [r + up, y + 0.004], [r + up, y + h - 0.004], [r - 0.003, y + h]], 36);
  const who = person(K, body, [0, -TALL / 2, 0], Math.PI, { r: R, tall: TALL, skin: '#c98f6b', nose: '#b87a56', cheek: '#cf7f62', top: O, bottom: O, trim: pale, hair: '#c9ced2', hairStyle: 'bun', extra: [
    [hoop(R + 0.018, 0.56, 0.05), pale], [turned([[0.05, -0.004], [R - 0.05, 0.004], [R + 0.004, 0.06], [R + 0.022, 0.13], [R + 0.02, 0.17], [R + 0.01, 0.175]], 36), '#3a4654'], [hoop(R + 0.02, 0.045, 0.03, 0.002).scale(0.9, 1, 0.9), pale],
    [new THREE.CapsuleGeometry(0.008, F - 0.86, 4, 8), pale, [0, (F - 0.2 + 0.64) / 2, R + 0.018]], [new THREE.TorusGeometry(R + 0.02, 0.026, 10, 40), pale, [0, F - 0.2, 0], [H, 0, 0]],
    [new THREE.CylinderGeometry(0.052, 0.052, 0.012, 26).rotateX(H), '#2b4f9e', a3(0.52, F - 0.33, R + 0.018), [0, 0.52, 0]],
    ...[-1, 1].flatMap((s) => [[new THREE.TorusGeometry(0.066, 0.009, 8, 30), NAVY, a3(s * 0.34, F + 0.042, R + 0.012), [0, s * 0.34, 0]], [bent([a3(s * 0.62, F + 0.05, R + 0.014), a3(s * 1.1, F + 0.05, R + 0.012), a3(s * 1.7, F + 0.04, R + 0.01)], 0.006, 10, 6), NAVY]]), [new THREE.CapsuleGeometry(0.006, 0.03, 4, 8), NAVY, [0, F + 0.05, R + 0.016], [0, 0, H]],
  ] });
  // the patch: a little white heron on blue
  { const p = a3(0.52, F - 0.33, R + 0.026), o = deaf(K.painted([[ball(0.016, 10, 7), pale, [-0.004, -0.006, 0], [0, 0, 0.3], [1.3, 0.8, 0.3]], [rod([-0.016, -0.002, 0], [-0.022, 0.026, 0], 0.0035, 0.0035, 6), pale], [rod([-0.022, 0.026, 0], [-0.037, 0.022, 0], 0.003, 0.001, 6), '#ffb04a'], [rod([0, -0.016, 0], [0, -0.034, 0], 0.0022, 0.0022, 5), '#ffb04a']])); o.position.set(...p); o.rotation.y = 0.52; who.body.add(o); }
  // the doormat, held up by its corners
  const mat = add(new THREE.Group(), who.body), W = 0.84, T = 0.47; mat.position.set(0, 0.74, R + 0.13);
  mat.add(deaf(K.painted([[new THREE.BoxGeometry(W, T, 0.026), '#7a4a22'], ...Array.from({ length: 17 }, (_, i) => [new THREE.BoxGeometry(0.012, 0.024, 0.012), '#a8743c', [(i - 8) * (W / 17.4), -T / 2 - 0.01, 0]])])));
  { const t = tex(768, Math.round((768 * T) / W), X.drawMat), o = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.012, T - 0.012), picMat('out', t, 0.2)); o.position.z = 0.0145; mat.add(deaf(o)); }
  who.hands.forEach((h, i) => { h.position.set((i ? 1 : -1) * (W / 2 - 0.09), 0.74 + T / 2 - 0.004, R + 0.135); h.rotation.set(0, 0, 0); h.scale.set(1, 1, 1.25); });
  g.visible = false; return { g, body };
}
