// The Long Time-Out (map 25): the places, the shuffling and the words. Pure data and arithmetic, so the rules
// (rules.js), the tests and the 3D side all agree. The story and puzzles are in design/maps/25-the-long-time-out.md.
// Meters. x runs along the court (east is the HOME basket), z across it (south, +z, are the bleachers).
import { fly, steady, along } from './flight.js';

export const seeded = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const shuffled = (list, rand) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (list, rand) => list[Math.floor(rand() * list.length)];

// ---------- The field house ----------
export const HALL = { x0: -16.5, x1: 16.5, z0: -10.5, z1: 13, h: 8.8 };
export const COURT = { x: 12.5, z: 7 }, PANEL = [1.25, 1.4];
export const DECK = { y: 3.5, z1: 21.5 }, WALL_T = 0.2, ROOM_H = 3.15;
export const HALLWAY = { x0: -16.5, x1: 13, z0: 13.2, z1: 15.4 }, EXIT = { x0: -15.6, x1: -12.8, h: 2.6 };
export const ROOMS = { cage: { x0: -13.4, x1: -6.4 }, locker: { x0: -6.2, x1: 3 }, office: { x0: 3.2, x1: 10.4 }, stairs: { x0: 10.6, x1: 13 } };
export const ROOM_Z = [15.6, 21.5];
export const DOORS = { cage: [-10.7, -9.3], locker: [-2.3, -0.9], office: [6.1, 7.5], stairs: [11.1, 12.5] }, DOOR_H = 2.2;
export const STAIRS = { n: 10, z0: 15.9, run: 0.42, rise: 0.35, top: 20.1 };
export const RIM_R = 0.24, HOOP_Y = 3.05;
const ball = { r: 0.12, up: 0.74, side: 0.62, roll: 1.5 }, sock = { r: 0.075, up: 0.22, side: 0.25, roll: 5 }, flat = { r: 0.12, up: 0.24, side: 0.2, roll: 2.6 };
export const KINDS = { ball, sock, flat };
export const HOME = { id: 'home', c: [10.9, HOOP_Y, 0], R: RIM_R, board: ['x', 11.3, 1] }, GUEST = { id: 'guest', c: [-10.9, HOOP_Y, 0], R: RIM_R, board: ['x', -11.3, -1] };
export const LAUNDRY = { id: 'sock', c: [-1.6, 2.5, 15.89], R: 0.2, board: ['z', 15.63, -1] };
export const FREE = [[6.6, 0], [-6.6, 0]], ARC = 6.1;
export const TABLE = [0, -8.9], REF = [-3.4, -8.3], REF_FINAL = [4.7, -8.05], RACK = [-10.7, 12.5], LEVER_AT = [-7.5, 12.85], CONSOLE = [1.1, -8.7], DESK_PHONE = [9.6, 18.4], CHALK = [6.4, 21.4], PUMP = [-12.6, 19.0], CHART = [-9.7, 21.2], TYPER = [0, 17.3], OFFICE_LOCK = [5.55, 15.4];
export const MAIN_DOORS = { z0: -6, z1: -3.4, h: 2.7 }, COACH = [6.9, -9.3], TALL_GUARD = [12.35, -2.6];
export const RAIL = { x: 2.62, z0: 16.55, dz: 0.45 }, HOOKS = [0, 1, 2, 3, 4].map((i) => [-5.3 + i * 1.72, 21.2]), HAMPER = [-4.9, 16.5];
export const PLANK = [-6.2, 7.18, 6.2, 0.2, 7.24, 6.8], STUCK = [-3, 7.362, 6.5], KNOCK = [0.5, 1.4, -3.1];
export const TRUSSES = [-12, -6, 0, 6, 12];
export const SPAWN = [[-2.6, 18.5], [-0.8, 18.9], [-1.9, 19.9], [-0.3, 17.8]], COURT_SPAWN = [[-13.6, 10.6], [-14.6, 10.2], [-13.2, 9.6], [-14.4, 9.2]];

