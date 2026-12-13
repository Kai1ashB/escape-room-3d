// Golden Hour: the words and facts of the map, shared by the host's rules and the players'
// screens. Pure data (no DOM, no Three.js). The design is in design/maps/01-golden-hour.md.

// ---------- Answers ----------
export const HATCH_CODE = '6039';
export const TEMPO = 84; // Biscuit purrs 21 times in 15 seconds
export const PURRS_PER_15S = 21;
export const MELODY = ['G', 'E', 'A', 'G', 'C', 'D'];
export const FAVOURITE = 'slow-tides';
export const FAVOURITE_SPEED = 45;
export const MUSIC_BOX = 7; // which of the loft's 9 boxes (0-8)
export const DUET_SECONDS = 3;
export const MIX = [7, 3, 9, 5]; // drums, keys, bass, vocal: storeys of the marked buildings
export const FREQUENCY = '47.21';
export const LIGHTHOUSE_BEARING = 250; // degrees, the way the antenna must point
export const ANTENNA_STEP = 10;
export const ANTENNA_TOLERANCE = 6;

// Suncatcher discs: 8 positions each (45° steps); where they start and where they must be
export const DISCS = Object.freeze([
  { id: 'crescent', name: 'amber crescent', color: '#ffb067', start: 1, target: 4 },
  { id: 'ears', name: 'pink cat ears', color: '#ff7eb6', start: 3, target: 0 },
  { id: 'note', name: 'mint music note', color: '#7cf2d6', start: 6, target: 0 },
]);

// The four parts of the track: one colour and one symbol each, everywhere in the flat
export const PARTS = Object.freeze([
  { id: 'drums', name: 'Drums', color: '#ffb067', symbol: '●' },
  { id: 'keys', name: 'Keys', color: '#7cf2d6', symbol: '▲' },
  { id: 'bass', name: 'Bass', color: '#c9a3ff', symbol: '■' },
  { id: 'vocal', name: 'Vocal', color: '#ff7eb6', symbol: '♥' },
]);

export const SPEEDS = [33, 45, 78];

// ---------- Things you can carry ----------
// home: where it starts (or appears). Records live in the crate.
export const RECORDS = Object.freeze([
  { id: 'slow-tides', title: 'Slow Tides', artist: 'Harbour Lights', cut: 45, note: "Biscuit's favourite. He only likes it the way it was cut.", etching: 'CUT AT 45' },
  { id: 'rainy-waltz', title: 'Rainy Window Waltz', artist: 'The Kettle Club', cut: 33, note: 'For grey Sundays.', etching: 'KC-002' },
  { id: 'ferry-dusk', title: 'Ferry at Dusk', artist: 'June Vale Trio', cut: 33, note: "Our first record. Don't laugh at the hat.", etching: 'JVT-1' },
  { id: 'tidal-lullaby', title: 'Tidal Lullaby', artist: 'Moss & Moon', cut: 33, note: 'Puts me to sleep. Puts Biscuit to sleep faster.', etching: 'M&M 7' },
  { id: 'low-tide', title: 'Low Tide Lounge', artist: 'The Pier Quartet', cut: 78, note: "Grandad's. Handle like an egg.", etching: 'PQ 78-11' },
  { id: 'biscuit-blues', title: 'Biscuit Blues', artist: 'The Whisker Five', cut: 45, note: 'Bought for the title. Biscuit is not a fan.', etching: 'WF-45' },
  { id: 'lantern-street', title: 'Lantern Street', artist: 'Dusk FM House Band', cut: 33, note: 'Recorded right here, in the booth.', etching: 'DFM-01' },
  { id: 'paper-boats', title: 'Paper Boats', artist: 'Saltwater Choir', cut: 33, note: 'Track 3 makes me cry every time.', etching: 'SC-3' },
  { id: 'sunset-overtime', title: 'Sunset Overtime', artist: 'Amberly Brass', cut: 78, note: 'The night of the storm. The sun waited.', etching: 'AB 1999' },
  { id: 'midnight-crossword', title: 'Midnight Crossword', artist: 'J. Vale', cut: 33, note: 'Seven across was always the hard one.', etching: 'JV-X' },
  { id: 'seagull-bossa', title: 'Seagull Bossa', artist: 'Los Gaviotas', cut: 45, note: 'For dancing in the kitchen.', etching: 'LG-45' },
  { id: 'golden-demo', title: 'Golden Hour (demo)', artist: 'June Vale', cut: 33, note: 'Not finished yet. Neither am I.', etching: 'JV-GH' },
].map(Object.freeze));
export const recordById = (id) => RECORDS.find((r) => r.id === id) ?? null;

