// The Long Time-Out (map 25): every puzzle, on the rules the host runs, and the ball. Time is simulated: tick(ms) lets it pass.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../client/maps/the-long-time-out/data.js';
import { NOTES, HINTS, hintText, cardText, phoneText, klackText, gazetteText } from '../client/maps/the-long-time-out/words.js';
import { act, availableHints, BALLS, casting, createPuzzle, floorAt, hornAt, info, JAM_MS, onJoin, onLeave, secondsLeft, skipTo, spawn, stageOf, UPSTAIRS } from '../client/maps/the-long-time-out/rules.js';

function game(n = 1, seed = 7) {
  const room = { players: new Map(), puzzle: createPuzzle(D.seeded(seed)), startedAt: null, escapedAt: null };
  let now = 1_000_000;
  const G = {
    room, get p() { return room.puzzle; }, get now() { return now; }, ids: Array.from({ length: n }, (_, i) => `p${i}`),
    join(id) { const pl = { id, slot: room.players.size, position: [0, 1.6, 0], rotationY: 0 }; pl.position = spawn(room, pl); room.players.set(id, pl); onJoin(room, pl, now); },
    at(id, [x, z], y = 0) { room.players.get(id).position = [x, y + 1.6, z]; },
    do(id, action, payload) { return act(room, id, action, payload, now); },
    tick(ms, step = 100) { for (let k = 0; k < ms; k += step) { now += step; act(room, G.ids[0], 'tick', {}, now); } },
    // stands at [x, z], looks at the hoop and lets go at the first strength that goes in
    shoot(id, [x, z], hoop, kind = 'ball', y = 0) {
      G.at(id, [x, z], y);
      const from = [x, y + 1.48, z], look = [hoop[0] - x, hoop[1] - from[1], hoop[2] - z], L = Math.hypot(...look), w = D.worldOf(G.p.game.stands.rows, D.worldBits(G.p), kind);
      for (let ms = 300; ms <= D.THROW.ms; ms += 20) { const v = D.steady(from, D.throwVelocity(look.map((q) => q / L), D.throwSpeed(ms, kind === 'sock')), w, D.REACH), f = D.fly(from, v, w); if (f.score || f.hits.some((q) => q[1] === 'old')) return G.do(id, 'throw', { p: from, v }); }
      throw new Error('no way in');
    },
  };
  for (const id of G.ids) G.join(id);
  return G;
}
const ok = (r) => { assert.equal(r.ok, true, JSON.stringify(r)); return r; };
const five = (G, id = 'p0') => { const { rail, numbers } = G.p.game.shirts; numbers.forEach((v, h) => { const i = rail.indexOf(v); G.at(id, [D.RAIL.x - 1, D.RAIL.z0 + i * D.RAIL.dz]); ok(G.do(id, 'shirt', { i })); G.at(id, [D.HOOKS[h][0], 19.8]); ok(G.do(id, 'hook', { h })); }); };
const START = [-1.6, 18.6];

test('the map is what the lobby says it is, and one person is enough', () => {
  assert.deepEqual([info.minPlayers, info.maxPlayers, info.difficulty, info.look, info.minutes], [1, 4, 7, 'rookie', 50]);
  const G = game(1); assert.equal(G.room.startedAt, G.now); assert.equal(stageOf(G.p), 'locker');
});

