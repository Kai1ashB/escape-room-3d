// Sixteen Sunrises (map 19): Station Heron, its places, puzzles and words. Pure data and small
// helpers, shared by the rules (rules.js), the 3D side (world.js, client.js) and the tests.
// The story and the design are in design/maps/19-sixteen-sunrises.md.
// Units are meters; -z is fore, +x starboard, y up. The Hub is a tall weightless shaft; twelve
// modules plug into its four sides on three decks. Outside, to starboard, is the spacewalk.

// ---------- The station ----------
export const HUB = 6; // half the Hub's width
export const HUB_Y = [-2.2, 19.2]; // its floor window and its dome
export const WALL = 0.4;
export const LONG = 12; // how far a module reaches out from the Hub
export const HALF = 6; // half a module's width
export const HIGH = 4.2;
export const DECKS = [0, 6.4, 12.8];
export const DOOR = { half: 1.4, h: 3.2 };
export const OUT = { x0: 18.8, x1: 43, y0: -4, y1: 21, z: 15 }; // how far a tether reaches

// out: the way from the Hub to the module's end wall; right: to the right when you look that way
const SIDES = { fore: { out: [0, 0, -1], right: [1, 0, 0] }, starboard: { out: [1, 0, 0], right: [0, 0, 1] }, aft: { out: [0, 0, 1], right: [-1, 0, 0] }, port: { out: [-1, 0, 0], right: [0, 0, -1] } };
export const MODULES = [
  { id: 'cargo', name: 'Cargo Hold', side: 'fore', deck: 0, cost: 1, floats: true },
  { id: 'berth', name: 'Berth', side: 'starboard', deck: 0, cost: 2 },
  { id: 'water', name: 'Waterworks', side: 'aft', deck: 0, cost: 1 },
  { id: 'gym', name: 'Gym', side: 'port', deck: 0, cost: 1 },
  { id: 'command', name: 'Command', side: 'fore', deck: 1, cost: 2 },
  { id: 'airlock', name: 'Airlock', side: 'starboard', deck: 1, cost: 1 },
  { id: 'quarters', name: 'Quarters', side: 'aft', deck: 1, cost: 1, floats: true },
  { id: 'wardroom', name: 'Wardroom', side: 'port', deck: 1, cost: 1 },
  { id: 'power', name: 'Power Room', side: 'fore', deck: 2, cost: 1 },
  { id: 'comms', name: 'Comms', side: 'starboard', deck: 2, cost: 2 },
  { id: 'lab', name: 'Lab', side: 'aft', deck: 2, cost: 1 },
  { id: 'garden', name: 'Greenhouse', side: 'port', deck: 2, cost: 2 },
].map((m, i) => ({ ...m, n: i + 1, y: DECKS[m.deck], ...SIDES[m.side] }));
export const MODULE = Object.fromEntries(MODULES.map((m) => [m.id, m]));
export const MODULE_IDS = MODULES.map((m) => m.id);
// A place in a module: u to the right, v up from its floor, w out from the Hub's wall
export function at(id, u, v, w) { const m = MODULE[id], d = HUB + WALL + w; return [m.out[0] * d + m.right[0] * u, m.y + v, m.out[2] * d + m.right[2] * u]; }
export function moduleAt([x, y, z]) { // feet or eyes; null: the Hub or outside
  const ax = Math.abs(x), az = Math.abs(z), far = HUB + WALL / 2;
  if ((ax <= far && az <= far) || Math.max(ax, az) > HUB + 2 * WALL + LONG) return null;
  const side = az > ax ? (z < 0 ? 'fore' : 'aft') : (x > 0 ? 'starboard' : 'port');
  const deck = DECKS.findIndex((d) => y >= d - 0.3 && y < d + HIGH + 0.6);
  return MODULES.find((m) => m.side === side && m.deck === deck)?.id ?? null;
}
export const outside = ([x]) => x > HUB + WALL + LONG + 0.2;
export const placeName = (p) => { const k = moduleAt(p); return k ? `${MODULE[k].n} · ${MODULE[k].name}` : outside(p) ? 'Outside' : 'The Hub'; };

export const SPAWNS = [[-1.6, 7.6, 11], [1.6, 7.2, 12.4], [-3.4, 8, 13.4], [0, 7.4, 14.6], [3.2, 7.6, 15.2], [-2, 7.2, 16], [2, 8, 10], [-3.8, 7, 9.8], [4, 7.1, 12.6], [0.4, 8.2, 16.6]].map((p) => ({ at: p, yaw: 0 }));

// ---------- Power ----------
export const BASE_KW = 4;
export const baseKw = (people) => BASE_KW + (people >= 5 ? 1 : 0) + (people >= 8 ? 1 : 0);
export const SYSTEMS = [['bunks', 'The handover', 1], ['cargo', 'The docking adapter', 1], ['bean', 'The air plant', 1], ['truss', 'The solar wings', 3], ['attitude', 'Right way up', 2], ['party', 'The collar', 0]];
export const SYSTEM_IDS = SYSTEMS.map(([k]) => k);
export const SYSTEM_NAME = Object.fromEntries(SYSTEMS.map(([k, n]) => [k, n]));
// Every module's breaker: one beside its door in the Hub, one just inside
export const breakerHub = (id) => { const p = at(id, 2.05, 1.5, -WALL - 0.05); return p; };
export const breakerIn = (id) => at(id, 2.05, 1.5, 0.05);
export const POWER_BOARD = at('power', 0, 1.6, 11.6);

