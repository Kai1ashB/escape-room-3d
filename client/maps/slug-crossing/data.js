// Slug Crossing (map 20): the lay of the land, the nine jobs and how each game shuffles them, and all
// the words. Pure data and math, no DOM or Three.js. x is east, z is south, y is up, all in meters.
// The story and the puzzles are explained in design/maps/20-slug-crossing.md.

// ---------- The land ----------
export const LAND = { x0: -48, x1: 50, z0: -34, z1: 34 }; // where you can walk; the forest goes on past it
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const bump = (x, z, cx, cz, r) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (2 * r * r));
// The creek comes in at the north and leaves at the south
const BANKS = [[-60, 6], [-36, 7], [-22, 6], [-8, 9.5], [0, 7.5], [6, 4], [14, 7], [24, 9], [36, 8], [60, 10]];
export function creekX(z) {
  let i = 0; while (i < BANKS.length - 2 && z > BANKS[i + 1][0]) i++;
  return mix(BANKS[i][1], BANKS[i + 1][1], smooth(BANKS[i][0], BANKS[i + 1][0], z));
}
export const CREEK = { half: 1.35, water: 0.5, bed: 0.2 };
export const BASE = 2.2, TERRACE = 4.7, BLUFF_Z = -20.6, TUNNEL_X = 22;
export const MARSH = { x0: 29.2, x1: 47.5, z0: 4.5, z1: 18, bed: 0.7, water: 1.35 };
export const WALK = { x: 30, z: 11.2, len: 12, lane: 0.8, y: 2.2 }; // the boardwalk: two lanes, 12 m to cover
export const ISLAND = [44, 11.2];
const flatten = (h, x, z, cx, cz, r, to) => mix(to, h, smooth(r, r + 2.5, Math.hypot(x - cx, z - cz)));

export const HILLS = { sugarloaf: [-31, -18], broadback: [-9, -19], dish: [-34, 6], flat: [-13, 23], elbow: [1.2, 6] };
export function groundAt(x, z) {
  const d = x - creekX(z);
  let h = BASE + 0.16 * Math.sin(x * 0.23 + z * 0.11) + 0.12 * Math.sin(z * 0.31 - x * 0.07);
  if (d < 0) { // the west side: two hills, the saddle between them, a hollow
    h += 6.6 * bump(x, z, -31, -18, 5) + 4.1 * bump(x, z, -9, -19, 6.6) + 1.3 * bump(x, z, -20.5, -19, 5) - 1.7 * bump(x, z, -34, 6, 3.4);
    h = mix(h, BASE, smooth(9, 6, Math.hypot(x + 13, z - 23)));
    h = mix(mix(CREEK.bed, BASE, smooth(-CREEK.half, -5, d)), h, smooth(-3, -7, d));
  } else {
    // the terrace in the north, up a rock bluff; the hollow tree has a ramp through it
    const ramp = Math.abs(x - TUNNEL_X) < 1.9 ? smooth(-17.6, -24.6, z) : z < BLUFF_Z ? 1 : 0;
    h = mix(h, TERRACE + (h - BASE) * 0.4, ramp);
    if (z < -23) h = mix(h, TERRACE, smooth(-23, -24, z));
    h = flatten(h, x, z, 23.5, 11, 4.2, BASE); // the mud
    const mx = Math.min(x - MARSH.x0, MARSH.x1 - x), mz = Math.min(z - MARSH.z0, MARSH.z1 - z), m = Math.min(mx, mz);
    h = mix(h, BASE - 0.02, smooth(-3, -0.4, m));
    h = mix(h, MARSH.bed, smooth(0.1, 0.8, m));
    if (Math.hypot(x - ISLAND[0], z - ISLAND[1]) < 6) h = Math.max(h, mix(BASE - 0.02, MARSH.bed, smooth(2.1, 3.1, Math.hypot(x - ISLAND[0], z - ISLAND[1]))));
    h = d < CREEK.half + 0.25 ? CREEK.bed : mix(BASE, h, smooth(CREEK.half + 0.25, 5, d));
    if (z < BLUFF_Z && d >= CREEK.half + 0.25 && d < 5) h = TERRACE;
  }
  if (x < LAND.x0 + 1) h += 1.6 * smooth(LAND.x0 + 1, LAND.x0 - 9, x);
  if (z > LAND.z1 - 1 && Math.abs(d) > 4) h += 1.4 * smooth(LAND.z1 - 1, LAND.z1 + 9, z);
  return h;
}
export const onGround = (x, z, up = 0) => [x, groundAt(x, z) + up, z];

