// One Credit Short (map 28): everything anybody says or has written down. The story is in design/maps/28-one-credit-short.md.
import { CLASSES, CLASS_NAME, ROOMS, walkMinutes, PHONES } from './school.js';
import { CAPS, FLAVORS, NAMES, LETTERS, STAND_IN, STANDS, TUNES, frameName, noteName, pushesFor, shapeOf, spellings, turnOver, CAKES, cakeKey } from './data.js';

export const CREDITS = { band: 'Band', history: 'History', homeec: 'Home Economics', chem: 'Chemistry', art: 'Art', math: 'Mathematics', library: 'English' };
export const creditName = (c) => CREDITS[CLASSES[c]];
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);

// ----- Papers. Whoever finds one, everybody has it in the notebook (B). -----
export const NOTES = {
  plan: { title: 'Operation Tassel', text: () => `Leon has set up our chairs for forty-one graduations and has never sat down in one of them. Tonight he graduates.

IN THE QUAD BY THE END, PLEASE:
· PROOF that the school owes him his last credit. Start with his record, in the library.
· DIPLOMA. Office. It needs the proof first, and his whole name.
· CAKE. Home Ec, and one spoonful of something from Chemistry.
· CAP AND GOWN. The Math Club has them. Of course it does. It needs his hat size.
· MUSIC. Band. It has to be the one he whistles.
· BANNER. Art.
· EVERYBODY ELSE. We're on a bus outside. Something is parked in our spot.

Half the rooms are locked. His spare keys are in his closet.

He's on his rounds, and he can't find out. DON'T LET HIM SEE YOU IN THE HALLS. In a room you're fine, as long as he isn't in it too.

He answers every telephone, every time.

Tess (class president, until midnight)` },
  rounds: { title: "Leon's rounds", text: () => `Every evening, the same way around. He stops for the clock, the fern, the drinking fountain, the moose, the trophies, and a sip of coffee in his closet.

You'll hear his keys, and he whistles. His flashlight shows what he sees: about as far as two classrooms. He hears running. He can't walk past an open locker without shutting it.

If he finds you, he walks you back to the lobby and gives you a cookie. Whatever you were carrying goes in the lost and found, right next to you.` },
  dial: { title: 'How to open your locker', text: () => `WELCOME, FRESHMEN.

1. Turn the dial to the RIGHT, all the way around at least twice, and stop on the first number.
2. Turn LEFT, go past the first number once, and stop on the second.
3. Turn RIGHT again, straight to the third.
4. Pull.

If it doesn't open, it's not the locker.` },
  phone: { title: 'About the telephone', text: () => `Every room has one. Ring any other room, and he'll walk over and pick it up, wherever he is.

He'll stay on for as long as you give him something to answer. ASK HIM THINGS. If you've got nothing to ask, he goes back to his floors.

We need three things out of him, and we can't just ask: his HAT SIZE, his favorite CAKE, and the NAME his mother gave him. Pretend to be somebody. Never, ever say what it's for.

Tess` },
  index: { title: 'The card drawers', text: (g) => `DRAWER 1, A TO C

APPLEGATE, L. (Class of 1971)
On film: frame ${frameName(g.frames.record)}

Letters go across, numbers go down. Please do not lick the cards.` },
  tune: { title: 'The tune he whistles', text: (g) => `Always the same eight notes, over and over. After the first one it goes:

${shapeText(g.tune)}.

What the notes are called, we couldn't tell you.` },
  record: { title: "Leon's record", text: (g) => `APPLEGATE, L.   Class of 1971   Homeroom 12

LOCKER 212.   COMBINATION ${g.comb.join(' - ')}

CREDITS: 23 of 24.   SHORT: ${creditName(g.dropped).toUpperCase()}

REMARKS: Good with his hands. Good with people. Late once (a moose).

SEE ALSO: classes offered, frame ${frameName(g.frames.table)}. Mr. Lyman's memo, frame ${frameName(g.frames.memo)}.` },
  table: { title: 'Spring 1971: classes offered', text: (g) => `WHEN EACH CLASS IS TAUGHT

${CLASSES.map((c, i) => `${CREDITS[c]}: period${g.offer[i].length > 1 ? 's' : ''} ${list(g.offer[i])}`).join('\n')}

One class each period, periods 1 to 7. Lunch is whenever you're walking.` },
  memo: { title: "Mr. Lyman's memo, May 3, 1971", text: () => `Applegate needs all seven classes and there are seven periods. Four minutes between bells, and nobody runs in my halls.

I have gone by the chart on my wall, and I have tried it every way there is. There is always one walk that takes too long.

It can't be done. I'm sorry about it. He's a good kid.

R. Lyman, Guidance

(If anybody ever finds a way, put it on my board. I'd like to know.)` },
  chart: { title: "Mr. Lyman's walking chart", text: () => `MINUTES ON FOOT, DOOR TO DOOR, BY THE HALLS

${CLASSES.flatMap((a, i) => CLASSES.slice(i + 1).map((b) => [a, b, walkMinutes(a, b)])).filter(([, , m]) => m > 4).map(([a, b, m]) => `${CLASS_NAME[a]} to ${CLASS_NAME[b]}: ${m}`).join('\n')}

Any other two: 4 or less. There are 4 minutes between bells.` },
  rule: { title: 'Rule 9', text: () => `RULE 9
THE COURTYARD DOORS ARE KEPT LOCKED. USE THE HALLS.
Adopted September 7, 1971.` },
  proof: { title: 'The board writes back', text: () => `BY FAX, FROM THE SCHOOL BOARD

Approved, 6 to 0. One of them cried.

Rule 12(c): a class the school could have given him is a class he has. That makes 24.

Print the man his diploma.

I. Hargrove, Principal` },
  club: { title: 'The Locker Problem', text: () => `Push a locker and every MULTIPLE of its number swings: shut ones open, open ones shut. Push 3, and it's 3, 6, 9 and 12.

Number 13 (welded shut since 1958, ha) opens when the row looks exactly like our club picture. That's in the math room.

Yes, there's always a way. No, Leon doesn't know. He shuts them all whenever he walks by.

The Math Club` },
  photo: { title: 'The Math Club picture', text: (g) => `Twelve lockers in a row, and five people very pleased with themselves. OPEN in the picture: ${list(g.photo.map((on, i) => (on ? i + 1 : 0)).filter(Boolean))}. All the others are shut.` },
  cake: { title: 'The cake', text: () => `It was perfect. Then I sneezed.

Largest layer at the bottom, smallest on top, and every one of them FROSTING SIDE UP. My big spatula goes in under any layer, and that one and everything above it comes over in one go.

Then one spoonful of flavoring, and it has to be HIS favorite. Mr. Zielinski keeps the flavorings, not me. The sophomores drink them.

Ms. Fontaine, Home Ec` },
  spell: { title: 'The wall', text: () => `The flavorings are behind the wall. The wall wants to hear the one you're after, and it only speaks element.

Like this: SNACK is Sn, Ac, K. Touch them in order, left to right, the way you'd read it. Some words can be said more than one way, and it isn't fussy.

Mr. Zielinski, Chemistry` },
  art: { title: 'The banner', text: () => `TAKE A SEAT LEON

Thirteen letters. Take a stencil, hold it over a space, roll.

The stencils have had a hard year. Some letters are gone, and some of what's left are numbers. An artist sees what a thing COULD be. F gives a stencil a quarter turn.

Ms. Ibarra, Art` },
  band: { title: "What you read isn't what we hear", text: () => `Read a C on a…
FLUTE, and we hear C.
TRUMPET, and we hear B♭, two steps lower.
HORN, and we hear F, seven steps lower.
ALTO SAX, and we hear E♭, nine steps lower.
(A step is one key on the piano, black ones too: C, D♭, D, E♭, E, F, G♭, G, A♭, A, B♭, B.)

Eight sheets, and the freshmen tore the names off. Four of them are his march, one for each stand. Together they have to come out as the SAME TUNE from the SAME NOTE. The baton's on my stand.

If you don't know which tune it is, go and stand near Leon. (Not too near.)

Ms. Castellano, Band` },
  car: { title: "Driver's Ed", text: () => `One at the wheel, one at the pedals. That's how I've stayed married.

She has to be out of the bus lane and in the space at the far curb, between the wagon and the lunch truck, straight along the curb. The cones stay where they are. There's a class on Monday.

I'm sorry about the windshield. It's tradition. Get out and look. Or have somebody walk ahead and wave.

Coach Rudd` },
  yearbook: { title: 'The Class of 1971', text: () => `Sixty-one pictures, and one gray square.

"L. Applegate. Not pictured. He was fixing the projector."

Under it, in pencil: "One more class. Next year for sure."` },
  last: { title: 'The last round', text: () => `It's all there. It looks wonderful. We're behind the chairs.

He's back at his closet with the last of his coffee, and when that's gone he comes to fold them.

He can't walk past an open locker. Pop one where he can see it, get OUT OF SIGHT, and have the next one open by the time he's looked around. Bring him all the way to the Quad's west doors, the ones we marched in by, and push them open from the inside. He'll see the gap.

There's something of ours in every locker he shuts.

Tess
P.S. A loose locker swings shut by itself after a while, so don't open them all and run.` },
};