// ---------- Roll call: the number on your own back ----------
export const ROLL_PANEL = at('quarters', 2.83, 1.5, 0.05);
export function backNumber(id, taken = []) { // three digits, all different, no zero; the same for the same player
  let h = 2166136261; for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  for (let k = 0; ; k++) { const a = 1 + (h + k * 7) % 9, b = 1 + (Math.floor(h / 9) + k * 5) % 9, c = 1 + (Math.floor(h / 81) + k) % 9, s = `${a}${b}${c}`; if (a !== b && b !== c && a !== c && !taken.includes(s)) return s; }
}

// ---------- The bunks (Quarters): six beds on six walls ----------
// face: which way you look, lying there; head: which way your head points
export const BUNKS = [
  { id: 'floor', name: 'the bunk on the floor', at: [-1.5, 6.4, 15.2], face: [0, 1, 0], head: [1, 0, 0] },
  { id: 'ceiling', name: 'the bunk on the ceiling', at: [2.4, 10.6, 11.4], face: [0, -1, 0], head: [0, 0, 1] },
  { id: 'west', name: 'the bunk on the port wall', at: [-6, 8.5, 11.4], face: [1, 0, 0], head: [0, 0, -1] },
  { id: 'east', name: 'the bunk on the starboard wall', at: [6, 8.5, 14.2], face: [-1, 0, 0], head: [0, 1, 0] },
  { id: 'south', name: 'the bunk beside the porthole', at: [-3.9, 8.5, 18.4], face: [0, 0, -1], head: [0, -1, 0] },
  { id: 'north', name: 'the bunk beside the door', at: [3.95, 8.6, 6.4], face: [0, 0, 1], head: [-1, 0, 0] },
];
export const CREW = ['Anouk', 'Basil', 'Cosmo', 'Delphine', 'Emeka', 'Freya'];
export const BUNKS_ANSWER = { Anouk: 'floor', Basil: 'east', Cosmo: 'ceiling', Delphine: 'north', Emeka: 'west', Freya: 'south' };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const neg = (v) => v.map((x) => 0 - x), same = (a, b) => a.every((x, i) => x === b[i]);
// Where a wall is for somebody lying in a bunk: ahead, behind, head, feet, left or right
export function wallFrom(bunk, wall) {
  const { face, head } = BUNKS.find((b) => b.id === bunk), right = cross(face, head), n = neg(BUNKS.find((b) => b.id === wall).face);
  return same(n, face) ? 'ahead' : same(n, neg(face)) ? 'behind' : same(n, head) ? 'head' : same(n, neg(head)) ? 'feet' : same(n, right) ? 'right' : 'left';
}
// what the six postcards say: [who, about whom, where]
export const SAID = [['Anouk', 'Freya', 'left'], ['Delphine', 'Freya', 'ahead'], ['Freya', 'Basil', 'left'], ['Basil', 'Freya', 'left'], ['Cosmo', 'Basil', 'left'], ['Basil', 'the door', 'right']];
export const cardHome = (i) => [-5.2 + (i % 3) * 0.75, 8.9 - Math.floor(i / 3) * 0.7, 6.5];
export const slotAt = (id) => { const b = BUNKS.find((x) => x.id === id); return b.at.map((v, i) => v + b.face[i] * 0.3); };

// ---------- Which way is up: the whole station turns ----------
// What you see from each side of the station: fore, aft, starboard, port, zenith (up), nadir (down)
export const VIEWS = ['fore', 'aft', 'starboard', 'port', 'zenith', 'nadir'];
export const SKY = { earth: 'the Earth', sun: 'the Sun', moon: 'the Moon', dipper: 'the Big Dipper', orion: 'Orion', cross: 'the Southern Cross' };
export const UPRIGHT = { fore: 'moon', aft: 'cross', starboard: 'sun', port: 'orion', zenith: 'dipper', nadir: 'earth' };
export const TUMBLED = { fore: 'orion', aft: 'sun', starboard: 'cross', port: 'moon', zenith: 'earth', nadir: 'dipper' };
export const THRUSTERS = { // each only pushes one way: what you saw at the first side moves to the next
  pitch: { cycle: ['fore', 'zenith', 'aft', 'nadir'], module: 'gym', at: at('gym', 4.6, 1.3, 11.6) },
  roll: { cycle: ['zenith', 'starboard', 'nadir', 'port'], module: 'water', at: at('water', 4.6, 1.3, 11.6) },
  yaw: { cycle: ['fore', 'starboard', 'aft', 'port'], module: 'power', at: at('power', 4.6, 1.3, 11.6) },
};
export const THRUSTER_IDS = Object.keys(THRUSTERS);
export const PUFFS = 5; // that's all the gas there is before the gyros swing her back
export const PUFF_MS = 4000;
export function thrust(view, k) { const out = { ...view }, c = THRUSTERS[k].cycle; c.forEach((s, i) => { out[c[(i + 1) % 4]] = view[s]; }); return out; }
export const isUpright = (view) => VIEWS.every((v) => view[v] === UPRIGHT[v]);
export const LAB_MODEL = at('lab', 0, 1.1, 6);

