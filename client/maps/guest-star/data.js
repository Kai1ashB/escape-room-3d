// Guest Star (map 18): the House of the Open Flower, its places, puzzles and words. Pure data and
// small helpers, shared by the rules (rules.js), the 3D side (world.js, client.js) and the tests.
// The story and the design are in design/maps/18-guest-star.md.
// Units are meters; -z is north, +x is east, y up. Nine square chambers, three by three: the
// hall in the middle, four side chambers, four corner chambers.

// ---------- The house ----------
export const HALL = 6; // half the hall's width: inside runs -6..6
export const WALL = 0.4;
export const FAR = 15.4; // the inside of the outer walls
export const ROOM_H = 4.6;
export const MIDDLE = 10.9; // the middle of a side or corner chamber, from the middle of the house
export const DOOR = { half: 1.1, h: 2.7 };
export const DISC_R = 2.4;

// id: name, the middle of its floor, open to the sky?
export const ROOMS = {
  hall: { name: 'The Hall of the Flower', at: [0, 0] },
  n: { name: 'The Instrument Room', at: [0, -MIDDLE] },
  e: { name: 'The Tile Workshop', at: [MIDDLE, 0] },
  s: { name: 'The Scribe\'s Room', at: [0, MIDDLE] },
  w: { name: 'The Guest Room', at: [-MIDDLE, 0] },
  ne: { name: 'The Kiln Court', at: [MIDDLE, -MIDDLE], sky: true },
  se: { name: 'The Mulberry Garden', at: [MIDDLE, MIDDLE], sky: true },
  sw: { name: 'Linus\'s Study', at: [-MIDDLE, MIDDLE] },
  nw: { name: 'The Last Room', at: [-MIDDLE, -MIDDLE] },
};
export function roomAt([x, , z]) {
  const c = x < -6.2 ? 0 : x > 6.2 ? 2 : 1, r = z < -6.2 ? 0 : z > 6.2 ? 2 : 1;
  return [['nw', 'n', 'ne'], ['w', 'hall', 'e'], ['sw', 's', 'se']][r][c];
}
// The twelve doorways: which two chambers, and the middle of the opening. dir: the wall runs along x or z
export const DOORS = [
  { id: 'hall-n', a: 'hall', b: 'n', at: [0, -6.2], dir: 'x' }, { id: 'hall-e', a: 'hall', b: 'e', at: [6.2, 0], dir: 'z' },
  { id: 'hall-s', a: 'hall', b: 's', at: [0, 6.2], dir: 'x' }, { id: 'hall-w', a: 'hall', b: 'w', at: [-6.2, 0], dir: 'z' },
  { id: 'n-ne', a: 'n', b: 'ne', at: [6.2, -MIDDLE], dir: 'z' }, { id: 'e-ne', a: 'e', b: 'ne', at: [MIDDLE, -6.2], dir: 'x' },
  { id: 'e-se', a: 'e', b: 'se', at: [MIDDLE, 6.2], dir: 'x' }, { id: 's-se', a: 's', b: 'se', at: [6.2, MIDDLE], dir: 'z' },
  { id: 's-sw', a: 's', b: 'sw', at: [-6.2, MIDDLE], dir: 'z' }, { id: 'w-sw', a: 'w', b: 'sw', at: [-MIDDLE, 6.2], dir: 'x' },
  { id: 'w-nw', a: 'w', b: 'nw', at: [-MIDDLE, -6.2], dir: 'x' }, { id: 'n-nw', a: 'n', b: 'nw', at: [-6.2, -MIDDLE], dir: 'z' },
];
export const CHAMBERS = [['rings', 'The three rings', 'n'], ['tiles', 'The broken panel', 'e'], ['scribe', 'The brass scribe', 's'], ['peace', 'The long argument', 'w'], ['shadows', 'Two shadows', 'ne'], ['thread', 'The six threads', 'se'], ['years', 'The year wheels', 'sw']];
export const CHAMBER_IDS = CHAMBERS.map(([k]) => k);
export const CHAMBER_ROOM = Object.fromEntries(CHAMBERS.map(([k, , r]) => [k, r]));

export const SPAWNS = [[-1, 4.6], [1, 4.6], [-2, 5.1], [2, 5.1], [0, 5.2], [-1, 5.5], [1, 5.5], [0, 4.2]].map(([x, z]) => ({ at: [x, 0, z], yaw: 0 }));

