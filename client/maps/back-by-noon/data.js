// Back by Noon (map 26): the square, the four years, and everything about time that can be worked out on paper.
// Pure data and logic, no DOM or Three.js: the host, the client and the tests all use it. The story's in
// design/maps/26-back-by-noon.md.
//
// One square stands four times in the world, OFF meters apart along x: 1907 at 0, 1947 at 200, 1987 at 400,
// 2027 at 600. "Local" is a place on the square, whatever the year. x points east, z south.
export const YEARS = [1907, 1947, 1987, 2027], OFF = 200, AGES = [7, 47, 87];
export const eraOf = (x) => Math.max(0, Math.min(3, Math.round(x / OFF)));
export const local = (pos) => [pos[0] - eraOf(pos[0]) * OFF, pos[1], pos[2]];
export const inYear = (e, [x, y, z]) => [x + e * OFF, y, z];

export const seeded = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const pickOf = (rand) => (a) => a[Math.floor(rand() * a.length) % a.length];
const mixed = (rand, a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const between = (rand, a, b) => a + Math.floor(rand() * (b - a + 1));

// ---------- The square ----------
export const FRONT = 17, SHOP = { w: 8, d: 6, h: 3.4 };
// The eight lots, clockwise from the northwest: the front door's middle, and which way it looks (turn)
export const LOTS = [[-8, -17, 0], [8, -17, 0], [17, -8, -1], [17, 8, -1], [8, 17, 2], [-8, 17, 2], [-17, 8, 1], [-17, -8, 1]].map(([x, z, turn]) => ({ x, z, turn, ry: (turn * Math.PI) / 2 }));
const COS = { 0: 1, 1: 0, 2: -1, '-1': 0 }, SIN = { 0: 0, 1: 1, 2: 0, '-1': -1 };
// a point of a shop (x to the right as you come out, z toward the square; inside is negative) on the square
export const shopPoint = (k, x, z) => { const l = LOTS[k], c = COS[l.turn], s = SIN[l.turn]; return [l.x + x * c + z * s, l.z - x * s + z * c]; };
export const inShop = (k, x, z) => { const l = LOTS[k], c = COS[l.turn], s = SIN[l.turn], dx = x - l.x, dz = z - l.z; return [dx * c - dz * s, dx * s + dz * c]; };
export const shopAt = ([x, , z], pad = 0) => LOTS.findIndex((_, k) => { const [a, b] = inShop(k, x, z); return Math.abs(a) < SHOP.w / 2 + pad && b < 0.2 + pad && b > -SHOP.d - pad; });
export const DOORWAY = 1.6;

export const TOWER = { half: 2.1, room: 1.7, door: 0.75, h: 11 };
export const SIGNPOST = [2.7, 1.9]; // 1907's shop signs, from the middle of the shop front
export const PUMP = [-11.4, 11.4], PEAR = [0, -17.3], PRESS = [17.6, 0], ROAD = [0, 18.4], PORCH = [-17.6, 0];
export const WAGON = [0, 19.2], WHEEL = [2.6, 16.6], DOT = [2.4, 15.4], PIP = [[-15.6, -1.4], [-16, 1.2], [-16, 1.2], [-17.2, 0]], RACK = [-16, -2.4], TIMELINE = [-16, 2.6], CASE = [-14.8, 4.4];
export const SPAWN = [[-1.2, 13.6], [0.4, 13.4], [-2.6, 14.2], [-3.6, 13.2], [1.8, 12.8], [3.2, 13.4], [-0.4, 12.4], [-1.9, 12.2]];

// ---------- The arches ----------
// A wall of glass across x (dx to each side of the middle) at one z. Every arch joins the years two by two.
export const ARCH = { half: 1.25, h: 2.75, deep: 0.36 };
export const ARCHES = [{ at: [-11.4, -11.4], to: [1, 0, 3, 2] }, { at: [11.4, -11.4], to: [2, 3, 0, 1] }, { at: [11.4, 11.4], to: [3, 2, 1, 0] }];
export const archTo = (from, to) => ARCHES.findIndex((a) => a.to[from] === to);
export const cardYear = (a) => ARCHES[a].to[3]; // the year on its brass plate, seen from 2027

// ---------- The postcards ----------
export const LAMPS = ['gas lamps', 'glass globes', 'goosenecks'], CORNERS = ['a pump', 'a drinking fountain', 'a phone booth', 'a charging post'];
export const TINTS = [{ id: 'red', name: 'red', hex: '#c8452f' }, { id: 'green', name: 'green', hex: '#3f8a63' }, { id: 'blue', name: 'blue', hex: '#3a6fa8' }, { id: 'yellow', name: 'yellow', hex: '#e0a92e' }];
export const at = (line, year) => { let v = line[0][1]; for (const [y, s] of line) if (y <= year) v = s; return v; };
export const cardOf = (t, year) => [at(t.roof, year), at(t.bench, year), at(t.lamp, year), at(t.corner, year)];
const same = (a, b) => a.every((v, i) => v === b[i]);
const gapOf = (a, b) => a.filter((v, i) => v !== b[i]).length;
function shuffleCards(rand) {
  const pick = pickOf(rand);
  for (;;) {
    // painted over and over: a color each time, never the same twice in a row
    const paint = (cuts) => { const line = [[1907, between(rand, 0, 3)]]; for (const [a, b] of cuts) line.push([between(rand, a, b), pick([0, 1, 2, 3].filter((c) => c !== line.at(-1)[1]))]); return line; };
    const t = {
      roof: paint([[1911, 1926], [1931, 1944], [1951, 1966], [1970, 1984], [1992, 2016]]),
      bench: paint([[1913, 1930], [1936, 1945], [1949, 1962], [1968, 1985], [1990, 2012]]),
      lamp: [[1907, 0], [between(rand, 1912, 1941), 1], [between(rand, 1951, 1983), 2]],
      corner: [[1907, 0], [between(rand, 1910, 1943), 1], [between(rand, 1950, 1984), 2], [between(rand, 1991, 2018), 3]],
    };
    const real = [0, 1, 2].map((e) => cardOf(t, YEARS[e])), others = [];
    if (gapOf(real[0], real[1]) < 2 || gapOf(real[1], real[2]) < 2) continue;
    for (let y = 1908; y < 2027; y++) { const c = cardOf(t, y); if (!real.some((r) => same(r, c)) && !others.some((o) => same(o, c))) others.push(c); }
    const near = (c) => Math.min(...real.map((r) => gapOf(r, c))), close = mixed(rand, others.filter((c) => near(c) === 1)), far = mixed(rand, others.filter((c) => near(c) > 1));
    // each real one needs a lookalike
    if (!real.every((r) => close.some((c) => gapOf(r, c) === 1))) continue;
    const decoys = []; for (const r of real) { const c = close.find((q) => gapOf(r, q) === 1 && !decoys.includes(q)); if (c) decoys.push(c); }
    for (const c of [...close, ...far]) if (decoys.length < 5 && !decoys.includes(c)) decoys.push(c);
    if (decoys.length < 5) continue;
    const cards = mixed(rand, [...real, ...decoys]);
    return { line: t, cards, right: [0, 1, 2].map((e) => cards.findIndex((c) => same(c, real[e]))) }; // right[e]: the card of YEARS[e]
  }
}

// ---------- Where Pip buried it ----------
export const SPOTS = [[0.8, 7.6], [12.8, -7.2], [-7.8, -5.2], [8.2, 11.2], [-11.8, 2.8], [-12.2, -14], [-5.8, 7.8], [6, -8.8], [-2.6, -13.2], [-13.4, 12.4], [9.2, -1], [13.2, 7.4]];
export const MARKS = [['the pump', PUMP], ['the pear wall', PEAR], ['the press shed', PRESS], ['the road', ROAD], ['our porch', PORCH], ['the tower', [0, 0]], ['the northwest arch', [-11.4, -11.4]], ['the northeast arch', [11.4, -11.4]], ['the southeast arch', [11.4, 11.4]]];
const away = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const factHolds = ([a, b], s) => away(s, MARKS[a][1]) < away(s, MARKS[b][1]);
export const spotsFor = (facts) => SPOTS.map((_, i) => i).filter((i) => facts.every((f) => factHolds(f, SPOTS[i])));
function shuffleKey(rand) {
  // Close calls don't count: the right spot fits everything clearly, and every other one is clearly wrong about something
  const pairs = []; for (let a = 0; a < MARKS.length; a++) for (let b = 0; b < MARKS.length; b++) if (a !== b) pairs.push([a, b]);
  const by = ([a, b], s) => away(s, MARKS[b][1]) - away(s, MARKS[a][1]);
  for (let spot = 0, k = 0; ; k++) {
    if (k % 400 === 0) spot = between(rand, 0, SPOTS.length - 1); // (every spot gets its turn; for some it takes longer to find five good facts)
    const good = mixed(rand, pairs.filter((f) => by(f, SPOTS[spot]) > 1.5)).slice(0, 5);
    if (good.length < 5) continue;
    const say = [good.slice(0, 2), good.slice(2, 4), good.slice(4)], fits = (facts, slack) => SPOTS.filter((s) => facts.every((f) => by(f, s) > slack)).length;
    if (fits(good, -0.8) !== 1 || !say.every((s, i) => fits(say.filter((_, j) => j !== i).flat(), 0) > 1)) continue;
    return { spot, say }; // say: Pip at 47, Pip at 87, June
  }
}

// ---------- The eight lots, and what forty years do to them ----------
export const TRADES = [
  { id: 'bakery', hex: '#e8a24a', names: ['Bakery', 'Bake Shop', 'Donuts', 'Sourdough'] },
  { id: 'smithy', hex: '#6d7682', names: ['Smithy', 'Garage', 'Tire Shop', 'Bicycle Repair'] },
  { id: 'paper', hex: '#f1e7cf', names: ['The Noon Reader', 'The Noon Reader', 'The Noon Reader', 'The Noon Reader'] },
  { id: 'nursery', hex: '#5d9b4f', names: ['Nursery', 'Flowers', 'Garden Center', 'House Plants'] },
  { id: 'tailor', hex: '#b1567c', names: ['Tailor', 'Dresses', 'Jeans', 'Alterations'] },
  { id: 'toys', hex: '#3f8fc0', names: ['Toy Maker', 'Toys', 'Video Games', 'Board Games'] },
];
export const TRADE = ['the bakery', 'the smithy', 'the newspaper', 'the nursery', 'the tailor', 'the toy shop'];
export const PAPER = 2, NURSERY = 3, ALIVE = 6;
export const PRESS_LOTS = [2, 3], PEAR_LOTS = [0, 1];
const left = (i) => (i + 7) % 8, right = (i) => (i + 1) % 8;
// Forty years: { lots, why }. why[i] is null (nothing happened), ['foe', trade, neighbor], ['lonely', trade] or ['ad', trade, neighbor]
export function forty(lots, rules) {
  const why = [], out = lots.map((t, i) => {
    why[i] = null;
    if (t < 0) return -1;
    const l = lots[left(i)], r = lots[right(i)], foe = rules.foe[t], ad = rules.ad[t];
    if (l === foe || r === foe) { why[i] = ['foe', t, foe]; return -1; }
    if (l < 0 && r < 0) { why[i] = ['lonely', t]; return -1; }
    if (l === ad || r === ad) { why[i] = ['ad', t, ad]; return ad; }
    return t;
  });
  return { lots: out, why };
}
export function history(lots, rules) {
  const years = [lots], why = [null];
  for (let e = 1; e < 4; e++) { const n = forty(years[e - 1], rules); years.push(n.lots); why.push(n.why); }
  return { years, why };
}
export function waysOf(years) {
  const open = years[3].filter((t) => t >= 0).length, has = (e, t, two) => two.some((i) => years[e][i] === t);
  return {
    open, alive: open >= ALIVE,
    four: years[3].findIndex((t, i) => t >= 0 && new Set(years.map((y) => y[i])).size === 4 && years.every((y) => y[i] >= 0)),
    promise: [0, 1, 2, 3].every((e) => has(e, PAPER, PRESS_LOTS)),
    pear: [1, 2, 3].every((e) => has(e, NURSERY, PEAR_LOTS)),
  };
}
export const WAYS = ['four', 'promise', 'pear'];
export const openWay = (w, k) => w.alive && (k === 'four' ? w.four >= 0 : w[k]);
const step = (r, rules, out) => { const { foe, ad } = rules; for (let i = 0; i < 8; i++) { const t = r[i]; if (t < 0) { out[i] = -1; continue; } const l = r[(i + 7) & 7], q = r[(i + 1) & 7]; out[i] = l === foe[t] || q === foe[t] || (l < 0 && q < 0) ? -1 : l === ad[t] || q === ad[t] ? ad[t] : t; } return out; };
export function* arrangements(signs) {
  const left6 = Array(6).fill(0), a = []; signs.forEach((t) => left6[t]++);
  function* go() { if (a.length === 8) { yield a; return; } for (let t = 0; t < 6; t++) if (left6[t]) { left6[t]--; a.push(t); yield* go(); a.pop(); left6[t]++; } }
  yield* go();
}
// Every way to hang these signs, counted: how many open each way to win, how many leave nothing standing
export function census(signs, rules, keep = null) {
  const n = { all: 0, four: 0, promise: 0, pear: 0, dead: 0 }, b = Array(8), c = Array(8), d = Array(8), chain = (t) => [t, rules.ad[t], rules.ad[rules.ad[t]], rules.ad[rules.ad[rules.ad[t]]]], long = TRADES.map((_, t) => new Set(chain(t)).size === 4);
  for (const a of arrangements(signs)) {
    n.all++; step(a, rules, b); step(b, rules, c); step(c, rules, d);
    let open = 0; for (const t of d) if (t >= 0) open++;
    if (!open) { n.dead++; keep?.dead?.push([...a]); }
    if (open < ALIVE) continue;
    let four = false; for (let i = 0; i < 8; i++) if (long[a[i]] && b[i] === rules.ad[a[i]] && c[i] === rules.ad[b[i]] && d[i] === rules.ad[c[i]]) four = true;
    const promise = [a, b, c, d].every((y) => y[2] === PAPER || y[3] === PAPER), pear = [b, c, d].every((y) => y[0] === NURSERY || y[1] === NURSERY);
    if (four) { n.four++; keep?.four?.push([...a]); } if (promise) { n.promise++; keep?.promise?.push([...a]); } if (pear) { n.pear++; keep?.pear?.push([...a]); }
  }
  return n;
}
function shuffleTown(rand) {
  const T = [0, 1, 2, 3, 4, 5], spread = (avoid) => { for (;;) { const p = mixed(rand, T); if (p.every((x, i) => x !== i && !(avoid && avoid[i] === x))) return p; } };
  for (;;) {
    const foe = spread(), ad = spread(foe), rules = { foe, ad }, signs = [...T, ...mixed(rand, T).slice(0, 2)], keep = { dead: [] };
    if (!T.some((t) => new Set([t, ad[t], ad[ad[t]], ad[ad[ad[t]]]]).size === 4)) continue;
    const n = census(signs, rules, keep), part = (k) => (100 * n[k]) / n.all;
    if (n.dead < 100 || WAYS.some((k) => part(k) < 0.3 || part(k) > 4)) continue;
    // the town as it always was: dead by 2027, but not all at once
    const slow = keep.dead.filter((a) => history(a, rules).years[2].filter((t) => t >= 0).length >= 2), pool = slow.length ? slow : keep.dead;
    const habits = shuffleHabits(rand, rules);
    if (!habits) continue;
    return { rules, signs, start: pool[between(rand, 0, pool.length - 1)], share: n, habits };
  }
}

// ---------- The Four Lives: hiding something for a hundred and twenty years ----------
export const PLACES = [
  { id: 'stove', name: 'the stovepipe', at: [-3.05, -5.1] }, { id: 'attic', name: 'the attic', at: [2.9, -4.9] }, { id: 'floor', name: 'under the loose floorboard', at: [2.2, -1.5] },
  { id: 'wall', name: 'behind the wall panel', at: [3.6, -3.1] }, { id: 'cellar', name: 'the cellar', at: [-2.5, -1.6] },
];
export const COUNTER = [0, -3.3], KEEPER = [0, -4.5];
// habits[trade] = { toss: a place, from, to }: what a new owner of that trade does on moving in.
// keeps: the place each keepsake was hidden in (1907, 1947, 1987), or null. Where is it now, year by year? null: gone, undefined: not yet
export function keepsakes(chain, habits, keeps) {
  const years = [0, 1, 2, 3].map(() => [undefined, undefined, undefined]);
  for (let e = 0; e < 4; e++) for (let k = 0; k < 3; k++) if (e === k) years[e][k] = keeps[k] ?? undefined;
  for (let e = 1; e < 4; e++) {
    const h = habits[chain[e]], was = years[e - 1], now = years[e];
    for (let k = 0; k < Math.min(3, e); k++) now[k] = was[k] === undefined || was[k] === null ? was[k] : was[k] === h.toss ? null : was[k] === h.from ? h.to : was[k];
    // room for one thing in each place: what gets moved on top of something goes out with the trash
    for (let k = 0; k < Math.min(3, e); k++) if (was[k] === h.from && now[k] === h.to && was.some((q, j) => j !== k && j < e && q === h.to)) now[k] = null;
    // and what's hidden that year only fits where nothing is
    if (e < 3 && now[e] !== undefined && now.some((q, j) => j < e && q === now[e])) now[e] = null;
  }
  return years;
}
export const allKept = (chain, habits, keeps) => keeps.every((q) => q !== null) && keepsakes(chain, habits, keeps)[3].every((q) => q !== null && q !== undefined);
export function keepWays(chain, habits) { const out = []; for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) for (let c = 0; c < 5; c++) if (allKept(chain, habits, [a, b, c])) out.push([a, b, c]); return out; }
export const chainOf = (t, ad) => [t, ad[t], ad[ad[t]], ad[ad[ad[t]]]];
function shuffleHabits(rand, { ad }) {
  const chains = [0, 1, 2, 3, 4, 5].map((t) => chainOf(t, ad)).filter((c) => new Set(c).size === 4);
  for (let tries = 0; tries < 4000; tries++) {
    const habits = TRADES.map(() => { const [toss, from, to] = mixed(rand, [0, 1, 2, 3, 4]); return { toss, from, to }; });
    if (chains.every((c) => { const n = keepWays(c, habits).length; return n >= 1 && n <= 4; })) return habits;
  }
  return null;
}
export const KEEPSAKES = ['a wooden bread peel', 'a lucky horseshoe', 'the very first front page', 'a tin of pear seeds', 'a pair of golden scissors', 'a wind-up duck'];

