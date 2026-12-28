// Wing It's facts: where everything is, how each game is shuffled, and all the words. Shared by the rules
// (host), the world and the client, so what you see is what's checked. Design: design/maps/22-wing-it.md.
// Meters; x east, y up, z south. The barn is x -12..12, z 0..16; the flight is north of it; the meadow south.

export const pick = (rand, list) => list[Math.floor(rand() * list.length)];
export function shuffle(rand, list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export const BARN = { x: 12, z0: 0, z1: 16, eaves: 5.2, ridge: 8.3 };
export const LOFT = { y: 3, x1: -6, z0: 0, z1: 16 };
export const STAIRS = { x0: -6, x1: -4.7, z0: 8.6, n: 10, run: 0.34 }; // up to the north, onto a landing at z0
export const FLIGHT = { x: 9, z0: -28, z1: 0, h: 6.9 };
export const MEADOW = { x: 9, z0: 16, z1: 68 };
export const SPAWN = [0, 0, 13.4];
export const SUN = [6.5, 11, 6]; // which way it is
export const WIND = { start: 24, end: 5, minutes: 60 }; // miles per hour: it carries them north today, and it's dropping
export const windAt = (mins) => Math.max(WIND.end, WIND.start - (WIND.start - WIND.end) * Math.max(0, mins) / WIND.minutes);
export const reachTonight = (mins) => (mins < 30 ? 'Canada' : mins < 42 ? 'North Dakota' : mins < 54 ? 'South Dakota' : mins < 66 ? 'Nebraska' : 'the next county');

// ---------- 1 · Little brown jobs ----------
// Nobody can tell them apart by looking. June goes by what they do.
export const HABITS = [
  { name: 'Metronome', says: 'Tail down, tail up, tail down. All day, on the beat.' },
  { name: 'Swish', says: 'Tail to the left, tail to the right. Never up, never down.' },
  { name: 'Twirl', says: 'Turns right round on the spot, clockwise. A rest, then again.' },
  { name: 'Carousel', says: 'Turns right round on the spot, counterclockwise. A rest, then again.' },
  { name: 'Curtsy', says: 'Three quick dips at the knees, then stands there as if nothing happened.' },
  { name: 'Sir Bow', says: 'One long, slow bow, beak to toes, and one long, slow way back up.' },
  { name: 'Shrug', says: 'Flicks one wing. Then the other one. Never both.' },
  { name: 'Applause', says: 'Flicks both wings at once, twice.' },
  { name: 'Stargazer', says: 'Points his beak straight up at the sky and holds it there.' },
  { name: 'Sideways', says: 'Tips her head right over to one side, then right over to the other.' },
  { name: 'Puff', says: 'Puffs up to nearly twice his size, holds it, and lets it go.' },
  { name: 'Popcorn', says: 'Hops straight up in the air. No reason given.' },
];
export const PERCHES = [[-2.2, 0.98, 1.5], [3.7, 1.02, 11.7], [-3.5, 0.92, 6.6], [2.6, 1.32, 5], [-3.2, 1.12, 13.7], [10.9, 1.22, 12.2]]; // the top of each perch
export const SHY = 3.2; // meters: closer than this and a brown bird holds still
export const boxAt = (i) => [4.1 + i * 1.32, 1.5, 15.72]; // the six nest boxes, on the south wall

// ---------- 2 · Under the towels ----------
// Songs as [length, pitch, pitch at the end, loudness]; a pitch of 0 is a rest. Lengths in seconds, pitches in kHz.
export const SONGS = [
  { name: 'White-throated sparrow', words: 'Old Sam PEA-bo-dy, PEA-bo-dy, PEA-bo-dy', notes: [[0.5, 2.6, 2.6, 0.8], [0.08, 0], [0.5, 3.5, 3.5, 0.9], [0.1, 0], ...[0, 1, 2].flatMap(() => [[0.17, 3.5, 3.5, 1], [0.05, 0], [0.09, 3.5, 3.5, 0.6], [0.05, 0], [0.09, 3.5, 3.5, 0.6], [0.09, 0]])] },
  { name: 'Eastern towhee', words: 'Drink your TEEEEEA!', notes: [[0.22, 3.4, 2.9, 0.9], [0.12, 0], [0.16, 2.3, 2.2, 0.7], [0.1, 0], ...Array.from({ length: 11 }, () => [[0.055, 3.9, 3.7, 0.9], [0.03, 0]]).flat()] },
  { name: 'Chickadee', words: 'CHEESE-bur-ger. CHEESE-bur-ger.', notes: [0, 1].flatMap((k) => [[0.34, 4.1, 4, 0.9], [0.05, 0], [0.16, 3.2, 3.2, 0.7], [0.05, 0], [0.2, 3.2, 3.1, 0.7], [k ? 0.05 : 0.4, 0]]) },
  { name: 'Carolina wren', words: 'TEA-ket-tle, TEA-ket-tle, TEA-ket-tle!', notes: [0, 1, 2].flatMap(() => [[0.16, 2.2, 3.4, 1], [0.03, 0], [0.09, 3, 2.6, 0.7], [0.03, 0], [0.12, 2.1, 1.9, 0.7], [0.07, 0]]) },
  { name: 'Ovenbird', words: 'teach-er, teach-er, Teach-er, TEACH-ER!', notes: [0.3, 0.5, 0.75, 1].flatMap((a) => [[0.15, 3.2, 4, a], [0.03, 0], [0.12, 3.4, 2.6, a], [0.1, 0]]) },
  { name: 'Barred owl', words: 'Who cooks for you? Who cooks for you-ALL?', notes: [[0.16, 0.42, 0.42, 0.8], [0.12, 0], [0.16, 0.42, 0.42, 0.8], [0.12, 0], [0.12, 0.42, 0.42, 0.7], [0.06, 0], [0.34, 0.46, 0.4, 1], [0.45, 0], [0.16, 0.42, 0.42, 0.8], [0.12, 0], [0.16, 0.42, 0.42, 0.8], [0.12, 0], [0.12, 0.42, 0.42, 0.7], [0.06, 0], [0.26, 0.46, 0.44, 1], [0.04, 0], [0.6, 0.48, 0.28, 1]] },
  { name: 'Yellow warbler', words: 'Sweet, sweet, sweet, I\'m-so-sweet!', notes: [...[0, 1, 2].flatMap(() => [[0.24, 5, 4.2, 0.9], [0.1, 0]]), [0.08, 4.2, 4.4, 0.8], [0.03, 0], [0.08, 4.7, 4.8, 0.8], [0.03, 0], [0.3, 4.4, 5.6, 1]] },
  { name: 'Goldfinch', words: 'per-CHICK-o-ree, per-CHICK-o-ree', notes: [0, 1].flatMap((k) => [[0.07, 3.2, 3.2, 0.6], [0.03, 0], [0.12, 4.6, 4.3, 1], [0.03, 0], [0.07, 3.6, 3.5, 0.6], [0.03, 0], [0.16, 3, 3.3, 0.7], [k ? 0.05 : 0.36, 0]]) },
  { name: 'Phoebe', words: 'FEE-bee. FEE-b-be-bee.', notes: [[0.2, 4.6, 5.2, 0.9], [0.04, 0], [0.24, 3.9, 3.4, 0.8], [0.62, 0], [0.2, 4.6, 5.2, 0.9], [0.04, 0], ...[0, 1, 2, 3].flatMap(() => [[0.05, 3.9, 3.5, 0.8], [0.025, 0]])] },
];
export const songLength = (s) => s.notes.reduce((n, x) => n + x[0], 0);
export const CARRIERS = 5;
export const carrierAt = (i) => [-11.35, 0.95, 2.2 + i * 2.25]; // along the west wall, under the loft

// ---------- 3 · Shy Violet ----------
// Five by five patches of straw between bales. Violet goes from patch to patch, never through a bale.
export const YARD = { xs: [4.6, 6.2, 7.8, 9.4, 11], zs: [2.6, 4.2, 5.8, 7.4, 9], bale: 0.95 };
export const patchAt = (n) => [YARD.xs[n % 5], YARD.zs[Math.floor(n / 5)]];
export const LANES = [[12, 17], [12, 13], [16, 17], [7, 12], [15, 16], [16, 21], [13, 14], [11, 16], [17, 22], [13, 18], [14, 19], [10, 15], [9, 14], [8, 13], [6, 11], [5, 10], [2, 7], [15, 20], [0, 5], [1, 6], [3, 8], [3, 4], [19, 24], [23, 24], [8, 9], [0, 1], [18, 23], [5, 6]];
export const CRATE = 4; // the open crate, in the corner by the wire
export const VIOLET = { starts: [20, 21, 15], step: 620, calm: 450, push: 4.2, near: 8.5, view: 0.54, gap: 1 }; // times in ms; view: the cosine of half of what you can see
const NEXT = Array.from({ length: 25 }, (_, n) => LANES.filter((l) => l.includes(n)).map(([a, b]) => (a === n ? b : a)).sort((a, b) => a - b));
export const lanesFrom = (n) => NEXT[n];
const flat = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// Where she goes when nobody's looking: to the next patch, away from whoever is closest. people: [[x, z], ...]
export function violetNext(n, people) {
  if (!people.length || n === CRATE) return null;
  const gap = (k) => Math.min(...people.map((q) => flat(patchAt(k), q))), here = gap(n);
  if (here > VIOLET.push) return null; // nobody near enough to mind
  let best = null, far = here + 0.2;
  for (const k of NEXT[n]) { const v = gap(k); if (v >= VIOLET.gap && v > far) { far = v; best = k; } }
  return best;
}
// Is somebody at [x, z], turned to rotationY, facing her?
export function facing([x, z], yaw, n) {
  const [vx, vz] = patchAt(n), dx = vx - x, dz = vz - z, d = Math.hypot(dx, dz);
  if (d > VIOLET.near) return false;
  return d < 0.5 || (-Math.sin(yaw) * dx - Math.cos(yaw) * dz) / d > VIOLET.view;
}

// ---------- 4 · The pecking order ----------
export const PIGEONS = [
  { name: 'Admiral', color: '#7f8fa8', neck: '#4f9a7c', note: 'slate, green neck' }, { name: 'Buttons', color: '#f4efe4', neck: '#e8b7a6', note: 'white, pink neck' }, { name: 'Clementine', color: '#c98a5a', neck: '#e8a25a', note: 'ginger' },
  { name: 'Dash', color: '#4d5561', neck: '#6f5fa0', note: 'nearly black, purple neck' }, { name: 'Estelle', color: '#b9c2cc', neck: '#5fa8c4', note: 'pale gray, blue neck' }, { name: 'Figgy', color: '#8a6a76', neck: '#b06a90', note: 'plum' },
];
export const cubbyAt = (i) => [-11.55, LOFT.y + 1.15, 1.5 + i * 1.15];
export const padAt = (i) => [-8.6 + i * 1.1, LOFT.y + 1.02, 11.2];
export const rungAt = (i) => [-9.6 + i * 0.62, LOFT.y + 2.0 - i * 0.24, 0.5]; // rung 0 is the top one

// ---------- 5 · Duchess's feathers ----------
// Ten long feathers in her right wing, flat side by side. Inches. The dark bands of neighbors line up.
export const PLUMES = 10, BANDS = 4, LENGTHS = [9, 11, 12.5, 13.5, 14.25, 14, 13, 12, 11.25, 10.5];
export const CABINET = [-9, 1.2, 0.35]; // the feather drawers, against the north wall under the loft
export const PERCH = [6.6, 1.3, -2.4]; // Duchess's own perch, just inside the flight
export const CHART = [3.4, 1.7, -0.35]; // her wing chart, on the flight side of the barn wall
export const bandsOf = (wing, i) => Array.from({ length: BANDS }, (_, k) => Math.round((wing.a[k] + wing.s[k] * (LENGTHS[i] - 9) / 5) * 4) / 4); // inches from the quill end
const plume = (wing, i, side = 'R', dl = 0, db = 0) => ({ len: LENGTHS[i] + dl, bands: bandsOf(wing, i).map((b) => b + db), side });
export const sameFeather = (a, b) => a.side === b.side && a.len === b.len && a.bands.every((v, k) => v === b.bands[k]);

// ---------- 6 · Glove to glove ----------
export const DECKS = [
  { x0: 5.2, x1: 8.8, z0: -27.6, z1: -23.8, y: 1.2, name: 'the low deck, north' }, { x0: -8.8, x1: -5.2, z0: -16.4, z1: -12.6, y: 2.4, name: 'the middle deck' },
  { x0: 5.2, x1: 8.8, z0: -10.4, z1: -6.6, y: 1.2, name: 'the low deck, south' }, { x0: -8.8, x1: -5.2, z0: -27.6, z1: -23.8, y: 3.3, name: 'the high deck' },
];
const N = Math.SQRT1_2;
export const HOOPS = [ // at: the middle of the hoop; n: which way it faces (she can go through from either side)
  { at: [0.4, 1.25, -13.5], n: [0, -1], color: '#e8765a' },
  { at: [0.2, 2.6, -7.6], n: [1, 0], color: '#f3cf63' },
  { at: [3.6, 0.78, -18.6], n: [0, -1], color: '#6fb7c4' },
  { at: [-0.6, 3.55, -25.7], n: [1, 0], color: '#9db58a' },
  { at: [-2.2, 2.6, -19.4], n: [N, -N], color: '#b98ac4' },
  { at: [-6.9, 2.9, -20.6], n: [0, -1], color: '#f0a3b4' },
];
export const HOOP_R = 0.72, HOOPS_WANTED = 5;
export const FANS = [{ name: 'north', from: [0, -1] }, { name: 'east', from: [1, 0] }, { name: 'south', from: [0, 1] }, { name: 'west', from: [-1, 0] }]; // where the wind comes FROM
export const GLOVE = { stand: 1.25, crouch: 0.68, min: 4.5, max: 17, speed: 8.5 };
export const gloveOf = (pos, crouching) => [pos[0], pos[1] - (crouching ? 1 : 1.6) + (crouching ? GLOVE.crouch : GLOVE.stand), pos[2]]; // pos: the eyes
// She flies dead straight. Where does the line from glove a to glove b pass a hoop?
export function passes(hoop, a, b) {
  const d = b.map((v, i) => v - a[i]), len = Math.hypot(...d), u = d.map((v) => v / len), c = hoop.at.map((v, i) => v - a[i]), t = c[0] * u[0] + c[1] * u[1] + c[2] * u[2];
  const off = c.map((v, i) => u[i] * t - v), miss = Math.hypot(...off), square = Math.abs(u[0] * hoop.n[0] + u[2] * hoop.n[1]);
  return { through: t > 1 && t < len - 1 && miss < HOOP_R - 0.12 && square > 0.5, t, miss, up: off[1], side: off[0] * -u[2] + off[2] * u[0], edge: square <= 0.5, len };
}
// The decks are solid, even for a hawk: does the line from a to b go through one of the floors?
export const deckInWay = (a, b) => DECKS.some((d) => { const lo = [d.x0, d.y - 0.2, d.z0], hi = [d.x1, d.y, d.z1]; let t0 = 0, t1 = 1; for (let i = 0; i < 3; i++) { const v = b[i] - a[i]; if (Math.abs(v) < 1e-6) { if (a[i] < lo[i] || a[i] > hi[i]) return false; continue; } const p = (lo[i] - a[i]) / v, q = (hi[i] - a[i]) / v; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); if (t0 > t1) return false; } return true; });
export const upwind = (fan, a, b) => { const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1; return (dx * FANS[fan].from[0] + dz * FANS[fan].from[1]) / l > 0.5; };

