// The Vanishing Act's places, built from boxes and canvases: backstage at the Aurum Theater.
// Under the stage (the mattress, the trap you fell through, Henri's bench, his chalkboard, the
// revolve's gearwheel and crank, the compartment under the cage), the props room (the code book,
// the card table, the first trunk), the wings (the second trunk, the prompt corner and its cue
// light, a gap in the curtain onto the stage) and Mirabel's dressing room, whose gold streaks are
// a picture painted for one spot: her bowing star.
// Units are meters; +x east, +z south, y up.
import * as THREE from 'three';
import { canvasTexture } from '../kit.js';
import { mergeStatic } from '../../merge-static.js';
import { ROOMS, COMPARTMENT, TRUNKS, STAR, STAR_LOOK, SCATTERED, CUE_COLORS } from './data.js';
import {
  drawMarble, drawBoards, drawSunburst, drawLacquer, drawBrick, drawCurtain, drawAudience, drawSign, drawPage, drawChalkboard,
  drawCard, drawDial, drawPlaybill, GOLD, GOLD_HI, ONYX, IVORY, JADE, GARNET,
} from './textures.js';

export const H_UNDER = 2.6; // the low ceiling under the stage
export const H = 3.4; // the props room and the dressing room
export const H_WINGS = 5.2;
export const DOOR_H = 2.2;
const { under: UNDER, props: PROPS, wings: WINGS, dressing: DRESS } = ROOMS;
export { UNDER, PROPS, WINGS, DRESS };
export const ARCH = { z0: -1, z1: 1 }; // under the stage <-> the props room (x = -5)
export const COMP_DOOR = { x0: -1.1, x1: 1.1 }; // the compartment's door (z = -4)
export const WINGS_DOOR = { x0: -9.9, x1: -8.4 }; // props room <-> wings (z = -4), bolted on the wings side
export const DRESS_DOOR = { z0: -11.5, z1: -10.0 }; // wings <-> dressing room (x = -13)
export const GAP = { z0: -10.2, z1: -8.2 }; // the gap in the curtain onto the stage (x = -5)
export const STAGE = { x0: -5, x1: 8, z0: -16, z1: -6.6 };
export const REVOLVE = { x: 1.5, z: -11.3, r: 3.2 };
export const GEAR = { x: 4.62, y: 1.25, z: -1.2, r: 0.95 }; // the gearwheel on the east wall, facing west
export const CRANK = [4.1, 0, 0.4];
export const BENCH = { x0: -3.6, x1: -0.9, z0: 3.3, z1: 3.9 };
export const PROMPT = [-5.75, 0, -11.2]; // the prompt desk in the corner of the wings
export const TABLE = [-8.2, 0, 1.6]; // the card table in the props room

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const repeat = (tex, x = 1, y = 1) => { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(x, y); return tex; };

