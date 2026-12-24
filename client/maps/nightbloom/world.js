// Nightbloom's places, built from boxes and canvases: the Palm House under its glass dome (the
// Queen of the Night in her bed, the mosaic compass, the gallery and its eight moth panes, the
// Moth Lantern on its winch), the stair hall, the Boiler Cellar under the floor, the Showroom to
// the south, Ottilie's Atelier to the west and the Fern Grotto to the east.
// Units are meters; +x east, +z south, y up; the dome is centered on the origin.
// The walls and floors are plain collision boxes (bounds); what moves is a mesh collider.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvasTexture } from '../kit.js';
import { mergeStatic } from '../../merge-static.js';
import { COMPASS, LAMPS, SHELLS, VALVES, WINGS, ROMAN, FILTERS, QUEEN_PARTS } from './data.js';
import {
  drawing, drawPane, drawTiles, drawMosaic, drawFloorTiles, drawRock, drawBrick, drawPaper, drawSign, drawKilnTile, drawCartoon, write, PAL, DISPLAY, BOOK, seeded,
} from './textures.js';

export const PALM = { half: 14, wall: 9, t: 0.4 };
export const GALLERY = { y: 7, inner: 12.4, chamfer: 1.4 };
export const DOME = { base: 9, r: 14, h: 8 };
export const BED = { r: 2.2, h: 0.8 };
export const HATCH = { x0: -0.8, x1: 0.8, z0: -9, z1: -5 };
export const CELLAR = { x0: -10, x1: 10, z0: -13.5, z1: -2, floor: -4, ceil: -0.3 };
export const SHOW = { x0: -9, x1: 9, z0: 14.4, z1: 28, h: 6 };
export const ALCOVE = { x0: 9, x1: 11.6, z0: 19, z1: 25 };
export const ATELIER = { x0: -32, x1: -14.4, z0: -9, z1: 9, h: 6 };
export const GROTTO = { x0: 14.4, x1: 32, z0: -10, z1: 10, h: 7 };
export const HALL = { x0: -7.6, x1: 7.2, z0: -17.2, z1: -14.4, h: 9 };
export const POOL = { x0: 20, x1: 26, z0: -2.5, z1: 2.5, rim: 0.3, ledge: 0.45, bottom: -0.3 };
export const LANTERN = { up: 12.5, down: 2.7, r: 0.85, h: 1.3 };
export const PUMP = { x: 12.7, z: 3.0, arm: 0.55 };
export const STAIR = { x0: -5.5, x1: 4.5, steps: 20, rise: 0.35, z0: -17, z1: -14.6 };
export const WINCH = { brake: [1.3, 7.9, -13.55], crank: [2.7, 8.0, -13.55], box: [4.3, 7.7, -13.6], card: [3.5, 8.25, -13.97] };
export const KILN = { x: -29, z: -6.4 };
export const TILE = { center: new THREE.Vector3(-27.0, 1.35, -4.4), normal: new THREE.Vector3(1, 0, 1).normalize() };
export const TABLE = { x: -23, z: 0, top: 0.95, w: 2.4, d: 1.6 };
export const MIRROR = new THREE.Vector3(-22.55, 0.42, 0);
export const SHELL_X = (i) => 30 - i; // the shells, from the waterfall (spot 0) down to the pool
export const SHELL_Y = (i) => 3.0 - i * 0.31;
export const SHELL_Z = -9.45; // just off the rock face
export const LAMP_AT = { dragonfly: [-5.5, 18.5], wisteria: [5.5, 18.5], peacock: [-5.5, 24.5], poppy: [5.5, 24.5] };
export const LAMP_SHADE_Y = 1.62; // inside the shade (its rim is at 1.57)
export const PLATE_AT = (i) => [11.3, 1.55, 20.1 + i * 0.76];
export const VALVE_AT = (i) => [9.55, -2.55, -10.2 + i * 1.1];
export const KEEPERS_BOX = [0, 0.62, 3.25];

// The compass points around the dome: N is -z, E is +x
export const pointDir = (pt) => { const a = COMPASS.indexOf(pt) * (Math.PI / 4); return new THREE.Vector3(Math.sin(a), 0, -Math.cos(a)); };
// The gallery's eight panes, in the balustrade facing the middle: rectangles for flashlights.through()
export const PANES = Object.fromEntries(COMPASS.map((pt, i) => {
  const out = pointDir(pt);
  const diag = i % 2 === 1;
  const r = diag ? (GALLERY.inner - GALLERY.chamfer / 2) * Math.SQRT2 : GALLERY.inner;
  const center = out.clone().multiplyScalar(r).setY(GALLERY.y + 0.5);
  const normal = out.clone().negate();
  const uAxis = new THREE.Vector3(0, 1, 0).cross(normal).normalize();
  return [pt, { center, normal, uAxis, vAxis: new THREE.Vector3(0, 1, 0), width: 1.3, height: 0.8 }];
}));
// Where things lie in their places (the lantern's own places move with it)
export const PLACE_AT = {
  // (each at the height of the surface it lies on: filters 0.016 above it, wings 0.025)
  case: { 'filter-red': [-0.44, 1.056, 21.02], 'filter-green': [-0.2, 1.056, 21.02], 'filter-blue': [0.04, 1.056, 21.02], 'wing-1': [0.42, 1.065, 20.99] },
  'hatch-step': { 'wing-2': [0.3, -0.308, -5.17] },
  'pipe-cupboard': { 'wing-3': [9.55, -2.475, -3.35], 'pump-handle': [9.55, -3.26, -3.35] },
  'kiln-drawer': { 'filter-violet': [-27.42, 0.686, -5.55], 'wing-4': [-27.4, 0.695, -5.2] },
  pool: { 'wing-5': [21.6, POOL.bottom + 0.03, -0.8], 'wing-6': [24.3, POOL.bottom + 0.03, 1.1] },
  'winch-box': { 'wing-7': [WINCH.box[0], WINCH.box[1] + 0.175, WINCH.box[2] + 0.02] },
};

// ---------- Materials ----------
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });
const repeat = (tex) => { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; return tex; };

