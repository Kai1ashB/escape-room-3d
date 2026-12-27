// The ride home. A ride is { leg, d0, t0, v, ... }: which stretch the carts are on, and how far along they are. 'out' leaves the platform, 'fork' is one
// of the seven forks (they're all the same cavern, lit differently each time, and you can't see that in the dark between them), 'home' comes out at the camp.
export const SPEED = 6.4, SLOW = 2.6, BRAKE_MS = 5000, FORK_AT = 46, ARM = 18, BEND = 22;
export const LEGS = { out: 14, fork: FORK_AT + ARM, home: 30 };
export const CAVE = [200, 0, 0];
export const BEAMS = [13, 32]; // where you should duck
export const legOf = (n, forks = 7) => (n < 0 ? 'out' : n >= forks ? 'home' : 'fork');
export const dAt = (r, now) => Math.min(LEGS[legOf(r.n)], r.d0 + (r.v * (now - r.t0)) / 1000);
export const paced = (r, now, v) => ({ ...r, d0: dAt(r, now), t0: now, v });

const wave = (d) => { const u = Math.max(0, Math.min(1, d / FORK_AT)); return Math.sin(u * Math.PI) ** 2; };
// Where the front of the train is d meters along, and which way it points: { x, y, z, h, p } (h like a player's rotationY, p the pitch)
function spot(leg, d, turn) {
  if (leg === 'out') return [d, 0, -78];
  if (leg === 'home') return [21 - d, 0, 8.6];
  const [X, Y, Z] = CAVE, main = (u) => [X + 3.2 * Math.sin((u / FORK_AT) * Math.PI * 2) * wave(u), Y + 1.5 * wave(u) + 0.35 * Math.sin(u * 0.55) * wave(u), Z - u];
  if (d <= FORK_AT) return main(d);
  const a = (d - FORK_AT) / BEND, side = turn ? 1 : -1;
  return [X + side * BEND * (1 - Math.cos(a)), Y, Z - FORK_AT - BEND * Math.sin(a)];
}
export function trainAt(leg, d, turn = 0) {
  const a = spot(leg, d - 0.05, turn), b = spot(leg, d + 0.05, turn), [x, y, z] = spot(leg, d, turn), dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  return { x, y, z, h: Math.atan2(-dx, -dz), p: Math.atan2(dy, Math.hypot(dx, dz)) };
}
// Three carts, two seats in each: the lever is in the first, the brake in the last
export const CARTS = 3, CART = 2.3, SEATS = 6;
export const seatOffset = (i) => ({ back: Math.floor(i / 2) * CART, side: i % 2 ? 0.36 : -0.36 });
export const LEVER = 0, BRAKE = 5;
export function seatSpot(leg, d, turn, i) {
  const { back, side } = seatOffset(i), t = trainAt(leg, d - back, turn);
  return { ...t, x: t.x + Math.cos(t.h) * side, z: t.z - Math.sin(t.h) * side };
}
const IN_THE_WALL = 10; // from here on you're inside the wall of the platform, and there's nothing to see
// How dark it is around you (0 to 1): the tunnels between the stretches. You see again once your own cart (back meters behind the first) is
// in the next stretch, and it's dark for everybody by the time the first cart leaves this one
export function darkAt(leg, d, back = 0) {
  const own = d - back, near = leg === 'out' ? Math.min(LEGS.out - d, IN_THE_WALL + 1.2 - own) : leg === 'home' ? own : Math.min(own, LEGS[leg] - d);
  return Math.max(0, Math.min(1, 1.5 - near / 2.4));
}
