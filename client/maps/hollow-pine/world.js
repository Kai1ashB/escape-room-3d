// Hollow Pine's waystation: three log buildings round a snowy yard, a beacon tower behind.
// Pure geometry: client.js brings it to life from the room state. Coordinates: x east, y up,
// z south; yaw 0 looks north (-z).
//
//   Trading Post   x  -5..5,  z  4..10   (door north, at z 4)
//   Smithy         x -11..-5, z -4..4    (door east, at x -5)
//   Telegraph Off. x   5..11, z -4..4    (door west, at x 5)
//   The yard       x  -5..5,  z -4..4    (open to the snow; hayloft up in the north-west corner)
//   Beacon Tower   x -2.5..2.5, z -9..-4 (door south with three padlocks; stair up the east wall)
//
// Everything is old: logs weathered gray-brown with checks, sooty stone, rusty iron, frost.
// Light comes from a few oil lamps and the cold moon.
import * as THREE from 'three';
import { boxBetween, interactive, canvasTexture } from '../kit.js';
import { mergeStatic } from '../../merge-static.js';
import { STORY } from './data.js';
import {
  drawing, PAL, drawLogs, drawPlanks, drawBoards, drawStone, drawSoot, drawFrost, drawStormWindow, drawValley, drawNote, drawAgnesNote,
  drawTag, drawSign, drawCodeCard, drawTape, drawTimetable, drawChalkboard, drawShoeBoard, drawStudBook, drawLedger, drawTrailMap,
  drawClockFace, drawPlate, drawAlmanac,
} from './textures.js';

export const H = 3.2; // wall height
export const DOOR_H = 2.3;
export const LOFT = { x0: -5, x1: -2.6, z0: -4, z1: -1.8, y: 2.8 };
export const HOIST = { x0: -2.5, x1: -1.5, z0: -3.7, z1: -2.7, low: 0.12, high: LOFT.y };
export const STAIR = { x0: 1.25, x1: 2.4, z0: -4.4, steps: 10, run: 0.35, rise: 0.3 };
export const GALLERY_Y = 3.0;
export const LAMP = [0, GALLERY_Y, -8.45];
export const VISTA = { x: 0, y: 5.15, z: -8.86, w: 2.6, h: 1.5 };
export const PANS = { 'pan-left': [7.45, 1.18, -3.5], 'pan-right': [8.55, 1.18, -3.5] };
export const HIDDEN = new THREE.MeshBasicMaterial({ visible: false });

