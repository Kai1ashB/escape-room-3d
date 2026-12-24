// Afterimage's facts: where everything is, how each game is shuffled, and all the words. Shared by the rules
// (host), the world and the client, so what you see is what's checked. Design: design/maps/24-afterimage.md.
// Meters; x east, y up, z south. The roof (y 0) and the tower's hall (y 0) face each other across a street;
// the works are on floor 60 (y 60) and the impound is on floor 88 (y 100), all in the same tower.

export function shuffle(rand, list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const seeded = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const mod = (a, n) => ((a % n) + n) % n;

// ---------- The beat ----------
// Everything in the city repeats every eight seconds: the lights, the traffic, and every afterimage
export const LOOP = 8000, BEATS = 8, SAMPLES = 40; // an afterimage remembers 40 places, one every 0.2 s
export const phaseOf = (now) => mod(now, LOOP); // ms into the loop
export const beatOf = (now) => Math.floor(phaseOf(now) / 1000);

// ---------- The places ----------
export const ROOF = { x0: -14, x1: 8, z0: -9, z1: 9 };
export const BAR = { x0: -14, x1: -7.2, z0: -9, z1: -2.4, h: 3, door: [-10.6, -9.2] }; // Moth Tea; its door is in the south wall
export const GAP = { x0: 8, x1: 20, z: 1.7 }; // the street, twelve meters of nothing
export const LEDGE = { x0: 20, x1: 24, z: 5 };
export const HALL = { x0: 24, x1: 52, z: 13, h: 9, door: 1.6 };
export const CAB1 = { x0: 52, x1: 56, z: 2, h: 3 }; // the glass elevator: its doors are on the west side
export const Y60 = 60, Y88 = 100;
export const HUB = { x0: 30, x1: 52, z: 3.5, h: 4.4 };
export const CONTROL = { x0: 41, x1: 52, z0: -14.4, z1: -3.7, h: 4.4 }; // traffic control
export const GATES_ROOM = { x0: 27.4, x1: 40.8, z0: -14.4, z1: -3.7, h: 4.4 }; // the turnstiles
export const FREIGHT = { x0: 37.6, x1: 52, z0: 3.7, z1: 14.4, h: 7.6, deck: 3.3, deckZ: 9.8 }; // the deck is the south half, up the stairs
export const LOUNGE = { x0: 27.4, x1: 37.4, z0: 3.7, z1: 11, h: 4.4 }; // where the robots recharge
export const CAB2 = { x0: 26, x1: 30, z: 2, h: 3 }; // the service elevator: its doors are on the east side
export const IMPOUND = { x0: 30, x1: 58, z: 14.4, h: 10 };
export const CURB = { x0: 58, x1: 61.5, z: 4 };
export const LANES = [[61.5, 71.5], [75, 85], [88.5, 98.5]]; // three lanes of traffic, and an island between them
export const FINISH = { x0: 98.5, x1: 107, z: 4 };
export const STRIPES = 2.2; // half as wide as the crosswalk
export const SPAWN = [[-4.6, -2.6], [-3.2, -1.4], [-4.8, -0.2], [-1.8, -2.8], [-2.2, 0.2], [-0.4, -1.4], [-3.4, -4.2], [0.8, -3]];

// Which part of the job somebody is in (pos is an eye position)
export function zoneOf(pos) {
  if (!pos) return 'roof';
  const [x, y] = pos;
  if (y > 90) return x > IMPOUND.x1 ? 'sky' : x < CAB2.x1 ? 'cab2-top' : 'impound';
  if (y > 45) return x > CAB1.x0 ? 'cab1-top' : x < CAB2.x1 ? 'cab2' : 'works';
  return x > CAB1.x0 ? 'cab1' : x > HALL.x0 ? 'hall' : x > LEDGE.x0 - 0.4 ? 'ledge' : 'roof';
}

// ---------- 1 · The street that says something ----------
export const SIGNS = [
  { word: 'SQUID', sells: 'fried, on a stick' }, { word: 'WIDE', sells: 'shoes for flat feet' }, { word: 'KIDS', sells: 'raincoats, small' }, { word: 'SQUARE', sells: 'pizza, by the corner' },
  { word: 'PUPS', sells: 'robot ones too' }, { word: 'KNOT', sells: 'pretzels' }, { word: 'DISK', sells: 'old music, repaired' }, { word: 'SPHERE', sells: 'marbles' },
];
export const LETTERS = [...new Set(SIGNS.map((s) => s.word).join(''))].sort(); // one breaker each, for the whole street
export const reading = (off) => SIGNS.map((s) => [...s.word].filter((c) => !off.includes(c)).join('')).filter(Boolean).join(' ');
export const SAYS = 'WE ARE NOT HERE';
export const TOWER_REPLIES = {
  'WE ARE HERE': 'THANK YOU FOR TELLING US. WE WILL WATCH YOU VERY CLOSELY.',
  'WE ARE NO HERE': 'THAT IS NOT A SENTENCE. WE ARE NOW LOOKING AT YOU OUT OF CONCERN.',
  '': 'THE STREET SAYS NOTHING. THAT IS EXACTLY WHAT SOMEBODY WOULD SAY.',
};

// ---------- 2 · The bridge ----------
// Fifteen plates on the roof. Two take turns (the first for beats 0 to 3, the second for 4 to 7), the rest want
// somebody on them all the time. A crew of n lights 2n - 1 of them, which takes 2n - 2 bodies.
export const PLATE = 0.72; // half as wide as a plate counts
export const plateAt = (i) => [-4.7 + (i % 5) * 2.35, 2.3 + Math.floor(i / 5) * 2.35];
export const platesFor = (n) => Math.max(2, 2 * n - 1);
export const plateLit = (i, phase) => (i === 0 ? phase < 4000 : i === 1 ? phase >= 4000 : true);
export const plateNeeded = (i, phase) => (i === 0 ? phase > 700 && phase < 3700 : i === 1 ? phase > 4700 && phase < 7700 : true); // a moment to step across
export const LEVERS = [[21.4, -3.4], [21.4, 3.4]];
export const STANDS_MS = 1200; // every plate, this long, before the bridge comes on

// ---------- 3 · The Hall of Eyes ----------
export const KINDS = {
  nosy: { name: 'NOSY', color: '#ff2e88', does: 'Looks at whatever is moving nearest to it.' },
  cross: { name: 'CROSS-EYED', color: '#b6ff3a', does: 'Looks at two things at once, so it sees the spot halfway between the two nearest things that move. With only one thing moving it gives up.' },
  hasty: { name: 'HASTY', color: '#ffd21f', does: 'Looks at whatever is moving fastest. It never looks at anything slow while something quicker is about.' },
  contrary: { name: 'CONTRARY', color: '#19e3ff', does: 'Looks exactly the OTHER way from whatever is moving nearest to it.' },
};
export const EYES = [
  { kind: 'nosy', at: [31.9, -3.9], console: [29.0, -8.0] },
  { kind: 'cross', at: [38, -7.2], console: [38, -11.2] },
  { kind: 'hasty', at: [44.1, -3.9], console: [47.0, -8.0] },
  { kind: 'contrary', at: [44.1, 3.9], console: [47.0, 8.0] },
  { kind: 'nosy', at: [38, 7.2], console: [38, 11.2] },
  { kind: 'contrary', at: [31.9, 3.9], console: [29.0, 8.0] },
];
export const SIGHT = 5.4, SPOT = 1.15, MOVING = 0.9; // meters it sees, how wide its spot is, meters a second that counts as moving
export const EYE_Y = 5.2;
export const eyesFor = (n) => Math.max(1, Math.min(n, EYES.length));
export const HOLD_MS = 8000; // every console held, for one whole loop
// Where one eye looks: bodies are { x, z, v } (v: meters a second)
export function gaze(eye, bodies) {
  const [ex, ez] = eye.at, seen = bodies.filter((b) => b.v >= MOVING).map((b) => ({ ...b, d: Math.hypot(b.x - ex, b.z - ez) })).filter((b) => b.d <= SIGHT).sort((a, b) => a.d - b.d);
  if (!seen.length || (eye.kind === 'cross' && seen.length < 2)) return { at: eye.console, home: true };
  if (eye.kind === 'nosy') return { at: [seen[0].x, seen[0].z] };
  if (eye.kind === 'cross') return { at: [(seen[0].x + seen[1].x) / 2, (seen[0].z + seen[1].z) / 2] };
  if (eye.kind === 'contrary') return { at: [2 * ex - seen[0].x, 2 * ez - seen[0].z] };
  const quick = seen.reduce((a, b) => (b.v > a.v + 0.25 ? b : a));
  return { at: [quick.x, quick.z] };
}
export const watched = (spots, k) => spots.some((s) => Math.hypot(s.at[0] - EYES[k].console[0], s.at[1] - EYES[k].console[1]) < SPOT + 0.55);

// ---------- 4 · The timetable ----------
// Six delivery drones on a grid of 5 x 4 crossings, each going round its own loop of eight, one crossing a second.
export const GRID = { w: 5, h: 4 };
const ROUTES = [[0, 5, 6, 7, 8, 3, 2, 1], [6, 11, 16, 17, 18, 13, 8, 7], [7, 8, 9, 14, 13, 18, 17, 12], [8, 13, 12, 17, 18, 19, 14, 9], [1, 2, 7, 12, 11, 10, 5, 6], [1, 6, 7, 8, 9, 4, 3, 2]], ON_TIME = [0, 0, 4, 6, 4, 0];
export const LINES = [
  { name: 'NOODLES', color: '#ffffff' }, { name: 'MAIL', color: '#ff2e88' }, { name: 'LAUNDRY', color: '#19e3ff' }, { name: 'FLOWERS', color: '#ffd21f' }, { name: 'BATTERIES', color: '#b6ff3a' }, { name: 'LOST SOCKS', color: '#a06bff' },
];
export const droneAt = (routes, dials, i, beat) => routes[i][mod(beat + dials[i], 8)];
// Everything that bumps in one loop: { beat, a, b, at, swap }
export function bumps(routes, dials) {
  const out = [];
  for (let t = 0; t < 8; t++) for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) {
    const p = droneAt(routes, dials, a, t), q = droneAt(routes, dials, b, t), p2 = droneAt(routes, dials, a, t + 1), q2 = droneAt(routes, dials, b, t + 1);
    if (p === q) out.push({ beat: t, a, b, at: p }); else if (p === q2 && p2 === q) out.push({ beat: t, a, b, at: p, swap: p2 });
  }
  return out;
}

