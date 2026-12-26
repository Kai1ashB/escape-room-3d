// Olive Has the Keys (map 32): where everything stands, what's shuffled each game, and every word in it.
// The story and the puzzles are in design/maps/32-olive-has-the-keys.md. Meters; north is -z, the front doors are south.
import { pickOf, shuffled } from '../easy-rules.js';

export const HUB = 9; // half the side of the front hall
export const DOOR = 1.4; // half the width of a doorway
export const SPAWN = [0, 6.6];
export const COLUMN = 2.2; // the round turtle tank in the middle of the front hall
export const GIL = [5.7, 0, 7.4];
export const LOCK = [-3.2, 0, -8.7];
export const FRONT = [0, 0, 8.8];

// ----- Who lives here -----
export const TANKS = {
  starfish: { name: 'the starfish', title: 'Starfish', at: [-8.8, 0, 2.3] },
  seahorses: { name: 'the seahorses', title: 'Seahorses', at: [8.8, 0, 2.3] },
  turtles: { name: 'the turtles', title: 'Sea turtles', at: [0, 0, 2.4] },
  jellies: { name: 'the jellyfish', title: 'Jellyfish', at: [-19.7, 0, 5.3] },
  reef: { name: 'the clownfish', title: 'Clownfish', at: [19.7, 0, 5.3] },
};
export const TANK_IDS = Object.keys(TANKS);
export const COUNTED = ['starfish', 'seahorses', 'turtles'];
const COUNTS = { starfish: [3, 7], seahorses: [3, 7], turtles: [3, 5] };

// ----- Where Olive hides: in each hall, one thing that isn't there otherwise is her -----
export const HALLS = [
  { id: 'jelly', name: 'the Jelly Hall', toward: 'west, to the jellyfish', door: [-10, 0, 0], spots: [
    { id: 'beanbag', name: 'beanbag', at: [-12.3, 0, 4.4], says: 'A beanbag. You sit down in it. It takes a while to get up again.' },
    { id: 'lamp', name: 'floor lamp', at: [-16.8, 0, 4.7], says: 'A floor lamp. You turn it off and on. It\'s very good at being a lamp.' },
    { id: 'fern', name: 'potted fern', at: [-18.3, 0, -4.7], says: 'A fern. It\'s made of plastic, so at least somebody waters it by mistake.' },
    { id: 'can', name: 'trash can', at: [-13.6, 0, -4.8], says: 'A trash can. Inside: one juice box. Not one octopus.' },
    { id: 'stack', name: 'pile of cushions', at: [-15.4, 0, 0.2], says: 'Four cushions. You lift every one of them. Under the last one is a mitten.' },
  ] },
  { id: 'reef', name: 'the Reef Hall', toward: 'east, to the clownfish', door: [10, 0, 0], spots: [
    { id: 'helmet', name: 'diving helmet', at: [12.3, 0, 4.5], says: 'A diving helmet from 1921. You knock. Nobody\'s in.' },
    { id: 'chest', name: 'treasure chest', at: [16.9, 0, 4.7], says: 'A treasure chest. The treasure is a sign: PLEASE DO NOT SIT ON THE TREASURE CHEST.' },
    { id: 'whale', name: 'plush whale', at: [18.2, 0, -4.7], says: 'A plush whale. You hug it, to be sure. It\'s a whale.' },
    { id: 'gumball', name: 'gumball machine', at: [13.4, 0, -4.8], says: 'A gumball machine. It takes quarters. It doesn\'t have arms.' },
    { id: 'barrel', name: 'barrel', at: [15.4, 0, -0.1], says: 'A barrel. It says FISH. You believe it and move on.' },
  ] },
  { id: 'deep', name: 'the Deep Room', toward: 'north, through the tunnel', door: [0, 0, -19], spots: [
    { id: 'bucket', name: 'mop bucket', at: [-3.9, 0, -20.3], says: 'A mop bucket. Wet, but that\'s its job.' },
    { id: 'buoy', name: 'buoy', at: [6.6, 0, -20.5], says: 'A buoy. It rocks when you push it, and then it stops. Olive would have pushed back.' },
    { id: 'armchair', name: 'armchair', at: [6.5, 0, -24.6], says: 'Gil\'s armchair. Still warm. That was Gil, though.' },
    { id: 'cone', name: 'traffic cone', at: [3.4, 0, -21.9], says: 'A traffic cone. No idea whose. It isn\'t telling.' },
    { id: 'coats', name: 'coat stand', at: [-6.6, 0, -20.4], says: 'A coat stand with one raincoat on it. You check the sleeves. No arms at all.' },
  ] },
];

