// What people are carrying, for every map with things to carry: yours at the lower right of your
// view, everybody else's in front of them. A map says what each player has with
// heldBy(state, playerId) -> the thing's own model (it may be hidden), or null. The view shows a
// copy that shares its shapes and materials; nothing here is solid, aimed at or dropped on.
import * as THREE from 'three';

const NEAR = 0.36; // yours is held close and small

// What's in your own hands gets the very front of the picture's depth to itself: a wall you stand right up
// against never swallows it, and its own parts still cover each other as they should.
// on(): only while it's in your hands (for a thing that's also seen elsewhere)
export function inFront(root, on = () => true) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.onBeforeRender = (renderer) => { if (on()) renderer.getContext().depthRange(0, 0.02); };
    o.onAfterRender = (renderer) => { renderer.getContext().depthRange(0, 1); };
  });
}

// Every drawn mesh of a model, copied into one group that's centered and sized for the hand.
// sync() keeps up with the model: a part that appears or goes, a color that changes (fresh ink)
export function copyModel(src) {
  const g = new THREE.Group(), box = new THREE.Box3(), part = new THREE.Box3();
  src.updateWorldMatrix(true, true);
  const home = src.matrixWorld.clone().invert();
  const pairs = [];
  const walk = (o, shown) => {
    if (o !== src && !o.visible) shown = false;
    const mat = Array.isArray(o.material) ? o.material[0] : o.material;
    if (o.isMesh && mat?.visible !== false && !o.userData.collider) {
      const c = new THREE.Mesh(o.geometry, o.material);
      c.matrixAutoUpdate = false;
      c.matrix.multiplyMatrices(home, o.matrixWorld);
      c.raycast = () => {};
      c.visible = shown;
      g.add(c); pairs.push([c, o]);
      if (!shown) return void o.children.forEach((k) => walk(k, shown));
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      box.union(part.copy(o.geometry.boundingBox).applyMatrix4(c.matrix));
    }
    for (const k of o.children) walk(k, shown);
  };
  walk(src, true);
  if (box.isEmpty()) return null;
  const size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
  const inner = new THREE.Group(), outer = new THREE.Group();
  inner.add(g); g.position.copy(mid).negate(); outer.add(inner);
  if (src.userData.hold) inner.rotation.set(...src.userData.hold); // turned to show its good side: [x, y, z]
  const sync = () => {
    for (const [c, o] of pairs) {
      if (c.material !== o.material) c.material = o.material;
      let on = true; for (let q = o; q && q !== src; q = q.parent) on &&= q.visible;
      c.visible = on;
    }
  };
  return { group: outer, big: Math.max(size.x, size.y, size.z), tall: size.y, sync };
}

export function createHeldViews(scene) {
  const shown = new Map(); // player id -> { src, view, t }
  const fwd = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(), tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.22, -0.4, 0));
  const drop = (id) => { const s = shown.get(id); if (s?.view) scene.remove(s.view.group); shown.delete(id); };
  return {
    // list: [{ id, src, eye: Vector3, yaw, camera? }]; camera: it's yours, seen in first person
    update(dt, list) {
      for (const id of [...shown.keys()]) if (!list.some((e) => e.id === id && e.src)) drop(id);
      for (const { id, src, eye, yaw, camera } of list) {
        if (!src) continue;
        let s = shown.get(id);
        if (s?.src !== src) { drop(id); const now = s = { src, view: copyModel(src), t: 0, mine: false }; if (s.view) { inFront(s.view.group, () => now.mine); scene.add(s.view.group); } shown.set(id, s); }
        if (!s.view) continue;
        const { group, big, tall } = s.view;
        s.mine = Boolean(camera);
        s.view.sync();
        s.t = Math.min(1, s.t + dt * 5);
        const low = (1 - s.t) ** 2;
        if (camera) {
          fwd.set(0, 0, -1).applyQuaternion(camera.quaternion); side.set(1, 0, 0).applyQuaternion(camera.quaternion); up.set(0, 1, 0).applyQuaternion(camera.quaternion);
          group.position.copy(camera.position).addScaledVector(fwd, NEAR).addScaledVector(side, 0.185).addScaledVector(up, -0.125 - low * 0.14);
          group.quaternion.copy(camera.quaternion).multiply(tilt);
          group.scale.setScalar(THREE.MathUtils.clamp(big * 0.5, 0.1, 0.17) / big);
        } else if (src.userData.push) { // something on a handle, rolled along in front of them at its real size
          fwd.set(-Math.sin(yaw), 0, -Math.cos(yaw));
          group.position.copy(eye).addScaledVector(fwd, src.userData.push); group.position.y += tall / 2 - 1.6;
          group.rotation.set(0, yaw, 0);
        } else {
          fwd.set(-Math.sin(yaw), 0, -Math.cos(yaw)); side.set(-fwd.z, 0, fwd.x);
          group.position.copy(eye).addScaledVector(fwd, 0.44).addScaledVector(side, 0.1); group.position.y -= 0.62 + low * 0.2;
          group.rotation.set(0, yaw + Math.PI, 0);
          group.scale.setScalar(Math.min(1, 0.5 / big));
        }
      }
    },
    clear() { for (const id of [...shown.keys()]) drop(id); },
    get size() { return shown.size; },
  };
}
