// Tray Tables Up's airplane: the Wren, a sky-blue single-aisle jet on a sunny Saturday morning.
// One deck: the forward galley (the cockpit door, L1/R1, the chiller, the boiler, the PA, the crew
// tablet, Dot's notebook), twenty rows of six (120 passengers, baked into a few meshes), the
// overhead bins, and the back galley (L2/R2, the duty-free cart, the napkins, the jammed back
// lavatory). Units are meters; -z is the nose, +x the right side, y up.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvasTexture } from '../kit.js';
import { mergeStatic } from '../../merge-static.js';
import { soft } from '../../soft-lamps.js';
import {
  CABIN, FWD_WALL, FWD_BULK, AFT_BULK, AFT_WALL, ROWS, PITCH, SEATS, SEAT_X, rowZ, CHILLER, BOILER, PA_HANDSET, TABLET, NOTEBOOK, DOORS,
  LAV, LAV_DOOR, NAPKINS, PILE, PILE_AT, binAt, PACK_BINS, BAGS, CART_STOPS, CART_HALF, MEAL_FOR, KIDS, TEAM, KID_SEATS, FAULTS,
  faultAt, MAE, SATO, SPILL_SEAT, BIRTHDAY_SEAT, PUFFIN_BIN, TRAYS,
} from './data.js';
import {
  drawCarpet, drawFabric, drawPanel, drawSign, drawText, drawView, drawLid, drawPriceCard, drawLavSign, drawDoorPlacard,
  SKY, DEEP, SUN, CORAL, CLOUD, INK, MINT,
} from './textures.js';
import { furnish, luggage } from './decor.js';
import { arrival } from './arrival.js';

