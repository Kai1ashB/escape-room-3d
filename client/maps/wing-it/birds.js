// Wing It's birds. Each is a few painted meshes (vertex colors, so markings cost nothing) hung on joints
// that the client moves: body (bobs, bows), head, tail, folded wings, and open wings for flying.
// A bird faces +z and stands on y = 0. Sizes are in meters; the little ones are drawn a bit large.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rnd } from './textures.js';
import { bow, hose } from '../shapes.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), H = Math.PI / 2;
const PAINT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
const SHEEN = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.15 });
const SHEET = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
const grain = rnd(99), tmp = new THREE.Color();
export const mix = (a, b, k) => tmp.set(a).lerp(new THREE.Color(b), Math.min(1, Math.max(0, k))).clone();

// [geometry, color or (x, y, z) => color (in the shape's own space, before it's moved), position, rotation, scale]
function assemble(parts, mat = PAINT, mottle = 0.03) {
  const m4 = new THREE.Matrix4(), geos = parts.filter(Boolean).map(([geo, paint, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]]) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
    const at = g.attributes.position, col = new Float32Array(at.count * 3), c = new THREE.Color(), flat = typeof paint === 'function' ? null : new THREE.Color(paint), seen = new Map();
    for (let i = 0; i < at.count; i++) { const key = `${at.getX(i).toFixed(3)},${at.getY(i).toFixed(3)},${at.getZ(i).toFixed(3)}`; let v = seen.get(key); if (!v) { c.copy(flat ?? new THREE.Color(paint(at.getX(i), at.getY(i), at.getZ(i)))); const d = 1 + (grain() - 0.5) * mottle * 2; v = [c.r * d, c.g * d, c.b * d]; seen.set(key, v); } col.set(v, i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g.applyMatrix4(m4.compose(V(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2], 'YXZ')), V(...scale)));
  });
  const o = new THREE.Mesh(mergeGeometries(geos, false), mat); for (const g of geos) g.dispose(); o.castShadow = o.receiveShadow = true; return o;
}
const ball = (seg = 24) => new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75));
const tube = (pts, r, seg = 18, side = 10) => hose(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), seg, r, side);
const stick = (a, b, r) => { const p = V(...a), q = V(...b), d = q.clone().sub(p), g = new THREE.CylinderGeometry(r, r, d.length(), 7); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); return g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); };
// An egg lying along z, narrower at the tail
function egg(rx, ry, rz, taper = 0.42, seg = 26) { const g = ball(seg), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const z = a.getZ(i), k = z < 0 ? 1 - taper * z * z : 1 - 0.06 * z * z; a.setXYZ(i, a.getX(i) * k * rx, (a.getY(i) * k + (z < 0 ? z * z * 0.12 : 0)) * ry, z * rz); } g.computeVertexNormals(); return g; }
// Part of an open wing, from span k0 to k1: +x is out along the wing, +z is forward
function sail(span, chord, k0, k1, paint, { point = 1, fingers = 0, thick = 0.06 } = {}) {
  const N = 12, J = 6, pos = [], col = [], ix = [], c = new THREE.Color(), lead = (k) => chord * (0.16 * Math.sin(Math.min(1, k * 1.7) * H) - 0.34 * point * Math.max(0, k - 0.45) ** 1.5 * 2), wide = (k) => chord * (1 - 0.1 * k) * Math.sqrt(Math.max(0.02, 1 - Math.max(0, (k - 0.62) / 0.4) ** 2 * (fingers ? 0.45 : 0.95)));
  for (let i = 0; i <= N; i++) for (let j = 0; j <= J; j++) { const k = k0 + ((k1 - k0) * i) / N, f = j / J, z = lead(k) - wide(k) * f * (1 + 0.03 * Math.sin(k * 60) * f); pos.push((k - k0) * span, Math.sin(f * Math.PI * 0.8) * chord * thick, z); c.set(paint(k, f)); const d = 1 + (grain() - 0.5) * 0.06; col.push(c.r * d, c.g * d, c.b * d); }
  for (let i = 0; i < N; i++) for (let j = 0; j < J; j++) { const a = i * (J + 1) + j, b = a + J + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const add = (x0, z0, ang, len, w, tone) => { const at = pos.length / 3, dx = Math.cos(ang), dz = -Math.sin(ang), px = -dz, pz = dx; for (const [l, s, t] of [[0, -0.5, 0], [0, 0.5, 0], [0.7, -0.5, 0.4], [0.7, 0.5, 0.4], [1, 0, 1]]) { pos.push(x0 + dx * l * len + px * s * w, l * l * len * 0.1, z0 + dz * l * len + pz * s * w); c.set(paint(1, t * 0.5 + tone)); col.push(c.r, c.g, c.b); } ix.push(at, at + 2, at + 1, at + 1, at + 2, at + 3, at + 2, at + 4, at + 3); };
  if (fingers && k1 === 1) for (let i = 0; i < fingers; i++) { const f = i / (fingers - 1); add((0.93 - f * 0.05 - k0) * span, lead(0.95) - wide(0.95) * f * 0.8, 0.02 + f * 0.75, span * (0.24 - Math.abs(f - 0.35) * 0.09), chord * 0.15, 0.45); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
function openWings(parent, at, span, chord, paint, o = {}) {
  const el = o.elbow ?? 0.45, inner = sail(span, chord, 0, el + 0.02, paint, o), outer = sail(span, chord, el, 1, paint, o);
  return [-1, 1].map((s) => { // (the left one is the right one, mirrored in its geometry, so its light stays right)
    const flip = (g) => { if (s > 0) return g; const q = g.clone(), a = q.attributes.position; for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i)); const ix = q.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; q.computeVertexNormals(); return q; };
    const a = new THREE.Group(), b = new THREE.Group(); a.position.set(s * at[0], at[1], at[2]); b.position.x = s * span * el; const m1 = new THREE.Mesh(flip(inner), SHEET), m2 = new THREE.Mesh(flip(outer), SHEET); m1.castShadow = m2.castShadow = true; a.add(m1, b); b.add(m2); a.visible = false; a.userData.tip = b; a.userData.side = s; parent.add(a); return a;
  });
}
const eye = (x, y, z, r, ring) => { const l = Math.hypot(x, y, z), out = (k) => [x + (x / l) * r * k, y + (y / l) * r * k, z + (z / l) * r * k], [a, b, c] = out(ring ? 0.75 : 0); return [ring && [ball(14), ring, out(-0.35), [0, 0, 0], [r * 1.5, r * 1.5, r * 1.5]], [ball(12), '#1d2226', [a, b, c], [0, 0, 0], [r, r, r]], [ball(8), '#ffffff', [a + Math.sign(x) * r * 0.55, b + r * 0.45, c + r * 0.55], [0, 0, 0], [r * 0.3, r * 0.3, r * 0.3]]]; };
const cone = (r, len) => new THREE.ConeGeometry(r, len, 12).rotateX(H);

// ---------- A round-bodied bird ----------
// r, long: half its width and length; up: how upright it sits; the paints get (x, y, z) from -1 to 1
export function bird({ r = 0.085, tall = 1, long = 0.13, up = 0.5, legs = 0.05, taper = 0.42, body, wing, headR = 0.062, head, neck = 0, bill = [0.017, 0.045, '#6a5a4a'], hook = 0, eyes = 0.0095, ring = null, brow = null, tail = [0.05, 0.12, null], tilt = 0.1, foot = '#c98a5a', span = 0.3, chord = 0.13, sailPaint = null, fingers = 0, point = 1, extra = null, glossy = false, folded = [0.3, 0.62, 1.02] }) {
  const g = new THREE.Group(), hip = new THREE.Group(), mat = glossy ? SHEEN : PAINT, by = legs + r * tall * (0.9 + 0.12 * up); hip.position.y = by; g.add(hip);
  const norm = (f, x, y, z) => (a, b, c) => f(a / x, b / y, c / z), F = typeof body === 'function' ? body : () => body, HF = typeof head === 'function' ? head : () => head, WF = typeof wing === 'function' ? wing : () => wing;
  hip.add(assemble([[egg(r, r * tall, long, taper), norm(F, r, r * tall, long), [0, 0, 0], [-up, 0, 0]], neck && [tube([[0, Math.sin(up) * long * 0.45, Math.cos(up) * long * 0.45], [0, Math.sin(up) * long * 0.7 + neck * 0.5, Math.cos(up) * long * 0.75], [0, Math.sin(up) * long * 0.72 + neck + r * 0.2, Math.cos(up) * long * 0.7]], headR * 0.82, 14, 14), (x, y, z) => HF(x * 9, -0.75, z > 0.05 ? 0.3 : -0.2, true), [0, 0, 0]]], mat));
  const hd = new THREE.Group(); hd.position.set(0, Math.sin(up) * long * 0.72 + r * 0.42 + neck, Math.cos(up) * long * 0.7); hip.add(hd);
  const [br, bl, bc] = bill;
  hd.add(assemble([
    [ball(26), HF, [0, 0, 0], [0, 0, 0], [headR * 0.94, headR * 0.96, headR * 1.05]],
    [cone(br, bl), bc, [0, -headR * 0.1, headR * 0.93 + bl * 0.4], [hook ? 0.12 : 0.04, 0, 0], [0.9, 1, 1]],
    hook && [cone(br * 0.62, bl * 0.75), bc, [0, -headR * 0.1 - br * 0.72, headR * 0.93 + bl * 0.72], [1.25, 0, 0]],
    ...[-1, 1].flatMap((s) => eye(s * headR * 0.78, headR * 0.16, headR * 0.52, eyes, ring)),
    ...(brow ? [-1, 1].map((s) => [ball(10), brow, [s * headR * 0.76, headR * 0.44, headR * 0.52], [0.3, s * 0.45, s * -0.3], [headR * 0.2, headR * 0.07, headR * 0.36]]) : []),
    ...(extra?.head?.(headR) ?? []),
  ], mat));
  const [tw, tl, tp] = tail, tg = new THREE.Group(); tg.position.set(0, -Math.sin(up) * long * 0.72 + r * 0.12, -Math.cos(up) * long * 0.8); hip.add(tg); const TP = typeof tp === 'function' ? tp : () => tp ?? WF(0, 0, -1);
  { const parts = []; for (let i = -2; i <= 2; i++) { const q = new THREE.BoxGeometry(tw * 0.44, 0.008, tl, 1, 1, 6), a = q.attributes.position; for (let k = 0; k < a.count; k++) { const e = -a.getZ(k) / tl + 0.5; a.setX(k, a.getX(k) * (0.7 + 0.5 * e - Math.max(0, e - 0.86) * 3)); } parts.push([q, (x, y, z) => TP(i / 2, 0.5 - z / tl), [i * tw * 0.12, 0.004 * (2 - Math.abs(i)), -tl * 0.5 * Math.cos(i * 0.09)], [0, i * -0.09, 0]]); } const o = assemble(parts, mat); o.rotation.x = -tilt - up * 0.25; tg.add(o); }
  const fold = [-1, 1].map((s) => { const w = new THREE.Group(); w.position.set(s * r * 0.84, Math.sin(up) * long * 0.28 + r * tall * 0.16, Math.cos(up) * long * 0.22); const L = long * folded[2]; w.add(assemble([[egg(r * folded[0], r * tall * folded[1], L, 0.72, 22), (x, y, z) => WF(x * s, y / (r * tall * folded[1]), z / L), [0, -r * 0.1, -L * 0.42], [-up * 0.72, s * -0.07, 0]]], mat)); w.userData.side = s; hip.add(w); return w; });
  const lg = new THREE.Group(); g.add(lg); const lx = r * 0.42, fr = Math.max(0.006, r * 0.075);
  lg.add(assemble([-1, 1].flatMap((s) => [[stick([s * lx, by - r * 0.4, -r * 0.05], [s * lx, 0.008, r * 0.12], fr), foot], ...[-0.55, 0, 0.55].map((a) => [stick([s * lx, 0.007, r * 0.12], [s * lx + Math.sin(a) * r * 0.55, 0.005, r * 0.12 + Math.cos(a) * r * 0.55], fr * 0.8), foot]), [stick([s * lx, 0.007, r * 0.12], [s * lx, 0.005, -r * 0.22], fr * 0.8), foot]]), PAINT, 0.01));
  const wide = openWings(hip, [r * 0.5, r * tall * 0.45, long * 0.2], span, chord, sailPaint ?? ((k, f) => WF(1, 0.3 - f, 0.5 - f * 1.5)), { fingers, point });
  if (extra?.body) hip.add(extra.body());
  g.userData = { hip, head: hd, tail: tg, fold, wide, legs: lg, by, hipY: by };
  return g;
}
// Folded and standing, or wings out and legs up
export function fly(b, on) { const u = b.userData; u.wide.forEach((w) => { w.visible = on; }); u.fold.forEach((w) => { w.visible = !on; }); u.legs.visible = !on || Boolean(u.trail); if (u.trail) u.legs.rotation.x = on ? 1.35 : 0; if (u.neckUp) { u.neckUp.visible = !on; u.neckOut.visible = on; } if (u.pitch !== undefined) u.hip.rotation.x = on ? u.pitch : 0; }
export function flap(b, phase, amp = 0.8, lift = 0.1) { for (const w of b.userData.wide) { const s = w.userData.side; w.rotation.z = s * (lift + Math.sin(phase) * amp); w.userData.tip.rotation.z = s * (Math.sin(phase - 0.9) * amp * 0.75 - amp * 0.12); } }

// ---------- Who's who ----------
const SPARROW = { back: '#8a6a4c', streak: '#6b4e36', belly: '#eadfc8', cap: '#8d6242', cheek: '#c9b696' };
const streaks = (x, y, z) => Math.sin(x * 9 + z * 2) * Math.sin(z * 11 + x * 3);
const sparrowBody = (x, y, z) => (y < -0.05 + z * 0.2 ? mix(SPARROW.belly, SPARROW.back, 0.12 + 0.4 * Math.max(0, streaks(x * 2, y, z))) : mix(SPARROW.back, SPARROW.streak, streaks(x, y, z) > 0.25 ? 0.7 : 0.05));
export const brown = () => bird({ body: sparrowBody, wing: (x, y, z) => (Math.abs(z - 0.42) < 0.06 || Math.abs(z - 0.16) < 0.05 ? '#e6d6b6' : mix('#7d5b40', '#54402f', z < 0 ? 0.35 - z * 0.4 : Math.sin(y * 14) * 0.4)), head: (x, y, z) => (y > 0.55 ? (Math.abs(x) < 0.12 ? '#d8c4a0' : SPARROW.cap) : y > 0.32 && z < 0.8 ? '#e9dcc0' : y > 0.05 && Math.abs(x) > 0.4 ? '#6b4e36' : y < -0.42 ? '#f3ead6' : SPARROW.cheek), tail: [0.046, 0.13, '#5f4733'], bill: [0.019, 0.04, '#5b4a3e'], span: 0.24, chord: 0.12 });
const SONGBIRD = [
  { body: (x, y, z) => (y < -0.1 ? '#f0ead8' : '#8c7a68'), head: (x, y, z) => (y > 0.4 ? (Math.abs(x) < 0.16 || Math.abs(x) > 0.55 ? '#f4f0e2' : '#3b3633') : y < -0.45 ? '#ffffff' : '#a9a49a'), wing: '#7b5d45' }, // white-throated sparrow
  { body: (x, y, z) => (Math.abs(x) > 0.55 && y < 0.15 ? '#c4602f' : y < -0.2 ? '#f6f1e4' : '#2c2a2c'), head: '#2c2a2c', wing: (x, y, z) => (Math.abs(z) < 0.08 ? '#ffffff' : '#2c2a2c') }, // towhee
  { body: (x, y, z) => (y < -0.1 ? '#f3e8d2' : '#8d9aa0'), head: (x, y) => (y > 0.28 || y < -0.5 ? '#262a2e' : '#ffffff'), wing: '#76858c' }, // chickadee
  { body: (x, y) => (y < -0.1 ? '#e8bd82' : '#a05a34'), head: (x, y, z) => (y > 0.3 && y < 0.52 ? '#f8efdc' : y < -0.4 ? '#f2e6cf' : '#a05a34'), wing: '#8d4c2b' }, // wren
  { body: (x, y, z) => (y < -0.05 ? mix('#f7f1e0', '#4d4a3c', streaks(x, y, z) > 0.3 ? 0.8 : 0) : '#8a8a5c'), head: (x, y) => (y > 0.6 && Math.abs(x) < 0.25 ? '#dd8a3a' : y > 0.5 ? '#2f2d28' : '#8a8a5c'), wing: '#77774e' }, // ovenbird
  { body: '#c9b79a', head: '#d8c8ac', wing: '#8b735a' }, // (the owl has a model of her own)
  { body: (x, y, z) => (y < 0 && Math.sin(x * 16) > 0.75 ? '#c2693a' : '#f2d243'), head: '#f4d74c', wing: '#cdb83a' }, // yellow warbler
  { body: '#f2c92e', head: (x, y, z) => (y > 0.35 && z > 0 ? '#22242a' : '#f2c92e'), wing: (x, y, z) => (Math.abs(z - 0.05) < 0.07 ? '#ffffff' : '#25262b') }, // goldfinch
  { body: (x, y) => (y < -0.1 ? '#f2eddc' : '#6d6a63'), head: '#57544e', wing: '#5d5a54' }, // phoebe
];
export const songbird = (i) => (i === 5 ? barred() : bird({ ...SONGBIRD[i], bill: [0.015, 0.042, '#4c443c'], tail: [0.044, 0.12, null], span: 0.24, chord: 0.12 }));
const barred = () => owl({ s: 0.8, face: '#e6dcc8', back: '#8b735a', rim: '#6a5442', closed: false, bars: true });

export const pigeon = ({ color, neck }) => bird({
  r: 0.105, long: 0.175, up: 0.42, legs: 0.06, headR: 0.058, neck: 0.055, eyes: 0.0105, ring: '#e8823a', foot: '#d9607a', bill: [0.014, 0.045, '#4a4550'], tail: [0.075, 0.17, (x, k) => (k > 0.82 ? mix(color, '#23262e', 0.75) : color)], span: 0.42, chord: 0.2, point: 1.15,
  body: (x, y, z) => (z > 0.42 && y > -0.75 ? mix(neck, '#7a5f9a', Math.sin(x * 5 + y * 4) * 0.4 + 0.25) : mix(color, '#ffffff', y > 0.4 && z < 0 ? 0.12 : 0)), head: (x, y, z, n) => (n ? mix(neck, color, y < -0.6 ? 0.15 : 0.6) : mix(color, '#2a2f3a', 0.16)),
  wing: (x, y, z) => (Math.abs(z + 0.28) < 0.07 || Math.abs(z + 0.52) < 0.07 ? mix(color, '#20232b', 0.8) : z < -0.82 ? mix(color, '#20232b', 0.7) : mix(color, '#ffffff', 0.1)), sailPaint: (k, f) => (f > 0.86 || k > 0.92 ? mix(color, '#20232b', 0.7) : Math.abs(f - 0.62) < 0.08 && k < 0.6 ? mix(color, '#20232b', 0.75) : mix(color, '#ffffff', 0.12)), folded: [0.3, 0.7, 1.08],
  extra: { head: (h) => [[ball(10), '#f6f1ea', [0, h * 0.12, h * 1.04], [0, 0, 0], [h * 0.2, h * 0.15, h * 0.2]]] },
});
export const quail = () => bird({ // Violet, a bobwhite
  r: 0.12, tall: 1.05, long: 0.155, up: 0.5, legs: 0.055, headR: 0.066, eyes: 0.0105, foot: '#a07a5a', bill: [0.02, 0.034, '#3b3330'], tail: [0.05, 0.05, '#7d6a5a'], span: 0.34, chord: 0.17,
  body: (x, y, z) => (y < -0.05 ? (streaks(x * 1.4, y, z * 1.6) > 0.18 ? '#4a372c' : '#f2e4c8') : streaks(x, y * 2, z) > 0.2 ? '#5b3f30' : '#a9704a'), wing: (x, y, z) => (Math.sin(z * 16 + y * 6) > 0.45 ? '#f0dfc0' : '#96613f'),
  head: (x, y, z) => (y > 0.6 ? '#7a4a30' : y > 0.28 ? '#f4d9a0' : y > -0.08 ? '#4a2e22' : y > -0.62 && z > -0.2 ? '#f6dfae' : '#6a4331'),
  extra: { body: () => { const g = new THREE.Group(), o = assemble([[new THREE.TorusGeometry(0.014, 0.004, 6, 14), '#8d6bb0'], [ball(10), '#f0c04a', [0, -0.02, 0.008], [0, 0, 0], [0.013, 0.013, 0.013]]], SHEEN, 0); o.position.set(0.05, -0.13, 0.03); g.add(o); return g; } },
});
export const hawk = () => { // Duchess, a red-tailed hawk
  const b = bird({
    r: 0.15, tall: 1.1, long: 0.27, up: 0.95, legs: 0.09, headR: 0.09, eyes: 0.016, ring: '#e9b23a', brow: '#5b3d2a', foot: '#ecc04a', bill: [0.032, 0.06, '#3c3f47'], hook: 1, tilt: -0.35, tail: [0.13, 0.24, (x, k) => (k > 0.88 ? '#efe3cc' : k > 0.79 ? '#3d2a20' : '#c4683c')], span: 0.86, chord: 0.37, fingers: 6, point: 0.55, folded: [0.32, 0.7, 1.12],
    body: (x, y, z) => (y < 0.12 ? (z > -0.35 && z < 0.15 && streaks(x * 1.5, y, z * 1.8) > 0.05 ? '#8a5c3c' : '#f5ecd8') : streaks(x, y, z) > 0.3 ? '#54392a' : '#7c573d'), wing: (x, y, z) => (z < -0.4 && Math.sin(z * 22) > 0.4 ? '#3d2a20' : streaks(x, y * 2, z) > 0.35 ? '#a98462' : '#6d4a34'),
    head: (x, y, z) => (y < -0.45 ? '#f1e6d0' : y > 0.4 ? '#7a5238' : '#94674a'), sailPaint: (k, f) => (f > 0.93 || (f > 0.55 && Math.sin(f * 40) > 0.55) ? '#4a3325' : f < 0.2 ? '#7c573d' : k > 0.96 ? '#3d2a20' : '#e9d9bd'),
    extra: { head: (h) => [[ball(12), '#ecc04a', [0, -h * 0.05, h * 0.92], [0, 0, 0], [h * 0.36, h * 0.26, h * 0.26]]] },
  }); b.userData.pitch = 0.62; return b;
};
export const crow = () => bird({ r: 0.1, long: 0.19, up: 0.5, legs: 0.09, headR: 0.07, eyes: 0.011, foot: '#2b2d35', bill: [0.024, 0.09, '#2b2d35'], tail: [0.08, 0.18, '#23262f'], body: (x, y) => mix('#23262f', '#46506a', y > 0.2 ? 0.45 : 0), wing: (x, y, z) => mix('#262a35', '#4d5878', Math.sin(z * 9 + y * 5) * 0.4), head: (x, y) => mix('#23262f', '#4b5674', y > 0.3 ? 0.4 : 0), span: 0.5, chord: 0.24, fingers: 5, point: 0.7, glossy: true });
export const parrot = () => bird({ // the Professor, an African gray
  r: 0.098, long: 0.18, up: 0.95, legs: 0.05, headR: 0.078, eyes: 0.012, ring: '#f4e7a8', foot: '#7d8187', bill: [0.034, 0.06, '#2b2d33'], hook: 1.4, tilt: -0.5, tail: [0.07, 0.15, '#d33a34'], span: 0.4, chord: 0.2,
  body: (x, y, z) => mix('#a9b0b8', '#6f7780', streaks(x * 1.6, y * 1.6, z * 1.6) > 0.2 ? 0.5 : 0.08), wing: (x, y, z) => mix('#828a93', '#4e555e', z < -0.3 ? 0.7 : 0.1), head: (x, y, z) => (z > 0.1 && Math.abs(x) > 0.2 && y > -0.35 && y < 0.62 ? '#f4f3ee' : '#b4bac1'),
});
const DUCKLING = { r: 0.066, long: 0.09, up: 0.32, legs: 0.026, headR: 0.055, eyes: 0.0085, foot: '#e58a35', bill: [0.024, 0.04, '#e9943f'], tail: [0.03, 0.03, '#eec542'], span: 0.1, chord: 0.05, folded: [0.3, 0.55, 0.62] };
export const duckling = () => bird({ ...DUCKLING, body: (x, y) => (y > 0.35 ? '#e4bb3e' : '#f8dc6a'), wing: '#e6bd42', head: (x, y) => (y > 0.55 ? '#dcae38' : '#f9df70') });
export const swift = () => { const b = bird({ r: 0.042, long: 0.1, up: 0.1, legs: 0.01, headR: 0.036, eyes: 0.006, bill: [0.008, 0.012, '#2b2623'], tail: [0.03, 0.05, '#3a332e'], body: '#4a413a', wing: '#3a332e', head: (x, y) => (y < -0.3 ? '#8f8478' : '#4a413a'), span: 0.24, chord: 0.055, point: 2.2 }); return b; };
export const goose = () => { const b = bird({ r: 0.2, long: 0.42, up: 0.06, legs: 0.02, headR: 0.09, neck: 0, body: (x, y) => (y < -0.1 ? '#e6dccb' : '#8f7a64'), wing: '#6e5b4a', head: (x, y, z) => (y < 0 && z < 0.4 ? '#f3efe6' : '#2b2a2c'), bill: [0.035, 0.09, '#2b2a2c'], tail: [0.13, 0.16, '#2b2a2c'], span: 0.95, chord: 0.32, point: 1 }); return b; };

function owl({ s = 1, face = '#fdf6ea', back = '#d2a468', rim = '#b98a50', belly = '#fbf3e0', closed = true, bars = false } = {}) { // Mabel, a barn owl
  const g = new THREE.Group(), hip = new THREE.Group(); g.add(hip); hip.position.y = 0.16; const dot = (x, y, z) => streaks(x * 2.2, y * 2, z * 2.2) > 0.42;
  hip.add(assemble([[egg(0.14, 0.145, 0.2, 0.3, 28), (x, y, z) => (y < 0.02 ? (bars ? Math.sin(x * 60) > 0.3 : dot(x * 7, y * 7, z * 5)) ? mix(belly, back, 0.6) : belly : dot(x * 5, y * 5, z * 5) ? '#8f6a44' : back), [0, 0.03, 0], [-1.15, 0, 0]]]));
  const hd = new THREE.Group(); hd.position.set(0, 0.24, 0.05); hip.add(hd);
  const disc = ball(34), a = disc.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i); a.setXYZ(i, x * (1 - 0.18 * Math.max(0, -y)), y - (y > 0 ? 0.24 * Math.exp(-x * x * 22) : 0), a.getZ(i)); } disc.computeVertexNormals();
  hd.add(assemble([[ball(26), (x, y, z) => (dot(x, y, z) ? '#a67a4c' : back), [0, 0, 0], [0, 0, 0], [0.128, 0.118, 0.115]], [disc, (x, y) => (Math.hypot(x, y) > 0.86 ? rim : Math.abs(x) < 0.16 && y < 0.4 ? mix(face, '#e7cfae', 0.5) : bars && Math.sin(Math.hypot(Math.abs(x) - 0.4, y) * 22) > 0.3 ? mix(face, rim, 0.45) : face), [0, 0.002, 0.075], [0, 0, 0], [0.112, 0.104, 0.05]], [cone(0.016, 0.04), '#e6c9a0', [0, -0.022, 0.128], [1.1, 0, 0]],
    ...[-1, 1].flatMap((d) => (closed ? [[bow(0.023, 0.0055, 6, 14, Math.PI), '#4b3a2e', [d * 0.045, 0.022, 0.118], [0, d * 0.25, Math.PI]]] : [[ball(12), '#1d2226', [d * 0.045, 0.014, 0.112], [0, 0, 0], [0.02, 0.02, 0.014]], [ball(8), '#ffffff', [d * 0.045 + 0.007, 0.022, 0.124], [0, 0, 0], [0.005, 0.005, 0.004]]]))]));
  const lids = [-1, 1].map((d) => { const e = new THREE.Mesh(ball(12), new THREE.MeshStandardMaterial({ color: '#1d2226', roughness: 0.25 })); e.scale.set(0.021, 0.021, 0.012); e.position.set(d * 0.045, 0.014, 0.117); e.visible = false; hd.add(e); return e; });
  const fold = [-1, 1].map((d) => { const w = new THREE.Group(); w.position.set(d * 0.115, 0.1, 0); w.add(assemble([[egg(0.045, 0.1, 0.2, 0.7, 20), (x, y, z) => (dot(x * 9, y * 9, z * 6) ? '#8f6a44' : mix(back, '#c79a5e', 0.3)), [0, -0.06, -0.05], [-1.2, 0, 0]]])); hip.add(w); return w; });
  const tail = new THREE.Group(); tail.position.set(0, -0.12, -0.07); tail.add(assemble([[new THREE.BoxGeometry(0.1, 0.012, 0.09), rim, [0, 0, -0.03]]])); hip.add(tail);
  const legs = assemble([-1, 1].flatMap((d) => [[ball(10), face, [d * 0.05, 0.035, 0.05], [0, 0, 0], [0.03, 0.045, 0.03]], ...[-0.4, 0.4].map((q) => [ball(8), '#caa27a', [d * 0.05 + q * 0.04, 0.012, 0.085], [0, 0, 0], [0.012, 0.01, 0.024]])])); g.add(legs);
  g.scale.setScalar(s); const wide = openWings(hip, [0.08, 0.08, 0.03], 0.4, 0.2, () => back, {}); g.userData = { hip, head: hd, tail, fold, wide, legs, lids, hipY: 0.16 }; return g;
}
export const barnOwl = () => owl();

