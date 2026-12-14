// Ink & Tide (map 6): the words, answers and numbers, shared by the rules (host) and the
// players' side. The design is design/maps/06-ink-and-tide.md.

export const ROOM_NAMES = { print: 'the Print Room', carving: 'the Carving Room', deck: 'the Tide Deck' };

// ---------- Act 1 · Looking ----------
// The crests on the carving room's lock wheels, in the order each wheel turns through them
export const CRESTS = ['crane', 'fan', 'wave', 'moon', 'boat', 'pine', 'plum', 'lantern'];
export const CREST_NAMES = { crane: 'Crane', fan: 'Fan', wave: 'Wave', moon: 'Moon', boat: 'Boat', pine: 'Pine', plum: 'Plum', lantern: 'Lantern' };
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
// The Seven Views on the drying line, left to right (not in any order). Each shows a season by its
// motif and the tide by the causeway's stepping stones (showing at low water, drowned at high).
export const VIEWS = [
  { id: 'geese', title: 'Geese over High Water', season: 'autumn', tide: 'high', crest: 'pine', motif: 'geese' },
  { id: 'clams', title: 'Clam-diggers at Noon', season: 'summer', tide: 'low', crest: 'wave', motif: 'diggers' },
  { id: 'snow', title: 'Snow on the Stepping Stones', season: 'winter', tide: 'low', crest: 'plum', motif: 'snow' },
  { id: 'blossom', title: 'Blossom Boats', season: 'spring', tide: 'high', crest: 'fan', motif: 'blossom' },
  { id: 'maples', title: 'Maples on the Causeway', season: 'autumn', tide: 'low', crest: 'boat', motif: 'maples' },
  { id: 'fireflies', title: 'Fireflies over the Water Gate', season: 'summer', tide: 'high', crest: 'moon', motif: 'fireflies' },
  { id: 'rain', title: 'Morning Rain at the Pine Spit', season: 'spring', tide: 'low', crest: 'crane', motif: 'rain' },
];
// The carving room's lock: for each season in turn, the crest of its view at low water
export const CREST_CODE = SEASONS.map((s) => VIEWS.find((v) => v.season === s && v.tide === 'low').crest);

// The folding screen: six panels, each turning through three faces (slices of three paintings)
export const PANELS = 6;
export const FACES = ['day', 'night', 'room'];
export const FACE_NAMES = { day: 'the bay by day', night: 'the Eighth View at night', room: 'the Print Room' };
export const RIGHT_FACE = FACES.indexOf('room'); // "From my cushion I look at my workshop, not the sea."
export const SCREEN_START = [1, 0, 2, 0, 1, 0]; // how the panels are left turned

// ---------- Act 2 · The crafts ----------
// The key blocks: carved backwards (mirrored) or not, and from the true design or a slightly
// different one. Only a mirrored carving of the true design prints the sketch the right way round.
export const KEY_BLOCKS = {
  'block-1': { mirrored: true, design: 'true' },
  'block-2': { mirrored: false, design: 'true' }, // looks exactly like the sketch: prints backwards
  'block-3': { mirrored: true, design: 'six-lanterns' },
  'block-4': { mirrored: true, design: 'boat-right' },
};
export const RIGHT_KEY = Object.keys(KEY_BLOCKS).find((k) => KEY_BLOCKS[k].mirrored && KEY_BLOCKS[k].design === 'true');
// The design sketch in the alcove (the true design)
export const SKETCH = { moon: 'left', lanterns: 5, boat: 'left', house: 'right' };

// The colour blocks and the parts of the picture each is raised in
export const COLOUR_BLOCKS = { cloud: ['sky', 'lanterns'], wave: ['sea', 'sky'], lamp: ['lanterns', 'sea'] };
export const COLOUR_BLOCK_NAMES = { cloud: 'the Cloud block', wave: 'the Wave block', lamp: 'the Lamp block' };
// The eight jars on the pigment shelf, left to right
export const PIGMENTS = {
  sumi: { name: 'Sumi', colour: '#1d1a17' },
  umber: { name: 'Umber', colour: '#7a4a2a' },
  indigo: { name: 'Indigo', colour: '#22407a' },
  rose: { name: 'Rose', colour: '#e58aa0' },
  vermilion: { name: 'Vermilion', colour: '#d9452b' },
  grey: { name: 'Grey', colour: '#8f8a80' },
  yellow: { name: 'Yellow', colour: '#e8b832' },
  white: { name: 'Shell White', colour: '#f3ecdc' },
};
export const PIGMENT_IDS = Object.keys(PIGMENTS);
// The pigment chart: what two colours make when one is printed over the other, and lightest first
export const MIXES = { 'vermilion+yellow': 'orange', 'indigo+vermilion': 'purple', 'indigo+yellow': 'green' };
export const LIGHT_ORDER = ['yellow', 'vermilion', 'indigo'];
export const mixOf = (a, b) => MIXES[[a, b].sort().join('+')] ?? null;
// Painting B on the screen: the Eighth View in colour
export const DESIGN_COLOURS = { sky: 'purple', sea: 'green', lanterns: 'orange' };
export const COLOUR_HEX = { purple: '#6b3f7a', green: '#3f8a6a', orange: '#e8802c' };