export const ITEMS = Object.freeze({
  'brass-key': { name: 'brass key', home: 'under-sofa', note: 'A little brass key on a peach tag with a ● on it.' },
  'toy-mouse': { name: 'toy mouse', home: 'speakers', note: "A knitted toy mouse. Very chewed. Very loved." },
  'tape-drums': { name: 'DRUMS tape ●', home: 'drum-machine', part: 'drums' },
  'tape-keys': { name: 'KEYS tape ▲', home: 'piano', part: 'keys' },
  'tape-bass': { name: 'BASS tape ■', home: 'bass-case', part: 'bass' },
  'tape-vocal': { name: 'VOCAL tape ♥', home: 'music-box', part: 'vocal' },
  'songbook-page': { name: 'songbook page', home: 'bookcase-top', readable: true },
  ...Object.fromEntries(RECORDS.map((r) => [`record:${r.id}`, { name: `“${r.title}”`, home: 'crate', record: r.id, readable: true }])),
});
export const itemName = (id) => ITEMS[id]?.name ?? id;

// ---------- Words in the world ----------
export const STORY = {
  answering: [
    '“Hello, it\'s June. If you\'re hearing this you came in the front door, so you\'re one of my fire-escape listeners. Hello.”',
    '“Tonight\'s set is ready, all but the last track. It\'s called Golden Hour, and I wrote it as a duet, because it takes two to finish it.”',
    '“The four parts are hidden around the flat, the way I always hide things. Mix them, take them up to the roof and put them on air before the sun touches the sea.”',
    '“The booth door sticks. It needs a good groove. Feed Biscuit. Love, June.” · beep',
  ],
  cassette: [
    '“Side two, booth edition. If you climbed in the fire escape: the window shuts itself, sorry. Use the hatch in the glass to pass things across.”',
    '“The four parts each have a colour and a shape, and they never change: Drums are peach ●, Keys are mint ▲, Bass is lilac ■, my Vocal is pink ♥.”',
    '“Load them into the four-track, mix them right, and Port Amberly gets its sunset. The sun does like to be on time.”',
  ],
};

export const NOTES = {
  polaroid: { title: 'A polaroid on the booth wall', text: '“Biscuit on the moon.” A crescent moon lying like a smile, a pair of cat ears pointing straight up above it, and a music note standing upright beside them, all glowing on the wall.' },
  'drum-note': { title: 'Sticky note on the drum machine', text: '“Biscuit sets the tempo. Always. (Per minute, of course.)”' },
  'speaker-note': { title: 'Note on the speakers', text: "“Biscuit's mouse. He won't purr without it.”" },
  'mix-note': { title: 'Mix note taped to the desk', text: '“Mix it like the skyline at golden hour.” Four faders, each marked with a colour and a shape: ● ▲ ■ ♥.' },
  'crate-sign': { title: 'Record crate', text: 'Twelve records, spines out. A label in June\'s writing: “Put them back where you found them, please.”' },
  'transmitter-note': { title: 'Taped to the transmitter', text: '“Dusk FM. Point the aerial at the light that keeps the ships safe.”' },
  'piano-sticker': { title: 'Piano', text: 'Little beginner stickers on the white keys: C D E F G A B C.' },
  'box-label': { title: 'Music box', text: '“Two hands, like everything worth doing.” Two wind-up keys, one at each end.' },
  'front-door': { title: 'Front door', text: 'Locked. June\'s note on the inside: “Finish the set first. Then go home and get some sleep.”' },
};

// The crossword on June's loft desk. The shaded squares spell the answer, top to bottom.
export const CROSSWORD = {
  title: 'The Amberly Gazette · Mini crossword by J.V.',
  subtitle: '“The answer\'s in the shade.”',
  rows: [
    { clue: 'Heard every second on the lounge wall (5)', answer: 'TICKS', shade: 0 },
    { clue: "It's upright, with stickers on its keys (5)", answer: 'PIANO', shade: 1 },
    { clue: 'The peach part of tonight\'s track (5)', answer: 'DRUMS', shade: 0 },
    { clue: "What I've gone to see at last (5)", answer: 'OCEAN', shade: 2 },
    { clue: "A certain orange lodger's favourite toy (5)", answer: 'MOUSE', shade: 3 },
  ],
};
export const crosswordAnswer = () => CROSSWORD.rows.map((r) => r.answer[r.shade]).join('');

