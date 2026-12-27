// Kapow! (map 14): the places, the sound effects, the words. Shared by the rules (rules.js), the
// world (world.js) and the client (client.js). The design is design/maps/14-kapow.md.
// Units are meters; +x east, +z south, y up. The page lies flat: six panels in two rows of three,
// newsprint gutters (the streets) between them, and the Quiet Zeppelin off in the sky to the south.

// ----- The page -----
export const PAGE = { x0: -21, x1: 21, z0: -16, z1: 11 };
export const BORDER = 0.3; // the panels' ink borders (their walls)
export const BORDER_H = 3.5;
export const PANELS = {
  hq: { x0: -18, x1: -8, z0: -13, z1: -4, n: 1, name: 'Marigold\'s clubhouse' },
  fire: { x0: -5, x1: 5, z0: -13, z1: -4, n: 2, name: 'Fire Station No. 9' },
  fair: { x0: 8, x1: 18, z0: -13, z1: -4, n: 3, name: 'the Pier Funfair' },
  park: { x0: -18, x1: -8, z0: -1, z1: 8, n: 4, name: 'City Park' },
  shop: { x0: -5, x1: 5, z0: -1, z1: 8, n: 5, name: 'Letty\'s Sound-Effects Shop' },
  mast: { x0: 8, x1: 18, z0: -1, z1: 8, n: 6, name: 'the Mooring Mast' },
};
// The way into each panel: a gap in one border (side 'n', 's', 'e' or 'w', from a to b along it)
export const ENTRANCES = {
  hq: { side: 'e', a: -9.3, b: -7.7, lock: 'creak' },
  fire: { side: 's', a: -2.2, b: 2.2, lock: null },
  fair: { side: 's', a: 12.2, b: 13.8, lock: 'gate' },
  park: { side: 'n', a: -14.1, b: -10.6, lock: null }, // (wide enough for the ladder truck, see route.js)
  shop: { side: 'n', a: -1.1, b: 1.1, lock: null },
  mast: { side: 'n', a: 12, b: 14, lock: null },
};
// The Quiet Zeppelin's gondola, a separate room up in the clouds
export const ZEP = { x0: -6, x1: 6, z0: 26, z1: 34 };
export const ZEP_ARRIVE = [0, 0, 27.4]; // feet, out of the elevator
export const ELEVATOR_ARRIVE = [13, 0, 3.2]; // feet, back down at the mast

export const in2 = (b, [x, z]) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1;
export function roomAt([x, , z]) {
  if (in2(ZEP, [x, z])) return 'zeppelin';
  for (const k of Object.keys(PANELS)) if (in2(PANELS[k], [x, z])) return k;
  return in2(PAGE, [x, z]) ? 'gutter' : 'outside';
}

// ----- The sound effects: things you carry and stick on things -----
export const SFX = {
  creak: { word: 'CREAK', color: '#b07a4a', for: 'doors' },
  ring: { word: 'RING', color: '#ff4d4d', for: 'telephones' },
  clang: { word: 'CLANG', color: '#ffb020', for: 'bells' },
  meow: { word: 'MEOW', color: '#ff8fc8', for: 'cats' },
  whirr: { word: 'WHIRR', color: '#5ad1ff', for: 'windmills, fans and motors' },
  boing: { word: 'BOING', color: '#3ddc84', for: 'springs and trampolines' },
  splash: { word: 'SPLASH', color: '#2f80ff', for: 'water: hydrants, puddles, fountains' },
  ow: { word: 'OW!', color: '#ff6a3a', for: 'thumbs hit with hammers' },
  pow: { word: 'POW', color: '#ffd93b', for: 'Marigold\'s fist' },
};
// The things that wear a sound effect: where they are, and the one that's theirs
// (reach: feet to `at` across the floor; a little more than the crosshair can manage from the far side)
export const TARGETS = {
  door: { right: 'creak', at: [-8, 1.2, -8.5], reach: 3.6, name: 'the clubhouse door' },
  phone: { right: 'ring', at: [-15.5, 1.0, -11.6], reach: 3.3, name: 'the phone' },
  bell: { right: 'clang', at: [0, 2.2, -12.3], reach: 3.6, name: 'the fire bell' },
  windmill: { right: 'whirr', at: [-10, 1.2, 6.4], reach: 4.5, name: 'the windmill' },
  cat: { right: 'meow', at: [-15, 3.4, 4.5], reach: 2.2, name: 'Kitbag' },
  trampoline: { right: 'boing', at: [11, 0.5, -8], reach: 4.3, name: 'the trampoline' },
  hydrant: { right: 'splash', at: [10.2, 0.6, 1.4], reach: 3.4, name: 'the fire hydrant' },
  bubble: { right: 'ow', at: [12.5, 2.6, 6.2], reach: 3.8, name: 'Snoozebot\'s thought bubble' },
  marigold: { right: 'pow', at: [2, 1.2, 28.8], reach: 3.3, name: 'Marigold' },
};
// Where the leaked sound effects landed (on the wrong things)
export const START_SFX = { door: 'ring', phone: 'creak', bell: 'meow', windmill: 'clang', cat: 'whirr', trampoline: 'splash', hydrant: 'boing' };

