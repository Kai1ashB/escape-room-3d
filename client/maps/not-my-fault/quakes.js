// Where was it? Waves, lags, circles, and the line they make. Pure: no page, no Three.js.
// The floor map is 8 × 7 m, x to the east and y to the south; a meter on the floor is ten kilometers.
export const MAP = [8, 7], KM = 10, PER_S = 8; // for every second between the two waves, eight kilometers
export const VENT_X = (i) => 1.5 + i, VENT_Y = 0.7;
export const STEP = 4; // the reel clicks every four kilometers: half a second
export const MAX_KM = 88, SPOT = 0.42; // how near a flag has to be, in meters
const PINS = [[[0.8, 3.4], [7.2, 2.8], [4.2, 6.4]], [[0.7, 5.6], [7.3, 4.4], [3.4, 2.4]], [[1.2, 2.4], [7.1, 5.9], [2.4, 6.3]], [[0.8, 4.4], [5.2, 2.2], [6.9, 6.2]]];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const lagOf = (d) => Math.round(((d * KM) / PER_S) * 2) / 2; // seconds, to the half
export const kmOf = (lag) => lag * PER_S;
export const off = (q, pins, lags) => Math.max(...pins.map((s, i) => Math.abs(dist(q, s) - kmOf(lags[i]) / KM)));

export function makeQuakes(rand) {
  for (let tries = 0; tries < 5000; tries++) {
    const pins = PINS[Math.floor(rand() * PINS.length)], vent = Math.floor(rand() * 6), lean = (rand() - 0.5) * 1.3; const at = (y) => [VENT_X(vent) + lean * (y - VENT_Y), y];
    const ys = [1.7 + rand() * 0.9, 3.2 + rand() * 1.2, 5.1 + rand() * 1.3], spots = ys.map(at); if (spots.some(([x]) => x < 0.6 || x > MAP[0] - 0.6)) continue;
    if (spots.some((q) => pins.some((s) => dist(q, s) < 0.9))) continue;
    const lags = spots.map((q) => pins.map((s) => lagOf(dist(q, s)))); if (lags.flat().some((l) => l < 1 || kmOf(l) > MAX_KM)) continue;
    // the three circles must agree in one place only, and that has to be where it was
    let ok = true; spots.forEach((q, k) => { for (let x = 0; x <= MAP[0]; x += 0.1) for (let y = 0; y <= MAP[1]; y += 0.1) if (ok && dist([x, y], q) > SPOT && off([x, y], pins, lags[k]) < 0.27) ok = false; }); if (!ok) continue;
    const order = [0, 1, 2]; for (let i = 2; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    return { pins, vent, spots: order.map((i) => spots[i]), lags: order.map((i) => lags[i]), at: order.map(() => pins.map(() => 2 + Math.round(rand() * 8) / 2)) }; // at: when the first wave comes in on each sheet
  }
  throw new Error('no quakes');
}
// Where the line through the flags comes to the rim: a number of vents, 0 to 5
export function rim(spots) { const a = [...spots].sort((p, q) => p[1] - q[1]), k = (a[2][0] - a[0][0]) / (a[2][1] - a[0][1]); return (a[0][0] + k * (VENT_Y - a[0][1]) - 1.5); }
// Along the circle: 24 pieces of chalk line, a bit each
export const SECTORS = 24; export const sectorOf = (dx, dy) => (Math.floor((Math.atan2(dy, dx) / (2 * Math.PI) + 1) * SECTORS) % SECTORS);