// Everything that never moves and that a ball bounces off. Players are stopped by the same walls (world.js)
const openings = (list, a0, a1) => { const out = []; let at = a0; for (const [x0, x1] of [...list].sort((a, b) => a[0] - b[0])) { if (x0 > at) out.push([at, x0]); at = x1; } if (a1 > at) out.push([at, a1]); return out; };
const doors = Object.values(DOORS), [RZ0, RZ1] = ROOM_Z;
export const WALLS = [
  ...openings([[EXIT.x0, EXIT.x1]], HALL.x0, HALL.x1).map(([a, b]) => [a, 0, 13, b, DECK.y, 13.2]), [EXIT.x0, EXIT.h, 13, EXIT.x1, DECK.y, 13.2],
  ...openings(doors, HALL.x0, HALLWAY.x1).map(([a, b]) => [a, 0, 15.4, b, ROOM_H, 15.6]), ...doors.map(([a, b]) => [a, DOOR_H, 15.4, b, ROOM_H, 15.6]),
  ...[-13.6, -6.4, 3, 10.4].map((x) => [x, 0, RZ0, x + 0.2, ROOM_H, RZ1]), [13, 0, 13.2, 13.2, ROOM_H, RZ1],
];
export const SLAB = [[HALL.x0, ROOM_H, 13.2, 10.6, DECK.y, RZ1], [13, ROOM_H, 13.2, HALL.x1, DECK.y, RZ1], [10.6, ROOM_H, 13.2, 13, DECK.y, 15.6], [10.6, ROOM_H, STAIRS.top, 13, DECK.y, RZ1]];
export const STEPS = Array.from({ length: STAIRS.n }, (_, i) => [ROOMS.stairs.x0, 0, STAIRS.z0 + i * STAIRS.run, ROOMS.stairs.x1, (i + 1) * STAIRS.rise, STAIRS.z0 + (i + 1) * STAIRS.run]);
const OUTSIDE = [[-30, -2, -30, 30, 0, 40], [-30, HALL.h, -30, 30, 12, 40], [-30, -1, -30, HALL.x0, 12, 40], [HALL.x1, -1, -30, 30, 12, 40], [-30, -1, -30, 30, 12, HALL.z0], [-30, -1, RZ1, 30, 12, 40]];
export const TABLE_BOX = [-2.4, 0.72, -9.35, 2.4, 0.78, -8.5];
// Furniture: [x0, y0, z0, x1, y1, z1]. World.js draws each of these; players and balls both stop at them
export const BUCKETS = [[14.9, 5.2], [-15.2, -7.6], [15.3, -9.2], [-15.6, 5.6]];
export const FURNITURE = {
  benchGuest: [-10.6, 0, -9.6, -6.1, 0.46, -9.15], benchHome: [7.9, 0, -9.6, 12.4, 0.46, -9.15], rack: [-11.9, 0, 12.25, -9.5, 1.15, 12.85], levers: [-8.35, 0, 12.6, -6.65, 1.0, 13],
  trophy: [-1.2, 0, 13.2, 2.2, 2.05, 13.62], lockers: [-6.2, 0, 20.95, 2.4, 2.25, 21.5], bench: [-5.6, 0, 18.55, -3.4, 0.45, 18.95], hamper: [-5.3, 0, 16.1, -4.5, 0.8, 16.9], rail: [2.3, 0, 16.25, 2.94, 1.95, 20.5],
  pumpTable: [-13.4, 0, 18.3, -12.15, 0.82, 19.7], cageShelf: [-7.1, 0, 16.4, -6.4, 2.1, 20.4], desk: [9.05, 0, 17.5, 10.2, 0.76, 19.3], officeShelf: [3.2, 0, 17, 3.65, 2.1, 20], mats: [-13.4, 0, 15.95, -12.1, 0.54, 17.65], cones: [-7.1, 0, 20.75, -6.45, 0.75, 21.4], cabinet: [9.75, 0, 20.75, 10.4, 1.32, 21.45], coats: [3.35, 0, 20.75, 3.85, 1.85, 21.25],
  klackDesk: [-0.95, 3.5, 16.9, 0.95, 4.22, 17.75], pressDesk: [-5.4, 3.5, 16.9, -3.5, 4.22, 17.75], railW: [-16.5, 3.5, 13, -6, 4.5, 13.1], railE: [12, 3.5, 13, 16.5, 4.5, 13.1], wellN: [10.5, 3.5, 15.5, 13.1, 4.5, 15.6], wellW: [10.5, 3.5, 15.6, 10.6, 4.5, 20.1], wellE: [13, 3.5, 15.6, 13.1, 4.5, 20.1],
};
const THINGS = [
  ...Object.values(FURNITURE), ...BUCKETS.map(([x, z]) => [x - 0.17, 0, z - 0.17, x + 0.17, 0.32, z + 0.17]),
  ...[1, -1].flatMap((s) => [[Math.min(s * 11.3, s * 11.36), 2.88, -0.9, Math.max(s * 11.3, s * 11.36), 3.95, 0.9, 'glass'], [Math.min(s * 11.36, s * 13.3), 3.2, -0.07, Math.max(s * 11.36, s * 13.3), 3.34, 0.07], [Math.min(s * 13.1, s * 13.4), 0, -0.15, Math.max(s * 13.1, s * 13.4), 3.6, 0.15]]),
  TABLE_BOX, PLANK, ...TRUSSES.map((x) => [x - 0.08, 7, HALL.z0, x + 0.08, 7.18, RZ1]),
  [-2.6, 4.2, HALL.z0, 2.6, 6.9, HALL.z0 + 0.3], [-2.2, 2.42, 15.6, -1, 3.1, 15.63, 'glass'],
];
export const STILL = [...OUTSIDE, ...WALLS, ...SLAB, ...STEPS, ...THINGS];