// ---------- 7 · Departures ----------
export const PARTIES = [
  { name: 'Violet', carry: 'Violet, in her crate', needs: 'A quail walks out of a crate, she doesn\'t fly out of one. Violet wants to be under something, all leaves and twigs, in three steps or fewer.' },
  { name: 'the pigeons', carry: 'the pigeon basket', needs: 'Homers fly three big circles to find the sun before they pick a direction. Give them open sky all the way round: no trees, no roofs, no poles.' },
  { name: 'Bill', carry: 'Bill the pelican, under one arm', needs: 'Twenty pounds of pelican can\'t just hop into the air. He has to run at it, slapping along the top of something wet.' },
  { name: 'the swifts', carry: 'a shoebox of chimney swifts', needs: 'A swift\'s feet are no use for standing on and no use for jumping. Swifts can\'t go UP. They have to be let go somewhere they can fall first.' },
  { name: 'the songbirds', carry: 'the songbirds\' carriers', needs: 'Little ones travel at night. They want to spend the day eating first, so find them a tree with something on it.' },
  { name: 'Duchess', carry: 'Duchess, on the glove', needs: 'A hawk won\'t flap if she can float. She waits for warm air going up, and dark ground warms first. She goes LAST: nobody else will step outside with a hawk overhead.' },
];
export const SPOTS = [
  { name: 'the brush pile', at: [9.4, 0, 28], party: 0 },
  { name: 'the mown circle', at: [0, 0, 45], party: 1 },
  { name: 'the dock on the pond', at: [-13.4, 0.3, 33], party: 2 },
  { name: 'the hay door, up in the loft', at: [-9, LOFT.y, 15.2], party: 3 },
  { name: 'the mulberry tree', at: [-9.6, 0, 24], party: 4 },
  { name: 'the post by the black field', at: [12.6, 0, 48], party: 5 },
];
// Where each party waits to be fetched: exactly where you left them this morning
const WAITING = [[11, 0.5, 2.6], [-7, LOFT.y + 0.3, 2.2], [-4.2, 0.5, 3.2], [-4.6, 1, 15.4], [-10.9, 0.9, 6.7], PERCH];
export const partyAt = (i) => WAITING[i];
export const WHERE_NOW = ['in her crate, in the hay yard', 'in a basket, up in the loft', 'in his pool, in the barn', 'on the workbench by the big doors', 'under the towels, below the loft', 'on her perch, in the flight'];
export const POND = { at: [-19, 33], r: 7.6 };

