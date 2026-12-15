// Many Hands (map 11): the words, numbers and places. Pure data, shared by the rules (host) and
// the client. The design is design/maps/11-many-hands.md.
// Units are meters; +x east, +z south, y up. The ford is south, the Hall north of the courtyard,
// the vine tower west of the Hall, the fruit grove east, the water terraces north.

// ---------- The clock: the three o'clock rain ----------
export const START_CLOCK = 14 * 60; // 2:00 p.m., in minutes after midnight
export const RAIN_MINUTES = 60; // it rains at 3:00
export const clockText = (minutesAfterMidnight) => {
  const m = Math.floor(minutesAfterMidnight);
  const h = Math.floor(m / 60), mm = m % 60;
  return `${((h + 11) % 12) + 1}:${String(mm).padStart(2, '0')}`;
};

// ---------- Lumari numbers: hands ----------
// One hand shows 0 to 4 raised fingers (a fist is 0). Two hands, one over the other: the top
// counts fives, the bottom counts ones. 0..24.
export const toHands = (n) => [Math.floor(n / 5), n % 5];
export const fromHands = ([top, bottom]) => top * 5 + bottom;
// What a single hand reads as on its own (numbers under 5 are written with one hand)
export const handsText = (n) => (n < 5 ? `a single ${n}` : `${Math.floor(n / 5)} over ${n % 5}`);

// The courtyard's market frieze: baskets with their numbers carved beside them (the lesson)
export const MARKET = [3, 8, 12, 19, 5];
// The gate's lintel: three baskets with no numbers. Count the fruit, set the dials in hands.
export const GATE = [14, 9, 21];
// The Gift Box: Win's age, the seats, the monkeys, the hands
export const BOX = [7, 10, 6, 4];

// ---------- Places ----------
export const AREAS = {
  ford: { x0: -14, x1: 14, z0: 22, z1: 36 },
  courtyard: { x0: -8, x1: 8, z0: 10, z1: 22 },
  hall: { x0: -10, x1: 10, z0: -8, z1: 10 },
  tower: { x0: -18, x1: -10, z0: -5, z1: 5 },
  grove: { x0: 10, x1: 22, z0: -8, z1: 10 },
  terraces: { x0: -10, x1: 10, z0: -26, z1: -8 },
};
export const RIVER = { x0: -14, x1: 14, z0: 26, z1: 29 };
export const FINISH = { x0: -14, x1: 14, z0: 29.2, z1: 36 }; // across the ford, on Win's side
export const GATE_GAP = { x0: -1.6, x1: 1.6 }; // in the Hall's south wall (z = 10)
export const TERRACE_DOOR = { x0: -1.5, x1: 1.5 }; // the Hall's north door (z = -8)
export const TOWER_ARCH = { z0: -1.6, z1: 1.6 }; // x = -10
export const GROVE_ARCH = { z0: -1.6, z1: 1.6 }; // x = 10
export const WIN = { at: [3.2, 32.4], basket: [1.8, 31.6] };
export const TABLE = { x: 0, z: 1, r: 1.5, seatR: 2.45 };

export const inBox = (b, [x, z]) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1;
export function areaAt(pos) {
  for (const [name, b] of Object.entries(AREAS)) if (inBox(b, pos)) return name;
  return null;
}

