// The lay of the land in Put It Back: the camp, the vault and the platform, in meters. North is -z. Pure, shared by the rules and the 3D side.
import { ROWS, COLS, DEEP, WIDE } from './data.js';

export const CAMP = { x0: -12, x1: 12, z0: 0, z1: 26 };
export const HALL = { x0: -7, x1: 7, z0: -26, z1: -1, h: 8.4 };
export const GAL = { x0: 8, x1: 29, z0: -12.5, z1: -4.5, h: 4.8, low: -1.4, step0: 11.8, step1: 13.8 };
export const RAMP = { x0: -30, x1: -8, z0: -12, z1: -5, foot: -12, top: -28, up: 5.2 };
export const COUNT = { x0: 8, x1: 18, z0: -25, z1: -15, h: 4.4 };
export const GAP = { x0: -6, x1: 6, z0: -46, z1: -27, edge: -30, far: -42.8, low: -3.6, h: 6.4 };
export const TREAS = { x0: -8, x1: 8, z0: -59, z1: -47, h: 6.2 };
export const DINE = { x0: -6, x1: 6, z0: -71, z1: -60, h: 4.6 };
export const PLAT = { x0: -9, x1: 9, z0: -82, z1: -72, h: 5 };
export const DOOR_W = 1.5; // half the width of the doors on the main way
const inside = (r, x, z) => x >= r.x0 - 0.01 && x <= r.x1 + 0.01 && z >= r.z0 - 0.01 && z <= r.z1 + 0.01;
export const ROOMS = { camp: CAMP, hall: HALL, gallery: GAL, ramp: RAMP, counting: COUNT, gap: GAP, treasury: TREAS, dining: DINE, platform: PLAT };
export const placeOf = (x, z) => Object.keys(ROOMS).find((k) => inside(ROOMS[k], x, z)) ?? (x > 60 ? 'rails' : 'doorway');

// ---------- The ground ----------
export function groundAt(x, z) {
  if (z <= GAP.edge && z >= GAP.far && x > GAP.x0 - 0.5 && x < GAP.x1 + 0.5) return GAP.low;
  if (x > GAL.step0 && x < GAL.x1 + 0.5 && z > GAL.z0 - 0.5 && z < GAL.z1 + 0.5) return x < GAL.step1 ? (GAL.low * (x - GAL.step0)) / (GAL.step1 - GAL.step0) : GAL.low;
  if (x < RAMP.foot && x > RAMP.x0 - 0.5 && z > RAMP.z0 - 0.5 && z < RAMP.z1 + 0.5) return x < RAMP.top ? RAMP.up : (RAMP.up * (RAMP.foot - x)) / (RAMP.foot - RAMP.top);
  return 0;
}

// ---------- The feather gallery ----------
export const TILE = 1.3, TILES = { x0: 14, z0: -11.75 }; // row 0 is the nearest; column 0 is on your left as you walk in
export const tileSpot = (row, col) => [TILES.x0 + (row + 0.5) * TILE, TILES.z0 + (col + 0.5) * TILE];
export function tileUnder(x, z) {
  const row = Math.floor((x - TILES.x0) / TILE), col = Math.floor((z - TILES.z0) / TILE);
  return row >= 0 && row < ROWS && x >= TILES.x0 ? { row, col: Math.max(0, Math.min(COLS - 1, col)) } : null;
}
export const LANDING = TILES.x0 + ROWS * TILE;

// ---------- The bridge ----------
export const SLAB = 1.6;
export const slabSpot = (row, col) => [(col - (WIDE - 1) / 2) * SLAB, GAP.edge - (row + 0.5) * SLAB];

// ---------- What stands where: [x, z] ----------
export const RING_X = [-4.6, -2.9, 2.9, 4.6]; // on the front, from the left
export const NOTCH = [1, 2, 3]; // along the ramp, see boulder.js
export const SPOTS = {
  table: [-4.6, 13], spoon: [-4.6, 13], form: [-6.2, 12.6], book: [-3.4, 12.6],
  loader: [10, -12.3], racks: [10, -4.9], lever: [28.6, -8.5], floorSign: [8.3, -11],
  crate: [-9.6, -5.7], notes: [-8.6, -11.4],
  spout: [13, -24.4], drain: [16.6, -23.6], shelf: [17.4, -19.5], sack: [9.4, -23.8], weigh: [9.4, -24.8],
  slate: [2.9, -24.9], face: [0, -26],
  bowlNear: [-4.9, -28.6], bowlFar: [4.9, -44.6], rope: [-4.9, -45.4],
  pedestal: [0, -53], hook: [3.4, -53], letter: [-5.9, -65.5], book2: [3.6, -69.6],
};
export const JAR_AT = (i) => [17.4, -21 + i * 1.5];
export const SPAWN = [[0, 21.5], [-1.4, 22.3], [1.4, 22.3], [-2.6, 21], [2.6, 21], [0, 23.4]];
export const AFTER = [[0, -26.2 + 2], [-1.2, -23.6], [1.2, -23.6], [-2.2, -24.6], [2.4, -23.4], [0, -22.6]];
// Where a thing ends up when somebody lets go of it: never down in the pit
export const rest = (x, z) => (z <= GAP.edge + 0.3 && z >= GAP.far - 0.3 && Math.abs(x) < 6.5 ? [Math.max(-3, Math.min(3, x)), 0, -28.4] : x > 60 ? [0, 0, -74] : [x, groundAt(x, z), z]);
