// Tray Tables Up (map 16): the places, the passengers, the puzzles' answers and the words. Shared
// by the rules (host), the world and the client. The design is design/maps/16-tray-tables-up.md.
// Units are meters; -z is the nose, +x the right side (as you face the nose), y up.

// ---------- The airplane: one deck ----------
export const CABIN = { x: 2.05, floor: 0, ceil: 2.3 };
export const FWD_WALL = -14; // the cockpit door's wall
export const FWD_BULK = -10.6; // where the forward galley meets row 1
export const AFT_BULK = 6.6; // where row 20 meets the back galley
export const AFT_WALL = 10.5;
export const AISLE = 0.42; // the aisle is |x| < 0.42
export const ROWS = 20;
export const PITCH = 0.82;
export const rowZ = (row) => -9.8 + (row - 1) * PITCH;
export const SEAT_X = { A: -1.62, B: -1.14, C: -0.66, D: 0.66, E: 1.14, F: 1.62 };
export const LETTERS = Object.keys(SEAT_X);
export const SEATS = {};
for (let r = 1; r <= ROWS; r++) for (const l of LETTERS) SEATS[`${r}${l}`] = { at: [SEAT_X[l], 0, rowZ(r)], row: r, letter: l };
export const seatAt = (seat) => SEATS[seat]?.at ?? null;
// across the aisle: A<->F, B<->E, C<->D
export const ACROSS = { A: 'F', B: 'E', C: 'D', D: 'C', E: 'B', F: 'A' };
export const across = (seat) => { const s = SEATS[seat]; return s ? `${s.row}${ACROSS[s.letter]}` : null; };

export function roomAt([, , z]) {
  if (z < FWD_BULK) return 'fwd';
  if (z > AFT_BULK) return 'aft';
  return 'cabin';
}
export const ROOM_NAMES = { fwd: 'Forward galley', cabin: 'Cabin', aft: 'Back galley' };

// ---------- Places ----------
export const CHILLER = [-1.45, 0.95, -13.55];
export const BOILER = [1.45, 1.25, -13.6];
export const PA_HANDSET = [1.98, 1.35, -11.05];
export const TABLET = [-0.95, 1.03, -13.6];
export const NOTEBOOK = [0.95, 1.03, -13.6];
export const DOORS = {
  L1: [-2.05, 0, -12.2], R1: [2.05, 0, -12.2],
  L2: [-2.05, 0, 8.0], R2: [2.05, 0, 8.0],
};
export const DOOR_IDS = Object.keys(DOORS);
// the back lavatory: a cubicle in the back galley's right corner, its door facing the nose
export const LAV = { x0: 0.6, x1: 2.05, z0: 9.0, z1: 10.5 };
export const LAV_DOOR = [1.3, 0, 9.0];
export const NAPKINS = [-1.7, 1.0, 9.9];
export const PILE = { z0: rowZ(7) - 0.45, z1: rowZ(8) + 0.4 }; // the bag pile in the aisle at rows 7 and 8
export const PILE_AT = [0, 0, (PILE.z0 + PILE.z1) / 2];
export const NEAR = 3.1; // (feet to the middle of the thing: a little more than the crosshair can manage)
export const SEAT_REACH = 3;

