// Next Stop, Sunrise (map 33): where everything stands, what's shuffled each game, and every word in it.
// The story and the puzzles are in design/maps/33-next-stop-sunrise.md. Meters; the engine is north, at -z.
import { mixedUp, pickOf, shuffled } from '../easy-rules.js';

export const W = 2.2; // half the inside width of a car
export const CORRIDOR = 1.5; // the sleeping car is narrower: the compartments take up the rest
export const CARS = [
  { id: 'lounge', name: 'the Observation Lounge', z: [18, 28] }, { id: 'dining', name: 'the Dining Car', z: [7.5, 17.5] }, { id: 'sleeper', name: 'the Sleeping Car', z: [-3, 7] },
  { id: 'gallery', name: 'the Gallery Car', z: [-13.5, -3.5] }, { id: 'cab', name: 'the engine', z: [-21, -14] },
];
export const SPAWN = [0, 25.2];
export const POSTS = [[1.75, 0, 20.2], [1.6, 0, 16.7], [1.12, 0, -1.7], [-1.7, 0, -5.2], [-1.55, 0, -15.0]]; // where the steward waits, car by car
export const LADY = [1.66, 0, 11.55]; // Miss Finch, at her table
export const DRIVER = [-1.55, 0, -19.4];

// ----- The lounge: what goes past the left windows -----
export const MARKS = [
  { id: 'windmill', name: 'a windmill' }, { id: 'lighthouse', name: 'a lighthouse' }, { id: 'wheel', name: 'a Ferris wheel' }, { id: 'bridge', name: 'a bridge' }, { id: 'balloon', name: 'a hot-air balloon' }, { id: 'clock', name: 'a clock tower' },
];
export const LOOP = { tunnel: 5, gap: 2.6, each: 6 }; // seconds: the tunnel, a breath, then four sights in a row
export const SPEED = 13; // m/s: how fast the snow goes by
export const LOOP_SECONDS = LOOP.tunnel + LOOP.gap + LOOP.each * 4 + 1.4;
export const dialAt = (k) => [[-1.75, -1.02, 1.02, 1.75][k], 0, 18.3];

// ----- The dining car: nine dishes under silver domes -----
export const COURSES = ['soup', 'main', 'dessert'];
export const DISHES = [
  [{ id: 'tomato', name: 'tomato soup' }, { id: 'onion', name: 'onion soup' }, { id: 'pea', name: 'pea soup' }],
  [{ id: 'chicken', name: 'roast chicken' }, { id: 'trout', name: 'baked trout' }, { id: 'pie', name: 'mushroom pie' }],
  [{ id: 'tart', name: 'pear tart' }, { id: 'cake', name: 'chocolate cake' }, { id: 'ice', name: 'lemon ice' }],
];
export const TABLES = [[-1.62, 15.4], [-1.62, 12.4], [-1.62, 9.4], [1.62, 14.8], [1.62, 12.3]]; // the last one is Miss Finch's
export const DOMES = [[-1.36, 15.2], [-1.8, 15.6], [-1.36, 12.2], [-1.8, 12.6], [-1.36, 9.2], [-1.8, 9.6], [1.34, 14.55], [1.34, 15.05], [1.84, 14.8]];
export const domeAt = (i) => [DOMES[i][0], 0, DOMES[i][1]];
export const BELL = [1.5, 0, 8.15];
export const money = (c) => (c >= 100 ? `$${Math.floor(c / 100)}.${String(c % 100).padStart(2, '0')}` : `${c}¢`);
const PRICES = [[15, 20, 25, 30, 35], [60, 70, 75, 85, 95], [10, 20, 25, 40, 45]];

