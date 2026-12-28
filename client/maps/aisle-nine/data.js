// Cleanup on Aisle Nine (map 17): the places, the products, the puzzles' facts and the words.
// Plain data and small pure helpers, shared by the rules (host), the world and the client.
// The story and puzzles are in design/maps/17-aisle-nine.md. Units are meters; -z is the back
// of the store, +z the front windows, x runs along the front, y up. Money is in cents.

// ---------- The building ----------
export const SHOP = { x0: -32, x1: 32, z0: -20, z1: 20, h: 6.2 };
export const BACK_Z = -34; // the back rooms run from here to the shop's back wall
export const BREAK = { x0: -21, x1: -6, z0: -31, z1: -20 };
export const STOCK = { x0: -5, x1: 17, z0: BACK_Z, z1: -20 };
export const OFFICE = { x0: 18, x1: 32, z0: -30, z1: -20 };
export const ROOM_H = 4.6;
// Gaps in the back wall (x from, x to, height)
// (the shutter is as wide as the ribbon pallet's lane, so no other pallet can end up standing in it)
export const DOORWAYS = { break: [-14.2, -12.2, 2.5], shutter: [5.15, 6.85, 3], staff: [12.9, 14.7, 2.5], office: [24, 25.8, 2.5] };
export const EXIT = { x0: 9.4, x1: 12.6, z: 20, h: 2.9 };

// ---------- The eight aisles ----------
export const PITCH = 3.4, GOND_X0 = -18.5, GOND_HALF = 0.5, GOND_H = 2.1;
export const GOND_Z = [[-9, -3], [-1, 5]]; // each run of shelves is two halves with a gap between
export const gondX = (i) => GOND_X0 + PITCH * i; // i = 0..8
export const aisleX = (a) => GOND_X0 + PITCH * (a - 0.5); // a = 1..8
// Marge's demo plan: which four categories the night crew really put in each aisle
export const AISLE_CATS = {
  1: ['COOKIES', 'JAM', 'COFFEE', 'SOUP'], 2: ['COFFEE', 'CEREAL', 'PASTA', 'SOAP'], 3: ['SOUP', 'COFFEE', 'PASTA', 'COOKIES'],
  4: ['CEREAL', 'JAM', 'SOAP', 'TEA'], 5: ['SOAP', 'TEA', 'CEREAL', 'PASTA'], 6: ['RICE', 'JAM', 'PET FOOD', 'COOKIES'],
  7: ['JAM', 'COOKIES', 'SOUP', 'RICE'], 8: ['COFFEE', 'SOUP', 'PET FOOD', 'RICE'],
};
// The ten sign cards in the service desk's drawer: eight belong, two came from the wrong box
export const CARDS = {
  A: ['COFFEE', 'RICE', 'SOUP'], B: ['COOKIES', 'JAM', 'RICE'], C: ['CEREAL', 'SOAP', 'TEA'], D: ['JAM', 'PASTA', 'SOAP'], E: ['COFFEE', 'COOKIES', 'PASTA'],
  F: ['COOKIES', 'JAM', 'SOUP'], G: ['CEREAL', 'PASTA', 'SOAP'], H: ['COFFEE', 'COOKIES', 'RICE'], I: ['COOKIES', 'JAM', 'PET FOOD'], J: ['CEREAL', 'COFFEE', 'SOAP'],
};
export const SIGNS = { 1: 'F', 2: 'J', 3: 'E', 4: 'C', 5: 'G', 6: 'I', 7: 'B', 8: 'A' };