// ---------- Materials ----------
const tex = {};
function tiled(name, w, h, draw) {
  if (!tex[name]) {
    tex[name] = canvasTexture(w, h, draw);
    tex[name].wrapS = tex[name].wrapT = THREE.RepeatWrapping;
  }
  return tex[name];
}
const mats = new Map();
export function mat(name, opts = {}) {
  const key = name + JSON.stringify(opts);
  if (mats.has(key)) return mats.get(key);
  const T = {
    logs: () => tiled('logs', 512, 512, (g, w, h) => drawLogs(g, w, h, { logs: 4, seed: 3 })),
    logsDark: () => tiled('logsDark', 512, 512, (g, w, h) => drawLogs(g, w, h, { logs: 4, seed: 8, tone: '#54473c' })),
    planks: () => tiled('planks', 512, 512, (g, w, h) => drawPlanks(g, w, h, { planks: 6, seed: 2 })),
    boards: () => tiled('boards', 256, 512, (g, w, h) => drawBoards(g, w, h, { boards: 3, seed: 5 })),
    stone: () => tiled('stone', 512, 512, (g, w, h) => drawStone(g, w, h, { seed: 4, soot: 0.2 })),
    snow: () => tiled('snow', 256, 256, (g, w, h) => {
      g.fillStyle = '#cdd6e2'; g.fillRect(0, 0, w, h);
      let s = 11; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
      for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '150,165,185'},${0.1 + r() * 0.25})`; g.beginPath(); g.ellipse(r() * w, r() * h, 2 + r() * 10, 1 + r() * 4, r() * 3, 0, Math.PI * 2); g.fill(); }
      for (let i = 0; i < 18; i++) { g.strokeStyle = 'rgba(120,110,95,0.18)'; g.lineWidth = 3; g.beginPath(); const x = r() * w, y = r() * h; g.moveTo(x, y); g.lineTo(x + 12, y + r() * 6); g.stroke(); }
    }),
  };
  const map = T[name]?.();
  const m = new THREE.MeshStandardMaterial({ map, color: '#ffffff', roughness: 0.95, metalness: 0, ...opts });
  mats.set(key, m);
  return m;
}
const plain = (color, opts = {}) => {
  const key = color + JSON.stringify(opts);
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...opts }));
  return mats.get(key);
};
export const COL = {
  iron: '#3d3a38', rust: '#6b3b22', brass: '#a6823a', silver: '#c9ccd2', wood: '#5b4636', woodDark: '#3a2c22', woodPale: '#7d6a55',
  wool: '#7a3b2e', woolGreen: '#3c5a44', hay: '#b39a5a', coal: '#1d1b1a', glass: '#a9c4d6', snow: '#dfe6ef', gold: '#d4a63a',
};

// World-aligned UVs for a box: textures keep one scale (meters per tile) whatever its size, and
// logs line up from wall to wall
function worldUV(geo, center, tile) {
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const face = Math.floor(i / 4); // +x, -x, +y, -y, +z, -z
    const x = pos.getX(i) + center[0], y = pos.getY(i) + center[1], z = pos.getZ(i) + center[2];
    const [u, v] = face < 2 ? [z, y] : face < 4 ? [x, z] : [x, y];
    uv.setXY(i, u / tile[0], v / tile[1]);
  }
  uv.needsUpdate = true;
}
export function texBox(min, max, material, { tile = [3, 1.2], collider = true, shadow = true } = {}) {
  const b = boxBetween(min, max, material, { collider, shadow });
  worldUV(b.geometry, b.position.toArray(), tile);
  return b;
}

export function buildWorld() {
  const root = new THREE.Group();
  const interactables = [];
  const m = { doors: {}, locks: {}, lanterns: [], windows: [], pans: {}, ropes: [] }; // named things client.js changes
  const anchors = {}; // where items sit: place -> [{ pos, rot }, ...]

  const add = (o, parent = root) => { parent.add(o); return o; };
  const shade = (o) => { o.castShadow = o.receiveShadow = true; return o; };
  const box = (min, max, material, { collider = true, parent = root, shadow = true, tile } = {}) => {
    const mtl = typeof material === 'string' ? plain(material) : material;
    return add(tile ? texBox(min, max, mtl, { tile, collider, shadow }) : boxBetween(min, max, mtl, { collider, shadow }), parent);
  };
  const deco = (min, max, material, opts = {}) => box(min, max, material, { ...opts, collider: false });
  const blocker = (min, max) => add(boxBetween(min, max, HIDDEN, { collider: true, shadow: false }));
  const stop = (min, max) => { const o = blocker(min, max); o.raycast = () => {}; return o; }; // solid, but never in the crosshair's way
  const FACE = { s: [0, 0, 0], n: [0, Math.PI, 0], e: [0, Math.PI / 2, 0], w: [0, -Math.PI / 2, 0], up: [-Math.PI / 2, 0, 0] };
  const place = (o, pos, face = 's', parent = root) => { o.position.set(...pos); o.rotation.set(...(Array.isArray(face) ? face : FACE[face])); return add(o, parent); };
  const mesh = (geo, material, pos, rot = [0, 0, 0], parent = root) => shade(place(new THREE.Mesh(geo, typeof material === 'string' ? plain(material) : material), pos, rot, parent));
  // A picture drawn on a canvas (px per meter)
  const sheet = (w, h, pos, face, draw, { ppm = 360, parent = root, transparent = false, lit = true, emissive = 0 } = {}) => {
    const t = drawing(Math.round(w * ppm), Math.round(h * ppm), draw);
    const mtl = lit ? new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, transparent, alphaTest: transparent ? 0.05 : 0, emissive: emissive ? '#ffffff' : '#000000', emissiveMap: emissive ? t : null, emissiveIntensity: emissive })
      : new THREE.MeshBasicMaterial({ map: t, transparent, toneMapped: false });
    const p = place(new THREE.Mesh(new THREE.PlaneGeometry(w, h), mtl), pos, face, parent);
    p.receiveShadow = true;
    p.userData.tex = t;
    return p;
  };
  const touch = (obj, id, extra) => { interactive(obj, id, extra); interactables.push(obj); return obj; };
  const anchor = (name, pos, rot = [0, 0, 0]) => { (anchors[name] ??= []).push({ pos, rot }); };
  const LOGS = mat('logs'), LOGS_DARK = mat('logsDark'), PLANKS = mat('planks'), BOARDS = mat('boards'), STONE = mat('stone'), SNOW = mat('snow');

  // An oil lamp: a little iron cage with a flame and a warm light (client.js flickers them)
  const lantern = (pos, { range = 8, power = 18, hang = 0.4, parent = root } = {}) => {
    const g = place(new THREE.Group(), pos, 's', parent);
    if (hang) mesh(new THREE.CylinderGeometry(0.006, 0.006, hang, 4), COL.iron, [0, hang / 2 + 0.16, 0], undefined, g);
    mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.03, 8), COL.iron, [0, -0.12, 0], undefined, g);
    mesh(new THREE.ConeGeometry(0.09, 0.08, 8), COL.iron, [0, 0.13, 0], undefined, g);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.2, 8, 1, true), new THREE.MeshStandardMaterial({ color: '#f5d9a0', emissive: '#ffb347', emissiveIntensity: 0.6, transparent: true, opacity: 0.55, roughness: 0.3 }));
    g.add(glass);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc46b').multiplyScalar(3), toneMapped: false }));
    flame.scale.y = 1.6;
    g.add(flame);
    for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) mesh(new THREE.BoxGeometry(0.008, 0.22, 0.008), COL.iron, [Math.cos(a) * 0.07, 0, Math.sin(a) * 0.07], undefined, g);
    const light = new THREE.PointLight('#ffc994', power, range, 1.6);
    g.add(light);
    m.lanterns.push({ light, flame, glass, base: power });
    return g;
  };

  // ---------- Walls ----------
  const T = 0.2;
  // A log wall along x (at z) or along z (at x), with door gaps [a, b] (a lintel over each)
  const wall = (axis, at, from, to, { h = H, gaps = [], material = LOGS, y0 = 0 } = {}) => {
    const cuts = [...gaps].sort((a, b) => a[0] - b[0]);
    let start = from;
    const seg = (a, b, y1, y2) => {
      if (b - a < 0.01 || y2 - y1 < 0.01) return;
      if (axis === 'x') box([a, y1, at - T / 2], [b, y2, at + T / 2], material, { tile: [3, 1.2] });
      else box([at - T / 2, y1, a], [at + T / 2, y2, b], material, { tile: [3, 1.2] });
    };
    for (const [a, b, top = DOOR_H] of cuts) { seg(start, a, y0, h); seg(a, b, top, h); start = b; }
    seg(start, to, y0, h);
  };
  // A pitched roof over a rectangle, its ridge along x or z; gables filled with logs
  const roof = (x0, x1, z0, z1, ridge, { rise = 1.5, over = 0.35, material = PLANKS } = {}) => {
    const alongX = ridge === 'x';
    const half = (alongX ? z1 - z0 : x1 - x0) / 2, len = (alongX ? x1 - x0 : z1 - z0) + over * 2;
    const run = half + over, drop = (run * rise) / half, slope = Math.atan2(rise, half), slab = Math.hypot(run, drop);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    for (const side of [-1, 1]) {
      const y = H + rise - drop / 2 + 0.06;
      const pos = alongX ? [cx, y, cz + side * run / 2] : [cx + side * run / 2, y, cz];
      const rot = alongX ? [side * slope, 0, 0] : [0, 0, -side * slope];
      const geo = alongX ? new THREE.BoxGeometry(len, 0.12, slab) : new THREE.BoxGeometry(slab, 0.12, len);
      mesh(geo, material, pos, rot);
      // snow on the outside
      const sg = alongX ? new THREE.BoxGeometry(len, 0.08, slab * 0.98) : new THREE.BoxGeometry(slab * 0.98, 0.08, len);
      mesh(sg, SNOW, pos, rot).translateY(0.1);
    }
    // gables: triangles of logs
    const tri = new THREE.Shape();
    tri.moveTo(-half, 0); tri.lineTo(half, 0); tri.lineTo(0, rise); tri.closePath();
    const tg = new THREE.ExtrudeGeometry(tri, { depth: T, bevelEnabled: false });
    tg.translate(0, 0, -T / 2);
    const uv = tg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3, uv.getY(i) / 1.2);
    for (const end of [0, 1]) {
      if (alongX) mesh(tg, LOGS_DARK, [end ? x1 : x0, H, cz], [0, Math.PI / 2, 0]);
      else mesh(tg, LOGS_DARK, [cx, H, end ? z1 : z0], [0, 0, 0]);
    }
  };
  // A floor of planks (visual) over the one big collider
  const floor = (x0, x1, z0, z1, material = PLANKS, tile = [2.4, 2.4]) => deco([x0, -0.05, z0], [x1, 0.002, z1], material, { tile, shadow: false }).receiveShadow = true;
  // A window: frosted storm outside, cross bars, a sill, and from outside a warm glow
  const windowPane = (pos, face, { w = 0.9, h = 0.8, outside = true } = {}) => {
    const p = sheet(w, h, pos, face, (g, cw, ch) => drawStormWindow(g, cw, ch, { seed: Math.round(pos[0] * 7 + pos[2] * 3) }), { ppm: 220, lit: false });
    const n = new THREE.Vector3(0, 0, 1).applyEuler(new THREE.Euler(...FACE[face]));
    deco([pos[0] - (Math.abs(n.x) > 0.5 ? 0.1 : w / 2 + 0.05), pos[1] - h / 2 - 0.06, pos[2] - (Math.abs(n.z) > 0.5 ? 0.1 : w / 2 + 0.05)],
      [pos[0] + (Math.abs(n.x) > 0.5 ? 0.1 : w / 2 + 0.05), pos[1] - h / 2, pos[2] + (Math.abs(n.z) > 0.5 ? 0.1 : w / 2 + 0.05)], COL.woodDark);
    if (outside) {
      const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb35c').multiplyScalar(0.7), toneMapped: false }));
      place(o, [pos[0] - n.x * (T + 0.035), pos[1], pos[2] - n.z * (T + 0.035)], [FACE[face][0], FACE[face][1] + Math.PI, 0]);
      // the same frame and cross bars on the outside
      const out = place(new THREE.Group(), [pos[0] - n.x * (T + 0.04), pos[1], pos[2] - n.z * (T + 0.04)], [FACE[face][0], FACE[face][1] + Math.PI, 0]);
      for (const [bw, bh, bx, by, bd] of [[w + 0.12, 0.06, 0, h / 2 + 0.02, 0.05], [w + 0.18, 0.07, 0, -h / 2 - 0.02, 0.09], [0.06, h, -w / 2 - 0.02, 0, 0.046], [0.06, h, w / 2 + 0.02, 0, 0.046], [0.035, h, 0, 0, 0.03], [w, 0.035, 0, 0, 0.026]]) mesh(new THREE.BoxGeometry(bw, bh, bd), COL.woodDark, [bx, by, 0], undefined, out);
      m.windows.push(o);
    }
    return p;
  };
  // A small decal: soot above a stove, frost in a corner
  const decal = (w, h, pos, face, draw) => sheet(w, h, pos, face, draw, { ppm: 128, transparent: true });

  // ---------- Ground: one collider under everything, snow outside, planks inside ----------
  blocker([-12, -1, -10], [12, 0, 11]);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), mat('snow'));
  ground.material = ground.material.clone(); ground.material.map = ground.material.map.clone(); ground.material.map.repeat.set(30, 30); ground.material.map.needsUpdate = true;
  place(ground, [0, -0.02, 0], 'up').receiveShadow = true;
  floor(-5, 5, 4, 10);
  floor(-11, -5, -4, 4, STONE, [2, 2]); // a smithy floor of trodden stone and ash
  floor(5, 11, -4, 4);
  floor(-2.5, 2.5, -9, -4);
  // the yard's snow is trodden into paths
  const yardSnow = deco([-5, -0.05, -4], [5, 0.01, 4], SNOW, { tile: [3, 3], shadow: false });
  yardSnow.receiveShadow = true;
  // drifts against the walls
  for (const [x, z, s] of [[-4.3, 3.5, 0.8], [4.3, -1.8, 0.7], [-1.6, 3.6, 0.6], [4.3, 3.55, 0.7], [1.6, -3.7, 0.5]]) {
    const d = mesh(new THREE.SphereGeometry(s, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), SNOW, [x, -0.02, z]);
    d.scale.set(0.7, 0.35, 0.5);
  }

  // ---------- The Trading Post (south) ----------
  wall('x', 4, -5, 5, { gaps: [[-0.6, 0.6]] });
  wall('x', 10, -5, 5);
  wall('z', -5, 4, 10);
  wall('z', 5, 4, 10);
  roof(-5, 5, 4, 10, 'x', { rise: 1.6 });
  // ceiling beams
  for (const x of [-3, 0, 3]) deco([x - 0.1, H - 0.25, 4.1], [x + 0.1, H - 0.05, 9.9], COL.woodDark);
  windowPane([-2.8, 1.6, 4.12], 's');
  windowPane([2.8, 1.6, 4.12], 's');
  windowPane([-4.88, 1.6, 8.6], 'e', { outside: false });
  // the door, chained on the inside
  m.doors.post = door([0, 0, 4], 'x', 'post', -1);
  // the counter (east), its drawer, the sugar tin, shelves of tins behind
  box([2.6, 0, 5.4], [3.5, 0.98, 8.6], BOARDS, { tile: [1.2, 2.4] });
  deco([2.5, 0.98, 5.3], [3.6, 1.04, 8.7], COL.woodPale);
  const drawer = touch(deco([2.48, 0.6, 7.0], [2.6, 0.86, 7.6], COL.wood), 'drawer');
  mesh(new THREE.SphereGeometry(0.025, 6, 4), COL.brass, [2.46, 0.73, 7.3]);
  anchor('drawer', [3.0, 1.06, 7.3], [0, 0.4, 0]);
  void drawer;
  const tin = new THREE.Group(); place(tin, [3.15, 1.04, 5.9]);
  mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.22, 14, 1, true), plain('#7b2d22', { side: THREE.DoubleSide, metalness: 0.4, roughness: 0.6 }), [0, 0.11, 0], undefined, tin);
  mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.01, 14), '#e8e0cf', [0, 0.17, 0], undefined, tin); // sugar
  sheet(0.2, 0.09, [3.15 - 0.112, 1.15, 5.9], 'w', (g, w, h) => drawPlate(g, w, h, 'SUGAR', { bg: '#d9c48f' }), { ppm: 600 });
  touch(mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.26, 10), HIDDEN, [3.15, 1.17, 5.9]), 'tin');
  anchor('tin', [3.15, 1.22, 5.9], [0, 0, 0]);
  for (const [y, z0, z1] of [[1.5, 5.2, 8.8], [2.05, 5.2, 8.8]]) {
    deco([4.6, y - 0.04, z0], [4.9, y, z1], COL.woodDark);
    for (let z = z0 + 0.2; z < z1 - 0.1; z += 0.32) {
      const c = ['#6d3a2a', '#47603f', '#8a6a3a', '#3e4d5e', '#7b5b35'][Math.floor(z * 7 + y * 3) % 5];
      mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 10), plain(c, { metalness: 0.3, roughness: 0.6 }), [4.75, y + 0.1, z]);
    }
  }
  // the stove (west), cold, its pipe up through the roof, soot on the wall
  const stove = new THREE.Group(); place(stove, [-4.1, 0, 7.4]);
  mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.85, 14), plain('#26231f', { metalness: 0.5, roughness: 0.55 }), [0, 0.6, 0], undefined, stove);
  mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 14), '#1a1816', [0, 1.05, 0], undefined, stove);
  for (const a of [0.6, 2.2, 3.8, 5.4]) mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 5), '#1a1816', [Math.cos(a) * 0.3, 0.1, Math.sin(a) * 0.3], undefined, stove);
  mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.6, 8), plain('#2b2724', { metalness: 0.5 }), [0, 2.85, 0], undefined, stove);
  blocker([-4.55, 0, 6.95], [-3.65, 1.1, 7.85]);
  blocker([-4.2, 1.1, 7.3], [-4.0, 4.6, 7.5]); // the stovepipe
  decal(1.4, 2.2, [-4.88, 2.0, 7.4], 'e', drawSoot);
  // a bench, blankets, a barrel, a coat on a peg
  box([-4.7, 0, 5.0], [-4.2, 0.45, 6.6], BOARDS, { tile: [1.2, 2.4] });
  deco([-4.72, 0.45, 5.2], [-4.18, 0.5, 6.2], plain(COL.wool));
  deco([-4.7, 0.5, 5.6], [-4.2, 0.53, 5.75], plain('#c9b27a'));
  mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.85, 12), BOARDS, [-3.9, 0.42, 9.3]);
  blocker([-4.22, 0, 8.98], [-3.58, 0.85, 9.62]);
  blocker([4.6, 1.3, 5.2], [4.9, 2.35, 8.8]); // the shelves of tins
  // the framed station code (west wall), the timetable (by the door), the trail map (south)
  frame(1.0, 1.5, [-4.88, 1.75, 5.6], 'e', drawCodeCard, 'code-card', { ppm: 520 });
  frame(0.8, 0.62, [-1.7, 1.65, 4.12], 's', drawTimetable, 'timetable', { ppm: 520 });
  frame(2.6, 1.4, [0, 1.75, 9.88], 'n', drawTrailMap, 'trail-map', { ppm: 420 });
  // the station clock (east wall, high) and Agnes's note pinned by the map
  m.clock = sheet(0.6, 0.6, [4.88, 2.68, 8.3], 'w', (g, w, h, text) => drawClockFace(g, w, h, text), { ppm: 400, transparent: true });
  mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.06, 20), COL.woodDark, [4.92, 2.68, 8.3], [0, 0, Math.PI / 2]);
  touch(m.clock, 'clock');
  touch(sheet(0.42, 0.56, [-2.2, 1.6, 9.88], 'n', drawAgnesNote, { ppm: 700 }), 'agnes-note');
  almanac([3.0, 1.04, 8.2], -0.4);
  lantern([0.8, 2.6, 7.2], { power: 24, range: 10 });

  // ---------- The Smithy (west) ----------
  wall('x', -4, -11, -5);
  wall('x', 4, -11, -5);
  wall('z', -11, -4, 4);
  wall('z', -5, -4, 4, { gaps: [[-0.6, 0.6]] });
  roof(-11, -5, -4, 4, 'z', { rise: 1.4 });
  for (const z of [-2, 0.5, 2.6]) deco([-10.9, H - 0.25, z - 0.1], [-5.1, H - 0.05, z + 0.1], COL.woodDark);
  windowPane([-5.12, 1.6, 2.4], 'w');
  windowPane([-10.88, 1.6, -0.6], 'e', { outside: false });
  m.doors.smithy = door([-5, 0, 0], 'z', 'smithy', -1);
  // the forge: a stone hearth with a hood and chimney
  box([-10.9, 0, -3.9], [-9.2, 0.85, -2.3], STONE, { tile: [1.5, 1.5] });
  deco([-10.9, 0.85, -3.9], [-9.2, 0.92, -2.3], plain('#2a2522'));
  const hood = mesh(new THREE.CylinderGeometry(0.25, 0.95, 1.0, 4, 1, true), plain('#2a2725', { metalness: 0.4, side: THREE.DoubleSide }), [-10.05, 2.1, -3.1], [0, Math.PI / 4, 0]);
  void hood;
  deco([-10.3, 2.6, -3.35], [-9.8, 4.8, -2.85], STONE, { tile: [1.5, 1.5] });
  blocker([-10.95, 1.6, -3.95], [-9.15, 2.6, -2.25]); // the hood (over the forge)
  blocker([-10.3, 2.6, -3.35], [-9.8, H, -2.85]);
  decal(1.8, 1.6, [-10.88, 2.4, -2.0], 'e', drawSoot);
  m.coals = new THREE.Group(); place(m.coals, [-10.05, 0.92, -3.1]);
  for (let i = 0; i < 14; i++) mesh(new THREE.DodecahedronGeometry(0.06 + (i % 3) * 0.02, 0), plain('#1b1716', { emissive: '#ff5a1a', emissiveIntensity: 0 }), [Math.sin(i * 2.4) * 0.3, 0.03, Math.cos(i * 1.7) * 0.25], [i, i * 2, 0], m.coals);
  m.coals.visible = false;
  m.fire = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.55, 8, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff7a2a').multiplyScalar(2.5), toneMapped: false, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
  place(m.fire, [-10.05, 1.18, -3.1]); m.fire.visible = false;
  m.forgeLight = new THREE.PointLight('#ff6a2a', 0, 9, 1.6); place(m.forgeLight, [-9.9, 1.4, -2.8]);
  touch(blockerish([-10.9, 0.85, -3.9], [-9.2, 1.2, -2.3]), 'forge');
  sheet(0.42, 0.3, [-9.18, 0.62, -3.1], 'e', (g, w, h) => drawNote(g, w, h, { lines: [STORY.forgeNote], seed: 21, size: 34, nails: false }), { ppm: 700 });
  touch(blockerish([-9.2, 0.35, -3.35], [-9.12, 0.9, -2.85]), 'forge-note');
  // the bellows: two boards and a leather middle, on a frame, with a long handle
  m.bellows = new THREE.Group(); place(m.bellows, [-8.75, 0.75, -3.35]);
  const bTop = mesh(new THREE.BoxGeometry(0.9, 0.05, 0.55), COL.wood, [0, 0.18, 0], undefined, m.bellows);
  mesh(new THREE.BoxGeometry(0.9, 0.05, 0.55), COL.wood, [0, -0.08, 0], undefined, m.bellows);
  m.bellowsLeather = mesh(new THREE.BoxGeometry(0.86, 0.24, 0.5), plain('#4a3022'), [0, 0.05, 0], undefined, m.bellows);
  mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.6, 6), COL.iron, [-0.7, 0.0, 0], [0, 0, Math.PI / 2], m.bellows);
  m.bellowsTop = bTop;
  box([-9.2, 0, -3.6], [-8.3, 0.62, -3.1], COL.woodDark);
  touch(blockerish([-9.2, 0.62, -3.65], [-8.3, 1.05, -3.05]), 'bellows');
  // the anvil on its stump; the tongs on a rack; the quench bucket
  box([-8.9, 0, -1.85], [-8.3, 0.5, -1.35], LOGS_DARK, { tile: [1, 1] });
  const anvil = new THREE.Group(); place(anvil, [-8.6, 0.5, -1.6]);
  mesh(new THREE.BoxGeometry(0.28, 0.2, 0.2), plain(COL.iron, { metalness: 0.7, roughness: 0.45 }), [0, 0.1, 0], undefined, anvil);
  mesh(new THREE.BoxGeometry(0.6, 0.14, 0.24), plain(COL.iron, { metalness: 0.7, roughness: 0.4 }), [0, 0.27, 0], undefined, anvil);
  mesh(new THREE.ConeGeometry(0.1, 0.3, 4), plain(COL.iron, { metalness: 0.7, roughness: 0.4 }), [0.42, 0.29, 0], [0, 0, -Math.PI / 2], anvil);
  touch(blockerish([-9.0, 0.5, -1.8], [-8.0, 0.9, -1.4]), 'anvil');
  anchor('anvil', [-8.65, 0.87, -1.6], [0, 0.3, 0]);
  m.ironBar = mesh(new THREE.BoxGeometry(0.34, 0.03, 0.04), plain('#3a3633', { emissive: '#ff4a10', emissiveIntensity: 0 }), [-8.55, 0.86, -1.6]);
  m.hammer = new THREE.Group(); place(m.hammer, [-8.3, 0.87, -1.75]);
  mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.4, 6), COL.wood, [0, 0, -0.15], [Math.PI / 2, 0, 0], m.hammer);
  mesh(new THREE.BoxGeometry(0.06, 0.06, 0.13), COL.iron, [0, 0.0, 0.07], undefined, m.hammer);
  box([-9.85, 0, -1.25], [-9.55, 1.0, -1.05], COL.woodDark);
  m.tongs = new THREE.Group(); place(m.tongs, [-9.7, 1.0, -1.15]);
  // (the tongs swing over the anvil while gripped: they mustn't catch the crosshair meant for it)
  for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.02, 0.6, 0.02), plain(COL.iron, { metalness: 0.6 }), [s * 0.03, -0.1, 0], [0, 0, s * 0.06], m.tongs).raycast = () => {};
  touch(blockerish([-9.95, 0.6, -1.35], [-9.45, 1.3, -0.95]), 'tongs');
  const bucket = new THREE.Group(); place(bucket, [-9.6, 0, -0.3]);
  mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.42, 12, 1, true), plain(COL.woodPale, { side: THREE.DoubleSide }), [0, 0.21, 0], undefined, bucket);
  for (const y of [0.08, 0.34]) mesh(new THREE.TorusGeometry(0.225, 0.012, 4, 16), COL.iron, [0, y, 0], [Math.PI / 2, 0, 0], bucket);
  mesh(new THREE.CircleGeometry(0.21, 16), plain('#1e2a30', { roughness: 0.4, transparent: true, opacity: 0.75 }), [0, 0.34, 0], [-Math.PI / 2, 0, 0], bucket);
  touch(blockerish([-9.86, 0, -0.56], [-9.34, 0.45, -0.04]), 'bucket');
  blocker([-9.84, 0, -0.54], [-9.36, 0.42, -0.06]);
  anchor('bucket', [-9.6, 0.33, -0.3], [0, 0.6, 0]);
  // the shoeing board (south wall), the chalkboard (west wall), the shelf (north wall)
  frame(2.7, 1.25, [-8, 1.75, 3.88], 'n', drawShoeBoard, 'shoe-board', { ppm: 360, border: COL.woodDark });
  frame(1.6, 1.15, [-10.88, 1.6, 1.4], 'e', drawChalkboard, 'chalkboard', { ppm: 460, border: '#5a4433' });
  deco([-7.4, 1.36, -3.9], [-5.6, 1.42, -3.6], COL.woodDark);
  blocker([-7.4, 1.15, -3.9], [-5.6, 1.7, -3.6]);
  for (const x of [-7.3, -5.7]) deco([x - 0.03, 1.15, -3.9], [x + 0.03, 1.36, -3.75], COL.woodDark);
  anchor('shelf', [-6.5, 1.42, -3.75], [0, 0.3, 0]);
  mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 8), plain('#5a4a3a'), [-7.1, 1.57, -3.75]);
  mesh(new THREE.BoxGeometry(0.3, 0.12, 0.2), plain('#4a3a2a'), [-5.95, 1.48, -3.75]);
  // horseshoes nailed over the door, a barrel of rods, a grindstone
  for (let i = 0; i < 3; i++) mesh(new THREE.TorusGeometry(0.08, 0.018, 4, 10, Math.PI * 1.3), plain(COL.iron, { metalness: 0.6 }), [-5.12, 2.55, -0.3 + i * 0.3], [0, Math.PI / 2, Math.PI * 1.35]);
  mesh(new THREE.CylinderGeometry(0.28, 0.25, 0.8, 12), BOARDS, [-10.4, 0.4, 3.3]);
  for (let i = 0; i < 6; i++) mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.1, 4), COL.iron, [-10.4 + Math.sin(i) * 0.12, 0.95, 3.3 + Math.cos(i) * 0.12], [Math.sin(i) * 0.1, 0, Math.cos(i) * 0.1]);
  blocker([-10.7, 0, 3.0], [-10.1, 0.85, 3.6]);
  mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.12, 18), plain('#8a8378'), [-6.2, 0.75, -3.2], [Math.PI / 2, 0, 0]);
  box([-6.5, 0, -3.35], [-5.9, 0.6, -3.05], COL.woodDark);
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 8), plain(COL.iron, { metalness: 0.5 }), [-6.2, 0.75, -3.2], [Math.PI / 2, 0, 0]); // its axle
  stop([-6.6, 0.6, -3.3], [-5.8, 1.15, -3.1]);
  almanac([-5.6, 0.62, 3.35], 0.5, () => box([-5.95, 0, 3.0], [-5.25, 0.6, 3.7], BOARDS, { tile: [1.2, 2.4] }));
  lantern([-7.6, 2.6, 0.6], { power: 18, range: 9 });

  // ---------- The Telegraph Office (east) ----------
  wall('x', -4, 5, 11);
  wall('x', 4, 5, 11);
  wall('z', 11, -4, 4);
  wall('z', 5, -4, 4, { gaps: [[-0.6, 0.6]] });
  roof(5, 11, -4, 4, 'z', { rise: 1.4 });
  for (const z of [-2, 0.5, 2.6]) deco([5.1, H - 0.25, z - 0.1], [10.9, H - 0.05, z + 0.1], COL.woodDark);
  windowPane([5.12, 1.6, 2.4], 'e');
  windowPane([10.88, 1.6, 2.6], 'w', { outside: false });
  m.doors.office = door([5, 0, 0], 'z', 'office', 1);
  // the telegraph desk (east wall) with key, sounder and the tape register
  box([10.2, 0, -1.6], [10.9, 0.8, 0.6], BOARDS, { tile: [1.2, 2.4] });
  deco([10.15, 0.8, -1.65], [10.95, 0.85, 0.65], COL.woodPale);
  const tg = new THREE.Group(); place(tg, [10.5, 0.85, -0.6]);
  mesh(new THREE.BoxGeometry(0.3, 0.03, 0.18), COL.woodDark, [0, 0.015, 0.25], undefined, tg); // key base
  mesh(new THREE.BoxGeometry(0.03, 0.02, 0.16), plain(COL.brass, { metalness: 0.7, roughness: 0.35 }), [0, 0.05, 0.25], undefined, tg);
  mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 10), '#1a1816', [0, 0.065, 0.32], undefined, tg);
  mesh(new THREE.BoxGeometry(0.2, 0.03, 0.2), COL.woodDark, [0, 0.015, -0.05], undefined, tg); // sounder
  for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 10), plain(COL.brass, { metalness: 0.7, roughness: 0.35 }), [s * 0.05, 0.09, -0.05], undefined, tg);
  m.sounder = mesh(new THREE.BoxGeometry(0.16, 0.015, 0.03), plain(COL.brass, { metalness: 0.7, roughness: 0.35 }), [0, 0.16, -0.05], undefined, tg);
  mesh(new THREE.BoxGeometry(0.26, 0.14, 0.14), plain('#2d2a27', { metalness: 0.4 }), [0, 0.07, -0.35], undefined, tg); // register
  mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 14), plain('#efe6cf'), [0, 0.18, -0.35], [Math.PI / 2, 0, 0], tg);
  m.tape = sheet(0.07, 0.6, [10.42, 0.86, -0.75], 'up', (g, w, h, text) => drawTapeStrip(g, w, h, text), { ppm: 900 });
  m.tape.rotation.z = Math.PI / 2 - 0.25;
  touch(blockerish([10.15, 0.8, -1.25], [10.95, 1.12, 0.0]), 'telegraph');
  // a wire running out through the wall, and the pole outside
  deco([10.88, 2.4, -0.62], [10.95, 2.42, -0.58], COL.iron);
  // the north counter: the assay scale, the strongbox (its counterweight), the ledger
  box([6, 0, -3.9], [10.2, 0.95, -3.1], BOARDS, { tile: [1.2, 2.4] });
  deco([5.95, 0.95, -3.95], [10.25, 1.0, -3.05], COL.woodPale);
  buildScale();
  frame(0.36, 0.26, [6.6, 1.012, -3.45], 'up', drawLedger, 'ledger', { ppm: 900, border: '#4a2a20', flat: true });
  // the nugget in its glass case on a stand, by the east wall
  box([10.1, 0, 2.3], [10.7, 0.9, 2.9], COL.woodDark);
  const caseGlass = mesh(new THREE.BoxGeometry(0.5, 0.3, 0.5), new THREE.MeshStandardMaterial({ color: COL.glass, transparent: true, opacity: 0.22, roughness: 0.1 }), [10.4, 1.05, 2.6]);
  caseGlass.castShadow = false;
  stop([10.15, 0.9, 2.35], [10.65, 1.2, 2.85]);
  touch(blockerish([10.1, 0.9, 2.3], [10.7, 1.2, 2.9]), 'case');
  anchor('case', [10.4, 0.92, 2.6], [0, 0.5, 0]);
  // the doorstop's place: just inside the door
  anchor('doorstop', [5.45, 0.0, 0.95], [0, 0.3, 0]);
  // the stud book on its lectern
  box([8.2, 0, 3.3], [8.8, 0.95, 3.8], COL.woodDark);
  frame(0.6, 0.42, [8.5, 1.09, 3.45], [Math.PI / 2 - 0.5, Math.PI, 0], drawStudBook, 'studbook', { ppm: 1200, border: '#4a2a20', flat: true });
  // a chair, a coat stand, maps of claims
  box([9.6, 0, -0.3], [10.0, 0.48, 0.1], COL.wood);
  deco([9.95, 0.48, -0.3], [10.0, 1.0, 0.1], COL.wood);
  sheet(1.2, 0.8, [7.0, 1.9, 3.88], 'n', (g, w, h) => drawNote(g, w, h, { title: 'CLAIMS · WIDOW\'S CREEK', lines: ['Cooper · Ridge · Abbot · Thorne (J.)', 'Assays Tuesdays and by appointment.'], seed: 23 }), { ppm: 360 });
  almanac([10.5, 0.85, 0.35], -Math.PI / 2 + 0.3);
  lantern([8.0, 2.6, 0.2], { power: 22, range: 10 });

  // ---------- The yard ----------
  // the north fence (palisade) either side of the tower, higher behind the loft
  for (const [x0, x1, h] of [[-5, -2.5, 4.6], [2.5, 5, H]]) {
    for (let x = x0 + 0.1; x < x1; x += 0.22) mesh(new THREE.CylinderGeometry(0.11, 0.12, h + (Math.sin(x * 9) * 0.15), 7), LOGS_DARK, [x, (h + Math.sin(x * 9) * 0.15) / 2, -4.05]);
    blocker([x0, 0, -4.2], [x1, h, -3.9]);
  }
  // the hayloft (north-west), its posts, its broken lean-to roof
  box([LOFT.x0, LOFT.y - 0.12, LOFT.z0], [LOFT.x1, LOFT.y, LOFT.z1], PLANKS, { tile: [2.4, 2.4] });
  for (const [x, z] of [[-2.7, -1.9], [-4.9, -1.9]]) box([x - 0.1, 0, z - 0.1], [x + 0.1, LOFT.y - 0.12, z + 0.1], LOGS_DARK, { tile: [1, 1.2] });
  // rails round the loft's open edges (a gap where the hoist comes up)
  box([LOFT.x0, LOFT.y, LOFT.z1 - 0.08], [LOFT.x1, LOFT.y + 0.95, LOFT.z1], COL.woodDark);
  box([LOFT.x1 - 0.08, LOFT.y, -2.65], [LOFT.x1, LOFT.y + 0.95, LOFT.z1], COL.woodDark);
  box([LOFT.x1 - 0.08, LOFT.y, LOFT.z0], [LOFT.x1, LOFT.y + 0.95, -3.75], COL.woodDark);
  for (const [z0, z1, y0, y1] of [[-4.1, -3.2, 4.75, 4.45], [-2.9, -2.4, 4.33, 4.15], [-2.2, -1.4, 4.08, 3.8]]) {
    const len = z1 - z0, ang = Math.atan2(y0 - y1, len);
    mesh(new THREE.BoxGeometry(2.6, 0.08, Math.hypot(len, y0 - y1)), PLANKS, [-3.75, (y0 + y1) / 2, (z0 + z1) / 2], [ang, 0, 0]);
    const sn = mesh(new THREE.BoxGeometry(2.55, 0.05, Math.hypot(len, y0 - y1)), SNOW, [-3.75, (y0 + y1) / 2 + 0.06, (z0 + z1) / 2], [ang, 0, 0]);
    void sn;
  }
  // hay up in the loft, and Agnes's trunk
  for (const [x, z, s] of [[-4.5, -3.5, 0.5], [-4.0, -2.4, 0.4], [-3.4, -3.6, 0.35]]) {
    const hy = mesh(new THREE.SphereGeometry(s, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), plain(COL.hay), [x, LOFT.y, z]);
    hy.scale.y = 0.6;
  }
  m.trunk = buildTrunk([-3.55, LOFT.y, -2.55]);
  // the hoist: a beam and pulley out from the tower wall, a platform on two ropes
  deco([-2.6, 4.3, -3.3], [-0.6, 4.45, -3.0], COL.woodDark);
  for (const x of [-2.0, -0.9]) deco([x - 0.05, 4.45, -3.9], [x + 0.05, 4.58, -3.0], COL.woodDark);
  mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 14), COL.iron, [-2.0, 4.15, -3.2], [Math.PI / 2, 0, 0]);
  mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 14), COL.iron, [-0.9, 4.15, -3.2], [Math.PI / 2, 0, 0]);
  m.hoist = new THREE.Group(); place(m.hoist, [(HOIST.x0 + HOIST.x1) / 2, HOIST.low, (HOIST.z0 + HOIST.z1) / 2]);
  const plat = new THREE.Mesh(new THREE.BoxGeometry(HOIST.x1 - HOIST.x0, 0.1, HOIST.z1 - HOIST.z0), BOARDS);
  plat.position.y = -0.05; shade(plat); plat.userData.collider = true; m.hoist.add(plat);
  // four ropes from its corners up to the pulley, drawn again as it rises
  m.hoistRopes = [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]].map(([dx, dz]) => ({ dx, dz, rope: mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 5), plain('#9b8a68'), [0, 0, 0]) }));
  m.setHoistRopes = (y) => {
    const top = new THREE.Vector3(m.hoist.position.x, 4.15, m.hoist.position.z);
    for (const { dx, dz, rope } of m.hoistRopes) {
      const foot = new THREE.Vector3(top.x + dx, y, top.z + dz), run = top.clone().sub(foot);
      rope.position.copy(foot).addScaledVector(run, 0.5);
      rope.scale.y = run.length();
      rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), run.normalize());
    }
  };
  m.setHoistRopes(HOIST.low);
  touch(blockerish([HOIST.x0, 0, HOIST.z0], [HOIST.x1, 0.6, HOIST.z1]), 'hoist');
  m.hoistHit = interactables[interactables.length - 1];
  // the two hauling ropes, hanging from the second pulley
  for (const [id, z] of [['rope-a', -3.5], ['rope-b', -2.9]]) {
    const rope = mesh(new THREE.CylinderGeometry(0.025, 0.025, 3.6, 6), plain('#a08f6c'), [-0.9, 2.3, z]);
    const knot = mesh(new THREE.SphereGeometry(0.05, 8, 6), plain('#8f7e5c'), [-0.9, 0.9, z]);
    m.ropes.push({ id, rope, knot, z });
    touch(blockerish([-1.05, 0.5, z - 0.15], [-0.75, 2.2, z + 0.15]), id);
  }
  // the coal bin, the oil drum, the hay crib, the trough, a cart wheel against the wall
  const bin = new THREE.Group(); place(bin, [3.6, 0, -0.5]);
  box([3.1, 0, -1.0], [4.1, 0.7, 0.0], BOARDS, { tile: [1.2, 2.4] });
  for (let i = 0; i < 16; i++) mesh(new THREE.DodecahedronGeometry(0.08 + (i % 3) * 0.03, 0), COL.coal, [3.6 + Math.sin(i * 2.1) * 0.35, 0.72, -0.5 + Math.cos(i * 1.3) * 0.35], [i, i, 0]);
  void bin;
  touch(blockerish([3.1, 0.7, -1.0], [4.1, 0.95, 0.0]), 'coal-bin');
  anchor('coal-bin', [3.6, 0.78, -0.5], [0, 0.4, 0]);
  const drum = new THREE.Group(); place(drum, [4.2, 0, 2.6]);
  mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.9, 14), plain('#4b3a2c', { metalness: 0.3 }), [0, 0.45 + 0.35, 0], [0, 0, Math.PI / 2], drum);
  for (const x of [-0.3, 0.3]) mesh(new THREE.TorusGeometry(0.43, 0.025, 4, 16), COL.iron, [x, 0.8, 0], [0, Math.PI / 2, 0], drum);
  box([3.65, 0, 2.2], [4.75, 0.35, 3.0], COL.woodDark);
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.18, 6), plain(COL.brass, { metalness: 0.7 }), [3.66, 0.62, 2.6], [0, 0, Math.PI / 2]);
  blocker([3.75, 0.35, 2.15], [4.65, 1.25, 3.05]);
  touch(blockerish([3.5, 0.35, 2.15], [4.65, 1.25, 3.05]), 'drum');
  sheet(0.4, 0.22, [3.73, 1.0, 2.6], 'w', (g, w, h) => drawPlate(g, w, h, 'LAMP OIL', { bg: '#8a7a5a' }), { ppm: 500 });
  const crib = new THREE.Group(); place(crib, [-4.2, 0, 2.5]);
  box([-4.7, 0, 1.9], [-3.7, 0.15, 3.1], COL.woodDark);
  for (const [x0, x1, z0, z1] of [[-4.7, -3.7, 1.9, 1.98], [-4.7, -3.7, 3.02, 3.1], [-4.7, -4.62, 1.9, 3.1], [-3.78, -3.7, 1.9, 3.1]]) box([x0, 0.15, z0], [x1, 0.9, z1], COL.woodDark);
  const hayIn = mesh(new THREE.SphereGeometry(0.62, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), plain(COL.hay), [-4.2, 0.4, 2.5]);
  hayIn.scale.set(0.8, 0.7, 0.95);
  void crib;
  stop([-4.7, 0.15, 1.9], [-3.7, 0.9, 3.1]);
  touch(blockerish([-4.7, 0.15, 1.9], [-3.7, 1.0, 3.1]), 'hay');
  anchor('hay', [-3.95, 0.78, 2.35], [0.4, 0.3, 0.2]);
  box([2.4, 0, -3.8], [4.4, 0.55, -3.3], LOGS_DARK, { tile: [1.5, 1.2] });
  deco([2.5, 0.42, -3.72], [4.3, 0.46, -3.38], plain('#a9bfcc', { roughness: 0.45 })); // ice in the trough
  const wheel = mesh(new THREE.TorusGeometry(0.55, 0.05, 6, 20), COL.woodDark, [4.82, 0.6, -1.9], [0, Math.PI / 2, 0]);
  for (let i = 0; i < 6; i++) mesh(new THREE.BoxGeometry(0.04, 1.05, 0.03), COL.woodDark, [4.82, 0.6, -1.9], [i * Math.PI / 6, 0, 0]);
  void wheel;
  // the tower door's three padlocks, its sign, and a lamp over the door
  m.towerDoor = door([0, 0, -4], 'x', 'tower', 1, { sign: false, lock: false });
  ['iron', 'brass', 'silver'].forEach((metal, i) => {
    m.locks[metal] = padlock([-0.32 + i * 0.32, 1.25, -3.84], metal);
    touch(m.locks[metal].userData.hit, `lock-${metal}`);
  });
  m.hasp = deco([-0.62, 1.3, -3.9], [0.62, 1.34, -3.86], plain(COL.iron, { metalness: 0.6, roughness: 0.5 })); // the hasp bar (gone with the padlocks)
  frame(1.5, 0.34, [0, 2.6, -3.88], 's', (g, w, h) => drawSign(g, w, h, 'BEACON', { size: h * 0.5 }), 'tower-sign', { ppm: 300, border: COL.woodDark });
  touch(sheet(0.9, 0.36, [1.3, 1.55, -3.88], 's', (g, w, h) => drawNote(g, w, h, { lines: [STORY.towerSign], seed: 24, size: 26 }), { ppm: 500 }), 'tower-note');
  lantern([-1.2, 2.45, -3.7], { power: 16, range: 10, hang: 0.2 });

  // ---------- The Beacon Tower (north) ----------
  const TH = 6.4;
  wall('x', -9, -2.5, 2.5, { h: TH, gaps: [[-1.3, 1.3, TH]] }); // north wall: the big window is cut separately
  box([-1.3, 0, -9.1], [1.3, VISTA.y - VISTA.h / 2, -8.9], LOGS, { tile: [3, 1.2] });
  box([-1.3, VISTA.y + VISTA.h / 2, -9.1], [1.3, TH, -8.9], LOGS, { tile: [3, 1.2] });
  wall('z', -2.5, -9, -4, { h: TH });
  wall('z', 2.5, -9, -4, { h: TH });
  wall('x', -4, -2.5, 2.5, { h: TH, gaps: [[-0.6, 0.6]] });
  // a stone plinth round its foot
  for (const [a, b] of [[[-2.7, 0, -9.2], [2.7, 0.6, -8.98]], [[-2.7, 0, -9.2], [-2.48, 0.6, -3.88]], [[2.48, 0, -9.2], [2.7, 0.6, -3.88]]]) deco(a, b, STONE, { tile: [1.5, 1.5] });
  // a pyramid roof
  const pyr = mesh(new THREE.ConeGeometry(4.0, 2.2, 4, 1), PLANKS, [0, TH + 1.1, -6.5], [0, Math.PI / 4, 0]);
  void pyr;
  mesh(new THREE.ConeGeometry(4.05, 2.22, 4, 1, true), SNOW, [0, TH + 1.16, -6.5], [0, Math.PI / 4, 0]).scale.set(1, 1, 1);
  // the stair up the east wall
  for (let i = 0; i < STAIR.steps; i++) {
    const z1 = STAIR.z0 - STAIR.run * i, z0 = z1 - STAIR.run, y = STAIR.rise * (i + 1);
    box([STAIR.x0, 0, z0], [STAIR.x1, y, z1], PLANKS, { tile: [2.4, 2.4] });
  }
  // the gallery and its rail (open at the stair head)
  box([-2.4, GALLERY_Y - 0.15, -8.9], [2.4, GALLERY_Y, STAIR.z0 - STAIR.run * STAIR.steps], PLANKS, { tile: [2.4, 2.4] });
  const gz = STAIR.z0 - STAIR.run * STAIR.steps;
  box([-2.4, GALLERY_Y, gz - 0.06], [STAIR.x0 - 0.05, GALLERY_Y + 1.0, gz], COL.woodDark);
  box([STAIR.x0 - 0.11, GALLERY_Y - 1.4, gz], [STAIR.x0 - 0.05, GALLERY_Y + 1.0, STAIR.z0 - 1.0], COL.woodDark); // the stair's inner rail
  for (let x = -2.3; x < STAIR.x0 - 0.1; x += 0.4) deco([x - 0.025, GALLERY_Y, gz - 0.05], [x + 0.025, GALLERY_Y + 1.0, gz], COL.woodDark);
  // posts holding the gallery up
  for (const x of [-2.3, 0, STAIR.x0 - 0.1]) box([x - 0.08, 0, gz - 0.16], [x + 0.08, GALLERY_Y - 0.15, gz], LOGS_DARK, { tile: [1, 1.2] });
  blocker([-1.3, VISTA.y - VISTA.h / 2, -9.1], [1.3, VISTA.y + VISTA.h / 2, -8.95]); // the big window's glass
  // the view north over the pass (the coach's lamps are dots client.js moves)
  m.vista = sheet(VISTA.w, VISTA.h, [VISTA.x, VISTA.y, VISTA.z - 0.2], 's', (g, w, h, opts) => drawValley(g, w, h, opts), { ppm: 300, lit: false });
  deco([-1.35, VISTA.y - VISTA.h / 2 - 0.08, -8.98], [1.35, VISTA.y - VISTA.h / 2 + 0.006, -8.7], COL.woodDark); // sill
  for (const x of [-0.43, 0.43]) deco([x - 0.03, VISTA.y - VISTA.h / 2 - 0.02, -8.97], [x + 0.03, VISTA.y + VISTA.h / 2, -8.94], COL.woodDark);
  m.coachLamps = new THREE.Group();
  for (const dx of [-0.018, 0.018]) mesh(new THREE.SphereGeometry(0.014, 6, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffcf7a').multiplyScalar(4), toneMapped: false }), [dx, 0, 0], undefined, m.coachLamps);
  place(m.coachLamps, [0, VISTA.y, VISTA.z - 0.18]);
  touch(blockerish([-1.3, VISTA.y - VISTA.h / 2, -9.0], [1.3, VISTA.y + VISTA.h / 2, -8.85]), 'vista');
  decal(1.6, 1.4, [-2.38, 4.6, -8.2], 'e', drawFrost);
  // the beacon lamp: an iron stand, a big glass lantern, a reflector and the shutter
  buildLamp();
  almanac([-1.9, GALLERY_Y + 0.75, -8.5], 0.6, () => box([-2.35, GALLERY_Y, -8.85], [-1.45, GALLERY_Y + 0.75, -8.2], BOARDS, { tile: [1.2, 2.4] }));
  lantern([-1.9, 2.4, -4.6], { power: 14, range: 8, hang: 0 });

  // ---------- Outside: pines, the dark slopes ----------
  const pine = (x, z, s) => {
    const g = place(new THREE.Group(), [x, 0, z]);
    mesh(new THREE.CylinderGeometry(0.15 * s, 0.22 * s, 1.2 * s, 6), '#2e2520', [0, 0.6 * s, 0], undefined, g);
    for (let i = 0; i < 4; i++) {
      const r = (1.6 - i * 0.32) * s, y = (1.2 + i * 1.1) * s;
      mesh(new THREE.ConeGeometry(r, 1.6 * s, 8), plain('#1f3326', { flatShading: true }), [0, y + 0.7 * s, 0], [0, i, 0], g);
      mesh(new THREE.ConeGeometry(r * 0.8, 0.6 * s, 8), plain('#d8e2ec', { flatShading: true }), [0, y + 1.25 * s, 0], [0, i, 0], g);
    }
  };
  let ps = 5; const pr = () => ((ps = (ps * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 34; i++) {
    const a = pr() * Math.PI * 2, r = 15 + pr() * 18;
    pine(Math.cos(a) * r, Math.sin(a) * r * 0.9, 1.4 + pr() * 1.4);
  }
  // a far ridge, black against the sky
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(60, 60, 26, 48, 1, true), new THREE.MeshBasicMaterial({ map: drawing(2048, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    let s = 31; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    g.fillStyle = '#0b111b'; g.beginPath(); g.moveTo(0, h);
    for (let x = 0; x <= w; x += w / 48) g.lineTo(x, h * (0.25 + r() * 0.45));
    g.lineTo(w, h); g.fill();
    g.fillStyle = 'rgba(200,215,235,0.12)';
    for (let i = 0; i < 300; i++) g.fillRect(r() * w, h * (0.45 + r() * 0.5), 3 + r() * 10, 1 + r() * 2);
  }), transparent: true, side: THREE.BackSide, fog: false }));
  place(ridge, [0, 10, 0]);

  // ---------- Snow falling (client.js moves it) ----------
  const N = 1400;
  const pts = new Float32Array(N * 3);
  // only where there's open sky: the yard, and everywhere outside the station
  const indoors = (x, z) => x > -11.3 && x < 11.3 && z > -9.3 && z < 10.3 && !(x > -4.9 && x < 4.9 && z > -3.9 && z < 3.9);
  for (let i = 0; i < N; i++) {
    let x, z;
    do { const yard = i % 3 === 0; x = yard ? (pr() - 0.5) * 9.6 : (pr() - 0.5) * 34; z = yard ? (pr() - 0.5) * 7.6 : (pr() - 0.5) * 32 - 1; } while (indoors(x, z));
    pts[i * 3] = x; pts[i * 3 + 1] = pr() * 14; pts[i * 3 + 2] = z;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  // each flake's number: its fall speed and sway come from it (the falling is done on the GPU)
  geo.setAttribute('flake', new THREE.BufferAttribute(Float32Array.from({ length: N }, (_, i) => i), 1));
  const flake = canvasTexture(32, 32, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,0.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
  m.snow = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#eef3fa', map: flake, size: 0.07, transparent: true, opacity: 0.9, depthWrite: false }));
  m.snow.frustumCulled = false;
  // Falling and drifting, worked out per flake from the time (the same motion the CPU used to
  // step every frame): down at 0.9 to 1.38 m/s, wrapping from the ground back to 14 m, and a
  // gentle sideways sway
  m.snowTime = { value: 0 };
  m.snow.material.onBeforeCompile = (shader) => {
    shader.uniforms.snowTime = m.snowTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float snowTime;\nattribute float flake;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        transformed.y = mod(transformed.y - snowTime * (0.9 + mod(flake, 7.0) * 0.08), 14.0);
        transformed.x += (cos(flake) - cos(snowTime * 0.7 + flake)) * (0.25 / 0.7);`);
  };
  root.add(m.snow);

  // ---------- Unseen ceilings ----------
  // Each building is open up into its roof, and the roofs aren't solid: a ceiling you can't see
  // at the top of the walls keeps the third-person camera (and anyone jumping off a desk) inside
  for (const [x0, x1, z0, z1, y] of [[-5, 5, 4, 10, H], [-11, -5, -4, 4, H], [5, 11, -4, 4, H], [-2.5, 2.5, -9, -4, TH]]) blocker([x0 - 0.1, y, z0 - 0.1], [x1 + 0.1, y + 0.4, z1 + 0.1]);

  // ---------- Merge the still pieces (far fewer draw calls: no lag spikes) ----------
  mergeStatic(root, [m, interactables]);
  return { root, interactables, m, anchors };

  // ---------- Pieces ----------
  // An invisible box you can aim at (part of an interactable, so the crosshair finds it)
  function blockerish(min, max) {
    const b = boxBetween(min, max, HIDDEN, { collider: false, shadow: false });
    return add(b);
  }
  // A paper or board in a wooden frame, and something to aim at in front of it
  function frame(w, h, pos, face, draw, id, { ppm = 360, border = '#3a2c22', flat = false } = {}) {
    const rot = Array.isArray(face) ? face : FACE[face];
    const g = place(new THREE.Group(), pos, rot);
    if (!flat) {
      const b = 0.05;
      for (const [x, y, bw, bh] of [[0, h / 2 + b / 2, w + b * 2, b], [0, -h / 2 - b / 2, w + b * 2, b], [-w / 2 - b / 2, 0, b, h], [w / 2 + b / 2, 0, b, h]]) mesh(new THREE.BoxGeometry(bw, bh, 0.04), border, [x, y, 0.0], undefined, g);
    } else {
      mesh(new THREE.BoxGeometry(w + 0.04, h + 0.04, 0.02), border, [0, 0, -0.012], undefined, g);
    }
    const s = sheet(w, h, [0, 0, 0.012], 's', draw, { ppm, parent: g });
    touch(s, id);
    return s;
  }
  // Agnes's almanac: a fat red book, open to the hints (on whatever it's given to sit on)
  function almanac(pos, yaw = 0, under) {
    under?.();
    const g = place(new THREE.Group(), pos, [0, yaw, 0]);
    mesh(new THREE.BoxGeometry(0.22, 0.06, 0.3), '#4a2a20', [0, 0.03, 0], undefined, g);
    mesh(new THREE.BoxGeometry(0.2, 0.05, 0.28), '#e7d9b4', [0.006, 0.03, 0], undefined, g);
    sheet(0.2, 0.28, [0, 0.062, 0], 'up', drawAlmanac, { ppm: 700, parent: g });
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.4), HIDDEN);
    hit.position.y = 0.08;
    g.add(hit);
    touch(hit, 'almanac');
    return g;
  }
  // A plank door on a hinge, with a hidden blocker that keeps it shut until it opens.
  // axis: the wall it's in ('x' → the wall runs along x); swing: which way it opens (±1)
  function door(at, axis, room, swing, { lock = true } = {}) {
    const [x, , z] = at;
    const w = 1.2;
    const pivot = new THREE.Group();
    if (axis === 'x') place(pivot, [x - w / 2, 0, z]); else place(pivot, [x, 0, z - w / 2]);
    const leaf = axis === 'x' ? boxBetween([0, 0, -0.04], [w, DOOR_H - 0.02, 0.04], BOARDS, { collider: false })
      : boxBetween([-0.04, 0, 0], [0.04, DOOR_H - 0.02, w], BOARDS, { collider: false });
    worldUV(leaf.geometry, [0, 0, 0], [1.2, 2.4]);
    pivot.add(leaf);
    // iron straps
    for (const y of [0.4, 1.9]) {
      const st = axis === 'x' ? boxBetween([0.05, y - 0.04, -0.055], [w - 0.05, y + 0.04, 0.055], plain(COL.iron, { metalness: 0.5 }), { collider: false })
        : boxBetween([-0.055, y - 0.04, 0.05], [0.055, y + 0.04, w - 0.05], plain(COL.iron, { metalness: 0.5 }), { collider: false });
      pivot.add(st);
    }
    const block = axis === 'x' ? blocker([x - w / 2, 0, z - 0.1], [x + w / 2, DOOR_H, z + 0.1]) : blocker([x - 0.1, 0, z - w / 2], [x + 0.1, DOOR_H, z + w / 2]);
    // the frame
    // (each piece reaches 6 mm into the opening, so none of its faces lies flat on the wall's: no flicker)
    const e = 0.006, hy = DOOR_H - e;
    if (axis === 'x') { deco([x - w / 2 - 0.08, 0, z - 0.13], [x - w / 2 + e, hy, z + 0.13], COL.woodDark); deco([x + w / 2 - e, 0, z - 0.13], [x + w / 2 + 0.08, hy, z + 0.13], COL.woodDark); deco([x - w / 2 - 0.08, hy, z - 0.13], [x + w / 2 + 0.08, DOOR_H + 0.1, z + 0.13], COL.woodDark); }
    else { deco([x - 0.13, 0, z - w / 2 - 0.08], [x + 0.13, hy, z - w / 2 + e], COL.woodDark); deco([x - 0.13, 0, z + w / 2 - e], [x + 0.13, hy, z + w / 2 + 0.08], COL.woodDark); deco([x - 0.13, hy, z - w / 2 - 0.08], [x + 0.13, DOOR_H + 0.1, z + w / 2 + 0.08], COL.woodDark); }
    let lockMesh = null;
    if (lock) {
      // the lock sits on the inside (the side the building is on)
      const inside = { post: [0, 0, 1], smithy: [-1, 0, 0], office: [1, 0, 0] }[room];
      const lp = [x + inside[0] * 0.08 + (axis === 'x' ? 0.35 : 0), 1.15, z + inside[2] * 0.08 + (axis === 'z' ? 0.35 * -inside[0] : 0)];
      lockMesh = new THREE.Group(); place(lockMesh, lp, [0, Math.atan2(inside[0], inside[2]), 0]);
      if (room === 'post') {
        // a chain and a three-digit padlock
        for (let i = 0; i < 6; i++) mesh(new THREE.TorusGeometry(0.035, 0.008, 4, 8), plain(COL.iron, { metalness: 0.6 }), [-0.25 + i * 0.07, 0.05, 0.02], [0, i % 2 ? Math.PI / 2 : 0, 0], lockMesh);
        mesh(new THREE.BoxGeometry(0.12, 0.14, 0.05), plain(COL.brass, { metalness: 0.6, roughness: 0.4 }), [0.12, -0.04, 0.04], undefined, lockMesh);
        mesh(new THREE.TorusGeometry(0.04, 0.01, 4, 10, Math.PI), plain(COL.iron, { metalness: 0.7 }), [0.12, 0.03, 0.04], undefined, lockMesh);
        sheet(0.22, 0.12, [-0.18, -0.12, 0.03], 's', (g, cw, ch) => drawTag(g, cw, ch, STORY.postTag), { ppm: 1100, parent: lockMesh });
      } else if (room === 'smithy') {
        // a frosted latch with five letter rings
        mesh(new THREE.BoxGeometry(0.3, 0.08, 0.04), plain(COL.iron, { metalness: 0.5 }), [0, 0, 0.02], undefined, lockMesh);
        for (let i = 0; i < 5; i++) mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 10), plain('#8a8580', { metalness: 0.6 }), [-0.1 + i * 0.05, -0.08, 0.05], [0, 0, Math.PI / 2], lockMesh);
        sheet(0.24, 0.13, [0, 0.12, 0.03], 's', (g, cw, ch) => drawTag(g, cw, ch, STORY.smithyTag), { ppm: 1100, parent: lockMesh });
        sheet(0.36, 0.3, [0, 0, 0.045], 's', drawFrost, { ppm: 300, parent: lockMesh, transparent: true });
      } else {
        // a brass dial with four drums
        mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 20), plain(COL.brass, { metalness: 0.7, roughness: 0.35 }), [0, 0, 0.02], [Math.PI / 2, 0, 0], lockMesh);
        sheet(0.2, 0.05, [0, 0, 0.045], 's', (g, cw, ch) => drawPlate(g, cw, ch, '0 0 0 0', { bg: '#d8c48a' }), { ppm: 1000, parent: lockMesh });
        sheet(0.26, 0.14, [0, 0.2, 0.03], 's', (g, cw, ch) => drawTag(g, cw, ch, STORY.officeTag), { ppm: 1100, parent: lockMesh });
      }
    }
    const hit = axis === 'x' ? boxBetween([x - w / 2, 0.2, z - 0.14], [x + w / 2, DOOR_H, z + 0.14], HIDDEN, { collider: false }) : boxBetween([x - 0.14, 0.2, z - w / 2], [x + 0.14, DOOR_H, z + w / 2], HIDDEN, { collider: false });
    add(hit);
    if (room !== 'tower') touch(hit, 'door', { door: room });
    else touch(hit, 'tower-door');
    return { pivot, leaf, block, swing, axis, lock: lockMesh, hit };
  }
  // A padlock on the tower door: body, shackle (which client.js lifts), and a metal plate
  function padlock(pos, metal) {
    const c = { iron: '#4a4744', brass: '#b8913f', silver: '#cfd3da' }[metal];
    const g = place(new THREE.Group(), pos, 's');
    mesh(new THREE.BoxGeometry(0.15, 0.15, 0.06), plain(c, { metalness: 0.75, roughness: 0.35 }), [0, -0.03, 0], undefined, g);
    const shackle = mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 12, Math.PI), plain(c, { metalness: 0.8, roughness: 0.3 }), [0, 0.05, 0], undefined, g);
    mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 8), '#111', [0, -0.05, 0.031], [Math.PI / 2, 0, 0], g);
    sheet(0.13, 0.04, [0, -0.13, 0.0], 's', (gg, w, h) => drawPlate(gg, w, h, metal.toUpperCase(), { bg: c, color: metal === 'iron' ? '#ddd' : '#2e2418' }), { ppm: 1200, parent: g });
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.4, 0.2), HIDDEN);
    hit.position.y = -0.02;
    g.add(hit);
    g.userData.hit = hit;
    g.userData.shackle = shackle;
    return g;
  }
  // The assay scale: a post, a beam that tips, and two pans hanging from it; the strongbox
  // beside it is the counterweight
  function buildScale() {
    const base = [8, 1.0, -3.5];
    mesh(new THREE.BoxGeometry(0.3, 0.04, 0.2), plain(COL.woodDark), [base[0], base[1] + 0.02, base[2]]);
    mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.55, 8), plain(COL.brass, { metalness: 0.7, roughness: 0.35 }), [base[0], base[1] + 0.3, base[2]]);
    m.beam = place(new THREE.Group(), [base[0], base[1] + 0.58, base[2]]);
    mesh(new THREE.BoxGeometry(1.15, 0.025, 0.03), plain(COL.brass, { metalness: 0.7, roughness: 0.35 }), [0, 0, 0], undefined, m.beam);
    mesh(new THREE.ConeGeometry(0.02, 0.12, 6), plain(COL.brass, { metalness: 0.7 }), [0, 0.07, 0], undefined, m.beam);
    for (const [id, p] of Object.entries(PANS)) {
      const pan = place(new THREE.Group(), p);
      mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.04, 18), plain(COL.brass, { metalness: 0.7, roughness: 0.35 }), [0, -0.02, 0], undefined, pan);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.4, 3), '#6d5a35', [Math.cos(a) * 0.09, 0.2, Math.sin(a) * 0.09], [Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45], pan);
      }
      const hit = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.22, 0.44), HIDDEN);
      hit.position.y = 0.06;
      pan.add(hit);
      touch(hit, id);
      m.pans[id] = pan;
      const spots = [[0, 0, 0], [-0.09, 0, -0.07], [0.09, 0, -0.07], [-0.09, 0, 0.08], [0.09, 0, 0.08]];
      for (const [dx, , dz] of spots) anchor(id, [p[0] + dx, p[1] + 0.005, p[2] + dz], [0, dx * 4, 0]);
    }
    // the strongbox: iron, riveted, on the counterweight's chain
    const sb = place(new THREE.Group(), [9.55, 1.0, -3.5]);
    mesh(new THREE.BoxGeometry(0.42, 0.28, 0.32), plain('#2e2c2a', { metalness: 0.6, roughness: 0.5 }), [0, 0.14, 0], undefined, sb);
    m.strongboxLid = place(new THREE.Group(), [0, 0.28, -0.16], 's', sb);
    mesh(new THREE.BoxGeometry(0.43, 0.05, 0.33), plain('#3a3734', { metalness: 0.6, roughness: 0.45 }), [0, 0.025, 0.165], undefined, m.strongboxLid);
    sheet(0.22, 0.06, [0, 0.16, 0.162], 's', (g, w, h) => drawPlate(g, w, h, STORY.scalePlate), { ppm: 1000, parent: sb });
    touch(blockerish([9.32, 1.0, -3.68], [9.78, 1.35, -3.32]), 'strongbox');
    anchor('strongbox', [9.55, 1.29, -3.5], [0, 0.4, 0]);
  }
  // Agnes's trunk, with a five-letter ring lock and a tag
  function buildTrunk(pos) {
    const g = place(new THREE.Group(), pos, [0, 0.15, 0]);
    mesh(new THREE.BoxGeometry(0.9, 0.42, 0.5), BOARDS, [0, 0.21, 0], undefined, g);
    for (const x of [-0.3, 0.3]) mesh(new THREE.BoxGeometry(0.05, 0.44, 0.52), plain(COL.iron, { metalness: 0.5 }), [x, 0.21, 0], undefined, g);
    const lid = place(new THREE.Group(), [0, 0.42, -0.25], 's', g);
    mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.9, 12, 1, false, 0, Math.PI), BOARDS, [0, 0, 0.25], [0, 0, Math.PI / 2], lid);
    mesh(new THREE.BoxGeometry(0.16, 0.06, 0.03), plain('#9aa0a8', { metalness: 0.7 }), [0, 0.32, 0.26], undefined, g);
    sheet(0.24, 0.13, [0.25, 0.22, 0.255], 's', (gg, w, h) => drawTag(gg, w, h, STORY.trunkTag), { ppm: 1100, parent: g });
    blocker([pos[0] - 0.5, pos[1], pos[2] - 0.32], [pos[0] + 0.5, pos[1] + 0.6, pos[2] + 0.32]);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.8, 0.62), HIDDEN);
    hit.position.y = 0.35;
    g.add(hit);
    touch(hit, 'trunk');
    anchor('trunk', [pos[0], pos[1] + 0.44, pos[2] + 0.05], [0, 0.5, 0]);
    g.userData.lid = lid;
    return g;
  }
  // The beacon: a stand, a big glass lamp, a reflector, the shutter's slats
  function buildLamp() {
    const [x, y, z] = LAMP;
    box([x - 0.35, y, z - 0.35], [x + 0.35, y + 0.3, z + 0.35], STONE, { tile: [1.5, 1.5] });
    const g = place(new THREE.Group(), [x, y + 0.3, z]);
    mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.1, 16), plain(COL.iron, { metalness: 0.5 }), [0, 0.05, 0], undefined, g);
    m.lampGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.6, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#d9e4ea', transparent: true, opacity: 0.3, roughness: 0.05, emissive: '#ffb347', emissiveIntensity: 0 }));
    m.lampGlass.position.y = 0.4; g.add(m.lampGlass);
    mesh(new THREE.ConeGeometry(0.34, 0.25, 16), plain(COL.iron, { metalness: 0.5 }), [0, 0.82, 0], undefined, g);
    mesh(new THREE.SphereGeometry(0.42, 16, 10, 0, Math.PI, 0, Math.PI), plain('#c9c2b0', { metalness: 0.8, roughness: 0.25, side: THREE.DoubleSide }), [0, 0.4, 0.05], [0, Math.PI, 0], g);
    mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 10), plain('#3a2c22'), [0, 0.18, 0], undefined, g); // the wick's well
    m.lampOil = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 14), plain('#6b4a1a', { roughness: 0.2, metalness: 0.2 }), [0, 0.13, 0], undefined, g);
    m.lampOil.visible = false;
    m.lampFlame = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc46b').multiplyScalar(5), toneMapped: false }));
    m.lampFlame.scale.y = 1.8; m.lampFlame.position.y = 0.36; m.lampFlame.visible = false; g.add(m.lampFlame);
    m.lampLight = new THREE.PointLight('#ffc06a', 0, 18, 1.3); m.lampLight.position.y = 0.4; g.add(m.lampLight);
    // the shutter: slats in front of the glass, facing the window (north)
    m.shutter = place(new THREE.Group(), [0, 0.4, -0.34], 's', g);
    m.slats = [];
    for (let i = 0; i < 5; i++) {
      const s = mesh(new THREE.BoxGeometry(0.62, 0.11, 0.015), plain(COL.iron, { metalness: 0.5 }), [0, -0.24 + i * 0.12, 0], undefined, m.shutter);
      m.slats.push(s);
    }
    mesh(new THREE.BoxGeometry(0.03, 0.4, 0.03), COL.wood, [0.42, 0.15, 0.25], [0, 0, -0.5], g); // the shutter lever
    blocker([x - 0.45, y + 0.3, z - 0.45], [x + 0.45, y + 1.3, z + 0.45]);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.5, 0.9), HIDDEN);
    hit.position.y = 0.2;
    g.add(hit);
    touch(hit, 'lamp');
  }
}

