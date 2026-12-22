// Songlight's places, built from boxes, a few shapes and canvases: Tethys Station on its four legs
// over a dark sandy reef. Inside (floor at y = 3): the moon pool room (the pool, the radio, the red
// emergency lamp), the engine nook (the breaker, the gauge and PRIME), the lab (the comb-jelly
// tank, Ines's board, the sonar, the computer, the big porthole) and the galley (bunks, kettle,
// the pellet tin). Outside: the intake wheel on the north-west leg with the teal anemones, the pink
// anemones to the east, the mast with its brittle stars to the south, Lantern the moon jelly by
// the ladder, the plankton beds beyond the mast, Gus the grouper, kelp and rocks all round, and
// Mira, who only turns up at the end. Units are meters; +x east, +z south, y up.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvasTexture } from '../kit.js';
import { mergeStatic } from '../../merge-static.js';
import { FLOOR_Y, STATION, POOL, LADDER, VALVE, GUS, SAND, MAST, SOCKET, BEDS, HYDRO, CREATURES } from './data.js';
import { drawSand, drawPanels, drawGrating, drawBoard, drawSonar, drawGauge, drawBreaker, drawComputer, drawSign, drawPoster, drawDisks, rng } from './textures.js';

const F = FLOOR_Y;
const ROOF = F + 2.8;
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
const glowMat = (color, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false });
const repeat = (tex, x = 1, y = 1) => { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(x, y); return tex; };
// Many small pieces of one creature kind, merged into one mesh: [geometry, matrix] pairs
function merged(parts, mat) {
  const geo = mergeGeometries(parts.map(([g, mtx]) => { const c = g.clone(); c.applyMatrix4(mtx); return c; }), false);
  return new THREE.Mesh(geo, mat);
}
const mtx = (pos, rot = [0, 0, 0], scale = [1, 1, 1]) => new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scale));

