// What's different every game in Put It Back: which sign is which word, the grammar, the pictures, the rings, the feather wall, the wedges, the jars, the
// questions, the bridge and the ride. Pure, and unit tested (test/put-it-back.test.js).
import { WORDS, ANIMALS, GRAMMARS, VALUE, numberWord } from './tongue.js';
import { BOARDS } from './racks.js';

export function seeded(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const mix = (r, a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const pick = (r, a) => a[Math.floor(r() * a.length)];
const n = (w, extra) => ({ n: w, ...extra });

// ---------- The pictures ----------
// Nine at the front and nine in the hall. A, B, C and D are the four animals, in a new order every game. No picture has "friend" in it: that's the word
// nobody ever found.
export const FRONT = 9;
export function picturesFor([A, B, C, D]) {
  return [
    // the front
    { s: n('I'), v: 'push', o: n('door') },
    { s: n('I'), v: 'pull', o: n(A) },
    { s: n(A), v: 'pull', o: n('door') },
    { s: n(B), v: 'push', o: n('stone') },
    { s: n(B), v: 'push', o: n(C) },
    { s: n(D), v: 'pull', o: n(C) },
    { s: n('I'), not: true, v: 'pull', o: n('stone') },
    { s: n(C), v: 'walk' },
    { s: n('you'), v: 'push', o: n('door') },
    // the hall
    { s: n('you'), v: 'take', o: n('spoon') },
    { s: n('I'), v: 'give', o: n(A, { c: 'two' }) },
    { s: n(B), v: 'eat', o: n('sand') },
    { s: n(D, { a: 'big' }), v: 'eat', o: n('spoon') },
    { s: n(A, { a: 'small' }), v: 'take', o: n('stone', { c: 'three' }) },
    { s: n('I'), v: 'walk', o: n('door', { a: 'left' }) },
    { s: n('you'), v: 'walk', o: n('door', { a: 'right' }), not: true },
    { s: n(C, { a: 'big' }), v: 'give', o: n('stone', { c: 'one' }) },
    { s: { c: 'five' }, v: 'take', o: { c: 'two' }, is: 'three' }, // five take two is three
  ];
}
export const wordsOf = (x) => [x.s?.c, x.s?.a, x.s?.n, x.not && 'not', x.v, x.o?.c, x.o?.a, x.o?.n, x.is].filter(Boolean);

// ---------- Tiles: on the gallery floor and over the forks on the ride ----------
export const ROWS = 6, COLS = 5;
export const isIt = (t, o) => t.n === o.n && (!o.c || t.c === VALUE[o.c]) && (!['big', 'small'].includes(o.a) || t.big === (o.a === 'big'));
// Which tiles of a row a line allows
export function allowed(row, line) {
  const { o, not } = line;
  let on = row.map((t, i) => (isIt(t, o) ? i : -1)).filter((i) => i >= 0);
  if (o.a === 'left') on = on.slice(0, 1);
  if (o.a === 'right') on = on.slice(-1);
  return not ? row.map((_, i) => i).filter((i) => !on.includes(i)) : on;
}
const tile = (r, n2, more) => ({ n: n2, big: r() < 0.5, c: 1, ...more });
export function rowFor(r, safe, kind) {
  const [X, ...rest] = mix(r, ANIMALS), row = Array.from({ length: COLS }, () => tile(r, pick(r, rest), { c: pick(r, [1, 1, 2, 3]) }));
  const others = mix(r, [0, 1, 2, 3, 4].filter((i) => i !== safe));
  let line;
  if (kind === 'size') { const big = r() < 0.5; row[safe] = tile(r, X, { big }); for (const i of others.slice(0, 2)) row[i] = tile(r, X, { big: !big }); line = { v: 'walk', o: n(X, { a: big ? 'big' : 'small' }) }; }
  if (kind === 'count') { const cs = mix(r, [1, 2, 3]); row[safe] = tile(r, X, { c: cs[0], big: false }); row[others[0]] = tile(r, X, { c: cs[1], big: false }); row[others[1]] = tile(r, X, { c: cs[2], big: false }); row[others[2]] = tile(r, rest[0], { c: cs[0], big: false }); line = { v: 'walk', o: n(X, { c: numberWord(cs[0]) }) }; }
  if (kind === 'side') {
    const left = safe === 0 || (safe < COLS - 1 && r() < 0.5), far = others.filter((i) => (left ? i > safe : i < safe));
    row[safe] = tile(r, X); for (const i of far.slice(0, 2)) row[i] = tile(r, X); line = { v: 'walk', o: n(X, { a: left ? 'left' : 'right' }) };
  }
  if (kind === 'not') { for (const i of others) row[i] = tile(r, X, { c: pick(r, [1, 1, 2, 3]) }); line = { v: 'walk', not: true, o: n(X) }; }
  return { row, line };
}
const KINDS = ['size', 'count', 'side', 'not'];
export function safeWay(r) {
  const safe = [Math.floor(r() * COLS)];
  while (safe.length < ROWS) { const c = safe.at(-1) + pick(r, [-1, 0, 1]); if (c >= 0 && c < COLS) safe.push(c); }
  return new Set(safe).size < 3 ? safeWay(r) : safe;
}
export function floorFor(r, safe) {
  const rows = mix(r, [...KINDS, pick(r, KINDS.slice(0, 3)), pick(r, KINDS)]).map((k, i) => rowFor(r, safe[i], k));
  return { safe, tiles: rows.map((x) => x.row), lines: rows.map((x) => x.line) };
}

// ---------- The feather racks: five shapes that cover every tile but the safe ones, in only one way ----------
export const cell = (row, col) => row * COLS + col;
const norm = (cells) => { const r0 = Math.min(...cells.map((c) => c[0])), c0 = Math.min(...cells.map((c) => c[1])); return cells.map(([a, b]) => [a - r0, b - c0]).sort((x, y) => x[0] - y[0] || x[1] - y[1]); };
export const turned = (shape, k) => { let s = shape; for (let i = 0; i < k; i++) s = s.map(([a, b]) => [b, -a]); return norm(s); };
export const cellsAt = (shape, turn, row, col) => { const c = turned(shape, turn).map(([a, b]) => [a + row, b + col]); return c.every(([a, b]) => a >= 0 && a < ROWS && b >= 0 && b < COLS) ? c.map(([a, b]) => cell(a, b)) : null; };
export function covers(shapes, open, limit = 2) { // every way to lay all the shapes on the open cells
  const lays = shapes.map((s) => { const seen = new Set(), out = []; for (let t = 0; t < 4; t++) { const k = turned(s, t).join(';'); if (seen.has(k)) continue; seen.add(k); for (let a = 0; a < ROWS; a++) for (let b = 0; b < COLS; b++) { const c = cellsAt(s, t, a, b); if (c?.every((x) => open.has(x))) out.push(c); } } return out; });
  const used = new Set(), taken = new Array(shapes.length).fill(false), all = [...open].sort((x, y) => x - y), found = new Set(); let steps = 0;
  const go = (laid) => {
    if (found.size >= limit || ++steps > 60000) return;
    const at = all.find((c) => !used.has(c));
    if (at === undefined) { found.add(laid.map((c) => [...c].sort((x, y) => x - y).join()).sort().join('|')); return; }
    lays.forEach((ls, i) => { if (taken[i]) return; for (const c of ls) if (c.includes(at) && !c.some((x) => used.has(x))) { taken[i] = true; c.forEach((x) => used.add(x)); go([...laid, c]); c.forEach((x) => used.delete(x)); taken[i] = false; } });
  };
  go([]);
  return steps > 60000 ? limit : found.size;
}
const beside = (c) => { const row = Math.floor(c / COLS), col = c % COLS; return [row && c - COLS, row < ROWS - 1 && c + COLS, col && c - 1, col < COLS - 1 && c + 1].filter((x) => x !== false && x !== 0 || (x === 0 && (c === 1 || c === COLS))); };
const SIZES = [5, 5, 5, 5, 4];
export function racksFor(r, safe) {
  const open = new Set(Array.from({ length: ROWS * COLS }, (_, i) => i).filter((i) => safe[Math.floor(i / COLS)] !== i % COLS));
  for (let go = 0; go < 6000; go++) {
    const left = new Set(open), parts = [];
    for (const size of SIZES) { // always from the loneliest cell, so that nothing gets cut off
      if (!left.size) break;
      const lone = [...left].map((c) => [beside(c).filter((x) => left.has(x)).length + r() * 0.5, c]).sort((a, b) => a[0] - b[0])[0][1], part = [lone]; left.delete(lone);
      while (part.length < size) { const next = part.flatMap(beside).filter((x) => left.has(x)); if (!next.length) break; const c = next.map((x) => [beside(x).filter((y) => left.has(y)).length + r() * 2, x]).sort((a, b) => a[0] - b[0])[0][1]; part.push(c); left.delete(c); }
      if (part.length < size) break;
      parts.push(part);
    }
    if (parts.length < SIZES.length || left.size) continue;
    const shapes = parts.map((p) => norm(p.map((c) => [Math.floor(c / COLS), c % COLS])));
    if (covers(shapes, open) !== 1) continue;
    return mix(r, shapes).map((s) => turned(s, Math.floor(r() * 4)));
  }
  return null;
}
// One of the boards worked out beforehand, as it is or seen in a mirror, every rack turned some way
function gallery(r) {
  const b = pick(r, BOARDS), across = r() < 0.5, along = r() < 0.5;
  const safe = (along ? [...b.safe].reverse() : b.safe).map((c) => (across ? COLS - 1 - c : c));
  const racks = mix(r, b.racks).map((s) => turned(norm(s.map(([x, y]) => [along ? -x : x, across ? -y : y])), Math.floor(r() * 4)));
  return { ...floorFor(r, safe), racks };
}
// The way to lay them that leaves the safe tiles free (for tests and for jumping ahead)
export function layRacks(racks, safe) {
  const open = new Set(Array.from({ length: ROWS * COLS }, (_, i) => i).filter((i) => safe[Math.floor(i / COLS)] !== i % COLS)), out = [];
  const go = (i) => { if (i === racks.length) return true; for (let t = 0; t < 4; t++) for (let a = 0; a < ROWS; a++) for (let b = 0; b < COLS; b++) { const c = cellsAt(racks[i], t, a, b); if (!c?.every((x) => open.has(x))) continue; c.forEach((x) => open.delete(x)); out[i] = { t, row: a, col: b }; if (go(i + 1)) return true; c.forEach((x) => open.add(x)); } return false; };
  return go(0) ? out : null;
}

// ---------- Three jars and a bag ----------
export const MOVES = (caps) => { const m = []; caps.forEach((_, i) => { m.push(['fill', i], ['dump', i]); caps.forEach((__, j) => i !== j && m.push(['pour', i, j])); }); return m; };
export function moved(level, caps, [k, i, j]) {
  const l = [...level];
  if (k === 'fill') l[i] = caps[i]; else if (k === 'dump') l[i] = 0; else { const d = Math.min(l[i], caps[j] - l[j]); l[i] -= d; l[j] += d; }
  return l;
}
export function fewest(caps, goal) { // how many moves until some jar holds exactly this much
  const seen = new Set(['0,0,0']); let edge = [[0, 0, 0]];
  for (let d = 0; edge.length; d++) { if (edge.some((l) => l.includes(goal))) return d; edge = edge.flatMap((l) => MOVES(caps).map((m) => moved(l, caps, m))).filter((l) => !seen.has(l.join()) && seen.add(l.join())); }
  return Infinity;
}
// Every number from 1 to 10 the way Orrun writes it
export const sums = (v) => {
  const out = []; if (numberWord(v)) out.push({ s: { c: numberWord(v) } });
  for (const a of Object.keys(VALUE)) for (const b of Object.keys(VALUE)) { if (VALUE[a] + VALUE[b] === v) out.push({ s: { c: a }, v: 'give', o: { c: b } }); if (VALUE[a] - VALUE[b] === v) out.push({ s: { c: a }, v: 'take', o: { c: b } }); }
  return out;
};
export const worth = (x) => VALUE[x.s.c] + (x.v === 'give' ? VALUE[x.o.c] : x.v === 'take' ? -VALUE[x.o.c] : 0);
const JARS = [];
for (let a = 5; a <= 10; a++) for (let b = 3; b < a; b++) for (let c = 2; c < b; c++) for (let t = 1; t <= 8; t++) { if (![a, b, c, t].every((v) => sums(v).length)) continue; const d = fewest([a, b, c], t); if (d >= 5 && d <= 8) JARS.push({ caps: [a, b, c], goal: t }); }
export { JARS };
function jarsFor(r) {
  const { caps, goal } = pick(r, JARS), long = (v) => { const s = sums(v), l = s.filter((x) => x.v); return pick(r, l.length ? l : s); };
  const mixed = mix(r, caps);
  return { caps: mixed, goal, says: mixed.map(long), weighs: long(goal) };
}

// ---------- The bridge ----------
export const DEEP = 8, WIDE = 5;
export function bridgeFor(r) {
  for (;;) {
    const path = [[0, Math.floor(r() * WIDE)]]; let row = 0, col = path[0][1];
    while (row < DEEP - 1) {
      const to = r() < 0.72 ? Math.max(0, Math.min(WIDE - 1, col + pick(r, [-2, -1, 1, 2]))) : col;
      while (col !== to) { col += Math.sign(to - col); path.push([row, col]); }
      row += 1; path.push([row, col]);
    }
    if (path.length >= 14 && path.length <= 18) return path;
  }
}

// ---------- Questions ----------
const ask = (x) => [x.s, x.o].some((t) => t?.n === 'what') || x.what;
export { ask as isQuestion };
function questionsFor(r, pics) {
  const about = mix(r, pics.filter((x) => x.v && x.o?.n && !x.not && x.s.n !== 'you' && x.s.n !== 'I' && x.v !== 'walk'));
  // only if the answer is the only one there is
  const clear = about.filter((x) => about.filter((y) => y.s.n === x.s.n && y.v === x.v).length === 1).slice(0, 2);
  const [a, op, b] = pick(r, [['five', 'take', 'three'], ['one', 'give', 'one'], ['two', 'give', 'one'], ['two', 'give', 'three'], ['three', 'take', 'one'], ['three', 'give', 'two'], ['three', 'take', 'two']]);
  const sum = VALUE[a] + (op === 'give' ? 1 : -1) * VALUE[b], spoon = n('spoon'), me = n('I');
  const us = r() < 0.5
    ? { q: { s: n('you'), v: 'give', o: n('what') }, a: [{ s: me, v: 'give', o: spoon }] }
    : { q: { s: n('you'), v: 'take', o: n('spoon'), what: true }, a: [{ s: me, not: true, v: 'take', o: spoon }, { s: me, v: 'give', o: spoon }] };
  return [
    ...mix(r, [...clear.map((x) => ({ q: { s: x.s, v: x.v, o: n('what') }, a: [{ s: x.s, v: x.v, o: x.o }, { s: n(x.s.n), v: x.v, o: x.o }] })), { q: { s: { c: a }, v: op, o: { c: b }, what: true }, a: [{ s: { c: numberWord(sum) } }] }]),
    us,
  ];
}
function letterFor(r) {
  const animal = pick(r, ANIMALS), lent = pick(r, [n(animal, { c: 'two' }), n(animal, { c: 'three' }), n(animal, { c: 'five' }), n('stone', { a: 'big' }), n('door', { a: 'small' })]);
  const f = n('friend'), I = n('I'), you = n('you'), spoon = n('spoon');
  return {
    lines: [
      { s: f, v: 'take', o: lent }, { s: f, not: true, v: 'give', o: n(lent.n) },
      { s: f, v: 'take', o: spoon }, { s: f, not: true, v: 'give', o: spoon },
      { s: I, v: 'push', o: n('door') }, { s: I, not: true, v: 'eat' },
      { s: you, v: 'walk', o: n('door') }, { s: you, v: 'give', o: spoon },
      { s: you, o: f },
    ],
    asks: [
      { q: { s: f, v: 'take', o: n('what') }, a: [{ s: f, v: 'take', o: lent }, { s: f, v: 'take', o: spoon }] },
      { q: { s: you, o: n('what') }, a: [{ s: I, o: f }] },
    ],
  };
}

// ---------- The ride: what hangs over the two ways at a fork, and what the sign before it says ----------
export const FORKS = 7;
export function forkFor(r, i) {
  const good = r() < 0.5 ? 0 : 1, [X, Y] = mix(r, ANIMALS), kind = i < 2 ? pick(r, ['way', 'animal']) : i < 5 ? pick(r, ['notway', 'size', 'count', 'notanimal']) : pick(r, ['sum', 'notsize', 'notway', 'notcount']);
  const side = (k) => (k ? 'right' : 'left'), plain = () => ({ n: pick(r, [X, Y]), big: r() < 0.5, c: 1 });
  let arms = [plain(), plain()], line;
  const put = (yes, no) => { arms[good] = yes; arms[1 - good] = no; };
  if (kind === 'way') line = { v: 'walk', o: { a: side(good) } };
  if (kind === 'notway') line = { v: 'walk', not: true, o: { a: side(1 - good) } };
  if (kind === 'animal') { put({ n: X, big: r() < 0.5, c: 1 }, { n: Y, big: r() < 0.5, c: 1 }); line = { v: 'walk', o: n(X) }; }
  if (kind === 'notanimal') { put({ n: X, big: r() < 0.5, c: 1 }, { n: Y, big: r() < 0.5, c: 1 }); line = { v: 'walk', not: true, o: n(Y) }; }
  if (kind === 'size' || kind === 'notsize') { const big = r() < 0.5; put({ n: X, big, c: 1 }, { n: X, big: !big, c: 1 }); line = kind === 'size' ? { v: 'walk', o: n(X, { a: big ? 'big' : 'small' }) } : { v: 'walk', not: true, o: n(X, { a: big ? 'small' : 'big' }) }; }
  if (kind === 'count' || kind === 'notcount') { const [c, d] = mix(r, [1, 2, 3]); put({ n: X, big: false, c }, { n: X, big: false, c: d }); line = kind === 'count' ? { v: 'walk', o: n(X, { c: numberWord(c) }) } : { v: 'walk', not: true, o: n(X, { c: numberWord(d) }) }; }
  if (kind === 'sum') { const [c, d] = mix(r, [1, 2, 3]), x = pick(r, sums(c).filter((y) => y.v)); put({ n: X, big: false, c }, { n: X, big: false, c: d }); line = x; }
  return { good, arms, line, kind };
}

// ---------- One game ----------
export const WEDGES = (animals) => animals.slice(0, 3).flatMap((a) => [{ n: a, a: 'big' }, { n: a, a: 'small' }]);
export function shuffleGame(rand = Math.random) {
  const seed = Math.floor(rand() * 2 ** 31), r = seeded(seed);
  const animals = mix(r, ANIMALS), pics = picturesFor(animals), grammar = { ...pick(r, GRAMMARS) };
  const signs = mix(r, WORDS.map((_, i) => i)); // the word WORDS[i] is written with sign number signs[i]
  const ringAt = mix(r, ANIMALS); // which animal is on which ring, from the left
  let rings; do rings = mix(r, ANIMALS).map((a) => ({ n: a, push: r() < 0.5, not: r() < 0.4 })); while (rings.every((x) => x.push === rings[0].push) || !rings.some((x) => x.not) || rings.every((x) => x.not));
  const wedges = WEDGES(mix(r, ANIMALS)), notches = mix(r, wedges).slice(0, 3).map((w) => ({ w: wedges.indexOf(w), side: r() < 0.5 ? 'left' : 'right' }));
  if (notches.every((x) => x.side === notches[0].side)) notches[1].side = notches[1].side === 'left' ? 'right' : 'left';
  return {
    seed, grammar, signs, order: mix(r, WORDS.map((_, i) => i)), animals, pics: pics.map((x, i) => ({ ...x, i })), hang: [...mix(r, [0, 1, 2, 3, 4, 5, 6, 7, 8]), ...mix(r, [9, 10, 11, 12, 13, 14, 15, 16, 17])],
    ringAt, rings, gallery: gallery(r), wedges, notches, jars: jarsFor(r), bridge: bridgeFor(r), questions: questionsFor(r, pics), letter: letterFor(r),
    forks: Array.from({ length: FORKS }, (_, i) => forkFor(r, i)),
  };
}
export const ringLine = (x) => ({ v: x.push === !x.not ? 'push' : 'pull', ...(x.not && { not: true }), o: n(x.n) });
