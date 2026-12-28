// Things aboard Station Heron that want more than a box: what grows in the Greenhouse, what stands on the
// counters, the bicycles that go nowhere. Each is one geometry that carries its own colors, standing on y = 0.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { bent, dye, hash, leaf, mix, pulled, rod, stalk, turned } from '../shapes.js';

const H = Math.PI / 2, WHITE = '#e6ebed', GRAY = '#98a2a8', DARK = '#26303e', PAPER = '#f1eee2';
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), tin = (r, h, n = 20, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n);
const soft = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 4, r);
// a label bent round something of radius r, facing +z, with two lines of writing nobody can read
const label = (r, y, h, wide = 1.2) => [dye(new THREE.CylinderGeometry(r + 0.0008, r + 0.0008, h, 14, 1, true, -wide / 2, wide), PAPER, [0, y, 0]), dye(new THREE.CylinderGeometry(r + 0.0018, r + 0.0018, h * 0.17, 10, 1, true, -wide * 0.36, wide * 0.72), DARK, [0, y + h * 0.18, 0]), dye(new THREE.CylinderGeometry(r + 0.0018, r + 0.0018, h * 0.1, 10, 1, true, -wide * 0.36, wide * 0.5), GRAY, [0, y - h * 0.16, 0])];

// ----- The Greenhouse -----
const fruit = (r, color, [x, y, z]) => [dye(new THREE.SphereGeometry(r, 12, 9), color, [x, y, z], [0, 0, 0], [1, 0.88, 1]), ...[0, 1, 2, 3, 4].map((k) => dye(leaf(r * 0.34, r * 0.8, r * 0.3, 2), '#5d8f3e', [x, y + r * 0.88, z], [0.12, k * 1.2566 + x * 40, 0]))];
// A tomato plant h high, tied to its stake. Its fruit hang on the +x side, ripe ones lowest
export function vine(seed, h) {
  const q = (k) => hash(seed * 31.3 + k * 1.7), parts = [], v = new THREE.Vector3(), turn = new THREE.Matrix4();
  const stem = new THREE.CatmullRomCurve3([[0, 0, 0], [0.012 + 0.02 * q(1), h * 0.35, 0.012], [-0.014, h * 0.68, 0.008], [0.012, h, 0.014]].map((p) => new THREE.Vector3(...p)));
  parts.push(dye(new THREE.TubeGeometry(stem, 12, 0.0095, 6), (x, y) => mix('#6b8f45', '#94bb66', y / h)), dye(tin(0.006, h + 0.14, 7), '#d3c08f', [0, (h + 0.14) / 2, -0.018]));
  for (const t of [0.4, 0.78]) { stem.getPointAt(t, v); parts.push(dye(new THREE.TorusGeometry(0.019, 0.003, 5, 14), WHITE, [v.x / 2, v.y, (v.z - 0.018) / 2], [H, 0, 0])); }
  const n = 6 + Math.round(h * 7);
  for (let i = 0; i < n; i++) {
    const t = 0.16 + 0.82 * (i / (n - 1)), s = (1.1 - 0.5 * t) * (0.88 + 0.24 * q(i + 3)), L = 0.21 * s, tone = 0.3 * q(i + 40), at = (k) => [0, 0.06 * s * Math.sin(k * 2.7), k * L], green = (x, y, z) => mix('#3d7a38', '#86bb5e', tone + z * 5);
    stem.getPointAt(t, v); turn.makeRotationY(i * 2.39996 + seed).setPosition(v);
    const frond = [dye(bent([at(0), at(0.35), at(0.7), at(1)], 0.0034, 5, 4), '#7da352'), dye(leaf(0.08 * s, 0.125 * s, 0.025 * s), green, at(1), [0.4, 0, 0])];
    for (const [k, size, spread] of [[0.4, 0.78, 1.15], [0.74, 1, 0.95]]) for (const e of [-1, 1]) frond.push(dye(leaf(0.062 * s * size, 0.1 * s * size, 0.022 * s, 3), green, at(k), [0.28, e * spread, 0]));
    for (const g of frond) parts.push(g.applyMatrix4(turn));
  }
  for (const [k, t, ripe] of [[0, 0.24, '#cf3a2b'], [1, 0.47, '#d8502c'], [2, 0.7, '#a9b652']]) {
    stem.getPointAt(t, v); const a = (q(k + 60) - 0.5) * 1.5 + H, dx = Math.sin(a), dz = Math.cos(a), p = (out, down, side) => [v.x + dx * out - dz * side, v.y - down, v.z + dz * out + dx * side], r = 0.043 - k * 0.006;
    parts.push(dye(bent([p(0, 0, 0), p(0.05, -0.014, 0), p(0.09, 0.02, 0), p(0.098, 0.1, 0)], 0.0036, 8, 5), '#7da352'), ...fruit(r, ripe, p(0.075, 0.03, 0.036)), ...fruit(r * 0.95, k ? mix(ripe, '#dd9a3c', 0.35) : ripe, p(0.1, 0.068, -0.034)), ...fruit(r * 0.9, k === 1 ? '#dd8a3a' : ripe, p(0.102, 0.128, 0.012)));
  }
  return mergeGeometries(parts);
}
// A strawberry plant: threes of leaves, white flowers, and berries that hang over the side
export function strawberry(seed) {
  const q = (k) => hash(seed * 17.9 + k * 2.3), parts = [], turn = new THREE.Matrix4();
  for (let i = 0; i < 10; i++) { // the leaves
    const out = 0.07 + 0.075 * q(i), up = 0.075 + 0.085 * q(i + 20), tone = 0.25 * q(i + 9), green = (x, y, z) => mix('#3f7f38', '#79b152', tone + z * 7); turn.makeRotationY(i * 2.39996 + seed);
    const g = [dye(bent([[0, 0, 0], [0, up * 0.75, out * 0.4], [0, up, out]], 0.003, 5, 4), '#8fae62'), ...[-1.35, 0, 1.35].map((a) => dye(leaf(0.075, a ? 0.066 : 0.076, 0.014, 3), green, [0, up, out], [0.18, a, 0]))];
    for (const o of g) parts.push(o.applyMatrix4(turn));
  }
  for (let i = 0; i < 6; i++) { // berries and flowers on stems of their own
    turn.makeRotationY(i * 1.05 + seed * 2); const berry = i % 3 < 2, out = berry ? 0.17 : 0.11, up = berry ? 0.055 : 0.2, g = [dye(bent([[0, 0, 0], [0, 0.12, out * 0.45], [0, up, out]], 0.0028, 7, 4), '#8fae62')];
    if (berry) g.push(dye(turned([[0, -0.056], [0.011, -0.05], [0.023, -0.03], [0.028, -0.012], [0.022, 0], [0, 0.003]], 10), (x, y, z) => (hash(Math.round(x * 900) + Math.round(y * 700) * 3 + Math.round(z * 900) * 7) < 0.16 ? new THREE.Color('#e9c25a') : mix('#c62f2b', '#d9503a', y * 12 + 0.6)), [0, up, out]), ...[0, 1, 2, 3, 4].map((k) => dye(leaf(0.013, 0.026, 0.006, 2), '#5d8f3e', [0, up + 0.002, out], [0.1, k * 1.2566, 0])));
    else g.push(...[0, 1, 2, 3, 4].map((k) => dye(leaf(0.026, 0.026, -0.006, 2), '#f2f1ea', [0, up, out], [-0.15, k * 1.2566, 0])), dye(new THREE.SphereGeometry(0.008, 8, 6), '#e6b93c', [0, up + 0.003, out]));
    for (const o of g) parts.push(o.applyMatrix4(turn));
  }
  return mergeGeometries(parts);
}
// A pot-sized bush of basil
export function basil(seed) {
  const parts = [], turn = new THREE.Matrix4(), q = (k) => hash(seed * 7.7 + k * 3.1);
  for (let i = 0; i < 7; i++) {
    const h = 0.15 + 0.09 * q(i), lean = i ? 0.3 + 0.12 * q(i + 9) : 0, a = i * 1.047 + seed; turn.makeRotationY(a).multiply(new THREE.Matrix4().makeRotationX(lean)); const g = [dye(stalk(0.0035, h), '#8fb668')];
    for (let j = 0; j < 4; j++) for (const e of [0, Math.PI]) { const s = 1 - 0.13 * j; g.push(dye(leaf(0.042 * s, 0.066 * s, 0.016, 3), (x, y, z) => mix('#3f8f3a', '#8cc85c', j * 0.16 + z * 4), [0, h * (0.35 + 0.21 * j), 0], [0.12 - j * 0.16, e + j * H + 0.3, 0])); }
    for (const o of g) parts.push(o.applyMatrix4(turn));
  }
  return mergeGeometries(parts);
}

