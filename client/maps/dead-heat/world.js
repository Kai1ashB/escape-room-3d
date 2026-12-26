// Dead Heat's places, built from boxes and canvases: the Hotel Corvina's ground floor. The lobby
// (front desk, key rack, the safe's boxes, the bar), the house detective's office behind the
// desk, the corridor of rooms 101 to 106 with its ice machine, Room 104 where it happened, and
// the photographer's darkroom at the end. Venetian blinds throw stripes in the lobby, the office
// and Room 104.
// Units are meters; +x east, +z south, y up.
import * as THREE from 'three';
import { canvasTexture } from '../kit.js';
import { mergeStatic } from '../../merge-static.js';
import { createCharacterModel } from '../../character-models.js';
import { SAFE_BOXES, SAFE_BOX, PHOTOS, CARD_ORDER } from './data.js';
import {
  drawWallpaper, drawCarpet, drawRunner, drawLino, drawTiles, drawWood, drawBlinds, drawSign, drawPage, drawChart, drawThermometer,
  drawClock, drawCorkboard, drawPhoto, HEAD, TYPE, PAPER, INK,
} from './textures.js';

export const H = 3.6; // ceiling height
export const DOOR_H = 2.2;
export const LOBBY = { x0: -7, x1: 7, z0: 4, z1: 14 };
export const OFFICE = { x0: 7, x1: 13, z0: 4, z1: 10 };
export const CORR = { x0: -1.5, x1: 1.5, z0: -20, z1: 4 };
export const ROOM = { x0: 1.5, x1: 8, z0: -11, z1: -5 }; // Room 104
export const DARK = { x0: -2.5, x1: 2.5, z0: -25, z1: -20 };
export const DARKROOM_DOOR = { x0: -0.75, x1: 0.75 };
export const ALCOVE = { x0: -3, x1: -1.5, z0: -19.5, z1: -17 };
export const DOOR_104 = { z0: -8.5, z1: -7.5 };
export const ALLEY_DOOR = { z0: -19.4, z1: -18.3 };
export const ALLEY_TRIM_GAP = { z0: ALLEY_DOOR.z0 - 0.12, z1: ALLEY_DOOR.z1 + 0.12 };
export const OFFICE_DOOR = { z0: 7, z1: 8 };
export const DESK = { x0: 4.2, x1: 4.8, z0: 5, z1: 10.5, top: 1.08 }; // the front desk's counter
export const ROOM_DOORS = [
  { n: 101, side: -1, z: -2 }, { n: 102, side: 1, z: -2 }, { n: 103, side: -1, z: -8 },
  { n: 104, side: 1, z: -8 }, { n: 105, side: -1, z: -14 }, { n: 106, side: 1, z: -14 },
];
// Where the things you can dust stand (Room 104)
export const SPOTS = {
  glass: [2.95, 1.0, -6.35],
  bottle: [3.18, 1.08, -6.55],
  pick: [3.02, 1.02, -6.7],
  revolver: [5.95, 0.42, -10.55],
  pills: [6.05, 0.7, -10.75],
  knob: [1.62, 1.0, -7.62],
  lamp: [7.55, 0.82, -9.0],
};

export function wallSpans(a, b, gaps = []) {
  const spans = [];
  let start = a;
  for (const [g0, g1] of [...gaps].sort((x, y) => x[0] - y[0])) {
    const from = Math.min(b, Math.max(start, g0));
    const to = Math.min(b, Math.max(from, g1));
    if (from > start) spans.push([start, from]);
    start = Math.max(start, to);
  }
  if (start < b) spans.push([start, b]);
  return spans;
}

export function doorwayFrameSpans(z0, z1, height = DOOR_H, jamb = 0.06, header = 0.12) {
  const inner0 = z0 + jamb;
  const inner1 = z1 - jamb;
  return [
    { z0, z1: inner0, y0: 0, y1: height },
    { z0: inner1, z1, y0: 0, y1: height },
    { z0: inner0, z1: inner1, y0: height - header, y1: height },
  ];
}

export function doorwayCasingSpans(z0, z1, height = DOOR_H, width = 0.06, header = 0.12) {
  return [
    { z0: z0 - width, z1: z0, y0: 0, y1: height },
    { z0: z1, z1: z1 + width, y0: 0, y1: height },
    { z0: z0 - width, z1: z1 + width, y0: height, y1: height + header },
  ];
}

export function addClickTarget(mesh, interactables) {
  if (!mesh.isMesh || !mesh.geometry || !mesh.parent) return null;
  mesh.geometry.computeBoundingSphere();
  if (mesh.geometry.boundingSphere?.radius >= 0.2) return null;
  const hit = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 10, 8),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  hit.position.copy(mesh.position).add(mesh.geometry.boundingSphere.center.clone().applyQuaternion(mesh.quaternion));
  hit.scale.copy(mesh.scale);
  hit.userData = { ...mesh.userData, enlargedHitTarget: true };
  mesh.parent.add(hit);
  interactables.push(hit);
  return hit;
}

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
const repeat = (tex, x = 1, y = 1) => { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(x, y); return tex; };