// ---------- The keeper's path ----------
export const CELL = 1.4, SIDE = 9, LETTERS = 'ABCDEFGHI', DOOR = 6 * SIDE + 4; // the plot in front of the tower door: E7
export const cellMid = (c) => [((c % SIDE) - 4) * CELL, (Math.floor(c / SIDE) - 4) * CELL];
export const cellAt = (x, z) => { const i = Math.round(x / CELL) + 4, j = Math.round(z / CELL) + 4; return i < 0 || j < 0 || i >= SIDE || j >= SIDE ? -1 : j * SIDE + i; };
export const cellName = (c) => `${LETTERS[c % SIDE]}${Math.floor(c / SIDE) + 1}`;
export const isTower = (c) => { const i = c % SIDE, j = Math.floor(c / SIDE); return i >= 3 && i <= 5 && j >= 3 && j <= 5; };
export const isEdge = (c) => { const i = c % SIDE, j = Math.floor(c / SIDE); return i === 0 || j === 0 || i === SIDE - 1 || j === SIDE - 1; };
export const beside = (a, b) => { const di = Math.abs((a % SIDE) - (b % SIDE)), dj = Math.abs(Math.floor(a / SIDE) - Math.floor(b / SIDE)); return di + dj === 1; };
const AROUND = Array.from({ length: SIDE * SIDE }, (_, c) => [c - SIDE, c + SIDE, c - 1, c + 1].filter((d) => d >= 0 && d < SIDE * SIDE && beside(c, d) && !isTower(d)));
// The shortest way from the edge of the green to the tower door, around what's in the way (null: there is none)
export function shortest(blocked) {
  const no = new Set(blocked); if (no.has(DOOR)) return null;
  const from = new Map([[DOOR, -1]]), q = [DOOR];
  while (q.length) { const c = q.shift(); if (isEdge(c)) { const way = []; for (let k = c; k !== -1; k = from.get(k)) way.push(k); return way; } for (const d of AROUND[c]) if (!from.has(d) && !no.has(d)) { from.set(d, c); q.push(d); } }
  return null;
}
function shuffleGreen(rand) {
  for (;;) {
    // a winding way out from the door that only meets the edge at its end
    const way = [DOOR], want = between(rand, 13, 16);
    while (way.length < want) { const c = way.at(-1), next = AROUND[c].filter((d) => !way.includes(d) && !AROUND[d].some((q) => q !== c && way.includes(q)) && isEdge(d) === (way.length === want - 1)); if (!next.length) break; way.push(next[Math.floor(rand() * next.length)]); }
    if (way.length !== want) continue;
    const blocked = new Set();
    for (;;) { const s = shortest(blocked); if (!s || s.length >= want) break; const c = pickOf(rand)(s.filter((q) => !way.includes(q))); blocked.add(c); }
    if (blocked.size < 12 || blocked.size > 24) continue;
    // each year has its own, and each year's are needed
    const put = [[], [], []]; mixed(rand, [...blocked]).forEach((c, i) => put[i % 3].push(c));
    const spare = mixed(rand, Array.from({ length: SIDE * SIDE }, (_, c) => c).filter((c) => !isTower(c) && !way.includes(c) && !blocked.has(c)));
    for (let e = 0; e < 3; e++) while (put[e].length < 8 && spare.length) put[e].push(spare.pop());
    if (![0, 1, 2].every((e) => { const s = shortest(put.filter((_, j) => j !== e).flat()); return s && s.length < want; })) continue;
    if (shortest(put.flat())?.length !== want) continue;
    return { things: [[], ...put.map((l) => l.sort((a, b) => a - b))], chalk: want, way: way.reverse() };
  }
}
// A path that was laid (plots in order) in one of the years: how far it goes before something's in the way, from the edge
export const pathOK = (cells, things) => cells.every((c) => !things.includes(c));

