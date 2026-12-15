// Drawn In's house: the Lantern House drawn at full size, white ink on blueprint blue. Pure
// geometry: client.js brings it to life from the room state. Coordinates: x east, y up,
// z south; yaw 0 looks north (-z). The grid on the floor is the drawing's grid (data.js).
//
//   Studio    x -5..0, z -5..0, ceiling 3.0   (drafting table, plan chest, Wren's note)
//   Workshop  x  0..5, z -5..0, ceiling 3.0   (workbench and model, gear wall, clock cabinet, pinboard)
//   Hall      x -5..5, z  0..5, ceiling 5.0   (light table, elevation, front door, stair)
//   Gallery   x  2..5, z  0..5, floor 2.7     (the lantern), up a 15-riser stair at x 1..2
//
// Everything solid is a flat fill with white edges (EdgesGeometry); things still to be drawn
// are dashed outlines (LineDashedMaterial) with an invisible blocker; pencil is faint gray.
import * as THREE from 'three';
import { boxBetween, interactive } from '../kit.js';
import { GRID_COLS, RISER, RISERS, STAIR_RUN, NOTES, PEG_RADII, GEAR_RACK } from './data.js';
import {
  drawing, drawPlan, drawElevation, drawOverlay, drawTitleBlock, drawTag, drawNote, drawTicket, drawBubble, drawClock, drawLabel,
  NOTE_TEXT, PEG_X, PAL,
} from './textures.js';

export const ROOM_H = 3.0; // Studio and Workshop ceilings
export const HALL_H = 5.0;
export const GALLERY_Y = (RISER * RISERS) / 1000; // 2.7
export const STAIR = { x0: 1, x1: 2, z0: 0.9, steps: RISERS - 1, run: STAIR_RUN, rise: RISER / 1000 }; // 14 treads, then the landing
export const LANDING_Z = STAIR.z0 + STAIR.steps * STAIR.run; // 4.4
export const LANTERN = [3.6, GALLERY_Y, 2.6];
export const FRONT = { x0: -1.6, x1: -0.4, h: 2.4 };
export const DOORS = { a: { x0: -2.9, x1: -2.1 }, b: { x0: 2.05, x1: 2.95 } };
export const DOOR_H = 2.1;
// The gear wall: pegs along the Workshop's north wall; a gear's radius is 6 mm per mm of drawing
export const GEAR_SCALE = 0.006;
export const PEGS = PEG_X.map((x) => [1.45 + x, 1.95, -4.9]);
export const gearRadius = (diameter) => (diameter / 2) * GEAR_SCALE;
export const RACK = (() => {
  const out = [];
  let x = 1.15;
  GEAR_RACK.forEach((d, i) => { if (i) x += gearRadius(GEAR_RACK[i - 1]) + gearRadius(d) + 0.04; out.push([x, 1.2, -4.9]); });
  return out;
})();

