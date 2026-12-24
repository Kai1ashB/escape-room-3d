// The Sealed Move (map 27): the positions are proven again here, and every puzzle is played through the rules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../client/maps/sealed-move/chess.js';
import * as D from '../client/maps/sealed-move/data.js';
import * as R from '../client/maps/sealed-move/rules.js';
import { write } from '../client/maps/sealed-move/notation.js';
import { ENDS, MATES, HELPS, GLASS, CROSS } from '../client/maps/sealed-move/positions.js';
import { HIDES, HINTS, POSTCARDS } from '../client/maps/sealed-move/words.js';

const rng = (seed) => () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
const text = (b, m) => write(b, m, C.inCheck(C.play(b, m), C.other(b[m[0]][0])));
const mates = (b, c) => C.moves(b, c).filter((m) => C.isMate(C.play(b, m), C.other(c)));

// A game with two players, who stand wherever they need to
function game(seed = 5) {
  const room = { puzzle: R.createPuzzle(rng(seed)), players: new Map(), startedAt: null }; let now = 1e6;
  for (const [i, id] of ['p0', 'p1'].entries()) { const pl = { id, slot: i, name: id }; pl.position = R.spawn(room, pl); room.players.set(id, pl); R.onJoin(room, pl, now); }
  const G = { room, p: room.puzzle, g: room.puzzle.game, who: (c) => (c === 'w' ? 'p0' : 'p1'), wait: (ms) => { now += ms; }, now: () => now, stand: (id, at) => { room.players.get(id).position = [at[0], 1.6, at[2]]; },
    do: (id, a, pay) => { now += 50; return R.act(room, id, a, pay, now); }, at: (c, at, a, pay) => { G.stand(G.who(c), at); return G.do(G.who(c), a, pay); } };
  return G;
}
const ok = (r) => { assert.ok(r.ok, JSON.stringify(r)); return r; }, no = (r, why) => { assert.equal(r.ok, false); if (why) assert.equal(r.reason, why); return r; };
const mv = (t) => { const [from, to] = C.unpackMove(t); return { from, to }; };

test('the engine knows how the pieces move', () => {
  const start = C.unpack('wRa1 wNb1 wBc1 wQd1 wKe1 wBf1 wNg1 wRh1 wPa3 wPb3 bKe8 bRa8 bPa6');
  assert.deepEqual(C.reach(start, C.sq('b1')).map(C.name).sort(), ['c3', 'd2']);
  assert.ok(C.isMate(C.unpack('wKg6 wQg7 bKg8'), 'b')); assert.ok(C.isStalemate(C.unpack('wKg6 wQf7 bKh8'), 'b')); assert.ok(!C.isStalemate(C.unpack('wKg6 wQf7 bKh8 bPa5'), 'b'));
  assert.equal(C.legal(C.unpack('wKe1 wRe2 bRe8 bKa8'), C.unpackMove('e2d2'), 'w'), false, 'pinned');
  assert.equal(text(C.unpack('wKe1 wNg1 bKe8'), C.unpackMove('g1f3')), 'N-KB3'); assert.equal(text(C.unpack('wKe1 bNg8 bKa8'), C.unpackMove('g8f6')), 'Nf6'); assert.equal(text(C.unpack('wKa1 bPe5 wPd4 bKa8'), C.unpackMove('e5d4')), 'e×d4');
});

test('the ends: a stalemate in three moves each, and no pawn still at home', () => {
  assert.ok(ENDS.length >= 12);
  for (const e of ENDS) {
    let b = C.unpack(e.at); assert.ok(!C.inCheck(b, 'w') && !C.inCheck(b, 'b'));
    for (const [i, t] of e.best.split(' ').entries()) { assert.ok(!C.stuck(b, i % 2 ? 'w' : 'b')); assert.ok(C.legal(b, C.unpackMove(t), i % 2 ? 'w' : 'b'), t); b = C.play(b, C.unpackMove(t)); }
    assert.equal(e.best.split(' ').length, 6); assert.ok(C.isStalemate(b, 'b'));
    for (const w of e.at.split(' ')) if (w[1] === 'P') assert.ok(w[3] !== (w[0] === 'w' ? '2' : '7') && w[3] > '1' && w[3] < '8', `${w}: a pawn at home would have its double step`);
  }
});

