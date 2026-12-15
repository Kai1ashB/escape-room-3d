// Small Hours (map 7): the words, answers and numbers, shared by the rules (host) and the
// players' side. The design is design/maps/07-small-hours.md.

// The dawn: the timer. Juno's alarm goes off after this long; the game carries on after it.
export const DAWN_MINUTES = 45;
// The sky's names as the night goes (fractions of the way to the alarm)
export const SKY = [
  [0, 'DEEP NIGHT'],
  [0.3, 'THE SMALL HOURS'],
  [0.6, 'FIRST GRAY'],
  [0.8, 'FIRST BIRDS'],
  [1, 'DAWN'],
];
export const skyName = (k) => [...SKY].reverse().find(([at]) => k >= at)[1];

// ---------- Act 1 · Lamp-light (the desk) ----------
// The Freight Elevator's buttons, and the order Gran presses them in the zoetrope
export const LIFT_BUTTONS = ['moon', 'star', 'shell', 'heart'];
export const BUTTON_NAMES = { moon: 'Moon', star: 'Star', shell: 'Shell', heart: 'Heart' };
export const LIFT_CODE = ['shell', 'moon', 'heart', 'star'];
// The zoetrope's eight frames, as they lie on the desk (left to right). cage: how far down the
// elevator's cage is in the picture (0 at the top); press: the button lit under Gran's finger.
// In order (cage 0 → 7) she reaches, presses shell, reaches, presses moon, and so on.
export const FRAMES = [
  { id: 'f-a', cage: 5, press: 'heart' },
  { id: 'f-b', cage: 2, press: null, reach: 'moon' },
  { id: 'f-c', cage: 7, press: 'star' },
  { id: 'f-d', cage: 0, press: null, reach: 'shell' },
  { id: 'f-e', cage: 3, press: 'moon' },
  { id: 'f-f', cage: 6, press: null, reach: 'star' },
  { id: 'f-g', cage: 1, press: 'shell' },
  { id: 'f-h', cage: 4, press: null, reach: 'heart' },
];
export const FRAME_IDS = FRAMES.map((f) => f.id);
// The lumps of clay with dents, and what the sugar press makes from each
export const LUMPS = {
  'lump-coin': { name: 'the lump with a coin dent', makes: 'sugar-coin' },
  'lump-door': { name: 'the lump with a key dent', makes: 'sugar-door' },
  'lump-butterfly': { name: 'the lump with a butterfly dent', makes: 'sugar-key' },
};
export const SET_SECONDS = 20; // the sugar sets

// ---------- Act 2 · Gran's toys (the floor) ----------
// The marble run: four flippers (false = left, true = right) and the tracks between them.
// Each track rings the bells on it (in order) and leads to a flipper or an end.
export const BELLS = ['wave', 'moon', 'gull', 'star'];
export const BELL_NAMES = { wave: 'the wave bell', moon: 'the moon bell', gull: 'the gull bell', star: 'the star bell' };
export const RUN = {
  start: { next: 'f1' },
  f1: { left: { bells: ['star'], next: 'f3' }, right: { bells: ['wave'], next: 'f2' } },
  f2: { left: { bells: ['moon'], next: 'f3' }, right: { bells: [], next: 'f4' } },
  f3: { left: { bells: ['gull'], next: 'f4' }, right: { bells: [], next: 'cup' } },
  f4: { left: { bells: [], next: 'cup' }, right: { bells: [], next: 'runs-end' } },
};
export const FLIPPERS = ['f1', 'f2', 'f3', 'f4'];
export const FLIPPER_START = [false, true, false, false]; // how Juno left them
export const SONG = ['wave', 'moon', 'gull']; // Hush, little wave, the moon's on the sea; hush, little gull
export const ENDS = { cup: 'the catch cup', 'runs-end': 'the chute to Run\'s End' };

// Where the marble goes with the flippers set as `flips`: the bells it rings and where it ends
export function runPath(flips) {
  const bells = [], tracks = [];
  let at = RUN.start.next;
  while (at.startsWith('f')) {
    const i = FLIPPERS.indexOf(at);
    const side = flips[i] ? 'right' : 'left';
    const t = RUN[at][side];
    tracks.push(`${at}-${side}`);
    bells.push(...t.bells);
    at = t.next;
  }
  return { bells, end: at, tracks };
}
export const runSings = (path) => path.end === 'runs-end' && path.bells.join() === SONG.join();