// ---------- The bleachers: six sections of ten rows, pulled out two by two ----------
export const SECTIONS = 6, ROWS = 10, SECTION_X = (i) => -6 + i * 3, ROW = { rise: 0.35, run: 0.42 }, LETTERS = 'ABCDEF', ALL_OUT = 63;
// levers: three bits; bit k off: section k is out, on: section k + 3 is
export const outMask = (levers) => { let m = 0; for (let k = 0; k < 3; k++) m |= 1 << (levers & (1 << k) ? k + 3 : k); return m; };
// The height of each row of a section: a missing board leaves you as low as the last one that's there
export const profile = (rows) => { const out = []; let h = 0; for (let r = 1; r <= ROWS; r++) { if (rows.includes(r)) h = r * ROW.rise; out.push(h); } return out; };
export const rowZ = (r, k = 1) => { const back = HALL.z1 - (ROWS - r) * (0.012 + (ROW.run - 0.012) * k); return [back - ROW.run, back]; };
export function sectionBoxes(i, rows, out) {
  const x0 = SECTION_X(i), x1 = x0 + 3;
  if (!out) return [[x0, 0, rowZ(1, 0)[0], x1, DECK.y, HALL.z1]];
  return profile(rows).map((h, j) => { const [a, b] = rowZ(j + 1); return h ? [x0, 0, a, x1, h, b] : null; }).filter(Boolean);
}
// Can anybody get up there? up: the highest step they can manage. far: they can also leap over a closed section.
// Gives the way they'd go, [[section 1-6 (0 and 7: the floor beside), row 0-9], ...], or null
const WIDE = SECTIONS + 2, FLOOR_ROWS = Array.from({ length: ROWS }, () => 0), SHUT_ROWS = Array.from({ length: ROWS }, (_, r) => (r < ROWS - 2 ? 0 : 99));
const climbOn = (H, up, far) => {
  const via = new Int16Array(WIDE * ROWS).fill(-2), queue = [];
  const go = (i, r, from, by) => { if (i < 0 || i >= WIDE || r < 0 || r >= ROWS) return; const k = i * ROWS + r, h = H[i][r]; if (via[k] !== -2 || h === 99 || h - from > up + 1e-6) return; via[k] = by; queue.push(k); };
  for (let i = 0; i < WIDE; i++) go(i, 0, 0, -1);
  for (let n = 0; n < queue.length; n++) {
    const k = queue[n], r = k % ROWS, i = (k - r) / ROWS, h = H[i][r];
    if (r === ROWS - 1 && i > 0 && i <= SECTIONS && DECK.y - h <= up + 1e-6) { const path = []; for (let q = k; q >= 0; q = via[q]) path.unshift([Math.floor(q / ROWS), q % ROWS]); return path; }
    go(i, r + 1, h, k); go(i, r - 1, h, k); go(i + 1, r, h, k); go(i - 1, r, h, k);
    if (far) for (const j of [i - 2, i + 2]) if (j >= 0 && j < WIDE && H[j][r] <= h + 0.35) go(j, r, h, k);
  }
  return null;
};
const heights = (tops, mask) => [FLOOR_ROWS, ...tops.map((t, i) => (mask & (1 << i) ? t : SHUT_ROWS)), FLOOR_ROWS];
export const climbs = (rows, mask, up, far = false) => climbOn(heights(rows.map(profile), mask), up, far);
function shuffleStands(rand) {
  const full = Array.from({ length: ROWS }, (_, i) => i + 1);
  for (let tries = 0; tries < 60000; tries++) {
    const rows = Array.from({ length: SECTIONS }, () => { const a = 1 + Math.floor(rand() * 7), gaps = new Set([a, a + 1, a + 2, a + 3]); if (rand() < 0.4) { const b = 1 + Math.floor(rand() * 7); for (let k = 0; k < 4; k++) gaps.add(b + k); } return full.filter((r) => !gaps.has(r)); });
    if (rows.some((r) => r.length < 2)) continue;
    const tops = rows.map(profile); let way = -1, ways = 0;
    for (let l = 0; l < 8 && ways < 2; l++) if (climbOn(heights(tops, outMask(l)), 1.2, true)) { ways++; way = l; }
    if (ways !== 1) continue;
    const path = climbOn(heights(tops, outMask(way)), 0.36, false);
    if (!path || new Set(path.map(([i]) => i).filter((i) => i > 0 && i <= SECTIONS)).size < 3) continue; // up one, across, and on up the next
    return { rows, way, start: pick(Array.from({ length: 8 }, (_, l) => l).filter((l) => l !== way), rand) };
  }
  throw new Error('no stands');
}

