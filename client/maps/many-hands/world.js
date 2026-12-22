// Many Hands' places, built from boxes and canvases: the Hall of Many Hands, sunlit and half
// given back to the jungle. South to north: the river ford (Win's chair, her basket, the jeep),
// the courtyard (the market frieze), the gate and its lintel, the Hall (the council table under
// the broken roof's sun shaft), the vine tower to the west (a stair of ledges round its walls), the
// fruit grove to the east (the mango tree, the fig tree, the parrot wall, the dry well) and the
// water terraces to the north (the spring, ten sluice gates, four basins).
// Units are meters; +x east, +z south, y up.
import * as THREE from 'three';
import { canvasTexture } from '../kit.js';
import { mergeStatic } from '../../merge-static.js';
import { createCharacterModel } from '../../character-models.js';
import {
  AREAS, RIVER, MONKEYS, STEPS, TRADES, HAND_SEATS, TABLE, seatAt, NET, NODES, terraceY, TREE, WELL, PARROT_WALL,
  PLACES, WIN, MARKET, GATE, JARS, RULES, GATE_WAYS,
} from './data.js';
import {
  drawStone, drawAshlar, drawWall, drawFlags, drawGrass, drawBark, drawLeaf, drawTuft, drawWater, drawSky, drawMarket,
  drawLintel, drawDialPlate, drawTrade, drawTableTop, drawKey, drawMark, drawHand, glyphBand, SAND, SAND_D, MOSS, MOSS_D, TURQ, INK,
} from './textures.js';

