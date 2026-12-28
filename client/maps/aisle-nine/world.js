// Cleanup on Aisle Nine's store: Tuttle's Megamart on opening morning. One big sales floor (the
// eight aisles, the wide Aisle 9, produce, the bakery, the cheese counter, frozen, five checkouts,
// the service desk, the front windows with the line outside) and three back rooms (the break room,
// the stockroom, Gus's office). Everything solid is built with solid() or block(), so what you see
// is what stops you. Units are meters; -z is the back of the store, +z the front, y up.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { canvasTexture, HAIR, roomy } from '../kit.js';
import { mergeStatic } from '../../merge-static.js';
import * as D from './data.js';
import * as X from './textures.js';
import { furnish } from './backrooms.js';
import { crowd, lawnChair, nellAndGus } from './shoppers.js';
import { produce } from '../produce.js';
import { carGeometry } from '../cars.js';
import { beachBall, dome, drawSack, percy, sack, umbrella } from './goods.js';
import { bow, hose, rod, turned } from '../shapes.js';

const { SHOP, BACK_Z, BREAK, STOCK, OFFICE, ROOM_H, DOORWAYS, EXIT, GOND_Z, GOND_HALF, GOND_H, ARENA, FREEZER, GRID, PYRAMID } = D;

export function buildWorld() {
  const root = new THREE.Group();
  root.name = 'aisle-nine';
  const interactables = [];
  const m = { signs: {}, frost: {}, doors: {}, ovens: {}, trays: {}, spills: [], cans: [], canRows: [], pallets: [], tins: {}, samples: {}, lanes: {}, receipts: {}, dyn: {} };
  const add = (o, parent = root) => { parent.add(o); return o; };
  const tag = (o, id, extra = {}) => { o.traverse((c) => Object.assign(c.userData, { id, ...extra })); interactables.push(o); return o; };
  const tex = (w, h, draw) => { const t = canvasTexture(w, h, (c, ...how) => draw(roomy(c), ...how)); const again = t.userData.redraw; let last; if (again) t.userData.redraw = (o) => { last = o ?? last; again(last); }; return t; };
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
  const WALL = M(X.CREAM), KICK = M(X.GREEN_D), GREENM = M(X.GREEN), STEEL = M('#a9aeb0', { roughness: 0.6 }), DARK = M('#343a40'), BLACK = M('#22262b'), OFFWHITE = M('#dcd8cb');
  const SHELF = M('#cbc8bd'), BACKING = M('#9d9b92'), STRIP = M('#e4c44c'), RED = M(X.TOMATO), YEL = M(X.BANANA), BLUE = M('#3b7fb5'), KRAFT = M(X.KRAFT);
  const WOOD = M('#ffffff', { map: repeatTex(256, 256, (c, w, h) => X.drawWood(c, w, h)) }), PALE = M('#ffffff', { map: repeatTex(256, 256, (c, w, h) => X.drawWood(c, w, h, '#c79f6b')) });
  const LAMP = new THREE.MeshBasicMaterial({ color: '#d9d8cc' });
  const GLASS = new THREE.MeshStandardMaterial({ color: '#a9c9cf', roughness: 0.35, transparent: true, opacity: 0.16, depthWrite: false });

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
  const bb = (a, b, mat, t = 0) => bake(boxGeo(b[0] - a[0] + HAIR, b[1] - a[1] + HAIR, b[2] - a[2] + HAIR, t), mat, mid(a, b));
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
  const line = (a, b, r, mat) => { const p = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(p), g = new THREE.CylinderGeometry(r, r, d.length() + r, 6); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); bake(g, mat, p.addScaledVector(d, 0.5).toArray()); };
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
  const S = Math.PI; // facing the back of the store (a plane faces +z unturned)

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

  // ---------- Light: even, soft, daytime ----------
  add(new THREE.HemisphereLight('#f7f4ec', '#a5a196', 1.7));
  const sun = add(new THREE.DirectionalLight('#fff1da', 0.85)); sun.position.set(14, 26, 30);
  const back = add(new THREE.DirectionalLight('#dfe9ef', 0.35)); back.position.set(-18, 20, -26);

  // ---------- Floors, walls, ceilings ----------
  solid([-44, -0.5, -40], [44, 0, 60], { ground: false }); // the ground you stand on
  const TILE = M('#ffffff', { map: repeatTex(1024, 1024, X.drawFloor), roughness: 0.9 });
  const CONC = M('#ffffff', { map: repeatTex(512, 512, X.drawConcrete), roughness: 0.95 });
  const ceilTex = repeatTex(512, 512, X.drawCeiling), CEIL = M('#ffffff', { map: ceilTex, roughness: 1, emissive: '#ffffff', emissiveMap: ceilTex, emissiveIntensity: 0.22 });
  floor(SHOP.x0, SHOP.x1, -20.1, SHOP.z1 + 0.1, 0, TILE, 2.4);
  floor(BREAK.x0, BREAK.x1, BREAK.z0, -20.1, 0, TILE, 2.4);
  floor(STOCK.x0, STOCK.x1, STOCK.z0, -20.1, 0, CONC, 4);
  floor(OFFICE.x0, OFFICE.x1, OFFICE.z0, -20.1, 0, M('#6f8a78', { roughness: 1 }), 0);
  floor(SHOP.x0, SHOP.x1, SHOP.z0, SHOP.z1, SHOP.h, CEIL, 2.4, true);
  for (const r of [BREAK, STOCK, OFFICE]) floor(r.x0, r.x1, r.z0, -20.2, ROOM_H, CEIL, 2.4, true);
  // the green walkway round the aisles
  const WALK = M('#4f9a6c', { roughness: 0.95 });
  floor(-19.2, 9.2, 6.35, 7.35, 0.006, WALK, 0); floor(-19.2, 9.2, -11.6, -10.6, 0.006, WALK, 0);

  const kick = (a, b) => bb(a, b, KICK); // a green band at the foot of a wall
  // the shop's side walls
  block([-32.2, 0, -20.2], [-32, SHOP.h, 20.2], WALL); block([32, 0, -20.2], [32.2, SHOP.h, 20.2], WALL);
  kick([-32, 0, -20], [-31.97, 0.16, 20]); kick([31.97, 0, -20], [32, 0.16, 20]);
  // the back wall, with its doorways
  const gaps = Object.values(DOORWAYS).sort((a, b) => a[0] - b[0]);
  let x = -32;
  for (const [a, b, h] of [...gaps, [32, 32, 0]]) {
    if (a > x) { block([x, 0, -20.2], [a, SHOP.h, -20], WALL); kick([x, 0, -20], [a, 0.16, -19.97]); }
    if (b > a) { block([a, h, -20.2], [b, SHOP.h, -20], WALL); for (const q of [a, b]) bb([q - 0.05, 0, -20.24], [q + 0.05, h, -19.96], STEEL); bb([a - 0.05, h - 0.006, -20.24], [b + 0.05, h + 0.1, -19.96], STEEL); }
    x = b;
  }
  // the fruit mural round the top
  const MURAL = M('#ffffff', { map: repeatTex(1024, 128, X.drawMural), roughness: 0.95 });
  const strip = (len, pos, ry) => { const g = new THREE.PlaneGeometry(len, 0.8); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * Math.round(len / 6.4)); bake(g, MURAL, pos, [0, ry, 0]); };
  strip(64, [0, 5.3, -19.98], 0); strip(40, [-31.98, 5.3, 0], S / 2); strip(40, [31.98, 5.3, 0], -S / 2); strip(41.4, [-11.3, 5.3, 19.98], S); strip(17.8, [23.1, 5.3, 19.98], S);
  // the back rooms' walls
  const room = (r) => {
    block([r.x0 - 0.2, 0, r.z0 - 0.2], [r.x1 + 0.2, ROOM_H, r.z0], WALL);
    block([r.x0 - 0.2, 0, r.z0], [r.x0, ROOM_H, -20.2], WALL); block([r.x1, 0, r.z0], [r.x1 + 0.2, ROOM_H, -20.2], WALL);
  };
  room(BREAK); room(STOCK); room(OFFICE);
  // the front: a low wall, tall windows, a deep header
  const FRONT = [[SHOP.x0, EXIT.x0], [EXIT.x1, SHOP.x1]];
  for (const [a, b] of FRONT) {
    block([a, 0, 20], [b, 0.5, 20.2], KICK); solid([a, 0.5, 20], [b, 3.4, 20.2], { ground: false }).userData.blocksAim = false;
    const n = Math.round((b - a) / 3.2), w = (b - a) / n;
    for (let i = 0; i <= n; i++) bb([a + i * w - (i ? 0.05 : 0), 0.5, 20.02], [a + i * w + (i < n ? 0.05 : 0), 3.4, 20.18], STEEL);
    const g = mesh(new THREE.PlaneGeometry(b - a, 2.9), GLASS, [(a + b) / 2, 1.95, 20.1]); g.userData.keep = true; g.raycast = () => {};
  }
  block([SHOP.x0, 3.4, 20], [SHOP.x1, SHOP.h, 20.2], WALL);
  bb([EXIT.x0 - 0.1, 0, 19.96], [EXIT.x0 + 0.015, 3.4, 20.24], GREENM); bb([EXIT.x1 - 0.015, 0, 19.96], [EXIT.x1 + 0.1, 3.4, 20.24], GREENM);
  bb([EXIT.x0, EXIT.h, 19.98], [EXIT.x1, 3.4, 20.22], GREENM);
  // the sliding front doors
  m.exit = [-1, 1].map((s) => {
    const g = add(new THREE.Group()); g.position.set(11 + s * 0.8, 0, 20.1); g.userData.home = g.position.x; g.userData.side = s;
    mesh(new THREE.BoxGeometry(1.58, 2.86, 0.05), GLASS, [0, 1.45, 0], g).raycast = () => {};
    for (const [a, b] of [[[-0.8, 0.02, -0.04], [-0.72, 2.88, 0.04]], [[0.72, 0.02, -0.04], [0.8, 2.88, 0.04]], [[-0.72, 0.02, -0.04], [0.72, 0.14, 0.04]], [[-0.72, 2.76, -0.04], [0.72, 2.88, 0.04]], [[-0.72, 1.0, -0.04], [0.72, 1.08, 0.04]]]) mesh(boxGeo(b[0] - a[0], b[1] - a[1], b[2] - a[2]), STEEL, mid(a, b), g);
    const c = solid([-0.8, 0, -0.1], [0.8, 2.9, 0.1], { parent: g }); tag(c, 'exit');
    return g;
  });
  solid([EXIT.x0 - 0.3, 0, 20.9], [EXIT.x1 + 0.3, 3, 21.1], { ground: false }).userData.blocksAim = false; // the shift isn't over: you stay in the store
  for (const px of [EXIT.x0 - 0.2, EXIT.x1]) keepOff([px, 0, 20.2], [px + 0.2, 3, 20.9]);

  // lamps: rows of fluorescent tubes just under the ceiling
  const tube = (cx, y, cz, len, alongX) => { const [w, d] = alongX ? [len, 0.34] : [0.34, len]; bb([cx - w / 2, y - 0.1, cz - d / 2], [cx + w / 2, y - 0.004, cz + d / 2], OFFWHITE); bb([cx - w / 2 + 0.05, y - 0.13, cz - d / 2 + 0.05], [cx + w / 2 - 0.05, y - 0.101, cz + d / 2 - 0.05], LAMP); };
  for (let a = 1; a <= 8; a++) for (const z of [-6, 2]) tube(D.aisleX(a), SHOP.h, z, 4.8, false);
  for (const cx of [-28, -22.5, 12.5, 18.5, 24.5, 29.5]) for (const z of [-6, 2]) tube(cx, SHOP.h, z, 4.8, false);
  for (let i = 0; i < 9; i++) for (const z of [-16.4, 10.6, 16.6]) tube(-28 + i * 7, SHOP.h, z, 4.2, true);
  for (const [r, n] of [[BREAK, 3], [STOCK, 4], [OFFICE, 3]]) for (let i = 0; i < n; i++) for (const z of [-22.8, -28.2]) tube(r.x0 + (r.x1 - r.x0) * (i + 0.5) / n, ROOM_H, z, 3, true);

  // ---------- The eight aisles ----------
  const SHEET = tex(X.SHEET, X.SHEET, X.drawSheet);
  const PACK = M('#ffffff', { map: SHEET, roughness: 0.8 });
  const packs = []; // the current shelf's packs
  const r = X.rng(42);
  const LEVELS = [0.16, 0.56, 0.95, 1.33, 1.7];
  // One pack facing along +x or -x (dir) with its picture to the front; the other faces are its plain color
  const pack = (item, px, y, pz, dir, h, w, d) => {
    const [u, v, s] = X.packUV(item.n), edge = [Math.floor(item.n % 8) / 8 + 0.002, 1 - Math.floor(item.n / 8) / 8 - 0.002];
    const round = item.pack === 'can' || item.pack === 'jar';
    let g;
    if (round) {
      g = new THREE.CylinderGeometry(w / 2, w / 2, h, 14, 1).toNonIndexed();
      const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        if (Math.abs(n.getY(i)) > 0.5 || p.getX(i) * dir < -0.001) uv.setXY(i, ...edge);
        else uv.setXY(i, u + s * (0.5 - dir * p.getZ(i) / w), v + s * (p.getY(i) / h + 0.5));
      }
    } else {
      g = new THREE.BoxGeometry(d, h, w).toNonIndexed();
      const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
      if (item.pack === 'bag') for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setX(i, p.getX(i) * 0.35 + dir * d * 0.12); // pinched shut at the top
      for (let i = 0; i < p.count; i++) if (n.getX(i) * dir > 0.5) uv.setXY(i, u + s * (0.5 - dir * p.getZ(i) / w), v + s * (p.getY(i) / h + 0.5)); else uv.setXY(i, ...edge);
      if (item.pack === 'bag') g.computeVertexNormals();
    }
    g.translate(px, y + h / 2, pz);
    packs.push(g);
    if (item.pack === 'jar') { const l = new THREE.CylinderGeometry(w * 0.46, w * 0.46, 0.04, 14).toNonIndexed(); const uv = l.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, ...edge); l.translate(px, y + h + 0.02, pz); packs.push(l); }
    if (item.pack === 'bottle') cyl(0.035, 0.06, OFFWHITE, [px, y + h + 0.03, pz], undefined, 12);
  };
  const SIZES = { box: [0.3, 0.235, 0.26], bag: [0.29, 0.245, 0.24], can: [0.2, 0.19, 0.19], jar: [0.2, 0.19, 0.19], bottle: [0.25, 0.2, 0.17] };
  // A bay: 3 m of one product, five shelves high, on the side dir (+1 faces +x) of the shelves at x
  const bay = (item, gx, z0, dir) => {
    const [h, w, d] = SIZES[item.pack], step = w + 0.018, n = Math.floor(2.86 / step), left = z0 + (3 - n * step) / 2 + step / 2;
    LEVELS.forEach((y, lv) => {
      for (let i = 0; i < n; i++) {
        if (r() < 0.05) continue;
        const top = LEVELS[lv + 1] ?? 2.12;
        const px = gx + dir * (GOND_HALF - 0.05 - d / 2);
        pack(item, px, y + 0.022, left + i * step, dir, Math.min(h, top - y - 0.09), w, d);
      }
    });
  };
  const flushPacks = () => { const g = mergeGeometries(packs, false); for (const q of packs) q.dispose(); packs.length = 0; const o = mesh(g, PACK); o.raycast = () => {}; o.userData.keep = true; return o; };
  const tagSheet = tex(3072, 1536, (c) => { D.PRODUCTS.forEach((it) => { c.save(); c.translate((it.n % 8) * 384, Math.floor(it.n / 8) * 192); X.drawTag(c, 384, 192, it); c.restore(); }); });
  const TAGS = picMat(tagSheet);
  const ENDS = [['MELONS', ['TWO FOR $3', 'THUMP FIRST'], '#d7e6c9'], ['COOL OFF', ['LEMONADE', '$1.49'], '#f0df9a'], ['JULY DEALS', ['ALL WEEK', 'ALL STORE'], '#efe0c2'], ['PICNIC?', ['BUNS, BEANS', 'AND A HAT'], '#cfe0e6'], ['SINCE 1964', ['STILL', 'FRIENDLY'], '#ecd3c4']].map(([title, lines, bg]) => picMat(tex(448, 504, (c, w, h) => X.drawPoster(c, w, h, { title, lines, bg }))));
  for (let i = 0; i <= 8; i++) {
    const gx = D.gondX(i);
    GOND_Z.forEach(([z0, z1], half) => {
      bb([gx - 0.47, 0, z0 + 0.02], [gx + 0.47, 0.14, z1 - 0.02], DARK);
      bb([gx - 0.02, 0.14, z0 + 0.04], [gx + 0.02, 2.06, z1 - 0.04], BACKING);
      for (const [a, b] of [[z0, z0 + 0.04], [z1 - 0.04, z1]]) bb([gx - 0.5, 0, a], [gx + 0.5, GOND_H, b], SHELF);
      bb([gx - 0.16, 2.06, z0 + 0.04], [gx + 0.16, GOND_H, z1 - 0.04], GREENM);
      for (const y of LEVELS) for (const s of [-1, 1]) {
        const [xa, xb] = s > 0 ? [gx + 0.02, gx + 0.46] : [gx - 0.46, gx - 0.02];
        bb([xa, y - 0.02, z0 + 0.04], [xb, y + 0.02, z1 - 0.04], SHELF);
        bb(s > 0 ? [gx + 0.46, y - 0.045, z0 + 0.04] : [gx - 0.475, y - 0.045, z0 + 0.04], s > 0 ? [gx + 0.475, y + 0.028, z1 - 0.04] : [gx - 0.46, y + 0.028, z1 - 0.04], STRIP);
      }
      solid([gx - 0.5, 0, z0], [gx + 0.5, GOND_H, z1]);
      for (const dir of [-1, 1]) for (const spot of [0, 1]) {
        const aisle = dir > 0 ? i + 1 : i; // this side faces the aisle to its right (+x) or left
        const item = aisle >= 1 && aisle <= 8 ? D.PRODUCTS.find((q) => q.aisle === aisle && q.side === -dir && q.half === half && q.spot === spot) : D.PRODUCTS[(i * 5 + half * 11 + spot * 23 + 3) % 64];
        const bz = z0 + 3 * spot;
        bay(item, gx, bz, dir);
        if (aisle < 1 || aisle > 8) continue;
        // its shelf tag, and a wide target so the whole bay names itself
        const g = new THREE.PlaneGeometry(0.42, 0.21); const uv = g.attributes.uv;
        for (let k = 0; k < uv.count; k++) uv.setXY(k, ((item.n % 8) + uv.getX(k)) / 8, 1 - (Math.floor(item.n / 8) + 1 - uv.getY(k)) / 8);
        bake(g, TAGS, [gx + dir * 0.484, 1.33 - 0.06, bz + 1.5], [0, dir * S / 2, 0]);
        hit([gx + dir * 0.51 - 0.008, 0.16, bz + 0.06], [gx + dir * 0.51 + 0.008, 2.02, bz + 2.94], 'shelf', { product: item.id });
      }
      flushPacks();
    });
    // the ends of the shelves: a poster over a little stack of cartons
    for (const [z, s] of [[GOND_Z[1][1], 1], [GOND_Z[0][0], -1]]) {
      block([gx - 0.42, 0, Math.min(z, z + s * 0.5)], [gx + 0.42, 0.62, Math.max(z, z + s * 0.5)], [KRAFT, GREENM, RED][i % 3]);
      const it = D.PRODUCTS[(i * 7 + (s > 0 ? 3 : 31)) % 64];
      bake(new THREE.PlaneGeometry(0.8, 0.9), ENDS[(i + (s > 0 ? 0 : 2)) % 5], [gx, 1.58, z + s * 0.008], [0, s > 0 ? 0 : S, 0]);
      solid([gx - 0.42, 0.62, Math.min(z, z + s * 0.44)], [gx + 0.42, 1.06, Math.max(z, z + s * 0.44)], { ground: false });
      for (let k = 0; k < 3; k++) { // three big cartons, their picture to the front
        const g = new THREE.BoxGeometry(0.26, 0.4, 0.36).toNonIndexed(), [u, v, q] = X.packUV(it.n), n = g.attributes.normal, p = g.attributes.position, uv = g.attributes.uv;
        for (let j = 0; j < uv.count; j++) if (n.getZ(j) * s > 0.5) uv.setXY(j, u + q * (0.5 + s * p.getX(j) / 0.26), v + q * (p.getY(j) / 0.4 + 0.5)); else uv.setXY(j, Math.floor(it.n % 8) / 8 + 0.002, 1 - Math.floor(it.n / 8) / 8 - 0.002);
        g.translate(gx + (k - 1) * 0.275, 0.83, z + s * 0.22); bake(g, PACK);
      }
    }
  }
  // the aisle signs, hung at both ends of each aisle
  for (let a = 1; a <= 8; a++) {
    const t = tex(768, 320, (c, w, h, o) => X.drawAisleSign(c, w, h, o ?? { aisle: a, card: 'A' }));
    m.signs[a] = t;
    const mat = picMat(t);
    for (const z of [5.9, -9.9]) {
      const cx = D.aisleX(a);
      bb([cx - 1.03, 3.0, z - 0.03], [cx + 1.03, 3.86, z + 0.03], KICK);
      for (const s of [-1, 1]) { mesh(new THREE.PlaneGeometry(1.96, 0.82), mat, [cx, 3.43, z + s * 0.036], root, [0, s > 0 ? 0 : S, 0]).userData.keep = true; cyl(0.012, SHOP.h - 3.86, STEEL, [cx + s * 0.8, (SHOP.h + 3.86) / 2, z], undefined, 6); }
    }
  }

  // ---------- Aisle 9: the seasonal aisle, and Duke ----------
  {
    const { x0, z0, cols, rows } = ARENA, x1 = x0 + cols, z1 = z0 + rows, TAPE = M('#d9b52f', { roughness: 0.95 });
    for (const [a, b, c, d] of [[x0 - 0.1, x0, z0 - 0.1, z1 + 0.1], [x1, x1 + 0.1, z0 - 0.1, z1 + 0.1], [x0, x1, z0 - 0.1, z0], [x0, x1, z1, z1 + 0.1]]) floor(a, b, c, d, 0.008, TAPE, 0);
    const line = M('#a9a89d', { roughness: 0.95 });
    for (let i = 1; i < cols; i++) floor(x0 + i - 0.01, x0 + i + 0.01, z0, z1, 0.005, line, 0);
    for (let i = 1; i < rows; i++) floor(x0, x1, z0 + i - 0.01, z0 + i + 0.01, 0.0052, line, 0);
    // the numbers along the tape: rows down the left, squares along the front and the back
    const num = (n, px, pz, ry) => { const o = pic(0.34, 0.34, (c, w, h) => { c.fillStyle = '#d9b52f'; c.fillRect(0, 0, w, h); c.fillStyle = X.INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 ${h * 0.7}px Rubik, sans-serif`; c.fillText(String(n), w / 2, h * 0.54); }, [px, 0.012, pz], [-S / 2, 0, ry], 64); o.userData.floorDecal = true; };
    for (let i = 0; i < rows; i++) num(i + 1, x0 - 0.3, z0 + i + 0.5, 0);
    for (let i = 0; i < cols; i++) { num(i + 1, x0 + i + 0.5, z1 + 0.3, 0); num(i + 1, x0 + i + 0.5, z0 - 0.3, S); }
    // the summer displays, each on a low plinth that fills its squares
    const goods = [];
    const COL = ['#d8574a', '#e3b23c', '#3f8fbf', '#4fa06a', '#d98236'];
    for (const [ro, co, h, w, what] of D.DISPLAYS) {
      const a = x0 + co + 0.06, b = x0 + co + w - 0.06, c = z0 + ro + 0.06, d = z0 + ro + h - 0.06, cx = (a + b) / 2, cz = (c + d) / 2;
      bb([a, 0, c], [b, 0.12, d], GREENM);
      let top = 1.2;
      if (what === 'coolers') { top = 1.3; for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) { const y = 0.12 + k * 0.568, z = c + 0.48 + i * 0.96, mat = M(COL[(i + k * 2) % 5]); bake(new RoundedBoxGeometry(0.7, 0.42, 0.82, 3, 0.05), mat, [cx, y + 0.21, z]); bake(new RoundedBoxGeometry(0.74, 0.14, 0.86, 3, 0.05), OFFWHITE, [cx, y + 0.5, z]); bake(new RoundedBoxGeometry(0.05, 0.05, 0.6, 2, 0.02), DARK, [cx - 0.36, y + 0.34, z]); } }
      if (what === 'floats') { top = 1.25; for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 4; k++) bake(new THREE.TorusGeometry(0.29, 0.13, 14, 28), M(COL[(i * 2 + j + k) % 5]), [a + 0.48 + i * 0.92, 0.25 + k * 0.25, c + 0.48 + j * 0.96], [S / 2, 0, 0]); }
      if (what === 'grill') { top = 1.3; for (const z of [c + 0.5, d - 0.5]) { ball(0.36, z < cz ? RED : BLACK, [cx, 0.86, z], [1, 0.78, 1], 24); bake(new THREE.CylinderGeometry(0.375, 0.375, 0.035, 28), STEEL, [cx, 0.86, z]); bake(new RoundedBoxGeometry(0.2, 0.035, 0.05, 2, 0.015), WOOD, [cx, 1.17, z]); for (let l = 0; l < 3; l++) { const an = l * 2.094 + 0.5; cyl(0.016, 0.6, STEEL, [cx + Math.cos(an) * 0.24, 0.41, z + Math.sin(an) * 0.24], [Math.sin(an) * 0.18, 0, -Math.cos(an) * 0.18], 8); } } }
      if (what === 'fans') { top = 1.42; const x = cx - 0.05, y = 1.1, blade = new THREE.SphereGeometry(0.115, 20, 12).scale(0.09, 1, 0.8).rotateY(0.35); for (const z of [c + 0.5, d - 0.5]) {
        // a pole up to the motor, four slanted blades in front of it, and a cage of bent wires that bulges out around them
        cyl(0.22, 0.05, DARK, [cx + 0.03, 0.145, z], undefined, 36); cyl(0.022, 0.93, STEEL, [cx + 0.08, 0.63, z], undefined, 14); bake(new THREE.CapsuleGeometry(0.062, 0.09, 6, 20), DARK, [cx + 0.07, y, z], [0, 0, S / 2]);
        for (let l = 0; l < 4; l++) { const an = l * S / 2 + 0.35; bake(blade, BLUE, [x, y + Math.cos(an) * 0.135, z + Math.sin(an) * 0.135], [an, 0, 0]); }
        bake(bow(0.29, 0.012, 10, 48), STEEL, [x, y, z], [0, S / 2, 0]); cyl(0.052, 0.012, BLUE, [x - 0.071, y, z], [0, 0, S / 2], 24);
        for (const s of [-1, 1]) { bake(bow(0.19, 0.0045, 6, 36), STEEL, [x + s * 0.057, y, z], [0, S / 2, 0]); for (let l = 0; l < 14; l++) { const an = (l + 0.5) * S / 7, at = (r, out) => new THREE.Vector3(x + s * out, y + Math.cos(an) * r, z + Math.sin(an) * r); bake(hose(new THREE.QuadraticBezierCurve3(at(0.045, 0.07), at(0.25, 0.07), at(0.288, 0)), 8, 0.0036, 6), STEEL); } }
      } }
      if (what === 'pool') { top = 1.05; const WAVE = M('#ffffff', { map: tex(256, 128, X.drawWaves) }); for (let k = 0; k < 3; k++) { cyl(0.9, 0.2, WAVE, [cx, 0.23 + k * 0.23, cz], undefined, 40); bake(new THREE.TorusGeometry(0.9, 0.05, 10, 44), M(COL[k + 1]), [cx, 0.33 + k * 0.23, cz], [S / 2, 0, 0]); } cyl(0.84, 0.02, M('#6fb6d8'), [cx, 0.795, cz], undefined, 40); goods.push(beachBall(0.2, COL[1], 24).applyMatrix4(m4.compose(new THREE.Vector3(cx + 0.2, 0.93, cz + 0.2), q4.setFromEuler(e4.set(0.7, 0.4, 0.9)), one))); for (const z of [c + 0.24, d - 0.24]) for (let k = 0; k < 3; k++) bake(new RoundedBoxGeometry(1.5, 0.12, 0.34, 2, 0.03), M(COL[(k + 3) % 5]), [cx, 0.19 + k * 0.13, z]); }
      if (what === 'balls') { top = 1.35; const q = 0.035; for (const px of [a + q, b - q]) for (const z of [c + q, d - q]) cyl(q, 1.0, STEEL, [px, 0.62, z], undefined, 10); for (const y of [0.4, 0.7, 1.0]) { for (const z of [c + q, d - q]) bb([a, y, z - 0.018], [b, y + 0.036, z + 0.018], STEEL); for (const px of [a + q, b - q]) bb([px - 0.018, y, c], [px + 0.018, y + 0.036, d], STEEL); } for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { if (k < 3 && i % 3 && j % 3) continue; const n = i + j * 4 + k * 16, o = beachBall(0.2, COL[(i + j * 2 + k) % 5]).applyMatrix4(m4.compose(new THREE.Vector3(a + 0.27 + i * 0.44, 0.33 + k * 0.27, c + 0.27 + j * 0.44), q4.setFromEuler(e4.set(n * 1.9, n * 2.7, n * 0.8)), one)); goods.push(o); } }
      if (what === 'chairs') { top = 1.2; for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { const px = a + 0.48 + i * 0.92, z = c + 0.48 + j * 0.96, mat = M(COL[(i + j * 3) % 5]); bake(new RoundedBoxGeometry(0.52, 0.05, 0.5, 2, 0.02), mat, [px, 0.5, z]); bake(new RoundedBoxGeometry(0.52, 0.6, 0.05, 2, 0.02), mat, [px, 0.82, z - 0.29], [-0.22, 0, 0]); for (const s of [-1, 1]) { bb([px + s * 0.27 - 0.02, 0.12, z - 0.24], [px + s * 0.27 + 0.02, 0.5, z - 0.2], STEEL); bb([px + s * 0.27 - 0.02, 0.12, z + 0.2], [px + s * 0.27 + 0.02, 0.7, z + 0.24], STEEL); bb([px + s * 0.28 - 0.03, 0.7, z - 0.26], [px + s * 0.28 + 0.03, 0.74, z + 0.26], OFFWHITE); } } }
      solid([a, 0, c], [b, top, d]);
    }
    // the beach umbrella in front of it all (somebody dozed off in its shade), with its price on the pole
    { const [ux, , uz] = D.UMBRELLA; goods.push(umbrella('#d8574a').translate(ux, 0, uz)); solid([ux - 0.24, 0, uz - 0.24], [ux + 0.24, 2.05, uz + 0.24]); keepOff([ux - 0.84, 2.12, uz - 0.84], [ux + 0.84, 2.5, uz + 0.84]);
      for (const s of [0, 1]) pic(0.3, 0.38, (c, w, h) => X.drawPoster(c, w, h, { title: 'SHADE!', lines: ['BEACH', 'UMBRELLA', '$12.99'] }), [ux, 1.32, uz + (s ? -0.028 : 0.028)], [0, s * S * 2, 0], 256); }
    { const o = mesh(mergeGeometries(goods, false), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide })); o.raycast = () => {}; o.userData.keep = true; for (const g of goods) g.dispose(); }
    // the spills
    const SPILL_COL = ['#d9822b', '#6b3f8c', '#a5661f', '#dcc34a', '#b8372a', '#3b7fc4'];
    D.SPILLS.forEach(([ro, co], i) => {
      const q = X.rng(i * 77 + 5), shape = new THREE.Shape(), n = 18, rad = Array.from({ length: n }, () => 0.3 + q() * 0.15);
      const pt = (k) => { const an = (k / n) * S * 2; return new THREE.Vector2(Math.cos(an) * rad[k % n], Math.sin(an) * rad[k % n]); };
      shape.moveTo(...pt(0).toArray()); const pts = Array.from({ length: n }, (_, k) => pt(k + 1)); shape.splineThru(pts);
      const g = add(new THREE.Group()); g.position.set(x0 + co + 0.5, 0.014, z0 + ro + 0.5);
      const mat = new THREE.MeshStandardMaterial({ color: SPILL_COL[i], roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      mesh(new THREE.ShapeGeometry(shape, 6), mat, [0, 0, 0], g, [-S / 2, 0, 0]);
      for (let k = 0; k < 4; k++) { const an = q() * 6.3, l = 0.38 + q() * 0.06; mesh(new THREE.CircleGeometry(0.03 + q() * 0.03, 14), mat, [Math.cos(an) * l, 0, Math.sin(an) * l], g, [-S / 2, 0, 0]); }
      g.traverse((o) => { o.raycast = () => {}; });
      m.spills.push(g);
    });
    // Duke's mat, his button, and Duke
    const [dx, , dz] = D.cellAt(...D.DOCK);
    floor(dx - 0.46, dx + 0.46, dz - 0.46, dz + 0.46, 0.012, M('#2f7d52', { roughness: 1 }), 0);
    const [bx, by, bz] = D.DUKE_BUTTON;
    block([bx - 0.09, 0, bz - 0.09], [bx + 0.09, by - 0.12, bz + 0.09], DARK); bake(new RoundedBoxGeometry(0.24, 0.24, 0.24, 3, 0.03), YEL, [bx, by, bz]);
    bake(new THREE.CylinderGeometry(0.075, 0.075, 0.04, 24), GREENM, [bx, by + 0.135, bz]);
    solid([bx - 0.12, by - 0.12, bz - 0.12], [bx + 0.12, by + 0.12, bz + 0.12], { ground: false });
    hit([bx - 0.14, by - 0.14, bz - 0.14], [bx + 0.14, by + 0.18, bz + 0.14], 'duke-button');
    const duke = add(new THREE.Group()); m.duke = duke; duke.position.set(dx, 0, dz);
    const body = add(new THREE.Group(), duke); m.dukeBody = body;
    mesh(new RoundedBoxGeometry(0.72, 0.42, 0.74, 5, 0.12), GREENM, [0, 0.36, 0], body); mesh(new RoundedBoxGeometry(0.76, 0.12, 0.78, 4, 0.05), DARK, [0, 0.16, 0], body);
    mesh(new RoundedBoxGeometry(0.5, 0.3, 0.42, 5, 0.1), OFFWHITE, [0, 0.68, 0.06], body);
    mesh(new RoundedBoxGeometry(0.42, 0.19, 0.04, 3, 0.018), BLACK, [0, 0.7, -0.155], body);
    m.dukeEyes = [-1, 1].map((s) => mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.012, 18), new THREE.MeshBasicMaterial({ color: '#8fe0a8' }), [s * 0.09, 0.71, -0.181], body, [S / 2, 0, 0]));
    m.dukeLight = mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.09, 18), new THREE.MeshStandardMaterial({ color: '#d98a24', emissive: '#d98a24', emissiveIntensity: 0.15, roughness: 0.7 }), [0, 0.87, 0.06], body);
    m.dukeBrush = [-1, 1].map((s) => mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.11, 20), BLUE, [s * 0.19, 0.068, -0.24], body)); for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.07, 18), BLACK, [s * 0.27, 0.088, 0.22], body, [0, 0, S / 2]);
    pic(0.34, 0.12, (c, w, h) => X.drawSign(c, w, h, { text: 'DUKE', bg: '#f3efdf', fg: X.GREEN_D }), [0, 0.42, 0.375], [0, 0, 0], 256, body);
    m.dukeSolid = solid([-0.42, 0, -0.42], [0.42, 0.92, 0.42], { parent: duke }); tag(m.dukeSolid, 'duke');
    pic(2.6, 0.7, (c, w, h) => X.drawSign(c, w, h, { text: 'AISLE 9 · SUMMER FUN', sub: 'WET FLOOR ROBOT AT WORK' , bg: X.TOMATO, edge: '#9c2f20' }), [15.5, 3.45, 4.62], [0, 0, 0], 768);
    pic(2.6, 0.7, (c, w, h) => X.drawSign(c, w, h, { text: 'AISLE 9 · SUMMER FUN', sub: 'WET FLOOR ROBOT AT WORK', bg: X.TOMATO, edge: '#9c2f20' }), [15.5, 3.45, 4.54], [0, S, 0], 768);
    bb([14.18, 3.08, 4.56], [16.82, 3.82, 4.6], KICK); for (const s of [-1, 1]) cyl(0.012, SHOP.h - 3.82, STEEL, [15.5 + s * 1.1, (SHOP.h + 3.82) / 2, 4.58], undefined, 6);
  }

  // ---------- Frozen ----------
  {
    const { z0, z1, westX, eastX, doorW, n } = FREEZER, FRAME = M('#8e989c', { roughness: 0.6 }), HEADM = M('#2f6d8c');
    for (const side of [-1, 1]) {
      const fx = side < 0 ? westX : eastX, bx = side < 0 ? 21.2 : 32, a = Math.min(fx, bx), b = Math.max(fx, bx), f = side < 0 ? 1 : -1; // f: which way the doors face
      solid([a, 0, z0], [b, 2.45, z1]);
      bb([a, 0, z0], [b, 0.18, z1], DARK); bb([a, 2.18, z0], [b, 2.45, z1], HEADM); bb(f > 0 ? [a, 0.18, z0] : [b - 0.05, 0.18, z0], f > 0 ? [a + 0.05, 2.18, z1] : [b, 2.18, z1], FRAME);
      for (const z of [z0, z1 - 0.06]) bb([a, 0.18, z], [b, 2.18, z + 0.06], FRAME);
      for (let k = 0; k < n; k++) {
        const id = `${side < 0 ? 'w' : 'e'}${k + 1}`, cz = z0 + (k + 0.5) * doorW;
        const o = pic(doorW - 0.08, 1.98, (c, w, h) => X.drawFreezer(c, w, h, k + (side > 0 ? 9 : 0)), [fx - f * 0.16, 1.18, cz], [0, f * S / 2, 0], 384); o.raycast = () => {};
        bb([Math.min(fx - f * 0.16, fx - f * 0.02), 0.18, cz - doorW / 2 - 0.03], [Math.max(fx - f * 0.16, fx - f * 0.02), 2.18, cz - doorW / 2 + 0.03], FRAME);
        // the sliding door: a frame, a pane, and the frost on it (two tracks, so neighbors slide past each other)
        const g = add(new THREE.Group()); g.position.set(fx + f * (k % 2 ? 0.075 : 0.025), 1.18, cz); g.rotation.y = f * S / 2;
        const w = doorW - 0.02;
        for (const [p, q] of [[[-w / 2, -1, -0.02], [-w / 2 + 0.05, 1, 0.02]], [[w / 2 - 0.05, -1, -0.02], [w / 2, 1, 0.02]], [[-w / 2 + 0.05, -1, -0.02], [w / 2 - 0.05, -0.95, 0.02]], [[-w / 2 + 0.05, 0.95, -0.02], [w / 2 - 0.05, 1, 0.02]]]) mesh(boxGeo(q[0] - p[0], q[1] - p[1], q[2] - p[2]), FRAME, mid(p, q), g);
        mesh(boxGeo(0.03, 0.5, 0.05), DARK, [(k % 2 ? 1 : -1) * (w / 2 - 0.09), 0, 0.03], g);
        const pane = mesh(new THREE.PlaneGeometry(w - 0.1, 1.9), GLASS, [0, 0, 0], g); pane.raycast = () => {};
        const ft = tex(512, 660, (c, tw, th) => X.drawFrost(c, tw, th, D.FROST[id]));
        const frost = mesh(new THREE.PlaneGeometry(w - 0.1, 1.9), new THREE.MeshStandardMaterial({ map: ft, transparent: true, opacity: 0, roughness: 1, depthWrite: false }), [0, 0, 0.006], g); frost.raycast = () => {}; frost.renderOrder = 2; frost.visible = false;
        g.userData = { home: cz, slide: (k % 2 ? -1 : 1) * 0.72 };
        m.doors[id] = g; m.frost[id] = frost;
        hit([fx + f * 0.02 - (f < 0 ? 0.1 : 0), 0.2, cz - doorW / 2 + 0.02], [fx + f * 0.02 + (f > 0 ? 0.1 : 0), 2.16, cz + doorW / 2 - 0.02], 'freezer', { door: id });
        pic(0.3, 0.2, (c, tw, th) => X.drawSign(c, tw, th, { text: String(k + 1), bg: '#f3efdf', fg: '#24505f', edge: '#2f6d8c' }), [fx + f * 0.006, 2.315, cz], [0, f * S / 2, 0], 96);
      }
    }
    pic(4.6, 0.9, (c, w, h) => X.drawSign(c, w, h, { text: 'FROZEN', sub: 'WEST DOORS 1-8  ·  EAST DOORS 1-8', bg: '#2f6d8c', edge: '#1f4d64' }), [26.5, 3.75, 4.04], [0, 0, 0], 768);
    pic(4.6, 0.9, (c, w, h) => X.drawSign(c, w, h, { text: 'FROZEN', sub: 'EAST DOORS 1-8  ·  WEST DOORS 1-8', bg: '#2f6d8c', edge: '#1f4d64' }), [26.5, 3.75, 3.96], [0, S, 0], 768);
    bb([24.17, 3.28, 3.975], [28.83, 4.22, 4.025], HEADM); for (const s of [-1, 1]) cyl(0.012, SHOP.h - 4.22, STEEL, [26.5 + s * 2, (SHOP.h + 4.22) / 2, 4], undefined, 6);
    // the chest freezers down the middle
    const CHEST = M('#c9cdca');
    for (const [a, b] of [[-7.2, -3.4], [-2.6, 1.2]]) {
      bb([25.2, 0, a], [27.8, 0.12, b], DARK); bb([25.2, 0.12, a], [27.8, 0.72, b], CHEST);
      for (const [p, q] of [[[25.2, 0.72, a], [25.32, 0.95, b]], [[27.68, 0.72, a], [27.8, 0.95, b]], [[25.32, 0.72, a], [27.68, 0.95, a + 0.12]], [[25.32, 0.72, b - 0.12], [27.68, 0.95, b]], [[26.44, 0.72, a + 0.12], [26.56, 0.95, b - 0.12]]]) bb(p, q, HEADM);
      const tub = ['#c94a3c', '#e0b13a', '#5a9e56', '#3f7fbf', '#8a5aa5'];
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const px = 25.52 + (i % 3) * 0.36 + (i > 2 ? 1.24 : 0), z = a + 0.38 + j * 0.61; cyl(0.15, 0.17, M(tub[(i + j * 2) % 5]), [px, 0.81, z], undefined, 18); cyl(0.158, 0.03, OFFWHITE, [px, 0.905, z], undefined, 18); }
      solid([25.2, 0, a], [27.8, 0.95, b]);
    }
    // the thermostat on the east wall
    const T = D.THERMOSTAT;
    bake(new RoundedBoxGeometry(0.1, 0.8, 1.1, 3, 0.03), OFFWHITE, [31.95, T[1], T[2]]);
    m.dialPic = pic(1.0, 0.7, (c, w, h, d) => { c.fillStyle = '#24404c'; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle'; Object.keys(D.DIALS).forEach((k, i) => { const cx = w * (0.27 + (i % 2) * 0.46), cy = h * (0.27 + Math.floor(i / 2) * 0.47); c.fillStyle = '#dfe9ea'; c.font = `700 ${h * 0.085}px Rubik, sans-serif`; c.fillText(D.DIAL_NAMES[k], cx, cy - h * 0.13); c.fillStyle = d?.ok ? '#8fe0a8' : '#f0b13a'; c.font = `700 ${h * 0.2}px 'Courier Prime', monospace`; c.fillText(d?.dials?.[k] ? `-${d.dials[k]}°` : '0°', cx, cy + h * 0.05); }); }, [31.895, T[1], T[2]], [0, -S / 2, 0], 512);
    m.dialPic.userData.keep = true;
    solid([31.9, T[1] - 0.4, T[2] - 0.55], [32, T[1] + 0.4, T[2] + 0.55], { ground: false });
    hit([31.8, T[1] - 0.4, T[2] - 0.55], [31.89, T[1] + 0.4, T[2] + 0.55], 'thermostat');
    // the back of the west run, toward Aisle 9: two tall summer posters
    for (const [z, t, l, bg] of [[-6, 'BEAT THE HEAT', ['88 DEGREES', 'BY BREAKFAST!', 'ICE POPS', '6 FOR $1.99'], '#cfe3e6'], [0, 'LEMONADE', ['ICE COLD', 'BY THE GALLON', '$1.49'], '#f0d873']]) pic(2.6, 1.7, (c, w, h) => X.drawPoster(c, w, h, { title: t, lines: l, bg }), [21.192, 1.3, z], [0, -S / 2, 0], 640);
  }

  // ---------- The bakery ----------
  {
    for (const o of D.OVENS) {
      const [ox] = D.OVEN_AT[o], a = ox - 0.85, b = ox + 0.85, z1 = -19.02;
      bb([a, 0, -20], [b, 0.2, z1], DARK); bb([a, 0.2, -20], [b, 0.62, z1], STEEL); bb([a, 1.72, -20], [b, 2.25, z1], STEEL); bb([a, 0.62, -20], [a + 0.12, 1.72, z1], STEEL); bb([b - 0.12, 0.62, -20], [b, 1.72, z1], STEEL);
      bb([a + 0.12, 0.62, -19.9], [b - 0.12, 1.72, -19.86], BLACK); // the oven's back wall
      solid([a, 0, -20], [b, 2.25, z1]);
      bb([a + 0.12, 1.02, -19.84], [b - 0.12, 1.04, z1 - 0.04], STEEL);
      const glow = mesh(new THREE.PlaneGeometry(1.42, 1.06), new THREE.MeshStandardMaterial({ color: '#5a2a12', emissive: '#d9661e', emissiveIntensity: 0, roughness: 1 }), [ox, 1.17, -19.85]);
      const door = add(new THREE.Group()); door.position.set(ox, 0.64, z1); // hinged at the bottom
      for (const [p, q] of [[[-0.74, 0, 0], [-0.62, 1.06, 0.05]], [[0.62, 0, 0], [0.74, 1.06, 0.05]], [[-0.62, 0, 0], [0.62, 0.14, 0.05]], [[-0.62, 0.9, 0], [0.62, 1.06, 0.05]]]) mesh(boxGeo(q[0] - p[0], q[1] - p[1], q[2] - p[2]), M('#8f9698', { roughness: 0.6 }), mid(p, q), door);
      mesh(new THREE.PlaneGeometry(1.24, 0.76), new THREE.MeshStandardMaterial({ color: '#2c1c14', transparent: true, opacity: 0.4, roughness: 0.6, depthWrite: false }), [0, 0.52, 0.02], door);
      mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.1, 12), OFFWHITE, [0, 0.98, 0.1], door, [0, 0, S / 2]); for (const q of [-0.45, 0.45]) mesh(boxGeo(0.03, 0.03, 0.07), OFFWHITE, [q, 0.98, 0.075], door);
      const clock = pic(0.7, 0.26, (c, w, h, d) => { c.fillStyle = '#1b1512'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8963a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${h * 0.75}px 'Courier Prime', monospace`; c.fillText(d?.text ?? '--', w / 2, h * 0.55); }, [ox + 0.32, 2.0, z1 + 0.012], [0, 0, 0], 256);
      pic(0.72, 0.26, (c, w, h) => X.drawSign(c, w, h, { text: o.toUpperCase(), bg: '#f3efdf', fg: '#6a3a1c', edge: '#b98d5a' }), [ox - 0.42, 2.0, z1 + 0.012], [0, 0, 0], 256);
      // the tray of dough or bread inside, and the same tray on the rack
      const goods = (parent, hot) => {
        const g = add(new THREE.Group(), parent), crust = M(hot ? '#b9793a' : '#e3cfa6'), dark = M(hot ? '#94592a' : '#d6bf92');
        mesh(boxGeo(1.2, 0.03, 0.56), DARK, [0, 0.015, 0], g);
        if (o === 'rolls') for (let i = 0; i < 12; i++) { const q = mesh(new THREE.SphereGeometry(0.085, 14, 10), crust, [-0.48 + (i % 6) * 0.19, 0.06, i < 6 ? -0.12 : 0.12], g); q.scale.y = 0.72; }
        if (o === 'croissants') for (let i = 0; i < 8; i++) { const cx = -0.45 + (i % 4) * 0.3, cz = i < 4 ? -0.13 : 0.13; for (let k = -2; k <= 2; k++) { const q = mesh(new THREE.SphereGeometry(0.062 - Math.abs(k) * 0.011, 12, 8), k % 2 ? dark : crust, [cx + k * 0.043, 0.065, cz + Math.abs(k) * Math.abs(k) * 0.011], g); q.scale.x = 0.7; } }
        if (o === 'baguettes') for (let i = 0; i < 4; i++) { const q = mesh(new THREE.CapsuleGeometry(0.05, 0.94, 6, 14), crust, [0, 0.065, -0.2 + i * 0.133], g, [0, 0, S / 2]); q.scale.set(0.8, 1, 1); for (let k = -3; k <= 3; k++) mesh(boxGeo(0.018, 0.012, 0.07), dark, [k * 0.14, 0.105, -0.2 + i * 0.133], g, [0, 0.5, 0]); }
        if (o === 'pies') for (let i = 0; i < 3; i++) { mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.06, 26), M('#a8adac', { roughness: 0.6 }), [-0.39 + i * 0.39, 0.06, 0], g); mesh(new THREE.CylinderGeometry(0.16, 0.165, 0.03, 26), crust, [-0.39 + i * 0.39, 0.1, 0], g); mesh(new THREE.TorusGeometry(0.155, 0.022, 8, 28), dark, [-0.39 + i * 0.39, 0.108, 0], g, [S / 2, 0, 0]); }
        g.traverse((q) => { q.raycast = () => {}; });
        return g;
      };
      const tray = goods(root, false); tray.position.set(ox, 1.045, -19.45);
      const racked = goods(root, true);
      m.ovens[o] = { door, glow, clock, tray }; m.trays[o] = racked;
      hit([a, 0.55, z1 + 0.06], [b, 2.2, z1 + 0.14], 'oven', { oven: o });
    }
    // the cooling rack
    const rx = -17.4, rz = -18.9;
    for (const sx of [-0.68, 0.68]) for (const sz of [-0.32, 0.32]) bb([rx + sx - 0.02, 0, rz + sz - 0.02], [rx + sx + 0.02, 1.9, rz + sz + 0.02], STEEL);
    D.OVENS.forEach((o, i) => { const y = 0.45 + i * 0.4; bb([rx - 0.66, y - 0.02, rz - 0.3], [rx + 0.66, y, rz + 0.3], STEEL); m.trays[o].position.set(rx, y + 0.001, rz); });
    solid([rx - 0.72, 0, rz - 0.36], [rx + 0.72, 1.9, rz + 0.36]);
    // the counter, open in the middle, with baskets of yesterday's rolls; a sign, a menu
    for (const [a, b] of [[-32, -26.2], [-23.4, -18]]) {
      bb([a, 0, -15.6], [b, 0.1, -14.8], DARK); bb([a, 0.1, -15.6], [b, 0.96, -14.8], PALE, 1); bb([a, 0.96, -15.66], [b, 1.02, -14.74], OFFWHITE); solid([a, 0, -15.66], [b, 1.02, -14.74]);
      for (let q = a + 0.8; q < b - 0.4; q += 1.5) { cyl(0.3, 0.16, KRAFT, [q, 1.1, -15.2], undefined, 26, 0.34); solid([q - 0.3, 1.02, -15.5], [q + 0.3, 1.3, -14.9], { ground: false }); for (let k = 0; k < 7; k++) ball(0.095, M('#bd8443'), [q + (k ? Math.cos(k * 1.05) * 0.18 : 0), k ? 1.2 : 1.24, -15.2 + (k ? Math.sin(k * 1.05) * 0.18 : 0)], [1, 0.75, 1], 14); }
    }
    bb([-26.98, 3.17, -20], [-22.62, 4.03, -19.968], M('#5f311a')); pic(4.4, 0.9, (c, w, h) => X.drawSign(c, w, h, { text: 'THE BAKERY', sub: 'BREAD BY EIGHT, EVERY DAY', bg: '#8a4b2a', edge: '#5f311a' }), [-24.8, 3.6, -19.96], [0, 0, 0], 768);
    // flour sacks along the west wall
    const FLOUR = M('#ffffff', { map: tex(384, 576, (c, w, h) => drawSack(c, w, h, { cloth: '#ddd5c0', ink: '#3b6ea5', paper: true, lines: [['TUTTLE\'S', 0.29, 0.062], ['FLOUR', 0.45, 0.15], ['FOR BREAD', 0.585, 0.055], ['25 LB', 0.7, 0.075]] })), side: THREE.DoubleSide });
    for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) bake(sack(0.62, 0.28, 0.93, i * 2 + k), FLOUR, [-31.6 + (i % 2 ? 0.015 : -0.01), k * 0.262, -18.4 + i * 0.95], [0, S * 2 + (k ? 0.05 : -0.03) * (i - 1), 0]);
    solid([-32, 0, -18.86], [-31.28, 0.56, -16.05]);
  }

  // ---------- The cheese counter ----------
  {
    const { x0, x1, z } = D.DELI;
    bb([x0, 0, z - 0.45], [x1, 0.1, z + 0.45], DARK); bb([x0, 0.1, z - 0.45], [x1, 0.94, z + 0.45], WOOD, 1); bb([x0 - 0.05, 0.94, z - 0.5], [x1 + 0.05, 1.0, z + 0.5], OFFWHITE); solid([x0 - 0.05, 0, z - 0.5], [x1 + 0.05, 1.0, z + 0.5]); keepOff([x0 - 0.05, 1.0, z - 0.5], [x1 + 0.05, 1.6, z + 0.5]);
    for (const s of 'ABCDE') {
      const [sx, sy] = D.sampleAt(s);
      const g = add(new THREE.Group()); g.position.set(sx, 1.0, z);
      mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.035, 30), WOOD, [0, 0.0185, 0], g);
      const wedge = new THREE.CylinderGeometry(0.2, 0.2, 0.15, 20, 1, false, 0.5, 5.1); mesh(wedge, M('#dcbf72'), [0, 0.112, 0], g);
      for (const an of [0.5, 5.6]) mesh(new THREE.PlaneGeometry(0.2, 0.15), M('#e8d59a'), [Math.sin(an) * 0.1, 0.112, Math.cos(an) * 0.1], g, [0, an + (an < 1 ? S / 2 : -S / 2) + S, 0]);
      mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.155, 20), M('#e8d59a'), [0, 0.112, 0], g);
      for (let k = 0; k < 4; k++) mesh(boxGeo(0.05, 0.05, 0.05), M('#e8d59a'), [Math.sin(-0.1 + k * 0.17) * (0.2 + (k % 2) * 0.05), 0.062, Math.cos(-0.1 + k * 0.17) * (0.2 + (k % 2) * 0.05)], g, [0, k, 0]);
      const card = pic(0.46, 0.2, (c, w, h, d) => X.drawSign(c, w, h, { text: d?.name ? d.name : `SAMPLE ${s}`, bg: '#f3efdf', fg: '#6a3a1c', edge: d?.name ? X.GREEN : '#b98d5a' }), [0, 0.11, 0.42], [-0.35, 0, 0], 320, g);
      m.samples[s] = card;
      hit([-0.42, 0, -0.45], [0.42, 0.32, 0.5], 'sample', { sample: s }, g); void sy;
    }
    // the bread basket (once the bakery's done)
    const bg = add(new THREE.Group()); bg.position.set(D.BREAD_AT[0], 1.0, z); m.bread = bg;
    mesh(new THREE.CylinderGeometry(0.34, 0.27, 0.2, 28), KRAFT, [0, 0.1, 0], bg); for (let k = 0; k < 8; k++) { const q = mesh(new THREE.SphereGeometry(0.1, 14, 10), M(k % 2 ? '#b9793a' : '#c58c49'), [k ? Math.cos(k * 0.9) * 0.2 : 0, k ? 0.22 : 0.27, k ? Math.sin(k * 0.9) * 0.2 : 0], bg); q.scale.y = 0.75; }
    hit([-0.38, 0, -0.38], [0.38, 0.4, 0.42], 'bread', {}, bg);
    // the chart, and wheels of cheese on a shelf under it
    bb([-10.3, 1.24, -20], [-4.7, 4.62, -19.95], WOOD, 1); m.chart = pic(5.4, 3.2, X.drawCheeseChart, [-7.5, 2.93, -19.945], [0, 0, 0], 1400);
    hit([-10.2, 1.3, -19.94], [-4.8, 4.56, -19.9], 'chart');
    bb([-11.4, 0, -20], [-3.6, 0.12, -19.45], DARK); bb([-11.4, 0.12, -20], [-3.6, 0.86, -19.45], WOOD, 1); solid([-11.4, 0, -20], [-3.6, 0.86, -19.45]);
    for (let i = 0; i < 9; i++) { const c = ['#d9a441', '#c4533a', '#e2cf96', '#8a4b2a'][i % 4], px = -10.9 + i * 0.86; if (i === 4) continue; cyl(0.24, 0.16, M(c), [px, 0.94, -19.73], undefined, 28); if (i % 2) cyl(0.17, 0.12, M('#e2cf96'), [px, 1.08, -19.73], undefined, 24); }
    // Stinking Percy, in the middle, under his dome
    { const px = -10.9 + 4 * 0.86; mesh(percy(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), [px, 0.8605, -19.735]); const gl = mesh(dome(), GLASS, [px, 0.8605, -19.735]); gl.raycast = () => {}; gl.userData.keep = true; pic(0.4, 0.085, (c, w, h) => X.drawSign(c, w, h, { text: 'STINKING PERCY · DO NOT LIFT', bg: '#f3efdf', fg: '#6a3a1c', edge: '#b98d5a' }), [px, 0.79, -19.436], [0, 0, 0], 512); }
    solid([-11.2, 0.86, -19.98], [-3.8, 1.14, -19.48], { ground: false });
  }

  // ---------- The back of the shop: dairy, drinks, eggs ----------
  {
    const cold = (a, b, title, cols, wide) => {
      bb([a, 0, -20], [b, 0.3, -19], M('#b9bdb9')); bb([a + 0.02, 0.3, -20], [b - 0.02, 2.1, -19.9], M('#7f9aa3')); bb([a, 2.1, -20], [b, 2.42, -19], GREENM); for (const q of [a, b - 0.06]) bb([q, 0.3, -20], [q + 0.06, 2.1, -19], STEEL);
      for (const y of [0.85, 1.4]) bb([a + 0.06, y - 0.03, -19.9], [b - 0.06, y, -19.16], STEEL);
      solid([a, 0, -20], [b, 2.42, -19]);
      let k = 0;
      for (const y of [0.3, 0.85, 1.4]) for (let q = a + 0.24; q < b - 0.16; q += 0.24) { const c = cols[Math.floor(q / wide) % cols.length < 0 ? 0 : Math.abs(Math.floor(q / wide) + (y > 0.8 ? 1 : 0)) % cols.length]; bb([q - 0.1, y, -19.5], [q + 0.1, y + 0.3, -19.24], OFFWHITE); bb([q - 0.106, y + 0.08, -19.52], [q + 0.106, y + 0.2, -19.232], M(c)); bake(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 10), M(c), [q, y + 0.315, -19.37]); k++; } void k;
      pic(Math.min(3.2, b - a - 0.4), 0.26, (c, w, h) => X.drawSign(c, w, h, { text: title }), [(a + b) / 2, 2.26, -18.99], [0, 0, 0], 512);
    };
    cold(15.4, 23.2, 'MILK & EGGS', ['#3b7fb5', '#d8442f', '#2f8f4e'], 1.4); cold(7.9, 12.3, 'JUICE', ['#d98236', '#6b3f8c', '#d9b52f'], 1.1);
    cold(27, 31.6, 'YOGURT', ['#c25a86', '#7a4b9d', '#3b7fb5'], 1.2);
    // water, stacked in the corner
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 3; k++) { const px = 29.0 + i * 0.95, z = -13.6 + j * 0.8, y = 0.13 + k * 0.303; bake(new RoundedBoxGeometry(0.88, 0.3, 0.72, 3, 0.04), M('#8fb9cc'), [px, y + 0.16, z]); bb([px - 0.445, y + 0.11, z - 0.365], [px + 0.445, y + 0.21, z + 0.365], BLUE); }
    bb([28.5, 0, -14.05], [31.4, 0.13, -12.35], KRAFT); solid([28.5, 0, -14.05], [31.4, 1.13, -12.35]);
    pic(2.6, 1.5, (c, w, h) => X.drawPoster(c, w, h, { title: 'GRAND OPENING', lines: ['TUESDAY, JULY 6', '8:00 AM', 'BRING EVERYBODY!'] }), [31.975, 2.4, -13], [0, -S / 2, 0], 640);
  }

  // ---------- The great can pyramid ----------
  {
    const { x: px, z, y0, rows, r: cr, h } = PYRAMID, hw = 1.72;
    bb([px - hw, 0, z - 0.45], [px + hw, y0 - 0.04, z + 0.45], RED); bb([px - hw - 0.03, y0 - 0.04, z - 0.48], [px + hw + 0.03, y0, z + 0.48], OFFWHITE);
    solid([px - hw - 0.03, 0, z - 0.48], [px + hw + 0.03, y0, z + 0.48]);
    pic(2.6, 0.2, (c, w, h2) => X.drawSign(c, w, h2, { text: 'TUTTLE\'S GRAND OPENING · 1964-2004', bg: X.TOMATO, edge: '#9c2f20' }), [px, 0.13, z + 0.462], [0, 0, 0], 900);
    m.canMats = Object.fromEntries(D.CANS.map((c) => [c, M('#ffffff', { map: tex(512, 256, (q, w, h2) => X.drawCanLabel(q, w, h2, c)), roughness: 0.75 })]));
    m.ghost = new THREE.MeshStandardMaterial({ color: '#5f7f6a', transparent: true, opacity: 0.22, roughness: 1, depthWrite: false });
    m.ghostOn = new THREE.MeshStandardMaterial({ color: '#f5c93a', transparent: true, opacity: 0.5, roughness: 1, depthWrite: false });
    const geo = new THREE.CylinderGeometry(cr - 0.006, cr - 0.006, h - 0.03, 32), rim = new THREE.CylinderGeometry(cr - 0.012, cr - 0.012, h - 0.004, 32); geo.rotateY(-S / 2); m.canGeo = geo; m.canRim = rim; m.canRimMat = M('#a2a7a6', { roughness: 0.55 });
    for (let ro = 0; ro < rows; ro++) {
      const line = [], w = (rows - ro) * cr;
      for (let i = 0; i < rows - ro; i++) { const g = add(new THREE.Group()); g.position.set(...D.canAt(ro, i)); const o = mesh(geo, m.ghost, [0, 0, 0], g), e = mesh(rim, m.canRimMat, [0, 0, 0], g); g.userData.can = o; g.userData.rim = e; tag(g, 'can-spot', { r: ro, i }); line.push(g); }
      m.cans.push(line);
      const c = solid([px - w, y0 + ro * h, z - cr], [px + w, y0 + (ro + 1) * h, z + cr], { ground: false }); c.userData.blocksAim = false; c.visible = false; m.canRows.push(c);
    }
    // the plan and the law, on an easel to the left
    const ex = -2.0, ez = -13.6;
    for (const s of [-1, 1]) bb([ex + s * 0.62 - 0.03, 0, ez - 0.03], [ex + s * 0.62 + 0.03, 2.0, ez + 0.03], WOOD, 1); bb([ex - 0.7, 0, ez - 0.25], [ex - 0.55, 0.06, ez + 0.25], WOOD, 1); bb([ex + 0.55, 0, ez - 0.25], [ex + 0.7, 0.06, ez + 0.25], WOOD, 1);
    bb([ex - 0.72, 0.72, ez + 0.03], [ex + 0.72, 1.98, ez + 0.06], KRAFT); solid([ex - 0.74, 0, ez - 0.25], [ex + 0.74, 2.0, ez + 0.25]);
    m.plan = pic(1.34, 1.16, X.drawPlan, [ex, 1.35, ez + 0.068], [0, 0, 0], 900); m.plan.visible = false;
    hit([ex - 0.7, 0.74, ez + 0.26], [ex + 0.7, 1.96, ez + 0.28], 'plan');
    // the Grand Opening crate, once it's out: three stacks of cans and the photo
    const g = add(new THREE.Group()); m.crate = g; const [cx, , cz] = D.CRATE_AT; g.position.set(cx, 0, cz); g.visible = false;
    mesh(boxGeo(2.4, 0.14, 1.3, 1), KRAFT, [0, 0.07, 0], g); solid([-1.2, 0, -0.65], [1.2, 0.95, 0.65], { parent: g }); keepOff([-1.2, 0.95, -0.65], [1.2, 1.6, 0.65], g);
    D.CANS.forEach((c, k) => { const s = add(new THREE.Group(), g); s.position.set(-0.8 + k * 0.8, 0.14, 0); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let y = 0; y < 2; y++) { mesh(geo, m.canMats[c], [-0.19 + i * 0.38 * 1, h / 2 + y * h, -0.25 + j * 0.5], s).scale.set(0.78, 1, 0.78); mesh(rim, m.canRimMat, [-0.19 + i * 0.38, h / 2 + y * h, -0.25 + j * 0.5], s).scale.set(0.78, 1, 0.78); } const q = hit([-0.38, 0, -0.68], [0.38, 0.98, 0.68], 'can-stack', { can: c }, s); void q; });
    const ph = add(new THREE.Group(), g); ph.position.set(0, 1.0, -0.42); mesh(boxGeo(0.62, 0.48, 0.04), WOOD, [0, 0.24, 0], ph, [-0.12, 0, 0]); pic(0.54, 0.4, X.drawPhoto, [0, 0.243, 0.0235], [-0.12, 0, 0], 640, ph); hit([-0.32, 0.0, 0.03], [0.32, 0.5, 0.1], 'photo', {}, ph);
  }

  // ---------- Produce ----------
  {
    const FRESH = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: THREE.DoubleSide }), any = (n) => { const q = Math.sin(n * 91.7 + 3.1) * 43758.5; return q - Math.floor(q); };
    // many of one kind, each [x, y (its underside), z, turn, tilt, brightness, size], tilted round its own middle (up: how high that is)
    const heap = (kind, up, rows) => {
      const o = new THREE.InstancedMesh(produce(kind), FRESH, rows.length), mt = new THREE.Matrix4(), e = new THREE.Euler(), v = new THREE.Vector3(), col = new THREE.Color();
      rows.forEach(([x, y, z, turn, tilt, bright, size = 1], i) => { mt.makeRotationFromEuler(e.set(tilt * Math.cos(i * 2.4), turn, tilt * Math.sin(i * 2.4), 'YXZ')).scale(v.set(size, size, size)); v.set(0, -up, 0).applyMatrix4(mt); mt.setPosition(x + v.x, y + up * size + v.y, z + v.z); o.setMatrixAt(i, mt); o.setColorAt(i, col.setScalar(bright)); });
      o.raycast = () => {}; o.userData.keep = true; o.computeBoundingSphere(); add(o);
    };
    const fruit = (kind, cx, cz, w, d) => { // a heap in a crate: rows, and some more on top of them (none on the pole with the price)
      const [R, up, lift, tilt] = { corn: [0.07, 0.056, 0.082, 0.06], peach: [0.095, 0.086, 0.115, 0.5], lemon: [0.075, 0.056, 0.08, 0.15], melon: [0.17, 0.155, 0.205, 0.12], tomato: [0.09, 0.067, 0.095, 0.4], apple: [0.09, 0.076, 0.105, 0.45], orange: [0.095, 0.085, 0.115, 0.9], potato: [0.09, 0.06, 0.082, 0.3], pepper: [0.095, 0.078, 0.115, 0.7], onion: [0.09, 0.08, 0.11, 1.1] }[kind];
      const s = R * 2.02, wide = kind === 'corn' ? 0.36 : s, nx = Math.floor((w - 0.1) / wide), nz = Math.floor((d - 0.1) / s), rows = [], edge = kind === 'melon' ? 0 : 1;
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) rows.push([cx + (i - (nx - 1) / 2) * wide, 0.835 + (r() - 0.5) * 0.012, cz + (j - (nz - 1) / 2) * s]);
      const turn = (k, q) => (kind === 'corn' ? (q - 0.5) * 0.24 + (any(k) < 0.5 ? S : 0) : q * 6.283); rows.forEach((q, k) => q.push(turn(k, r()), tilt * any(k * 3 + 1), 0.86 + r() * 0.14));
      for (let i = edge; i < nx - 1 - edge; i++) for (let j = edge; j < nz - 1 - edge; j++) { const x = cx + (i + 0.5 - (nx - 1) / 2) * wide, z = cz + (j + 0.5 - (nz - 1) / 2) * s, k = i * 31 + j * 7 + nx; if ((Math.abs(x - cx) < wide / 2 + 0.03 && Math.abs(z - cz + 0.03) < R + 0.03) || any(k + 5) < 0.2) continue; rows.push([x, 0.835 + lift + (any(k) - 0.5) * 0.012, z, turn(k, any(k + 2)), tilt * any(k + 3) * 1.2, 0.88 + any(k + 4) * 0.12]); }
      heap(kind, up, rows);
    };
    const table = (cx, cz, kinds) => {
      const w = 3.4, d = 1.7;
      bb([cx - w / 2 + 0.1, 0, cz - d / 2 + 0.1], [cx + w / 2 - 0.1, 0.5, cz + d / 2 - 0.1], M('#7a5a36')); bb([cx - w / 2, 0.5, cz - d / 2], [cx + w / 2, 0.8, cz + d / 2], WOOD, 1);
      for (const [a, b] of [[[cx - w / 2, 0.8, cz - d / 2], [cx + w / 2, 0.98, cz - d / 2 + 0.05]], [[cx - w / 2, 0.8, cz + d / 2 - 0.05], [cx + w / 2, 0.98, cz + d / 2]], [[cx - w / 2, 0.8, cz - d / 2 + 0.05], [cx - w / 2 + 0.05, 0.98, cz + d / 2 - 0.05]], [[cx + w / 2 - 0.05, 0.8, cz - d / 2 + 0.05], [cx + w / 2, 0.98, cz + d / 2 - 0.05]], [[cx - 0.025, 0.8, cz - d / 2 + 0.05], [cx + 0.025, 0.98, cz + d / 2 - 0.05]]]) bb(a, b, WOOD, 1);
      bb([cx - w / 2 + 0.05, 0.8, cz - d / 2 + 0.05], [cx + w / 2 - 0.05, 0.835, cz + d / 2 - 0.05], M('#3f6b46'));
      solid([cx - w / 2, 0, cz - d / 2], [cx + w / 2, 1.6, cz + d / 2]); // too high to hop onto: nobody walks on the fruit
      kinds.forEach((k, i) => {
        const x = cx + (i ? 0.85 : -0.85); fruit(k, x, cz, 1.6, 1.56);
        const t = pic(0.5, 0.3, (c, tw, th, o) => X.drawSign(c, tw, th, { text: o?.price ?? '$ ?', sub: k.toUpperCase(), bg: '#2b3a31', edge: '#a97b4a', fg: '#f0e7cc' }), [x, 1.42, cz], [0, 0, 0], 256); t.userData.keep = true;
        if (!(k in D.PRODUCE_PRICE)) t.userData.tex.userData.redraw({ price: { apple: '$0.40', orange: '$0.50', potato: '$0.25', pepper: '$0.75', onion: '$0.30' }[k] }); else (m.produce ??= {})[k] = t;
        bb([x - 0.26, 1.26, cz - 0.02], [x + 0.26, 1.58, cz - 0.006], WOOD, 1); cyl(0.012, 0.5, STEEL, [x, 1.05, cz - 0.03], undefined, 8);
      });
    };
    table(-28.4, -7, ['apple', 'orange']); table(-23.6, -7, ['potato', 'onion']); table(-28.4, -3, ['corn', 'tomato']); table(-23.6, -3, ['peach', 'lemon']);
    table(-28.4, 1, ['melon', 'pepper']); table(-23.6, 1, ['apple', 'potato']); table(-28.4, 12.4, ['onion', 'orange']); table(-23.6, 12.4, ['pepper', 'tomato']);
    // the greens along the wall
    bb([-32, 0, -9], [-31.1, 0.55, 14], M('#7a5a36')); bb([-32, 0.55, -9], [-31.05, 0.72, 14], GREENM); bb([-31.95, 0.72, -8.94], [-31.54, 0.885, 13.94], GREENM); bb([-32, 1.9, -9], [-31.2, 2.1, 14], GREENM); bb([-32, 0.72, -8.98], [-31.94, 1.9, 13.98], M('#a9b5a4')); for (const z of [-9, 13.94]) bb([-32, 0.72, z], [-31.2, 1.9, z + 0.06], GREENM);
    solid([-32, 0, -9], [-31.05, 2.1, 14]);
    { const heads = ['lettuce', 'broccoli', 'cabbage', 'cauliflower', 'redCabbage', 'pumpkin'], rows = heads.map(() => []); for (let i = 0; i < 46; i++) for (let j = 0; j < 2; j++) rows[Math.floor(i / 5) % 6].push([-31.72 + j * 0.36, j ? 0.722 : 0.887, -8.72 + i * 0.49, i * 2.1 + j, 0.05, 0.88 + 0.12 * any(i * 2 + j), 0.96 + 0.08 * any(i + j * 50)]); heads.forEach((k, n) => heap(k, 0.15, rows[n])); }
    // sacks of potatoes by the path (a fine place for a nap), and the label printer
    let POTATO = null;
    for (const [px, z, y] of [[-29.6, 8, 0.16], [-29.6, 9.2, 0.16], [-29.5, 8.6, 0.44]]) { POTATO ??= M('#ffffff', { map: tex(384, 576, (c, w, h) => drawSack(c, w, h, { lines: [['TUTTLE\'S', 0.27, 0.06], ['POTATOES', 0.43, 0.115], ['HILLTOP FARM', 0.57, 0.05], ['50 LB', 0.7, 0.085]] })), side: THREE.DoubleSide }); bake(sack(0.7, 0.33, 1.1, z), POTATO, [px, y - 0.155, z], [0, S + (y > 0.3 ? 0.06 : z < 8.5 ? -0.03 : 0.02), 0]); } solid([-29.95, 0, 7.5], [-29.25, 0.58, 9.72]);
    const [px, py, pz] = D.PRICE_BOARD;
    bb([px - 0.4, 0, pz - 0.3], [px + 0.4, 0.95, pz + 0.3], WOOD, 1); bake(new RoundedBoxGeometry(0.56, 0.3, 0.4, 3, 0.04), OFFWHITE, [px, 1.1, pz]); bake(new RoundedBoxGeometry(0.34, 0.12, 0.3, 3, 0.03), DARK, [px, 1.3, pz]); solid([px - 0.4, 0, pz - 0.3], [px + 0.4, 1.36, pz + 0.3]);
    pic(0.44, 0.16, (c, w, h) => X.drawSign(c, w, h, { text: 'LABELS', bg: '#1b2a22', fg: '#8fe0a8' }), [px, 1.1, pz + 0.204], [0, 0, 0], 256); pic(0.44, 0.16, (c, w, h) => X.drawSign(c, w, h, { text: 'LABELS', bg: '#1b2a22', fg: '#8fe0a8' }), [px, 1.1, pz - 0.204], [0, S, 0], 256);
    hit([px - 0.42, 0.9, pz - 0.33], [px + 0.42, 1.42, pz + 0.33], 'price-board');
    bb([-32, 2.97, -0.48], [-31.948, 3.83, 4.48], GREENM); pic(5, 0.9, (c, w, h) => X.drawSign(c, w, h, { text: 'FRESH PRODUCE', sub: 'PICKED THIS MORNING, PRICED IN 1964' }), [-31.94, 3.4, 2], [0, S / 2, 0], 768);
  }

  // ---------- The checkouts ----------
  for (const n of D.LANES) {
    const lx = D.laneX(n), z0 = 9.4, z1 = 13.4;
    bb([lx - 0.45, 0, z0], [lx + 0.45, 0.1, z1], DARK); bb([lx - 0.45, 0.1, z0], [lx + 0.45, 0.84, z1], OFFWHITE); bb([lx - 0.457, 0.5, z0 - 0.007], [lx + 0.457, 0.62, z1 + 0.007], GREENM); bb([lx - 0.5, 0.84, z0 - 0.05], [lx + 0.5, 0.9, z1 + 0.05], STEEL);
    bb([lx - 0.36, 0.9, z0 + 0.1], [lx + 0.36, 0.912, 12.05], BLACK); solid([lx - 0.5, 0, z0 - 0.05], [lx + 0.5, 0.9, z1 + 0.05]);
    // a register: a screen that swivels toward the cashier (the +x side), a keypad, the till drawer
    const [rx, , rz] = D.registerAt(n);
    bake(new RoundedBoxGeometry(0.5, 0.2, 0.5, 3, 0.03), DARK, [rx, 1.0, rz]); cyl(0.03, 0.2, DARK, [rx - 0.05, 1.18, rz], undefined, 12); bake(new RoundedBoxGeometry(0.07, 0.36, 0.5, 3, 0.025), DARK, [rx - 0.05, 1.42, rz]);
    solid([rx - 0.26, 0.9, rz - 0.26], [rx + 0.26, 1.6, rz + 0.26], { ground: false });
    const scr = pic(0.44, 0.3, (c, w, h, d) => { c.fillStyle = '#16271d'; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = d?.hot ? '#f5c93a' : '#7fce98'; const l = d?.lines ?? ['LANE ' + n, 'CLOSED']; l.forEach((q, i) => { c.font = `700 ${h * Math.min(0.24, 0.8 / l.length)}px 'Courier Prime', monospace`; c.fillText(q, w / 2, h * ((i + 0.5) / l.length), w * 0.94); }); }, [rx - 0.011, 1.42, rz], [0, S / 2, 0], 384); scr.userData.keep = true;
    for (let i = 0; i < 9; i++) bb([rx + 0.03 + (i % 3) * 0.06, 1.1, rz - 0.1 + Math.floor(i / 3) * 0.07], [rx + 0.075 + (i % 3) * 0.06, 1.112, rz - 0.05 + Math.floor(i / 3) * 0.07], OFFWHITE);
    hit([rx - 0.28, 0.92, rz - 0.29], [rx + 0.29, 1.66, rz + 0.29], 'register', { lane: n });
    // the old receipt, taped to the end of the counter
    const rc = pic(0.26, 0.4, (c, w, h) => { const q = D.RECEIPTS[n - 1]; X.drawReceipt(c, w, h, ['TUTTLE\'S', 'CORNER SHOP', '', ...q.lines.flat(), '', `TOTAL ${D.money(q.total)}`], { size: 0.075 }); }, [lx + 0.506, 0.63, 12.7], [0, S / 2, 0], 256); rc.visible = false; m.receipts[n] = rc; tag(rc, 'receipt', { n });
    // the lane light on its pole
    cyl(0.022, 1.4, STEEL, [lx - 0.36, 1.6, z1 - 0.12], undefined, 12); solid([lx - 0.4, 0.9, z1 - 0.16], [lx - 0.32, 2.3, z1 - 0.08], { ground: false });
    const lamp = mesh(new RoundedBoxGeometry(0.36, 0.36, 0.2, 3, 0.05), new THREE.MeshStandardMaterial({ color: '#8f8b7c', emissive: '#e0b43a', emissiveIntensity: 0, roughness: 0.9 }), [lx - 0.36, 2.44, z1 - 0.12]);
    for (const s of [1, -1]) { const o = pic(0.24, 0.24, (c, w, h) => { c.fillStyle = '#efe9d6'; c.fillRect(0, 0, w, h); c.fillStyle = X.INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 ${h * 0.8}px Rubik, sans-serif`; c.fillText(String(n), w / 2, h * 0.55); }, [lx - 0.36, 2.44, z1 - 0.12 + s * 0.104], [0, s > 0 ? 0 : S, 0], 96); void o; }
    m.lanes[n] = { screen: scr, lamp };
    // gum and candy at the front of each lane
    bb([lx - 0.4, 0, 8.86], [lx + 0.4, 0.9, 9.3], M('#8f8b7c')); solid([lx - 0.4, 0, 8.86], [lx + 0.4, 1.0, 9.3]); for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++) bb([lx - 0.37 + i * 0.125, 0.55 + k * 0.42 - (k ? 0.07 : 0), 8.8 + k * 0.1], [lx - 0.27 + i * 0.125, 0.66 + k * 0.36, 8.86 + k * 0.14], M(['#d8442f', '#e3b23c', '#3b7fb5', '#4fa06a', '#8a5aa5'][(i + k + n) % 5]));
  }
  { // the rush bell
    const [bx, by, bz] = D.BELL;
    bb([bx - 0.2, 0, bz - 0.2], [bx + 0.2, 0.08, bz + 0.2], DARK); bb([bx - 0.13, 0.08, bz - 0.13], [bx + 0.13, by - 0.16, bz + 0.13], RED); bake(new RoundedBoxGeometry(0.42, 0.08, 0.42, 3, 0.03), OFFWHITE, [bx, by - 0.12, bz]); solid([bx - 0.21, 0, bz - 0.21], [bx + 0.21, by - 0.08, bz + 0.21]);
    m.bell = mesh(new THREE.SphereGeometry(0.14, 28, 14, 0, S * 2, 0, S / 2), M('#c9a13c', { roughness: 0.5, metalness: 0.25 }), [bx, by - 0.07, bz]); mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 12), DARK, [0, 0.155, 0], m.bell); mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.015, 28), DARK, [0, -0.004, 0], m.bell);
    hit([bx - 0.22, by - 0.18, bz - 0.22], [bx + 0.22, by + 0.16, bz + 0.22], 'bell');
  }

  // ---------- The service desk ----------
  {
    const { x0, x1, z } = D.DESK;
    bb([x0, 0, z - 0.4], [x1, 0.1, z + 0.4], DARK); bb([x0, 0.1, z - 0.4], [x1, 0.94, z + 0.4], GREENM); bb([x0 - 0.05, 0.94, z - 0.46], [x1 + 0.05, 1.0, z + 0.46], OFFWHITE); solid([x0 - 0.05, 0, z - 0.46], [x1 + 0.05, 1.0, z + 0.46]);
    for (const s of [1, -1]) pic(5, 0.5, (c, w, h) => X.drawSign(c, w, h, { text: 'CUSTOMER SERVICE' }), [22.5, 0.52, z + s * 0.406], [0, s > 0 ? 0 : S, 0], 900);
    const device = (at, w, h, d, draw, id, px = 384) => { const [ax, , az] = at; bake(new RoundedBoxGeometry(w, h, d, 3, 0.03), DARK, [ax, 1.0 + h / 2, az]); solid([ax - w / 2, 1, az - d / 2], [ax + w / 2, 1 + h, az + d / 2], { ground: false }); const out = [1, -1].map((s) => { const o = pic(w - 0.08, h - 0.08, draw, [ax, 1.0 + h / 2, az + s * (d / 2 + 0.006)], [0, s > 0 ? 0 : S, 0], px); o.userData.keep = true; return o; }); hit([ax - w / 2 - 0.02, 1, az - d / 2 - 0.03], [ax + w / 2 + 0.02, 1 + h + 0.03, az + d / 2 + 0.03], id); return out; };
    const screen = (lines) => (c, w, h, o) => { c.fillStyle = '#16271d'; c.fillRect(0, 0, w, h); c.fillStyle = o?.on ? '#8fe0a8' : '#cfa648'; c.textAlign = 'center'; c.textBaseline = 'middle'; const l = o?.lines ?? lines; c.font = `700 ${h * 0.16}px 'Courier Prime', monospace`; l.forEach((q, i) => c.fillText(q, w / 2, h * ((i + 0.5) / l.length), w * 0.92)); };
    m.signDesk = device(D.SIGN_BOARD, 1.1, 0.5, 0.3, screen(['SIGN WINCH', '8 AISLES', '10 CARDS']), 'sign-board'); m.finder = device(D.FINDER, 0.8, 0.6, 0.26, screen(['PRODUCT', 'FINDER', 'OFF']), 'finder'); m.scanner = device(D.SCANNER, 0.9, 0.55, 0.3, screen(['MARGE', 'SCANNING', 'DESK']), 'scanner');
    const [ax, , az] = D.BINDER; const bn = add(new THREE.Group()); bn.position.set(ax, 1.0, az); mesh(new RoundedBoxGeometry(0.5, 0.09, 0.4, 3, 0.02), RED, [0, 0.046, 0], bn, [0, 0.25, 0]); pic(0.42, 0.3, (c, w, h) => X.drawPoster(c, w, h, { title: 'OPENING DAY', lines: ['Gus\'s binder'], bg: '#efe9d6' }), [0, 0.0935, 0], [-S / 2, 0, 0.25], 256, bn); hit([-0.34, 0, -0.3], [0.34, 0.16, 0.3], 'binder', {}, bn);
    pic(4.4, 0.9, (c, w, h) => X.drawSign(c, w, h, { text: 'SERVICE DESK', sub: 'HOW CAN WE HELP?' }), [22.5, 3.6, z + 0.036], [0, 0, 0], 768); pic(4.4, 0.9, (c, w, h) => X.drawSign(c, w, h, { text: 'SERVICE DESK', sub: 'HOW CAN WE HELP?' }), [22.5, 3.6, z - 0.036], [0, S, 0], 768); bb([20.27, 3.12, z - 0.03], [24.73, 4.08, z + 0.03], KICK); solid([20.27, 3.12, z - 0.04], [24.73, 4.08, z + 0.04], { ground: false }).userData.blocksAim = false; for (const s of [-1, 1]) cyl(0.012, SHOP.h - 4.08, STEEL, [22.5 + s * 1.9, (SHOP.h + 4.08) / 2, z], undefined, 6);
  }

  // ---------- The front of the store ----------
  m.board = pic(6.6, 1.75, (c, w, h, o) => X.drawBoard(c, w, h, o ?? {}), [11, 4.35, 19.93], [0, S, 0], 1536); m.board.userData.keep = true; bb([7.62, 3.42, 19.94], [14.38, 5.28, 19.99], KICK);
  {
    // the grand opening: a balloon arch round the doors, bunting along the windows
    const BAL = ['#c9483c', '#e0b93f', '#3f9a62', '#4a86b5', '#e6e0d0'].map((c) => M(c, { roughness: 0.6 }));
    // up one side, over the top, down the other, at even steps
    const arch = (d) => { const leg = 2.1, R = 2.35, top = 1.15, over = 5.6; if (d < leg) return [11 - R, 0.2 + d]; if (d > leg + over) return [11 + R, 0.2 + leg - (d - leg - over)]; const an = ((d - leg) / over) * S; return [11 - Math.cos(an) * R, 0.2 + leg + Math.sin(an) * top]; };
    for (let i = 0; i <= 34; i++) { const [bx, by] = arch(i * 9.8 / 34), k = i % 5; ball(0.2, BAL[k], [bx + (i % 2 ? 0.09 : -0.09), by, 19.62], [1, 1.12, 1], 18); ball(0.15, BAL[(k + 2) % 5], [bx + (i % 2 ? -0.13 : 0.13), by + 0.1, 19.5], [1, 1.12, 1], 16); }
    solid([8.4, 0, 19.3], [9.02, 2.2, 19.95]); solid([12.98, 0, 19.3], [13.6, 2.2, 19.95]);
    const tri = new THREE.Shape([new THREE.Vector2(-0.14, 0), new THREE.Vector2(0.14, 0), new THREE.Vector2(0, -0.3)]);
    for (const [a, b] of [[-31, 7.2], [14.8, 31]]) { const n = Math.floor((b - a) / 0.42); for (let i = 0; i < n; i++) { const o = mesh(new THREE.ShapeGeometry(tri), BAL[i % 4], [a + (i + 0.5) * 0.42, 3.32 - 0.1 * Math.abs(Math.sin(i * 0.39)), 19.9], root, [0, S, 0]); if (i) line([a + (i - 0.5) * 0.42, 3.32 - 0.1 * Math.abs(Math.sin((i - 1) * 0.39)), 19.9], [a + (i + 0.5) * 0.42, 3.32 - 0.1 * Math.abs(Math.sin(i * 0.39)), 19.9], 0.006, OFFWHITE); if (i % 8 === 0) line([a + (i + 0.5) * 0.42, 3.3, 19.9], [a + (i + 0.5) * 0.42, 3.5, 20.0], 0.005, OFFWHITE); } }
    // the peach stand
    const [hx, hy, hz] = D.STAND;
    bb([hx - 1.05, 0, hz - 0.45], [hx + 1.05, 0.12, hz + 0.45], DARK); bb([hx - 1.05, 0.12, hz - 0.45], [hx + 1.05, hy - 0.05, hz + 0.45], WOOD, 1); bb([hx - 1.1, hy - 0.05, hz - 0.5], [hx + 1.1, hy, hz + 0.5], OFFWHITE); solid([hx - 1.1, 0, hz - 0.5], [hx + 1.1, hy, hz + 0.5]); keepOff([hx - 1.1, hy, hz - 0.5], [hx + 1.1, 1.6, hz + 0.5]);
    D.TINS.forEach((t, i) => { const [tx, ty, tz] = D.tinAt(i), s = t.size === 'big' ? 1.35 : 1, g = add(new THREE.Group()); g.position.set(tx, ty, tz); const o = mesh(new THREE.CylinderGeometry(0.085 * s, 0.085 * s, 0.2 * s, 32), M('#ffffff', { map: tex(1024, 380, (c, w, h) => X.drawTin(c, w, h, t)), roughness: 0.75 }), [0, 0.1 * s, 0], g); o.rotation.y = -S / 2; mesh(new THREE.CylinderGeometry(0.081 * s, 0.081 * s, 0.206 * s, 32), M('#a2a7a6', { roughness: 0.55 }), [0, 0.1 * s, 0], g); hit([-0.14, 0, -0.14], [0.14, 0.3, 0.14], 'tin', { tin: t.id }, g); m.tins[t.id] = g; });
    pic(1.7, 0.36, (c, w, h) => X.drawSign(c, w, h, { text: 'PEACHES · A TUTTLE FAVORITE', bg: '#c9772e', edge: '#8a4b1a' }), [hx, 0.46, hz + 0.456], [0, 0, 0], 640); pic(1.7, 0.36, (c, w, h) => X.drawSign(c, w, h, { text: 'PEACHES · A TUTTLE FAVORITE', bg: '#c9772e', edge: '#8a4b1a' }), [hx, 0.46, hz - 0.456], [0, S, 0], 640);
    // shopping carts, nested in their bay
    const cart = (cx, cz, mat) => { // facing +x
      for (const s of [-1, 1]) { bake(boxGeo(0.86, 0.34, 0.025), mat, [cx, 0.72, cz + s * 0.25]); bb([cx - 0.42, 0.2, cz + s * 0.24 - 0.02], [cx + 0.4, 0.24, cz + s * 0.24 + 0.02], STEEL); for (const w of [-0.36, 0.34]) { cyl(0.065, 0.035, BLACK, [cx + w, 0.066, cz + s * 0.24], [S / 2, 0, 0], 18); bb([cx + w - 0.02, 0.12, cz + s * 0.24 - 0.02], [cx + w + 0.02, 0.22, cz + s * 0.24 + 0.02], STEEL); } bake(boxGeo(0.03, 0.72, 0.03), STEEL, [cx - 0.44, 0.58, cz + s * 0.24], [0, 0, 0.12]); }
      bb([cx - 0.43, 0.54, cz - 0.24], [cx + 0.43, 0.565, cz + 0.24], mat); bb([cx + 0.41, 0.565, cz - 0.24], [cx + 0.435, 0.88, cz + 0.24], mat); cyl(0.022, 0.54, RED, [cx - 0.5, 0.97, cz], [S / 2, 0, 0], 14);
    };
    for (let q = 0; q < 3; q++) { for (let i = 0; i < 6; i++) cart(27.2 + i * 0.62, 16.9 + q * 0.95, [GREENM, STEEL][(q + 1) % 2]); }
    solid([26.62, 0, 16.55], [30.8, 1.02, 19.2]);
    for (const z of [16.4, 19.35]) { bb([26.4, 0.5, z - 0.025], [31.6, 0.55, z + 0.025], STEEL); bb([26.4, 0.95, z - 0.025], [31.6, 1.0, z + 0.025], STEEL); for (const px of [26.42, 29, 31.58]) bb([px - 0.025, 0, z - 0.025], [px + 0.025, 1.0, z + 0.025], STEEL); solid([26.4, 0, z - 0.04], [31.6, 1.0, z + 0.04]); }
    // the ten-cent rocket ride
    const [kx, kz] = [16.6, 17.4]; bb([kx - 0.75, 0, kz - 0.5], [kx + 0.75, 0.24, kz + 0.5], BLUE); cyl(0.09, 0.5, DARK, [kx, 0.46, kz]);
    const rk = add(new THREE.Group()); rk.position.set(kx, 0.92, kz); m.rocket = rk; const nose = new THREE.LatheGeometry([[0, -0.72], [0.2, -0.7], [0.3, -0.4], [0.33, 0], [0.28, 0.35], [0.15, 0.65], [0, 0.8]].map(([a, b]) => new THREE.Vector2(a, b)), 32); mesh(nose, OFFWHITE, [0, 0, 0], rk, [0, 0, -S / 2 + 0.25]); for (const an of [0, S * 2 / 3, S * 4 / 3]) { const f = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.38, 0), new THREE.Vector2(0.05, 0.34), new THREE.Vector2(-0.1, 0.34)]); const o = mesh(new THREE.ExtrudeGeometry(f, { depth: 0.04, bevelEnabled: false }), RED, [0, 0, 0], rk); const pivot = add(new THREE.Group(), rk); pivot.rotation.set(0, 0, 0.25); const spin = add(new THREE.Group(), pivot); spin.rotation.x = an; o.removeFromParent(); o.position.set(-0.66, 0.2, -0.02); spin.add(o); }
    mesh(new THREE.TorusGeometry(0.3, 0.04, 10, 32), RED, [0.28, 0.072, 0], rk, [0, S / 2, 0.25]); mesh(new THREE.SphereGeometry(0.13, 20, 12), M('#6f9fb5', { roughness: 0.5 }), [0.05, 0.28, 0], rk); solid([kx - 0.8, 0, kz - 0.5], [kx + 0.85, 1.35, kz + 0.5]); hit([kx - 0.85, 0.3, kz - 0.53], [kx + 0.9, 1.4, kz + 0.53], 'fun', { what: 'rocket' });
    // gumball machines
    for (let i = 0; i < 3; i++) { const gx = 2.2 + i * 0.5, gz = 19.4, c = [RED, YEL, BLUE][i]; cyl(0.16, 0.06, DARK, [gx, 0.03, gz]); cyl(0.045, 0.66, DARK, [gx, 0.38, gz], undefined, 14); cyl(0.17, 0.22, c, [gx, 0.8, gz], undefined, 28, 0.15); for (let k = 0; k < 22; k++) { const y = 0.96 + Math.floor(k / 8) * 0.075, an = k * 2.4, q = 0.12 - Math.floor(k / 8) * 0.012; ball(0.045, M(['#d8442f', '#e3b23c', '#3b7fb5', '#4fa06a', '#c25a86'][k % 5]), [gx + Math.cos(an) * q, y, gz + Math.sin(an) * q], undefined, 10); } const gl = mesh(new THREE.SphereGeometry(0.175, 24, 16), GLASS, [gx, 1.05, gz]); gl.raycast = () => {}; gl.userData.keep = true; cyl(0.09, 0.05, c, [gx, 1.235, gz], undefined, 22); } solid([2.0, 0, 19.2], [3.4, 1.28, 19.6]); hit([1.98, 0.6, 19.17], [3.42, 1.3, 19.62], 'fun', { what: 'gumball' });
    // flowers, a bench, ice, leaflets
    for (let i = 0; i < 4; i++) { const fx = -19.4 + i * 0.9; cyl(0.24, 0.44, [GREENM, BLUE, RED, YEL][i], [fx, 0.22, 18.9], undefined, 26, 0.28); for (let k = 0; k < 11; k++) { const an = k * 2.4, q = 0.05 + (k % 4) * 0.055, px = fx + Math.cos(an) * q, pz = 18.9 + Math.sin(an) * q, y = 0.78 + (k % 3) * 0.08; cyl(0.008, y - 0.4, M('#4f8f45'), [px, (y + 0.4) / 2, pz], undefined, 6); ball(0.075, M(['#d9708f', '#e0b93f', '#d8674a', '#a98bc4'][(i + (k % 2)) % 4]), [px, y, pz], [1, 0.7, 1], 12); ball(0.03, YEL, [px, y + 0.045, pz], undefined, 8); } } solid([-19.7, 0, 18.58], [-16.38, 1.0, 19.22]);
    for (const bx of [-10, -3]) { for (const s of [-1, 1]) bb([bx + s * 0.8 - 0.04, 0, 18.9], [bx + s * 0.8 + 0.04, 0.44, 19.4], DARK); for (let k = 0; k < 4; k++) bb([bx - 1, 0.44, 18.86 + k * 0.145], [bx + 1, 0.485, 18.98 + k * 0.145], PALE, 1); solid([bx - 1, 0, 18.86], [bx + 1, 0.485, 19.42]); }
    bb([19.6, 0, 18.9], [22.4, 0.12, 19.8], DARK); bb([19.6, 0.12, 18.9], [22.4, 1.7, 19.8], M('#b8c9ce')); solid([19.6, 0, 18.9], [22.4, 1.7, 19.8]); pic(2.4, 1.0, (c, w, h) => X.drawSign(c, w, h, { text: 'ICE', sub: 'YOU WILL WANT SOME', bg: '#3b7fb5', edge: '#255a86' }), [21, 0.95, 18.89], [0, S, 0], 512);
    for (const [px, t, l] of [[-26, 'WELCOME', ['TUTTLE\'S MEGAMART', 'SINCE 1964', '(THE BIG ONE', 'SINCE TODAY)']], [-8, 'JULY SPECIALS', ['MELONS', 'LEMONADE', 'BEACH BALLS', 'MORE MELONS']]]) pic(2.2, 1.2, (c, w, h) => X.drawPoster(c, w, h, { title: t, lines: l }), [px, 4.23, 19.985], [0, S, 0], 640);
  }

  // ---------- The break room ----------
  {
    const { x0, z0 } = BREAK;
    const tableAt = (cx, cz) => { bake(new THREE.CylinderGeometry(0.75, 0.75, 0.05, 40), PALE, [cx, 0.755, cz]); cyl(0.05, 0.72, STEEL, [cx, 0.37, cz]); cyl(0.32, 0.03, DARK, [cx, 0.015, cz], undefined, 28); for (const [a, b] of [[0.74, 0.38], [0.38, 0.74], [0.6, 0.6]]) solid([cx - a, 0, cz - b], [cx + a, 0.78, cz + b], { ground: a === 0.6 }); for (let i = 0; i < 4; i++) { const an = i * S / 2 + S / 4, px = cx + Math.cos(an) * 1.12, pz = cz + Math.sin(an) * 1.12, ry = -an - S / 2; bake(new RoundedBoxGeometry(0.42, 0.05, 0.42, 3, 0.02), [RED, YEL, BLUE, GREENM][i], [px, 0.45, pz], [0, ry, 0]); bake(new RoundedBoxGeometry(0.42, 0.49, 0.05, 3, 0.02), [RED, YEL, BLUE, GREENM][i], [px + Math.cos(an) * 0.2, 0.685, pz + Math.sin(an) * 0.2], [0, ry, 0]); cyl(0.03, 0.42, STEEL, [px, 0.22, pz], undefined, 12); cyl(0.19, 0.025, DARK, [px, 0.013, pz], undefined, 22); solid([px - 0.25, 0, pz - 0.25], [px + 0.25, 0.92, pz + 0.25]); } for (const [a, b] of [[0.2, 0.15], [-0.25, -0.1]]) cyl(0.045, 0.1, OFFWHITE, [cx + a, 0.83, cz + b], undefined, 18); };
    tableAt(-17.6, -24.2); tableAt(-9, -26.8);
    // a coffee maker facing west: a warming plate, the tank behind it, the head on top and the jug between
    const coffee = (x, y, z) => {
      const BREW = M('#4a2a16', { roughness: 0.5 }), JUG = M('#8fa9ad', { roughness: 0.4 });
      bake(new RoundedBoxGeometry(0.36, 0.05, 0.3, 3, 0.015), DARK, [x - 0.02, y + 0.025, z]); cyl(0.095, 0.012, STEEL, [x - 0.1, y + 0.054, z], undefined, 28);
      bake(new RoundedBoxGeometry(0.15, 0.4, 0.3, 3, 0.02), DARK, [x + 0.085, y + 0.22, z]); bake(new RoundedBoxGeometry(0.36, 0.12, 0.3, 3, 0.02), DARK, [x - 0.02, y + 0.39, z]);
      bb([x - 0.204, y + 0.36, z - 0.12], [x - 0.196, y + 0.42, z + 0.12], STEEL); cyl(0.055, 0.05, DARK, [x - 0.1, y + 0.315, z], undefined, 24, 0.07);
      const lathe = (pts, mat) => bake(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), 28), mat, [x - 0.1, y + 0.06, z]);
      lathe([[0, 0], [0.07, 0], [0.09, 0.03], [0.092, 0.07], [0.084, 0.1]], BREW); lathe([[0.084, 0.1], [0.066, 0.15], [0.058, 0.18]], JUG); lathe([[0.062, 0.176], [0.064, 0.206], [0.03, 0.218], [0, 0.22]], DARK);
      bake(bow(0.052, 0.011, 8, 20, S), DARK, [x - 0.176, y + 0.155, z + 0.03], [0, S / 2 + 0.38, S / 2]);
      bb([x - 0.203, y + 0.014, z + 0.07], [x - 0.196, y + 0.036, z + 0.1], RED);
    };
    // lockers, a sofa, a vending machine, a counter with the coffee
    for (let i = 0; i < 8; i++) { bb([x0, 0, z0 + 0.6 + i * 0.5], [x0 + 0.5, 2, z0 + 1.08 + i * 0.5], [GREENM, OFFWHITE][i % 2]); bb([x0 + 0.5, 1.6, z0 + 0.7 + i * 0.5], [x0 + 0.508, 1.72, z0 + 0.95 + i * 0.5], DARK); bb([x0 + 0.5, 0.95, z0 + 0.95 + i * 0.5], [x0 + 0.53, 1.15, z0 + 0.99 + i * 0.5], STEEL); } solid([x0, 0, z0 + 0.6], [x0 + 0.53, 2, z0 + 4.6]);
    const SOFA = M('#6f8a78', { roughness: 1 }); bake(new RoundedBoxGeometry(2.4, 0.42, 0.95, 5, 0.1), SOFA, [-13.4, 0.24, z0 + 0.55]); for (const s of [-1.1, 1.02]) for (const q of [0.16, 0.86]) bb([-13.4 + s, 0, z0 + q], [-13.32 + s, 0.1, z0 + q + 0.08], DARK); bake(new RoundedBoxGeometry(2.4, 0.62, 0.3, 5, 0.1), SOFA, [-13.4, 0.66, z0 + 0.2]); for (const s of [-1, 1]) bake(new RoundedBoxGeometry(0.28, 0.66, 0.95, 5, 0.1), SOFA, [-13.4 + s * 1.2, 0.35, z0 + 0.55]); solid([-14.76, 0, z0], [-12.04, 0.94, z0 + 1.03]);
    bake(new RoundedBoxGeometry(1.0, 2.0, 0.85, 3, 0.04), RED, [-9.6, 1.0, z0 + 0.47]); solid([-10.1, 0, z0], [-9.1, 2, z0 + 0.9]); pic(0.62, 1.3, (c, w, h) => X.drawFreezer(c, w, h, 21), [-9.72, 1.16, z0 + 0.902], [0, 0, 0], 256); bb([-9.33, 1.0, z0 + 0.895], [-9.17, 1.5, z0 + 0.905], DARK);
    bb([-7, 0, -25.4], [-6, 0.9, -21], OFFWHITE); bb([-7.04, 0.9, -25.44], [-6, 0.95, -20.96], PALE, 1); solid([-7.04, 0, -25.44], [-6, 0.95, -20.96]); coffee(-6.42, 0.95, -22); solid([-6.68, 0.95, -22.18], [-6.24, 1.41, -21.82], { ground: false }); for (let i = 0; i < 4; i++) { const mx = -6.4 - (i % 2) * 0.14, mz = -23 - i * 0.12, c = [RED, YEL, BLUE, GREENM][i], ry = [0.6, 2.4, -0.5, 1.7][i]; bake(new THREE.LatheGeometry([[0, 0], [0.036, 0], [0.041, 0.01], [0.042, 0.1], [0.037, 0.1], [0.036, 0.02], [0, 0.018]].map(([a, b]) => new THREE.Vector2(a, b)), 28), c, [mx, 0.95, mz]); bake(bow(0.026, 0.006, 8, 18, S), c, [mx + Math.sin(ry) * 0.04, 1.0, mz + Math.cos(ry) * 0.04], [0, ry - S / 2, -S / 2]); }
    const rd = [-6.45, 0.95, -24.4]; bake(new RoundedBoxGeometry(0.24, 0.24, 0.5, 3, 0.04), BLUE, [rd[0], rd[1] + 0.12, rd[2]]); for (const s of [-1, 1]) bake(new THREE.CylinderGeometry(0.08, 0.08, 0.012, 22), DARK, [rd[0] - 0.125, rd[1] + 0.12, rd[2] + s * 0.14], [0, 0, S / 2]); hit([rd[0] - 0.17, rd[1], rd[2] - 0.27], [rd[0] + 0.14, rd[1] + 0.28, rd[2] + 0.27], 'fun', { what: 'radio' });
    pic(2.2, 1.3, (c, w, h) => X.drawPoster(c, w, h, { title: 'NIGHT CREW', lines: ['WALT: FROZEN', 'YOU: EVERYTHING ELSE', 'THANK YOU! GUS'], bg: '#e9dcae', band: X.GREEN_D }), [-13.4, 2.2, z0 + 0.012], [0, 0, 0], 512);
  }
  { // the night crew's table tennis table, and a rug and a notice board to go with it
    const px = -15.6, pz = -21.9;
    bb([px - 1.37, 0.72, pz - 0.76], [px + 1.37, 0.76, pz + 0.76], M('#2f6b52')); for (const q of [-0.745, 0, 0.745]) bb([px - 1.36, 0.7601, pz + q - 0.01], [px + 1.36, 0.766, pz + q + 0.01], OFFWHITE); for (const q of [-1.355, 1.355]) bb([px + q - 0.01, 0.7601, pz - 0.735], [px + q + 0.01, 0.766, pz + 0.735], OFFWHITE);
    bb([px - 0.012, 0.766, pz - 0.85], [px + 0.012, 0.915, pz + 0.85], OFFWHITE); for (const sx of [-1.1, 1.1]) for (const sz of [-0.6, 0.6]) bb([px + sx - 0.03, 0, pz + sz - 0.03], [px + sx + 0.03, 0.72, pz + sz + 0.03], DARK); solid([px - 1.37, 0, pz - 0.76], [px + 1.37, 0.92, pz + 0.76]);
    for (const [q, w, c] of [[0.7, 0.35, RED], [-0.85, -0.3, BLUE]]) { bake(new THREE.CylinderGeometry(0.085, 0.085, 0.014, 26), c, [px + q, 0.774, pz + w]); bb([px + q + 0.075, 0.767, pz + w - 0.014], [px + q + 0.19, 0.785, pz + w + 0.014], WOOD); }
    pic(2.6, 1.5, (c, w, h) => X.drawPoster(c, w, h, { title: 'TABLE TENNIS', lines: ['WALT 212', 'DUKE 0', '(DUKE SAYS IT ISN\'T FAIR)'], bg: '#dfe6d8', band: X.GREEN_D }), [-6.012, 2.3, -28.2], [0, -S / 2, 0], 640);
    floor(20.6, 26, -26.4, -22.6, 0.006, M('#8a5a3f', { roughness: 1 }), 0); floor(20.85, 25.75, -26.15, -22.85, 0.012, M('#a8764f', { roughness: 1 }), 0);
    for (const gz of [-25.6, -23.4]) { bake(new RoundedBoxGeometry(0.8, 0.4, 0.8, 4, 0.08), M('#3f5a48', { roughness: 1 }), [21.6, 0.215, gz]); bake(new RoundedBoxGeometry(0.22, 0.8, 0.8, 4, 0.08), M('#3f5a48', { roughness: 1 }), [21.22, 0.54, gz]); solid([21.1, 0, gz - 0.4], [22, 0.96, gz + 0.4]); }
    pic(3.2, 1.6, (c, w, h) => X.drawPoster(c, w, h, { title: 'THE PLAN', lines: ['1. BUY A BIGGER SHOP', '2. OPEN THE BIGGER SHOP', '3. FIND THE STAPLER'], bg: '#e9dcae' }), [OFFICE.x0 + 0.012, 2.2, -25], [0, S / 2, 0], 640);
  }
  const plate = (px, text, h = 2.86) => pic(1.5, 0.3, (c, w, q) => X.drawSign(c, w, q, { text, bg: '#2b2f36', edge: X.BANANA }), [px, h, -19.985], [0, 0, 0], 384);
  plate(-13.2, 'BREAK ROOM'); plate(13.8, 'STAFF ONLY'); plate(24.9, 'MANAGER'); plate(6, 'STOCKROOM', 3.32);

  // ---------- Gus's office ----------
  {
    const { x0, x1, z0 } = OFFICE;
    bb([26.6, 0.7, -26], [29.2, 0.77, -24.8], WOOD, 1); for (const [a, b] of [[26.65, 27.15], [28.65, 29.15]]) bb([a, 0, -25.95], [b, 0.7, -24.85], WOOD, 1); solid([26.6, 0, -26], [29.2, 0.77, -24.8]);
    bake(new RoundedBoxGeometry(0.5, 0.42, 0.44, 3, 0.05), M('#c9c2ac'), [27.6, 0.982, -25.5]); solid([27.35, 0.77, -25.72], [27.85, 1.21, -25.28], { ground: false }); pic(0.36, 0.27, (c, w, h) => X.drawSign(c, w, h, { text: 'HELLO, GUS', bg: '#16271d', fg: '#8fe0a8', edge: '#16271d' }), [27.6, 1.01, -25.725], [0, S, 0], 256); bb([28.3, 0.77, -25.7], [28.7, 0.79, -25.2], OFFWHITE); cyl(0.05, 0.1, GREENM, [28.95, 0.82, -25.1], undefined, 18);
    bake(new RoundedBoxGeometry(0.56, 0.08, 0.56, 3, 0.03), SOFA2(), [27.9, 0.48, -26.7]); bake(new RoundedBoxGeometry(0.56, 0.7, 0.08, 3, 0.03), SOFA2(), [27.9, 0.88, -27.0]); bb([27.86, 0.43, -27.07], [27.94, 0.455, -26.7], DARK); bb([27.86, 0.43, -27.07], [27.94, 0.8, -27.035], DARK); cyl(0.04, 0.42, DARK, [27.9, 0.23, -26.7], undefined, 12); cyl(0.28, 0.04, DARK, [27.9, 0.02, -26.7], undefined, 24); solid([27.6, 0, -27.05], [28.2, 1.22, -26.42]);
    // Marge: a beige cabinet with blinking lamps and a receipt printer
    bake(new RoundedBoxGeometry(1.5, 2.0, 0.8, 4, 0.05), M('#cbc3aa'), [20.2, 1.0, z0 + 0.45]); solid([19.45, 0, z0], [20.95, 2, z0 + 0.86]); m.margeFace = pic(1.1, 0.5, (c, w, h) => { c.fillStyle = '#16271d'; c.fillRect(0, 0, w, h); c.fillStyle = '#8fe0a8'; for (const s of [0.34, 0.66]) { c.beginPath(); c.arc(w * s, h * 0.4, h * 0.09, 0, 7); c.fill(); } c.strokeStyle = '#8fe0a8'; c.lineWidth = h * 0.05; c.lineCap = 'round'; c.beginPath(); c.arc(w / 2, h * 0.5, h * 0.24, 0.5, 2.64); c.stroke(); }, [20.2, 1.5, z0 + 0.853], [0, 0, 0], 256);
    pic(0.9, 0.2, (c, w, h) => X.drawSign(c, w, h, { text: 'M.A.R.G.E.', bg: '#3a3f49', edge: '#3a3f49' }), [20.2, 1.08, z0 + 0.853], [0, 0, 0], 256); m.margeLamps = []; for (let i = 0; i < 12; i++) { const o = mesh(boxGeo(0.06, 0.06, 0.02), new THREE.MeshBasicMaterial({ color: '#5a4a2a' }), [19.8 + (i % 6) * 0.16, 0.7 + Math.floor(i / 6) * 0.13, z0 + 0.855]); o.userData.keep = true; m.margeLamps.push(o); } hit([19.45, 0.5, z0 + 0.88], [20.95, 1.9, z0 + 0.92], 'marge');
    for (let i = 0; i < 3; i++) { bb([x1 - 0.6, 0, -29.6 + i * 0.6], [x1, 1.3, -29.06 + i * 0.6], M('#8a927f')); for (let k = 0; k < 3; k++) bb([x1 - 0.615, 0.1 + k * 0.41, -29.56 + i * 0.6], [x1 - 0.6, 0.45 + k * 0.41, -29.1 + i * 0.6], M('#9ba38f')); } solid([x1 - 0.615, 0, -29.6], [x1, 1.3, -27.86]);
    // the first receipt, framed
    bb([23.9, 1.2, z0], [25.1, 2.5, z0 + 0.04], WOOD, 1); pic(1.02, 1.12, (c, w, h) => X.drawReceipt(c, w, h, D.RECEIPT_1964, { size: 0.072 }), [24.5, 1.85, z0 + 0.046], [0, 0, 0], 512); hit([23.9, 1.2, z0 + 0.05], [25.1, 2.5, z0 + 0.09], 'receipt-1964'); pic(1.0, 0.18, (c, w, h) => X.drawSign(c, w, h, { text: 'OUR FIRST SALE', bg: '#c9a13c', edge: '#8a6a1a', fg: '#3a2a08' }), [24.5, 2.61, z0 + 0.012], [0, 0, 0], 256);
    pic(1.9, 1.2, (c, w, h) => X.drawPoster(c, w, h, { title: 'GUS SAYS', lines: ['NOT READY? NOT OPEN.', 'READY? SMILE.'], bg: '#e9dcae', band: X.GREEN_D }), [28.6, 2.4, z0 + 0.012], [0, 0, 0], 512);
    cyl(0.2, 0.36, M('#b56a45'), [19, 0.18, -21], undefined, 24, 0.24); cyl(0.022, 1.0, M('#6b5236'), [19, 0.75, -21], undefined, 10); for (let k = 0; k < 9; k++) bake(new THREE.SphereGeometry(0.2, 14, 10), M('#4f8f45'), [19 + Math.cos(k * 2.4) * 0.14, 0.62 + k * 0.075, -21 + Math.sin(k * 2.4) * 0.14], [k, k, 0], [1, 0.4, 0.6]); solid([18.72, 0, -21.28], [19.28, 1.35, -20.72]); void x0;
  }
  function SOFA2() { return M('#3f5a48', { roughness: 1 }); }

  // ---------- The stockroom ----------
  {
    const { x0, z0 } = STOCK, gx0 = GRID.x0, gz0 = GRID.z0, span = GRID.cell * GRID.n, PAINT = M('#c9a637', { roughness: 0.95 });
    for (let i = 0; i <= GRID.n; i++) { const w = i % GRID.n ? 0.02 : 0.05; floor(gx0 + i * GRID.cell - w, gx0 + i * GRID.cell + w, gz0 - 0.05, gz0 + span + 0.05, 0.006, PAINT, 0); floor(gx0 - 0.05, gx0 + span + 0.05, gz0 + i * GRID.cell - w, gz0 + i * GRID.cell + w, 0.0085, PAINT, 0); }
    const SKIN = { grand: ['#d8d0bb', 'GRAND OPENING'], cola: ['#a93a35', 'COLA'], paper: ['#b98d5a', 'PAPER'], dogfood: ['#8a6a44', 'DOG FOOD'], water: ['#5f94ad', 'WATER'], towels: ['#7f9a72', 'TOWELS'] };
    D.PALLETS.forEach(([v, , , n, what], i) => {
      const g = add(new THREE.Group()), L = n * GRID.cell - 0.12, W = GRID.cell - 0.12, [lx, lz] = v ? [W, L] : [L, W], [col, name] = SKIN[what], H = D.PALLET_H;
      for (const s of [-1, 0, 1]) mesh(boxGeo(v ? 0.12 : lx, 0.09, v ? lz : 0.12), KRAFT, [v ? s * (lx / 2 - 0.08) : 0, 0.05, v ? 0 : s * (lz / 2 - 0.08)], g); mesh(boxGeo(lx, 0.035, lz), KRAFT, [0, 0.1125, 0], g);
      const nx = v ? 2 : n * 2, nz = v ? n * 2 : 2, cw = lx / nx, cd = lz / nz, mat = M(col), alt = M(col, { roughness: 0.95 });
      for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) for (let k = 0; k < 2; k++) { const y = 0.13 + k * (H - 0.13) / 2, h = (H - 0.13) / 2; mesh(new RoundedBoxGeometry(cw - 0.02, h - 0.012, cd - 0.02, 2, 0.02), (a + b + k) % 2 ? mat : alt, [-lx / 2 + (a + 0.5) * cw, y + h / 2, -lz / 2 + (b + 0.5) * cd], g); }
      const label = (w, h, pos, rot) => pic(w, h, (c, tw, th) => X.drawSign(c, tw, th, { text: i ? String(i) : 'GRAND OPENING', sub: i ? name : 'JULY 6', bg: '#efe9d6', fg: X.INK, edge: i ? '#8f8b7c' : X.TOMATO }), pos, rot, 256, g);
      const lw = i ? 0.7 : 1.1; label(lw, 0.4, [0, 0.56, lz / 2 + 0.008], [0, 0, 0]); label(lw, 0.4, [0, 0.56, -lz / 2 - 0.008], [0, S, 0]); label(lw, 0.4, [lx / 2 + 0.008, 0.56, 0], [0, S / 2, 0]); label(lw, 0.4, [-lx / 2 - 0.008, 0.56, 0], [0, -S / 2, 0]); label(lw, 0.4, [0, H + (i ? 0.006 : 0.016), 0], [-S / 2, 0, 0]); // (the first one lies on its ribbon)
      if (!i) for (const [w, d] of [[0.12, lz + 0.02], [lx + 0.02, 0.12]]) for (const y of [H + 0.004]) mesh(boxGeo(w, 0.012, d), RED, [w < 0.2 ? lx / 2 - 0.35 : 0, y, w < 0.2 ? 0 : lz / 2 - 0.5], g);
      const c = solid([-lx / 2 - 0.02, 0, -lz / 2 - 0.02], [lx / 2 + 0.02, H, lz / 2 + 0.02], { parent: g }); tag(c, 'pallet', { pallet: i });
      m.pallets.push(g);
    });
    // racks along the back and the west wall, full of cartons
    const KICK2 = M('#5b4a3a');
    const rack = (a, b, za, zb) => { const alongX = b - a > zb - za; const n = Math.round((alongX ? b - a : zb - za) / 2.4); for (let i = 0; i <= n; i++) for (const q of [0, 1]) { const px = alongX ? a + 0.04 + (i / n) * (b - a - 0.08) : (q ? b - 0.04 : a + 0.04), pz = alongX ? (q ? zb - 0.04 : za + 0.04) : za + 0.04 + (i / n) * (zb - za - 0.08); bb([px - 0.04, 0, pz - 0.04], [px + 0.04, 3.4, pz + 0.04], BLUE); } for (const y of [0.18, 1.3, 2.4]) { if (alongX) for (const z of [za - 0.012, zb - 0.048]) bb([a - 0.012, y - 0.1, z], [b + 0.012, y, z + 0.06], M('#c9742e')); else for (const px of [a - 0.012, b - 0.048]) bb([px, y - 0.1, za - 0.012], [px + 0.06, y, zb + 0.012], M('#c9742e')); bb([a + 0.04, y, za + 0.04], [b - 0.04, y + 0.03, zb - 0.04], STEEL); const len = alongX ? b - a : zb - za; for (let q = 0.5; q < len - 0.4; q += 0.86) { const h = 0.5 + r() * 0.35, w = 0.74, px = alongX ? a + q : (a + b) / 2, pz = alongX ? (za + zb) / 2 : za + q; if (Math.abs((q % 2.4) - 0) < 0.2) continue; bb([px - (alongX ? w / 2 : 0.34), y + 0.03, pz - (alongX ? 0.34 : w / 2)], [px + (alongX ? w / 2 : 0.34), y + 0.03 + h, pz + (alongX ? 0.34 : w / 2)], M(['#b98d5a', '#a97c4c', '#c79f6b', '#9c7a55'][Math.floor(r() * 4)])); { /* packing tape over the top and down the front, and a label or two */ const TAPE = M('#d3b98a', { roughness: 0.5 }), top = y + 0.03 + h, k = Math.round(q * 7 + y * 5), put = (u0, u1, v0, v1, mat, out = 0.004) => (alongX ? bb([px + u0, v0, pz + 0.34], [px + u1, v1, pz + 0.34 + out], mat) : bb([px + 0.34, v0, pz + u0], [px + 0.34 + out, v1, pz + u1], mat)); if (alongX) bb([px - 0.03, top, pz - 0.34], [px + 0.03, top + 0.004, pz + 0.344], TAPE); else bb([px - 0.34, top, pz - 0.03], [px + 0.344, top + 0.004, pz + 0.03], TAPE); put(-0.03, 0.03, top - 0.13, top, TAPE); if (k % 3) { const u = k % 2 ? 0.08 : -0.3; put(u, u + 0.22, top - 0.3, top - 0.17, OFFWHITE, 0.005); for (const [n, l] of [[0, 0.16], [1, 0.1], [2, 0.13]]) put(u + 0.025, u + 0.025 + l, top - 0.21 - n * 0.032, top - 0.196 - n * 0.032, n ? KICK2 : BLACK, 0.0075); } else for (const u of [-0.24, -0.14]) { put(u - 0.008, u + 0.008, y + 0.1, y + 0.2, KICK2, 0.005); put(u - 0.03, u + 0.03, y + 0.2, y + 0.216, KICK2, 0.005); put(u - 0.016, u + 0.016, y + 0.216, y + 0.232, KICK2, 0.005); } } } } solid([a, 0, za], [b, 3.4, zb]); };
    rack(-4.4, 12.6, z0, z0 + 0.95); rack(x0, x0 + 0.95, -32, -27.2);
    // the loading dock's door, a forklift having the morning off, a trash bin
    bb([x0, 0, -26], [x0 + 0.06, 3.2, -22.4], M('#8f979a')); for (let k = 0; k < 12; k++) bb([x0 + 0.06, 0.12 + k * 0.26, -25.95], [x0 + 0.075, 0.14 + k * 0.26, -22.45], DARK); pic(1.6, 0.5, (c, w, h) => X.drawSign(c, w, h, { text: 'DOCK', bg: X.BANANA, fg: X.INK, edge: X.INK }), [x0 + 0.014, 3.6, -24.2], [0, S / 2, 0], 256);
    const [fx, fz] = [14.8, -30.6], YELL = M('#d9a02a'), rb = (w, h, d, r, mat, x, y, z, rx = 0) => bake(new RoundedBoxGeometry(w, h, d, 4, r), mat, [fx + x, y, fz + z], [rx, 0, 0]);
    rb(1.1, 0.5, 1.7, 0.08, YELL, 0, 0.56, 0); rb(1.06, 0.62, 0.56, 0.1, DARK, 0, 0.98, -0.6); rb(1.06, 0.36, 0.34, 0.07, YELL, 0, 0.92, 0.66); for (let k = 0; k < 4; k++) bb([fx - 0.32, 0.86 + k * 0.09, fz - 0.888], [fx + 0.32, 0.9 + k * 0.09, fz - 0.87], BLACK); // the body, the counterweight with its grille, and the dash
    rb(0.52, 0.12, 0.48, 0.04, BLACK, 0, 0.88, -0.02); rb(0.5, 0.5, 0.11, 0.05, BLACK, 0, 1.16, -0.29, -0.14); bake(rod([fx, 1.0, fz + 0.56], [fx, 1.27, fz + 0.4], 0.022), DARK); bake(bow(0.155, 0.017, 10, 32), BLACK, [fx, 1.28, fz + 0.394], [1.036, 0, 0]); for (const t of [S / 2, S / 2 + 2.094, S / 2 - 2.094]) { const u = Math.cos(t) * 0.15, v = Math.sin(t) * 0.15; bake(rod([fx, 1.275, fz + 0.397], [fx + u, 1.28 + v * 0.51, fz + 0.394 + v * 0.86], 0.01), BLACK); } for (const k of [0, 1]) { bake(rod([fx + 0.3 + k * 0.08, 1.06, fz + 0.6], [fx + 0.3 + k * 0.08, 1.24, fz + 0.53], 0.009), STEEL); bake(new THREE.SphereGeometry(0.022, 12, 8), k ? BLACK : M('#c2382c'), [fx + 0.3 + k * 0.08, 1.25, fz + 0.527]); }
    for (const s of [-1, 1]) { for (const [z, r] of [[-0.55, 0.22], [0.58, 0.26]]) { bake(turned([[0, -0.08], [r - 0.03, -0.08], [r, -0.05], [r, 0.05], [r - 0.03, 0.08], [r * 0.62, 0.08], [r * 0.56, 0.05], [0, 0.05]], 36), BLACK, [fx + s * 0.52, r, fz + z], [0, 0, -s * S / 2]); bake(turned([[0, 0.085], [0.05, 0.08], [0.06, 0.06], [r * 0.57, 0.052]].reverse(), 28), YELL, [fx + s * 0.52, r, fz + z], [0, 0, -s * S / 2]); }
      for (const z of [-0.7, 0.72]) bb([fx + s * 0.48 - 0.03, 0.75, fz + z - 0.03], [fx + s * 0.48 + 0.03, 2.1, fz + z + 0.03], DARK); bake(new THREE.CylinderGeometry(0.06, 0.05, 0.05, 20), DARK, [fx + s * 0.42, 1.98, fz + 0.79], [S / 2, 0, 0]); bake(new THREE.CylinderGeometry(0.048, 0.048, 0.012, 20), M('#e8e2c8'), [fx + s * 0.42, 1.98, fz + 0.818], [S / 2, 0, 0]);
      bb([fx + s * 0.32 - 0.04, 0.08, fz + 0.86], [fx + s * 0.32 + 0.04, 2.2, fz + 0.94], STEEL); bb([fx + s * 0.25 - 0.05, 0.05, fz + 0.985], [fx + s * 0.25 + 0.05, 0.62, fz + 1.02], STEEL); bb([fx + s * 0.25 - 0.05, 0.05, fz + 1.02], [fx + s * 0.25 + 0.05, 0.09, fz + 1.95], STEEL); } // wheels, roof posts, lamps, the mast, and two forks
    for (const [y, h] of [[0.16, 0.07], [1.1, 0.07], [2.12, 0.08]]) bb([fx - 0.29, y, fz + 0.87], [fx + 0.29, y + h, fz + 0.93], STEEL); cyl(0.032, 1.9, DARK, [fx, 1.16, fz + 0.9], undefined, 16); for (const y of [0.24, 0.5]) bb([fx - 0.44, y, fz + 0.935], [fx + 0.44, y + 0.09, fz + 0.985], DARK); for (let k = 0; k < 5; k++) bb([fx - 0.44 + k * 0.215, 0.58, fz + 0.94], [fx - 0.42 + k * 0.215, 1.02, fz + 0.96], DARK); bb([fx - 0.44, 1.01, fz + 0.938], [fx + 0.44, 1.04, fz + 0.962], DARK);
    bb([fx - 0.54, 2.1, fz - 0.76], [fx + 0.54, 2.16, fz + 0.78], DARK); cyl(0.05, 0.07, M('#e8862a'), [fx, 2.195, fz - 0.6], undefined, 20); solid([fx - 0.6, 0, fz - 0.85], [fx + 0.6, 2.2, fz + 0.96]); solid([fx - 0.36, 0, fz + 0.96], [fx + 0.36, 0.14, fz + 1.96]);
    pic(3.4, 1.3, (c, w, h) => X.drawPoster(c, w, h, { title: 'PALLETS ROLL THE LONG WAY', lines: ['E: PUSH IT AWAY', 'Q: PULL IT CLOSER', 'THE RIBBON GOES OUT FRONT'], bg: '#e9dcae' }), [16.98, 2.2, -25], [0, -S / 2, 0], 640);
    // the shutter and the staff doors: shut until the key turns up
    const [sa, sb, sh] = DOORWAYS.shutter; const sg = add(new THREE.Group()); m.shutter = sg; for (let k = 0; k < 10; k++) mesh(boxGeo(sb - sa - 0.1, sh / 10 - 0.012, 0.05), M(k % 2 ? '#9aa1a3' : '#a5abad'), [(sa + sb) / 2, (k + 0.5) * sh / 10, -20.1], sg); pic(1.5, 0.63, (c, w, h) => X.drawSign(c, w, h, { text: 'STOCKROOM', sub: 'LOCKED · KEY MISSING', bg: X.TOMATO, edge: '#9c2f20' }), [(sa + sb) / 2, 1.6, -20.068], [0, 0, 0], 512, sg); tag(solid([sa, 0, -20.16], [sb, sh, -20.04], { parent: sg }), 'locked-stock');
    const [da, db, dh] = DOORWAYS.staff; const dg = add(new THREE.Group()); m.staffShut = dg; const og = add(new THREE.Group()); m.staffOpen = og; const w = (db - da) / 2 - 0.06;
    for (const s of [-1, 1]) { const cx = (da + db) / 2 + s * (w / 2 + 0.005); mesh(boxGeo(w - 0.01, dh - 0.04, 0.05), STEEL, [cx, dh / 2, -20.1], dg); for (const z of [-20.07, -20.13]) mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.012, 28), M('#6f8f9a'), [cx, 1.6, z], dg, [S / 2, 0, 0]);
      const hx = s < 0 ? da - w / 2 - 0.06 : db + w / 2 + 0.06; mesh(boxGeo(w - 0.01, dh - 0.04, 0.05), STEEL, [hx, dh / 2, -20.24], og); mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.012, 28), M('#6f8f9a'), [hx, 1.6, -20.271], og, [S / 2, 0, 0]); }
    tag(solid([da, 0, -20.16], [db, dh, -20.04], { parent: dg }), 'locked-stock');
  }

  furnish({ bb, cyl, bake, solid, pic, M, KICK });

  // ---------- Outside: the lot, the morning, the line ----------
  floor(-66, 66, 20.2, 86, -0.02, M('#ffffff', { map: repeatTex(256, 256, X.drawAsphalt), roughness: 1 }), 5);
  floor(-32, 32, 20.24, 23.4, 0.0, M('#a9a69c', { roughness: 1 }), 0);
  { const sky = mesh(new THREE.CylinderGeometry(64, 64, 46, 72, 1, true, -S * 0.56, S * 1.12), new THREE.MeshBasicMaterial({ map: tex(2560, 512, X.drawMorning), side: THREE.BackSide }), [0, 17, 20]); // (it curves round, so there's no edge to see from the windows)
    { const lid = mesh(new THREE.CircleGeometry(64.2, 48), new THREE.MeshBasicMaterial({ color: '#5b97c4' }), [0, 39.9, 20], root, [S / 2, 0, 0]); lid.raycast = () => {}; }
    sky.raycast = () => {}; sky.userData.keep = true; }
  { // the parking lot: two rows of spaces back to back, painted lines, and whose cars are here already
    const mid = 38, deep = 5, wide = 2.9, n = 10, LINE = M('#c9c7bd', { roughness: 1 }), strip = (w, h, x, z) => bake(new THREE.PlaneGeometry(w, h).rotateX(-S / 2), LINE, [x, -0.008, z]);
    strip(wide * n * 2 + 0.12, 0.12, 0, mid); for (let i = -n; i <= n; i++) strip(0.12, deep * 2, i * wide, mid);
    const parked = [[-9, 0, 0, 'sedan', '#8f3f38'], [-7, 1, 0, 'hatch', '#c9c2ac'], [-6, 0, 1, 'van', '#5f7f94'], [-4, 0, 0, 'coupe', '#a9853f'], [-3, 1, 1, 'sedan', '#6d7376'], [-1, 0, 0, 'pickup', '#4f6f55'], [1, 1, 0, 'van', '#b9b4a4'], [2, 0, 0, 'hatch', '#7d5f78'], [4, 0, 1, 'sedan', '#4d6a86'], [6, 0, 0, 'van', '#8f4a36'], [7, 1, 1, 'pickup', '#a8a294'], [9, 0, 0, 'hatch', '#5b8078']]; // [space, row, nose in or out, kind, color]
    const geos = parked.map(([i, row, out, kind, body], k) => { const x = (i + 0.5) * wide + ((k * 7) % 5 - 2) * 0.05, z = mid + (row ? 1 : -1) * (deep / 2 + ((k * 3) % 4) * 0.06 - 0.05); shades.push([x - 1.15, z - 2.5, x + 1.15, z + 2.5, -0.004]); return carGeometry({ kind, body, glass: '#3f4b54', fine: 0 }, x, z, ((row === 1) !== (out === 1) ? 1 : -1) * (S / 2) + ((k * 5) % 7 - 3) * 0.008, -0.02); });
    const o = add(new THREE.Mesh(mergeGeometries(geos, false), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }))); o.raycast = () => {}; o.userData.keep = true; for (const g of geos) g.dispose();
  }
  { // everybody waiting, drawn a few more at a time, and the two who come in first
    const people = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), rr = X.rng(9), at = Array.from({ length: 33 }, (_, i) => [8.2 - i * 0.98 + (rr() - 0.5) * 0.2, 21.95 + ((i + 1) % 2) * 0.55 + rr() * 0.2, S + (rr() - 0.5) * 1.5]);
    m.line = add(crowd(33, (i) => at[i], '#a9a69c', people)); m.line.raycast = () => {}; m.line.userData.keep = true; m.first = nellAndGus(root, people);
    { const o = add(new THREE.Mesh(lawnChair(), people)); o.position.set(12.12, 0, 21.95); o.rotation.y = S + 0.32; o.raycast = () => {}; o.userData.keep = true; } // she brought her own chair
  }

  // confetti for the opening
  { const n = 160, o = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.07, 0.045), new THREE.MeshStandardMaterial({ color: '#ffffff', side: THREE.DoubleSide, roughness: 1 }), n), c = new THREE.Color(); for (let i = 0; i < n; i++) o.setColorAt(i, c.set(['#c9483c', '#e0b93f', '#3f9a62', '#4a86b5'][i % 4])); o.visible = false; o.frustumCulled = false; o.raycast = () => {}; o.userData.keep = true; m.confetti = add(o); }
  // the cold that rolls across the frozen aisle while a door is held
  { const t = tex(128, 128, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(225,238,242,0.5)'); g.addColorStop(1, 'rgba(225,238,242,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }); m.mist = Array.from({ length: 32 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, opacity: 0, depthWrite: false })); s.raycast = () => {}; s.visible = false; s.scale.set(1.5, 0.7, 1); return add(s); }); }

  // ---------- Soft shade under everything that stands on the floor ----------
  {
    const t = tex(128, 128, (c, w, h) => { const im = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) { const e = Math.min(q, y, w - 1 - q, h - 1 - y) / (w * 0.5), k = Math.min(1, e / 0.5); im.data[(y * w + q) * 4 + 3] = Math.round(255 * 0.34 * k * k * (3 - 2 * k)); } c.putImageData(im, 0, 0); });
    const geos = shades.map(([a, b, c, d, y = 0.0028]) => { // nine patches, so the soft edge is the same width whatever the size
      const w = c - a, h = d - b, e = 0.5, ex = Math.min(e, w / 2), ez = Math.min(e, h / 2), xs = [a, a + ex, c - ex, c], zs = [b, b + ez, d - ez, d], us = [0, 0.25, 0.75, 1], pos = [], uv = [], nor = [];
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (const [p, q] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) { pos.push(xs[i + p], y, zs[j + q]); uv.push(us[i + p], us[j + q]); nor.push(0, 1, 0); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
    });
    const o = mesh(mergeGeometries(geos, false), new THREE.MeshBasicMaterial({ map: t, color: '#000000', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); o.raycast = () => {}; o.userData.keep = true; o.renderOrder = 1; for (const g of geos) g.dispose();
  }

  // ---------- Bake ----------
  for (const g of [...m.pallets, ...Object.values(m.doors), ...Object.values(m.trays), ...Object.values(m.ovens).map((o) => o.tray), m.bread, m.staffOpen, m.staffShut, m.shutter, m.rocket]) fuse(g);
  for (const [mat, geos] of baked) {
    const geo = mergeGeometries(geos, false); for (const g of geos) g.dispose();
    if (!geo) continue;
    const o = new THREE.Mesh(geo, mat); o.raycast = () => {}; o.userData.keep = true; root.add(o);
  }
  const keep = [interactables, m]; root.traverse((o) => { if (o.userData.keep) keep.push(o); });
  mergeStatic(root, keep);
  void BACK_Z;
  return { root, interactables, m };
}
