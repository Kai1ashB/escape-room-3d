// A raincoat hung up by the shoulders, as parts for the build kit's painted(): w wide, falling h from its collar at 0, deep times as thick as it's
// wide, with folds toward the hem that are different for every seed. Its front faces +z. bands: stripes round the body, [from, to, color] as parts of its height.
import * as THREE from 'three';

const H = Math.PI / 2;

export function raincoat(w, h, deep, col, trim, seed, bands = []) {
  const P = [], line = new THREE.SplineCurve([[0.46, -1], [0.462, -0.94], [0.4, -0.45], [0.365, -0.28], [0.335, -0.16], [0.25, -0.07], [0.14, -0.02], [0.11, 0]].map(([r, y]) => new THREE.Vector2(r * w, y * h))).getPoints(26), cols = 48;
  const fold = (a, y) => 1 + 0.075 * (-y / h) ** 1.6 * Math.sin(a * 7 + seed) + 0.03 * (-y / h) * Math.sin(a * 4 + seed * 2), wide = (y) => { const k = Math.max(1, line.findIndex((q) => q.y >= y)), p = line[k - 1], q = line[k]; return p.x + (q.x - p.x) * ((y - p.y) / (q.y - p.y || 1)); };
  const on = (a, y, out = 0) => { const r = wide(y) * fold(a, y) + out; return new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r * deep + out * (1 - deep) * Math.cos(a)); };
  const body = new THREE.LatheGeometry(line, cols), at = body.attributes.position; for (let i = 0; i < at.count; i++) { const k = fold(Math.atan2(at.getX(i), at.getZ(i)), at.getY(i)); at.setXYZ(i, at.getX(i) * k, at.getY(i), at.getZ(i) * k * deep); }
  body.computeVertexNormals(); { const n = body.attributes.normal, last = cols * line.length; for (let j = 0; j < line.length; j++) { const v = new THREE.Vector3().fromBufferAttribute(n, j).add(new THREE.Vector3().fromBufferAttribute(n, last + j)).normalize(); for (const i of [j, last + j]) n.setXYZ(i, v.x, v.y, v.z); } }
  P.push([body, col], [new THREE.CircleGeometry(0.425 * w, 40), trim, [0, -h + 0.02, 0], [H, 0, 0], [1, deep, 1]], [new THREE.TorusGeometry(0.115 * w, 0.02, 10, 28), trim, [0, -0.004, 0], [H, 0, 0], [1, deep * 1.3, 1]]);
  const limb = (a, b, ra, rb, c) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(rb, ra, d.length(), 18); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); P.push([g, c, a.clone().add(b).multiplyScalar(0.5).toArray()]); }, r = 0.05 + w * 0.02;
  for (const k of [-1, 1]) { const top = new THREE.Vector3(k * (0.33 * w - r * 0.6), -0.12 * h, 0), hand = new THREE.Vector3(k * 0.56 * w, -0.6 * h, 0.02), end = hand.clone().add(hand.clone().sub(top).normalize().multiplyScalar(0.05)); P.push([new THREE.SphereGeometry(r, 18, 12), col, top.toArray()]); limb(top, hand, r, r * 1.02, col); limb(hand, end, r * 1.12, r * 1.12, trim); }
  for (const [y0, y1, c] of bands) { const n = 64, pos = [], idx = []; for (let i = 0; i <= n; i++) for (let j = 0; j < 3; j++) pos.push(...on((i / n) * Math.PI * 2, -(y1 + (y0 - y1) * j / 2) * h, 0.005).toArray()); for (let i = 0; i < n; i++) for (const j of [0, 1]) { const q = i * 3 + j; idx.push(q, q + 3, q + 1, q + 3, q + 4, q + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); P.push([g, c]); }
  // down the front: the flap with its buttons, and a pocket on either side
  const n = 14, y0 = -0.985 * h, y1 = -0.075 * h; for (let i = 0; i < n; i++) { const a = on(0, y0 + (y1 - y0) * i / n, 0.003), b = on(0, y0 + (y1 - y0) * (i + 1) / n, 0.003), d = b.clone().sub(a); P.push([new THREE.BoxGeometry(0.05, d.length() + 0.006, 0.008), trim, a.add(b).multiplyScalar(0.5).toArray(), [Math.atan2(d.z, d.y), 0, 0]]); }
  for (let i = 0; i < 4; i++) P.push([new THREE.SphereGeometry(0.015, 12, 8), '#4a3420', on(0, (-0.17 - i * 0.2) * h, 0.009).toArray(), [0, 0, 0], [1, 1, 0.6]]);
  for (const k of [-1, 1]) for (const [y, a, b, c] of [[-0.7, 0.13, 0.13, col], [-0.625, 0.145, 0.035, trim]]) { const q = on(k * 0.62, y * h, c === trim ? 0.013 : 0.007); P.push([new THREE.BoxGeometry(a, b, 0.012), c, q.toArray(), [-0.06, Math.atan2(q.x, q.z / deep ** 2), 0]]); }
  return P;
}

// A pair of rubber boots standing on the floor (toes to +z), as parts for painted(): col the rubber, trim the band at the top, sole the sole and
// the dark you see when you look into them.
export function rubberBoots(col, trim, sole, tall = 0.36) {
  return [-1, 1].flatMap((s) => [[new THREE.CylinderGeometry(0.066, 0.06, tall - 0.1, 24), col, [s * 0.09, 0.095 + (tall - 0.1) / 2, -0.05]], [new THREE.CapsuleGeometry(0.06, 0.12, 6, 22), col, [s * 0.09, 0.075, 0.012], [H, 0, 0], [1.05, 1, 1]], [new THREE.CapsuleGeometry(0.064, 0.13, 4, 22), sole, [s * 0.09, 0.014, 0.012], [H, 0, 0], [1.05, 1, 0.2]],
    [new THREE.CylinderGeometry(0.071, 0.071, 0.035, 26), trim, [s * 0.09, tall - 0.018, -0.05]], [new THREE.CylinderGeometry(0.056, 0.056, 0.004, 22), sole, [s * 0.09, tall + 0.001, -0.05]]]);
}
