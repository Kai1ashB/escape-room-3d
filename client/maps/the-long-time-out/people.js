// The Long Time-Out's people: round little old-timers, pills like the players. At rest they have two tiny hands on their
// sides and no arms at all; a referee's come out only for as long as a signal takes. figure() draws one, pose() puts the hands
// somewhere and the elbows follow. The eight
// signals are here too (signal), and the poster in the tunnel is drawn from the same numbers (textures.js).
// A figure faces +z, so its left is +x.
import * as THREE from 'three';
import { shell } from '../pill-people.js';
import { bow, hose } from '../shapes.js';

const ARM = 0.33, SHOULDER = [0.265, 0.93, 0];
// Where an elbow goes, given the shoulder, the hand and which way it would like to point
export function elbow(s, h, hint) {
  const d = [h[0] - s[0], h[1] - s[1], h[2] - s[2]], L = Math.min(Math.hypot(...d), ARM * 2 - 0.002) || 0.001, u = d.map((v) => v / (Math.hypot(...d) || 1)), dot = hint[0] * u[0] + hint[1] * u[1] + hint[2] * u[2], p = hint.map((v, i) => v - u[i] * dot), n = Math.hypot(...p) || 1, off = Math.sqrt(Math.max(0, ARM * ARM - (L / 2) ** 2));
  return [0, 1, 2].map((i) => s[i] + u[i] * (L / 2) + (p[i] / n) * off);
}
const REST = { l: { p: [0.297, 0.62, 0.05], k: 'rest', e: [1, 0, -0.5], f: [0, 1, 0], n: [1, 0, 0.17] }, r: { p: [-0.297, 0.62, 0.05], k: 'rest', e: [-1, 0, -0.5], f: [0, 1, 0], n: [-1, 0, 0.17] } };
// What the hands do for each call. t: seconds. k: what the hand looks like; f: which way its fingers point (else: along the arm); n: which way its back faces
export function signal(id, t = 0) {
  const s = Math.sin(t * 7), c = Math.cos(t * 7);
  switch (id) {
    case 'travel': return { l: { p: [0.03, 0.96 + 0.11 * c, 0.45 + 0.11 * s], k: 'fist', e: [1, -0.4, 0] }, r: { p: [-0.03, 0.96 - 0.11 * c, 0.45 - 0.11 * s], k: 'fist', e: [-1, -0.4, 0] } };
    case 'block': return { l: { p: [0.31, 0.63 + 0.012 * s, 0.1], k: 'open', e: [1, 0.1, -0.3], f: [-0.5, -0.2, 0.9] }, r: { p: [-0.31, 0.63 + 0.012 * s, 0.1], k: 'open', e: [-1, 0.1, -0.3], f: [0.5, -0.2, 0.9] } };
    case 'hold': return { l: { p: [0.1, 1.2 + 0.02 * s, 0.42], k: 'fist', e: [1, -1, 0], f: [0, 1, 0] }, r: { p: [0.12, 1.06 + 0.02 * s, 0.47], k: 'open', e: [-1, -0.6, 0], f: [1, 0.1, 0] } };
    case 'charge': return { l: REST.l, r: { p: [-0.19, 1.36 + 0.015 * s, -0.24], k: 'open', e: [-1, 0.5, 0.2], f: [1, 0.1, 0] } };
    case 'push': { const z = 0.43 + 0.15 * Math.max(0, s); return { l: { p: [0.17, 0.98, z], k: 'open', e: [1, -0.8, 0], f: [0, 1, 0.15] }, r: { p: [-0.17, 0.98, z], k: 'open', e: [-1, -0.8, 0], f: [0, 1, 0.15] } }; }
    case 'tech': return { l: { p: [0.1, 1.24 + 0.012 * s, 0.47], k: 'flat', e: [1, -0.4, 0], f: [-1, 0, 0], n: [0, 1, 0] }, r: { p: [-0.0, 1.04 + 0.012 * s, 0.47], k: 'flat', e: [-1, -0.6, 0], f: [0, 1, 0], n: [0, 0, 1] } };
    case 'jump': return { l: { p: [0.33, 1.5 + 0.05 * s, 0.16], k: 'thumb', e: [1, 0, -0.2], f: [0, 1, 0] }, r: { p: [-0.33, 1.5 + 0.05 * s, 0.16], k: 'thumb', e: [-1, 0, -0.2], f: [0, 1, 0] } };
    case 'three': return { l: REST.l, r: { p: [-0.38 + 0.2 * Math.sin(t * 5), 0.44, 0.36], k: 'three', e: [-1, 0, -0.4], f: [0.1, -1, 0.35] } };
    case 'nod': return { l: REST.l, r: { p: [-0.31, 1.12, 0.34], k: 'thumb', e: [-1, -0.4, 0], f: [0, 1, 0] } };
    case 'cheer': return { l: { p: [0.36, 1.42 + 0.09 * s, 0.1], k: 'open', e: [1, 0, 0], f: [0.2, 1, 0] }, r: { p: [-0.36, 1.42 - 0.09 * s, 0.1], k: 'open', e: [-1, 0, 0], f: [-0.2, 1, 0] } };
    case 'guard': return { l: { p: [0.46, 0.94 + 0.05 * s, 0.24], k: 'open', e: [0, -1, 0], f: [0.5, 1, 0] }, r: { p: [-0.46, 0.94 - 0.05 * s, 0.24], k: 'open', e: [0, -1, 0], f: [-0.5, 1, 0] } };
    case 'up': return { l: { p: [0.22, 1.5 + 0.04 * s, 0.2], k: 'open', e: [1, 0, 0], f: [0.1, 1, 0] }, r: { p: [-0.22, 1.5 - 0.04 * s, 0.2], k: 'open', e: [-1, 0, 0], f: [-0.1, 1, 0] } };
    case 'ball': return { l: { p: [0.15, 0.88, 0.4], k: 'open', e: [1, -0.6, 0], f: [-0.3, 0.5, 0.6] }, r: { p: [-0.15, 0.88, 0.4], k: 'open', e: [-1, -0.6, 0], f: [0.3, 0.5, 0.6] } };
    case 'whistle': return { l: REST.l, r: { p: [-0.08, 1.08, 0.36], k: 'fist', e: [-1, -0.6, 0], f: [0.2, 1, 0] } };
    default: return REST;
  }
}
export { SHOULDER };

