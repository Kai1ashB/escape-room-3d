// The Larkspur Islands, seen through the front left door once the crew's work is done: a landing with stairs, the
// apron, a low terminal with a coral roof, palms, a beach and the sea, and somebody from the ground crew who waves.
// The group's origin is the middle of the door's sill, on the cabin wall: -x leads out, -z to the nose.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { person } from '../pill-cast.js';
import { bent, dye, hash, leaf, mix, rod, turned } from '../shapes.js';
import { SKY, DEEP, SUN, CORAL, CLOUD, INK, rng } from './textures.js';

const H = Math.PI / 2, TAU = Math.PI * 2, GROUND = -2.4, FAR = 60, UP = 40, DOWN = -9, EYE = 1.55, SAND = '#f3dfa8', BAGS = ['#ff7f6b', '#5fb4ee', '#ffd23f', '#4cc38a', '#8a6fc0', '#2d7fc9'];
const box = (x0, x1, y0, y1, z0, z1) => new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
const merged = (P) => { const g = mergeGeometries(P, false); for (const q of P) q.dispose(); return g; };
const ease = (k) => { const q = Math.min(1, Math.max(0, k)); return q * q * (3 - 2 * q); };

// ---------- Pictures ----------
const puff = (c, x, y, s, a) => { c.fillStyle = `rgba(255,255,255,${a})`; for (const [dx, dy, r] of [[0, 0, 1], [0.95, 0.12, 0.78], [-0.9, 0.16, 0.74], [0.4, -0.45, 0.72], [-0.38, -0.36, 0.62], [1.6, 0.32, 0.48], [-1.55, 0.34, 0.46]]) { c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, 7); c.fill(); } c.fillStyle = `rgba(214,232,246,${a * 0.75})`; c.fillRect(x - 2.1 * s, y + 0.62 * s, 4.2 * s, 0.4 * s); };
function drawSky(c, w, h) { // half a turn of sky and sea: the horizon at eye height
  const line = ((UP - EYE) / (UP - DOWN)) * h, r = rng(21), sky = c.createLinearGradient(0, 0, 0, line); sky.addColorStop(0, '#3d9ae6'); sky.addColorStop(0.62, '#86c9f5'); sky.addColorStop(1, '#d6effc'); c.fillStyle = sky; c.fillRect(0, 0, w, line);
  for (let i = 0; i < 13; i++) puff(c, (i + 0.2 + r() * 0.6) * (w / 13), line * (0.36 + r() * 0.42), h * (0.018 + r() * 0.024), 0.85);
  // islands over there
  for (const [x, a, b, color] of [[0.2, 0.09, 0.05, '#7fb6a8'], [0.28, 0.06, 0.034, '#6aa892'], [0.7, 0.1, 0.042, '#7fb6a8'], [0.86, 0.05, 0.03, '#6aa892']]) { c.fillStyle = color; c.beginPath(); c.moveTo(w * (x - a), line + 1); c.bezierCurveTo(w * (x - a * 0.5), line - h * b * 1.1, w * (x - a * 0.1), line - h * b * 1.5, w * (x + a * 0.2), line - h * b * 0.8); c.quadraticCurveTo(w * (x + a * 0.6), line - h * b * 0.9, w * (x + a), line + 1); c.fill(); }
  const sea = c.createLinearGradient(0, line, 0, h); sea.addColorStop(0, '#2a9fc4'); sea.addColorStop(0.35, '#3fc4cc'); sea.addColorStop(1, '#8fe6d6'); c.fillStyle = sea; c.fillRect(0, line, w, h - line);
  c.fillStyle = 'rgba(255,255,255,0.4)'; for (let i = 0; i < 170; i++) { const k = r(); c.fillRect(r() * w, line + 3 + k * k * h * 0.075, 5 + r() * 22, 1.5); }
  for (const [x, s] of [[0.42, 0.028], [0.57, 0.02]]) { const px = w * x, py = line + h * 0.008; c.fillStyle = CLOUD; c.beginPath(); c.moveTo(px, py - h * s * 1.5); c.lineTo(px, py); c.lineTo(px + h * s * 0.8, py); c.fill(); c.fillStyle = CORAL; c.beginPath(); c.moveTo(px - h * s * 0.12, py - h * s * 1.2); c.lineTo(px - h * s * 0.12, py); c.lineTo(px - h * s * 0.6, py); c.fill(); c.fillStyle = '#7a4a2a'; c.fillRect(px - h * s * 0.7, py, h * s * 1.6, h * s * 0.2); }
}
function drawApron(c, w, h) { // from the airplane (right) to the beach (left); 60 m by 80 m
  const px = w / 60, py = h / 80, r = rng(5), X = (x) => w - x * px, Y = (z) => h / 2 + z * py;
  c.fillStyle = '#a7adb1'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { c.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(40,50,60,0.05)'; c.fillRect(r() * w, r() * h, 3, 3); }
  c.strokeStyle = 'rgba(70,80,88,0.28)'; c.lineWidth = 1.5; for (let x = 6; x < 32; x += 6) { c.beginPath(); c.moveTo(X(x), 0); c.lineTo(X(x), h); c.stroke(); } for (let z = -36; z < 40; z += 6) { c.beginPath(); c.moveTo(X(0), Y(z)); c.lineTo(X(31), Y(z)); c.stroke(); }
  c.strokeStyle = SUN; c.lineWidth = 0.22 * px; c.beginPath(); c.moveTo(X(12), 0); c.lineTo(X(12), Y(-14)); c.quadraticCurveTo(X(12), Y(2), X(12), h); c.stroke(); c.strokeStyle = '#eef2f4'; c.lineWidth = 0.18 * px; for (const x of [17, 21.5]) { c.beginPath(); c.moveTo(X(x), 0); c.lineTo(X(x), h); c.stroke(); }
  c.fillStyle = '#eef2f4'; for (let i = 0; i < 9; i++) c.fillRect(X(21.2), Y(-5.4 + i * 0.9), 3.9 * px, 0.5 * py); // a crossing, straight to the terminal's door
  c.fillStyle = '#d8cdb4'; c.fillRect(X(33), 0, 5 * px, h); c.fillStyle = '#7cbf62'; c.fillRect(X(47), 0, 14 * px, h); for (let i = 0; i < 900; i++) { c.fillStyle = r() > 0.5 ? 'rgba(255,255,210,0.14)' : 'rgba(40,110,50,0.16)'; c.fillRect(X(47) + r() * 14 * px, r() * h, 4, 3); }
  c.fillStyle = SAND; c.fillRect(0, 0, X(46), h); for (let i = 0; i < 700; i++) { c.fillStyle = 'rgba(190,150,80,0.16)'; c.fillRect(r() * X(46), r() * h, 3, 2); }
}
const drawName = (c, w, h) => { c.fillStyle = DEEP; c.fillRect(0, 0, w, h); c.fillStyle = SUN; c.fillRect(0, h * 0.88, w, h * 0.12); c.fillStyle = CLOUD; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${Math.round(h * 0.56)}px 'Outfit', 'Trebuchet MS', sans-serif`; c.fillText('LARKSPUR ISLANDS', w / 2, h * 0.47, w * 0.93); };
const drawGlow = (c, w, h) => { c.fillStyle = '#000000'; c.fillRect(0, 0, w, h); c.filter = `blur(${Math.round(w * 0.022)}px)`; c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(w * 0.05, h * 0.3); c.lineTo(w * 0.93, h * 0.12); c.lineTo(w * 0.93, h * 0.88); c.lineTo(w * 0.05, h * 0.7); c.fill(); c.filter = 'none'; }; // white where the carpet gets brighter

// ---------- Things ----------
function palm(P, x, z, tall, seed) {
  const h = (k) => hash(seed * 3.7 + k), a = h(1) * TAU, off = 0.5 + h(2) * 0.9, tip = [x + Math.cos(a) * off, GROUND + tall, z + Math.sin(a) * off], at = [[x, GROUND - 0.1, z], [x + Math.cos(a) * off * 0.25, GROUND + tall * 0.4, z + Math.sin(a) * off * 0.25], [x + Math.cos(a) * off * 0.66, GROUND + tall * 0.75, z + Math.sin(a) * off * 0.66], tip];
  P.push(dye(bent(at, 0.15, 26, 10), (px, py) => mix('#8d6b45', '#b8935f', 0.5 + 0.5 * Math.sin(py * 11)))); P.push(dye(turned([[0.17, -0.1], [0.24, 0], [0.2, 0.2], [0.05, 0.34]], 12), '#8fae4a', tip));
  for (let i = 0; i < 13; i++) { const low = i % 2, b = (i / 13) * TAU + h(3), l = 2.3 + h(i + 5) * 0.6; P.push(dye(leaf(0.62, l, low ? 1.7 : 0.95, 7), (px, py, pz) => mix('#2f7f3c', '#8fc85a', Math.min(1, pz / l) * 0.75 + Math.abs(px) * 0.3), [tip[0], tip[1] + 0.16, tip[2]], [low ? 0.05 : -0.42, b, 0])); }
  for (let i = 0; i < 3; i++) P.push(dye(new THREE.SphereGeometry(0.12, 12, 9), '#7a5230', [tip[0] + Math.cos(i * 2.1 + seed) * 0.21, tip[1] - 0.08, tip[2] + Math.sin(i * 2.1 + seed) * 0.21]));
}
function terminal(P, x, z) { // a long low house with a veranda, its front to +x
  const W = 13, put = (g, c) => P.push(dye(g, c, [x, GROUND, z])), wall = '#fbeecb', post = '#ffffff';
  put(box(-7, 0, 0, 4.3, -W, W), wall); put(box(-0.02, 0.06, 0, 0.7, -W, W), '#e8c98a'); put(box(0, 2.6, 0, 0.14, -W, W), '#d9c49a');
  for (let i = 0; i <= 8; i++) { const q = -W + 0.25 + (i * (2 * W - 0.5)) / 8; put(new THREE.CylinderGeometry(0.13, 0.15, 3.1, 14).translate(2.35, 1.69, q), post); }
  put(box(2.2, 2.5, 3.2, 3.5, -W, W), post);
  { const a = Math.atan2(0.95, 2.75), g = new THREE.BoxGeometry(2.95, 0.12, 2 * W + 0.7).rotateZ(-a); put(g.translate(1.3, 3.9, 0), CORAL); } // the veranda's roof
  { const s = new THREE.Shape(); s.moveTo(-7.7, 0); s.lineTo(0.7, 0); s.lineTo(-3.5, 2.5); const g = new THREE.ExtrudeGeometry(s, { depth: 2 * W + 1, bevelEnabled: false }).translate(0, 4.25, -W - 0.5); put(g, (px, py) => mix('#e8654f', CORAL, Math.min(1, (py - 4.2) / 2))); for (let i = 1; i < 6; i++) { const k = i / 6; put(box(0, 0.05, 0, 0.05, -W - 0.5, W + 0.5).translate(0.7 - 4.2 * k, 4.27 + 2.5 * k, 0), '#c94f3c'); } }
  for (let i = 0; i < 8; i++) { const q = -W + 1.85 + i * 3.18; if (i === 3 || i === 4) continue; put(box(0, 0.08, 0.95, 2.75, q - 0.95, q + 0.95), post); put(box(0.05, 0.1, 1.05, 2.65, q - 0.85, q + 0.85), '#5fa9d8'); put(box(0.09, 0.12, 1.05, 2.65, q - 0.03, q + 0.03), post); put(box(0.09, 0.12, 1.82, 1.88, q - 0.85, q + 0.85), post); }
  put(box(0, 0.1, 0, 2.95, -1.75, 1.75), post); for (const s of [-1, 1]) { put(box(0.06, 0.13, 0.1, 2.8, s * 0.82 - 0.74, s * 0.82 + 0.74), '#4a93c6'); put(box(0.12, 0.17, 1.1, 1.5, s * 0.14 - 0.04, s * 0.14 + 0.04), SUN); }
  for (const q of [-9.5, 9.5]) { put(turned([[0.0001, 0], [0.5, 0], [0.62, 0.55], [0.68, 0.6], [0.6, 0.62], [0.55, 0.56], [0.0001, 0.56]], 18).translate(3.4, 0, q), '#c96a4a'); for (let i = 0; i < 9; i++) P.push(dye(leaf(0.2, 0.8, 0.35, 4), i % 3 ? '#4f9e4c' : '#ff9a7a', [x + 3.4, GROUND + 0.55, z + q], [-0.7 + (i % 3) * 0.25, i * 0.7, 0])); }
}
function cart(P, x, z, n) { // a luggage cart: a flat bed on four wheels, a shelf's worth of bags, a rail at each end
  const put = (g, c) => P.push(dye(g, c, [x, GROUND, z])), h = (k) => hash(n * 9.1 + k);
  put(box(-0.75, 0.75, 0.42, 0.5, -1.25, 1.25), '#66727d'); for (const s of [-1, 1]) { for (const q of [-0.8, 0.8]) put(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 18).rotateZ(H).translate(s * 0.66, 0.22, q), '#2b3138'); put(rod([-0.7, 0.5, s * 1.2], [-0.7, 1.7, s * 1.2], 0.03), '#e9edf0'); put(rod([0.7, 0.5, s * 1.2], [0.7, 1.7, s * 1.2], 0.03), '#e9edf0'); put(rod([-0.73, 1.7, s * 1.2], [0.73, 1.7, s * 1.2], 0.03), '#e9edf0'); }
  put(box(-0.8, 0.8, 1.7, 1.76, -1.3, 1.3), '#5fb4ee'); put(rod([0, 0.44, 1.25], [0, 0.3, 1.95], 0.025), '#66727d');
  let q = -1.05; for (let i = 0; i < 5; i++) { const d = 0.3 + h(i) * 0.14, t = 0.5 + h(i + 10) * 0.4; put(box(-0.55 + h(i + 20) * 0.1, 0.62, 0.5, 0.5 + t, q, q + d), BAGS[(i + n * 2) % 6]); put(box(0.55, 0.66, 0.5 + t * 0.5, 0.5 + t * 0.5 + 0.05, q + d / 2 - 0.07, q + d / 2 + 0.07), INK); q += d + 0.03; }
}
function stairs(P) { // a landing level with the sill, a rail on both sides, and steps down to the apron
  const put = (g, c) => P.push(dye(g, c)), W = 0.8, E = -1.75, N = 12, RUN = 0.27, RISE = (-0.02 - GROUND) / N, white = '#f2f5f8';
  put(box(E, -0.18, -0.09, -0.015, -W, W), '#9aa6b1'); for (const s of [-1, 1]) put(box(E, -0.18, -0.14, 0.02, s * W - 0.03, s * W + 0.03), DEEP); put(box(E - 0.01, E + 0.05, -0.088, -0.012, -W, W), SUN); for (const s of [-1, 1]) for (const x of [-0.45, E + 0.1]) put(rod([x, GROUND, s * 0.66], [x, -0.1, s * 0.66], 0.045), '#7d8893');
  for (let i = 1; i < N; i++) { const x = E - (i - 1) * RUN, y = -0.02 - i * RISE; put(box(x - RUN - 0.02, x, y - 0.045, y, -0.62, 0.62), '#9aa6b1'); put(box(x - RUN - 0.03, x - RUN + 0.02, y - 0.047, y + 0.002, -0.62, 0.62), SUN); }
  const x1 = E - (N - 1) * RUN, slope = (x) => -0.02 - RISE * ((E - x) / RUN + 0.5);
  for (const s of [-1, 1]) {
    put(rod([E, -0.1, s * 0.64], [x1 - 0.1, slope(x1) - 0.06, s * 0.64], 0.055), DEEP);
    for (const y of [0.55, 1.02]) { put(rod([-0.62, y, s * W], [E, y, s * W], 0.024), white); put(rod([E, y, s * W], [E - 0.12, y - 0.06, s * 0.68], 0.024), white); put(rod([E - 0.12, y - 0.06, s * 0.68], [x1, slope(x1) + y, s * 0.68], 0.024), white); }
    for (const x of [-0.62, (E - 0.62) / 2, E]) put(rod([x, -0.05, s * W], [x, 1.03, s * W], 0.024), white); for (let i = 1; i <= 5; i++) { const x = E - 0.12 + ((x1 - E + 0.12) * i) / 5; put(rod([x, slope(x) - 0.05, s * 0.68], [x, slope(x) + 1.02, s * 0.68], 0.02), white); }
  }
}

// door: the front left door's group, closed. at: where the group's origin goes
export function arrival({ add, tex, door, at }) {
  const g = add(new THREE.Group()), own = (o, parent = g) => { o.raycast = () => {}; parent.add(o); return o; }; g.position.set(...at);
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), flat = (draw, w, h) => new THREE.MeshBasicMaterial({ map: tex(w, h, draw), toneMapped: false });
  const sky = own(new THREE.Mesh(new THREE.CylinderGeometry(FAR, FAR, UP - DOWN, 48, 1, true, Math.PI, Math.PI), flat(drawSky, 2048, 560))); sky.material.side = THREE.BackSide; sky.position.y = (UP + DOWN) / 2;
  const apron = own(new THREE.Mesh(new THREE.PlaneGeometry(60, 80), flat(drawApron, 1024, 1366))); apron.rotation.x = -H; apron.position.set(-30.2, GROUND, 0);
  const P = []; stairs(P); terminal(P, -37, -4.5); [[-24.5, 10.5, 6.4], [-27, 13.5, 7.6], [-25.5, -21, 7.2], [-30, -23.5, 6], [-31.5, 18, 6.6], [-46.5, 11, 8.6], [-47, -19.5, 8.9]].forEach(([x, z, tall], i) => palm(P, x, z, tall, i + 1)); cart(P, -14.5, 3.6, 1); cart(P, -14.5, 0.35, 2);
  own(new THREE.Mesh(merged(P), paint));
  const name = own(new THREE.Mesh(new THREE.PlaneGeometry(11, 1.25), flat(drawName, 1024, 116))); name.position.set(-37 + 2.95, GROUND + 4.14, -4.5); name.rotation.y = H; own(new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.35, 11.1), new THREE.MeshStandardMaterial({ color: CLOUD, roughness: 0.8 }))).position.set(-37 + 2.89, GROUND + 4.14, -4.5);
  // the ground crew
  const K = { group: (p, parent, ry = 0) => { const o = new THREE.Group(); parent.add(o); o.position.set(...p); o.rotation.y = ry; return o; }, painted: (Q) => new THREE.Mesh(merged(Q.map(([geo, c, p, r, s]) => dye(geo, c, p, r, s))), paint), keep: (o) => o, deaf: (o) => { o.traverse((c) => { c.raycast = () => {}; }); return o; } };
  const R = 0.24, hoop = (y, h, up) => turned([[R + 0.014, y], [R + up, y + 0.004], [R + up, y + h - 0.004], [R + 0.014, y + h]], 32), silver = '#f1f4f5';
  const mate = person(K, g, [-1.12, -0.015, 0.4], H - 0.12, { r: R, tall: 1.6, skin: '#9a6a48', nose: '#8a5a3c', cheek: '#b0705a', top: '#ff8f3a', bottom: '#2b4a6b', trim: '#ffd23f', hair: '#2a211c', hairStyle: 'short', hat: { color: DEEP, band: SUN, kind: 'cap', peak: '#1d3f66' }, extra: [[hoop(0.62, 0.06, 0.023), silver], [hoop(0.8, 0.06, 0.023), silver], [hoop(0.36, 0.05, 0.024), '#e07a2a'], [new THREE.CylinderGeometry(0.045, 0.045, 0.012, 20).rotateX(H), SKY, [-0.1, 0.97, R - 0.005], [0, -0.4, 0]]] });
  for (const o of mate.hands) o.add(K.deaf(K.painted([[new THREE.CylinderGeometry(0.016, 0.016, 0.12, 12), INK, [0, 0.02, 0]], [new THREE.CapsuleGeometry(0.024, 0.24, 6, 14), '#ff6a4a', [0, 0.2, 0]]])));
  // daylight on the carpet: it brightens what's under it (that times 1 + this)
  const SUNNY = new THREE.Color('#ffe9b8').multiplyScalar(0.5), glow = own(new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.2), new THREE.MeshBasicMaterial({ map: tex(256, 216, drawGlow), color: '#000000', transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor }))); glow.rotation.x = -H; glow.position.set(1.32, 0.014, 0);
  g.visible = false; const home = door.position.clone();
  // k: how far the door is on its way (0 closed, 1 open). It moves out, and then along the hull to the nose
  g.open = (k, t) => { g.visible = k > 0; door.position.set(home.x - 0.44 * ease(k / 0.4), home.y, home.z - 1.14 * ease((k - 0.32) / 0.68)); glow.material.color.copy(SUNNY).multiplyScalar(ease((k - 0.25) / 0.6)); if (g.visible) mate.wave(t, k >= 1 && t % 7 < 4.6); };
  return g;
}
