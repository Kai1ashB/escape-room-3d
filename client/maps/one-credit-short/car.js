// The driver's ed car: one of you has the wheel, one has the pedals. It rolls along a straight line or an arc until somebody
// lets go of the pedal or something's in the way, and the host works out where that is the moment it starts to roll, so
// every computer can draw the whole ride from one line of state. Pure numbers.
//
// A car: { x, z, h, w, g, t0, s }: where its back axle was at t0, which way it points (h: 0 is east, a quarter turn south),
// the wheel (-2 hard left .. 2 hard right), the pedal (1 forward, -1 back, 0 standing) and how far it can go.
export const AXLE = 2.5, REAR = 0.8, FRONT = 3.3, SIDE = 0.86; // the body, seen from the back axle
// Something long and flat-sided that pushes people aside (see nudge in movement.js): the round spot of it that's nearest to
// whoever is at `at`, so its sides push straight out instead of making people slide along
const INSET = 0.3;
export function flatSide([px, , pz], { x, z, h }, back, front, side, y1) {
  const c = Math.cos(h), s = Math.sin(h), u = c * (px - x) + s * (pz - z), v = c * (pz - z) - s * (px - x), a = back + INSET, b = front - INSET, d = side - INSET;
  let nu = Math.max(a, Math.min(b, u)), nv = Math.max(-d, Math.min(d, v)), r = INSET + 0.03;
  if (nu === u && nv === v) { const out = [[b - u, 1, 0], [u - a, -1, 0], [d - v, 0, 1], [v + d, 0, -1]].sort((p, q) => p[0] - q[0])[0]; nu -= out[1] * 0.02; nv -= out[2] * 0.02; r += out[0] + 0.02; }
  return { x: x + c * nu - s * nv, z: z + s * nu + c * nv, r, y1 };
}
const BEND = [0, 13, 31].map((d) => Math.tan((d * Math.PI) / 180) / AXLE);
export const FORWARD = 1.25, BACK = 0.95; // m/s
export const bend = (w) => Math.sign(w) * BEND[Math.abs(w)];

// Where it is after s meters (less than 0 is backward)
export function roll({ x, z, h, w }, s) {
  const k = bend(w);
  if (!k) return { x: x + Math.cos(h) * s, z: z + Math.sin(h) * s, h };
  const h1 = h + k * s;
  return { x: x + (Math.sin(h1) - Math.sin(h)) / k, z: z - (Math.cos(h1) - Math.cos(h)) / k, h: h1 };
}
export const carAt = (car, now) => (car.g ? roll(car, car.g * Math.min(car.s, (Math.max(0, now - car.t0) / 1000) * (car.g > 0 ? FORWARD : BACK))) : { x: car.x, z: car.z, h: car.h });
export const carStops = (car) => (car.g ? car.t0 + (car.s / (car.g > 0 ? FORWARD : BACK)) * 1000 : Infinity);
export const cornersOf = ({ x, z, h }, by = 0) => [[FRONT + by, SIDE + by], [FRONT + by, -SIDE - by], [-REAR - by, -SIDE - by], [-REAR - by, SIDE + by]].map(([u, v]) => [x + Math.cos(h) * u - Math.sin(h) * v, z + Math.sin(h) * u + Math.cos(h) * v]);
// A spot in the car (u ahead of the back axle, v to the right) out in the world
export const spotIn = ({ x, z, h }, u, v) => [x + Math.cos(h) * u - Math.sin(h) * v, z + Math.sin(h) * u + Math.cos(h) * v];

// ----- The parking lot -----
export const CONE_R = 0.22;
const cones = (z, a, b, n) => Array.from({ length: n }, (_, i) => [+(a + ((b - a) * i) / (n - 1)).toFixed(2), z]);
export const LOT = {
  x0: 21.4, x1: 44.6, z0: 9.6, z1: 30.4,
  cones: [...cones(20, 30.4, 43.6, 9), ...cones(24.6, 22.4, 33.6, 8)],
  parked: [[23.6, 28.3, 28.0, 30.2], [35.5, 40.2, 28.0, 30.2]], // the principal's wagon and the lunch truck: x0, x1, z0, z1
};
export const SPACE = { x: 31.9, z: 29.15, dx: 0.95, dz: 0.42, turn: (9 * Math.PI) / 180 }; // the middle of the car has to be in here, along the curb
export const STARTS = [{ x: 41, z: 17.2, h: -Math.PI / 2 }, { x: 43, z: 14.4, h: Math.PI }, { x: 41, z: 12, h: Math.PI / 2 }];
export const BUS_BAY = [35.4, 44.6, 11.6, 17.6]; // it has to be out of here before the bus can come in

// What's in the way of a car standing here: null, or { k: 'curb' } | { k: 'cone', i } | { k: 'car', i }
export function inTheWay(p) {
  const c = cornersOf(p), ch = Math.cos(p.h), sh = Math.sin(p.h);
  for (const [x, z] of c) if (x < LOT.x0 || x > LOT.x1 || z < LOT.z0 || z > LOT.z1) return { k: 'curb' };
  for (let i = 0; i < LOT.cones.length; i++) {
    const dx = LOT.cones[i][0] - p.x, dz = LOT.cones[i][1] - p.z, u = dx * ch + dz * sh, v = -dx * sh + dz * ch;
    if (Math.hypot(Math.max(-REAR - u, 0, u - FRONT), Math.max(Math.abs(v) - SIDE, 0)) < CONE_R) return { k: 'cone', i };
  }
  for (let i = 0; i < LOT.parked.length; i++) {
    const [x0, x1, z0, z1] = LOT.parked[i], q = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    const apart = [p.h, p.h + Math.PI / 2, 0, Math.PI / 2].some((a) => { const f = ([x, z]) => x * Math.cos(a) + z * Math.sin(a), m = c.map(f), n = q.map(f); return Math.max(...m) < Math.min(...n) || Math.max(...n) < Math.min(...m); });
    if (!apart) return { k: 'car', i };
  }
  return null;
}
// How far it can roll before it touches something, and what
const STEP = 0.05, MOST = 60;
export function room(car) {
  for (let s = STEP; s <= MOST; s += STEP) { const hit = inTheWay(roll(car, car.g * s)); if (hit) return { s: +(s - STEP).toFixed(2), hit }; }
  return { s: MOST, hit: null };
}
// Somebody turned the wheel or moved a foot: a new roll from where it is now
export function drive(car, now, { w = car.w, g = car.g }) {
  const at = carAt(car, now), next = { ...at, x: +at.x.toFixed(4), z: +at.z.toFixed(4), h: +at.h.toFixed(5), w, g, t0: now, s: 0, hit: null };
  if (g) { const r = room(next); next.s = r.s; next.hit = r.hit; }
  return next;
}
export function isParked(p) {
  const [x, z] = spotIn(p, AXLE / 2, 0);
  return Math.abs(x - SPACE.x) <= SPACE.dx && Math.abs(z - SPACE.z) <= SPACE.dz && Math.abs(Math.sin(p.h)) <= Math.sin(SPACE.turn);
}