test('the score sheets can be read in only one way, coffee and all, and end where the postcards end', () => {
  for (const e of ENDS) {
    for (const s of e.sheets) {
      const ms = s.moves.split(' ').map(C.unpackMove), lines = []; let b = C.unpack(s.start); for (const m of ms) { lines.push(text(b, m)); b = C.play(b, m); }
      assert.equal(ms.length, 10); assert.equal(C.pack(b), C.pack(C.unpack(e.at)));
      let n = 0; const go = (x, k) => { if (n > 1) return; if (k === 10) { n++; return; } for (const m of C.moves(x, k % 2 ? 'w' : 'b')) if (s.smudged.includes(k) || text(x, m) === lines[k]) go(C.play(x, m), k + 1); }; go(C.unpack(s.start), 0);
      assert.equal(n, 1, s.start); assert.equal(s.smudged.filter((k) => k % 2).length, 1); assert.equal(s.smudged.length, 2);
    }
    for (const s of e.cards) {
      const ms = s.moves.split(' ').map(C.unpackMove); let n = 0; const used = new Set();
      const go = (x, k) => { if (k === 10) { n++; assert.equal(C.pack(x), C.pack(C.unpack(e.at))); return; } for (let i = k % 2; i < 10; i += 2) { if (used.has(i) || !C.legal(x, ms[i], k % 2 ? 'w' : 'b')) continue; used.add(i); go(C.play(x, ms[i]), k + 1); used.delete(i); } }; go(C.unpack(s.start), 0);
      assert.equal(n, 1, s.start);
    }
  }
});

test('the blind boards: exactly one move mates', () => {
  assert.ok(MATES.length >= 30 && HELPS.length >= 20);
  for (const [at, best] of MATES) { const m = mates(C.unpack(at), 'w'); assert.equal(m.length, 1); assert.equal(C.packMove(m[0]), best); }
  for (const [at, best] of HELPS) { const b = C.unpack(at), all = C.moves(b, 'b').flatMap((m) => mates(C.play(b, m), 'w').map((q) => `${C.packMove(m)} ${C.packMove(q)}`)); assert.deepEqual(all, [best]); }
});

test('the glass: only one way fits the numbers (a few of them searched all the way)', () => {
  for (const g of GLASS) { assert.equal(g.clues.split(' ').length, 10); const taken = g.at.split(' ').map((w) => w.slice(2)); assert.equal(new Set([...taken, ...g.clues.split(' ')]).size, 16); }
  for (const g of GLASS.slice(0, 3)) {
    const game = { glass: g }, sol = D.glassSolution(game), want = D.glassCounts(sol), clues = D.glassClues(game), men = D.GLASS_MEN(game), free = [...Array(36).keys()].filter((i) => !clues.includes(i));
    // for each color, the places that could fit if nobody were in the way (too many looks can't be mended, too few can't either)
    const fits = (c) => { const [a, b, d] = men.filter((k) => k[0] === c), out = []; const most = (k) => free.map((i) => { const x = Array(36).fill(''); x[i] = k; const n = D.glassCounts(x)[c]; return clues.map((q) => n[q]); }), A = most(a), B = most(b), Z = most(d); for (let i = 0; i < free.length; i++) for (let j = 0; j < free.length; j++) if (i !== j) for (let k = 0; k < free.length; k++) if (k !== i && k !== j && clues.every((q, u) => A[i][u] + B[j][u] + Z[k][u] >= want[c][q])) out.push([free[i], free[j], free[k]]); return out; };
    const W = fits('w'), B = fits('b'); if (W.length * B.length > 4e6) continue; let n = 0;
    for (const w of W) for (const q of B) { if (q.some((i) => w.includes(i))) continue; const x = Array(36).fill(''); w.forEach((i, k) => { x[i] = men[k]; }); q.forEach((i, k) => { x[i] = men[3 + k]; }); const c = D.glassCounts(x); if (clues.every((i) => c.w[i] === want.w[i] && c.b[i] === want.b[i])) n++; }
    assert.equal(n, 1);
  }
});

