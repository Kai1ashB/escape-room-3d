// Everything there is to read in Back by Noon: notes, what Pip and June and Dot say, and the Society's hints.
import {
  YEARS, TRADES, TRADE, MARKS, PLACES, KEEPSAKES, LAMPS, CORNERS, TINTS, STROKES, ALIVE, SNIPS, PHOTOS, SPOTS, WAYS,
  history, waysOf, cellName, census, keepWays, pearWays, twig, YEARS as Y, ARCHES, DARK_AT, FADE, openWay,
} from './data.js';

export const NOTES = {
  letter: { title: 'From the Noon Historical Society', where: '2027, on the porch', text: 'Dear members (all of you),\n\nCounty Paving comes at noon. Eight shops, one square, 240 parking spaces.\n\nI have been through Odile Penhallow\'s papers one last time, and I believe the three brass arches are not decoration. Each has a YEAR on it, and an empty frame. She writes: "Show it what the square looked like that year, and it will remember."\n\nThere are eight old postcards on the rack by the window. None of them is dated. Do be careful, and do be back by noon.\n\nJune Penhallow, president, treasurer, and member' },
  timeline: { title: 'The town of Noon: a timeline', where: '2027, on the porch', text: '' },
  rack: { title: 'Eight old postcards', where: '2027, on the porch', text: '' },
  rules: { title: 'Odile Penhallow\'s four rules', where: 'by the green, in every year', text: '1  YOU can walk through time. THINGS can\'t. Whatever you carry stays behind in its own year. If a thing has to get to the future, it goes the long way: leave it somewhere, and let it wait.\n\n2  THE PAST RUNS DOWNHILL. Change something, and every LATER year changes with it. Earlier ones never notice.\n\n3  AN ARCH IS A HOLE, NOT A DOOR. Look before you walk.\n\n4  THE GLASS IN YOUR POCKET shows the spot you\'re standing on in another year. F takes it out, R picks the year.\n\nThis clock doesn\'t count minutes. It counts how often somebody changed their mind.' },
  case: { title: 'In the museum case', where: '2027, by the porch', text: '' },
  wagon: { title: 'Land Office: how to found a town', where: '1907, on the wagon', text: 'EIGHT LOTS, EIGHT SIGNS. Who hangs where is who lives where.\n\nTake a sign down, hang it over another door. Is one hanging there already? Then you have that one in your hands now. When all eight are up, it\'s settled, and the years after it follow.\n\nLots are numbered clockwise, 1 to 8. Neighbors are neighbors around a corner, too: 8 lives next to 1.\n\nA word of advice from the Land Office: PEOPLE ARE FUNNY ABOUT NEIGHBORS. Ask, forty years later, how it went.' },
  wheel: { title: 'The surveyor\'s wheel', where: '1907, by the road', text: '' },
  pearbook: { title: 'How to train a pear', where: 'by the pear wall', text: `Every bud grows THREE hands' length in forty years.\n\nA bud pointing UP grows up. On every SECOND hand it also sends out an arm to the LEFT and an arm to the RIGHT.\nAn arm grows THREE hands sideways, then turns and points up.\n(So it needs one hand to start, two more to its corner.)\n\nTwo that reach for the same spot both stop there. A pear never grows across its own branches, or off the wall.\n\nA bud that's SNIPPED never grows again. At most ${['no', 'one', 'two'][SNIPS]} a year, or it sulks.\n\nBRASS STARS: a branch has to reach all three.\nROUND WINDOWS: keep them free. A champion doesn't grow over windows.` },
  press: { title: 'On the door of the press shed', where: 'the press shed', text: 'THE NOON READER\nprinted here since 1907\n\nThis press weighs eleven tons and is bolted to the rock. It can\'t come to the paper. The paper has to live NEXT DOOR (lots 3 and 4), or the press stands still and rusts.\n\nFrom the very first front page, May 15, 1907:\n"As long as the Reader is printed on this square, the square stays a square."\n\nThe county signed that. Nobody has ever un-signed it.' },
  form: { title: 'Form 12-N: Objections to Paving', where: '2027, Dot\'s clipboard', text: '' },
  bell: { title: 'On the bell rope', where: 'in the tower, in every year', text: '' },
  goose: { title: 'A note in the wagon', where: '1907, on the wagon', text: 'To whoever moves in last: the wheel is for the KEEPER\'S PATH. The garden club will plant hedges all over the green, everywhere but on the path, and somebody has to be able to get to the bell.\n\nWe can\'t know what they\'ll put there in forty years. Can you?' },
};
const cap = (s) => s[0].toUpperCase() + s.slice(1);
export const list = (a, and = 'and') => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} ${and} ${a.at(-1)}`);
export const lotName = (k) => `lot ${k + 1}`;

// ---------- The timeline and the postcards ----------
export function timelineText(g) {
  const { roof, bench, lamp, corner } = g.cards.line, paint = (l) => l.map(([y, c], i) => (i ? `${y}  painted ${TINTS[c].name}` : `${y}  ${TINTS[c].name}, brand new`)).join('\n');
  return `THE TOWER ROOF\n${paint(roof)}\n\nTHE BENCHES\n${paint(bench)}\n\nTHE LAMPS\n${lamp.map(([y, k]) => `${y}  ${LAMPS[k]}`).join('\n')}\n\nTHE CORNER BY THE ROAD\n${corner.map(([y, k]) => `${y}  ${CORNERS[k]}`).join('\n')}\n\n(Everything stays as it is until the next year on the list.)`;
}
export const cardText = ([roof, bench, lamp, corner]) => `${cap(TINTS[roof].name)} tower roof, ${TINTS[bench].name} benches, ${LAMPS[lamp]}, ${CORNERS[corner]}.`;

// What everybody's doing in the old photographs, the way a newspaper says it
export const POSING = { wave: 'waving', dance: 'dancing', cheer: 'cheering', laugh: 'laughing', love: 'in love', shrug: 'shrugging', thumbs: 'thumbs up', sleep: 'asleep' };

// ---------- People ----------
export const factText = ([a, b]) => `nearer ${MARKS[a][0]} than ${MARKS[b][0]}`;
const ANNOY = ['flour in the air from four in the morning', 'hammering from dawn to dusk', 'that press thumping all night long', 'bees, bees, and more bees', 'lint. On everything. Everywhere', 'tin whistles and drums, all day'];
const CHARM = ['one smell of fresh bread through the wall and they were lost', 'the sparks, they said, it was the sparks', 'they liked being the first to know', 'they got a cutting over the fence, and then another', 'they fell in love with the buttons', 'nobody can resist a wind-up duck'];
export const whyText = (w, k, e) => (w[0] === 'foe' ? `${cap(TRADE[w[1]])} on lot ${k + 1} closed. It was next to ${TRADE[w[2]]}: ${ANNOY[w[2]]}.` : w[0] === 'lonely' ? `${cap(TRADE[w[1]])} on lot ${k + 1} closed. Nobody left next door on either side.` : `${cap(TRADE[w[1]])} on lot ${k + 1}? The children took up ${TRADE[w[2]].replace('the ', 'the ')} next door's trade: ${CHARM[w[2]]}.`);
export const ruleText = (k, rules) => { if (k === 'lonely') return 'Any shop closes when both its neighbors are gone.'; const t = Number(k.slice(-1)); return k.startsWith('foe') ? `${cap(TRADE[t])} closes next to ${TRADE[rules.foe[t]]}.` : `${cap(TRADE[t])} next to ${TRADE[rules.ad[t]]} turns into ${TRADE[rules.ad[t]].replace('the ', 'a second ')}.`; };
const NAME = ['Pip (7)', 'Pip (47)', 'Pip (87)', 'June'];
export const speaker = (e) => NAME[e];
const KEYSAYS = [null, (f) => `"That key? I was SEVEN. I was a pirate. I buried it, and then I forgot where, for years. But I remember standing there: it was ${factText(f[0])}. And ${factText(f[1])}."`, (f) => `"Forty years I looked for that key, and then this spring I dug up a tulip. I remember it now as if it was yesterday. ${cap(factText(f[0]))}, it was. And ${factText(f[1])}. Is the pie ready?"`, (f) => `"Family story: Pip always said you had to stand ${factText(f[0])}. Nobody ever knew what for. The key's in the case over there, look."`];
// What somebody says when you ask them. Parts, so that the panel can set them apart
export function askText(p, e) {
  const g = p.game, h = history(p.town, g.town.rules), ways = waysOf(h.years);
  if (e === 0) {
    if (!p.done.key) return ['"I\'m a PIRATE. I buried the land man\'s key, and I\'m not telling WHERE. Pirates don\'t. You can ask me when I\'m BIG."'];
    if (!p.done.wagon) return ['"HEY! That was MY treasure! ...Are you pirates too? What\'s it open? Is it the wagon?"'];
    return ['"Are you moving the shops AGAIN? I like it when the duck man\'s on our side. I\'m going to remember ALL of this, you know."', p.path ? '"I helped with the path! I stood on it!"' : '"Can I push the wheel? Just once?"'];
  }
  const out = [], whys = h.why[e].map((w, k) => (w ? whyText(w, k, e) : null)).filter(Boolean), from = YEARS[e - 1];
  if (!p.done.key) out.push(KEYSAYS[e](g.key.say[e - 1]));
  else if (e === 2 && !p.done.wagon) out.push('"What key? Never had one. Some folks in long coats dug it up right in front of me. I\'ve been telling that story for eighty years."');
  if (whys.length) out.push(`"What happened since ${from}? Sit down."`, ...whys);
  else if (h.years[e].every((t) => t < 0)) out.push(`"Since ${from}? Nothing. There was nothing left for it to happen to."`);
  else out.push(`"Since ${from}? Nothing at all! Everybody stayed where they were. Best forty years this town ever had."`);
  if (e === 3) out.push(ways.open >= ALIVE ? `"${ways.open} of 8 open! Go and show Dot what you've got."` : `"${ways.open} of 8 shops open. Dot says the county wants at least ${ALIVE}, or it isn't a town, it's a parking lot with memories."`);
  return out;
}
export const HABIT = (h) => `threw out whatever was in ${PLACES[h.toss].name}, and moved what was in ${PLACES[h.from].name} to ${PLACES[h.to].name}`.replace('in under', 'under').replace('in under', 'under').replace('in behind', 'behind').replace('in behind', 'behind').replace('to under', 'under').replace('to behind', 'behind');
const HELLO = [['Just opened! Mind the paint.', 'Welcome to Noon!'], ['What\'ll it be, honey?', 'Come in, come in.'], ['Hey. Cool coat.', 'Be right with you.'], ['Hi! We take everything but cash.', 'Oh wow, are those original?']];
export const keeperText = (t, k, e, g) => `"${HELLO[e][k % 2]}${e === 0 ? ' Nobody has ever lived here before us!' : ` When our family moved in, we ${HABIT(g.town.habits[t])}. ${['', 'You know how it is with a new house.', 'It\'s what we always do.', 'New house, clean slate.'][e]}`}"`;