// ---------- The council table ----------
// Ten seats, clockwise from the door. The four stone hands go back in their own seats; four of
// the other six take a sitter and two stay empty.
export const TRADES = ['weaver', 'cook', 'drummer', 'farmer', 'builder', 'healer', 'fisher', 'child', 'potter', 'storyteller'];
export const TRADE_NAMES = {
  weaver: 'Weaver', cook: 'Cook', drummer: 'Drummer', farmer: 'Farmer', builder: 'Builder',
  healer: 'Healer', fisher: 'Fisher', child: 'Child', potter: 'Potter', storyteller: 'Storyteller',
};
export const HAND_SEATS = ['weaver', 'drummer', 'healer', 'potter'];
export const SITTERS = ['cook', 'farmer', 'fisher', 'child']; // the answer
export const EMPTY = ['builder', 'storyteller'];
// seat k's place: round the table, seat 1 (the Weaver) nearest the gate
export function seatAt(k) {
  const a = (k * Math.PI * 2) / TRADES.length;
  return [TABLE.x + Math.sin(a) * TABLE.seatR, TABLE.z + Math.cos(a) * TABLE.seatR];
}
export const seatIndex = (trade) => TRADES.indexOf(trade);
export const neighbors = (trade) => {
  const i = seatIndex(trade), n = TRADES.length;
  return [TRADES[(i + n - 1) % n], TRADES[(i + 1) % n]];
};
// The four carved rules, as the checker reads them: true if a seating (a set of the trades
// present) keeps the rule
export const RULES = [
  { id: 'arrow', a: 'cook', b: 'farmer', text: 'The Cook only comes if the Farmer comes.', keep: (s) => !s.has('cook') || s.has('farmer') },
  { id: 'seesaw', a: 'builder', b: 'farmer', text: 'The Builder or the Farmer came, never both.', keep: (s) => s.has('builder') !== s.has('farmer') },
  { id: 'crossed', a: 'fisher', b: 'storyteller', text: 'The Fisher and the Storyteller never came together.', keep: (s) => !(s.has('fisher') && s.has('storyteller')) },
  { id: 'linked', a: 'child', b: null, text: 'The Child never sits next to an empty seat.', keep: (s) => !s.has('child') || neighbors('child').every((t) => s.has(t)) },
];
export const SYMBOLS = {
  arrow: 'an arrow from one to the other: "only comes if"',
  seesaw: 'a seesaw: "one or the other, never both"',
  crossed: 'crossed arms: "never together"',
  linked: 'linked hands: "never next to an empty seat"',
};

