// Small Hours' world: Juno's bedroom at the size of a clay figure (one unit is about 12 cm of
// the real room, so the desk is a cliff and the dolls' house is a house), built in polished
// modeling clay. Pure geometry: client.js brings it to life from the room state.
// Coordinates: x east, y up, z south; yaw 0 looks north (-z), at the window.
//
//   the desk        north-west, top at 6 (the lamp, Pip, the tin, the zoetrope, the sugar press)
//   the Freight Elevator  the desk's south-east corner, floor to desk top
//   the marble run  the west wall, from the desk's edge down to Run's End
//   the bookshelf   the west wall, south (Gran's album on the bottom shelf)
//   the railway     across the rug: Run's End, the points, tunnel and bridge, the lighthouse,
//                   the Toy Box siding and Gull Cottage's siding
//   Gull Cottage    against the south wall: kitchen and parlor, bedroom, attic; a waterwheel
//   the bed         north-east, top at 4 (Juno asleep); the window and its sill above the radiator
//   the chest       at the foot of the bed; a groove runs to it from the cottage
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { interactive } from '../kit.js';
import { clayMat, handmade } from '../../clay-material.js';
import { mergeStatic } from '../../merge-static.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  drawing, PAL, drawWallpaper, drawPlanks, drawCork, drawNote, drawBoxLabel, drawRailway, drawHeightChart, drawCrayon, drawSky,
  drawClock, drawAlbumCover, drawButton, drawFrame, drawSnapshot, write,
} from './textures.js';
import { STORY, FRAMES, LIFT_BUTTONS, SPOTS, ROOMS } from './data.js';

export const ROOM = { x0: -17, x1: 17, z0: -14, z1: 14, h: 20 };
export const DESK = { x0: -16.9, x1: -12.1, z0: -13.9, z1: -4.3, top: 6 };
export const LIFT = { x0: -12.0, x1: -10.4, z0: -5.9, z1: -4.3, low: 0, high: 6 };
export const BED = { x0: 9.8, x1: 17, z0: -14, z1: 1.2, top: 4 };
export const BED_WALK = 4.65; // the duvet's top, where you walk on the bed
export const PILLOW = { x0: 10.0, x1: 12.6, z0: -13.6, z1: -10.8 }; // the bouncy end
export const SILL = { x0: -0.6, x1: 9.6, z0: -14, z1: -12.8, top: 6.4 };
export const CHEST = { x0: 10.6, x1: 16.2, z0: 1.4, z1: 4.6, h: 3.6, floor: 0.4 };
export const COTTAGE = { x0: 0, x1: 8, z0: 9.2, z1: 14, ground: 0.3, first: 3.5, attic: 6.7, eaves: 9.0, ridge: 11.0 };
export const CORD = [-14.0, 7.4, -11.3];
export const HIDDEN = new THREE.MeshBasicMaterial({ visible: false });
const RAIL_Y = 0.32;

// ---------- The marble run (on the west wall: positions are [z, y], the marble's x is RUN_X) ----------
export const RUN_X = -16.4;
export const FLIPPER_AT = { f1: [0.5, 5.9], f2: [-2.8, 4.8], f3: [1.9, 3.5], f4: [3.6, 2.0] };
export const BELL_AT = { star: [2.2, 5.85], wave: [-1.2, 5.85], moon: [-0.6, 4.6], gull: [2.6, 3.4] };
export const CUPS = { cup: [[0.0, 1.5], [5.3, 0.8]] };
// Each track, [z, y] points from its flipper to where it leads; x is the layer it sits in
export const TRACKS = {
  start: { x: -16.45, pts: [[-4.5, 6.35], [-2, 6.25], [0.5, 6.05]] },
  'f1-left': { x: -16.45, pts: [[0.5, 5.9], [2.2, 5.5], [3.9, 5.05], [4.2, 4.7], [3.9, 4.4], [1.9, 3.65]] },
  'f1-right': { x: -16.45, pts: [[0.5, 5.9], [-1.2, 5.5], [-2.6, 5.0], [-2.8, 4.85]] },
  'f2-left': { x: -16.2, pts: [[-2.8, 4.8], [-0.6, 4.25], [1.4, 3.75], [1.9, 3.6]] },
  'f2-right': { x: -15.95, pts: [[-2.8, 4.8], [-3.9, 4.35], [-4.1, 4.0], [-3.6, 3.7], [0, 2.95], [2.6, 2.37], [3.6, 2.15]] },
  'f3-left': { x: -16.45, pts: [[1.9, 3.5], [2.6, 3.05], [3.4, 2.4], [3.6, 2.1]] },
  'f3-right': { x: -16.2, pts: [[1.9, 3.5], [0.9, 2.9], [0.1, 2.3], [0.0, 1.7]] },
  'f4-left': { x: -16.45, pts: [[3.6, 2.0], [4.6, 1.5], [5.3, 1.05]] },
  'f4-right': { x: -16.2, pts: [[3.6, 2.0], [1.0, 1.8], [-2.0, 1.6], [-3.1, 1.5], [-3.4, 1.3]] },
};
// (every track leaves its flipper and comes to the next one right at the flipper's middle)
export const FLIPPER_X = -16.3;
export const trackXYZ = (id) => {
  const { x, pts } = TRACKS[id], end = pts.length - 1;
  return pts.map(([z, y], i) => [(i === 0 && id !== 'start') || (i === end && id !== 'f4-right') ? FLIPPER_X : x, y, z]);
};
export const RUN_LEVER_X = -16.0;
export const RUN_LEVER_Z = [0.5, -1.9, 1.9, 3.6]; // under each flipper (the second's moved clear of the wagon)
export const TEST_BUTTON = [-16.35, 1.1, 6.3];

// ---------- The railway: lines as [x, z] points, at rail height ----------
export const LINES = {
  runs: [[-16.4, -3.4], [-12, -3.4], [-8.6, -3.4]],
  tunnel: [[-8.6, -3.4], [-7.2, -4.9], [-5.2, -5.5], [-3.0, -5.1], [-1.4, -3.4]],
  bridge: [[-8.6, -3.4], [-7.2, -1.9], [-5.2, -1.2], [-3.0, -1.7], [-1.4, -3.4]],
  lighthouse: [[-1.4, -3.4], [1.5, -3.4], [4.0, -3.4]],
  toybox: [[4.0, -3.4], [5.0, -4.6], [5.5, -6.0], [5.6, -6.9]],
  cottage: [[4.0, -3.4], [6.2, -1.6], [8.3, 1.6], [9.7, 5.3], [10.6, 8.2], [10.8, 9.6]],
};
export const POINTS_AT = { p1: [-8.6, -3.4], p2: [4.0, -3.4] };
export const POINT_LEVERS = { p1: [-9.6, -5.2], p2: [3.2, -5.4] };
// The lamp posts: a stretch is the line between two of them
// (the third number: how high it stands; one is on top of the tunnel's hill)
export const LAMP_POSTS = [[-15.75, -4.6, 0.38], [-6.8, 0.15], [-5.2, -5.8, 3.1], [-1.4, -4.9], [4.0, -2.0], [7.2, 2.3], [12.85, 7.95], [6.8, -6.9]];
export const ENGINE_AT = [-13.6, -3.4];
export const WAGON_AT = [-15.8, -3.4];

// ---------- Gull Cottage: where each spot is (feet), and its stairs ----------
export const SPOT_AT = {
  'attic-window': [0.9, 6.7, 11.3], 'attic-eaves': [5.9, 6.7, 12.9], 'attic-middle': [4.2, 6.7, 11.2],
  'bedroom-window': [1.7, 3.5, 12.0], 'bedroom-fire': [6.65, 3.5, 11.6], 'bedroom-middle': [4.2, 3.5, 11.1],
  'kitchen-window': [5.8, 0.3, 13.1], 'kitchen-range': [6.75, 0.3, 10.6], 'kitchen-middle': [5.1, 0.3, 11.5],
};
export const PERCH = [7.4, 9.25, 8.0];
export const POND = { x: 13.6, z: 11.0, r: 1.7 }; // the water the wheel dips into
export const WHEEL = { x: 12.6, y: 5.4, z: 11.0, r: 4.2 }; // turns in the x-y plane, east of the cottage
// The marble's way from the waterwheel to the chest: the gull, the chimney, the rooms, the door, the groove
export const HOUSE_PATH = {
  wheel: [[10.8, 1.1, 9.5], [11.5, 1.3, 10.7], [12.6, 1.2, 10.82], [13.5, 1.3, 10.8], [15.57, 2.43, 10.65], [16.8, 5.4, 10.65], [15.57, 8.37, 10.65], [12.6, 9.6, 10.65]],
  gull: [[12.6, 9.6, 10.65], [10.0, 9.53, 9.0], [8.2, 9.48, 8.0], [7.9, 11.6, 9.4], [7.4, 12.9, 11.2], [7.2, 12.9, 12.4], [7.2, 10.2, 12.4]],
  // (through each room and down its open trapdoor, round the furniture)
  attic: [[7.2, 10.2, 12.4], [7.2, 6.9, 12.4], [7.0, 6.9, 10.6], [4.2, 6.9, 10.0]],
  bedroom: [[4.2, 6.9, 10.0], [4.2, 3.7, 10.0], [5.0, 3.7, 10.0], [5.5, 3.7, 10.57], [6.1, 3.7, 10.5], [6.1, 3.7, 10.0]],
  kitchen: [[6.1, 3.7, 10.0], [6.1, 0.5, 10.0], [6.0, 0.5, 11.2], [6.7, 0.5, 12.0], [6.8, 0.5, 12.85], [8.3, 0.5, 13.0]],
  groove: [[8.3, 0.5, 13.0], [8.7, 0.26, 13.0], [10.6, 0.26, 12.7], [11.3, 0.26, 11.4], [11.8, 0.26, 9.8], [11.95, 0.26, 7.6], [12.4, 0.26, 6.2], [13.4, 0.26, 5.5]],
  latch: [[13.4, 0.26, 5.5], [13.4, 0.34, 5.0]],
};
// The desk's gutter: from the lamp's base along the desk's west edge to the run
export const DESK_PATH = [[-14.4, 6.45, -11.0], [-16.45, 6.45, -10.4], [-16.45, 6.4, -4.5]];

const S = (h) => new THREE.Vector2(...h);
void S;

