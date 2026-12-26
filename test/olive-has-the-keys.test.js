import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../client/maps/olive-has-the-keys/rules.js';
import * as D from '../client/maps/olive-has-the-keys/data.js';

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
  g.at(id, D.LOCK); ok(g.do(id, 'code', { code: G.order.map((k) => G.counts[k]).join('') }));
  for (let i = 0; i < 3; i++) { const h = G.halls[i], s = G.hide[i]; g.at(id, D.HALLS[h].spots[s].at); assert.equal(ok(g.do(id, 'look', { hall: h, spot: s })).tokens, i + 1); }
  g.at(id, D.CONSOLE); for (const dir of D.route(G.maze, p().pip)) ok(g.do(id, 'drive', { dir }));
  assert.ok(p().done.toy); g.at(id, D.TRAY); no(g.do(id, 'take-toy'), 'on-its-way'); g.wait(D.RETURN); ok(g.do(id, 'take-toy'));
  g.at(id, D.LID); no(g.do(id, 'feed'), 'water-first');
  for (let k = 0; k < 3; k++) { g.at(id, D.dialAt(k)); const want = G.gauges[G.care[k]][k]; while (p().dials[k] !== want) ok(g.do(id, 'dial', { dial: k, dir: -1 })); }
  assert.ok(p().done.water); g.at(id, D.LID); ok(g.do(id, 'feed')); no(g.do(id, 'keys'), 'let-her'); g.wait(4000); ok(g.do(id, 'keys'));
  g.at(id, D.FRONT); return ok(g.do(id, 'unlock'));
}

test('it can be played alone, and by up to eight', () => {
  assert.deepEqual([R.info.minPlayers, R.info.maxPlayers, R.info.difficulty, R.info.look], [1, 8, 4, 'abyss']);
  for (let s = 1; s <= 200; s++) { const g = game(1 + (s % 8), s); assert.equal(play(g).won, true); assert.ok(g.room.escapedAt > 5000); }
});

test('every game is fair', () => {
  for (let s = 1; s <= 500; s++) {
    const g = D.shuffleGame(seeded(s));
    assert.match(g.code, /^\d{3}$/); for (const k of D.COUNTED) assert.ok(g.counts[k] >= 3 && g.counts[k] <= 7);
    assert.deepEqual([...g.halls].sort(), [0, 1, 2]);
    // the crab can always be reached, from wherever Pip got to, in a few presses
    const seen = new Set(), queue = [D.DOCK]; while (queue.length) { const at = queue.pop(); if (seen.has(at.join())) continue; seen.add(at.join()); const r = D.route(g.maze, at); assert.ok(r && r.length <= 20); for (let d = 0; d < 4; d++) { const to = D.slide(g.maze, at, d).at(-1); if (to) queue.push(to); } }
    const n = D.route(g.maze, D.DOCK).length; assert.ok(n >= 6 && n <= 12, `${n} presses`);
    // five tanks, five different numbers on every gauge, and no dial starts right
    for (let i = 0; i < 3; i++) { assert.equal(new Set(D.TANK_IDS.map((k) => g.gauges[k][i])).size, 5); assert.equal(g.right[i], g.gauges[g.care[i]][i]); assert.notEqual(g.dials[i], g.right[i]); }
    assert.equal(new Set(g.care).size, 3);
  }
});

test('the halls wait for the code, and Olive is in one place at a time', () => {
  const g = game(2, 4), G = g.p().game, [h0, h1] = G.halls;
  g.at('p0', D.HALLS[h0].spots[G.hide[0]].at); no(g.do('p0', 'look', { hall: h0, spot: G.hide[0] }), 'code-first');
  g.at('p0', D.LOCK); no(g.do('p0', 'code', { code: '999' }), 'code-wrong'); no(g.do('p0', 'code', { code: 12 }), 'bad'); R.skipTo(g.room, 'code');
  g.at('p0', D.HALLS[h1].spots[G.hide[1]].at); no(g.do('p0', 'look', { hall: h1, spot: G.hide[1] }), 'gone');
  const other = (G.hide[0] + 1) % 5; g.at('p0', D.HALLS[h0].spots[other].at); assert.equal(ok(g.do('p0', 'look', { hall: h0, spot: other })).olive, false); assert.equal(g.p().found, 0);
  g.at('p1', D.HALLS[h0].spots[G.hide[0]].at); assert.equal(ok(g.do('p1', 'look', { hall: h0, spot: G.hide[0] })).olive, true); no(g.do('p1', 'look', { hall: h0, spot: G.hide[0] }), 'gone');
  g.at('p1', D.CONSOLE); no(g.do('p1', 'drive', { dir: 0 }), 'need-tokens');
});

test('the crab: one pair of hands, and back in the tray if they leave', () => {
  const g = game(2, 6); R.skipTo(g.room, 'toy'); g.wait(1e13); g.at('p0', D.TRAY); g.at('p1', D.TRAY);
  ok(g.do('p0', 'take-toy')); no(g.do('p1', 'take-toy'), 'someone-else'); ok(g.do('p0', 'put-back')); ok(g.do('p1', 'take-toy')); R.onLeave(g.room, 'p1'); assert.equal(g.p().toy, 'tray');
  g.at('p0', D.LID); no(g.do('p0', 'feed'), 'empty-handed'); no(g.do('p0', 'keys'), 'need-keys'); g.at('p0', D.FRONT); no(g.do('p0', 'unlock'), 'need-keys');
});

test('hints go from small to the answer, and only for what is open', () => {
  const g = game(1, 5);
  for (const stage of R.STAGES.slice(0, -1)) { R.skipTo(g.room, stage); const ids = R.availableHints(g.p()); assert.ok(ids.length, stage); for (const id of ids) for (let n = 1; n <= 3; n++) { const t = D.hintText(g.p(), id, n); assert.ok(t.length > 8 && !/undefined|NaN/.test(t), t); } }
  no(g.do('p0', 'hint', { puzzle: 'code' }), 'no-hint'); for (let i = 0; i < 3; i++) ok(g.do('p0', 'hint', { puzzle: 'doors' })); no(g.do('p0', 'hint', { puzzle: 'doors' }), 'no-hint');
  for (const k of Object.keys(D.NOTES)) { const t = D.noteText(g.p(), k); assert.ok(t.length > 40 && !/undefined/.test(t)); }
});

test('nonsense from a player changes nothing', () => {
  const g = game(1, 2), before = JSON.stringify(g.p());
  for (const a of ['code', 'look', 'drive', 'dial', 'take-toy', 'put-back', 'feed', 'keys', 'unlock', 'read', 'hint', 'nope']) for (const pay of [undefined, null, {}, { hall: 9, spot: -1, dir: 'x', dial: 1.5, code: {}, note: 'toString', puzzle: '__proto__' }]) assert.equal(g.do('p0', a, pay).ok, false);
  assert.equal(JSON.stringify(g.p()), before); assert.equal(R.act(g.room, 'ghost', 'code').reason, 'unknown-player');
});