// ----- Places -----
export const MARIGOLD_HQ = [-13, 0, -7.6];
export const TREE = [-15, 0, 4.5];
export const LADDER_TOP = [-14.0, 2.45, 4.5]; // feet, on the ladder truck's basket
export const TRUCK_HOME = [-1.2, 0, -8.6];
export const TRUCK_PARK = [-11.3, 0, 4.5];
export const PASS_DROP = [-13.8, 0, 6.2];
export const TURNSTILE = [13, 0, -4];
export const TRAMPOLINE = [11, 0, -8];
export const STRIKER = [16, 0, -11.2]; // the High Striker tower
export const DECK_Y = 3.6; // its top deck (feet height)
export const DECK_AT = [15.6, DECK_Y, -10.6];
export const OW_AT = [16, 4.5, -12.0];
export const LETTY = [0, 0, 5.8];
export const MUFFS_AT = [3.4, 1.0, 6.4];
export const ELEVATOR = { x0: 14.6, x1: 16.8, z0: 4.4, z1: 6.6 };
export const DIAL = [14.4, 1.4, 3.9];
export const SNOOZEBOT_AT = [12.5, 0, 6.2];
export const POWERBOX = [17.6, 1.2, 0.2];
export const HUSH = [-3.6, 0, 32.2];
export const TANK = [3.6, 0, 31.2];
export const POW_AT = [3.0, 0.02, 29.6];
export const LEVERS_AT = [0, 1.0, 33.4];
export const LEVER_COLORS = ['red', 'blue', 'yellow', 'green'];
export const LEVER_HEX = { red: '#ff4d4d', blue: '#2f80ff', yellow: '#ffd93b', green: '#3ddc84' };
export const ANSWER = ['red', 'blue', 'green', 'yellow'];
export const PASSWORD = 'PILLOW';
export const NEAR = 2.6;

// The silent manual: six panels in their true order, and the order they hang on the wall
export const STRIP = [
  { act: 'red' }, { act: 'tea' }, { act: 'blue' }, { act: 'green' }, { act: 'yawn' }, { act: 'yellow' },
];
export const TEA = [1, 0.55, 0.45, 0.35, 0.25, 0.15]; // the teacup's level, panel by panel
export const WALL = { A: 3, B: 0, C: 4, D: 2, E: 5, F: 1 }; // wall label -> true panel

// ----- The clock: 24 pages, one every two minutes -----
export const PAGES = 24;
export const PAGE_MINUTES = 2;
export const pageAt = (minutes) => Math.floor(minutes / PAGE_MINUTES) + 1;

// ----- What you can carry (one thing each) -----
export const ITEMS = {
  ...Object.fromEntries(Object.entries(SFX).map(([k, s]) => [k, { name: `the ${s.word}`, short: s.word, sfx: true }])),
  pass: { name: 'Marigold\'s Pier Pass', short: 'Pier Pass' },
  earmuffs: { name: 'Letty\'s earmuffs', short: 'Earmuffs' },
};

