// The mayor's snowplow, all wool: a truck with a round-shouldered hood, a lit cab, a box full of salt and a curved blade that
// pushes a heap of snow along. It drives toward +z and stands on y 0. Gives back the group and the orange lamp on its roof.
import * as THREE from 'three';
import { bow, hose, turned } from '../shapes.js';

const H = Math.PI / 2;

export function snowplow({ add, mesh, boxGeo, ball, pic, WOOLS, M, INK, STEEL, X }) {
  const g = add(new THREE.Group()), LIT = M('#ffe3a0', { emissive: '#ffd070', emissiveIntensity: 0.5 }), v = (p) => new THREE.Vector3(...p);
  const box = (a, b, mat, rot) => mesh(boxGeo(b[0] - a[0], b[1] - a[1], b[2] - a[2], mat.map ? 0.9 : 0), mat, a.map((q, i) => (q + b[i]) / 2), g, rot), both = (fn) => { for (const s of [-1, 1]) fn(s); };
  const side = (s, x0, x1) => (s > 0 ? [x0, x1] : [-x1, -x0]), panel = (s, x0, x1, y0, y1, z0, z1, mat) => { const [a, b] = side(s, x0, x1); return box([a, y0, z0], [b, y1, z1], mat); };
  box([-0.45, 0.6, -2.5], [0.45, 0.88, 2.2], INK); box([-0.9, 0.5, 2.12], [0.9, 0.74, 2.3], INK); box([-0.5, 0.88, -2.45], [0.5, 1.27, -0.8], INK); // underneath

  // the hood: round shoulders, a stripe, a grille with a wreath on it
  { const s = new THREE.Shape(); s.moveTo(-0.72, 0.86); s.lineTo(-0.72, 1.5); s.quadraticCurveTo(-0.72, 1.78, -0.44, 1.78); s.lineTo(0.44, 1.78); s.quadraticCurveTo(0.72, 1.78, 0.72, 1.5); s.lineTo(0.72, 0.86); mesh(new THREE.ExtrudeGeometry(s, { depth: 1.44, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelOffset: -0.05, bevelSegments: 3, curveSegments: 10 }), WOOLS.mustard, [0, 0, 0.66], g); }
  box([-0.12, 1.77, 0.8], [0.12, 1.796, 2.08], WOOLS.cream); box([-0.46, 0.96, 2.13], [0.46, 1.52, 2.165], INK); for (let i = 0; i < 5; i++) box([-0.42, 1.0 + i * 0.105, 2.16], [0.42, 1.045 + i * 0.105, 2.185], WOOLS.cream);
  mesh(new THREE.TorusGeometry(0.19, 0.065, 10, 26), WOOLS.green, [0, 1.25, 2.23], g); for (let i = 0; i < 5; i++) ball(0.03, WOOLS.red, [Math.cos(i * 1.257 + 0.3) * 0.19, 1.25 + Math.sin(i * 1.257 + 0.3) * 0.19, 2.29], g);
  both((s) => { mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.1, 22), WOOLS.cream, [s * 0.56, 1.62, 2.11], g, [H, 0, 0]); ball(0.115, M('#fff6d0', { emissive: '#ffe9a0', emissiveIntensity: 1.4 }), [s * 0.56, 1.62, 2.16], g, [1, 1, 0.5]); });

  // the cab
  box([-0.95, 0.88, -0.66], [0.95, 2.56, 0.7], WOOLS.red); box([-1.02, 2.56, -0.74], [1.02, 2.68, 0.84], WOOLS.cream); ball(1, WOOLS.snow, [0, 2.67, 0.05], g, [0.94, 0.14, 0.7]);
  box([-0.82, 1.84, 0.7], [0.82, 2.46, 0.725], WOOLS.cream); box([-0.74, 1.91, 0.725], [0.74, 2.39, 0.735], LIT); box([-0.03, 1.9, 0.73], [0.03, 2.4, 0.745], WOOLS.cream);
  both((s) => { panel(s, 0.95, 0.972, 1.7, 2.42, -0.42, 0.5, WOOLS.cream); panel(s, 0.972, 0.982, 1.78, 2.34, -0.34, 0.42, LIT); panel(s, 0.95, 0.968, 0.98, 1.62, -0.42, 0.5, WOOLS.plum); panel(s, 0.968, 1.0, 1.4, 1.45, -0.34, -0.16, STEEL); panel(s, 0.8, 1.16, 0.5, 0.58, -0.5, 0.52, INK); });

  // the box at the back, and the salt
  box([-1.1, 1.27, -2.6], [1.1, 2.05, -0.76], WOOLS.teal); box([-1.16, 2.05, -2.66], [1.16, 2.16, -0.72], WOOLS.cream); ball(1, WOOLS.snow, [0, 2.12, -1.69], g, [1.0, 0.44, 0.86]);
  both((s) => { for (const z of [-2.54, -0.86]) panel(s, 1.1, 1.16, 1.27, 2.05, z - 0.05, z + 0.05, WOOLS.cream); const t = pic(1.46, 0.5, (c, w, h) => X.drawTag(c, w, h, { text: 'LOWER PURL', sub: 'MAYOR DUNN AT THE WHEEL', color: X.RED }), [s * 1.115, 1.66, -1.7], [0, s * H, 0], 640, g); t.raycast = () => {}; });
  mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 14), STEEL, [0.82, 2.3, -0.7], g); mesh(new THREE.CylinderGeometry(0.075, 0.05, 0.12, 14), STEEL, [0.82, 3.08, -0.7], g);

  // wheels, and fenders over the two in front
  for (const z of [1.34, -1.62]) both((s) => {
    mesh(turned([[0.3, -0.2], [0.52, -0.2], [0.585, -0.15], [0.6, -0.06], [0.6, 0.06], [0.585, 0.15], [0.52, 0.2], [0.3, 0.2]], 36), INK, [s * 0.98, 0.58, z], g, [0, 0, -s * H]); mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.36, 28), WOOLS.cream, [s * 0.98, 0.58, z], g, [0, 0, H]); mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.42, 20), WOOLS.mustard, [s * 0.98, 0.58, z], g, [0, 0, H]);
    if (z > 0) mesh(bow(0.74, 0.07, 10, 26, Math.PI), WOOLS.red, [s * 0.98, 0.6, z], g, [0, H, 0]).scale.set(1, 1, 3);
  });

  // the blade, its edges, the two arms that hold it, and the snow in front of it
  const blade = new THREE.Group(); blade.position.set(0, 0, 3.5); blade.rotation.y = 0.25; g.add(blade);
  { const s = new THREE.Shape(), a = 2.09, b = 3.92; s.moveTo(Math.cos(a) * 0.86, 0.63 + Math.sin(a) * 0.86); s.absarc(0, 0.63, 0.86, a, b, false); s.lineTo(Math.cos(b) * 0.78, 0.63 + Math.sin(b) * 0.78); s.absarc(0, 0.63, 0.78, b, a, true); mesh(new THREE.ExtrudeGeometry(s, { depth: 3.4, bevelEnabled: false, curveSegments: 18 }).translate(0, 0, -1.7).rotateY(-H), WOOLS.teal, [0, 0, 0], blade); }
  mesh(hose(new THREE.LineCurve3(v([-1.7, 1.345, -0.405]), v([1.7, 1.345, -0.405])), 1, 0.06, 12), WOOLS.cream, [0, 0, 0], blade); mesh(boxGeo(3.44, 0.15, 0.07, 0.9), WOOLS.mustard, [0, 0.09, -0.58], blade, [-0.75, 0, 0]);
  both((s) => { mesh(hose(new THREE.LineCurve3(v([s * 0.36, 0.7, 2.2]), v([s * 0.5, 0.62, 2.6175 - s * 0.1275])), 1, 0.06, 10), INK, [0, 0, 0], g); });
  for (const [x, y, z, r] of [[-1.25, 0.14, 0.1, 0.42], [-0.6, 0.18, 0.16, 0.5], [0.1, 0.2, 0.12, 0.55], [0.75, 0.16, 0.18, 0.48], [1.32, 0.1, 0.08, 0.38], [-0.2, 0.1, 0.52, 0.3], [0.5, 0.08, 0.58, 0.26]]) ball(r, WOOLS.snow, [x, y, z - 0.12], blade, [1.15, 0.8, 0.95]);

  // the lamp on the roof
  mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.1, 22), INK, [0, 2.83, 0.05], g); const beacon = ball(0.15, new THREE.MeshStandardMaterial({ color: '#ff9a2e', emissive: '#ff8a1c', emissiveIntensity: 1, roughness: 0.4 }), [0, 2.9, 0.05], g, [1, 1.2, 1]);
  return { g, beacon };
}