// ---------- 5 · The freight lift ----------
export const CARGO = [
  { id: 'mouse', name: 'the wind-up mouse', a: 'a wind-up mouse' }, { id: 'skate', name: 'the roller skate', a: 'a roller skate' }, { id: 'duck', name: 'the rubber duck', a: 'a rubber duck' },
  { id: 'magnet', name: 'the big magnet', a: 'a very big magnet' }, { id: 'ball', name: 'the beach ball', a: 'a beach ball' }, { id: 'puppy', name: 'the robot puppy', a: 'a robot puppy' }, { id: 'horn', name: 'the trombone', a: 'a trombone' },
];
const MAG = 3, PUP = 5;
export const FEUDS = [[MAG, 0], [MAG, 1], [MAG, PUP], [MAG, 6], [PUP, 0], [PUP, 1], [PUP, 2], [PUP, 4]];
export const LIFT = { x: 44.8, z: 8.6, room: 2, ms: 2600 }; // the platform's middle, at the edge of the deck
export const feud = (set) => FEUDS.find(([a, b]) => set.includes(a) && set.includes(b)) ?? null;
export const cargoAt = (i, up) => [39.4 + (i % 4) * 1.15 + (i > 3 ? 0.55 : 0), up ? 11.6 + (i > 3 ? 1.35 : 0) : 5.0 + (i > 3 ? 1.35 : 0)];
// The fewest trips from here. where[i]: 0 down, 1 up; at: the lift's floor. Returns [[cargo...], ...] or null
export function liftPlan(where, at) {
  const N = CARGO.length, full = (1 << N) - 1, start = where.reduce((m, v, i) => m | (v === 1 ? 1 << i : 0), 0) * 2 + at, goal = full * 2 + 1, from = new Map([[start, null]]);
  const fine = (mask) => FEUDS.every(([a, b]) => !((mask >> a) & 1 && (mask >> b) & 1));
  let q = [start];
  while (q.length && !from.has(goal)) {
    const next = [];
    for (const s of q) {
      const side = s & 1, up = s >> 1, here = side ? up : full & ~up, loads = [[]];
      for (let i = 0; i < N; i++) if ((here >> i) & 1) { loads.push([i]); for (let j = i + 1; j < N; j++) if ((here >> j) & 1) loads.push([i, j]); }
      for (const load of loads) { const m = load.reduce((k, i) => k | (1 << i), 0); if (!fine(here & ~m)) continue; const to = (side ? up & ~m : up | m) * 2 + (1 - side); if (!from.has(to)) { from.set(to, [s, load]); next.push(to); } }
    }
    q = next;
  }
  if (!from.has(goal)) return null;
  const out = []; for (let s = goal; from.get(s); s = from.get(s)[0]) out.unshift(from.get(s)[1]);
  return out;
}