// ----- Pip, the little yellow submarine -----
export const MAZE = { cols: 13, rows: 5, cell: 0.7, z: -30.1, y: 4.35 }; // y: the middle of the top row
export const cellAt = ([c, r]) => [(c - (MAZE.cols - 1) / 2) * MAZE.cell, MAZE.y - r * MAZE.cell, MAZE.z];
export const DOCK = [0, 4];
export const DIRS = [[-1, 0], [0, -1], [0, 1], [1, 0]]; // left, up, down, right
export const DIR_NAMES = ['left', 'up', 'down', 'right'];
export const CONSOLE = [0, 0, -25.6];
export const buttonAt = (d) => [CONSOLE[0] + (d - 1.5) * 0.46, 0, CONSOLE[2]];
export const TRAY = [1.75, 0, -25.6];
export const TOKENS = 3;
export const RETURN = 4200; // ms: how long Pip takes to bring the crab back
export const open = (maze, [c, r]) => c >= 0 && r >= 0 && c < MAZE.cols && r < MAZE.rows && maze.rows[r][c] === '.';
const ways = (maze, [c, r]) => DIRS.filter(([x, y]) => open(maze, [c + x, r + y])).length;
// Pip chugs on until there's a wall, a side passage or the crab: every cell on the way, the first one not included
export function slide(maze, from, dir) {
  const [x, y] = DIRS[dir], path = [];
  let at = from;
  while (open(maze, [at[0] + x, at[1] + y])) {
    at = [at[0] + x, at[1] + y]; path.push(at);
    if (ways(maze, at) > 2 || (at[0] === maze.toy[0] && at[1] === maze.toy[1])) break;
  }
  return path;
}
// The fewest presses from a place to the crab: a list of directions
export function route(maze, from) {
  const key = (a) => a.join(), seen = new Map([[key(from), null]]), queue = [from];
  while (queue.length) {
    const at = queue.shift();
    if (key(at) === key(maze.toy)) { const out = []; let k = key(at); while (seen.get(k)) { const s = seen.get(k); out.unshift(s.dir); k = s.from; } return out; }
    for (let d = 0; d < 4; d++) { const to = slide(maze, at, d).at(-1); if (to && !seen.has(key(to))) { seen.set(key(to), { dir: d, from: key(at) }); queue.push(to); } }
  }
  return null;
}
function growMaze(rand) {
  const { cols, rows } = MAZE, grid = Array.from({ length: rows }, () => Array(cols).fill('#')), far = new Map([[DOCK.join(), 0]]), stack = [DOCK];
  grid[DOCK[1]][DOCK[0]] = '.';
  while (stack.length) {
    const [c, r] = stack.at(-1), next = DIRS.map(([x, y]) => [c + x * 2, r + y * 2]).filter(([a, b]) => a >= 0 && b >= 0 && a < cols && b < rows && grid[b][a] === '#');
    if (!next.length) { stack.pop(); continue; }
    const [a, b] = pickOf(next, rand);
    grid[b][a] = '.'; grid[(r + b) / 2][(c + a) / 2] = '.'; far.set(`${a},${b}`, far.get(`${c},${r}`) + 1); stack.push([a, b]);
  }
  const maze = { rows: grid.map((r) => r.join('')), toy: [0, 0] };
  // the crab sits at the end of a passage on the far side
  const ends = [...far].map(([k, n]) => [k.split(',').map(Number), n]).filter(([at]) => at[0] >= 8 && ways(maze, at) === 1).sort((a, b) => b[1] - a[1]);
  maze.toy = ends[0]?.[0] ?? null;
  return maze;
}