export function pelican() { // Bill, an American white pelican
  const g = new THREE.Group(), hip = new THREE.Group(), W = '#fbf8ee'; hip.position.y = 0.4; g.add(hip);
  hip.add(assemble([[egg(0.25, 0.235, 0.4, 0.42, 30), (x, y, z) => (z < -0.3 ? '#efe9da' : W), [0, 0, 0], [-0.28, 0, 0]]]));
  const face = () => assemble([[ball(24), (x, y, z) => (z > 0.55 && Math.abs(y) < 0.7 ? '#f6c877' : W), [0, 0, 0], [0, 0, 0], [0.095, 0.092, 0.11]], [ball(18), '#f0a64a', [0, -0.016, 0.33], [0.2, 0, 0], [0.04, 0.018, 0.27]], [ball(20), '#f7c477', [0, -0.052, 0.27], [0.22, 0, 0], [0.043, 0.056, 0.23]], [ball(8), '#e0803a', [0, -0.076, 0.585], [0, 0, 0], [0.018, 0.022, 0.018]], ...[-1, 1].flatMap((s) => eye(s * 0.078, 0.022, 0.062, 0.013, '#f0a64a')), [ball(10), W, [0, 0.02, -0.12], [-0.4, 0, 0], [0.028, 0.03, 0.075]]]);
  const upright = new THREE.Group(), hd = new THREE.Group(); upright.add(assemble([[tube([[0, 0.08, 0.24], [0, 0.22, 0.42], [0, 0.42, 0.42], [0, 0.6, 0.31], [0, 0.72, 0.33]], 0.074, 26, 14), W]])); hd.position.set(0, 0.76, 0.35); hd.add(face()); upright.add(hd); hip.add(upright);
  const out = new THREE.Group(), h2 = face(); out.add(assemble([[tube([[0, 0.05, 0.2], [0, 0.12, 0.38], [0, 0.26, 0.4], [0, 0.31, 0.3], [0, 0.28, 0.24]], 0.08, 22, 14), W]])); h2.position.set(0, 0.3, 0.36); out.add(h2); out.visible = false; hip.add(out);
  const fold = [-1, 1].map((s) => { const w = new THREE.Group(); w.position.set(s * 0.2, 0.08, 0.06); w.add(assemble([[egg(0.075, 0.17, 0.42, 0.7, 24), (x, y, z) => (z < -0.18 ? '#2f343c' : W), [0, -0.03, -0.14], [-0.24, s * -0.06, 0]]])); hip.add(w); return w; });
  const tail = new THREE.Group(); tail.position.set(0, 0.02, -0.36); tail.add(assemble([[new THREE.BoxGeometry(0.16, 0.02, 0.14), W, [0, 0, -0.05]]])); hip.add(tail);
  const legs = assemble([-1, 1].flatMap((s) => [[stick([s * 0.1, 0.22, 0], [s * 0.1, 0.02, 0.03], 0.02), '#f0a04a'], [ball(12), '#f0a04a', [s * 0.1, 0.012, 0.1], [0, 0, 0], [0.065, 0.012, 0.1]]])); g.add(legs);
  const wide = openWings(hip, [0.14, 0.12, 0.12], 1.25, 0.36, (k, f) => (f > 0.62 && k > 0.12 || k > 0.8 ? '#2f343c' : W), { fingers: 6, point: 0.6 });
  g.userData = { hip, head: hd, tail, fold, wide, legs, neckUp: upright, neckOut: out, by: 0.4, hipY: 0.4 }; return g;
}

