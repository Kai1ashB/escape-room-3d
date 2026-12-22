// Setting things down, the host's half (pure logic): the player's own screen works out a clear
// spot (drop.js) and sends it; the host only checks that it's a real place near that player.
const r2 = (v) => Math.round(v * 100) / 100;

export const DROP_REACH = 2.2; // meters from the player, across the ground

// at: the spot the player's screen suggests. eye: where the host has the player (eye height).
// Returns [x, y, z] rounded to the centimeter, or null if it can't be right.
export function checkDrop(at, eye) {
  if (!Array.isArray(at) || at.length !== 3) return null;
  const p = at.map(Number);
  if (!p.every(Number.isFinite)) return null;
  if (eye && (Math.hypot(p[0] - eye[0], p[2] - eye[2]) > DROP_REACH || p[1] > eye[1] + 0.3 || p[1] < eye[1] - 4)) return null;
  return p.map(r2);
}
