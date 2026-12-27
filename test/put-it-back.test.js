// Put It Back (map 29): the language, every puzzle on the rules the host runs, and the ride. Time is simulated.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../client/maps/put-it-back/tongue.js';
import * as D from '../client/maps/put-it-back/data.js';
import * as V from '../client/maps/put-it-back/vault.js';
import * as B from '../client/maps/put-it-back/boulder.js';
import * as C from '../client/maps/put-it-back/rails.js';
import * as W from '../client/maps/put-it-back/words.js';
import * as R from '../client/maps/put-it-back/rules.js';
import { BOARDS } from '../client/maps/put-it-back/racks.js';

function game(n = 2, seed = 7) {
  const room = { players: new Map(), puzzle: R.createPuzzle(D.seeded(seed)), startedAt: null, escapedAt: null };
  let now = Date.now();
  const G = {
    room, get p() { return room.puzzle; }, get g() { return room.puzzle.game; }, get now() { return now; }, ids: Array.from({ length: n }, (_, i) => `p${i}`),
    join(id) { const pl = { id, slot: room.players.size, position: [0, 1.6, 0], rotationY: 0 }; pl.position = R.spawn(room, pl); room.players.set(id, pl); R.onJoin(room, pl, now); },
    leave(id) { room.players.delete(id); R.onLeave(room, id); },
    at(id, [x, z]) { room.players.get(id).position = [x, V.groundAt(x, z) + 1.6, z]; },
    do(id, action, payload) { return R.act(room, id, action, payload, now); },
    tick(ms) { const k = Math.ceil(ms / 100); for (let i = 0; i < k; i++) { now += ms / k; R.act(room, [...room.players.keys()][0], 'tick', {}, now); } },
    until(what, most = 200000) { for (let k = 0; k < most; k += 100) { if (what()) return k; G.tick(100); } throw new Error(`never happened: ${what}`); },
  };
  for (const id of G.ids) G.join(id);
  return G;
}
const ok = (r) => { assert.equal(r.ok, true, JSON.stringify(r)); return r; };
const no = (r, reason) => { assert.equal(r.ok, false, JSON.stringify(r)); if (reason) assert.equal(r.reason, reason); return r; };
const seeds = (n) => Array.from({ length: n }, (_, i) => i * 7919 + 3);