// ---------- 6 · The headcount ----------
export const NOOKS = ['ARCHIVE', 'BREAK ROOM', 'CLOSET', 'DEN'];
export const NOOK_COLORS = ['#ff2e88', '#19e3ff', '#ffd21f', '#b6ff3a'];
// Gate g joins nook g and nook g + 1 (going around). counts[g][way]: [how many leave the board, how many arrive], way 0 is g to g + 1
const COUNTS = { n: [1, 1], o: [2, 1], i: [1, 2], f: [1, 0] };
const HEADS = [{ gates: 'nn in oo if', start: [1, 1, 3, 3] }, { gates: 'fi in oo nn', start: [3, 1, 2, 2] }, { gates: 'nn oo nn fi', start: [1, 1, 3, 4] }, { gates: 'on fi on nn', start: [3, 3, 1, 1] }];
export const MOST = 12; // the board has no room for more
export const gateEnds = (g, way) => (way ? [(g + 1) % 4, g] : [g, (g + 1) % 4]);
export function headShuffle(rand) {
  const h = HEADS[Math.floor(rand() * HEADS.length)], turn = Math.floor(rand() * 4), flip = rand() < 0.5, counts = Array(4), start = Array(4), src = h.gates.split(' ').map((s) => [...s].map((c) => COUNTS[c]));
  for (let r = 0; r < 4; r++) start[mod(flip ? turn - r : turn + r, 4)] = h.start[r];
  for (let g = 0; g < 4; g++) { const to = mod(flip ? turn - g - 1 : turn + g, 4); counts[to] = flip ? [src[g][1], src[g][0]] : src[g]; }
  return { counts, start };
}
export function pass(heads, counts, g, way) { // the board after somebody walks through, or null: the gate stays shut
  const [a, b] = gateEnds(g, way), [out, into] = counts[g][way];
  if (heads[a] < out || heads[b] + into > MOST) return null;
  const next = [...heads]; next[a] -= out; next[b] += into;
  return next;
}
export function headPlan(heads, counts) { // the fewest walks to an empty board: [[gate, way], ...]
  const key = (s) => s.join(), from = new Map([[key(heads), null]]);
  let q = [heads];
  while (q.length && !from.has('0,0,0,0')) {
    const next = [];
    for (const s of q) for (let g = 0; g < 4; g++) for (let w = 0; w < 2; w++) { const t = pass(s, counts, g, w); if (t && !from.has(key(t))) { from.set(key(t), [key(s), [g, w]]); next.push(t); } }
    q = next;
  }
  if (!from.has('0,0,0,0')) return null;
  const out = []; for (let s = '0,0,0,0'; from.get(s); s = from.get(s)[0]) out.unshift(from.get(s)[1]);
  return out;
}
// The four nooks sit in a square with a passage all round: 0 northwest, 1 northeast, 2 southeast, 3 southwest
export const NOOK_MID = [34.1, -9.05], NOOK_HALF = [4.8, 3.75];
export const gatePlace = (g) => [[NOOK_MID[0], NOOK_MID[1] - 1.95], [NOOK_MID[0] + 2.5, NOOK_MID[1]], [NOOK_MID[0], NOOK_MID[1] + 1.95], [NOOK_MID[0] - 2.5, NOOK_MID[1]]][g]; // 0 and 2 are walked east-west, 1 and 3 north-south
export const nookAt = (x, z) => { const dx = x - NOOK_MID[0], dz = z - NOOK_MID[1]; if (Math.abs(dx) > NOOK_HALF[0] || Math.abs(dz) > NOOK_HALF[1]) return -1; return dz < 0 ? (dx < 0 ? 0 : 1) : dx > 0 ? 2 : 3; };

