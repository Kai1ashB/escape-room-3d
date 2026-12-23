// Slug Crossing's rules (client/maps/slug-crossing/rules.js): every job, in many shuffled games.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../client/maps/slug-crossing/data.js';
import { act, availableHints, bridgeOpen, createPuzzle, doorOpen, info, JAM_MS, onJoin, onLeave, planksLeft, skipTo, spawn, stairsOpen } from '../client/maps/slug-crossing/rules.js';

const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
function game(seed = 7, n = 1) {
  const room = { players: new Map(), puzzle: createPuzzle(rng(seed)), startedAt: null, escapedAt: null }; let now = 1000;
  for (let i = 0; i < n; i++) { const pl = { id: `p${i}`, slot: i }; pl.position = spawn(room, pl); room.players.set(pl.id, pl); onJoin(room, pl, now); }
  const at = (pos, y = 0, id = 'p0') => { room.players.get(id).position = [pos[0], (y || D.groundAt(pos[0], pos[2])) + 1.6, pos[2]]; };
  const go = (action, payload, id = 'p0') => act(room, id, action, payload, now);
  return { room, p: room.puzzle, g: room.puzzle.game, at, go, wait: (ms) => { now += ms; } };
}
const good = (r) => { assert.equal(r.ok, true, JSON.stringify(r)); return r; };
const no = (r, reason) => assert.equal(r.reason, reason);

test('one player can start, and up to eight stand apart on solid ground', () => {
  assert.deepEqual([info.minPlayers, info.maxPlayers, info.difficulty, info.minutes], [1, 5, 6.5, 45]);
  const { room } = game(3, 8), all = [...room.players.values()].map((q) => q.position);
  assert.ok(room.startedAt);
  all.forEach((a, i) => { assert.ok(Math.abs(a[1] - 1.6 - D.groundAt(a[0], a[2])) < 1e-9); all.slice(i + 1).forEach((b) => assert.ok(Math.hypot(a[0] - b[0], a[2] - b[2]) > 0.85)); });
});

test('a whole game, alone, in forty shuffles', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const { room, p, g, at, go, wait } = game(seed);
    at(D.KIOSK); good(go('strips', { set: [0, 1, 2, 3].map((i) => g.strips.indexOf(i)) }));
    D.POSTS.forEach((post, i) => { at(post.at); g.posts[i].forEach((a, k) => { while (p.posts[i][k] !== D.dirTo(i, a.spot).dir) good(go('arm', { post: i, arm: k })); }); });
    assert.ok(bridgeOpen(p));
    at(D.REGISTER); good(go('log', { order: g.mud.lines.map((l) => l.who) }));
    at(D.CORES); good(go('years', { years: g.cores.map((c) => c[1]) }));
    g.beds.forEach((k, bed) => { at(D.rackAt(g.names[k])); good(go('take-sign', { sign: g.names[k] })); at(D.bedAt(bed)); good(go('plant-sign', { bed })); });
    D.plankAnswers(g.joists, g.piles)[0].forEach((lane, k) => lane.forEach((size) => { at(D.PLANK_PILE); good(go('take-plank', { size })); at([D.WALK.x + D.laneLength(p.lanes[k]), 0, D.WALK.z], D.WALK.y); good(go('lay-plank', { lane: k })); }));
    assert.ok(doorOpen(p), JSON.stringify(p.done));
    g.loops.forEach((l, i) => { if (!D.LOOPS[l.k].knotted) { at(D.ropeAt(i)); good(go('mark', { loop: i })); } }); good(go('pull'));
    for (const s of D.slugAnswers(g.gravel)[0]) { at([D.SAUCERS[s][0], 0, D.SAUCERS[s][1]]); good(go('plate', { saucer: s })); }
    at([D.CLEARING.x1 - 1, 0, D.CLEARING.z1]); good(go('breakfast')); assert.ok(p.slug.ms < 20000); wait(p.slug.ms); go('tick');
    assert.ok(stairsOpen(p));
    at(D.TOP_LOCK, D.DECK_Y); g.tops.forEach((k, i) => { while (D.MARKS[p.wheels[i]] !== k) good(go('wheel', { wheel: i })); }); good(go('try-gate'));
    at(D.BANNER_ROPE, D.DECK_Y); good(go('banner')); assert.ok(p.won && room.escapedAt);
    no(go('banner'), 'finished');
  }
});

test('the land: hills where the map says, and a creek below its banks', () => {
  const top = (x, z) => D.groundAt(x, z);
  assert.ok(top(...D.HILLS.sugarloaf) > top(...D.HILLS.broadback) + 1.5 && top(...D.SPOT.saddle.at) < top(...D.HILLS.broadback) - 0.8);
  assert.ok(top(...D.HILLS.dish) < 1 && top(...D.HILLS.flat) === D.BASE);
  for (let z = -33; z <= 33; z++) { assert.ok(top(D.creekX(z), z) < D.CREEK.water); assert.ok(top(D.creekX(z) + 2.2, z) > 2, `east bank at ${z}`); }
  for (let x = -47; x <= 49; x += 0.5) for (let z = -33; z <= 33; z += 0.5) assert.ok(top(x, z) >= 0.15);
  assert.ok(D.TOPS.every((t, i) => !i || t.at[2] > D.TOPS[i - 1].at[2]));
});

