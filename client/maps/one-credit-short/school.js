// One Credit Short (map 28): where everything in Tamarack High is, and how far it is on foot. Pure numbers, no DOM or
// Three.js. Meters, y up, x east, z south. The halls run in a figure eight around two courtyards:
//
//   F ---- E ---- D      z = -10
//   | quad | gard |
//   A ---- B ---- C      z = 10
// x = -18     0     18
export const HALF = 2, CEIL = 3.2, WALL = 0.4; // a hall is 4 m wide, and a wall between it and a room as thick as a locker is deep
export const CORNER = { A: [-18, 10], B: [0, 10], C: [18, 10], D: [18, -10], E: [0, -10], F: [-18, -10] };
export const HALLS = [[-20, 20, 8, 12], [-20, 20, -12, -8], [-20, -16, -12, 12], [-2, 2, -12, 12], [16, 20, -12, 12]]; // x0, x1, z0, z1

// Rooms: their rectangle, their door (on the hall's wall, and which way the wall runs) and where the telephone hangs, inside.
// open: from the start; the others need Leon's spare keys.
const room = (name, x0, x1, z0, z1, door, along, extra) => ({ name, x0, x1, z0, z1, door, along, ...extra });
export const ROOMS = {
  lobby: room('Lobby', -4.5, 4.5, 12, 19, [0, 12], 'x', { open: true, wide: 6 }),
  office: room('Office', -10, -4.5, 12, 19, [-7, 12], 'x', { open: true, side: 1 }),
  library: room('Library', 4.5, 18, 12, 21, [10, 12], 'x', { open: true, side: 1 }),
  history: room('History', -29, -20, -6, 6, [-20, 0], 'z', { open: true, side: 1 }),
  homeec: room('Home Ec', -24, -9.5, -21, -12, [-14, -12], 'x', { open: true, side: -1 }),
  art: room('Art', 6, 20, -21, -12, [12, -12], 'x', { open: true, side: -1 }),
  math: room('Math', 20, 29, -10.5, 3.5, [20, 0], 'z', { open: true, side: 1 }),
  band: room('Band', -24, -10, 12, 21, [-14, 12], 'x', { side: 1 }),
  chem: room('Chemistry', -9.5, 1, -21, -12, [-5, -12], 'x', { side: -1 }),
  closet: room("Leon's closet", 20, 25, 3.5, 8, [20, 5.8], 'z', { open: true }),
  quad: room('The Quad', -16, -2, -8, 8, [-16, 0], 'z', { doors: [[-16, 0], [-2, 0]] }),
  garden: room('Garden', 2, 16, -8, 8, [16, 0], 'z', { doors: [[2, 0], [16, 0]] }),
  lot: room('Parking lot', 20, 46, 8, 32, [20, 10], 'z', { doors: [[20, 10]] }),
};
export const PHONES = ['office', 'library', 'history', 'homeec', 'art', 'math', 'band', 'chem']; // the order on every telephone
export const LOCKED = Object.keys(ROOMS).filter((k) => !ROOMS[k].open);

// The way out of a room (toward the hall), as [dx, dz]
export const outward = (k) => { const r = ROOMS[k], [x, z] = r.door; return r.along === 'x' ? [0, z > 0 ? -1 : 1] : [x > 0 ? -1 : 1, 0]; };
// The hall's middle in front of a room's door
export const hallAt = (k) => { const [x, z] = ROOMS[k].door; return ROOMS[k].along === 'x' ? [x, Math.sign(z) * 10] : [Math.sign(x) * 18, z]; };
// The telephone on the wall just inside, and where you stand to use it (a: the way you face, 0 is south)
export function phoneAt(k) {
  const r = ROOMS[k], [x, z] = r.door, [ox, oz] = outward(k), s = 1.55 * (r.side ?? 1);
  const wall = r.along === 'x' ? [x + s, z - oz * WALL] : [x - ox * WALL, z + s];
  return { wall, stand: [wall[0] - ox * 0.75, wall[1] - oz * 0.75], a: Math.atan2(ox, oz) };
}
export const inBox = (x, z, r, by = 0) => x > r.x0 - by && x < r.x1 + by && z > r.z0 - by && z < r.z1 + by;
export const inHall = (x, z, by = 0) => HALLS.some(([x0, x1, z0, z1]) => x >= x0 - by && x <= x1 + by && z >= z0 - by && z <= z1 + by);
// Which room a spot is in, 'hall', or null outside
export function placeOf(x, z) {
  for (const k of Object.keys(ROOMS)) if (inBox(x, z, ROOMS[k])) return k;
  return inHall(x, z, 0.05) ? 'hall' : null;
}