test('every shuffle has exactly one answer to everything', () => {
  for (let s = 1; s <= 60; s++) {
    const g = D.shuffleGame(D.seeded(s * 7919 + 3)), { shirts, stands, play, book } = g;
    // the five
    const fair = shirts.rail.filter(D.legal);
    assert.equal(shirts.rail.length, 9); assert.equal(new Set(shirts.rail).size, 9); assert.equal(fair.length, 7);
    assert.deepEqual(D.shirtWays(shirts.clues, fair), [shirts.numbers]);
    assert.ok(D.shirtWays(shirts.clues, shirts.rail).length > 1, 'the finger rule is needed');
    // the bleachers
    for (let l = 0; l < 8; l++) assert.equal(Boolean(D.climbs(stands.rows, D.outMask(l), 1.2, true)), l === stands.way, `levers ${l}`);
    assert.ok(D.climbs(stands.rows, D.outMask(stands.way), 0.36), 'without a single jump'); assert.notEqual(stands.start, stands.way);
    // the play
    assert.deepEqual(D.playWays(play.says, play.touch[0]).map((q) => [q.touch, q.place]), [[play.touch, play.place]]);
    assert.ok(D.playWays(play.says).length > 1, 'Miss Klack is needed');
    for (let i = 0; i < 5; i++) assert.ok(D.playWays(play.says.map((l, j) => (j === i ? [] : l)), play.touch[0]).length > 1, 'everybody has to be asked');
    assert.equal(play.place[play.touch[0]], 0);
    // the book
    assert.equal(book.three.reduce((a, b) => a + b, 0) + book.last.reduce((a, m) => a + D.value(m), 0), book.home); assert.equal(book.guest, book.home + D.MARGIN);
    assert.equal(book.three[book.stain] + D.value(book.last[book.stain]), book.points); assert.notEqual(book.late, book.stain); assert.ok(book.last[book.late].includes(-2));
    assert.ok(book.home - book.from[0] >= 7 && book.guest - book.from[1] >= 6);
    // the floor
    assert.equal(g.dead.length, D.DEAD_N); for (const at of [D.STAR, [6.6, 0.1], [6.6, -0.1]]) assert.ok(!g.dead.includes(D.panelAt(...at)));
    assert.equal(new Set(g.calls).size, 4);
    // and the words agree with it
    for (let i = 0; i < 5; i++) { assert.ok(!cardText(g, i).includes('undefined')); assert.ok(!phoneText(g, i).includes('undefined')); }
    const lines = D.klackLines(g); assert.ok(lines[2].includes(` ${shirts.numbers[play.touch[0]]} `)); assert.ok(klackText(g, lines, D.slipped).includes(D.slipped(lines[1]))); assert.ok(gazetteText(g).includes(String(book.points)));
  }
});

test('Teacup says left when she means right, and nobody else does', () => {
  for (const [s, word] of [[2, 'RIGHT'], [3, 'LEFT']]) { assert.ok(D.playSays({ k: 'at', a: s }, 2).includes(word)); assert.ok(!D.playSays({ k: 'at', a: s }, 1).includes(word)); }
  assert.ok(cardText(D.shuffleGame(D.seeded(5)), 2).includes('LEFT and RIGHT'));
});

test('one key too far to the right: every letter can be read back', () => {
  const back = (t) => [...t].map((c) => { const row = D.KEYS.find((k) => k.includes(c)); return row ? row[row.indexOf(c) - 1] ?? c : c; }).join('');
  for (let s = 1; s < 20; s++) for (const line of D.klackLines(D.shuffleGame(D.seeded(s * 31)))) { assert.notEqual(D.slipped(line), line); assert.equal(back(D.slipped(line)), line); }
});

test('the ball: the same throw is the same flight, and it stays in the building', () => {
  const g = D.shuffleGame(D.seeded(9)), rand = D.seeded(4), w = D.worldOf(g.stands.rows, g.stands.start | 128, 'ball');
  for (let i = 0; i < 700; i++) {
    const from = [-15 + rand() * 30, 1.48, -9.5 + rand() * 17], a = rand() * 6.283, up = rand() * 1.5 - 0.4, v = D.throwVelocity([Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up)], D.THROW.min + rand() * (D.THROW.max - D.THROW.min));
    const f = D.fly(from, v, w), [x, y, z] = f.rest;
    assert.ok(Math.abs(x) <= 16.5 && z >= -10.5 && z <= 21.5 && y > 0.05 && y < 8.8, `${from} ${v} -> ${f.rest}`);
    if (i % 50 === 0) assert.deepEqual(D.fly(from, v, w), f);
    for (let k = 0; k < f.path.length; k += 3) assert.ok(f.path[k + 1] > 0.02, 'never under the floor');
  }
});

