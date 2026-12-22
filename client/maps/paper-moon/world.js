// Paper Moon's book: three pop-up spreads you walk through, made of cut paper and cardstock.
// Pure geometry: client.js brings it to life from the room state. Coordinates: x east, y up,
// z south; yaw 0 looks north (-z).
//
//   Meadow   x -7..7, z  2..8               (flaps, the picnic basket, the punch-out card, the gate)
//   Village  x -7..7, z -4..2               (four houses, letterboxes, the clock tower, the folded stair)
//   Hilltop  x -7..7, z -8..-4, 1.8 m up    (the folding table, the moon hook, the last page, the den)
//
// Everything is thin card: extruded cut shapes and boxes in matte paper colors with a fiber
// texture, lit warm and soft. Flaps hinge up to show what's under them.
import * as THREE from 'three';
import { boxBetween, interactive, canvasTexture } from '../kit.js';
import { FLAPS, HOUSES, STORY, STAMPS, TOWER_STARS } from './data.js';
import {
  drawing, PAL, drawLetter, drawPage, drawNews, drawFlapInside, drawCard, drawKeyhole, drawKey, drawClock, drawSky,
  drawBunting, drawLabel, drawStamp, drawLastPage, drawMoonPaper, drawDiagram, drawReply, shape, star,
} from './textures.js';

export const HILL_Y = 1.8;
export const STAIR = { x0: -6.9, x1: -5.7, zBottom: 0.9, steps: 10, run: 0.48, rise: HILL_Y / 10 };
export const GATE = { x0: -0.65, x1: 0.65, z: 2 };
export const HOUSE_X = [-3.6, -1.2, 1.2, 3.6];
export const HOUSE_Z = { front: -2.2, back: -3.8 };
export const TOWER = { x0: 5.2, x1: 6.9, z0: -3.9, z1: -2.2, h: 5.2 };
export const SKY_MOON = [0, 6.05, -7.9];
export const HOOK = [1.28, HILL_Y + 1.05, -6.78];

// ---------- Paper ----------
let fibers = null;
function fiberTexture() {
  if (fibers) return fibers;
  fibers = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    let s = 3;
    const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 900; i++) {
      const x = rnd() * w, y = rnd() * h, a = rnd() * Math.PI, l = 3 + rnd() * 8;
      g.strokeStyle = `rgba(120,96,70,${0.04 + rnd() * 0.06})`; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
  });
  fibers.wrapS = fibers.wrapT = THREE.RepeatWrapping;
  fibers.repeat.set(2, 2);
  return fibers;
}
const mats = new Map();
export function paper(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, map: fiberTexture(), roughness: 0.96, metalness: 0, ...opts }));
  return mats.get(key);
}
export const COL = {
  cream: '#fbf1df', page: '#fff8ec', peach: '#f2a98c', coral: '#d9574a', mint: '#9ccfb4', mintDark: '#6fb08f', butter: '#ffd166',
  grass: '#cfe6b8', grassDark: '#a9d095', pond: '#9ccbe0', brown: '#a8754f', wood: '#d9b48a', sky: '#bfe0ee', night: '#2c3566',
  ink: '#4a3428', silver: '#dfe4ee', orange: '#ec8a4b', stone: '#e6dccb', roof: '#c96f5a', hill: '#7fb48c',
};
export const HIDDEN = new THREE.MeshBasicMaterial({ visible: false });

// A flat cut shape (THREE.Shape) extruded to card thickness
function cutGeometry(shp, depth = 0.025) {
  const geo = new THREE.ExtrudeGeometry(shp, { depth, bevelEnabled: false, curveSegments: 18 });
  geo.translate(0, 0, -depth / 2);
  return geo;
}
// Some shapes, drawn in their own XY plane with the base at y = 0
export const SHAPES = {
  bush(w, h) {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0);
    const bumps = 4;
    for (let i = 0; i < bumps; i++) {
      const x0 = -w / 2 + (i / bumps) * w, x1 = -w / 2 + ((i + 1) / bumps) * w;
      const top = h * (0.7 + 0.3 * Math.sin((i + 0.5) / bumps * Math.PI));
      s.bezierCurveTo(x0, top * 0.9, x1, top * 1.1, x1, top * (i === bumps - 1 ? 0.2 : 0.75));
    }
    s.lineTo(w / 2, 0); s.closePath();
    return s;
  },
  rock(w, h) {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0); s.lineTo(-w * 0.45, h * 0.55); s.lineTo(-w * 0.2, h); s.lineTo(w * 0.25, h * 0.9); s.lineTo(w / 2, h * 0.4); s.lineTo(w * 0.48, 0); s.closePath();
    return s;
  },
  log(w, h) {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0); s.lineTo(w / 2 - h / 2, 0); s.absarc(w / 2 - h / 2, h / 2, h / 2, -Math.PI / 2, Math.PI / 2, false); s.lineTo(-w / 2, h); s.closePath();
    return s;
  },
  hay(w, h) {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0); s.bezierCurveTo(-w / 2, h * 1.2, w / 2, h * 1.2, w / 2, 0); s.closePath();
    return s;
  },
  cloud(w, h) {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, h * 0.2);
    s.bezierCurveTo(-w / 2, h * 0.8, -w * 0.2, h * 0.9, -w * 0.1, h * 0.75);
    s.bezierCurveTo(0, h * 1.15, w * 0.35, h * 1.05, w * 0.3, h * 0.7);
    s.bezierCurveTo(w * 0.55, h * 0.75, w * 0.55, h * 0.15, w * 0.3, h * 0.15);
    s.lineTo(-w * 0.3, h * 0.1);
    s.bezierCurveTo(-w * 0.45, h * 0.05, -w * 0.5, h * 0.15, -w / 2, h * 0.2);
    return s;
  },
  lily(w) {
    const s = new THREE.Shape();
    s.moveTo(0, 0); s.absarc(0, 0, w / 2, 0.35, Math.PI * 2 - 0.35, false); s.lineTo(0, 0);
    return s;
  },
  hill(w, h) {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0); s.bezierCurveTo(-w * 0.3, h * 1.3, w * 0.3, h * 1.3, w / 2, 0); s.closePath();
    return s;
  },
  roof(w, h, over = 0.15) {
    const s = new THREE.Shape();
    s.moveTo(-w / 2 - over, 0); s.lineTo(0, h); s.lineTo(w / 2 + over, 0); s.closePath();
    return s;
  },
  bird(s = 0.18) {
    const b = new THREE.Shape();
    b.moveTo(-s * 0.5, s * 0.1); b.bezierCurveTo(-s * 0.4, s * 0.55, s * 0.2, s * 0.6, s * 0.3, s * 0.35);
    b.lineTo(s * 0.55, s * 0.32); b.lineTo(s * 0.32, s * 0.22); b.bezierCurveTo(s * 0.3, -s * 0.05, -s * 0.2, -s * 0.05, -s * 0.5, s * 0.1);
    return b;
  },
  fox() {
    const s = new THREE.Shape();
    // sitting fox, side on: tail, body, head with ears, facing +x
    s.moveTo(-0.32, 0.02);
    s.bezierCurveTo(-0.52, 0.1, -0.5, 0.32, -0.34, 0.3); // tail
    s.bezierCurveTo(-0.24, 0.28, -0.2, 0.2, -0.14, 0.18);
    s.bezierCurveTo(-0.12, 0.4, 0.0, 0.5, 0.08, 0.52); // back up to the neck
    s.lineTo(0.06, 0.68); s.lineTo(0.13, 0.6); s.lineTo(0.2, 0.7); s.lineTo(0.22, 0.58); // ears
    s.lineTo(0.36, 0.5); s.lineTo(0.22, 0.44); // snout
    s.bezierCurveTo(0.18, 0.3, 0.16, 0.12, 0.12, 0.0);
    s.closePath();
    return s;
  },
  crescent(r = 0.25) {
    const s = new THREE.Shape();
    s.absarc(0, 0, r, Math.PI * 0.35, Math.PI * 1.65, false);
    s.absarc(r * 0.45, 0, r * 0.8, Math.PI * 1.55, Math.PI * 0.45, true);
    return s;
  },
  star(r = 0.08) {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i / 10) * Math.PI * 2, rr = i % 2 ? r * 0.45 : r; if (i) s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    s.closePath();
    return s;
  },
};

