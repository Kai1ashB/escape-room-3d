// Sixteen Sunrises' world: Station Heron. A weightless shaft (the Hub) with twelve modules on its four
// sides and three decks; outside, to starboard, the truss, the wings, the arm and the Pelican; and round
// all of it a sky that turns. Everything solid is built with solid() or block(), so what you see is
// what stops you. Every module has materials of its own, so it can go dim when it's asleep.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvasTexture, HAIR } from '../kit.js';
import { mergeStatic } from '../../merge-static.js';
import * as D from './data.js';
import * as X from './textures.js';
import * as MADE from './things.js';
import { produce } from '../produce.js';
import { dressHull } from './outside.js';

const { HUB, WALL, LONG, HALF, HIGH, DOOR, HUB_Y } = D;
const H = Math.PI / 2;
const YAW = { fore: 0, starboard: -H, aft: Math.PI, port: H };
// the windows in the end walls: [u0, u1, v0, v1]
const WINDOWS = { command: [-3.2, 3.2, 0.95, 3.5], quarters: [-1.7, 1.7, 1.1, 3.2], lab: [-2.6, 2.6, 1.1, 3.4], wardroom: [-3.4, 3.4, 0.9, 3.5], gym: [-3.6, 2.6, 1.1, 3.5], comms: [-2.6, 2.6, 1.6, 3.5] };
const PORTHOLE = [1.6, 2.9, 1.35, 2.75]; // two windows beside the hatch, to see her come in and the Sun come up
const HATCH = { half: 1, v0: 0.3, v1: 2.5 }, LOCK_DOOR = { half: 1.1, h: 2.8 };
// every module has a color of its own: a band low on the walls and a runner down the floor
const TINT = { cargo: '#e0a23a', berth: '#e8631f', water: '#2f9bc7', gym: '#d9412b', command: '#2b4f9e', airlock: '#e8b52a', quarters: '#7d6bb5', wardroom: '#d98a5b', power: '#c94f2a', comms: '#2f8f8a', lab: '#4a8f5c', garden: '#c76aa6' };
export const SIDE_DIR = { fore: [0, 0, -1], aft: [0, 0, 1], starboard: [1, 0, 0], port: [-1, 0, 0], zenith: [0, 1, 0], nadir: [0, -1, 0] };
// How the sky is turned when this is what's to be seen from each side
export function skyTurn(view) {
  const col = (body) => { const side = (v) => D.VIEWS.find((s) => v[s] === body); return [side(D.UPRIGHT), side(view)]; }, m = new THREE.Matrix4(), axes = { x: 'sun', y: 'dipper', z: 'cross' };
  const v = Object.values(axes).map((b) => new THREE.Vector3(...SIDE_DIR[col(b)[1]])); m.makeBasis(...v);
  return new THREE.Quaternion().setFromRotationMatrix(m);
}

