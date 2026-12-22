// Player Two's building: the Pixel Palace arcade (ground floor), the Byte Club lab upstairs,
// the stairwell, and MAXINE's Dark Core behind the arcade. Pure geometry: client.js brings it
// to life from the room state. Coordinates: x east, y up, z south; yaw 0 looks north (-z).
//
//   arcade  x -5..5, z -4..4, floor 0, ceiling 3.2
//   lab     x -5..5, z -4..4, floor 3.4, ceiling 6.4
//   stairs  x 5.2..6.6 (ten steps up, north, from the arcade's east door to the lab's)
//   core    x -5..1, z -10..-4 (the maze, data.js CORE), door in the arcade's north wall
import * as THREE from 'three';
import { boxBetween, interactive } from '../kit.js';
import { CABINETS, CORE, CORE_ORIGIN, CORE_CELL, CLAW_COLS, CLAW_ROWS, CLAW_PRIZE, DISKS, STARFALL_YEAR, SPRITE_SIZE } from './data.js';
import { LAB_FLOOR } from './rules.js';
import {
  PAL, textures, pixelTexture, fontTexture, rowsTexture, marqueeTexture, plaqueTexture, signTexture, cabinetScreen,
  drawSideArt, drawStarfall, drawMaxine, drawMonitor, drawPoster, drawStreet,
} from './textures.js';

export const LF = LAB_FLOOR; // lab floor
export const AC = 3.2; // arcade ceiling
export const LC = 6.4; // lab ceiling
const STEPS = 10, RISE = LF / STEPS, RUN = 0.3, STAIR_FOOT = 2.0; // the stairs climb north from z 2.0

// Claw machine: inside the glass, column 0 is on the operator's left (east)
export const CLAW_BOX = { min: [-4.45, 0, 2.35], max: [-3.35, 2.15, 3.45] };
export const clawCell = (col, row) => [-3.54 - col * 0.18, 2.5625 + row * 0.225];
// Where the core door is (the maze's E cell) and where a zap sends you (just outside it)
export const CORE_DOOR_X = CORE_ORIGIN[0] + (CORE[CORE.length - 1].indexOf('E') + 0.5) * CORE_CELL;
export const ZAP_RETURN = [CORE_DOOR_X, 0, -3.3];

const mats = new Map();
export function lambert(color, opts = {}) {
  const key = `${color}|${opts.map?.uuid ?? ''}|${opts.transparent ?? ''}|${opts.opacity ?? ''}`;
  if (!mats.has(key)) mats.set(key, new THREE.MeshLambertMaterial({ color, flatShading: true, ...opts }));
  return mats.get(key);
}
export const basic = (color, opts = {}) => new THREE.MeshBasicMaterial({ color, ...opts });

