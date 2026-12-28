// The people of The Sealed Move: Pim on the ladder, the two rivals at the end, and an audience in two camps.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { pill, shell, tinyHands } from '../pill-people.js';
import { bow } from '../shapes.js';

const V = (pts, seg = 28) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
// Looks toward +z. who: { skin, coat, shirt, legs, hair, style, glasses, cap, tie, size }
export function figure(K, who, parent) {
  const g = K.group([0, 0, 0], parent), parts = [], put = (...a) => parts.push(a), { skin } = who, dress = who.style === 'updo', H = Math.PI / 2;
  put(pill(0.223, 1.65), skin, [0, 0.828, 0]);
  if (dress) { put(shell(0.243, 0, 1.13), who.coat); for (const y of [0.3, 0.79]) put(new THREE.TorusGeometry(0.243, 0.014, 8, 36), who.tie, [0, y, 0], [H, 0, 0]); put(new THREE.TorusGeometry(0.231, 0.02, 8, 36), who.shirt, [0, 1.13, 0], [H, 0, 0]); for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.2; put(new THREE.SphereGeometry(0.018, 8, 6), '#fbf4e4', [Math.sin(a) * 0.25, 1.06 - Math.cos(a * 1.9) * 0.05, Math.cos(a) * 0.25]); } }
  else {
    put(shell(0.241, 0, 0.5), who.legs); put(shell(0.245, 0, 0.1), who.shoes ?? '#26201f'); put(shell(0.247, 0.44, 1.12), who.coat); put(new THREE.TorusGeometry(0.234, 0.02, 8, 36), who.coat, [0, 1.12, 0], [H, 0, 0]); put(new THREE.CylinderGeometry(0.2495, 0.2495, 0.4, 10, 1, true, -0.25, 0.5), who.shirt, [0, 0.94, 0]);
    if (who.tie) { put(new THREE.BoxGeometry(0.044, 0.33, 0.012), who.tie, [0, 0.95, 0.251]); put(new THREE.SphereGeometry(0.03, 8, 6), who.tie, [0, 1.115, 0.247]); }
    for (const y of [0.56, 0.67]) put(new THREE.SphereGeometry(0.016, 8, 6), '#e3c27a', [0.045, y, 0.245]);
  }
  // the face and the hair, as wide as the rest of them
  const F = 1.32, face = (geo, color, [x, y, z], ...more) => put(geo.scale(F, F, F), color, [x * F, 1.42 + (y - 1.46) * F, z * F], ...more);
  for (const s of [-1, 1]) { face(new THREE.SphereGeometry(0.02, 10, 8), '#1c1614', [s * 0.06, 1.485, 0.156], [0, 0, 0], [0.9, 1.25, 0.6]); face(new THREE.SphereGeometry(0.034, 8, 6), skin, [s * 0.17, 1.45, 0], [0, 0, 0], [0.5, 1, 0.8]); face(new THREE.BoxGeometry(0.05, 0.011, 0.012), who.hair, [s * 0.06, 1.535, 0.151], [0, 0, s * -0.12]); }
  face(new THREE.SphereGeometry(0.022, 10, 8), new THREE.Color(skin).lerp(new THREE.Color('#d2553f'), 0.25), [0, 1.445, 0.17]); face(bow(0.042, 0.007, 6, 14, Math.PI * 0.75), '#8a3b34', [0, 1.412, 0.1665], [0, 0, Math.PI * 1.125]);
  face(new THREE.SphereGeometry(0.18, 24, 12, 0, Math.PI * 2, 0, 1.3), who.hair, [0, 1.482, -0.022], [-0.32, 0, 0]);
  if (who.style === 'updo') { face(new THREE.SphereGeometry(0.08, 16, 12), who.hair, [0, 1.655, -0.07]); face(new THREE.TorusGeometry(0.054, 0.02, 8, 18), who.hair, [0, 1.68, -0.07], [H - 0.4, 0, 0]); }
  if (who.style === 'mop') for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; face(new THREE.SphereGeometry(0.06, 10, 8), who.hair, [Math.sin(a) * 0.12, 1.59 + (i % 3) * 0.012, Math.cos(a) * 0.12 - 0.02]); }
  if (who.style === 'side') { face(new THREE.SphereGeometry(0.09, 12, 10), who.hair, [0.06, 1.595, 0.05], [0, 0, -0.4], [1.3, 0.5, 1]); for (const s of [-1, 1]) face(new THREE.CapsuleGeometry(0.013, 0.046, 4, 8), who.hair, [s * 0.034, 1.426, 0.168], [0, 0, H - s * 0.3]); }
  if (who.glasses) { for (const s of [-1, 1]) face(new THREE.TorusGeometry(0.04, 0.006, 6, 18), '#26201f', [s * 0.06, 1.485, 0.17]); face(new THREE.BoxGeometry(0.04, 0.006, 0.006), '#26201f', [0, 1.49, 0.176]); }
  if (who.cap) { face(new THREE.CylinderGeometry(0.14, 0.155, 0.08, 24), who.cap, [0, 1.63, -0.02], [-0.12, 0, 0]); face(new THREE.TorusGeometry(0.15, 0.01, 6, 24), '#e3c27a', [0, 1.6, -0.015], [H - 0.12, 0, 0]); face(new THREE.SphereGeometry(0.016, 8, 6), '#e3c27a', [0, 1.676, -0.026]); }
  g.body = K.group([0, 0, 0], g); g.body.add(K.painted(parts)); g.lift = tinyHands(K, g.body, { skin, R: 0.248 }).lift; // g.lift(side, forward, out, bend)
  K.keep(g); K.deaf(g); if (who.size) g.scale.setScalar(who.size); return g;
}
export const PIM = { skin: '#c98d62', coat: '#a3202f', shirt: '#fffaf0', legs: '#26201f', hair: '#2c1d14', style: 'mop', cap: '#a3202f', size: 0.94 };
export const OTTOLINE = { skin: '#e8b996', coat: '#f1e4c8', shirt: '#fffaf0', tie: '#a3202f', hair: '#8f8a86', style: 'updo' };
export const CASIMIR = { skin: '#dba98a', coat: '#2f2a2c', shirt: '#fffaf0', tie: '#235c46', legs: '#2f2a2c', hair: '#5d534c', style: 'side', glasses: true, size: 1.04 };