// ---------- The 64 products ----------
export const MAKERS = {
  pippa: { name: 'Pippa', code: '041273', color: '#e8412c' }, goldie: { name: 'Goldie\'s', code: '036518', color: '#e0a100' },
  farmer: { name: 'Farmer Jo', code: '052947', color: '#2f8f4e' }, moon: { name: 'Moonbeam', code: '078360', color: '#3d57a8' },
  tiptop: { name: 'Tiptop', code: '063185', color: '#d9622b' }, luna: { name: 'Luna', code: '029741', color: '#7a4b9d' },
  bright: { name: 'Brightwell', code: '085692', color: '#1c8a99' }, dapper: { name: 'Dapper', code: '017436', color: '#8a4b2a' },
};
// category: pack shape, then [maker, name, price] for each product, in the order they're shelved
export const CATEGORIES = {
  COOKIES: { pack: 'bag', items: [['pippa', 'Oat Crunch', 249], ['tiptop', 'Chocolate Chip', 279], ['moon', 'Ginger Stars', 319], ['bright', 'Butter Shortbread', 389], ['goldie', 'Fig Bars', 265], ['farmer', 'Honey Rounds', 229], ['luna', 'Lemon Thins', 345], ['dapper', 'Coconut Hats', 299]] },
  JAM: { pack: 'jar', items: [['farmer', 'Strawberry', 315], ['luna', 'Blackberry', 355], ['goldie', 'Apricot', 335], ['pippa', 'Raspberry', 325], ['bright', 'Orange Marmalade', 295], ['moon', 'Blueberry', 369], ['dapper', 'Cherry', 385], ['tiptop', 'Grape Jelly', 239]] },
  COFFEE: { pack: 'bag', items: [['dapper', 'Dark Roast', 549], ['bright', 'House Blend', 499], ['luna', 'Hazelnut', 579], ['moon', 'Decaf', 525], ['tiptop', 'Breakfast Roast', 459], ['goldie', 'Mocha', 595], ['pippa', 'Espresso', 619], ['farmer', 'Medium Roast', 479]] },
  SOUP: { pack: 'can', items: [['farmer', 'Chicken Noodle', 119], ['pippa', 'Tomato', 99], ['tiptop', 'Mushroom', 129], ['goldie', 'Corn Chowder', 149], ['bright', 'Split Pea', 109], ['dapper', 'French Onion', 155], ['moon', 'Vegetable', 115], ['luna', 'Minestrone', 145]] },
  CEREAL: { pack: 'box', items: [['tiptop', 'Crispy Rings', 339], ['moon', 'Marshmallow Moons', 419], ['goldie', 'Corn Flakes', 289], ['farmer', 'Bran Squares', 309], ['pippa', 'Cocoa Puffballs', 399], ['bright', 'Morning Muesli', 435]] },
  PASTA: { pack: 'box', items: [['luna', 'Spaghetti', 135], ['dapper', 'Bow Ties', 159], ['farmer', 'Egg Noodles', 175], ['pippa', 'Penne', 139], ['goldie', 'Elbow Macaroni', 125], ['tiptop', 'Lasagna Sheets', 189]] },
  SOAP: { pack: 'bottle', items: [['bright', 'Lavender Dish Soap', 259], ['moon', 'Ocean Hand Soap', 215], ['luna', 'Rose Bubble Bath', 429], ['dapper', 'Pine Floor Soap', 375], ['tiptop', 'Lemon Laundry Soap', 649], ['farmer', 'Oatmeal Bar Soap', 185]] },
  TEA: { pack: 'box', items: [['luna', 'Chamomile', 275], ['bright', 'English Breakfast', 305], ['moon', 'Peppermint', 285], ['dapper', 'Earl Gray', 359]] },
  RICE: { pack: 'bag', items: [['goldie', 'Long Grain', 225], ['luna', 'Jasmine', 349], ['bright', 'Brown Rice', 269], ['farmer', 'Wild Rice', 455], ['tiptop', 'Instant Rice', 199], ['moon', 'Sushi Rice', 379]] },
  'PET FOOD': { pack: 'can', items: [['pippa', 'Kitten Dinner', 89], ['farmer', 'Beefy Dog Chunks', 165], ['goldie', 'Tuna for Cats', 95], ['dapper', 'Puppy Biscuits', 329]] },
};
// The ten digits of a UPC barcode before the last one, and the last (check) digit's rule:
// 3 times the 1st, 3rd, 5th... digits, plus the rest, must end in 0
export const checkDigit = (d11) => (10 - ([...d11].reduce((s, d, i) => s + Number(d) * (i % 2 ? 1 : 3), 0) % 10)) % 10;
export const PRODUCTS = [];
export const PRODUCT = {};
// A bay is a 3 m stretch of shelf: aisle, side (-1 the west shelves, 1 the east), half (0 back, 1 front), spot (0 or 1)
const BAY_ORDER = [[-1, 0, 0, 0], [-1, 0, 1, 1], [-1, 1, 0, 2], [-1, 1, 1, 3], [1, 0, 0, 2], [1, 0, 1, 0], [1, 1, 0, 3], [1, 1, 1, 1]];
{
  const used = {};
  let n = 0;
  for (let a = 1; a <= 8; a++) for (const [side, half, spot, ci] of BAY_ORDER) {
    const cat = AISLE_CATS[a][ci];
    const k = (used[cat] = (used[cat] ?? -1) + 1);
    const [maker, name, price] = CATEGORIES[cat].items[k];
    const d11 = MAKERS[maker].code + String(10000 + ((n * 7919 + 24317) % 90000));
    const id = `${maker}-${name.toLowerCase().replace(/[^a-z]+/g, '-')}`;
    const x = aisleX(a) + side * (PITCH / 2 - GOND_HALF);
    const z = GOND_Z[half][0] + 1.5 + 3 * spot;
    const item = { id, n, maker, name, full: `${MAKERS[maker].name} ${name}`, cat, pack: CATEGORIES[cat].pack, price, code: d11 + checkDigit(d11), aisle: a, side, half, spot, at: [x, 1.2, z] };
    PRODUCTS.push(item);
    PRODUCT[id] = item;
    n++;
  }
}
export const money = (cents) => `$${(cents / 100).toFixed(2)}`;
// A register's shorthand for a product: the vowels dropped, four letters a word at most
export const shorthand = (item) => item.full.toUpperCase().replace(/[^A-Z ]/g, '').split(' ').map((w) => (w[0] + w.slice(1).replace(/[AEIOU]/g, '')).slice(0, 4)).join(' ');