// ---------- Places ----------
export const KIOSK = [-35.5, 0, 20], SPAWN = [-39.5, 24.5];
export const POSTS = [[-22, 9], [-20, -7], [-5, 13]].map(([x, z], i) => ({ id: i, at: [x, 0, z] }));
export const BRIDGE = { z: 6, half: 1, x0: -1.4, x1: 7.4, y: 2.24, gate: -0.6 };
export const MUD = { at: [23.5, 0, 11], w: 6.4, d: 4.4 }, REGISTER = [19.4, 0, 14.2];
export const LOG = { x0: 20.6, x1: 36, z: -13, r: 1.25 }, CORES = [19, 0, -10.6];
export const GLEN = [24, 25], RACK = [17.6, 0, 22.4];
export const PLANK_PILE = [27.4, 0, 14.2];
export const DOOR = [TUNNEL_X, 0, -18.2];
export const ROPE_RACK = { at: [16, 0, -30.4], step: 1.25 };
export const TILLY = [37.4, -27.4], TILLY_R = 2.1;
export const DECK_Y = 13.6;
export const STAIR = { r: 3.3, n: 30, a0: 9.2, da: 0.22, w: 1.3 };
export const stepAt = (i) => { const a = STAIR.a0 - STAIR.da * i; return { a, x: TILLY[0] + Math.cos(a) * STAIR.r, z: TILLY[1] + Math.sin(a) * STAIR.r, y: TERRACE + ((DECK_Y - TERRACE) * (i + 1)) / (STAIR.n + 1) }; };
// the canopy walk: four decks and three hanging bridges (all square to the compass)
export const DECKS = [{ x0: 33.4, x1: 41.4, z0: -24.9, z1: -21.6 }, { x0: 33.6, x1: 40.4, z0: -7.4, z1: -1.6 }, { x0: 13.2, x1: 19.6, z0: -7, z1: -2 }, { x0: -4.6, x1: 0.6, z0: -7.2, z1: -1.8 }];
export const SPANS = [{ axis: 'z', at: 36.2, a: -21.6, b: -7.4 }, { axis: 'x', at: -4.5, a: 19.6, b: 33.6 }, { axis: 'x', at: -4.5, a: 0.6, b: 13.2 }];
export const DECK_TREES = [[38.4, -4.5, 1.25], [16.4, -8.6, 1.3], [-2.2, -8.8, 1.35]];
export const TOP_LOCK = [13.7, DECK_Y, -5.75], BANNER_ROPE = [-3.7, DECK_Y, -2.6];
export const NEAR = 3;

// ---------- 1. The trailhead board: which trail has which ups and downs? ----------
// Each trail runs from its dot to its arrow. The five strips are drawn from the real ground.
export const TRAILS = [
  { id: 'loaf', name: 'Sugarloaf Trail', color: '#d9542b', pts: [[-40, 14], [-38, 0], [-33, -9], [-31, -18], [-22, -8], [-16, 4]] },
  { id: 'tops', name: 'Two Tops Trail', color: '#2f6f9f', pts: [[-42, -20], [-31, -18], [-20, -20], [-9, -19], [-3, -11], [-2, -2]] },
  { id: 'dish', name: 'Dish Trail', color: '#8a4fa0', pts: [[-28, 24], [-31, 14], [-34, 6], [-36, -2], [-31, -5], [-24, 0]] },
  { id: 'creek', name: 'Creekside Trail', color: '#1f7a55', pts: [[-26, 29], [-14, 25], [-4, 19], [4.6, 13], [-2, 0], [-12, -2]] },
];
export function profile(pts, n = 60) { // [height] at even steps along the trail
  const seg = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1])), all = seg.reduce((a, b) => a + b, 0);
  return Array.from({ length: n + 1 }, (_, k) => { let d = (all * k) / n, i = 0; while (i < seg.length - 1 && d > seg[i]) d -= seg[i++]; const t = d / seg[i]; return groundAt(mix(pts[i][0], pts[i + 1][0], t), mix(pts[i][1], pts[i + 1][1], t)); });
}
// strip 4 belongs to nobody: it's Two Tops, walked the wrong way round
export const STRIPS = [...TRAILS.map((t) => profile(t.pts)), [...profile(TRAILS[1].pts)].reverse()];
export const STRIP_LETTERS = ['A', 'B', 'C', 'D', 'E'];

// ---------- 2. Three spun signposts ----------
export const SPOTS = [
  { id: 'sugarloaf', name: 'Sugarloaf', at: HILLS.sugarloaf, clue: 'Sugarloaf is the steep one. On a map, steep ground is where the lines crowd together.' },
  { id: 'broadback', name: 'Broadback', at: HILLS.broadback, clue: 'Broadback is a hill for people who don\'t like hills: wide, slow, and the lines keep their distance.' },
  { id: 'saddle', name: 'The Saddle', at: [-20.5, -19.5], clue: 'The Saddle is the low place you cross between two high ones.' },
  { id: 'dish', name: 'The Dish', at: HILLS.dish, clue: 'The Dish looks like a hill on the map, until you see the little ticks. Ticks point down.' },
  { id: 'flat', name: 'Picnic Flat', at: HILLS.flat, clue: 'Picnic Flat hasn\'t got a single line in it. A blanket lies perfectly flat there.' },
  { id: 'elbow', name: 'The Elbow', at: HILLS.elbow, clue: 'The Elbow is where the creek leans furthest west before it changes its mind.' },
];
export const SPOT = Object.fromEntries(SPOTS.map((s) => [s.id, s]));
export const DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const bearing = (from, to) => (Math.atan2(to[0] - from[0], -(to[1] - from[2])) * 180 / Math.PI + 360) % 360;
export function dirTo(post, spot) { const b = bearing(POSTS[post].at, SPOT[spot].at), d = Math.round(b / 45) % 8; return { dir: d, off: Math.abs(((b - d * 45 + 540) % 360) - 180) }; }
// which places each post can point to without arguing about it
export const POINTABLE = POSTS.map((_, i) => SPOTS.map((s) => s.id).filter((s) => dirTo(i, s).off <= 17 && Math.hypot(SPOT[s].at[0] - POSTS[i].at[0], SPOT[s].at[1] - POSTS[i].at[2]) > 6));