// ---------- The Champion Pear ----------
export const TREE = { w: 13, h: 11, arm: 3, fork: 2, grow: 3, cell: 0.6, z: -17.12, y0: 0.25 }, SNIPS = 2;
const TW = TREE.w, tkey = (x, y) => y * TW + x;
export const twig = (k) => [k % TW, Math.floor(k / TW)];
export const twigAt = (k) => [((k % TW) - 6) * TREE.cell, TREE.y0 + Math.floor(k / TW) * TREE.cell]; // x, y on the wall
const SAPLING = { cells: [[tkey(6, 0), -1], [tkey(6, 1), tkey(6, 0)]], tips: [{ x: 6, y: 1, d: 'U', n: TREE.fork - 1 }] };
function sprout(t) {
  const taken = new Set(t.cells.map((c) => c[0])), want = [];
  for (const p of t.tips) {
    const go = (dx, dy, d, n) => want.push({ x: p.x + dx, y: p.y + dy, d, n, from: tkey(p.x, p.y) });
    if (p.d === 'U') { go(0, 1, 'U', (p.n + 1) % TREE.fork); if (p.n === TREE.fork - 1) { go(-1, 0, 'L', 1); go(1, 0, 'R', 1); } } else if (p.n >= TREE.arm) go(0, 1, 'U', 0); else go(p.d === 'L' ? -1 : 1, 0, p.d, p.n + 1);
  }
  const count = new Map(); for (const w of want) count.set(tkey(w.x, w.y), (count.get(tkey(w.x, w.y)) ?? 0) + 1);
  const ok = want.filter((w) => w.x >= 0 && w.x < TW && w.y >= 0 && w.y < TREE.h && !taken.has(tkey(w.x, w.y)) && count.get(tkey(w.x, w.y)) === 1);
  return { cells: [...t.cells, ...ok.map((w) => [tkey(w.x, w.y), w.from])], tips: ok.map(({ x, y, d, n }) => ({ x, y, d, n })) };
}
const growFor = (t, k) => { let q = t; for (let i = 0; i < k; i++) q = sprout(q); return q; };
export const tipKeys = (t) => t.tips.map((p) => tkey(p.x, p.y));
const snip = (t, cuts) => ({ cells: t.cells, tips: t.tips.filter((p) => !cuts.includes(tkey(p.x, p.y))) });
const YOUNG = growFor(SAPLING, 2);
// The pear in all four years: cells are [place, the place it grew from]. tips: its buds that year (before snipping)
export function pears(cuts) { const out = [YOUNG]; for (let e = 0; e < 3; e++) out.push(growFor(snip(out[e], cuts[e] ?? []), TREE.grow)); return out; }
function* prunings() {
  const some = (tips) => { const out = [[]]; for (let i = 0; i < tips.length; i++) { out.push([tips[i]]); for (let j = i + 1; j < tips.length; j++) out.push([tips[i], tips[j]]); } return out; };
  for (const a of some(tipKeys(YOUNG))) { const B = growFor(snip(YOUNG, a), TREE.grow); for (const b of some(tipKeys(B))) { const C = growFor(snip(B, b), TREE.grow); for (const c of some(tipKeys(C))) yield { cuts: [a, b, c], cells: new Set(growFor(snip(C, c), TREE.grow).cells.map((q) => q[0])) }; } }
}
let ALL = null; // (always the same 600-odd trees: worked out once)
export const allPears = () => (ALL ??= [...prunings()]);
// marks: brass stars a branch has to reach. panes: round windows in the wall, and a champion doesn't grow over windows
export const pearFits = (cells, { marks, panes }) => marks.every((m) => cells.has(m)) && !panes.some((m) => cells.has(m));
export const pearWays = (pear) => allPears().filter((q) => pearFits(q.cells, pear));
function shufflePear(rand) {
  const all = allPears(), wild = all[0];
  for (;;) {
    const q = all[between(rand, 0, all.length - 1)], high = [...q.cells].filter((k) => twig(k)[1] >= 3);
    if (q.cuts.flat().length < 3 || high.length < 8) continue;
    const marks = mixed(rand, high).slice(0, 3), apart = (a, b) => { const [x, y] = twig(a), [u, v] = twig(b); return Math.abs(x - u) >= 2 || Math.abs(y - v) >= 4; };
    if (!apart(marks[0], marks[1]) || !apart(marks[0], marks[2]) || !apart(marks[1], marks[2])) continue;
    if (Math.max(...marks.map((m) => twig(m)[1])) < 7) continue;
    const all3 = all.filter((p) => marks.every((m) => p.cells.has(m))), often = new Map(); // where the others that reach them grow, and this one doesn't
    for (const p of all3) for (const k of p.cells) if (!q.cells.has(k) && twig(k)[1] >= 2) often.set(k, (often.get(k) ?? 0) + 1);
    const panes = [...often].filter(([, n]) => n > all3.length * 0.25).map(([k]) => k), two = mixed(rand, panes).slice(0, 2);
    if (two.length < 2 || beside(two[0], two[1]) || pearFits(wild.cells, { marks, panes: two })) continue;
    const n = pearWays({ marks, panes: two }).length;
    if (n < 1 || n > 9) continue;
    return { marks: marks.sort((a, b) => a - b), panes: two.sort((a, b) => a - b), cuts: q.cuts };
  }
}
export const CLIMB = 2; // how far you can reach, in plots of the wall
export const canReach = (cells, from, to) => { const has = (k) => cells.some((c) => c[0] === k); if (!has(to)) return false; const [x, y] = twig(to); if (from === null) return y <= 2; const [u, v] = twig(from); return Math.max(Math.abs(x - u), Math.abs(y - v)) <= CLIMB; };
// where you stand on a branch
export const perchAt = (k) => { const [x, y] = twigAt(k); return [x, y + 0.08, TREE.z + 0.45]; };

