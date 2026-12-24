// Back by Noon (map 26): every puzzle on the rules the host runs, all three ways to win, and what time does to a town,
// a tree and a horseshoe. Time is simulated: tick(ms) lets it pass.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../client/maps/back-by-noon/data.js';
import { NOTES, HINTS, hintText, askText, keeperText, timelineText, cardText, bellText, wheelText, caseText, ruleText } from '../client/maps/back-by-noon/words.js';
import { act, availableHints, chain, createPuzzle, info, JAM_MS, kept, need, onEmote, onJoin, onLeave, past, pearAlive, ready, SETTLE_MS, SHOT_MS, skipTo, spawn, stageOf, strokeAt, townFor } from '../client/maps/back-by-noon/rules.js';

function game(n = 3, seed = 7) {
  const room = { players: new Map(), puzzle: createPuzzle(D.seeded(seed)), startedAt: null, escapedAt: null };
  let now = 1_000_000;
  const G = {
    room, get p() { return room.puzzle; }, get g() { return room.puzzle.game; }, get now() { return now; }, ids: Array.from({ length: n }, (_, i) => `p${i}`),
    join(id) { const pl = { id, slot: room.players.size, position: [0, 1.6, 0], rotationY: 0 }; pl.position = spawn(room, pl); room.players.set(id, pl); onJoin(room, pl, now); },
    at(id, e, [x, z], y = 0) { room.players.get(id).position = [x + e * D.OFF, y + 1.6, z]; },
    do(id, action, payload) { return act(room, id, action, payload, now); },
    tick(ms, step = 100) { for (let k = 0; k < ms; k += step) { now += step; act(room, G.ids[0], 'tick', {}, now); } },
    lights() { D.ARCHES.forEach((a, i) => { G.at('p0', 3, [a.at[0], a.at[1] + 1.5]); ok(G.do('p0', 'card', { a: i, c: G.g.cards.right[a.to[3]] })); }); },
    key() { G.at('p0', 0, D.SPOTS[G.g.key.spot]); ok(G.do('p0', 'dig', { i: G.g.key.spot })); G.at('p0', 0, [0, 16]); ok(G.do('p0', 'wagon')); G.tick(SETTLE_MS); },
    // hangs the signs like that, one swap after another
    hang(want, id = 'p0') {
      for (let k = 0; k < 8; k++) {
        if (G.p.lots[k] === want[k]) continue;
        const from = G.p.lots.findIndex((t, j) => j > k && t === want[k] && t !== want[j]), src = from < 0 ? G.p.lots.findIndex((t, j) => j > k && t === want[k]) : from, go = (j) => G.at(id, 0, D.shopPoint(j, ...D.SIGNPOST));
        go(src); ok(G.do(id, 'sign', { k: src })); go(k); ok(G.do(id, 'sign', { k })); go(src); ok(G.do(id, 'sign', { k: src })); G.tick(SETTLE_MS);
      }
      assert.deepEqual(G.p.town, want);
    },
    pave(way = G.g.green.way, id = 'p0') { G.at(id, 0, G.p.wheel); ok(G.do(id, 'wheel')); let r; for (const c of way) { G.at(id, 0, D.cellMid(c)); r = G.do(id, 'roll', { c }); } if (G.p.hold[id]) ok(G.do(id, 'drop')); assert.ok(Math.hypot(...G.p.wheel) > 5, 'never left standing in the tower door'); return r; },
    pose(id, e) { onEmote(room, id, e, now); },
  };
  for (const id of G.ids) G.join(id);
  return G;
}
const ok = (r) => { assert.equal(r.ok, true, JSON.stringify(r)); return r; };
const no = (r, reason) => { assert.equal(r.ok, false); assert.equal(r.reason, reason); return r; };
const range = (n) => Array.from({ length: n }, (_, i) => i);

test('the map is what the lobby says it is', () => {
  assert.deepEqual([info.minPlayers, info.maxPlayers, info.difficulty, info.look], [3, 8, 9, 'postcard']);
  const G = game(8); assert.equal(stageOf(G.p), 'start'); assert.equal(new Set([...G.room.players.values()].map((q) => q.position.join())).size, 8);
  assert.ok([...G.room.players.values()].every((q) => D.eraOf(q.position[0]) === 3), 'everybody starts in 2027');
});

