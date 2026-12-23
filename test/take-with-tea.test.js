// Take With Tea (map 23): every puzzle, tested without a browser
import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../client/maps/take-with-tea/data.js';
import { act, availableHints, createPuzzle, effectOf, improper, info, JAM_MS, onJoin, onLeave, skipTo, spawn, stageOf, wrongThings } from '../client/maps/take-with-tea/rules.js';

const seeded = (n) => { let s = n * 7919 + 13; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };
let now = 1_000_000;
function makeRoom(seed = 1, count = 2) {
  const room = { players: new Map(), puzzle: createPuzzle(seeded(seed)) };
  for (let i = 0; i < count; i++) { const pl = { id: `p${i}`, name: `P${i}`, slot: i }; pl.position = spawn(room, pl); room.players.set(pl.id, pl); onJoin(room, pl, now); }
  const p = room.puzzle, at = (id, x, y, z) => { room.players.get(id).position = [x, y + 1.6, z]; };
  const go = (action, payload, id = 'p0') => act(room, id, action, payload, now);
  const good = (r) => { assert.ok(r.ok, r.reason); return r; }, bad = (r, why) => { assert.equal(r.ok, false); assert.equal(r.reason, why); return r; };
  const jar = (x, id = 'p0') => { const [a, , c] = D.jarAt(x); at(id, a + 1, 0, c); return go('fill', { x }, id); };
  const run = (e, back = 0, id = 'p0') => { const [a, , c] = D.engineAt(e, back); at(id, a, 0, c + (back ? 1 : -1)); good(go('load', { e }, id)); now += D.COOK_MS; return good(go('take', { e }, id)); };
  const urn = (i, id = 'p0') => { const [a, , c] = D.urnAt(i); at(id, a, 0, c + 1.2); return go('urn', { i }, id); };
  const cup = (i, id = 'p0') => { good(urn(i, id)); return good(go('drink', {}, id)); };
  const lever = (i, id = 'p0') => { const [a, , c] = D.leverAt(i); at(id, a, 0, c + 1); now += 1500; return go('lever', { i }, id); };
  const sit = () => [...room.players.keys()].forEach((id, i) => { const [a, , c] = D.poufAt(i); at(id, a, D.POUF.h, c); });
  return { room, p, g: p.game, at, go, good, bad, jar, run, urn, cup, lever, sit };
}

test('what the lobby says', () => {
  assert.equal(info.minPlayers, 2); assert.equal(info.maxPlayers, 6); assert.equal(info.difficulty, 8.5); assert.equal(info.look, 'gaslight');
});

test('every shuffle is fair', () => {
  for (let k = 0; k < 250; k++) {
    const g = D.shuffleGame(seeded(k)), r = g.recipes;
    for (const a of g.perms) { assert.deepEqual([...a].sort(), [0, 1, 2, 3, 4, 5]); a.forEach((v, i) => assert.notEqual(v, i)); }
    // the printed half leaves several roads open, and the hidden half exactly one
    assert.ok(D.routes(g.perms, 3, r.feather.end, [], r.feather.start).length >= 3);
    assert.deepEqual(D.routes(g.perms, 3, r.feather.end, [r.feather.clue], r.feather.start), [{ start: r.feather.start, steps: r.feather.steps }]);
    assert.ok(D.routes(g.perms, 4, r.thin.end, [r.thin.before]).length >= 8);
    assert.deepEqual(D.routes(g.perms, 4, r.thin.end, [r.thin.before, r.thin.begin, r.thin.clue]), [{ start: r.thin.start, steps: r.thin.steps }]);
    // only one order of the engines explains the rings
    assert.deepEqual(D.chains(g.perms, g.drank.rims), [g.drank.order]);
    assert.equal(g.drank.rims[g.drank.order[3]], g.drank.end);
    // exactly one good bottle of everything, and no two labels alike
    for (let x = 0; x < 6; x++) { assert.equal(g.shelf.filter((b) => b.x === x && !b.flat).length, 1); assert.equal(g.shelf.filter((b) => b.x === x && b.flat).length, 1); }
    assert.equal(new Set(g.shelf.map((b) => b.label)).size, 12);
    // every way the walls can stand can be reached, and all four takes at least three levers
    for (let w = 0; w < 16; w++) assert.ok(D.turnsFor(g.levers, w));
    assert.ok(D.turnsFor(g.levers, 15).length >= 3);
    assert.equal(new Set(g.cards.map((c) => c.line)).size, 4);
    const w = D.upsetThings(g).filter((v, i) => v !== g.rules[i]).length; assert.ok(w >= 4 && w <= 6);
    for (const id of D.NOTE_IDS) for (const t of [D.NOTES[id].text(g), D.NOTES[id].truth(g)]) { assert.ok(t.length > 10); assert.ok(!/undefined|NaN|\{N\}/.test(t), id); }
    const p = createPuzzle(seeded(k)); for (const h of D.HINTS) for (const n of [1, 2, 3]) { const t = D.hintText(p, h.id, n); assert.ok(t.length > 20 && !/undefined|NaN/.test(t), h.id + n + t); }
  }
});

