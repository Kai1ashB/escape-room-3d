// The Vanishing Act (map 10): the words, answers and places. The story and puzzle design are in
// design/maps/10-the-vanishing-act.md. Distances are in meters, y up, -z is north.

// ---------- The timer: Mirabel's tricks ----------
export const TRICK_MINUTES = 4;
export const TRICKS = [
  'THE LINKING RINGS',
  'THE ENDLESS SILK',
  'THE FLOATING CANDELABRA',
  'THE TORN AND RESTORED NEWSPAPER',
  'COINS FROM NOWHERE',
  'THE CUPS AND BALLS',
  'THE VANISHING TEAPOT',
  'THE RISING CARDS',
  'THE GLASS THAT REFILLS ITSELF',
  'THE MIND-READING ACT',
  'THE BOTTOMLESS TOP HAT',
  'THE GRAND SUNBURST',
];
export const TOTAL_MINUTES = TRICK_MINUTES * TRICKS.length;

// Once the tricks run out, Mirabel tells jokes (one a minute) to keep the audience happy
export const JOKES = [
  'Why did the magician\'s rabbit retire? It was tired of being pulled out of shape.',
  'I tried sawing a man in half once. Now he lives in two cities.',
  'My card trick went wrong. It was a deck-saster.',
  'What do you call a magician who lost her magic? Ian.',
  'I would do my disappearing act now, but I can\'t find the exit either!',
  'Never trust a magician\'s watch. It\'s always a second hand.',
  'The audience asked for an encore. I asked for a chair.',
  'My top hat is so old the rabbit has a pension.',
];

// ---------- Mirabel's code (Henri's code book) ----------
// The first word of each sentence is a digit; a sentence starting "And finally" ends the number.
export const CODE_WORDS = [
  ['So', 0], ['Now', 1], ['Look', 2], ['Right', 3], ['Quickly', 4],
  ['Tell', 5], ['Please', 6], ['Well', 7], ['Ladies', 8], ['Oh', 9],
];
export const CODE_END = 'And finally';

// What she says through the floor. A line comes in as soon as you're ready for it (after: the thing
// you've done, a flag of the puzzle), so nobody waits for the clock; or on its trick (from) if that
// comes first. Each is repeated after.
export const LINES = [
  {
    id: 'drawer', from: 1,
    text: 'Henri, are you listening? Tell me, madam, is this your hat? Ladies and gentlemen, not a sound! Look closely at my hands. And finally, the rings!',
  },
  {
    id: 'card', from: 2, after: 'drawer',
    text: 'Henri, are you listening? Look at this deck, sir. Right, shuffle it as much as you like. And finally, pick a card, any card!',
  },
  {
    id: 'cue', from: 4, after: 'bolt',
    text: 'Henri, are you listening? Right, this is the big finish. Now, everybody hold your breath. And finally, the golden cage!',
  },
];

// Decode a line the way Henri's book says (used by the tests to check the lines)
export function decode(text) {
  const sentences = text.split(/(?<=[.!?])\s+/);
  let digits = '';
  for (const s of sentences) {
    if (s.startsWith(CODE_END)) return digits;
    const first = s.split(/[\s,]/)[0];
    const word = CODE_WORDS.find(([w]) => w === first);
    if (word) digits += word[1];
  }
  return digits;
}

// ---------- The answers ----------
export const DRAWER_CODE = '582';     // line 1
export const CARD_POSITION = 23;      // line 2: the volunteer's card's place in the stack
export const CUE_NUMBER = 31;         // line 3: tonight's finale cue on Henri's chalkboard
export const BRAKE_CODE = '4716';     // the picture in the dressing room
export const MARK = 210;              // cue 31's revolve mark, in degrees
export const CUE_COLOR = 'blue';      // cue 31's light
export const CRANK_STEP = 15;         // one turn of the crank moves the revolve this many degrees
export const CUE_SECONDS = 45;        // after the cue light goes on, the curtain rises this soon
export const JAM_SECONDS = 30;        // after a wrong card, the cage compartment's lock jams this long
export const LAUGH_SECONDS = 20;      // after a wrong finale, the next try waits this long

// Henri's chalkboard (some of it rubbed out)
export const CUES = [
  { n: 14, mark: 90, color: 'red', note: 'the floating lady' },
  { n: 22, mark: null, color: 'amber', note: 'the sword cabinet' },
  { n: 27, mark: 165, color: null, note: 'interval' },
  { n: 31, mark: 210, color: 'blue', note: 'VOLUNTEERS REAPPEAR' },
  { n: 38, mark: 300, color: 'green', note: 'bows' },
  { n: 46, mark: null, color: 'red', note: 'fire curtain (practice only)' },
];
export const CUE_COLORS = ['red', 'amber', 'green', 'blue'];