test('every shuffle can be solved, in all three ways, and not by luck', () => {
  const spots = new Set();
  for (let s = 1; s <= 40; s++) {
    const g = D.shuffleGame(D.seeded(s * 7919 + 3)), { cards, key, town, green, pear, photos } = g;
    // the postcards: exactly one is right for each year, and each has a lookalike
    for (const e of range(3)) { const fits = cards.cards.map((c, i) => i).filter((i) => cards.cards[i].every((v, k) => v === D.cardOf(cards.line, D.YEARS[e])[k])); assert.deepEqual(fits, [cards.right[e]]); assert.ok(cards.cards.some((c) => c.filter((v, k) => v !== cards.cards[cards.right[e]][k]).length === 1)); }
    assert.equal(new Set(cards.cards.map(String)).size, 8);
    // the key: all three memories are needed
    assert.deepEqual(D.spotsFor(key.say.flat()), [key.spot]); spots.add(key.spot);
    for (const i of range(3)) assert.ok(D.spotsFor(key.say.filter((_, j) => j !== i).flat()).length > 1);
    // the town
    assert.equal(town.signs.length, 8); assert.equal(new Set(town.signs).size, 6);
    const start = D.history(town.start, town.rules); assert.ok(start.years[3].every((t) => t < 0), 'it was doomed'); assert.deepEqual([...town.start].sort(), [...town.signs].sort());
    for (const w of D.WAYS) { const part = town.share[w] / town.share.all; assert.ok(part >= 0.003 && part <= 0.04, `${w} ${part}`); }
    for (const t of range(6)) { assert.notEqual(town.rules.foe[t], t); assert.notEqual(town.rules.ad[t], t); assert.notEqual(town.rules.ad[t], town.rules.foe[t]); const c = D.chainOf(t, town.rules.ad); if (new Set(c).size === 4) { const n = D.keepWays(c, town.habits).length; assert.ok(n >= 1 && n <= 4); } }
    // the green: the way takes all the chalk, and every year has something in the way of a shorter one
    assert.equal(green.way.length, green.chalk); assert.equal(green.way.at(-1), D.DOOR); assert.ok(D.isEdge(green.way[0])); green.way.forEach((c, i) => i && assert.ok(D.beside(c, green.way[i - 1])));
    assert.equal(D.shortest(green.things.flat()).length, green.chalk); for (const e of [1, 2, 3]) { assert.equal(green.things[e].length, 8); assert.ok(D.pathOK(green.way, green.things[e])); assert.ok(D.shortest(green.things.filter((_, j) => j !== e).flat()).length < green.chalk); }
    // the pear: it can be grown, not by doing nothing, and by few of the 613 ways
    const ways = D.pearWays(pear); assert.ok(ways.length >= 1 && ways.length <= 9); assert.ok(!D.pearFits(D.allPears()[0].cells, pear)); const mine = new Set(D.pears(pear.cuts)[3].cells.map((c) => c[0])); assert.ok(D.pearFits(mine, pear));
    // and every star can be climbed to, from the ground
    const cells = D.pears(pear.cuts)[3].cells, seen = new Set(); let front = cells.map((c) => c[0]).filter((k) => D.canReach(cells, null, k)); while (front.length) { front.forEach((k) => seen.add(k)); front = cells.map((c) => c[0]).filter((k) => !seen.has(k) && front.some((f) => D.canReach(cells, f, k))); } assert.ok(pear.marks.every((m) => seen.has(m)));
    for (const f of photos) { assert.equal(new Set(f.spots).size, D.CAST); assert.equal(new Set(f.poses).size, D.CAST); }
    assert.deepEqual([...g.out].sort(), [0, 1, 2]);
    // and there are words for all of it
    const p = createPuzzle(D.seeded(s)); p.game = g; for (const t of [timelineText(g), wheelText(g), bellText(g, true), caseText(p), ...range(4).flatMap((e) => askText(p, e)), ...range(6).map((t) => keeperText(t, 0, 2, g)), ...cards.cards.map(cardText), ...range(6).flatMap((t) => [ruleText(`foe${t}`, town.rules), ruleText(`ad${t}`, town.rules)])]) assert.ok(t && !/undefined|NaN|null/.test(t), t);
  }
  assert.ok(spots.size >= 8, `Pip digs in ${spots.size} different places`);
});

