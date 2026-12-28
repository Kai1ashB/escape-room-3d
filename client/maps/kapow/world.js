// Kapow!'s places: a comic page lying flat in the sky. Six panels with thick ink borders (their
// walls), newsprint gutters between them (the streets), and off to the south the Quiet Zeppelin's
// gondola, hanging under its blimp. Everything is two-tone toon shading with ink outlines.
// Panels: 1 Marigold's clubhouse, 2 Fire Station No. 9 (the bell, the ladder truck), 3 the Pier
// Funfair (turnstile, trampoline, High Striker), 4 City Park (Kitbag's tree, the windmill),
// 5 Letty's Sound-Effects Shop, 6 the Mooring Mast (the elevator, its dial, Snoozebot).
// Units are meters; +x east, +z south, y up.
import * as THREE from 'three';
import { canvasTexture, shyPoints } from '../kit.js';
import { mergeStatic } from '../../merge-static.js';
import { shell } from '../pill-people.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  PAGE, BORDER, BORDER_H, PANELS, ENTRANCES, ZEP, TARGETS, SFX, MARIGOLD_HQ, TREE, LADDER_TOP, TRUCK_HOME, TURNSTILE, TRAMPOLINE,
  STRIKER, DECK_Y, LETTY, MUFFS_AT, ELEVATOR, DIAL, SNOOZEBOT_AT, POWERBOX, HUSH, TANK, LEVERS_AT, LEVER_COLORS, LEVER_HEX, WALL, CATALOG,
  OW_AT,
} from './data.js';
import {
  drawHalftone, drawGutter, drawSfx, drawSign, drawCaption, drawText, drawThought, drawStrip, drawCover, drawSkyWindow, drawDial, drawLocker,
  INK, PAPER, YELLOW, RED, BLUE, PINK, GREEN, ORANGE, PURPLE,
} from './textures.js';
import { FACADES, FACE_H, FACE_W, SCENES, drawFace, drawSkyline, furnish } from './streets.js';
import { ladderTruck } from './truck.js';
import { bow, hose } from '../shapes.js';

const ZEP_H = 3.2;
const TENT = [16.3, -6.2];
const repeat = (tex, x = 1, y = 1) => { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(x, y); return tex; };

// Where a sound effect shows when it's stuck on each thing (it always turns to face you)
export const STUCK_AT = {
  door: [-8.6, 2.85, -8.5],
  phone: [-15.5, 1.65, -11.6],
  bell: [0, 3.05, -12.1],
  windmill: [-10, 4.3, 6.0],
  cat: [-14.7, 4.05, 4.1],
  trampoline: [11, 1.3, -8],
  hydrant: [10.2, 1.45, 1.4],
  marigold: [2, 2.4, 28.8],
};

