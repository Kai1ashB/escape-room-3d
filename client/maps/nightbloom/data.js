// Nightbloom (map 8): the words, the parts and the fixed numbers. The rules (rules.js) pick
// each game's answers; the 3D side (world.js, client.js) draws what this describes. The story
// and the puzzle design are in design/maps/08-nightbloom.md.

export const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
export const COMPASS_NAMES = { N: 'north', NE: 'north-east', E: 'east', SE: 'south-east', S: 'south', SW: 'south-west', W: 'west', NW: 'north-west' };

// ---------- Flashlights and filters ----------
// The light a filter gives a beam (null: a bare flashlight)
export const FILTERS = {
  'filter-red': { name: 'red glass', filter: 'red', color: '#ff3b2e' },
  'filter-green': { name: 'green glass', filter: 'green', color: '#3dff6a' },
  'filter-blue': { name: 'blue glass', filter: 'blue', color: '#4f7dff' },
  'filter-violet': { name: 'Wood\'s glass', filter: 'violet', color: '#8a4dff' },
};
export const FLASHLIGHT_COLOR = '#ffe6bf';

// ---------- The eight wings ----------
export const SIGNS = ['crescent', 'star', 'eye', 'comet', 'leaf', 'wave', 'key', 'flame'];
export const WINGS = SIGNS.map((sign, i) => ({ id: `wing-${i + 1}`, n: i + 1, sign }));
export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

// ---------- Things you can carry ----------
// home: where it is at the start (or appears); names are for prompts and the HUD
export const ITEMS = {
  'filter-red': { name: 'the red glass', home: 'case' },
  'filter-green': { name: 'the green glass', home: 'case' },
  'filter-blue': { name: 'the blue glass', home: 'case' },
  'filter-violet': { name: 'the Wood\'s glass', home: 'kiln-drawer' },
  'pump-handle': { name: 'the pump handle', home: 'pipe-cupboard' },
  ...Object.fromEntries(WINGS.map((w) => [w.id, { name: `Wing ${ROMAN[w.n - 1]}`, home: null }])),
};
// Where each wing is found
export const WING_HOMES = { 'wing-1': 'case', 'wing-2': 'hatch-step', 'wing-3': 'pipe-cupboard', 'wing-4': 'kiln-drawer', 'wing-5': 'pool', 'wing-6': 'pool', 'wing-7': 'winch-box', 'wing-8': 'crown' };
for (const [id, home] of Object.entries(WING_HOMES)) ITEMS[id].home = home;

// ---------- Act 1 ----------
export const LAMPS = [
  { id: 'dragonfly', name: 'the Dragonfly lamp' },
  { id: 'wisteria', name: 'the Wisteria lamp' },
  { id: 'peacock', name: 'the Peacock lamp' },
  { id: 'poppy', name: 'the Poppy lamp' },
];
export const PLATE_COUNT = 6;

// ---------- Act 2 ----------
// The gas valves' paints: reds look dark to Anselm (and under green light), greens look light
export const VALVE_PAINTS = {
  crimson: { color: '#b3263a', shade: 'dark' },
  brick: { color: '#a8452a', shade: 'dark' },
  rose: { color: '#c2405e', shade: 'dark' },
  leaf: { color: '#3f9a3a', shade: 'light' },
  olive: { color: '#7d8f2a', shade: 'light' },
  moss: { color: '#4f8a52', shade: 'light' },
};
export const VALVES = 5;
export const GAS_LOCK_SECONDS = 15; // after a wrong try the line's safety cock takes this long to reset
export const MIXES = { gold: ['red', 'green'], rose: ['red', 'blue'], sea: ['green', 'blue'] };
export const PUMP_SECONDS = 16; // one person pumping; two pump twice as fast
export const SHELLS = 9;
export const GLOW_LENGTH = 5;

// ---------- Act 3 ----------
// The Queen of the Night's parts, as Anselm saw them
export const QUEEN_PARTS = {
  flower: { name: 'flower', color: '#f7f3e8', shade: 'light', says: 'her flower is white' },
  stem: { name: 'stem', color: '#3f8a3a', shade: 'light', says: 'her stems are green' },
  bud: { name: 'bud', color: '#b8233a', shade: 'dark', says: 'her buds are tipped red' },
  moth: { name: 'moth', color: '#6b3a26', shade: 'dark', says: 'her moths are a reddish brown' },
  pollen: { name: 'pollen', color: '#f2c13a', shade: 'light', says: 'her pollen is yellow' },
  fruit: { name: 'fruit', color: '#c22a52', shade: 'dark', says: 'her fruit is crimson' },
  leaf: { name: 'leaf', color: '#5aa83a', shade: 'light', says: 'her leaves are green' },
  sepal: { name: 'sepal', color: '#a8304a', shade: 'dark', says: 'the outer petals are wine-red' },
};
export const STAIR_DIALS = 4;
export const PANE_PAIRS = 3;
export const WINCH_SECONDS = 20;
export const HOLD_TARGETS = ['pump-a', 'pump-b', 'brake', 'crank'];