test('the postcards light the arches, and guessing costs time', () => {
  const G = game(3), a = 2, right = G.g.cards.right[0], wrong = range(8).find((c) => !G.g.cards.right.includes(c));
  no(G.do('p0', 'card', { a, c: right }), 'too-far'); G.at('p0', 3, [11.4, 13]);
  const r = no(G.do('p0', 'card', { a, c: wrong }), 'wrong-card'); assert.equal(r.wait, 10); no(G.do('p0', 'card', { a, c: right }), 'jammed');
  G.tick(JAM_MS); assert.equal(G.do('p0', 'card', { a, c: wrong }).wait, 20); G.tick(20000); ok(G.do('p0', 'card', { a, c: right })); assert.equal(stageOf(G.p), 'years');
  assert.equal(D.ARCHES[a].to[3], 0); for (const q of D.ARCHES) for (const e of range(4)) { assert.equal(q.to[q.to[e]], e); assert.notEqual(q.to[e], e); }
  for (const e of range(4)) assert.equal(new Set(D.ARCHES.map((q) => q.to[e])).size, 3, 'from every year you can get to every other');
});

test('Pip only tells when Pip is old enough, and the key can only be dug up in 1907', () => {
  const G = game(3); G.lights(); const { spot } = G.g.key;
  G.at('p0', 0, [0, 16]); no(G.do('p0', 'wagon'), 'locked'); G.at('p0', 0, D.shopPoint(0, ...D.SIGNPOST)); no(G.do('p0', 'sign', { k: 0 }), 'nailed');
  for (const e of [1, 2, 3]) { G.at('p1', e, D.PIP[e]); ok(G.do('p1', 'ask')); assert.ok(G.p.heard[`key${e}`]); }
  G.at('p0', 2, D.SPOTS[spot]); no(G.do('p0', 'dig', { i: spot }), 'wrong-year');
  const bad = (spot + 1) % 12; G.at('p0', 0, D.SPOTS[bad]); no(G.do('p0', 'dig', { i: bad }), 'wrong-spot'); no(G.do('p0', 'dig', { i: bad }), 'dug'); G.at('p0', 0, D.SPOTS[spot]); no(G.do('p0', 'dig', { i: spot }), 'jammed'); G.tick(JAM_MS);
  ok(G.do('p0', 'dig', { i: spot })); assert.match(caseText(G.p), /Never found/); G.at('p0', 0, [0, 16]); ok(G.do('p0', 'wagon')); assert.equal(stageOf(G.p), 'town');
});

test('signs: history only follows when all eight hang, things stay in their own year, and people tell you why', () => {
  const G = game(3); G.lights(); G.key(); const was = [...G.p.town], n = G.p.clock;
  G.at('p0', 0, D.shopPoint(0, ...D.SIGNPOST)); ok(G.do('p0', 'sign', { k: 0 })); assert.equal(G.p.lots[0], null); assert.deepEqual(G.p.town, was);
  G.at('p0', 1, D.shopPoint(0, ...D.SIGNPOST)); G.tick(100); assert.deepEqual(G.p.lots, was, 'back on its hook'); assert.equal(G.p.hold.p0, undefined); assert.equal(G.p.news.k, 'stayed'); assert.equal(G.p.clock, n);
  // two people swap two
  const j = range(8).find((k) => k > 0 && was[k] !== was[0]);
  G.at('p0', 0, D.shopPoint(0, ...D.SIGNPOST)); ok(G.do('p0', 'sign', { k: 0 })); G.at('p1', 0, D.shopPoint(j, ...D.SIGNPOST)); ok(G.do('p1', 'sign', { k: j }));
  G.at('p0', 0, D.shopPoint(j, ...D.SIGNPOST)); ok(G.do('p0', 'sign', { k: j })); assert.deepEqual(G.p.town, was); G.at('p1', 0, D.shopPoint(0, ...D.SIGNPOST)); assert.equal(ok(G.do('p1', 'sign', { k: 0 })).history, true); assert.equal(G.p.town[0], was[j]); assert.equal(G.p.clock, n + 1);
  no(G.do('p1', 'sign', { k: 0 }), 'settling'); G.tick(SETTLE_MS); ok(G.do('p1', 'sign', { k: 0 })); ok(G.do('p1', 'sign', { k: 0 })); assert.equal(G.p.clock, n + 1, 'back on the same hook: nothing happened'); ok(G.do('p1', 'sign', { k: 0 })); { const lots = [...G.p.town]; ok(G.do('p1', 'drop')); assert.deepEqual(G.p.lots, lots); assert.equal(G.p.clock, n + 1); no(G.do('p1', 'drop'), 'empty'); }
  const h = D.history(G.p.town, G.g.town.rules); for (const e of [1, 2, 3]) { G.at('p2', e, D.PIP[e]); ok(G.do('p2', 'ask')); for (const w of h.why[e]) if (w) assert.ok(G.p.facts[w[0] === 'lonely' ? 'lonely' : w[0] + w[1]]); }
  // leaving with a sign in your hands
  G.at('p1', 0, D.shopPoint(0, ...D.SIGNPOST)); ok(G.do('p1', 'sign', { k: 0 })); onLeave(G.room, 'p1'); G.room.players.delete('p1'); assert.ok(!G.p.lots.includes(null));
});