// ----- On the telephone -----
// In the calls that get him talking about something we need: the first answer keeps him going, the second gets one more try, the third ends it.
// {it} is what he finally says. `keep` is what he says to the second answer.
export const FACTS = {
  cap: {
    who: 'The Topper Hat Company', it: (g) => CAPS[g.cap], label: 'Hat size',
    steps: [
      { say: "Tamarack High, Leon speaking. If this is about the gum on the gym ceiling, I'm on it.", a: ['Topper Hats here! Could you spare a minute for three questions about hats?', "Is it still up there? The gum?", 'Hi, Leon! How big is your head? No reason.'], keep: "It is. It's older than the gym." },
      { say: "Hats! Well. I've got a floor to do, but I never could say no to a hat. Go on.", a: ['What do you put on when it rains?', 'So… you like hats?', 'Ours are flat and square, with a tassel.'], keep: "I believe I just said so." },
      { say: 'My brown one. I bought it the week my daughter was born. The boiler ate the feather.', a: ['And does it still fit you, after all these years?', 'What did the boiler say about it?', "Wonderful. You'll want a different one for tonight."], keep: "Nothing. It just looked pleased." },
      { say: 'Like the day I bought it. I looked inside just this morning: {it}, it says, plain as anything. You can put me down as satisfied.', a: [] },
    ],
  },
  cake: {
    who: 'Moose 98.3, the Dinner Bell Quiz', it: (g) => FLAVORS[g.flavor], label: 'Favorite cake',
    steps: [
      { say: "Tamarack High, Leon speaking, and if you're selling floor wax, I've got floor wax.", a: ["You're live on the Dinner Bell Quiz! Have you got time for one question?", 'What kind of floor wax?', "We're baking you a— oh. Sorry. Wrong number."], keep: "The slippery kind. We're switching." },
      { say: "I'm on the radio? Me? Hold on. …I've turned mine up, and it's a man talking about gutters.", a: ["He's on after you. First question: what's the best thing anybody ever made for you?", 'It takes a while to get there.', "That's because we made this up."], keep: "Don't I know it. So what's the question?" },
      { say: "That'd be a cake. My mother made it every birthday until I was ten. Then she got the night shift, and I got a card.", a: ['For the jackpot, sir: what kind of cake?', 'What did the card say?', "Great, there are five layers of it in Home Ec."], keep: '"Cake tomorrow." It was a long tomorrow.' },
      { say: '{It}. Nobody makes a {it} cake anymore. I\'d walk to the next town for a slice. …Did I win? Give it to the next fellow.', a: [] },
    ],
  },
  name: {
    who: 'The telephone book', it: (g) => NAMES[g.name], label: 'His whole name',
    steps: [
      { say: 'Tamarack High School, this is Leon.', a: ["This is the phone book. How would you like to be listed this year?", 'Leon who?', "It's for a certif— for the phone book."], keep: 'Applegate. Like the fruit, and the thing you shut.' },
      { say: "Same as always. Applegate, L. You can leave out the number. I'm never home.", a: ["There's another L. Applegate this year. What does your L stand for?", "Where are you, if you're never home?", "We'd like it in fancy letters, on good paper."], keep: 'Here. Somebody has to be.' },
      { say: "Leon. …Well. That's the half of it I kept.", a: ["What's the whole of it? We print these small.", 'Which half was it?', "Lovely. We'll read it out loud in front of everybody."], keep: 'The half that fits on a shirt.' },
      { say: "My mother had big plans. It's {it}. You print that, and I'll come down there and mop your office. Good night, now.", a: [] },
    ],
  },
};
// Calls that are only for keeping him busy. He does the talking; you only have to keep asking.
export const STORIES = {
  mitten: { who: 'Somebody who lost a mitten', lines: ['Tamarack High, Leon speaking. …A mitten? What color?', "I've got nineteen left ones. People lose the left one. I think it's because you wave with the right.", "Anything I find in my halls after the bell goes in the box by the front door. Doesn't matter who was holding it.", 'One winter I sewed the odd ones together. Made a blanket. The boiler wears it.', "If yours turns up I'll put it on the moose. That's where people look first."] },
  weather: { who: 'The weather line', lines: ["Tamarack High. …The weather? Hold on, I'll find a window. …It's nice.", 'June is when this place smells best. Cut grass and floor wax.', 'When I was a student we never went around by the halls. We went straight across: in at the Quad, out at the garden. History to Math before the bell quit ringing.', "Then somebody's shoes met somebody's floor, and they made a rule and locked those doors. That was the fall after I should've graduated.", "Funny. I've had the key for forty-one years, and I still go around."] },
  padlock: { who: "A parent whose kid can't open a locker", lines: ['Tamarack High, Leon speaking. …Right, left, right. Everybody forgets the middle one.', 'A couple of times around to the right, to wake it up, and stop on the first number. Left, past it once, to the second. Right, straight to the third. Pull.', "I've had the same padlock since 1967. Same numbers, too. It's on my key box now.", "I figure nobody would ever go and look up a thing like that.", 'If it still sticks, tell the kid to give the door a tap at the bottom. Not hard. Just so it knows.'] },
  thirteen: { who: 'Somebody with a question about locker 13', lines: ["Tamarack High. …Thirteen? That's been welded shut since 1958. Somebody left a cheese in it over the summer.", 'The Math Club did something to that whole row. You push three, and six, nine and twelve go too. I\'ve shut those doors more often than my own eyes.', "I said, why don't you just open the one you want? They said that's the whole point.", "You start from the small numbers, they said. Get number one right, then two, then three. A big number can't bother a smaller one.", 'Nice kids. I still shut every one of them on my way past.'] },
  moose: { who: 'Somebody who has seen a moose', lines: ["Where? …Is he bronze? Then he's ours.", "He came in 1922, by train. They'd ordered a mouse, for the science room. One letter.", "He's been stolen eleven times, and always by nice people. He weighs nine hundred pounds. He's never made it past the parking lot.", 'I salute him on my rounds. Somebody should.', "If he isn't bronze, don't feed him."] },
  piano: { who: 'The piano tuner', lines: ["Tamarack High. …The piano's fine. It's the only one in there that plays fair.", "I can't read a note, but I've heard that band through a wall for forty-one years. When a flute and a trumpet read the same note, it isn't the same note.", "Ms. Castellano says a trumpet's C comes out a B-flat. I said, so why don't you write it down right? She said, Leon, we do. Four times.", "There's one tune I whistle. It's the march they walk up to. I've only ever heard it from the back.", "Listen to me. You've got a piano to see to."] },
  again: { who: 'Somebody who called before', lines: ["Tamarack High, Leon speaking. …Didn't we talk already?", "I don't mind. It's a big building, and it's a quiet night.", 'You know, forty-one years, and nobody ever called just to talk.'] },
};
export const ASK = ['Really?', 'And then what?', 'No! Go on.', 'How long ago was that?', 'What did you say?', 'Who told you that?', 'Does that happen a lot?', 'What was that like?'];
export const BYE = ['Well, good night, then.', "That's all I wanted to know.", "I'd better let you go."];
export const HANGS_UP = { bad: "…I'm sorry, who did you say this was? Good night.", slow: 'Hello? …Hello? Must be the wires.', meh: "Well. These floors won't wax themselves. Good night.", bye: 'Good night, then. Mind the step.', end: "Well! These floors won't wax themselves. Good night.", gone: 'Hello? …Hello? Must be the wires.', empty: 'Tamarack High, Leon speak— …hm. Nobody there.' };
export const topicName = (k) => (FACTS[k] ?? STORIES[k]).who;
export function factLine(k, g) { const it = FACTS[k].it(g); return { text: it, say: FACTS[k].steps.at(-1).say.replaceAll('{it}', it).replaceAll('{It}', cap(it)) }; }

