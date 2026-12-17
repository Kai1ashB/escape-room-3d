// Dead Heat (map 9): the words, the answers and the fixed numbers. The rules (rules.js) check
// them; the 3D side (world.js, client.js) draws what this describes. The story and the puzzle
// design are in design/maps/09-dead-heat.md.

// ---------- The answer ----------
export const SUSPECTS = [
  { id: 'teddy', name: 'Teddy Vance', role: 'the bellhop' },
  { id: 'harold', name: 'Harold Bloom', role: 'the night clerk' },
  { id: 'vivian', name: 'Vivian Hale', role: 'the singer, Room 106' },
  { id: 'nora', name: 'Nora Whitaker', role: 'the wife' },
  { id: 'crane', name: 'Rupert Crane', role: 'the councilman, Room 102' },
];
export const WEAPONS = [
  { id: 'revolver', name: 'the revolver' },
  { id: 'pick', name: 'the ice pick' },
  { id: 'cord', name: 'the curtain cord' },
  { id: 'pills', name: 'the sleeping pills' },
  { id: 'bottle', name: 'the champagne bottle' },
  { id: 'lamp', name: 'the brass desk lamp' },
];
// The times you can name: every quarter hour from 11 p.m. to 2 a.m.
export const TIMES = Array.from({ length: 13 }, (_, i) => {
  const mins = 23 * 60 + i * 15, h24 = Math.floor(mins / 60) % 24, m = mins % 60;
  const h = h24 % 12 || 12;
  return `${h}:${String(m).padStart(2, '0')} ${h24 >= 12 ? 'p.m.' : 'a.m.'}`;
});
export const ANSWER = { suspect: 'crane', weapon: 'lamp', time: '12:45 a.m.' };
export const TORN_UP_SECONDS = 60; // after a wrong report Ruiz won't read another for this long
export const MATCH_RETRY_SECONDS = 30; // a bad comparison smudges the lift while its powder settles
export const ICE_MINUTES = 45; // the bar's last ice, from when the second detective arrives
export const nameOf = (list, id) => list.find((x) => x.id === id)?.name ?? '';