// One frond of kelp: a wavy ribbon from the sand up, thinning to its tip, a leaf at every bend
function kelpFrond(x, z, height, face, phase) {
  const pos = [], idx = [];
  const at = (h) => [x + Math.sin(h * 0.9 + phase) * 0.05 * (1 + h * 0.35), h, z + Math.cos(h * 0.7 + phase) * 0.05 * (1 + h * 0.3)];
  const n = Math.ceil(height / 0.4);
  for (let i = 0; i <= n; i++) {
    const h = (i / n) * height, w = 0.05 * (1 - (i / n) * 0.8), a = face + h * 0.35;
    const [cx, cy, cz] = at(h);
    pos.push(cx - Math.cos(a) * w, cy, cz - Math.sin(a) * w, cx + Math.cos(a) * w, cy, cz + Math.sin(a) * w);
    if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  for (let i = 1; i <= n; i++) {
    const h = (i / n) * height, a = face + h * 0.35 + (i % 2) * Math.PI, len = 0.62 * (1 - (i / n) * 0.45);
    const [cx, cy, cz] = at(h), dx = Math.cos(a), dz = Math.sin(a), k = pos.length / 3;
    // a leaf: a long diamond, up and out, its tip hanging over
    pos.push(cx, cy, cz, cx + dx * len * 0.4 - dz * 0.02, cy + len * 0.34, cz + dz * len * 0.4 + dx * 0.02, cx + dx * len * 0.45 + dz * 0.02, cy + len * 0.1, cz + dz * len * 0.45 - dx * 0.02, cx + dx * len, cy + len * 0.3, cz + dz * len);
    idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function buildWorld() {
  const root = new THREE.Group();
  root.name = 'songlight';
  const interactables = [];
  const m = { lights: {}, creatures: {}, items: {}, screens: {} };
  const add = (o, parent = root) => { parent.add(o); return o; };
  const tag = (o, id, extra = {}) => {
    o.traverse((c) => { Object.assign(c.userData, { id, ...extra }); });
    interactables.push(o);
    return o;
  };
  const tex = (w, h, draw) => { const t = canvasTexture(w, h, draw); document.fonts?.ready.then(() => t.userData.redraw?.()).catch(() => {}); return t; };
  const R = rng(97);

  // ----- Materials -----
  const M = {
    sand: std('#ffffff', { map: repeat(canvasTexture(512, 512, drawSand), 40, 40), roughness: 1 }),
    hull: std('#ffffff', { map: repeat(canvasTexture(512, 256, (c, w, h) => drawPanels(c, w, h, false)), 1, 1), roughness: 0.55, metalness: 0.3 }),
    inner: std('#ffffff', { map: repeat(canvasTexture(512, 256, (c, w, h) => drawPanels(c, w, h, true)), 1, 1), roughness: 0.8 }),
    grating: std('#ffffff', { map: repeat(canvasTexture(128, 128, drawGrating), 1, 1), roughness: 0.6, metalness: 0.4 }),
    leg: std('#5d7480', { roughness: 0.5, metalness: 0.4 }),
    yellow: std('#e0b43a', { roughness: 0.5 }),
    red: std('#c23b2b', { roughness: 0.5 }),
    steel: std('#8a979c', { roughness: 0.4, metalness: 0.6 }),
    dark: std('#1c2428', { roughness: 0.7 }),
    wood: std('#8a6a4a', { roughness: 0.8 }),
    cloth: std('#3f6f8f', { roughness: 1 }),
    blanket: std('#c0563f', { roughness: 1 }),
    rock: std('#2c3a40', { roughness: 1, flatShading: true }),
    rock2: std('#3a4448', { roughness: 1, flatShading: true }),
    kelp: std('#3d5a2a', { roughness: 0.9, side: THREE.DoubleSide }),
    coral: std('#6a4a5a', { roughness: 1, flatShading: true }),
    glass: new THREE.MeshStandardMaterial({ color: '#9fd8e8', transparent: true, opacity: 0.18, roughness: 0.35, depthWrite: false }),
    porthole: new THREE.MeshStandardMaterial({ color: '#0a2a3a', transparent: true, opacity: 0.35, roughness: 0.35, depthWrite: false }),
    brass: std('#b08a3a', { roughness: 0.5, metalness: 0.5 }),
    pool: new THREE.MeshStandardMaterial({ color: '#0a3a52', emissive: '#0a3a52', emissiveIntensity: 0.4, roughness: 0.3, transparent: true, opacity: 0.9 }),
    invisible: new THREE.MeshBasicMaterial({ visible: false }),
    fish: std('#7a6a52', { roughness: 0.8 }),
    fishBelly: std('#b8a98a', { roughness: 0.8 }),
    whale: std('#2a3640', { roughness: 0.6 }),
    whaleBelly: std('#c9d2d6', { roughness: 0.7 }),
  };

  // ----- Helpers -----
  const box = (min, max, mat, { collider = true, shadow = false } = {}) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(max[0] - min[0], max[1] - min[1], max[2] - min[2]), mat);
    o.position.set((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
    o.castShadow = o.receiveShadow = shadow;
    if (collider) o.userData.collider = true;
    return add(o);
  };
  const deco = (min, max, mat) => box(min, max, mat, { collider: false });
  const at = (geo, mat, pos, rot, parent = root) => {
    const o = new THREE.Mesh(geo, mat);
    o.position.set(...pos);
    if (rot) o.rotation.set(...rot);
    return add(o, parent);
  };
  const plane = (w, h, mat, pos, rotY = 0, parent = root) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    o.position.set(...pos); o.rotation.y = rotY;
    return add(o, parent);
  };
  const pic = (w, h, draw, pos, rotY = 0, px = 512, { lit = false } = {}) => {
    const t = tex(px, Math.round((px * h) / w), draw);
    const mat = lit ? new THREE.MeshBasicMaterial({ map: t, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 });
    const mesh = plane(w, h, mat, pos, rotY);
    mesh.userData.tex = t;
    return mesh;
  };

  // ----- The sea floor, the water and the light -----
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), M.sand);
  sand.rotation.x = -Math.PI / 2; sand.position.set(0, 0, 4);
  add(sand);
  box([SAND.x0 - 2, -1, SAND.z0 - 2], [SAND.x1 + 2, 0, SAND.z1 + 2], M.invisible); // the sea floor you walk on
  const hemi = add(new THREE.HemisphereLight('#2f6f95', '#03080d', 0.9));
  m.lights.hemi = hemi;
  // the station's soft night-time spill on the sand, deep blue (no white light outside!)
  const spill = add(new THREE.PointLight('#3a7aa8', 2.5, 16, 1.2)); spill.position.set(0, 2.2, 0);
  // the sand stops at kelp and rocks all round (and an unseen fence)
  for (const [a, b] of [[[SAND.x0 - 1, 0, SAND.z0 - 1], [SAND.x1 + 1, 14, SAND.z0]], [[SAND.x0 - 1, 0, SAND.z1], [SAND.x1 + 1, 14, SAND.z1 + 1]], [[SAND.x0 - 1, 0, SAND.z0], [SAND.x0, 14, SAND.z1]], [[SAND.x1, 0, SAND.z0], [SAND.x1 + 1, 14, SAND.z1]]]) box(a, b, M.invisible);
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  const rocks = [];
  const stop = (min, max) => { const o = box(min, max, M.invisible); o.raycast = () => {}; return o; }; // solid, but never in the crosshair's way
  const edge = (fn) => { for (let i = 0; i < 70; i++) fn(i / 70); };
  edge((u) => {
    const side = Math.floor(u * 4), v = (u * 4) % 1;
    const x = side === 0 ? SAND.x0 + v * (SAND.x1 - SAND.x0) : side === 1 ? SAND.x1 : side === 2 ? SAND.x1 - v * (SAND.x1 - SAND.x0) : SAND.x0;
    const z = side === 0 ? SAND.z0 : side === 1 ? SAND.z0 + v * (SAND.z1 - SAND.z0) : side === 2 ? SAND.z1 : SAND.z1 - v * (SAND.z1 - SAND.z0);
    const s = 1.2 + R() * 1.8;
    const rx = x + (R() - 0.5) * 2, rz = z + (R() - 0.5) * 2, turn = [R() * 3, R() * 3, R() * 3], tall = 0.6 + R() * 0.6;
    rocks.push([rockGeo, mtx([rx, s * 0.4, rz], turn, [s, s * tall, s])]);
    stop([rx - s * 0.78, 0, rz - s * 0.78], [rx + s * 0.78, s * (0.4 + tall * 0.85), rz + s * 0.78]);
  });
  // a few boulders and coral heads on the reef
  for (const [x, z, s] of [[-14, -10, 1.4], [16, -8, 1.8], [-16, 12, 1.2], [15, 16, 1.5], [-3, -12, 1], [9, -14, 1.3], [-12, 24, 1.1], [13, 26, 1.4], [7, 6, 0.6], [-9, 7, 0.7]]) {
    rocks.push([rockGeo, mtx([x, s * 0.35, z], [R() * 3, R() * 3, 0], [s, s * 0.7, s])]);
    stop([x - s * 0.8, 0, z - s * 0.8], [x + s * 0.8, s * 0.95, z + s * 0.8]);
  }
  add(merged(rocks, M.rock));
  const coral = [];
  for (let i = 0; i < 40; i++) {
    const a = R() * Math.PI * 2, d = 12 + R() * 10, x = Math.cos(a) * d, z = 4 + Math.sin(a) * d;
    if (x > BEDS.x0 - 1 && x < BEDS.x1 + 1 && z > BEDS.z0 - 1) continue;
    const r = 0.4 + R() * 0.4, turn = R() * 3, tall = 0.6 + R() * 0.5;
    coral.push([new THREE.IcosahedronGeometry(r, 0), mtx([x, 0.2, z], [0, turn, 0], [1, tall, 1])]);
    stop([x - r * 0.7, 0, z - r * 0.7], [x + r * 0.7, 0.2 + r * tall * 0.75, z + r * 0.7]);
  }
  add(merged(coral, M.coral));
  // kelp: tall swaying fronds, mostly round the edge
  // (each one a single tapering ribbon with leaves down both sides)
  const kelp = [];
  const still = mtx([0, 0, 0]);
  for (let i = 0; i < 90; i++) {
    const a = R() * Math.PI * 2, d = 16 + R() * 9, x = Math.cos(a) * d, z = 4 + Math.sin(a) * d * 1.05;
    const hgt = 4 + R() * 5;
    kelp.push([kelpFrond(x, z, hgt, R() * Math.PI * 2, R() * 6), still]);
  }
  m.kelp = add(merged(kelp, M.kelp));
  // marine snow: tiny pale specks drifting down, all round you
  const snowGeo = new THREE.BufferGeometry();
  const sp = new Float32Array(900 * 3);
  for (let i = 0; i < 900; i++) { sp[i * 3] = (R() - 0.5) * 30; sp[i * 3 + 1] = R() * 8; sp[i * 3 + 2] = (R() - 0.5) * 30; }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const dot = canvasTexture(32, 32, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  m.dot = dot;
  m.snow = add(new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: '#9fc9d8', size: 0.06, map: dot, transparent: true, opacity: 0.6, depthWrite: false })));

  // ----- Tethys Station: legs, hull, floor with the moon pool -----
  for (const [x, z] of [[-5.6, -3.6], [5.6, -3.6], [-5.6, 3.6], [5.6, 3.6]]) {
    const leg = at(new THREE.CylinderGeometry(0.3, 0.38, F - 0.3, 14), M.leg, [x, (F - 0.3) / 2, z]);
    leg.userData.collider = true;
    at(new THREE.CylinderGeometry(0.6, 0.7, 0.15, 14), M.dark, [x, 0.07, z]);
  }
  const { x0, x1, z0, z1 } = STATION;
  const T = 0.3; // hull thickness
  const px = [POOL.x - POOL.half, POOL.x + POOL.half], pz = [POOL.z - POOL.half, POOL.z + POOL.half];
  for (const [a, b] of [[[x0 - T, F - 0.3, z0 - T], [x1 + T, F, pz[0]]], [[x0 - T, F - 0.3, pz[1]], [x1 + T, F, z1 + T]], [[x0 - T, F - 0.3, pz[0]], [px[0], F, pz[1]]], [[px[1], F - 0.3, pz[0]], [x1 + T, F, pz[1]]]]) box(a, b, M.hull);
  // the floor grating, inside
  for (const [a, b] of [[[x0, z0], [x1, pz[0]]], [[x0, pz[1]], [x1, z1]], [[x0, pz[0]], [px[0], pz[1]]], [[px[1], pz[0]], [x1, pz[1]]]]) {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(b[0] - a[0], b[1] - a[1]), M.grating.clone());
    g.material.map = M.grating.map.clone(); g.material.map.repeat.set((b[0] - a[0]) / 0.8, (b[1] - a[1]) / 0.8); g.material.map.needsUpdate = true;
    g.rotation.x = -Math.PI / 2; g.position.set((a[0] + b[0]) / 2, F + 0.004, (a[1] + b[1]) / 2); add(g);
  }
  // the moon pool: a yellow-and-black rim (knee high: you dive in with E) and the water's surface
  for (const [a, b] of [[[px[0] - 0.1, F, pz[0] - 0.1], [px[1] + 0.1, F + 0.45, pz[0]]], [[px[0] - 0.1, F, pz[1]], [px[1] + 0.1, F + 0.45, pz[1] + 0.1]], [[px[0] - 0.1, F, pz[0]], [px[0], F + 0.45, pz[1]]], [[px[1], F, pz[0]], [px[1] + 0.1, F + 0.45, pz[1]]]]) box(a, b, M.yellow);
  m.pool = new THREE.Mesh(new THREE.PlaneGeometry(POOL.half * 2, POOL.half * 2), M.pool);
  m.pool.rotation.x = -Math.PI / 2; m.pool.position.set(POOL.x, F - 0.12, POOL.z); add(m.pool);
  tag(m.pool, 'pool');
  const poolGlow = at(new THREE.RingGeometry(POOL.half * 0.9, POOL.half * 1.3, 24), glowMat('#1b6a8a', 1), [POOL.x, F - 0.31, POOL.z], [Math.PI / 2, 0, 0]);
  poolGlow.material.side = THREE.DoubleSide;

  // Walls: the hull outside (painted panels) with the cream inner skin; the porthole in the lab
  const wallZ = (z, outward, xa, xb, ya = F, yb = ROOF) => {
    box([xa, ya, outward > 0 ? z : z - T], [xb, yb, outward > 0 ? z + T : z], M.hull);
    plane(xb - xa, yb - ya, M.inner, [(xa + xb) / 2, (ya + yb) / 2, z - outward * 0.005], outward > 0 ? Math.PI : 0);
  };
  const wallX = (x, outward, za, zb, ya = F, yb = ROOF) => {
    box([outward > 0 ? x : x - T, ya, za], [outward > 0 ? x + T : x, yb, zb], M.hull);
    plane(zb - za, yb - ya, M.inner, [x - outward * 0.005, (ya + yb) / 2, (za + zb) / 2], outward > 0 ? -Math.PI / 2 : Math.PI / 2);
  };
  wallZ(z0, -1, x0 - T, x1 + T);
  wallX(x0, -1, z0, z1);
  wallX(x1, 1, z0, z1);
  // south wall with the porthole (center x 2, y F + 1.4, radius 0.8)
  const PH = { x: 2, y: F + 1.4, r: 0.8 };
  wallZ(z1, 1, x0 - T, PH.x - 0.9);
  wallZ(z1, 1, PH.x + 0.9, x1 + T);
  wallZ(z1, 1, PH.x - 0.9, PH.x + 0.9, F, PH.y - 0.9);
  wallZ(z1, 1, PH.x - 0.9, PH.x + 0.9, PH.y + 0.9, ROOF);
  const plateShape = new THREE.Shape();
  plateShape.moveTo(-0.9, -0.9); plateShape.lineTo(0.9, -0.9); plateShape.lineTo(0.9, 0.9); plateShape.lineTo(-0.9, 0.9); plateShape.lineTo(-0.9, -0.9);
  const hole = new THREE.Path(); hole.absarc(0, 0, PH.r, 0, Math.PI * 2, true); plateShape.holes.push(hole);
  const plate = new THREE.Mesh(new THREE.ExtrudeGeometry(plateShape, { depth: T, bevelEnabled: false, curveSegments: 32 }), [M.hull, M.inner]);
  plate.position.set(PH.x, PH.y, z1); add(plate);
  for (const z of [z1 - 0.02, z1 + T + 0.02]) at(new THREE.TorusGeometry(PH.r + 0.04, 0.06, 10, 40), M.brass, [PH.x, PH.y, z]);
  box([PH.x - 0.9, PH.y - 0.9, z1], [PH.x + 0.9, PH.y + 0.9, z1 + T], M.invisible);
  m.porthole = at(new THREE.CircleGeometry(PH.r, 40), M.porthole, [PH.x, PH.y, z1 + 0.12]);
  tag(m.porthole, 'porthole');
  // the roof
  box([x0 - T, ROOF, z0 - T], [x1 + T, ROOF + 0.3, z1 + T], M.hull);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), M.inner); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, ROOF - 0.005, 0); add(ceil);
  // a dim red marker light on the roof's mast (the only light the station shows tonight)
  at(new THREE.CylinderGeometry(0.04, 0.04, 1.2, 8), M.steel, [4, ROOF + 0.9, -2]);
  m.marker = at(new THREE.SphereGeometry(0.08, 10, 8), glowMat('#ff3030', 2), [4, ROOF + 1.55, -2]);

  // Inside walls: the pool room | lab door, the lab | galley door, the engine nook's half wall
  const IN = 0.1;
  const inner = (min, max) => { box(min, max, M.inner); };
  inner([-2 - IN, F, z0], [-2 + IN, ROOF, 2.4]);
  inner([-2 - IN, F, 3.6], [-2 + IN, ROOF, z1]);
  inner([-2 - IN, F + 2.2, 2.4], [-2 + IN, ROOF, 3.6]);
  inner([-2, F, -IN], [0.4, ROOF, IN]);
  inner([1.6, F, -IN], [x1, ROOF, IN]);
  inner([0.4, F + 2.2, -IN], [1.6, ROOF, IN]);
  inner([x0, F, -1.5 - IN], [-4.4, ROOF, -1.5 + IN]);
  // signs over the doors
  pic(0.9, 0.26, (c, w, h) => drawSign(c, w, h, 'LAB →'), [-2 - IN - 0.01, F + 2.45, 3.0], -Math.PI / 2, 256);
  pic(0.9, 0.26, (c, w, h) => drawSign(c, w, h, 'GALLEY'), [1.0, F + 2.45, IN + 0.01], 0, 256);
  pic(0.9, 0.26, (c, w, h) => drawSign(c, w, h, 'ENGINE'), [-5.2, F + 2.45, -1.5 + IN + 0.01], 0, 256);
  pic(1.1, 0.26, (c, w, h) => drawSign(c, w, h, 'MOON POOL', { bg: '#7a2a1d' }), [-4, F + 2.45, z1 - 0.02], Math.PI, 256);

  // ----- The moon pool room -----
  m.lamp = at(new THREE.BoxGeometry(0.12, 0.2, 0.3), glowMat('#ff2a1a', 1.6), [x0 + 0.08, F + 2.3, 1.4]);
  m.lights.emergency = add(new THREE.PointLight('#ff3a22', 3.2, 7.5, 1.3)); m.lights.emergency.position.set(x0 + 0.5, F + 2.2, 1.4);
  const radio = new THREE.Group(); radio.position.set(x0 + 0.25, F + 1.25, 3.2); add(radio);
  at(new THREE.BoxGeometry(0.4, 0.04, 0.6), M.wood, [0, -0.05, 0], null, radio);
  at(new THREE.BoxGeometry(0.3, 0.22, 0.46), M.dark, [0, 0.11, 0], null, radio);
  at(new THREE.CylinderGeometry(0.015, 0.015, 0.4, 6), M.steel, [0, 0.42, -0.15], null, radio);
  m.radioLed = at(new THREE.SphereGeometry(0.02, 8, 6), glowMat('#ffb030', 1.5), [0.16, 0.16, 0.12], null, radio);
  tag(radio, 'radio');
  // the dive rack: two wetsuits and fins (flavor)
  const rack = new THREE.Group(); rack.position.set(x0 + 0.2, F, -0.7); add(rack);
  at(new THREE.BoxGeometry(0.06, 0.06, 1.4), M.steel, [0, 2.0, 0], null, rack);
  for (const [z, col] of [[-0.35, '#35597a'], [0.35, '#6a4a8a']]) {
    const suit = std(col, { roughness: 0.75 });
    at(new THREE.TorusGeometry(0.035, 0.008, 6, 12), M.steel, [0, 1.95, z], null, rack); // its hanger
    at(new THREE.CylinderGeometry(0.06, 0.08, 0.1, 12), suit, [0.02, 1.86, z], null, rack); // collar
    at(new THREE.CapsuleGeometry(0.13, 0.34, 4, 12), suit, [0.02, 1.54, z], null, rack).scale.set(0.6, 1, 1.15);
    at(new THREE.CylinderGeometry(0.135, 0.135, 0.05, 12), M.yellow, [0.02, 1.58, z], null, rack).scale.set(0.62, 1, 1.16); // chest stripe
    for (const s of [-1, 1]) {
      at(new THREE.CapsuleGeometry(0.045, 0.5, 4, 8), suit, [0.02, 1.48, z + s * 0.2], [-s * 0.12, 0, 0], rack); // sleeves
      at(new THREE.CapsuleGeometry(0.06, 0.55, 4, 8), suit, [0.02, 1.02, z + s * 0.075], null, rack); // legs
    }
    at(new THREE.BoxGeometry(0.3, 0.04, 0.18), M.yellow, [0.2, 0.05, z], null, rack);
  }
  stop([x0, F, -1.4], [x0 + 0.3, F + 2.03, 0]);
  tag(rack, 'rack');

  // ----- The engine nook: the breaker, the gauge and PRIME -----
  m.breaker = pic(0.8, 1.0, (c, w, h) => drawBreaker(c, w, h), [-5.0, F + 1.35, z0 + 0.012], 0, 320);
  tag(m.breaker, 'breaker');
  m.gauge = pic(0.6, 0.6, (c, w, h) => drawGauge(c, w, h, 0), [x0 + 0.012, F + 1.6, -2.6], Math.PI / 2, 320);
  tag(m.gauge, 'gauge');
  const prime = new THREE.Group(); prime.position.set(x0 + 0.1, F + 1.0, -2.6); add(prime);
  at(new THREE.BoxGeometry(0.2, 0.3, 0.3), M.steel, [0, 0, 0], null, prime);
  m.primeButton = at(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 16), glowMat('#ff3a2a', 0.8), [0.12, 0, 0], [0, 0, Math.PI / 2], prime);
  pic(0.3, 0.1, (c, w, h) => drawSign(c, w, h, 'PRIME', { bg: '#1d2326' }), [x0 + 0.013, F + 1.25, -2.6], Math.PI / 2, 128);
  tag(prime, 'prime');
  // the pump itself, and pipes
  box([-4.4, F, z0], [-3.2, F + 1.0, -3.0], M.dark);
  at(new THREE.CylinderGeometry(0.3, 0.3, 0.1, 18), M.steel, [-3.8, F + 1.06, -3.5]);
  for (const y of [F + 2.2, F + 2.4]) at(new THREE.CylinderGeometry(0.06, 0.06, 4, 8), M.steel, [-4, y, z0 + 0.15], [0, 0, Math.PI / 2]);
  at(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 8), M.steel, [x0 + 0.15, F + 2.3, -2.7], [Math.PI / 2, 0, 0]);

  // ----- The lab: the tank, the board, the sonar, the computer, the porthole -----
  box([2.3, F, 0.1], [4.1, F + 0.7, 0.9], M.dark);
  const tank = new THREE.Group(); tank.position.set(3.2, F + 0.7, 0.5); add(tank);
  stop([2.38, F + 0.7, 0.13], [4.02, F + 2.05, 0.87]);
  const glassBox = at(new THREE.BoxGeometry(1.6, 0.95, 0.7), M.glass, [0, 0.48, 0], null, tank);
  void glassBox;
  at(new THREE.BoxGeometry(1.64, 0.05, 0.74), M.steel, [0, 0.98, 0], null, tank);
  at(new THREE.BoxGeometry(1.5, 0.85, 0.6), new THREE.MeshBasicMaterial({ color: '#03121c', transparent: true, opacity: 0.5, depthWrite: false }), [0, 0.45, 0], null, tank);
  // the comb jellies: little ovoid bells with rainbow comb rows
  m.combMat = new THREE.MeshBasicMaterial({ color: '#203040', toneMapped: false, transparent: true, opacity: 0.9 });
  m.combBody = new THREE.MeshBasicMaterial({ color: '#7fb0c8', transparent: true, opacity: 0.25, depthWrite: false });
  m.combs = [];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group(); g.position.set(-0.55 + i * 0.27, 0.3 + (i % 2) * 0.25, (i % 3 - 1) * 0.12); tank.add(g);
    at(new THREE.SphereGeometry(0.07, 12, 10), m.combBody, [0, 0, 0], null, g).scale.set(1, 1.5, 1);
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; at(new THREE.BoxGeometry(0.012, 0.17, 0.012), m.combMat, [Math.cos(a) * 0.065, 0, Math.sin(a) * 0.065], null, g); }
    m.combs.push(g);
  }
  m.lights.combs = add(new THREE.PointLight('#8fdcff', 0, 6, 1.2)); m.lights.combs.position.set(3.2, F + 1.4, 1.2);
  // the hand pump on the tank's side
  const pump = new THREE.Group(); pump.position.set(4.25, F + 0.7, 0.5); add(pump);
  at(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 10), M.steel, [0, 0.3, 0], null, pump);
  m.pumpHandle = new THREE.Group(); m.pumpHandle.position.set(0, 0.62, 0); pump.add(m.pumpHandle);
  at(new THREE.BoxGeometry(0.04, 0.04, 0.4), M.red, [0, 0, 0.15], null, m.pumpHandle);
  at(new THREE.CylinderGeometry(0.008, 0.008, 0.6, 6), M.dark, [-0.3, 0.55, 0], [0, 0, Math.PI / 2], pump);
  const pumpHit = at(new THREE.BoxGeometry(0.35, 0.9, 0.5), M.invisible, [0, 0.45, 0.1], null, pump); void pumpHit;
  tag(pump, 'pump');
  // Ines's board on the west wall
  m.board = pic(1.8, 1.2, drawBoard, [-2 + IN + 0.012, F + 1.45, 1.2], Math.PI / 2, 1500);
  tag(m.board, 'board');
  // the sonar and the computer on a long desk on the east wall
  box([5.15, F, 0.3], [x1, F + 0.78, 3.7], M.wood);
  m.screens.sonar = pic(1.0, 0.8, (c, w, h) => drawSonar(c, w, h, { on: false }), [x1 - 0.012, F + 1.45, 1.0], -Math.PI / 2, 512, { lit: true });
  tag(m.screens.sonar, 'sonar');
  const monitor = new THREE.Group(); monitor.position.set(5.6, F + 0.78, 2.7); add(monitor);
  at(new THREE.BoxGeometry(0.45, 0.42, 0.55), std('#cfc8b4', { roughness: 0.7 }), [0.05, 0.3, 0], null, monitor);
  m.screens.computer = pic(0.44, 0.33, (c, w, h) => drawComputer(c, w, h, {}), [5.6 - 0.181, F + 1.08, 2.7], -Math.PI / 2, 384, { lit: true });
  at(new THREE.BoxGeometry(0.2, 0.03, 0.5), std('#cfc8b4'), [-0.35, 0.02, 0], null, monitor);
  at(new THREE.BoxGeometry(0.08, 0.08, 0.08), std('#f2e86a'), [-0.17, 0.5, 0.25], null, monitor);
  tag(monitor, 'computer'); tag(m.screens.computer, 'computer');
  m.lights.screens = add(new THREE.PointLight('#5dffc9', 0, 4, 1.4)); m.lights.screens.position.set(4.9, F + 1.5, 1.8);
  // the disk shelf over the desk
  const shelf = m.disks = pic(1.6, 0.34, drawDisks, [4.6, F + 1.95, z1 - 0.03], Math.PI, 512);
  box([3.8, F + 1.75, z1 - 0.3], [5.4, F + 1.78, z1], M.wood, { collider: false });
  tag(shelf, 'disks');
  // a bench by the porthole
  box([1.2, F, 3.2], [2.8, F + 0.45, 3.7], M.wood);

  // ----- The galley: bunks, the counter with the kettle and the pellet tin, a poster -----
  box([0, F, z0], [3.8, F + 0.45, z0 + 0.9], M.wood);
  box([0, F + 1.4, z0], [3.8, F + 1.48, z0 + 0.9], M.wood);
  for (const y of [F + 0.47, F + 1.5]) deco([0.05, y, z0 + 0.05], [3.75, y + 0.16, z0 + 0.85], y > F + 1 ? M.blanket : M.cloth);
  for (const x of [0.05, 3.75]) box([x - 0.05, F, z0], [x + 0.05, F + 1.9, z0 + 0.9], M.wood);
  const bunks = deco([0, F, z0 + 0.88], [3.8, F + 1.9, z0 + 0.92], M.invisible); tag(bunks, 'bunks');
  box([5.15, F, z0], [x1, F + 0.9, -0.3], M.wood);
  deco([5.1, F + 0.9, z0], [x1, F + 0.94, -0.3], std('#d8d0bc'));
  const kettle = new THREE.Group(); kettle.position.set(5.55, F + 0.94, -1.0); add(kettle);
  at(new THREE.CylinderGeometry(0.1, 0.12, 0.2, 14), M.steel, [0, 0.1, 0], null, kettle);
  at(new THREE.SphereGeometry(0.04, 8, 6), M.dark, [0, 0.22, 0], null, kettle);
  tag(kettle, 'kettle');
  box([-1.2, F, -2.6], [0.2, F + 0.75, -1.4], M.wood);
  m.poster = pic(0.8, 1.1, drawPoster, [4.2, F + 1.5, -IN - 0.012], Math.PI, 360);
  tag(m.poster, 'poster');
  // the night lights: dim red, one per room, on once the power is back
  m.lights.night = [[-4, F + 2.4, 0.5], [2, F + 2.4, 2], [2, F + 2.4, -2], [-4.8, F + 2.4, -2.8]].map((p) => { const l = add(new THREE.PointLight('#ff4a3a', 0, 7, 1.4)); l.position.set(...p); return l; });

  // ----- Outside: the ladder under the moon pool -----
  const ladder = new THREE.Group(); ladder.position.set(LADDER[0], 0, POOL.z - POOL.half + 0.05); add(ladder);
  for (const x of [-0.28, 0.28]) at(new THREE.CylinderGeometry(0.03, 0.03, F - 0.3, 8), M.yellow, [x, (F - 0.3) / 2, 0], null, ladder);
  for (let y = 0.35; y < F - 0.3; y += 0.35) at(new THREE.CylinderGeometry(0.02, 0.02, 0.56, 6), M.yellow, [0, y, 0], [0, 0, Math.PI / 2], ladder);
  at(new THREE.BoxGeometry(0.7, F - 0.3, 0.3), M.invisible, [0, (F - 0.3) / 2, 0.1], null, ladder);
  tag(ladder, 'ladder');

  // ----- The intake and its wheel, on the north-west leg -----
  at(new THREE.CylinderGeometry(0.1, 0.1, F - 0.9, 10), M.steel, [VALVE[0], (F - 0.9) / 2 + 0.6, VALVE[2] + 0.12]);
  const grille = box([VALVE[0] - 0.5, 0, VALVE[2] - 0.5], [VALVE[0] + 0.5, 0.6, VALVE[2] + 0.3], M.dark);
  void grille;
  for (let k = 0; k < 5; k++) deco([VALVE[0] - 0.45 + k * 0.2, 0.1, VALVE[2] - 0.52], [VALVE[0] - 0.4 + k * 0.2, 0.5, VALVE[2] - 0.5], M.steel);
  m.wheel = new THREE.Group(); m.wheel.position.set(...VALVE); add(m.wheel);
  at(new THREE.TorusGeometry(0.24, 0.035, 8, 28), M.red, [0, 0, 0], null, m.wheel);
  for (let k = 0; k < 3; k++) at(new THREE.BoxGeometry(0.48, 0.03, 0.03), M.red, [0, 0, 0], [0, 0, (k * Math.PI) / 3], m.wheel);
  at(new THREE.SphereGeometry(0.05, 8, 6), M.steel, [0, 0, 0], null, m.wheel);
  m.wheelPointer = at(new THREE.BoxGeometry(0.04, 0.12, 0.02), std('#f2f2e8'), [0, 0.3, 0.02], null, m.wheel);
  const wheelHit = at(new THREE.BoxGeometry(0.7, 0.7, 0.25), M.invisible, [0, 0, 0], null, m.wheel); void wheelHit;
  tag(m.wheel, 'valve');

  // ----- The creatures -----
  // Anemone clusters: dark stalks, glowing tentacles (one merged mesh each), a light that comes on
  const anemones = (k, n, seed) => {
    const c = CREATURES[k], r = rng(seed), stalks = [], tents = [];
    const stalk = new THREE.CylinderGeometry(0.07, 0.11, 0.32, 8), tent = new THREE.CylinderGeometry(0.012, 0.022, 0.26, 5);
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 1.5, x = c.at[0] + Math.cos(a) * d, z = c.at[2] + Math.sin(a) * d, s = 0.7 + r() * 0.7;
      stalks.push([stalk, mtx([x, 0.16 * s, z], [0, 0, 0], [s, s, s])]);
      for (let j = 0; j < 12; j++) {
        const b = (j / 12) * Math.PI * 2;
        tents.push([tent, mtx([x + Math.cos(b) * 0.09 * s, 0.38 * s, z + Math.sin(b) * 0.09 * s], [Math.sin(b) * 0.7, 0, -Math.cos(b) * 0.7], [s, s, s])]);
      }
    }
    const g = new THREE.Group(); add(g);
    g.add(merged(stalks, std('#2a2030', { roughness: 0.9 })));
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(c.color).multiplyScalar(0.12), toneMapped: false });
    g.add(merged(tents, mat));
    const light = new THREE.PointLight(c.color, 0, 11, 1.1); light.position.set(c.at[0], 1.2, c.at[2]); g.add(light);
    const hit = at(new THREE.CylinderGeometry(1.7, 1.7, 0.7, 12), M.invisible, [c.at[0], 0.35, c.at[2]], null, g); void hit;
    tag(g, 'anemones', { who: k });
    m.creatures[k] = { group: g, mat, light, color: new THREE.Color(c.color) };
  };
  anemones('teal', 10, 3);
  anemones('pink', 10, 8);
  // The mast, with its brittle stars
  const mast = new THREE.Group(); mast.position.set(MAST[0], 0, MAST[2]); add(mast);
  const pole = at(new THREE.CylinderGeometry(0.12, 0.16, 5, 12), M.leg, [0, 2.5, 0], null, mast); pole.userData.collider = true;
  at(new THREE.CylinderGeometry(0.5, 0.6, 0.2, 12), M.dark, [0, 0.1, 0], null, mast);
  at(new THREE.BoxGeometry(1.2, 0.06, 0.06), M.steel, [0, 4.6, 0], null, mast);
  const sock = at(new THREE.BoxGeometry(0.24, 0.3, 0.14), M.yellow, [SOCKET[0] - MAST[0], SOCKET[1], SOCKET[2] - MAST[2] - 0.05], null, mast);
  void sock;
  const arms = [], armGeo = new THREE.BoxGeometry(0.014, 0.16, 0.012), disc = new THREE.SphereGeometry(0.025, 6, 5);
  const sr = rng(21);
  for (let i = 0; i < 22; i++) {
    const y = 0.5 + sr() * 4, a = sr() * Math.PI * 2, x = Math.cos(a) * 0.15, z = Math.sin(a) * 0.15, spin = sr() * 6;
    arms.push([disc, mtx([x, y, z])]);
    for (let j = 0; j < 5; j++) { const b = spin + (j / 5) * Math.PI * 2; arms.push([armGeo, mtx([x + Math.cos(a) * 0.01 + Math.cos(b) * 0.06 * -Math.sin(a), y + Math.sin(b) * 0.08, z + Math.sin(a) * 0.01 + Math.cos(b) * 0.06 * Math.cos(a)], [0, -a, b + Math.PI / 2])]); }
  }
  const starMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(CREATURES.stars.color).multiplyScalar(0.1), toneMapped: false });
  mast.add(merged(arms, starMat));
  const starLight = new THREE.PointLight(CREATURES.stars.color, 0, 10, 1.1); starLight.position.set(0, 2.6, -0.6); mast.add(starLight);
  at(new THREE.BoxGeometry(1.2, 5, 1.2), M.invisible, [0, 2.5, 0], null, mast);
  tag(mast, 'mast');
  m.creatures.stars = { group: mast, mat: starMat, light: starLight, color: new THREE.Color(CREATURES.stars.color) };
  // The moon jellies: Lantern (a big pale bell by the ladder) and Pip, her little sister, asleep in
  // the coral far to the south-east. Each: a bell, four rings inside, trailing tentacles, a light
  const jelly = (k, size, bell, rings) => {
    const g = new THREE.Group(); g.position.set(...CREATURES[k].at); add(g);
    const bellMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(bell).multiplyScalar(0.25), toneMapped: false, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false });
    const dome = at(new THREE.SphereGeometry(0.42 * size, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), bellMat, [0, 0, 0], null, g);
    dome.scale.y = 0.6;
    const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(rings).multiplyScalar(0.3), toneMapped: false });
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; at(new THREE.TorusGeometry(0.07 * size, 0.015 * size, 6, 14), ringMat, [Math.cos(a) * 0.13 * size, 0.06 * size, Math.sin(a) * 0.13 * size], [Math.PI / 2, 0, 0], g); }
    const tentacles = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      tentacles.push(at(new THREE.CylinderGeometry(0.006, 0.004, 0.9 * size, 4), bellMat, [Math.cos(a) * 0.36 * size, -0.45 * size, Math.sin(a) * 0.36 * size], null, g));
    }
    const light = new THREE.PointLight(bell, 0, 8, 1.2); g.add(light);
    at(new THREE.SphereGeometry(0.6, 10, 8), M.invisible, [0, -0.1, 0], null, g);
    tag(g, k === 'lantern' ? 'lantern' : 'pip');
    m.creatures[k] = { group: g, mat: bellMat, ringMat, rings, light, bell: dome, tentacles, color: new THREE.Color(bell) };
  };
  jelly('lantern', 1, '#c9d8ff', '#ff9fe0');
  jelly('pip', 0.6, CREATURES.pip.color, '#9fd8ff');
  // a little coral nursery round Pip's bed
  for (const [dx, dz, sc] of [[-0.8, 0.4, 0.5], [0.7, -0.5, 0.6], [0.2, 0.9, 0.4]]) at(new THREE.IcosahedronGeometry(sc, 0), M.coral, [CREATURES.pip.at[0] + dx, sc * 0.4, CREATURES.pip.at[2] + dz]).scale.y = 0.7;
  for (const [dx, dz, sc] of [[-0.8, 0.4, 0.5], [0.7, -0.5, 0.6], [0.2, 0.9, 0.4]]) stop([CREATURES.pip.at[0] + dx - sc * 0.65, 0, CREATURES.pip.at[2] + dz - sc * 0.65], [CREATURES.pip.at[0] + dx + sc * 0.65, sc * 0.95, CREATURES.pip.at[2] + dz + sc * 0.65]);
  // The plankton beds: sea grass tufts and a cloud of tiny specks that glow blue when stirred
  const grass = [];
  const tuft = new THREE.ConeGeometry(0.05, 0.4, 4);
  const gr = rng(33);
  for (let i = 0; i < 220; i++) grass.push([tuft, mtx([BEDS.x0 + gr() * (BEDS.x1 - BEDS.x0), 0.2, BEDS.z0 + gr() * (BEDS.z1 - BEDS.z0)], [gr() * 0.4 - 0.2, 0, gr() * 0.4 - 0.2], [1, 0.6 + gr(), 1])]);
  add(merged(grass, std('#2f4a3a', { roughness: 1 })));
  const pg = new THREE.BufferGeometry(), pp = new Float32Array(1400 * 3);
  for (let i = 0; i < 1400; i++) { pp[i * 3] = BEDS.x0 + gr() * (BEDS.x1 - BEDS.x0); pp[i * 3 + 1] = 0.05 + gr() * gr() * 1.6; pp[i * 3 + 2] = BEDS.z0 + gr() * (BEDS.z1 - BEDS.z0); }
  pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const plankMat = new THREE.PointsMaterial({ color: new THREE.Color(CREATURES.plankton.color).multiplyScalar(1.8), size: 0.18, map: dot, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const plankton = add(new THREE.Points(pg, plankMat));
  const plankLight = add(new THREE.PointLight(CREATURES.plankton.color, 0, 16, 1)); plankLight.position.set(0, 2, (BEDS.z0 + BEDS.z1) / 2);
  m.creatures.plankton = { group: plankton, mat: plankMat, light: plankLight, color: new THREE.Color(CREATURES.plankton.color) };
  const beds = new THREE.Mesh(new THREE.BoxGeometry(BEDS.x1 - BEDS.x0, 0.06, BEDS.z1 - BEDS.z0), M.invisible);
  beds.position.set((BEDS.x0 + BEDS.x1) / 2, 0.03, (BEDS.z0 + BEDS.z1) / 2); add(beds);
  tag(beds, 'beds');
  // a small mound where the hydrophone is buried
  at(new THREE.SphereGeometry(0.35, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), std('#34495a', { roughness: 1 }), [HYDRO[0], -0.05, HYDRO[1]]).scale.y = 0.3;

  // ----- Gus the grouper -----
  m.gus = new THREE.Group(); m.gus.position.set(...GUS); add(m.gus);
  const gusBody = new THREE.Group(); m.gus.add(gusBody);
  at(new THREE.SphereGeometry(0.5, 16, 12), M.fish, [0, 0, 0], null, gusBody).scale.set(1.9, 0.9, 0.75);
  at(new THREE.SphereGeometry(0.42, 14, 10), M.fishBelly, [0.05, -0.15, 0], null, gusBody).scale.set(1.7, 0.6, 0.65);
  at(new THREE.ConeGeometry(0.35, 0.5, 4), M.fish, [-1.05, 0, 0], [0, 0, Math.PI / 2], gusBody).scale.set(1, 1, 0.3);
  at(new THREE.ConeGeometry(0.15, 0.6, 4), M.fish, [0, 0.45, 0], [0, 0, 0.6], gusBody).scale.set(1, 1, 0.2);
  at(new THREE.TorusGeometry(0.11, 0.05, 8, 14), std('#9a7a62'), [0.92, -0.08, 0], [0, Math.PI / 2, 0], gusBody);
  for (const s of [-1, 1]) { at(new THREE.SphereGeometry(0.07, 10, 8), std('#f2efe4'), [0.62, 0.15, s * 0.3], null, gusBody); at(new THREE.SphereGeometry(0.035, 8, 6), M.dark, [0.66, 0.16, s * 0.34], null, gusBody); }
  at(new THREE.BoxGeometry(2.2, 1, 1), M.invisible, [0, 0, 0], null, gusBody);
  tag(m.gus, 'gus');

  // ----- Mira (hidden until the end) -----
  m.mira = new THREE.Group(); m.mira.visible = false; add(m.mira);
  at(new THREE.SphereGeometry(1, 24, 16), M.whale, [0, 0, 0], null, m.mira).scale.set(6.5, 1.5, 1.6);
  at(new THREE.SphereGeometry(1, 20, 12), M.whaleBelly, [0.4, -0.45, 0], null, m.mira).scale.set(5.6, 1.05, 1.35);
  at(new THREE.ConeGeometry(0.9, 3.2, 8), M.whale, [-7.4, 0, 0], [0, 0, Math.PI / 2], m.mira).scale.set(1, 1, 0.5);
  m.flukes = at(new THREE.BoxGeometry(0.4, 0.12, 4.4), M.whale, [-9.1, 0, 0], null, m.mira);
  for (const s of [-1, 1]) {
    at(new THREE.BoxGeometry(3.6, 0.12, 0.8), M.whaleBelly, [2.4, -0.7, s * 2.2], [0, s * 0.5, s * -0.3], m.mira);
    at(new THREE.SphereGeometry(0.12, 8, 6), M.dark, [4.2, 0.1, s * 1.15], null, m.mira);
  }
  for (let k = 0; k < 8; k++) at(new THREE.SphereGeometry(0.12, 6, 5), std('#3a4650'), [5.5 - k * 0.25, 0.9 + Math.sin(k) * 0.1, (k % 2 ? 1 : -1) * 0.3], null, m.mira);

  // ----- What you can carry -----
  m.items.tin = itemModel('tin');
  m.items.hydrophone = itemModel('hydrophone');
  for (const [id, g] of Object.entries(m.items)) { add(g); tag(g, 'item', { item: id }); }

  mergeStatic(root, [interactables, m]);
  return { root, interactables, m };

  function itemModel(id) {
    const g = new THREE.Group();
    if (id === 'tin') {
      at(new THREE.CylinderGeometry(0.09, 0.09, 0.16, 16), std('#e8742a', { roughness: 0.5, metalness: 0.3 }), [0, 0.08, 0], null, g);
      at(new THREE.CylinderGeometry(0.092, 0.092, 0.02, 16), M.steel, [0, 0.165, 0], null, g);
      at(new THREE.CylinderGeometry(0.093, 0.093, 0.06, 16), std('#f2efe4'), [0, 0.08, 0], null, g);
    } else {
      at(new THREE.CylinderGeometry(0.07, 0.07, 0.32, 14), M.yellow, [0, 0.16, 0], null, g);
      at(new THREE.SphereGeometry(0.07, 12, 8), M.dark, [0, 0.33, 0], null, g);
      at(new THREE.TorusGeometry(0.12, 0.015, 6, 18), M.dark, [0, 0.02, 0.12], [Math.PI / 2, 0, 0], g);
      m.beacon = at(new THREE.SphereGeometry(0.025, 8, 6), glowMat('#ffdc78', 2), [0, 0.38, 0], null, g);
    }
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.45, 0.4), M.invisible); hit.position.y = 0.18; g.add(hit);
    return g;
  }
}
export const PORTHOLE = { x: 2, y: FLOOR_Y + 1.4, z: STATION.z1 };