// ---------- The bins over the seats: '9L' is over 9A-C, '9R' over 9D-F ----------
export const binAt = (id) => {
  const m = /^(\d+)([LR])$/.exec(String(id));
  if (!m || +m[1] < 1 || +m[1] > ROWS) return null;
  return [m[2] === 'L' ? -1.55 : 1.55, 1.95, rowZ(+m[1])];
};
export const PACK_BINS = ['7L', '7R', '8R'];
export const BIN_ROWS = 2, BIN_COLS = 5;
// The Puffins' bags, as shapes on a bin's grid ([row, col] cells, before turning)
export const BAGS = {
  guitar: { name: 'the guitar case', cells: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], color: '#7a4a2a' },
  duffel1: { name: 'a long gear duffel', cells: [[0, 0], [0, 1], [0, 2], [0, 3]], color: '#f2c230' },
  duffel2: { name: 'a long gear duffel', cells: [[0, 0], [0, 1], [0, 2], [0, 3]], color: '#f2c230' },
  case1: { name: 'a square rolling case', cells: [[0, 0], [0, 1], [1, 0], [1, 1]], color: '#3a6ad6' },
  case2: { name: 'a square rolling case', cells: [[0, 0], [0, 1], [1, 0], [1, 1]], color: '#c0392b' },
  stroller: { name: 'the folded stroller', cells: [[0, 0], [0, 1], [0, 2]], color: '#555c66' },
  boots: { name: 'the L-shaped boot bag', cells: [[0, 0], [1, 0], [1, 1]], color: '#2e9a5a' },
  pack1: { name: 'a little backpack', cells: [[0, 0]], color: '#ff6f61' },
  pack2: { name: 'a little backpack', cells: [[0, 0]], color: '#9b59b6' },
  pack3: { name: 'a little backpack', cells: [[0, 0]], color: '#1abc9c' },
};
export const BAG_IDS = Object.keys(BAGS);
// cells of a bag turned `rot` quarter turns, shifted so the top-left is [0, 0]
export function turned(cells, rot = 0) {
  let out = cells.map(([r, c]) => [r, c]);
  for (let i = 0; i < ((rot % 4) + 4) % 4; i++) out = out.map(([r, c]) => [c, -r]);
  const r0 = Math.min(...out.map(([r]) => r)), c0 = Math.min(...out.map(([, c]) => c));
  return out.map(([r, c]) => [r - r0, c - c0]);
}

// ---------- The cart: it stops at the back galley or beside a row ----------
export const CART_STOPS = [{ id: 'aft', z: 7.8 }, ...[18, 15, 12, 9, 6, 3].map((r) => ({ id: r, z: rowZ(r) }))];
export const CART_HALF = { x: 0.26, z: 0.42 };
export const SALE_STOP = CART_STOPS.findIndex((s) => s.id === 15);

// ---------- The special meals ----------
export const MEALS = {
  1: ['seared salmon', 'new potatoes', 'dill butter', 'lemon tart'],
  2: ['beef stew', 'potatoes', 'a bread roll', 'a cherry gelatin cup'],
  3: ['pasta stars', 'tomato sauce', 'grated cheese', 'an apple juice box'],
  4: ['spinach omelet', 'rye toast', 'cheddar', 'black coffee'],
  5: ['chicken', 'rice', 'green beans', 'honey glaze'],
  6: ['tofu', 'coconut rice', 'mango', 'lime'],
};
export const MEAL_FOR = { '4A': 6, '9D': 2, '12F': 4, '14C': 1, '16C': 3, '19F': 5 };
export const DINERS = {
  '4A': { name: 'Ines Duarte', want: 'I\'m vegan: no meat, no fish, nothing from a cow or a hen, and no honey either.' },
  '9D': { name: 'Kwame Asante', want: 'Milk doesn\'t agree with me. Anything made from it, really. Oh, and I do love a potato.' },
  '12F': { name: 'Arthur Bell', want: 'Nothing sweet for me. Doctor\'s orders: no puddings, no juice, no sticky sauces.' },
  '14C': { name: 'Hana Kobayashi', want: 'I ordered the fish!' },
  '16C': { name: 'Arthur Bell (age 9)', want: 'I want the one with pasta. And juice!' },
  '19F': { name: 'Liam O\'Connell', want: 'No wheat, please, bread and I aren\'t friends. And I\'m starving: something with meat in it!' },
};
// why a passenger hands a tray back (the first thing on it they can't have)
export const REFUSALS = {
  '4A': { 1: 'salmon, and butter', 2: 'beef', 3: 'cheese', 4: 'eggs and cheese', 5: 'chicken, and honey' },
  '9D': { 1: 'dill butter, and butter is milk', 3: 'cheese', 4: 'cheddar', 5: 'no potatoes', 6: 'no potatoes' },
  '12F': { 1: 'a lemon tart', 2: 'a gelatin cup, that\'s a dessert', 3: 'a juice box', 5: 'a honey glaze', 6: 'sweet mango' },
  '14C': { 2: 'no fish', 3: 'no fish', 4: 'no fish', 5: 'no fish', 6: 'no fish' },
  '16C': { 1: 'no pasta', 2: 'no pasta', 4: 'no pasta', 5: 'no pasta', 6: 'no pasta' },
  '19F': { 1: 'a pastry tart', 2: 'a bread roll', 3: 'pasta', 4: 'rye toast', 6: 'no meat' },
};

