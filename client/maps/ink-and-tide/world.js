// Ink & Tide's Tide-House: a printmakers' workshop on stilts over Kasumi Bay, built like a
// woodblock print (flat toon color, sumi keylines). Pure geometry: client.js brings it to life
// from the room state. Coordinates: x east, y up, z south; yaw 0 looks north (-z).
//
//   Print Room    x -8..8, z -6..0   (moon window north; shelf, chart, press, inking table,
//                                     the drying line on the west wall, the screen to the east)
//   Carving Room  x -8..0, z 0..6    (door from the Print Room at x -4, crest lock; west window)
//   Tide Deck     x  0..8, z 0..6    (door at x 4, brass lock; open to the bay east and south)
//
// Across the water, a bell in each direction: the Lighthouse north, the Hill Temple east, the
// Harbor south and the Pine Spit west, each seen from one place in the house.
import * as THREE from 'three';
import { boxBetween, interactive } from '../kit.js';
import {
  drawing, PAL, drawWood, drawWall, drawShoji, drawWater, drawSky, drawView, drawChart, drawLetter, drawSketch, drawTag, drawSign,
  drawKeyBlock, drawColorBlock, drawPrint, drawBoxSide, drawSketchbook, seigaiha, write, slice, drawDayPainting, drawNightPainting,
  drawRoomPainting, drawCrest, drawMirrored,
} from './textures.js';
import { VIEWS, PIGMENTS, PIGMENT_IDS, STORY, PANELS, BELLS, TIDE_MARKS, KEY_BLOCK_IDS, CRESTS } from './data.js';

export const H = 3.0; // wall height
export const DOOR = { w: 1.2, h: 2.2 };
export const DOORS = { carving: { x: -4, z: 0 }, deck: { x: 4, z: 0 } };
export const WATER = { low: -2.6, high: -0.3 };
export const SCREEN = { x: 5.6, z0: -4.6, step: 0.53, r: 0.28, y0: 0.4, h: 1.5 };
export const CUSHION = [3.6, 0, -3.0];
// The bells across the bay: where each stands and where its lantern is
export const BELL_SPOTS = {
  lighthouse: { pos: [0, 0, -62], lamp: [0, 9.6, -62], pitch: 1.0 },
  temple: { pos: [62, 0, 3], lamp: [58.6, 5.0, 3], pitch: 0.75 },
  harbor: { pos: [4, 0, 62], lamp: [4, 5.0, 62], pitch: 1.25 },
  pine: { pos: [-62, 0, 3], lamp: [-59.8, 3.4, 3], pitch: 0.9 },
};
export const HIDDEN = new THREE.MeshBasicMaterial({ visible: false });
export const screenFaceY = (k) => -Math.PI / 2 - (k + 0.5) * ((Math.PI * 2) / 3); // a prism's turn to show face k to the cushion

// ---------- Materials: flat ink in two tones, and sumi keylines ----------
const steps = new THREE.DataTexture(new Uint8Array([150, 255]), 2, 1, THREE.RedFormat);
steps.minFilter = steps.magFilter = THREE.NearestFilter;
steps.needsUpdate = true;
const mats = new Map();
export function toon(color, opts = {}) {
  const key = (typeof color === 'string' ? color : color.uuid) + JSON.stringify(Object.keys(opts).map((k) => [k, opts[k]?.uuid ?? opts[k]]));
  if (!mats.has(key)) mats.set(key, new THREE.MeshToonMaterial({ color: typeof color === 'string' ? color : '#ffffff', map: typeof color === 'string' ? null : color, gradientMap: steps, ...opts }));
  return mats.get(key);
}
export const SUMI = new THREE.MeshBasicMaterial({ color: PAL.sumi, side: THREE.BackSide });
// A keyline: a slightly bigger sumi copy of the mesh, turned inside out
export function keyline(mesh, t = 0.02) {
  const geo = mesh.geometry;
  geo.computeBoundingBox();
  const s = new THREE.Vector3();
  geo.boundingBox.getSize(s);
  const hull = new THREE.Mesh(geo, SUMI);
  hull.scale.set((s.x + 2 * t) / Math.max(s.x, 1e-3), (s.y + 2 * t) / Math.max(s.y, 1e-3), (s.z + 2 * t) / Math.max(s.z, 1e-3));
  hull.raycast = () => {};
  hull.castShadow = false;
  mesh.add(hull);
  return mesh;
}
const tiles = {};
function tiled(name, w, h, draw, repeat = [1, 1]) {
  if (!tiles[name]) {
    tiles[name] = drawing(w, h, draw);
    tiles[name].wrapS = tiles[name].wrapT = THREE.RepeatWrapping;
    tiles[name].repeat.set(...repeat);
  }
  return tiles[name];
}
// World-aligned UVs for a box, so a texture keeps one scale (meters per tile) whatever its size
function worldUV(geo, center, tile) {
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const face = Math.floor(i / 4);
    const x = pos.getX(i) + center[0], y = pos.getY(i) + center[1], z = pos.getZ(i) + center[2];
    const [u, v] = face < 2 ? [z, y] : face < 4 ? [x, z] : [x, y];
    uv.setXY(i, u / tile[0], v / tile[1]);
  }
  uv.needsUpdate = true;
}