// ---------- Words ----------
export const MARIGOLD_HELLO = 'The Mighty Marigold, hands on hips: "Sidekicks! You came! You\'re hired. Here\'s the trouble: Professor Hush\'s Hush-O-Matic vacuumed every sound effect out of Bright City, my POW and my WHOOSH too, so I can\'t punch, can\'t fly. The ones it couldn\'t hold leaked back down on the WRONG things. Listen: my door goes RING. Put the city\'s sounds back where they belong, get up to his zeppelin and turn that machine around. And be nice to the Professor. He just needs a nap."';
export const MARIGOLD_LINES = [
  'Marigold: "Peel a sound off something, stick it on something else. If that thing already had one, you swap. When a thing gets its OWN sound back, it clicks and keeps it."',
  'Marigold: "Letty\'s shop has a catalog of every sound and what it belongs to. And she gives the best advice in the city (H)."',
  'Marigold: "Kitbag\'s been up that tree in the park all morning. She always pinches my funfair pass, the rascal."',
  'Marigold, doing a sad little hop: "This is me trying to fly. Nothing. Not even a whoosh."',
];
export const HUSH_CALL = 'The phone RINGS! You pick it up. A sleepy voice: "Mmf... Snoozebot? Is that you? Did you forget the password AGAIN? You never forget it, you just THINK about it all day long... in that silly bubble... Mmm. Pillows." Then: snoring. Silent snoring.';
export const LETTY_HELLO = 'Letty Lopez, from behind a counter piled with lettering: "Welcome to Letty\'s! Every noise in this city lettered by hand since issue #1. And that Hush has the lot! What I\'ve got left is on the catalog wall: what every sound belongs to. Stuck? Ask me (H)."';
export const LETTY_MUFFS = 'Letty takes the earmuffs off their stand: "My SHHH-PROOF earmuffs, the fuzziest in Bright City. For the Professor? Oh, the poor dear. Take them up to him."';
export const LETTY_GONE = 'Letty: "You\'ve got my earmuffs already, sugar. Somebody does."';
export const SNOOZEBOT = 'Snoozebot, a round tin robot with a feather duster, bows: "WELCOME. THE ELEVATOR TO THE QUIET ZEPPELIN REQUIRES THE PASSWORD. I NEVER FORGET IT. I ONLY THINK ABOUT IT." A thought bubble floats over his head.';
export const KITBAG_UP = 'Kitbag, way up the tree, opens her mouth to meow and goes WHIRRRR like an outboard motor. She looks very embarrassed about it.';
export const KITBAG_DOWN = 'MEOW! Kitbag leaps down the ladder, rubs your ankles, and drops something from her collar: Marigold\'s Pier Pass.';
export const FIX = {
  door: 'CREEEAK! The clubhouse door swings open.',
  phone: 'RIIING! The phone is ringing!',
  bell: 'CLANG! CLANG! CLANG! The firefighters slide down the pole and roll the ladder truck out to the park, ladder up against the tall tree.',
  windmill: 'WHIRRRR! The windmill spins up, and a cable along the gutter hums: power to the mooring mast.',
  cat: KITBAG_DOWN,
  trampoline: 'BOING! The trampoline is bouncy again. Very bouncy.',
  hydrant: 'SPLASH! The hydrant fires a jet of water across the mast and washes the gray goo off the elevator\'s letter dial.',
  bubble: 'OW! The thought bubble fills in: a picture of a PILL... plus... OW!',
};
export const CATALOG = Object.entries(SFX).filter(([k]) => k !== 'pow').map(([, s]) => `${s.word}: ${s.for}`);
export const HANDBOOK = [
  { title: 'Welcome, sidekick!', lines: ['You\'re in the comic now. Six panels make up the city, read left to right, top to bottom: 1 Marigold\'s clubhouse, 2 the fire station, 3 the funfair, 4 the park, 5 Letty\'s shop, 6 the mooring mast. The white gutters between them are the streets.', 'Every two minutes the page turns. The issue has 24.'] },
  { title: 'Sound effects', lines: ['Sound effects here are THINGS. A thing only does its job while it wears its own sound.', 'E on a thing with the wrong sound: peel it off and carry it (one thing each).', 'E while you carry one: stick it on. If the thing had a sound already, you swap.', 'A thing that gets its own sound back keeps it for good.'] },
  { title: 'The SFX Catalog', lines: CATALOG },
  { title: 'Sidekick rules', lines: ['1. Help the hero.', '2. Be nice to villains who are just tired.', '3. Never say "KAPOW" indoors unless it\'s an emergency.'] },
];
export const MEANWHILE = [
  'MEANWHILE, aboard the Quiet Zeppelin, Professor Hush turns over in his armchair. Silently.',
  'MEANWHILE, the ice-cream truck plays its tune... with no tune.',
  'MEANWHILE, at the Bright City Zoo, a lion opens its mouth to roar and nothing at all comes out.',
  'MEANWHILE, Letty sells her last spare HONK to a very worried goose.',
  'MEANWHILE, the Quiet Zeppelin drifts over the bakery. The bread stops going "fwump".',
  'MEANWHILE, in the park, the pigeons look at each other, unsure how to coo.',
  'MEANWHILE, Snoozebot dusts the elevator. Thinking. Always thinking.',
  'MEANWHILE, a marching band marches past in total silence. They seem to be enjoying it anyway.',
  'MEANWHILE, aboard the zeppelin, the Hush-O-Matic\'s tank gurgles. Silently.',
  'MEANWHILE, the town clock strikes three. Nobody can tell.',
  'MEANWHILE, Marigold practices her flying. Hop. Hop. Hop.',
  'MEANWHILE, the Professor dreams of a library where nobody even turns a page.',
];
export const HUSH_LINES = {
  asleep: 'Professor Hush, asleep in his armchair in a nightcap, snoring without a sound. A book on his chest: "1,001 Quiet Things".',
  muffs: 'You slip the fuzzy earmuffs over the Professor\'s ears. He smiles in his sleep and snuggles down.',
  wake: 'Marigold whispers: "Not yet! He\'ll wake up the moment I POW, and cranky for ten issues. Earmuffs first! Letty has some."',
};
export const MARIGOLD_ARRIVES = 'WHOOSH! The Mighty Marigold swoops in through the zeppelin\'s hatch, cape flapping. "Sidekicks! You did it! I can FLY! Now I just need my POW... and somebody tell me the Professor\'s got earmuffs on."';

