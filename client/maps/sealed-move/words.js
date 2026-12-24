// The Sealed Move: everything that's written down. Notes, postcards, hints and what Pim says.
// {me} and {other} are filled in with White / Black where a text is read from one side.

// Mr. Tack's notice, on an easel on both aprons
export const NOTICE = `GRAND HOTEL ZWISCHENZUG
Sunday, October 17, 1965
To both seconds, White's and Black's

The match is level. Last night the last game was stopped halfway. Mr. Lund wrote down his next move and sealed it, and the envelope hung in the glass all night where both camps could see it. This morning I opened it.

THE SHEET IS BLANK.

I have gone to telephone the League, the Union and my sister. The doors open at ten. No move, no match, and then chess stays split in two for good.

I have put the brakes on my floor pieces. They come off when I'm convinced that the two camps can agree on three things:

1. WHAT HAPPENED. The wind blew the wall board empty. Put last night's position back.
2. WHAT IS THERE. The six pieces on the glass, in the back passage.
3. WHAT COMES NEXT. The two boards on the green tables in your salons.

White's second touches white pieces. Black's second touches black ones. That rule is older than all of us.

A. Tack, Chief Arbiter

P.S. My floor has a bell in it. Whoever stands on a square that the other color guards goes back to their own side.`;

export const SPLIT = `THE GREAT SPLIT, 1931 TO TODAY
(from the program, 2 francs)

Until 1931 there was one world of chess. Then somebody asked how to write a move down.

THE LEAGUE names every square after the piece that begins the game there. The files are QR, QN, QB, Q, K, KB, KN and KR, from White's left to White's right. The rows count from YOUR OWN side: White's 4 is Black's 5. "N-KB3" is a knight to the king's bishop's third.

THE UNION gives every square one name for everybody: a letter from White's left, a to h, and a number from White's side, 1 to 8. The same move is "Nf3".

Both write K, Q, R, B, N and P for king, queen, rook, bishop, knight and pawn, "×" when something is taken, and "ch" or "+" for check. The Union doesn't bother with the P, and when a pawn takes something it writes the pawn's letter first.

They haven't spoken since. They don't share a cafeteria either.`;

export const PROGRAM = `OTTOLINE BRANDT (White, for the League). World champion for ten years. Born in a hotel kitchen, she says, and won't say which. Has never smiled at a board.

CASIMIR LUND (Black, for the Union). The only one who has ever made her think for an hour. Learned the game "on somebody else's half of a board", he says, and won't say whose.

They have never been seen talking to each other. In 1958 they shared a train compartment for nine hours, and the conductor says neither of them said a word. He also says they were both trying not to laugh.`;

export const LETTER_O = `(a page from Ottoline Brandt's own notebook, left open)

Everybody asks why I play so fast against everybody and so slowly against him. With everybody else I'm looking for the best move.

With him I'm looking for the move he'll recognize.`;

export const LETTER_C = `(a page from Casimir Lund's own notebook, left open)

They want to know what I sealed. I said: you'll see when you open it.

They'll look at the paper. I hope somebody looks at the board.`;

export const CHART = `(pencil marks on the door frame, one above the other)

OTTI 1927, 1928, 1929, 1930, 1931
CASI 1927, 1928, 1929, 1930, 1931

and next to the highest two, in two different hands:
"I'm taller." "By a hair." "Hair counts."`;

export const TIN = `(inside the lid of the tin, in a child's writing)

RULES FOR THIS ROOM
1. There is one board so there are no sides.
2. Otti touches the white ones and Casi the black ones, because of last time.
3. If somebody has to go away we finish the game anyway.
4. Nobody loses the last one.

(and under it, in the same two hands, grown up)
Ten cards, no dates. The board on the table stands the way it stood when these ten began. Cream is hers, brown is his. HE BEGINS. There's only one order in which every move can be played.`;

