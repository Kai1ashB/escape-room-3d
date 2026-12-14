// Player Two: the words and facts of the map, shared by the host's rules and the players'
// screens. Pure data (no DOM, no Three.js). The design is in design/maps/02-player-two.md.

// ---------- The four disks: one colour and one symbol each, everywhere in the building ----------
export const DISKS = Object.freeze([
  { id: 'ship', name: 'SHIP', color: '#7b5cff', symbol: '▲', item: 'disk-ship' },
  { id: 'music', name: 'MUSIC', color: '#5cf2d6', symbol: '◆', item: 'disk-music' },
  { id: 'lives', name: 'LIVES', color: '#ff6b6b', symbol: '♥', item: 'disk-lives' },
  { id: 'stars', name: 'STARS', color: '#ffd23f', symbol: '★', item: 'disk-stars' },
].map(Object.freeze));
export const diskById = (id) => DISKS.find((d) => d.id === id) ?? null;
// The order they were made in (Oz's notebook), which is the order MAXINE loads them
export const DISK_ORDER = ['music', 'ship', 'stars', 'lives'];

// ---------- Act 1 ----------
// Player One's ship on STARFALL's side art (nose to the right). Player Two flies it mirrored.
export const SPRITE_P1 = Object.freeze([
  '##......',
  '###..##.',
  '.######.',
  '.###.###',
  '.#######',
  '.####...',
  '###.....',
  '##......',
]);
export const SPRITE_P2 = Object.freeze(SPRITE_P1.map((row) => [...row].reverse().join('')));
export const SPRITE_SIZE = 8;
export const spriteBits = (rows) => rows.map((r) => [...r].map((c) => (c === '#' ? '1' : '0')).join('')).join('');
export const SPRITE_ANSWER = spriteBits(SPRITE_P2);
export const BLANK_SPRITE = '0'.repeat(SPRITE_SIZE * SPRITE_SIZE);

// The eight cabinets wired to MAXINE's switch panel: the year Oz bought them (on a brass
// plaque) and whether MAXINE lights their marquee. `at` is where each stands in the arcade.
export const CABINETS = Object.freeze([
  { id: 'laser-llama', name: 'LASER LLAMA', year: 1982, lit: true, color: '#ff6b6b' },
  { id: 'sky-salmon', name: 'SKY SALMON', year: 1987, lit: true, color: '#5cf2d6' },
  { id: 'comet-crush', name: 'COMET CRUSH', year: 1980, lit: true, color: '#ffd23f' },
  { id: 'prism-panic', name: 'PRISM PANIC', year: 1986, lit: false, color: '#7b5cff' },
  { id: 'disco-dragon', name: 'DISCO DRAGON', year: 1985, lit: true, color: '#ff8ad8' },
  { id: 'mole-patrol', name: 'MOLE PATROL', year: 1981, lit: false, color: '#c98a48' },
  { id: 'ghost-garden', name: 'GHOST GARDEN', year: 1983, lit: true, color: '#9be26b' },
  { id: 'turbo-tortoise', name: 'TURBO TORTOISE', year: 1984, lit: false, color: '#56b4e9' },
].map(Object.freeze));
// Switches 1 to 8 (left to right) follow the order the cabinets were bought, oldest first
export const SWITCH_ANSWER = [...CABINETS].sort((a, b) => a.year - b.year).map((c) => (c.lit ? '1' : '0')).join('');
export const STARFALL_YEAR = 1988; // STARFALL has a plaque too, but isn't wired to the panel

// ---------- Act 2 ----------
// The claw machine: 5 columns (left to right from the front) by 4 rows (front to back)
export const CLAW_COLS = 5;
export const CLAW_ROWS = 4;
export const CLAW_PRIZE = Object.freeze({ x: 3, z: 2 }); // column 4, row 3 from the front
export const CLAW_SECONDS = 30;
export const TOKENS_PER_REFILL = 3;

// The Dark Core: 6 × 6 cells of 1 m, row 0 at the back (north), row 5 by the door.
// # server rack · . floor · z zap tile · E the door · P the pedestal with the LIVES disk
export const CORE = Object.freeze([
  'Pz...#',
  '...#.z',
  'z#zz..',
  '.z.#z.',
  '.#z...',
  '#..Ez#',
]);
export const CORE_ORIGIN = Object.freeze([-5, -10]); // x, z of the north-west corner of the maze
export const CORE_CELL = 1;
// Which maze cell a point on the floor is in, or null outside the maze
export function coreCell(x, z) {
  const c = Math.floor((x - CORE_ORIGIN[0]) / CORE_CELL), r = Math.floor((z - CORE_ORIGIN[1]) / CORE_CELL);
  if (r < 0 || r >= CORE.length || c < 0 || c >= CORE[0].length) return null;
  return { c, r, kind: CORE[r][c] };
}
export const coreCentre = (c, r) => [CORE_ORIGIN[0] + (c + 0.5) * CORE_CELL, CORE_ORIGIN[1] + (r + 0.5) * CORE_CELL];

