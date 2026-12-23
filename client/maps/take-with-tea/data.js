// Take With Tea's facts: where everything is, how each game is shuffled, and all the words. Shared by the
// rules (host), the world and the client, so what you see is what's checked. Design: design/maps/23-take-with-tea.md.
// Meters; x east, y up, z south. The parlor is z 0..10, the laboratory z -14..0, and the wall between them has
// four round pieces that turn: an engine on one side, good furniture on the other.

export const pick = (rand, list) => list[Math.floor(rand() * list.length)];
export function shuffle(rand, list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// ---------- The house ----------
export const PARLOR = { x: 8, z1: 10, h: 3.7 };
export const LAB = { x: 9, z0: -14, h: 7.2 };
export const WALL = 0.15; // half the thickness of the wall between them
export const DRUMS = [-6.2, -3.7, 3.7, 6.2], DRUM_R = 1.05, DRUM_H = 2.9; // the four round pieces, at z 0
export const SEAM = { w: 1.3, h: 2.7 }; // the bookcases in the middle of the wall
export const GALLERY = { y: 3.2, z1: -11.5, gap: 2.2 }; // along the north wall; no stairs. gap: half of the opening in its rail
export const STUDY = { x0: 9.3, x1: 13.8, z0: -10.6, z1: -5, h: 2.9 };
export const PAPER = { z0: -9.9, z1: -7 }; // the papered stretch of the laboratory's east wall
export const SASH = { z0: -6.5, z1: -5.4, h: 2.15 }; // the study's hidden door
export const SPAWN = [[-0.8, 9], [0.8, 9], [-2, 8.9], [2, 8.9], [-3.1, 8.7], [3.1, 8.7]];
export const TABLE = [0, 5.4], POUF = { r: 2.05, h: 0.3, sit: 0.62 };
export const poufAt = (i) => { const a = (i * Math.PI) / 3 + Math.PI / 6; return [TABLE[0] + Math.sin(a) * POUF.r, 0, TABLE[1] + Math.cos(a) * POUF.r]; };
export const sitting = (pos) => [0, 1, 2, 3, 4, 5].findIndex((i) => { const [x, , z] = poufAt(i); return Math.hypot(pos[0] - x, pos[2] - z) < POUF.sit && pos[1] < 2.6; });
export const CRISP = [-2.15, 0, 1.55];

// ---------- The time ----------
export const TEA = { start: 205, room: 68, rate: 0.0224, minutes: 65 }; // she cools down like any other teapot
export const tempAt = (mins) => TEA.room + (TEA.start - TEA.room) * Math.exp(-TEA.rate * Math.max(0, mins)); // °F

// ---------- 1 · Crisp's tray ----------
export const CORNERS = ['top left', 'top right', 'bottom left', 'bottom right'];
export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday'];
export const MEANINGS = [
  { name: 'visit', book: 'I came in person, on my own two feet.', diary: ['{N}. I\'ll walk over and hand it in myself, rain or no rain.', '{N} will expect my face this time, not my butler\'s.', '{N}. No sending Crisp: last time he shook hands and couldn\'t stop.', '{N} lives two doors down. Even I can manage two doors.'] },
  { name: 'joy', book: 'Well done! I\'m delighted for you.', diary: ['{N}\'s roses have taken first prize at Chiswick.', 'They\'ve named a beetle after {N}. At last!', '{N} is a grandparent. Twice, on the same morning.', '{N} has passed the examination, at only the fourth try.'] },
  { name: 'thanks', book: 'Much obliged to you.', diary: ['{N} sent round a whole salmon. Nobody asked for one, but still.', '{N} found my umbrella. And my other umbrella.', 'That was {N}\'s own ladder we fell off, and not one word about it.', '{N} has fed the cat all week, and has the scratches to show for it.'] },
  { name: 'farewell', book: 'Goodbye, and a pleasant journey.', diary: ['{N} sails for Brazil on the evening tide.', '{N} is off to the Alps until spring. (Goats.)', '{N}\'s trunks are already on the cab. Last chance!', '{N} is moving to Edinburgh for good. The harp has gone ahead.'] },
];
export const CALLERS = ['Colonel Frobisher', 'Miss Ottoline Quill', 'Professor Umber', 'Mrs. Larkin', 'Captain Biddle', 'Dr. Okonkwo', 'Miss Pell', 'Mr. Banerjee'];

// ---------- 2 · The Works ----------
export const ESSENCES = [
  { name: 'Yawn', a: 'a Yawn', color: '#b9a4ff' }, { name: 'Echo', a: 'an Echo', color: '#35d6e6' }, { name: 'Giggle', a: 'a Giggle', color: '#ff5f9e' },
  { name: 'Storm', a: 'a Storm', color: '#4f79ff' }, { name: 'Secret', a: 'a Secret', color: '#43dd78' }, { name: 'Sunbeam', a: 'a Sunbeam', color: '#ffbf38' },
];
export const ENGINES = ['Still', 'Kiln', 'Shaker', 'Ice Box'];
export const COOK_MS = 5000;
export const jarAt = (i) => [-8.5, 1.3, -10.3 + i * 1.2]; // six big jars with taps, along the west wall
export const engineAt = (e, side) => [DRUMS[e], 1.25, side ? 0.62 : -0.62]; // side 1: turned to the parlor
const NTH = ['first', 'second', 'third', 'last'], COUNT = ['one engine', 'two engines', 'three engines'];
// A clue about a recipe: { k: 'nth', n, e } { k: 'via', n, x } { k: 'before', a, b } { k: 'not', x } { k: 'start', x }
export const clueText = (c) => (c.k === 'nth' ? `The ${ENGINES[c.e]} comes ${NTH[c.n]}.` : c.k === 'via' ? `After ${COUNT[c.n]} it ought to be ${ESSENCES[c.x].a}.` : c.k === 'before' ? `The ${ENGINES[c.a]} comes some time before the ${ENGINES[c.b]}.` : c.k === 'not' ? `If it ever turns into ${ESSENCES[c.x].a} on the way, you took a wrong turn.` : `Begin with ${ESSENCES[c.x].a}.`);
export const walk = (perms, start, steps) => { const out = [start]; for (const e of steps) out.push(perms[e][out[out.length - 1]]); return out; }; // what it is before, between and after
export const fits = (perms, start, steps, c) => { const w = walk(perms, start, steps); return c.k === 'nth' ? steps[c.n] === c.e : c.k === 'via' ? w[c.n + 1] === c.x : c.k === 'before' ? steps.indexOf(c.a) < steps.indexOf(c.b) : c.k === 'not' ? !w.slice(1, -1).includes(c.x) : start === c.x; };
const orders = (n, from = [0, 1, 2, 3]) => (n === 0 ? [[]] : from.flatMap((e) => orders(n - 1, from.filter((x) => x !== e)).map((r) => [e, ...r])));
const ROUTES = { 3: orders(3), 4: orders(4) };
export const routes = (perms, n, end, clues, start = null) => ROUTES[n].flatMap((steps) => (start === null ? [0, 1, 2, 3, 4, 5] : [start]).filter((s) => { const w = walk(perms, s, steps); return w[n] === end && clues.every((c) => fits(perms, s, steps, c)); }).map((s) => ({ start: s, steps })));

// ---------- 3, 4 · The potions ----------
export const POTIONS = [
  { id: 'candor', name: 'Candor', color: '#ffd76a', does: 'You see what\'s true. You can\'t see print.' },
  { id: 'feather', name: 'Featherlight', color: '#a6ecff', does: 'You jump three times as high, and land like a sock.' },
  { id: 'thin', name: 'Thin Air', color: '#e0c9ff', does: 'You walk through paper walls. You can\'t touch a thing.' },
  { id: 'antidote', name: 'the antidote', color: '#ffffff', does: 'For the Doctor.' },
];
export const EFFECT_MS = 90000;
export const urnAt = (i) => [-1.95 + i * 1.3, 1.25, -7];
export const LEAP = 13.3; // m/s straight up with Featherlight: about four meters
export const SINK = 1.7; // m/s: as fast as you fall

// ---------- 5 · The high shelf ----------
export const LABELS = ['Old Boots', 'Grandfather\'s Cough', 'Mermaid Sighs', 'Best Turnip', 'Pond, Tuesday', 'Aunt\'s Opinion', 'Wet Dog', 'Bagpipe Oil', 'Sour Applause', 'Left-Hand Glue', 'Fog, Assorted', 'Mostly Beetroot', 'Second-Best Ink', 'Regret (Mild)', 'Unripe Thunder', 'Cold Gravy'];
export const bottleAt = (i) => [-2.75 + (i % 6) * 1.1, GALLERY.y + (i < 6 ? 1.62 : 0.92), -13.72];
export const placeOf = (i) => `${i < 6 ? 'top' : 'bottom'} row, number ${(i % 6) + 1} from the left`;
export const SCOPE = [3.6, 1.35, -5.2]; // the opera glasses on a stand, aimed at the shelf

// ---------- 6 · The study ----------
export const leverAt = (i) => [10.5 + i * 0.72, 1.25, -10.42];
export const LATCH = [9.62, 1.2, -5.12];

// ---------- 8 · Company ----------
// Eight things in the parlor that can be one way or the other. The house rules say which; they change every game.
export const THINGS = [
  { name: 'Aunt Agatha', at: [7.9, 1.9, 4.2], is: ['Aunt Agatha is looking at the books', 'Aunt Agatha is looking at the front door'], rule: ['Aunt Agatha looks at the books. She doesn\'t look at callers; it only encourages them.', 'Aunt Agatha keeps an eye on the front door. Somebody has to.'] },
  { name: 'the clock', at: [7.6, 1.9, 1.6], is: ['The clock says five past five', 'The clock says five to five'], rule: ['The clock is kept five minutes fast. Guests go home sooner.', 'The clock is kept five minutes slow. Nobody in this house has ever been late.'] },
  { name: 'the curtains', at: [-4.6, 1.7, 9.7], is: ['The curtains are drawn', 'The curtains are open'], rule: ['Curtains drawn after dark. What the neighbors can\'t see, they make up, and it\'s always better.', 'Curtains open, even after dark. Drawn ones look as if one had something to hide.'] },
  { name: 'the fire screen', at: [-7.2, 0.5, 5.2], is: ['The fire screen is in front of the fire', 'The fire screen is off to one side'], rule: ['The fire screen goes between the company and the fire. There\'s face powder at stake.', 'The fire screen stands aside. One doesn\'t pay for coal in order to look at embroidery.'] },
  { name: 'the fern', at: [-7.2, 0.7, 8.6], is: ['The fern is up on its stand', 'The fern is down on the floor'], rule: ['The fern goes up on its stand. It thinks highly of itself, and it\'s right.', 'The fern stays on the floor. Raised up, it gives itself airs.'] },
  { name: 'the desk lamp', at: [7.2, 1.15, 7.0], is: ['The desk lamp is lit', 'The desk lamp is out'], rule: ['The lamp on the desk stays lit, as if somebody had only just been writing something improving.', 'The lamp on the desk is put out. A letter half written is nobody\'s business.'] },
  { name: 'the seed cake', at: [4.1, 1.15, 9.45], is: ['The seed cake is under its dome', 'The seed cake is out from under its dome'], rule: ['The cake keeps its dome on until it\'s cut. Dust is not a topping.', 'The cake goes without its dome. A covered cake says "Don\'t".'] },
  { name: 'the umbrella', at: [1.55, 0.9, 9.7], is: ['The umbrella is hanging on its hook', 'The umbrella is in the stand'], rule: ['Umbrellas hang up. An umbrella that stands about is loitering.', 'Umbrellas go in the stand. We don\'t hang things in this house.'] },
];
export const PYM = { look: 6500, fetch: 20000, calm: 1200 };
export const PYM_SAYS = {
  panels: ['"There is a FURNACE," says Lady Pym, "where the sideboard should be. Or else I need my spectacles."', 'walls still turned the wrong way'],
  seam: ['"I can see a laboratory," says Lady Pym. "Behind the books. I\'ll just fetch my spectacles, and look again."', 'the bookcases standing open'],
  hum: ['"What IS that humming?" says Lady Pym. "My ears are excellent. It\'s my spectacles I want."', 'the study door open, humming'],
  glow: ['"That young person is glowing," says Lady Pym. "Nobody glows. I shall fetch my spectacles."', 'somebody still under the influence'],
  hands: ['"Is that a FLASK?" says Lady Pym. "In a parlor? Where are my spectacles?"', 'somebody holding something improper'],
  seats: ['"People leap up when I come in," says Lady Pym. "Sit DOWN, all of you. I\'m fetching my spectacles."', 'somebody not sitting nicely'],
  things: ['"Something\'s different," says Lady Pym. "Philippa has her house rules. {n}. I shall fetch my spectacles."', 'something against the house rules'],
};

// ---------- How a game is shuffled ----------
const bits = (n) => [0, 1, 2, 3].filter((i) => n & (1 << i)).length;
function wrongWay(rand) { // a derangement: nothing comes out as what went in
  for (;;) { const a = shuffle(rand, [0, 1, 2, 3, 4, 5]); if (a.every((v, i) => v !== i)) return a; }
}
export const back = (perm, x) => perm.indexOf(x);
export function turnsFor(levers, target) { // the fewest levers that turn exactly these walls
  let best = null;
  for (let s = 0; s < 16; s++) { let v = 0; for (let i = 0; i < 4; i++) if (s & (1 << i)) v ^= levers[i]; if (v === target && (best === null || bits(s) < bits(best))) best = s; }
  return best === null ? null : [0, 1, 2, 3].filter((i) => best & (1 << i));
}
// Which orders of the four engines explain the ring left in each of them?
export function chains(perms, rims) {
  return ROUTES[4].filter((o) => o.every((e, k) => k === 0 || back(perms[e], rims[e]) === rims[o[k - 1]]));
}
function makeWorks(rand) {
  for (let tries = 0; tries < 4000; tries++) {
    const perms = [0, 1, 2, 3].map(() => wrongWay(rand));
    // no two engines do nearly the same thing
    if ([0, 1, 2, 3].some((a) => [0, 1, 2, 3].some((b) => b > a && perms[a].filter((v, i) => v === perms[b][i]).length > 2))) continue;
    // Candor: two engines, printed in full
    const cs = shuffle(rand, [0, 1, 2, 3]).slice(0, 2), s0 = Math.floor(rand() * 6), candor = { start: s0, steps: cs, end: walk(perms, s0, cs)[2] };
    if (candor.end === s0) continue;
    // Featherlight: three different engines, and one clue in hidden ink
    const f = pick(rand, ROUTES[3]), fs = Math.floor(rand() * 6), fw = walk(perms, fs, f), open = routes(perms, 3, fw[3], [], fs);
    if (fw[3] === fs || open.length < 3) continue;
    const fc = shuffle(rand, [{ k: 'nth', n: 0, e: f[0] }, { k: 'nth', n: 1, e: f[1] }, { k: 'nth', n: 2, e: f[2] }, { k: 'via', n: 0, x: fw[1] }, { k: 'via', n: 1, x: fw[2] }]).find((c) => routes(perms, 3, fw[3], [c], fs).length === 1);
    if (!fc) continue;
    // Thin Air: all four engines once each; where it begins, and one more clue, are in hidden ink
    const h = pick(rand, ROUTES[4]), hs = Math.floor(rand() * 6), hw = walk(perms, hs, h), [i, j] = shuffle(rand, [0, 1, 2, 3]).slice(0, 2).sort((a, b) => a - b), before = { k: 'before', a: h[i], b: h[j] };
    if (hw[4] === hs || hw[4] === fw[3]) continue;
    const begin = { k: 'start', x: hs }, known = routes(perms, 4, hw[4], [before, begin]);
    if (known.length < 2 || routes(perms, 4, hw[4], [before]).length < 8) continue;
    const others = [0, 1, 2, 3, 4, 5].filter((x) => !hw.slice(1, -1).includes(x) && x !== hw[4]);
    const hc = shuffle(rand, [{ k: 'via', n: 0, x: hw[1] }, { k: 'via', n: 1, x: hw[2] }, { k: 'via', n: 2, x: hw[3] }, { k: 'nth', n: 1, e: h[1] }, { k: 'nth', n: 2, e: h[2] }, ...others.map((x) => ({ k: 'not', x }))]).find((c) => routes(perms, 4, hw[4], [before, begin, c]).length === 1);
    if (!hc) continue;
    // What the Doctor drank: all four engines once each, and only one order explains the rings
    const d = pick(rand, ROUTES[4]), x = Math.floor(rand() * 6), dw = walk(perms, x, d), rims = Array(4); d.forEach((e, k) => { rims[e] = dw[k + 1]; });
    if (dw[4] === x || new Set(rims).size < 4 || chains(perms, rims).length !== 1 || d.join() === h.join() || d[0] === cs[0]) continue;
    return { perms, recipes: { candor, feather: { start: fs, steps: f, end: fw[3], clue: fc }, thin: { start: hs, steps: h, end: hw[4], before, begin, clue: hc } }, drank: { x, order: d, end: dw[4], rims } };
  }
  throw new Error('no fair set of engines');
}
function makeLevers(rand) {
  const all = Array.from({ length: 16 }, (_, n) => n).filter((n) => bits(n) === 2 || bits(n) === 3);
  for (;;) { const l = shuffle(rand, all).slice(0, 4), t = turnsFor(l, 15); if (t && t.length >= 3 && [1, 2, 4, 8].every((n) => turnsFor(l, n))) return l; }
}
export function shuffleGame(rand) {
  const works = makeWorks(rand);
  const code = shuffle(rand, [0, 1, 2, 3]); // corner for each meaning
  let why; do { why = Array.from({ length: 4 }, () => Math.floor(rand() * 4)); } while (new Set(why).size < 3);
  const who = shuffle(rand, [0, 1, 2, 3, 4, 5, 6, 7]).slice(0, 4), lines = MEANINGS.map((m) => shuffle(rand, m.diary)), used = [0, 0, 0, 0];
  const cards = why.map((m, i) => ({ who: who[i], why: m, line: lines[m][used[m]++].replaceAll('{N}', CALLERS[who[i]]) }));
  // the high shelf: each essence twice, one still good and one gone flat, every label a lie
  const labels = shuffle(rand, LABELS.map((_, i) => i)).slice(0, 12), stock = shuffle(rand, Array.from({ length: 12 }, (_, i) => ({ x: i % 6, flat: i >= 6 })));
  return { ...works, code, cards, shelf: stock.map((s, i) => ({ ...s, label: labels[i] })), levers: makeLevers(rand), rules: THINGS.map(() => (rand() < 0.5 ? 0 : 1)), start: THINGS.map(() => (rand() < 0.5 ? 0 : 1)), upset: Math.floor(rand() * 1e6) };
}
// After the antidote is brewed the whole parlor jumps: four to six things end up against the rules
export function upsetThings(g) { let s = g.upset + 1; const rand = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; const n = 4 + Math.floor(rand() * 3), wrong = shuffle(rand, THINGS.map((_, i) => i)).slice(0, n); return g.rules.map((r, i) => (wrong.includes(i) ? 1 - r : r)); }

// ---------- Words ----------
// at: where it hangs or lies. text(g): the print. truth(g): what's underneath, for somebody full of Candor.
export const NOTES = {
  letter: { title: 'To my new assistants', where: 'on the tea table', text: () => 'Welcome to Number 9, Foxglove Square. I\'m the teapot.\n\nI made one small mistake last night, with a cup of my own brewing. I\'m quite well, thank you, and quite furious. Please don\'t lift the lid.\n\nWhat you need is in my laboratory. You won\'t find the door, because I\'m good at this. Crisp opens it for anybody who can be trusted with a calling card. This week\'s four are on his tray, and each wants one corner turned down. My DIARY (on the desk) says who they\'re for and why. MRS. BEADLE\'S MANNERS (on the stand by the fire) says which corner means what.\n\nDo hurry. A teapot goes cold, and I can feel it going.\n\nDr. Philippa Thistlewood\n\nP.S. Lady Harriet Pym, of the Society for Proper Science, calls at five. She must find a parlor. JUST a parlor.', truth: () => 'I\'m a little bit frightened. Don\'t tell Crisp.' },
  manners: { title: 'Mrs. Beadle\'s Manners', where: 'on the stand by the fire', text: (g) => `OF CALLING CARDS\nOne never says why one is leaving a card. One turns down a corner, and the butler understands.\n\n${CORNERS.map((c, i) => `${c[0].toUpperCase()}${c.slice(1)}: "${MEANINGS[g.code.indexOf(i)].book}"`).join('\n')}\n\nOne corner to a card. Turning down two is shouting.`, truth: () => 'None of this matters very much. Be kind, and wipe your feet.' },
  diary: { title: 'The Doctor\'s diary', where: 'on the writing desk', text: (g) => `CARDS THIS WEEK\n\n${g.cards.map((c, i) => `${DAYS[i]}. ${c.line}`).join('\n\n')}`, truth: () => 'I wish I had thanked every one of them properly.' },
  rules: { title: 'House rules', where: 'by the front door', text: (g) => `HOW THIS PARLOR IS KEPT\n(for Crisp, and for anybody who moves things)\n\n${THINGS.map((t, i) => `· ${t.rule[g.rules[i]]}`).join('\n')}`, truth: () => 'I made these up one wet afternoon. Lady Pym knows them all by heart.' },
  works: { title: 'The Works', where: 'on the back wall of the laboratory', text: () => 'THE WORKS\nSix essences, four engines. An engine turns whatever you give it into something else, and always into the same something: what the Kiln makes of a Yawn today, it makes of a Yawn forever. No engine ever gives back what you put in.\n\n1. Fill a flask at the jars.\n2. Put it in an engine, and count to five.\n3. Take it out, and see what you\'ve got.\n\nWhat you find out goes into the notebook by itself (B).\n\nA finished brew goes into its own urn, on the bench. The urns are fussy: they mind the ROAD a brew took as much as where it ended. But an urn that\'s pleased never runs dry.', truth: () => 'I was never any good at tables. I look it up every single time.' },
  candor: { title: 'Candor', where: 'the first recipe', text: (g) => { const r = g.recipes.candor; return `CANDOR\nFor a minute and a half you see what\'s true: hidden ink, old stains, what\'s really in the bottle. You can\'t see print at all. Print is only what people SAY.\n\nBegin with ${ESSENCES[r.start].a}.\nThe ${ENGINES[r.steps[0]]}, then the ${ENGINES[r.steps[1]]}.\nIt should end as ${ESSENCES[r.end].a}.`; }, truth: () => 'This one I got right the first time. I\'ve never been so surprised.' },
  feather: { title: 'Featherlight', where: 'the second recipe', text: (g) => { const r = g.recipes.feather; return `FEATHERLIGHT\nYou jump three times as high as you ought to, and you come down like a sock.\n\nBegin with ${ESSENCES[r.start].a}.\nThree engines, all different.\nIt should end as ${ESSENCES[r.end].a}.\n\n(There\'s more than one road there, and the urn only likes one. I\'ve put the rest where only an honest person can read it.)`; }, truth: (g) => clueText(g.recipes.feather.clue) },
  thin: { title: 'Thin Air', where: 'the third recipe', text: (g) => { const r = g.recipes.thin; return `THIN AIR\nYou walk through any wall that\'s only PAPER. (I\'ve hung some of the parlor\'s paper on the right one, so that I don\'t bump my nose again.) You can\'t hold or touch a thing: you aren\'t all there.\n\nAll four engines, once each.\n${clueText(r.before)}\nIt should end as ${ESSENCES[r.end].a}.\n\n(What it begins with, and the rest of it: in honest ink.)`; }, truth: (g) => `${clueText(g.recipes.thin.begin)}\n${clueText(g.recipes.thin.clue)}` },
  ledger: { title: 'Old stock', where: 'on the lectern in the laboratory', text: (g) => `OLD STOCK, ON THE HIGH SHELF\nTwelve bottles, two of every essence, and much stronger than what\'s in the jars. The ladder went to be mended in 1883.\n\nEvery label is a lie, so that burglars take the wrong one.\n\nGONE FLAT, no use to anybody:\n${g.shelf.filter((b) => b.flat).map((b) => `· ${LABELS[b.label]}`).sort().join('\n')}\n\nThe other six are as good as new.`, truth: () => 'I dropped the ladder in the river. Nobody has asked in three years.' },
  night: { title: 'Last night', where: 'by the laboratory door', text: () => 'FEBRUARY 17\nNobody at the Society believes a word of it. So tonight I\'ll drink one myself, and be wonderful at Lady Pym. One essence, a clean flask, and all four engines, once each. What\'s the worst it could do?\n\n(Underneath, in very shaky writing:)\nTeapot. TEAPOT.\n\nTo undo a brew you begin with what it ENDED as, and take it home the way it came: the last engine first, and every engine running BACKWARD. Only old stock is strong enough.\n\nWhich engine was last? I don\'t remember! There\'ll be a ring left in each of them, if one could only see it. And there\'s the cup I drank from.', truth: () => 'I only wanted them to clap.' },
  study: { title: 'The Turnabout', where: 'on the blackboard in the study', text: () => 'THE TURNABOUT\nEach engine stands in a piece of wall that turns. Four walls, four levers. Seen from the PARLOR, an engine runs BACKWARD: put in what came out, and out comes what went in.\n\nEvery lever turns more than one wall, and I never could remember which. Pull one, and have somebody shout.\n\nBefore company comes, turn them all back again.\n\nP.S. While this door is open, the whole house hums. Callers notice humming. It only opens and shuts from the INSIDE, which is very secure and extremely annoying.', truth: () => 'I did this room first. The rest of the house is an excuse for it.' },
};
export const NOTE_IDS = Object.keys(NOTES);
// Other things only Candor shows. rims: engine 0..3. dregs: her cup. shelf: through the opera glasses
export const TRUTHS = ['feather', 'thin', 'rim0', 'rim1', 'rim2', 'rim3', 'dregs', 'shelf'];
export const FOND = { crisp: 'He\'s very fond of you. He doesn\'t know how to say it, so he polishes things.', cat: 'This is a cat. Cats don\'t bother to pretend.', aunt: 'Aunt Agatha is trying very hard not to laugh.' };

export const SAY = {
  start: 'The teapot: "At LAST. Good evening. I\'m Dr. Thistlewood. No, down here. On the tea table. Kindly read the letter."',
  cards: 'Crisp looks at the four cards, and bows. Something behind the books goes clunk, and the bookcases slide apart.',
  candor: 'The first urn hums and lights up. The teapot: "Candor! Take a cup, and go and look at my recipes. Properly, this time."',
  feather: 'The second urn floats an inch off the bench. The teapot: "Featherlight. Mind the ceiling."',
  thin: 'The third urn goes a bit see-through. The teapot: "Thin Air! Oh, well done. Now find the wall that\'s only paper."',
  study: 'A piece of the tiled wall slides up, and the whole house starts to hum.',
  antidote: 'The last urn turns clear as water, and everything in the parlor jumps an inch to the left. Then the doorbell rings. The teapot: "PYM! She\'s EARLY! Hide everything! Then sit down and look bored!"',
  proper: 'Lady Pym looks at everything twice. "A parlor," she says. "Just a parlor. How very disappointing."',
  won: 'Crisp pours the antidote over the teapot. There\'s a pop, a smell of bergamot, and Dr. Thistlewood is sitting on the tea table with the lid on her head.',
  end: '"Lady Pym," says the Doctor. "Harriet! How nice. Do stay for tea. NOT from that pot."',
  half: 'The teapot: "I\'m down to a hundred and thirty-five. I\'m not complaining. I\'m only mentioning it."',
  late: 'The teapot: "I\'m lukewarm. LUKEWARM. I\'ve never been lukewarm about anything in my life."',
};

export const HINTS = [
  { id: 'cards', name: 'Crisp\'s tray' }, { id: 'candor', name: 'Candor, and how the Works work' }, { id: 'ink', name: 'What only honest people see' }, { id: 'feather', name: 'Featherlight' }, { id: 'thin', name: 'Thin Air' },
  { id: 'study', name: 'The study with no door' }, { id: 'drank', name: 'What did she drink?' }, { id: 'shelf', name: 'The high shelf' }, { id: 'antidote', name: 'The antidote' }, { id: 'company', name: 'Lady Pym' },
];
const list = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}` : a[0]);
const road = (steps) => steps.map((e) => ENGINES[e]).join(', ');
export function hintText(p, id, level) {
  const g = p.game, r = g.recipes, d = g.drank, good = g.shelf.findIndex((b) => b.x === d.end && !b.flat);
  switch (`${id}${level}`) {
    case 'cards1': return 'Read three things: the letter, the diary and the Manners. For each caller, ask yourself what the card is FOR: did I come myself, well done, thank you, or goodbye?';
    case 'cards2': return `${DAYS[0]}'s card says "${MEANINGS[g.cards[0].why].book}" and ${DAYS[1]}'s says "${MEANINGS[g.cards[1].why].book}" The corners for those are in the Manners.`;
    case 'cards3': return `${list(g.cards.map((c, i) => `${DAYS[i]} ${CORNERS[g.code[c.why]]}`))}.`;
    case 'candor1': return 'It\'s all on the first recipe, on the back wall. Fill a flask at the right jar, take it to the first engine, wait for the bell, take it out, and on to the second one.';
    case 'candor2': return `The jars are on the west wall, and you want ${ESSENCES[r.candor.start].a}. The engines are in the wall you came in through: left of the opening, seen from the laboratory, are the ${ENGINES[3]} and the ${ENGINES[2]}, right of it the ${ENGINES[1]} and the ${ENGINES[0]}.`;
    case 'candor3': return `${ESSENCES[r.candor.start].name}, then ${road(r.candor.steps)}, then the first urn on the bench.`;
    case 'ink1': return 'Take a cup of Candor (E at its urn), drink it (F), and look at things. The other two recipes have more written on them than you\'d think. Press E on what you find, and it goes into the notebook for everybody.';
    case 'ink2': return 'Candor also shows a ring in each of the four engines, and what was in my cup, on the tea table. You\'ll need all five of those later on.';
    case 'ink3': return `Under Featherlight it says: "${NOTES.feather.truth(g)}" Under Thin Air: "${NOTES.thin.truth(g).replace('\n', ' ')}"`;
    case 'feather1': return 'Work it out on paper first. You know where it begins and where it ends. Try the engines on whatever you don\'t know yet, and the notebook fills in the table (B).';
    case 'feather2': return `${ESSENCES[r.feather.start].name} goes into the ${ENGINES[r.feather.steps[0]]} first.`;
    case 'feather3': return `${ESSENCES[r.feather.start].name}, then ${road(r.feather.steps)}, then the second urn.`;
    case 'thin1': return 'All four engines, once each, so there are only twenty-four roads, and the clues rule out nearly all of them. Work from both ends: what could the last engine have been given, to make that?';
    case 'thin2': return `It begins with ${ESSENCES[r.thin.start].a}. The ${ENGINES[r.thin.steps[0]]} is first and the ${ENGINES[r.thin.steps[3]]} is last.`;
    case 'thin3': return `${ESSENCES[r.thin.start].name}, then ${road(r.thin.steps)}, then the third urn.`;
    case 'study1': return 'One wall in the laboratory is papered like the parlor. Drink Thin Air and walk straight at it. Your hands won\'t work until it wears off, but you can pull yourself together sooner (Q).';
    case 'study2': return 'The paper is on the east wall, near the opera glasses. Inside, there\'s a latch by the corner that opens the door for everybody else. The levers turn the walls: one of you pulls, one of you stands in the parlor and says what turned.';
    case 'study3': return `To turn all four engines to the parlor, starting with none of them turned, pull ${list(turnsFor(g.levers, 15).map((i) => `lever ${i + 1}`))}. The same ${turnsFor(g.levers, 15).length} turn them all back.`;
    case 'drank1': return 'Each engine still has a ring of the last thing it made that night (Candor shows it). For every engine, ask: what must have gone IN, to leave that? It went in from the engine before. It\'s dominoes.';
    case 'drank2': return `The last thing it became is what I drank, and that\'s in the cup: ${ESSENCES[d.end].name}. So the last engine is the one with the ${ESSENCES[d.end].name} ring: the ${ENGINES[d.order[3]]}.`;
    case 'drank3': return `The order that night was: ${road(d.order)}. So going home it\'s: ${road([...d.order].reverse())}.`;
    case 'shelf1': return 'The opera glasses by the bench are aimed at the high shelf. Look through them sober and you can read the labels; look through them with Candor and you see what\'s really inside. The ledger on the lectern says which ones have gone flat.';
    case 'shelf2': return `You want the ${ESSENCES[d.end].name} that hasn\'t gone flat. Drink Featherlight under the gallery, where the rail has a gap in it, and jump.`;
    case 'shelf3': return `It's the ${placeOf(good)}. The label says "${LABELS[g.shelf[good].label]}".`;
    case 'antidote1': return 'You need the strong bottle from the high shelf, and every engine turned to face the parlor when you use it. Go through them in the opposite order to the one I used.';
    case 'antidote2': return `Begin with the bottle, and stand in the PARLOR. The first engine is the ${ENGINES[d.order[3]]}, running backward.`;
    case 'antidote3': return `The bottle labeled "${LABELS[g.shelf[good].label]}", then, from the parlor side: ${road([...d.order].reverse())}. It ends as ${ESSENCES[d.x].a}. Then the last urn.`;
    case 'company1': return 'Put everything back as she\'d expect it: the four walls, the bookcases, the study door, and the parlor itself (the house rules are by the front door). Nobody glowing, nobody holding anything. Then everybody sits.';
    case 'company2': return 'The study door only shuts from the inside. So somebody takes a cup of Thin Air in there, pulls the levers, shuts the door, drinks, and walks out through the paper. The bookcases shut with E, from the parlor side.';
    case 'company3': return `In the parlor: ${THINGS.map((t, i) => t.is[g.rules[i]].replace(/^The /, 'the ')).join('; ')}.`;
    default: return '';
  }
}
