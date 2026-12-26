// Sign Here (map 31): where everything stands, what's shuffled each game, and every word in it.
// The story and the puzzles are in design/maps/31-sign-here.md. Meters; north (the gate) is -z.
import { mixedUp, pickOf, shuffled } from '../easy-rules.js';

const H = Math.PI / 2;
export const YARD = { x: 15, z: 13, gate: 3 }; // half sizes; the gate is that far to each side of the middle of the north fence
export const SPAWN = [0, 8.2];
export const DOT = [3.3, 0, 4.4];
export const DOG = [4.35, 0, 5.1];
export const GENERATOR = [-4.6, 0, 10.6];
export const PULLS = 3;

// ----- The four word signs -----
// at: the middle of the sign's face; ry: which way it looks
export const SIGNS = [
  { word: 'MOTEL', at: [-13.1, 5], ry: H, color: '#ff3f8e', what: 'a bed and a moon' },
  { word: 'DINER', at: [13.1, 5], ry: -H, color: '#ffb21f', what: 'a knife and fork' },
  { word: 'BOWL', at: [-8.6, -11.4], ry: 0, color: '#19e3ff', what: 'a ball and a pin' },
  { word: 'CAFE', at: [8.6, -11.4], ry: 0, color: '#a4ff4a', what: 'a steaming cup' },
];
export const LETTER = { w: 0.66, h: 0.82, y: 2.02 };
export const signWidth = (s) => SIGNS[s].word.length * LETTER.w + 0.5;
// where letter i of sign s is, a hair in front of its face
export function letterAt(s, i, out = 0) {
  const { word, at, ry } = SIGNS[s], u = (i - (word.length - 1) / 2) * LETTER.w;
  return [at[0] + Math.cos(ry) * u + Math.sin(ry) * out, LETTER.y, at[1] - Math.sin(ry) * u + Math.cos(ry) * out];
}
export const RACK = { x: -12.6, z: 11.7, step: 0.82, y: 1.4 };
export const rackAt = (i) => [RACK.x + i * RACK.step, 0, RACK.z];
const SPARE = ['Q', 'Z', 'X', 'K', 'U', 'S']; // letters that fit none of the four signs

// The word at the gate: one letter from each sign, in the order of their numbers
export const WORDS = ['COLD', 'FILM', 'FLEW', 'FORM', 'LIME', 'MILE', 'ROOF', 'TALE', 'TILE', 'WARM', 'BEAM', 'BONE', 'CREW', 'LANE', 'LIFT', 'FROM', 'NOTE', 'FORT'];
const orders = (list) => (list.length < 2 ? [list] : list.flatMap((x, i) => orders([...list.slice(0, i), ...list.slice(i + 1)]).map((r) => [x, ...r])));
// every way to number the signs so that a word can be read off them: [[sign, letter], ...] in reading order
export const waysTo = (word) => orders([0, 1, 2, 3]).filter((o) => o.every((s, i) => SIGNS[s].word.includes(word[i]))).map((o) => o.map((s, i) => [s, SIGNS[s].word.indexOf(word[i])]));

// ----- Lola, the diver -----
export const POSES = ['climbs', 'jumps', 'tucks', 'dives', 'splashes'];
export const DIVER = { x: 13.7, z: -4, step: 1.42 };
export const figureAt = (f) => [DIVER.x, 0, DIVER.z + (f - 2) * DIVER.step];
export const knobAt = (k) => [12.95, 0, DIVER.z + (k - 2) * 0.95];