// ---------- Dot's form ----------
export const WAY_NAMES = { four: 'The Four Lives', promise: 'The Promise', pear: 'The Champion Pear' };
export const WAY_TEXT = {
  four: 'A building that has been FOUR DIFFERENT SHOPS in four generations belongs to everybody. (Bring proof: something from each of its lives has to be in the house.)',
  promise: 'As long as the Noon Reader is printed on this square, the square stays a square. (It has to have been next to its press, lot 3 or 4, in ALL FOUR years. Bring proof: the front pages.)',
  pear: 'A tree that can carry THREE PEOPLE is a county champion, and nobody parks on a champion. (Pears need a nursery next door, lot 1 or 2, in 1947, 1987 and 2027. Bring three people.)',
};
export const DOT = ['"Morning. Dot, County Paving. I don\'t like it either. But I\'ve got a form, and it has three boxes, and nobody\'s ever ticked one."', '"Take your time. I start at noon. It\'s in the name."', '"Hey, was that bakery always there? ...Must be me. I skipped breakfast."', '"I had a dream about this place last night. It had trees."'];

// ---------- The bell ----------
export const archName = (a) => ['the northwest arch', 'the northeast arch', 'the southeast arch'][a];
const NTH = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'][DARK_AT[1] - 1]; // when the second arch goes out
export const bellText = (g, two) => `NOON IS ONLY NOON IF IT WAS NOON BEFORE.\n\nRing 1907 first, then 1947, 1987, 2027. (Hold E on the rope${two ? '. With so many of you: TWO on each rope, one is enough in 2027' : ''}.)\nA noon carries for ${FADE[0] / 1000} seconds into the next year, the last one for ${FADE[2] / 1000}. Too slow, or out of order, and it fades.\n\nThen it strikes ${STROKES === 12 ? 'TWELVE' : STROKES}. The arches go out, one after another:\n${g.out.map((a, i) => `${i + 1}  ${archName(a)}, at the ${['first', NTH, 'last'][i]} stroke`).join('\n')}\n\nBE BACK IN 2027 BY THE LAST ONE. All of you.\n\n(${archName(0).replace('the ', '')}: ${pairs(0)}. ${cap(archName(1).replace('the ', ''))}: ${pairs(1)}. ${cap(archName(2).replace('the ', ''))}: ${pairs(2)}.)`.replace('(northwest', '(Northwest');
const pairs = (a) => [0, 1, 2, 3].filter((e) => ARCHES[a].to[e] > e).map((e) => `${Y[e]} and ${Y[ARCHES[a].to[e]]}`).join(', ');
export const archPairs = pairs;