test('forty years: feuds first, then loneliness, then admiration', () => {
  const rules = { foe: [1, 2, 3, 4, 5, 0], ad: [2, 3, 4, 5, 0, 1] };
  assert.deepEqual(D.forty([0, 1, 5, 5, 5, 5, 5, 5], rules).why[0], ['foe', 0, 1]); assert.equal(D.forty([0, 2, 5, 5, 5, 5, 5, 3], rules).lots[0], 2);
  assert.deepEqual(D.forty([3, -1, 5, 5, 5, 5, 5, -1], rules).why[0], ['lonely', 3]); assert.equal(D.forty([3, -1, 5, 5, 5, 5, 5, 3], rules).lots[0], 3);
  assert.deepEqual(D.forty([-1, -1, -1, -1, -1, -1, -1, -1], rules).lots, Array(8).fill(-1));
});

test('the keeper\'s path: chalk, corners, and what three later years put in the way', () => {
  const G = game(3); G.at('p0', 0, D.WHEEL); no(G.do('p0', 'wheel'), 'locked'); G.lights(); G.key(); const { way, chalk } = G.g.green;
  G.at('p0', 0, D.WHEEL); ok(G.do('p0', 'wheel')); G.at('p0', 0, D.cellMid(40 + 9 * 3)); no(G.do('p0', 'roll', { c: 40 + 27 }), 'from-edge');
  { const far = [0, 8, 72, 80].filter((c) => !G.g.green.way.includes(c) && Math.hypot(...D.cellMid(c).map((v, i) => v - D.cellMid(G.g.green.way[0])[i])) > 4); for (const c of far.slice(0, 2)) { G.at('p0', 0, D.cellMid(c)); ok(G.do('p0', 'roll', { c })); assert.deepEqual(G.p.roll, [c]); no(G.do('p0', 'roll', { c }), 'same'); ok(G.do('p0', 'roll', { c, fresh: true })); } } // off the green and back on somewhere else: a new start
  G.at('p0', 0, D.cellMid(way[0])); ok(G.do('p0', 'roll', { c: way[0] })); G.at('p0', 0, D.cellMid(way[1])); ok(G.do('p0', 'roll', { c: way[1] })); G.at('p0', 0, D.cellMid(way[0])); assert.ok(ok(G.do('p0', 'roll', { c: way[0] })).back); assert.equal(G.p.roll.length, 1);
  assert.ok(ok(G.do('p0', 'drop')).wiped); assert.equal(G.p.roll.length, 0);
  // the short way in from the south is blocked in some year or other
  const direct = G.pave([76, 67, 58]); assert.ok(direct.laid); assert.ok(direct.open.includes(false)); assert.ok(!G.p.done.path);
  const r = G.pave(); assert.deepEqual(r.open, [true, true, true]); assert.ok(G.p.done.path); assert.equal(G.p.path.length, chalk);
  // out of chalk
  const H = game(3); H.lights(); H.key(); H.at('p0', 0, H.p.wheel); ok(H.do('p0', 'wheel')); const snake = [...range(9), 17, 16, 15, 14, 13, 12, 11, 10, 9]; let last; for (const c of snake) { H.at('p0', 0, D.cellMid(c)); last = H.do('p0', 'roll', { c }); if (!last.ok) break; } no(last, 'no-chalk'); assert.equal(H.p.roll.length, H.g.green.chalk);
});

