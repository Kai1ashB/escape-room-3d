// The ladder truck of Fire Station No. 9. Its front is +z, it stands on y 0. The ladder (userData.ladder, a hinge at the back) lies on the
// deck behind the cab in two sections; raised, the upper one (userData.fly) slides out to the basket (userData.basket). axles roll as it drives.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { INK, YELLOW, RED, BLUE, ORANGE } from './textures.js';

const STEEL = '#cfd8e0', TIRE = '#2a2a2e', GLASS = '#bfe8ff', H = Math.PI / 2;
export const FLY_IN = 0.06, FLY_OUT = 1.6; // where the upper section starts, along the lower one: packed, slid out

export function ladderTruck({ box, pic, gradientMap, inkMat, invisible, reach }) {
  const g = new THREE.Group(), paint = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap }), E = new THREE.Euler(), Q = new THREE.Quaternion(), M4 = new THREE.Matrix4(), c = new THREE.Color();
  // Many parts ([shape, color, place, rotation, width of its ink line]) as one piece, with all their ink lines as another
  const lump = (parts, parent = g) => {
    const plain = [], fat = [];
    for (const [geo, color, p = [0, 0, 0], r = [0, 0, 0], line = 0.012] of parts) {
      const o = geo.index ? geo.toNonIndexed() : geo.clone(), n = o.attributes.position.count, rgb = new Float32Array(n * 3); o.deleteAttribute('uv'); c.set(color); for (let i = 0; i < n; i++) rgb.set([c.r, c.g, c.b], i * 3); o.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
      o.computeBoundingBox(); const s = o.boundingBox.getSize(new THREE.Vector3()), at = M4.compose(new THREE.Vector3(...p), Q.setFromEuler(E.set(...r)), new THREE.Vector3(1, 1, 1));
      if (line) fat.push(o.clone().scale(1 + (2 * line) / s.x, 1 + (2 * line) / s.y, 1 + (2 * line) / s.z).applyMatrix4(at)); plain.push(o.applyMatrix4(at));
    }
    const a = new THREE.Mesh(mergeGeometries(plain), paint), b = new THREE.Mesh(mergeGeometries(fat), inkMat); b.userData.hull = true; parent.add(a, b); return a;
  };
  const B = (min, max, color, line, rot) => [new THREE.BoxGeometry(max[0] - min[0], max[1] - min[1], max[2] - min[2]), color, min.map((v, i) => (v + max[i]) / 2), rot, line];
  const cyl = (r, h, color, at, rot, line, n = 24) => [new THREE.CylinderGeometry(r, r, h, n), color, at, rot, line];
  const both = (f) => [-1, 1].flatMap((s) => f(s));

  // what's solid: the body (from its back step) and the cab (up to its bumper)
  for (const [a, b] of [[[-0.92, 0.35, -1.94], [0.92, 1.65, 1.0]], [[-0.92, 0.35, 1.0], [0.92, 1.96, 1.95]]]) box(a, b, invisible, { parent: g, collider: true, line: 0 });
  lump([
    B([-0.85, 0.35, -1.8], [0.85, 1.4, 1.0], RED, 0.024), B([-0.85, 0.35, 1.0], [0.85, 1.9, 1.8], RED, 0.024), B([-0.88, 1.9, 0.97], [0.88, 1.96, 1.83], '#ffffff', 0.016), // body, cab and its white roof
    B([-0.72, 1.32, 1.7], [0.72, 1.78, 1.815], GLASS), ...both((s) => [B([s * 0.36 - 0.16, 1.36, 1.822], [s * 0.36 + 0.16, 1.385, 1.832], INK, 0, [0, 0, 0.32])]), // windshield, wipers
    B([-0.9, 0.36, 1.76], [0.9, 0.56, 1.93], STEEL, 0.016), ...both((s) => [B([s * 0.5 - 0.07, 0.34, 1.9], [s * 0.5 + 0.07, 0.6, 1.95], TIRE, 0.008)]), // bumper
    B([-0.42, 0.72, 1.78], [0.42, 1.18, 1.82], TIRE), ...[0, 1, 2, 3].map((i) => B([-0.38, 0.77 + i * 0.1, 1.8], [0.38, 0.82 + i * 0.1, 1.838], STEEL, 0)), // grille
    ...both((s) => [cyl(0.135, 0.05, STEEL, [s * 0.63, 0.98, 1.815], [H, 0, 0]), cyl(0.098, 0.07, '#fff3b8', [s * 0.63, 0.98, 1.822], [H, 0, 0], 0.006), B([s * 0.63 - 0.1, 0.7, 1.79], [s * 0.63 + 0.1, 0.77, 1.83], ORANGE, 0.008)]), // headlights
    B([-0.5, 1.95, 1.33], [0.5, 1.985, 1.49], STEEL), B([-0.48, 1.985, 1.34], [-0.08, 2.09, 1.48], BLUE), B([0.08, 1.985, 1.34], [0.48, 2.09, 1.48], '#ff5a4a'), B([-0.07, 1.985, 1.36], [0.07, 2.06, 1.46], '#ffffff', 0.008), // the lights on the roof
    ...both((s) => [B([s * 0.89 - 0.05, 1.4, 1.7], [s * 0.89 + 0.05, 1.43, 1.73], TIRE, 0), B([s * 0.93 - 0.05, 1.32, 1.69], [s * 0.93 + 0.05, 1.6, 1.735], TIRE, 0.008), B([s * 0.93 - 0.038, 1.345, 1.68], [s * 0.93 + 0.038, 1.575, 1.69], GLASS, 0)]), // mirrors
    ...both((s) => [B([s * 0.875 - 0.045, 0.33, -0.74], [s * 0.875 + 0.045, 0.39, 0.84], STEEL, 0.01)]), B([-0.8, 0.36, -1.94], [0.8, 0.42, -1.78], STEEL), ...both((s) => [cyl(0.075, 0.05, '#ff5a4a', [s * 0.7, 0.62, -1.81], [H, 0, 0], 0.01)]), // running boards, back step, tail lamps
    ...both((s) => [B([s * 0.82 - 0.018, 1.62, -1.76], [s * 0.82 + 0.018, 1.656, 0.96], STEEL, 0.009), ...[-1.74, -0.84, 0.06, 0.94].map((z) => B([s * 0.82 - 0.015, 1.38, z - 0.015], [s * 0.82 + 0.015, 1.63, z + 0.015], STEEL, 0.008))]), // rails round the deck
    cyl(0.3, 0.07, STEEL, [0, 1.42, -1.48], [0, 0, 0], 0.01, 28), ...both((s) => [B([s * 0.335 - 0.025, 1.42, -1.6], [s * 0.335 + 0.025, 1.58, -1.4], TIRE, 0.008)]), // the turntable
  ]);
  g.userData.axles = [-1.2, 1.3].map((z) => { const a = new THREE.Group(); a.position.set(0, 0.35, z); g.add(a); lump(both((s) => [cyl(0.35, 0.25, TIRE, [s * 0.8, 0, 0], [0, 0, H], 0.012, 34), cyl(0.2, 0.27, STEEL, [s * 0.8, 0, 0], [0, 0, H], 0.008), cyl(0.075, 0.3, RED, [s * 0.8, 0, 0], [0, 0, H], 0.006, 18), ...[0, 1, 2, 3, 4].map((i) => cyl(0.022, 0.285, INK, [s * 0.8, Math.cos(i * 1.2566) * 0.135, Math.sin(i * 1.2566) * 0.135], [0, 0, H], 0, 10))]), a); return a; });

  // painted on: doors, shutters and lettering on either side, the back
  const X = (s) => (z, w) => ((s > 0 ? 1.8 - z : z + 1.8) / 3.6) * w;
  for (const s of [-1, 1]) pic(3.6, 1.55, (k, w, h) => drawSide(k, w, h, (z) => X(s)(z, w)), [s * 0.866, 1.125, 0], s * H, 1024, { transparent: true, parent: g });
  pic(1.7, 1.05, drawBack, [0, 0.875, -1.816], Math.PI, 512, { transparent: true, parent: g });

  // the ladder
  const hinge = new THREE.Group(), fly = new THREE.Group(), rung = (w, z) => cyl(0.02, w, STEEL, [0, 0, z], [0, 0, H], 0.006, 10); hinge.position.set(0, 1.5, -1.5); g.add(hinge); hinge.add(fly); fly.position.set(0, 0.03, FLY_IN);
  lump([...both((s) => [B([s * 0.27 - 0.03, -0.045, -0.12], [s * 0.27 + 0.03, 0.045, 2.3], STEEL)]), ...Array.from({ length: 8 }, (_, i) => rung(0.5, 0.1 + i * 0.3))], hinge);
  lump([...both((s) => [B([s * 0.2 - 0.025, -0.04, 0], [s * 0.2 + 0.025, 0.04, 2.2], '#eef3f7')]), ...Array.from({ length: 8 }, (_, i) => rung(0.38, 0.05 + i * 0.3))], fly);
  // the basket at the top (shown when the ladder's up; you stand in it to reach Kitbag)
  const basket = new THREE.Group(); basket.position.set(0, 0, reach); hinge.add(basket);
  lump([B([-0.55, -0.09, -0.55], [0.55, 0, 0.55], YELLOW, 0.015), ...both((s) => [B([s * 0.53 - 0.015, 0, -0.55], [s * 0.53 + 0.015, 0.34, 0.55], YELLOW, 0.01), B([-0.55, 0, s * 0.53 - 0.015], [0.55, 0.34, s * 0.53 + 0.015], YELLOW, 0.01)]),
    ...[0.56, 0.78].flatMap((y) => both((s) => [B([s * 0.53 - 0.02, y, -0.55], [s * 0.53 + 0.02, y + 0.04, 0.55], STEEL, 0.008), B([-0.55, y, s * 0.53 - 0.02], [0.55, y + 0.04, s * 0.53 + 0.02], STEEL, 0.008)])), ...both((s) => both((q) => [B([s * 0.53 - 0.022, 0, q * 0.53 - 0.022], [s * 0.53 + 0.022, 0.82, q * 0.53 + 0.022], STEEL, 0.008)]))], basket);
  for (let i = 0; i < 4; i++) pic(1.02, 0.22, drawHazard, [Math.sin(i * H) * 0.5615, 0.17, Math.cos(i * H) * 0.5615], i * H, 256, { parent: basket });
  basket.visible = false; Object.assign(g.userData, { ladder: hinge, fly, basket });
  return g;
}

