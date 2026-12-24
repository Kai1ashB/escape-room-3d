// Everything anybody wrote in Put It Back, apart from Orrun (his is in tongue.js and data.js). No DOM.
export const FORM = [
  'HALVORSEN MUSEUM · DEPARTMENT OF RETURNS', 'Form 11-B, Return of an Object to a Place',
  'Object: one (1) spoon, gold.', 'Taken by: B. Halloran, May 1911.', 'From: the vault of Orrun, Sorrel Canyon.',
  'Return the object. Leave the place AS IT WAS FOUND.', 'As it was found: all traps set. There are three. He was very proud of setting them all off.',
  'Clerks: at least two. Bring a hat.',
];
export const LETTER = [
  'Dear colleagues,',
  'I found a rubbing of the vault\'s front door in the drawer under the spoon. Mr. Halloran\'s book says it reads CURSED BE HE. I don\'t believe it. I think it says how the door works.',
  'From the pottery and the tax records we know which twenty-seven words Orrun used. Which sign is which, we have no idea. They\'re in your notebook (B), three to a page. Pick a sign for each word. When you think a page is right, stamp it. If it\'s right it\'s in ink. If it isn\'t, the pad has to dry, and it won\'t tell you which one was wrong.',
  'Look at the pictures: under each one it says what\'s happening. Watch the order of the words. It isn\'t ours.',
  'Please wipe your feet.',
  'A. Thripp, Department of Returns, second basement',
];
// Halloran's book, "I Took It!": what he thought the pictures said, and the traps
export const BOOK = {
  title: 'I TOOK IT!', by: 'by Buck Halloran, 31 pictures of the author',
  wrong: [
    'CURSED BE HE WHO ENTERS', 'The king strangles a beast', 'Doom has hooves', 'The gods bowl', 'Two monsters embrace', 'A sad day for the fish', 'NO RETURN', 'Something walks. We ran.', 'Fear thyself',
    'It is written that I, Halloran, shall take the spoon', 'The king is attacked by two beasts at once', 'He eats the desert', 'The spoon devours the world', 'Three moons rise', 'Death on the left', 'Death on the right also', 'A tooth', 'Five, two, three: the tomb\'s telephone number, ha ha',
  ],
  pages: [
    'Chapter 4. A wall of arrows! They were feathers. I have asked the publisher to print "arrows".',
    'Chapter 5. The great rock came down after me. I\'m told I ran for eleven minutes. The corridor takes one.',
    'Chapter 7. The bridge can\'t be seen. I threw sand. (My cook threw sand.)',
    'Chapter 9. The spoon stood on a stone that would sink if it weighed one crumb less. I swapped it, quick as a snake, for a can of peaches. I miss those peaches.',
    'Chapter 10. There\'s one more door behind the treasury. It wouldn\'t open. It said something. Who cares what it said.',
  ],
};
export const HINTS = {
  signs: ['Every picture shows what the signs under it say. Start with a sign that\'s under many pictures, and look for what those have in common.', 'Compare two pictures that are nearly the same. What\'s different in the picture is different in the signs. The words always come in the same order, and descriptions always stand on the same side.', null],
  rings: ['The four lines over the rings go in order, one ring each: an animal, and push or pull.', 'Some lines have one sign more than the others. That\'s "not". Don\'t push means pull.', null],
  floor: ['There\'s a line for every row, the nearest row first. It says which tile to walk on, or which kind not to.', 'The feather racks go everywhere except on the six safe tiles. Turn them; there\'s only one way they all fit. Start with the corners.', null],
  boulder: ['Nobody can push for longer than seven seconds. Take turns, and overlap a little.', 'Somebody has to hold it at the notch while somebody else puts the wedge in. The sign on the wall by the notch says which wedge, and on which side.', null],
  weigh: ['The sign on each jar says how much it holds, as a sum: "take" is minus, "give" is plus. The sign over the bag says how much sand goes in.', 'Fill a jar, pour it into a smaller one, and what\'s left in the big one is the difference.', null],
  clerk: ['He wants a whole answer in his own word order: who, does what, to what. For a sum, just the number.', 'He asks about the pictures in this hall, about sums, and about you. If he asks "you", you say "I".', null],
  gap: ['There\'s a bridge. Somebody at the bowl throws sand where they\'re looking, and somebody else walks before it slides off.', 'It goes forward one step at a time, and sometimes to the side. When somebody\'s across they can pull the rope for everybody.', null],
  swap: ['The spoon and the bag of sand both have to be here. The bag goes on the hook.', 'One of you at the peaches, one of you with the spoon. Count to three out loud, then both press E.', null],
  letter: ['The last sign that\'s left in your notebook is the word nobody ever found. Read the letter with that in it.', 'The book asks what it says in the letter, and then it asks about you. Look at the last line.', null],
  ride: ['Whoever has the lever listens to whoever reads. The brake is on the last seat, and it gives you time.', '"Not" means the other way. Numbers can be sums.', null],
};
export const BONKS = ['The beam has your hat for a moment.', 'Bonk. It\'s padded.', 'A low beam. It was very polite about it.'];
export const FEATHERS = ['PFFFT! Feathers, from hat to boots.', 'Pffft. You\'re a chicken now.', 'Eleven darts, no scratch, one sneeze.', 'You\'ve been thoroughly dusted.'];
export const FALLS = ['Cushions. He really thought of everything.', 'Flomp. There\'s a pillow with a fish on it.', 'You land softly, and with no dignity.'];
export const DETOUR = ['The polite detour. Orrun has painted a fish in here, waving.', 'That was the other way. The rails bring you back.', 'Wrong fork. Somewhere a stone face sighs.'];
export const TITLES = { pushes: 'leaned on a rock', walked: 'walked where the feathers aren\'t', feathers: 'has feathers in places', falls: 'tested the cushions', poured: 'poured the sand', sand: 'threw sand at nothing until it was something', read: 'read the walls', wrote: 'filled in the dictionary', stamped: 'has ink on both hands', bonks: 'never ducked once', ducked: 'kept the hat on', lever: 'steered', answered: 'talked to a wall, correctly', none: 'was very polite about everything' };