export function buildWorld() {
  const root = new THREE.Group();
  const interactables = [];
  const m = { doors: {}, lanterns: [], prisms: [], bells: {}, jars: {}, boxSides: {} }; // named things client.js changes
  const anchors = {}; // where items sit: place -> [{ pos, rot }, ...]

  const add = (o, parent = root) => { parent.add(o); return o; };
  const FACE = { s: [0, 0, 0], n: [0, Math.PI, 0], e: [0, Math.PI / 2, 0], w: [0, -Math.PI / 2, 0], up: [-Math.PI / 2, 0, 0] };
  const place = (o, pos, face = 's', parent = root) => { o.position.set(...pos); o.rotation.set(...(Array.isArray(face) ? face : FACE[face])); return add(o, parent); };
  const mesh = (geo, material, pos, rot = [0, 0, 0], parent = root, { line = 0, shadow = true } = {}) => {
    const o = place(new THREE.Mesh(geo, typeof material === 'string' ? toon(material) : material), pos, rot, parent);
    o.castShadow = o.receiveShadow = shadow;
    if (line) keyline(o, line);
    return o;
  };
  // A box between two corners: textured with world UVs (tile in meters) or a flat color
  const box = (min, max, material, { collider = true, tile = null, line = 0, parent = root, shadow = true } = {}) => {
    const mtl = typeof material === 'string' ? toon(material) : material;
    const b = boxBetween(min, max, mtl, { collider, shadow });
    if (tile) worldUV(b.geometry, b.position.toArray(), tile);
    if (line) keyline(b, line);
    return add(b, parent);
  };
  const deco = (min, max, material, opts = {}) => box(min, max, material, { ...opts, collider: false });
  const blocker = (min, max) => add(boxBetween(min, max, HIDDEN, { collider: true, shadow: false }));
  // A picture drawn on a canvas (px per meter)
  const sheet = (w, h, pos, face, draw, { ppm = 400, parent = root, transparent = false } = {}) => {
    const t = drawing(Math.round(w * ppm), Math.round(h * ppm), draw);
    const p = place(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshToonMaterial({ map: t, gradientMap: steps, transparent, alphaTest: transparent ? 0.05 : 0 })), pos, face, parent);
    p.receiveShadow = true;
    p.userData.tex = t;
    return p;
  };
  const touch = (obj, id, extra) => { interactive(obj, id, extra); interactables.push(obj); return obj; };
  const hitBox = (min, max, id, extra) => touch(add(boxBetween(min, max, HIDDEN, { collider: false, shadow: false })), id, extra);
  const anchor = (name, pos, rot = [0, 0, 0]) => { (anchors[name] ??= []).push({ pos, rot }); };

  const WALL = toon(tiled('wall', 512, 512, (g, w, h) => drawWall(g, w, h, { seed: 3 }), [1, 1]));
  const FLOOR = toon(tiled('floor', 512, 512, (g, w, h) => drawWood(g, w, h, { seed: 4, base: '#d6b98a', line: '#b8966a', planks: 4, gap: 'rgba(127,90,54,0.7)' })));
  const DECK = toon(tiled('deck', 512, 512, (g, w, h) => drawWood(g, w, h, { seed: 6, base: '#a8794a', line: '#7f5a36', planks: 5 })));
  const BEAM = toon(tiled('beam', 256, 256, (g, w, h) => drawWood(g, w, h, { seed: 7, base: PAL.woodDark, line: '#5e4128' })));
  const WOOD = toon(tiled('wood', 256, 256, (g, w, h) => drawWood(g, w, h, { seed: 8 })));
  const ROOF = toon(tiled('roof', 512, 256, (g, w, h) => seigaiha(g, w, h, { r: 32, ink: '#3a4f66', paper: '#4a6480', rings: 3 })));

  // ---------- The floor, the deck, the stilts ----------
  box([-8.15, -0.25, -6.15], [8.15, 0, 0.075], FLOOR, { tile: [2.4, 2.4] });
  box([-8.15, -0.25, 0.075], [0, 0, 6.15], FLOOR, { tile: [2.4, 2.4] });
  box([0, -0.25, 0.075], [8.2, 0, 6.2], DECK, { tile: [2, 2] });
  for (let x = -7.6; x <= 7.7; x += 2.5) for (let z = -5.6; z <= 5.8; z += 2.85) {
    mesh(new THREE.CylinderGeometry(0.16, 0.2, 5, 8), BEAM, [x, -2.7, z], undefined, root, { line: 0.025 });
  }
  // cross-bracing under the floor
  for (let z = -5.6; z <= 5.8; z += 2.85) deco([-7.8, -1.2, z - 0.06], [7.9, -1.0, z + 0.06], BEAM);

  // ---------- Walls ----------
  const T = 0.15;
  const wall = (min, max) => box(min, max, WALL, { tile: [3, H] });
  // north wall with the round moon window (a square hole, then a round frame over it)
  wall([-8.15, 0, -6.15], [-0.75, H, -6]);
  wall([0.75, 0, -6.15], [8.15, H, -6]);
  wall([-0.75, 0, -6.15], [0.75, 0.85, -6]);
  wall([-0.75, 2.35, -6.15], [0.75, H, -6]);
  {
    const s = new THREE.Shape();
    s.moveTo(-0.76, -0.76); s.lineTo(0.76, -0.76); s.lineTo(0.76, 0.76); s.lineTo(-0.76, 0.76); s.lineTo(-0.76, -0.76);
    const hole = new THREE.Path(); hole.absarc(0, 0, 0.68, 0, Math.PI * 2, true); s.holes.push(hole);
    const geo = new THREE.ShapeGeometry(s, 48);
    mesh(geo, toon('#e8dcc0', { side: THREE.DoubleSide }), [0, 1.6, -5.995], undefined, root, { shadow: false });
    mesh(geo, toon('#e8dcc0', { side: THREE.DoubleSide }), [0, 1.6, -6.155], undefined, root, { shadow: false });
    mesh(new THREE.TorusGeometry(0.69, 0.045, 8, 48), BEAM, [0, 1.6, -5.99]);
    mesh(new THREE.TorusGeometry(0.69, 0.03, 8, 48), toon(PAL.sumi), [0, 1.6, -6.16]);
    // two thin bamboo bars across it
    for (const y of [1.25, 1.95]) mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.36, 6), toon('#b9a25e'), [0, y, -6.07], [0, 0, Math.PI / 2], root, { line: 0.008 });
    hitBox([-0.75, 0.85, -6.2], [0.75, 2.35, -5.95], 'moon-window');
  }
  // west wall, with the Carving Room's window (Pine Spit)
  wall([-8.15, 0, -6.15], [-8, H, 2.4]);
  wall([-8.15, 0, 3.6], [-8, H, 6.15]);
  wall([-8.15, 0, 2.4], [-8, 1.0, 3.6]);
  wall([-8.15, 2.0, 2.4], [-8, H, 3.6]);
  for (const z of [2.75, 3.25]) mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.0, 6), toon('#b9a25e'), [-8.07, 1.5, z], undefined, root, { line: 0.008 });
  deco([-8.2, 0.95, 2.35], [-7.95, 1.0, 3.65], BEAM, { line: 0.01 });
  deco([-8.2, 2.0, 2.35], [-7.95, 2.05, 3.65], BEAM, { line: 0.01 });
  blocker([-8.2, 1.0, 2.4], [-7.95, 2.0, 3.6]);
  hitBox([-8.2, 1.0, 2.4], [-7.9, 2.0, 3.6], 'west-window');
  // east wall of the Print Room; south wall of the Carving Room
  wall([8, 0, -6.15], [8.15, H, 0.075]);
  wall([-8.15, 0, 6], [0.075, H, 6.15]);
  // the wall between the two rooms and the deck (x = 0), and the partition (z = 0) with two doors
  wall([-0.075, 0, 0.075], [0.075, H, 6]);
  const dx = DOOR.w / 2;
  wall([-8, 0, -T / 2], [DOORS.carving.x - dx, H, T / 2]);
  wall([DOORS.carving.x + dx, 0, -T / 2], [DOORS.deck.x - dx, H, T / 2]);
  wall([DOORS.deck.x + dx, 0, -T / 2], [8, H, T / 2]);
  wall([DOORS.carving.x - dx, DOOR.h, -T / 2], [DOORS.carving.x + dx, H, T / 2]);
  wall([DOORS.deck.x - dx, DOOR.h, -T / 2], [DOORS.deck.x + dx, H, T / 2]);
  // beams along the tops of the walls, and posts at the corners
  for (const [a, b] of [[[-8, H - 0.2, -6], [8, H, -5.85]], [[-8, H - 0.2, -0.15], [8, H, 0.15]], [[-8, H - 0.2, -6], [-7.85, H, 6]], [[7.85, H - 0.2, -6], [8, H, 0]], [[-8, H - 0.2, 5.85], [0, H, 6]]]) deco(a, b, BEAM, { tile: [1, 1] });
  // ceilings and the roof (the deck is open to the sky)
  deco([-8.15, H, -6.15], [8.15, H + 0.12, 0.075], toon('#d8c6a0'), { tile: [2, 2] });
  deco([-8.15, H, 0.075], [0.075, H + 0.12, 6.15], toon('#d8c6a0'), { tile: [2, 2] });
  {
    // a low hipped roof of indigo tiles, a little eave all round
    const roof = (x0, x1, z0, z1, lift = 0) => {
      const w = x1 - x0 + 1.2, d = z1 - z0 + 1.2;
      const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1, false, Math.PI / 4);
      const o = mesh(g, ROOF, [(x0 + x1) / 2, H + 0.12 + 0.6 + lift, (z0 + z1) / 2], undefined, root, { line: 0.03 });
      o.scale.set(w, 1.2, d);
    };
    roof(-8.15, 8.15, -6.15, 0.075);
    roof(-8.15, 0.075, 0.075, 6.15, 0.03); // a touch higher, so the two eaves never share a plane
  }

  // ---------- The doors: sliding panels, each with a lock ----------
  for (const [name, d] of Object.entries(DOORS)) {
    const g = place(new THREE.Group(), [d.x, 0, -T / 2 - 0.04]);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(DOOR.w, DOOR.h, 0.05), toon(tiled(`door-${name}`, 256, 470, (gg, w, h) => drawShoji(gg, w, h, { cols: 3, rows: 6, glow: name === 'carving' ? '#efe3c6' : '#e6dcc8' }))));
    panel.position.set(0, DOOR.h / 2, 0);
    panel.castShadow = panel.receiveShadow = true;
    keyline(panel, 0.015);
    g.add(panel);
    touch(panel, 'door', { door: name });
    const block = blocker([d.x - dx, 0, -T / 2], [d.x + dx, DOOR.h, T / 2]);
    // the lock: crest wheels (carving) or a brass lock (deck), on the Print Room side
    const lock = place(new THREE.Group(), [dx - 0.22, 1.1, -0.04], 's', g);
    if (name === 'carving') {
      mesh(new THREE.BoxGeometry(0.3, 0.42, 0.06), toon(PAL.woodDark), [0, 0, 0], undefined, lock, { line: 0.01 });
      m.crestWheels = [];
      for (let i = 0; i < 4; i++) {
        const t = drawing(96, 96, (gg, w, h, crest = CRESTS[0]) => { gg.fillStyle = PAL.paper; gg.fillRect(0, 0, w, h); drawCrest(gg, w / 2, h / 2, w * 0.86, crest); });
        const face = new THREE.Mesh(new THREE.CircleGeometry(0.045, 20), new THREE.MeshBasicMaterial({ map: t }));
        face.position.set(0, 0.15 - i * 0.1, -0.035); face.rotation.y = Math.PI;
        lock.add(face);
        face.userData.tex = t;
        m.crestWheels.push(face);
      }
      sheet(0.24, 0.16, [0, -0.36, -0.03], 'n', (gg, w, h) => drawTag(gg, w, h, STORY.crestTag), { ppm: 1100, parent: lock });
      touch(add(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.7, 0.12), HIDDEN), lock), 'crest-lock').position.set(0, -0.1, 0);
    } else {
      mesh(new THREE.BoxGeometry(0.12, 0.16, 0.05), toon('#c9a04a'), [0, 0, -0.01], undefined, lock, { line: 0.008 });
      mesh(new THREE.TorusGeometry(0.04, 0.012, 6, 12, Math.PI), toon('#9a7a38'), [0, 0.09, -0.01], undefined, lock);
      mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.01, 8), toon(PAL.sumi), [0, -0.02, -0.04], [Math.PI / 2, 0, 0], lock);
      touch(add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.12), HIDDEN), lock), 'deck-lock');
    }
    m.doors[name] = { group: g, panel, block, lock, x: d.x };
    // a room sign over each door
    sheet(0.9, 0.24, [d.x, DOOR.h + 0.35, -T / 2 - 0.005], 'n', (gg, w, h) => drawSign(gg, w, h, name === 'carving' ? 'Carving Room' : 'Tide Deck', { bg: name === 'carving' ? PAL.indigo : PAL.red }), { ppm: 500 });
  }

  // ---------- Lanterns: paper chochin with a warm light (client.js sways them) ----------
  const lantern = (pos, { power = 6, range = 9, parent = root, color = '#f3d9a4' } = {}) => {
    const g = place(new THREE.Group(), pos, 's', parent);
    mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.4, 4), toon(PAL.sumi), [0, 0.4, 0], undefined, g);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), new THREE.MeshBasicMaterial({ color }));
    body.scale.y = 1.3; g.add(body); keyline(body, 0.012);
    for (const y of [-0.27, 0.27]) mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 12), toon(PAL.sumi), [0, y, 0], undefined, g);
    const light = new THREE.PointLight('#ffd9a0', power, range, 1.4);
    g.add(light);
    m.lanterns.push({ group: g, light, base: power });
    return g;
  };
  lantern([-4.5, 2.35, -3.2]);
  lantern([1.6, 2.35, -3.0]);
  lantern([5.2, 2.35, -1.2], { power: 4 });
  lantern([-4.2, 2.35, 3.0]);
  lantern([-1.6, 2.35, 4.6], { power: 4 });
  lantern([6.8, 2.1, 5.2], { power: 5, color: '#f6c98a' }); // on the deck, on a pole
  mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.6, 6), BEAM, [7.4, 1.3, 5.4], undefined, root, { line: 0.01 });
  deco([6.8, 2.55, 5.37], [7.42, 2.6, 5.43], BEAM);

  // ---------- The Print Room ----------
  // The pigment shelf: eight jars along the north wall (the key hides in the indigo one)
  {
    const x0 = -7.4, x1 = -4.6;
    box([x0 + 0.05, 0, -5.98], [x1 - 0.05, 0.08, -5.55], WOOD, { line: 0.01 });
    for (const y of [0.95, 1.6]) box([x0 + 0.05, y - 0.05, -5.98], [x1 - 0.05, y, -5.55], WOOD, { line: 0.01 });
    for (const x of [x0, x1 - 0.05]) box([x, 0, -5.98], [x + 0.05, 1.65, -5.55], WOOD, { line: 0.01 });
    PIGMENT_IDS.forEach((id, i) => {
      const x = x0 + 0.2 + i * ((x1 - x0 - 0.4) / 7);
      const jar = place(new THREE.Group(), [x, 0.95, -5.76]);
      mesh(new THREE.CylinderGeometry(0.1, 0.085, 0.2, 14), toon(PIGMENTS[id].color), [0, 0.1, 0], undefined, jar, { line: 0.012 });
      mesh(new THREE.CylinderGeometry(0.075, 0.1, 0.04, 14), toon(PIGMENTS[id].color), [0, 0.22, 0], undefined, jar);
      mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 14), toon(PAL.woodDark), [0, 0.255, 0], undefined, jar, { line: 0.008 });
      sheet(0.12, 0.06, [0, 0.08, 0.1], 's', (g, w, h) => { g.fillStyle = PAL.paper; g.fillRect(0, 0, w, h); write(g, PIGMENTS[id].name, w / 2, h * 0.68, { size: 30, align: 'center', weight: 700, max: w * 0.9 }); }, { ppm: 1500, parent: jar });
      const hit = add(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.3), HIDDEN), jar);
      hit.position.y = 0.15;
      touch(hit, 'jar', { pigment: id });
      m.jars[id] = jar;
      if (id === 'indigo') anchor('jar-indigo', [x, 1.23, -5.72], [0, 0.4, 0]);
    });
    // spare things on the top shelf: rolled paper, brushes in a pot
    for (let i = 0; i < 4; i++) mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 10), toon(PAL.paper), [-7.1 + i * 0.12, 1.65, -5.75], [0, 0, Math.PI / 2], root, { line: 0.008 });
    mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.18, 10), toon(PAL.indigo), [-5.2, 1.69, -5.75], undefined, root, { line: 0.01 });
    for (let i = 0; i < 5; i++) mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 4), toon(PAL.woodPale), [-5.2 + Math.sin(i) * 0.03, 1.8, -5.75 + Math.cos(i) * 0.03], [Math.sin(i) * 0.2, 0, Math.cos(i) * 0.2]);
    sheet(1.0, 0.22, [-6.0, 2.05, -5.99], 's', (g, w, h) => drawSign(g, w, h, 'Pigments', { bg: PAL.indigo }), { ppm: 500 });
  }
  // The pigment chart, on the north wall
  m.chart = sheet(1.5, 1.0, [-3.2, 1.6, -5.99], 's', drawChart, { ppm: 700 });
  touch(m.chart, 'chart');
  // The drying line along the west wall: the Seven Views, pegged in no order
  {
    const z0 = -5.3, step = 0.7;
    mesh(new THREE.CylinderGeometry(0.008, 0.008, step * VIEWS.length + 0.2, 4), toon(PAL.sumi), [-7.88, 2.05, z0 + (step * (VIEWS.length - 1)) / 2], [Math.PI / 2, 0, 0]);
    VIEWS.forEach((view, i) => {
      const z = z0 + i * step;
      const p = sheet(0.56, 0.8, [-7.9, 1.62, z], 'e', (g, w, h) => drawView(g, w, h, view), { ppm: 900 });
      touch(p, 'view', { view: i });
      mesh(new THREE.BoxGeometry(0.02, 0.06, 0.03), toon(PAL.woodPale), [-7.88, 2.03, z - 0.2]);
      mesh(new THREE.BoxGeometry(0.02, 0.06, 0.03), toon(PAL.woodPale), [-7.88, 2.03, z + 0.2]);
    });
    sheet(1.4, 0.22, [-7.99, 2.4, -3.2], 'e', (g, w, h) => drawSign(g, w, h, 'Eight Views of Kasumi Bay', { bg: PAL.sumi }), { ppm: 500 });
  }
  // The press: a low bench with the block bed, the registration corner, the baren and the letter
  {
    const [x, z] = [0, -3.0];
    box([x - 1.0, 0.68, z - 0.5], [x + 1.0, 0.76, z + 0.5], WOOD, { line: 0.012 });
    for (const [lx, lz] of [[-0.9, -0.4], [0.9, -0.4], [-0.9, 0.4], [0.9, 0.4]]) box([x + lx - 0.05, 0, z + lz - 0.05], [x + lx + 0.05, 0.68, z + lz + 0.05], BEAM);
    // the bed: a dark board with the kento (an L-shaped hook and a straight) cut into it
    deco([x - 0.55, 0.76, z - 0.28], [x + 0.15, 0.78, z + 0.28], toon('#6b4a2e'), { line: 0.006 });
    deco([x - 0.55, 0.78, z + 0.2], [x - 0.42, 0.8, z + 0.24], toon(PAL.red));
    deco([x - 0.46, 0.78, z + 0.12], [x - 0.42, 0.8, z + 0.24], toon(PAL.red));
    deco([x - 0.1, 0.78, z + 0.2], [x + 0.08, 0.8, z + 0.24], toon(PAL.red));
    anchor('press', [x - 0.2, 0.785, z], [0, 0, 0]);
    anchor('kento', [x - 0.2, 0.815, z - 0.005], [0, 0, 0]);
    anchor('kento', [x + 0.0, 0.83, z + 0.08], [0, 0.3, 0]); // the seal, on the print's corner
    hitBox([x - 0.42, 0.74, z - 0.3], [x + 0.17, 0.95, z + 0.2], 'press');
    m.paperMark = hitBox([x - 0.62, 0.74, z + 0.12], [x - 0.36, 0.95, z + 0.34], 'paper');
    // the baren: a flat round pad wrapped in bamboo sheath
    m.baren = place(new THREE.Group(), [x + 0.55, 0.76, z]);
    mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 20), toon('#c9b16a'), [0, 0.015, 0], undefined, m.baren, { line: 0.008 });
    mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 12, Math.PI), toon('#8a6e3a'), [0, 0.035, 0], [0, 0, 0], m.baren);
    const bh = add(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.34), HIDDEN), m.baren);
    bh.position.y = 0.05;
    touch(bh, 'baren');
    m.barenHit = bh;
    // the letter, weighted with a stone
    const letter = sheet(0.34, 0.46, [x - 0.8, 0.765, z + 0.05], [-Math.PI / 2, 0, 0.1], drawLetter, { ppm: 1100 });
    touch(letter, 'letter');
    mesh(new THREE.DodecahedronGeometry(0.04, 0), toon(PAL.stone), [x - 0.7, 0.79, z - 0.15], undefined, root, { line: 0.006 });
    deco([x - 0.17, 0.655, z + 0.5], [x + 0.17, 0.76, z + 0.512], WOOD, { line: 0.004 }); // a board for the sign
    sheet(0.3, 0.09, [x, 0.708, z + 0.518], 's', (g, w, h) => drawSign(g, w, h, 'The Press', { bg: PAL.woodDark }), { ppm: 900 });
  }
  // The inking table: brushes and eight little dishes, one for each jar
  {
    const [x, z] = [2.4, -4.9];
    box([x - 0.7, 0.74, z - 0.35], [x + 0.7, 0.8, z + 0.35], WOOD, { line: 0.012 });
    for (const [lx, lz] of [[-0.62, -0.28], [0.62, -0.28], [-0.62, 0.28], [0.62, 0.28]]) box([x + lx - 0.04, 0, z + lz - 0.04], [x + lx + 0.04, 0.74, z + lz + 0.04], BEAM);
    PIGMENT_IDS.forEach((id, i) => {
      mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.025, 12), toon(PAL.paper), [x - 0.58 + i * 0.165, 0.812, z - 0.25], undefined, root, { line: 0.005 });
      mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.005, 12), toon(PIGMENTS[id].color), [x - 0.58 + i * 0.165, 0.826, z - 0.25]);
    });
    for (let i = 0; i < 3; i++) mesh(new THREE.CylinderGeometry(0.01, 0.025, 0.22, 6), toon(PAL.woodPale), [x + 0.5, 0.82, z + 0.05 + i * 0.07], [0, 0, Math.PI / 2], root, { line: 0.004 });
    anchor('inking', [x - 0.1, 0.805, z + 0.06], [0, 0, 0]);
    hitBox([x - 0.7, 0.78, z - 0.35], [x + 0.7, 1.0, z + 0.35], 'inking');
    deco([x - 0.27, 0.66, z + 0.35], [x + 0.27, 0.8, z + 0.362], WOOD, { line: 0.004 });
    sheet(0.5, 0.12, [x, 0.73, z + 0.368], 's', (g, w, h) => drawSign(g, w, h, 'Inking Table', { bg: PAL.woodDark }), { ppm: 900 });
  }
  // A sketchbook by the moon window (and one in each other room): Kaede's hints
  const sketchbook = (pos, rot = 0) => {
    const g = place(new THREE.Group(), pos, [0, rot, 0]);
    mesh(new THREE.BoxGeometry(0.3, 0.035, 0.22), toon(tiled('sketchbook', 256, 190, drawSketchbook)), [0, 0.018, 0], undefined, g, { line: 0.006 });
    const hit = add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.32), HIDDEN), g);
    touch(hit, 'sketchbook');
    return g;
  };
  box([1.0, 0, -5.9], [1.6, 0.5, -5.4], WOOD, { line: 0.01 });
  sketchbook([1.3, 0.5, -5.65], 0.2);
  // The folding screen: six turning panels (three-sided prisms) in a frame, the knobs behind
  {
    const { x, z0, step, r, y0, h } = SCREEN;
    const zEnd = z0 + step * (PANELS - 1);
    const frameMat = toon(PAL.sumi);
    deco([x - 0.06, y0 - 0.1, z0 - 0.32], [x + 0.06, y0 - 0.02, zEnd + 0.32], frameMat);
    deco([x - 0.06, y0 + h + 0.02, z0 - 0.32], [x + 0.06, y0 + h + 0.1, zEnd + 0.32], frameMat);
    for (const zz of [z0 - 0.32, zEnd + 0.28]) deco([x - 0.06, 0, zz], [x + 0.06, y0 + h + 0.1, zz + 0.04], frameMat);
    // the back: a plain paper board with six knobs
    deco([x + 0.32, y0 - 0.095, z0 - 0.315], [x + 0.354, y0 + h + 0.095, zEnd + 0.315], toon(tiled('screenback', 256, 256, (g, w, hh) => drawShoji(g, w, hh, { cols: 2, rows: 3, glow: '#ece0c4' }))));
    for (const zz of [z0 - 0.32, zEnd + 0.28]) deco([x + 0.06, y0 - 0.1, zz], [x + 0.36, y0 + h + 0.1, zz + 0.04], frameMat);
    deco([x + 0.06, y0 + h + 0.06, z0 - 0.32], [x + 0.36, y0 + h + 0.1, zEnd + 0.32], frameMat);
    blocker([x - 0.32, 0, z0 - 0.32], [x + 0.37, y0 + h + 0.1, zEnd + 0.32]);
    for (let i = 0; i < PANELS; i++) {
      const z = z0 + i * step;
      const t = drawing(3 * 200, 620, (g, w, hh) => {
        const W = w / 3;
        [drawDayPainting, drawNightPainting, drawRoomPainting].forEach((paint, k) => slice(g, k * W, 0, W, hh, i, PANELS, paint));
        g.strokeStyle = PAL.sumi; g.lineWidth = 4; for (let k = 0; k <= 3; k++) { g.beginPath(); g.moveTo(k * W, 0); g.lineTo(k * W, hh); g.stroke(); }
      });
      const prism = mesh(new THREE.CylinderGeometry(r, r, h, 3, 1), new THREE.MeshToonMaterial({ map: t, gradientMap: steps, flatShading: true }), [x, y0 + h / 2, z], undefined, root, { line: 0.012 });
      touch(prism, 'screen', { panel: i });
      m.prisms.push(prism);
      // the knob behind, with the panel's number; and the number over the front too
      const knob = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 12), toon(PAL.red), [x + 0.41, y0 + h / 2, z], [0, 0, Math.PI / 2], root, { line: 0.008 });
      touch(knob, 'knob', { panel: i });
      const num = (face, px) => sheet(0.14, 0.14, [px, y0 + h + 0.24, z], face, (g, w, hh) => { g.fillStyle = PAL.paper; g.fillRect(0, 0, w, hh); g.strokeStyle = PAL.sumi; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, hh - 6); write(g, String(i + 1), w / 2, hh / 2 + 4, { size: 70, align: 'center', base: 'middle', weight: 800 }); }, { ppm: 1000 });
      num('w', x - 0.07); num('e', x + 0.37);
      deco([x - 0.03, y0 + h + 0.1, z - 0.07], [x + 0.36, y0 + h + 0.17, z + 0.07], frameMat);
      const kh = add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.5, 0.4), HIDDEN));
      kh.position.set(x + 0.45, y0 + h / 2, z);
      touch(kh, 'knob', { panel: i });
    }
    sheet(0.7, 0.3, [x - 0.07, y0 + h + 0.55, z0 + 0.1], 'w', (g, w, hh) => drawTag(g, w, hh, STORY.screenTag), { ppm: 800 });
    sheet(0.8, 0.22, [x + 0.37, y0 + h + 0.55, (z0 + zEnd) / 2], 'e', (g, w, hh) => drawSign(g, w, hh, 'Turn from behind', { bg: PAL.indigo }), { ppm: 600 });
    // the red viewing cushion
    const [cx, , cz] = CUSHION;
    m.cushion = mesh(new THREE.BoxGeometry(0.62, 0.12, 0.62), toon(PAL.red), [cx, 0.06, cz], undefined, root, { line: 0.012 });
    mesh(new THREE.SphereGeometry(0.03, 8, 6), toon(PAL.ocher), [cx, 0.13, cz]);
    touch(m.cushion, 'cushion');
    hitBox([cx - 0.35, 0, cz - 0.35], [cx + 0.35, 0.5, cz + 0.35], 'cushion');
  }

  // ---------- The Carving Room ----------
  // The block rack on the south wall: four key blocks, three color blocks, standing on edge
  {
    for (const y of [0, 0.7, 1.5]) box([-7.15, y, 5.62], [-3.45, y + (y ? 0.06 : 0.08), 5.98], WOOD, { line: 0.01 });
    for (const x of [-7.2, -3.45]) box([x, 0, 5.62], [x + 0.05, 1.56, 5.98], WOOD, { line: 0.01 });
    const slots = ['rack-1', 'rack-2', 'rack-3', 'rack-4', 'rack-cloud', 'rack-wave', 'rack-lamp'];
    const label = { 'rack-1': '1', 'rack-2': '2', 'rack-3': '3', 'rack-4': '4', 'rack-cloud': 'Cloud', 'rack-wave': 'Wave', 'rack-lamp': 'Lamp' };
    slots.forEach((slot, i) => {
      const y = i < 4 ? 0.76 : 0.08;
      // (seen from the room, facing south: left to right is east to west)
      const xx = i < 4 ? -4.0 - i * 0.8 : -4.3 - (i - 4) * 1.0;
      // key blocks on the middle shelf, color blocks on the bottom one, face out to the room
      anchor(slot, [xx, y + 0.13, 5.8], [-Math.PI / 2 + 0.25, Math.PI, 0]);
      if (y > 0.3) deco([xx - 0.165, y - 0.075, 5.608], [xx + 0.165, y, 5.62], WOOD, { line: 0.003 });
      sheet(0.3, 0.08, [xx, y > 0.3 ? y - 0.026 : y + 0.02, y > 0.3 ? 5.602 : 5.615], 'n', (g, w, h) => { g.fillStyle = PAL.paper; g.fillRect(0, 0, w, h); g.strokeStyle = PAL.sumi; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4); write(g, label[slot], w / 2, h * 0.7, { size: 40, align: 'center', weight: 800, max: w * 0.85 }); }, { ppm: 700 });
      hitBox([xx - 0.25, y, 5.55], [xx + 0.25, y + 0.42, 5.98], 'rack', { slot });
    });
    sheet(1.6, 0.24, [-5.3, 1.85, 5.99], 'n', (g, w, h) => drawSign(g, w, h, 'The Blocks', { bg: PAL.indigo }), { ppm: 500 });
  }
  // The carving desk: chisels, shavings, a half-cut block, a sketchbook
  {
    const [x, z] = [-5.6, 2.6];
    box([x - 0.8, 0.7, z - 0.4], [x + 0.8, 0.76, z + 0.4], WOOD, { line: 0.012 });
    for (const [lx, lz] of [[-0.7, -0.32], [0.7, -0.32], [-0.7, 0.32], [0.7, 0.32]]) box([x + lx - 0.04, 0, z + lz - 0.04], [x + lx + 0.04, 0.7, z + lz + 0.04], BEAM);
    mesh(new THREE.BoxGeometry(0.34, 0.035, 0.25), toon('#c59a68'), [x - 0.2, 0.78, z], [0, 0.3, 0], root, { line: 0.006 });
    for (let i = 0; i < 5; i++) {
      mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 6), toon(PAL.woodPale), [x + 0.3 + i * 0.06, 0.775, z - 0.1], [Math.PI / 2, 0, 0], root, { line: 0.004 });
      mesh(new THREE.BoxGeometry(0.008, 0.004, 0.07), toon('#8f9aa3'), [x + 0.3 + i * 0.06, 0.775, z - 0.2]);
    }
    for (let i = 0; i < 10; i++) mesh(new THREE.TorusGeometry(0.015, 0.004, 4, 8, Math.PI * 1.4), toon(PAL.woodPale), [x - 0.4 + Math.sin(i * 3) * 0.2, 0.765, z + 0.2 + Math.cos(i * 5) * 0.1], [Math.PI / 2, i, 0]);
    sketchbook([x + 0.45, 0.76, z + 0.2], -0.3);
  }
  // The bronze mirror on its stand, a little shelf in front for a block
  {
    const [x, z] = [-1.6, 5.55];
    box([x - 0.35, 0, z - 0.15], [x + 0.35, 0.9, z + 0.3], WOOD, { line: 0.01 });
    mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8), BEAM, [x, 1.3, z + 0.18], undefined, root, { line: 0.006 });
    m.mirrorRim = mesh(new THREE.TorusGeometry(0.36, 0.035, 8, 36), toon('#9a7a38'), [x, 1.55, z + 0.12], undefined, root, { line: 0.008 });
    m.mirror = sheet(0.68, 0.68, [x, 1.55, z + 0.11], 'n', (g, w, h, item = null, ink = null) => {
      // bronze, and (when a block stands on the shelf) the block's face seen backwards in it
      g.fillStyle = '#c9a86a'; g.fillRect(0, 0, w, h);
      if (item) {
        const bw = w * 0.82, bh = bw * (250 / 340);
        g.save(); g.translate((w - bw) / 2, (h - bh) / 2);
        drawMirrored(g, bw, bh, (gg, ww, hh) => (KEY_BLOCK_IDS.includes(item) ? drawKeyBlock(gg, ww, hh, item, { ink }) : drawColorBlock(gg, ww, hh, item, { ink })));
        g.restore();
      }
      const grd = g.createRadialGradient(w * 0.35, h * 0.3, 0, w / 2, h / 2, w * 0.6);
      grd.addColorStop(0, 'rgba(255,240,200,0.25)'); grd.addColorStop(1, 'rgba(90,60,20,0.35)');
      g.fillStyle = grd; g.fillRect(0, 0, w, h);
    }, { ppm: 500, transparent: true });
    m.mirror.material = new THREE.MeshBasicMaterial({ map: m.mirror.userData.tex, alphaMap: tiled('round', 128, 128, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 1, 0, Math.PI * 2); g.fill(); }), transparent: true });
    m.mirror.material.alphaMap.repeat.set(1, 1);
    touch(m.mirror, 'mirror');
    anchor('mirror', [x, 0.9 + 0.14, z - 0.05], [Math.PI / 2 - 0.2, 0, 0]);
    hitBox([x - 0.35, 0.85, z - 0.2], [x + 0.35, 1.25, z + 0.15], 'mirror');
    sheet(0.6, 0.12, [x, 0.8, z - 0.155], 's', (g, w, h) => drawSign(g, w, h, 'Bronze Mirror', { bg: PAL.woodDark }), { ppm: 900 });
  }
  // The alcove: Kaede's design sketch hung as a scroll on the east wall, a vase of pine
  {
    const z = 1.6;
    deco([-0.6, 0, z - 0.8], [-0.075, 0.18, z + 0.8], WOOD, { line: 0.01 });
    deco([-0.6, 2.4, z - 0.8], [-0.075, 2.48, z + 0.8], BEAM);
    m.sketch = sheet(0.7, 1.25, [-0.085, 1.45, z], 'w', drawSketch, { ppm: 800 });
    touch(m.sketch, 'sketch');
    mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.8, 6), BEAM, [-0.09, 2.1, z], [Math.PI / 2, 0, 0], root, { line: 0.006 });
    mesh(new THREE.CylinderGeometry(0.09, 0.06, 0.25, 12), toon(PAL.indigo), [-0.35, 0.3, z + 0.5], undefined, root, { line: 0.01 });
    for (let i = 0; i < 4; i++) mesh(new THREE.ConeGeometry(0.1, 0.22, 6), toon(PAL.sage), [-0.35 + Math.sin(i * 2) * 0.06, 0.5 + i * 0.09, z + 0.5 + Math.cos(i * 2) * 0.06], undefined, root, { line: 0.008 });
  }

  // ---------- The Tide Deck ----------
  // Rails along the open sides, with invisible walls so nobody falls in
  {
    const rail = toon(PAL.red);
    deco([0.075, 0.85, 6.1], [8.2, 0.92, 6.2], rail, { line: 0.008 });
    deco([8.1, 0.85, 0.075], [8.2, 0.92, 6.2], rail, { line: 0.008 });
    deco([0.075, 0.4, 6.12], [8.2, 0.45, 6.18], rail);
    deco([8.12, 0.4, 0.075], [8.18, 0.45, 6.2], rail);
    for (let x = 0.4; x < 8.2; x += 1.3) deco([x - 0.04, 0, 6.11], [x + 0.04, 0.92, 6.19], rail, { line: 0.006 });
    for (let z = 0.6; z < 6.2; z += 1.3) deco([8.11, 0, z - 0.04], [8.19, 0.92, z + 0.04], rail, { line: 0.006 });
    blocker([0.075, 0, 6.1], [8.3, 2.4, 6.3]);
    blocker([8.1, 0, 0.075], [8.3, 2.4, 6.3]);
    hitBox([0.075, 0.7, 6.05], [8.2, 1.4, 6.25], 'bay', { dir: 'south' });
    hitBox([8.05, 0.7, 0.075], [8.25, 1.4, 6.2], 'bay', { dir: 'east' });
  }
  // The tide pillar: a post in the water off the deck's corner, eight marks cut in it
  {
    const [x, z] = [8.75, 5.0];
    m.pillar = mesh(new THREE.CylinderGeometry(0.16, 0.18, 4.2, 10), BEAM, [x, -1.6, z], undefined, root, { line: 0.015 });
    for (let i = 1; i <= TIDE_MARKS; i++) {
      const y = WATER.low + ((WATER.high - WATER.low) * i) / TIDE_MARKS;
      mesh(new THREE.CylinderGeometry(0.172, 0.172, 0.035, 10), toon(i === TIDE_MARKS ? PAL.red : PAL.paper), [x, y, z], undefined, root, { shadow: false });
      sheet(0.16, 0.16, [x - 0.175, y + 0.13, z], 'w', (g, w, h) => { g.fillStyle = PAL.paper; g.fillRect(0, 0, w, h); g.strokeStyle = PAL.sumi; g.lineWidth = 5; g.strokeRect(2, 2, w - 4, h - 4); write(g, String(i), w / 2, h / 2 + 4, { size: 64, align: 'center', base: 'middle', weight: 800, color: i === TIDE_MARKS ? PAL.red : PAL.sumi }); }, { ppm: 600 });
    }
    hitBox([x - 0.3, -2.8, z - 0.3], [x + 0.3, 0.6, z + 0.3], 'pillar');
  }
  // The soaking tub
  {
    const [x, z] = [1.3, 4.9];
    mesh(new THREE.CylinderGeometry(0.5, 0.45, 0.5, 20, 1, true), toon(PAL.wood, { side: THREE.DoubleSide }), [x, 0.25, z], undefined, root, { line: 0.012 });
    for (const y of [0.1, 0.4]) mesh(new THREE.TorusGeometry(0.49, 0.02, 6, 24), toon(PAL.sumi), [x, y, z], [Math.PI / 2, 0, 0]);
    mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.02, 20), toon(PAL.wood), [x, 0.01, z]);
    m.tubWater = mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.02, 20), toon(PAL.sea), [x, 0.4, z], undefined, root, { shadow: false });
    anchor('tub', [x, 0.42, z], [0, 0.5, 0]);
    blocker([x - 0.48, 0, z - 0.48], [x + 0.48, 0.5, z + 0.48]);
    hitBox([x - 0.5, 0, z - 0.5], [x + 0.5, 0.6, z + 0.5], 'tub');
    sheet(0.5, 0.12, [x, 0.25, z - 0.505], 'n', (g, w, h) => drawSign(g, w, h, 'Soaking Tub', { bg: PAL.indigo }), { ppm: 900 });
  }
  // The hand bell on its post
  {
    const [x, z] = [6.6, 1.0];
    mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.6, 8), BEAM, [x, 0.8, z], undefined, root, { line: 0.01 });
    deco([x - 0.02, 1.58, z - 0.3], [x + 0.02, 1.62, z + 0.05], BEAM);
    m.handBell = place(new THREE.Group(), [x, 1.58, z - 0.25]);
    mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.08, 4), toon(PAL.sumi), [0, -0.04, 0], undefined, m.handBell);
    mesh(new THREE.CylinderGeometry(0.05, 0.1, 0.16, 14, 1, true), toon('#b08a3e', { side: THREE.DoubleSide }), [0, -0.16, 0], undefined, m.handBell, { line: 0.008 });
    mesh(new THREE.SphereGeometry(0.02, 8, 6), toon(PAL.sumi), [0, -0.22, 0], undefined, m.handBell);
    blocker([x - 0.08, 0, z - 0.08], [x + 0.08, 1.6, z + 0.08]);
    hitBox([x - 0.25, 0.8, z - 0.5], [x + 0.25, 1.8, z + 0.15], 'bell');
  }
  // Kaede's box on a low table: four sliding sides painted with the four towers
  {
    const [x, z] = [3.8, 3.2];
    box([x - 0.55, 0.4, z - 0.4], [x + 0.55, 0.46, z + 0.4], WOOD, { line: 0.012 });
    for (const [lx, lz] of [[-0.48, -0.33], [0.48, -0.33], [-0.48, 0.33], [0.48, 0.33]]) box([x + lx - 0.04, 0, z + lz - 0.04], [x + lx + 0.04, 0.4, z + lz + 0.04], BEAM);
    const g = place(new THREE.Group(), [x, 0.46, z]);
    m.box = g;
    mesh(new THREE.BoxGeometry(0.4, 0.3, 0.4), toon('#8a5a32'), [0, 0.15, 0], undefined, g, { line: 0.012 });
    // the sides, in the order N E S W round the box (each slides out a little when pressed)
    const sides = { lighthouse: [0, 's'], temple: [1, 'e'], harbor: [2, 'n'], pine: [3, 'w'] };
    for (const [bell, [, face]] of Object.entries(sides)) {
      const s = sheet(0.32, 0.24, [0, 0.15, 0], face, (gg, w, h, slid) => drawBoxSide(gg, w, h, bell, { slid }), { ppm: 700, parent: g });
      const dir = { s: [0, 0, 0.205], e: [0.205, 0, 0], n: [0, 0, -0.205], w: [-0.205, 0, 0] }[face];
      s.position.set(dir[0], 0.15, dir[2]);
      s.userData.out = dir;
      m.boxSides[bell] = s;
    }
    m.boxLid = place(new THREE.Group(), [0, 0.3, -0.2], 's', g);
    mesh(new THREE.BoxGeometry(0.42, 0.05, 0.42), toon('#6b4a2e'), [0, 0.025, 0.2], undefined, m.boxLid, { line: 0.01 });
    sheet(0.36, 0.2, [0, 0.057, 0.2], [-Math.PI / 2, 0, 0], (gg, w, h) => drawTag(gg, w, h, STORY.boxLid), { ppm: 900, parent: m.boxLid });
    m.boxLid.traverse((o) => { o.raycast = () => {}; }); // the open lid doesn't hide what's in the box
    const hit = add(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.5, 0.6), HIDDEN), g);
    hit.position.y = 0.2;
    touch(hit, 'box');
    anchor('box', [x - 0.06, 0.63, z], [0, 0, 0]);
    anchor('box', [x + 0.1, 0.65, z + 0.06], [0, 0.4, 0]);
    sketchbook([x + 0.38, 0.46, z + 0.22], 0.4);
  }
  // A view east and south from the deck: the bay
  {
    // floor-level edge boards so the deck reads as a deck
    deco([0.075, -0.25, 6.15], [8.25, 0.02, 6.25], BEAM);
    deco([8.15, -0.25, 0.075], [8.25, 0.02, 6.25], BEAM);
  }

  // ---------- The bay: water, sky, the far shore and the four bells ----------
  m.water = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicMaterial({ map: tiled('water', 512, 512, drawWater, [60, 60]), fog: true }));
  m.water.rotation.x = -Math.PI / 2;
  m.water.position.y = WATER.low;
  m.water.raycast = () => {};
  root.add(m.water);
  m.skyTex = drawing(1024, 512, drawSky);
  m.sky = new THREE.Mesh(new THREE.SphereGeometry(185, 32, 16), new THREE.MeshBasicMaterial({ map: m.skyTex, side: THREE.BackSide, fog: false, depthWrite: false }));
  m.sky.raycast = () => {};
  m.sky.renderOrder = -1;
  root.add(m.sky);
  // the far shore all round: low hills, flat inked
  {
    const hills = [];
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + 0.1;
      const d = 110 + (i % 3) * 18;
      const hgt = 10 + ((i * 7) % 5) * 4;
      const o = mesh(new THREE.ConeGeometry(18 + (i % 4) * 5, hgt, 7), toon(i % 2 ? '#6f8c78' : '#7f9a8a', { fog: true }), [Math.sin(a) * d, hgt / 2 - 2.5, -Math.cos(a) * d], [0, i, 0], root, { shadow: false });
      o.raycast = () => {};
      hills.push(o);
    }
  }
  // the four bell stations, each with a lantern that flares when its bell rings
  for (const bell of BELLS) {
    const s = BELL_SPOTS[bell];
    const g = place(new THREE.Group(), s.pos);
    const land = (r, hgt, color) => { const o = mesh(new THREE.CylinderGeometry(r * 0.7, r, hgt, 9), toon(color), [0, hgt / 2 - 2.6, 0], undefined, g, { shadow: false }); o.raycast = () => {}; };
    switch (bell) {
      case 'lighthouse':
        land(7, 5, '#7d7a6e');
        mesh(new THREE.CylinderGeometry(0.9, 1.4, 7.5, 10), toon(PAL.paper), [0, 5.6, 0], undefined, g, { line: 0.1 });
        for (const y of [3.4, 5.6]) mesh(new THREE.CylinderGeometry(1.22, 1.3, 0.8, 10), toon(PAL.red), [0, y, 0], undefined, g);
        mesh(new THREE.ConeGeometry(1.2, 1.0, 10), toon(PAL.sumi), [0, 10.6, 0], undefined, g);
        break;
      case 'temple':
        land(12, 6, '#5f7d55');
        mesh(new THREE.BoxGeometry(3.2, 2.4, 3.2), toon(PAL.red), [0, 4.6, 0], undefined, g, { line: 0.1 });
        mesh(new THREE.ConeGeometry(3.4, 1.6, 4, 1, false, Math.PI / 4), toon(PAL.sumi), [0, 6.6, 0], undefined, g);
        mesh(new THREE.ConeGeometry(2.4, 1.2, 4, 1, false, Math.PI / 4), toon(PAL.sumi), [0, 7.6, 0], undefined, g);
        break;
      case 'harbor':
        land(10, 3.5, '#8d7a5e');
        for (let i = 0; i < 4; i++) mesh(new THREE.BoxGeometry(1.8, 1.2, 2.2), toon(i % 2 ? PAL.paper : '#d8c6a0'), [-6 + i * 3.5, 1.4, 2], undefined, g, { line: 0.08 });
        mesh(new THREE.BoxGeometry(0.3, 4.0, 0.3), BEAM, [0, 2.9, 0], undefined, g, { line: 0.05 });
        break;
      case 'pine':
        land(9, 3.2, PAL.sand);
        mesh(new THREE.CylinderGeometry(0.3, 0.45, 4.5, 7), BEAM, [0, 2.8, 0], [0, 0, 0.12], g, { line: 0.05 });
        for (const [px, py, pr] of [[-1.4, 5.2, 2.2], [1.2, 5.8, 1.8], [0, 6.8, 1.6]]) {
          const c = mesh(new THREE.SphereGeometry(pr, 10, 6), toon('#3f6a46'), [px, py, 0], undefined, g, { line: 0.08 });
          c.scale.y = 0.4;
        }
        break;
    }
    // the lantern: a paper globe that glows, and a halo that flares when the bell rings
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 8), new THREE.MeshBasicMaterial({ color: '#f3c27a', fog: false }));
    lamp.position.set(s.lamp[0] - s.pos[0], s.lamp[1], s.lamp[2] - s.pos[2]);
    g.add(lamp);
    keyline(lamp, 0.12);
    const halo = new THREE.Mesh(new THREE.CircleGeometry(3.2, 24), new THREE.MeshBasicMaterial({ color: '#ffd98a', transparent: true, opacity: 0, fog: false, depthWrite: false }));
    halo.position.copy(lamp.position);
    halo.raycast = () => {};
    g.add(halo);
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.0, 2.4, 32), new THREE.MeshBasicMaterial({ color: PAL.red, transparent: true, opacity: 0, fog: false, depthWrite: false, side: THREE.DoubleSide }));
    ring.position.copy(lamp.position);
    ring.quaternion.copy(halo.quaternion);
    ring.raycast = () => {};
    g.add(ring);
    m.bells[bell] = { group: g, lamp, halo, ring };
  }
  // halos face the house
  for (const b of Object.values(m.bells)) {
    const world = b.lamp.getWorldPosition(new THREE.Vector3());
    const dir = new THREE.Vector3(0, 1.6, 0).sub(world).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    b.halo.quaternion.copy(q); b.ring.quaternion.copy(q);
  }

  // ---------- Light: a warm evening, lanterns inside ----------
  m.ambient = new THREE.AmbientLight('#fff4e2', 1.25);
  m.hemi = new THREE.HemisphereLight('#f6e6c8', '#6b5a44', 0.55);
  m.sun = new THREE.DirectionalLight('#ffd9a8', 1.6);
  m.sun.position.set(-14, 12, 10);
  m.sun.target.position.set(2, 0, 2);
  m.sun.castShadow = true;
  m.sun.shadow.mapSize.set(2048, 2048);
  Object.assign(m.sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 50 });
  m.sun.shadow.bias = -0.0005;
  m.sun.shadow.normalBias = 0.03;
  root.add(m.ambient, m.hemi, m.sun, m.sun.target);

  return { root, interactables, m, anchors };
}

