// Worst in Show (map 21): the places, the shuffling and the words. Pure data and pure functions, shared
// by the rules, the world and the panels. The design is in design/maps/21-worst-in-show.md.
//
// The hall is shaped like a sweater seen from above: hem in the south, body, two sleeves with cuffs, and a
// collar one floor up in the north. +x is east (the right sleeve), +z is south.

export const HALL = { x0: -13, x1: 13, z0: -12, z1: 12 };
export const HEM = { x0: -13, x1: 13, z0: 12.4, z1: 19.4 };
export const SLEEVE = { x0: 13, x1: 33, z0: -11, z1: -3 }; // the right one; the left one is its mirror image
export const CUFF = { x0: 33.4, x1: 41.4, z0: -10.6, z1: -3.4 };
export const COLLAR = { x0: -7, x1: 7, z0: -22, z1: -12.4, y: 3 };
export const STAIRS = { x: 2, z0: -12.4, z1: -9.4, n: 10 }; // up from the hall into the collar
export const RUNWAY = { x: 1.7, z0: -7.4, z1: 4.6, y: 0.3 };
export const WALL_H = 6, WALL_LOW = 2.7; // the walls lose a row at a time, but never what hangs on them
export const wallHeight = (minutes) => WALL_H - (WALL_H - WALL_LOW) * Math.min(1, Math.max(0, minutes / CLOCK.minutes));
export const SPAWN = [-3.2, 0, 17.2];

export const pick = (list, rand) => list[Math.floor(rand() * list.length)];
export const shuffle = (list, rand) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const range = (n) => Array.from({ length: n }, (_, i) => i);

// ---------- 1 · Mittens ----------
export const MITTEN_COLORS = ['#c8283c', '#1f7a5a', '#e0a02c'], MITTEN_COLOR_NAMES = ['red', 'green', 'mustard'];
export const MITTEN_MOTIFS = ['snowflake', 'tree', 'button'];
export const MITTENS = 13;
export const mittenAt = (i) => [11.4 - i * 1.9, 1.65, HEM.z1 - 0.12]; // peg 1 is on your left as you look at the wall
export const ZIP = [3.1, 1.45, 12.5]; // the three number wheels, on the hem's side of the zipper
export const DOOR = { x: 1.7, z: 12.2 };
export function shuffleMittens(rand) {
  const all = shuffle(range(27), rand).map((n) => ({ c: n % 3, m: Math.floor(n / 3) % 3, s: 1 + Math.floor(n / 9) }));
  const pairs = all.slice(0, 5), twin = all[5], base = pick(pairs, rand);
  const stripes = [1, 2, 3].filter((s) => ![...pairs, twin].some((d) => d.c === base.c && d.m === base.m && d.s === s));
  if (!stripes.length) return shuffleMittens(rand);
  const lone = { ...base, s: pick(stripes, rand) }, hand = rand() < 0.5 ? 'L' : 'R';
  const list = [...pairs.flatMap((d) => [{ ...d, h: 'L' }, { ...d, h: 'R' }]), { ...twin, h: hand }, { ...twin, h: hand }, { ...lone, h: rand() < 0.5 ? 'L' : 'R' }];
  return shuffle(list, rand).map((d) => ({ ...d, n: Math.floor(rand() * 10) }));
}
export function oddMittens(list) { // the pegs whose mitten has no partner for the other hand
  const key = (d) => `${d.c}${d.m}${d.s}`;
  return range(list.length).filter((i) => !list.some((d, j) => j !== i && key(d) === key(list[i]) && d.h !== list[i].h));
}

// ---------- 2 · The skein ----------
export const SKEIN = { a: [-30.2, 0, -8.6], b: [-16.4, 0, -8.6], crank: [-23.3, 0, -4.4], turns: 14, window: 3500, drop: 4 };
export const SKEIN_COLORS = ['#c8283c', '#e0a02c', '#2d97a8', '#7d4a9c'], SKEIN_NAMES = ['red', 'mustard', 'teal', 'plum'];
export const mittHook = (i) => { const [x, , z] = i < 2 ? SKEIN.a : SKEIN.b; return [x + (i % 2 ? 0.62 : -0.62), 1.25, z]; }; // four mitts: 0, 1 at the far post, 2, 3 at the near one