// ----- When he finds you -----
export const CAUGHT = ["Well, good evening, graduate. Halls are closed. Here, have a cookie.", "You lost? Front door's this way. Oatmeal, today.", "I knew I heard sneakers. Come on. Cookie for the road.", "Still here? So am I. Let's get you to the door.", 'Go home and be a graduate! …All right, one more cookie.', "Forty-one years, and there's always one. Come along."];
export const HUMS = { trophies: 'Every one of you, dusted.', clock: 'Two minutes slow. Same as me.', fern: 'There you go, sweetheart.', fountain: 'Ahh.', moose: 'Evening, General.', coffee: 'Mmm.' };
export const SHUTS = ["Now who left that open?", 'Hm. That one again.', 'There. Good night, locker.', "You'll catch a cold like that."];

// ----- What's in the lockers on the last round -----
export const PICTURES = [
  ['1974', 'You found my retainer. Twice.'], ['1979', 'You let us in when it rained.'], ['1983', "I'm a dentist now. I had to sit down when I heard you were still there."],
  ['1988', "You waited with me until my dad came. It was two hours. You said you weren't busy."], ['1992', 'You fixed my trombone with a spoon.'], ['1997', "I named my dog after you. He's a very good dog."],
  ['2003', 'You learned my name on the first day.'], ['2009', 'I teach here now. You still say good morning first.'], ['2012', "Don't fold the chairs yet."],
];