// ---------- The clock: the Queen opens ----------
// Game time runs three minutes to every real minute, from 10:05 PM
export const CLOCK = { start: 22 * 60 + 5, rate: 3 };
export const BLOOM = [
  { from: 22 * 60 + 5, name: 'IN BUD', k: 0 },
  { from: 22 * 60 + 40, name: 'OPENING', k: 0.3 },
  { from: 23 * 60 + 40, name: 'IN FULL BLOOM', k: 1 },
  { from: 24 * 60 + 50, name: 'CLOSING', k: 0.6 },
  { from: 25 * 60 + 30, name: 'CLOSED', k: 0 },
];
export const ACTS = { 1: 'LIGHTS OUT', 2: 'IRON AND GLASS', 3: 'THE GALLERY', 4: 'THE NOCTURNE' };

// ---------- Words ----------
export const LETTER = `To the Keepers.

My brother built this house and I filled it with color, and the joke of our lives was that he could never see it. Red and green were one color to him. My windows, he said, were "very handsome in gray."

So I made him a lamp that needs no color. Lit from inside, the Moth Lantern throws one picture across the whole of the dome, in light and shadow alone, the only kind of picture Anselm saw as well as anyone. I meant to light it for him on the night the Queen bloomed. He died the winter before it was done.

I could not light it without him, and I could not bear to break it. So I took out its eight wings and hid them in this house, in the places he and I loved best, each one behind a little lesson in light. Find them. Set them. Light it while the Queen is open, which is what it was for.

Light shows what color hides. Remember that, all night.

· Ottilie Hask, 1949`;

export const INES_NOTE = `Keepers: open it under the dome, not before. Whatever it asks, do it, and tell me everything. Forty years I've wondered what hangs up there in the dark. Don't let the Queen close on you.

The matches in this box are for the Lantern and NOTHING ELSE. Not in my glasshouse.

· I.`;

export const FLASHLIGHT_CARD = `FLASHLIGHTS
F turns yours on and off. Everyone sees everyone's beam: point at what you mean.
Shine a flashlight through a pane and its picture lands on whatever is behind it.`;

export const CASE_CARD = `Ottilie's filter case: clip a glass over your flashlight (E), take it off with Q.

Red glass makes red ink disappear: look at a red scribble by red light and you read what's under it. Green things go dark by red light, and red things go dark by green.

One glass to a flashlight.`;

export const PLATES_CARD = `COLOR PLATES
Made by Ottilie Hask for her brother Anselm, c. 1905. Each plate hides a number in colored dots. Ottilie wanted to know what her brother saw.`;

export const ANSELM_POSTCARD = `Otti,
I've made the cellar hatch take my numbers, not yours: the moth plates, left to right.
Your workshop door takes yours: the dragonflies.
That way we each need the other.
· A.`;

export const GAS_CARD = `LANTERN LINE
Open the valves that look dark to me. Leave the light ones shut. Then try the line.
· A. H.`;
export const GAS_SCRAP = `He says red looks to him the way a shadow does. Shine green light on a red thing and you'll see what he means. · O.`;

export const GLAZE_CARD = `THE GOLD GLAZE
The gold fires right only when the tile looks gold. Let red and green meet on it.
(Red and blue make rose. Green and blue make sea. All three make white.)`;

export const LIGHT_TABLE_CARD = `The Moth Lantern, from above. Cartoon no. 1, the last one I drew.
Its eight wings, each with its sign, at the eight points of the compass. The signs are in uranium ink: you'll know how to read them by now.`;

export const GROTTO_CARD = `Anselm's grotto. The glow-worms are mine: most are ordinary green glass. Follow the true glow from the waterfall down, and press the shells it sits on. · O.`;

export const PUMP_CARD = `GROTTO GATE: pump the pool down to lift the gate. (The handle lives in the cellar.)`;

export const STAIR_NOTE = `What the Queen looks like in my eyes. · A.`;

export const QUEEN_PLAQUE = `THE QUEEN OF THE NIGHT
Selenicereus grandiflorus. Planted by Anselm and Ottilie Hask, 1902. She flowers one night a year: her great flower opens after ten in the evening and has closed by half past one.`;

export const WINCH_CARD_PAIRS = (pairs) => `THE LANTERN WINCH
One holds the brake off, one winds. Let go of either and it stops.
The lock: ${pairs.map(([a, b]) => `${a} with ${b}`).join(', ')}.`;