// ----- On tables and counters -----
// A drinking cup for weightless people: a lid, and a straw with a bend in it
export const sippy = (color) => mergeGeometries([dye(turned([[0, 0], [0.038, 0], [0.043, 0.005], [0.047, 0.04], [0.0505, 0.08], [0.0525, 0.104]], 26), color), dye(turned([[0.0482, 0.04], [0.0512, 0.074]], 26), WHITE), dye(turned([[0.0525, 0.098], [0.057, 0.101], [0.057, 0.112], [0.053, 0.118], [0.02, 0.121], [0, 0.121]], 26), WHITE), dye(bent([[0.018, 0.112, 0], [0.018, 0.15, 0], [0.024, 0.176, 0], [0.052, 0.192, 0]], 0.0048, 12, 8), DARK)]);
// A jar with a screw lid
export const jar = (color) => mergeGeometries([dye(turned([[0, 0], [0.078, 0], [0.086, 0.008], [0.088, 0.02], [0.088, 0.142], [0.082, 0.156], [0.07, 0.162]], 32), color), dye(turned([[0.07, 0.156], [0.0755, 0.158], [0.0768, 0.188], [0.072, 0.196], [0, 0.198]], 32), WHITE), ...label(0.088, 0.085, 0.076)]);
// A squeezy bottle with a bent spout
export const washBottle = (color) => mergeGeometries([dye(turned([[0, 0], [0.058, 0], [0.064, 0.006], [0.065, 0.02], [0.065, 0.13], [0.058, 0.152], [0.032, 0.172], [0.027, 0.178]], 28), color), dye(turned([[0.028, 0.17], [0.032, 0.172], [0.032, 0.2], [0.026, 0.207], [0, 0.208]], 20), WHITE), dye(bent([[0, 0.2, 0], [0, 0.246, 0], [0.014, 0.27, 0], [0.05, 0.262, 0], [0.1, 0.234, 0]], 0.0052, 16, 8), WHITE), ...label(0.065, 0.075, 0.07)]);
// Five test tubes in their rack
export const tubeRack = (colors) => mergeGeometries([dye(box(0.3, 0.012, 0.08), WHITE, [0, 0.006, 0]), dye(box(0.3, 0.01, 0.08), WHITE, [0, 0.088, 0]), ...[-1, 1].map((s) => dye(box(0.012, 0.1, 0.0802), GRAY, [s * 0.1442, 0.05, 0])), ...colors.flatMap((c, i) => [dye(turned([[0, 0.013], [0.008, 0.016], [0.0125, 0.026], [0.0125, 0.105], [0.0125, 0.105], [0.0125, 0.146], [0.0155, 0.148], [0.0155, 0.154], [0.012, 0.155]], 14), (x, y, z, k) => new THREE.Color(k % 9 < 4 ? c : '#cfe0e6'), [(i - (colors.length - 1) / 2) * 0.052, 0, 0]), dye(tin(0.0115, 0.022, 12, 0.014), '#b98d5a', [(i - (colors.length - 1) / 2) * 0.052, 0.163, 0])])]);
// A microscope, its eyepiece leaning toward +z
export const microscope = () => mergeGeometries([
  dye(tin(0.1, 0.034, 30, 0.094), DARK, [0, 0.017, 0], [0, 0, 0], [1, 1, 1.35]), dye(bent([[0, 0.03, -0.09], [0, 0.13, -0.118], [0, 0.23, -0.1], [0, 0.29, -0.045], [0, 0.3, 0]], 0.021, 16, 12), WHITE), dye(tin(0.027, 0.17, 20), DARK, [0, 0.09, -0.108], [0, 0, H]), dye(tin(0.016, 0.21, 16), GRAY, [0, 0.09, -0.108], [0, 0, H]),
  dye(tin(0.024, 0.024, 18, 0.02), GRAY, [0, 0.046, 0]), dye(tin(0.015, 0.004, 14), '#f6e9b8', [0, 0.06, 0]), dye(box(0.15, 0.012, 0.15), DARK, [0, 0.15, 0.005]), dye(box(0.05, 0.02, 0.05), DARK, [0, 0.142, -0.09]), dye(box(0.076, 0.003, 0.026), '#cfe3ea', [0, 0.1575, 0.005]), dye(tin(0.007, 0.0015, 12), '#d5588a', [0, 0.1596, 0.005]),
  dye(new THREE.SphereGeometry(0.036, 20, 14), WHITE, [0, 0.302, 0]), dye(tin(0.028, 0.026, 22), GRAY, [0, 0.262, 0.002]), ...[[0, 0], [0.62, 1.7], [0.62, -1.7]].map(([tilt, turn]) => dye(tin(0.009, 0.062, 14, 0.011).translate(0, -0.03, 0), tilt ? GRAY : '#c79a43', [Math.sin(turn) * -0.011, 0.252, Math.cos(turn) * -0.011], [tilt, turn, 0])),
  dye(rod([0, 0.3, 0], [0, 0.41, 0.09], 0.02, 0.019, 20), WHITE), dye(rod([0, 0.4, 0.082], [0, 0.434, 0.11], 0.024, 0.022, 20), DARK), dye(rod([0, 0.4335, 0.1096], [0, 0.4342, 0.1102], 0.014, 0.014, 16), '#7d9bb0')]);