// ----- Walking the halls -----
const LINES = [['z', -10], ['z', 10], ['x', -18], ['x', 0], ['x', 18]];
export const COURTS = ['z', 0]; // straight across the Quad and the garden, for people who know
const on = (p, [axis, v]) => (axis === 'z' ? Math.abs(p[1] - v) < 0.02 && Math.abs(p[0]) <= 18.02 : Math.abs(p[0] - v) < 0.02 && Math.abs(p[1]) <= 10.02);
export const onLine = (p) => LINES.some((l) => on(p, l));
const far = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
// The shortest way along the middle of the halls between two spots on them: [[x, z], ...]
export function hallPath(from, to, courts = false) {
  const lines = courts ? [...LINES, COURTS] : LINES;
  const nodes = [from, to, ...Object.values(CORNER), ...(courts ? [[-18, 0], [0, 0], [18, 0]] : [])];
  const cost = nodes.map((_, i) => (i ? Infinity : 0)), prev = nodes.map(() => -1), left = new Set(nodes.keys());
  while (left.size) {
    let u = -1;
    for (const i of left) if (u < 0 || cost[i] < cost[u]) u = i;
    left.delete(u);
    if (u === 1 || cost[u] === Infinity) break;
    for (const i of left) if (lines.some((l) => on(nodes[i], l) && on(nodes[u], l)) && cost[u] + far(nodes[i], nodes[u]) < cost[i] - 1e-9) { cost[i] = cost[u] + far(nodes[i], nodes[u]); prev[i] = u; }
  }
  const out = [];
  for (let i = 1; i >= 0; i = prev[i]) out.unshift(nodes[i]);
  return tidy(out);
}
export const lengthOf = (pts) => pts.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);
// Without double points and points in the middle of a straight line
export function tidy(pts) {
  const out = [];
  for (const p of pts) {
    const a = out.at(-2), b = out.at(-1);
    if (b && far(b, p) < 0.02) continue;
    if (a && Math.abs((b[0] - a[0]) * (p[1] - b[1]) - (b[1] - a[1]) * (p[0] - b[0])) < 1e-6 && (b[0] - a[0]) * (p[0] - b[0]) + (b[1] - a[1]) * (p[1] - b[1]) > 0) out.pop();
    out.push(p);
  }
  return out;
}
// From anywhere Leon can be to the middle of the nearest hall
export function toHall([x, z]) {
  if (onLine([x, z])) return [[x, z]];
  for (const k of [...PHONES, 'closet']) if (inBox(x, z, ROOMS[k])) { const [ox, oz] = outward(k), [dx, dz] = ROOMS[k].door; return [[x, z], [dx - ox * 0.9, dz - oz * 0.9], hallAt(k)]; }
  let best = null;
  for (const l of LINES) { const p = l[0] === 'z' ? [Math.max(-18, Math.min(18, x)), l[1]] : [l[1], Math.max(-10, Math.min(10, z))], d = Math.hypot(p[0] - x, p[1] - z); if (!best || d < best.d) best = { p, d }; }
  return [[x, z], best.p];
}
// From where he is to a spot that may be off the middle (its own way in from the hall)
export const wayTo = (from, inn) => { const out = toHall(from), end = toHall(inn).reverse(); return tidy([...out.slice(0, -1), ...hallPath(out.at(-1), end[0]), ...end.slice(1)]); };

// ----- Seven classes (the schedule, the punch clocks and the chart on Mr. Lyman's wall) -----
export const CLASSES = ['band', 'history', 'homeec', 'chem', 'art', 'math', 'library'];
export const CLASS_NAME = { band: 'Band', history: 'History', homeec: 'Home Ec', chem: 'Chemistry', art: 'Art', math: 'Math', library: 'English' }; // (English is in the library)
export const METERS_A_MINUTE = 9.5, BELL = 4; // four minutes from bell to bell
export const walkMeters = (a, b, courts) => (a === b ? 0 : lengthOf(hallPath(hallAt(a), hallAt(b), courts)));
export const walkMinutes = (a, b, courts) => Math.ceil(walkMeters(a, b, courts) / METERS_A_MINUTE);
export const LEG_MS = 17000; // the four minutes, on foot: 38 m at a walk take 13 s
// The punch clock of a class: on the hall's wall, next to the door
export function clockAt(k) {
  const r = ROOMS[k], [x, z] = r.door, [ox, oz] = outward(k), s = -(k === 'library' ? 1.7 : 1.35) * (r.side ?? 1);
  return r.along === 'x' ? { at: [x + s, z + oz * 0.02], out: [ox, oz] } : { at: [x + ox * 0.02, z + s], out: [ox, oz] };
}