// The Night Mail: two sets of points, and how many stretches (lamp post to lamp post) each
// route is from Run's End to its buffers. The tunnel is blocked (Biscuit is asleep in it).
export const POINTS = {
  p1: { options: ['tunnel', 'bridge'], start: 'tunnel', name: 'the first points' },
  p2: { options: ['toybox', 'cottage'], start: 'toybox', name: 'the second points' },
};
export const POINT_IDS = Object.keys(POINTS);
export const POINT_NAMES = { tunnel: 'the Tunnel', bridge: 'the Bridge', toybox: 'the Toy Box', cottage: 'Gull Cottage' };
// Stretches along each part of the line (lamp posts between): Run's End to the first points'
// two branches, which meet again before the Lighthouse; then the second points' two sidings
export const STRETCHES = { tunnel: 2, bridge: 2, lighthouse: 1, toybox: 1, cottage: 2 };
export const MAX_TURNS = 9;
// Where the train ends up: { stop: 'still' | 'tunnel' | 'short' | 'spilled' | 'toybox' | 'cottage', reached }
// reached: stretches run before it stopped; need: stretches to its siding's buffers
export function trainRun(points, turns) {
  if (turns <= 0) return { stop: 'still', reached: 0, need: 0 };
  if (points.p1 === 'tunnel') return { stop: 'tunnel', reached: Math.min(turns, 1), need: 0 };
  const siding = points.p2;
  const need = STRETCHES.bridge + STRETCHES.lighthouse + STRETCHES[siding];
  if (turns < need) return { stop: 'short', reached: turns, need, siding };
  if (turns > need) return { stop: 'spilled', reached: need, need, siding };
  return { stop: siding, reached: need, need, siding };
}
export const RIGHT_TURNS = STRETCHES.bridge + STRETCHES.lighthouse + STRETCHES.cottage;

// Gull Cottage: three rooms on the marble's path, three spots in each, six pieces of furniture.
export const ROOMS = ['attic', 'bedroom', 'kitchen'];
export const ROOM_LABELS = { attic: 'the attic', bedroom: 'the bedroom', kitchen: 'the kitchen' };
export const SPOTS = {
  attic: ['attic-window', 'attic-eaves', 'attic-middle'],
  bedroom: ['bedroom-window', 'bedroom-fire', 'bedroom-middle'],
  kitchen: ['kitchen-window', 'kitchen-range', 'kitchen-middle'],
};
export const SPOT_IDS = Object.values(SPOTS).flat();
export const SPOT_NAMES = {
  'attic-window': 'by the attic window', 'attic-eaves': 'under the eaves', 'attic-middle': 'in the middle of the attic',
  'bedroom-window': 'by the bedroom window', 'bedroom-fire': 'by the bedroom fire', 'bedroom-middle': 'in the middle of the bedroom',
  'kitchen-window': 'by the kitchen window', 'kitchen-range': 'by the range', 'kitchen-middle': 'in the middle of the kitchen',
};
export const PIECES = ['trunk', 'horse', 'bed', 'crib', 'table', 'dresser'];
// Gran's photo album: the real cottage's rooms, summer by summer (spot → piece; missing = empty)
export const PHOTOS = {
  '79': { 'attic-window': 'horse', 'attic-eaves': 'trunk', 'bedroom-window': 'bed', 'bedroom-fire': 'crib', 'kitchen-middle': 'table', 'kitchen-window': 'dresser' },
  '98': { 'attic-eaves': 'crib', 'attic-middle': 'horse', 'attic-window': 'trunk', 'bedroom-middle': 'bed', 'kitchen-range': 'dresser', 'kitchen-window': 'table' },
  '16': { 'attic-window': 'trunk', 'attic-middle': 'horse', 'bedroom-window': 'crib', 'bedroom-fire': 'bed', 'kitchen-range': 'dresser', 'kitchen-middle': 'table' },
  '21': { 'attic-eaves': 'crib', 'attic-window': 'trunk', 'bedroom-fire': 'bed', 'bedroom-middle': 'horse', 'kitchen-range': 'dresser', 'kitchen-window': 'table' },
};
export const PHOTO_YEARS = ['79', '98', '16', '21'];
export const RIGHT_YEAR = '16'; // the summer Juno was born (the height chart: 2 in 2018)
// How Juno left the dolls' house (none of the rooms right)
export const HOUSE_START = { 'attic-eaves': 'horse', 'attic-middle': 'trunk', 'bedroom-middle': 'crib', 'bedroom-window': 'bed', 'kitchen-window': 'table', 'kitchen-middle': 'dresser' };
export const roomRight = (house, room) => SPOTS[room].every((s) => (house[s] ?? null) === (PHOTOS[RIGHT_YEAR][s] ?? null));
// Juno's height chart on the door frame: [age, year]
export const HEIGHTS = [[2, 2018], [3, 2019], [4, 2020], [5, 2021], [6, 2022], [7, 2023], [8, 2024], [9, 2025], [10, 2026]];