// ----- Olive's own tank -----
export const DIALS = [
  { id: 'temp', name: 'Water', unit: '°F', values: [52, 58, 64, 70, 76] },
  { id: 'salt', name: 'Salt', unit: '', values: [30, 32, 34, 36, 38] },
  { id: 'light', name: 'Light', unit: '', values: [1, 2, 3, 4, 5] },
];
export const dialAt = (k) => [-7.4, 0, -23.1 - k * 1.1];
export const LID = [-7.4, 0, -21.95];
export const KEYS = [-7.4, 0, -21.95];

export function shuffleGame(rand = Math.random) {
  const counts = Object.fromEntries(COUNTED.map((k) => [k, COUNTS[k][0] + Math.floor(rand() * (COUNTS[k][1] - COUNTS[k][0] + 1))]));
  const order = shuffled(COUNTED, rand), halls = shuffled([0, 1, 2], rand), hide = halls.map(() => Math.floor(rand() * 5));
  // (a maze needs many throws of the dice, so it has dice of its own that always come to something)
  let n = 1 + Math.floor(rand() * 2147483000), maze; const dice = () => { n = (n * 16807) % 2147483647; return (n - 1) / 2147483646; };
  do maze = growMaze(dice); while (!maze.toy || route(maze, DOCK).length < 6 || route(maze, DOCK).length > 12);
  // every tank has its own temperature, salt and light, so a gauge can't be mixed up with another
  const cols = DIALS.map(() => shuffled([0, 1, 2, 3, 4], rand)), gauges = Object.fromEntries(TANK_IDS.map((k, i) => [k, cols.map((c) => c[i])]));
  const care = shuffled(TANK_IDS, rand).slice(0, 3), right = care.map((k, i) => gauges[k][i]);
  const dials = right.map((v) => (v + 1 + Math.floor(rand() * 4)) % 5);
  return { counts, order, code: order.map((k) => counts[k]).join(''), halls, hide, maze, gauges, care, right, dials };
}

// ---------- Words ----------
const PLATE = {
  starfish: 'A starfish has no brain and no blood, and is doing fine. They sleep stuck to the glass, so they\'re easy to count.',
  seahorses: 'Seahorses hold tails so they don\'t drift apart at night.',
  turtles: 'Our turtles are older than the building. They go round and round, and they\'ve never once been in a hurry.',
  jellies: 'Moon jellies. 95 percent water, 5 percent show.',
  reef: 'Clownfish. No, they won\'t tell you a joke. Everybody asks.',
};
export const NOTES = {
  desk: { title: 'Taped to the ticket desk', at: [4.4, 0, 5.6], text: '' },
  care: { title: 'Olive\'s care card', at: [-7.6, 0, -26.8], text: '' },
  ...Object.fromEntries(TANK_IDS.map((k) => [k, { title: TANKS[k].title, at: TANKS[k].at, text: '' }])),
};
export function noteText(p, k) {
  const g = p.game;
  if (k === 'desk') return `NIGHT LOCK, for the new people:\n\nThe code is how many friends sleep in the front hall.\n\n1st number: ${g.order[0]}\n2nd number: ${g.order[1]}\n3rd number: ${g.order[2]}\n\nI change it whenever somebody moves in. Count them! They like it.\n\nGil`;
  if (k === 'care') { const n = g.care.map((t) => TANKS[t].name); return `OLIVE. Octopus, 3 years old, too clever.\n\nWater: as warm as ${n[0]} have it.\nSalt: as salty as ${n[1]} have it.\nLight: as bright as ${n[2]} have it.\n\nFavorite toy: the red crab.\n\nIF SHE'S OUT: get her tank just right, drop in the crab, and stand back.`; }
  return `${PLATE[k]}\n\n${DIALS.map((d, i) => `${d.name}: ${d.values[g.gauges[k][i]]}${d.unit}`).join('\n')}`;
}

