// Guest Star's world: the House of the Open Flower, nine square chambers under one roof. The hall
// with its star floor and a ceiling of eight petals; the instrument room, the tile workshop, the
// scribe's room and the guest room round it; the kiln court and the mulberry garden, open to the
// sky, Linus's study and the last room in the corners. Everything solid is built with solid() or
// block(), so what you see is what stops you. Units are meters; -z is north, +x east, y up.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvasTexture } from '../kit.js';
import { mergeStatic } from '../../merge-static.js';
import * as D from './data.js';
import * as X from './textures.js';

const { HALL, FAR, ROOM_H, MIDDLE, DOOR, ROOMS } = D;
const H = Math.PI / 2;
// each chamber's own colors: its floor and its two star colors
const TINT = {
  hall: { floor: ['#8d7a5c', '#9c8968', '#76654a'], a: '#1d439c', b: '#14777c', gem: '#e3a02c' },
  n: { floor: ['#6f7f9c', '#7d8da9', '#5a6a88'], a: '#1d439c', b: '#28549f', gem: '#e3a02c' },
  e: { floor: ['#5f9792', '#6ca39d', '#4a807b'], a: '#14777c', b: '#1f9f9e', gem: '#e3a02c' },
  s: { floor: ['#b38c4c', '#bf9a5b', '#96733a'], a: '#a8701c', b: '#c98c25', gem: '#1d439c' },
  w: { floor: ['#96606a', '#a46d77', '#7d4c56'], a: '#8a3046', b: '#a83c52', gem: '#e3a02c' },
  ne: { floor: ['#a87355', '#b48062', '#8c5c41'], a: '#a4532f', b: '#b9673f', gem: '#efe4cb' },
  se: { floor: ['#7f9464', '#8ca172', '#697d50'], a: '#4d7f3b', b: '#5f9a4a', gem: '#e3a02c' },
  sw: { floor: ['#736a94', '#8178a3', '#5e557e'], a: '#4b3f86', b: '#6153a0', gem: '#e3a02c' },
  nw: { floor: ['#8e8a7d', '#9b978a', '#77736a'], a: '#101c44', b: '#1d439c', gem: '#efe4cb' },
};