test('the hoops can be made from everywhere it matters, and a wild throw never counts', () => {
  const g = D.shuffleGame(D.seeded(9)), w = D.worldOf(g.stands.rows, g.stands.start | 128, 'ball'), windows = [];
  for (const [x, z] of [[6.6, 0], [4.4, 0], [8.2, -6.1], [8.2, 6.1], [9, 2], [3.4, 3.2], [10.9, 6.4], [9.6, -0.4]]) for (const s of [1, -1]) {
    const from = [x * s, 1.48, z], look = [10.9 * s - from[0], 3.05 - 1.48, -z], L = Math.hypot(...look); let n = 0;
    for (let ms = 0; ms <= D.THROW.ms; ms += 20) { const f = D.fly(from, D.steady(from, D.throwVelocity(look.map((q) => q / L), D.throwSpeed(ms)), w, D.REACH), w); if (f.score) { n++; assert.equal(f.score.id, s > 0 ? 'home' : 'guest'); } }
    windows.push(n);
  }
  assert.ok(Math.min(...windows) >= 6, `at least 120 ms to let go in: ${windows}`);
  assert.ok(Math.max(...windows) <= 30, `and not a sure thing: ${windows}`);
  assert.equal(D.steady([0, 1.48, 0], [1, 3, 5], w, D.REACH)[2], 5);
  assert.equal(D.worthAt([6.6, 1.6, 0.3], D.HOME), 1); assert.equal(D.worthAt([8.6, 1.6, 0.3], D.HOME), 2); assert.equal(D.worthAt([4, 1.6, 0], D.HOME), 3); assert.equal(D.worthAt([-4, 1.6, 0], D.GUEST), 3); assert.equal(D.worthAt([-6.6, 1.6, 0], D.GUEST), 1);
});

test('the five: shirts on hooks, swaps, and only the right five', () => {
  const G = game(2), { rail, numbers } = G.p.game.shirts, i0 = rail.indexOf(numbers[0]), i1 = rail.indexOf(numbers[1]);
  G.at('p0', [D.HOOKS[0][0], 19.8]); assert.equal(G.do('p0', 'hook', { h: 0 }).reason, 'no-shirt'); assert.equal(G.do('p0', 'shirt', { i: 0 }).reason, 'too-far');
  G.at('p0', [1.6, D.RAIL.z0 + i0 * D.RAIL.dz]); ok(G.do('p0', 'shirt', { i: i0 }));
  G.at('p1', [1.6, D.RAIL.z0 + i0 * D.RAIL.dz]); assert.equal(G.do('p1', 'shirt', { i: i0 }).reason, 'gone');
  G.at('p0', [D.HOOKS[1][0], 19.8]); ok(G.do('p0', 'hook', { h: 1 })); assert.equal(G.p.hang[1], i0);
  G.at('p1', [1.6, D.RAIL.z0 + i1 * D.RAIL.dz]); ok(G.do('p1', 'shirt', { i: i1 })); G.at('p1', [D.HOOKS[1][0], 19.8]); ok(G.do('p1', 'hook', { h: 1 }));
  assert.equal(G.p.hold.p1.i, i0, 'swapped'); G.at('p1', [D.HOOKS[0][0], 19.8]); ok(G.do('p1', 'hook', { h: 0 }));
  const others = rail.map((_, i) => i).filter((i) => i !== i0 && i !== i1);
  for (const h of [2, 3, 4]) { const i = others[h]; G.at('p0', [1.6, D.RAIL.z0 + i * D.RAIL.dz]); ok(G.do('p0', 'shirt', { i })); G.at('p0', [D.HOOKS[h][0], 19.8]); ok(G.do('p0', 'hook', { h })); }
  assert.equal(G.p.done.five, numbers.slice(2).every((v, k) => rail[G.p.hang[k + 2]] === v));
  const H = game(1); five(H); assert.equal(H.p.done.five, true); assert.equal(stageOf(H.p), 'locker', 'and one shot'); assert.equal(H.do('p0', 'hook', { h: 0 }).reason, 'already-done');
});