export function buildWorld() {
  const root = new THREE.Group();
  root.name = 'dead-heat';
  const interactables = [];
  const m = { fans: [], dust: {}, lights: {} }; // the parts the client moves, shows or lights
  const add = (o, parent = root) => { parent.add(o); return o; };
  const tag = (o, id, extra = {}) => {
    Object.assign(o.userData, { id, ...extra });
    interactables.push(o);
    addClickTarget(o, interactables);
    return o;
  };

  // ----- Materials -----
  const T = {
    paper: repeat(canvasTexture(512, 512, drawWallpaper), 1, 1),
    carpet: repeat(canvasTexture(256, 256, drawCarpet), 4, 3),
    runner: repeat(canvasTexture(128, 512, drawRunner), 1, 6),
    lino: repeat(canvasTexture(256, 256, drawLino), 3, 3),
    tiles: repeat(canvasTexture(256, 256, drawTiles), 2, 2),
    wood: repeat(canvasTexture(256, 256, (c, w, h) => drawWood(c, w, h, 62)), 1, 1),
    dark: repeat(canvasTexture(256, 256, (c, w, h) => drawWood(c, w, h, 38)), 1, 1),
  };
  const M = {
    wall: std('#ffffff', { map: T.paper, roughness: 0.9 }),
    plaster: std('#9c9a95', { roughness: 0.95 }),
    ceiling: std('#8f8d88', { roughness: 1 }),
    dado: std('#3a3936', { roughness: 0.6 }),
    carpet: std('#ffffff', { map: T.carpet, roughness: 1 }),
    runner: std('#ffffff', { map: T.runner, roughness: 1 }),
    lino: std('#ffffff', { map: T.lino, roughness: 0.5 }),
    tiles: std('#ffffff', { map: T.tiles, roughness: 0.8 }),
    wood: std('#ffffff', { map: T.wood, roughness: 0.55 }),
    darkwood: std('#ffffff', { map: T.dark, roughness: 0.5 }),
    brass: std('#b9b2a2', { metalness: 0.75, roughness: 0.35 }),
    chrome: std('#d0d0d0', { metalness: 0.9, roughness: 0.2 }),
    iron: std('#2a2a2a', { metalness: 0.6, roughness: 0.5 }),
    black: std('#141414', { roughness: 0.6 }),
    cloth: std('#5c5b58', { roughness: 1 }),
    linen: std('#d6d4ce', { roughness: 0.95 }),
    leather: std('#45433f', { roughness: 0.7 }),
    cushion: std('#5e5b55', { roughness: 0.85 }),
    invisible: new THREE.MeshBasicMaterial({ visible: false }),
    enamel: std('#d9d8d4', { roughness: 0.35 }),
    glass: new THREE.MeshStandardMaterial({ color: '#cfcfcf', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.35 }),
    leaf: std('#5c5c57', { roughness: 0.8, side: THREE.DoubleSide }),
    pot: std('#6b6a66', { roughness: 0.7 }),
    tape: std('#e8e6e0', { roughness: 0.7, side: THREE.DoubleSide }),
    liquid: std('#1a1a1a', { roughness: 0.05, metalness: 0.2 }),
    powder: new THREE.MeshStandardMaterial({ color: '#bdbdbd', roughness: 1, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
  };

  // ----- Helpers -----
  const box = (min, max, mat, { collider = true, shadow = true } = {}) => {
    const g = new THREE.BoxGeometry(max[0] - min[0], max[1] - min[1], max[2] - min[2]);
    const o = new THREE.Mesh(g, mat);
    o.position.set((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
    o.castShadow = o.receiveShadow = shadow;
    if (collider) o.userData.collider = true;
    return add(o);
  };
  // solid, but never seen and never in the crosshair's way (a box hidden with visible = false isn't solid)
  const stop = (min, max) => { const o = box(min, max, M.invisible, { shadow: false }); o.raycast = () => {}; return o; };
  const deco = (min, max, mat, shadow = true) => box(min, max, mat, { collider: false, shadow });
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
  const tex = (w, h, draw) => { const t = canvasTexture(w, h, draw); document.fonts?.ready.then(() => t.userData.redraw()).catch(() => {}); return t; };
  const sign = (w, h, opts, pos, rotY = 0, px = 512, parent = root) => {
    const t = tex(px, Math.round((px * h) / w), (c, cw, ch) => drawSign(c, cw, ch, opts));
    const o = plane(w, h, new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }), pos, rotY, parent);
    o.userData.tex = t;
    return o;
  };
  // A wall along x (fixed z) or z (fixed x), from a to b, with openings [from, to, top]
  const WT = 0.2;
  function wall(axis, fixed, a, b, gaps = [], mat = M.wall, trimGaps = gaps, skirtingGaps = gaps) {
    const piece = (p, q, y0, y1) => {
      if (q - p < 0.01) return;
      if (axis === 'x') box([p, y0, fixed - WT / 2], [q, y1, fixed + WT / 2], mat);
      else box([fixed - WT / 2, y0, p], [fixed + WT / 2, y1, q], mat);
    };
    let s = a;
    for (const [g0, g1, top = DOOR_H] of [...gaps].sort((x, y) => x[0] - y[0])) {
      piece(s, g0, 0, H);
      piece(g0, g1, top, H);
      s = g1;
    }
    piece(s, b, 0, H);
    // a dark dado rail and skirting along both faces
    for (const side of [-1, 1]) {
      const o = WT / 2 + 0.012;
      for (const [p, q] of wallSpans(a, b, trimGaps)) {
        if (axis === 'x') deco([p, 0.95, fixed + side * o - 0.012], [q, 1.0, fixed + side * o + 0.012], M.dado, false);
        else deco([fixed + side * o - 0.012, 0.95, p], [fixed + side * o + 0.012, 1.0, q], M.dado, false);
      }
      for (const [p, q] of wallSpans(a, b, skirtingGaps)) {
        if (axis === 'x') deco([p, 0, fixed + side * o - 0.015], [q, 0.14, fixed + side * o + 0.015], M.dado, false);
        else deco([fixed + side * o - 0.015, 0, p], [fixed + side * o + 0.015, 0.14, q], M.dado, false);
      }
    }
  }
  const floor = (r, mat, tx = 1, ty = 1) => {
    const f = box([r.x0, -0.2, r.z0], [r.x1, 0, r.z1], mat);
    if (mat.map) { f.material = mat.clone(); f.material.map = mat.map.clone(); f.material.map.needsUpdate = true; f.material.map.repeat.set(tx, ty); }
    deco([r.x0, H, r.z0], [r.x1, H + 0.2, r.z1], M.ceiling, false);
  };

  // ---------- Floors and ceilings ----------
  floor(LOBBY, M.tiles, 7, 5);
  floor(OFFICE, M.lino, 3, 3);
  floor(CORR, M.carpet, 1.5, 12);
  floor(ROOM, M.carpet, 3, 3);
  floor(DARK, M.lino, 2.5, 2.5);
  floor(ALCOVE, M.lino, 1, 1);
  deco([CORR.x0 + 0.35, 0.001, CORR.z0 + 0.3], [CORR.x1 - 0.35, 0.012, CORR.z1], M.runner, false); // the runner
  deco([-4.5, 0.001, 7], [1.5, 0.012, 12], M.carpet, false); // the lobby rug

  // ---------- Walls ----------
  // lobby: the front doors (south), the corridor's arch (north), the office door (east)
  wall('x', LOBBY.z1, LOBBY.x0, LOBBY.x1, [[-1, 1, 2.6]]);
  wall('x', LOBBY.z0, LOBBY.x0, LOBBY.x1, [[CORR.x0, CORR.x1, 2.8]]);
  wall('z', LOBBY.x0, LOBBY.z0, LOBBY.z1);
  wall('z', LOBBY.x1, LOBBY.z0, LOBBY.z1, [[OFFICE_DOOR.z0, OFFICE_DOOR.z1]]);
  // office
  wall('x', OFFICE.z0, OFFICE.x0, OFFICE.x1);
  wall('x', OFFICE.z1, OFFICE.x0, OFFICE.x1);
  wall('z', OFFICE.x1, OFFICE.z0, OFFICE.z1);
  // corridor: the alcove (west), Room 104's door (east), the darkroom door (north)
  wall('z', CORR.x0, CORR.z0, LOBBY.z0, [[ALCOVE.z0, ALCOVE.z1, 2.6]]);
  wall('z', CORR.x1, CORR.z0, LOBBY.z0, [[DOOR_104.z0, DOOR_104.z1]], M.wall, [
    [ALLEY_TRIM_GAP.z0, ALLEY_TRIM_GAP.z1],
    [DOOR_104.z0, DOOR_104.z1],
  ], [[ALLEY_TRIM_GAP.z0, ALLEY_TRIM_GAP.z1], [DOOR_104.z0, DOOR_104.z1]]);
  wall('x', CORR.z0, DARK.x0, DARK.x1, [[DARKROOM_DOOR.x0, DARKROOM_DOOR.x1]]);
  // the alcove
  wall('z', ALCOVE.x0, ALCOVE.z0, ALCOVE.z1, [], M.plaster);
  wall('x', ALCOVE.z0, ALCOVE.x0, CORR.x0, [], M.plaster);
  wall('x', ALCOVE.z1, ALCOVE.x0, CORR.x0, [], M.plaster);
  // Room 104
  wall('x', ROOM.z0, ROOM.x0, ROOM.x1);
  wall('x', ROOM.z1, ROOM.x0, ROOM.x1);
  wall('z', ROOM.x1, ROOM.z0, ROOM.z1);
  // the darkroom
  wall('x', DARK.z0, DARK.x0, DARK.x1, [], M.plaster);
  wall('z', DARK.x0, DARK.z0, DARK.z1, [], M.plaster);
  wall('z', DARK.x1, DARK.z0, DARK.z1, [], M.plaster);

  // ---------- Windows with blinds ----------
  const night = tex(256, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5a5a5a'); g.addColorStop(1, '#b8b8b8');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#111'; for (let y = 4; y < h; y += 14) c.fillRect(0, y + 8, w, 6); // the slats
    c.fillRect(w / 2 - 3, 0, 6, h);
  });
  const windowMat = new THREE.MeshBasicMaterial({ map: night });
  function windowAt(pos, rotY, w = 1.6, h = 1.5) {
    const g = add(new THREE.Group()); g.position.set(...pos); g.rotation.y = rotY;
    at(new THREE.PlaneGeometry(w, h), windowMat, [0, 0, 0], null, g).castShadow = false;
    for (const [x, y, sw, sh] of [[0, h / 2 + 0.04, w + 0.16, 0.08], [0, -h / 2 - 0.04, w + 0.16, 0.08], [-w / 2 - 0.04, 0, 0.08, h], [w / 2 + 0.04, 0, 0.08, h]]) at(new THREE.BoxGeometry(sw, sh, 0.06), M.darkwood, [x, y, 0.02], null, g);
    at(new THREE.BoxGeometry(w + 0.1, 0.1, 0.08), M.enamel, [0, h / 2 + 0.12, 0.05], null, g); // the blinds' head rail
    at(new THREE.BoxGeometry(w + 0.3, 0.05, 0.18), M.darkwood, [0, -h / 2 - 0.1, 0.09], null, g); // the sill
    return g;
  }
  // a spotlight just inside a window, its map the blinds, throwing stripes into the room
  const blindsTex = canvasTexture(512, 512, (c, w, h) => drawBlinds(c, w, h, 12));
  function blindsLight(from, to, { intensity = 60, angle = 0.62, distance = 16, size = 1024 } = {}) {
    const s = new THREE.SpotLight('#ffffff', intensity, distance, angle, 0.25, 1.2);
    s.position.set(...from); s.target.position.set(...to);
    s.map = blindsTex; s.castShadow = true;
    s.shadow.mapSize.set(size, size); s.shadow.bias = -0.0008; s.shadow.normalBias = 0.02;
    s.shadow.camera.near = 0.3;
    root.add(s, s.target);
    return s;
  }
  windowAt([-4.3, 1.75, LOBBY.z1 - WT / 2 - 0.01], Math.PI);
  windowAt([4.3, 1.75, LOBBY.z1 - WT / 2 - 0.01], Math.PI);
  // aimed steeply and kept narrow: a wide, grazing cone stretched the slats into thick black bars
  // across the far walls and floor of the lobby
  m.lights.lobby = blindsLight([-3.2, 2.7, LOBBY.z1 - 0.35], [-2.2, 0, 9.8], { intensity: 70, angle: 0.52, distance: 11 });
  windowAt([OFFICE.x1 - WT / 2 - 0.01, 1.75, 7], -Math.PI / 2, 1.8);
  m.lights.office = blindsLight([OFFICE.x1 - 0.3, 2.6, 7.3], [9.2, 0, 6.2], { intensity: 55, angle: 0.8 });
  windowAt([ROOM.x1 - WT / 2 - 0.01, 1.75, -8], -Math.PI / 2, 1.6);
  m.lights.room = blindsLight([ROOM.x1 - 0.3, 2.6, -7.6], [3.6, 0, -8.6], { intensity: 55, angle: 0.8 });

  // ---------- Ceiling fans ----------
  function fan(x, z) {
    const g = add(new THREE.Group()); g.position.set(x, H - 0.55, z);
    at(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 6), M.iron, [0, 0.3, 0], null, g);
    at(new THREE.CylinderGeometry(0.12, 0.09, 0.14, 14), M.iron, [0, 0, 0], null, g);
    const blades = add(new THREE.Group(), g);
    for (let i = 0; i < 4; i++) {
      const b = at(new THREE.BoxGeometry(0.7, 0.012, 0.13), M.darkwood, [0.42, -0.02, 0], [0.12, 0, 0]);
      const arm = new THREE.Group(); arm.rotation.y = (i * Math.PI) / 2; arm.add(b); blades.add(arm);
    }
    m.fans.push(blades);
    // the fans hang level with the blinds' spotlights, so their shadows would stretch into long
    // black bars sweeping the floor: they cast none
    g.traverse((o) => { o.castShadow = false; });
    return g;
  }
  fan(-3, 8.5); fan(3, 10.5); fan(10, 7); fan(4.8, -8);

  // ---------- Ceiling lights (the client sets how bright) ----------
  const bulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.05, 1.05, 1.02), toneMapped: false });
  function pendant(x, y, z, intensity, dist, parentLights) {
    at(new THREE.CylinderGeometry(0.008, 0.008, H - y, 6), M.iron, [x, (H + y) / 2, z]);
    at(new THREE.ConeGeometry(0.28, 0.16, 20, 1, true), std('#cfcfcf', { side: THREE.DoubleSide, roughness: 0.5 }), [x, y, z]);
    const bulb = at(new THREE.SphereGeometry(0.06, 10, 8), bulbMat, [x, y - 0.05, z]); bulb.castShadow = false;
    const l = new THREE.PointLight('#f4f2ec', intensity, dist, 1.6); l.position.set(x, y - 0.15, z); root.add(l);
    parentLights?.push(l);
    return l;
  }
  m.lights.points = [];
  pendant(0, 2.9, 9, 4, 11, m.lights.points);
  pendant(0, 3.0, -4, 4, 8, m.lights.points);
  pendant(0, 3.0, -15, 4, 8, m.lights.points);
  pendant(10, 2.9, 8.5, 4, 7, m.lights.points);
  pendant(4.2, 2.9, -7, 4, 7, m.lights.points);

  // ================= THE LOBBY =================
  // The front desk: a counter running north-south, the clerk's side behind it (east)
  box([DESK.x0, 0, DESK.z0], [DESK.x1, DESK.top, DESK.z1], M.darkwood);
  deco([DESK.x0 - 0.06, DESK.top, DESK.z0 - 0.04], [DESK.x1 + 0.04, DESK.top + 0.05, DESK.z1 + 0.04], M.wood);
  for (let z = DESK.z0 + 0.3; z < DESK.z1; z += 0.9) deco([DESK.x0 - 0.02, 0.15, z], [DESK.x0, DESK.top - 0.1, z + 0.55], M.wood, false);
  sign(2.4, 0.42, { lines: [{ text: 'HOTEL CORVINA', size: 120, font: HEAD }], bg: '#1a1a1a', fg: '#d8d8d8' }, [LOBBY.x1 - WT / 2 - 0.012, 2.85, 7.6], -Math.PI / 2, 1400);
  sign(1.1, 0.26, { lines: [{ text: 'ROOMS 101 – 106', size: 46, font: HEAD }], bg: '#1a1a1a', fg: '#d8d8d8' }, [2.3, 3.05, LOBBY.z0 + WT / 2 + 0.012], 0);
  // the register (an open book on the counter), the room-service log, Ruiz's note, a bell
  const register = add(new THREE.Group()); register.position.set(4.5, DESK.top + 0.06, 8.2); register.rotation.y = -Math.PI / 2;
  const pageTex = tex(512, 360, (c, w, h) => { c.fillStyle = PAPER; c.fillRect(0, 0, w, h); c.fillStyle = INK; c.fillRect(w / 2 - 1, 0, 2, h); c.font = `20px ${TYPE}`; for (let y = 40; y < h; y += 26) { c.fillRect(20, y, w / 2 - 40, 1); c.fillRect(w / 2 + 20, y, w / 2 - 40, 1); } c.font = `700 26px ${HEAD}`; c.fillText('REGISTER', 30, 30); });
  at(new THREE.BoxGeometry(0.6, 0.04, 0.42), M.leather, [0, -0.01, 0], null, register);
  at(new THREE.PlaneGeometry(0.58, 0.4), new THREE.MeshStandardMaterial({ map: pageTex, roughness: 0.9 }), [0, 0.012, 0], [-Math.PI / 2, 0, 0], register);
  tag(register.children[0], 'register'); tag(register.children[1], 'register');
  const clip = add(new THREE.Group()); clip.position.set(4.5, DESK.top + 0.06, 9.6); clip.rotation.set(0, -Math.PI / 2 + 0.2, 0);
  at(new THREE.BoxGeometry(0.24, 0.012, 0.32), M.darkwood, [0, 0, 0], null, clip);
  at(new THREE.PlaneGeometry(0.21, 0.28), new THREE.MeshStandardMaterial({ map: tex(256, 340, (c, w, h) => drawPage(c, w, h, { title: 'Room service', lines: ['12:20 Rm 102 . . .', '12:28 Rm 104 . . .'] })), roughness: 0.9 }), [0, 0.008, 0.01], [-Math.PI / 2, 0, 0], clip);
  at(new THREE.BoxGeometry(0.08, 0.02, 0.03), M.chrome, [0, 0.015, -0.15], null, clip);
  tag(clip.children[0], 'service'); tag(clip.children[1], 'service');
  const note = plane(0.22, 0.28, new THREE.MeshStandardMaterial({ map: tex(256, 330, (c, w, h) => drawPage(c, w, h, { title: 'Detectives', lines: ['Five people in the bar...', '', '— R.'] })), roughness: 0.9 }), [4.42, DESK.top + 0.056, 6.2]);
  note.rotation.set(-Math.PI / 2, 0, -Math.PI / 2 - 0.15); tag(note, 'note');
  at(new THREE.SphereGeometry(0.05, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.chrome, [4.5, DESK.top + 0.05, 7.1]);
  // the key rack on the east wall behind the desk, the darkroom hook empty
  const rack = add(new THREE.Group()); rack.position.set(LOBBY.x1 - WT / 2 - 0.03, 1.75, 5.7); rack.rotation.y = -Math.PI / 2;
  const rackBoard = at(new THREE.BoxGeometry(1.2, 0.8, 0.04), M.darkwood, [0, 0, 0], null, rack);
  tag(rackBoard, 'keys');
  for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) {
    const empty = r === 2 && k === 5;
    at(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 6), M.brass, [-0.48 + k * 0.19, 0.28 - r * 0.27, 0.04], [Math.PI / 2, 0, 0], rack);
    if (!empty) {
      at(new THREE.BoxGeometry(0.018, 0.07, 0.008), M.brass, [-0.48 + k * 0.19, 0.22 - r * 0.27, 0.05], null, rack);
      at(new THREE.CylinderGeometry(0.025, 0.025, 0.11, 8), M.wood, [-0.48 + k * 0.19, 0.14 - r * 0.27, 0.05], null, rack);
    } else {
      const tagMesh = plane(0.09, 0.06, new THREE.MeshStandardMaterial({ map: tex(128, 86, (c, w, h) => drawSign(c, w, h, { lines: [{ text: 'DARKROOM', size: 20 }, { text: 'lent Rm 104', size: 16 }] })), roughness: 0.9 }), [-0.48 + k * 0.19, 0.2 - r * 0.27, 0.06], 0, rack);
      tag(tagMesh, 'keys');
    }
  }
  // the safe's numbered boxes on the east wall (box 23 opens)
  const boxes = add(new THREE.Group()); boxes.position.set(LOBBY.x1 - WT / 2 - 0.12, 1.25, 9.7); boxes.rotation.y = -Math.PI / 2;
  at(new THREE.BoxGeometry(1.5, 0.95, 0.22), M.iron, [0, 0, -0.03], null, boxes);
  const numTex = (n) => tex(64, 32, (c, w, h) => { c.fillStyle = '#9a958a'; c.fillRect(0, 0, w, h); c.fillStyle = '#111'; c.font = `700 22px ${HEAD}`; c.textAlign = 'center'; c.fillText(String(n), w / 2, 24); });
  m.boxDoors = {};
  for (let i = 0; i < SAFE_BOXES; i++) {
    const n = i + 1, col = i % 6, row = Math.floor(i / 6);
    const pivot = add(new THREE.Group(), boxes); pivot.position.set(-0.5875 + col * 0.235 - 0.1, 0.36 - row * 0.18, 0.09);
    const door = at(new THREE.BoxGeometry(0.2, 0.15, 0.02), M.brass, [0.1, 0, 0], null, pivot);
    const plate = at(new THREE.PlaneGeometry(0.07, 0.035), new THREE.MeshStandardMaterial({ map: numTex(n), roughness: 0.6 }), [0.1, 0.03, 0.011], null, pivot);
    at(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 8), M.iron, [0.1, -0.035, 0.012], [Math.PI / 2, 0, 0], pivot);
    tag(door, 'boxes', { box: n }); tag(plate, 'boxes', { box: n });
    m.boxDoors[n] = pivot;
  }
  const ledger = at(new THREE.BoxGeometry(0.12, 0.03, 0.09), M.black, [-0.5875 + ((SAFE_BOX - 1) % 6) * 0.235, 0.36 - Math.floor((SAFE_BOX - 1) / 6) * 0.18 - 0.05, 0.02], null, boxes);
  void ledger;
  // the bar (west): counter, stools, shelves of bottles, and the ice bucket
  box([-6.9, 0, 6], [-5.7, 1.1, 11.5], M.darkwood);
  deco([-6.95, 1.1, 5.95], [-5.6, 1.15, 11.55], M.wood);
  deco([-6.95, 1.35, 6.2], [-6.75, 1.38, 11.3], M.wood); deco([-6.95, 1.85, 6.2], [-6.75, 1.88, 11.3], M.wood);
  for (let i = 0; i < 14; i++) {
    const z = 6.35 + i * 0.36, y = i % 2 ? 1.85 : 1.35, tall = 0.22 + (i % 3) * 0.06;
    at(new THREE.CylinderGeometry(0.035, 0.04, tall, 10), std(['#2a2a2a', '#6a6a6a', '#9a9a9a'][i % 3], { roughness: 0.15, metalness: 0.2 }), [-6.85, y + 0.03 + tall / 2, z]);
  }
  for (const z of [6.8, 8, 9.2, 10.4]) {
    at(new THREE.CylinderGeometry(0.19, 0.2, 0.08, 20), M.cushion, [-5.25, 0.77, z]);
    at(new THREE.CylinderGeometry(0.205, 0.205, 0.03, 20), M.chrome, [-5.25, 0.725, z]);
    at(new THREE.CylinderGeometry(0.03, 0.03, 0.71, 8), M.chrome, [-5.25, 0.355, z]);
    at(new THREE.TorusGeometry(0.13, 0.012, 6, 20), M.chrome, [-5.25, 0.26, z], [Math.PI / 2, 0, 0]);
    at(new THREE.CylinderGeometry(0.17, 0.19, 0.03, 20), M.chrome, [-5.25, 0.015, z]);
    stop([-5.43, 0, z - 0.18], [-5.07, 0.81, z + 0.18]);
  }
  const bucket = add(new THREE.Group()); bucket.position.set(-6.2, 1.15, 8.6);
  at(new THREE.CylinderGeometry(0.15, 0.12, 0.24, 18, 1, true), std('#cfcfcf', { metalness: 0.85, roughness: 0.25, side: THREE.DoubleSide }), [0, 0.12, 0], null, bucket);
  at(new THREE.CylinderGeometry(0.12, 0.12, 0.01, 18), M.chrome, [0, 0.005, 0], null, bucket);
  m.ice = add(new THREE.Group(), bucket);
  const iceMat = new THREE.MeshStandardMaterial({ color: '#f2f2f2', roughness: 0.1, transparent: true, opacity: 0.8 });
  for (let i = 0; i < 9; i++) at(new THREE.BoxGeometry(0.06, 0.05, 0.06), iceMat, [Math.cos(i * 2.4) * 0.07 * (i % 3 ? 1 : 0.3), 0.04 + Math.floor(i / 3) * 0.05, Math.sin(i * 2.4) * 0.07 * (i % 3 ? 1 : 0.3)], [i, i * 2, 0], m.ice);
  tag(bucket.children[0], 'bucket');
  sign(0.5, 0.3, { lines: [{ text: 'ON THE HOUSE', size: 44, font: HEAD }, { text: 'tonight only', size: 28 }] }, [-5.68, 1.32, 8.6], Math.PI / 2, 256);
  // armchairs, a low table, palms
  function armchair(x, z, rot) {
    const g = add(new THREE.Group()); g.position.set(x, 0, z); g.rotation.y = rot;
    at(new THREE.BoxGeometry(0.8, 0.42, 0.8), M.leather, [0, 0.21, 0], null, g);
    at(new THREE.BoxGeometry(0.8, 0.55, 0.18), M.leather, [0, 0.69, 0.31], null, g);
    for (const s of [-1, 1]) at(new THREE.BoxGeometry(0.14, 0.25, 0.8), M.leather, [s * 0.4, 0.55, 0], null, g);
    at(new THREE.BoxGeometry(0.62, 0.12, 0.62), M.cushion, [0, 0.47, -0.08], null, g);
    at(new THREE.CylinderGeometry(0.09, 0.09, 0.8, 14), M.leather, [0, 0.96, 0.31], [0, 0, Math.PI / 2], g); // the back's rolled top
    for (const s of [-1, 1]) at(new THREE.CylinderGeometry(0.075, 0.075, 0.8, 12), M.leather, [s * 0.4, 0.67, 0], [Math.PI / 2, 0, 0], g); // and the arms'
    stop([x - 0.44, 0, z - 0.44], [x + 0.44, 0.75, z + 0.44]);
    return g;
  }
  armchair(-3.2, 8.2, Math.PI * 0.75); armchair(-1, 8, -Math.PI * 0.8); armchair(-3, 10.8, Math.PI * 0.2);
  at(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 20), M.darkwood, [-2.2, 0.48, 9.2]);
  at(new THREE.CylinderGeometry(0.05, 0.08, 0.46, 10), M.darkwood, [-2.2, 0.23, 9.2]);
  stop([-2.6, 0, 8.8], [-1.8, 0.5, 9.6]);
  const ash = at(new THREE.CylinderGeometry(0.08, 0.07, 0.03, 14), M.chrome, [-2.1, 0.52, 9.1]); void ash;
  function palm(x, z) {
    at(new THREE.CylinderGeometry(0.24, 0.18, 0.5, 14), M.pot, [x, 0.25, z]);
    stop([x - 0.22, 0, z - 0.22], [x + 0.22, 1.5, z + 0.22]);
    at(new THREE.CylinderGeometry(0.225, 0.225, 0.02, 14), M.black, [x, 0.495, z]); // the soil
    at(new THREE.CylinderGeometry(0.03, 0.045, 1.1, 8), M.cloth, [x, 1.0, z]);
    // two rings of arching fronds, wide in the middle and pointed at the tip
    for (let i = 0; i < 13; i++) {
      const upper = i >= 8, a = upper ? ((i - 8) / 5) * Math.PI * 2 + 0.3 : (i / 8) * Math.PI * 2;
      const len = upper ? 0.62 : 0.85, rise = upper ? 0.55 : 0.32, drop = upper ? 0.35 : 0.62;
      const f = new THREE.PlaneGeometry(1, 1, 2, 8), p = f.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const v = p.getY(k) + 0.5, s = p.getX(k) * 2, wide = 0.085 * Math.sin(Math.PI * Math.min(1, v * 0.92 + 0.08)) + 0.004;
        p.setXYZ(k, s * wide, v * rise * 2 - v * v * (rise + drop) - Math.abs(s) * wide * 0.5, v * len);
      }
      f.computeVertexNormals();
      at(f, M.leaf, [x, 1.53, z], [0, a, 0]);
    }
  }
  palm(-6.3, 4.7); palm(3.6, 13.3); palm(-6.3, 13.3);
  // the front doors: glass in dark frames, locked, police tape across
  for (const s of [-1, 1]) {
    box([s < 0 ? -1 : 0, 0, LOBBY.z1 - 0.16], [s < 0 ? 0 : 1, 2.6, LOBBY.z1 - 0.1], M.darkwood);
    plane(0.8, 2.2, new THREE.MeshBasicMaterial({ map: night }), [s * 0.5, 1.35, LOBBY.z1 - 0.165], Math.PI);
  }
  tag(sign(1.2, 0.2, { lines: [{ text: 'POLICE LINE · DO NOT CROSS', size: 34, font: HEAD }], bg: '#dedcd6', fg: '#111', border: false }, [0, 1.25, LOBBY.z1 - 0.18], Math.PI), 'front-door');
  root.children.at(-1).rotation.z = 0.12;
  // Lt. Ruiz, by the front doors, sweating through his hat
  {
    const g = add(new THREE.Group()); g.position.set(1.8, 0, 12.4); g.rotation.y = Math.PI * 0.85;
    // one of you in the house style: a trench coat, a hat and a mustache
    const model = createCharacterModel('slate', { style: 'noir', accessory: 'mustache', player: true });
    g.add(model.group);
    m.ruizModel = model;
    const hit = at(new THREE.CylinderGeometry(0.36, 0.36, 1.75, 10), M.invisible, [0, 0.875, 0], null, g);
    stop([1.47, 0, 12.07], [2.13, 1.75, 12.73]);
    tag(hit, 'ruiz');
    m.ruiz = g;
  }

  // ================= THE OFFICE =================
  // the door from behind the front desk, standing open: HOUSE DETECTIVE in the frosted pane
  {
    const pivot = add(new THREE.Group()); pivot.position.set(OFFICE.x0 + WT / 2, 0, OFFICE_DOOR.z1); pivot.rotation.y = -1.7;
    const leaf = at(new THREE.BoxGeometry(0.05, DOOR_H - 0.02, 1.0), M.darkwood, [0, DOOR_H / 2, -0.5], null, pivot);
    leaf.userData.collider = true;
    const pane = tex(256, 256, (c, w, h) => { c.fillStyle = '#c4c4c4'; c.fillRect(0, 0, w, h); c.fillStyle = '#111'; c.textAlign = 'center'; c.font = `700 34px ${HEAD}`; c.fillText('HOUSE', w / 2, 110); c.fillText('DETECTIVE', w / 2, 150); });
    for (const s of [-1, 1]) {
      const p = at(new THREE.PlaneGeometry(0.6, 0.7), new THREE.MeshStandardMaterial({ map: pane, roughness: 0.3, emissive: '#2a2a2a' }), [s * 0.031, 1.45, -0.5], [0, s * Math.PI / 2, 0], pivot);
      p.castShadow = false;
    }
  }
  // the desk under the window (east), the chair, the powder kit, the notebook, the typewriter
  box([10.9, 0, 5.4], [12.1, 0.78, 8.4], M.darkwood);
  deco([10.85, 0.78, 5.35], [12.15, 0.82, 8.45], M.wood);
  stop([10.0, 0, 6.65], [10.5, 0.53, 7.15]); stop([9.95, 0.5, 6.65], [10.03, 1.08, 7.15]);
  at(new THREE.CylinderGeometry(0.2, 0.22, 0.03, 18), M.iron, [10.25, 0.015, 6.9]);
  at(new THREE.BoxGeometry(0.5, 0.06, 0.5), M.leather, [10.25, 0.5, 6.9]);
  at(new THREE.BoxGeometry(0.06, 0.55, 0.5), M.leather, [9.98, 0.8, 6.9]);
  at(new THREE.CylinderGeometry(0.03, 0.03, 0.48, 8), M.iron, [10.25, 0.24, 6.9]);
  // the typewriter (the report)
  const typewriter = add(new THREE.Group()); typewriter.position.set(11.35, 0.82, 7.0); typewriter.rotation.y = -Math.PI / 2;
  at(new THREE.BoxGeometry(0.46, 0.12, 0.36), M.black, [0, 0.06, 0], null, typewriter);
  at(new THREE.BoxGeometry(0.4, 0.06, 0.2), M.black, [0, 0.14, -0.06], [-0.35, 0, 0], typewriter);
  at(new THREE.CylinderGeometry(0.035, 0.035, 0.52, 12), M.black, [0, 0.2, 0.12], [0, 0, Math.PI / 2], typewriter);
  const reportPaper = at(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshStandardMaterial({ map: tex(256, 256, (c, w, h) => drawPage(c, w, h, { title: 'Report', lines: ['TO: Lt. Ruiz', 'WHO:', 'WITH WHAT:', 'WHEN:'] })), roughness: 0.9, side: THREE.DoubleSide }), [0, 0.36, 0.15], [-0.25, 0, 0], typewriter);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 9; k++) at(new THREE.CylinderGeometry(0.012, 0.012, 0.01, 8), M.enamel, [-0.16 + k * 0.04, 0.125 + i * 0.012, -0.13 + i * 0.035], null, typewriter);
  tag(typewriter.children[0], 'typewriter'); tag(reportPaper, 'typewriter');
  // the powder kit: an open case with jars and brushes
  const kit = add(new THREE.Group()); kit.position.set(11.4, 0.82, 5.9); kit.rotation.y = -Math.PI / 2 + 0.2;
  at(new THREE.BoxGeometry(0.42, 0.08, 0.28), M.leather, [0, 0.04, 0], null, kit);
  at(new THREE.BoxGeometry(0.42, 0.28, 0.02), M.leather, [0, 0.18, 0.15], [-0.25, 0, 0], kit);
  for (let i = 0; i < 3; i++) at(new THREE.CylinderGeometry(0.03, 0.03, 0.07, 10), std(i === 1 ? '#222' : '#bbb'), [-0.12 + i * 0.08, 0.1, -0.04], null, kit);
  m.brushes = [];
  for (let i = 0; i < 4; i++) {
    const b = add(new THREE.Group(), kit); b.position.set(0.1 + (i % 2) * 0.06, 0.09, -0.08 + Math.floor(i / 2) * 0.09); b.rotation.set(0, 0.2, Math.PI / 2);
    at(new THREE.CylinderGeometry(0.007, 0.007, 0.16, 6), M.darkwood, [0, 0, 0], null, b);
    at(new THREE.ConeGeometry(0.018, 0.05, 8), std('#3a3a3a', { roughness: 1 }), [0, 0.1, 0], [Math.PI, 0, 0], b);
    b.userData.hold = [0, 0, -0.5]; m.brushes.push(b);
  }
  tag(kit.children[0], 'kit'); tag(kit.children[1], 'kit');
  // the notebook (hunches)
  const notebook = at(new THREE.BoxGeometry(0.16, 0.025, 0.22), M.black, [11.45, 0.835, 8.0], [0, 0.3, 0]);
  tag(notebook, 'notebook');
  at(new THREE.CylinderGeometry(0.006, 0.006, 0.14, 6), M.chrome, [11.3, 0.84, 7.95], [Math.PI / 2, 0, 0.6]);
  // a desk lamp (green banker's lamp, gray here) giving a warm pool
  at(new THREE.CylinderGeometry(0.08, 0.09, 0.03, 14), M.brass, [11.8, 0.835, 5.6]);
  at(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 8), M.brass, [11.8, 1.0, 5.6]);
  at(new THREE.CylinderGeometry(0.06, 0.13, 0.12, 14, 1, true), std('#4a4a4a', { side: THREE.DoubleSide }), [11.72, 1.16, 5.66], [0, 0, 0.3]);
  { const l = new THREE.PointLight('#fff2dd', 3, 3.5, 1.6); l.position.set(11.7, 1.08, 5.7); root.add(l); }
  // the corkboard (north wall)
  const cork = plane(3.2, 1.25, new THREE.MeshStandardMaterial({ map: tex(1600, 625, (c, w, h) => drawCorkboard(c, w, h, CARD_ORDER)), roughness: 0.9 }), [9.4, 1.65, OFFICE.z0 + WT / 2 + 0.015]);
  tag(cork, 'cork');
  deco([7.75, 1.0, OFFICE.z0 + 0.1], [11.05, 1.04, OFFICE.z0 + 0.16], M.darkwood);
  // a filing cabinet, a hat stand with a hat, a water cooler
  box([7.3, 0, 9.2], [7.85, 1.32, 9.85], std('#5a5a58', { metalness: 0.5, roughness: 0.45 }));
  for (let i = 0; i < 4; i++) deco([7.86, 0.2 + i * 0.3, 9.4], [7.88, 0.26 + i * 0.3, 9.65], M.chrome, false);
  at(new THREE.CylinderGeometry(0.02, 0.025, 1.8, 8), M.darkwood, [12.6, 0.9, 9.6]);
  at(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 12), M.darkwood, [12.6, 0.01, 9.6]);
  at(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 22), M.black, [12.6, 1.78, 9.6]);
  at(new THREE.CylinderGeometry(0.16, 0.19, 0.16, 18), M.black, [12.6, 1.87, 9.6]);
  stop([12.4, 0, 9.4], [12.8, 1.95, 9.8]);

  // ================= THE CORRIDOR =================
  const doorMat = M.darkwood;
  const numberTex = (n) => tex(128, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#c9c4b8'; c.font = `700 52px ${HEAD}`; c.textAlign = 'center'; c.fillText(String(n), w / 2, 52); });
  for (const d of ROOM_DOORS) {
    const x = d.side < 0 ? CORR.x0 + WT / 2 : CORR.x1 - WT / 2;
    const face = x - d.side * 0.02;
    if (d.n !== 104) {
      const leaf = box([Math.min(x, face) - 0.016, 0, d.z - 0.5], [Math.max(x, face) + 0.016, DOOR_H, d.z + 0.5], doorMat, { collider: false });
      tag(leaf, 'door', { room: d.n });
      for (const y of [0.55, 1.5]) deco([face - d.side * 0.012 - 0.008, y, d.z - 0.35], [face - d.side * 0.012 + 0.008, y + 0.6, d.z + 0.35], M.wood, false);
      at(new THREE.SphereGeometry(0.035, 10, 8), M.brass, [face - d.side * 0.04, 1.0, d.z + 0.36]);
      if (d.n === 102 || d.n === 106) { const hanger = sign(0.11, 0.24, { lines: [{ text: 'PLEASE', size: 22 }, { text: 'DO NOT', size: 22 }, { text: 'DISTURB', size: 22 }] }, [face - d.side * 0.03, 1.15, d.z + 0.36], d.side < 0 ? Math.PI / 2 : -Math.PI / 2, 128); void hanger; }
    }
    // every door's frame, Room 104's too: posts and a head, each a few millimeters into the
    // opening so no face of the frame lies flat on a face of the wall (that would flicker)
    for (const sz of [-1, 1]) deco([x - 0.13, 0, d.z + sz * 0.495 - (sz > 0 ? 0 : 0.125)], [x + 0.13, DOOR_H + 0.08, d.z + sz * 0.495 + (sz > 0 ? 0.125 : 0)], M.wood);
    deco([x - 0.134, DOOR_H - 0.005, d.z - 0.624], [x + 0.134, DOOR_H + 0.12, d.z + 0.624], M.wood);
    const num = plane(0.3, 0.15, new THREE.MeshStandardMaterial({ map: numberTex(d.n), transparent: true, roughness: 0.4, metalness: 0.6 }), [x - d.side * 0.14, DOOR_H + 0.28, d.z], d.side < 0 ? Math.PI / 2 : -Math.PI / 2);
    void num;
  }
  // Room 104's door stands open against the inside wall, police tape across the frame
  {
    const pivot = add(new THREE.Group()); pivot.position.set(CORR.x1 + 0.14, 0, DOOR_104.z0 - 0.0); pivot.rotation.y = 1.5;
    at(new THREE.BoxGeometry(0.05, DOOR_H - 0.02, 1.0), doorMat, [0, DOOR_H / 2, 0.5], null, pivot).userData.collider = true;
    const knob = at(new THREE.SphereGeometry(0.035, 10, 8), M.brass, [-0.05, 1.0, 0.88], null, pivot);
    tag(knob, 'surface', { surface: 'knob' });
    tag(at(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ visible: false }), [-0.05, 1.0, 0.88], null, pivot), 'surface', { surface: 'knob' });
    { const d = at(new THREE.SphereGeometry(0.045, 10, 8), M.powder, [-0.05, 1.0, 0.88], null, pivot); d.visible = false; d.castShadow = false; m.dust.knob = d; }
    // each band: across the front of the frame, round the frame's side and flat onto the wall
    const front = CORR.x1 - 0.13 - 0.004, wallFace = CORR.x1 - WT / 2 - 0.004, edge = 0.62 + 0.003, reach = 0.95;
    const band = (a, b, normal, mesh) => {
      const dir = new THREE.Vector3().subVectors(b, a), len = dir.length();
      mesh.geometry.dispose(); mesh.geometry = new THREE.PlaneGeometry(len, 0.08);
      const X = dir.normalize(), Z = normal.clone(), Y = new THREE.Vector3().crossVectors(Z, X);
      mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
      mesh.position.copy(a).add(b).multiplyScalar(0.5);
      return mesh;
    };
    const toCorr = new THREE.Vector3(-1, 0, 0);
    for (const [y, r] of [[1.25, 0.18], [0.75, -0.14]]) {
      const at = (dz, xx) => new THREE.Vector3(xx, y + Math.tan(r) * dz, -8 + dz);
      const words = sign(1, 0.08, { lines: [{ text: 'POLICE LINE · DO NOT CROSS · POLICE LINE', size: 34, font: HEAD }], bg: '#dedcd6', fg: '#111', border: false }, [0, 0, 0], 0, 512);
      band(at(-edge, front), at(edge, front), toCorr, words);
      for (const sz of [-1, 1]) {
        band(at(sz * edge, front), at(sz * edge, wallFace), new THREE.Vector3(0, 0, sz), plane(1, 0.08, M.tape, [0, 0, 0], 0));
        band(at(sz * edge, wallFace), at(sz * reach, wallFace), toCorr, plane(1, 0.08, M.tape, [0, 0, 0], 0));
      }
    }
  }
  // the ice machine in its alcove, and the clock above it
  const machine = box([ALCOVE.x0 + 0.1, 0, -19.1], [ALCOVE.x1 - 0.15, 1.5, -17.4], M.enamel);
  tag(machine, 'ice');
  deco([ALCOVE.x0 + 0.08, 1.5, -19.12], [ALCOVE.x1 - 0.13, 1.56, -17.38], M.chrome);
  deco([ALCOVE.x1 - 0.16, 0.9, -18.7], [ALCOVE.x1 - 0.14, 1.3, -17.8], M.chrome, false);
  const iceSignX = ALCOVE.x1 - 0.06;
  const ice = sign(0.5, 0.36, { lines: [{ text: 'OUT OF ORDER', size: 50, font: HEAD }, { text: "DON'T BANG ON IT", size: 30 }, { text: '— H.B.', size: 26 }] }, [iceSignX, 1.12, -18.25], Math.PI / 2, 256);
  tag(ice, 'ice');
  const clockTex = canvasTexture(512, 512, (c, w, h) => drawClock(c, w, h, 2, 50));
  const clock = add(new THREE.Group());
  clock.position.set(ALCOVE.x1 + 0.08, 2.2, -18.25);
  clock.rotation.y = Math.PI / 2;
  tag(clock, 'cclock');
  const clockCase = std('#302c24', { metalness: 0.78, roughness: 0.3 });
  const clockBrass = std('#b28b4d', { metalness: 0.85, roughness: 0.24 });
  at(new THREE.CylinderGeometry(0.29, 0.29, 0.12, 48), clockCase, [0, 0, 0], [Math.PI / 2, 0, 0], clock);
  at(new THREE.TorusGeometry(0.27, 0.022, 10, 64), clockBrass, [0, 0, 0.07], null, clock);
  at(new THREE.TorusGeometry(0.24, 0.008, 8, 64), clockCase, [0, 0, 0.083], null, clock);
  const clockFace = at(new THREE.CircleGeometry(0.238, 64), new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.52 }), [0, 0, 0.071], null, clock);
  tag(clockFace, 'cclock');
  at(new THREE.CircleGeometry(0.238, 64), new THREE.MeshPhysicalMaterial({
    color: '#fff8e8', transparent: true, opacity: 0.1, roughness: 0.12, metalness: 0, depthWrite: false,
  }), [0, 0, 0.087], null, clock);
  at(new THREE.TorusGeometry(0.25, 0.006, 6, 48), clockCase, [0, 0, 0.13], null, clock);
  for (const x of [-0.17, -0.085, 0, 0.085, 0.17]) {
    at(new THREE.CylinderGeometry(0.004, 0.004, 0.48, 6), clockBrass, [x, 0, 0.13], null, clock);
  }
  for (const y of [-0.17, -0.085, 0, 0.085, 0.17]) {
    at(new THREE.CylinderGeometry(0.004, 0.004, 0.48, 6), clockBrass, [0, y, 0.13], [0, 0, Math.PI / 2], clock);
  }
  for (const x of [-0.21, 0.21]) for (const y of [-0.21, 0.21]) {
    at(new THREE.SphereGeometry(0.012, 8, 6), clockBrass, [x, y, 0.13], null, clock);
  }
  for (const side of [-1, 1]) {
    const chain = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.17, 0.46, -0.04),
      new THREE.Vector3(side * 0.17, 0.37, -0.01),
      new THREE.Vector3(side * 0.15, 0.29, 0.06),
      new THREE.Vector3(side * 0.12, 0.24, 0.12),
    ]);
    at(new THREE.TubeGeometry(chain, 16, 0.009, 6, false), clockBrass, [0, 0, 0], null, clock);
  }
  m.clockTex = clockTex;
  // the alley door at the far end, taped shut
  {
    const x = CORR.x1 - WT / 2 - 0.02;
    const leaf = box([x - 0.03, 0, ALLEY_DOOR.z0], [x + 0.02, DOOR_H, ALLEY_DOOR.z1], std('#3a3a3a', { metalness: 0.4, roughness: 0.6 }), { collider: false });
    tag(leaf, 'alley');
    for (const part of doorwayCasingSpans(ALLEY_DOOR.z0, ALLEY_DOOR.z1)) {
      deco([x - 0.12, part.y0, part.z0], [x + 0.02, part.y1, part.z1], M.wood);
    }
    deco([x - 0.06, 1.0, ALLEY_DOOR.z0 + 0.15], [x - 0.04, 1.06, ALLEY_DOOR.z1 - 0.15], M.chrome, false);
    sign(0.5, 0.16, { lines: [{ text: 'ALLEY · STAFF ONLY', size: 40, font: HEAD }] }, [x - 0.04, 1.85, (ALLEY_DOOR.z0 + ALLEY_DOOR.z1) / 2], -Math.PI / 2, 256);
    for (const r of [0.6, -0.6]) { const t = plane(1.3, 0.08, M.tape, [x - 0.05, 1.1, (ALLEY_DOOR.z0 + ALLEY_DOOR.z1) / 2], -Math.PI / 2); t.rotation.z = r; }
  }
  // sconces
  for (const z of [0, -6, -12]) for (const side of [-1, 1]) {
    const x = side < 0 ? CORR.x0 + WT / 2 + 0.06 : CORR.x1 - WT / 2 - 0.06;
    const zz = z + (side < 0 ? 0.6 : -0.6);
    at(new THREE.CylinderGeometry(0.08, 0.05, 0.14, 12, 1, true), std('#dcdcdc', { emissive: '#7a7a7a', side: THREE.DoubleSide }), [x + side * 0.04, 2.15, zz]);
    at(new THREE.BoxGeometry(0.1, 0.03, 0.03), M.brass, [x + side * 0.02, 2.06, zz]);
  }

  // ================= ROOM 104 =================
  // the bed (head against the north wall), nightstand, desk under the window, wardrobe, chair
  box([3.4, 0, ROOM.z0 + 0.1], [5.4, 0.55, -8.6], M.darkwood);
  deco([3.45, 0.55, ROOM.z0 + 0.15], [5.35, 0.7, -8.65], M.linen);
  deco([3.4, 0.6, -10.2], [5.4, 0.75, -8.62], M.cloth); // the bedspread, turned down
  deco([3.6, 0.7, ROOM.z0 + 0.2], [5.2, 0.82, -10.35], M.linen);
  deco([3.4, 0, ROOM.z0 + 0.1], [5.4, 1.25, ROOM.z0 + 0.2], M.darkwood); // the headboard
  // the nightstand: the drawer (the revolver) and the pill bottle on top
  box([5.6, 0, -10.95], [6.3, 0.62, -10.35], M.darkwood);
  const drawer = at(new THREE.BoxGeometry(0.62, 0.16, 0.04), M.wood, [5.95, 0.42, -10.33]);
  tag(drawer, 'surface', { surface: 'revolver' });
  at(new THREE.SphereGeometry(0.018, 8, 6), M.brass, [5.95, 0.42, -10.3]);
  const pills = at(new THREE.CylinderGeometry(0.025, 0.025, 0.08, 10), std('#4a4a4a', { roughness: 0.15 }), [SPOTS.pills[0], 0.66, SPOTS.pills[2]]);
  at(new THREE.CylinderGeometry(0.027, 0.027, 0.02, 10), M.enamel, [SPOTS.pills[0], 0.71, SPOTS.pills[2]]);
  tag(pills, 'surface', { surface: 'pills' });
  // the travel clock, face down on the carpet; the cufflink under the bed
  const travel = at(new THREE.BoxGeometry(0.1, 0.03, 0.08), M.leather, [6.1, 0.015, -9.9], [0, 0.6, 0]);
  tag(travel, 'look', { doc: 'clock' });
  const cuff = at(new THREE.CylinderGeometry(0.012, 0.012, 0.006, 10), std('#e0e0e0', { metalness: 1, roughness: 0.15, emissive: '#222' }), [5.47, 0.004, -9.3]);
  tag(cuff, 'look', { doc: 'cufflink' });
  const cuffSpot = at(new THREE.BoxGeometry(0.3, 0.02, 0.3), new THREE.MeshBasicMaterial({ visible: false }), [5.5, 0.02, -9.3]);
  tag(cuffSpot, 'look', { doc: 'cufflink' });
  // the desk under the window: the lamp (crooked), the portable typewriter, the camera
  box([7.2, 0, -9.6], [7.9, 0.75, -6.6], M.darkwood);
  deco([7.15, 0.75, -9.65], [7.95, 0.79, -6.55], M.wood);
  const lamp = add(new THREE.Group()); lamp.position.set(SPOTS.lamp[0], 0.79, SPOTS.lamp[2]); lamp.rotation.set(0, 0.5, 0.06);
  const lampBase = at(new THREE.BoxGeometry(0.16, 0.05, 0.16), M.brass, [0, 0.025, 0], null, lamp);
  at(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 8), M.brass, [0, 0.21, 0], null, lamp);
  const shade = at(new THREE.CylinderGeometry(0.05, 0.12, 0.1, 14, 1, true), std('#5a5a5a', { side: THREE.DoubleSide, roughness: 0.3 }), [0, 0.4, 0.04], [0.15, 0, 0.25], lamp);
  shade.scale.set(1, 1, 0.8); // the dent
  tag(lampBase, 'surface', { surface: 'lamp' }); tag(shade, 'surface', { surface: 'lamp' });
  const portable = add(new THREE.Group()); portable.position.set(7.55, 0.79, -7.9); portable.rotation.y = -Math.PI / 2 - 0.1;
  at(new THREE.BoxGeometry(0.34, 0.09, 0.28), std('#3a3a3a', { roughness: 0.4 }), [0, 0.045, 0], null, portable);
  at(new THREE.CylinderGeometry(0.025, 0.025, 0.38, 10), M.black, [0, 0.12, 0.09], [0, 0, Math.PI / 2], portable);
  at(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 12), M.chrome, [-0.1, 0.1, -0.02], null, portable);
  at(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 12), M.chrome, [0.1, 0.1, -0.02], null, portable);
  tag(portable.children[0], 'ribbon'); tag(portable.children[2], 'ribbon'); tag(portable.children[3], 'ribbon');
  const camera = add(new THREE.Group()); camera.position.set(7.5, 0.79, -7.1); camera.rotation.y = -1.2;
  at(new THREE.BoxGeometry(0.16, 0.12, 0.1), M.black, [0, 0.06, 0], null, camera);
  at(new THREE.CylinderGeometry(0.035, 0.04, 0.08, 14), M.chrome, [0, 0.06, -0.08], [Math.PI / 2, 0, 0], camera);
  at(new THREE.BoxGeometry(0.04, 0.02, 0.03), M.chrome, [0.05, 0.13, 0], null, camera);
  tag(camera.children[0], 'camera'); tag(camera.children[1], 'camera');
  // the curtain and its cord, the window
  plane(0.5, 2.3, std('#4e4d4a', { side: THREE.DoubleSide, roughness: 1 }), [ROOM.x1 - 0.18, 1.45, -9.15], -Math.PI / 2);
  const cord = at(new THREE.TorusGeometry(0.06, 0.012, 6, 14), std('#9a9a9a', { roughness: 0.9 }), [ROOM.x1 - 0.2, 1.2, -9.15], [0, Math.PI / 2, 0]);
  tag(cord, 'look', { doc: 'cord' });
  at(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 6), std('#9a9a9a'), [ROOM.x1 - 0.2, 1.0, -9.12]);
  const windowHit = at(new THREE.BoxGeometry(0.04, 1.4, 1.5), new THREE.MeshBasicMaterial({ visible: false }), [ROOM.x1 - 0.13, 1.75, -8]);
  tag(windowHit, 'look', { doc: 'window' });
  // the ice bucket on its stand by the door: the bottle, the glass, the ice pick
  at(new THREE.CylinderGeometry(0.015, 0.015, 0.75, 8), M.chrome, [3.1, 0.375, -6.6]);
  at(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 12), M.chrome, [3.1, 0.01, -6.6]);
  at(new THREE.CylinderGeometry(0.13, 0.11, 0.22, 18, 1, true), std('#cfcfcf', { metalness: 0.85, roughness: 0.25, side: THREE.DoubleSide }), [3.1, 0.86, -6.6]);
  deco([2.75, 0.74, -6.95], [3.45, 0.76, -6.25], M.chrome);
  stop([2.77, 0, -6.93], [3.43, 0.76, -6.27]);
  const bottle = add(new THREE.Group()); bottle.position.set(SPOTS.bottle[0], 0.78, SPOTS.bottle[2]); bottle.rotation.set(0.15, 0, -0.12);
  at(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 14), std('#2a2a2a', { roughness: 0.1, metalness: 0.3 }), [0, 0.12, 0], null, bottle);
  at(new THREE.CylinderGeometry(0.015, 0.04, 0.12, 12), std('#2a2a2a', { roughness: 0.1, metalness: 0.3 }), [0, 0.3, 0], null, bottle);
  at(new THREE.CylinderGeometry(0.017, 0.017, 0.05, 10), std('#d8d8d8', { metalness: 0.8, roughness: 0.3 }), [0, 0.38, 0], null, bottle);
  tag(bottle.children[0], 'surface', { surface: 'bottle' }); tag(bottle.children[1], 'surface', { surface: 'bottle' });
  const glass = at(new THREE.CylinderGeometry(0.035, 0.012, 0.09, 14, 1, true), new THREE.MeshStandardMaterial({ color: '#dcdcdc', roughness: 0.05, transparent: true, opacity: 0.5, side: THREE.DoubleSide }), [SPOTS.glass[0], 0.84, SPOTS.glass[2]]);
  at(new THREE.CylinderGeometry(0.004, 0.004, 0.07, 6), M.glass, [SPOTS.glass[0], 0.79, SPOTS.glass[2]]);
  tag(glass, 'surface', { surface: 'glass' });
  const glassHit = at(new THREE.CylinderGeometry(0.05, 0.05, 0.16, 8), new THREE.MeshBasicMaterial({ visible: false }), [SPOTS.glass[0], 0.82, SPOTS.glass[2]]);
  tag(glassHit, 'surface', { surface: 'glass' });
  const pick = add(new THREE.Group()); pick.position.set(SPOTS.pick[0], 0.92, SPOTS.pick[2]); pick.rotation.set(0.5, 0, 0.3);
  at(new THREE.CylinderGeometry(0.015, 0.018, 0.1, 8), M.wood, [0, 0.1, 0], null, pick);
  at(new THREE.CylinderGeometry(0.003, 0.003, 0.16, 6), M.chrome, [0, -0.03, 0], null, pick);
  tag(pick.children[0], 'surface', { surface: 'pick' });
  const pickHit = at(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ visible: false }), [SPOTS.pick[0], 0.98, SPOTS.pick[2] - 0.02]);
  tag(pickHit, 'surface', { surface: 'pick' });
  // the wardrobe (Whitaker's jacket), an armchair, a rug
  box([5.1, 0, ROOM.z1 - 0.62], [6.5, 2.1, ROOM.z1 - 0.12], M.darkwood);
  const wardrobe = at(new THREE.BoxGeometry(1.36, 1.9, 0.02), M.wood, [5.8, 1.08, ROOM.z1 - 0.63]);
  tag(wardrobe, 'jacket');
  for (const x of [5.72, 5.88]) at(new THREE.CylinderGeometry(0.01, 0.01, 0.14, 6), M.brass, [x, 1.1, ROOM.z1 - 0.66]);
  armchair(6.9, -6.0, Math.PI * 1.2);
  deco([3.0, 0.001, -8.4], [6.2, 0.012, -5.8], M.cloth, false);
  // powder marks: gray dust that shows once a surface has been dusted
  const dustAt = (id, pos, s = [0.12, 0.12]) => {
    const d = at(new THREE.PlaneGeometry(...s), M.powder, pos, [-Math.PI / 2, 0, 0]);
    d.castShadow = false; d.visible = false; m.dust[id] = d;
  };
  dustAt('glass', [SPOTS.glass[0], 0.761, SPOTS.glass[2]]);
  dustAt('bottle', [SPOTS.bottle[0], 0.761, SPOTS.bottle[2]]);
  dustAt('pick', [SPOTS.pick[0], 0.762, SPOTS.pick[2]]);
  dustAt('revolver', [5.95, 0.621, -10.65], [0.3, 0.2]);
  dustAt('pills', [SPOTS.pills[0], 0.622, SPOTS.pills[2]]);
  dustAt('lamp', [SPOTS.lamp[0], 0.792, SPOTS.lamp[2]], [0.3, 0.3]);

  // ================= THE DARKROOM =================
  // the door (locked until the key turns), with a red bulb over it
  {
    const width = DARKROOM_DOOR.x1 - DARKROOM_DOOR.x0;
    const pivot = add(new THREE.Group()); pivot.position.set(DARKROOM_DOOR.x0, 0, CORR.z0 + WT / 2);
    const leaf = box([0, 0, -0.03], [width, DOOR_H - 0.02, 0.03], M.darkwood, { collider: true });
    root.remove(leaf); pivot.add(leaf); leaf.position.set(width / 2, DOOR_H / 2, 0);
    tag(leaf, 'darkroom-door');
    at(new THREE.SphereGeometry(0.035, 10, 8), M.brass, [width - 0.12, 1.0, 0.06], null, pivot);
    sign(0.6, 0.22, { lines: [{ text: 'DARKROOM', size: 54, font: HEAD }, { text: 'KEEP DOOR SHUT', size: 26 }] }, [width / 2, 1.75, 0.06], 0, 256, pivot);
    m.darkDoor = pivot;
    m.darkLeaf = leaf;
  }
  // the bench along the back wall, three trays with their bottles, a sink, the safelight
  box([DARK.x0 + 0.1, 0, DARK.z0 + 0.1], [DARK.x1 - 0.1, 0.9, DARK.z0 + 0.8], std('#3a3a3a', { roughness: 0.6 }));
  m.trays = [];
  [-1.3, -0.35, 0.6].forEach((x, i) => {
    const g = add(new THREE.Group()); g.position.set(x, 0.9, DARK.z0 + 0.45);
    at(new THREE.BoxGeometry(0.7, 0.06, 0.5), M.enamel, [0, 0.03, 0], null, g);
    at(new THREE.PlaneGeometry(0.64, 0.44), M.liquid, [0, 0.05, 0], [-Math.PI / 2, 0, 0], g).castShadow = false;
    const bottleMat = [std('#4a3a2a', { roughness: 0.15 }), std('#d8d8d8', { roughness: 0.2, transparent: true, opacity: 0.7 }), std('#9a9a9a', { metalness: 0.6, roughness: 0.4 })][i];
    if (i === 2) at(new THREE.CylinderGeometry(0.07, 0.07, 0.14, 14), bottleMat, [0.42, 0.07, -0.12], null, g);
    else at(new THREE.CylinderGeometry(0.05, 0.06, 0.24, 12), bottleMat, [0.42, 0.12, -0.12], null, g);
    tag(g.children[0], 'trays'); tag(g.children[1], 'trays');
    m.trays.push(g);
  });
  const thermo = at(new THREE.CylinderGeometry(0.008, 0.008, 0.26, 6), M.enamel, [-1.6, 1.02, DARK.z0 + 0.35], [0.3, 0, 0.25]);
  tag(thermo, 'thermometer');
  const thermoHit = at(new THREE.BoxGeometry(0.08, 0.28, 0.08), new THREE.MeshBasicMaterial({ visible: false }), [-1.6, 1.02, DARK.z0 + 0.35]);
  tag(thermoHit, 'thermometer');
  const chart = plane(0.7, 0.9, new THREE.MeshStandardMaterial({ map: tex(400, 514, drawChart), roughness: 0.9 }), [DARK.x0 + WT / 2 + 0.012, 1.7, -22.6], Math.PI / 2);
  tag(chart, 'chart');
  const thermoCard = plane(0.12, 0.4, new THREE.MeshStandardMaterial({ map: tex(100, 330, drawThermometer), roughness: 0.6 }), [DARK.x0 + WT / 2 + 0.012, 1.65, -23.4], Math.PI / 2);
  thermoCard.visible = false;
  // the red safelight
  at(new THREE.BoxGeometry(0.22, 0.16, 0.12), M.black, [1.6, 2.4, DARK.z0 + 0.18]);
  const safe = at(new THREE.PlaneGeometry(0.16, 0.1), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 0.12, 0.08), toneMapped: false }), [1.6, 2.4, DARK.z0 + 0.25]);
  safe.castShadow = false;
  { const l = new THREE.PointLight('#ff2a14', 5, 5, 1.2); l.position.set(1.1, 2.1, DARK.z0 + 1.5); root.add(l); m.lights.safe = l; }
  // the drying line across the room, the photos on it once developed
  at(new THREE.CylinderGeometry(0.004, 0.004, 4.8, 6), M.iron, [0, 2.15, -22.2], [0, 0, Math.PI / 2]);
  m.photos = add(new THREE.Group());
  PHOTOS.forEach((ph, i) => {
    const t = tex(300, 360, (c, w, hh) => drawPhoto(c, w, hh, ph.id));
    const p = plane(0.3, 0.36, new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, side: THREE.DoubleSide }), [-1.3 + i * 0.85, 1.94, -22.2], 0, m.photos);
    p.rotation.z = ((i % 2) - 0.5) * 0.06;
    at(new THREE.BoxGeometry(0.02, 0.06, 0.02), M.wood, [-1.3 + i * 0.85, 2.13, -22.2], null, m.photos);
    tag(p, 'line');
  });
  m.photos.visible = false;
  // a sink in the corner
  box([1.7, 0, -21.0], [2.35, 0.85, -20.2], M.enamel);

  // ---------- No glare, and no light through the walls ----------
  // Nothing in the hotel is glossy enough to flare under the blinds' lights, and every solid
  // surface casts its shadow from both faces: a wall that only cast from its far face would
  // shadow itself and let the next room's light through at its corners.
  {
    const done = new Set();
    root.traverse((o) => {
      if (!o.isMesh) return;
      for (const mat of [o.material].flat()) {
        if (!mat?.isMeshStandardMaterial || done.has(mat)) continue;
        done.add(mat);
        mat.roughness = Math.max(mat.roughness, mat.transparent ? 0.35 : 0.55);
        mat.metalness = Math.min(mat.metalness, 0.45);
        if (!mat.transparent) mat.shadowSide = THREE.DoubleSide;
      }
    });
  }

  // ---------- Merge the still pieces ----------
  m.blinds = [m.lights.lobby, m.lights.office, m.lights.room];
  mergeStatic(root, [m.fans, m.ice, m.brushes, Object.values(m.boxDoors), Object.values(m.dust), m.darkDoor, m.photos, m.ruiz, interactables, clock].flat().filter(Boolean));
  return { root, interactables, m };
}
