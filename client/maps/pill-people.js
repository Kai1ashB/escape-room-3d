// The people who live on the maps are pills, like the players (client/character-models.js): one rounded shape from top to
// bottom, dressed by painting it, with a face as wide as the body. No arms, legs or feet: at most two tiny hands, which rest on
// the body and slide over it when somebody waves, shakes hands or holds something up.
import * as THREE from 'three';

// The outline of a pill of radius R from y0 up to y1: its bottom is round. Clothes are the same outline, a hair wider
export function shell(R, y0, y1, seg = 36) {
  const pts = Array.from({ length: 15 }, (_, i) => { const y = y0 + (Math.min(y1, Math.max(y0, R)) - y0) * (i / 14), d = Math.max(0, R - y); return new THREE.Vector2(Math.max(0.0001, Math.sqrt(R * R - d * d)), y); });
  if (y1 > R) pts.push(new THREE.Vector2(R, y1)); return new THREE.LatheGeometry(pts, seg);
}
// The whole pill, h tall
export const pill = (R, h) => new THREE.CapsuleGeometry(R, h - 2 * R, 8, 36);

// The place on a body of radius R nearest to a point: [position, which way it faces]
export function onBody([x, y, z], R, low = 0.3, high = 1.2) { const a = Math.atan2(x, z); return [[Math.sin(a) * (R + 0.006), Math.min(high, Math.max(low, y)), Math.cos(a) * (R + 0.006)], a]; }
// One tiny hand as a painted() piece: [geometry, color, position, rotation, scale]
export function hand(color, at, R, r = 0.05) { const [p, a] = onBody(at, R, 0); return [new THREE.SphereGeometry(r, 16, 12), color, p, [0, a, 0], [0.95, 1.1, 0.62]]; }

// Two tiny hands that move. hands[0] is at -x, hands[1] at +x (people look toward +z); lift(i, forward, out, bend) takes the
// angles an arm would have, and the hand goes to the place on the body nearest to where that arm would have put it.
// hands[i].hold is a group that goes along without turning, for whatever is being held
export function tinyHands(K, parent, { skin, R, shoulder = 1.12, high = 1.14, r = 0.05 }) {
  const v = new THREE.Vector3(), e = new THREE.Euler(), hands = [-1, 1].map(() => { const g = K.group([0, 0, 0], parent); g.add(K.painted([[new THREE.SphereGeometry(r, 16, 12), skin, [0, 0, 0], [0, 0, 0], [0.95, 1.1, 0.62]]])); g.hold = K.group([0, 0, 0], parent); return g; });
  const lift = (i, fwd, out, bend) => {
    const s = i ? 1 : -1; v.set(0, -0.27 - 0.28 * Math.cos(bend), 0.28 * Math.sin(bend)).applyEuler(e.set(-fwd, 0, s * out)); const [p, a] = onBody([s * (R - 0.02) + v.x, shoulder + v.y, v.z], R, 0.3, high);
    hands[i].position.set(...p); hands[i].rotation.y = a; hands[i].hold.position.set(Math.sin(a) * (R + 0.04), p[1], Math.cos(a) * (R + 0.04));
  };
  for (const i of [0, 1]) lift(i, 0.05, 0.12, 0.2); return { hands, lift };
}
