// The people of The Sealed Move: Pim on the ladder, the two rivals at the end, and an audience in two camps.
import * as THREE from 'three';

const V = (pts, seg = 28) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
// Looks toward +z. who: { skin, coat, shirt, legs, hair, style, glasses, cap, tie, size }
export function figure(K, who, parent) {
  const g = K.group([0, 0, 0], parent), parts = [], put = (...a) => parts.push(a), { skin } = who, dress = who.style === 'updo';
  if (dress) { put(V([[0.33, 0.04], [0.31, 0.2], [0.24, 0.55], [0.2, 0.78], [0.235, 0.95], [0.24, 1.08], [0.17, 1.2], [0.09, 1.24]]), who.coat); put(new THREE.TorusGeometry(0.205, 0.016, 8, 28), who.tie, [0, 0.79, 0], [Math.PI / 2, 0, 0]); put(new THREE.TorusGeometry(0.1, 0.017, 8, 24), who.shirt, [0, 1.225, 0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.27; put(new THREE.SphereGeometry(0.017, 8, 6), '#fbf4e4', [Math.sin(a) * 0.155, 1.19 - Math.cos(a) * 0.06, 0.085 + Math.cos(a) * 0.09]); } }
  else {
    for (const s of [-1, 1]) put(new THREE.CapsuleGeometry(0.082, 0.5, 6, 14), who.legs, [s * 0.1, 0.38, 0]);
    put(V([[0.22, 0.56], [0.235, 0.7], [0.23, 0.9], [0.245, 1.08], [0.18, 1.2], [0.09, 1.24]]), who.coat); put(new THREE.BoxGeometry(0.12, 0.42, 0.03), who.shirt, [0, 1.0, 0.222], [-0.06, 0, 0]);
    if (who.tie) { put(new THREE.BoxGeometry(0.036, 0.34, 0.02), who.tie, [0, 0.98, 0.243], [-0.06, 0, 0]); put(new THREE.SphereGeometry(0.026, 8, 6), who.tie, [0, 1.165, 0.212]); }
    for (const y of [0.72, 0.84]) put(new THREE.SphereGeometry(0.015, 8, 6), '#e3c27a', [0.045, y, 0.236]);
  }
  put(new THREE.CylinderGeometry(0.066, 0.075, 0.12, 14), skin, [0, 1.28, 0]); put(new THREE.SphereGeometry(0.17, 26, 18), skin, [0, 1.46, 0], [0, 0, 0], [0.95, 1.08, 0.97]);
  for (const s of [-1, 1]) { put(new THREE.SphereGeometry(0.1, 14, 10), who.shoes ?? '#26201f', [s * 0.105, 0.045, 0.06], [0, 0, 0], [0.8, 0.5, 1.4]); put(new THREE.SphereGeometry(0.02, 10, 8), '#1c1614', [s * 0.06, 1.485, 0.155], [0, 0, 0], [0.9, 1.25, 0.6]); put(new THREE.SphereGeometry(0.034, 8, 6), skin, [s * 0.165, 1.45, 0], [0, 0, 0], [0.5, 1, 0.8]); put(new THREE.BoxGeometry(0.05, 0.011, 0.012), who.hair, [s * 0.06, 1.535, 0.155], [0, 0, s * -0.12]); }
  put(new THREE.SphereGeometry(0.024, 10, 8), new THREE.Color(skin).lerp(new THREE.Color('#d2553f'), 0.25), [0, 1.445, 0.17]); put(new THREE.TorusGeometry(0.042, 0.007, 6, 14, Math.PI * 0.75), '#8a3b34', [0, 1.415, 0.148], [0, 0, Math.PI * 1.125]);
  put(new THREE.SphereGeometry(0.18, 24, 12, 0, Math.PI * 2, 0, 1.3), who.hair, [0, 1.49, -0.022], [-0.32, 0, 0]);
  if (who.style === 'updo') { put(new THREE.SphereGeometry(0.095, 16, 12), who.hair, [0, 1.66, -0.08]); put(new THREE.TorusGeometry(0.062, 0.022, 8, 18), who.hair, [0, 1.69, -0.08], [Math.PI / 2 - 0.4, 0, 0]); }
  if (who.style === 'mop') for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; put(new THREE.SphereGeometry(0.066, 10, 8), who.hair, [Math.sin(a) * 0.12, 1.6 + (i % 3) * 0.012, Math.cos(a) * 0.12 - 0.02]); }
  if (who.style === 'side') { put(new THREE.SphereGeometry(0.1, 12, 10), who.hair, [0.07, 1.6, 0.05], [0, 0, -0.4], [1.3, 0.5, 1]); for (const s of [-1, 1]) put(new THREE.CapsuleGeometry(0.014, 0.05, 4, 8), who.hair, [s * 0.034, 1.424, 0.166], [0, 0, Math.PI / 2 - s * 0.3]); }
  if (who.glasses) { for (const s of [-1, 1]) put(new THREE.TorusGeometry(0.04, 0.007, 6, 18), '#26201f', [s * 0.06, 1.485, 0.168]); put(new THREE.BoxGeometry(0.04, 0.007, 0.007), '#26201f', [0, 1.49, 0.174]); }
  if (who.cap) { put(new THREE.CylinderGeometry(0.15, 0.165, 0.09, 24), who.cap, [0, 1.635, -0.02], [-0.12, 0, 0]); put(new THREE.TorusGeometry(0.16, 0.012, 6, 24), '#e3c27a', [0, 1.6, -0.015], [Math.PI / 2 - 0.12, 0, 0]); put(new THREE.SphereGeometry(0.02, 8, 6), '#e3c27a', [0, 1.69, -0.026]); }
  g.body = K.painted(parts); g.add(g.body);
  // arms hang from the shoulders and can be lifted: g.lift(side, forward, out)
  g.arms = [-1, 1].map((s) => { const a = K.group([s * 0.225, 1.12, 0], g), low = K.group([0, -0.27, 0], a); a.add(K.painted([[new THREE.CapsuleGeometry(0.052, 0.22, 4, 12), who.coat, [0, -0.13, 0]]])); low.add(K.painted([[new THREE.CapsuleGeometry(0.046, 0.2, 4, 12), who.coat, [0, -0.11, 0]], [new THREE.CylinderGeometry(0.05, 0.05, 0.03, 14), who.shirt, [0, -0.225, 0]], [new THREE.SphereGeometry(0.052, 12, 10), skin, [0, -0.275, 0], [0, 0, 0], [0.85, 1.15, 0.7]]])); a.low = low; a.rotation.z = s * 0.14; low.rotation.x = -0.25; return a; });
  g.lift = (i, fwd, out, bend) => { const a = g.arms[i], s = i ? 1 : -1; a.rotation.set(-fwd, 0, s * out); a.low.rotation.x = -bend; };
  K.keep(g); K.deaf(g); if (who.size) g.scale.setScalar(who.size); return g;
}
export const PIM = { skin: '#c98d62', coat: '#a3202f', shirt: '#fffaf0', legs: '#26201f', hair: '#2c1d14', style: 'mop', cap: '#a3202f', size: 0.94 };
export const OTTOLINE = { skin: '#e8b996', coat: '#f1e4c8', shirt: '#fffaf0', tie: '#a3202f', hair: '#8f8a86', style: 'updo' };
export const CASIMIR = { skin: '#dba98a', coat: '#2f2a2c', shirt: '#fffaf0', tie: '#235c46', legs: '#2f2a2c', hair: '#5d534c', style: 'side', glasses: true, size: 1.04 };