test('one shot: socks, the laundry hoop, and out', () => {
  const G = game(1);
  assert.equal(G.do('p0', 'throw', { p: [0, 1.5, 18], v: [0, 1, 1] }).reason, 'empty');
  G.at('p0', [-4.6, 17.4]); ok(G.do('p0', 'sock')); assert.equal(G.p.hold.p0.n, 5);
  G.at('p0', START); ok(G.do('p0', 'throw', { p: [START[0], 1.48, START[1]], v: [0, 3, -1] })); G.tick(3000); assert.equal(G.p.done.sock, false); assert.equal(G.p.hold.p0.n, 4);
  assert.equal(G.do('p0', 'throw', { p: [9, 1.5, 0], v: [0, 3, -1] }).reason, 'bad'); assert.equal(G.do('p0', 'throw', { p: [START[0], 1.48, START[1]], v: [0, 30, -1] }).reason, 'bad');
  ok(G.shoot('p0', START, D.LAUNDRY.c, 'sock')); assert.equal(G.p.done.sock, false, 'still in the air'); G.tick(2500); assert.equal(G.p.done.sock, true);
  assert.equal(stageOf(G.p), 'locker'); delete G.p.hold.p0; five(G); assert.equal(stageOf(G.p), 'court');
});

test('balls: the rack, catching, putting down, and one that rolls home', () => {
  const G = game(4); skipTo(G.room, 'court', G.now);
  const rackAt = [D.RACK[0], 11.2]; for (const id of G.ids) { G.at(id, rackAt); ok(G.do(id, 'rack')); }
  assert.equal(new Set(Object.values(G.p.hold).map((h) => h.i)).size, 4);
  ok(G.do('p0', 'rack')); assert.equal(G.p.hold.p0, undefined);
  G.at('p1', [0, 0]); ok(G.do('p1', 'throw', { p: [0, 1.48, 0], v: [0, 4, 3] })); const i = G.p.balls.findIndex((b) => b.fly);
  G.at('p0', [0, 1]); assert.equal(G.do('p0', 'take', { i }).reason, 'gone'); G.tick(400); ok(G.do('p0', 'take', { i })); assert.equal(G.p.hold.p0.i, i, 'caught');
  G.at('p0', [2, 2]); ok(G.do('p0', 'drop')); assert.deepEqual(G.p.balls[i].at, [2, 0.12, 2]); G.at('p3', [2.5, 3]); delete G.p.hold.p3; ok(G.do('p3', 'take', { i }));
  G.at('p3', [0, 10.4]); ok(G.do('p3', 'drop')); assert.ok(G.p.balls[i].at[2] < 8.3, 'not where the bleachers go');
  // everything's out: the rack still gives you one
  for (const b of G.p.balls) if (b.rack) { b.rack = false; b.at = [3, 0.12, 3]; } delete G.p.hold.p0; G.at('p0', rackAt); ok(G.do('p0', 'rack')); assert.equal(G.p.hold.p0.k, 'ball');
  assert.equal(G.p.balls.length, BALLS); assert.deepEqual(G.p.balls[0].at !== null || G.p.hold.p0.i === 0, true); assert.ok(UPSTAIRS[0][1] > 3.5);
  for (const pos of [[11.8, 3, 17], [11.8, 5.1, 18], [0, 5.1, 13.1], [5, 3, 11]]) { const [x, y, z] = floorAt(pos); assert.ok(y === 0.12 || Math.abs(y - 3.62) < 1e-9); assert.ok(!(z > 8.3 && z < 13.05 && Math.abs(x) < 6)); }
});

test('the bleachers: three levers, never with somebody on them', () => {
  const G = game(2); skipTo(G.room, 'court', G.now); const was = G.p.levers;
  assert.equal(G.do('p0', 'lever', { k: 0 }).reason, 'too-far'); G.at('p0', [D.LEVER_AT[0], 11.8]);
  G.at('p1', [D.SECTION_X(1) + 1.5, 11], 1.05); assert.equal(G.do('p0', 'lever', { k: 1 }).reason, 'in-the-way'); assert.equal(G.p.levers, was); ok(G.do('p0', 'lever', { k: 0 })); assert.equal(G.p.levers, was ^ 1);
  G.at('p1', [-14, 9]); for (let k = 0; k < 3; k++) if ((G.p.levers ^ G.p.game.stands.way) & (1 << k)) ok(G.do('p0', 'lever', { k })); assert.equal(G.p.levers, G.p.game.stands.way);
  G.at('p1', [11.8, 14.6]); assert.equal(G.do('p1', 'stairs').reason, 'wrong-side'); G.at('p1', [11.8, 15.9], 0.35); ok(G.do('p1', 'stairs'));
});