// The last page of the room: what they planned
export const PLAN = `(behind the photograph)

If it ever comes to this position, and it will, because I'll make sure of my half if you make sure of yours: there's a way to finish it so that nobody loses. We found it when we were twelve.

THREE MOVES EACH, AND BLACK BEGINS. Then Black has nowhere left to go, and nobody has said check. That's called STALEMATE, and it's a draw, and a draw leaves the match where it is: level.

It only works if both sides want it. That's the whole question. I'd write it on the sheet, but then it would only be a move.`;

// Ten postcards. The texts belong to a place in the line (0 to 9); which move is on which is worked out for each game.
// Casimir writes first: he's "Uncle Horace" on the Union's side, she's "Aunt Mildred" on the League's.
export const POSTCARDS = [
  'Dear Aunt Mildred, I hope you don\'t mind a card from an uncle you have never met. They say we aren\'t to write to anybody on your side. They never said anything about uncles. Your Horace',
  'Dear Uncle Horace, what a surprise to have an uncle. I had to read you twice under the bedclothes. I am a very old lady of thirteen. Your Mildred',
  'Dear Aunt Mildred, thirteen! Then you\'ll need a stick. My father has a new job at a station. There are no mountains here. I have drawn you one, on the front.',
  'Dear Uncle Horace, that\'s not a mountain, that\'s a hat. I\'ve put it on the wall anyway. I won something on Saturday and they gave me a cup, and I looked round for somebody to tell.',
  'Dear Aunt Mildred, I read about your cup in a newspaper I\'m not supposed to have. I\'ve cut you out. Don\'t let that go to your head, the hat won\'t fit.',
  'Dear Uncle Horace, thank you for the hat. The real one! It came in a box marked BOOKS and it does fit. I wore it to the final, and they all think it\'s for luck.',
  'Dear Aunt Mildred, so that was my hat. I saw you across that enormous hall. We\'re not allowed to say good morning, so I dropped a pawn, and you picked it up. It was the best conversation I had all year.',
  'Dear Uncle Horace, I still have the pawn. My second thinks I count on it. About the train: nine hours! If you had said one word I would have laughed till they stopped it.',
  'Dear Aunt Mildred, there\'s only one round left between us and the same table. They\'ve asked where to hold it. I said I know a hotel halfway up a mountain that looks like a hat.',
  'Dear Uncle Horace, I\'ll be there. I\'ve asked for the big board by the window side. You know what\'s behind it. Don\'t write any more. I\'ll see you across the table, and it\'ll be your move.',
];

export const SAMPLER = 'A sampler, cross-stitch on linen. The other half of the thread is in the other salon.';

// Where a key could be: eight things, the same ones on both sides
export const HIDES = [
  { id: 'teapot', word: 'TEAPOT', name: 'teapot', empty: 'Cold tea, and a good deal of it.' },
  { id: 'globe', word: 'GLOBE', name: 'globe', empty: 'It opens round the equator. There are only peppermints in it.' },
  { id: 'violin', word: 'VIOLIN', name: 'violin case', empty: 'A violin, a bow, and a sandwich.' },
  { id: 'vase', word: 'VASE', name: 'vase', empty: 'Water, and one surprised snail.' },
  { id: 'hatbox', word: 'HATBOX', name: 'hatbox', empty: 'A hat. It really does look like a mountain.' },
  { id: 'boots', word: 'BOOTS', name: 'boots', empty: 'A sock. Somebody will be glad of that.' },
  { id: 'suitcase', word: 'SUITCASE', name: 'suitcase', empty: 'Eleven identical shirts.' },
  { id: 'basket', word: 'BASKET', name: 'basket', empty: 'Pine cones, for the stove.' },
];