// ----- The sleeping car: five pairs of shoes, five doors -----
export const PEOPLE = [
  { id: 'dancer', name: 'the dancer', shoes: 'pink ballet slippers' }, { id: 'rider', name: 'the horse rider', shoes: 'tall riding boots' }, { id: 'fisher', name: 'the fisherman', shoes: 'yellow rubber boots' },
  { id: 'climber', name: 'the mountain climber', shoes: 'boots with spikes' }, { id: 'waiter', name: 'the waiter', shoes: 'shiny black shoes' },
];
export const ROOMS = [[-1, 4.2], [1, 4.2], [-1, 1.4], [1, 1.4], [-1, -1.4]]; // side, z: numbers 1 to 5
export const roomAt = (d) => [ROOMS[d][0] * 1.05, 0, ROOMS[d][1]];
export const RACK = [1.08, 0, 6.55];
const orders = (list) => (list.length < 2 ? [list] : list.flatMap((x, i) => orders([...list.slice(0, i), ...list.slice(i + 1)]).map((r) => [x, ...r])));
const SEATINGS = orders([0, 1, 2, 3, 4]); // [person in door 1, ...]
const across = (a, b) => ROOMS[a][1] === ROOMS[b][1] && a !== b, beside = (a, b) => ROOMS[a][0] === ROOMS[b][0] && Math.abs(ROOMS[a][1] - ROOMS[b][1]) < 3 && a !== b;
// is a clue true for a seating? clues: ['is', person, door], ['across', p, q], ['beside', p, q], ['side', p, 0 odd | 1 even]
export const holds = (seat, [kind, a, b]) => { const at = seat.indexOf(a); return kind === 'is' ? at === b : kind === 'side' ? at % 2 === b : (kind === 'across' ? across : beside)(at, seat.indexOf(b)); };
export const seatingsFor = (clues) => SEATINGS.filter((s) => clues.every((c) => holds(s, c)));
export const clueText = ([kind, a, b]) => { const n = PEOPLE[a].name, up = n[0].toUpperCase() + n.slice(1); return kind === 'is' ? `${up} sleeps in number ${b + 1}.` : kind === 'side' ? `${up} has an ${b ? 'even' : 'odd'} number.` : kind === 'across' ? `${up} sleeps right across from ${PEOPLE[b].name}.` : `${up} sleeps next door to ${PEOPLE[b].name}, on the same side.`; };
function shuffleRooms(rand) {
  for (;;) {
    const seat = shuffled([0, 1, 2, 3, 4], rand), all = [];
    for (let a = 0; a < 5; a++) { all.push(['side', a, seat.indexOf(a) % 2]); for (let b = 0; b < 5; b++) if (a < b) for (const k of ['across', 'beside']) if (holds(seat, [k, a, b])) all.push(rand() < 0.5 ? [k, a, b] : [k, b, a]); }
    const first = Math.floor(rand() * 5), clues = [['is', first, seat.indexOf(first)]];
    for (const c of shuffled(all, rand)) { if (seatingsFor(clues).length === 1) break; if (c[1] !== first || c[0] !== 'side') if (seatingsFor([...clues, c]).length < seatingsFor(clues).length) clues.push(c); }
    // drop what isn't needed, and keep it short
    for (let i = clues.length - 1; i > 0; i--) { const less = clues.filter((_, k) => k !== i); if (seatingsFor(less).length === 1) clues.splice(i, 1); }
    if (seatingsFor(clues).length === 1 && clues.length <= 4 && clues.length >= 3) return { seat, clues: shuffled(clues, rand) };
  }
}

// ----- The gallery car: a gold heron on sixteen tiles, and the picture is the door -----
export const TILES = 4;
export const TILE = 0.5;
export const tileAt = (i) => [((i % TILES) - (TILES - 1) / 2) * TILE, 2.12 - Math.floor(i / TILES) * TILE, -13.44];
export const MOSAIC = [0, 0, -13];

// ----- The engine: five levers and a lit-up map of the tracks -----
export const ROWS = 4;
export const PLACES = ['SUNRISE', 'COAL YARD', 'FROZEN LAKE', 'NOWHERE'];
export const leverAt = (k) => [1.75, 0, -19.3 + k * 0.66];
export const GO = [1.75, 0, -15.9];
export const CORD = [0, 0, -19.5];
export const RUN = 3600; // ms: how long the little light needs for the whole map
// Where a train goes: { cells: [row before the first lever, after it, ...], stuck: which stretch it's stuck on, or -1 }
export function ride(track, on) {
  let row = track.start; const cells = [row];
  if (track.snow.some(([r, c]) => r === row && c === 0)) return { cells, stuck: 0 };
  for (let k = 0; k < 5; k++) {
    if (on[k]) { if (row === track.links[k]) row++; else if (row === track.links[k] + 1) row--; }
    cells.push(row);
    if (track.snow.some(([r, c]) => r === row && c === k + 1)) return { cells, stuck: k + 1 };
  }
  return { cells, stuck: -1 };
}
export const arrives = (track, on) => { const r = ride(track, on); return r.stuck < 0 && track.ends[r.cells.at(-1)] === 0; };
const settings = Array.from({ length: 32 }, (_, n) => [0, 1, 2, 3, 4].map((k) => Boolean(n & (1 << k))));
export const solutions = (track) => settings.filter((on) => arrives(track, on));
function shuffleTrack(rand) {
  for (;;) {
    const track = { start: Math.floor(rand() * ROWS), links: Array.from({ length: 5 }, () => Math.floor(rand() * (ROWS - 1))), ends: shuffled([0, 1, 2, 3], rand), snow: [] };
    while (track.snow.length < 3) { const s = [Math.floor(rand() * ROWS), 1 + Math.floor(rand() * 5)]; if (!track.snow.some((q) => q[0] === s[0] && q[1] === s[1])) track.snow.push(s); }
    const good = solutions(track);
    if (good.length && good.length <= 4 && good.every((on) => on.filter(Boolean).length >= 2)) return track;
  }
}