// ---------- Duty-free ----------
export const CATALOG = [
  { id: 'lagoon', name: 'Blue Lagoon perfume (square blue bottle)', usd: 26 },
  { id: 'midnight', name: 'Midnight perfume (round blue bottle)', usd: 24 },
  { id: 'seaglass', name: 'Sea Glass perfume (round green bottle)', usd: 22 },
  { id: 'plane', name: 'Wren model airplane', usd: 11 },
  { id: 'globe', name: 'Puffin snow globe', usd: 9 },
];
export const SALE_ITEMS = ['midnight', 'plane'];
export const RATE = 4; // crowns to the dollar
export const PAID = { usd: 20, crowns: 100 };
export const CHANGE_USD = PAID.usd + PAID.crowns / RATE - 35; // 10
// the till: what's in it, and what each is worth in crowns
export const TILL = { c20: 1, c10: 2, c5: 3, c2: 3, c1: 4, b5: 1 };
export const TILL_VALUE = { c20: 20, c10: 10, c5: 5, c2: 2, c1: 1, b5: 5 * RATE };
export const TILL_NAMES = { c20: '20 crowns', c10: '10 crowns', c5: '5 crowns', c2: '2 crowns', c1: '1 crown', b5: '$5 bill' };
export const SATO = '15D';

// ---------- Pass the Puffin ----------
export const MAE = '5C';
export const KIDS = {
  '5C': { name: 'Mae, 5', says: 'Jonah borrowed Pebble! Jonah\'s the one with the orange cap. Pleeease find him.' },
  '8E': { name: 'Jonah (orange cap)', says: 'Pebble? Yeah, I had him. I passed him straight back, three rows.' },
  '11E': { name: 'Priya', says: 'I gave him to the kid across the aisle from me. Straight across.' },
  '11B': { name: 'Leo', says: 'I threw him to the window, two rows ahead. Good throw, too.' },
  '9A': { name: 'Zoe', says: 'I hid him up high, right over my head, so Coach wouldn\'t see! Don\'t tell Coach.' },
};
export const PUFFIN_BIN = '9L';
export const BIN_JUNK = ['Coats, a sun hat and a bag of oranges.', 'A rolled-up beach mat and someone\'s cardigan.', 'Two backpacks and a ukulele.', 'A garment bag and a box of saltwater taffy.', 'Sun hats. So many sun hats.'];

// ---------- The lavatory, the birthday ----------
export const CAKE_TAG = 'FRAGILE · KEEP COOL · FOR GRANDPA ARTHUR, 90 TODAY! SHH! Love, Fiona & Arthur';
export const BIRTHDAY_SEAT = '12F';
export const PA_CHOICES = [
  { seat: '12F', line: 'BELL/ARTHUR MR' },
  { seat: '16C', line: 'BELL/ARTHUR MSTR' },
  { seat: '16B', line: 'BELL/FIONA MS' },
];
export const SPILL_SEAT = '14A';
export const BUMPS_MS = 90000;
export const SCHEDULE_MIN = 50;