// ---------- The stacked deck ----------
export const SUITS = ['clubs', 'hearts', 'spades', 'diamonds'];
export const SUIT_NAMES = { clubs: 'Clubs', hearts: 'Hearts', spades: 'Spades', diamonds: 'Diamonds' };
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const RANK_NAMES = ['Ace', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Jack', 'Queen', 'King'];
// Card n (1 = top): three more than the card above it, the suits round and round
export const cardAt = (n) => ({ rank: RANKS[((n - 1) * 3) % 13], suit: SUITS[(n - 1) % 4] });
export const CARD = cardAt(CARD_POSITION); // { rank: '2', suit: 'spades' }
// The cards on the props-room floor, with their places penciled on the backs
// (none shares the answer's rank or suit, so neither can be guessed off the floor)
export const SCATTERED = [9, 12, 34, 41]; // Q clubs, 8 diamonds, 9 hearts, 4 clubs

// ---------- Places ----------
export const ROOMS = {
  under: { x0: -5, x1: 5, z0: -4, z1: 4, name: 'Under the stage' },
  props: { x0: -13, x1: -5, z0: -4, z1: 4, name: 'The props room' },
  wings: { x0: -13, x1: -5, z0: -12, z1: -4, name: 'The wings' },
  dressing: { x0: -20, x1: -13, z0: -12, z1: -4, name: 'Mirabel\'s dressing room' },
};
// The hidden compartment under the cage: everyone has to be in here for the finale
export const COMPARTMENT = { x0: -1.7, x1: 1.7, z0: -6.2, z1: -4 };
export const TRUNKS = {
  a: { at: [-11.5, 1.0], room: 'props', name: 'the props-room trunk' },
  b: { at: [-11.5, -9.5], room: 'wings', name: 'the trunk in the wings' },
};
// Mirabel's bowing star in the dressing room: the only place the picture comes together
export const STAR = { at: [-19.0, -10.5], radius: 0.35 };
// Where the picture is aimed from the star (eye height), toward the room's far corner
export const STAR_LOOK = [-13.6, 1.5, -4.2];

export const inBox = (b, [x, z]) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1;
export function roomAt(pos) {
  for (const [id, r] of Object.entries(ROOMS)) if (inBox(r, pos)) return id;
  if (inBox(COMPARTMENT, pos)) return 'compartment';
  return null;
}

// ---------- What there is to read ----------
export const CODE_BOOK = [
  'HENRI & MIRABEL · THE MIND-READING CODE · not to leave the theater',
  'When I talk to you from the stage, only the FIRST WORD of each sentence counts.',
  'So = 0 · Now = 1 · Look = 2 · Right = 3 · Quickly = 4',
  'Tell = 5 · Please = 6 · Well = 7 · Ladies = 8 · Oh = 9',
  'Any other first word: ignore it. When I start a sentence with "And finally", the number is finished.',
  'P.S. Henri, "Henri, are you listening?" means the next bit is for you.',
];
export const DECK_NOTES = [
  'M.\'s stack (learn it, Henri!)',
  'Each card is THREE more than the card above it. After the King, start again at the Ace. So three more than a 5 is an 8, and three more than a Jack is an Ace (Queen, King, Ace).',
  'The suits go round: Clubs, Hearts, Spades, Diamonds, Clubs...',
  'The volunteer always "picks" the card I tell you from the stage. Set it in the cage lock beforehand!',
];
export const CHALKBOARD_TITLE = 'CUES · MATINEE';

// ---------- Hints: Henri's notes under the door ----------
export const HINTS = [
  { id: 'code', name: 'Mirabel\'s lines', hints: [
    'Hic! Sorry. Mirabel\'s code book is on the props-room shelf. Read it, then read her lines again (the notepad under the stage keeps them).',
    'Only the first word of each sentence counts. Skip "Henri, are you listening?", stop at "And finally".',
    'Her first line gives 5 8 2: that\'s my bench drawer.',
  ] },
  { id: 'trunk', name: 'The trunks', hints: [
    'Hic! The door to the wings is bolted on the far side. Our two trunks are one trick: in one, out of the other.',
    'One of you climbs into the props-room trunk. Someone else raps on its lid. You can\'t rap from inside!',
    'Whoever comes out in the wings: walk to the props-room door and slide the bolt.',
  ] },
  { id: 'picture', name: 'The dressing room', hints: [
    'Hic! The key in my drawer opens Mirabel\'s dressing room, off the wings.',
    'The gold streaks only make sense from one spot: the little star where she practices her bow.',
    'Stand on the star and look at the far wall: 4 7 1 6. That\'s the revolve brake.',
  ] },
  { id: 'deck', name: 'The stacked deck', hints: [
    'Hic! Her second line tells you which card in the stack is the volunteer\'s.',
    'The cards on the props-room floor have their places penciled on the back. Count on from one of them: three more each time, the suits in turn.',
    'Card 23 is the Two of Spades. Set it on the compartment lock.',
  ] },
  { id: 'revolve', name: 'The revolve', hints: [
    'Hic! Her third line names a cue on my chalkboard.',
    'Cue 31 says where the revolve stops and what color the cue light is. Release the brake, then crank.',
    'Crank the revolve to 210 degrees. The cue light is blue.',
  ] },
  { id: 'finale', name: 'Ta-da', hints: [
    'Hic! Everyone has to be in the compartment when the silk comes off. All of you.',
    'The cue light gives you 45 seconds. Whoever switches it on has to run back and squeeze in.',
    'Revolve at 210, cue light blue, everyone in the compartment, then pull the cord.',
  ] },
];