test('the coach\'s door: ask Mr. Blevins, press four, and wait after a wrong one', () => {
  const G = game(1); skipTo(G.room, 'court', G.now); const { calls } = G.p.game;
  G.at('p0', [D.REF[0], -6.6]); ok(G.do('p0', 'ask')); assert.equal(G.do('p0', 'ask').reason, 'busy'); assert.equal(G.p.seen, false); G.tick(D.SHOW_MS); assert.equal(G.p.seen, true); assert.equal(G.do('p0', 'ask').show, true);
  assert.equal(G.do('p0', 'phone', { i: 0 }).reason, 'locked');
  G.at('p0', [D.OFFICE_LOCK[0], 14.4]); for (const c of [...calls].reverse().slice(0, 3)) ok(G.do('p0', 'call', { i: c })); assert.equal(G.do('p0', 'call', { i: calls[0] }).reason, 'wrong-calls');
  assert.equal(G.do('p0', 'call', { i: calls[0] }).reason, 'jammed'); G.tick(JAM_MS); for (const c of calls) ok(G.do('p0', 'call', { i: c })); assert.equal(G.p.done.door, true);
});

test('the score: only baskets count, from where you stood, and the horn', () => {
  const G = game(1); skipTo(G.room, 'court', G.now); const { home, guest, from } = G.p.game.book;
  const basket = (side, worth) => { const s = side ? -1 : 1, spot = worth === 1 ? [6.6 * s, 0] : worth === 2 ? [8.6 * s, 1.2] : [4.6 * s, 0]; const i = G.p.balls.findIndex((b) => b.rack || b.at); Object.assign(G.p.balls[i], { rack: false, at: null }); G.p.hold.p0 = { k: 'ball', i }; const was = G.p.score[side]; ok(G.shoot('p0', spot, side ? D.GUEST.c : D.HOME.c)); assert.equal(G.p.score[side], was, 'not before it\'s through'); G.tick(4000); assert.equal(G.p.score[side], was + worth); };
  assert.deepEqual(G.p.score, from);
  basket(0, 3); G.at('p0', [1.1, -7.6]); assert.equal(G.do('p0', 'horn').reason, 'wrong-score'); assert.equal(G.do('p0', 'horn').reason, 'jammed'); ok(G.do('p0', 'reset')); assert.deepEqual(G.p.score, from);
  for (const [side, goal] of [[0, home], [1, guest]]) while (G.p.score[side] < goal) basket(side, Math.min(3, goal - G.p.score[side]));
  G.at('p0', [1.1, -7.6]); ok(G.do('p0', 'horn')); assert.equal(G.p.done.score, true);
  const i = G.p.balls.findIndex((b) => b.rack || b.at); Object.assign(G.p.balls[i], { rack: false, at: null }); G.p.hold.p0 = { k: 'ball', i }; ok(G.shoot('p0', [8.6, 1.2], D.HOME.c)); G.tick(4000); assert.deepEqual(G.p.score, [home, guest], 'the board is done counting');
});

test('the ball of 1962: down from the roof, pumped, dropped, and one bounce kept back for Mr. Blevins', () => {
  const G = game(1); skipTo(G.room, 'deck', G.now);
  G.at('p0', [-2, 14.2], 3.5); ok(G.do('p0', 'take', { i: 0 })); ok(G.shoot('p0', [-3, 13.6], D.STUCK, 'ball', 3.5)); G.tick(9000);
  assert.equal(G.p.old.at, 'floor'); const [x, , z] = G.p.old.pos; assert.ok(z < 8.3 && Math.abs(x) < 15, `${G.p.old.pos}`);
  delete G.p.hold.p0; G.at('p0', [x + 0.5, z]); ok(G.do('p0', 'take', { i: 'old' })); assert.equal(G.do('p0', 'throw', { p: [x + 0.5, 1.48, z], v: [1, 3, 0] }).reason, 'flat-ball');
  G.at('p0', [D.REF[0], -6.6]); assert.equal(G.do('p0', 'ask').reason, 'bad-bounce'); assert.equal(G.do('p0', 'ask').reason, 'jammed');
  G.at('p0', [-11.6, 18.6]); assert.equal(G.do('p0', 'pump', { by: 1 }).reason, 'no-old'); ok(G.do('p0', 'stand')); while (G.p.old.lb < 8) ok(G.do('p0', 'pump', { by: 1 }));
  G.at('p0', [-9.7, 19.6]); ok(G.do('p0', 'test')); assert.ok(G.p.old.test.inch >= 49 && G.p.old.test.inch <= 54); assert.equal(G.p.old.lb, 7); assert.equal(G.do('p0', 'test').reason, 'busy'); G.tick(3000);
  assert.ok(D.goodBounce(7) && D.goodBounce(8) && !D.goodBounce(6) && !D.goodBounce(9));
  G.at('p0', [-11.6, 18.6]); ok(G.do('p0', 'stand')); assert.equal(G.p.hold.p0.k, 'old'); G.at('p0', [D.REF[0], -6.6]); G.tick(JAM_MS); ok(G.do('p0', 'ask')); assert.equal(G.p.done.ball, true); assert.equal(G.p.hold.p0, undefined);
});