// Everybody who comes in at ten: five rows, the League to the south and the Union to the north. `fill(k)` seats
// them one after another (k from 0 to 1), `cheer(t, how)` has them bob
export function audience(K, seats) {
  const n = seats.length, m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), p = new THREE.Vector3(), s = new THREE.Vector3();
  const inst = (...geos) => { const o = new THREE.InstancedMesh(geos.length > 1 ? mergeGeometries(geos) : geos[0], new THREE.MeshStandardMaterial({ roughness: 0.92 }), n); o.frustumCulled = false; o.castShadow = false; o.receiveShadow = true; K.add(o); K.keep(o); K.deaf(o); o.count = n; o.visible = false; return o; };
  const coat = inst(V([[0.12, 0.0], [0.205, 0.07], [0.225, 0.2], [0.225, 0.5], [0.205, 0.55]], 16)), head = inst(new THREE.CapsuleGeometry(0.203, 0.14, 5, 16)), hair = inst(new THREE.SphereGeometry(0.214, 16, 8, 0, Math.PI * 2, 0, 1.3)), eyes = inst(new THREE.SphereGeometry(0.024, 8, 6).scale(0.9, 1.25, 0.6).translate(-0.07, 0, 0.194), new THREE.SphereGeometry(0.024, 8, 6).scale(0.9, 1.25, 0.6).translate(0.07, 0, 0.194)), c = new THREE.Color();
  const PALE = ['#f4e9d2', '#e6c79a', '#d9a48f', '#c9b48c', '#e9d8c4'], DARK = ['#3a3032', '#4b3a2c', '#2f4a42', '#5a2a30', '#38404f'], SKIN = ['#e8b996', '#c98d62', '#8d5a3a', '#f0cdb0', '#a8714a'], HAIR = ['#2c1d14', '#6a4a2c', '#b8894a', '#8f8a86', '#d9d3c8', '#7a3a20'];
  const people = seats.map((at, i) => ({ at, when: ((i * 37) % n) / n, ph: (i * 2.4) % 6.28, tall: 0.92 + ((i * 53) % 17) / 100 }));
  people.forEach((_o, i) => eyes.setColorAt(i, c.set('#1c1614'))); people.forEach((o, i) => { coat.setColorAt(i, c.set((o.at[2] > 0 ? PALE : DARK)[(i * 7) % 5])); head.setColorAt(i, c.set(SKIN[(i * 11) % 5])); hair.setColorAt(i, c.set(HAIR[(i * 5) % 6])); });
  const place = (k, t, jump) => { people.forEach((o, i) => { const u = Math.max(0, Math.min(1, (k - o.when * 0.8) / 0.2)), e = u * u * (3 - 2 * u), [x, y, z] = o.at, hop = jump ? Math.abs(Math.sin(t * 5 + o.ph)) * 0.16 * jump : Math.sin(t * 0.7 + o.ph) * 0.006; for (const [mesh, dy, sc] of [[coat, 0, 1], [head, 0.59, 1], [hair, 0.665, 1], [eyes, 0.64, 1]]) { p.set(x, y + dy * o.tall * e + hop, z); s.setScalar(Math.max(0.0001, e * o.tall * sc)); mesh.setMatrixAt(i, m4.compose(p, q, s)); } }); for (const o of [coat, head, hair, eyes]) { o.instanceMatrix.needsUpdate = true; o.visible = k > 0; } };
  place(0, 0, 0); return { place };
}
