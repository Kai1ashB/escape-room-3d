// Vital Signs' places, built from boxes, a few shapes and canvases: the Orbit Wing of Juniper Hill
// General, a racetrack ward. The nurses' station in the middle (the Nightingale 7, its teletype and
// keypunch, the tube station, the intercom and phone), the loop corridor all round it, and the rooms
// on the outside: Ward 7 (four beds, three patients), the labor room, the delivery room, the X-ray
// room with its lead-walled booth, the pharmacy, the supply room, the exam room, the waiting room
// (Manny), and the lobby with Harold the Heart, a walk-in heart with four rooms and the lungs.
// Units are meters; +x east, +z south, y up.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { canvasTexture, HAIR } from '../kit.js';
import { mergeStatic } from '../../merge-static.js';
import { soft } from '../../soft-lamps.js';
import {
  CEIL, LOBBY_CEIL, CORE, DOORS, NECK, BED_X, BED_HEAD_Z, unitAt, TABLE, SLOTS, BOOTH, LIGHTBOX, TOYS, EXAM_TABLE, BOTTLES, SHELF, TRAY_AT,
  HEART, HEART_CEIL, VALVES, PODIUM, LUNGS_AT, TIN_AT, DELIVERY, PATIENTS,
} from './data.js';
import {
  drawFloor, drawWall, drawCeiling, drawSign, drawText, drawCurtain, drawEyeChart, drawFilm, drawHeartSkin, drawNightingale, drawTestPattern,
  drawLabel, drawClock, drawRadiation, drawOrder, MINT, SEA, DEEP, CREAM, WHITE, RED, BUTTER, NAVY, CORAL,
} from './textures.js';
import { ORDER } from './data.js';
import { pulled, bow, hose } from '../shapes.js';

const DOOR_H = 2.2;
const WT = 0.2; // wall thickness
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...o });
const glowMat = (color, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false });
import { big, dress, drawCasing, drawChamber, drawCupboard, drawFog, drawLead, furnish, kitCart, kitTools, wheelchair } from './decor.js';
const repeat = (tex, x = 1, y = 1) => { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(x, y); return tex; };