export const HINTS = [
  { id: 'door', name: 'The clubhouse', hints: [
    'Doors open with a CREAK. Which thing in here is creaking when it shouldn\'t?',
    'The phone has the door\'s CREAK, and the door has the phone\'s RING.',
    'Peel the CREAK off the phone, stick it on the door (you\'ll be left holding the RING), then stick the RING on the phone.',
  ] },
  { id: 'loop', name: 'Bell, windmill, cat', hints: [
    'The fire bell, the park windmill and Kitbag have each other\'s sounds. The catalog says whose is whose.',
    'Kitbag is out of reach until the ladder truck comes, and it comes when the fire bell CLANGs. The CLANG is on the windmill.',
    'Peel MEOW off the bell, stick it on the windmill (you get CLANG), stick CLANG on the bell. Climb the ladder: swap Kitbag\'s WHIRR onto the windmill and bring the MEOW back to her.',
  ] },
  { id: 'pass', name: 'Kitbag\'s pass', hints: [
    'Kitbag dropped something by the tree when she came down.',
    'It\'s Marigold\'s Pier Pass. The funfair\'s turnstile wants one.',
    'Carry the Pier Pass to the funfair\'s turnstile (panel 3) and press E.',
  ] },
  { id: 'funfair', name: 'The funfair', hints: [
    'The trampoline and the fire hydrant at the mooring mast have each other\'s sounds.',
    'A BOING trampoline bounces you up onto the High Striker\'s top deck. Something is stuck to the bell up there.',
    'Swap SPLASH and BOING (trampoline gets BOING, hydrant gets SPLASH). Bounce up and take the OW!: Snoozebot\'s thought bubble is missing it.',
  ] },
  { id: 'elevator', name: 'The elevator\'s password', hints: [
    'The elevator needs power, a clean dial, and a six-letter password. Snoozebot is thinking about it.',
    'Power comes from the windmill (WHIRR); the hydrant (SPLASH) cleans the dial. The thought bubble needs the OW! from the funfair.',
    'PILL + OW! = PILLOW. Turn the dial to P I L L O W.',
  ] },
  { id: 'manual', name: 'The silent manual', hints: [
    'The strip on the wall is out of order and has no words. Look at what changes from panel to panel.',
    'The candle burns down, the moon crosses the window left to right, the tea goes down. Put the panels in that order; only some panels pull a lever.',
    'In order: B (red), F (tea), D (blue), A (green), C (yawn), E (yellow). Pull red, blue, green, yellow.',
  ] },
  { id: 'kapow', name: 'KAPOW!', hints: [
    'Marigold needs her POW (it popped out of the tank). But the Professor is asleep...',
    'Letty has earmuffs (panel 5): ask her for them and bring them up.',
    'Put the earmuffs on Professor Hush, then stick the POW on Marigold.',
  ] },
];