// ---------- The star floor: seven by seven, a meter a tile; people stand in the gaps ----------
export const GRID = 7;
export const cellAt = (i) => [(i % GRID) - 3, 0, Math.floor(i / GRID) - 3];
export function cellOf([x, , z]) { const c = Math.round(x) + 3, r = Math.round(z) + 3; return c >= 0 && r >= 0 && c < GRID && r < GRID ? r * GRID + c : -1; }
// what a symmetry does to tile (r, c)
export const TURNS = {
  mirror: (r, c) => [r, GRID - 1 - c],
  quarter: (r, c) => [c, GRID - 1 - r],
  half: (r, c) => [GRID - 1 - r, GRID - 1 - c],
};
export const TURN_TEXT = {
  mirror: 'Fold the floor down the middle, west onto east: every star meets a star.',
  quarter: 'Turn the floor a quarter of the way round: it looks the same as before.',
  half: 'Turn the floor halfway round: it looks the same as before.',
};
export function orbit(turn, i) { const out = []; let r = Math.floor(i / GRID), c = i % GRID; for (let k = 0; k < 4; k++) { const j = r * GRID + c; if (out.includes(j)) break; out.push(j); [r, c] = TURNS[turn](r, c); } return out; }
const at = (r, c) => r * GRID + c;
// stars: one tile of each family that's lit. gaps: which tiles go dark, one per person, in this order
export const ROUNDS = [
  { turn: 'mirror', stars: [at(0, 1), at(0, 3), at(1, 2), at(1, 0), at(2, 1), at(3, 0), at(3, 2), at(4, 1), at(4, 3), at(5, 0), at(5, 2), at(6, 1), at(6, 2)],
    gaps: [at(1, 4), at(4, 1), at(6, 5), at(3, 0), at(0, 5), at(5, 2), at(2, 5), at(1, 0)] },
  { turn: 'quarter', stars: [at(0, 1), at(0, 3), at(0, 5), at(1, 1), at(1, 2), at(1, 4), at(2, 2), at(2, 3), at(0, 0)],
    gaps: [at(2, 5), at(6, 1), at(4, 3), at(3, 0), at(5, 1), at(0, 5), at(2, 2), at(4, 1)] },
  { turn: 'half', stars: [at(0, 0), at(0, 2), at(0, 5), at(1, 1), at(1, 3), at(1, 6), at(2, 0), at(2, 2), at(2, 5), at(3, 1), at(2, 4), at(3, 0), at(1, 4)],
    gaps: [at(4, 1), at(5, 3), at(2, 2), at(6, 1), at(3, 5), at(0, 0), at(5, 0), at(4, 2)] },
];
export const fullPattern = (n) => { const s = new Set(); for (const i of ROUNDS[n].stars) for (const j of orbit(ROUNDS[n].turn, i)) s.add(j); return s; };
// how many gaps for this many people: a quarter of a big party may stand aside and direct
export const gapCount = (people) => Math.max(1, Math.min(8, Math.max(Math.min(3, people), Math.ceil(people * 0.75))));
export const gapsFor = (n, people) => ROUNDS[n].gaps.slice(0, gapCount(people));
export const STAND_MS = 2500;

// ---------- The three rings (Instrument Room) ----------
export const RING_STEPS = 24;
export const RINGS = [
  { name: 'gold', hex: '#e2ad3c', r: 1, beads: [20, 95, 230] },
  { name: 'silver', hex: '#d5dde2', r: 0.8, beads: [50, 140, 280] },
  { name: 'copper', hex: '#d2764a', r: 0.6, beads: [10, 120, 200] },
];
const rad = (d) => (d * Math.PI) / 180;
const rotX = (p, a) => [p[0], p[1] * Math.cos(a) - p[2] * Math.sin(a), p[1] * Math.sin(a) + p[2] * Math.cos(a)];
const rotY = (p, a) => [p[0] * Math.cos(a) + p[2] * Math.sin(a), p[1], -p[0] * Math.sin(a) + p[2] * Math.cos(a)];
const rotZ = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a), p[2]];
// Where each ring's beads are, for these three settings. The rings hang one inside the other:
// the gold ring turns left and right and carries the rest, the silver one tips, the copper one spins.
export function beadsAt(set) {
  const [a, b, c] = set.map((n) => rad((n * 360) / RING_STEPS));
  return RINGS.map((ring, i) => ring.beads.map((d) => {
    let p = [Math.cos(rad(d)) * ring.r, Math.sin(rad(d)) * ring.r, 0];
    if (i === 2) p = rotZ(p, c);
    if (i >= 1) p = rotX(p, b);
    return rotY(p, a);
  }));
}
export const RINGS_SOLVED = [23, 4, 16];
export const RINGS_START = [9, 14, 5];
export const RAM = beadsAt(RINGS_SOLVED).flat().map(([x, y]) => [x, y]); // the nine painted stars, as the sight sees them
export function starsCovered(set) { const all = beadsAt(set).flat(); return RAM.map(([x, y]) => all.some((b) => Math.hypot(b[0] - x, b[1] - y) < 0.12)); }
export const ARMILLARY = [3.9, 1.75, -13.1];
export const SIGHT = [3.9, 0, -8.3];
export const CRANKS = [[2.5, 0, -14.7], [5.3, 0, -14.7], [5.4, 0, -12.9]];