// Which pigment each colour block needs: the one whose mixes, with the blocks it shares parts
// with, give every part of the picture its colour (worked out from the chart and painting B)
function solveInks() {
  const blocks = Object.keys(COLOUR_BLOCKS);
  const three = LIGHT_ORDER;
  const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  const found = [];
  for (const perm of perms) {
    const inks = Object.fromEntries(blocks.map((b, i) => [b, three[perm[i]]]));
    const ok = Object.entries(DESIGN_COLOURS).every(([part, colour]) => {
      const over = blocks.filter((b) => COLOUR_BLOCKS[b].includes(part)).map((b) => inks[b]);
      return over.length === 2 && mixOf(...over) === colour;
    });
    if (ok) found.push(inks);
  }
  return found;
}
export const INK_SOLUTIONS = solveInks();
export const RIGHT_INKS = INK_SOLUTIONS[0];
// The four passes at the press: the outline in sumi, then the colours, lightest first
export const PASSES = [
  [RIGHT_KEY, 'sumi'],
  ...LIGHT_ORDER.map((pig) => [Object.keys(RIGHT_INKS).find((b) => RIGHT_INKS[b] === pig), pig]),
];

// The bells across the bay, by direction (N E S W), each seen from one place in the house
export const BELLS = ['lighthouse', 'temple', 'harbour', 'pine'];
export const BELL_NAMES = { lighthouse: 'the Lighthouse', temple: 'the Hill Temple', harbour: 'the Harbour', pine: 'the Pine Spit' };
export const BELL_DIRS = { lighthouse: 'north', temple: 'east', harbour: 'south', pine: 'west' };
export const BELL_SEEN_FROM = { lighthouse: 'the moon window', temple: 'the Tide Deck', harbour: 'the Tide Deck', pine: 'the Carving Room\'s window' };
export const BELL_GAP = 1.6; // seconds between answering bells
export const BELL_DELAY = 2.0; // seconds from the hand bell to the first answer

// ---------- Act 3 · The print ----------
export const DAMP_SECONDS = 120; // a soaked sheet stays damp this long
export const RUB_SECONDS = 3; // paper held on the marks and rubbed this long: one pass
export const SEAL_PIGMENT = 'vermilion';

// ---------- The tide (the timer) ----------
export const TIDE_MARKS = 8;
export const TIDE_MINUTES = 50;
export const tideLevel = (ms) => Math.max(0, Math.min(TIDE_MARKS, (TIDE_MARKS * ms) / (TIDE_MINUTES * 60000)));
export function tideText(ms) {
  const level = tideLevel(ms);
  return level >= TIDE_MARKS ? 'HIGH WATER · THE TIDE TURNS' : `TIDE ${Math.floor(level)} / ${TIDE_MARKS}`;
}

// Things you can carry, and where each one lives
export const ITEMS = {
  'block-1': { name: 'key block one', home: 'rack-1', note: 'A key block, the whole picture cut in fine lines. A "1" is cut in its edge.' },
  'block-2': { name: 'key block two', home: 'rack-2', note: 'A key block, the whole picture cut in fine lines. A "2" is cut in its edge.' },
  'block-3': { name: 'key block three', home: 'rack-3', note: 'A key block, the whole picture cut in fine lines. A "3" is cut in its edge.' },
  'block-4': { name: 'key block four', home: 'rack-4', note: 'A key block, the whole picture cut in fine lines. A "4" is cut in its edge.' },
  cloud: { name: 'the Cloud block', home: 'rack-cloud', note: 'A colour block. "Cloud" is brushed on its back.' },
  wave: { name: 'the Wave block', home: 'rack-wave', note: 'A colour block. "Wave" is brushed on its back.' },
  lamp: { name: 'the Lamp block', home: 'rack-lamp', note: 'A colour block. "Lamp" is brushed on its back.' },
  'deck-key': { name: 'brass key', home: 'jar-indigo', note: 'A small brass key that was hidden in the indigo jar. Blue to the bow.' },
  sheet: { name: 'sheet of washi', home: 'box', note: 'A sheet of thick, soft washi paper.' },
  seal: { name: 'the workshop\'s seal', home: 'box', note: 'A square stone seal, the Tide-House\'s wave cut in its face. A tag: "I sign in red, and only in red."' },
};
// Hidden until a puzzle gives them up
export const HIDDEN_ITEMS = ['deck-key', 'sheet', 'seal'];
export const KEY_BLOCK_IDS = Object.keys(KEY_BLOCKS);
export const COLOUR_BLOCK_IDS = Object.keys(COLOUR_BLOCKS);
export const BLOCK_IDS = [...KEY_BLOCK_IDS, ...COLOUR_BLOCK_IDS];