// STARFALL's high-score table (best first), and the STARFALL Cup '88 poster (alphabetical),
// which gives each pilot's ship colour. The yellow ★ pilots, best first, spell the password.
export const HIGH_SCORES = Object.freeze([
  ['SAM', 98450], ['OZV', 93120], ['PIP', 91200], ['KEL', 88760], ['ACE', 85010],
  ['DOT', 81990], ['RAY', 79500], ['IVY', 74230], ['ROB', 70120], ['KIT', 65540],
].map(Object.freeze));
export const PILOTS = Object.freeze({
  ACE: 'stars', DOT: 'lives', IVY: 'music', KEL: 'music', KIT: 'stars',
  OZV: 'ship', PIP: 'stars', RAY: 'stars', ROB: 'ship', SAM: 'stars',
});
export const PASSWORD = HIGH_SCORES.filter(([who]) => PILOTS[who] === 'stars').map(([who]) => who[0]).join('');

// ---------- Act 3 ----------
export const KEYS_SECONDS = 2;
// Sector 8: 12 × 7, row 0 at the top. S start · # asteroid · * checkpoint star · 8 the gate
export const FIELD = Object.freeze([
  '...#...*#...',
  '.#.#.##.#.#.',
  '.#...#..#.#.',
  'S###.#.##.#8',
  '.#...#...*#.',
  '.#.######.#.',
  '...#........',
]);
export const HEARTS = 3;
export function fieldFind(ch) {
  for (let y = 0; y < FIELD.length; y++) { const x = FIELD[y].indexOf(ch); if (x >= 0) return [x, y]; }
  return null;
}
export const FIELD_START = Object.freeze(fieldFind('S'));
// P1 (left stick) steers left and right, P2 (right stick) up and down
export const MOVES = Object.freeze({ left: [-1, 0, 1], right: [1, 0, 1], up: [0, -1, 2], down: [0, 1, 2] });

// The clock: 11:00 PM when the second player arrives; it stops at 11:59
export const CLOCK_START = 23 * 60; // minutes after midnight
export const CLOCK_MINUTES = 59;
export function clockText(elapsedMs) {
  const mins = Math.min(CLOCK_MINUTES, Math.floor(Math.max(0, elapsedMs) / 60000));
  const total = CLOCK_START + mins;
  return `${Math.floor(total / 60) % 12 || 12}:${String(total % 60).padStart(2, '0')} PM`;
}

// ---------- Things you can carry ----------
// home: where it starts or appears; back: where Q (or leaving) puts it
export const ITEMS = Object.freeze({
  'switch-key': { name: 'switch key', home: 'lost-found', note: 'A little silver key on a violet tag: MAXINE · SWITCHES.' },
  'coin-key': { name: 'coin-door key', home: 'shelf-top', note: 'A little brass key on a coral tag: STARFALL · COIN DOOR.' },
  'disk-ship': { name: 'SHIP ▲ disk', home: 'disk-tray', disk: 'ship' },
  'disk-music': { name: 'MUSIC ◆ disk', home: 'claw-chute', disk: 'music' },
  'disk-lives': { name: 'LIVES ♥ disk', home: 'core-pedestal', disk: 'lives' },
  'disk-stars': { name: 'STARS ★ disk', home: 'devkit', disk: 'stars' },
});
export const itemName = (id) => ITEMS[id]?.name ?? id;

// ---------- Words in the world ----------
export const STORY = {
  letter: [
    'Taped to STARFALL, in blue biro:',
    '“If you\'re reading this, MAXINE has locked you in. Sorry, she\'s sentimental.”',
    '“I finished Sector 8 the year Dot left, and I never had the heart to play it alone. It\'s split across four floppy disks, hidden the way Dot and I used to hide things from each other.”',
    '“Put them back together and play it, two of you, one stick each. Then MAXINE will let you go home.”',
    '“The keys you\'ll need are the little ones. Don\'t lose them. · Oz”',
  ],
  printout: [
    'LOCKDOWN 23:00 · PIXEL PALACE CLOSING NIGHT',
    'SECTOR 8 IS STORED ON 4 DISKS. EACH HAS A COLOUR AND A SYMBOL THAT NEVER CHANGE:',
    '▲ SHIP = VIOLET · ◆ MUSIC = TEAL · ♥ LIVES = CORAL · ★ STARS = YELLOW',
    'THE TICKET TUBE CARRIES ONE THING BETWEEN FLOORS. PUT IT IN, IT ARRIVES AT THE OTHER END.',
    'TUBE POWER IS OFF UNTIL PLAYER TWO IS DRAWN.',
    'INSERT PLAYER TWO.',
  ],
};