export function buildWorld() {
  const root = new THREE.Group();
  const interactables = [];
  const m = { levers: [], flippers: [], points: {}, posts: [], bells: {}, spots: {}, trapdoors: {}, labels: {} };
  const anchors = {}; // where items sit: place -> [{ pos, rot }]
  const add = (o, parent = root) => { parent.add(o); return o; };
  const touch = (obj, id, extra) => { interactive(obj, id, extra); interactables.push(obj); return obj; };
  const anchor = (name, pos, rot = [0, 0, 0]) => { (anchors[name] ??= []).push({ pos, rot }); };
  const shade = (c, k = 0.2) => new THREE.Color(c).lerp(new THREE.Color('#3d2b4f'), k).getStyle();
  const light = (c, k = 0.3) => new THREE.Color(c).lerp(new THREE.Color('#ffffff'), k).getStyle();

  // A piece of clay: a rounded box between two corners. collider: solid to walk on and into.
  const slab = (min, max, color, { r = 0.12, collider = true, repeat, parent = root, shadow = true, wobble = 0, mat } = {}) => {
    const size = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
    const rad = Math.min(r, ...size.map((s) => s / 2 - 0.001));
    // enough rows to round the edge: a pressed (wobbled) piece needs more to bend
    const geo = new RoundedBoxGeometry(...size, wobble ? 3 : rad < 0.07 ? 1 : 2, Math.max(0.001, rad));
    if (wobble) handmade(geo, wobble, 1.6, size[0] + size[2]);
    const o = new THREE.Mesh(geo, mat ?? clayMat(color, { repeat: repeat ?? Math.max(1, Math.round(Math.max(...size) / 3)) }));
    o.position.set((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
    o.castShadow = shadow; o.receiveShadow = true;
    if (collider) o.userData.collider = true;
    return add(o, parent);
  };
  const deco = (min, max, color, opts = {}) => slab(min, max, color, { ...opts, collider: false });
  const blocker = (min, max) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(max[0] - min[0], max[1] - min[1], max[2] - min[2]), HIDDEN);
    o.position.set((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
    o.userData.collider = true;
    return add(o);
  };
  const mesh = (geo, color, pos, rot = [0, 0, 0], parent = root, { shadow = true, mat } = {}) => {
    const o = new THREE.Mesh(geo, mat ?? (typeof color === 'string' ? clayMat(color) : color));
    o.position.set(...pos); o.rotation.set(...rot);
    o.castShadow = shadow; o.receiveShadow = true;
    return add(o, parent);
  };
  const hitBox = (min, max, id, extra) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(max[0] - min[0], max[1] - min[1], max[2] - min[2]), HIDDEN);
    o.position.set((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
    return touch(add(o), id, extra);
  };
  // A paper (or any picture) drawn on a canvas; face: rotation
  const sheet = (w, h, pos, rot, draw, { ppm = 120, parent = root, gloss = false } = {}) => {
    const t = drawing(Math.round(w * ppm), Math.round(h * ppm), draw);
    const mat = new THREE.MeshPhysicalMaterial({ map: t, roughness: gloss ? 0.35 : 0.85, sheen: 0.2, clearcoat: gloss ? 0.4 : 0, alphaTest: 0.5 }); // (rounded labels: no black corners)
    mat.userData.paper = true; // from behind: a blank back, not mirrored writing
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    p.position.set(...pos); p.rotation.set(...rot);
    p.receiveShadow = true;
    p.userData.tex = t;
    return add(p, parent);
  };
  const tube = (pts, r, color, parent = root, segs = 48) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    // (rounded off at both ends, like a rolled coil)
    const ends = [pts[0], pts[pts.length - 1]].map((p) => new THREE.SphereGeometry(r, 10, 6).translate(...p));
    return mesh(mergeGeometries([new THREE.TubeGeometry(curve, segs, r, 10, false), ...ends]), color, [0, 0, 0], [0, 0, 0], parent);
  };
  // A straight rod between two points
  const rod = (a, b, r, color, parent = root) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const o = mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 10), color, A.clone().add(B).multiplyScalar(0.5).toArray(), [0, 0, 0], parent);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize());
    return o;
  };
  // A soft cushion: a ball pressed almost square
  const cushion = (min, max, color, wobble, seed) => {
    const geo = new THREE.SphereGeometry(1, 56, 36), ps = geo.attributes.position, half = [0, 1, 2].map((k) => (max[k] - min[k]) / 2);
    const press = (v, e) => Math.sign(v) * Math.abs(v) ** e;
    for (let i = 0; i < ps.count; i++) ps.setXYZ(i, press(ps.getX(i), 0.42) * half[0], press(ps.getY(i), 0.7) * half[1], press(ps.getZ(i), 0.42) * half[2]);
    geo.computeVertexNormals();
    handmade(geo, wobble, 1.5, seed);
    return mesh(geo, color, [0, 1, 2].map((k) => (min[k] + max[k]) / 2));
  };
  // A pile of toy blocks: the top one has its letter, the ones under it a shape
  const blockArt = {};
  const blockMat = (ch, c) => blockArt[ch + c] ??= clayMat('#ffffff', { bump: 0.3, map: drawing(128, 128, (g, w, h) => {
    g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = '#fff6ec'; g.beginPath(); g.roundRect(10, 10, w - 20, h - 20, 18); g.fill();
    g.fillStyle = c; g.beginPath();
    if (ch === 'dot') g.arc(w / 2, h / 2, 30, 0, Math.PI * 2);
    else if (ch === 'star') for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? 17 : 38; g.lineTo(w / 2 + Math.cos(a) * k, h / 2 + 2 + Math.sin(a) * k); }
    else if (ch === 'heart') { g.moveTo(64, 96); g.bezierCurveTo(18, 66, 28, 32, 48, 34); g.bezierCurveTo(58, 35, 64, 44, 64, 50); g.bezierCurveTo(64, 44, 70, 35, 80, 34); g.bezierCurveTo(100, 32, 110, 66, 64, 96); }
    else write(g, ch, w / 2, h / 2 + 4, { size: 82, weight: 700, align: 'center', base: 'middle', color: c });
    g.fill();
  }) });
  const blocks = (x0, x1, z0, z1, high, n, letter, color) => {
    const under = ['#ffd25e', '#77d9ac', '#ff6f96', '#7cc4ff', '#7f70ff'].filter((k) => k !== color), one = high / n;
    for (let i = 0; i < n; i++) { const top = i === n - 1; slab([x0, i * one, z0], [x1, (i + 1) * one, z1], null, { r: 0.1, mat: blockMat(top ? letter : ['star', 'dot', 'heart'][(i + n) % 3], top ? color : under[(i * 3 + n) % 4]) }); }
  };
  const ball = (r, color, pos, scale, parent = root, opts) => { const ws = Math.max(10, Math.min(24, Math.round(8 + r * 30))); const o = mesh(new THREE.SphereGeometry(r, ws, Math.round(ws * 0.66)), color, pos, [0, 0, 0], parent, opts); if (scale) o.scale.set(...scale); return o; };
  const canvasMat = (tex, opts = {}) => { const mat = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.8, sheen: 0.3, alphaTest: 0.5, ...opts }); mat.userData.paper = true; return mat; };
  // A round thing, solid: boxes that follow its curve (rx, rz: half its width and depth)
  const round = (x, z, rx, rz, y0, y1, n = 4) => {
    for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * (Math.PI / 2); blocker([x - rx * Math.cos(a), y0, z - rz * Math.sin(a)], [x + rx * Math.cos(a), y1, z + rz * Math.sin(a)]); }
  };

  const WALLPAPER = drawing(512, 512, drawWallpaper);
  WALLPAPER.wrapS = WALLPAPER.wrapT = THREE.RepeatWrapping;
  const PLANKS = drawing(512, 512, (g, w, h) => drawPlanks(g, w, h));
  PLANKS.wrapS = PLANKS.wrapT = THREE.RepeatWrapping;

  // ---------- The room: floorboards, walls, skirting, ceiling ----------
  {
    const floorTex = PLANKS.clone(); floorTex.repeat.set(6, 5); floorTex.needsUpdate = true;
    const floor = slab([ROOM.x0 - 0.5, -0.6, ROOM.z0 - 0.5], [ROOM.x1 + 0.5, 0, ROOM.z1 + 0.5], null, { r: 0.05, mat: clayMat('#ffffff', { map: floorTex, repeat: 8, bump: 0.35 }) });
    floor.castShadow = false;
    // (the paper's one size everywhere and runs straight on from piece to piece, over the window and the door too)
    const wallMat = (min, max) => { const t = WALLPAPER.clone(), along = max[0] - min[0] > 1 ? 0 : 2, back = along === 0 ? min[2] > 0 : min[0] < 0; t.repeat.set((max[along] - min[along]) / 6, (max[1] - min[1]) / 6); t.offset.set((back ? -max[along] : min[along]) / 6, min[1] / 6); t.needsUpdate = true; return clayMat('#ffffff', { map: t, repeat: 6, bump: 0.25, rough: 0.75 }); };
    // north wall with the window opening (x 0..8.4, y 6.4..15.6)
    const W = { x0: 0, x1: 8.4, y0: 6.4, y1: 15.6 };
    const wall = (min, max) => { const o = slab(min, max, null, { r: 0.04, mat: wallMat(min, max) }); o.castShadow = false; return o; };
    // (the walls run past each other, and into the floor and ceiling: no gaps in the corners)
    const top = ROOM.h + 0.3;
    wall([ROOM.x0 - 0.5, -0.2, ROOM.z0 - 0.6], [W.x0, top, ROOM.z0]);
    wall([W.x1, -0.2, ROOM.z0 - 0.6], [ROOM.x1 + 0.5, top, ROOM.z0]);
    wall([W.x0, -0.2, ROOM.z0 - 0.6], [W.x1, W.y0 - 0.12, ROOM.z0]);
    wall([W.x0, W.y1, ROOM.z0 - 0.6], [W.x1, top, ROOM.z0]);
    wall([ROOM.x0 - 0.5, -0.2, ROOM.z1], [9.0, top, ROOM.z1 + 0.6]);
    wall([15.4, -0.2, ROOM.z1], [ROOM.x1 + 0.5, top, ROOM.z1 + 0.6]);
    wall([9.0, 16, ROOM.z1], [15.4, top, ROOM.z1 + 0.6]);
    wall([ROOM.x0 - 0.6, -0.2, ROOM.z0 - 0.3], [ROOM.x0, top, ROOM.z1 + 0.3]);
    wall([ROOM.x1, -0.2, ROOM.z0 - 0.3], [ROOM.x1 + 0.6, top, ROOM.z1 + 0.3]);
    // the door (shut) and its frame; the height chart on the frame
    blocker([8.4, 0, ROOM.z1 - 0.3], [16.0, 16.6, ROOM.z1 + 0.8]);
    deco([9.2, 0, ROOM.z1 - 0.1], [15.2, 15.8, ROOM.z1 + 0.3], '#fff3e4', { r: 0.2 });
    for (const [x0, x1] of [[8.4, 9.2], [15.2, 16.0]]) deco([x0, 0, ROOM.z1 - 0.35], [x1, 16.6, ROOM.z1 + 0.1], '#ffffff', { r: 0.15 });
    deco([8.4, 15.8, ROOM.z1 - 0.35], [16.0, 16.6, ROOM.z1 + 0.1], '#ffffff', { r: 0.15 });
    for (const y of [3, 9]) deco([10.2, y, ROOM.z1 - 0.2], [14.2, y + 4.6, ROOM.z1 - 0.05], '#ffe6ee', { r: 0.25 });
    ball(0.45, '#ffd25e', [14.4, 7.6, ROOM.z1 - 0.5]);
    const chart = sheet(0.8, 12, [8.8, 6.2, ROOM.z1 - 0.37], [0, Math.PI, 0], drawHeightChart, { ppm: 64 });
    chart.renderOrder = 1;
    hitBox([8.2, 0, ROOM.z1 - 1.2], [9.4, 12.5, ROOM.z1 - 0.2], 'chart');
    // skirting: a rolled coil along every wall
    const coil = (a, b) => tube([a, b], 0.22, '#ffffff');
    coil([ROOM.x0 + 0.2, 0.25, ROOM.z0 + 0.2], [ROOM.x1 - 0.2, 0.25, ROOM.z0 + 0.2]);
    coil([ROOM.x0 + 0.2, 0.25, ROOM.z0 + 0.2], [ROOM.x0 + 0.2, 0.25, ROOM.z1 - 0.2]);
    coil([ROOM.x1 - 0.2, 0.25, ROOM.z0 + 0.2], [ROOM.x1 - 0.2, 0.25, ROOM.z1 - 0.2]);
    coil([ROOM.x0 + 0.2, 0.25, ROOM.z1 - 0.2], [COTTAGE.x0 - 0.25, 0.25, ROOM.z1 - 0.2]); // (it stops at the cottage)
    coil([16.2, 0.25, ROOM.z1 - 0.2], [ROOM.x1 - 0.2, 0.25, ROOM.z1 - 0.2]);
    blocker([ROOM.x0, 0, ROOM.z0], [ROOM.x1, 0.47, ROOM.z0 + 0.42]);
    blocker([ROOM.x0, 0, ROOM.z0], [ROOM.x0 + 0.42, 0.47, ROOM.z1]);
    blocker([ROOM.x1 - 0.42, 0, ROOM.z0], [ROOM.x1, 0.47, ROOM.z1]);
    blocker([ROOM.x0, 0, ROOM.z1 - 0.42], [COTTAGE.x0 - 0.25, 0.47, ROOM.z1]);
    // picture rail and a garland of bunting along the west and north walls
    coil([ROOM.x0 + 0.15, 15.5, ROOM.z0 + 0.15], [ROOM.x1 - 0.15, 15.5, ROOM.z0 + 0.15]);
    const flag = new THREE.ShapeGeometry(new THREE.Shape([S([-0.45, 0]), S([0.45, 0]), S([0, -0.9])]));
    const bunting = ['#ff6f96', '#ffd25e', '#77d9ac', '#7cc4ff', '#cdbfff'];
    for (let i = 0; i < 26; i++) {
      const x = -15 + i * 1.2, y = 15.2 - Math.sin((i / 25) * Math.PI) * 1.2;
      mesh(flag, bunting[i % 5], [x, y, ROOM.z0 + 0.25], [0, 0, 0], root, { shadow: false }).material.side = THREE.DoubleSide;
    }
    // (the string the flags hang on, tied to the rail at both ends)
    tube([[-15.9, 15.45, ROOM.z0 + 0.24], ...Array.from({ length: 26 }, (_, i) => [-15 + i * 1.2, 15.2 - Math.sin((i / 25) * Math.PI) * 1.2, ROOM.z0 + 0.24]), [15.9, 15.45, ROOM.z0 + 0.24]], 0.035, '#ffffff', root, 80);
    // the ceiling, with glow-in-the-dark stars
    const ceil = slab([ROOM.x0 - 0.5, ROOM.h, ROOM.z0 - 0.5], [ROOM.x1 + 0.5, ROOM.h + 0.5, ROOM.z1 + 0.5], '#fff2f6', { r: 0.05, collider: false });
    ceil.castShadow = false;
    const starGeo = new THREE.ShapeGeometry(new THREE.Shape(Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5, rr = i % 2 ? 0.3 : 0.7; return S([Math.cos(a) * rr, Math.sin(a) * rr]); })));
    const starMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#d8ffb0').multiplyScalar(1.4), side: THREE.DoubleSide });
    for (let i = 0; i < 26; i++) {
      const s = mesh(starGeo, null, [-14 + ((i * 37) % 28), ROOM.h - 0.02, -12 + ((i * 53) % 24)], [Math.PI / 2, 0, i], root, { mat: starMat, shadow: false });
      s.scale.setScalar(0.6 + (i % 3) * 0.3);
    }
    // a mobile of clay birds hanging over the rug
    m.mobile = add(new THREE.Group()); m.mobile.position.set(-2, 16.5, 1);
    tube([[0, 3.5, 0], [0, 0, 0]], 0.03, '#ffffff', m.mobile, 4);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2, bird = add(new THREE.Group(), m.mobile);
      rod([0, 0, 0], [Math.cos(a) * 2.25, 0, Math.sin(a) * 2.25], 0.05, '#ffffff', m.mobile); // the arm it hangs from
      bird.position.set(Math.cos(a) * 2.2, -0.6 - (i % 2) * 0.8, Math.sin(a) * 2.2); bird.rotation.y = -a;
      tube([[0, 0.6 + (i % 2) * 0.8, 0], [0, 0.2, 0]], 0.02, '#ffffff', bird, 4);
      ball(0.35, bunting[i], [0, 0, 0], [1.6, 0.8, 0.8], bird);
      ball(0.18, bunting[i], [0.5, 0.15, 0], null, bird);
      mesh(new THREE.ConeGeometry(0.08, 0.25, 8), '#ffb347', [0.72, 0.13, 0], [0, 0, -Math.PI / 2], bird);
      for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.4, 12, 8), light(bunting[i]), [0, 0.15, s * 0.35], [s * 0.6, 0, 0], bird).scale.set(0.9, 0.12, 0.6);
    }
  }

  // ---------- The window: night sky, curtains, the sill, the radiator ----------
  {
    m.skyTex = drawing(1024, 1120, (g, w, h, k = 0) => drawSky(g, w, h, k));
    m.sky = mesh(new THREE.PlaneGeometry(8.4, 9.2), null, [4.2, 11.0, ROOM.z0 - 0.7], [0, 0, 0], root, { mat: new THREE.MeshBasicMaterial({ map: m.skyTex }), shadow: false });
    m.sky.material.toneMapped = false;
    m.sky.scale.set(1.16, 1.14, 1); // a little past the opening, so there's sky behind the frame from every side
    // the frame and glazing bars, rolled clay
    for (const [a, b] of [[[0, 6.4], [8.4, 6.4]], [[0, 15.6], [8.4, 15.6]], [[0, 6.4], [0, 15.6]], [[8.4, 6.4], [8.4, 15.6]], [[4.2, 6.4], [4.2, 15.6]], [[0, 11.0], [8.4, 11.0]]]) {
      tube([[a[0], a[1], ROOM.z0 - 0.35], [b[0], b[1], ROOM.z0 - 0.35]], 0.2, '#ffffff', root, 4);
    }
    // the glass: solid all the way up, so nobody climbs out into the night
    const glass = mesh(new THREE.PlaneGeometry(8.4, 9.2), null, [4.2, 11.0, ROOM.z0 - 0.33], [0, 0, 0], root, { mat: new THREE.MeshStandardMaterial({ color: '#cfe0ff', transparent: true, opacity: 0.07, roughness: 0.2, depthWrite: false }), shadow: false });
    glass.raycast = () => {};
    blocker([-0.2, SILL.top, ROOM.z0 - 1.2], [8.6, 15.8, ROOM.z0 - 0.02]);
    // curtains: soft folds of clay either side, their hems above the head of anyone on the sill
    for (const [x, side] of [[-1.6, -1], [10.0, 1]]) {
      const g = add(new THREE.Group()); g.position.set(x, 0, ROOM.z0 + 0.45);
      for (let i = 0; i < 4; i++) {
        const c = mesh(new THREE.CylinderGeometry(0.42, 0.5, 6.9, 14), i % 2 ? '#ff9fb8' : '#ffb8c9', [side * i * 0.55 * -1 * -1 + i * 0.55 * (side < 0 ? 1 : -1) * 0, 12.5, 0], [0, 0, 0], g);
        c.position.x = (side < 0 ? 1 : -1) * i * 0.6; c.position.y -= i * 0.02; // hems a little apart, so they don't shimmer
      }
      // gathered by a ribbon right round the folds
      const mid = x + (side < 0 ? 0.9 : -0.9);
      deco([mid - 1.45, 10.4, ROOM.z0 - 0.02], [mid + 1.45, 10.8, ROOM.z0 + 1.02], '#ffd25e', { r: 0.18 });
    }
    // one pelmet right across, over the rail and the curtains' tops
    deco([-2.6, 15.2, ROOM.z0 + 0.02], [11.0, 16.4, ROOM.z0 + 1.1], '#ff6f96', { r: 0.28 });
    // the sill (Juno's drawing and the gull wait here)
    slab([SILL.x0, SILL.top - 0.45, SILL.z0 - 0.58], [SILL.x1, SILL.top, SILL.z1], '#ffffff', { r: 0.2 });
    anchor('sill', [6.4, SILL.top, -13.35], [0, -0.4, 0]);
    sheet(1.28, 0.96, [3.8, SILL.top + 0.02, -13.42], [-Math.PI / 2, 0, 0.06], (g, w, h) => drawCrayon(g, w, h, 'gull'), { ppm: 200 });
    sheet(1.2, 0.8, [1.6, SILL.top + 0.03, -13.42], [-Math.PI / 2, 0, -0.1], (g, w, h) => drawNote(g, w, h, { texts: [STORY.gullNote], hand: true, size: 26, color: '#fff7c8' }), { ppm: 160 });
    hitBox([0.6, SILL.top, -13.9], [4.8, SILL.top + 0.6, -12.8], 'gull-note');
    // a pot of clay succulents
    const pot = mesh(new THREE.CylinderGeometry(0.55, 0.42, 0.8, 18), '#ff9a6b', [0.05, SILL.top + 0.4, -13.4]);
    for (let i = 0; i < 6; i++) ball(0.28, '#77d9ac', [0.05 + Math.cos(i) * 0.25, SILL.top + 1.0 + (i % 2) * 0.2, -13.4 + Math.sin(i) * 0.25], [0.7, 1.2, 0.7]);
    void pot;
    blocker([-0.45, SILL.top, -13.9], [0.55, SILL.top + 1.4, -12.9]);
    // the radiator: ribbed and warm, too low to climb to the sill from
    for (let i = 0; i < 10; i++) deco([0.8 + i * 0.64, 0.9, -13.9], [1.3 + i * 0.64, 4.4, -13.25], '#fff6ec', { r: 0.22 });
    deco([0.6, 0.7, -13.95], [7.2, 1.1, -13.2], '#f1e4ee', { r: 0.15 });
    // (two bars across joining its ribs, its feet, and the pipe into the floor)
    for (const y of [1.5, 3.7]) deco([0.75, y, -13.88], [7.05, y + 0.3, -13.4], '#f1e4ee', { r: 0.1 });
    for (const x of [1.0, 6.4]) deco([x, 0, -13.85], [x + 0.4, 0.9, -13.3], '#f1e4ee', { r: 0.1 });
    tube([[7.0, 1.0, -13.55], [7.28, 0.95, -13.55], [7.3, 0.6, -13.55], [7.3, 0, -13.55]], 0.09, '#ffffff', root, 16);
    blocker([0.6, 0, -14], [7.2, 4.4, -13.2]);
  }

  // ---------- The desk (north-west), with everything on it ----------
  {
    const D = DESK;
    slab([D.x0, D.top - 0.5, D.z0], [D.x1, D.top, D.z1], '#fff1d8', { r: 0.18, repeat: 3 });
    for (const [x, z] of [[D.x0 + 0.4, D.z0 + 0.4], [D.x1 - 0.4, D.z0 + 0.4], [D.x0 + 0.4, D.z1 - 0.4], [D.x1 - 0.4, D.z1 - 0.4]]) slab([x - 0.35, 0, z - 0.35], [x + 0.35, D.top - 0.5, z + 0.35], '#ffd9e6', { r: 0.3 });
    // drawers under the north end, with bead handles
    slab([D.x0 + 0.1, 2.2, D.z0 + 0.1], [D.x1 - 0.2, D.top - 0.5, D.z0 + 3.4], '#ffe7ef', { r: 0.2 });
    for (const y of [2.9, 4.4]) { deco([D.x1 - 0.3, y - 0.55, D.z0 + 0.4], [D.x1 - 0.1, y + 0.55, D.z0 + 3.1], '#ffd2e0', { r: 0.12 }); ball(0.18, '#7f70ff', [D.x1 - 0.05, y, D.z0 + 1.75]); }
    // an invisible fence round the desk's open edges: it's a cliff. The gate over the elevator
    // goes once the elevator's code is in.
    blocker([D.x1 - 0.1, D.top, D.z0], [D.x1 + 0.1, D.top + 9, LIFT.z0]);
    blocker([D.x0, D.top, D.z1 - 0.1], [D.x1 + 0.1, D.top + 9, D.z1 + 0.1]);
    m.liftGate = blocker([D.x1 - 0.1, D.top, LIFT.z0], [D.x1 + 0.1, D.top + 9, LIFT.z1]);
    // a desk mat
    deco([D.x0 + 0.6, D.top, D.z0 + 4.8], [D.x1 - 0.6, D.top + 0.05, D.z1 - 0.6], '#cdbfff', { r: 0.02, shadow: false });
    // the gutter the marble rolls along to the run (on the desk's west edge)
    tube([[-14.15, 6.16, -11.05], ...DESK_PATH.map(([x, y, z]) => [x, y - 0.29, z])], 0.16, '#ffd25e');

    // you can't walk through the gutter, nor into the cork board above it
    for (let i = 0; i < 5; i++) blocker([-16.6 + i * 0.44, D.top, -10.6 - i * 0.12], [-16.16 + i * 0.44, D.top + 0.35, -10.2 - i * 0.12]);
    blocker([-14.6, D.top, -11.2], [-14.2, D.top + 0.35, -10.8]);
    blocker([-16.9, D.top, -10.6], [-16.25, D.top + 0.43, D.z1]);
    blocker([ROOM.x0, D.top, D.z0], [-16.6, D.top + 6, D.z1]);

    // the mushroom lamp: a spotted cap, a fat stem, the pull cord with a bead
    const lampX = -15.2, lampZ = -12.0;
    mesh(new THREE.CylinderGeometry(1.0, 1.05, 0.35, 32), '#ffffff', [lampX, D.top + 0.18, lampZ]);
    mesh(new THREE.CylinderGeometry(0.38, 0.44, 3.6, 24), '#fff6e0', [lampX, D.top + 2.1, lampZ]);
    const capMat = new THREE.MeshPhysicalMaterial({ color: '#ff8fa8', emissive: '#ff6f8a', emissiveIntensity: 0.18, roughness: 0.5, sheen: 0.5, sheenColor: new THREE.Color('#ffffff') });
    const cap = mesh(new THREE.SphereGeometry(2.4, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), null, [lampX, D.top + 3.7, lampZ], [0, 0, 0], root, { mat: capMat });
    cap.scale.y = 0.62;
    const under = mesh(new THREE.CircleGeometry(2.38, 40), null, [lampX, D.top + 3.69, lampZ], [Math.PI / 2, 0, 0], root, { mat: new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff1c4').multiplyScalar(0.96), side: THREE.DoubleSide }), shadow: false });
    under.raycast = () => {};
    mesh(new THREE.TorusGeometry(2.37, 0.07, 8, 56), '#ff9fb4', [lampX, D.top + 3.7, lampZ], [Math.PI / 2, 0, 0]); // its rolled rim
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, rr = 0.7 + (i % 3) * 0.5;
      const sp = ball(0.28, '#ffffff', [lampX + Math.cos(a) * rr, D.top + 3.7 + Math.sqrt(Math.max(0, 2.4 ** 2 - rr ** 2)) * 0.62 - 0.05, lampZ + Math.sin(a) * rr]);
      sp.scale.y = 0.35;
    }
    m.cord = add(new THREE.Group()); m.cord.position.set(CORD[0], D.top + 3.7, CORD[2]);
    tube([[0, 0, 0], [0, CORD[1] - D.top - 3.7, 0]], 0.03, '#ffffff', m.cord, 4);
    m.cordBead = ball(0.22, '#ffd25e', [0, CORD[1] - D.top - 3.7, 0], null, m.cord);
    touch(m.cordBead, 'cord');
    hitBox([CORD[0] - 0.45, CORD[1] - 0.5, CORD[2] - 0.45], [CORD[0] + 0.45, CORD[1] + 0.9, CORD[2] + 0.45], 'cord');
    // (a gentle fall-off: bright right across the room without bleaching the desk and the board beside it)
    m.lampLight = new THREE.PointLight('#ffd9a8', 3.0, 28, 0.6);
    m.lampLight.position.set(lampX, D.top + 3.3, lampZ);
    root.add(m.lampLight);
    blocker([lampX - 0.55, D.top, lampZ - 0.55], [lampX + 0.55, D.top + 3.6, lampZ + 0.55]);
    round(lampX, lampZ, 1.05, 1.05, D.top, D.top + 0.35);
    blocker([CORD[0] - 0.2, CORD[1] - 0.25, CORD[2] - 0.2], [CORD[0] + 0.2, D.top + 3.7, CORD[2] + 0.2]);
    // Pip's place on the lamp's base
    anchor('lamp-base', [-14.66, D.top + 0.355, -12.52], [0, -Math.PI / 2, 0]);

    // Gran's tin, open, the plan and the note inside its lid
    const tinX = -15.4, tinZ = -8.8;
    mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.7, 32), '#7cc4ff', [tinX, D.top + 0.35, tinZ]);
    mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.05, 32), '#ffb8c9', [tinX, D.top + 0.68, tinZ]);
    const lid = add(new THREE.Group()); lid.position.set(tinX - 0.95, D.top + 0.7, tinZ); lid.rotation.z = 1.25;
    mesh(new THREE.CylinderGeometry(0.98, 0.98, 0.12, 32), '#7cc4ff', [0.95, 0, 0], [0, 0, 0], lid);
    mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.6, 10), '#5aa8e8', [0, 0, 0], [Math.PI / 2, 0, 0], lid); // the hinge
    const lidNote = sheet(1.4, 1.4, [0.95, -0.07, 0], [0, 0, 0], (g, w, h) => { g.fillStyle = '#fffaf2'; g.beginPath(); g.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2); g.fill(); write(g, 'GOOD CLAY', w / 2, h * 0.36, { size: 30, weight: 700, align: 'center', color: PAL.grape }); write(g, 'for things you', w / 2, h * 0.52, { size: 22, align: 'center' }); write(g, 'want to keep', w / 2, h * 0.66, { size: 22, align: 'center' }); }, { parent: lid, ppm: 160 });
    // facing out of the lid's underside, upright to someone looking at the open tin from the east
    lidNote.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, -1, 0)));
    sheet(1.28, 0.98, [tinX + 0.03, D.top + 0.72, tinZ], [-Math.PI / 2, 0, 0.3], (g, w, h) => drawNote(g, w, h, { title: 'The Good-Night Machine', texts: STORY.plan.slice(1, 4), hand: true, size: 20, color: '#eef4ff' }), { ppm: 200 });
    blocker([tinX - 0.95, D.top, tinZ - 0.95], [tinX + 0.95, D.top + 0.7, tinZ + 0.95]);
    blocker([ROOM.x0, D.top, tinZ - 0.95], [tinX - 0.55, D.top + 2.5, tinZ + 0.95]); // the open lid
    hitBox([tinX - 1.3, D.top, tinZ - 1.2], [tinX + 1.1, D.top + 1.7, tinZ + 1.2], 'tin');

    // the zoetrope: a slotted drum on a spindle, its frames laid out beside it
    m.zoetrope = add(new THREE.Group()); m.zoetrope.position.set(-13.4, D.top, -12.4);
    mesh(new THREE.CylinderGeometry(0.5, 0.7, 0.25, 24), '#7f70ff', [0, 0.12, 0], [0, 0, 0], m.zoetrope);
    mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.6, 10), '#ffd25e', [0, 0.5, 0], [0, 0, 0], m.zoetrope);
    m.drum = add(new THREE.Group(), m.zoetrope); m.drum.position.y = 0.8;
    const drumMat = clayMat('#ff8fb8');
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.62, 0.07), drumMat);
      slat.position.set(Math.cos(a) * 0.82, 0.38, Math.sin(a) * 0.82); slat.rotation.y = -a + Math.PI / 2; slat.castShadow = true;
      m.drum.add(slat);
    }
    mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.08, 32), '#ff6f96', [0, 0.04, 0], [0, 0, 0], m.drum);
    // (the slats stand in a low wall and are held by a ring round the top: slots, not loose pegs)
    const wallMat = clayMat('#ff6f96', { side: THREE.DoubleSide });
    mesh(new THREE.CylinderGeometry(0.87, 0.87, 0.24, 40, 1, true), null, [0, 0.19, 0], [0, 0, 0], m.drum, { mat: wallMat });
    mesh(new THREE.TorusGeometry(0.84, 0.065, 10, 44), '#ff6f96', [0, 0.7, 0], [Math.PI / 2, 0, 0], m.drum);
    mesh(new THREE.TorusGeometry(0.88, 0.05, 8, 44), '#ff6f96', [0, 0.3, 0], [Math.PI / 2, 0, 0], m.drum);
    m.zoetrope.traverse((o) => { if (o.isMesh) touch(o, 'zoetrope'); }); // every part, so the drum works wherever you aim
    blocker([-14.2, D.top, -13.2], [-12.6, D.top + 1.5, -11.6]);
    hitBox([-14.05, D.top, -13.05], [-12.75, D.top + 1.7, -11.75], 'zoetrope'); // no wider than the drum, or it hides Pip
    // the loose frames, in a row on the mat (decoration: the panel uses them)
    FRAMES.forEach((f, i) => {
      sheet(0.42, 0.353, [-13.92 + (i % 4) * 0.47, D.top + 0.012 + i * 0.001, -10.95 + Math.floor(i / 4) * 0.42], [-Math.PI / 2, 0, (i % 3 - 1) * 0.1], (g, w, h) => drawFrame(g, w, h, f), { ppm: 357 });
    });
    hitBox([-14.15, D.top, -11.15], [-12.2, D.top + 0.3, -10.2], 'zoetrope');

    // Gran's candy-store sugar press, its tray, the sugar jar and three lumps of clay
    const px = -15.3, pz = -6.6;
    m.press = add(new THREE.Group()); m.press.position.set(px, D.top, pz);
    slab([-0.75, 0, -0.75], [0.75, 1.0, 0.75], '#77d9ac', { r: 0.16, parent: m.press, collider: false });
    slab([-0.55, 0.95, -0.58], [0.58, 1.15, 0.58], '#4fae84', { r: 0.05, parent: m.press, collider: false });
    deco([-0.8, 0.55, -0.5], [-0.62, 1.15, 0.5], '#4fae84', { r: 0.05, parent: m.press }); // the lid's hinge
    mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.1, 12), '#ffd25e', [-0.74, 1.15, 0], [Math.PI / 2, 0, 0], m.press);
    m.pressLid = add(new THREE.Group(), m.press); m.pressLid.position.set(-0.75, 1.15, 0);
    slab([0, 0, -0.7], [1.5, 0.22, 0.7], '#ff8fb8', { r: 0.1, parent: m.pressLid, collider: false });
    ball(0.16, '#ffd25e', [1.35, 0.3, 0], null, m.pressLid);
    sheet(1.2, 0.55, [0.76, 0.55, 0], [0, Math.PI / 2, 0], (g, w, h) => { g.fillStyle = '#fff6ec'; g.fillRect(0, 0, w, h); write(g, 'GRAN\'S CANDY STORE', w / 2, h * 0.45, { size: 30, weight: 700, align: 'center', color: PAL.berry, max: w * 0.92 }); write(g, 'lump in · sugar in · lid down', w / 2, h * 0.8, { size: 20, align: 'center', max: w * 0.92 }); }, { parent: m.press, ppm: 220 });
    blocker([px - 0.75, D.top, pz - 0.75], [px + 0.75, D.top + 1.15, pz + 0.75]);
    blocker([ROOM.x0, D.top, pz - 0.75], [px - 0.72, D.top + 2.7, pz + 1.2]); // no slipping down behind it, or through its open lid
    hitBox([px - 0.8, D.top, pz - 0.8], [px + 0.8, D.top + 1.8, pz + 0.8], 'press');
    anchor('press', [px, D.top + 1.17, pz]);
    deco([px + 0.9, D.top, pz - 0.6], [px + 2.1, D.top + 0.1, pz + 0.6], '#ffffff', { r: 0.04 });
    for (const dz of [0, -0.4, 0.4]) anchor('press-tray', [px + 1.5, D.top + 0.1, pz + dz]);
    hitBox([px + 0.85, D.top, pz - 0.7], [px + 2.2, D.top + 0.8, pz + 0.7], 'press-tray');
    const jarMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.1, transmission: 0.6, thickness: 0.3, transparent: true, opacity: 0.7 });
    mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.1, 20), null, [px + 0.5, D.top + 0.55, pz + 1.5], [0, 0, 0], root, { mat: jarMat });
    for (let i = 0; i < 7; i++) mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 8), ['#ff6f96', '#ffd25e', '#77d9ac', '#7cc4ff'][i % 4], [px + 0.5 + Math.cos(i) * 0.2, D.top + 0.66, pz + 1.5 + Math.sin(i) * 0.2], [Math.cos(i) * 0.15, 0, Math.sin(i) * 0.15]);
    blocker([px + 0.05, D.top, pz + 1.05], [px + 0.95, D.top + 1.2, pz + 1.95]);
    hitBox([px + 0.02, D.top, pz + 1.0], [px + 1.0, D.top + 1.4, pz + 2.0], 'sugar');
    [[-13.22, -7.68], [-14.16, -7.72], [-13.3, -5.5]].forEach(([x, z], i) => anchor(`lump-${i + 1}`, [x, D.top + 0.05, z])); // (clear of the press's tray, so each can be aimed at)

    // Juno's sketchbook, open: the Night Mail and her clay people
    deco([-14.44, D.top, -10.09], [-12.16, D.top + 0.07, -8.51], '#fff6ec', { r: 0.03 }).rotation.y = -0.08; // its pages
    sheet(2.2, 1.5, [-13.3, D.top + 0.08, -9.3], [-Math.PI / 2, 0, -0.08], (g, w, h) => {
      drawNote(g, w / 2, h, { texts: [STORY.sketchbook[0]], hand: true, size: 22, ruled: true });
      g.save(); g.translate(w / 2, 0); drawNote(g, w / 2, h, { texts: [STORY.sketchbook[1]], hand: true, size: 22, ruled: true, seed: 3 }); g.restore();
      g.fillStyle = 'rgba(61,43,79,0.25)'; g.fillRect(w / 2 - 2, 0, 4, h);
      // the Night Mail with its butterfly key, in crayon
      g.fillStyle = '#ff6f96'; g.fillRect(w * 0.1, h * 0.66, w * 0.24, h * 0.14); g.fillStyle = '#7f70ff'; g.fillRect(w * 0.26, h * 0.56, w * 0.08, h * 0.12);
      g.fillStyle = PAL.ink; for (const x of [0.15, 0.22, 0.3]) { g.beginPath(); g.arc(w * x, h * 0.83, h * 0.035, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#ffd25e'; g.beginPath(); g.ellipse(w * 0.07, h * 0.7, h * 0.05, h * 0.03, 0.6, 0, Math.PI * 2); g.ellipse(w * 0.07, h * 0.76, h * 0.05, h * 0.03, -0.6, 0, Math.PI * 2); g.fill();
    }, { ppm: 240 });
    hitBox([-14.5, D.top, -10.1], [-12.1, D.top + 0.7, -8.5], 'sketchbook');
    // pencils in a pot, an eraser, a ruler, clay tools
    blocker([-16.2, D.top, -5.55], [-15.3, D.top + 2.7, -4.65]);
    mesh(new THREE.CylinderGeometry(0.46, 0.42, 1.3, 24), '#ffd25e', [-15.76, D.top + 0.65, -5.1]);
    for (let i = 0; i < 5; i++) mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.2, 6), ['#ff6f96', '#7cc4ff', '#77d9ac', '#7f70ff', '#ff9a6b'][i], [-15.76 + Math.cos(i * 1.3) * 0.18, D.top + 1.5, -5.1 + Math.sin(i * 1.3) * 0.18], [Math.cos(i) * 0.2, 0, Math.sin(i) * 0.2]);
    slab([-13.95, D.top, -4.88], [-13.2, D.top + 0.3, -4.5], '#ffc2d4', { r: 0.12 });
    deco([-16.6, D.top, -13.75], [-12.8, D.top + 0.06, -13.4], '#fff3a8', { r: 0.02 });
    // the cork board on the wall above the desk: Juno's railway drawing, photos, a postcard
    const cork = drawing(512, 512, drawCork);
    const board = mesh(new THREE.BoxGeometry(0.2, 4.4, 7.2), null, [ROOM.x0 + 0.1, 9.6, -9.6], [0, 0, 0], root, { mat: clayMat('#ffffff', { map: cork, repeat: 2 }) });
    void board;
    tube([[ROOM.x0 + 0.25, 7.35, -13.25], [ROOM.x0 + 0.25, 7.35, -5.95]], 0.12, '#ff8fb8', root, 4);
    sheet(3.4, 2.6, [ROOM.x0 + 0.22, 9.7, -10.6], [0, Math.PI / 2, 0], drawRailway, { ppm: 200 });
    // three snapshots: the beach, the lighthouse, Gull Cottage in its garden
    [[-7.6, 10.4, 'beach'], [-7.0, 8.6, 'lighthouse'], [-12.75, 8.3, 'cottage']].forEach(([z, y, kind], i) => {
      sheet(1.2, 1.0, [ROOM.x0 + 0.25, y, z], [0, Math.PI / 2, (i - 1) * 0.08], (g, w, h) => drawSnapshot(g, w, h, kind), { ppm: 220 });
    });
    for (const [z, y] of [[-10.6, 10.88], [-7.6, 10.8], [-7.0, 9.0], [-12.75, 8.7]]) ball(0.12, '#ff6f96', [ROOM.x0 + 0.33, y, z]);
    hitBox([ROOM.x0 + 0.1, 8.2, -12.4], [ROOM.x0 + 1.4, 11.2, -8.8], 'railway');
  }

  // ---------- The Freight Elevator (the desk's south-east corner) ----------
  {
    const L = LIFT, cx = (L.x0 + L.x1) / 2, cz = (L.z0 + L.z1) / 2;
    for (const [x, z] of [[L.x0 - 0.15, L.z0 - 0.15], [L.x1 + 0.15, L.z0 - 0.15], [L.x0 - 0.15, L.z1 + 0.15], [L.x1 + 0.15, L.z1 + 0.15]]) {
      // (the two by the desk stand just clear of its edge, either side of the gate)
      const px = x < L.x0 ? L.x0 + 0.05 : x;
      mesh(new THREE.CylinderGeometry(0.13, 0.13, L.high + 3.4, 14), '#cdbfff', [px, (L.high + 3.4) / 2, z]);
      mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.16, 14), '#7f70ff', [px, 0.08, z]);
      if (x < L.x0) blocker([px - 0.13, 0, z - 0.13], [px + 0.13, L.high + 3.2, z + 0.13]);
    }
    slab([L.x0 - 0.2, L.high + 3.2, L.z0 - 0.3], [L.x1 + 0.3, L.high + 3.6, L.z1 + 0.3], '#7f70ff', { r: 0.15, collider: false });
    for (const z of [L.z0 - 0.15, L.z1 + 0.15]) blocker([L.x1 + 0.02, 0, z - 0.13], [L.x1 + 0.28, L.high + 3.2, z + 0.13]);
    m.liftWheel = mesh(new THREE.TorusGeometry(0.6, 0.12, 10, 28), '#ffd25e', [cx, L.high + 4.3, cz], [0, Math.PI / 2, 0]);
    // the pulley turns on an axle between two cheeks
    for (const s of [-1, 1]) deco([cx + s * 0.3 - 0.07, L.high + 3.5, cz - 0.22], [cx + s * 0.3 + 0.07, L.high + 4.5, cz + 0.22], '#7f70ff', { r: 0.06 });
    rod([cx - 0.42, L.high + 4.3, cz], [cx + 0.42, L.high + 4.3, cz], 0.08, '#ffffff');
    mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.08, 28), '#ffe9a8', [cx, L.high + 4.3, cz], [0, 0, Math.PI / 2]);
    m.lift = add(new THREE.Group()); m.lift.userData.noDrop = true; m.lift.position.set(cx, L.high, cz);
    const plat = slab([-0.8, -0.3, -0.8], [0.8, 0, 0.8], '#ffd25e', { r: 0.1, parent: m.lift, collider: true });
    m.liftPlatform = plat;
    for (const [x, z] of [[-0.75, -0.75], [0.75, -0.75], [0.75, 0.75], [-0.75, 0.75]]) mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 8), '#ffffff', [x, 0.8, z], [0, 0, 0], m.lift);
    for (const [min, max] of [[[-0.8, 0, -0.85], [0.8, 1.6, -0.75]], [[0.75, 0, -0.8], [0.85, 1.6, 0.8]]]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(max[0] - min[0], max[1] - min[1], max[2] - min[2]), HIDDEN);
      side.position.set((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
      side.userData.collider = true; m.lift.add(side);
    }
    for (let i = 0; i < 5; i++) mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), '#ffffff', [0.78, 0.8, -0.6 + i * 0.3], [0, 0, 0], m.lift);
    // (rails on the north and east; you step out to the south or under the desk)
    // The front gate is only open down on the floor, the desk side's only shut on the way
    m.liftBars = add(new THREE.Group(), m.lift);
    for (let i = 0; i < 5; i++) mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), '#ffffff', [-0.6 + i * 0.3, 0.8, 0.78], [0, 0, 0], m.liftBars);
    tube([[-0.75, 1.6, 0.75], [0.75, 1.6, 0.75]], 0.06, '#ffffff', m.liftBars, 2);
    // the two hoops over the cage that the rope holds
    for (const s of [-1, 1]) tube([[-0.75, 1.6, -0.75 * s], [-0.6, 2.15, -0.6 * s], [0, 2.45, 0], [0.6, 2.15, 0.6 * s], [0.75, 1.6, 0.75 * s]], 0.05, '#ffffff', m.lift, 24);
    ball(0.11, '#ffd25e', [0, 2.47, 0], null, m.lift);
    const panel = (min, max, parent, solid) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(max[0] - min[0], max[1] - min[1], max[2] - min[2]), HIDDEN);
      o.position.set((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
      if (solid) o.userData.collider = true;
      return add(o, parent);
    };
    m.liftFront = panel([-0.8, 0, 0.74], [0.8, 2.2, 0.82], m.lift, true);
    m.liftBack = panel([-0.8, 0, -0.8], [-0.72, 2.2, 0.8], m.lift, false);
    // whichever rail you look at from inside, you can ride (not only the floor)
    touch(panel([-0.8, 0, -0.74], [0.8, 2.4, -0.7], m.lift, false), 'lift-cage');
    touch(panel([0.7, 0, -0.74], [0.74, 2.4, 0.74], m.lift, false), 'lift-cage');
    touch(panel([-0.7, 0, 0.7], [0.7, 2.4, 0.73], m.liftBars, false), 'lift-cage');
    tube([[-0.75, 1.6, -0.75], [0.75, 1.6, -0.75]], 0.06, '#ffffff', m.lift, 2);
    tube([[0.75, 1.6, -0.75], [0.75, 1.6, 0.75]], 0.06, '#ffffff', m.lift, 2);
    for (const x of [-0.75, 0.75]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.6, 0.16), HIDDEN);
      post.position.set(x, 0.8, 0.75); post.userData.collider = true; post.raycast = () => {}; m.lift.add(post);
    }
    m.liftRope = mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 6), '#ffffff', [0, 0, 0], [0, 0, 0], root);
    // the button panel by the desk (the code) and the call posts at the bottom
    const panelTex = drawing(256, 256, (g, w, h) => {
      g.fillStyle = '#b9a8e8'; g.beginPath(); g.roundRect(0, 0, w, h, 30); g.fill();
      LIFT_BUTTONS.forEach((b, i) => drawButton(g, w * (0.3 + (i % 2) * 0.4), h * (0.3 + Math.floor(i / 2) * 0.4), w * 0.15, b));
    });
    m.liftPanel = add(new THREE.Group()); m.liftPanel.position.set(-12.4, DESK.top + 1.4, -6.6); m.liftPanel.rotation.y = Math.PI; // its buttons face the desk
    slab([-0.12, -0.7, -0.7], [0.12, 0.7, 0.7], '#7f70ff', { r: 0.1, parent: m.liftPanel, collider: false });
    mesh(new THREE.PlaneGeometry(1.2, 1.2), null, [0.13, 0, 0], [0, Math.PI / 2, 0], m.liftPanel, { mat: canvasMat(panelTex) });
    mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.8, 8), '#7f70ff', [0, -1.05, 0], [0, 0, 0], m.liftPanel);
    mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.1, 18), '#7f70ff', [-12.4, DESK.top + 0.05, -6.6]);
    for (const z of [-7.1, -6.1]) rod([-12.37, DESK.top + 2.0, z], [-12.37, DESK.top + 2.75, z], 0.04, '#ffffff');
    sheet(1.5, 0.7, [-12.42, DESK.top + 2.5, -6.6], [0, -Math.PI / 2, 0], (g, w, h) => drawNote(g, w, h, { texts: [STORY.liftTag], hand: true, size: 30, color: '#fff7c8' }), { ppm: 200 });
    blocker([-12.55, DESK.top, -7.3], [-12.25, DESK.top + 2.1, -5.95]);
    hitBox([-12.9, DESK.top, -7.4], [-12.0, DESK.top + 3.0, -5.8], 'lift-panel');
    // the call post at the floor
    const post = add(new THREE.Group()); post.position.set(-9.6, 0, -6.4);
    mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.8, 10), '#7f70ff', [0, 0.9, 0], [0, 0, 0], post);
    ball(0.3, '#ff6f96', [0, 1.95, 0], null, post);
    mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.14, 16), '#7f70ff', [0, 0.07, 0], [0, 0, 0], post);
    blocker([-9.78, 0, -6.58], [-9.42, 2.2, -6.22]);
    hitBox([-10.1, 0, -6.9], [-9.1, 2.4, -5.9], 'lift-call');
    // riding it: anyone standing in the cage
    touch(plat, 'lift-cage');
  }

  // ---------- The marble run on the west wall ----------
  {
    // the pegboard
    const board = slab([ROOM.x0, 0.3, -4.8], [ROOM.x0 + 0.25, 6.8, 6.4], '#fff3e4', { r: 0.12, collider: false });
    board.castShadow = false;
    for (let z = -4.4; z < 6.3; z += 0.7) for (let y = 0.7; y < 6.6; y += 0.7) ball(0.07, '#ead7c8', [ROOM.x0 + 0.26, y, z], [1, 1, 0.4]);
    const trackColor = { start: '#ffd25e', 'f1-left': '#ff8fb8', 'f1-right': '#7cc4ff', 'f2-left': '#cdbfff', 'f2-right': '#77d9ac', 'f3-left': '#ffb38a', 'f3-right': '#ff8fb8', 'f4-left': '#ffd25e', 'f4-right': '#7f70ff' };
    m.tracks = {};
    for (const [id, t] of Object.entries(TRACKS)) {
      const pts = trackXYZ(id).map(([x, y, z]) => [x, y - 0.24, z]);
      m.tracks[id] = tube(pts, 0.1, trackColor[id]);
      // the brackets holding it to the board
      for (const [x, y, z] of pts.filter((_, i) => i % 2 === 1)) tube([[ROOM.x0 + 0.25, y, z], [x, y, z]], 0.05, '#ffffff', root, 2);
    }
    // nobody walks in among the tracks, cups and levers: you work the levers from the room's side
    blocker([ROOM.x0, 0, -2.75], [-15.55, 6.8, 5.75]);
    // the flippers: paddles that tip left (south) or right (north)
    for (const [i, f] of ['f1', 'f2', 'f3', 'f4'].entries()) {
      const [z, y] = FLIPPER_AT[f];
      const g = add(new THREE.Group()); g.position.set(FLIPPER_X, y, z);
      ball(0.2, '#7f70ff', [0, 0, 0], null, g);
      rod([ROOM.x0 + 0.22, y, z], [FLIPPER_X, y, z], 0.07, '#ffffff'); // the peg it turns on
      const paddle = slab([-0.06, -0.05, -0.05], [0.06, 0.05, 0.75], '#ff6f96', { r: 0.04, parent: g, collider: false });
      paddle.position.z = 0.35;
      m.flippers.push(g);
      write; void i;
      // its lever down on the floor, with a number and arrows
      const lever = add(new THREE.Group()); lever.position.set(RUN_LEVER_X, 0, RUN_LEVER_Z[i]);
      slab([-0.4, 0, -0.45], [0.4, 0.35, 0.45], '#7f70ff', { r: 0.15, parent: lever, collider: false });
      const arm = add(new THREE.Group(), lever); arm.position.y = 0.3;
      mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.4, 8), '#ffffff', [0, 0.7, 0], [0, 0, 0], arm);
      ball(0.22, '#ff6f96', [0, 1.45, 0], null, arm);
      const sign = sheet(0.9, 0.6, [0.4, 2.2, 0], [0, Math.PI / 2, 0], (g2, w, h, right = false) => {
        g2.fillStyle = '#fff6ec'; g2.beginPath(); g2.roundRect(0, 0, w, h, 18); g2.fill();
        write(g2, String(i + 1), w / 2, h * 0.42, { size: 52, weight: 700, align: 'center', base: 'middle', color: PAL.grape });
        write(g2, right ? '▶' : '◀', right ? w * 0.85 : w * 0.15, h * 0.45, { size: 44, weight: 700, align: 'center', base: 'middle', color: PAL.berry });
      }, { parent: lever, ppm: 220 });
      rod([0.34, 0.2, 0], [0.34, 2.4, 0], 0.045, '#ffffff', lever); // the sign's post, in front of the lever's throw
      blocker([RUN_LEVER_X - 0.18, 0, RUN_LEVER_Z[i] - 0.18], [RUN_LEVER_X + 0.18, 1.7, RUN_LEVER_Z[i] + 0.18]);
      m.levers.push({ group: lever, arm, sign });
      touch(add(new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.5, 1.0), HIDDEN), lever), 'flipper', { n: i }).position.y = 1.25;
      tube([[FLIPPER_X, y - 0.18, z], [RUN_LEVER_X - 0.2, 0.3, RUN_LEVER_Z[i]]], 0.015, '#ffffff', root, 2);
    }
    // the bells, hanging over the tracks, each with its picture
    for (const [bell, [z, y]] of Object.entries(BELL_AT)) {
      const g = add(new THREE.Group()); g.position.set(-16.25, y + 0.15, z);
      const b = mesh(new THREE.SphereGeometry(0.26, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), null, [0, 0, 0], [0, 0, 0], g, { mat: new THREE.MeshPhysicalMaterial({ color: '#ffd25e', metalness: 0.4, roughness: 0.3, clearcoat: 0.6, side: THREE.DoubleSide }) });
      const icon = drawing(128, 128, (g2, w, h) => { g2.fillStyle = '#fff6ec'; g2.beginPath(); g2.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2); g2.fill(); bellIcon(g2, w, h, bell); });
      mesh(new THREE.CircleGeometry(0.22, 20), null, [0.36, 0.28, 0], [0, Math.PI / 2, 0], g, { mat: canvasMat(icon), shadow: false });
      tube([[0.0, 0.25, 0], [0.34, 0.25, 0]], 0.035, '#ffffff', g, 2);
      rod([ROOM.x0 + 0.22, y + 0.4, z], [-16.25, y + 0.4, z], 0.035, '#ffffff'); // its peg in the board
      m.bells[bell] = { group: g, bell: b };
    }
    // the catch cups, and the chute down to Run's End
    for (const [z, y] of CUPS.cup) {
      const cup = mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.35, 18, 1, true), '#cdbfff', [-16.3, y - 0.1, z]);
      cup.material = cup.material.clone(); cup.material.side = THREE.DoubleSide;
      mesh(new THREE.CylinderGeometry(0.23, 0.2, 0.05, 18), '#b9a8e8', [-16.3, y - 0.25, z]);
      rod([ROOM.x0 + 0.22, y - 0.18, z], [-16.55, y - 0.18, z], 0.05, '#ffffff');
    }
    sheet(1.5, 0.8, [ROOM.x0 + 0.27, 2.75, 5.5], [0, Math.PI / 2, 0], (g, w, h) => drawNote(g, w, h, { texts: [STORY.runTag], hand: true, size: 30, color: '#fff7c8' }), { ppm: 200 });
    hitBox([ROOM.x0, 2.3, 4.7], [ROOM.x0 + 0.5, 3.2, 6.3], 'run-tag');
    // the test button (the spare marble), on a post at the south end
    const tb = add(new THREE.Group()); tb.position.set(...TEST_BUTTON);
    slab([-0.35, -1.1, -0.5], [0.35, 0.1, 0.5], '#ffd25e', { r: 0.12, parent: tb, collider: false });
    m.testButton = ball(0.26, '#ff6f96', [0.1, 0.2, 0], [1, 0.6, 1], tb);
    sheet(0.88, 0.5, [0.356, -0.42, 0], [0, Math.PI / 2, 0], (g, w, h) => { g.fillStyle = '#fff6ec'; g.beginPath(); g.roundRect(0, 0, w, h, 18); g.fill(); write(g, 'TEST', w / 2, h * 0.42, { size: 38, weight: 700, align: 'center', base: 'middle', color: PAL.berry }); write(g, 'the spare marble', w / 2, h * 0.78, { size: 18, max: w * 0.9, align: 'center', base: 'middle' }); }, { parent: tb, ppm: 200 });
    blocker([TEST_BUTTON[0] - 0.35, 0, TEST_BUTTON[2] - 0.5], [TEST_BUTTON[0] + 0.35, 1.3, TEST_BUTTON[2] + 0.5]);
    hitBox([TEST_BUTTON[0] - 0.5, 0, TEST_BUTTON[2] - 0.5], [TEST_BUTTON[0] + 0.6, 1.8, TEST_BUTTON[2] + 0.5], 'test-run');
    // the marbles: Gran's (for the machine) and the spare (for tests)
    const glass = (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.05, clearcoat: 1, transmission: 0.3, thickness: 0.4, ior: 1.4 });
    m.marble = mesh(new THREE.SphereGeometry(0.2, 24, 16), null, [-14.4, 6.6, -11.0], [0, 0, 0], root, { mat: glass('#ff6f96') });
    m.spare = mesh(new THREE.SphereGeometry(0.2, 24, 16), null, [-16.45, 6.6, -4.5], [0, 0, 0], root, { mat: glass('#7cc4ff') });
    m.spare.visible = false;
  }

  // ---------- The bookshelf and Gran's album ----------
  {
    const B = { x0: ROOM.x0, x1: ROOM.x0 + 2.6, z0: 7.2, z1: 13.6, h: 14.4 };
    slab([B.x0, 0, B.z0], [B.x1, B.h, B.z0 + 0.3], '#ffffff', { r: 0.12 });
    slab([B.x0, 0, B.z1 - 0.3], [B.x1, B.h, B.z1], '#ffffff', { r: 0.12 });
    deco([B.x0, 0.02, B.z0 + 0.03], [B.x0 + 0.2, B.h - 0.02, B.z1 - 0.03], '#ffe6ee', { r: 0.05 });
    for (const y of [0, 3.6, 7.2, 10.8, 14.1]) slab([B.x0, y, B.z0 + 0.02], [B.x1 - 0.02, y + 0.3, B.z1 - 0.02], '#ffffff', { r: 0.1 });
    // books in candy colors, some leaning
    const rr = (i) => ((i * 9301 + 49297) % 233280) / 233280;
    let n = 0, book = 0;
    for (const y of [3.9, 7.5, 11.1]) {
      let z = B.z0 + 0.4;
      while (z < B.z1 - 0.7) {
        const w = 0.35 + rr(n++) * 0.35, hgt = 2.0 + rr(n++) * 1.1;
        const c = ['#ff8fb8', '#7cc4ff', '#77d9ac', '#ffd25e', '#cdbfff', '#ffb38a'][(book++ * 5 + Math.floor(y)) % 6];
        const b = deco([B.x0 + 0.4, y, z], [B.x1 - 0.15, y + hgt, z + w], c, { r: 0.06 });
        const lean = rr(n++) < 0.12 && z + w + 0.4 < B.z1 - 0.3; // a leaning one gets the room it needs
        if (lean) { b.rotation.x = 0.12; b.position.z += 0.16; }
        z += w + (lean ? 0.36 : 0.04);
      }
    }
    // the bottom shelf: the album lying flat on a pile, a box of crayons
    deco([B.x0 + 0.4, 0.3, 8.0], [B.x1 - 0.2, 1.0, 10.6], '#ffd25e', { r: 0.1 });
    const cover = drawing(512, 512, drawAlbumCover);
    cover.center.set(0.5, 0.5); cover.rotation = Math.PI / 2; // its title faces whoever stands at the shelf
    const album = slab([B.x0 + 0.5, 1.0, 8.2], [B.x1 - 0.3, 1.4, 10.4], null, { r: 0.1, collider: false, mat: [clayMat('#5a4be0'), clayMat('#5a4be0'), canvasMat(cover), clayMat('#5a4be0'), clayMat('#5a4be0'), clayMat('#5a4be0')] });
    album.material = [clayMat('#5a4be0'), clayMat('#5a4be0'), canvasMat(cover), clayMat('#fff6ec'), clayMat('#fff6ec'), clayMat('#fff6ec')];
    touch(album, 'album');
    hitBox([B.x0 + 0.3, 0.3, 7.8], [B.x1 + 0.3, 2.2, 10.8], 'album');
    slab([B.x0 + 0.4, 0.3, 11.2], [B.x1 - 0.3, 1.6, 13.0], '#ff6f96', { r: 0.12 });
    blocker([B.x0 + 0.4, 0.3, 8.0], [B.x1 - 0.2, 1.4, 10.6]); // the pile with the album on it
  }

  // ---------- The rug and the railway ----------
  {
    // a braided rag rug: rings of rolled clay
    const ringColors = ['#ffb8c9', '#fff3a8', '#bfe8d2', '#cde3ff', '#e5dcff'];
    for (let i = 0; i < 13; i++) {
      const r = 1 + i * 0.72;
      const ring = mesh(new THREE.TorusGeometry(r, 0.36, 8, Math.round(40 + r * 8)), ringColors[i % 5], [-2.6, 0.08, 1.2], [Math.PI / 2, 0, 0]);
      ring.scale.z = 0.3; ring.castShadow = false;
    }
    ball(0.72, ringColors[4], [-2.6, 0.06, 1.2], [1, 0.17, 1]).castShadow = false; // the braid's middle
    const railMat = clayMat('#cdbfff', { gloss: 0.3 }), sleeperMat = clayMat('#c4844a');
    const lineCurve = (pts) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, RAIL_Y, z)), false, 'centripetal');
    m.lines = {};
    for (const [id, pts] of Object.entries(LINES)) {
      const curve = lineCurve(pts);
      m.lines[id] = curve;
      const len = curve.getLength();
      for (const s of [-0.36, 0.36]) {
        const railPts = curve.getSpacedPoints(Math.ceil(len * 3)).map((p, i, all) => {
          const t = all[Math.min(i + 1, all.length - 1)].clone().sub(all[Math.max(0, i - 1)]).normalize();
          return [p.x - t.z * s, RAIL_Y, p.z + t.x * s];
        });
        tube(railPts, 0.07, null, root, Math.ceil(len * 3)).material = railMat;
      }
      const sleepers = Math.floor(len / 0.6);
      for (let i = 0; i <= sleepers; i++) {
        const p = curve.getPointAt(i / sleepers), t = curve.getTangentAt(i / sleepers);
        const sl = mesh(new RoundedBoxGeometry(0.24, 0.14, 1.1, 2, 0.05), null, [p.x, 0.2, p.z], [0, Math.atan2(-t.z, t.x), 0], root, { mat: sleeperMat });
        sl.castShadow = false;
      }
    }
    // the points: a lever and a sign each
    for (const [k, [x, z]] of Object.entries(POINT_LEVERS)) {
      const g = add(new THREE.Group()); g.position.set(x, 0, z);
      slab([-0.45, 0, -0.45], [0.45, 0.35, 0.45], '#ff6f96', { r: 0.15, parent: g, collider: false });
      const arm = add(new THREE.Group(), g); arm.position.y = 0.3;
      mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.3, 8), '#ffffff', [0, 0.65, 0], [0, 0, 0], arm);
      ball(0.22, '#ffd25e', [0, 1.35, 0], null, arm);
      const sign = sheet(1.6, 0.7, [0, 2.25, -0.25], [0, 0, 0], (g2, w, h, to = '') => {
        g2.fillStyle = '#fff6ec'; g2.beginPath(); g2.roundRect(0, 0, w, h, 20); g2.fill();
        write(g2, k === 'p1' ? 'POINTS 1' : 'POINTS 2', w / 2, h * 0.3, { size: 30, weight: 700, align: 'center', base: 'middle', color: PAL.grape });
        write(g2, to ? `→ ${to}` : '', w / 2, h * 0.72, { size: 34, weight: 600, align: 'center', base: 'middle', color: PAL.berry, max: w * 0.9 });
      }, { parent: g, ppm: 200 });
      sheet(1.6, 0.7, [0, 2.25, -0.37], [0, Math.PI, 0], (g2, w, h) => { g2.fillStyle = '#fff6ec'; g2.beginPath(); g2.roundRect(0, 0, w, h, 20); g2.fill(); write(g2, k === 'p1' ? 'POINTS 1' : 'POINTS 2', w / 2, h / 2, { size: 34, weight: 700, align: 'center', base: 'middle', color: PAL.grape }); }, { parent: g, ppm: 120 });
      for (const s of [-0.3, 0.3]) rod([s, 0.2, -0.31], [s, 2.45, -0.31], 0.045, '#ffffff', g); // the sign's posts, behind the lever's throw
      blocker([x - 0.45, 0, z - 0.45], [x + 0.45, 0.35, z + 0.45]);
      blocker([x - 0.8, 0.35, z - 0.2], [x + 0.8, 1.75, z + 0.2]);
      blocker([x - 0.8, 1.75, z - 0.42], [x + 0.8, 2.6, z - 0.2]);
      blocker([x - 0.35, 0.35, z - 0.37], [x + 0.35, 1.75, z - 0.2]); // the lever's throw and the sign
      // the switch blade at the junction
      const [jx, jz] = POINTS_AT[k];
      const blade = mesh(new RoundedBoxGeometry(1.4, 0.1, 0.22, 2, 0.04), '#ff6f96', [jx, RAIL_Y + 0.05, jz], [0, 0, 0]);
      m.points[k] = { group: g, arm, sign, blade };
      touch(add(new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.8, 1.1), HIDDEN), g), 'points', { points: k }).position.y = 1.4;
    }
    // the lamp posts that mark the stretches
    for (const [x, z, y = 0] of LAMP_POSTS) {
      const g = add(new THREE.Group()); g.position.set(x, y, z);
      mesh(new THREE.CylinderGeometry(0.2, 0.3, 0.3, 12), '#7f70ff', [0, 0.15, 0], [0, 0, 0], g);
      mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.6, 8), '#7f70ff', [0, 1.4, 0], [0, 0, 0], g);
      const head = mesh(new THREE.SphereGeometry(0.28, 16, 10), null, [0, 2.85, 0], [0, 0, 0], g, { mat: new THREE.MeshStandardMaterial({ color: '#fff0b0', emissive: '#ffd25e', emissiveIntensity: 1.2 }) });
      mesh(new THREE.ConeGeometry(0.34, 0.3, 12), '#7f70ff', [0, 3.2, 0], [0, 0, 0], g);
      m.posts.push(head);
      blocker([x - 0.28, y, z - 0.28], [x + 0.28, y + 3.35, z + 0.28]);
    }
    // the tunnel's hill (Biscuit the toy dog asleep inside), the bridge and its river
    const HILL = { x: -5.24, z: -5.6, rx: 3.4, rz: 2.3, h: 3.2 };
    // the two mouths, [x, z] and the way in; each opens a hollow this deep, high enough for the engine
    const MOUTHS = [[-7.95, -4.2, 0.7, -0.72], [-2.6, -4.65, -0.7, -0.72]], DEEP = 2.3, HALF = 0.9, SIDE = 1.75;
    const hillGeo = handmade(new THREE.SphereGeometry(1, 96, 40, 0, Math.PI * 2, 0, Math.PI / 2), 0.03, 2.6, 3);
    hillGeo.scale(HILL.rx, HILL.h, HILL.rz);
    {
      // cut the hill's skin away where the hollows are
      const ps = hillGeo.attributes.position, ix = [...hillGeo.index.array], keep = [];
      for (let i = 0; i < ix.length; i += 3) {
        const mid = [0, 1, 2].map((k) => (ps.getComponent(ix[i], k) + ps.getComponent(ix[i + 1], k) + ps.getComponent(ix[i + 2], k)) / 3);
        const inside = MOUTHS.some(([mx, mz, dx, dz]) => { const x = mid[0] + HILL.x - mx, z = mid[2] + HILL.z - mz, along = x * dx + z * dz, off = Math.abs(x * dz - z * dx); return along > -0.6 && along < DEEP + 0.02 && off < HALF + 0.08 && mid[1] < SIDE + Math.sqrt(Math.max(0, (HALF + 0.08) ** 2 - off * off)); });
        if (!inside) keep.push(ix[i], ix[i + 1], ix[i + 2]);
      }
      hillGeo.setIndex(keep); hillGeo.computeVertexNormals();
    }
    mesh(hillGeo, '#9fdcb4', [HILL.x, 0, HILL.z]);
    const arch = (half, side) => { const s = new THREE.Shape(); s.moveTo(-half, 0); s.lineTo(half, 0); s.lineTo(half, side); s.absarc(0, side, half, 0, Math.PI, false); s.lineTo(-half, 0); return s; };
    for (const [mx, mz, dx, dz] of MOUTHS) {
      const g = add(new THREE.Group()); g.position.set(mx, 0, mz); g.rotation.y = Math.atan2(dx, dz); // its +z runs into the hill
      const ringOf = (out, depth, bevel) => { const s = arch(HALF + out, SIDE); s.holes.push(arch(HALF, SIDE)); return new THREE.ExtrudeGeometry(s, { depth, curveSegments: 20, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 }); };
      mesh(ringOf(0.16, DEEP, 0), '#8fcaa4', [0, 0, 0.1], [0, 0, 0], g); // the vault
      mesh(ringOf(0.2, 0.24, 0.05), '#ffffff', [0, 0, -0.06], [0, 0, 0], g); // the stone arch
      mesh(new THREE.ShapeGeometry(arch(HALF + 0.05, SIDE), 20), null, [0, 0, DEEP + 0.05], [0, Math.PI, 0], g, { mat: new THREE.MeshBasicMaterial({ color: '#2e2140' }), shadow: false }); // the dark further in
      // solid: the vault and its mouth
      for (let a = 0.12; a < DEEP; a += 0.3) for (let b = -1; b <= 1; b += 0.4) { const x = mx + dx * a + dz * b, z = mz + dz * a - dx * b; blocker([x - 0.17, 0, z - 0.17], [x + 0.17, Math.abs(b) > 0.7 ? 2.3 : 2.8, z + 0.17]); }
    }
    // the hill is solid all through (the tunnel is the train's), in steps that follow its slope
    for (let i = 0; i < 10; i++) { const k = Math.sqrt(1 - ((i + 0.3) / 10) ** 2); round(HILL.x, HILL.z, HILL.rx * k, HILL.rz * k, i * HILL.h / 10, (i + 1) * HILL.h / 10, 5); }
    const dog = add(new THREE.Group()); dog.position.set(-6.62, 0.02, -5.52); dog.rotation.y = Math.PI + 0.8; // just inside the west mouth, facing out
    ball(0.5, '#e2a66b', [0, 0.4, 0], [1.4, 0.75, 0.9], dog);
    ball(0.34, '#e2a66b', [0.62, 0.5, 0.1], null, dog);
    ball(0.18, '#8a5a44', [0.62, 0.62, 0.38], [1, 1.6, 0.5], dog);
    ball(0.18, '#8a5a44', [0.62, 0.62, -0.18], [1, 1.6, 0.5], dog);
    ball(0.07, '#3d2b4f', [0.95, 0.48, 0.1], null, dog);
    m.dog = dog;
    // the river: a winding ribbon of blue lying on the rug, with a few white ripples
    {
      const bank = (s) => Array.from({ length: 25 }, (_, i) => { const z = -2.75 + (i / 24) * 6.6; return S([-5.2 + Math.sin(z * 1.3) * 0.22 + s * (0.62 + Math.sin(z * 2.1) * 0.08) * Math.sqrt(Math.max(0, 1 - Math.max(0, Math.abs(i - 12) / 12 - 0.84) ** 2 / 0.0256)), -z]); });
      const water = mesh(new THREE.ExtrudeGeometry(new THREE.Shape([...bank(-1), ...bank(1).reverse()]), { depth: 0.03, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.02, bevelSegments: 2 }), '#7cc4ff', [0, 0.19, 0], [-Math.PI / 2, 0, 0]);
      water.castShadow = false;
      for (const [x, z] of [[-5.05, 0.5], [-5.3, 1.3], [-5.25, 2.2], [-5.0, 3.1], [-5.3, -2.5]]) tube([[x - 0.22, 0.245, z], [x - 0.08, 0.245, z + 0.07], [x + 0.08, 0.245, z - 0.05], [x + 0.22, 0.245, z + 0.02]], 0.02, '#ffffff', root, 10);
    }
    // the bridge: a low deck under the rails, with an arched parapet on either side
    slab([-6.3, 0.03, -2.15], [-4.1, 0.25, -0.3], '#ffb38a', { r: 0.06 });
    for (const z of [-2.2, -0.25]) {
      mesh(new THREE.TorusGeometry(1.3, 0.16, 10, 24, Math.PI), '#ffb38a', [-5.2, -0.55, z]);
      blocker([-6.05, 0, z - 0.16], [-4.35, 0.62, z + 0.16]);
      blocker([-5.8, 0, z - 0.16], [-4.6, 0.88, z + 0.16]);
    }
    // the lighthouse, the station at Run's End, the Toy Box and its buffers
    const lh = add(new THREE.Group()); lh.position.set(1.4, 0, -5.8);
    for (let i = 0; i < 5; i++) mesh(new THREE.CylinderGeometry(0.62 - i * 0.06, 0.68 - i * 0.06, 0.8, 20), i % 2 ? '#ff6f96' : '#ffffff', [0, 0.4 + i * 0.8, 0], [0, 0, 0], lh);
    m.lighthouseLamp = mesh(new THREE.SphereGeometry(0.42, 16, 10), null, [0, 4.4, 0], [0, 0, 0], lh, { mat: new THREE.MeshStandardMaterial({ color: '#fff3b0', emissive: '#ffd25e', emissiveIntensity: 1.6 }) });
    mesh(new THREE.ConeGeometry(0.55, 0.6, 16), '#7f70ff', [0, 5.0, 0], [0, 0, 0], lh);
    blocker([0.8, 0, -6.4], [2.0, 5.2, -5.2]);
    slab([-16.9, 0, -5.0], [-12.6, 0.4, -4.2], '#ffd2e0', { r: 0.15 });
    // its sign: a board on two posts, lettered on both sides
    deco([-15.3, 1.2, -4.61], [-13.1, 1.95, -4.49], '#7f70ff', { r: 0.05 });
    for (const s of [1, -1]) sheet(2.0, 0.6, [-14.2, 1.575, -4.55 + s * 0.065], [0, s > 0 ? 0 : Math.PI, 0], (g, w, h) => { g.fillStyle = '#7f70ff'; g.fillRect(0, 0, w, h); write(g, 'RUN\'S END', w / 2, h / 2, { size: 40, weight: 700, align: 'center', base: 'middle', color: '#fff6ec' }); }, { ppm: 180 });
    for (const x of [-14.95, -13.45]) { rod([x, 0.3, -4.55], [x, 1.3, -4.55], 0.06, '#ffffff'); blocker([x - 0.1, 0.4, -4.65], [x + 0.1, 1.3, -4.45]); }
    blocker([-15.3, 1.2, -4.62], [-13.1, 1.95, -4.48]);
    const buffer = (x, z, rot) => { const g = add(new THREE.Group()); g.position.set(x, 0, z); g.rotation.y = rot; slab([-0.7, 0, -0.2], [0.7, 0.8, 0.2], '#ff6f96', { r: 0.15, parent: g, collider: false }); for (const s of [-0.4, 0.4]) ball(0.18, '#ffd25e', [s, 0.6, 0.25], null, g); };
    blocker([-16.95, 0, -4.1], [-16.3, 0.8, -2.7]);
    blocker([4.9, 0, -7.3], [6.3, 0.8, -6.65]);
    blocker([10.1, 0, 9.5], [11.5, 0.8, 10.15]);
    buffer(-16.75, -3.4, Math.PI / 2);
    buffer(5.6, -7.1, 0);
    buffer(10.8, 9.95, Math.PI);
    // the toy box: an open crate of toys
    slab([3.6, 0, -10.8], [8.2, 2.8, -8.0], '#7cc4ff', { r: 0.25 });
    // (its lid stands open behind it, leaning back on its hinge; the toys lie in the shade inside)
    const toyLid = add(new THREE.Group()); toyLid.position.set(5.9, 2.7, -10.72); toyLid.rotation.x = -0.22;
    deco([-2.35, 0, -0.28], [2.35, 2.0, 0], '#5aa8e8', { r: 0.12, parent: toyLid });
    deco([-2.0, 0.3, -0.05], [2.0, 1.7, 0.03], '#7cc4ff', { r: 0.03, parent: toyLid });
    for (const x of [4.6, 7.2]) mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.6, 12), '#ffd25e', [x, 2.8, -10.68], [0, 0, Math.PI / 2]);
    blocker([3.55, 2.6, -11.5], [8.25, 4.7, -10.7]);
    deco([3.95, 2.7, -10.4], [7.85, 2.812, -8.35], '#3f86c4', { r: 0.02 });
    for (let i = 0; i < 6; i++) blocker([4.05 + i * 0.7, 2.8, -9.65 + (i % 2) * 0.5], [4.55 + i * 0.7, 3.14, -9.15 + (i % 2) * 0.5]);
    for (let i = 0; i < 6; i++) ball(0.4, ['#ff6f96', '#ffd25e', '#77d9ac', '#cdbfff', '#ffb38a', '#ffffff'][i], [4.3 + i * 0.7, 2.9, -9.4 + (i % 2) * 0.5]);
    sheet(2.4, 0.9, [5.9, 1.5, -7.98], [0, 0, 0], (g, w, h) => { g.fillStyle = '#fff6ec'; g.beginPath(); g.roundRect(0, 0, w, h, 24); g.fill(); write(g, 'TOY BOX', w / 2, h / 2, { size: 46, weight: 700, align: 'center', base: 'middle', color: PAL.grape }); }, { ppm: 160 });
    // the Night Mail: the engine and its wagon at Run's End
    m.engine = add(new THREE.Group()); m.engine.userData.noDrop = true; m.engine.position.set(ENGINE_AT[0], RAIL_Y, ENGINE_AT[1]);
    slab([-1.0, 0.15, -0.55], [1.0, 1.15, 0.55], '#ff6f96', { r: 0.25, parent: m.engine, collider: false });
    slab([-1.1, 1.0, -0.6], [-0.1, 2.1, 0.6], '#7f70ff', { r: 0.2, parent: m.engine, collider: false });
    deco([-1.2, 2.1, -0.7], [0.0, 2.3, 0.7], '#5a4be0', { r: 0.08, parent: m.engine });
    mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.8, 14), '#3d2b4f', [0.65, 1.5, 0], [0, 0, 0], m.engine);
    for (const x of [-0.6, 0.6]) for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.14, 18), '#ffd25e', [x, 0.32, s * 0.58], [Math.PI / 2, 0, 0], m.engine);
    ball(0.16, '#fff3b0', [1.02, 0.8, 0], null, m.engine);
    // the key's hole on its side (the sugar key turns in it)
    mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 12), '#3d2b4f', [-0.5, 0.65, -0.57], [Math.PI / 2, 0, 0], m.engine);
    anchor('engine', [ENGINE_AT[0] - 0.5, RAIL_Y + 0.65, ENGINE_AT[1] - 0.72], [Math.PI / 2, 0, 0]);
    touch(add(new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.6, 1.6), HIDDEN), m.engine), 'engine').position.y = 1.1;
    for (const s of [1, -1]) sheet(0.92, 0.42, [0.42, 0.82, s * 0.556], [0, s > 0 ? 0 : Math.PI, 0], (g, w, h) => { g.fillStyle = '#fff6ec'; g.beginPath(); g.roundRect(0, 0, w, h, 16); g.fill(); write(g, 'THE NIGHT MAIL', w / 2, h / 2, { size: 40, weight: 700, align: 'center', base: 'middle', color: PAL.grape, max: w * 0.88 }); }, { parent: m.engine, ppm: 320 });
    m.wagon = add(new THREE.Group()); m.wagon.userData.noDrop = true; m.wagon.position.set(WAGON_AT[0], RAIL_Y, WAGON_AT[1]);
    slab([-0.75, 0.2, -0.5], [0.75, 0.9, 0.5], '#ffd25e', { r: 0.2, parent: m.wagon, collider: false });
    for (const x of [-0.45, 0.45]) for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 16), '#7f70ff', [x, 0.25, s * 0.52], [Math.PI / 2, 0, 0], m.wagon);
    // the coupling between them
    deco([0.6, 0.38, -0.08], [1.14, 0.5, 0.08], '#3d2b4f', { r: 0.05, parent: m.wagon });
    ball(0.11, '#3d2b4f', [-1.08, 0.44, 0], null, m.engine);
    // solid where they stand; not while they run (client.js)
    const ride = (g, w, h, d) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), HIDDEN); o.position.y = h / 2 - RAIL_Y; o.userData.collider = true; o.raycast = () => {}; g.add(o); return o; };
    m.trainBlock = ride(m.engine, 2.2, 2.5, 1.2);
    m.wagonBlock = ride(m.wagon, 1.5, 1.22, 1.05);
    blocker([-12.1, 0, -2.22], [-11.9, 1.3, -2.02]);
    blocker([-12.7, 1.2, -2.2], [-11.3, 2.15, -2.0]); // its tag
    blocker([-10.8, 0, -2.4], [-10.0, 0.35, -1.6]); // the test lever, and its sign
    blocker([-10.72, 0.35, -2.37], [-9.85, 1.75, -1.8]);
    blocker([-11.05, 1.75, -2.4], [-9.75, 2.4, -2.2]);
    // the engine's tag on a post beside it
    sheet(1.4, 0.9, [-12.0, 1.7, -2.1], [0, 0, 0], (g, w, h) => drawNote(g, w, h, { texts: [STORY.engineTag], hand: true, size: 24, color: '#fff7c8' }), { ppm: 220 });
    mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.0, 10), '#ffffff', [-12.0, 1.0, -2.17]);
    hitBox([-12.75, 1.2, -2.3], [-11.25, 2.2, -1.95], 'engine-tag');
    // the wind-up handle and the test lever beside the engine
    const tl = add(new THREE.Group()); tl.position.set(-10.4, 0, -2.0);
    slab([-0.4, 0, -0.4], [0.4, 0.35, 0.4], '#77d9ac', { r: 0.15, parent: tl, collider: false });
    const tlArm = add(new THREE.Group(), tl); tlArm.position.y = 0.3; tlArm.rotation.z = -0.3;
    mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 10), '#ffffff', [0, 0.6, 0], [0, 0, 0], tlArm);
    ball(0.22, '#77d9ac', [0, 1.25, 0], null, tlArm);
    // its sign on two posts behind the lever
    for (const s of [-0.28, 0.28]) rod([s, 0.2, -0.3], [s, 2.25, -0.3], 0.045, '#ffffff', tl);
    for (const s of [1, -1]) sheet(1.3, 0.55, [0, 2.1, -0.3 + s * 0.055], [0, s > 0 ? 0 : Math.PI, 0], (g, w, h) => { g.fillStyle = '#fff6ec'; g.beginPath(); g.roundRect(0, 0, w, h, 16); g.fill(); write(g, 'TEST RUN', w / 2, h / 2, { size: 34, weight: 700, align: 'center', base: 'middle', color: '#2f8f64' }); }, { parent: tl, ppm: 200 });
    touch(add(new THREE.Mesh(new THREE.BoxGeometry(1, 2.4, 1), HIDDEN), tl), 'test-train').position.y = 1.2;
  }

  // ---------- Gull Cottage, the dolls' house ----------
  {
    const C = COTTAGE;
    const wallC = '#fff3e4', trim = '#ff8fb8';
    // floors (ground, first, attic) with the stair hole to the attic
    slab([C.x0 - 0.1, 0, C.z0], [C.x1 + 0.1, C.ground, C.z1], '#e2a66b', { r: 0.08 });
    slab([C.x0, C.first - 0.2, C.z0], [C.x1, C.first, C.z1], '#ffd2e0', { r: 0.06 });
    slab([C.x0, C.attic - 0.2, C.z0], [0.4, C.attic, C.z1], '#ffd2e0', { r: 0.04 });
    slab([4.62, C.attic - 0.2, C.z0], [C.x1, C.attic, C.z1], '#ffd2e0', { r: 0.04 });
    slab([0.4, C.attic - 0.2, C.z0], [4.62, C.attic, 12.8], '#ffd2e0', { r: 0.04 });
    // front edges: rolled trims so the open front reads as a dolls' house cut open
    for (const y of [C.ground, C.first, C.attic]) tube([[C.x0, y, C.z0], [C.x1, y, C.z0]], 0.1, trim, root, 4);
    // the west wall (the bedroom's side door at z 10.4..11.6), the east wall (the kitchen's back door)
    slab([C.x0 - 0.25, 0, C.z0], [C.x0, C.first + 0.3, C.z1], wallC);
    slab([C.x0 - 0.25, C.first + 0.3, C.z0], [C.x0, C.eaves, 10.4], wallC);
    slab([C.x0 - 0.25, C.first + 0.3, 11.6], [C.x0, C.eaves, C.z1], wallC);
    slab([C.x0 - 0.25, C.first + 2.6, 10.4], [C.x0, C.eaves, 11.6], wallC);
    slab([C.x1, 0, C.z0], [C.x1 + 0.25, C.eaves, 12.4], wallC);
    slab([C.x1, 0, 13.6], [C.x1 + 0.25, C.eaves, C.z1], wallC);
    slab([C.x1, 2.6, 12.4], [C.x1 + 0.25, C.eaves, 13.6], wallC);
    // the parlor/kitchen wall, with an archway at the front
    slab([3.9, C.ground, 11.2], [4.1, C.first - 0.2, C.z1], '#ffe6ee');
    // gables and the roof (a ceiling collider keeps heads inside the attic)
    const gable = new THREE.Shape([S([C.z0, C.eaves]), S([C.z1, C.eaves]), S([(C.z0 + C.z1) / 2, C.ridge])]);
    for (const x of [C.x0 - 0.25, C.x1]) {
      const geo = new THREE.ExtrudeGeometry(gable, { depth: 0.25, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 });
      mesh(geo, wallC, [x + 0.25, 0, 0], [0, -Math.PI / 2, 0]).scale.set(1, 1, 1);
    }
    const roofLen = Math.hypot((C.z1 - C.z0) / 2 + 0.6, C.ridge - C.eaves);
    const roofAng = Math.atan2(C.ridge - C.eaves, (C.z1 - C.z0) / 2 + 0.6);
    for (const s of [-1, 1]) {
      const r = mesh(new RoundedBoxGeometry(C.x1 - C.x0 + 1.2, 0.3, roofLen, 3, 0.12), '#ff8fb8', [(C.x0 + C.x1) / 2, (C.eaves + C.ridge) / 2 + 0.15, (C.z0 + C.z1) / 2 + s * (roofLen / 2) * Math.cos(roofAng)], [s * roofAng, 0, 0]);
      r.material = clayMat('#ff8fb8', { repeat: 3 });
      // scalloped tiles along the eaves
      for (let x = C.x0 - 0.4; x <= C.x1 + 0.4; x += 0.6) ball(0.32, '#ff6f96', [x, C.eaves + 0.05, (C.z0 + C.z1) / 2 + s * ((C.z1 - C.z0) / 2 + 0.55)], [1, 0.5, 0.6]);
    }
    tube([[C.x0 - 0.5, C.ridge + 0.2, (C.z0 + C.z1) / 2], [C.x1 + 0.5, C.ridge + 0.2, (C.z0 + C.z1) / 2]], 0.24, '#ff6f96', root, 4); // the ridge's rolled cap
    blocker([C.x0, C.eaves - 0.1, C.z0 - 0.5], [C.x1, C.eaves + 0.3, C.z1]);
    // the chimney (the marble goes down it) and the gull's perch on the front eave
    slab([6.7, C.eaves - 0.9, 12.0], [7.7, C.ridge + 1.2, 12.8], '#ff9a6b', { r: 0.1, collider: false });
    // (in the attic it stands on the floor, with an open hearth the marble rolls out of)
    for (const x of [6.7, 7.5]) deco([x, C.attic, 12.0], [x + 0.2, C.eaves - 0.8, 12.8], '#ff9a6b', { r: 0.04 });
    deco([6.85, C.attic, 12.66], [7.55, C.eaves - 0.8, 12.78], '#3d2b4f', { r: 0.01 });
    blocker([6.7, C.attic, 12.0], [7.7, C.eaves, 12.8]);
    mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.04, 20), '#3d2b4f', [7.2, C.ridge + 1.4, 12.4]);
    deco([6.6, C.ridge + 1.1, 11.9], [7.8, C.ridge + 1.4, 12.9], '#e07a50', { r: 0.1 });
    m.perch = add(new THREE.Group()); m.perch.position.set(PERCH[0], PERCH[1] - 0.25, PERCH[2]);
    mesh(new THREE.CylinderGeometry(0.35, 0.4, 0.25, 16), '#ffd25e', [0, 0.12, 0], [0, 0, 0], m.perch);
    // it stands out in front of the eave on two brackets, clear of the roof
    for (const s of [-0.2, 0.2]) rod([s, 0.06, 0.1], [s, 0.02, 0.85], 0.08, '#ffd25e', m.perch);
    anchor('perch', [PERCH[0], PERCH[1], PERCH[2]], [0, -Math.PI / 2, 0]);
    hitBox([PERCH[0] - 0.8, PERCH[1] - 0.8, PERCH[2] - 0.6], [PERCH[0] + 0.8, PERCH[1] + 1.0, PERCH[2] + 0.8], 'perch');
    // the sign over the front
    deco([1.15, 9.86, 9.06], [4.85, 10.94, 9.2], '#ff6f96', { r: 0.06 });
    for (const x of [1.8, 4.2]) { rod([x, 9.3, 9.13], [x, 10.0, 9.13], 0.08, '#ffffff'); rod([x, 10.5, 9.18], [x, 10.15, 10.1], 0.05, '#ffffff'); }
    sheet(3.5, 0.94, [3.0, C.ridge - 0.6, 9.05], [0, Math.PI, 0], (g, w, h) => { g.fillStyle = '#fff6ec'; g.beginPath(); g.roundRect(0, 0, w, h, 26); g.fill(); write(g, 'GULL COTTAGE', w / 2, h / 2, { size: 58, weight: 700, align: 'center', base: 'middle', color: PAL.berry }); }, { ppm: 140 });
    m.houseSign = sheet(2.2, 1.0, [-0.6, 2.1, 8.6], [0, Math.PI, 0], (g, w, h) => drawNote(g, w, h, { texts: [STORY.cottageSign], hand: true, size: 30, color: '#fff7c8' }), { ppm: 200 });
    mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.3, 10), '#ffffff', [-0.6, 1.15, 8.69]);
    blocker([-0.7, 0, 8.55], [-0.5, 2.6, 8.75]);
    blocker([-1.7, 1.6, 8.52], [0.5, 2.6, 8.72]);
    hitBox([-1.6, 0, 8.2], [0.4, 3.0, 9.0], 'cottage-sign');
    // painted windows inside on the back wall, a fireplace upstairs, a range in the kitchen
    for (const [x, y] of [[1.6, C.ground + 1.0], [5.8, C.ground + 1.0], [1.6, C.first + 1.0], [5.8, C.first + 1.0]]) {
      deco([x - 0.8, y, C.z1 - 0.12], [x + 0.8, y + 1.3, C.z1 - 0.02], '#bfe3ff', { r: 0.1, shadow: false });
      tube([[x - 0.85, y + 0.65, C.z1 - 0.15], [x + 0.85, y + 0.65, C.z1 - 0.15]], 0.06, '#ffffff', root, 2);
      deco([x - 0.9, y + 1.25, C.z1 - 0.3], [x + 0.9, y + 1.45, C.z1 - 0.05], '#ffffff', { r: 0.06 });
    }
    deco([-0.04, C.attic + 0.68, 10.68], [0.08, C.attic + 2.02, 12.02], '#ffffff', { r: 0.03 });
    deco([0.02, C.attic + 0.8, 10.8], [0.1, C.attic + 1.9, 11.9], '#bfe3ff', { r: 0.02, shadow: false });
    tube([[0.1, C.attic + 1.35, 10.8], [0.1, C.attic + 1.35, 11.9]], 0.045, '#ffffff', root, 2);
    tube([[0.1, C.attic + 0.8, 11.35], [0.1, C.attic + 1.9, 11.35]], 0.045, '#ffffff', root, 2); // the attic's gable window
    // the fireplace: a brick surround, a mantel, and a little fire on its logs in the dark opening
    slab([7.36, C.first, 10.9], [7.95, C.first + 2.0, 12.3], '#c97b5a', { r: 0.08 });
    deco([7.24, C.first + 1.94, 10.78], [7.95, C.first + 2.14, 12.42], '#ffffff', { r: 0.06 });
    deco([7.31, C.first + 0.06, 11.16], [7.4, C.first + 1.24, 12.04], '#3d2b4f', { r: 0.04 });
    deco([7.24, C.first, 11.06], [7.4, C.first + 0.08, 12.14], '#a9614a', { r: 0.03 });
    for (const [z, r] of [[11.45, 0.25], [11.75, -0.25]]) mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 8), '#8a5a44', [7.29, C.first + 0.16, z], [Math.PI / 2 + r, 0, 0]);
    for (const [z, h, c] of [[11.45, 0.5, '#ff9a4a'], [11.75, 0.56, '#ff9a4a'], [11.6, 0.42, '#ffd25e']]) mesh(new THREE.ConeGeometry(0.13, h, 10), c, [c === '#ffd25e' ? 7.25 : 7.29, C.first + 0.2 + h / 2, z], [0, 0, 0], root, { shadow: false }).scale.x = 0.4;
    // the kitchen range: an oven door with a window and a rail, knobs, two rings
    slab([7.36, C.ground, 9.9], [7.95, C.ground + 1.5, 11.3], '#8f86a8', { r: 0.08 });
    deco([7.3, C.ground + 0.2, 10.08], [7.4, C.ground + 1.0, 11.12], '#b7afca', { r: 0.04 });
    deco([7.27, C.ground + 0.36, 10.28], [7.33, C.ground + 0.78, 10.92], '#3d2b4f', { r: 0.02 });
    tube([[7.24, C.ground + 0.92, 10.2], [7.24, C.ground + 0.92, 11.0]], 0.03, '#ffffff', root, 2);
    for (const z of [10.2, 10.6, 11.0]) ball(0.06, '#ffd25e', [7.34, C.ground + 1.22, z]);
    for (const z of [10.3, 10.9]) mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 14), '#3d2b4f', [7.6, C.ground + 1.53, z]);
    // the parlor: a rug, an armchair, the music box on a little table
    deco([0.6, C.ground, 10.0], [3.4, C.ground + 0.04, 12.8], '#cdbfff', { r: 0.02, shadow: false });
    // (the armchair has a seat, a back and arms; the table a round top on a turned leg)
    deco([0.45, C.ground, 12.62], [1.55, C.ground + 0.5, 13.7], '#ff8fb8', { r: 0.12 });
    deco([0.6, C.ground + 0.42, 12.58], [1.4, C.ground + 0.62, 13.5], '#ffb8c9', { r: 0.09 });
    deco([0.42, C.ground + 0.3, 13.42], [1.58, C.ground + 1.35, 13.78], '#ff8fb8', { r: 0.16 });
    for (const x of [0.36, 1.36]) deco([x, C.ground, 12.58], [x + 0.28, C.ground + 0.82, 13.7], '#ff6f96', { r: 0.12 });
    blocker([0.36, C.ground, 12.58], [1.64, C.ground + 0.82, 13.7]);
    blocker([0.42, C.ground, 13.42], [1.58, C.ground + 1.35, 13.8]);
    mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.12, 28), '#ffd25e', [2.8, C.ground + 0.84, 12.9]);
    mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.76, 14), '#ffe9a8', [2.8, C.ground + 0.4, 12.9]);
    mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.1, 20), '#ffd25e', [2.8, C.ground + 0.05, 12.9]);
    blocker([2.18, C.ground, 12.4], [3.42, C.ground + 0.9, 13.4]);
    m.musicBox = add(new THREE.Group()); m.musicBox.position.set(2.8, C.ground + 0.9, 12.9);
    slab([-0.4, 0, -0.3], [0.4, 0.4, 0.3], '#7f70ff', { r: 0.08, parent: m.musicBox, collider: false });
    m.musicLid = add(new THREE.Group(), m.musicBox); m.musicLid.position.set(0, 0.4, 0.3);
    slab([-0.4, 0, -0.6], [0.4, 0.08, 0], '#9285ff', { r: 0.04, parent: m.musicLid, collider: false });
    m.musicLid.rotation.x = -1.2;
    ball(0.08, '#ffd25e', [0.45, 0.2, 0], null, m.musicBox);
    blocker([2.4, C.ground + 0.9, 12.6], [3.2, C.ground + 1.6, 13.2]);
    hitBox([1.8, C.ground, 12.0], [3.8, C.ground + 2.0, 13.8], 'music-box');
    // the stairs up to the bedroom: toy blocks stacked outside the west wall
    blocks(-1.4, -0.25, 12.8, 14.0, 1.05, 1, 'A', '#ff6f96');
    blocks(-1.4, -0.25, 11.6, 12.8, 2.1, 2, 'B', '#77d9ac');
    blocks(-1.4, -0.25, 10.4, 11.6, 3.15, 3, 'C', '#7cc4ff');
    // the stairs from the bedroom up to the attic, along the back wall
    for (let k = 1; k <= 10; k++) slab([0.4 + (k - 1) * 0.42, C.first, 12.84], [0.4 + k * 0.42, C.first + k * 0.32, 13.97], k % 2 ? '#ffe6ee' : '#ffd2e0', { r: 0.05 });
    // the spots: a little round rug on each, and the trapdoor in each room
    for (const [spot, [x, y, z]] of Object.entries(SPOT_AT)) {
      const mark = mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.04, 28), '#fff3a8', [x, y + 0.02, z], [0, 0, 0]);
      mark.castShadow = false;
      m.spots[spot] = mark;
      hitBox([x - 0.85, y, z - 0.85], [x + 0.85, y + 1.6, z + 0.85], 'spot', { spot });
      anchor(spot, [x, y + 0.05, z]);
    }
    for (const [room, [x, y, z]] of Object.entries({ attic: [4.2, C.attic, 10.0], bedroom: [6.1, C.first, 10.0], kitchen: [7.5, C.ground, 12.2] })) {
      const hinge = add(new THREE.Group()); hinge.userData.noDrop = true; hinge.position.set(x - 0.4, y + 0.03, z);
      deco([0, 0, -0.35], [0.8, 0.06, 0.35], '#c4844a', { r: 0.03, parent: hinge, shadow: false });
      // the dark hole it covers, and its frame in the ceiling below
      deco([x - 0.36, y - 0.03, z - 0.31], [x + 0.36, y + 0.015, z + 0.31], '#2e2140', { r: 0.01, shadow: false });
      if (room !== 'kitchen') deco([x - 0.42, y - 0.24, z - 0.37], [x + 0.42, y - 0.18, z + 0.37], '#c4844a', { r: 0.02, shadow: false });
      // solid while it stands open (client.js)
      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.08, 0.7), HIDDEN);
      flap.position.set(0.4, 0.03, 0); flap.raycast = () => {}; hinge.add(flap);
      hinge.userData.flap = flap;
      m.trapdoors[room] = hinge;
    }
    // the waterwheel east of the cottage: it scoops the marble from the siding and lifts it to the roof
    m.wheel = add(new THREE.Group()); m.wheel.userData.noDrop = true; m.wheel.position.set(WHEEL.x, WHEEL.y, WHEEL.z);
    mesh(new THREE.TorusGeometry(WHEEL.r, 0.16, 10, 64), '#7cc4ff', [0, 0, 0], [0, 0, 0], m.wheel);
    mesh(new THREE.TorusGeometry(WHEEL.r * 0.55, 0.1, 8, 40), '#cde3ff', [0, 0, 0], [0, 0, 0], m.wheel);
    mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.7, 20), '#ffd25e', [0, 0, 0], [Math.PI / 2, 0, 0], m.wheel);
    rod([0, 0, -0.85], [0, 0, 0.85], 0.16, '#ffffff', m.wheel); // the axle, resting in both legs
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      if (i < 5) mesh(new THREE.CylinderGeometry(0.07, 0.07, WHEEL.r * 2, 8), '#ffffff', [0, 0, 0], [0, 0, a + Math.PI / 2], m.wheel); // a spoke right across, cup to cup
      const cup = mesh(new THREE.SphereGeometry(0.32, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), '#ffd25e', [Math.cos(a) * WHEEL.r, Math.sin(a) * WHEEL.r, 0], [0, 0, 0], m.wheel);
      cup.material = clayMat('#ffd25e', { side: THREE.DoubleSide });
      m.wheelCups = m.wheelCups ?? []; m.wheelCups.push(cup);
    }
    for (const dz of [-0.55, 0.55]) {
      const leg = new THREE.Shape([S([-0.36, 0]), S([0.36, 0]), S([0.28, WHEEL.y + 0.3]), S([-0.28, WHEEL.y + 0.3])]);
      mesh(new THREE.ExtrudeGeometry(leg, { depth: 0.22, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }), '#cdbfff', [WHEEL.x, 0, WHEEL.z + dz - 0.11]);
    }
    // the pond the wheel dips into, where the wagon tips the marble
    const pond = mesh(new THREE.CylinderGeometry(1.64, 1.64, 0.6, 40), null, [POND.x, 0.34, POND.z], [0, 0, 0], root, { mat: new THREE.MeshPhysicalMaterial({ color: '#8fd0ff', roughness: 0.32, clearcoat: 0.35, sheen: 0.4 }) });
    pond.castShadow = false;
    tube(Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * Math.PI * 2; return [POND.x + Math.cos(a) * POND.r, 0.72, POND.z + Math.sin(a) * POND.r]; }), 0.15, '#77d9ac', root, 64);
    mesh(new THREE.CylinderGeometry(POND.r + 0.02, POND.r - 0.08, 0.72, 44, 1, true), '#8fe3bd', [POND.x, 0.36, POND.z]); // a round tub
    round(POND.x, POND.z, POND.r + 0.16, POND.r + 0.16, 0, 0.87, 5);
    blocker([WHEEL.x - 0.8, 0, WHEEL.z - 0.75], [WHEEL.x + 0.8, WHEEL.y + 0.4, WHEEL.z + 0.75]);
    // the turning rim, down low: a stepped arc you can't walk through
    for (const [x0, x1] of [[0.8, 1.9], [1.9, 2.8]]) for (const s of [-1, 1]) {
      const low = WHEEL.y - Math.sqrt((WHEEL.r + 0.2) ** 2 - x0 ** 2), xs = [WHEEL.x + s * x0, WHEEL.x + s * x1].sort((a, b) => a - b);
      blocker([xs[0], low, WHEEL.z - 0.3], [xs[1], WHEEL.y + 0.4, WHEEL.z + 0.3]);
    }
    // the chute from the wheel's top to the gull's perch
    tube([[12.3, 9.38, 10.55], [10.0, 9.3, 9.0], [8.2, 9.2, 8.0], [7.6, 9.14, 8.0]], 0.12, '#ff8fb8', root, 32);
    rod([12.6, 5.2, 10.34], [11.9, 9.3, 10.28], 0.1, '#cdbfff'); // (held up by a prop from the wheel's leg)
    // the groove from the kitchen's back door to the chest
    // (a shallow wooden channel: a floor with a raised lip either side, round the pond's west edge)
    {
      const line = new THREE.CatmullRomCurve3(HOUSE_PATH.groove.slice(1).map(([x, , z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
      const pts = line.getSpacedPoints(60), off = (s, y) => pts.map((p, i) => { const t = pts[Math.min(60, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(); return [p.x - t.z * s, y, p.z + t.x * s]; });
      tube(off(0, 0), 0.24, '#c4844a', root, 90).scale.y = 0.25;
      for (const s of [-0.24, 0.24]) tube(off(s, 0.06), 0.05, '#a86a3e', root, 90);
    }
  }

  // ---------- The bed, Juno asleep, the bedside table and the clock ----------
  {
    const B = BED;
    for (const [x, z] of [[B.x0 + 0.4, B.z0 + 0.4], [B.x1 - 0.4, B.z0 + 0.4], [B.x0 + 0.4, B.z1 - 0.4], [B.x1 - 0.4, B.z1 - 0.4]]) slab([x - 0.38, 0, z - 0.4], [x + 0.38, 2.2, z + 0.36], '#ffffff', { r: 0.3 });
    slab([B.x0 + 0.02, 2.0, B.z0], [B.x1, 2.6, B.z1 - 0.03], '#ffffff', { r: 0.2 });
    slab([B.x0 + 0.1, 2.6, B.z0 + 0.4], [B.x1 - 0.1, B.top, B.z1 - 0.1], '#fff6ec', { r: 0.4, repeat: 4 });
    // the headboard: a scalloped clay arch
    slab([B.x0, 0, B.z0], [B.x1, 8.0, B.z0 + 0.4], '#cdbfff', { r: 0.3 });
    for (let x = B.x0 + 0.6; x < B.x1; x += 1.2) ball(0.6, '#b9a8e8', [x, 8.0, B.z0 + 0.2], [1, 0.8, 0.5]);
    slab([B.x0, 0, B.z1 - 0.3], [B.x1, 4.6, B.z1], '#cdbfff', { r: 0.3 });
    // the duvet: a patchwork hill over Juno, folded back at her shoulders
    const patch = drawing(512, 512, (g, w, h) => {
      const cols = ['#ffb8c9', '#fff3a8', '#bfe8d2', '#cde3ff', '#e5dcff', '#ffd8bf'];
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { g.fillStyle = cols[(i + j * 2) % 6]; g.fillRect(i * w / 6, j * h / 6, w / 6, h / 6); g.strokeStyle = 'rgba(255,255,255,0.8)'; g.setLineDash([8, 8]); g.lineWidth = 4; g.strokeRect(i * w / 6 + 6, j * h / 6 + 6, w / 6 - 12, h / 6 - 12); }
    });
    patch.wrapS = patch.wrapT = THREE.RepeatWrapping; patch.repeat.set(1, 2);
    const duvet = new THREE.Mesh(handmade(new RoundedBoxGeometry(6.8, 1.0, 11.2, 4, 0.45), 0.06, 0.8, 2), clayMat('#ffffff', { map: patch, repeat: 3 }));
    duvet.position.set((B.x0 + B.x1) / 2, B.top + 0.25, -4.5); duvet.castShadow = duvet.receiveShadow = true;
    { // the squares folded down over its sides too
      const ps = duvet.geometry.attributes.position, uv = duvet.geometry.attributes.uv;
      const over = (v, half, drop) => v + (Math.abs(v) > half - 0.3 ? Math.sign(v) * drop : 0);
      for (let i = 0; i < ps.count; i++) { const drop = Math.max(0, 0.5 - ps.getY(i)); uv.setXY(i, 0.5 + over(ps.getX(i), 3.4, drop) / 6.8, 0.5 - over(ps.getZ(i), 5.6, drop) / 11.2); }
    }
    add(duvet);
    // you walk on the duvet's top (a step up from the last toy block)
    blocker([B.x0 + 0.1, B.top, -10.1], [B.x1 - 0.1, BED_WALK, 1.1]);
    m.junoBody = mesh(handmade(new THREE.SphereGeometry(1, 32, 20), 0.04, 2, 5), '#fff6ec', [14.2, B.top + 1.2, -5.5], [0, 0, 0]);
    m.junoBody.scale.set(2.3, 1.3, 5.2);
    m.junoBody.material = clayMat('#ffffff', { map: patch, repeat: 2 });
    { // the patchwork laid flat over her from above, matching the duvet's squares (no pinched stripes)
      const ps = m.junoBody.geometry.attributes.position, uv = m.junoBody.geometry.attributes.uv;
      for (let i = 0; i < ps.count; i++) uv.setXY(i, 0.5 + (ps.getX(i) * 2.3 + 14.2 - (B.x0 + B.x1) / 2) / 6.8, 0.5 - (ps.getZ(i) * 5.2 - 1.0) / 11.2);
    }
    blocker([12.0, B.top, -11.0], [16.6, B.top + 2.4, 0.0]);
    // Juno's head on her pillow: sleeping, with her hair in two puffs
    cushion([12.6, B.top - 0.02, -13.6], [16.6, B.top + 0.85, -10.8], '#ffffff', 0.04, 3);
    m.juno = add(new THREE.Group()); m.juno.position.set(14.6, B.top + 1.9, -12.0);
    ball(1.45, '#ffd2b8', [0, 0, 0], null, m.juno).geometry = new THREE.SphereGeometry(1.45, 56, 36);
    const hair = ball(1.52, '#6b3f2a', [0, 0.25, -0.25], [1, 0.95, 1], m.juno);
    hair.geometry = new THREE.SphereGeometry(1.52, 64, 32, 0, Math.PI * 2, 0, Math.PI * 0.55);
    for (const s of [-1, 1]) ball(0.7, '#6b3f2a', [s * 1.4, 0.7, -0.4], null, m.juno);
    for (const s of [-1, 1]) {
      tube([[s * 0.55 - 0.22, -0.05, 1.33], [s * 0.55, -0.15, 1.38], [s * 0.55 + 0.22, -0.05, 1.33]], 0.04, '#3d2b4f', m.juno, 8);
      const cheek = ball(0.24, '#ff9fb4', [s * 0.8, -0.45, 1.11], [1, 0.7, 0.2], m.juno); // flat against her face
      cheek.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), cheek.position.clone().normalize());
    }
    tube([[-0.18, -0.65, 1.32], [0, -0.72, 1.36], [0.18, -0.65, 1.32]], 0.035, '#c0566f', m.juno, 8);
    m.juno.rotation.x = -0.6;
    blocker([13.1, B.top, -13.6], [16.2, B.top + 3.3, -10.6]);
    blocker([12.62, B.top, -13.6], [13.1, B.top + 3.3, -11.8]); // her hair
    // the bouncy pillow by the window
    const pillow = cushion([PILLOW.x0, B.top - 0.02, PILLOW.z0], [PILLOW.x1, B.top + 0.62, PILLOW.z1], '#ffe1ea', 0.04, 7);
    m.pillow = pillow;
    blocker([PILLOW.x0 + 0.1, B.top, PILLOW.z0], [PILLOW.x1 - 0.05, B.top + 0.42, PILLOW.z1 - 0.1]); // you sink in a little
    // the toy-block steps up onto the bed's west side
    // J, U, N, O: one jump each (the last is the mattress's height, then a step onto the duvet)
    [[-2.4, -1.2, 1.0, 'J'], [-3.6, -2.4, 2.0, 'U'], [-4.8, -3.6, 3.0, 'N'], [-6.0, -4.8, 4.0, 'O']].forEach(([z0, z1, hgt, ch], i) => {
      blocks(B.x0 - 1.2, B.x0, z0, z1, hgt, i + 1, ch, ['#ffd25e', '#ff6f96', '#7f70ff', '#77d9ac'][i]);
    });
    // the bedside table and Juno's alarm clock (it tells the time)
    slab([7.4, 0, -13.9], [9.6, 4.2, -11.6], '#ffd2e0', { r: 0.2 });
    slab([7.6, 1.6, -11.65], [9.4, 2.8, -11.5], '#ffb8c9', { r: 0.07 });
    ball(0.14, '#7f70ff', [8.5, 2.2, -11.44]);
    m.clockTex = drawing(256, 256, (g, w, h, minutes = 0) => drawClock(g, w, h, minutes));
    const clock = add(new THREE.Group()); clock.position.set(8.5, 4.2, -12.8); clock.rotation.y = -0.5;
    mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.45, 32), '#ff6f96', [0, 0.85, 0], [Math.PI / 2, 0, 0], clock);
    mesh(new THREE.CircleGeometry(0.66, 32), null, [0, 0.85, 0.235], [0, 0, 0], clock, { mat: canvasMat(m.clockTex), shadow: false });
    for (const s of [-1, 1]) { ball(0.28, '#ffd25e', [s * 0.45, 1.6, 0], [1, 0.7, 1], clock); mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 6), '#ffffff', [s * 0.5, 0.2, 0], [0, 0, s * 0.4], clock); }
    m.clock = clock;
    blocker([7.8, 4.2, -13.3], [9.2, 5.8, -12.3]);
    hitBox([7.6, 4.2, -13.6], [9.4, 5.8, -12.0], 'clock');
  }

  // ---------- The chest (Gran's sea chest), Mom's note, the latch ----------
  {
    const C = CHEST;
    const T = 0.3;
    const painted = drawing(512, 256, (g, w, h) => {
      g.fillStyle = '#7cc4ff'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.strokeRect(12, 12, w - 24, h - 24);
      g.strokeStyle = '#fff6ec'; g.lineWidth = 5; g.lineCap = 'round';
      for (let i = 0; i < 5; i++) { const x = 70 + i * 90, y = 80 + (i % 2) * 50; g.beginPath(); g.moveTo(x - 26, y); g.quadraticCurveTo(x - 13, y - 16, x, y); g.quadraticCurveTo(x + 13, y - 16, x + 26, y); g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,0.35)'; for (let x = 0; x < w; x += 40) g.fillRect(x, h - 50, 20, 8);
    });
    const side = clayMat('#ffffff', { map: painted, bump: 0.3 });
    slab([C.x0 + 0.05, 0.01, C.z0 + 0.05], [C.x1 - 0.05, C.floor, C.z1 - 0.05], '#5aa8e8', { r: 0.1 });
    slab([C.x0, 0, C.z0], [C.x1, C.h, C.z0 + T], null, { r: 0.12, mat: side });
    slab([C.x0, 0, C.z1 - T], [C.x1, C.h, C.z1], null, { r: 0.12, mat: side });
    slab([C.x0 + 0.015, 0, C.z0 + 0.015], [C.x0 + T, C.h - 0.01, C.z1 - 0.015], null, { r: 0.12, mat: side });
    slab([C.x1 - T, 0, C.z0 + 0.015], [C.x1 - 0.015, C.h - 0.01, C.z1 - 0.015], null, { r: 0.12, mat: side });
    // brass straps on the outside of the front and back
    for (const x of [C.x0 + 0.6, C.x1 - 0.6]) for (const [z0, z1] of [[C.z0 - 0.06, C.z0 + 0.02], [C.z1 - 0.02, C.z1 + 0.06]]) deco([x - 0.2, 0, z0], [x + 0.2, C.h + 0.05, z1], '#ffd25e', { r: 0.03 });
    // the lid, hinged at the back (south)
    m.lid = add(new THREE.Group()); m.lid.userData.noDrop = true; m.lid.position.set((C.x0 + C.x1) / 2, C.h, C.z1);
    const lid = slab([C.x0 - 0.1 - (C.x0 + C.x1) / 2, 0, C.z0 - 0.1 - C.z1], [C.x1 + 0.1 - (C.x0 + C.x1) / 2, 0.5, 0.1], null, { r: 0.2, mat: side, parent: m.lid, collider: false });
    void lid;
    for (const x of [C.x0 + 0.6, C.x1 - 0.6]) deco([x - 0.2 - (C.x0 + C.x1) / 2, -0.02, C.z0 - 0.14 - C.z1], [x + 0.2 - (C.x0 + C.x1) / 2, 0.54, 0.14], '#ffd25e', { r: 0.05, parent: m.lid }); // the straps go on over it
    m.lidBlocker = blocker([C.x0, C.h, C.z0], [C.x1, C.h + 0.5, C.z1]);
    m.lidUpBlocker = blocker([C.x0 - 0.1, C.h + 0.1, C.z1 + 0.05], [C.x1 + 0.1, C.h + 3.0, C.z1 + 1.6]);
    m.lidUpBlocker.visible = false;
    // Gran's blanket, and her old clay family asleep on it (they sit up when the lid lifts)
    deco([C.x0 + T, C.floor, C.z0 + T], [C.x1 - T, C.floor + 0.25, C.z1 - T], '#ffb8c9', { r: 0.1, shadow: false });
    m.family = [];
    const famColors = ['#c8c0cc', '#9ad2ff', '#ffd25e', '#ff9a6b'];
    famColors.forEach((c, i) => {
      const f = add(new THREE.Group()); f.position.set(C.x0 + 1.2 + i * 1.1, C.floor + 0.25, C.z1 - 0.9);
      const body = new THREE.LatheGeometry([[0, 0], [0.22, 0], [0.3, 0.15], [0.3, 0.6], [0.24, 0.9], [0.12, 1.02], [0, 1.05]].map(([r, y]) => new THREE.Vector2(r * (i === 2 ? 0.75 : 1), y * (i === 2 ? 0.75 : 1))), 20);
      mesh(body, c, [0, 0, 0], [0, 0, 0], f);
      for (const s of [-1, 1]) ball(0.05, '#2a1d3a', [s * 0.09, i === 2 ? 0.58 : 0.78, -0.27 * (i === 2 ? 0.8 : 1)], null, f);
      f.rotation.x = -1.35; f.position.y = C.floor + 0.45;
      m.family.push(f);
    });
    // the family's solid too, once they're sitting up (client.js)
    m.familyBlock = blocker([C.x0 + 0.85, C.floor + 0.25, C.z1 - 1.2], [C.x0 + 4.85, C.floor + 1.3, C.z1 - T]);
    m.familyBlock.userData.collider = false; m.familyBlock.raycast = () => {};
    // the latch with its dish, at the end of the groove (south side)
    m.latch = add(new THREE.Group()); m.latch.position.set(13.4, 0, C.z1 + 0.05);
    mesh(new THREE.CylinderGeometry(0.4, 0.34, 0.12, 24), '#ffd25e', [0, 0.08, 0.35], [0, 0, 0], m.latch);
    deco([-0.16, 0.08, -0.05], [0.16, 3.1, 0.12], '#ffd25e', { r: 0.06, parent: m.latch });
    deco([-0.14, 0.03, 0.0], [0.14, 0.13, 0.35], '#ffd25e', { r: 0.03, parent: m.latch }); // the dish's arm
    for (const y of [1.1, 2.1]) deco([-0.4, y, -0.05], [0.4, y + 0.28, 0.17], '#e0a93a', { r: 0.06, parent: m.latch }); // the staples it slides in
    mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.2, 24), '#ffd25e', [0, 3.05, 0.04], [Math.PI / 2, 0, 0], m.latch);
    blocker([13.0, 0, C.z1], [13.8, 3.4, C.z1 + 0.18]);
    // Mom's note, taped on the west end (the front is up against the bed)
    sheet(2.4, 1.4, [C.x0 - 0.02, 2.2, 3.0], [0, -Math.PI / 2, 0], (g, w, h) => drawNote(g, w, h, { texts: [STORY.mom], hand: true, size: 30, color: '#fffdf2' }), { ppm: 180 });
    hitBox([C.x0 - 0.1, 0, C.z0 - 0.8], [C.x1, C.h + 0.8, C.z1 + 0.8], 'chest');
    // inside: where Pip is set down, and the way out (onto the bed)
    for (const [x, z] of [[13.4, 2.6], [12.2, 2.3], [14.6, 2.3], [11.4, 2.7], [15.3, 2.7]]) anchor('chest', [x, C.floor + 0.25, z], [0, Math.PI, 0]);
    for (const [x, z] of [[11.0, -2.0], [11.0, -4.0], [11.0, -6.0]]) anchor('bed', [x, BED_WALK + 0.02, z]);
    for (const [x, z] of [[-13.0, -6.2], [-13.0, -11.0], [-15.6, -13.0]]) anchor('desk', [x, DESK.top + 0.05, z]);
    for (const [x, z] of [[-9.0, -2.0], [-8.0, -1.0], [-7.0, -2.0]]) anchor('floor', [x, 0.02, z]);
  }

  // ---------- Moving boxes and the jumble bag ----------
  {
    const box = (min, max, label, rot = 0) => {
      const b = slab(min, max, '#e8c99a', { r: 0.2, repeat: 2 });
      b.rotation.y = rot;
      const cx = (min[0] + max[0]) / 2, cz = (min[2] + max[2]) / 2;
      deco([cx - 0.3, max[1] - 0.05, min[2] + 0.2], [cx + 0.3, max[1] + 0.012, max[2] - 0.2], '#d9b37a', { r: 0.02 });
      // a label on every side you might come from (not the one against the wall)
      if (label) for (const s of max[2] > 13 ? [-1] : [1, -1]) sheet(Math.min(2.6, max[0] - min[0] - 0.4), 1.2, [cx, (min[1] + max[1]) / 2, s > 0 ? max[2] + 0.02 : min[2] - 0.02], [0, s > 0 ? 0 : Math.PI, 0], (g, w, h) => drawBoxLabel(g, w, h, label), { ppm: 120 });
      return b;
    };
    box([-11.4, 0, 9.4], [-7.6, 3.4, 12.6], 'BOOKS');
    box([-11.0, 3.4, 9.8], [-8.2, 5.6, 12.2], 'JUNO · TOYS → jumble');
    box([14.0, 0, 5.6], [16.8, 2.6, 8.4], 'KITCHEN · FRAGILE');
    box([-6.4, 0, 10.6], [-3.4, 2.4, 13.4], 'MISC');
    // the jumble bag by the desk
    const bag = mesh(handmade(new THREE.SphereGeometry(1.6, 28, 18), 0.12, 1.4, 4), '#9ad2ff', [-9.0, 1.4, -11.0], [0, 0.4, 0]);
    bag.scale.set(1, 0.95, 0.85);
    // its gathered neck, tied with a cord
    mesh(handmade(new THREE.CylinderGeometry(0.72, 0.4, 0.75, 28, 4, true), 0.09, 5, 2), null, [-9.0, 3.2, -11.0], [0, 0, 0], root, { mat: clayMat('#9ad2ff', { side: THREE.DoubleSide }) });
    mesh(new THREE.CylinderGeometry(0.55, 0.42, 0.3, 24), '#7cb8e8', [-9.0, 3.14, -11.0]);
    mesh(new THREE.TorusGeometry(0.47, 0.1, 10, 28), '#ff6f96', [-9.0, 2.93, -11.0], [Math.PI / 2, 0, 0]);
    for (const s of [-1, 1]) { tube([[-9.0 + s * 0.05, 2.93, -10.5], [-9.0 + s * 0.3, 2.85, -10.3], [-9.0 + s * 0.42, 2.45, -10.14]], 0.06, '#ff6f96', root, 12); ball(0.12, '#ffd25e', [-9.0 + s * 0.42, 2.42, -10.12]); }
    { // its label, wrapped round the bag's curve
      const label = mesh(new THREE.SphereGeometry(1.86, 28, 14, Math.PI / 2 - 0.52, 1.04, Math.PI / 2 - 0.4, 0.52), null, [-9.0, 1.4, -11.0], [0, 0.1, 0], root, { mat: canvasMat(drawing(208, 104, (g, w, h) => drawBoxLabel(g, w, h, 'JUMBLE SALE'))), shadow: false });
      label.scale.set(1, 0.95, 0.85);
      // press it onto the bag's surface
      bag.updateMatrixWorld(true); label.updateMatrixWorld(true);
      const ps = label.geometry.attributes.position, mid = bag.position.clone(), ray = new THREE.Raycaster(), v = new THREE.Vector3();
      for (let i = 0; i < ps.count; i++) {
        const out = label.localToWorld(v.fromBufferAttribute(ps, i)).sub(mid).normalize();
        ray.set(mid.clone().addScaledVector(out, 4), out.clone().negate());
        const h = ray.intersectObject(bag, false)[0];
        if (h) { const q = label.worldToLocal(h.point.addScaledVector(out, 0.025)); ps.setXYZ(i, q.x, q.y, q.z); }
      }
      label.geometry.computeVertexNormals();
    }
    blocker([-10.6, 0, -12.4], [-7.4, 3.0, -9.5]);
    blocker([-9.6, 3.0, -11.6], [-8.4, 3.55, -10.4]);
    // Juno's drawings taped up on the east wall
    for (const [z, kind] of [[-6, 'family'], [6, 'house']]) sheet(3.0, 2.4, [ROOM.x1 - 0.03, 10.5, z], [0, -Math.PI / 2, (z % 3) * 0.03], (g, w, h) => drawCrayon(g, w, h, kind), { ppm: 120 });
    // fairy lights along the picture rail
    m.fairy = [];
    tube([[-16.5, 15.45, ROOM.z0 + 0.3], ...Array.from({ length: 24 }, (_, i) => [-16 + i * 1.35, 15.1 - Math.sin((i / 23) * Math.PI * 3) * 0.25, ROOM.z0 + 0.35]), [15.5, 15.45, ROOM.z0 + 0.3]], 0.03, '#8f86a8', root, 80); // the wire they're on
    for (let i = 0; i < 24; i++) {
      const x = -16 + i * 1.35, y = 15.1 - Math.sin((i / 23) * Math.PI * 3) * 0.25;
      const c = ['#ffd25e', '#ff8fb8', '#9ff0c8', '#9ad2ff'][i % 4];
      const bulb = mesh(new THREE.SphereGeometry(0.16, 10, 8), null, [x, y, ROOM.z0 + 0.35], [0, 0, 0], root, { mat: new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.5 }), shadow: false });
      m.fairy.push(bulb);
    }
  }

  // ---------- Light: the lamp is the key; the night window is the fill; never dark ----------
  m.hemi = new THREE.HemisphereLight('#fff0f6', '#d6a77a', 0.95);
  m.ambient = new THREE.AmbientLight('#ffe9f0', 0.35);
  m.moon = new THREE.DirectionalLight('#c9d4ff', 0.8);
  m.moon.position.set(4, 18, -26);
  m.moon.target.position.set(0, 0, 4);
  m.key = new THREE.DirectionalLight('#ffe2c4', 1.35);
  m.key.position.set(-20, 26, -16);
  m.key.target.position.set(2, 0, 2);
  m.key.castShadow = true;
  m.key.shadow.mapSize.set(2048, 2048);
  Object.assign(m.key.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 80 });
  m.key.shadow.bias = -0.0004;
  m.key.shadow.normalBias = 0.04;
  m.key.shadow.radius = 4;
  root.add(m.hemi, m.ambient, m.moon, m.moon.target, m.key, m.key.target);

  // the still clay is drawn in a few merged pieces; what moves, opens or is aimed at stays apart
  mergeStatic(root, [m, interactables]);
  return { root, interactables, m, anchors };
}