// ---------- The monkeys and what they hold ----------
export const KINDS = ['shiny', 'jingly', 'soft', 'round', 'feathery', 'sweet'];
export const ITEMS = {
  jam: { name: 'the jar of peach jam', short: 'Peach jam', kind: 'sweet', home: 'basket' },
  whistle: { name: 'the clay whistle', short: 'Clay whistle', kind: 'clay', home: 'basket' },
  clayhand: { name: 'the little clay hand', short: 'Little clay hand', kind: 'clay', home: 'basket' },
  scarf: { name: 'Win\'s scarf', short: 'Win\'s scarf', kind: 'soft', home: 'basket' },
  bead: { name: 'a turquoise bead', short: 'Turquoise bead', kind: 'shiny', home: 'well' },
  mango: { name: 'a ripe mango', short: 'Ripe mango', kind: 'sweet', home: null }, // falls from the tree
  feather: { name: 'a long green feather', short: 'Parrot feather', kind: 'feathery', home: null }, // the parrots drop it
  bracelet: { name: 'a shell bracelet', short: 'Shell bracelet', kind: 'jingly', home: null },
  ball: { name: 'a stone ball', short: 'Stone ball', kind: 'round', home: null },
  'hand-weaver': { name: 'the Weaver\'s stone hand', short: 'Weaver\'s stone hand', kind: 'stone', home: null },
  'hand-drummer': { name: 'the Drummer\'s stone hand', short: 'Drummer\'s stone hand', kind: 'stone', home: null },
  'hand-healer': { name: 'the Healer\'s stone hand', short: 'Healer\'s stone hand', kind: 'stone', home: null },
  'hand-potter': { name: 'the Potter\'s stone hand', short: 'Potter\'s stone hand', kind: 'stone', home: null },
};
export const GIFTS = ['jam', 'whistle', 'clayhand'];
// The vine tower's climb: stone steps round the inside walls (each 0.3 m up), then a balcony
// along the north wall. Boxes are solid from the ground to their top.
export const STEPS = [
  ...Array.from({ length: 6 }, (_, i) => ({ x0: -11.55 - 0.95 * i, x1: -10.6 - 0.95 * i, z0: 3, z1: 5, top: 0.3 * (i + 1) })),
  { x0: -18, x1: -16.3, z0: 3, z1: 5, top: 2.1 }, // the corner landing
  ...Array.from({ length: 8 }, (_, j) => ({ x0: -18, x1: -16, z0: 2.05 - 0.95 * j, z1: 3 - 0.95 * j, top: 2.4 + 0.3 * j })),
  { x0: -16, x1: -10, z0: -5, z1: -3, top: 4.8 }, // the balcony at the top
];
// Perches: where each monkey sits ([x, y, z], y = its feet) and its nook (the collection that
// shows what it likes)
export const MONKEYS = {
  pip: { name: 'Pip', look: 'big, with a white ruff', wants: 'jingly', holds: 'hand-drummer', at: [-17.55, 3.3, -0.3], area: 'tower',
    nook: 'Pip\'s nook: little bronze bells, a cowbell with no clapper, strings and strings of shells. Everything in it rattles.' },
  ringtail: { name: 'Ringtail', look: 'a striped tail, and a shell bracelet on one arm', wants: 'feathery', holds: 'bracelet', at: [-17.55, 2.1, 4.55], area: 'tower',
    nook: 'Ringtail\'s nook: a nest lined with feathers. Blue ones, green ones, a white one from a heron. A very soft, very fancy nest.' },
  sleepy: { name: 'Sleepy', look: 'curled up, hugging a stone ball', wants: 'shiny', holds: 'ball', at: [-13.0, 0.9, 4.55], area: 'tower',
    nook: 'Sleepy\'s nook: bottle tops, a spoon, a broken mirror, a brass button. Everything in it catches the light.' },
  baby: { name: 'Baby', look: 'tiny, right at the top of the tower', wants: 'soft', holds: 'hand-weaver', at: [-10.6, 4.8, -4.4], area: 'tower',
    nook: 'Baby\'s nook: a sock, a knitted mitten, a tuft of wool, a scrap of blanket. Everything in it is soft.' },
  grumpy: { name: 'Grumpy', look: 'frowning, on a low branch', wants: 'sweet', holds: 'hand-healer', at: [14.0, 1.9, -3.2], area: 'grove',
    nook: 'Grumpy\'s nook in the fork of the tree: sticky fruit stones, a honeycomb scrap, an empty sugar tin. Everything in it was once something sweet.' },
  twins: { name: 'the Twins', look: 'two of them, sharing one Potter\'s hand', wants: 'round', holds: 'hand-potter', at: [20.6, 1.7, 7.4], area: 'grove',
    nook: 'The Twins\' nook on the wall: marbles, seed pods, a ball of string, pebbles worn round in the river. Everything in it rolls.' },
};
export const SULK_SECONDS = 30;
export const SHAKES = 3; // shakes of the mango tree before a mango falls
export const PLACES = {
  basket: [1.8, 0.55, 31.6],
  well: [18.0, 0.25, -4.0],
  tree: [15.0, 0.1, 5.2],
  parrots: [20.9, 0.1, 2.8],
  box: [0, 0.4, 1],
};
export const PARROT_WALL = [21.8, 2.0, 2.8];
export const TREE = [15.0, 0, 5.2];
export const WELL = [18.0, 0, -4.0];

// ---------- The water terraces ----------
// Five forks; at each, the water splits evenly between the open ways. Gate 'd' is the drain.
export const NET = {
  spring: [['a', 'F1']],
  F1: [['b', 'F2'], ['c', 'F3'], ['d', 'drain']],
  F2: [['e', 'W'], ['f', 'F4']],
  F3: [['g', 'Z'], ['h', 'F4'], ['i', 'Y']],
  F4: [['j', 'X'], ['k', 'Y']],
};
export const FORK_ORDER = ['spring', 'F1', 'F2', 'F3', 'F4'];
export const GATES = ['b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k'];
export const BASINS = ['W', 'X', 'Y', 'Z'];
export const JARS = { W: 16, X: 4, Y: 4, Z: 8 }; // the marks, in jars (carved in hands)
export const OPEN_ANSWER = ['b', 'c', 'e', 'g', 'h', 'j', 'k']; // f, i and the drain shut
export const WATER_WAIT = 12; // seconds before the basins have drained and you can try again
// Where things are on the terraces (feet positions); the top terrace is 1.2 m up
export const TERRACE_Y = [{ z0: -14, z1: -8, y: 0 }, { z0: -20, z1: -14, y: 0.6 }, { z0: -26, z1: -20, y: 1.2 }];
export const terraceY = (z) => (TERRACE_Y.find((t) => z >= t.z0 && z <= t.z1) ?? TERRACE_Y[0]).y;
export const BASIN_NAMES = { W: 'Turtle basin', X: 'Frog basin', Y: 'Heron basin', Z: 'Fish basin' };
export const FORK_NAMES = { spring: 'the spring', F1: 'the top fork', F2: 'the west fork', F3: 'the east fork', F4: 'the low fork', drain: 'the drain' };
export const placeName = (n) => BASIN_NAMES[n] ? `the ${BASIN_NAMES[n]}` : FORK_NAMES[n];
// Each gate: the fork it leaves and where it goes
export const GATE_WAYS = Object.fromEntries(Object.entries(NET).flatMap(([from, ways]) => ways.map(([g, to]) => [g, { from, to }])));
export const gateLabel = (g) => `${FORK_NAMES[GATE_WAYS[g].from]} to ${placeName(GATE_WAYS[g].to)}`;
export const NODES = {
  spring: [0, -25.2], F1: [0, -22.8], F2: [-5, -17.6], F3: [5, -17.6], F4: [0, -13.2], drain: [9.4, -22.8],
  W: [-7.2, -10.6], X: [-2.6, -10.6], Y: [2.6, -10.6], Z: [7.2, -10.6],
};