test('the floor: nobody gets across at first, and the known way works', () => {
  assert.ok(CROSS.length >= 6);
  for (const [at, best] of CROSS) {
    let b = C.unpack(at); const seen = { w: D.walkable(b, 'w'), b: D.walkable(b, 'b') }, done = { w: false, b: false };
    assert.ok(!seen.w.across && !seen.b.across);
    let where = { w: null, b: null }; // the squares each could have walked to by now
    for (const [i, t] of ['', ...best.split(' ')].entries()) {
      if (t) { const m = C.unpackMove(t); assert.equal(b[m[0]][0], i % 2 ? 'w' : 'b'); assert.ok(C.reach(b, m[0]).includes(m[1]) && !b[m[1]]); b = C.play(b, m); }
      for (const c of ['w', 'b']) { const keep = [...(where[c] ?? [])].filter((s) => !b[s] && !C.attacked(b, s, C.other(c))), a = D.walkable(b, c), k = D.walkable(b, c, keep); where[c] = new Set([...a.squares, ...k.squares]); if (a.across || k.across) done[c] = true; }
    }
    assert.ok(done.w && done.b, at);
  }
});

test('fifty shuffled games are whole', () => {
  for (let s = 1; s <= 50; s++) {
    const p = R.createPuzzle(rng(s * 977)), g = p.game;
    assert.equal(g.stitch.path.length, g.stitch.text.length); assert.equal(new Set(g.stitch.path).size, g.stitch.path.length);
    g.stitch.path.forEach((q, i) => { const b = Array(64).fill(''); b[q] = 'wN'; const next = C.guards(b, q).filter((t) => g.stitch.path.includes(t)); assert.deepEqual(new Set(next), new Set([g.stitch.path[i - 1], g.stitch.path[i + 1]].filter((x) => x !== undefined))); if (i) assert.notEqual(C.isLight(q), C.isLight(g.stitch.path[i - 1])); });
    assert.equal(C.pack(D.boardOf(g.men, g.crossAt)), C.pack(C.unpack(g.cross.at))); assert.equal(C.pack(D.boardOf(g.men, g.endAt)), C.pack(C.unpack(g.end.at))); assert.ok(g.men.length <= 16, String(g.men.length));
    assert.equal(mates(C.unpack(g.mates[0].at), 'w').length, 1); assert.equal(mates(C.unpack(g.mates[1].at), 'b').length, 1);
    const lines = D.sheetLines(g); assert.equal(lines.length, 10); assert.ok(lines.every((l) => l.text && !/undefined/.test(l.text)));
    assert.deepEqual([...g.cards.deal].sort(), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]); assert.equal(g.marks.length, 6);
    assert.ok(!D.walkable(C.unpack(g.cross.at), 'w').across && !D.walkable(C.unpack(g.cross.at), 'b').across);
    const w = D.track(g.sheet.start, g.sheet.moves.split(' ')); assert.equal(C.pack(D.boardOf(w.men, w.at)), C.pack(C.unpack(g.end.at)));
  }
});