// The five products Marge can't read: which digits of the barcode are smudged. The maker's part
// (the first six) is the same on everything that maker sells; the check digit gives the other.
export const SMUDGED = {
  'moon-ginger-stars': [8], 'dapper-pine-floor-soap': [3, 9], 'goldie-corn-chowder': [6], 'luna-jasmine': [4, 10], 'bright-english-breakfast': [2, 7],
};
export const SMUDGED_IDS = Object.keys(SMUDGED);

// ---------- Loose produce, at the old shop's prices ----------
export const PRODUCE = ['corn', 'peach', 'lemon', 'melon', 'tomato'];
export const PRODUCE_NAMES = { corn: 'Sweet corn (each)', peach: 'Peaches (each)', lemon: 'Lemons (each)', melon: 'Melons (each)', tomato: 'Tomatoes (each)' };
export const PRODUCE_PRICE = { corn: 35, peach: 45, lemon: 30, melon: 240, tomato: 55 };
export const RECEIPTS = [
  { no: 1, who: 'Mrs. Abernathy', lines: [['2 MELON'], ['3 LEMON']], total: 570 },
  { no: 2, who: 'The Little League', lines: [['6 CORN'], ['  3 FOR THE PRICE OF 2 ON CORN'], ['1 MELON']], total: 380 },
  { no: 3, who: 'Coach Lindqvist', lines: [['4 PEACH'], ['2 TOMATO']], total: 290 },
  { no: 4, who: 'Doc Ramirez', lines: [['5 TOMATO'], ['4 CORN']], total: 415 },
  { no: 5, who: 'Walt (staff)', lines: [['3 PEACH'], ['3 LEMON'], ['  STAFF: LEMONS HALF PRICE'], ['1 TOMATO']], total: 235 },
];

// ---------- Aisle 9: Duke the floor scrubber ----------
export const ARENA = { x0: 10, z0: -9, cols: 11, rows: 13 };
export const DISPLAYS = [ // [row, col, rows, cols, what]
  [7, 5, 3, 1, 'coolers'], [6, 2, 3, 2, 'floats'], [3, 7, 2, 1, 'grill'], [5, 9, 2, 1, 'fans'], [1, 3, 3, 2, 'pool'], [10, 1, 2, 2, 'balls'], [9, 8, 3, 2, 'chairs'],
];
export const SPILLS = [[11, 3, 'orange soda'], [5, 1, 'grape juice'], [1, 8, 'maple syrup'], [2, 5, 'lemonade'], [8, 4, 'tomato sauce'], [4, 9, 'blue slush']];
export const DOCK = [12, 0]; // Duke's charging mat, facing the back of the store
export const BATTERY = 78;
export const STEP_MS = 600;
export const HEAD = [[-1, 0], [0, 1], [1, 0], [0, -1]]; // back, right, front, left (a right turn is +1)
export const cellAt = (r, c) => [ARENA.x0 + c + 0.5, 0, ARENA.z0 + r + 0.5];
export const displayAt = (r, c) => DISPLAYS.some(([r0, c0, h, w]) => r >= r0 && r < r0 + h && c >= c0 && c < c0 + w);
export const openCell = (r, c) => r >= 0 && c >= 0 && r < ARENA.rows && c < ARENA.cols && !displayAt(r, c);
// One way to steer him: the squares he's on when somebody's standing right in front of him
export const DUKE_NUDGES = [[5, 0], [5, 5], [6, 5], [1, 5], [1, 9], [4, 8], [4, 8], [6, 8], [4, 4], [10, 4], [9, 3]];
export const DUKE_BUTTON = [9.72, 1.15, 3.5];

// ---------- Frozen: sixteen sliding doors, and Walt's writing in the frost ----------
export const FREEZER = { westX: 22, eastX: 31, z0: -9, doorW: 1.5, n: 8, z1: 3 };
export const freezerDoor = (id) => ({ side: id[0] === 'w' ? -1 : 1, k: Number(id.slice(1)), at: [id[0] === 'w' ? FREEZER.westX : FREEZER.eastX, 1.3, FREEZER.z0 + (Number(id.slice(1)) - 0.5) * FREEZER.doorW] });
export const FREEZER_DOORS = ['w', 'e'].flatMap((s) => Array.from({ length: 8 }, (_, i) => `${s}${i + 1}`));
export const across = (id) => `${id[0] === 'w' ? 'e' : 'w'}${id.slice(1)}`;
export const DIALS = { penguin: 14, fish: 10, pea: 8, cone: 16 }; // degrees below zero
export const DIAL_NAMES = { penguin: 'PENGUIN', fish: 'FISH', pea: 'PEA', cone: 'CONE' };
export const FROST = {
  w1: 'PENGUIN dial: 4 colder than FISH.', w2: 'CONE is twice as cold as PEA.', w3: 'FISH and PEA add up to 15.',
  w4: 'Hi! Walt was here. Brr.', w5: 'PENGUIN is 2 warmer than CONE.', w6: 'Door 3 is WRONG. Wrote it before my coffee.',
  w7: 'FISH and PEA add up to 18. (Counted twice!)', w8: 'Gus says it\'s the SMALL can. Don\'t forget.',
  e1: 'For the bakery: BAGUETTES bake twice as long as ROLLS.', e2: 'All four trays OUT within 10 seconds, or the first goes cold.', e3: 'PIES: 5 seconds less than BAGUETTES.',
  e4: 'Those ovens don\'t beep. Watch the clocks.', e5: 'CROISSANTS + PIES = 130 seconds.', e6: 'Never bake hungry.',
  e7: 'Add up all four trays: 250 seconds.', e8: '4 seconds off is fine. 5 is toast.',
};
export const THERMOSTAT = [31.6, 1.4, 5.2];

