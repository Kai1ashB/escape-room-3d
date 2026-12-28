// One of Orrun's carts, as a list of colored pieces for painted(): a riveted tub with a curved rim, a padded bench, and flanged wheels that run
// on the rails (their tops are 0.175 m above the ground, 0.42 m to either side). It faces -z, and it's 1.8 m long
import * as THREE from 'three';
import { bow, hose, rod, turned } from '../shapes.js';

const H = Math.PI / 2, RED = '#a8281e', DEEP = '#7c1d15', GOLD = '#e0b04a', IRON = '#4b4440', WOOD = '#6b4526', SEAT = '#a5612c';
export const FLOOR = 0.475;
const rim = (z) => 0.86 + (z < 0 ? 0.15 : 0.27) * (z / 0.9) ** 2;

export function cart(first, last) {
  const P = [], put = (geo, color, pos, rot, scale) => P.push([geo, color, pos, rot, scale]), box = (a, b, color) => put(new THREE.BoxGeometry(b[0] - a[0], b[1] - a[1], b[2] - a[2]), color, a.map((v, i) => (v + b[i]) / 2));
  // the tub: two sides with a curved top, a front, a back, and planks for a floor
  for (const s of [-1, 1]) {
    const o = new THREE.Shape(); o.moveTo(-0.9, 0.42); o.lineTo(0.9, 0.42); for (let i = 0; i <= 24; i++) { const z = 0.9 - (i / 24) * 1.8; o.lineTo(z, rim(z)); }
    put(new THREE.ExtrudeGeometry(o, { depth: 0.05, bevelEnabled: false }).translate(0, 0, -0.025).rotateY(-H), RED, [s * 0.62, 0, 0]);
    for (const z of [-0.45, 0.45]) { box([s * 0.65 - 0.012, 0.42, z - 0.035], [s * 0.65 + 0.012, rim(z), z + 0.035], IRON); for (let k = 0; k < 4; k++) put(new THREE.SphereGeometry(0.012, 8, 6), GOLD, [s * 0.662, 0.48 + k * 0.115, z]); }
    box([s * 0.65 - 0.006, 0.52, -0.38], [s * 0.65 + 0.004, 0.545, 0.38], GOLD); box([s * 0.65 - 0.006, 0.775, -0.38], [s * 0.65 + 0.004, 0.8, 0.38], GOLD);
    for (const z of [-0.9, 0.9]) box([s * 0.61 - 0.045, 0.415, z - 0.034], [s * 0.61 + 0.045, rim(z) - 0.004, z + 0.034], IRON);
  }
  box([-0.6, 0.42, -0.925], [0.6, rim(-0.9), -0.875], RED); box([-0.6, 0.42, 0.875], [0.6, rim(0.9), 0.925], DEEP);
  for (let i = 0; i < 5; i++) box([-0.596 + i * 0.2384 + 0.002, FLOOR - 0.045, -0.88], [-0.596 + (i + 1) * 0.2384 - 0.002, FLOOR, 0.88], i % 2 ? WOOD : '#744c2b');
  { const pts = [], n = 16; for (let i = 0; i <= n; i++) { const z = -0.86 + (i / n) * 1.72; pts.push([0.62, rim(z), z]); } pts.push([0.58, rim(0.9), 0.9], [0.3, rim(0.9), 0.9], [0, rim(0.9), 0.9], [-0.3, rim(0.9), 0.9], [-0.58, rim(0.9), 0.9]); for (let i = n; i >= 0; i--) { const z = -0.86 + (i / n) * 1.72; pts.push([-0.62, rim(z), z]); } pts.push([-0.58, rim(-0.9), -0.9], [-0.3, rim(-0.9), -0.9], [0, rim(-0.9), -0.9], [0.3, rim(-0.9), -0.9], [0.58, rim(-0.9), -0.9]); put(hose(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), true, 'centripetal'), 180, 0.036, 10, true), GOLD); }
  // the bench
  box([-0.59, FLOOR - 0.01, 0.3], [0.59, 0.61, 0.36], WOOD); box([-0.592, 0.6, 0.27], [0.592, 0.63, 0.87], WOOD); for (const s of [-1, 1]) { put(new THREE.CapsuleGeometry(0.045, 0.46, 6, 14), SEAT, [s * 0.295, 0.645, 0.55], [0, 0, H], [1, 1, 5.2]); put(new THREE.CapsuleGeometry(0.045, 0.46, 6, 14), SEAT, [s * 0.295, 0.9, 0.86], [0, 0, H], [4, 1, 1]); }
  // underneath: a frame, two axles, four wheels with a flange on the inside
  for (const s of [-1, 1]) box([s * 0.535 - 0.03, 0.3, -0.84], [s * 0.535 + 0.03, 0.43, 0.84], IRON); for (const z of [-0.82, 0, 0.82]) box([-0.51, 0.34, z - 0.035], [0.51, 0.43, z + 0.035], IRON);
  for (const z of [-0.5, 0.5]) {
    put(rod([-0.56, 0.285, z], [0.56, 0.285, z], 0.022), IRON);
    for (const s of [-1, 1]) { put(turned([[0, -0.07], [0.142, -0.07], [0.142, -0.052], [0.113, -0.046], [0.108, 0.05], [0.09, 0.054], [0.08, 0.034], [0.045, 0.034], [0.04, 0.06], [0, 0.06]], 32), '#6a605a', [s * 0.422, 0.285, z], [0, 0, -s * H]); box([s * 0.535 - 0.036, 0.225, z - 0.07], [s * 0.535 + 0.036, 0.345, z + 0.07], '#3b3531'); put(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 16), GOLD, [s * 0.576, 0.285, z], [0, 0, H]); }
  }
  // what hooks them together, or a bumper at either end of the train
  for (const [s, end] of [[-1, first], [1, last]]) { if (end) { for (const x of [-0.3, 0.3]) { put(rod([x, 0.385, s * 0.84], [x, 0.385, s * 0.97], 0.026), IRON); put(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 20), GOLD, [x, 0.385, s * 0.98], [H, 0, 0]); } } else { put(rod([0, 0.385, s * 0.84], [0, 0.385, s * 1.1], 0.022), IRON); put(bow(0.045, 0.014, 8, 20), IRON, [0, 0.385, s * 1.14], s < 0 ? [H, 0, 0] : [0, H, 0]); } }
  return P;
}