// ---------- Words ----------
export const STORY = {
  letter: [
    'Forty years you\'ve watched me work. Tonight, show me you were looking.',
    'The Eighth View is in this house: designed, carved, inked and printed by nobody yet. Every block, every colour and every sheet you need is here, though I have hidden a few of them, as you\'d expect of me.',
    'Print it before the tide turns, and seal it with the workshop\'s seal.',
    'One pair of hands never made a print.',
    '· K.',
  ],
  crestTag: 'Spring, summer, autumn, winter: in each, the view at low water. Their crests, in that order. · K.',
  screenTag: 'From my cushion I look at my workshop, not the sea.',
  boxLid: 'Ring, and listen to the bay. Slide me in the order it answers.',
  deckLock: 'A plain brass lock. Its key is not on this side of the house.',
  chart: [
    'A block is carved backwards, as in a mirror, so that it prints the right way round.',
    'Yellow over vermilion makes orange.',
    'Vermilion over indigo makes purple.',
    'Yellow over indigo makes green.',
    'Outline first, in sumi. Then the colours, lightest first: yellow, vermilion, indigo.',
    'A dark colour under a light one turns the sheet to mud.',
    'Damp paper takes ink. Dry paper takes nothing: soak it in the tub on the deck.',
  ],
  sketch: 'The Eighth View · design. The bay at night: the moon high on the left, the Tide-House on its stilts at the right, five lanterns on the water and a little boat sailing left.',
  press: 'The press bed. Registration marks are cut into one corner (a hook) and along one side (a straight). Paper held to them lands in the same place every pass.',
  pillar: 'The tide pillar: eight marks cut in the post, from the mud to the deck boards.',
  ending: 'Printed by the apprentices of the Tide-House. The first of the eight she didn\'t make herself.',
  endLine: 'The town\'s lanterns drift out on the turning tide. Out on the water, one small boat lantern blinks three times. Kaede is coming home for tea.',
};

// Kaede's sketchbook: three hints per puzzle (a nudge, a clue, the answer)
export const HINT_PUZZLES = [
  { id: 'seasons', name: 'The Carving Room\'s crest lock', hints: [
    'The lock asks for four crests. Each of the Seven Views on the drying line has a crest in its margin.',
    'Find each print\'s season (blossom, fireflies, maples, snow) and its tide: at low water the stepping stones of the causeway show. One view per season is at low water.',
    'Spring Crane, summer Wave, autumn Boat, winter Plum.',
  ] },
  { id: 'screen', name: 'The folding screen', hints: [
    'The screen\'s panels turn from behind, but you can only see the picture from the front. One of you sits on the red cushion; another turns.',
    'Each panel shows a slice of one of three paintings. The tag says Kaede looks at her workshop from her cushion: turn every panel to the painting of the Print Room.',
    'All six panels on the Print Room painting. It shows a key on the indigo jar: the key is in that jar on the shelf, and it opens the Tide Deck.',
  ] },
  { id: 'mirror', name: 'The key block', hints: [
    'Four key blocks, one sketch. The pigment chart says something about how blocks are carved.',
    'A block is carved backwards. The one that looks exactly like the sketch would print backwards. Hold the blocks up to the bronze mirror and compare them with the sketch: count the lanterns, check the boat.',
    'Block 1. Put it on the press bed.',
  ] },
  { id: 'colours', name: 'The colour blocks', hints: [
    'Painting B on the screen (the bay at night) shows the colours. The pigment chart says which two colours make each.',
    'Every part of the picture is printed by two blocks. The sky is purple and the lanterns orange: the block in both must carry the colour they share.',
    'Cloud in vermilion, Wave in indigo, Lamp in yellow. Print them lightest first: Lamp, Cloud, Wave.',
  ] },
  { id: 'bells', name: 'Kaede\'s box', hints: [
    'Ring the hand bell on the deck and watch the bay. The answer changes every time you ring.',
    'Each tower can only be seen from one place: the Lighthouse from the moon window, the Pine Spit from the Carving Room\'s window, the Temple and the Harbour from the deck. Stand at all three, ring once, call out the order.',
    'Slide the box\'s sides in the order the towers answered after the last ring.',
  ] },
  { id: 'print', name: 'The press', hints: [
    'Soak a sheet in the tub, then lay it on the press over an inked block. One of you holds the paper, another rubs with the baren.',
    'The order: the key block in sumi, then the colours lightest first. Ink the next block while the others rub; the sheet dries in two minutes.',
    'Block 1 in sumi; Lamp in yellow; Cloud in vermilion; Wave in indigo. Hold the paper and rub for each.',
  ] },
  { id: 'seal', name: 'The seal', hints: [
    'The print isn\'t finished until it\'s signed.',
    'The seal\'s tag says how Kaede signs. Ink it at the inking table.',
    'Ink the seal with vermilion and press it on the finished print.',
  ] },
];

export const hintPuzzle = (id) => HINT_PUZZLES.find((h) => h.id === id) ?? null;
export const itemName = (id) => ITEMS[id]?.name ?? id;