export const wheelText = (g) => `Take it (E), and WALK. What it rolls over gets paved.\n\nStart on the EDGE of the green and finish at the TOWER DOOR (plot E7, on the south side). From plot to plot, never slantwise. Step back to roll it up again. Put it down (Q), or start again from another edge, and the old chalk's wiped off.\n\nThere's chalk for ${g.green.chalk} plots. Not one more.\n\nThe path is there for good. So is whatever somebody puts on top of it later: 1947, 1987 and 2027 each put EIGHT things on the green. A path that hits one ends there.\n\nThe garden club's plan of the green hangs on the west side, in every year.`;
export const caseText = (p) => (p.done.key ? 'An empty velvet cushion, and a card:\n\n"NOTHING. Never found. We don\'t know why we have a case for it."' : 'A small iron key on a velvet cushion, and a card:\n\n"KEY. Buried on the square in 1907, found again in 1987 by Pip Penhallow (87).\nNobody knows any more what it opened. A pity: the Land Office wagon that stood here in 1907 was never unlocked, and the shops were just put anywhere."');

export const SAY = {
  start: 'Saturday, May 15, 2027. The town of Noon gets paved over at noon. June has left you a letter on the porch.',
  first: 'The frame clicks, and there\'s a hole in the world with another year in it. Walk through.',
  arch: 'Another arch remembers.',
  key: 'Clink. A tin box, and in it an iron key. In 2027, a card in the museum changes its mind.',
  wagon: 'The wagon\'s open. Eight signs to hang, one path to pave, and a hundred and twenty years to see how it goes.',
  stayed: 'You can walk through time. Things can\'t. It stayed behind.',
  ripple: 'It\'s 1907, and it\'s settled. Watch it run through the years.',
  path: 'All the way to the bell, in every year. The wheel goes back to the wagon.', half: 'The path is laid. But not everywhere.',
  photo: 'Click. That\'s it. That\'s the picture. It was you all along.', photos: 'All three front pages are true. Show them to Dot.', blurry: 'Not the same picture. Not yet.',
  champ: 'It holds. All of you, and it doesn\'t even creak. That\'s a champion.', kept: 'Three keepsakes, still in the house in 2027. Go and tell Dot.',
  proof: 'Dot ticks the box, signs, and puts the cap back on her pen. "Valid from noon," she says. "So let\'s hear it."',
  proofNoPath: 'Dot ticks the box. "Valid from noon," she says. "But nobody can get to that bell. In 1907 somebody should have made a path."',
  noon: 'Noon has to strike in 1907, 1947, 1987 and 2027, in that order. Read the bell rope first. Then everybody home.',
  faded: 'It faded before the next year heard it. From 1907, again.', order: 'Too soon! Oldest year first. From 1907, again.', late: 'Somebody was late. The minute hand slips back a little. Again, from 1907!',
  signed: 'Dot has signed. Hands off history now.',
};