export function buildWorld() {
  const root = new THREE.Group();
  root.name = 'the-vanishing-act';
  const interactables = [];
  const m = { lights: {}, cards: [] }; // the parts the client moves, shows or lights
  const add = (o, parent = root) => { parent.add(o); return o; };
  const tag = (o, id, extra = {}) => { Object.assign(o.userData, { id, ...extra }); interactables.push(o); return o; };
  const tex = (w, h, draw) => { const t = canvasTexture(w, h, draw); document.fonts?.ready.then(() => t.userData.redraw?.()).catch(() => {}); return t; };

  // ----- Materials -----
  const T = {
    boards: repeat(canvasTexture(256, 256, (c, w, h) => drawBoards(c, w, h, 70)), 1, 1),
    stage: repeat(canvasTexture(256, 256, (c, w, h) => drawBoards(c, w, h, 40)), 1, 1),
    marble: repeat(canvasTexture(512, 512, drawMarble), 1, 1),
    burst: repeat(canvasTexture(512, 512, (c, w, h) => drawSunburst(c, w, h)), 1, 1),
    lacquer: repeat(canvasTexture(256, 256, drawLacquer), 1, 1),
    brick: repeat(canvasTexture(256, 256, drawBrick), 1, 1),
    curtain: repeat(canvasTexture(512, 256, drawCurtain), 2, 1),
  };
  const gold = std(GOLD, { metalness: 0.45, roughness: 0.45, emissive: '#5a4210', emissiveIntensity: 0.45 });
  const M = {
    gold,
    goldBright: new THREE.MeshBasicMaterial({ color: new THREE.Color(GOLD_HI).multiplyScalar(1.1) }),
    lacquer: std('#ffffff', { map: T.lacquer, roughness: 0.6, metalness: 0.05 }),
    burst: std('#ffffff', { map: T.burst, roughness: 0.6, metalness: 0.05 }),
    brick: std('#ffffff', { map: T.brick, roughness: 0.95 }),
    boards: std('#ffffff', { map: T.boards, roughness: 0.85 }),
    stage: std('#ffffff', { map: T.stage, roughness: 0.7 }),
    marble: std('#ffffff', { map: T.marble, roughness: 0.5 }),
    ceiling: std('#1b1714', { roughness: 1 }),
    beam: std('#3a2a1c', { roughness: 0.8 }),
    iron: std('#2b2b2e', { metalness: 0.6, roughness: 0.5 }),
    black: std(ONYX, { roughness: 0.65 }),
    velvet: std(GARNET, { roughness: 1 }),
    curtain: std('#ffffff', { map: T.curtain, roughness: 1, side: THREE.DoubleSide }),
    ivory: std(IVORY, { roughness: 0.5 }),
    jade: std(JADE, { roughness: 0.2 }),
    wood: std('#6b4a2e', { roughness: 0.7 }),
    linen: std('#e8e1cf', { roughness: 0.95 }),
    ticking: std('#c9c2ad', { roughness: 1 }),
    invisible: new THREE.MeshBasicMaterial({ visible: false }),
  };

  // ----- Helpers -----
  const box = (min, max, mat, { collider = true, shadow = true } = {}) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(max[0] - min[0], max[1] - min[1], max[2] - min[2]), mat);
    o.position.set((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
    o.castShadow = o.receiveShadow = shadow;
    if (collider) o.userData.collider = true;
    if (mat === M.lacquer) worldUV(o.geometry, o.position); // pinstripes every 0.5 m, not squeezed onto thin edges
    return add(o);
  };
  // Texture coordinates from world position (one 2 m tile), so a thin edge shows a sliver of the
  // pattern instead of the whole thing squeezed in (which crawls and flickers as you move)
  function worldUV(geo, at) {
    const pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + at.x, y = pos.getY(i) + at.y, z = pos.getZ(i) + at.z;
      const ax = Math.abs(nor.getX(i)), ay = Math.abs(nor.getY(i));
      if (ax > 0.5) uv.setXY(i, z / 2, y / 2); else if (ay > 0.5) uv.setXY(i, x / 2, z / 2); else uv.setXY(i, x / 2, y / 2);
    }
    uv.needsUpdate = true;
  }
  const deco = (min, max, mat, shadow = true) => box(min, max, mat, { collider: false, shadow });
  // solid but unseen, and never in the way of the crosshair
  const stop = (min, max) => { const o = box(min, max, M.invisible, { shadow: false }); o.raycast = () => {}; return o; };
  // a five-pointed star, flat, facing +z
  const starGeo = (R, turn = 0) => {
    const sh = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + turn + (i * Math.PI) / 5, q = i % 2 ? R * 0.42 : R; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
    return new THREE.ShapeGeometry(sh);
  };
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
  const pic = (w, h, draw, pos, rotY = 0, px = 512, o = {}) => {
    const t = tex(px, Math.round((px * h) / w), draw);
    const mesh = plane(w, h, new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, ...o }), pos, rotY);
    mesh.userData.tex = t;
    return mesh;
  };
  const sign = (w, h, opts, pos, rotY = 0, px = 512) => pic(w, h, (c, cw, ch) => drawSign(c, cw, ch, opts), pos, rotY, px);
  // A wall along x (fixed z) or z (fixed x), from a to b, with openings [from, to, top]
  const WT = 0.2;
  function wall(axis, fixed, a, b, height, gaps = [], mat = M.lacquer) {
    const piece = (p, q, y0, y1, w = WT / 2) => {
      if (q - p < 0.01 || y1 - y0 < 0.01) return;
      if (axis === 'x') box([p, y0, fixed - w], [q, y1, fixed + w], mat);
      else box([fixed - w, y0, p], [fixed + w, y1, q], mat);
    };
    let s = a;
    for (const [g0, g1, top = DOOR_H] of [...gaps].sort((x, y) => x[0] - y[0])) {
      piece(s, g0, 0, height);
      piece(g0 - 0.03, g1 + 0.03, top, height, WT / 2 - 0.0005); // tucked into the wall each side: no slits of light
      s = g1;
    }
    piece(s, b, 0, height);
  }
  // a gold picture rail and skirting on one face of a wall
  function trim(axis, fixed, a, b, side, y = 2.1, gap = null) { // gap: a doorway it stops at
    if (gap) { trim(axis, fixed, a, gap[0], side, y); trim(axis, fixed, gap[1], b, side, y); return; }
    const o = WT / 2 + 0.015;
    for (const [y0, y1] of [[y, y + 0.05], [0, 0.12]]) {
      if (axis === 'x') deco([a, y0, fixed + side * o - 0.015], [b, y1, fixed + side * o + 0.015], M.gold, false);
      else deco([fixed + side * o - 0.015, y0, a], [fixed + side * o + 0.015, y1, b], M.gold, false);
    }
  }
  const floor = (r, mat, tx, ty, height) => {
    const f = box([r.x0, -0.2, r.z0], [r.x1, 0, r.z1], mat);
    if (mat.map) { f.material = mat.clone(); f.material.map = mat.map.clone(); f.material.map.needsUpdate = true; f.material.map.repeat.set(tx, ty); }
    if (height) deco([r.x0, height, r.z0], [r.x1, height + 0.2, r.z1], M.ceiling, false);
    return f;
  };
  const light = (color, intensity, distance, pos, key) => { const l = new THREE.PointLight(color, intensity, distance, 1.4); l.position.set(...pos); root.add(l); if (key) m.lights[key] = l; return l; };

  // ---------- Floors and ceilings ----------
  floor(UNDER, M.boards, 5, 4, H_UNDER);
  floor(PROPS, M.boards, 4, 4, H);
  floor(WINGS, M.stage, 4, 4, H_WINGS);
  floor(DRESS, M.marble, 3, 3, H);
  floor(COMPARTMENT, M.velvet, 1, 1, 2.3);
  floor(STAGE, M.stage, 6, 4, 0);

  // ---------- Walls ----------
  // under the stage: brick, the arch to the props room (west), the compartment's door (north)
  wall('x', UNDER.z1, UNDER.x0, UNDER.x1, H_UNDER, [], M.brick);
  wall('x', UNDER.z0, UNDER.x0, UNDER.x1, H_UNDER, [[COMP_DOOR.x0, COMP_DOOR.x1, 2.1]], M.brick);
  wall('z', UNDER.x1, UNDER.z0, UNDER.z1, H_UNDER, [], M.brick);
  wall('z', UNDER.x0, UNDER.z0, UNDER.z1, H, [[ARCH.z0, ARCH.z1, 2.3]], M.brick);
  // the compartment: velvet all round
  wall('z', COMPARTMENT.x0, COMPARTMENT.z0, COMPARTMENT.z1, 2.3, [], M.velvet);
  wall('z', COMPARTMENT.x1, COMPARTMENT.z0, COMPARTMENT.z1, 2.3, [], M.velvet);
  wall('x', COMPARTMENT.z0, COMPARTMENT.x0, COMPARTMENT.x1, 2.3, [], M.velvet);
  // the props room: lacquer, the wings door (north)
  wall('x', PROPS.z1, PROPS.x0, PROPS.x1, H);
  wall('z', PROPS.x0, PROPS.z0, PROPS.z1, H);
  wall('x', PROPS.z0, PROPS.x0, PROPS.x1, H_WINGS, [[WINGS_DOOR.x0, WINGS_DOOR.x1]]);
  trim('x', PROPS.z1, PROPS.x0, PROPS.x1, -1); trim('z', PROPS.x0, PROPS.z0, PROPS.z1, 1); trim('x', PROPS.z0, PROPS.x0, PROPS.x1, 1, 2.1, [WINGS_DOOR.x0, WINGS_DOOR.x1]);
  // the wings: black flats, the dressing-room door (west), the curtain onto the stage (east)
  wall('x', WINGS.z0, WINGS.x0, WINGS.x1, H_WINGS, [], M.black);
  wall('z', WINGS.x0, WINGS.z0, WINGS.z1, H_WINGS, [[DRESS_DOOR.z0, DRESS_DOOR.z1]], M.black);
  // the dressing room: sunburst lacquer panels
  wall('x', DRESS.z0, DRESS.x0, DRESS.x1, H, [], M.burst);
  wall('x', DRESS.z1, DRESS.x0, DRESS.x1, H, [], M.burst);
  wall('z', DRESS.x0, DRESS.z0, DRESS.z1, H, [], M.burst);
  trim('x', DRESS.z0, DRESS.x0, DRESS.x1, 1, 2.5); trim('x', DRESS.z1, DRESS.x0, DRESS.x1, -1, 2.5); trim('z', DRESS.x0, DRESS.z0, DRESS.z1, 1, 2.5);
  // the east side of the wings: legs of black and the house curtain's edge, with the gap
  box([WINGS.x1 - 0.1, 0, WINGS.z0], [WINGS.x1 + 0.1, H_WINGS, GAP.z0], M.black);
  box([WINGS.x1 - 0.1, 0, GAP.z1], [WINGS.x1 + 0.1, H_WINGS, WINGS.z1], M.black);
  box([WINGS.x1 - 0.1, 3.2, GAP.z0], [WINGS.x1 + 0.1, H_WINGS, GAP.z1], M.black);
  m.gapBlock = box([WINGS.x1 - 0.3, 0, GAP.z0], [WINGS.x1 + 0.1, 3.2, GAP.z1], M.invisible, { shadow: false });
  // a rope across the gap and a sign: QUIET PLEASE
  for (const z of [GAP.z0 + 0.1, GAP.z1 - 0.1]) at(new THREE.CylinderGeometry(0.03, 0.04, 1.0, 10), M.gold, [WINGS.x1 - 0.35, 0.5, z]);
  at(new THREE.CylinderGeometry(0.025, 0.025, GAP.z1 - GAP.z0 - 0.2, 8), M.velvet, [WINGS.x1 - 0.35, 0.92, (GAP.z0 + GAP.z1) / 2], [Math.PI / 2, 0, 0]);
  sign(0.9, 0.3, { lines: ['QUIET PLEASE'], font: 'Poiret One' }, [WINGS.x1 - 0.12, 2.6, GAP.z0 - 0.5], -Math.PI / 2);
  const peek = plane(0.01, 0.01, M.invisible, [WINGS.x1 - 0.3, 1.5, (GAP.z0 + GAP.z1) / 2], -Math.PI / 2); // aim target for the gap
  const gapHit = box([WINGS.x1 - 0.32, 0.9, GAP.z0 + 0.2], [WINGS.x1 - 0.3, 2.8, GAP.z1 - 0.2], M.invisible, { collider: false, shadow: false });
  tag(gapHit, 'gap'); void peek;
  // the house curtain hanging on the stage side of the gap, drawn back
  for (const [z0, z1] of [[GAP.z0 - 2.5, GAP.z0 + 0.1], [GAP.z1 - 0.1, GAP.z1 + 2.5]]) {
    const c = plane(z1 - z0, H_WINGS, M.curtain, [WINGS.x1 + 0.5, H_WINGS / 2, (z0 + z1) / 2], -Math.PI / 2);
    c.material = M.curtain;
  }

  // ---------- Under the stage ----------
  // beams across the low ceiling, and the trap you fell through, shut
  for (let x = UNDER.x0 + 1; x < UNDER.x1; x += 2) deco([x - 0.1, H_UNDER - 0.25, UNDER.z0], [x + 0.1, H_UNDER, UNDER.z1], M.beam);
  const trap = deco([-0.9, H_UNDER - 0.03, -0.3], [0.9, H_UNDER, 1.5], M.wood, false);
  tag(trap, 'trap');
  for (const x of [-0.92, 0.92]) deco([x - 0.02, H_UNDER - 0.06, -0.3], [x + 0.02, H_UNDER - 0.02, 1.5], M.iron, false);
  // the mattress (a low pile you can walk over) with its gold-striped ticking
  const mat = deco([-1.3, 0, -0.4], [1.3, 0.22, 1.6], M.ticking);
  tag(mat, 'mattress');
  for (let x = -1.2; x < 1.3; x += 0.3) deco([x, 0.221, -0.4], [x + 0.06, 0.224, 1.6], M.gold, false);
  // Henri's workbench on the south wall, its drawer and the notepad above it
  box([BENCH.x0, 0, BENCH.z0], [BENCH.x1, 0.9, BENCH.z1], M.wood);
  m.drawer = at(new THREE.BoxGeometry(0.7, 0.18, 0.05), M.gold, [(BENCH.x0 + BENCH.x1) / 2, 0.7, BENCH.z0 - 0.03]);
  tag(m.drawer, 'drawer');
  m.drawerLock = at(new THREE.BoxGeometry(0.16, 0.1, 0.03), M.black, [(BENCH.x0 + BENCH.x1) / 2, 0.7, BENCH.z0 - 0.07]);
  tag(m.drawerLock, 'drawer');
  // tools on the bench, a cup of water Henri never came back for
  at(new THREE.CylinderGeometry(0.04, 0.035, 0.1, 12), std('#cfe3e6', { transparent: true, opacity: 0.5, roughness: 0.3 }), [BENCH.x0 + 0.3, 0.95, 3.6]);
  at(new THREE.BoxGeometry(0.3, 0.03, 0.06), M.iron, [BENCH.x1 - 0.5, 0.92, 3.55], [0, 0.4, 0]);
  const pad = pic(0.5, 0.65, (c, w, h) => drawPage(c, w, h, { title: 'NOTEPAD', lines: ['What she says, as she says it.'] }), [-2.25, 1.55, UNDER.z1 - WT / 2 - 0.012], Math.PI, 256);
  tag(pad, 'notepad');
  // a pencil hanging from the notepad on a string
  at(new THREE.CylinderGeometry(0.002, 0.002, 0.1, 4), std('#d8cfb8', { roughness: 1 }), [-2.05, 1.175, UNDER.z1 - WT / 2 - 0.012]);
  at(new THREE.CylinderGeometry(0.006, 0.006, 0.18, 6), std('#3d6b4f'), [-2.05, 1.035, UNDER.z1 - WT / 2 - 0.012]);
  // the chalkboard of cues
  const board = pic(1.6, 1.1, drawChalkboard, [1.7, 1.5, UNDER.z1 - WT / 2 - 0.012], Math.PI, 640);
  tag(board, 'chalkboard');
  // the revolve's gearwheel on the east wall, its dial, the brake and the crank
  m.gear = add(new THREE.Group());
  m.gear.position.set(GEAR.x, GEAR.y, GEAR.z);
  {
    const teeth = 36;
    at(new THREE.CylinderGeometry(GEAR.r, GEAR.r, 0.08, 48), M.gold, [0, 0, 0], [0, 0, Math.PI / 2], m.gear);
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2;
      at(new THREE.BoxGeometry(0.08, 0.09, 0.07), M.gold, [0, Math.cos(a) * (GEAR.r + 0.03), Math.sin(a) * (GEAR.r + 0.03)], [a, 0, 0], m.gear);
    }
    const dial = new THREE.Mesh(new THREE.CircleGeometry(GEAR.r * 0.92, 48), new THREE.MeshStandardMaterial({ map: tex(512, 512, drawDial), roughness: 0.5 }));
    dial.position.set(-0.045, 0, 0); dial.rotation.y = -Math.PI / 2;
    m.gear.add(dial);
    tag(dial, 'gear');
  }
  // the fixed pointer at the top of the wheel
  at(new THREE.ConeGeometry(0.06, 0.16, 3), M.goldBright, [GEAR.x - 0.1, GEAR.y + GEAR.r + 0.14, GEAR.z], [Math.PI, 0, 0]);
  stop([GEAR.x - 0.09, 0.2, GEAR.z - 0.98], [GEAR.x + 0.3, 2.3, GEAR.z + 0.98]);
  // the shaft up into the stage
  at(new THREE.CylinderGeometry(0.05, 0.05, H_UNDER - GEAR.y, 14), M.iron, [GEAR.x + 0.12, (H_UNDER + GEAR.y) / 2, GEAR.z]);
  // the brake: a lever in a lacquer box with a four-dial lock
  box([4.55, 0.7, -3.1], [4.9, 1.4, -2.4], M.black);
  m.brake = at(new THREE.BoxGeometry(0.05, 0.5, 0.05), M.iron, [4.45, 1.2, -2.75], [0, 0, 0.35]);
  const brakeLock = at(new THREE.BoxGeometry(0.04, 0.16, 0.34), M.gold, [4.53, 0.95, -2.75]);
  tag(brakeLock, 'brake'); tag(m.brake, 'brake');
  // the crank: an iron post and a wheel with a handle, chained to the gear
  box([CRANK[0] - 0.12, 0, CRANK[2] - 0.12], [CRANK[0] + 0.12, 0.95, CRANK[2] + 0.12], M.iron);
  m.crank = add(new THREE.Group());
  m.crank.position.set(CRANK[0], 1.05, CRANK[2]);
  at(new THREE.TorusGeometry(0.28, 0.03, 8, 28), M.gold, [0, 0, 0], [0, Math.PI / 2, 0], m.crank);
  for (let i = 0; i < 4; i++) at(new THREE.BoxGeometry(0.02, 0.56, 0.02), M.gold, [0, 0, 0], [(i * Math.PI) / 4, 0, 0], m.crank);
  at(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 8), M.wood, [-0.11, 0.26, 0], [0, 0, Math.PI / 2], m.crank);
  const crankHit = box([CRANK[0] - 0.3, 0.7, CRANK[2] - 0.35], [CRANK[0] + 0.2, 1.4, CRANK[2] + 0.35], M.invisible, { collider: false, shadow: false });
  tag(crankHit, 'crank');
