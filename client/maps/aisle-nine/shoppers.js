// The people outside Tuttle's Megamart: pills like everybody else in the game, dressed for a hot July morning.
// They look toward +z. shopper(i) is one painted piece, light enough to draw a whole line of them at once;
// Nell and Gus, who come in when the doors open, have hands that move.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { person } from '../pill-cast.js';
import { bent, dye, hash, mix, rod, turned } from '../shapes.js';

const PI = Math.PI, SKIN = ['#e3bb97', '#b98560', '#8a5a3c', '#d9a87f', '#f0cba6'], HAIR = ['#3a2a1e', '#6a4a2a', '#22201e', '#a9793f', '#8f8b84', '#d0a84a', '#9a4a2c'];
const TOPS = ['#c25a4a', '#4a86b5', '#d9b04a', '#5f9a6a', '#8a6aa5', '#d08a5a', '#6fa5a0', '#d98a9a', '#ddd6c2'], BOTTOMS = ['#4a5a78', '#b59a6a', '#6a6f78', '#7a4a3a', '#5a6f5a', '#cfc6ae'];
const INK = '#22262b', N = 20, ball = (r, w = 10, h = 7) => new THREE.SphereGeometry(r, w, h), round = (a, y, r) => [Math.sin(a) * r, y, Math.cos(a) * r];
const band = (r, y, h, up = 0.004) => turned([[r - 0.002, y], [r + up, y + 0.003], [r + up, y + h - 0.003], [r - 0.002, y + h]], N);
const merged = (P) => { const g = mergeGeometries(P, false); for (const q of P) q.dispose(); return g; };
const SHADOW = (r, on) => dye(new THREE.RingGeometry(0.05, r + 0.2, 20, 3), (x, y) => mix(on, '#1c1f24', 0.42 * Math.max(0, 1 - Math.max(0, Math.hypot(x, y) - r * 0.7) / (r * 0.3 + 0.2))), [0, 0.006, 0], [-PI / 2, 0, 0]);

