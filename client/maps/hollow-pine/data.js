// Hollow Pine (map 5): the words, answers and numbers, shared by the rules (host) and the
// players' side. The design is design/maps/05-hollow-pine.md.

export const ROOMS = ['post', 'smithy', 'office'];
export const ROOM_NAMES = { post: 'the Trading Post', smithy: 'the Smithy', office: 'the Telegraph Office', yard: 'the yard', tower: 'the Beacon Tower' };

// ---------- Act 1 ----------
// The horses Silas shod, in the order their shoes hang on his board
export const HORSES = [
  { name: 'Ironside', owner: 'Silas', foaled: 1870, nails: 7, note: 'Silas\'s dray. Pulls like a train, eats like two.' },
  { name: 'Clover', owner: 'Agnes', foaled: 1882, nails: 8, note: 'Agnes\'s. Sweet, idle, fond of sugar.' },
  { name: 'Duchess', owner: 'Josiah', foaled: 1877, nails: 4, note: 'Josiah\'s mare. Bites.' },
  { name: 'Sable', owner: 'Agnes', foaled: 1874, nails: 7, note: 'Agnes\'s. Carried A. up the pass, winter of \'74.' },
  { name: 'Pepper', owner: 'Agnes', foaled: 1879, nails: 6, note: 'Agnes\'s. Steady in snow.' },
];
// Agnes's three, eldest first, as their nails: the Trading Post's padlock
export const POST_CODE = HORSES.filter((h) => h.owner === 'Agnes').sort((a, b) => a.foaled - b.foaled).map((h) => h.nails).join('');
// The Smithy's latch: five rings
export const SMITHY_WORD = 'EMBER';
// The Office's dial: when the last coach of the year left (2:50 + 35 minutes)
export const OFFICE_TIME = '0325';
export const TIMETABLE = [
  { day: 'Monday', times: ['6:15', '11:20'] },
  { day: 'Thursday', times: ['7:05', '2:50'] },
];
export const CHALKBOARD = [
  'Mon 31 Oct · the 11:20 threw a shoe. Off 10 min late.',
  'Thu 3 Nov · the 7:05 on time. Lead horse lame after.',
  'Thu 3 Nov · the 2:50, rear wheel re-tyred. She left 35 min late.',
  '30 Oct · LOW ROAD washed out below the Drop. High road only.',
  'Iron for J.\'s strongbox hinge. Not paid.',
];

// Agnes's station code: every letter as up to four long (-) and short (.) marks. It's the
// family's own, not the usual telegraph code (no outside knowledge needed or useful).
function buildCode() {
  const patterns = [];
  for (let len = 1; len <= 4; len++) for (let i = 0; i < 2 ** len; i++) patterns.push(i.toString(2).padStart(len, '0').replace(/0/g, '.').replace(/1/g, '-'));
  // a fixed shuffle so it doesn't match the usual code
  let s = 1887;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = patterns.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [patterns[i], patterns[j]] = [patterns[j], patterns[i]]; }
  return Object.fromEntries('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((c, i) => [c, patterns[i]]));
}
export const CODE = buildCode();
export const encode = (text) => text.split(' ').map((word) => word.split('').map((c) => CODE[c]));
export const TAPE_1 = 'EMBER';
export const TAPE_2 = 'COACH AT FORK';

// ---------- Act 2 ----------
export const COAL_STRIKES = 3; // blows on the anvil while the iron is hot
export const HEAT_SECONDS = 3; // the bellows have to work this long before the iron glows
export const HOIST_SECONDS = 2; // both ropes hauled this long and the platform reaches the loft
export const NUGGET_OZ = 20;
export const WEIGHTS = { w1: 1, w3: 3, w9: 9, w27: 27 };
export const TRUNK_WORD = 'SABLE';