// ---------- The cabin check: what isn't ready for landing ----------
export const FAULTS = {
  shade: { seat: '4A', name: 'a window shade down (4A)' },
  table: { seat: '9E', name: 'a tray table down (9E)' },
  recline: { seat: '13B', name: 'a seat leaning back (13B)' },
  laptop: { seat: '17D', name: 'a laptop out (17D)' },
  bag: { seat: '20C', name: 'a bag in the aisle (20C)' },
  toy: { seat: '15E', name: 'the toy airplane flying around (15E)' },
};
export const FAULT_IDS = Object.keys(FAULTS);
export const faultAt = (id) => {
  const f = FAULTS[id];
  if (!f) return null;
  const [x, , z] = seatAt(f.seat);
  if (id === 'shade') return [-2.03, 1.25, z];
  if (id === 'bag') return [-0.25, 0.15, z];
  return [x, 0.9, z];
};

// ---------- Carried things ----------
export const ITEMS = {
  tray1: { name: 'meal tray 1', short: 'tray 1' },
  tray2: { name: 'meal tray 2', short: 'tray 2' },
  tray3: { name: 'meal tray 3', short: 'tray 3' },
  tray4: { name: 'meal tray 4', short: 'tray 4' },
  tray5: { name: 'meal tray 5', short: 'tray 5' },
  tray6: { name: 'meal tray 6', short: 'tray 6' },
  cake: { name: 'the cake box', short: 'cake' },
  kit: { name: 'the celebration kit', short: 'celebration kit' },
  puffin: { name: 'Pebble the puffin', short: 'Pebble' },
  napkins: { name: 'a pack of napkins', short: 'napkins' },
};
export const TRAYS = ['tray1', 'tray2', 'tray3', 'tray4', 'tray5', 'tray6'];

// ---------- The passengers (the named ones; everyone else gets a friendly line) ----------
export const NAMED = {
  ...Object.fromEntries(Object.entries(DINERS).map(([s, d]) => [s, d.name])),
  ...Object.fromEntries(Object.entries(KIDS).map(([s, d]) => [s, d.name])),
  '15D': 'Haruto Sato', '15E': 'Sato\'s niece, Emi', '14A': 'Ray Ruiz', '16B': 'Fiona Bell', '9C': 'Coach Ama Mensah',
  '13B': 'a man fast asleep', '17D': 'a woman typing very fast',
};
// the Puffins: these seats get yellow team shirts and kid-size passengers
export const TEAM = ['7B', '7C', '8D', '8E', '8F', '9A', '9B', '10A', '10B', '10E', '11B', '11E', '11F'];
export const KID_SEATS = [...TEAM, '5C', '16C', '15E'];
export const PASSENGER_LINES = [
  'Morning! Lovely day for it.',
  'Is that the sea down there? Under all the clouds?',
  'I\'m fine, thanks. Just counting the minutes till the beach.',
  'Could I have a water later? No rush.',
  'First time on the Wren. It\'s very... blue.',
  'Shh, the baby\'s finally asleep.',
  'Do you know if the islands have good ice cream? Asking for me.',
  'I like your hat.',
];
export const COACH_LINE = 'Coach Ama Mensah, whistle round her neck: "Sorry about the bags. And the noise. And Jonah. Mostly Jonah."';
export const SATO_LINE = '"The blue perfume in the round bottle, and the little toy airplane for my niece. I\'ll pay with this." He holds out a $20 bill and 100 Larkspur crowns. (Push the cart up to row 15.)';

