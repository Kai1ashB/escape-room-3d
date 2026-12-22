// Merge a map's still pieces into one mesh per material, so a busy room is drawn in a few
// hundred calls instead of a few thousand. Nothing moves, hides or gets aimed at differently:
// each original piece stays where it was, solid if it was solid, but with an unseen material.
// It still stops your aim (userData.blocksAim), so you can't reach through a wall.
// The merged meshes are only drawn and are never aimed at (no raycast).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { giveBacks } from './two-sided.js';

// One per side, so aiming still passes what it passed before (an ink outline is drawn inside out
// and stands a little in front of things: it mustn't swallow the aim)
const UNSEEN = Object.fromEntries([THREE.FrontSide, THREE.BackSide, THREE.DoubleSide].map((side) => [side, new THREE.MeshBasicMaterial({ visible: false, side })]));

// root: the map's group. keep: objects (with everything under them) that move, hide or change,
// e.g. the map's named parts and its interactables. Returns how many pieces were merged.
export function mergeStatic(root, keep) {
  giveBacks(root); // flat sheets get a back first, so the backs merge too
  const kept = new Set();
  const collect = (v, depth) => {
    if (!v || depth > 4) return;
    if (v.isObject3D) { kept.add(v); return; }
    if (Array.isArray(v)) { for (const x of v) collect(x, depth + 1); return; }
    if (typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) for (const x of Object.values(v)) collect(x, depth + 1);
  };
  collect(keep, 0);

  root.updateMatrixWorld(true);
  const toRoot = root.matrixWorld.clone().invert();
  const groups = new Map();
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) return;
    const mat = o.material;
    if (!mat || Array.isArray(mat) || mat.visible === false || mat.transparent) return;
    for (let p = o; p && p !== root; p = p.parent) if (kept.has(p) || !p.visible) return;
    if (o.matrixWorld.determinant() < 0) return; // mirrored: its faces would turn inside out
    const geo = o.geometry;
    if (!geo?.attributes.position || Object.keys(geo.morphAttributes).length) return;
    const attrs = Object.keys(geo.attributes).sort().join(',');
    const key = `${mat.uuid}|${o.castShadow}|${o.receiveShadow}|${attrs}|${geo.index ? 'i' : 'n'}`;
    let g = groups.get(key);
    if (!g) groups.set(key, (g = []));
    g.push(o);
  });

  let merged = 0;
  const m4 = new THREE.Matrix4();
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const geos = list.map((o) => {
      const geo = o.geometry.clone();
      geo.clearGroups();
      return geo.applyMatrix4(m4.multiplyMatrices(toRoot, o.matrixWorld));
    });
    const geo = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    if (!geo) continue;
    const one = new THREE.Mesh(geo, list[0].material);
    one.castShadow = list[0].castShadow;
    one.receiveShadow = list[0].receiveShadow;
    one.raycast = () => {};
    one.userData.merged = list.length;
    root.add(one);
    const m0 = list[0].material, seeThrough = Boolean(m0.transparent || m0.side === THREE.DoubleSide || m0.alphaTest > 0);
    for (const o of list) {
      o.userData.seeThrough = seeThrough; // for the third-person camera, which only sees these stand-ins
      o.material = UNSEEN[m0.side];
      o.castShadow = false;
      o.userData.blocksAim = true;
    }
    merged += list.length;
  }
  return merged;
}