// ---------- 3 · The hot wash ----------
export const SLEEVES = [{ name: 'Red', color: '#c8283c' }, { name: 'Mustard', color: '#e0a02c' }, { name: 'Teal', color: '#2d97a8' }, { name: 'Plum', color: '#7d4a9c' }];
export const DRUM = [-39.6, 0, -7], DRUM_HOLDS = 2, HEATS = [1, 2, 3];
export const sleeveAt = (i) => [-39.4 + i * 1.6, 1.5, -10.4];
export const LOADS = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3], [0], [1], [2], [3]];
// What three loads (one per heat) do to the four sizes
export const washed = (wash, loads) => wash.map((s, i) => s.size - loads.reduce((n, l, h) => n + (l.includes(i) ? HEATS[h] * (s.angora ? 2 : 1) : 0), 0));
export function washAnswers(wash) { const out = []; for (const a of LOADS) for (const b of LOADS) for (const c of LOADS) if (washed(wash, [a, b, c]).every((v, i) => v === wash[i].want)) out.push([a, b, c]); return out; }
export function shuffleWash(rand) {
  for (;;) {
    const furry = shuffle(range(4), rand).slice(0, 2), wash = range(4).map((i) => ({ size: 26 + Math.floor(rand() * 9), angora: furry.includes(i), want: 0 }));
    const loads = [0, 1, 2].map(() => pick(LOADS.slice(0, 6), rand)); if (new Set(loads.flat()).size < 4) continue;
    washed(wash, loads).forEach((v, i) => { wash[i].want = v; });
    if (washAnswers(wash).length <= 2) return wash;
  }
}

// ---------- 4 · One dead bulb and they all go out ----------
export const BULBS = 16, FUSE = [14.2, 1.5, -3.25], SPARES = [16.2, 0, -3.8], TESTS = 9, FUSE_MS = 15000;
export const bulbAt = (i) => (i < 8 ? [16.4 + i * 2.15, 2.1, SLEEVE.z0 + 0.16] : [16.4 + (15 - i) * 2.15, 2.1, SLEEVE.z1 - 0.16]); // up one side and back down the other
export const BULB_COLORS = ['#ff4d4d', '#ffd23f', '#4fd1c5', '#ff8fc7', '#7ee081'];
export const live = (dead, a, b) => a !== null && b !== null && !dead.some((d) => d >= Math.min(a, b) && d <= Math.max(a, b));