// ----- Big Red, the rooster -----
export const PARTS = ['comb', 'neck', 'body', 'tail'];
export const GASES = [
  { name: 'Neon', glows: 'red', color: '#ff3b2f', like: ['a stop light', 'a ripe tomato'] },
  { name: 'Helium', glows: 'gold', color: '#ffc21f', like: ['an egg yolk', 'a school bus'] },
  { name: 'Krypton', glows: 'green', color: '#6dff57', like: ['a lime', 'fresh peas'] },
  { name: 'Argon', glows: 'blue', color: '#2f9bff', like: ['the sky at noon', 'a swimming pool'] },
  { name: 'Xenon', glows: 'violet', color: '#b45cff', like: ['grape soda', 'a ripe plum'] },
];
export const ROOSTER = { x: -13.7, z: -4 };
export const valveAt = (i) => [-12.95, 0, ROOSTER.z + (1.5 - i) * 1.05];

export const BOARD = [4.1, 0, -12.3];
export const LEVER = [-4.1, 0, -12.3];

export function shuffleGame(rand = Math.random) {
  const missing = SIGNS.map((s) => Math.floor(rand() * s.word.length));
  const letters = SIGNS.map((s, i) => s.word[missing[i]]);
  // no two signs want the same letter: a beginner's first puzzle has one answer
  for (let i = 0; i < 4; i++) while (letters.indexOf(letters[i]) !== i) { missing[i] = (missing[i] + 1) % SIGNS[i].word.length; letters[i] = SIGNS[i].word[missing[i]]; }
  const rack = shuffled([...letters.map((c, i) => ({ c, from: i })), ...shuffled(SPARE, rand).slice(0, 2).map((c) => ({ c, from: Math.floor(rand() * 4) }))], rand);
  const word = pickOf(WORDS, rand), way = pickOf(waysTo(word), rand);
  let numbers; do numbers = mixedUp([1, 2, 3, 4, 5], rand); while (numbers.filter((n, i) => n === i + 1).length > 1);
  const gases = shuffled([0, 1, 2, 3, 4], rand).slice(0, 4);
  return { missing, rack, word, way, wires: mixedUp([0, 1, 2, 3, 4], rand), numbers, gases, like: gases.map(() => Math.floor(rand() * 2)) };
}

// ---------- Words ----------
export const NOTES = {
  postcard: { title: 'An old postcard of Big Red', at: [7.6, 0, 8.0], text: '' },
  chart: { title: 'What glows what', at: [-12.9, 0, -7.4], text: `Fill a glass tube with gas, send a spark through it, and it glows.\n\n${GASES.map((g) => `${g.name}: ${g.glows}`).join('\n')}\n\n(In Dot's yard, anyway. Some of the glass is painted. Don't tell anybody.)` },
  plaque: { title: 'Lola the Diver, Seabreeze Pool, 1957', at: [12.9, 0, -7.9], text: 'Five pictures of Lola. Light them one after the other and she dives.\n\nFrom left to right: she climbs (1), jumps (2), tucks (3), dives (4), splashes (5).\n\nEach switch changes the number of ONE picture. Not the one above it, though. Whoever wired this was very tired.' },
};
export function noteText(p, k) {
  if (k !== 'postcard') return NOTES[k].text;
  const g = p.game, l = (i) => GASES[g.gases[i]].like[g.like[i]];
  return `The picture is black and white. On the back it says:\n\n"Saw the famous rooster today! Wish you could see the colors.\n\nHis comb is like ${l(0)}.\nHis neck is like ${l(1)}.\nHis body is like ${l(2)}.\nHis tail is like ${l(3)}.\n\nThe eggs were fine."`;
}