export function buildWorld() {
  const root = new THREE.Group();
  root.name = 'sixteen-sunrises';
  const interactables = [];
  const m = { zones: {}, doors: {}, breakersIn: {}, breakersHub: {}, speakers: {}, beds: {}, cards: {}, crates: {}, struts: [], clips: [], handles: [], desks: {}, ports: {}, thrusters: {}, tomatoes: [], floaty: [], windowsills: [] };
  const add = (o, parent = root) => { parent.add(o); return o; };
  const tag = (o, id, extra = {}) => { o.traverse((c) => Object.assign(c.userData, { id, ...extra })); interactables.push(o); return o; };
  const tex = (w, h, draw) => { const t = canvasTexture(w, h, draw); const again = t.userData.redraw; let last; t.userData.redraw = (o) => { last = o ?? last; again(last); }; return t; };
  const repeatTex = (w, h, draw) => { const t = tex(w, h, draw); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

  // ----- Materials, one set for each zone (a module, 'hub' or 'out'), so a zone can go dim -----
  const cache = new Map();
  const reg = (zone, mat) => { (m.zones[zone] ??= []).push({ mat, color: mat.color.clone(), glow: mat.emissiveIntensity ?? 0, sign: Boolean(mat.emissiveMap) && !mat.userData.wall }); return mat; };
  const M = (zone, color, o = {}) => {
    const key = `${zone}|${color}|${JSON.stringify({ ...o, map: o.map?.uuid, emissiveMap: 0 })}`;
    if (cache.has(key)) return cache.get(key);
    const mat = reg(zone, new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...o }));
    cache.set(key, mat);
    return mat;
  };
  const picMat = (zone, t, lit = 0.16) => reg(zone, new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: lit }));
  const UNSEEN = new THREE.MeshBasicMaterial({ visible: false });
  const QUILT = repeatTex(1024, 512, X.drawQuilt), TAGS = tex(512, 768, X.drawTags), DECK = repeatTex(512, 512, X.drawDeck), HULLT = repeatTex(1024, 1024, X.drawHull);
  const HULL = M('out', '#ffffff', { map: HULLT, roughness: 0.7 }), GLASS = new THREE.MeshStandardMaterial({ color: '#bfe2ff', transparent: true, opacity: 0.07, roughness: 0.1, depthWrite: false });
  const mats = (z) => ({ white: M(z, '#dfe5e7'), orange: M(z, X.ORANGE, { roughness: 0.55 }), gray: M(z, '#8f999f', { roughness: 0.5 }), dark: M(z, X.NAVY, { roughness: 0.6 }), blue: M(z, X.BLUE), sage: M(z, X.SAGE), soil: M(z, '#5b4435'), red: M(z, '#d9412b'), lamp: M(z, '#f4fbff', { emissive: '#f4fbff', emissiveIntensity: 0.75 }), pilot: M(z, '#a9c9d2', { emissive: '#d8f2fb', emissiveIntensity: 0.16 }), brass: M(z, X.BRASS, { roughness: 0.45, metalness: 0.3 }) });

  // ----- Shapes. bake(): drawn only, merged by material. solid(): stops you and your aim. block(): both. -----
  // Each module has a frame of its own (G): x to the right as you come in, y up from its floor, -z outward.
  const G = {};
  for (const q of D.MODULES) { const g = add(new THREE.Group()); g.position.set(...D.at(q.id, 0, 0, 0)); g.rotation.y = YAW[q.side]; g.updateMatrixWorld(true); G[q.id] = g; }
  const baked = new Map();
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  const bake = (geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], scale = null, frame = null) => {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', mat.vertexColors ? 'color' : 'uv'].includes(k)) g.deleteAttribute(k);
    g = g.applyMatrix4(m4.compose(new THREE.Vector3(...pos), q4.setFromEuler(e4.set(...rot)), scale ? new THREE.Vector3(...scale) : one));
    if (frame) g.applyMatrix4(frame.matrixWorld);
    if (!baked.has(mat)) baked.set(mat, []);
    baked.get(mat).push(g);
  };
  const boxGeo = (w, h, d, t = 0) => { // t: meters per texture repeat, or [across, up] (0: the whole picture on each face)
    const g = new THREE.BoxGeometry(w, h, d);
    if (t) { const uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let i = 0; i < uv.count; i++) { const [a, b] = dims[Math.floor(i / 4)]; uv.setXY(i, uv.getX(i) * a / (t[0] ?? t), uv.getY(i) * b / (t[1] ?? t)); } }
    return g;
  };
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  // the hull's pattern runs on from piece to piece, so its corners go by where they are
  const runOn = (g, at, t) => { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const q = [p.getX(i) + at[0], p.getY(i) + at[1], p.getZ(i) + at[2]], k = Math.floor(i / 8); uv.setXY(i, q[k === 0 ? 2 : 0] / t, q[k === 1 ? 2 : 1] / t); } return g; };
  const bb = (a, b, mat, t = 0, frame = null) => { const g = boxGeo(b[0] - a[0] + HAIR, b[1] - a[1] + HAIR, b[2] - a[2] + HAIR, t); const [x, y, z] = mid(a, b); bake(mat === HULL ? runOn(g, [x, y + (frame?.position.y ?? 0), z], t) : g, mat, [x, y, z], undefined, null, frame); };
  const solid = (a, b, parent = root, aim = true) => { const o = new THREE.Mesh(new THREE.BoxGeometry(b[0] - a[0], b[1] - a[1], b[2] - a[2]), UNSEEN); o.position.set(...mid(a, b)); o.userData.collider = true; o.userData.blocksAim = aim; return add(o, parent); };
  const block = (a, b, mat, t = 0) => { bb(a, b, mat, t); return solid(a, b); };
  const mesh = (geo, mat, pos = [0, 0, 0], parent = root, rot = [0, 0, 0]) => { const o = new THREE.Mesh(geo, mat); o.position.set(...pos); o.rotation.set(...rot); return add(o, parent); };
  const deaf = (o) => { o.traverse((c) => { c.raycast = () => {}; }); return o; };
  // things.js: put() bakes one into a module, many() draws lots of the same: [u, v, w, turn, size, brightness]
  const PAINT = (zone) => M(zone, '#ffffff', { vertexColors: true, roughness: 0.72, side: THREE.DoubleSide });
  const put = (id, geo, [u, v, w], turn = 0, size = 1) => bake(geo, PAINT(id), [u, v, -w], [0, turn, 0], [size, size, size], G[id]);
  const many = (id, geo, rows) => { const o = new THREE.InstancedMesh(geo, PAINT(id), rows.length), mt = new THREE.Matrix4(), v = new THREE.Vector3(), c = new THREE.Color(); rows.forEach(([u, y, w, turn, size, bright], i) => { o.setMatrixAt(i, mt.makeRotationY(turn).scale(v.setScalar(size)).setPosition(u, y, -w)); o.setColorAt(i, c.setScalar(bright)); }); o.userData.keep = true; o.computeBoundingSphere(); o.computeBoundingBox(); return add(deaf(o), G[id]); };
  // in a module's frame, corners given as [u, v, w]
  const loc = (a, b) => [[Math.min(a[0], b[0]), Math.min(a[1], b[1]), -Math.max(a[2], b[2])], [Math.max(a[0], b[0]), Math.max(a[1], b[1]), -Math.min(a[2], b[2])]];
  const B = (id, a, b, mat, { hard = true, t = 0, aim = true } = {}) => { const [p, q] = loc(a, b); bb(p, q, mat, t, G[id]); return hard ? solid(p, q, G[id], aim) : null; };
  const S = (id, a, b, aim = true) => solid(...loc(a, b), G[id], aim);
  const hitB = (id, a, b, name, extra) => { const [p, q] = loc(a, b), o = mesh(new THREE.BoxGeometry(q[0] - p[0], q[1] - p[1], q[2] - p[2]), UNSEEN, mid(p, q), G[id]); return tag(o, name, extra); };
  const cyl = (id, r, h, mat, [u, v, w], rot, seg = 24, r2 = r) => bake(new THREE.CylinderGeometry(r2, r, h, seg), mat, [u, v, -w], rot, null, id ? G[id] : null);
  const orb = (id, r, mat, [u, v, w], scale, seg = 18) => bake(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)), mat, [u, v, -w], undefined, scale, id ? G[id] : null);
  // flat sheets of quilt, plate and so on: center, size, which way it faces (yaw, or 'up' / 'down'). from: where on the
  // wall its lower left corner is, so a pattern runs on from piece to piece
  const sheet = (mat, pos, w, h, face, per, frame = null, from = [0, 0]) => { const g = new THREE.PlaneGeometry(w, h); if (per) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (from[0] + uv.getX(i) * w) / per[0], (from[1] + uv.getY(i) * h) / per[1]); } bake(g, mat, pos, face === 'up' ? [-H, 0, 0] : face === 'down' ? [H, 0, 0] : [0, face, 0], null, frame); };
  const pic = (zone, w, h, draw, pos, rot, px, parent, lit) => { const t = tex(px, Math.max(2, Math.round((px * h) / w)), draw), o = mesh(new THREE.PlaneGeometry(w, h), picMat(zone, t, lit), pos, parent, rot); o.userData.tex = t; return o; };
  // on a module's wall, seen from inside. a: u on the end and door walls, w on the side walls
  const WY = { end: 0, door: Math.PI, left: H, right: -H, hub: 0 };
  const onWall = (wall, a, v, d) => ({ end: [a, v, -(LONG - d)], door: [a, v, -d], left: [-HALF + d, v, -a], right: [HALF - d, v, -a], hub: [a, v, WALL + d] })[wall];
  const wallPic = (id, wall, a, v, w, h, draw, px = 512, d = 0.05, lit) => { plate(id, wall, a, v, w - 0.004, h - 0.004, mats(wall === 'hub' ? 'hub' : id).gray, d - 0.004); return pic(wall === 'hub' ? 'hub' : id, w, h, draw, onWall(wall, a, v, d), [0, WY[wall], 0], px, G[id], lit); };
  const plate = (id, wall, a, v, w, h, mat, d = 0.04) => { const p = onWall(wall, a, v, d / 2), side = wall === 'left' || wall === 'right'; bake(new THREE.BoxGeometry(side ? d : w, h, side ? w : d), mat, p, undefined, null, G[id]); };

  // ---------- Light ----------
  m.hemi = add(new THREE.HemisphereLight('#f7fbff', '#b4bfc6', 1.5));
  m.sun = add(new THREE.DirectionalLight('#fff0da', 1.05)); add(m.sun.target);
  const top = add(new THREE.DirectionalLight('#ffffff', 0.45)); top.position.set(3, 20, 7);

  // ---------- The Hub ----------
  const hub = mats('hub'), [Y0, Y1] = HUB_Y;
  const quilts = []; // every sheet of cushions, for the labels sewn on them (see the end)
  const quilt = (zone, n, pos, w, h, face, frame, from, mat = M(zone, '#ffffff', { map: QUILT, roughness: 0.9 })) => { sheet(mat, pos, w, h, face, [4, 2], frame, from); quilts.push({ zone, n, pos, w, h, face, frame, from }); };
  ['fore', 'starboard', 'aft', 'port'].forEach((side, n) => {
    const frame = G[D.MODULES.find((q) => q.side === side && q.deck === 0).id], wide = side === 'fore' || side === 'aft' ? HUB + WALL : HUB;
    const put = (u0, u1, y0, y1) => { const [a, b] = loc([u0, y0, -WALL], [u1, y1, 0]); bb(a, b, HULL, 3, frame); solid(a, b, frame); quilt('hub', n * 5, [(Math.max(u0, -HUB) + Math.min(u1, HUB)) / 2, (y0 + y1) / 2, WALL + 0.015], Math.min(u1, HUB) - Math.max(u0, -HUB), y1 - y0, 0, frame, [Math.max(u0, -HUB) + HUB, y0]); };
    put(-wide, -DOOR.half, Y0, Y1); put(DOOR.half, wide, Y0, Y1);
    let from = Y0; for (const d of D.DECKS) { put(-DOOR.half, DOOR.half, from, d); from = d + DOOR.h; } put(-DOOR.half, DOOR.half, from, Y1);
    for (const y of [5.55, 11.95]) { const [a, b] = loc([-HUB + 0.02, y, -WALL - 0.03], [HUB - 0.02, y + 0.14, -WALL - 0.005]); bb(a, b, hub.orange, 0, frame); }
  });
  // the floor window and the dome: a wide frame, eight ribs, and the sky
  for (const [y, sgn] of [[Y0, -1], [Y1, 1]]) {
    const a = sgn > 0 ? y : y - WALL, b = a + WALL, R = 4.6, face = sgn > 0 ? 'down' : 'up', yy = sgn > 0 ? y - 0.015 : y + 0.015;
    for (const [x0, x1, z0, z1] of [[-HUB - WALL, HUB + WALL, -HUB - WALL, -R], [-HUB - WALL, HUB + WALL, R, HUB + WALL], [-HUB - WALL, -R, -R, R], [R, HUB + WALL, -R, R]]) { block([x0, a, z0], [x1, b, z1], HULL, 3); quilt('hub', 1 + sgn, [(x0 + x1) / 2, yy, (z0 + z1) / 2], x1 - x0, z1 - z0, face, null, [x0, sgn > 0 ? z0 : -z1]); }
    solid([-R, a, -R], [R, b, R]); bb([-R, (a + b) / 2 - 0.02, -R], [R, (a + b) / 2 + 0.02, R], GLASS);
    for (const k of [-1, 0, 1]) { bb([k * 2.3 - 0.07, a + 0.06, -R], [k * 2.3 + 0.07, b - 0.06, R], hub.white); bb([-R, a + 0.075, k * 2.3 - 0.07], [R, b - 0.075, k * 2.3 + 0.07], hub.white); }
    for (const s of [-1, 1]) { bb([s * R - 0.05, a - 0.03, -R - 0.05], [s * R + 0.05, b + 0.03, R + 0.05], hub.orange); bb([-R + 0.05, a - 0.03, s * R - 0.05], [R - 0.05, b + 0.03, s * R + 0.05], hub.orange); }
  }
  // long lights and handrails up the corners
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { bb([sx * 5.86 - 0.12, 0, sz * 5.86 - 0.12], [sx * 5.86 + 0.12, 17, sz * 5.86 + 0.12], hub.lamp); solid([sx * 5.86 - 0.14, 0, sz * 5.86 - 0.14], [sx * 5.86 + 0.14, 17, sz * 5.86 + 0.14]); }
  // the brass ball in its cage, and the board under it
  {
    const [x, y, z] = D.MIDDLE, g = add(new THREE.Group()); g.position.set(x, y, z); m.cage = g; for (const r of [[0, 0, 0], [H, 0, 0], [0, H, 0]]) deaf(mesh(new THREE.TorusGeometry(1.0, 0.025, 8, 48), hub.gray, [0, 0, 0], g, r));
    m.ball = deaf(mesh(new THREE.SphereGeometry(0.17, 24, 16), hub.brass, [0, 0, 0], g)); m.dot = deaf(mesh(new THREE.TorusGeometry(0.21, 0.012, 8, 30), hub.orange, [0, 0, 0], g, [H, 0, 0]));
    solid([x - 0.75, y - 0.85, z - 0.75], [x + 0.75, y + 0.85, z + 0.75], root, false); block([x - 0.78, y - 2.06, z - 0.78], [x + 0.78, y - 1.14, z + 0.78], hub.dark); bake(new THREE.CylinderGeometry(0.05, 0.09, 0.14, 18), hub.gray, [x, y - 1.08, z]); m.trim = [0, 1, 2, 3].map((k) => tag(pic('hub', 1.44, 0.8, X.drawTrim, [x + Math.sin(k * H) * 0.795, y - 1.6, z + Math.cos(k * H) * 0.795], [0, k * H, 0], 512, root, 0.4), 'trim'));
  }
  // the sixteen handles
  D.HANDLES.forEach((v, i) => {
    const g = add(new THREE.Group()), at = D.handleAt(i), onX = Math.abs(v[0]) === 2; g.position.set(onX ? Math.sign(v[0]) * 6 : at[0], at[1], onX ? at[2] : Math.sign(v[2]) * 6); g.rotation.y = onX ? (v[0] > 0 ? -H : H) : v[2] > 0 ? Math.PI : 0;
    deaf(mesh(new THREE.CapsuleGeometry(0.035, 0.56, 6, 14), hub.orange, [0, 0.2, 0.15], g, [0, 0, H])); for (const s of [-1, 1]) deaf(mesh(new THREE.BoxGeometry(0.06, 0.06, 0.14), hub.gray, [s * 0.26, 0.2, 0.08], g));
    const p = pic('hub', 0.78, 0.5, (c, w, h, o) => X.drawTag(c, w, h, { i, ...o }), [0, -0.2, 0.05], [0, 0, 0], 384, g, 0.3), hb = mesh(new THREE.BoxGeometry(0.84, 0.8, 0.22), UNSEEN, [0, 0, 0.11], g); tag(hb, 'handle', { handle: i }); m.handles.push({ g, p });
  });

  // ---------- The twelve modules ----------
  const quiltRun = (id, wall, a0, a1, v0, v1, n) => { quilt(id, n, onWall(wall, (a0 + a1) / 2, (v0 + v1) / 2, 0.015), a1 - a0, v1 - v0, WY[wall], G[id], [{ end: a0 + HALF, door: HALF - a1, left: a0, right: LONG - a1 }[wall], v0]); if (wall === 'end' || wall === 'door') sheet(M(id, '#cfd6d9'), onWall(wall, (a0 + a1) / 2, (v0 + v1) / 2, 0.006), a1 - a0 + 0.03, v1 - v0 + 0.03, WY[wall], null, G[id]); };
  const pane = (id, u0, u1, v0, v1, bars = 3) => { // a window in the end wall
    const z = mats(id); S(id, [u0, v0, LONG], [u1, v1, LONG + WALL]); B(id, [u0 + 0.01, v0 + 0.01, LONG + 0.18], [u1 - 0.01, v1 - 0.01, LONG + 0.22], GLASS, { hard: false }); for (let i = 1; i < bars; i++) { const u = u0 + ((u1 - u0) * i) / bars; B(id, [u - 0.05, v0, LONG + 0.1], [u + 0.05, v1, LONG + 0.3], z.white, { hard: false }); }
    for (const [a, b] of [[[u0 - 0.12, v0 - 0.12, LONG - 0.06], [u1 + 0.12, v0, LONG + 0.02]], [[u0 - 0.12, v1, LONG - 0.06], [u1 + 0.12, v1 + 0.12, LONG + 0.02]], [[u0 - 0.12, v0, LONG - 0.06], [u0, v1, LONG + 0.02]], [[u1, v0, LONG - 0.06], [u1 + 0.12, v1, LONG + 0.02]]]) B(id, a, b, z.orange, { hard: false });
  };
  for (const q of D.MODULES) {
    const { id, n } = q, z = mats(id), HW = HALF + WALL, E = LONG;
    // floor, ceiling and side walls
    B(id, [-HW, -WALL, 0], [HW, 0, E + WALL], HULL, { t: 3 }); B(id, [-HW, HIGH, 0], [HW, HIGH + WALL, E + WALL], HULL, { t: 3 });
    for (const s of [-1, 1]) B(id, [s * HALF, 0, 0], [s * HW, HIGH, E + WALL], HULL, { t: 3 });
    sheet(M(id, '#ffffff', { map: DECK, roughness: 0.8 }), [0, 0.012, -E / 2], 12, E, 'up', [2, 2], G[id]); quilt(id, n + 1, [0, HIGH - 0.012, -E / 2], 12, E, 'down', G[id], [0, 0], M(id, '#ffffff', { map: QUILT, emissive: '#ffffff', emissiveMap: QUILT, emissiveIntensity: 0.22, userData: { wall: true } }));
    quiltRun(id, 'left', 0, E, 0, HIGH, n); quiltRun(id, 'right', 0, E, 0, HIGH, n + 2);
    quiltRun(id, 'door', -HALF, -DOOR.half, 0, HIGH, n + 1); quiltRun(id, 'door', DOOR.half, HALF, 0, HIGH, n + 3); quiltRun(id, 'door', -DOOR.half, DOOR.half, DOOR.h, HIGH, n);
    { // corners cut off at 45 degrees, with the lights' wiring behind them; bands, a runner, and rails to swim along
      const c = 0.8, tint = M(id, TINT[id], { roughness: 0.75 }), soft = M(id, new THREE.Color(TINT[id]).lerp(new THREE.Color('#dfe5e7'), 0.55).getStyle(), { map: DECK, roughness: 0.8 });
      for (const s of [-1, 1]) {
        const g = new THREE.PlaneGeometry(E, c * Math.SQRT2), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * E / 4, uv.getY(i) * 0.5); g.rotateX(H / 2); g.rotateY(-s * H);
        bake(g, M(id, '#ffffff', { map: QUILT, roughness: 0.9 }), [s * (HALF - c / 2 - 0.02), HIGH - c / 2 - 0.02, -E / 2], undefined, null, G[id]); S(id, [s * (HALF - 0.45), HIGH - 0.45, 0], [s * HALF, HIGH, E], false);
        const p = onWall(s < 0 ? 'left' : 'right', E / 2, 0.44, 0.025); sheet(tint, p, E - 0.1, 0.56, WY[s < 0 ? 'left' : 'right'], null, G[id]);
        bake(new THREE.CylinderGeometry(0.028, 0.028, E - 1.6, 10), z.orange, [s * (HALF - 0.13), 3.18, -E / 2], [H, 0, 0], null, G[id]); for (let k = 0; k < 5; k++) B(id, [s * (HALF - 0.13), 3.165, 1 + k * 2.5 - 0.03], [s * HALF, 3.195, 1 + k * 2.5 + 0.03], z.gray, { hard: false });
      }
      sheet(soft, [0, 0.02, -E / 2 - 0.2], 1.9, E - 1.2, 'up', [2, 2], G[id]); for (const s of [-1, 1]) sheet(tint, [s * 1.0, 0.021, -E / 2 - 0.2], 0.09, E - 1.2, 'up', null, G[id]);
      for (const w of [2.6, 6, 9.4]) B(id, [-HALF + 0.82, HIGH - 0.1, w - 0.09], [HALF - 0.82, HIGH - 0.013, w + 0.09], z.gray, { hard: false });
    }
    // the end wall, round its opening
    const w = WINDOWS[id] ?? (id === 'berth' ? [-HATCH.half, HATCH.half, HATCH.v0, HATCH.v1] : id === 'airlock' ? [-LOCK_DOOR.half, LOCK_DOOR.half, 0, LOCK_DOOR.h] : null);
    const end = (u0, u1, v0, v1) => { if (u1 - u0 < 0.01 || v1 - v0 < 0.01) return; B(id, [u0, v0, E], [u1, v1, E + WALL], HULL, { t: 3 }); quiltRun(id, 'end', u0, u1, v0, v1, n + 3); };
    if (!w) end(-HALF, HALF, 0, HIGH); else if (id === 'berth') { const [p0, p1, v0, v1] = PORTHOLE; for (const s of [-1, 1]) { const [a, b] = s < 0 ? [-p1, -p0] : [p0, p1]; end(...(s < 0 ? [-HALF, a] : [b, HALF]), 0, HIGH); end(...(s < 0 ? [b, w[0]] : [w[1], a]), 0, HIGH); end(a, b, 0, v0); end(a, b, v1, HIGH); pane(id, a, b, v0, v1, 1); } end(w[0], w[1], 0, w[2]); end(w[0], w[1], w[3], HIGH); } else { end(-HALF, w[0], 0, HIGH); end(w[1], HALF, 0, HIGH); end(w[0], w[1], 0, w[2]); end(w[0], w[1], w[3], HIGH); }
    if (w) { const [a, b, c, d] = w, T = 0.012, z0 = E - 0.004, z1 = E + WALL - 0.02; B(id, [a, c, z0], [a + T, d, z1], z.white, { hard: false }); B(id, [b - T, c, z0], [b, d, z1], z.white, { hard: false }); B(id, [a, d - T, z0], [b, d, z1], z.white, { hard: false }); if (c > 0) B(id, [a, c, z0], [b, c + T, z1], z.white, { hard: false }); }
    if (WINDOWS[id]) pane(id, ...w, id === 'quarters' ? 2 : id === 'comms' ? 3 : 4);
    // lights, skirting, a doorway in orange, the sign over it, the breakers and the speaker
    for (const u of [-3, 3]) B(id, [u - 0.2, HIGH - 0.13, 0.8], [u + 0.2, HIGH - 0.02, E - 0.8], z.lamp, { hard: false });
    for (const s of [-1, 1]) B(id, [s * (HALF - 0.05), 0.013, 0.05], [s * HALF, 0.14, E - 0.05], z.gray, { hard: false });
    for (const [zone, w0, w1] of [['hub', -WALL - 0.06, -WALL + 0.01], [id, -0.01, 0.06]]) { const o = mats(zone).orange, d = DOOR.half - 0.008; const v = DOOR.h - 0.008; B(id, [-d - 0.12, 0, w0], [-d, v + 0.12, w1], o, { hard: false }); B(id, [d, 0, w0], [d + 0.12, v + 0.12, w1], o, { hard: false }); B(id, [-d, v, w0], [d, v + 0.12, w1], o, { hard: false }); }
    wallPic(id, 'hub', 0, DOOR.h + 0.48, 2.3, 0.5, (c, a, b) => X.drawDoorSign(c, a, b, { m: q }), 768, 0.05, 0.35); wallPic(id, 'door', 0, DOOR.h + 0.52, 2.0, 0.44, (c, a, b) => X.drawDoorSign(c, a, b, { m: q }), 768);
    const br = (wall) => { plate(id, wall, 2.05, 1.5, 0.56, 0.68, mats(wall === 'hub' ? 'hub' : id).gray); return tag(wallPic(id, wall, 2.05, 1.5, 0.5, 0.62, (c, a, b, o) => X.drawBreaker(c, a, b, { m: q, always: id === 'power', ...o }), 320, 0.055, 0.35), 'breaker', { module: id }); };
    m.breakersHub[id] = br('hub'); m.breakersIn[id] = br('door');
    plate(id, 'door', -2.3, 2.4, 0.98, 0.62, z.gray); m.speakers[id] = tag(wallPic(id, 'door', -2.3, 2.4, 0.92, 0.56, (c, a, b, o) => X.drawSpeaker(c, a, b, { n, ...o }), 512, 0.055, 0.35), 'speaker', { module: id });
  }
  // the hull between the starboard decks, where the truss is bolted on
  block([12, 4.6, -3], [18.8, 6.0, 3], HULL, 3); block([12, 11.0, -3], [18.8, 12.4, 3], HULL, 3);

  // Odile's labels, and the notes on the walls
  for (const [id, a, v, w, wall, text] of D.LABELS) { const side = wall === 'left' || wall === 'right'; wallPic(id, wall, side ? w : a, v, 1.25, 0.4, (c, x, y) => X.drawLabel(c, x, y, { text }), 512, 0.045); }
  for (const [k, q] of Object.entries(D.NOTES)) {
    const id = k === 'trim' ? 'quarters' : D.MODULES.find((x) => x.name === q.where).id, g = G[id], p = g.worldToLocal(new THREE.Vector3(...q.at)), wall = k === 'trim' ? 'hub' : Math.abs(p.x) > 5.5 ? (p.x < 0 ? 'left' : 'right') : 'door', a = wall === 'left' || wall === 'right' ? -p.z : p.x;
    if (k === 'cards') { D.POSTCARDS.forEach(([who], i) => wallPic(id, wall, a + ((i % 3) - 1) * 0.62, 2.0 - Math.floor(i / 3) * 0.48, 0.56, 0.4, (c, x, y) => { c.fillStyle = ['#ffd9c2', '#cfe6fb', '#d8ecd9'][i % 3]; c.fillRect(0, 0, x, y); X.fit(c, who, x / 2, y * 0.3, x * 0.9, 60); c.fillStyle = '#5b6a76'; for (let j = 0; j < 3; j++) c.fillRect(x * 0.1, y * (0.55 + j * 0.13), x * (j === 2 ? 0.4 : 0.8), y * 0.04); }, 256)); const t = onWall(wall, a, 1.76, 0.1), o = mesh(new THREE.BoxGeometry(0.1, 1, 1.9), UNSEEN, t, g); tag(o, 'note', { note: k }); continue; }
    tag(wallPic(id, wall, a, 1.5, 0.62, 0.78, (c, x, y) => X.drawNote(c, x, y, { title: q.title }), 384, 0.05, 0.25), 'note', { note: k });
  }

  // A desk: a stand with a tilted screen. face: the yaw it looks at you with, in the module's frame
  const desk = (id, u, w, face, name, extra, draw, { px = 512, sw = 0.92, sh = 0.62, high = 0 } = {}) => {
    const z = mats(id), g = add(new THREE.Group(), G[id]); g.position.set(u, 0, -w); g.rotation.y = face; g.updateMatrixWorld(true); const wide = sw / 2 + 0.06;
    bake(new THREE.BoxGeometry(wide * 1.5, 0.95 + high, 0.34), z.white, [0, (0.95 + high) / 2, -0.05], undefined, null, g); bake(new THREE.BoxGeometry(wide * 2, 0.07, 0.62), z.dark, [0, 0.985 + high, 0], undefined, null, g); bake(new THREE.BoxGeometry(wide * 2, sh + 0.1, 0.06), z.dark, [0, 1.02 + high + sh / 2, -0.085], [-0.35, 0, 0], null, g);
    const side = Math.abs(Math.sin(face)) > 0.5; { const a = side ? 0.32 : wide, b = side ? wide : 0.32; solid([-a, 0, -b], [a, 1.0 + high, b], add(Object.assign(new THREE.Group(), {}), G[id])).parent.position.set(u, 0, -w); }
    const p = pic(id, sw, sh, draw, [0, 1.035 + high + sh / 2, -0.045], [-0.35, 0, 0], px, g, 0.6); const o = mesh(new THREE.BoxGeometry(wide * 2, 0.55 + sh, 0.5), UNSEEN, [0, 0.85 + high + sh / 2, 0], g); tag(o, name, extra); return p;
  };

  // ---------- 1 · Cargo Hold ----------
  {
    const id = 'cargo', z = mats(id), { from, cell, n } = D.NET, x1 = from[0] + n[0] * cell, y1 = from[1] + n[1] * cell, z1 = from[2] + n[2] * cell;
    const bar = (a, b, r = 0.03) => { const l = Math.hypot(...a.map((v, i) => b[i] - v)), ax = a.findIndex((v, i) => v !== b[i]); bake(new THREE.CylinderGeometry(r, r, l, 8), z.orange, mid(a, b), ax === 0 ? [0, 0, H] : ax === 2 ? [H, 0, 0] : [0, 0, 0]); };
    for (const y of [from[1], y1]) for (const q of [from[2], z1]) bar([from[0], y, q], [x1, y, q]); for (const y of [from[1], y1]) for (const x of [from[0], x1]) bar([x, y, from[2]], [x, y, z1]); for (const x of [from[0], x1]) for (const q of [from[2], z1]) bar([x, from[1], q], [x, y1, q]);
    for (let i = 0; i <= n[0]; i++) for (let j = 0; j <= n[1]; j++) for (let k = 0; k <= n[2]; k++) bake(new THREE.BoxGeometry(0.05, 0.05, 0.05), z.gray, [from[0] + i * cell, from[1] + j * cell, from[2] + k * cell]);
    const stripes = M(id, '#ffffff', { map: tex(256, 256, (c, w, h) => { c.fillStyle = '#ffcc3d'; c.fillRect(0, 0, w, h); c.fillStyle = X.NAVY; for (let i = -4; i < 8; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64 + 32, 0); c.lineTo(i * 64 - 224, h); c.lineTo(i * 64 - 256, h); c.fill(); } }) });
    for (const p of D.POSTS) { const c = D.cellAt(p), r = 0.5; block(c.map((v) => v - r), c.map((v) => v + r), stripes); }
    const look = { adapter: ['DOCKING ADAPTER', X.ORANGE, '#1c1206'], soup: ['TOMATO SOUP', '#c93a26', '#fff'], socks: ['SPARE SOCKS', '#3f8fd6', '#0b1622'], paper: ['MANUALS, VOL. 1–40', '#dfe5e7', X.NAVY] };
    for (const c of D.CRATES) { const [t, bg, fg] = look[c.id], g = add(new THREE.Group()), o = mesh(new THREE.BoxGeometry(1.08, 1.08, 1.08), picMat(id, tex(384, 384, (q, w, h) => { q.fillStyle = bg; q.fillRect(0, 0, w, h); q.strokeStyle = fg; q.lineWidth = 14; q.strokeRect(20, 20, w - 40, h - 40); if (c.id === 'adapter') { q.beginPath(); q.arc(w / 2, h * 0.38, 66, 0, 7); q.stroke(); q.beginPath(); q.arc(w / 2, h * 0.38, 34, 0, 7); q.stroke(); } X.block(q, t, w * 0.12, h * (c.id === 'adapter' ? 0.58 : 0.2), w * 0.76, h * (c.id === 'adapter' ? 0.3 : 0.6), { size: 62, color: fg, align: 'center', weight: 700 }); })), [0, 0, 0], g); o.userData.collider = true; tag(o, 'crate', { crate: c.id }); g.position.set(...D.cellAt(c.start)); m.crates[c.id] = g; }
    const gc = D.cellAt(D.GATE), gm = M(id, '#3fbf63', { emissive: '#3fbf63', emissiveIntensity: 0.5 }); for (const s of [-1, 1]) for (const t of [-1, 1]) { bake(new THREE.BoxGeometry(1.26, 0.076, 0.076), gm, [gc[0], gc[1] + s * 0.59, gc[2] + t * 0.59]); bake(new THREE.BoxGeometry(0.076, 1.1, 0.076), gm, [gc[0] + s * 0.59, gc[1], gc[2] + t * 0.59]); bake(new THREE.BoxGeometry(0.076, 0.076, 1.1), gm, [gc[0] + s * 0.59, gc[1] + t * 0.59, gc[2]]); }
    { const p = G[id].worldToLocal(new THREE.Vector3(...gc)); wallPic(id, 'left', -p.z, 1.7, 1.1, 0.34, (c, w, h) => X.drawLabel(c, w, h, { text: 'GREEN GATE: DOCKING ADAPTER ONLY. O.' })); }
    plate(id, 'door', 4.6, 1.4, 0.5, 0.7, z.dark); m.lever = add(new THREE.Group(), G[id]); m.lever.position.set(4.6, 1.4, -0.08); deaf(mesh(new THREE.CapsuleGeometry(0.03, 0.34, 6, 12), z.orange, [0, 0.14, -0.1], m.lever, [0.5, 0, 0])); wallPic(id, 'door', 4.6, 1.92, 0.9, 0.24, (c, w, h) => X.drawLabel(c, w, h, { text: 'PUT IT ALL BACK' }), 384); hitB(id, [4.3, 1, 0.02], [4.9, 1.8, 0.4], 'net-lever');
    for (const s of [-1, 1]) { B(id, [s * 4.5, 0, 11.3], [s * 5.9, 2.4, 11.9], z.white); for (let k = 0; k < 3; k++) B(id, [s * 4.55, 0.15 + k * 0.78, 11.26], [s * 5.85, 0.78 + k * 0.78, 11.3], k === 1 ? z.orange : z.gray, { hard: false }); }
  }

  // ---------- 2 · Berth ----------
  {
    const id = 'berth', z = mats(id);
    for (const [a, b] of [[[-1.25, 0.05, 11.93], [-1, 2.75, 12]], [[1, 0.05, 11.93], [1.25, 2.75, 12]], [[-1, 2.5, 11.93], [1, 2.75, 12]], [[-1, 0.05, 11.93], [1, 0.3, 12]]]) B(id, a, b, z.orange, { hard: false });
    const g = add(new THREE.Group(), G[id]); g.position.set(-1, 0.3, -12.1); m.hatch = g; const dr = mesh(new THREE.BoxGeometry(1.98, 2.18, 0.12), z.white, [1, 1.1, 0], g); void dr; const wh = add(new THREE.Group(), g); wh.position.set(1, 0.95, 0.12); m.hatchWheel = wh; deaf(mesh(new THREE.TorusGeometry(0.3, 0.035, 10, 36), z.orange, [0, 0, 0], wh)); for (let i = 0; i < 3; i++) deaf(mesh(new THREE.BoxGeometry(0.58, 0.04, 0.04), z.orange, [0, 0, 0], wh, [0, 0, (i * Math.PI) / 3]));
    deaf(mesh(new THREE.CircleGeometry(0.2, 28), M(id, '#0c1626'), [1, 1.72, 0.066], g)); deaf(mesh(new THREE.TorusGeometry(0.2, 0.03, 8, 28), z.gray, [1, 1.72, 0.07], g)); m.hatchLamp = deaf(mesh(new THREE.SphereGeometry(0.09, 16, 12), new THREE.MeshStandardMaterial({ color: '#7a2a1a', emissive: '#ff4a2a', emissiveIntensity: 0.6 }), [0, 2.98, -11.95], G[id]));
    m.hatchSolid = S(id, [-1, 0.3, 11.98], [1, 2.5, 12.3]); hitB(id, [-1, 0.3, 11.75], [1, 2.5, 11.97], 'hatch');
    m.collar = desk(id, -3.6, 11.5, 0, 'collar', {}, (c, w, h, o) => X.drawDesk(c, w, h, { title: 'DOCKING COLLAR', ...o }));
    m.desks.bend = desk(id, 3.4, 10.4, 0, 'joint', { joint: 'bend' }, (c, w, h, o) => X.drawDesk(c, w, h, { title: 'ARM · BEND', ...o }));
    // the collar's three rings on the wall round the hatch, and a bench with straps for whoever arrives
    B(id, [-5.9, 0, 6.2], [-5.2, 0.45, 9.8], z.white); B(id, [-5.95, 0.45, 6.2], [-5.2, 0.55, 9.8], z.blue); for (const w of [6.9, 8, 9.1]) B(id, [-5.95, 0.55, w - 0.06], [-5.85, 1.5, w + 0.06], z.orange, { hard: false });
    B(id, [5.3, 0, 6], [5.95, 1.9, 9.4], z.white); for (let k = 0; k < 4; k++) B(id, [5.26, 0.12 + k * 0.45, 6.1], [5.3, 0.5 + k * 0.45, 9.3], k % 2 ? z.gray : z.blue, { hard: false });
    m.welcome = null;
  }

  // ---------- 3 · Waterworks ----------
  const thruster = (id, k) => { m.thrusters[k] = desk(id, 4.6, 11.5, 0, 'thruster', { thruster: k }, (c, w, h, o) => X.drawDesk(c, w, h, { title: `${k.toUpperCase()} THRUSTER`, ...o })); };
  {
    const id = 'water', z = mats(id), wet = M(id, '#6fc0ea', { roughness: 0.15, transparent: true, opacity: 0.55 });
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const w = 2.6 + k * 2.9, u = s * 4.9; cyl(id, 0.82, 2.5, z.white, [u, 1.45, w]); cyl(id, 0.84, 0.16, z.orange, [u, 0.9, w]); cyl(id, 0.84, 0.16, z.blue, [u, 2.3, w]); orb(id, 0.82, z.white, [u, 2.7, w], [1, 0.4, 1], 24); cyl(id, 0.9, 0.2, z.gray, [u, 0.1, w]); S(id, [u - 0.8, 0, w - 0.8], [u + 0.8, 3.02, w + 0.8]); const t = pic(id, 0.62, 0.4, (c, a, b) => X.drawLabel(c, a, b, { text: `WATER ${s < 0 ? k + 1 : k + 4}` }), [u, 1.55, -w], [0, s < 0 ? H : -H, 0], 256, G[id]), R = 0.824; t.geometry = new THREE.CylinderGeometry(R, R, 0.4, 14, 1, true, -0.31 / R, 0.62 / R); }
    for (const s of [-1, 1]) { B(id, [s * 4.86, 3.0, 2.6], [s * 4.94, 3.9, 2.7], z.gray, { hard: false }); B(id, [s * 4.84, 3.85, 1.6], [s * 4.96, 3.97, 11.5], z.gray, { hard: false }); }
    thruster(id, 'roll');
    B(id, [-3.9, 0, 10.9], [-1.6, 0.9, 11.9], z.white); B(id, [-3.95, 0.9, 10.85], [-1.55, 0.97, 11.95], z.dark); const wob = mesh(new THREE.SphereGeometry(0.34, 26, 18), wet, [-2.7, 1.75, -11.2], G[id]); m.floaty.push({ o: wob, wobble: true }); deaf(wob);
  }

  // ---------- 4 · Gym ----------
  {
    const id = 'gym', z = mats(id);
    const bike = MADE.bike(X.ORANGE); for (let k = 0; k < 3; k++) { const u = 2.3, w = 3.4 + k * 2.3; B(id, [u - 0.12, 0, w - 0.5], [u + 1.9, 0.1, w + 0.5], z.gray); put(id, bike, [u + 0.27, 0.1, w]); S(id, [u - 0.1, 0, w - 0.32], [u + 1.75, 1.3, w + 0.32]); }
    B(id, [-5.96, 1.0, 7.3], [-5.55, 2.2, 9.9], z.white); B(id, [-5.55, 1.1, 7.4], [-5.5, 2.1, 9.8], z.dark, { hard: false }); B(id, [-5.6, 1.0, 7.2], [-5.0, 1.08, 7.3], z.orange, { hard: false }); B(id, [-5.6, 2.12, 7.2], [-5.0, 2.2, 7.3], z.orange, { hard: false });
    B(id, [-4.2, 0, 2.2], [-2.4, 0.06, 5.4], z.blue, { hard: false }); for (let k = 0; k < 4; k++) { cyl(id, 0.05, 0.4, z.gray, [-5.5, 0.5, 2.3 + k * 0.7], [H, 0, 0]); for (const s of [-1, 1]) cyl(id, 0.14 + k * 0.02, 0.1, z.dark, [-5.5, 0.5, 2.3 + k * 0.7 + s * 0.18], [H, 0, 0]); } B(id, [-5.9, 0, 1.9], [-5.1, 0.36, 4.9], z.white);
    thruster(id, 'pitch');
  }

  // ---------- 5 · Command ----------
  {
    const id = 'command', z = mats(id);
    m.command = desk(id, 0, 9.6, 0, 'command', {}, (c, w, h, o) => X.drawDesk(c, w, h, { title: 'COMMAND DESK', ...o }), { sw: 1.5, sh: 0.8, px: 768 });
    for (const s of [-1, 1]) { B(id, [s * 2.2, 0, 10.6], [s * 5.8, 0.85, 11.7], z.white); B(id, [s * 2.15, 0.85, 10.55], [s * 5.85, 0.93, 11.75], z.dark); for (let k = 0; k < 12; k++) B(id, [s * (2.5 + (k % 6) * 0.5), 0.93, 10.85 + Math.floor(k / 6) * 0.4], [s * (2.66 + (k % 6) * 0.5), 0.97, 11.01 + Math.floor(k / 6) * 0.4], [z.orange, z.blue, z.pilot, z.sage][(k * 7) % 4], { hard: false }); }
    // the good chair
    put(id, MADE.goodChair(X.ORANGE), [0, 0, 7.8], Math.PI); S(id, [-0.36, 0, 7.45], [0.36, 0.74, 8.12]); S(id, [-0.31, 0.74, 7.4], [0.31, 1.33, 7.62]);
    for (const s of [-1, 1]) { B(id, [s * 5.3, 0, 6.6], [s * 5.95, 2.1, 9.8], z.white); for (let k = 0; k < 5; k++) for (let j = 0; j < 2; j++) B(id, [s * 5.28, 1.1 + j * 0.46, 6.75 + k * 0.6], [s * 5.3, 1.46 + j * 0.46, 7.2 + k * 0.6], (k + j) % 3 ? z.dark : z.blue, { hard: false }); }
  }

  // ---------- 6 · Airlock ----------
  {
    const id = 'airlock', z = mats(id), { from, half } = D.LOCK, F0 = from - 0.2, L = LOCK_DOOR;
    const wall = (a, b) => { B(id, a, b, M(id, '#e6ebed', { map: QUILT, roughness: 0.9 }), { t: [4, 2] }); };
    wall([-half - 0.2, 0, F0], [-L.half, HIGH, from]); wall([L.half, 0, F0], [3.4, HIGH, from]); wall([-L.half, L.h, F0], [L.half, HIGH, from]); for (const s of [-1, 1]) wall([s * half, 0, from], [s * (half + 0.2), HIGH, LONG]);
    const leaf = (name, w0) => { const g = add(new THREE.Group(), G[id]); g.position.set(0, 0, -(w0 + 0.1)); const parts = [-1, 1].map((s) => { const o = mesh(new THREE.BoxGeometry(L.half, L.h, 0.1), z.gray, [s * L.half / 2, L.h / 2, 0], g); for (const f of [-1, 1]) deaf(mesh(new THREE.BoxGeometry(0.16, L.h - 0.3, 0.02), z.orange, [-s * 0.4, 0, f * 0.056], o)); return o; }); const so = S(id, [-L.half, 0, w0 + 0.02], [L.half, L.h, w0 + 0.18]); m.doors[name] = { parts, solid: so, w: L.half, k: 0 }; };
    leaf('in', F0); leaf('out', LONG + 0.1);
    const button = (name, wallName, a, v, d) => { const o = add(new THREE.Group(), G[id]); o.position.set(...a); o.rotation.y = WY[wallName]; mesh(new THREE.BoxGeometry(0.36, 0.5, 0.06), z.dark, [0, 0, 0.03], o); const lamp = mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.06, 24), new THREE.MeshStandardMaterial({ color: '#2f7a45', emissive: '#3fdc74', emissiveIntensity: 0.6 }), [0, 0.06, 0.08], o, [H, 0, 0]); void v; void d; mesh(new THREE.BoxGeometry(0.26, 0.09, 0.02), z.white, [0, -0.15, 0.065], o); tag(o, 'lock', { button: name }); (m.lockLamps ??= {})[name] = lamp; };
    button('in', 'end', [2.8, 1.4, -F0 + 0.0]); button('mid', 'right', [half - 0.0, 1.4, -9.8]); { const p = G[id].worldToLocal(new THREE.Vector3(18.8, 7.8, 2.1)); button('out', 'end', [p.x, p.y, p.z]); m.outButton = G[id].children.at(-1); m.outButton.rotation.y = Math.PI; }
    pic(id, 0.9, 0.3, (c, w, h) => X.drawLabel(c, w, h, { text: 'ONE DOOR AT A TIME. O.' }), [2.8, 2.05, -F0 + 0.012], [0, 0, 0], 384, G[id]);
    { const p = pic('out', 1.5, 0.34, (c, w, h) => X.drawDoorSign(c, w, h, { m: D.MODULE.airlock }), [18.83, 10.05, 0], [0, H, 0], 512, root, 0.3); void p; }
    // five suits, hung up along the starboard... well, along this wall
    for (let k = 0; k < D.COUNTS.suits; k++) { const w = 6.05 + k * 1.24, u = 5.45; bake(new THREE.CapsuleGeometry(0.27, 0.62, 8, 20), z.white, [u, 1.25, -w], undefined, null, G[id]); orb(id, 0.27, z.white, [u, 1.98, w], undefined, 36); bake(new THREE.SphereGeometry(0.276, 36, 14, 0, Math.PI * 2, 0, 0.8), M(id, '#e0a23a', { roughness: 0.25 }), [u, 1.98, -w], [0, 0, H], null, G[id]); bake(new THREE.TorusGeometry(0.198, 0.016, 8, 36), z.gray, [u - 0.192, 1.98, -w], [0, H, 0], null, G[id]); for (const s of [-1, 1]) { bake(new THREE.CapsuleGeometry(0.1, 0.5, 6, 12), z.white, [u - 0.04, 1.3, -w - s * 0.36], [s * 0.16, 0, 0], null, G[id]); bake(new THREE.CapsuleGeometry(0.12, 0.36, 6, 12), z.white, [u, 0.55, -w - s * 0.15], undefined, null, G[id]); } cyl(id, 0.283, 0.09, [z.orange, z.blue, z.sage, z.red, z.brass][k], [u, 1.36, w]); B(id, [u - 0.1, 2.3, w - 0.02], [5.98, 2.34, w + 0.02], z.gray, { hard: false }); cyl(id, 0.02, 0.09, z.gray, [u, 2.275, w], undefined, 8); } S(id, [5.1, 0.2, 5.7], [5.98, 2.35, 11.4]);
    m.desks.lift = desk(id, -4.4, 5.4, H, 'joint', { joint: 'lift' }, (c, w, h, o) => X.drawDesk(c, w, h, { title: 'ARM · LIFT', ...o })); B(id, [-5.9, 0, 9.3], [-2.8, 0.45, 11.8], z.white); B(id, [-5.9, 0.45, 9.3], [-2.8, 0.52, 11.8], z.blue);
  }

  // ---------- 7 · Quarters ----------
  {
    const id = 'quarters', z = mats(id);
    for (const [n, b] of D.BUNKS.entries()) {
      const f = new THREE.Vector3(...b.face), hd = new THREE.Vector3(...b.head), side = new THREE.Vector3().crossVectors(hd, f), g = add(new THREE.Group()); g.position.set(...b.at); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, hd, f)); g.updateMatrixWorld(true);
      const bag = [z.orange, z.blue, z.sage, z.red, z.brass, z.dark][n], q = (geo, mat, pos, rot, sc) => bake(geo, mat, pos, rot, sc, g);
      q(new THREE.BoxGeometry(1.0, 2.1, 0.08), z.gray, [0, 0, 0.045]); q(new THREE.CapsuleGeometry(0.36, 1.05, 8, 22), bag, [0, -0.22, 0.13], undefined, [1, 1, 0.42]); q(new THREE.BoxGeometry(0.66, 0.36, 0.12), z.white, [0, 0.8, 0.14]); q(new THREE.BoxGeometry(0.03, 1.2, 0.02), z.white, [0, -0.25, 0.285]); for (const y of [-0.75, 0.15]) q(new THREE.BoxGeometry(0.92, 0.07, 0.03), z.gray, [0, y, 0.29]);
      const s = solid([-0.5, -1.05, 0], [0.5, 1.05, 0.3], g, false); void s; const hb = mesh(new THREE.BoxGeometry(1.0, 2.1, 0.36), UNSEEN, [0, 0, 0.18], g); tag(hb, 'bunk', { bunk: b.id });
      m.beds[b.id] = deaf(pic(id, 0.62, 0.22, (c, w, h, o) => { X.drawLabel(c, w, h, { text: ' ' }); X.fit(c, o?.name ?? 'WHO SLEPT HERE?', w * 0.53, h * 0.54, w * 0.86, 70, { color: o?.name ? X.NAVY : '#7c8891' }); }, [0, 0.42, 0.316], [0, 0, 0], 384, g, 0.3)); q(new THREE.BoxGeometry(0.616, 0.216, 0.05), z.white, [0, 0.42, 0.288]);
    }
    { const p = G[id].worldToLocal(new THREE.Vector3(...D.cardHome(1))); plate(id, 'door', p.x, p.y - 0.33, 2.35, 1.35, z.dark, 0.03); wallPic(id, 'door', p.x, p.y + 0.52, 2.2, 0.26, (c, w, h) => { c.fillStyle = X.NAVY; c.fillRect(0, 0, w, h); X.fit(c, 'CREW 18 · WHO SLEPT WHERE?', w / 2, h / 2, w * 0.94, 60, { color: '#fff' }); }, 768); }
    D.CREW.forEach((name, i) => { const p = G[id].worldToLocal(new THREE.Vector3(...D.cardHome(i))); const o = pic(id, 0.68, 0.44, (c, w, h) => { X.drawLabel(c, w, h, { text: ' ' }); X.fit(c, name, w * 0.53, h * 0.52, w * 0.84, 74); }, [p.x, p.y, p.z], [0, Math.PI, 0], 320, G[id], 0.3); m.cards[name] = tag(o, 'card', { name }); });
    m.roll = tag(wallPic(id, 'door', 2.83, 1.5, 0.62, 0.72, (c, w, h, o) => { c.fillStyle = X.NAVY; c.fillRect(0, 0, w, h); c.fillStyle = X.ORANGE; c.fillRect(0, 0, w, h * 0.2); X.fit(c, 'ROLL CALL', w / 2, h * 0.105, w * 0.9, 50, { color: '#1c1206' }); X.block(c, o?.text ?? 'Your number, please', w * 0.08, h * 0.26, w * 0.84, h * 0.66, { size: 52, color: '#fff', align: 'center', weight: 700 }); }, 384, 0.055, 0.45), 'roll'); plate(id, 'door', 2.83, 1.5, 0.68, 0.78, z.gray);
    // three odd socks on a line
    B(id, [5.93, 2.1, 8.2], [5.96, 2.12, 10.4], z.gray, { hard: false }); [[X.ORANGE, '#2c3a4d'], [X.SAGE, '#efe9da'], [X.BLUE, '#e9c25a']].forEach(([c, trim], k) => put(id, MADE.sock(c, trim), [5.945, 2.1, 8.55 + k * 0.62], H));
    const g = add(new THREE.Group(), G[id]); g.position.set(0, 0, 0.2); const d = DOOR; const parts = [-1, 1].map((s) => { const o = mesh(new THREE.BoxGeometry(d.half, d.h, 0.14), z.white, [s * d.half / 2, d.h / 2, 0], g); for (const f of [-1, 1]) { deaf(mesh(new THREE.BoxGeometry(0.14, d.h - 0.4, 0.02), z.orange, [-s * 0.5, 0, f * 0.075], o)); } return o; }); m.doors.quarters = { parts, solid: S(id, [-d.half, 0, -0.3], [d.half, d.h, -0.1]), w: d.half, k: 0 };
  }

  // ---------- 8 · Wardroom ----------
  {
    const id = 'wardroom', z = mats(id);
    cyl(id, 1.75, 0.09, z.white, [0, 0.8, 7.4], undefined, 80); cyl(id, 1.78, 0.04, z.orange, [0, 0.78, 7.4], undefined, 80); cyl(id, 0.14, 0.76, z.gray, [0, 0.38, 7.4]); cyl(id, 0.6, 0.05, z.gray, [0, 0.03, 7.4]); S(id, [-1.25, 0, 6.15], [1.25, 0.85, 8.65]); S(id, [-1.7, 0.6, 6.9], [1.7, 0.85, 7.9]); S(id, [-0.5, 0.6, 5.7], [0.5, 0.85, 9.1]);
    for (let k = 0; k < D.COUNTS.chairs; k++) { const a = (k / 7) * Math.PI * 2 + 0.22, u = Math.sin(a) * 2.45, w = 7.4 + Math.cos(a) * 2.45; cyl(id, 0.27, 0.07, k % 2 ? z.blue : z.sage, [u, 0.5, w]); cyl(id, 0.04, 0.46, z.gray, [u, 0.24, w]); cyl(id, 0.22, 0.03, z.gray, [u, 0.02, w]); bake(new THREE.BoxGeometry(0.46, 0.4, 0.05), k % 2 ? z.blue : z.sage, [u + Math.sin(a) * 0.25, 0.86, -(w + Math.cos(a) * 0.25)], [0, -a, 0], null, G[id]); for (const o of [-0.13, 0.13]) bake(new THREE.BoxGeometry(0.035, 0.26, 0.03), z.gray, [u + Math.sin(a) * 0.235 + Math.cos(a) * o, 0.6, -(w + Math.cos(a) * 0.235 - Math.sin(a) * o)], [0, -a, 0], null, G[id]); S(id, [u - 0.24, 0, w - 0.24], [u + 0.24, 0.62, w + 0.24]); }
    B(id, [5.1, 0, 5.2], [5.95, 0.92, 11.4], z.white); B(id, [5.05, 0.92, 5.15], [5.95, 1.0, 11.45], z.dark); B(id, [5.35, 1.7, 5.2], [5.95, 2.45, 11.4], z.white); for (let k = 0; k < 6; k++) B(id, [5.33, 1.76, 5.28 + k * 1.03], [5.35, 2.39, 6.2 + k * 1.03], k % 3 === 1 ? z.orange : z.gray, { hard: false }); for (let k = 0; k < 5; k++) put(id, MADE.jar([X.ORANGE, X.BLUE, X.SAGE, '#d9412b', '#e9c25a'][k]), [5.5, 1.0, 6 + k * 0.5], -H + (k - 2) * 0.09);
    for (const [k, c] of [[0, X.ORANGE], [1, X.SAGE], [2, X.BLUE]]) put(id, MADE.sippy(c), [-0.5 + k * 0.5, 0.845, 7.2 + (k % 2) * 0.5], k * 2.2 + 0.4, 1.12);
    B(id, [-5.9, 0, 7.6], [-5.1, 1.1, 10.8], z.white); for (let k = 0; k < 9; k++) { const w = 7.8 + k * 0.32, top = 1.45 + (k % 3) * 0.08; B(id, [-5.75, 1.1, w], [-5.3, top, w + 0.18], [z.red, z.blue, z.sage, z.orange][k % 4], { hard: false }); B(id, [-5.301, top - 0.19, w + 0.03], [-5.295, top - 0.07, w + 0.15], z.white, { hard: false }); B(id, [-5.296, top - 0.12, w + 0.05], [-5.291, top - 0.105, w + 0.13], z.dark, { hard: false }); }
  }

  // ---------- 9 · Power Room ----------
  {
    const id = 'power', z = mats(id);
    for (let k = 0; k < D.COUNTS.batteries; k++) { const w = 2.9 + Math.floor(k / 2) * 1.55, v = k % 2 ? 1.55 : 0.35; B(id, [-5.95, v, w - 0.6], [-5.1, v + 1.0, w + 0.6], z.dark); B(id, [-5.1, v + 0.14, w - 0.5], [-5.07, v + 0.86, w + 0.5], z.orange, { hard: false }); B(id, [-5.07, v + 0.62, w - 0.4], [-5.055, v + 0.74, w + 0.4], z.pilot, { hard: false }); B(id, [-5.09, v + 0.9, w - 0.12], [-5.05, v + 0.97, w + 0.12], z.sage, { hard: false }); } B(id, [-5.95, 0, 2.2], [-5.05, 0.35, 8.25], z.gray); B(id, [-5.95, 1.35, 2.2], [-5.6, 1.55, 8.25], z.gray, { hard: false });
    plate(id, 'end', 0, 1.6, 3.1, 1.76, z.gray, 0.05); m.board = tag(wallPic(id, 'end', 0, 1.6, 2.96, 1.62, X.drawBoard, 1024, 0.07, 0.5), 'board');
    cyl(id, 0.42, 0.1, z.white, [2.7, 1.45, 11.94], [H, 0, 0]); m.sleep = tag(mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.16, 36), M(id, '#d9412b', { roughness: 0.4 }), [2.7, 1.45, -11.82], G[id], [H, 0, 0]), 'sleep');
    thruster(id, 'yaw'); for (let k = 0; k < 4; k++) { B(id, [5.2, 0, 2.2 + k * 1.9], [5.95, 2.5, 3.8 + k * 1.9], z.white); for (let j = 0; j < 5; j++) B(id, [5.18, 0.3 + j * 0.44, 2.35 + k * 1.9], [5.2, 0.6 + j * 0.44, 3.65 + k * 1.9], (j + k) % 4 ? z.gray : z.blue, { hard: false }); }
  }

  // ---------- 10 · Comms ----------
  {
    const id = 'comms', z = mats(id);
    m.commsDesk = desk(id, -4.6, 8.2, H, 'comms', {}, (c, w, h, o) => X.drawDesk(c, w, h, { title: 'INCOMING CALLS', ...o }), { sw: 1.2, sh: 0.7 });
    m.desks.swing = desk(id, 0, 10.4, 0, 'joint', { joint: 'swing' }, (c, w, h, o) => X.drawDesk(c, w, h, { title: 'ARM · SWING', ...o }));
    for (let k = 0; k < 4; k++) { const w = 6 + k * 1.45; B(id, [5.2, 0, w - 0.65], [5.95, 2.3, w + 0.65], z.dark); for (let j = 0; j < 7; j++) B(id, [5.18, 0.25 + j * 0.28, w - 0.5], [5.2, 0.4 + j * 0.28, w + 0.5], [z.pilot, z.orange, z.gray, z.sage][(j * 3 + k) % 4], { hard: false }); }
    for (const s of [-1, 1]) { B(id, [s * 3.2, 0, 11.1], [s * 5.4, 0.9, 11.9], z.white); B(id, [s * 3.15, 0.9, 11.05], [s * 5.45, 0.97, 11.95], z.dark); } bake(MADE.dish(), PAINT(id), [-4.3, 1.5, -11.52], [H - 0.5, 0, 0], null, G[id]); cyl(id, 0.022, 0.5, z.gray, [-4.3, 1.22, 11.545], undefined, 16); cyl(id, 0.13, 0.03, z.gray, [-4.3, 0.985, 11.545], undefined, 28, 0.11);
  }

  // ---------- 11 · Lab ----------
  {
    const id = 'lab', z = mats(id);
    cyl(id, 0.85, 0.85, z.white, [0, 0.425, 6], undefined, 36, 0.7); cyl(id, 0.74, 0.05, z.orange, [0, 0.87, 6], undefined, 36); S(id, [-0.72, 0, 5.28], [0.72, 0.9, 6.72]);
    const g = add(new THREE.Group(), G[id]); g.position.set(0, 1.65, -6); m.model = g; const q = (geo, mat, p, r) => deaf(mesh(geo, mat, p, g, r)); q(new THREE.BoxGeometry(0.2, 0.62, 0.2), z.white, [0, 0, 0]); for (const y of [-0.2, 0, 0.2]) { q(new THREE.BoxGeometry(0.92, 0.13, 0.18), z.white, [0, y, 0]); q(new THREE.BoxGeometry(0.18, 0.13, 0.92), z.white, [0, y, 0]); } q(new THREE.BoxGeometry(0.02, 0.2, 0.7), z.blue, [0.66, 0.14, 0]); q(new THREE.SphereGeometry(0.05, 14, 10), z.orange, [0, 0, -0.5]);
    hitB(id, [-0.72, 0.5, 5.28], [0.72, 2.3, 6.72], 'model');
    for (const s of [-1, 1]) { B(id, [s * 4.9, 0, 4.6], [s * 5.95, 0.9, 10.8], z.white); B(id, [s * 4.85, 0.9, 4.55], [s * 5.95, 0.97, 10.85], z.dark); for (let k = 0; k < 6; k++) { const w = 5.2 + k * 0.95, u = s * (5.3 + (k % 2) * 0.2); put(id, k % 3 === 0 ? MADE.microscope() : k % 3 === 1 ? MADE.tubeRack([['#e8751f', '#5f9ed0', '#8fbf6a', '#d9412b', '#b48ad0'], ['#8fbf6a', '#e9c25a', '#d9412b', '#5f9ed0', '#e8751f']][s < 0 ? 0 : 1]) : MADE.washBottle(s < 0 ? X.BLUE : X.ORANGE), [u, 0.97, w], -s * H + (k % 2 ? 0.25 : -0.2)); } }
    hitB(id, [-5.95, 2.45, 7.3], [-5.8, 2.95, 8.7], 'science');
  }

  // ---------- 12 · Greenhouse ----------
  {
    const id = 'garden', z = mats(id), pink = M(id, '#ff9bd8', { emissive: '#ff8fd2', emissiveIntensity: 0.8 }), frost = M(id, '#f3dfec', { roughness: 0.95, emissive: '#ffb7e2', emissiveIntensity: 0.18 });
    const [u0, u1, w0, w1] = [-1.55, 1.55, 4.55, 7.65]; B(id, [u0 - 0.1, 0, w0 - 0.1], [u1 + 0.1, 0.75, w1 + 0.1], z.white); B(id, [u0, 0.75, w0], [u1, 3.75, w1], frost); B(id, [u0 - 0.1, 3.75, w0 - 0.1], [u1 + 0.1, 3.9, w1 + 0.1], z.white); for (const u of [u0, u1]) for (const w of [w0, w1]) B(id, [u - 0.08, 0.75, w - 0.08], [u + 0.08, 3.75, w + 0.08], z.orange, { hard: false }); cyl(id, 0.35, 0.3, pink, [0, 4.03, 6.1]);
    m.ports.front = desk(id, 0, 3.55, 0, 'port', { port: 'front' }, (c, w, h, o) => X.drawPort(c, w, h, { port: 'front', ...o }), { sw: 1.0, sh: 1.0, px: 640 }); m.ports.side = desk(id, 2.5, 6.1, H, 'port', { port: 'side' }, (c, w, h, o) => X.drawPort(c, w, h, { port: 'side', ...o }), { sw: 1.0, sh: 1.0, px: 640 }); m.ports.top = desk(id, 0, 11.5, 0, 'port', { port: 'top' }, (c, w, h, o) => X.drawPort(c, w, h, { port: 'top', ...o }), { sw: 1.0, sh: 1.0, px: 640 });
    const r = X.rnd(12);
    for (const s of [-1, 1]) { const a = s < 0 ? 1.6 : 5.0; B(id, [s * 4.95, 0, a], [s * 5.95, 0.7, 11.3], z.white); B(id, [s * 5.0, 0.7, a + 0.05], [s * 5.9, 0.74, 11.25], z.soil); B(id, [s * 5.2, 2.5, a + 0.2], [s * 5.7, 2.58, 11.1], pink, { hard: false }); S(id, [s * 4.97, 0.7, a + 0.02], [s * 5.95, 2.0, 11.28], false); /* no climbing in among the plants */ }
    // tomatoes to port, tied to their stakes; lettuce, strawberries and basil to starboard
    const vines = [[1, 0.74], [2, 1.0], [3, 0.86], [4, 1.12]].map(([seed, h]) => ({ geo: MADE.vine(seed, h), rows: [] })); for (let w = 1.95, k = 0; w < 11.1; w += 0.42, k++) vines[(k * 3 + Math.floor(k / 4)) % 4].rows.push([-5.47 + (r() - 0.5) * 0.06, 0.735, w, (r() - 0.5) * 0.7, 0.94 + r() * 0.1, 0.9 + r() * 0.1]); for (const q of vines) many(id, q.geo, q.rows);
    const bed = (geo, n, per, w0, step, us, size) => many(id, geo, Array.from({ length: n * per }, (_, i) => [us[i % per], 0.735, w0 + Math.floor(i / per) * step + (i % per) * step * 0.12, r() * 6.283, size * (0.92 + r() * 0.16), 0.88 + r() * 0.12]));
    bed(produce('lettuce'), 5, 2, 5.32, 0.45, [5.23, 5.67], 0.86); bed(MADE.strawberry(1), 4, 2, 7.72, 0.42, [5.22, 5.66], 1); bed(MADE.basil(1), 5, 3, 9.6, 0.33, [5.17, 5.45, 5.73], 1);
  }

  // ---------- Four tomatoes on the loose, and other floating things ----------
  D.TOMATOES.forEach((p, i) => { const g = add(new THREE.Group()); g.position.set(...p); const red = M('hub', '#e23c26', { roughness: 0.35 }), green = M('hub', '#4f8a3a'); mesh(new THREE.SphereGeometry(0.11, 20, 14), red, [0, 0, 0], g).scale.y = 0.86; for (let k = 0; k < 5; k++) mesh(new THREE.ConeGeometry(0.022, 0.1, 6), green, [Math.sin(k * 1.257) * 0.04, 0.095, Math.cos(k * 1.257) * 0.04], g, [Math.cos(k * 1.257) * 1.25, 0, -Math.sin(k * 1.257) * 1.25]); mesh(new THREE.SphereGeometry(0.2, 8, 6), UNSEEN, [0, 0, 0], g); tag(g, 'tomato', { tomato: i }); m.tomatoes.push(g); m.floaty.push({ o: g }); });
  for (const [geo, p] of [[MADE.pen('#2c3a4d'), [2.2, 9.4, -2.1]], [MADE.sippy(X.ORANGE).translate(0, -0.08, 0), [-2.8, 4.1, 2.4]], [MADE.notebook(X.BLUE), [2.9, 14.4, 2.2]], [MADE.harmonica('#d9412b'), [-1.8, 1.4, -2.9]]]) m.floaty.push({ o: deaf(mesh(geo, PAINT('hub'), p)) });

  // ---------- Outside ----------
  const out = mats('out');
  {
    bake(new THREE.CylinderGeometry(0.16, 0.16, 5.1, 14), out.gray, [21.35, 11.7, 0], [0, 0, H]); solid([18.8, 11.55, -0.15], [23.9, 11.85, 0.15]);
    const hot = new THREE.Color('#ff6a1f'), cold = new THREE.Color('#3f8fd6');
    D.STRUTS.forEach(([a, b, isHot]) => { const p = D.trussAt(a), q = D.trussAt(b), ax = p.findIndex((v, i) => v !== q[i]), mat = new THREE.MeshStandardMaterial({ color: isHot ? hot : cold, emissive: isHot ? hot : cold, emissiveIntensity: 0.25, roughness: 0.6 }); const o = mesh(new THREE.CylinderGeometry(0.07, 0.07, D.TRUSS.step - 0.36, 12), mat, mid(p, q), root, ax === 0 ? [0, 0, H] : ax === 2 ? [H, 0, 0] : [0, 0, 0]); o.raycast = () => {}; m.struts.push(o); const r = 0.08; solid(p.map((v, i) => Math.min(v, q[i]) + (i === ax ? 0.18 : -r)), p.map((v, i) => Math.max(v, q[i]) + (i === ax ? -0.18 : r)), root, false); });
    for (const i of D.CLIPS) { const p = D.trussAt(i), g = add(new THREE.Group()); g.position.set(...p); const mat = new THREE.MeshStandardMaterial({ color: '#dfe5e7', emissive: '#ffffff', emissiveIntensity: 0.12, roughness: 0.6 }), o = mesh(new THREE.SphereGeometry(0.2, 20, 14), mat, [0, 0, 0], g); mesh(new THREE.SphereGeometry(0.36, 10, 8), UNSEEN, [0, 0, 0], g); solid([-0.17, -0.17, -0.17], [0.17, 0.17, 0.17], g, false); tag(g, 'clip', { clip: i }); const n = D.CLIPS.indexOf(i) + 1, s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(96, 96, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(w / 2, h / 2, w * 0.46, 0, 7); c.fill(); X.fit(c, String(n), w / 2, h * 0.53, w * 0.8, 58); }), sizeAttenuation: true })); s.scale.setScalar(0.34); s.position.y = 0.42; s.raycast = () => {}; g.add(s); m.clips.push({ i, mat, g, o }); }
    // the wings: folded up like a fan until the wire's on
    { const x = 35, y = 13.2; bake(new THREE.CylinderGeometry(0.12, 0.12, 2.2, 12), out.gray, [34.0, y, 0], [0, 0, H]); solid([32.95, y - 0.1, -0.1], [35, y + 0.1, 0.1]); bake(new THREE.CylinderGeometry(0.1, 0.1, 8, 12), out.gray, [x, y, 0], [H, 0, 0]); solid([x - 0.1, y - 0.1, -4], [x + 0.1, y + 0.1, 4]); const wm = M('out', '#ffffff', { map: tex(1024, 512, X.drawWing), roughness: 0.35, side: THREE.DoubleSide }); m.wings = [-1, 1].map((s) => { const g = add(new THREE.Group()); g.position.set(x, y, s * 4); deaf(mesh(new THREE.BoxGeometry(0.06, 4.4, 10), wm, [0, 0, s * 5], g)); g.scale.z = 0.05; return g; }); m.wingSolids = [-1, 1].map((s) => { const o = solid([x - 0.05, y - 2.2, Math.min(s * 4, s * 14)], [x + 0.05, y + 2.2, Math.max(s * 4, s * 14)]); o.visible = false; return o; }); }
    // rails and lamps on the hull, by the airlock
    for (const s of [-1, 1]) { bake(new THREE.CapsuleGeometry(0.035, 2.4, 6, 12), out.orange, [18.98, 8, s * 1.55]); for (const y of [6.95, 8, 9.05]) bb([18.79, y - 0.03, s * 1.55 - 0.03], [18.98, y + 0.03, s * 1.55 + 0.03], out.gray); solid([18.8, 6.75, s * 1.55 - 0.05], [19.03, 9.25, s * 1.55 + 0.05], root, false); } m.outButton.position.z -= 0.0;
    block([18.8, 6.0, -2.6], [21.4, 6.38, 2.6], HULL, 2); for (const z of [-2.55, 2.55]) bb([18.8, 6.385, z - 0.05], [21.4, 6.42, z + 0.05], out.orange);
  }
  { // the arm: a shoulder on the hull, an elbow, a hand with three fingers
    const [x, y, z] = D.ARM.base; bake(new THREE.CylinderGeometry(0.5, 0.55, 0.5, 24), out.gray, [x + 0.1, y, z], [0, 0, H]); solid([18.8, y - 0.5, z - 0.5], [19.3, y + 0.5, z + 0.5]); const link = (r) => { const o = deaf(mesh(new THREE.CylinderGeometry(r, r, 1, 18), out.white)); return o; }; m.arm = { upper: link(0.17), fore: link(0.14), joints: [0, 1, 2].map((i) => deaf(mesh(new THREE.SphereGeometry(i === 1 ? 0.28 : 0.24, 20, 14), out.orange))) }; m.arm.joints[0].position.set(x + 0.35, y, z); const hnd = add(new THREE.Group()); for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3; mesh(new THREE.CapsuleGeometry(0.045, 0.42, 6, 10), out.gray, [Math.cos(a) * 0.24, -0.22, Math.sin(a) * 0.24], hnd, [Math.sin(a) * -0.35, 0, Math.cos(a) * 0.35]); } m.arm.hand = deaf(hnd);
  }
  { // the Pelican: middle at the group's origin, grapple pin PIN above it, docking ring to port
    const g = add(new THREE.Group()), q = (geo, mat, p, r) => deaf(mesh(geo, mat, p, g, r)); m.pelican = g; q(new THREE.CylinderGeometry(0.95, 1.3, 1.5, 32), out.white, [0, 0.1, 0]); q(new THREE.CylinderGeometry(0.42, 0.95, 0.45, 32), out.white, [0, 1.07, 0]); q(new THREE.CylinderGeometry(1.32, 1.05, 0.3, 32), out.dark, [0, -0.8, 0]); q(new THREE.CylinderGeometry(1.155, 1.2, 0.16, 32), out.orange, [0, -0.1, 0]); q(new THREE.CylinderGeometry(0.035, 0.035, 0.32, 10), out.gray, [0, 1.42, 0]); q(new THREE.SphereGeometry(0.1, 16, 12), out.orange, [0, D.PIN, 0]); q(new THREE.CylinderGeometry(0.62, 0.62, 0.42, 28), out.gray, [-1.19, 0, 0], [0, 0, H]); for (const s of [-1, 1]) { q(new THREE.CircleGeometry(0.17, 24), new THREE.MeshBasicMaterial({ color: '#ffd98f' }), [0.35, 0.45, s * 1.06], [s < 0 ? 0.24 : -0.24, s < 0 ? Math.PI : 0, 0]); }
    { const t = tex(512, 128, (c, w, h) => { c.clearRect(0, 0, w, h); X.fit(c, 'PELICAN', w / 2, h / 2, w * 0.9, 110); }); q(new THREE.PlaneGeometry(1.1, 0.27), new THREE.MeshBasicMaterial({ map: t, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }), [1.235, -0.42, 0], [0.0, H, 0]); }
    m.pelicanSolid = solid([-1.2, -0.95, -1.2], [1.2, 1.3, 1.2], g, false); m.pelicanSolid.userData.collider = false;
    // what's behind the hatch once she's docked
    m.cabin = deaf(pic('out', 2.2, 2.4, (c, w, h) => { c.fillStyle = '#6d4a2f'; c.fillRect(0, 0, w, h); const r = c.createRadialGradient(w / 2, h * 0.45, 20, w / 2, h * 0.5, w * 0.7); r.addColorStop(0, '#ffe2ae'); r.addColorStop(1, '#5a3b2a'); c.fillStyle = r; c.fillRect(0, 0, w, h); c.fillStyle = '#d94f0a'; c.beginPath(); c.roundRect(w * 0.3, h * 0.34, w * 0.4, h * 0.44, 40); c.fill(); c.fillStyle = '#e9edee'; c.beginPath(); c.roundRect(w * 0.36, h * 0.22, w * 0.28, h * 0.18, 26); c.fill(); for (let i = 0; i < 12; i++) { c.fillStyle = ['#bdf1ff', '#ff6a1f', '#8ff0a8'][i % 3]; c.beginPath(); c.arc(w * (0.12 + (i % 6) * 0.155), h * (i < 6 ? 0.08 : 0.92), 9, 0, 7); c.fill(); } }, [18.83, 1.4, 0], [0, -H, 0], 512, root, 0.5)); m.cabin.visible = false;
  }
  { // Odile: silver hair in a bun, big glasses, an orange suit and a doormat
    const g = add(new THREE.Group()), body = add(new THREE.Group(), g); m.odile = g; m.odileBody = body; const suit = M('out', X.ORANGE), skin = M('out', '#c98f6b'), hair = M('out', '#c9ced2'), dark = M('out', X.NAVY), q = (geo, mat, p, r, s) => { const o = deaf(mesh(geo, mat, p, body, r)); if (s) o.scale.set(...s); return o; };
    q(new THREE.CapsuleGeometry(0.23, 0.42, 10, 24), suit, [0, 0, 0]); q(new THREE.CylinderGeometry(0.236, 0.236, 0.06, 24), out.white, [0, 0.02, 0]); q(new THREE.SphereGeometry(0.235, 28, 20), skin, [0, 0.62, 0]); q(new THREE.SphereGeometry(0.25, 28, 18), hair, [0, 0.68, 0.05], undefined, [1, 0.92, 0.95]); q(new THREE.SphereGeometry(0.12, 18, 12), hair, [0, 0.93, 0.1]); for (const s of [-1, 1]) { q(new THREE.TorusGeometry(0.075, 0.012, 8, 24), dark, [s * 0.09, 0.62, -0.225]); q(new THREE.SphereGeometry(0.026, 10, 8), dark, [s * 0.09, 0.62, -0.222]); q(new THREE.CapsuleGeometry(0.065, 0.32, 6, 12), suit, [s * 0.3, 0.06, -0.12], [0.9, 0, s * 0.2]); q(new THREE.SphereGeometry(0.07, 12, 10), skin, [s * 0.32, -0.02, -0.3]); q(new THREE.CapsuleGeometry(0.085, 0.3, 6, 12), suit, [s * 0.12, -0.55, 0]); } q(new THREE.TorusGeometry(0.06, 0.011, 8, 18, Math.PI), dark, [0, 0.545, -0.222], [0, 0, Math.PI]);
    const mat = pic('out', 0.9, 0.5, X.drawMat, [0, -0.08, -0.38], [0, Math.PI, 0], 512, body, 0.2); mat.material.side = THREE.DoubleSide; deaf(mat); g.visible = false;
  }

  // ---------- The sky ----------
  {
    const sky = add(new THREE.Group()), first = (o, n) => { o.renderOrder = n; o.frustumCulled = false; o.raycast = () => {}; o.userData.keep = true; return o; }; m.sky = sky; m.turn = add(new THREE.Group(), sky);
    const n = 1500, pos = new Float32Array(n * 3), r = X.rnd(77); for (let i = 0; i < n; i++) { const z = r() * 2 - 1, a = r() * Math.PI * 2, q = Math.sqrt(1 - z * z); pos.set([Math.cos(a) * q * 160, z * 160, Math.sin(a) * q * 160], i * 3); } const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); m.turn.add(first(new THREE.Points(pg, new THREE.PointsMaterial({ color: '#cfdcf0', size: 1.7, sizeAttenuation: false, depthWrite: false })), -12));
    const dir = (b) => new THREE.Vector3(...SIDE_DIR[D.VIEWS.find((s) => D.UPRIGHT[s] === b)]);
    m.earthRim = first(mesh(new THREE.SphereGeometry(76.1, 64, 40), new THREE.MeshBasicMaterial({ color: '#79b7f2', depthTest: false, depthWrite: false }), dir('earth').multiplyScalar(120).toArray(), m.turn), -11); m.earth = first(mesh(new THREE.SphereGeometry(75, 72, 48), new THREE.MeshBasicMaterial({ map: tex(2048, 1024, X.drawEarth), depthTest: false, depthWrite: false }), dir('earth').multiplyScalar(120).toArray(), m.turn, [0.5, 0, 0.35]), -10);
    first(mesh(new THREE.SphereGeometry(13, 40, 28), new THREE.MeshBasicMaterial({ map: tex(512, 256, X.drawMoon), depthTest: false, depthWrite: false }), dir('moon').multiplyScalar(130).toArray(), m.turn), -10);
    const flat = (o, b, d) => { o.position.copy(dir(b).multiplyScalar(d)); o.up.set(0, 1, 0); if (Math.abs(o.position.y) > 1) o.up.set(0, 0, -1); o.lookAt(0, 0, 0); return o; };
    for (const k of ['dipper', 'orion', 'cross']) { const o = first(mesh(new THREE.PlaneGeometry(105, 105), new THREE.MeshBasicMaterial({ map: tex(1024, 1024, (c, w, h) => X.drawStars(c, w, h, { k })), transparent: true, depthWrite: false }), [0, 0, 0], m.turn), -9); flat(o, k, 140); }
    m.sunDisc = first(mesh(new THREE.PlaneGeometry(95, 95), new THREE.MeshBasicMaterial({ map: tex(512, 512, X.drawGlow), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), [0, 0, 0], m.turn), -8); flat(m.sunDisc, 'sun', 138); m.sunDir = dir('sun');
  }

  // ---------- The stowage labels on the cushions: whole ones only, and never half behind something on the wall ----------
  {
    const things = [], b3 = new THREE.Box3(), unit = new THREE.Vector3(), [tw, th] = X.TAG; root.updateMatrixWorld(true);
    for (const geos of baked.values()) for (const g of geos) { g.computeBoundingBox(); things.push(g.boundingBox.clone()); }
    root.traverse((o) => { if (o.isMesh && o.material !== UNSEEN && o.frustumCulled) things.push(new THREE.Box3().setFromObject(o)); });
    for (const { zone, n, pos, w, h, face, frame, from } of quilts) {
      const place = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(face === 'up' ? -H : face === 'down' ? H : 0, typeof face === 'number' ? face : 0, 0)).setPosition(...pos); if (frame) place.premultiply(frame.matrixWorld);
      const near = things.filter((t) => t.intersectsBox(b3.set(unit.set(-w / 2, -h / 2, 0.003), new THREE.Vector3(w / 2, h / 2, 0.3)).applyMatrix4(place)));
      for (let i = Math.floor(from[0]); i < from[0] + w; i++) for (let j = Math.floor(from[1]); j < from[1] + h; j++) {
        if ((((i * 3 + (j & 1) * 5 + n) % 4) + 4) % 4) continue; const x = i + 0.11 - from[0], y = j + 0.14 - from[1]; if (x < 0.02 || y < 0.02 || x + tw > w - 0.02 || y + th > h - 0.02) continue;
        b3.set(unit.set(x - w / 2 - 0.03, y - h / 2 - 0.03, 0.003), new THREE.Vector3(x + tw - w / 2 + 0.03, y + th - h / 2 + 0.03, 0.3)).applyMatrix4(place); if (near.some((t) => t.intersectsBox(b3))) continue;
        const k = (((i * 5 + j * 4 + n * 3) % X.TAGS) + X.TAGS) % X.TAGS, g = new THREE.PlaneGeometry(tw, th), uv = g.attributes.uv; for (let q = 0; q < 4; q++) uv.setY(q, 1 - (k + 1 - uv.getY(q)) / X.TAGS);
        bake(g.translate(x + tw / 2 - w / 2, y + th / 2 - h / 2, 0.004).applyMatrix4(place), M(zone, '#ffffff', { map: TAGS, transparent: true, depthWrite: false, roughness: 0.9 }));
      }
    }
  }

  Object.assign(m, dressHull({ G, M, HULL, TINT, bake, bb, mats, tex, picMat, solid, add, mesh, deaf, root }));

  // ---------- Bake ----------
  for (const [mat, geos] of baked) {
    const geo = mergeGeometries(geos, false); for (const g of geos) g.dispose();
    if (!geo) continue;
    const o = new THREE.Mesh(geo, mat); o.raycast = () => {}; o.userData.keep = true; if (mat === GLASS) o.renderOrder = 5; else if (mat.map === TAGS) o.renderOrder = -1; root.add(o);
  }
  const keep = [interactables, Object.entries(m).filter(([k]) => k !== 'zones').map(([, v]) => v), m.handles.map((h) => h.g), m.clips.map((c) => c.g), m.doors.in.parts, m.doors.out.parts, m.doors.quarters.parts, m.arm.joints];
  root.traverse((o) => { if (o.userData.keep || o.userData.tex) keep.push(o); });
  mergeStatic(root, keep);
  // where a spacewalk ends: the tethers only reach so far
  const O = D.OUT, T = 1, far = [[[O.x0, O.y0 - T, -O.z], [O.x1, O.y0, O.z]], [[O.x0, O.y1, -O.z], [O.x1, O.y1 + T, O.z]], [[O.x0, O.y0, -O.z - T], [O.x1, O.y1, -O.z]], [[O.x0, O.y0, O.z], [O.x1, O.y1, O.z + T]], [[O.x1, O.y0, -O.z], [O.x1 + T, O.y1, O.z]]];
  const y = D.MODULE.airlock.y, hx = [O.x0 - 0.36, O.x0], hull = [[[hx[0], O.y0, -O.z], [hx[1], O.y1, -LOCK_DOOR.half]], [[hx[0], O.y0, LOCK_DOOR.half], [hx[1], O.y1, O.z]], [[hx[0], O.y0, -LOCK_DOOR.half], [hx[1], y, LOCK_DOOR.half]], [[hx[0], y + LOCK_DOOR.h, -LOCK_DOOR.half], [hx[1], O.y1, LOCK_DOOR.half]]];
  return { root, interactables, m, bounds: [...far, ...hull].map(([min, max]) => ({ min, max })) };
}