// ---------- Act 3 · Good night: the machine ----------
// How long each part of the machine takes to play out (seconds), in order. The client plays
// them; the rules use the total to know when the chest's lid is up.
export const MACHINE = [
  ['cord', 1.2], ['run', 7], ['train', 9], ['wheel', 3], ['gull', 2], ['attic', 2.2], ['bedroom', 2.2], ['kitchen', 2.2], ['groove', 4], ['latch', 2.2],
];
export const machineSeconds = (upTo) => {
  let t = 0;
  for (const [name, d] of MACHINE) { t += d; if (name === upTo) break; }
  return t;
};
export const MACHINE_SECONDS = machineSeconds('latch');
// Things that can be carried: where each starts (home) and its name
export const ITEMS = {
  pip: { home: 'lamp-base', name: 'Pip' },
  'lump-coin': { home: 'lump-1', name: 'the coin lump' },
  'lump-door': { home: 'lump-2', name: 'the key lump' },
  'lump-butterfly': { home: 'lump-3', name: 'the butterfly lump' },
  'sugar-key': { home: 'press', name: 'the sugar key' },
  'sugar-coin': { home: 'press', name: 'a sugar coin' },
  'sugar-door': { home: 'press', name: 'a sugar door key' },
  gull: { home: 'sill', name: 'the clay gull' },
  trunk: { home: 'attic-middle', name: 'the little trunk' },
  horse: { home: 'attic-eaves', name: 'the rocking horse' },
  bed: { home: 'bedroom-window', name: 'the little bed' },
  crib: { home: 'bedroom-middle', name: 'the crib' },
  table: { home: 'kitchen-window', name: 'the kitchen table' },
  dresser: { home: 'kitchen-middle', name: 'the dresser' },
};
export const HIDDEN_ITEMS = ['sugar-key', 'sugar-coin', 'sugar-door']; // made in the press
export const itemName = (id) => ITEMS[id]?.name ?? id;

// ---------- The words ----------
export const STORY = {
  tin: [
    'GOOD CLAY · for things you want to keep',
    'Good clay remembers the hands that made it. Made with love, it wakes for one night, long enough to put itself somewhere safe.',
    '· T. M.',
  ],
  mom: 'Juno: whatever\'s IN the chest by morning comes with us. Everything on the desk goes in the jumble bag. Love you. Mom x',
  plan: [
    'THE GOOD-NIGHT MACHINE · for Juno, to open the chest at bedtime',
    '1. Pull the lamp\'s cord. The marble drops into the run.',
    '2. The run sings my song on the way down and drops the marble in the Night Mail\'s wagon at Run\'s End.',
    '3. The Night Mail takes it home to Gull Cottage.',
    '4. The waterwheel lifts it to the gull on the roof. He drops it down the chimney.',
    '5. Through the house, out of the front door, along the groove to the chest. It taps the latch.',
    'Everything has to be just so. It always was. · T.',
  ],
  liftTag: 'Press them the way I do. You\'ll see me do it in the zoetrope. · T.',
  sketchbook: [
    'THE NIGHT MAIL (by Juno). Its key\'s lost! I pressed it into clay so I\'d remember the shape: the one like a butterfly.',
    'My clay people: Gran\'s last clay. I\'m making them tonight so they come too.',
  ],
  press: 'GRAN\'S CANDY STORE · lump in, sugar in, lid down. Count to twenty.',
  runTag: 'It sings my song on the way down, and nothing else. · T.',
  runTest: 'TEST · sends the spare marble down on its own',
  musicBox: ['GRAN\'S GULL SONG', 'Hush, little wave, the moon\'s on the sea;', 'hush, little gull, come home to me.'],
  engineTag: 'One turn of the key runs her one stretch, lamp post to lamp post. Too little and she stops short; too much and she bumps the buffers and spills. · T.',
  railway: [
    'THE NIGHT MAIL (Juno\'s drawing on the cork board)',
    'From Run\'s End over the Bridge, past the Lighthouse, never through the Tunnel (Biscuit\'s sleeping in there) and home to Gull Cottage.',
  ],
  cottageSign: 'GULL COTTAGE · Set it as it was the summer Juno was born, and the marble will find its way through. · T.',
  gullNote: 'Gran\'s gull. Must put him back on the roof! (Juno)',
  chest: 'A sea chest painted with gulls. The lid is shut fast; there\'s no keyhole, only a little brass latch with a dish on it, at the end of a groove in the floor.',
  ending: 'Saturday afternoon, in a small flat in the city, Juno opened Gran\'s chest and found the clay people sitting in a row on the blanket, arm in arm with a family she\'d never seen before. Pip was in the middle.',
  pipEnding: 'I rolled under the bed the night she packed the others. I\'ve been waiting on that desk ever since for someone to make it run again. Thank you.',
};

