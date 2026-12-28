// Red-Eye's airplane: an Aurora A-900 double-decker at night, in a storm. Three decks:
//   UPPER (floor 2.9): the cockpit, the crew rest (the two pilots, asleep), the lounge (Theo)
//   MAIN (floor 0): the forward galley (Mags, the floor hatch), business (Winnie in 2A), the
//     stair, economy rows 10 to 40, the gear viewers, the aft hatch, the aft galley
//   LOWER (floor -2.4): the avionics bay (the breaker wall, the toolkit, the nose gear handle),
//     the forward hold (eight containers, Pickle), the wing box, the aft hold (the main gear)
// Night mode: cool blue light, tangerine floor-path strips, cream walls, navy seats. The
// hundreds of seats and passengers are baked into a few meshes. Units are meters; -z is the
// nose, +x the right side, y up.
import * as THREE from 'three';
import { canvasTexture } from '../kit.js';
import { mergeStatic } from '../../merge-static.js';
import { giveBacks } from '../../two-sided.js';
import { LIGHT, ROOMS, bakeLight, lamp, lit } from './light.js';
import { SKY, skyMaterial } from './sky.js';
import { partsBin, shiny } from './parts.js';
import { hideDecks } from './decks.js';
import { cutBox, roundBox } from './shapes.js';
import { bow, hose } from '../shapes.js';
import { buildRooms } from './rooms.js';
import { luggage } from './luggage.js';
import { buildCabin, buildSeats, buildPassengers, drawReflections } from './cabin.js';
import {
  MAIN, UPPER, LOWER, WING_BOX, STAIR, NET, SEATS, BUSY, rowZ, MAGS, MANIFEST, HATCH_FWD, HATCH_AFT, WINNIE, THEO, PICKLE,
  BREAKER_WALL, TOOLKIT, NOSE_HANDLE, NOSE_VIEWER, GEAR_HANDLES, GEAR_VIEWERS, COCKPIT, FLIGHT_BAG, JACKET, BUNKS, INTERPHONES,
  CONTAINERS, containerAt, WINNIE_BAG, REGISTRATION, MANIFEST_LINES,
} from './data.js';
import {
  drawCarpet, drawFabric, drawPanel, drawSign, drawText, drawBreakerWall, drawBreakerChart, drawEicas, drawRmi, drawMcp,
  drawFuelPanel, drawContainerDoor, NAVY, TANGERINE, CREAM, INK, AMBER,
} from './textures.js';
import { drawChartFace, drawKeyCard, drawHoldFloor, drawHoldWall, drawPlanks, furnish } from './decor.js';

const ROWS = [1, 2, ...Array.from({ length: 31 }, (_, i) => i + 10)];