// who: { shirt, skin, hair, pants, stripes, number (a texture), mustache, glasses, whistle, bun, bald, cap, size }
export function figure(K, who, parent) {
  const g = K.group([0, 0, 0], parent), body = K.group([0, 0, 0], g), skin = who.skin, parts = [], R = 0.27, put = (...a) => parts.push(a), V = (pts) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 32);
  put(new THREE.CapsuleGeometry(R, 0.8, 8, 28), skin, [0, 0.8 + 0.13, 0]);
  if (who.stripes) for (let i = 0; i < 20; i++) put(new THREE.LatheGeometry([[0.262, 0.425], [0.293, 0.425], [0.294, 0.46], [0.291, 0.7], [0.284, 0.9], [0.274, 0.96]].map(([r, y]) => new THREE.Vector2(r, y)), 2, (i / 20) * Math.PI * 2, Math.PI / 10), i % 2 ? '#f6f3ec' : '#23212e');
  else put(V([[0.262, 0.425], [0.293, 0.425], [0.294, 0.46], [0.291, 0.7], [0.284, 0.9], [0.272, 0.97]]), who.shirt);
  put(new THREE.TorusGeometry(0.281, who.stripes ? 0.015 : 0.012, 6, 32), who.stripes ? '#23212e' : who.trim ?? '#fff6e4', [0, 0.955, 0], [Math.PI / 2, 0, 0]);
  put(shell(0.284, 0, 0.44), who.pants ?? '#2b2938'); put(shell(0.288, 0, 0.12), who.shoes ?? '#f6f3ec');
  for (const s of [-1, 1]) { put(new THREE.SphereGeometry(0.03, 10, 8), '#1c1a26', [s * 0.09, 1.2, 0.258], [0, 0, 0], [0.9, 1.25, 0.6]); put(new THREE.SphereGeometry(0.05, 10, 8), skin, [s * 0.272, 1.17, 0], [0, 0, 0], [0.5, 1, 0.8]); }
  put(new THREE.SphereGeometry(0.036, 12, 8), new THREE.Color(skin).lerp(new THREE.Color('#d2553f'), 0.25), [0, 1.145, 0.285]);
  if (who.hair) { if (who.bald) for (const s of [-1, 1]) put(new THREE.SphereGeometry(0.1, 14, 10), who.hair, [s * 0.215, 1.22, -0.06], [0, 0, 0], [0.7, 0.9, 1.5]); else put(V([[0.262, 1.22], [0.285, 1.22], [0.285, 1.05], [0.285, 0.88], [0.285, 0.7], [0.285, 0.52], [0.285, 0.34], [0.285, 0.17], [0.285, 0]].map(([r, q]) => [r * Math.sin(q), r * Math.cos(q)])), who.hair, [0, 1.332, -0.004], [-0.5, 0, 0]); }
  if (who.bun) put(new THREE.SphereGeometry(0.11, 14, 10), who.hair, [0, 1.62, -0.1]);
  if (who.mustache) for (const s of [-1, 1]) put(new THREE.CapsuleGeometry(0.022, 0.075, 4, 10), who.hair, [s * 0.05, 1.095, 0.278], [0, 0, Math.PI / 2 - s * 0.35]);
  else put(bow(0.05, 0.009, 6, 14, Math.PI * 0.7), '#8a3b34', [0, 1.115, 0.271], [0, 0, Math.PI * 1.15]);
  if (who.glasses) { for (const s of [-1, 1]) put(new THREE.TorusGeometry(0.056, 0.009, 6, 20), '#2b2938', [s * 0.09, 1.2, 0.276]); put(new THREE.CylinderGeometry(0.007, 0.007, 0.07, 6), '#2b2938', [0, 1.21, 0.284], [0, 0, Math.PI / 2]); }
  if (who.whistle) { put(hose(new THREE.CatmullRomCurve3([[-0.75, 0.955, 0.288], [-0.42, 0.885, 0.293], [0, 0.815, 0.301], [0.42, 0.885, 0.293], [0.75, 0.955, 0.288]].map(([a, y, r]) => new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r))), 24, 0.007, 6), '#0b7f7d'); put(new THREE.CylinderGeometry(0.028, 0.028, 0.03, 14), '#f0b52e', [0, 0.79, 0.3], [0, 0, Math.PI / 2]); put(new THREE.BoxGeometry(0.02, 0.02, 0.05), '#f0b52e', [0, 0.805, 0.33]); }
  if (who.cap) { put(new THREE.SphereGeometry(0.292, 24, 12, 0, Math.PI * 2, 0, 1.3), who.cap, [0, 1.345, 0]); put(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 22), who.cap, [0, 1.42, 0.2], [0.12, 0, 0]); }
  body.add(K.painted(parts));
  const nums = []; if (who.number) for (const s of [0, Math.PI]) { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.2945, 0.2965, 0.27, 16, 1, true, s - 0.46, 0.92), who.number); o.position.y = 0.7; o.receiveShadow = true; body.add(o); nums.push(o); }
  // two arms, thin and out of sight at rest: upper (a sleeve and some arm), lower, and a hand that can be five different hands
  const up = new THREE.Vector3(0, 1, 0), A = new THREE.Vector3(), B = new THREE.Vector3(), q = new THREE.Quaternion(), X = new THREE.Vector3(), Z = new THREE.Vector3(), M4 = new THREE.Matrix4();
  const arm = (s) => {
    const upper = K.painted([[new THREE.CapsuleGeometry(0.036, ARM, 4, 12), skin], [new THREE.CylinderGeometry(0.044, 0.05, 0.2, 14), who.stripes ? '#23212e' : who.shirt, [0, -0.08, 0]], [new THREE.SphereGeometry(0.05, 14, 10), who.stripes ? '#23212e' : who.shirt, [0, -0.17, 0]]]), lower = K.painted([[new THREE.CapsuleGeometry(0.034, ARM - 0.05, 4, 12), skin]]), hand = K.group([0, 0, 0], body), kinds = {};
    const fist = [[new THREE.SphereGeometry(0.068, 14, 10), skin, [0, 0.03, 0], [0, 0, 0], [0.95, 0.95, 0.85]]], fingers = (n) => Array.from({ length: n }, (_, i) => [new THREE.CapsuleGeometry(0.0145, 0.075, 4, 8), skin, [(i - (n - 1) / 2) * 0.034, 0.125, 0], [0, 0, -(i - (n - 1) / 2) * (n === 3 ? 0.24 : 0.06)]]), palm = [new THREE.SphereGeometry(0.068, 14, 10), skin, [0, 0.035, 0], [0, 0, 0], [1, 1, 0.5]], thumb = (up2) => [new THREE.CapsuleGeometry(0.018, 0.06, 4, 8), skin, up2 ? [0, 0.125, 0] : [s * -0.072, 0.07, 0.01], up2 ? [0, 0, 0] : [0, 0, s * 0.7]];
    const make = { rest: [[new THREE.SphereGeometry(0.055, 16, 12), skin, [0, 0, 0], [0, 0, 0], [0.95, 1.1, 0.62]]], fist, open: [palm, ...fingers(4), thumb(false)], flat: [palm, ...fingers(4)], thumb: [...fist, thumb(true)], three: [...fist, ...fingers(3)] };
    for (const [k, list] of Object.entries(make)) { const o = K.painted(list); o.visible = k === 'rest'; hand.add(o); kinds[k] = o; }
    body.add(upper, lower);
    return { s, upper, lower, hand, kinds, at: null };
  };
  g.arms = { l: arm(1), r: arm(-1) }; g.body = body; g.nums = nums; K.keep(g); K.deaf(g);
  const seg = (o, a, b) => { A.set(...a); B.set(...b); o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(up, B.sub(A).normalize()); };
  // Put the hands where a signal says; k: how far on the way there (0..1)
  g.pose = (sig, k = 1) => {
    for (const side of ['l', 'r']) {
      const a = g.arms[side], w = sig[side], h = a.at ? a.at.map((v, i) => v + (w.p[i] - v) * k) : [...w.p], s0 = [SHOULDER[0] * a.s, SHOULDER[1], SHOULDER[2]], far = Math.hypot(h[0] - s0[0], h[1] - s0[1], h[2] - s0[2]), most = ARM * 2 - 0.004; if (far > most) for (let i = 0; i < 3; i++) h[i] = s0[i] + ((h[i] - s0[i]) * most) / far;
      a.at = h; a.hint = a.hint ? a.hint.map((v, i) => v + (w.e[i] - v) * k) : [...w.e]; const e = elbow(s0, h, a.hint); const out = a.out = (a.out ?? 0) + ((w.k === 'rest' ? 0 : 1) - (a.out ?? 0)) * Math.min(1, k * 1.3); seg(a.upper, s0, e); seg(a.lower, e, h); for (const o of [a.upper, a.lower]) { o.visible = out > 0.05; o.scale.set(out || 1, 1, out || 1); } a.hand.position.set(...h);
      const f = w.f ? A.set(...w.f).normalize() : A.set(h[0] - e[0], h[1] - e[1], h[2] - e[2]).normalize(), n = B.set(...(w.n ?? [0, 0, 1])); X.crossVectors(f, n); if (X.lengthSq() < 0.01) X.set(1, 0, 0); X.normalize(); Z.crossVectors(X, f).normalize(); M4.makeBasis(X, f, Z); q.setFromRotationMatrix(M4); a.hand.quaternion.slerp(q, Math.min(1, k * 1.3)); for (const [kind, o] of Object.entries(a.kinds)) o.visible = kind === (w.k === 'rest' && out > 0.25 ? 'open' : w.k);
    }
  };
  g.pose(REST); if (who.size) g.scale.setScalar(who.size);
  return g;
}