export const MOTH_BOOK = `THE KEEPERS' MOTH BOOK
Hints, if the night gets the better of you. Each one you read is written on the end card.`;

// ---------- Hints: three for each puzzle, gentle to nearly the answer ----------
export const HINTS = [
  { id: 'lamps', name: 'The showroom lamps', hints: [
    'The lamps have no power. What else could light them from inside?',
    'Crouch beside a lamp and shine your flashlight up into its shade. Look at the ceiling.',
    'Count the dark spots on each moth thrown on the ceiling, then put the counts in the order of the lamps\' catalog numbers (on their bases), smallest first.',
  ] },
  { id: 'plates', name: 'Ottilie\'s plates', hints: [
    'Read Anselm\'s postcard on the lightbox: two locks, two ways of seeing.',
    'The plates read one way in ordinary light and another by red light. Anselm saw them the red way.',
    'Cellar hatch: the moth plates\' numbers by red light, left to right. Workshop door: the dragonfly plates\' numbers in ordinary light, left to right.',
  ] },
  { id: 'gas', name: 'Anselm\'s gas', hints: [
    'The card asks for the valves that look dark to Anselm, not to you.',
    'Fit the green glass and shine it on the valve wheels.',
    'Open exactly the wheels that go dark in green light (the red-painted ones), leave the rest shut, then try the line.',
  ] },
  { id: 'kiln', name: 'The kiln drawer', hints: [
    'The glaze card wants the tile to look gold.',
    'Two flashlights at once: one with red glass, one with green, both on the white tile.',
    'Where the red and green beams overlap, a number shows in gold. Set the drawer\'s dial to it.',
  ] },
  { id: 'table', name: 'The light table', hints: [
    'A light table is lit from underneath. There\'s a mirror under this one.',
    'Shine a flashlight at the mirror under the table. The signs on the drawing are faded: they\'re in uranium ink.',
    'Light the table from below and read it by the Wood\'s glass: each compass point shows the sign of the wing that goes there.',
  ] },
  { id: 'pump', name: 'The grotto gate', hints: [
    'The pump by the grotto gate has no handle.',
    'The handle is in the cellar, in the pipe cupboard that opens when the gas is on.',
    'Fit the handle and hold E on the pump until the gate lifts. Two people on the two ends pump twice as fast.',
  ] },
  { id: 'glow', name: 'The glow-worms', hints: [
    'In flashlight light the glow-worms all look the same. Ottilie says only some are "true".',
    'Shine the Wood\'s glass on the rock: uranium glass blazes green under it.',
    'Starting at the waterfall, follow the brightest beads down the rock to the pool and press the shells under them in that order.',
  ] },
  { id: 'stair', name: 'The spiral stair', hints: [
    'Anselm wants each part of the Queen set to how it looked to him: light or dark.',
    'You learned in the cellar how to see as he did: green light turns red things dark.',
    'White, yellow and green parts are light to Anselm; red, crimson, wine and reddish-brown parts are dark.',
  ] },
  { id: 'panes', name: 'The dome panes', hints: [
    'Crouch at the gallery rail and shine a flashlight through one of its panes, down at the floor.',
    'Two panes lit at once throw two moths that cross; where they cross, a number in the mosaic lights up.',
    'Light each pair the winch card names (two people, one pane each) and read the number where their moths cross. Enter the three in the card\'s order.',
  ] },
  { id: 'winch', name: 'The winch', hints: [
    'The winch takes two: the brake and the handle.',
    'One holds E on the brake lever, another holds E on the handle, both at once.',
    'Keep holding both for about twenty seconds, till the Lantern is all the way down (or up).',
  ] },
  { id: 'wings', name: 'The wings', hints: [
    'Each wing has a sign on its brass edge, and each gap in the Lantern faces a compass point.',
    'The light table\'s drawing (read by the Wood\'s glass) shows which sign goes at which point.',
    'The Lantern\'s top bar is marked N. Put each wing in the gap facing its point; when all eight are in, it checks them.',
  ] },
  { id: 'light', name: 'Lighting it', hints: [
    'It needs gas, all eight wings, and a flame.',
    'The matches are in the keepers\' box: light the burner while the Lantern is down, after the wings are set.',
    'Then wind it back up to the dome with the winch: brake and handle, together.',
  ] },
];

export const END_LINES = {
  open: 'The Queen was in full bloom.',
  opening: 'The Queen was still opening.',
  bud: 'The Queen was still in bud.',
  closing: 'The Queen was closing, but she saw it.',
  closed: 'The Queen had closed. She\'ll bloom again next year.',
};
export const INES_REPLY = '"Keepers. I\'m told the whole park saw the dome light up. Same time next year. We\'re lighting it every bloom night from now on. · I."';
