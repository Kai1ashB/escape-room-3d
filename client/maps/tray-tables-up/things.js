// The Wren's small things, each one mesh with painted corners: what the crew carries, what's for sale on the cart,
// what's in the bins over the seats, what's in the back lavatory, and what a few passengers have with them.
// Everything stands on y = 0 with its front toward -z.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bent, dye, hash, mix, pulled, rod, turned } from '../shapes.js';
import { SKY, DEEP, SUN, CORAL, INK, MINT } from './textures.js';

const H = Math.PI / 2, TAU = Math.PI * 2, WHITE = '#fbfcff', STEEL = '#c3ccd6', GOLD = '#d9b24c';
const ball = (r, a = 16, b = 12) => new THREE.SphereGeometry(r, a, b);
const block = (w, h, d, r = 0.01, n = 3) => new RoundedBoxGeometry(w, h, d, n, Math.min(r, w * 0.49, h * 0.49, d * 0.49));
const pipe = (r, h, n = 20, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n).translate(0, h / 2, 0);
const PAINT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
const SHINY = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28 });
const CLOTH = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
const GLASS = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, transparent: true, opacity: 0.72 });

// put(geometry, color, pos, rot, scale) collects parts; done(material) makes them one mesh
function kit() {
  const parts = [], put = (...a) => { parts.push(dye(...a)); return put; };
  put.geometry = () => { const g = mergeGeometries(parts, false); for (const p of parts) p.dispose(); return g; };
  put.done = (mat = PAINT) => new THREE.Mesh(put.geometry(), mat);
  return put;
}

// ---------- A paper crown: a band with points all the way round ----------
export function crown(r, h, points = 7, long = 6) {
  const n = points * long, at = [], index = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU, k = Math.abs(((i % long) / long) * 2 - 1), top = h * (0.42 + 0.58 * k), out = r * 1.06;
    at.push(Math.sin(a) * r, 0, Math.cos(a) * r, Math.sin(a) * out, top, Math.cos(a) * out);
    if (i < n) { const b = i * 2; index.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index); g.computeVertexNormals();
  return g;
}

// ---------- Pebble: a little squashed, very loved, one eye slightly loose ----------
export function pebble() {
  const put = kit(), BLACK = '#2b2c38', soft = '#3a3c4c', FACE = '#fdfbf4';
  // the body: a white front, black everywhere else, and it bulges at the bottom like something that gets sat on
  put(turned([[0, 0.004], [0.036, 0.004], [0.058, 0.016], [0.0665, 0.04], [0.064, 0.066], [0.054, 0.09], [0.044, 0.106], [0.03, 0.118], [0, 0.122]], 30), (x, y, z) => (z < -0.012 && Math.abs(x) < 0.05 - Math.max(0, y - 0.06) * 0.35 ? new THREE.Color(FACE) : mix(BLACK, soft, y * 5)));
  // the head, a touch to one side: white cheeks, a black cap
  const head = [0.006, 0.137, -0.006], cheek = (x, y, z) => (z < -0.004 && y < 0.03 && Math.abs(x) > 0.004 && Math.abs(y - 0.001) < 0.027 ? new THREE.Color(FACE) : new THREE.Color(BLACK));
  put(ball(0.046, 34, 24), cheek, head, [0, 0, -0.12], [1.04, 0.94, 1]);
  // the beak: a deep triangle in three colors
  const beak = (a, b, z0, z1, color, tint) => { const g = new THREE.CylinderGeometry(b, a, z1 - z0, 14).rotateX(-H).translate(0, 0, -(z0 + z1) / 2); put(g, color, [head[0], head[1] - 0.006, head[2]], [0.12, 0, -0.12], [0.5, 1, 1]); return tint; };
  beak(0.0245, 0.0205, 0.036, 0.05, '#7d8fa8'); beak(0.0207, 0.0192, 0.05, 0.0535, '#ffd23f'); beak(0.0192, 0.0145, 0.0535, 0.064, '#ff8a2a'); beak(0.0146, 0.0004, 0.064, 0.083, '#f0562a');
  // two eyes; the thread of the right one has come a little loose
  for (const [s, dy, dz] of [[-1, 0, 0], [1, -0.009, -0.004]]) { put(ball(0.0072, 12, 10), INK, [head[0] + s * 0.0255, head[1] + 0.011 + dy, head[2] - 0.0385 + dz]); put(ball(0.0021, 8, 6), '#ffffff', [head[0] + s * 0.0255 + 0.002, head[1] + 0.0136 + dy, head[2] - 0.0452 + dz]); }
  put(bent([[head[0] + 0.0245, head[1] + 0.019, head[2] - 0.036], [head[0] + 0.029, head[1] + 0.014, head[2] - 0.0425], [head[0] + 0.0255, head[1] + 0.006, head[2] - 0.0435]], 0.0008, 8, 5), '#e9e2d2');
  // wings, feet, a tail, and a patch somebody sewed on with care
  for (const s of [-1, 1]) {
    put(ball(1, 14, 12), BLACK, [s * 0.061, 0.066, 0.004], [0.12, 0, s * 0.3], [0.012, 0.036, 0.026]);
    put(ball(1, 14, 10), '#ff8a2a', [s * 0.026, 0.007, -0.052], [0, s * -0.25, 0], [0.018, 0.0075, 0.026]); for (const d of [-1, 0, 1]) put(ball(1, 8, 6), '#ff8a2a', [s * 0.026 + d * 0.0095 - s * 0.006, 0.0055, -0.073], [0, 0, 0], [0.0055, 0.0055, 0.009]);
  }
  put(ball(1, 12, 8), BLACK, [0, 0.03, 0.062], [-0.5, 0, 0], [0.02, 0.008, 0.024]);
  put(block(0.026, 0.026, 0.004, 0.0015, 1), '#e07a6a', [0.034, 0.046, 0.0515], [0.12, 0.6, 0.2]); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; put(ball(0.0013, 5, 4), '#fff3dc', [0.034 + Math.cos(a) * 0.0125 * 0.82, 0.046 + Math.sin(a) * 0.0125, 0.0545 - Math.cos(a) * 0.0085], [0, 0.6, 0]); }
  return put.done(PAINT);
}