// Somebody in the line. Everything about them depends on i; ground: the color of what they stand on
export function shopper(i, ground) {
  const h = (k) => hash(i * 7.3 + k * 1.9), any = (list, k) => list[Math.floor(h(k) * list.length)], kid = i % 7 === 4, R = kid ? 0.2 : 0.235 + h(1) * 0.02, tall = kid ? 1.06 + h(2) * 0.12 : 1.5 + h(2) * 0.2, F = tall - R - 0.02;
  const skin = any(SKIN, 3), hair = any(kid ? HAIR.filter((c) => c !== '#8f8b84') : HAIR, 4), top = TOPS[(i * 4 + Math.floor(i / 9)) % 9], low = any(BOTTOMS, 5), light = mix(top, '#fff6e2', 0.62), dark = mix(top, INK, 0.3), waist = kid ? 0.4 : 0.6, neck = F - R * 0.8, P = [], put = (...a) => P.push(dye(...a));
  put(turned([[R, neck - 0.04], [R, F], ...[0.35, 0.7, 1.05, 1.32].map((a) => [Math.cos(a) * R, F + Math.sin(a) * R]), [0.0001, F + R]], N), skin); P.push(SHADOW(R, ground));
  // trousers, shorts, a skirt, or a summer dress that's one with the top
  const wear = kid ? 1 : i % 4, dress = wear === 3, leg = mix(skin, INK, 0.05);
  if (wear === 0) { put(turned([[0.03, 0.004], [R - 0.05, 0.01], [R - 0.012, 0.05], [R + 0.008, 0.14], [R + 0.01, waist]], N), low); put(band(R - 0.004, 0.03, 0.045, 0.012), mix(low, INK, 0.35)); }
  else {
    const hem = wear === 1 ? waist - 0.26 : 0.2, wide = wear === 1 ? 0.012 : 0.062;
    put(turned([[0.03, 0.004], [R - 0.06, 0.01], [R - 0.016, 0.05], [R - 0.004, 0.13], [R - 0.004, hem + 0.05]], N), leg); put(band(R - 0.012, 0.018, 0.05, 0.016), any(['#e0e0d8', '#7a4a3a', '#c25a4a', '#4a5a78'], 6));
    put(turned([[R - 0.004, hem + 0.02], [R + wide - 0.006, hem], [R + wide, hem + 0.008], [R + wide * 0.55 + 0.008, (hem + waist) / 2], [R + 0.01, waist]], N), dress ? top : low); if (wear > 1) put(band(R + wide - 0.004, hem + 0.03, 0.03), dress ? light : mix(low, '#fff6e2', 0.4));
  }
  // the top: plain, with stripes, with a panel down the front or with a collar
  put(turned([[R + 0.008, waist - 0.035], [R + 0.02, waist - 0.03], [R + 0.021, neck - 0.07], [R + 0.016, neck - 0.02], [R - 0.004, neck]], N), top); const kind = Math.floor(h(7) * 4);
  if (dress) put(band(R + 0.02, waist - 0.02, 0.04, 0.006), dark);
  if (kind === 0 || kid) for (let k = 0; k < 3; k++) put(band(R + 0.02, waist + 0.05 + k * (neck - waist - 0.1) / 3, (neck - waist) / 8, 0.003), light);
  else if (kind === 1) { put(new THREE.BoxGeometry(0.02, neck - waist - 0.02, 0.012), dark, [0, (neck + waist) / 2, R + 0.021]); for (let k = 0; k < 4; k++) put(ball(0.013, 8, 5), light, [0, waist + 0.06 + k * 0.09, R + 0.028], [0, 0, 0], [1, 1, 0.6]); }
  else if (kind === 2) put(band(R + 0.02, waist + (neck - waist) * 0.45, (neck - waist) * 0.22, 0.003), light);
  if (kind === 1 || kind === 3) for (const s of [-1, 1]) put(new THREE.BoxGeometry(0.1, 0.05, 0.014), kind === 3 ? dark : light, round(s * 0.24, neck - 0.025, R + 0.018), [0.15, s * 0.24, s * 0.55]);
  // the face
  const shades = !kid && h(8) < 0.34;
  for (const s of [-1, 1]) {
    if (shades) put(ball(0.05, 12, 7), '#2a2d36', round(s * 0.36, F + 0.045, R - 0.004), [0, s * 0.36, 0], [1.05, 0.8, 0.3]); else put(ball(0.021, 9, 7), INK, round(s * 0.33, F + 0.04, R - 0.006), [0, s * 0.33, 0], [0.9, 1.25, 0.6]);
    put(ball(0.028, 9, 6), mix(skin, '#d8604a', 0.42), round(s * 0.62, F - 0.035, R - 0.003), [0, s * 0.62, 0], [1, 0.7, 0.3]);
  }
  if (shades) { put(new THREE.BoxGeometry(0.07, 0.011, 0.01), '#2a2d36', [0, F + 0.055, R + 0.006]); }
  put(ball(0.024, 9, 6), mix(skin, '#c96a4e', 0.3), [0, F - 0.01, R + 0.004]); put(new THREE.TorusGeometry(0.038, 0.0075, 5, 11, PI * 0.8), '#8c3f35', [0, F - 0.062, R + 0.001], [0, 0, PI * 1.1]);
  if (!kid && wear < 2 && h(9) < 0.3) for (const s of [-1, 1]) put(ball(0.038, 10, 6), hair, [s * 0.032, F - 0.045, R + 0.004], [0, 0, s * -0.35], [1.25, 0.5, 0.5]);
  // hair, and something against the sun
  put(new THREE.SphereGeometry(R + 0.018, N, 7, 0, PI * 2, 0, 1.24), hair, [0, F + 0.018, -0.016], [-0.34, 0, 0]);
  if (wear > 1) { // from ear to ear, round the back, up under the hair on top
    const w = R + 0.02, open = 1.15, up = (y) => Math.sqrt(w * w - y * y); put(new THREE.LatheGeometry([[R - 0.01, -0.17], [w + 0.014, -0.14], [w + 0.02, -0.06], [w + 0.006, 0], [up(0.08), 0.08], [up(0.15) - 0.004, 0.15]].map((p) => new THREE.Vector2(...p)), 16, open, PI * 2 - open * 2), hair, [0, F, 0]);
    for (const s of [-1, 1]) put(bent([[-0.15, w - 0.002], [-0.06, w + 0.002], [0.02, w - 0.004], [0.09, up(0.09) - 0.008], [0.15, up(0.15) - 0.012]].map(([y, r]) => round(s * open, F + y, r)), 0.025, 10, 8), hair); put(ball(0.026, 9, 6), hair, round(-open, F - 0.15, w - 0.002)); put(ball(0.026, 9, 6), hair, round(open, F - 0.15, w - 0.002));
  }
  const hat = i % 5;
  if (hat === 1 || (hat === 3 && wear > 1)) { const y = F + 0.075, straw = any(['#e0c890', '#d8b878', '#e6dcc0'], 10); put(turned([[R - 0.03, y], [0.4, y - 0.022], [0.405, y - 0.012], [R + 0.03, y + 0.022], [R + 0.02, y + 0.13], [R - 0.05, y + 0.2], [0.09, y + 0.222], [0.0001, y + 0.225]], 26), straw); put(turned([[R + 0.026, y + 0.026], [R + 0.034, y + 0.03], [R + 0.03, y + 0.07], [R + 0.02, y + 0.072]], 26), top); }
  else if (hat < 3 && wear < 2) { const c = TOPS[(i * 5 + 3) % 8]; put(new THREE.SphereGeometry(R + 0.028, N, 7, 0, PI * 2, 0, 1.3), c, [0, F + 0.035, -0.008], [-0.12, 0, 0]); put(ball(0.018, 8, 5), light, [0, F + R + 0.068, -0.036]); put(new THREE.CylinderGeometry(0.165, 0.165, 0.014, 18, 1, false, -PI / 2, PI), mix(c, INK, 0.25), [0, F + 0.075, R - 0.006], [0.2, 0, 0], [1, 1, 0.95]); }
  // two hands, and what's in one of them
  const reach = R + 0.03, hy = waist + 0.06, held = kid ? 0 : 1 + Math.floor(h(11) * 5), at = held === 1 || held === 3 || held === 5 ? round(0.62, hy + 0.12, reach + 0.012) : round(1.25, hy, reach);
  put(ball(0.046, 11, 7), skin, round(-1.15, hy, reach), [0, -1.15, 0], [0.95, 1.1, 0.62]); put(ball(0.046, 11, 7), skin, at, [0, held % 2 ? 0.62 : 1.25, 0], [0.95, 1.1, 0.8]);
  const [ax, ay, az] = at;
  if (kid) { put(rod([ax, ay, az], [ax + 0.05, 1.86, az - 0.03], 0.0035, 0.0035, 5), '#e8e4d8'); put(ball(0.15, 18, 12), top, [ax + 0.05, 2.03, az - 0.03], [0, 0, 0], [1, 1.18, 1]); put(new THREE.ConeGeometry(0.022, 0.035, 9), dark, [ax + 0.05, 1.848, az - 0.03]); }
  else if (held === 1) { put(rod([ax, ay - 0.05, az + 0.035], [ax, ay + 0.12, az + 0.035], 0.008, 0.008, 7), '#c79f6b'); put(new THREE.CylinderGeometry(0.105, 0.105, 0.008, 20), light, [ax, ay + 0.2, az + 0.035], [PI / 2 - 0.15, 0, 0]); } // a paper fan
  else if (held === 2 || held === 4) { // a bag for later
    const bag = any(['#e6dcc0', '#c79f6b', '#5f9a6a', '#4a86b5'], 12), bx = ax + 0.035, by = ay - 0.29; put(new THREE.BoxGeometry(0.1, 0.25, 0.27), bag, [bx, by, az]); put(new THREE.BoxGeometry(0.103, 0.05, 0.273), mix(bag, INK, 0.2), [bx, by + 0.05, az]);
    for (const s of [-1, 1]) put(bent([[bx + s * 0.035, by + 0.12, az - 0.07], [bx + s * 0.02, ay - 0.06, az - 0.045], [bx, ay - 0.015, az], [bx + s * 0.02, ay - 0.06, az + 0.045], [bx + s * 0.035, by + 0.12, az + 0.07]], 0.007, 12, 5), mix(bag, INK, 0.35));
  }
  else if (held === 3) { put(new THREE.CylinderGeometry(0.036, 0.028, 0.1, 14), '#ece7da', [ax, ay + 0.045, az + 0.04]); put(rod([ax, ay + 0.06, az + 0.04], [ax + 0.02, ay + 0.17, az + 0.04], 0.0045, 0.0045, 6), '#c9483c'); put(band(0.034, 0, 0.03, 0.003), top, [ax, ay + 0.02, az + 0.04]); } // something cold
  else { // the paper
    const lay = (w, ht, d, c, x, y, z) => put(new THREE.BoxGeometry(w, ht, d).translate(x, y, z), c, [ax - 0.05, ay + 0.06, az + 0.05], [-0.32, 0.35, 0]); lay(0.21, 0.27, 0.016, '#dad5c6', 0, 0, 0);
    for (const [w, ht, x, y] of [[0.17, 0.028, 0, 0.1], [0.075, 0.07, -0.047, 0.035], [0.075, 0.008, 0.047, 0.062], [0.075, 0.008, 0.047, 0.036], [0.075, 0.008, 0.047, 0.01], [0.17, 0.008, 0, -0.028], [0.17, 0.008, 0, -0.054], [0.13, 0.008, -0.02, -0.08]]) lay(w, ht, 0.004, ht > 0.02 ? '#6f6c66' : '#9a968a', x, y, 0.0085);
  }
  return merged(P);
}