// What he says to each of them, before he shuts the door
export const LAST_SHUTS = ['Twice. And once in the soup.', 'It was only the one umbrella.', 'A dentist. Well, look at that.', "I wasn't busy.", 'It was a good spoon.', '…A very good dog.', 'It was on your lunch box.', 'Well. One of us had to.', "Don't fold the… hm."];

// ----- The end card -----
export const SUPERLATIVES = {
  cookies: 'Most Likely to Get Caught', phone: 'Best Telephone Voice', hides: 'Most Likely to Live in a Locker', runs: 'Most Likely to Run in the Halls', pass: 'Best Dressed (Antler)', flips: 'Best Hands With a Spatula',
  drove: 'Most Patient Student Driver', carried: 'Most Likely to Say "I\'ve Got It"', lures: 'Most Likely to Leave a Locker Open', walked: 'Best Walker, 1971', pushes: 'Best at Multiplication', none: 'Nicest Person in the Building',
};

// ----- Hints: three for each puzzle, from a nudge to the answer -----
const facts = (g) => `Hat size ${CAPS[g.cap]}, ${FLAVORS[g.flavor]} cake, ${NAMES[g.name]}`;
export const HINTS = {
  start: { title: 'Getting around', at: 'the halls', tips: () => ['Listen for keys and whistling, and look for his flashlight on the floor. Rooms are safe as long as he isn\'t in there with you.', 'His rounds are on the wall of the lobby. Walk behind him and he won\'t notice, as long as you don\'t run.', 'Every room has a telephone. Ring a room far away and keep him talking, and everybody else can go where they like. There\'s also a hall pass in the office.'] },
  record: { title: "Leon's record", at: 'the library', tips: (g) => ['The card drawers say which frame of the film he\'s on. The letters go across, the numbers go down.', 'The reader is backward and upside down: push the film left to see what\'s farther right, and up to see what\'s below.', `He's on frame ${frameName(g.frames.record)}. The other two are ${frameName(g.frames.table)} and ${frameName(g.frames.memo)}.`] },
  keys: { title: 'The key box', at: "Leon's closet, east hall", tips: (g) => ['He has had the same padlock since he was in school. His record would have the numbers.', 'Right, all the way around twice and stop on the first number. Left past it once to the second. Right to the third. He comes back there every round, so let somebody keep him on the telephone.', `The combination is ${g.comb.join(' - ')}.`] },
  facts: { title: "Things you can't ask", at: 'any telephone', tips: (g) => ['Pretend to be the hat company, the radio quiz or the telephone book.', 'The right answer is always the one that asks him something, without a word about tonight.', `${facts(g)}.`] },
  plan: { title: "It can't be done", at: 'the history room', tips: (g) => ['Read the date on Rule 9, by the courtyard doors. Mr. Lyman wrote his memo in May of 1971.', 'In the spring of 1971 you could walk straight across both courtyards. That makes History to Math four minutes instead of six. Nothing else changes, so the way that works has those two next to each other.', `Period 1 to 7: ${g.order.map((c) => CLASS_NAME[CLASSES[c]]).join(', ')}.`] },
  walk: { title: 'Prove it', at: 'the seven punch clocks', tips: () => ['Carry the time card and punch it at the clock next to each classroom\'s door, in the order on the board. Walk. A run doesn\'t count.', 'Between History and Math, go straight across the Quad and the garden. (You need the keys from Leon\'s closet for that.)', 'Let somebody ring Leon in a room that isn\'t on the way, and start walking when he picks up. Then feed the card to the fax machine in the office.'] },
  lockers: { title: 'The Locker Problem', at: 'the east hall', tips: (g) => ['The picture in the math room shows which ones have to be open.', 'Start with the smallest number and never go back: get locker 1 right, then 2, then 3. Pushing a big number never changes a smaller one.', `From all shut, push ${list(pushesFor(g.photo))}.`] },
  cap: { title: 'The right cap', at: 'locker 13', tips: (g) => ['Six caps, six sizes. Somebody has to ask him, without asking him.', 'Ring him up and be the hat company.', `He wears a ${CAPS[g.cap]}.`] },
  cake: { title: 'The cake', at: 'the Home Ec kitchen', tips: (g, p) => ['Work from the bottom up. Bring the largest layer to the top, turn it so the frosting is down if it isn\'t, then turn the whole cake over. Now it\'s at the bottom, frosting up.', 'Then do the same with the next largest, and leave alone what\'s already right.', nextTurn(p.cake)] },
  spell: { title: 'The wall of elements', at: 'the chemistry room', tips: (g) => ['The wall wants the flavor Leon likes best, spelled with the letters on the tiles. The radio quiz can find out which.', 'Touch the tiles in the order you\'d read them. Small letters count: Na is one tile.', `Touch ${spellings(FLAVORS[g.flavor]).sort((a, b) => a.length - b.length)[0].join(', ')}.`] },
  band: { title: 'Four times the same tune', at: 'the band room', tips: (g) => [`First find the sheets with Leon's tune: ${shapeText(g.tune)}. The names of the notes don't matter yet, only whether they go up or down.`, 'Everybody has to sound the same first note. If the flute reads some note, the trumpet has to read two steps higher, the horn seven, the sax nine.', STANDS.map((s, i) => `${s.name}: the sheet that starts on ${noteName(g.key + s.down + TUNES[g.tune][0])}`).join('. ') + '.'] },
  banner: { title: 'The banner', at: 'the art room', tips: (g) => ['Some numbers are letters if you turn them upside down. So is a letter or two.', 'A 3 turned over is an E. A 7 turned over is an L. A Z on its side is an N. A 0 is an O and a 5 will do for an S.', `Gone: ${list(g.missing)}. Use ${list(g.missing.map((l) => `${STAND_IN[l]} for ${l}`))}. All of it: ${LETTERS.split('').join(' ')}.`] },
  car: { title: 'Student driver', at: 'the parking lot', tips: () => ['Two people in the front: A and D turn the wheel, W and S are the pedals. The wheel stays where you leave it.', 'Around the open end of the first row of cones, then around the open end of the second. Somebody outside sees a lot more than somebody inside.', 'For the space: pull up next to the lunch truck, about a door\'s width away. Wheel hard right and back up until you\'re halfway in, then hard left and keep backing.'] },
  diploma: { title: 'The diploma', at: 'the office', tips: (g) => ['The board has to agree first: fax them the time card. The computer needs his whole name, his class and the credit.', 'The name comes from a telephone call (the telephone book). The class and the credit are on his record.', `${NAMES[g.name]} Applegate, 1971, ${creditName(g.dropped)}.`] },
  carry: { title: 'Getting it all to the Quad', at: 'the Quad', tips: () => ['Both doors of the Quad open with the keys from his closet. Everything has a place in there.', 'Whoever carries something can\'t have the hall pass too. Let somebody ring him first.', 'Look for the empty stand, the empty chair, the empty lectern, the music stands and the rope over the stage.'] },
  last: { title: 'The last round', at: 'the halls', tips: () => ['Loose lockers have a yellow dot. He sees an open one from about as far as two classrooms, as long as there\'s no corner in the way.', 'One person opens the next locker while he\'s shutting this one, then goes into the nearest room. By the south hall it\'s seven lockers, by the north hall it\'s eight.', 'When he\'s shutting the one next to the Quad\'s west doors, somebody inside the Quad pushes those doors open.'] },
  shh: { title: 'Shh', at: 'the stage', tips: () => ['Everybody takes a cord by the stage, and holds on.', 'Hold E, and don\'t let go until it says NOW.', 'If somebody lets go too early, just take hold again. He\'ll wait.'] },
};
export const shapeText = (t) => shapeOf(TUNES[t]).map((d) => ['down', 'the same', 'up'][d + 1]).join(', ');
// The best next turn of the spatula
export function nextTurn(cake) {
  const d = CAKES.get(cakeKey(cake));
  if (!d) return 'It\'s done. It only needs the flavoring.';
  for (let i = 0; i < cake.length; i++) if (CAKES.get(cakeKey(turnOver(cake, i))) === d - 1) return `From how it stands now: put the spatula in under ${i === 0 ? 'the whole cake' : `layer ${i + 1} from the bottom`}. (${d} turn${d > 1 ? 's' : ''} to go.)`;
  return '';
}
export const phoneName = (k) => ROOMS[k].name;
export { PHONES };