// ---------- Ink and paper ----------
export const COLORS = { floor: '#215fad', wall: '#2463b2', door: '#2a6dc2', dark: '#163f78', sun: '#ffd166', ink: '#eaf4ff', paper: '#dbe9ff' };
const fills = new Map();
export function fill(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!fills.has(key)) fills.set(key, new THREE.MeshBasicMaterial({ color, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...opts }));
  return fills.get(key);
}
export const INK = new THREE.LineBasicMaterial({ color: COLORS.ink });
export const FAINT = new THREE.LineBasicMaterial({ color: COLORS.ink, transparent: true, opacity: 0.35 });
export const PENCIL = new THREE.LineBasicMaterial({ color: '#b9c6d8', transparent: true, opacity: 0.4 });
export const dashed = (color = COLORS.ink, opacity = 1) => new THREE.LineDashedMaterial({ color, dashSize: 0.12, gapSize: 0.08, transparent: opacity < 1, opacity });
export const HIDDEN = new THREE.MeshBasicMaterial({ visible: false });
const GHOST = new THREE.MeshBasicMaterial({ color: '#eaf4ff', transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide });
// White edges around a mesh's sharp corners
export function edges(mesh, material = INK, angle = 20) {
  const l = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, angle), material);
  if (material.isLineDashedMaterial) l.computeLineDistances();
  l.raycast = () => {};
  mesh.add(l);
  return l;
}
// A dashed outline of a box (a thing still to be drawn)
export function outline(min, max, material) {
  const geo = new THREE.EdgesGeometry(new THREE.BoxGeometry(max[0] - min[0], max[1] - min[1], max[2] - min[2]));
  const l = new THREE.LineSegments(geo, material);
  l.position.set((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
  l.computeLineDistances();
  l.raycast = () => {};
  return l;
}
// A grid of lines on a w × h rectangle in its own XY plane, centered
function gridGeometry(w, h, step) {
  const pts = [];
  for (let x = -w / 2 + step; x < w / 2 - 1e-6; x += step) pts.push(x, -h / 2, 0, x, h / 2, 0);
  for (let y = -h / 2 + step; y < h / 2 - 1e-6; y += step) pts.push(-w / 2, y, 0, w / 2, y, 0);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  return geo;
}
const gridMats = new Map();
const gridMat = (opacity) => {
  if (!gridMats.has(opacity)) gridMats.set(opacity, new THREE.LineBasicMaterial({ color: COLORS.ink, transparent: true, opacity, depthWrite: false }));
  return gridMats.get(opacity);
};

// A gear: teeth round a disc, with a hub hole
function gearGeometry(radius, depth = 0.02) {
  const teeth = Math.max(8, Math.round(radius * 90));
  const s = new THREE.Shape();
  const inner = radius - 0.012, outer = radius + 0.006;
  for (let i = 0; i < teeth * 4; i++) {
    const a = (i / (teeth * 4)) * Math.PI * 2;
    const r = i % 4 < 2 ? outer : inner;
    if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, Math.min(0.02, radius * 0.3), 0, Math.PI * 2, true);
  s.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 6 });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

export function buildWorld() {
  const root = new THREE.Group();
  const interactables = [];
  const m = {}; // named things client.js changes
  const anchors = {}; // where items sit: { pos, rot }

  const add = (o, parent = root) => { parent.add(o); return o; };
  // A solid box: a fill with white edges (collider unless told otherwise)
  const box = (min, max, color = COLORS.wall, { collider = true, line = INK, parent = root } = {}) => {
    const b = boxBetween(min, max, typeof color === 'string' ? fill(color) : color, { collider, shadow: false });
    if (line) edges(b, line);
    return add(b, parent);
  };
  const deco = (min, max, color, opts = {}) => box(min, max, color, { ...opts, collider: false });
  const blocker = (min, max) => add(boxBetween(min, max, HIDDEN, { collider: true, shadow: false }));
  // A flat picture facing a direction ('n' faces north/-z, 's' south, 'e' east/+x, 'w' west, 'up')
  const FACE = { s: [0, 0, 0], n: [0, Math.PI, 0], e: [0, Math.PI / 2, 0], w: [0, -Math.PI / 2, 0], up: [-Math.PI / 2, 0, 0] };
  const plane = (w, h, material, pos, face = 's', parent = root) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    p.position.set(...pos);
    p.rotation.set(...FACE[face]);
    return add(p, parent);
  };
  // A picture drawn on a canvas (px per meter), with a white frame
  const sheet = (w, h, pos, face, draw, { ppm = 500, frame = true, transparent = false, parent = root } = {}) => {
    const tex = drawing(Math.round(w * ppm), Math.round(h * ppm), draw);
    const p = plane(w, h, new THREE.MeshBasicMaterial({ map: tex, transparent }), pos, face, parent);
    if (frame) edges(p, INK);
    p.userData.tex = tex;
    return p;
  };
  const grid = (w, h, pos, face, step, opacity) => {
    const l = new THREE.LineSegments(gridGeometry(w, h, step), gridMat(opacity));
    l.position.set(...pos);
    l.rotation.set(...FACE[face]);
    l.raycast = () => {};
    return add(l);
  };
  const touch = (obj, id, extra) => { interactive(obj, id, extra); interactables.push(obj); return obj; };
  // Bits on or in front of a thing you use (labels, handles, tags) count as that thing
  const same = (obj, of) => { const { id, collider, tex, ...extra } = of.userData; return touch(obj, id, extra); };
  const anchor = (name, pos, rot = [0, 0, 0]) => { anchors[name] = { pos, rot }; };

  // ---------- Floor, walls, ceilings ----------
  box([-5.2, -0.2, -5.2], [5.2, 0, 5.2], COLORS.floor);
  grid(10, 10, [0, 0.003, 0], 'up', 0.25, 0.1);
  grid(10, 10, [0, 0.004, 0], 'up', 1, 0.4);
  // outer walls
  box([-5.2, 0, -5.2], [-5, HALL_H + 0.2, 5.2]);
  box([5, 0, -5.2], [5.2, HALL_H + 0.2, 5.2]);
  box([-5, 0, -5.2], [5, HALL_H + 0.2, -5]);
  box([-5, 0, 5], [FRONT.x0, HALL_H + 0.2, 5.2]);
  box([FRONT.x1, 0, 5], [5, HALL_H + 0.2, 5.2]);
  box([FRONT.x0, FRONT.h, 5], [FRONT.x1, HALL_H + 0.2, 5.2]);
  // the wall between the rooms and the Hall, with Door A and Door B
  box([-5, 0, -0.1], [DOORS.a.x0, HALL_H, 0.1]);
  box([DOORS.a.x0, DOOR_H, -0.1], [DOORS.a.x1, HALL_H, 0.1]);
  box([DOORS.a.x1, 0, -0.1], [DOORS.b.x0, HALL_H, 0.1]);
  box([DOORS.b.x0, DOOR_H, -0.1], [DOORS.b.x1, HALL_H, 0.1]);
  box([DOORS.b.x1, 0, -0.1], [5, HALL_H, 0.1]);
  // the wall between the Studio and the Workshop
  box([-0.1, 0, -5], [0.1, ROOM_H, -0.1]);
  // ceilings
  box([-5, ROOM_H, -5], [5, ROOM_H + 0.2, -0.1], COLORS.dark);
  box([-5, HALL_H, 0.1], [5, HALL_H + 0.2, 5], COLORS.dark);
  // faint grids on the walls, like the style sheet
  grid(5, ROOM_H, [-2.5, ROOM_H / 2, -4.997], 's', 0.5, 0.08);
  grid(5, ROOM_H, [2.5, ROOM_H / 2, -4.997], 's', 0.5, 0.08);
  grid(5, ROOM_H, [-4.997, ROOM_H / 2, -2.5], 'e', 0.5, 0.08);
  grid(5, ROOM_H, [4.997, ROOM_H / 2, -2.5], 'w', 0.5, 0.08);
  grid(5, HALL_H, [-4.997, HALL_H / 2, 2.55], 'e', 0.5, 0.08);
  grid(5, HALL_H, [4.997, HALL_H / 2, 2.55], 'w', 0.5, 0.08);

  // ---------- Doors A and B (dashed until measured) and the front door ----------
  for (const [id, d] of Object.entries(DOORS)) {
    const w = d.x1 - d.x0;
    const dash = add(outline([d.x0, 0, -0.1], [d.x1, DOOR_H, 0.1], dashed()));
    const block = touch(blocker([d.x0, 0, -0.1], [d.x1, DOOR_H, 0.1]), 'door', { door: id });
    // a faint fill: drawn, but not finished, so you can't walk through
    const ghost = same(plane(w, DOOR_H, GHOST, [(d.x0 + d.x1) / 2, DOOR_H / 2, 0]), block);
    // the leaf, drawn once the door is inked; it swings into the room
    const pivot = add(new THREE.Group());
    const hingeX = id === 'a' ? d.x0 : d.x1;
    pivot.position.set(hingeX, 0, -0.1);
    const leaf = box([id === 'a' ? 0.02 : -w + 0.02, 0.01, -0.02], [id === 'a' ? w - 0.02 : -0.02, DOOR_H - 0.03, 0.02], COLORS.door, { collider: false, parent: pivot });
    deco([id === 'a' ? w - 0.14 : -0.14, 1.0, -0.035], [id === 'a' ? w - 0.06 : -0.06, 1.04, 0.035], COLORS.sun, { parent: leaf.parent, line: FAINT });
    pivot.visible = false;
    pivot.userData.open = id === 'a' ? Math.PI / 2 : -Math.PI / 2;
    m[`door-${id}`] = { dash, block, pivot, ghost };
  }
  // tags on the room side of each door
  m.tagA = same(sheet(0.56, 0.3, [-3.5, 1.45, -0.103], 'n', drawTag, { ppm: 800 }), m['door-a'].block);
  m.tagB = same(sheet(0.56, 0.3, [3.55, 1.45, -0.103], 'n', drawTag, { ppm: 800 }), m['door-b'].block);
  // the front door: dashed until the end; the T-square and the pen hang at its jambs
  {
    const { x0, x1, h } = FRONT;
    m.frontDash = add(outline([x0, 0, 5], [x1, h, 5.2], dashed()));
    m.frontLit = add(outline([x0, 0, 5], [x1, h, 5.2], dashed(COLORS.sun)));
    m.frontLit.visible = false;
    m.frontBlock = touch(blocker([x0, 0, 4.98], [x1, h, 5.2]), 'front-door');
    m.frontGhost = same(plane(x1 - x0, h, GHOST, [(x0 + x1) / 2, h / 2, 5.1]), m.frontBlock);
    const pivot = add(new THREE.Group());
    pivot.position.set(x1, 0, 5.1);
    box([-(x1 - x0) + 0.02, 0.01, -0.025], [-0.02, h - 0.03, 0.025], COLORS.door, { collider: false, parent: pivot });
    pivot.visible = false;
    m.frontDoor = pivot;
    // a little porch beyond it, and the outside: blue paper until dawn
    box([x0 - 0.2, 0, 5.2], [x0, h + 0.2, 6.4]);
    box([x1, 0, 5.2], [x1 + 0.2, h + 0.2, 6.4]);
    box([x0, h, 5.2], [x1, h + 0.2, 6.4], COLORS.dark);
    box([x0, -0.2, 5.2], [x1, 0, 6.4], COLORS.floor);
    m.outside = plane(x1 - x0, h, new THREE.MeshBasicMaterial({ color: COLORS.dark }), [(x0 + x1) / 2, h / 2, 6.39], 'n');
    // the T-square on the east jamb (the left one, from inside) and the pen on the west
    const sq = touch(blocker([x1 + 0.02, 0.4, 4.78], [x1 + 0.26, 2.1, 5.0]), 'jamb', { target: 'square' });
    sq.userData.collider = false;
    const blade = same(deco([x1 + 0.08, 0.45, 4.95], [x1 + 0.13, 1.95, 4.99], COLORS.sun), sq);
    same(deco([x1 + 0.02, 1.95, 4.95], [x1 + 0.26, 2.0, 4.99], COLORS.sun), sq);
    const pen = touch(blocker([x0 - 0.26, 0.4, 4.78], [x0 - 0.02, 2.1, 5.0]), 'jamb', { target: 'pen' });
    pen.userData.collider = false;
    const body = same(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.32, 10), fill(COLORS.sun)), pen);
    body.position.set(x0 - 0.12, 1.35, 4.95); edges(body, FAINT, 40); add(body);
    const nib = same(new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.07, 10), fill(COLORS.ink)), pen);
    nib.position.set(x0 - 0.12, 1.155, 4.95); nib.rotation.x = Math.PI; add(nib);
    same(sheet(0.22, 0.1, [x1 + 0.14, 2.12, 4.996], 'n', (g, w, h2) => drawLabel(g, w, h2, 'SQUARE', { size: h2 * 0.55 }), { frame: false, transparent: true }), sq);
    same(sheet(0.22, 0.1, [x0 - 0.14, 2.12, 4.996], 'n', (g, w, h2) => drawLabel(g, w, h2, 'PEN', { size: h2 * 0.55 }), { frame: false, transparent: true }), pen);
    m.square = blade; m.pen = body;
  }

  // ---------- The pass-through drawer (in the wall between the rooms) ----------
  for (const side of ['studio', 'workshop']) {
    const s = side === 'studio' ? -1 : 1;
    const tray = box([s < 0 ? -0.42 : 0.1, 0.8, -1.8], [s < 0 ? -0.1 : 0.42, 0.95, -1.2], COLORS.door, { collider: true });
    touch(tray, 'drawer', { side });
    same(deco([s < 0 ? -0.43 : 0.1, 0.95, -1.82], [s < 0 ? -0.1 : 0.43, 1.0, -1.79], COLORS.dark), tray);
    same(deco([s < 0 ? -0.43 : 0.1, 0.95, -1.21], [s < 0 ? -0.1 : 0.43, 1.0, -1.18], COLORS.dark), tray);
    same(sheet(0.5, 0.12, [s * 0.103, 1.12, -1.5], s < 0 ? 'w' : 'e', (g, w, h2) => drawLabel(g, w, h2, 'PASS-THROUGH DRAWER', { size: h2 * 0.5 }), { frame: false, transparent: true }), tray);
    anchor(`drawer-${side}`, [s * 0.26, 0.952, -1.5]);
  }

  // ---------- The Studio ----------
  // Wren's drafting table: a tilted board with the plan, the title block in its corner
  {
    // each leg reaches the tilted board's underside: the back pair is taller
    const TILT = 0.35, underside = (z) => { const dz = z + 3.6, lz = (dz + 0.03 * Math.sin(TILT)) / Math.cos(TILT); return 1.0 - 0.03 * Math.cos(TILT) - lz * Math.sin(TILT); };
    const legs = [[-3.2, -4.05], [-1.8, -4.05], [-3.2, -3.2], [-1.8, -3.2]];
    for (const [x, z] of legs) deco([x - 0.03, 0, z - 0.03], [x + 0.03, underside(z), z + 0.03], COLORS.dark);
    // stretchers between the legs keep it standing
    deco([-3.2, 0.32, -4.08], [-1.8, 0.36, -4.02], COLORS.dark);
    for (const x of [-3.2, -1.8]) deco([x - 0.025, 0.32, -4.05], [x + 0.025, 0.36, -3.2], COLORS.dark);
    blocker([-3.25, 0, -4.1], [-1.75, 0.95, -3.1]);
    const board = add(new THREE.Group());
    board.position.set(-2.5, 1.0, -3.6);
    board.rotation.x = TILT;
    const top = box([-0.72, -0.03, -0.47], [0.72, 0, 0.47], COLORS.dark, { collider: false, parent: board });
    const plan = sheet(1.4, 0.9, [0, 0.002, 0], 'up', (g, w, h) => drawPlan(g, w, h), { ppm: 1000, parent: board });
    touch(plan, 'plan');
    same(top, plan);
    const title = sheet(0.42, 0.22, [0.47, 0.004, 0.32], 'up', drawTitleBlock, { ppm: 1100, parent: board });
    touch(title, 'title-block');
    m.titleBlock = title;
    // the tool ledge along the front edge
    deco([-3.2, 0.8, -3.2], [-1.8, 0.83, -3.04], COLORS.door);
    anchor('drafting-table', [-2.95, 0.831, -3.12]); // the west end of the ledge, clear of the title block
    m.plan = plan;
  }
  // The plan chest: flat drawers, locked; the top drawer slides out
  {
    const chest = box([-5, 0, -2.3], [-4.2, 0.66, -0.7], COLORS.door);
    touch(chest, 'chest');
    for (const y of [0.22, 0.44]) same(deco([-4.205, y - 0.005, -2.28], [-4.195, y + 0.005, -0.72], COLORS.ink, { line: null }), chest);
    const drawer = add(new THREE.Group());
    box([-5, 0.66, -2.3], [-4.2, 0.88, -0.7], COLORS.door, { collider: false, parent: drawer });
    box([-5, 0.88, -2.3], [-4.2, 0.9, -0.7], COLORS.dark, { collider: false, parent: drawer });
    same(drawer.children[0], chest); same(drawer.children[1], chest);
    const plate = same(deco([-4.2, 0.72, -1.58], [-4.18, 0.82, -1.42], COLORS.sun, { line: FAINT }), chest);
    plate.parent.remove(plate); drawer.add(plate);
    blocker([-5, 0.66, -2.3], [-4.2, 0.9, -0.7]);
    m.chestDrawer = drawer;
    anchor('chest-lock', [-4.15, 0.77, -1.5], [0, 0, -Math.PI / 2]);
    anchor('plan-chest', [-4.25, 0.902, -1.5]); // on the open drawer (it slides out 0.5 m)
    same(sheet(0.5, 0.1, [-4.198, 0.55, -1.5], 'e', (g, w, h2) => drawLabel(g, w, h2, 'PLAN CHEST', { size: h2 * 0.5 }), { frame: false, transparent: true }), chest);
    m.chestLabel = chest;
  }
  // Wren's note on the west wall
  touch(sheet(0.66, 0.56, [-4.995, 1.6, -3.6], 'e', (g, w, h) => drawNote(g, w, h, { title: 'Finish mine.', lines: NOTE_TEXT.wren, size: 21 }), { ppm: 900 }), 'note');
  // A pencil pot on a stool (hints)
  const pot = (x, y, z, room) => {
    const p = add(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.15, 12), fill(COLORS.door)));
    p.position.set(x, y + 0.075, z); edges(p, INK, 30);
    touch(p, 'pot', { room });
    [[-0.03, 0.02, 0.15], [0.025, -0.015, -0.12], [0.0, 0.03, 0.05]].forEach(([dx, dz, tilt]) => {
      const pencil = same(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.24, 6), fill(COLORS.sun)), p);
      pencil.position.set(x + dx, y + 0.2, z + dz); pencil.rotation.set(tilt, 0, -tilt); add(pencil);
    });
    const hit = same(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.36, 0.22), HIDDEN), p);
    hit.position.set(x, y + 0.18, z); add(hit);
    same(sheet(0.24, 0.08, [x, y + 0.42, z], 's', (g, w, h2) => drawLabel(g, w, h2, 'ASK THE MARGIN', { size: h2 * 0.5, color: COLORS.sun }), { frame: false, transparent: true }), p).userData.billboard = true;
    return p;
  };
  box([-4.75, 0, -4.75], [-4.25, 0.55, -4.25], COLORS.door);
  m.potStudio = pot(-4.5, 0.55, -4.5, 'studio');
  // A door drawn in pencil on the Studio's west wall: Wren's old thought, never inked
  {
    const pencilDoor = add(outline([-5.0, 0, -1.0], [-4.99, 2.0, -0.2], PENCIL));
    pencilDoor.position.x = -4.99;
    const hit = touch(blocker([-5.0, 0.2, -1.0], [-4.95, 2.0, -0.2]), 'pencil');
    hit.userData.collider = false;
  }

  // ---------- The Workshop ----------
  // The workbench, with the 1:20 model of the house and the scale rule
  {
    for (const [x, z] of [[2.25, -1.95], [4.15, -1.95], [2.25, -1.25], [4.15, -1.25]]) deco([x - 0.04, 0, z - 0.04], [x + 0.04, 0.86, z + 0.04], COLORS.dark);
    box([2.2, 0.86, -2.0], [4.2, 0.9, -1.2], COLORS.door);
    blocker([2.2, 0, -2.0], [4.2, 0.86, -1.2]);
    // the model: 10 m at 1:20 is 0.5 m; walls 3 m and 5 m tall are 0.15 and 0.25
    const M = new THREE.Group();
    M.position.set(2.75, 0.91, -1.6); // on its base, 1 cm above the bench
    add(M);
    const k = 1 / 20, t = 0.008;
    const mb = (x0, z0, x1, z1, hgt) => box([x0 * k, 0, z0 * k], [x1 * k, hgt * k, z1 * k], COLORS.wall, { collider: false, parent: M, line: INK });
    const base = box([-5.4 * k, -0.01, -5.4 * k], [5.4 * k, 0, 5.4 * k], COLORS.dark, { collider: false, parent: M, line: FAINT });
    touch(base, 'model');
    const walls = [
      mb(-5, -5, 5, -5 + t / k, 3), mb(-5, -5, -5 + t / k, 0, 3), mb(5 - t / k, -5, 5, 0, 3), mb(-t / 2 / k, -5, t / 2 / k, 0, 3),
      mb(-5, 0, -5 + t / k, 5, 5), mb(5 - t / k, 0, 5, 5, 5), mb(-5, 5 - t / k, -1.6, 5, 5), mb(-0.4, 5 - t / k, 5, 5, 5),
      mb(-5, -t / 2 / k, -2.9, t / 2 / k, 5), mb(-2.1, -t / 2 / k, 1.8, t / 2 / k, 5), mb(3.2, -t / 2 / k, 5, t / 2 / k, 5),
      mb(2, 0, 5, 5, 0.1).translateY(2.65 * k),
    ];
    for (const w of walls) same(w, base);
    // Door B's bit of wall snapped off and lies beside the model
    const bit = same(box([0, 0, 0], [1.4 * k, 3.2 * k, t], COLORS.wall, { collider: false, parent: M }), base);
    bit.position.set(0.32, 0.004, 0.18); bit.rotation.set(-Math.PI / 2, 0, 0.4);
    same(sheet(0.3, 0.08, [0, 0.001, 0.29], 'up', (g, w, h2) => drawLabel(g, w, h2, 'MODEL · 1:20', { size: h2 * 0.55 }), { frame: false, transparent: true, parent: M }), base);
    const hit = same(new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.3, 0.58), HIDDEN), base);
    hit.position.set(0, 0.15, 0); M.add(hit);
    anchor('workbench', [3.75, 0.902, -1.55]);
    m.model = base;
  }
  m.potWorkshop = pot(4.05, 0.9, -1.33, 'workshop');
  // The gear wall: a board with four pegs (P1..P4), the rack of six gears below, and a crank
  {
    const board = sheet(2.4, 1.4, [2.2, 1.6, -4.995], 's', (g, w, h) => {
      g.fillStyle = COLORS.dark; g.fillRect(0, 0, w, h);
      const ppm = w / 2.4;
      const X = (x) => (x - 1.0) * ppm, Y = (y) => (2.3 - y) * ppm;
      g.font = `600 ${0.07 * ppm}px "IBM Plex Mono", monospace`; g.fillStyle = COLORS.ink; g.textAlign = 'center';
      PEGS.forEach(([x], i) => g.fillText(`P${i + 1}`, X(x), Y(1.95 - 0.33)));
      RACK.forEach(([x], i) => g.fillText(`Ø${GEAR_RACK[i]}`, X(x), Y(0.95)));
      g.font = `${0.09 * ppm}px "Architects Daughter", cursive`; g.textAlign = 'left';
      g.fillText('GEAR TRAIN · LANTERN CLOCKWORK', X(1.08), Y(2.2));
      g.fillText('RACK', X(1.08), Y(1.5));
      g.strokeStyle = 'rgba(234,244,255,0.35)'; g.setLineDash([10, 8]); g.lineWidth = 3;
      g.beginPath(); g.moveTo(X(1.05), Y(1.55)); g.lineTo(X(3.35), Y(1.55)); g.stroke();
    }, { ppm: 500 });
    touch(board, 'gears');
    PEGS.forEach((p) => { const peg = same(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.1, 10), fill(COLORS.ink)), board); peg.position.set(p[0], p[1], -4.95); peg.rotation.x = Math.PI / 2; add(peg); });
    RACK.forEach((p) => { const hook = same(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 8), fill(COLORS.ink)), board); hook.position.set(p[0], p[1], -4.96); hook.rotation.x = Math.PI / 2; add(hook); });
    m.gears = GEAR_RACK.map((d, i) => {
      const gear = same(new THREE.Mesh(gearGeometry(gearRadius(d)), fill(COLORS.door)), board);
      edges(gear, INK, 30);
      gear.position.set(...RACK[i]);
      gear.position.z = -4.915;
      gear.userData.diameter = d;
      return add(gear);
    });
    // the crank
    const crank = add(new THREE.Group());
    crank.position.set(3.2, 1.95, -4.92);
    const disc = same(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 14), fill(COLORS.door)), board);
    disc.rotation.x = Math.PI / 2; edges(disc, INK, 40); crank.add(disc);
    const arm = same(new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.14, 0.02), fill(COLORS.ink)), board);
    arm.position.set(0, 0.07, 0.03); crank.add(arm);
    const knob = same(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.07, 8), fill(COLORS.sun)), board);
    knob.position.set(0, 0.14, 0.07); knob.rotation.x = Math.PI / 2; crank.add(knob);
    m.crank = crank;
    // until the gear train is drawn (both sheets on the light table) the crank is only a dashed outline
    m.crankDash = add(outline([3.13, 1.88, -4.95], [3.27, 2.13, -4.86], dashed()));
    m.gearBoard = board;
  }
  // The clock cabinet: locked by the clockwork; the lens waits inside
  {
    const [x0, x1, z0, z1] = [3.8, 4.8, -5.0, -4.5];
    box([x0, 0, z0], [x0 + 0.05, 2.2, z1], COLORS.door, { collider: false });
    box([x1 - 0.05, 0, z0], [x1, 2.2, z1], COLORS.door, { collider: false });
    box([x0, 2.2, z0], [x1, 2.28, z1 + 0.02], COLORS.door, { collider: false });
    box([x0 + 0.05, 0, z0], [x1 - 0.05, 0.2, z1], COLORS.door, { collider: false });
    box([x0 + 0.05, 0.85, z0], [x1 - 0.05, 0.9, z1 - 0.04], COLORS.dark, { collider: false });
    box([x0 + 0.05, 1.62, z0], [x1 - 0.05, 2.2, z1], COLORS.door, { collider: false });
    blocker([x0, 0, z0], [x1, 2.28, z1]);
    const face = sheet(0.46, 0.46, [(x0 + x1) / 2, 1.91, z1 + 0.003], 's', drawClock, { ppm: 600, frame: false, transparent: true });
    m.cabinetFace = face;
    // the pendulum
    const pend = add(new THREE.Group());
    pend.position.set((x0 + x1) / 2, 1.58, -4.8);
    const rod = deco([-0.006, -0.5, -0.006], [0.006, 0, 0.006], COLORS.ink, { parent: pend, line: null });
    const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.015, 16), fill(COLORS.sun));
    bob.rotation.x = Math.PI / 2; bob.position.y = -0.52; edges(bob, FAINT, 40); pend.add(bob);
    m.pendulum = pend;
    // the glass door
    const pivot = add(new THREE.Group());
    pivot.position.set(x0 + 0.05, 0, z1 + 0.02);
    const glass = box([0, 0.2, -0.015], [x1 - x0 - 0.1, 1.62, 0.015], fill('#9fc4f0', { transparent: true, opacity: 0.22, depthWrite: false }), { collider: false, parent: pivot });
    touch(glass, 'cabinet');
    same(face, glass);
    const lock = same(deco([x1 - x0 - 0.16, 0.85, 0.015], [x1 - x0 - 0.12, 0.97, 0.03], COLORS.sun, { parent: pivot, line: FAINT }), glass);
    m.cabinetDoor = pivot;
    m.cabinetLock = lock;
    anchor('clock-cabinet', [(x0 + x1) / 2, 0.902, -4.75]);
  }
  // The pinboard: the job ticket, Wren's Rules and tracing sheet 2
  {
    box([4.96, 0.95, -3.35], [5, 2.15, -0.9], COLORS.dark, { collider: false });
    m.ticket = touch(sheet(0.5, 0.72, [4.955, 1.55, -2.95], 'w', drawTicket, { ppm: 1000 }), 'ticket');
    touch(sheet(0.52, 0.5, [4.955, 1.6, -2.25], 'w', (g, w, h) => drawNote(g, w, h, { title: 'Wren\'s Rules', lines: NOTE_TEXT.rules, size: 18 }), { ppm: 1000 }), 'rules');
    anchor('pinboard', [4.945, 1.55, -1.45], [0, 0, Math.PI / 2]);
  }

  // ---------- The Hall ----------
  // The light table: the tracing sheets go on it
  {
    for (const [x, z] of [[-0.85, 1.75], [0.25, 1.75], [-0.85, 2.45], [0.25, 2.45]]) deco([x - 0.03, 0, z - 0.03], [x + 0.03, 0.84, z + 0.03], COLORS.dark);
    const frame = box([-0.9, 0.84, 1.7], [0.3, 0.9, 2.5], COLORS.door);
    blocker([-0.9, 0, 1.7], [0.3, 0.84, 2.5]);
    const top = sheet(1.1, 0.7, [-0.3, 0.902, 2.1], 'up', drawOverlay, { ppm: 700 });
    touch(top, 'light-table');
    same(frame, top);
    anchor('light-table', [-0.3, 0.905, 2.1]);
    m.lightTop = top;
  }
  // Wren's elevation drawing on the west wall: the lantern writes the date on it
  m.elevation = touch(sheet(2.6, 1.6, [-4.995, 1.75, 2.5], 'e', drawElevation, { ppm: 500 }), 'elevation');
  // the margin note and the clock on the Hall side of the north wall
  touch(sheet(0.6, 0.44, [-1.25, 1.55, 0.103], 's', (g, w, h) => drawNote(g, w, h, { title: 'In the margin', lines: NOTE_TEXT.hall, size: 19 }), { ppm: 900 }), 'hall-note');
  m.clock = touch(sheet(0.62, 0.62, [-0.15, 3.0, 0.104], 's', drawClock, { ppm: 600, frame: false, transparent: true }), 'clock');
  // Grid bubbles: column letters along the north and south walls, row numbers down the sides
  for (let i = 0; i < 10; i++) {
    const x = -4.5 + i;
    sheet(0.4, 0.4, [x, 3.55, 0.104], 's', (g, w, h) => drawBubble(g, w, h, GRID_COLS[i]), { ppm: 300, frame: false, transparent: true });
    sheet(0.4, 0.4, [x, 3.2, 4.996], 'n', (g, w, h) => drawBubble(g, w, h, GRID_COLS[i]), { ppm: 300, frame: false, transparent: true });
  }
  for (let r = 6; r <= 10; r++) {
    const z = r - 5 - 0.5;
    sheet(0.4, 0.4, [-4.996, 3.1, z], 'e', (g, w, h) => drawBubble(g, w, h, String(r)), { ppm: 300, frame: false, transparent: true });
    sheet(0.4, 0.4, [4.996, 3.6, z], 'w', (g, w, h) => drawBubble(g, w, h, String(r)), { ppm: 300, frame: false, transparent: true });
  }
  // The pencil pot in the Hall
  box([-4.75, 0, 4.25], [-4.25, 0.75, 4.75], COLORS.door);
  m.potHall = pot(-4.5, 0.75, 4.5, 'hall');
  // The floor: in Act 2 a loose board can be lifted anywhere in the Hall (only C8 has the key)
  m.floor = touch(new THREE.Mesh(new THREE.PlaneGeometry(10, 4.9), HIDDEN), 'floor');
  m.floor.rotation.x = -Math.PI / 2;
  m.floor.position.set(0, 0.006, 2.55);
  add(m.floor);
  m.floor.visible = false;
  // the lifted board at C8
  m.board = deco([-2.95, 0, 2.38], [-2.05, 0.03, 2.62], COLORS.door);
  m.board.visible = false;
  anchor('floor-c8', [-2.5, 0.006, 2.5]);
  // A door drawn in pencil on the east wall, under the gallery: never inked
  {
    add(outline([4.99, 0, 3.0], [5.0, 2.0, 3.9], PENCIL));
    const hit = touch(blocker([4.95, 0.2, 3.0], [5.0, 2.0, 3.9]), 'pencil');
    hit.userData.collider = false;
  }

  // ---------- The stair (dashed until the risers are counted) and the gallery ----------
  {
    const { x0, x1, z0, steps, run, rise } = STAIR;
    m.steps = [];
    const dash = new THREE.Group();
    for (let i = 1; i <= steps; i++) {
      const min = [x0, 0, z0 + (i - 1) * run], max = [x1, i * rise, z0 + i * run];
      const step = box(min, max, COLORS.door);
      step.visible = false;
      m.steps.push(step);
      dash.add(outline(min, max, dashed()));
    }
    const landing = box([x0, 0, LANDING_Z], [x1, GALLERY_Y, 5], COLORS.door);
    landing.visible = false;
    m.steps.push(landing);
    dash.add(outline([x0, 0, LANDING_Z], [x1, GALLERY_Y, 5], dashed()));
    add(dash);
    m.stairDash = dash;
    m.stairBlock = touch(blocker([x0, 0, z0], [x1, GALLERY_Y, 5]), 'stair');
    m.stairTag = same(sheet(0.56, 0.3, [1.5, 1.45, 0.103], 's', drawTag, { ppm: 800 }), m.stairBlock);
    // the handrail up the open (west) side, drawn as a line
    const rail = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x0, 0.95, z0), new THREE.Vector3(x0, GALLERY_Y + 0.95, LANDING_Z)]);
    m.stairRail = add(new THREE.LineSegments(rail, INK));
    m.stairRail.visible = false;
  }
  // the gallery: a slab 2.7 m up over the east of the Hall, with a rail along its open edge
  box([2, GALLERY_Y - 0.1, 0.1], [5, GALLERY_Y, 5], COLORS.door);
  box([1.97, GALLERY_Y + 0.95, 0.1], [2.03, GALLERY_Y + 1.0, LANDING_Z], COLORS.door, { collider: false });
  for (let z = 0.4; z < LANDING_Z; z += 0.6) deco([1.98, GALLERY_Y, z - 0.015], [2.02, GALLERY_Y + 0.95, z + 0.015], COLORS.door, { line: FAINT });
  blocker([1.97, GALLERY_Y, 0.1], [2.03, GALLERY_Y + 1.0, LANDING_Z]);
  // The lantern: a lamp with an empty lens ring, facing west
  {
    const [lx, ly, lz] = LANTERN;
    const base = box([lx - 0.25, ly, lz - 0.25], [lx + 0.25, ly + 0.25, lz + 0.25], COLORS.door, { collider: false });
    touch(base, 'lantern');
    blocker([lx - 0.3, ly, lz - 0.3], [lx + 0.3, ly + 1.25, lz + 0.3]);
    const post = same(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.15, 10), fill(COLORS.door)), base);
    post.position.set(lx, ly + 0.32, lz); edges(post, FAINT, 40); add(post);
    const house = same(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.55, 8), fill(COLORS.door, { transparent: true, opacity: 0.55, depthWrite: false })), base);
    house.position.set(lx, ly + 0.67, lz); edges(house, INK); add(house);
    const cap = same(new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.28, 8), fill(COLORS.dark)), base);
    cap.position.set(lx, ly + 1.08, lz); edges(cap, INK); add(cap);
    const ring = same(new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.018, 8, 24), fill(COLORS.sun)), base);
    ring.position.set(lx - 0.29, ly + 0.67, lz); ring.rotation.y = Math.PI / 2; add(ring);
    const hit = same(new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.3, 0.7), HIDDEN), base);
    hit.position.set(lx, ly + 0.62, lz); add(hit);
    anchor('lantern', [lx - 0.29, ly + 0.67, lz], [0, 0, Math.PI / 2]);
    // the glow inside and the beam (they never stop the crosshair)
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), new THREE.MeshBasicMaterial({ color: COLORS.sun }));
    glow.position.set(lx, ly + 0.67, lz); glow.visible = false; glow.raycast = () => {}; add(glow);
    const beamGeo = new THREE.ConeGeometry(0.9, 7, 24, 1, true);
    beamGeo.translate(0, -3.5, 0);
    beamGeo.rotateZ(-Math.PI / 2); // the tip at the lamp, opening along -x (west)
    const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: COLORS.sun, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide }));
    beam.raycast = () => {};
    const beamPivot = add(new THREE.Group());
    beamPivot.position.set(lx, ly + 0.67, lz);
    beamPivot.add(beam);
    beamPivot.visible = false;
    m.lanternGlow = glow;
    m.beam = beamPivot;
    m.lantern = base;
  }

  return { root, interactables, m, anchors };
}

