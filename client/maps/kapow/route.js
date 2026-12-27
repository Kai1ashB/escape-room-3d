// The ladder truck's way from the fire station to Kitbag's tree. Pure (no Three.js): the page moves the truck with it, a test checks
// that it never touches a wall. It swings wide out of the station, drives down Panel Street, turns in at the park's gate and skids into its place.
import { TRUCK_HOME, TRUCK_PARK } from './data.js';

const [hx, , hz] = TRUCK_HOME, [px, , pz] = TRUCK_PARK;
const PIECES = [
  [[hx, hz], [hx, -7.0], [0.52, -6.8], [0.52, -5.0]],
  [[0.52, -5.0], [0.52, -3.0], [-1.87, -2.47], [-4.42, -2.47]],
  [[-4.42, -2.47], [-6.3, -2.47], [-8.1, -2.3], [-10.08, -2.3]],
  [[-10.08, -2.3], [-13.44, -2.3], [-12.72, 2.29], [-12.72, 3.5]],
  [[-12.72, 3.5], [-12.72, 5.32], [-11.58, 4.44], [px, pz]],
];
const at = (p, t, k) => { const u = 1 - t; return u * u * u * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t * t * t * p[3][k]; };
const slope = (p, t, k) => { const u = 1 - t; return 3 * u * u * (p[1][k] - p[0][k]) + 6 * u * t * (p[2][k] - p[1][k]) + 3 * t * t * (p[3][k] - p[2][k]); };
const smooth = (t) => t * t * (3 - 2 * t);
// Points along the way: { x, z, h (which way it faces, like rotation.y), d (meters from home) }
const WAY = [];
PIECES.forEach((p, i) => {
  for (let n = i ? 1 : 0; n <= 32; n++) {
    const t = n / 32, x = at(p, t, 0), z = at(p, t, 1), last = WAY.at(-1);
    const h = i === PIECES.length - 1 ? (-Math.PI / 2) * smooth(t) : Math.atan2(slope(p, t, 0), slope(p, t, 1));
    WAY.push({ x, z, h, d: last ? last.d + Math.hypot(x - last.x, z - last.z) : 0 });
  }
});
export const WAY_LENGTH = WAY.at(-1).d;
// It pulls away gently and comes to a gentle stop
const UP = 0.12, DOWN = 0.2, ALL = 1 - UP / 2 - DOWN / 2;
const pace = (k) => (k < UP ? (k * k) / (2 * UP) : k < 1 - DOWN ? k - UP / 2 : ALL - ((1 - k) * (1 - k)) / (2 * DOWN)) / ALL;
// Where the truck is, k of the way through its drive (0 to 1)
export function truckAt(k) {
  const d = pace(Math.max(0, Math.min(1, k))) * WAY_LENGTH;
  let i = 1; while (i < WAY.length - 1 && WAY[i].d < d) i++;
  const a = WAY[i - 1], b = WAY[i], f = Math.max(0, Math.min(1, (d - a.d) / (b.d - a.d || 1)));
  return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, h: a.h + (b.h - a.h) * f };
}
