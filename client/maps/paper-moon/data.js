// Paper Moon (map 4): the words, answers and numbers, shared by the rules (host) and the
// players' side. The design is design/maps/04-paper-moon.md.

export const BASKET_CODE = '385';
// The six flaps in the meadow: who is under each, and the number they hold up
export const FLAPS = [
  { id: 'bush', name: 'the bush', creature: 'hedgehog', number: 3 },
  { id: 'rock', name: 'the rock', creature: 'mouse', number: 1 },
  { id: 'log', name: 'the hollow log', creature: 'snail', number: 5 },
  { id: 'lily', name: 'the lily pad', creature: 'frog', number: 8 },
  { id: 'hay', name: 'the haystack', creature: 'beetle', number: 6 },
  { id: 'cloud', name: 'the cloud', creature: 'robin', number: 4 },
];
// The punch-out keys: teeth heights from the bow to the tip. The lock wants key 2; seen
// through the paper from the meadow its keyhole looks like key 1 (the mirror image).
export const KEYS = [
  { n: 1, teeth: [1, 3, 2] },
  { n: 2, teeth: [2, 3, 1] },
  { n: 3, teeth: [2, 1, 3] },
  { n: 4, teeth: [3, 2, 1] },
];
export const GATE_KEY = 2;
// Houses west to east, and who lives where
export const HOUSES = [
  { n: 1, door: 'red', doorColor: '#d9574a', feature: 'square windows', birds: 2 },
  { n: 2, door: 'butter yellow', doorColor: '#f2c14e', feature: 'two chimneys', birds: 1 },
  { n: 3, door: 'blue', doorColor: '#5b8fc9', feature: 'a round window', birds: 3 },
  { n: 4, door: 'green', doorColor: '#5ea67a', feature: 'a flower box', birds: 2 },
];
export const LETTERS = {
  'letter-wick': { to: 'Mr. Wick', house: 4 },
  'letter-thimble': { to: 'Miss Thimble', house: 1 },
  'letter-hoot': { to: 'Professor Hoot', house: 3 },
  'letter-bramble': { to: 'Mrs. Bramble', house: 2 },
};
export const LETTER_IDS = Object.keys(LETTERS);
export const LINE_BIRDS = 2; // on the washing line: not roofs
export const TOWER_STARS = 6;
export const MOONRISE = { hour: 8, minute: 30 }; // 8 roof birds, 6 stars × 5 minutes
// The fold sequence: four folds, each a line and a direction
export const FOLD_LINES = ['A', 'B', 'C', 'D', 'E', 'F'];
export const FOLDS = [
  { line: 'B', type: 'valley' },
  { line: 'C', type: 'mountain' },
  { line: 'A', type: 'valley' },
  { line: 'F', type: 'mountain' },
];
// The shapes the paper passes through, square to crescent (drawn by textures.js)
export const SHAPES = ['square', 'triangle', 'kite', 'boat', 'crescent'];
// How the strips lie shuffled in the diagram: indexes into FOLDS
export const STRIP_ORDER = [2, 0, 3, 1];
export const LAST_WORD = 'HOME';
export const STAMPS = [
  { letter: 'H', page: 1, where: 'inside the picnic basket lid' },
  { letter: 'O', page: 2, where: 'on the back of the gate\'s padlock' },
  { letter: 'M', page: 3, where: 'on Professor Hoot\'s reply' },
  { letter: 'E', page: 4, where: 'inside the clock tower' },
];

// Things you can carry, and where each one lives
export const ITEMS = {
  scissors: { name: 'paper scissors', home: 'basket', note: 'Little paper scissors, for the solid lines marked with scissors: those are the lines that cut.' },
  'paper-key': { name: 'paper key', home: 'card', note: 'A key cut from the punch-out card.' },
  'letter-wick': { name: 'letter to Mr. Wick', home: 'post-bag', note: 'A letter with a wax seal: "Mr. Wick". No house number.' },
  'letter-thimble': { name: 'letter to Miss Thimble', home: 'post-bag', note: 'A letter addressed in round handwriting: "Miss Thimble". No house number.' },
  'letter-hoot': { name: 'letter to Professor Hoot', home: 'post-bag', note: 'A letter with a feather stamp: "Professor Hoot". No house number.' },
  'letter-bramble': { name: 'letter to Mrs. Bramble', home: 'post-bag', note: 'A letter that smells faintly of bread: "Mrs. Bramble". No house number.' },
  'hoot-reply': { name: 'reply from Professor Hoot', home: 'letterbox-3', note: '' },
  'moon-paper': { name: 'silver moon paper', home: 'tower', note: 'A square of silver paper, printed very faintly with six lettered lines, A to F.' },
  diagram: { name: 'fold diagram', home: 'tower', note: 'Four strips torn from the moon-maker\'s notes, shuffled.' },
  moon: { name: 'paper moon', home: 'fold-table', note: 'A crescent moon, folded from silver paper. It wants to be up in the sky.' },
};
// Hidden until a puzzle gives them out
export const HIDDEN_ITEMS = ['scissors', 'paper-key', 'hoot-reply', 'moon-paper', 'diagram', 'moon'];