test('the play: five calls, five magnets, five touches', () => {
  const G = game(1); skipTo(G.room, 'office', G.now); const { play } = G.p.game;
  G.at('p0', [9.2, 17.4]); for (let i = 0; i < 5; i++) assert.equal(ok(G.do('p0', 'phone', { i })).fresh, true);
  G.at('p0', [6.4, 19.6]); assert.equal(G.do('p0', 'tell').reason, 'unfinished'); assert.equal(G.do('p0', 'plan', { kind: 'turn', s: 0, v: 3 }).reason, 'bad');
  for (let s = 0; s < 5; s++) ok(G.do('p0', 'plan', { kind: 'who', s, v: s })); for (let s = 1; s < 5; s++) ok(G.do('p0', 'plan', { kind: 'turn', s, v: s + 1 }));
  if (G.do('p0', 'tell').ok) return; assert.equal(G.do('p0', 'tell').reason, 'jammed'); G.tick(JAM_MS);
  for (let s = 0; s < 5; s++) { const who = play.place.indexOf(s); ok(G.do('p0', 'plan', { kind: 'who', s, v: who })); if (s) ok(G.do('p0', 'plan', { kind: 'turn', s, v: play.touch.indexOf(who) + 1 })); }
  assert.equal(new Set(G.p.plan.who).size, 5); ok(G.do('p0', 'tell')); assert.equal(G.p.done.play, true);
});

test('dead boards stop a ball, and get a chalk cross', () => {
  const G = game(1); skipTo(G.room, 'court', G.now); const [a] = G.p.game.dead, live = Array.from({ length: 30 }, (_, i) => i).find((i) => !G.p.game.dead.includes(i)), [x, z] = D.panelMid(a);
  G.at('p0', [x, z]); assert.equal(G.do('p0', 'dribble', { i: a }).reason, 'bad'); G.at('p0', [D.RACK[0], 11.2]); ok(G.do('p0', 'rack')); assert.equal(G.do('p0', 'dribble', { i: a }).reason, 'too-far'); G.at('p0', [x, z]);
  assert.equal(G.do('p0', 'dribble', { i: live }).reason, 'alive'); const r = ok(G.do('p0', 'dribble', { i: a })); assert.equal(r.fresh, true); assert.deepEqual(G.p.chalk, [a]); assert.equal(G.p.hold.p0, undefined); const i = G.p.balls.findIndex((b) => b.at && b.at[1] < 1); ok(G.do('p0', 'take', { i })); assert.equal(ok(G.do('p0', 'dribble', { i: a })).fresh, false);
});