// ---------- 8 · Running with the cranes ----------
export const RUN = { z0: 21.5, z1: 61, puddles: [30, 40, 50], long: 1.7, wide: 6.4, apart: 4.2, limit: 17, count: 3000 };

// ---------- Words ----------
export const NOTES = {
  letter: { title: 'June\'s letter', where: 'on the lectern', at: [1.6, 1.1, 10.2], text: 'Good morning, you two!\n\nThis is the one. The south wind is here, it\'s blowing twenty-four miles an hour, and it will carry anybody with wings a very long way north before dark. It won\'t last: it drops a little every minute.\n\nSo everybody on the list goes home TODAY. They\'re all better. They\'re more than better, they\'re bored.\n\nI\'ve driven up to Cedar Bluffs with a thermos and a clicker, to count them as they come over. I\'ll know if you\'ve missed one.\n\nThe Professor has heard me explain everything in this barn for twenty years. If you\'re stuck, ask him (H). The field guide is yours for the day (B).\n\nJune\n\nP.S. If Pockets has been at the latches again, count to ten before you open your eyes.' },
  crow: { title: 'What Pockets did', where: 'on the flight gate', at: [1.9, 1.5, 0.6], text: 'THE FLIGHT GATE\nFour brass pins. All four of them have been pulled, and so has every latch in the barn.\n\n(In June\'s writing, underneath, from some other time:)\nHe\'s a crow. He can\'t stand a closed door, and he can\'t stand a mess either. Put something right and he brings a pin back, all by himself. Four things put right, four pins, and the gate opens.' },
  browns: { title: 'Little Brown Jobs', where: 'by the nest boxes', at: [3.2, 1.5, 15.5], text: 'LITTLE BROWN JOBS\nSix brown birds. Same size, same brown, same face. Don\'t look at what they ARE, look at what they DO. The field guide knows all twelve of June\'s.\n\nThey stop doing it when you come close (about ten feet), so watch from over there, then walk over and offer your glove.\n\nWhen all six boxes are full, whoever is in the wrong one comes straight back out.' },
  towels: { title: 'Under the towels', where: 'under the loft', at: [-6.3, 1.5, 3.4], text: 'SHHH.\nFive singers are sitting under five towels. Don\'t lift the towels! They\'ve only just stopped arguing.\n\nPut your ear to a carrier and they\'ll sing for you. The field guide has the WORDS to every song: say the words along with the song and you\'ll know who it is. Hang the right name on all five.' },
  violet: { title: 'About Violet', where: 'at the hay yard', at: [3.5, 1.3, 7.9], text: 'VIOLET IS SHY.\nShe won\'t move a toe while anybody is facing her. Turn your back (both of you, if you\'re both close by) and off she goes.\n\nShe goes from one patch of straw to the next, and always AWAY from whoever is standing closest. She won\'t squeeze past anybody. If you\'re more than about fourteen feet off, she doesn\'t see the point.\n\nHer crate is open, in the far corner by the windows. She likes the crate. She just doesn\'t want you to know that.' },
  pigeons: { title: 'The pecking order', where: 'up in the loft', at: [-10.6, LOFT.y + 1.45, 0.4], text: 'THE PECKING ORDER\nSix homing pigeons, one ladder. The boss sits on the top rung, and so on, down to whoever gives way to everybody. In any other order they squabble and nobody sleeps.\n\nTo find out who\'s who, set two of them down at the feeder, side by side. There\'s only ever room for one. Whoever steps back is lower on the ladder. It\'s always the same answer.' },
  wing: { title: 'Duchess\'s wing', where: 'by her chart', at: [1.9, 1.5, -0.5], text: 'DUCHESS HAS BEEN MOLTING\nHer three new feathers aren\'t in yet, so she\'s borrowing three of last year\'s. They\'re in the feather drawers, back in the barn under the loft.\n\nThe right feather is the right LENGTH, its dark BANDS line up with the feathers on both sides, and its narrow edge is on the same side as all the others.\n\nThree feathers, all at once, or she shakes them out again.' },
  hoops: { title: 'Glove to glove', where: 'on the first post', at: [2.6, 1.4, -3.6], text: 'GLOVE TO GLOVE\nDuchess flies from one glove to the other, dead straight, from where one of you is standing to where the other is. The one she\'s NOT with whistles (F).\n\nFive hoops, in the order of their ribbons. The next one has all its ribbons flying. Stand so that a straight line between your two gloves goes through the middle of it. Climb something. Crouch, if it\'s low.\n\nShe only flies INTO the wind: toward the fan that\'s running. Never with it behind her. Pockets works the fans. He likes the noise.' },
  table: { title: 'Departures', where: 'on the board outside', at: [4.6, 1.1, 18.6], text: 'DEPARTURES\nSix parties, six places to leave from. The field guide says what each of them needs to get going; have a look round and find the place that has it.\n\nThey\'re all still indoors, right where you left them this morning. Carry them out, one party at a time, and open up. If it\'s the wrong place, they\'ll just look at you.\n\nDuchess goes last.' },
  cranes: { title: 'Stretch and Legs', where: 'on the starting post', at: [-2.9, 1.4, 21], text: 'STRETCH AND LEGS\nTwo young cranes who have never been anywhere. They think you\'re their parents (that\'s what the puppets were for).\n\nThey know how to fly. They don\'t know that they\'re allowed. So RUN. Straight down the grass, into the wind, side by side, one of them behind each of you, as fast as you can.\n\n· Stay level with each other. If one of you gets ahead, the cranes stop to wait.\n· JUMP the three puddles. If you splash, they\'ll stop and paddle.\n· Stay on the mown strip, between the flags, and don\'t dawdle.' },
};