test('The Four Lives: three keepsakes go the long way', () => {
  for (const seed of [7, 19, 42]) {
    const G = game(3, seed); G.lights(); G.key(); G.hang(townFor(G.p, 'four')); const { ways, years } = past(G.p), L = ways.four, c = chain(G.p); assert.ok(L >= 0); assert.equal(new Set(c).size, 4);
    G.at('p1', 1, D.shopPoint(L, 0, -2)); ok(G.do('p1', 'keeper', { k: L })); assert.ok(G.p.habits[years[1][L]]);
    const w = D.keepWays(c, G.g.town.habits)[0];
    for (const e of range(3)) { G.at('p0', e, D.shopPoint(L, 0, -2)); ok(G.do('p0', 'keepsake')); G.at('p0', e, D.shopPoint(L, ...D.PLACES[w[e]].at)); ok(G.do('p0', 'hide', { place: w[e] })); }
    assert.ok(ready(G.p, 'four')); assert.ok(kept(G.p)[3].every((q) => q >= 0));
    // taking one away again, and it stays in its year
    G.at('p0', 0, D.shopPoint(L, 0, -2)); ok(G.do('p0', 'keepsake')); assert.ok(!ready(G.p, 'four')); G.at('p0', 1, D.shopPoint(L, 0, -2)); G.tick(100); assert.equal(G.p.keeps[0], null); assert.equal(G.p.hold.p0, undefined);
    G.at('p0', 0, D.shopPoint(L, 0, -2)); ok(G.do('p0', 'keepsake')); ok(G.do('p0', 'drop')); assert.equal(G.p.keeps[0], null);
    G.at('p0', 0, D.shopPoint(L, 0, -2)); ok(G.do('p0', 'keepsake')); G.at('p0', 0, D.shopPoint(L, ...D.PLACES[w[0]].at)); ok(G.do('p0', 'hide', { place: w[0] }));
    G.at('p2', 3, D.DOT); no(G.do('p2', 'form', { way: 'pear' }), 'not-yet'); ok(G.do('p2', 'form', { way: 'four' })); assert.equal(G.p.route, 'four'); assert.equal(G.p.noon.phase, 'wait', 'nobody can get to the bell yet');
    G.at('p0', 0, D.shopPoint(0, ...D.SIGNPOST)); no(G.do('p0', 'sign', { k: 0 }), 'signed'); G.pave(); assert.equal(G.p.noon.phase, 'ring');
  }
});

test('keepsakes: thrown out, moved, and only one to a place', () => {
  const habits = [{ toss: 0, from: 1, to: 2 }, { toss: 0, from: 1, to: 2 }, { toss: 3, from: 2, to: 4 }, { toss: 4, from: 0, to: 1 }], c = [0, 1, 2, 3];
  assert.deepEqual(D.keepsakes(c, habits, [0, null, null])[1][0], null); assert.deepEqual(D.keepsakes(c, habits, [1, null, null]).map((y) => y[0]), [1, 2, 4, null]);
  assert.equal(D.keepsakes(c, habits, [3, null, null])[2][0], null); assert.deepEqual(D.keepsakes([0, 1, 1, 1], [habits[0], { toss: 4, from: 1, to: 2 }], [2, 1, null])[2].slice(0, 2), [2, null], 'moved on top of something: gone');
});

test('The Promise: the picture has to be the picture', () => {
  for (const n of [3, 4, 8]) {
    const G = game(n, 11 + n); G.lights(); G.key(); G.at('p0', 0, D.PHOTOS[0].from); no(G.do('p0', 'shoot'), 'no-camera'); G.hang(townFor(G.p, 'promise'));
    for (const e of range(3)) {
      const cast = D.castOf(G.ids, e), by = G.ids.find((id) => !cast.includes(id)), plan = G.g.photos[e]; assert.equal(cast.length, Math.min(5, n - 1)); assert.equal(new Set(cast).size, cast.length);
      G.at(cast[0], e, D.PHOTOS[e].from); no(G.do(cast[0], 'shoot'), 'in-it'); G.at(by, e, D.PHOTOS[e].from);
      cast.forEach((id, i) => G.at(id, e, D.PHOTOS[e].spots[plan.spots[i]])); ok(G.do(by, 'shoot')); G.tick(1000); cast.forEach((id, i) => G.pose(id, i ? plan.poses[i] : D.POSES.find((q) => q !== plan.poses[0]))); G.tick(SHOT_MS); assert.equal(G.p.photos[e], false); assert.equal(G.p.last.got.filter((q) => q.pose).length, cast.length - 1);
      no(G.do(by, 'shoot'), 'jammed'); G.tick(3000); ok(G.do(by, 'shoot')); G.tick(500); cast.forEach((id, i) => G.pose(id, plan.poses[i])); G.tick(SHOT_MS); assert.equal(G.p.photos[e], true);
    }
    G.at('p0', 3, D.DOT); ok(G.do('p0', 'form', { way: 'promise' }));
  }
});