// What each carryable thing looks like: yellow fills (anything you can pick up is yellow)
export function makeItem(id) {
  const g = new THREE.Group();
  const part = (geo, color, pos, rot) => { const o = new THREE.Mesh(geo, fill(color)); o.position.set(...pos); if (rot) o.rotation.set(...rot); edges(o, INK, 30); g.add(o); return o; };
  const Y = COLORS.sun;
  switch (id) {
    case 'calipers':
      part(new THREE.BoxGeometry(0.2, 0.01, 0.02), Y, [0, 0.005, 0]);
      part(new THREE.BoxGeometry(0.015, 0.01, 0.07), Y, [-0.09, 0.005, 0.035]);
      part(new THREE.BoxGeometry(0.015, 0.01, 0.06), Y, [-0.02, 0.005, 0.03]);
      part(new THREE.BoxGeometry(0.03, 0.012, 0.03), COLORS.door, [-0.02, 0.006, 0]);
      break;
    case 'scale-rule':
      part(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 3), Y, [0, 0.012, 0], [0, 0, Math.PI / 2]);
      break;
    case 'brass-key':
      part(new THREE.TorusGeometry(0.022, 0.007, 6, 14), Y, [-0.05, 0.007, 0], [Math.PI / 2, 0, 0]);
      part(new THREE.BoxGeometry(0.07, 0.008, 0.012), Y, [0.0, 0.006, 0]);
      part(new THREE.BoxGeometry(0.01, 0.008, 0.025), Y, [0.03, 0.006, 0.012]);
      part(new THREE.BoxGeometry(0.035, 0.004, 0.025), COLORS.paper, [-0.05, 0.003, 0.04]);
      break;
    case 'sheet-1': case 'sheet-2': {
      const s = part(new THREE.BoxGeometry(0.3, 0.003, 0.21), '#fff1c9', [0, 0.002, 0]);
      const tex = drawing(300, 210, (g2, w, h) => drawOverlay(g2, w, h, { s1: id === 'sheet-1', s2: id === 'sheet-2', bg: '#fff1c9' }));
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.2), new THREE.MeshBasicMaterial({ map: tex }));
      face.rotation.x = -Math.PI / 2; face.position.y = 0.0045;
      s.add(face);
      break;
    }
    case 'lens':
      part(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 24), Y, [0, 0.02, 0]);
      for (const r of [0.05, 0.09]) { const ring = part(new THREE.TorusGeometry(r, 0.004, 4, 24), COLORS.ink, [0, 0.042, 0], [Math.PI / 2, 0, 0]); ring.children[0].visible = false; }
      break;
  }
  const hit = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.3), HIDDEN);
  hit.position.y = 0.04;
  g.add(hit);
  return g;
}

export { NOTES, PAL };