// ---------- The statements (dealt between the detectives) ----------
export const STATEMENTS = [
  {
    id: 'teddy', who: 'Teddy Vance', role: 'bellhop, 19',
    lines: [
      '"Mr. Whitaker rang down for ice at, what, twenty-eight past twelve? It\'s in the book. I took a bucket up and chipped it for him with the pick right there, because the machine downstairs makes it in one big lump. So yeah, my prints are on that pick. Of course they are."',
      '"He was on his own, in his shirtsleeves like everybody. There was a bottle of champagne already on the stand, and two glasses. He said, \'Leave it, kid, I\'m expecting company.\' He gave me a dime. A dime."',
      '"I was back at the desk with Mr. Bloom by twenty to one and I didn\'t leave it till after Mrs. Whitaker came in screaming. Ask him."',
    ],
  },
  {
    id: 'harold', who: 'Harold Bloom', role: 'night clerk',
    lines: [
      '"I\'m on from eleven till seven. I sit at that desk and I see every soul who goes through this lobby to the rooms. After half past twelve? Nobody. Nobody except Mr. Pell, the salesman, who checked into 105 at quarter to one, and the boy carried his bags and came straight back."',
      '"So if you\'re asking me who went to Mr. Whitaker\'s room, it was somebody who was already inside, Detective. Or somebody who came in the back."',
      '"Teddy was right here with me from twenty to one until long after. I wrote everything down. It\'s all in the register: I write everything down."',
    ],
  },
  {
    id: 'vivian', who: 'Vivian Hale', role: 'singer at the Starlight Room, Room 106',
    lines: [
      '"Sure, I had a drink with Lyle. Midnight, in his room. My lipstick\'s on that glass and I won\'t insult you by lying about it. He wanted to talk about a photograph. I told him what he could do with his photograph and I left at quarter past."',
      '"I couldn\'t sleep in that oven. About half past twelve I went down the hall for some ice. The machine had quit, and Mrs. Ortiz from 101 was already there giving it a piece of her mind. We stood there banging on it like a couple of fools until one, and then we gave up."',
    ],
  },
  {
    id: 'ortiz', who: 'Inés Ortiz', role: 'guest, Room 101',
    lines: [
      '"I am a light sleeper and it is a hundred degrees. The lights dipped once, just after midnight, while I was still lying in bed, and I said, that\'s it, I want ice."',
      '"At half past I was at the ice machine. Miss Hale came along a minute later and we were there together until one o\'clock. It would not give us one cube."',
      '"And while we were standing there I heard it: a crash from along the hall, from 104. It came the very moment the lights dipped, the second time. The whole corridor went brown and then came back. I said to Miss Hale, somebody has knocked over a lamp."',
    ],
  },
  {
    id: 'nora', who: 'Nora Whitaker', role: 'the wife',
    lines: [
      '"I came in on the late train to surprise him. Surprise. I took a cab from the station and checked in at half past one, and the clerk gave me a key, and there he was, on the floor."',
      '"The pills on the nightstand? They\'re his heart pills. I packed them for him myself on Monday, so yes, my fingerprints will be on them. Ask the doctor what the pills have to do with anything."',
      '"I know what Lyle does for a living, Detective. Half this city would like to hit him. I\'d just like to know which half."',
    ],
  },
  {
    id: 'crane', who: 'Rupert Crane', role: 'councilman, Room 102',
    lines: [
      '"I don\'t know what I\'m doing in this bar at three in the morning answering questions from a private detective. I barely knew the man. I\'ve read his column; everybody has."',
      '"I never set foot in Whitaker\'s room. Not tonight, not ever. I was in 102 all night with the radio on, trying to sleep in this heat. You can put that in your report, and you can spell my name right."',
    ],
  },
  {
    id: 'sal', who: 'Sal Moretti', role: 'Councilman Crane\'s driver',
    lines: [
      '"I wait in the car in the alley. That\'s the job. The boss likes the alley: no reporters. I was there from midnight with the windows down, it was so hot."',
      '"At five to one the alley door bangs open and out he comes. In a hurry. Wiping his hands on his handkerchief. Gets in the back and says, drive, Sal. So I drive, round the block, three times, and he says take me back, so I take him back, to the alley again. He went in the way he came out."',
      '"Five to one. I know because the radio was giving the time for the ball game scores."',
    ],
  },
  {
    id: 'pratt', who: 'Dr. Amos Pratt', role: 'the hotel doctor',
    lines: [
      '"One blow to the back of the head, from behind. Something heavy and blunt left a clean, flat-edged bruise. He\'ll have a headache for a week and a story for his column. He\'ll be fine."',
      '"I can tell you what it wasn\'t. There\'s no puncture, so put away that ice pick. No marks on his neck. He wasn\'t shot. And he wasn\'t drugged: he woke up in the ambulance asking for a typewriter."',
      '"When? Don\'t ask me when. I can tell you how; the living will have to tell you when."',
    ],
  },
];
// Who holds which statement: the n-th statement goes to the (n mod players)-th detective, in the
// order they joined. order: player ids still in the room, in joining order
export function deal(order) {
  const out = Object.fromEntries(order.map((id) => [id, []]));
  if (!order.length) return out;
  STATEMENTS.forEach((s, i) => out[order[i % order.length]].push(s.id));
  return out;
}

// ---------- Prints ----------
// The cards on the office corkboard: how each person's print looks
export const PRINT_CARDS = {
  teddy: { name: 'Teddy Vance', pattern: 'loop', opens: 'left', ridge: 'medium', scar: 'across', note: 'a loop opening to the left, a scar straight across it' },
  whitaker: { name: 'Lyle Whitaker', pattern: 'loop', opens: 'right', ridge: 'medium', scar: null, note: 'a loop opening to the right (taken at St. Vincent\'s)' },
  crane: { name: 'Rupert Crane', pattern: 'whorl', ridge: 'fine', scar: 'slant', note: 'a whorl, fine ridges, a scar on the slant' },
  nora: { name: 'Nora Whitaker', pattern: 'whorl', ridge: 'wide', scar: null, note: 'a whorl with wide ridges' },
  vivian: { name: 'Vivian Hale', pattern: 'arch', ridge: 'medium', scar: null, note: 'a plain arch' },
  harold: { name: 'Harold Bloom', pattern: 'tented', ridge: 'medium', scar: null, note: 'a tented arch' },
};
export const CARD_ORDER = ['teddy', 'harold', 'vivian', 'nora', 'crane', 'whitaker'];
// What dusting each surface in Room 104 brings up. print: whose it is (the answer to the match);
// turn: how the lift lies (degrees); found: the line when the powder goes on
export const SURFACES = {
  glass: { name: 'the champagne glass', print: 'vivian', turn: 24, found: 'A clear print comes up on the glass, under the lipstick.' },
  bottle: { name: 'the champagne bottle', print: 'crane', turn: -38, found: 'A good print on the neck of the bottle, where you\'d hold it to pour. The bottle\'s never been opened.' },
  pick: { name: 'the ice pick', print: 'teddy', turn: 60, found: 'A print on the wooden handle of the ice pick.' },
  revolver: { name: 'the revolver', print: 'whitaker', turn: -15, found: 'A print on the revolver\'s grip.' },
  pills: { name: 'the pill bottle', print: 'nora', turn: 100, found: 'A print on the brown glass of the pill bottle.' },
  knob: { name: 'the doorknob', print: null, smear: true, found: 'The doorknob is a mess of smears: the bellhop, the doctor, the ambulance men, Mrs. Whitaker. Nothing you could use.' },
  lamp: { name: 'the desk lamp', print: null, clean: true, found: 'Nothing. Not a print, not a smudge. Not even Whitaker\'s own, on the lamp on his own desk. Somebody wiped it clean.' },
};
export const SURFACE_IDS = Object.keys(SURFACES);
export const MATCHABLE = SURFACE_IDS.filter((s) => SURFACES[s].print);