test('Crisp and the calling cards', () => {
  const { p, g, at, go, good, bad } = makeRoom(3);
  at('p0', ...D.CRISP); good(go('fold', { card: 0, corner: 1 })); good(go('fold', { card: 0, corner: 1 })); assert.equal(p.tray[0], null);
  bad(go('tray'), 'cards-missing');
  const want = g.cards.map((c) => g.code[c.why]);
  want.forEach((k, i) => good(go('fold', { card: i, corner: i ? k : (k + 1) % 4 })));
  bad(go('tray'), 'cards-wrong'); good(go('fold', { card: 0, corner: want[0] }));
  assert.equal(bad(go('tray'), 'jammed').left, 10); now += JAM_MS; good(go('tray')); assert.equal(p.seam, true); assert.equal(stageOf(p), 'works');
  bad(go('fold', { card: 0, corner: 2 }), 'already-done');
});

test('the Works: forward, backward, and what the notebook learns', () => {
  const { room, p, g, at, go, good, bad, jar } = makeRoom(4); skipTo(room, 'works', now);
  bad(go('fill', { x: 2 }), 'too-far'); good(jar(2)); const [a, , c] = D.engineAt(1, 0); bad(go('load', { e: 1 }), 'too-far');
  at('p0', a, 0, 1.5); bad(go('load', { e: 1 }), 'other-side'); at('p0', a, 0, c - 1); good(go('load', { e: 1 }));
  bad(go('take', { e: 1 }), 'cooking'); now += D.COOK_MS; good(jar(0, 'p1')); at('p1', a, 0, c - 1); bad(go('load', { e: 1 }, 'p1'), 'engine-full'); bad(go('take', { e: 1 }, 'p1'), 'hands-full');
  const r = good(go('take', { e: 1 })); assert.equal(r.to, g.perms[1][2]); assert.equal(p.known[1][2], g.perms[1][2]); assert.ok(r.fresh);
  // turned to the parlor it runs backward, and writes the same table
  p.walls[1] = 1; const [b, , d] = D.engineAt(1, 1); at('p0', b, 0, d + 1); good(go('load', { e: 1 })); now += D.COOK_MS; const q = good(go('take', { e: 1 })); assert.equal(q.to, 2); assert.equal(q.fresh, false);
  assert.deepEqual(p.hands.p0.flask.road, [[1, 0], [1, 1]]); good(go('put-away')); bad(go('put-away'), 'empty-handed');
  onLeave(room, 'p1'); assert.equal(p.hands.p1, undefined);
});