// ---------- The puzzles, through the rules ----------
const solveWall = (G) => { let r; G.g.sheet.moves.split(' ').forEach((t, i) => { const c = i % 2 ? 'w' : 'b'; r = ok(G.at(c, D.STAND(c), 'wall-move', mv(t))); }); return r; };
const solveGlass = (G) => { D.glassSolution(G.g).forEach((k, i) => { if (!k) return; ok(G.at(k[0], D.RACK(k[0], 1), 'glass-take', { man: k })); ok(G.at(k[0], D.RING(k[0]), 'glass-put', { cell: i })); }); return ok(G.at('w', D.RING('w'), 'glass-ring')); };
const solveBlind = (G) => { const [a, b, h] = G.g.mates; ok(G.at('w', D.TABLE('w'), 'blind-move', mv(a.best))); ok(G.at('b', D.TABLE('b'), 'blind-move', mv(b.best))); const [x, y] = h.best.split(' '); ok(G.at('b', D.TABLE('b'), 'blind-move', mv(x))); return ok(G.at('w', D.TABLE('w'), 'blind-move', mv(y))); };
const solveCross = (G) => { G.stand('p0', D.SPAWN('w')); G.stand('p1', D.SPAWN('b')); G.g.cross.best.split(' ').forEach((t) => { const c = G.p.floor.turn; ok(G.do(G.who(c), 'floor-move', mv(t))); }); ok(G.at('w', D.SPAWN('b'), 'across')); return ok(G.at('b', D.SPAWN('w'), 'across')); };
const solveFlag = (G) => { ok(G.at('w', D.PLUNGER('w'), 'plunger')); G.stand('p1', D.PLUNGER('b')); for (let i = 0; i < 6; i++) { const c = R.flagTurn(G.p), want = G.g.marks[i] / 360 * D.FLAG.turn; G.wait(want - (G.now() - G.p.flag.at) - 50); ok(G.do(G.who(c), 'plunger', { at: G.now() + 50 })); } };
const solveCards = (G) => { for (let i = 0; i < 10; i++) { const c = i % 2 ? 'w' : 'b'; ok(G.at(c, D.shelfAt(G.g.cards.deal.indexOf(i)), 'card-take', { card: i })); ok(G.at(c, D.pegAt(i), 'card-hang', { peg: i })); } return ok(G.at('b', D.CARD_BELL, 'card-ring')); };

test('a whole game, start to handshake', () => {
  for (const seed of [3, 8, 21, 99, 400]) {
    const G = game(seed); assert.equal(R.stageOf(G.p), 'apart'); no(G.do('p0', 'floor-move', mv('a1a2')), 'brakes');
    assert.equal(solveWall(G).job, 'wall'); assert.equal(solveGlass(G).job, 'glass'); assert.equal(solveBlind(G).job, 'blind'); assert.equal(R.stageOf(G.p), 'cross');
    assert.equal(solveCross(G).job, 'cross'); assert.equal(R.stageOf(G.p), 'free'); assert.ok(G.p.floor.at.every((s) => s === null));
    const { side, item } = G.g.hide; assert.equal(ok(G.at('b', D.hideAt(side, HIDES[item].id), 'look-in', { side, item })).job, 'stitch');
    no(G.at('w', D.LOCK, 'unlock'), 'time-lock'); solveFlag(G); assert.ok(G.p.done.flag); ok(G.at('w', D.LOCK, 'unlock')); assert.equal(R.stageOf(G.p), 'cards');
    assert.equal(solveCards(G).job, 'cards'); assert.equal(R.stageOf(G.p), 'draw'); assert.equal(C.pack(R.floorBoard(G.p)), C.pack(R.wallBoard(G.p)), 'the postcards end where the match does');
    let r; G.stand('p0', D.SPAWN('w')); G.stand('p1', D.SPAWN('b')); G.g.end.best.split(' ').forEach((t, i) => { r = ok(G.do(i % 2 ? 'p0' : 'p1', 'floor-move', mv(t))); }); assert.equal(r.job, 'draw');
    no(G.do('p0', 'shake'), 'come-closer'); G.stand('p0', [0, 0, 0.7]); G.stand('p1', [0, 0, -0.7]); assert.ok(ok(G.do('p0', 'shake')).offered); assert.ok(ok(G.do('p1', 'shake')).won); assert.ok(G.p.won && G.room.escapedAt);
    const c = R.clockNow(G.p, G.now() + 1e6); assert.ok(c.w > 0 && c.b > 0); assert.ok(Math.abs(c.w + c.b - (G.room.escapedAt - G.room.startedAt)) < 5); no(G.do('p0', 'plunger'), 'finished');
  }
});