// ---------- The things you can carry ----------
// Blocks lie flat, carved face up (+y), the top of the picture toward -z
export function makeItem(id) {
  const g = new THREE.Group();
  const hit = (w, h, d, y = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), HIDDEN); o.position.y = y; g.add(o); return o; };
  if (KEY_BLOCK_IDS.includes(id) || ['cloud', 'wave', 'lamp'].includes(id)) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.035, 0.25), toon(PAL.wood));
    slab.position.y = 0.0175; slab.castShadow = true;
    keyline(slab, 0.006);
    g.add(slab);
    const key = KEY_BLOCK_IDS.includes(id);
    const tex = drawing(340, 250, (gg, w, h, ink = null) => (key ? drawKeyBlock(gg, w, h, id, { ink }) : drawColorBlock(gg, w, h, id, { ink })));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.25), new THREE.MeshToonMaterial({ map: tex, gradientMap: steps }));
    face.rotation.x = -Math.PI / 2; face.position.y = 0.0355;
    g.add(face);
    g.userData.tex = tex;
    hit(0.4, 0.12, 0.32, 0.03);
  } else if (id === 'sheet') {
    const tex = drawing(760, 560, (gg, w, h, opts = {}) => drawPrint(gg, w, h, opts));
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.28), new THREE.MeshToonMaterial({ map: tex, gradientMap: steps, side: THREE.DoubleSide }));
    paper.rotation.x = -Math.PI / 2; paper.position.y = 0.002;
    g.add(paper);
    g.userData.tex = tex;
    hit(0.42, 0.08, 0.32, 0.02);
  } else if (id === 'seal') {
    const stone = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.07), toon('#7d8a7a'));
    stone.position.y = 0.045; stone.castShadow = true; keyline(stone, 0.005); g.add(stone);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), toon('#6b786a'));
    knob.position.y = 0.105; g.add(knob);
    const ink = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.012, 0.072), toon(PAL.red));
    ink.position.y = 0.005; ink.visible = false; g.add(ink);
    g.userData.ink = ink;
    hit(0.16, 0.18, 0.16, 0.06);
  } else if (id === 'deck-key') {
    const brass = toon('#d4a63a');
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.008, 6, 14), brass); ring.position.set(-0.06, 0.01, 0); ring.rotation.x = Math.PI / 2; g.add(ring);
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.01, 0.012), brass); shaft.position.set(0.01, 0.01, 0); g.add(shaft);
    const bit = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.01, 0.03), brass); bit.position.set(0.05, 0.01, 0.012); g.add(bit);
    const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.05, 6), toon(PAL.indigo)); tassel.position.set(-0.1, 0.0, 0); tassel.rotation.z = Math.PI / 2; g.add(tassel);
    for (const o of [ring, shaft, bit]) keyline(o, 0.003);
    hit(0.24, 0.12, 0.14, 0.02);
  }
  return g;
}
export { PAL, VIEWS, drawView, drawKeyBlock, drawColorBlock, drawPrint };
void [drawSketch, drawChart, drawLetter, PIGMENTS, drawRoomPainting];
