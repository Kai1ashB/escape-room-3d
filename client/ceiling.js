// What's overhead: the lowest drawn surface above a point, for every map. Many ceilings,
// roofs and beams are pure decoration (not colliders), so without this a jump from a table
// (or the third-person camera) could poke up through them and show the empty space above.
// Each 0.2 m column of the map is probed once (straight up and straight down, so one-sided
// surfaces count whichever way they face) and cached until something in the map moves.
import * as THREE from 'three';

const CELL = 0.2;
const TOP = 60; // probes run from here down, and from -TOP up

let root = null;
let meshes = null; // what counts, gathered once per map (merged meshes too: they skip normal raycasts)
const cache = new Map();
const hits = [];
const ray = new THREE.Raycaster();
const from = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), down = new THREE.Vector3(0, -1, 0);

function shown(o) { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; }
function counts(o) {
  if (!o.isMesh) return false;
  if (o.raycast !== THREE.Mesh.prototype.raycast && !o.userData.merged) return false; // made unaimable on purpose (sky, water, glows)
  if (o.userData.blocksAim && o.userData.merged === undefined) return false; // a stand-in: its merged mesh counts instead
  const mat = Array.isArray(o.material) ? o.material[0] : o.material;
  if (!mat || mat.visible === false || mat.alphaTest > 0) return false; // hit boxes, see-through leaves
  if (mat.transparent && mat.opacity < 0.3) return false;
  if (mat.depthWrite === false && mat.side === THREE.BackSide) return false; // sky domes
  return shown(o);
}

export function setCeilingRoot(next) { root = next; meshes = null; cache.clear(); }
export function clearCeilings() { meshes = null; cache.clear(); }
function gather() {
  meshes = [];
  root?.updateMatrixWorld(true);
  root?.traverse((o) => { if (counts(o)) meshes.push(o); });
}

// Heights (sorted) of every drawn surface on the vertical line through the cell
function column(ix, iz) {
  const key = ix + ',' + iz;
  let ys = cache.get(key);
  if (ys) return ys;
  ys = [];
  if (root) {
    const x = (ix + 0.5) * CELL, z = (iz + 0.5) * CELL;
    if (!meshes) gather();
    ray.far = TOP * 2;
    for (const [y, dir] of [[-TOP, up], [TOP, down]]) {
      ray.set(from.set(x, y, z), dir);
      hits.length = 0;
      for (const o of meshes) THREE.Mesh.prototype.raycast.call(o, ray, hits);
      for (const h of hits) ys.push(h.point.y);
    }
    ys.sort((a, b) => a - b);
  }
  if (cache.size > 40000) cache.clear();
  cache.set(key, ys);
  return ys;
}

// The lowest surface above height y over a body's footprint at (x, z) (Infinity if none)
export function ceilingAbove(x, z, y, radius = 0.25) {
  let best = Infinity;
  for (const [dx, dz] of [[0, 0], [radius, radius], [radius, -radius], [-radius, radius], [-radius, -radius]]) {
    const ys = column(Math.floor((x + dx) / CELL), Math.floor((z + dz) / CELL));
    for (const h of ys) if (h > y) { if (h < best) best = h; break; }
  }
  return best;
}