test('every signpost can take three places, each one plainly in one of the eight directions', () => {
  for (const list of D.POINTABLE) assert.ok(list.length >= 4);
  for (let s = 1; s < 60; s++) for (const [i, arms] of createPuzzle(rng(s)).game.posts.entries()) for (const a of arms) assert.notEqual(a.dir, D.dirTo(i, a.spot).dir);
});

test('strips: five drawings that can be told apart, wrong ones cost ten seconds', () => {
  for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) assert.ok(Math.max(...D.STRIPS[i].map((v, k) => Math.abs(v - D.STRIPS[j][k]))) > 1, `${i} ${j}`);
  const { p, g, at, go, wait } = game(5), right = [0, 1, 2, 3].map((i) => g.strips.indexOf(i));
  no(go('strips', { set: right }), 'too-far'); at(D.KIOSK); no(go('strips', { set: [0, 0, 1, 2] }), 'bad');
  no(go('strips', { set: [right[1], right[0], right[2], right[3]] }), 'strips-wrong'); no(go('strips', { set: right }), 'jammed'); wait(JAM_MS); good(go('strips', { set: right })); assert.ok(p.done.board);
});

test('the mud: each visitor crosses the next, so the order can be worked out', () => {
  for (let s = 1; s < 80; s++) {
    const { lines } = createPuzzle(rng(s)).game.mud; assert.equal(new Set(lines.map((l) => l.who)).size, 6);
    for (let i = 0; i < 5; i++) { const [a, b, c, d] = lines[i].line, [e, f, h, k] = lines[i + 1].line, den = (a - c) * (f - k) - (b - d) * (e - h), t = ((a - e) * (f - k) - (b - f) * (e - h)) / den, u = -((a - c) * (b - f) - (b - d) * (a - e)) / den; assert.ok(t > 0 && t < 1 && u > 0 && u < 1); assert.ok(lines[i].meets.some((m) => Math.abs(m - t) < 0.002)); }
  }
});

test('the rings: every core fits in exactly one place', () => {
  for (let s = 1; s < 80; s++) {
    const { rings, cores } = createPuzzle(rng(s)).game, w = (a, b) => rings.slice(a - D.YEARS.from, b - D.YEARS.from + 1);
    cores.forEach((c, i) => { const [a, b] = i < 2 ? D.LOG_YEARS : cores[1], mine = w(...c), fits = []; for (let y = a - mine.length + 12; y <= b - 11; y++) { let n = 0, same = 0; mine.forEach((v, k) => { if (y + k >= a && y + k <= b) { n++; same += v === rings[y + k - D.YEARS.from]; } }); if (n >= 12 && same / n > 0.8) fits.push(y); } assert.deepEqual(fits, [c[0]]); assert.ok(c[1] <= D.YEARS.to); });
    assert.ok(cores[2][0] > D.LOG_YEARS[1], 'core 3 never met the giant');
  }
});

test('planks: refusals say why, and a lifted plank comes back to hand', () => {
  const { p, g, at, go } = game(9, 2); no(go('take-plank', { size: 2 }), 'not-yet'); p.done.board = p.done.posts = true;
  const size = D.plankAnswers(g.joists, g.piles)[0][0][0]; at(D.PLANK_PILE); const n = planksLeft(p, size); good(go('take-plank', { size })); assert.equal(planksLeft(p, size), n - 1); no(go('take-plank', { size }), 'hands-full');
  at([D.WALK.x, 0, D.WALK.z]); good(go('lay-plank', { lane: 0 })); at([D.WALK.x + 1, 0, D.WALK.z - 0.4], D.WALK.y, 'p1'); no(go('lift-plank', { lane: 0 }), 'stood-on'); at([D.WALK.x - 1, 0, D.WALK.z], 0, 'p1'); good(go('lift-plank', { lane: 0 })); assert.deepEqual(p.hands.p0, { plank: size });
  onLeave({ puzzle: p }, 'p0'); assert.equal(planksLeft(p, size), n);
  for (let s = 1; s < 60; s++) { const q = createPuzzle(rng(s)).game, k = D.plankAnswers(q.joists, q.piles); assert.ok(k.length >= 1 && k.length <= 4); for (const [a, b] of k) assert.ok(!D.jointsOf(a).some((j) => D.jointsOf(b).includes(j))); }
});