// ---------- The broken panel (Tile Workshop) ----------
// Five kinds of half star on the edges. A tile: its edges from the top, clockwise.
export const MOTIFS = [
  { name: 'golden suns', hex: '#e9a227' }, { name: 'turquoise drops', hex: '#25aaa6' }, { name: 'crimson squares', hex: '#a83c52' }, { name: 'white rings', hex: '#f3e9d2' }, { name: 'green leaves', hex: '#5f9a4a' },
];
export const TILES = [[4, 3, 0, 1], [3, 0, 2, 0], [3, 0, 0, 2], [1, 4, 0, 4], [1, 2, 0, 4], [2, 0, 4, 3], [0, 2, 3, 2], [1, 0, 2, 0], [2, 4, 4, 1]];
export const FRAME = { n: [1, 4, 2], s: [4, 0, 0], w: [0, 3, 3], e: [4, 3, 2] };
export const TILES_ANSWER = [[7, 0], [3, 1], [8, 0], [6, 1], [4, 1], [0, 0], [5, 0], [2, 1], [1, 3]]; // [tile, quarter turns] for each place
export const edgeOf = (tile, turn, side) => TILES[tile][(side - turn + 4) % 4];
export const PANEL = { x: 15.4, z: 0, y: 1.62, cell: 0.56 }; // on the east wall, facing west
export const panelAt = (i) => [PANEL.x, PANEL.y + (1 - Math.floor(i / 3)) * PANEL.cell, PANEL.z + ((i % 3) - 1) * PANEL.cell];
// Posy's tidying: where each tile ended up. [x, height of the surface, z]
export const TILE_HOMES = [
  [12.9, 0.92, 5.72], [13.75, 0.92, 5.72], [14.6, 0.92, 5.72], [7.2, 0.86, -5.65], // the workshop's shelf and bench
  [4.75, 0.46, 4.85], // the hall: the apple table
  [-4.4, 0.92, -14.95], // the instrument room: the workbench
  [-14.95, 0.5, -4.4], // the guest room: the long seat
  [4.6, 0.86, 14.85], // the scribe's room: the luggage
  [4.5, 0.92, -4.68], // the hall: under the candle clock
];

// ---------- The long argument (Guest Room): old game pieces who won't sit together ----------
export const BOARD = { n: 5, cell: 0.4, x: -13.3, z: 3.35, top: 0.78 };
export const squareAt = (i) => [BOARD.x + ((i % 5) - 2) * BOARD.cell, BOARD.top, BOARD.z + (Math.floor(i / 5) - 2) * BOARD.cell];
export const PIECES = [
  { id: 'king', kind: 'king', name: 'the King' }, { id: 'jester', kind: 'jester', name: 'the Jester' },
  { id: 'elephant1', kind: 'elephant', name: 'an Elephant' }, { id: 'elephant2', kind: 'elephant', name: 'an Elephant' },
  { id: 'horse1', kind: 'horse', name: 'a Horse' }, { id: 'horse2', kind: 'horse', name: 'a Horse' },
  { id: 'chariot1', kind: 'chariot', name: 'a Chariot' }, { id: 'chariot2', kind: 'chariot', name: 'a Chariot' },
];
export const PIECE = Object.fromEntries(PIECES.map((x) => [x.id, x]));
export const pieceHome = (i) => [-14.95 + i * 0.31, 0.86, 5.72]; // the shelf by the board
export const MOVES = {
  king: 'The King bothers anyone on the eight squares around him.',
  jester: 'The Jester bothers the four squares that touch his corners, and no others.',
  elephant: 'An Elephant bothers squares exactly two steps away corner to corner. It steps right over whoever is between.',
  horse: 'A Horse bothers squares two along and one across. It jumps over anyone.',
  chariot: 'A Chariot bothers everyone it can see in straight lines, until somebody is in the way.',
};
export const CUSHIONS = [0, 4, 5, 6, 10, 13, 14, 19, 21, 22];
export const PEACE = { 0: 'horse', 4: 'king', 6: 'chariot', 10: 'horse', 13: 'elephant', 14: 'jester', 19: 'elephant', 22: 'chariot' };
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]], STRAIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1]], HOP = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
export function bothers(kind, i, taken) { // the squares a piece standing on square i bothers
  const r = Math.floor(i / 5), c = i % 5, out = [];
  const put = (a, b) => { if (a >= 0 && b >= 0 && a < 5 && b < 5) out.push(a * 5 + b); };
  if (kind === 'king') for (const [a, b] of [...DIAG, ...STRAIGHT]) put(r + a, c + b);
  if (kind === 'jester') for (const [a, b] of DIAG) put(r + a, c + b);
  if (kind === 'elephant') for (const [a, b] of DIAG) put(r + 2 * a, c + 2 * b);
  if (kind === 'horse') for (const [a, b] of HOP) put(r + a, c + b);
  if (kind === 'chariot') for (const [a, b] of STRAIGHT) for (let k = 1; k < 5; k++) { const x = r + a * k, y = c + b * k; if (x < 0 || y < 0 || x > 4 || y > 4) break; out.push(x * 5 + y); if (taken(x * 5 + y)) break; }
  return out;
}