// ---------- The Promise: three photographs with you in them ----------
// from: where the camera stands, look: what it looks at, spots: places to stand. (In 1907 the green's an open lawn.)
export const PHOTOS = [
  { from: [9.8, -12.8], look: [0.9, 1.1, -14.2], fov: 58, spots: [[5.5, -14], [6.5, -15.5], [5.5, -11], [4.5, -15.5], [4, -12.5], [2, -11], [2.5, -13.5]] },
  { from: [8.1, 14.3], look: [-0.6, 1.1, 11.9], fov: 58, spots: [[3.5, 13], [4, 15.5], [5, 11], [3, 11], [2, 14], [1, 11], [0.5, 15]] },
  { from: [-2.6, 14.3], look: [3.1, 1.1, 7.3], fov: 58, spots: [[-0.5, 10.5], [1, 11.5], [2.5, 12.5], [-2, 9.5], [-0.5, 8], [1.5, 9.5], [5.5, 10]] },
];
export const POSES = ['wave', 'dance', 'cheer', 'laugh', 'love', 'shrug', 'thumbs', 'sleep'];
export const CAST = 5; // at most this many in one picture
const shufflePhotos = (rand) => PHOTOS.map((p) => ({ spots: mixed(rand, p.spots.map((_, i) => i)).slice(0, CAST), poses: mixed(rand, POSES).slice(0, CAST) }));
// Who's in picture e: everybody but the one who takes it, a different one each time
export function castOf(ids, e) { const n = ids.length, k = Math.min(CAST, Math.max(1, n - 1)); return Array.from({ length: k }, (_, i) => ids[(i + e) % n]); }

// ---------- Noon ----------
export const ROPE = [0, 0], STROKES = 12, STROKE_MS = 2300, FADE = [9000, 9000, 16000]; // how long a noon carries into the next year
export const pullers = (n, e) => (n >= 6 && e < 3 ? 2 : 1);
export const DARK_AT = [1, 5, STROKES]; // at which stroke the first, second and third arch go out

export function shuffleGame(rand = Math.random) {
  return { cards: shuffleCards(rand), key: shuffleKey(rand), town: shuffleTown(rand), green: shuffleGreen(rand), pear: shufflePear(rand), photos: shufflePhotos(rand), out: mixed(rand, [0, 1, 2]) };
}