// ---------- Hints, three per puzzle: a nudge, a clue, the answer ----------
export const HINT_PUZZLES = Object.freeze([
  { id: 'suncatcher', name: 'The coloured light', hints: [
    'The sun is shining through something in the lounge window. Where does that light land?',
    'The three glass discs in the window throw shapes onto the booth\'s back wall. The polaroid next to it shows how they should look. Booth: talk the lounge through turning them.',
    'Crescent lying like a smile, cat ears pointing straight up, music note upright. Then read the small numbers on the wall: 6 0 3 9.',
  ] },
  { id: 'hatch', name: 'The hatch in the glass', hints: [
    'The drawer in the studio glass has a lock on the booth side.',
    'The code is etched into the suncatcher light, once all three shapes are right.',
    'Type 6 0 3 9 on the hatch lock (booth side).',
  ] },
  { id: 'search', name: "Biscuit's mess", hints: [
    'Biscuit bats things into odd places. Look low, and look high.',
    'Crouch (C) and look under the sofa in the lounge. In the booth, climb onto the stool and look on top of the speakers.',
    'The brass ● key goes to the booth (it opens the drum machine), the toy mouse goes to the lounge (give it to Biscuit). Swap them through the hatch.',
  ] },
  { id: 'tempo', name: 'The drum machine', hints: [
    'The sticky note says Biscuit sets the tempo. What does Biscuit do once he has his mouse?',
    'Count his purrs against the ticking wall clock in the lounge, then work out purrs per minute.',
    'He purrs 21 times in 15 seconds: set the drum machine to 84, take the DRUMS tape and put it in the four-track\'s ● slot.',
  ] },
  { id: 'keys', name: 'The scribbled page', hints: [
    'There\'s a book up high in the lounge that you can only reach with a jump.',
    'The songbook page looks like a mess of red and blue. Some colours disappear under coloured light. Which lamp has been on since the drums?',
    'Hold the page (R to read it) next to the red ON AIR lamp in the booth: G E A G C D. Play that on the lounge piano.',
  ] },
  { id: 'bass', name: 'Biscuit on the bass case', hints: [
    'Biscuit won\'t move off the case. What might make a cat get up?',
    'June\'s crossword in the loft spells something in its shaded squares. Find that record in the crate, and look closely at it (R).',
    'The crossword spells TIDES: play “Slow Tides” on the record player at 45.',
  ] },
  { id: 'vocal', name: 'The music box', hints: [
    'Listen in the loft. Something is playing quietly.',
    'Follow the music box sound (or the paw prints) to the right moving box. It needs two people.',
    'It\'s the box in the far corner. Two players hold E on the two wind-up keys at the same time for three seconds.',
  ] },
  { id: 'mix', name: 'The mix', hints: [
    'Every part has its slot in the four-track. Then read June\'s mix note.',
    '“Mix it like the skyline.” Out of the lounge window, four buildings have a coloured window on top. Count how many storeys tall each one is.',
    'Faders: ● 7, ▲ 3, ■ 9, ♥ 5.',
  ] },
  { id: 'roof', name: 'The roof hatch', hints: [
    'The roof hatch is in the loft. It\'s heavy.',
    'One player holds it open (hold E) while the others climb the steps. Up top, prop it open.',
    'Hold E on the hatch, let a friend walk up, then they press E on the brick by the hatch to prop it open.',
  ] },
  { id: 'broadcast', name: 'Going on air', hints: [
    'The station has a frequency. You\'ve been looking at it since you walked in.',
    'The neon sign in the lounge says 4 7 2 1. The note on the transmitter says to point the aerial at the light that keeps ships safe.',
    'Tune to 47.21, turn the aerial towards the lighthouse until the meter is in the green, then press BROADCAST.',
  ] },
]);
export const hintPuzzle = (id) => HINT_PUZZLES.find((h) => h.id === id) ?? null;
