// Small pure helpers for positional audio: position parsing, the listener's orientation
// from a camera, and the distance model the engine uses for positional sounds.

// The distance model for positional sounds (Web Audio "inverse" model). A sound is at full
// volume within refDistance metres and halves in level each time the distance doubles, so
// something across the 8 m room is still audible but clearly far away.
export const SPATIAL_DEFAULTS = Object.freeze({ refDistance: 1.5, maxDistance: 30, rolloffFactor: 1 });

// [x, y, z] from an array or a THREE.Vector3-like { x, y, z }; null for anything else.
export function toXYZ(p) {
  if (!p) return null;
  const xyz = Array.isArray(p) || ArrayBuffer.isView(p) ? [p[0], p[1], p[2]] : [p.x, p.y, p.z];
  return xyz.every((v) => typeof v === 'number' && Number.isFinite(v)) ? xyz : null;
}

// Rotate vector v by unit quaternion q (both arrays or { x, y, z[, w] } objects).
export function rotateByQuaternion(v, q) {
  const [vx, vy, vz] = toXYZ(v) ?? [0, 0, 0];
  const qx = q?.x ?? q?.[0] ?? 0, qy = q?.y ?? q?.[1] ?? 0, qz = q?.z ?? q?.[2] ?? 0, qw = q?.w ?? q?.[3] ?? 1;
  // t = 2 * (q.xyz × v); v' = v + w t + q.xyz × t
  const tx = 2 * (qy * vz - qz * vy);
  const ty = 2 * (qz * vx - qx * vz);
  const tz = 2 * (qx * vy - qy * vx);
  return [
    vx + qw * tx + (qy * tz - qz * ty),
    vy + qw * ty + (qz * tx - qx * tz),
    vz + qw * tz + (qx * ty - qy * tx),
  ];
}

// Where the listener is and which way it faces, for a camera at `position` with rotation
// `quaternion` (three.js cameras look down their local -Z with +Y up).
export function listenerFrame(position, quaternion) {
  return {
    position: toXYZ(position) ?? [0, 0, 0],
    forward: rotateByQuaternion([0, 0, -1], quaternion),
    up: rotateByQuaternion([0, 1, 0], quaternion),
  };
}

// Gain the "inverse" distance model gives at `distance` (same formula as a PannerNode).
// Handy for puzzles that want to know how loud something is from where the player stands.
export function distanceGain(distance, { refDistance, maxDistance, rolloffFactor } = SPATIAL_DEFAULTS) {
  const ref = refDistance ?? SPATIAL_DEFAULTS.refDistance;
  const max = maxDistance ?? SPATIAL_DEFAULTS.maxDistance;
  const roll = rolloffFactor ?? SPATIAL_DEFAULTS.rolloffFactor;
  const d = Math.min(Math.max(distance, ref), max);
  return ref / (ref + roll * (d - ref));
}