// How the spring's water splits for a set of open gates: { W, X, Y, Z, drain } as fractions,
// or null if some fork has no way out (the channel brims over)
export function flows(open) {
  const isOpen = (g) => g === 'a' || open.includes(g);
  const inflow = { spring: 1 };
  const out = { W: 0, X: 0, Y: 0, Z: 0, drain: 0 };
  for (const n of FORK_ORDER) {
    const q = inflow[n] ?? 0;
    if (!q) continue;
    const ways = NET[n].filter(([g]) => isOpen(g));
    if (!ways.length) return null;
    for (const [, to] of ways) {
      if (to in out) out[to] += q / ways.length;
      else inflow[to] = (inflow[to] ?? 0) + q / ways.length;
    }
  }
  return out;
}
// Fill the basins: which reach their marks together, which overflow first, which fall short
export function fillResult(open) {
  const f = flows(open);
  if (!f) return { ok: false, brim: true, overflow: [], short: [...BASINS] };
  const total = BASINS.reduce((s, b) => s + JARS[b], 0);
  const times = Object.fromEntries(BASINS.map((b) => [b, f[b] > 0 ? JARS[b] / (f[b] * total) : Infinity]));
  const first = Math.min(...Object.values(times));
  const together = BASINS.every((b) => Math.abs(times[b] - first) < 1e-9);
  if (together && f.drain === 0) return { ok: true, overflow: [], short: [], drain: 0, f };
  const overflow = BASINS.filter((b) => Math.abs(times[b] - first) < 1e-9);
  const short = BASINS.filter((b) => !overflow.includes(b));
  return { ok: false, overflow, short, drain: f.drain, f };
}

// ---------- Win's 1912 diary (N) ----------
export const DIARY = [
  { title: 'June 3rd, 1912', text: 'I am 7 and this is my diary. We found it!! A big stone house in the jungle with HANDS carved everywhere. Father says it is called the Hall of Many Hands and the people were the Lumari. Mother says it is a THANK YOU house because they wanted visitors. The monkeys took my HAT.', note: 'Still haven\'t got that hat back. W.M., 1972' },
  { title: 'Numbers', text: 'The Lumari count with hands. A hand with fingers up. I worked it out: the top hand is TENS, and a fist means nothing at all. Father says "hmm".', note: 'Father said "hmm" because I was wrong, I think. Look at the market wall and count the fruit. W.M.' },
  { title: 'The monkeys', text: 'Six monkeys!! Pip is the big one with the white ruff. Ringtail has a stripy tail. Sleepy is always asleep. Baby lives right at the top. Grumpy lives in a tree and is grumpy. And the Twins share everything. Father says they take anything and give it back if you give them something they like BETTER. Every monkey has a nest full of its favorite things.', note: 'They\'ll be the great-grandchildren by now, I expect. Same tastes, I\'d bet. W.M.' },
  { title: 'The parrots', text: 'If you blow the little clay whistle at the parrot wall they all shout at once and FEATHERS come down. I got a green one.' },
  { title: 'The water', text: 'Up the back there are steps with water running down little stone roads and wooden doors you can shut. Mother says the water has to share itself out fairly or the Hall stays asleep. Each pool has a number in hands. I got very wet.' },
  { title: 'The table', text: 'Mother copied the pictures round the table. She thinks:\n· a seesaw means "one or the other"?\n· an arrow means "comes AFTER"??\nShe could not do the other two. You have to sit in the right chairs. Father sat in the wrong chair three times.', note: 'The east wall of the Hall explains the pictures, I think. Mother never saw it: it was all covered in vines then. W.M.' },
  { title: 'The box', text: 'We opened the box!! I left my drawing and an orchid and a letter. Father scratched our numbers under the table where the CHILD sits so the next ones can find them. He says nobody else will think to look under there except a child.' },
];