// ----- Lockers -----
// Loose ones, that pop open and swing shut by themselves; out: the way their front faces
const at = (x, z, ox, oz) => ({ x, z, out: [ox, oz] });
export const LOOSE = [
  at(20, 7.55, -1, 0), at(15, 12, 0, -1), at(6.4, 12, 0, -1), at(-3.2, 8, 0, 1), at(-11.4, 12, 0, -1), at(-19.0, 12, 0, -1), at(-20, 4.6, 1, 0), // C, south hall, A, up to the Quad's doors
  at(-20, -4.4, 1, 0), at(-18.9, -12, 0, 1), at(-11.2, -12, 0, 1), at(-2, -12, 0, 1), at(4.2, -12, 0, 1), at(9.2, -12, 0, 1), at(18.9, -12, 0, 1), at(16, -5.6, 1, 0), at(20, 2.4, -1, 0), // F, north hall, D, back to Math
];
export const LOOSE_MS = 14000; // then it swings shut
export const frontOf = (l, d = 0.95) => [l.x + l.out[0] * d, l.z + l.out[1] * d];
// Tall ones marked OUT OF ORDER, 0.9 m wide and 0.8 m deep, that somebody fits into
export const HIDES = [at(-17.2, 12, 0, -1), at(17.0, 12, 0, -1), at(-20, -9.4, 1, 0), at(17.0, -12, 0, 1), at(2.6, -12, 0, 1), at(-20, 8.7, 1, 0)];
export const insideHide = (i) => { const h = HIDES[i]; return [h.x - h.out[0] * 0.42, h.z - h.out[1] * 0.42]; };
// The Math Club's twelve, and 13, along the east hall
export const ROW = { x: 20, z0: -9.35, w: 0.5, n: 12 };
export const rowZ = (i) => ROW.z0 + (i + 0.5) * ROW.w; // i from 0; 13 is a little apart
export const Z13 = ROW.z0 + 12 * ROW.w + 0.45;

// ----- Where things are, that you can do something with (the rules check that you're close enough) -----
export const SPOTS = {
  lost: [-3.95, 15.2], antler: [-4.75, 15.6], fax: [-9.4, 15.2], computer: [-7.6, 18.2], reader: [6.7, 19.7], drawers: [17.4, 16.4],
  board: [-28.85, 0], chart: [-25, -5.85], cake: [-17, -17], pegs: [19.85, -16.4], photo: [28.85, -3.5], box: [23.2, 3.65],
  baton: [-17, 15.5], bottle: [0.55, -18.2], lectern: [-11.4, -5.6], stand: [-6.6, -5.6], chair: [-9, -6.2], music: [-13.1, -3.9], rope: [-4.35, -5.2],
};
export const HOME = [18, 5.8]; // where he waits before the last round: his closet's door is behind him
export const FRONT = [-9, -3.9], QUAD_DOOR = [-16.7, 0]; // before the stage; and just outside the Quad's west doors
export const AISLE = [QUAD_DOOR, [-9, 0], FRONT];
export const STAND_AT = [[-20.3, 17.3], [-18.3, 18.7], [-15.7, 18.7], [-13.7, 17.3]]; // flute, trumpet, horn, saxophone
export const CORDS = Array.from({ length: 5 }, (_, i) => [-12 + i * 1.5, -7.35]);
export const STAGE = { x0: -14, x1: -4, z0: -8, z1: -4.8, y: 0.34 };
// Where each thing goes up there: the box you aim at
export const PLACE_BOX = { diploma: [[-11.75, STAGE.y, -5.9], [-11.05, 1.75, -5.3]], cake: [[-7.0, STAGE.y, -6.0], [-6.2, 1.8, -5.2]], capgown: [[-9.35, STAGE.y, -6.5], [-8.65, 1.6, -5.9]], folder: [[-14.0, 0, -4.55], [-12.2, 1.5, -3.3]], banner: [[-4.75, STAGE.y, -5.6], [-3.95, 1.7, -4.8]] };
// The banner: thirteen letters and three gaps along the art room's far wall
export const SPACE_W = 0.72, BANNER_Z = -20.9, BANNER_Y = 1.6;
export const spaceX = (cell) => 13 + (cell - 7.5) * SPACE_W; // cell from 0 to 15, gaps included
// The wall of elements in the chemistry room: column 0 to 17, row 0 to 8
export const TILE = { w: 0.54, h: 0.27, x: -4.25, y: 2.86, z: -20.9 };
export const tileAt = ([c, r]) => [TILE.x + (c - 8.5) * TILE.w, TILE.y - r * TILE.h - (r > 6 ? 0.1 : 0), TILE.z];
export const SPAWN = [[-1.9, 16.6], [1.9, 16.6], [-0.7, 17.6], [0.8, 17.6], [0, 15.8]];
