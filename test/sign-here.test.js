import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../client/maps/sign-here/rules.js';
import * as D from '../client/maps/sign-here/data.js';

const seeded = (n) => { let s = (n * 7919) % 2147483646 + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
function game(n = 1, seed = 1) {
  const room = { players: new Map(), puzzle: R.createPuzzle(seeded(seed)), startedAt: null };
  for (let i = 0; i < n; i++) { const p = { id: `p${i}`, name: `P${i}`, slot: i }; p.position = R.spawn(room, p); room.players.set(p.id, p); R.onJoin(room, p, 1000); }
  return { room, p: () => room.puzzle, at: (id, [x, , z]) => { room.players.get(id).position = [x, 1.6, z]; }, do: (id, a, pay) => R.act(room, id, a, pay, 5000) };
}
const ok = (r) => { assert.equal(r.ok, true, JSON.stringify(r)); return r; };
const no = (r, why) => { assert.equal(r.ok, false); assert.equal(r.reason, why); return r; };
const signSpot = (s) => [D.SIGNS[s].at[0], 0, D.SIGNS[s].at[1]];

function play(g, id = 'p0') {
  const p = g.p, G = p().game;
  g.at(id, D.GENERATOR); for (let i = 0; i < D.PULLS; i++) ok(g.do(id, 'pull'));
  for (let s = 0; s < 4; s++) {
    const i = G.rack.findIndex((r) => r.c === D.SIGNS[s].word[G.missing[s]]);
    g.at(id, D.rackAt(i)); ok(g.do(id, 'take', { letter: i })); g.at(id, signSpot(s)); ok(g.do(id, 'place', { sign: s }));
  }
  for (let k = 0; k < 5; k++) { g.at(id, D.knobAt(k)); while (p().numbers[G.wires[k]] !== G.wires[k] + 1) ok(g.do(id, 'knob', { knob: k })); }
  for (let i = 0; i < 4; i++) { g.at(id, D.valveAt(i)); while (p().gases[i] !== G.gases[i]) ok(g.do(id, 'valve', { part: i })); }
  g.at(id, D.BOARD); ok(g.do(id, 'word', { word: G.word.toLowerCase() }));
  g.at(id, D.LEVER); return ok(g.do(id, 'lever'));
}

test('it can be played alone, and by up to five', () => {
  assert.deepEqual([R.info.minPlayers, R.info.maxPlayers, R.info.difficulty, R.info.look], [1, 5, 3, 'neon']);
  for (let s = 1; s <= 200; s++) { const g = game(1 + (s % 5), s); assert.equal(play(g).won, true); assert.equal(g.room.escapedAt, 5000); }
});

test('every game has one answer', () => {
  for (const w of D.WORDS) assert.ok(D.waysTo(w).length, w);
  for (let s = 1; s <= 500; s++) {
    const g = D.shuffleGame(seeded(s)), wanted = D.SIGNS.map((q, i) => q.word[g.missing[i]]);
    assert.equal(new Set(wanted).size, 4, `two signs want the same letter: ${wanted}`);
    assert.equal(g.rack.length, 6); assert.equal(new Set(g.rack.map((r) => r.c)).size, 6);
    // a letter from the rack makes only one of the four words whole
    for (const r of g.rack) assert.ok(wanted.filter((c) => c === r.c).length <= 1);
    assert.equal(g.way.map(([q, i]) => D.SIGNS[q].word[i]).join(''), g.word); assert.deepEqual(g.way.map(([q]) => q).sort(), [0, 1, 2, 3]);
    assert.equal(new Set(g.gases).size, 4); assert.deepEqual([...g.wires].sort(), [0, 1, 2, 3, 4]); assert.deepEqual([...g.numbers].sort(), [1, 2, 3, 4, 5]);
    assert.ok(g.numbers.some((n, i) => n !== i + 1));
  }
});

test('nothing works before the generator does, and a wrong letter stays in your hand', () => {
  const g = game(2, 3), G = g.p().game;
  g.at('p0', D.rackAt(0)); no(g.do('p0', 'take', { letter: 0 }), 'no-power');
  g.at('p0', [9, 0, -9]); no(g.do('p0', 'pull'), 'too-far');
  R.skipTo(g.room, 'power');
  const spare = G.rack.findIndex((r) => !D.SIGNS.some((s, i) => r.c === s.word[G.missing[i]]));
  g.at('p0', D.rackAt(spare)); ok(g.do('p0', 'take', { letter: spare })); no(g.do('p0', 'take', { letter: spare }), 'hands-full');
  g.at('p1', D.rackAt(spare)); no(g.do('p1', 'take', { letter: spare }), 'someone-else');
  g.at('p0', signSpot(2)); no(g.do('p0', 'place', { sign: 2 }), 'wrong-letter'); assert.equal(g.p().hands.p0, spare);
  ok(g.do('p0', 'put-back')); no(g.do('p0', 'place', { sign: 2 }), 'need-letter');
  R.onLeave(g.room, 'p0'); assert.ok(R.letterFree(g.p(), spare));
});

test('the gate waits for all six signs, then for the word, then for the lever', () => {
  const g = game(1, 9); R.skipTo(g.room, 'letters');
  g.at('p0', D.BOARD); no(g.do('p0', 'word', { word: g.p().game.word }), 'not-yet');
  g.at('p0', D.LEVER); no(g.do('p0', 'lever'), 'word-first');
  R.skipTo(g.room, 'lit'); g.at('p0', D.BOARD); no(g.do('p0', 'word', { word: 'NOPE' }), 'word-wrong'); no(g.do('p0', 'word', { word: 7 }), 'bad'); ok(g.do('p0', 'word', { word: g.p().game.word }));
  g.at('p0', D.LEVER); ok(g.do('p0', 'lever')); no(g.do('p0', 'pull'), 'finished');
});

test('hints go from small to the answer, and only for what is open', () => {
  const g = game(1, 5);
  for (const stage of R.STAGES.slice(0, -1)) {
    R.skipTo(g.room, stage); const ids = R.availableHints(g.p()); assert.ok(ids.length);
    for (const id of ids) for (let n = 1; n <= 3; n++) { const t = D.hintText(g.p(), id, n); assert.ok(t.length > 10 && !/undefined|NaN/.test(t), t); }
  }
  no(g.do('p0', 'hint', { puzzle: 'letters' }), 'no-hint'); for (let i = 0; i < 3; i++) ok(g.do('p0', 'hint', { puzzle: 'lever' })); no(g.do('p0', 'hint', { puzzle: 'lever' }), 'no-hint');
  assert.ok(D.hintText(g.p(), 'word', 3).includes(g.p().game.word));
  for (const k of Object.keys(D.NOTES)) assert.ok(D.noteText(g.p(), k).length > 40);
});

test('nonsense from a player changes nothing', () => {
  const g = game(1, 2), before = JSON.stringify(g.p());
  for (const a of ['take', 'place', 'knob', 'valve', 'word', 'read', 'hint', 'nope', 'lever', 'put-back']) for (const pay of [undefined, null, {}, { letter: 99, sign: -1, knob: 'x', part: 1.5, word: {}, note: 'toString', puzzle: '__proto__' }]) assert.equal(g.do('p0', a, pay).ok, false);
  assert.equal(JSON.stringify(g.p()), before); assert.equal(R.act(g.room, 'ghost', 'pull').reason, 'unknown-player');
});