export function buildWorld() {
  const root = new THREE.Group();
  root.name = 'tray-tables-up';
  const interactables = [];
  const m = { items: {}, lids: {}, doors: {}, calls: {}, faults: {}, served: {}, binStuff: {} };
  const add = (o, parent = root) => { parent.add(o); return o; };
  const tag = (o, id, extra = {}) => {
    o.traverse((c) => { Object.assign(c.userData, { id, ...extra }); });
    interactables.push(o);
    return o;
  };
  const tex = canvasTexture;
  const repeatTex = (w, h, draw) => { const t = tex(w, h, draw); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

  // ----- Materials -----
  const cache = new Map();
  const M = (color, o = {}) => {
    const key = `${color}|${JSON.stringify(o)}`;
    if (!o.map && cache.has(key)) return cache.get(key);
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
    if (!o.map) cache.set(key, mat);
    return mat;
  };
  const glowMat = (color, k = 1.6) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false });
  const invisible = new THREE.MeshBasicMaterial({ visible: false });
  const CARPET = M('#ffffff', { map: repeatTex(512, 512, drawCarpet), roughness: 0.95 });
  const WALL = M('#ffffff', { map: repeatTex(512, 512, drawPanel), roughness: 0.55 });
  const SEAT = M('#ffffff', { map: repeatTex(256, 256, (c, w, h) => drawFabric(c, w, h)), roughness: 0.9 });
  const CEIL = M('#f6f8fb', { roughness: 0.9, emissive: '#e6edf5', emissiveIntensity: 0.34 });
  const BIN = M('#f2f5f9', { roughness: 0.75 });
  const COVER = M('#ffffff', { roughness: 0.8 });
  const GRAYM = M('#a8b0ba', { roughness: 0.45, metalness: 0.3 });
  const METAL = M('#bcc4cc', { roughness: 0.6, metalness: 0.2 });
  const DARK = M('#33404e', { roughness: 0.6 });
  const SUNM = M(SUN, { roughness: 0.5 });
  const CORALM = M(CORAL, { roughness: 0.6 });
  const DEEPM = M(DEEP, { roughness: 0.6 });

  // ----- Shapes -----
  const tiled = (geo, sx, sy) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy); return geo; };
  const box = (min, max, mat, { collider = true, parent = root } = {}) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(max[0] - min[0], max[1] - min[1], max[2] - min[2]), mat);
    o.position.set((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
    if (collider) o.userData.collider = true;
    return add(o, parent);
  };
  const solid = (min, max, parent = root) => box(min, max, invisible, { parent });
  // solid, and never in the way of the crosshair
  const stop = (min, max, parent = root) => { const o = solid(min, max, parent); o.raycast = () => {}; return o; };
  const plane = (w, h, mat, pos, rot = [0, 0, 0], parent = root) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    o.position.set(...pos); o.rotation.set(...rot);
    return add(o, parent);
  };
  const floor = (x0, x1, z0, z1, y, mat, t = 2, down = false) => {
    const o = new THREE.Mesh(tiled(new THREE.PlaneGeometry(x1 - x0, z1 - z0), (x1 - x0) / t, (z1 - z0) / t), mat);
    o.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); o.rotation.x = down ? Math.PI / 2 : -Math.PI / 2;
    return add(o);
  };
  const wallZ = (x, z0, z1, y0, y1, mat, t = 2) => {
    const o = new THREE.Mesh(tiled(new THREE.PlaneGeometry(z1 - z0, y1 - y0), (z1 - z0) / t, 1), mat);
    o.position.set(x, (y0 + y1) / 2, (z0 + z1) / 2); o.rotation.y = x > 0 ? -Math.PI / 2 : Math.PI / 2;
    return add(o);
  };
  const wallX = (z, x0, x1, y0, y1, mat, face = 1, t = 2) => {
    const o = new THREE.Mesh(tiled(new THREE.PlaneGeometry(x1 - x0, y1 - y0), (x1 - x0) / t, 1), mat);
    o.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); o.rotation.y = face > 0 ? 0 : Math.PI;
    return add(o);
  };
  const pic = (w, h, draw, pos, rot = [0, 0, 0], px = 512, { parent = root, glow = false } = {}) => {
    const t = tex(px, Math.max(2, Math.round((px * h) / w)), draw);
    const mat = glow ? new THREE.MeshBasicMaterial({ map: t, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.08 });
    const o = plane(w, h, mat, pos, rot, parent);
    o.userData.tex = t;
    return o;
  };
  const sign = (w, h, opts, pos, rot) => pic(w, h, (c, cw, ch) => drawSign(c, cw, ch, opts), pos, rot, 512);
  const faceSide = (s) => [0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0]; // a plane on a side wall, facing in

  // ----- Baked meshes (one per material) -----
  const baked = new Map();
  const helper = new THREE.Object3D();
  function bk(geo, mat, pos, rot = [0, 0, 0], scale = null) {
    helper.position.set(...pos); helper.rotation.set(...rot); helper.scale.set(...(scale ?? [1, 1, 1])); helper.updateMatrix();
    const g = geo.clone().applyMatrix4(helper.matrix);
    if (!baked.has(mat)) baked.set(mat, []);
    baked.get(mat).push(g);
  }
  const spun = (points, seg) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  const G = {
    box: new THREE.BoxGeometry(1, 1, 1),
    sphere: new THREE.SphereGeometry(1, 14, 10),
    cap: new THREE.CapsuleGeometry(1, 1, 6, 14),
    cyl: new THREE.CylinderGeometry(1, 1, 1, 14),
    cone: new THREE.ConeGeometry(1, 1, 12),
    cup: spun([[0, 0.002], [0.026, 0.002], [0.027, 0], [0.0345, 0.083], [0.0365, 0.085], [0.0365, 0.089], [0.0335, 0.09], [0.0252, 0.01], [0, 0.01]], 20), // open at the top
    pot: spun([[0, 0], [0.066, 0], [0.07, 0.006], [0.072, 0.05], [0.06, 0.13], [0.048, 0.15], [0.05, 0.152], [0.05, 0.172], [0.04, 0.18], [0, 0.182]], 26),
    grip: new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.05, 0.142, 0], [0.1, 0.14, 0], [0.118, 0.095, 0], [0.1, 0.05, 0], [0.066, 0.042, 0]].map((p) => new THREE.Vector3(...p))), 18, 0.008, 9),
    ring: new THREE.TorusGeometry(1, 0.12, 6, 20),
    hair: new THREE.SphereGeometry(1, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.44).rotateX(0.4), // higher over the face than at the back
    crown: new THREE.SphereGeometry(1, 22, 10, 0, Math.PI * 2, 0, Math.PI * 0.38),
  };
  const bbox = (min, max, mat) => bk(G.box, mat, [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2], [0, 0, 0], [max[0] - min[0], max[1] - min[1], max[2] - min[2]]);

  // ----- Daylight -----
  add(new THREE.HemisphereLight('#eaf6ff', '#9aa8bc', 1.15));
  const sun = add(new THREE.DirectionalLight('#fff2d6', 0.8));
  sun.position.set(6, 8, 2);
  const lamp = (pos, color, intensity, dist) => { const l = add(soft(new THREE.PointLight(color, intensity, dist, 1.4))); l.position.set(...pos); return l; };
  // (the lamps hang above the ceiling: down in the aisle they'd burn white patches into it, and into the hair of whoever walks past)
  lamp([0, 3.0, -12.3], '#fff6e6', 3.6, 8);
  lamp([0, 3.0, 8.6], '#fff6e6', 3.6, 8);
  for (const z of [-7, -1, 5]) lamp([0, 3.0, z], '#ffffff', 1.8, 8);

  const X = CABIN.x, CEILING = CABIN.ceil;
  // ===================================================================================
  // The shell
  // ===================================================================================
  floor(-X, X, FWD_WALL, AFT_WALL, 0, CARPET, 2);
  floor(-X, X, FWD_WALL, AFT_WALL, CEILING, CEIL, 3, true);
  solid([-X, -0.5, FWD_WALL], [X, 0, AFT_WALL]); // the solid floor underfoot
  solid([-X, CEILING, FWD_WALL], [X, CEILING + 0.3, AFT_WALL]);
  const [, , exit] = DOORS.L1, HOLE = { z0: exit - 0.485, z1: exit + 0.485, y: 1.965 }; // the front left door opens at the end, so there's a real opening behind it
  for (const s of [-1, 1]) {
    // (the panels' pattern runs on from piece to piece)
    const part = (z0, z1, y0 = 0) => { const o = wallZ(s * X, z0, z1, y0, CEILING, WALL, 2.4), uv = o.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + ((s < 0 ? AFT_WALL - z1 : z0 - FWD_WALL) / 2.4), (y0 + uv.getY(i) * (CEILING - y0)) / CEILING); };
    if (s > 0) part(FWD_WALL, AFT_WALL); else { part(FWD_WALL, HOLE.z0); part(HOLE.z0, HOLE.z1, HOLE.y); part(HOLE.z1, AFT_WALL); }
    solid([s > 0 ? X : -X - 0.3, 0, FWD_WALL], [s > 0 ? X + 0.3 : -X, CEILING, AFT_WALL]);
  }
  wallX(FWD_WALL, -X, X, 0, CEILING, WALL, 1);
  wallX(AFT_WALL, -X, X, 0, CEILING, WALL, -1);
  solid([-X, 0, FWD_WALL - 0.3], [X, CEILING, FWD_WALL]);
  solid([-X, 0, AFT_WALL], [X, CEILING, AFT_WALL + 0.3]);
  // sunshine-yellow strips along the ceiling, coral path lights on the floor
  const strip = glowMat('#ffe7a0', 1.2);
  for (const s of [-1, 1]) {
    bbox([s * 0.78 - 0.015, 2.27, rowZ(1) - 0.5], [s * 0.78 + 0.015, 2.29, rowZ(ROWS) + 0.5], strip);
    bbox([s * 0.43 - 0.012, 0.004, rowZ(1) - 0.4], [s * 0.43 + 0.012, 0.016, rowZ(ROWS) + 0.4], M(CORAL, { roughness: 0.4, emissive: CORAL, emissiveIntensity: 0.4 }));
  }
  // the galley bulkheads (with the aisle open between them)
  for (const z of [FWD_BULK, AFT_BULK]) for (const s of [-1, 1]) {
    box([s > 0 ? 0.75 : -X, 0, z - 0.05], [s > 0 ? X : -0.75, CEILING, z + 0.05], WALL);
  }
  bbox([-0.75, 2.0, FWD_BULK - 0.05], [0.75, CEILING, FWD_BULK + 0.05], WALL);
  bbox([-0.75, 2.0, AFT_BULK - 0.05], [0.75, CEILING, AFT_BULK + 0.05], WALL);
  sign(0.9, 0.22, { text: 'LARKSPUR AIR', sub: 'THE WREN · LK 214', bg: DEEP }, [0, 2.15, FWD_BULK + 0.06], [0, 0, 0]);
  sign(0.9, 0.22, { text: 'LARKSPUR AIR', sub: 'WELCOME ABOARD', bg: DEEP }, [0, 2.15, AFT_BULK - 0.06], [0, Math.PI, 0]);
  sign(0.7, 0.16, { text: 'FORWARD GALLEY', bg: DEEP }, [0, 2.15, FWD_BULK - 0.06], [0, Math.PI, 0]);
  sign(0.7, 0.16, { text: 'BACK GALLEY', bg: DEEP }, [0, 2.15, AFT_BULK + 0.06], [0, 0, 0]);

  // ===================================================================================
  // The cabin: seats, passengers, bins, windows
  // ===================================================================================
  const zFront = rowZ(1) - 0.32, zBack = rowZ(ROWS) + 0.36;
  for (const s of [-1, 1]) solid([s > 0 ? 0.42 : -X, 0, zFront], [s > 0 ? X : -0.42, 1.2, zBack]);
  const ARMREST = M('#8b97a6', { roughness: 0.5 }), TABLE = M('#dfe5ec', { roughness: 0.5 });
  // The tray tables that come down in this story: where a special meal goes, and the one that's down at the cabin check
  const FOLDS = new Set([...Object.keys(MEAL_FOR), BIRTHDAY_SEAT, FAULTS.table.seat]);
  const tableDown = (g, y) => { // (from the passenger's seat; y: of their seat's floor in g). Two arms hold it to the seat in front.
    const part = (w, h, d, x, v, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), TABLE); o.position.set(x, y + v, z); g.add(o); };
    part(0.4, 0.018, 0.28, 0, 0.718, -0.3); for (const d of [-1, 1]) part(0.012, 0.022, 0.33, d * 0.206, 0.712, -0.365);
  };
  m.tables = {};
  function seat(x, z, letter, row) {
    bbox([x - 0.23, 0.38, z - 0.22], [x + 0.23, 0.5, z + 0.2], SEAT);
    if (!(row === 13 && letter === 'B')) {
      bk(G.box, SEAT, [x, 0.86, z + 0.26], [0.1, 0, 0], [0.46, 0.76, 0.1]);
      bk(G.box, COVER, [x, 1.13, z + 0.2], [0.1, 0, 0], [0.36, 0.16, 0.02]);
    }
    bbox([x - 0.03, 0, z - 0.1], [x + 0.03, 0.38, z + 0.1], GRAYM);
    for (const d of [-1, 1]) bbox([x + d * 0.235 - 0.02, 0.5, z - 0.16], [x + d * 0.235 + 0.02, 0.64, z + 0.22], ARMREST);
    // a closed tray table on the back of this seat (for the row behind)
    const behind = `${row + 1}${letter}`;
    if (FOLDS.has(behind)) {
      const up = add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.26, 0.01), TABLE)); up.position.set(x, 0.85, z + 0.315); up.rotation.x = 0.1;
      const down = add(new THREE.Group()); down.position.set(x, 0, z + PITCH); if (behind !== FAULTS.table.seat) tableDown(down, 0); down.traverse((o) => { o.raycast = () => {}; }); down.visible = false;
      m.tables[behind] = { up, down };
    } else bk(G.box, TABLE, [x, 0.85, z + 0.315], [0.1, 0, 0], [0.4, 0.26, 0.01]);
    if (!(row === 13 && letter === 'B')) { bk(G.box, CORALM, [x, 0.965, z + 0.334], [0.1, 0, 0], [0.05, 0.018, 0.012]); bk(G.box, DEEPM, [x, 0.605, z + 0.29], [0.1, 0, 0], [0.38, 0.17, 0.014]); bk(G.box, COVER, [x - 0.06, 0.69, z + 0.294], [0.1, 0, 0.05], [0.13, 0.08, 0.006]); }
  }
  for (const [id, s] of Object.entries(SEATS)) seat(s.at[0], s.at[2], s.letter, s.row);
  // 13B's seat back moves (it's leaning back at landing)
  {
    const g = add(new THREE.Group()); g.position.set(SEAT_X.B, 0.5, rowZ(13) + 0.26);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.76, 0.1), SEAT); back.position.y = 0.36; g.add(back);
    const cov = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.02), COVER); cov.position.set(0, 0.63, -0.06); g.add(cov);
    g.rotation.x = 0.1;
    m.recline = g;
  }
  // the passengers: friendly blobs; the Puffins in yellow shirts, a few with something special
  const SHIRTS = ['#ff9f7a', '#7ac0ff', '#9be08a', '#e8a6ff', '#ffd47a', '#7ad8c8', '#f28aa8', '#b0b8ff', '#c8a07a', '#8ad0ff'];
  const EYE = M(INK, { roughness: 0.4 });
  const CHEEK = M('#ff9f9f', { roughness: 0.8 });
  const special = {
    '8E': { cap: '#ff7a1a' }, '9C': { color: '#2d7fc9', whistle: true }, [BIRTHDAY_SEAT]: { hair: '#f2f2f2', glasses: true, color: '#8a6aa8' },
    '16C': { color: '#ffd23f' }, '16B': { color: '#4cc38a', hair: '#7a4a2a' }, [SATO]: { color: '#3a4a5a', glasses: true },
    [SPILL_SEAT]: { color: '#e8e2d0' }, '15E': { color: '#ff9fb8', bun: '#2a2a2a' }, [MAE]: { color: '#ff9fb8', bun: '#c8763a' },
    '13B': { color: '#9aa6b8', asleep: true }, '17D': { color: '#4a6a9a' }, '4A': { color: '#4cc38a' }, '14C': { color: '#f28a6a' },
    '19F': { color: '#5a8a5a' }, '9D': { color: '#e0a03a' },
  };
  let i = 0;
  for (const [id, s] of Object.entries(SEATS)) {
    i++;
    const kid = KID_SEATS.includes(id);
    const sp = special[id] ?? {};
    const color = sp.color ?? (TEAM.includes(id) ? SUN : SHIRTS[(i * 7) % SHIRTS.length]);
    const h = kid ? 0.6 : 0.74 + ((i * 13) % 5) * 0.025, r = kid ? 0.17 : 0.21;
    const [x, , z0] = s.at, z = z0 + 0.02;
    const y0 = 0.5;
    const lean = id === '13B' ? 0.22 : 0;
    bk(G.cap, M(color, { roughness: 0.55 }), [x, y0 + h / 2, z + lean * 0.5], [lean, 0, 0], [r, h - 2 * r, r]);
    // two eyes and rosy cheeks
    const lie = (dy, dz) => { const a = dy - h / 2; return [y0 + h / 2 + a * Math.cos(lean) - dz * Math.sin(lean), z + lean * 0.5 + a * Math.sin(lean) + dz * Math.cos(lean)]; }; // (the face leans back with the body)
    const [fy, fz] = lean ? lie(h - r * 0.85, -r * 0.98) : [y0 + h - r * 0.85, z - r * 0.98], [ky, kz] = lean ? lie(h - r * 0.85 - 0.06, -r * 0.98 + 0.012) : [fy - 0.06, fz + 0.012];
    if (sp.asleep) for (const d of [-1, 1]) bk(G.box, EYE, [x + d * 0.06, fy, fz], [0, 0, 0], [0.04, 0.008, 0.01]);
    else for (const d of [-1, 1]) bk(G.sphere, EYE, [x + d * 0.06, fy, fz], [0, 0, 0], [0.022, 0.022, 0.01]);
    for (const d of [-1, 1]) bk(G.sphere, CHEEK, [x + d * 0.1, ky, kz], [lean, 0, 0], [0.028, 0.018, 0.01]);
    if (TEAM.includes(id)) bbox([x - r * 0.7, y0 + h * 0.42, z - r - 0.005], [x + r * 0.7, y0 + h * 0.5, z - r + 0.01], DEEPM); // a stripe on the team shirt
    // caps and hair follow the top of the head: half an egg, as wide as r and as tall as up
    const crown = y0 + h - r, up = h - 2 * r;
    if (sp.cap) { bk(G.crown, M(sp.cap, { roughness: 0.6 }), [x, crown, z], [0, 0, 0], [r * 1.05, up * 1.03, r * 1.05]); bk(G.cyl, M(sp.cap, { roughness: 0.6 }), [x, crown + up * 0.385, z - r * 0.9], [0, 0, 0], [r * 0.72, 0.014, 0.16]); }
    if (sp.hair ?? sp.bun) bk(G.hair, M(sp.hair ?? sp.bun, { roughness: 0.9 }), [x, crown, z], [0, 0, 0], [r * 1.05, up * 1.03, r * 1.05]);
    if (sp.bun) bk(G.sphere, M(sp.bun, { roughness: 0.9 }), [x, crown + up * 0.93 + 0.045, z + 0.06], [0, 0, 0], [0.07, 0.07, 0.07]);
    if (sp.glasses) for (const d of [-1, 1]) bk(G.ring, M('#c9a24a', { metalness: 0.6, roughness: 0.3 }), [x + d * 0.06, fy, fz - 0.005], [0, 0, 0], [0.035, 0.035, 0.035]);
    if (sp.whistle) bk(G.cyl, M('#c7cdd4', { metalness: 0.7, roughness: 0.3 }), [x, y0 + h * 0.55, z - r - 0.02], [Math.PI / 2, 0, 0], [0.02, 0.05, 0.02]);
    // the hit box you aim at to talk to (or serve) this passenger: taller toward the windows, so
    // your aim passes over the aisle seats' heads
    const top = { C: 1.05, D: 1.05, B: 1.2, E: 1.2, A: 1.45, F: 1.45 }[s.letter];
    const hit = box([x - 0.2, 0.5, z0 - 0.22], [x + 0.2, top, z0 + 0.18], invisible, { collider: false });
    tag(hit, 'seat', { seat: id });
  }
  // overhead bins: hollow boxes each side (a floor, a lid per row, dividers), so an open bin shows
  // what's inside; the service panels under them
  const INSIDE = M('#d9e0e8', { roughness: 0.8 });
  for (const s of [-1, 1]) {
    const xa = s > 0 ? 0.78 : -X, xb = s > 0 ? X : -0.78;
    bbox([xa, 1.66, zFront - 0.15], [xb, 1.72, zBack + 0.1], M('#e6ebf1', { roughness: 0.5 })); // the service panels
    bbox([xa, 2.24, zFront - 0.175], [xb, CEILING, zBack + 0.13], BIN);
    bbox([s > 0 ? X - 0.3 : -X, 1.72, zFront - 0.15], [s > 0 ? X : -X + 0.3, 2.236, zBack + 0.1], INSIDE); // the back, curving into the wall
    for (let r = 0; r <= ROWS; r++) {
      const z = r === 0 ? zFront - 0.15 : rowZ(r) + 0.41;
      bbox([xa, 1.723, z - 0.02], [xb, 2.238, z + 0.02], BIN);
    }
    bbox([xa, 1.72, zFront - 0.15], [xb, 1.725, zBack + 0.1], INSIDE);
  }
  const binLabel = (id, pos, s, parent = root) => pic(0.12, 0.06, (c, w, h) => { c.fillStyle = DEEP; c.fillRect(0, 0, w, h); c.fillStyle = CLOUD; c.font = `700 ${h * 0.7}px 'Outfit', sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(id, w / 2, h * 0.55); }, pos, [0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0], 64, { parent });
  for (let r = 1; r <= ROWS; r++) {
    const z = rowZ(r);
    for (const s of [-1, 1]) {
      const id = `${r}${s < 0 ? 'L' : 'R'}`;
      const pivot = add(new THREE.Group());
      pivot.position.set(s * 0.78, 2.236, z);
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.526, 0.78), M('#ffffff', { roughness: 0.7 })); // (from the lid down past the sill: no slits)
      door.position.set(s * -0.016, -0.263, 0); pivot.add(door);
      const latch = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.035, 0.12), GRAYM);
      latch.position.set(s * -0.035, -0.436, 0); pivot.add(latch);
      binLabel(id, [s * -0.0325, -0.1, -0.3], s, pivot); // on the door, and inside for when it's open
      tag(pivot, 'bin', { bin: id });
      m.lids[id] = pivot;
      // inside: what's in each bin
      const stuff = add(new THREE.Group());
      stuff.position.set(s * 1.4, 1.72, z);
      m.binStuff[id] = stuff;
    }
  }
  for (let r = 1; r <= ROWS; r++) for (const s of [-1, 1]) {
    binLabel(`${r}${s < 0 ? 'L' : 'R'}`, [s * 0.79, 2.203, rowZ(r) - 0.3], s);
  }
  // the packing bins hold the Puffins' bags (shown once they're packed); Pebble hides in 9L
  for (const bin of PACK_BINS) {
    const g = m.binStuff[bin];
    let k = 0;
    for (const [id, b] of Object.entries(BAGS)) {
      const o = luggage(id, b.color, id === 'guitar' ? [0.16, 0.1, 0.36] : [0.2, 0.2, 0.14], M);
      o.position.set(((k % 3) - 1) * 0.18, 0.12, (Math.floor(k / 3) - 1.5) * 0.16); o.userData.bag = id;
      g.add(o); k++;
    }
    g.visible = false;
  }
  for (const [id, g] of Object.entries(m.binStuff)) {
    if (PACK_BINS.includes(id) || id === PUFFIN_BIN) continue;
    const r = Number(id.slice(0, -1));
    const coat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.5), M(SHIRTS[r % SHIRTS.length], { roughness: 0.95 })); coat.position.y = 0.1; g.add(coat);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.06, 14), M('#f2dca0', { roughness: 0.9 })); hat.position.set(0.1, 0.22, 0.1); g.add(hat);
  }
  // call lights: the ones that matter light up (the client turns them on)
  for (const seatId of [...Object.keys(MEAL_FOR), SATO, MAE, SPILL_SEAT]) {
    const st = SEATS[seatId];
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), new THREE.MeshStandardMaterial({ color: '#e9eef4', emissive: '#ffb547', emissiveIntensity: 0 }));
    o.position.set(Math.sign(st.at[0]) * Math.max(0.8, Math.abs(st.at[0])), 1.655, st.at[2] - 0.05);
    add(o); m.calls[seatId] = o;
  }
  // windows: a pane per row each side, all showing the same view
  m.view = tex(512, 384, (c, w, h, o = {}) => drawView(c, w, h, o));
  const PANE = new THREE.MeshBasicMaterial({ map: m.view, toneMapped: false });
  const paneGeo = new THREE.CircleGeometry(1, 28).scale(0.145, 0.195, 1); // round, so that no corner shows behind the ring
  const winZs = [];
  for (let r = 1; r <= ROWS; r++) winZs.push(rowZ(r) - 0.12);
  for (const z of winZs) for (const s of [-1, 1]) {
    bk(paneGeo, PANE, [s * (X - 0.012), 1.2, z], faceSide(s));
    bk(G.ring, M('#e3e8ee', { roughness: 0.4 }), [s * (X - 0.01), 1.2, z], faceSide(s), [0.15, 0.2, 0.15]);
  }
  for (const s of [-1, 1]) tag(box([s > 0 ? X - 0.2 : -X, 0.9, zFront], [s > 0 ? X : -X + 0.2, 1.55, zBack], invisible, { collider: false }), 'window', { side: s });

  // ===================================================================================
  // The forward galley
  // ===================================================================================
  // counters left and right of the cockpit door; the cockpit door
  for (const s of [-1, 1]) {
    box([s > 0 ? 0.55 : -X, 0, FWD_WALL], [s > 0 ? X : -0.55, 1.0, FWD_WALL + 0.7], METAL);
    bbox([s > 0 ? 0.55 : -X, 1.0, FWD_WALL], [s > 0 ? X : -0.55, 1.03, FWD_WALL + 0.72], M('#e9eef4', { roughness: 0.3 }));
    bbox([s > 0 ? 0.55 : -X, 1.5, FWD_WALL], [s > 0 ? X : -0.55, 2.2, FWD_WALL + 0.4], METAL);
  }
  for (const s of [-1, 1]) stop([s > 0 ? 0.55 : -X, 1.5, FWD_WALL], [s > 0 ? X : -0.55, CEILING, FWD_WALL + 0.41]);
  const cockpit = plane(0.9, 1.95, M('#dfe5ec', { roughness: 0.4 }), [0, 0.98, FWD_WALL + 0.01]);
  tag(cockpit, 'cockpit');
  pic(0.3, 0.12, (c, w, h) => drawSign(c, w, h, { text: 'FLIGHT DECK', bg: INK, accent: CORAL }), [0, 1.7, FWD_WALL + 0.02]);
  bbox([0.28, 0.95, FWD_WALL + 0.01], [0.34, 1.05, FWD_WALL + 0.06], DARK);
  // the chiller (its door is the front of the left counter's lower half)
  const chill = add(new THREE.Group());
  chill.position.set(CHILLER[0], 0.5, FWD_WALL + 0.705);
  const cdoor = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.02), M('#e4ecf4', { roughness: 0.25, metalness: 0.5 })); chill.add(cdoor);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.04, 0.04), DEEPM); handle.position.set(0, 0.33, 0.03); chill.add(handle);
  const clabel = pic(0.4, 0.12, (c, w, h) => drawSign(c, w, h, { text: 'CHILLER', bg: DEEP, accent: SKY }), [0, 0.15, 0.012], [0, 0, 0], 256, { parent: chill });
  clabel.userData.keep = true;
  tag(chill, 'chiller');
  // the boiler
  const boil = add(new THREE.Group());
  boil.position.set(BOILER[0], BOILER[1], FWD_WALL + 0.45);
  const bbody = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.3), METAL); boil.add(bbody);
  const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.12, 8), DARK); tap.position.set(0, -0.25, 0.1); boil.add(tap);
  m.boilerLamp = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff5a3a', toneMapped: false }));
  m.boilerLamp.position.set(0.15, 0.1, 0.16); boil.add(m.boilerLamp);
  m.boilerSwitch = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.03), DARK); m.boilerSwitch.position.set(-0.12, 0.1, 0.16); boil.add(m.boilerSwitch);
  const blabel = pic(0.3, 0.08, (c, w, h) => drawSign(c, w, h, { text: 'HOT WATER', bg: INK, accent: CORAL }), [0, 0.0, 0.152], [0, 0, 0], 256, { parent: boil });
  blabel.userData.keep = true;
  tag(boil, 'boiler');
  stop([BOILER[0] - 0.25, 1.0, FWD_WALL], [BOILER[0] + 0.25, 1.5, FWD_WALL + 0.62]);
  // the crew tablet and Dot's notebook on the counters
  const tab = add(new THREE.Group()); tab.position.set(TABLET[0], TABLET[1], TABLET[2] + 0.05);
  const tb = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.015, 0.22), DARK); tab.add(tb);
  const tscreen = pic(0.27, 0.19, (c, w, h) => drawText(c, w, h, { title: 'LK 214 · MANIFEST', lines: ['120 / 120 BOARDED', 'TAP FOR THE LIST'], size: 0.12 }), [0, 0.009, 0], [-Math.PI / 2, 0, 0], 256, { parent: tab, glow: true });
  tscreen.userData.keep = true; tscreen.material.color.set('#b4bfca');
  tag(tab, 'tablet');
  const book = add(new THREE.Group()); book.position.set(NOTEBOOK[0], NOTEBOOK[1], NOTEBOOK[2] + 0.05); book.rotation.y = 0.3;
  const bcover = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.27), CORALM); book.add(bcover);
  const bstrap = new THREE.Mesh(new THREE.BoxGeometry(0.207, 0.04, 0.02), SUNM); bstrap.position.z = 0.08; book.add(bstrap);
  tag(book, 'notebook');
  // coffee pots, cups and a stack of trays on the counters
  for (const [x, z, turn] of [[1.83, 0.24, 0.9], [1.99, 0.42, -0.6]]) { bk(G.pot, DARK, [x, 1.0305, FWD_WALL + z]); bk(G.grip, DARK, [x, 1.0305, FWD_WALL + z], [0, turn - Math.PI / 2, 0]); bk(G.cyl, M('#b4bdc6', { roughness: 0.4, metalness: 0.3 }), [x, 1.0305 + 0.143, FWD_WALL + z], [0, 0, 0], [0.0525, 0.012, 0.0525]); }
  for (let k = 0; k < 6; k++) bk(G.cup, M('#ffffff', { roughness: 0.4 }), [-1.95 + k * 0.1, 1.0302, FWD_WALL + 0.25]);
  // the PA handset on the right wall
  const pa = add(new THREE.Group()); pa.position.set(PA_HANDSET[0] + 0.022, PA_HANDSET[1], PA_HANDSET[2]);
  const pab = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.14), M('#e9eef4', { roughness: 0.4 })); pa.add(pab);
  const pah = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.18, 4, 8), DARK); pah.position.set(-0.05, 0, 0); pa.add(pah);
  tag(pa, 'pa');
  sign(0.32, 0.1, { text: 'PA · INTERPHONE', bg: INK, accent: SUN }, [X - 0.01, PA_HANDSET[1] + 0.26, PA_HANDSET[2]], faceSide(1));
  // ===================================================================================
  // The doors: L1, R1, L2, R2
  // ===================================================================================
  for (const [id, at] of Object.entries(DOORS)) {
    const s = Math.sign(at[0]);
    const g = add(new THREE.Group()); g.position.set(s * (X - 0.01), 0, at[2]); g.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.95, 0.04), M('#e4e9ef', { roughness: 0.4 })); panel.position.set(0, 0.98, 0.02); g.add(panel);
    const rimMat = M('#b9c3ce', { roughness: 0.4 }); if (id === 'L1') { // a frame that stays when the door goes, as deep as the wall
      for (const d of [-1, 1]) bbox([-X - 0.17, 0, at[2] + d * 0.4975 - 0.0175], [-X + 0.025, 1.995, at[2] + d * 0.4975 + 0.0175], rimMat); bbox([-X - 0.17, 1.96, at[2] - 0.48], [-X + 0.025, 1.995, at[2] + 0.48], rimMat); bbox([-X - 0.17, -0.03, at[2] - 0.48], [-X + 0.002, 0.003, at[2] + 0.48], rimMat);
    } else { const rim = new THREE.Mesh(new THREE.BoxGeometry(1.03, 2.03, 0.02), rimMat); rim.position.set(0, 0.98, 0.005); g.add(rim); }
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.3), PANE); win.position.set(0, 1.35, 0.045); g.add(win);
    const lever = new THREE.Group(); lever.position.set(-0.28, 1.05, 0.06); g.add(lever);
    const lv = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.05), CORALM); lv.position.y = -0.14; lever.add(lv);
    // the girt bar (a yellow bar across the door's foot, clipped to the floor when armed)
    const girt = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.05, 0.05), SUNM); girt.position.set(0, 0.25, 0.07); g.add(girt);
    const placard = pic(0.26, 0.2, (c, w, h, o = {}) => drawDoorPlacard(c, w, h, { door: id, ...o }), [0.28, 1.45, 0.045], [0, 0, 0], 256, { parent: g });
    const plate = pic(0.2, 0.08, (c, w, h) => drawSign(c, w, h, { text: id, bg: DEEP }), [0, 2.08, 0.003], [0, 0, 0], 128, { parent: g });
    plate.userData.keep = true;
    tag(g, 'door', { door: id });
    m.doors[id] = { lever, girt, placard, group: g }; if (id === 'L1') { g.updateMatrixWorld(true); root.attach(plate); }
  }

  // ===================================================================================
  // The back galley: the cart, napkins, the lavatory
  // ===================================================================================
  box([-X, 0, LAV.z1 - 0.6], [LAV.x0, 1.0, AFT_WALL], METAL);
  bbox([-X, 1.0, LAV.z1 - 0.62], [LAV.x0, 1.03, AFT_WALL], M('#e9eef4', { roughness: 0.3 }));
  bbox([-X, 1.5, LAV.z1 - 0.35], [LAV.x0, 2.2, AFT_WALL], METAL); stop([-X, 1.5, LAV.z1 - 0.35], [LAV.x0, CEILING, AFT_WALL]);
  for (let k = 0; k < 8; k++) bk(G.cup, M('#ffffff', { roughness: 0.4 }), [-1.2 + k * 0.1, 1.0302, 10.2]);
  sign(0.5, 0.12, { text: 'NAPKINS · CUPS', bg: INK, accent: SUN }, [-1.4, 1.33, AFT_WALL - 0.014], [0, Math.PI, 0]);
  // the lavatory: walls round the corner, a door that swings open
  box([LAV.x0, 0, LAV.z0], [LAV.x0 + 0.05, CEILING, AFT_WALL], WALL);
  const dx0 = LAV_DOOR[0] - 0.35, dx1 = LAV_DOOR[0] + 0.35;
  box([LAV.x0, 0, LAV.z0 - 0.05], [dx0, CEILING, LAV.z0], WALL);
  box([dx1, 0, LAV.z0 - 0.05], [X, CEILING, LAV.z0], WALL);
  bbox([dx0, 1.95, LAV.z0 - 0.05], [dx1, CEILING, LAV.z0], WALL);
  solid([LAV.x0, 0, LAV.z0 - 0.05], [X, CEILING, AFT_WALL]); // nobody goes in
  bbox([LAV.x0 + 0.05, 0.0, LAV.z0 + 0.4], [X - 0.05, 0.42, AFT_WALL - 0.1], M('#ffffff', { roughness: 0.3 })); // the little sink unit
  bbox([LAV.x0 + 0.05, 1.3, AFT_WALL - 0.12], [X - 0.05, 1.9, AFT_WALL - 0.02], M('#cfe6f5', { roughness: 0.1, metalness: 0.5 })); // the mirror
  bbox([LAV.x0 + 0.06, 0.7, LAV.z0 + 0.05], [LAV.x0 + 0.4, 1.0, LAV.z0 + 0.45], M('#e9eef4', { roughness: 0.4 })); // the cabinet
  const lavPivot = add(new THREE.Group()); lavPivot.position.set(dx0, 0, LAV.z0 - 0.025);
  const lavDoor = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.95, 0.04), M('#e4e9ef', { roughness: 0.4 })); lavDoor.position.set(0.35, 0.975, 0); lavPivot.add(lavDoor);
  m.lavSign = pic(0.24, 0.16, (c, w, h, o = {}) => drawLavSign(c, w, h, o), [0.35, 1.55, -0.025], [0, Math.PI, 0], 256, { parent: lavPivot });
  m.lavFlap = new THREE.Group(); m.lavFlap.position.set(0.35, 1.25, -0.026); lavPivot.add(m.lavFlap);
  const flap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.01), DEEPM); flap.position.y = -0.03; m.lavFlap.add(flap);
  m.lavSlider = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.025, 0.012), M('#e0473a'));
  m.lavSlider.position.set(0.31, 1.2, -0.028); lavPivot.add(m.lavSlider);
  m.lavDoor = lavPivot;
  tag(lavPivot, 'lav');
  // the door is solid where it stands open (the client turns this on)
  m.lavOpenBlock = stop([dx0 - 0.03, 0, LAV.z0 - 0.75], [dx0 + 0.09, 1.95, LAV.z0 - 0.05]);
  m.lavOpenBlock.userData.collider = false;
  // two patient passengers waiting outside it
  m.waiters = [];
  for (const [x, z, c, ry] of [[0.2, 9.55, '#7ac0ff', -Math.PI / 2 - 0.6], [-0.35, 9.45, '#e8a6ff', -Math.PI / 2 - 0.3]]) {
    const g = standing({ color: c, ry });
    g.position.set(x, 0, z);
    tag(g, 'waiter');
    stop([-0.24, 0, -0.24], [0.24, 1.5, 0.24], g);
    m.waiters.push(g);
  }

  // ----- The cart -----
  const cart = add(new THREE.Group());
  const body = new THREE.Mesh(new THREE.BoxGeometry(CART_HALF.x * 2, 0.95, CART_HALF.z * 2), METAL); body.position.y = 0.52; cart.add(body);
  for (const d of [-1, 1]) { const end = new THREE.Mesh(new THREE.BoxGeometry(CART_HALF.x * 2 + 0.01, 0.9, 0.01), DEEPM); end.position.set(0, 0.52, d * (CART_HALF.z + 0.005)); cart.add(end); }
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(CART_HALF.x * 2 + 0.02, 0.06, CART_HALF.z * 2 + 0.032), SUNM); stripe.position.y = 0.8; cart.add(stripe);
  const top = pic(CART_HALF.x * 2 - 0.02, CART_HALF.z * 2 - 0.02, (c, w, h) => drawPriceCard(c, w, h), [0, 1.0, 0], [-Math.PI / 2, 0, 0], 384, { parent: cart });
  top.userData.keep = true; top.material.color.set('#aab2ba'); top.material.emissiveIntensity = 0; // (right under a lamp)
  for (const [it, x, z, col] of [['lagoon', -0.12, -0.3, '#3a8ad6'], ['midnight', 0, -0.3, '#1e3a8a'], ['seaglass', 0.12, -0.3, '#4cc38a']]) {
    const b = new THREE.Mesh(it === 'lagoon' ? new THREE.BoxGeometry(0.06, 0.12, 0.06) : new THREE.SphereGeometry(0.045, 12, 10), M(col, { roughness: 0.15, transparent: true, opacity: 0.85 }));
    b.position.set(x, 1.06, z); cart.add(b);
  }
  for (const [x, z] of [[-0.2, 0.42], [0.2, 0.42], [-0.2, -0.42], [0.2, -0.42]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 10), DARK); w.rotation.z = Math.PI / 2; w.position.set(x, 0.04, z * 0.85); cart.add(w); }
  m.brakePedal = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.06), new THREE.MeshStandardMaterial({ color: '#e0473a' }));
  m.brakePedal.position.set(0, 0.06, CART_HALF.z + 0.04); cart.add(m.brakePedal);
  const cartBlock = new THREE.Mesh(new THREE.BoxGeometry(CART_HALF.x * 2, 1.0, CART_HALF.z * 2), invisible); cartBlock.position.y = 0.5; cartBlock.position.z = CART_STOPS[0].z; cartBlock.userData.collider = true; root.add(cartBlock); // solid at its stop, not on the way there
  m.cartBlock = cartBlock;
  cart.position.set(0, 0, CART_STOPS[0].z);
  tag(cart, 'cart');
  m.cart = cart;
  cart.userData.noDrop = true;

  // ----- The bag pile in the aisle at rows 7 and 8 -----
  const pile = add(new THREE.Group());
  pile.position.set(0, 0, PILE_AT[2]);
  let k = 0;
  for (const [id, b] of Object.entries(BAGS)) {
    const big = b.cells.length;
    const o = luggage(id, b.color, id === 'guitar' ? [0.28, 0.12, 1.1] : [0.22 + big * 0.03, 0.18 + (big > 2 ? 0.06 : 0), 0.2 + big * 0.07], M);
    o.position.set(((k % 2) - 0.5) * 0.3, 0.12 + Math.floor(k / 3) * 0.2 + k * 0.004, ((k * 0.37) % 1.2) - 0.6);
    o.rotation.y = (k % 3) * 0.3 - 0.3;
    pile.add(o); k++;
  }
  const pileAim = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.8, PILE.z1 - PILE.z0), invisible); pileAim.position.y = 0.4; pile.add(pileAim);
  stop([-0.42, 0, PILE.z0 - PILE_AT[2]], [0.42, 1.3, PILE.z1 - PILE_AT[2]], pile); // too high to climb over
  tag(pile, 'pile');
  m.pile = pile;

  // ----- Faults for the cabin check (shown at the descent) -----
  function faultGroup(id, build) {
    const g = add(new THREE.Group());
    const at = faultAt(id);
    g.position.set(...at);
    build(g);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.36), invisible); g.add(hit);
    tag(g, 'fault', { fault: id });
    g.visible = false;
    m.faults[id] = g;
    return g;
  }
  faultGroup('shade', (g) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.4), M('#e3e8ee', { roughness: 0.6, side: THREE.DoubleSide })); s.rotation.y = Math.PI / 2; s.position.set(0.012, -0.05, -0.12); g.add(s); });
  faultGroup('table', (g) => tableDown(g, -g.position.y));
  faultGroup('laptop', (g) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.015, 0.2), DARK); base.position.set(0, -0.3, -0.25); g.add(base);
    const scr = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.01), DARK); scr.position.set(0, -0.2, -0.16); scr.rotation.x = -0.25; g.add(scr);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.17), glowMat('#bfe0ff', 1)); glow.position.set(0, -0.2, -0.17); glow.rotation.set(-0.25, Math.PI, 0); g.add(glow);
  });
  faultGroup('bag', (g) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.36), M('#8a5a9a', { roughness: 0.8 })); b.position.y = -0.01; g.add(b); });
  faultGroup('toy', (g) => {
    const plane3 = new THREE.Group(); plane3.position.set(0, 0.25, -0.25);
    const fus = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.16, 4, 8), M(SKY, { roughness: 0.4 })); fus.rotation.x = Math.PI / 2; plane3.add(fus);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.008, 0.05), M(CLOUD, { roughness: 0.4 })); plane3.add(wing);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.05, 0.04), M(CORAL, { roughness: 0.4 })); tail.position.set(0, 0.03, 0.09); plane3.add(tail);
    g.add(plane3); g.userData.plane = plane3;
  });
  faultGroup('recline', (g) => { g.position.set(SEAT_X.B, 0.9, rowZ(13) + 0.3); });

  furnish({ m, bk, bbox, pic, stop, M, G, X, FWD_WALL, LAV, DOORS, PA_HANDSET, cockpit, lavPivot, cart, CART_HALF, chill, boil });
  m.arrival = arrival({ add, tex, door: m.doors.L1.group, at: [-X, 0, DOORS.L1[2]] });

  // ----- The things you carry -----
  const trayMesh = (n) => {
    const g = new THREE.Group();
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.025, 0.26), M('#dfe5ec', { roughness: 0.5 })); g.add(t);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.2), M('#f4f7fa', { roughness: 0.3 })); lid.position.y = 0.04; g.add(lid);
    pic(0.12, 0.12, (c, w, h) => drawLid(c, w, h, { n }), [0, 0.074, 0], [-Math.PI / 2, 0, 0], 64, { parent: g });
    return g;
  };
  TRAYS.forEach((t, n) => { m.items[t] = add(trayMesh(n + 1)); tag(m.items[t], 'item', { item: t }); });
  {
    const g = add(new THREE.Group());
    const cb = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.34), M('#fbfcff', { roughness: 0.6 })); cb.position.y = 0.11; g.add(cb);
    for (const r of [0, Math.PI / 2]) { const rib = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.225, 0.03), CORALM); rib.position.y = 0.11; rib.rotation.y = r; g.add(rib); }
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 6, 12), CORALM); bow.position.y = 0.23; g.add(bow);
    const tagCard = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.004), SUNM); tagCard.position.set(0.12, 0.2, 0.175); g.add(tagCard);
    m.candle = new THREE.Group(); m.candle.position.y = 0.23; g.add(m.candle);
    const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 8), M(SKY)); wax.position.y = 0.04; m.candle.add(wax);
    m.flame = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), glowMat('#ffcc55', 1.8)); m.flame.position.y = 0.095; m.flame.scale.y = 1.6; m.candle.add(m.flame);
    m.candle.visible = false;
    m.items.cake = g; tag(g, 'item', { item: 'cake' });
  }
  {
    const g = add(new THREE.Group());
    const kb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.16), M('#e0473a', { roughness: 0.5 })); kb.position.y = 0.06; g.add(kb);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.05, 8, 1, true), M(SUN, { roughness: 0.5, side: THREE.DoubleSide })); crown.position.y = 0.15; g.add(crown);
    m.items.kit = g; tag(g, 'item', { item: 'kit' });
  }
  {
    const g = add(new THREE.Group());
    const pb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), M('#2a2a32', { roughness: 0.9 })); pb.position.y = 0.08; pb.scale.set(1, 1.15, 0.9); g.add(pb);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), M('#ffffff', { roughness: 0.9 })); belly.position.set(0, 0.07, -0.025); g.add(belly);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.06, 8), M('#ff7a1a', { roughness: 0.5 })); beak.rotation.x = -Math.PI / 2; beak.position.set(0, 0.12, -0.07); g.add(beak);
    for (const d of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), M(INK)); e.position.set(d * 0.025, 0.14, -0.055); g.add(e); }
    m.items.puffin = g; tag(g, 'item', { item: 'puffin' }); g.userData.hold = [0, Math.PI, 0];
  }
  {
    const g = add(new THREE.Group());
    const nb = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.2), M('#ffffff', { roughness: 0.9 })); nb.position.y = 0.04; g.add(nb);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.205, 0.02, 0.205), M(SKY, { roughness: 0.6 })); band.position.y = 0.04; g.add(band);
    m.items.napkins = g; tag(g, 'item', { item: 'napkins' });
  }

  // ===================================================================================
  // Builders
  // ===================================================================================
  function standing({ color, ry = 0, h = 1.5 }) {
    const g = add(new THREE.Group());
    g.rotation.y = ry;
    const r = 0.24;
    const b = new THREE.Mesh(new THREE.CapsuleGeometry(r, h - 2 * r, 8, 16), M(color, { roughness: 0.55 })); b.position.y = h / 2; g.add(b);
    for (const d of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), M(INK)); e.position.set(d * 0.075, h - 0.24, -r * 0.93); e.scale.z = 0.5; g.add(e); const ck = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 8), M('#ff9f9f', { roughness: 0.8 })); ck.position.set(d * 0.125, h - 0.31, -r * 0.86); ck.scale.set(1, 0.6, 0.35); ck.rotation.y = d * 0.5; g.add(ck); const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.36, 5, 10), b.material); arm.position.set(d * 0.25, h * 0.46, -0.06); arm.rotation.set(0.35, 0, d * 0.16); g.add(arm); }
    const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.007, 6, 12, Math.PI), M(INK)); mouth.position.set(0, h - 0.3, -r - 0.001); mouth.rotation.z = Math.PI; g.add(mouth);
    return g;
  }

  // ----- Bake -----
  for (const [mat, geos] of baked) {
    const geo = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    if (!geo) continue;
    const one = new THREE.Mesh(geo, mat);
    one.raycast = () => {};
    root.add(one);
  }
  const keep = [interactables, m];
  root.traverse((o) => { if (o.userData.keep) keep.push(o); });
  mergeStatic(root, keep);
  return { root, interactables, m };
}

// Where each carried thing rests in each of its places (the client puts the meshes there)
export const ITEM_SPOTS = {
  pile: [0.13, 0.88, PILE_AT[2] + 0.33],
  lav: [LAV.x0 + 0.23, 1.0, LAV.z0 + 0.25],
  bin: [binAt(PUFFIN_BIN)[0] + 0.3, 1.74, binAt(PUFFIN_BIN)[2]],
  aft: [NAPKINS[0], 1.03, NAPKINS[2] + 0.25],
};
// where a served thing sits: on the passenger's tray table, or in their lap (y: a meal tray's middle)
export function servedSpot(seat) {
  const s = SEATS[seat];
  return [s.at[0], 0.74, s.at[2] - 0.3];
}
