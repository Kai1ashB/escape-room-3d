// Wing It's rules, played through without a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { act, availableHints, createPuzzle, fanOf, gateOpen, info, JAM_MS, onJoin, onLeave, skipTo, spawn, stageOf } from '../client/maps/wing-it/rules.js';
import * as D from '../client/maps/wing-it/data.js';

const rnd = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
function game(seed = 1, n = 2) {
  const room = { players: new Map(), puzzle: createPuzzle(rnd(seed)), startedAt: null }; let now = 1e6;
  for (let i = 0; i < n; i++) { const pl = { id: `p${i}`, slot: i, name: `P${i}` }; pl.position = spawn(room, pl); room.players.set(pl.id, pl); onJoin(room, pl, now); }
  const at = (pos, id = 'p0', yaw = 0, crouching = false) => Object.assign(room.players.get(id), { position: [pos[0], pos[1] + (crouching ? 1 : 1.6), pos[2]], rotationY: yaw, crouching });
  const on = (pos, id) => at([pos[0], pos[1] >= D.LOFT.y ? D.LOFT.y : 0, pos[2]], id); // standing on the floor by it
  return { room, p: room.puzzle, g: room.puzzle.game, at, on, go: (a, q, id = 'p0') => act(room, id, a, q, now), wait: (ms) => { now += ms; }, now: () => now };
}
const good = (r) => { assert.equal(r.ok, true, JSON.stringify(r)); return r; };
const no = (r, reason) => { assert.equal(r.reason, reason, JSON.stringify(r)); return r; };
const range = (n) => Array.from({ length: n }, (_, i) => i);

// Every place you can stand in the flight: [x, floor, z]
const floors = [];
for (let x = -8.4; x <= 8.41; x += 0.7) for (let z = -27.3; z <= -0.6; z += 0.7) { const d = D.DECKS.find((k) => x > k.x0 - 0.35 && x < k.x1 + 0.35 && z > k.z0 - 0.35 && z < k.z1 + 0.35); if (!d) floors.push([x, 0, z]); else if (x > d.x0 + 0.2 && x < d.x1 - 0.2 && z > d.z0 + 0.2 && z < d.z1 - 0.2) floors.push([x, d.y, z]); }
function flightFor(hoop, fan, step = 1) { // two places (and poses) that send her through it, into the wind
  const h = D.HOOPS[hoop], hand = (f, c) => [f[0], f[1] + (c ? D.GLOVE.crouch : D.GLOVE.stand), f[2]], out = [];
  for (const c of [false, true]) for (let i = 0; i < floors.length; i += step) for (let j = 0; j < floors.length; j += step) {
    const a = hand(floors[i], c), b = hand(floors[j], c), d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    if (d < D.GLOVE.min || d > D.GLOVE.max || !D.upwind(fan, a, b) || D.deckInWay(a, b) || !D.passes(h, a, b).through) continue;
    out.push([floors[i], floors[j], c]); if (step === 1 && out.length > 0) return out;
  }
  return out;
}