// Everybody but Nell in one piece: show(n) draws the first n of them. at(i): [x, z, turn, size]
export function crowd(n, at, ground, material) {
  const P = [], ends = [0], m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) { const [x, z, turn, size = 1] = at(i), g = shopper(i, ground); g.applyMatrix4(m.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(up, turn), new THREE.Vector3(size, size, size))); P.push(g); ends.push(ends[i] + g.index.count); }
  const o = new THREE.Mesh(merged(P), material); o.show = (k) => { const e = ends[Math.max(0, Math.min(n, k))]; o.visible = e > 0; o.geometry.setDrawRange(0, e); };
  o.show(0); return o;
}

const kit = (material) => ({
  group: (at, parent, ry = 0) => { const g = new THREE.Group(); g.position.set(...at); g.rotation.y = ry; parent.add(g); return g; },
  painted: (P) => new THREE.Mesh(merged(P.map(([g, c, p, r, s]) => dye(g, c, p, r, s))), material),
  keep: (o) => { o.userData.keep = true; return o; }, deaf: (o) => { o.traverse((c) => { c.raycast = () => {}; }); return o; },
});
const part = (pts, open, seg = 24) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), seg, open, PI * 2 - open * 2); // all the way round, but for a gap in front
const front = (pts, half, seg = 18) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), seg, -half, half * 2); // only the front
const soft = (r) => { // a shadow with a soft edge, on any floor
  const g = new THREE.RingGeometry(0.02, r + 0.22, 28, 4), p = g.attributes.position, c = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) c[i * 4 + 3] = 0.36 * Math.max(0, 1 - Math.max(0, Math.hypot(p.getX(i), p.getY(i)) - r * 0.6) / (r * 0.4 + 0.22));
  g.setAttribute('color', new THREE.BufferAttribute(c, 4)); const o = new THREE.Mesh(g.rotateX(-PI / 2), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })); o.position.y = 0.012; o.renderOrder = 1; return o;
};
// Where somebody is on their way through [[second, x, z], …], and which way they look
function along(path, t, still) {
  let k = 0; while (k < path.length - 1 && t >= path[k + 1][0]) k++;
  const a = path[k], b = path[k + 1]; if (!b || t <= a[0]) return { x: a[1], z: a[2], turn: still, going: false };
  const f = (t - a[0]) / (b[0] - a[0]); return { x: a[1] + (b[1] - a[1]) * f, z: a[2] + (b[2] - a[2]) * f, turn: Math.hypot(b[1] - a[1], b[2] - a[2]) > 0.01 ? Math.atan2(b[1] - a[1], b[2] - a[2]) : still, going: true };
}