test('hands off the other color', () => {
  const G = game(11), first = G.g.sheet.moves.split(' ')[0], man = D.GLASS_MEN(G.g)[3];
  no(G.at('w', D.STAND('w'), 'wall-move', mv(first)), 'not-yours'); no(G.at('w', D.RACK('w', 1), 'glass-take', { man }), 'not-yours');
  const b = C.unpack(G.g.mates[0].at), black = b.findIndex((k) => k[0] === 'b'); no(G.at('w', D.TABLE('w'), 'blind-move', { from: black, to: black + 1 }), 'not-yours');
  R.skipTo(G.room, 'cross'); const c = G.p.floor.turn, theirs = R.floorBoard(G.p).findIndex((k) => k && k[0] !== c); no(G.do(G.who(c), 'floor-move', { from: theirs, to: 0 }), 'not-yours');
  R.skipTo(G.room, 'cards'); no(G.at('w', D.shelfAt(5), 'card-take', { card: G.g.cards.deal[5] }), 'not-yours');
});

test('wrong answers cost 10, 20, 30 seconds, and the wall can be taken back', () => {
  const G = game(17); solveBlindWrong(G);
  const t = G.g.sheet.moves.split(' '); ok(G.at('b', D.STAND('b'), 'wall-move', mv(t[0]))); no(G.do('p1', 'wall-move', mv(t[2])), 'not-your-turn'); ok(G.at('w', D.STAND('w'), 'wall-back')); assert.equal(G.p.wall.length, 0); no(G.do('p0', 'wall-back'), 'nothing-back');
});
function solveBlindWrong(G) {
  const b = C.unpack(G.g.mates[0].at), bad = C.moves(b, 'w').find((m) => C.packMove(m) !== G.g.mates[0].best); let left = [];
  for (let i = 0; i < 4; i++) { const r = no(G.at('w', D.TABLE('w'), 'blind-move', { from: bad[0], to: bad[1] })); assert.match(r.reason, /^blind-/); const j = no(G.do('p0', 'blind-move', { from: bad[0], to: bad[1] }), 'jammed'); left.push(j.left); G.wait(31000); }
  assert.deepEqual(left, [10, 20, 30, 30]);
}

test('in the third blind board Black\'s move is only judged with White\'s', () => {
  const G = game(23); G.p.blind.round = 2; const h = G.g.mates[2], b = C.unpack(h.at), bad = C.moves(b, 'b').find((m) => !h.best.startsWith(C.packMove(m)) && C.moves(C.play(b, m), 'w').length);
  no(G.at('w', D.TABLE('w'), 'blind-move', mv(h.best.split(' ')[1]))); ok(G.at('b', D.TABLE('b'), 'blind-move', { from: bad[0], to: bad[1] })); const w = C.moves(C.play(b, bad), 'w')[0]; no(G.at('w', D.TABLE('w'), 'blind-move', { from: w[0], to: w[1] })); assert.equal(G.p.blind.half, null);
});

test('the glass: numbers stay free, wrong is wrong, pieces come off again', () => {
  const G = game(31), g = G.g, k = D.GLASS_MEN(g)[0], sol = D.glassSolution(g), clues = D.glassClues(g);
  no(G.at('w', D.RING('w'), 'glass-ring'), 'glass-missing'); ok(G.at('w', D.RACK('w', 1), 'glass-take', { man: k })); no(G.at('w', D.RING('w'), 'glass-put', { cell: clues[0] }), 'numbered');
  const empty = [...Array(36).keys()].find((i) => !clues.includes(i) && !sol[i]); ok(G.do('p0', 'glass-put', { cell: empty })); ok(G.do('p0', 'glass-take', { man: k })); ok(G.do('p0', 'put-back')); assert.equal(G.p.glass[k], null);
  sol.forEach((m, i) => { if (!m) return; ok(G.at(m[0], D.RACK(m[0], 1), 'glass-take', { man: m })); ok(G.at(m[0], D.RING(m[0]), 'glass-put', { cell: m === k ? empty : i })); }); no(G.at('w', D.RING('w'), 'glass-ring'), 'glass-wrong');
});

