// Guest Star: every puzzle has the answer it should have (and only that one), can be solved by
// players going through the real actions, and nobody can get stuck.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../client/maps/guest-star/data.js';
import * as R from '../client/maps/guest-star/rules.js';

function party(n = 3) {
  const room = { players: new Map(), puzzle: R.createPuzzle(), startedAt: null, escapedAt: null };
  for (let i = 0; i < n; i++) { const pl = { id: `p${i}`, slot: i }; pl.position = R.spawn(room, pl); room.players.set(pl.id, pl); R.onJoin(room, pl, 1000); }
  return room;
}
const go = (room, id, at) => { room.players.get(id).position = [at[0], 1.6, at[2]]; };
const ok = (r) => { assert.equal(r.ok, true, JSON.stringify(r)); return r; };
function standAll(room, now) {
  R.gapsNow(room).forEach((g, i) => go(room, `p${i}`, D.cellAt(g)));
  assert.equal(R.act(room, 'p0', 'tick', {}, now).stand, 'still');
  assert.equal(R.act(room, 'p0', 'tick', {}, now + 1000).stand, undefined);
  return R.act(room, 'p0', 'tick', {}, now + D.STAND_MS + 10).stand;
}

test('it starts with three people, all in the hall, on solid floor', () => {
  const room = party(2);
  assert.equal(room.startedAt, null);
  const pl = { id: 'p2', slot: 2 }; pl.position = R.spawn(room, pl); room.players.set('p2', pl); R.onJoin(room, pl, 5);
  assert.equal(room.startedAt, 5);
  for (const s of D.SPAWNS) assert.equal(D.roomAt(s.at), 'hall');
  assert.equal(new Set(D.SPAWNS.map((s) => s.at.join())).size, 8);
  // nobody starts the game standing in a gap by accident
  for (let n = 3; n <= 8; n++) { const on = D.SPAWNS.slice(0, n).map((s) => D.cellOf(s.at)); assert.ok(!D.gapsFor(0, n).every((g) => on.includes(g))); }
});

test('the star floor: each pattern keeps its symmetry, and the gaps are the only way to mend it', () => {
  for (const [n, round] of D.ROUNDS.entries()) {
    const full = D.fullPattern(n);
    for (const i of full) for (const j of D.orbit(round.turn, i)) assert.ok(full.has(j));
    assert.equal(new Set(round.gaps).size, 8);
    for (let people = 1; people <= 8; people++) {
      const gaps = D.gapsFor(n, people), lit = [...full].filter((i) => !gaps.includes(i));
      assert.ok(gaps.length <= people && gaps.every((g) => full.has(g)));
      // mending what's lit gives the full pattern back: so the gaps can be worked out
      const mended = new Set(lit.flatMap((i) => D.orbit(round.turn, i)));
      assert.deepEqual([...mended].sort(), [...full].sort());
    }
  }
  assert.equal(D.gapCount(3), 3); assert.equal(D.gapCount(4), 3); assert.equal(D.gapCount(8), 6);
});

test('standing in the gaps opens the house; stepping off starts the count again', () => {
  const room = party(3);
  D.gapsFor(0, 3).forEach((g, i) => go(room, `p${i}`, D.cellAt(g)));
  assert.equal(R.act(room, 'p1', 'tick', {}, 100).stand, 'still');
  go(room, 'p2', [0, 0, 0]);
  assert.equal(R.act(room, 'p1', 'tick', {}, 2900).stand, 'broken');
  assert.equal(room.puzzle.phase, 'floor1');
  assert.equal(R.doorOpen(room.puzzle, 'hall-n'), false);
  assert.equal(standAll(room, 5000), 'opened');
  for (const d of D.DOORS) assert.equal(R.doorOpen(room.puzzle, d.id), d.a === 'hall');
});

test('corner chambers open when either chamber beside them is put right', () => {
  for (const [k, corners] of Object.entries({ rings: ['ne'], tiles: ['ne', 'se'], scribe: ['se', 'sw'], peace: ['sw'] })) {
    const room = party(3); R.skipTo(room, k);
    for (const c of ['ne', 'se', 'sw', 'nw']) assert.equal(R.roomOpen(room.puzzle, c), corners.includes(c), `${k} ${c}`);
  }
});

