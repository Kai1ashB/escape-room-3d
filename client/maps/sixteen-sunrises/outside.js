// Station Heron from outside: rounded hulls round the twelve boxes, their ribs, rails and names, and what's
// bolted on. Nobody gets nearer than x = 18.8 out there, so only what sticks out past that can be touched.
import * as THREE from 'three';
import * as D from './data.js';
import * as X from './textures.js';

const { HUB, WALL, LONG, HALF, HIGH, HUB_Y } = D, H = Math.PI / 2;
const OFF = 0.62, SIDE = HALF + WALL + OFF, ROOF = HIGH + WALL + OFF, END = LONG + WALL; // how far the hull stands off the walls, and where that puts it

// a box with round corners as a loop of points, counterclockwise
const loop = (a0, a1, b0, b1, r, n = 10) => { const out = []; [[a1 - r, b1 - r], [a0 + r, b1 - r], [a0 + r, b0 + r], [a1 - r, b0 + r]].forEach(([a, b], k) => { for (let i = 0; i <= n; i++) { const q = (k + i / n) * H; out.push([a + Math.cos(q) * r, b + Math.sin(q) * r]); } }); return out; };
const round = (off) => loop(-HALF - WALL - off, HALF + WALL + off, -WALL - off, HIGH + WALL + off, Math.max(0.02, off * 3.05));
const square = (off) => loop(-HUB - WALL - off, HUB + WALL + off, -HUB - WALL - off, HUB + WALL + off, Math.max(0.02, off * 3.05));
// a skin through loops of points: rows are [how far along, loop]; place puts a point where it belongs. The pattern
// lies straight on the flat sides, whatever the corners do from row to row, and closes on a whole number of repeats
const skin = (rows, place, per = 3) => {
  const n = rows[0][1].length, k = n / 4, last = k - 1, along = ([a, b], side) => [-a, -b, a, b][side]; // sides: top, left, bottom, right
  const across = (l) => l.reduce((s, p, i) => s + Math.hypot(p[0] - l[(i + n - 1) % n][0], p[1] - l[(i + n - 1) % n][1]), 0), big = rows.map((q) => q[1]).reduce((a, b) => (across(b) > across(a) ? b : a)), at = [0];
  for (let i = 1; i <= n; i++) at.push(at[i - 1] + Math.hypot(big[i % n][0] - big[i - 1][0], big[i % n][1] - big[i - 1][1]));
  const from = [0, 1, 2, 3].map((q) => at[q * k + last] - along(big[q * k + last], q)), fit = Math.max(1, Math.round(at[n] / per)) / at[n], pos = [], uv = [], index = [];
  for (const [w, l] of rows) for (let i = 0; i <= n; i++) {
    const q = Math.floor(i / k) % 4, j = i % k, a = q ? from[q - 1] + along(l[q * k], q - 1) : from[3] + along(l[0], 3) - at[n], b = from[q] + along(l[q * k + last], q);
    pos.push(...place(l[i % n][0], l[i % n][1], w)); uv.push((i === n ? a + at[n] : a + ((b - a) * j) / last) * fit, w / per);
  }
  for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
  const q = g.attributes.normal, v = new THREE.Vector3(), u = new THREE.Vector3(); for (let j = 0; j < rows.length; j++) { const a = j * (n + 1), b = a + n; v.fromBufferAttribute(q, a).add(u.fromBufferAttribute(q, b)).normalize(); q.setXYZ(a, v.x, v.y, v.z); q.setXYZ(b, v.x, v.y, v.z); }
  return g;
};
const out3 = (u, v, w) => [u, v, -w], up3 = (a, b, w) => [a, w, b];