// ----- The film: everybody else's card -----
const kid = (n, t) => ({ n, t });
export const KIDS = [
  kid('ABBOTT, C.', 'Credits: 24. Remarks: asks good questions. Asks a lot of them.'), kid('AMES, D.', 'Credits: 24. Has never been seen without a harmonica.'), kid('BANKS, P.', 'Credits: 24. Sold everybody a raffle ticket. We still don\'t know for what.'),
  kid('BOWEN, R.', 'Credits: 24. Remarks: tall.'), kid('BURKE, S.', 'Credits: 24. Voted Best Handwriting. (Written very small.)'), kid('CASTELLANO, M.', 'Credits: 24. Trumpet. Wants to teach. Warned her.'),
  kid('COLE, J.', 'Credits: 24. Late 61 times. Always had a new reason. We kept a list.'), kid('DAWSON, E.', 'Credits: 24. Remarks: once ate the whole bake sale. Paid for it.'), kid('ELLIS, W.', 'Credits: 24. Twin. We think this is the right one.'),
  kid('ELLIS, N.', 'Credits: 24. Twin. See ELLIS, W.'), kid('FARROW, K.', 'Credits: 24. Built the volcano. The volcano worked.'), kid('GARNER, T.', 'Credits: 24. Allergic to chalk. Never complained.'),
  kid('HARGROVE, I.', 'Credits: 24. Hall monitor. Remarks: will end up running the place.'), kid('HOLT, B.', 'Credits: 24. Locker 13. (Moved to locker 113.)'), kid('INGRAM, V.', 'Credits: 24. Can fold a map.'),
  kid('JAMES, O.', 'Credits: 24. Mascot, two years. Remarks: remove the head indoors.'), kid('KENT, L.', 'Credits: 24. Returned a library book from 1949. Not hers.'), kid('LOGAN, F.', 'Credits: 24. Whistles.'),
  kid('MERCER, A.', 'Credits: 24. Brought a goat to the prom. The goat was very polite.'), kid('NOLAN, G.', 'Credits: 24. Remarks: excellent at napping with eyes open.'), kid('OWENS, H.', 'Credits: 24. Chess, choir, chili club.'),
  kid('PARKER, Y.', 'Credits: 24. Left-handed. Filed under P anyway.'), kid('QUIMBY, Z.', 'Credits: 24. The only Q. Enjoys it.'), kid('REED, C.', 'Credits: 24. Reads.'), kid('SHAW, J.', 'Credits: 24. Has explained the infield fly rule to all of us.'),
  kid('STONE, P.', 'Credits: 24. Remarks: fixed the bus. Then drove the bus. Then gave back the bus.'), kid('TURNER, M.', 'Credits: 24. Turned in every paper a day early. Slow down.'), kid('VANCE, D.', 'Credits: 24. Juggles. Please ask him to stop.'),
  kid('WALSH, E.', 'Credits: 24. Best excuse, 1970: "It was already broken when I sat on it."'), kid('YOUNG, S.', 'Credits: 24. Youngest in the class. Naturally.'),
];
export const PAGES = [
  ['LUNCH, WEEK OF MAY 3, 1971', 'Mon: loaf.\nTue: loaf, again.\nWed: soup (loaf).\nThu: fish.\nFri: apology.'], ['LOST AND FOUND, 1971', '19 mittens (left).\n1 tuba mouthpiece.\n1 goat bell.\n1 left shoe, size 14.\nNobody has asked.'], ['BUS ROUTES', 'Route 1: over the hill.\nRoute 2: around the hill.\nRoute 3: discontinued. (The hill.)'],
  ['SCHOOL SONG, VERSE 4', '"O Tamarack, O Tamarack,\nwe left for lunch and we came back."\n(Verses 1 to 3 are missed by nobody.)'], ['THE MOOSE: AN APOLOGY', 'Whoever ordered him has been spoken to. He is staying.'], ['THIS FRAME LEFT BLANK', 'On purpose. (The next one was an accident.)'], ['FIRE DRILL, APRIL', '3 minutes, 10 seconds.\nThe chess club finished its game first. See me.'],
  ['PROM, 1971', 'Theme: Under the Sea.\nLeaks: two.'], ['SUPPLIES', '400 pencils, No. 2.\nWhat happened to No. 1?'], ['HALL PASSES', 'After losing 212 paper ones we now have ONE. Nobody will lose it. It is an antler.'], ['CHORUS, SPRING CONCERT', 'Standing ovation.\n(There were no chairs. Applegate has since found the chairs.)'], ['WEATHER, FIRST PERIOD', 'Yes.'],
];
