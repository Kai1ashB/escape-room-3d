// The building blocks the newer maps share (Wing It, Take With Tea): boxes that are drawn, boxes that
// stop you, painted pictures, and one bake at the end so a busy place is drawn in a few hundred calls.
//
//   const b = builder(root);
//   b.block([x0, y0, z0], [x1, y1, z1], material)   drawn and solid
//   b.bb(...)                                       drawn only   ·  b.solid(...)  solid only
//   b.hit(min, max, 'lever', { lever: 2 })          something to aim at
//   b.finish(m)                                     merges everything that never moves
//
// What's drawn with bake(), bb(), cyl(), orb() or rod() never moves. What moves is a mesh() or a group
// listed in `m` (or marked userData.keep).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvasTexture, HAIR, roomy, shyPoints, solidShadows } from './kit.js';

// A throw pillow standing on its edge: w wide, h high and d thick in the middle, thin along the seam, with its corners standing out
export function pillow(w, h, d, n = 12) {
  const g = new THREE.BoxGeometry(w, h, d, n, n, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = (2 * p.getX(i)) / w, v = (2 * p.getY(i)) / h, puff = Math.sqrt(Math.max(0, (1 - u ** 4) * (1 - v ** 4))); p.setXYZ(i, p.getX(i) * (1 - 0.1 * (1 - v * v)), p.getY(i) * (1 - 0.1 * (1 - u * u)), p.getZ(i) * (0.08 + 0.92 * puff)); }
  g.computeVertexNormals(); return g;
}
import { mergeStatic } from '../merge-static.js';
import { hose } from './shapes.js';

export const rnd = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

