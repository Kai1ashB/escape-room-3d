// Where a thing you set down comes to rest, for every map with things to carry. It looks for a
// clear, level spot in front of you (then to the sides, then at your feet) that is:
//   - on something you can see (a floor, a table top), not on an unseen block;
//   - not inside a wall, a piece of furniture or another thing lying there;
//   - in plain sight of the crosshair, so whoever comes next can pick it up again.
// Returns [x, y, z] of the surface, or null if there's no such spot (you keep the thing).
import * as THREE from 'three';
import { solidBoxes, feetAt, insideBox } from './movement-browser.js';

const DOWN = new THREE.Vector3(0, -1, 0);
const TURNS = [0, 0.5, -0.5, 1.05, -1.05, 1.6, -1.6, 2.4, -2.4, Math.PI];
const REACHES = [0.75, 0.55, 0.95, 0.4];

const materialOf = (o) => (Array.isArray(o.material) ? o.material[0] : o.material);
function inScene(o) { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; }
function flagged(o, flag) { for (let q = o; q; q = q.parent) if (q.userData[flag]) return true; return false; }

// map: { root, interactables }. half: about half the thing's width. avoid: other loose things.
// Anything that moves later (an elevator, a cart) is marked userData.noDrop: nothing rests on it.
// allowed(x, y, z): a map's own say (nothing on the railway line).
export function dropSpot({ map, camera, half = 0.14, avoid = [], allowed = null }) {
  const feet = feetAt() ?? [camera.position.x, camera.position.y - 1.6, camera.position.z];
  const eye = camera.position.clone();
  const look = new THREE.Vector3(); camera.getWorldDirection(look);
  const yaw = Math.atan2(look.x, look.z);
  const ray = new THREE.Raycaster();
  const others = avoid.filter((o) => o && inScene(o)).map((o) => o.getWorldPosition(new THREE.Vector3()));
  const loose = new Set(avoid);
  const isLoose = (o) => { for (let q = o; q; q = q.parent) if (loose.has(q)) return true; return false; };
  const solids = solidBoxes().filter((c) => c.min[0] < eye.x + 2 && c.max[0] > eye.x - 2 && c.min[2] < eye.z + 2 && c.max[2] > eye.z - 2);

  // The first thing seen along a line. aim: as the crosshair does (things you can use stop it too)
  const first = (from, dir, far, aim) => {
    ray.set(from, dir); ray.far = far; ray.near = 0;
    for (const h of ray.intersectObject(map.root, true)) {
      const o = h.object;
      if (o.isLine || o.isPoints || o.isSprite || isLoose(o) || !inScene(o)) continue;
      const mat = materialOf(o);
      if (mat?.visible === false && !o.userData.blocksAim) {
        if (!aim) continue;
        let q = o; while (q && !map.interactables.includes(q)) q = q.parent;
        if (!q) continue;
      } else if (!aim && mat?.transparent && mat.opacity < 0.3) continue;
      return h;
    }
    return null;
  };
  const top = (x, z, from, depth) => first(new THREE.Vector3(x, from, z), DOWN, depth, false);

  const tryAt = (x, z, own) => {
    const from = Math.min(eye.y - 0.15, feet[1] + 1.35);
    // nothing between you and the air above the spot
    const over = new THREE.Vector3(x, from, z), d = over.clone().sub(eye), len = d.length();
    if (!own && first(eye, d.divideScalar(len), len + half * 0.5, false)) return null;
    const h = top(x, z, from, from - feet[1] + 1.2);
    if (!h || flagged(h.object, 'noDrop')) return null;
    const y0 = h.point.y;
    if (!own && y0 < feet[1] - 0.6) return null; // over an edge
    // level all round, with room for the thing
    let y = y0;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const s = top(x + a * half, z + b * half, from, from - feet[1] + 1.2);
      if (!s || Math.abs(s.point.y - y0) > 0.09) { if (own) continue; return null; }
      y = Math.max(y, s.point.y);
    }
    const w = half * 0.8;
    for (const c of solids) if (x + w > c.min[0] && x - w < c.max[0] && z + w > c.min[2] && z - w < c.max[2] && y + 0.25 > c.min[1] && y + 0.04 < c.max[1]) return null;
    for (const o of others) if (Math.hypot(o.x - x, o.z - z) < half * 2.2 && Math.abs(o.y - y) < 0.6) return null;
    if (allowed && !allowed(x, y, z)) return null;
    // the crosshair reaches it
    const to = new THREE.Vector3(x, y + 0.06, z).sub(eye), far = to.length();
    if (far > 2.4) return null;
    if (first(eye, to.divideScalar(far), far - 0.05, true)) return null;
    return [x, y, z].map((v) => Math.round(v * 1000) / 1000);
  };

  for (const turn of TURNS) for (const r of REACHES) {
    const spot = tryAt(eye.x + Math.sin(yaw + turn) * r, eye.z + Math.cos(yaw + turn) * r, false);
    if (spot) return spot;
  }
  return tryAt(feet[0], feet[2], true);
}

// A thing left behind by someone who has gone lies where they last stood. If that's inside
// something solid (they stood on it, or it has moved since), it lies on top instead.
export function settled([x, y, z]) {
  let top = y;
  for (let i = 0; i < 3; i++) {
    const c = solidBoxes().find((b) => x > b.min[0] && x < b.max[0] && z > b.min[2] && z < b.max[2] && top + 0.02 < b.max[1] && top + 0.1 > b.min[1] && b.max[1] - top < 1.4);
    if (!c) break;
    top = c.max[1];
  }
  return [x, top, z];
}

// Things that appear where someone may be standing (furniture carried into a room) turn solid
// only once your body is clear of them, so nobody gets stuck. boxes: unseen meshes inside the
// things. Call every frame; changed() is called when what's solid has changed.
// (a door or a truck that moves isn't solid on the way: call movingSolids with still = false
// while it moves and true once it stands)
export function movingSolids(boxes, still, changed) {
  if (still) return softSolids(boxes, changed);
  if (!boxes.some((o) => o.userData.collider)) return;
  for (const o of boxes) o.userData.collider = false;
  changed();
}
// The solid meshes inside a thing, to hand to movingSolids (found once, while they're all solid)
export function solidsIn(thing) {
  const out = [];
  thing.traverse((o) => { if (o.userData.collider) out.push(o); });
  return out;
}
const box3 = new THREE.Box3();
export function softSolids(boxes, changed) {
  let any = false;
  for (const o of boxes) {
    if (o.userData.collider || !inScene(o)) continue;
    box3.setFromObject(o);
    if (insideBox({ min: box3.min.toArray(), max: box3.max.toArray() })) continue;
    o.userData.collider = true;
    any = true;
  }
  if (any) changed();
}