// ----- On the walls, and loose in the air (these have their middle at the origin) -----
// A long sock hanging from its cuff at y = 0, its toes toward +x
export const sock = (color, trim) => mergeGeometries([dye(pulled([[0, 0], [0, -0.1], [0, -0.26], [0.012, -0.35], [0.06, -0.402], [0.13, -0.41], [0.2, -0.405]], (t) => { const toe = t > 0.86 ? Math.sqrt(Math.max(0, 1 - ((t - 0.86) / 0.14) ** 2)) : 1, heel = Math.exp(-(((t - 0.62) / 0.09) ** 2)); return [(0.058 - 0.008 * Math.sin(t * 3) + 0.014 * heel + (t < 0.1 ? 0.004 : 0)) * toe, 0.021 * toe]; }, 56, 18), (x, y, z, i) => { const t = Math.floor(i / 19) / 56, heel = Math.hypot(x + 0.035, y + 0.405) < 0.062; return new THREE.Color(t < 0.1 || t > 0.87 || heel || (t > 0.2 && t < 0.25) || (t > 0.31 && t < 0.36) ? trim : color); }), dye(box(0.012, 0.055, 0.02), '#c9a56c', [0.012, 0.012, 0.018]), dye(box(0.012, 0.055, 0.02), '#c9a56c', [0.012, 0.012, -0.018])]);
export const pen = (color) => mergeGeometries([dye(turned([[0, -0.094], [0.0022, -0.092], [0.003, -0.086], [0.0105, -0.062], [0.0105, -0.062], [0.012, -0.04], [0.012, 0.072], [0.009, 0.078], [0.005, 0.079], [0.005, 0.092], [0, 0.094]], 16), (x, y, z, i) => new THREE.Color(i % 11 < 4 || i % 11 > 7 ? GRAY : color)), dye(box(0.005, 0.058, 0.003), '#e8751f', [0, 0.044, 0.0155]), dye(box(0.005, 0.005, 0.008), '#e8751f', [0, 0.071, 0.013])]);
export const notebook = (color) => mergeGeometries([...[-1, 1].map((s) => dye(box(0.2, 0.27, 0.004), color, [0, 0, s * 0.0135])), dye(box(0.004, 0.27, 0.031), color, [-0.1, 0, 0]), dye(box(0.19, 0.258, 0.0225), PAPER, [-0.002, 0, 0]), dye(box(0.007, 0.272, 0.0335), DARK, [0.078, 0, 0]), dye(box(0.11, 0.06, 0.001), PAPER, [-0.02, 0.06, 0.0162]), dye(box(0.08, 0.007, 0.001), DARK, [-0.02, 0.068, 0.0172]), dye(box(0.055, 0.005, 0.001), GRAY, [-0.0325, 0.052, 0.0172])]);
export const harmonica = (color) => mergeGeometries([dye(box(0.168, 0.012, 0.042), color), ...[-1, 1].flatMap((s) => [dye(soft(0.152, 0.02, 0.044, 0.008), '#c3cacd', [0, s * 0.0125, -0.002]), dye(box(0.1, 0.003, 0.016), color, [0, s * 0.0225, -0.002])]), ...Array.from({ length: 10 }, (_, k) => dye(box(0.0095, 0.008, 0.002), DARK, [(k - 4.5) * 0.0145, 0, 0.0212]))]);
// A dish on its back, open toward +y
export const dish = () => mergeGeometries([dye(turned([[0, 0], [0.15, 0.012], [0.3, 0.052], [0.42, 0.11], [0.426, 0.118], [0.419, 0.123], [0.3, 0.066], [0.15, 0.026], [0, 0.014]], 44), (x, y, z, i) => new THREE.Color(i % 9 < 4 ? GRAY : WHITE)), ...[0, 1, 2].map((k) => dye(rod([Math.sin(k * 2.0944) * 0.37, 0.095, Math.cos(k * 2.0944) * 0.37], [Math.sin(k * 2.0944) * 0.02, 0.36, Math.cos(k * 2.0944) * 0.02], 0.006, 0.006, 8), GRAY)), dye(tin(0.034, 0.055, 20, 0.026), '#e8751f', [0, 0.36, 0]), dye(tin(0.07, 0.03, 24, 0.09), DARK, [0, -0.012, 0])]);