test('crossing: turns, no taking, nobody under a piece, and only the far side counts', () => {
  const G = game(41); R.skipTo(G.room, 'cross'); const c = G.p.floor.turn, o = C.other(c), m = C.unpackMove(G.g.cross.best.split(' ')[0]);
  no(G.do(G.who(o), 'floor-move', { from: R.floorBoard(G.p).findIndex((k) => k && k[0] === o), to: 0 }), 'not-your-turn');
  G.stand('p0', D.squareAt(m[1])); no(G.do(G.who(c), 'floor-move', { from: m[0], to: m[1] }), 'somebody-there'); G.stand('p0', D.SPAWN('w'));
  const b = R.floorBoard(G.p); for (let s = 0; s < 64; s++) if (b[s] && b[s][0] === c) for (const t of C.reach(b, s)) if (b[t]) no(G.do(G.who(c), 'floor-move', { from: s, to: t }), 'cannot-go');
  no(G.at('w', D.SPAWN('w'), 'across'), 'too-far'); ok(G.at('w', D.SPAWN('b'), 'across')); assert.ok(!G.p.done.cross);
});

test('crossing: the pieces can go back to the start, once everybody is off the squares', () => {
  const G = game(43); R.skipTo(G.room, 'cross'); G.stand('p0', D.SPAWN('w')); G.stand('p1', D.SPAWN('b')); const c = G.p.floor.turn; no(G.at(c, D.STAND(c), 'floor-again'), 'nothing-back');
  ok(G.do(G.who(c), 'floor-move', mv(G.g.cross.best.split(' ')[0]))); G.stand('p1', D.squareAt(0)); no(G.at('w', D.STAND('w'), 'floor-again'), 'off-first');
  G.stand('p1', D.SPAWN('b')); ok(G.at('w', D.STAND('w'), 'floor-again')); assert.deepEqual(G.p.floor.at, G.g.crossAt); assert.equal(G.p.floor.turn, c); assert.equal(G.p.floor.moves, 0);
});

test('standing on the floor: guarded squares ring, corners are let go', () => {
  const b = C.unpack('bRa4'); const [x, , z] = D.squareAt(C.sq('e4'));
  assert.equal(D.caught(b, 'w', x, z), C.sq('e4')); assert.equal(D.caught(b, 'b', x, z), null); assert.equal(D.caught(b, 'w', x + 0.6, z + 0.6), null); assert.equal(D.caught(b, 'w', x + 0.6, z), C.sq('e4')); assert.equal(D.caught(b, 'w', x, z + 1.6), null);
});

test('the clock: a miss costs one, and your own hand only', () => {
  const G = game(51); R.skipTo(G.room, 'free'); ok(G.at('w', D.PLUNGER('w'), 'plunger')); no(G.at('b', D.PLUNGER('b'), 'plunger'), 'not-your-hand');
  G.wait(100); assert.equal(ok(G.do('p0', 'plunger')).flag, 'miss'); assert.equal(G.p.flag.n, 0); G.wait(G.g.marks[0] / 360 * D.FLAG.turn - 50); assert.equal(ok(G.do('p0', 'plunger')).flag, 'hit'); assert.equal(R.flagTurn(G.p), 'b'); G.wait(200); ok(G.do('p1', 'plunger')); assert.equal(G.p.flag.n, 0);
  assert.equal(ok(G.do('p1', 'ding')).ding, 'b');
});

test('the key: wrong guesses cost, and only after the crossing', () => {
  const G = game(61), { side, item } = G.g.hide, other = (item + 1) % HIDES.length; no(G.at('w', D.hideAt('w', HIDES[0].id), 'look-in', { side: 'w', item: 0 }), 'not-yet'); R.skipTo(G.room, 'free');
  no(G.at('w', D.hideAt(side, HIDES[other].id), 'look-in', { side, item: other }), 'no-key'); no(G.at('w', D.hideAt(side, HIDES[item].id), 'look-in', { side, item }), 'jammed'); no(G.at('w', D.LOCK, 'unlock'), 'need-key'); G.wait(11000); ok(G.at('w', D.hideAt(side, HIDES[item].id), 'look-in', { side, item }));
});