const FONT = (px) => `${Math.round(px)}px Bangers, 'Comic Neue', sans-serif`;
const inked = (c, w, color) => { c.fillStyle = color; c.fill(); c.lineWidth = w; c.strokeStyle = INK; c.stroke(); };
// A roll-up shutter with its handle
function shutter(c, x0, x1, y0, y1, u) {
  c.beginPath(); c.roundRect(Math.min(x0, x1), y0, Math.abs(x1 - x0), y1 - y0, 0.03 * u); inked(c, 0.018 * u, STEEL);
  c.fillStyle = 'rgba(20,20,28,0.28)'; for (let y = y0 + 0.055 * u; y < y1 - 0.03 * u; y += 0.055 * u) c.fillRect(Math.min(x0, x1) + 0.02 * u, y, Math.abs(x1 - x0) - 0.04 * u, 0.012 * u);
  c.beginPath(); c.roundRect((x0 + x1) / 2 - 0.09 * u, y1 - 0.075 * u, 0.18 * u, 0.035 * u, 0.015 * u); inked(c, 0.012 * u, TIRE);
}
// One side, 3.6 m long: at(z) is where a place along the truck is on the picture (the front is at z 1.8), y goes up from the sill at 0.35
function drawSide(c, w, h, at) {
  const u = w / 3.6, Y = (y) => h - (y - 0.35) * u, span = (a, b) => [Math.min(at(a), at(b)), Math.abs(at(a) - at(b))]; c.clearRect(0, 0, w, h);
  { const [x, l] = span(-1.8, 1.8); c.fillStyle = '#ffffff'; c.fillRect(x, Y(0.84), l, 0.2 * u); c.fillStyle = YELLOW; c.fillRect(x, Y(0.615), l, 0.045 * u); }
  c.fillStyle = RED; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = FONT(0.16 * u); c.fillText('BRIGHT CITY FIRE DEPT.', at(0.06), Y(0.735));
  shutter(c, at(-1.72), at(-0.92), Y(1.33), Y(0.9), u); shutter(c, at(-0.84), at(0.0), Y(1.33), Y(0.9), u); shutter(c, at(0.08), at(0.92), Y(1.33), Y(0.9), u);
  // the door of the cab, its window and a gold 9
  { const [x, l] = span(1.08, 1.72), [gx, gl] = span(1.14, 1.66); c.beginPath(); c.roundRect(x, Y(1.84), l, 1.3 * u, 0.05 * u); c.lineWidth = 0.02 * u; c.strokeStyle = INK; c.stroke(); c.beginPath(); c.roundRect(gx, Y(1.78), gl, 0.42 * u, 0.04 * u); inked(c, 0.024 * u, GLASS); c.save(); c.clip(); c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.moveTo(gx + gl * 0.5, Y(1.78)); c.lineTo(gx + gl * 0.72, Y(1.78)); c.lineTo(gx + gl * 0.36, Y(1.36)); c.lineTo(gx + gl * 0.14, Y(1.36)); c.fill(); c.restore(); }
  c.beginPath(); c.arc(at(1.42), Y(1.08), 0.15 * u, 0, 7); inked(c, 0.018 * u, YELLOW); c.fillStyle = INK; c.font = FONT(0.23 * u); c.fillText('9', at(1.42), Y(1.07)); { const [x, l] = span(1.12, 1.24); c.beginPath(); c.roundRect(x, Y(1.29), l, 0.035 * u, 0.012 * u); inked(c, 0.01 * u, STEEL); }
  for (const z of [-1.2, 1.3]) { c.beginPath(); c.arc(at(z), Y(0.35), 0.43 * u, Math.PI, 0); c.closePath(); c.fillStyle = INK; c.fill(); }
}
// The back, 1.7 m wide: a shutter between two rows of stripes
function drawBack(c, w, h) {
  const u = w / 1.7; c.clearRect(0, 0, w, h); shutter(c, 0.45 * u, w - 0.45 * u, 0.1 * u, 0.72 * u, u);
  for (const s of [0, 1]) { c.save(); c.beginPath(); c.rect(s ? w - 0.36 * u : 0.06 * u, 0.1 * u, 0.3 * u, 0.44 * u); c.clip(); c.fillStyle = YELLOW; c.fillRect(0, 0, w, h); c.strokeStyle = RED; c.lineWidth = 0.075 * u; for (let i = -4; i < 8; i++) { const y = i * 0.15 * u; c.beginPath(); c.moveTo(s ? w - 0.4 * u : 0, y + (s ? 0 : 0.36 * u)); c.lineTo(s ? w : 0.4 * u, y + (s ? 0.36 * u : 0)); c.stroke(); } c.restore(); c.lineWidth = 0.014 * u; c.strokeStyle = INK; c.strokeRect(s ? w - 0.36 * u : 0.06 * u, 0.1 * u, 0.3 * u, 0.44 * u); }
  c.fillStyle = '#ffffff'; c.fillRect(0.45 * u, 0.8 * u, w - 0.9 * u, 0.12 * u); c.fillStyle = RED; c.font = FONT(0.1 * u); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('KEEP BACK. HONK!', w / 2, 0.862 * u);
}
function drawHazard(c, w, h) { c.fillStyle = YELLOW; c.fillRect(0, 0, w, h); c.strokeStyle = INK; c.lineWidth = h * 0.42; for (let x = -h; x < w + h; x += h * 0.95) { c.beginPath(); c.moveTo(x, h * 1.2); c.lineTo(x + h * 1.1, -h * 0.2); c.stroke(); } c.lineWidth = h * 0.08; c.strokeRect(0, 0, w, h); }