export function shuffleGame(rand = Math.random) {
  // (some of this needs many throws of the dice, so there are dice here that always come to something)
  let n = 1 + Math.floor(rand() * 2147483000); const dice = () => { n = (n * 16807) % 2147483647; return (n - 1) / 2147483646; }; for (let i = 0; i < 5; i++) dice();
  const marks = shuffled([0, 1, 2, 3, 4, 5], dice).slice(0, 4), dials = marks.map((v) => (v + 1 + Math.floor(dice() * 5)) % 6);
  let prices, pick, bill;
  do { prices = PRICES.map((list) => shuffled(list, dice).slice(0, 3)); pick = [0, 1, 2].map(() => Math.floor(dice() * 3)); bill = pick.reduce((s, d, c) => s + prices[c][d], 0); } while (ordersFor(prices, bill).length !== 1);
  const domes = mixedUp([0, 1, 2, 3, 4, 5, 6, 7, 8], dice); // which dish is under which dome: course * 3 + dish
  const rooms = shuffleRooms(dice), rack = mixedUp([0, 1, 2, 3, 4], dice);
  let turns; do turns = Array.from({ length: TILES * TILES }, () => Math.floor(dice() * 4)); while (turns.filter((t) => t).length < 11);
  return { marks, dials, prices, pick, bill, domes, seat: rooms.seat, clues: rooms.clues, rack, turns, track: shuffleTrack(dice), first: pickOf([0, 1], dice) };
}
// every soup, main and dessert that come to this much
export function ordersFor(prices, bill) { const out = []; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) for (let c = 0; c < 3; c++) if (prices[0][a] + prices[1][b] + prices[2][c] === bill) out.push([a, b, c]); return out; }

// ---------- Words ----------
export const NOTES = {
  invitation: { title: 'An invitation', at: [1.5, 0, 24.2], text: 'THE GOLDEN HERON\nlast night train of 1936\n\nTonight we play the Sunrise Game, as we do every year.\n\nEvery car has one puzzle and one locked door. Whoever gets to the engine may pull the whistle and wake up the sun.\n\nThe sun will wait for you. I\'ve asked.\n\nAdelaide Finch, who built this train' },
  view: { title: 'A brass plate by the window', at: [-1.6, 0, 18.6], text: 'THE VIEW FROM HERE\n\nLook out of the LEFT windows. After the tunnel, four sights go by, always the same four in the same order.\n\nSet the four dials by the door the way the night shows them to you: 1, 2, 3, 4.\n\nMissed one? The line runs in a big circle. Here comes the tunnel again.' },
  order: { title: 'Miss Finch\'s order', at: [1.62, 0, 12.3], text: '' },
  log: { title: 'The night porter\'s book', at: [-1.05, 0, 6.5], text: '' },
  heron: { title: 'A small framed picture', at: [1.9, 0, -11.357], text: 'THE GOLDEN HERON, before the last bump in the tracks.\n\nThe heron looks left. The sun is behind it, and all the rays start there.\n\n(All sixteen tiles turn. The picture is also the door. Miss Finch thought that was funny.)' },
  tracks: { title: 'How to work the switches', at: [1.75, 0, -14.8], text: 'Each lever works one crossing. Lever down: the crossing lights up, and a train on either of its two tracks changes over to the other one. Lever up: everybody goes straight on.\n\nWhite patches are snow. Don\'t go there.\n\nThe green button sends a little light along the map, to try it. It doesn\'t cost anything, and nobody gets stuck for real.' },
};
export function noteText(p, k) {
  const g = p.game;
  if (k === 'order') return `Dear kitchen,\n\nOne soup, one main, one dessert, please. Surprise me.\n\nBut it has to come to exactly ${money(g.bill)}. That's what I have in my pocket, and I don't like getting change.\n\nA. Finch`;
  if (k === 'log') return `Five pairs of shoes to shine, five doors. Odd numbers on the left, even numbers on the right (when you walk toward the engine).\n\n${g.clues.map((c) => clueText(c)).join('\n')}\n\nPut every pair in front of its owner's door. Don't wake anybody.`;
  return NOTES[k].text;
}