// The tape curling out of the register (the panel shows it large)
function drawTapeStrip(g, w, h, text = 'EMBER') {
  g.save(); g.translate(w, 0); g.rotate(Math.PI / 2);
  drawTape(g, h, w, text);
  g.restore();
}

// The things you can carry, drawn small
export function makeItem(id) {
  const g = new THREE.Group();
  const part = (geo, color, pos = [0, 0, 0], rot = [0, 0, 0], opts = {}) => {
    const o = new THREE.Mesh(geo, plain(color, opts));
    o.position.set(...pos); o.rotation.set(...rot); o.castShadow = true;
    g.add(o);
    return o;
  };
  const weight = (oz) => {
    const r = 0.025 + Math.cbrt(oz) * 0.014, hgt = r * 1.3;
    part(new THREE.CylinderGeometry(r, r * 1.05, hgt, 14), COL.brass, [0, hgt / 2, 0], undefined, { metalness: 0.75, roughness: 0.35 });
    part(new THREE.CylinderGeometry(r * 0.35, r * 0.45, hgt * 0.35, 10), COL.brass, [0, hgt + hgt * 0.17, 0], undefined, { metalness: 0.75, roughness: 0.35 });
    part(new THREE.SphereGeometry(r * 0.38, 10, 6), COL.brass, [0, hgt * 1.45, 0], undefined, { metalness: 0.75, roughness: 0.35 });
  };
  const key = (color, len = 0.14) => {
    part(new THREE.TorusGeometry(0.025, 0.007, 6, 14), color, [-len / 2, 0.01, 0], [Math.PI / 2, 0, 0], { metalness: 0.75, roughness: 0.35 });
    part(new THREE.BoxGeometry(len, 0.01, 0.012), color, [0.01, 0.01, 0], undefined, { metalness: 0.75, roughness: 0.35 });
    part(new THREE.BoxGeometry(0.02, 0.01, 0.03), color, [len / 2, 0.01, 0.012], undefined, { metalness: 0.75, roughness: 0.35 });
  };
  switch (id) {
    case 'coal': {
      part(new THREE.CylinderGeometry(0.13, 0.11, 0.16, 12, 1, true), '#2b2826', [0, 0.08, 0], undefined, { metalness: 0.5, side: THREE.DoubleSide });
      part(new THREE.CylinderGeometry(0.11, 0.11, 0.01, 12), '#2b2826', [0, 0.005, 0], undefined, { metalness: 0.5 });
      for (let i = 0; i < 7; i++) part(new THREE.DodecahedronGeometry(0.04, 0), COL.coal, [Math.sin(i * 2) * 0.06, 0.16, Math.cos(i * 2) * 0.06], [i, i, 0]);
      part(new THREE.TorusGeometry(0.1, 0.008, 4, 12, Math.PI), COL.iron, [0, 0.17, 0], [0, Math.PI / 2, 0]);
      break;
    }
    case 'w1': weight(1); break;
    case 'w3': weight(3); break;
    case 'w9': weight(9); break;
    case 'w27': weight(27); break;
    case 'nugget': {
      const geo = new THREE.IcosahedronGeometry(0.05, 1);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const k = 1 + Math.sin(i * 12.9898) * 0.25; p.setXYZ(i, p.getX(i) * k * 1.3, p.getY(i) * k * 0.8, p.getZ(i) * k); }
      geo.computeVertexNormals();
      part(geo, COL.gold, [0, 0.04, 0], undefined, { metalness: 0.9, roughness: 0.35 });
      break;
    }
    case 'iron-key': key('#3d3a38', 0.16); break;
    case 'brass-key': key(COL.brass, 0.14); break;
    case 'silver-key': key(COL.silver, 0.11); part(new THREE.BoxGeometry(0.06, 0.002, 0.012), '#5c2a3a', [-0.1, 0.01, 0.02], [0, 0.6, 0]); break;
    case 'oil-can': {
      part(new THREE.CylinderGeometry(0.07, 0.08, 0.1, 12), '#5a4a3a', [0, 0.05, 0], undefined, { metalness: 0.5 });
      part(new THREE.ConeGeometry(0.07, 0.07, 12), '#5a4a3a', [0, 0.135, 0], undefined, { metalness: 0.5 });
      part(new THREE.CylinderGeometry(0.006, 0.01, 0.22, 6), '#6b5a48', [0.07, 0.2, 0], [0, 0, -0.9], { metalness: 0.5 });
      part(new THREE.TorusGeometry(0.04, 0.008, 4, 10, Math.PI), '#3a3028', [-0.06, 0.08, 0], [0, 0, Math.PI / 2]);
      break;
    }
    case 'matches': {
      part(new THREE.BoxGeometry(0.1, 0.025, 0.06), '#7a2e22', [0, 0.0125, 0], undefined, { metalness: 0.3 });
      part(new THREE.BoxGeometry(0.06, 0.002, 0.04), '#d9c48f', [0, 0.026, 0]);
      break;
    }
  }
  const hit = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.24), HIDDEN);
  hit.position.y = 0.06;
  g.add(hit);
  return g;
}
export { PAL };