// ----- Doing each job the way a team would -----
const front = (G, id = 'p0') => { for (const x of G.g.rings) { const i = G.g.ringAt.indexOf(x.n); G.at(id, [V.RING_X[i], 1.4]); ok(G.do(id, 'ring', { i, push: x.push })); } };
const load = (G, id = 'p0') => { G.at(id, V.SPOTS.loader); D.layRacks(G.g.gallery.racks, G.g.gallery.safe).forEach((to, i) => ok(G.do(id, 'rack', { i, to }))); };
const lever = (G, id = 'p0') => { G.at(id, [27.6, -8.5]); return G.do(id, 'pull'); };
const shoulder = (G, id) => G.at(id, [B.rockX(B.sAt(G.p.rock, G.now)) + 1.9, B.ROCK_Z]);
function roll(G) { // two people taking turns, one wedge at a time
  const two = ['p0', 'p1']; let up = 0;
  for (let step = 0; !G.p.done.boulder; step++) {
    assert.ok(step < 3000, 'the boulder gets there');
    for (const id of two) if (G.p.push[id]) shoulder(G, id);
    const n = G.p.rock.base, rest = B.atRest(G.p.rock, G.now), on = two.filter((id) => G.p.push[id]);
    if (rest && n < 3) {
      const free = two.find((id) => !G.p.push[id]), w = G.g.notches[n];
      if (free) { G.at(free, V.SPOTS.crate); ok(G.do(free, 'take', { what: `w${w.w}` })); G.at(free, [B.rockX(n + 1) + 2, B.ROCK_Z]); ok(G.do(free, 'wedge', { side: w.side })); up++; continue; }
    }
    const next = two.find((id) => !G.p.push[id] && !(G.p.tired[id] > G.now)), worn = on.every((id) => G.now - G.p.push[id] > B.PUSH_MS - 900);
    if (next && worn) { shoulder(G, next); ok(G.do(next, 'hold-start', { target: 'push' })); }
    else if (on.length === 2) { const old = on.sort((a, b) => G.p.push[a] - G.p.push[b])[0]; ok(G.do(old, 'hold-end')); }
    G.tick(200);
  }
  return up;
}
function weigh(G, id = 'p0') {
  const { caps, goal } = G.g.jars, seen = new Map([['0,0,0', []]]); let edge = [[0, 0, 0]], end = null;
  while (!end) { const next = []; for (const l of edge) for (const m of D.MOVES(caps)) { const k = D.moved(l, caps, m); if (seen.has(k.join())) continue; seen.set(k.join(), [...seen.get(l.join()), m]); next.push(k); if (k.includes(goal)) { end = k; break; } } edge = next; }
  const go = (i, at) => { if (R.handOf(G.p, id) !== `j${i}`) { if (R.handOf(G.p, id)) ok(G.do(id, 'drop')); G.at(id, V.JAR_AT(i)); ok(G.do(id, 'take', { what: `j${i}` })); } G.at(id, at); };
  for (const [k, i, j] of seen.get(end.join())) { go(i, { fill: V.SPOTS.spout, dump: V.SPOTS.drain, pour: V.JAR_AT(j ?? 0) }[k]); ok(G.do(id, k, { to: j })); }
  go(end.indexOf(goal), V.SPOTS.sack); return ok(G.do(id, 'sack'));
}
const signs = (G, x) => T.say(x, G.g.grammar).map((w) => R.signOf(G.p, w));
const clerk = (G, id = 'p0') => { G.at(id, V.SPOTS.slate); for (const q of G.g.questions) ok(G.do(id, 'answer', { at: 'clerk', signs: signs(G, q.a[0]) })); };
const gap = (G, id = 'p0') => { G.at(id, V.SPOTS.rope); ok(G.do(id, 'rope')); };
function swap(G) {
  G.at('p0', V.SPOTS.sack); if (G.p.things.bag === 'home') ok(G.do('p0', 'take', { what: 'bag' })); G.at('p0', V.SPOTS.hook); ok(G.do('p0', 'hang'));
  G.at('p1', V.SPOTS.spoon); ok(G.do('p1', 'take', { what: 'spoon' }));
  G.at('p0', [0, -51.5]); G.at('p1', [0, -54.5]); ok(G.do('p0', 'swap')); G.tick(300); ok(G.do('p1', 'swap'));
}
const guest = (G, id = 'p0') => { G.at(id, V.SPOTS.book2); for (const q of G.g.letter.asks) ok(G.do(id, 'answer', { at: 'guest', signs: signs(G, q.a[0]) })); };
const board = (G) => G.ids.forEach((id, k) => { G.at(id, [0, -76]); ok(G.do(id, 'seat', { i: [0, 5, 1, 2, 3, 4][k] })); });
const steer = (G) => { const f = R.forkNow(G.p); if (f && G.p.ride.turn === null && G.p.ride.lever !== f.good) ok(G.do('p0', 'lever', { to: f.good })); };