export const HINTS = [
  { id: 'wall', name: 'What happened: the wall board', lines: [
    'Each of you has a score sheet on the lectern in your salon, with your own side\'s five moves. Black moves first, then White, and so on. Read the program on the wall of the salon if a line makes no sense: it says how each side names the squares.',
    'The line under the coffee ring is one you can work out. Look at what happens later: a piece that takes something, or is taken, has to have got there somehow.',
    'Go to the stand by the wall board and try the lines you\'re sure of. If a later line can\'t be played, the coffee line was something else. Pim can always take it all back for you.' ] },
  { id: 'glass', name: 'What is there: behind glass', lines: [
    'A number says how many pieces guard that square. But the numbers on your side of the glass are about the other one\'s pieces. So tell them what you see, square by square.',
    'A piece can\'t stand on a square with a number. A 0 is worth a lot: no rook, bishop or queen may look at it along an open line, but a piece in between closes the line.',
    'The knight can\'t be blocked, so begin with it. Then put the pieces of both colors where they shorten each other\'s lines.' ] },
  { id: 'blind', name: 'What comes next: the blind boards', lines: [
    'Both green tables show the same position, but each only shows its own pieces. Before anybody moves, read out where all of yours are: one of you says "rook on c4", the other one writes it down or keeps it in mind.',
    'Mate means that the king is looked at, and that every square he could go to is looked at too, and nobody can take the piece or step in between. Start at the king: which squares round him are still free?',
    'In the third one Black moves first, and helps. Look for the square where the black king, or one of his own pieces, would be most in his way.' ] },
  { id: 'cross', name: 'Touch-move: across the floor', lines: [
    'You can point at the big pieces from anywhere. Stand at the edge and look which squares the other color guards: those are the ones you can\'t stand on. Then ask the other one of you to move what\'s in your way.',
    'A piece can also be a wall. If a rook looks along a row at you, one of your own pieces in between closes the row. And you can walk out to the middle and wait there for the next move.',
    'You don\'t have to cross at the same time. Clear a road for one of you first, and then remember that the one who\'s across can still move their own pieces.' ] },
  { id: 'stitch', name: 'The knight\'s stitches', lines: [
    'Two samplers, one in each salon. One has letters on the light squares, the other one on the dark squares. Together they\'re one board. Begin at the gold star.',
    'A knight jumps two squares one way and one square sideways, and always from a light square to a dark one or back. So the next letter is always on the other sampler. From every letter there\'s only one jump to a new one.',
    'It says where a key is: whose side of the hotel it\'s on, and which thing it\'s in.' ] },
  { id: 'flag', name: 'Flag fall: the clock', lines: [
    'The clock over the floor has two faces, and each of you can only see the hand that belongs to the other one. Your plunger stops your own hand.',
    'When the other one\'s hand comes into the red, ring your bell. They press their plunger when they hear it. Then it\'s the other way round. Three times each.',
    'Ring a little early: it takes a moment to hear a bell and press a button. A miss only puts you back by one.' ] },
  { id: 'cards', name: 'Thirty-four years of postcards', lines: [
    'Black begins, and then they take turns. The board on the little table shows where everything stood. For each card ask: can this be played yet? Is that piece there, and is the road free?',
    'Follow one piece at a time: if a card says "from c4 to e5", another card must have brought it to c4, unless it began there. And a card that answers another one comes after it.',
    'Two kings may never stand next to each other, and nobody may leave their own king looked at. That settles the last doubts.' ] },
  { id: 'draw', name: 'Nobody loses', lines: [
    'You\'re not playing against each other. Together, look for a place where the black king can\'t move and isn\'t looked at, and where no other black piece can move either. The photograph in the playroom shows where the two kings end up.',
    'Black pieces that could still move spoil it. So they have to be blocked, or taken. Black can put a piece where White can take it: that\'s help, too.',
    null ] },
];

export const ENVELOPE = `(on the front, in ink)
SEALED MOVE, game 24, after White's move 41. C. LUND. Not to be opened before 9 o'clock.

(the sheet beside it)
Nothing on this side.

(the other side of it)
Nothing on this side, either.`;