// ---------- Words ----------
export const CAPTAIN_START = 'DING. "Good morning, crew, it\'s Captain June Whitaker. Full flight today, all 120 seats! When the bins are shut, the cake\'s... uh, the fragile box is stowed, and all four doors are armed and cross-checked, we\'ll push back. Take your time. No, actually, don\'t."';
export const CAPTAIN_TAKEOFF = 'DING. "Cabin crew, doors are armed and the cabin\'s ready: we\'re off! Larkspur Islands in about 50 minutes, arriving 10:00." The engines spool up, the runway rushes past, and the Wren climbs up through the clouds into bright sun.';
export const CAPTAIN_CRUISE = 'DING. The seat-belt sign goes off. Call lights ping on all over the cabin: 4A, 9D, 12F, 14C, 16C, 19F... and 15D, and 5C. Time to look after people.';
export const CAPTAIN_BUMPS = 'DING. "Cabin crew, we\'ve got some bumps ahead, about a minute and a half. Please secure the cabin: the cart back in its galley, brake on, and the hot water off." Ninety seconds!';
export const CAPTAIN_DESCENT = 'DING. "Folks, we\'re starting our descent into the Larkspur Islands. Cabin crew, prepare the cabin for landing." Shades up, tables up, seats up, bags away: the cabin check!';
export const CAPTAIN_LANDED = 'The Wren touches down with a little squeak and rolls to the gate. "Welcome to the Larkspur Islands! Cabin crew, disarm doors and cross-check."';
export const BUMPS_SMOOTH = 'The bumps come: the Wren bounces like a roller coaster for half a minute, the kids cheer, and not one drop is spilled. Smooth.';
export const BUMPS_SPILL = 'The bumps come, and a cup of coffee leaps off a tray onto Ray Ruiz in 14A. He\'s fine, it\'s lukewarm, but he could really use some napkins (back galley).';

export const NOTEBOOK_PAGES = [
  { title: 'Dear crew', lines: ['Eleven years on the Wren, and now she\'s yours. Everything I know is in here. Look after the people and the people look after you.', 'Doors: never check your own door. One arms, a different one checks. That\'s the whole point.', 'Bins: everything has to be shut before pushback. If something won\'t fit, it doesn\'t go in a bin.', 'Love, Dot Albright, purser (retired!)'] },
  { title: 'The seat map', lines: ['Rows 1 (front) to 20 (back). Seats A B C | aisle | D E F, looking toward the nose. A and F are windows, C and D are aisles.', '"Ahead" means toward the nose (smaller row numbers). "Back" means toward the tail.', 'Across the aisle: A and F, B and E, C and D face each other across it.', 'The bins: over each row, one on the left (over A-C, called L) and one on the right (over D-F, called R).'] },
  { title: 'Special meals', lines: ['The caterer is supposed to sticker every lid. When they forget, peek under the lid and ask.', 'Vegan: no meat, no fish, no milk, no eggs, no honey.', 'Milk: butter, cheese, cheddar, cream and yogurt are all milk.', 'Gluten: wheat, rye and barley. So bread, rolls, pasta, pastry (tarts!), rye toast are out.', 'Low sugar: no desserts, tarts, juice, honey or sweet fruit like mango.', 'Ask twice, serve once: every passenger can eat exactly one of the six trays.', 'The manifest\'s meal codes: VGML vegan, NLML no milk, DBML low sugar, FSML fish, CHML child, GFML gluten-free.'] },
  { title: 'The manifest', lines: ['Names are written SURNAME/FIRST NAME, then a title:', 'MR, MRS, MS: grown-ups. MSTR: a boy under 12. MISS: a girl under 12.', 'Two people with the same name? The title tells you which is which.'] },
  { title: 'Duty-free', lines: ['Prices are in dollars. The islands use crowns: $1 = 4 crowns.', 'Customers can pay in either, or both. Add it all up in dollars first.', 'The till gives change in crowns (there\'s usually a $5 bill in there too, worth 20 crowns). Any mix that adds up is fine.', 'The cart rolls one stop at a time, either way (if it rolls toward you, you walk backward with it). Brake off first. Nobody gets past the cart, so tell people where you\'re going.'] },
  { title: 'The lavatories', lines: ['The back one\'s lock sometimes drops shut when the door swings closed, and then it says OCCUPIED with nobody inside.', 'Knock first, always.', 'Then lift the little LAVATORY sign on the door: underneath is a slider. Push it to VACANT and the door opens.', 'The cleaners keep the crew\'s celebration kit in its cabinet. Don\'t ask me why.'] },
  { title: 'Landing', lines: ['Before landing: every shade up, every tray table up, every seat upright, nothing on laps, nothing in the aisle, nothing loose.', 'At the gate: disarm the doors and cross-check, same as before, the other way round.'] },
];