export const NOTES = {
  sketch: { title: 'Corkboard · Dot\'s sketch', text: 'A pencil drawing of two little ships flying back to back.\n\n“P2 flies the other way! Same ship, flipped like in a mirror, nose to the left. · D.”' },
  wiring: { title: 'Corkboard · wiring chart', text: 'MAXINE · SWITCH PANEL\n\nSwitches 1 to 8, left to right, are wired to the cabinets downstairs in the order Oz bought them, oldest first.\n\nLit marquee = switch UP.\n\n(STARFALL is on its own circuit.)' },
  notebook: { title: 'Oz\'s notebook', pages: [
    'Jun 20 \'88 · Dot wants hearts for the lives. Three little hearts. Done.',
    'Jan 12 \'88 · Wrote the tune tonight. Dot hummed it all the way home.',
    'Apr 1 \'88 · The starfield! Dot says it twinkles too much. It\'s perfect.',
    'Mar 3 \'88 · Dot drew the little ship. Then she drew it again, backwards.',
  ] },
  poster: { title: 'STARFALL CUP \'88 · the pilots', text: 'Every pilot flies for a squad, and every squad has its colour and symbol.' },
  claw: { title: 'Claw-O-Matic', text: 'ONE TOKEN · ONE GO · 30 SECONDS\nThe big sticker on the front glass says PRIZES!!! and hides most of the view.' },
  shutter: { title: 'Front shutter', text: 'Rolled down and locked. MAXINE opens it at closing time.' },
  'stair-door': { title: 'Stair door', text: 'LOCKDOWN · DOOR SEALED' },
};

// The dev kit terminal's prompt for the STARS disk
export const DEVKIT_PROMPT = '★ LOCKED · ASK THE YELLOW SQUAD, BEST FIRST';

// ---------- Hints: HELP.EXE terminals on both floors ----------
export const HINT_PUZZLES = Object.freeze([
  { id: 'sprite', name: 'DRAW PLAYER TWO', hints: [
    'MAXINE wants a drawing of Player Two\'s ship. Someone in the arcade can see Player One\'s ship on STARFALL\'s side.',
    'Arcade: describe STARFALL\'s side art square by square. Lab: read Dot\'s sketch on the corkboard first.',
    'Draw Player One\'s ship mirrored left to right, so its nose points left. Row 1 ends with two squares on the right.',
  ] },
  { id: 'search', name: 'THE LITTLE KEYS', hints: [
    'Each floor has a little key that belongs on the other floor. Look low and look high.',
    'Arcade: crouch (C) by the prize counter. Lab: the top of the tall shelf; the chair helps.',
    'The switch key (lost-and-found box) goes up the tube to MAXINE\'s switch panel. The coin-door key (top of the shelf) goes down to STARFALL.',
  ] },
  { id: 'switches', name: 'MAXINE\'S SWITCHES', hints: [
    'Once the switch key is in, some marquees downstairs light up. The wiring chart on the corkboard explains the rest.',
    'Arcade: read out every cabinet\'s name, the year on its plaque, and whether it\'s lit. Lab: sort them oldest first.',
    'Switches 1 to 8: UP, down, UP, UP, down, UP, down, UP.',
  ] },
  { id: 'claw', name: 'THE CLAW', hints: [
    'You can\'t judge depth through the front glass. Who else can see into the machine?',
    'One person runs the claw while another watches through the side window and calls "in" and "out".',
    'The MUSIC disk is in the 4th column from the left and the 3rd row back.',
  ] },
  { id: 'core', name: 'THE DARK CORE', hints: [
    'Some of the floor in the core zaps you. Someone upstairs can see where.',
    'The security monitor in the lab shows the maze, the zap tiles and a dot for everyone inside. One guides, one walks.',
    'Facing in from the door: 1 in, 2 right, 2 in, 1 left, 2 in, 2 left, 1 back, 2 left, 1 in. The pedestal is in the far left corner.',
  ] },
  { id: 'highscore', name: 'THE YELLOW SQUAD', hints: [
    'STARFALL shows its high scores once it has a token. The dev kit wants something from them.',
    'The tournament poster upstairs tells you which squad each pilot flew for. Keep only the yellow ★ pilots.',
    'Yellow pilots, best score first: SAM, PIP, ACE, RAY, KIT. Their first letters: SPARK.',
  ] },
  { id: 'order', name: 'BUILD ORDER', hints: [
    'MAXINE wants the disks in the order they were made. Someone kept a diary.',
    'Oz\'s notebook on the prize counter dates each piece. The pages are out of order.',
    'MUSIC ◆ (Jan), SHIP ▲ (Mar), STARS ★ (Apr), LIVES ♥ (Jun).',
  ] },
  { id: 'keys', name: 'TWO KEYS', hints: [
    '“The keys you\'ll need are the little ones.” Where did you put them?',
    'The switch key is still in MAXINE and the coin-door key is still in STARFALL.',
    'Two players hold E on the two keys at the same time for two seconds.',
  ] },
  { id: 'sector8', name: 'SECTOR 8', hints: [
    'It takes two pilots: one on each stick of STARFALL.',
    'Player One (left stick) moves left and right, Player Two (right stick) up and down. Call your moves.',
    'Go up the left edge, along the top, then down and right through the gaps; the stars are checkpoints. The 8 gate is on the far right.',
  ] },
]);
export const hintPuzzle = (id) => HINT_PUZZLES.find((h) => h.id === id) ?? null;