export function builder(root) {
  const interactables = [];
  const UNSEEN = new THREE.MeshBasicMaterial({ visible: false });
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const add = (o, parent = root) => { parent.add(o); return o; };
  const tag = (o, id, extra = {}) => { o.traverse((c) => Object.assign(c.userData, { id, ...extra })); interactables.push(o); return o; };
  const deaf = (o) => { o.traverse((c) => { c.raycast = () => {}; }); return o; };
  const keep = (o) => { o.userData.keep = true; return o; };

  // ----- Pictures and materials -----
  // A painted texture that remembers what it was last drawn with, and draws again once the fonts are in
  const tex = (w, h, draw) => { const t = canvasTexture(w, h, (c, ...how) => draw(roomy(c), ...how)), again = t.userData.redraw; let last; t.userData.redraw = (o) => { last = o ?? last; again(last); }; return t; };
  const tile = (w, h, draw) => { const t = tex(w, h, draw); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const cache = new Map();
  const M = (color, o = {}) => { const k = `${color}|${JSON.stringify({ ...o, map: o.map?.uuid, emissiveMap: o.emissiveMap?.uuid })}`; if (!cache.has(k)) cache.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...o })); return cache.get(k); };
  // A repeating surface; t (below) is how many meters one tile covers
  const W = (w, h, draw, o = {}) => new THREE.MeshStandardMaterial({ map: tile(w, h, draw), roughness: 0.9, ...o });

  // ----- Shapes drawn once and merged by material -----
  const baked = new Map();
  const shaped = (geo, pos, rot, scale = null) => { pos ??= [0, 0, 0]; rot ??= [0, 0, 0]; const g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g.applyMatrix4(m4.compose(new THREE.Vector3(...pos), q4.setFromEuler(e4.set(rot[0], rot[1], rot[2], 'YXZ')), scale ? new THREE.Vector3(...scale) : one)); };
  const bake = (geo, mat, pos, rot, scale) => { if (!baked.has(mat)) baked.set(mat, []); baked.get(mat).push(shaped(geo, pos, rot, scale)); };
  const boxGeo = (w, h, d, t = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (t) { const uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let i = 0; i < uv.count; i++) { const [a, b] = dims[Math.floor(i / 4)]; uv.setXY(i, uv.getX(i) * a / t, uv.getY(i) * b / t); } } return g; };
  // Every drawn box is a hair bigger than asked for: boxes that only just touch would let dots of light through along the joint
  const bb = (a, b, mat, t = 1) => bake(boxGeo(b[0] - a[0] + HAIR, b[1] - a[1] + HAIR, b[2] - a[2] + HAIR, mat.map ? t : 0), mat, mid(a, b));
  const cyl = (r, h, mat, pos, rot, r2 = r, seg = 18) => bake(new THREE.CylinderGeometry(r2, r, h, seg), mat, pos, rot);
  const orb = (r, mat, pos, scale, seg = 16) => bake(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)), mat, pos, undefined, scale);
  const rodGeo = (a, b, r, seg = 8) => { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), d = q.clone().sub(p), g = new THREE.CylinderGeometry(r, r, d.length(), seg); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return g.translate(...mid(a, b)); };
  const rod = (a, b, r, mat, seg) => bake(rodGeo(a, b, r, seg), mat);
  const lathe = (pts, mat, pos, seg = 24) => bake(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), seg), mat, pos);
  const pipe = (pts, r, mat, seg = 40, closed = false) => bake(hose(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed), seg, r, 8, closed), mat);

  // ----- Things that stop you, things to aim at, things that move -----
  const solid = (a, b, parent = root, aim = true) => { const o = new THREE.Mesh(new THREE.BoxGeometry(b[0] - a[0], b[1] - a[1], b[2] - a[2]), UNSEEN); o.position.set(...mid(a, b)); o.userData.collider = true; o.userData.blocksAim = aim; return add(o, parent); };
  const block = (a, b, mat, t) => { bb(a, b, mat, t); return solid(a, b); };
  const hit = (a, b, id, extra, parent = root) => { const o = new THREE.Mesh(new THREE.BoxGeometry(b[0] - a[0], b[1] - a[1], b[2] - a[2]), UNSEEN); o.position.set(...mid(a, b)); add(o, parent); return tag(o, id, extra); };
  const mesh = (geo, mat, pos = [0, 0, 0], parent = root, rot = [0, 0, 0]) => { const o = new THREE.Mesh(geo, mat); o.position.set(...pos); o.rotation.set(rot[0], rot[1], rot[2], 'YXZ'); o.castShadow = !mat.transparent; o.receiveShadow = true; return add(o, parent); };
  const ball = (r, mat, pos, parent, scale) => { const o = mesh(new THREE.SphereGeometry(r, 18, 13), mat, pos, parent); if (scale) o.scale.set(...scale); return o; };
  const group = (pos = [0, 0, 0], parent = root, ry = 0) => { const g = add(new THREE.Group(), parent); g.position.set(...pos); g.rotation.y = ry; return g; };
  // A painted picture on a plane, a little bright by itself so it can always be read. o.userData.tex.userData.redraw(data)
  const pic = (w, h, draw, pos, rot, px, parent = root, extra = {}) => { const t = tex(px, Math.max(2, Math.round((px * h) / w)), draw), o = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, color: '#e4ded6', roughness: 1, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.13, ...extra }), pos, parent, rot); o.castShadow = false; o.userData.tex = t; return o; };
  // One mesh from many colored pieces: [[geometry, color, position, rotation, scale], ...]
  const PAINT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 });
  const painted = (parts, mat = PAINT) => { const geos = parts.map(([geo, color, pos, rot, scale]) => { const g = shaped(geo, pos, rot, scale), c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }); const o = new THREE.Mesh(mergeGeometries(geos, false), mat); for (const g of geos) g.dispose(); o.castShadow = o.receiveShadow = true; return o; };
  const DOT = canvasTexture(32, 32, (c) => { const g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(0.4, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); });
  const points = (n, at, size, opts) => { const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set(at(i), i * 3); const o = add(new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(p, 3)), shyPoints(new THREE.PointsMaterial({ color: '#ffffff', size, map: DOT, transparent: true, depthWrite: false, ...opts })))); o.frustumCulled = false; keep(o); return deaf(o); };

  // m: everything the client moves, hides or repaints
  function finish(m) {
    for (const [mat, geos] of baked) {
      const geo = mergeGeometries(geos, false); for (const g of geos) g.dispose();
      if (!geo) continue;
      const o = new THREE.Mesh(geo, mat); o.castShadow = !mat.userData.noCast && !mat.transparent; o.receiveShadow = true; o.raycast = () => {}; keep(o); root.add(o);
    }
    const kept = [interactables, m]; root.traverse((o) => { if (o.userData.keep) kept.push(o); });
    mergeStatic(root, kept); solidShadows(root);
  }
  return { root, interactables, add, tag, deaf, keep, tex, tile, M, W, bake, boxGeo, bb, cyl, orb, rod, rodGeo, lathe, pipe, solid, block, hit, mesh, ball, group, pic, painted, points, shaped, mid, finish, PAINT };
}