// ---------- 7 · Prove you're a robot ----------
export const ROUNDS = 3;
export const boothAt = (i) => [[32.4, 39.4, 43.2, 49.8][i >> 1], i % 2 ? 3.12 : -3.12]; // along both walls of the hub, the first ones by the service elevator
export const roundMs = (n, round) => (6 + n * [12, 10, 8][round]) * 1000;
const reversed = (v) => Number([...String(v)].reverse().join(''));
export const OPS = {
  add: { text: (a) => `ADD ${a}`, run: (v, a) => v + a }, sub: { text: (a) => `TAKE AWAY ${a}`, run: (v, a) => v - a }, times: { text: (a) => `MULTIPLY BY ${a}`, run: (v, a) => v * a },
  flip: { text: () => 'WRITE IT BACKWARD', run: reversed }, from: { text: (a) => `TAKE IT AWAY FROM ${a}`, run: (v, a) => a - v }, digits: { text: () => 'ADD UP ITS DIGITS', run: (v) => [...String(v)].reduce((s, c) => s + Number(c), 0) },
};
export function robotRound(rand, n, round) {
  const ri = (a, b) => a + Math.floor(rand() * (b - a + 1)), start = ri(12, 48), steps = [];
  let v = start, last = null;
  for (let i = 0; i < n; i++) {
    const can = [];
    if (last !== 'add' && v < 400) can.push(['add', ri(6, 19 + round * 15)]);
    if (last !== 'sub' && v > 30) can.push(['sub', ri(6, Math.min(v - 11, 19 + round * 12))]);
    if (v <= 60 && last !== 'times') can.push(['times', 2], ['times', v <= 33 && round ? 3 : 2]);
    if (round && v > 11 && v % 10 && reversed(v) !== v && last !== 'flip') can.push(['flip', 0], ['flip', 0]);
    if (round && v < 100 && last !== 'from') can.push(['from', 100]);
    if (round === 2 && v > 99) can.push(['digits', 0]);
    const [op, a] = can[Math.floor(rand() * can.length)] ?? ['add', 11];
    v = OPS[op].run(v, a); last = op; steps.push({ op, a, is: v });
  }
  return { start, steps };
}