test('The Champion Pear: snip, wait forty years, climb', () => {
  const G = game(3, 5); G.lights(); G.key(); G.hang(townFor(G.p, 'pear')); assert.ok([0, 1, 2, 3].every((e) => pearAlive(G.p, e)));
  const { cuts, marks } = G.g.pear; cuts.forEach((l, e) => l.forEach((c) => { G.at('p0', e, [0, -14]); ok(G.do('p0', 'snip', { c })); }));
  const e0 = D.tipKeys(D.pears(G.p.cuts)[0]).filter((k) => !cuts[0].includes(k)); if (cuts[0].length === 2 && e0.length) { G.at('p0', 0, [0, -14]); no(G.do('p0', 'snip', { c: e0[0] }), 'enough'); }
  const cells = D.pears(G.p.cuts)[3].cells;
  marks.forEach((m, i) => {
    const id = G.ids[i], from = new Map(cells.map((c) => c[0]).filter((k) => D.canReach(cells, null, k)).map((k) => [k, null])), q = [...from.keys()]; while (q.length && !from.has(m)) { const k = q.shift(); for (const [j] of cells) if (!from.has(j) && D.canReach(cells, k, j)) { from.set(j, k); q.push(j); } }
    const way = []; for (let k = m; k !== null; k = from.get(k)) way.unshift(k);
    G.at(id, 3, [0, -14]); for (const c of way) { const r = ok(G.do(id, 'climb', { c })); G.tick(300); assert.equal(G.p.perch[id], c, 'their new position may take a moment to arrive'); G.at(id, 3, [r.at[0], r.at[2]], r.at[1]); }
    G.tick(100); assert.equal(G.p.champ, i === 2);
  });
  G.at('p0', 3, D.DOT); G.tick(100); assert.ok(G.p.champ, 'once it held, it held'); ok(G.do('p0', 'form', { way: 'pear' }));
  G.tick(2000); assert.equal(G.p.perch.p0, undefined, 'walked away: not in the tree'); assert.notEqual(G.p.perch.p1, undefined);
});

test('noon: oldest year first, before it fades, and everybody home', () => {
  for (const n of [3, 5, 6, 8]) {
    const G = game(n, 23); skipTo(G.room, 'noon', G.now); assert.equal(G.p.noon.phase, 'ring'); const pull = (ids, e) => { ids.forEach((id) => { G.at(id, e, [0.5, 0.5]); ok(G.do(id, 'rope-start')); }); G.tick(1000); }, two = n >= 6;
    const team = two ? [['p0', 'p1'], ['p2', 'p3'], ['p4', 'p5']] : [['p0'], ['p1'], ['p2']];
    pull(team[1], 1); assert.equal(G.p.news.k, 'order'); assert.equal(G.p.noon.rung.length, 0);
    pull(team[0], 0); assert.equal(G.p.noon.rung.length, 1); G.tick(9500); assert.equal(G.p.noon.rung.length, 0); assert.equal(G.p.news.k, 'faded');
    if (two) { pull([team[0][0]], 0); assert.equal(G.p.noon.rung.length, 0, 'one alone is not enough'); G.do(team[0][0], 'rope-stop'); }
    pull(team[0], 0); pull(team[1], 1); pull(team[2], 2); pull([team[0][0]], 3); assert.equal(G.p.noon.phase, 'strike'); assert.equal(strokeAt(G.p.noon, G.now), 1);
    G.tick(D.STROKE_MS * 12); assert.equal(G.p.noon.phase, 'ring'); assert.equal(G.p.news.k, 'late'); assert.ok(G.p.noon.lost.length >= 2); assert.ok(!G.p.won);
    pull(team[0], 0); pull(team[1], 1); pull(team[2], 2); pull([team[0][0]], 3); G.ids.forEach((id) => G.at(id, 3, [0, 12])); G.tick(D.STROKE_MS * 12); assert.ok(G.p.won); assert.equal(G.p.noon.tries, 1); assert.ok(G.room.escapedAt);
  }
});