// ---------- Hints ----------
export const HINTS = [{ id: 'cards', name: 'The postcards' }, { id: 'key', name: 'What Pip buried' }, { id: 'lots', name: 'The eight lots' }, { id: 'path', name: 'The keeper\'s path' }, { id: 'four', name: 'The Four Lives' }, { id: 'promise', name: 'The Promise' }, { id: 'pear', name: 'The Champion Pear' }, { id: 'noon', name: 'Noon' }];
let best = { key: '', v: null };
const solve = (g) => { const key = g.town.signs.join() + g.town.rules.foe.join() + g.town.rules.ad.join(); if (best.key !== key) { const keep = { four: [], promise: [], pear: [] }; census(g.town.signs, g.town.rules, keep); best = { key, v: keep }; } return best.v; };
export function hintText(p, id, level, players = []) {
  const g = p.game, r = g.town.rules, ways = waysOf(history(p.town, r).years);
  if (id === 'cards') { const e = [2, 1, 0].find((y) => !p.done.arch[ARCHES.findIndex((a) => a.to[3] === y)]) ?? 0; return ['Take the year on the arch and go through the timeline: what color was the roof that year? The benches? Which lamps, what was on the corner? Only one card has all four.', `For ${YEARS[e]} the roof is ${TINTS[g.cards.cards[g.cards.right[e]][0]].name}. Two cards may look right: check all four things.`, `${YEARS[e]} is card ${g.cards.right[e] + 1}: ${cardText(g.cards.cards[g.cards.right[e]])}`][level - 1]; }
  if (id === 'key') { const s = SPOTS[g.key.spot]; return ['The key goes the long way, so you can\'t bring it. Pip tells you where it was buried, but only when Pip is old enough: ask in 1947 and in 1987, and ask June. Then dig in 1907.', `Two facts from Pip at 47, two at 87, one from June. All five are true. It's in the ${s[1] < 0 ? 'north' : 'south'} half of the square.`, `Dig where it's ${list(g.key.say.flat().map(factText))}: the little mound ${Math.abs(s[0]) < 3 ? 'in the middle' : s[0] < 0 ? 'on the west side' : 'on the east side'}, ${s[1] < 0 ? 'north' : 'south'} of the tower.`][level - 1]; }
  if (id === 'lots') { const all = solve(g), way = WAYS.map((w) => [w, all[w].length]).sort((a, b) => b[1] - a[1])[0][0], a = all[way][0]; return [`Six of eight open in 2027, and one of Dot's three boxes. Three jobs: one of you hangs signs in 1907, the others ask Pip (1947, 1987) and June (2027) WHY things changed. The notebook keeps the rules.`, `Keep the ones that can't stand each other apart. Here are all of those rules: ${[0, 1, 2, 3, 4, 5].map((t) => ruleText(`foe${t}`, r)).join(' ')}`, `One way that works, for ${WAY_NAMES[way]}, lots 1 to 8: ${a.map((t, k) => `${k + 1} ${TRADES[t].names[0]}`).join(', ')}.`][level - 1]; }
  if (id === 'path') return ['The plan of the green hangs on the west side in every year, and every year\'s is different. One reads 1947, one 1987, one 2027, and one walks in 1907. It takes every bit of the chalk.', `Start on the edge at ${cellName(g.green.way[0])}. The first few plots: ${g.green.way.slice(0, 5).map(cellName).join(', ')}.`, `The whole way: ${g.green.way.map(cellName).join(', ')}.`][level - 1];
  if (id === 'four') { if (!openWay(ways, 'four')) return ''; const y = history(p.town, r).years.map((q) => q[ways.four]), w = keepWays(y, g.town.habits)[0]; return [`It's lot ${ways.four + 1}. In 1907, 1947 and 1987 there's a keepsake on its counter. Every NEW owner throws out what's in one place and moves what's in another. Ask any shopkeeper of that trade (not in 1907).`, `In that house came, one after another: ${list(y.map((t) => TRADE[t]))}. The later you hide something, the fewer owners it has to survive. And there's room for one thing in each place.`, `1907: ${PLACES[w[0]].name}. 1947: ${PLACES[w[1]].name}. 1987: ${PLACES[w[2]].name}.`][level - 1]; }
  if (id === 'promise') return ['The three front pages hang in the press shed in 2027. Look who\'s in the photographs. In each of those years there\'s a camera on a tripod: stand where you stood, do what you did (keys 1 to 8), and let whoever isn\'t in it press the button.', 'The photographs are taken from the tripod. Stand next to it and compare: what\'s behind you, what\'s beside you? The camera waits four seconds. Strike your pose after it starts to tick.', 'In each year the right spots have a faint chalk cross on the ground once the camera is up. The names are under the photographs, from the first cross to the last.'][level - 1];
  if (id === 'pear') { const w = pearWays(g.pear), min = [...w].sort((a, b) => a.cuts.flat().length - b.cuts.flat().length)[0]; return ['Draw it: three hands every forty years, arms on every second hand up. A snipped bud makes room: what would have bumped into it can grow on. Look at 2027 through the glass after each snip.', `In 1907 snip ${min.cuts[0].length || 'nothing'}, in 1947 ${min.cuts[1].length || 'nothing'}, in 1987 ${min.cuts[2].length || 'nothing'}. Start with the oldest.`, `${min.cuts.map((c, e) => `${YEARS[e]}: ${c.length ? list(c.map((k) => { const [x, y] = twig(k); return `the bud ${x === 6 ? 'in the middle' : `${Math.abs(x - 6)} ${x < 6 ? 'left' : 'right'}`}, ${y + 1} up`; })) : 'nothing'}`).join('. ')}.`][level - 1]; }
  if (id === 'noon') { const [a, b, c] = g.out; return ['Whoever rings a year has to get home from it. So: who rings where, and through which arch? The one that goes out first is written on the bell rope.', `${cap(archName(a))} goes out at the very first stroke (${pairs(a)}), ${archName(b)} at the ${NTH} (${pairs(b)}). ${cap(archName(c))} holds until the end (${pairs(c)}). Ring, and run at once; don't wait for the others.`, `Whoever rings 1907 runs straight home and rings 2027. The later 2027 rings, the more time for the others, but it has to be within ${FADE[2] / 1000} seconds. If your arch is dark, go around by another year.`][level - 1]; }
  return '';
}
export { DARK_AT, PHOTOS, KEEPSAKES };