// ---------- The cargo net: crates that glide until something stops them ----------
export const NET = { n: [7, 3, 7], cell: 1.2, from: [-4.2, 0.3, -16.6] };
export const POSTS = [[4, 1, 0], [6, 2, 1], [4, 1, 6], [3, 0, 0], [5, 2, 5], [1, 1, 3], [3, 0, 5], [1, 0, 3]];
export const CRATES = [
  { id: 'adapter', name: 'the docking adapter', start: [4, 0, 0] },
  { id: 'soup', name: 'a crate of tomato soup', start: [1, 2, 6] },
  { id: 'socks', name: 'a crate of spare socks', start: [3, 0, 6] },
  { id: 'paper', name: 'a crate of manuals', start: [3, 1, 0] },
];
export const CRATE_IDS = CRATES.map((c) => c.id);
export const GATE = [0, 2, 3];
export const cellAt = (c) => c.map((v, i) => NET.from[i] + (v + 0.5) * NET.cell);
export const NET_LEVER = at('cargo', 4.6, 1.4, 0.05);
export const inNetBox = ([x, , z]) => x > NET.from[0] - 0.2 && x < NET.from[0] + NET.n[0] * NET.cell + 0.2 && z > NET.from[2] - 0.2 && z < NET.from[2] + NET.n[2] * NET.cell + 0.2;
const inNet = (c) => c.every((v, i) => v >= 0 && v < NET.n[i]);
export function glide(crates, id, dir) { // -> where it comes to rest (the same cell: it can't move)
  let c = crates[id]; const taken = (q) => POSTS.some((p) => same(p, q)) || CRATE_IDS.some((k) => k !== id && same(crates[k], q));
  for (;;) { const next = c.map((v, i) => v + dir[i]); if (!inNet(next) || taken(next)) return c; c = next; }
}

// ---------- The bean (Greenhouse): it grows toward whichever lamp is lit ----------
export const POT = 5; // the chamber is five by five by five
const BLOCKS = [1, 2, 4, 6, 7, 9, 11, 12, 14, 16, 17, 19, 26, 27, 28, 29, 31, 32, 33, 34, 36, 37, 38, 39, 41, 42, 44, 56, 57, 58, 59, 61, 62, 63, 64, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 91, 92, 94, 96, 105, 106, 107, 110, 111, 112, 116, 117];
const potId = ([x, y, z]) => x + POT * (y + POT * z);
export const blockedAt = (c) => BLOCKS.includes(potId(c));
export const BEAN_START = [2, 0, 2], BEAN_GOAL = [0, 0, 4];
// The three windows: each shows two directions, and works the lamps of the third
export const PORTS = {
  front: { name: 'Front window', sees: [0, 1], lamps: 2, less: 'Near lamp', more: 'Far lamp', at: at('garden', 0, 1.3, 3.2) },
  side: { name: 'Side window', sees: [2, 1], lamps: 0, less: 'Left lamp', more: 'Right lamp', at: at('garden', 2.9, 1.3, 6.1) },
  top: { name: 'Top window', sees: [0, 2], lamps: 1, less: 'Floor lamp', more: 'Ceiling lamp', at: at('garden', 0, 1.3, 11.6) },
};
export const PORT_IDS = Object.keys(PORTS);
// what's dark in a window: something is there, at some depth
export function shadowIn(port, a, b) { const { sees, lamps } = PORTS[port]; for (let d = 0; d < POT; d++) { const c = [0, 0, 0]; c[sees[0]] = a; c[sees[1]] = b; c[lamps] = d; if (blockedAt(c)) return true; } return false; }
export const KNOTS = [6, 11]; // after this many steps it holds on, and won't wilt any further back
export const BEAN_ANSWER = []; // the steps, worked out just below
{ // the shortest way through (there's only one)
  const key = (c) => c.join(), from = new Map([[key(BEAN_START), null]]), todo = [BEAN_START];
  while (todo.length && !from.has(key(BEAN_GOAL))) { const c = todo.shift(); for (const ax of [0, 1, 2]) for (const s of [1, -1]) { const q = [...c]; q[ax] += s; if (q[ax] < 0 || q[ax] >= POT || blockedAt(q) || from.has(key(q))) continue; from.set(key(q), [c, ax, s]); todo.push(q); } }
  for (let c = BEAN_GOAL; from.get(key(c)); c = from.get(key(c))[0]) BEAN_ANSWER.unshift(from.get(key(c)).slice(1));
}

// ---------- The heater wire (outside, on the truss) ----------
export const TRUSS = { n: [4, 2, 3], from: [24, 11.7, -3], step: 3 };
export const trussAt = (i) => [TRUSS.from[0] + (i % 4) * TRUSS.step, TRUSS.from[1] + (Math.floor(i / 4) % 2) * TRUSS.step, TRUSS.from[2] + Math.floor(i / 8) * TRUSS.step];
export const WIRE_START = 8;
export const WIRE_ANSWER = [8, 12, 4, 0, 8, 9, 10, 11, 15, 14, 10, 18, 22, 23, 19, 18, 17, 16, 20, 21, 17, 9, 1];
// every strut: [a, b, hot]. The wire goes over each one once, hot and cold in turn, starting hot
export const STRUTS = WIRE_ANSWER.slice(1).map((b, i) => [Math.min(WIRE_ANSWER[i], b), Math.max(WIRE_ANSWER[i], b), i % 2 === 0]);
export const strutOf = (a, b) => STRUTS.findIndex(([p, q]) => p === Math.min(a, b) && q === Math.max(a, b));
export const CLIPS = [...new Set(WIRE_ANSWER)].sort((a, b) => a - b);