// ---------- The bakery ----------
export const BAKES = { rolls: 40, baguettes: 80, croissants: 55, pies: 75 }; // seconds
export const OVENS = ['rolls', 'croissants', 'baguettes', 'pies'];
export const OVEN_AT = { rolls: [-29.6, 1.2, -18.9], croissants: [-26.4, 1.2, -18.9], baguettes: [-23.2, 1.2, -18.9], pies: [-20, 1.2, -18.9] };
export const BAKE_SLOP = 4, RACK_WINDOW = 10; // seconds

// ---------- The cheese counter ----------
export const SENSES = ['salt', 'sweet', 'tang', 'smell', 'crumble'];
export const SENSE_NAMES = { salt: 'Salty', sweet: 'Sweet', tang: 'Tangy', smell: 'Smelly', crumble: 'Crumbly' };
export const SENSE_WORDS = {
  salt: ['no salt at all', 'a pinch of salt', 'very salty'], sweet: ['not sweet', 'a little sweet', 'sweet as candy'],
  tang: ['no tang', 'a small zing', 'so tangy your eyes water'], smell: ['no smell', 'a gentle whiff', 'pheew! Smells like gym socks'],
  crumble: ['smooth, no crumbs', 'a bit crumbly', 'falls to crumbs'],
};
export const CHEESES = {
  'Old Bramble': [0, 2, 2, 0, 0], 'Dovecote': [0, 1, 2, 2, 1], 'Farmhouse Red': [2, 1, 2, 2, 2], 'Miller\'s Gold': [2, 1, 2, 0, 2],
  'Little Wheel': [1, 1, 2, 0, 2], 'Sandpiper': [2, 2, 1, 0, 2], 'Lantern Hill': [2, 2, 2, 0, 2], 'Quarry White': [0, 2, 2, 0, 2],
  'Stinking Percy': [2, 1, 0, 2, 2], 'Plain Jane': [0, 1, 0, 0, 0], 'Copper Kettle': [2, 2, 2, 0, 0], 'Foxglove': [2, 2, 0, 1, 0],
};
export const CHEESE_NAMES = Object.keys(CHEESES);
export const SAMPLES = { A: 'Miller\'s Gold', B: 'Copper Kettle', C: 'Old Bramble', D: 'Lantern Hill', E: 'Farmhouse Red' };
export const DELI = { x0: -12, x1: -3, z: -16.4, y: 1.02 };
export const sampleAt = (s) => [-10.6 + 'ABCDE'.indexOf(s) * 1.3, DELI.y, DELI.z];
export const BREAD_AT = [-3.9, DELI.y, DELI.z];

// ---------- The stockroom: six by six, and the pallet that has to come out ----------
export const GRID = { x0: 2, z0: -30.4, cell: 1.6, n: 6 };
export const PALLETS = [ // [vertical (along z), row, col, length, what]; the first one is the Grand Opening pallet
  [1, 0, 2, 2, 'grand'], [0, 2, 0, 2, 'cola'], [0, 1, 3, 2, 'paper'], [1, 3, 3, 2, 'dogfood'], [0, 5, 0, 3, 'water'], [1, 0, 5, 3, 'towels'],
  [1, 2, 4, 2, 'cola'], [0, 0, 0, 2, 'paper'], [0, 3, 0, 3, 'dogfood'], [0, 4, 0, 2, 'towels'], [0, 2, 2, 2, 'water'],
];
// One way to do it: [pallet, squares] in order, + toward the front or the right. Pallet 0 has the ribbon.
export const PALLET_MOVES = [[3, 1], [6, 2], [8, 3], [10, 1], [0, 2], [2, -3], [0, -2], [8, -1], [5, 3], [8, -1], [6, -1], [8, -1], [3, -1], [4, 2], [10, -1], [6, -3], [10, 1],
  [0, 1], [10, 1], [3, -3], [8, 2], [10, -1], [5, -1], [4, 1], [5, -2], [8, 1], [0, 4]];