// ---------- The brass scribe: draws one slice, and the mirrors make a star of it ----------
// Places in the slice, in polar form: [how far out, degrees]. The slice runs from 0 to 36 degrees.
export const NODES = { O: [0, 0], A: [0.36, 0], B: [0.68, 0], C: [1, 0], D: [0.4, 36], E: [0.74, 36], F: [1, 36], G: [0.56, 18], H: [0.92, 18] };
export const STROKES = [['O', 'G'], ['A', 'D'], ['A', 'G'], ['D', 'G'], ['B', 'G'], ['E', 'G'], ['B', 'E'], ['G', 'H'], ['B', 'H'], ['E', 'H'], ['C', 'H'], ['F', 'H']];
export const ROSETTE = [1, 4, 5, 8, 9, 11]; // the strokes on the plate
export const SCRIBE_MS = 6000;
export const SCRIBE = [-3.9, 0, 13.2];
export const PLATE = [-15.35, 1.9, -1.9]; // the plate hangs in the guest room

// ---------- Two shadows (Kiln Court): bricks on a plinth ----------
export const PLINTH = { x0: 12.9, z0: -14.4, cell: 0.3, top: 0.5, brick: 0.25, n: 5, edgeX: 12.7, edgeZ: -12.7 };
export const NORTH_SHADOW = [3, 1, 4, 2, 3]; // left to right on the north wall (west to east)
export const EAST_SHADOW = [2, 4, 1, 3, 3]; // left to right on the east wall (north to south)
export const BRICKS = 13;
export const brickAt = (i, h = 0) => [PLINTH.x0 + ((i % 5) + 0.5) * PLINTH.cell, PLINTH.top + h * PLINTH.brick, PLINTH.z0 + (Math.floor(i / 5) + 0.5) * PLINTH.cell];
export const shadowsOf = (stacks) => ({ north: [0, 1, 2, 3, 4].map((c) => Math.max(...[0, 1, 2, 3, 4].map((r) => stacks[r * 5 + c]))), east: [0, 1, 2, 3, 4].map((r) => Math.max(...[0, 1, 2, 3, 4].map((c) => stacks[r * 5 + c]))) });
export const SHADOWS_ANSWER = (() => { const s = Array(25).fill(0); s[0 * 5 + 3] = 2; s[1 * 5 + 2] = 4; s[2 * 5 + 1] = 1; s[3 * 5 + 0] = 3; s[4 * 5 + 4] = 3; return s; })();

// ---------- The six threads: a frieze round four walls, ending at six hooks ----------
export const SIGNS = [['sun', 'the sun'], ['fish', 'the fish'], ['tulip', 'the tulip'], ['boat', 'the boat'], ['bird', 'the bird'], ['key', 'the key']]; // top to bottom, where the threads start
export const SIGN_NAME = Object.fromEntries(SIGNS);
// Each wall: where two neighboring threads cross, left to right. 0 is the top pair. The sign says which goes over.
export const FRIEZES = [
  { id: 'n', cross: [1, 2, 1, 0, 2, 3, 4] }, { id: 'ne-n', cross: [0, 1, 0, 3, 1, 4, 2] }, { id: 'ne-e', cross: [4, 3, 4, 1, 0, 2, 3] }, { id: 'e', cross: [3, 4, 2, 0, 1, 0, 1] },
];
export const FRIEZE_Y = [3.15, 4.15];
export function followThreads(friezes = FRIEZES) { // -> for each place, top to bottom, the sign whose thread ends there
  let row = SIGNS.map(([k]) => k);
  for (const f of friezes) for (const i of f.cross) { row = [...row]; [row[i], row[i + 1]] = [row[i + 1], row[i]]; }
  return row;
}
// in the garden the lowest thread drops to the first hook, the highest runs on to the last
export const THREAD_ANSWER = [...followThreads()].reverse();
export const hookAt = (i) => [15.3, 1.95, 7.35 + i * 0.88];
export const lampHome = (i) => [7.1 + i * 0.62, 0.5, 15.0];