function herd(t) { // look away, one of you on her far side and the other blocking, until she's home
  const { room, p, at, go, wait } = t; const stands = range(25).map(D.patchAt).concat(D.YARD.zs.map((z) => [3, z]), D.YARD.xs.map((x) => [x, 10.6]));
  const away = (s, v) => Math.atan2(v[0] - s[0], v[1] - s[1]); // your back to her
  for (let turn = 0; turn < 60 && !p.done.violet; turn++) {
    // breadth first over single steps: who stands where so that she ends up at the crate
    const start = p.violet.n, seen = new Map([[start, null]]), q = [start];
    while (q.length && !seen.has(D.CRATE)) { const n = q.shift(), v = D.patchAt(n), clear = stands.filter((s) => Math.hypot(s[0] - v[0], s[1] - v[1]) > 0.9); for (let i = 0; i < clear.length; i++) for (let j = i; j < clear.length; j++) { const m = D.violetNext(n, [clear[i], clear[j]]); if (m !== null && !seen.has(m)) { seen.set(m, [n, clear[i], clear[j]]); q.push(m); } } }
    assert.ok(seen.has(D.CRATE), `stuck on ${start}`);
    let step = seen.get(D.CRATE); while (step[0] !== start) step = seen.get(step[0]);
    const v = D.patchAt(start); at([step[1][0], 0, step[1][1]], 'p0', away(step[1], v)); at([step[2][0], 0, step[2][1]], 'p1', away(step[2], v));
    wait(700); go('tick'); at([step[1][0], 0, step[1][1]], 'p0', away(step[1], v) + Math.PI); go('tick'); // (then somebody looks, and she stops)
  }
  assert.ok(p.done.violet);
}
function solve(t) {
  const { p, g, at, on, go, wait } = t;
  g.boxes.forEach((h, b) => { const i = g.browns.indexOf(h); on(D.PERCHES[i]); good(go('take-brown', { i })); on(D.boxAt(b)); good(go('box', { box: b })); }); assert.ok(p.done.browns);
  g.songs.forEach((s, c) => { on(D.carrierAt(c)); good(go('tag', { carrier: c, song: s })); }); good(go('roll-call')); assert.ok(p.done.songs);
  g.order.forEach((i, k) => { on(D.cubbyAt(i)); good(go('take-pigeon', { i })); on(D.rungAt(k)); good(go('rung', { rung: k })); }); assert.ok(p.done.pigeons);
  herd(t); assert.ok(gateOpen(p)); assert.equal(stageOf(p), 'wing');
  range(3).forEach((k) => { on(D.CABINET); good(go('take-feather', { drawer: g.wing.drawers.findIndex((f) => f.fits === k) })); on(D.CHART); good(go('fit', { gap: k })); }); assert.ok(p.done.wing);
  on(D.PERCH); good(go('hawk-up')); let has = 'p0';
  while (!p.done.hoops) { const [a, b, c] = flightFor(g.hoops[p.hoops], fanOf(p))[0], other = has === 'p0' ? 'p1' : 'p0'; at(a, has, 0, c); at(b, other, 0, c); assert.notEqual(good(go('whistle', {}, other)).hoop, null); has = other; wait(3000); }
  assert.equal(stageOf(p), 'leaving'); on([0, 0, 20]); // (she flies home by herself: nobody's glove is full)
  D.PARTIES.forEach((_, i) => { on(D.partyAt(i)); good(go('take-party', { party: i })); const s = D.SPOTS.findIndex((q) => q.party === i); on(D.SPOTS[s].at); good(go('let-go', { spot: s })); }); assert.equal(stageOf(p), 'cranes');
  at([-2, 0, 20], 'p0'); at([2, 0, 20], 'p1'); good(go('ready')); wait(3000);
  for (let z = 20; !p.won; z += 1) { at([-2, 0, z], 'p0'); at([2, 0, z - 0.5], 'p1'); wait(200); go('tick'); assert.ok(z < 70); }
  assert.ok(t.room.escapedAt);
}

test('exactly two players, and nothing starts before the second', () => {
  assert.deepEqual([info.minPlayers, info.maxPlayers, info.difficulty, info.minutes], [2, 2, 7, 50]);
  const t = game(1, 1); t.on(D.PERCHES[0]); no(t.go('take-brown', { i: 0 }), 'need-two'); assert.equal(t.room.startedAt, null);
});

test('a whole game in thirty shuffles', () => { for (let s = 1; s <= 30; s++) solve(game(s * 77)); });

test('brown jobs: two look-alike pairs every time, and only the wrong ones come back out', () => {
  for (let s = 1; s < 200; s++) { const { g } = game(s); assert.equal(new Set(g.browns).size, 6); assert.deepEqual([...g.browns].sort(), [...g.boxes].sort()); assert.ok([[0, 1], [2, 3], [4, 5], [6, 7]].filter(([a, b]) => g.browns.includes(a) && g.browns.includes(b)).length >= 2); }
  const { p, g, on, go, wait } = game(5), right = g.boxes.map((h) => g.browns.indexOf(h)), swapped = [right[1], right[0], ...right.slice(2)];
  swapped.forEach((i, b) => { on(D.PERCHES[i]); good(go('take-brown', { i })); if (!b) no(go('take-brown', { i: swapped[1] }), 'hands-full'); on(D.boxAt(b)); const r = go('box', { box: b }); if (b < 5) good(r); else no(r, 'browns-wrong'); });
  assert.deepEqual(p.boxes, [null, null, ...right.slice(2)]); on(D.PERCHES[right[0]]); good(go('take-brown', { i: right[0] })); on(D.boxAt(0)); no(go('box', { box: 0 }), 'jammed'); wait(JAM_MS); good(go('box', { box: 0 }));
});