test('the three brews: the road counts, not only the end', () => {
  const { room, p, g, good, bad, jar, run, urn, go } = makeRoom(5); skipTo(room, 'works', now);
  const r = g.recipes, brew = (k) => { good(jar(r[k].start)); r[k].steps.forEach((e) => run(e)); };
  bad(urn(0), 'urn-empty'); good(jar(r.candor.start)); bad(urn(0), 'brew-wrong'); assert.equal(p.hands.p0, undefined);
  good(jar(0)); assert.equal(bad(urn(0), 'jammed').left, 10); good(go('put-away')); brew('candor'); now += JAM_MS; good(urn(0)); assert.ok(p.done.candor);
  // the right end by the wrong road
  const other = D.routes(g.perms, 3, r.feather.end, [], r.feather.start).find((x) => x.steps.join() !== r.feather.steps.join()); good(jar(r.feather.start)); other.steps.forEach((e) => run(e)); assert.equal(bad(urn(1), 'brew-wrong').end, true); now += JAM_MS;
  brew('feather'); good(urn(1)); brew('thin'); good(urn(2)); assert.equal(stageOf(p), 'undo');
  good(urn(0)); assert.equal(p.hands.p0.cup, 0); bad(urn(1), 'hands-full'); good(go('drink')); assert.equal(effectOf(p, 'p0', now), 'candor');
  bad(go('read', { note: 'letter' }), 'blank'); good(go('find', { what: 'thin' })); good(go('sober')); bad(go('find', { what: 'thin' }), 'need-candor'); good(go('read', { note: 'letter' }));
});

test('potions wear off, and Thin Air can\'t touch anything', () => {
  const { room, p, good, bad, cup, go, jar } = makeRoom(6); skipTo(room, 'undo', now);
  cup(2); bad(jar(0), 'thin'); bad(go('pat', { who: 'crisp' }), 'thin'); now += D.EFFECT_MS - 1; assert.equal(effectOf(p, 'p0', now), 'thin'); now += 1; const r = go('tick'); assert.ok(r.changed); assert.deepEqual(p.effects, {}); good(jar(0));
});

test('the study and its levers', () => {
  const { room, p, g, at, go, good, bad, lever } = makeRoom(7); skipTo(room, 'undo', now);
  at('p0', 8.5, 0, -5.9); bad(go('latch'), 'from-inside'); at('p0', 10, 0, -5.8); good(go('latch')); assert.ok(p.sash && p.done.study);
  const plan = D.turnsFor(g.levers, 15); plan.forEach((i) => good(lever(i))); assert.deepEqual(p.walls, [1, 1, 1, 1]); assert.equal(go('lever', { i: plan[0] }).reason, 'turning');
  now += 2000; plan.forEach((i) => good(lever(i))); assert.deepEqual(p.walls, [0, 0, 0, 0]);
});

function brewAntidote(k) {
  const { g, at, go, good, run, urn } = k, i = g.shelf.findIndex((b) => b.x === g.drank.end && !b.flat), [x, , z] = D.bottleAt(i);
  at('p0', x, D.GALLERY.y, z + 1); good(go('bottle', { i })); [...g.drank.order].reverse().forEach((e) => run(e, 1)); return urn(3);
}
test('the antidote: old stock, backward, last engine first', () => {
  const k = makeRoom(8), { room, p, g, at, go, good, bad, run, jar, urn } = k; skipTo(room, 'antidote', now);
  const flat = g.shelf.findIndex((b) => b.x === g.drank.end && b.flat), [x, , z] = D.bottleAt(flat);
  at('p0', x, 0, z + 1); bad(go('bottle', { i: flat }), 'too-high'); at('p0', x, D.GALLERY.y, z + 1); good(go('bottle', { i: flat }));
  const e = g.drank.order[3], [ex, , ez] = D.engineAt(e, 1); at('p0', ex, 0, ez + 1); bad(go('load', { e }), 'flat'); assert.equal(p.hands.p0, undefined);
  good(jar(g.drank.end)); [...g.drank.order].reverse().forEach((q) => run(q, 1)); bad(urn(3), 'not-old'); good(go('put-away'));
  good(brewAntidote(k)); assert.equal(stageOf(p), 'company'); const n = wrongThings(p); assert.ok(n >= 4 && n <= 6); bad(urn(3), 'for-the-doctor');
});