export function buildWorld() {
  const root = new THREE.Group();
  root.name = 'kapow';
  const interactables = [];
  const m = { items: {}, npcs: {}, levers: {}, strips: [] };
  const add = (o, parent = root) => { parent.add(o); return o; };
  const tag = (o, id, extra = {}) => {
    o.traverse((c) => { Object.assign(c.userData, { id, ...extra }); });
    interactables.push(o);
    return o;
  };
  const tex = canvasTexture;

  // ----- Toon materials and ink outlines -----
  const gradientMap = new THREE.DataTexture(new Uint8Array([110, 190, 255]), 3, 1, THREE.RedFormat);
  gradientMap.minFilter = gradientMap.magFilter = THREE.NearestFilter; gradientMap.needsUpdate = true;
  const toonCache = new Map();
  const toon = (color, o = {}) => {
    const key = o.map ? null : `${color}|${o.side ?? 0}`;
    if (key && toonCache.has(key)) return toonCache.get(key);
    const mat = new THREE.MeshToonMaterial({ color, gradientMap, ...o });
    if (key) toonCache.set(key, mat);
    return mat;
  };
  const INKMAT = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
  const inkFlat = new THREE.MeshBasicMaterial({ color: INK }), inkBoth = new THREE.MeshBasicMaterial({ color: INK, side: THREE.DoubleSide });
  const flatMat = (color) => new THREE.MeshBasicMaterial({ color });
  const invisible = new THREE.MeshBasicMaterial({ visible: false });
  // a black copy a little bigger, drawn inside out: the ink line round everything
  function ink(mesh, t = 0.025) {
    const geo = mesh.geometry;
    geo.computeBoundingBox();
    const s = new THREE.Vector3(); geo.boundingBox.getSize(s);
    const hull = new THREE.Mesh(geo, INKMAT);
    hull.scale.set((s.x + 2 * t) / Math.max(s.x, 1e-3), (s.y + 2 * t) / Math.max(s.y, 1e-3), (s.z + 2 * t) / Math.max(s.z, 1e-3));
    hull.userData.hull = true;
    mesh.add(hull);
    return mesh;
  }
  const at = (geo, mat, pos, rot, parent = root, line = 0.025) => {
    const o = new THREE.Mesh(geo, mat);
    o.position.set(...pos);
    if (rot) o.rotation.set(...rot);
    if (line) ink(o, line);
    return add(o, parent);
  };
  const box = (min, max, mat, { collider = true, line = 0.025, parent = root } = {}) => {
    const size = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
    const o = new THREE.Mesh(new THREE.BoxGeometry(...size), mat);
    o.position.set((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
    if (collider) o.userData.collider = true;
    if (line) ink(o, line);
    return add(o, parent);
  };
  const solid = (min, max) => box(min, max, invisible, { line: 0 }); // an unseen wall
  const plane = (w, h, mat, pos, rotY = 0, parent = root) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    o.position.set(...pos); o.rotation.y = rotY;
    return add(o, parent);
  };
  const pic = (w, h, draw, pos, rotY = 0, px = 512, { transparent = false, parent = root } = {}) => {
    const t = tex(px, Math.round((px * h) / w), draw);
    const mat = new THREE.MeshBasicMaterial({ map: t, transparent, side: transparent ? THREE.DoubleSide : THREE.FrontSide, depthWrite: !transparent });
    const mesh = plane(w, h, mat, pos, rotY, parent);
    mesh.userData.tex = t;
    return mesh;
  };
  const sign = (w, h, opts, pos, rotY = 0) => pic(w, h, (c, cw, ch) => drawSign(c, cw, ch, opts), pos, rotY, 512);
  // A slatted bench along z, its back to the west
  const parkBench = (x, z) => {
    const iron = toon('#4a5560'), wood = toon('#b9743f'), thin = { collider: false, line: 0.012 };
    solid([x - 0.25, 0, z - 0.8], [x + 0.25, 0.45, z + 0.8]); solid([x - 0.35, 0.45, z - 0.8], [x - 0.25, 0.9, z + 0.8]);
    for (const s of [-0.62, 0.62]) {
      box([x - 0.33, 0, z + s - 0.03], [x - 0.27, 0.9, z + s + 0.03], iron, thin);
      box([x + 0.15, 0, z + s - 0.03], [x + 0.21, 0.39, z + s + 0.03], iron, thin);
      box([x - 0.27, 0.32, z + s - 0.03], [x + 0.15, 0.39, z + s + 0.03], iron, thin);
    }
    for (const u of [-0.24, -0.075, 0.09]) box([x + u, 0.39, z - 0.8], [x + u + 0.15, 0.45, z + 0.8], wood, thin);
    for (const y of [0.55, 0.74]) box([x - 0.27, y, z - 0.8], [x - 0.23, y + 0.15, z + 0.8], wood, thin);
  };

  // ----- Light: a bright, flat comic-book day -----
  add(new THREE.HemisphereLight('#ffffff', '#ffe6b8', 1.35));
  const sun = add(new THREE.DirectionalLight('#ffffff', 1.5));
  sun.position.set(8, 14, 6);
  const sun2 = add(new THREE.DirectionalLight('#fff4dc', 0.5));
  sun2.position.set(-10, 6, -8);

  // ----- The page: white paper floating over the clouds -----
  const PW = PAGE.x1 - PAGE.x0, PD = PAGE.z1 - PAGE.z0;
  const paper = new THREE.Mesh(new THREE.BoxGeometry(PW, 0.4, PD), toon('#ffffff', { map: repeat(tex(256, 256, drawGutter), PW / 4, PD / 4) }));
  paper.position.set((PAGE.x0 + PAGE.x1) / 2, -0.2, (PAGE.z0 + PAGE.z1) / 2);
  ink(paper, 0.06);
  add(paper);
  // the page's edges keep you on it
  const ex = 0.5;
  solid([PAGE.x0 - ex, 0, PAGE.z0 - ex], [PAGE.x0, 4, PAGE.z1 + ex]);
  solid([PAGE.x1, 0, PAGE.z0 - ex], [PAGE.x1 + ex, 4, PAGE.z1 + ex]);
  solid([PAGE.x0, 0, PAGE.z0 - ex], [PAGE.x1, 4, PAGE.z0]);
  solid([PAGE.x0, 0, PAGE.z1], [PAGE.x1, 4, PAGE.z1 + ex]);
  // a thin ink line all round, like a printed page's trim
  for (const [a, b] of [[[PAGE.x0, 0, PAGE.z0], [PAGE.x1, 0.03, PAGE.z0 + 0.12]], [[PAGE.x0, 0, PAGE.z1 - 0.12], [PAGE.x1, 0.03, PAGE.z1]], [[PAGE.x0, 0, PAGE.z0], [PAGE.x0 + 0.12, 0.03, PAGE.z1]], [[PAGE.x1 - 0.12, 0, PAGE.z0], [PAGE.x1, 0.03, PAGE.z1]]]) box(a, b, inkFlat, { collider: false, line: 0 });
  // the street names, printed in the gutters
  const gutterWord = (text, pos, rotZ = 0) => {
    const g = pic(3.6, 0.8, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(17,17,17,0.55)'; c.font = `${h * 0.62}px Bangers, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, h / 2); }, pos, 0, 512, { transparent: true });
    g.rotation.set(-Math.PI / 2, 0, rotZ);
  };
  gutterWord('PANEL STREET', [0, 0.012, -2.5]);
  gutterWord('GUTTER LANE', [-6.5, 0.012, 3.6], Math.PI / 2);
  gutterWord('GUTTER LANE', [6.5, 0.012, 3.6], Math.PI / 2);
  gutterWord('ZEPPELIN VIEW', [0, 0.012, 10.12]); // (below the windmill's cable)

  solid([PAGE.x0 - 2, -0.5, PAGE.z0 - 2], [PAGE.x1 + 2, 0, ZEP.z1 + 2]); // the solid floor underfoot

  // ----- The panels: colored floors, ink borders, painted backdrops inside -----
  const STYLE = {
    hq: { floor: ['#ffb35c', 'rgba(140,60,0,0.18)'], wall: ['#ffe28a', 'rgba(255,140,0,0.35)'] },
    fire: { floor: ['#c9ced6', 'rgba(0,0,0,0.12)'], wall: ['#ff7a6b', 'rgba(140,0,0,0.25)'] },
    fair: { floor: ['#b28cff', 'rgba(60,0,140,0.2)'], wall: ['#8fd8ff', 'rgba(255,255,255,0.5)'] },
    park: { floor: ['#7fdc7a', 'rgba(0,90,0,0.2)'], wall: ['#a8e4ff', 'rgba(255,255,255,0.55)'] },
    shop: { floor: ['#ffd1e0', 'rgba(220,40,110,0.2)'], wall: ['#ff8fa3', 'rgba(255,255,255,0.4)'] },
    mast: { floor: ['#d8d0b8', 'rgba(80,60,0,0.15)'], wall: ['#9ad8ff', 'rgba(47,128,255,0.25)'] },
  };
  const backdrop = {}; // per panel: the scene painted inside, and the building front outside
  for (const [k, b] of Object.entries(PANELS)) {
    const st = STYLE[k];
    const w = b.x1 - b.x0, d = b.z1 - b.z0;
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), toon('#ffffff', { map: repeat(tex(256, 256, (c, cw, ch) => drawHalftone(c, cw, ch, { base: st.floor[0], dot: st.floor[1], spacing: 32, r: 5 })), w / 2, d / 2), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    fl.rotation.x = -Math.PI / 2; fl.position.set((b.x0 + b.x1) / 2, 0.01, (b.z0 + b.z1) / 2);
    add(fl);
    const face = (list) => new THREE.MeshBasicMaterial({ map: repeat(tex(1024, 751, drawFace(list, k))) });
    backdrop[k] = { in: face(SCENES), out: face(FACADES) };
  }
  // One border of a panel (side n/s/e/w), with its entrance gap: a black wall, painted inside
  function border(k, side) {
    const b = PANELS[k];
    const e = ENTRANCES[k].side === side ? ENTRANCES[k] : null;
    const alongX = side === 'n' || side === 's';
    const fixed = { n: b.z0, s: b.z1, w: b.x0, e: b.x1 }[side];
    const lo = alongX ? b.x0 - BORDER / 2 : b.z0 - BORDER / 2, hi = alongX ? b.x1 + BORDER / 2 : b.z1 + BORDER / 2;
    const inward = { n: 1, s: -1, w: 1, e: -1 }[side];
    const runs = e ? [[lo, e.a], [e.b, hi]] : [[lo, hi]];
    for (const [p, q] of runs) {
      if (q - p < 0.01) continue;
      if (alongX) box([p, 0, fixed - BORDER / 2], [q, BORDER_H, fixed + BORDER / 2], inkFlat, { line: 0 });
      else box([fixed - BORDER / 2, 0, p], [fixed + BORDER / 2, BORDER_H, q], inkFlat, { line: 0 });
      // the scene on the inside face and the building front on the street side (a strip of ink left above both)
      const paint = (a0, a1, mat, out) => {
        const len = a1 - a0; if (len < 0.05) return;
        const n = len < 3 ? len / FACE_W : Math.max(1, Math.round(len / FACE_W)), geo = new THREE.PlaneGeometry(len, FACE_H), uv = geo.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * n);
        const face = new THREE.Mesh(geo, mat), away = out ? -inward : inward, off = fixed + away * (BORDER / 2 + 0.01);
        if (alongX) { face.position.set((a0 + a1) / 2, FACE_H / 2, off); face.rotation.y = away > 0 ? 0 : Math.PI; } else { face.position.set(off, FACE_H / 2, (a0 + a1) / 2); face.rotation.y = away > 0 ? Math.PI / 2 : -Math.PI / 2; }
        add(face);
      };
      paint(Math.max(p, (alongX ? b.x0 : b.z0) + BORDER / 2), Math.min(q, (alongX ? b.x1 : b.z1) - BORDER / 2), backdrop[k].in, false);
      paint(p + 0.05, q - 0.05, backdrop[k].out, true);
    }
  }
  for (const k of Object.keys(PANELS)) for (const s of ['n', 's', 'e', 'w']) border(k, s);
  // a caption box at the top of each panel's back wall: its number and name
  const CAPTIONS = { hq: '1 · MARIGOLD\'S CLUBHOUSE', fire: '2 · FIRE STATION NO. 9', fair: '3 · THE PIER FUNFAIR', park: '4 · CITY PARK', shop: '5 · LETTY\'S SOUND-EFFECTS SHOP', mast: '6 · THE MOORING MAST' };
  for (const [k, b] of Object.entries(PANELS)) {
    const cx = k === 'mast' ? b.x1 - 2.05 : b.x0 + 2.05;
    pic(3.7, 0.62, (c, w, h) => drawCaption(c, w, h, { text: CAPTIONS[k] }), [cx, BORDER_H - 0.55, b.z0 + BORDER / 2 + 0.03], 0, 1024);
  }

  // ----- Panel 1: Marigold's clubhouse -----
  {
    // the door in the east border: it swings in when it CREAKs (m.door, a hinge)
    const e = ENTRANCES.hq;
    const hinge = add(new THREE.Group());
    hinge.position.set(PANELS.hq.x1, 0, e.a);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.4, e.b - e.a - 0.04), toon('#c8402e'));
    leaf.position.set(0, 1.2, (e.b - e.a) / 2); leaf.userData.collider = true; ink(leaf, 0.03);
    hinge.add(leaf);
    for (const sx of [-1, 1]) at(new THREE.SphereGeometry(0.07, 12, 8), toon(YELLOW), [sx * 0.1, 1.1, e.b - e.a - 0.25], null, hinge, 0.015);
    at(new THREE.BoxGeometry(0.16, 0.5, 0.5), toon(YELLOW), [0, 1.9, (e.b - e.a) / 2], null, hinge, 0.015);
    box([PANELS.hq.x1 - BORDER / 2, 2.4, e.a], [PANELS.hq.x1 + BORDER / 2, BORDER_H, e.b], inkFlat, { line: 0 }); // over the door
    sign(1.5, 0.45, { text: 'CLUBHOUSE', sub: 'SIDEKICKS WELCOME', bg: YELLOW }, [PANELS.hq.x1 + BORDER / 2 + 0.02, 2.95, (e.a + e.b) / 2], Math.PI / 2);
    m.door = hinge;
    tag(hinge, 'target', { target: 'door' });
    // the phone on the clubhouse desk: two stacks of drawers under a thick top
    const DRAWN = { collider: false, line: 0.012 };
    solid([-16.3, 0, -12.3], [-14.7, 0.82, -10.9]);
    box([-16.3, 0.74, -12.3], [-14.7, 0.82, -10.9], toon('#a66a3f'), { collider: false });
    box([-15.8, 0.16, -12.2], [-15.2, 0.74, -12.14], toon('#6d452b'), DRAWN);
    for (const x of [-16.24, -15.2]) {
      box([x, 0, -12.24], [x + 0.44, 0.74, -10.97], toon('#8a5a3a'), { collider: false });
      for (let i = 0; i < 3; i++) {
        const y = 0.05 + i * 0.22;
        box([x + 0.035, y, -10.97], [x + 0.405, y + 0.18, -10.94], toon('#c98a55'), DRAWN);
        at(new THREE.SphereGeometry(0.026, 10, 8), toon(YELLOW), [x + 0.22, y + 0.09, -10.925], null, root, 0.008);
      }
    }
    const phone = add(new THREE.Group()); phone.position.set(-15.5, 0.82, -11.6);
    at(new THREE.BoxGeometry(0.42, 0.16, 0.34), toon(RED), [0, 0.08, 0], null, phone);
    at(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 16), toon('#ffffff'), [0, 0.17, 0.04], null, phone, 0.012);
    at(new THREE.CapsuleGeometry(0.05, 0.36, 4, 8), toon(RED), [0, 0.24, -0.08], [0, 0, Math.PI / 2], phone);
    const phoneHit = at(new THREE.BoxGeometry(0.7, 0.6, 0.7), invisible, [0, 0.25, 0], null, phone, 0); void phoneHit;
    m.phone = phone;
    tag(phone, 'target', { target: 'phone' });
    // a couch, a rug, the trophy shelf, the cover poster and the ad
    box([-17.7, 0, -7.2], [-16.9, 0.9, -4.6], toon('#3a7bd5'));
    box([-17.7, 0, -7.2], [-16.4, 0.45, -4.6], toon('#3a7bd5'));
    for (const z of [-7.0, -4.8]) box([-17.7, 0, z - 0.22], [-16.38, 0.7, z + 0.22], toon('#2a5bb5'));
    const rug = new THREE.Mesh(new THREE.CircleGeometry(1.6, 32), toon(YELLOW, { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    rug.rotation.x = -Math.PI / 2; rug.position.set(-13.4, 0.02, -8.5); add(rug);
    // three bays of old comics, the cups on top
    solid([-12.4, 0, -12.85], [-9.0, 1.6, -12.3]);
    for (const y of [0, 1.5]) box([-12.4, y, -12.85], [-9.0, y + 0.1, -12.3], toon('#8a5a3a'), { collider: false });
    box([-12.38, 0.1, -12.85], [-9.02, 1.5, -12.8], toon('#6d452b'), { collider: false, line: 0 });
    for (const x of [-12.4, -11.29, -10.18, -9.07]) box([x, 0.1, -12.8], [x + 0.07, 1.5, -12.31], toon('#8a5a3a'), DRAWN);
    let roll = 7; const next = () => (roll = (roll * 16807) % 2147483647) / 2147483647;
    for (let bay = 0; bay < 3; bay++) for (const y of [0.1, 0.57, 1.04]) {
      const x0 = -12.33 + bay * 1.11;
      if (y < 1) box([x0, y + 0.42, -12.8], [x0 + 1.04, y + 0.47, -12.32], toon('#8a5a3a'), DRAWN);
      for (let x = x0 + 0.02 + next() * 0.1; x < x0 + 0.93;) {
        const w = 0.05 + next() * 0.055, h = 0.26 + next() * 0.1;
        box([x, y, -12.76], [x + w, y + h, -12.4 + next() * 0.04], toon([RED, BLUE, YELLOW, GREEN, ORANGE, '#ffffff', PINK][Math.floor(next() * 7)]), { collider: false, line: 0.006 });
        x += w + 0.008 + (next() < 0.12 ? 0.14 : 0);
      }
    }
    for (const [x, col] of [[-12.0, YELLOW], [-11.0, '#c0c8d0'], [-10.0, ORANGE], [-9.3, YELLOW]]) {
      at(new THREE.CylinderGeometry(0.05, 0.12, 0.22, 10), toon(col), [x, 1.71, -12.55], null, root, 0.012);
      at(new THREE.SphereGeometry(0.13, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), toon(col), [x, 1.84, -12.55], [Math.PI, 0, 0], root, 0.012);
    }
    const cover = pic(1.5, 2.0, (c, w, h) => drawCover(c, w, h, { issue: '#1' }), [-15.6, 1.5, PANELS.hq.z0 + 0.17], 0, 512);
    tag(cover, 'cover');
    const ad = pic(1.3, 1.6, (c, w, h) => drawText(c, w, h, { title: 'SIDEKICKS WANTED!', lines: ['Brave? Kind? Good at sticking things on other things?', 'Apply in person, The Mighty Marigold #50.', 'No capes required.'], bg: '#fff6c8', size: 0.06 }), [-17.83, 1.6, -10.6], Math.PI / 2, 512);
    tag(ad, 'ad');
    m.npcs.marigold = add(person({ suit: YELLOW, cape: RED, hair: ORANGE, skin: '#f6c9a0', mask: true }));
    m.npcs.marigold.position.set(...MARIGOLD_HQ); m.npcs.marigold.rotation.y = -Math.PI / 2;
    box([-0.28, 0, -0.28], [0.28, 1.6, 0.28], invisible, { line: 0, parent: m.npcs.marigold }).raycast = () => {};
    tag(m.npcs.marigold, 'marigold-hq');
  }

  // ----- Panel 2: Fire Station No. 9 -----
  {
    const bell = add(new THREE.Group()); bell.position.set(0, 2.55, PANELS.fire.z0 + 0.55);
    at(new THREE.BoxGeometry(0.9, 0.08, 0.5), toon('#8a5a3a'), [0, 0.5, -0.2], null, bell);
    const dome = at(new THREE.CylinderGeometry(0.18, 0.4, 0.55, 20, 1, true), toon('#ffb020', { side: THREE.DoubleSide }), [0, 0.15, 0], null, bell, 0);
    void dome;
    at(new THREE.SphereGeometry(0.18, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), toon('#ffb020', { side: THREE.DoubleSide }), [0, 0.42, 0], null, bell);
    at(new THREE.SphereGeometry(0.08, 10, 8), toon('#8a5a3a'), [0, -0.15, 0], null, bell, 0.012); at(new THREE.CylinderGeometry(0.014, 0.014, 0.6, 6), inkFlat, [0, 0.15, 0], null, bell, 0); // (the clapper hangs inside)
    at(new THREE.BoxGeometry(1.0, 1.0, 0.8), invisible, [0, 0.1, 0.1], null, bell, 0);
    m.bell = bell;
    tag(bell, 'target', { target: 'bell' });
    // the brass pole, the garage doors painted at the back, a hose rack
    at(new THREE.CylinderGeometry(0.06, 0.06, BORDER_H, 12), toon('#ffcc44'), [3.6, BORDER_H / 2, -11.4], null, root, 0.012);
    const poleHit = at(new THREE.BoxGeometry(0.5, 2.4, 0.5), invisible, [3.6, 1.2, -11.4], null, root, 0); void poleHit;
    tag(poleHit, 'pole');
    solid([3.53, 0, -11.47], [3.67, 2.6, -11.33]); // nobody walks through the pole
    for (const x of [-3.2, 3.2]) { box([x - 0.35, 0, -12.85], [x + 0.35, 1.6, -12.4], toon('#e0e0e0')); pic(0.68, 1.58, (c, w, h) => drawLocker(c, w, h, { hoses: x < 0 }), [x, 0.8, -12.388], 0, 256); }
    { // a spare helmet on the gear locker
      const y = 1.6, z = -12.62;
      at(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 20), toon(RED), [3.2, y + 0.015, z], null, root, 0.012);
      at(new THREE.SphereGeometry(0.15, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), toon(RED), [3.2, y + 0.03, z], null, root, 0.012);
      box([3.12, y + 0.05, z + 0.13], [3.28, y + 0.19, z + 0.16], toon(YELLOW), { collider: false, line: 0.01 });
    }
    // two fire hoses, each rolled up on its peg, the nozzle hanging from the outer end
    for (const [y, s] of [[1.25, 1], [0.44, -1]]) {
      const z = -12.35, R = 0.258, turn = 0.062, n = 64, roll = [];
      for (let i = 0; i <= n; i++) { const a = -(i / 16) * Math.PI * 2, r = R - turn * (n - i) / 16; roll.push(new THREE.Vector3(s * r * Math.cos(a), r * Math.sin(a), 0)); }
      for (const q of [0.05, 0.1, 0.15]) roll.push(new THREE.Vector3(s * R, -q, 0));
      const path = new THREE.CatmullRomCurve3(roll), coil = at(hose(path, 220, 0.029, 10), toon(RED), [-3.2, y, z], null, root, 0);
      const edge = new THREE.Mesh(hose(path, 220, 0.037, 10), INKMAT); edge.userData.hull = true; coil.add(edge);
      at(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 14), toon(YELLOW), [-3.2 + s * R, y - 0.16, z], null, root, 0.008);
      at(new THREE.CylinderGeometry(0.032, 0.018, 0.12, 14), toon(YELLOW), [-3.2 + s * R, y - 0.235, z], null, root, 0.008);
      at(new THREE.CylinderGeometry(0.024, 0.024, 0.02, 14), toon(RED), [-3.2 + s * R, y - 0.3, z], null, root, 0.008);
      at(new THREE.CylinderGeometry(0.062, 0.062, 0.03, 18), toon(YELLOW), [-3.2, y, z + 0.034], [Math.PI / 2, 0, 0], root, 0.008);
    }
    sign(2.4, 0.6, { text: 'NO. 9', sub: 'BRIGHT CITY FIRE DEPT.', bg: RED, fg: '#ffffff' }, [3.0, 3.0, PANELS.fire.z0 + 0.17], 0);
    // the ladder truck (it rolls out to the park when the bell CLANGs)
    m.truck = add(truck()); m.truck.userData.noDrop = true;
    m.truck.position.set(...TRUCK_HOME);
    tag(m.truck, 'truck');
  }

  // ----- Panel 3: the Pier Funfair -----
  {
    // the turnstile in the south border's gap (its bar is solid until it takes the Pier Pass)
    const e = ENTRANCES.fair;
    const ts = add(new THREE.Group()); ts.position.set(TURNSTILE[0], 0, TURNSTILE[2]);
    at(new THREE.CylinderGeometry(0.12, 0.14, 1.0, 12), toon('#c0c8d0'), [e.a - TURNSTILE[0] + 0.2, 0.5, 0], null, ts);
    const arms = add(new THREE.Group(), ts); arms.position.set(e.a - TURNSTILE[0] + 0.2, 0.95, 0);
    for (let i = 0; i < 3; i++) { const arm = add(new THREE.Group(), arms); arm.rotation.y = (i * Math.PI * 2) / 3; at(new THREE.CylinderGeometry(0.035, 0.035, 1.2, 8), toon(RED), [0.6, 0, 0], [0, 0, Math.PI / 2], arm, 0.01); } // (they fold up out of the way once it has the pass)
    m.turnArms = arms;
    solid([e.a + 0.08, 0, TURNSTILE[2] - 0.12], [e.a + 0.32, 2.15, TURNSTILE[2] + 0.12]); // the post stays put when the arms give way
    const bar = add(new THREE.Group()); bar.position.y = 1.2; m.gateBar = bar; // (the client moves it away when the gate opens; three separate solids, so that each is as big as it looks)
    box([e.a, -1.2, -4.2], [e.b, 1.2, -3.8], invisible, { line: 0, parent: bar });
    for (const [z0, z1] of [[-5.08, -4.2], [-3.8, -2.92]]) box([e.a - 0.42, -0.35, z0], [e.a + 0.24, -0.18, z1], invisible, { line: 0, parent: bar }).userData.blocksAim = false; // the two arms that point along the wall
    solid([e.b + 0.1, 0.85, -3.9], [e.b + 0.6, 1.25, -3.6]).userData.blocksAim = false;
    const slot = at(new THREE.BoxGeometry(0.5, 0.4, 0.3), toon(YELLOW), [e.b - TURNSTILE[0] + 0.35, 1.05, 0.25], null, ts);
    void slot;
    pic(0.44, 0.34, (c, w, h) => { c.fillStyle = '#fffbe6'; c.fillRect(0, 0, w, h); c.strokeStyle = INK; c.lineWidth = h * 0.05; c.strokeRect(h * 0.025, h * 0.025, w - h * 0.05, h * 0.95); c.fillStyle = INK; c.fillRect(w * 0.14, h * 0.62, w * 0.72, h * 0.14); c.fillStyle = RED; c.beginPath(); c.moveTo(w * 0.42, h * 0.44); c.lineTo(w * 0.58, h * 0.44); c.lineTo(w * 0.5, h * 0.57); c.closePath(); c.fill(); c.fillStyle = INK; c.font = `${h * 0.21}px Bangers, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('PIER PASS', w / 2, h * 0.27); }, [e.b + 0.35, 1.05, TURNSTILE[2] + 0.4 + 0.034], 0, 256);
    at(new THREE.BoxGeometry(1.8, 1.4, 0.6), invisible, [0, 0.7, 0], null, ts, 0);
    tag(ts, 'turnstile');
    sign(2.6, 0.7, { text: 'PIER FUNFAIR', sub: 'PIER PASS HOLDERS ONLY', bg: PINK }, [13, 3.05, PANELS.fair.z1 + BORDER / 2 + 0.02], 0);
    // the trampoline (it bounces you onto the High Striker's deck when it BOINGs)
    const tr = add(new THREE.Group()); tr.position.set(...TRAMPOLINE);
    at(new THREE.TorusGeometry(1.05, 0.1, 8, 32), toon(BLUE), [0, 0.3, 0], [Math.PI / 2, 0, 0], tr);
    const mat = at(new THREE.CircleGeometry(1.0, 32), toon('#222244', { side: THREE.DoubleSide }), [0, 0.28, 0], [-Math.PI / 2, 0, 0], tr, 0);
    m.trampMat = mat; mat.userData.noDrop = true;
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; at(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 6), toon('#c0c8d0'), [Math.cos(a) * 1.0, 0.15, Math.sin(a) * 1.0], null, tr, 0.01); }
    at(new THREE.CylinderGeometry(1.15, 1.15, 0.6, 16), invisible, [0, 0.3, 0], null, tr, 0);
    const trCol = box([TRAMPOLINE[0] - 0.8, 0, TRAMPOLINE[2] - 0.8], [TRAMPOLINE[0] + 0.8, 0.3, TRAMPOLINE[2] + 0.8], invisible, { line: 0 }); void trCol;
    tag(tr, 'target', { target: 'trampoline' });
    // the High Striker: a tall pole, a bell on top, and a deck high up round it
    const [sx, , sz] = STRIKER;
    const poleZ = OW_AT[2] - 0.3;
    at(new THREE.BoxGeometry(0.36, 5.4, 0.24), toon('#ffffff'), [sx, 2.7, poleZ], null);
    solid([sx - 0.18, 0, poleZ - 0.12], [sx + 0.18, 5.85, poleZ + 0.18]);
    pic(0.3, 4.6, (c, w, h) => {
      const g = c.createLinearGradient(0, h, 0, 0); g.addColorStop(0, GREEN); g.addColorStop(0.5, YELLOW); g.addColorStop(1, RED);
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = INK; c.font = `${w * 0.32}px Bangers, sans-serif`; c.textAlign = 'center';
      ['HERO!', 'WOW', 'NICE', 'OK', 'WIMPY'].forEach((t, i) => { c.save(); c.translate(w / 2, h * (0.1 + i * 0.2)); c.rotate(-Math.PI / 2); c.fillText(t, 0, 0); c.restore(); });
    }, [sx, 2.6, poleZ + 0.14], 0, 128);
    at(new THREE.SphereGeometry(0.28, 16, 10), toon('#ffb020'), [sx, 5.55, poleZ], null);
    at(new THREE.BoxGeometry(0.5, 0.25, 0.4), toon(RED), [sx, 0.12, poleZ + 0.3], null);
    m.puck = at(new THREE.BoxGeometry(0.2, 0.14, 0.12), toon(BLUE), [sx, 0.5, poleZ + 0.18], null, root, 0.01);
    const deck = { x0: sx - 1.6, x1: sx + 1.6, z0: poleZ + 0.15, z1: poleZ + 2.9 };
    box([deck.x0, DECK_Y - 0.2, deck.z0], [deck.x1, DECK_Y, deck.z1], toon('#b07a4a'));
    for (const [x, z] of [[deck.x0 + 0.15, deck.z0 + 0.15], [deck.x1 - 0.15, deck.z0 + 0.15], [deck.x0 + 0.15, deck.z1 - 0.15], [deck.x1 - 0.15, deck.z1 - 0.15]]) box([x - 0.1, 0, z - 0.1], [x + 0.1, DECK_Y - 0.2, z + 0.1], toon('#ffffff'), { line: 0.02 });
    for (const x of [deck.x0, deck.x1]) box([x - 0.04, DECK_Y, deck.z0], [x + 0.04, DECK_Y + 0.9, deck.z1], toon(RED), { line: 0.015 });
    box([deck.x0, DECK_Y + 0.86, deck.z1 - 0.04], [deck.x1, DECK_Y + 0.94, deck.z1 + 0.04], toon(RED), { collider: false, line: 0.015 });
    solid([deck.x0, DECK_Y, deck.z1 - 0.04], [deck.x1, DECK_Y + 0.94, deck.z1 + 0.04]); // (the back is open: that's the way down)
    const strikerHit = at(new THREE.BoxGeometry(1.2, 2.6, 1.2), invisible, [sx, 1.3, poleZ + 0.6], null, root, 0);
    tag(strikerHit, 'striker');
    sign(2.2, 0.6, { text: 'HIGH STRIKER', sub: 'RING THE BELL!', bg: YELLOW }, [sx, 2.25, poleZ + 1.0], 0);
    for (const x of [-0.95, 0.95]) at(new THREE.BoxGeometry(0.05, DECK_Y - 0.2 - 1.97, 0.05), inkFlat, [sx + x, (DECK_Y - 0.2 + 1.97) / 2, poleZ + 0.97], null, root, 0); // (it hangs from the deck)
    // a striped tent and balloons, for fun
    box([8.94, 0, -12.06], [9.16, 0.14, -11.84], toon('#8f5cff'), { collider: false, line: 0.012 });
    const tent = add(new THREE.Group()); tent.position.set(TENT[0], 0, TENT[1]);
    { const n = 16, one = (Math.PI * 2) / n, both = { side: THREE.DoubleSide }; tent.rotation.y = -2.14; // a white tent with red pieces of cloth in its wall and its roof, a scalloped edge and closed flaps for a door (at +z)
      at(new THREE.CylinderGeometry(1.39, 1.39, 1.8, 64), toon('#ffffff'), [0, 0.9, 0], null, tent, 0.03); at(new THREE.ConeGeometry(1.64, 1.2, 64), toon('#ffffff'), [0, 2.38, 0], null, tent, 0.03);
      const hem = new THREE.Shape([[-0.322, 0.02], [0.322, 0.02]].map(([x, y]) => new THREE.Vector2(x, y))); hem.absarc(0, 0, 0.322, 0, -Math.PI, true); const hems = new THREE.ShapeGeometry(hem, 12).scale(1, 0.62, 1), hemInk = hems.clone().scale(1.09, 1.12, 1);
      for (let i = 0; i < n; i++) { const a = (i - 0.5) * one, mid = a + one / 2, red = i % 2 === 0; if (red) { at(new THREE.CylinderGeometry(1.4, 1.4, 1.8, 6, 1, true, a, one), toon(RED), [0, 0.9, 0], null, tent, 0); at(new THREE.ConeGeometry(1.655, 1.21, 6, 1, true, a, one), toon(RED), [0, 2.385, 0], null, tent, 0); }
        at(hems, toon(red ? RED : '#ffffff', both), [Math.sin(mid) * 1.655, 1.79, Math.cos(mid) * 1.655], [0, mid, 0], tent, 0); at(hemInk, inkBoth, [Math.sin(mid) * 1.645, 1.79, Math.cos(mid) * 1.645], [0, mid, 0], tent, 0); }
      for (const s of [-1, 1]) at(new THREE.CylinderGeometry(1.42, 1.42, 1.5, 8, 1, true, s > 0 ? 0.012 : -0.342, 0.33), toon('#8f5cff', both), [0, 0.75, 0], null, tent, 0); at(new THREE.CylinderGeometry(1.41, 1.41, 1.56, 14, 1, true, -0.385, 0.77), toon(YELLOW, both), [0, 0.78, 0], null, tent, 0); at(new THREE.CylinderGeometry(1.405, 1.405, 1.585, 14, 1, true, -0.402, 0.804), inkBoth, [0, 0.7925, 0], null, tent, 0);
      at(new THREE.CylinderGeometry(0.02, 0.02, 0.62, 10), toon('#8a5a3a'), [0, 3.24, 0], null, tent, 0.01); at(new THREE.SphereGeometry(0.05, 16, 12), toon(YELLOW), [0, 3.57, 0], null, tent, 0.01); const flag = new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [0.44, -0.13], [0, -0.26]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.012, bevelEnabled: false }); flag.center(); at(flag, toon(YELLOW), [0.24, 3.38, 0], null, tent, 0.014); }
    solid([TENT[0] - 1.4, 0, TENT[1] - 1.4], [TENT[0] + 1.4, 1.8, TENT[1] + 1.4]);
    for (const [x, z, col] of [[9.0, -12.0, RED], [9.3, -12.3, BLUE], [8.8, -11.6, YELLOW]]) {
      at(new THREE.SphereGeometry(0.3, 26, 18), toon(col), [x, 2.6 + (x - 9) * 0.8, z], null, root, 0.015);
      const top = new THREE.Vector3(x, 2.32 + (x - 9) * 0.8, z), low = new THREE.Vector3(9.05, 0.1, -11.95), up = top.clone().sub(low); // (the strings are tied to one weight)
      at(new THREE.CylinderGeometry(0.008, 0.008, up.length(), 4), inkFlat, low.addScaledVector(up, 0.5).toArray(), null, root, 0).quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up.normalize());
    }
  }

  // ----- Panel 4: City Park -----
  {
    const [tx, , tz] = TREE;
    at(new THREE.CylinderGeometry(0.19, 0.42, 5.2, 24), toon('#8a5a3a'), [tx, 2.6, tz], null);
    solid([tx - 0.35, 0, tz - 0.35], [tx + 0.35, 3.0, tz + 0.35]);
    const limb = (a, b, r0, r1) => { const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), o = at(new THREE.CylinderGeometry(r1, r0, d.length(), 18), toon('#8a5a3a'), a.map((v, i) => (v + b[i]) / 2)); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };
    limb([tx, 2.75, tz], [tx + 0.42, 3.5, tz - 1.05], 0.15, 0.1); limb([tx + 0.4, 3.42, tz - 0.98], [tx + 0.36, 3.86, tz - 1.2], 0.06, 0.035); limb([tx, 3.3, tz], [tx - 0.95, 4.7, tz + 0.6], 0.14, 0.09); // Kitbag's branch (clear of the basket), and one up into the crown
    for (const [dx, dy, dz, r] of [[0, 5.5, 0, 1.5], [-0.9, 5.1, 0.6, 1.1], [0.6, 5.2, -0.9, 1.1], [-0.4, 6.2, -0.4, 1.0], [0.3, 4.9, 1.0, 0.9]]) at(new THREE.SphereGeometry(r, 32, 22), toon('#3fbf4a'), [tx + dx - 0.5, dy, tz + dz], null, root, 0.04);
    // Kitbag on the branch
    m.npcs.cat = add(cat());
    m.npcs.cat.position.set(tx + 0.25, 3.25, tz - 0.4); m.npcs.cat.rotation.y = 0.9;
    tag(m.npcs.cat, 'target', { target: 'cat' });
    // the windmill: its blades spin when it WHIRRs (and power runs to the mast)
    const mill = add(new THREE.Group()); mill.position.set(-10, 0, 6.6);
    at(new THREE.CylinderGeometry(0.55, 0.85, 2.6, 8), toon('#ffffff'), [0, 1.3, 0], null, mill);
    at(new THREE.ConeGeometry(0.75, 0.9, 8), toon(RED), [0, 3.05, 0], null, mill);
    at(new THREE.BoxGeometry(0.5, 0.9, 0.1), toon(BLUE), [0, 0.45, -0.78], [0.08, 0, 0], mill, 0.015);
    const blades = add(new THREE.Group(), mill); blades.position.set(0, 2.45, -0.75);
    for (let i = 0; i < 4; i++) {
      const arm = add(new THREE.Group(), blades); arm.rotation.z = (i * Math.PI) / 2;
      at(new THREE.BoxGeometry(0.12, 1.25, 0.05), toon('#8a5a3a'), [0, 0.65, 0], null, arm, 0.012);
      at(new THREE.BoxGeometry(0.34, 0.95, 0.03), toon(YELLOW), [0.18, 0.75, 0], null, arm, 0.012);
    }
    at(new THREE.SphereGeometry(0.12, 10, 8), toon(INK), [0, 0, -0.03], null, blades, 0);
    m.blades = blades;
    at(new THREE.BoxGeometry(2.4, 3.6, 2.4), invisible, [0, 1.8, 0], null, mill, 0);
    solid([-10.8, 0, 5.8], [-9.2, 2.6, 7.4]);
    tag(mill, 'target', { target: 'windmill' });
    // the power cable: from the windmill, round the bottom gutter, to the mooring mast
    m.cable = toon('#555555');
    const run = [[-10, 7.4], [-10, 9.6], [19.6, 9.6], [19.6, 0.2], [17.85, 0.2]];
    for (let i = 0; i < run.length - 1; i++) {
      const [x0, z0] = run[i], [x1, z1] = run[i + 1];
      box([Math.min(x0, x1) - 0.07, 0.01, Math.min(z0, z1) - 0.07], [Math.max(x0, x1) + 0.07, 0.07, Math.max(z0, z1) + 0.07], m.cable, { collider: false, line: 0.012 });
    }
    // a fountain with a little statue of Marigold, benches
    const f = add(new THREE.Group()); f.position.set(-9.7, 0, 1.2); // (out of the ladder truck's way)
    at(new THREE.CylinderGeometry(1.1, 1.2, 0.45, 48), toon('#c0c8d0'), [0, 0.22, 0], null, f);
    at(new THREE.CircleGeometry(0.95, 48), toon('#5ab8ff'), [0, 0.46, 0], [-Math.PI / 2, 0, 0], f, 0);
    at(new THREE.CylinderGeometry(0.15, 0.2, 0.9, 24), toon('#c0c8d0'), [0, 0.9, 0], null, f);
    const statue = add(person({ suit: '#b8c0c8', cape: '#9aa4ae', hair: '#b8c0c8', skin: '#c8d0d8', mask: true, scale: 0.45, fist: true, tint: '#7c8791' }), f);
    statue.position.y = 1.32;
    solid([-10.8, 0, 0.1], [-8.6, 0.45, 2.3]); solid([-9.92, 0.45, 0.98], [-9.48, 2.1, 1.42]);
    tag(f, 'fountain');
    for (const [x, z] of [[-17.2, 2.2], [-17.2, 6.6]]) { parkBench(x, z); }
    sign(4.0, 0.72, { text: 'CITY PARK', sub: 'KEEP OFF THE GRASS (UNLESS FUN)', bg: GREEN }, [-12.35, 3.1, PANELS.park.z0 - BORDER / 2 - 0.02], Math.PI);
  }

  // ----- Panel 5: Letty's Sound-Effects Shop -----
  {
    box([-2.4, 0, 4.4], [2.4, 1.0, 4.95], toon('#2fb5a8'));
    box([-2.5, 1.0, 4.35], [2.5, 1.08, 5.0], toon('#ffffff'), { collider: false });
    // letters piled on the counter
    const r = (i) => ((i * 7919) % 97) / 97;
    'BAMZAPPOWSHH'.split('').forEach((ch, i) => {
      const x = -2 + i * 0.36, z = 4.5 + r(i) * 0.25, ry = Math.PI + (r(i + 3) - 0.5) * 0.6, block = at(new THREE.BoxGeometry(0.26, 0.3, 0.05), toon([RED, BLUE, YELLOW, GREEN, ORANGE, PURPLE][i % 6]), [x, 1.24, z], [0, ry, 0], root, 0.012);
      const lt = pic(0.26, 0.3, (c, w, h) => { c.fillStyle = [RED, BLUE, YELLOW, GREEN, ORANGE, PURPLE][i % 6]; c.fillRect(0, 0, w, h); c.strokeStyle = INK; c.lineWidth = 8; c.strokeRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = `${h * 0.8}px Bangers, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 6; c.strokeText(ch, w / 2, h / 2 + 4); c.fillText(ch, w / 2, h / 2 + 4); }, [x + Math.sin(ry) * 0.032, 1.24, z + Math.cos(ry) * 0.032], ry, 128);
      const behind = new THREE.Mesh(lt.geometry, lt.material); behind.position.set(x - Math.sin(ry) * 0.032, 1.24, z - Math.cos(ry) * 0.032); behind.rotation.y = ry + Math.PI; root.add(behind); void block; // (it reads from Letty's side too)
    });
    m.npcs.letty = add(person({ suit: GREEN, apron: '#ffffff', hair: PURPLE, skin: '#c98a5a', bun: true, glasses: true }));
    m.npcs.letty.position.set(LETTY[0], 0, LETTY[2]); m.npcs.letty.rotation.y = Math.PI;
    box([-0.28, 0, -0.28], [0.28, 1.75, 0.28], invisible, { line: 0, parent: m.npcs.letty }).raycast = () => {};
    tag(m.npcs.letty, 'letty');
    // the catalog wall
    const cat = pic(3.4, 2.5, (c, w, h) => drawText(c, w, h, { title: 'THE SFX CATALOG', lines: CATALOG, bg: '#fffbe6', size: 0.042, accent: BLUE }), [PANELS.shop.x0 + BORDER / 2 + 0.03, 1.6, 3.6], Math.PI / 2, 1024);
    tag(cat, 'catalog');
    // the earmuffs on their stand
    const stand = add(new THREE.Group()); stand.position.set(MUFFS_AT[0], 0, MUFFS_AT[2]);
    at(new THREE.CylinderGeometry(0.25, 0.3, 0.08, 32), toon('#c0c8d0'), [0, 0.04, 0], null, stand);
    at(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 8), toon('#c0c8d0'), [0, 0.5, 0], null, stand, 0.012);
    at(new THREE.SphereGeometry(0.14, 12, 10), toon('#f2d2b0'), [0, 1.0, 0], null, stand, 0.015);
    const muffs = add(earmuffs(), stand); muffs.position.y = 1.0;
    m.standMuffs = muffs;
    at(new THREE.BoxGeometry(0.8, 1.4, 0.8), invisible, [0, 0.7, 0], null, stand, 0);
    solid([MUFFS_AT[0] - 0.3, 0, MUFFS_AT[2] - 0.3], [MUFFS_AT[0] + 0.3, 1.2, MUFFS_AT[2] + 0.3]);
    tag(stand, 'muffstand');
    // (its sign stands on a post, front and back)
    box([MUFFS_AT[0] - 0.45, 1.56, MUFFS_AT[2] - 0.31], [MUFFS_AT[0] + 0.45, 1.91, MUFFS_AT[2] - 0.28], toon('#ffffff'), { collider: false, line: 0.015 }); at(new THREE.CylinderGeometry(0.02, 0.02, 1.52, 8), toon('#c0c8d0'), [MUFFS_AT[0], 0.8, MUFFS_AT[2] - 0.295], null, root, 0.01);
    for (const s of [-1, 1]) sign(0.88, 0.33, { text: 'SHHH-PROOF!', bg: '#ffffff' }, [MUFFS_AT[0], 1.735, MUFFS_AT[2] - 0.295 + s * 0.022], s < 0 ? Math.PI : 0);
    // shelves of bottled noises along the east wall
    for (const y of [0.6, 1.3, 2.0]) {
      box([PANELS.shop.x1 - 0.75, y - 0.05, 0.4], [PANELS.shop.x1 - 0.15, y, 4.0], toon('#8a5a3a'), { collider: false, line: 0.015 });
      for (let i = 0; i < 6; i++) at(new THREE.CylinderGeometry(0.1, 0.1, 0.32, 10), toon([RED, BLUE, YELLOW, GREEN, ORANGE, PURPLE][(i + y * 10) % 6 | 0]), [PANELS.shop.x1 - 0.45, y + 0.16, 0.7 + i * 0.55], null, root, 0.012);
    }
    solid([PANELS.shop.x1 - 0.75, 0, 0.4], [PANELS.shop.x1 - 0.15, 2.1, 4.0]);
    sign(3.2, 0.8, { text: 'LETTY\'S SOUND EFFECTS', sub: 'EST. ISSUE #1 · HAND-LETTERED', bg: YELLOW }, [0, 2.75, PANELS.shop.z1 - BORDER / 2 - 0.03], Math.PI);
  }

  // ----- Panel 6: the Mooring Mast -----
  {
    // the hydrant
    const hy = add(new THREE.Group()); hy.position.set(TARGETS.hydrant.at[0], 0, TARGETS.hydrant.at[2]);
    at(new THREE.CylinderGeometry(0.2, 0.24, 0.75, 28), toon(RED), [0, 0.375, 0], null, hy);
    at(new THREE.SphereGeometry(0.2, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), toon(RED), [0, 0.75, 0], null, hy);
    for (const s of [-1, 1]) at(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 18), toon(YELLOW), [s * 0.25, 0.5, 0], [0, 0, Math.PI / 2], hy, 0.012);
    at(new THREE.BoxGeometry(1.0, 1.2, 1.0), invisible, [0, 0.6, 0], null, hy, 0);
    solid([TARGETS.hydrant.at[0] - 0.25, 0, TARGETS.hydrant.at[2] - 0.25], [TARGETS.hydrant.at[0] + 0.25, 0.9, TARGETS.hydrant.at[2] + 0.25]);
    tag(hy, 'target', { target: 'hydrant' });
    // a water jet from the hydrant to the dial, while it SPLASHes (shown for a moment)
    const jet = at(new THREE.CylinderGeometry(0.06, 0.12, 1, 18, 1, true), new THREE.MeshBasicMaterial({ color: '#5ab8ff', transparent: true, opacity: 0.8 }), [0, 0, 0], null, root, 0);
    jet.visible = false;
    m.jet = jet;
    // the elevator cage at the foot of the mast, and the mast going up into the sky
    const L = ELEVATOR, lx = (L.x0 + L.x1) / 2, lz = (L.z0 + L.z1) / 2;
    const cage = add(new THREE.Group());
    box([L.x0, 0, L.z0], [L.x1, 0.15, L.z1], toon('#c0c8d0'), { collider: false });
    box([L.x0, 2.6, L.z0], [L.x1, 2.75, L.z1], toon('#c0c8d0'), { collider: false });
    for (const x of [L.x0, L.x1]) for (const z of [L.z0, L.z1]) box([x - 0.06, 0, z - 0.06], [x + 0.06, 2.6, z + 0.06], toon(ORANGE), { collider: false, line: 0.015 });
    for (let i = 1; i < 8; i++) {
      for (const z of [L.z1]) box([L.x0 + i * ((L.x1 - L.x0) / 8) - 0.02, 0.15, z - 0.02], [L.x0 + i * ((L.x1 - L.x0) / 8) + 0.02, 2.6, z + 0.02], toon('#c0c8d0'), { collider: false, line: 0 });
      for (const x of [L.x0, L.x1]) box([x - 0.02, 0.15, L.z0 + i * ((L.z1 - L.z0) / 8) - 0.02], [x + 0.02, 2.6, L.z0 + i * ((L.z1 - L.z0) / 8) + 0.02], toon('#c0c8d0'), { collider: false, line: 0 });
    }
    // its gate (north side): closed bars until the password's in
    const gate = add(new THREE.Group(), cage);
    for (let i = 1; i < 8; i++) box([L.x0 + i * ((L.x1 - L.x0) / 8) - 0.025, 0.15, L.z0 - 0.025], [L.x0 + i * ((L.x1 - L.x0) / 8) + 0.025, 2.6, L.z0 + 0.025], toon(ORANGE), { collider: false, line: 0, parent: gate });
    m.elevatorGate = gate;
    at(new THREE.BoxGeometry(L.x1 - L.x0, 2.6, L.z1 - L.z0), invisible, [lx, 1.3, lz], null, cage, 0);
    solid([L.x0, 0, L.z0], [L.x1, 2.75, L.z1]);
    tag(cage, 'elevator');
    // the lattice mast
    for (const [dx, dz] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) at(new THREE.BoxGeometry(0.12, 12, 0.12), toon(RED), [lx + dx * 0.9, 8.7, lz + dz * 0.9], null, root, 0.02);
    for (let y = 3.5; y < 14.5; y += 1.4) for (const [a, b] of [[[-0.63, -0.63], [0.63, -0.63]], [[-0.63, 0.63], [0.63, 0.63]], [[-0.63, -0.63], [-0.63, 0.63]], [[0.63, -0.63], [0.63, 0.63]]]) {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const bar = at(new THREE.BoxGeometry(0.06, 0.06, len), toon('#ffffff'), [lx + (a[0] + b[0]) / 2, y, lz + (a[1] + b[1]) / 2], null, root, 0.012);
      bar.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]);
    }
    box([lx - 0.72, 14.6, lz - 0.72], [lx + 0.72, 14.7, lz + 0.72], toon(RED), { collider: false, line: 0.02 });
    at(new THREE.SphereGeometry(0.35, 26, 18), toon(YELLOW), [lx, 14.9, lz], null, root, 0.02);
    for (const x of [-0.9, 0.9]) box([lx + x - 0.035, 2.7, L.z0 + 0.02], [lx + x + 0.035, 3.45, L.z0 + 0.08], toon(ORANGE), { collider: false, line: 0.012 }); // (the posts that hold the sign up)
    sign(2.4, 0.7, { text: 'TO THE ZEPPELIN', sub: 'PASSWORD, PLEASE', bg: ORANGE }, [lx, 3.2, L.z0 - 0.02], Math.PI);
    // the letter dial on its post (gray goo on it until the hydrant SPLASHes)
    at(new THREE.CylinderGeometry(0.06, 0.06, 1.095, 8), toon('#c0c8d0'), [DIAL[0], 0.5475, DIAL[2] + 0.035], null, root, 0.012); // (up to the board, not through its pictures)
    const dial = pic(0.8, 0.55, (c, w, h, o = {}) => drawDial(c, w, h, { goo: true, lit: false, ...o }), [DIAL[0], DIAL[1], DIAL[2]], Math.PI, 512);
    box([DIAL[0] - 0.43, DIAL[1] - 0.31, DIAL[2] + 0.005], [DIAL[0] + 0.43, DIAL[1] + 0.31, DIAL[2] + 0.06], toon('#c0c8d0'), { collider: false, line: 0.015 });
    solid([DIAL[0] - 0.43, DIAL[1] - 0.31, DIAL[2] - 0.02], [DIAL[0] + 0.43, DIAL[1] + 0.31, DIAL[2] + 0.08]); // the board stops you, not just its post
    m.dial = dial;
    pic(0.78, 0.53, (c, w, h) => drawSign(c, w, h, { text: 'OTHER SIDE!', sub: 'DIAL FACES THE GATE', bg: YELLOW }), [DIAL[0], DIAL[1], DIAL[2] + 0.068], 0, 512);
    tag(dial, 'dial');
    // the power box and its lamp
    const pb = add(new THREE.Group()); pb.position.set(POWERBOX[0], POWERBOX[1], POWERBOX[2]);
    at(new THREE.BoxGeometry(0.4, 0.6, 0.5), toon('#7d858a'), [0, 0, 0], null, pb);
    box([-0.2, -0.3, -0.25], [0.2, 0.3, 0.25], invisible, { line: 0, parent: pb });
    m.powerLamp = at(new THREE.SphereGeometry(0.09, 12, 8), new THREE.MeshBasicMaterial({ color: '#661111' }), [-0.22, 0.15, 0], null, pb, 0.012);
    pic(0.36, 0.2, (c, w, h) => drawSign(c, w, h, { text: 'POWER', bg: YELLOW }), [-0.205, -0.1, 0], -Math.PI / 2, 256, { parent: pb });
    tag(pb, 'powerbox');
    // Snoozebot and his thought bubble (the rebus: PILL + ?)
    m.npcs.snoozebot = add(robot());
    m.npcs.snoozebot.position.set(...SNOOZEBOT_AT); m.npcs.snoozebot.rotation.y = Math.PI;
    solid([SNOOZEBOT_AT[0] - 0.35, 0, SNOOZEBOT_AT[2] - 0.35], [SNOOZEBOT_AT[0] + 0.35, 1.5, SNOOZEBOT_AT[2] + 0.35]);
    solid([SNOOZEBOT_AT[0] - 1.0, 0.9, SNOOZEBOT_AT[2] - 0.34], [SNOOZEBOT_AT[0] - 0.35, 1.8, SNOOZEBOT_AT[2] + 0.04]); // his arm, and the lollipop he waves
    tag(m.npcs.snoozebot, 'snoozebot');
    const bubble = pic(2.1, 1.5, (c, w, h, o = {}) => drawThought(c, w, h, o), [SNOOZEBOT_AT[0], 2.55, SNOOZEBOT_AT[2]], Math.PI, 512, { transparent: true });
    m.thought = bubble;
    tag(bubble, 'target', { target: 'bubble' });
  }

  // ----- The Quiet Zeppelin: the gondola, hanging under its blimp -----
  {
    const Z = ZEP, cx = (Z.x0 + Z.x1) / 2, cz = (Z.z0 + Z.z1) / 2;
    const zw = Z.x1 - Z.x0, zd = Z.z1 - Z.z0;
    const purple = toon('#7a6ad8'), lilac = toon('#c8bcff');
    box([Z.x0 - 0.3, -0.35, Z.z0 - 0.3], [Z.x1 + 0.3, 0, Z.z1 + 0.3], purple, { line: 0.05 });
    const carpet = new THREE.Mesh(new THREE.PlaneGeometry(zw, zd), toon('#ffffff', { map: repeat(tex(256, 256, (c, w, h) => drawHalftone(c, w, h, { base: '#5a4ab8', dot: 'rgba(255,255,255,0.12)', spacing: 32, r: 5 })), zw / 2, zd / 2) }));
    carpet.rotation.x = -Math.PI / 2; carpet.position.set(cx, 0.005, cz); add(carpet);
    const wallMat = new THREE.MeshBasicMaterial({ map: repeat(tex(240, 240, (c, w, h) => drawHalftone(c, w, h, { base: '#e8e2ff', dot: 'rgba(122,106,216,0.25)', spacing: 24, r: 5 })), 1, 1) });
    const zwall = (min, max) => box(min, max, purple, { line: 0.03 });
    zwall([Z.x0 - 0.3, 0, Z.z0 - 0.3], [Z.x1 + 0.3, ZEP_H, Z.z0]);
    zwall([Z.x0 - 0.3, 0, Z.z1], [Z.x1 + 0.3, ZEP_H, Z.z1 + 0.3]);
    zwall([Z.x0 - 0.3, 0, Z.z0], [Z.x0, ZEP_H, Z.z1]);
    zwall([Z.x1, 0, Z.z0], [Z.x1 + 0.3, ZEP_H, Z.z1]);
    box([Z.x0 - 0.3, ZEP_H, Z.z0 - 0.3], [Z.x1 + 0.3, ZEP_H + 0.3, Z.z1 + 0.3], lilac, { line: 0.04 });
    // the inside faces, papered in pale lilac dots
    const inner = (w, h, pos, rotY) => { const g = new THREE.PlaneGeometry(w, h); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { uv.setX(i, uv.getX(i) * w / 2); uv.setY(i, uv.getY(i) * h / 2); } uv.needsUpdate = true; const o = new THREE.Mesh(g, wallMat); o.position.set(...pos); o.rotation.y = rotY; add(o); };
    inner(zw, ZEP_H, [cx, ZEP_H / 2, Z.z0 + 0.01], 0);
    inner(zw, ZEP_H, [cx, ZEP_H / 2, Z.z1 - 0.01], Math.PI);
    inner(zd, ZEP_H, [Z.x0 + 0.01, ZEP_H / 2, cz], Math.PI / 2);
    inner(zd, ZEP_H, [Z.x1 - 0.01, ZEP_H / 2, cz], -Math.PI / 2);
    // round windows full of sky, inside and out
    const port = (pos, rotY, seed) => {
      const disc = add(new THREE.Mesh(new THREE.CircleGeometry(0.5, 28), new THREE.MeshBasicMaterial({ map: tex(256, 256, (c, w, h) => drawSkyWindow(c, w, h, { seed })) })));
      disc.position.set(...pos); disc.rotation.y = rotY;
      const rim = at(new THREE.TorusGeometry(0.52, 0.06, 8, 28), toon(YELLOW), pos, [0, rotY, 0], root, 0.012); void rim;
    };
    [-3.5, 0, 3.5].forEach((z, i) => port([Z.x1 - 0.02, 1.7, cz + z], -Math.PI / 2, i + 2));
    [-4, -1.2, 1.6, 4.4].forEach((x, i) => { port([cx + x, 1.8, Z.z1 + 0.32], 0, i + 7); });
    [-4.2, 4.2].forEach((x, i) => port([cx + x, 1.8, Z.z0 - 0.32], Math.PI, i + 12));
    // the elevator door back down (north wall)
    const ld = add(new THREE.Group()); ld.position.set(0, 0, Z.z0 + 0.06);
    at(new THREE.BoxGeometry(1.4, 2.3, 0.08), toon(ORANGE), [0, 1.15, 0], null, ld);
    for (let i = -2; i <= 2; i++) at(new THREE.BoxGeometry(0.04, 2.1, 0.1), toon('#c0c8d0'), [i * 0.26, 1.15, 0.02], null, ld, 0);
    at(new THREE.BoxGeometry(1.19, 0.29, 0.1), inkFlat, [0, 2.55, -0.01], null, ld, 0); pic(1.2, 0.3, (c, w, h) => drawSign(c, w, h, { text: 'ELEVATOR · DOWN', bg: YELLOW }), [0, 2.55, 0.052], 0, 512, { parent: ld });
    tag(ld, 'elevator-down');
    // Professor Hush asleep in his armchair
    const chair = add(new THREE.Group()); chair.position.set(HUSH[0], 0, HUSH[2]); chair.rotation.y = -1.02;
    const velvet = toon('#c8402e');
    box([-0.6, 0, -0.5], [0.6, 0.5, 0.5], velvet, { parent: chair, collider: false });
    box([-0.6, 0.5, 0.3], [0.6, 1.5, 0.55], velvet, { parent: chair, collider: false });
    for (const s of [-1, 1]) box([s * 0.6 - 0.15, 0.5, -0.5], [s * 0.6 + 0.15, 0.85, 0.5], velvet, { parent: chair, collider: false });
    const hush = add(professor(), chair); hush.position.set(0, 0.5, 0); hush.rotation.y = Math.PI;
    m.npcs.hush = hush;
    at(new THREE.BoxGeometry(1.6, 1.6, 1.6), invisible, [0, 0.8, 0], null, chair, 0);
    solid([HUSH[0] - 0.7, 0, HUSH[2] - 0.7], [HUSH[0] + 0.7, 1.2, HUSH[2] + 0.7]);
    tag(chair, 'hush');
    const zz = add(new THREE.Group()); zz.position.set(HUSH[0] + 0.3, 2.2, HUSH[2] - 0.4);
    pic(0.9, 0.5, (c, w, h) => { c.clearRect(0, 0, w, h); c.font = `${h * 0.5}px Bangers, sans-serif`; c.fillStyle = '#ffffff'; c.strokeStyle = INK; c.lineWidth = 6; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText('z z Z', w / 2, h / 2); c.fillText('z z Z', w / 2, h / 2); }, [0, 0, 0], 0, 256, { transparent: true, parent: zz });
    m.zz = zz;
    // the Hush-O-Matic: a glass tank full of swirling captured sound effects
    const tank = add(new THREE.Group()); tank.position.set(TANK[0], 0, TANK[2]);
    at(new THREE.CylinderGeometry(1.0, 1.1, 0.5, 48), toon('#7d858a'), [0, 0.25, 0], null, tank);
    at(new THREE.CylinderGeometry(1.0, 1.0, 0.3, 48), toon('#7d858a'), [0, 2.75, 0], null, tank);
    const glass = at(new THREE.CylinderGeometry(0.92, 0.92, 2.1, 48, 1, true), new THREE.MeshBasicMaterial({ color: '#cfefff', transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }), [0, 1.55, 0], null, tank, 0);
    m.tankGlass = glass;
    at(new THREE.CylinderGeometry(0.2, 0.3, 1.2, 24), toon('#c0c8d0'), [0, 3.4, 0], null, tank, 0.02);
    const swirl = add(new THREE.Group(), tank); swirl.position.y = 1.5;
    ['BAM', 'HONK', 'WHOOSH', 'ZAP', 'TICK', 'ROAR', 'COO', 'FWUMP'].forEach((w, i) => {
      const t = pic(0.7, 0.45, (c, cw, ch) => drawSfx(c, cw, ch, { word: w, color: [RED, BLUE, YELLOW, GREEN, ORANGE, PURPLE, PINK, '#5ad1ff'][i], burst: false }), [Math.cos(i * 0.8) * 0.55, (i - 4) * 0.2, Math.sin(i * 0.8) * 0.55], i * 0.8, 256, { transparent: true, parent: swirl });
      void t;
    });
    m.swirl = swirl;
    // (its name goes around the foot: a flat board stuck out on both sides)
    at(new THREE.CylinderGeometry(1.022, 1.102, 0.4, 32, 1, true, Math.PI - 0.75, 1.5), new THREE.MeshBasicMaterial({ map: tex(512, 128, (c, w, h) => drawSign(c, w, h, { text: 'HUSH-O-MATIC', sub: 'PATENT PENDING · SHHH', bg: '#c8bcff' })) }), [0, 0.25, 0], null, tank, 0);
    at(new THREE.CylinderGeometry(1.2, 1.2, 3.2, 12), invisible, [0, 1.6, 0], null, tank, 0);
    solid([TANK[0] - 1.05, 0, TANK[2] - 1.05], [TANK[0] + 1.05, 3.0, TANK[2] + 1.05]);
    m.tank = tank;
    tag(tank, 'tank');
    // the four levers on their console by the south wall
    box([LEVERS_AT[0] - 1.9, 0, LEVERS_AT[2] - 0.3], [LEVERS_AT[0] + 1.9, 0.9, LEVERS_AT[2] + 0.35], toon('#7d858a'));
    LEVER_COLORS.forEach((color, i) => {
      const x = LEVERS_AT[0] - 1.35 + i * 0.9;
      const pivot = add(new THREE.Group()); pivot.position.set(x, 0.92, LEVERS_AT[2]);
      at(new THREE.CylinderGeometry(0.035, 0.035, 0.6, 8), toon('#c0c8d0'), [0, 0.3, 0], null, pivot, 0.01);
      at(new THREE.SphereGeometry(0.11, 14, 10), toon(LEVER_HEX[color]), [0, 0.62, 0], null, pivot, 0.015);
      pivot.rotation.x = 0.45;
      at(new THREE.BoxGeometry(0.5, 0.9, 0.5), invisible, [0, 0.4, 0], null, pivot, 0);
      m.levers[color] = pivot;
      tag(pivot, 'lever', { color });
    });
    // the Professor's silent manual: six panels hung out of order on the west wall (A to F)
    Object.entries(WALL).forEach(([label, n], i) => {
      const s = pic(1.05, 1.05, (c, w, h) => drawStrip(c, w, h, { n, label }), [Z.x0 + 0.03, 1.75, Z.z0 + 1.15 + i * 1.15], Math.PI / 2, 512);
      m.strips.push(s);
      tag(s, 'strip', { label });
    });
    pic(3.4, 0.45, (c, w, h) => drawCaption(c, w, h, { text: 'HOW TO SWITCH OFF THE HUSH-O-MATIC' }), [Z.x0 + 0.03, 2.65, cz], Math.PI / 2, 1024);
    // Marigold, once she flies up (hidden until then)
    const mz = add(person({ suit: YELLOW, cape: RED, hair: ORANGE, skin: '#f6c9a0', mask: true, fist: true }));
    mz.position.set(TARGETS.marigold.at[0], 0, TARGETS.marigold.at[2]); mz.rotation.y = -Math.PI / 2;
    box([-0.28, 0, -0.28], [0.28, 1.9, 0.28], invisible, { line: 0, parent: mz }).raycast = () => {};
    mz.visible = false;
    m.npcs.marigoldZep = mz;
    tag(mz, 'target', { target: 'marigold' });
    // KAPOW! (shown at the end)
    const kp = pic(4, 2.4, (c, w, h) => drawSfx(c, w, h, { word: 'KAPOW!', color: YELLOW }), [TANK[0] - 0.6, 1.9, TANK[2] - 1.8], Math.PI, 1024, { transparent: true });
    kp.visible = false;
    m.kapow = kp;
    // the blimp above, and its fins
    const env = at(new THREE.SphereGeometry(1, 32, 20), toon('#7a6ad8'), [cx, ZEP_H + 4.2, cz], null, root, 0.06);
    env.scale.set(11, 3.6, 4.2); env.children[0].scale.set(1.006, 1.017, 1.014);
    for (const [ry, rz] of [[0, 0], [0, Math.PI / 2], [0, Math.PI], [0, -Math.PI / 2]]) { const fin = at(new THREE.BoxGeometry(2.2, 1.6, 0.12), toon(YELLOW), [cx + 10.2, ZEP_H + 4.2, cz], [rz, ry, 0], root, 0.03); fin.translateY(1.2); }
    for (const x of [-4, 0, 4]) at(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 6), inkFlat, [cx + x, ZEP_H + 1.0, cz], null, root, 0);
    pic(6, 1.4, (c, w, h) => { c.clearRect(0, 0, w, h); c.font = `${h * 0.56}px Bangers, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 10; c.strokeStyle = INK; c.strokeText('THE QUIET ZEPPELIN', w / 2, h / 2); c.fillStyle = '#ffffff'; c.fillText('THE QUIET ZEPPELIN', w / 2, h / 2); }, [cx, ZEP_H + 4.2, cz - 4.25], Math.PI, 1024, { transparent: true });
  }

  // ----- Clouds below and around the page -----
  const cloudMat = toon('#ffffff');
  const cloud = (x, y, z, s) => {
    const g = add(new THREE.Group()); g.position.set(x, y, z); g.scale.setScalar(s);
    for (const [dx, dy, dz, r] of [[0, 0, 0, 1.2], [-1.2, -0.2, 0.2, 0.9], [1.3, -0.2, -0.1, 1.0], [0.4, 0.5, 0.3, 0.8]]) at(new THREE.SphereGeometry(r, 26, 18), cloudMat, [dx, dy, dz], null, g, 0.05);
  };
  for (const [x, y, z, s] of [[-30, -3, -20, 3], [28, -4, -10, 3.5], [-26, -5, 18, 3], [24, -3, 22, 2.8], [0, -6, -28, 4], [-12, -4, 24, 2.5], [10, -5, 40, 3], [-40, 6, -8, 3], [42, 8, 6, 3.5], [-8, 12, -40, 4], [18, 10, -34, 3], [0, -8, 30, 3]]) cloud(x, y, z, s);
  { // the rest of Bright City, a long way off
    const t = repeat(tex(2048, 256, drawSkyline), 3, 1), far = new THREE.Mesh(new THREE.CylinderGeometry(92, 92, 34, 48, 1, true), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.4, side: THREE.BackSide, fog: false }));
    t.wrapT = THREE.ClampToEdgeWrapping; far.position.set(0, -2, 6); far.raycast = () => {}; add(far);
  }
  furnish({ root, add, at, box, solid, pic, toon });
  // little planes and birds far off? No: a friendly sun
  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(4, 32), new THREE.MeshBasicMaterial({ color: '#fff2a0' }));
  sunDisc.position.set(30, 26, -50); sunDisc.lookAt(0, 0, 0); add(sunDisc);

  // ----- Things you carry -----
  for (const [id, s] of Object.entries(SFX)) {
    const g = new THREE.Group();
    const t = tex(512, 340, (c, w, h) => drawSfx(c, w, h, { word: s.word, color: s.color }));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.66), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false, alphaTest: 0.02 }));
    face.renderOrder = 2;
    g.add(face);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.55, 0.2), invisible); g.add(hit);
    g.userData.billboard = true;
    m.items[id] = add(g);
    tag(g, 'item', { item: id });
  }
  {
    const g = new THREE.Group();
    at(new THREE.BoxGeometry(0.34, 0.02, 0.22), toon(ORANGE), [0, 0.02, 0], null, g, 0.01);
    pic(0.3, 0.18, (c, w, h) => drawSign(c, w, h, { text: 'PIER PASS', sub: 'M. MARIGOLD', bg: ORANGE }), [0, 0.035, 0], 0, 256, { parent: g }).rotation.x = -Math.PI / 2;
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.3, 0.6), invisible); hit.position.y = 0.1; g.add(hit);
    m.items.pass = add(g); g.userData.hold = [0.8, 0, 0];
    tag(g, 'item', { item: 'pass' });
  }
  {
    const g = new THREE.Group();
    const mf = add(earmuffs(), g); mf.position.y = 0.12; mf.rotation.x = Math.PI / 2;
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 0.5), invisible); hit.position.y = 0.15; g.add(hit);
    m.items.earmuffs = add(g);
    tag(g, 'item', { item: 'earmuffs' });
  }
  // the earmuffs on the Professor (once they're on)
  const hm = add(earmuffs(), m.npcs.hush); hm.position.set(0, 0.95, 0); hm.scale.setScalar(1.25); hm.visible = false;
  m.hushMuffs = hm;

  // ----- Confetti for the finale -----
  {
    const n = 220;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    const palette = [RED, BLUE, YELLOW, GREEN, ORANGE, PURPLE, PINK].map((c) => new THREE.Color(c));
    for (let i = 0; i < n; i++) { const c = palette[i % palette.length]; col.set([c.r, c.g, c.b], i * 3); }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const pts = new THREE.Points(geo, shyPoints(new THREE.PointsMaterial({ size: 0.12, vertexColors: true })));
    pts.visible = false; pts.frustumCulled = false;
    m.confetti = add(pts);
    m.confetti.userData.v = new Float32Array(n * 3);
  }

  // the basket's floor: solid only while the ladder's up against the tree (the client moves it)
  m.basketFloor = add(new THREE.Group()); m.basketFloor.position.set(...LADDER_TOP); m.basketFloor.userData.home = LADDER_TOP[1];
  for (const [a, b] of [[[-0.55, -0.15, -0.55], [0.55, 0, 0.55]], [[-0.55, 0, -0.55], [0.55, 0.8, -0.5]], [[-0.55, 0, 0.5], [0.55, 0.8, 0.55]], [[-0.55, 0, -0.55], [-0.5, 0.8, 0.55]], [[0.5, 0, -0.55], [0.55, 0.8, 0.55]]]) box(a, b, invisible, { line: 0, parent: m.basketFloor }); // and its rails
  m.basketFloor.position.y = -50;

  mergeStatic(root, [interactables, m]);
  return { root, interactables, m };

  // ---------- Characters and props ----------
  // A comic person: a pill of a body, a big head, simple dot eyes
  // A cape around somebody's back: from the shoulders down to a wavy hem. out: how far out this sheet lies; more: how far it reaches past the edge
  function drape(out, more) {
    const line = [[1.265, 0.236], [1.2, 0.264], [1.1, 0.282], [0.92, 0.298], [0.7, 0.336], [0.48, 0.392], [0.32, 0.44]], N = 26, p = [], ix = [];
    line.forEach(([y, r], j) => { const v = j / (line.length - 1); for (let i = 0; i <= N; i++) { const u = (i / N) * 2 - 1, R = r + out + Math.cos(u * 9.4) * 0.026 * v * v, a = Math.PI + u * (1.3 - 0.3 * v + more / r); p.push(Math.sin(a) * R, y + (j === 0 ? more * 0.4 : j === line.length - 1 ? -more : 0), Math.cos(a) * R); if (i < N && j) { const k = j * (N + 1) + i, up = k - N - 1; ix.push(k, k + 1, up + 1, k, up + 1, up); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  // A five-cornered badge bent round a body of radius R; q: how far in its sides come (0.809 is a pentagon, less is a star)
  function badge(size, q, R) {
    const g = new THREE.RingGeometry(0.0001, 1, 40, 4), p = g.attributes.position, step = (Math.PI * 2) / 5;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), t = Math.atan2(y, x), w = (((t - Math.PI / 2) % step) + step) % step, f = Math.min(w, step - w), k = (size * q * Math.sin(step / 2)) / (q * Math.sin(step / 2 - f) + Math.sin(f)), a = (x * k) / R; p.setXYZ(i, Math.sin(a) * R, y * k, Math.cos(a) * R); }
    g.computeVertexNormals(); return g;
  }
  function person({ suit, cape, hair, skin, mask = false, apron = null, bun = false, glasses = false, scale = 1, fist = false, hit = true, tint = RED }) {
    const g = new THREE.Group();
    const body = add(new THREE.Group(), g);
    at(new THREE.CapsuleGeometry(0.265, 0.86, 8, 20), toon(suit), [0, 0.695, 0], null, body);
    at(shell(0.275, 0, 0.13), toon('#333333'), [0, 0, 0], null, body, 0.01);
    for (const s of [-1, 1]) at(new THREE.SphereGeometry(fist && s > 0 ? 0.085 : 0.06, 12, 10), toon(skin), [s * 0.268, 0.82, 0.05], null, body, 0.01).scale.set(0.7, 1.1, 0.95); // two tiny hands
    const head = at(new THREE.SphereGeometry(0.27, 18, 14), toon(skin), [0, 1.55, 0], null, body, 0.02);
    void head;
    at(new THREE.SphereGeometry(0.29, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.45), toon(hair), [0, 1.58, -0.02], [-0.25, 0, 0], body, 0.015);
    if (bun) at(new THREE.SphereGeometry(0.13, 12, 10), toon(hair), [0, 1.86, -0.12], null, body, 0.012);
    const eyeY = 1.58;
    for (const s of [-1, 1]) at(new THREE.SphereGeometry(0.035, 8, 6), inkFlat, [s * 0.09, eyeY, 0.25], null, body, 0);
    at(bow(0.07, 0.015, 6, 12, Math.PI), inkFlat, [0, 1.46, 0.24], [0, 0, Math.PI], body, 0);
    if (mask) for (const [r, more, mat] of [[0.2745, 0.035, inkFlat], [0.278, 0, toon(tint)]]) at(new THREE.SphereGeometry(r, 24, 4, Math.PI / 2 - 0.98 - more, 1.96 + more * 2, 1.27 - more, 0.38 + more * 2), mat, [0, 1.55, 0], null, body, 0); // round the head, with an ink edge
    if (glasses) for (const s of [-1, 1]) at(new THREE.TorusGeometry(0.06, 0.012, 6, 14), inkFlat, [s * 0.09, eyeY, 0.27], null, body, 0);
    if (cape) {
      // hung round the shoulders, wide and wavy at the hem; an inky sheet between two colored ones draws its edge
      for (const [out, more, mat] of [[0.009, 0, toon(cape, { side: THREE.DoubleSide })], [0, 0.022, inkBoth], [-0.009, 0, toon(cape, { side: THREE.DoubleSide })]]) at(drape(out, more), mat, [0, 0, 0], null, body, 0);
      at(new THREE.TorusGeometry(0.236, 0.024, 8, 28), toon(cape), [0, 1.27, 0], [Math.PI / 2, 0, 0], body, 0);
      for (const [size, q, R, mat] of [[0.15, 0.809, 0.274, inkFlat], [0.125, 0.809, 0.278, toon(tint)], [0.085, 0.42, 0.281, toon(suit)]]) at(badge(size, q, R), mat, [0, 0.99, 0], null, body, 0); // a star on a five-sided shield
    }
    if (apron) { for (const [r, a, h, mat] of [[0.2745, 0.87, 0.64, inkFlat], [0.279, 0.82, 0.6, toon(apron)]]) at(new THREE.CylinderGeometry(r, r, h, 18, 1, true, -a, a * 2), mat, [0, 0.78, 0], null, body, 0); at(new THREE.TorusGeometry(0.27, 0.016, 8, 30), toon(apron), [0, 0.86, 0], [Math.PI / 2, 0, 0], body, 0); }
    g.scale.setScalar(scale);
    g.userData.body = body;
    if (hit) at(new THREE.BoxGeometry(0.7, 1.9, 0.6), invisible, [0, 0.95, 0], null, g, 0);
    return g;
  }
  // Kitbag: a round black-and-white cat
  function cat() {
    const g = new THREE.Group();
    const black = toon('#2a2a2a'), white = toon('#ffffff');
    at(new THREE.SphereGeometry(0.22, 14, 10), black, [0, 0.2, 0], null, g, 0.02).scale.set(1, 0.85, 1.3);
    at(new THREE.SphereGeometry(0.16, 14, 10), black, [0, 0.42, 0.22], null, g, 0.02);
    at(new THREE.SphereGeometry(0.105, 18, 12), white, [0, 0.17, 0.2], null, g, 0).scale.set(0.95, 1.1, 1); // a white bib
    at(new THREE.SphereGeometry(0.018, 10, 8), toon(PINK), [0, 0.413, 0.386], null, g, 0).scale.set(1.25, 0.8, 0.7);
    for (const s of [-1, 1]) {
      at(new THREE.ConeGeometry(0.06, 0.12, 4), black, [s * 0.09, 0.57, 0.2], null, g, 0.01);
      at(new THREE.ConeGeometry(0.032, 0.07, 4), toon(PINK), [s * 0.09, 0.562, 0.229], null, g, 0);
      at(new THREE.SphereGeometry(0.036, 14, 10), toon(YELLOW), [s * 0.064, 0.462, 0.352], null, g, 0);
      at(new THREE.SphereGeometry(0.016, 10, 8), inkFlat, [s * 0.068, 0.463, 0.383], null, g, 0).scale.set(0.62, 1.5, 0.6);
      at(new THREE.SphereGeometry(0.042, 14, 10), white, [s * 0.034, 0.38, 0.36], null, g, 0).scale.set(1, 0.85, 0.75);
      for (const q of [-1, 1]) at(new THREE.CylinderGeometry(0.0028, 0.0028, 0.13, 5), inkFlat, [s * 0.125, 0.385 + q * 0.013, 0.368], [0, s * 0.35, Math.PI / 2 + s * q * 0.16], g, 0);
      at(new THREE.SphereGeometry(0.05, 14, 10), white, [s * 0.09, 0.045, 0.23], null, g, 0.008).scale.set(0.9, 0.75, 1.2); // white paws
    }
    const tail = at(new THREE.CapsuleGeometry(0.04, 0.4, 4, 8), black, [0, 0.35, -0.3], [-0.6, 0, 0], g, 0.012);
    g.userData.tail = tail;
    at(new THREE.TorusGeometry(0.12, 0.025, 6, 14), toon(RED), [0, 0.32, 0.18], [Math.PI / 2 - 0.4, 0, 0], g, 0);
    at(new THREE.BoxGeometry(0.8, 0.9, 0.9), invisible, [0, 0.35, 0], null, g, 0);
    return g;
  }
  // Snoozebot: a round tin robot with a feather duster
  function robot() {
    const g = new THREE.Group();
    const tin = toon('#c0c8d0');
    at(new THREE.CylinderGeometry(0.34, 0.38, 0.8, 16), tin, [0, 0.7, 0], null, g);
    at(new THREE.SphereGeometry(0.3, 16, 12), tin, [0, 1.32, 0], null, g);
    for (const s of [-1, 1]) at(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 12), toon('#5ad1ff'), [s * 0.1, 1.36, 0.28], [Math.PI / 2, 0, 0], g, 0.01);
    at(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 6), inkFlat, [0, 1.7, 0], null, g, 0);
    at(new THREE.SphereGeometry(0.05, 8, 6), toon(RED), [0, 1.86, 0], null, g, 0.01);
    for (const s of [-1, 1]) at(new THREE.CylinderGeometry(0.1, 0.12, 0.3, 10), toon('#7d858a'), [s * 0.16, 0.15, 0], null, g);
    at(new THREE.BoxGeometry(0.3, 0.12, 0.02), toon(YELLOW), [0, 0.85, 0.36], null, g, 0.01);
    const arm = add(new THREE.Group(), g); arm.position.set(0.4, 0.95, 0);
    at(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 8), tin, [0.15, 0, 0.1], [0, 0, -1.0], arm, 0.01);
    at(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), toon('#8a5a3a'), [0.35, 0.2, 0.15], [0, 0, -0.3], arm, 0);
    { // the duster: a collar, and rings of long feathers that arch up, out and over
      const plume = add(new THREE.Group(), arm), sets = [[], [], []]; plume.position.set(0.424, 0.439, 0.15); plume.rotation.z = -0.3;
      at(new THREE.CylinderGeometry(0.036, 0.028, 0.08, 12), toon(YELLOW), [0, 0, 0], null, plume, 0.009);
      const feather = (from, to, long, q) => { // the way it leans at its foot and at its tip
        const g2 = new THREE.SphereGeometry(1, 10, 14), v = g2.attributes.position, path = [[0, 0]]; for (let k = 1; k <= 40; k++) { const lean = from + (to - from) * (k / 40) ** 1.4; path.push([path[k - 1][0] + Math.sin(lean) * long / 40, path[k - 1][1] + Math.cos(lean) * long / 40]); }
        for (let k = 0; k < v.count; k++) { const t = (v.getY(k) + 1) / 2, a = Math.atan2(v.getZ(k), v.getX(k)), lean = from + (to - from) * t ** 1.4, wide = Math.sin(Math.PI * Math.min(1, t ** 1.5)) ** 0.6, [r, h] = path[Math.round(t * 40)], along = (t - 0.5) * 2 * q, off = Math.sin(a) * (0.012 * wide + q); v.setXYZ(k, Math.cos(a) * (0.046 * wide + q), h + Math.cos(lean) * along - Math.sin(lean) * off, r + Math.sin(lean) * along + Math.cos(lean) * off); }
        g2.computeVertexNormals(); return g2;
      };
      [[9, 0.75, 2.5, 0.27], [8, 0.5, 1.9, 0.27], [6, 0.3, 1.2, 0.26], [3, 0.12, 0.6, 0.25]].forEach(([n, from, to, long], j) => { for (let i = 0; i < n; i++) for (const hull of [0, 1]) sets[hull ? 2 : (i + j) % 2].push(feather(from, to, long, hull ? 0.007 : 0).rotateY(((i + (j % 2) / 2) / n) * Math.PI * 2).translate(0, 0.03, 0)); });
      sets.forEach((q, i) => at(mergeGeometries(q, false), [toon(PINK), toon('#ff9ec6'), INKMAT][i], [0, 0, 0], null, plume, 0));
    }
    g.userData.arm = arm;
    at(new THREE.BoxGeometry(0.8, 1.9, 0.8), invisible, [0, 0.95, 0], null, g, 0);
    return g;
  }
  // Professor Hush, sitting asleep: a round dressing gown, a nightcap, little spectacles
  function professor() {
    const g = new THREE.Group();
    const gown = toon('#4a8ad8');
    at(new THREE.SphereGeometry(0.45, 16, 12), gown, [0, 0.35, 0], null, g, 0.02).scale.set(1, 1.1, 0.9);
    at(new THREE.SphereGeometry(0.26, 28, 20), toon('#f2d2b0'), [0, 0.95, 0.02], null, g, 0.02);
    at(new THREE.ConeGeometry(0.24, 0.6, 14), toon('#7a6ad8'), [0.1, 1.3, -0.05], [0, 0, -0.7], g, 0.015);
    at(new THREE.SphereGeometry(0.07, 10, 8), toon('#ffffff'), [0.36, 1.42, -0.05], null, g, 0.01);
    for (const s of [-1, 1]) { at(new THREE.TorusGeometry(0.066, 0.01, 8, 24), inkFlat, [s * 0.092, 0.965, 0.285], [0, s * 0.24, 0], g, 0); at(bow(0.034, 0.009, 6, 14, Math.PI), inkFlat, [s * 0.092, 0.972, 0.264], [0, s * 0.35, Math.PI], g, 0); } // little round spectacles, eyes shut behind them
    at(new THREE.CylinderGeometry(0.009, 0.009, 0.06, 8), inkFlat, [0, 0.972, 0.298], [0, 0, Math.PI / 2], g, 0);
    at(new THREE.SphereGeometry(0.036, 14, 10), toon('#e8a88c'), [0, 0.915, 0.285], null, g, 0);
    at(new THREE.SphereGeometry(0.13, 24, 16), toon('#ffffff'), [0, 0.795, 0.185], null, g, 0.01).scale.set(1.35, 0.85, 0.8); // the beard
    for (const s of [-1, 1]) at(new THREE.SphereGeometry(0.06, 14, 10), toon('#ffffff'), [s * 0.055, 0.873, 0.268], [0, 0, s * -0.3], g, 0).scale.set(1.25, 0.5, 0.5);
    { // the book he fell asleep over, open and face down on his tummy, and his hands on it
      const book = add(new THREE.Group(), g); book.position.set(0, 0.555, 0.405); book.rotation.x = -0.36;
      for (const s of [-1, 1]) {
        const half = add(new THREE.Group(), book); half.rotation.y = s * 0.42;
        at(new THREE.BoxGeometry(0.19, 0.27, 0.016), toon(GREEN), [s * 0.095, 0, 0], null, half, 0.009); at(new THREE.BoxGeometry(0.178, 0.252, 0.03), toon('#fff7e0'), [s * 0.091, 0, -0.022], null, half, 0.005);
        if (s > 0) pic(0.16, 0.24, (c, w, h) => { c.fillStyle = GREEN; c.fillRect(0, 0, w, h); c.strokeStyle = YELLOW; c.lineWidth = w * 0.035; c.strokeRect(w * 0.06, h * 0.045, w * 0.88, h * 0.91); c.fillStyle = PAPER; c.strokeStyle = INK; c.lineJoin = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle'; [['1,001', 0.3, 0.24], ['QUIET', 0.53, 0.2], ['THINGS', 0.72, 0.17]].forEach(([t, y, k]) => { c.font = `${h * k}px Bangers, Impact, sans-serif`; c.lineWidth = h * 0.02; c.strokeText(t, w / 2, h * y, w * 0.76); c.fillText(t, w / 2, h * y, w * 0.76); }); }, [0.096, 0, 0.0095], 0, 256, { parent: half });
        at(new THREE.SphereGeometry(0.052, 14, 10), toon('#f2d2b0'), [s * 0.165, -0.06, -0.018], null, book, 0.009);
      }
    }
    return g;
  }
  function earmuffs() {
    const g = new THREE.Group();
    at(bow(0.2, 0.025, 6, 18, Math.PI), toon('#c0c8d0'), [0, 0, 0], null, g, 0.01);
    for (const s of [-1, 1]) at(new THREE.SphereGeometry(0.1, 12, 10), toon(PINK), [s * 0.2, 0, 0], null, g, 0.015).scale.set(0.7, 1, 1);
    return g;
  }
  // The ladder truck (truck.js) and its crew
  function truck() {
    const g = ladderTruck({ box, pic, gradientMap, inkMat: INKMAT, invisible, reach: LADDER_REACH });
    // firefighters riding along
    for (const s of [-1, 1]) {
      const ff = add(person({ suit: '#e8c070', hair: RED, skin: s > 0 ? '#f2c8a0' : '#8a5a3a', scale: 0.7, hit: false }), g);
      at(new THREE.CylinderGeometry(0.35, 0.37, 0.035, 26), toon(RED), [0, 1.655, -0.05], [-0.2, 0, 0], ff, 0.012); at(new THREE.BoxGeometry(0.12, 0.13, 0.03), toon(YELLOW), [0, 1.77, 0.235], [-0.45, 0, 0], ff, 0.01); // a helmet with a brim and a badge
      for (const y of [0.42, 0.98]) at(new THREE.CylinderGeometry(0.271, 0.271, 0.075, 24, 1, true), toon(YELLOW), [0, y, 0], null, ff, 0); // bright bands on the coat
      ff.position.set(s * 0.56, 1.4, s * 0.25 + 0.1); // (either side of the ladder)
    }
    at(new THREE.BoxGeometry(1.8, 2.0, 3.8), invisible, [0, 1.0, 0], null, g, 0);
    return g;
  }
}
export const LADDER_REACH = 4.306; // hinge to basket; raised 0.2225 rad, it reaches LADDER_TOP from TRUCK_PARK
export const LADDER_TILT = 0.2225;
void PAPER; void BLUE;