export function dressHull({ G, M, HULL, TINT, bake, bb, mats, tex, picMat, solid, add, mesh, deaf, root }) {
  const z = mats('out'), white = M('out', '#e3e8ea', { roughness: 0.6 }), steel = M('out', '#a9b3b8', { roughness: 0.55 });
  // one closed ring standing up from the hull, with square edges
  const rib = (w0, w1, off, high, mat, frame, shape = round, place = out3) => { for (const [a, b] of [[[w0, off], [w0, off + high]], [[w0, off + high], [w1, off + high]], [[w1, off + high], [w1, off]]]) bake(skin([[a[0], shape(a[1])], [b[0], shape(b[1])]], place), mat, undefined, undefined, null, frame); };
  const bend = (w0, w1, o0, o1, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * H; return [w0 + (w1 - w0) * Math.sin(t), o1 + (o0 - o1) * Math.cos(t)]; });

  // ----- The hull of every module: a round skin, four ribs, a band in its color, and a rim round its end -----
  for (const { id } of D.MODULES) {
    const g = G[id], band = M('out', TINT[id], { roughness: 0.6 });
    bake(skin([[0, round(OFF)], ...bend(11.3, END - 0.015, OFF, 0.3).map(([w, o]) => [w, round(o)])], out3), HULL, undefined, undefined, null, g);
    bake(skin([[END - 0.015, round(0.3)], [END - 0.015, round(0.004)]], out3), steel, undefined, undefined, null, g);
    for (const w of [0.7, 3.9, 8.1, 11.0]) rib(w, w + 0.2, OFF - 0.02, 0.1, white, g);
    rib(10.2, 10.85, OFF - 0.02, 0.05, band, g);
  }

  // ----- The Hub's two ends, with her name round the top one -----
  for (const [y, s] of [[HUB_Y[1], 1], [HUB_Y[0], -1]]) {
    const end = y + s * WALL, rows = [[y - s * 1.7, square(0.35)], ...bend(end - s * 0.5, end - s * 0.012, 0.35, 0.05).map(([w, o]) => [w, square(o)])]; if (s < 0) rows.reverse();
    bake(skin(rows, up3), HULL);
  }
  { const name = picMat('out', tex(1536, 160, (c, w, h) => { c.fillStyle = '#dfe5e7'; c.fillRect(0, 0, w, h); X.fit(c, 'STATION HERON', w / 2, h * 0.54, w * 0.96, Math.round(h * 0.94)); }), 0.1); for (let k = 0; k < 4; k++) { const a = k * H, r = HUB + WALL + 0.35 + 0.03; bake(new THREE.PlaneGeometry(8.64, 0.9), name, [Math.sin(a) * r, 18.6, Math.cos(a) * r], [0, a, 0]); } }

  // ----- Ducts up the four inside corners, from deck to deck -----
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (SIDE + 0.36), q = sz * (SIDE + 0.36); bake(new THREE.CylinderGeometry(0.42, 0.42, 16.4, 28), white, [x, 8.5, q]);
    for (const [y, f] of [[16.7, 1], [0.3, -1]]) bake(new THREE.SphereGeometry(0.42, 28, 8, 0, Math.PI * 2, 0, H), white, [x, y, q], [f > 0 ? 0 : Math.PI, 0, 0], [1, 0.6, 1]);
    for (const y of [2.1, 5.3, 8.5, 11.7, 14.9]) bake(new THREE.CylinderGeometry(0.47, 0.47, 0.22, 28), y === 5.3 || y === 11.7 ? z.orange : steel, [x, y, q]);
    for (const [a, b] of [[0.62, -0.24], [-0.24, 0.62]]) bake(new THREE.CylinderGeometry(0.09, 0.09, 15.6, 12), steel, [x + sx * a, 8.5, q + sz * b]);
  }

  // ----- On the sides that can be seen from the truss: names, rails, and boxes of this and that -----
  const box = (id, s, w, v, wide, high, deep, mat) => bake(new THREE.BoxGeometry(deep, high, wide), mat, [s * (SIDE + deep / 2 - 0.02), v, -w], undefined, null, G[id]);
  const rail = (id, s, v, w0, w1) => { const u = s * (SIDE + 0.17); bake(new THREE.CapsuleGeometry(0.045, w1 - w0, 6, 12), z.orange, [u, v, -(w0 + w1) / 2], [H, 0, 0], null, G[id]); const n = Math.max(2, Math.round((w1 - w0) / 1.3) + 1); for (let i = 0; i < n; i++) box(id, s, w0 + ((w1 - w0) * i) / (n - 1), v, 0.07, 0.07, 0.19, steel); };
  for (const q of D.MODULES) for (const s of { fore: [1], aft: [-1], starboard: [1, -1], port: [] }[q.side]) {
    const sign = picMat('out', tex(768, 160, (c, w, h) => X.drawDoorSign(c, w, h, { m: q })), 0.14); box(q.id, s, 6.1, 2.1, 3.48, 0.8, 0.06, steel); bake(new THREE.PlaneGeometry(3.36, 0.7), sign, [s * (SIDE + 0.056), 2.1, -6.1], [0, s * H, 0], null, G[q.id]);
    rail(q.id, s, 1.02, 4.5, 7.7); if (q.id !== 'water') rail(q.id, s, 3.2, 1.3, 3.5);
  }
  const lids = (id, s, rows) => { for (const [w, v, wide, high, deep = 0.3, mat = white] of rows) { box(id, s, w, v, wide, high, deep, mat); box(id, s, w, v, wide * 0.72, high * 0.66, deep + 0.03, steel); } };
  lids('cargo', 1, [[2.4, 1.7, 1.5, 1.1, 0.34]]); lids('command', 1, [[2.0, 1.7, 1.2, 0.9], [3.2, 1.55, 0.6, 0.6, 0.22]]); lids('power', 1, [[1.7, 1.75, 1.0, 1.0, 0.36], [2.95, 1.75, 1.0, 1.0, 0.36]]); lids('lab', -1, [[2.0, 1.7, 1.3, 1.2]]); lids('quarters', -1, [[2.7, 1.6, 1.0, 0.8]]);
  lids('berth', 1, [[2.3, 1.8, 1.5, 1.1]]); lids('berth', -1, [[2.0, 1.6, 1.0, 1.0]]); lids('airlock', 1, [[2.6, 1.7, 0.9, 1.2]]); lids('airlock', -1, [[2.3, 1.7, 1.4, 0.9]]); lids('comms', -1, [[2.3, 1.7, 1.6, 1.0]]);
  // the Waterworks' two tanks, strapped on
  for (const v of [1.15, 2.75]) { const r = 0.66, u = -(SIDE + 0.62); bake(new THREE.CapsuleGeometry(r, 1.2, 10, 32), M('out', '#d7e6ee', { roughness: 0.4 }), [u, v, -2.4], [H, 0, 0], null, G.water); for (const w of [1.95, 2.85]) bake(new THREE.CylinderGeometry(r + 0.02, r + 0.02, 0.16, 32), z.blue, [u, v, -w], [H, 0, 0], null, G.water); }
  // the Cargo Hold's round hatch, and its wheel
  { const u = SIDE, p = [u, 2.1, -9.2]; bake(new THREE.CylinderGeometry(0.86, 0.92, 0.18, 40), steel, [u + 0.07, p[1], p[2]], [0, 0, -H], null, G.cargo); bake(new THREE.CylinderGeometry(0.7, 0.74, 0.12, 40), white, [u + 0.2, p[1], p[2]], [0, 0, -H], null, G.cargo); bake(new THREE.TorusGeometry(0.3, 0.035, 10, 32), z.orange, [u + 0.34, p[1], p[2]], [0, H, 0], null, G.cargo); for (let i = 0; i < 3; i++) bake(new THREE.BoxGeometry(0.035, 0.04, 0.58), z.orange, [u + 0.34, p[1], p[2]], [(i * Math.PI) / 3, 0, 0], null, G.cargo); bake(new THREE.CylinderGeometry(0.05, 0.06, 0.14, 14), steel, [u + 0.29, p[1], p[2]], [0, 0, -H], null, G.cargo); }

  // ----- The antenna: it hangs out over the edge and looks straight down, so it only sees the Earth when she's upright -----
  {
    const g = G.comms, w = 9.4, u = SIDE + 1.75, v = 2.6; bake(new THREE.CylinderGeometry(0.1, 0.1, 1.8, 16), steel, [SIDE + 0.88, v, -w], [0, 0, H], null, g); bake(new THREE.CylinderGeometry(0.3, 0.34, 0.16, 24), white, [SIDE + 0.06, v, -w], [0, 0, H], null, g); bake(new THREE.SphereGeometry(0.2, 24, 16), z.orange, [u, v, -w], undefined, null, g); bake(new THREE.CylinderGeometry(0.09, 0.14, 0.34, 18), steel, [u, v - 0.26, -w], undefined, null, g);
    const f = 0.8, R = 1.4, dish = []; for (let i = 0; i <= 12; i++) { const r = (R * i) / 12; dish.push(new THREE.Vector2(r, -(r * r) / (4 * f))); } dish.push(new THREE.Vector2(R + 0.02, -(R * R) / (4 * f) - 0.03)); for (let i = 12; i >= 0; i--) { const r = (R * i) / 12; dish.push(new THREE.Vector2(r * 0.985, -(r * r) / (4 * f) - 0.045)); }
    bake(new THREE.LatheGeometry(dish.reverse(), 48), white, [u, v - 0.4, -w], undefined, null, g); for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3, p = new THREE.Vector3(Math.cos(a) * 1.05, -0.4, Math.sin(a) * 1.05), q = new THREE.Vector3(0, -f - 0.1, 0), d = q.clone().sub(p), c = new THREE.CylinderGeometry(0.018, 0.018, d.length(), 8); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); const m = p.add(q).multiplyScalar(0.5); bake(c, steel, [u + m.x, v - 0.4 + m.y, -w + m.z], undefined, null, g); }
    bake(new THREE.CylinderGeometry(0.1, 0.06, 0.24, 18), z.orange, [u, v - 0.4 - f - 0.08, -w], undefined, null, g);
  }

  // ----- Radiators on the roofs of Power and the Lab, folded like a screen -----
  { const face = M('out', '#ffffff', { map: tex(512, 384, X.drawRadiator), roughness: 0.55 }); for (const id of ['power', 'lab']) { const g = G[id], w = 6.1, y0 = ROOF + 0.75; bake(new THREE.CylinderGeometry(0.13, 0.17, 0.9, 18), steel, [0, ROOF + 0.4, -w], undefined, null, g); for (let k = 0; k <= 4; k++) bake(new THREE.CylinderGeometry(0.06, 0.06, 2.9, 14), steel, [k % 2 ? -0.16 : 0.16, y0 + k * 1.45, -w], [H, 0, 0], null, g); for (let k = 0; k < 4; k++) bake(new THREE.BoxGeometry(0.05, 1.4, 2.8), face, [0, y0 + (k + 0.5) * 1.45, -w], [0, 0, (k % 2 ? -1 : 1) * Math.atan2(0.32, 1.45)], null, g); } }

  // ----- Small thrusters on the outer corners, four nozzles to a box -----
  for (const [id, v, f] of [['power', ROOF, 1], ['lab', ROOF, 1], ['cargo', -WALL - OFF, -1], ['water', -WALL - OFF, -1]]) for (const s of [-1, 1]) { const g = G[id], p = [s * 4.6, v + f * 0.2, -9.4]; bake(new THREE.BoxGeometry(0.5, 0.46, 0.5), white, p, undefined, null, g); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) bake(new THREE.CylinderGeometry(0.06, 0.14, 0.24, 18), steel, [p[0] + dx * 0.36, p[1] + f * 0.04, p[2] + dz * 0.36], dx ? [0, 0, dx * H] : [-dz * H, 0, 0], null, g); }

  // ----- The starboard ends, which people float right up to -----
  const frame = (u0, u1, y0, y1, mat, b = 0.14, d = 0.05) => { const x0 = 18.8 - 0.01, x1 = 18.8 + d; bb([x0, y0 - b, u0 - b], [x1, y0, u1 + b], mat); bb([x0, y1, u0 - b], [x1, y1 + b, u1 + b], mat); bb([x0, y0, u0 - b], [x1, y1, u0], mat); bb([x0, y0, u1], [x1, y1, u1 + b], mat); };
  { const y = D.MODULE.comms.y; frame(-2.6, 2.6, y + 1.6, y + 3.5, white); for (const s of [-1, 1]) frame(...(s < 0 ? [-2.9, -1.6] : [1.6, 2.9]), 1.35, 2.75, white); frame(-1, 1, 0.3, 2.5, z.orange, 0.1); }
  for (const [id, y] of [['berth', 3.05], ['comms', 16.8]]) { const p = mesh(new THREE.PlaneGeometry(1.5, 0.34), picMat('out', tex(512, 116, (c, w, h) => X.drawDoorSign(c, w, h, { m: D.MODULE[id] })), 0.3), [18.83, y, 0], root, [0, H, 0]); p.raycast = () => {}; bb([18.79, y - 0.19, -0.77], [18.815, y + 0.19, 0.77], steel); }
  for (const s of [-1, 1]) { bake(new THREE.CylinderGeometry(0.15, 0.17, 0.12, 28), steel, [18.86, 9.75, s * 1.6], [0, 0, -H]); bake(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 28), z.lamp, [18.925, 9.75, s * 1.6], [0, 0, -H]); }
  // what the arm's shoulder and the truss's pole are bolted to
  bb([17.4, 4.75, -5.3], [18.79, 5.85, -3.9], steel); bake(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 32), white, [18.85, 11.7, 0], [0, 0, H]); for (let i = 0; i < 8; i++) bake(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 6), steel, [18.915, 11.7 + Math.cos((i * Math.PI) / 4) * 0.32, Math.sin((i * Math.PI) / 4) * 0.32], [0, 0, H]);

  // ----- The docking adapter: a funnel from the square hatch to the Pelican's round ring, there once it's out of Cargo -----
  const adapter = add(new THREE.Group()), cone = M('out', '#8f999f', { roughness: 0.55, side: THREE.DoubleSide }), place = (a, b, w) => [18.8 + w, 1.4 + b, a], AY = 1.35, AR = 0.71;
  const mouth = (hz, hy, dy, r) => loop(-hz, hz, dy - hy, dy + hy, r, 14).reverse(); deaf(mesh(skin([[-0.2, mouth(0.998, 1.098, 0, 0.02)], [-0.18, mouth(0.99, 1.09, 0, 0.05)], [0.02, mouth(AR + 0.03, AR + 0.03, AY - 1.4, AR + 0.03)], [0.05, mouth(AR, AR, AY - 1.4, AR)]], place), cone, [0, 0, 0], adapter));
  deaf(mesh(new THREE.TorusGeometry(AR, 0.045, 14, 64), z.orange, [18.845, AY, 0], adapter, [0, H, 0])); for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 + H / 3; deaf(mesh(new THREE.BoxGeometry(0.07, 0.1, 0.14), steel, [18.8, AY + Math.cos(a) * (AR + 0.08), Math.sin(a) * (AR + 0.08)], adapter, [a, 0, 0])); }
  const block = solid([18.7, AY - AR - 0.03, -AR - 0.03], [18.89, AY + AR + 0.03, AR + 0.03], adapter); adapter.visible = false; block.visible = false;
  return { adapter, adapterSolid: block };
}