// ---------- The darkroom ----------
export const FILM = 'Starlite Pan 400';
export const CHART = {
  title: 'STARLITE DEVELOPING TIMES AT 68°F',
  rows: [['Pan 100', '7 min'], ['Pan 400', '9 min'], ['Ortho 50', '5 min']],
  rest: ['Stop bath: 30 seconds.', 'Fixer: 5 minutes.', 'Warmer than 68°F? Take off half a minute for every 2 degrees.'],
};
export const THERMOMETER = 80; // °F, the hottest night of the year
export const DEVELOP = { dev: 6, stop: 0.5, fix: 5 }; // minutes: 9 - (80 - 68) / 2 × 0.5
export const DEV_CHOICES = Array.from({ length: 23 }, (_, i) => 1 + i * 0.5); // 1 to 12 minutes
export const STOP_CHOICES = [0.5, 1, 2];
export const FIX_CHOICES = [1, 2, 3, 4, 5, 6, 8, 10];
export const RELOAD_SECONDS = 20; // loading the spare roll after a spoiled one
export const minutesText = (m) => (m < 1 ? `${Math.round(m * 60)} sec` : `${Number.isInteger(m) ? m : `${Math.floor(m)}½`} min`);
export const PHOTOS = [
  { id: 'track', title: 'The racetrack', scene: 'A man in a good suit hands a fat envelope to a man in a bookie\'s cap, by the rail at a racetrack. The man in the suit is Rupert Crane.', back: 'R.C. & friend, Del Oro, July' },
  { id: 'wedding', title: 'The wedding', scene: 'Vivian Hale in a short veil beside a bandleader with a carnation, both laughing, outside a little chapel.', back: 'V.H. married? since when?' },
  { id: 'tips', title: 'The tip jar', scene: 'The bellhop, Teddy Vance, tipping the band\'s tip jar into his cap behind a potted palm.', back: 'T.V. the band\'s tips' },
  { id: 'corridor', title: 'The corridor', scene: 'Taken from a doorway, looking down this hotel\'s ground-floor corridor: Vivian Hale and Mrs. Ortiz thumping the ice machine. The electric clock above it says 12:41. At the edge of the picture, the brass numbers on the door frame: 104.', back: '(nothing written)' },
];

// ---------- The hotel safe ----------
export const SAFE_BOX = 23;
export const SAFE_BOXES = 30;

// ---------- The ribbon ----------
export const RIBBON = 'RCBYONETONIGHTFIVETHOUSANDORTHEPHOTOSGOTOTHESTARONMONDAYLW';