// ---------- The cake box, and the cake that's in it ----------
export function cakeBox() {
  const put = kit(), w = 0.34, h = 0.2;
  put(block(w, h, w, 0.006, 2), WHITE, [0, h / 2, 0]); put(block(w + 0.01, 0.035, w + 0.01, 0.004, 2), '#ffffff', [0, h - 0.012, 0]);
  for (const r of [0, H]) { put(block(w + 0.014, h + 0.012, 0.034, 0.003, 1), CORAL, [0, h / 2 + 0.002, 0], [0, r, 0]); }
  // the bow: two loops, two tails, a knot
  const loop = pulled([[0.004, 0], [0.035, 0.03], [0.078, 0.042], [0.098, 0.02], [0.082, -0.002], [0.04, 0.002], [0.004, 0]], () => [0.0022, 0.017], 34, 10);
  for (const s of [-1, 1]) { put(loop.clone(), mix(CORAL, '#ffffff', 0.1), [0, h + 0.014, 0], [0, s > 0 ? 0.5 : Math.PI + 0.5, 0]); put(pulled([[0.004, 0.004], [0.04, 0.012], [0.075, 0], [0.105, 0.001]], (t) => [0.0018, 0.013 + t * 0.004], 16, 10), CORAL, [0, h + 0.008, 0], [0, s > 0 ? -0.55 : Math.PI - 0.55, 0]); }
  put(ball(1, 14, 10), mix(CORAL, INK, 0.08), [0, h + 0.021, 0], [0, 0.5, 0], [0.017, 0.014, 0.02]);
  put(bent([[0, h + 0.02, 0], [0.03, h + 0.016, -0.1], [0.06, h + 0.006, -0.168], [0.075, h - 0.022, -0.1815]], 0.0014, 14, 5), GOLD);
  return put.done(PAINT);
}
export const drawTag = (c, w, h) => { // the tag on its string
  c.fillStyle = '#fff6da'; c.fillRect(0, 0, w, h); c.strokeStyle = CORAL; c.lineWidth = w * 0.03; c.strokeRect(w * 0.035, w * 0.035, w * 0.93, h - w * 0.07);
  c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; [['FRAGILE', 0.24, 0.2, 800, CORAL], ['KEEP COOL', 0.42, 0.13, 700, INK], ['for Grandpa Arthur,', 0.62, 0.12, 600, INK], ['90 today! Shh!', 0.79, 0.12, 600, INK]].forEach(([t, y, k, b, color]) => { c.fillStyle = color; c.font = `${b} ${h * k}px 'Outfit', sans-serif`; c.fillText(t, w / 2, h * y, w * 0.86); });
};
// (everything but the candle's flame, which flickers by itself)
export function cake() {
  const put = kit(), icing = '#fff8ec', band = '#8fd0f4', y0 = 0.012, tall = 0.1, r = 0.135, top = y0 + tall;
  put(pipe(0.17, 0.008, 40), '#e8edf3'); put(new THREE.TorusGeometry(0.17, 0.004, 6, 48), GOLD, [0, 0.006, 0], [H, 0, 0]);
  put(turned([[0, 0], [r, 0], [r + 0.002, 0.01], [r + 0.002, tall - 0.014], [r - 0.004, tall - 0.004], [r - 0.014, tall], [0, tall]], 44), (x, y) => (y > 0.034 && y < 0.052 ? new THREE.Color(band) : new THREE.Color(icing)), [0, y0, 0]);
  for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU; put(ball(0.0125, 10, 8), CORAL, [Math.sin(a) * (r + 0.002), y0 + 0.008, Math.cos(a) * (r + 0.002)], [0, 0, 0], [1, 0.85, 1]); }
  for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU; put(turned([[0.0125, 0], [0.0135, 0.004], [0.009, 0.01], [0.0035, 0.016], [0, 0.018]], 10), i % 2 ? '#ffffff' : '#ffe08a', [Math.sin(a) * (r - 0.018), top - 0.001, Math.cos(a) * (r - 0.018)]); }
  // 90, piped on in coral (read from the front)
  const line = (points, x) => put(bent(points.map(([a, b]) => [x - a, top + 0.005, -b]), 0.0062, 60, 8), CORAL);
  line([[0.024, -0.008], [0.014, 0.004], [-0.004, 0.007], [-0.021, -0.003], [-0.0245, -0.02], [-0.014, -0.036], [0.004, -0.04], [0.02, -0.03], [0.0255, -0.012], [0.024, 0.012], [0.014, 0.032], [-0.004, 0.042], [-0.02, 0.038]], 0.052);
  line([[0, -0.04], [0.017, -0.032], [0.0245, -0.012], [0.0245, 0.014], [0.017, 0.034], [0, 0.042], [-0.017, 0.034], [-0.0245, 0.014], [-0.0245, -0.012], [-0.017, -0.032], [0, -0.04]], -0.052);
  for (let i = 0; i < 26; i++) { const a = hash(i + 3) * TAU, q = 0.03 + hash(i + 40) * 0.075; put(rod([-0.003, 0, 0], [0.003, 0, 0], 0.0012, 0.0012, 5), [SKY, SUN, MINT ?? '#7ad8c8', '#e8a6ff'][i % 4], [Math.sin(a) * q, top + 0.0012, Math.cos(a) * q], [0, a * 5, 0]); }
  // the LED candle: a wax-colored tube with a drip
  put(pipe(0.0105, 0.075, 16), '#fff0cf', [0, top - 0.002, 0]); put(new THREE.TorusGeometry(0.0098, 0.0028, 6, 16), '#ffe2ad', [0, top + 0.0725, 0], [H, 0, 0]); put(ball(0.0034, 8, 6), '#ffe2ad', [0.0085, top + 0.055, -0.006], [0, 0, 0], [1, 2.6, 1]);
  const o = put.done(PAINT); o.userData.wick = top + 0.076; return o;
}

