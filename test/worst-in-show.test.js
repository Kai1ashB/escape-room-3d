// Worst in Show's rules, played through without a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { act, availableHints, createPuzzle, info, JAM_MS, onEmote, onJoin, onLeave, skipTo, spawn, stageOf } from '../client/maps/worst-in-show/rules.js';
import * as D from '../client/maps/worst-in-show/data.js';

const rnd = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
function game(seed = 1, n = 3) {
  const room = { players: new Map(), puzzle: createPuzzle(rnd(seed)), startedAt: null }; let now = 1e6;
  for (let i = 0; i < n; i++) { const pl = { id: `p${i}`, slot: i, name: `P${i}` }; pl.position = spawn(room, pl); room.players.set(pl.id, pl); onJoin(room, pl, now); }
  const at = (pos, id = 'p0', y = 0) => { room.players.get(id).position = [pos[0], y + 1.6, pos[2]]; };
  return { room, p: room.puzzle, g: room.puzzle.game, at, go: (a, q, id = 'p0') => act(room, id, a, q, now), emote: (e, id) => onEmote(room, id, e, now), wait: (ms) => { now += ms; }, now: () => now };
}
const good = (r) => { assert.equal(r.ok, true, JSON.stringify(r)); return r; };
const no = (r, reason) => { assert.equal(r.reason, reason, JSON.stringify(r)); return r; };
const range = (n) => Array.from({ length: n }, (_, i) => i);

function solve(t, n = 3) {
  const { room, p, g, at, go, emote, wait } = t;
  at(D.ZIP); D.oddMittens(g.mittens).forEach((m, i) => { for (let k = 0; k < g.mittens[m].n; k++) good(go('zip', { wheel: i })); }); good(go('unzip'));
  at(D.SKEIN.a, 'p1'); at(D.SKEIN.b, 'p2'); at(D.SKEIN.crank); good(go('crank')); while (!p.done.skein) { good(go('dip', { mitt: p.next }, p.next < 2 ? 'p1' : 'p2')); wait(900); good(go('crank')); }
  D.washAnswers(g.wash)[0].forEach((l, h) => { for (const i of l) { at(D.sleeveAt(i)); good(go('load', { sleeve: i })); } at(D.DRUM); good(go('wash', { heat: h })); wait(3100); }); assert.ok(p.done.wash);
  for (const d of g.dead) { at(D.SPARES); good(go('take-bulb')); at(D.bulbAt(d)); good(go('swap-bulb', { bulb: d })); } assert.ok(p.done.bulbs);
  D.runSwaps(g.swap.brought, g.swap.swaps).forEach((thing, who) => { const i = g.swap.wraps.indexOf(thing), w = D.THINGS[thing].weight; range(w).forEach((k) => { at(D.parcelAt(i), `p${k}`); const r = good(go('lift', { parcel: i }, `p${k}`)); assert.equal(Boolean(r.up), k === w - 1); }); at(D.stockingAt(who), `p${w - 1}`); good(go('hang', { stocking: who }, `p${w - 1}`)); }); assert.ok(p.done.swap);
  assert.equal(stageOf(p), 'front'); at(D.CLACKER); D.cellsOf(g.picture).forEach((v, c) => { if (v) good(go('stitch', { cell: c, v: 1 })); }); good(go('clack'));
  at(D.SWEATER); g.taste.best.forEach((v, a) => good(go('trim', { trim: a, v }))); good(go('enter'));
  for (let i = 0; i < n; i++) at([i % 2, 0, -7.6 + i * 0.3], `p${i}`); at(D.CURTAIN); good(go('curtain'));
  while (!p.won) { wait(3300); const c = p.show.call; for (let i = 0; i < n; i++) at([0, 0, D.markOf(c)], `p${i}`); const pose = g.calls[c].pose; for (let i = 0; i < n; i++) { assert.equal(emote(pose, `p${i}`), true); wait(300); } }
  assert.ok(room.escapedAt); assert.equal(stageOf(p), 'won');
}

test('three to seven players, and nothing starts before the third', () => {
  assert.deepEqual([info.minPlayers, info.maxPlayers, info.difficulty, info.minutes], [3, 7, 7.5, 60]);
  const t = game(1, 2); t.at(D.ZIP); no(t.go('zip', { wheel: 0 }), 'need-three'); assert.equal(t.room.startedAt, null);
  const seven = game(1, 7), spots = [...seven.room.players.values()].map((q) => q.position); assert.ok(seven.room.startedAt); assert.ok(spots.every((a, i) => spots.every((b, j) => i === j || Math.hypot(a[0] - b[0], a[2] - b[2]) > 1)));
});

test('a whole game in forty shuffles, with three and with seven', () => { for (let s = 1; s <= 40; s++) solve(game(s * 77, s % 2 ? 3 : 7), s % 2 ? 3 : 7); });