test('the singers: one of each name, five names, and a wrong one costs time without saying which', () => {
  const { p, g, on, go, wait } = game(3); on(D.carrierAt(0)); no(go('roll-call'), 'tags-missing'); good(go('tag', { carrier: 0, song: 4 })); good(go('tag', { carrier: 1, song: 4 })); assert.deepEqual(p.tags.slice(0, 2), [null, 4]);
  p.tags = [...g.songs]; const spare = range(9).find((s) => !g.songs.includes(s)); on(D.carrierAt(2)); good(go('tag', { carrier: 2, song: spare })); const r = no(go('roll-call'), 'songs-wrong'); assert.equal(r.out, undefined); no(go('roll-call'), 'jammed'); wait(JAM_MS); good(go('tag', { carrier: 2, song: g.songs[2] })); good(go('roll-call'));
  const shape = (s) => s.notes.filter((n) => n[1]).map((n) => [n[0].toFixed(2), n[1]]).join(); assert.equal(new Set(D.SONGS.map(shape)).size, D.SONGS.length);
});

test('Violet: still while she\'s faced, away from whoever is closest, and never stuck', () => {
  const { room, p, at, go, wait } = game(2), v = D.patchAt(p.violet.n), n = p.violet.n;
  at([v[0] - 1.6, 0, v[1]], 'p0', -Math.PI / 2); at([v[0], 0, v[1] + 1.6], 'p1', Math.PI); for (let i = 0; i < 5; i++) { wait(700); go('tick'); } assert.equal(p.violet.n, n); // p0 is facing her
  at([v[0] - 1.6, 0, v[1]], 'p0', Math.PI / 2); wait(200); go('tick'); assert.equal(p.violet.n, n); wait(700); assert.equal(go('tick').changed, true); assert.notEqual(p.violet.n, n);
  at([-9, 0, 5], 'p0'); at([-9, 0, 7], 'p1'); const m = p.violet.n; wait(5000); go('tick'); assert.equal(p.violet.n, m); // nobody near enough to mind
  for (const start of range(25)) if (start !== D.CRATE) { const t = game(4); t.p.violet.n = start; herd(t); }
  void room;
});

test('the pecking order: every pair always gives the same answer, and it goes in the book', () => {
  const { p, g, on, go, wait } = game(6), bring = (i, k) => { on(D.cubbyAt(i)); good(go('take-pigeon', { i })); on(D.padAt(k)); return good(go('pad', { pad: k })); };
  bring(g.order[3], 0); const r = bring(g.order[1], 1); assert.deepEqual([r.win, r.lose], [g.order[1], g.order[3]]); assert.deepEqual(p.pads, [null, g.order[1]]); assert.deepEqual(p.pecks, [[g.order[1], g.order[3]]]); bring(g.order[3], 0); assert.equal(p.pecks.length, 1);
  p.pads = [null, null]; const bad = [...g.order]; [bad[4], bad[5]] = [bad[5], bad[4]]; bad.forEach((i, k) => { on(D.cubbyAt(i)); good(go('take-pigeon', { i })); on(D.rungAt(k)); const q = go('rung', { rung: k }); if (k < 5) good(q); else no(q, 'pigeons-wrong'); }); assert.ok(p.rungs.every((v) => v === null)); wait(1);
});

test('feathers: exactly one drawer fits each gap, and the bands never cross', () => {
  for (let s = 1; s < 400; s++) {
    const { wing } = game(s).g; assert.equal(wing.drawers.length, 12); for (let a = 0; a < 12; a++) for (let b = a + 1; b < 12; b++) assert.ok(!D.sameFeather(wing.drawers[a], wing.drawers[b]), `twins ${s}`);
    for (let i = 0; i < D.PLUMES; i++) { const b = D.bandsOf(wing, i); b.forEach((v, k) => { assert.ok(v >= 1 && v < D.LENGTHS[i] - 0.7); if (k) assert.ok(v - b[k - 1] >= 1.25); }); }
    wing.gaps.forEach((i, k) => { const l = D.bandsOf(wing, i - 1), r = D.bandsOf(wing, i + 1), f = wing.drawers.find((q) => q.fits === k); assert.equal(f.len, D.LENGTHS[i]); f.bands.forEach((v, n) => assert.ok(Math.abs(v - (l[n] + r[n]) / 2) <= 0.375)); });
  }
  const { room, p, g, on, go } = game(9); skipTo(room, 'wing'); const f = range(3).map((k) => g.wing.drawers.findIndex((q) => q.fits === k)); [f[1], f[0], f[2]].forEach((d, k) => { on(D.CABINET); good(go('take-feather', { drawer: d })); on(D.CHART); const r = go('fit', { gap: k }); if (k < 2) good(r); else no(r, 'wing-wrong'); }); assert.deepEqual(p.fitted, [null, null, null]);
});