export const BOOK = [
  { title: 'Today', text: 'SOFT LANDING BIRD REHABILITATION CENTER\nLarkspur, Kansas · Saturday, April 18, 2009\n\nLEAVING TODAY\n· six little brown jobs, and five singers\n· Violet (bobwhite quail)\n· six homing pigeons\n· Duchess (red-tailed hawk)\n· Bill (white pelican)\n· a shoebox of chimney swifts\n· Stretch and Legs (sandhill cranes, first time)\n\nSTAYING\n· the Professor (parrot, knows everything, says most of it)\n· Mabel (barn owl, asleep, please keep it that way)\n· Pockets (crow, has never been invited, lives here anyway)' },
  { title: 'Brown jobs', text: `LITTLE BROWN JOBS, by what they do\n\n${HABITS.map((b) => `${b.name.toUpperCase()}. ${b.says}`).join('\n')}` },
  { title: 'Songs', text: `SONGS, and the words that go with them\n(BIG letters are loud or high.)\n\n${SONGS.map((s) => `${s.name}: "${s.words}"`).join('\n')}` },
  { title: 'Leaving', text: `WHAT EVERYBODY NEEDS TO GET GOING\n\n${PARTIES.map((q) => `${q.name[0].toUpperCase()}${q.name.slice(1)}. ${q.needs}`).join('\n\n')}` },
];
export const JOBS = [['browns', 'Brown jobs'], ['songs', 'Singers'], ['violet', 'Violet'], ['pigeons', 'Pigeons']];
export const SAY = {
  start: 'The Professor: "Good MORNING, you two! Good morning! Every latch is open. Every latch! Pockets! Read the letter, dear."',
  browns: 'Six brown birds, six right boxes, six very smug faces. Pockets drops a brass pin at the gate.',
  songs: 'Under five towels, everyone is suddenly quiet. That\'s a yes. Pockets drops a brass pin at the gate.',
  violet: 'Click! Violet is in her crate, pretending it was her idea. Pockets drops a brass pin at the gate.',
  pigeons: 'Six pigeons, one ladder, and not a feather out of place. Pockets drops a brass pin at the gate.',
  gate: 'Four pins! The flight gate swings open. The Professor: "Duchess first! Mind her feathers, dear."',
  wing: 'Duchess spreads her wing, looks along it, and nods. The first fan starts up. Somebody take her on the glove.',
  hoops: 'All five hoops! Duchess is ready. Behind you, the big doors roll open on the meadow, and there it is: the south wind.',
  leaving: 'Everybody\'s gone up. Everybody but two: Stretch and Legs are standing at the top of the grass, looking at your puppets.',
  won: 'They\'re up. They\'re UP! Straight over your heads, and everybody else is up there waiting for them.',
  end: 'Forty miles up the road, June clicks her clicker twice more, and pours herself the last of the coffee.',
  halfway: 'The Professor: "Wind\'s dropping, dear. Wind\'s dropping! Still a good one."',
  late: 'The Professor: "That\'s not a wind, that\'s a yawn. They\'ll go anyway, dear, just not as far."',
};
export const GONE = [
  'Three steps, a rustle, and Violet was never there at all.', 'One circle, two circles, three, and the pigeons turn north all at once, like a page.', 'Slap, slap, slap, slap, slap, and Bill is the most graceful thing in Kansas.',
  'You tip the box and they fall, and falling turns into flying, and they\'re over the roof.', 'Eleven small birds vanish into the mulberries. The whole tree starts to sing. They\'ll go tonight.', 'Duchess steps off the post, opens her wings, and goes round, and up, and round, and up, without one single flap.',
];