test('mittens: always exactly three odd ones, and five proper pairs', () => {
  for (let s = 1; s < 300; s++) { const { g } = game(s), odd = D.oddMittens(g.mittens); assert.equal(g.mittens.length, 13); assert.equal(odd.length, 3); }
  const { p, g, at, go, wait } = game(5); at(D.ZIP); const n = g.mittens[D.oddMittens(g.mittens)[0]].n; p.zip[0] = (n + 1) % 10;
  no(go('unzip'), 'zip-wrong'); no(go('unzip'), 'jammed'); wait(JAM_MS); no(go('unzip'), 'zip-wrong'); wait(JAM_MS); no(go('unzip'), 'jammed'); // the second one costs double
});

test('the skein takes two at the mitts and one at the crank', () => {
  const { room, p, at, go, wait } = game(3); skipTo(room, 'jobs'); at(D.SKEIN.crank); at(D.SKEIN.a, 'p1'); at(D.SKEIN.b, 'p2');
  no(go('dip', { mitt: 0 }, 'p1'), 'crank-first'); good(go('crank')); const who = () => (p.next < 2 ? 'p1' : 'p2');
  no(go('dip', { mitt: p.next }, p.next < 2 ? 'p2' : 'p1'), 'too-far'); for (let i = 0; i < 4; i++) { good(go('dip', { mitt: p.next }, who())); good(go('crank')); } assert.equal(p.turns, 4);
  good(go('dip', { mitt: p.next }, who())); wait(D.SKEIN.window + 1); no(go('crank'), 'tangle'); assert.equal(p.turns, 0); no(go('crank'), 'jammed'); wait(3000); // too slow
  const bad = p.next < 2 ? 2 : 0; no(go('dip', { mitt: bad }, bad < 2 ? 'p1' : 'p2'), 'tangle');
});

test('the wash: two at a time, each heat once, and the plug puts everything back', () => {
  for (let s = 1; s < 60; s++) { const { g } = game(s), n = D.washAnswers(g.wash).length; assert.ok(n >= 1 && n <= 2); assert.equal(g.wash.filter((w) => w.angora).length, 2); }
  const { room, p, g, at, go, wait } = game(9); skipTo(room, 'jobs'); at(D.DRUM); no(go('wash', { heat: 0 }), 'drum-empty'); no(go('plug'), 'tank-full'); for (const i of [0, 1, 2]) { at(D.sleeveAt(i)); i < 2 ? good(go('load', { sleeve: i })) : no(go('load', { sleeve: i }), 'drum-full'); }
  at(D.DRUM); good(go('wash', { heat: 2 })); assert.equal(p.sizes[0], g.wash[0].size - 3 * (g.wash[0].angora ? 2 : 1)); no(go('wash', { heat: 2 }), 'heat-used'); wait(3000); good(go('plug')); assert.deepEqual(p.sizes, g.wash.map((w) => w.size));
});

test('the bulbs: the lamp tells the truth, the fuse rests after nine, and a good bulb costs time', () => {
  const { room, p, g, at, go, wait } = game(4); skipTo(room, 'jobs'); const clip = (c, b) => { at(D.bulbAt(b)); good(go('clip', { clip: c, bulb: b })); }, test1 = () => { at(D.FUSE); return go('test'); };
  no(test1(), 'two-clips'); for (let b = 0; b < 8; b++) { clip(0, b); clip(1, b); assert.equal(good(test1()).lamp, !g.dead.includes(b)); } clip(1, 15); clip(0, 0); assert.equal(good(test1()).lamp, false); no(test1(), 'jammed'); wait(D.FUSE_MS); good(test1());
  at(D.SPARES); good(go('take-bulb')); const ok = range(16).find((b) => !g.dead.includes(b)); at(D.bulbAt(ok)); no(go('swap-bulb', { bulb: ok }), 'good-bulb'); no(go('swap-bulb', { bulb: ok }), 'jammed');
});

test('the Great Swap: heavy things take three, and a wrong stocking says so without saying which', () => {
  const { room, p, g, at, go, wait } = game(6); skipTo(room, 'jobs'); const ball = g.swap.wraps.indexOf(4); for (const k of ['p0', 'p1', 'p2']) at(D.parcelAt(ball), k);
  assert.equal(good(go('lift', { parcel: ball })).more, 2); assert.equal(good(go('lift', { parcel: ball })).more, 2); good(go('lift', { parcel: ball }, 'p1')); wait(D.LIFT_MS + 1); assert.equal(good(go('lift', { parcel: ball }, 'p2')).more, 2);
  good(go('lift', { parcel: ball }, 'p1')); assert.ok(good(go('lift', { parcel: ball })).up); assert.equal(p.hands.p0.parcel, ball); no(go('lift', { parcel: ball }, 'p1'), 'someone-else'); onLeave(room, 'p0'); assert.deepEqual(p.hands, {});
  const right = D.runSwaps(g.swap.brought, g.swap.swaps).map((t) => g.swap.wraps.indexOf(t)); p.stockings = [null, right[0], ...right.slice(2)]; p.hands.p0 = { parcel: right[1] }; at(D.stockingAt(0)); no(go('hang', { stocking: 0 }), 'swap-wrong'); assert.ok(!p.done.swap);
});