// ---------- The five ----------
export const PEOPLE = [
  { id: 'stilts', name: 'Stilts Nowak', short: 'Stilts', born: 1933, tall: '6 ft 7 in.', job: 'Lids', skin: '#e9b993', hair: '#c9c3bb' },
  { id: 'roz', name: 'Roz Nakamura', short: 'Roz', born: 1938, tall: '5 ft 6 in.', job: 'Handles', skin: '#e8b88e', hair: '#5b5660' },
  { id: 'teacup', name: 'Teacup Morales', short: 'Teacup', born: 1940, tall: '4 ft 11 in.', job: 'Packing', skin: '#c98f64', hair: '#efeae2' },
  { id: 'domino', name: 'Domino Adeyemi', short: 'Domino', born: 1936, tall: '6 ft 1 in.', job: 'Spouts', skin: '#7a4c30', hair: '#dcd8d2' },
  { id: 'hal', name: 'Hal Brandt', short: 'Hal', born: 1931, tall: '5 ft 10 in.', job: 'Night shift', skin: '#f0c7a6', hair: '#a88a6a' },
];
const NAMES = PEOPLE.map((p) => p.short), TEACUP = 2;
export const LEGAL = [3, 4, 5, 10, 11, 12, 13, 14, 15, 20, 21, 22, 23, 24, 25, 30, 31, 32, 33, 34, 35, 40, 41, 42, 43, 44, 45, 50, 51, 52, 53, 54, 55], ILLEGAL = [6, 7, 8, 9, 16, 17, 18, 19, 26, 27, 28, 36, 37, 38, 46, 47, 48, 56];
export const legal = (n) => LEGAL.includes(n);
const tens = (n) => Math.floor(n / 10), ones = (n) => n % 10;
// What a card can say about its own number (n[i]), and whether it's so
const SHIRT = {
  one: { is: (n, i) => n[i] < 10, say: () => 'The referee only needs ONE hand, ONCE, to show my number.' },
  twin: { is: (n, i) => n[i] > 9 && tens(n[i]) === ones(n[i]), say: () => 'The referee shows the SAME hand TWICE for me.' },
  sum: { is: (n, i, s) => n[i] > 9 && tens(n[i]) + ones(n[i]) === s, say: (s) => `Two numbers on my back. Add them together and you get ${s}.` },
  fist: { is: (n, i) => n[i] > 9 && ones(n[i]) === 0, say: () => 'When the referee shows my number, the second hand is a FIST.' },
  twice: { is: (n, i, j) => n[i] === 2 * n[j], say: (j) => `My number is exactly TWICE ${NAMES[j]}'s.` },
  high: { is: (n, i) => n[i] === Math.max(...n), say: () => 'I wore the HIGHEST number of the five.' },
  low: { is: (n, i) => n[i] === Math.min(...n), say: () => 'I wore the LOWEST number of the five.' },
  more: { is: (n, i, [j, d]) => n[i] === n[j] + d, say: ([j, d]) => `My number is ${d} more than ${NAMES[j]}'s.` },
  first: { is: (n, i) => n[i] > 9 && tens(n[i]) > ones(n[i]), say: () => 'My FIRST number is bigger than my second. I was first at most things.' },
  same: { is: (n, i, j) => n[i] > 9 && tens(n[i]) === tens(n[j]), say: (j) => `The referee starts with the same hand for ${NAMES[j]} and me.` },
};
export const shirtSays = (c) => SHIRT[c.k].say(c.a);
const perms = (list, k) => (k === 0 ? [[]] : list.flatMap((v, i) => perms([...list.slice(0, i), ...list.slice(i + 1)], k - 1).map((q) => [v, ...q])));
export const shirtWays = (clues, nums) => perms(nums, 5).filter((n) => clues.every((c, i) => SHIRT[c.k].is(n, i, c.a)));
function shuffleShirts(rand) {
  for (let tries = 0; tries < 4000; tries++) {
    const seven = shuffled(LEGAL, rand).slice(0, 7), n = seven.slice(0, 5), decoys = shuffled(ILLEGAL, rand).slice(0, 2);
    const clues = n.map((v, i) => {
      const all = [];
      for (const k of ['one', 'twin', 'fist', 'high', 'low', 'first']) if (SHIRT[k].is(n, i)) all.push({ k });
      if (v > 9) all.push({ k: 'sum', a: tens(v) + ones(v) });
      for (let j = 0; j < 5; j++) if (j !== i) { if (v === 2 * n[j]) all.push({ k: 'twice', a: j }, { k: 'twice', a: j }); if (v > n[j] && v - n[j] < 20) all.push({ k: 'more', a: [j, v - n[j]] }); if (v > 9 && tens(v) === tens(n[j])) all.push({ k: 'same', a: j }); }
      return all.length ? pick(all, rand) : null;
    });
    if (clues.some((c) => !c) || new Set(clues.map((c) => c.k)).size < 4 || clues.filter((c) => c.k === 'more').length > 2) continue;
    if (shirtWays(clues, seven).length !== 1) continue;
    if (shirtWays(clues, [...n, ...decoys, ...seven.slice(5)]).length < 2) continue; // the finger rule has to matter
    return { numbers: n, clues, rail: shuffled([...seven, ...decoys], rand) };
  }
  throw new Error('no shirts');
}