// ---------- 8 · The dance ----------
export const RING = 16, RING_R = 5, MIDDLE = [44, 0];
export const ringAt = (i) => { const a = (i / RING) * Math.PI * 2; return [MIDDLE[0] + Math.sin(a) * RING_R, MIDDLE[1] - Math.cos(a) * RING_R]; };
export const dancersFor = (n) => (n <= 4 ? 2 * n : n + 4); // how many bodies it takes
export const SLACK = 2; // this many lights may be missed
// Lights for w bodies: each follows a path of its own round the ring, at most one plate a beat, and loops.
// Returns lit[beat] = [plates]. On beats 0 and 4 every body has a light; on the others some of them go out.
const danced = new Map();
export function danceFor(seed, w) {
  const id = `${seed}|${w}`;
  if (danced.has(id)) return danced.get(id).lit;
  const rand = seeded(seed + w * 977 + 1), ri = (n) => Math.floor(rand() * n);
  let paths = null;
  for (let go = 0; go < 4000 && !paths; go++) {
    const homes = shuffle(rand, [...Array(RING).keys()]).slice(0, w), taken = Array.from({ length: 8 }, () => new Set()), out = [];
    for (const h of homes) {
      let path = null;
      for (let k = 0; k < 60 && !path; k++) {
        const swing = 1 + ri(3), dir = rand() < 0.5 ? 1 : -1, go1 = ri(4), p = [], still = rand() < 0.25;
        for (let b = 0; b < 8; b++) { const u = mod(b - go1, 8), away = still ? 0 : Math.min(swing, u <= 4 ? u : 8 - u); p.push(mod(h + dir * away, RING)); }
        if (p.every((v, b) => !taken[b].has(v) && !(out.some((o) => o[b] === p[(b + 1) % 8] && o[(b + 1) % 8] === v)))) path = p;
      }
      if (!path) break;
      path.forEach((v, b) => taken[b].add(v)); out.push(path);
    }
    if (out.length === w) paths = out;
  }
  paths ??= Array.from({ length: w }, (_, i) => Array(8).fill(i % RING));
  const lit = Array.from({ length: 8 }, (_, b) => paths.filter(() => b % 4 === 0 || rand() < 0.72).map((p) => p[b]).sort((a, c) => a - c));
  danced.set(id, { lit, paths });
  return lit;
}
export const dancePaths = (seed, w) => { danceFor(seed, w); return danced.get(`${seed}|${w}`).paths; };
export const lightsIn = (lit) => lit.reduce((s, l) => s + l.length, 0);
export const NEAR_RING = 0.85; // this close to the middle of a plate counts
export const inBeat = (phase) => { const f = (phase % 1000) / 1000; return f >= 0.15; }; // the first moment of a beat is for getting there

// ---------- 9 · Hot hands ----------
export const LINK = { need: 72000, hot: 9000, back: 3, penalty: 8000, bell: 8000, gap: 1500 }; // ms; back: how much faster it slips than it grows
export const coolMs = (n) => LINK.hot * Math.max(1, n - 1) * 0.8; // from red hot to cold
export const hotMs = (n) => (n > 1 ? LINK.hot : Infinity); // (somebody left all alone gets a cold one)
export const HANDLES = [[44, -1.75], [44, 1.75]];
export const BELLS = [[32.4, -11.8], [32.4, 11.8], [55.4, -11.8], [55.4, 11.8]];
export const bellsFor = (n) => (n >= 6 ? 2 : n > 1 ? 1 : 0);

// ---------- 10 · The crosswalk ----------
export const WALK_MS = 15000, LOOK_MS = 9000; // how long he holds the traffic; how long your looking counts
export const curbAt = (k) => (k === 0 ? [CURB.x0 - 6, LANES[0][0]] : k < 3 ? [LANES[k - 1][1], LANES[k][0]] : [FINISH.x0, FINISH.x1]); // the ground before lane k
export const onCurb = (pos, k) => { const [a, b] = curbAt(k); return Boolean(pos) && pos[1] > Y88 && pos[0] > a - 0.2 && pos[0] < b + 0.25; };
export const LOOKS = ['left', 'right', 'left'];