export const SAY = {
  start: 'Dot: "Evening, kids! Nine o\'clock and not one bulb on. See that red box behind you? That\'s the generator. Give the cord a good pull."',
  power: 'Dot: "There she goes! Now, four signs have each lost a letter. The loose ones are on the rack, back there on the left."',
  letters: 'Dot: "All four words, whole again. That leaves Big Red, the rooster, and Lola, who dives. In any order you like."',
  lettersLast: 'Dot: "All four words, whole again."',
  diver: 'Dot: "Look at her go! Lola hasn\'t dived since 1971."',
  rooster: 'Dot: "THERE\'S my boy! You could see that rooster from the next county."',
  all: 'Dot: "Every sign is lit. Now they\'re going to try to tell you something: look for a letter that can\'t hold still. Then come to the gate."',
  word: 'Dot: "That\'s the magic word! The big lever, left of the gate. Go on. I\'ll hold my hat."',
  won: 'The arch lights up, letter by letter, for the first time in thirty years.',
  end: 'Dot: "I always wondered what it would look like with people in it."',
};
export const REASONS = {
  'too-far': 'Get a little closer.', 'already-done': 'That one\'s already done.', bad: 'That doesn\'t work.', finished: 'It\'s lit. All of it. Look around!', 'no-power': 'Nothing. There\'s no power yet: the generator first.', 'hands-full': 'You\'re holding a letter already. Q puts it back.', 'someone-else': 'Somebody has that one.', 'empty-handed': 'You aren\'t holding anything.',
  'need-letter': 'This sign lost a letter. The loose ones are on the rack, by the south fence.', 'wrong-letter': 'That one doesn\'t fit: the ends of the tubes don\'t meet.', 'not-yet': 'The board at the gate is dark. It wants all six signs lit first.', 'word-wrong': 'BZZT. That isn\'t the word.', 'word-first': 'The lever is locked. It wants the magic word first.', 'no-hint': 'Dot has nothing more to say about that one.', 'unknown-action': '', 'unknown-player': '',
};
export const HINTS = [
  { id: 'power', name: 'The generator' }, { id: 'letters', name: 'The missing letters' }, { id: 'diver', name: 'Lola the diver' }, { id: 'rooster', name: 'Big Red the rooster' }, { id: 'word', name: 'The magic word' }, { id: 'lever', name: 'The big lever' },
];
export function hintText(p, id, n) {
  const g = p.game, sign = (s) => SIGNS[s].word;
  switch (id) {
    case 'power': return ['The generator is the red box by the south fence, behind where you started.', 'Look at the cord on the front of it and press E.', `Pull it ${PULLS} times.`][n - 1];
    case 'letters': return ['Each word sign has a gap. The picture on top tells you what the place sold.', 'Take a letter off the rack with E, carry it to a sign and press E again. Two of the six letters are leftovers.', `They are ${SIGNS.map((s, i) => `${s.word[g.missing[i]]} for ${s.word}`).join(', ')}.`][n - 1];
    case 'diver': return ['The number next to each picture says when it lights up. From left to right they should be 1, 2, 3, 4, 5.', 'Each switch belongs to one picture, but not to the one above it. Press one and watch which number changes.', `From left to right, the switches work picture ${g.wires.map((f) => f + 1).join(', ')}.`][n - 1];
    case 'rooster': return ['Somebody once sent a postcard of him. It\'s pinned to Dot\'s trailer.', 'The postcard says what color everything was. The chart next to the rooster says which gas glows in that color.', `${PARTS.map((q, i) => `${q}: ${GASES[g.gases[i]].name}`).join(', ')}.`][n - 1];
    case 'word': return ['In each of the four word signs, one letter keeps going out. The signs have numbers on them now.', 'Write down the letter that blinks in sign 1, then in signs 2, 3 and 4.', `${g.way.map(([s, i]) => `${sign(s)[i]} from ${sign(s)}`).join(', ')}: ${g.word}.`][n - 1];
    case 'lever': return ['It\'s next to the gate, on the left.', 'The big one with the red handle.', 'Walk up to it and press E.'][n - 1];
  }
  return '';
}
export const HELPER = { title: 'Ask Dot', text: 'Dot has all night. She\'ll tell you a little first, then a lot, then the answer. Pick what you\'re stuck on.', sound: 'talk' };
export const DOG_SAYS = ['Fuse rolls over. This is the most important thing that has happened all day.', 'Fuse has a very good nose, and it\'s cold, and it\'s in your hand.', 'Fuse wags his tail so hard that his front goes along.', 'Fuse sneezes, and looks at you as if it was you.'];