export const STORY = {
  letter: [
    'Psst. Reader. Down here, by your shoe.',
    'A moth got onto the shelf last night and nibbled the moon clean out of the last page. Now the story can\'t end, the fox can\'t sleep, and the book won\'t close (with you in it).',
    'Everything you need is in here. Lift the flaps. Pull the tabs. And mind the lines printed on the paper: a solid line marked with scissors is for cutting. Fold lines are never solid: dashes fold toward you (a valley), and dash-and-dot folds away (a mountain).',
    'Help the fox find the moon-maker, fold a new moon, and write the last line. Then the book closes, and you\'re back in bed.',
    'Yours, from the spine · the Bookworm (I can help if you get stuck: just ask me)',
  ],
  page1: [
    'Fox and the Paper Moon',
    'One evening the little fox looked up, and the moon was gone. Only a dotted outline was left where it should be.',
    'She asked everyone she met. The one who sleeps in a coat of spines said, "Not me." The one who sings on a lily pad said, "Not me." And the one who carries her house on her back said, "Ask the moon-maker in the village. And take the picnic."',
  ],
  page2: [
    'So the fox went to the village, where everybody knew everybody, and nobody\'s house had a number.',
    'The mail had come, but the mailman had gone home with a cold. "If I deliver the letters," said the fox, "someone will help me."',
  ],
  news: [
    'VILLAGE NEWS',
    'Professor Hoot won\'t live anywhere without a round window to watch the sky from.',
    'Mrs. Bramble\'s bread is the best in the book. Her door is the color of butter, of course.',
    'Mr. Wick keeps his candles as far from the bakery ovens as the lane allows.',
    'Miss Thimble pops next door to Mrs. Bramble\'s every morning for a fresh roll.',
  ],
  reply: [
    'Dear little fox,',
    'Moons are made at moonrise, and in this book the moon rises at the hour the last birds come home.',
    'Count the birds on the village roofs: that\'s the hour. Every star cut into the top of my tower is five minutes more.',
    'Set my clock to moonrise and the tower will open. You\'ll find what you need inside.',
    'Prof. Hoot',
    'M · p.3',
  ],
  last: 'And under her paper moon, the little fox was finally',
  card: 'PUNCH-OUT KEYS · cut along the solid lines',
  basketTag: 'Three friends, in the order she asked them.',
};

export const NOTES = {
  gate: 'The gate\'s paper padlock hangs on the village side. Through the thin paper you can just see its keyhole, a key-shaped slot, from behind.',
  stamp: (s) => `A little gold stamp: ${s.letter} · p.${s.page}`,
};

export const HINT_PUZZLES = [
  { id: 'flaps', name: 'The picnic basket', hints: [
    'The printed page names three of the fox\'s friends, but never by name. Lift every flap in the meadow.',
    'Spines are a hedgehog, the lily pad is a frog, and a house on her back is a snail. Read their numbers in the order the fox asked them.',
    'Hedgehog 3, frog 8, snail 5: the basket opens to 3 8 5.',
  ] },
  { id: 'key', name: 'The gate', hints: [
    'The padlock is on the village side of the gate. You\'re looking at it from the back.',
    'Through the paper, everything is the wrong way round: the key you need is the mirror image of the keyhole you see.',
    'Cut out key 2 and use it on the gate.',
  ] },
  { id: 'post', name: 'The mail', hints: [
    'Read the Village News on the noticeboard and look closely at each house: doors, chimneys, windows.',
    'The yellow door is Mrs. Bramble\'s. The round window is Professor Hoot\'s. Miss Thimble lives next door to the baker, and Mr. Wick as far from her as he can.',
    'West to east: Miss Thimble 1 (red), Mrs. Bramble 2 (yellow), Professor Hoot 3 (blue), Mr. Wick 4 (green).',
  ] },
  { id: 'clock', name: 'The tower clock', hints: [
    'Professor Hoot\'s reply tells you how to work out moonrise. Count carefully, and only what he asks for.',
    'Only birds on roofs count, not the ones on the washing line; one hides behind a chimney. Then count the stars cut through the top of the tower.',
    '8 birds on the roofs and 6 stars (30 minutes): set the clock to 8:30.',
  ] },
  { id: 'fold', name: 'Folding the moon', hints: [
    'The diagram\'s four strips are shuffled. Each one shows a shape before and after one fold.',
    'Start with the strip that begins with a square and chain them: each strip\'s "after" is the next one\'s "before". Dashed lines are valleys; dash-dot lines are mountains.',
    'B valley, C mountain, A valley, F mountain.',
  ] },
  { id: 'moon', name: 'Moonrise', hints: [
    'The moon belongs in the dotted outline on the night-sky page.',
    'Hang the paper moon on the hook by the string, then pull the MOONRISE tab.',
    'Put the moon on the hook (E while carrying it), then pull the MOONRISE tab next to it.',
  ] },
  { id: 'last', name: 'The last line', hints: [
    'There are four gold stamps along the way (under the basket lid, behind the padlock, on Hoot\'s reply, inside the tower). Click each one to add it to the stamps up top.',
    'Each stamp is a letter with a page number. Put them in page order.',
    'H, O, M, E: the fox was finally HOME.',
  ] },
];
export const hintPuzzle = (id) => HINT_PUZZLES.find((h) => h.id === id) ?? null;
export const itemName = (id) => ITEMS[id]?.name ?? id;
export const timeText = (h, m) => `${h}:${String(m).padStart(2, '0')}`;