export const HINTS = [
  { id: 'browns', name: 'The little brown jobs' }, { id: 'songs', name: 'Under the towels' }, { id: 'violet', name: 'Shy Violet' }, { id: 'pigeons', name: 'The pecking order' },
  { id: 'wing', name: 'Duchess\'s feathers' }, { id: 'hoops', name: 'Glove to glove' }, { id: 'leaving', name: 'Departures' }, { id: 'cranes', name: 'Running with the cranes' },
];
const list = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}` : a[0]);
export const PERCH_NAMES = ['on the water barrel', 'on the apple crates', 'on the sack of corn', 'on the hay yard\'s sign', 'on the milk churn', 'on the saddle rack'];
export function hintText(p, id, level) {
  const g = p.game;
  switch (`${id}${level}`) {
    case 'browns1': return 'Stand well back and watch one of them for ten seconds. They all do exactly one thing, over and over. If it isn\'t doing anything, you\'re too close, or your partner is.';
    case 'browns2': return 'Mind the pairs: Twirl goes clockwise and Carousel goes counterclockwise; Curtsy dips three times and Sir Bow only once; Shrug uses one wing at a time and Applause uses both.';
    case 'browns3': return `${g.browns.map((h, i) => `${HABITS[h].name} is the one ${PERCH_NAMES[i]}`).join('. ')}. (That\'s where they started, and where they go back to.)`;
    case 'songs1': return 'Say the words out loud while it sings. Count the notes, too: "CHEESE-bur-ger" is three, twice over. The strip of paper shows every note: long ones are wide, high ones are high.';
    case 'songs2': return `One of them is easy: the ${SONGS[g.songs[0]].name.toLowerCase()} is in carrier ${1}.`;
    case 'songs3': return `From carrier 1 to carrier 5: ${list(g.songs.map((s) => SONGS[s].name.toLowerCase()))}.`;
    case 'violet1': return 'She only moves when nobody close by is facing her, and always away from the closest person. So decide where you want her to go, stand on the OTHER side of her, and turn your back.';
    case 'violet2': return 'Where the lanes fork, one of you stands in the wrong one and the other one does the pushing. You can stand outside the bales, too: she only cares how close you are. Her bell stops when she stops.';
    case 'violet3': return 'Get her to the middle of the yard first, then one of you stands on the south-west side of her while the other blocks the way back west. Short looks are best: two steps, look, two steps, look.';
    case 'pigeons1': return 'Leave the winner at the feeder and bring the next one. Every answer is written in the field guide for you.';
    case 'pigeons2': return `You don't need to try every pair. If one gives way to the second, and the second to the third, then the first gives way to the third as well. The boss is ${PIGEONS[g.order[0]].name}.`;
    case 'pigeons3': return `Top rung to bottom: ${list(g.order.map((i) => PIGEONS[i].name))}.`;
    case 'wing1': return 'One of you at the chart, one of you at the drawers. Start with length: it rules out most of them. Then read off where the bands are on the feather to the left of the gap and the one to the right. The missing one is halfway between.';
    case 'wing2': return `Gap ${g.wing.gaps[0] + 1} wants a feather ${LENGTHS[g.wing.gaps[0]]} inches long, with bands at ${list(bandsOf(g.wing, g.wing.gaps[0]).map((v) => String(v)))}. And check the narrow edge: it's on the left.`;
    case 'wing3': return `Gap ${list(g.wing.gaps.map((k, i) => `${k + 1}: drawer ${g.wing.drawers.findIndex((f) => f.fits === i) + 1}`))}.`;
    case 'hoops1': return 'Look which fan is running. The one of you who whistles stands on THAT side of the hoop, and the one with Duchess stands on the other. Then make the line go through the middle: when you both have your gloves up, you can see it as a row of dots.';
    case 'hoops2': return 'The line is straight, so height matters. Two people on the ground make a line at chest height. One on a deck and one on the ground make a slope, and it\'s highest near the deck. For the hoop near the ground, both of you crouch (C).';
    case 'hoops3': { const h = p.hoops < HOOPS_WANTED ? g.hoops[p.hoops] : 0; return ['The orange one hangs at chest height: both of you on the ground, one well north of it and one well south.', 'The yellow one hangs higher. One of you goes up on the middle deck (against the west side), the other stands on the ground over by the south-east corner.', 'The blue one is down low: one of you north of it and one south, both on the ground, and both of you crouching (hold C).', 'The green one is way up at the north end: one of you on the high deck, the other one across from it on the low deck, both close to the end wall.', 'The purple one hangs crooked. One of you goes up on the middle deck, the other stands on the ground to the north-east of the hoop, about as far from it as the deck is.', 'The pink one hangs along the west side: one of you up on the high deck, the other on the ground below, south of the hoop, close to the wire.'][h]; }
    case 'leaving1': return 'Everybody is still indoors, where you left them this morning (the board says where). Open the field guide at "Leaving" and take them one at a time. The place always has the thing in it: water, height, leaves, berries, open sky, dark ground.';
    case 'leaving2': return 'The swifts have to fall before they can fly, and there\'s only one high place with a door in it: go back inside and up the stairs. Bill needs the pond.';
    case 'leaving3': return `${PARTIES.map((q, i) => `${q.name[0].toUpperCase()}${q.name.slice(1)}: ${SPOTS.find((s) => s.party === i).name}`).join('. ')}.`;
    case 'cranes1': return 'Hold Shift all the way. Start together (somebody count), and look across at each other, not back at the cranes.';
    case 'cranes2': return 'Jump a step BEFORE the water. At a run you clear it easily. If you both jump, you stay level, too.';
    case 'cranes3': return 'Stand level behind the starting post. One presses E, and when it says GO, both hold Shift and W. Jump at each of the three puddles, about two strides before the edge. Don\'t slow down until you\'re past the finish flags.';
  }
  return '';
}

