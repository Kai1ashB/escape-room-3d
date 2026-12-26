import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../client/maps/next-stop-sunrise/rules.js';
import * as D from '../client/maps/next-stop-sunrise/data.js';

const seeded = (n) => { let s = (n * 7919) % 2147483646 + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
function game(n = 1, seed = 1) {
  const room = { players: new Map(), puzzle: R.createPuzzle(seeded(seed)), startedAt: null }; let now = 5000;
  for (let i = 0; i < n; i++) { const p = { id: `p${i}`, name: `P${i}`, slot: i }; p.position = R.spawn(room, p); room.players.set(p.id, p); R.onJoin(room, p, 1000); }
  return { room, p: () => room.puzzle, wait: (ms) => { now += ms; }, at: (id, [x, , z]) => { room.players.get(id).position = [x, 1.6, z]; }, do: (id, a, pay) => R.act(room, id, a, pay, now) };
}
const ok = (r) => { assert.equal(r.ok, true, JSON.stringify(r)); return r; };
const no = (r, why) => { assert.equal(r.ok, false); assert.equal(r.reason, why); return r; };

function play(g, id = 'p0') {
  const p = g.p, G = p().game;
  for (let k = 0; k < 4; k++) { g.at(id, D.dialAt(k)); while (p().dials[k] !== G.marks[k] && !p().done.view) ok(g.do(id, 'dial', { dial: k, dir: -1 })); }
  assert.ok(p().done.view);
  const [want] = D.ordersFor(G.prices, G.bill); for (let i = 0; i < 9; i++) { g.at(id, D.domeAt(i)); ok(g.do(id, 'dome', { dome: i })); const c = Math.floor(G.domes[i] / 3); if (want[c] === G.domes[i] % 3) assert.equal(ok(g.do(id, 'dome', { dome: i })).picked, true); }
  g.at(id, D.BELL); ok(g.do(id, 'bell'));
  const [seat] = D.seatingsFor(G.clues); for (let d = 0; d < 5; d++) { g.at(id, D.RACK); ok(g.do(id, 'take-shoes', { pair: seat[d] })); g.at(id, D.roomAt(d)); ok(g.do(id, 'door', { door: d })); }
  assert.ok(p().done.shoes);
  g.at(id, D.MOSAIC); for (let i = 0; i < 16; i++) while (p().turns[i]) ok(g.do(id, 'turn', { tile: i }));
  assert.ok(p().done.heron);
  const on = D.solutions(G.track)[0]; on.forEach((v, k) => { g.at(id, D.leverAt(k)); if (v) ok(g.do(id, 'lever', { lever: k })); }); g.at(id, D.GO); ok(g.do(id, 'go')); assert.equal(p().run.end, 0);
  g.at(id, D.CORD); no(g.do(id, 'whistle'), 'running'); g.wait(D.RUN); return ok(g.do(id, 'whistle'));
}

test('it can be played alone, and by up to six', () => {
  assert.deepEqual([R.info.minPlayers, R.info.maxPlayers, R.info.difficulty, R.info.look], [1, 6, 5, 'deco']);
  for (let s = 1; s <= 200; s++) { const g = game(1 + (s % 6), s); assert.equal(play(g).won, true); assert.ok(g.room.escapedAt > 5000); }
});

test('every game is fair, and has one answer where it should', () => {
  for (let s = 1; s <= 500; s++) {
    const g = D.shuffleGame(seeded(s));
    assert.equal(new Set(g.marks).size, 4); g.dials.forEach((v, i) => assert.notEqual(v, g.marks[i]));
    assert.deepEqual(D.ordersFor(g.prices, g.bill), [g.pick]); assert.deepEqual([...g.domes].sort(), [0, 1, 2, 3, 4, 5, 6, 7, 8]); g.prices.forEach((l) => assert.equal(new Set(l).size, 3));
    assert.deepEqual(D.seatingsFor(g.clues), [g.seat]); assert.ok(g.clues.length >= 3 && g.clues.length <= 4); assert.equal(g.clues.filter((c) => c[0] === 'is').length, 1);
    assert.ok(g.turns.filter((t) => t).length >= 11);
    const good = D.solutions(g.track); assert.ok(good.length >= 1 && good.length <= 4); assert.ok(!D.arrives(g.track, [false, false, false, false, false])); assert.equal(g.track.snow.length, 3);
  }
  for (const v of [0, 0.42, 0.999]) assert.ok(R.createPuzzle(() => v)); // dice that always fall the same way
});

test('one car after the other', () => {
  const g = game(1, 3);
  g.at('p0', D.BELL); no(g.do('p0', 'bell'), 'not-yet'); g.at('p0', D.CORD); no(g.do('p0', 'whistle'), 'route-first'); g.at('p0', D.MOSAIC); no(g.do('p0', 'turn', { tile: 0 }), 'not-yet');
  R.skipTo(g.room, 'dining'); g.at('p0', D.dialAt(0)); no(g.do('p0', 'dial', { dial: 0 }), 'already-done'); g.at('p0', D.BELL); no(g.do('p0', 'bell'), 'need-three');
  const G = g.p().game; for (let i = 0; i < 9; i++) if (G.domes[i] % 3 === (G.pick[Math.floor(G.domes[i] / 3)] + 1) % 3) { g.at('p0', D.domeAt(i)); ok(g.do('p0', 'dome', { dome: i })); ok(g.do('p0', 'dome', { dome: i })); }
  g.at('p0', D.BELL); const r = no(g.do('p0', 'bell'), 'order-wrong'); assert.equal(r.total, R.total(g.p())); assert.notEqual(r.total, G.bill);
});

test('shoes: trade them at a door, and hear how many are right', () => {
  const g = game(2, 8), p = g.p; R.skipTo(g.room, 'sleeper'); const { seat } = p().game;
  g.at('p0', D.RACK); g.at('p1', D.RACK); ok(g.do('p0', 'take-shoes', { pair: 0 })); no(g.do('p0', 'take-shoes', { pair: 1 }), 'hands-full'); no(g.do('p1', 'take-shoes', { pair: 0 }), 'someone-else'); ok(g.do('p1', 'take-shoes', { pair: 1 }));
  g.at('p0', D.roomAt(3)); g.at('p1', D.roomAt(3)); ok(g.do('p0', 'door', { door: 3 })); ok(g.do('p1', 'door', { door: 3 })); assert.equal(R.holding(p(), 'p1'), 0); assert.equal(p().shoes[1], 3);
  R.onLeave(g.room, 'p1'); assert.equal(p().shoes[0], 'rack'); ok(g.do('p0', 'door', { door: 3 })); ok(g.do('p0', 'put-back')); no(g.do('p0', 'door', { door: 3 }), 'empty-handed');
  const wrong = [seat[1], seat[0], ...seat.slice(2)]; let last; wrong.forEach((q, d) => { g.at('p0', D.RACK); ok(g.do('p0', 'take-shoes', { pair: q })); g.at('p0', D.roomAt(d)); last = ok(g.do('p0', 'door', { door: d })); }); assert.equal(last.right, 3); assert.equal(p().done.shoes, false);
});

test('the map of the tracks: crossings, snow, and a light that takes its time', () => {
  const t = { start: 1, links: [1, 2, 0, 1, 2], ends: [3, 2, 1, 0], snow: [[0, 1]] };
  assert.deepEqual(D.ride(t, [true, true, false, false, false]), { cells: [1, 2, 3, 3, 3, 3], stuck: -1 }); assert.ok(D.arrives(t, [true, true, false, false, false]));
  assert.deepEqual(D.ride({ ...t, snow: [[2, 1]] }, [true, false, false, false, false]), { cells: [1, 2], stuck: 1 });
  const g = game(1, 5); R.skipTo(g.room, 'cab'); g.at('p0', D.GO); ok(g.do('p0', 'go')); assert.equal(g.p().done.route, false); no(g.do('p0', 'go'), 'running'); g.wait(D.RUN); ok(g.do('p0', 'go'));
});

test('hints go from small to the answer, and only for what is open', () => {
  const g = game(1, 5);
  for (const stage of R.STAGES.slice(0, -1)) { R.skipTo(g.room, stage); const ids = R.availableHints(g.p()); assert.equal(ids.length, 1); for (const id of ids) for (let n = 1; n <= 3; n++) { const t = D.hintText(g.p(), id, n); assert.ok(t.length > 10 && !/undefined|NaN/.test(t), t); } }
  no(g.do('p0', 'hint', { puzzle: 'view' }), 'no-hint'); for (let i = 0; i < 3; i++) ok(g.do('p0', 'hint', { puzzle: 'whistle' })); no(g.do('p0', 'hint', { puzzle: 'whistle' }), 'no-hint');
  for (const k of Object.keys(D.NOTES)) { const t = D.noteText(g.p(), k); assert.ok(t.length > 40 && !/undefined/.test(t)); }
});

test('nonsense from a player changes nothing', () => {
  const g = game(1, 2), before = JSON.stringify(g.p());
  for (const a of ['dial', 'dome', 'bell', 'take-shoes', 'door', 'put-back', 'turn', 'lever', 'go', 'whistle', 'read', 'hint', 'nope']) for (const pay of [undefined, null, {}, { dial: 9, dome: -1, pair: 'x', door: 1.5, tile: {}, lever: [], note: 'toString', puzzle: '__proto__' }]) assert.equal(g.do('p0', a, pay).ok, false);
  assert.equal(JSON.stringify(g.p()), before); assert.equal(R.act(g.room, 'ghost', 'bell').reason, 'unknown-player');
});