export const H_HALL = 5;
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.92, ...o });
const repeat = (tex, x = 1, y = 1) => { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(x, y); return tex; };
// A small seeded random, so the jungle grows the same for everyone
function rand(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

export function buildWorld() {
  const root = new THREE.Group();
  root.name = 'many-hands';
  const interactables = [];
  const m = { monkeys: {}, items: {}, sluices: {}, channels: {}, basins: {}, seats: {}, inlays: [], lights: {} };
  const add = (o, parent = root) => { parent.add(o); return o; };
  const tag = (o, id, extra = {}) => {
    o.traverse((c) => { Object.assign(c.userData, { id, ...extra }); });
    interactables.push(o);
    return o;
  };
  const tex = (w, h, draw) => { const t = canvasTexture(w, h, draw); document.fonts?.ready.then(() => t.userData.redraw?.()).catch(() => {}); return t; };
  const R = rand(42);

  // ----- Materials -----
  const T = {
    stone: repeat(canvasTexture(256, 256, (c, w, h) => drawStone(c, w, h, SAND, 3))),
    ashlar: repeat(canvasTexture(512, 256, (c, w, h) => drawAshlar(c, w, h, { courses: 5 }))),
    wall: repeat(canvasTexture(1024, 512, (c, w, h) => drawWall(c, w, h))),
    flags: repeat(canvasTexture(512, 512, drawFlags)),
    grass: repeat(canvasTexture(512, 512, drawGrass)),
    bark: repeat(canvasTexture(128, 256, drawBark)),
  };
  const M = {
    stone: std('#ffffff', { map: T.stone }),
    stoneDark: std(SAND_D, { map: T.stone }),
    ashlar: std('#ffffff', { map: T.ashlar }),
    grass: std('#ffffff', { map: T.grass, roughness: 1 }),
    bark: std('#ffffff', { map: T.bark }),
    leaf: new THREE.MeshStandardMaterial({ map: canvasTexture(64, 64, drawLeaf), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 }),
    tuft: new THREE.MeshStandardMaterial({ map: canvasTexture(128, 128, drawTuft), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1 }),
    canopy: std('#4f8a2c', { flatShading: true }),
    canopy2: std('#6aa63a', { flatShading: true }),
    vine: std('#4d7a2a'),
    wood: std('#7a5434', { roughness: 0.8 }),
    woodDark: std('#4f3420', { roughness: 0.8 }),
    rope: std('#c9a86a'),
    clay: std('#b5603a', { roughness: 0.8 }),
    turq: new THREE.MeshStandardMaterial({ color: TURQ, emissive: TURQ, emissiveIntensity: 0.15, roughness: 0.4 }),
    water: new THREE.MeshStandardMaterial({ map: canvasTexture(256, 256, (c, w, h) => drawWater(c, w, h)), transparent: true, opacity: 0.85, roughness: 0.35 }),
    riverbed: std('#8a7a55', { roughness: 1 }),
    dark: std('#3a2c1e', { roughness: 1 }),
    fur: std('#7a4e2e', { roughness: 1 }),
    furLight: std('#d8b48a', { roughness: 1 }),
    white: std('#f4efe4', { roughness: 1 }),
    invisible: new THREE.MeshBasicMaterial({ visible: false }),
  };
  M.water.map.wrapS = M.water.map.wrapT = THREE.RepeatWrapping;

  // ----- Helpers -----
  const box = (min, max, mat, { collider = true, shadow = true } = {}) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(max[0] - min[0], max[1] - min[1], max[2] - min[2]), mat);
    o.position.set((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
    o.castShadow = o.receiveShadow = shadow;
    if (collider) o.userData.collider = true;
    return add(o);
  };
  const deco = (min, max, mat, shadow = true) => box(min, max, mat, { collider: false, shadow });
  const stop = (min, max) => { const o = box(min, max, M.invisible, { shadow: false }); o.raycast = () => {}; return o; }; // solid, but never in the crosshair's way
  const at = (geo, mat, pos, rot, parent = root) => {
    const o = new THREE.Mesh(geo, mat);
    o.position.set(...pos);
    if (rot) o.rotation.set(...rot);
    o.castShadow = o.receiveShadow = true;
    return add(o, parent);
  };
  const plane = (w, h, mat, pos, rotY = 0, parent = root) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    o.position.set(...pos); o.rotation.y = rotY; o.receiveShadow = true;
    return add(o, parent);
  };
  const pic = (w, h, draw, pos, rotY = 0, px = 512) => {
    const t = tex(px, Math.round((px * h) / w), draw);
    const mesh = plane(w, h, new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }), pos, rotY);
    mesh.userData.tex = t;
    return mesh;
  };
  const ground = (x0, z0, x1, z1, mat, y = 0.006) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), mat);
    o.rotation.x = -Math.PI / 2; o.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); o.receiveShadow = true;
    return add(o);
  };
  const withRepeat = (mat, x, y) => { const c = mat.clone(); c.map = mat.map.clone(); c.map.needsUpdate = true; c.map.repeat.set(x, y); return c; };
  // A stone wall along x (fixed z) or z (fixed x) from a to b, with gaps [from, to, top]
  const WT = 0.5;
  function wall(axis, fixed, a, b, height, gaps = [], { base = 0, mat = null, ragged = true } = {}) {
    const len = b - a;
    const wm = mat ?? withRepeat(new THREE.MeshStandardMaterial({ map: T.wall, roughness: 0.92 }), Math.max(1, len / 6), Math.max(1, height / 3.2));
    const piece = (p, q, y0, y1) => {
      if (q - p < 0.01 || y1 - y0 < 0.01) return;
      if (axis === 'x') box([p, y0, fixed - WT / 2], [q, y1, fixed + WT / 2], wm);
      else box([fixed - WT / 2, y0, p], [fixed + WT / 2, y1, q], wm);
    };
    let s = a;
    for (const [g0, g1, top = 3.2] of [...gaps].sort((x, y) => x[0] - y[0])) {
      piece(s, g0, base, base + height);
      if (top < height) piece(g0, g1, base + top, base + height);
      s = g1;
    }
    piece(s, b, base, base + height);
    // a ragged top: blocks along the wall head, some missing
    if (ragged) {
      for (let u = a + 0.4; u < b; u += 0.8) {
        if (R() < 0.35) continue;
        const hh = 0.2 + R() * 0.3, y = base + height;
        if (axis === 'x') deco([u - 0.38, y, fixed - 0.22], [u + 0.38, y + hh, fixed + 0.22], M.stone);
        else deco([fixed - 0.22, y, u - 0.38], [fixed + 0.22, y + hh, u + 0.38], M.stone);
      }
    }
  }
  const invisibleWall = (min, max) => box(min, max, M.invisible, { shadow: false });

  // ----- Sky, ground and light -----
  const sky = new THREE.Mesh(new THREE.SphereGeometry(160, 24, 12), new THREE.MeshBasicMaterial({ map: canvasTexture(16, 256, drawSky), side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.position.set(0, -20, 5);
  sky.renderOrder = -1;
  m.sky = add(sky);
  box([-40, -0.4, -40], [42, 0, 48], withRepeat(M.grass, 20, 22), { shadow: false }).receiveShadow = true;

  const hemi = new THREE.HemisphereLight('#bfe4ff', '#b08a5a', 0.9);
  add(hemi);
  const sun = new THREE.DirectionalLight('#fff0c8', 3.4);
  sun.position.set(16, 34, 14);
  sun.target.position.set(0, 0, 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 36, bottom: -36, near: 5, far: 90 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.04;
  root.add(sun, sun.target);
  m.lights.sun = sun; m.lights.hemi = hemi;

  // ----- The ford: the river, the stepping stones, Win's picnic and the jeep -----
  {
    const { x0, x1, z0, z1 } = RIVER;
    ground(x0 - 20, z0, x1 + 20, z1, M.riverbed, 0.004);
    const river = ground(x0 - 20, z0 - 0.3, x1 + 20, z1 + 0.3, M.water, 0.05);
    river.material = M.water.clone(); river.material.map = M.water.map.clone(); river.material.map.repeat.set(10, 1.4); river.material.map.needsUpdate = true;
    m.river = river;
    // muddy banks and reeds
    for (const z of [z0 - 0.35, z1 + 0.35]) deco([x0 - 20, 0, z - 0.3], [x1 + 20, 0.04, z + 0.3], std('#9c8358'), false);
    // stepping stones (low enough to walk on)
    for (const [x, z, lift] of [[0.2, 26.3, 0], [-0.4, 27.0, 0.012], [0.3, 27.7, 0.004], [-0.2, 28.4, 0.016], [0.4, 29.0, 0.008]]) {
      const s = at(new THREE.CylinderGeometry(0.45, 0.55, 0.2, 10), M.stoneDark, [x, 0.09 + lift, z]);
      s.userData.collider = true;
    }
    for (let i = 0; i < 40; i++) {
      const x = -14 + R() * 28, z = (R() < 0.5 ? z0 - 0.5 : z1 + 0.5) + (R() - 0.5) * 0.4;
      if (Math.abs(x) < 1.6) continue;
      const reed = at(new THREE.CylinderGeometry(0.015, 0.02, 0.8 + R() * 0.6, 4), M.vine, [x, 0.5, z], [(R() - 0.5) * 0.3, 0, (R() - 0.5) * 0.3]);
      reed.castShadow = false;
    }
    // Win's picnic: a blanket, the basket, a little table with lemonade, her chair
    deco([WIN.basket[0] - 1.1, 0.008, WIN.basket[1] - 0.8], [WIN.basket[0] + 0.9, 0.02, WIN.basket[1] + 0.9], std('#c8552f', { roughness: 1 }), false);
    for (let i = 0; i < 5; i++) deco([WIN.basket[0] - 1.1 + i * 0.4, 0.021, WIN.basket[1] - 0.8], [WIN.basket[0] - 0.95 + i * 0.4, 0.022, WIN.basket[1] + 0.9], std('#f2e6c8'), false);
    const basket = new THREE.Group();
    basket.position.set(WIN.basket[0], 0, WIN.basket[1]);
    at(new THREE.CylinderGeometry(0.34, 0.28, 0.32, 14, 1, true), std('#b8874a', { side: THREE.DoubleSide }), [0, 0.18, 0], null, basket);
    at(new THREE.CylinderGeometry(0.28, 0.28, 0.02, 14), std('#8a6234'), [0, 0.03, 0], null, basket);
    at(new THREE.TorusGeometry(0.31, 0.02, 6, 20, Math.PI), std('#8a6234'), [0, 0.34, 0], null, basket);
    add(basket);
    m.basket = tag(basket, 'basket');
    // Win in her folding chair: one of you, carved in the same sandstone as the players (the ruins
    // look), in a pink band, a straw sun hat with a red ribbon, her bad knee up on a cushion
    const win = new THREE.Group();
    win.position.set(WIN.at[0], 0, WIN.at[1]);
    win.rotation.y = Math.PI; // facing north, toward the ruins
    const canvas = std('#3d7fb8', { side: THREE.DoubleSide });
    const frame = std('#4f3420', { roughness: 0.7 });
    at(new THREE.BoxGeometry(0.62, 0.04, 0.5), canvas, [0, 0.45, 0], null, win);
    at(new THREE.BoxGeometry(0.62, 0.55, 0.04), canvas, [0, 0.76, -0.27], [-0.18, 0, 0], win);
    // crossed folding legs and the arm rests
    for (const sx of [-0.3, 0.3]) {
      for (const tilt of [-0.55, 0.55]) at(new THREE.CylinderGeometry(0.018, 0.018, 0.56), frame, [sx, 0.23, 0], [tilt, 0, 0], win);
      at(new THREE.CylinderGeometry(0.018, 0.018, 0.5), frame, [sx, 0.62, -0.02], [Math.PI / 2, 0, 0], win);
      at(new THREE.CylinderGeometry(0.018, 0.018, 0.4), frame, [sx, 0.75, -0.25], [-0.18, 0, 0], win);
    }
    const sitter = createCharacterModel('orchid', { style: 'ruins' });
    const body = sitter.group;
    body.rotation.y = Math.PI; // the blobs face -z; Win faces the chair's front (+z here)
    body.scale.set(1, 0.72, 1);
    body.position.set(0, 0.42, -0.04);
    win.add(body);
    m.winModel = sitter;
    const stone = std('#d9b98a', { roughness: 0.95 });
    // her legs, one down and the bad one up on a cushion and a little stool
    at(new THREE.CapsuleGeometry(0.075, 0.3, 4, 10), stone, [-0.12, 0.5, 0.25], [Math.PI / 2, 0, 0], win);
    at(new THREE.CapsuleGeometry(0.07, 0.26, 4, 10), stone, [-0.12, 0.25, 0.42], null, win);
    at(new THREE.CapsuleGeometry(0.075, 0.5, 4, 10), stone, [0.12, 0.5, 0.42], [Math.PI / 2, 0, 0], win);
    at(new THREE.BoxGeometry(0.34, 0.36, 0.32), std('#8a6234'), [0.12, 0.18, 0.72], null, win);
    at(new THREE.CylinderGeometry(0.17, 0.17, 0.1, 16), std('#f2e6c8', { roughness: 1 }), [0.12, 0.41, 0.72], null, win);
    // the sun hat
    const hatY = 0.42 + 1.6 * 0.72 - 0.02;
    at(new THREE.CylinderGeometry(0.42, 0.44, 0.025, 28), std('#e9d29a', { roughness: 1 }), [0, hatY, -0.04], [0.12, 0, 0], win);
    at(new THREE.CylinderGeometry(0.17, 0.2, 0.16, 20), std('#e9d29a', { roughness: 1 }), [0, hatY + 0.08, -0.05], [0.12, 0, 0], win);
    at(new THREE.TorusGeometry(0.195, 0.022, 6, 24), std('#c8552f'), [0, hatY + 0.03, -0.05], [Math.PI / 2 + 0.12, 0, 0], win);
    // a thermos of lemonade by the chair
    at(new THREE.CylinderGeometry(0.06, 0.06, 0.28, 12), std('#2f8a5a', { metalness: 0.2, roughness: 0.6 }), [0.45, 0.14, 0.2], null, win);
    at(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 12), std('#e9e2cf'), [0.45, 0.31, 0.2], null, win);
    add(win);
    m.win = tag(win, 'win');
    box([WIN.at[0] - 0.4, 0, WIN.at[1] - 0.35], [WIN.at[0] + 0.4, 1.4, WIN.at[1] + 0.95], M.invisible, { shadow: false });
    // a camera on a tripod, aimed at the jeep where Win lines everyone up for the photo
    const tri = new THREE.Group(); tri.position.set(0.6, 0, 34.2);
    tri.rotation.y = Math.atan2(0.6 - (-7.2), 34.2 - 33.4); // the lens (-z) toward the jeep
    const HEAD = new THREE.Vector3(0, 1.18, 0);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + Math.PI / 6;
      const foot = new THREE.Vector3(Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42);
      const dir = new THREE.Vector3().subVectors(HEAD, foot);
      const leg = at(new THREE.CylinderGeometry(0.014, 0.018, dir.length()), frame, foot.clone().addScaledVector(dir, 0.5).toArray(), null, tri);
      leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      at(new THREE.SphereGeometry(0.025, 8, 6), std('#2a2a2a'), [foot.x, 0.02, foot.z], null, tri);
    }
    at(new THREE.CylinderGeometry(0.05, 0.06, 0.08, 12), std('#2a2a2a'), [0, 1.2, 0], null, tri); // the head
    at(new THREE.BoxGeometry(0.24, 0.15, 0.13), std('#2a2a2a', { roughness: 0.5 }), [0, 1.32, 0], null, tri);
    at(new THREE.BoxGeometry(0.08, 0.05, 0.08), std('#2a2a2a', { roughness: 0.5 }), [-0.06, 1.42, 0.01], null, tri); // the viewfinder
    at(new THREE.CylinderGeometry(0.05, 0.055, 0.1, 16), std('#111', { roughness: 0.4 }), [0, 1.32, -0.11], [Math.PI / 2, 0, 0], tri);
    at(new THREE.CircleGeometry(0.04, 16), std('#5a7fa8', { roughness: 0.35 }), [0, 1.32, -0.161], [0, Math.PI, 0], tri);
    at(new THREE.BoxGeometry(0.05, 0.02, 0.03), std('#c8552f'), [0.08, 1.405, 0], null, tri); // the shutter button
    add(tri);
    tag(tri, 'camera');
    // the jeep: a friendly green four-by-four with a canvas top
    const jeep = new THREE.Group(); jeep.position.set(-7.2, 0, 33.4); jeep.rotation.y = 0.2;
    const paint = std('#5f7f45', { roughness: 0.6 });
    at(new THREE.BoxGeometry(1.7, 0.7, 3.4), paint, [0, 0.75, 0], null, jeep);
    at(new THREE.BoxGeometry(1.6, 0.75, 1.8), std('#c9b98a', { roughness: 1 }), [0, 1.45, 0.5], null, jeep);
    const glass = std('#7fb0cc', { roughness: 0.4 }), trim = std('#3f5a30', { roughness: 0.7 }), chrome = std('#8f938f', { roughness: 0.55 });
    at(new THREE.BoxGeometry(1.5, 0.5, 0.05), glass, [0, 1.35, -0.42], [0.2, 0, 0], jeep);
    for (const sx of [-0.78, 0, 0.78]) at(new THREE.BoxGeometry(0.06, 0.56, 0.07), trim, [sx, 1.35, -0.425], [0.2, 0, 0], jeep); // the windshield's frame
    at(new THREE.BoxGeometry(1.62, 0.06, 0.07), trim, [0, 1.62, -0.37], [0.2, 0, 0], jeep);
    // windows in the canvas, the doors' lines, handles and mirrors
    for (const sx of [-1, 1]) {
      for (const [z, w] of [[-0.02, 0.6], [0.85, 0.75]]) at(new THREE.BoxGeometry(0.02, 0.4, w), glass, [sx * 0.8, 1.5, z], null, jeep);
      for (const z of [-0.42, 0.42]) at(new THREE.BoxGeometry(0.02, 0.6, 0.025), trim, [sx * 0.852, 0.76, z], null, jeep);
      at(new THREE.BoxGeometry(0.03, 0.03, 0.14), chrome, [sx * 0.865, 0.95, 0.28], null, jeep);
      at(new THREE.BoxGeometry(0.14, 0.12, 0.03), trim, [sx * 0.95, 1.2, -0.55], null, jeep);
      for (const sz of [-1.1, 1.1]) {
        at(new THREE.BoxGeometry(0.34, 0.07, 1.0), trim, [sx * 0.86, 0.84, sz], null, jeep); // a mudguard
        at(new THREE.CylinderGeometry(0.16, 0.16, 0.3, 12), chrome, [sx * 0.87, 0.38, sz], [0, 0, Math.PI / 2], jeep); // a hub
      }
    }
    for (const sz of [-1.78, 1.78]) at(new THREE.BoxGeometry(1.75, 0.14, 0.12), chrome, [0, 0.48, sz], null, jeep); // bumpers
    for (let k = -3; k <= 3; k++) at(new THREE.BoxGeometry(0.035, 0.24, 0.02), trim, [k * 0.09, 0.85, -1.705], null, jeep); // the grille
    for (const sx of [-0.85, 0.85]) for (const sz of [-1.1, 1.1]) at(new THREE.CylinderGeometry(0.38, 0.38, 0.3, 16), std('#222'), [sx, 0.38, sz], [0, 0, Math.PI / 2], jeep);
    for (const sx of [-0.5, 0.5]) at(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 12), std('#fff6c8', { emissive: '#fff6c8', emissiveIntensity: 0.3 }), [sx, 0.85, -1.72], [Math.PI / 2, 0, 0], jeep);
    at(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 14), std('#222'), [0, 1.0, 1.82], [Math.PI / 2, 0, 0], jeep);
    add(jeep);
    box([-8.3, 0, 31.6], [-6.1, 1.5, 35.2], M.invisible, { shadow: false });
    tag(jeep, 'jeep');
    // the jungle's edge round the ford: invisible fences behind bushes
    // (they stand on the clearing's side of the leaves, so nobody walks into a bush)
    invisibleWall([-14.5, 0, 22], [-13.3, 4, 38.5]);
    invisibleWall([13.3, 0, 22], [14.5, 4, 38.5]);
    invisibleWall([-14.5, 0, 37.5], [14.5, 4, 38.5]);
    invisibleWall([-14.5, 0, 21.8], [-8, 4, 23.8]);
    invisibleWall([8, 0, 21.8], [14.5, 4, 23.8]);
    for (let i = 0; i < 36; i++) {
      const side = i % 3, u = R();
      const [x, z] = side === 0 ? [-15 - R() * 2, 22 + u * 16] : side === 1 ? [15 + R() * 2, 22 + u * 16] : [-14 + u * 28, 39.1 + R() * 2];
      bush(x, z, 0.8 + R() * 0.8);
    }
    for (let i = 0; i < 12; i++) { bush(-14 + R() * 5.4, 22.4 + R() * 0.5, 0.6 + R() * 0.4); bush(8.6 + R() * 5.4, 22.4 + R() * 0.5, 0.6 + R() * 0.4); }
  }

  // ----- The courtyard -----
  {
    const C = AREAS.courtyard;
    ground(C.x0, C.z0, C.x1, C.z1, withRepeat(std('#ffffff', { map: T.flags }), 3, 2.4));
    wall('z', C.x0, C.z0, C.z1, 3.2);
    wall('z', C.x1, C.z0, C.z1, 3.2);
    // the broken south wall, open to the ford
    wall('x', C.z1, C.x0, -3, 1.3);
    wall('x', C.z1, 3, C.x1, 1.1);
    // the market frieze on the west wall's inner face
    m.market = pic(6.4, 1.9, (c, w, h) => drawMarket(c, w, h, MARKET), [C.x0 + WT / 2 + 0.02, 1.75, 16], Math.PI / 2, 1400);
    tag(m.market, 'market');
    // columns, one fallen into drums; a stone bench; rubble
    column(-5.6, 12.4, 3.6); column(5.6, 12.4, 3.6); column(5.6, 19.6, 1.6);
    for (let k = 0; k < 3; k++) at(new THREE.CylinderGeometry(0.3, 0.3, 0.6, 14), M.stone, [4.2 - k * 0.68, 0.3, 19.8 + k * 0.1], [0, 0, Math.PI / 2 + (R() - 0.5) * 0.2]).userData.collider = true;
    box([-6.6, 0, 19.2], [-4.6, 0.32, 19.8], M.stone);
    rubble(0, 16, 5.5, 20);
    tufts(C.x0 + 0.4, C.z0 + 0.4, C.x1 - 0.4, C.z1 - 0.4, 40);
  }

  // ----- The gate in the Hall's south wall -----
  {
    const z = AREAS.hall.z1;
    m.gateDoors = [];
    for (const sx of [-1, 1]) {
      const d = box([sx < 0 ? -1.6 : 0, 0, z - 0.2], [sx < 0 ? 0 : 1.6, 3.2, z + 0.2], std('#ffffff', { map: T.stone, color: '#e2c595' }));
      d.userData.x0 = d.position.x; d.userData.side = sx;
      // a carved hand on each leaf
      const face = pic(1.2, 1.2, (c, w, h) => { drawStone(c, w, h, '#e2c595', 71 + sx); drawHand(c, w / 2, h / 2, w * 0.7, 4, { glow: true }); }, [0, 0, 0.205], 0, 256);
      root.remove(face); d.add(face); face.position.set(0, 0.1, 0.205);
      m.gateDoors.push(d);
    }
    // the lintel and its three baskets (no numbers)
    box([-2.2, 3.19, z - 0.3], [2.2, 4.1, z + 0.3], M.stone);
    m.lintel = pic(4.0, 0.82, (c, w, h) => drawLintel(c, w, h, GATE), [0, 3.65, z + 0.31], 0, 1200);
    tag(m.lintel, 'lintel');
    // the dial plate beside the gate (courtyard side)
    const plate = new THREE.Group(); plate.position.set(2.7, 1.35, z + WT / 2 + 0.06);
    at(new THREE.BoxGeometry(1.4, 1.1, 0.1), M.stoneDark, [0, 0, 0], null, plate);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.0), new THREE.MeshStandardMaterial({ map: tex(512, 394, drawDialPlate), roughness: 0.85 }));
    face.position.z = 0.052; plate.add(face);
    add(plate);
    m.dials = tag(plate, 'gate');
  }

  // ----- The Hall of Many Hands -----
  {
    const Hh = AREAS.hall;
    ground(Hh.x0, Hh.z0, Hh.x1, Hh.z1, withRepeat(std('#ffffff', { map: T.flags }), 4, 3.6));
    wall('x', Hh.z1, Hh.x0, Hh.x1, H_HALL, [[-1.6, 1.6, 3.2]]);
    wall('x', Hh.z0, Hh.x0, Hh.x1, H_HALL, [[-1.5, 1.5, 3.0]]);
    wall('z', Hh.x0, Hh.z0, Hh.z1, H_HALL, [[-1.6, 1.6, 3.0]]);
    wall('z', Hh.x1, Hh.z0, Hh.z1, H_HALL, [[-1.6, 1.6, 3.0]]);
    // the broken roof: slabs round the edge, open in the middle to the sun
    for (let x = Hh.x0; x < Hh.x1; x += 2.5) for (let z = Hh.z0; z < Hh.z1; z += 2.25) {
      const cx = x + 1.25, cz = z + 1.125;
      if (Math.hypot(cx - 0.5, (cz - 1) * 1.15) < 5.6 || R() < 0.18) continue;
      deco([x + 0.02, H_HALL, z + 0.02], [x + 2.48, H_HALL + 0.4, z + 2.23], withRepeat(M.stone, 1, 1));
    }
    // turquoise inlay lines round the walls: they light up when the Hall wakes
    const inlay = M.turq.clone();
    m.inlayMat = inlay;
    for (const [axis, fixed, a, b, side] of [['x', Hh.z1, Hh.x0, Hh.x1, -1], ['x', Hh.z0, Hh.x0, Hh.x1, 1], ['z', Hh.x0, Hh.z0, Hh.z1, 1], ['z', Hh.x1, Hh.z0, Hh.z1, -1]]) {
      const o = WT / 2 + 0.01;
      for (const y of [0.55, 2.95]) {
        if (axis === 'x') deco([a + 0.3, y, fixed + side * o - 0.01], [b - 0.3, y + 0.05, fixed + side * o + 0.01], inlay, false);
        else deco([fixed + side * o - 0.01, y, a + 0.3], [fixed + side * o + 0.01, y + 0.05, b - 0.3], inlay, false);
      }
    }
    // columns and their capitals, vines, grass in the cracks
    for (const [x, z] of [[-7, -5], [7, -5], [-7, 7], [7, 7]]) column(x, z, H_HALL);
    tufts(Hh.x0 + 0.5, Hh.z0 + 0.5, Hh.x1 - 0.5, Hh.z1 - 0.5, 50);
    rubble(0, 1, 8, 24);
    for (const [x, z, l] of [[-9.6, 4, 2.6], [-9.6, -4, 3.2], [9.6, 5, 2.2], [9.6, -5, 3.0], [-4, -7.6, 2.4], [5, -7.6, 1.8], [-6, 9.6, 2.2], [6.5, 9.6, 2.8], [3.2, -2.4, 1.6], [-2.4, 3.6, 1.2]]) vine(x, z, l, H_HALL);
    // the east wall's key to the rule pictures
    m.key = pic(5.2, 1.9, drawKey, [Hh.x1 - WT / 2 - 0.02, 1.8, 5.6], -Math.PI / 2, 1400);
    tag(m.key, 'key');
    // a carving by the terrace door: the spring, the steps and the basins
    pic(1.6, 1.1, (c, w, h) => {
      drawStone(c, w, h, '#d4b285', 77);
      c.strokeStyle = INK; c.lineWidth = 5; c.strokeRect(8, 8, w - 16, h - 16);
      c.strokeStyle = '#2f7f78'; c.lineWidth = 6;
      c.beginPath(); c.moveTo(w / 2, 40); c.lineTo(w / 2, h * 0.35); c.lineTo(w * 0.25, h * 0.6); c.moveTo(w / 2, h * 0.35); c.lineTo(w * 0.75, h * 0.6); c.stroke();
      for (const x of [0.15, 0.38, 0.62, 0.85]) { c.strokeStyle = INK; c.strokeRect(w * x - 30, h * 0.72, 60, 40); }
      glyphBand(c, 20, h - 50, w - 40, 30, 3);
    }, [-2.6, 1.7, Hh.z0 + WT / 2 + 0.02], 0, 512);
    // the sun shaft through the roof, and dust drifting in it
    const shaftTex = canvasTexture(64, 256, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,240,200,0)'); g.addColorStop(0.5, 'rgba(255,240,200,1)'); g.addColorStop(1, 'rgba(255,240,200,0)');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      const v = c.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.3, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.9)');
      c.globalCompositeOperation = 'destination-out'; c.fillStyle = v; c.fillRect(0, 0, w, h);
    });
    const shaftMat = new THREE.MeshBasicMaterial({ map: shaftTex, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const shaft = new THREE.Group();
    for (let k = 0; k < 3; k++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 7.5), shaftMat); p.rotation.y = (k / 3) * Math.PI; p.raycast = () => {}; shaft.add(p); } // light doesn't block aim
    const dir = sun.position.clone().normalize();
    shaft.position.set(TABLE.x + dir.x * 2.2, 3.4, TABLE.z + dir.z * 2.2);
    shaft.lookAt(shaft.position.clone().add(dir)); shaft.rotateX(Math.PI / 2);
    m.shaft = add(shaft);
    const motes = new THREE.BufferGeometry(); const mp = [];
    for (let i = 0; i < 360; i++) mp.push(TABLE.x + (R() - 0.5) * 3.2 + 0.8, R() * 5, TABLE.z + (R() - 0.5) * 3.2 + 0.6);
    motes.setAttribute('position', new THREE.Float32BufferAttribute(mp, 3));
    m.dust = add(new THREE.Points(motes, new THREE.PointsMaterial({ color: '#fff4d6', size: 0.03, transparent: true, opacity: 0.85, depthWrite: false })));
    const bounce = new THREE.PointLight('#ffcf8a', 6, 9, 1.5); bounce.position.set(TABLE.x, 1.4, TABLE.z); add(bounce);

    // ----- The council table, its ten seats, the Gift Box -----
    const table = new THREE.Group(); table.position.set(TABLE.x, 0, TABLE.z);
    at(new THREE.CylinderGeometry(0.9, 1.1, 0.62, 24), M.stoneDark, [0, 0.31, 0], null, table);
    const topTex = tex(1024, 1024, (c, w, h) => drawTableTop(c, w, h, TRADES, RULES));
    const topMat = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.85 });
    const top = at(new THREE.CylinderGeometry(TABLE.r, TABLE.r, 0.18, 40), [M.stone, topMat, M.stone], [0, 0.71, 0], null, table);
    top.rotation.y = 0; // the texture's seat 0 sits at +z, toward the gate
    m.tableTop = top;
    // the round lid in the middle, which turns aside for the box
    const lid = at(new THREE.CylinderGeometry(0.55, 0.55, 0.04, 28), std('#c9a777'), [0, 0.82, 0], null, table);
    m.lid = lid;
    add(table);
    m.table = tag(table, 'table');
    // solid all the way to the round top's rim (four overlapping boxes), so nobody stands under it
    for (const hw of [0.5, 0.9, 1.2, 1.42]) { const hd = Math.sqrt(1.52 ** 2 - hw ** 2); box([TABLE.x - hw, 0, TABLE.z - hd], [TABLE.x + hw, 0.8, TABLE.z + hd], M.invisible, { shadow: false }); }
    // the Gift Box: a carved stone casket that rises out of the middle
    const gift = new THREE.Group(); gift.position.set(TABLE.x, 0.3, TABLE.z);
    const boxMat = std('#ffffff', { map: tex(256, 256, (c, w, h) => { drawStone(c, w, h, '#e2c595', 81); glyphBand(c, 0, h * 0.35, w, h * 0.3, 4); }) });
    at(new THREE.BoxGeometry(0.66, 0.36, 0.46), boxMat, [0, 0.18, 0], null, gift);
    const boxLid = new THREE.Group(); boxLid.position.set(0, 0.36, -0.23); gift.add(boxLid);
    at(new THREE.BoxGeometry(0.7, 0.08, 0.5), boxMat, [0, 0.04, 0.23], null, boxLid);
    for (let i = 0; i < 4; i++) at(new THREE.BoxGeometry(0.1, 0.05, 0.03), M.turq, [-0.24 + i * 0.16, 0.18, 0.235], null, gift);
    m.giftBox = gift; m.boxLid = boxLid;
    add(gift);
    tag(gift, 'box');
    // the seats
    TRADES.forEach((trade, k) => {
      const [x, z] = seatAt(k);
      const a = Math.atan2(x - TABLE.x, z - TABLE.z); // facing away from the table
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = a;
      const isHand = HAND_SEATS.includes(trade);
      const picTex = tex(256, 256, (c, w, h) => { drawStone(c, w, h, '#d9bd8e', 90 + k); c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16); drawTrade(c, w / 2, h / 2, w * 0.66, trade); });
      const picMat = new THREE.MeshStandardMaterial({ map: picTex, roughness: 0.85 });
      if (isHand) {
        // a pedestal with a socket for its stone hand
        at(new THREE.BoxGeometry(0.56, 0.9, 0.56), M.stone, [0, 0.45, 0], null, g);
        at(new THREE.BoxGeometry(0.3, 0.04, 0.3), M.dark, [0, 0.905, 0], null, g);
        const face = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.46), picMat); face.position.set(0, 0.5, 0.285); g.add(face);
        const face2 = face.clone(); face2.rotation.y = Math.PI; face2.position.z = -0.285; g.add(face2);
      } else {
        // a low stool (low enough to step up on) with a carved back
        at(new THREE.BoxGeometry(0.62, 0.3, 0.62), M.stone, [0, 0.15, 0], null, g);
        // (the back is not a collider: turned round the table, its box would cover the seat
        // and push someone sitting up onto it)
        at(new THREE.BoxGeometry(0.66, 0.85, 0.12), M.stone, [0, 0.42, 0.44], null, g).userData.noCollide = true;
        const face = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), picMat); face.position.set(0, 0.5, 0.505); g.add(face);
        const face2 = face.clone(); face2.rotation.y = Math.PI; face2.position.z = 0.375; g.add(face2);
      }
      add(g);
      g.traverse((o) => { if (o.isMesh && o.material !== picMat && !o.userData.noCollide) o.userData.collider = true; });
      // (so the back is a row of small stops along its outer face instead)
      if (!isHand) for (let i = -2; i <= 2; i++) {
        const lx = i * 0.135, bx = x + lx * Math.cos(a) + 0.5 * Math.sin(a), bz = z - lx * Math.sin(a) + 0.5 * Math.cos(a);
        stop([bx - 0.04, 0, bz - 0.04], [bx + 0.04, 0.845, bz + 0.04]);
      }
      m.seats[trade] = tag(g, isHand ? 'socket' : 'seat', { trade });
    });
  }

  // ----- The vine tower (west) -----
  {
    const Tw = AREAS.tower;
    ground(Tw.x0, Tw.z0, Tw.x1, Tw.z1, withRepeat(std('#ffffff', { map: T.flags }), 2, 2.4));
    wall('z', Tw.x0, Tw.z0, Tw.z1, 7.2);
    wall('x', Tw.z0, Tw.x0, Tw.x1, 7.2);
    wall('x', Tw.z1, Tw.x0, Tw.x1, 7.2);
    invisibleWall([-10.25, 4.9, -5.25], [-9.75, 9, 5.25]); // nobody climbs from the balcony onto the Hall's roof
    for (const s of STEPS) {
      const b = box([s.x0, 0, s.z0], [s.x1, s.top, s.z1], withRepeat(M.ashlar, Math.max(0.4, (s.x1 - s.x0) / 3), Math.max(0.3, s.top / 3)));
      b.userData.step = true;
    }
    for (const [x, z, l] of [[-17.7, -2, 5.5], [-17.7, 1.5, 4.2], [-13, 4.7, 5], [-15.8, -4.7, 3], [-11.4, 4.7, 4.2]]) vine(x, z, l, 7.2);
    tufts(-16, -3, -10.4, 3, 16);
  }

  // ----- The fruit grove (east) -----
  {
    const G = AREAS.grove;
    wall('x', G.z0, G.x0, G.x1, 3);
    wall('x', G.z1, G.x0, G.x1, 3);
    wall('z', G.x1, G.z0, G.z1, 3.4);
    tufts(G.x0 + 0.4, G.z0 + 0.4, G.x1 - 0.4, G.z1 - 0.4, 70);
    // the mango tree, heavy with fruit
    m.treeTop = tree(TREE[0], TREE[2], 4.6, 2.6, true);
    m.tree = tag(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.6, 10), M.invisible), 'tree');
    m.tree.position.set(TREE[0], 1.3, TREE[2]); add(m.tree);
    // the fig tree with Grumpy's branch
    tree(14.9, -3.6, 4.2, 2.3, false);
    at(new THREE.CylinderGeometry(0.09, 0.12, 1.4, 8), M.bark, [14.35, 1.82, -3.35], [0, 0, Math.PI / 2.4]);
    // the parrot wall: ledges and a crowd of bright parrots
    const parrots = new THREE.Group();
    const colors = ['#e2382f', '#2f9be2', '#f2c22e', '#3fb84a', '#e2382f', '#2f9be2', '#3fb84a', '#f2c22e', '#e27a2f'];
    for (let i = 0; i < 9; i++) {
      const y = 1.4 + (i % 3) * 0.7, z = PARROT_WALL[2] - 2.4 + Math.floor(i / 3) * 1.6 + (i % 2) * 0.4;
      at(new THREE.BoxGeometry(0.36, 0.06, 0.6), M.stone, [21.6, y - 0.04, z], null, parrots);
      parrot(parrots, 21.62, y, z, colors[i], i);
    }
    add(parrots);
    m.parrots = tag(parrots, 'parrots');
    const pwall = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.6, 5.4), M.invisible); pwall.position.set(21.7, 2.0, PARROT_WALL[2]); add(pwall); tag(pwall, 'parrots');
    // the dry well, its windlass and bucket
    const well = new THREE.Group(); well.position.set(WELL[0], 0, WELL[2]);
    at(new THREE.CylinderGeometry(0.95, 1.0, 0.8, 18, 1, true), std('#ffffff', { map: T.stone, side: THREE.DoubleSide }), [0, 0.4, 0], null, well);
    at(new THREE.TorusGeometry(0.97, 0.08, 6, 24), M.stone, [0, 0.8, 0], [Math.PI / 2, 0, 0], well);
    at(new THREE.CircleGeometry(0.92, 20), M.dark, [0, 0.03, 0], [-Math.PI / 2, 0, 0], well);
    for (const sx of [-1.05, 1.05]) at(new THREE.BoxGeometry(0.12, 1.7, 0.12), M.wood, [sx, 0.85, 0], null, well);
    const roller = at(new THREE.CylinderGeometry(0.1, 0.1, 2.0, 10), M.wood, [0, 1.6, 0], [0, 0, Math.PI / 2], well);
    at(new THREE.BoxGeometry(0.06, 0.4, 0.06), M.woodDark, [1.15, 1.45, 0], null, well);
    const rope = at(new THREE.CylinderGeometry(0.012, 0.012, 1, 5), M.rope, [0, 1.1, 0], null, well);
    const bucket = at(new THREE.CylinderGeometry(0.16, 0.13, 0.24, 12, 1, true), std('#7a5434', { side: THREE.DoubleSide }), [0, 0.15, 0], null, well);
    m.well = { roller, rope, bucket };
    add(well);
    box([WELL[0] - 0.95, 0, WELL[2] - 0.95], [WELL[0] + 0.95, 0.8, WELL[2] + 0.95], M.invisible, { shadow: false });
    for (const sx of [-1.05, 1.05]) stop([WELL[0] + sx - 0.06, 0, WELL[2] - 0.06], [WELL[0] + sx + 0.06, 1.7, WELL[2] + 0.06]);
    stop([WELL[0] - 1, 1.5, WELL[2] - 0.1], [WELL[0] + 1, 1.7, WELL[2] + 0.1]);
    tag(well, 'windlass');
    // the Twins' pillar stub
    const stub = at(new THREE.CylinderGeometry(0.42, 0.46, 1.7, 14), M.stone, [MONKEYS.twins.at[0], 0.85, MONKEYS.twins.at[2]]);
    stub.userData.collider = true;
    rubble(16, 1, 4, 14);
  }

  // ----- The water terraces (north) -----
  {
    const W = AREAS.terraces;
    // three levels, a step at each edge
    box([W.x0, 0, -20], [W.x1, 0.6, -14], withRepeat(M.ashlar, 6, 0.3));
    box([W.x0, 0, -14], [W.x1, 0.3, -13.4], withRepeat(M.ashlar, 6, 0.15));
    box([W.x0, 0, W.z0], [W.x1, 1.2, -20], withRepeat(M.ashlar, 6, 0.5));
    box([W.x0, 0, -20], [W.x1, 0.9, -19.4], withRepeat(M.ashlar, 6, 0.4));
    ground(W.x0, -13.4, W.x1, W.z1, withRepeat(std('#ffffff', { map: T.flags }), 4, 1.2));
    ground(W.x0, -19.4, W.x1, -14, withRepeat(std('#ffffff', { map: T.flags }), 4, 1.2), 0.606);
    ground(W.x0, W.z0, W.x1, -20, withRepeat(std('#ffffff', { map: T.flags }), 4, 1.2), 1.206);
    wall('z', W.x0, W.z0, W.z1, 3.6);
    wall('z', W.x1, W.z0, W.z1, 3.6);
    wall('x', W.z0, W.x0, W.x1, 4.4);
    tufts(W.x0 + 0.4, -13.2, W.x1 - 0.4, -8.4, 24);
    // the spring: a carved face in the north wall
    const springY = 1.2;
    const head = new THREE.Group(); head.position.set(NODES.spring[0], springY, W.z0 + WT / 2);
    at(new THREE.BoxGeometry(1.4, 1.6, 0.3), M.stone, [0, 1.3, 0.15], null, head);
    const faceTex = tex(256, 256, (c, w, h) => {
      drawStone(c, w, h, '#d9bd8e', 101);
      c.strokeStyle = INK; c.lineWidth = 8;
      c.beginPath(); c.arc(w / 2, h / 2, w * 0.4, 0, Math.PI * 2); c.stroke();
      for (const sx of [-1, 1]) { c.beginPath(); c.arc(w / 2 + sx * 45, h * 0.42, 16, 0, Math.PI * 2); c.stroke(); }
      c.beginPath(); c.ellipse(w / 2, h * 0.68, 30, 18, 0, 0, Math.PI * 2); c.stroke();
      c.fillStyle = TURQ; for (const sx of [-1, 1]) { c.beginPath(); c.arc(w / 2 + sx * 45, h * 0.42, 7, 0, Math.PI * 2); c.fill(); }
    });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.85 }));
    face.position.set(0, 1.3, 0.31); head.add(face);
    at(new THREE.BoxGeometry(0.18, 0.12, 0.5), M.stone, [0, 0.95, 0.5], null, head); // the spout
    add(head);
    // the spring's stone lever
    const lever = new THREE.Group(); lever.position.set(1.4, springY, W.z0 + 0.9);
    at(new THREE.BoxGeometry(0.4, 0.5, 0.4), M.stoneDark, [0, 0.25, 0], null, lever);
    const arm = new THREE.Group(); arm.position.y = 0.5; lever.add(arm);
    at(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 8), M.wood, [0, 0.45, 0], null, arm);
    at(new THREE.SphereGeometry(0.1, 10, 8), M.turq, [0, 0.92, 0], null, arm);
    arm.rotation.x = -0.5;
    m.leverArm = arm;
    add(lever);
    lever.traverse((o) => { if (o.isMesh) o.userData.collider = o.parent === lever; });
    m.spring = tag(lever, 'spring');
    m.springFall = at(new THREE.BoxGeometry(0.14, 0.95, 0.05), M.water, [0, springY + 0.45, W.z0 + 0.8]);
    m.springFall.castShadow = false;
    // channels, their sluice gates and their water
    const nodeY = (n) => terraceY(NODES[n][1]);
    // A channel runs flat along each terrace and drops in a little fall at every step, so it
    // never cuts through the stone; its water is a group of pieces shown or hidden together.
    const groundAt = (z) => (z < -20 ? 1.2 : z < -19.4 ? 0.9 : z < -14 ? 0.6 : z < -13.4 ? 0.3 : 0);
    const EDGES = [-20, -19.4, -14, -13.4];
    let lift = 0; // each channel a hair higher than the last: where two meet, their stones never share a plane
    const channel = (from, to) => {
      lift += 0.004;
      const [x0, z0] = NODES[from], [x1, z1] = NODES[to];
      const y0 = from === 'spring' ? springY : nodeY(from);
      const L = Math.hypot(x1 - x0, z1 - z0);
      const g = new THREE.Group();
      g.position.set(x0, y0 + lift, z0);
      g.rotation.y = Math.atan2(x1 - x0, z1 - z0);
      const zAt = (t) => z0 + ((z1 - z0) * t) / L;
      const cuts = [0];
      if (Math.abs(z1 - z0) > 1e-6) for (const e of EDGES) { const t = ((e - z0) / (z1 - z0)) * L; if (t > 0.05 && t < L - 0.05) cuts.push(t); }
      cuts.push(L); cuts.sort((a, b) => a - b);
      const water = new THREE.Group(); g.add(water);
      const wmat = M.water.clone(); wmat.map = M.water.map.clone(); wmat.map.repeat.set(0.5, 1); wmat.map.needsUpdate = true;
      let prevY = null;
      for (let i = 0; i + 1 < cuts.length; i++) {
        const ta = cuts[i], tb = cuts[i + 1], len = tb - ta, mid = (ta + tb) / 2;
        const y = groundAt(zAt(mid)) - y0;
        at(new THREE.BoxGeometry(0.5, 0.06, len), M.stoneDark, [0, y + 0.03, mid], null, g);
        for (const sx of [-0.25, 0.25]) at(new THREE.BoxGeometry(0.07, 0.16, len), M.stone, [sx, y + 0.1, mid], null, g);
        const w = at(new THREE.BoxGeometry(0.42, 0.02, len), wmat, [0, y + 0.1, mid], null, water);
        w.castShadow = false;
        if (prevY !== null && prevY > y) {
          // the little fall down the step's face
          const fall = at(new THREE.BoxGeometry(0.42, prevY - y, 0.03), wmat, [0, (prevY + y) / 2 + 0.1, ta + 0.03], null, water);
          fall.castShadow = false;
        }
        prevY = y;
      }
      water.visible = false;
      g.userData.groundAt = (t) => groundAt(zAt(t)) - y0;
      add(g);
      return { g, water, L };
    };
    const nodeStone = (n, r = 0.45) => {
      const [x, z] = NODES[n];
      const y = nodeY(n);
      at(new THREE.CylinderGeometry(r, r + 0.05, 0.24, 14), M.stoneDark, [x, y + 0.12, z]);
      const pool = at(new THREE.CylinderGeometry(r - 0.08, r - 0.08, 0.02, 14), M.water, [x, y + 0.236, z]);
      pool.visible = false; pool.castShadow = false;
      return pool;
    };
    m.pools = {};
    for (const n of ['F1', 'F2', 'F3', 'F4']) m.pools[n] = nodeStone(n);
    // the hand number on each fork stone (1 to 4)
    ['F1', 'F2', 'F3', 'F4'].forEach((n, i) => {
      const [x, z] = NODES[n];
      const s = pic(0.5, 0.5, (c, w, h) => { drawStone(c, w, h, '#d9bd8e', 110 + i); drawHand(c, w / 2, h / 2, w * 0.7, i + 1); }, [x, nodeY(n) + 0.252, z], 0, 128);
      s.rotation.x = -Math.PI / 2;
    });
    m.channels.a = channel('spring', 'F1');
    for (const [from, ways] of Object.entries(NET)) for (const [g, to] of ways) {
      if (g === 'a') continue;
      m.channels[g] = channel(from, to);
      // the sluice gate: a wooden board in a stone frame, 0.8 m down the channel
      const { g: grp } = m.channels[g];
      const gate = new THREE.Group(); gate.position.set(0, grp.userData.groundAt(0.8), 0.8); grp.add(gate);
      for (const sx of [-0.32, 0.32]) at(new THREE.BoxGeometry(0.1, 0.7, 0.14), M.stone, [sx, 0.35, 0], null, gate);
      at(new THREE.BoxGeometry(0.76, 0.1, 0.16), M.stone, [0, 0.72, 0], null, gate);
      const board = at(new THREE.BoxGeometry(0.52, 0.3, 0.05), M.wood, [0, 0.2, 0], null, gate);
      const handle = at(new THREE.BoxGeometry(0.06, 0.25, 0.04), M.woodDark, [0, 0.42, 0], null, board.parent);
      m.sluices[g] = { board, handle };
      tag(gate, 'sluice', { gate: g });
      const hit = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.9, 0.4), M.invisible); hit.position.y = 0.45; gate.add(hit); hit.userData = { id: 'sluice', gate: g };
      void GATE_WAYS;
    }
    // the drain: a dark mouth in the east wall
    at(new THREE.BoxGeometry(0.1, 0.5, 0.7), M.dark, [W.x1 - WT / 2 - 0.05, terraceY(NODES.drain[1]) + 0.25, NODES.drain[1]]);
    // the four basins, each with its mark
    for (const b of ['W', 'X', 'Y', 'Z']) {
      const [x, z] = NODES[b];
      const g = new THREE.Group(); g.position.set(x, 0, z);
      for (const [dx, dz, w, d] of [[0, -0.85, 1.8, 0.1], [0, 0.85, 1.8, 0.1], [-0.85, 0, 0.1, 1.6], [0.85, 0, 0.1, 1.6]]) at(new THREE.BoxGeometry(w, 0.6, d), M.stone, [dx, 0.3, dz], null, g);
      at(new THREE.BoxGeometry(1.6, 0.04, 1.6), M.stoneDark, [0, 0.02, 0], null, g);
      const water = at(new THREE.BoxGeometry(1.59, 1, 1.59), M.water, [0, 0, 0], null, g);
      water.castShadow = false; water.scale.y = 0.001; water.position.y = 0.046;
      const mark = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.5), new THREE.MeshStandardMaterial({ map: tex(256, 142, (c, w, h) => drawMark(c, w, h, JARS[b])), roughness: 0.85 }));
      mark.position.set(0, 0.3, 0.91); g.add(mark);
      // a carved animal on the rim, for the basin's name
      const animal = { W: '#4f8a5a', X: '#6aa63a', Y: '#6f8fb0', Z: '#3d7fb8' }[b];
      at(new THREE.SphereGeometry(0.14, 10, 8), std(animal), [0.6, 0.66, 0.85], null, g).scale.set(1.2, 0.7, 1);
      add(g);
      box([x - 0.9, 0, z - 0.9], [x + 0.9, 0.6, z + 0.9], M.invisible, { shadow: false });
      m.basins[b] = { water, group: tag(g, 'basin', { basin: b }) };
    }
  }

  // ----- The monkeys and their nooks -----
  const TOWER_NOOKS = {
    pip: [-17.45, 3.0, 0.65], // the step below Pip's
    ringtail: [-17.45, 2.1, 3.45], // the landing's open side
    sleepy: [-12.0, 0.6, 4.55], // the step below Sleepy's
  };
  for (const [id, mk] of Object.entries(MONKEYS)) {
    const g = monkey(id);
    g.position.set(...mk.at);
    // face the open middle of their area
    const c = id === 'grumpy' || id === 'twins' ? [16, 1] : [-13.5, 0];
    g.rotation.y = Math.atan2(c[0] - mk.at[0], c[1] - mk.at[2]);
    g.userData.yaw0 = g.rotation.y;
    add(g);
    m.monkeys[id] = tag(g, 'monkey', { monkey: id });
    // the nook: a little pile of their favorite things beside them
    const nook = new THREE.Group();
    const along = new THREE.Vector3(Math.cos(g.rotation.y), 0, -Math.sin(g.rotation.y)).multiplyScalar(0.55);
    // (on the tower's stairs a nook beside its monkey would sink into the next step or the
    // wall, so those three sit on open stone just below their monkey, where you can see them)
    const spot = TOWER_NOOKS[id] ?? [mk.at[0] + along.x, mk.at[1], mk.at[2] + along.z];
    nook.position.set(...spot);
    stash(nook, mk.wants);
    add(nook);
    tag(nook, 'nook', { monkey: id });
  }

  // ----- The things you carry -----
  for (const id of ['jam', 'whistle', 'clayhand', 'scarf', 'bead', 'mango', 'feather', 'bracelet', 'ball', 'hand-weaver', 'hand-drummer', 'hand-healer', 'hand-potter']) {
    const g = item(id);
    add(g);
    m.items[id] = tag(g, 'item', { item: id });
  }

  // ----- The jungle all round -----
  for (let i = 0; i < 120; i++) {
    const a = R() * Math.PI * 2, d = 0.95 + R() * 0.5;
    const x = Math.cos(a) * 34 * d + 1, z = Math.sin(a) * 36 * d + 4;
    if (x > -16 && x < 16 && z > 21 && z < 40) continue; // keep the ford open
    tree(x, z, 6 + R() * 5, 3 + R() * 2.5, false, true);
  }
  for (const [x, z] of [[-20, -10], [-21, 8], [-12, 12], [12, 13], [25, -6], [24, 6], [-13, -14], [13, -20], [-14, -24], [0, -30], [26, 14], [-24, -2]]) tree(x, z, 7 + R() * 3, 3.6, false, true);

  // ----- Rain (hidden until three o'clock) -----
  {
    const N = 2400, pos = new Float32Array(N * 6);
    for (let i = 0; i < N; i++) {
      const x = -16 + R() * 40, y = R() * 18, z = -28 + R() * 64;
      pos.set([x, y, z, x + 0.03, y - 0.5, z + 0.02], i * 6);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#cfe4f2', transparent: true, opacity: 0.45, depthWrite: false }));
    rain.visible = false; rain.frustumCulled = false;
    m.rain = add(rain);
  }

  mergeStatic(root, [interactables, m.gateDoors, m.items, m.monkeys, m.sluices, m.channels, m.basins, m.pools, m.giftBox, m.lid, m.tableTop, m.leverArm,
    m.springFall, m.well, m.river, m.rain, m.dust, m.shaft, m.sky, m.treeTop]);
  return { root, interactables, m };

  // ---------- Pieces ----------
  function column(x, z, h) {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    at(new THREE.CylinderGeometry(0.3, 0.34, h, 16), M.stone, [0, h / 2, 0], null, g);
    at(new THREE.BoxGeometry(0.85, 0.24, 0.85), M.stone, [0, 0.12, 0], null, g);
    if (h > 2.5) at(new THREE.BoxGeometry(0.9, 0.26, 0.9), M.stone, [0, h - 0.13, 0], null, g);
    add(g);
    box([x - 0.34, 0, z - 0.34], [x + 0.34, h, z + 0.34], M.invisible, { shadow: false });
  }
  function rubble(cx, cz, r, n) {
    for (let i = 0; i < n; i++) {
      const s = 0.06 + R() * 0.16, a = R() * Math.PI * 2, d = r * (0.4 + R() * 0.6);
      at(new THREE.DodecahedronGeometry(s, 0), R() < 0.5 ? M.stoneDark : M.stone, [cx + Math.cos(a) * d, s * 0.6, cz + Math.sin(a) * d], [R() * 3, R() * 3, 0]);
    }
  }
  function tufts(x0, z0, x1, z1, n) {
    for (let i = 0; i < n; i++) {
      const t = new THREE.Group();
      for (let k = 0; k < 2; k++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4), M.tuft); p.rotation.y = (k * Math.PI) / 2; p.position.y = 0.19; t.add(p); }
      t.position.set(x0 + R() * (x1 - x0), 0, z0 + R() * (z1 - z0));
      t.scale.setScalar(0.6 + R() * 0.9);
      add(t);
    }
  }
  function vine(x, z, len, top) {
    const pts = [];
    for (let i = 0; i <= 8; i++) pts.push(new THREE.Vector3(x + Math.sin(i * 0.9) * 0.08, top - (i / 8) * len, z + Math.cos(i * 0.7) * 0.08));
    const curve = new THREE.CatmullRomCurve3(pts);
    at(new THREE.TubeGeometry(curve, 20, 0.022, 5), M.vine, [0, 0, 0]);
    for (let i = 0; i < len * 9; i++) {
      const p = curve.getPoint(R());
      at(new THREE.PlaneGeometry(0.16, 0.22), M.leaf, [p.x, p.y, p.z], [R() * 1.5, R() * 6, R()]);
    }
  }
  function bush(x, z, s) {
    at(new THREE.IcosahedronGeometry(s, 0), R() < 0.5 ? M.canopy : M.canopy2, [x, s * 0.6, z]).scale.y = 0.8;
  }
  function tree(x, z, h, crown, mangoes, far = false) {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    at(new THREE.CylinderGeometry(0.22, 0.36, h, 8), M.bark, [0, h / 2, 0], null, g);
    const n = far ? 3 : 5;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + R();
      const c = at(new THREE.IcosahedronGeometry(crown * (0.5 + R() * 0.25), 1), R() < 0.5 ? M.canopy : M.canopy2, [Math.cos(a) * crown * 0.45, h + (R() - 0.3) * crown * 0.4, Math.sin(a) * crown * 0.45], null, g);
      c.castShadow = !far || R() < 0.3;
    }
    if (mangoes) for (let i = 0; i < 16; i++) {
      const a = R() * Math.PI * 2, d = crown * (0.4 + R() * 0.5);
      at(new THREE.SphereGeometry(0.1, 8, 6), std('#f2a03a'), [Math.cos(a) * d, h - crown * 0.35 - R() * 0.5, Math.sin(a) * d], null, g).scale.set(0.8, 1.1, 0.8);
    }
    add(g);
    if (!far) box([x - 0.3, 0, z - 0.3], [x + 0.3, h, z + 0.3], M.invisible, { shadow: false });
    return g;
  }
  function parrot(parent, x, y, z, color, i) {
    const p = new THREE.Group(); p.position.set(x - 0.1, y, z); p.rotation.y = -Math.PI / 2;
    const body = std(color, { roughness: 0.7 });
    at(new THREE.SphereGeometry(0.1, 10, 8), body, [0, 0.12, 0], null, p).scale.set(0.9, 1.3, 0.9);
    at(new THREE.SphereGeometry(0.07, 10, 8), body, [0, 0.27, 0.03], null, p);
    at(new THREE.ConeGeometry(0.03, 0.06, 6), std('#f2e6c8'), [0, 0.25, 0.1], [Math.PI / 2 + 0.4, 0, 0], p);
    at(new THREE.BoxGeometry(0.05, 0.22, 0.02), std(i % 2 ? '#f2c22e' : '#2f9be2'), [0, 0.0, -0.08], [-0.4, 0, 0], p);
    for (const sx of [-0.035, 0.035]) at(new THREE.SphereGeometry(0.012, 6, 4), M.dark, [sx, 0.29, 0.08], null, p);
    parent.add(p);
  }
  function monkey(id) {
    const g = new THREE.Group();
    const s = id === 'baby' ? 0.6 : id === 'pip' ? 1.15 : 1;
    const body = new THREE.Group(); body.scale.setScalar(s); g.add(body);
    const make = (dx = 0) => {
      const b = new THREE.Group(); b.position.x = dx; body.add(b);
      at(new THREE.SphereGeometry(0.2, 14, 10), M.fur, [0, 0.24, 0], null, b).scale.set(1, 1.15, 0.9);
      at(new THREE.SphereGeometry(0.11, 12, 8), M.furLight, [0, 0.22, 0.12], null, b).scale.set(1, 1.2, 0.6);
      const head = new THREE.Group(); head.position.y = 0.53; b.add(head);
      at(new THREE.SphereGeometry(0.16, 14, 10), M.fur, [0, 0, 0], null, head);
      at(new THREE.SphereGeometry(0.115, 14, 10), M.furLight, [0, -0.02, 0.09], null, head).scale.set(1.1, 0.95, 0.7);
      for (const sx of [-1, 1]) {
        at(new THREE.SphereGeometry(0.06, 10, 8), M.furLight, [sx * 0.16, 0.03, 0], null, head).scale.z = 0.5;
        const eye = at(new THREE.SphereGeometry(0.024, 8, 6), M.dark, [sx * 0.05, 0.02, 0.18], null, head);
        if (id === 'sleepy') eye.scale.y = 0.25;
        if (id === 'grumpy') at(new THREE.BoxGeometry(0.06, 0.012, 0.01), M.dark, [sx * 0.05, 0.065, 0.185], [0, 0, sx * -0.4], head);
      }
      at(new THREE.TorusGeometry(0.03, 0.008, 4, 10, Math.PI), M.dark, [0, -0.06, 0.19], [0, 0, id === 'grumpy' ? 0 : Math.PI], head);
      // arms, legs, a curly tail
      for (const sx of [-1, 1]) {
        at(new THREE.CapsuleGeometry(0.045, 0.2, 4, 8), M.fur, [sx * 0.17, 0.25, 0.1], [0.9, 0, sx * 0.3], b);
        at(new THREE.CapsuleGeometry(0.05, 0.12, 4, 8), M.fur, [sx * 0.1, 0.06, 0.1], [1.3, 0, 0], b);
      }
      const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector3(Math.sin(t * 4) * 0.12, 0.1 + t * 0.4, -0.18 - t * 0.12)); }
      const tailMat = id === 'ringtail' ? new THREE.MeshStandardMaterial({ map: canvasTexture(64, 16, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#f4efe4' : '#4a2e18'; c.fillRect((i * w) / 8, 0, w / 8, h); } }), roughness: 1 }) : M.fur;
      at(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.03, 6), tailMat, [0, 0, 0], null, b);
      if (id === 'pip') at(new THREE.TorusGeometry(0.15, 0.06, 8, 18), M.white, [0, 0.42, 0], [Math.PI / 2, 0, 0], b);
      return b;
    };
    if (id === 'twins') { make(-0.2); make(0.2); body.scale.setScalar(0.8); } else make();
    g.userData.body = body;
    // an invisible hit box that's easy to aim at
    const hit = new THREE.Mesh(new THREE.BoxGeometry(id === 'twins' ? 0.9 : 0.6, 0.9 * s, 0.6), M.invisible);
    hit.position.y = 0.4 * s; g.add(hit);
    return g;
  }
  // A little pile of a monkey's favorite kind of thing
  function stash(g, kind) {
    const r = rand(kind.length * 7);
    for (let i = 0; i < 6; i++) {
      const x = (r() - 0.5) * 0.4, z = (r() - 0.5) * 0.3;
      let o;
      if (kind === 'jingly') o = at(new THREE.SphereGeometry(0.04, 8, 6), std('#c8963a', { metalness: 0.8, roughness: 0.3 }), [x, 0.04, z], null, g);
      else if (kind === 'feathery') { o = at(new THREE.PlaneGeometry(0.05, 0.22), std(['#2f9be2', '#3fb84a', '#f4efe4'][i % 3], { side: THREE.DoubleSide }), [x, 0.05, z], [-Math.PI / 2 + 0.3, r() * 3, 0], g); }
      else if (kind === 'shiny') o = at(new THREE.CylinderGeometry(0.04, 0.04, 0.01, 12), std('#e8e0c8', { metalness: 0.6, roughness: 0.4 }), [x, 0.01, z], [r(), 0, r()], g);
      else if (kind === 'soft') o = at(new THREE.SphereGeometry(0.06, 8, 6), std(['#d64a8a', '#f4efe4', '#3d7fb8'][i % 3], { roughness: 1 }), [x, 0.03, z], null, g);
      else if (kind === 'round') o = at(new THREE.SphereGeometry(0.035 + r() * 0.03, 10, 8), std(['#3fd0c4', '#a8865c', '#e2382f'][i % 3], { roughness: 0.4 }), [x, 0.04, z], null, g);
      else if (kind === 'sweet') o = at(new THREE.SphereGeometry(0.03, 6, 5), std(['#8a5a2a', '#f2c22e', '#c8552f'][i % 3]), [x, 0.03, z], null, g);
      if (o) o.scale.y = kind === 'soft' ? 0.5 : 1;
    }
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.25, 0.45), M.invisible); hit.position.y = 0.1; g.add(hit);
  }
  function item(id) {
    const g = new THREE.Group();
    if (id === 'jam') {
      at(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 14), std('#e8873a', { roughness: 0.3, transparent: false }), [0, 0.06, 0], null, g);
      at(new THREE.CylinderGeometry(0.065, 0.065, 0.03, 14), std('#e9e2c8'), [0, 0.135, 0], null, g);
    } else if (id === 'whistle') {
      at(new THREE.SphereGeometry(0.06, 10, 8), M.clay, [0, 0.06, 0], null, g).scale.set(1.3, 0.9, 0.9);
      at(new THREE.ConeGeometry(0.025, 0.06, 8), M.clay, [0.09, 0.07, 0], [0, 0, -Math.PI / 2], g);
      at(new THREE.SphereGeometry(0.035, 8, 6), M.clay, [-0.05, 0.11, 0], null, g);
    } else if (id === 'clayhand') {
      at(new THREE.BoxGeometry(0.09, 0.03, 0.1), M.clay, [0, 0.015, 0], null, g);
      for (let k = 0; k < 4; k++) at(new THREE.BoxGeometry(0.018, 0.025, 0.06), M.clay, [-0.03 + k * 0.02, 0.013, -0.075], null, g);
    } else if (id === 'scarf') {
      at(new THREE.BoxGeometry(0.34, 0.04, 0.14), std('#d64a8a', { roughness: 1 }), [0, 0.02, 0], null, g);
      at(new THREE.BoxGeometry(0.06, 0.05, 0.15), std('#f4efe4', { roughness: 1 }), [0.1, 0.022, 0], null, g);
    } else if (id === 'bead') {
      at(new THREE.SphereGeometry(0.045, 12, 10), new THREE.MeshStandardMaterial({ color: TURQ, emissive: TURQ, emissiveIntensity: 0.4, roughness: 0.35 }), [0, 0.045, 0], null, g);
    } else if (id === 'mango') {
      at(new THREE.SphereGeometry(0.08, 12, 10), std('#f2a03a', { roughness: 0.5 }), [0, 0.08, 0], null, g).scale.set(0.85, 1.2, 0.85);
      at(new THREE.SphereGeometry(0.05, 8, 6), std('#e06a2a'), [0.03, 0.11, 0.02], null, g);
    } else if (id === 'feather') {
      at(new THREE.PlaneGeometry(0.06, 0.36), std('#3fb84a', { side: THREE.DoubleSide }), [0, 0.02, 0], [-Math.PI / 2, 0, 0.3], g);
    } else if (id === 'bracelet') {
      at(new THREE.TorusGeometry(0.07, 0.02, 6, 14), std('#f4efe4', { roughness: 0.4 }), [0, 0.02, 0], [Math.PI / 2, 0, 0], g);
    } else if (id === 'ball') {
      at(new THREE.SphereGeometry(0.12, 14, 10), M.stone, [0, 0.12, 0], null, g);
    } else if (id.startsWith('hand-')) {
      // a stone hand, palm out, its four fingers up, turquoise in the palm
      const hm = std('#e2c595', { map: T.stone });
      at(new THREE.BoxGeometry(0.2, 0.2, 0.08), hm, [0, 0.14, 0], null, g);
      for (let k = 0; k < 4; k++) at(new THREE.BoxGeometry(0.04, 0.15 + (k === 1 || k === 2 ? 0.03 : 0), 0.06), hm, [-0.075 + k * 0.05, 0.31, 0], null, g);
      at(new THREE.BoxGeometry(0.05, 0.1, 0.06), hm, [-0.12, 0.15, 0.02], [0, 0, 0.5], g);
      at(new THREE.CylinderGeometry(0.03, 0.03, 0.01, 10), M.turq, [0, 0.14, 0.045], [Math.PI / 2, 0, 0], g);
      at(new THREE.BoxGeometry(0.16, 0.05, 0.1), hm, [0, 0.025, 0], null, g);
    }
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), M.invisible); hit.position.y = 0.15; g.add(hit);
    return g;
  }
}

// Where things lie in the world, for the client to draw them
export const ITEM_SPOTS = {
  basket: { jam: [-0.12, 0.2, -0.05], whistle: [0.1, 0.22, 0.08], clayhand: [0.12, 0.24, -0.1], scarf: [-0.05, 0.3, 0.1] },
};
export { PLACES, H_HALL as HALL_HEIGHT };