test('Lady Pym finds what\'s wrong, one thing at a time, and then just a parlor', () => {
  for (const count of [2, 6]) {
    const k = makeRoom(9, count), { room, p, g, at, go, good, cup, lever, sit } = k; skipTo(room, 'company', now);
    const visit = () => { sit(); go('tick'); now += D.PYM.calm; go('tick'); assert.equal(p.pym.state, 'looking'); now += D.PYM.look; go('tick'); const why = p.pym.why?.[0]; if (p.won) return 'won'; assert.equal(p.pym.state, 'fetching'); now += D.PYM.fetch; go('tick'); assert.equal(p.pym.state, 'out'); return why; };
    assert.equal(visit(), 'panels'); D.turnsFor(g.levers, 15).forEach((i) => good(lever(i)));
    assert.equal(visit(), 'seam'); at('p0', 0, 0, 1); good(go('seam')); assert.equal(visit(), 'hum');
    // shutting the study from inside, and out through the paper
    good(k.urn(2)); at('p0', 10, 0, -5.8); good(go('latch')); assert.equal(p.sash, false); good(go('drink')); assert.equal(visit(), 'glow');
    assert.equal(effectOf(p, 'p0', now), 'thin'); good(go('sober')); good(k.jar(1)); assert.equal(visit(), 'hands'); good(go('put-away'));
    assert.equal(visit(), 'things'); assert.equal(improper(room, now)[1], wrongThings(p));
    D.THINGS.forEach((t, i) => { if (p.things[i] !== g.rules[i]) { at('p0', ...t.at); good(go('thing', { i })); } });
    assert.equal(improper(room, now)[0], 'seats'); assert.equal(visit(), 'won'); assert.ok(p.done.proper); void cup;
    assert.equal(go('seam').reason, 'finished');
  }
});

test('hints: three for everything open, none for what\'s done', () => {
  const { room, p, go, good, bad } = makeRoom(10); assert.deepEqual(availableHints(p), ['cards']); [1, 2, 3].forEach((n) => assert.equal(good(go('hint', { puzzle: 'cards' })).level, n)); bad(go('hint', { puzzle: 'cards' }), 'no-hint'); bad(go('hint', { puzzle: 'company' }), 'no-hint');
  skipTo(room, 'works', now); assert.deepEqual(availableHints(p), ['candor']); skipTo(room, 'candid', now); assert.deepEqual(availableHints(p), ['ink', 'feather', 'thin']); skipTo(room, 'undo', now); assert.deepEqual(availableHints(p), ['ink', 'study', 'drank', 'shelf', 'antidote']); skipTo(room, 'company', now); assert.deepEqual(availableHints(p), ['company']);
});

test('nonsense from the outside changes nothing', () => {
  const { room, p, go } = makeRoom(11); skipTo(room, 'undo', now); const before = JSON.stringify(p);
  for (const a of ['fold', 'fill', 'load', 'take', 'urn', 'drink', 'find', 'bottle', 'lever', 'thing', 'read', 'pat', 'hint', 'whatever']) for (const q of [undefined, null, {}, { x: -1, e: 99, i: 1.5, card: 'a', corner: null, note: '__proto__', who: 'x', what: 'constructor', puzzle: {} }]) assert.equal(go(a, q).ok, false, a);
  assert.equal(JSON.stringify(p), before); assert.equal(act(room, 'stranger', 'tick').reason, 'unknown-player');
});

test('the teapot cools down like a teapot', () => {
  assert.equal(Math.round(D.tempAt(0)), 205); assert.ok(Math.abs(D.tempAt(65) - 100) < 2); assert.ok(D.tempAt(600) >= 68);
});