// Plays the last four seconds with n people, honestly: everybody goes to their own place, waits for the lane, passes, drives, shoots
function lastFour(G, { miss = 0 } = {}) {
  const p = () => G.p, g = p().game, cast = casting(G.room);
  G.at(cast[0], [D.REF_FINAL[0], D.REF_FINAL[1] + 1]); ok(G.do(cast[0], 'start'));
  let guard = 0;
  while (!p().won && p().final.phase === 'live' && guard++ < 2000) {
    const f = p().final;
    for (let t = f.leg; t < 5; t++) { const id = f.cast[t]; if (id !== 'npc' && f.cast.slice(f.leg, t).every((q) => q !== id) && !(t === f.leg && t === 2)) G.at(id, D.placeOfTouch(g, t)); }
    const id = f.holder;
    if (id && id !== 'npc') {
      if (f.leg === 2) { G.at(id, D.STAR); G.tick(100); }
      if (f.leg < 4) { const from = f.leg === 2 ? D.STAR : D.placeOfTouch(g, f.leg); if (!D.laneShut(g, f.leg, from, G.now)) ok(G.do(id, 'pass')); } else if (miss-- > 0) { ok(G.do(id, 'throw', { p: [...G.room.players.get(id).position], v: [-1, 3, 0] })); } else ok(G.shoot(id, [9.2, 0.4], D.HOME.c));
    } else if (f.loose && p().old.at === 'floor') { const [x, , z] = p().old.pos, who = f.cast[f.leg]; G.at(who, [x, z]); ok(G.do(who, 'take', { i: 'old' })); }
    G.tick(100);
  }
}
for (const n of [1, 2, 3, 4]) test(`four seconds, with ${n}`, () => {
  const G = game(n, 20 + n); skipTo(G.room, 'final', G.now); assert.equal(stageOf(G.p), 'final');
  const cast = casting(G.room); assert.equal(cast.includes('npc'), n === 1); for (const id of G.ids) assert.ok(cast.includes(id), `${id} plays`);
  if (n > 1) { G.at('p1', D.REF_FINAL); assert.equal(G.do('p1', 'start').reason, 'not-yours'); }
  lastFour(G, { miss: 1 }); assert.equal(G.p.won, true); assert.equal(G.room.escapedAt > 0, true); assert.deepEqual(G.p.score, [G.p.game.book.home + 2, G.p.game.book.guest]); assert.equal(G.do('p0', 'rack').reason, 'finished');
});

test('four seconds: the horn, a slap, nobody home, and the star', () => {
  const G = game(2, 3); skipTo(G.room, 'final', G.now); const g = G.p.game, f = () => G.p.final;
  G.at('p0', [4.7, -7]); ok(G.do('p0', 'start')); assert.equal(f().clock0, null); G.tick(20000); assert.equal(secondsLeft(f(), G.now), 4, 'the clock waits for the first catch');
  G.at('p0', [0, 0]); assert.equal(G.do('p0', 'pass').reason, 'your-mark'); G.at('p0', D.placeOfTouch(g, 0)); assert.equal(G.do('p0', 'drop').reason, 'hold-on');
  const wait = (shut) => { for (let k = 0; k < 200 && D.laneShut(g, f().leg, f().leg === 2 ? D.STAR : D.placeOfTouch(g, f().leg), G.now) !== shut; k++) G.tick(50, 50); };
  G.at('p1', [-10, 0]); wait(false); ok(G.do('p0', 'pass')); G.tick(2000); assert.equal(G.p.news.k, 'nobody'); assert.equal(f().leg, 0);
  G.at('p1', D.placeOfTouch(g, 1)); wait(true); ok(G.do('p0', 'pass')); G.tick(2000); assert.equal(G.p.news.k, 'slap'); assert.equal(f().holder, 'p0');
  wait(false); ok(G.do('p0', 'pass')); G.tick(2000); assert.equal(f().leg, 1); assert.ok(f().clock0 > 0);
  G.at('p0', D.placeOfTouch(g, 2)); wait(false); ok(G.do('p1', 'pass')); G.tick(2000); assert.equal(f().leg, 2); assert.equal(G.do('p0', 'pass').reason, 'star-first');
  const dead = D.panelMid(g.dead[0]); G.at('p0', dead); ok(G.do('p0', 'dribble', { i: g.dead[0] })); assert.equal(f().loose, true); ok(G.do('p0', 'take', { i: 'old' })); assert.equal(f().holder, 'p0');
  G.at('p0', D.STAR); G.tick(100); assert.equal(f().star, true); assert.equal(G.do('p0', 'throw', { p: [D.STAR[0], 1.5, D.STAR[1]], v: [0, 5, 0] }).reason, 'pass-first');
  const second = f().second; while (f().phase === 'live') { assert.ok(G.now <= hornAt(f()) + 200); G.tick(100); } assert.equal(G.p.news.k, 'horn'); assert.equal(f().tries, 1); assert.equal(f().second, second + 1000); assert.equal(G.p.old.at, 'ref'); assert.deepEqual(G.p.hold, {});
  G.at('p0', [4.7, -7]); ok(G.do('p0', 'start')); onLeave(G.room, 'p1', G.room.players.get('p1')); G.room.players.delete('p1'); G.tick(100); assert.equal(f().phase, 'ready'); assert.equal(G.p.news.k, 'left'); ok(G.do('p0', 'start')); assert.ok(f().cast.includes('npc'));
});