// ---------- Panels and signs ----------
export const BASKET_NOTE = 'Win\'s basket: the jar of peach jam, the clay whistle and the little clay hand (all three go in the Gift Box), and her spare scarf.';
export const WIN_LINES = {
  start: 'Win, in her folding chair with a thermos: "Off you go! Everything for the Box is in the basket. And mind those monkeys."',
  waiting: 'Win: "Is the Box open yet? No? Well, the rain won\'t wait. Neither will the lemonade."',
  gifted: 'Win: "You did it? Then get everyone down here, all of you, for a photo by the jeep!"',
  missing: (n) => `Win counts heads: "${n} missing! Not a photo without everybody. Go and fetch them."`,
};

// ---------- Hints: Win remembers more (three each, nudge to answer) ----------
export const HINTS = [
  { id: 'gate', name: 'The gate', hints: [
    'The market frieze on the courtyard\'s west wall is a counting lesson: each basket has its number carved beside it. Count the fruit and compare.',
    'A hand counts up to 4 with its fingers (a fist is 0). Two hands stacked: the top one counts FIVES, the bottom one counts ones. My diary was wrong about tens.',
    'The lintel\'s baskets hold 14, 9 and 21 fruit. Set the dials to 2 over 4, 1 over 4, and 4 over 1.',
  ] },
  { id: 'monkeys', name: 'The monkeys', hints: [
    'Each monkey only trades for one kind of thing. Look in each nook: it\'s a collection of that kind.',
    'Pip wants something jingly, Ringtail something feathery, Sleepy something shiny, Baby something soft, Grumpy something sweet and the Twins something round. Follow each chain back.',
    'Feather (whistle at the parrot wall) to Ringtail for the bracelet, bracelet to Pip for the Drummer\'s hand. Mango (shake the tree three times) to Grumpy. Scarf (my basket) to Baby. Bead (the dry well) to Sleepy for the ball, ball to the Twins.',
  ] },
  { id: 'water', name: 'The water', hints: [
    'At every fork the water splits evenly between the open ways. The basins must all reach their marks at the same moment, so each needs water in proportion to its jars.',
    'The marks are 16, 4, 4 and 8 jars, so the Turtle, Frog, Heron and Fish basins need shares of 4 : 1 : 1 : 2. Shut the drain. The Turtle basin needs half of everything on its own.',
    'Shut three gates: the top fork to the drain, the west fork to the low fork, and the east fork straight to the Heron basin. Leave the other seven open. Then open the spring.',
  ] },
  { id: 'council', name: 'The council', hints: [
    'The east wall explains the four pictures on the rim: a seesaw, an arrow, crossed arms and linked hands. Four seats take a sitter, two stay empty, and the four stone hands go in their own seats.',
    'The Builder or the Farmer, never both; the Cook only comes if the Farmer does; the Fisher and the Storyteller never together; the Child never sits beside an empty seat. Look who sits beside the Child.',
    'Leave the Builder\'s and the Storyteller\'s seats empty. Sit in the Cook\'s, the Farmer\'s, the Fisher\'s and the Child\'s seats.',
  ] },
  { id: 'box', name: 'The Gift Box', hints: [
    'Father scratched the numbers somewhere only a child would look.',
    'Sit in the Child\'s seat and look under the edge of the table: "Win\'s age, the seats, the monkeys, the hands." Write each in hands.',
    '7, 10, 6 and 4: 1 over 2, 2 over 0, 1 over 1, and a single 4 (0 over 4). Then put the jam, the whistle and the little clay hand in.',
  ] },
];