// ---------- The year wheels (Linus's Study) ----------
export const ANIMALS = ['mouse', 'ox', 'leopard', 'hare', 'dragon', 'snake', 'horse', 'sheep', 'monkey', 'hen', 'dog', 'boar'];
export const YEAR_COLORS = [['blue', '#3f73c9'], ['red', '#b23a4c'], ['yellow', '#e2a93a'], ['white', '#efe6d2'], ['black', '#2b3040']];
export const YEAR_DIALS = [
  { id: 'hazel', text: 'The year Hazel first saw the Guest', year: 1301 },
  { id: 'linus', text: 'The year Linus first saw the Guest', year: 1378 },
  { id: 'posy', text: 'The year Posy was born', year: 1448 },
];
export const THIS_YEAR = 1456;
export const yearSign = (y) => ({ color: Math.floor((((y - 4) % 10) + 10) % 10 / 2), animal: (((y - 4) % 12) + 12) % 12 });
export const YEARS_ANSWER = Object.fromEntries(YEAR_DIALS.map((d) => [d.id, yearSign(d.year)]));
export const YEAR_WHEELS = [-10, 0, 15.3];
export const BIRTHDAYS = 86;
export const JAM_MS = 15000;

// ---------- The turning floors ----------
// Openings when the floor is at rest at 0: north, east, south, west are 0 to 3
export const DISCS = { n: [1], ne: [2, 3], e: [0, 2, 3], se: [0], s: [0, 3], sw: [0, 1], w: [0, 2] };
export const DISC_IDS = Object.keys(DISCS);
export const HALL_LINES = [1, 2]; // the hall's own lines run to the east and south doors
export const BESIDE = { n: [null, 'ne', 'hall', 'nw'], ne: [null, null, 'e', 'n'], e: ['ne', null, 'se', 'hall'], se: ['e', null, null, 's'], s: ['hall', 'se', null, 'sw'], sw: ['w', 's', null, null], w: ['nw', 'hall', 'sw', null] };
export const DRAGS = { n: 'e', ne: 's', e: 'w', se: 'n' }; // these four wheels are chained to a second floor
export const DISCS_START = { n: 1, ne: 3, e: 2, se: 3, s: 3, sw: 2, w: 1 };
export const opens = (id, turn, side) => DISCS[id].includes((side - turn + 4) % 4);
const HALL_SIDE = { n: 0, e: 1, s: 2, w: 3 };
// For each floor, which of its line ends meet another line; and is every one met?
export function lineCheck(discs) {
  let loose = 0, door = false;
  for (const id of DISC_IDS) for (let s = 0; s < 4; s++) {
    if (!opens(id, discs[id], s)) { if (BESIDE[id][s] === 'hall' && HALL_LINES.includes(HALL_SIDE[id])) loose++; continue; }
    const o = BESIDE[id][s];
    if (o === 'nw') { door = true; continue; }
    if (o === null || (o === 'hall' ? !HALL_LINES.includes(HALL_SIDE[id]) : !opens(o, discs[o], (s + 2) % 4))) loose++;
  }
  return { loose, door, ok: loose === 0 && door };
}
// The floors the light has reached, starting from the hall
export function lightReaches(discs) {
  const lit = new Set(), todo = Object.keys(HALL_SIDE).filter((k) => HALL_LINES.includes(HALL_SIDE[k]) && opens(k, discs[k], (HALL_SIDE[k] + 2) % 4));
  while (todo.length) { const id = todo.pop(); if (lit.has(id)) continue; lit.add(id); for (let s = 0; s < 4; s++) { const o = BESIDE[id][s]; if (o && DISCS[o] && opens(id, discs[id], s) && opens(o, discs[o], (s + 2) % 4)) todo.push(o); } }
  return [...lit];
}
export const WHEELS = { n: [-1.9, 0, -7.0], ne: [7.0, 0, -8.6], e: [7.0, 0, -2.6], se: [8.6, 0, 7.0], s: [1.9, 0, 7.0], sw: [-7.0, 0, 8.6], w: [-7.0, 0, 2.6] };