export const SAY = {
  start: 'Gil: "Bad news. Olive got out of her tank, she took my keys, and the pizza\'s outside. The halls are on the night lock. The code\'s on my desk, sort of."',
  code: 'Gil: "That\'s it! Halls are open. She turns into things, you know. If something looks back at you, it\'s Olive."',
  next: (hall) => `Something wet slaps away, ${hall.toward}.`,
  hunted: 'Gil: "Three tokens! Those are for Pip, the little submarine. He can fetch her crab out of the deep tank."',
  toy: 'Pip has the crab, and he\'s bringing it home. He sounds proud.',
  water: 'Olive\'s tank hums, and three green lights come on. Just how she likes it.',
  both: 'Gil: "Water\'s right, and there\'s her crab. Drop it in and stand back!"',
  home: 'A wet slap, a splash, and one very happy octopus. She holds up something shiny.',
  keys: 'Gil: "MY KEYS! Quick, the front doors, before the pizza gets cold!"',
  won: 'Click. The doors swing open, and in comes the rain, the night air, and a large pepperoni.',
  end: 'Gil: "One slice for everybody. Two for Olive. Don\'t tell the seahorses."',
};
export const REASONS = {
  'too-far': 'Get a little closer.', 'already-done': 'That\'s already done.', bad: 'That doesn\'t work.', finished: 'The doors are open. Have some pizza!', 'code-wrong': 'The lock blinks red. Count again: some of them keep moving.', 'code-first': 'The halls are still on the night lock.', 'need-tokens': 'Pip wants three tokens. Olive has them.', wall: 'Pip bumps his nose. There\'s rock that way.', 'on-its-way': 'Pip is still on his way back with it.', 'someone-else': 'Somebody has the crab already.', 'water-first': 'Not yet: her water isn\'t right. Her care card says how she likes it.', 'need-toy': 'The hatch is for her favorite toy, and that\'s still in the deep tank.', 'empty-handed': 'You need the red crab in your hand for that.', 'let-her': 'Let her settle in for a second.', 'need-keys': 'Locked. Olive has the keys.', gone: '', 'no-hint': 'Gil has told you everything he knows about that.', 'unknown-action': '', 'unknown-player': '',
};
export const HINTS = [
  { id: 'code', name: 'The night lock' }, { id: 'hunt', name: 'Finding Olive' }, { id: 'pip', name: 'Pip the submarine' }, { id: 'water', name: 'Olive\'s tank' }, { id: 'feed', name: 'Getting her home' }, { id: 'keys', name: 'The keys' }, { id: 'doors', name: 'The front doors' },
];
export function hintText(p, id, n) {
  const g = p.game;
  switch (id) {
    case 'code': return ['Read the note on my desk. The lock itself is on the north wall, left of the tunnel.', `Three numbers: how many ${g.order[0]}, how many ${g.order[1]}, how many ${g.order[2]}. All of them are here in the front hall.`, `It's ${[...g.code].join(', ')}.`][n - 1];
    case 'hunt': { const h = HALLS[g.halls[p.found]] ?? HALLS[0]; return [`She's in ${h.name} now. She can look like anything, but she drips: follow the wet prints.`, 'A real thing doesn\'t breathe, and it doesn\'t have eyes. Stand still for a moment and see what blinks.', `Go and say hello to the ${h.spots[g.hide[p.found] ?? 0].name}.`][n - 1]; }
    case 'pip': return ['The four buttons are in front of the big tank. Pip goes on until he gets to a wall or a corner where he could turn.', 'Start at the crab and trace the way back to Pip with your finger. Then drive it the other way around.', `From where he is now: ${(route(g.maze, p.pip) ?? []).map((d) => DIR_NAMES[d]).join(', ')}.`][n - 1];
    case 'water': return ['Her care card is next to her tank. It says whose water she likes.', 'Every tank has a plate with its numbers. Read the ones from the card (they\'re all in the notebook then, press B), and set the three dials.', `${DIALS.map((d, i) => `${d.name} ${d.values[g.right[i]]}`).join(', ')}.`][n - 1];
    case 'feed': return ['The crab is in the tray, next to Pip\'s buttons.', 'Pick it up with E and take it to Olive\'s tank.', 'The round hatch on the left side of her tank. Press E there with the crab in your hand.'][n - 1];
    case 'keys': return ['She\'s holding them up for you.', 'Left side of her tank, by the hatch.', 'Walk up to them and press E.'][n - 1];
    case 'doors': return ['The front doors are where you started.', 'Back through the tunnel, past the turtles.', 'Press E at the front doors.'][n - 1];
  }
  return '';
}
export const HELPER = { title: 'Ask Gil', text: 'Gil has been the night guard here for 22 years. He\'ll tell you a little first, then a lot, then the answer. Pick what you\'re stuck on.', sound: 'talk' };