// ---------- Shuffling a new game ----------
export function shuffleGame(rand = Math.random) {
  // two look-alike pairs, and two more from different pairs
  const pairs = shuffle(rand, [[0, 1], [2, 3], [4, 5], [6, 7]]), odd = shuffle(rand, [8, 9, 10, 11, pick(rand, pairs[2]), pick(rand, pairs[3])]).slice(0, 2);
  const browns = shuffle(rand, [...pairs[0], ...pairs[1], ...odd]), boxes = shuffle(rand, browns);
  const songs = shuffle(rand, SONGS.map((_, i) => i)).slice(0, CARRIERS);
  const order = shuffle(rand, PIGEONS.map((_, i) => i));
  let wing;
  do { // (never two the same among the twelve)
    wing = { a: [1.5, 3.5, 5.5, 7.25].map((v) => v + Math.floor(rand() * 3) / 4), s: [0.25, 1, 2, 3.25].map((v) => v + Math.floor(rand() * 3) / 4), gaps: pick(rand, [[1, 4, 7], [2, 5, 8], [1, 5, 8], [2, 4, 7]]) };
    wing.drawers = shuffle(rand, wing.gaps.flatMap((i, k) => [{ ...plume(wing, i), fits: k }, plume(wing, i, 'R', 0, pick(rand, [-0.75, 0.75])), plume(wing, i, 'R', pick(rand, [-1.5, 1.5])), plume(wing, i, 'L')]));
  } while (wing.drawers.some((a, i) => wing.drawers.some((b, j) => j > i && sameFeather(a, b))));
  const hoops = [0, ...shuffle(rand, [1, 2, 3, 4, 5]).slice(0, HOOPS_WANTED - 1)];
  const fans = hoops.map((k) => { const n = HOOPS[k].n, s = rand() < 0.5 ? 1 : -1, d = [n[0] * s, n[1] * s]; return FANS.map((f, i) => [f.from[0] * d[0] + f.from[1] * d[1] + rand() * 0.01, i]).sort((a, b) => b[0] - a[0])[0][1]; });
  return { browns, boxes, songs, order, wing, hoops, fans, violet: pick(rand, VIOLET.starts) };
}