// ---------- 5 · The Great Swap ----------
export const PEOPLE = ['Ivor', 'Babs', 'Hank', 'Dolores', 'Percy', 'Lou'];
export const THINGS = [
  { id: 'clock', name: 'a cuckoo clock', short: 'cuckoo clock', does: 'ticks', says: 'Tick, tick, tick. It ticks.', weight: 2 },
  { id: 'tambourine', name: 'a tambourine', short: 'tambourine', does: 'jingles', says: 'Jingle! It jingles.', weight: 1 },
  { id: 'pickles', name: 'a gallon of pickles', short: 'pickles', does: 'sloshes', says: 'Slosh, slosh. It sloshes.', weight: 2 },
  { id: 'duck', name: 'a rubber duck', short: 'rubber duck', does: 'squeaks', says: 'Squeak! It squeaks.', weight: 1 },
  { id: 'ball', name: 'a bowling ball', short: 'bowling ball', does: 'goes thud', says: 'It rolls a little, and goes THUD.', weight: 3 },
  { id: 'puzzle', name: 'a jigsaw puzzle', short: 'jigsaw puzzle', does: 'rattles', says: 'A thousand small pieces. It rattles.', weight: 1 },
];
export const WRAPS = ['stripes', 'dots', 'plaid', 'zigzag', 'snow', 'plain gold'];
export const parcelAt = (i) => { const a = [2.35, 3.0, 3.65, 4.3, 4.95, 5.6][i]; return [9.4 + Math.cos(a) * 2.7, 0, 9.2 + Math.sin(a) * 2.7]; };
export const stockingAt = (i) => [CUFF.x0 + 0.95 + i * 1.22, 1.5, CUFF.z0 + 0.14];
export const TREE = [9.4, 0, 9.2];
export const LIFT_MS = 5000;
export function runSwaps(brought, swaps) { // brought[person] = thing; returns who has what at the end
  const has = [...brought], holder = (t) => has.indexOf(t);
  for (const s of swaps) { const who = (e) => (e.p !== undefined ? e.p : e.t !== undefined ? holder(e.t) : brought.indexOf(e.b)), a = who(s[0]), b = who(s[1]); [has[a], has[b]] = [has[b], has[a]]; }
  return has;
}
export function shuffleSwap(rand) {
  for (;;) {
    const brought = shuffle(range(6), rand), swaps = [], has = [...brought], person = () => ({ p: Math.floor(rand() * 6) }), thing = () => ({ t: Math.floor(rand() * 6) }), first = () => ({ b: Math.floor(rand() * 6) });
    const forms = shuffle([() => [person(), person()], () => [thing(), person()], () => [first(), person()], () => [thing(), thing()], () => [first(), thing()]], rand);
    let ok = true;
    for (const f of forms) { const s = f(), before = [...has], after = runSwaps(brought, [...swaps, s]); if (after.join() === before.join()) { ok = false; break; } has.splice(0, 6, ...after); swaps.push(s); }
    if (ok && has.filter((t, i) => t === brought[i]).length <= 1) return { brought, swaps, wraps: shuffle(range(6), rand) }; // wraps[parcel] = what's in it
  }
}
const whoText = (e, cap) => { const s = e.p !== undefined ? PEOPLE[e.p] : e.t !== undefined ? `whoever had the thing that ${THINGS[e.t].does}` : `whoever brought the ${THINGS[e.b].short}`; return cap ? s[0].toUpperCase() + s.slice(1) : s; };
export const swapText = (g) => `WHAT EVERYBODY BROUGHT\n${g.brought.map((t, i) => `${PEOPLE[i]}: ${THINGS[t].name}`).join('\n')}\n\nTHE SWAPS, IN ORDER\n${g.swaps.map((s, i) => `${i + 1}. ${whoText(s[0], true)} swapped with ${whoText(s[1])}.`).join('\n')}`;

// ---------- 6 · The Clacker ----------
export const N = 9;
export const PICTURES = [
  { name: 'a cocoa mug', rows: ['..#..#...', '...#..#..', '..#..#...', '.........', '#######..', '#########', '#######.#', '#########', '.#####...'] },
  { name: 'a mitten', rows: ['...####..', '..######.', '..######.', '#.######.', '########.', '########.', '.#######.', '..#####..', '..#####..'] },
  { name: 'a pine tree', rows: ['....#....', '...###...', '..#####..', '...###...', '..#####..', '.#######.', '#########', '....#....', '...###...'] },
  { name: 'a snowman', rows: ['...###...', '..#####..', '...###...', '..#.#.##.', '..#####..', '...###...', '.#######.', '#########', '.#######.'] },
  { name: 'a moose', rows: ['#.#...#.#', '###...###', '.#######.', '...###...', '..##.##..', '..#####..', '...####..', '...####..', '....##...'] },
  { name: 'a rubber boot', rows: ['.#####...', '.#####...', '..####...', '..####...', '..####...', '..#####..', '.########', '.########', '.##...###'] },
  { name: 'a duck', rows: ['..###....', '.####....', '##.##....', '#####....', '..###...#', '..#######', '.########', '.#######.', '..#####..'] },
];
export const runs = (line) => { const out = []; let n = 0; for (const v of line) { if (v) n++; else if (n) { out.push(n); n = 0; } } if (n) out.push(n); return out.length ? out : [0]; };
export const cellsOf = (g) => PICTURES[g.k].rows.flatMap((r) => (g.flip ? [...r].reverse() : [...r]).map((ch) => (ch === '#' ? 1 : 0)));
export const rowsOf = (cells) => range(N).map((r) => cells.slice(r * N, r * N + N));
export const colsOf = (cells) => range(N).map((c) => range(N).map((r) => cells[r * N + c]));
export const countsOf = (cells) => ({ rows: rowsOf(cells).map(runs), cols: colsOf(cells).map(runs) });
export const knitted = (g, grid) => JSON.stringify(countsOf(cellsOf(g))) === JSON.stringify(countsOf(grid.map((v) => (v === 1 ? 1 : 0))));
export const CLACKER = [-12.2, 0, 4];
export const ROW_CARD = [-36, 1.6, -3.55], COL_CARD = [39.4, 1.6, -3.55];