// ---------- Documents (the shared casebook) ----------
// needs: what has to be done before it can be read (a puzzle flag in the state)
export const DOCS = {
  ruiz: {
    title: 'A note from Lt. Ruiz', where: 'lobby',
    lines: [
      'Detectives,',
      'Five people in the bar who could have done it: the bellhop, the night clerk, the singer from 106, the wife, and the Councilman from 102. My sergeant typed up what everybody told us; you\'ve got those between you.',
      'Whitaker was found at 1:32 by his wife, out cold on the floor of 104. He\'s at St. Vincent\'s and remembers nothing after half past twelve. Nobody\'s touched the room except the doctor and the ambulance men.',
      'Use the house dick\'s office behind the desk: his powder kit, his corkboard, his typewriter. I\'ll be in the lobby. When you know, type it up: WHO, WITH WHAT, and WHEN. I need all three or the judge laughs at me.',
      'The manager\'s keeping them sweet with cold drinks on the house. When the ice runs out, so does their patience. — R.',
    ],
  },
  register: {
    title: 'The hotel register (tonight\'s page)', where: 'lobby',
    lines: [
      'Room 101  Mrs. Inés Ortiz  (since Aug 14)',
      'Room 102  Hon. Rupert Crane  (since Aug 16)',
      'Room 103  — empty —',
      'Room 104  Mr. Lyle Whitaker  (since Aug 15)',
      'Room 105  Mr. Walter Pell, Sacramento. Arrived 12:44 a.m. Bags: T.V.',
      'Room 106  Miss Vivian Hale  (since Aug 10)',
      'Room 104  Mrs. Nora Whitaker, joining her husband. Arrived 1:32 a.m.',
      'NIGHT NOTES (H.B.)',
      '11:00  On duty.',
      '12:10  Lights dipped (the heat). Came back.',
      'Later: the lights dipped again. The ice machine quit for good.',
      '12:51  Rang Acme Refrigeration. No answer.',
      '1:34  Mrs. W. at the desk, screaming. Called Dr. Pratt and the police.',
    ],
  },
  service: {
    title: 'The room-service log', where: 'lobby',
    lines: [
      '12:20  Rm 102. One bottle of champagne, the \'42, on ice, and two glasses. Sent up to Rm 104, guest\'s request. T.V.',
      '12:28  Rm 104. A bucket of ice. T.V.',
      '(nothing more tonight)',
    ],
  },
  keys: {
    title: 'The key rack', where: 'lobby',
    lines: [
      'A board of brass hooks behind the desk, a key on most of them. Guests leave their keys here when they go out.',
      'The hook marked DARKROOM is empty. A paper tag hangs on it: "Lent to Rm 104 (Mr. Whitaker), Tue. — H.B."',
    ],
  },
  ice: {
    title: 'The ice machine', where: 'corridor',
    lines: ['A big enamel ice machine in its alcove, humming at nothing, warm to the touch. A card taped to it in the clerk\'s hand: OUT OF ORDER. DON\'T BANG ON IT.', 'Above it, an electric clock in a wire cage, keeping good time.'],
  },
  clock: {
    title: 'The travel clock', where: '104',
    lines: ['A little wind-up travel clock, face down on the carpet by the nightstand. Its glass is cracked and its hands have stopped at 12:20.', 'It\'s a fine little clock and it\'s been wound: it only stopped because somebody opened its back and pulled the balance. Somebody wanted it to stop at 12:20.'],
  },
  cufflink: {
    title: 'A cufflink', where: '104',
    lines: ['Under the bed, half under the fringe of the bedspread: a gold cufflink. Its face is badly scuffed; no initials are legible.', 'Whitaker\'s cuffs are buttoned.'],
  },
  cord: {
    title: 'The curtain cord', where: '104',
    lines: ['A thick silk cord holding back the curtain, tied in a neat loop round its hook. There\'s a fur of dust along its whole length. Nobody\'s touched it in weeks.'],
  },
  revolver: {
    title: 'The revolver', where: '104',
    lines: ['In the nightstand drawer: a snub-nosed revolver. Six in the cylinder; the barrel is clean and smells of oil, not powder. It hasn\'t been fired. A man in Whitaker\'s line of work keeps one.'],
  },
  pills: {
    title: 'The pill bottle', where: '104',
    lines: ['A brown pill bottle on the nightstand. The label: "L. Whitaker. For the heart. 30 tablets. One a day." You count them: thirty. He hasn\'t even started them.'],
  },
  lamp: {
    title: 'The desk lamp', where: '104',
    lines: ['A heavy brass desk lamp with a square base and a green glass shade, which in this light is gray. The shade has a dent in it. The lamp\'s been set back on the desk crooked, as if in a hurry, and its base is very shiny.'],
  },
  window: {
    title: 'The window', where: '104',
    lines: ['Open as far as it goes, the blinds half down. A fire escape outside, but the dust on its rail hasn\'t been touched, and the drop to the alley is two stories of bare brick. Nobody came in this way.'],
  },
  jacket: {
    title: 'Whitaker\'s jacket', where: '104', needs: 'jacket',
    lines: ['A linen jacket in the wardrobe, too hot to wear tonight. In the pockets: a key on a big wooden tag marked DARKROOM, and a claim ticket for the hotel safe:', 'HOTEL CORVINA · GUESTS\' VALUABLES · BOX No. 23', 'The darkroom is at the far end of the hall. The guests\' valuables are behind the front desk; use the ticket on box 23.'],
  },
  camera: {
    title: 'Whitaker\'s camera', where: '104', needs: 'film',
    lines: ['A press camera on the desk. You wind the film on and take it out: a little metal cassette, the label says STARLITE PAN 400, 12 EXPOSURES. It\'ll need developing.'],
  },
  ribbon: {
    title: 'The typewriter ribbon', where: '104',
    lines: ['Whitaker\'s portable typewriter has a one-time carbon ribbon in it: every key he struck tonight punched one letter into it, in a row, with no spaces and no punctuation.'],
  },
  chart: {
    title: 'The photographer\'s chart', where: 'darkroom',
    lines: [CHART.title, ...CHART.rows.map(([a, b]) => `${a}: ${b}`), ...CHART.rest, 'Trays in order, left to right: DEVELOPER (the brown bottle), STOP BATH (the vinegar), FIXER (the tin of crystals).'],
  },
  thermometer: {
    title: 'The thermometer', where: 'darkroom',
    lines: [`A glass thermometer clipped to the side of the developer tray. It reads ${THERMOMETER}°F. Everything in this hotel reads ${THERMOMETER}°F tonight.`],
  },
  photos: {
    title: 'Whitaker\'s photographs', where: 'darkroom', needs: 'developed',
    lines: PHOTOS.map((ph, i) => `${i + 1}. ${ph.title}. ${ph.scene} On the back: "${ph.back}"`),
  },
  ledger: {
    title: 'Whitaker\'s little black book', where: 'lobby', needs: 'box',
    lines: ['From box 23 in the hotel safe: a little black ledger in Whitaker\'s hand. Initials, sums, dates.', 'V.H.  $200  paid 8/2', 'T.V.  $20 a week  paid', 'H.B.  $50  paid', 'R.C.  $5,000  Friday, by one, my room.', '(Friday became Saturday at midnight. It\'s Saturday now.)'],
  },
};