export function buildWorld() {
  const root = new THREE.Group();
  const interactables = [];
  const m = {}; // named things client.js changes
  const anchors = {}; // where items sit, by place name

  const add = (o) => { root.add(o); return o; };
  const box = (min, max, material, opts) => add(boxBetween(min, max, material, opts));
  const deco = (min, max, material) => box(min, max, material, { collider: false });
  // A flat picture facing a direction ('n' faces north/-z, 's' south, 'e' east/+x, 'w' west)
  const FACE = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 };
  const plane = (w, h, material, pos, face = 's', parent = root) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    p.position.set(...pos);
    p.rotation.y = FACE[face];
    parent.add(p);
    return p;
  };
  const touch = (obj, id, extra) => { interactive(obj, id, extra); interactables.push(obj); return obj; };
  // Bits stuck on or in front of a thing you use (labels, knobs, lamps) count as that thing,
  // so aiming at them works too
  const same = (obj, of) => { const { id, collider, ...extra } = of.userData; return touch(obj, id, extra); };

  const T = {
    carpet: textures.carpet(), checker: textures.checker(), dark: textures.dark(), wood: textures.wood(), metal: textures.metal(), shutter: textures.shutter(), ceiling: textures.ceiling(),
  };
  const wallTex = (len, h) => { const t = textures.wall(); t.repeat.set(Math.max(1, Math.round(len / 1.2)), Math.max(1, Math.round(h / 1.2))); return t; };
  const wallMat = (len, h) => lambert('#ffffff', { map: wallTex(len, h) });
  const W = {
    navy: lambert('#2b2d42'), deep: lambert('#1b1e34'), cream: lambert('#efe4c8'), beige: lambert('#d9cfb2'), trim: lambert('#ffd23f'),
    coral: lambert('#ff6b6b'), teal: lambert('#5cf2d6'), violet: lambert('#7b5cff'), yellow: lambert('#ffd23f'),
    // Lit from below only by the room's glow, so the tiles light themselves a little
    ceiling: lambert('#ffffff', { map: T.ceiling, emissive: '#ffffff', emissiveMap: T.ceiling, emissiveIntensity: 0.6 }),
    carpet: lambert('#ffffff', { map: T.carpet }), checker: lambert('#ffffff', { map: T.checker }), dark: lambert('#ffffff', { map: T.dark }),
    wood: lambert('#ffffff', { map: T.wood }), metal: lambert('#ffffff', { map: T.metal }), rack: lambert('#ffffff', { map: textures.rack() }),
    coreWall: lambert('#101225'), steel: lambert('#8d99ae'), black: lambert('#0a0b14'),
  };

  // ---------- Floors and ceilings ----------
  box([-5, -0.2, -4], [5, 0, 4], W.carpet);
  // The lab floor is the arcade's ceiling
  box([-5, AC, -4], [5, LF, 4], [W.navy, W.navy, W.checker, W.ceiling, W.navy, W.navy]);
  box([-5.2, LC, -4.2], [5.2, LC + 0.2, 4.2], W.ceiling, { shadow: false });
  box([-5, -0.2, -10], [1, 0, -4], W.dark); // core floor
  box([-5.2, AC, -10.2], [1.2, LF, -4.2], W.coreWall, { shadow: false }); // core ceiling
  box([5.2, -0.2, -3.6], [6.6, 0, 3.6], W.checker); // stairwell floor
  box([5.2, LC, -3.8], [6.8, LC + 0.2, 3.8], W.ceiling, { shadow: false }); // (the lab's ceiling covers x 5..5.2)
  box([-3, -0.2, 4.2], [1, 0, 6], W.deep); // the sidewalk outside the shutter

  // ---------- Walls (periwinkle panels, yellow trim at the bottom of each floor) ----------
  const wall = (min, max) => box(min, max, wallMat(Math.max(max[0] - min[0], max[2] - min[2]), max[1] - min[1]));
  // West
  wall([-5.2, 0, -4], [-5, LC, 4]);
  // South: the front shutter's opening (x -2.6..0.4, up to 2.6) downstairs
  wall([-5.2, 0, 4], [-2.6, LF, 4.2]);
  wall([0.4, 0, 4], [5.2, LF, 4.2]);
  wall([-2.6, 2.6, 4], [0.4, LF, 4.2]);
  wall([-5.2, LF, 4], [5.2, LC, 4.2]);
  // North: the core door (x -2..-1) downstairs
  wall([-5.2, 0, -4.2], [CORE_DOOR_X - 0.5, LF, -4]);
  wall([CORE_DOOR_X + 0.5, 0, -4.2], [5.2, LF, -4]);
  wall([CORE_DOOR_X - 0.5, 2.2, -4.2], [CORE_DOOR_X + 0.5, LF, -4]);
  wall([-5.2, LF, -4.2], [5.2, LC, -4]);
  // East: the stair door downstairs (z 2.2..3.2), the lab's doorway upstairs (z -3..-2)
  wall([5, 0, -4], [5.2, LF, 2.2]);
  wall([5, 0, 3.2], [5.2, LF, 4]);
  wall([5, 2.2, 2.2], [5.2, LF, 3.2]);
  wall([5, LF, -4], [5.2, LC, -3]);
  wall([5, LF, -2], [5.2, LC, 4]);
  wall([5, LF + 2.2, -3], [5.2, LC, -2]);
  // Stairwell
  wall([6.6, 0, -3.8], [6.8, LC, 3.8]);
  wall([5.2, 0, -3.8], [6.6, LC, -3.6]);
  wall([5.2, 0, 3.6], [6.6, LC, 3.8]);
  // Dark Core
  box([-5.2, 0, -10.2], [-5, AC, -4.2], W.coreWall);
  box([-5.2, 0, -10.2], [1.2, AC, -10], W.coreWall);
  box([1, 0, -10], [1.2, AC, -4.2], W.coreWall);
  // Trim stripes
  for (const y of [0.22, LF + 0.22]) {
    deco([-4.99, y, -3.99], [-4.95, y + 0.14, 3.99], W.trim);
    if (y > 1) {
      deco([-4.99, y, 3.95], [4.99, y + 0.14, 3.99], W.trim);
      deco([-4.99, y, -3.99], [4.99, y + 0.14, -3.95], W.trim);
    } else { // leave the shutter and the core door clear
      deco([-4.99, y, 3.95], [-2.6, y + 0.14, 3.99], W.trim);
      deco([0.4, y, 3.95], [4.99, y + 0.14, 3.99], W.trim);
      deco([-4.99, y, -3.99], [CORE_DOOR_X - 0.5, y + 0.14, -3.95], W.trim);
      deco([CORE_DOOR_X + 0.5, y, -3.99], [4.99, y + 0.14, -3.95], W.trim);
    }
    deco([4.95, y, -3.99], [4.99, y + 0.14, y > 1 ? -3.05 : 2.15], W.trim);
    deco([4.95, y, y > 1 ? -1.95 : 3.25], [4.99, y + 0.14, 3.99], W.trim);
  }

  // ---------- Stairs ----------
  for (let i = 1; i <= STEPS; i++) {
    const z1 = STAIR_FOOT - RUN * (i - 1), z0 = STAIR_FOOT - RUN * i;
    box([5.2, 0, z0], [6.6, RISE * i, z1], i % 2 ? W.navy : W.deep);
    deco([5.2, RISE * i - 0.02, z1 - 0.06], [6.6, RISE * i + 0.005, z1 - 0.01], W.trim); // nosing
  }
  box([5.2, 0, -3.6], [6.6, LF, STAIR_FOOT - RUN * STEPS], W.navy); // landing at the top
  // Handrail
  {
    // Sloped with the steps, 0.9 above their noses, from the foot up to the landing
    const run = RUN * STEPS, rise = RISE * STEPS, len = Math.hypot(run, rise);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, len), W.steel);
    rail.position.set(6.53, 0.9 + rise / 2, STAIR_FOOT - run / 2);
    rail.rotation.x = Math.atan2(rise, run);
    root.add(rail);
  }
  // The stair door at the bottom (swings into the stairwell when the lockdown lifts)
  m.stairPivot = new THREE.Group();
  m.stairPivot.position.set(5.1, 0, 3.2);
  root.add(m.stairPivot);
  m.stairDoor = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.18, 0.98), [W.coral, W.coral, W.coral, W.coral, W.coral, W.coral]);
  m.stairDoor.position.set(0, 1.09, -0.5);
  m.stairDoor.castShadow = m.stairDoor.receiveShadow = true;
  m.stairDoor.userData.collider = true;
  m.stairPivot.add(m.stairDoor);
  touch(m.stairDoor, 'stair-door');
  const doorSign = plane(0.6, 0.2, basic('#ffffff', { map: signTexture(['LOCKDOWN'], { w: 64, h: 20, bg: '#1b1e34', fg: PAL.coral }) }), [-0.056, 1.6, -0.5], 'w', m.stairPivot);
  m.stairSign = same(doorSign, m.stairDoor);
  anchors['stair-door'] = [5, 1.2, 2.7];

  // ---------- The Dark Core ----------
  {
    const leds = [];
    CORE.forEach((row, r) => [...row].forEach((ch, c) => {
      const x0 = CORE_ORIGIN[0] + c * CORE_CELL, z0 = CORE_ORIGIN[1] + r * CORE_CELL;
      if (ch === '#') {
        box([x0 + 0.06, 0, z0 + 0.06], [x0 + 0.94, 2.5, z0 + 0.94], [W.rack, W.rack, W.black, W.black, W.rack, W.rack]);
        for (let k = 0; k < 5; k++) {
          const led = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.02), basic(k % 3 ? '#39ff88' : '#ff4466'));
          led.position.set(x0 + 0.2 + ((k * 0.37) % 0.6), 0.5 + k * 0.38, z0 + 0.95);
          root.add(led);
          const back = led.clone();
          back.position.z = z0 + 0.05;
          root.add(back);
          leds.push(led, back);
        }
      }
      if (ch === 'P') {
        box([x0 + 0.25, 0, z0 + 0.25], [x0 + 0.75, 0.9, z0 + 0.75], W.navy);
        deco([x0 + 0.24, 0.9, z0 + 0.24], [x0 + 0.76, 0.93, z0 + 0.76], basic('#ff6b6b'));
        anchors['core-pedestal'] = [x0 + 0.5, 0.95, z0 + 0.5];
      }
    }));
    m.coreLeds = leds;
    // The core door: slides into the wall when the lockdown lifts
    m.coreDoor = box([CORE_DOOR_X - 0.48, 0, -4.16], [CORE_DOOR_X + 0.48, 2.18, -4.04], W.steel);
    touch(m.coreDoor, 'core-door');
    plane(1.4, 0.32, basic('#ffffff', { map: signTexture(['DARK CORE', 'KEEP OUT'], { w: 96, h: 24, bg: '#1b1e34', fg: PAL.coral }) }), [CORE_DOOR_X, 2.6, -3.995], 's');
    m.coreLight = new THREE.PointLight('#ff4466', 0.6, 3);
    m.coreLight.position.set(...anchors['core-pedestal']).add(new THREE.Vector3(0, 0.6, 0));
    root.add(m.coreLight);
  }

  // ---------- Arcade ----------
  // Eight cabinets: four along the north wall, four along the east wall
  const cabinetSpots = [
    [-0.4, -3.6, 0], [0.75, -3.6, 0], [1.9, -3.6, 0], [3.05, -3.6, 0],
    [4.6, -2.9, -Math.PI / 2], [4.6, -1.75, -Math.PI / 2], [4.6, -0.6, -Math.PI / 2], [4.6, 0.55, -Math.PI / 2],
  ];
  m.marquees = CABINETS.map((cab, i) => {
    const [x, z, ry] = cabinetSpots[i];
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    root.add(g);
    const part = (geo, material, pos) => { const o = new THREE.Mesh(geo, material); o.position.set(...pos); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    const body = part(new THREE.BoxGeometry(0.8, 1.75, 0.7), W.navy, [0, 0.875, 0]);
    body.userData.collider = true;
    for (const s of [-1, 1]) part(new THREE.BoxGeometry(0.03, 1.6, 0.66), lambert(cab.color), [s * 0.415, 0.85, 0]);
    part(new THREE.BoxGeometry(0.79, 0.12, 0.22), W.deep, [0, 1.02, 0.43]); // control deck (a hair narrower: no flush sides to flicker)
    part(new THREE.CylinderGeometry(0.02, 0.02, 0.12, 6), W.black, [-0.15, 1.14, 0.43]);
    part(new THREE.SphereGeometry(0.04, 6, 4), lambert(cab.color), [-0.15, 1.21, 0.43]);
    for (const k of [0, 1]) part(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 8), k ? W.yellow : W.coral, [0.08 + k * 0.1, 1.09, 0.43]);
    plane(0.62, 0.46, basic('#ffffff', { map: cabinetScreen(cab, i) }), [0, 1.38, 0.352], 's', g);
    const marqueeTex = marqueeTexture(cab);
    const marquee = part(new THREE.BoxGeometry(0.8, 0.26, 0.3), [W.navy, W.navy, W.navy, W.navy, lambert('#ffffff', { map: marqueeTex }), W.navy], [0, 1.88, 0.15]);
    marquee.userData.lit = basic('#ffffff', { map: marqueeTex });
    marquee.userData.dark = lambert('#4a4a5a', { map: marqueeTex });
    plane(0.3, 0.11, lambert('#ffffff', { map: plaqueTexture('BOUGHT', cab.year) }), [0.18, 0.7, 0.352], 's', g);
    touch(g, 'cabinet', { cab: i });
    return marquee;
  });

  // STARFALL: the two-player cabinet by the west wall, facing east
  {
    const g = new THREE.Group();
    g.position.set(-4.5, 0, 0);
    g.rotation.y = Math.PI / 2; // local +z (its front) faces east; local +x points north
    root.add(g);
    m.starfall = g;
    const part = (geo, material, pos, rot) => { const o = new THREE.Mesh(geo, material); o.position.set(...pos); if (rot) o.rotation.set(...rot); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    const body = part(new THREE.BoxGeometry(1.5, 1.95, 0.9), W.violet, [0, 0.975, 0]);
    body.userData.collider = true;
    part(new THREE.BoxGeometry(1.48, 0.12, 0.34), W.deep, [0, 1.05, 0.6]); // control deck (narrower than the body: no flush sides)
    const deckLeg = part(new THREE.BoxGeometry(1.49, 1.0, 0.3), W.navy, [0, 0.5, 0.55]);
    deckLeg.userData.collider = true;
    m.starfallTex = pixelTexture(128, 96, (gx, w, h, p, t) => drawStarfall(gx, w, h, p, t));
    m.starfallScreen = plane(1.12, 0.84, basic('#ffffff', { map: m.starfallTex }), [0, 1.55, 0.452], 's', g);
    touch(m.starfallScreen, 'starfall');
    // Two sticks: Player One on the left (south), Player Two on the right (north)
    m.sticks = [-0.38, 0.38].map((x, k) => {
      const stick = new THREE.Group();
      stick.position.set(x, 1.11, 0.62);
      g.add(stick);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.16, 6), W.black);
      shaft.position.y = 0.08;
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), k ? W.teal : W.coral);
      ball.position.y = 0.18;
      stick.add(shaft, ball);
      for (const b of [0, 1]) { const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 8), b ? W.yellow : (k ? W.teal : W.coral)); btn.position.set(0.12 + b * 0.1, 0.0, 0.02); stick.add(btn); }
      // An invisible box round the stick and its buttons makes it easy to aim at
      const hit = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.24), basic('#000000', { visible: false }));
      hit.position.set(0.07, 0.12, 0);
      stick.add(hit);
      touch(stick, 'stick', { seat: k + 1 });
      return stick;
    });
    const labels = fontTexture(128, 16, (gx, w, h) => { gx.fillStyle = '#1b1e34'; gx.fillRect(0, 0, w, h); gx.font = '8px "Press Start 2P"'; gx.textBaseline = 'top'; gx.fillStyle = PAL.coral; gx.fillText('1P', 26, 4); gx.fillStyle = PAL.teal; gx.fillText('2P', 88, 4); });
    plane(1.4, 0.1, basic('#ffffff', { map: labels }), [0, 1.05, 0.772], 's', g);
    // Marquee
    part(new THREE.BoxGeometry(1.5, 0.3, 0.5), [W.navy, W.navy, W.navy, W.navy, basic('#ffffff', { map: signTexture(['STARFALL'], { w: 128, h: 26, bg: '#1b1e34', fg: PAL.yellow, border: PAL.coral, size: 12 }) }), W.navy], [0, 2.1, 0.2]);
    // Coin door (lower front), with the coin-door key once it's in
    m.coinDoor = plane(0.36, 0.44, lambert('#ffffff', { map: rowsTexture(['aaaaaaaa', 'abbbbbba', 'abccccba', 'abbbbbba', 'abbbbbba', 'abbybbba', 'abbbbbba', 'abbbbbba', 'abccccba', 'aaaaaaaa'], { a: '#5560c4', b: '#2b2d42', c: '#8d99ae', y: '#ffd23f' }) }), [0.25, 0.35, 0.702], 's', g);
    touch(m.coinDoor, 'coin-door');
    m.coinKey = part(new THREE.BoxGeometry(0.05, 0.12, 0.04), W.yellow, [0.27, 0.32, 0.73]);
    m.coinKey.add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.02), W.coral).translateY(-0.08));
    m.coinKey.visible = false;
    same(m.coinKey, m.coinDoor);
    anchors['coin-door'] = [-4.5 + 0.73, 0.32, -0.27];
    // Oz's letter, the plaque and the side art
    m.letter = plane(0.24, 0.3, lambert('#ffffff', { map: signTexture(['OZ:', 'READ', 'ME'], { w: 32, h: 40, bg: PAL.cream, fg: '#3b3f72', size: 8 }) }), [-0.3, 0.42, 0.703], 's', g);
    touch(m.letter, 'letter');
    plane(0.26, 0.1, lambert('#ffffff', { map: plaqueTexture('STARFALL', STARFALL_YEAR) }), [-0.3, 0.75, 0.703], 's', g);
    m.sideArtTex = fontTexture(112, 200, drawSideArt);
    m.sideArt = plane(0.88, 1.6, lambert('#ffffff', { map: m.sideArtTex }), [-0.752, 1.0, 0], 'w', g);
    touch(m.sideArt, 'side-art');
    m.starfallLight = new THREE.PointLight('#ff6bd6', 1.4, 4);
    m.starfallLight.position.set(-3.6, 2.2, 0);
    root.add(m.starfallLight);
  }

  // The claw machine (front faces north; its clear side window faces east)
  {
    const { min, max } = CLAW_BOX;
    box(min, max, basic('#000000', { visible: false })); // solid, all of it
    deco([min[0], 0, min[2]], [max[0], 0.9, max[2]], W.coral);
    deco([min[0], 1.9, min[2]], [max[0], 2.15, max[2]], W.coral);
    for (const [x, z] of [[min[0], min[2]], [max[0] - 0.05, min[2]], [min[0], max[2] - 0.05], [max[0] - 0.05, max[2] - 0.05]]) deco([x, 0.9, z], [x + 0.05, 1.9, z + 0.05], W.deep);
    deco([min[0] + 0.05, 0.9, max[2] - 0.04], [max[0] - 0.05, 1.9, max[2] - 0.02], lambert('#3b3f72')); // back panel
    deco([min[0] + 0.02, 0.9, min[2] + 0.05], [min[0] + 0.04, 1.9, max[2] - 0.05], lambert('#3b3f72')); // west panel
    // Front glass: mostly covered by a big PRIZES!!! sticker, so depth is hard to judge
    const sticker = fontTexture(64, 64, (gx, w, h) => {
      gx.clearRect(0, 0, w, h);
      gx.fillStyle = 'rgba(180,220,255,0.18)'; gx.fillRect(0, 0, w, h);
      gx.fillStyle = PAL.yellow; gx.fillRect(4, 10, w - 8, h - 18);
      gx.fillStyle = PAL.coral; gx.fillRect(8, 14, w - 16, h - 26);
      gx.font = '8px "Press Start 2P"'; gx.textAlign = 'center'; gx.textBaseline = 'top'; gx.fillStyle = PAL.cream;
      gx.fillText('PRIZES', w / 2, 22); gx.fillText('!!!', w / 2, 34);
    });
    plane(max[0] - min[0] - 0.1, 1.0, basic('#ffffff', { map: sticker, transparent: true, depthWrite: false }), [(min[0] + max[0]) / 2, 1.4, min[2] - 0.003], 'n').renderOrder = 5;
    plane(max[2] - min[2] - 0.1, 1.0, basic('#bfe6ff', { transparent: true, opacity: 0.12, depthWrite: false }), [max[0] + 0.003, 1.4, (min[2] + max[2]) / 2], 'e').renderOrder = 5;
    plane(0.9, 0.18, basic('#ffffff', { map: signTexture(['CLAW'], { w: 64, h: 14, bg: '#1b1e34', fg: PAL.teal }) }), [(min[0] + max[0]) / 2, 2.02, min[2] - 0.003], 'n');
    // Prizes: little plush blocks in every cell but the disk's
    const plush = ['#ff8ad8', '#9be26b', '#ffd23f', '#56b4e9', '#ff9f5a', '#b8a6ff'];
    for (let c = 0; c < CLAW_COLS; c++) for (let r = 0; r < CLAW_ROWS; r++) {
      const [x, z] = clawCell(c, r);
      const s = 0.1 + ((c * 3 + r * 5) % 3) * 0.015;
      deco([x - s / 2, 0.9, z - s / 2], [x + s / 2, 0.9 + s, z + s / 2], lambert(plush[(c + r * 2) % plush.length]));
    }
    // The MUSIC disk sits on top of the plush in its cell, so it shows above the rest through the side window
    const [dx, dz] = clawCell(CLAW_PRIZE.x, CLAW_PRIZE.z);
    const under = 0.1 + ((CLAW_PRIZE.x * 3 + CLAW_PRIZE.z * 5) % 3) * 0.015;
    anchors['claw-prize'] = [dx, 0.9 + under + 0.06, dz];
    // The claw itself
    m.claw = new THREE.Group();
    const cable = new THREE.Mesh(new THREE.BoxGeometry(0.015, 1, 0.015), W.steel);
    cable.scale.y = 0.12; cable.position.y = 0.06; // up to the rail; client.js keeps it so
    m.clawCable = cable;
    m.claw.add(cable);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.1), W.steel);
    m.claw.add(head);
    m.clawProngs = [0, 1, 2].map((k) => {
      const prong = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.11, 0.015), W.steel);
      const a = (k * Math.PI * 2) / 3;
      prong.position.set(Math.cos(a) * 0.05, -0.07, Math.sin(a) * 0.05);
      prong.userData.angle = a;
      m.claw.add(prong);
      return prong;
    });
    const [cx, cz] = clawCell(0, 0);
    m.claw.position.set(cx, 1.75, cz);
    root.add(m.claw);
    deco([min[0] + 0.05, 1.86, min[2] + 0.05], [max[0] - 0.05, 1.88, max[2] - 0.05], W.steel); // rail
    // Controls and the prize chute
    const panel = box([min[0] + 0.15, 0.82, min[2] - 0.22], [max[0] - 0.15, 0.96, min[2]], W.deep);
    touch(panel, 'claw');
    const stick = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), W.teal);
    stick.position.set(-3.95, 1.04, 2.24);
    root.add(stick);
    touch(stick, 'claw');
    same(deco([-3.95, 0.96, 2.23], [-3.93, 1.0, 2.25], W.black), panel);
    deco([-3.78, 0.22, 2.12], [-3.42, 0.27, 2.35], W.deep);
    anchors['claw-chute'] = [-3.6, 0.3, 2.24];
    m.clawLight = new THREE.PointLight('#5cf2d6', 1.2, 3);
    m.clawLight.position.set(-3.9, 1.75, 2.9);
    root.add(m.clawLight);
  }

  // Prize counter along the south wall; the lost-and-found box underneath
  {
    box([0.8, 0.5, 3.15], [3.6, 1.0, 3.95], W.wood);
    box([0.75, 1.0, 3.1], [3.65, 1.06, 4.0], W.deep);
    box([0.8, 0, 3.6], [3.6, 0.5, 3.95], W.navy);
    for (const x of [0.8, 3.5]) box([x, 0, 3.15], [x + 0.1, 0.5, 3.6], W.navy);
    const lf = deco([1.4, 0, 3.2], [2.0, 0.24, 3.55], lambert('#c98a48'));
    touch(lf, 'lost-found');
    same(plane(0.5, 0.1, lambert('#ffffff', { map: signTexture(['LOST+FOUND'], { w: 64, h: 12, bg: '#c98a48', fg: '#3a2a10', size: 6 }) }), [1.7, 0.14, 3.195], 'n'), lf);
    anchors['lost-found'] = [1.7, 0.27, 3.36];
    m.counterFront = plane(2.8, 0.5, lambert('#ffffff', { map: signTexture(['* PRIZES *'], { w: 128, h: 24, bg: '#7b5cff', fg: PAL.yellow }) }), [2.2, 0.75, 3.147], 'n');
    touch(m.counterFront, 'counter');
    // Oz's notebook and a HELP.EXE terminal on top
    const nb = deco([1.85, 1.06, 3.35], [2.25, 1.09, 3.65], lambert('#5cf2d6'));
    touch(nb, 'notebook');
    same(deco([1.87, 1.09, 3.37], [2.23, 1.095, 3.63], W.cream), nb);
    const term = terminal([3.15, 1.06, 3.6], 'n', 'HELP.EXE');
    touch(term, 'help');
    // Prize shelf behind
    deco([1.0, 1.5, 3.85], [3.4, 1.55, 3.98], W.wood);
    for (let i = 0; i < 8; i++) deco([1.1 + i * 0.29, 1.55, 3.88], [1.25 + i * 0.29, 1.7 + (i % 3) * 0.05, 3.96], lambert(['#ff8ad8', '#9be26b', '#ffd23f', '#56b4e9'][i % 4]));
  }

  // A little computer terminal (box with a green screen), facing a direction
  function terminal(pos, face, label, parent = root) {
    const g = new THREE.Group();
    g.position.set(...pos);
    g.rotation.y = FACE[face];
    parent.add(g);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.36), W.beige);
    body.position.y = 0.17;
    body.userData.collider = true;
    body.castShadow = body.receiveShadow = true;
    g.add(body);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.24), basic('#ffffff', { map: signTexture([label, '>_'], { w: 64, h: 48, bg: PAL.crt, fg: PAL.green }) }));
    screen.position.set(0, 0.19, 0.186);
    g.add(screen);
    const kb = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.03, 0.14), W.cream);
    kb.position.set(0, 0.015, 0.27);
    g.add(kb);
    return g;
  }

  // Ticket tube: a glass pipe from the arcade up into the lab, with a station on each floor
  for (const [end, y] of [['arcade', 0], ['lab', LF]]) {
    const st = box([4.15, y + 0.8, 3.3], [4.65, y + 1.4, 3.8], W.metal);
    touch(st, 'tube', { end });
    same(deco([4.2, y + 1.0, 3.28], [4.6, y + 1.3, 3.3], W.deep), st);
    anchors[`tube-${end}`] = [4.4, y + 1.42, 3.4];
    m[`tubeLamp-${end}`] = same(deco([4.35, y + 1.33, 3.26], [4.45, y + 1.38, 3.28], basic('#ff6b6b')), st);
  }
  {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, LC, 10, 1, true), basic('#bfe6ff', { transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }));
    pipe.position.set(4.4, LC / 2, 3.55);
    pipe.renderOrder = 5;
    pipe.userData.collider = true;
    root.add(pipe);
    m.capsule = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 8), W.yellow);
    m.capsule.position.set(4.4, 1.6, 3.55);
    m.capsule.visible = false;
    root.add(m.capsule);
  }

  // Front shutter, the street outside, the PIXEL PALACE sign and the clock
  {
    m.shutter = box([-2.6, 0, 4.03], [0.4, 2.6, 4.15], lambert('#ffffff', { map: T.shutter }));
    touch(m.shutter, 'shutter');
    plane(8, 5, basic('#ffffff', { map: pixelTexture(128, 80, drawStreet) }), [-1.1, 2.3, 6.0], 'n');
    box([-3, 0, 6.05], [1, 4, 6.2], basic('#000000', { visible: false })); // the street is just a picture
    box([-3.1, 0, 4.2], [-2.9, 4, 6.05], basic('#000000', { visible: false }));
    box([0.9, 0, 4.2], [1.1, 4, 6.05], basic('#000000', { visible: false }));
    plane(2.9, 0.42, basic('#ffffff', { map: signTexture(['PIXEL PALACE'], { w: 128, h: 18, bg: '#1b1e34', fg: '#ff8ad8', border: PAL.teal }) }), [-1.1, 2.92, 3.99], 'n');
    let shown = '11:00 PM';
    m.clockTex = fontTexture(84, 20, (gx, w, h, text) => { // wide enough for "11:00 PM" with a margin
      shown = text ?? shown;
      gx.fillStyle = '#05060c'; gx.fillRect(0, 0, w, h);
      gx.font = '8px "Press Start 2P"'; gx.textAlign = 'center'; gx.textBaseline = 'middle'; gx.fillStyle = PAL.coral; gx.fillText(shown, w / 2, h / 2 + 1);
    });
    m.clock = plane(1.05, 0.25, basic('#ffffff', { map: m.clockTex }), [-4.0, 2.5, 3.99], 'n');
    touch(m.clock, 'clock');
    // On MAXINE's face, above the switch panel (higher up, her navy trim hid it)
    m.labClock = plane(1.8, 0.43, basic('#ffffff', { map: m.clockTex }), [1.5, LF + 2.1, -3.19], 's');
    touch(m.labClock, 'clock');
  }
  // Colored light in the arcade
  for (const [color, pos] of [['#5cf2d6', [2.5, 2.6, -2.5]], ['#ff8ad8', [3.5, 2.6, 2]], ['#7b5cff', [-1.5, 2.6, 1.5]]]) {
    const l = new THREE.PointLight(color, 1.0, 6);
    l.position.set(...pos);
    root.add(l);
  }

  // ---------- The Byte Club lab ----------
  {
    // MAXINE fills the north wall
    box([-3.6, LF, -4.0], [2.6, LF + 2.6, -3.2], W.beige);
    deco([-3.62, LF + 2.6, -4.0], [2.62, LF + 2.7, -3.15], W.navy);
    m.maxineTex = pixelTexture(160, 96, (gx, w, h, p, t) => drawMaxine(gx, w, h, p, t));
    m.maxine = plane(1.6, 0.96, basic('#ffffff', { map: m.maxineTex }), [-0.6, LF + 1.85, -3.195], 's');
    touch(m.maxine, 'maxine');
    // Tape reels that spin while she thinks
    m.reels = [];
    for (const x of [-3.15, -2.45]) for (const y of [LF + 2.1, LF + 1.55]) {
      // round enough (32 sides) and with a broad hub bar, so spinning doesn't shimmer at the pixel look's low resolution
      const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 32), W.navy);
      reel.rotation.x = Math.PI / 2;
      reel.position.set(x, y, -3.17);
      const hub = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.03, 0.09), W.cream);
      hub.position.y = 0.025;
      reel.add(hub);
      root.add(reel);
      m.reels.push(reel);
    }
    // Blinkenlights
    m.blinken = [];
    for (let i = 0; i < 24; i++) {
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.02), basic('#ffffff'));
      led.position.set(-1.3 + (i % 8) * 0.14, LF + 1.05 - Math.floor(i / 8) * 0.12, -3.19);
      led.userData.color = new THREE.Color([PAL.coral, PAL.yellow, PAL.teal, '#39ff88'][i % 4]);
      root.add(led);
      m.blinken.push(led);
    }
    // The switch panel: eight toggles and a keyhole
    const sp = box([0.55, LF + 1.15, -3.2], [2.45, LF + 1.65, -3.1], W.deep);
    touch(sp, 'switch-panel');
    m.switches = Array.from({ length: 8 }, (_, i) => {
      const sw = new THREE.Group();
      sw.position.set(0.72 + i * 0.19, LF + 1.38, -3.09);
      const lever = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.05), W.cream);
      lever.position.y = 0.06;
      sw.add(lever);
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.02), W.steel);
      sw.add(base);
      root.add(sw);
      same(sw, sp);
      return sw;
    });
    same(plane(1.52, 0.1, basic('#ffffff', { map: signTexture(['1  2  3  4  5  6  7  8'], { w: 152, h: 10, bg: '#1b1e34', fg: PAL.cream, size: 6 }) }), [1.385, LF + 1.57, -3.097], 's'), sp);
    same(deco([2.3, LF + 1.32, -3.1], [2.38, LF + 1.42, -3.095], W.yellow), sp); // keyhole plate
    m.switchKey = deco([2.32, LF + 1.33, -3.09], [2.36, LF + 1.41, -3.03], lambert('#c9d2e6'));
    m.switchKey.add(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 0.06), W.violet).translateZ(0.04).translateY(-0.06));
    m.switchKey.visible = false;
    same(m.switchKey, sp);
    anchors['switch-panel'] = [2.34, LF + 1.37, -3.0];
    // The disk drive, its four lights, and the tray
    const drive = box([-3.0, LF + 1.0, -3.2], [-2.1, LF + 1.25, -3.05], W.deep);
    touch(drive, 'drive');
    same(deco([-2.85, LF + 1.1, -3.05], [-2.25, LF + 1.13, -3.045], W.black), drive);
    m.driveLights = DISKS.map((_, i) => same(deco([-2.95 + i * 0.22, LF + 1.262, -3.2], [-2.8 + i * 0.22, LF + 1.322, -3.15], basic('#333344')), drive));
    const tray = box([-3.1, LF + 0.7, -3.2], [-1.6, LF + 0.76, -2.8], W.navy);
    touch(tray, 'disk-tray');
    anchors['disk-tray'] = [-2.35, LF + 0.77, -3.0];
    same(plane(0.6, 0.1, basic('#ffffff', { map: signTexture(['DISK TRAY'], { w: 64, h: 10, bg: '#1b1e34', fg: PAL.cream, size: 6 }) }), [-2.35, LF + 0.64, -2.795], 's'), tray);

    // The printer with MAXINE's printout
    box([3.0, LF, -3.95], [4.2, LF + 0.75, -3.35], W.wood);
    deco([3.2, LF + 0.75, -3.85], [3.9, LF + 0.95, -3.45], W.beige);
    const paper = deco([3.3, LF + 0.95, -3.7], [3.8, LF + 0.96, -3.25], W.cream);
    touch(paper, 'printout');

    // The corkboard: Dot's sketch and the wiring chart
    deco([-5.0, LF + 1.1, 0.0], [-4.96, LF + 2.2, 2.2], lambert('#c98a48'));
    const sketch = fontTexture(48, 48, (gx, w, h) => {
      gx.fillStyle = PAL.cream; gx.fillRect(0, 0, w, h);
      // two little ships back to back
      const ship = ['##..', '####', '.###', '##..'];
      ship.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#') { gx.fillStyle = '#3b3f72'; gx.fillRect(4 + x * 3, 12 + y * 3, 3, 3); gx.fillRect(w - 7 - x * 3, 12 + y * 3, 3, 3); } }));
      gx.fillStyle = PAL.coral; gx.font = '6px "Press Start 2P"'; gx.textBaseline = 'top'; gx.fillText('P1', 4, 30); gx.fillText('P2', w - 16, 30);
      gx.fillStyle = '#3b3f72'; gx.fillText('-D.', 18, 40);
    });
    m.sketch = plane(0.55, 0.55, lambert('#ffffff', { map: sketch }), [-4.955, LF + 1.7, 0.55], 'e');
    touch(m.sketch, 'sketch');
    const wiring = fontTexture(48, 56, (gx, w, h) => {
      gx.fillStyle = '#e8f4ff'; gx.fillRect(0, 0, w, h);
      gx.strokeStyle = '#56b4e9'; for (let y = 6; y < h; y += 6) { gx.beginPath(); gx.moveTo(0, y + 0.5); gx.lineTo(w, y + 0.5); gx.stroke(); }
      gx.fillStyle = '#1b1e34'; gx.font = '6px "Press Start 2P"'; gx.textBaseline = 'top'; gx.fillText('WIRING', 4, 4);
      for (let i = 0; i < 8; i++) { gx.fillStyle = i % 2 ? PAL.coral : PAL.violet; gx.fillRect(6 + i * 5, 20, 3, 8); gx.fillRect(7 + i * 5, 28, 1, 14); }
    });
    m.wiring = plane(0.5, 0.58, lambert('#ffffff', { map: wiring }), [-4.955, LF + 1.65, 1.5], 'e');
    touch(m.wiring, 'wiring');

    // The dev kit terminal (west wall) and where the STARS disk comes out
    box([-4.95, LF, -2.2], [-4.15, LF + 0.75, -0.8], W.wood);
    m.devkit = terminal([-4.6, LF + 0.75, -1.6], 'e', 'DEV KIT');
    touch(m.devkit, 'devkit');
    anchors.devkit = [-4.45, LF + 0.77, -1.0];

    // Desks of old computers in the middle; one is a HELP.EXE terminal
    for (const [x0, x1] of [[-2.6, -0.6], [0.4, 2.4]]) {
      box([x0, LF + 0.7, -0.1], [x1, LF + 0.76, 0.7], W.wood);
      for (const x of [x0 + 0.05, x1 - 0.1]) box([x, LF, -0.05], [x + 0.05, LF + 0.7, 0.65], W.navy);
    }
    terminal([-2.0, LF + 0.76, 0.2], 's', 'BASIC');
    terminal([-1.2, LF + 0.76, 0.2], 's', 'LOGO');
    touch(terminal([1.4, LF + 0.76, 0.2], 's', 'HELP.EXE'), 'help');

    // The security monitor (east wall), watching the Dark Core
    box([4.15, LF, -0.6], [4.95, LF + 0.75, 0.8], W.wood);
    const mon = new THREE.Group();
    mon.position.set(4.55, LF + 0.75, 0.1);
    mon.rotation.y = FACE.w;
    root.add(mon);
    const monBody = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 0.45), W.steel);
    monBody.position.y = 0.3;
    monBody.castShadow = true;
    monBody.userData.collider = true;
    mon.add(monBody);
    m.monitorTex = pixelTexture(96, 80, (gx, w, h, dots, t) => drawMonitor(gx, w, h, dots, t));
    const monScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.46), basic('#ffffff', { map: m.monitorTex }));
    monScreen.position.set(0, 0.3, 0.232);
    mon.add(monScreen);
    touch(mon, 'monitor');
    plane(0.8, 0.12, basic('#ffffff', { map: signTexture(['SECURITY'], { w: 64, h: 10, bg: '#1b1e34', fg: PAL.teal, size: 6 }) }), [4.98, LF + 1.5, 0.1], 'w');

    // The tall shelf (coin-door key on top) and a chair to climb on
    box([1.0, LF, 3.45], [2.2, LF + 2.0, 3.95], W.wood);
    for (let k = 1; k < 4; k++) {
      deco([1.02, LF + k * 0.5 - 0.03, 3.43], [2.18, LF + k * 0.5, 3.45], lambert('#a35f35'));
      for (let b = 0; b < 6; b++) deco([1.05 + b * 0.18, LF + k * 0.5 - 0.45, 3.46], [1.17 + b * 0.18, LF + k * 0.5 - 0.15 - (b % 3) * 0.04, 3.47], lambert(['#ff6b6b', '#5cf2d6', '#ffd23f', '#7b5cff', '#56b4e9', '#9be26b'][(b + k) % 6]));
    }
    anchors['shelf-top'] = [1.6, LF + 2.02, 3.7];
    box([1.3, LF + 0.42, 2.6], [1.8, LF + 0.5, 3.1], W.coral);
    for (const [x, z] of [[1.32, 2.62], [1.73, 2.62], [1.32, 3.03], [1.73, 3.03]]) box([x, LF, z], [x + 0.05, LF + 0.42, z + 0.05], W.navy);
    box([1.3, LF + 0.5, 3.04], [1.8, LF + 1.0, 3.1], W.coral);

    // The tournament poster and the windows (south wall)
    m.poster = plane(0.9, 1.6, lambert('#ffffff', { map: fontTexture(96, 172, drawPoster) }), [-2.4, LF + 1.6, 3.985], 'n');
    touch(m.poster, 'poster');
    const street = pixelTexture(128, 80, drawStreet);
    for (const x of [-4.0, -0.5]) {
      plane(1.2, 0.9, basic('#ffffff', { map: street }), [x, LF + 1.9, 3.985], 'n');
      deco([x - 0.65, LF + 1.4, 3.93], [x + 0.65, LF + 1.45, 3.99], W.cream);
      deco([x - 0.65, LF + 2.35, 3.93], [x + 0.65, LF + 2.4, 3.99], W.cream);
    }
    // Ceiling lights
    for (const [x, z] of [[-2.5, -1.5], [1.5, -1.5], [-2.5, 2], [1.5, 2]]) deco([x - 0.5, LC - 0.04, z - 0.15], [x + 0.5, LC, z + 0.15], basic('#fff4d6'));
    for (const [x, z] of [[-2, -1.5], [2, 1.5]]) deco([x - 0.4, AC - 0.04, z - 0.1], [x + 0.4, AC, z + 0.1], basic('#c9c2ff'));
  }

  return { root, interactables, m, anchors };
}

// Every '#' in the sprite editor and its size (for panels)
export const SPRITE_CELLS = SPRITE_SIZE * SPRITE_SIZE;