// ---------- 7 · What the judges can't resist ----------
export const TRIMS = [
  { id: 'colors', name: 'Colors', of: ['red and green', 'orange and pink', 'mustard and purple', 'teal and brown'] },
  { id: 'pattern', name: 'Pattern', of: ['stripes', 'zigzags', 'dots', 'diamonds'] },
  { id: 'neck', name: 'Neck', of: ['turtleneck', 'frilly ruff', 'hood', 'bow tie'] },
  { id: 'edge', name: 'Edge', of: ['pom-poms', 'fringe', 'tinsel', 'tassels'] },
  { id: 'extra', name: 'Extra', of: ['pockets', 'giant buttons', 'elbow hearts', 'a tail'] },
];
export const JUDGES = [{ name: 'Marvella', color: '#e8558f' }, { name: 'Otto', color: '#2d97a8' }, { name: 'Pip', color: '#e0a02c' }];
export const scoreOf = (rule, d) => [1, 5, 10][rule.filter(([a, v]) => d[a] === v).length];
export const RULES2 = (() => { const out = []; for (let a = 0; a < 5; a++) for (let b = a + 1; b < 5; b++) for (let v = 0; v < 4; v++) for (let w = 0; w < 4; w++) out.push([[a, v], [b, w]]); return out; })();
export const fitting = (past, j) => RULES2.filter((r) => past.every((d) => scoreOf(r, d.look) === d.scores[j]));
export function shuffleTaste(rand) {
  for (;;) {
    const best = range(5).map(() => Math.floor(rand() * 4)), o = shuffle(range(5), rand), sets = shuffle([[o[0], o[1]], [o[2], o[3]], [o[4], o[Math.floor(rand() * 4)]]], rand);
    const rules = sets.map((s) => s.sort().map((a) => [a, best[a]]));
    for (let tries = 0; tries < 60; tries++) {
      const past = range(8).map(() => { const look = range(5).map((a) => (rand() < 0.36 ? best[a] : Math.floor(rand() * 4))); return { look, scores: rules.map((r) => scoreOf(r, look)) }; });
      if (new Set(past.map((d) => d.look.join())).size < 8 || past.some((d) => d.scores.every((s) => s === 10))) continue;
      if (rules.every((r, j) => { const f = fitting(past, j); return f.length === 1; })) return { best, rules, past };
    }
  }
}
export const PAST = [['1968', 'Chester Fink'], ['1969', 'Bev Pomfret'], ['1970', 'Chester Fink'], ['1971', 'Bev Pomfret'], ['1972', 'Chester Fink'], ['1973', 'Chester Fink'], ['1974', 'Bev Pomfret'], ['1975', 'Chester Fink']];
export const lookText = (l) => l.map((v, a) => TRIMS[a].of[v]).join(', ');
export const portraitAt = (i) => { const [x, z, ry] = [[-6.86, -15, 1], [-6.86, -18.6, 1], [-4.6, -21.86, 0], [-1.55, -21.86, 0], [1.55, -21.86, 0], [4.6, -21.86, 0], [6.86, -18.6, -1], [6.86, -15, -1]][i]; return { at: [x, COLLAR.y + 1.75, z], ry: ry * Math.PI / 2 }; };
export const SWEATER = [12.8, 0, 3.2]; // where the entry hangs, on the hall's east wall