export const SAY = {
  start: 'Mr. Quill: "Welcome aboard the Golden Heron! Five cars, four locked doors, one whistle. The invitation is on the table, and the best view is on the left."',
  view: 'Mr. Quill: "Splendid! You\'d be surprised how many people never look out. Dinner is served, this way."',
  order: 'Miss Finch: "To the cent! Oh, I do like you. Go on, go on. But quietly: the next car is asleep."',
  shoes: 'Mr. Quill, whispering: "Every pair where it belongs. Nobody woke up. I\'ve done this for thirty years and never managed that."',
  heron: 'The heron is whole again. It splits down the middle, and behind it is the engine.',
  route: 'Bo, the engineer: "Next stop, Sunrise! She\'s all yours. The cord above you: give it a good long pull."',
  won: 'The whistle rolls out over the snow, and the sun comes up, as if it had only been waiting for that.',
  end: 'Miss Finch: "Every year I think it won\'t work. And every year, there it is."',
};
export const REASONS = {
  'too-far': 'Get a little closer.', 'already-done': 'That\'s already done.', bad: 'That doesn\'t work.', finished: 'It\'s morning. Look out of the window!', 'not-yet': 'One car after the other. The door first.', 'need-three': 'She wants one soup, one main and one dessert. Look under the domes, and press E again to order something.', 'order-wrong': 'That isn\'t what she has in her pocket.', 'hands-full': 'You\'re carrying a pair already. Q puts it back.', 'someone-else': 'Somebody has those.', 'empty-handed': 'No shoes here, and none in your hands.', running: 'The little light is still on its way.', 'route-first': 'Not yet! Bo wants to know where we\'re going first.', 'no-hint': 'Mr. Quill has told you everything he knows about that.', 'unknown-action': '', 'unknown-player': '',
};
export const HINTS = [
  { id: 'view', name: 'The four dials' }, { id: 'order', name: 'Miss Finch\'s dinner' }, { id: 'shoes', name: 'The shoes' }, { id: 'heron', name: 'The gold heron' }, { id: 'route', name: 'The switches' }, { id: 'whistle', name: 'The whistle' },
];
export function hintText(p, id, n) {
  const g = p.game;
  switch (id) {
    case 'view': return ['Each dial shows a picture of something. You can see all of those things from this train, if you look out of the left windows.', 'It goes dark first: that\'s the tunnel. The first sight after it belongs on dial 1, the next on dial 2, and so on.', `${g.marks.map((k, i) => `${i + 1}: ${MARKS[k].name}`).join(', ')}.`][n - 1];
    case 'order': return [`Lift the domes: there's a price under each one. You need one soup, one main and one dessert for ${money(g.bill)}.`, `Start with the main: it's ${DISHES[1][g.pick[1]].name}. That leaves ${money(g.bill - g.prices[1][g.pick[1]])} for a soup and a dessert.`, `${g.pick.map((d, c) => DISHES[c][d].name).join(', ')}. Press E on each of them, then ring the bell.`][n - 1];
    case 'shoes': { const sure = g.clues.find((c) => c[0] === 'is'); return ['The porter\'s book says who sleeps where. The shoes tell you whose they are.', `Start with the one you know for sure: ${clueText(sure)} Then look for a clue about a neighbor.`, `${g.seat.map((q, d) => `Number ${d + 1}: ${PEOPLE[q].name}`).join('. ')}.`][n - 1]; }
    case 'heron': { const i = p.turns.findIndex((t) => t); return ['There\'s a small picture of the whole thing on the wall, on the right.', 'Do the edges first. The rays all come from the sun, behind the heron\'s head, so a ray that points the wrong way is a tile that\'s turned.', i < 0 ? 'It\'s done!' : `Row ${Math.floor(i / TILES) + 1}, tile ${(i % TILES) + 1} is still turned: press E ${4 - p.turns[i]} time${p.turns[i] === 3 ? '' : 's'}. Then ask your eyes about the next one.`][n - 1]; }
    case 'route': { const on = solutions(g.track)[0], list = on.map((v, k) => (v ? k + 1 : 0)).filter(Boolean); return ['Find SUNRISE on the right side of the map and follow its track back to the left, until you get to a crossing.', `${list.length} levers need to be down. Try something, and press the green button to see where the little light goes.`, `Levers ${list.slice(0, -1).join(', ')} and ${list.at(-1)} down, the others up. Then the green button.`][n - 1]; }
    case 'whistle': return ['It\'s a train. What do you pull on a train?', 'There\'s a red cord hanging down in the middle of the engine.', 'Walk up to the cord, look at the handle and press E.'][n - 1];
  }
  return '';
}
export const HELPER = { title: 'Ask Mr. Quill', text: 'Mr. Quill has been the steward since the first Sunrise Game. He\'ll tell you a little first, then a lot, then the answer. Pick what you\'re stuck on.', sound: 'talk' };
