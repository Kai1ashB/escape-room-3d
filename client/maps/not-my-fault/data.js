// How a game of Not My Fault is shuffled. Pure: no page, no Three.js.
import { makeQuakes } from './quakes.js';
import { T } from './shaker.js';
import { HILLS, TANKS } from './tried.js';

const int = (rand, n) => Math.floor(rand() * n);
export function shuffle(rand, list) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = int(rand, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// ---------- The jump card ----------
// Six beats: 0 nobody, 1 one person, 3 everybody. It starts with somebody, and has two of everything that's hard
export const BEATS = 6, BEAT_MS = 1700;
export function makeCard(rand) { for (;;) { const c = Array.from({ length: BEATS }, () => [0, 1, 3][int(rand, 3)]); const n = (v) => c.filter((x) => x === v).length; if (c[0] && c.at(-1) && n(3) >= 2 && n(1) >= 1 && n(0) >= 1 && n(0) <= 2 && !c.some((x, i) => i && !x && !c[i - 1])) return c; } }

// ---------- The striped sea floor ----------
// When north and south traded places, in millions of years ago: rock from before the first date is the way it is today, then upside down, and so on
export const FLIPS = [0.7, 0.9, 1.0, 1.8, 2.0, 2.4, 2.9, 3.0, 3.3, 4.2];
export const SPEEDS = [1, 1.5, 2, 2.5, 3, 3.5]; // centimeters a year
export const MILE = 1.6; // Bram's side is in miles, he bought the paper in Boston
export const LONG = 45, TORN = 8; // a chart is 45 km long, and the first part is gone
export const edges = (speed) => FLIPS.map((a) => a * speed * 10).filter((d) => d > TORN && d < LONG); // where the stripes change on it, in km from the crack
export const darkAt = (speed, km) => FLIPS.filter((a) => a * speed * 10 <= km).length % 2 === 0; // dark: magnetized the way it is today

// ---------- Hot rocks ----------
export const ISLES = ['Kettle', 'Skerry', 'Anvil', 'Thimble', 'Bellows'];
export const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'], STEPS = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
export const COLS = 9, ROWS = 7, FRESH = 64; // clicks in ten seconds from brand-new rock; half as many after every million years
export const clicks = (age) => FRESH / 2 ** age;
// Five islands in the order they were made, each one step from the next, all carried off by the same moving floor; at least two of the older ones came back next to Storr
export function makeIsles(rand) {
  for (;;) {
    const home = [4, 3], path = [home]; let d = int(rand, 8);
    for (let i = 0; i < 5; i++) { if (i) d = (d + [0, 1, 2, 7, 6, 3, 5][int(rand, 7)]) % 8; path.push([path[i][0] + STEPS[d][0], path[i][1] + STEPS[d][1]]); }
    if (path.some(([x, y]) => x < 0 || y < 0 || x >= COLS || y >= ROWS) || new Set(path.map(String)).size < 6) continue;
    const near = path.slice(2).filter(([x, y]) => Math.max(Math.abs(x - 4), Math.abs(y - 3)) === 1); if (near.length < 2) continue;
    const names = shuffle(rand, ISLES); // names[i] is i + 1 million years old
    return { home, isles: ISLES.map((n) => ({ n, age: names.indexOf(n) + 1, at: path[names.indexOf(n) + 1] })), dir: STEPS.findIndex(([x, y]) => x === path[1][0] - 4 && y === path[1][1] - 3), shelf: shuffle(rand, [0, 1, 2, 3, 4]) };
  }
}

export function shuffleGame(rand) {
  const q = makeQuakes(rand), two = shuffle(rand, SPEEDS), [burners, pos, best] = TANKS[int(rand, TANKS.length)], order = shuffle(rand, [0, 1, 2, 3, 4]).slice(0, 3);
  return { card: makeCard(rand), quakes: q, west: two[0], east: two[1], shake: order, rocks: makeIsles(rand), tank: { burners, pos, best }, hill: HILLS[q.vent][int(rand, HILLS[q.vent].length)] };
}
export { T };