test('the three rings: one picture fits, two settings show it, and the start is not one', () => {
  const good = [];
  for (let a = 0; a < 24; a++) for (let b = 0; b < 24; b++) for (let c = 0; c < 24; c++) if (D.starsCovered([a, b, c]).every(Boolean)) good.push([a, b, c].join());
  assert.deepEqual(good.sort(), ['1,20,16', '23,4,16']);
  const room = party(3); R.skipTo(room, 'rooms');
  assert.equal(R.act(room, 'p0', 'crank', { ring: 0, dir: 1 }).reason, 'too-far');
  D.RINGS_SOLVED.forEach((want, i) => { go(room, 'p0', D.CRANKS[i]); while (room.puzzle.rings[i] !== want) ok(R.act(room, 'p0', 'crank', { ring: i, dir: 1 })); });
  assert.equal(room.puzzle.done.rings, true);
  assert.equal(R.act(room, 'p0', 'crank', { ring: 2, dir: 1 }).reason, 'already-done');
});

test('the broken panel has exactly one answer', () => {
  let n = 0; const panel = Array(9).fill(null), used = new Set();
  (function next(i) {
    if (i === 9) { n++; assert.ok(R.panelFits(panel)); return; }
    const r = Math.floor(i / 3), c = i % 3;
    for (let t = 0; t < 9; t++) for (let q = 0; q < 4; q++) {
      if (used.has(t)) continue;
      if (D.edgeOf(t, q, 0) !== (r ? D.edgeOf(...panel[i - 3], 2) : D.FRAME.n[c]) || D.edgeOf(t, q, 3) !== (c ? D.edgeOf(...panel[i - 1], 1) : D.FRAME.w[r])) continue;
      if ((r === 2 && D.edgeOf(t, q, 2) !== D.FRAME.s[c]) || (c === 2 && D.edgeOf(t, q, 1) !== D.FRAME.e[r])) continue;
      panel[i] = [t, q]; used.add(t); next(i + 1); used.delete(t); panel[i] = null;
    }
  })(0);
  assert.equal(n, 1);
  assert.ok(R.panelFits(D.TILES_ANSWER));
});

test('tiles are carried one at a time, turned in the hand or in the panel, and go back if you leave', () => {
  const room = party(3), p = room.puzzle; R.skipTo(room, 'rooms');
  D.TILES_ANSWER.forEach(([t, turn], i) => {
    go(room, 'p0', D.TILE_HOMES[t]); ok(R.act(room, 'p0', 'take-tile', { tile: t }));
    assert.equal(R.act(room, 'p0', 'take-tile', { tile: (t + 1) % 9 }).reason, 'hands-full');
    go(room, 'p1', D.TILE_HOMES[t]); assert.equal(R.act(room, 'p1', 'take-tile', { tile: t }).reason, 'someone-else');
    if (i % 2) while (p.hands.p0.turn !== turn) ok(R.act(room, 'p0', 'turn-tile'));
    go(room, 'p0', [14, 0, 0]); ok(R.act(room, 'p0', 'set-tile', { place: i }));
    while (!p.done.tiles && p.panel[i][1] !== turn) ok(R.act(room, 'p0', 'turn-tile', { place: i }));
  });
  assert.equal(p.done.tiles, true);
  const again = party(3); R.skipTo(again, 'rooms'); go(again, 'p0', D.TILE_HOMES[4]); R.act(again, 'p0', 'take-tile', { tile: 4 });
  again.players.delete('p0'); R.onLeave(again, 'p0'); assert.ok(R.tileLoose(again.puzzle, 4));
  for (const h of D.TILE_HOMES) assert.ok(['hall', 'n', 'e', 's', 'w'].includes(D.roomAt(h)), 'every tile is in a room that opens first');
});