// ---------- The calls ----------
export const CALLS = [
  { id: 'travel', name: 'TRAVELING', how: 'both fists rolling round and round each other' },
  { id: 'block', name: 'BLOCKING', how: 'both hands on his hips' },
  { id: 'hold', name: 'HOLDING', how: 'one hand holding on to the other wrist' },
  { id: 'charge', name: 'CHARGING', how: 'one hand behind his head' },
  { id: 'push', name: 'PUSHING', how: 'both hands shoving the air in front of him' },
  { id: 'tech', name: 'TECHNICAL', how: 'a letter T, made of two hands' },
  { id: 'jump', name: 'JUMP BALL', how: 'both thumbs up, high in the air' },
  { id: 'three', name: 'THREE SECONDS', how: 'one arm swinging down low, with three fingers out' },
];
export const CALL_MS = 2300, SHOW_MS = 700 + CALL_MS * 4 + 500;

// ---------- The scorebook ----------
export const MARGIN = 1, value = (marks) => marks.reduce((a, m) => a + (m === 2 ? 2 : m === 1 ? 1 : 0), 0); // 2 a basket, 1 a free throw made, 0 one missed, -2 a basket after the whistle
function shuffleBook(rand) {
  const cell = (lo, hi) => { for (;;) { const out = Array.from({ length: lo + Math.floor(rand() * (hi - lo + 1)) }, () => pick([2, 2, 2, 1, 1, 0], rand)); if (value(out) >= 2) return out; } };
  for (;;) {
    const last = NAMES.map(() => cell(2, 4)), three = NAMES.map(() => 6 + Math.floor(rand() * 7)), stain = Math.floor(rand() * 5), late = (stain + 1 + Math.floor(rand() * 4)) % 5;
    const points = three.map((t, i) => t + value(last[i])), home = points.reduce((a, b) => a + b, 0);
    if (home < 57 || home > 68) continue;
    last[late].push(-2);
    return { last, three, stain, late, home, guest: home + MARGIN, points: points[stain], from: [home - 8 - Math.floor(rand() * 4), home + MARGIN - 7 - Math.floor(rand() * 4)] };
  }
}