// ---------- Act 3 ----------
// Agnes's signals, by place on the pass (S short, L long)
export const SIGNALS = [
  { place: 'the Bridge', signals: [{ pattern: 'LL', meaning: 'cross' }, { pattern: 'SLS', meaning: 'wait' }] },
  { place: 'the Fork', signals: [{ pattern: 'SSL', meaning: 'take the high road' }, { pattern: 'LSS', meaning: 'take the low road' }] },
  { place: 'the Drop', signals: [{ pattern: 'LLL', meaning: 'stop' }] },
];
export const RIGHT_SIGNAL = 'SSL';

// Things you can carry, and where each one lives
export const ITEMS = {
  coal: { name: 'scuttle of coal', home: 'coal-bin', note: 'A scuttle of coal from the yard\'s bin. Black dust gets everywhere.' },
  w1: { name: '1 oz weight', home: 'tin', note: 'A little brass weight, stamped 1 OZ.' },
  w3: { name: '3 oz weight', home: 'bucket', note: 'A brass weight stamped 3 OZ, wet from the quench bucket.' },
  w9: { name: '9 oz weight', home: 'hay', note: 'A brass weight stamped 9 OZ, with hay stuck to it.' },
  w27: { name: '27 oz weight', home: 'doorstop', note: 'A heavy brass weight stamped 27 OZ. It was propping the door.' },
  nugget: { name: 'gold nugget', home: 'case', note: 'A lumpy nugget of creek gold. Josiah\'s ledger says 20 oz.' },
  'iron-key': { name: 'iron key', home: 'anvil', note: 'Silas\'s key, black and still warm from the forge.' },
  'brass-key': { name: 'brass key', home: 'strongbox', note: 'Josiah\'s key, bright brass with a J on the bow.' },
  'silver-key': { name: 'silver key', home: 'trunk', note: 'Agnes\'s key, small and silver, on a faded ribbon.' },
  'oil-can': { name: 'oil can', home: 'shelf', note: 'A long-spouted oil can.' },
  matches: { name: 'box of matches', home: 'drawer', note: 'Lucifers, in a tin box. Most of them still dry.' },
};
// Hidden until a puzzle gives them out
export const HIDDEN_ITEMS = ['iron-key', 'brass-key', 'silver-key'];
export const KEY_LOCKS = { 'iron-key': 'lock-iron', 'brass-key': 'lock-brass', 'silver-key': 'lock-silver' };
export const PANS = ['pan-left', 'pan-right'];

export const STORY = {
  agnes: [
    'If you\'re reading this, the light is out and somebody\'s out there in the dark.',
    'Everything you need is here, but it\'s spread three ways, like everything in this family. Talk to each other. That\'s all I ever wanted from the boys.',
    '· A.T.',
  ],
  postTag: 'My three, eldest first. Count the nails Silas drove. · A.T.',
  smithyTag: 'Frozen shut. It\'ll give to Josiah\'s last word down the wire.',
  officeTag: 'Set me to the minute the last coach of the year pulled out. · J.T.',
  timetableNote: 'Last coach of the year: Thursday 3rd November.',
  forgeNote: 'Coal, wind, a steady grip and three good blows. Never could do it on my own. · S.',
  ledger: [
    'ASSAY LEDGER · J. Thorne',
    '12 Aug · dust, Cooper\'s claim: 2 oz',
    '9 Sep · quartz w/ colour, Ridge mine: 11 oz',
    '3 Nov · Nugget, Widow\'s Creek: 20 oz. Box set to its weight. Let S. try to guess it.',
  ],
  scalePlate: 'Weigh it true.',
  trunkTag: 'For the one who carried me up here.',
  towerSign: 'THE LIGHT GOES ON WHEN THE THREE OF YOU ARE IN ONE ROOM.',
  telegraph: 'The sounder sits silent. Its last tape still curls out of the register.',
  map: 'WIDOW\'S PASS · the coach road from the valley to Hollow Pine: the Bridge, then the Fork (the high road and the low road), and the low road along Widow\'s Drop.',
};

