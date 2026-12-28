// The museum's truck, 1926, as painted parts [geometry, color, position, rotation, scale]: hood and radiator, an open cab with
// a bench, and the big box for whatever is being brought back. It faces -x and stands on y 0; the bumper is at x -4.15 and the
// back doors are at 1.62. Whoever builds it adds the glass (windshield()) and the lettering on its sides (at z 1.012).
import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { B, bar, Cy, S } from '../cars.js';
import { bow, turned } from '../shapes.js';

const H = Math.PI / 2, GREEN = '#6b7f56', DEEP = '#4d5d3e', IRON = '#3a3430', TIRE = '#2c2521', OAK = '#cfa35a', BRASS = '#c9a24e', LEATHER = '#7a4a2a', LENS = '#f7e6b4';

// a shape as seen from the front (x across, y up), drawn out along the truck from x = a to x = b; front: how wide it still is at a
const along = (draw, a, b, front = 1) => {
  const s = new THREE.Shape(); draw(s); const g = new THREE.ExtrudeGeometry(s, { depth: b - a, bevelEnabled: false, curveSegments: 14 }), p = g.attributes.position;
  if (front !== 1) for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (front + ((1 - front) * p.getZ(i)) / (b - a)));
  return toCreasedNormals(g.rotateY(H).translate(a, 0, 0), 0.6);
};
// a flat piece as seen from the side, drawn with x along the truck and y up, wide pieces standing around z = 0
const flat = (draw, wide) => { const s = new THREE.Shape(); draw(s); return toCreasedNormals(new THREE.ExtrudeGeometry(s, { depth: wide, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, -wide / 2), 0.6); };
const nose = (w, low, side, top) => (s) => { s.moveTo(-w, low); s.lineTo(-w, side); s.bezierCurveTo(-w, side + (top - side) * 0.7, -w * 0.55, top, 0, top); s.bezierCurveTo(w * 0.55, top, w, side + (top - side) * 0.7, w, side); s.lineTo(w, low); };
const arched = (w, low, edge) => (s) => { s.moveTo(-w, low); s.lineTo(-w, edge); s.quadraticCurveTo(0, edge + 0.2, w, edge); s.lineTo(w, low); if (low > 2) s.quadraticCurveTo(0, low + 0.2, -w, low); };

function wheel(put, x, z, s) {
  const y = 0.44; put(bow(0.372, 0.068, 12, 44), TIRE, [x, y, z]); put(turned([[0.27, -0.05], [0.325, -0.056], [0.325, 0.056], [0.27, 0.05], [0.27, -0.05]], 44), OAK, [x, y, z], [H, 0, 0]);
  for (let i = 0; i < 6; i++) put(Cy(0.019, 0.58, 0.019, 10), OAK, [x, y, z], [0, 0, i * (Math.PI / 6) + 0.1]);
  put(Cy(0.085, 0.1, 0.075), OAK, [x, y, z], [s * H, 0, 0]); put(turned([[0.058, 0], [0.054, 0.03], [0.03, 0.042], [0, 0.044]], 24), BRASS, [x, y, z + s * 0.045], [s * H, 0, 0]);
}

export function truck() {
  const p = [], put = (geo, color, pos, rot, scale) => p.push([geo, color, pos, rot, scale]);
  // underneath: two long beams, axles on their springs, the shaft between
  for (const s of [-1, 1]) { put(B(5.4, 0.12, 0.08), IRON, [-1.15, 0.76, s * 0.4]); for (const x of [-3.4, 0.9]) { put(B(0.1, 0.24, 0.07), IRON, [x, 0.57, s * 0.4]); [[0.96, 0.69], [0.7, 0.667], [0.44, 0.644]].forEach(([l, y]) => put(B(l, 0.02, 0.06), '#4a433d', [x, y, s * 0.4])); wheel(put, x, s * 0.8, s); } }
  for (const x of [-3.4, 0.9]) put(Cy(0.04, 1.56, 0.04, 14), IRON, [x, 0.44, 0], [H, 0, 0]); put(S(0.14), IRON, [0.9, 0.44, 0]); put(bar([-2.6, 0.6, 0], [0.9, 0.46, 0], 0.03), IRON); for (const x of [-1.7, -0.9, -0.1, 1.5]) put(B(0.1, 0.11, 1.9), LEATHER, [x, 0.868, 0]);
  // the hood, with slots for the heat, and the radiator in front of it
  put(along(nose(0.42, 0.7, 1.08, 1.29), -3.96, -2.8, 0.8), GREEN); put(along(nose(0.365, 0.68, 1.09, 1.315), -4.05, -3.94), BRASS); put(along(nose(0.3, 0.75, 1.05, 1.25), -4.062, -4.05), '#26211d'); for (let i = 0; i < 8; i++) put(B(0.01, 0.008, 0.58), BRASS, [-4.064, 0.79 + i * 0.045, 0]); for (let i = -2; i <= 2; i++) put(B(0.01, 0.4, 0.008), BRASS, [-4.066, 0.96, i * 0.11]);
  put(Cy(0.04, 0.05), BRASS, [-4.0, 1.335, 0]); put(S(0.032), BRASS, [-4.0, 1.375, 0]); put(bar([-3.93, 1.298, 0], [-2.82, 1.298, 0], 0.01), DEEP);
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) put(B(0.03, 0.22, 0.02), DEEP, [-3.62 + i * 0.1, 0.94, s * (0.363 + i * 0.0073)]);
  // the cowl, the low sides of the cab, a bench, and what a driver needs
  put(along(nose(0.76, 0.68, 1.1, 1.3), -2.82, -2.52, 0.553), GREEN); put(B(0.7, 0.05, 1.44), LEATHER, [-2.2, 0.73, 0]);
  for (const s of [-1, 1]) {
    put(B(0.66, 0.6, 0.05), GREEN, [-2.21, 0.98, s * 0.735]); put(bar([-2.53, 1.285, s * 0.735], [-1.91, 1.285, s * 0.735], 0.028), DEEP); for (const x of [-2.47, -1.97]) put(B(0.012, 0.52, 0.008), DEEP, [x, 0.99, s * 0.7605]); put(bar([-2.08, 1.12, s * 0.782], [-1.99, 1.12, s * 0.782], 0.011), BRASS); put(Cy(0.008, 0.026, 0.008, 10), BRASS, [-2.0, 1.12, s * 0.77], [H, 0, 0]);
    put(B(0.98, 0.04, 0.3), LEATHER, [-2.15, 0.485, s * 0.8]); for (const x of [-2.5, -1.8]) put(bar([x, 0.72, s * 0.42], [x, 0.48, s * 0.7], 0.018), IRON); // running boards
    put(flat((q) => { q.moveTo(-3.4 - Math.cos(0.2) * 0.545, 0.44 - Math.sin(0.2) * 0.545); q.absarc(-3.4, 0.44, 0.545, Math.PI + 0.2, 0.6, true); q.quadraticCurveTo(-2.77, 0.505, -2.6, 0.505); q.lineTo(-2.6, 0.475); q.quadraticCurveTo(-2.79, 0.475, -3.4 + Math.cos(0.6) * 0.515, 0.44 + Math.sin(0.6) * 0.515); q.absarc(-3.4, 0.44, 0.515, 0.6, Math.PI + 0.2, false); }, 0.3), DEEP, [0, 0, s * 0.8]); // the front fenders
    put(flat((q) => { const a = 0.52; q.moveTo(-3.4 + Math.cos(a) * 0.53, 0.44 + Math.sin(a) * 0.53); q.absarc(-3.4, 0.44, 0.53, a, Math.PI - a, false); }, 0.012), DEEP, [0, 0, s * 0.656]); put(B(1.12, 0.02, 0.36), DEEP, [-3.38, 0.71, s * 0.5]);
    put(turned([[0, 0], [0.06, 0.004], [0.115, 0.05], [0.13, 0.13], [0.136, 0.135], [0.136, 0.155], [0.12, 0.155]], 30), BRASS, [-3.8, 1.09, s * 0.53], [0, 0, H]); put(Cy(0.122, 0.012), LENS, [-3.948, 1.09, s * 0.53], [0, 0, H]); put(bar([-3.86, 0.97, s * 0.53], [-3.86, 0.86, s * 0.53], 0.018), IRON); put(bar([-3.86, 0.86, s * 0.34], [-3.86, 0.86, s * 0.54], 0.018), IRON); // the headlights
    put(bar([-2.62, 1.2, s * 0.72], [-2.62, 2.53, s * 0.72], 0.028), DEEP); // the posts that hold up the roof
    put(bar([-4.13, 0.56, s * 0.38], [-3.8, 0.74, s * 0.4], 0.022), IRON);
  }
  put(B(0.05, 0.1, 1.62, 0.02), IRON, [-4.14, 0.56, 0]); for (const y of [1.335, 1.9, 2.46]) put(bar([-2.62, y, -0.71], [-2.62, y, 0.71], y === 1.9 ? 0.012 : 0.016), DEEP);
  put(B(0.44, 0.26, 1.38), DEEP, [-2.12, 0.88, 0]); put(B(0.5, 0.14, 1.38, 0.05), LEATHER, [-2.15, 1.06, 0]); put(B(0.13, 0.5, 1.38, 0.05), LEATHER, [-1.97, 1.36, 0], [0, 0, -0.06]);
  put(bar([-2.56, 1.06, 0.36], [-2.34, 1.36, 0.36], 0.017), IRON); put(bow(0.185, 0.015, 8, 32), '#2c2521', [-2.34, 1.36, 0.36], [-0.918, H, 0]); for (const [dx, dy, dz] of [[0, 0, 0.18], [-0.143, 0.109, 0]]) put(bar([-2.34 - dx, 1.36 - dy, 0.36 - dz], [-2.34 + dx, 1.36 + dy, 0.36 + dz], 0.009), BRASS); for (const z of [0.1, -0.08]) { put(Cy(0.055, 0.014), BRASS, [-2.514, 1.12, z], [0, 0, H]); put(Cy(0.044, 0.016), '#f0e6c8', [-2.512, 1.12, z], [0, 0, H]); } put(B(0.02, 0.008, 0.032), IRON, [-2.504, 1.125, 0.1]);
  // the box: posts and rails outside, two doors at the back, and a roof that reaches over the cab
  put(along(arched(1, 0.92, 2.49), -1.9, 1.6), GREEN); put(along(arched(1.07, 2.47, 2.52), -2.98, 1.74), DEEP);
  for (const s of [-1, 1]) { for (const x of [-1.855, 1.555]) put(B(0.09, 1.52, 0.022), DEEP, [x, 1.7, s]); for (const y of [0.945, 2.4]) put(B(3.5, 0.07, 0.022), DEEP, [-0.15, y, s]); }
  for (const s of [-1, 1]) {
    put(B(0.024, 1.4, 0.88), '#74895e', [1.606, 1.7, s * 0.455]); for (const y of [1.06, 2.34]) put(B(0.02, 0.09, 0.88), DEEP, [1.614, y, s * 0.455]); for (const z of [0.055, 0.855]) put(B(0.02, 1.4, 0.09), DEEP, [1.6135, 1.7, s * z]);
    for (const y of [1.3, 2.1]) { put(B(0.014, 0.05, 0.42), IRON, [1.627, y, s * 0.72]); put(Cy(0.02, 0.09, 0.02, 14), IRON, [1.624, y, s * 0.925]); } put(Cy(0.13, 0.014), BRASS, [1.62, 1.96, s * 0.455], [0, 0, H]); put(Cy(0.108, 0.018), '#4b5f63', [1.62, 1.96, s * 0.455], [0, 0, H]);
  }
  put(bar([1.652, 1.36, 0.05], [1.652, 1.86, 0.05], 0.012), BRASS); for (const y of [1.4, 1.82]) put(Cy(0.02, 0.035, 0.02, 12), BRASS, [1.638, y, 0.05], [0, 0, H]); put(bar([1.67, 1.62, 0.05], [1.67, 1.62, 0.2], 0.012), BRASS); // the bolt
  put(B(1.2, 0.05, 0.05), IRON, [1.3, 0.66, 0.62], [0, 0, 0], [0.4, 1, 1]); put(Cy(0.045, 0.06), '#b5341f', [1.56, 0.66, 0.62], [0, 0, H]); put(Cy(0.05, 0.02), BRASS, [1.53, 0.66, 0.62], [0, 0, H]); put(bar([1.12, 0.67, 0.42], [1.12, 0.67, 0.62], 0.02), IRON); // the tail lamp, on an arm of its own
  return p;
}

// the two panes of the windshield: [width, height, how high its middle is]
export const windshield = { x: -2.62, panes: [[1.4, 0.54, 1.617], [1.4, 0.53, 2.18]] };