// ---------- The play: five players, five places, five touches ----------
export const PLACES = [
  { id: 'side', name: 'SIDE', say: 'at the side, by the coffee sign', at: [6.2, -7.75] },
  { id: 'top', name: 'TOP', say: 'at the top', at: [1.9, 0] },
  { id: 'left', name: 'LEFT WING', say: 'on the LEFT wing', at: [8.2, -6.1] },
  { id: 'right', name: 'RIGHT WING', say: 'on the RIGHT wing', at: [8.2, 6.1] },
  { id: 'under', name: 'UNDER', say: 'under the basket', at: [11.9, 2.5] },
];
export const STAR = [8.125, 0.7];
const mirror = (s) => (s === 2 ? 3 : s === 3 ? 2 : s), placeSay = (s, i) => PLACES[i === TEACUP ? mirror(s) : s].say;
// sol: { touch: [player at touch 0..4], place: [place of player 0..4] }
const turn = (sol, i) => sol.touch.indexOf(i);
const PLAY = {
  got: { is: (q, i, j) => turn(q, i) === turn(q, j) + 1, say: (j) => `${NAMES[j]} passed it to me.` },
  gave: { is: (q, i, j) => turn(q, j) === turn(q, i) + 1, say: (j) => `I passed it to ${NAMES[j]}.` },
  at: { is: (q, i, s) => q.place[i] === s, say: (s, i) => `I was standing ${placeSay(s, i)}.` },
  not: { is: (q, i, s) => q.place[i] !== s, say: (s, i) => `I was NOT ${placeSay(s, i)}, whatever anybody tells you.` },
  gotAt: { is: (q, i, s) => turn(q, i) > 0 && q.place[q.touch[turn(q, i) - 1]] === s, say: (s, i) => `It came to me from whoever was ${placeSay(s, i)}.` },
  gaveAt: { is: (q, i, s) => turn(q, i) < 4 && q.place[q.touch[turn(q, i) + 1]] === s, say: (s, i) => `I threw it to whoever was ${placeSay(s, i)}.` },
  shot: { is: (q, i) => turn(q, i) === 4, say: () => 'I was the one who was going to shoot.' },
  noShot: { is: (q, i) => turn(q, i) !== 4, say: () => 'I wasn\'t the one shooting. Thank goodness.' },
  drove: { is: (q, i) => turn(q, i) === 2, say: () => 'I was the one who drove to the star.' },
  before: { is: (q, i, j) => turn(q, i) < turn(q, j), say: (j) => `I'd had it and passed it on before ${NAMES[j]} ever touched it.` },
};
export const playSays = (c, i) => PLAY[c.k].say(c.a, i);
const ALL_PLAYS = perms([0, 1, 2, 3, 4], 5).flatMap((touch) => perms([1, 2, 3, 4], 4).map((q) => { const place = []; place[touch[0]] = 0; touch.slice(1).forEach((p, k) => { place[p] = q[k]; }); return { touch, place }; }));
// says: for each player, a list of clues. first: who had the ball (Miss Klack), or null
export const playWays = (says, first = null) => ALL_PLAYS.filter((q) => (first === null || q.touch[0] === first) && says.every((l, i) => l.every((c) => PLAY[c.k].is(q, i, c.a))));
function shufflePlay(rand) {
  for (let round = 0; round < 40; round++) {
    const touch = shuffled([0, 1, 2, 3, 4], rand), place = []; shuffled([1, 2, 3, 4], rand).forEach((s, k) => { place[touch[k + 1]] = s; }); place[touch[0]] = 0;
    const sol = { touch, place }, cands = NAMES.map((_, i) => { const out = []; for (const k of ['shot', 'noShot', 'drove']) if (PLAY[k].is(sol, i)) out.push({ k }); for (let j = 0; j < 5; j++) { if (j !== i) for (const k of ['got', 'gave', 'before']) if (PLAY[k].is(sol, i, j)) out.push({ k, a: j }); if (j) for (const k of ['at', 'not', 'gotAt', 'gaveAt']) if (PLAY[k].is(sol, i, j)) out.push({ k, a: j }); } return out; });
    const lr = (c) => ['at', 'gotAt', 'gaveAt', 'not'].includes(c.k) && (c.a === 2 || c.a === 3);
    if (!cands[TEACUP].some((c) => lr(c) && c.k !== 'not')) continue;
    for (let tries = 0; tries < 260; tries++) {
      const says = cands.map((l, i) => { if (i === TEACUP) return [pick(l.filter((c) => lr(c) && c.k !== 'not'), rand), ...(rand() < 0.4 ? [pick(l.filter((c) => !lr(c)), rand)] : [])]; const a = pick(l, rand), b = rand() < 0.45 ? pick(l, rand) : a; return JSON.stringify(a) === JSON.stringify(b) ? [a] : [a, b]; });
      const gives = says.flat().filter((c) => ['got', 'gave'].includes(c.k)).length, spots = says.flat().filter((c) => c.k === 'at').length;
      if (gives > 2 || spots > 2 || says.flat().filter((c) => c.k === 'not').length > 1) continue;
      if (playWays(says, touch[0]).length !== 1 || playWays(says).length < 2) continue;
      if (says.some((_, i) => playWays(says.map((l, j) => (j === i ? [] : l)), touch[0]).length === 1)) continue; // everybody has to be asked
      return { touch, place, says };
    }
  }
  throw new Error('no play');
}

// ---------- Miss Klack's typewriter: her hands, one key too far to the right ----------
export const KEYS = ['1234567890-=', 'QWERTYUIOP½', 'ASDFGHJKL;\'', 'ZXCVBNM,./'];
export const slipped = (text) => [...text].map((c) => { const row = KEYS.find((k) => k.includes(c)); return row ? row[row.indexOf(c) + 1] ?? c : c; }).join('');
const COUNT = ['ZERO', 'ONE', 'TWO'];
export const klackLines = (g) => ['THE LIGHTS ARE OUT AND SO IS EVERYBODY', `PERCOLATORS BEHIND BY ${COUNT[MARGIN]} POINT`, `NUMBER ${g.shirts.numbers[g.play.touch[0]]} HAS THE BALL AT THE SIDE`, 'NOBODY MOVE'];

