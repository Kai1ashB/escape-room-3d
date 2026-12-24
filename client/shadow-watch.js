// Shadows only need drawing again when something that throws one has moved, come or gone, or the
// light has. This watches for that, so a still room keeps the shadows it already has (they look
// exactly the same) instead of drawing everything a second time for each light, every frame.
import * as THREE from 'three';

const NUDGE = 0.004; // how far anything may drift before its shadow is drawn again, in meters: well under one dot of a shadow
const REFRESH = 1; // and once in this many seconds whatever happened, for a change this can't see (a picture with holes in it)

const drawn = (m) => (Array.isArray(m) ? m.some((x) => x.visible) : m?.visible);
const point = new THREE.Vector3(), other = new THREE.Vector3(), ball = new THREE.Sphere();

export function createShadowWatch(scene) {
  const casters = new Map(); // what throws a shadow: how it stood when the shadows were last drawn
  const lamps = new Map(); // the lights, the same way
  let turn = 0, age = Infinity, lights = [], sweeping = false, cause = null;

  // How a light stood: where it is, what it points at, and how wide and far it reaches
  function lightState(l) {
    point.setFromMatrixPosition(l.matrixWorld);
    if (l.target) other.setFromMatrixPosition(l.target.matrixWorld); else other.set(0, 0, 0);
    return [...point.toArray(), ...other.toArray(), l.angle ?? 0, (l.distance ?? 0) * 0.1];
  }
  const lightMoved = (was, l) => !was || !l.shadow.map || was.shadow !== l.shadow || lightState(l).some((v, i) => Math.abs(v - was.at[i]) > NUDGE);

  // Whether a light can see this ball (a lamp that shines all around always might)
  const lit = (at) => sweeping || at.radius < 0 || lights.some((l) => l.isPointLight || l.shadow.getFrustum().intersectsSphere(at));

  // The ball around a thing where it stands now (or where it stood). A crowd (many copies in one) or something never left out counts as everywhere
  function ballOf(o, into, at = o.matrixWorld, geometry = o.geometry) {
    if (o.isInstancedMesh || o.isSkinnedMesh || o.frustumCulled === false) { into.radius = -1; return into; }
    if (!geometry.boundingSphere) geometry.computeBoundingSphere();
    return into.copy(geometry.boundingSphere).applyMatrix4(at);
  }
  // Changes in shape: another geometry, or new points, copies or stretch in the same one
  const shapeOf = (o) => (o.geometry.attributes.position?.version ?? 0) + (o.instanceMatrix?.version ?? 0) + (o.count ?? 0) * 1e4 + (o.geometry.drawRange.start + Math.min(o.geometry.drawRange.count, 1e7)) * 1e-8;
  function moved(was, o) {
    if (was.geometry !== o.geometry || was.shape !== shapeOf(o) || (o.morphTargetInfluences ?? []).some((v, i) => Math.abs(v - was.morph[i]) > 0.002)) return true;
    const a = was.matrix.elements, b = o.matrixWorld.elements;
    let same = true;
    for (let i = 0; i < 15 && same; i++) same = a[i] === b[i];
    if (same) return false;
    if (Math.abs(a[12] - b[12]) > NUDGE || Math.abs(a[13] - b[13]) > NUDGE || Math.abs(a[14] - b[14]) > NUDGE) return true;
    // turned or stretched: how far that carries the farthest part of it
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    const s = o.geometry.boundingSphere, reach = s.radius + s.center.length();
    for (let i = 0; i < 11; i++) if (Math.abs(a[i] - b[i]) * reach > NUDGE) return true;
    return false;
  }
  const litBefore = (was, o) => lit(ballOf(o, ball, was.matrix, was.geometry));
  function note(o) {
    let was = casters.get(o);
    if (!was) casters.set(o, was = { matrix: new THREE.Matrix4(), morph: [] });
    was.geometry = o.geometry; was.shape = shapeOf(o); was.matrix.copy(o.matrixWorld); was.turn = turn;
    if (o.morphTargetInfluences) was.morph = [...o.morphTargetInfluences];
  }

  return {
    get cause() { return cause; }, // what last made them be drawn again (for the graphics checks)
    // Whether the shadows have to be drawn again. Call it once a frame, with everything's place in the world up to date
    changed(dt, force = false) {
      turn++; age += dt;
      const seen = []; lights = [];
      scene.traverseVisible((o) => {
        if (o.isLight) { if (o.castShadow && o.shadow) lights.push(o); } else if (o.castShadow && o.geometry && drawn(o.material)) seen.push(o);
      });
      if (!lights.length) { casters.clear(); lamps.clear(); return force; }
      sweeping = force || age > REFRESH || lights.length !== lamps.size || lights.some((l) => lightMoved(lamps.get(l), l));
      let redraw = sweeping;
      cause = null;
      for (const o of seen) {
        const was = casters.get(o);
        if (was) was.turn = turn;
        if (redraw || (was && !moved(was, o))) continue;
        // it moved or it's new: that shows if a light sees it now, or saw it where it was
        if (lit(ballOf(o, ball)) || (was && litBefore(was, o))) { redraw = true; cause = o; } else note(o);
      }
      // and what's gone, if a light saw it
      if (!redraw && casters.size > seen.length) for (const [o, was] of casters) if (was.turn !== turn) { if (litBefore(was, o)) { redraw = true; cause = o; break; } casters.delete(o); }
      if (!redraw) return false;
      age = 0;
      for (const o of seen) note(o);
      if (casters.size > seen.length) for (const [o, was] of casters) if (was.turn !== turn) casters.delete(o);
      lamps.clear(); for (const l of lights) lamps.set(l, { at: lightState(l), shadow: l.shadow });
      return true;
    },
  };
}