// ---------- The flower roof: eight petals, eight ropes ----------
export const ROPES = [[3, 5.55, 's'], [5.55, 3, 'e'], [5.55, -3, 'e'], [3, -5.55, 'n'], [-3, -5.55, 'n'], [-5.55, -3, 'w'], [-5.55, 3, 'w'], [-3, 5.55, 's']].map(([x, z]) => [x, 0, z]);
// over[i] true: petal i lies on top of petal i + 1; false: the next one lies on top
export const OVER = [false, true, true, true, false, true, true, true];
export const pairOf = (rope) => rope % 4;
// A pair of petals can open once nothing that's still closed lies on either of them
export function pairFree(open, pair) { return [pair, pair + 4].every((i) => { const next = (i + 1) % 8, prev = (i + 7) % 8; return (OVER[i] || open[pairOf(next)]) && (!OVER[prev] || open[pairOf(prev)]); }); }
export const PULL_MS = 2000, ROOF_JAM_MS = 8000;

// ---------- The candle clock ----------
export const CANDLE_BALLS = 12, BALL_MIN = 8;
export const ballsLeft = (minutes) => Math.max(0, CANDLE_BALLS - Math.floor(minutes / BALL_MIN));
export const CLOCK = [4.75, 0, -4.95];
export const POSY = [-4.75, 0, 4.6];
export const LINUS_BED = [-14.3, 0, -13.2];
export const LINUS_HALL = [-4.2, 0, -4.2];
export const BOOKSTAND = [-5.1, 0, -5.1];