// A perched paper bird, about 40 cm beak to tail, side on (it faces east, or west):
// cream card with a dark outline so it reads against the roofs and the night page, a butter
// wing, a coral beak, and wire legs down to `pos` (its feet)
const BIRD_BODY = (() => {
  const b = new THREE.Shape();
  b.moveTo(-0.21, 0.17);
  b.lineTo(-0.1, 0.1);
  b.bezierCurveTo(-0.06, 0.03, 0.08, 0.03, 0.12, 0.09);
  b.bezierCurveTo(0.16, 0.13, 0.16, 0.2, 0.12, 0.235);
  b.bezierCurveTo(0.08, 0.275, 0.01, 0.265, -0.01, 0.205);
  b.bezierCurveTo(-0.06, 0.175, -0.12, 0.17, -0.21, 0.17);
  return b;
})();
export function paperBird(pos, east = true) {
  const g = new THREE.Group();
  g.position.set(...pos);
  g.rotation.y = east ? 0 : Math.PI;
  const part = (shp, color, z, depth, emissive) => {
    const o = new THREE.Mesh(cutGeometry(shp, depth), paper(color, emissive ? { emissive, emissiveIntensity: 0.18 } : {}));
    o.position.z = z; o.castShadow = true; g.add(o); return o;
  };
  part(BIRD_BODY, '#fff8ec', 0, 0.05);
  const rim = part(BIRD_BODY, '#3a2a3f', 0, 0.03);
  rim.scale.set(1.13, 1.13, 1); rim.position.set(0.02 * 0.13, -0.15 * 0.13, 0); // centered on the body
  const wing = new THREE.Shape(); wing.moveTo(-0.12, 0.16); wing.quadraticCurveTo(-0.02, 0.21, 0.07, 0.155); wing.quadraticCurveTo(-0.01, 0.09, -0.12, 0.16);
  const beak = new THREE.Shape(); beak.moveTo(0.14, 0.215); beak.lineTo(0.215, 0.195); beak.lineTo(0.14, 0.175); beak.closePath();
  part(beak, '#e0644f', 0, 0.03);
  for (const side of [-1, 1]) {
    part(wing, '#ffc94d', side * 0.03, 0.01);
    const eye = new THREE.Mesh(new THREE.CircleGeometry(0.016, 10), paper('#2b1f2a'));
    eye.position.set(0.095, 0.21, side * 0.0265); if (side < 0) eye.rotation.y = Math.PI; g.add(eye);
  }
  for (const lx of [-0.015, 0.035]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.07, 0.01), paper('#3a2a3f')); leg.position.set(lx, 0.035, 0); g.add(leg); }
  return g;
}