// ---------- 3. The mud ----------
export const ANIMALS = [
  { id: 'deer', name: 'Deer', text: 'Two narrow halves, like a split bean.' },
  { id: 'raccoon', name: 'Raccoon', text: 'Tiny hands. Five long fingers and a small palm.' },
  { id: 'bear', name: 'Black bear', text: 'A wide pad, five toes in a row, five claw dots out front.' },
  { id: 'heron', name: 'Heron', text: 'A big thin arrow: three toes forward, one straight back.' },
  { id: 'otter', name: 'River otter', text: 'Five round toes in a fan, a webbed look, and a tail line dragging behind.' },
  { id: 'boot', name: 'Juniper\'s boot', text: 'A rubber sole with a zigzag tread. She went by before anyone had coffee.' },
];
export const ANIMAL = Object.fromEntries(ANIMALS.map((a) => [a.id, a]));
function crossing(p, q) {
  const [x1, y1, x2, y2] = p, [x3, y3, x4, y4] = q, den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
  if (Math.abs(den) < 1e-6) return null;
  const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / den, u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / den;
  return t > 0.06 && t < 0.94 && u > 0.06 && u < 0.94 ? { t, u } : null;
}

// ---------- 4. Rings ----------
export const YEARS = { from: 1880, to: 1983 }, LOG_YEARS = [1884, 1950];

// ---------- 5. The fern glen ----------
// Seven plants told apart by a key of yes-or-no questions. Which name ends up at which plant changes.
export const PLANTS = [
  { id: 'white', three: true, flower: true }, { id: 'redstem', three: true, stem: 'red' }, { id: 'greenstem', three: true, stem: 'green' },
  { id: 'hang', berries: 'below' }, { id: 'stand', berries: 'above' }, { id: 'spots', spots: true }, { id: 'plain' },
];
export const NAMES = ['Giggleweed', 'Moth\'s Umbrella', 'Slug\'s Salad', 'Rain Catcher', 'Sunday Hat', 'Old Man\'s Buttons', 'Tickle-Me-Not'];
export const bedAt = (i) => { const a = -2.75 + i * 0.86; return [GLEN[0] + Math.cos(a) * 4.6, 0, GLEN[1] + Math.sin(a) * 4.1]; };
export const rackAt = (i) => [RACK[0], 0, RACK[2] + (i - 3) * 0.46];
export const keyText = (names) => [ // names[i] belongs to PLANTS[i]
  '1. Leaves in threes: go to 2.  Leaves any other way: go to 4.',
  `2. A white flower on top: ${NAMES[names[0]]}.  No white flower: go to 3.`,
  `3. Red stems: ${NAMES[names[1]]}.  Green stems: ${NAMES[names[2]]}.`,
  '4. Has berries: go to 5.  No berries: go to 6.',
  `5. Berries hanging under the leaves: ${NAMES[names[3]]}.  Berries held up above them: ${NAMES[names[4]]}.`,
  `6. Leaves with pale spots: ${NAMES[names[5]]}.  Leaves with no spots at all: ${NAMES[names[6]]}.`,
].join('\n');

// ---------- 6. The boardwalk ----------
export const PLANK_SIZES = [2, 3, 4, 5];

