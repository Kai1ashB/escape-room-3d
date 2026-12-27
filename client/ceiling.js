// What's overhead: the lowest drawn surface above a point, for every map. Many ceilings,
// roofs and beams are pure decoration (not colliders), so without this a jump from a table
// (or the third-person camera) could poke up through them and show the empty space above.
//
// Once per map, every drawn triangle that isn't a wall (anything not facing sideways) is put in
// a 1 m grid by where it lies across the ground; a query then only tests the few triangles in its
// own cell, so asking every frame (the camera asks dozens of times) costs next to nothing.
// Things that move later (doors, gates) are kept where they were when the map loaded: they only
// ever matter here for what you can jump into. On hills that isn't good enough (you rise as you walk,
// into where an open door's hinges used to be), so a thing marked userData.noCeiling is left out.
import * as THREE from 'three';

const GRID = 1; // meters per grid cell
const COL = 0.2; // query columns are cached at this size

let root = null;
let tris = null; // Float32Array: x0 y0 z0 x1 y1 z1 x2 y2 z2 per triangle (world space)
let cells = null; // Map 'ix,iz' -> triangle indices
const cache = new Map();

function shown(o) { for (let p = o; p; p = p.parent) if (!p.visible || p.userData.noCeiling) return false; return true; }
const box = new THREE.Box3();
function wide(o) { if (!o.geometry?.attributes?.position) return false; box.setFromObject(o); return Math.min(box.max.x - box.min.x, box.max.z - box.min.z) >= 1.2; } // (meters)
function counts(o) {
  if (!o.isMesh || o.isSkinnedMesh) return false;
  const mat = Array.isArray(o.material) ? o.material[0] : o.material;
  if (!mat || mat.visible === false || mat.alphaTest > 0) return false; // hit boxes, stand-ins for merged meshes, see-through leaves
  if (o.raycast !== THREE.Mesh.prototype.raycast && !o.userData.merged && !o.isInstancedMesh && (mat.transparent || mat.depthWrite === false || !wide(o))) return false; // made unaimable on purpose: glows, skies and small things don't count, ceilings and roofs do
  if (mat.transparent && mat.opacity < 0.3) return false;
  if (mat.depthWrite === false && mat.side === THREE.BackSide) return false; // sky domes
  return shown(o);
}

export function setCeilingRoot(next) { root = next; tris = null; cells = null; cache.clear(); }

function build() {
  const list = [];
  cells = new Map();
  if (root) {
    root.updateMatrixWorld(true);
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), m = new THREE.Matrix4(), inst = new THREE.Matrix4();
    root.traverse((o) => {
      if (!counts(o)) return;
      const pos = o.geometry?.attributes?.position;
      if (!pos) return;
      const idx = o.geometry.index;
      const n = idx ? idx.count : pos.count;
      const copies = o.isInstancedMesh ? o.count : 1;
      for (let k = 0; k < copies; k++) {
        if (o.isInstancedMesh) { o.getMatrixAt(k, inst); m.multiplyMatrices(o.matrixWorld, inst); } else m.copy(o.matrixWorld);
        for (let i = 0; i + 2 < n; i += 3) {
          a.fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(m);
          b.fromBufferAttribute(pos, idx ? idx.getX(i + 1) : i + 1).applyMatrix4(m);
          c.fromBufferAttribute(pos, idx ? idx.getX(i + 2) : i + 2).applyMatrix4(m);
          e1.subVectors(b, a); e2.subVectors(c, a);
          const nx = e1.y * e2.z - e1.z * e2.y, ny = e1.z * e2.x - e1.x * e2.z, nz = e1.x * e2.y - e1.y * e2.x;
          if (Math.abs(ny) < 0.05 * Math.hypot(nx, ny, nz) || Math.abs(ny) < 1e-9) continue; // a wall: no ceiling
          const t = list.length / 9;
          list.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
          const x0 = Math.floor(Math.min(a.x, b.x, c.x) / GRID), x1 = Math.floor(Math.max(a.x, b.x, c.x) / GRID);
          const z0 = Math.floor(Math.min(a.z, b.z, c.z) / GRID), z1 = Math.floor(Math.max(a.z, b.z, c.z) / GRID);
          if ((x1 - x0 + 1) * (z1 - z0 + 1) > 40000) continue; // a giant far-off sheet
          for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) {
            const key = ix + ',' + iz;
            let cell = cells.get(key);
            if (!cell) cells.set(key, (cell = []));
            cell.push(t);
          }
        }
      }
    });
  }
  tris = new Float32Array(list);
}

// Heights (sorted) of every drawn surface on the vertical line through a column
function column(ix, iz) {
  const key = ix + ',' + iz;
  let ys = cache.get(key);
  if (ys) return ys;
  if (!tris) build();
  ys = [];
  const x = (ix + 0.5) * COL, z = (iz + 0.5) * COL;
  for (const t of cells.get(Math.floor(x / GRID) + ',' + Math.floor(z / GRID)) ?? []) {
    const o = t * 9;
    const ax = tris[o], ay = tris[o + 1], az = tris[o + 2], bx = tris[o + 3], by = tris[o + 4], bz = tris[o + 5], cx = tris[o + 6], cy = tris[o + 7], cz = tris[o + 8];
    const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (Math.abs(d) < 1e-12) continue;
    const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d;
    const v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
    if (u < 0 || v < 0 || u + v > 1) continue;
    ys.push(u * ay + v * by + (1 - u - v) * cy);
  }
  ys.sort((p, q) => p - q);
  if (cache.size > 60000) cache.clear();
  cache.set(key, ys);
  return ys;
}

// The lowest surface above height y over a body's footprint at (x, z) (Infinity if none)
export function ceilingAbove(x, z, y, radius = 0.25) {
  let best = Infinity;
  for (const [dx, dz] of [[0, 0], [radius, radius], [radius, -radius], [-radius, radius], [-radius, -radius]]) {
    const ys = column(Math.floor((x + dx) / COL), Math.floor((z + dz) / COL));
    for (const h of ys) if (h > y) { if (h < best) best = h; break; }
  }
  return best;
}