export const HINT_PUZZLES = [
  { id: 'horses', name: 'The Post\'s padlock', hints: [
    'The tag talks about Agnes\'s horses and Silas\'s nails. The horses are on the Smithy\'s shoeing board and in the Office\'s stud book.',
    'The stud book says whose each horse was and when it was foaled. Only three were Agnes\'s; put them eldest first and count the nails in each one\'s shoe.',
    'Sable (1874) 7 nails, Pepper (1879) 6, Clover (1882) 8: 7 6 8.',
  ] },
  { id: 'ember', name: 'The Smithy\'s latch', hints: [
    'Josiah\'s last word down the wire is on the tape in the Office. Agnes\'s station code is framed in the Post.',
    'Read the tape\'s marks letter by letter (gaps separate letters) and look each pattern up in Agnes\'s code. It isn\'t the usual telegraph code.',
    'The tape spells EMBER.',
  ] },
  { id: 'coach', name: 'The Office\'s dial', hints: [
    'The Post\'s timetable says when the coaches ran; the Smithy\'s chalkboard says which ran late.',
    'The last coach of the year left on Thursday 3rd November, the later Thursday coach. The chalkboard says how late it was.',
    'The 2:50 left 35 minutes late: 3:25. Set the dial to 0 3 2 5.',
  ] },
  { id: 'forge', name: 'Silas\'s forge', hints: [
    'A cold forge won\'t do anything. It needs fuel, and air.',
    'Bring coal from the yard\'s bin. Then one of you holds the bellows, one holds the tongs, and a third strikes the anvil.',
    'Keep both holds going and strike the anvil three times: the iron key is forged.',
  ] },
  { id: 'scale', name: 'Josiah\'s strongbox', hints: [
    'The ledger says how much the nugget weighs. The four brass weights are scattered: look in tins, buckets, the hay, and by doors.',
    'No mix of weights on one pan makes 20. Who says the weights all have to go on the other pan?',
    'Nugget, 9 and 1 on one pan; 27 and 3 on the other.',
  ] },
  { id: 'loft', name: 'Agnes\'s trunk', hints: [
    'The hayloft\'s too high to climb. The hoist was built for hay, but it\'ll take a person.',
    'One of you stands on the hoist\'s platform while two others haul a rope each. The trunk\'s word is in the stud book.',
    'The horse that carried Agnes up the pass: SABLE.',
  ] },
  { id: 'tower', name: 'The tower door', hints: [
    'Three padlocks: iron, brass and silver. One key for each brother, and one for Agnes.',
    'Silas\'s key is in the forge, Josiah\'s in his strongbox, Agnes\'s in her trunk.',
    'Put each key in the padlock of its own metal.',
  ] },
  { id: 'lamp', name: 'Lighting the beacon', hints: [
    'A lamp needs oil and a flame.',
    'The oil can is on the Smithy shelf; fill it at the drum in the yard. The matches are in the Post\'s counter drawer.',
    'Fill the can at the drum, pour it into the lamp, then strike a match at it.',
  ] },
  { id: 'signal', name: 'The signal', hints: [
    'The telegraph is talking again: read the new tape with Agnes\'s code. The trail map shows what each signal means where.',
    'The tape says where the coach is. The Smithy\'s chalkboard says which road is safe.',
    'The coach is at the Fork and the low road is washed out: short, short, long.',
  ] },
];
export const hintPuzzle = (id) => HINT_PUZZLES.find((h) => h.id === id) ?? null;
export const itemName = (id) => ITEMS[id]?.name ?? id;
// The coach is the timer: its lamps climb out of the valley and reach the Fork after 45 minutes
// (then wait there, so nothing is lost: the coach just looks closer and closer)
export const COACH_MILES = 6;
export const COACH_MINUTES = 45;
export const coachMiles = (ms) => Math.max(0, COACH_MILES * (1 - ms / (COACH_MINUTES * 60000)));
export function coachText(ms) {
  const miles = coachMiles(ms);
  return miles > 0 ? `COACH ${miles.toFixed(1)} MI OUT` : 'COACH AT THE FORK';
}
// The station clock (a prop): 11:00 PM when the telegraph wakes
export const CLOCK_MINUTES = 60;
export function clockText(ms) {
  const mins = Math.floor(ms / 60000);
  const total = 23 * 60 + mins;
  const h = Math.floor(total / 60) % 24, m = total % 60;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}