test('the long argument has exactly one peaceful seating', () => {
  const kinds = D.PIECES.map((x) => x.kind), found = new Set(), board = Array(25).fill(null);
  (function seat(i) {
    if (i === 8) { if (!R.quarrels(board).length) found.add(board.map((x) => (x ? D.PIECE[x].kind : '-')).join()); return; }
    for (const s of D.CUSHIONS) {
      if (board[s] || (i && kinds[i - 1] === kinds[i] && s < board.indexOf(D.PIECES[i - 1].id))) continue;
      board[s] = D.PIECES[i].id;
      if (!R.quarrels(board).some(([a, b]) => D.PIECE[board[a]].kind !== 'chariot' || Math.abs(a - b) === 1 || Math.abs(a - b) === 5)) seat(i + 1);
      board[s] = null;
    }
  })(0);
  assert.deepEqual([...found], [Array.from({ length: 25 }, (_, i) => D.PEACE[i] ?? '-').join()]);
});

test('seating the pieces: cushions only, and a full board that still argues says so', () => {
  const room = party(3), p = room.puzzle; R.skipTo(room, 'rooms');
  const take = (id) => { const s = p.board.indexOf(id); go(room, 'p1', s < 0 ? D.pieceHome(D.PIECES.indexOf(D.PIECE[id])) : D.squareAt(s)); ok(R.act(room, 'p1', 'take-piece', { piece: id })); };
  const set = (sq) => { go(room, 'p1', D.squareAt(sq)); return R.act(room, 'p1', 'set-piece', { square: sq }); };
  take('king'); assert.equal(set(12).reason, 'no-cushion'); ok(set(4));
  const left = D.PIECES.map((x) => x.id).filter((x) => x !== 'king'), at = Object.entries(D.PEACE).filter(([, k]) => k !== 'king').map(([s, k]) => [Number(s), left.splice(left.findIndex((x) => D.PIECE[x].kind === k), 1)[0]]);
  // swap a horse and an elephant first: everyone's seated, and it's not right yet
  const h = at.find(([, x]) => x === 'horse1'), e = at.find(([, x]) => x === 'elephant1');
  [h[1], e[1]] = [e[1], h[1]];
  let last; for (const [s, x] of at) { take(x); last = set(s); ok(last); }
  assert.equal(last.arguing, true); assert.equal(p.done.peace, false);
  take(h[1]); go(room, 'p2', D.squareAt(e[0])); ok(R.act(room, 'p2', 'take-piece', { piece: e[1] }));
  ok(set(e[0])); go(room, 'p2', D.squareAt(h[0])); assert.equal(R.act(room, 'p2', 'set-piece', { square: h[0] }).chamber, 'peace');
});

test('the scribe draws what he is told, and only the plate\'s six strokes are right', () => {
  const room = party(3); R.skipTo(room, 'rooms'); go(room, 'p0', D.SCRIBE);
  assert.equal(R.act(room, 'p0', 'draw', { strokes: [] }, 1).reason, 'no-pegs');
  ok(R.act(room, 'p0', 'draw', { strokes: [1, 4, 5] }, 1000));
  assert.equal(R.act(room, 'p0', 'draw', { strokes: D.ROSETTE }, 2000).left, 5);
  assert.equal(ok(R.act(room, 'p0', 'draw', { strokes: [...D.ROSETTE].reverse() }, 8000)).chamber, 'scribe');
});

test('two shadows: thirteen bricks are just enough', () => {
  assert.equal(D.SHADOWS_ANSWER.reduce((a, b) => a + b), D.BRICKS);
  const room = party(3); R.skipTo(room, 'rings'); go(room, 'p0', [12.4, 0, -13]);
  let last; D.SHADOWS_ANSWER.forEach((n, i) => { for (let k = 0; k < n; k++) last = ok(R.act(room, 'p0', 'brick', { stack: i })); });
  assert.equal(last.chamber, 'shadows');
  // every spot can be reached from the open side
  for (let i = 0; i < 25; i++) { const [x, y, z] = D.brickAt(i, 1); const best = Math.min(...[[x, D.PLINTH.edgeZ + 0.35], [D.PLINTH.edgeX - 0.35, z]].map(([a, b]) => Math.hypot(a - x, 1.6 - y, b - z))); assert.ok(best < 2.4, `${i}: ${best}`); }
});