// ---------- 7. Ropes: which are really knotted? ----------
// Each loop is a closed curve seen flat; at every crossing one strand is on top. flips: crossings
// swapped from the ordinary over-under-over pattern. knotted: a real knot (it can never come undone).
export const LOOPS = [
  { kind: 3, flips: [], knotted: true }, { kind: 5, flips: [1], knotted: true }, { kind: 'eight', flips: [], knotted: true },
  { kind: 3, flips: [1], knotted: false }, { kind: 5, flips: [0, 2], knotted: false }, { kind: 'eight', flips: [2], knotted: false },
];
const flatCurve = (kind, t) => { // t 0..1
  if (kind === 'eight') { const a = t * Math.PI * 2, r = 2 + Math.cos(2 * a); return [r * Math.cos(3 * a), r * Math.sin(3 * a), Math.sin(4 * a)]; }
  const a = t * Math.PI * 4, r = 2 + Math.cos((kind * a) / 2); return [r * Math.cos(a), r * Math.sin(a), Math.sin((kind * a) / 2)];
};
const crossCache = {};
export function crossingsOf(kind) { // [{ s, t, over }] over: 's' or 't', whichever strand lies on top
  if (crossCache[kind]) return crossCache[kind];
  const n = 720, p = Array.from({ length: n + 1 }, (_, i) => flatCurve(kind, i / n)), out = [];
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (i === 0 && j === n - 1) continue;
    const [a, b, c, d] = [p[i], p[i + 1], p[j], p[j + 1]], den = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]);
    if (Math.abs(den) < 1e-12) continue;
    const u = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / den, v = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / den;
    if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;
    const s = (i + u) / n, t = (j + v) / n; out.push({ s, t, over: flatCurve(kind, s)[2] > flatCurve(kind, t)[2] ? 's' : 't' });
  }
  return (crossCache[kind] = out);
}
// Points of the rope itself, about 1 m across: [x, y, z], z toward you
export function ropePoints({ kind, flips }, { turn = 0, mirror = false, n = 240 } = {}) {
  const marks = crossingsOf(kind).flatMap((c, i) => { const up = (c.over === 's') !== flips.includes(i) ? 1 : -1; return [[c.s, up], [c.t, -up]]; }).sort((a, b) => a[0] - b[0]);
  const height = (t) => { let k = marks.findIndex((q) => q[0] > t); const b = k < 0 ? [marks[0][0] + 1, marks[0][1]] : marks[k], a = k < 0 ? marks[marks.length - 1] : k ? marks[k - 1] : [marks[marks.length - 1][0] - 1, marks[marks.length - 1][1]]; const v = (t - a[0]) / (b[0] - a[0]); return mix(a[1], b[1], v * v * (3 - 2 * v)); };
  return Array.from({ length: n }, (_, i) => { const t = i / n, [x, y] = flatCurve(kind, t), c = Math.cos(turn), s = Math.sin(turn), X = (x * c - y * s) * (mirror ? -1 : 1); return [X * 0.155, (x * s + y * c) * 0.155, height(t) * 0.05]; });
}
export const ropeAt = (i) => [ROPE_RACK.at[0] + (i - 2.5) * ROPE_RACK.step, TERRACE + 1.55, ROPE_RACK.at[2]];

// ---------- 8. Gerald ----------
// He goes to the nearest mushroom he hasn't eaten, in a straight line, four times. He won't cross gravel.
export const CLEARING = { x0: 23.6, x1: 32.4, z0: -32, z1: -23.8 };
export const GERALD = [32.6, -27.6]; // asleep across the gap in the stair fence
export const HOTEL = [24.1, -31.3];
export const SAUCERS = [[30.94, -27.3], [29.69, -30.74], [27.05, -30.92], [25.22, -24.5], [29.78, -25.06], [26.96, -28.99], [27.58, -24.87], [25.13, -29.04], [25.38, -26.32], [24.9, -30.6]];
export const LAST_SAUCER = 9; // the one on the hotel's doorstep
export const GRAVELS = [[28.87, -25.85, 0.87, 1.41], [25.75, -27.59, 1.14, 1.27], [26.74, -26.08, 1.2, 0.74], [31.51, -25.77, 1.52, 1.51], [30.45, -29.74, 1.29, 1.11], [26.06, -30.28, 1.09, 0.91], [29.53, -27.41, 1.31, 1.05], [26.54, -24.88, 0.8, 0.81]]; // center and size
export const SLUG_SPEED = 1.5;
export function hitsGravel(a, b, gravel) { // where along a to b (0..1) he meets gravel, or null
  let first = null;
  for (let i = 0; i <= 60; i++) { const t = i / 60, x = mix(a[0], b[0], t), z = mix(a[1], b[1], t); if (gravel.some(([cx, cz, w, d]) => Math.abs(x - cx) < w / 2 + 0.12 && Math.abs(z - cz) < d / 2 + 0.12)) { first = t; break; } }
  return first;
}
export function slugWalk(plates, gravel) { // { path: [[x, z]...], eaten: [saucer...], ok, why }
  let at = GERALD, left = [...plates]; const path = [at], eaten = [];
  while (left.length) {
    left.sort((p, q) => Math.hypot(SAUCERS[p][0] - at[0], SAUCERS[p][1] - at[1]) - Math.hypot(SAUCERS[q][0] - at[0], SAUCERS[q][1] - at[1]));
    const next = left.shift(), to = SAUCERS[next], stop = hitsGravel(at, to, gravel);
    if (stop !== null) { const t = Math.max(0, stop - 0.03); path.push([mix(at[0], to[0], t), mix(at[1], to[1], t)]); return { path, eaten, ok: false, why: 'gravel' }; }
    path.push(to); eaten.push(next); at = to;
  }
  return { path, eaten, ok: eaten.length === 4 && eaten[3] === LAST_SAUCER, why: eaten.length < 4 ? 'hungry' : 'lost' };
}
export const pathLength = (path) => path.slice(1).reduce((n, q, i) => n + Math.hypot(q[0] - path[i][0], q[1] - path[i][1]), 0);
const clearChoice = (plates) => { // no near ties anywhere along the way
  let at = GERALD, left = [...plates];
  while (left.length > 1) { const d = left.map((s) => [Math.hypot(SAUCERS[s][0] - at[0], SAUCERS[s][1] - at[1]), s]).sort((a, b) => a[0] - b[0]); if (d[1][0] - d[0][0] < 0.35) return false; at = SAUCERS[d[0][1]]; left = left.filter((s) => s !== d[0][1]); }
  return true;
};
const fours = []; for (let a = 0; a < 10; a++) for (let b = a + 1; b < 10; b++) for (let c = b + 1; c < 10; c++) for (let d = c + 1; d < 10; d++) fours.push([a, b, c, d]);
// (his order of eating doesn't depend on the gravel, so only fours that end at the Inn are ever tried)
const home = fours.filter((f) => slugWalk(f, []).ok);
export const slugAnswers = (gravel) => home.filter((f) => slugWalk(f, gravel).ok);
// Every way to lay three to five gravel patches that leaves one to three answers, none of them a close call
let layouts = null;
export function gravelLayouts() {
  if (layouts) return layouts;
  layouts = [];
  for (let k = 0; k < 1 << GRAVELS.length; k++) { const set = GRAVELS.filter((_, i) => k & (1 << i)); if (set.length < 3 || set.length > 5) continue; const n = slugAnswers(set); if (n.length >= 1 && n.length <= 3 && n.every(clearChoice)) layouts.push(set); }
  return layouts;
}