test('whichever arches go out, three people can make it home at a run', () => {
  // the runner's way: out by the path (when there are hedges), around the green, to an arch, and on
  const RUN = 5.1, REACT = 1.2, len = (pts) => pts.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]), 0);
  const round = (a, b) => { const R = 8.2, C = [[-R, -R], [R, -R], [R, R], [-R, R]], side = (q) => (Math.abs(q[1] + R) < Math.abs(q[0] - R) && Math.abs(q[1] + R) < Math.abs(q[1] - R) && Math.abs(q[1] + R) < Math.abs(q[0] + R) ? 0 : Math.abs(q[0] - R) < Math.abs(q[1] - R) && Math.abs(q[0] - R) < Math.abs(q[0] + R) ? 1 : Math.abs(q[1] - R) < Math.abs(q[0] + R) ? 2 : 3); const i = side(a), j = side(b); if (i === j) return len([a, b]); const cw = [a], cc = [a]; for (let k = i; k !== j; k = (k + 1) % 4) cw.push(C[(k + 1) % 4]); for (let k = i; k !== j; k = (k + 3) % 4) cc.push(C[k]); return Math.min(len([...cw, b]), len([...cc, b])); };
  let tightest = Infinity;
  for (let s = 1; s <= 40; s++) {
    const g = D.shuffleGame(D.seeded(s * 104729 + 1)), out = D.cellMid(g.green.way[0]), inside = (g.green.way.length + 1) * D.CELL, exit = (e) => (e === 0 ? [[0, 6.5], 6.5] : [out, inside]);
    const dark = Object.fromEntries(g.out.map((a, i) => [a, (D.DARK_AT[i] - 1) * D.STROKE_MS / 1000]));
    // seconds from the rope in year e to standing in 2027; t0: when they let go; strike: when 2027 rings
    const home = (e, t0, strike) => { let best = Infinity; const go = (y, at, t, seen) => { if (y === 3) { best = Math.min(best, t); return; } D.ARCHES.forEach((a, i) => { const to = a.to[y]; if (seen.includes(to)) return; const when = t + round(at, a.at) / RUN + 0.4; if (when < strike + dark[i]) go(to, a.at, when, [...seen, to]); }); }; const [at, first] = exit(e); go(e, at, t0 + first / RUN, [e]); return best; };
    // 1907 rings at 0, and runs home to ring 2027
    const r1 = REACT + 0.9, r2 = r1 + REACT + 0.9, first = home(0, 0.5, 1e9), rope = first + round(D.ARCHES[2].at, out) / RUN + inside / RUN + 0.9;
    assert.ok(rope < r2 + D.FADE[2] / 1000 - 1, `game ${s}: the first one can be back at the rope in time (${rope.toFixed(1)})`);
    const strike = r2 + D.FADE[2] / 1000 - 1.5, end = strike + (D.STROKES - 1) * D.STROKE_MS / 1000;
    for (const [e, t0] of [[1, r1], [2, r2]]) { const h = home(e, t0 + 0.5, strike); assert.ok(h < end - 2, `game ${s}: home from ${D.YEARS[e]}`); tightest = Math.min(tightest, end - h); }
  }
  assert.ok(tightest > 2);
});

test('hints, notes and test chapters', () => {
  for (const stage of ['start', 'years', 'town', 'four', 'promise', 'pear', 'noon', 'noon-four', 'noon-pear']) {
    const G = game(3, 31); skipTo(G.room, stage, G.now); const H = availableHints(G.p); assert.ok(H.length, stage);
    for (const k of H) for (const l of [1, 2, 3]) { const t = hintText(G.p, k, l); assert.ok(t && !/undefined|NaN/.test(t), `${stage} ${k} ${l}: ${t}`); ok(G.do('p0', 'hint', { puzzle: k })); }
    if (['four', 'promise', 'pear'].includes(stage)) assert.ok(H.includes(stage)); no(G.do('p0', 'hint', { puzzle: H[0] }), 'no-hint');
  }
  assert.ok(HINTS.length === 8); for (const n of Object.values(NOTES)) assert.ok(n.title && n.where); assert.equal(need(game(3).room), 3);
  // the third hint really works
  const G = game(3, 9); G.lights(); G.key(); const t = hintText(G.p, 'lots', 3), a = [...t.matchAll(/\d (Bakery|Smithy|The Noon Reader|Nursery|Tailor|Toy Maker)/g)].map((m) => D.TRADES.findIndex((q) => q.names[0] === m[1])); assert.equal(a.length, 8); G.hang(a); assert.ok(D.WAYS.some((w) => D.openWay(past(G.p).ways, w)));
});