export function crane() { // Stretch or Legs: a young sandhill crane, all neck and knees
  const g = new THREE.Group(), hip = new THREE.Group(), G = '#a9b0b4', R = '#b48a68'; hip.position.y = 0.7; g.add(hip);
  const tone = (x, y, z) => mix(G, R, streaks(x * 7, y * 7, z * 5) > 0.1 ? 0.55 : 0.12);
  hip.add(assemble([[egg(0.15, 0.16, 0.31, 0.5, 28), tone, [0, 0, 0], [-0.25, 0, 0]], [egg(0.09, 0.075, 0.2, 0.75, 18), (x, y, z) => mix('#8d9499', R, 0.3), [0, 0.03, -0.27], [0.5, 0, 0]]]));
  const headParts = [[ball(22), (x, y, z) => (y > 0.18 && z > -0.1 ? '#c8483c' : y < -0.1 ? '#e9e6de' : G), [0, 0, 0], [0, 0, 0], [0.052, 0.052, 0.066]], [cone(0.016, 0.15), '#5b5f63', [0, -0.012, 0.125], [0.06, 0, 0]], ...[-1, 1].flatMap((s) => eye(s * 0.043, 0.008, 0.032, 0.0095, '#e8a23c'))];
  const upright = new THREE.Group(), hd = new THREE.Group(); upright.add(assemble([[tube([[0, 0.06, 0.2], [0, 0.2, 0.34], [0, 0.42, 0.34], [0, 0.62, 0.3]], 0.041, 24, 12), (x, y) => mix(G, R, y < 0.25 ? 0.4 : 0.05)]])); hd.position.set(0, 0.66, 0.32); hd.add(assemble(headParts)); upright.add(hd); hip.add(upright);
  const out = new THREE.Group(); out.add(assemble([[tube([[0, 0.05, 0.2], [0, 0.09, 0.45], [0, 0.1, 0.85]], 0.04, 20, 12), G]])); const h2 = assemble(headParts); h2.position.set(0, 0.105, 0.89); out.add(h2); out.visible = false; hip.add(out);
  const fold = [-1, 1].map((s) => { const w = new THREE.Group(); w.position.set(s * 0.115, 0.05, 0.04); w.add(assemble([[egg(0.05, 0.12, 0.32, 0.65, 22), (x, y, z) => mix(tone(x, y, z), '#6f777c', z < -0.1 ? 0.5 : 0), [0, -0.01, -0.08], [-0.2, 0, 0]]])); hip.add(w); return w; });
  const legs = new THREE.Group(); legs.position.y = 0.62; legs.add(assemble([-1, 1].flatMap((s) => [[stick([s * 0.055, 0.02, 0], [s * 0.055, -0.3, -0.05], 0.014), '#4d5358'], [ball(8), '#4d5358', [s * 0.055, -0.3, -0.05], [0, 0, 0], [0.02, 0.02, 0.02]], [stick([s * 0.055, -0.3, -0.05], [s * 0.055, -0.612, 0.01], 0.011), '#4d5358'], ...[-0.5, 0, 0.5].map((a) => [stick([s * 0.055, -0.612, 0.01], [s * 0.055 + Math.sin(a) * 0.09, -0.613, 0.01 + Math.cos(a) * 0.09], 0.008), '#4d5358'])]))); g.add(legs);
  const wide = openWings(hip, [0.08, 0.1, 0.08], 0.98, 0.34, (k, f) => (f > 0.8 || k > 0.9 ? '#6a7277' : mix(G, R, f < 0.35 ? 0.3 : 0.05)), { fingers: 7, point: 0.45 });
  const tail = new THREE.Group(); hip.add(tail); g.userData = { hip, head: hd, tail, fold, wide, legs, neckUp: upright, neckOut: out, trail: true, hipY: 0.7 }; return g;
}
export function puppet() { // the glove puppet the cranes think is their mother
  const o = assemble([[new THREE.CylinderGeometry(0.075, 0.1, 0.3, 20), '#f4efe2'], [ball(20), (x, y, z) => (y > 0.3 ? '#d94f3d' : '#f7f3e8'), [0, 0.19, 0.01], [0, 0, 0], [0.085, 0.08, 0.1]], [cone(0.027, 0.17), '#3f464d', [0, 0.18, 0.17], [0.08, 0, 0]], ...[-1, 1].flatMap((s) => [[ball(10), '#1d2226', [s * 0.068, 0.205, 0.062], [0, 0, 0], [0.014, 0.014, 0.014]]]), [new THREE.TorusGeometry(0.098, 0.018, 8, 22), '#f3cf63', [0, -0.14, 0], [H, 0, 0]]]); return o;
}