export function buildWorld() {
  const root = new THREE.Group();
  const interactables = [];
  const m = { flaps: {}, windows: [], flags: [], birds: [], steps: [], lamps: [] }; // named things client.js changes
  const anchors = {}; // where items sit: place -> [{ pos, rot }, ...]

  const add = (o, parent = root) => { parent.add(o); return o; };
  const shade = (o) => { o.castShadow = o.receiveShadow = true; return o; };
  const box = (min, max, color, { collider = true, parent = root, shadow = true } = {}) => add(boxBetween(min, max, typeof color === 'string' ? paper(color) : color, { collider, shadow }), parent);
  const deco = (min, max, color, opts = {}) => box(min, max, color, { ...opts, collider: false });
  const blocker = (min, max) => add(boxBetween(min, max, HIDDEN, { collider: true, shadow: false }));
  // solid, but unseen and never in the crosshair's way
  const stop = (min, max) => { const o = blocker(min, max); o.raycast = () => {}; return o; };
  const FACE = { s: [0, 0, 0], n: [0, Math.PI, 0], e: [0, Math.PI / 2, 0], w: [0, -Math.PI / 2, 0], up: [-Math.PI / 2, 0, 0] };
  const place = (o, pos, face = 's', parent = root) => { o.position.set(...pos); o.rotation.set(...(Array.isArray(face) ? face : FACE[face])); return add(o, parent); };
  const cut = (shp, color, pos, face = 's', { depth = 0.025, parent = root, emissive } = {}) => {
    const mat = emissive ? paper(color, { emissive, emissiveIntensity: 0.8 }) : paper(color);
    return shade(place(new THREE.Mesh(cutGeometry(shp, depth), mat), pos, face, parent));
  };
  // A picture drawn on a canvas (px per meter), on lit paper
  const sheet = (w, h, pos, face, draw, { ppm = 400, parent = root, transparent = false, lit = true } = {}) => {
    const tex = drawing(Math.round(w * ppm), Math.round(h * ppm), draw);
    const mat = lit ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, transparent, alphaTest: transparent ? 0.05 : 0 })
      : new THREE.MeshBasicMaterial({ map: tex, transparent, toneMapped: false });
    const p = place(new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat), pos, face, parent);
    p.receiveShadow = true;
    p.userData.tex = tex;
    return p;
  };
  const touch = (obj, id, extra) => { interactive(obj, id, extra); interactables.push(obj); return obj; };
  const same = (obj, of) => { const { id, collider, tex, ...extra } = of.userData; return touch(obj, id, extra); };
  const anchor = (name, pos, rot = [0, 0, 0]) => { (anchors[name] ??= []).push({ pos, rot }); };

  // ---------- The book: pages for floors, its edges for walls ----------
  box([-7.2, -0.2, 2], [7.2, 0, 8.2], '#c4e0a4'); // the meadow page
  box([-7.2, -0.2, -4], [7.2, 0, 2], COL.cream); // the village page
  // the gutter: a crease down the middle of every page
  for (const [z0, z1] of [[2, 8], [-4, 2]]) deco([-0.015, 0, z0], [0.015, 0.014, z1], '#e3d2b6', { shadow: false });
  // village cobbles: soft rounded paper stones
  {
    const g = new THREE.CircleGeometry(0.16, 10);
    const stones = new THREE.InstancedMesh(g, paper('#efe2cb'), 140);
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
    let s = 11;
    const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 140; i++) {
      const x = -6.5 + rnd() * 13, z = -1.9 + rnd() * 3.7;
      mtx.compose(new THREE.Vector3(x, 0.003 + i * 0.00004, z), q, new THREE.Vector3(1 + rnd() * 0.6, 1, 1));
      stones.setMatrixAt(i, mtx);
    }
    stones.receiveShadow = true;
    add(stones);
  }
  // the hilltop (spread 3), raised: its front is a green paper bank
  box([-7.2, 0, -8.2], [7.2, HILL_Y, -4], COL.hill);
  for (let i = 0; i < 7; i++) cut(SHAPES.hill(2.6, 0.5 + (i % 3) * 0.15), i % 2 ? COL.mintDark : COL.hill, [-6 + i * 2, HILL_Y - 0.25, -3.99 + (i % 2) * 0.015], 's', { depth: 0.02 });
  // the walls: the book's edges, stood up
  box([-7.4, 0, -8.2], [-7, 6, 8.2], COL.peach);
  box([7, 0, -8.2], [7.4, 6, 8.2], COL.peach);
  box([-7.2, 0, 8], [7.2, 5, 8.4], COL.cream); // the inside cover behind you
  box([-7.2, HILL_Y, -8.4], [7.2, 8, -8], COL.night); // the night-sky page
  // a sky band along the top of the side walls, with scalloped bunting
  for (const x of [-6.99, 6.99]) {
    const face = x < 0 ? 'e' : 'w';
    sheet(16.4, 0.5, [x, 4.6, 0], face, (g, w, h) => drawBunting(g, w, h, COL.mint), { transparent: true, ppm: 120 });
    sheet(16.4, 0.4, [x, 3.9, 0], face, (g, w, h) => drawBunting(g, w, h, COL.butter), { transparent: true, ppm: 120 });
  }
  sheet(14.2, 0.5, [0, 4.4, 7.99], 'n', (g, w, h) => drawBunting(g, w, h, COL.mint), { transparent: true, ppm: 120 });
  // the night sky, with the moon's dotted outline (client.js draws the moon in once it rises)
  m.sky = sheet(14.2, 6.0, [0, HILL_Y + 3.05, -7.99], 's', (g, w, h, o = {}) => drawSky(g, w, h, o), { ppm: 90, lit: false });
  // the cover: the book's title inside the back cover
  m.cover = sheet(5.0, 1.6, [0, 3.1, 7.99], 'n', (g, w, h) => {
    g.fillStyle = COL.cream; g.fillRect(0, 0, w, h);
    g.font = `800 ${h * 0.36}px "Fraunces", serif`; g.fillStyle = PAL.peach; g.textAlign = 'center';
    const fit = Math.min(1, (w * 0.9) / g.measureText('Fox and the Paper Moon').width);
    g.font = `800 ${h * 0.36 * fit}px "Fraunces", serif`;
    g.fillText('Fox and the Paper Moon', w / 2, h * 0.48);
    g.font = `${h * 0.2}px "Patrick Hand", cursive`; g.fillStyle = PAL.ink;
    g.fillText('a pop-up book', w / 2, h * 0.8, w * 0.9);
  }, { ppm: 160 });
  // side-wall hills (cut paper layered on the book's edges)
  for (const [x, face] of [[-6.98, 'e'], [6.98, 'w']]) {
    for (let i = 0; i < 4; i++) cut(SHAPES.hill(3.6, 1.2 + (i % 2) * 0.5), [COL.mint, COL.mintDark, '#b7dcc2', COL.hill][i], [x + (x < 0 ? 0.02 * i : -0.02 * i), 0, 7.0 - i * 1.6], face, { depth: 0.02 });
  }

  // ---------- Spread 1 · The Meadow ----------
  // the hedge between the meadow and the village, with the paper gate
  const hedge = (x0, x1) => {
    box([x0, 0, 1.85], [x1, 2.4, 2.15], COL.mintDark);
    let k = 0;
    for (let x = x0 + 0.35; x < x1 - 0.2; x += 0.7) cut(SHAPES.bush(0.9, 0.5), COL.hill, [x, 2.35, 2.165 + (k++ % 2) * 0.014], 's', { depth: 0.02 });
  };
  // (each hedge runs into its gate post, so their faces never share a plane)
  hedge(-7, GATE.x0 - 0.06);
  hedge(GATE.x1 + 0.06, 7);
  blocker([-7, 2.4, 1.85], [7, 6, 2.15]);
  box([GATE.x0 - 0.12, 0, 1.82], [GATE.x0, 2.55, 2.18], COL.wood);
  box([GATE.x1, 0, 1.82], [GATE.x1 + 0.12, 2.55, 2.18], COL.wood);
  deco([GATE.x0 - 0.12, 2.3, 1.95], [GATE.x1 + 0.12, 2.45, 2.05], COL.wood);
  m.gatePivot = add(new THREE.Group());
  m.gatePivot.position.set(GATE.x0, 0, 2);
  {
    const leaf = new THREE.Group();
    m.gatePivot.add(leaf);
    for (let i = 0; i < 6; i++) {
      const x = 0.1 + i * 0.22;
      const picket = new THREE.Shape(); picket.moveTo(-0.08, 0); picket.lineTo(0.08, 0); picket.lineTo(0.08, 1.7); picket.lineTo(0, 1.85); picket.lineTo(-0.08, 1.7); picket.closePath();
      cut(picket, COL.page, [x, 0.1, 0], 's', { parent: leaf, depth: 0.03 });
    }
    for (const y of [0.5, 1.35]) shade(place(new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.1, 0.04), paper(COL.wood)), [0.64, y, -0.03], 's', leaf));
    // the padlock on the village side, its keyhole showing faintly through the paper
    const lock = shade(place(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.04), paper(COL.butter)), [1.15, 1.05, -0.07], 's', leaf));
    m.lock = lock;
    m.keyhole = sheet(0.24, 0.16, [1.15, 1.05, 0.025], 's', (g, w, h, o = {}) => drawKeyhole(g, w, h, o), { ppm: 900, parent: leaf });
    touch(m.keyhole, 'gate');
    m.lockStamp = sheet(0.18, 0.22, [1.15, 1.0, -0.092], 'n', (g, w, h) => drawStamp(g, w, h, STAMPS[1]), { ppm: 600, parent: leaf, transparent: true });
    leaf.children.forEach((c) => { if (c.isMesh && c !== m.lockStamp && c !== m.keyhole) same(c, m.keyhole); });
    touch(m.lockStamp, 'stamp', { stamp: 1 });
  }
  // the leaf's own solid box, for when it stands open
  m.gateLeaf = boxBetween([0, 0.1, -0.05], [1.28, 1.9, 0.05], HIDDEN, { collider: false, shadow: false });
  m.gateLeaf.raycast = () => {};
  m.gatePivot.add(m.gateLeaf);
  m.gateBlock = blocker([GATE.x0, 0, 1.9], [GATE.x1, 2.4, 2.1]);
  anchor('gate-lock', [GATE.x0 + 1.15, 1.02, 1.9], [Math.PI / 2, 0, 0]);

  // The bookworm's note on a little stand where you arrive
  deco([-1.55, 0, 6.05], [-1.45, 1.0, 6.15], COL.wood);
  const letter = sheet(0.72, 0.95, [-1.5, 1.38, 6.15], [-0.25, 0, 0], drawLetter, { ppm: 700 });
  // pictures only show from the front: a sheet of card behind each one, so none vanish from the back
  const backing = (o, w, h, color = '#d9c4a2') => shade(place(new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, h + 0.04, 0.014), paper(color)), [0, 0, -0.013], 's', o));
  backing(letter, 0.72, 0.95);
  touch(letter, 'letter');
  stop([-1.8, 0, 6.03], [-1.2, 1.8, 6.24]);
  // the printed page, stood up on the west side of the meadow
  deco([-6.95, 0, 3.0], [-6.85, 2.9, 6.4], COL.cream);
  m.page1 = sheet(3.2, 2.6, [-6.84, 1.55, 4.7], 'e', (g, w, h) => drawPage(g, w, h, STORY.page1, { number: 1 }), { ppm: 260 });
  touch(m.page1, 'page', { page: 1 });

  // The six flaps: a cut-paper shape hinged along its top edge over a card with a creature on it
  const flapSpots = {
    bush: { pos: [-5.2, 0, 6.9], face: 'e', w: 1.1, h: 0.85, color: COL.mintDark },
    rock: { pos: [-3.6, 0, 3.1], face: 's', w: 0.9, h: 0.65, color: '#cfc6b8' },
    log: { pos: [-5.4, 0, 2.7], face: [0, Math.PI / 4, 0], w: 1.2, h: 0.5, color: COL.brown },
    lily: { pos: [3.5, 0.03, 5.2], face: 'up', w: 0.7, h: 0.7, color: '#6fb08f' },
    hay: { pos: [5.9, 0, 3.4], face: 'w', w: 1.1, h: 0.85, color: '#e8c36a' },
    cloud: { pos: [6.9, 2.35, 6.2], face: 'w', w: 1.4, h: 0.7, color: COL.page },
  };
  for (const f of FLAPS) {
    const spot = flapSpots[f.id];
    const g = new THREE.Group();
    place(g, spot.pos, spot.face);
    const flat = f.id === 'lily';
    // the card underneath (drawn upright in the group's plane; the lily's lies flat)
    const inside = sheet(spot.w * 0.92, spot.h * 0.92, [0, flat ? 0 : spot.h * 0.48, flat ? 0 : -0.03], 's', (gg, w, h) => drawFlapInside(gg, w, h, f.id), { ppm: 500, parent: g });
    if (flat) inside.rotation.set(0, 0, 0);
    touch(inside, 'flap', { flap: f.id });
    const pivot = new THREE.Group();
    pivot.position.set(0, flat ? spot.h / 2 : spot.h, 0.015);
    g.add(pivot);
    const shp = f.id === 'lily' ? SHAPES.lily(spot.w) : SHAPES[f.id](spot.w, spot.h);
    const flap = cut(shp, spot.color, [0, flat ? 0 : -spot.h, 0], 's', { parent: pivot, depth: 0.02 });
    if (flat) { flap.position.set(0, -spot.h / 2, 0.01); }
    same(flap, inside);
    m.flaps[f.id] = { pivot, flat, inside };
    inside.visible = false; // only once the flap lifts
    if (flat) g.rotation.set(-Math.PI / 2, 0, 0);
  }
  // the standing flaps' cards are solid (the creature under each stays put when its flap lifts)
  stop([-5.26, 0, 6.36], [-5.14, 0.78, 7.44]);
  stop([-4.03, 0, 3.05], [-3.17, 0.6, 3.17]);
  stop([5.84, 0, 2.86], [5.96, 0.78, 3.94]);
  for (const k of [-1, 0, 1]) stop([-5.4 + k * 0.28 - 0.15, 0, 2.7 - k * 0.28 - 0.15], [-5.4 + k * 0.28 + 0.15, 0.48, 2.7 - k * 0.28 + 0.15]);
  // the pond and its lily pads
  {
    const pond = shade(place(new THREE.Mesh(new THREE.CircleGeometry(1.35, 40), paper(COL.pond)), [3.6, 0.012, 5.3], 'up'));
    pond.scale.set(1.3, 1, 1);
    for (const [x, z, r] of [[4.4, 4.8, 0.25], [2.7, 5.9, 0.2], [4.8, 5.9, 0.22]]) cut(SHAPES.lily(r * 2), '#7fbf95', [x, 0.02, z], 'up', { depth: 0.01 });
  }
  // the sun on strings, and a little windmill
  {
    const sun = cut(new THREE.Shape().absarc(0, 0, 0.55, 0, Math.PI * 2, false), COL.butter, [-3.2, 3.6, 3.0], 's', { depth: 0.03, emissive: '#ffb347' });
    m.sun = sun;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const ray = new THREE.Shape(); ray.moveTo(-0.07, 0); ray.lineTo(0.07, 0); ray.lineTo(0, 0.25); ray.closePath();
      const r = cut(ray, COL.butter, [Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0], [0, 0, a - Math.PI / 2], { parent: sun, depth: 0.02 });
      r.castShadow = false;
    }
    for (const x of [-3.5, -2.9]) deco([x, 4.1, 2.965], [x + 0.01, 6, 2.975], '#c9b79c', { shadow: false });
  }
  // the picnic: a gingham blanket and the basket with its three-dial lock
  {
    const blanket = sheet(1.6, 1.2, [1.8, 0.006, 4.4], 'up', (g, w, h) => {
      g.fillStyle = '#fff4ec'; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(217,87,74,0.45)';
      for (let x = 0; x < w; x += 40) g.fillRect(x, 0, 20, h);
      for (let y = 0; y < h; y += 40) g.fillRect(0, y, w, 20);
    }, { ppm: 200 });
    blanket.receiveShadow = true;
    const basket = box([1.5, 0, 3.95], [2.1, 0.34, 4.35], '#c99a5b');
    for (let y = 0.06; y < 0.34; y += 0.08) deco([1.49, y, 3.94], [2.11, y + 0.02, 4.36], '#a97c45', { shadow: false });
    touch(basket, 'basket');
    m.basketLid = add(new THREE.Group());
    m.basketLid.position.set(1.8, 0.34, 3.95);
    const lid = shade(place(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.03, 0.42), paper('#b5844b')), [0, 0.015, 0.2], 's', m.basketLid));
    same(lid, basket);
    m.basketStamp = sheet(0.16, 0.2, [0, -0.003, 0.2], [Math.PI / 2, 0, 0], (g, w, h) => drawStamp(g, w, h, STAMPS[0]), { ppm: 600, parent: m.basketLid, transparent: true });
    touch(m.basketStamp, 'stamp', { stamp: 0 });
    // the handle and the dial lock
    const handle = shade(place(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.02, 6, 20, Math.PI), paper('#a97c45')), [0, 0.03, 0.2], 's', m.basketLid));
    same(handle, basket);
    const dials = sheet(0.3, 0.12, [1.8, 0.2, 4.372], 's', (g, w, h) => {
      g.fillStyle = PAL.paper; g.fillRect(0, 0, w, h);
      g.fillStyle = PAL.ink; g.font = `800 ${h * 0.6}px "Fraunces", serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let i = 0; i < 3; i++) { g.strokeStyle = PAL.ink; g.lineWidth = 3; g.strokeRect(w * (0.06 + i * 0.32), h * 0.1, w * 0.24, h * 0.8); g.fillText('?', w * (0.18 + i * 0.32), h * 0.55); }
    }, { ppm: 800 });
    same(dials, basket);
    const tag = sheet(0.32, 0.16, [2.18, 0.2, 4.2], [0, 0.6, 0.15], (g, w, h) => drawLabel(g, w, h, STORY.basketTag, { bg: '#fffaf0', size: h * 0.22 }), { ppm: 700 });
    same(tag, basket);
    anchor('basket', [1.8, 0.37, 4.15], [0, 0.4, 0]);
  }
  // the punch-out card, pinned to the hedge
  {
    m.card = sheet(0.9, 1.1, [3.6, 1.25, 2.17], 's', (g, w, h, o = {}) => drawCard(g, w, h, o), { ppm: 500 });
    touch(m.card, 'card');
    for (const x of [3.22, 3.98]) shade(place(new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), paper(COL.coral)), [x, 1.76, 2.19]));
    const ledge = box([3.2, 0.55, 2.15], [4.0, 0.6, 2.4], COL.wood);
    same(ledge, m.card);
    anchor('card', [3.45, 0.61, 2.28], [0, 0.3, 0]);
  }
  // the bookworm in the meadow (hints)
  const worm = (pos, rotY = 0) => {
    const g = new THREE.Group();
    place(g, pos, [0, rotY, 0]);
    const bookCol = [COL.coral, COL.mintDark, '#5b8fc9'][interactables.filter((o) => o.userData.id === 'worm').length % 3];
    const book = shade(place(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.38), paper(bookCol)), [0, 0.06, 0], 's', g));
    touch(book, 'worm');
    for (let i = 0; i < 5; i++) {
      const seg = shade(place(new THREE.Mesh(new THREE.SphereGeometry(0.07 - i * 0.004, 10, 8), paper(i ? '#9fd18b' : '#b6e09f')), [0, 0.18 + Math.sin(i * 0.9) * 0.05 + i * 0.07, -i * 0.03], 's', g));
      same(seg, book);
      if (!i) for (const s of [-1, 1]) place(new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 4), paper(COL.ink)), [s * 0.03, 0.2, 0.06], 's', g); // the bookworm's eyes (on the worm, not at the origin)
    }
    const glasses = shade(place(new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.006, 4, 12), paper(COL.ink)), [-0.03, 0.2, 0.065], 's', g));
    glasses.castShadow = false;
    const label = sheet(0.5, 0.12, [0, 0.62, 0], 's', (gg, w, h) => drawLabel(gg, w, h, 'ASK THE BOOKWORM', { color: PAL.coral, size: h * 0.55 }), { ppm: 500, parent: g, transparent: true });
    label.userData.billboard = true;
    same(label, book);
    return g;
  };
  worm([-2.8, 0, 7.2], 0.3);

  // ---------- Spread 2 · The Village ----------
  // the printed page 2 and the Village News, either side of the path in from the gate
  {
    const board = (x, draw, id, w = 1.3, h = 1.5) => {
      deco([x - 0.05, 0, 0.18], [x + 0.05, 2.2, 0.26], COL.wood);
      const s = sheet(w, h, [x, 1.4, 0.28], 's', draw, { ppm: 360 });
      backing(s, w, h);
      touch(s, id);
      deco([x - w / 2 - 0.04, 2.15, 0.22], [x + w / 2 + 0.04, 2.25, 0.32], COL.roof);
      stop([x - w / 2, 0, 0.19], [x + w / 2, 2.25, 0.31]);
      return s;
    };
    m.news = board(-2.3, drawNews, 'news', 1.45, 1.6);
    m.page2 = board(2.3, (g, w, h) => drawPage(g, w, h, ['Fox and the Paper Moon', ...STORY.page2], { number: 3 }), 'page', 1.3, 1.4);
    m.page2.userData.page = 2;
    // the mailbag on its stand by the gate
    deco([-0.95, 0, 0.55], [-0.88, 1.3, 0.62], COL.wood);
    const bag = shade(place(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.42, 14), paper('#b3483c')), [-0.92, 0.95, 0.78]));
    touch(bag, 'post-bag');
    stop([-1.1, 0, 0.55], [-0.74, 1.18, 0.97]);
    const flapTop = shade(place(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.02, 0.3), paper('#8f3a30')), [-0.92, 1.17, 0.78]));
    same(flapTop, bag);
    const bagLabel = sheet(0.34, 0.1, [-0.92, 0.95, 0.985], 's', (g, w, h) => drawLabel(g, w, h, 'POST', { color: '#fff8ec', size: h * 0.7 }), { ppm: 600, transparent: true });
    same(bagLabel, bag);
    // the letters stand up out of the bag (taking one opens a list: client.js)
    for (let i = 0; i < 4; i++) anchor('post-bag', [-0.98 + i * 0.04, 1.2, 0.72 + i * 0.04], [Math.PI / 2 - 0.2, 0.25 - i * 0.17, 0]);
  }
  // the four houses
  HOUSES.forEach((house, i) => {
    const x = HOUSE_X[i], z0 = HOUSE_Z.back, z1 = HOUSE_Z.front;
    const w = 2.0, wallH = 2.3;
    const wallCol = ['#fbe3d6', '#fff3d6', '#e3eef8', '#e6f3e4'][i];
    box([x - w / 2, 0, z0], [x + w / 2, wallH, z1], wallCol);
    // the roof: a gable end of wall-colored card front and back, and one folded sheet of roof
    // card over the top, all closed (no gaps under the eaves or along the ridge)
    const roofH = 0.9, over = 0.18, T = 0.06, eaveZ = 0.12;
    const gableShape = new THREE.Shape(); gableShape.moveTo(-w / 2, 0); gableShape.lineTo(0, roofH); gableShape.lineTo(w / 2, 0); gableShape.closePath();
    const gable = new THREE.ExtrudeGeometry(gableShape, { depth: z1 - z0, bevelEnabled: false });
    shade(place(new THREE.Mesh(gable, paper(wallCol)), [x, wallH, z0], 's'));
    stop([x - w / 2, wallH, z0], [x + w / 2, wallH + 1, z1]);
    const X = w / 2 + over, yE = -roofH * over / (w / 2); // the eaves, below the top of the wall
    const sheetShape = new THREE.Shape();
    sheetShape.moveTo(-X, yE); sheetShape.lineTo(0, roofH); sheetShape.lineTo(X, yE);
    sheetShape.lineTo(X, yE + T); sheetShape.lineTo(0, roofH + T * 1.25); sheetShape.lineTo(-X, yE + T); sheetShape.closePath();
    const roofGeo = new THREE.ExtrudeGeometry(sheetShape, { depth: z1 - z0 + 2 * eaveZ, bevelEnabled: false });
    shade(place(new THREE.Mesh(roofGeo, paper(COL.roof)), [x, wallH, z0 - eaveZ], 's'));
    // a darker paper trim along the front edge of the roof
    const trim = new THREE.Shape();
    trim.moveTo(-X, yE); trim.lineTo(0, roofH); trim.lineTo(X, yE); trim.lineTo(X, yE + T); trim.lineTo(0, roofH + T * 1.25); trim.lineTo(-X, yE + T); trim.closePath();
    cut(trim, '#a9533f', [x, wallH, z1 + eaveZ + 0.008], 's', { depth: 0.016 }).scale.set(1.002, 1, 1);
    // the height of the top of the roof, a distance dx from the ridge
    const roofTop = (dx) => wallH + roofH * (1 - Math.abs(dx) / (w / 2)) + T * (1 + 0.25 * (1 - Math.abs(dx) / X));
    // the door, in its color
    const door = shade(place(new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.35, 0.04), paper(house.doorColor)), [x - 0.35, 0.68, z1 + 0.02]));
    shade(place(new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), paper(COL.butter)), [x - 0.12, 0.7, z1 + 0.05]));
    touch(door, 'house', { house: house.n });
    // windows: square ones, or a round one; they light up once the mail is delivered
    const winMat = () => new THREE.MeshStandardMaterial({ color: '#7d8fb0', roughness: 0.9, emissive: '#ffcf7a', emissiveIntensity: 0 });
    const win = (geo, pos) => { const wm = place(new THREE.Mesh(geo, winMat()), pos); same(wm, door); m.windows.push({ mesh: wm, house: house.n }); return wm; };
    if (house.feature === 'a round window') win(new THREE.CircleGeometry(0.3, 28), [x + 0.45, 1.45, z1 + 0.012]);
    else win(new THREE.PlaneGeometry(0.5, 0.5), [x + 0.45, 1.45, z1 + 0.012]);
    if (house.feature === 'square windows') win(new THREE.PlaneGeometry(0.34, 0.34), [x - 0.35, 1.85, z1 + 0.012]);
    // chimneys and the flower box
    const zc = (z0 + z1) / 2;
    const chimney = (cx, cz = zc) => box([cx - 0.14, wallH + 0.25, cz - 0.15], [cx + 0.14, roofTop(0) + 0.38, cz + 0.15], '#b86450', { collider: false });
    if (house.feature === 'two chimneys') { chimney(x - 0.45); chimney(x + 0.5); }
    if (i === 2) chimney(x, zc + 0.1); // on the ridge: a bird sits behind it
    if (house.feature === 'a flower box') {
      // a paper flower box under the window (no weathervane: a bird on a stick read as one more bird)
      deco([x + 0.17, 1.06, z1], [x + 0.73, 1.18, z1 + 0.14], '#9a6a44');
      ['#e86a8a', '#f2c14e', '#ffffff', '#e86a8a', '#b48ad8'].forEach((c, k) => shade(place(new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), paper(c)), [x + 0.23 + k * 0.11, 1.23, z1 + 0.07])));
    }
    // birds on the roof (the ones that count): perched along the ridge and the eaves' front
    // edge, where they stand out against the sky from the lane. [dx, z, facing east?]
    const spots = [
      [[0, z1 - 0.15, false], [-0.62, z1 + 0.02, true]],
      [[0.02, z1 - 0.2, true]],
      [[0, z1 - 0.1, true], [0.64, z1 + 0.02, false], [0.16, zc - 0.32, true]], // the last one half hidden behind the chimney
      [[0, z1 - 0.15, false], [0.6, z1 + 0.02, true]],
    ][i];
    for (const [dx, bz, east] of spots) m.birds.push(add(paperBird([x + dx, roofTop(dx) - 0.01, bz], east)));
    // the letterbox on its post, with a flag that goes up when its letter arrives
    const lx = x + 0.55, lz = -1.4;
    deco([lx - 0.03, 0, lz - 0.03], [lx + 0.03, 1.0, lz + 0.03], COL.wood);
    const lb = shade(place(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.36), paper(house.doorColor)), [lx, 1.12, lz]));
    touch(lb, 'letterbox', { house: house.n });
    stop([lx - 0.12, 0, lz - 0.17], [lx + 0.12, 1.24, lz + 0.17]);
    const slot = place(new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.025), paper(COL.ink)), [lx, 1.16, lz + 0.182]);
    same(slot, lb);
    const flag = new THREE.Group();
    flag.position.set(lx + 0.14, 1.04, lz);
    add(flag);
    shade(place(new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.24, 0.02), paper(COL.coral)), [0, 0.12, 0], 's', flag));
    shade(place(new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.08, 0.12), paper(COL.coral)), [0, 0.2, 0.06], 's', flag));
    flag.rotation.x = Math.PI / 2;
    m.flags.push(flag);
    if (house.n === 3) anchor('letterbox-3', [lx, 1.27, lz + 0.05], [0.2, 0, Math.PI / 2]);
    // a neighbor in the window, popped up when the mail is in
    const pop = new THREE.Group();
    pop.position.set(x + 0.45, 1.2, z1 + 0.02); // just in front of the window glass
    add(pop);
    const headCol = ['#e3b089', '#f0c7a0', '#9a8574', '#e8c39e'][i];
    shade(place(new THREE.Mesh(new THREE.CircleGeometry(0.14, 18), paper(headCol)), [0, 0.2, 0], 's', pop));
    if (i === 2) for (const s of [-1, 1]) shade(place(new THREE.Mesh(new THREE.CircleGeometry(0.045, 12), paper('#fff8ec')), [s * 0.055, 0.22, 0.003], 's', pop));
    pop.visible = false;
    m[`neighbor${house.n}`] = pop;
  });
  // the washing line, with two birds that sit on it (not on a roof)
  {
    const LZ = 1.45;
    for (const x of [-6.3, -4.9]) box([x - 0.03, 0, LZ - 0.03], [x + 0.03, 2.1, LZ + 0.03], COL.wood);
    const rope = add(new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1.4, 4), paper(COL.page)));
    rope.position.set(-5.6, 2.02, LZ); rope.rotation.z = Math.PI / 2;
    for (const [x, c] of [[-6.0, COL.peach], [-5.5, COL.mint], [-5.15, COL.butter]]) shade(place(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.01), paper(c)), [x, 1.84, LZ]));
    for (const [x, east] of [[-5.85, true], [-5.3, false]]) add(paperBird([x, 2.025, LZ], east));
  }
  // the clock tower: a volvelle clock, stars cut through its top, a door that opens at moonrise
  {
    const { x0, x1, z0, z1, h } = TOWER;
    const cx = (x0 + x1) / 2;
    const col = '#f4dcc0';
    // (the walls butt up against each other: overlapping boxes would flicker at the corners)
    box([x0, 0, z0], [x1, h, z0 + 0.12], col);
    box([x0, 0, z0 + 0.12], [x0 + 0.12, h, z1], col);
    box([x1 - 0.12, 0, z0 + 0.12], [x1, h, z1], col);
    box([x0 + 0.12, 0, z1 - 0.12], [cx - 0.45, h, z1], col);
    box([cx + 0.45, 0, z1 - 0.12], [x1 - 0.12, h, z1], col);
    box([cx - 0.45, 1.9, z1 - 0.12], [cx + 0.45, h, z1], col);
    // the pointed roof: a whole folded prism over the tower (front to back), with a trim on its front
    cut(SHAPES.roof(x1 - x0, 1.0, 0.1), COL.roof, [cx, h + 0.02, (z0 + z1) / 2], 's', { depth: z1 - z0 + 0.1 });
    cut(SHAPES.roof(x1 - x0, 1.0, 0.1), '#a9533f', [cx, h + 0.02, z1 + 0.066], 's', { depth: 0.03 }).scale.set(1.01, 1.01, 1);
    box([x0 - 0.05, h, z0 - 0.04], [x1 + 0.05, h + 0.06, z1 + 0.04], COL.roof, { collider: false });
    // the stars: four through the front, two through the west side, glowing from inside
    const starAt = (pos, face) => cut(SHAPES.star(0.09), '#fff1b8', pos, face, { depth: 0.005, emissive: '#ffd166' });
    const front = z1 + 0.012;
    for (const [sx, sy] of [[-0.45, 4.55], [-0.15, 4.85], [0.18, 4.6], [0.48, 4.88]]) starAt([cx + sx, sy, front], 's');
    for (const [sz, sy] of [[-3.4, 4.7], [-2.75, 4.5]]) starAt([x0 - 0.012, sy, sz], 'w');
    void TOWER_STARS;
    // the clock face (a volvelle: paper wheels you turn)
    m.clock = sheet(1.1, 1.1, [cx, 3.35, front + 0.01], 's', (g, w, hh, o = {}) => drawClock(g, w, hh, o), { ppm: 400, transparent: true });
    touch(m.clock, 'clock');
    // the door
    m.towerDoor = add(new THREE.Group());
    m.towerDoor.position.set(cx - 0.45, 0, z1 - 0.06);
    const door = shade(place(new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.9, 0.05), paper('#b86450')), [0.45, 0.95, 0], 's', m.towerDoor));
    touch(door, 'tower-door');
    m.towerLeaf = door;
    m.towerBlock = blocker([cx - 0.45, 0, z1 - 0.12], [cx + 0.45, 1.9, z1]);
    // inside: a shelf with what Hoot left, and the last gold stamp
    box([x0 + 0.12, 1.0, z0 + 0.12], [x1 - 0.12, 1.05, z0 + 0.6], COL.wood);
    const towerStamp = sheet(0.2, 0.24, [cx, 1.5, z0 + 0.125], 's', (g, w, hh) => drawStamp(g, w, hh, STAMPS[3]), { ppm: 600, transparent: true });
    touch(towerStamp, 'stamp', { stamp: 3 });
    anchor('tower', [cx - 0.3, 1.07, z0 + 0.36], [0, 0.2, 0]);
    anchor('tower', [cx + 0.3, 1.07, z0 + 0.36], [0, -0.3, 0]);
    const lamp = new THREE.PointLight('#ffd89a', 0, 3.5);
    lamp.position.set(cx, 2.2, (z0 + z1) / 2);
    add(lamp);
    m.towerLamp = lamp;
    const lampTop = new THREE.PointLight('#ffe9b0', 2.2, 2.2);
    lampTop.position.set(cx, 4.7, (z0 + z1) / 2);
    add(lampTop);
  }
  // the pop-up stair: folded flat along the west wall until the tower strikes moonrise
  {
    const { x0, x1, zBottom, steps, run, rise } = STAIR;
    m.stairFlat = deco([x0, 0, zBottom - steps * run], [x1, 0.03, zBottom], '#f7e6cc', { shadow: false });
    for (let i = 0; i < steps; i++) {
      const zf = zBottom - i * run;
      const step = box([x0, 0, zf - run], [x1, (i + 1) * rise, zf], i % 2 ? '#f7e6cc' : '#f2d9b8');
      step.visible = false;
      m.steps.push(step);
    }
    m.stairTag = sheet(0.9, 0.22, [x1 + 0.01, 0.5, zBottom - 0.6], 'e', (g, w, h) => drawLabel(g, w, h, 'POP-UP STAIR · folded', { color: PAL.ink, size: h * 0.55 }), { ppm: 400, transparent: true });
    // the label stands on two little posts
    backing(m.stairTag, 0.9, 0.2);
    for (const s of [-1, 1]) shade(place(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.42, 0.014), paper(COL.wood)), [s * 0.36, -0.29, -0.028], 's', m.stairTag));
    touch(m.stairFlat, 'stair');
  }
  worm([4.9, 0, 0.9], -0.5);

  // ---------- Spread 3 · The Hilltop ----------
  {
    const Y = HILL_Y;
    // The folding table
    box([-2.2, Y, -6.3], [-0.8, Y + 0.78, -5.5], COL.wood);
    m.foldTable = box([-2.3, Y + 0.78, -6.4], [-0.7, Y + 0.82, -5.4], '#ecd1ab');
    touch(m.foldTable, 'fold-table');
    m.foldPaper = sheet(0.5, 0.5, [-1.5, Y + 0.825, -5.9], 'up', drawMoonPaper, { ppm: 400 });
    m.foldPaper.visible = false;
    same(m.foldPaper, m.foldTable);
    const sign = sheet(0.8, 0.2, [-1.5, Y + 0.6, -5.38], 's', (g, w, h) => drawLabel(g, w, h, 'FOLDING TABLE', { color: PAL.coral, size: h * 0.55 }), { ppm: 400, transparent: true });
    same(sign, m.foldTable);
    anchor('fold-table', [-1.5, Y + 0.84, -5.9], [0, 0, 0]);
    // the moon hook: a post with a string up into the sky, and the MOONRISE pull-tab
    box([1.2, Y, -7.0], [1.36, Y + 1.4, -6.84], COL.wood);
    const hook = shade(place(new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.01, 6, 12, Math.PI * 1.5), paper('#8a8f9a')), HOOK));
    touch(hook, 'hook');
    const hookPlate = shade(place(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.02), paper(COL.page)), [HOOK[0], HOOK[1] + 0.05, HOOK[2] - 0.02]));
    same(hookPlate, hook);
    m.string = add(new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1, 4), paper(COL.page)));
    const top = new THREE.Vector3(...SKY_MOON).add(new THREE.Vector3(0, -0.6, 0.05)), bottom = new THREE.Vector3(...HOOK);
    m.string.position.copy(top).add(bottom).multiplyScalar(0.5);
    m.string.scale.y = top.distanceTo(bottom);
    m.string.lookAt(top); m.string.rotateX(Math.PI / 2);
    m.string.raycast = () => {}; // never in the way of the crosshair (it runs right through the hook)
    m.tab = new THREE.Group();
    m.tab.position.set(1.28, Y + 0.85, -6.83);
    add(m.tab);
    const tab = shade(place(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.02), paper(COL.coral)), [0, 0, 0.03], 's', m.tab));
    touch(tab, 'tab');
    const tabLabel = sheet(0.32, 0.12, [0, 0, 0.042], 's', (g, w, h) => drawLabel(g, w, h, 'PULL · MOONRISE', { color: '#fff8ec', size: h * 0.45 }), { ppm: 600, parent: m.tab, transparent: true });
    same(tabLabel, tab);
    anchor('hook', [HOOK[0], HOOK[1] - 0.2, HOOK[2] + 0.06], [Math.PI / 2, 0, 0]);
    // the moon in the sky (once it has risen)
    m.skyMoon = cut(SHAPES.crescent(0.6), '#f4f1e6', [SKY_MOON[0], SKY_MOON[1], SKY_MOON[2] + 0.05], 's', { depth: 0.04, emissive: '#fff3c4' });
    m.skyMoon.visible = false;
    m.moonLight = new THREE.PointLight('#cfd8ff', 0, 14);
    m.moonLight.position.set(0, 5.5, -6.5);
    add(m.moonLight);
    // the last page on its lectern
    box([3.55, Y, -6.05], [4.05, Y + 1.0, -5.65], COL.wood);
    m.lastPage = sheet(0.9, 0.66, [3.8, Y + 1.28, -5.82], [-0.5, 0, 0], (g, w, h, o = {}) => drawLastPage(g, w, h, o), { ppm: 600 });
    backing(m.lastPage, 0.9, 0.66);
    stop([3.4, Y, -6.05], [4.2, Y + 1.5, -5.66]);
    touch(m.lastPage, 'last-page');
    // the fox's den: a paper burrow in a mound
    cut(SHAPES.hill(1.8, 1.0), COL.mintDark, [-4.6, Y, -7.0], 's', { depth: 0.6 });
    stop([-5.25, Y, -7.3], [-3.95, Y + 0.75, -6.71]);
    const hole = shade(place(new THREE.Mesh(new THREE.CircleGeometry(0.32, 20, 0, Math.PI), paper('#3b2c25')), [-4.6, Y + 0.01, -6.69]));
    touch(hole, 'den');
    // a tree, and little paper lamps along the edge of the hill
    cut(SHAPES.bush(1.4, 1.3), COL.hill, [5.6, Y + 1.3, -7.4], 's', { depth: 0.04 });
    box([5.55, Y, -7.45], [5.65, Y + 1.4, -7.35], COL.brown);
    stop([5.0, Y + 1.35, -7.45], [6.2, Y + 2.4, -7.33]);
    for (const x of [-5.8, -3, 0.2, 3.2, 5.8]) {
      const lamp = cut(new THREE.Shape().absarc(0, 0, 0.1, 0, Math.PI * 2, false), '#ffe1a8', [x, Y + 0.5, -4.15], 's', { depth: 0.12, emissive: '#ffb347' });
      m.lamps.push(lamp);
      deco([x - 0.01, Y, -4.16], [x + 0.01, Y + 0.42, -4.14], COL.ink, { shadow: false });
    }
    worm([-5.6, Y, -5.0], 0.8);
    // a rail along the hill's edge so nobody walks off by accident (open at the stair)
    blocker([STAIR.x1, Y, -4.02], [7, Y + 3.0, -3.98]).raycast = () => {}; // too high to jump: over it lie the roofs
  }

  // ---------- The fox ----------
  m.fox = new THREE.Group();
  add(m.fox);
  {
    const body = cut(SHAPES.fox(), COL.orange, [0, 0, 0], 's', { parent: m.fox, depth: 0.04 });
    body.scale.setScalar(1.3);
    const belly = new THREE.Shape(); belly.moveTo(0.16, 0.05); belly.bezierCurveTo(0.2, 0.2, 0.24, 0.35, 0.3, 0.46); belly.lineTo(0.22, 0.44); belly.bezierCurveTo(0.17, 0.3, 0.14, 0.15, 0.1, 0.03); belly.closePath();
    cut(belly, '#fff8ec', [0, 0, 0.025], 's', { parent: m.fox, depth: 0.01 }).scale.setScalar(1.3);
    const tip = new THREE.Shape(); tip.absarc(-0.44, 0.22, 0.07, 0, Math.PI * 2, false);
    cut(tip, '#fff8ec', [0, 0, 0.025], 's', { parent: m.fox, depth: 0.01 }).scale.setScalar(1.3);
    // an eye on each side of the cut-out, inside the head and part of the body (so it breathes
    // with her and never floats off on its own)
    for (const side of [1, -1]) {
      const eye = new THREE.Mesh(new THREE.CircleGeometry(0.017, 10), paper(COL.ink));
      eye.position.set(0.2, 0.545, side * 0.0215);
      if (side < 0) eye.rotation.y = Math.PI;
      eye.castShadow = false;
      body.add(eye);
    }
    m.foxBody = body;
    m.foxSolid = boxBetween([-0.42, 0, -0.07], [0.42, 0.8, 0.07], HIDDEN, { collider: false, shadow: false });
    m.foxSolid.raycast = () => {};
    m.fox.add(m.foxSolid);
    touch(body, 'fox');
  }

  return { root, interactables, m, anchors };
}

// ---------- Things you carry ----------
export function makeItem(id, { key = 1 } = {}) {
  const g = new THREE.Group();
  const part = (geo, color, pos, rot) => { const o = new THREE.Mesh(geo, paper(color)); o.position.set(...pos); if (rot) o.rotation.set(...rot); o.castShadow = true; g.add(o); return o; };
  const face = (w, h, draw, pos, rot = [-Math.PI / 2, 0, 0], ppm = 900) => {
    const tex = drawing(Math.round(w * ppm), Math.round(h * ppm), draw);
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, transparent: true, alphaTest: 0.05 }));
    o.position.set(...pos); o.rotation.set(...rot); g.add(o); o.userData.tex = tex; return o;
  };
  switch (id) {
    case 'scissors':
      for (const s of [-1, 1]) {
        part(new THREE.BoxGeometry(0.16, 0.006, 0.018), COL.silver, [0.03, 0.007 + s * 0.0035, 0], [0, s * 0.18, 0]);
        part(new THREE.TorusGeometry(0.03, 0.008, 6, 14), COL.coral, [-0.09, 0.008, s * 0.03], [Math.PI / 2, 0, 0]);
      }
      break;
    case 'paper-key': {
      const k = face(0.22, 0.08, (gg, w, h, n = key) => drawKey(gg, w, h, n), [0, 0.004, 0]);
      g.userData.keyFace = k;
      break;
    }
    case 'letter-thimble': case 'letter-bramble': case 'letter-hoot': case 'letter-wick': {
      part(new THREE.BoxGeometry(0.22, 0.008, 0.14), '#fff8ec', [0, 0.004, 0]);
      const seal = { 'letter-thimble': COL.coral, 'letter-bramble': COL.butter, 'letter-hoot': '#5b8fc9', 'letter-wick': COL.mintDark }[id];
      part(new THREE.CylinderGeometry(0.022, 0.022, 0.006, 12), seal, [0, 0.011, 0.02]);
      const to = { 'letter-thimble': 'Miss Thimble', 'letter-bramble': 'Mrs. Bramble', 'letter-hoot': 'Prof. Hoot', 'letter-wick': 'Mr. Wick' }[id];
      face(0.2, 0.06, (gg, w, h) => drawLabel(gg, w, h, to, { color: PAL.ink, size: h * 0.6 }), [0, 0.0125, -0.035], undefined, 800);
      break;
    }
    case 'hoot-reply':
      face(0.21, 0.27, drawReply, [0, 0.009, 0], undefined, 700);
      part(new THREE.BoxGeometry(0.22, 0.004, 0.28), '#f3ead9', [0, 0.002, 0]);
      break;
    case 'moon-paper':
      face(0.24, 0.24, drawMoonPaper, [0, 0.009, 0], undefined, 500);
      part(new THREE.BoxGeometry(0.25, 0.004, 0.25), COL.silver, [0, 0.002, 0]);
      break;
    case 'diagram':
      face(0.24, 0.32, drawDiagram, [0, 0.009, 0], undefined, 600);
      part(new THREE.BoxGeometry(0.25, 0.004, 0.33), COL.page, [0, 0.002, 0]);
      break;
    case 'moon': {
      const shp = SHAPES.crescent(0.14);
      const geo = cutGeometry(shp, 0.02);
      const o = new THREE.Mesh(geo, paper('#eef0f6', { emissive: '#fff3c4', emissiveIntensity: 0.25 }));
      o.rotation.set(-Math.PI / 2, 0, 0); o.position.y = 0.012; o.castShadow = true;
      g.add(o);
      break;
    }
  }
  const hit = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.3), HIDDEN);
  hit.position.y = 0.04;
  g.add(hit);
  return g;
}

export { shape, star };