export const HINTS = [
  { id: 'bins', name: 'The bins', hints: [
    'Open the bin panel from the bag pile. Thirty spaces, thirty squares of bags: everything has to fit exactly.',
    'The guitar (5 long) needs a whole row of a bin. The two square cases are 2 by 2: they fit side by side in one bin, with one column left over.',
    'One bin: guitar on top, a duffel and a backpack below. One bin: both square cases and two backpacks. The last: the other duffel, the stroller and the L-shaped boot bag.',
  ] },
  { id: 'cake', name: 'The cake box', hints: [
    'The cake box is too fragile for a bin. Where on an airplane is it cool?',
    'The chiller in the forward galley.',
    'Pick up the cake box (E) from the pile, carry it to the forward galley and put it in the chiller (E).',
  ] },
  { id: 'doors', name: 'The doors', hints: [
    'Four doors: L1 and R1 at the front, L2 and R2 at the back. Arm each one (E), then someone ELSE checks it (E).',
    'You can\'t check a door you armed yourself. With two of you, swap ends.',
    'Arm the doors at your end, walk to the other end (once the bags are away) and check your crewmate\'s doors.',
  ] },
  { id: 'meals', name: 'The special meals', hints: [
    'Peek under all six lids in the chiller, and ask each call light what they can\'t eat. Dot\'s notebook has the special-meals page (B).',
    'Read the small print: butter and cheddar are milk, a tart is pastry (wheat), rye is gluten, mango and gelatin cups are sweet. Each person can eat exactly one tray.',
    '4A: tray 6. 14C: tray 1. 16C: tray 3. 19F: tray 5. 9D: tray 2. 12F: tray 4.',
  ] },
  { id: 'dutyfree', name: 'Duty-free', hints: [
    'Mr. Sato in 15D. Push the cart up to row 15 (brake off first), then open its top.',
    'The round blue bottle is Midnight, $24, and the airplane is $11: $35. He pays $20 + 100 crowns = $45.',
    'He gets $10 back, which is 40 crowns: for example 20 + 10 + 5 + 5. (Or the $5 bill and 20 crowns.)',
  ] },
  { id: 'bumps', name: 'The bumps', hints: [
    'Two things, at both ends of the plane: the cart, and the hot water.',
    'Push the cart all the way back into the back galley and put its brake on. Someone in the forward galley switches the boiler off.',
    'Split up now: one at the cart, one at the boiler. Ninety seconds is plenty if you go at once.',
  ] },
  { id: 'puffin', name: 'Pass the Puffin', hints: [
    'Start with Mae in 5C. Then find the kid in the orange cap.',
    'Each kid tells you where Pebble went from THEIR seat. Dot\'s seat map (B) says what "across" and "ahead" mean.',
    '8E → straight back three rows: 11E → across the aisle: 11B → the window two rows ahead: 9A → the bin over 9A (9L).',
  ] },
  { id: 'lav', name: 'The back lavatory', hints: [
    'Knock first. Then Dot\'s notebook has a page on the lavatories (B).',
    'Lift the LAVATORY sign on the door, then push the slider underneath.',
    'E on the lavatory door: lift the sign, then slide the latch to VACANT. The celebration kit is in the cabinet inside.',
  ] },
  { id: 'birthday', name: 'Happy birthday', hints: [
    'The cake box\'s tag says who it\'s for. The crew tablet\'s manifest lists everyone.',
    'There are two Arthur Bells. MSTR means a boy under 12 (Dot\'s notebook, B). The other one is 90.',
    'Grandpa Arthur is in 12F. Put the LED candle (celebration kit) on the cake at the chiller, make the PA for 12F, then carry the cake to 12F.',
  ] },
  { id: 'check', name: 'The cabin check', hints: [
    'Six things aren\'t ready for landing. Walk the whole aisle and look at windows, tables, seat backs, laps, the floor, and hands.',
    'Rows 4, 9, 13, 15, 17 and 20.',
    '4A shade, 9E tray table, 13B seat back, 17D laptop, 20C bag in the aisle, 15E toy airplane.',
  ] },
];