test('the six threads end where the lamps belong; wrong lamps blow out and go home', () => {
  assert.equal(new Set(D.THREAD_ANSWER).size, 6);
  D.THREAD_ANSWER.forEach((s, i) => assert.notEqual(s, D.SIGNS[i][0]));
  const room = party(3), p = room.puzzle; R.skipTo(room, 'tiles');
  const hang = (order) => order.map((s, i) => { go(room, 'p2', D.lampHome(D.SIGNS.findIndex(([k]) => k === s))); ok(R.act(room, 'p2', 'take-lamp', { lamp: s })); go(room, 'p2', D.hookAt(i)); return ok(R.act(room, 'p2', 'hang-lamp', { hook: i })); }).at(-1);
  assert.equal(hang([...D.THREAD_ANSWER].reverse()).out, true);
  assert.ok(p.hooks.every((x) => !x));
  assert.equal(hang(D.THREAD_ANSWER).chamber, 'thread');
});

test('the year wheels: the real calendar, and a wrong guess jams them for a while', () => {
  assert.deepEqual(D.yearSign(1456), { color: 1, animal: 0 }); // red mouse
  assert.deepEqual(D.YEARS_ANSWER, { hazel: { color: 3, animal: 1 }, linus: { color: 2, animal: 6 }, posy: { color: 2, animal: 4 } });
  assert.equal(1456 - 1378, 86 - 8); assert.equal(1378 - 1301, 85 - 8); assert.equal(1456 - 1448, 8);
  const room = party(3); R.skipTo(room, 'scribe'); go(room, 'p0', [-10.9, 0, 14]);
  const wrong = { ...D.YEARS_ANSWER, posy: { color: 0, animal: 0 } };
  assert.equal(R.act(room, 'p0', 'years', { dials: wrong }, 1000).reason, 'years-wrong');
  assert.equal(R.act(room, 'p0', 'years', { dials: D.YEARS_ANSWER }, 5000).reason, 'jammed');
  assert.equal(R.act(room, 'p0', 'years', { dials: D.YEARS_ANSWER }, 17000).chamber, 'years');
});

test('the turning floors: one way to join every line, and the wheels can get there', () => {
  const good = [];
  for (let q = 0; q < 4 ** 7; q++) { const d = Object.fromEntries(D.DISC_IDS.map((k, i) => [k, (q >> (2 * i)) & 3])); if (D.lineCheck(d).ok) good.push(Object.values(d).join('')); }
  assert.deepEqual(good, ['0000000', '0000002']); // (a straight line looks the same turned halfway)
  assert.equal(D.lightReaches(Object.fromEntries(D.DISC_IDS.map((k) => [k, 0]))).length, 7);
  const room = party(3), p = room.puzzle; R.skipTo(room, 'wheels');
  assert.equal(D.lineCheck(p.discs).ok, false);
  let last; for (const k of ['se', 'n', 'e', 'ne', 's', 'sw', 'w']) { go(room, 'p1', D.WHEELS[k]); let n = 0; while (p.discs[k] !== 0 && n++ < 4 && p.phase === 'wheels') last = ok(R.act(room, 'p1', 'wheel', { floor: k })); }
  assert.equal(last.light, true); assert.equal(p.phase, 'wake'); assert.ok(R.doorOpen(p, 'n-nw') && R.doorOpen(p, 'w-nw'));
});