// ---------- 8 · The runway ----------
export const POSES = {
  wave: ['Say hello to the balcony!', 'DON\'T YOU DARE SAY HELLO!'], dance: ['Shake a leg, darlings!', 'STAND STILL!'], cheer: ['Hooray, hooray, hooray!', 'SIT DOWN AND BE QUIET!'], laugh: ['Somebody just told a joke!', 'NOTHING IS FUNNY!'],
  love: ['Win my heart!', 'I CAN\'T STAND YOU!'], shrug: ['Who knows? Not me!', 'YOU KNOW EXACTLY WHAT!'], thumbs: ['Do you approve?', 'TERRIBLE! AWFUL! NO!'], sleep: ['Bedtime, my lambs!', 'WAKE UP!'],
};
export const POSE_KEY = { wave: 1, dance: 2, cheer: 3, laugh: 4, love: 5, shrug: 6, thumbs: 7, sleep: 8 };
export const CALLS = 6, MARKS = [-6.2, -1.4, 3.4], CALL_MS = 30000, TOGETHER_MS = 9000, PAUSE_MS = 3200;
export const markOf = (call) => MARKS[Math.floor(call / 2)];
export const onMark = (pos, call) => Boolean(pos) && Math.abs(pos[0]) < RUNWAY.x + 0.5 && Math.abs(pos[2] - markOf(call)) < 1.9;
export const CURTAIN = [2.9, 1.2, -8.6];
export function shuffleCalls(rand) {
  const poses = shuffle(Object.keys(POSES), rand), first = rand() < 0.5 ? 0 : 1, who = shuffle([[first, 2, 1 - first, first, 2, 1 - first], [first, 1 - first, 2, 1 - first, first, 2]], rand)[0], out = [];
  who.forEach((j, i) => out.push({ j, pose: j === 2 ? out[i - 1].pose : poses[i] }));
  return out;
}
export const callText = (c) => (c.j === 2 ? 'Ooh, I missed that! Again, for me!' : POSES[c.pose][c.j]);

// ---------- A whole game ----------
export function shuffleGame(rand = Math.random) {
  const dead = shuffle(range(BULBS), rand).slice(0, 2).sort((a, b) => a - b);
  return { mittens: shuffleMittens(rand), wash: shuffleWash(rand), dead: Math.abs(dead[0] - dead[1]) < 3 ? [2, 11] .map((v) => v + Math.floor(rand() * 4)) : dead, swap: shuffleSwap(rand), picture: { k: Math.floor(rand() * PICTURES.length), flip: rand() < 0.5 }, taste: shuffleTaste(rand), calls: shuffleCalls(rand) };
}