// ---------- The party line: a message with one word in each module ----------
export const CALLS = [
  { ring: 'OUTER', words: ['FOR', 'OUTER', 'RING', 'COUNT', 'SPACESUITS,', 'ADD', 'WATER', 'TANKS,', 'THEN', 'SUBTRACT', 'EXERCISE', 'BICYCLES'] },
  { ring: 'MIDDLE', words: ['FOR', 'MIDDLE', 'RING', 'TAKE', 'THE', 'BATTERIES', 'AND', 'HALVE', 'THEM,', 'PLUS', 'ODD', 'SOCKS'] },
  { ring: 'INNER', words: ['INNER', 'RING:', 'WARDROOM', 'CHAIRS', 'TIMES', 'TWO,', 'MINUS', 'TOMATOES', 'STILL', 'ON', 'THE', 'LOOSE'] },
];
export const COUNTS = { suits: 5, tanks: 6, bikes: 3, batteries: 8, socks: 3, chairs: 7, tomatoes: 4 };
export const COLLAR_ANSWER = [COUNTS.suits + COUNTS.tanks - COUNTS.bikes, COUNTS.batteries / 2 + COUNTS.socks, COUNTS.chairs * 2 - COUNTS.tomatoes];
export const WORD_MS = 1500, LEAD_MS = 2000;
export const CALL_MS = LEAD_MS + 12 * WORD_MS;
export const COMMS_DESK = at('comms', -4.6, 1.2, 8.2);
export const COLLAR = at('berth', -3.6, 1.5, 11.8);
export const COLLAR_STEPS = 12, COLLAR_JAM_MS = 12000;
export const speakerAt = (id) => at(id, -2.3, 2.4, 0.05);
// the four that got away (one of them did it)
export const TOMATOES = [at('power', 3.3, 1.75, 11.3), at('lab', -5, 3.6, 10.8), [4.6, 17.6, -4.4], at('gym', -5.2, 3.5, 2)];

// ---------- Trim: everybody is ballast ----------
export const MIDDLE = [0, 8.4, 0];
// Each handle: how far it is from the Hub's middle, in arm's lengths: [starboard, up, aft]
export const HANDLES = [[2, 3, 1], [-2, 3, -1], [1, 3, -2], [-1, 2, 2], [2, 1, -1], [-2, 1, 1], [1, 1, 2], [-1, 1, -2], [2, -1, 1], [-2, -1, -1], [-1, -1, 2], [1, -1, -2], [2, -3, -1], [-2, -2, 1], [1, -3, 2], [-1, -3, -2]];
export const handleAt = (i) => { const [x, y, z] = HANDLES[i]; return [Math.abs(x) === 2 ? x * 2.95 : x * 2.8, MIDDLE[1] + y * 2.6, Math.abs(z) === 2 ? z * 2.95 : z * 2.8]; };
// How far off balance the station is, for this many people (more than seven: the rest can point)
const LOADS = { 1: [-2, 1, -1], 2: [1, -1, 1], 3: [-1, -2, 2], 4: [2, -1, 2], 5: [-1, -2, 4], 6: [-1, -1, 5], 7: [-3, -1, -6] };
export const grips = (people) => Math.max(1, Math.min(7, people));
export const loadFor = (people) => LOADS[grips(people)];
export const balance = (people, held) => held.reduce((v, h) => v.map((x, i) => x + HANDLES[h][i]), [...loadFor(people)]);
export const TRIM_MS = 3000;

// ---------- The arm ----------
export const ARM = { base: [18.9, 5.3, -4.6], upper: 6.4, fore: 5.8, step: (3 * Math.PI) / 180, parked: [-24, 26, -48], min: [-30, -10, -52], max: [40, 32, 0] };
export const JOINTS = [ // each desk moves one joint, and reads a gauge that depends on the others
  { id: 'swing', name: 'Swing', module: 'comms', gauge: 1, gaugeName: 'HEIGHT', less: 'low', more: 'high', at: at('comms', 0, 1.2, 10.4) },
  { id: 'lift', name: 'Lift', module: 'airlock', gauge: 2, gaugeName: 'SIDE', less: 'to port of it', more: 'past it', at: at('airlock', -4.4, 1.2, 5.4) },
  { id: 'bend', name: 'Bend', module: 'berth', gauge: 0, gaugeName: 'REACH', less: 'short', more: 'long', at: at('berth', 3.4, 1.2, 10.4) },
];
export function handOf([a, b, c]) { // where the arm's hand is, for these three settings
  const s = ARM.step, h = ARM.upper * Math.cos(b * s) + ARM.fore * Math.cos((b + c) * s);
  return [ARM.base[0] + h * Math.cos(a * s), ARM.base[1] + ARM.upper * Math.sin(b * s) + ARM.fore * Math.sin((b + c) * s), ARM.base[2] + h * Math.sin(a * s)];
}
export const elbowOf = ([a, b]) => { const s = ARM.step, h = ARM.upper * Math.cos(b * s); return [ARM.base[0] + h * Math.cos(a * s), ARM.base[1] + ARM.upper * Math.sin(b * s), ARM.base[2] + h * Math.sin(a * s)]; };
// The Pelican hangs on one spot and swings slowly fore and aft of it
export const DRIFT = { at: [26.6, 6.2, 2.2], swing: 2.4, ms: 36000 };
export const PIN = 1.6; // the grapple pin sits this far above the capsule's middle
export const pinNow = (now) => [DRIFT.at[0], DRIFT.at[1], DRIFT.at[2] + DRIFT.swing * Math.sin((now / DRIFT.ms) * Math.PI * 2)];
export const DOCKED = [20.2, 2.95, 0]; // where the pin is when she's home
export const SNARE_REACH = 0.8, LATCH_REACH = 0.6;
export const SNARE = at('command', 0, 1.2, 9.6);
export const SNARE_JAM_MS = 8000;
export const RATE = { catch: 8, berth: 1.4 }; // clicks a second: slow with six tons on the end
export const CATCH_ANSWER = [14, 12, -22], BERTH_ANSWER = [25, 11, -43];
export const HATCH = at('berth', 0, 1.5, 11.9);

