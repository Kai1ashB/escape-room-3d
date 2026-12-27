// The ground plan of Storr Island: x to the east, z to the south, y up, in meters. Pure: the host uses it for reach, the page for walking and drawing.
export const BEACH = { x0: -18, x1: 18, z0: 10, z1: 27 };
export const HALLWAY = { x0: -16, x1: 16, z0: 7, z1: 10 };
export const WEST = { x0: -16, x1: -1, z0: -4, z1: 7 }, EAST = { x0: 1, x1: 16, z0: -4, z1: 7 }; // Ida's half, Bram's half
export const CRACK = { x0: -1, x1: 1, z0: -4, z1: 7, plank: -2 }; // north of `plank` it has a floor over it
export const DOCK = { x0: -8, x1: 8, z0: -8, z1: -4 }, TANK = { x0: -6, x1: 6, z0: -22.4, z1: -8, cell: 2.4 }, NORTH = { x0: -8, x1: 8, z0: -25.4, z1: -22.4, y: 1.6 };
export const DESK = { x0: -8, x1: -6, z0: -10.4, z1: -7.3, y: 1, foot: -5.3 }; // the stand with the valves, west of the tank; the ramp up to it starts at z = foot
export const CATWALK = { x0: 6, x1: 8 }; // along the tank, up to the north dock
export const HUT = { x0: 8.4, x1: 17.4, z0: -27, z1: -19.6, y: 1.6 };
export const WALK = { x0: 17.4, x1: 21.4, z0: -33, z1: 3 }; // the boardwalk next to the hill
export const HILL = { x0: 22.4, z0: -34, cell: 1.5, k: 0.36 }; // height of a cell = k × its height in lava.js
export const SHORE = { x0: 21.4, x1: 44, z0: -4, z1: 3 }, PIER = { x0: 37.4, x1: 43.4, z0: -4, z1: 12, y: 0.5 }, BOAT = { x: 40.4, z: 16.4, w: 4.2, l: 9, y: 0.9 };
export const FLOOR_MAP = { x: -13.6, z: -3.1 }; // its northwest corner; quakes.js has its size
export const SLAB = { x: 0, z: 12.6, r: 1.9, y: 0.12 };

export const SPAWN = [[0, 20], [-1.6, 20.8], [1.6, 20.8], [-3.2, 20], [3.2, 20], [-0.8, 22.4], [0.8, 22.4]];
export const SPOTS = {
  reelRack: [-4.6, 5.9], flags: [-4.7, 2], pushW: [3.5, 1], pushE: [9.5, 1], counter: [15.2, -1.7], jars: (i) => [15.3, 0.4 + i * 0.75], dials: [2.1, -3.7], hallDoor: [0, -4.15], halfW: [-3.4, -3], halfE: [12.6, -3.3],
  key: [6.5, 2.4], console: [-6.9, -8.9], northLever: [-6.8, -24.6], model: [12.9, -23.3], start: [18, -19.2], pump: [18.3, -16.6], nozzles: [[20.9, -28.5], [20.9, -19], [20.9, -9.5]], table: [40.4, 16.4], bell: [41.1, 17.8],
};
const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
export const walkY = (z) => (z < -26 ? lerp(1.6, 3, (-26 - z) / 7) : z > -8 ? lerp(1.6, 0, (z + 8) / 8) : 1.6);
export const catY = (z) => lerp(0, 1.6, (-9 - z) / 10);
// The pier (once the lava has made it) and the boat that ties up at it
export const pierY = (x, z) => (z > 11.4 ? lerp(PIER.y, BOAT.y, (z - 11.4) / 1.2) : z > SHORE.z1 ? PIER.y : lerp(0, PIER.y, (x - 36.4) / 1.3));
const inside = (r, x, z, by = 0) => x >= r.x0 - by && x <= r.x1 + by && z >= r.z0 - by && z <= r.z1 + by;
export { inside };
// Everything that never changes; what floats or grows (plates, the mountain, the pier, the boat) is added in client.js
export function groundAt(x, z) {
  if (Math.hypot(x - SLAB.x, z - SLAB.z) < SLAB.r) return SLAB.y;
  if (inside(HUT, x, z, 0.5) && x < WALK.x0) return HUT.y;
  if (x > WALK.x0 - 0.5 && x < 23 && z < 3 && (x <= WALK.x1 || z > -4.4)) return lerp(walkY(z), 0, (x - WALK.x1) / 1.6); // and from the shore gate down to the shore
  if (x < DESK.x1 && x > -8.6 && z < DESK.foot && z > DESK.z0) return z <= DESK.z1 ? DESK.y : lerp(DESK.y, 0, (z - DESK.z1) / (DESK.foot - DESK.z1));
  if (x < 8.6 && z < DOCK.z0 + 0.01) {
    if (z <= NORTH.z1) return NORTH.y;
    if (x >= CATWALK.x0) return catY(z);
    return -1.1; // syrup
  }
  if (Math.abs(x) < 1 && z < CRACK.z1 && z > CRACK.plank) return -2.4;
  return 0;
}
// On the stand with the valves: not from a plate that happens to float past its railing
export const atDesk = (x, z) => x < DESK.x1 + 0.1 && x > DESK.x0 - 0.3 && z < DESK.foot && z > DESK.z0 - 0.3;
// Which part of the island that is
export function placeOf(x, z) {
  if (x > 34 && z > 3) return z > 11.9 ? 'boat' : 'pier';
  if (z > 10 || (x > 16 && z > 3)) return 'beach';
  if (x >= 17.4) return z > -4 && x > 21.6 ? 'shore' : 'walk';
  if (x > 8.4 && z < -8) return 'hut';
  if (z < -22.3) return 'north'; if (z < -4) return 'sea';
  if (z > 7) return 'hallway'; return x < 0 ? 'west' : 'east';
}
export const mapAt = (x, z) => [x - FLOOR_MAP.x, z - FLOOR_MAP.z];
export const onFloor = (mx, my) => [FLOOR_MAP.x + mx, FLOOR_MAP.z + my];
export const cellAt = (c, r) => [HILL.x0 + (c + 0.5) * HILL.cell, HILL.z0 + (r + 0.5) * HILL.cell];