// ---------- Words ----------
export const CLOCK = { start: 20 * 60, minutes: 60 }; // the judging is at nine
export const JOBS = [['skein', 'Wool'], ['wash', 'Sleeves'], ['bulbs', 'Lights'], ['swap', 'Trimmings']];
export const SAY = {
  start: 'The tin can on the wall rattles. Bev: "Hello? Pull the string tight! There. I\'ve come second in the Ugly Sweater Contest nineteen times. Tonight I\'ve got a cold, and I\'ve got you. Judging\'s at nine. First, get out of the cloakroom!"',
  mittens: 'ZZZZZIP! The big zipper runs up to the top, and the whole wall opens down the middle.',
  hall: 'Bev: "That\'s our entry, on the east wall. Well, it\'s most of a sweater. It needs wool, sleeves, lights and trimmings. Four jobs, any order. Off you go!"',
  skein: 'One perfect ball of wool, the size of a beanbag chair.', wash: 'Four sleeves, all the right size. Bev: "Nobody has ever got that machine right the first time. Nobody has to know."', bulbs: 'Sixteen bulbs flicker, think about it, and all come on at once.', swap: 'Six presents, six proud owners. Under the last one is Bev\'s trimmings box. She\'d wrapped it by accident.',
  clacker: 'The Clacker wakes up, stretches its needles and hums. Bev: "Now the front! The row counts are in the left cuff and the column counts are in the right cuff. Too big to carry, so SHOUT."',
  front: 'Clackety-clack! The front is done. Over the stage, the big turtleneck rolls down: the collar is open.',
  taste: 'The hall goes quiet. Then somebody says "Oh, no" in a very impressed voice. Bev: "That\'s the one. That\'s the ugliest thing I ever saw. Get in it! All of you!"',
  show: 'The spotlight comes on. One sweater, one neck hole each. The judges sit up.',
  won: 'Ten. Ten. TEN! After nineteen years, team Pomfret is officially WORST IN SHOW!',
  end: 'Bev, down the tin can: "I\'m not crying. It\'s the cold. Oh, you wonderful, hideous people."',
  late: 'Nine o\'clock, and the walls are down to the windowsills. The judges wave from the snow. They\'ve brought blankets, and they don\'t mind a bit.',
  plow: 'Bev: "Did a row of wall just go missing? Oh dear. That\'ll be Mayor Dunn. The loose end\'s caught on the snowplow, and with the radio on you can\'t stop that plow till nine."',
};
export const NOTES = {
  mittens: { title: 'Lost and Found', where: 'the cloakroom', at: [-6.2, 0, 12.9], text: 'LOST AND FOUND\n\nThirteen mittens. Ten of them make five proper pairs: same color, same picture, same number of stripes, one for each hand.\n\nThe other three are ODD.\n\nThe zipper opens to the numbers on the three odd ones, from peg 1 along to peg 13.\n\nP.S. Two left mittens are not a pair. Ask Hank.' },
  entry: { title: 'Bev\'s entry form', where: 'the hall, by the sweater', at: [11.9, 0, -1.9], text: 'ENTRY No. 20 · GROUP SWEATER\nTeam: Bev Pomfret, and whoever I can get.\n\nStill to do:\n· WOOL: wind the skein (left sleeve). Takes three.\n· SLEEVES: shrink them to size (left cuff). The sizes I need are pinned to the sweater.\n· LIGHTS: find the dead bulbs (right sleeve).\n· TRIMMINGS: they\'re under a present. Sort out the Great Swap (tree, and right cuff).\n\nThen knit the front on the Clacker, go up in the collar and find out what the judges like, and make this sweater EXACTLY that bad.' },
  skein: { title: 'How to wind a skein', where: 'the left sleeve', at: [-20.4, 0, -3.6], text: 'HOW TO WIND A SKEIN (takes three)\n\nTwo people stand at the two posts. Each looks after two mitts, and each mitt has its own color.\nOne person works the crank and can see which color comes off next.\n\n1. The winder calls the color.\n2. Whoever has that mitt dips it (E).\n3. The winder turns the crank (E) while it\'s dipped. You\'ve got three seconds or so.\n\nFourteen turns. Dip the wrong mitt, or crank with nothing dipped, and you lose four. Every few turns the wool slips and the colors change mitts. That\'s wool for you.' },
  wash: { title: 'Care label', where: 'the left cuff', at: [-40.7, 0, -4.6], text: 'CARE LABEL · READ ME FIRST\n\nThis machine shrinks things.\n●  shrinks wool by 1\n●●  shrinks wool by 2\n●●●  shrinks wool by 3\nANGORA (the fluffy one) shrinks DOUBLE.\n\nTwo sleeves at a time, never more. One tank of hot water does each heat ONCE: one ●, one ●● and one ●●●, in any order.\n\nThe size each sleeve has to be is pinned to the sweater in the hall. The size it is now is on its tag.\n\nGone wrong? Pull the plug. Everything stretches back, and you start again.' },
  bulbs: { title: 'String lights, 1948', where: 'the right sleeve', at: [17.5, 0, -3.6], text: 'STRING LIGHTS · Sixteen bulbs on one wire. If one is dead, they ALL go out. Tonight TWO are dead.\n\nThe tester has two clips on long leads. Clip RED (E) on one bulb and BLUE (Q) on another. Somebody pulls the chain on the tester box: the lamp lights if every bulb from red to blue is good, those two included.\n\nThe wire runs up one side of the sleeve, round the end, and back down the other, 1 to 16.\n\nNine tests and the fuse needs a rest. When you\'re SURE, fetch a new bulb from the crate and swap it in.' },
  swap: { title: 'The Great Swap', where: 'the right cuff', at: [35.8, 0, -4.1], text: '' },
  program: { title: 'Judges\' program', where: 'the collar', at: [0, 3, -17.2], text: 'TONIGHT\'S JUDGES\n\nEach judge has exactly TWO things they can\'t resist on a sweater. Both of them: 10 points. One of them: 5. Neither: 1. They\'ve never told anyone what they are, but they\'ve never changed their minds either. The last eight entries hang around this room with their scores.\n\nON THE RUNWAY every judge calls for poses, and the WHOLE team strikes the same one, together (keys 1 to 8).\n\nMARVELLA wants just what she says.\nOTTO is contrary. He shouts the opposite of what he wants.\nPIP is always one behind, and wants the last pose over again.' },
};
export const noteText = (k, g) => (k === 'swap' ? `${swapText(g.swap)}\n\nThen we all had cocoa, and the tags fell off. Every present goes in the stocking of whoever had it LAST. (Shake them: Q. Some of them take two or three people to lift.)` : NOTES[k].text);
export const BOOK = [
  { title: 'Tonight', text: 'December 1976, Lower Purl. The whole town knitted this hall, walls and all, and every winter it holds the Ugly Sweater Contest in it.\n\n1. The cloakroom: three odd mittens open the zipper.\n2. Four jobs, any order: WOOL (left sleeve), SLEEVES (left cuff), LIGHTS (right sleeve), TRIMMINGS (the tree, then the right cuff).\n3. The Clacker knits the front (west wall).\n4. The collar, up the steps: work out what the judges like.\n5. Dress the sweater (east wall). Then everybody gets in, and onto the runway.' },
  { title: 'Counts', text: 'HOW TO READ A COUNT CARD\n\nNobody has a picture of the front, only the counts.\n\nA row that says 3 1 has three stitches together, then a gap of at least one, then one more. That\'s all it tells you, not where they start.\n\nThe row counts hang in the left cuff, the column counts in the right cuff. A square is right when its row and its column both agree. Start with the big numbers: a 9 fills its line, and a 7 must fill the middle five.' },
  { title: 'Judges', text: 'Each judge has exactly two things they can\'t resist. Both: 10 points. One: 5. Neither: 1.\n\nA 1 is worth as much as a 10: everything on a sweater that got a 1 is something that judge does NOT care for.\n\nWe need three tens on ONE sweater.' },
  { title: 'Poses', text: 'Keys 1 to 8 (or G to see them all):\n1 wave · 2 dance · 3 cheer · 4 laugh · 5 love · 6 shrug · 7 thumbs up · 8 snooze\n\nEverybody stands on the lit mark and strikes the same pose within a few seconds of each other.' },
];
export const HINTS = [
  { id: 'mittens', name: 'The odd mittens' }, { id: 'skein', name: 'The skein' }, { id: 'wash', name: 'The hot wash' }, { id: 'bulbs', name: 'The dead bulbs' }, { id: 'swap', name: 'The Great Swap' },
  { id: 'front', name: 'The front' }, { id: 'taste', name: 'What the judges like' }, { id: 'show', name: 'The runway' },
];
export function hintText(p, id, n) {
  const g = p.game;
  if (id === 'mittens') { const odd = oddMittens(g.mittens); return ['Pair them off out loud: color, picture, stripes, and which way the thumb points. Two of the odd ones look exactly alike.', `The odd ones hang on pegs ${odd.map((i) => i + 1).join(', ')}.`, `Set the zipper to ${odd.map((i) => g.mittens[i].n).join(' ')}.`][n - 1]; }
  if (id === 'skein') return ['Stand at the posts first, one person each, and let the winder do all the talking: just the color.', 'Don\'t crank until you see the mitt go down. Being slow costs nothing. Only a wrong mitt or an empty crank does.', p.next === null ? 'Take your places and give it one turn.' : `Right now it's ${SKEIN_NAMES[p.mitts[p.next]]}: the ${p.next < 2 ? 'far' : 'near'} post, the mitt on the ${p.next % 2 ? 'right' : 'left'}, seen from the crank.`][n - 1];
  if (id === 'wash') { const w = washAnswers(g.wash)[0]; return ['Work out how much each sleeve has to lose. For angora, halve it. Then make those numbers from 1, 2 and 3.', `They have to lose ${g.wash.map((s, i) => `${SLEEVES[i].name} ${s.size - s.want}${s.angora ? ' (angora)' : ''}`).join(', ')}.`, `${w.map((l, h) => `${'●'.repeat(h + 1)}: ${l.map((i) => SLEEVES[i].name).join(' and ')}`).join('. ')}.`][n - 1]; }
  if (id === 'bulbs') return ['Test half the string, then half of the half that\'s bad. If both halves are bad, there\'s one in each.', `One is between ${Math.max(1, g.dead[0] - 1)} and ${g.dead[0] + 3}.`, `Bulbs ${g.dead.map((v) => v + 1).join(' and ')}.`][n - 1];
  if (id === 'swap') { const has = runSwaps(g.swap.brought, g.swap.swaps); return ['Write six names in a row, put what they brought underneath, and do the swaps one at a time. "Brought" always means the first list.', `At the end, ${PEOPLE[0]} has ${THINGS[has[0]].name} and ${PEOPLE[1]} has ${THINGS[has[1]].name}.`, `${has.map((t, i) => `${PEOPLE[i]}: ${THINGS[t].name}`).join('. ')}.`][n - 1]; }
  if (id === 'front') { const rows = rowsOf(cellsOf(g.picture)); return ['One of you reads out row counts from the left cuff, another reads column counts from the right cuff. Start with the 7s, 8s and 9s.', `It's ${PICTURES[g.picture.k].name}${g.picture.flip ? ', facing the other way than you\'d think' : ''}.`, rows.map((r, i) => `Row ${i + 1}: ${r.map((v) => (v ? '■' : '·')).join('')}`).join('\n')][n - 1]; }
  if (id === 'taste') return ['Take one judge at a time. Everything on a sweater that got a 1 is out. Then look at what the 10s have in common.', `Marvella can't resist ${g.taste.rules[0].map(([a, v]) => TRIMS[a].of[v]).join(' with ')}.`, `${g.taste.best.map((v, a) => `${TRIMS[a].name}: ${TRIMS[a].of[v]}`).join('. ')}.`][n - 1];
  const c = p.show ? g.calls[p.show.call] : g.calls[0];
  return ['Everybody on the lit mark first. Then agree on the number out loud, and press it together.', 'Marvella: what she says. Otto: the opposite. Pip: the same pose you just did.', p.show ? `This one is number ${POSE_KEY[c.pose]}.` : 'Everybody at the top of the runway, then pull the curtain cord.'][n - 1];
}