// ---------- Words ----------
// Things to read in the chambers. Whatever anyone has read is copied into the house book for all.
export const NOTES = {
  scrawl: { title: 'A child\'s drawing in blue glaze', at: [8.6, 1.5, -15.35], where: 'Kiln Court', text: 'THE GUEST CAME TO SEE US.\nIt was VERY big.\n\nLinus, age 8' },
  hazel: { title: 'An old patchwork quilt', at: [-15.35, 1.7, 1.1], where: 'Guest Room', text: 'I was eight when the Guest came to me.\nI was eighty-five when it came again. A small boy held my hand on the roof, and we waved.\nEveryone said it could not be the same star. We know what we know.\n\nHazel' },
  birthdays: { title: 'The birthday wall', at: [-15.35, 1.6, 12.6], where: 'Study', text: 'One tile for every birthday, ten to a row. Eight full rows and six more: 86.\nThe last one is still shiny. Under it, in chalk: "Room for one more, if the Guest is late."' },
  animals: { title: 'How the years are named', at: [-12.9, 1.6, 15.35], where: 'Study', text: 'In these hills the years have names. Twelve animals take turns, a year each: mouse, ox, leopard, hare, dragon, snake, horse, sheep, monkey, hen, dog, boar. Then the mouse again.\n\nFive colors take turns too, but each stays for TWO years: blue, blue, red, red, yellow, yellow, white, white, black, black. Then blue again.\n\nTonight is in the year of the RED MOUSE: the first of its two red years.' },
  goat: { title: 'Chalk on the garden wall', at: [15.35, 1.35, 13.6], where: 'Garden', text: 'POSY SAW IT FIRST.\nOVER THE GOAT SHED.\nIT HAS LONG HAIR.\nNOBODY BELIEVES ME EXCEPT THE GOAT.' },
};
export const BOOK = [
  { title: 'The house', text: 'This is the House of the Open Flower. I built it to be a book you walk through.\n\nNine rooms, three by three. Each one keeps one thing I learned. Put a room right and its star lights up, and the corner rooms beside it open.\n\nWhen seven stars are lit, stand on the star floor again. Then bring the light to the last room, where I keep my best blanket and my bad snoring.\n\nThe roof opens once, for one guest.\n\nLinus, tilemaker' },
  { title: 'The star floor', text: 'A good floor looks the same when you turn it. Some of its stars have gone out. Stand where they should be, everyone at once, and keep still for a breath.\n\nThe saying on the wall tells you which kind of turning it is. If there are more of you than gaps, whoever is left over can point.' },
  { title: 'The three rings', text: 'Three rings hang one inside the other. The gold one carries the silver one, and the silver one carries the copper one. So start from the outside.\n\nThe rings hold nine beads. Somebody looks through the sight; somebody else turns the handles. When every painted star has a bead on it, stop.' },
  { title: 'The broken panel', text: 'Nine tiles, and every edge carries half a shape. Two halves of the same shape make a whole one. The border counts too.\n\nR turns a tile. All nine fit in only one way. If some are missing from the shelf, ask who has been tidying.' },
  { title: 'The long argument', text: `Eight pieces of the old game who won't stop bickering. Seat them on the ten cushions so that nobody bothers anybody.\n\n${Object.values(MOVES).join('\n')}` },
  { title: 'The brass scribe', text: 'He draws one thin slice, a tenth of the plate, and the mirrors make the rest. Set his pegs, and he will draw whatever you tell him.\n\nThe pattern he has forgotten is on the big blue plate in the guest room.' },
  { title: 'Two shadows', text: 'Thirteen bricks, two lamps, two walls. Stack the bricks so that each lamp throws the shadow that is painted on its wall.\n\nThirteen is enough. It took me a week to believe it.' },
  { title: 'The six threads', text: 'Six white threads run along the top of the walls: from the six signs in the instrument room, round the kiln court, through the workshop and into the garden. They go over and under each other but never join.\n\nHang each sign\'s lamp on the hook where its thread ends.' },
  { title: 'The year wheels', text: 'My grandmother, me, and Posy. Set the wheels to the year each line asks for: a color and an animal. The house has all the birthdays you need, but not all in one room.' },
  { title: 'The turning floors', text: 'When the hall is satisfied, the brass wheels in the rooms come loose. Each one turns its own floor a quarter. Four of them are chained to a second floor as well, because I ran out of money for gears.\n\nJoin the lines so that light runs from the hall into every room and up to the last door, with no line left pointing at nothing.' },
  { title: 'The flower roof', text: 'Eight petals, eight ropes. Petals open in pairs, across from each other: pull the two ropes at the same time and hold.\n\nA petal can\'t open while another one lies on top of it. Look up: the gold edge is always on the upper one.' },
];
export const POSY_SAYS = {
  start: 'Posy, 8, whispers: "Great-grandpa fell asleep in the last room, and the house folded shut for the night. But the Guest is OUT there! It goes behind the hills when the candle\'s done. Stand on the dark stars, everyone at once!"',
  opened: '"It worked! Four doors! Every room you put right gets its star. I tidied a bit this morning, so if anything\'s missing... it isn\'t missing. It\'s tidy."',
  rings: '"All nine! Great-grandpa says the rings are the sky with the lid off."',
  tiles: '"The panel\'s whole again! I only hid them a LITTLE."',
  scribe: '"He remembers! Look at him go. He\'s two hundred springs and one very good arm."',
  peace: '"Nobody\'s arguing. I\'ve never heard it so quiet in there."',
  shadows: '"Two shadows from one pile! Now do a giraffe."',
  thread: '"The garden\'s all lit up. The goat likes it."',
  years: '"So Hazel saw it, and Great-grandpa saw it, and now me. It\'s OUR Guest. It takes a whole life to come back."',
  seven: '"Seven stars! Now the floor again. This time you have to turn it in your head."',
  wheels: '"Hear that clunk? The wheels are loose. Bring the light to Great-grandpa\'s door!"',
  light: 'The light runs along the floors, under the last door... and it slides up. Somebody in there is snoring.',
  awake: 'Linus opens one eye. "Hm? I was only resting my... what time is it? What NIGHT is it?" He\'s on his feet faster than anyone eighty-six should be. "The roof! Pull the ropes! Two and two, across from each other, and mind which petal\'s on top!"',
  low: 'The last ball drops from the candle clock. Posy: "The candle\'s done! It\'s nearly at the hills! Hurry, hurry, hurry!"',
  won: 'The last petals fold back, and there it is: a white star with its long hair blown out behind it.',
  end: '"There you are," says Linus to the sky. "You\'re late." Then he takes Posy\'s hand, the way Hazel took his, and the three of them wave.',
};
export const HINTS = [
  { id: 'floor1', name: 'The star floor', hints: ['Imagine folding the floor along the middle, from the north door to the south door. Every lit star on the left needs one on the right, just as far from the fold.', 'Go row by row. In each row, count tiles out from the middle column: if there\'s a star two to the left, there should be one two to the right.', 'The dark spots where people have to stand glow faintly now.'] },
  { id: 'rings', name: 'The three rings', hints: ['Gold first. The gold ring carries everything, so its three beads have to be on stars before the others can be right.', 'Then silver, which carries copper, then copper. From where the rings started, gold has to go 10 clicks back.', 'Turn the handles until they read gold 23, silver 4, copper 16.'] },
  { id: 'tiles', name: 'The broken panel', hints: ['The missing tiles are in the four open rooms and the hall: on a table, a bench, a seat, some bags, and under the clock.', 'Start in the top left corner: the border wants a drop above it and a sun to its left. Then the top right corner: a square above, a leaf to the right.', () => `Row by row, by the little number in each tile's corner: ${[0, 1, 2].map((r) => TILES_ANSWER.slice(r * 3, r * 3 + 3).map(([t]) => t + 1).join(', ')).join(' / ')}. Then only the turning is left.`] },
  { id: 'scribe', name: 'The brass scribe', hints: ['The pattern is on the big blue plate in the guest room. Look at the lines that leave the middle: are there any?', 'He needs six pegs. Cover all of the plate but one slice, from a straight-out line to the next slanting one, and look at only that.', () => `Pull pegs ${ROSETTE.map((i) => i + 1).join(', ')}, and no others.`] },
  { id: 'peace', name: 'The long argument', hints: ['The Chariots are the hardest to please: put each one where somebody quiet blocks its long view, or nobody\'s in line.', 'The King sits in a corner: the north one, on the hall side. One of the Chariots is right in the middle of the south edge.', () => `Row by row from the north, west to east: ${[0, 1, 2, 3, 4].map((r) => [0, 1, 2, 3, 4].map((c) => PEACE[r * 5 + c] ?? '-').join(' ')).join(' / ')}.`] },
  { id: 'shadows', name: 'Two shadows', hints: ['A stack throws a shadow on both walls. If a stack four high does the job for both walls at once, you save four bricks.', 'Every stack has to work twice: match each height in the north shadow with the same height in the east shadow, one stack for each column and each row.', 'Counting columns from the west and rows from the north: 2 bricks in column 4, row 1; 4 in column 3, row 2; 1 in column 2, row 3; 3 in column 1, row 4; 3 in column 5, row 5.'] },
  { id: 'thread', name: 'The six threads', hints: ['Send a person to each wall. The first follows a thread along the instrument room and shouts which place it leaves in, counted from the top. The next one takes it from there.', 'Follow the thread, not the direction: at a crossing it always goes straight on. There are four walls: instrument room, kiln court north, kiln court east, workshop.', () => `From the first hook (by the workshop) to the last: ${THREAD_ANSWER.map((s) => SIGN_NAME[s]).join(', ')}.`] },
  { id: 'years', name: 'The year wheels', hints: ['Linus is 86 tonight and was eight then. Hazel was eight at her first visit and eighty-five at the second. Posy is eight.', 'So Linus saw it 78 years ago, Hazel 77 years before that, and Posy was born 8 years ago. Twelve years back is the same animal; ten years back is the same color.', 'Hazel: white ox. Linus: yellow horse. Posy: yellow dragon.'] },
  { id: 'floor2', name: 'The star floor, again', hints: ['Pick a lit star near a corner and count: so many along, so many in. After the turn it should be so many along and so many in from the next corner.', 'For the quarter turn every star has three partners, one near each corner. For the half turn it has one, straight across the middle.', 'The dark spots where people have to stand glow faintly now.'] },
  { id: 'wheels', name: 'The turning floors', hints: ['Work out where each line has to go first. The hall\'s lines leave by the east and south doors. The garden\'s floor has one end; it can only point at the workshop.', 'The chained wheels: instrument room turns the workshop too, the kiln court turns the scribe\'s room, the workshop turns the guest room, the garden turns the instrument room. So do the instrument room, kiln court and garden first, and then put the rest right.', 'Garden first, until its own line points north. Then the instrument room (points east), then the workshop (north, south and hall), then the kiln court (west and south). The study, guest room and scribe\'s room have no chains: turn those last.'] },
  { id: 'wake', name: 'The last room', hints: ['The last door is open.', 'Somebody\'s asleep in there.', 'Press E on Linus. Gently.'] },
  { id: 'roof', name: 'The flower roof', hints: ['Look for a petal with a gold edge on both sides. Its partner is straight across.', 'After a pair opens, the petals beside it are freed on that side. It goes round in order.', () => `Two ropes at a time: ${roofOrder().map((q) => `the pair marked ${['I', 'II', 'III', 'IV'][q]}`).join(', then ')}.`] },
];
export const hintText = (id, level) => { const h = HINTS.find((x) => x.id === id).hints[level - 1]; return typeof h === 'function' ? h() : h; };
export function roofOrder() { const open = [false, false, false, false], out = []; while (out.length < 4) { const q = [0, 1, 2, 3].find((i) => !open[i] && pairFree(open, i)); if (q === undefined) return out; open[q] = true; out.push(q); } return out; }