// ----- To sit on -----
// A bicycle bolted to a plate: back wheel's axle over the origin, handlebars toward +x
export function bike(color) {
  const parts = [], Y = 0.365, F = 1.1, put = (geo, c, pos, rot, scale) => parts.push(dye(geo, c, pos, rot, scale));
  for (const x of [0, F]) {
    put(new THREE.TorusGeometry(0.33, 0.026, 12, 48), DARK, [x, Y, 0]); put(new THREE.TorusGeometry(0.303, 0.012, 8, 48), GRAY, [x, Y, 0]); put(tin(0.034, 0.075, 20), DARK, [x, Y, 0], [H, 0, 0]); put(tin(0.012, 0.19, 12), GRAY, [x, Y, 0], [H, 0, 0]);
    for (const z of [-1, 1]) for (const s of [-1, 1]) put(rod([x + s * 0.17, 0, z * 0.13], [x, Y, z * 0.085], 0.012), GRAY); // what holds it
  }
  put(turned([[0.0, -0.016], [0.2, -0.011], [0.2, -0.011], [0.235, -0.0095], [0.235, -0.0095], [0.303, -0.007], [0.303, 0.007], [0.235, 0.0095], [0.235, 0.0095], [0.2, 0.011], [0.2, 0.011], [0, 0.016]], 48), (x, y, z, i) => new THREE.Color([2, 3, 8, 9].includes(i % 12) ? color : WHITE), [0, Y, 0], [H, 0, 0]);
  for (let k = 0; k < 5; k++) put(box(0.28, 0.042, 0.014).translate(0.16, 0, 0).applyMatrix4(new THREE.Matrix4().makeRotationZ(k * 1.2566 + 0.3)), WHITE, [F, Y, 0]);
  // the frame
  put(rod([0.42, 0.3, 0], [0.3, 0.87, 0], 0.02, 0.02, 14), color); put(rod([0.316, 0.8, 0], [0.915, 0.86, 0], 0.018, 0.018, 14), color); put(rod([0.42, 0.3, 0], [0.937, 0.775, 0], 0.023, 0.023, 14), color); put(rod([0.952, 0.725, 0], [0.902, 0.905, 0], 0.025, 0.025, 16), color); put(tin(0.034, 0.08, 18), color, [0.42, 0.3, 0], [H, 0, 0]);
  for (const z of [-1, 1]) { put(bent([[0.952, 0.74, z * 0.012], [0.966, 0.69, z * 0.046], [1.03, 0.54, z * 0.05], [F, Y, z * 0.05]], 0.0125, 12, 9), color); put(rod([0.32, 0.785, z * 0.014], [0, Y, z * 0.05], 0.0095), color); put(rod([0.42, 0.3, z * 0.022], [0, Y, z * 0.05], 0.0115), color); }
  // saddle and handlebars
  put(rod([0.3, 0.86, 0], [0.283, 0.945, 0], 0.013), GRAY);
  { const g = new THREE.SphereGeometry(1, 24, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x * 0.14, y * (y > 0 ? 0.022 : 0.034), p.getZ(i) * (x > -0.2 ? 0.078 - 0.05 * Math.min(1, (x + 0.2) / 0.8) : 0.078)); } g.computeVertexNormals(); put(g, DARK, [0.295, 0.965, 0]); }
  put(rod([0.903, 0.9, 0], [0.892, 0.955, 0], 0.016), GRAY); put(rod([0.886, 0.95, 0], [0.99, 0.965, 0], 0.014), GRAY);
  put(bent([[0.985, 0.845, -0.2], [1.05, 0.852, -0.2], [1.082, 0.9, -0.2], [1.058, 0.952, -0.198], [1.0, 0.966, -0.17], [0.99, 0.967, -0.09], [0.99, 0.967, 0.09], [1.0, 0.966, 0.17], [1.058, 0.952, 0.198], [1.082, 0.9, 0.2], [1.05, 0.852, 0.2], [0.985, 0.845, 0.2]], 0.0145, 72, 9), DARK);
  put(soft(0.02, 0.07, 0.11, 0.008), DARK, [0.975, 1.01, 0], [0, 0, 0.5]); put(box(0.002, 0.052, 0.09), '#9fd3dc', [0.9657, 1.0151, 0], [0, 0, 0.5]);
  // chainring, chain, cranks and pedals
  put(tin(0.086, 0.007, 36), GRAY, [0.42, 0.3, 0.056], [H, 0, 0]); put(new THREE.TorusGeometry(0.088, 0.0045, 6, 36), DARK, [0.42, 0.3, 0.056]); put(rod([0.425, 0.389, 0.056], [0.002, 0.407, 0.056], 0.0045, 0.0045, 6), DARK); put(rod([0.405, 0.213, 0.056], [-0.004, 0.324, 0.056], 0.0045, 0.0045, 6), DARK); put(tin(0.042, 0.008, 24), DARK, [0, Y, 0.056], [H, 0, 0]);
  for (const s of [-1, 1]) { put(rod([0.42, 0.3, s * 0.074], [0.42 + s * 0.125, 0.3 - s * 0.11, s * 0.08], 0.011, 0.009), GRAY); put(soft(0.09, 0.02, 0.07, 0.006), DARK, [0.42 + s * 0.125, 0.3 - s * 0.11, s * 0.122]); }
  return mergeGeometries(parts);
}
// The good chair: a seat for the commander, facing +z
export const goodChair = (color) => mergeGeometries([dye(soft(0.62, 0.13, 0.62, 0.05), color, [0, 0.485, 0]), dye(soft(0.6, 0.62, 0.12, 0.05), color, [0, 0.86, -0.29], [-0.08, 0, 0]), dye(soft(0.36, 0.16, 0.1, 0.045), color, [0, 1.25, -0.325], [-0.08, 0, 0]), dye(soft(0.5, 0.4, 0.05, 0.02), DARK, [0, 0.86, -0.345], [-0.08, 0, 0]), ...[-1, 1].flatMap((s) => [dye(soft(0.075, 0.04, 0.36, 0.016), DARK, [s * 0.335, 0.72, -0.05]), dye(bent([[s * 0.335, 0.71, 0.03], [s * 0.345, 0.58, 0.04], [s * 0.3, 0.45, 0.02], [s * 0.16, 0.425, 0]], 0.014, 14, 8), GRAY)]), dye(tin(0.05, 0.4, 22), GRAY, [0, 0.22, 0]), dye(turned([[0, 0], [0.3, 0], [0.31, 0.012], [0.3, 0.028], [0.09, 0.06], [0.055, 0.09]], 36), GRAY)]);