// ---------- Hunches (three per puzzle) ----------
export const HINTS = [
  { id: 'prints', name: 'The prints', hints: [
    'Take a brush from the powder kit on the house detective\'s desk, then dust things in Room 104. The print cards are on the office corkboard.',
    'Compare the pattern first: loops (opening which way?), whorls (fine or wide ridges?), arches (plain or tented?). Then the scars. The lifts are turned, so turn your head.',
    'Glass: Vivian Hale. Bottle: Rupert Crane. Ice pick: Teddy Vance. Revolver: Lyle Whitaker. Pill bottle: Nora Whitaker. The desk lamp has been wiped clean.',
  ] },
  { id: 'darkroom', name: 'The darkroom', hints: [
    'The darkroom key is in Whitaker\'s jacket in the wardrobe in 104. The film is in his camera. The chart and the thermometer are in the darkroom.',
    'The film is Pan 400: 9 minutes at 68°F. The thermometer says 80°F. Take half a minute off for every two degrees over.',
    'Developer 6 minutes, stop bath 30 seconds, fixer 5 minutes.',
  ] },
  { id: 'safe', name: 'The hotel safe', hints: [
    'Something in Room 104 is a ticket for the guests\' valuables behind the front desk.',
    'Whitaker\'s jacket, in the wardrobe, has a claim ticket.',
    'Open box 23 behind the front desk.',
  ] },
  { id: 'ribbon', name: 'The ribbon', hints: [
    'Wind the ribbon through and read the letters, then find where the words break.',
    'It starts with two initials: R C. Then BY ONE TONIGHT.',
    'R.C., by one tonight, five thousand, or the photos go to the Star on Monday. L.W.',
  ] },
  { id: 'who', name: 'Who', hints: [
    'Everyone with a motive has a photo or a line in the ledger. Now find who couldn\'t have been in 104 when it happened, and who lied about being there.',
    'The register and Teddy, Harold, Vivian, Mrs. Ortiz and Whitaker\'s last photo account for four of them. Who says he never set foot in 104, and what in 104 says otherwise?',
    'Rupert Crane: his prints on the bottle, a scuffed cufflink beneath the bed, his champagne sent to 104, R.C. in the ledger and on the ribbon, and his driver saw him leave by the alley at 12:55.',
  ] },
  { id: 'what', name: 'With what', hints: [
    'Dr. Pratt\'s statement says what kind of thing it was, and what it wasn\'t.',
    'Something heavy and blunt left a flat-edged bruise. It was not a blade, a rope, a shot or a drug. What in that room was wiped clean?',
    'The brass desk lamp: its shade is dented, it was set back crooked, and it has no prints at all.',
  ] },
  { id: 'when', name: 'When', hints: [
    'The travel clock was stopped on purpose. Find the last proof Whitaker was alive and the first proof Crane was gone.',
    'Whitaker was still up at 12:41 in his own photo. Crane left at 12:55, according to his driver. Ortiz places the crash between those events.',
    'Only one quarter-hour choice falls between 12:41 and 12:55: 12:45 a.m.',
  ] },
];
export const hintPuzzle = (id) => HINTS.find((h) => h.id === id);
