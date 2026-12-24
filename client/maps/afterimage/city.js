// The city around Afterimage: a skyline on a warm wet night in 2088, streams of flying cars, holograms, and
// the outside of Smooth Tower. All of it is one group, so the glass elevator can let it slide past
// (client.js moves the group while you ride). Nothing here can be touched.
import * as THREE from 'three';
import * as D from './data.js';
import * as X from './textures.js';

const { C } = X, H = Math.PI / 2;
export const SKY = '#2a0f52', STREET_Y = -45;

export function buildCity(K, S, m) {
  const { root, bb, cyl, rod, bake, mesh, deaf, keep, group, tex } = K, r = D.seeded(2088), between = (a, b) => a + r() * (b - a), pick = (l) => l[Math.floor(r() * l.length)];
  root.userData.noCeiling = true;

  // ---------- The sky: violet up high, hot pink at the edge, and a very large moon ----------
  const dome = m.dome = group(); keep(dome);
  const sky = tex(16, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); for (const [k, v] of [[0, '#0d0524'], [0.3, '#1c0a40'], [0.42, '#3a1068'], [0.485, '#8a1f7c'], [0.5, '#c4307c'], [0.53, '#5a1a6e'], [0.62, SKY], [1, '#120628']]) g.addColorStop(k, v); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const ball = mesh(new THREE.SphereGeometry(186, 32, 24), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide, fog: false, depthWrite: false }), [0, 0, 0], dome); ball.renderOrder = -10; ball.castShadow = ball.receiveShadow = false;
  const face = tex(512, 512, (c, w) => { c.clearRect(0, 0, w, w); const g = c.createRadialGradient(w * 0.42, w * 0.4, 0, w / 2, w / 2, w * 0.49); g.addColorStop(0, '#fff6e8'); g.addColorStop(0.75, '#ffc9d8'); g.addColorStop(1, '#ff8fb8'); c.fillStyle = g; c.beginPath(); c.arc(w / 2, w / 2, w * 0.485, 0, 7); c.fill(); c.fillStyle = 'rgba(200,96,150,0.32)'; for (const [x, y, q] of [[0.34, 0.36, 0.1], [0.52, 0.28, 0.06], [0.62, 0.5, 0.13], [0.4, 0.62, 0.08], [0.55, 0.74, 0.05], [0.27, 0.54, 0.05]]) { c.beginPath(); c.arc(x * w, y * w, q * w, 0, 7); c.fill(); } });
  const moon = mesh(new THREE.CircleGeometry(27, 48), new THREE.MeshBasicMaterial({ map: face, transparent: true, fog: false, depthWrite: false }), [168, 44, -52], dome); moon.lookAt(0, 0, 0); moon.renderOrder = -9; for (const o of [ball, moon]) { deaf(o); o.userData.noCeiling = true; }

  // ---------- Towers ----------
  const skins = [[C.blue, 0.4, '#0f0a26'], [C.pink, 0.3, '#160a26'], ['#ffd9a0', 0.36, '#120b22'], [C.violet, 0.42, '#0e0826'], ['#9fd8ff', 0.5, '#0b0d26'], [C.acid, 0.2, '#130c24']].map(([tint, busy, base], i) => { const o = new THREE.MeshBasicMaterial({ map: K.tile(1024, 1024, (c, w, h) => X.windows(c, w, h, { seed: i + 3, cols: 32, rows: 16, tint, busy, base })) }); o.userData.noCast = true; return o; });
  const lid = new THREE.MeshBasicMaterial({ color: '#150c2a' }); lid.userData.noCast = true;
  const tower = (x0, z0, x1, z1, top, skin) => { bb([x0, STREET_Y, z0], [x1, top, z1], skin, 51.2); bb([x0 + 0.2, top, z0 + 0.2], [x1 - 0.2, top + 0.5, z1 - 0.2], lid); };
  const strip = (a, b, color) => bb(a, b, S.lit(color, 1.5));
  // where nothing may stand: the roof, the tower, the street between them, the lanes, and two roads for the far traffic
  const FREE = [[-24, -34, 24, 23], [21, -20, 64, 20], [6, -99, 22, 99], [58, -99, 101, 99], [96, -17, 128, 17], [-200, 46, 300, 58], [-200, -58, 300, -46]];
  const clear = (x0, z0, x1, z1) => FREE.every(([a, b, c, d]) => x1 < a || x0 > c || z1 < b || z0 > d);
  for (let gx = -112; gx <= 196; gx += 22) for (let gz = -116; gz <= 116; gz += 22) {
    const w = between(9, 17), d = between(9, 17), x = gx + between(-3, 3), z = gz + between(-3, 3), box = [x - w / 2, z - d / 2, x + w / 2, z + d / 2]; if (!clear(...box)) continue;
    const far = Math.max(Math.abs(z), x < 0 ? -x : x - 100), top = far < 45 ? between(12, 62) : between(34, 142), skin = pick(skins); tower(...box, top, skin);
    if (r() < 0.55) { const q = between(0.5, 0.75), up = top + between(6, 26); bb([x - (w / 2) * q, top, z - (d / 2) * q], [x + (w / 2) * q, up, z + (d / 2) * q], skin, 51.2); rod([x, up, z], [x, up + between(4, 12), z], 0.16, lid, 5); }
    if (r() < 0.5) { const color = pick([C.pink, C.blue, C.acid, C.violet, C.lime]), sx = r() < 0.5 ? box[0] : box[2], sz = z > 0 ? box[1] : box[3]; strip([sx - 0.25, top - between(14, 40), sz - 0.25], [sx + 0.25, top, sz + 0.25], color); if (r() < 0.5) strip([box[0] - 0.12, top - 0.6, box[1] - 0.12], [box[2] + 0.12, top - 0.1, box[3] + 0.12], color); }
  }
  // the near ones, with something to look at
  const screen = (w, h, pos, ry, o, px = 1024) => { const q = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex(px, Math.round((px * h) / w), (c, a, b) => X.billboard(c, a, b, o)), color: '#c9c9c9' }), pos, root, [0, ry, 0]); deaf(q); const n = [Math.sin(ry), Math.cos(ry)], t = [Math.cos(ry), -Math.sin(ry)]; for (const [u, v, a, b] of [[0, h / 2 + 0.15, w / 2 + 0.3, 0.15], [0, -h / 2 - 0.15, w / 2 + 0.3, 0.15], [-w / 2 - 0.15, 0, 0.15, h / 2], [w / 2 + 0.15, 0, 0.15, h / 2]]) bake(new THREE.BoxGeometry(a * 2, b * 2, 0.5), lid, [pos[0] + t[0] * u - n[0] * 0.05, pos[1] + v, pos[2] + t[1] * u - n[1] * 0.05], [0, ry, 0]); return q; };
  tower(-20, 25, 5, 42, 30, skins[2]); screen(17, 9.4, [-7, 12, 24.7], Math.PI, { t: 'SOUP UNTIL SUNRISE', sub: 'MOTH TEA · THE ROOF, HALIDE STREET', bg: C.acid, art: X.bowl });
  tower(-46, -20, -26, 16, 44, skins[3]); screen(15, 9, [-25.7, 13, -2], H, { t: 'SLEEP IS FREE', sub: 'BROUGHT TO YOU BY NOBODY AT ALL', bg: C.pink, art: X.cloud }); screen(5, 16, [-25.7, 14, 11.4], H, { t: 'UP', bg: C.blue }, 512);
  tower(130, -24, 150, 22, 124, skins[0]); screen(22, 13, [129.7, 112, -7], -H, { t: 'GET HOME SAFE', sub: 'LOOK LEFT. LOOK RIGHT. LOOK LEFT AGAIN.', bg: C.acid, art: X.duck }); screen(8, 20, [129.7, 110, 13], -H, { t: 'WARM RAIN', sub: 'ALL WEEK', bg: C.blue, art: X.cloud }, 512);
  for (const z of [-15, 15]) { const s = Math.sign(z); for (const [x, y, t, bg, art] of [[66, 58, 'NOODLES', C.pink, X.bowl], [90, 66, 'DUCKS WELCOME', C.lime, X.duck]]) { const zz = s * 104; tower(x - 9, Math.min(zz, zz + s * 12), x + 9, Math.max(zz, zz + s * 12), y + 60, skins[(x + (s > 0 ? 1 : 0)) % 6]); screen(15, 10, [x, y + 46, zz - s * 0.4], s > 0 ? Math.PI : 0, { t, bg, art }); } }
  // the street, very far down, and Moth Tea's own building
  { const road = new THREE.MeshBasicMaterial({ map: K.tile(256, 256, (c, w, h) => { c.fillStyle = '#1b0c38'; c.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { c.fillStyle = ['rgba(255,46,136,0.5)', 'rgba(25,227,255,0.45)', 'rgba(242,255,43,0.4)'][i % 3]; c.fillRect((i * 53) % w, (i * 97) % h, 3, 10); } }) }); road.userData.noCast = true; bb([-140, STREET_Y - 1, -140], [240, STREET_Y, 140], road, 40); }
  bb([-13.9, STREET_Y, -8.9], [7.9, -0.42, 8.9], skins[2], 51.2); for (const y of [-3, -9]) strip([7.85, y, -8.6], [8.0, y + 0.18, 8.6], y === -3 ? C.pink : C.blue);

  // ---------- Smooth Tower, from outside: sheets that are only there from the front, so the windows inside look out ----------
  const facade = new THREE.MeshBasicMaterial({ map: K.tile(1024, 1024, X.smoothFacade), color: '#9aa6cf' }); facade.userData.noCast = true;
  const sheet = (p, u, v, holes = []) => { // p: a corner; u, v: [axis, length]; its front is where u x v points
    const cuts = (len, k) => [...new Set([0, len, ...holes.flatMap((q) => [q[k], q[k + 1]])])].sort((a, b) => a - b), us = cuts(u[1], 0), vs = cuts(v[1], 2), pos = [], uv = [], n = [0, 0, 0], ax = { x: 0, y: 1, z: 2 };
    const at = (a, b) => { const q = [...p]; q[ax[u[0][0]]] += a * (u[0][1] === '-' ? -1 : 1); q[ax[v[0][0]]] += b; return q; };
    for (let i = 0; i + 1 < us.length; i++) for (let j = 0; j + 1 < vs.length; j++) { const [a, b, c, d] = [us[i], us[i + 1], vs[j], vs[j + 1]]; if (holes.some((q) => a >= q[0] && b <= q[1] && c >= q[2] && d <= q[3])) continue; for (const [s, t] of [[a, c], [b, c], [b, d], [a, c], [b, d], [a, d]]) { pos.push(...at(s, t)); uv.push(s / 24, t / 24); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => n[i % 3]), 3)); g.computeVertexNormals();
    const o = mesh(g, facade); o.castShadow = o.receiveShadow = false; keep(o); return deaf(o);
  };
  const T0 = STREET_Y, TOP = 136, tall = TOP - T0, Z = 15;
  sheet([23.98, T0, -Z], ['z', 2 * Z], ['y', tall], [[Z - 2.4, Z + 2.4, -T0 - 0.4, -T0 + 3.6]]); // west: the way in
  sheet([24, T0, Z], ['x', 28], ['y', tall]); sheet([52, T0, -Z], ['x-', 28], ['y', tall]); // south, north
  sheet([52, 98.4, Z], ['x', 6], ['y', TOP - 98.4]); sheet([58, 98.4, -Z], ['x-', 6], ['y', TOP - 98.4]);
  sheet([52.02, T0, Z], ['z-', 2 * Z], ['y', 98.4 - T0], [[Z - 1.5, Z + 1.5, -T0 - 0.05, -T0 + 2.75], [Z - 1.5, Z + 1.5, 60 - T0 - 0.05, 60 - T0 + 2.75]]); // east, with the glass elevator's doors
  sheet([58.02, 98.4, Z], ['z-', 2 * Z], ['y', TOP - 98.4], [[Z - 3.2, Z + 3.2, 0, 6.2]]);
  bb([52, 98.2, -Z], [61.5, 98.4, Z], lid); bb([52, 98.4, -Z], [58, 99.68, -Z + 0.2], lid);
  for (const z of [-Z, Z]) strip([23.85, -30, z - 0.15], [24.15, 134, z + 0.15], '#e9f6ff');
  const name = mesh(new THREE.PlaneGeometry(22, 4.4), new THREE.MeshBasicMaterial({ transparent: true, map: tex(1024, 205, (c, w, h) => { c.clearRect(0, 0, w, h); X.text(c, 'SMOOTH TRAFFIC', w / 2, h * 0.54, `italic ${X.UI(h * 0.72)}`, '#ffffff', { max: w * 0.96 }); }) }), [23.9, 31, 0], root, [0, -H, 0]); deaf(name);
  // the elevator's rails, going up past the glass
  for (const z of [-2.35, 2.35]) for (const x of [52.25, 55.9]) bb([x - 0.08, -40, z - 0.08], [x + 0.08, 98, z + 0.08], S.steel); for (let y = -36; y < 98; y += 6) for (const z of [-2.35, 2.35]) { bb([52.25, y, z - 0.05], [55.9, y + 0.12, z + 0.05], S.steel); strip([54, y + 0.02, z - 0.07], [54.2, y + 0.1, z + 0.07], y % 12 ? C.blue : C.pink); }
  // the building on the far side of the lanes: its top is the way home
  bb([98.5, STREET_Y, -13], [126, 99.4, 13], skins[4], 51.2);

  // ---------- Holograms ----------
  const holo = (w, h, draw, o, px = 512) => new THREE.MeshBasicMaterial({ map: tex(px, Math.round((px * h) / w), (c, a, b) => draw(c, a, b, o)), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const moth = m.moth = group([-10.4, 8.4, -5.8]), wing = holo(1, 1, X.mothWing); moth.wings = [1, -1].map((s) => { const g = group([0, 0, 0], moth), o = mesh(new THREE.PlaneGeometry(4.2, 4.6).translate(2.1, 0, 0), wing, [0, 0, 0], g); deaf(o); if (s < 0) g.scale.x = -1; g.side = s; return g; }); deaf(mesh(new THREE.CapsuleGeometry(0.16, 1.7, 6, 12), new THREE.MeshBasicMaterial({ color: '#ffe0f0', transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }), [0, 0, 0], moth));
  const koi = m.koi = group([14, 27, 0]); deaf(mesh(new THREE.PlaneGeometry(15, 6), holo(15, 6, X.koi, undefined, 1024), [0, 0, 0], koi, [0, H, 0]));
  m.bands = [[-7, 26, 33.5, 17, 'EVERYBODY EATS', C.pink], [140, 131, -1, 26, 'GOOD NIGHT · GOOD NIGHT', C.blue], [-36, 34, -2, 21, 'STAY UP LATE', C.acid]].map(([x, y, z, R, t, color], i) => { const o = mesh(new THREE.CylinderGeometry(R, R, 4, 48, 1, true), new THREE.MeshBasicMaterial({ map: tex(2048, 128, (c, w, h) => X.band(c, w, h, { t, color })), transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, opacity: 0.8 }), [x, y, z]); o.userData.spin = i % 2 ? 0.06 : -0.05; return deaf(o); });

  // ---------- Flying cars ----------
  const car = [[new THREE.BoxGeometry(1.9, 0.5, 4.3), '#ffffff', [0, 0, 0]], [new THREE.CylinderGeometry(0.62, 0.95, 0.55, 4, 1).rotateY(H / 2).scale(1.25, 1, 2.3), '#141022', [0, 0.5, 0.15]], [new THREE.BoxGeometry(1.7, 0.2, 0.7), '#ffffff', [0, 0.0, -2.3]], [new THREE.BoxGeometry(2.02, 0.16, 3.5), '#2a2440', [0, -0.26, 0]], [new THREE.BoxGeometry(0.3, 0.42, 0.9), '#2a2440', [-0.95, 0.1, 1.6]], [new THREE.BoxGeometry(0.3, 0.42, 0.9), '#2a2440', [0.95, 0.1, 1.6]]];
  const lamps = [[new THREE.BoxGeometry(0.46, 0.13, 0.06), '#fff7d0', [-0.6, 0.06, -2.66]], [new THREE.BoxGeometry(0.46, 0.13, 0.06), '#fff7d0', [0.6, 0.06, -2.66]], [new THREE.BoxGeometry(1.7, 0.09, 0.05), '#ff2e66', [0, 0.1, 2.17]], [new THREE.BoxGeometry(1.3, 0.05, 3.2), '#19c9ff', [0, -0.36, 0]]];
  const bodyGeo = K.painted(car).geometry, lampGeo = K.painted(lamps).geometry, bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.25, emissive: '#ffffff', emissiveIntensity: 0.05 }), lampMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, color: new THREE.Color(1.5, 1.5, 1.5) });
  const paints = [C.pink, C.blue, C.acid, '#f4f0ff', C.violet, '#ff7a2f', C.lime, '#5560a8'];
  // One batch of cars: { cars: [{ x, y, z, ry }...], set() } — the client moves them and calls set()
  const fleet = (n) => { const a = new THREE.InstancedMesh(bodyGeo, bodyMat, n), b = new THREE.InstancedMesh(lampGeo, lampMat, n), o4 = new THREE.Object3D(); for (const q of [a, b]) { q.frustumCulled = false; q.castShadow = q.receiveShadow = false; keep(q); deaf(q); q.userData.noCeiling = true; } for (let i = 0; i < n; i++) a.setColorAt(i, new THREE.Color(paints[(i * 5 + 3) % 8])); return { meshes: [a, b], put(i, x, y, z, ry, k = 1, tilt = 0) { o4.position.set(x, y, z); o4.rotation.set(tilt, ry, 0, 'YXZ'); o4.scale.setScalar(Math.max(0.001, k)); o4.updateMatrix(); a.setMatrixAt(i, o4.matrix); b.setMatrixAt(i, o4.matrix); }, set() { a.instanceMatrix.needsUpdate = b.instanceMatrix.needsUpdate = true; } }; };
  m.fleet = fleet;
  // the streams that just go by: along the street between the roof and the tower, and two far roads
  m.streams = [['z', 11.4, -13, 1, 12, 15], ['z', 17.6, -17, -1, 12, 18], ['z', 11.8, 15.5, 1, 8, 13], ['z', 17.2, 20, -1, 8, 16], ['x', 52, 38, 1, 16, 21], ['x', -52, 44, -1, 16, 19], ['x', 50, 82, -1, 14, 23], ['x', -50, 90, 1, 14, 22]].map(([axis, at, y, dir, n, v]) => ({ axis, at, y, dir, n, v }));
  const traffic = fleet(m.streams.reduce((s, q) => s + q.n, 0)); for (const o of traffic.meshes) root.add(o); m.traffic = traffic;
  m.spanOf = (axis) => (axis === 'z' ? [-96, 96] : [-90, 170]);
}