// A box whose texture repeats every `tile` meters on each face
function boxGeo(size, tile = 0) {
  const g = new THREE.BoxGeometry(...size);
  if (!tile) return g;
  const uv = g.attributes.uv;
  const dims = [[size[2], size[1]], [size[2], size[1]], [size[0], size[2]], [size[0], size[2]], [size[0], size[1]], [size[0], size[1]]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * (dims[f][0] / tile), uv.getY(i) * (dims[f][1] / tile)); }
  return g;
}
function box(min, max, mat, { tile = 0, shadow = true } = {}) {
  const size = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
  const m = new THREE.Mesh(boxGeo(size, tile), mat);
  m.position.set((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
  m.castShadow = m.receiveShadow = shadow;
  return m;
}
const mesh = (geo, mat, pos, rot) => { const o = new THREE.Mesh(geo, mat); if (pos) o.position.set(...pos); if (rot) o.rotation.set(...rot); o.castShadow = o.receiveShadow = true; return o; };
// A flat floor (or ceiling) with rectangular holes, its texture repeating every `tile` meters
function floor(x0, x1, z0, z1, y, mat, { tile = 2, holes = [], down = false } = {}) {
  const s = new THREE.Shape();
  s.moveTo(x0, -z0); s.lineTo(x1, -z0); s.lineTo(x1, -z1); s.lineTo(x0, -z1); s.closePath();
  for (const h of holes) { const p = new THREE.Path(); p.moveTo(h[0], -h[2]); p.lineTo(h[0], -h[3]); p.lineTo(h[1], -h[3]); p.lineTo(h[1], -h[2]); p.closePath(); s.holes.push(p); }
  const g = new THREE.ShapeGeometry(s);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tile, uv.getY(i) / tile);
  const m = new THREE.Mesh(g, mat);
  m.rotation.x = down ? Math.PI / 2 : -Math.PI / 2;
  if (down) m.scale.y = -1;
  m.position.y = y;
  m.receiveShadow = true;
  return m;
}

export function buildWorld() {
  const root = new THREE.Group();
  root.name = 'nightbloom';
  const interactables = [];
  const bounds = [];
  const m = {}; // the parts the client moves or lights
  const add = (o) => { root.add(o); return o; };
  const solid = (min, max) => bounds.push({ min, max });
  const tag = (o, id, extra = {}) => { Object.assign(o.userData, { id, ...extra }); interactables.push(o); return o; };

  // ----- Materials -----
  const T = {
    tiles: repeat(canvasTexture(512, 512, drawTiles)),
    floor: repeat(canvasTexture(512, 512, drawFloorTiles)),
    rock: repeat(canvasTexture(512, 512, drawRock)),
    brick: repeat(canvasTexture(512, 512, drawBrick)),
  };
  const M = {
    wall: std('#9fb7b4', { map: T.tiles, roughness: 0.35, metalness: 0.05 }),
    plain: std('#1c1a22', { roughness: 0.9 }),
    floor: std('#b4aaa0', { map: T.floor, roughness: 0.5 }),
    rock: std('#8a9a8c', { map: T.rock, roughness: 0.95 }),
    brick: std('#b09080', { map: T.brick, roughness: 0.9 }),
    iron: std('#23232a', { metalness: 0.7, roughness: 0.45 }),
    verd: std('#3f8a74', { metalness: 0.55, roughness: 0.45 }),
    brass: std('#6e521f', { metalness: 0.2, roughness: 0.75 }),
    wood: std('#4a2e1c', { roughness: 0.7 }),
    darkwood: std('#2a1a12', { roughness: 0.7 }),
    soil: std('#2a1e16', { roughness: 1 }),
    stone: std('#5a5650', { roughness: 0.85 }),
    white: std('#e8e4dc', { roughness: 0.4 }),
    leaf: std('#2f6a3a', { roughness: 0.7 }),
    palm: std('#3a6a2a', { roughness: 0.75, side: THREE.DoubleSide }),
    trunk: std('#5a4632', { roughness: 0.95 }),
    water: new THREE.MeshStandardMaterial({ color: '#0f3a48', roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.82 }),
    mirror: std('#c8d4d8', { metalness: 1, roughness: 0.08 }),
    frost: std('#ece6d8', { roughness: 0.6 }),
  };
  m.materials = M;

  // ----- Light: a storm outside, the moon now and then, nothing on inside -----
  m.hemi = add(new THREE.HemisphereLight('#5a6a9a', '#1a1622', 1.0));
  m.moon = new THREE.DirectionalLight('#a8b8ff', 0.5);
  m.moon.position.set(-20, 40, 12);
  add(m.moon); add(m.moon.target);
  m.lanternLight = new THREE.PointLight('#ffd49a', 0, 60, 1.2);
  m.lanternLight.position.set(0, LANTERN.up, 0);
  add(m.lanternLight);

  // ================= The Palm House =================
  const H = PALM.half, W = PALM.wall, t = PALM.t;
  // the floor, with the cellar hatch cut out
  add(floor(-H, H, -H, H, 0, M.floor, { tile: 2.2, holes: [[HATCH.x0, HATCH.x1, HATCH.z0, HATCH.z1]] }));
  solid([-H - t, -0.3, -H - t], [H + t, 0, HATCH.z0]);
  solid([-H - t, -0.3, HATCH.z1], [H + t, 0, H + t]);
  solid([-H - t, -0.3, HATCH.z0], [HATCH.x0, 0, HATCH.z1]);
  solid([HATCH.x1, -0.3, HATCH.z0], [H + t, 0, HATCH.z1]);
  // the mosaic compass, with the hatch's hole
  {
    const tex = canvasTexture(2048, 2048, drawMosaic);
    const R = 10;
    const s = new THREE.Shape(); s.absarc(0, 0, R, 0, Math.PI * 2, false);
    const hole = new THREE.Path(); hole.moveTo(HATCH.x0, -HATCH.z0); hole.lineTo(HATCH.x0, -HATCH.z1); hole.lineTo(HATCH.x1, -HATCH.z1); hole.lineTo(HATCH.x1, -HATCH.z0); hole.closePath();
    s.holes.push(hole);
    const g = new THREE.ShapeGeometry(s, 64);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + R) / (2 * R), (uv.getY(i) + R) / (2 * R));
    const mosaic = new THREE.Mesh(g, std('#ffffff', { map: tex, roughness: 0.4 }));
    mosaic.rotation.x = -Math.PI / 2; mosaic.position.y = 0.004; mosaic.receiveShadow = true;
    add(mosaic);
  }
  // walls: tiled to 1.4 m, then tall leaded windows in iron frames up to the dome
  const wallBoxes = (axis, fixed, a0, a1, holes) => {
    // a wall along x (axis 'x', at z = fixed) or along z (axis 'z', at x = fixed), outward from the room
    const cuts = [...holes].sort((p, q) => p.a0 - q.a0);
    const parts = [];
    let a = a0;
    for (const h of cuts) {
      if (h.a0 > a) parts.push([a, h.a0, 0, W]);
      if (h.y0 > 0) parts.push([h.a0, h.a1, 0, h.y0]);
      if (h.y1 < W) parts.push([h.a0, h.a1, h.y1, W]);
      a = h.a1;
    }
    if (a < a1) parts.push([a, a1, 0, W]);
    const out = fixed > 0 ? 1 : -1;
    for (const [p0, p1, y0, y1] of parts) {
      const min = axis === 'x' ? [p0, y0, Math.min(fixed, fixed + out * t)] : [Math.min(fixed, fixed + out * t), y0, p0];
      const max = axis === 'x' ? [p1, y1, Math.max(fixed, fixed + out * t)] : [Math.max(fixed, fixed + out * t), y1, p1];
      solid(min, max);
      add(box(min, max, M.wall, { tile: 1.4 }));
    }
  };
  const ARCH = { a0: -2.6, a1: 2.6, y0: 0, y1: 4.6 };
  wallBoxes('x', H, -H - t, H + t, [ARCH]); // south, the arch to the Showroom
  wallBoxes('x', -H, -H - t, H + t, [{ a0: 4.8, a1: 6.6, y0: 0, y1: 2.8 }, { a0: -7.4, a1: -5.4, y0: 7, y1: W }]); // north: the stair hall below and above
  wallBoxes('z', -H, -H, H, [{ a0: -1.5, a1: 1.5, y0: 0, y1: 3.0 }]); // west, the Atelier door
  wallBoxes('z', H, -H, H, [{ a0: -1.5, a1: 1.5, y0: 0, y1: 3.2 }]); // east, the Grotto gate
  // thresholds in the doorways (the floor's collision already runs under them)
  for (const [min, max] of [[[H, -0.3, -1.5], [H + t, 0, 1.5]], [[-H - t, -0.3, -1.5], [-H, 0, 1.5]], [[ARCH.a0, -0.3, H], [ARCH.a1, 0, H + t]], [[4.8, -0.3, -H - t], [6.6, 0, -H]]]) add(box(min, max, M.stone));
  // the tall windows: leaded botanical panes, faintly lit by the storm outside
  {
    const motifs = ['iris', 'wisteria', 'ginkgo', 'poppy', 'moth'];
    const texes = motifs.map((motif, i) => drawing(256, 512, (g, w, h) => drawPane(g, w, h, { seed: 11 + i * 7, motif, shape: 'panel' })));
    const mats = texes.map((tex) => new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.22, roughness: 0.3 }));
    m.windowMats = mats;
    const geo = new THREE.PlaneGeometry(2.0, 4.6);
    let k = 0;
    const win = (x, z, ry) => { const o = new THREE.Mesh(geo, mats[k++ % mats.length]); o.position.set(x, 1.6 + 2.3 + 0.35, z); o.rotation.y = ry; add(o); };
    for (const a of [-11.5, -8.5, 8.5, 11.5]) { win(a, H - 0.02, Math.PI); win(a, -H + 0.02, 0); }
    for (const a of [-11, -7, 7, 11]) { win(-H + 0.02, a, Math.PI / 2); win(H - 0.02, a, -Math.PI / 2); }
    for (const a of [-3.5, 3.5]) { win(-H + 0.02, a + (a > 0 ? 1 : -1) * 0.2, Math.PI / 2); win(H - 0.02, a + (a > 0 ? 1 : -1) * 0.2, -Math.PI / 2); }
    // iron mullions and a cornice
    for (const s of [-1, 1]) {
      add(box([-H, W - 0.4, s * H - 0.25], [H, W - 0.02, s * H + 0.25], M.verd));
      add(box([s * H - 0.25, W - 0.4, -H], [s * H + 0.25, W - 0.03, H], M.verd));
    }
    // a satin brass band round the walls at waist height, broken at every doorway it would cross
    const bandMat = std('#a57a2e', { metalness: 0.45, roughness: 0.6 });
    const bandRun = (axis, fixed, gaps) => {
      let a = -H;
      for (const [g0, g1] of [...gaps, [H, H]]) {
        if (g0 > a + 0.01) add(box(axis === 'x' ? [a + 0.005, 1.35, fixed - 0.12] : [fixed - 0.12, 1.35, a + 0.005], axis === 'x' ? [g0 - 0.005, 1.5, fixed + 0.12] : [fixed + 0.12, 1.5, g0 - 0.005], bandMat));
        a = g1;
      }
    };
    bandRun('x', H, [[ARCH.a0, ARCH.a1]]);
    bandRun('x', -H, [[4.8, 6.6]]);
    bandRun('z', -H, [[-1.5, 1.5]]);
    bandRun('z', H, [[-1.5, 1.5]]);
    // the arch's frame: two iron columns and a brass whiplash over the top
    for (const x of [ARCH.a0, ARCH.a1]) {
      add(mesh(new THREE.CylinderGeometry(0.16, 0.2, ARCH.y1, 12), M.verd, [x, ARCH.y1 / 2, H]));
      solid([x - 0.17, 0, H - 0.17], [x + 0.17, ARCH.y1, H + 0.17]);
    }
    const curve = new THREE.CatmullRomCurve3([[-2.6, 4.6], [-1.6, 5.3], [0, 5.0], [1.2, 5.5], [2.6, 4.6]].map(([x, y]) => new THREE.Vector3(x, y, H - 0.05)));
    add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.07, 8), M.brass));
  }
  // the ceiling ring at the foot of the dome (square outside, round hole) and the dome itself
  {
    const s = new THREE.Shape(); s.moveTo(-H - t, -H - t); s.lineTo(H + t, -H - t); s.lineTo(H + t, H + t); s.lineTo(-H - t, H + t); s.closePath();
    const hole = new THREE.Path(); hole.absarc(0, 0, DOME.r, 0, Math.PI * 2, true); s.holes.push(hole);
    const ring = new THREE.Mesh(new THREE.ShapeGeometry(s, 64), std('#15151c', { metalness: 0.6, roughness: 0.5, side: THREE.DoubleSide }));
    ring.rotation.x = Math.PI / 2; ring.position.y = DOME.base;
    add(ring);
    const tex = canvasTexture(2048, 1024, drawDome);
    const geo = new THREE.SphereGeometry(DOME.r, 64, 20, 0, Math.PI * 2, 0, Math.PI / 2);
    const dome = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.28, roughness: 0.3, side: THREE.BackSide }));
    dome.scale.y = DOME.h / DOME.r; dome.position.y = DOME.base;
    m.dome = add(dome);
    // the picture the Lantern throws (shown at the end): mapped straight down onto the dome
    const ng = new THREE.SphereGeometry(DOME.r - 0.15, 64, 20, 0, Math.PI * 2, 0, Math.PI / 2);
    const pos = ng.attributes.position, nuv = ng.attributes.uv;
    for (let i = 0; i < pos.count; i++) nuv.setXY(i, 0.5 + pos.getX(i) / (2 * DOME.r), 0.5 + pos.getZ(i) / (2 * DOME.r));
    m.nocturneMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide, toneMapped: false });
    const noct = new THREE.Mesh(ng, m.nocturneMat);
    noct.scale.y = DOME.h / DOME.r; noct.position.y = DOME.base; noct.visible = false; noct.raycast = () => {};
    m.nocturne = add(noct);
    // the dome's iron ribs meet at a crown with the winch's pulley
    add(mesh(new THREE.CylinderGeometry(0.6, 0.8, 0.5, 16), M.iron, [0, DOME.base + DOME.h - 0.3, 0]));
    add(mesh(new THREE.TorusGeometry(0.35, 0.06, 8, 20), M.brass, [0, DOME.base + DOME.h - 0.75, 0], [0, 0, 0]));
  }

  // ----- The gallery: a walk round the walls at 7 m, a balustrade with eight moth panes -----
  {
    const G = GALLERY.inner, y = GALLERY.y, c = GALLERY.chamfer;
    const TALL = 1.95; // the balustrade's collision reaches the ceiling ring, so nobody climbs it and puts their head through
    const slab = (min, max) => { solid(min, max); add(box(min, max, M.iron)); };
    slab([-H, y - 0.2, -H], [H, y, -G]);
    slab([-H, y - 0.2, G], [H, y, H]);
    slab([-H, y - 0.2, -G], [-G, y, G]);
    slab([G, y - 0.2, -G], [H, y, G]);
    // the corners are cut across (the panes there face the middle): floor triangles drawn,
    // the balustrade's collision a staircase of small boxes
    for (const [sx, sz] of [[1, -1], [1, 1], [-1, 1], [-1, -1]]) {
      const tri = new THREE.Shape(); tri.moveTo(sx * G, sz * G); tri.lineTo(sx * (G - c), sz * G); tri.lineTo(sx * G, sz * (G - c)); tri.closePath();
      const o = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 0.2, bevelEnabled: false }), M.iron);
      o.rotation.x = Math.PI / 2; o.position.y = y;
      add(o);
      const n = 7;
      for (let i = 0; i < n; i++) {
        const a = (i + 0.5) / n;
        const px = sx * (G - c * a), pz = sz * (G - c * (1 - a));
        solid([Math.min(px, px - sx * 0.3) - 0.12, y, Math.min(pz, pz - sz * 0.3) - 0.12], [Math.max(px, px - sx * 0.3) + 0.12, y + TALL, Math.max(pz, pz - sz * 0.3) + 0.12]);
      }
    }
    // the gallery's undersides: iron brackets every few meters
    for (let a = -12; a <= 12; a += 3) for (const s of [-1, 1]) {
      const near = s > 0 ? H - 1.4 : -H - 0.02, far = s > 0 ? H + 0.02 : -H + 1.4;
      add(box([a - 0.08, y - 1.4, near], [a + 0.08, y - 0.205, far], M.iron));
      add(box([near, y - 1.4, a - 0.08], [far, y - 0.205, a + 0.08], M.iron));
    }
    // the balustrade: straight runs between the corners, with gaps for the panes and the stair
    const railRun = (axis, fixed, a0, a1, gaps) => {
      let a = a0;
      for (const [g0, g1] of [...gaps, [a1, a1]].sort((p, q) => p[0] - q[0])) {
        if (g0 > a + 0.01) {
          const min = axis === 'x' ? [a, y, fixed - 0.06] : [fixed - 0.06, y, a];
          const max = axis === 'x' ? [g0, y + 1.05, fixed + 0.06] : [fixed + 0.06, y + 1.05, g0];
          solid(min, axis === 'x' ? [g0, y + TALL, fixed + 0.06] : [fixed + 0.06, y + TALL, g0]);
          add(box(axis === 'x' ? [a, y + 0.98, fixed - 0.08] : [fixed - 0.08, y + 0.98, a], axis === 'x' ? [g0, y + 1.06, fixed + 0.08] : [fixed + 0.08, y + 1.06, g0], M.brass));
          add(box(axis === 'x' ? [a, y + 0.05, fixed - 0.04] : [fixed - 0.04, y + 0.05, a], axis === 'x' ? [g0, y + 0.12, fixed + 0.04] : [fixed + 0.04, y + 0.12, g0], M.iron));
          for (let b = a + 0.18; b < g0 - 0.05; b += 0.24) {
            const p = axis === 'x' ? [b, y + 0.55, fixed] : [fixed, y + 0.55, b];
            add(box([p[0] - 0.02, y + 0.1, p[2] - 0.02], [p[0] + 0.02, y + 0.98, p[2] + 0.02], M.iron, { shadow: false }));
          }
        }
        a = Math.max(a, g1);
      }
    };
    const span = G - c;
    const pane = [-0.7, 0.7];
    railRun('x', -G, -span, span, [pane]); // north (the stair arrives behind it, through the wall)
    railRun('x', G, -span, span, [pane]);
    railRun('z', -G, -span, span, [pane]);
    railRun('z', G, -span, span, [pane]);
    // the eight panes: leaded moths in brass frames, solid like the rail
    m.panes = {};
    COMPASS.forEach((pt, i) => {
      const P = PANES[pt];
      const tex = drawing(256, 160, (g, w, h) => drawPaneGlass(g, w, h, pt, i));
      const mat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.12, roughness: 0.25, side: THREE.DoubleSide, transparent: true, opacity: 0.45, depthWrite: false });
      // see-through, so a keeper crouched behind it can watch where its moth lands below
      const o = new THREE.Mesh(new THREE.PlaneGeometry(P.width, P.height), mat);
      o.castShadow = false;
      o.position.copy(P.center);
      o.lookAt(P.center.clone().add(P.normal));
      tag(o, 'pane', { point: pt });
      add(o);
      // a brass frame round it: rail on top, sill below, posts at the sides
      const frame = new THREE.Group();
      frame.position.copy(P.center); frame.quaternion.copy(o.quaternion);
      const W2 = P.width / 2 + 0.04, H2 = P.height / 2 + 0.04;
      for (const [w, h, x, yy] of [[P.width + 0.16, 0.08, 0, H2 + 0.02], [P.width + 0.16, 0.06, 0, -H2 + 0.005], [0.06, P.height + 0.1, -W2, 0], [0.06, P.height + 0.1, W2, 0]]) {
        frame.add(mesh(new THREE.BoxGeometry(w, h, 0.07), M.brass, [x, yy, 0]));
      }
      add(frame);
      // the straight runs' panes fill their gap in the rail (the corners' are in the staircase above)
      if (i % 2 === 0) {
        const across = Math.abs(P.normal.x) > 0.5 ? [0.06, 0.75] : [0.75, 0.06];
        solid([P.center.x - across[0], y, P.center.z - across[1]], [P.center.x + across[0], y + TALL, P.center.z + across[1]]);
      }
      m.panes[pt] = o;
    });
    // the diagonal rails between the straight runs (drawn; their collision is above)
    for (const [sx, sz] of [[1, -1], [1, 1], [-1, 1], [-1, -1]]) {
      const a = new THREE.Vector3(sx * span, y + 1.02, sz * G), b = new THREE.Vector3(sx * G, y + 1.02, sz * span);
      const len = a.distanceTo(b);
      for (const yy of [y + 1.02, y + 0.08]) {
        const o = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, 0.12), yy > y + 0.5 ? M.brass : M.iron);
        o.position.copy(a).add(b).multiplyScalar(0.5).setY(yy);
        o.rotation.y = Math.atan2(-(b.z - a.z), b.x - a.x);
        add(o);
      }
    }
  }

  // ----- The stair hall: twenty steps up to the gallery, behind a gate of four moth dials -----
  {
    const { x0, x1, z0, z1, h } = HALL;
    solid([x0 - t, -0.3, z0 - t], [x1 + t, 0, z1]);
    add(floor(x0, x1, z0, z1, 0, M.floor, { tile: 2.2 }));
    for (const [min, max] of [[[x0 - t, 0, z0 - t], [x1 + t, h, z0]], [[x0 - t, 0, z0], [x0, h, z1]], [[x1, 0, z0], [x1 + t, h, z1]], [[x0 - t, h, z0 - t], [x1 + t, h + 0.3, z1]]]) {
      solid(min, max); add(box(min, max, M.wall, { tile: 1.4 }));
    }
    // steps, solid to the floor (the cellar doesn't reach this far)
    for (let i = 1; i <= STAIR.steps; i++) {
      const xa = STAIR.x1 - i * 0.5, xb = xa + 0.5, top = i * STAIR.rise;
      solid([xa, 0, STAIR.z0], [xb, top, STAIR.z1]);
      add(box([xa, top - 0.06, STAIR.z0], [xb + 0.03, top, STAIR.z1], M.darkwood));
      add(box([xa, 0, STAIR.z0], [xb, top - 0.06, STAIR.z1], M.wall, { tile: 1.4 }));
    }
    // the landing at the top, level with the gallery, and through the wall
    solid([x0, 6.7, z0], [STAIR.x0, 7, z1]);
    add(box([x0, 6.7, z0], [STAIR.x0, 7, z1], M.iron));
    solid([x0, 6.7, z1], [STAIR.x0 + 0.1, 7, -H]);
    add(box([x0, 6.7, z1], [STAIR.x0 + 0.094, 6.996, -H - 0.01], M.iron));
    // a hand rail on the open side of the steps
    const rail = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(10, 7) + 0.4, 0.06, 0.06), M.brass);
    rail.position.set((STAIR.x0 + STAIR.x1) / 2, 3.5 + 0.95, STAIR.z1 - 0.05); rail.rotation.z = -Math.atan2(7, 10);
    add(rail);
    // two little windows on the storm
    for (const x of [-2, 3]) {
      const tex = drawing(256, 384, (g, w, hh) => drawPane(g, w, hh, { seed: 40 + x, motif: 'ginkgo', shape: 'panel' }));
      const o = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.8), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.25 }));
      o.position.set(x, 6.4, z0 + 0.02); add(o);
    }
    // the gate: wrought iron, four moth dials, swings into the hall when they're right
    const pivot = new THREE.Group();
    pivot.position.set(6.6, 0, -H - 0.2);
    const gw = 1.8;
    const gate = new THREE.Mesh(new THREE.BoxGeometry(gw, 2.7, 0.08), M.iron);
    gate.position.set(-gw / 2, 1.35, 0); gate.userData.collider = true;
    pivot.add(gate);
    for (let i = 0; i < 9; i++) pivot.add(mesh(new THREE.BoxGeometry(0.03, 2.5, 0.14), M.verd, [-0.1 - i * 0.2, 1.3, 0]));
    m.dials = [];
    for (let i = 0; i < 4; i++) {
      const d = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 20), M.brass);
      d.rotation.x = Math.PI / 2; d.position.set(-0.3 - i * 0.4, 1.45, 0.08);
      tag(d, 'stair-gate'); pivot.add(d); m.dials.push(d);
    }
    tag(gate, 'stair-gate');
    const note = paperMesh(0.36, 0.26, (g, w, hh) => drawPaper(g, w, hh, { text: 'What the Queen looks like in my eyes. · A.', size: 30 }), [-0.9, 1.9, 0.06]);
    tag(note, 'stair-gate'); pivot.add(note);
    m.stairGate = pivot;
    add(pivot);
  }

  // ----- The Queen of the Night in her raised bed -----
  {
    add(mesh(new THREE.CylinderGeometry(BED.r, BED.r + 0.1, BED.h, 40), M.wall, [0, BED.h / 2, 0]));
    add(mesh(new THREE.TorusGeometry(BED.r, 0.08, 8, 48), M.brass, [0, BED.h, 0], [Math.PI / 2, 0, 0]));
    add(mesh(new THREE.CircleGeometry(BED.r - 0.05, 40), M.soil, [0, BED.h - 0.02, 0], [-Math.PI / 2, 0, 0]));
    solid([-BED.r * 0.8, 0, -BED.r * 0.8], [BED.r * 0.8, BED.h, BED.r * 0.8]);
    solid([-BED.r * 0.55, 0, -BED.r], [BED.r * 0.55, BED.h, BED.r]);
    solid([-BED.r, 0, -BED.r * 0.55], [BED.r, BED.h, BED.r * 0.55]);
    m.queen = buildQueen(M);
    m.queen.position.set(0.35, BED.h, 0.55);
    add(m.queen);
    // her plaque, on the rim facing the keepers' box
    const plaque = paperMesh(0.6, 0.34, (g, w, h) => { g.fillStyle = '#6a4a1a'; g.fillRect(0, 0, w, h); g.fillStyle = PAL.brass; g.fillRect(8, 8, w - 16, h - 16); write(g, 'THE QUEEN OF THE NIGHT', w / 2, h * 0.42, { font: DISPLAY, size: 34, align: 'center', color: '#2a1a08', max: w - 40 }); write(g, 'Selenicereus grandiflorus · 1902', w / 2, h * 0.75, { size: 26, align: 'center', italic: true, color: '#2a1a08' }); }, [0, 0.5, BED.r + 0.11]);
    tag(plaque, 'plaque'); add(plaque);
  }
  // the keepers' box, on a little stand south of the bed
  {
    add(mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), M.darkwood, [KEEPERS_BOX[0], 0.25, KEEPERS_BOX[2]]));
    const b = mesh(new THREE.BoxGeometry(0.62, 0.16, 0.42), M.wood, [KEEPERS_BOX[0], 0.58, KEEPERS_BOX[2]]);
    tag(b, 'keepers-box'); add(b);
    const lid = mesh(new THREE.BoxGeometry(0.62, 0.03, 0.42), M.wood, [0, 0.08, -0.21]);
    lid.geometry.translate(0, 0, 0.21); lid.rotation.x = -1.2;
    b.add(lid);
    const letter = paperMesh(0.3, 0.2, (g, w, h) => drawPaper(g, w, h, { title: 'To the Keepers', text: 'My brother built this house and I filled it with color…', size: 26 }), [-0.1, 0.09, 0.02], [-Math.PI / 2, 0, 0.1]);
    tag(letter, 'keepers-box'); b.add(letter);
    const matches = mesh(new THREE.BoxGeometry(0.1, 0.02, 0.06), std('#b3122e'), [0.18, 0.09, 0.08]);
    b.add(matches);
    solid([-0.25, 0, KEEPERS_BOX[2] - 0.25], [0.25, 0.66, KEEPERS_BOX[2] + 0.25]);
  }
  // palms in tubs around the room, ferns at their feet
  {
    const rnd = seeded(21);
    for (const [x, z] of [[-10, -10], [10, -10.5], [-10.5, 10], [10, 10], [-11.5, -2.5], [11.5, 6], [-6, 11.5], [6.5, 11], [-7, -11.8], [8, -6.5]]) {
      add(mesh(new THREE.CylinderGeometry(0.75, 0.6, 0.9, 16), M.verd, [x, 0.45, z]));
      solid([x - 0.6, 0, z - 0.6], [x + 0.6, 0.9, z + 0.6]);
      add(palm(M, x, z, 4 + rnd() * 2.5, rnd));
      solid([x - 0.22, 0.9, z - 0.22], [x + 0.22, 4, z + 0.22]); // the trunk
    }
  }

  // ----- The Moth Lantern on its cable, and the winch on the gallery -----
  {
    const L = buildLantern(M);
    L.position.set(0, LANTERN.up, 0);
    m.lantern = add(L);
    m.lanternParts = L.userData;
    // its body, solid once it has come to rest at the bottom (client.js)
    m.lanternStop = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.5, 1.1), new THREE.MeshBasicMaterial({ visible: false }));
    m.lanternStop.raycast = () => {};
    L.add(m.lanternStop);
    for (const [pt, slot] of Object.entries(L.userData.slots)) tag(slot, 'slot', { point: pt });
    tag(L.userData.burner, 'burner');
    tag(L.userData.crownHit, 'crown'); tag(L.userData.crownCap, 'crown'); // the cap is the crown too: from below it's what you see
    for (const o of L.userData.body) tag(o, 'lantern');
    // the cable from the dome's crown
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1, 6), M.iron);
    cable.raycast = () => {};
    m.cable = add(cable);
    // the winch: a drum on an iron frame, the brake lever and the handle
    const [bx, , bz] = WINCH.brake;
    add(box([0.6, 7, -14], [3.4, 7.25, -13.2], M.iron));
    const drum = mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.0, 20), M.darkwood, [2.0, 7.75, -13.6], [0, 0, Math.PI / 2]);
    m.drum = add(drum);
    solid([0.95, 7, -14], [3.1, 8.95, -13.27]); // the winch
    for (const x of [1.45, 2.55]) add(box([x - 0.05, 7.25, -13.9], [x + 0.05, 8.1, -13.3], M.iron));
    const brake = new THREE.Group(); brake.position.set(bx, 7.3, bz);
    const lever = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 8), M.brass, [0, 0.45, 0]);
    const knob = mesh(new THREE.SphereGeometry(0.07, 12, 8), std('#b3122e'), [0, 0.92, 0]);
    brake.add(lever, knob); brake.rotation.x = 0.35;
    tag(lever, 'brake'); tag(knob, 'brake');
    m.brake = add(brake);
    const crank = new THREE.Group(); crank.position.set(WINCH.crank[0], 7.75, WINCH.crank[2]);
    const arm = mesh(new THREE.BoxGeometry(0.06, 0.5, 0.06), M.iron, [0, 0.22, 0]);
    const grip = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.26, 10), M.wood, [0.13, 0.45, 0], [0, 0, Math.PI / 2]);
    crank.add(arm, grip);
    tag(arm, 'crank'); tag(grip, 'crank');
    m.crank = add(crank);
    // the lock box on its post, the card above it
    add(box([WINCH.box[0] - 0.05, 7, WINCH.box[2] - 0.05], [WINCH.box[0] + 0.05, WINCH.box[1] - 0.15, WINCH.box[2] + 0.05], M.iron));
    const lockBox = mesh(new THREE.BoxGeometry(0.5, 0.3, 0.36), M.brass, WINCH.box);
    tag(lockBox, 'winch-box'); add(lockBox);
    solid([WINCH.box[0] - 0.25, 7, -14], [WINCH.box[0] + 0.25, WINCH.box[1] + 0.5, WINCH.box[2] + 0.18]);
    m.lockLid = mesh(new THREE.BoxGeometry(0.5, 0.03, 0.36), M.brass, [0, 0.165, -0.18]);
    m.lockLid.geometry.translate(0, 0, 0.18); lockBox.add(m.lockLid);
    const card = paperMesh(0.56, 0.4, (g, w, h) => drawPaper(g, w, h, { title: 'The Lantern Winch', text: 'One holds the brake off, one winds. Let go of either and it stops.', size: 30 }), WINCH.card);
    tag(card, 'winch-card'); add(card);
    m.cableTop = new THREE.Vector3(0, DOME.base + DOME.h - 0.7, 0);
    // the second cable, from the crown pulley down to the winch drum
    const run = new THREE.Vector3(2.0, 7.95, -13.6).sub(m.cableTop);
    const c2 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, run.length(), 6), M.iron);
    c2.position.copy(m.cableTop).addScaledVector(run, 0.5);
    c2.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), run.clone().normalize());
    c2.raycast = () => {};
    add(c2);
  }

  // ----- The pump by the Grotto gate, and the gate -----
  {
    const { x, z, arm } = PUMP;
    add(mesh(new THREE.CylinderGeometry(0.22, 0.28, 1.0, 14), M.verd, [x, 0.5, z]));
    add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.4, 8), M.iron, [x, 1.15, z]));
    solid([x - 0.3, 0, z - 0.3], [x + 0.3, 1.0, z + 0.3]);
    const pivot = new THREE.Group(); pivot.position.set(x, 1.3, z);
    m.pumpPivot = add(pivot);
    // the ends you grip (they're there with or without the handle, to aim at)
    for (const [id, s] of [['pump-a', -1], ['pump-b', 1]]) {
      const hit = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.set(0, 0, s * arm);
      tag(hit, id); pivot.add(hit);
    }
    const sign = paperMesh(0.5, 0.3, (g, w, h) => drawPaper(g, w, h, { text: 'GROTTO GATE: pump the pool down to lift the gate. (The handle lives in the cellar.)', size: 28 }), [H - 0.03, 1.74, 2.4], [0, -Math.PI / 2, 0]);
    tag(sign, 'pump-card'); add(sign);
    // the portcullis
    const gate = new THREE.Group();
    for (let i = 0; i < 8; i++) gate.add(mesh(new THREE.BoxGeometry(0.06, 3.1, 0.06), M.iron, [0, 1.55, -1.4 + i * 0.4]));
    for (const yy of [0.5, 1.5, 2.5]) gate.add(mesh(new THREE.BoxGeometry(0.08, 0.08, 3.0), M.iron, [0, yy, 0]));
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.1, 3.0), new THREE.MeshBasicMaterial({ visible: false }));
    // the blocker stays put (it doesn't rise with a half-lifted gate) until the pump is done
    block.position.set(H + 0.2, 1.55, 0); block.userData.collider = true; block.userData.blocksAim = false;
    tag(block, 'grotto-gate');
    m.grottoBlock = add(block);
    gate.position.set(H + 0.2, 0, 0);
    m.grottoGate = add(gate);
  }

  // ----- The cellar hatch: two leaves with the moth lock -----
  {
    const w = (HATCH.x1 - HATCH.x0) / 2, len = HATCH.z1 - HATCH.z0;
    m.hatchLeaves = [];
    for (const s of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(s * (w * 2) / 2, 0, (HATCH.z0 + HATCH.z1) / 2);
      const leaf = mesh(new THREE.BoxGeometry(w, 0.08, len), M.iron, [-s * w / 2, 0.04, 0]);
      leaf.userData.collider = true;
      tag(leaf, 'hatch');
      pivot.add(leaf);
      // a moth in brass on each leaf
      const moth = mesh(new THREE.CircleGeometry(0.22, 18), M.brass, [-s * w / 2, 0.085, 0], [-Math.PI / 2, 0, 0]);
      tag(moth, 'hatch'); pivot.add(moth);
      add(pivot);
      m.hatchLeaves.push({ pivot, s });
    }
    // the lock: a ring of three brass dials at the hatch's foot
    const lock = mesh(new THREE.BoxGeometry(0.5, 0.12, 0.22), M.brass, [0, 0.06, HATCH.z1 + 0.2]);
    tag(lock, 'hatch'); add(lock);
    // steps down into the cellar
    const n = 12, rise = 4 / n, run = (HATCH.z1 - HATCH.z0) / n;
    for (let i = 1; i <= n; i++) {
      const z1 = HATCH.z1 - (i - 1) * run, z0 = z1 - run, top = -i * rise;
      solid([HATCH.x0, CELLAR.floor, z0], [HATCH.x1, top, z1]);
      if (i === n) continue; // the last tread is the cellar floor
      add(box([HATCH.x0 + 0.004, top - 0.05, z0], [HATCH.x1 - 0.004, top, z1 + 0.02], M.darkwood));
      add(box([HATCH.x0, CELLAR.floor, z0], [HATCH.x1, top - 0.05, z1], M.brick, { tile: 1.5 }));
    }
    // a rail in the opening so nobody walks off the sides into the dark
    // (on iron posts, and solid: it used to float there and could be walked through)
    for (const x of [HATCH.x0 - 0.04, HATCH.x1 + 0.04]) {
      add(box([x - 0.03, 0.85, HATCH.z0], [x + 0.03, 0.9, HATCH.z1], M.brass));
      for (const z of [HATCH.z0 + 0.03, (HATCH.z0 + HATCH.z1) / 2, HATCH.z1 - 0.03]) add(box([x - 0.025, 0, z - 0.025], [x + 0.025, 0.85, z + 0.025], M.iron));
      solid([x - 0.05, 0, HATCH.z0], [x + 0.05, 0.9, HATCH.z1]);
    }
  }

  // ================= The Boiler Cellar =================
  {
    const C = CELLAR;
    add(floor(C.x0, C.x1, C.z0, C.z1, C.floor, M.stone, { tile: 1.8 }));
    solid([C.x0 - t, C.floor - 0.3, C.z0 - t], [C.x1 + t, C.floor, C.z1 + t]);
    add(floor(C.x0, C.x1, C.z0, C.z1, C.ceil, M.plain, { holes: [[HATCH.x0, HATCH.x1, HATCH.z0, HATCH.z1]], down: true }));
    for (const [min, max] of [[[C.x0 - t, C.floor, C.z0 - t], [C.x1 + t, C.ceil, C.z0]], [[C.x0 - t, C.floor, C.z1], [C.x1 + t, C.ceil, C.z1 + t]], [[C.x0 - t, C.floor, C.z0], [C.x0, C.ceil, C.z1]], [[C.x1, C.floor, C.z0], [C.x1 + t, C.ceil, C.z1]]]) {
      solid(min, max); add(box(min, max, M.brick, { tile: 1.5 }));
    }
    // pipes along the ceiling, gauges, the boiler
    for (const z of [-12.6, -3]) add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 19.6, 10), M.verd, [0, C.ceil - 0.25, z], [0, 0, Math.PI / 2]));
    for (const x of [-8.5, 8.6]) add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 10.5, 10), M.iron, [x, C.ceil - 0.5, -7.8], [Math.PI / 2, 0, 0]));
    const boiler = mesh(new THREE.CylinderGeometry(1.2, 1.2, 3.0, 24), M.iron, [-6, C.floor + 1.5, -11.6]);
    add(boiler);
    solid([-7.2, C.floor, -12.8], [-4.8, C.floor + 3, -10.4]);
    for (let i = 0; i < 3; i++) add(mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 18), M.brass, [-6 + (i - 1) * 0.45, C.floor + 2.2, -10.38], [Math.PI / 2, 0, 0]));
    // the gas manifold on the east wall: five valve wheels on one pipe, and the line's lever
    add(mesh(new THREE.CylinderGeometry(0.09, 0.09, 6.6, 10), M.brass, [9.75, -2.55, -8.0], [Math.PI / 2, 0, 0]));
    solid([9.62, -2.68, -11.3], [10, -2.42, -4.6]);
    solid([9.65, C.floor, -4.8], [10, C.ceil, -4.6]);
    add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.3, 10), M.brass, [9.75, -2.55 + 1.65, -4.7]));
    m.valves = [];
    for (let i = 0; i < VALVES; i++) {
      const [x, y, z] = VALVE_AT(i);
      const wheel = new THREE.Group(); wheel.position.set(x, y, z); wheel.rotation.y = -Math.PI / 2;
      const mat = std('#888888', { roughness: 0.55, metalness: 0.1 });
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 8, 24), mat);
      for (let k = 0; k < 3; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.03, 0.03), mat); sp.rotation.z = (k * Math.PI) / 3; wheel.add(sp); }
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 10), M.brass); hub.rotation.x = Math.PI / 2;
      wheel.add(rim, hub);
      const flag = mesh(new THREE.BoxGeometry(0.05, 0.2, 0.03), M.white, [0, 0.33, 0.02]);
      wheel.add(flag);
      const hit = new THREE.Mesh(new THREE.CircleGeometry(0.24, 16), new THREE.MeshBasicMaterial({ visible: false }));
      wheel.add(hit);
      tag(hit, 'valve', { n: i });
      tag(rim, 'valve', { n: i });
      const label = paperMesh(0.16, 0.1, (g, w, h) => { g.fillStyle = '#d8cca8'; g.fillRect(0, 0, w, h); write(g, ROMAN[i], w / 2, h * 0.72, { font: DISPLAY, size: 44, align: 'center', color: '#2a1a08' }); }, [x - 0.03, y - 0.34, z], [0, -Math.PI / 2, 0]);
      add(label);
      add(wheel);
      m.valves.push({ wheel, mat, flag });
    }
    const leverBase = mesh(new THREE.BoxGeometry(0.12, 0.4, 0.3), M.iron, [9.85, -2.3, -4.2]);
    add(leverBase);
    const gl = new THREE.Group(); gl.position.set(9.75, -2.3, -4.2);
    const glArm = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 8), M.brass, [0, 0.3, 0]);
    const glKnob = mesh(new THREE.SphereGeometry(0.06, 10, 8), std('#1a1a1a'), [0, 0.6, 0]);
    gl.add(glArm, glKnob); gl.rotation.z = 0.5;
    tag(glArm, 'gas-lever'); tag(glKnob, 'gas-lever');
    m.gasLever = add(gl);
    const gauge = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 20), M.white, [9.7, -1.6, -4.7], [0, 0, Math.PI / 2]);
    add(gauge);
    m.gaugeNeedle = mesh(new THREE.BoxGeometry(0.01, 0.1, 0.01), std('#b3122e'), [9.67, -1.6, -4.7]);
    m.gaugeNeedle.geometry.translate(0, 0.05, 0);
    add(m.gaugeNeedle);
    const cardM = paperMesh(0.42, 0.3, (g, w, h) => drawPaper(g, w, h, { title: 'Lantern Line', text: 'Open the valves that look dark to me. Leave the light ones shut. Then try the line. · A. H.', size: 26 }), [9.57, -1.7, -6.3], [0, -Math.PI / 2, 0]);
    tag(cardM, 'gas-card'); add(cardM);
    // the pipe cupboard (opens when the gas is on)
    add(box([9.85, C.floor, -4.0], [9.95, -1.8, -2.7], M.darkwood));
    for (const z of [-4.0, -2.75]) add(box([9.0, C.floor, z], [9.95, -1.8, z + 0.05], M.darkwood));
    add(box([9.0, -1.85, -4.0], [9.95, -1.8, -2.7], M.darkwood));
    add(box([9.0, C.floor, -4.0], [9.95, C.floor + 0.3, -2.7], M.darkwood));
    solid([9.0, C.floor, -4.0], [10, -1.8, -2.7]);
    const door = new THREE.Group(); door.position.set(9.0, -2.9, -2.7);
    const dm = mesh(new THREE.BoxGeometry(0.05, 2.1, 1.29), M.wood, [0, 0, -0.65]);
    tag(dm, 'pipe-cupboard'); door.add(dm);
    m.cupboardDoor = add(door);
    // shelves inside (the cupboard's front is open: its inside is a dark recess)
    add(box([9.2, -2.55, -3.95], [9.9, -2.5, -2.75], M.wood));
    add(box([9.2, -3.35, -3.95], [9.9, -3.3, -2.75], M.wood));
    // Anselm's desk on the west wall: his card and Ottilie's scrap
    add(box([-9.95, C.floor, -8.2], [-8.9, C.floor + 0.8, -6.0], M.wood));
    solid([-9.95, C.floor, -8.2], [-8.9, C.floor + 0.8, -6.0]);
    const desk1 = paperMesh(0.36, 0.26, (g, w, h) => drawPaper(g, w, h, { title: 'Lantern Line', text: 'Open the valves that look dark to me…', size: 26 }), [-9.35, C.floor + 0.81, -7.5], [-Math.PI / 2, 0, 0.2]);
    tag(desk1, 'gas-card'); add(desk1);
    const desk2 = paperMesh(0.3, 0.2, (g, w, h) => drawPaper(g, w, h, { text: 'He says red looks to him the way a shadow does…', size: 26, hand: true }), [-9.4, C.floor + 0.81, -6.7], [-Math.PI / 2, 0, -0.3]);
    tag(desk2, 'gas-scrap'); add(desk2);
    add(mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.4, 12), M.brass, [-9.6, C.floor + 1.0, -7.9]));
    // the clockwork for the night gates (north wall): big wheels, stopped
    for (const [x, y, r] of [[1.5, -2.2, 0.9], [3.1, -1.6, 0.55], [2.7, -3.0, 0.45]]) {
      const g = mesh(new THREE.CylinderGeometry(r, r, 0.1, 24), M.brass, [x, y, C.z0 + 0.15], [Math.PI / 2, 0, 0]);
      add(g);
    }
    const clockSign = paperMesh(0.5, 0.2, (g, w, h) => { g.fillStyle = '#1a1612'; g.fillRect(0, 0, w, h); write(g, 'NIGHT GATES · OPEN AT SIX', w / 2, h * 0.65, { font: DISPLAY, size: 30, align: 'center', color: PAL.brass, max: w - 20 }); }, [2.2, -0.9, C.z0 + 0.04]);
    tag(clockSign, 'clockwork'); add(clockSign);
  }

  // ================= The Showroom =================
  {
    const S = SHOW, h = S.h;
    add(floor(S.x0, S.x1 + 0, S.z0, S.z1, 0, M.floor, { tile: 1.6 }));
    add(floor(ALCOVE.x0, ALCOVE.x1, ALCOVE.z0, ALCOVE.z1, 0, M.floor, { tile: 1.6 }));
    solid([S.x0 - t, -0.3, S.z0], [ALCOVE.x1 + t, 0, S.z1 + t]);
    add(floor(S.x0, S.x1, S.z0, S.z1, h, M.plain, { down: true }));
    add(floor(ALCOVE.x0, ALCOVE.x1, ALCOVE.z0, ALCOVE.z1, 3.2, M.plain, { down: true }));
    solid([S.x0 - t, h, S.z0], [ALCOVE.x1 + t, h + 0.3, S.z1 + t]);
    const wall = (min, max) => { solid(min, max); add(box(min, max, M.wall, { tile: 1.4 })); };
    wall([S.x0 - t, 0, S.z0], [S.x0, h, S.z1]); // west
    wall([S.x1, 0, S.z0], [S.x1 + t, h, ALCOVE.z0 - 0.004]); // east, either side of the alcove
    wall([S.x1, 0, ALCOVE.z1 + 0.004], [S.x1 + t, h, S.z1]);
    wall([S.x1, 3.21, ALCOVE.z0 - 0.004], [S.x1 + t, h, ALCOVE.z1 + 0.004]);
    wall([ALCOVE.x0 + t - 0.01, 0, ALCOVE.z0 - t], [ALCOVE.x1 + t, 3.2, ALCOVE.z0]);
    wall([ALCOVE.x0 + t - 0.01, 0, ALCOVE.z1], [ALCOVE.x1 + t, 3.2, ALCOVE.z1 + t]);
    wall([ALCOVE.x1, 0, ALCOVE.z0], [ALCOVE.x1 + t, 3.2, ALCOVE.z1]);
    wall([S.x0 - t, 0, S.z1], [-2.2, h, S.z1 + t]); // south, either side of the night gates
    wall([2.2, 0, S.z1], [S.x1 + t, h, S.z1 + t]);
    wall([-2.2, 3.6, S.z1], [2.2, h, S.z1 + t]);
    // the night gates: iron, locked
    const gates = new THREE.Group();
    for (let i = 0; i < 15; i++) gates.add(mesh(new THREE.BoxGeometry(0.05, 3.5, 0.05), M.iron, [-2.1 + i * 0.3, 1.75, S.z1 - 0.1]));
    for (const y of [0.4, 1.8, 3.2]) gates.add(mesh(new THREE.BoxGeometry(4.4, 0.06, 0.06), M.verd, [0, y, S.z1 - 0.1]));
    const gateHit = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.6, 0.12), new THREE.MeshBasicMaterial({ visible: false }));
    gateHit.position.set(0, 1.8, S.z1 - 0.1); tag(gateHit, 'night-gates'); gates.add(gateHit);
    solid([-2.2, 0, S.z1 - 0.2], [2.2, 3.6, S.z1]);
    add(gates);
    // the storm beyond the gates
    const storm = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 3.6), new THREE.MeshBasicMaterial({ color: '#0a0e1c' }));
    storm.position.set(0, 1.8, S.z1 + 0.3); storm.rotation.y = Math.PI; add(storm);
    m.stormPlane = storm;
    // high windows down both long walls
    const tex = drawing(256, 384, (g, w, hh) => drawPane(g, w, hh, { seed: 77, motif: 'wisteria', shape: 'panel' }));
    const wm = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.2 });
    for (const z of [16.5, 21.5, 26.5]) {
      const o = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.1), wm); o.position.set(S.x0 + 0.02, 4.4, z); o.rotation.y = Math.PI / 2; add(o);
      if (z < 18 || z > 26) { const o2 = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.1), wm); o2.position.set(S.x1 - 0.02, 4.4, z); o2.rotation.y = -Math.PI / 2; add(o2); }
    }
    // the four lamps on their plinths, with labels on the bases
    m.lamps = {};
    for (const l of LAMPS) {
      const [x, z] = LAMP_AT[l.id];
      add(box([x - 0.4, 0, z - 0.4], [x + 0.4, 0.85, z + 0.4], M.darkwood));
      solid([x - 0.4, 0, z - 0.4], [x + 0.4, 0.85, z + 0.4]);
      const lamp = buildLamp(M, l.id);
      lamp.position.set(x, 0.85, z);
      solid([x - 0.2, 0.85, z - 0.2], [x + 0.2, 1.9, z + 0.2]);
      add(lamp);
      for (const o of lamp.userData.hits) tag(o, 'lamp', { lamp: l.id });
      const label = drawing(320, 120, (g, w, hh, cat = 0) => drawLampLabel(g, w, hh, l, cat));
      const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.19), new THREE.MeshStandardMaterial({ map: label, color: '#8c877e', roughness: 1 }));
      lab.position.set(x, 0.55, z + (z < 21 ? 0.41 : -0.41)); if (z > 21) lab.rotation.y = Math.PI;
      tag(lab, 'lamp-label', { lamp: l.id }); add(lab);
      // the moth the shade throws on the ceiling when a flashlight shines up into it
      const throwMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      const throwMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), throwMat);
      throwMesh.rotation.x = Math.PI / 2; throwMesh.position.set(x, h - 0.02, z); throwMesh.raycast = () => {};
      add(throwMesh);
      m.lamps[l.id] = { lamp, label, throwMat, throwMesh, shade: new THREE.Vector3(x, LAMP_SHADE_Y, z) };
    }
    // the counter with Ottilie's filter case
    add(box([-1.4, 0, 20.6], [1.4, 1.0, 21.5], M.darkwood));
    solid([-1.4, 0, 20.6], [1.4, 1.0, 21.5]);
    add(box([-1.45, 0.98, 20.55], [1.45, 1.02, 21.55], M.brass));
    // a hollow tray: a brass floor and rim round a velvet bed the glass lies on
    const CW = 1.3, CD = 0.42, cx = 0.04, cz = 21.02;
    const caseBox = mesh(new THREE.BoxGeometry(CW, 0.012, CD), M.brass, [cx, 1.026, cz]);
    tag(caseBox, 'case'); add(caseBox);
    add(mesh(new THREE.BoxGeometry(CW - 0.04, 0.008, CD - 0.04), std('#3a1424', { roughness: 1 }), [cx, 1.036, cz]));
    for (const [w, d, x, z] of [[CW, 0.02, 0, -CD / 2 + 0.01], [CW, 0.02, 0, CD / 2 - 0.01], [0.02, CD, -CW / 2 + 0.01, 0], [0.02, CD, CW / 2 - 0.01, 0]]) {
      const rim = mesh(new THREE.BoxGeometry(w, 0.1, d), M.brass, [cx + x, 1.07, cz + z]);
      tag(rim, 'case'); add(rim);
    }
    const lid = new THREE.Group(); lid.position.set(cx, 1.12, cz - CD / 2);
    const lidM = mesh(new THREE.BoxGeometry(CW, 0.02, CD), M.brass, [0, 0.01, CD / 2]);
    tag(lidM, 'case'); lid.add(lidM);
    const lidCard = paperMesh(0.5, 0.3, (g, w, hh) => drawPaper(g, w, hh, { title: 'Filters', text: 'Red glass makes red ink disappear…', size: 26 }), [0, -0.002, 0.2], [Math.PI / 2, 0, Math.PI]);
    lid.add(lidCard);
    m.caseLid = add(lid);
    const lockFace = mesh(new THREE.BoxGeometry(0.3, 0.08, 0.02), M.iron, [cx, 1.07, cz + CD / 2 + 0.01]);
    tag(lockFace, 'case'); add(lockFace);
    // the lightbox in the east alcove: six plates in a row, a museum card, Anselm's postcard
    add(box([ALCOVE.x1 - 0.25, 0.9, ALCOVE.z0 + 0.4], [ALCOVE.x1, 2.2, ALCOVE.z1 - 0.4], M.darkwood));
    solid([ALCOVE.x1 - 0.25, 0.9, ALCOVE.z0 + 0.4], [ALCOVE.x1, 2.2, ALCOVE.z1 - 0.4]);
    const glowBox = new THREE.Mesh(new THREE.PlaneGeometry(ALCOVE.z1 - ALCOVE.z0 - 1.0, 1.1), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff4dc').multiplyScalar(0.3), toneMapped: false }));
    glowBox.position.set(ALCOVE.x1 - 0.27, 1.55, (ALCOVE.z0 + ALCOVE.z1) / 2); glowBox.rotation.y = -Math.PI / 2;
    add(glowBox);
    m.plates = [];
    for (let i = 0; i < 6; i++) {
      const [x, y, z] = PLATE_AT(i);
      const whiteTex = drawing(256, 256, () => {});
      const redTex = drawing(256, 256, () => {});
      const base = new THREE.Mesh(new THREE.CircleGeometry(0.3, 32), new THREE.MeshBasicMaterial({ map: whiteTex, transparent: true, toneMapped: false }));
      base.position.set(x - 0.06, y, z); base.rotation.y = -Math.PI / 2;
      const red = new THREE.Mesh(new THREE.CircleGeometry(0.3, 32), new THREE.MeshBasicMaterial({ map: redTex, transparent: true, opacity: 0, toneMapped: false, depthWrite: false }));
      red.position.set(x - 0.07, y, z); red.rotation.y = -Math.PI / 2; red.raycast = () => {};
      tag(base, 'plate', { n: i });
      add(base); add(red);
      m.plates.push({ base, red, whiteTex, redTex, center: new THREE.Vector3(x - 0.06, y, z) });
    }
    const museum = paperMesh(0.5, 0.3, (g, w, hh) => drawPaper(g, w, hh, { title: 'Color Plates', text: 'Made by Ottilie Hask for her brother Anselm, c. 1905.', size: 26 }), [ALCOVE.x1 - 0.27, 2.45, ALCOVE.z0 + 0.9], [0, -Math.PI / 2, 0]);
    tag(museum, 'plates-card'); add(museum);
    const post = paperMesh(0.34, 0.24, (g, w, hh) => drawPaper(g, w, hh, { text: 'Otti, I\'ve made the cellar hatch take my numbers, not yours…', size: 24, hand: true }), [ALCOVE.x1 - 0.27, 2.4, ALCOVE.z1 - 0.8], [0, -Math.PI / 2, 0.06]);
    tag(post, 'postcard'); add(post);
    // display cases of glass along the west wall (decoration)
    for (const z of [17, 22, 26]) {
      add(box([S.x0 + 0.1, 0, z - 0.8], [S.x0 + 0.8, 0.9, z + 0.8], M.darkwood));
      solid([S.x0, 0, z - 0.8], [S.x0 + 0.8, 0.9, z + 0.8]);
      for (let k = 0; k < 3; k++) add(mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.35, 10), new THREE.MeshStandardMaterial({ color: ['#b3122e', '#1d4fb8', '#14875a'][k], roughness: 0.15, metalness: 0.1, emissive: ['#b3122e', '#1d4fb8', '#14875a'][k], emissiveIntensity: 0.15 }), [S.x0 + 0.45, 1.07, z - 0.45 + k * 0.45]));
    }
  }

  // ================= The Atelier =================
  {
    const A = ATELIER, h = A.h;
    add(floor(A.x0, A.x1, A.z0, A.z1, 0, M.floor, { tile: 1.4 }));
    solid([A.x0 - t, -0.3, A.z0 - t], [A.x1, 0, A.z1 + t]);
    add(floor(A.x0, A.x1, A.z0, A.z1, h, M.plain, { down: true }));
    solid([A.x0 - t, h, A.z0 - t], [A.x1, h + 0.3, A.z1 + t]);
    const wall = (min, max, mat = M.brick) => { solid(min, max); add(box(min, max, mat, { tile: 1.5 })); };
    wall([A.x0 - t, 0, A.z0 - t], [A.x1, h, A.z0]);
    wall([A.x0 - t, 0, A.z1], [A.x1, h, A.z1 + t]);
    wall([A.x0 - t, 0, A.z0], [A.x0, h, A.z1]);
    // a skylight of leaded glass down the middle
    const tex = drawing(512, 256, (g, w, hh) => drawPane(g, w, hh, { seed: 91, motif: 'iris', shape: 'rect' }));
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(8, 3), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.25 }));
    sky.rotation.x = Math.PI / 2; sky.position.set(-23, h - 0.03, 0); add(sky);
    // the door from the Palm House, with the dragonfly lock (on the Palm House side)
    const pivot = new THREE.Group(); pivot.position.set(-H - 0.2, 0, -1.5);
    const door = mesh(new THREE.BoxGeometry(0.1, 3.0, 3.0), M.darkwood, [0, 1.5, 1.5]);
    door.userData.collider = true; tag(door, 'atelier-door');
    pivot.add(door);
    const panel = drawing(256, 256, (g, w, hh) => drawPane(g, w, hh, { seed: 5, motif: 'iris', shape: 'moon' }));
    for (const s of [1, -1]) {
      const o = new THREE.Mesh(new THREE.CircleGeometry(0.55, 32), new THREE.MeshStandardMaterial({ map: panel, emissiveMap: panel, emissive: '#ffffff', emissiveIntensity: 0.2 }));
      o.position.set(s * 0.06, 1.9, 1.5); o.rotation.y = s * Math.PI / 2;
      tag(o, 'atelier-door'); pivot.add(o);
    }
    const lock = mesh(new THREE.BoxGeometry(0.06, 0.3, 0.22), M.brass, [0.08, 1.15, 2.6]);
    tag(lock, 'atelier-door'); pivot.add(lock);
    m.atelierDoor = add(pivot);
    // benches and racks of colored sheet glass
    for (const [x0, z0, x1, z1] of [[-31.6, 3, -27, 4.2], [-20, -8.6, -15.5, -7.4], [-20, 7.4, -15.5, 8.6]]) {
      add(box([x0, 0, z0], [x1, 0.92, z1], M.wood));
      solid([x0, 0, z0], [x1, 0.92, z1]);
    }
    const jewels = ['#b3122e', '#1d4fb8', '#14875a', '#f2a51a', '#6b2fa0', '#0f8fa8'];
    for (let i = 0; i < 18; i++) {
      const c = jewels[i % jewels.length];
      const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.2, 0.9), new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, transparent: true, opacity: 0.75, emissive: c, depthWrite: false, emissiveIntensity: 0.06 }));
      sheet.position.set(-31.8 + (i % 6) * 0.05, 0.62, -2.5 + i * 0.27); sheet.rotation.z = 0.1;
      add(sheet);
    }
    solid([-32, 0, -3], [-31.3, 1.3, 2.6]);
    // the kiln (north-west), its test tile and glaze card, the drawer with its dial
    const { x, z } = KILN;
    add(box([x - 1.3, 0, z - 1.3], [x + 1.3, 2.3, z + 1.3], M.brick, { tile: 1.2 }));
    solid([x - 1.3, 0, z - 1.3], [x + 1.3, 2.3, z + 1.3]);
    add(mesh(new THREE.CylinderGeometry(0.3, 0.35, 2.2, 14), M.brick, [x - 0.6, 3.4, z - 0.6]));
    const mouth = mesh(new THREE.CircleGeometry(0.45, 20, 0, Math.PI), std('#0c0806'), [x + 1.31, 1.0, z], [0, Math.PI / 2, 0]);
    add(mouth);
    const kilnHit = new THREE.Mesh(new THREE.BoxGeometry(2.62, 2.3, 2.62), new THREE.MeshBasicMaterial({ visible: false }));
    kilnHit.position.set(x, 1.15, z); tag(kilnHit, 'kiln'); add(kilnHit);
    // the drawer, on the kiln's east face, slides out when its dial is right
    const drawer = new THREE.Group(); drawer.position.set(x + 1.3, 0.75, z + 1.0);
    const front = mesh(new THREE.BoxGeometry(0.06, 0.24, 0.6), M.brass, [0.03, 0, 0]);
    const tray = mesh(new THREE.BoxGeometry(0.6, 0.04, 0.56), M.iron, [-0.294, -0.1, 0]);
    drawer.add(front, tray);
    tag(front, 'kiln-drawer');
    const dial = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 16), M.iron, [0.07, 0, 0], [0, 0, Math.PI / 2]);
    tag(dial, 'kiln-drawer'); drawer.add(dial);
    m.kilnDrawer = add(drawer);
    // the test tile on its iron stand, turned to the room
    add(mesh(new THREE.CylinderGeometry(0.03, 0.05, 1.0, 8), M.iron, [TILE.center.x, 0.5, TILE.center.z]));
    solid([TILE.center.x - 0.16, 0, TILE.center.z - 0.16], [TILE.center.x + 0.16, 1.66, TILE.center.z + 0.16]);
    m.tileTex = drawing(512, 512, (g, w, hh, opts) => { if (opts) drawKilnTile(g, w, hh, opts); else { g.fillStyle = '#e8e4dc'; g.fillRect(0, 0, w, hh); } });
    const tile = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), new THREE.MeshStandardMaterial({ map: m.tileTex, roughness: 0.3, emissiveMap: m.tileTex, emissive: '#ffffff', emissiveIntensity: 0 }));
    tile.position.copy(TILE.center); tile.lookAt(TILE.center.clone().add(TILE.normal));
    tag(tile, 'kiln-tile'); add(tile);
    m.tile = tile;
    const glaze = paperMesh(0.48, 0.34, (g, w, hh) => drawPaper(g, w, hh, { title: 'The Gold Glaze', text: 'The gold fires right only when the tile looks gold. Let red and green meet on it.', size: 26 }), [x + 1.32, 1.7, z - 0.55], [0, Math.PI / 2, 0]);
    tag(glaze, 'glaze-card'); add(glaze);
    // a sample tray of uranium glass beads by the kiln (they blaze under Wood's glass)
    add(box([-26.6, 0, -8.9], [-25.4, 0.9, -8.1], M.wood));
    solid([-26.6, 0, -8.9], [-25.4, 0.9, -8.1]);
    m.sampleBeads = [];
    const beadMat = new THREE.MeshStandardMaterial({ color: '#c8e8b0', roughness: 0.2, emissive: PAL.uranium, emissiveIntensity: 0 });
    for (let i = 0; i < 7; i++) { const b = mesh(new THREE.SphereGeometry(0.04, 10, 8), beadMat, [-26.4 + i * 0.13, 0.94, -8.5 + (i % 2) * 0.1]); add(b); }
    m.sampleMat = beadMat;
    m.sampleAt = new THREE.Vector3(-26, 0.94, -8.5);
    const trayCard = paperMesh(0.3, 0.16, (g, w, hh) => drawPaper(g, w, hh, { text: 'Uranium glass (samples)', size: 30 }), [-26, 0.91, -8.25], [-Math.PI / 2, 0, 0]);
    tag(trayCard, 'samples'); add(trayCard);
    // the light table: a frosted top with the cartoon, a mirror under it tilted to the east
    const T2 = TABLE;
    for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(box([T2.x + lx * (T2.w / 2 - 0.06) - 0.05, 0, T2.z + lz * (T2.d / 2 - 0.06) - 0.05], [T2.x + lx * (T2.w / 2 - 0.06) + 0.05, T2.top, T2.z + lz * (T2.d / 2 - 0.06) + 0.05], M.wood));
    add(box([T2.x - T2.w / 2, T2.top - 0.08, T2.z - T2.d / 2], [T2.x + T2.w / 2, T2.top - 0.04, T2.z + T2.d / 2], M.wood));
    solid([T2.x - T2.w / 2, 0.5, T2.z - T2.d / 2], [T2.x + T2.w / 2, T2.top, T2.z + T2.d / 2]);
    m.cartoonTex = drawing(1024, 680, (g, w, hh, opts) => { if (opts) drawCartoon(g, w, hh, opts); else { g.fillStyle = '#1a1814'; g.fillRect(0, 0, w, hh); } });
    const top = new THREE.Mesh(new THREE.PlaneGeometry(T2.w - 0.1, T2.d - 0.1), new THREE.MeshStandardMaterial({ map: m.cartoonTex, emissiveMap: m.cartoonTex, emissive: '#ffffff', emissiveIntensity: 0, roughness: 0.6 }));
    top.rotation.x = -Math.PI / 2; top.position.set(T2.x, T2.top + 0.005, T2.z);
    tag(top, 'light-table'); add(top);
    m.tableTop = top;
    const mirror = mesh(new THREE.PlaneGeometry(1.0, 1.4), M.mirror, [MIRROR.x, MIRROR.y, MIRROR.z]);
    mirror.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 1.2, 0).normalize());
    tag(mirror, 'mirror'); add(mirror);
    m.mirror = mirror;
    add(box([T2.x - 0.85, 0.02, T2.z - 0.55], [T2.x + 0.1, 0.1, T2.z + 0.55], M.wood));
    const tcard = paperMesh(0.4, 0.26, (g, w, hh) => drawPaper(g, w, hh, { text: 'The Moth Lantern, from above. Cartoon no. 1, the last one I drew…', size: 24, hand: true }), [T2.x + T2.w / 2 - 0.25, T2.top + 0.01, T2.z + T2.d / 2 + 0.15], [-Math.PI / 2, 0, 0]);
    tag(tcard, 'light-table'); add(tcard);
    // cartoon drawers along the south wall
    for (let i = 0; i < 4; i++) {
      add(box([-30 + i * 2.6, 0, 8.1], [-27.8 + i * 2.6, 1.1, 8.95], M.darkwood));
      solid([-30 + i * 2.6, 0, 8.1], [-27.8 + i * 2.6, 1.1, 8.95]);
      for (let k = 0; k < 4; k++) add(box([-29.8 + i * 2.6, 0.12 + k * 0.25, 8.07], [-28 + i * 2.6, 0.3 + k * 0.25, 8.1], M.brass, { shadow: false }));
    }
  }

  // ================= The Fern Grotto =================
  {
    const G = GROTTO, h = G.h;
    const P = POOL;
    // the floor around the pool, the pool's ledges and bottom
    add(floor(G.x0, G.x1, G.z0, G.z1, 0, M.stone, { tile: 2, holes: [[P.x0, P.x1, P.z0, P.z1]] }));
    solid([G.x0, -0.3, G.z0 - t], [G.x1 + t, 0, P.z0]);
    solid([G.x0, -0.3, P.z1], [G.x1 + t, 0, G.z1 + t]);
    solid([G.x0, -0.3, P.z0], [P.x0, 0, P.z1]);
    solid([P.x1, -0.3, P.z0], [G.x1 + t, 0, P.z1]);
    // the rim (a low step), the ledge inside, the bottom
    const rim = (min, max) => { solid(min, max); add(box(min, max, M.stone, { tile: 1 })); };
    rim([P.x0 - 0.3, 0, P.z0 - 0.3], [P.x1 + 0.3, P.rim, P.z0]);
    rim([P.x0 - 0.3, 0, P.z1], [P.x1 + 0.3, P.rim, P.z1 + 0.3]);
    rim([P.x0 - 0.3, 0, P.z0], [P.x0, P.rim, P.z1]);
    rim([P.x1, 0, P.z0], [P.x1 + 0.3, P.rim, P.z1]);
    const L = P.ledge;
    const ledge = (min, max) => { solid(min, max); add(box(min, max, M.wall, { tile: 0.7 })); };
    ledge([P.x0, P.bottom - 0.3, P.z0], [P.x1, 0, P.z0 + L]);
    ledge([P.x0, P.bottom - 0.3, P.z1 - L], [P.x1, 0, P.z1]);
    ledge([P.x0, P.bottom - 0.3, P.z0 + L], [P.x0 + L, 0, P.z1 - L]);
    ledge([P.x1 - L, P.bottom - 0.3, P.z0 + L], [P.x1, 0, P.z1 - L]);
    solid([P.x0, P.bottom - 0.3, P.z0], [P.x1, P.bottom, P.z1]);
    add(floor(P.x0, P.x1, P.z0, P.z1, P.bottom, M.wall, { tile: 0.7 }));
    const water = new THREE.Mesh(new THREE.PlaneGeometry(P.x1 - P.x0, P.z1 - P.z0), M.water);
    water.rotation.x = -Math.PI / 2; water.position.set((P.x0 + P.x1) / 2, 0.2, (P.z0 + P.z1) / 2);
    water.raycast = () => {};
    m.water = add(water);
    const poolHit = new THREE.Mesh(new THREE.BoxGeometry(P.x1 - P.x0, 0.1, P.z1 - P.z0), new THREE.MeshBasicMaterial({ visible: false }));
    poolHit.position.set((P.x0 + P.x1) / 2, 0.2, (P.z0 + P.z1) / 2);
    tag(poolHit, 'pool'); add(poolHit);
    m.poolHit = poolHit;
    // rock walls and a rock ceiling
    const wall = (min, max) => { solid(min, max); add(box(min, max, M.rock, { tile: 2.5 })); };
    wall([G.x0, 0, G.z0 - t], [G.x1 + t, h, G.z0]);
    wall([G.x0, 0, G.z1], [G.x1 + t, h, G.z1 + t]);
    wall([G.x1, 0, G.z0], [G.x1 + t, h, G.z1]);
    add(floor(G.x0, G.x1, G.z0, G.z1, h, M.rock, { tile: 3, down: true }));
    solid([G.x0, h, G.z0 - t], [G.x1 + t, h + 0.3, G.z1 + t]);
    // boulders and the glow rock's face along the north wall
    const rnd = seeded(33);
    for (let i = 0; i < 14; i++) {
      const bx = G.x0 + 1 + rnd() * (G.x1 - G.x0 - 2), bz = rnd() < 0.5 ? G.z1 - 0.8 - rnd() * 1.5 : 4 + rnd() * 4;
      if (bx > P.x0 - 1.5 && bx < P.x1 + 1.5 && Math.abs(bz) < 4) continue;
      const r = 0.4 + rnd() * 0.7;
      const b = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), M.rock);
      b.position.set(bx, r * 0.6, bz); b.scale.y = 0.7; b.rotation.y = rnd() * 3;
      b.castShadow = b.receiveShadow = true; add(b);
      solid([bx - r * 0.8, 0, bz - r * 0.8], [bx + r * 0.8, r * 1.2, bz + r * 0.8]);
    }
    // the glow rock: a rough slope from the falls (east) down to the pool
    for (let i = 0; i < SHELLS + 2; i++) {
      const x0 = 31.6 - i * 0.95, yTop = 3.6 - i * 0.31;
      const top = Math.max(0.6, yTop);
      add(box([x0 - 0.95, 0, G.z0], [x0, top, G.z0 + 0.5 - (i % 2) * 0.012], M.rock, { tile: 1.2 }));
      solid([x0 - 1.0, 0, G.z0], [x0, top, G.z0 + 0.5]);
    }
    const rockTop = (x) => Math.max(0.6, 3.6 - Math.floor((31.6 - x) / 0.95) * 0.31);
    // the shells (numbered) and the glow-worm beads
    m.shells = [];
    const haloTex = canvasTexture(64, 64, (g, w, hh) => {
      const r = g.createRadialGradient(w / 2, hh / 2, 0, w / 2, hh / 2, w / 2);
      r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,0.55)'); r.addColorStop(1, 'rgba(255,255,255,0)');
      g.clearRect(0, 0, w, hh); g.fillStyle = r; g.fillRect(0, 0, w, hh);
    });
    for (let i = 0; i < SHELLS; i++) {
      const x = SHELL_X(i), y = SHELL_Y(i);
      const shell = new THREE.Group(); shell.position.set(x, y, SHELL_Z);
      const fan = new THREE.Mesh(new THREE.CircleGeometry(0.18, 14, 0, Math.PI), std('#e8dcc8', { roughness: 0.5 }));
      fan.rotation.z = Math.PI; fan.position.y = 0.06;
      for (let k = 0; k < 5; k++) { const rib = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.17, 0.012), std('#b8a888')); rib.position.set(Math.sin((k - 2) * 0.55) * 0.08, 0.06 - Math.cos((k - 2) * 0.55) * 0.08, 0.005); rib.rotation.z = (k - 2) * 0.55; shell.add(rib); }
      shell.add(fan);
      const numTex = drawing(96, 96, (g, w, hh, n = 0) => { g.clearRect(0, 0, w, hh); write(g, n ? String(n) : '', w / 2, hh * 0.72, { font: DISPLAY, size: 64, align: 'center', color: '#2a2016' }); });
      const num = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.13), new THREE.MeshStandardMaterial({ map: numTex, transparent: true, roughness: 0.6 }));
      num.position.set(0, -0.08, 0.02); shell.add(num);
      const hit = new THREE.Mesh(new THREE.CircleGeometry(0.22, 12), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.y = -0.02; shell.add(hit);
      shell.traverse((o) => { if (o.isMesh) tag(o, 'shell', { spot: i }); }); // its ribs and number too, or they'd catch the crosshair
      add(shell);
      const beadMat = new THREE.MeshStandardMaterial({ color: '#5c7355', roughness: 0.3, emissive: '#9be07a', emissiveIntensity: 0.25 });
      const bead = mesh(new THREE.SphereGeometry(0.06, 12, 8), beadMat, [x + 0.02, y + 0.32, SHELL_Z + 0.02]);
      add(bead);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: PAL.uranium, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      halo.position.set(x + 0.02, y + 0.32, SHELL_Z + 0.12); halo.scale.setScalar(0.62); halo.visible = false; halo.raycast = () => {};
      add(halo);
      m.shells.push({ shell, numTex, bead, beadMat, halo, at: new THREE.Vector3(x, y + 0.32, SHELL_Z + 0.02) });
    }
    // the ordinary glow-worms: pale green glass all over the rock
    {
      const r2 = seeded(8);
      const geos = [];
      for (let i = 0; i < 60; i++) {
        const g = new THREE.SphereGeometry(0.045, 8, 6);
        const onNorth = i < 34;
        const px = onNorth ? 17 + r2() * 14.5 : G.x1 - 0.04, pz = onNorth ? 0 : -8 + r2() * 16;
        const py = 0.7 + r2() * 5.5;
        if (onNorth && Math.abs(py - (3.0 - (30 - px) * 0.31 + 0.32)) < 0.5 && px <= 30.3 && px >= 21.7) continue; // keep clear of the shells' beads
        g.translate(px, py, onNorth ? (py < rockTop(px) ? G.z0 + 0.52 : G.z0 + 0.02) : pz);
        geos.push(g);
      }
      const beads = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshStandardMaterial({ color: '#b8d8a8', roughness: 0.2, emissive: '#9be07a', emissiveIntensity: 0.25 }));
      add(beads);
    }
    // the waterfall (north-east), a basin under it, a rill to the pool
    m.fallTex = canvasTexture(64, 256, (g, w, hh) => { g.fillStyle = '#0a2a34'; g.fillRect(0, 0, w, hh); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(180,230,255,${0.15 + Math.random() * 0.35})`; g.fillRect(Math.random() * w, Math.random() * hh, 1 + Math.random() * 3, 8 + Math.random() * 30); } });
    m.fallTex.wrapS = m.fallTex.wrapT = THREE.RepeatWrapping;
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 5.6), new THREE.MeshStandardMaterial({ map: m.fallTex, emissiveMap: m.fallTex, emissive: '#6ac0e0', emissiveIntensity: 0.35, transparent: true, opacity: 0.85, roughness: 0.1 }));
    fall.position.set(31.0, 3.4, G.z0 + 0.8); fall.raycast = () => {};
    add(fall);
    add(box([29.8, 0, G.z0 + 0.5], [G.x1, 0.45, G.z0 + 2.2], M.stone));
    solid([29.8, 0, G.z0 + 0.5], [G.x1, 0.45, G.z0 + 2.2]);
    const card = paperMesh(0.44, 0.3, (g, w, hh) => drawPaper(g, w, hh, { text: 'Anselm\'s grotto. The glow-worms are mine: most are ordinary green glass…', size: 24, hand: true }), [G.x0 + 0.03, 1.6, -3], [0, Math.PI / 2, 0]);
    tag(card, 'grotto-card'); add(card);
    // tree ferns
    const r3 = seeded(44);
    for (const [x, z] of [[17, 8], [19.5, 7], [28.5, 6.5], [30.8, 2], [16.5, -6], [18.5, -8.5]]) {
      add(fern(M, x, z, r3));
      solid([x - 0.16, 0, z - 0.16], [x + 0.16, 2.2, z + 0.16]);
    }
  }

  // ---------- Item meshes come from makeItem; the outer bounds ----------
  solid([-40, -6, -40], [40, -5, 40]);
  m.anchors = { lanternDown: new THREE.Vector3(0, LANTERN.down, 0) };

  soften(root, M.mirror);
  mergeStatic(root, [m.lantern, m.panes && Object.values(m.panes), m.stairGate, m.atelierDoor, m.grottoGate, m.pumpPivot, m.hatchLeaves.map((l) => l.pivot), m.valves.map((v) => v.wheel), m.cupboardDoor, m.kilnDrawer, m.caseLid, m.brake, m.crank, m.drum, m.gasLever, m.gaugeNeedle, m.water, m.queen, m.cable, m.dome, m.nocturne, interactables].flat().filter(Boolean));
  return { root, interactables, bounds, m };
}

// ---------- Pieces ----------
function paperMesh(w, h, draw, pos, rot) {
  const px = 512, py = Math.round((512 * h) / w);
  const tex = drawing(px, py, draw);
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, color: '#8c877e', roughness: 1 })); // dimmed: a flashlight up close mustn't blow paper out
  if (pos) o.position.set(...pos);
  if (rot) o.rotation.set(...rot);
  return o;
}

// The dome's glass: iron ribs from the foot to the crown, rings across, night-blue and teal
// panes with a border of jewel-colored flowers round the bottom
function drawDome(g, w, h) {
  const rnd = seeded(61);
  const ribs = 32, rings = 9;
  const blues = ['#1d2a6b', '#24357d', '#16205a', '#2d3d8a', '#123a52', '#1a4a60'];
  const jewels = ['#b3122e', '#f2a51a', '#14875a', '#6b2fa0', '#1d4fb8', '#d9541e'];
  for (let r = 0; r < rings; r++) for (let k = 0; k < ribs; k++) {
    const y0 = (r / rings) * h, y1 = ((r + 1) / rings) * h;
    const border = r >= rings - 2;
    const sub = border ? 2 : 1;
    for (let s = 0; s < sub; s++) {
      const x0 = (k / ribs) * w + (s / sub) * (w / ribs), x1 = x0 + w / ribs / sub;
      g.fillStyle = border ? jewels[Math.floor(rnd() * jewels.length)] : blues[Math.floor(rnd() * blues.length)];
      g.fillRect(x0, y0, x1 - x0, y1 - y0);
      if (border) { g.fillStyle = 'rgba(255,240,200,0.25)'; g.beginPath(); g.arc((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) * 0.28, 0, Math.PI * 2); g.fill(); }
    }
  }
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(255,255,255,${rnd() * 0.08})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 4 + rnd() * 18); }
  g.strokeStyle = '#08080a';
  g.lineWidth = 6;
  for (let k = 0; k <= ribs; k++) { g.beginPath(); g.moveTo((k / ribs) * w, 0); g.lineTo((k / ribs) * w, h); g.stroke(); }
  for (let r = 0; r <= rings; r++) { g.lineWidth = r === rings - 2 ? 10 : 6; g.beginPath(); g.moveTo(0, (r / rings) * h); g.lineTo(w, (r / rings) * h); g.stroke(); }
  g.fillStyle = '#08080a'; g.fillRect(0, 0, w, h * 0.05);
}
// A gallery pane: a moth etched in clear-ish glass, its point's letters in the corner
function drawPaneGlass(g, w, h, pt, i) {
  drawPane(g, w, h, { seed: 120 + i, motif: 'moth', shape: 'rect' });
  write(g, pt, w - 14, h - 12, { font: DISPLAY, size: 30, align: 'right', color: PAL.amber });
}
function drawLampLabel(g, w, h, lamp, cat) {
  g.fillStyle = '#2a1a0c'; g.fillRect(0, 0, w, h);
  g.strokeStyle = PAL.brass; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12);
  write(g, cat ? `Cat. No. ${cat}` : 'Cat. No.', w / 2, h * 0.46, { font: DISPLAY, size: 38, align: 'center', color: PAL.brass });
  write(g, lamp.name.replace('the ', '').replace(/^./, (c) => c.toUpperCase()), w / 2, h * 0.82, { font: BOOK, size: 28, align: 'center', italic: true, color: '#e9dcbc' });
}

// A Nouveau table lamp: a bronze base, a stem, a leaded dome shade (unlit: the power's off)
const LAMP_COLORS = { dragonfly: ['#4fb0c0', '#2a7fb0'], wisteria: ['#8a45c4', '#e8c86a'], peacock: ['#14875a', '#1d4fb8'], poppy: ['#d9241e', '#f2a51a'] };
function buildLamp(M, id) {
  const g = new THREE.Group();
  const base = mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.08, 16), M.brass, [0, 0.04, 0]);
  const stem = mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.75, 10), M.brass, [0, 0.45, 0]);
  const tex = drawing(256, 128, (c, w, h) => drawPane(c, w, h, { seed: id.length * 13, motif: id === 'wisteria' ? 'wisteria' : id === 'poppy' ? 'poppy' : id === 'peacock' ? 'ginkgo' : 'iris', shape: 'rect' }));
  const shade = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2.2), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.08, roughness: 0.25, side: THREE.DoubleSide }));
  shade.position.y = 0.72; shade.scale.y = 0.75;
  shade.castShadow = true;
  const rim = mesh(new THREE.TorusGeometry(0.385, 0.015, 6, 32), M.brass, [0, 0.77, 0], [Math.PI / 2, 0, 0]);
  const finial = mesh(new THREE.SphereGeometry(0.04, 10, 8), std(LAMP_COLORS[id][0], { emissive: LAMP_COLORS[id][0], emissiveIntensity: 0.3 }), [0, 1.06, 0]);
  g.add(base, stem, shade, rim, finial);
  g.userData.hits = [shade, base, stem];
  return g;
}

// The Queen of the Night: flat, branching green stems on a brass trellis, buds tipped red, wine
// sepals, one great white flower (it opens as the night goes on) with yellow pollen, two
// crimson fruits, small leaves, and two reddish-brown moths that come to her
function buildQueen(M) {
  const q = new THREE.Group();
  const stem = std(QUEEN_PARTS.stem.color, { roughness: 0.6 });
  const leaf = std(QUEEN_PARTS.leaf.color, { roughness: 0.6, side: THREE.DoubleSide });
  const rnd = seeded(17);
  // the trellis
  for (const a of [0, 1, 2, 3]) {
    const o = mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.1, 6), M.brass, [Math.cos(a * 1.57) * 0.55, 0.55, Math.sin(a * 1.57) * 0.55]);
    q.add(o);
  }
  q.add(mesh(new THREE.TorusGeometry(0.55, 0.02, 6, 24), M.brass, [0, 1.0, 0], [Math.PI / 2, 0, 0]));
  // the stems: flat, wavy-edged ribbons climbing and drooping
  for (let i = 0; i < 9; i++) {
    const a = rnd() * Math.PI * 2, len = 0.5 + rnd() * 0.55;
    const s = mesh(new THREE.BoxGeometry(0.1, len, 0.025), stem, [Math.cos(a) * 0.3, len / 2, Math.sin(a) * 0.3], [(rnd() - 0.5) * 0.7, a, (rnd() - 0.5) * 0.9]);
    q.add(s);
    if (i < 6) q.add(mesh(new THREE.PlaneGeometry(0.12, 0.05), leaf, [Math.cos(a) * 0.45, len * 0.8, Math.sin(a) * 0.45], [0, a, 0.6]));
  }
  // buds (red-tipped) and fruit (crimson)
  const budMat = std('#c8d8a0', { roughness: 0.6 }), tipMat = std(QUEEN_PARTS.bud.color, { roughness: 0.5 });
  for (const [x, y, z] of [[-0.4, 0.8, 0.25], [0.35, 0.95, -0.35], [-0.2, 1.05, -0.4]]) {
    q.add(mesh(new THREE.CapsuleGeometry(0.06, 0.18, 4, 8), budMat, [x, y, z]));
    q.add(mesh(new THREE.ConeGeometry(0.06, 0.1, 10), tipMat, [x, y + 0.17, z]));
  }
  for (const [x, y, z] of [[0.5, 0.4, 0.2], [-0.45, 0.5, -0.3]]) q.add(mesh(new THREE.SphereGeometry(0.09, 12, 10), std(QUEEN_PARTS.fruit.color, { roughness: 0.4 }), [x, y, z]));
  // the flower: sepals (wine-red, thin), white petals that open, yellow pollen
  const flower = new THREE.Group(); flower.position.set(0.1, 0.85, 0.55); flower.rotation.x = 0.9;
  const petals = [], sepals = [];
  const petalMat = std(QUEEN_PARTS.flower.color, { roughness: 0.5, side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: 0.04 });
  const sepalMat = std(QUEEN_PARTS.sepal.color, { roughness: 0.5, side: THREE.DoubleSide });
  for (let i = 0; i < 14; i++) {
    const p = new THREE.Group(); p.rotation.y = (i / 14) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.32), petalMat);
    petal.geometry.translate(0, 0.16, 0);
    p.add(petal); flower.add(p); petals.push(petal);
  }
  for (let i = 0; i < 16; i++) {
    const p = new THREE.Group(); p.rotation.y = ((i + 0.5) / 16) * Math.PI * 2;
    const sepal = new THREE.Mesh(new THREE.PlaneGeometry(0.035, 0.36), sepalMat);
    sepal.geometry.translate(0, 0.18, 0);
    p.add(sepal); flower.add(p); sepals.push(sepal);
  }
  const pollen = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), std(QUEEN_PARTS.pollen.color, { roughness: 0.6, emissive: QUEEN_PARTS.pollen.color, emissiveIntensity: 0.1 }));
  pollen.position.y = 0.06; flower.add(pollen);
  flower.add(mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.4, 8), stem, [0, -0.2, 0]));
  q.add(flower);
  // two moths
  const mothMat = std(QUEEN_PARTS.moth.color, { roughness: 0.8, side: THREE.DoubleSide });
  const moths = [];
  for (let i = 0; i < 2; i++) {
    const mo = new THREE.Group();
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CircleGeometry(0.07, 8), mothMat); w.position.x = s * 0.06; w.scale.set(1.2, 0.8, 1); mo.add(w); }
    q.add(mo); moths.push(mo);
  }
  q.userData = { flower, petals, sepals, moths };
  // set how open she is (0 bud, 1 full)
  q.userData.open = (k) => {
    petals.forEach((p) => { p.rotation.x = 0.15 + k * 1.15; });
    sepals.forEach((p) => { p.rotation.x = 0.25 + k * 1.35; });
    pollen.visible = k > 0.2;
  };
  q.userData.open(0);
  return q;
}

// The Moth Lantern: an octagonal brass frame with eight gaps (one at each compass point, N
// marked on the top bar), a burner inside, a crown on top
function buildLantern(M) {
  const L = new THREE.Group();
  const R = LANTERN.r, hh = LANTERN.h;
  const slots = {}, body = [];
  // the thin rings and posts let the crosshair through to the gaps between them
  const ring = (y, r, tube) => { const o = mesh(new THREE.TorusGeometry(r, tube, 6, 8), M.brass, [0, y, 0], [Math.PI / 2, 0, Math.PI / 8]); o.raycast = () => {}; L.add(o); return o; };
  ring(-hh / 2, R, 0.04); ring(hh / 2, R, 0.04); ring(0, R * 0.98, 0.015);
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) * (Math.PI / 4);
    const post = mesh(new THREE.CylinderGeometry(0.025, 0.025, hh, 6), M.brass, [Math.sin(a) * R, 0, -Math.cos(a) * R]);
    post.raycast = () => {}; L.add(post);
  }
  // the bottom (a shallow bowl) and the burner in it
  const bowl = mesh(new THREE.SphereGeometry(R * 0.8, 16, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 4), M.brass, [0, -hh / 2 + 0.25, 0]); // inside the gaps
  L.add(bowl); body.push(bowl);
  const burner = mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.2, 12), M.iron, [0, -hh / 2 + 0.12, 0]);
  L.add(burner);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd49a').multiplyScalar(4), toneMapped: false }));
  flame.scale.y = 1.8; flame.position.set(0, -hh / 2 + 0.36, 0); flame.visible = false; flame.raycast = () => {};
  L.add(flame);
  // the crown: a cap with a ring for the cable, and a seat for the last wing
  const crown = mesh(new THREE.ConeGeometry(R * 0.9, 0.4, 8), M.brass, [0, hh / 2 + 0.2, 0], [0, Math.PI / 8, 0]);
  L.add(crown);
  L.add(mesh(new THREE.TorusGeometry(0.08, 0.02, 6, 12), M.brass, [0, hh / 2 + 0.46, 0]));
  const crownHit = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
  crownHit.position.set(0, hh / 2 + 0.35, 0);
  L.add(crownHit);
  // N on the top bar
  const nTex = drawing(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); write(g, 'N', w / 2, h * 0.78, { font: DISPLAY, size: 54, align: 'center', color: '#fff1c8' }); });
  const nMark = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), new THREE.MeshBasicMaterial({ map: nTex, transparent: true }));
  nMark.position.set(0, hh / 2 + 0.12, -R * 0.93); nMark.rotation.y = Math.PI;
  L.add(nMark);
  // the gaps: an empty frame you can aim at; a wing set in one shows there
  for (const pt of COMPASS) {
    const d = pointDir(pt);
    const slot = new THREE.Mesh(new THREE.PlaneGeometry(0.5, hh * 0.6), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }));
    slot.position.copy(d.clone().multiplyScalar(R * 0.9));
    slot.lookAt(d.clone().multiplyScalar(R * 2));
    const letter = drawing(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); write(g, pt, w / 2, h * 0.7, { font: DISPLAY, size: 34, align: 'center', color: PAL.brass }); });
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.14), new THREE.MeshBasicMaterial({ map: letter, transparent: true }));
    lab.position.copy(d.clone().multiplyScalar(R * 1.02)).setY(-hh / 2 - 0.12); lab.lookAt(d.clone().multiplyScalar(R * 3).setY(-hh / 2 - 0.12)); lab.raycast = () => {};
    L.add(slot, lab);
    slots[pt] = slot;
  }
  Object.assign(L.userData, { slots, body, burner, flame, crownHit, crownCap: crown, crownAt: new THREE.Vector3(0, hh / 2 + 0.42, 0) });
  return L;
}

// A palm: a leaning trunk and a crown of drooping fronds
function palm(M, x, z, height, rnd) {
  const g = new THREE.Group();
  const lean = (rnd() - 0.5) * 0.25;
  const trunk = mesh(new THREE.CylinderGeometry(0.12, 0.2, height, 8), M.trunk, [x + lean * height / 2, 0.9 + height / 2, z], [0, 0, -lean]);
  g.add(trunk);
  const top = new THREE.Vector3(x + lean * height, 0.9 + height, z);
  const frond = new THREE.PlaneGeometry(0.5, 2.4, 1, 4);
  const pos = frond.attributes.position;
  for (let i = 0; i < pos.count; i++) { const v = (pos.getY(i) + 1.2) / 2.4; pos.setX(i, pos.getX(i) * (1 - v * 0.8)); pos.setZ(i, -v * v * 1.1); }
  frond.translate(0, 1.2, 0);
  for (let i = 0; i < 9; i++) {
    const f = new THREE.Mesh(frond, M.palm);
    f.position.copy(top);
    f.rotation.set(-1.0 - rnd() * 0.4, (i / 9) * Math.PI * 2 + rnd() * 0.3, 0, 'YXZ');
    f.castShadow = true;
    g.add(f);
  }
  return g;
}
function fern(M, x, z, rnd) {
  const g = new THREE.Group();
  const h = 1.6 + rnd() * 1.4;
  g.add(mesh(new THREE.CylinderGeometry(0.1, 0.16, h, 8), M.trunk, [x, h / 2, z]));
  const frond = new THREE.PlaneGeometry(0.4, 1.6, 1, 3);
  const pos = frond.attributes.position;
  for (let i = 0; i < pos.count; i++) { const v = (pos.getY(i) + 0.8) / 1.6; pos.setX(i, pos.getX(i) * (1 - v * 0.7)); pos.setZ(i, -v * v * 0.7); }
  frond.translate(0, 0.8, 0);
  for (let i = 0; i < 10; i++) {
    const f = new THREE.Mesh(frond, M.palm);
    f.position.set(x, h, z);
    f.rotation.set(-0.9 - rnd() * 0.5, (i / 10) * Math.PI * 2, 0, 'YXZ');
    g.add(f);
  }
  return g;
}

// ---------- Things you can carry ----------
const WING_GLASS = ['#b3122e', '#1d4fb8', '#14875a', '#f2a51a', '#6b2fa0', '#0f8fa8', '#d9541e', '#c9a46a'];
// Nothing glares: flashlights on polished brass, iron and glass threw hot white spots, so every
// surface is kept matte enough to read (the mirror keeps a little more shine)
function soften(root, mirror) {
  const seen = new Set();
  root.traverse((o) => {
    for (const mat of [o.material].flat()) {
      if (!mat?.isMeshStandardMaterial || seen.has(mat)) continue;
      seen.add(mat);
      mat.roughness = Math.max(mat.roughness, mat === mirror ? 0.35 : mat.transparent ? 0.5 : 0.65);
      mat.metalness = Math.min(mat.metalness, mat === mirror ? 0.5 : 0.25);
      // gold and brass: a darker, duller gold
      if (mat !== mirror && mat.color.r > 0.4 && mat.color.r > mat.color.b * 2.5) mat.color.multiplyScalar(0.75);
    }
  });
}

export function makeItem(id) {
  const g = new THREE.Group();
  if (FILTERS[id]) {
    const c = FILTERS[id].color;
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.015, 24), new THREE.MeshStandardMaterial({ color: c, roughness: 0.1, transparent: true, opacity: 0.85, emissive: c, emissiveIntensity: 0.35 }));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 6, 24), new THREE.MeshStandardMaterial({ color: PAL.brass, metalness: 0.85, roughness: 0.3 }));
    ring.rotation.x = Math.PI / 2;
    g.add(disc, ring);
  } else if (id === 'pump-handle') {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.1), new THREE.MeshStandardMaterial({ color: '#2a2a30', metalness: 0.7, roughness: 0.4 }));
    for (const s of [-1, 1]) { const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 10), new THREE.MeshStandardMaterial({ color: '#4a2e1c', roughness: 0.7 })); grip.rotation.z = Math.PI / 2; grip.position.z = s * 0.52; g.add(grip); }
    g.add(bar);
  } else {
    // a wing: a curved piece of leaded glass in a brass edge, its sign stamped on the edge
    const w = WINGS.find((x) => x.id === id);
    const s = new THREE.Shape();
    s.moveTo(0, 0); s.bezierCurveTo(0.08, 0.2, 0.28, 0.3, 0.34, 0.24); s.bezierCurveTo(0.3, 0.12, 0.2, 0.02, 0, 0);
    const geo = new THREE.ShapeGeometry(s, 12);
    geo.translate(-0.17, -0.12, 0);
    const c = WING_GLASS[w.n - 1];
    const glass = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: c, roughness: 0.12, transparent: true, opacity: 0.9, emissive: c, emissiveIntensity: 0.3, side: THREE.DoubleSide }));
    glass.scale.setScalar(1.3);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.035, 0.03), new THREE.MeshStandardMaterial({ color: PAL.brass, metalness: 0.85, roughness: 0.3 }));
    edge.position.set(0, -0.17, 0);
    const signTex = drawing(128, 128, (g2, ww, hh) => { g2.fillStyle = '#2a1a08'; g2.fillRect(0, 0, ww, hh); g2.save(); g2.translate(ww / 2, hh / 2); drawSign(g2, w.sign, ww * 0.32, PAL.brass); g2.restore(); });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), new THREE.MeshBasicMaterial({ map: signTex }));
    sign.position.set(0, -0.12, 0.018);
    const back = sign.clone(); back.rotation.y = Math.PI; back.position.z = -0.018;
    g.add(glass, edge, sign, back);
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  soften(g);
  // a hitbox a little bigger than the thing, to aim at it easily
  const hit = new THREE.Mesh(new THREE.SphereGeometry(id === 'pump-handle' ? 0.35 : 0.2, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
  g.add(hit);
  g.userData.hit = hit;
  return g;
}