export function buildWorld() {
  const root = new THREE.Group();
  root.name = 'vital-signs';
  const interactables = [];
  const m = { lights: {}, doors: {}, items: {}, flaps: {}, npcs: {}, screens: {} };
  const add = (o, parent = root) => { parent.add(o); return o; };
  const tag = (o, id, extra = {}) => {
    o.traverse((c) => { Object.assign(c.userData, { id, ...extra }); });
    interactables.push(o);
    return o;
  };
  const tex = canvasTexture;

  // ----- Materials -----
  const wallTex = repeat(canvasTexture(1536, 1536, drawWall), 1, 1); wallTex.wrapT = THREE.ClampToEdgeWrapping;
  const M = {
    floor: std('#ffffff', { map: repeat(canvasTexture(1024, 1024, drawFloor), 16, 18), roughness: 0.35 }),
    wall: std('#ffffff', { map: wallTex, roughness: 0.7 }),
    plain: std(CREAM, { roughness: 0.8 }),
    // (mostly its own light: the lamps hang above it)
    ceiling: std('#8f8f8f', (() => { const map = repeat(canvasTexture(512, 512, big(drawCeiling, 128)), 30, 36); return { map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.4, roughness: 1 }; })()),
    chrome: std('#d4dade', { metalness: 0.3, roughness: 0.46 }),
    enamel: std('#e6e3d8', { roughness: 0.42 }),
    mint: std(MINT, { roughness: 0.4 }),
    sea: std(SEA, { roughness: 0.4 }),
    deep: std(DEEP, { roughness: 0.45 }),
    navy: std(NAVY, { roughness: 0.5 }),
    red: std(RED, { roughness: 0.45 }),
    butter: std(BUTTER, { roughness: 0.45 }),
    coral: std(CORAL, { roughness: 0.5 }),
    wood: std('#b07a4a', { roughness: 0.6 }),
    rubber: std('#1e1e22', { roughness: 0.7 }),
    lead: std('#7d858a', { roughness: 0.6, metalness: 0.4 }),
    mattress: std('#f4f1ea', { roughness: 0.95 }),
    vinyl: std('#2b7d72', { roughness: 0.35 }),
    glass: new THREE.MeshStandardMaterial({ color: '#cfe8ef', transparent: true, opacity: 0.25, roughness: 0.05, metalness: 0.1, depthWrite: false }),
    leadGlass: new THREE.MeshStandardMaterial({ color: '#d8c890', transparent: true, opacity: 0.35, roughness: 0.05, depthWrite: false }),
    heart: std('#ffffff', { map: repeat(canvasTexture(1536, 1536, big(drawHeartSkin, 256)), 2, 1), roughness: 0.5 }),
    heartIn: std('#e88a82', { roughness: 0.7 }),
    heartBlue: std('#ffffff', { map: repeat(canvasTexture(1024, 1024, drawChamber('#8fa8e0', 5))), roughness: 0.6 }),
    heartRed: std('#ffffff', { map: repeat(canvasTexture(1024, 1024, drawChamber('#dc6c68', 9))), roughness: 0.6 }),
    vein: std('#4a78c8', { roughness: 0.5 }),
    artery: std('#c8343a', { roughness: 0.5 }),
    lungs: std('#f2a0b4', { roughness: 0.6 }), windpipe: std('#e8c8d0'),
    tools: std('#ffffff', { vertexColors: true, roughness: 0.45, metalness: 0.15 }), // (its colors come with the shapes)
    // furniture fronts, one picture to a meter (see meterUV)
    cabinet: std('#ffffff', { map: repeat(canvasTexture(768, 768, drawCupboard(MINT))), roughness: 0.45 }),
    steelbox: std('#ffffff', { map: repeat(canvasTexture(512, 512, drawCupboard('#bcc7cb', { drawer: false, metal: true }))), roughness: 0.4, metalness: 0.15 }),
    casing: std('#ffffff', { map: repeat(canvasTexture(768, 1536, drawCasing)), roughness: 0.55 }),
    leadwall: std('#ffffff', { map: repeat(canvasTexture(512, 1024, drawLead)), roughness: 0.6, metalness: 0.2 }),
    invisible: new THREE.MeshBasicMaterial({ visible: false }),
    curtain: std('#ffffff', { map: repeat(canvasTexture(1024, 1024, big(drawCurtain, 256)), 1, 1), roughness: 1, side: THREE.DoubleSide }),
  };

  // ----- Helpers -----
  // a box whose texture is laid out in meters (one wall tile picture per 3 m of length, the
  // wall's full height per picture), so walls of any length look the same
  function meterUV(geo, size, per = 3) {
    const uv = geo.attributes.uv, nor = geo.attributes.normal;
    for (let i = 0; i < uv.count; i++) {
      const ax = Math.abs(nor.getX(i)), ay = Math.abs(nor.getY(i));
      const along = ay > 0.5 ? size[0] : ax > 0.5 ? size[2] : size[0];
      uv.setX(i, uv.getX(i) * (along / per));
    }
    uv.needsUpdate = true;
  }
  // a picture laid out by where the wall stands, so it carries on over a door and past a window
  function placeUV(geo, min, max, wide, high) {
    const { uv, normal: n, position: p } = geo.attributes, [mx, my, mz] = [0, 1, 2].map((k) => (min[k] + max[k]) / 2);
    for (let i = 0; i < uv.count; i++) {
      const x = p.getX(i) + mx, y = p.getY(i) + my, z = p.getZ(i) + mz, nx = n.getX(i), flat = Math.abs(n.getY(i)) > 0.5;
      uv.setXY(i, (flat ? x : Math.abs(nx) > 0.5 ? -nx * z : n.getZ(i) * x) / wide, (flat ? high * 0.9 + (z - mz) * 0.1 : y) / high); // (tops and the undersides over doors: plain paint, no strip of tiles)
    }
  }
  // Harold's skin runs round the outside as one picture, seven to the lap, so no vessel is cut off
  // at a corner (the insides of the same walls have a lap of their own)
  function heartUV(geo, min, max) {
    const { uv, normal: n, position: p } = geo.attributes, H = HEART, cx = (H.x0 + H.x1) / 2, cz = (H.z0 + H.z1) / 2;
    const [mx, my, mz] = [0, 1, 2].map((k) => (min[k] + max[k]) / 2);
    for (let i = 0; i < uv.count; i++) {
      const x = p.getX(i) + mx - cx, y = p.getY(i) + my, z = p.getZ(i) + mz - cz, nx = n.getX(i), nz = n.getZ(i);
      if (Math.abs(n.getY(i)) > 0.5) { uv.setXY(i, (x + cx) / 12, (z + cz) / HEART_CEIL); continue; }
      // which side of the heart this face belongs to, and whether it looks out or in
      const side = Math.abs(nx) > 0.5 ? (x > 0 ? 'e' : 'w') : (z > 0 ? 's' : 'n'), out = side === 'e' ? nx > 0 : side === 'w' ? nx < 0 : side === 's' ? nz > 0 : nz < 0;
      const hx = (H.x1 - H.x0) / 2 + (out ? WT / 2 : -WT / 2), hz = (H.z1 - H.z0) / 2 + (out ? WT / 2 : -WT / 2), lap = 4 * (hx + hz);
      const at = side === 's' ? x + hx : side === 'e' ? 2 * hx + hz - z : side === 'n' ? 2 * hx + 2 * hz + hx - x : 4 * hx + 2 * hz + z + hz;
      uv.setXY(i, (at / lap) * 3.5, y / HEART_CEIL); /* (two pictures to one step of u) */
    }
    uv.needsUpdate = true;
  }
  const box = (min, max, mat, { collider = true, shadow = false } = {}) => {
    const size = [max[0] - min[0] + HAIR, max[1] - min[1] + HAIR, max[2] - min[2] + HAIR]; // (a hair more: no light between boxes that touch)
    const geo = new THREE.BoxGeometry(...size);
    if (mat === M.wall) placeUV(geo, min, max, 3, CEIL); // (the rail's at one height everywhere)
    else if (mat === M.heartBlue || mat === M.heartRed) placeUV(geo, min, max, 3, HEART_CEIL);
    else if (mat === M.heart) heartUV(geo, min, max);
    else if ([M.cabinet, M.steelbox, M.casing, M.leadwall].includes(mat)) meterUV(geo, size.map((v) => Math.max(1, Math.round(v))), 1);
    const o = new THREE.Mesh(geo, mat);
    o.position.set((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
    o.castShadow = o.receiveShadow = shadow;
    if (collider) o.userData.collider = true;
    return add(o);
  };
  const deco = (min, max, mat) => box(min, max, mat, { collider: false });
  // solid but unseen, and never in the way of the crosshair
  const stop = (min, max) => { const o = box(min, max, M.invisible); o.raycast = () => {}; return o; };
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
    const mat = lit ? new THREE.MeshBasicMaterial({ map: t, toneMapped: false, alphaTest: 0.5 }) : new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, alphaTest: 0.5 }); // (round clocks and rounded signs: no black corners)
    mat.userData.paper = true; // from behind: a blank back, not mirrored writing
    const mesh = plane(w, h, mat, pos, rotY);
    mesh.userData.tex = t;
    return mesh;
  };
  const sign = (w, h, opts, pos, rotY = 0) => pic(w, h, (c, cw, ch) => drawSign(c, cw, ch, opts), pos, rotY, 512);
  // A wall along x (at z) from x0 to x1, or along z (at x) from z0 to z1, with door gaps [a, b, top]
  function wall(axis, fixed, a, b, height = CEIL, gaps = [], mat = M.wall) {
    const piece = (p, q, y0, y1) => {
      if (q - p < 0.01 || y1 - y0 < 0.01) return;
      if (axis === 'x') box([p, y0, fixed - WT / 2], [q, y1, fixed + WT / 2], mat);
      else box([fixed - WT / 2, y0, p], [fixed + WT / 2, y1, q], mat);
    };
    let cur = a;
    for (const [g0, g1, top = DOOR_H] of [...gaps].sort((x, y) => x[0] - y[0])) {
      piece(cur, g0, 0, height);
      piece(g0, g1, top, height);
      cur = g1;
    }
    piece(cur, b, 0, height);
  }
  const doorGap = (k) => [DOORS[k].a, DOORS[k].b];
  // A sliding door in a door gap: slides along the wall when open (m.doors[k].userData.slide)
  function slidingDoor(k, mat = M.mint, { window: win = true, double = false } = {}) {
    const d = DOORS[k];
    const g = add(new THREE.Group());
    const len = d.b - d.a;
    const leaf = (w, off) => {
      const leafGroup = new THREE.Group();
      const geo = new THREE.BoxGeometry(d.axis === 'x' ? w : 0.06, DOOR_H - 0.02, d.axis === 'x' ? 0.06 : w);
      const panel = new THREE.Mesh(geo, mat);
      panel.position.y = DOOR_H / 2;
      panel.userData.collider = true;
      leafGroup.add(panel);
      // a kick plate and a round window
      const kick = new THREE.Mesh(new THREE.BoxGeometry(d.axis === 'x' ? w - 0.06 : 0.07, 0.25, d.axis === 'x' ? 0.07 : w - 0.06), M.chrome);
      kick.position.y = 0.15; leafGroup.add(kick);
      if (win) {
        const port = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.075, 20), M.glass);
        port.rotation[d.axis === 'x' ? 'x' : 'z'] = Math.PI / 2; port.position.y = 1.55; leafGroup.add(port);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.02, 6, 24), M.chrome);
        if (d.axis === 'z') rim.rotation.y = Math.PI / 2; rim.position.y = 1.55; leafGroup.add(rim);
      }
      const c = d.a + off;
      if (d.axis === 'x') leafGroup.position.set(c, 0, d.at); else leafGroup.position.set(d.at, 0, c);
      g.add(leafGroup);
      return leafGroup;
    };
    const leaves = double ? [leaf(len / 2, len / 4), leaf(len / 2, (3 * len) / 4)] : [leaf(len, len / 2)];
    g.userData.leaves = leaves.map((l, i) => ({ l, home: (d.axis === 'x' ? l.position.x : l.position.z), dir: double ? (i ? 1 : -1) : 1, travel: (double ? len / 2 : len) - 0.01 }));
    g.userData.axis = d.axis;
    m.doors[k] = g;
    tag(g, 'door', { door: k });
    return g;
  }

  // ----- Floor, ceilings, light -----
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(32, 37), M.floor);
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 6.5);
  add(floor);
  box([-16, -0.5, -12], [16, 0, 25], M.invisible); // the solid floor underfoot
  const ceil = (x0, x1, z0, z1, y) => { const c = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), M.ceiling); c.rotation.x = Math.PI / 2; c.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); add(c); };
  ceil(-15, 15, -11, 11, CEIL);
  ceil(-8, 8, 11, 24, LOBBY_CEIL);
  deco([-4, CEIL - 0.015, 10.9], [4, LOBBY_CEIL, 11.1], M.plain); // the step up into the lobby's tall ceiling
  add(new THREE.HemisphereLight('#fffdf4', '#bfd8cc', 1.6));
  add(new THREE.AmbientLight('#ffffff', 0.35));
  m.lights.rooms = [];
  const lamp = (x, z, y = CEIL - 0.02, power = 1, color = '#fff8ea') => {
    // a fluorescent panel in the ceiling, and its light from a bit above: under the panel it would burn a white
    // patch into the ceiling, and into the hair of whoever walks past
    at(new THREE.BoxGeometry(1.2, 0.06, 0.5), glowMat('#fffbef', 1.15), [x, y - 0.01, z]);
    const l = add(soft(new THREE.PointLight(color, 5.8 * power, 11, 1.6), 2)); l.position.set(x, y + 0.7, z);
    m.lights.rooms.push(l);
    return l;
  };
  for (const [x, z] of [[0, -4], [0, 4], [-5, 0], [5, 0], [0, 0]]) lamp(x, z, CEIL, 0.9);
  for (const [x, z] of [[-11, -8.3], [-6, -8.3], [9, -8.3], [-11, -2.5], [-11, 2.5], [11, -2.8], [11, 2.8], [-10, 8.3], [10, 8.3], [0, 8.3]]) lamp(x, z);

  // ----- The wing's walls -----
  wall('x', -11, -15, 15); // north
  wall('z', -15, -11, 11); // west
  wall('z', 15, -11, 11); // east
  wall('x', 11, -15, -8); wall('x', 11, -8, -4, LOBBY_CEIL); // south (the exam room)
  wall('x', 11, 8, 15); wall('x', 11, 4, 8, LOBBY_CEIL); // south (the waiting room)
  wall('x', -5.5, -15, 15, CEIL, [doorGap('ward'), doorGap('labor'), doorGap('delivery')]);
  wall('z', -3, -11, -5.5); wall('z', 3, -11, -5.5);
  wall('z', -7, -5.5, 5.5, CEIL, [doorGap('xray')]);
  wall('z', 7, -5.5, 5.5, CEIL, [doorGap('pharmacy'), doorGap('supply')]);
  wall('x', 0, 7, 15);
  wall('x', 5.5, -15, -7); // between the X-ray room and the exam room
  wall('x', 5.5, -7, 15, CEIL, [doorGap('exam'), [NECK.a, NECK.b, CEIL - 0.3], doorGap('waiting')]);
  wall('z', -4, 5.5, 11); wall('z', 4, 5.5, 11);
  // the lobby annex
  wall('z', -8, 11, 24, LOBBY_CEIL); wall('z', 8, 11, 24, LOBBY_CEIL); wall('x', 24, -8, 8, LOBBY_CEIL);
  // windows on the outside walls, with the foggy night behind them, in chrome frames
  const fogWindow = (axis, fixed, c, side) => {
    const w = 1.6, h = 1.1, y = 1.75, face = fixed + side * (WT / 2);
    const P = (off, dy = 0) => (axis === 'x' ? [c, y + dy, face + side * off] : [face + side * off, y + dy, c]);
    const rot = axis === 'x' ? (side > 0 ? 0 : Math.PI) : (side > 0 ? Math.PI / 2 : -Math.PI / 2);
    at(new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.03), M.chrome, P(0.015), [0, rot, 0]);
    const view = canvasTexture(768, 528, drawFog(Math.round(Math.abs(c) * 7 + Math.abs(fixed) + side + 3))); plane(w, h, new THREE.MeshStandardMaterial({ map: view, emissive: '#ffffff', emissiveMap: view, emissiveIntensity: 0.4, roughness: 0.5 }), P(0.032), rot);
    for (const [dx, dy, a, b] of [[0, 0, 0.03, h], [0, 0.12, w, 0.03]]) { const q = P(0.04, dy); void dx; at(new THREE.BoxGeometry(a, b, 0.02), M.chrome, q, [0, rot, 0]); }
    at(new THREE.BoxGeometry(w + 0.2, 0.05, 0.14), M.chrome, P(0.07, -h / 2 - 0.08), [0, rot, 0]);
  };
  for (const x of [-10.4, -5.24, 9, 13]) fogWindow('x', -11, x, 1); // (in the ward: clear of the wall units and the curtains)
  for (const z of [-3.5, -0.5]) fogWindow('z', -15, z, 1);
  for (const z of [-8.3, 8.3]) fogWindow('z', 15, z, -1);
  for (const x of [-13.5, 10]) fogWindow('x', 11, x, -1);

  // ----- Room signs over the doors -----
  sign(1.3, 0.32, { text: 'WARD 7', sub: 'children & adults' }, [-5, 2.55, -5.5 + WT / 2 + 0.01], 0);
  sign(1.3, 0.32, { text: 'LABOR' }, [0, 2.55, -5.5 + WT / 2 + 0.01], 0);
  sign(1.6, 0.32, { text: 'DELIVERY', sub: 'sterile · admission card' }, [5, 2.55, -5.5 + WT / 2 + 0.01], 0);
  sign(1.3, 0.32, { text: 'X-RAY' }, [-7 + WT / 2 + 0.01, 2.55, 0], Math.PI / 2);
  sign(1.4, 0.32, { text: 'PHARMACY' }, [7 - WT / 2 - 0.01, 2.55, -2.9], -Math.PI / 2);
  sign(1.3, 0.32, { text: 'SUPPLY' }, [7 - WT / 2 - 0.01, 2.55, 2.9], -Math.PI / 2);
  sign(1.3, 0.32, { text: 'EXAM' }, [-5.7, 2.55, 5.5 - WT / 2 - 0.01], Math.PI);
  sign(1.4, 0.32, { text: 'WAITING' }, [5.7, 2.55, 5.5 - WT / 2 - 0.01], Math.PI);
  sign(1.86, 0.28, { text: 'LOBBY · HAROLD THE HEART', cross: false, bg: BUTTER }, [0, 2.845, 5.5 - WT / 2 - 0.01], Math.PI);
  // the corridor's rail: chrome bumper rails along the walls, and a big starburst clock
  const rail = (axis, fixed, a, b, side) => {
    const y = 0.9, off = side * (WT / 2 + 0.05), n = Math.max(2, Math.round((b - a) / 1.1));
    for (let i = 0; i < n; i++) { // the brackets that hold it to the wall
      const q = a + 0.15 + ((b - a - 0.3) * i) / (n - 1), [w0, w1] = [side * (WT / 2), off].sort((u, v) => u - v);
      if (axis === 'x') deco([q - 0.02, y + 0.012, fixed + w0], [q + 0.02, y + 0.048, fixed + w1], M.lead);
      else deco([fixed + w0, y + 0.012, q - 0.02], [fixed + w1, y + 0.048, q + 0.02], M.lead);
    }
    if (axis === 'x') deco([a, y, fixed + off - 0.025], [b, y + 0.06, fixed + off + 0.025], M.chrome);
    else deco([fixed + off - 0.025, y, a], [fixed + off + 0.025, y + 0.06, b], M.chrome);
  };
  rail('x', -5.5, -3, -0.9, 1); rail('x', -5.5, 0.9, 3.8, 1); rail('z', -7, -5, -1, 1); rail('z', -7, 1, 5, 1); rail('z', 7, -1.8, 1.8, -1);
  const CLK = [-2.2, 2.45, -5.5 + WT / 2];
  m.clockFace = pic(0.7, 0.7, drawClock, [CLK[0], CLK[1], CLK[2] + 0.012], 0, 256);
  m.clockHands = [0.17, 0.26].map((len, i) => {
    const hand = add(new THREE.Group()); hand.position.set(CLK[0], CLK[1], CLK[2] + 0.03);
    at(new THREE.BoxGeometry(0.03 - i * 0.01, len, 0.01), M.navy, [0, len / 2, 0], null, hand);
    return hand;
  });

  // ----- The nurses' station -----
  // the Nightingale 7: a wall of cream cabinets along the north side, with tape reels and lamps
  box([CORE.x0, 0, CORE.z0], [CORE.x1, 2.1, CORE.z0 + 0.6], M.casing);
  deco([CORE.x0 - 0.02, 2.1, CORE.z0 - 0.02], [CORE.x1 + 0.02, 2.2, CORE.z0 + 0.62], M.sea);
  const nightTex = tex(1024, 1024, (c, w, h, o) => big(drawNightingale, 512)(c, w, h, o ?? { mode: 'lockout' }));
  const night = plane(2.2, 2.0, new THREE.MeshBasicMaterial({ map: nightTex, toneMapped: false }), [-1.2, 1.05, CORE.z0 + 0.61]);
  night.userData.tex = nightTex;
  m.screens.nightingale = night;
  tag(night, 'nightingale');
  for (const x of [-3.4, 1.4, 3.1]) {
    // more cabinets with two reels each
    for (const y of [1.55, 0.9]) {
      at(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 24), M.rubber, [x, y, CORE.z0 + 0.63], [Math.PI / 2, 0, 0]);
      at(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 12), M.chrome, [x, y, CORE.z0 + 0.65], [Math.PI / 2, 0, 0]);
    }
  }
  // the card reader slot on the Nightingale and the teletype on its stand
  deco([0.2, 1.1, CORE.z0 + 0.6], [0.8, 1.22, CORE.z0 + 0.72], M.navy);
  const tt = add(new THREE.Group()); tt.position.set(1.7, 0, -1.15);
  at(new THREE.BoxGeometry(0.7, 0.72, 0.55), M.sea, [0, 0.36, 0], null, tt);
  at(new THREE.BoxGeometry(0.62, 0.22, 0.5), M.enamel, [0, 0.83, 0], null, tt);
  at(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 12), M.rubber, [0, 0.98, -0.12], [0, 0, Math.PI / 2], tt);
  const paper = at(new THREE.PlaneGeometry(0.5, 0.5), std('#fbf7ea', { side: THREE.DoubleSide }), [0, 1.2, -0.15], [-0.25, 0, 0], tt);
  void paper;
  box([1.35, 0, -1.45], [2.05, 0.95, -0.85], M.invisible);
  tag(tt, 'teletype');
  // the counters round the station (gaps on the east and west sides)
  const counter = (min, max) => { box(min, [max[0], 1.0, max[2]], M.cabinet); deco([min[0] - 0.04, 1.0, min[2] - 0.04], [max[0] + 0.04, 1.06, max[2] + 0.04], M.enamel); };
  counter([CORE.x0, 0, CORE.z1 - 0.5], [CORE.x1, 0, CORE.z1]);
  counter([CORE.x0, 0, CORE.z0 + 0.6], [CORE.x0 + 0.5, 0, -0.9]);
  counter([CORE.x0, 0, 0.9], [CORE.x0 + 0.5, 0, CORE.z1 - 0.5]);
  counter([CORE.x1 - 0.5, 0, CORE.z0 + 0.6], [CORE.x1, 0, -0.9]);
  counter([CORE.x1 - 0.5, 0, 0.9], [CORE.x1, 0, CORE.z1 - 0.5]);
  pic(1.4, 0.3, (c, w, h) => drawSign(c, w, h, { text: 'NURSES\' STATION', cross: true }), [0, 0.75, CORE.z1 + 0.012], 0, 512);
  // the intercom, the phone, the guides
  const ic = add(new THREE.Group()); ic.position.set(0.7, 1.06, 2.15);
  at(new THREE.BoxGeometry(0.34, 0.12, 0.24), M.enamel, [0, 0.06, 0], [-0.3, 0, 0], ic);
  at(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 16), M.navy, [-0.07, 0.13, -0.02], [-0.3, 0, 0], ic);
  at(new THREE.BoxGeometry(0.05, 0.03, 0.04), M.red, [0.1, 0.13, -0.02], [-0.3, 0, 0], ic);
  tag(ic, 'intercom');
  const ph = add(new THREE.Group()); ph.position.set(-0.9, 1.06, 2.2);
  at(new THREE.BoxGeometry(0.26, 0.1, 0.22), M.red, [0, 0.05, 0], null, ph);
  at(new THREE.CapsuleGeometry(0.03, 0.2, 4, 8), M.red, [0, 0.13, 0], [0, 0, Math.PI / 2], ph);
  at(new THREE.CylinderGeometry(0.06, 0.06, 0.01, 16), M.enamel, [0, 0.104, 0.05], null, ph);
  tag(ph, 'phone');
  const gd = add(new THREE.Group()); gd.position.set(-2.1, 1.06, 2.2);
  for (let i = 0; i < 4; i++) at(new THREE.BoxGeometry(0.15, 0.012, 0.22), [M.red, M.sea, M.butter, M.coral][i], [i * 0.008, i * 0.013 + 0.006, i * 0.006], [0, 0.1 * i, 0], gd);
  tag(gd, 'guides');
  // the tube station: a chrome tube from the ceiling into a basket on a pillar
  box([3.0, 0, 1.0], [3.5, 0.9, 1.5], M.sea);
  stop([3.14, 0.9, 1.14], [3.36, CEIL, 1.36]);
  at(new THREE.CylinderGeometry(0.09, 0.09, CEIL - 1.25, 16), M.chrome, [3.25, 1.25 + (CEIL - 1.25) / 2, 1.25]);
  const basket = at(new THREE.CylinderGeometry(0.2, 0.15, 0.16, 16, 1, true), M.chrome, [3.25, 0.98, 1.25]);
  basket.material = std('#d4dade', { metalness: 0.3, roughness: 0.46, side: THREE.DoubleSide });
  tag(basket, 'tube');
  sign(0.42, 0.13, { text: 'TUBE · STATION 4', cross: false }, [3.0 - 0.012, 0.65, 1.25], -Math.PI / 2); // the side you walk past
  // the keypunch: a desk with a keyboard and a card hopper
  box([-3.45, 0, 1.0], [-2.75, 0.74, 1.8], M.sea);
  const kp = add(new THREE.Group()); kp.position.set(-3.1, 0.74, 1.4);
  at(new THREE.BoxGeometry(0.66, 0.2, 0.74), M.enamel, [0, 0.1, 0], null, kp);
  at(new THREE.BoxGeometry(0.5, 0.05, 0.25), M.navy, [0, 0.23, 0.18], [-0.2, 0, 0], kp);
  at(new THREE.BoxGeometry(0.22, 0.18, 0.12), M.butter, [0.1, 0.3, -0.22], null, kp);
  tag(kp, 'keypunch');

  // ----- Ward 7 -----
  const bedParts = (g, blanket) => { // two meters long, the pillow at -z
    at(new THREE.BoxGeometry(0.95, 0.18, 2.0), M.chrome, [0, 0.5, 0], null, g);
    at(new THREE.BoxGeometry(0.9, 0.16, 1.86), M.mattress, [0, 0.67, 0], null, g);
    at(new THREE.BoxGeometry(0.92, 0.06, 1.3), std(blanket, { roughness: 1 }), [0, 0.76, 0.3], null, g);
    at(new THREE.BoxGeometry(0.6, 0.1, 0.36), M.enamel, [0, 0.79, -0.72], null, g);
    for (const sz of [-0.95, 0.95]) {
      at(new THREE.BoxGeometry(0.97, 0.5, 0.04), M.chrome, [0, 0.95 - (sz > 0 ? 0.2 : 0), sz], null, g);
      for (const sx of [-0.44, 0.44]) at(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 8), M.chrome, [sx, 0.25, sz], null, g);
    }
  };
  const bedModel = (bed, blanket) => {
    const x = BED_X[bed], z0 = BED_HEAD_Z + 0.05;
    const g = add(new THREE.Group()); g.position.set(x, 0, z0 + 1.0);
    bedParts(g, blanket);
    box([x - 0.5, 0, z0], [x + 0.5, 0.75, z0 + 2.0], M.invisible);
    // the chart on the foot rail
    const ch = pic(0.26, 0.34, (c, w, h) => drawText(c, w, h, { title: `BED ${bed}`, lines: PATIENTS[bed] ? [PATIENTS[bed].name, `Age ${PATIENTS[bed].age}`, PATIENTS[bed].note] : ['(empty)', 'Ready for Monday!'], size: 0.075 }), [x, 0.79, z0 + 1.982], 0, 256);
    tag(ch, 'chart', { bed });
    return g;
  };
  [1, 2, 3, 4].forEach((bed, i) => bedModel(bed, [SEA, CORAL, BUTTER, MINT][i]));
  // curtains on ceiling rails between the beds
  for (const x of [-11.8, -9.0, -6.2]) {
    deco([x - 0.02, CEIL - 0.08, -11], [x + 0.02, CEIL - 0.04, -8.6], M.chrome);
    // hanging in folds
    const cur = new THREE.PlaneGeometry(1.6, 2.2, 72, 1), P = cur.attributes.position; for (let i = 0; i < P.count; i++) { const u = P.getX(i) / 1.6 + 0.5; P.setZ(i, 0.034 * Math.sin(u * Math.PI * 2 * 9) * (P.getY(i) > 0 ? 0.55 : 1)); } cur.computeVertexNormals();
    at(cur, M.curtain, [x, 1.75, -10.15], [0, Math.PI / 2, 0]);
    stop([x - 0.04, 0.3, -11], [x + 0.04, 2.85, -9.35]);
  }
  // the wall units (one per bed): a chrome case with the column, a coiled tube, a bulb and a valve
  m.units = {};
  for (const bed of [1, 3, 4]) {
    const [ux, uy, uz] = unitAt(bed);
    const g = add(new THREE.Group()); g.position.set(ux, uy, uz + 0.06);
    at(new THREE.BoxGeometry(0.2, 0.5, 0.08), M.chrome, [0, 0, 0], null, g);
    at(new THREE.BoxGeometry(0.03, 0.42, 0.01), std('#ffffff', { roughness: 0.2 }), [0, 0, 0.045], null, g);
    const col = at(new THREE.BoxGeometry(0.014, 0.4, 0.012), std('#b8c0c4', { metalness: 0.3, roughness: 0.2 }), [0, -0.2, 0.05], null, g);
    col.geometry.translate(0, 0.2, 0); col.scale.y = 0.02;
    at(new THREE.TorusGeometry(0.06, 0.008, 6, 16), M.rubber, [-0.05, -0.305, 0.025], [0, 0.4, 0], g);
    at(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 8), M.rubber, [0.06, -0.29, 0.05], [-0.45, 0, 0], g); // (the hose from the case down to the valve)
    const bulb = at(new THREE.SphereGeometry(0.055, 12, 10), M.rubber, [0.06, -0.42, 0.08], null, g);
    bulb.scale.set(1, 1.4, 1);
    const valve = at(new THREE.CylinderGeometry(0.025, 0.025, 0.04, 10), M.red, [0.06, -0.33, 0.08], [Math.PI / 2, 0, 0], g);
    const hitBulb = at(new THREE.BoxGeometry(0.2, 0.22, 0.2), M.invisible, [0.04, -0.4, 0.08], null, g);
    tag(bulb, 'bulb', { bed }); tag(hitBulb, 'bulb', { bed });
    const hitValve = at(new THREE.BoxGeometry(0.12, 0.08, 0.14), M.invisible, [0.06, -0.31, 0.1], null, g);
    tag(valve, 'valve', { bed }); tag(hitValve, 'valve', { bed });
    const hitCase = at(new THREE.BoxGeometry(0.24, 0.5, 0.12), M.invisible, [0, 0.02, 0.03], null, g);
    tag(hitCase, 'unit', { bed });
    m.units[bed] = { col, valve };
  }
  // the patients
  m.npcs.pike = npc({ color: '#d8bfa4', at: [BED_X[1], 0.78, BED_HEAD_Z + 1.85], lying: true, extra: 'pike' });
  m.npcs.lucy = npc({ color: '#e8a06a', at: [BED_X[3], 0.75, BED_HEAD_Z + 0.55], sitting: true, extra: 'lucy' });
  m.npcs.bertie = npc({ color: '#f0c8a0', at: [BED_X[4], 0.75, BED_HEAD_Z + 0.55], sitting: true, extra: 'bertie' });
  tag(m.npcs.pike, 'patient', { bed: 1 }); tag(m.npcs.lucy, 'patient', { bed: 3 }); tag(m.npcs.bertie, 'patient', { bed: 4 });
  stop([BED_X[1] - 0.3, 0.7, -10.6], [BED_X[1] + 0.3, 1.2, -8.9]);
  for (const bed of [3, 4]) stop([BED_X[bed] - 0.3, 0.7, BED_HEAD_Z + 0.25], [BED_X[bed] + 0.3, 1.65, BED_HEAD_Z + 0.85]);
  // Lucy's toy shelf (her patients start here) and Bertie's ice cream
  box([BED_X[3] + 0.6, 0, -9.6], [BED_X[3] + 1.25, 0.62, -8.9], M.wood);
  deco([BED_X[3] + 0.58, 0.62, -9.62], [BED_X[3] + 1.27, 0.66, -8.88], M.enamel);
  at(new THREE.CylinderGeometry(0.06, 0.045, 0.08, 14), M.enamel, [BED_X[4] + 0.3, 0.828, BED_HEAD_Z + 1.0]);
  at(new THREE.SphereGeometry(0.055, 12, 8), std('#ffd9e6', { roughness: 0.7 }), [BED_X[4] + 0.3, 0.888, BED_HEAD_Z + 1.0]);
  sign(1.8, 0.42, { text: 'WARD 7', sub: 'lights out at nine (ha!)', cross: true }, [-7.6, 2.4, -11 + WT / 2 + 0.01], 0);

  // ----- The labor room (shut until the very end) -----
  slidingDoor('labor', M.coral);
  pic(0.5, 0.2, (c, w, h) => drawSign(c, w, h, { text: 'QUIET PLEASE', cross: false, bg: BUTTER }), [0, 2.32, -5.5 + 0.12], 0, 256);
  const lic = add(new THREE.Group()); lic.position.set(1.15, 1.4, -5.5 + WT / 2 + 0.03);
  at(new THREE.BoxGeometry(0.22, 0.3, 0.05), M.enamel, [0, 0, 0], null, lic);
  at(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 16), M.navy, [0, 0.05, 0.03], [Math.PI / 2, 0, 0], lic);
  at(new THREE.BoxGeometry(0.06, 0.04, 0.02), M.red, [0, -0.08, 0.03], null, lic);
  tag(lic, 'intercom');
  // inside: a bed, Rosa and Opal (seen at the end)
  box([-2.4, 0, -10.6], [-0.4, 0.75, -9.6], M.invisible);
  const laborBed = add(new THREE.Group()); laborBed.position.set(-1.4, 0, -10.1); laborBed.rotation.y = Math.PI / 2;
  bedParts(laborBed, '#f2c1d0');
  m.gurney = add(new THREE.Group()); m.gurney.position.set(0, 0, -8.6);
  at(new THREE.BoxGeometry(0.75, 0.12, 1.9), M.chrome, [0, 0.62, 0], null, m.gurney);
  at(new THREE.BoxGeometry(0.72, 0.12, 1.86), M.mattress, [0, 0.74, 0], null, m.gurney);
  at(new THREE.BoxGeometry(0.74, 0.08, 1.2), std('#f2c1d0', { roughness: 1 }), [0, 0.82, 0.3], null, m.gurney);
  for (const sx of [-0.33, 0.33]) for (const sz of [-0.85, 0.85]) { at(new THREE.CylinderGeometry(0.02, 0.02, 0.52, 8), M.chrome, [sx, 0.32, sz], null, m.gurney); at(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 14), M.rubber, [sx, 0.045, sz], [0, 0, Math.PI / 2], m.gurney); }
  const rosa = npc({ color: '#c98a6a', at: [0, 0.85, 0.75], lying: true, extra: 'rosa', parent: m.gurney });
  void rosa;
  m.npcs.opal = npc({ color: '#c98f68', at: [0, 0, -7.3], extra: 'opal' });
  m.npcs.opal.rotation.y = Math.PI;

  // ----- The delivery room -----
  slidingDoor('delivery', M.sea, { double: true });
  const rd = add(new THREE.Group()); rd.position.set(DOORS.delivery.b + 0.45, 1.25, DOORS.delivery.at + WT / 2 + 0.04);
  at(new THREE.BoxGeometry(0.28, 0.4, 0.08), M.enamel, [0, 0, 0], null, rd);
  at(new THREE.BoxGeometry(0.2, 0.025, 0.02), M.navy, [0, 0.1, 0.045], null, rd);
  m.readerLamp = at(new THREE.SphereGeometry(0.025, 10, 8), glowMat('#ff4a3a', 1.6), [0, -0.1, 0.045], null, rd);
  tag(rd, 'reader');
  // the delivery table, the big round lamp, the incubator, the instrument stand, a sink
  {
    const [bx, , bz] = DELIVERY.bed, part = (x0, y0, z0, x1, y1, z1, mat) => deco([bx + x0, y0, bz + z0], [bx + x1, y1, bz + z1], mat);
    box([bx - 0.5, 0, bz - 1.0], [bx + 0.5, 0.85, bz + 1.0], M.invisible);
    part(-0.36, 0, -0.84, 0.36, 0.09, 0.84, M.rubber);
    part(-0.42, 0.09, -0.9, 0.42, 0.7, 0.9, M.vinyl);
    for (const s of [-1, 1]) for (const z of [-0.6, 0, 0.6]) { // three drawers on each side
      deco([bx + s * 0.43 - 0.012, 0.15, bz + z - 0.27], [bx + s * 0.43 + 0.012, 0.64, bz + z + 0.27], M.sea);
      deco([bx + s * 0.455 - 0.013, 0.5, bz + z - 0.09], [bx + s * 0.455 + 0.013, 0.525, bz + z + 0.09], M.chrome);
    }
    part(-0.5, 0.7, -1.0, 0.5, 0.78, 1.0, M.chrome);
    part(-0.46, 0.78, -0.96, 0.46, 0.92, 0.96, M.mattress);
    part(-0.3, 0.92, -0.92, 0.3, 1.0, -0.56, M.enamel); // a pillow, and a sheet folded back
    part(-0.475, 0.8, 0.02, 0.475, 0.94, 0.975, std('#bfe3d8', { roughness: 1 }));
    part(-0.478, 0.86, -0.08, 0.478, 0.955, 0.06, M.enamel);
  }
  at(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8), M.chrome, [DELIVERY.lamp[0], CEIL - 0.25, DELIVERY.lamp[2]]);
  const lampHead = add(new THREE.Group()); lampHead.position.set(...DELIVERY.lamp);
  at(new THREE.SphereGeometry(0.55, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), std('#dfe4e7', { metalness: 0.3, roughness: 0.3, side: THREE.DoubleSide }), [0, -0.25, 0], null, lampHead).scale.y = 0.5;
  m.lampGlass = at(new THREE.CircleGeometry(0.5, 28), new THREE.MeshBasicMaterial({ color: '#5a5a5a', toneMapped: false }), [0, -0.255, 0], [Math.PI / 2, 0, 0], lampHead);
  m.lights.delivery = add(new THREE.SpotLight('#fffbe8', 0, 8, 0.7, 0.5, 1)); m.lights.delivery.position.set(DELIVERY.lamp[0], DELIVERY.lamp[1] - 0.35, DELIVERY.lamp[2]);
  m.lights.delivery.target.position.set(DELIVERY.bed[0], 0.8, DELIVERY.bed[2]); add(m.lights.delivery.target);
  stop([DELIVERY.lamp[0] - 0.4, DELIVERY.lamp[1] - 0.27, DELIVERY.lamp[2] - 0.4], [DELIVERY.lamp[0] + 0.4, DELIVERY.lamp[1] + 0.04, DELIVERY.lamp[2] + 0.4]); // (nobody's head goes in it from up on the table)
  tag(lampHead, 'lamp');
  // the lamp switch by the door too
  const ls = add(new THREE.Group()); ls.position.set(3.0 + WT / 2 + 0.014, 1.3, -6.2);
  at(new THREE.BoxGeometry(0.03, 0.16, 0.1), M.enamel, [0, 0, 0], null, ls);
  at(new THREE.BoxGeometry(0.03, 0.06, 0.03), M.navy, [0.02, 0, 0], null, ls);
  tag(ls, 'lamp');
  const inc = add(new THREE.Group()); inc.position.set(...DELIVERY.incubator);
  { // an enamel cabinet on casters, a mattress in a chrome tray, and a glass hood with round doors for two hands and a warm strip in its lid
    const put = (geo, mat, pos, rot) => at(geo, mat, pos, rot, inc), b = (x0, y0, z0, x1, y1, z1, mat, r = 0.012) => put(r ? new RoundedBoxGeometry(x1 - x0, y1 - y0, z1 - z0, 3, r) : new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]);
    for (const x of [-0.36, 0.36]) for (const z of [-0.21, 0.21]) { put(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 20), M.rubber, [x, 0.05, z], [Math.PI / 2, 0, 0]); put(new THREE.CylinderGeometry(0.018, 0.018, 0.05, 12), M.chrome, [x, 0.105, z]); }
    b(-0.43, 0.12, -0.28, 0.43, 0.7, 0.28, M.enamel, 0.03); b(-0.45, 0.69, -0.3, 0.45, 0.735, 0.3, M.chrome, 0.015);
    for (const s of [-1, 1]) { b(s * 0.205 - 0.19, 0.2, -0.292, s * 0.205 + 0.19, 0.5, -0.275, M.sea, 0.006); b(s * 0.05 - 0.012, 0.3, -0.306, s * 0.05 + 0.012, 0.4, -0.285, M.chrome, 0.005); }
    b(-0.39, 0.54, -0.29, 0.39, 0.66, -0.275, M.deep, 0.006); put(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 24), M.enamel, [-0.26, 0.6, -0.294], [Math.PI / 2, 0, 0]); b(-0.264, 0.598, -0.304, -0.256, 0.636, -0.298, M.red, 0); for (let i = 0; i < 3; i++) put(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 16), M.chrome, [-0.13 + i * 0.08, 0.6, -0.296], [Math.PI / 2, 0, 0]);
    b(-0.37, 0.73, -0.22, 0.37, 0.79, 0.22, std('#cfe8f8', { roughness: 0.9 }), 0.025); b(-0.34, 0.78, -0.17, -0.16, 0.815, 0.17, M.enamel, 0.016);
    for (const x of [-0.42, 0.42]) for (const z of [-0.27, 0.27]) b(x - 0.012, 0.73, z - 0.012, x + 0.012, 1.07, z + 0.012, M.chrome, 0); // the hood's frame, its glass, and its lid
    at(new THREE.BoxGeometry(0.836, 0.335, 0.536), M.glass, [0, 0.9, 0], null, inc); b(-0.45, 1.065, -0.3, 0.45, 1.1, 0.3, M.enamel, 0.015); b(-0.12, 1.098, -0.02, 0.12, 1.118, 0.02, M.chrome, 0.009);
    for (const z of [-1, 1]) for (const x of [-0.19, 0.19]) { put(bow(0.085, 0.011, 10, 32), M.chrome, [x, 0.9, z * 0.27]); put(new THREE.CylinderGeometry(0.018, 0.018, 0.016, 12), M.chrome, [x + 0.085, 0.9, z * 0.276], [Math.PI / 2, 0, 0]); }
  }
  m.incubatorLamp = at(new THREE.SphereGeometry(0.026, 16, 10), glowMat('#3a3a3a', 1), [0.3, 0.6, -0.295], null, inc);
  m.incubatorGlow = at(new THREE.BoxGeometry(0.7, 0.016, 0.4), glowMat('#3a2a20', 1), [0, 1.058, 0], null, inc);
  box([DELIVERY.incubator[0] - 0.45, 0, DELIVERY.incubator[2] - 0.3], [DELIVERY.incubator[0] + 0.45, 1.1, DELIVERY.incubator[2] + 0.3], M.invisible);
  tag(inc, 'incubator');
  const st = add(new THREE.Group()); st.position.set(...DELIVERY.stand);
  at(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8), M.chrome, [0, 0.45, 0], null, st);
  at(new THREE.BoxGeometry(0.6, 0.03, 0.4), M.chrome, [0, 0.92, 0], null, st);
  at(new THREE.CylinderGeometry(0.25, 0.25, 0.03, 40), M.chrome, [0, 0.02, 0], null, st);
  tag(st, 'stand');
  stop([DELIVERY.stand[0] - 0.3, 0, DELIVERY.stand[2] - 0.2], [DELIVERY.stand[0] + 0.3, 0.94, DELIVERY.stand[2] + 0.2]);
  box([14.2, 0, -10.8], [14.9, 0.9, -9.2], M.cabinet);
  deco([14.17, 0.885, -10.83], [14.9, 0.904, -9.17], M.enamel);
  const ready = add(new THREE.Group()); ready.position.set(...DELIVERY.ready);
  at(new THREE.BoxGeometry(0.05, 0.36, 0.28), M.enamel, [0, 0, 0], null, ready);
  m.readyButton = at(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 16), M.red, [0.04, -0.05, 0], [0, 0, Math.PI / 2], ready);
  ready.position.x = 3 + WT / 2 + 0.025;
  tag(ready, 'ready');
  pic(0.6, 0.18, (c, w, h) => drawSign(c, w, h, { text: 'READY → OPAL', cross: true }), [3 + WT / 2 + 0.012, 1.75, DELIVERY.ready[2]], Math.PI / 2, 256);

  // ----- The X-ray room -----
  slidingDoor('xray', M.butter, { window: false });
  m.xrayLamp = at(new THREE.SphereGeometry(0.07, 24, 14), glowMat('#5a2a20', 1), [-7 + WT / 2 + 0.03, 2.4, 1.2]);
  at(new THREE.CylinderGeometry(0.095, 0.105, 0.03, 28), M.chrome, [-7 + WT / 2 + 0.015, 2.4, 1.2], [0, 0, -Math.PI / 2]); // (its plate on the wall)
  pic(0.5, 0.36, drawRadiation, [-7 + WT / 2 + 0.012, 1.9, 1.25], Math.PI / 2, 256);
  // the table and its overhead tube
  box([TABLE.x - 1.1, 0, TABLE.z - 0.45], [TABLE.x + 1.1, TABLE.y - 0.04, TABLE.z + 0.45], M.steelbox);
  const xt = add(new THREE.Group()); xt.position.set(TABLE.x, TABLE.y, TABLE.z);
  at(new THREE.BoxGeometry(2.2, 0.04, 0.9), M.enamel, [0, -0.02, 0], null, xt);
  for (const [x, z] of SLOTS) at(new THREE.PlaneGeometry(0.5, 0.6), std('#dfe6e8', { roughness: 0.3 }), [x - TABLE.x, 0.002, z - TABLE.z], [-Math.PI / 2, 0, 0], xt);
  tag(xt, 'xtable');
  at(new THREE.BoxGeometry(0.1, 0.12, 1.6), M.chrome, [TABLE.x, CEIL - 0.055, TABLE.z + 0.4]);
  at(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 10), M.chrome, [TABLE.x, CEIL - 0.65, TABLE.z]);
  const tubeHead = at(new THREE.BoxGeometry(0.5, 0.3, 0.4), M.butter, [TABLE.x, CEIL - 1.3, TABLE.z]);
  at(new THREE.BoxGeometry(0.3, 0.12, 0.3), M.lead, [TABLE.x, CEIL - 1.5, TABLE.z]);
  void tubeHead;
  stop([TABLE.x - 0.25, CEIL - 1.56, TABLE.z - 0.2], [TABLE.x + 0.25, CEIL, TABLE.z + 0.2]);
  // the booth: a lead wall with a lead-glass window, entered from inside the room
  const bw = (min, max) => box(min, max, M.leadwall);
  bw([BOOTH.x0, 0, BOOTH.z0 - 0.08], [-8.9, 2.3, BOOTH.z0 + 0.08]);
  bw([-7.7, 0, BOOTH.z0 - 0.08], [BOOTH.x1, 2.3, BOOTH.z0 + 0.08]);
  bw([-8.9, 0, BOOTH.z0 - 0.08], [-7.7, 1.0, BOOTH.z0 + 0.08]);
  bw([-8.9, 1.85, BOOTH.z0 - 0.08], [-7.7, 2.3, BOOTH.z0 + 0.08]);
  box([-8.9, 1.0, BOOTH.z0 - 0.02], [-7.7, 1.85, BOOTH.z0 + 0.02], M.leadGlass);
  bw([BOOTH.x0 - 0.08, 0, BOOTH.z0], [BOOTH.x0 + 0.08, 2.3, 4.2]);
  // the control panel and EXPOSE
  box([-8.9, 0, BOOTH.z0 + 0.1], [-7.4, 0.9, BOOTH.z0 + 0.6], M.sea);
  const cp = add(new THREE.Group()); cp.position.set(-8.15, 0.9, BOOTH.z0 + 0.35);
  at(new THREE.BoxGeometry(1.4, 0.18, 0.5), M.enamel, [0, 0.05, 0], [-0.25, 0, 0], cp);
  for (let i = 0; i < 3; i++) at(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 16), M.navy, [-0.45 + i * 0.25, 0.17, 0], [-0.25, 0, 0], cp);
  m.exposeButton = at(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 16), M.red, [0.45, 0.17, 0], [-0.25, 0, 0], cp);
  tag(cp, 'expose');
  pic(0.42, 0.1, (c, w, h) => drawSign(c, w, h, { text: 'EXPOSE', cross: false, bg: RED, fg: '#ffffff' }), [-7.35, 1.2, BOOTH.z0 + 0.09], 0, 256);
  // the processor and the light box
  box([-14.9, 0, 3.9], [-13.9, 1.1, 5.2], M.navy);
  at(new THREE.BoxGeometry(0.4, 0.012, 0.6), M.rubber, [-14.35, 1.106, 4.55]); // the last film, lying on top
  const procHit = at(new THREE.BoxGeometry(1.06, 1.14, 1.36), M.invisible, [-14.4, 0.57, 4.55]);
  tag(procHit, 'processor');
  const lbTex = tex(768, 512, (c, w, h, toys) => drawFilm(c, w, h, { toys: toys ?? [], blank: !toys }));
  const lb = plane(1.5, 1.0, new THREE.MeshBasicMaterial({ map: lbTex, toneMapped: false }), LIGHTBOX, Math.PI / 2);
  lb.userData.tex = lbTex;
  deco([-15 + WT / 2, LIGHTBOX[1] - 0.58, LIGHTBOX[2] - 0.83], [-15 + WT / 2 + 0.1, LIGHTBOX[1] + 0.58, LIGHTBOX[2] + 0.83], M.chrome);
  lb.position.x = -15 + WT / 2 + 0.105;
  m.lightbox = lb;
  tag(lb, 'lightbox');
  sign(1.6, 0.3, { text: 'X-RAY · RADIOLOGY' }, [-11, 2.55, -5.5 + WT / 2 + 0.01], 0);

  // ----- The exam room -----
  slidingDoor('exam', M.mint);
  box([EXAM_TABLE[0] - 1.0, 0, EXAM_TABLE[2] - 0.38], [EXAM_TABLE[0] + 1.0, EXAM_TABLE[1] - 0.06, EXAM_TABLE[2] + 0.38], M.steelbox);
  const et = add(new THREE.Group()); et.position.set(EXAM_TABLE[0], EXAM_TABLE[1] - 0.06, EXAM_TABLE[2]);
  at(new THREE.BoxGeometry(2.0, 0.1, 0.72), M.vinyl, [0, 0.05, 0], null, et);
  at(new THREE.BoxGeometry(1.9, 0.005, 0.5), std('#dcdcd2', { roughness: 1 }), [0, 0.103, 0], null, et);
  tag(et, 'examtable');
  // the surgery kit on a little cart: scissors, forceps, needle and thread, a bandage roll
  stop([EXAM_TABLE[0] + 1.4, 0, EXAM_TABLE[2] - 0.3], [EXAM_TABLE[0] + 2.0, 0.85, EXAM_TABLE[2] + 0.3]); at(kitCart(), M.tools, [EXAM_TABLE[0] + 1.7, 0, EXAM_TABLE[2]]);
  const kit = add(new THREE.Group()); kit.position.set(EXAM_TABLE[0] + 1.7, 0.8515, EXAM_TABLE[2]); at(kitTools(), M.tools, [0, 0, 0], null, kit);
  at(new THREE.BoxGeometry(0.54, 0.1, 0.5), M.invisible, [0, 0.05, 0], null, kit);
  tag(kit, 'kit');
  tag(pic(0.9, 1.2, (c, w, h) => drawText(c, w, h, { title: 'TEDDY SURGERY', lines: ['by Dr. Lucy Park', '1. SCISSORS', '2. FORCEPS', '3. NEEDLE AND THREAD', '4. BANDAGE', 'NO SURGERY WITHOUT AN X-RAY!!'], bg: '#fffef6', accent: RED, font: 'Patrick Hand', titleFont: 'Patrick Hand', size: 0.075 }), [EXAM_TABLE[0], 1.75, 11 - WT / 2 - 0.012], Math.PI, 512), 'poster');
  tag(pic(0.8, 1.3, drawEyeChart, [-15 + WT / 2 + 0.012, 1.6, 8.5], Math.PI / 2, 512), 'eyechart');
  // the scale, a sink, cabinets
  const sc = add(new THREE.Group()); sc.position.set(-6.4, 0, 9.8);
  at(new THREE.BoxGeometry(0.5, 0.08, 0.4), M.enamel, [0, 0.04, 0], null, sc);
  at(new THREE.BoxGeometry(0.4, 0.015, 0.3), M.lead, [0, 0.088, 0.03], null, sc); // the rubber mat you stand on
  at(new THREE.BoxGeometry(0.1, 1.3, 0.05), M.enamel, [0, 0.73, -0.16], null, sc); // the column
  at(new THREE.BoxGeometry(0.14, 0.12, 0.07), M.enamel, [0, 1.4, -0.16], null, sc);
  for (const [y, h] of [[1.42, 0.035], [1.36, 0.02]]) at(new THREE.BoxGeometry(0.52, h, 0.015), M.chrome, [0.06, y, -0.115], null, sc); // the two beams
  at(new THREE.BoxGeometry(0.05, 0.07, 0.03), M.lead, [-0.08, 1.42, -0.105], null, sc);
  at(new THREE.BoxGeometry(0.03, 0.05, 0.03), M.lead, [0.15, 1.36, -0.105], null, sc);
  at(new THREE.BoxGeometry(0.025, 0.55, 0.012), M.chrome, [0, 1.72, -0.18], null, sc); // the height rod and its flap
  at(new THREE.BoxGeometry(0.04, 0.012, 0.22), M.chrome, [0, 1.9, -0.07], null, sc);
  stop([-6.47, 0, 9.57], [-6.33, 1.99, 9.72]);
  box([-6.7, 0, 9.55], [-6.1, 0.1, 10.05], M.invisible);
  tag(sc, 'scale');
  stop([-6.46, 0.1, 9.59], [-6.34, 1.48, 9.71]);
  box([-14.9, 0, 6.0], [-13.6, 0.9, 7.0], M.cabinet);
  deco([-14.95, 0.9, 5.98], [-13.58, 0.95, 7.02], M.enamel);

  // ----- The pharmacy -----
  slidingDoor('pharmacy', M.coral);
  sign(0.5, 0.5, { text: 'Rx', cross: false, bg: WHITE }, [7 - WT / 2 - 0.012, 1.55, -1.7], -Math.PI / 2);
  // the shelves along the east wall
  for (const y of [0.8, 1.25, 1.7]) deco([SHELF.x - 0.25, y - 0.03, SHELF.z0 - 0.3], [15 - WT / 2, y, SHELF.z1 + 0.3], M.enamel);
  box([SHELF.x - 0.25, 0, SHELF.z0 - 0.3], [15 - WT / 2, 0.77, SHELF.z1 + 0.3], M.cabinet);
  stop([SHELF.x - 0.25, 0.77, SHELF.z0 - 0.3], [15 - WT / 2, 1.72, SHELF.z1 + 0.3]);
  // the counter along the north wall with the tray and the order spike
  box([8.0, 0, -5.5 + WT / 2], [13.6, 0.92, -4.75], M.cabinet);
  deco([7.96, 0.92, -5.5 + WT / 2], [13.64, 0.96, -4.7], M.enamel);
  const tray = add(new THREE.Group()); tray.position.set(TRAY_AT[0], TRAY_AT[1] - 0.01, TRAY_AT[2]);
  at(new THREE.BoxGeometry(0.62, 0.02, 0.42), M.chrome, [0, 0, 0], null, tray);
  for (const [sx, sz, w, d] of [[0, -0.2, 0.6, 0.02], [0, 0.2, 0.6, 0.02], [-0.3, 0, 0.02, 0.42], [0.3, 0, 0.02, 0.42]]) at(new THREE.BoxGeometry(w, 0.05, d), M.chrome, [sx, 0.025, sz], null, tray);
  const trayHit = at(new THREE.BoxGeometry(0.7, 0.2, 0.5), M.invisible, [0, 0.08, 0], null, tray);
  void trayHit;
  m.trayFixture = tray;
  tag(tray, 'tray');
  const spike = add(new THREE.Group()); spike.position.set(12.6, 0.96, -5.0);
  at(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 12), M.navy, [0, 0.01, 0], null, spike);
  at(new THREE.CylinderGeometry(0.004, 0.004, 0.2, 6), M.chrome, [0, 0.1, 0], null, spike);
  const slip = at(new THREE.PlaneGeometry(0.2, 0.26), new THREE.MeshStandardMaterial({ map: tex(512, 660, (c, w, h) => drawOrder(c, w, h, ORDER)), roughness: 0.9, side: THREE.DoubleSide }), [0, 0.1, 0], [-1.1, 0.2, 0], spike);
  void slip;
  tag(spike, 'order');
  sign(1.4, 0.32, { text: 'PHARMACY', sub: 'staff only · key lock' }, [11, 2.5, -5.5 + WT / 2 + 0.01], 0);

  // ----- The supply room -----
  slidingDoor('supply', M.mint);
  for (const z of [1.0, 4.6]) {
    // open steel shelving, stocked from both sides
    stop([8.0, 0, z - 0.25], [10.5, 2.04, z + 0.25]);
    for (const x of [8.02, 10.48]) for (const dz of [-0.215, 0.215]) deco([x - 0.02, 0, z + dz - 0.02], [x + 0.02, 2.04, z + dz + 0.02], M.chrome);
    for (const y of [0.08, 0.48, 0.98, 1.48, 2.0]) deco([7.99, y, z - 0.25], [10.51, y + 0.03, z + 0.25], M.enamel);
    for (const [r, y] of [0.11, 0.51, 1.01, 1.51].entries()) for (let k = 0; k < 4; k++) deco([8.15 + k * 0.58, y, z - 0.2], [8.6 + k * 0.58, y + 0.18 + ((k + r) % 3) * 0.06, z + 0.2], std(['#ffffff', '#cfe8f8', '#f2c1d0', '#e8f2e0'][k], { roughness: 1 }));
  }
  // the stethoscope hooks on the east wall
  deco([15 - WT / 2 - 0.04, 1.5, 2.0], [15 - WT / 2, 1.56, 3.6], M.chrome);
  for (const z of [2.4, 3.2]) { at(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 8), M.lead, [14.825, 1.53, z], [0, 0, Math.PI / 2]); at(new THREE.SphereGeometry(0.014, 10, 8), M.lead, [14.785, 1.53, z]); }
  sign(0.9, 0.22, { text: 'STETHOSCOPES', cross: false }, [15 - WT / 2 - 0.012, 1.85, 2.8], -Math.PI / 2);
  // a wheelchair
  wheelchair({ add, at, M }, [12.5, 0, 4.4], 0.6 + Math.PI);
  // (it stands at an angle: six small solids follow it closer than one big one would)
  for (const u of [-0.27, 0.05, 0.38]) for (const v of [-0.17, 0.17]) { const a = 0.6 + Math.PI, x = 12.5 + Math.sin(a) * u + Math.cos(a) * v, z = 4.4 + Math.cos(a) * u - Math.sin(a) * v; stop([x - 0.2, 0, z - 0.2], [x + 0.2, 0.92, z + 0.2]); }

  // ----- The waiting room -----
  const chairMats = [CORAL, SEA, BUTTER, RED].map((c) => std(c, { roughness: 0.4, side: THREE.DoubleSide }));
  // a molded shell: one curve for the seat and the back, given thickness and a rolled edge
  const shellGeo = (() => {
    const mid = new THREE.CatmullRomCurve3([[-0.25, 0.44], [-0.2, 0.465], [0, 0.445], [0.14, 0.45], [0.21, 0.53], [0.25, 0.72], [0.28, 0.87]].map(([z, y]) => new THREE.Vector3(z, y, 0))).getPoints(28);
    const side = (k) => mid.map((p, i) => { const t = mid[Math.min(i + 1, 28)].clone().sub(mid[Math.max(0, i - 1)]).normalize(); return new THREE.Vector2(p.x - t.y * k, p.y + t.x * k); });
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape([...side(0.008), ...side(-0.008).reverse()]), { depth: 0.42, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.02, bevelSegments: 3 });
    geo.translate(0, 0, -0.21); geo.rotateY(-Math.PI / 2);
    return geo;
  })();
  for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) {
    const x = 6.5 + k * 1.1, z = 9.6 - r * 1.8;
    const ch = add(new THREE.Group()); ch.position.set(x, 0, z); ch.rotation.y = Math.PI;
    at(shellGeo, chairMats[(k + r) % 4], [0, 0, 0], null, ch);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const a = new THREE.Vector3(sx * 0.15, 0.43, sz * 0.13), b = new THREE.Vector3(sx * 0.21, 0, sz * 0.2), d = b.clone().sub(a);
      const leg = at(new THREE.CylinderGeometry(0.014, 0.011, d.length(), 8), M.rubber, a.clone().add(b).multiplyScalar(0.5).toArray(), null, ch);
      leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize());
    }
    stop([x - 0.25, 0, z - 0.25], [x + 0.25, 0.46, z + 0.25]);
    stop([x - 0.25, 0.46, z - 0.3], [x + 0.25, 0.88, z - 0.18]);
  }
  const vm = add(new THREE.Group()); vm.position.set(14.4, 0, 6.6);
  at(new THREE.BoxGeometry(0.8, 1.9, 0.9), M.red, [0, 0.95, 0], null, vm);
  at(new THREE.BoxGeometry(0.04, 1.1, 0.6), M.glass, [-0.41, 1.15, 0], null, vm);
  for (let k = 0; k < 4; k++) at(new THREE.BoxGeometry(0.04, 0.12, 0.5), [M.butter, M.sea, M.coral, M.enamel][k], [-0.395, 0.7 + k * 0.25, 0], null, vm);
  box([14.0, 0, 6.15], [15, 1.9, 7.05], M.invisible);
  tag(vm, 'vending');
  const tv = add(new THREE.Group()); tv.position.set(14.5, 0, 9.5);
  at(new THREE.BoxGeometry(0.6, 0.7, 0.8), M.wood, [0, 0.35, 0], null, tv);
  at(new THREE.BoxGeometry(0.55, 0.55, 0.75), M.enamel, [0, 0.98, 0], null, tv);
  at(new THREE.PlaneGeometry(0.5, 0.4), new THREE.MeshBasicMaterial({ map: tex(256, 200, drawTestPattern), toneMapped: false }), [-0.28, 1.0, 0], [0, -Math.PI / 2, 0], tv);
  box([14.2, 0, 9.1], [14.8, 1.25, 9.9], M.invisible);
  tag(tv, 'tv');
  box([9.0, 0, 6.2], [10.2, 0.4, 6.8], M.wood);
  for (let k = 0; k < 3; k++) at(new THREE.BoxGeometry(0.22, 0.01, 0.3), [M.coral, M.sea, M.butter][k], [9.3 + k * 0.3, 0.41 + k * 0.004, 6.5], [0, k * 0.4, 0]);
  m.npcs.manny = npc({ color: '#c08a5c', at: [12, 0, 8.6], extra: 'manny' });
  tag(m.npcs.manny, 'manny');

  // ----- The lobby and Harold the Heart -----
  for (const x of [-3, 3]) {
    deco([x - 0.8, 0, 24 - WT / 2 - 0.05], [x + 0.8, 2.4, 24 - WT / 2], M.chrome);
    deco([x - 0.02, 0, 24 - WT / 2 - 0.07], [x + 0.02, 2.4, 24 - WT / 2 - 0.04], M.lead);
    const e = pic(0.6, 0.2, (c, w, h) => drawSign(c, w, h, { text: 'OUT OF ORDER', cross: false, bg: BUTTER }), [x, 2.6, 24 - WT / 2 - 0.012], Math.PI, 256);
    tag(e, 'elevator');
  }
  // Harold: four walls of heart skin, the rooms inside, a domed top, big vessels
  const H = HEART, HC = HEART_CEIL;
  const hw = (axis, fixed, a, b, gaps = [], mat = M.heart) => wall(axis, fixed, a, b, HC, gaps, mat);
  hw('x', H.z0, H.x0 - WT / 2, H.x1 + WT / 2, [[-4.45, -3.55, 1.85], [3.55, 4.45, 1.85]]); // (the long walls take the corners)
  // (the two porthole gaps are filled to waist height and glazed)
  for (const x of [-4, 4]) { box([x - 0.45, 0, H.z0 - WT / 2], [x + 0.45, 1.15, H.z0 + WT / 2], M.heart); box([x - 0.45, 1.15, H.z0 - 0.02], [x + 0.45, 1.85, H.z0 + 0.02], M.glass); at(new THREE.TorusGeometry(0.46, 0.05, 8, 28), M.chrome, [x, 1.5, H.z0 - WT / 2 - 0.02]); }
  hw('x', H.z1, H.x0 - WT / 2, H.x1 + WT / 2);
  hw('z', H.x0, H.z0 + WT / 2, H.z1 - WT / 2, [[14.4, 15.6]]);
  hw('z', H.x1, H.z0 + WT / 2, H.z1 - WT / 2, [[18.4, 19.6]]);
  // inside walls (the septum and the valves' walls)
  const inner = (axis, fixed, a, b, gaps, mat) => wall(axis, fixed, a, b, HC, gaps, mat);
  inner('z', -2, H.z0, H.z1, [[18.4, 19.6]], M.heartBlue);
  inner('z', 2, H.z0, H.z1, [[14.4, 15.6]], M.heartRed);
  inner('x', 17, -6, -2, [[-4.6, -3.4]], M.heartBlue);
  inner('x', 17, 2, 6, [[3.4, 4.6]], M.heartRed);
  box([H.x0 - 0.1, HC, H.z0 - 0.1], [H.x1 + 0.1, HC + 0.15, H.z1 + 0.1], M.heart);
  const dome = at(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.heart, [0, HC + 0.1, 17]);
  dome.scale.set(6.0, 1.6, 4.0); // (inside the roof's edge: it must not hang over it)
  // the great vessels: the blue venae cavae on the west, the red aorta arching over, the
  // pulmonary trunk between
  const vessel = (pts, r, mat, cut = null) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))); add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, r, 14, false), mat));
    if (!cut) return; // where one is cut off, as on a doctor's model: a rim, and dark inside
    const end = curve.getPoint(0), out = curve.getTangent(0).negate(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), out);
    for (const [g, k, d] of [[new THREE.TorusGeometry(r - 0.02, 0.05, 10, 28), mat, 0], [new THREE.CircleGeometry(r - 0.02, 28), std(cut, { roughness: 0.8 }), -0.03]]) { const o = add(new THREE.Mesh(g, k)); o.quaternion.copy(q); o.position.copy(end).addScaledVector(out, d); }
  };
  vessel([[-5.2, HC + 1.9, 13.6], [-5.6, HC + 0.9, 14.5], [-5.4, HC + 0.3, 15.5]], 0.4, M.vein, '#1b3160');
  vessel([[2.8, HC + 1.0, 17.6], [2.0, HC + 1.7, 16.8], [0, HC + 1.85, 16.4], [-2.0, HC + 1.7, 16.8], [-2.8, HC + 1.1, 17.6]], 0.34, M.artery);
  // the vena cava door: a big blue arch over the way in
  const ax = H.x0 - WT / 2 - 0.06;
  vessel([[ax, 0, 14.22], [ax, 0.8, 14.22], [ax, 1.5, 14.24], [ax, 2.02, 14.46], [ax, 2.33, 15], [ax, 2.02, 15.54], [ax, 1.5, 15.76], [ax, 0.8, 15.78], [ax, 0, 15.78]], 0.12, M.vein);
  for (const z of [14.22, 15.78]) stop([ax - 0.12, 0, z - 0.12], [ax + 0.12, 2.0, z + 0.12]);
  tag(pic(1.5, 0.42, (c, w, h) => drawSign(c, w, h, { text: 'IN HERE!', sub: 'where the blood comes home', cross: false, bg: '#cfe0ff' }), [H.x0 - WT / 2 - 0.012, 2.98, 15], -Math.PI / 2, 512), 'vena');
  deco([H.x0 - WT / 2, 2.79, 14.28], [H.x0 - WT / 2 + 0.03, 3.17, 15.72], M.navy); for (const z of [14.5, 15.5]) deco([H.x0 - WT / 2, HC + 0.14, z - 0.03], [H.x0 - WT / 2 + 0.03, 2.8, z + 0.03], M.navy); // (its board and feet)
  // the rooms' labels inside
  const roomLabel = (text, x, z, rotY, bg) => pic(1.3, 0.3, (c, w, h) => drawSign(c, w, h, { text, cross: false, bg }), [x, 2.25, z], rotY, 512);
  roomLabel('RIGHT ATRIUM', -4, H.z0 + WT / 2 + 0.012, 0, '#dde8ff');
  roomLabel('RIGHT VENTRICLE', -4, H.z1 - WT / 2 - 0.012, Math.PI, '#dde8ff');
  roomLabel('THE LUNGS', 0, H.z1 - WT / 2 - 0.012, Math.PI, '#ffe0ea');
  roomLabel('LEFT ATRIUM', 4, H.z0 + WT / 2 + 0.012, 0, '#ffdcdc');
  roomLabel('LEFT VENTRICLE', 4, H.z1 - WT / 2 - 0.012, Math.PI, '#ffdcdc');
  // the lungs, on a branching windpipe: narrow at the top, hollow underneath, flat where they face each other, with their lobes marked
  const lungs = add(new THREE.Group()); lungs.position.set(...LUNGS_AT);
  for (const s of [-1, 1]) {
    const g = new THREE.SphereGeometry(1, 72, 52), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) * s, y = p.getY(i), z = p.getZ(i), in1 = Math.max(0, -x), wide = y > 0 ? 1 - 0.3 * y * y : 1 + 0.16 * Math.sin(-y * 2.6);
      const cut = (at, k) => 1 - 0.075 * Math.exp(-(((y - at - 0.42 * z) / 0.05) ** 2)) * k, k = cut(0.02, 1) * (s > 0 ? cut(0.5, 0.8) : 1) * (s < 0 ? 1 - 0.3 * in1 * Math.exp(-(((y + 0.42) / 0.3) ** 2)) * Math.max(0, z + 0.4) : 1);
      p.setXYZ(i, s * (x < 0 ? x * 0.29 : x * 0.41) * wide * k, y * 0.7 + (y < -0.45 ? 0.3 * (-0.45 - y) * (1 - x * x - z * z) * 1.4 : 0), z * 0.47 * wide * k);
    }
    g.computeVertexNormals(); { const n = g.attributes.normal, v = new THREE.Vector3(); for (let j = 0; j <= 52; j++) { const a = j * 73, b = a + 72; v.fromBufferAttribute(n, a).add(new THREE.Vector3().fromBufferAttribute(n, b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } }
    at(g, M.lungs, [s * 0.5, 0.08, 0], [0, 0, s * 0.07], lungs);
    // its half of the fork, with the same rings as the windpipe
    at(pulled([[0, 0.5], [s * 0.05, 0.4], [s * 0.2, 0.3], [s * 0.36, 0.2]], (t) => { const r = 0.066 - 0.012 * t + 0.007 * Math.abs(Math.sin(t * Math.PI * 7)); return [r, r]; }, 60, 20), M.windpipe, [0, 0, 0], null, lungs);
  }
  at(new THREE.LatheGeometry(Array.from({ length: 97 }, (_, i) => new THREE.Vector2(0.079 + 0.009 * Math.abs(Math.sin((i / 96) * Math.PI * 16)), 0.42 + (i / 96) * 1.05)), 28), M.windpipe, [0, 0, 0], null, lungs); // (up into the roof)
  box([LUNGS_AT[0] - 0.92, 0, LUNGS_AT[2] - 0.5], [LUNGS_AT[0] + 0.92, 2.6, LUNGS_AT[2] + 0.5], M.invisible); // a good meter to walk past on either side
  m.lungs = lungs;
  tag(lungs, 'lungs');
  pic(1.1, 0.3, (c, w, h) => drawSign(c, w, h, { text: 'BREATHE IN!', cross: false, bg: '#ffe0ea' }), [0, 2.25, H.z0 + WT / 2 + 0.012], 0, 256);
  // the valves: a frame with two flaps (they swing open when Harold lets them)
  for (const [k, v] of Object.entries(VALVES)) {
    const g = add(new THREE.Group()); g.position.set(v.at[0], 0, v.at[2]);
    const alongX = k === 'tricuspid' || k === 'mitral'; // in a wall along x
    if (!alongX) g.rotation.y = Math.PI / 2;
    const flapMat = std(k === 'tricuspid' || k === 'pulmonary' ? '#eef3ff' : '#fff0ee', { roughness: 0.6, side: THREE.DoubleSide });
    const frame = std(k === 'tricuspid' || k === 'pulmonary' ? '#4a78c8' : '#c8343a', { roughness: 0.5 });
    at(bow(0.62, 0.07, 8, 24, Math.PI), frame, [0, 1.2, 0], null, g);
    for (const sx of [-0.62, 0.62]) at(new THREE.BoxGeometry(0.14, 1.2, 0.26), frame, [sx, 0.6, 0], null, g);
    // (the wall over the arch: the valve's name hangs on it)
    const over = new THREE.Shape(); over.moveTo(0.6, DOOR_H); over.lineTo(-0.6, DOOR_H); over.absarc(0, 1.2, 0.62, Math.PI - 0.2546, 0.2546, true); over.closePath();
    at(new THREE.ExtrudeGeometry(over, { depth: 0.1, bevelEnabled: false, curveSegments: 20 }), frame, [0, 0, -0.05], null, g);
    const flaps = [-1, 1].map((sx) => {
      const pivot = add(new THREE.Group(), g); pivot.position.set(sx * 0.575, 0, 0); // (hinged inside the post: swung open, its edge isn't a thin white line beside it)
      const f = at(new THREE.BoxGeometry(0.574, 1.6, 0.04), flapMat, [-sx * 0.287, 0.85, 0], null, pivot);
      void f;
      return pivot;
    });
    at(new THREE.BoxGeometry(1.3, 1.9, 0.5), M.invisible, [0, 0.95, 0], null, g);
    const v0 = v.at; // a see-through stop in the doorway: you pass with E, when Harold lets you
    if (alongX) box([v0[0] - 0.6, 0, v0[2] - 0.05], [v0[0] + 0.6, DOOR_H, v0[2] + 0.05], M.invisible);
    else box([v0[0] - 0.05, 0, v0[2] - 0.6], [v0[0] + 0.05, DOOR_H, v0[2] + 0.6], M.invisible);
    g.userData.flaps = flaps;
    m.flaps[k] = g;
    tag(g, 'flap', { valve: k });
    const label = pic(0.9, 0.22, (c, w, h) => drawSign(c, w, h, { text: v.name.replace('the ', '').toUpperCase(), cross: false, bg: '#fff6e0' }), [0, 2.2, 0], 0, 256);
    label.removeFromParent(); g.add(label); label.position.set(0, 2.055, 0.062); label.rotation.y = 0;
    const label2 = label.clone(); g.add(label2); label2.position.z = -0.062; label2.rotation.y = Math.PI;
  }
  // little staff doors out of the ventricles (in case nobody's at the lever to let you out)
  for (const x of [-5.2, 5.2]) {
    const e = add(new THREE.Group()); e.position.set(x, 0, H.z1 - WT / 2 - 0.02);
    at(new THREE.BoxGeometry(0.8, 1.9, 0.03), M.mint, [0, 0.95, 0], null, e);
    at(new THREE.SphereGeometry(0.035, 8, 6), M.chrome, [0.28, 0.95, -0.03], null, e);
    const lbl = pic(0.6, 0.16, (c, w, h) => drawSign(c, w, h, { text: 'STAFF EXIT', cross: false, bg: '#e8fff0' }), [x, 2.05, H.z1 - WT / 2 - 0.012], Math.PI, 256);
    void lbl;
    tag(e, 'exit');
  }
  // Bertie's cookie tin, in the left ventricle
  const tin = add(new THREE.Group()); tin.position.set(...TIN_AT);
  at(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 20), std('#3d6fc0', { metalness: 0.4, roughness: 0.4 }), [0, 0.06, 0], null, tin);
  at(new THREE.CylinderGeometry(0.185, 0.185, 0.02, 20), std('#f3cd5d', { metalness: 0.5, roughness: 0.3 }), [0, 0.125, 0], null, tin);
  m.tin = tin;
  tag(tin, 'tin');
  // lights inside Harold: soft pink, one each side
  for (const [x, z, c] of [[-4, 17, '#cfdcff'], [0, 17, '#ffd6e0'], [4, 17, '#ffd0d0']]) { const l = add(soft(new THREE.PointLight(c, 5.2, 7, 1.6))); l.position.set(x, HC + 0.15, z); }
  // the podium and the SQUEEZE lever
  const pod = add(new THREE.Group()); pod.position.set(...PODIUM);
  { // (its top follows the slanted plate: no wedge of air under it, no corner through it)
    const g = new THREE.BoxGeometry(1.0, 1.0, 0.6), P = g.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > 0) P.setY(i, 0.5054 - P.getZ(i) * Math.tan(0.2));
    at(g, M.red, [0, 0.5, 0], null, pod); at(new THREE.BoxGeometry(0.1, 0.012, 0.32), M.navy, [0.25, 1.052, 0.05], [0.2, 0, 0], pod); /* the slot the lever moves in */
  }
  at(new THREE.BoxGeometry(1.1, 0.06, 0.7), M.enamel, [0, 1.03, 0], [0.2, 0, 0], pod);
  box([PODIUM[0] - 0.5, 0, PODIUM[2] - 0.3], [PODIUM[0] + 0.5, 1.05, PODIUM[2] + 0.3], M.invisible);
  m.lever = add(new THREE.Group(), pod); m.lever.position.set(0.25, 1.06, 0.05);
  at(new THREE.CylinderGeometry(0.025, 0.025, 0.54, 18), M.chrome, [0, 0.175, 0], null, m.lever);
  at(new THREE.SphereGeometry(0.06, 20, 14), M.red, [0, 0.46, 0], null, m.lever);
  m.lever.rotation.x = -0.5;
  tag(pod, 'lever');
  tag(pic(0.9, 0.5, (c, w, h) => drawText(c, w, h, { title: 'RUN HAROLD!', lines: ['HOLD the lever: Harold SQUEEZES (lub).', 'LET GO: Harold RELAXES (dub).', 'Read the big sign to see which doors open when!'], size: 0.055 }), [PODIUM[0], 0.55, PODIUM[2] - 0.312], Math.PI, 512), 'harold-sign');
  const bigSign = pic(2.4, 1.6, (c, w, h) => drawText(c, w, h, {
    title: 'HI! I\'M HAROLD THE HEART',
    lines: ['Walk through me the way your blood does! In at the BLUE door.', 'When I RELAX (dub): the doors from my top rooms down to my bottom rooms open.', 'When I SQUEEZE (lub): the doors OUT of my bottom rooms open, and the inside ones slam shut!', 'Blue blood goes to the lungs for air. Only RED blood may go down my left side.', 'My LEFT VENTRICLE is my strongest room: it pushes blood all the way round you!'],
    size: 0.04, bg: '#fffaf0',
  }), [-7.5 + WT / 2 + 0.3, 2.0, 12.4], Math.PI / 2, 768);
  bigSign.position.x = -8 + WT / 2 + 0.012;
  tag(bigSign, 'harold-sign');
  // planters
  const leafMats = ['#5a9a5a', '#46874f'].map((c) => std(c, { roughness: 0.8 }));
  for (const [x, z] of [[-7.2, 23.2], [7.2, 23.2], [7.2, 11.8]]) {
    at(new THREE.CylinderGeometry(0.34, 0.26, 0.5, 24), M.coral, [x, 0.25, z]);
    at(new THREE.TorusGeometry(0.34, 0.025, 8, 28), M.coral, [x, 0.5, z], [Math.PI / 2, 0, 0]);
    at(new THREE.CylinderGeometry(0.31, 0.31, 0.02, 20), std('#5a4030', { roughness: 1 }), [x, 0.48, z]);
    // broad leaves in two rings, leaning out
    for (let i = 0; i < 15; i++) {
      const inner = i >= 9, a = (i / (inner ? 6 : 9)) * Math.PI * 2 + (inner ? 0.3 : 0), tilt = inner ? 0.18 : 0.5, len = inner ? 1.05 : 0.85;
      const leaf = new THREE.SphereGeometry(0.5, 10, 10); leaf.scale(0.19, len, 0.05); leaf.translate(0, len / 2, 0);
      const g = add(new THREE.Group()); g.position.set(x, 0.47, z); g.rotation.y = a;
      at(leaf, leafMats[i % 2], [0, 0, 0.05], [tilt, 0, 0], g);
    }
    stop([x - 0.36, 0, z - 0.36], [x + 0.36, 1.45, z + 0.36]);
  }

  furnish({ add, at, box, deco, stop, pic, M, std, root, CEIL, WT });

  // ----- What you can carry -----
  m.items.steth1 = itemModel('steth');
  m.items.steth2 = itemModel('steth');
  m.items.supcard = itemModel('supcard');
  m.items.key = itemModel('key');
  m.items.tray = itemModel('tray');
  for (const t of Object.keys(TOYS)) m.items[t] = toyModel(t);
  for (const b of Object.keys(BOTTLES)) m.items[b] = bottleModel(b);
  for (const [id, g] of Object.entries(m.items)) { add(g); tag(g, 'item', { item: id }); }

  mergeStatic(root, [interactables, m]);
  return { root, interactables, m };

  // ---------- Models ----------
  // A friendly blob person (patients, Manny, Opal, Rosa): a body, two eyes, and a little extra
  function npc({ color, at: pos, lying = false, sitting = false, extra = '', parent = root }) {
    const g = add(new THREE.Group(), parent); g.position.set(...pos);
    const body = new THREE.Group(); g.add(body);
    const skin = std(color, { roughness: 0.5 });
    const H2 = sitting ? 0.9 : 1.5;
    at(new THREE.CapsuleGeometry(0.27, H2 - 0.54, 12, 28), skin, [0, H2 / 2, 0], null, body);
    const ink = new THREE.MeshBasicMaterial({ color: NAVY });
    for (const sx of [-1, 1]) at(new THREE.SphereGeometry(0.03, 10, 8), ink, [sx * 0.09, H2 - 0.22, 0.25], null, body);
    at(bow(0.05, 0.012, 6, 12, Math.PI), ink, [0, H2 - 0.34, 0.268], [0, 0, Math.PI], body);
    if (extra === 'pike') {
      at(new THREE.ConeGeometry(0.2, 0.32, 18), std('#7a8ad8', { roughness: 1 }), [0.144, H2 + 0.025, -0.03], [-0.1, 0, -0.45], body);
      at(new THREE.SphereGeometry(0.035, 10, 8), M.enamel, [0.215, H2 + 0.172, -0.045], null, body);
      at(new THREE.BoxGeometry(0.16, 0.04, 0.04), std('#e8e8e8'), [0, H2 - 0.28, 0.26], null, body);
    }
    if (extra === 'lucy') {
      // a white cast on her left arm, pigtails
at(new THREE.CapsuleGeometry(0.066, 0.09, 6, 14), M.enamel, [0.3, 0.26, 0.07], [0.35, 0, -0.1], body); at(new THREE.SphereGeometry(0.046, 12, 10), std('#e8a06a'), [0.31, 0.155, 0.1], null, body);
      for (const sx of [-1, 1]) at(new THREE.SphereGeometry(0.08, 10, 8), std('#6a3a1a'), [sx * 0.25, H2 - 0.08, -0.02], null, body);
    }
    if (extra === 'manny') {
      at(new THREE.CylinderGeometry(0.2, 0.22, 0.12, 28), std('#3a2a1a'), [0, H2 + 0.02, 0], null, body);
      at(new THREE.CylinderGeometry(0.32, 0.32, 0.02, 36), std('#3a2a1a'), [0, H2 - 0.04, 0], null, body);
      at(new THREE.TorusGeometry(0.036, 0.009, 8, 20), std('#ffffff'), [-0.296, 0.694, 0.06], [Math.PI / 2, 0, 0], body).scale.set(0.72, 1.15, 1); // the visitor's bracelet
    }
    if (extra === 'opal') {
      at(new THREE.BoxGeometry(0.3, 0.12, 0.18), M.enamel, [0, H2 + 0.02, 0], null, body);
      at(new THREE.BoxGeometry(0.08, 0.02, 0.02), M.red, [0, H2 + 0.04, 0.095], null, body);
      at(new THREE.BoxGeometry(0.02, 0.08, 0.02), M.red, [0, H2 + 0.04, 0.095], null, body);
    }
    if (extra === 'rosa') {
      for (const sx of [-1, 1]) at(new THREE.SphereGeometry(0.1, 10, 8), std('#2a1a12'), [sx * 0.18, H2 - 0.05, -0.08], null, body);
    }
    dress(extra, { body, H2, at, std });
    if (lying) { body.rotation.x = -Math.PI / 2; body.position.y = 0.12; }
    // a hit box over the whole person
    const hit = at(lying ? new THREE.BoxGeometry(0.6, 0.5, 1.6) : new THREE.BoxGeometry(0.6, H2, 0.6), M.invisible, lying ? [0, 0.1, -0.75] : [0, H2 / 2, 0], null, g);
    void hit;
    g.userData.body = body;
    return g;
  }
  function itemModel(kind) {
    const g = new THREE.Group();
    if (kind === 'steth') {
      // two ear tubes meeting in a yoke, and the rubber tube down to the chest piece
      const tube = (pts, r, mat) => add(new THREE.Mesh(hose(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), 24, r, 7, false), mat), g);
      for (const sx of [-1, 1]) {
        tube([[sx * 0.03, 0.342, 0.01], [sx * 0.056, 0.31, 0], [sx * 0.048, 0.25, 0], [0, 0.19, 0]], 0.0055, M.chrome);
        at(new THREE.SphereGeometry(0.0125, 10, 8), M.rubber, [sx * 0.03, 0.342, 0.01], null, g);
      }
      tube([[0, 0.197, 0], [0, 0.15, 0], [-0.03, 0.09, 0], [-0.075, 0.075, 0], [-0.085, 0.035, 0], [-0.045, 0.02, 0], [0.012, 0.034, 0]], 0.009, M.rubber);
      at(new THREE.CylinderGeometry(0.032, 0.032, 0.018, 18), M.chrome, [0.03, 0.036, 0], [Math.PI / 2, 0, 0], g);
      at(new THREE.CylinderGeometry(0.027, 0.027, 0.022, 18), M.enamel, [0.03, 0.036, 0], [Math.PI / 2, 0, 0], g);
    } else if (kind === 'supcard') {
      at(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 14), std('#d8e0e4', { metalness: 0.3, roughness: 0.3 }), [0, 0.05, 0], [0, 0, Math.PI / 2], g);
      at(new THREE.BoxGeometry(0.12, 0.005, 0.08), std('#f2e6c4'), [0, 0.11, 0], null, g);
    } else if (kind === 'key') {
      at(new THREE.TorusGeometry(0.03, 0.008, 6, 14), std('#c8a040', { metalness: 0.8, roughness: 0.3 }), [-0.05, 0.01, 0], [Math.PI / 2, 0, 0], g);
      at(new THREE.BoxGeometry(0.08, 0.01, 0.012), std('#c8a040', { metalness: 0.8, roughness: 0.3 }), [0.02, 0.01, 0], null, g);
    } else if (kind === 'tray') {
      at(new THREE.BoxGeometry(0.5, 0.03, 0.34), M.chrome, [0, 0.015, 0], null, g);
      at(new THREE.BoxGeometry(0.46, 0.06, 0.3), std('#bfe3d4', { roughness: 0.9 }), [0, 0.06, 0], null, g);
      at(new THREE.BoxGeometry(0.2, 0.02, 0.2), M.red, [0, 0.1, 0], null, g);
    }
    const tall = kind === 'steth', hit = new THREE.Mesh(new THREE.BoxGeometry(0.4, tall ? 0.4 : 0.3, 0.4), M.invisible); hit.position.y = tall ? 0.18 : 0.12; g.add(hit);
    return g;
  }
  function toyModel(t) {
    const g = new THREE.Group();
    const fur = std(TOYS[t].color, { roughness: 1 });
    const body = at(new THREE.SphereGeometry(0.11, 12, 10), fur, [0, 0.11, 0], null, g);
    body.scale.set(1, 1.1, 0.9);
    const head = at(new THREE.SphereGeometry(0.08, 12, 10), fur, [0, 0.26, 0.01], null, g);
    void head;
    const ink = new THREE.MeshBasicMaterial({ color: '#1a1a1a' });
    for (const sx of [-1, 1]) at(new THREE.SphereGeometry(0.012, 6, 5), ink, [sx * 0.03, 0.28, 0.08], null, g);
    if (t === 'bear') for (const sx of [-1, 1]) at(new THREE.SphereGeometry(0.03, 8, 6), fur, [sx * 0.06, 0.33, 0], null, g);
    if (t === 'giraffe') { at(new THREE.CylinderGeometry(0.03, 0.04, 0.2, 8), fur, [0, 0.32, 0], null, g); g.children[1].position.y = 0.44; g.children[2].position.y = 0.46; g.children[3].position.y = 0.46; }
    if (t === 'duck') at(new THREE.BoxGeometry(0.08, 0.02, 0.06), std('#e8842a'), [0, 0.25, 0.1], null, g);
    if (t === 'elephant') { at(new THREE.CylinderGeometry(0.02, 0.03, 0.14, 8), fur, [0, 0.2, 0.1], [0.6, 0, 0], g); for (const sx of [-1, 1]) at(new THREE.CircleGeometry(0.07, 12), std(TOYS[t].color, { roughness: 1, side: THREE.DoubleSide }), [sx * 0.09, 0.28, 0], [0, sx * 1.2, 0], g); }
    if (t === 'monkey') { at(new THREE.SphereGeometry(0.05, 8, 6), std('#e8d8c8'), [0, 0.25, 0.06], null, g); at(bow(0.08, 0.012, 6, 12, Math.PI * 1.3), fur, [0, 0.08, -0.1], [0, Math.PI / 2, 0], g); }
    if (t === 'rabbit') for (const sx of [-1, 1]) { const ear = at(new THREE.CapsuleGeometry(0.02, 0.1, 4, 6), fur, [sx * 0.03, 0.38, 0], null, g); ear.rotation.z = sx * 0.15; }
    // a bandage, shown once operated on
    const band = at(new THREE.TorusGeometry(0.1, 0.018, 6, 16), M.enamel, [0, 0.11, 0], [Math.PI / 2, 0, 0], g);
    band.visible = false;
    g.userData.bandage = band;
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.45, 0.3), M.invisible); hit.position.y = 0.2; g.add(hit);
    return g;
  }
  function bottleModel(b) {
    const g = new THREE.Group();
    const kind = b === 'bags' ? 'bags' : b.startsWith('agno10') ? 'sticks' : b.startsWith('agno') ? 'amp' : b === 'saline' ? 'dropper' : 'vial';
    const glassCol = b.startsWith('vitk') ? '#8a4a1a' : b === 'b12' ? '#c83a3a' : b === 'kcl' ? '#d8d8e8' : b.startsWith('agno') ? '#3a3a3a' : '#d8e8f0';
    if (kind === 'bags') {
      at(new THREE.BoxGeometry(0.16, 0.18, 0.1), std('#b8946a', { roughness: 1 }), [0, 0.09, 0], null, g);
    } else if (kind === 'sticks') {
      at(new THREE.BoxGeometry(0.18, 0.06, 0.06), std('#ffffff'), [0, 0.03, 0], null, g);
    } else {
      const hgt = kind === 'amp' ? 0.07 : 0.11;
      at(new THREE.CylinderGeometry(0.035, 0.035, hgt, 12), std(glassCol, { roughness: 0.2, transparent: true, opacity: 0.85 }), [0, hgt / 2, 0], null, g);
      at(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 10), b === 'saline' ? M.sea : M.navy, [0, hgt + 0.015, 0], null, g);
    }
    const lbl = at(new THREE.PlaneGeometry(0.12, 0.1), new THREE.MeshStandardMaterial({ map: tex(160, 130, (c, w, h) => drawLabel(c, w, h, { text: BOTTLES[b].label })), roughness: 0.8 }), [0, 0.06, 0.06], null, g);
    void lbl;
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.2), M.invisible); hit.position.y = 0.1; g.add(hit);
    return g;
  }
}