// a drive belt runs from a sprocket on the crank's shaft round the back of the gear
  at(new THREE.CylinderGeometry(0.02, 0.02, 0.56, 10), M.iron, [CRANK[0] + 0.28, 1.05, CRANK[2]], [0, 0, Math.PI / 2]);
  at(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 24), M.gold, [GEAR.x, 1.05, CRANK[2]], [0, 0, Math.PI / 2]);
  for (const sgn of [-1, 1]) {
    const z0 = GEAR.z + 0.6, y0 = GEAR.y + sgn * 0.32, z1 = CRANK[2], y1 = 1.05 + sgn * 0.165;
    at(new THREE.BoxGeometry(0.035, 0.014, Math.hypot(z1 - z0, y1 - y0)), M.iron, [GEAR.x, (y0 + y1) / 2, (z0 + z1) / 2], [-Math.atan2(y1 - y0, z1 - z0), 0, 0]);
  }
  stop([CRANK[0] - 0.05, 0.9, CRANK[2] - 0.3], [GEAR.x + 0.3, 1.36, CRANK[2] + 0.3]);
  sign(0.8, 0.26, { lines: ['REVOLVE'], font: 'Poiret One' }, [UNDER.x1 - WT / 2 - 0.012, 2.2, GEAR.z - 1.5], -Math.PI / 2, 384);
  // gold work lights in cages
  for (const [x, z] of [[-2.5, 0.5], [2.5, -1.5]]) {
    at(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.15, 0.7) }), [x, H_UNDER - 0.35, z]);
    at(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 6), M.iron, [x, H_UNDER - 0.1, z]);
    at(new THREE.CylinderGeometry(0.035, 0.05, 0.08, 14), M.gold, [x, H_UNDER - 0.24, z]);
    for (let i = 0; i < 4; i++) at(new THREE.TorusGeometry(0.095, 0.005, 6, 28), M.gold, [x, H_UNDER - 0.35, z], [0, (i * Math.PI) / 4, 0]);
    at(new THREE.TorusGeometry(0.095, 0.005, 6, 28), M.gold, [x, H_UNDER - 0.35, z], [Math.PI / 2, 0, 0]);
    light('#ffd39a', 7, 9, [x, H_UNDER - 0.6, z]);
  }
  sign(1.1, 0.32, { lines: ['UNDER THE STAGE'], font: 'Poiret One' }, [-3.2, 2.2, UNDER.z1 - WT / 2 - 0.012], Math.PI, 512);

  // ---------- The compartment under the cage ----------
  // (all three swinging doors hang on the face of their wall and fold right back flat against it, so
  // an open door never narrows its doorway)
  const HANG = WT / 2 + 0.041;
  m.compDoor = add(new THREE.Group());
  m.compDoor.position.set(COMP_DOOR.x0, 0, UNDER.z0 + HANG);
  const leaf = at(new THREE.BoxGeometry(COMP_DOOR.x1 - COMP_DOOR.x0, 2.08, 0.08), M.black, [(COMP_DOOR.x1 - COMP_DOOR.x0) / 2, 1.04, 0], null, m.compDoor);
  leaf.userData.collider = true;
  tag(leaf, 'comp-door');
  // a gold sunburst on the door and its card lock: two little windows, rank and suit
  const burstDoor = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.9), new THREE.MeshStandardMaterial({ map: tex(512, 288, (c, w, h) => drawSunburst(c, w, h, { jade: false })), roughness: 0.3 }));
  burstDoor.position.set((COMP_DOOR.x1 - COMP_DOOR.x0) / 2, 1.5, 0.045); m.compDoor.add(burstDoor);
  m.cardLock = at(new THREE.BoxGeometry(0.34, 0.2, 0.04), M.gold, [(COMP_DOOR.x1 - COMP_DOOR.x0) / 2, 1.0, 0.06], null, m.compDoor);
  tag(m.cardLock, 'comp-door');
  sign(1.4, 0.2, { lines: ['DO NOT OPEN · CAGE COMPARTMENT'], font: 'Poiret One' }, [0, 2.22, UNDER.z0 + WT / 2 + 0.012], 0, 512);
  // inside: the pull cord and a velvet bench
  m.cord = add(new THREE.Group());
  at(new THREE.CylinderGeometry(0.012, 0.012, 1.2, 6), M.gold, [0, 1.7, -5.3], null, m.cord);
  const tassel = at(new THREE.ConeGeometry(0.06, 0.18, 10), M.gold, [0, 1.05, -5.3], null, m.cord);
  const cordHit = box([-0.2, 0.9, -5.5], [0.2, 2.3, -5.1], M.invisible, { collider: false, shadow: false });
  tag(cordHit, 'cord'); void tassel;
  deco([COMPARTMENT.x0 + 0.1, 0, COMPARTMENT.z0 + 0.1], [COMPARTMENT.x1 - 0.1, 0.35, COMPARTMENT.z0 + 0.45], M.velvet);
  sign(1.0, 0.26, { lines: ['EVERYONE IN', 'THEN PULL'], font: 'Poiret One' }, [0, 1.9, COMPARTMENT.z0 + WT / 2 + 0.012], 0, 384);
  light('#ffc98a', 3, 4, [0, 2.1, -5.1], 'comp');

  // ---------- The props room ----------
  // the props cabinet along the south wall: an open lacquer cabinet in four bays (linking rings and
  // scarves, top hats and wands, a sword stand under a crystal ball, juggling clubs and hatboxes),
  // with a rabbit peeking out of a hat on top. No two faces share a plane, so nothing flickers.
  {
    const X0 = PROPS.x0 + 0.5, X1 = PROPS.x0 + 4.5, ZF = PROPS.z1 - 0.6, ZB = PROPS.z1 - 0.15, T = 0.04, H = 1.9;
    const steel = std('#c8c8cc', { metalness: 0.6, roughness: 0.35 });
    const glass = std('#bcd8e8', { metalness: 0.1, roughness: 0.3, emissive: '#2a4a5a', emissiveIntensity: 0.35 });
    const wood = std('#5a3c24', { roughness: 0.75 });
    box([X0, 0, ZF], [X1, H + 0.08, ZB], M.invisible, { shadow: false }); // solid to walk into
    deco([X0 + T, 0.08, ZB - 0.03], [X1 - T, H, ZB], M.lacquer); // back
    for (const [x0, x1] of [[X0, X0 + T], [X1 - T, X1]]) deco([x0, 0, ZF], [x1, H, ZB], M.lacquer); // sides
    deco([X0 + T, 0, ZF + 0.02], [X1 - T, 0.08, ZB - 0.03], M.lacquer); // plinth, set back a touch
    deco([X0 - 0.01, H, ZF - 0.01], [X1 + 0.01, H + 0.04, ZB], M.lacquer); // top
    deco([X0 - 0.04, H + 0.04, ZF - 0.04], [X1 + 0.04, H + 0.08, ZB], M.gold); // cornice
    const DIV = [X0 + 1, X0 + 2, X0 + 3];
    for (const dx of DIV) deco([dx - 0.015, 0.08, ZF + 0.02], [dx + 0.015, H, ZB - 0.03], M.lacquer);
    const bays = [[X0 + T, DIV[0] - 0.015], [DIV[0] + 0.015, DIV[1] - 0.015], [DIV[1] + 0.015, DIV[2] - 0.015], [DIV[2] + 0.015, X1 - T]];
    const mid = (b) => (bays[b][0] + bays[b][1]) / 2;
    const ZM = (ZF + ZB) / 2;
    const shelf = (b, y) => {
      deco([bays[b][0], y, ZF + 0.02], [bays[b][1], y + 0.03, ZB - 0.03], wood);
      deco([bays[b][0], y - 0.005, ZF], [bays[b][1], y + 0.035, ZF + 0.02], M.gold, false); // gold lip
    };
    for (let b = 0; b < 4; b++) { shelf(b, 1.3); if (b !== 2) shelf(b, 0.7); }
    const S1 = 1.33, S0 = 0.73, FL = 0.08; // shelf tops and the plinth
    const hat = (x, y, z, s = 1) => {
      at(new THREE.CylinderGeometry(0.15 * s, 0.15 * s, 0.012, 24), M.black, [x, y + 0.006, z]);
      at(new THREE.CylinderGeometry(0.085 * s, 0.09 * s, 0.17 * s, 20), M.black, [x, y + 0.012 + 0.085 * s, z]);
      at(new THREE.CylinderGeometry(0.0915 * s, 0.0915 * s, 0.025 * s, 20), M.velvet, [x, y + 0.03 * s, z]);
    };
    // bay 1: linking rings on a peg, a stack of silk scarves, a striped hatbox
    at(new THREE.CylinderGeometry(0.012, 0.012, 0.25, 8), M.gold, [mid(0), 1.75, ZB - 0.15], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 3; i++) at(new THREE.TorusGeometry(0.17, 0.012, 8, 32), M.gold, [mid(0) + (i - 1) * 0.09, 1.57 - Math.abs(i - 1) * 0.04, ZM], [0, (i - 1) * 0.5, 0]);
    ['#d84a6a', '#e8b84a', '#4a9ad8', '#6ac87a', IVORY].forEach((c, i) => {
      at(new THREE.BoxGeometry(0.34 - i * 0.02, 0.03, 0.24), std(c, { roughness: 1 }), [mid(0) + (i % 2 ? 0.02 : -0.02), S0 + 0.015 + i * 0.03, ZM], [0, (i % 3 - 1) * 0.12, 0]);
    });
    for (const [y, c] of [[FL, GARNET], [FL + 0.2, IVORY]]) at(new THREE.CylinderGeometry(0.2, 0.2, 0.2, 24), std(c, { roughness: 0.8 }), [mid(0), y + 0.1, ZM]);
    at(new THREE.CylinderGeometry(0.205, 0.205, 0.03, 24), M.gold, [mid(0), FL + 0.389, ZM]);
    // bay 2: three top hats, wands, decks of cards
    for (let i = 0; i < 3; i++) hat(mid(1) + (i - 1) * 0.3, S1, ZM);
    for (let i = 0; i < 4; i++) {
      at(new THREE.CylinderGeometry(0.01, 0.01, 0.38, 8), M.black, [mid(1) - 0.05, S0 + 0.012 + i * 0.022, ZF + 0.12 + i * 0.05], [0, 0, Math.PI / 2 + 0.05 * (i - 1.5)]);
      for (const s of [-1, 1]) at(new THREE.CylinderGeometry(0.0105, 0.0105, 0.05, 8), M.ivory, [mid(1) - 0.05 + s * 0.17, S0 + 0.012 + i * 0.022, ZF + 0.12 + i * 0.05], [0, 0, Math.PI / 2]);
    }
    at(new THREE.BoxGeometry(0.42, 0.06, 0.1), M.velvet, [mid(1), S0 + 0.03, ZB - 0.12]);
    for (let i = 0; i < 6; i++) at(new THREE.BoxGeometry(0.065, 0.09, 0.025), std([GARNET, ONYX, JADE][i % 3], { roughness: 0.6 }), [mid(1) - 0.3 + i * 0.12, FL + 0.045, ZM + 0.05], [0, (i % 2 ? 0.15 : -0.1), 0]);
    // bay 3: a sword stand on the floor, a crystal ball on a gold stand above
    at(new THREE.BoxGeometry(0.8, 0.06, 0.2), M.gold, [mid(2), FL + 0.03, ZM]);
    for (let i = 0; i < 4; i++) {
      const sx = mid(2) - 0.27 + i * 0.18, tilt = (i - 1.5) * 0.05;
      const sw = add(new THREE.Group()); sw.position.set(sx, FL + 0.06, ZM); sw.rotation.z = tilt;
      at(new THREE.BoxGeometry(0.03, 0.82, 0.006), steel, [0, 0.41, 0], null, sw);
      at(new THREE.BoxGeometry(0.16, 0.025, 0.03), M.gold, [0, 0.83, 0], null, sw);
      at(new THREE.CylinderGeometry(0.014, 0.014, 0.14, 8), M.black, [0, 0.91, 0], null, sw);
      at(new THREE.SphereGeometry(0.025, 12, 8), M.gold, [0, 0.99, 0], null, sw);
    }
    at(new THREE.CylinderGeometry(0.06, 0.1, 0.08, 20), M.gold, [mid(2), S1 + 0.04, ZM]);
    at(new THREE.SphereGeometry(0.15, 32, 20), glass, [mid(2), S1 + 0.08 + 0.13, ZM]);
    // bay 4: juggling clubs, a little drum, a pile of hatboxes
    for (let i = 0; i < 3; i++) {
      const cl = add(new THREE.Group()); cl.position.set(mid(3) - 0.2 + i * 0.2, S1, ZM); cl.rotation.z = (i - 1) * 0.15;
      const c = std(['#e8b84a', '#d84a6a', '#4a9ad8'][i], { roughness: 0.4 });
      at(new THREE.CylinderGeometry(0.012, 0.045, 0.2, 14), c, [0, 0.2, 0], null, cl);
      at(new THREE.SphereGeometry(0.045, 14, 10), c, [0, 0.3, 0], null, cl);
      at(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 8), M.ivory, [0, 0.05, 0], null, cl);
      at(new THREE.SphereGeometry(0.02, 10, 8), M.ivory, [0, 0.01, 0], null, cl);
    }
    at(new THREE.CylinderGeometry(0.16, 0.16, 0.16, 24), M.velvet, [mid(3), S0 + 0.08, ZM]);
    for (const y of [S0 + 0.008, S0 + 0.156]) at(new THREE.CylinderGeometry(0.165, 0.165, 0.016, 24), M.gold, [mid(3), y, ZM]);
    at(new THREE.CylinderGeometry(0.155, 0.155, 0.003, 24), M.ivory, [mid(3), S0 + 0.1655, ZM]);
    [[0.18, 0.22, JADE], [0.15, 0.18, IVORY], [0.12, 0.14, GARNET]].reduce((y, [r, h, c], i) => {
      at(new THREE.CylinderGeometry(r, r, h, 24), std(c, { roughness: 0.8 }), [mid(3) + (i - 1) * 0.03, y + h / 2, ZM]);
      at(new THREE.CylinderGeometry(r + 0.006, r + 0.006, 0.03, 24), M.gold, [mid(3) + (i - 1) * 0.03, y + h - 0.011, ZM]);
      return y + h + 0.005;
    }, FL);
    // on top: a top hat with a white rabbit peeking out
    const tx = (X0 + X1) / 2, ty = H + 0.08;
    hat(tx, ty, ZM + 0.02, 1.2);
    const fur = std('#f4f1ea', { roughness: 0.9 }), pink = std('#f0a8b8', { roughness: 0.9 });
    at(new THREE.SphereGeometry(0.07, 16, 12), fur, [tx, ty + 0.235, ZM + 0.02]);
    for (const s of [-1, 1]) {
      const ear = at(new THREE.SphereGeometry(0.03, 12, 10), fur, [tx + s * 0.035, ty + 0.34, ZM + 0.02], [0, 0, -s * 0.2]);
      ear.scale.set(1, 3, 0.6);
      const inner = at(new THREE.SphereGeometry(0.018, 10, 8), pink, [tx + s * 0.036, ty + 0.34, ZM + 0.005], [0, 0, -s * 0.2]);
      inner.scale.set(1, 3, 0.4);
      at(new THREE.SphereGeometry(0.009, 8, 6), M.black, [tx + s * 0.025, ty + 0.25, ZM - 0.045]);
    }
    at(new THREE.SphereGeometry(0.01, 8, 6), pink, [tx, ty + 0.225, ZM - 0.05]);
    const rack = box([X0, 0.1, ZF - 0.02], [X1, H, ZF], M.invisible, { collider: false, shadow: false });
    tag(rack, 'props');
  }
  // a tall dovecote with nobody home
  box([-6.2, 0.3, 3.0], [-5.4, 1.55, 3.7], M.ivory);
  stop([-6.25, 0, 2.95], [-5.35, 2.05, 3.75]);
  for (const x of [-6.14, -5.46]) for (const z of [3.06, 3.64]) at(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 10), M.wood, [x, 0.15, z]);
  at(new THREE.ConeGeometry(0.66, 0.5, 4), M.wood, [-5.8, 1.8, 3.35], [0, Math.PI / 4, 0]);
  at(new THREE.SphereGeometry(0.04, 14, 10), M.gold, [-5.8, 2.07, 3.35]);
  for (let q = 0; q < 2; q++) for (let k = 0; k < 2; k++) {
    const x = -5.96 + k * 0.32, y = 0.75 + q * 0.45;
    at(new THREE.CircleGeometry(0.095, 28), M.black, [x, y, 2.994], [0, Math.PI, 0]);
    at(new THREE.TorusGeometry(0.1, 0.012, 8, 28), M.gold, [x, y, 2.995]);
    at(new THREE.CylinderGeometry(0.01, 0.01, 0.1, 8), M.wood, [x, y - 0.15, 2.95], [Math.PI / 2, 0, 0]);
  }
  const cote = box([-6.25, 0, 2.95], [-5.35, 1.65, 3.0], M.invisible, { collider: false, shadow: false });
  tag(cote, 'dovecote');
  // the shelf with Henri's code book
  // an open bookcase: back, sides and top in lacquer, gold shelves between the sides (no two faces
  // share a plane, so nothing flickers)
  {
    const X0 = PROPS.x0 + 0.1, X1 = PROPS.x0 + 0.62, Z0 = -3.4, Z1 = -1.0, T = 0.04;
    box([X0, 0, Z0], [X1, 2.2, Z1], M.invisible, { shadow: false }); // solid to walk into
    deco([X0, 0, Z0 + T], [X0 + T, 2.16, Z1 - T], M.lacquer); // back
    for (const [z0, z1] of [[Z0, Z0 + T], [Z1 - T, Z1]]) deco([X0, 0, z0], [X1, 2.2, z1], M.lacquer); // sides
    deco([X0, 2.16, Z0 + T], [X1, 2.2, Z1 - T], M.lacquer); // top
    const shelfGold = std(GOLD, { metalness: 0.3, roughness: 0.6, emissive: '#3a2a0a', emissiveIntensity: 0.4 }); // matte, so no glints crawl along the edges
    for (const y of [0.06, 0.6, 1.2, 1.8]) deco([X0 + T, y, Z0 + T], [X1 - 0.005, y + 0.04, Z1 - T], shelfGold);
  }
  const book = at(new THREE.BoxGeometry(0.2, 0.05, 0.28), std(GARNET, { roughness: 0.6 }), [PROPS.x0 + 0.44, 1.266, -2.2], [0, 0.2, 0]);
  tag(book, 'codebook');
  sign(0.7, 0.22, { lines: ['MIND-READING ACT'], font: 'Poiret One' }, [PROPS.x0 + WT / 2 + 0.012, 2.45, -2.2], Math.PI / 2, 384);
  for (let i = 0; i < 5; i++) at(new THREE.BoxGeometry(0.16, 0.22, 0.05), std([JADE, GARNET, IVORY, ONYX, '#6b4a2e'][i], { roughness: 0.5 }), [PROPS.x0 + 0.4, 0.751, -3.1 + i * 0.12]);
  // the card table: a round green-baize table, the spilled deck and Mirabel's notes
  at(new THREE.CylinderGeometry(0.6, 0.6, 0.05, 28), std('#21543f', { roughness: 0.9 }), [TABLE[0], 0.76, TABLE[2]]);
  at(new THREE.CylinderGeometry(0.62, 0.62, 0.03, 28), M.gold, [TABLE[0], 0.735, TABLE[2]]);
  at(new THREE.CylinderGeometry(0.05, 0.08, 0.74, 10), M.black, [TABLE[0], 0.37, TABLE[2]]);
  box([TABLE[0] - 0.52, 0, TABLE[2] - 0.52], [TABLE[0] + 0.52, 0.785, TABLE[2] + 0.52], M.invisible, { shadow: false });
  at(new THREE.CylinderGeometry(0.3, 0.34, 0.04, 24), M.black, [TABLE[0], 0.02, TABLE[2]]);
  const notes = pic(0.26, 0.34, (c, w, h) => drawPage(c, w, h, { title: 'THE STACK', lines: ['M.\'s stack (learn it, Henri!)'] }), [TABLE[0] + 0.15, 0.79, TABLE[2] - 0.1], 0, 256);
  notes.rotation.set(-Math.PI / 2, 0, 0.3);
  tag(notes, 'deck-notes');
  // a messy pile of cards face down (the spilled deck)
  for (let i = 0; i < 12; i++) {
    const c = at(new THREE.BoxGeometry(0.07, 0.003, 0.1), std(GARNET, { roughness: 0.6 }), [TABLE[0] - 0.22 + Math.sin(i * 2.3) * 0.08, 0.79 + i * 0.003, TABLE[2] + 0.12 + Math.cos(i * 1.7) * 0.06], [0, i * 0.7, 0]);
    tag(c, 'deck');
  }
  // the scattered cards, each with its place in the stack penciled on the back
  const spots = [[-9.4, 0.005, 2.6, 0.4], [-7.35, 0.005, 2.3, -0.5], [-10.8, 0.005, -0.4, 1.2], [-6.6, 0.005, -2.6, 2.4]];
  SCATTERED.forEach((n, i) => {
    const [x, y, z, rot] = spots[i];
    const card = pic(0.09, 0.13, (c, w, h) => drawCard(c, w, h, { n }), [x, y + 0.002, z], 0, 128);
    card.rotation.set(-Math.PI / 2, 0, rot);
    tag(card, 'card', { n });
    m.cards.push(card);
  });
  // a big framed playbill
  pic(1.0, 1.5, drawPlaybill, [-7.0, 1.65, PROPS.z1 - WT / 2 - 0.012], Math.PI, 512);
  // the first trunk (the props-room one)
  function trunk(t) {
    const { at: [x, z] } = TRUNKS[t];
    const g = add(new THREE.Group()); g.position.set(x, 0, z);
    const W = 1.0, D = 0.9, HT = 2.05;
    // back and sides (solid), a lacquered top with a gold star, the door that shuts when someone's in
    box([x - W / 2 + 0.06, 0, z - D / 2], [x + W / 2 - 0.06, HT, z - D / 2 + 0.06], M.lacquer);
    box([x - W / 2, 0, z - D / 2], [x - W / 2 + 0.06, HT, z + D / 2], M.lacquer);
    box([x + W / 2 - 0.06, 0, z - D / 2], [x + W / 2, HT, z + D / 2], M.lacquer);
    deco([x - W / 2, HT, z - D / 2], [x + W / 2, HT + 0.08, z + D / 2], M.gold);
    for (const y of [0.3, 1.0, 1.7]) {
      deco([x - W / 2 - 0.01, y, z - D / 2], [x - W / 2, y + 0.04, z + D / 2], M.gold, false);
      deco([x + W / 2, y, z - D / 2], [x + W / 2 + 0.01, y + 0.04, z + D / 2], M.gold, false);
    }
    const door = add(new THREE.Group(), g); door.position.set(-W / 2, 0, D / 2);
    const leafT = at(new THREE.BoxGeometry(W, HT, 0.04), M.lacquer, [W / 2, HT / 2, 0], null, door);
    const star = at(starGeo(0.18), M.goldBright, [W / 2, HT * 0.62, 0.025], null, door);
    const starBack = at(starGeo(0.18), M.goldBright, [W / 2, HT * 0.62, -0.025], [0, Math.PI, 0], door);
    for (const piece of [leafT, star, starBack]) tag(piece, 'trunk', { trunk: t });
    const hit = box([x - W / 2, 0.2, z - D / 2 + 0.06], [x + W / 2, HT, z + D / 2], M.invisible, { collider: false, shadow: false });
    tag(hit, 'trunk', { trunk: t });
    door.rotation.y = -1.9;
    // solid where the door stands open, and across the front while it's shut (the client picks one)
    m.trunkSolids[t] = {
      open: stop([x - W / 2 - 0.34, 0, z + D / 2], [x - W / 2 + 0.02, HT, z + D / 2 + 0.95]),
      shut: stop([x - W / 2, 0, z + D / 2 - 0.05], [x + W / 2, HT, z + D / 2 + 0.03]),
    };
    m.trunkSolids[t].shut.userData.collider = false;
    return door;
  }
  m.trunkSolids = {};
  m.trunks = { a: trunk('a'), b: trunk('b') };
  light('#ffd39a', 8, 11, [-9, 2.9, 0], 'props');
  light('#ffd39a', 4, 7, [-11.5, 2.6, 2.5]);

  // the wings door: a lacquer door with a gold bolt on the wings side
  m.wingsDoor = add(new THREE.Group());
  m.wingsDoor.position.set(WINGS_DOOR.x0, 0, PROPS.z0 + HANG);
  const wd = at(new THREE.BoxGeometry(WINGS_DOOR.x1 - WINGS_DOOR.x0, DOOR_H, 0.08), M.lacquer, [(WINGS_DOOR.x1 - WINGS_DOOR.x0) / 2, DOOR_H / 2, 0], null, m.wingsDoor);
  wd.userData.collider = true;
  tag(wd, 'wings-door');
  m.bolt = at(new THREE.BoxGeometry(0.3, 0.04, 0.04), M.gold, [(WINGS_DOOR.x1 - WINGS_DOOR.x0) - 0.25, 1.1, -0.07], null, m.wingsDoor);
  at(new THREE.SphereGeometry(0.04, 10, 8), M.gold, [WINGS_DOOR.x1 - WINGS_DOOR.x0 - 0.25, 1.05, 0.07], null, m.wingsDoor); // a knob on the props side
  sign(1.0, 0.24, { lines: ['TO THE WINGS'], font: 'Poiret One' }, [(WINGS_DOOR.x0 + WINGS_DOOR.x1) / 2, 2.45, PROPS.z0 + WT / 2 + 0.012], 0, 384);
  sign(1.0, 0.24, { lines: ['PROPS ROOM'], font: 'Poiret One' }, [(WINGS_DOOR.x0 + WINGS_DOOR.x1) / 2, 2.45, PROPS.z0 - WT / 2 - 0.012], Math.PI, 384);

  // ---------- The wings ----------
  // the prompt corner: Henri's desk, the script, the cue light panel
  box([PROMPT[0] - 0.55, 0, PROMPT[2] - 0.5], [PROMPT[0] + 0.45, 1.0, PROMPT[2] + 0.5], M.wood);
  const script = pic(0.34, 0.26, (c, w, h) => drawPage(c, w, h, { title: 'PROMPT BOOK', lines: ['Volunteers: down the trap at "Ta-da!", up again at Q31.'] }), [PROMPT[0] - 0.1, 1.012, PROMPT[2] + 0.15], 0, 256);
  script.rotation.set(-Math.PI / 2, 0, 0.1);
  tag(script, 'prompt-book');
  m.cuePanel = add(new THREE.Group());
  m.cuePanel.position.set(PROMPT[0] + 0.2, 1.3, PROMPT[2] - 0.38);
  at(new THREE.BoxGeometry(0.7, 0.5, 0.08), M.black, [0, 0, 0], null, m.cuePanel);
  for (const x of [-0.28, 0.28]) at(new THREE.BoxGeometry(0.05, 0.06, 0.08), M.gold, [x, -0.275, 0], null, m.cuePanel);
  stop([PROMPT[0] - 0.15, 1.0, PROMPT[2] - 0.42], [PROMPT[0] + 0.55, 1.7, PROMPT[2] - 0.34]);
  m.cueLamps = {};
  CUE_COLORS.forEach((col, i) => {
    const x = -0.24 + i * 0.16;
    const lamp = at(new THREE.SphereGeometry(0.045, 12, 8), new THREE.MeshBasicMaterial({ color: { red: '#3a0d0d', amber: '#3a2a0a', green: '#0d2a14', blue: '#0d1a3a' }[col] }), [x, 0.12, 0.05], null, m.cuePanel);
    m.cueLamps[col] = lamp;
    const sw = at(new THREE.BoxGeometry(0.05, 0.1, 0.05), M.gold, [x, -0.1, 0.06], null, m.cuePanel);
    tag(sw, 'cue', { color: col }); tag(lamp, 'cue', { color: col });
  });
  sign(0.7, 0.14, { lines: ['CUE LIGHT'], font: 'Poiret One' }, [PROMPT[0] + 0.2, 1.62, PROMPT[2] - 0.33], 0, 256);
  m.cueLight = light('#ffffff', 0, 5, [PROMPT[0] + 0.2, 1.8, PROMPT[2]], 'cue');
  // the playbill and a fire bucket, ropes from the fly gallery
  pic(0.8, 1.2, drawPlaybill, [-9.0, 1.7, WINGS.z0 + WT / 2 + 0.012], 0, 384);
  at(new THREE.CylinderGeometry(0.14, 0.11, 0.3, 14), std(GARNET), [-12.4, 0.15, -4.6]);
  for (let i = 0; i < 6; i++) at(new THREE.CylinderGeometry(0.015, 0.015, H_WINGS, 6), std('#c9b48a', { roughness: 1 }), [-12.6, H_WINGS / 2, -7.5 + i * 0.12]);
  box([-12.9, 0.9, -8.0], [-12.75, 1.0, -6.6], M.iron); // the pin rail
  stop([-12.9, 0, -8.0], [-12.56, H_WINGS, -6.6]);
  stop([-12.54, 0, -4.74], [-12.26, 0.3, -4.46]);
  light('#b4c4ff', 16, 13, [-9, 4.2, -8], 'wings');
  light('#ffd39a', 5, 6, [PROMPT[0] - 0.4, 2.0, PROMPT[2] + 0.2]);
  sign(1.4, 0.3, { lines: ['STAGE LEFT · PROMPT CORNER'], font: 'Poiret One' }, [-7.5, 3.0, WINGS.z0 + WT / 2 + 0.012], 0, 512);

  // ---------- The dressing room ----------
  m.dressDoor = add(new THREE.Group());
  m.dressDoor.position.set(WINGS.x0 - HANG, 0, DRESS_DOOR.z1); // opens into the dressing room
  const dd = at(new THREE.BoxGeometry(0.08, DOOR_H, DRESS_DOOR.z1 - DRESS_DOOR.z0), M.burst, [0, DOOR_H / 2, -(DRESS_DOOR.z1 - DRESS_DOOR.z0) / 2], null, m.dressDoor);
  dd.userData.collider = true;
  tag(dd, 'dress-door');
  at(starGeo(0.17), M.goldBright, [0.05, 1.6, -(DRESS_DOOR.z1 - DRESS_DOOR.z0) / 2], [0, Math.PI / 2, 0], m.dressDoor);
  sign(1.2, 0.3, { lines: ['MISS MIRABEL'], font: 'Limelight' }, [WINGS.x0 + WT / 2 + 0.012, 2.45, (DRESS_DOOR.z0 + DRESS_DOOR.z1) / 2], Math.PI / 2, 384);
  // the bulb-ringed mirror on the north wall, a dressing table under it
  box([-19.6, 0, DRESS.z0 + 0.1], [-17.6, 0.78, DRESS.z0 + 0.65], M.black);
  deco([-19.6, 0.78, DRESS.z0 + 0.1], [-17.6, 0.81, DRESS.z0 + 0.65], M.gold);
  const mirror = plane(1.6, 1.0, std('#aebac2', { metalness: 0.4, roughness: 0.35, emissive: '#3a3226', emissiveIntensity: 0.5 }), [-18.6, 1.45, DRESS.z0 + WT / 2 + 0.012], 0);
  tag(mirror, 'mirror');
  for (let i = 0; i < 14; i++) {
    const tpos = i < 5 ? [-19.45 + i * 0.4, 2.0] : i < 10 ? [-19.45 + (i - 5) * 0.4, 0.9] : i < 12 ? [-19.45, 1.18 + (i - 10) * 0.45] : [-17.75, 1.18 + (i - 12) * 0.45];
    at(new THREE.SphereGeometry(0.042, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.45, 1.2, 0.8) }), [tpos[0], tpos[1], DRESS.z0 + 0.16]);
  }
  light('#ffe2b0', 6, 7, [-18.6, 1.6, DRESS.z0 + 0.8], 'mirror');
  // a costume rail against the west wall
  at(new THREE.CylinderGeometry(0.02, 0.02, 2.4, 8), M.gold, [-19.5, 1.8, -7.6], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 6; i++) {
    const col = [GARNET, JADE, IVORY, ONYX, GOLD, GARNET][i];
    const cloth = std(col, { roughness: 0.9, side: THREE.DoubleSide }), z = -8.6 + i * 0.38, len = [0.95, 1.1, 0.85][i % 3];
    // a gown or a tailcoat on its hanger: shoulders, a waist, a skirt with folds
    const pts = [[0.02, 0], [0.1, -0.03], [0.16, -0.09], [0.15, -0.2], [0.105, -0.36], [0.12, -0.44], [0.17, -0.65], [0.21, -len]].map(([q, y]) => new THREE.Vector2(q, y));
    const gown = new THREE.LatheGeometry(pts, 36), gp = gown.attributes.position;
    for (let k = 0; k < gp.count; k++) {
      const a = Math.atan2(gp.getZ(k), gp.getX(k)), fold = 1 + Math.sin(a * 9) * 0.09 * Math.min(1, Math.max(0, (-gp.getY(k) - 0.4) / 0.3));
      gp.setX(k, gp.getX(k) * fold * 1.25); gp.setZ(k, gp.getZ(k) * fold * 0.62);
    }
    gown.computeVertexNormals();
    at(gown, cloth, [-19.5, 1.66, z]);
    at(new THREE.TorusGeometry(0.138, 0.012, 8, 32), M.gold, [-19.5, 1.27, z], [Math.PI / 2, 0, 0]).scale.set(1, 0.52, 1);
    at(new THREE.TorusGeometry(0.03, 0.005, 6, 16, Math.PI * 1.4), M.iron, [-19.5, 1.79, z], [0, 0, -0.6]);
    at(new THREE.CylinderGeometry(0.005, 0.005, 0.11, 6), M.iron, [-19.5, 1.71, z]);
  }
  for (const z of [-8.8, -6.4]) at(new THREE.CylinderGeometry(0.02, 0.02, 1.8, 10), M.gold, [-19.5, 0.9, z]);
  const rail = box([-19.85, 0, -8.9], [-19.15, 1.9, -6.4], M.invisible, { shadow: false });
  tag(rail, 'costumes');
  // a chaise and a potted palm (clear of the door and of the picture)
  box([-17.0, 0, DRESS.z0 + 0.2], [-15.2, 0.45, DRESS.z0 + 0.9], M.jade);
  deco([-17.0, 0.45, DRESS.z0 + 0.2], [-15.2, 0.8, DRESS.z0 + 0.35], M.jade);
  // Mirabel's bowing star on the floor
  const star = at(starGeo(STAR.radius), M.goldBright, [STAR.at[0], 0.006, STAR.at[1]], [-Math.PI / 2, 0, Math.PI / 2]);
  tag(star, 'star');
  sign(0.5, 0.12, { lines: ['where I take my bow'], font: 'Josefin Sans', bg: '#0000', border: null, fg: IVORY }, [STAR.at[0] + 0.05, 0.012, STAR.at[1] + 0.5], 0, 256).rotation.set(-Math.PI / 2, 0, Math.PI / 2 + 0.8);
  m.picture = buildPicture();
  root.add(m.picture);
  tag(m.picture, 'streaks');
  light('#ffe2b0', 4, 9, [-16, 3.0, -6.5], 'dress');

  // ---------- The stage (seen through the gap, never walked) ----------
  m.stage = add(new THREE.Group());
  const disc = at(new THREE.CylinderGeometry(REVOLVE.r, REVOLVE.r, 0.06, 64), M.stage, [REVOLVE.x, 0.03, REVOLVE.z]);
  disc.castShadow = false;
  at(new THREE.TorusGeometry(REVOLVE.r, 0.03, 6, 64), M.gold, [REVOLVE.x, 0.06, REVOLVE.z], [Math.PI / 2, 0, 0]);
  m.revolve = add(new THREE.Group());
  m.revolve.position.set(REVOLVE.x, 0.06, REVOLVE.z);
  // the golden cage on the revolve, off-center so you can see it turn
  m.cage = add(new THREE.Group(), m.revolve);
  m.cage.position.set(1.4, 0, 0);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; at(new THREE.CylinderGeometry(0.02, 0.02, 2.4, 6), M.gold, [Math.cos(a) * 0.9, 1.2, Math.sin(a) * 0.9], null, m.cage); }
  for (const y of [0.05, 2.4]) at(new THREE.TorusGeometry(0.9, 0.04, 6, 32), M.gold, [0, y, 0], [Math.PI / 2, 0, 0], m.cage);
  at(new THREE.ConeGeometry(0.95, 0.6, 32, 1, true), M.gold, [0, 2.7, 0], null, m.cage);
  m.silk = at(new THREE.ConeGeometry(1.05, 2.9, 24, 1, true), std('#e9dccb', { roughness: 1, side: THREE.DoubleSide, transparent: true, opacity: 0.92 }), [0, 1.5, 0], null, m.cage);
  // a lone gold chair where the volunteers sat
  at(new THREE.BoxGeometry(0.45, 0.05, 0.45), M.velvet, [-1.6, 0.45, 0.4], null, m.revolve);
  for (const dx of [-0.19, 0.19]) for (const dz of [-0.19, 0.19]) { const tall = dx < 0; at(new THREE.CylinderGeometry(0.018, 0.018, tall ? 0.95 : 0.43, 10), M.gold, [-1.6 + dx, tall ? 0.475 : 0.215, 0.4 + dz], null, m.revolve); }
  at(new THREE.BoxGeometry(0.03, 0.22, 0.36), M.velvet, [-1.79, 0.8, 0.4], null, m.revolve);
  // Mirabel herself, mid-patter at the front of the stage: a tall figure in a garnet tailcoat
  m.mirabel = add(new THREE.Group(), m.stage);
  m.mirabel.position.set(5.6, 0, -9.0);
  at(new THREE.CapsuleGeometry(0.28, 1.05, 8, 20), std(GARNET, { roughness: 0.35 }), [0, 0.85, 0], null, m.mirabel);
  at(new THREE.SphereGeometry(0.21, 20, 14), std('#6b4530', { roughness: 0.5 }), [0, 1.72, 0], null, m.mirabel);
  at(new THREE.CylinderGeometry(0.17, 0.17, 0.3, 18), M.black, [0, 2.0, 0], null, m.mirabel);
  at(new THREE.CylinderGeometry(0.26, 0.26, 0.02, 18), M.black, [0, 1.86, 0], null, m.mirabel);
  at(new THREE.TorusGeometry(0.29, 0.035, 8, 30), M.gold, [0, 1.42, 0], [Math.PI / 2, 0, 0], m.mirabel);
  at(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 6), M.black, [0.32, 1.25, 0.1], [0.4, 0, -0.6], m.mirabel); // the wand
  // footlights, the proscenium edge in gold, the audience in the dark
  for (let z = STAGE.z0 + 0.4; z < STAGE.z1; z += 0.7) at(new THREE.SphereGeometry(0.06, 10, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 2.2, 1.3) }), [STAGE.x1 - 0.2, 0.08, z], null, m.stage);
  deco([STAGE.x1 - 0.05, -1.2, STAGE.z0], [STAGE.x1 + 0.05, 0.02, STAGE.z1], M.gold, false);
  const house = plane(26, 9, new THREE.MeshBasicMaterial({ map: tex(1024, 360, drawAudience) }), [STAGE.x1 + 6, 1.5, (STAGE.z0 + STAGE.z1) / 2], -Math.PI / 2);
  house.castShadow = false;
  deco([STAGE.x0, -0.2, STAGE.z0 - 0.2], [STAGE.x1, 7, STAGE.z0], M.black, false); // the back wall
  { const s = new THREE.SpotLight('#fff1d0', 70, 18, 0.45, 0.5, 1.2); s.position.set(REVOLVE.x + 3, 7, REVOLVE.z + 2); s.target.position.set(REVOLVE.x + 1.4, 0, REVOLVE.z); root.add(s, s.target); m.lights.stage = s; }
  light('#ffc27a', 10, 9, [STAGE.x1 - 0.6, 0.8, -11], 'foot');

  // ---------- Merge the still pieces ----------
  mergeStatic(root, [m.drawer, m.drawerLock, m.gear, m.brake, m.crank, m.compDoor, m.cord, m.trunks.a, m.trunks.b, m.trunkSolids.a.open, m.trunkSolids.a.shut, m.trunkSolids.b.open, m.trunkSolids.b.shut, m.wingsDoor, m.bolt, m.cuePanel,
    m.dressDoor, m.picture, m.revolve, m.stage, m.cards, m.gapBlock, interactables].flat().filter(Boolean));
  return { root, interactables, m };

  // ---------- The picture only the star sees ----------
  // Strokes drawn on an imaginary sheet in front of the star, each little piece projected along its
  // ray onto whichever wall, floor or ceiling it meets: from the star they line up into a sunburst
  // and four numbers; from anywhere else they're gold streaks that look like nothing at all.
  function buildPicture() {
    const eye = new THREE.Vector3(STAR.at[0], 1.6, STAR.at[1]);
    const f = new THREE.Vector3(...STAR_LOOK).sub(eye).normalize();
    const right = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize();
    const up = new THREE.Vector3().crossVectors(right, f).normalize();
    const SPAN = 0.42;
    const IN = { x0: DRESS.x0 + WT / 2, x1: DRESS.x1 - WT / 2, y0: 0.004, y1: H - 0.004, z0: DRESS.z0 + WT / 2, z1: DRESS.z1 - WT / 2 };
    // where a ray from the eye meets the inside of the room: [point, surface]
    const hit = (dir) => {
      let best = null;
      const tryPlane = (axis, value, surf) => {
        const d = dir[axis];
        if (Math.abs(d) < 1e-6) return;
        const t = (value - eye[axis]) / d;
        if (t <= 0 || (best && t >= best.t)) return;
        const p = eye.clone().addScaledVector(dir, t);
        if (p.x < IN.x0 - 1e-4 || p.x > IN.x1 + 1e-4 || p.y < IN.y0 - 1e-4 || p.y > IN.y1 + 1e-4 || p.z < IN.z0 - 1e-4 || p.z > IN.z1 + 1e-4) return;
        best = { t, p, surf };
      };
      tryPlane('x', IN.x0, 'w'); tryPlane('x', IN.x1, 'e'); tryPlane('y', IN.y0, 'floor'); tryPlane('y', IN.y1, 'ceiling'); tryPlane('z', IN.z0, 'n'); tryPlane('z', IN.z1, 's');
      return best;
    };
    const NORMAL = { w: [1, 0, 0], e: [-1, 0, 0], floor: [0, 1, 0], ceiling: [0, -1, 0], n: [0, 0, 1], s: [0, 0, -1] };
    const ray = (u, v) => f.clone().addScaledVector(right, u * SPAN).addScaledVector(up, v * SPAN).normalize();
    // the strokes, in the sheet's coordinates (-1..1, y up)
    const strokes = [];
    const C = [0, 0.3];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      strokes.push([[C[0] + Math.cos(a) * 0.16, C[1] + Math.sin(a) * 0.16], [C[0] + Math.cos(a) * 0.42, C[1] + Math.sin(a) * 0.42]]);
    }
    const circle = (r) => Array.from({ length: 41 }, (_, k) => [C[0] + Math.cos((k / 40) * Math.PI * 2) * r, C[1] + Math.sin((k / 40) * Math.PI * 2) * r]);
    strokes.push(circle(0.12), circle(0.46));
    const DIGITS = {
      4: [[[0.72, 0], [0.72, 1], [0.02, 0.36], [0.98, 0.36]]],
      7: [[[0.05, 1], [0.95, 1], [0.38, 0]], [[0.3, 0.5], [0.75, 0.5]]],
      1: [[[0.28, 0.78], [0.55, 1], [0.55, 0]], [[0.28, 0], [0.82, 0]]],
      6: [[[0.82, 0.96], [0.42, 0.72], [0.14, 0.38], [0.16, 0.12], [0.45, 0], [0.8, 0.1], [0.88, 0.36], [0.6, 0.52], [0.25, 0.46], [0.14, 0.34]]],
    };
    ['4', '7', '1', '6'].forEach((d, i) => {
      const x0 = -0.78 + i * 0.42, y0 = -0.82, w = 0.28, h = 0.4;
      for (const line of DIGITS[d]) strokes.push(line.map(([x, y]) => [x0 + x * w, y0 + y * h]));
    });
    // a stepped frame round the numbers
    strokes.push([[-0.86, -0.3], [0.86, -0.3]], [[-0.86, -0.92], [0.86, -0.92]]);
    // cut every stroke into short pieces and lay each on the surface its ray meets
    const pos = [];
    const piece = (a, b) => {
      const ha = hit(ray(...a)), hb = hit(ray(...b));
      if (!ha || !hb || ha.surf !== hb.surf) return;
      const n = new THREE.Vector3(...NORMAL[ha.surf]);
      const p1 = ha.p.clone().addScaledVector(n, 0.006), p2 = hb.p.clone().addScaledVector(n, 0.006);
      const along = p2.clone().sub(p1);
      if (along.lengthSq() < 1e-8) return;
      const width = 0.011 * (ha.t + hb.t) / 2; // looks the same thickness from the star
      // the side direction: on the surface, square to the stroke, scaled so it's square to the ray too
      const side = new THREE.Vector3().crossVectors(n, along).normalize().multiplyScalar(width / 2);
      const q = [p1.clone().add(side), p1.clone().sub(side), p2.clone().sub(side), p2.clone().add(side)];
      for (const k of [0, 1, 2, 0, 2, 3]) pos.push(q[k].x, q[k].y, q[k].z);
    };
    for (const s of strokes) for (let i = 0; i + 1 < s.length; i++) {
      const [a, b] = [s[i], s[i + 1]];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]), steps = Math.max(1, Math.ceil(len / 0.015));
      for (let k = 0; k < steps; k++) piece([a[0] + ((b[0] - a[0]) * k) / steps, a[1] + ((b[1] - a[1]) * k) / steps], [a[0] + ((b[0] - a[0]) * (k + 1)) / steps, a[1] + ((b[1] - a[1]) * (k + 1)) / steps]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(GOLD_HI).multiplyScalar(1.15), side: THREE.DoubleSide }));
    mesh.name = 'anamorphic-picture';
    return mesh;
  }
}