// Nell's lawn chair: aluminum tube with webbing, looking toward +z
export function lawnChair() {
  const P = [], put = (...a) => P.push(dye(...a)), TUBE = '#a4a8aa', A = '#2f8f57', B = '#e4ddc8', loop = (pts, r = 0.0125) => put(bent(pts, r, 26, 8), TUBE), W = 0.25;
  for (const s of [-1, 1]) { loop([[s * W, 0.012, 0.25], [s * W, 0.014, 0.05], [s * W, 0.2, -0.03], [s * W, 0.4, -0.2], [s * W, 0.62, -0.27], [s * W, 0.93, -0.36]]); loop([[s * (W + 0.018), 0.012, -0.27], [s * (W + 0.018), 0.2, 0.02], [s * (W + 0.018), 0.41, 0.22], [s * (W + 0.018), 0.6, 0.23], [s * (W + 0.018), 0.625, 0.12], [s * (W + 0.018), 0.63, -0.26]]); put(new THREE.CapsuleGeometry(0.022, 0.24, 5, 10), '#7a5a38', [s * (W + 0.018), 0.64, 0.0], [PI / 2, 0, 0], [1.25, 1, 0.6]); put(rod([s * W, 0.42, -0.2], [s * W, 0.415, 0.235], 0.0125), TUBE); }
  for (const [y, z] of [[0.012, 0.25], [0.415, 0.235], [0.42, -0.2], [0.93, -0.36]]) put(rod([-W, y, z], [W, y, z], 0.0125), TUBE); put(rod([-W - 0.018, 0.012, -0.27], [W + 0.018, 0.012, -0.27], 0.0125), TUBE);
  const strip = (w, l, c, pos, rot) => put(new THREE.BoxGeometry(w, 0.006, l), c, pos, rot), lean = Math.atan2(0.51, -0.16), up = (t) => [0.42 + 0.51 * t, -0.2 - 0.16 * t];
  for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.092, [y, z] = up(0.5); strip(0.066, 0.435, i % 2 ? B : A, [x, 0.4315, 0.017]); strip(0.066, 0.52, i % 2 ? B : A, [x, y + 0.004, z + 0.0125], [-lean, 0, 0]); }
  for (let i = 0; i < 4; i++) strip(0.5, 0.062, i % 2 ? A : B, [0, 0.4355, -0.14 + i * 0.1]); for (let i = 0; i < 4; i++) { const [y, z] = up(0.2 + i * 0.21); strip(0.5, 0.062, i % 2 ? A : B, [0, y + 0.0055, z + 0.017], [-lean, 0, 0]); }
  return merged(P);
}