// ---------- The old ball ----------
export const LEGAL_BOUNCE = [49, 54], TOP_LB = 13;
export const bounceOf = (lb) => Math.round(72 * (0.3 + 0.055 * lb) * 2) / 2; // inches, the top of the ball, dropped from six feet
export const goodBounce = (lb) => bounceOf(lb) >= LEGAL_BOUNCE[0] && bounceOf(lb) <= LEGAL_BOUNCE[1];

// ---------- The dead boards: five by six panels in front of the HOME basket ----------
export const ZONE = { x0: 3.75, z0: -4.2, cols: 5, rows: 6 }, DEAD_N = 8;
export const panelAt = (x, z) => { const c = Math.floor((x - ZONE.x0) / PANEL[0]), r = Math.floor((z - ZONE.z0) / PANEL[1]); return c >= 0 && c < ZONE.cols && r >= 0 && r < ZONE.rows ? r * ZONE.cols + c : -1; };
export const panelMid = (i) => [ZONE.x0 + ((i % ZONE.cols) + 0.5) * PANEL[0], ZONE.z0 + (Math.floor(i / ZONE.cols) + 0.5) * PANEL[1]];
const STAR_PANEL = panelAt(...STAR), ALWAYS_LIVE = [STAR_PANEL, panelAt(6.7, -0.1), panelAt(6.7, 0.1)];
// Live panels you can reach from the star without crossing a dead one
export function liveFrom(dead) { const seen = new Set([STAR_PANEL]), queue = [STAR_PANEL]; while (queue.length) { const i = queue.shift(), c = i % ZONE.cols, r = Math.floor(i / ZONE.cols); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = c + a, y = r + b, j = y * ZONE.cols + x; if (x < 0 || y < 0 || x >= ZONE.cols || y >= ZONE.rows || seen.has(j) || dead.includes(j)) continue; seen.add(j); queue.push(j); } } return seen; }
function shuffleFloor(rand) {
  const { cols, rows } = ZONE, c = STAR_PANEL % cols, r = Math.floor(STAR_PANEL / cols), all = Array.from({ length: cols * rows }, (_, i) => i).filter((i) => !ALWAYS_LIVE.includes(i));
  for (;;) {
    const dead = shuffled(all, rand).slice(0, DEAD_N).sort((a, b) => a - b), ok = liveFrom(dead), col = (k) => Array.from({ length: rows }, (_, y) => y * cols + k), row = (k) => Array.from({ length: cols }, (_, x) => k * cols + x);
    if (![col(0), col(cols - 1), row(0), row(rows - 1)].every((edge) => edge.filter((i) => ok.has(i)).length >= 2)) continue; // in from every side
    if (![row(r).slice(c + 1), col(c).filter((_, y) => y < r), col(c).filter((_, y) => y > r)].every((way) => way.some((i) => dead.includes(i)))) continue; // but not straight in
    return dead;
  }
}

export function shuffleGame(rand = Math.random) {
  const shirts = shuffleShirts(rand);
  return { shirts, stands: shuffleStands(rand), calls: shuffled(CALLS.map((_, i) => i), rand).slice(0, 4), book: shuffleBook(rand), play: shufflePlay(rand), lb: 2 + Math.floor(rand() * 3), dead: shuffleFloor(rand) };
}