// ---------- The time ----------
export const JOB_MINUTES = 75; // from 10:45 PM to midnight
export const clockAt = (mins) => { const m = 22 * 60 + 45 + Math.floor(Math.max(0, mins)), h = Math.floor(m / 60) % 24; return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`; };

// ---------- One game ----------
export function shuffleGame(rand = Math.random) {
  const ri = (n) => Math.floor(rand() * n);
  const turns = [0, ...Array.from({ length: 5 }, () => ri(8))], routes = ROUTES.map((r, i) => r.map((_, t) => r[(t + turns[i]) % 8])), onTime = ON_TIME.map((o, i) => mod(o - turns[i], 8));
  let dials;
  do dials = [0, ...Array.from({ length: 5 }, () => ri(8))]; while (bumps(routes, dials).length < 4);
  return { routes, onTime, dials, heads: headShuffle(rand), dance: 1 + ri(1e6) };
}

// ---------- The words ----------
export const NOTES = {
  job: { title: 'The job', where: 'on the counter at Moth Tea', text: 'THE JOB, by Nana Volt\n\nWHO: Amble. Crossing guard, Ninth and Halide, 31 years. Seven feet of tin with a glove on. He walked every one of you to school.\n\nWHERE: The tower across the street. Floor 88, the impound. Smooth Traffic took him on Tuesday for "unlicensed kindness". (He stopped four lanes for a duck.)\n\nWHEN: They wipe him at MIDNIGHT. Factory settings. He won\'t know a duck from a truck.\n\nHOW:\n1. Get the tower to stop looking at us.\n2. Get across.\n3. Up, up, and get him.\n4. Walk him home. He won\'t run. Don\'t even ask.\n\nNobody gets hurt, nobody breaks anything, and everybody has soup after.' },
  rig: { title: 'Your afterimage', where: 'taped up by the plates', text: 'EVERYBODY: YOU\'RE WEARING ONE. READ THIS.\n\nPress F. For EIGHT SECONDS the coat remembers what you do. Then it does it again, all by itself, over and over: your afterimage.\n\n- It has weight. Plates can feel it.\n- Things that watch will watch it.\n- It has no hands. It can\'t press, pull, or hold.\n- It keeps the city\'s beat. Eight seconds, round and round. What you did on beat 3, it does on beat 3.\n- You each get ONE. F again makes a new one. Q lets it go.\n\nIf you\'re fast, you leave something behind you.\nIf you\'re good, you leave it there on purpose.\n\n- Nana' },
  tower: { title: 'About that tower', where: 'on the wall at Moth Tea', text: 'WHAT I KNOW ABOUT THE TOWER, by Nana Volt, who has watched it for 40 years\n\nIt has one big eye, and the eye can read. It reads every sign on this street, all day long, and it BELIEVES THEM.\n\nWhen the cafe put up "SOUP\'S UP" it sent an elevator engineer.\n\nIt can\'t see faces in the rain. It only knows somebody\'s here because the signs are on and the street looks busy.\n\nSo don\'t hide from it. TELL it something.' },
  breakers: { title: 'The street\'s breakers', where: 'inside the breaker box', text: 'HALIDE STREET, SIGNS\n\nONE BREAKER PER LETTER. NOT per shop. Per LETTER.\nSwitch off the O, and there isn\'t an O lit on the whole street.\n(Your uncle Gene wired it. Don\'t get me started.)\n\nEight signs. When the street says what you want it to say, pull the big handle to make the tower look.\n\nA sign with no letters left just looks closed. That\'s fine. Half this street is closed.' },
  doorman: { title: 'Care of the Eyes', where: 'on the desk in the hall', text: 'SMOOTH TOWER · HALL OF EYES · FOR THE DOORMAN\n\nEach eye guards ONE console. With nothing to look at, it looks at its console, and a console that\'s being looked at won\'t work.\n\nThe eyes only see things that MOVE. Stand still, and you\'re furniture.\n\nNOSY (pink) looks at whatever is moving nearest to it.\nHASTY (yellow) looks at whatever is moving fastest.\nCONTRARY (blue) looks exactly the other way from whatever is moving nearest to it.\nCROSS-EYED (green) looks halfway between the two nearest things that move. With only one, it gives up and goes home.\n\nThe elevator opens when every console is held down for eight seconds, all together. That can\'t happen by accident.' },
  timetable: { title: 'The night timetable', where: 'on the wall at traffic control', text: 'SMOOTH TRAFFIC · NIGHT DELIVERIES\n\nSix drones. Each flies around its own loop of eight crossings, one crossing a second, forever.\n\nEach line has a DIAL, 0 to 7: how many seconds early it sets off.\n\nTwo drones may never be at the same crossing at the same second. They may not swap places along one street either.\n\nNOODLES leave on time. NOODLES are always on time. That dial is glued.\n\nIf nothing bumps for a whole loop, the board turns green and the works give up their first lock.' },
  lift: { title: 'Freight: the rules', where: 'by the freight lift', text: 'SEVEN THINGS GO UP TO THE DECK. ALL SEVEN.\n\n- The lift takes two at most. It also goes empty.\n- The lift has a LAMP. While the lamp is on a floor, everything on that floor behaves.\n- When the lift leaves a floor, that floor goes dark. In the dark:\n   THE MAGNET grabs anything made of metal.\n   THE PUPPY chases anything that rolls, squeaks or bounces. And he does love the magnet. (He\'s made of tin.)\n- If two of them start something, everything goes back to where it was, and the lift sulks.\n\nSomebody down here, somebody up there. Good luck.' },
  count: { title: 'Service report', where: 'by the turnstiles', text: 'SMOOTH TOWER · HEADCOUNT, FLOOR 60\n\nThe board shows how many people the tower BELIEVES are in each nook. There\'s nobody there. We\'ve looked.\n\nThe number only changes when somebody walks through one of the four GATES. The open archways on the outside don\'t count anybody.\n\nThe gates are old. Some count a person twice on the way out, or twice on the way in. One forgets people altogether. Each does the same wrong thing every time, but it can be different going the OTHER way.\n\nA gate stays shut if it thinks there aren\'t enough people to let out.\n\nIf the board ever read 0 0 0 0, the floor would go to night mode and unlock. It never has.\n\n(The red button puts it back to tonight\'s numbers.)' },
  robots: { title: 'Machines only', where: 'by the service elevator', text: 'SERVICE ELEVATOR: MACHINES ONLY\n\nPROVE YOU ARE A ROBOT.\n\nOne of you at each lit booth. The first booth shows a number. Each booth does ONE thing to it and passes it on to the next. Say it out loud, robots do.\n\nType what YOU get. You can only see your own booth.\n\nThree rounds, each quicker than the last. A human would need much longer.' },
  tag: { title: 'Impound tag 88-0417', where: 'by the ring', text: 'ITEM: One (1) crossing guard, large\nTAKEN FROM: Ninth and Halide\nREASON: Unlicensed kindness. Held up 212 cars for a duck. The duck was in no hurry.\nTO BE WIPED: Midnight\n\nTHE GLASS opens for the RING. Sixteen plates; the lit ones want somebody on them, beat by beat, for one whole loop. It was designed for a crew of trained dancers, so nobody could ever do it.\n\nTHE LINK wakes him up. 72 seconds, and somebody\'s hand on a handle the whole time. The handles get HOT.' },
  rules: { title: 'How to cross a street', where: 'on Amble\'s back', text: 'HOW TO CROSS A STREET\nby Amble\n\n1. STOP at the curb. Everybody.\n2. Look LEFT.\n3. Look RIGHT.\n4. Look LEFT again. (It may have changed.)\n5. When I put my hand up, WALK. We do not run.\n6. Nobody crosses alone.\n\nIt works on every street. I have tried it on every street.' },
};
export const NOTE_IDS = Object.keys(NOTES);

export const SAY = {
  start: 'Nana Volt, in your ear: "Everybody hear me? Good. That tower has our Amble on the 88th floor, and at midnight they wipe him clean. Read my notes in the bar. And be nice to the rain, it\'s warm."',
  signs: 'The tower\'s eye reads the street, twice, and closes. Nana: "It BELIEVED you! Ha! The plates are live. Get yourselves a bridge."',
  bridge: 'The bridge locks. Nana: "I walked that street for sixty years, and I never once walked OVER it. Go on. In you go. Politely."',
  hall: 'All the eyes close at once. The elevator opens. Nana: "Is that the glass one? Oh, you\'ll like the glass one."',
  works: 'Nana: "Floor 60. Three locks on the way up, and three rooms to undo them in. Split up. You\'ll never do it in a bunch."',
  table: 'The board turns green. Not one bump. Somewhere in the city, somebody\'s noodles arrive exactly on time.',
  lift: 'Everything\'s up, and nobody is stuck to anybody. The freight lock lets go.',
  count: '0 0 0 0. The tower counts its people, finds none, and turns down the lights to save money.',
  locks: 'Three locks, all open. The service elevator would like a word: it only takes MACHINES.',
  robot: '"WELCOME, FELLOW MACHINES." Nana: "I heard that. I\'m telling everybody."',
  impound: 'Nana: "Is he there? Is he all right? Has he got his GLOVE?"',
  dance: 'The glass goes up like a curtain. Nana: "Now wake him. Somebody\'s hand on that link, the whole time. Swap before it bites!"',
  link: 'Amble\'s eyes come on, one at a time. "Good evening. Is it still my shift?"',
  first: 'Amble: "We are leaving? Then we shall do it PROPERLY. Stop at the curb, please. Everybody."',
  lane: ['Amble: "Very good. Next curb. Left, right, and left again, please."', 'Amble: "Beautifully done. One more. Nobody runs."', 'Amble: "And that is how it\'s done."'],
  won: 'Eleven thousand cars, and every one of them waiting. Nana: "The soup\'s hot. Bring everybody."',
  half: 'Nana: "Halfway to midnight. I\'m not worried. I\'m stirring."',
  late: 'Nana: "Ten minutes. The tower\'s warming up the eraser. Quick as you like!"',
  midnight: 'Midnight. The tower asks Amble if he\'s sure he wants to be wiped. He says no, thank you. It asks again. He says no, thank you. He can do this all night.',
};

export const HINTS = [
  { id: 'signs', name: 'The signs' }, { id: 'bridge', name: 'The bridge' }, { id: 'hall', name: 'The Hall of Eyes' }, { id: 'table', name: 'The timetable' }, { id: 'lift', name: 'The freight lift' },
  { id: 'count', name: 'The headcount' }, { id: 'robot', name: 'The robot test' }, { id: 'dance', name: 'The ring' }, { id: 'link', name: 'The link' }, { id: 'cross', name: 'The way home' },
];
export function hintText(p, id, level, n = 4) {
  const g = p.game, k = level - 1, names = (list) => (list.length ? list.map((i) => CARGO[i].name).join(' and ') : 'nothing at all');
  switch (id) {
    case 'signs': return ['It believes what it reads. So what would you like it to believe about the people on this roof? Eight signs make one short sentence, left to right, top to bottom, and some of them go out completely.', 'Four words. Four signs go dark, and four keep a word. The last sign is SPHERE, and there\'s a whole word hiding in it.', 'WE ARE NOT HERE. Switch off D, I, K, P, Q, S and U. Then pull the handle.'][k];
    case 'bridge': return ['There aren\'t enough of you. But there are twice as many of you as you think: press F, stand on a plate for eight seconds, and walk off.', 'Two of the plates take turns, four seconds each. One afterimage can do both, if you walk across from one to the other in time with the lights.', `You light ${platesFor(n)} plates. Everybody leaves an afterimage on one (somebody\'s walks between the two blinking ones). The rest of the plates want real feet: all of you but two. Those two run across and hold the two levers together.`][k];
    case 'hall': return ['An eye can\'t guard its console while it\'s looking at something else. It only sees what moves, and an afterimage never gets tired of moving.', 'Everybody records an afterimage walking around in a small circle near an eye. Then everybody finds a console, stands perfectly still, and holds it. Mind the kinds: the CONTRARY one has to be tricked from the wrong side.', 'NOSY: a small circle right beside it. HASTY: the same, at a run. CONTRARY: circle on ITS console\'s side, so it looks away into the room. CROSS-EYED needs two walkers in sight, so let its neighbors\' circles lean over toward it. Nobody else moves!'][k];
    case 'table': return ['Don\'t turn everything at once. Leave NOODLES alone, find the dials that let two lines live together, and write them down.', 'Watch one crossing at a time. If one drone gets there on beat 3 and the other on beat 5, those two dials may be anything but two apart.', `MAIL ${g.onTime[1]}, LAUNDRY ${g.onTime[2]}, FLOWERS ${g.onTime[3]}, BATTERIES ${g.onTime[4]}, LOST SOCKS ${g.onTime[5]}. Noodles, as ever, on 0.`][k];
    case 'lift': {
      const plan = liftPlan(p.cargo, p.lift.at);
      return ['Only two of them ever start anything: the magnet and the puppy. Everything else gets along in the dark. So who can never be left behind?', 'It\'s all right to bring something back DOWN. You\'ll have to, more than once. Eleven trips is the fewest there are.', !plan?.length ? 'It\'s done!' : `From here: ${plan.length} more trip${plan.length > 1 ? 's' : ''}. Next, going ${p.lift.at ? 'down' : 'up'}: ${names(plan[0])}.${plan[1] ? ` After that, going ${p.lift.at ? 'up' : 'down'}: ${names(plan[1])}.` : ''}`][k];
    }
    case 'count': {
      const plan = headPlan(p.heads, g.heads.counts), way = ([gate, w]) => { const [a, b] = gateEnds(gate, w); return `${NOOKS[a]} to ${NOOKS[b]}`; };
      return ['First find out what each gate really does, both ways. One walk each. The notebook (B) keeps score. Then press the red button and start thinking.', 'Somewhere, people vanish: a gate that counts two out and one in, or forgets somebody altogether. Take everybody through there. And only ONE of you walks at a time.', !plan?.length ? 'The board is empty already!' : `From here, ${plan.length} walk${plan.length > 1 ? 's' : ''}. Next: ${plan.slice(0, 3).map(way).join(', then ')}.`][k];
    }
    case 'robot': return ['One booth each, and SAY your answer. Don\'t wait to be asked: robots don\'t.', 'Everybody reads what their booth does out loud BEFORE you start. Then the first one can go.', 'Round by round: type the number you heard after doing your one thing to it. If you mistype, the round starts over with new numbers, so slow is smooth.'][k];
    case 'dance': return [`There are ${dancersFor(n)} lights at the busiest moment, so it takes ${dancersFor(n)} bodies. You have ${n}, and ${n} afterimages.`, 'Pick one light each and follow it for a whole loop. If it goes out, keep walking the way it was going (or wait, if it was waiting): it comes back. Record THAT.', `Record ${n} of the lights with F, all at once. Then each of you takes one of the lights that are left, and walks it for real. Two misses are allowed.`][k];
    case 'link': return ['Two handles, so nobody has to let go before somebody else has hold.', 'Count out loud. Hold for eight seconds, not ten, and call the next name while you still have hold. Whoever just let go takes the next bell.', `Go round in order: ${n} of you, eight seconds each. By the time it's your turn again your hands are cold. Everybody who isn't holding stands near a corner, for the bells.`][k];
    case 'cross': return ['He told you how. It\'s written on his back, too.', 'Everybody up to the edge of the curb. Then really LOOK: turn left, turn right, turn left again. All of you.', 'At each curb, every one of you: face left up the street, face right, face left again, within a few seconds. Then he puts his hand up, and you all walk across. Don\'t dawdle, and don\'t run.'][k];
    default: return '';
  }
}
