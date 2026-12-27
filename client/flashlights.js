// Flashlights for the dark maps. A map asks for them with `flashlights: { color }` in what its
// client returns (maps/client.js); then F turns your own flashlight on and off, everyone's flashlight
// state and where they look go over the network with their moves, and everyone sees every beam.
//
// Your own flashlight is a spotlight that rides with the camera, the only one that casts shadows.
// Other keepers' beams light the room through a fixed pool of spotlights given to the nearest
// beams (the number of lights never changes during a game: if it did, the browser would have to
// rebuild every material, a visible freeze), and every beam also shows as a faint cone of light
// from its holder's hand, so you can see where someone is pointing.
//
// A map can color a beam (a filter clipped on the flashlight) and ask what a point is lit by:
//   flashlights.beams            [{ id, origin, dir, color, filter, mine }]: origin is the holder's eye
//                            (others' beams also carry hand, where their cone is drawn from)
//   flashlights.lit(point, opts) [{ beam, strength }]: the beams reaching the point (strongest first)
import * as THREE from 'three';
import { soft } from './soft-lamps.js';

export const BEAM = { angle: 0.36, range: 14 }; // half-angle (radians) and reach (m)
const POOL = 4; // other keepers' beams that light the room (the rest still show their cones)
const HAND = { right: 0.26, down: 0.42, forward: 0.22 }; // where a flashlight is held, from the eye