export const PALLET_H = 0.95; // low enough to hop onto, so nobody can get boxed in
export function palletBox(i, pos) {
  const [v, r, c, n] = PALLETS[i];
  const rr = v ? pos : r, cc = v ? c : pos;
  const x0 = GRID.x0 + cc * GRID.cell, z0 = GRID.z0 + rr * GRID.cell;
  return { x0, z0, x1: x0 + (v ? 1 : n) * GRID.cell, z1: z0 + (v ? n : 1) * GRID.cell };
}

// ---------- The great can pyramid ----------
export const CANS = ['tomato', 'corn', 'peas'];
export const CAN_NAMES = { tomato: 'tomatoes (red)', corn: 'sweet corn (yellow)', peas: 'peas (green)' };
export const PYRAMID = { x: 1.6, z: -14, r: 0.24, h: 0.42, rows: 6, y0: 0.3 };
export const canAt = (r, i) => [PYRAMID.x + (i - (PYRAMID.rows - r - 1) / 2) * PYRAMID.r * 2, PYRAMID.y0 + (r + 0.5) * PYRAMID.h, PYRAMID.z];
export const PYRAMID_BASE = ['corn', 'peas', 'peas', 'tomato', 'corn', 'tomato'];
// Tuttle's Law of Cans: on two alike goes the same again; on two different goes the third kind
export const lawOfCans = (a, b) => (a === b ? a : CANS.find((c) => c !== a && c !== b));
export const PYRAMID_ROWS = (() => { const out = [PYRAMID_BASE]; while (out.at(-1).length > 1) { const q = out.at(-1); out.push(q.slice(1).map((c, i) => lawOfCans(q[i], c))); } return out; })();
export const PLAN_SEEN = [[0, 4], [1, 1], [2, 3], [3, 0], [4, 1], [5, 0]]; // the cans the coffee stain spared: [row from the bottom, spot]
export const CRATE_AT = [6, 0, -14.6]; // where the Grand Opening pallet ends up

// ---------- The rush drill and the first sale ----------
export const LANES = [1, 2, 3, 4, 5];
export const laneX = (n) => -14 + (n - 1) * 4.5;
export const LANE_Z = 11.2;
export const registerAt = (n) => [laneX(n) + 0.1, 1.25, 12.6];
export const RUSH_MS = 210000, RUSH_ITEMS = 3, RUSH_SLIP_MS = 10000;
export const rushLanes = (players) => Math.max(1, Math.min(5, Math.floor((players + 1) / 2)));
export const TINS = [ // the peach stand's cans: [halves or slices, syrup or juice, the picture, small or big]
  ['t1', 'SLICES', 'HEAVY SYRUP', 'bird', 'small'], ['t2', 'HALVES', 'HEAVY SYRUP', 'girl', 'small'], ['t3', 'HALVES', 'PEACH JUICE', 'bird', 'small'], ['t4', 'HALVES', 'HEAVY SYRUP', 'bird', 'big'],
  ['t5', 'SLICES', 'PEACH JUICE', 'girl', 'small'], ['t6', 'HALVES', 'HEAVY SYRUP', 'bird', 'small'], ['t7', 'SLICES', 'HEAVY SYRUP', 'girl', 'big'], ['t8', 'HALVES', 'PEACH JUICE', 'girl', 'big'],
].map(([id, cut, pack, picture, size]) => ({ id, cut, pack, picture, size }));
export const FIRST_TIN = 't6', FIRST_PRICE = 29;
export const STAND = [6.6, 0.85, 16.8];
export const tinAt = (i) => [STAND[0] - 0.75 + (i % 4) * 0.5, STAND[1], STAND[2] - 0.17 + Math.floor(i / 4) * 0.34];

// ---------- The service desk ----------
export const DESK = { x0: 17, x1: 28, z: 13 };
export const SIGN_BOARD = [18.6, 1.12, 13]; // the sign winch
export const FINDER = [21.4, 1.25, 13]; // the product finder
export const SCANNER = [24.2, 1.2, 13]; // Marge's scanning desk
export const BINDER = [26.6, 1.1, 13]; // Gus's binder
export const PRICE_BOARD = [-26, 1.25, 4.4]; // the loose-produce label printer
export const BELL = [-16.8, 1.15, 12.2]; // Marge's rush bell, by lane 1

export const DEPARTMENTS = [
  ['signs', 'AISLE SIGNS'], ['codes', 'REGISTERS'], ['prices', 'PRODUCE'], ['floor', 'AISLE 9'], ['pallets', 'STOCKROOM'],
  ['cans', 'DISPLAY'], ['frozen', 'FROZEN'], ['bakes', 'BAKERY'], ['cheese', 'CHEESE'],
];
export const DEPT_IDS = DEPARTMENTS.map((d) => d[0]);