// ---------- The crew's celebration kit: an open box, a stack of paper crowns, the LED candle ----------
export function celebrationKit() {
  const put = kit(), w = 0.26, d = 0.18, h = 0.11, t = 0.006, RED = '#e0574a', dark = '#a83a32';
  put(block(w, t, d, 0.002, 1), dark, [0, t / 2, 0]); for (const s of [-1, 1]) { put(block(w, h, t, 0.002, 1), RED, [0, h / 2, s * (d - t) / 2]); put(block(t, h, d - t * 2, 0.002, 1), mix(RED, INK, 0.08), [s * (w - t) / 2, h / 2, 0]); }
  // (folded crowns, one in the other)
  [SUN, SKY, CORAL, '#7ad8a8', SUN].forEach((color, i) => put(crown(0.066 - i * 0.0012, 0.062, 7, 8), color, [-0.045, 0.022 + i * 0.019, 0.004], [0, i * 0.37, 0]));
  put(pipe(0.0125, 0.105, 16), '#fff0cf', [0.078, t, 0.02], [0, 0, -0.1]); put(ball(0.0072, 12, 10), '#ffc24d', [0.0893, 0.121, 0.02], [0, 0, -0.1], [1, 1.75, 1]);
  put(block(0.05, 0.02, 0.05, 0.003, 1), SKY, [0.085, 0.017, -0.045]); put(pipe(0.026, 0.012, 24), '#e8a6ff', [0.082, 0.03, -0.045]); put(pipe(0.009, 0.0125, 14), '#fff6da', [0.082, 0.03, -0.045]); // two rolls of streamers
  return put.done(CLOTH);
}
export const drawKitLabel = (c, w, h) => { c.fillStyle = '#fff6da'; c.fillRect(0, 0, w, h); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 ${h * 0.42}px 'Outfit', sans-serif`; c.fillText('CELEBRATION KIT', w / 2, h * 0.36, w * 0.88); c.font = `600 ${h * 0.24}px 'Outfit', sans-serif`; c.fillText('crew · candle and crowns', w / 2, h * 0.74, w * 0.88); };

// ---------- Napkins: folded, stacked not quite straight, a paper band round them ----------
export function napkins() {
  const put = kit();
  for (let i = 0; i < 9; i++) put(block(0.19, 0.0082, 0.19, 0.0035, 2), mix('#ffffff', '#dfe7ef', (i % 2) * 0.55), [(hash(i) - 0.5) * 0.006, 0.0045 + i * 0.0088, (hash(i + 9) - 0.5) * 0.006], [0, (hash(i + 20) - 0.5) * 0.05, 0]);
  put(block(0.05, 0.0815, 0.199, 0.002, 1), SKY, [0, 0.0402, 0]); for (const x of [-0.0205, 0.0205]) put(block(0.0045, 0.0822, 0.1997, 0.0015, 1), DEEP, [x, 0.0402, 0]);
  return put.done(PAINT);
}

// ---------- The cart's shop: three perfumes, the Wren on a stand, a puffin in a snow globe ----------
export function shop() {
  const put = kit(), glass = kit(), flask = (x, color, cap) => { // a round bottle
    glass(turned([[0, 0.003], [0.02, 0.003], [0.026, 0.007], [0.036, 0.022], [0.0385, 0.037], [0.035, 0.053], [0.024, 0.067], [0.0115, 0.074], [0.0105, 0.082], [0, 0.082]], 28), color, [x, 0, 0], [0, 0, 0], [1, 1, 0.8]);
    put(turned([[0, 0], [0.0115, 0], [0.0125, 0.003], [0.0125, 0.007], [0.0105, 0.009], [0.0105, 0.012], [0, 0.012]], 18), GOLD, [x, 0.079, 0]); put(ball(0.0125, 16, 12), cap, [x, 0.1, 0]); put(new THREE.TorusGeometry(0.0368, 0.0011, 6, 34), GOLD, [x, 0.037, 0], [H, 0, 0], [1.045, 0.84, 1]);
  };
  // Blue Lagoon: square and blue
  glass(block(0.054, 0.068, 0.036, 0.006), '#3f9be8', [-0.185, 0.037, 0]); put(block(0.04, 0.026, 0.002, 0.0008, 1), '#eaf6ff', [-0.185, 0.034, -0.0185]); put(pipe(0.0095, 0.012, 16), STEEL, [-0.185, 0.07, 0]); put(block(0.024, 0.024, 0.024, 0.003), '#e8eef5', [-0.185, 0.094, 0]);
  flask(-0.093, '#23418f', '#f1f4f8'); flask(0, '#3fbd84', '#e9d48c');
  put(block(0.03, 0.014, 0.002, 0.0008, 1), '#eaf0ff', [-0.093, 0.034, -0.0312]); put(block(0.03, 0.014, 0.002, 0.0008, 1), '#eafff2', [0, 0.034, -0.0312]);
  // the Wren: a little airplane, nose up
  put(pipe(0.02, 0.006, 24), INK, [0.095, 0, 0]); put(rod([0.095, 0.004, 0], [0.095, 0.05, 0.004], 0.0022), STEEL);
  put(plane(1), (x, y, z, i) => plane.colors[i], [0.095, 0.058, 0.002], [0.22, -0.5, 0]);
  // the snow globe
  put(turned([[0, 0], [0.034, 0], [0.036, 0.004], [0.031, 0.016], [0.026, 0.02], [0, 0.02]], 30), CORAL, [0.188, 0, 0]); glass(ball(0.034, 26, 20), '#dff1ff', [0.188, 0.049, 0]); put(turned([[0, 0], [0.024, 0], [0.014, 0.007], [0, 0.009]], 20), '#ffffff', [0.188, 0.021, 0]);
  put(ball(1, 12, 10), INK, [0.188, 0.043, 0], [0, 0, 0], [0.0098, 0.0145, 0.009]); put(ball(1, 12, 10), WHITE, [0.188, 0.0415, -0.003], [0, 0, 0], [0.0074, 0.0115, 0.0075]); put(new THREE.ConeGeometry(0.0034, 0.009, 8).rotateX(-H), '#ff8a2a', [0.188, 0.052, -0.0115]); for (let i = 0; i < 12; i++) put(ball(0.0012, 5, 4), '#ffffff', [0.188 + (hash(i) - 0.5) * 0.042, 0.032 + hash(i + 7) * 0.042, (hash(i + 15) - 0.5) * 0.042]);
  const g = new THREE.Group(); g.add(put.done(SHINY), glass.done(GLASS)); return g;
}
// the Wren, 14 cm long (times k), its nose toward -z; plane.colors goes with the last one made
export function plane(k = 1) {
  const P = [], at = [], put = (g, color, ...rest) => { const q = dye(g, color, ...rest); P.push(q); };
  put(turned([[0, 0], [0.006, 0.003], [0.0118, 0.014], [0.0128, 0.03], [0.0128, 0.088], [0.0095, 0.113], [0.0045, 0.134], [0, 0.138]], 22), (x, y, z) => new THREE.Color(z > 0.0035 ? '#eef3f8' : SKY), [0, 0, -0.07], [H, 0, 0]);
  const slab = (pts, d) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2); };
  for (const s of [-1, 1]) { put(slab([[0, -0.018], [s * 0.075, 0.017], [s * 0.075, 0.027], [0, 0.019]], 0.003), WHITE, [0, -0.004, 0], [H, 0, 0]); put(slab([[0, 0], [s * 0.028, 0.013], [s * 0.028, 0.019], [0, 0.016]], 0.0024), WHITE, [0, 0.004, 0.044], [H, 0, 0]); put(new THREE.CapsuleGeometry(0.0052, 0.014, 5, 12), DEEP, [s * 0.03, -0.009, -0.007], [H, 0, 0]); put(slab([[0, 0], [0.01, 0.004], [0.012, 0.012], [0.004, 0.012]], 0.002), CORAL, [s * 0.075, -0.0035, 0.018], [0, -H, 0]); }
  put(slab([[0.038, 0.008], [0.057, 0.038], [0.066, 0.038], [0.064, 0.006]], 0.003), CORAL, [0, 0, 0], [0, -H, 0]);
  const g = mergeGeometries(P, false); for (const q of P) q.dispose(); g.scale(k, k, k);
  const c = g.attributes.color; for (let i = 0; i < c.count; i++) at.push(new THREE.Color(c.getX(i), c.getY(i), c.getZ(i))); plane.colors = at; return g;
}
export const toyPlane = (k) => new THREE.Mesh(plane(k), SHINY);

// ---------- What's in the bins over the seats (the same order as BIN_JUNK in data.js) ----------
const coatOf = (put, color, at, turn = 0, w = 0.4, d = 0.42) => { put(block(w, 0.06, d, 0.028, 4), color, [at[0], at[1] + 0.03, at[2]], [0, turn, 0]); put(block(w * 0.94, 0.05, d * 0.94, 0.024, 4), mix(color, '#ffffff', 0.09), [at[0] + 0.006, at[1] + 0.082, at[2]], [0, turn + 0.03, 0]); put(block(0.1, 0.018, d * 0.6, 0.008, 3), mix(color, INK, 0.16), [at[0] - w * 0.18, at[1] + 0.112, at[2]], [0, turn + 0.05, 0]); for (let i = 0; i < 3; i++) put(pipe(0.008, 0.004, 10), '#fff6da', [at[0] - w * 0.18, at[1] + 0.12, at[2] + (i - 1) * d * 0.2]); };
const sunHat = (put, at, tilt = 0, ribbon = CORAL, straw = '#efd79a') => put(turned([[0, 0.088], [0.05, 0.086], [0.078, 0.072], [0.086, 0.046], [0.088, 0.014], [0.12, 0.004], [0.162, 0.006], [0.17, 0.011], [0.163, 0.001], [0.12, -0.002], [0.084, 0.006]].reverse(), 34), (x, y) => { const r = Math.hypot(x, y); return y > 0.013 && y < 0.034 ? new THREE.Color(ribbon) : mix(straw, '#c9a55e', (Math.sin(r * 700) > 0.2 ? 0.28 : 0)); }, at, [tilt, at[2] * 9, tilt * 0.6]);
const backpack = (put, color, at, turn) => { const p = (g, col, q, rot = [0, 0, 0]) => { const c = Math.cos(turn), s = Math.sin(turn); put(g, col, [at[0] + q[0] * c + q[2] * s, at[1] + q[1], at[2] - q[0] * s + q[2] * c], [rot[0], turn + rot[1], rot[2]]); }; p(block(0.24, 0.32, 0.15, 0.055, 5), color, [0, 0.16, 0]); p(block(0.18, 0.14, 0.05, 0.022, 4), mix(color, '#ffffff', 0.12), [0, 0.105, -0.082]); p(bent([[-0.09, 0.262, -0.069], [0, 0.274, -0.078], [0.09, 0.262, -0.069]], 0.0032, 12, 5), INK, [0, 0, 0]); p(block(0.12, 0.006, 0.004, 0.001, 1), INK, [0, 0.165, -0.108]); p(new THREE.TorusGeometry(0.028, 0.007, 7, 16, Math.PI), INK, [0, 0.314, 0]); for (const s of [-1, 1]) p(bent([[s * 0.06, 0.3, 0.06], [s * 0.075, 0.25, 0.092], [s * 0.078, 0.12, 0.092], [s * 0.07, 0.035, 0.066]], 0.011, 14, 6), INK, [0, 0, 0]); };
const JUNK = [
  (put) => { coatOf(put, '#4a6fa5', [-0.1, 0, 0.12], 0.1); coatOf(put, '#c96b5a', [-0.1, 0.12, 0.13], -0.08, 0.36, 0.38); sunHat(put, [-0.1, 0.246, 0.13], 0.06); // a net of oranges
    for (const [x, y, z] of [[0, 0.04, -0.24], [0.076, 0.039, -0.225], [-0.07, 0.04, -0.215], [0.03, 0.04, -0.165], [-0.035, 0.104, -0.21], [0.04, 0.106, -0.215], [0.002, 0.104, -0.155], [0.004, 0.165, -0.2]]) put(ball(0.039, 18, 14), mix('#ff9b2f', '#f07a1c', hash(x * 90 + y)), [x - 0.12, y, z]);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; put(bent([[-0.115 + Math.cos(a) * 0.098, 0.03, -0.205 + Math.sin(a) * 0.075], [-0.115 + Math.cos(a) * 0.09, 0.1, -0.2 + Math.sin(a) * 0.072], [-0.115 + Math.cos(a + 0.3) * 0.045, 0.19, -0.2 + Math.sin(a + 0.3) * 0.04], [-0.113, 0.232, -0.2]], 0.0016, 14, 4), '#e2503a'); } put(ball(0.012, 10, 8), '#e2503a', [-0.113, 0.236, -0.2]); },
  (put) => { // a rolled-up beach mat, tied twice, and a cardigan
    const at = [], n = 120; for (let i = 0; i <= n; i++) { const t = i / n, a = t * TAU * 4.2, r = 0.012 + t * 0.052; at.push([Math.cos(a) * r, Math.sin(a) * r]); }
    const roll = pulled(at, () => [0.0032, 0.31], 150, 8); put(roll, (x, y, z) => new THREE.Color(Math.abs(Math.abs(z) - 0.29) < 0.02 ? CORAL : Math.sin(z * 260) > 0 ? '#e9cf90' : '#dbb970'), [-0.14, 0.07, 0]); for (const z of [-0.17, 0.17]) put(new THREE.TorusGeometry(0.0685, 0.005, 6, 26), SKY, [-0.14, 0.07, z]);
    coatOf(put, '#b98ac6', [0.12, 0, 0.05], 0.06, 0.26, 0.4); },
  (put) => { backpack(put, '#ff8f5a', [-0.12, 0, 0.2], 1.35); backpack(put, '#46a7a0', [-0.12, 0, -0.03], 1.5);
    // a ukulele, standing at the front of the bin and leaning on the green one (the pieces are laid out flat, then it's stood up)
    const up = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.42, 0, -H)).setPosition(0.075, 0.148, -0.262), flat = new THREE.Matrix4(), way = new THREE.Quaternion();
    const U = (g, col, q, rot = [0, 0, 0], sc = [1, 1, 1]) => put(g.clone().applyMatrix4(flat.compose(new THREE.Vector3(...q), way.setFromEuler(new THREE.Euler(...rot, 'YXZ')), new THREE.Vector3(...sc))).applyMatrix4(up), col);
    U(pipe(0.062, 0.05, 30), '#d99a55', [0.09, -0.025, 0]); U(pipe(0.05, 0.0498, 28), '#d99a55', [0.012, -0.025, 0]); U(block(0.075, 0.0495, 0.088, 0.004, 1), '#d99a55', [0.052, 0, 0]); U(pipe(0.0185, 0.0012, 22), '#3a2415', [0.03, 0.0255, 0]); U(new THREE.TorusGeometry(0.0195, 0.0016, 5, 24), '#fff1cf', [0.03, 0.026, 0], [H, 0, 0]); U(block(0.19, 0.016, 0.026, 0.004, 2), '#6a4124', [-0.115, 0.018, 0]); U(block(0.052, 0.014, 0.036, 0.005, 2), '#d99a55', [-0.226, 0.016, 0]); U(block(0.008, 0.006, 0.045, 0.002, 1), '#6a4124', [0.108, 0.028, 0]);
    for (const z of [-0.0075, -0.0025, 0.0025, 0.0075]) U(rod([-0.205, 0.0275, z], [0.108, 0.0315, z], 0.0006, 0.0006, 4), '#fbf6ea', [0, 0, 0]); for (const [x, z] of [[-0.215, -0.022], [-0.238, -0.022], [-0.215, 0.022], [-0.238, 0.022]]) U(ball(0.0052, 8, 6), '#fbf6ea', [x, 0.016, z]); },
  (put) => { // a garment bag, folded over once, and a box of saltwater taffy
    put(block(0.4, 0.05, 0.56, 0.024, 4), '#3b4f78', [-0.05, 0.026, 0]); put(block(0.385, 0.045, 0.3, 0.022, 4), '#46608f', [-0.05, 0.073, 0.12]); put(block(0.006, 0.004, 0.5, 0.0015, 1), '#cfd8e4', [-0.05, 0.0525, -0.02]); put(new THREE.TorusGeometry(0.03, 0.005, 7, 18, Math.PI * 1.25), STEEL, [-0.05, 0.05, -0.3], [H, 0, 0.6]);
    put(block(0.17, 0.05, 0.13, 0.004, 1), '#ffd9e2', [-0.1, 0.125, 0.13], [0, 0.2, 0]); put(block(0.174, 0.018, 0.134, 0.004, 1), '#ff9fb8', [-0.1, 0.146, 0.13], [0, 0.2, 0]); put(block(0.1, 0.002, 0.066, 0.0005, 1), '#fff6da', [-0.1, 0.156, 0.13], [0, 0.2, 0]);
    for (const [x, z, color] of [[-0.17, -0.13, '#ffb3c7'], [-0.12, -0.17, '#bfe8d0'], [-0.2, -0.19, '#fff0a8'], [-0.07, -0.12, '#cfe3ff']]) { put(new THREE.CapsuleGeometry(0.01, 0.022, 6, 12), color, [x, 0.061, z], [H, z * 20, 0]); for (const s of [-1, 1]) put(new THREE.ConeGeometry(0.0095, 0.014, 8), '#ffffff', [x + Math.sin(z * 20) * s * 0.026, 0.061, z + Math.cos(z * 20) * s * 0.026], [s * -H, z * 20, 0]); } },
  (put) => [[-0.14, 0, 0.17, CORAL], [-0.14, 0.036, 0.17, SKY], [-0.14, 0.072, 0.17, '#4cc38a'], [-0.14, 0.108, 0.17, '#8a6fc0'], [-0.16, 0, -0.16, SUN], [-0.16, 0.036, -0.16, CORAL], [-0.13, 0.076, -0.15, DEEP]].forEach(([x, y, z, ribbon], i) => sunHat(put, [x, y + 0.003, z], 0, ribbon, i % 2 ? '#f6e6bd' : '#efd79a')),
];
const junkGeo = [];
export const junk = (k) => new THREE.Mesh(junkGeo[k] ??= (() => { const put = kit(); JUNK[k](put); return put.geometry(); })(), CLOTH);

// ---------- The back lavatory. The origin: the middle of its doorway, on the floor; +z goes in ----------
export function lavatory({ x0, x1, deep, tex }) {
  const g = new THREE.Group(), put = kit(), shine = kit(), PORCELAIN = '#f7f9fb', TRIM = '#d3dbe4', back = deep;
  // a floor of its own, a skirting round it
  put(block(x1 - x0, 0.012, deep, 0.001, 1), '#c5d2dc', [(x0 + x1) / 2, 0.006, deep / 2]);
  for (let x = Math.ceil(x0 / 0.2) * 0.2; x < x1; x += 0.2) put(block(0.006, 0.0008, deep, 0.0003, 1), '#a9bac7', [x, 0.0124, deep / 2]); for (let z = 0.2; z < deep; z += 0.2) put(block(x1 - x0, 0.0008, 0.006, 0.0003, 1), '#a9bac7', [(x0 + x1) / 2, 0.0124, z]);
  // the toilet: a molded shroud, the bowl, the seat, the lid leaning back
  shine(block(0.6, 0.36, 0.46, 0.05, 5), PORCELAIN, [0, 0.18, back - 0.235]); shine(block(0.48, 0.1, 0.19, 0.045, 5), PORCELAIN, [0, 0.38, back - 0.115]);
  shine(turned([[0.06, 0.02], [0.105, 0.05], [0.15, 0.14], [0.172, 0.25], [0.176, 0.262], [0.17, 0.268], [0.155, 0.262], [0.14, 0.234], [0.098, 0.212], [0, 0.21]], 40), (x, y, z, i) => new THREE.Color(i % 10 > 7 ? '#7fb3cf' : i % 10 === 7 ? '#cfdde8' : PORCELAIN), [0, 0.165, back - 0.42], [0, 0, 0], [1, 1, 1.18]);
  shine(new THREE.TorusGeometry(0.158, 0.021, 10, 40), '#eef2f6', [0, 0.442, back - 0.42], [H, 0, 0], [1, 1.18, 0.62]);
  shine(turned([[0, 0], [0.15, 0], [0.172, 0.006], [0.176, 0.014], [0.168, 0.022], [0, 0.026]], 40), '#eef2f6', [0, 0.62, back - 0.165], [-H - 0.16, 0, 0], [1, 1, 1.16]); for (const s of [-1, 1]) put(rod([s * 0.09, 0.45, back - 0.225], [s * 0.05, 0.45, back - 0.225], 0.012), TRIM);
  // the flush button, the paper on its roll, a basket for the paper towels
  put(block(0.09, 0.09, 0.014, 0.01, 3), TRIM, [0.36, 0.86, back - 0.007]); shine(pipe(0.028, 0.016, 24), '#3a8ad6', [0.36, 0.86, back - 0.012], [-H, 0, 0]);
  put(rod([x1 - 0.02, 0.66, back - 0.5], [x1 - 0.13, 0.66, back - 0.5], 0.008), STEEL); put(pipe(0.052, 0.098, 26), '#ffffff', [x1 - 0.022, 0.66, back - 0.5], [0, 0, H]); put(pipe(0.018, 0.0995, 16), '#c9a878', [x1 - 0.0215, 0.66, back - 0.5], [0, 0, H]); put(block(0.096, 0.13, 0.0016, 0.0005, 1), '#ffffff', [x1 - 0.071, 0.6, back - 0.5515]);
  put(turned([[0, 0.01], [0.085, 0.01], [0.1, 0.24], [0.106, 0.245], [0.102, 0.25], [0.094, 0.238], [0.08, 0.02], [0, 0.02]], 28), '#9fb2c4', [x1 - 0.18, 0.012, 0.36]);
  // the washbasin on the left: a counter with a steel bowl, a tap, soap, towels
  const cx = x0 + 0.19, cz = back * 0.52;
  shine(block(0.37, 0.06, 0.66, 0.02, 4), '#e9eef4', [cx, 0.85, cz]); put(block(0.3, 0.8, 0.58, 0.03, 4), '#dfe6ee', [cx - 0.03, 0.42, cz]); put(block(0.012, 0.34, 0.24, 0.004, 1), '#cbd5df', [cx + 0.121, 0.42, cz - 0.12]); put(block(0.02, 0.02, 0.1, 0.006, 2), CORAL, [cx + 0.13, 0.53, cz - 0.12]);
  shine(turned([[0.112, 0.006], [0.128, 0.008], [0.13, 0.002], [0.118, 0.001], [0.1, -0.012], [0.07, -0.026], [0, -0.028]].reverse(), 34), (x, y) => mix('#8d9cab', '#e3eaf1', (y + 0.028) / 0.034), [cx + 0.02, 0.881, cz], [0, 0, 0], [1, 1, 1.25]); put(pipe(0.014, 0.004, 16), '#5a6a7a', [cx + 0.02, 0.853, cz]);
  shine(bent([[cx - 0.13, 0.875, cz], [cx - 0.13, 1.0, cz], [cx - 0.1, 1.035, cz], [cx - 0.045, 1.02, cz], [cx - 0.03, 0.985, cz]], 0.0115, 26, 12), STEEL); for (const [s, color] of [[-1, '#e0574a'], [1, '#3a8ad6']]) { shine(pipe(0.013, 0.03, 16), STEEL, [cx - 0.13, 0.879, cz + s * 0.075]); shine(ball(0.015, 14, 10), color, [cx - 0.13, 0.914, cz + s * 0.075], [0, 0, 0], [1, 0.6, 1]); }
  shine(turned([[0, 0], [0.026, 0], [0.028, 0.006], [0.028, 0.07], [0.018, 0.084], [0.009, 0.088], [0.009, 0.104], [0, 0.104]], 20), '#7ad8c8', [cx - 0.11, 0.88, cz - 0.24]); put(rod([cx - 0.11, 0.984, cz - 0.24], [cx - 0.075, 0.98, cz - 0.24], 0.005), INK); for (let i = 0; i < 6; i++) put(block(0.11, 0.006, 0.085, 0.002, 1), i % 2 ? '#ffffff' : '#eaf0f5', [cx - 0.06, 0.884 + i * 0.0064, cz + 0.255], [0, (hash(i) - 0.5) * 0.12, 0]);
  // the mirror over it, in a white frame
  put(block(0.024, 0.62, 0.64, 0.01, 3), '#e3e9f0', [x0 + 0.012, 1.42, cz]);
  // the little cabinet over the toilet, its door open: the kit stands in it
  const [ax, bx, y0, y1, d] = [-0.24, 0.24, 1.13, 1.47, 0.2]; put(block(bx - ax + 0.03, y1 - y0 + 0.03, 0.012, 0.003, 1), '#b9c6d3', [0, (y0 + y1) / 2, back - 0.007]); for (const y of [y0, y1]) put(block(bx - ax + 0.03, 0.016, d, 0.004, 2), '#e9eef4', [0, y, back - d / 2]); for (const x of [ax, bx]) put(block(0.016, y1 - y0, d, 0.004, 2), '#e9eef4', [x, (y0 + y1) / 2, back - d / 2]);
  put(block(0.016, y1 - y0 + 0.01, bx - ax, 0.005, 2), '#f3f6fa', [bx + 0.06, (y0 + y1) / 2, back - d - 0.215], [0, 0.26, 0]); put(block(0.02, 0.07, 0.016, 0.004, 1), CORAL, [bx + 0.103, (y0 + y1) / 2, back - d - 0.41], [0, 0.26, 0]);
  g.add(put.done(PAINT), shine.done(SHINY));
  const pic = (w, h, px, draw, pos, rot, glow = 0.12) => { const t = tex(px, Math.round((px * h) / w), draw), o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: glow })); o.position.set(...pos); o.rotation.set(...rot); g.add(o); };
  pic(0.58, 0.56, 256, (c, w, h) => { const s = c.createLinearGradient(0, 0, w, h); s.addColorStop(0, '#dcecf6'); s.addColorStop(0.5, '#b9d3e4'); s.addColorStop(1, '#d3e6f2'); c.fillStyle = s; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,0.5)'; for (const [x, b] of [[0.18, 0.1], [0.34, 0.04]]) { c.beginPath(); c.moveTo(w * x, h); c.lineTo(w * (x + 0.45), 0); c.lineTo(w * (x + 0.45 + b), 0); c.lineTo(w * (x + b), h); c.fill(); } }, [x0 + 0.0255, 1.42, cz], [0, H, 0]);
  pic(0.27, 0.19, 384, (c, w, h) => { c.fillStyle = '#fff6da'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(120,200,240,0.8)'; for (const [x, y, a] of [[0.06, 0.08, -0.6], [0.94, 0.08, 0.6]]) { c.save(); c.translate(w * x, h * y); c.rotate(a); c.fillRect(-w * 0.09, -h * 0.05, w * 0.18, h * 0.1); c.restore(); } c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 ${h * 0.21}px 'Outfit', sans-serif`; ['PLEASE', 'JIGGLE', 'THE LOCK'].forEach((t, i) => c.fillText(t, w / 2, h * (0.27 + i * 0.24), w * 0.84)); }, [-0.32, 0.95, back - 0.003], [0, Math.PI, 0.04]);
  return g;
}
export const KIT_SPOT = { up: 1.139, in: 0.1 }; // on the cabinet's floor: this high, this far from the back wall
// ---------- What a few passengers have with them ----------
// needles, a striped scarf that has come a long way, a ball of yarn: in the lap of somebody at [0, 0, 0], who looks toward -z
export function knitting(r) {
  const put = kit(), at = [], z = -r - 0.045;
  const strip = new THREE.PlaneGeometry(0.13, 0.36, 8, 44), p = strip.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), t = 0.5 - p.getY(i) / 0.36, y = 0.25 - 0.155 * Math.min(1, t * 2.1) - Math.max(0, t - 0.47) * 0.0, out = z - 0.02 * Math.sin(Math.min(1, t * 2.1) * Math.PI) - Math.max(0, t - 0.47) * 0.36 * 0.55; p.setXYZ(i, x + Math.sin(t * 9) * 0.004, y + Math.sin(x * 160) * 0.0016 + (t > 0.47 ? Math.sin((t - 0.47) * 26) * 0.006 : 0), out); at.push(t); }
  strip.computeVertexNormals(); put(strip, (x, y, zz, i) => new THREE.Color(['#e2745f', '#f6e3b0', '#5aa9c9'][Math.floor(at[i] * 12) % 3]));
  for (const s of [-1, 1]) { put(rod([s * -0.075, 0.262, z - 0.012], [s * 0.115, 0.335, z + 0.005], 0.0035, 0.0035, 8), '#c8a45e'); put(ball(0.0085, 10, 8), CORAL, [s * 0.115, 0.335, z + 0.005]); }
  put(ball(0.045, 20, 16), (x, y, q) => mix('#5aa9c9', '#3d86a8', Math.sin((x + y * 1.7 + q) * 260) > 0.1 ? 0.7 : 0), [0.115, 0.1, z - 0.02]); put(bent([[0.09, 0.125, z - 0.045], [0.06, 0.2, z - 0.06], [0.05, 0.255, z - 0.02]], 0.0022, 14, 5), '#5aa9c9');
  return put.geometry();
}
// a baby, wrapped up and asleep, lying in somebody's lap
export function baby() {
  const put = kit(), skin = '#f1c3a0', wrap = '#fff3d6';
  put(new THREE.CapsuleGeometry(0.075, 0.13, 10, 24), (x, y) => mix(wrap, '#ffd98a', Math.sin(y * 150) > 0.55 ? 0.75 : 0), [0, 0, 0], [0, 0, H]);
  put(ball(0.066, 24, 18), skin, [-0.125, 0.012, 0]); put(new THREE.TorusGeometry(0.061, 0.016, 10, 28), wrap, [-0.092, 0.006, 0], [0, H, 0]); put(turned([[0.0665, 0], [0.066, 0.018], [0.052, 0.045], [0.028, 0.062], [0, 0.068]], 26), '#8fd0f4', [-0.13, 0.016, 0], [0, 0, 1.15]); put(ball(0.012, 10, 8), '#ffffff', [-0.193, 0.045, 0]);
  for (const s of [-1, 1]) { put(new THREE.TorusGeometry(0.0095, 0.0022, 5, 10, Math.PI), INK, [-0.13 + s * 0.02, 0.049, -0.053], [0.72, 0, Math.PI]); put(ball(1, 8, 6), '#ef9d8d', [-0.13 + s * 0.034, 0.031, -0.054], [0, 0, 0], [0.009, 0.006, 0.006]); } put(new THREE.TorusGeometry(0.0065, 0.0018, 5, 10, Math.PI), INK, [-0.13, 0.03, -0.0665], [0.3, 0, Math.PI]);
  return put.geometry();
}
// a whistle on its cord, round the neck of somebody with radius r; y: the height of the neck
export function whistle(r, y) {
  const put = kit(), drop = 0.12;
  put(bent([[0, y + 0.03, r + 0.006], [r * 0.75, y + 0.02, r * 0.68], [r + 0.007, y, 0], [r * 0.74, y - drop * 0.38, -r * 0.71], [0.012, y - drop, -r - 0.012], [-0.012, y - drop, -r - 0.012], [-r * 0.74, y - drop * 0.38, -r * 0.71], [-r - 0.007, y, 0], [-r * 0.75, y + 0.02, r * 0.68], [0, y + 0.03, r + 0.006]], 0.0055, 80, 7), SUN);
  put(pipe(0.02, 0.024, 22), '#e8eef4', [0, y - drop - 0.024, -r - 0.024], [0, 0, H], [1, 1, 1]); put(block(0.0235, 0.016, 0.045, 0.004, 2), '#e8eef4', [-0.012, y - drop - 0.012, -r - 0.045]); put(new THREE.TorusGeometry(0.008, 0.002, 6, 14), STEEL, [-0.012, y - drop - 0.001, -r - 0.018], [0, H, 0]); put(block(0.0238, 0.003, 0.011, 0.001, 1), INK, [-0.012, y - drop - 0.0035, -r - 0.034]);
  return put.geometry();
}
export { PAINT, CLOTH };