function coneTexture() {
  // a soft cone: brightest along the middle and near the flashlight, fading to nothing
  const c = document.createElement('canvas'); c.width = 64; c.height = 256;
  const g = c.getContext('2d');
  const along = g.createLinearGradient(0, 0, 0, 256);
  along.addColorStop(0, 'rgba(255,255,255,0.9)'); along.addColorStop(0.5, 'rgba(255,255,255,0.3)'); along.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = along; g.fillRect(0, 0, 64, 256);
  g.globalCompositeOperation = 'destination-in';
  const across = g.createLinearGradient(0, 0, 64, 0);
  across.addColorStop(0, 'rgba(0,0,0,0)'); across.addColorStop(0.5, 'rgba(0,0,0,1)'); across.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = across; g.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// The direction someone looks, from their yaw and pitch (yaw 0 looks along -z)
export function lookDir(yaw, pitch, out = new THREE.Vector3()) {
  return out.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
}

// root: the map's group (everything here is added to it and goes with it).
// color: a plain flashlight's light; strength: how bright beams are.
export function createFlashlights(root, { color = '#fff1d6', strength = 1 } = {}) {
  const group = new THREE.Group();
  group.name = 'flashlights';
  root.add(group);
  const white = new THREE.Color(color);

  // your own
  const mine = soft(new THREE.SpotLight(color, 40 * strength, BEAM.range, BEAM.angle, 0.55, 1.5), 2); // (soft: held up to a brass rail it doesn't blind you)
  mine.castShadow = true;
  mine.shadow.mapSize.set(1024, 1024);
  mine.shadow.bias = -0.0008;
  mine.shadow.camera.near = 0.1;
  group.add(mine, mine.target);

  // the pool for everyone else's
  const pool = [];
  for (let i = 0; i < POOL; i++) {
    const s = soft(new THREE.SpotLight(color, 0, BEAM.range * 0.8, BEAM.angle, 0.6, 1.5), 2);
    group.add(s, s.target);
    pool.push(s);
  }

  // a flashlight in each other keeper's hand, and its cone
  const coneTex = coneTexture();
  const props = new Map(); // id -> { flashlight, lens, cone, pivot }
  const prop = (id) => {
    let p = props.get(id);
    if (p) return p;
    const pivot = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.2, 10), new THREE.MeshStandardMaterial({ color: '#2a2a2e', metalness: 0.6, roughness: 0.4 }));
    body.rotation.x = Math.PI / 2; body.position.z = -0.1;
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.036, 14), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }));
    lens.position.z = -0.201; lens.rotation.y = Math.PI;
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.9, 3.2, 24, 1, true), new THREE.MeshBasicMaterial({ map: coneTex, color: '#ffffff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    cone.rotation.x = Math.PI / 2; cone.position.z = -1.8; cone.renderOrder = 5;
    for (const o of [body, lens, cone]) o.raycast = () => {};
    pivot.add(body, lens, cone);
    group.add(pivot);
    p = { pivot, lens, cone };
    props.set(id, p);
    return p;
  };

  const beams = [];
  const tmp = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const colorOf = (c) => (c ? new THREE.Color(c) : white);

  const api = {
    get beams() { return beams; },
    // me: { on, color, filter, origin (eye), dir }; others: [{ id, on, color, filter, eye, yaw, pitch }]
    update(t, me, others) {
      beams.length = 0;
      // your own beam: from just below and right of your eye, where you look
      mine.visible = Boolean(me?.on);
      if (me?.on) {
        right.crossVectors(me.dir, up).normalize();
        mine.position.copy(me.origin).addScaledVector(right, 0.18).addScaledVector(up, -0.16);
        mine.target.position.copy(mine.position).addScaledVector(me.dir, 4);
        mine.color.copy(colorOf(me.color));
        mine.intensity = 40 * strength * (0.97 + Math.sin(t * 13) * 0.015 + Math.sin(t * 5.3) * 0.015);
        beams.push({ id: me.id, mine: true, origin: me.origin.clone(), dir: me.dir.clone(), color: me.color ?? color, filter: me.filter ?? null });
      }
      // everyone else's: from their hand
      const seen = new Set();
      for (const o of others) {
        seen.add(o.id);
        const p = prop(o.id);
        p.pivot.visible = Boolean(o.on);
        if (!o.on) continue;
        const dir = lookDir(o.yaw, o.pitch ?? 0);
        right.crossVectors(dir, up).normalize();
        const origin = tmp.copy(o.eye).addScaledVector(right, HAND.right).addScaledVector(up, -HAND.down).addScaledVector(dir, HAND.forward).clone();
        // the cone leans in from the hand to meet their line of sight a few meters ahead
        const toward = o.eye.clone().addScaledVector(dir, 6).sub(origin).normalize();
        p.pivot.position.copy(origin);
        p.pivot.lookAt(origin.clone().sub(toward)); // the pivot's -z points along the beam
        const c = colorOf(o.color);
        p.lens.material.color.copy(c).multiplyScalar(2.5);
        p.cone.material.color.copy(c).multiplyScalar(0.12);
        // what it reveals is worked out from their eye, as everyone's own beam is, so every screen
        // agrees on what a beam lights (the cone is drawn from the hand)
        beams.push({ id: o.id, mine: false, origin: o.eye.clone(), hand: origin, handDir: toward, dir, color: o.color ?? color, filter: o.filter ?? null });
      }
      for (const [id, p] of props) if (!seen.has(id)) { group.remove(p.pivot); props.delete(id); }
      // the pool lights the nearest other beams
      const near = beams.filter((b) => !b.mine).sort((a, b) => a.origin.distanceToSquared(me?.origin ?? a.origin) - b.origin.distanceToSquared(me?.origin ?? b.origin));
      pool.forEach((s, i) => {
        const b = near[i];
        s.intensity = b ? 24 * strength : 0;
        if (!b) return;
        s.position.copy(b.hand ?? b.origin);
        s.target.position.copy(b.hand ?? b.origin).addScaledVector(b.handDir ?? b.dir, 4);
        s.color.copy(colorOf(b.color));
      });
    },
    // The beams that reach a point: inside the cone and in range, strongest first.
    // opts.filter: only beams with this filter ('clear' for a bare flashlight); opts.angle: a
    // narrower or wider cone to count (default the beam's own)
    lit(point, { filter, angle = BEAM.angle, range = BEAM.range } = {}) {
      const out = [];
      const cosA = Math.cos(angle);
      for (const b of beams) {
        if (filter !== undefined && (b.filter ?? 'clear') !== filter) continue;
        tmp.copy(point).sub(b.origin);
        const d = tmp.length();
        if (d > range || d < 1e-3) continue;
        const c = tmp.dot(b.dir) / d;
        if (c < cosA) continue;
        const across = (c - cosA) / (1 - cosA); // 0 at the cone's edge, 1 down its middle
        out.push({ beam: b, strength: Math.min(1, across * 1.6) * (1 - (d / range) ** 2) });
      }
      return out.sort((a, b) => b.strength - a.strength);
    },
    // Where a beam crosses a flat rectangle (a pane): the hit point in the rectangle's own
    // [u, v] (0..1), or null. rect: { center, normal, uAxis, vAxis, width, height } (Vector3s)
    through(beam, rect) {
      const denom = beam.dir.dot(rect.normal);
      if (Math.abs(denom) < 1e-4) return null;
      const s = tmp.copy(rect.center).sub(beam.origin).dot(rect.normal) / denom;
      if (s <= 0 || s > BEAM.range) return null;
      const hit = beam.origin.clone().addScaledVector(beam.dir, s).sub(rect.center);
      const u = hit.dot(rect.uAxis) / rect.width + 0.5, v = hit.dot(rect.vAxis) / rect.height + 0.5;
      return u >= 0 && u <= 1 && v >= 0 && v <= 1 ? [u, v] : null;
    },
    dispose() {
      root.remove(group);
      coneTex.dispose();
      group.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
    },
  };
  return api;
}