test('hoops: each can be flown from many places in either wind, and she never flies downwind', () => {
  D.HOOPS.forEach((h, i) => { for (const s of [1, -1]) { const fan = D.FANS.map((f, k) => [f.from[0] * h.n[0] * s + f.from[1] * h.n[1] * s, k]).sort((a, b) => b[0] - a[0])[0][1], ways = flightFor(i, fan, 3); assert.ok(ways.length > 12, `hoop ${i} from the ${D.FANS[fan].name}: ${ways.length} ways`); } });
  const { room, p, g, at, on, go, wait } = game(11); skipTo(room, 'hoops'); on(D.PERCH); good(go('hawk-up')); no(go('whistle'), 'you-have-her'); const [a, b] = flightFor(g.hoops[0], fanOf(p))[0];
  at(b, 'p0'); at(a, 'p1'); no(go('whistle', {}, 'p1'), 'downwind'); at(a, 'p0'); at([a[0] + 1, 0, a[2]], 'p1'); no(go('whistle', {}, 'p1'), 'too-close'); at(b, 'p1'); const r = good(go('whistle', {}, 'p1')); assert.equal(r.hoop, 0); assert.equal(p.hawk.on, 'p1'); no(go('whistle', {}, 'p0'), 'flying');
  wait(5000); onLeave(room, 'p1'); assert.equal(p.hawk.on, null);
});

test('departures: the right place only, and the hawk goes last', () => {
  const { room, p, on, go, wait } = game(7); skipTo(room, 'leaving'); on(D.partyAt(5)); good(go('take-party', { party: 5 })); on(D.SPOTS[5].at); no(go('let-go', { spot: 5 }), 'hawk-last'); on(D.SPOTS[0].at); no(go('let-go', { spot: 0 }), 'wrong-spot'); good(go('put-back')); wait(4000);
  on(D.partyAt(3)); good(go('take-party', { party: 3 })); on(D.SPOTS[3].at); good(go('let-go', { spot: 3 })); assert.deepEqual(p.gone, [3]); no(go('take-party', { party: 3 }), 'someone-else');
});

test('the run: together, dry, and quick', () => {
  const { room, p, at, go, wait } = game(8), start = () => { at([-2, 0, 20], 'p0'); at([2, 0, 20], 'p1'); good(go('ready')); wait(3000); }; skipTo(room, 'cranes'); at([0, 0, 40], 'p1'); at([0, 0, 20]); no(go('ready'), 'not-at-start');
  start(); at([-2, 0, 27], 'p0'); go('tick'); assert.equal(p.ran, 'apart'); start(); good(go('splash')); assert.equal(p.ran, 'puddle'); start(); wait(D.RUN.limit * 1000 + 1); go('tick'); assert.equal(p.ran, 'slow'); start(); at([-2, 0, 62], 'p0'); at([2, 0, 61.5], 'p1'); go('tick'); assert.ok(p.won);
});

test('nothing opens early, and nonsense is refused', () => {
  const { on, go } = game(8); on(D.CABINET); no(go('take-feather', { drawer: 0 }), 'not-yet'); on(D.PERCH); no(go('hawk-up'), 'not-yet'); on(D.partyAt(0)); no(go('take-party', { party: 0 }), 'not-yet'); no(go('ready'), 'not-yet');
  for (const [a, q] of [['take-brown', { i: 9 }], ['box', null], ['tag', { carrier: 0, song: 'x' }], ['pad', { pad: -1 }], ['rung', { rung: 1.5 }], ['fit', {}], ['nope', {}], ['read', { note: 'constructor' }], ['pat', { who: 'toString' }], ['hint', { puzzle: 'hoops' }]]) assert.equal(go(a, q).ok, false, a);
});

test('every hint has three levels, in every stage', () => {
  for (const stage of ['barn', 'wing', 'hoops', 'leaving', 'cranes']) for (const s of [12, 13, 14]) { const { room, p } = game(s); assert.ok(skipTo(room, stage)); const ids = availableHints(p); assert.ok(ids.length); for (const id of ids) for (const n of [1, 2, 3]) { const text = D.hintText(p, id, n); assert.ok(text.length > 8 && !/undefined|NaN|null/.test(text), `${id} ${n}: ${text}`); } }
});