test('the postcards: your own, on your own pegs, and they can trade places', () => {
  const G = game(71); R.skipTo(G.room, 'cards'); const at = (i) => D.shelfAt(G.g.cards.deal.indexOf(i));
  ok(G.at('w', at(3), 'card-take', { card: 3 })); no(G.at('w', D.pegAt(0), 'card-hang', { peg: 0 }), 'wrong-peg'); ok(G.at('w', D.pegAt(1), 'card-hang', { peg: 1 })); ok(G.at('w', at(1), 'card-take', { card: 1 })); assert.ok(ok(G.at('w', D.pegAt(1), 'card-hang', { peg: 1 })).swapped); assert.deepEqual(G.p.hands.p0, { card: 3 });
  no(G.at('w', D.CARD_BELL, 'card-ring'), 'cards-missing'); ok(G.do('p0', 'put-back')); assert.ok(R.cardHome(G.p, 3));
});

test('the last game: it starts again when it doesn\'t end in a draw, and can be set back', () => {
  const G = game(81); R.skipTo(G.room, 'draw'); let r;
  for (let i = 0; i < 6 && !G.p.done.draw; i++) { const c = G.p.floor.turn, b = R.floorBoard(G.p), best = G.g.end.best.split(' ')[i], m = C.moves(b, c).find((q) => { const x = C.play(b, q); return C.packMove(q) !== best && !C.stuck(x, C.other(c)); }); r = G.do(G.who(c), 'floor-move', { from: m[0], to: m[1] }); }
  no(r, 'not-a-draw'); assert.equal(C.pack(R.floorBoard(G.p)), C.pack(C.unpack(G.g.end.at))); assert.equal(G.p.floor.turn, 'b'); no(G.do('p1', 'floor-move', mv(G.g.end.best.split(' ')[0])), 'jammed'); G.wait(11000); ok(G.do('p1', 'floor-move', mv(G.g.end.best.split(' ')[0]))); ok(G.at('w', D.STAND('w'), 'floor-again')); assert.equal(G.p.floor.moves, 0);
});

test('coming and going: the free color is waiting', () => {
  const G = game(91), { room, p } = G; R.skipTo(room, 'cards'); ok(G.at('w', D.shelfAt(G.g.cards.deal.indexOf(3)), 'card-take', { card: 3 }));
  room.players.delete('p0'); R.onLeave(room, 'p0'); assert.ok(R.cardHome(p, 3)); const n = { id: 'p7', slot: 0, name: 'new' }; n.position = R.spawn(room, n); room.players.set('p7', n); R.onJoin(room, n, G.now()); assert.equal(R.colorOf(p, 'p7'), 'w'); assert.ok(n.position[2] > 0);
});

test('hints for every puzzle at every stage, and the wall of silly requests', () => {
  for (const st of R.STAGES.slice(0, 5)) { const G = game(101); R.skipTo(G.room, st); for (const k of R.availableHints(G.p)) { for (const l of [1, 2, 3]) { const t = D.hintText(G.p, k, l); assert.ok(t?.length > 20 && !/undefined|null/.test(t), `${st} ${k} ${l}`); assert.equal(ok(G.do('p0', 'hint', { puzzle: k })).level, l); } no(G.do('p0', 'hint', { puzzle: k }), 'no-hint'); } }
  assert.equal(HINTS.length, 8); assert.equal(POSTCARDS.length, 10);
  for (const st of R.STAGES) { const G = game(7); R.skipTo(G.room, st); for (const a of ['wall-move', 'wall-back', 'glass-take', 'glass-put', 'glass-ring', 'blind-move', 'floor-move', 'floor-again', 'caught', 'across', 'look-in', 'plunger', 'ding', 'unlock', 'card-take', 'card-hang', 'card-ring', 'shake', 'read', 'hint', 'put-back', 'x']) for (const pay of [undefined, null, {}, { from: -1, to: 99 }, { from: 'a', to: null }, { man: '__proto__' }, { man: 'constructor' }, { cell: 1.5 }, { card: 77 }, { peg: -2 }, { side: 'q', item: 3 }, { note: 'toString' }, { puzzle: 'constructor' }, { at: 'now' }, { at: Infinity }]) { const r = R.act(G.room, 'p0', a, pay, G.now()); assert.equal(typeof r.ok, 'boolean'); JSON.stringify(G.p); } R.act(G.room, 'nobody', 'tick', {}, 1); }
});