// ---------- 9. What's painted on top ----------
export const MARKS = ['sun', 'fish', 'leaf', 'moon', 'drop', 'snail', 'bird', 'bolt'];
export const MARK_NAME = { sun: 'Sun', fish: 'Fish', leaf: 'Leaf', moon: 'Moon', drop: 'Raindrop', snail: 'Snail', bird: 'Bird', bolt: 'Lightning' };
// in the order the creek passes them, coming down from the north
export const TOPS = [
  { id: 'canoe', name: 'the canoe on its rack', at: [2.2, 0, -15.5], top: 2.5 }, { id: 'stump', name: 'the giant\'s stump', at: [15.6, 0, -13.4], top: 2.7 },
  { id: 'outhouse', name: 'the outhouse', at: [-6.5, 0, 0.8], top: 2.75 }, { id: 'tent', name: 'Juniper\'s tent', at: [13.4, 0, 9.8], top: 2.1 }, { id: 'shed', name: 'the tool shed', at: [13.4, 0, 17.5], top: 2.8 },
];

// ---------- A new game ----------
export function shuffled(list, rand) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const pick = (list, rand) => list[Math.floor(rand() * list.length)];
function makeMud(rand) {
  const { w, d } = MUD;
  for (;;) {
    const lines = Array.from({ length: 6 }, (_, i) => (i % 2 ? [0.25 + rand() * (w - 0.5), 0, 0.25 + rand() * (w - 0.5), d] : [0, 0.25 + rand() * (d - 0.5), w, 0.25 + rand() * (d - 0.5)])).map((l) => (rand() < 0.5 ? l : [l[2], l[3], l[0], l[1]]));
    const meets = [], at = (l, t) => [mix(l[0], l[2], t), mix(l[1], l[3], t)];
    for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) { const c = crossing(lines[i], lines[j]); if (c) meets.push({ i, j, ...c, at: at(lines[i], c.t) }); }
    if (meets.some((a, k) => meets.some((b, n) => n > k && Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]) < 0.62))) continue;
    const joined = (a, b) => meets.some((q) => (q.i === a && q.j === b) || (q.i === b && q.j === a)), chains = [];
    const walk = (c) => { if (c.length === 6) return chains.push(c); for (let k = 0; k < 6; k++) if (!c.includes(k) && joined(c[c.length - 1], k)) walk([...c, k]); };
    for (let k = 0; k < 6; k++) walk([k]);
    if (!chains.length) continue;
    const order = pick(chains, rand), who = shuffled(ANIMALS.map((a) => a.id), rand); // order[k]: the line walked k-th
    return { lines: order.map((l, k) => ({ who: who[k], line: lines[l].map((v) => Math.round(v * 1000) / 1000), meets: meets.filter((q) => q.i === l || q.j === l).map((q) => Math.round((q.i === l ? q.t : q.u) * 1e4) / 1e4).sort((a, b) => a - b) })) };
  }
}
const windows = (rings, a, b) => rings.slice(a - YEARS.from, b - YEARS.from + 1);
function makeRings(rand) {
  for (;;) {
    const rings = Array.from({ length: YEARS.to - YEARS.from + 1 }, () => { const r = rand(); return r < 0.24 ? 1 : r < 0.62 ? 2 : r < 0.88 ? 3 : 4; });
    const r = (a, n) => a + Math.floor(rand() * n), end = [r(1924, 9), r(1966, 7), 0]; end[2] = r(1977, 5);
    const cores = [[end[0] - 27, end[0]], [1934 + r(0, 4), end[1]], [end[1] - 14, end[2]]];
    // each core must sit in one place only: against the log for the first two, against core 2 for the last
    const fits = (core, a, b, atLeast) => { const w = windows(rings, ...core), out = []; for (let s = a - w.length + atLeast; s <= b - atLeast + 1; s++) { let n = 0, bad = 0; for (let i = 0; i < w.length; i++) { const y = s + i; if (y < a || y > b) continue; n++; if (rings[y - YEARS.from] !== w[i]) bad++; } if (n >= atLeast && bad <= n * 0.3) out.push(s); } return out; };
    if (fits(cores[0], ...LOG_YEARS, 12).join() !== String(cores[0][0]) || fits(cores[1], ...LOG_YEARS, 12).join() !== String(cores[1][0]) || fits(cores[2], ...cores[1], 12).join() !== String(cores[2][0])) continue;
    return { rings, cores };
  }
}
function makePlanks(rand) {
  const comps = []; const go = (c, n) => { if (n === WALK.len) comps.push(c); else for (const s of PLANK_SIZES) if (n + s <= WALK.len) go([...c, s], n + s); }; go([], 0);
  const joints = (c) => { let n = 0; return c.slice(0, -1).map((v) => (n += v)); };
  for (;;) {
    const a = pick(comps, rand), b = pick(comps, rand), ja = joints(a), jb = joints(b);
    if (a.length + b.length < 7 || a.length > 4 || b.length > 4 || ja.some((v) => jb.includes(v))) continue;
    const spare = shuffled([2, 3, 4, 5, 6, 7, 8, 9, 10].filter((v) => !ja.includes(v) && !jb.includes(v)), rand).slice(0, 1), joists = [0, ...ja, ...jb, ...spare, WALK.len].sort((x, y) => x - y);
    const piles = Object.fromEntries(PLANK_SIZES.map((s) => [s, [...a, ...b].filter((v) => v === s).length]));
    const n = plankAnswers(joists, piles).length; if (n < 1 || n > 4) continue;
    return { joists, piles };
  }
}
export function plankAnswers(joists, piles) { // every way to finish both lanes
  const out = [], go = (lanes, left) => {
    const n = lanes.map((l) => l.reduce((x, y) => x + y, 0)), k = n[0] < WALK.len ? 0 : 1;
    if (n[1] === WALK.len) { out.push(lanes.map((l) => [...l])); return; }
    for (const s of PLANK_SIZES) { const end = n[k] + s; if (!left[s] || end > WALK.len || !joists.includes(end) || (k && end < WALK.len && jointsOf(lanes[0]).includes(end))) continue; go(lanes.map((l, i) => (i === k ? [...l, s] : l)), { ...left, [s]: left[s] - 1 }); }
  }; go([[], []], piles); return out;
}
export const jointsOf = (lane) => { let n = 0; return lane.map((v) => (n += v)).filter((v) => v < WALK.len); };
export const laneLength = (lane) => lane.reduce((a, b) => a + b, 0);
export function shuffleGame(rand = Math.random) {
  const strips = shuffled([0, 1, 2, 3, 4], rand); // strips[k]: what's drawn on strip k
  const posts = POSTS.map((_, i) => shuffled(POINTABLE[i], rand).slice(0, 3).map((spot) => { const right = dirTo(i, spot).dir; return { spot, dir: (right + 1 + Math.floor(rand() * 7)) % 8 }; }));
  const gravel = pick(gravelLayouts(), rand);
  return { strips, posts, letters: shuffled(SPOTS.map((s) => s.id), rand), mud: makeMud(rand), ...makeRings(rand), names: shuffled([0, 1, 2, 3, 4, 5, 6], rand), beds: shuffled([0, 1, 2, 3, 4, 5, 6], rand), ...makePlanks(rand), loops: shuffled([0, 1, 2, 3, 4, 5], rand).map((k) => ({ k, turn: Math.round(rand() * 628) / 100, mirror: rand() < 0.5 })), gravel, tops: shuffled(MARKS, rand).slice(0, 5) };
}