test('a shot in the air when the horn goes still counts', () => {
  const G = game(1, 12); skipTo(G.room, 'final', G.now); G.at('p0', [4.7, -7]); ok(G.do('p0', 'start'));
  Object.assign(G.p.final, { leg: 4, holder: 'p0', clock0: G.now - 4 * G.p.final.second + 300 }); ok(G.shoot('p0', [8.6, 1.2], D.HOME.c)); G.tick(700); assert.equal(G.p.final.phase, 'live'); G.tick(2500); assert.equal(G.p.won, true);
});

test('the whole thing, alone, from the first shirt to the horn', () => {
  const G = game(1, 41), g = G.p.game; five(G); G.at('p0', [-4.6, 17.4]); ok(G.do('p0', 'sock')); ok(G.shoot('p0', START, D.LAUNDRY.c, 'sock')); G.tick(3000); assert.equal(stageOf(G.p), 'court'); assert.deepEqual(G.p.hold, {});
  assert.deepEqual(availableHints(G.p), ['stands', 'door', 'score', 'ball', 'play']);
  G.p.done.stairs = G.p.done.door = true; G.p.done.score = G.p.done.ball = true; G.p.old.at = 'ref'; G.at('p0', [6.4, 19.6]); for (let s = 0; s < 5; s++) { const who = g.play.place.indexOf(s); ok(G.do('p0', 'plan', { kind: 'who', s, v: who })); if (s) ok(G.do('p0', 'plan', { kind: 'turn', s, v: g.play.touch.indexOf(who) + 1 })); }
  ok(G.do('p0', 'tell')); assert.equal(G.p.done.all, true); assert.equal(G.p.final.phase, 'town'); G.at('p0', [4.7, -7]); assert.equal(G.do('p0', 'start').reason, 'wait-town'); G.tick(D.TOWN_MS + 100); assert.equal(G.p.final.phase, 'ready'); lastFour(G); assert.equal(G.p.won, true);
});

test('hints, notes and leaving', () => {
  const G = game(2, 8);
  for (const stage of ['locker', 'court', 'deck', 'office', 'ball', 'checks', 'final']) { skipTo(G.room, stage, G.now); for (const id of availableHints(G.p)) for (let l = 1; l <= 3; l++) { const t = hintText(G.p, id, l); assert.ok(t.length > 20 && !/undefined|NaN/.test(t), `${stage} ${id} ${l}: ${t}`); } }
  assert.equal(HINTS.length, 8); const H = game(1); for (let l = 1; l <= 3; l++) assert.equal(ok(H.do('p0', 'hint', { puzzle: 'five' })).level, l); assert.equal(H.do('p0', 'hint', { puzzle: 'five' }).reason, 'no-hint'); assert.equal(H.do('p0', 'hint', { puzzle: 'final' }).reason, 'no-hint');
  for (const k of [...Object.keys(NOTES), 'card0', 'card4']) assert.equal(ok(H.do('p0', 'read', { note: k })).fresh, true); assert.equal(H.do('p0', 'read', { note: 'card5' }).reason, 'bad');
  const K = game(2); skipTo(K.room, 'court', K.now); K.at('p1', [D.RACK[0], 11.2]); ok(K.do('p1', 'rack')); K.at('p1', [3, 4]); onLeave(K.room, 'p1', K.room.players.get('p1')); assert.deepEqual(K.p.hold, {}); assert.ok(K.p.balls.some((b) => b.at?.[0] === 3));
  for (const [a, q] of [['nope', {}], ['take', { i: 99 }], ['take', { i: null }], ['throw', {}], ['throw', { p: 'x', v: [1, 2, 3] }], ['plan', { s: 1, kind: 'who', v: 'x' }], ['dribble', { i: -1 }], ['lever', { k: 3 }], ['call', { i: 8 }]]) assert.equal(K.do('p0', a, q).ok, false);
});