function bellIcon(g, w, h, bell) {
  g.save(); g.translate(w / 2, h / 2); g.fillStyle = PAL.ink; g.strokeStyle = PAL.ink; g.lineWidth = 7; g.lineCap = 'round';
  const k = w * 0.3;
  if (bell === 'wave') { g.beginPath(); g.moveTo(-k, k * 0.2); g.bezierCurveTo(-k * 0.5, -k * 0.6, 0, k * 0.6, k * 0.3, -k * 0.2); g.bezierCurveTo(k * 0.5, -k * 0.6, k * 0.9, -k * 0.2, k, 0); g.stroke(); }
  if (bell === 'moon') { g.beginPath(); g.arc(0, 0, k, 0.6, Math.PI * 2 - 0.6); g.arc(k * 0.55, 0, k * 0.75, Math.PI * 2 - 1.1, 1.1, true); g.fill(); }
  if (bell === 'gull') { g.beginPath(); g.moveTo(-k, 0); g.quadraticCurveTo(-k * 0.5, -k * 0.7, 0, 0); g.quadraticCurveTo(k * 0.5, -k * 0.7, k, 0); g.stroke(); }
  if (bell === 'star') { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? k * 0.45 : k; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fill(); }
  g.restore();
}
export { bellIcon };

// ---------- The things you can carry ----------
// Each sits with its base at y 0, facing -z
export function makeItem(id) {
  const g = new THREE.Group();
  const add = (o) => { g.add(o); o.castShadow = true; o.receiveShadow = true; return o; };
  const ball = (r, c, pos, sc) => { const o = add(new THREE.Mesh(new THREE.SphereGeometry(r, 22, 14), clayMat(c))); o.position.set(...pos); if (sc) o.scale.set(...sc); return o; };
  const rbox = (size, c, pos, r = 0.08) => { const o = add(new THREE.Mesh(new RoundedBoxGeometry(...size, 3, Math.min(r, ...size.map((s) => s / 2 - 0.001))), clayMat(c))); o.position.set(...pos); return o; };
  const cyl = (rt, rb, h, c, pos, rot) => { const o = add(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 18), clayMat(c))); o.position.set(...pos); if (rot) o.rotation.set(...rot); return o; };
  const hit = (w, h, d, y) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), HIDDEN); o.position.y = y; g.add(o); };
  switch (id) {
    case 'pip': {
      // an old clay sailor: a white body gone gray at the knees, a blue collar, a little hat, a crack
      const body = add(new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.2, 0], [0.26, 0.12], [0.27, 0.4], [0.24, 0.62], [0.2, 0.75], [0.1, 0.83], [0, 0.85]].map(([r, y]) => new THREE.Vector2(r, y)), 24), clayMat('#f3eee6')));
      void body;
      cyl(0.27, 0.27, 0.12, '#4a7fd0', [0, 0.5, 0]);
      cyl(0.14, 0.17, 0.1, '#ffffff', [0, 0.88, 0]);
      cyl(0.05, 0.05, 0.03, '#4a7fd0', [0, 0.94, 0]);
      for (const s of [-1, 1]) ball(0.035, '#2a1d3a', [s * 0.07, 0.68, -0.2]);
      ball(0.06, '#ff9fb4', [0.13, 0.6, -0.17], [1, 0.6, 0.4]);
      for (const s of [-1, 1]) ball(0.08, '#c8c0b8', [s * 0.12, 0.04, -0.08], [1, 0.6, 1.3]);
      const crack = add(new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.16, 0.01), new THREE.MeshBasicMaterial({ color: '#8a8078' }))); crack.position.set(-0.12, 0.25, -0.24); crack.rotation.z = 0.4;
      hit(0.7, 1.1, 0.7, 0.5);
      break;
    }
    case 'gull': {
      ball(0.32, '#ffffff', [0, 0.32, 0], [0.9, 0.8, 1.5]);
      ball(0.2, '#ffffff', [0, 0.6, -0.36]);
      for (const s of [-1, 1]) { const wng = ball(0.28, '#c8c0cc', [s * 0.3, 0.42, 0.05], [0.3, 0.18, 1.1]); wng.rotation.z = s * 0.4; }
      const beak = add(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.26, 10), clayMat('#ffb347'))); beak.position.set(0, 0.58, -0.6); beak.rotation.x = -Math.PI / 2;
      for (const s of [-1, 1]) ball(0.035, '#2a1d3a', [s * 0.1, 0.66, -0.49]);
      cyl(0.03, 0.03, 0.16, '#ffb347', [0.08, 0.04, 0]); cyl(0.03, 0.03, 0.16, '#ffb347', [-0.08, 0.04, 0]);
      hit(0.8, 0.9, 1.2, 0.4);
      break;
    }
    case 'lump-coin': case 'lump-door': case 'lump-butterfly': {
      const c = { 'lump-coin': '#ffb38a', 'lump-door': '#cdbfff', 'lump-butterfly': '#9fdcb4' }[id];
      const lump = add(new THREE.Mesh(handmade(new THREE.SphereGeometry(0.34, 24, 14), 0.03, 6, id.length), clayMat(c)));
      lump.scale.set(1.2, 0.5, 1); lump.position.y = 0.16;
      const dent = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(c).lerp(new THREE.Color('#3d2b4f'), 0.35), roughness: 0.7 });
      const mk = (geo, pos, rot) => { const o = new THREE.Mesh(geo, dent); o.position.set(...pos); if (rot) o.rotation.set(...rot); g.add(o); };
      if (id === 'lump-coin') mk(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 20), [0, 0.32, 0]);
      if (id === 'lump-door') { mk(new THREE.BoxGeometry(0.42, 0.02, 0.07), [0.05, 0.32, 0]); mk(new THREE.TorusGeometry(0.08, 0.025, 6, 14), [-0.2, 0.32, 0], [Math.PI / 2, 0, 0]); for (const x of [0.12, 0.2]) mk(new THREE.BoxGeometry(0.04, 0.02, 0.06), [x, 0.32, 0.06]); }
      if (id === 'lump-butterfly') { for (const s of [-1, 1]) mk(new THREE.SphereGeometry(0.12, 12, 8), [s * 0.12, 0.32, 0], [0, 0, 0]); mk(new THREE.BoxGeometry(0.06, 0.02, 0.3), [0, 0.32, 0.12]); for (const o of g.children.slice(-3)) o.scale.y = 0.15; }
      hit(0.9, 0.5, 0.8, 0.2);
      break;
    }
    case 'sugar-key': case 'sugar-coin': case 'sugar-door': {
      const candy = new THREE.MeshPhysicalMaterial({ color: '#ffd7f0', roughness: 0.12, transmission: 0.55, thickness: 0.2, clearcoat: 1, transparent: true });
      const mk = (geo, pos, rot, sc) => { const o = new THREE.Mesh(geo, candy); o.position.set(...pos); if (rot) o.rotation.set(...rot); if (sc) o.scale.set(...sc); o.castShadow = true; g.add(o); return o; };
      if (id === 'sugar-key') { for (const s of [-1, 1]) mk(new THREE.SphereGeometry(0.15, 16, 10), [s * 0.15, 0.06, 0], null, [1, 0.35, 1.2]); mk(new THREE.CylinderGeometry(0.05, 0.05, 0.36, 10), [0, 0.06, 0.2], [Math.PI / 2, 0, 0]); }
      if (id === 'sugar-coin') mk(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 22), [0, 0.04, 0]);
      if (id === 'sugar-door') { mk(new THREE.BoxGeometry(0.42, 0.05, 0.07), [0.05, 0.04, 0]); mk(new THREE.TorusGeometry(0.08, 0.03, 8, 16), [-0.2, 0.04, 0], [Math.PI / 2, 0, 0]); }
      hit(0.6, 0.4, 0.6, 0.1);
      break;
    }
    case 'trunk': rbox([1.2, 0.7, 0.8], '#a86a3e', [0, 0.35, 0]); rbox([1.24, 0.12, 0.84], '#8a5a44', [0, 0.72, 0]); for (const x of [-0.35, 0.35]) rbox([0.1, 0.74, 0.84], '#ffd25e', [x, 0.38, 0], 0.03); hit(1.3, 0.9, 0.9, 0.4); break;
    case 'horse': {
      // a rocking horse: two curved runners, four legs down to them, a body, a neck and a long head
      const stick = (p, q, r, c) => { const A = new THREE.Vector3(...p), B = new THREE.Vector3(...q), o = cyl(r, r * 1.1, A.distanceTo(B), c, A.clone().add(B).multiplyScalar(0.5).toArray()); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); return o; };
      const arc = 1.9;
      for (const s of [-1, 1]) {
        const run = add(new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.05, 10, 28, arc), clayMat('#ff6f96'))); run.position.set(s * 0.2, 0.85, 0); run.rotation.set(0, Math.PI / 2, -Math.PI / 2 - arc / 2);
        for (const e of [-1, 1]) { ball(0.05, '#ff6f96', [s * 0.2, 0.85 - 0.8 * Math.cos(arc / 2), e * 0.8 * Math.sin(arc / 2)]); stick([s * 0.2, 0.16, e * 0.4], [s * 0.13, 0.66, e * 0.26], 0.05, '#fff6ec'); }
      }
      for (const e of [-1, 1]) stick([-0.2, 0.16, e * 0.4], [0.2, 0.16, e * 0.4], 0.035, '#ffd25e');
      ball(0.27, '#fff6ec', [0, 0.75, 0], [0.8, 0.8, 1.5]);
      stick([0, 0.82, -0.26], [0, 1.16, -0.46], 0.12, '#fff6ec');
      ball(0.15, '#fff6ec', [0, 1.19, -0.5]); ball(0.13, '#fff6ec', [0, 1.11, -0.65], [0.85, 0.8, 1.2]);
      for (const s of [-1, 1]) { ball(0.045, '#fff6ec', [s * 0.08, 1.35, -0.45], [0.7, 1.5, 0.7]); ball(0.026, '#2a1d3a', [s * 0.13, 1.22, -0.57]); }
      for (let i = 0; i < 4; i++) ball(0.075, '#8a5a44', [0, 1.33 - i * 0.13, -0.38 + i * 0.065]);
      stick([0, 0.85, 0.36], [0, 0.6, 0.55], 0.06, '#8a5a44');
      rbox([0.34, 0.08, 0.34], '#7cc4ff', [0, 0.97, 0.04], 0.04);
      hit(0.7, 1.3, 1.4, 0.6);
      break;
    }
    case 'bed': rbox([1.0, 0.3, 1.6], '#7cc4ff', [0, 0.35, 0]); rbox([0.9, 0.16, 0.38], '#ffffff', [0, 0.56, -0.55]); rbox([1.04, 0.9, 0.1], '#c4844a', [0, 0.45, -0.82]); rbox([1.04, 0.6, 0.1], '#c4844a', [0, 0.3, 0.82]); rbox([1.03, 0.22, 1.0], '#cde3ff', [0, 0.41, 0.27], 0.08); rbox([1.04, 0.08, 0.16], '#ffffff', [0, 0.49, -0.24], 0.03); hit(1.1, 1.0, 1.8, 0.45); break;
    case 'crib': {
      rbox([0.9, 0.1, 1.2], '#ffe1ea', [0, 0.25, 0]);
      for (let i = 0; i <= 6; i++) for (const s of [-1, 1]) cyl(0.025, 0.025, 0.7, '#ffffff', [-0.42 + i * 0.14, 0.5, s * 0.58]);
      for (const s of [-1, 1]) rbox([0.92, 0.06, 0.06], '#ff8fb8', [0, 0.86, s * 0.58], 0.02);
      for (const s of [-1, 1]) rbox([0.06, 0.8, 1.2], '#ff8fb8', [s * 0.45, 0.45, 0], 0.02);
      hit(1.0, 1.0, 1.3, 0.45);
      break;
    }
    case 'table': rbox([1.3, 0.1, 0.9], '#e2a66b', [0, 0.7, 0], 0.04); for (const [x, z] of [[-0.55, -0.35], [0.55, -0.35], [-0.55, 0.35], [0.55, 0.35]]) cyl(0.05, 0.05, 0.66, '#c4844a', [x, 0.33, z]); ball(0.14, '#ffffff', [0, 0.8, 0], [1, 0.3, 1]); hit(1.4, 0.9, 1.0, 0.4); break;
    case 'dresser': {
      // a kitchen dresser: a cupboard with two doors, and plates standing on the shelves above
      rbox([1.0, 0.64, 0.45], '#77d9ac', [0, 0.32, 0], 0.05); rbox([1.06, 0.07, 0.5], '#4fae84', [0, 0.66, 0], 0.03);
      for (const s of [-1, 1]) { rbox([0.42, 0.48, 0.04], '#9be8c6', [s * 0.235, 0.32, -0.225], 0.02); ball(0.03, '#ffd25e', [s * 0.07, 0.36, -0.26]); rbox([0.07, 0.76, 0.3], '#77d9ac', [s * 0.465, 1.05, 0.07], 0.03); }
      rbox([0.92, 0.76, 0.05], '#9be8c6', [0, 1.05, 0.2], 0.02); rbox([0.92, 0.05, 0.28], '#4fae84', [0, 1.05, 0.07], 0.02); rbox([1.06, 0.08, 0.36], '#4fae84', [0, 1.44, 0.07], 0.03);
      for (const [y, list] of [[1.2, ['#7cc4ff', '#ff6f96', '#ffd25e']], [0.83, ['#fff6ec', '#cdbfff', '#fff6ec']]]) list.forEach((c, i) => cyl(0.12, 0.12, 0.03, c, [-0.28 + i * 0.28, y, 0.13], [Math.PI / 2 - 0.15, 0, 0]));
      hit(1.1, 1.5, 0.6, 0.7);
      break;
    }
  }
  return g;
}
export const PIECE_IDS = ['trunk', 'horse', 'bed', 'crib', 'table', 'dresser'];
void SPOTS; void ROOMS;