// ---------- Words ----------
export const CLOCK = { start: 11 * 60, minutes: 60 }; // the school bus comes at noon
export const JOBS = [['tracks', 'The mud log'], ['rings', 'The tree years'], ['plants', 'The fern glen'], ['planks', 'The boardwalk']];
export const SAY = {
  start: 'Juniper\'s radio: "Morning! Storm\'s over, trail opens at noon, and there\'s a bus with forty second graders on it. I\'m the one driving the bus. So... could you get the place ready? Start at the map board."',
  boardDone: 'Juniper: "All four strips! Now they\'ll know what their knees are in for."', postsDone: 'Juniper: "The signs point at things again. That\'s most of what a sign is for."',
  bridge: 'The chain drops off the footbridge. Over the creek there are four jobs, in any order. The hollow tree opens when all four are done.',
  tracks: 'Juniper: "So that\'s who came first. Sign the log and let them have their morning."', rings: 'Juniper: "Three trees, three birthdays. Well, the other end of a birthday."', plants: 'Juniper: "Every plant has its name back. They were too polite to mention it."', planks: 'Juniper: "A whole boardwalk! Mind the beaver, he thinks he did it."',
  hollow: 'Four brass tags, and the teal door swings open. The trail goes right through the tree.', ropes: 'The three tangles run free, and the bottom stairs come down with a creak.', slug: 'Gerald has checked in. The gap in the fence is clear!',
  stairs: 'Nothing in the way now. Up Old Tilly you go: the canopy walk is the last stretch.', gate: 'The five wheels click, and the last bridge is open.', won: 'The banner rolls down over the footbridge: TRAIL OPEN! And here they come, forty of them, all talking.',
  end: 'Juniper: "You did all that before noon? Forty kids want to meet Gerald. Gerald is asleep. It\'s perfect. Thank you."', late: 'Juniper: "We\'re here! No rush. They\'ve got sandwiches and a very interesting stick."',
};
export const NOTES = {
  welcome: { title: 'Taped to the map board', where: 'the trailhead', at: [-33.2, 0, 21.2], text: 'Storm crew (that\'s you!),\n\nThe wind spun my signposts, floated the boardwalk off, and took every name off the fern glen. The bus is due at noon.\n\n1. Hang the four trail strips on the board. Each one is a trail seen from the side: up is up. Start at the dot, end at the arrow.\n2. Turn the three signposts back. The map has letters where the names should be. My notes on the places are in the field book (B).\n\nThen the footbridge opens.\n\nJuniper' },
  north: { title: 'On the first signpost', where: 'the west woods', at: [-22, 0, 9], text: 'Each post has a brass N on its north side. Arms click round in eight steps: N, NE, E and so on.\nAn arm is right when it points straight at the place, over hill and hollow, never mind the path.' },
  mud: { title: 'Mud log, how to', where: 'by the mud', at: [19.4, 0, 15.6], text: 'Who came by since the rain, first to last?\nWhere two tracks cross, the later foot is on top.\nNobody crossed everybody, so you may have to work it out in a chain.\nThe track chart is in the field book.' },
  rings: { title: 'Core samples', where: 'by the fallen giant', at: [19, 0, -8.8], text: 'A tree grows one ring a year: fat in a wet year, thin in a dry one, and every tree here had the same weather.\nThe giant came down in the winter of 1950, so its last ring is 1950.\nSlide each core along until its pattern matches. Then read the year of its last ring, the bark end.\nCore 3 is too young to have known the giant. Somebody else will have to introduce them.' },
  glen: { title: 'Fern glen', where: 'by the name rack', at: [17.8, 0, 24.9], text: 'Seven plants, seven names, and the wind had all the signs.\nThe key is in the field book. Look at a plant, start at question 1, and go where it sends you.\nPick a sign up, plant it at a bed. Q puts it back on the rack.' },
  planks: { title: 'Boardwalk, how to', where: 'by the marsh', at: [28.4, 0, 9.4], text: 'Two lanes, twelve meters. Every plank has to end on a post.\nNever end two planks side by side on the same post: that\'s how you get a hinge.\nThere are exactly enough planks. Q lifts the last one off again.' },
  knots: { title: 'Knots That Aren\'t', where: 'the beaver\'s island', at: [44.8, 0, 9.9], text: 'A page from an old rope book, chewed at one corner.\n\n"A true knot in a closed loop can never be undone, however you wiggle it. A tangle only looks bad.\nFollow the rope with a finger. If a loop lies wholly on top at two crossings in a row, you can lift it off, and those crossings are gone. Keep lifting. If everything comes away: a tangle.\nThree crossings that go over, under, over, all the way round, never come away. Neither do four."' },
  ropes: { title: 'The stair hoist', where: 'the rope rack', at: [20.4, 0, -29.2], text: 'Six loops hold the bottom stairs up. Three are honest knots and hold the tree\'s swing: LEAVE THOSE.\nThe other three only look knotted. Tie my three red ribbons on those and pull them all together, and the stairs come down.\nWith even one honest knot among them, nothing moves but your shoulders.' },
  gerald: { title: 'About Gerald', where: 'Gerald\'s clearing', at: [29.9, 0, -23.2], text: 'Gerald is a banana slug and has right of way. Always.\nHe\'s asleep in the gap in the fence. He\'d rather be at the Slug Inn, but he follows his stomach.\n\nHe goes to the NEAREST mushroom, in a straight line. Then to the nearest one from there, and so on.\nHe will not cross gravel.\nHe eats exactly four, and sleeps where he ate the last. The Inn has a saucer on the doorstep.\n\nThe stones in the moss are one meter apart. Ring the bell on the post when you\'re ready.' },
  tops: { title: 'The gate on the last bridge', where: 'the canopy walk', at: [15, 0, -2.2], text: 'Five wheels, five marks. I painted them where only birds would see: on top of five things down by the creek.\nSet them in the order the creek meets them, starting upstream.\n\nThe creek runs south. The sun\'s in the southeast before noon. J.' },
};
export const BOOK = [
  { title: 'Reading a map', text: 'Every line joins ground of the same height. One line to the next is one meter up or down.\nLines close together: steep. Far apart: gentle. No lines: flat.\nA ring inside a ring is a hill, unless it has ticks. Ticks point downhill, so a ring with ticks is a hollow.\nNorth is at the top.' },
  { title: 'The places', text: SPOTS.map((s) => s.clue).join('\n\n') },
  { title: 'Tracks', text: ANIMALS.map((a) => `${a.name}: ${a.text}`).join('\n') },
  { title: 'Plant key', text: '' },
  { title: 'Slugs', text: 'Banana slugs are yellow, shiny and very slow. They clean up the whole forest one leaf at a time, and nobody ever thanks them.\nThank them.' },
];
export const HINTS = [
  { id: 'board', name: 'The four trail strips' }, { id: 'posts', name: 'The spun signposts' }, { id: 'tracks', name: 'The mud log' }, { id: 'rings', name: 'The tree years' }, { id: 'plants', name: 'The fern glen' },
  { id: 'planks', name: 'The boardwalk' }, { id: 'ropes', name: 'The rope loops' }, { id: 'slug', name: 'Gerald\'s breakfast' }, { id: 'tops', name: 'The last bridge\'s gate' }, { id: 'banner', name: 'The banner' },
];
export function hintText(p, id, level) {
  const g = p.game, list = {
    board: ['Look at what each trail does on the map: how many hills does it cross, and does it dip anywhere?', 'Creekside is nearly flat and dips once, near the end. The Dish Trail drops early. Sugarloaf has one tall peak. Two Tops has two: check which comes first.', TRAILS.map((t, i) => `${t.name}: ${STRIP_LETTERS[g.strips.indexOf(i)]}`).join(' · ')],
    posts: ['First work out which letter on the map is which place: "The places" in the field book describes all six.', `The letters are: ${g.letters.map((s, i) => `${'ABCDEF'[i]} ${SPOT[s].name}`).join(', ')}. Now turn each arm the way the place lies on the map, seen from that post.`, POSTS.map((_, i) => `Post ${i + 1}: ${g.posts[i].map((a) => `${SPOT[a.spot].name} ${DIRS[dirTo(i, a.spot).dir]}`).join(', ')}`).join(' · ')],
    tracks: ['Find two tracks that cross. The print on top was made later. Write it down as a pair.', `${ANIMAL[g.mud.lines[0].who].name} came first, and ${ANIMAL[g.mud.lines[5].who].name} came last.`, g.mud.lines.map((l) => ANIMAL[l.who].name).join(', then ')],
    rings: ['Look for the thinnest rings, and for two or three thin ones close together. Slide the core until they line up with the same thin ones above.', 'Cores 1 and 2 both overlap the giant. Core 3 only overlaps core 2, so place core 2 first, and match core 3 to that.', g.cores.map((c, i) => `Core ${i + 1}: ${c[1]}`).join(' · ')],
    plants: ['Take one plant and answer the questions in order. "Leaves in threes" means three leaves together on each stem.', `The one with the white flower is ${NAMES[g.names[0]]}. The one with spotted leaves is ${NAMES[g.names[5]]}.`, g.beds.map((k, i) => `Bed ${i + 1}: ${NAMES[g.names[k]]}`).join(' · ')],
    planks: ['The posts that are far from their neighbors decide things: only one plank size will reach over that water.', `Start one lane with a ${plankAnswers(g.joists, g.piles)[0][0][0]} and the other with a ${plankAnswers(g.joists, g.piles)[0][1][0]}.`, plankAnswers(g.joists, g.piles)[0].map((l, i) => `${i ? 'South' : 'North'} lane: ${l.join(', ')}`).join(' · ')],
    ropes: ['Trace each loop with your eyes and say it out loud: over, under, over... Two overs in a row is where it might come apart.', 'Beware: the big five-crossing loops both have two overs in a row somewhere, but only one of them comes all the way apart.', `Ribbons on loops ${g.loops.map((l, i) => (LOOPS[l.k].knotted ? 0 : i + 1)).filter(Boolean).join(', ')}, counted from the left.`],
    slug: ['Work backward. The last mushroom has to be the one at the Inn, so it must never be the nearest until the end.', `One of the four goes on saucer ${slugWalk(slugAnswers(g.gravel)[0], g.gravel).eaten[0] + 1}, and he eats that one first.`, `Saucers ${slugWalk(slugAnswers(g.gravel)[0], g.gravel).eaten.map((s) => s + 1).join(', ')}, in the order he'll eat them.`],
    tops: ['Look down over the rails from the second, third and even the first deck. Five things near the creek have paint on top.', `From upstream: ${TOPS.map((t) => t.name).join(', ')}.`, g.tops.map((k) => MARK_NAME[k]).join(', ')],
    banner: ['Cross the last bridge.', 'There\'s a rope with a red handle on the last deck.', 'Pull the rope with the red handle.'],
  };
  return list[id][level - 1];
}