// Where the night crew dozed off: feet positions and which way they face, scattered over the store
export const SPAWNS = [
  { at: [-26.5, 0, 8.6], yaw: -Math.PI / 2 }, { at: [26.5, 0, 10.6], yaw: Math.PI / 2 }, { at: [-13.4, 0, -2], yaw: 0 }, { at: [15.4, 0, 6.4], yaw: 0 }, { at: [-8, 0, -13.4], yaw: 0 },
  { at: [-13.2, 0, -24], yaw: Math.PI }, { at: [24.6, 0, 5], yaw: 0 }, { at: [7, 0, -2], yaw: 0 }, { at: [-24.8, 0, -13.2], yaw: 0 }, { at: [24.9, 0, -23], yaw: Math.PI },
];
export const UMBRELLA = [16.5, 0, 7.2]; // the beach umbrella on show in front of Aisle 9
export const NAPS = ['on a sack of potatoes', 'under the service desk', 'halfway down aisle 2', 'in the shade of a beach umbrella', 'against the cheese counter', 'in the break room, like a sensible person', 'next to the ice cream (smart)', 'halfway down aisle 8', 'by the warm ovens', 'in Gus\'s own office'];

export const OPENING_MIN = 90; // 6:30 to 8:00
// How many people stand in line outside after this many minutes (Nell was first, with a lawn chair)
export const lineAt = (minutes) => Math.max(1, Math.min(34, 1 + Math.floor(Math.max(0, minutes) * 0.37)));
export function storeClock(minutes) {
  const t = 390 + Math.floor(minutes);
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}

export function roomAt([x, , z]) {
  if (z < -20) return x < -5.5 ? 'break' : x < 17.5 ? 'stock' : 'office';
  if (x >= 22 && z < 7) return 'frozen';
  if (x > 9.4 && x < 22 && z > -9.6 && z < 4.6) return 'nine';
  if (x < -19.4 && z < -11) return 'bakery';
  if (x < -19.4) return 'produce';
  if (z > 8) return x > 14 ? 'desk' : 'front';
  if (z < -9.6) return 'back';
  return 'aisles';
}

// ---------- Words ----------
export const MARGE = {
  start: 'BZZT. A receipt printer wakes up: "GOOD MORNING. I AM MARGE, YOUR STORE COMPUTER. STORE READY: 0 OF 9. DOORS STAY LOCKED UNTIL WE ARE READY. PRESS B FOR GUS\'S BINDER."',
  signs: '"AISLE SIGNS: CORRECT. PRODUCT FINDER IS ON. I HAVE FIVE ITEMS I CANNOT READ. SEE MY SCANNING DESK."',
  codes: '"ALL BARCODES READ. REGISTERS ARE ON. I FOUND FIVE OLD RECEIPTS IN MEMORY, ONE AT EACH LANE."',
  prices: '"PRODUCE PRICES SET. OLD SHOP PRICES. GUS WILL CRY. (HAPPY.)"',
  floor: '"AISLE 9 IS CLEAN. GOOD ROBOT." Duke\'s dust bin pops open: the stockroom key, and Gus\'s display plan. (It has seen some coffee.)',
  pallets: '"GRAND OPENING PALLET IS ON THE SHOP FLOOR." Inside: three stacks of cans, and a framed photo.',
  cans: '"DISPLAY: MAGNIFICENT." The pyramid holds. Nobody breathe on it.',
  frozen: '"FREEZERS HOLDING." The motors settle, and the EAST doors get cold enough to frost.',
  bakes: '"BAKERY READY." The whole store smells of warm bread. There\'s a basket of it on the cheese counter now.',
  cheese: '"CHEESE: LABELED." Stinking Percy stays under his glass dome.',
  all: '"STORE READY: 9 OF 9. ONE MORE THING. A STORE IS NOT READY UNTIL IT SURVIVES A RUSH. STAFF THE LANES AND RING MY BELL."',
  rush: 'DING DING DING! "RUSH DRILL! PRICE CHECKS! GO GO GO!"',
  rushFail: '"THE LINE GAVE UP AND WENT HOME. (IMAGINARY LINE.) RING THE BELL TO TRY AGAIN."',
  rushDone: '"DRILL PASSED. LAST RULE, TYPED IN BY GUS HIMSELF: DOORS OPEN ON THE FIRST SALE. THE SAME ONE AS 1964. SCAN IT AT ANY LANE."',
  won: '"SOLD. $0.29. GOOD MORNING, NELL." The doors slide open.',
};
export const RECEIPT_1964 = ['TUTTLE\'S CORNER SHOP', 'JULY 6, 1964   8:00 AM', '', '1 CN PEACH HLV HVY SYR', '          TOTAL  .29', '', 'FIRST SALE!  THANK YOU'];
export const PHOTO_TEXT = 'A framed photograph, black and white. A tiny shop, a very young man in an apron, and a girl holding up a can of peaches: there\'s a little BIRD on the label. On the back: "Nell, my first customer. I gave her the wrong change so she\'d have to come back. Gus, 1964."';