test('the flower roof opens pair by pair from the top; the wrong pair jams it', () => {
  assert.equal(D.roofOrder().length, 4);
  const room = party(3), p = room.puzzle; R.skipTo(room, 'roof');
  const pull = (q, t) => { ['p0', 'p1'].forEach((id, k) => { go(room, id, D.ROPES[q + 4 * k]); ok(R.act(room, id, 'hold-start', { target: `rope${q + 4 * k}` }, t)); }); return R.act(room, 'p2', 'tick', {}, t + D.PULL_MS); };
  const order = D.roofOrder();
  assert.deepEqual(pull(order[3], 1000).roof, { creak: order[3] });
  assert.equal(R.act(room, 'p0', 'hold-start', { target: 'rope1' }, 5000).reason, 'jammed');
  order.forEach((q, i) => { const r = pull(q, 20000 + i * 5000); assert.equal(r.roof.petal, q); assert.equal(Boolean(r.roof.won), i === 3); });
  assert.equal(p.won, true); assert.ok(room.escapedAt);
  // letting go too soon does nothing
  const b = party(3); R.skipTo(b, 'roof'); go(b, 'p0', D.ROPES[1]); go(b, 'p1', D.ROPES[5]);
  R.act(b, 'p0', 'hold-start', { target: 'rope1' }, 0); R.act(b, 'p1', 'hold-start', { target: 'rope5' }, 10); R.act(b, 'p1', 'hold-end', {}, 1000);
  assert.equal(R.act(b, 'p2', 'tick', {}, 9000).roof, undefined);
});

test('a whole game, start to finish, for every party size, and even if most of them leave', () => {
  for (let n = 3; n <= 8; n++) {
    const room = party(n), p = room.puzzle;
    assert.equal(standAll(room, 1000), 'opened');
    for (const k of D.CHAMBER_IDS) { assert.ok(R.availableHints(p).length || R.doneCount(p) === 7); R.skipTo(room, k); }
    assert.equal(p.phase, 'floor2');
    if (n > 5) for (let i = n - 1; i > 0; i--) { room.players.delete(`p${i}`); R.onLeave(room, `p${i}`); }
    assert.equal(standAll(room, 10000), 'turned'); assert.equal(standAll(room, 20000), 'loose'); assert.equal(p.phase, 'wheels');
    R.skipTo(room, 'wake'); go(room, 'p0', D.LINUS_BED); ok(R.act(room, 'p0', 'wake')); assert.equal(p.phase, 'roof');
    if (n > 5) { let t = 30000; for (const q of D.roofOrder()) { go(room, 'p0', D.ROPES[q]); ok(R.act(room, 'p0', 'hold-start', { target: `rope${q}` }, t)); R.act(room, 'p0', 'tick', {}, t += 3000); } assert.equal(p.won, true); }
  }
});

test('hints: three for every part, and they only appear when that part is on', () => {
  for (const h of D.HINTS) for (const l of [1, 2, 3]) assert.ok(D.hintText(h.id, l).length > 10, h.id);
  const room = party(3); assert.deepEqual(R.availableHints(room.puzzle), ['floor1']);
  assert.equal(R.act(room, 'p0', 'hint', { puzzle: 'roof' }).reason, 'no-hint');
  for (const st of ['rooms', 'floor2', 'wheels', 'wake', 'roof']) { const r = party(3); R.skipTo(r, st); for (const k of R.availableHints(r.puzzle)) assert.ok(D.HINTS.some((h) => h.id === k)); assert.ok(R.availableHints(r.puzzle).length); }
});

test('junk from a browser never breaks a rule', () => {
  const room = party(3); R.skipTo(room, 'rooms');
  for (const a of ['crank', 'take-tile', 'turn-tile', 'set-tile', 'take-piece', 'set-piece', 'draw', 'brick', 'take-lamp', 'hang-lamp', 'years', 'wheel', 'wake', 'hold-start', 'hold-end', 'read', 'goat', 'hint', 'nope']) for (const v of [null, -1, 1.5, 99, 'x', '__proto__', {}, []]) {
    const r = R.act(room, 'p0', a, { ring: v, dir: v, tile: v, place: v, piece: v, square: v, strokes: v, stack: v, lamp: v, hook: v, dials: v, floor: v, target: v, note: v, puzzle: v });
    assert.equal(typeof r.ok, 'boolean');
  }
  assert.equal(R.act(room, 'ghost', 'goat').ok, false);
});