// The number of ways to three-color a knot's strands, as a determinant: 1 for anything that comes undone
function determinant(loop) {
  const cr = D.crossingsOf(loop.kind).map((c, i) => { const s = (c.over === 's') !== loop.flips.includes(i); return s ? { over: c.s, under: c.t } : { over: c.t, under: c.s }; });
  const cuts = cr.map((c) => c.under).sort((a, b) => a - b), n = cuts.length, arc = (t) => { const k = cuts.findIndex((u) => u > t); return k < 0 ? 0 : k; };
  const m = cr.map((c) => { const row = Array(n).fill(0), k = cuts.indexOf(c.under); row[arc(c.over)] += 2; row[k] -= 1; row[(k + 1) % n] -= 1; return row; }).slice(1).map((r) => r.slice(1));
  let det = 1; for (let i = 0; i < m.length; i++) { const p = m.findIndex((r, k) => k >= i && Math.abs(r[i]) > 1e-9); if (p < 0) return 0; if (p !== i) { [m[i], m[p]] = [m[p], m[i]]; det = -det; } det *= m[i][i]; for (let k = i + 1; k < m.length; k++) { const f = m[k][i] / m[i][i]; for (let j = i; j < m.length; j++) m[k][j] -= f * m[i][j]; } } return Math.round(Math.abs(det));
}
test('ropes: the honest knots are knotted, the tangles come undone, and pulling a knot hangs them all up', () => {
  assert.deepEqual(D.LOOPS.map(determinant), [3, 3, 5, 1, 1, 1]); assert.deepEqual(D.LOOPS.map((l) => l.knotted), [true, true, true, false, false, false]);
  const { room, p, g, at, go, wait } = game(4); skipTo(room, 'terrace'); const free = g.loops.findIndex((l) => !D.LOOPS[l.k].knotted), knot = g.loops.findIndex((l) => D.LOOPS[l.k].knotted);
  const free3 = g.loops.map((l, i) => (D.LOOPS[l.k].knotted ? -1 : i)).filter((i) => i >= 0), mark = (i) => { at(D.ropeAt(i)); return go('mark', { loop: i }); };
  good(mark(free)); no(go('pull'), 'three-ribbons'); good(mark(knot)); good(mark(free3[1])); no(mark(free3[2]), 'no-ribbons');
  const r = no(go('pull'), 'real-knot'); assert.deepEqual(p.pulled, []); assert.ok(!('loop' in (r ?? {}))); no(go('pull'), 'jammed'); // (it doesn't say which)
  wait(JAM_MS); no(go('pull'), 'real-knot'); wait(JAM_MS); no(go('pull'), 'jammed'); wait(JAM_MS); // the second wrong answer costs twice as long
  good(mark(knot)); good(mark(free3[2])); good(go('pull')); assert.ok(p.done.ropes); assert.deepEqual([...p.pulled].sort(), free3);
});

test('Gerald: nearest first, never over gravel, and a bad breakfast sends him back to bed', () => {
  assert.ok(D.gravelLayouts().length > 40);
  const { room, p, g, at, go, wait } = game(6); skipTo(room, 'terrace'); const answers = D.slugAnswers(g.gravel).map((a) => a.join()), bad = [0, 1, 2, 3]; assert.ok(!answers.includes(bad.join()));
  at([28, 0, -28]); for (const s of bad) { at([D.SAUCERS[s][0], 0, D.SAUCERS[s][1]]); good(go('plate', { saucer: s })); } at([D.SAUCERS[5][0], 0, D.SAUCERS[5][1]]); no(go('plate', { saucer: 5 }), 'no-mushrooms');
  at([D.CLEARING.x1 - 1, 0, D.CLEARING.z1]); good(go('breakfast')); no(go('breakfast'), 'walking'); wait(p.slug.ms); const r = go('tick'); assert.ok(r.changed && r.slug); assert.deepEqual(p.plates, []); assert.equal(p.done.slug, false);
});

test('nothing opens early, and nonsense is refused', () => {
  const { at, go } = game(8); at(D.TOP_LOCK, D.DECK_Y); no(go('wheel', { wheel: 0 }), 'not-yet'); no(go('banner'), 'not-yet'); at(D.ropeAt(0)); no(go('mark', { loop: 0 }), 'not-yet'); no(go('pull'), 'not-yet'); at(D.CORES); no(go('years', { years: [1950, 1960, 1970] }), 'not-yet');
  for (const [a, q] of [['arm', { post: 9 }], ['strips', { set: 'x' }], ['take-sign', { sign: -1 }], ['mark', null], ['pull', null], ['nope', {}], ['read', { note: 'constructor' }], ['hint', { puzzle: 'tops' }]]) assert.equal(go(a, q).ok, false, a);
});

test('every hint has three levels, in every stage', () => {
  for (const stage of ['trailhead', 'grove', 'terrace', 'canopy', 'banner']) { const { room, p } = game(12); assert.ok(skipTo(room, stage)); const ids = availableHints(p); assert.ok(ids.length); for (const id of ids) for (const n of [1, 2, 3]) { const text = D.hintText(p, id, n); assert.ok(text.length > 8 && !/undefined|NaN/.test(text), `${id} ${n}: ${text}`); } }
});