// ---------- The airlock ----------
export const LOCK = { from: 7.6, to: 12, half: 2.2 }; // the chamber at the module's far end (w)
export const LOCK_MS = 2600;
export const LOCK_BUTTONS = { in: at('airlock', 2.9, 1.4, 7.5), mid: at('airlock', 2.1, 1.4, 9.8), out: [19, 7.8, 2.1] };

// ---------- Time ----------
export const ORBIT_MIN = 90;

// ---------- Words ----------
export const NOTES = {
  handover: { title: 'Handover', where: 'Quarters', at: at('quarters', -2.3, 1.5, 0.05), text: 'Good morning, Crew 19!\n\nWe caught the early ferry home. She\'s all yours. Three things.\n\nOne: the Pelican arrives in one orbit, 90 minutes. She has a passenger. Catch her with the arm.\n\nTwo: something bumped the SLEEP button on our way out, so the station has dozed off. She only wakes up a few rooms at a time. Wake the ones you need, let the others nap.\n\nThree: the passenger is ODILE. She designed every bolt of this place and wrote every label, and in thirty years she has never once been up here to see it. Please don\'t tell her it\'s asleep. She\'ll worry.\n\nDelphine, for Crew 18' },
  cards: { title: 'Six postcards', where: 'Wardroom', at: at('wardroom', -5.85, 1.7, 4), text: 'Pinned up by the old crew. Each was written in bed, lying on your back, zipped in and looking straight out into the room.\n\nANOUK: "Freya\'s wall is on my left."\nBASIL: "The wall with the door is on my right. Freya\'s wall is on my left."\nCOSMO: "Basil\'s wall is on my left."\nDELPHINE: "I look straight across the room at Freya."\nEMEKA: "Nobody ever asks me."\nFREYA: "Basil\'s wall is on my left."' },
  upright: { title: 'Which way is up', where: 'Command', at: at('command', -5.85, 1.7, 5), text: 'There\'s no up in space, so I picked one. O.\n\nThe EARTH belongs under the Hub, filling the big floor window.\nThe SUN belongs to starboard, shining on the wings.\n\nEach thruster only pushes one way, a quarter turn at a time, and it\'s too hot to fire twice running. There\'s gas for five puffs. Then the gyros lose patience and swing her back to where she started.' },
  wire: { title: 'The heater wire', where: 'Airlock', at: at('airlock', -5.85, 1.7, 3), text: 'The solar wings are frozen shut. The heater wire has to go over EVERY strut of the truss exactly ONCE.\n\nStart at the green clip. Hot struts are orange and cold ones are blue: take them in turn, hot, cold, hot, cold, or the wire cooks.\n\nBuddy rule: nobody clips twice running. One holds the end, the other clips the next corner.\n\nThe Airlock has to be awake to feed it. If you get stuck, unclip and go back (Q). You will get stuck. O.' },
  bean: { title: 'About the bean', where: 'Greenhouse', at: at('garden', 5.85, 1.7, 3), text: 'He makes our air, so be nice.\n\nHe has no idea which way is up. He grows one step toward whichever lamp you light. If he bumps into something he sulks and shrinks back to his last knot.\n\nThe glass is frosted, but there are three windows. Something dark in a window means there\'s a peg there SOMEWHERE along that line. A spot only has a peg in it if ALL THREE windows are dark there. If even one is clear, it\'s empty.\n\nHe wants to get to the round sensor. O.' },
  net: { title: 'The cargo net', where: 'Cargo Hold', at: at('cargo', -4.4, 1.6, 0.05), text: 'Nothing weighs anything in here, but nothing stops by itself either. Give a crate a push and it goes until it hits something. You can push it away (E) or pull it toward you (R).\n\nThe docking adapter has to come to rest in the green gate, up on the port side. The striped posts are bolted down. The other crates aren\'t. That\'s a hint. O.' },
  party: { title: 'The party line', where: 'Comms', at: at('comms', -5.85, 1.7, 4), text: 'When a ship calls, every module says ONE word of the message, in order, module 1 to module 12. I thought it would be charming. It is not charming.\n\nA sleeping module can\'t hear. It just hisses. So if you can\'t wake the whole station, play the call again with different rooms awake. Each speaker remembers its last word.\n\nNobody can touch the breakers while a call is coming in. O.' },
  trim: { title: 'Trim', where: 'The Hub', at: at('quarters', -2.3, 1.5, -0.45), text: 'The arm is strong and the station is light. Before you use it, balance her, or it\'ll wave US about instead.\n\nThe brass ball in the middle of the Hub shows which way she\'s heavy. Everybody grab a handle and hold on. The tag on each handle says how far it pulls the ball, and which way. Get the ball to the exact middle, all together. O.' },
  arm: { title: 'The arm', where: 'Airlock', at: at('airlock', 5.85, 1.7, 4), text: 'Three desks, three joints: Swing in Comms, Lift in the Airlock, Bend in the Berth. The snare is in Command.\n\nI ran out of cable, so every desk reads the wrong gauge. Comms moves the Swing but reads the HEIGHT. The Airlock moves the Lift but reads the SIDE. The Berth moves the Bend but reads the REACH.\n\nYou\'ll have to talk to each other. I\'ve decided that\'s a feature. O.' },
};
export const POSTCARDS = [['Anouk', 'Freya\'s wall is on my left.'], ['Basil', 'The wall with the door is on my right. Freya\'s wall is on my left.'], ['Cosmo', 'Basil\'s wall is on my left.'], ['Delphine', 'I look straight across the room at Freya.'], ['Emeka', 'Nobody ever asks me.'], ['Freya', 'Basil\'s wall is on my left.']];
// Odile's labels: [module or 'hub', u, v, w, wall, text]. wall: left, right, end, door
export const LABELS = [
  ['power', 2.7, 2.3, 0, 'end', 'SLEEP. DO NOT PRESS. I mean it. O.'], ['power', -5.9, 2.92, 4.5, 'left', 'BATTERIES. All eight are happy. Don\'t look at them like that. O.'],
  ['gym', 5.9, 2.8, 4, 'right', 'BICYCLES. They go nowhere, very fast. O.'], ['gym', -5.9, 2.6, 8.6, 'left', 'THE TREADMILL is on the wall. It doesn\'t know. O.'],
  ['water', 5.9, 2.9, 4.2, 'right', 'YESTERDAY\'S TEA. Also tomorrow\'s. O.'], ['water', -5.9, 2.6, 8, 'left', 'If it wobbles, it\'s water. If it wobbles and it\'s green, call me. O.'],
  ['wardroom', 5.9, 2.7, 4, 'right', 'NO CRUMBS. A crumb up here is forever. O.'], ['wardroom', 4.35, 2.6, 0, 'end', 'Best table in the universe. Book ahead. O.'],
  ['command', 5.9, 2.7, 4, 'right', 'THE GOOD CHAIR. Take turns. O.'], ['command', 4.0, 3.4, 0, 'end', 'If a light is blinking, that\'s normal. If ALL of them are, that\'s a party. O.'],
  ['comms', 5.9, 2.7, 4, 'right', 'SPEAK CLEARLY. Space is big. O.'], ['lab', 5.9, 2.7, 3.6, 'right', 'Do not taste the science. O.'],
  ['lab', -5.9, 2.7, 8, 'left', 'This drawer sticks. So does everything in it. O.'], ['garden', -5.9, 2.75, 3, 'left', 'TOMATOES. Escape artists, the lot of them. O.'],
  ['quarters', 5.9, 1.2, 9.2, 'right', 'ODD SOCKS. Their partners went home on the ferry. O.'], ['airlock', 5.9, 2.75, 6.2, 'right', 'Pockets? O.'],
  ['airlock', -5.9, 2.9, 5.6, 'left', 'FIVE SUITS, ten arms. Count both. O.'], ['berth', 5.9, 2.7, 4, 'right', 'WELCOME MAT goes here. (Never got one.) O.'],
  ['berth', -5.9, 2.7, 4, 'left', 'Knock first. It\'s only polite. O.'], ['cargo', 5.9, 2.9, 1, 'right', 'This way up. Ha. O.'],
];
export const BOOK = [
  { title: 'The station', text: 'STATION HERON, a user\'s guide, by Odile Marchetti, who has never been.\n\nTwelve modules plug into the Hub, four on each deck, numbered 1 to 12 from the bottom. Cargo, Berth, Waterworks and Gym; Command, Airlock, Quarters and Wardroom; Power, Comms, Lab and Greenhouse.\n\nThere\'s no weight up here. In a room that\'s awake the floor is magnetic and your slippers stick to it. In a room that\'s asleep, in the Hub, the Cargo Hold and the Quarters, you float. Swim where you look: W goes where you\'re facing, Space goes up, C goes down.' },
  { title: 'Waking her up', text: `The station has only so much power. Every module needs some to be awake (the number on its breaker). You can wake or nap a module at the breaker by its door, in the Hub or just inside, or all of them at the big board in the Power Room.\n\nDesks and machines only work in a room that's awake. Reading, sleeping bags and airlock doors work anywhere.\n\nPut a system right and there's more power for everyone: ${SYSTEMS.filter((s) => s[2]).map(([, n, k]) => `${n.toLowerCase()} +${k}`).join(', ')}.\n\nThe Power Room never sleeps. Somebody has to watch the batteries.` },
  { title: 'The handover', text: 'Six beds, one on every wall, because why not. The old crew never signed out of them. Put each name card on the right bed and the station will know that they\'ve gone, and that you\'re the crew now. Until then the desk in Command and the thrusters won\'t listen to you.\n\nThey left postcards in the Wardroom about who slept where. Remember that "left" depends on who\'s talking, and that some of them were upside down.' },
  { title: 'Right way up', text: 'She\'s rolled over in her sleep. Look out of the windows: fore, aft, port and starboard at the far ends of the modules, zenith in the dome of the Hub and nadir in its floor. What belongs where is on the wall in Command.\n\nPitch is in the Gym, roll in the Waterworks, yaw in the Power Room. There\'s a small model of the station in the Lab that you can turn as much as you like.' },
  { title: 'The rest of it', text: 'CARGO: slide the docking adapter to the gate.\nGREENHOUSE: grow the bean to its sensor.\nOUTSIDE: thread the heater wire, and the wings open.\nCOMMS: works once the antenna sees the Earth, so get her upright first. The Pelican will call with the settings for the docking collar.\nBERTH: set the collar. It needs the adapter.\n\nThe notes on the walls explain each one, and whatever anybody reads is copied into this book.' },
  { title: 'Catching a ship', text: 'When all six systems are right:\n\nTRIM the station. Everybody holds a handle in the Hub until the brass ball sits in the middle.\n\nCATCH the Pelican. Three desks, one arm. Somebody in Command closes the snare when the hand is right over the pin. She swings slowly fore and aft, so wait for her.\n\nBERTH her. The arm is slow with six tons on it. All three gauges near zero, then latch her at the hatch in the Berth.\n\nThen open the hatch. And tidy up a bit first.' },
];
export const BRAM = {
  start: 'A radio crackles. "Heron, this is Bram on the ground. Morning! Good news, you\'re in space. Bad news, everything else. First things first: roll call. The door wants the number on YOUR back. You can\'t see it. Somebody else can."',
  out: '"There you go! Now, she\'s only got enough power to wake a few rooms at once. Every module has a breaker by its door. Pick your favorites. And don\'t tell Odile."',
  bunks: '"Handover complete. Crew 18 is officially out of bed, and Command and the thrusters are officially yours."',
  cargo: '"That\'s the adapter in the gate. It\'s sliding round to the Berth now. Somebody left a spare battery in the box, too."',
  bean: '"The bean\'s made it! Breathe in. That\'s him, that is."',
  truss: '"Oh, look at THAT. Both wings. She looks like a proper heron now."',
  attitude: '"Earth\'s under your feet, Sun\'s on the wings. My coffee\'s stopped looking sideways, too. Comms can see us now: the Pelican\'s trying to call."',
  party: '"Collar\'s set. Outer, middle, inner. That\'s exactly how Odile likes it. Not that she knows."',
  six: '"All six! Right. Before you wave that arm about, somebody has to balance her. Everybody to the Hub, and grab a handle."',
  trim: '"Perfectly level. Don\'t anybody sneeze. The Pelican\'s on your starboard side: get to the three arm desks, and one of you to Command for the snare."',
  caught: '"SHE\'S GOT HER! Gently now. Six tons, and one very excited lady. Bring her in to the Berth, all three gauges to zero."',
  docked: 'CLUNK. A long, soft hiss. The light over the hatch turns green. Somebody knocks, politely, from the other side.',
  half: '"Half an orbit gone, Heron. The Pelican\'s over the Pacific, and Odile\'s asking if you can see her yet."',
  low: '"That\'s your ninety minutes. Don\'t panic: she\'ll go once round and try again. I told Odile it was the scenic route."',
  won: 'The hatch swings open. A small woman with silver hair floats in upside down, holding a doormat.',
  hello: '"I drew this door," says Odile. "Four hundred times." She touches the frame, and the label on it, which is in her own handwriting. "It\'s bigger than I drew it."',
  sunrise: 'Then the Sun comes up over the edge of the Earth, the first of sixteen today, and nobody says anything for a while.',
};
export const HINTS = [
  { id: 'roll', name: 'Roll call', hints: ['Nobody can read their own back. Turn round for each other.', 'Everyone types their own number at the panel by the door, so somebody has to read it out to them.', 'The panel lists who\'s still missing. The door opens when everybody\'s in.'] },
  { id: 'bunks', name: 'The handover', hints: ['The postcards are in the Wardroom (module 8). Lie down in each bed in your head: on your back, looking into the room, with your head at the pillow. Then see which wall is on your left.', 'Start with Basil: only one bed has the door\'s wall on the right AND the wall Freya could have on its left. Delphine and Freya are on walls that face each other.', () => `${CREW.map((n) => `${n}: ${BUNKS.find((b) => b.id === BUNKS_ANSWER[n]).name.replace('the bunk ', '')}`).join('. ')}.`] },
  { id: 'cargo', name: 'The docking adapter', hints: ['The gate is in the top layer on the port side. Something has to stop the adapter there: think about what it would bump into, and go backward from that.', 'Two of the other crates have to move first. A crate that\'s in the way can also be the thing that stops you.', () => `One way: ${CRATES_STEPS.map(([k, d]) => `${CRATES.find((c) => c.id === k).name.replace(/^the |^a crate of /, '')} ${DIR_NAME[d.join()]}`).join(', then ')}.`] },
  { id: 'bean', name: 'The air plant', hints: ['One person at each window. Each one can see two directions and steers the third, so nobody can do it alone: ask before you light a lamp.', 'For each spot, all three have to say "dark" before there\'s really a peg. If anybody\'s window is clear there, the bean fits. He ties a knot at 6 steps and at 11.', () => `From the start: ${beanWords()}.`] },
  { id: 'truss', name: 'The solar wings', hints: ['Every strut once, orange and blue in turn, starting on orange. A corner with only one way out has to be the last stop: find it.', 'The wire ends at the corner next to the start, on the lower rail. Do the loop on the near side of the truss first, before you head outward.', () => `Clips in order: ${WIRE_ANSWER.map((i) => CLIPS.indexOf(i) + 1).join(', ')}.`] },
  { id: 'attitude', name: 'Right way up', hints: ['Send somebody to look out of each side. The Earth has to end up at the bottom and the Sun to starboard. Then the other four are right by themselves.', 'Practice on the model in the Lab: five quarter turns, never the same thruster twice running.', 'Roll, pitch, yaw, pitch, yaw. Roll is in the Waterworks, pitch in the Gym, yaw in the Power Room.'] },
  { id: 'party', name: 'The collar', hints: ['Three calls, twelve words each. Wake as many modules as you can, play a call from Comms, then nap those and wake the others and play it again. The words stay on the speakers.', 'Outer: the spacesuits in the Airlock plus the tanks in the Waterworks, minus the bicycles in the Gym. Middle: half the batteries in the Power Room, plus the odd socks in the Quarters. Inner: twice the Wardroom\'s chairs, minus the loose tomatoes.', () => `Outer ${COLLAR_ANSWER[0]}, middle ${COLLAR_ANSWER[1]}, inner ${COLLAR_ANSWER[2]}.`] },
  { id: 'trim', name: 'Trim', hints: ['The board under the ball shows how far off she is: so much to starboard or port, up or down, fore or aft. The handles have to add up to exactly the opposite.', 'Every handle pulls the ball its own way: read the tags aloud. Pick the biggest number first and find handles that cancel it, then mend the smaller ones.', (people) => `With ${people} aboard: handles ${trimAnswer(people).map((h) => h + 1).join(', ')}, one person each.`] },
  { id: 'catch', name: 'The arm', hints: ['One at each desk. Say your number out loud and let somebody else fix it: Swing changes SIDE most, Lift changes HEIGHT, Bend changes REACH.', 'Get HEIGHT and REACH near zero first. SIDE goes up and down by itself, because she\'s swinging: stop the arm in the middle of her swing.', () => `Swing ${CATCH_ANSWER[0]}, Lift ${CATCH_ANSWER[1]}, Bend ${CATCH_ANSWER[2]}. Then close the snare in Command when SIDE is near zero.`] },
  { id: 'berth', name: 'Bringing her in', hints: ['The same three desks, but she\'s heavy: a click takes a moment. Don\'t chase it, wait for the arm to stop.', 'She has to come round toward the station: a lot more Swing, and fold the elbow (Bend) in.', () => `Swing ${BERTH_ANSWER[0]}, Lift ${BERTH_ANSWER[1]}, Bend ${BERTH_ANSWER[2]}. Then latch her at the hatch in the Berth.`] },
];
export const hintText = (id, level, people = 3) => { const h = HINTS.find((x) => x.id === id).hints[level - 1]; return typeof h === 'function' ? h(people) : h; };
const AXIS_WORD = [['left', 'right'], ['down', 'up'], ['near', 'far']];
export function beanWords() { const out = []; for (const [ax, s] of BEAN_ANSWER) { const w = AXIS_WORD[ax][s > 0 ? 1 : 0], l = out.at(-1); if (l?.[0] === w) l[1]++; else out.push([w, 1]); } return out.map(([w, n]) => (n > 1 ? `${w} ${n}` : w)).join(', '); }
export const DIR_NAME = { '1,0,0': 'to starboard', '-1,0,0': 'to port', '0,1,0': 'up', '0,-1,0': 'down', '0,0,1': 'aft', '0,0,-1': 'fore' };
export const DIRS = Object.keys(DIR_NAME).map((k) => k.split(',').map(Number));
const TRIMS = {};
export function trimAnswer(people) { // the handles that balance her, as few as there are hands
  const n = grips(people); if (TRIMS[n]) return TRIMS[n];
  const go = (from, left, v, set) => { if (!left) return v.every((x) => x === 0) ? set : null; for (let i = from; i <= HANDLES.length - left; i++) { const r = go(i + 1, left - 1, v.map((x, a) => x + HANDLES[i][a]), [...set, i]); if (r) return r; } return null; };
  return (TRIMS[n] = go(0, n, loadFor(n), []));
}
// The crates' shortest way, worked out once (the tests check it)
export const CRATES_STEPS = [['adapter', [1, 0, 0]], ['adapter', [0, 0, 1]], ['soup', [1, 0, 0]], ['soup', [0, 0, -1]], ['adapter', [0, 1, 0]], ['adapter', [0, 0, -1]], ['adapter', [-1, 0, 0]]];