export const BINDER_PAGES = [
  { title: 'Welcome', lines: ['Tuesday, July 6, 2004. GRAND OPENING, 8:00 AM.', 'Morning, crew! You stocked all night in that heat, so if you\'re reading this you probably dozed off where you stood. No shame. It\'s 6:30, it\'s 88 degrees already, and there\'s a line outside.', 'I\'ve kept a corner shop for forty years. This is the big one: 64 kinds of groceries in eight aisles, one very wide Aisle 9, and a computer called Marge who runs the lot.', 'Marge is a stickler. The doors don\'t open until all nine departments are green on her STORE READY board, over the front doors. I typed the rules in myself. Gus Tuttle'] },
  { title: 'The board', lines: ['Three crews can start right away: the AISLE SIGNS (service desk), AISLE 9 (the floor scrubber), and FROZEN (the sixteen doors).', 'SIGNS, then the REGISTERS, then PRODUCE.', 'AISLE 9, then the STOCKROOM, then the big DISPLAY.', 'FROZEN, then the BAKERY, then the CHEESE counter.', 'Split up! It\'s a big store.'] },
  { title: 'Signs', lines: ['The power blinked at 3 AM and Marge fell back to her demo plan, so the night crew stocked the shelves to match. Nothing is where you\'d think.', 'Ten sign cards in the drawer; eight aisles; two cards came from the wrong box. A sign names three things, and ALL THREE must be somewhere in that aisle. (Every aisle has four kinds of thing.)', 'Some cards look right in two places. Only one way uses eight cards and leaves nobody lying.'] },
  { title: 'Barcodes', lines: ['Twelve digits. The first SIX are the maker\'s number, the same on everything that maker sells.', 'The LAST digit is a check. Take the 1st, 3rd, 5th, 7th, 9th and 11th digits, add them, times 3. Add the 2nd, 4th, 6th, 8th, 10th and 12th. A good barcode always ends in 0.', 'So one smudged digit is no trouble at all. Two is a bit of a walk.'] },
  { title: 'Loose produce', lines: ['No barcodes on a melon. Corn, peaches, lemons, melons and tomatoes sell at the OLD SHOP prices, always. I never wrote them down; I just know them.', 'Marge keeps old receipts. Five prices, five receipts. My grandson says that\'s called algebra.'] },
  { title: 'Duke', lines: ['Duke is the floor scrubber. He\'s a good boy but he isn\'t clever: he drives STRAIGHT until something is in his way (a display, the yellow tape, or YOU), then he turns RIGHT.', 'The squares are numbered along the tape: rows from the back, squares from the left. He won\'t run anybody over. Stand in his way where you want him to turn. Then run round and do it again.', 'He has to mop all six spills in Aisle 9 and get back onto his green mat before his battery runs down (78 moves).'] },
  { title: 'Stockroom', lines: ['The Grand Opening pallet is at the back, naturally. The numbers are chalked on the pallets. They only roll the long way. E pushes one away from you, Q pulls it toward you. Nobody can be standing where it\'s going.', 'Roll the red-ribbon pallet out through the shutter. You can hop up on a pallet if you\'re boxed in.'] },
  { title: 'Law of Cans', lines: ['Tuttle\'s Law of Cans, 1964:', 'On two cans ALIKE, stack the SAME again.', 'On two cans DIFFERENT, stack the THIRD kind.', 'Break the law and she comes down. I have the scar. The plan shows all 21 cans. (Showed. Sorry about the coffee.)'] },
  { title: 'Frozen', lines: ['Walt has nights in Frozen. He never writes on paper. He writes on the freezer doors with his finger, and it only shows when the glass frosts over.', 'Hold a door open and the cold rolls across to the door straight OPPOSITE, which frosts up while you hold it. So one holds, one reads.', 'Four dials on the wall: PENGUIN, FISH, PEA, CONE. All in degrees below zero. The east doors won\'t frost until the dials are right.'] },
  { title: 'Bakery', lines: ['Four ovens: rolls, croissants, baguettes, pies. One tray each. Walt has the times. (See: freezer doors.)', 'The rack wants all four HOT at once: every tray out within ten seconds of the others. So they do NOT all go in together.'] },
  { title: 'Cheese', lines: ['Five samples lost their labels. There\'s a chart on the wall behind the counter: twelve cheeses, five things to notice.', 'Nobody tastes everything. One of you has a tongue for salt, another a nose for smells. Taste, say what YOU notice, and put it together.', 'After two tastes your tongue is worn out. Have some bread. (No bread, no tasting: house rule.)'] },
  { title: 'Rush drill', lines: ['A register shows its price checks in shorthand: no vowels, four letters a word. Work out what it is, run and find it, read the price on the shelf tag. E on a tag calls it out over the speakers.', 'One person at every lane that\'s lit, the rest of you run. Then ring the bell by lane 1. A wrong price costs ten seconds.'] },
  { title: 'The first sale', lines: ['July 6, 1964, 8:00 AM: my first customer bought one can of peaches. I still have the receipt (on my office wall), and the photo is in the Grand Opening pallet.', 'Forty years to the minute. I want the first sale to be the same one. There\'s a stand of peaches by the front doors; only one can is right.', 'Nell never did like slices.'] },
];