export function buildWorld() {
  const root = new THREE.Group();
  root.name = 'red-eye';
  const interactables = [];
  const m = { items: {}, npcs: {}, containers: {}, handles: {}, viewers: {}, zz: [] };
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
  const reflections = canvasTexture(1024, 512, drawReflections); reflections.mapping = THREE.EquirectangularReflectionMapping;
  const M = (color, o = {}) => {
    const key = o.map || o.emissiveMap ? null : `${color}|${JSON.stringify(o)}`;
    if (key && cache.has(key)) return cache.get(key);
    const mat = shiny(lit(new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o })), reflections);
    if (key) { cache.set(key, mat); mat.userData.plain = Object.keys(o).every((k) => k === 'roughness' || k === 'metalness'); }
    return mat;
  };
  const glowMat = (color, k = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false });
  const invisible = new THREE.MeshBasicMaterial({ visible: false });
  const carpetTex = repeatTex(512, 512, drawCarpet);
  const fabricTex = repeatTex(256, 256, (c, w, h) => drawFabric(c, w, h));
  const panelTex = repeatTex(512, 512, (c, w, h) => drawPanel(c, w, h));
  const CARPET = M('#ffffff', { map: carpetTex, roughness: 0.95 });
  const WALL = M('#ffffff', { map: panelTex, roughness: 0.6 });
  const CEIL = M('#e8e2d4', { roughness: 0.7 });
  const SEAT = M('#ffffff', { map: fabricTex, roughness: 0.9 });

  const DARK = M('#2a2f37', { roughness: 0.6 });
  const METAL = M('#aab1ba', { roughness: 0.62, metalness: 0.2 });
  const HOLDWALL = M('#ffffff', { map: repeatTex(768, 768, drawHoldWall), roughness: 0.8 });
  const HOLDFLOOR = M('#ffffff', { map: repeatTex(512, 512, drawHoldFloor), roughness: 0.85 });
  const TANGM = M(TANGERINE, { roughness: 0.6 });
  const PANE = skyMaterial();
  const lamps = [], bin = partsBin(root, reflections), { put } = bin;

  // ----- Shapes (big ones are cut up, so the baked light has corners to land on) -----
  const cuts = (v, cell = 0.35) => Math.max(1, Math.min(200, Math.round(v / cell)));
  const tiled = (geo, sx, sy) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy); return geo; };
  const box = (min, max, mat, { collider = true, parent = root, shadow = false } = {}) => {
    const size = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
    const o = new THREE.Mesh(mat.visible === false ? new THREE.BoxGeometry(...size) : cutBox(...size, 0.4), mat);
    o.position.set((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
    if (collider) o.userData.collider = true;
    o.receiveShadow = shadow;
    return add(o, parent);
  };
  const solid = (min, max) => box(min, max, invisible);
  // solid, and never in the way of the crosshair
  const stop = (min, max, parent = root) => { const o = box(min, max, invisible, { parent }); o.raycast = () => {}; return o; };
  // a partition across the plane at z: both faces and its free end
  const partition = (z, a, b, y0, y1, mat, t) => box([a, y0, z - t / 2], [b, y1, z + t / 2], mat);
  const plane = (w, h, mat, pos, rot = [0, 0, 0], parent = root) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h, cuts(w), cuts(h)), mat);
    o.position.set(...pos); o.rotation.set(...rot);
    return add(o, parent);
  };
  const SEAM = 0.001; // pieces of floor and wall reach half a millimeter into each other, so no sky shows through a joint
  // a floor (facing up) or a ceiling (facing down), tiled every `t` meters
  const floor = (x0, x1, z0, z1, y, mat, t = 2, down = false) => {
    const geo = new THREE.PlaneGeometry(x1 - x0 + SEAM, z1 - z0 + SEAM, cuts(x1 - x0, 0.24), cuts(z1 - z0, 0.36)), uv = geo.attributes.uv, p = geo.attributes.position; // (the pattern follows the plane, so pieces of a floor line up)
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + (x0 + x1) / 2) / t, (p.getY(i) - (z0 + z1) / 2) / t);
    const o = new THREE.Mesh(geo, mat);
    o.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); o.rotation.x = down ? Math.PI / 2 : -Math.PI / 2;
    return add(o);
  };
  // the same, with a square hole for each hatch
  const holes = [[HATCH_FWD, 0.48], [HATCH_AFT, 0.38]];
  const floorWithHatches = (x0, x1, z0, z1, ...rest) => {
    let from = z0;
    for (const [[hx, , hz], r] of holes) { floor(x0, x1, from, hz - r, ...rest); floor(x0, hx - r, hz - r, hz + r, ...rest); floor(hx + r, x1, hz - r, hz + r, ...rest); from = hz + r; }
    floor(x0, x1, from, z1, ...rest);
  };
  // a wall along z at x (facing toward the middle), or along x at z (facing `face` = +1/-1)
  const wallZ = (x, z0, z1, y0, y1, mat, t = 2) => {
    const o = new THREE.Mesh(tiled(new THREE.PlaneGeometry(z1 - z0 + SEAM, y1 - y0 + SEAM, cuts(z1 - z0), cuts(y1 - y0)), (z1 - z0) / t, 1), mat);
    o.position.set(x, (y0 + y1) / 2, (z0 + z1) / 2); o.rotation.y = x > 0 ? -Math.PI / 2 : Math.PI / 2;
    return add(o);
  };
  const wallX = (z, x0, x1, y0, y1, mat, face = 1, t = 2) => {
    const o = new THREE.Mesh(tiled(new THREE.PlaneGeometry(x1 - x0 + SEAM, y1 - y0 + SEAM, cuts(x1 - x0), cuts(y1 - y0)), (x1 - x0) / t, 1), mat);
    o.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); o.rotation.y = face > 0 ? 0 : Math.PI;
    return add(o);
  };
  const pic = (w, h, draw, pos, rot = [0, 0, 0], px = 512, { parent = root, glow = false } = {}) => {
    const t = tex(px, Math.max(2, Math.round((px * h) / w)), draw);
    const mat = glow ? new THREE.MeshBasicMaterial({ map: t, toneMapped: false }) : M('#ffffff', { map: t, roughness: 0.7, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.12 });
    const o = plane(w, h, mat, pos, rot, parent);
    o.userData.tex = t;
    return o;
  };
  const screen = (w, h, draw, pos, rot, px = 512, parent = root) => pic(w, h, draw, pos, rot, px, { parent, glow: true });
  const sign = (w, h, opts, pos, rot) => pic(w, h, (c, cw, ch) => drawSign(c, cw, ch, opts), pos, rot, 512, { glow: Boolean(opts.glow) });

  // ----- Baked meshes: seats, passengers, window panes (one mesh per material) -----
  const bk = (geo, mat, pos, rot, scale) => put(geo, mat, pos, rot, scale);
  const G = {
    box: new THREE.BoxGeometry(1, 1, 1),
    sphere: new THREE.SphereGeometry(1, 14, 10),
    cap: new THREE.CapsuleGeometry(1, 1, 6, 14),
    cyl: new THREE.CylinderGeometry(1, 1, 1, 14),
    torus: bow(1, 0.28, 8, 20, Math.PI * 1.55),
    ring: new THREE.TorusGeometry(1, 0.12, 6, 20),
  };
  const bbox = (min, max, mat) => {
    const size = [0, 1, 2].map((k) => max[k] - min[k]), mid = [0, 1, 2].map((k) => (min[k] + max[k]) / 2);
    if (Math.max(...size) > 0.6) put(cutBox(...size, 0.4), mat, mid); else put(G.box, mat, mid, null, size);
  };

  // ----- Light: night mode -----
  m.hemi = add(new THREE.HemisphereLight('#b8c8ff', '#2c2440', 1.25));
  // (these are for whoever walks about, and take on the light of the room you're in: client.js.
  // What stays put has its light baked in: light.js)
  m.key = add(new THREE.DirectionalLight('#ffffff', 0)); m.key.position.set(3, 10, 4);
  m.rim = add(new THREE.DirectionalLight('#ffffff', 0)); m.rim.position.set(-6, 3, -5);
  m.flash = add(new THREE.AmbientLight('#dfe6ff', 0));

  // ===================================================================================
  // MAIN DECK
  // ===================================================================================
  const { x0, x1 } = MAIN;
  floorWithHatches(x0, x1, MAIN.z0, MAIN.z1, 0, CARPET, 2);
  solid([x0, -0.35, MAIN.z0], [x1, 0, MAIN.z1]); // the main deck floor (the holds' ceiling)
  floorWithHatches(-LOWER.x1, LOWER.x1, LOWER.z0, LOWER.z1, -0.35, HOLDWALL, 2, true); // seen from the holds
  // walls, with the window band and panels
  for (const x of [x0, x1]) {
    solid([x < 0 ? x - 0.3 : x, 0, MAIN.z0], [x < 0 ? x : x + 0.3, MAIN.ceil, MAIN.z1]);
  }
  wallX(MAIN.z0, x0, x1, 0, MAIN.ceil, WALL, 1);
  wallX(MAIN.z1, x0, x1, 0, MAIN.ceil, WALL, -1);
  solid([x0, 0, MAIN.z0 - 0.3], [x1, MAIN.ceil, MAIN.z0]);
  solid([x0, 0, MAIN.z1], [x1, MAIN.ceil, MAIN.z1 + 0.3]);
  // the ceiling (with the stair's opening up to the upper deck)
  const op = { x0: STAIR.x0 - 0.05, x1: STAIR.x1 + 0.05, z0: STAIR.zTop, z1: UPPER.z1 };
  for (const [a, b, c, d] of [[x0, x1, MAIN.z0, op.z0], [x0, op.x0, op.z0, op.z1], [op.x1, x1, op.z0, op.z1], [x0, x1, op.z1, MAIN.z1]]) {
    solid([a, MAIN.ceil, c], [b, UPPER.floor, d]).userData.blocksAim = true; // (business and economy draw their own ceilings: nothing upstairs can be used through them)
  }
  // (economy and business have their own, vaulted: cabin.js)
  for (const [a, b, c, d] of [[x0, x1, MAIN.z0, -23.0], [x0, x1, -17.03, op.z0], [x0, op.x0, op.z0, op.z1], [op.x1, x1, op.z0, op.z1], [x0, x1, op.z1, -9.6], [x0, x1, 23.0, MAIN.z1]]) floor(a, b, c, d, MAIN.ceil, CEIL, 3, true);
  // mood lighting: blue strips along the ceiling, tangerine path lights along the floor
  const path = glowMat(TANGERINE, 1.4);
  for (const s of [-1, 1]) {
    bbox([s * 0.95 - 0.015, 0.005, -9.3], [s * 0.95 + 0.015, 0.02, 21.5], path);
    bbox([s * 1.95 - 0.015, 0.005, -9.3], [s * 1.95 + 0.015, 0.02, 21.5], path);
  }
  // the long strips you aim at to look out of the windows (their frames and glass: cabin.js)
  for (const s of [-1, 1]) {
    const strip = box([s > 0 ? 3.02 : -3.24, 0.85, -23], [s > 0 ? 3.24 : -3.02, 1.65, 21.5], invisible, { collider: false });
    tag(strip, 'window', { side: s });
  }
  // exit doors: L1/R1 by the galley, L2/R2 by the stair, L3/R3 at the back
  for (const z of [-23.9, -12.0, 22.6]) for (const s of [-1, 1]) {
    sign(0.4, 0.14, { text: 'EXIT', bg: '#2a0d06', fg: '#ffd2b8', accent: null, glow: true }, [s * 3.2, 2.2, z], [0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0]);
    bbox([s > 0 ? 3.202 : -3.262, 2.13, z - 0.2], [s > 0 ? 3.262 : -3.202, 2.27, z + 0.2], DARK); // (the lamp box behind it)
  }

  // ----- The cabin: walls, windows, bins, ceilings -----
  const STRIP = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  // (a reading lamp's beam: soft at its sides, and gone by the time you stand in it)
  const BEAM = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.23, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  BEAM.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying float vBeam;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\n  vBeam = pow(abs(dot(normalize(normalMatrix * normal), normalize(mvPosition.xyz))), 1.3) * smoothstep(0.5, 2.4, length(mvPosition.xyz));');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying float vBeam;\nvoid main() {').replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.a *= vBeam;');
  };
  const kit = { put, M, tex, repeatTex, glowMat, lamps, pic, STRIP, BEAM, SEAT, WALL };
  buildCabin(kit);
  // the path along the floor
  for (const s of [-1, 1]) for (const x of [0.95, 1.95]) lamps.push(lamp('economy', [s * x, 0.03, -9.3], TANGERINE, 0.5, 0.55, { b: [s * x, 0.03, 21.5] }));

  // ----- Seats -----
  buildSeats(kit);
  for (const [id, s] of Object.entries(SEATS)) {
    if (s.pilot) continue;
    const z = rowZ(s.row);
    // the cushion you aim at to sit down
    const hit = box([s.at[0] - 0.24, 0.3, z - 0.26], [s.at[0] + 0.24, 0.56, z + 0.2], invisible, { collider: false });
    if (!BUSY.includes(id)) tag(hit, 'seat', { seat: id });
  }
  // seatbacks and passengers are solid; the cushions aren't, so you can shuffle along a row (and
  // through an empty middle row to the other aisle). m.rows: seats solid as a whole (the pilots'),
  // let go while you sit in one and solid again once you've stepped out.
  m.rows = [];
  for (const r of ROWS) {
    const z = rowZ(r), biz = r <= 2, front = biz ? 0.25 : 0.21, back = biz ? 0.45 : 0.37;
    const blocks = biz ? [[-3.15, -1.62], [-0.78, 0.78], [1.62, 3.15]] : [[-3.15, -1.97], [-0.92, 0.92], [1.97, 3.15]];
    for (const [a, b] of blocks) stop([a, 0, z + front], [b, 1.25, z + back]);
  }
  sign(0.5, 0.16, { text: 'ROWS 1-2', bg: NAVY, fg: CREAM }, [-1.2, 2.2, -22.9], [0, 0, 0]); for (const x of [-1.38, -1.02]) bbox([x - 0.008, 2.27, -22.912], [x + 0.008, 2.56, -22.902], METAL);

  // ----- Passengers (sleepy, friendly blobs; Winnie is her own: she talks) -----
  buildPassengers(kit);
  for (const id of BUSY) { const [x] = SEATS[id].at, z = rowZ(SEATS[id].row); stop([x - 0.24, 0, z - 0.26], [x + 0.24, 1.3, z + 0.2]); }
  // ----- The forward galley -----
  solid([-3.25, 0, -28], [-2.3, 2.1, -24.6]);
  solid([-1.6, 0, -28], [1.6, 1.0, -27.3]);
  stop([-1.55, 1.5, -28], [1.55, 1.95, -27.7]); // the shelf over the counter
  solid([2.5, 0, -28], [3.25, 1.0, -26.6]);
  // the manifest on its clipboard
  const clip = add(new THREE.Group());
  clip.position.set(...MANIFEST);
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.012, 0.34), M('#9a6a3a', { roughness: 0.7 }));
  board.position.y = -0.02 + 0.006; clip.add(board);
  pic(0.22, 0.3, (c, w, h) => drawText(c, w, h, { title: 'HOLD LOADING', lines: MANIFEST_LINES.slice(2, 12).map((l) => l.replace(/\s+/g, ' ')), size: 0.05, mono: true }), [0, -0.005, 0.01], [-Math.PI / 2, 0, 0], 256, { parent: clip });
  tag(clip, 'manifest');
  // the floor hatch to the avionics bay, its card reader, and the ladder down
  const hatchPivot = add(new THREE.Group());
  hatchPivot.position.set(HATCH_FWD[0], 0.01, HATCH_FWD[2] - 0.5);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.03, 1.0), M('#7d848d', { roughness: 0.6, metalness: 0.3 }));
  plate.position.set(0, 0, 0.5); hatchPivot.add(plate);
  const stripe = pic(0.9, 0.9, (c, w, h) => { c.fillStyle = '#7d848d'; c.fillRect(0, 0, w, h); c.strokeStyle = '#f2c230'; c.lineWidth = w * 0.05; c.strokeRect(w * 0.04, h * 0.04, w * 0.92, h * 0.92); c.fillStyle = INK; c.font = `700 ${w * 0.1}px 'Barlow Condensed', sans-serif`; c.textAlign = 'center'; c.fillText('CREW ONLY', w / 2, h * 0.45); c.font = `600 ${w * 0.07}px 'Barlow Condensed', sans-serif`; c.fillText('E/E BAY ACCESS', w / 2, h * 0.6); }, [0, 0.017, 0.5], [-Math.PI / 2, 0, 0], 256, { parent: hatchPivot });
  stripe.userData.keep = true;
  tag(hatchPivot, 'hatch', { which: 'fwd' });
  m.hatchFwd = hatchPivot; hatchPivot.userData.noDrop = true; // (nothing gets set down on a lid that opens)
  const reader = add(new THREE.Group());
  reader.position.set(0.75, 0, HATCH_FWD[2] - 0.6);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8), METAL); pole.position.y = 0.45; reader.add(pole);
  const readerBox = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.06), DARK); readerBox.position.y = 0.95; reader.add(readerBox);
  m.readerLamp = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff3a2a', toneMapped: false }));
  m.readerLamp.position.set(0, 1.0, 0.035); reader.add(m.readerLamp);
  tag(reader, 'hatch', { which: 'fwd' });
  // when a hatch is open: two yellow posts and a guard rail round the hole (you climb down with E)
  function guard(at, r) {
    const g = add(new THREE.Group());
    g.position.set(at[0], 0, at[2]);
    const e = r + 0.05; for (const [x, z] of [[-e, e], [e, e]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.95, 8), M('#f2c230', { roughness: 0.5 })); p.position.set(x, 0.47, z); g.add(p); }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(e * 2, 0.04, 0.04), M('#f2c230', { roughness: 0.5 })); rail.position.set(0, 0.92, e); g.add(rail);
    const block = new THREE.Mesh(new THREE.BoxGeometry(r * 2, 1.0, r * 2), invisible); block.position.set(0, 0.5, 0); g.add(block); // (what the crosshair finds)
    g.userData.wall = stop([-r, 0, -r - 0.05], [r, 2.2, r], g); // nobody walks over the hole, or climbs on top of its rail
    g.userData.wall.userData.collider = false; // (client.js: once you're clear of it)
    return g;
  }
  m.guardFwd = guard(HATCH_FWD, 0.5); m.guardFwd.visible = false;
  tag(m.guardFwd, 'ladder-down', { which: 'fwd' });
  // the interphones
  for (const [k, at] of Object.entries(INTERPHONES)) {
    const g = add(new THREE.Group()); g.position.set(...at);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.26, 0.12), M('#d9d4ca', { roughness: 0.5 })); base.position.x = 0.0125; g.add(base);
    const hand = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.16, 4, 8), DARK); hand.position.set(-0.04, 0, 0); g.add(hand);
    tag(g, 'interphone', { where: k });
    sign(0.3, 0.1, { text: 'INTERPHONE · H', bg: NAVY, fg: CREAM, accent: TANGERINE }, [at[0], at[1] + 0.25, at[2]], [0, -Math.PI / 2, 0]);
    bbox([at[0] + 0.002, at[1] + 0.2, at[2] - 0.15], [at[0] + 0.052, at[1] + 0.3, at[2] + 0.15], DARK);
  }
  // Mags
  m.npcs.mags = npc({ at: MAGS, color: '#f0a678', coat: NAVY, ry: Math.PI / 2 + 0.5, h: 1.55, scarf: TANGERINE });
  tag(m.npcs.mags, 'mags');
  stop([MAGS[0] - 0.27, 0, MAGS[2] - 0.27], [MAGS[0] + 0.27, 1.55, MAGS[2] + 0.27]);
  // her key card, clipped to the jacket with its printed side out
  m.cardHand = add(new THREE.Group(), m.npcs.mags); m.cardHand.position.set(0.12, 0.765, -0.2655); m.cardHand.rotation.y = Math.PI - 0.43; // clipped to her jacket, under the knot of the scarf
  { const map = tex(324, 204, drawKeyCard), put = (geo, mat, y, z) => { const o = add(new THREE.Mesh(geo, mat), m.cardHand); o.position.set(0, y, z); }; put(new THREE.BoxGeometry(0.086, 0.056, 0.005), M('#dfe4ee', { roughness: 0.5 }), 0, 0); put(new THREE.PlaneGeometry(0.082, 0.052), new THREE.MeshStandardMaterial({ map, roughness: 0.6, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.25 }), 0, 0.0032); put(new THREE.BoxGeometry(0.02, 0.024, 0.012), METAL, 0.034, 0); }
  sign(0.9, 0.22, { text: 'FORWARD GALLEY', sub: 'AURORA AIR · A-900', bg: NAVY, fg: CREAM }, [0, 2.2, -27.98], [0, 0, 0]);
  // the galley curtain (open) and business sign
  for (const s of [-1, 1]) { stop([s * 2.4 - 0.3, 0, -23.08], [s * 2.4 + 0.3, 2.35, -22.95]); }

  // ----- Business: Winnie in 2A -----
  const win = add(new THREE.Group());
  win.position.set(WINNIE[0], 0, rowZ(2) - 0.02);
  win.add(blobGroup({ color: '#edb893', h: 0.82, top: '#b98ac6', bun: '#c8c5cd', glasses: true }));
  tag(win, 'winnie');
  m.npcs.winnie = win;
  sign(0.32, 0.12, { text: '2A', bg: NAVY, fg: CREAM }, [-1.978, 2.12, rowZ(2) + 0.2], [0, Math.PI / 2, 0]);

  // ----- The stair lobby: the stair up, the lavatories -----
  const stepH = UPPER.floor / STAIR.steps, stepD = (STAIR.zBottom - STAIR.zTop) / STAIR.steps;
  for (let k = 1; k <= STAIR.steps; k++) {
    const za = STAIR.zBottom - stepD * k, zb = STAIR.zBottom - stepD * (k - 1);
    box([STAIR.x0, 0, za], [STAIR.x1, stepH * k, zb], CARPET);
    for (const s of [-1, 1]) solid([s > 0 ? STAIR.x1 : STAIR.x0 - 0.06, 0, za], [s > 0 ? STAIR.x1 + 0.06 : STAIR.x0, stepH * k + 0.9, zb]);
  }
  for (const s of [-1, 1]) {
    // the lavatories
    box([s > 0 ? 1.9 : x0, 0, -17.0], [s > 0 ? x1 : -1.9, MAIN.ceil, -14.0], WALL);
    sign(0.36, 0.12, { text: 'LAV', bg: NAVY, fg: CREAM }, [s * 1.885, 2.06, -15.5], [0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0]);
    // the bulkhead into economy, with the dark entertainment screens
    box([s > 0 ? 1.97 : x0, 0, -9.6], [s > 0 ? x1 : -1.97, MAIN.ceil, -9.45], WALL);
  }
  box([-0.92, 0, -9.6], [0.92, MAIN.ceil, -9.45], WALL);
  screen(0.9, 0.5, (c, w, h) => { c.fillStyle = '#05080c'; c.fillRect(0, 0, w, h); c.fillStyle = '#3a4a6a'; c.font = `600 ${h * 0.12}px 'Barlow Condensed', sans-serif`; c.textAlign = 'center'; c.fillText('ENTERTAINMENT UNAVAILABLE', w / 2, h * 0.5); }, [0, 1.6, -9.44], [0, 0, 0], 256);
  sign(0.9, 0.2, { text: 'UPPER DECK', sub: 'LOUNGE · FLIGHT DECK', bg: NAVY, fg: CREAM }, [0, 2.25, -11.5], [0, 0, 0]);
  sign(0.6, 0.16, { text: 'ECONOMY', bg: NAVY, fg: CREAM }, [0, 2.25, -9.62], [0, Math.PI, 0]);

  // ----- Economy: the gear viewers, the aft hatch -----
  for (const [k, at] of Object.entries(GEAR_VIEWERS)) {
    const g = add(new THREE.Group()); g.position.set(at[0], 0.008, at[2]);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 8, 24), METAL); ring.rotation.x = -Math.PI / 2; g.add(ring);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.13, 24), M('#0a1420', { emissive: '#203a5a', emissiveIntensity: 0.6, roughness: 0.1 }));
    lens.rotation.x = -Math.PI / 2; g.add(lens);
    m.viewers[k] = lens;
    tag(g, 'viewer', { which: k });
  }
  const aftPivot = add(new THREE.Group());
  aftPivot.position.set(HATCH_AFT[0], 0.01, HATCH_AFT[2] - 0.4);
  const aftPlate = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.03, 0.8), M('#7d848d', { roughness: 0.6, metalness: 0.3 }));
  aftPlate.position.set(0, 0, 0.4); aftPivot.add(aftPlate);
  pic(0.74, 0.74, (c, w, h) => { c.fillStyle = '#7d848d'; c.fillRect(0, 0, w, h); c.strokeStyle = '#f2c230'; c.lineWidth = w * 0.05; c.strokeRect(w * 0.04, h * 0.04, w * 0.92, h * 0.92); c.fillStyle = '#1a1d22'; c.fillRect(w * 0.44, h * 0.44, w * 0.12, h * 0.12); c.fillStyle = INK; c.font = `700 ${w * 0.09}px 'Barlow Condensed', sans-serif`; c.textAlign = 'center'; c.fillText('AFT CARGO ACCESS', w / 2, h * 0.3); c.font = `600 ${w * 0.065}px 'Barlow Condensed', sans-serif`; c.fillText('T-HANDLE REQUIRED', w / 2, h * 0.75); }, [0, 0.017, 0.4], [-Math.PI / 2, 0, 0], 256, { parent: aftPivot });
  m.socketHandle = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.2, 8), METAL); shaft.position.y = 0.1; m.socketHandle.add(shaft);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.22, 8), TANGM); bar.rotation.z = Math.PI / 2; bar.position.y = 0.2; m.socketHandle.add(bar);
  m.socketHandle.position.set(0, 0, 0.4); m.socketHandle.visible = false; aftPivot.add(m.socketHandle);
  tag(aftPivot, 'hatch', { which: 'aft' });
  m.hatchAft = aftPivot; aftPivot.userData.noDrop = true;
  m.guardAft = guard(HATCH_AFT, 0.4); m.guardAft.visible = false;
  tag(m.guardAft, 'ladder-down', { which: 'aft' });

  // ----- The aft galley -----
  solid([-3.25, 0, 28.9], [3.25, 1.0, 30]); stop([-3.25, 1.0, 29.2], [3.25, MAIN.ceil, 30]);
  for (const s of [-1, 1]) solid([s > 0 ? 2.4 : -3.25, 0, 25.5], [s > 0 ? 3.25 : -2.4, 1.0, 28.9]);
  for (let i = 0; i < 3; i++) solid([-1.2 + i * 0.85, 0, 28.0], [-0.85 + i * 0.85, 1.0, 28.88]);
  sign(0.9, 0.22, { text: 'AFT GALLEY', bg: NAVY, fg: CREAM }, [0, 2.3, 29.18], [0, Math.PI, 0]);

  // ===================================================================================
  // UPPER DECK
  // ===================================================================================
  const U = UPPER;
  floor(U.x0, U.x1, U.z0, op.z0, U.floor, CARPET, 2);
  floor(U.x0, op.x0, op.z0, op.z1, U.floor, CARPET, 2);
  floor(op.x1, U.x1, op.z0, op.z1, U.floor, CARPET, 2);
  floor(U.x0, U.x1, -24.6, U.z1, U.ceil, CEIL, 3, true); floor(U.x0, U.x1, U.z0, -24.6, U.ceil, M('#6d7788', { roughness: 0.8 }), 3, true);
  solid([U.x0, U.ceil, U.z0], [U.x1, U.ceil + 0.3, U.z1]);
  for (const x of [U.x0, U.x1]) {
    solid([x < 0 ? x - 0.3 : x, U.floor, U.z0], [x < 0 ? x : x + 0.3, U.ceil, U.z1]);
  }
  wallX(U.z1, U.x0, U.x1, U.floor, U.ceil, WALL, -1);
  solid([U.x0, U.floor, U.z1], [U.x1, U.ceil, U.z1 + 0.3]);
  solid([U.x0, U.floor, U.z0 - 0.3], [U.x1, U.ceil, U.z0]);
  // railings round the stair's opening
  for (const s of [-1, 1]) {
    solid([s > 0 ? op.x1 : op.x0 - 0.05, U.floor, op.z0 - 0.004], [s > 0 ? op.x1 + 0.05 : op.x0, U.floor + 1.0, op.z1]);
  }

  // ----- The lounge: Theo on the sofa, a little bar -----
  for (const s of [-1, 1]) solid([s > 0 ? 1.85 : U.x0, U.floor, -19.6], [s > 0 ? U.x1 : -1.85, U.floor + 0.45, -16.8]);
  solid([-2.4, U.floor, -13.8], [-1.6, U.floor + 1.05, -11.0]);
  sign(1.0, 0.24, { text: 'SKY LOUNGE', bg: NAVY, fg: CREAM }, [0, U.floor + 1.75, -10.012], [0, Math.PI, 0]);
  const theo = add(new THREE.Group());
  theo.position.set(THEO[0], U.floor, THEO[2]);
  theo.add(blobGroup({ color: '#d79a6c', h: 0.6, r: 0.17, seatY: 0.45, ry: Math.PI / 2, top: '#4f9a62', stripes: '#ffd86b', hair: '#3a2519', dino: true }));
  // The Spotter's Guide to the Aurora A-900: fat, battered, its cover toward you
  const book = new THREE.Group(); book.position.set(-0.24, 0.75, 0); book.rotation.set(0, Math.PI / 2, -0.4); theo.add(book);
  const bookPart = (geo, mat, pos, rot = [0, 0, 0]) => { const o = new THREE.Mesh(geo, mat); o.position.set(...pos); o.rotation.set(...rot); book.add(o); };
  bookPart(new THREE.BoxGeometry(0.186, 0.246, 0.04), M('#efe4c8', { roughness: 0.95 }), [0.003, 0, 0]);
  for (const s of [-1, 1]) bookPart(new THREE.BoxGeometry(0.2, 0.26, 0.006), M('#b8431f', { roughness: 0.7 }), [0, 0, s * 0.0225]);
  bookPart(new THREE.BoxGeometry(0.007, 0.26, 0.05), M('#8f3318', { roughness: 0.7 }), [0.0995, 0, 0]);
  bookPart(new THREE.PlaneGeometry(0.2, 0.26), new THREE.MeshStandardMaterial({ roughness: 0.75, map: tex(400, 520, (c, w, h) => {
    c.fillStyle = '#e8642c'; c.fillRect(0, 0, w, h); c.fillStyle = '#c94f1e'; c.fillRect(0, 0, w * 0.07, h);
    c.fillStyle = '#17284d'; c.fillRect(w * 0.13, h * 0.31, w * 0.8, h * 0.43); c.fillStyle = '#ffd86b'; c.beginPath(); c.arc(w * 0.75, h * 0.42, h * 0.05, 0, 7); c.fill();
    /* the airplane on it: two decks, four engines */
    c.save(); c.translate(w * 0.53, h * 0.55); c.rotate(-0.16); c.fillStyle = '#f6efe0'; c.beginPath(); c.ellipse(0, 0, w * 0.31, h * 0.055, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(w * 0.2, -h * 0.03); c.lineTo(w * 0.33, -h * 0.15); c.lineTo(w * 0.36, -h * 0.15); c.lineTo(w * 0.31, 0); c.fill();
    c.fillStyle = '#e8642c'; c.fillRect(-w * 0.25, h * 0.012, w * 0.52, h * 0.01); c.fillStyle = '#17284d'; for (let i = 0; i < 11; i++) { c.fillRect(-w * 0.2 + i * w * 0.036, -h * 0.028, w * 0.014, h * 0.012); c.fillRect(-w * 0.2 + i * w * 0.036, -h * 0.006, w * 0.014, h * 0.012); }
    c.fillStyle = '#c9d3e2'; c.beginPath(); c.moveTo(-w * 0.07, h * 0.02); c.lineTo(w * 0.09, h * 0.13); c.lineTo(w * 0.14, h * 0.13); c.lineTo(w * 0.09, h * 0.02); c.fill(); c.fillStyle = '#8fa0b8'; for (const [x, y] of [[-0.03, 0.062], [0.02, 0.1]]) { c.beginPath(); c.ellipse(w * x, h * y, w * 0.05, h * 0.018, 0, 0, 7); c.fill(); } c.restore();
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff6df'; c.font = `700 ${h * 0.072}px 'Barlow Condensed', sans-serif`; c.fillText("THE SPOTTER'S GUIDE", w * 0.53, h * 0.1, w * 0.8); c.font = `600 ${h * 0.045}px 'Barlow Condensed', sans-serif`; c.fillText('TO THE AURORA', w * 0.53, h * 0.17, w * 0.8); c.font = `800 ${h * 0.09}px 'Barlow Condensed', sans-serif`; c.fillText('A-900', w * 0.53, h * 0.245, w * 0.8);
    /* signed, and read four times: worn corners and a crease */
    c.strokeStyle = '#17284d'; c.lineWidth = 5; c.beginPath(); c.moveTo(w * 0.42, h * 0.86); c.bezierCurveTo(w * 0.5, h * 0.76, w * 0.52, h * 0.95, w * 0.6, h * 0.84); c.bezierCurveTo(w * 0.66, h * 0.8, w * 0.68, h * 0.92, w * 0.86, h * 0.82); c.stroke();
    c.fillStyle = '#efe0c0'; for (const [x, y, q] of [[w, 0, 26], [w, h, 34], [0, h, 20]]) { c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); } c.strokeStyle = 'rgba(255, 236, 205, 0.55)'; c.lineWidth = 3; c.beginPath(); c.moveTo(w * 0.8, h); c.lineTo(w, h * 0.86); c.stroke();
  }) }), [0, 0, -0.0265], [0, Math.PI, 0]);
  tag(theo, 'theo');
  stop([THEO[0] - 0.18, U.floor + 0.4, THEO[2] - 0.18], [THEO[0] + 0.18, U.floor + 1.08, THEO[2] + 0.18]);
  m.npcs.theo = theo;

  // ----- The crew rest: two bunks, the pilots asleep -----
  partition(-20.5, U.x0, -0.5, U.floor, U.ceil, WALL, 0.1); partition(-20.5, 0.5, U.x1, U.floor, U.ceil, WALL, 0.1);
  sign(0.7, 0.16, { text: 'CREW REST', sub: 'QUIET PLEASE', bg: NAVY, fg: CREAM }, [0.98, U.floor + 1.62, -20.438], [0, 0, 0]);
  for (const s of [-1, 1]) {
    const xa = s > 0 ? 1.15 : U.x0, xb = s > 0 ? U.x1 : -1.15;
    solid([xa, U.floor, -24.4], [xb, U.ceil, -21.4]);
  }
  for (const [k, at] of Object.entries(BUNKS)) {
    const g = add(new THREE.Group());
    g.position.set(at[0], U.floor + 0.52, -22.9);
    g.add(pilotLying(...(k === 'capt' ? ['#a8693f', '#2c1c14', '#3a5a8a'] : ['#cf9468', '#1d1d28', '#7a4a6a', true])));
    tag(g, 'pilot', { who: k });
    m.npcs[k] = g;
    const zz = makeZz(); zz.position.set(at[0], U.floor + 1.05, -23.45); add(zz); m.zz.push(zz);
  }
  // the captain's jacket on a hanger on its hook: lapels, six buttons, four gold stripes on each sleeve and shoulder
  {
    const [x, y, z] = JACKET, navy = M('#24365c', { roughness: 0.85 }), fold = M('#30477a', { roughness: 0.8 }), dark = M('#121a2e', { roughness: 0.9 }), gold = M('#e0b85a', { roughness: 0.3, metalness: 0.6 });
    const put = (geo, mat, [a, b, c], rot, scale) => bk(geo, mat, [x + a, y + b, z + c], rot, scale), flat = [0, 0, 0];
    const cloth = (points, deep, soft = 0) => new THREE.ExtrudeGeometry(new THREE.Shape(points.map((p) => new THREE.Vector2(...p))), { depth: deep, bevelEnabled: soft > 0, bevelThickness: soft, bevelSize: soft, bevelSegments: 3 });
    const both = (points) => [...points, ...[...points].reverse().map(([a, b]) => [-a, b])];
    put(cloth([...both([[0.06, 0.1], [0.2, 0.05], [0.225, 0], [0.205, -0.14], [0.185, -0.33], [0.215, -0.64]]), [0, -0.2]], 0.07, 0.012), navy, [0, 0, -0.035]);
    put(cloth(both([[0.07, 0.112], [0.06, -0.24]]), 0.012), dark, [0, 0, 0.022]);
    for (const s of [-1, 1]) {
      put(cloth([[0.055, 0.105], [0.1, 0.02], [0.125, -0.005], [0.098, -0.03], [0.1, -0.045], [0, -0.225]].map(([a, b]) => [a * s, b]), 0.01), fold, [0, 0, -0.057]);
      const lean = 0.09, down = (t) => [s * (0.262 + Math.sin(lean) * t), -0.22 - Math.cos(lean) * t, 0], turn = [0, 0, s * lean];
      put(new THREE.CylinderGeometry(0.052, 0.047, 0.46, 20), navy, down(0), turn, [1, 1, 0.8]); put(new THREE.SphereGeometry(0.052, 18, 12), navy, down(-0.225), turn, [1, 1, 0.8]);
      for (let i = 0; i < 4; i++) put(new THREE.CylinderGeometry(0.0502, 0.0502, 0.011, 20), gold, down(0.13 + i * 0.024), turn, [1, 1, 0.8]);
      const slope = -s * 0.343; put(G.box, dark, [s * 0.135, 0.09, 0], [0, 0, slope], [0.11, 0.014, 0.05]); for (let i = 0; i < 4; i++) { const t = (i - 1.5) * 0.02; put(G.box, gold, [s * 0.135 + t * Math.cos(slope) - Math.sin(slope) * 0.008, 0.09 + t * Math.sin(slope) + Math.cos(slope) * 0.008, 0], [0, 0, slope], [0.009, 0.005, 0.052]); }
      for (const v of [-0.28, -0.37, -0.46]) put(G.sphere, gold, [s * 0.055, v, -0.048], flat, [0.013, 0.013, 0.007]);
      put(roundBox(0.1, 0.03, 0.012, 0.005), fold, [s * 0.13, -0.475, -0.049]);
    }
    put(G.box, M('#ffe27a', { roughness: 0.9 }), [0.13, -0.445, -0.049], [0, 0, 0.12], [0.05, 0.05, 0.003]); // the note in her pocket
    put(roundBox(0.075, 0.022, 0.008, 0.003), M('#e9e4d6', { roughness: 0.5 }), [0.135, -0.12, -0.049]); put(G.sphere, gold, [-0.135, -0.12, -0.049], flat, [0.013, 0.013, 0.007]); for (const s of [-1, 1]) put(roundBox(0.045, 0.011, 0.006, 0.003), gold, [-0.135 + s * 0.032, -0.117, -0.049], [0, 0, s * 0.12]);
    put(G.cyl, M('#a9713f', { roughness: 0.6 }), [0, 0.09, 0], [0, 0, Math.PI / 2], [0.011, 0.13, 0.011]); put(G.cyl, METAL, [0, 0.132, 0], flat, [0.0045, 0.092, 0.0045]); put(bow(0.02, 0.0045, 8, 24, Math.PI * 1.5), METAL, [0, 0.198, 0], [0, 0, -Math.PI / 2]);
    put(roundBox(0.06, 0.1, 0.014, 0.006), METAL, [0, 0.2, 0.063]); put(G.cyl, METAL, [0, 0.204, 0.018], [Math.PI / 2, 0, 0], [0.009, 0.09, 0.009]); put(G.sphere, METAL, [0, 0.204, -0.028], flat, [0.016, 0.016, 0.016]);
    const jacket = add(new THREE.Group()), all = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.92, 0.16), invisible); jacket.position.set(x, y, z); all.position.y = -0.22; jacket.add(all); tag(jacket, 'jacket');
  }
  // her flight bag
  const fbag = add(new THREE.Group());
  fbag.position.set(...FLIGHT_BAG);
  const bagBody = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.36, 0.22), M('#1a1a1e', { roughness: 0.5 }));
  bagBody.position.y = 0.18; fbag.add(bagBody);
  m.bagLid = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.03, 0.23), M('#2a2a30', { roughness: 0.5 }));
  m.bagLid.position.y = 0.37; fbag.add(m.bagLid);
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.01), M('#c9a24a', { roughness: 0.3, metalness: 0.7 }));
  lock.position.set(0, 0.3, 0.115); fbag.add(lock);
  tag(fbag, 'flightbag');
  stop([FLIGHT_BAG[0] - 0.23, U.floor, FLIGHT_BAG[2] - 0.115], [FLIGHT_BAG[0] + 0.23, U.floor + 0.385, FLIGHT_BAG[2] + 0.115]);

  // ----- The cockpit -----
  partition(-24.6, U.x0, -0.5, U.floor, U.ceil, WALL, 0.1); partition(-24.6, 0.5, U.x1, U.floor, U.ceil, WALL, 0.1);
  const door = add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.0, 0.05), M('#9aa3ad', { roughness: 0.5 })));
  door.position.set(0.5 + 0.03, U.floor + 1.0, -24.09); door.rotation.y = Math.PI / 2;
  stop([0.5, U.floor, -24.55], [0.56, U.floor + 2.0, -23.64]);
  sign(0.6, 0.14, { text: 'FLIGHT DECK', bg: NAVY, fg: CREAM }, [-0.85, U.floor + 1.62, -24.538], [0, 0, 0]);
  // the nose: solid in front, beside the windscreen, and at the side consoles
  for (const s of [-1, 1]) {
    solid([s > 0 ? 1.9 : U.x0, U.floor, -28], [s > 0 ? U.x1 : -1.9, U.floor + 0.9, -26.4]);
    solid([s > 0 ? 1.5 : U.x0, U.floor + 0.9, -28], [s > 0 ? U.x1 : -1.5, U.ceil, -27.2]);
    plane(1.9, 2.0, M('#59636f', { roughness: 0.7 }), [s * 1.45, U.floor + 1.0, -24.653], [0, Math.PI, 0]);
  }
  // main instrument panel, glareshield (the MCP), displays
  solid([-1.5, U.floor, -27.6], [1.5, U.floor + 0.95, -27.4]);
  stop([-1.5, U.floor, -28], [1.5, U.ceil, -27.6]); // (nothing gets set down behind it)
  stop([-1.5, U.floor + 0.9, -27.4], [1.5, U.floor + 1.12, -27.25]); for (const s of [-1, 1]) stop([s * 0.62 - 0.16, U.floor, -27.4], [s * 0.62 + 0.16, U.floor + 0.95, -26.88]); // the glareshield, the yokes
  m.mcp = screen(1.6, 0.18, (c, w, h, o = {}) => drawMcp(c, w, h, o), [0, U.floor + 1.06, -27.15], [-0.5, 0, 0], 512);
  tag(m.mcp, 'mcp');
  m.eicas = screen(0.42, 0.36, (c, w, h, o = {}) => drawEicas(c, w, h, o), [0, U.floor + 0.66, -27.39], [0, 0, 0], 384);
  tag(m.eicas, 'eicas');
  m.rmi = screen(0.34, 0.34, (c, w, h, o = {}) => drawRmi(c, w, h, o), [COCKPIT.rmi[0], U.floor + 0.66, -27.39], [0, 0, 0], 320);
  tag(m.rmi, 'rmi');
  // the instruments sit deep in the panel: an unseen box in front of each makes them easier to reach
  for (const [scr, w, hh] of [[m.eicas, 0.42, 0.36], [m.rmi, 0.34, 0.34]]) { const hb = new THREE.Mesh(new THREE.BoxGeometry(w, hh, 0.3), invisible); hb.position.z = 0.15; scr.add(hb); }
  for (const x of [-1.15, 1.15, 0.62]) screen(0.34, 0.3, (c, w, h) => { c.fillStyle = '#05080c'; c.fillRect(0, 0, w, h); c.strokeStyle = '#30455e'; c.lineWidth = 3; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = '#2b3f58'; c.font = `600 ${h * 0.1}px 'Barlow Condensed', sans-serif`; c.textAlign = 'center'; c.fillText(x === 0.62 ? 'NAV DISPLAY R · NO DATA' : 'FAULT', w / 2, h / 2); }, [x, U.floor + 0.66, -27.39], [0, 0, 0], 192);
  // the pedestal: radios, flap lever, autobrake
  solid([-0.26, U.floor, -27.3], [0.26, U.floor + 0.62, -25.4]);
  m.adf = screen(0.22, 0.16, (c, w, h, o = {}) => radioFace(c, w, h, { label: 'ADF', ...o }), [-0.12, U.floor + 0.63, -26.85], [-Math.PI / 2, 0, 0], 192);
  tag(m.adf, 'adf');
  m.vhf = screen(0.22, 0.16, (c, w, h, o = {}) => radioFace(c, w, h, { label: 'VHF 1', ...o }), [0.12, U.floor + 0.63, -26.85], [-Math.PI / 2, 0, 0], 192);
  tag(m.vhf, 'vhf');
  const flapSlot = pic(0.12, 0.42, (c, w, h) => { c.fillStyle = '#20262e'; c.fillRect(0, 0, w, h); c.fillStyle = '#e6ecf2'; c.font = `700 ${w * 0.22}px 'Barlow Condensed', sans-serif`; c.textAlign = 'left'; [0, 1, 5, 15, 20, 25, 30].forEach((v, i) => c.fillText(String(v), w * 0.6, h * (0.1 + i * 0.13))); c.fillStyle = '#05080c'; c.fillRect(w * 0.25, h * 0.05, w * 0.12, h * 0.9); }, [0.12, U.floor + 0.625, -26.2], [-Math.PI / 2, 0, 0], 128);
  flapSlot.userData.keep = true;
  m.flapLever = add(new THREE.Group());
  m.flapLever.position.set(0.1, U.floor + 0.63, -26.36);
  const flapStick = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.1, 0.02), METAL); flapStick.position.y = 0.05; m.flapLever.add(flapStick);
  const flapKnob = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.04), M('#e6e6e6', { roughness: 0.4 })); flapKnob.position.y = 0.11; m.flapLever.add(flapKnob);
  tag(m.flapLever, 'flaps');
  tag(flapSlot, 'flaps');
  m.abKnob = add(new THREE.Group());
  m.abKnob.position.set(-0.12, U.floor + 0.64, -26.2);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.04, 16), DARK); m.abKnob.add(knob);
  const pointer = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.045, 0.05), M('#e6e6e6')); pointer.position.set(0, 0.005, -0.025); m.abKnob.add(pointer);
  pic(0.16, 0.17, (c, w, h) => { c.fillStyle = '#20262e'; c.fillRect(0, 0, w, h); c.fillStyle = '#e6ecf2'; c.font = `700 ${h * 0.13}px 'Barlow Condensed', sans-serif`; c.textAlign = 'center'; c.fillText('AUTOBRAKE', w / 2, h * 0.94); }, [-0.12, U.floor + 0.622, -26.184], [-Math.PI / 2, 0, 0], 192);
  tag(m.abKnob, 'autobrake');
  // the fuel panel overhead
  m.fuel = screen(0.9, 0.5, (c, w, h, o = {}) => drawFuelPanel(c, w, h, o), [0, U.ceil - 0.056, -26.5], [Math.PI / 2, 0, 0], 384);
  tag(m.fuel, 'fuel');
  // the yokes and the pilots' seats
  for (const [k, s] of [['capt', -1], ['fo', 1]]) {
    const x = s * 0.62;
    const seatG = add(new THREE.Group());
    seatG.position.set(x, U.floor, -26.3);
    const part = (geo, mat, pos, rot = [0, 0, 0]) => { const o = new THREE.Mesh(geo, mat); o.position.set(...pos); o.rotation.set(...rot); seatG.add(o); return o; };
    const HIDE = M('#46505f', { roughness: 0.75 }), SHELLM = M('#2b323d', { roughness: 0.5 }), FLEECE = M('#efe6d6', { roughness: 1 });
    part(roundBox(0.52, 0.14, 0.52, 0.06, 0.2), HIDE, [0, 0.46, 0]); part(roundBox(0.46, 0.06, 0.46, 0.028, 0.2), FLEECE, [0, 0.535, -0.01]);
    part(roundBox(0.5, 0.7, 0.11, 0.05, 0.2), SHELLM, [0, 0.87, 0.31], [0.12, 0, 0]); part(roundBox(0.44, 0.62, 0.07, 0.034, 0.2), FLEECE, [0, 0.87, 0.245], [0.12, 0, 0]);
    part(roundBox(0.3, 0.17, 0.1, 0.045), HIDE, [0, 1.29, 0.345], [0.12, 0, 0]); for (const q of [-1, 1]) { part(new THREE.CylinderGeometry(0.011, 0.011, 0.12, 8), METAL, [q * 0.08, 1.2, 0.35], [0.12, 0, 0]); part(roundBox(0.06, 0.05, 0.34, 0.022), SHELLM, [q * 0.29, 0.68, 0.1]); part(roundBox(0.04, 0.2, 0.05, 0.015), SHELLM, [q * 0.275, 0.58, 0.24]); part(roundBox(0.035, 0.5, 0.012, 0.005), M('#c8402a', { roughness: 0.7 }), [q * 0.13, 0.9, 0.2], [0.12, 0, q * 0.12]); }
    part(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 14), METAL, [0, 0.66, 0.165], [1.45, 0, 0]); part(roundBox(0.3, 0.36, 0.42, 0.03), SHELLM, [0, 0.21, 0.02]); part(roundBox(0.42, 0.04, 0.6, 0.012), METAL, [0, 0.03, 0.02]);
    tag(seatG, 'seat', { seat: k });
    m.rows.push(stop([x - 0.28, U.floor, -26.58], [x + 0.28, U.floor + 1.38, -25.9]));
    const yoke = add(new THREE.Group());
    yoke.position.set(x, U.floor + 0.75, -27.0);
    const bend = (pts, rad) => hose(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), 18, rad, 10), GRIP = M('#171b22', { roughness: 0.6 }), COLUMN = M('#39424f', { roughness: 0.5 });
    const on = (geo, mat, pos = [0, 0, 0], rot = [0, 0, 0]) => { const o = new THREE.Mesh(geo, mat); o.position.set(...pos); o.rotation.set(...rot); yoke.add(o); return o; };
    on(bend([[0, -0.74, -0.16], [0, -0.45, -0.13], [0, -0.12, -0.06], [0, -0.02, -0.03]], 0.028), COLUMN); on(new THREE.CylinderGeometry(0.05, 0.065, 0.05, 16), COLUMN, [0, -0.735, -0.16]);
    on(roundBox(0.13, 0.085, 0.05, 0.02), COLUMN, [0, 0, 0]); on(new THREE.CylinderGeometry(0.026, 0.026, 0.012, 16), TANGM, [0, 0, 0.028], [Math.PI / 2, 0, 0]);
    for (const q of [-1, 1]) { on(bend([[q * 0.04, -0.015, 0], [q * 0.115, -0.045, 0.005], [q * 0.165, -0.02, 0.012], [q * 0.172, 0.06, 0.018], [q * 0.15, 0.13, 0.03]], 0.0165), GRIP); on(new THREE.SphereGeometry(0.0195, 12, 10), GRIP, [q * 0.15, 0.13, 0.03]); on(new THREE.CylinderGeometry(0.007, 0.007, 0.02, 8), M('#d0402a', { roughness: 0.5 }), [q * 0.148, 0.115, 0.05], [Math.PI / 2, 0, 0]); }
    if (k === 'capt') { tag(yoke, 'yoke'); m.yoke = yoke; }
  }
  m.approachOnYoke = pic(0.14, 0.2, (c, w, h) => drawText(c, w, h, { title: 'KESTREL ILS 26', lines: ['109.30 · 263°', '3000 FT', 'FLAPS 30 · AB 3'], size: 0.09 }), [COCKPIT.yoke[0], U.floor + 0.83, -26.97], [-0.2, 0, 0], 128);
  m.approachOnYoke.visible = false;
  tag(m.approachOnYoke, 'yoke');
  // the chart table (right side) and Winnie's chart on it
  box([1.85, U.floor + 0.8, -26.3], [U.x1, U.floor + 0.84, -24.9], M('#6b4a2a', { roughness: 0.6 }));
  const tableHit = box([1.6, U.floor + 0.8, -26.3], [U.x1, U.floor + 1.1, -24.9], invisible, { collider: false });
  tag(tableHit, 'chart');
  m.chartSheet = pic(0.5, 0.42, (c, w, h) => { c.fillStyle = '#efe6cf'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(40,70,110,0.4)'; for (let i = 0; i <= 10; i++) { c.beginPath(); c.moveTo((i * w) / 10, 0); c.lineTo((i * w) / 10, h); c.stroke(); c.beginPath(); c.moveTo(0, (i * h) / 10); c.lineTo(w, (i * h) / 10); c.stroke(); } c.fillStyle = '#c9b98e'; c.beginPath(); c.ellipse(w * 0.73, h * 0.76, w * 0.04, h * 0.03, 0, 0, Math.PI * 2); c.fill(); }, [2.1, U.floor + 0.845, -25.6], [-Math.PI / 2, 0, Math.PI / 2], 256);
  m.chartSheet.visible = false;
  tag(m.chartSheet, 'chart');
  // the breaker chart and the registration placard on the back wall
  const chart = pic(1.3, 0.85, drawBreakerChart, [COCKPIT.chartWall[0], U.floor + 1.2, -24.66], [0, Math.PI, 0], 1024);
  tag(chart, 'breakerchart');
  const placard = pic(0.5, 0.12, (c, w, h) => { c.fillStyle = '#d8dde2'; c.fillRect(0, 0, w, h); c.fillStyle = INK; c.font = `700 ${h * 0.42}px 'Barlow Condensed', sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(REGISTRATION, w / 2, h * 0.42); c.font = `600 ${h * 0.2}px 'Barlow Condensed', sans-serif`; c.fillText('AIRCRAFT REGISTRATION', w / 2, h * 0.82); }, [COCKPIT.placard[0], U.floor + 1.25, -24.66], [0, Math.PI, 0], 256);
  tag(placard, 'placard');

  // ===================================================================================
  // LOWER DECK
  // ===================================================================================
  const L = LOWER;
  floor(L.x0, L.x1, L.z0, WING_BOX.z0, L.floor, HOLDFLOOR, 1.5);
  floor(L.x0, L.x1, WING_BOX.z1, L.z1, L.floor, HOLDFLOOR, 1.5);
  solid([L.x0, L.floor - 0.3, L.z0], [L.x1, L.floor, L.z1]);
  for (const x of [L.x0, L.x1]) { wallZ(x, L.z0, L.z1, L.floor, L.ceil, HOLDWALL, 1.5); solid([x < 0 ? x - 0.3 : x, L.floor, L.z0], [x < 0 ? x : x + 0.3, 0, L.z1]); }
  wallX(L.z0, L.x0, L.x1, L.floor, L.ceil, HOLDWALL, 1); solid([L.x0, L.floor, L.z0 - 0.3], [L.x1, 0, L.z0]);
  wallX(WING_BOX.z0, L.x0, L.x1, L.floor, L.ceil, HOLDWALL, -1); wallX(WING_BOX.z1, L.x0, L.x1, L.floor, L.ceil, HOLDWALL, 1);
  solid([L.x0, L.floor, WING_BOX.z0], [L.x1, 0, WING_BOX.z1]);
  wallX(L.z1, L.x0, L.x1, L.floor, L.ceil, HOLDWALL, -1); solid([L.x0, L.floor, L.z1], [L.x1, 0, L.z1 + 0.3]);
  // the bay's divider into the forward hold
  partition(-22, L.x0, -0.6, L.floor, L.ceil, HOLDWALL, 0.1); partition(-22, 0.6, L.x1, L.floor, L.ceil, HOLDWALL, 0.1);
  bbox([-0.6, L.ceil - 0.32, -22.05], [0.6, L.ceil, -21.95], HOLDWALL); // (the beam over the opening)
  sign(0.9, 0.2, { text: 'E/E BAY', sub: 'AVIONICS', bg: NAVY, fg: CREAM }, [0, L.ceil - 0.2, -21.94], [0, 0, 0]);
  sign(0.9, 0.2, { text: 'FWD CARGO', bg: NAVY, fg: CREAM }, [0, L.ceil - 0.2, -22.06], [0, Math.PI, 0]);

  // ----- The avionics bay -----
  m.breakers = pic(BREAKER_WALL.z1 - BREAKER_WALL.z0, BREAKER_WALL.y1 - BREAKER_WALL.y0, (c, w, h, o = {}) => drawBreakerWall(c, w, h, o), [BREAKER_WALL.x + 0.02, (BREAKER_WALL.y0 + BREAKER_WALL.y1) / 2, (BREAKER_WALL.z0 + BREAKER_WALL.z1) / 2], [0, Math.PI / 2, 0], 1024);
  tag(m.breakers, 'breakers');
  bbox([L.x0, BREAKER_WALL.y0 - 0.1, BREAKER_WALL.z0 - 0.1], [L.x0 + 0.06, BREAKER_WALL.y1 + 0.1, BREAKER_WALL.z1 + 0.1], DARK);
  sign(0.9, 0.14, { text: 'P6 CIRCUIT BREAKERS', bg: '#2b3038', fg: AMBER, accent: null }, [L.x0 + 0.04, BREAKER_WALL.y1 + 0.2, -25.3], [0, Math.PI / 2, 0]);
  // avionics racks (one scorched), the toolkit, the nose gear handle, the ladder
  for (const [z0, z1] of [[-25.59, -24.21], [-23.99, -22.21]]) {
    box([1.6, L.floor, z0], [L.x1, L.floor + 1.8, z1], DARK);
  }
  for (let i = 0; i < 6; i++) bbox([1.57, L.floor + 0.35 + i * 0.25, -23.4], [1.585, L.floor + 0.4 + i * 0.25, -23.38], glowMat(i % 2 ? '#4cff7a' : AMBER, 1.5));
  const tools = add(new THREE.Group());
  tools.position.set(...TOOLKIT);
  const kitBox = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 0.32), M('#c4361a', { roughness: 0.5 })); kitBox.position.y = 0.11; tools.add(kitBox);
  const kitLid = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.3, 0.02), M('#c4361a', { roughness: 0.5 })); kitLid.position.set(0, 0.358, 0.2); kitLid.rotation.x = 0.3; tools.add(kitLid);
  for (const [x, c] of [[-0.15, '#8a929c'], [0.0, '#e0b030'], [0.15, '#8a929c']]) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.22), M(c, { metalness: 0.5, roughness: 0.4 })); t.position.set(x, 0.23, -0.02); tools.add(t); }
  tag(tools, 'toolkit');
  // the nose gear's handle on the front wall
  const nose = add(new THREE.Group());
  nose.position.set(...NOSE_HANDLE);
  const recess = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.13), DARK); recess.position.z = -0.035; nose.add(recess);
  m.handles.nose = new THREE.Group(); nose.add(m.handles.nose);
  const nh = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 8), M('#d02a1a', { roughness: 0.4 })); nh.rotation.z = Math.PI / 2; nh.position.set(0, -0.05, 0.08); m.handles.nose.add(nh);
  const nhs = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 8), METAL); nhs.rotation.x = Math.PI / 2; nhs.position.set(0, -0.05, 0.03); m.handles.nose.add(nhs);
  pic(0.4, 0.12, (c, w, h) => drawSign(c, w, h, { text: 'NOSE GEAR ALT RELEASE', bg: '#f2c230', fg: INK, accent: null }), [0, 0.28, 0.035], [0, 0, 0], 256, { parent: nose });
  tag(nose, 'gear', { handle: 'nose' });
  {
    const g = add(new THREE.Group()); g.position.set(NOSE_VIEWER[0], L.floor + 0.008, NOSE_VIEWER[2]);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 8, 24), METAL); ring.rotation.x = -Math.PI / 2; g.add(ring);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.13, 24), M('#0a1420', { emissive: '#203a5a', emissiveIntensity: 0.6, roughness: 0.1 }));
    lens.rotation.x = -Math.PI / 2; g.add(lens);
    m.viewers.nose = lens;
    tag(g, 'viewer', { which: 'nose' });
  }
  ladder([HATCH_FWD[0], HATCH_FWD[2] - 0.45], 'fwd');

  // ----- The forward hold: eight containers, Pickle -----
  const pack = luggage({ M, tex, lit });
  for (const [id, c] of Object.entries(CONTAINERS)) {
    const [cx, , cz] = containerAt(id);
    const s = c.side, inner = cx - s * 0.77, outer = cx + s * 0.78;
    const xa = Math.min(inner, outer), xb = Math.max(inner, outer);
    solid([xa, L.floor, cz - 0.78], [xb, L.floor + 1.62, cz + 0.78]);
    // (the bags inside can be pointed at through the open front only, not through the sides or the top)
    for (const [z0, z1, y0] of [[cz - 0.78, cz - 0.76, L.floor], [cz + 0.76, cz + 0.78, L.floor], [cz - 0.78, cz + 0.78, L.floor + 1.6]]) box([Math.min(inner + s * 0.03, outer), y0, z0], [Math.max(inner + s * 0.03, outer), L.floor + 1.62, z1], invisible, { collider: false }).userData.blocksAim = true;
    // the door: a curtain with the container's number, that rolls up
    const door = pic(1.5, 1.55, (cc, w, h, o) => drawContainerDoor(cc, w, h, { id, ...o }), [inner - s * 0.01, L.floor + 0.8, cz], [0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0], 384);
    const hit = box([Math.min(inner, inner - s * 0.25), L.floor, cz - 0.75], [Math.max(inner, inner - s * 0.25), L.floor + 1.6, cz + 0.75], invisible, { collider: false });
    tag(hit, 'container', { container: id });
    tag(door, 'container', { container: id });
    // what's inside (seen when the door is up)
    const inside = add(new THREE.Group());
    inside.visible = false;
    const row = c.winnie ? [c.bags[0], null, c.bags[1]] : c.bags; // (null: Winnie's own suitcase, in the middle)
    row.forEach((b, i) => {
      const bag = pack(b ?? 'green tartan suitcase (tag: HALE)');
      bag.position.set(cx - s * (0.36 - (i % 2) * 0.1), L.floor + 0.05, cz + (i - (row.length - 1) / 2) * (row.length > 2 ? 0.47 : 0.62));
      bag.rotation.y += s * -Math.PI / 2 + [0.1, -0.06, 0.13][i];
      inside.add(bag);
      if (b) tag(bag, 'bag', { container: id, bag: b }); else { tag(bag, 'winniebag'); m.winnieBag = bag; }
    });
    m.containers[id] = { door, inside, hit, home: door.position.y };
  }
  for (const s of [-1, 1]) sign(1.2, 0.18, { text: 'ULD POSITIONS 11L-14R', bg: '#2b3038', fg: AMBER, accent: null }, [0, L.ceil - 0.15, -6.2 + s * 0.0125], [0, s < 0 ? Math.PI : 0, 0]);
  box([-0.62, L.ceil - 0.26, -6.21], [0.62, L.ceil - 0.04, -6.19], M('#8d959b', { roughness: 0.5 }), { collider: false }); for (const s of [-1, 1]) box([s * 0.45 - 0.015, L.ceil - 0.05, -6.215], [s * 0.45 + 0.015, L.ceil + 0.01, -6.185], M('#8d959b', { roughness: 0.5 }), { collider: false }); // it hangs on two straps, and says the same on both sides
  // Pickle in her crate
  const crate = add(new THREE.Group());
  crate.position.set(...PICKLE);
  const crateMat = M('#d9d4ca', { roughness: 0.6 }), soft = M('#b0502f', { roughness: 0.95 });
  const bit = (g, geo, mat, pos, rot = [0, 0, 0], scale = [1, 1, 1]) => { const o = new THREE.Mesh(geo, mat); o.position.set(...pos); o.rotation.set(...rot); o.scale.set(...scale); g.add(o); return o; };
  bit(crate, roundBox(0.86, 0.09, 0.64, 0.04, 0.2), M('#4a6a9a', { roughness: 0.6 }), [0, 0.045, 0]); bit(crate, roundBox(0.86, 0.07, 0.64, 0.033, 0.2), M('#4a6a9a', { roughness: 0.6 }), [0, 0.605, 0]);
  for (const s of [-1, 1]) { bit(crate, roundBox(0.035, 0.5, 0.6, 0.015, 0.2), crateMat, [s * 0.4, 0.33, 0]); for (let i = 0; i < 4; i++) bit(crate, roundBox(0.01, 0.03, 0.3, 0.004), M('#2a2f37'), [s * 0.4185, 0.3 + i * 0.065, 0]); bit(crate, roundBox(0.045, 0.52, 0.045, 0.015), crateMat, [s * 0.385, 0.33, -0.29]); }
  bit(crate, roundBox(0.8, 0.5, 0.035, 0.015, 0.2), crateMat, [0, 0.33, 0.29]); bit(crate, roundBox(0.24, 0.03, 0.05, 0.014), M('#2a2f37'), [0, 0.665, 0]); for (const s of [-1, 1]) bit(crate, roundBox(0.03, 0.05, 0.04, 0.01), M('#2a2f37'), [s * 0.11, 0.64, 0]);
  // the wire door, rounded over
  for (let i = -3; i <= 3; i++) bit(crate, new THREE.CylinderGeometry(0.0055, 0.0055, 0.5, 8), METAL, [i * 0.1, 0.33, -0.3]); for (const y of [0.1, 0.56]) bit(crate, new THREE.CylinderGeometry(0.0065, 0.0065, 0.74, 8), METAL, [0, y, -0.3], [0, 0, Math.PI / 2]);
  bit(crate, roundBox(0.7, 0.07, 0.5, 0.034, 0.2), soft, [0, 0.12, 0.01]); bit(crate, new THREE.CylinderGeometry(0.06, 0.07, 0.045, 18), M('#7fb0d8', { roughness: 0.4 }), [-0.3, 0.17, -0.2]); // a cushion, a water bowl
  // Pickle, nose to the door
  const dog = new THREE.Group();
  const corgi = M('#e0913a', { roughness: 0.85 }), white = M('#fbf6ec', { roughness: 0.85 }), nose_ = M(INK, { roughness: 0.2 }), ball = new THREE.SphereGeometry(1, 18, 14);
  bit(dog, new THREE.CapsuleGeometry(0.105, 0.2, 8, 18), corgi, [0.05, 0.255, 0], [0, 0, Math.PI / 2]); bit(dog, ball, white, [-0.08, 0.235, 0], [0, 0, 0], [0.09, 0.1, 0.092]); bit(dog, ball, white, [0.04, 0.185, 0], [0, 0, 0], [0.14, 0.055, 0.08]);
  for (const x of [-0.09, 0.15]) for (const z of [-0.055, 0.055]) { bit(dog, new THREE.CapsuleGeometry(0.027, 0.05, 5, 10), x < 0 ? white : corgi, [x, 0.185, z]); bit(dog, ball, white, [x - 0.015, 0.16, z], [0, 0, 0], [0.034, 0.018, 0.028]); }
  const headG = new THREE.Group(); headG.position.set(-0.17, 0.395, 0); headG.rotation.z = 0.12; dog.add(headG); m.pickleHead = headG;
  bit(headG, ball, corgi, [0, 0, 0], [0, 0, 0], [0.088, 0.082, 0.092]); bit(headG, ball, white, [-0.045, -0.025, 0], [0, 0, 0], [0.07, 0.045, 0.052]); bit(headG, ball, white, [-0.052, 0.03, 0], [0, 0, 0.5], [0.032, 0.05, 0.016]); bit(headG, ball, nose_, [-0.113, -0.012, 0], [0, 0, 0], [0.015, 0.012, 0.017]);
  for (const z of [-1, 1]) { bit(headG, new THREE.ConeGeometry(0.036, 0.1, 14), corgi, [0.012, 0.105, z * 0.055], [z * 0.22, 0, 0], [0.55, 1, 1]); bit(headG, new THREE.ConeGeometry(0.022, 0.07, 12), M('#f0b8a0', { roughness: 0.9 }), [-0.004, 0.1, z * 0.055], [z * 0.22, 0, 0], [0.5, 1, 1]); bit(headG, ball, nose_, [-0.073, 0.018, z * 0.036], [0, 0, 0], [0.01, 0.0125, 0.0125]); }
  bit(headG, bow(0.018, 0.0035, 6, 12, Math.PI), nose_, [-0.107, -0.036, 0], [0, Math.PI / 2, Math.PI]); bit(headG, ball, M('#e8788a', { roughness: 0.5 }), [-0.1, -0.058, 0], [0, 0, 0.3], [0.007, 0.022, 0.013]);
  bit(dog, new THREE.TorusGeometry(0.076, 0.011, 8, 22), M('#d0402a', { roughness: 0.6 }), [-0.13, 0.32, 0], [0, 1.2, 0.0]); bit(dog, new THREE.CylinderGeometry(0.018, 0.018, 0.005, 14), M('#e0b85a', { roughness: 0.3, metalness: 0.6 }), [-0.171, 0.262, 0], [0, 0, Math.PI / 2]);
  const tail = new THREE.Group(); tail.position.set(0.23, 0.3, 0); dog.add(tail); bit(tail, ball, white, [0.025, 0.02, 0], [0, 0, 0.6], [0.045, 0.03, 0.03]); m.pickleTail = tail;
  dog.rotation.y = -Math.PI / 2 + 0.3; dog.position.z = 0.02;
  crate.add(dog);
  m.npcs.pickle = dog;
  tag(crate, 'pickle');
  stop([PICKLE[0] - 0.43, L.floor, PICKLE[2] - 0.32], [PICKLE[0] + 0.43, L.floor + 0.64, PICKLE[2] + 0.32]);

  // ----- The aft hold: the cargo net, the main gear handles, pallets -----
  const net = pic(NET.z1 - NET.z0, L.ceil - L.floor, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#2b2f36'; c.lineWidth = 5; for (let x = -h; x < w; x += 36) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + h, h); c.stroke(); c.beginPath(); c.moveTo(x + h, 0); c.lineTo(x, h); c.stroke(); } c.strokeStyle = '#f2c230'; c.lineWidth = 10; c.strokeRect(0, 0, w, h); }, [NET.x, (L.floor + L.ceil) / 2, (NET.z0 + NET.z1) / 2], [0, Math.PI / 2, 0], 512);
  net.material = new THREE.MeshBasicMaterial({ map: net.userData.tex, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  solid([NET.x - 0.06, L.floor, NET.z0], [NET.x + 0.06, 0, NET.z1]);
  for (const [k, at] of Object.entries(GEAR_HANDLES)) {
    const g = add(new THREE.Group()); g.position.set(at[0], at[1], at[2]);
    const recessH = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.13), DARK); recessH.position.z = -0.035; g.add(recessH);
    m.handles[k] = new THREE.Group(); g.add(m.handles[k]);
    const hnd = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 8), M('#d02a1a', { roughness: 0.4 })); hnd.rotation.z = Math.PI / 2; hnd.position.set(0, -0.05, 0.08); m.handles[k].add(hnd);
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 8), METAL); sh.rotation.x = Math.PI / 2; sh.position.set(0, -0.05, 0.03); m.handles[k].add(sh);
    pic(0.42, 0.12, (c, w, h) => drawSign(c, w, h, { text: `${k.toUpperCase()} MAIN GEAR ALT RELEASE`, bg: '#f2c230', fg: INK, accent: null }), [0, 0.28, 0.035], [0, 0, 0], 256, { parent: g });
    tag(g, 'gear', { handle: k });
  }
  const planks = M('#ffffff', { map: repeatTex(512, 512, drawPlanks), roughness: 0.85 });
  for (const [xa, xb, za, zb] of [[-2.4, -0.4, 15.5, 19.6], [0.4, 2.4, 16.5, 19.6], [-2.4, -1.2, 12.5, 14.2]]) {
    { const crateBox = box([xa, L.floor, za], [xb, L.floor + 1.3, zb], planks), p = crateBox.geometry.attributes.position, n = crateBox.geometry.attributes.normal, uv = crateBox.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, Math.abs(n.getX(i)) > 0.5 ? p.getZ(i) : p.getX(i), Math.abs(n.getY(i)) > 0.5 ? p.getZ(i) : (p.getY(i) + 0.65) / 1.3); }
    bbox([xa - 0.01, L.floor + 0.6, za - 0.01], [xb + 0.01, L.floor + 0.66, zb + 0.01], M('#2a2f37'));
  }
  sign(1.1, 0.18, { text: 'AFT CARGO · MAIN GEAR BAY FWD', bg: '#2b3038', fg: AMBER, accent: null }, [0, L.ceil - 0.15, WING_BOX.z1 + 0.02], [0, 0, 0]);
  ladder([HATCH_AFT[0], HATCH_AFT[2] - 0.35], 'aft');

  furnish({ m, add, bk, bbox, pic, M, G, U, L, HATCH_FWD, HATCH_AFT, theo, PANE });

  buildRooms(kit);

  // ----- The things you carry -----
  m.items.card = itemMesh(new THREE.BoxGeometry(0.085, 0.006, 0.055), glowMat('#ffffff', 1.1), 'card');
  m.items.thandle = (() => {
    const g = new THREE.Group();
    const s1 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.24, 8), METAL); s1.rotation.x = Math.PI / 2; g.add(s1);
    const s2 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 8), TANGM); s2.rotation.z = Math.PI / 2; s2.position.z = 0.12; g.add(s2);
    add(g); tag(g, 'item', { item: 'thandle' }); return g;
  })();
  m.items.chartcase = itemMesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 12), M('#6b4a2a', { roughness: 0.6 }), 'chartcase');
  m.items.chartcase.rotation.z = Math.PI / 2;
  m.items.approach = itemMesh(new THREE.BoxGeometry(0.21, 0.01, 0.3), M('#f4f0e6', { roughness: 0.8 }), 'approach');
  // The printed faces of the chart and the key card (a picture of lines: what the chart says is on its page)
  { const face = (w, h, y, draw, on) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex(Math.round(w * 1700), Math.round(h * 1700), draw), roughness: 0.8 })); o.position.y = y; o.rotation.x = -Math.PI / 2; o.raycast = () => {}; on.add(o); return o; };
    face(0.2, 0.29, 0.0062, drawChartFace, m.items.approach); face(0.081, 0.051, 0.0042, drawKeyCard, m.items.card).material = new THREE.MeshBasicMaterial({ map: tex(324, 204, drawKeyCard) }); }
  m.items.approach.userData.hold = [1.1, 0, 0]; m.items.card.userData.hold = [1.1, 0, 0]; m.items.chartcase.userData.hold = [0, 0, 1.15];
  function itemMesh(geo, mat, id) {
    const o = add(new THREE.Mesh(geo, mat));
    tag(o, 'item', { item: id });
    return o;
  }

  // ===================================================================================
  // Builders
  // ===================================================================================
  function ladder([x, z], which) {
    const g = add(new THREE.Group());
    g.position.set(x, L.floor, z);
    for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.4, 0.04), M('#f2c230', { roughness: 0.5 })); r.position.set(s * 0.22, 1.2, 0); g.add(r); }
    for (let y = 0.25; y < 2.4; y += 0.3) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.44, 6), METAL); r.rotation.z = Math.PI / 2; r.position.set(0, y, 0); g.add(r); }
    // an unseen board between the rails, so neither your aim nor you can slip through the rungs
    const aimBox = new THREE.Mesh(new THREE.BoxGeometry(0.48, 2.3, 0.1), invisible); aimBox.position.y = 1.15; aimBox.userData.collider = true; g.add(aimBox);
    tag(g, 'ladder-up', { which });
  }
  // a standing blob (Mags)
  function npc({ at, color, coat = null, ry = 0, h = 1.5, scarf = null }) {
    const g = add(new THREE.Group());
    g.position.set(at[0], at[1], at[2]); g.rotation.y = ry;
    const r = 0.27;
    const b = new THREE.Mesh(new THREE.CapsuleGeometry(r, h - 2 * r, 8, 18), M(color, { roughness: 0.55 })); b.position.y = h / 2; g.add(b);
    // a uniform jacket up to the scarf, its skirt a touch wider
    if (coat) { const top = h - 0.55, c = new THREE.Mesh(new THREE.LatheGeometry([[0.02, 0.012], [0.2, 0.012], [0.262, 0.05], [0.292, 0.13], [0.296, 0.32], [0.286, 0.55], [0.282, top - 0.08], [r + 0.006, top], [r - 0.01, top + 0.02]].map(([x, y]) => new THREE.Vector2(x, y)), 28), M(coat, { roughness: 0.75 })); g.add(c); }
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), M(INK, { roughness: 0.2 })); e.position.set(s * 0.09, h - 0.32, -r * 0.94); e.scale.z = 0.5; g.add(e); const shine = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 6), glowMat('#ffffff', 0.9)); shine.position.set(s * 0.09 + 0.011, h - 0.307, -r * 0.94 - 0.014); g.add(shine); const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), M('#e88a6a', { roughness: 0.8 })); cheek.position.set(s * 0.155, h - 0.375, -r * 0.8); cheek.scale.set(0.9, 0.6, 0.4); cheek.rotation.y = -s * 0.55; g.add(cheek); }
    { const smile = new THREE.Mesh(bow(0.036, 0.0075, 6, 14, Math.PI), M(INK, { roughness: 0.4 })); smile.position.set(0, h - 0.375, -r - 0.001); smile.rotation.z = Math.PI; g.add(smile); }
    if (scarf) {
      const sc = new THREE.Mesh(new THREE.TorusGeometry(r + 0.01, 0.035, 8, 24), M(scarf, { roughness: 0.8 })); sc.rotation.x = Math.PI / 2; sc.position.y = h - 0.55; g.add(sc);
      const knot = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 6), M(scarf, { roughness: 0.8 })); knot.position.set(0.08, h - 0.62, -r); knot.rotation.z = 0.4; g.add(knot);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.025, 0.01), M('#e0b85a', { metalness: 0.6, roughness: 0.3 })); wing.position.set(-0.12, h - 0.72, -r * 0.9); g.add(wing);
    }
    return g;
  }
  // a seated blob with a face and clothes (Winnie, Theo)
  function blobGroup({ color, h = 0.8, r = 0.22, seatY = 0.5, ry = 0, top = null, stripes = null, bun = null, hair = null, glasses = false, dino = false }) {
    const g = new THREE.Group(); g.rotation.y = ry;
    const on = (geo, mat, pos, rot = [0, 0, 0], scale = [1, 1, 1]) => { const o = new THREE.Mesh(geo, mat); o.position.set(...pos); o.rotation.set(...rot); o.scale.set(...scale); g.add(o); return o; };
    const eyes = seatY + h - 0.15 * (r / 0.22), k = r / 0.22, neck = h * 0.52, ink = M(INK, { roughness: 0.2 }), ball = new THREE.SphereGeometry(1, 14, 12);
    on(new THREE.CapsuleGeometry(r, h - 2 * r, 14, 40), M(color, { roughness: 0.6 }), [0, seatY + h / 2, 0]);
    // clothes: from the seat to the neck, a soft collar on top
    if (top) { on(new THREE.LatheGeometry([[0.02, 0.004], [r * 0.8, 0.01], [r * 1.04, 0.07], [r * 1.09, 0.16], [r * 1.07, neck - 0.06], [r * 1.03, neck]].map(([x, y]) => new THREE.Vector2(x, y)), 26), M(top, { roughness: 0.95 }), [0, seatY, 0]); on(new THREE.TorusGeometry(r * 1.02, 0.018 * k, 8, 28), M(stripes ?? '#d9b8e2', { roughness: 0.95 }), [0, seatY + neck, 0], [Math.PI / 2, 0, 0]); }
    if (stripes) for (let i = 0; i < 2; i++) on(new THREE.TorusGeometry(r * 1.075, 0.008, 6, 26), M(stripes, { roughness: 0.9 }), [0, seatY + 0.1 + i * 0.1, 0], [Math.PI / 2, 0, 0]);
    for (const s of [-1, 1]) { on(ball, ink, [s * 0.072 * k, eyes, -r * 0.94], [0, 0, 0], [0.027 * k, 0.029 * k, 0.014 * k]); on(ball, glowMat('#ffffff', 0.9), [s * 0.072 * k + 0.009 * k, eyes + 0.011 * k, -r * 0.94 - 0.012 * k], [0, 0, 0], [0.008 * k, 0.008 * k, 0.005 * k]); on(ball, M('#e58a72', { roughness: 0.8 }), [s * 0.125 * k, eyes - 0.05 * k, -r * 0.82], [0, -s * 0.55, 0], [0.028 * k, 0.018 * k, 0.012 * k]); }
    on(bow(0.028 * k, 0.006 * k, 6, 14, Math.PI), ink, [0, eyes - 0.045 * k, -r - 0.0005], [0, 0, Math.PI]);
    if (bun) { on(new THREE.SphereGeometry(r * 1.05, 40, 18, 0, Math.PI * 2, 0, Math.PI * 0.42), M(bun, { roughness: 0.9 }), [0, seatY + h - r, 0.012], [0.42, 0, 0]); on(ball, M(bun, { roughness: 0.9 }), [0, seatY + h + 0.045, 0.055], [0, 0, 0], [0.085, 0.075, 0.085]); }
    if (hair) { on(new THREE.SphereGeometry(r * 1.05, 40, 18, 0, Math.PI * 2, 0, Math.PI * 0.44), M(hair, { roughness: 0.9 }), [0, seatY + h - r, 0.008], [0.38, 0, 0.06]); for (const [x, y, z, a] of [[0.02, 0.0, -0.06, 0.5], [-0.03, 0.012, -0.03, -0.3], [0.03, 0.014, 0.0, 0.2]]) on(new THREE.ConeGeometry(0.022, 0.07, 8), M(hair, { roughness: 0.9 }), [x, seatY + h + y, z], [-0.4, 0, a]); }
    if (glasses) { const gold = M('#c9a24a', { metalness: 0.7, roughness: 0.3 }); for (const s of [-1, 1]) { on(new THREE.TorusGeometry(0.044, 0.006, 8, 22), gold, [s * 0.072, eyes, -r - 0.012]); on(new THREE.CylinderGeometry(0.004, 0.004, 0.12, 6), gold, [s * 0.155, eyes + 0.004, -r * 0.8], [Math.PI / 2, 0, -s * 0.6]); } on(new THREE.CylinderGeometry(0.005, 0.005, 0.056, 6), gold, [0, eyes + 0.006, -r - 0.012], [0, 0, Math.PI / 2]);
      /* and the chain they hang on, round the back of her neck */
      for (const s of [-1, 1]) on(hose(new THREE.CatmullRomCurve3([[s * 0.187, eyes + 0.002, -r * 0.55], [s * 0.225, eyes - 0.05, -r * 0.45], [s * 0.243, eyes - 0.13, -r * 0.1], [s * 0.2, seatY + neck + 0.035, r * 0.62], [0, seatY + neck + 0.03, r * 1.06]].map((q) => new THREE.Vector3(...q))), 26, 0.0034, 5), gold, [0, 0, 0]);
    }
    // dinosaur pajamas: the hood is up, with a crest down the back and two little eyes on top
    if (dino) {
      const skin = M(top, { roughness: 0.95 }), crest = M(stripes, { roughness: 0.9 }), R = r * 1.15, mid = seatY + h - r, tilt = 1.12;
      on(new THREE.SphereGeometry(R, 40, 22, 0, Math.PI * 2, 0, Math.PI * 0.6), new THREE.MeshStandardMaterial({ color: top, roughness: 0.95, side: THREE.DoubleSide }), [0, mid, 0.006], [tilt, 0, 0]);
      const rim = Math.PI * 0.6, ring = on(new THREE.TorusGeometry(R * Math.sin(rim), 0.011, 8, 40), crest, [0, mid + R * Math.cos(rim) * Math.cos(tilt), 0.006 + R * Math.cos(rim) * Math.sin(tilt)]); ring.rotation.set(Math.PI / 2 + tilt, 0, 0);
      for (const [a, size] of [[-0.18, 0.05], [0.3, 0.062], [0.78, 0.066], [1.26, 0.058], [1.7, 0.046]]) on(new THREE.ConeGeometry(size * 0.72, size * 1.15, 4), crest, [0, mid + (R + size * 0.42) * Math.cos(a), 0.006 + (R + size * 0.42) * Math.sin(a)], [a, 0, 0], [0.55, 1, 1]);
      for (const s of [-1, 1]) { const a = -0.36, x = s * 0.072, q = Math.sqrt(R * R - x * x); on(ball, skin, [x, mid + q * Math.cos(a), 0.006 + q * Math.sin(a)], [0, 0, 0], [0.032, 0.032, 0.032]); on(ball, M('#fffdf2', { roughness: 0.6 }), [x, mid + (q + 0.012) * Math.cos(a + -0.1), 0.006 + (q + 0.012) * Math.sin(a - 0.1)], [0, 0, 0], [0.023, 0.023, 0.023]); on(ball, ink, [x, mid + (q + 0.024) * Math.cos(a - 0.16), 0.006 + (q + 0.024) * Math.sin(a - 0.16)], [0, 0, 0], [0.013, 0.015, 0.013]); }
    }
    return g;
  }
  // a pilot asleep in a bunk, on oxygen, tucked in
  function pilotLying(color, hair, rug, sock = false) {
    const g = new THREE.Group(), on = (geo, mat, pos, rot = [0, 0, 0], scale = [1, 1, 1]) => { const o = new THREE.Mesh(geo, mat); o.position.set(...pos); o.rotation.set(...rot); o.scale.set(...scale); g.add(o); return o; };
    const LINEN = M('#f4f0e6', { roughness: 0.95 }), CLEAR = new THREE.MeshStandardMaterial({ color: '#dff2ff', roughness: 0.15, transparent: true, opacity: 0.45 });
    on(roundBox(0.62, 0.14, 0.4, 0.06), LINEN, [0, 0.055, -0.66]); on(roundBox(0.5, 0.1, 0.3, 0.045), LINEN, [0, 0.13, -0.64]);
    on(new THREE.CapsuleGeometry(0.2, 1.0, 14, 40), M(color, { roughness: 0.6 }), [0, 0.2, -0.05], [Math.PI / 2, 0, 0]);
    on(new THREE.SphereGeometry(0.21, 40, 18, 0, Math.PI * 2, 0, Math.PI * 0.4), M(hair, { roughness: 0.9 }), [0, 0.196, -0.55], [-Math.PI / 2 - 0.12, 0, 0]);
    // the blanket over a slow, sleepy breath, its sheet turned down
    const quilt = on(roundBox(0.62, 0.42, 1.25, 0.18, 0.1), M(rug, { roughness: 0.95 }), [0, 0.215, 0.37]); on(roundBox(0.635, 0.43, 0.16, 0.07, 0.1), LINEN, [0, 0.217, -0.21]); (m.quilts ??= []).push(quilt);
    for (const s of [-1, 1]) { on(bow(0.027, 0.0065, 6, 14, Math.PI), M(INK, { roughness: 0.4 }), [s * 0.075, 0.383, -0.5], [-Math.PI / 2, 0, 0]); on(new THREE.SphereGeometry(1, 12, 10), M('#e58a72', { roughness: 0.8 }), [s * 0.125, 0.348, -0.44], [0, 0, 0], [0.026, 0.012, 0.02]); }
    // the mask, its strap, the tube down to the green bottle
    on(new THREE.SphereGeometry(0.066, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), CLEAR, [0, 0.376, -0.395], [0, 0, 0], [1, 0.9, 0.85]); on(new THREE.TorusGeometry(0.064, 0.008, 8, 22), M('#f2c230', { roughness: 0.5 }), [0, 0.382, -0.395], [Math.PI / 2, 0, 0], [1, 0.85, 1]); on(new THREE.TorusGeometry(0.203, 0.006, 6, 30), M('#f2c230', { roughness: 0.6 }), [0, 0.2, -0.395]);
    if (sock) { // one foot has escaped from the blanket: a sock with rockets on it
      const knit = new THREE.MeshStandardMaterial({ roughness: 0.95, map: tex(256, 256, (c, w, h) => {
        c.fillStyle = '#24407c'; c.fillRect(0, 0, w, h); c.fillStyle = TANGERINE; c.fillRect(0, h * 0.86, w, h * 0.14); c.fillRect(0, 0, w, h * 0.1);
        for (let i = 0; i < 28; i++) { c.save(); c.translate(w * ((i % 7) + (Math.floor(i / 7) % 2 ? 0.75 : 0.25)) / 7, h * (0.19 + Math.floor(i / 7) * 0.19)); c.rotate(0.5); c.scale(0.72, 0.72); c.fillStyle = '#ffb43a'; c.beginPath(); c.moveTo(-5, 12); c.lineTo(0, 24); c.lineTo(5, 12); c.fill(); c.fillStyle = '#e2503a'; c.beginPath(); c.moveTo(-12, 15); c.lineTo(0, -2); c.lineTo(12, 15); c.fill(); c.fillStyle = '#f7f3ea'; c.beginPath(); c.moveTo(0, -20); c.quadraticCurveTo(10, -5, 6, 13); c.lineTo(-6, 13); c.quadraticCurveTo(-10, -5, 0, -20); c.fill(); c.restore(); }
      }) });
      const shape = new THREE.CapsuleGeometry(0.052, 0.15, 10, 24); for (let i = 0; i < shape.attributes.uv.count; i++) shape.attributes.uv.setY(i, shape.attributes.position.getY(i) / 0.254 + 0.5);
      on(shape, knit, [-0.36, 0.075, 0.72], [0, 0.22, Math.PI / 2 - 0.06], [1, 1, 1.12]);
    }
    const out = rug === '#3a5a8a' ? 1 : -1; on(hose(new THREE.CatmullRomCurve3([[0, 0.43, -0.395], [out * 0.1, 0.45, -0.45], [out * 0.24, 0.3, -0.62], [out * 0.42, 0.06, -0.78], [out * 0.6, 0.03, -0.98], [out * 0.71, 0.1, -1.13]].map((q) => new THREE.Vector3(...q))), 30, 0.009, 8), M('#cfe6f5', { roughness: 0.3 }), [0, 0, 0]);
    return g;
  }
  function makeZz() {
    const t = tex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(200,220,255,0.9)'; c.font = `700 ${h * 0.5}px 'Barlow Condensed', sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('z', w * 0.35, h * 0.65); c.font = `700 ${h * 0.35}px 'Barlow Condensed', sans-serif`; c.fillText('z', w * 0.7, h * 0.3); });
    const o = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
    return o;
  }
  function radioFace(c, w, h, { label = '', value = '', dark = false } = {}) {
    c.fillStyle = '#20262e'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#9fb0c4'; c.font = `700 ${h * 0.16}px 'Barlow Condensed', sans-serif`; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(label, w * 0.06, h * 0.06);
    c.fillStyle = '#05080c'; c.fillRect(w * 0.06, h * 0.32, w * 0.88, h * 0.38);
    c.fillStyle = dark ? '#3a3220' : AMBER; c.font = `700 ${h * 0.3}px 'Barlow Condensed', sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(dark ? '' : value, w / 2, h * 0.52);
    for (const x of [0.2, 0.8]) { c.fillStyle = '#0c0f13'; c.beginPath(); c.arc(w * x, h * 0.86, h * 0.09, 0, Math.PI * 2); c.fill(); }
  }

  // ----- Everything that stays put, and the light on it -----
  bin.build();
  for (const o of Object.values(m.items)) o.userData.carried = true;
  giveBacks(root); // (first, so the backs get their light too)
  bakeLight(root, lamps, underSeats, new Map(Object.entries({ galley: [0.13, 0.11, 0.095], business: [0.095, 0.095, 0.16], stairs: [0.11, 0.1, 0.135], economy: [0.085, 0.095, 0.17], aft: [0.12, 0.105, 0.1], lounge: [0.12, 0.1, 0.115], crewrest: [0.085, 0.095, 0.15], cockpit: [0.1, 0.12, 0.16], bay: [0.12, 0.14, 0.17], fwdhold: [0.14, 0.155, 0.185], afthold: [0.12, 0.135, 0.165] }).map(([k, v]) => [ROOMS[k], v])));
  const keep = [interactables, m];
  root.traverse((o) => { if (o.userData.keep) keep.push(o); });
  mergeStatic(root, keep);
  m.light = LIGHT; m.sky = SKY;
  m.decks = hideDecks(root, Object.values(m.items), (hatch) => m[hatch].rotation.x < -0.001);
  return { root, interactables, m };
}

// It's darker on the floor under the seats
function underSeats(p, n, room) {
  if (p.y > 0.4 || p.y < -0.02 || room !== ROOMS.economy && room !== ROOMS.business) return 1;
  const a = Math.abs(p.x), out = Math.max(0, a < 1.5 ? a - 0.86 : 2.0 - a), under = 1 - Math.min(1, out / 0.16);
  return 1 - 0.6 * under * (1 - p.y / 0.55);
}

// Where each carried thing rests in each of its places (the client puts the meshes there)
export const ITEM_SPOTS = {
  toolkit: [TOOLKIT[0], TOOLKIT[1] + 0.25, TOOLKIT[2] - 0.02],
  aft: [HATCH_AFT[0], 0.2, HATCH_AFT[2]],
  bag: (() => { const [x, y, z] = containerAt(WINNIE_BAG); return [x - 0.26, y + 0.53, z]; })(),
  table: [2.1, UPPER.floor + 0.9, -25.6],
  flightbag: [FLIGHT_BAG[0], FLIGHT_BAG[1] + 0.4, FLIGHT_BAG[2]],
  yoke: [COCKPIT.yoke[0], UPPER.floor + 0.83, -26.97],
  reader: [0.75, 0.95, HATCH_FWD[2] - 0.56],
};