// Nell: first in the line, with her tea. Gus: over by his car, in the apron he's worn for forty years.
// act(t, el, dt): t is the time; el is the seconds since the first sale (null until then)
export function nellAndGus(parent, material) {
  const K = kit(material), R = 0.232, F = 1.52 - R - 0.02;
  const nell = person(K, parent, [11, 0, 21.75], PI, { r: R, tall: 1.52, skin: '#e8c0a0', top: '#ece2cc', bottom: '#5d5f8c', trim: '#ece2cc', hair: '#d8d4ca', hairStyle: 'bun', glasses: '#a8843c', extra: [
    [turned([[R + 0.006, 0.2], [R + 0.075, 0.17], [R + 0.08, 0.18], [R + 0.048, 0.42], [R + 0.026, 0.62]], 30), '#5d5f8c'], [turned([[R + 0.076, 0.205], [R + 0.079, 0.207], [R + 0.073, 0.24], [R + 0.07, 0.242]], 30), '#8f91b8'],
    [part([[R + 0.02, 0.56], [R + 0.038, 0.562], [R + 0.036, F - 0.26], [R + 0.028, F - 0.21], [R + 0.006, F - 0.195]], 0.34, 30), '#b5628a'], ...[-1, 1].map((s) => [new THREE.CapsuleGeometry(0.012, F - 0.8, 4, 8), '#944a70', [Math.sin(s * 0.34) * (R + 0.031), (F - 0.21 + 0.56) / 2, Math.cos(s * 0.34) * (R + 0.031)]]),
    ...[0.68, 0.82, 0.96].map((y) => [ball(0.012, 9, 6), '#f4eee0', [Math.sin(0.4) * (R + 0.038), y, Math.cos(0.4) * (R + 0.038)]]), ...Array.from({ length: 13 }, (_, i) => { const a = (i - 6) * 0.13; return [ball(0.0135, 8, 6), '#efe6d2', [Math.sin(a) * (R + 0.024), F - 0.215 - 0.035 * Math.cos(a * 1.9), Math.cos(a) * (R + 0.024)]]; }),
  ] });
  // her flask, with the cup for a lid
  nell.hands[0].hold.add(K.painted([[turned([[0.0001, -0.12], [0.036, -0.12], [0.04, -0.112], [0.04, 0.07], [0.03, 0.09]], 20), '#a8483e'], ...[-0.09, -0.035, 0.02].map((y) => [turned([[0.0398, y], [0.0408, y + 0.001], [0.0408, y + 0.014], [0.0398, y + 0.015]], 20), '#d8c48a']), [turned([[0.034, 0.075], [0.037, 0.078], [0.034, 0.135], [0.03, 0.14], [0.0001, 0.141]], 20), '#d5d6d0'], [new THREE.TorusGeometry(0.024, 0.005, 6, 14), '#c3c5bf', [0.04, 0.108, 0], [0, 0, 0]]])); nell.hands[0].hold.children[0].raycast = () => {};
  const Q = 0.245, G = 1.66 - Q - 0.02, APRON = '#2f7d4f', DEEP = '#256440';
  const gus = person(K, parent, [12.2, 0, 32.6], PI, { r: Q, tall: 1.66, skin: '#dfac86', top: '#e8e2d2', bottom: '#4a4f5c', trim: '#e8e2d2', hair: '#d9d6cf', moustache: '#d9d6cf', extra: [
    [front([[Q + 0.02, 0.24], [Q + 0.034, 0.242], [Q + 0.034, 0.74], [Q + 0.02, 0.745]], 1.3, 22), APRON], [front([[Q + 0.02, 0.74], [Q + 0.034, 0.742], [Q + 0.034, G - 0.3], [Q + 0.02, G - 0.295]], 0.62, 14), APRON],
    [turned([[Q + 0.02, 0.72], [Q + 0.041, 0.722], [Q + 0.041, 0.758], [Q + 0.02, 0.76]], 34), DEEP], [front([[Q + 0.03, 0.42], [Q + 0.042, 0.422], [Q + 0.042, 0.6], [Q + 0.03, 0.602]], 0.55, 12), DEEP],
    ...[-1, 1].map((s) => [bent([[Math.sin(s * 0.52) * (Q + 0.034), G - 0.31, Math.cos(s * 0.52) * (Q + 0.034)], [Math.sin(s * 0.72) * (Q + 0.03), G - 0.24, Math.cos(s * 0.72) * (Q + 0.03)], [Math.sin(s * 1.5) * (Q + 0.026), G - 0.19, Math.cos(s * 1.5) * (Q + 0.026)], [Math.sin(s * 2.7) * (Q + 0.024), G - 0.185, Math.cos(s * 2.7) * (Q + 0.024)]], 0.011, 14, 7), DEEP]),
    ...[-1, 1].map((s) => [new THREE.ConeGeometry(0.036, 0.075, 12), '#c9483c', [s * 0.036, G - 0.195, Q + 0.034], [0, 0, s * PI / 2], [1, 1, 0.5]]), [ball(0.017, 10, 7), '#a83a30', [0, G - 0.195, Q + 0.04]],
    [new THREE.BoxGeometry(0.1, 0.045, 0.01), '#f2ecdc', [Math.sin(0.3) * (Q + 0.038), G - 0.38, Math.cos(0.3) * (Q + 0.038)], [0, 0.3, 0]], [new THREE.BoxGeometry(0.07, 0.012, 0.012), '#c9483c', [Math.sin(0.3) * (Q + 0.039), G - 0.38, Math.cos(0.3) * (Q + 0.039)], [0, 0.3, 0]],
    ...[-1, 1].map((s) => [ball(0.03, 10, 6), '#d9d6cf', [s * 0.078, G + 0.095, Q * 0.965], [0, s * 0.3, s * -0.16], [1.15, 0.36, 0.5]]),
  ] });
  const hanky = K.painted([[new THREE.BoxGeometry(0.1, 0.1, 0.012), '#f2ecdc', [0, 0.03, 0.015], [0.1, 0, 0.5]], [new THREE.BoxGeometry(0.07, 0.07, 0.014), '#cfdbe6', [0, 0.03, 0.016], [0.1, 0, 0.5]]]); hanky.raycast = () => {}; hanky.visible = false; gus.hands[1].hold.add(hanky);
  for (const [g, r] of [[nell, R], [gus, Q]]) g.add(soft(r));
  const WALK = { nell: [[3, 11, 21.75], [6.4, 10.5, 18.55]], gus: [[1.7, 12.2, 32.6], [5.2, 11.3, 23.1], [5.6, 11.25, 22.4], [7.7, 11.75, 18.9]] }, turnTo = (g, to, k) => { let d = (to - g.rotation.y) % (PI * 2); if (d > PI) d -= PI * 2; if (d < -PI) d += PI * 2; g.rotation.y += d * k; };
  for (const g of [nell, gus]) g.traverse((o) => { o.userData.keep = true; });
  return { nell, gus, act(t, el, dt) {
    const k = 1 - Math.exp(-7 * dt), e = el ?? -1, hop = (going, rate) => (going ? Math.abs(Math.sin(t * rate)) * 0.035 : 0);
    const a = along(WALK.nell, e, PI), b = along(WALK.gus, e, e > 7 ? PI + 0.45 : PI);
    nell.position.set(a.x, hop(a.going, 6.5), a.z); turnTo(nell, a.turn, el === null || dt > 0.5 ? 1 : k); gus.position.set(b.x, hop(b.going, 8.5), b.z); turnTo(gus, b.turn, el === null || dt > 0.5 ? 1 : k);
    const hi = el === null ? (t % 19) < 2.6 : e < 2.6 || (e > 6.6 && e < 10); nell.wave(t, hi); nell.lift(0, 0.55, -0.12, 1.15); // (the flask stays in the other hand)
    const dab = e > 8.6 && (e % 4.4) > 1.4; gus.wave(t, !dab && (el === null ? ((t + 9) % 23) < 2.2 : e < 1.5)); hanky.visible = e > 8.2; if (e > 8.2) gus.lift(1, dab ? 2.35 : 0.9, dab ? -0.18 + Math.sin(t * 7) * 0.05 : 0.1, dab ? 1.7 : 1.1);
  } };
}