// Hints: Pip remembers. Three levels each (a nudge, a clue, the answer).
export const HINT_PUZZLES = [
  { id: 'lift', name: 'The Freight Elevator', hints: [
    'She always worked the elevator the same way, and she drew herself doing it. The zoetrope\'s frames are on the desk.',
    'Put the frames in the drum in order and spin it. The order\'s in the pictures: the elevator\'s cage behind her is a little lower in each one.',
    'She does shell, moon, heart, star. Said the shell was the sound of the sea.',
  ] },
  { id: 'key', name: 'The train\'s key', hints: [
    'Juno lost the Night Mail\'s key. Her sketchbook says what she did about it.',
    'One of the three lumps holds the key\'s shape. Gran\'s sugar press can make a copy: lump in, sugar in, lid down.',
    'The butterfly lump in the press, then the sugar. Twenty seconds and you\'ve a sugar key.',
  ] },
  { id: 'run', name: 'The marble run', hints: [
    'The run sings Gran\'s song. The words are on the music box in Gull Cottage\'s parlor.',
    'The song goes wave, moon, gull. Follow the tracks with your eye from the top: each flipper sends the marble left or right. The test button shows you what it does.',
    'Flippers: first right, second left, third left, fourth right.',
  ] },
  { id: 'train', name: 'The Night Mail', hints: [
    'Juno drew the Night Mail\'s route on the cork board by the desk, and the engine\'s tag says how the key works.',
    'Over the Bridge (not the Tunnel), past the Lighthouse, into Gull Cottage\'s siding (not the Toy Box). Then count the lamp posts along that way from Run\'s End: one turn per stretch.',
    'Points to the Bridge and to Gull Cottage, and five turns of the key.',
  ] },
  { id: 'cottage', name: 'Gull Cottage', hints: [
    'The sign says to set the house as it was the summer Juno was born. Gran\'s photo album is on the bottom shelf of the bookcase.',
    'The album has four summers. Juno\'s height chart on the door frame tells you the year she was born. (She\'s in one of the photos, but not as a baby.)',
    'Summer \'16: attic, the trunk by the window and the horse in the middle; bedroom, the crib by the window and the bed by the fire; kitchen, the dresser by the range and the table in the middle.',
  ] },
  { id: 'gull', name: 'The gull', hints: [
    'The plan has a gull on the cottage roof. Juno had him out to draw him; where would she sit to draw?',
    'He\'s on the windowsill. You can\'t jump that high, but the bed\'s very bouncy: try the pillows end.',
    'Bounce on the pillows to reach the sill, bring the gull down, climb the toy blocks by the cottage and set him on his perch.',
  ] },
  { id: 'machine', name: 'The machine', hints: [
    'When everything\'s set, the lamp\'s cord on the desk starts it all.',
    'If the marble stops somewhere, that\'s the part that isn\'t right yet. The train needs winding again after every go.',
    'Run flippers right, left, left, right; points Bridge and Gull Cottage; five turns; the house as in summer \'16; the gull on his perch. Then pull the cord.',
  ] },
  { id: 'chest', name: 'Into the chest', hints: [
    'The lid\'s up. Everyone in, and don\'t forget me!',
    'From the bed it\'s a short drop into the chest. Somebody carry me in too.',
    'Everyone inside the chest, with Pip put in the chest.',
  ] },
];
export const hintPuzzle = (id) => HINT_PUZZLES.find((h) => h.id === id) ?? null;