test('the pictures settle every word but one', () => {
  for (const s of seeds(24)) {
    const g = D.shuffleGame(D.seeded(s)), sig = (w) => g.pics.map((x) => D.wordsOf(x).filter((y) => y === w).length).join();
    const all = T.WORDS.filter((w) => !['what', 'friend'].includes(w));
    assert.equal(new Set(all.map(sig)).size, all.length);
    assert.ok(all.every((w) => /[1-9]/.test(sig(w))) && !/[1-9]/.test(sig('friend')));
    // "friend" is nowhere until the letter, and "what" is in every question but never in the letter
    const p = R.createPuzzle(D.seeded(s)); p.done.traps = true;
    for (const k of R.READS.filter((x) => !['letter', 'guest'].includes(x))) assert.ok(R.linesOf(p, k).every((x) => !R.wordsIn(p, x).includes('friend')), k);
    assert.ok(g.questions.every((q) => R.wordsIn(p, q.q).includes('what')));
    assert.ok(R.linesOf(p, 'letter').some((x) => R.wordsIn(p, x).includes('friend')));
  }
});
test('the grammar can be told from the pictures', () => { // no two grammars write all eighteen captions the same way
  const g = D.shuffleGame(D.seeded(5)), seen = new Set(T.GRAMMARS.map((k) => g.pics.map((x) => T.say(x, k).join(' ')).join('|')));
  assert.equal(seen.size, T.GRAMMARS.length); assert.equal(T.GRAMMARS.length, 12); assert.equal(new Set(T.WORDS).size, 27);
});
test('signs and grammar are different every game', () => {
  const gs = seeds(30).map((s) => D.shuffleGame(D.seeded(s)));
  assert.ok(new Set(gs.map((g) => g.signs.join())).size === 30 && new Set(gs.map((g) => JSON.stringify(g.grammar))).size > 6);
  for (const g of gs) assert.deepEqual([...g.signs].sort((a, b) => a - b), T.WORDS.map((_, i) => i));
});
test('every line about the floor allows exactly one tile, and you can walk it', () => {
  for (const s of seeds(150)) {
    const { safe, tiles, lines } = D.shuffleGame(D.seeded(s)).gallery;
    tiles.forEach((row, r) => assert.deepEqual(D.allowed(row, lines[r]), [safe[r]]));
    for (let r = 1; r < D.ROWS; r++) assert.ok(Math.abs(safe[r] - safe[r - 1]) <= 1);
  }
});
test('the racks fit in only one way, on every board', () => {
  assert.ok(BOARDS.length >= 30);
  for (const b of BOARDS) { const open = new Set(Array.from({ length: 30 }, (_, i) => i).filter((i) => b.safe[Math.floor(i / 5)] !== i % 5)); assert.equal(D.covers(b.racks, open), 1); assert.equal(b.racks.flat().length, 24); }
  for (const s of seeds(20)) { const g = D.shuffleGame(D.seeded(s)).gallery; assert.ok(D.layRacks(g.racks, g.safe)); }
});
test('the jars can always make the weight, but not quickly', () => {
  assert.ok(D.JARS.length > 12);
  for (const { caps, goal } of D.JARS) { const n = D.fewest(caps, goal); assert.ok(n >= 5 && n <= 8); assert.ok(!caps.includes(goal)); }
  for (const s of seeds(40)) { const { caps, goal, says, weighs } = D.shuffleGame(D.seeded(s)).jars; assert.deepEqual(says.map(D.worth), caps); assert.equal(D.worth(weighs), goal); }
});
test('there is always a bridge, in one piece', () => {
  for (const s of seeds(60)) { const b = D.shuffleGame(D.seeded(s)).bridge; assert.equal(b[0][0], 0); assert.equal(b.at(-1)[0], D.DEEP - 1); for (let i = 1; i < b.length; i++) assert.equal(Math.abs(b[i][0] - b[i - 1][0]) + Math.abs(b[i][1] - b[i - 1][1]), 1); }
});
test('the signs on the ride always say one way', () => {
  for (const s of seeds(80)) for (const f of D.shuffleGame(D.seeded(s)).forks) {
    const { line, arms, good } = f, v = (x) => (x.v === 'walk' ? null : D.worth(x));
    let ways;
    if (v(line) !== null) ways = [0, 1].filter((i) => arms[i].c === v(line));
    else if (!line.o.n) ways = [0, 1].filter((i) => (i ? 'right' : 'left') === line.o.a === !line.not);
    else ways = [0, 1].filter((i) => D.isIt(arms[i], line.o) === !line.not);
    assert.deepEqual(ways, [good], JSON.stringify(f));
  }
});
test('nothing starts until there are two', () => { const G = game(1); no(G.do('p0', 'ring', { i: 0, push: true }), 'need-two'); G.join('p1'); assert.ok(G.p.started); });
test('the notebook: guesses move, a right page is inked, a wrong one waits', () => {
  const G = game(), w = (k) => T.WORDS.indexOf(k), s = (k) => R.signOf(G.p, k);
  no(G.do('p0', 'stamp', { page: 0 }), 'page-short');
  ok(G.do('p0', 'guess', { s: s('push'), w: w('pull') })); ok(G.do('p1', 'guess', { s: s('pull'), w: w('push') })); ok(G.do('p0', 'guess', { s: s('door'), w: w('door') }));
  no(G.do('p0', 'stamp', { page: 0 }), 'stamp-wrong'); no(G.do('p1', 'stamp', { page: 0 }), 'jammed'); G.tick(10100);
  ok(G.do('p0', 'guess', { s: s('push'), w: w('push') })); assert.equal(G.p.guess[s('pull')], undefined); ok(G.do('p0', 'guess', { s: s('pull'), w: w('pull') }));
  ok(G.do('p0', 'stamp', { page: 0 })); assert.ok(G.p.ink[0]); no(G.do('p0', 'guess', { s: s('push'), w: null }), 'inked'); no(G.do('p0', 'guess', { s: s('fish'), w: w('push') }), 'inked');
  assert.deepEqual(R.signsSeen(G.p), []); ok(G.do('p0', 'read', { k: 'p0' })); assert.equal(R.signsSeen(G.p).length, 3);
});
test('the rings: the right four in the right order', () => {
  for (const s of seeds(12)) { const G = game(2, s); front(G); assert.ok(G.p.done.front); }
  const G = game(), x = G.g.rings[0], i = G.g.ringAt.indexOf(x.n); G.at('p0', [V.RING_X[i], 1.4]); no(G.do('p0', 'ring', { i, push: !x.push }), 'ring-wrong'); no(G.do('p0', 'ring', { i, push: x.push }), 'jammed'); assert.equal(R.linesOf(G.p, 'rings').length, 4);
});
test('the feather wall: loaded tiles shoot, safe ones don\'t, and the lever checks', () => {
  const G = game(); front(G); no(lever(G), 'not-loaded'); load(G);
  const { safe } = G.g.gallery, bad = (safe[0] + 1) % 5; G.at('p0', V.tileSpot(0, bad)); ok(G.do('p0', 'feathers', { row: 0, col: bad })); G.at('p0', V.tileSpot(0, safe[0])); no(G.do('p0', 'feathers', { row: 0, col: safe[0] }), 'safe');
  G.at('p0', V.SPOTS.loader); no(G.do('p0', 'rack', { i: 0, to: { t: 0, row: 9, col: 0 } }), 'no-fit');
  ok(lever(G)); assert.ok(G.p.done.gallery); G.at('p0', V.SPOTS.loader); no(G.do('p0', 'rack', { i: 0, to: null }), 'already-done');
});
test('the boulder: two can do it, one can\'t, and a wrong wedge slips', () => {
  const G = game(); front(G); shoulder(G, 'p0'); ok(G.do('p0', 'hold-start', { target: 'push' }));
  for (let i = 0; i < 85; i++) { shoulder(G, 'p0'); G.tick(100); }
  assert.ok(!G.p.push.p0 && B.sAt(G.p.rock, G.now) < 0.8); no(G.do('p0', 'hold-start', { target: 'push' }), 'winded'); G.tick(6000); assert.equal(B.sAt(G.p.rock, G.now), 0);
  assert.equal(roll(G), 3); assert.ok(G.p.done.boulder);
  const H = game(); front(H); H.p.rock = { base: 0, s0: 1, v: 0, t0: H.now }; const w = H.g.notches[0]; H.at('p0', V.SPOTS.crate); ok(H.do('p0', 'take', { what: `w${w.w}` })); H.at('p0', [B.rockX(1) + 2, B.ROCK_Z]);
  no(H.do('p0', 'wedge', { side: w.side === 'left' ? 'right' : 'left' }), 'wedge-wrong'); assert.equal(R.handOf(H.p, 'p0'), null); H.tick(5000); assert.equal(B.sAt(H.p.rock, H.now), 0);
});
test('the counting room, every way the jars come', () => {
  for (const s of seeds(25)) { const G = game(2, s); front(G); weigh(G); assert.equal(G.p.things.bag, 'home'); }
  const G = game(); front(G); G.at('p0', V.JAR_AT(0)); ok(G.do('p0', 'take', { what: 'j0' })); G.at('p0', V.SPOTS.sack); no(G.do('p0', 'sack'), 'jar-empty'); G.at('p0', V.SPOTS.spout); ok(G.do('p0', 'fill')); no(G.do('p0', 'fill'), 'jar-full'); G.at('p0', V.SPOTS.sack); no(G.do('p0', 'sack')); assert.equal(G.p.jars[0], 0);
});
test('the stone face minds his grammar', () => {
  for (const s of seeds(40)) {
    const G = game(2, s); R.skipTo(G.room, 'clerk', G.now); assert.equal(G.g.questions.length, 4);
    for (const q of G.g.questions) { assert.ok(q.a.length); for (const a of q.a) assert.ok(T.say(a, G.g.grammar).length); }
    clerk(G); assert.ok(G.p.done.clerk);
  }
  const G = game(); R.skipTo(G.room, 'clerk', G.now); G.at('p0', V.SPOTS.slate); const q = G.g.questions.find((x) => x.a[0].v), i = G.g.questions.indexOf(q); G.p.asked = i;
  no(G.do('p0', 'answer', { at: 'clerk', signs: signs(G, q.a[0]).reverse() }), 'grammar'); no(G.do('p0', 'answer', { at: 'clerk', signs: signs(G, q.a[0]) }), 'jammed');
});
test('the gap: a handful at a time, and the rope is on the far side', () => {
  const G = game(); R.skipTo(G.room, 'gap', G.now); G.at('p0', V.SPOTS.bowlNear); ok(G.do('p0', 'sand', { at: [0, -31] })); no(G.do('p0', 'sand', { at: [0, -31] }), 'handful'); G.at('p0', [-4, -29]); no(G.do('p0', 'rope'), 'too-far'); gap(G); assert.ok(G.p.done.gap);
});
test('the swap: both at once, or it clatters', () => {
  const G = game(); R.skipTo(G.room, 'swap', G.now); G.at('p0', [0, -51.5]); no(G.do('p0', 'swap'), 'no-weight');
  G.at('p0', V.SPOTS.sack); ok(G.do('p0', 'take', { what: 'bag' })); G.at('p0', V.SPOTS.hook); ok(G.do('p0', 'hang')); G.at('p1', V.SPOTS.spoon); ok(G.do('p1', 'take', { what: 'spoon' }));
  G.at('p0', [0, -51.5]); G.at('p1', [0, -54.5]); ok(G.do('p0', 'swap')); G.tick(1500); no(G.do('p1', 'swap'), 'jammed'); G.tick(6000); ok(G.do('p1', 'swap')); no(G.do('p1', 'swap'), 'already-done'); ok(G.do('p0', 'swap')); assert.ok(G.p.done.swap); assert.equal(R.handOf(G.p, 'p1'), null);
});
test('the whole thing, with two to six', () => {
  for (const n of [2, 3, 4, 5, 6]) {
    const G = game(n, n * 31); assert.equal(R.stageOf(G.p), 'front'); front(G); load(G); ok(lever(G)); roll(G); weigh(G); assert.equal(R.stageOf(G.p), 'clerk'); clerk(G); gap(G); swap(G); guest(G); assert.equal(R.stageOf(G.p), 'carts');
    board(G); G.tick(100); assert.equal(R.stageOf(G.p), 'ride'); G.until(() => { steer(G); return G.p.won; }, 200000); assert.equal(G.p.ride.wrong, 0); assert.ok(G.room.escapedAt);
  }
});
test('a wrong fork is a detour, the brake gets hot, and somebody always steers', () => {
  const G = game(3); R.skipTo(G.room, 'ride', G.now); const before = JSON.stringify(G.p.ride.forks[1]);
  steer(G); G.until(() => G.p.ride.n === 1); assert.equal(G.p.ride.wrong, 0); const f = R.forkNow(G.p); if (G.p.ride.lever === f.good) ok(G.do('p0', 'lever', { to: 1 - f.good }));
  no(G.do('p1', 'lever', { to: 0 })); ok(G.do('p1', 'hold-start', { target: 'brake' })); G.tick(5200); assert.equal(G.p.ride.brake, null); no(G.do('p1', 'hold-start', { target: 'brake' }), 'hot'); assert.equal(G.p.ride.v, C.SPEED);
  G.until(() => G.p.ride.n === 0); assert.equal(G.p.ride.wrong, 1); assert.notEqual(JSON.stringify(G.p.ride.forks[1]), before);
  G.leave('p0'); assert.equal(G.p.seats.p2, 0); G.join('p9'); assert.equal(G.p.seats.p9, 1);
});
test('where the carts are doesn\'t jump along a stretch, and the seats are apart', () => {
  for (const leg of Object.keys(C.LEGS)) for (const turn of [0, 1]) { let was = null; for (let d = 0; d < C.LEGS[leg]; d += 0.1) { const t = C.trainAt(leg, d, turn); if (was) assert.ok(Math.hypot(t.x - was.x, t.y - was.y, t.z - was.z) < 0.13, `${leg} ${d}`); was = t; } }
});
test('on the carts it\'s dark whenever there\'s nothing to see: inside the walls, and when one stretch turns into the next', () => {
  for (let i = 0; i < C.SEATS; i++) { const { back } = C.seatOffset(i);
    for (let d = 0; d <= C.LEGS.out; d += 0.1) { const { x } = C.seatSpot('out', d, 0, i); if (x > 10) assert.equal(C.darkAt('out', d, back), 1, `seat ${i} at ${d.toFixed(1)}`); if (x < 5) assert.equal(C.darkAt('out', d, back), 0); }
    for (const [a, b] of [['out', 'fork'], ['fork', 'fork'], ['fork', 'home']]) assert.ok(C.darkAt(a, C.LEGS[a], back) === 1 && C.darkAt(b, 0, back) === 1, `${a} to ${b}`);
    assert.equal(C.darkAt('fork', 30, back), 0); assert.equal(C.darkAt('home', 12, back), 0); }
});
test('whoever leaves puts things down where somebody can get at them', () => {
  const G = game(3); G.at('p1', V.SPOTS.spoon); ok(G.do('p1', 'take', { what: 'spoon' })); G.leave('p1'); assert.ok(Array.isArray(G.p.things.spoon) && G.p.things.spoon[2] > 0.5); G.at('p0', [G.p.things.spoon[0], G.p.things.spoon[2]]); ok(G.do('p0', 'take', { what: 'spoon' }));
  G.at('p0', [0, -35]); ok(G.do('p0', 'drop')); assert.ok(G.p.things.spoon[2] > V.GAP.edge && G.p.things.spoon[1] === 0);
});
test('hints: three for every puzzle, at every stage', () => {
  for (const st of ['front', 'traps', 'clerk', 'gap', 'swap', 'letter', 'carts', 'ride']) { const G = game(); R.skipTo(G.room, st, G.now); const ks = R.availableHints(G.p); assert.ok(ks.length); for (const k of ks) { for (let i = 0; i < 3; i++) ok(G.do('p0', 'hint', { puzzle: k })); no(G.do('p0', 'hint', { puzzle: k }), 'no-hint'); assert.ok(R.lastHint(G.p, k)?.length > 10, k); assert.equal(W.HINTS[k].length, 3); } }
});
test('nonsense from a player never breaks anything', () => {
  const r = D.seeded(99), junk = [undefined, null, -1, 1e9, 'x', {}, [], [1, 2], NaN, true], acts = ['read', 'guess', 'stamp', 'ring', 'take', 'drop', 'rack', 'feathers', 'pull', 'wedge', 'hold-start', 'hold-end', 'fill', 'dump', 'pour', 'sack', 'answer', 'sand', 'fell', 'rope', 'hang', 'swap', 'seat', 'unseat', 'lever', 'bonk', 'hint', 'tick', 'nope'], j = () => junk[Math.floor(r() * junk.length)];
  for (const st of ['front', 'traps', 'set', 'clerk', 'gap', 'swap', 'letter', 'carts', 'ride', 'home', 'end']) { const G = game(3); R.skipTo(G.room, st, G.now); for (let i = 0; i < 1500; i++) { const id = `p${Math.floor(r() * 3)}`; if (r() < 0.2) G.at(id, Object.values(V.SPOTS)[Math.floor(r() * Object.keys(V.SPOTS).length)]); const a = acts[Math.floor(r() * acts.length)]; const res = G.do(id, a, r() < 0.1 ? j() : { i: j(), k: j(), s: j(), w: j(), page: j(), push: j(), what: r() < 0.5 ? ['spoon', 'bag', 'w1', 'j1'][Math.floor(r() * 4)] : j(), to: j(), target: r() < 0.5 ? 'push' : j(), side: j(), signs: j(), at: j(), row: j(), col: j(), puzzle: j() }); assert.equal(typeof res.ok, 'boolean'); if (i % 20 === 0) G.tick(400); JSON.stringify(G.p); } }
});