export const HINTS = [
  { id: 'signs', name: 'Aisle signs', hints: ['Send people down all eight aisles and write down the four kinds of thing in each. A card fits only if all three of its words are there.', 'Start with aisles only one card fits: 1, 3, 4 and 8. That settles 5 and 7, and those settle 2 and 6. Cards D and H are the wrong ones.', 'Aisle 1 F, 2 J, 3 E, 4 C, 5 G, 6 I, 7 B, 8 A.'] },
  { id: 'codes', name: 'Barcodes', hints: ['Find each product with the product finder and look closely at its shelf tag (R). Read the binder\'s barcode page.', 'A smudge in the first six digits: look at anything else by the same maker. Then use the check rule for the other one.', (() => SMUDGED_IDS.map((id) => `${PRODUCT[id].full}: ${SMUDGED[id].map((i) => PRODUCT[id].code[i]).join(', ')}`).join('. ') + '.')()] },
  { id: 'prices', name: 'Loose produce', hints: ['One old receipt at each lane. Six corn at 3 for 2 is really four corn. Half-price lemons: three count as one and a half.', 'Write everything in terms of corn: a melon is $3.80 less four corn, five tomatoes are $4.15 less four corn. Then the staff receipt settles corn.', 'Corn $0.35, peach $0.45, lemon $0.30, melon $2.40, tomato $0.55.'] },
  { id: 'floor', name: 'Aisle 9', hints: ['Duke turns right at anything in his way, and people count. Walk the route first, then agree who stands where and when.', 'He needs about nine human nudges, so nobody can stand still: once he\'s turned at you, run ahead to your next spot.', 'One way that works, by the numbers painted along the tape (row, then square). Stop him on: 6-1, 6-6, 7-6, 2-6, 2-10, 5-9 (twice), 7-9, 5-5, 11-5, 10-4. Then he rolls home.'] },
  { id: 'pallets', name: 'Stockroom', hints: ['Work backward: what\'s in the ribbon pallet\'s column, and what must move first so that can move?', 'Number 4 (long, in the front row) has to end up all the way to the right. Number 5 has to come forward to let things past, and then go all the way back again.',
    (() => `Seen from the shutter, by the numbers on the pallets: ${PALLET_MOVES.map(([i, n]) => `${i || 'ribbon'} ${PALLETS[i][0] ? (n > 0 ? 'front' : 'back') : (n > 0 ? 'right' : 'left')} ${Math.abs(n)}`).join(', ')}.`)()] },
  { id: 'cans', name: 'The pyramid', hints: ['The law works backward too: if you know the can on top and one below it, you know the other one below.', 'Start at the top. The top can and the known one below it give you the whole second row. Then keep going down.', (() => `The bottom row, left to right from the front: ${PYRAMID_BASE.join(', ')}. The law does the rest.`)()] },
  { id: 'frozen', name: 'Frozen', hints: ['One of you holds an east door open; another reads the west door straight across. All eight.', 'One of Walt\'s notes takes back another. PENGUIN is 4 colder than FISH and 2 warmer than CONE; CONE is twice PEA.', 'PENGUIN 14, FISH 10, PEA 8, CONE 16 (below zero).'] },
  { id: 'bakes', name: 'Bakery', hints: ['The dials are right, so now the EAST doors frost when a west door is held. The bake times are there.', 'Rolls once, baguettes twice as long, and croissants and pies make 130: all four make 250, so three rolls are 120.', 'Rolls 40, croissants 55, pies 75, baguettes 80. Baguettes go in first; pies 5 seconds later, croissants at 25, rolls at 40. Everything out at 80.'] },
  { id: 'cheese', name: 'Cheese', hints: ['Everyone tastes something different. Taste all five samples each and write down your own sense, then cross out cheeses on the chart.', 'Three samples are tangy, sweet and don\'t smell. Salt and crumbs tell them apart.', (() => Object.entries(SAMPLES).map(([s, n]) => `${s}: ${n}`).join(', ') + '.')()] },
  { id: 'rush', name: 'Rush drill', hints: ['The shorthand is maker first, then the name, vowels dropped: MNBM is Moonbeam.', 'Put your runners in the middle of the aisles before you ring the bell, and call prices with E on the tag.', 'Sort who runs where: two aisles or so each. The signs over the aisles show three of the four kinds of thing in there.'] },
  { id: 'first', name: 'The first sale', hints: ['Three clues: the 1964 receipt in Gus\'s office, the photo from the Grand Opening pallet, and one of Walt\'s doors.', 'Halves in heavy syrup, a bird on the label, the small can. And what did it cost in 1964?', 'The small can of HALVES in HEAVY SYRUP with the bird. Scan it at a lane for $0.29.'] },
];