// ---------- Throwing ----------
export const THROW = { min: 3.2, max: 10.6, ms: 2300, lift: 0.61, high: 1.26 }, REACH = 0.6; // m/s, m/s, how long a full wind-up takes, how much higher than you look it goes (radians)
export const SOCK_THROW = { min: 2.6, max: 8.2 };
export const throwSpeed = (ms, sock = false) => { const { min, max } = sock ? SOCK_THROW : THROW; return min + (max - min) * Math.min(1, Math.max(0, ms / THROW.ms)); };
export function throwVelocity(look, speed) { // look: the way you're facing, length 1
  const along2 = Math.hypot(look[0], look[2]) || 1e-6, pitch = Math.min(THROW.high, Math.atan2(look[1], along2) + THROW.lift), c = Math.cos(pitch) * speed;
  return [(look[0] / along2) * c, Math.sin(pitch) * speed, (look[2] / along2) * c].map((v) => Math.round(v * 1000) / 1000);
}
// What a throw flies through: the building, the sections that are out, shut doors, and the old ball if it's still up there.
// It's all in one small number, which goes along with the throw: a door that opens a moment later changes nothing
export const lockerOpen = (p) => p.done.five && p.done.sock;
export const worldBits = (p) => (p.done.all ? 0 : p.levers) | (p.done.all ? 8 : 0) | (lockerOpen(p) ? 16 : 0) | (p.done.door ? 32 : 0) | (p.done.stairs ? 64 : 0) | (p.old.at === 'roof' ? 128 : 0);
const worlds = new Map();
export function worldOf(rows, bits, kindName) {
  const key = `${JSON.stringify(rows)}${bits}${kindName}`;
  if (worlds.has(key)) return worlds.get(key);
  const boxes = [...STILL], mask = bits & 8 ? ALL_OUT : outMask(bits & 7), up = Boolean(bits & 128) && kindName === 'ball', shut = ([a, b]) => boxes.push([a, 0, 15.4, b, DOOR_H, 15.5]);
  for (let i = 0; i < SECTIONS; i++) boxes.push(...sectionBoxes(i, rows[i], Boolean(mask & (1 << i))));
  if (!(bits & 16)) shut(DOORS.locker);
  if (!(bits & 32)) shut(DOORS.office);
  if (!(bits & 64)) shut(DOORS.stairs);
  if (up) { const [x, y, z] = STUCK; boxes.push([x - 0.16, y - 0.1, z - 0.16, x + 0.16, y + 0.16, z + 0.16, 'old']); }
  const w = { boxes, hoops: kindName === 'sock' ? [LAUNDRY] : [HOME, GUEST], kind: KINDS[kindName], mark: up ? STUCK : null };
  if (worlds.size > 24) worlds.clear();
  worlds.set(key, w);
  return w;
}
// A throw, worked out once: th is { p, v, bits, k: which kind of ball }
const flights = new Map();
export function flightOf(game, th) {
  const key = `${th.p}|${th.v}|${th.bits}|${th.k}|${game.dead}`;
  if (!flights.has(key)) { if (flights.size > 60) flights.delete(flights.keys().next().value); flights.set(key, fly(th.p, th.v, worldOf(game.stands.rows, th.bits, th.k))); }
  return flights.get(key);
}
export const worthAt = ([x, , z], hoop) => { const [hx] = hoop.c, free = FREE[hoop.id === 'home' ? 0 : 1]; if (Math.hypot(x - free[0], z - free[1]) < 0.62) return 1; return Math.hypot(x - hx, z) > ARC ? 3 : 2; };
export { fly, steady, along };

// ---------- Four seconds ----------
export const SECOND = 12000, WAIT_NPC = 900, TOWN_MS = 11000, HOLD_OFF = 1.4, SWAY = { a: 1.15, ms: 4600 };
// Who takes each of the five touches: players by number (0..n-1), or -1: one of the old Percolators does it
export const castFor = (n) => (n <= 1 ? [0, -1, 0, -1, 0] : n === 2 ? [0, 1, 0, 1, 0] : n === 3 ? [0, 1, 2, 0, 1] : [0, 1, 2, 3, 0]);
export const placeOfTouch = (g, t) => PLACES[g.play.place[g.play.touch[t]]].at;
export const passLine = (g, leg) => [leg === 2 ? STAR : placeOfTouch(g, leg), placeOfTouch(g, leg + 1)];
export const passMs = (a, b) => Math.round(Math.max(320, (Math.hypot(b[0] - a[0], b[1] - a[1]) / 9.5) * 1000));
// The Typewriter who guards the end of a pass: sideways, back and forth, forever
export function guardAt(g, leg, now) {
  const [a, b] = passLine(g, leg), L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, off = SWAY.a * Math.sin(((now % SWAY.ms) / SWAY.ms + leg * 0.27) * Math.PI * 2);
  return { x: b[0] - ux * HOLD_OFF - uz * off, z: b[1] - uz * HOLD_OFF + ux * off, off };
}
export const laneShut = (g, leg, from, now) => { const [, b] = passLine(g, leg), L = Math.hypot(b[0] - from[0], b[1] - from[1]), ms = passMs(from, b); return Math.abs(guardAt(g, leg, now + ms * Math.max(0, 1 - HOLD_OFF / L)).off) < 0.5; };

// ---------- How long it's been ----------
export const DAYS = '31 years and 10 days';
export const PAUSED = (mins) => { const m = Math.max(0, Math.floor(mins)); return `31 years, 10 days, ${Math.floor(m / 60) ? `${Math.floor(m / 60)} h ` : ''}${m % 60} min`; };
