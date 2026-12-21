// Third-person view (pause menu → View). Only the picture changes: the game camera stays at
// your eyes, so walking, aiming, the crosshair, interacting and hearing work exactly as in
// first person. For each frame the picture is drawn from a camera over your shoulder, aimed
// at the point your eyes are aiming at, so the crosshair still sits on the thing you'd use.
// Your own character is drawn there too (in first person you never see yourself).
import * as THREE from 'three';
import { solidBoxes } from './movement-browser.js';
import { ceilingAbove } from './ceiling.js';

const BACK = 2.7; // meters behind the eyes
const UP = 0.45; // and above them
const SIDE = 0.62; // and to the right, so you don't block the crosshair
const MARGIN = 0.18; // kept clear of walls
const FAR = 8; // furthest aim point
const CEIL_GAP = 0.15; // kept below whatever is drawn overhead

export const view = {
  mode: localStorage.getItem('view.mode') === 'third' ? 'third' : 'first',
  set(next) {
    this.mode = next === 'third' ? 'third' : 'first';
    try { localStorage.setItem('view.mode', this.mode); } catch {}
  },
};

// Where a ray from `from` along unit `dir` first meets one of the boxes (or `max`)
function hitBoxes(from, dir, max, boxes) {
  let best = max;
  for (const { min, max: hi } of boxes) {
    let t0 = 0, t1 = best;
    for (let a = 0; a < 3; a++) {
      const o = from.getComponent(a), d = dir.getComponent(a);
      if (Math.abs(d) < 1e-9) { if (o < min[a] || o > hi[a]) { t0 = Infinity; break; } continue; }
      let near = (min[a] - o) / d, far = (hi[a] - o) / d;
      if (near > far) [near, far] = [far, near];
      t0 = Math.max(t0, near); t1 = Math.min(t1, far);
      if (t0 > t1) break;
    }
    if (t0 <= t1 && t0 < best && t0 > 0) best = t0;
  }
  return best;
}

// The nearest thing in the map a ray meets: what's drawn and opaque (glass, water and see-through
// leaves don't stop the view), so the camera never ends up behind a wall, roof or dome that
// isn't a collider
function shown(o) { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; }
function hitMeshes(raycaster, root, solidOnly) {
  for (const h of raycaster.intersectObject(root, true)) {
    const o = h.object, mat = Array.isArray(o.material) ? o.material[0] : o.material;
    const standIn = o.userData.blocksAim && o.userData.merged === undefined; // drawn by a merged mesh
    if (!o.isMesh || (mat?.visible === false && !standIn) || !shown(o)) continue;
    if (solidOnly && (standIn ? o.userData.seeThrough : (mat?.transparent || mat?.side === THREE.DoubleSide || mat?.alphaTest > 0))) continue;
    return h.distance;
  }
  return Infinity;
}

// The lowest ceiling over a leg of the camera's path (from `from` along `dir` for `len`)
const probe = new THREE.Vector3();
function lowestOver(from, dir, len) {
  let low = Infinity;
  for (let t = 0; t <= len + 1e-6; t += Math.max(0.25, len / 8)) {
    probe.copy(from).addScaledVector(dir, t);
    low = Math.min(low, ceilingAbove(probe.x, probe.z, from.y - 0.05, 0.1));
  }
  return low;
}

export function createThirdPerson(camera) {
  const eye = new THREE.Vector3(), quat = new THREE.Quaternion();
  const fwd = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const offset = new THREE.Vector3(), dir = new THREE.Vector3(), focus = new THREE.Vector3();
  const pos = new THREE.Vector3(), shoulder = new THREE.Vector3();
  const raycaster = new THREE.Raycaster();
  raycaster.far = FAR;
  let pull = BACK + 1; // how far out the camera is allowed (eases back out after a wall)
  let aim = FAR;
  let swapped = false;

  return {
    // How far back from the shoulder the view camera sits this frame (0 when it's tucked in)
    distance: 0,
    // Work out where to draw from. `root` is the map (for the aim point), `aimAt` an optional
    // distance to the thing under the crosshair.
    update(dt, root) {
      fwd.set(0, 0, -1).applyQuaternion(camera.quaternion);
      right.set(1, 0, 0).applyQuaternion(camera.quaternion);
      // What the eyes are aiming at: the crosshair has to land there
      raycaster.set(camera.position, fwd);
      let target = FAR;
      if (root) target = Math.min(FAR, hitMeshes(raycaster, root, false));
      target = Math.max(0.6, target);
      aim = target < aim ? target : THREE.MathUtils.damp(aim, target, 6, dt);
      focus.copy(camera.position).addScaledVector(fwd, aim);
      // First out to the right shoulder, then back from there; each leg stops short of walls
      const boxes = solidBoxes();
      offset.copy(right).multiplyScalar(SIDE).addScaledVector(up, UP);
      let leg = offset.length();
      dir.copy(offset).divideScalar(leg);
      let stop = hitBoxes(camera.position, dir, leg + MARGIN, boxes);
      if (root) { raycaster.set(camera.position, dir); raycaster.far = leg + MARGIN; stop = Math.min(stop, hitMeshes(raycaster, root, true)); }
      if (dir.y > 0) leg = Math.min(leg, (lowestOver(camera.position, dir, leg) - CEIL_GAP - camera.position.y) / dir.y); // nor up through a ceiling
      leg = Math.max(0, Math.min(leg, stop - MARGIN));
      shoulder.copy(camera.position).addScaledVector(dir, leg);
      dir.copy(fwd).negate();
      let back = hitBoxes(shoulder, dir, BACK + MARGIN, boxes);
      if (root) { raycaster.set(shoulder, dir); raycaster.far = BACK + MARGIN; back = Math.min(back, hitMeshes(raycaster, root, true)); }
      raycaster.far = FAR;
      let room = back - MARGIN;
      if (dir.y < 0) room = Math.min(room, (shoulder.y - 0.15) / -dir.y); // nor below the ground
      if (dir.y > 0) room = Math.min(room, (lowestOver(shoulder, dir, BACK) - CEIL_GAP - shoulder.y) / dir.y); // nor above the ceiling
      room = Math.max(0, Math.min(BACK, room));
      pull = room < pull ? room : THREE.MathUtils.damp(pull, room, 4, dt);
      this.distance = pull;
      pos.copy(shoulder).addScaledVector(dir, pull);
    },
    // Draw from the shoulder: move the camera there for the render, then put it back
    begin() {
      eye.copy(camera.position);
      quat.copy(camera.quaternion);
      camera.position.copy(pos);
      camera.lookAt(focus);
      camera.updateMatrixWorld();
      swapped = true;
    },
    end() {
      if (!swapped) return;
      camera.position.copy(eye);
      camera.quaternion.copy(quat);
      camera.updateMatrixWorld();
      swapped = false;
    },
  };
}