test('the front: every picture follows from its counts alone', () => {
  const lines = (r) => { const out = []; for (let b = 0; b < 512; b++) { const l = range(9).map((i) => (b >> i) & 1); if (D.runs(l).join() === r.join()) out.push(l); } return out; };
  D.PICTURES.forEach((q, k) => { assert.ok(q.rows.length === 9 && q.rows.every((r) => r.length === 9), q.name); const { rows, cols } = D.countsOf(D.cellsOf({ k, flip: false })), R = rows.map(lines); let n = 0; const go = (r, c) => { if (r === 9) { n++; return; } for (const l of R[r]) { const next = c.map((list, i) => list.filter((x) => x[r] === l[i])); if (next.every((x) => x.length)) go(r + 1, next); } }; go(0, cols.map(lines)); assert.equal(n, 1, q.name); });
});

test('the judges: eight old sweaters are enough to know each one\'s two things', () => {
  for (let s = 1; s < 80; s++) { const { taste } = game(s).g; taste.rules.forEach((r, j) => assert.deepEqual(D.fitting(taste.past, j), [r])); assert.ok(taste.rules.every((r) => D.scoreOf(r, taste.best) === 10)); assert.equal(new Set(taste.rules.flat().map((x) => x[0])).size, 5); }
  const { room, p, g, at, go } = game(2); skipTo(room, 'taste'); at(D.SWEATER); p.look = [...g.taste.best]; p.look[2] = (p.look[2] + 1) % 4; no(go('enter'), 'not-bad-enough');
});

test('the runway: everybody, together, on the mark; a wrong pose changes the call; a leaver does not block', () => {
  const { room, p, g, at, go, emote, wait } = game(8, 4); skipTo(room, 'show'); at(D.CURTAIN); no(go('curtain'), 'all-aboard'); for (let i = 0; i < 4; i++) at([0, 0, D.MARKS[0]], `p${i}`); at(D.CURTAIN); good(go('curtain'));
  at([0, 0, D.MARKS[0]]); const pose = () => g.calls[p.show.call].pose; assert.equal(emote(pose(), 'p0'), false); wait(D.PAUSE_MS); const first = pose(); assert.ok(emote(first, 'p0')); assert.ok(emote(first === 'wave' ? 'dance' : 'wave', 'p1')); assert.equal(p.show.says, 'wrong'); assert.notEqual(pose(), first); assert.equal(g.calls[1].j === 2 ? g.calls[1].pose : pose(), pose());
  wait(D.PAUSE_MS); for (const k of ['p0', 'p1', 'p2']) emote(pose(), k); assert.equal(p.show.call, 0); room.players.delete('p3'); onLeave(room, 'p3', null, 1e9); assert.equal(p.show.call, 1);
  p.show.from = 0; at([0, 0, 9]); assert.equal(emote(pose(), 'p0'), false || p.show.says === 'slow');
});

test('nothing opens early, and nonsense is refused', () => {
  const { at, go } = game(8); at(D.DRUM); no(go('wash', { heat: 0 }), 'not-yet'); at(D.CLACKER); no(go('clack'), 'not-yet'); at(D.SWEATER); no(go('enter'), 'not-yet'); at(D.CURTAIN); no(go('curtain'), 'not-yet'); at([0, 0, -17]); no(go('read', { note: 'program' }), 'too-far');
  for (const [a, q] of [['zip', { wheel: 9 }], ['dip', null], ['load', { sleeve: 'x' }], ['clip', { bulb: -1 }], ['lift', { parcel: 1.5 }], ['stitch', { cell: 99, v: 1 }], ['nope', {}], ['read', { note: 'constructor' }], ['hint', { puzzle: 'taste' }]]) assert.equal(go(a, q).ok, false, a);
});

test('every hint has three levels, in every stage', () => {
  for (const stage of ['cloakroom', 'jobs', 'front', 'taste', 'show']) { const { room, p } = game(12); assert.ok(skipTo(room, stage)); const ids = availableHints(p); assert.ok(ids.length); for (const id of ids) for (const n of [1, 2, 3]) { const text = D.hintText(p, id, n); assert.ok(text.length > 8 && !/undefined|NaN|null/.test(text), `${id} ${n}: ${text}`); } }
});