export const TITLES = { 'notice-w': 'To both seconds', 'notice-b': 'To both seconds', 'split-w': 'The Great Split', 'split-b': 'The Great Split', 'program-w': 'The players', 'program-b': 'The players', own: 'Ottoline Brandt\'s notebook', his: 'Casimir Lund\'s notebook', envelope: 'The envelope', chart: 'Pencil marks', tin: 'The tin', photo: 'The photograph' };
export const TEXTS = { 'notice-w': NOTICE, 'notice-b': NOTICE, 'split-w': SPLIT, 'split-b': SPLIT, 'program-w': PROGRAM, 'program-b': PROGRAM, own: LETTER_O, his: LETTER_C, envelope: ENVELOPE, chart: CHART, tin: TIN, photo: PLAN };

// The card in everybody's notebook
export const RULES = [
  ['R', 'The rook goes straight: along a row or up and down a file, as far as it likes, until something is in the way.'],
  ['B', 'The bishop goes diagonally, as far as it likes, until something is in the way.'],
  ['Q', 'The queen goes like a rook or like a bishop, whichever she wants.'],
  ['N', 'The knight jumps: two squares one way and one square sideways. Nothing can be in its way.'],
  ['K', 'The king goes one square in any direction, but never to a square that the other side guards.'],
  ['P', 'The pawn goes one square straight ahead (White\'s toward row 8, Black\'s toward row 1). It only takes diagonally: one square ahead and to the side. Those two are also the squares it guards.'],
];
export const WORDS = `GUARD: a piece guards every square it could take something on. A piece that can't be jumped over closes the line behind it.
TAKE: move to a square where the other side has a piece, and that piece is gone. You never take your own.
CHECK: the king stands on a square the other side guards. He has to get out of it at once: by moving, by taking, or by putting something in between.
MATE: check, and there's no way out. Somebody has lost.
STALEMATE: no check, but the side to move has no move at all. Nobody has lost.

Every square has a name: a letter from White's left (a to h) and a number from White's side (1 to 8).`;

// What Pim says when something has happened
export const SAY = {
  start: 'Psst! I\'m Pim, on the ladder by the wall board. You two aren\'t allowed to talk to each other. I didn\'t hear a thing. Read the notice on the easel.',
  wall: 'Pim: "That\'s it! That\'s how it stood last night. I\'d know that position anywhere, I dusted it."',
  glass: 'Pim: "You agreed on something! Through a pane of glass! Nobody\'s done that since 1931."',
  blind: 'Pim: "Three boards, two people, half a board each. Mr. Tack is going to want to sit down."',
  cross: 'The brakes come off with a clack. Pim: "You can move the big ones now! Just point at them, from anywhere. Mind the bell. And I\'d like to see somebody in the MIDDLE of my hall for once."',
  over: 'You\'re both across. The big pieces are wheeled aside, and nothing rings. Pim: "Go anywhere you like. There\'s a door in my wall board. I\'ve never seen it open."',
  stitch: 'There it is: a small brass key, warm from somebody\'s pocket thirty-four years ago. Pim: "There\'s a keyhole on my board, between d2 and e2. I always thought it was a mistake in the paint."',
  flag: 'Six times in the red. Somewhere behind the wall board a bolt slides back. Pim: "That lock has been waiting for the two of you to be polite to each other."',
  door: 'Six squares of the wall board swing away. It smells of floor wax and peppermint in there.',
  cards: 'The last card swings on its peg. Aunt Mildred, Uncle Horace, and the position on the wall board outside. It\'s the same one. Go and look at the photograph.',
  ten: 'It\'s ten o\'clock! The hall is filling up. Pim: "They want the sealed move. It\'s Black\'s turn. THREE EACH, and nobody loses. Go on!"',
  back: 'Pim wheels every big piece back to where it stood this morning. "Again! Nobody\'s looking. Except me."',
  again: 'Pim puts everything back the way it was. "Nobody saw that. Well. Four hundred people saw that. Again!"',
  draw: 'Stalemate. Black can\'t move, and nobody has said check. It\'s so quiet that you can hear the wind stop. Somebody ought to shake hands.',
  won: 'Four hundred people stand up at once.',
  end: 'Casimir: "You kept the pawn." Ottoline: "You kept the hat." The Split ends the way it began: with two people and one board.',
};