// Everybody who comes in at ten: five rows, the League to the south and the Union to the north. `fill(k)` seats
// them one after another (k from 0 to 1), `cheer(t, how)` has them bob
export function audience(K, seats) {
  const n = seats.length, m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), p = new THREE.Vector3(), s = new THREE.Vector3();
  const inst = (geo) => { const o = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.92 }), n); o.frustumCulled = false; o.castShadow = false; o.receiveShadow = true; K.add(o); K.keep(o); K.deaf(o); o.count = n; o.visible = false; return o; };
  const coat = inst(V([[0.2, 0.0], [0.23, 0.2], [0.22, 0.45], [0.16, 0.56], [0.06, 0.6]], 14)), head = inst(new THREE.SphereGeometry(0.145, 14, 10)), hair = inst(new THREE.SphereGeometry(0.155, 14, 8, 0, Math.PI * 2, 0, 1.35)), c = new THREE.Color();
  const PALE = ['#f4e9d2', '#e6c79a', '#d9a48f', '#c9b48c', '#e9d8c4'], DARK = ['#3a3032', '#4b3a2c', '#2f4a42', '#5a2a30', '#38404f'], SKIN = ['#e8b996', '#c98d62', '#8d5a3a', '#f0cdb0', '#a8714a'], HAIR = ['#2c1d14', '#6a4a2c', '#b8894a', '#8f8a86', '#d9d3c8', '#7a3a20'];
  const people = seats.map((at, i) => ({ at, when: ((i * 37) % n) / n, ph: (i * 2.4) % 6.28, tall: 0.92 + ((i * 53) % 17) / 100 }));
  people.forEach((o, i) => { coat.setColorAt(i, c.set((o.at[2] > 0 ? PALE : DARK)[(i * 7) % 5])); head.setColorAt(i, c.set(SKIN[(i * 11) % 5])); hair.setColorAt(i, c.set(HAIR[(i * 5) % 6])); });
  const place = (k, t, jump) => { people.forEach((o, i) => { const u = Math.max(0, Math.min(1, (k - o.when * 0.8) / 0.2)), e = u * u * (3 - 2 * u), [x, y, z] = o.at, hop = jump ? Math.abs(Math.sin(t * 5 + o.ph)) * 0.16 * jump : Math.sin(t * 0.7 + o.ph) * 0.006; for (const [mesh, dy, sc] of [[coat, 0, 1], [head, 0.72, 1], [hair, 0.75, 1]]) { p.set(x, y + dy * o.tall * e + hop, z); s.setScalar(Math.max(0.0001, e * o.tall * sc)); mesh.setMatrixAt(i, m4.compose(p, q, s)); } }); for (const o of [coat, head, hair]) { o.instanceMatrix.needsUpdate = true; o.visible = k > 0; } };
  place(0, 0, 0); return { place };
}