export function buildWorld() {
  const root = new THREE.Group();
  root.name = 'guest-star';
  const interactables = [];
  const m = { doors: {}, discs: {}, runs: {}, wheels: {}, stars: {}, plaques: {}, rings: [], cranks: [], tiles: [], pieces: {}, stacks: [], shadeN: [], shadeE: [], lamps: {}, hooks: [], dials: {}, petals: [], ropes: [], lanterns: [], sayings: [] };
  const add = (o, parent = root) => { parent.add(o); return o; };
  const tag = (o, id, extra = {}) => { o.traverse((c) => Object.assign(c.userData, { id, ...extra })); interactables.push(o); return o; };
  const tex = (w, h, draw) => { const t = canvasTexture(w, h, draw); const again = t.userData.redraw; let last; t.userData.redraw = (o) => { last = o ?? last; again(last); }; /* a font that loads late redraws the latest picture */ document.fonts?.ready.then(() => t.userData.redraw()).catch(() => {}); return t; };
  const repeatTex = (w, h, draw) => { const t = tex(w, h, draw); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

  // ----- Materials: matte, nothing brighter than cream -----
  const cache = new Map();
  const M = (color, o = {}) => {
    const key = `${color}|${JSON.stringify(o)}`;
    if (!o.map && cache.has(key)) return cache.get(key);
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...o });
    if (!o.map) cache.set(key, mat);
    return mat;
  };
  const picMat = (t) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.92, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.12 });
  const UNSEEN = new THREE.MeshBasicMaterial({ visible: false });

  const WALLM = M('#cdbb95'), CEDAR = M(X.CEDAR), DARKW = M('#3e2212'), BRASS = M(X.BRASS, { roughness: 0.55, metalness: 0.25 }), COBALT = M(X.COBALT), NIGHT = M(X.NIGHT), CREAM = M('#e6d9bc'), TURQ = M(X.TURQ), SAFF = M(X.SAFF), CRIM = M(X.CRIMSON), LEAF = M(X.LEAF), CLAY = M(X.CLAY), GROOVE = M('#6b5a35'), STONE = M('#a99a7d');
  const WOOD = M('#ffffff', { map: repeatTex(256, 256, (c, w, h) => X.drawCedar(c, w, h, '#84532f')) });
  const PLASTERM = M('#ffffff', { map: repeatTex(256, 256, X.drawPlaster), roughness: 1 });
  const FRIEZEM = M('#ffffff', { map: repeatTex(1024, 256, X.drawFriezePlain) });
  const FLAME = new THREE.MeshBasicMaterial({ color: '#ffd58a' });

  // ----- Shapes. bake(): drawn only, merged by material. solid(): stops you and your aim. block(): both. -----
  const baked = new Map();
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  const bake = (geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], scale = null) => {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    g = g.applyMatrix4(m4.compose(new THREE.Vector3(...pos), q4.setFromEuler(e4.set(...rot)), scale ? new THREE.Vector3(...scale) : one));
    if (!baked.has(mat)) baked.set(mat, []);
    baked.get(mat).push(g);
  };
  const boxGeo = (w, h, d, t = 0) => { // t: meters per texture repeat (0: the whole picture on each face)
    const g = new THREE.BoxGeometry(w, h, d);
    if (t) { const uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let i = 0; i < uv.count; i++) { const [a, b] = dims[Math.floor(i / 4)]; uv.setXY(i, uv.getX(i) * a / t, uv.getY(i) * b / t); } }
    return g;
  };
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const bb = (a, b, mat, t = 0) => bake(boxGeo(b[0] - a[0], b[1] - a[1], b[2] - a[2], t), mat, mid(a, b));
  const shades = [];
  const shade = (x0, z0, x1, z1, k = 0.28) => shades.push([x0 - k, z0 - k, x1 + k, z1 + k]);
  const solid = (a, b, { parent = root, ground = true } = {}) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(b[0] - a[0], b[1] - a[1], b[2] - a[2]), UNSEEN);
    o.position.set(...mid(a, b));
    o.userData.collider = true; o.userData.blocksAim = true;
    if (ground && parent === root && a[1] <= 0.05 && a[1] > -0.2) shade(a[0], a[2], b[0], b[2]);
    return add(o, parent);
  };
  // over a counter with something on it: you can aim through, but you can't climb up
  const keepOff = (a, b, parent = root) => { const o = solid(a, b, { parent, ground: false }); o.userData.blocksAim = false; return o; };
  const block = (a, b, mat, t = 0) => { bb(a, b, mat, t); return solid(a, b); };
  const cyl = (r, h, mat, pos, rot, seg = 24, r2 = r) => bake(new THREE.CylinderGeometry(r2, r, h, seg), mat, pos, rot);
  const ball = (r, mat, pos, scale, seg = 16) => bake(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)), mat, pos, undefined, scale);
  const floor = (x0, x1, z0, z1, y, mat, t, down = false) => {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
    if (t) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / t, uv.getY(i) * (z1 - z0) / t); }
    bake(g, mat, [(x0 + x1) / 2, y, (z0 + z1) / 2], [down ? Math.PI / 2 : -Math.PI / 2, 0, 0]);
  };
  const mesh = (geo, mat, pos = [0, 0, 0], parent = root, rot = [0, 0, 0]) => { const o = new THREE.Mesh(geo, mat); o.position.set(...pos); o.rotation.set(...rot); return add(o, parent); };
  const pic = (w, h, draw, pos, rot = [0, 0, 0], px = 512, parent = root) => {
    const t = tex(px, Math.max(2, Math.round((px * h) / w)), draw);
    const o = mesh(new THREE.PlaneGeometry(w, h), picMat(t), pos, parent, rot);
    o.userData.tex = t;
    return o;
  };
  const hit = (a, b, id, extra, parent = root) => { const o = mesh(new THREE.BoxGeometry(b[0] - a[0], b[1] - a[1], b[2] - a[2]), UNSEEN, mid(a, b), parent); return tag(o, id, extra); };

  // One moving thing made of many plain parts: its parts merged by material, so it draws in a few calls
  const fuse = (g) => {
    g.updateMatrixWorld(true);
    const inv = g.matrixWorld.clone().invert(), by = new Map();
    g.traverse((o) => { if (o.isMesh && !o.material.map && o.material.visible && !o.userData.id && !o.userData.collider) { if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(o); } });
    for (const [mat, list] of by) {
      if (list.length < 2) continue;
      const geos = list.map((o) => { const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); return q.applyMatrix4(m4.multiplyMatrices(inv, o.matrixWorld)); });
      const o = mesh(mergeGeometries(geos, false), mat, [0, 0, 0], g); o.raycast = () => {};
      for (const q of list) q.removeFromParent();
    }
  };

  // ---------- Places on a wall, as seen from inside a chamber ----------
  // side 0 north, 1 east, 2 south, 3 west; u: meters to the right of the wall's middle; d: out from it
  const halfW = (id) => (Math.abs(ROOMS[id].at[0]) < 1 ? HALL : (FAR - HALL - D.WALL) / 2), halfD = (id) => (Math.abs(ROOMS[id].at[1]) < 1 ? HALL : (FAR - HALL - D.WALL) / 2);
  const YAW = [0, -H, Math.PI, H];
  const on = (id, side, u, y, d = 0.02) => { const [cx, cz] = ROOMS[id].at, a = halfW(id), b = halfD(id); return [[cx + u, y, cz - b + d], [cx + a - d, y, cz + u], [cx - u, y, cz + b - d], [cx - a + d, y, cz - u]][side]; };
  const wallLen = (id, side) => 2 * (side % 2 ? halfD(id) : halfW(id));
  const panel = (id, side, u0, u1, y0, y1, mat, d = 0.015, per = 0, perY = per) => { const g = new THREE.PlaneGeometry(u1 - u0, y1 - y0); if (per) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (u1 - u0) / per, uv.getY(i) * (y1 - y0) / perY); } bake(g, mat, on(id, side, (u0 + u1) / 2, (y0 + y1) / 2, d), [0, YAW[side], 0]); };
  const wallPic = (id, side, u, y, w, h, draw, px = 512, d = 0.052) => pic(w, h, draw, on(id, side, u, y, d), [0, YAW[side], 0], px);
  const trimBox = (id, side, u0, u1, y0, y1, mat, thick) => { const a = on(id, side, u0, y0, 0), b = on(id, side, u1, y1, thick); bb([0, 1, 2].map((i) => Math.min(a[i], b[i])), [0, 1, 2].map((i) => Math.max(a[i], b[i])), mat); };

  // ---------- Light: warm lamps, a little moon ----------
  add(new THREE.HemisphereLight('#ffe9c6', '#a08a70', 2.1));
  const moon = add(new THREE.DirectionalLight('#c9d8ff', 0.5)); moon.position.set(12, 24, 9);
  for (const [x, z, k] of [[0, 0, 13], [0, -MIDDLE, 11], [MIDDLE, 0, 11], [0, MIDDLE, 11], [-MIDDLE, 0, 11]]) { const l = add(new THREE.PointLight('#ffb866', k, 13, 1.6)); l.position.set(x, 2.7, z); }

  // ---------- The ground, the floors, the walls ----------
  solid([-17, -0.5, -17], [17, 0, 17], { ground: false });
  const GAPS = [-MIDDLE, 0, MIDDLE];
  const wallRun = (axis, at) => { // one long wall with three doorways: axis 'z' runs north to south at x = at
    let from = -FAR; const lo = at - D.WALL / 2, hi = at + D.WALL / 2, put = (a, b, y0, y1) => { if (axis === 'z') block([lo, y0, a], [hi, y1, b], WALLM); else for (const [p, q] of cut(a, b)) block([p, y0, lo], [q, y1, hi], WALLM); };
    for (const g of GAPS) { put(from, g - DOOR.half, 0, ROOM_H); put(g - DOOR.half, g + DOOR.half, DOOR.h, ROOM_H); from = g + DOOR.half; }
    put(from, FAR, 0, ROOM_H);
  };
  // (the walls that run east to west stop where the others cross them)
  const cut = (a, b) => { let parts = [[a, b]]; for (const x of [-6.2, 6.2]) parts = parts.flatMap(([p, q]) => (p < x - 0.2 && q > x + 0.2 ? [[p, x - 0.2], [x + 0.2, q]] : [[p, q]])); return parts; };
  for (const s of [-6.2, 6.2]) { wallRun('z', s); wallRun('x', s); }
  block([-FAR - 0.4, 0, -FAR - 0.4], [FAR + 0.4, ROOM_H, -FAR], WALLM); block([-FAR - 0.4, 0, FAR], [FAR + 0.4, ROOM_H, FAR + 0.4], WALLM);
  block([-FAR - 0.4, 0, -FAR], [-FAR, ROOM_H, FAR], WALLM); block([FAR, 0, -FAR], [FAR + 0.4, ROOM_H, FAR], WALLM);
  // the coping you see from the two open courts
  for (const [x0, x1, z0, z1] of [[6, 15.8, -15.8, -15.3], [15.3, 15.8, -15.8, -6], [6, 15.8, 15.3, 15.8], [15.3, 15.8, 6, 15.8], [6, 6.5, -15.8, -6], [6, 6.5, 6, 15.8], [6, 15.8, -6.5, -6], [6, 15.8, 6, 6.5]]) bb([x0, ROOM_H, z0], [x1, ROOM_H + 0.14, z1], CLAY);

  const CEIL = M('#ffffff', { map: repeatTex(512, 512, X.drawCeiling), roughness: 1 });
  const FRIEZE_ON = { n: { 0: { cross: D.FRIEZES[0].cross, signs: true } }, ne: { 0: { cross: D.FRIEZES[1].cross }, 1: { cross: D.FRIEZES[2].cross } }, e: { 1: { cross: D.FRIEZES[3].cross } }, se: { 1: 'fan' } };
  const doorOn = (id, side) => D.DOORS.find((q) => { const p = on(id, side, 0, 0, -0.2); return (q.a === id || q.b === id) && Math.hypot(q.at[0] - p[0], q.at[1] - p[2]) < 0.4; });
  const [FY0, FY1] = D.FRIEZE_Y;
  for (const id of Object.keys(ROOMS)) {
    const [cx, cz] = ROOMS[id].at, a = halfW(id), b = halfD(id), c = TINT[id];
    const FLOOR = M('#ffffff', { map: repeatTex(256, 256, (g, w, h) => X.drawFloor(g, w, h, { a: c.floor[0], b: c.floor[1], line: c.floor[2] })), roughness: 0.95 });
    floor(cx - a - 0.2, cx + a + 0.2, cz - b - 0.2, cz + b + 0.2, 0, FLOOR, 2);
    if (!ROOMS[id].sky && id !== 'hall') floor(cx - a, cx + a, cz - b, cz + b, ROOM_H - 0.01, CEIL, 2.2, true);
    const DADO = M('#ffffff', { map: repeatTex(512, 512, (g, w, h) => X.drawTiles(g, w, h, c)), roughness: 0.8 });
    for (let side = 0; side < 4; side++) {
      const L = wallLen(id, side) / 2, door = doorOn(id, side), spans = door ? [[-L, -1.42], [1.42, L]] : [[-L, L]];
      for (const [u0, u1] of spans) { trimBox(id, side, u0, u1, 0, 0.14, DARKW, 0.045); panel(id, side, u0, u1, 0.14, 1.2, DADO, 0.02, 1.06); trimBox(id, side, u0, u1, 1.2, 1.28, BRASS, 0.04); panel(id, side, u0, u1, 1.28, FY0, PLASTERM, 0.015, 1.2); }
      const f = FRIEZE_ON[id]?.[side];
      trimBox(id, side, -L, L, FY0 - 0.07, FY0, CEDAR, 0.06); trimBox(id, side, -L, L, FY1, FY1 + 0.07, CEDAR, 0.06);
      if (!f) panel(id, side, -L, L, FY0, FY1, FRIEZEM, 0.02, 4, FY1 - FY0); // (four stars to four meters)
      else if (f !== 'fan') { const t = tex(3072, Math.round(3072 / (2 * L)), (g, w, h) => X.drawThreads(g, w, h, f)); t.anisotropy = 16; bake(new THREE.PlaneGeometry(2 * L, FY1 - FY0), M('#ffffff', { map: t }), on(id, side, 0, (FY0 + FY1) / 2, 0.02), [0, YAW[side], 0]); }
      else { const y0 = 2.12, h = FY1 - y0, t = tex(3072, Math.round((3072 * h) / (2 * L)), (g, w, q) => X.drawFan(g, w, q, { hooksAt: [0, 1, 2, 3, 4, 5].map((i) => (D.hookAt(i)[2] - (cz - b)) / (2 * L)), friezeH: (FY1 - FY0) / h })); const o = mesh(new THREE.PlaneGeometry(2 * L, h), new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, roughness: 0.9 }), on(id, side, 0, (y0 + FY1) / 2, 0.03), root, [0, YAW[side], 0]); o.userData.keep = true; o.raycast = () => {}; }
      panel(id, side, -L, L, FY1 + 0.07, ROOM_H, PLASTERM, 0.015, 1.2);
      if (door) { // a plain wooden frame with rounded corners round the opening
        const sh = new THREE.Shape(); sh.moveTo(-1.42, 0); sh.lineTo(-1.42, 3.06); sh.lineTo(1.42, 3.06); sh.lineTo(1.42, 0); sh.lineTo(1.1, 0); sh.lineTo(1.1, 2.4); sh.quadraticCurveTo(1.1, 2.7, 0.8, 2.7); sh.lineTo(-0.8, 2.7); sh.quadraticCurveTo(-1.1, 2.7, -1.1, 2.4); sh.lineTo(-1.1, 0); sh.closePath();
        bake(new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false }), M(c.a), on(id, side, 0, 0, 0.002), [0, YAW[side], 0]);
        for (const u of [-1.26, 1.26]) for (const y of [0.5, 1.1, 1.7, 2.3]) { const g = new THREE.CircleGeometry(0.07, 20); bake(g, SAFF, on(id, side, u, y, 0.058), [0, YAW[side], 0]); }
        const other = door.a === id ? door.b : door.a; // the plaque over a door names the room behind it
        const o = wallPic(id, side, 0, 2.86, 1.7, 0.3, (g, w, h, s) => X.drawPlaque(g, w, h, ROOMS[other].name, s?.lit), 768, 0.066); (m.plaques[other] ??= []).push(o);
      }
    }
  }

  // ---------- Doors: cedar screens that fold up into the wall ----------
  const DOORM = M('#ffffff', { map: tex(512, 628, X.drawDoor) });
  for (const d of D.DOORS) {
    const g = new THREE.Group(); g.position.set(d.at[0], DOOR.h, d.at[1]); if (d.dir === 'z') g.rotation.y = H; add(g);
    const o = mesh(new THREE.BoxGeometry(DOOR.half * 2, DOOR.h, 0.12), DOORM, [0, -DOOR.h / 2, 0], g);
    const s = d.dir === 'x' ? solid([d.at[0] - DOOR.half, 0, d.at[1] - 0.08], [d.at[0] + DOOR.half, DOOR.h, d.at[1] + 0.08], { ground: false }) : solid([d.at[0] - 0.08, 0, d.at[1] - DOOR.half], [d.at[0] + 0.08, DOOR.h, d.at[1] + DOOR.half], { ground: false });
    tag(o, 'door', { door: d.id }); tag(s, 'door', { door: d.id });
    m.doors[d.id] = { g, s, k: 0 };
  }

  // ---------- The floors that turn, and the brass lines between them ----------
  const runMat = () => new THREE.MeshStandardMaterial({ color: '#9b7a3c', roughness: 0.7, emissive: '#ffc862', emissiveIntensity: 0 });
  const strip = (a, b, mat, y, parent = root) => { const w = 0.11, o = mesh(new THREE.BoxGeometry(Math.max(w * 2, Math.abs(b[0] - a[0])), 0.008, Math.max(w * 2, Math.abs(b[1] - a[1]))), mat, [(a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2], parent); o.raycast = () => {}; return o; };
  const OUT = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  for (const id of D.DISC_IDS) {
    const [cx, cz] = ROOMS[id].at, g = new THREE.Group(); g.position.set(cx, 0, cz); add(g);
    const t = tex(1024, 1024, (c, w, h) => X.drawDisc(c, w, h, { a: TINT[id].b, b: TINT[id].a, gem: TINT[id].gem }));
    const o = mesh(new THREE.CircleGeometry(D.DISC_R, 64), new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }), [0, 0.014, 0], g, [-H, 0, 0]); o.raycast = () => {};
    const mat = runMat();
    for (const s of D.DISCS[id]) strip([OUT[s][0] * 0.3, OUT[s][1] * 0.3], [OUT[s][0] * D.DISC_R, OUT[s][1] * D.DISC_R], mat, 0.024, g);
    const hub = mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.008, 8), mat, [0, 0.025, 0], g); hub.raycast = () => {};
    m.discs[id] = { g, mat, turn: null };
    const w = D.WHEELS[id], wg = new THREE.Group(); wg.position.set(w[0], 0, w[2]); add(wg);
    cyl(0.13, 0.86, CEDAR, [w[0], 0.43, w[2]], undefined, 8, 0.1); cyl(0.2, 0.06, BRASS, [w[0], 0.03, w[2]], undefined, 8);
    const top = new THREE.Group(); top.position.y = 0.95; wg.add(top);
    mesh(new THREE.TorusGeometry(0.22, 0.028, 8, 32), BRASS, [0, 0, 0], top, [H, 0, 0]); for (let k = 0; k < 4; k++) mesh(new THREE.BoxGeometry(0.44, 0.03, 0.03), BRASS, [0, 0, 0], top, [0, (k * Math.PI) / 4, 0]); mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.12, 12), BRASS, [0, -0.02, 0], top); mesh(new THREE.SphereGeometry(0.045, 12, 8), SAFF, [0.22, 0.02, 0], top);
    solid([w[0] - 0.16, 0, w[2] - 0.16], [w[0] + 0.16, 1.0, w[2] + 0.16]).userData.blocksAim = false; tag(wg, 'wheel', { floor: id }); hit([w[0] - 0.27, 0.3, w[2] - 0.27], [w[0] + 0.27, 1.12, w[2] + 0.27], 'wheel', { floor: id });
    m.wheels[id] = top;
  }
  { // the last room's floor doesn't turn; its line runs in from the south
    const [cx, cz] = ROOMS.nw.at, t = tex(1024, 1024, (c, w, h) => X.drawDisc(c, w, h, { a: TINT.nw.b, b: TINT.nw.a, gem: TINT.nw.gem })); const o = mesh(new THREE.CircleGeometry(D.DISC_R, 64), new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }), [cx, 0.014, cz], root, [-H, 0, 0]); o.raycast = () => {}; o.userData.keep = true;
  }
  // from the edge of each turning floor to the doorways round it
  const runs = (id, side) => { const [cx, cz] = ROOMS[id].at, far = side % 2 ? halfW(id) : halfD(id), [ox, oz] = OUT[side], from = id === 'hall' ? 3.62 : D.DISC_R + 0.02; m.runs[`${id}${side}`] = strip([cx + ox * from, cz + oz * from], [cx + ox * (far + 0.2), cz + oz * (far + 0.2)], runMat(), 0.01); };
  for (const id of [...D.DISC_IDS, 'nw']) for (let s = 0; s < 4; s++) if (doorOn(id, s)) runs(id, s);
  for (const s of D.HALL_LINES) runs('hall', s);

  // ---------- The hall ----------
  {
    const t = tex(1400, 1400, (c, w, h, s) => X.drawStarFloor(c, w, h, s)); t.anisotropy = 16;
    // (it lights itself more than the lamps do: the one overhead made the middle stars glow, on High only, like a clue some couldn't see)
    m.starFloor = mesh(new THREE.PlaneGeometry(7, 7), new THREE.MeshLambertMaterial({ map: t, color: '#7a7a7a', emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.5 }), [0, 0.012, 0], root, [-H, 0, 0]); m.starFloor.userData.tex = t; m.starFloor.raycast = () => {};
    for (const side of [0, 2]) m.sayings.push(wallPic('hall', side, 3.3, 2.56, 3.6, 0.98, X.drawSaying, 1536));
    // the candle clock: a brass tower, a candle that sinks, a brass robin that lets a ball fall
    block([4.25, 0, -5.5], [5.35, 0.9, -4.45], WOOD, 1); bb([4.21, 0.9, -5.54], [5.39, 0.915, -4.41], CEDAR); solid([4.7, 0.9, -5.5], [5.35, 2.35, -4.9], { ground: false });
    bb([4.75, 0.915, -5.45], [5.3, 1.1, -4.95], BRASS); for (const [x, z] of [[4.8, -5.4], [5.25, -5.4], [4.8, -5.0], [5.25, -5.0]]) cyl(0.022, 1.0, BRASS, [x, 1.6, z], undefined, 10); bb([4.73, 2.08, -5.47], [5.32, 2.16, -4.93], BRASS); cyl(0.2, 0.08, COBALT, [5.025, 2.2, -5.2], undefined, 24, 0.17);
    m.candle = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.8, 20), M('#eee0bb'), [5.025, 1.1, -5.2]); m.candle.geometry.translate(0, 0.4, 0); m.flame = mesh(new THREE.SphereGeometry(0.035, 10, 8), FLAME, [5.025, 1.95, -5.2]); m.flame.scale.y = 1.7;
    m.balls = Array.from({ length: D.CANDLE_BALLS }, (_, i) => mesh(new THREE.SphereGeometry(0.03, 12, 8), SAFF, [4.83 + (i % 6) * 0.078, 2.19 + Math.floor(i / 6) * 0.06, -4.96]));
    cyl(0.16, 0.05, BRASS, [4.98, 0.94, -4.68], undefined, 20, 0.2); // the bowl the balls fall in
    ball(0.055, BRASS, [4.72, 2.22, -4.96], [1, 0.8, 1.2]); bake(new THREE.ConeGeometry(0.02, 0.07, 8), SAFF, [4.72, 2.22, -4.87], [H, 0, 0]);
    hit([4.72, 0.95, -5.5], [5.34, 2.35, -4.88], 'clock');
    // the apples, Posy's corner, the book on its stand
    block([4.2, 0, 4.3], [5.4, 0.44, 5.4], WOOD, 1); bb([4.16, 0.44, 4.26], [5.44, 0.455, 5.44], COBALT); cyl(0.17, 0.06, TURQ, [5.1, 0.485, 5.05], undefined, 20, 0.24); for (let i = 0; i < 9; i++) ball(0.055, CRIM, [5.1 + Math.cos(i * 0.9) * (i < 7 ? 0.13 : 0.04), 0.54 + (i < 7 ? 0 : 0.06), 5.05 + Math.sin(i * 0.9) * (i < 7 ? 0.13 : 0.04)]); cyl(0.05, 0.13, CREAM, [4.42, 0.52, 5.15], undefined, 14, 0.035); keepOff([4.85, 0.44, 4.8], [5.38, 0.75, 5.38]);
    m.posy = person({ at: [D.POSY[0], 0.2, D.POSY[2]], yaw: -Math.PI / 4, size: 0.62, color: '#2f9f8f', kid: true }); tag(m.posy, 'posy'); block([-5.35, 0, 4.0], [-4.15, 0.2, 5.2], WOOD, 1); bb([-5.4, 0.02, 3.95], [-4.1, 0.08, 5.25], CEDAR); solid([-4.98, 0.2, 4.37], [-4.52, 1.25, 4.83], { ground: false }).userData.blocksAim = false;
    cyl(0.16, 0.9, CEDAR, [-5.1, 0.45, -5.1], undefined, 8, 0.12); const bk = new THREE.Group(); bk.position.set(-5.1, 1.0, -5.1); bk.rotation.y = Math.PI / 4; add(bk); mesh(new THREE.BoxGeometry(0.62, 0.04, 0.46), CEDAR, [0, 0, 0], bk, [0.42, 0, 0]); for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.26, 0.05, 0.36), CREAM, [s * 0.135, 0.045, 0.01], bk, [0.42, 0, s * 0.07]);
    // its open pages: a little drawing and lines of handwriting, and a ribbon
    for (const s of [-1, 1]) { const page = mesh(new THREE.PlaneGeometry(0.235, 0.335), M('#ffffff', { map: tex(256, 366, (c, w, h) => { c.fillStyle = X.CREAM; c.fillRect(0, 0, w, h); const r = X.rnd(s + 5); c.strokeStyle = '#4a4468'; c.lineWidth = 3; c.lineCap = 'round'; const from = s < 0 ? 0.5 : 0.1; if (s < 0) { X.star(c, w * 0.62, h * 0.24, 30, X.SAFF, 0); c.beginPath(); for (let i = 0; i < 4; i++) { c.moveTo(w * 0.5, h * (0.25 + i * 0.012)); c.quadraticCurveTo(w * 0.3, h * (0.2 + i * 0.03), w * 0.14, h * (0.16 + i * 0.05)); } c.stroke(); } for (let y = from; y < 0.92; y += 0.075) { c.beginPath(); let x = w * 0.12; c.moveTo(x, h * y); while (x < w * (0.7 + r() * 0.18)) { const l = 8 + r() * 10; c.quadraticCurveTo(x + l * 0.5, h * y - 5 - r() * 6, x + l, h * y); x += l; } c.stroke(); } }) }), [s * 0.135, 0.071, 0.01], bk, [0, 0, 0]); page.rotation.set(-H + 0.42, s * 0.07, 0); page.position.y = 0.045 + 0.0275; page.raycast = () => {}; }
    mesh(new THREE.BoxGeometry(0.018, 0.004, 0.2), CRIM, [0.02, 0.0, 0.24], bk, [0.9, 0, 0]).raycast = () => {};
    solid([-5.36, 0, -5.36], [-4.84, 1.05, -4.84]).userData.blocksAim = false; tag(bk, 'book'); hit([-5.42, 0.75, -5.42], [-4.78, 1.3, -4.78], 'book');
    // Linus, once he's up
    m.linusUp = person({ at: D.LINUS_HALL, yaw: -Math.PI * 0.75, size: 0.92, color: '#4b3f86', old: true }); m.linusUp.visible = false; tag(m.linusUp, 'linus-up'); m.linusSolid = solid([D.LINUS_HALL[0] - 0.26, 0, D.LINUS_HALL[2] - 0.26], [D.LINUS_HALL[0] + 0.26, 1.5, D.LINUS_HALL[2] + 0.26], { ground: false, parent: m.linusUp }); m.linusSolid.position.set(0, 0.75, 0); m.linusSolid.userData.collider = false; m.linusSolid.userData.blocksAim = false;
  }
  // What hangs in the hall hangs from its walls: the ceiling folds away at the end
  const bracket = (wall, tip, r) => {
    const d = [tip[0] - wall[0], tip[2] - wall[2]], l = Math.hypot(...d), g = new THREE.Group(); g.position.set(...wall); g.rotation.y = Math.atan2(d[0], d[1]); add(g);
    const rod = (y0, z0, y1, z1, q) => mesh(new THREE.CylinderGeometry(q, q, Math.hypot(y1 - y0, z1 - z0), 8), BRASS, [0, (y0 + y1) / 2, (z0 + z1) / 2], g, [Math.atan2(z1 - z0, y1 - y0), 0, 0]);
    rod(0, -0.03, 0, l + r * 2, r); mesh(new THREE.SphereGeometry(r * 1.9, 12, 8), BRASS, [0, 0, l + r * 2], g);
    if (l > 1.2) { rod(-0.42, 0, 0, l * 0.5, r * 0.8); mesh(new THREE.BoxGeometry(0.12, 0.56, 0.04), CEDAR, [0, -0.22, 0.01], g); }
    g.traverse((o) => { o.raycast = () => {}; });
  };
  // A star for every chamber, high in the hall: over its door, or in its corner
  for (const [k, r] of [...D.CHAMBERS.map(([k, , r]) => [k, r]), ['last', 'nw']]) {
    const [x, z] = ROOMS[r].at, side = Math.abs(x) < 1 || Math.abs(z) < 1, p = side ? [Math.sign(x) * 5.86, 3.65, Math.sign(z) * 5.86] : [Math.sign(x) * 5.25, 3.65, Math.sign(z) * 5.25];
    const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 + Math.PI / 2, q = i % 2 ? 0.24 : 0.43; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
    const o = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: '#767b92', emissive: '#ffb84a', emissiveIntensity: 0, roughness: 0.7 }), p); o.lookAt(0, 3.65, 0); m.stars[k] = o;
    if (!side) { cyl(0.012, 0.46, BRASS, [p[0], 4.23, p[2]], undefined, 6); bracket([Math.sign(p[0]) * 5.97, 4.44, Math.sign(p[2]) * 5.97], [p[0], 4.44, p[2]], 0.02); }
  }

  // ---------- The flower roof ----------
  {
    const P = [[0, 6], [6, 6], [6, 0], [6, -6], [0, -6], [-6, -6], [-6, 0], [-6, 6]], NUM = ['I', 'II', 'III', 'IV'];
    const PT = repeatTex(512, 512, X.drawCeiling), PETS = ['#ffffff', '#7fb0ff'].map((color) => new THREE.MeshLambertMaterial({ color, map: PT, emissive: color, emissiveMap: PT, emissiveIntensity: 0.5 })), LIP = new THREE.MeshLambertMaterial({ color: '#c98c25', emissive: '#7a4f10', emissiveIntensity: 0.6 }), DARK = new THREE.MeshBasicMaterial({ color: '#05070f' });
    for (let i = 0; i < 8; i++) {
      const a = P[i], b = P[(i + 1) % 8], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, g = new THREE.Group(); // hinged on its outer edge
      g.position.set(mx, ROOM_H - 0.02, mz); const yaw = Math.atan2(mx - (Math.abs(mx) < 5.9 ? mx : 0), mz - (Math.abs(mz) < 5.9 ? mz : 0)); g.rotation.y = yaw; add(g);
      const leaf = new THREE.Group(); g.add(leaf);
      const inv = (x, z) => { const dx = x - mx, dz = z - mz; return [dx * Math.cos(-yaw) + dz * Math.sin(-yaw), -dx * Math.sin(-yaw) + dz * Math.cos(-yaw)]; };
      const A = inv(...a), B = inv(...b), C = inv(0, 0), sh = new THREE.Shape([A, B, C].map(([x, z]) => new THREE.Vector2(x, z)));
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false }); geo.rotateX(H); const uv = geo.attributes.uv, pos = geo.attributes.position; for (let k = 0; k < uv.count; k++) uv.setXY(k, pos.getX(k) / 2.2, pos.getZ(k) / 2.2);
      mesh(geo, PETS[i % 2], [0, 0.03, 0], leaf);
      const lip = (E, y) => { // the gold edge of a petal that lies on top, along its side from E to the middle
        const dx = C[0] - E[0], dz = C[1] - E[1], l = Math.hypot(dx, dz), cen = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3]; let nx = -dz / l, nz = dx / l; if ((cen[0] - E[0]) * nx + (cen[1] - E[1]) * nz < 0) { nx = -nx; nz = -nz; }
        const o = mesh(new THREE.BoxGeometry(l - 0.9, 0.05, 0.2), LIP, [E[0] + dx * 0.47 + nx * 0.13, y, E[1] + dz * 0.47 + nz * 0.13], leaf, [0, -Math.atan2(dz, dx), 0]); mesh(new THREE.BoxGeometry(l - 0.6, 0.03, 0.06), DARK, [E[0] + dx * 0.48, y + 0.02, E[1] + dz * 0.48], leaf, [0, -Math.atan2(dz, dx), 0]); void o;
        for (let k = 0; k < 6; k++) mesh(new THREE.BoxGeometry(0.1, 0.05, 0.12), CREAM, [E[0] + dx * (0.12 + k * 0.14) + nx * 0.29, y, E[1] + dz * (0.12 + k * 0.14) + nz * 0.29], leaf, [0, -Math.atan2(dz, dx), 0]);
      };
      if (D.OVER[i]) lip(B, -0.045); if (!D.OVER[(i + 7) % 8]) lip(A, -0.045);
      const cen = [(A[0] + B[0]) / 2 * 0.62 + C[0] * 0.38, (A[1] + B[1]) / 2 * 0.62 + C[1] * 0.38], num = mesh(new THREE.CircleGeometry(0.52, 24), new THREE.MeshStandardMaterial({ map: tex(256, 256, (c, w) => { c.fillStyle = X.NIGHT; c.fillRect(0, 0, w, w); X.star(c, w / 2, w / 2, w * 0.47, X.CRIMSON, 6); c.textAlign = 'center'; c.textBaseline = 'middle'; X.fitText(c, NUM[i % 4], w / 2, w / 2 + 8, w * 0.5, '110px "Grandstander", sans-serif', X.CREAM, 700); }), roughness: 0.9 }), [cen[0], -0.05, cen[1]], leaf, [H, 0, Math.PI]); num.raycast = () => {};
      m.petals[i] = leaf; fuse(leaf);
      // its rope, down the wall under it
      const [rx, , rz] = D.ROPES[i], rg = new THREE.Group(); rg.position.set(rx, 0, rz); add(rg);
      const cord = mesh(new THREE.CylinderGeometry(0.022, 0.022, 3.03, 8), M('#c9b083'), [0, 2.965, 0], rg), ring = mesh(new THREE.TorusGeometry(0.1, 0.022, 8, 24), BRASS, [0, 1.36, 0], rg); void cord; void ring;
      cyl(0.09, 0.05, BRASS, [rx, 0.025, rz], undefined, 12); cyl(0.05, 0.9, CEDAR, [rx, 0.47, rz], undefined, 8, 0.04); ball(0.055, SAFF, [rx, 0.95, rz]);
      const tagm = mesh(new THREE.CircleGeometry(0.13, 20), num.material, [0, 1.68, 0], rg); tagm.rotation.y = [Math.PI, Math.PI, -H, -H, 0, 0, H, H][i]; if ([1, 2].includes(i)) tagm.rotation.y = -H; if ([5, 6].includes(i)) tagm.rotation.y = H; if ([3, 4].includes(i)) tagm.rotation.y = 0; if ([0, 7].includes(i)) tagm.rotation.y = Math.PI; const back = tagm.clone(); back.position.z = 0; void back;
      tagm.translateZ(0.03);
      solid([rx - 0.07, 0, rz - 0.07], [rx + 0.07, 3.0, rz + 0.07]).userData.blocksAim = false; tag(rg, 'rope', { rope: i }); hit([rx - 0.2, 0.9, rz - 0.2], [rx + 0.2, 1.9, rz + 0.2], 'rope', { rope: i }); m.ropes[i] = rg;
      // it runs over a little wheel on the wall
      const wx = Math.abs(rx) > Math.abs(rz), sx = wx ? Math.sign(rx) : 0, sz = wx ? 0 : Math.sign(rz);
      bracket([wx ? sx * 5.97 : rx, 4.42, wx ? rz : sz * 5.97], [rx + sx * 0.1, 4.42, rz + sz * 0.1], 0.018);
      const wheel = mesh(new THREE.TorusGeometry(0.062, 0.026, 8, 20), BRASS, [rx + sx * 0.05, 4.42, rz + sz * 0.05]); wheel.rotation.y = wx ? 0 : H; wheel.raycast = () => {};
    }
    // The petals' rim
    for (const s of [-1, 1]) { bb([-6, ROOM_H - 0.12, s * 5.94 - 0.05], [6, ROOM_H - 0.02, s * 5.94 + 0.05], CEDAR); bb([s * 5.94 - 0.05, ROOM_H - 0.12, -5.89], [s * 5.94 + 0.05, ROOM_H - 0.02, 5.89], CEDAR); }
    // the night above
    const sky = mesh(new THREE.SphereGeometry(100, 40, 24), new THREE.MeshBasicMaterial({ map: tex(4096, 2048, X.drawSky), toneMapped: false, side: THREE.BackSide, depthWrite: false, fog: false })); sky.raycast = () => {}; sky.renderOrder = -10; sky.userData.keep = true; m.sky = sky;
    const gt = tex(1024, 512, X.drawGuest), el = 1.02; m.guest = mesh(new THREE.PlaneGeometry(64, 32), new THREE.MeshBasicMaterial({ map: gt, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }), [-88 * Math.cos(el), 88 * Math.sin(el), -14]); m.guest.lookAt(0, 0, 0); m.guest.raycast = () => {}; m.guest.renderOrder = -9; m.guest.visible = false;
  }

  // ---------- People, and one goat ----------
  function person({ at, yaw, size, color, kid = false, old = false }) {
    const g = new THREE.Group(); g.position.set(...at); g.rotation.y = yaw; g.scale.setScalar(size); add(g); // faces -z at yaw 0
    const skin = M(color, { roughness: 0.7 }); const b = mesh(new THREE.CapsuleGeometry(0.3, 1.0, 8, 24), skin, [0, 0.8, 0], g); b.userData.body = true;
    mesh(new THREE.CylinderGeometry(0.315, 0.315, 0.17, 28, 1, false), old ? SAFF : CRIM, [0, 0.62, 0], g);
    const ink = M('#151a30'); g.userData.eyes = [-1, 1].map((s) => { const e = mesh(new THREE.SphereGeometry(kid ? 0.044 : 0.034, 12, 8), ink, [s * 0.1, 1.2, -0.285], g); e.scale.z = 0.5; return e; });
    if (kid) { // a hair band with a star on it, and two short pigtails
      mesh(new THREE.TorusGeometry(0.27, 0.022, 8, 32, Math.PI), SAFF, [0, 1.36, 0], g); const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 + Math.PI / 2, q = i % 2 ? 0.045 : 0.085; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.025, bevelEnabled: false }), SAFF, [0.1, 1.62, -0.03], g, [0, 0, -0.35]);
      for (const s of [-1, 1]) { mesh(new THREE.SphereGeometry(0.03, 10, 8), CRIM, [s * 0.29, 1.33, 0.05], g); const q = mesh(new THREE.SphereGeometry(0.075, 14, 10), M('#8a5630'), [s * 0.37, 1.28, 0.06], g, [0, 0, s * 0.5]); q.scale.set(0.75, 1.35, 0.75); }
    }
    if (old) { // round glasses, a gray mustache, and the nightcap he fell asleep in
      const cap = M('#3f73c9'); mesh(new THREE.TorusGeometry(0.235, 0.045, 10, 28), CREAM, [0, 1.44, 0], g, [H, 0, 0]); mesh(new THREE.ConeGeometry(0.225, 0.34, 24), cap, [0, 1.62, 0], g); mesh(new THREE.ConeGeometry(0.075, 0.26, 14), cap, [0.1, 1.74, 0], g, [0, 0, -2.0]); mesh(new THREE.SphereGeometry(0.06, 14, 10), CREAM, [0.22, 1.67, 0], g);
      for (const s of [-1, 1]) { mesh(new THREE.TorusGeometry(0.068, 0.009, 8, 24), BRASS, [s * 0.1, 1.2, -0.315], g); const q = mesh(new THREE.CapsuleGeometry(0.03, 0.09, 6, 10), STONE, [s * 0.065, 1.075, -0.31], g, [0, 0, H - s * 0.3]); q.scale.z = 0.7; mesh(new THREE.CapsuleGeometry(0.013, 0.05, 4, 8), STONE, [s * 0.1, 1.305, -0.29], g, [0, 0, H - s * 0.2]); } mesh(new THREE.CapsuleGeometry(0.008, 0.03, 4, 6), BRASS, [0, 1.21, -0.325], g, [0, 0, H]); mesh(new THREE.SphereGeometry(0.032, 12, 8), M('#6a5fae'), [0, 1.13, -0.32], g);
    }
    return g;
  }

  // ---------- The instrument room ----------
  {
    const [ax, ay, az] = D.ARMILLARY, k = 0.66;
    cyl(0.36, 0.12, BRASS, [ax, 0.06, az], undefined, 8, 0.3); cyl(0.07, 0.9, BRASS, [ax, 0.55, az], undefined, 12); cyl(0.05, 0.1, BRASS, [ax, 1.03, az], undefined, 12, 0.12); solid([ax - 0.3, 0, az - 0.3], [ax + 0.3, 1.05, az + 0.3]); keepOff([ax - 0.6, 1.05, az - 0.6], [ax + 0.6, 2.45, az + 0.6]);
    let parent = add(new THREE.Group()); parent.position.set(ax, ay, az); parent.scale.setScalar(k);
    D.RINGS.forEach((ring, i) => {
      const g = new THREE.Group(); parent.add(g); const mat = M(ring.hex, { roughness: 0.55, metalness: 0.2 }); mesh(new THREE.TorusGeometry(ring.r, 0.028, 10, 72), mat, [0, 0, 0], g).raycast = () => {};
      for (const d of ring.beads) { const a = (d * Math.PI) / 180; mesh(new THREE.SphereGeometry(0.085, 16, 12), mat, [Math.cos(a) * ring.r, Math.sin(a) * ring.r, 0], g).raycast = () => {}; }
      m.rings[i] = g; parent = g;
      const [x, , z] = D.CRANKS[i]; cyl(0.12, 0.92, CEDAR, [x, 0.46, z], undefined, 8, 0.09); solid([x - 0.16, 0, z - 0.16], [x + 0.16, 0.98, z + 0.16]).userData.blocksAim = false;
      const face = mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.05, 28), mat, [x, 1.0, z]); face.rotation.x = 0.5; const t = tex(256, 256, (c, w, h, s) => X.drawCrank(c, w, h, s ?? { i, n: D.RINGS_START[i] })); const p = mesh(new THREE.CircleGeometry(0.19, 28), picMat(t), [x, 1.0 + Math.cos(0.5) * 0.028, z + Math.sin(0.5) * 0.028]); p.rotation.x = -H + 0.5; p.userData.tex = t; m.cranks[i] = p; const hd = mesh(new THREE.BoxGeometry(0.24, 0.03, 0.03), mat, [x + 0.24, 0.96, z]); mesh(new THREE.SphereGeometry(0.035, 10, 8), CEDAR, [0.12, 0, 0], hd);
      hit([x - 0.27, 0.6, z - 0.27], [x + 0.38, 1.22, z + 0.27], 'crank', { ring: i });
    });
    wallPic('n', 0, ax, ay, 1.75, 1.75, X.drawRamWall, 768);
    const [sx, , sz] = D.SIGHT; cyl(0.15, 0.06, BRASS, [sx, 0.03, sz], undefined, 8); cyl(0.035, 1.35, BRASS, [sx, 0.7, sz], undefined, 10); mesh(new THREE.TorusGeometry(0.13, 0.022, 10, 32), BRASS, [sx, 1.5, sz]); bake(new THREE.CylinderGeometry(0.05, 0.065, 0.3, 16, 1, true), COBALT, [sx, 1.5, sz], [H, 0, 0]); solid([sx - 0.15, 0, sz - 0.15], [sx + 0.15, 1.62, sz + 0.15]).userData.blocksAim = false; hit([sx - 0.24, 1.15, sz - 0.24], [sx + 0.24, 1.75, sz + 0.24], 'sight');
    // the workbench, two table clocks, books
    block([-5.65, 0, -15.38], [-3.1, 0.88, -14.6], WOOD, 1); bb([-5.7, 0.88, -15.38], [-3.05, 0.905, -14.55], CEDAR); keepOff([-5.65, 0.9, -15.38], [-3.1, 1.6, -14.6]);
    for (const [x, r, a] of [[-5.3, 0.22, 0.2], [-3.5, 0.17, -0.2]]) { bake(new THREE.TorusGeometry(r, 0.02, 8, 36), BRASS, [x, 0.92 + r, -15.1], [0.15, a, 0]); bake(new THREE.CylinderGeometry(r * 0.94, r * 0.94, 0.012, 28), COBALT, [x, 0.92 + r, -15.1], [H + 0.15, 0, 0]); bake(new THREE.BoxGeometry(0.018, r * 0.75, 0.016), CREAM, [x, 0.92 + r * 1.36, -15.07]); bake(new THREE.BoxGeometry(r * 0.5, 0.018, 0.016), SAFF, [x + r * 0.24, 0.92 + r, -15.07]); }
    for (const [q, col, a] of [[0, CREAM, 0.1], [0.075, CREAM, -0.05], [0.035, TURQ, 0.04]]) bake(new THREE.CylinderGeometry(0.035, 0.035, 0.6, 14), col, [-4.6, 0.942 + (col === TURQ ? 0.06 : 0), -15.0 + q], [0, a, H]);
    bake(new THREE.BoxGeometry(0.5, 0.008, 0.05), BRASS, [-4.35, 0.91, -14.72], [0, 0.25, 0]); cyl(0.05, 0.12, COBALT, [-3.95, 0.966, -15.1], undefined, 16, 0.055); for (let i = 0; i < 4; i++) bake(new THREE.CylinderGeometry(0.007, 0.007, 0.2, 6), [SAFF, CRIM, CREAM, BRASS][i], [-3.95 + Math.cos(i * 1.6) * 0.022, 1.06, -15.1 + Math.sin(i * 1.6) * 0.022], [Math.sin(i * 1.6) * 0.18, 0, -Math.cos(i * 1.6) * 0.18]);
    shelf('n', 2, 4.2, 2.2);
  }
  // a shelf of books and pots standing against a wall. u: its middle; w: its width
  function shelf(id, side, u, w, h = 1.9) {
    const a = on(id, side, u - w / 2, 0, 0.05), b = on(id, side, u + w / 2, h, 0.4), lo = [0, 1, 2].map((i) => Math.min(a[i], b[i])), hi = [0, 1, 2].map((i) => Math.max(a[i], b[i])); solid(lo, hi);
    trimBox(id, side, u - w / 2, u + w / 2, 0.02, h, DARKW, 0.07); const along = (x, y, d) => on(id, side, u + x, y, d), r = X.rnd(Math.round((u + 20) * 91 + side * 7 + id.length));
    for (const x of [-w / 2, w / 2 - 0.05]) { const p = on(id, side, u + x, 0, 0.07), q = on(id, side, u + x + 0.05, h, 0.4); bb([0, 1, 2].map((i) => Math.min(p[i], q[i])), [0, 1, 2].map((i) => Math.max(p[i], q[i])), CEDAR); }
    for (let k = 0; k < 4; k++) { const y = 0.1 + k * ((h - 0.1) / 3), p = on(id, side, u - w / 2 + 0.05, y - 0.04, 0.07), q = on(id, side, u + w / 2 - 0.05, y, 0.39); bb([0, 1, 2].map((i) => Math.min(p[i], q[i])), [0, 1, 2].map((i) => Math.max(p[i], q[i])), CEDAR);
      if (k < 3) for (let x = -w / 2 + 0.14; x < w / 2 - 0.16;) { const col = [COBALT, CRIM, TURQ, SAFF, LEAF, CREAM][Math.floor(r() * 6)]; if (r() < 0.25) { cyl(0.06, 0.2, col, along(x + 0.08, y + 0.1, 0.22), undefined, 14, 0.085); x += 0.24; } else { const t = 0.04 + r() * 0.03, hh = 0.26 + r() * 0.12, p2 = on(id, side, u + x, y, 0.12), q2 = on(id, side, u + x + t, y + hh, 0.34); bb([0, 1, 2].map((i) => Math.min(p2[i], q2[i])), [0, 1, 2].map((i) => Math.max(p2[i], q2[i])), col); x += t + 0.008; } } }
  }

  // ---------- The tile workshop ----------
  {
    const { cell, y, z } = D.PANEL, F = cell * 3.72, fr = wallPic('e', 1, z, y, F, F, X.drawPanelFrame, 1488, 0.05); void fr;
    const t0 = [COBALT]; void t0;
    for (let t = 0; t < 9; t++) { const map = tex(384, 384, (c, w, h) => X.drawPanelTile(c, w, h, t)), g = new THREE.Group(); add(g); const face = mesh(new THREE.PlaneGeometry(cell - 0.012, cell - 0.012), picMat(map), [0, 0, 0.026], g); mesh(new THREE.BoxGeometry(cell - 0.012, cell - 0.012, 0.024), CLAY, [0, 0, 0], g); g.userData.face = face; tag(g, 'tile', { tile: t }); m.tiles[t] = g; }
    for (let i = 0; i < 9; i++) { const p = D.panelAt(i); hit([15.24, p[1] - cell / 2 + 0.005, p[2] - cell / 2 + 0.005], [15.38, p[1] + cell / 2 - 0.005, p[2] + cell / 2 - 0.005], 'place', { place: i }); }
    // the shelf the tiles came off, the bench, jars of glaze, a rack of blanks
    block([12.45, 0, 5.42], [15.35, 0.9, 5.98], WOOD, 1); bb([12.4, 0.9, 5.38], [15.38, 0.915, 5.98], CEDAR);
    block([6.55, 0, -5.98], [8.7, 0.84, -5.35], WOOD, 1); bb([6.5, 0.84, -5.98], [8.75, 0.855, -5.3], CEDAR); keepOff([7.6, 0.84, -5.98], [8.7, 1.35, -5.5]); for (const [i, col] of [COBALT, TURQ, SAFF, CRIM].entries()) { cyl(0.09, 0.22, CLAY, [7.75 + i * 0.25, 0.965, -5.75], undefined, 16, 0.1); cyl(0.088, 0.012, col, [7.75 + i * 0.25, 1.08, -5.75], undefined, 16); }
    shelf('e', 0, 3.3, 1.9); shelf('e', 2, 3.6, 1.6);
  }

  // ---------- The scribe ----------
  {
    const [sx, , sz] = D.SCRIBE; const s = wallPic('s', 2, -sx, 2.02, 1.95, 1.95, (c, w, h, st) => X.drawRosette(c, w, h, { slate: true, ...st }), 1024, 0.055); m.slate = s;
    block([sx - 0.85, 0, sz - 0.3], [sx + 0.85, 0.82, sz + 0.3], WOOD, 1); bb([sx - 0.9, 0.82, sz - 0.34], [sx + 0.9, 0.84, sz + 0.34], CEDAR); const pegs = pic(0.9, 0.42, (c, w, h) => { c.fillStyle = X.NIGHT; c.fillRect(0, 0, w, h); c.strokeStyle = X.BRASS; c.lineWidth = 10; c.strokeRect(6, 6, w - 12, h - 12); for (let i = 0; i < 12; i++) X.star(c, w * (0.12 + (i % 6) * 0.152), h * (i < 6 ? 0.32 : 0.68), 22, X.SAFF, 3); }, [sx, 0.86, sz], [-H, 0, 0], 512); pegs.raycast = () => {}; hit([sx - 0.85, 0.5, sz - 0.33], [sx + 0.85, 1.05, sz + 0.33], 'scribe');
    // the brass scribe himself, beside the slate
    const bx = sx - 1.42, bz = 14.75; cyl(0.32, 0.5, CEDAR, [bx, 0.25, bz], undefined, 8, 0.28); cyl(0.2, 0.62, BRASS, [bx, 0.81, bz], undefined, 18, 0.14); ball(0.15, BRASS, [bx, 1.26, bz]); ball(0.16, COBALT, [bx - 0.02, 1.39, bz], [1.15, 0.38, 1.15]); ball(0.03, COBALT, [bx - 0.02, 1.46, bz]); for (const e of [-0.05, 0.06]) ball(0.022, NIGHT, [bx + e, 1.29, bz - 0.14]); solid([bx - 0.3, 0, bz - 0.3], [bx + 0.3, 1.5, bz + 0.3]); solid([bx + 0.3, 0.9, bz], [bx + 1.12, 1.6, 15.3], { ground: false }).userData.blocksAim = false;
    m.arm = new THREE.Group(); m.arm.position.set(bx + 0.12, 1.02, bz + 0.18); add(m.arm); mesh(new THREE.CylinderGeometry(0.035, 0.028, 1.0, 10), BRASS, [0.45, 0.2, 0.12], m.arm, [0, 0, -1.15]); mesh(new THREE.ConeGeometry(0.03, 0.12, 10), CREAM, [0.95, 0.42, 0.2], m.arm, [H, 0, 0]);
    // the night door, and the travelers' bags
    bake(new THREE.BoxGeometry(2.2, 2.9, 0.08), DOORM, on('s', 2, 0, 1.45, 0.06), [0, Math.PI, 0]); hit([-1.1, 0, 15.2], [1.1, 2.7, 15.39], 'night-door'); { const sh = new THREE.Shape(); sh.moveTo(-1.45, 0); sh.lineTo(-1.45, 3.05); sh.lineTo(1.45, 3.05); sh.lineTo(1.45, 0); sh.lineTo(1.1, 0); sh.lineTo(1.1, 2.5); sh.quadraticCurveTo(1.1, 2.86, 0.75, 2.86); sh.lineTo(-0.75, 2.86); sh.quadraticCurveTo(-1.1, 2.86, -1.1, 2.5); sh.lineTo(-1.1, 0); bake(new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false }), COBALT, on('s', 2, 0, 0, 0.004), [0, Math.PI, 0]); }
    block([3.5, 0, 14.5], [5.7, 0.6, 15.38], CRIM); block([3.7, 0.6, 14.6], [5.4, 0.84, 15.3], WOOD, 1); for (const x of [4.0, 5.1]) bb([x - 0.04, 0.0, 14.48], [x + 0.04, 0.862, 14.52], SAFF); keepOff([5.0, 0.84, 14.6], [5.4, 1.3, 15.3]); ball(0.17, SAFF, [5.2, 1.0, 15.05], [1, 0.9, 1]);
    shelf('s', 0, 4.1, 2.3);
    for (const [x, z] of [[4.4, 8.2], [4.4, 13.2]]) { bake(new THREE.PlaneGeometry(1.0, 2.1), M('#ffffff', { map: tex(256, 538, (c, w, h) => X.drawRug(c, w, h, ['#7d2f43', '#e3a02c', '#efe4cb'])) }), [x, 0.008, z], [-H, 0, H]); }
  }

  // ---------- The guest room ----------
  {
    const { x, z, cell, top } = D.BOARD, w = cell * 5 + 0.2; block([x - w / 2, 0, z - w / 2], [x + w / 2, top - 0.02, z + w / 2], WOOD, 1); bake(new THREE.PlaneGeometry(w, w), M('#ffffff', { map: tex(1100, 1100, X.drawBoard) }), [x, top - 0.004, z], [-H, 0, 0]);
    for (let i = 0; i < 25; i++) { const p = D.squareAt(i); hit([p[0] - cell / 2 + 0.004, top - 0.03, p[2] - cell / 2 + 0.004], [p[0] + cell / 2 - 0.004, top + 0.012, p[2] + cell / 2 - 0.004], 'square', { square: i }); }
    block([-15.38, 0, 5.45], [-12.55, 0.84, 5.98], WOOD, 1); bb([-15.38, 0.84, 5.41], [-12.5, 0.855, 5.98], CEDAR);
    const COL = { king: SAFF, jester: TURQ, elephant: STONE, horse: M('#8a5630'), chariot: CRIM };
    D.PIECES.forEach((pc) => {
      const g = new THREE.Group(), c = COL[pc.kind], put = (geo, mat, pos, rot, sc) => { const o = mesh(geo, mat, pos, g, rot); if (sc) o.scale.set(...sc); return o; }; add(g);
      put(new THREE.CylinderGeometry(0.115, 0.125, 0.05, 24), c, [0, 0.025, 0]);
      if (pc.kind === 'king') { put(new THREE.CylinderGeometry(0.07, 0.105, 0.24, 24), c, [0, 0.16, 0]); put(new THREE.CylinderGeometry(0.1, 0.065, 0.07, 8), CREAM, [0, 0.31, 0]); for (let k = 0; k < 8; k++) put(new THREE.ConeGeometry(0.022, 0.06, 6), CREAM, [Math.cos(k * 0.785) * 0.082, 0.37, Math.sin(k * 0.785) * 0.082]); put(new THREE.SphereGeometry(0.045, 12, 8), CRIM, [0, 0.37, 0]); }
      if (pc.kind === 'jester') { put(new THREE.CylinderGeometry(0.055, 0.1, 0.2, 24), c, [0, 0.14, 0]); put(new THREE.SphereGeometry(0.075, 18, 12), c, [0, 0.28, 0]); for (const [q, a, col] of [[-0.07, 0.75, CRIM], [0.07, -0.75, SAFF]]) { put(new THREE.ConeGeometry(0.05, 0.13, 12), col, [q, 0.36, 0], [0, 0, a]); put(new THREE.SphereGeometry(0.022, 10, 8), CREAM, [q * 1.75, 0.405, 0]); } }
      if (pc.kind === 'elephant') { put(new THREE.SphereGeometry(0.1, 18, 12), c, [0, 0.14, 0.02], undefined, [0.95, 0.95, 1.15]); put(new THREE.SphereGeometry(0.068, 16, 12), c, [0, 0.21, -0.1]); for (const s of [-1, 1]) { put(new THREE.CylinderGeometry(0.052, 0.052, 0.012, 16), c, [s * 0.075, 0.215, -0.075], [0, 0, H + s * 0.35]); put(new THREE.ConeGeometry(0.011, 0.08, 8), CREAM, [s * 0.035, 0.155, -0.165], [-H * 1.1, 0, 0]); } put(new THREE.CylinderGeometry(0.014, 0.026, 0.14, 10), c, [0, 0.13, -0.165], [0.25, 0, 0]); put(new THREE.BoxGeometry(0.14, 0.015, 0.13), CRIM, [0, 0.238, 0.03]); }
      if (pc.kind === 'horse') { put(new THREE.CylinderGeometry(0.06, 0.1, 0.13, 20), c, [0, 0.11, 0.01]); put(new THREE.CylinderGeometry(0.043, 0.07, 0.17, 14), c, [0, 0.23, 0], [-0.35, 0, 0]); put(new THREE.SphereGeometry(0.055, 14, 10), c, [0, 0.31, -0.075], [0.5, 0, 0], [0.8, 0.8, 1.6]); for (const s of [-1, 1]) put(new THREE.ConeGeometry(0.016, 0.05, 6), c, [s * 0.026, 0.375, -0.035]); put(new THREE.BoxGeometry(0.018, 0.17, 0.05), DARKW, [0, 0.27, 0.045], [-0.35, 0, 0]); }
      if (pc.kind === 'chariot') { put(new THREE.BoxGeometry(0.13, 0.1, 0.17), c, [0, 0.15, 0]); put(new THREE.BoxGeometry(0.13, 0.09, 0.025), c, [0, 0.24, -0.072]); for (const s of [-1, 1]) { put(new THREE.TorusGeometry(0.058, 0.014, 8, 20), SAFF, [s * 0.078, 0.11, 0], [0, H, 0]); for (const a of [0, H]) put(new THREE.BoxGeometry(0.012, 0.11, 0.012), SAFF, [s * 0.078, 0.11, 0], [a, 0, 0]); } }
      fuse(g); tag(g, 'piece', { piece: pc.id }); hitIn(g, [0.24, 0.4, 0.24], [0, 0.2, 0], 'piece', { piece: pc.id }); m.pieces[pc.id] = g;
    });
    const mv = wallPic('w', 3, -z, 1.95, 2.1, 1.2, (c, W, h) => { c.fillStyle = X.CREAM; c.fillRect(0, 0, W, h); c.strokeStyle = X.CRIMSON; c.lineWidth = 8; c.strokeRect(10, 10, W - 20, h - 20); c.textAlign = 'center'; c.textBaseline = 'middle'; X.fitText(c, 'Whom each piece bothers', W / 2, h * 0.11, W - 80, '52px "Grandstander", sans-serif', X.CRIMSON, 700); ['king', 'jester', 'elephant', 'horse', 'chariot'].forEach((k, i) => { const s = W * 0.034, x0 = W * (0.028 + i * 0.193), y0 = h * 0.26, hot = D.bothers(k, 12, () => false); for (let q = 0; q < 25; q++) { c.fillStyle = q === 12 ? X.COBALT : hot.includes(q) ? X.SAFF : '#d8c9a4'; c.fillRect(x0 + (q % 5) * s, y0 + Math.floor(q / 5) * s, s - 3, s - 3); } X.fitText(c, k, x0 + s * 2.5, y0 + s * 6.1, W * 0.17, '38px "Figtree", sans-serif', X.NIGHT, 700); }); X.fitText(c, 'Blue: the piece. Gold: who it bothers. Only the chariot can be blocked.', W / 2, h * 0.9, W - 80, '34px "Figtree", sans-serif', X.NIGHT, 600); }, 1260); tag(mv, 'moves');
    const pl = wallPic('w', 3, -D.PLATE[2], D.PLATE[1], 1.75, 1.75, () => {}, 1024, 0.06); pl.geometry.dispose(); pl.geometry = new THREE.CircleGeometry(0.875, 48); pl.userData.tex.userData.redraw({}); const t = tex(1024, 1024, (c, W, h) => X.drawRosette(c, W, h, { strokes: D.ROSETTE })); pl.material = picMat(t); tag(pl, 'plate');
    note('hazel', 'w', 3, -D.NOTES.hazel.at[2], 1.75, 1.15, 1.7, X.drawHanging, 512);
    block([-15.38, 0, -5.7], [-14.6, 0.46, -3.1], CRIM); bb([-15.38, 0.46, -5.74], [-14.56, 0.48, -3.06], SAFF); keepOff([-15.38, 0.46, -5.7], [-14.6, 1.6, -3.1]); for (const q of [-5.35, -3.5]) { bake(new THREE.SphereGeometry(0.26, 14, 10), TURQ, [-15.2, 0.68, q], [0, 0, 0.2], [0.45, 0.8, 1]); }
    shelf('w', 0, 3.2, 2.0);
    const rug = (x0, z0, ww, hh, rot, cols) => bake(new THREE.PlaneGeometry(ww, hh), M('#ffffff', { map: tex(256, Math.round((256 * hh) / ww), (c, W, h) => X.drawRug(c, W, h, cols)) }), [x0, 0.007, z0], [-H, 0, rot]); rug(-7.4, -3.9, 1.3, 2.6, 0, ['#1d439c', '#e3a02c', '#efe4cb']);
  }
  function note(k, id, side, u, y, w, h, draw, px = 512) { const o = wallPic(id, side, u, y, w, h, draw, px, 0.055); return tag(o, 'note', { note: k }); }
  function hitIn(g, size, pos, id, extra) { const o = mesh(new THREE.BoxGeometry(...size), UNSEEN, pos, g); Object.assign(o.userData, { id, ...extra }); return o; }

  // ---------- The kiln court ----------
  {
    const P = D.PLINTH, n = P.n * P.cell; block([P.edgeX, 0, -15.4], [15.4, P.top, P.edgeZ], STONE); bb([P.edgeX - 0.03, P.top - 0.05, -15.4], [15.4, P.top + 0.004, P.edgeZ + 0.03], CLAY); bb([P.x0 - 0.03, P.top, P.z0 - 0.03], [P.x0 + n + 0.03, P.top + 0.008, P.z0 + n + 0.03], NIGHT);
    keepOff([P.edgeX, P.top, -15.4], [15.4, 1.75, P.edgeZ]); // (you can reach over it, not climb on it)
    const COLS = [M('#2a5bb0'), M('#25908e'), M('#c78a2a'), M('#a4485a')];
    for (let i = 0; i < 25; i++) { const g = new THREE.Group(), p = D.brickAt(i); g.position.set(...p); add(g); g.userData.bricks = Array.from({ length: 4 }, (_, k) => { const o = mesh(new THREE.BoxGeometry(P.cell - 0.03, P.brick - 0.012, P.cell - 0.03), COLS[(k + i) % 4], [0, 0.008 + (k + 0.5) * P.brick, 0], g); o.visible = false; return o; }); mesh(new THREE.BoxGeometry(P.cell - 0.03, 0.01, P.cell - 0.03), M('#31467f'), [0, 0.012, 0], g); tag(g, 'stack', { stack: i }); m.stacks.push(g); }
    const paint = (want) => (c, w, h) => { c.fillStyle = '#d6b98a'; c.fillRect(0, 0, w, h); c.strokeStyle = X.CEDAR; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10); const u = w / 6, v = h / 5.4; c.strokeStyle = X.COBALT; c.lineWidth = 9; c.setLineDash([18, 11]); c.beginPath(); c.moveTo(u * 0.5, h - v * 0.6); want.forEach((k, i) => { c.lineTo(u * (0.5 + i), h - v * (0.6 + k)); c.lineTo(u * (1.5 + i), h - v * (0.6 + k)); }); c.lineTo(u * 5.5, h - v * 0.6); c.closePath(); c.stroke(); c.setLineDash([]); };
    // painted a little high on the walls, because the lamps stand low
    const mid = P.z0 + n / 2, midX = P.x0 + n / 2, sw = P.cell * 6, sh = P.brick * 5.4, base = 1.5; const shadeM = new THREE.MeshBasicMaterial({ color: '#2a2036', transparent: true, opacity: 0.72, depthWrite: false });
    wallPic('ne', 0, midX - MIDDLE, base + sh / 2, sw, sh, paint(D.NORTH_SHADOW), 720); wallPic('ne', 1, mid + MIDDLE, base + sh / 2, sw, sh, paint(D.EAST_SHADOW), 720);
    for (let i = 0; i < 5; i++) for (const [side, list, u] of [[0, m.shadeN, midX - MIDDLE], [1, m.shadeE, mid + MIDDLE]]) { const o = mesh(new THREE.PlaneGeometry(P.cell, 1), shadeM, on('ne', side, u + (i - 2) * P.cell, base + P.brick * 0.6, 0.062), root, [0, YAW[side], 0]); o.geometry.translate(0, 0.5, 0); o.visible = false; o.raycast = () => {}; o.userData.keep = true; list.push(o); }
    for (const [x, z] of [[midX, P.edgeZ - 0.1], [P.edgeX + 0.1, mid]]) { cyl(0.05, 0.05, BRASS, [x, P.top + 0.03, z], undefined, 14, 0.065); bake(new THREE.SphereGeometry(0.025, 8, 8), FLAME, [x, P.top + 0.085, z], undefined, [1, 1.8, 1]); }
    // the kiln
    block([13.2, 0, -8.7], [15.38, 0.5, -6.62], CLAY); for (let k = 0; k < 7; k++) cyl(0.96 - k * 0.075, 0.2, k % 2 ? CLAY : M('#a4532f'), [14.3, 0.6 + k * 0.2, -7.65], undefined, 24, 0.92 - k * 0.075); cyl(0.4, 0.3, CLAY, [14.3, 2.05, -7.65], undefined, 20, 0.34); cyl(0.42, 0.08, M('#8c4a2c'), [14.3, 2.2, -7.65], undefined, 20); solid([13.42, 0.5, -8.5], [15.2, 1.75, -6.8], { ground: false }); bake(new THREE.SphereGeometry(0.33, 18, 10, 0, Math.PI * 2, 0, H), M('#2a1510'), [13.45, 0.5, -7.65], [0, 0, 0.32], [0.5, 1.1, 1]); bake(new THREE.SphereGeometry(0.17, 12, 8), new THREE.MeshBasicMaterial({ color: '#e8792c' }), [13.31, 0.56, -7.65], undefined, [0.35, 0.7, 1]);
    note('scrawl', 'ne', 0, D.NOTES.scrawl.at[0] - MIDDLE, 1.75, 0.72, 0.72, X.drawScrawl, 384);
    block([6.45, 0, -15.38], [7.7, 0.5, -14.5], WOOD, 1); for (let i = 0; i < 5; i++) cyl(0.1, 0.24, [COBALT, CLAY, TURQ, CLAY, SAFF][i], [6.62 + (i % 3) * 0.4, 0.62, -15.15 + Math.floor(i / 3) * 0.36], undefined, 16, 0.07); keepOff([6.45, 0.5, -15.38], [7.7, 1.2, -14.5]);
  }

  // ---------- The mulberry garden ----------
  {
    for (let i = 0; i < 6; i++) { const p = D.hookAt(i), g = new THREE.Group(); g.position.set(p[0], p[1], p[2]); add(g); mesh(new THREE.BoxGeometry(0.03, 0.16, 0.16), BRASS, [0.06, 0.1, 0], g); mesh(new THREE.TorusGeometry(0.055, 0.013, 8, 16, Math.PI * 1.3), BRASS, [0, 0.05, 0], g, [0, 0, Math.PI * 0.95]); hitIn(g, [0.3, 0.75, 0.6], [0, -0.1, 0], 'hook', { hook: i }); tag(g, 'hook', { hook: i }); m.hooks.push(g); }
    block([6.65, 0, 14.72], [10.75, 0.46, 15.38], WOOD, 1); bb([6.6, 0.46, 14.68], [10.8, 0.48, 15.38], CEDAR);
    D.SIGNS.forEach(([s]) => { const g = new THREE.Group(); add(g); const lit = new THREE.MeshStandardMaterial({ color: '#c9973d', roughness: 0.6, emissive: '#ffb347', emissiveIntensity: 0.25 }); mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.24, 20), lit, [0, 0.15, 0], g); mesh(new THREE.CylinderGeometry(0.1, 0.145, 0.06, 20), COBALT, [0, 0.3, 0], g); mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.08, 14), BRASS, [0, 0.36, 0], g); mesh(new THREE.TorusGeometry(0.035, 0.009, 6, 14), BRASS, [0, 0.44, 0], g); mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 20), COBALT, [0, 0.015, 0], g); const tg = tex(160, 160, (c, w, h) => X.drawLampTag(c, w, h, s)); const mt = picMat(tg); for (let q = 0; q < 4; q++) { const a = q * H, o = mesh(new THREE.PlaneGeometry(0.15, 0.15), mt, [Math.sin(a) * 0.128, 0.16, Math.cos(a) * 0.128], g, [0, a, 0]); void o; } g.userData.lit = lit; hitIn(g, [0.3, 0.48, 0.3], [0, 0.24, 0], 'lamp', { lamp: s }); tag(g, 'lamp', { lamp: s }); m.lamps[s] = g; });
    // the tree, the goat, beds of herbs
    const TX = 14.45, TZ = 14.5; cyl(0.24, 2.7, WOOD, [TX, 1.35, TZ], [0.03, 0, 0.04], 12, 0.16); solid([TX - 0.24, 0, TZ - 0.24], [TX + 0.24, 2.7, TZ + 0.24]); const r = X.rnd(21); for (let i = 0; i < 26; i++) { const a = r() * 7, q = r() * 1.35; bake(new THREE.IcosahedronGeometry(0.42 + r() * 0.28, 1), i % 3 ? M('#4a7a3c') : M('#5f8f47'), [Math.min(15.0, TX + Math.cos(a) * q), 3.15 + r() * 1.2, Math.min(15.0, TZ + Math.sin(a) * q)]); } for (let i = 0; i < 22; i++) { const a = r() * 7, q = r() * 1.4; ball(0.035, M('#4b1f3a'), [Math.min(15.2, TX + Math.cos(a) * q), 2.72 + r() * 0.25, Math.min(15.2, TZ + Math.sin(a) * q)], [0.8, 1.3, 0.8], 8); }
    for (const [x0, x1] of [[12.7, 15.0]]) { block([x0, 0, 6.42], [x1, 0.38, 6.95], CLAY); bb([x0 + 0.05, 0.38, 6.45], [x1 - 0.05, 0.4, 6.9], M('#4a3524')); for (let i = 0; i < 16; i++) { bake(new THREE.ConeGeometry(0.07, 0.32, 6), LEAF, [x0 + 0.16 + i * 0.132, 0.54, 6.68 + (i % 2 ? 0.08 : -0.08)], [r() * 0.3 - 0.15, 0, r() * 0.3 - 0.15]); if (i % 2) ball(0.045, [SAFF, CRIM, CREAM][i % 3], [x0 + 0.16 + i * 0.132, 0.74, 6.76], [1, 0.8, 1], 10); } keepOff([x0, 0.38, 6.42], [x1, 1.2, 6.95]); }
    const g = new THREE.Group(); g.position.set(12.7, 0, 14.55); g.rotation.y = 0.5; add(g); const W = M('#d9cdb4'), B = M('#7a5a40'); mesh(new THREE.CapsuleGeometry(0.2, 0.42, 6, 16), W, [0, 0.56, 0], g, [H, 0, 0]); for (const [x, z] of [[-0.11, -0.2], [0.11, -0.2], [-0.11, 0.22], [0.11, 0.22]]) mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.42, 8), B, [x, 0.21, z], g); m.goatHead = new THREE.Group(); m.goatHead.position.set(0, 0.78, -0.34); g.add(m.goatHead); mesh(new THREE.SphereGeometry(0.105, 18, 12), W, [0, 0.08, 0], m.goatHead); mesh(new THREE.CapsuleGeometry(0.06, 0.12, 6, 14), W, [0, 0.03, -0.11], m.goatHead, [H + 0.45, 0, 0]); mesh(new THREE.SphereGeometry(0.03, 10, 8), B, [0, 0.015, -0.225], m.goatHead); mesh(new THREE.CylinderGeometry(0.075, 0.1, 0.3, 12), W, [0, -0.08, 0.07], m.goatHead, [0.6, 0, 0]); for (const s of [-1, 1]) { mesh(new THREE.ConeGeometry(0.024, 0.2, 8), B, [s * 0.05, 0.22, 0.03], m.goatHead, [0.5, 0, s * -0.25]); mesh(new THREE.SphereGeometry(0.05, 10, 6), B, [s * 0.13, 0.1, 0.02], m.goatHead).scale.set(1.5, 0.45, 0.7); mesh(new THREE.SphereGeometry(0.018, 8, 6), NIGHT, [s * 0.078, 0.12, -0.062], m.goatHead); } mesh(new THREE.ConeGeometry(0.035, 0.13, 8), CREAM, [0, -0.09, -0.14], m.goatHead, [Math.PI, 0, 0]); mesh(new THREE.TorusGeometry(0.1, 0.018, 8, 20), CRIM, [0, -0.06, 0.06], m.goatHead, [H + 0.6, 0, 0]); mesh(new THREE.ConeGeometry(0.03, 0.12, 8), W, [0, 0.7, 0.42], g, [-0.7, 0, 0]);
    m.goat = g; solid([12.45, 0, 14.15], [13.0, 0.95, 14.98]).userData.blocksAim = false; tag(g, 'goat'); hitIn(g, [0.5, 1.1, 1.0], [0, 0.55, -0.05], 'goat', {});
    note('goat', 'se', 1, D.NOTES.goat.at[2] - MIDDLE, 1.72, 1.15, 0.8, X.drawChalk, 512);
  }

  // ---------- The study ----------
  {
    note('birthdays', 'sw', 3, -(D.NOTES.birthdays.at[2] - MIDDLE), 1.85, 2.7, 2.45, X.drawBirthdays, 1060);
    note('animals', 'sw', 2, -(D.NOTES.animals.at[0] + MIDDLE), 1.92, 1.6, 2.1, X.drawAnimals, 900);
    const dial = (x, text, key, fixed) => { const u = -(x + MIDDLE), o = wallPic('sw', 2, u, 1.98, 0.8, 0.9, (c, w, h, v) => X.drawYearDial(c, w, h, v ?? fixed), 400), l = wallPic('sw', 2, u, 1.33, 0.84, 0.3, (c, w, h) => { c.fillStyle = X.CREAM; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle'; const [a, b] = text; X.fitText(c, a, w / 2, h * 0.31, w - 24, '42px "Figtree", sans-serif', X.NIGHT, 700); X.fitText(c, b, w / 2, h * 0.72, w - 24, '42px "Figtree", sans-serif', X.NIGHT, 700); }, 400); tag(o, 'years'); tag(l, 'years'); if (key) m.dials[key] = o; };
    dial(-8.5, ['Hazel first', 'saw the Guest'], 'hazel'); dial(-9.4, ['Linus first', 'saw the Guest'], 'linus'); dial(-10.3, ['Posy', 'was born'], 'posy'); dial(-11.2, ['Tonight', 'June 20, 1456'], null, D.yearSign(D.THIS_YEAR));
    block([-15.38, 0, 6.9], [-14.3, 0.78, 9.4], WOOD, 1); bb([-15.38, 0.78, 6.86], [-14.26, 0.8, 9.44], CEDAR); keepOff([-15.38, 0.8, 6.9], [-14.3, 1.3, 9.4]); for (let i = 0; i < 4; i++) bb([-15.1 + i * 0.03, 0.8 + i * 0.055, 7.2], [-14.7 + i * 0.02, 0.85 + i * 0.055, 7.6], [COBALT, CRIM, TURQ, SAFF][i]); cyl(0.05, 0.12, BRASS, [-14.7, 0.86, 8.4], undefined, 12); bake(new THREE.ConeGeometry(0.012, 0.3, 6), CREAM, [-14.7, 1.05, 8.4], [0, 0, 0.3]); bb([-15.0, 0.8, 8.7], [-14.55, 0.806, 9.2], CREAM);
    shelf('sw', 0, -3.0, 2.2); shelf('sw', 0, 2.9, 2.4);
  }

  // ---------- The last room ----------
  {
    block([-15.38, 0, -14.75], [-13.35, 0.42, -11.75], WOOD, 1); bb([-15.34, 0.42, -14.7], [-13.4, 0.56, -11.8], M('#c9b083')); bb([-15.36, 0.44, -13.6], [-13.37, 0.6, -11.77], COBALT); bake(new THREE.SphereGeometry(0.4, 18, 10), CREAM, [-14.35, 0.64, -14.25], undefined, [1.3, 0.35, 0.7]); solid([-15.38, 0.42, -14.75], [-13.35, 0.8, -11.75], { ground: false }).userData.blocksAim = false;
    m.linusBed = person({ at: [-14.35, 0.82, -12.75], yaw: 0, size: 0.88, color: '#4b3f86', old: true }); m.linusBed.rotation.set(-H, Math.PI, 0); m.linusBed.position.set(-14.35, 0.82, -12.9); tag(m.linusBed, 'linus'); hit([-15.1, 0.5, -14.6], [-13.5, 1.25, -12.2], 'linus');
    m.blanket = mesh(new THREE.CapsuleGeometry(0.5, 0.95, 8, 24), COBALT, [-14.35, 0.66, -12.72], root, [H, 0, 0]); m.blanket.raycast = () => {}; m.blanket.scale.set(1.45, 1, 0.95);
    // his old drawing of the Guest: a boy's tile, over the bed
    wallPic('nw', 3, 2.3, 2.0, 1.5, 1.0, (c, w, h) => { c.fillStyle = X.COBALT; c.fillRect(0, 0, w, h); c.strokeStyle = X.SAFF; c.lineWidth = 12; c.strokeRect(8, 8, w - 16, h - 16); X.star(c, w * 0.7, h * 0.42, 40, X.CREAM, 0); c.strokeStyle = X.CREAM; c.lineWidth = 8; c.lineCap = 'round'; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(w * 0.62, h * 0.42 + i * 11); c.quadraticCurveTo(w * 0.42, h * 0.42 + i * 24, w * 0.2, h * 0.36 + i * 40); c.stroke(); } c.textAlign = 'center'; c.textBaseline = 'middle'; X.fitText(c, 'by Linus, 8', w / 2, h * 0.86, w - 90, '40px "Grandstander", sans-serif', X.SAFF, 600); }, 640);
    shelf('nw', 0, 2.6, 2.6); bake(new THREE.PlaneGeometry(1.5, 2.6), M('#ffffff', { map: tex(256, 444, (c, w, h) => X.drawRug(c, w, h, ['#1d439c', '#a83c52', '#efe4cb'])) }), [-7.6, 0.007, -13.6], [-H, 0, 0]);
  }

  // ---------- Round glass lamps painted with stars, and the stars they throw on the floor ----------
  {
    const SPLASH = new THREE.MeshBasicMaterial({ map: tex(512, 512, X.drawLightStars), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.32 });
    const GLOW = new THREE.MeshStandardMaterial({ color: '#f0d9a6', roughness: 0.6, emissive: '#ffffff', emissiveMap: tex(256, 128, (c, w, h) => { c.fillStyle = '#c98d3c'; c.fillRect(0, 0, w, h); for (let x = 0; x < 6; x++) for (let y = 0; y < 2; y++) X.star(c, (x + (y ? 0.75 : 0.25)) * (w / 6), h * (y ? 0.64 : 0.38), 11, '#5a3408'); }), emissiveIntensity: 0.9 });
    const L = [[4.6, 2.9, 0.9, 'hall'], [-4.6, 2.9, -0.9, 'hall'], [-3.9, 2.8, -10.0, 'n'], [4.2, 3.0, -9.9, 'n'], [8.0, 2.9, 3.6, 'e'], [13.6, 2.9, -3.6, 'e'], [3.9, 2.9, 10.9, 's'], [-3.9, 2.9, 9.0, 's'], [-13.4, 2.9, -3.2, 'w'], [-8.2, 2.9, 3.6, 'w'], [-8.2, 2.9, 13.6, 'sw'], [-13.2, 2.9, 8.2, 'sw'], [-13.4, 2.9, -8.4, 'nw'], [-8.0, 2.9, -13.8, 'nw']];
    L.forEach(([x, high, z, k], i) => { const r = 0.24 + (i % 3) * 0.03, top = k === 'hall' ? 4.4 : ROOM_H - 0.05, y = high - 0.05, g = new THREE.Group(); g.position.set(x, top, z); add(g); mesh(new THREE.SphereGeometry(r, 20, 14), GLOW, [0, y - top, 0], g); mesh(new THREE.CylinderGeometry(r * 0.32, r * 0.4, r * 0.3, 20), BRASS, [0, y - top + r * 1.05, 0], g); mesh(new THREE.CylinderGeometry(0.01, 0.01, top - y, 6), BRASS, [0, (y - top) / 2, 0], g); if (k === 'hall') bracket([Math.sign(x) * 5.97, top, z], [x, top, z], 0.026); g.traverse((o) => { o.raycast = () => {}; }); m.lanterns.push(g); const sp = mesh(new THREE.PlaneGeometry(2.7, 2.7), SPLASH, [x, 0.034, z], root, [-H, 0, 0]); sp.raycast = () => {}; sp.userData.keep = true; sp.renderOrder = 3; });
  }

  // what I'm carrying, close to the camera
  m.held = new THREE.Group(); m.held.visible = false; add(m.held); m.heldTile = mesh(new THREE.PlaneGeometry(0.17, 0.17), M('#777777', {}), [0, 0, 0], m.held); m.heldTile.material = new THREE.MeshBasicMaterial({ color: '#ffffff', depthTest: false }); m.heldTile.renderOrder = 30; m.heldTile.raycast = () => {};

  // ---------- Soft shade under everything that stands on the floor ----------
  {
    const t = tex(128, 128, (c, w, h) => { const im = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) { const e = Math.min(q, y, w - 1 - q, h - 1 - y) / (w * 0.5), k = Math.min(1, e / 0.5); im.data[(y * w + q) * 4 + 3] = Math.round(255 * 0.34 * k * k * (3 - 2 * k)); } c.putImageData(im, 0, 0); });
    const geos = shades.map(([a, b, c, d]) => { // nine patches, so the soft edge is the same width whatever the size
      const w = c - a, h = d - b, e = 0.5, ex = Math.min(e, w / 2), ez = Math.min(e, h / 2), xs = [a, a + ex, c - ex, c], zs = [b, b + ez, d - ez, d], us = [0, 0.25, 0.75, 1], pos = [], uv = [], nor = [];
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (const [p, q] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) { pos.push(xs[i + p], 0.0028, zs[j + q]); uv.push(us[i + p], us[j + q]); nor.push(0, 1, 0); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
    });
    const o = mesh(mergeGeometries(geos, false), new THREE.MeshBasicMaterial({ map: t, color: '#000000', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); o.raycast = () => {}; o.userData.keep = true; o.renderOrder = 1; for (const g of geos) g.dispose();
  }

  // ---------- Bake ----------
  for (const g of [m.posy, m.linusUp, m.linusBed, m.goat]) fuse(g);
  for (const [mat, geos] of baked) {
    const geo = mergeGeometries(geos, false); for (const g of geos) g.dispose();
    if (!geo) continue;
    const o = new THREE.Mesh(geo, mat); o.raycast = () => {}; o.userData.keep = true; root.add(o);
  }
  const keep = [interactables, m]; root.traverse((o) => { if (o.userData.keep) keep.push(o); });
  mergeStatic(root, keep);
  void TURQ; void GROOVE;
  return { root, interactables, m };
}
