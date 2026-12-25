import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../client/maps/not-my-fault/rules.js';
import * as D from '../client/maps/not-my-fault/data.js';
import * as Q from '../client/maps/not-my-fault/quakes.js';
import * as K from '../client/maps/not-my-fault/shaker.js';
import * as P from '../client/maps/not-my-fault/plates.js';
import * as L from '../client/maps/not-my-fault/lava.js';
import { HILLS, TANKS } from '../client/maps/not-my-fault/tried.js';
import { SPOTS, SLAB, onFloor, cellAt, groundAt, HILL } from '../client/maps/not-my-fault/ground.js';

const seeded = (n) => { let s = (n * 7919) % 2147483646 + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const NAMES = ['Ann', 'Ben', 'Cy', 'Dee', 'Eli', 'Flo', 'Gus'];
function game(n = 2, seed = 1) {
  const room = { players: new Map(), puzzle: R.createPuzzle(seeded(seed)), startedAt: null };
  for (let i = 0; i < n; i++) { const p = { id: NAMES[i], name: NAMES[i], slot: i }; room.players.set(p.id, p); p.position = R.spawn(room, p); R.onJoin(room, p, 1000); }
  const at = (id, [x, z], y = 0) => { room.players.get(id).position = [x, y + 1.6, z]; };
  let now = 1000; return { room, p: () => room.puzzle, at, wait: (ms) => { now += ms; return now; }, now: () => now, do: (id, a, pay) => R.act(room, id, a, pay, now) };
}
const ok = (r) => { assert.equal(r.ok, true, JSON.stringify(r)); return r; };
const no = (r, why) => { assert.equal(r.ok, false); assert.equal(r.reason, why); return r; };

test('it starts when there are two', () => {
  const g = game(1); assert.equal(g.p().started, false); no(g.do('Ann', 'dial', { i: 0, by: 1 }), 'need-two');
  assert.equal(game(2).p().started, true); assert.equal(R.info.maxPlayers, 7);
});

test('the door opens for the jumps on the card, and for nothing else', () => {
  for (const n of [2, 3, 7]) for (let s = 1; s < 6; s++) {
    const g = game(n, s), ids = [...g.room.players.keys()], card = g.p().game.card; for (const id of ids) g.at(id, [SLAB.x, SLAB.z]);
    const t0 = g.now(); card.forEach((v, i) => { g.wait(t0 + i * D.BEAT_MS + 90 - g.now()); (v === 3 ? ids : v === 1 ? [ids[i % n]] : []).forEach((id) => ok(g.do(id, 'land', { t: t0 + i * D.BEAT_MS + 60 }))); });
    g.wait(2000); g.do('Ann', 'tick'); assert.equal(g.p().done.jump, true, `${n} players, ${card}`);
  }
  const g = game(2, 3); g.at('Ann', [0, 12.6]); g.at('Ben', [0, 12.6]); ok(g.do('Ann', 'land', {})); g.wait(D.BEAT_MS * 6 + 500); g.do('Ann', 'tick'); assert.equal(g.p().done.jump, false); assert.equal(g.p().last.ok, false);
  g.at('Ann', [0, 20]); no(g.do('Ann', 'land', {}), 'too-far');
});

test('three circles meet in one place, and the three places lead to the vent', () => {
  for (let s = 1; s <= 60; s++) {
    const q = Q.makeQuakes(seeded(s)); assert.ok(Math.abs(Q.rim(q.spots) - q.vent) < 1e-6);
    q.spots.forEach((e, k) => { assert.ok(Q.off(e, q.pins, q.lags[k]) <= 0.21); q.pins.forEach((_p, i) => { const km = Q.kmOf(q.lags[k][i]); assert.equal(km % Q.STEP, 0); assert.ok(km >= Q.STEP && km <= Q.MAX_KM); }); });
  }
});

test('somebody holds the reel, somebody walks the chalk, and flags stand only where it was', () => {
  const g = game(2, 4), q = () => g.p().game.quakes; g.p().done.jump = true; const pin = R.pinAt(g.p(), 0);
  g.at('Ann', [pin[0] + 0.8, pin[1]]); g.at('Ben', [pin[0], pin[1] + 1]);
  no(g.do('Ben', 'string', { i: 0 }), 'nobody-holds'); ok(g.do('Ann', 'hold-start', { target: 'reel', i: 0 })); no(g.do('Ann', 'string', { i: 0 }), 'own-reel'); ok(g.do('Ben', 'string', { i: 0 }));
  ok(g.do('Ann', 'reel', { by: 1 })); assert.equal(g.p().reels[0].km, 24); g.at('Ben', [pin[0] + 2.4, pin[1]]); ok(g.do('Ben', 'chalk', { k: 0 })); no(g.do('Ben', 'chalk', { k: 0 }), 'drawn'); assert.deepEqual(g.p().arcs[0][0], { km: 24, mask: 1 });
  g.at('Ben', [pin[0] + 0.3, pin[1]]); no(g.do('Ben', 'chalk', { k: 2 }), 'slack'); ok(g.do('Ann', 'hold-end')); assert.deepEqual(g.p().walk, {});
  for (const i of [0, 1, 2]) {
    g.at('Ann', SPOTS.flags); ok(g.do('Ann', 'take', { what: `f${i}` })); const e = q().spots[i], away = [e[0] + (e[0] > 4 ? -1 : 1), e[1]];
    g.at('Ann', onFloor(...away)); no(g.do('Ann', 'flag', { x: away[0], y: away[1] }), 'flag-falls'); no(g.do('Ann', 'flag', { x: e[0], y: e[1] }), 'jammed'); g.wait(31000); ok(g.do('Ann', 'flag', { x: e[0] + 0.2, y: e[1] - 0.2 }));
  }
  assert.equal(g.p().done.map, true);
});

test('each chart fits one speed only', () => {
  for (const a of D.SPEEDS) {
    assert.ok(D.edges(a).length >= 3, `speed ${a} shows ${D.edges(a)}`);
    for (const b of D.SPEEDS) if (a !== b) { let differs = 0; for (let km = D.TORN; km < D.LONG; km += 0.25) if (D.darkAt(a, km) !== D.darkAt(b, km)) differs += 0.25; assert.ok(differs > 4, `${a} and ${b} differ over ${differs} km`); }
  }
});

test('the islands: one youngest, one direction, and the nearest ones don\'t give it away', () => {
  for (let s = 1; s <= 200; s++) {
    const r = D.makeIsles(seeded(s)); assert.deepEqual(r.isles.map((i) => i.age).sort(), [1, 2, 3, 4, 5]); const y = r.isles.find((i) => i.age === 1);
    assert.deepEqual([y.at[0] - r.home[0], y.at[1] - r.home[1]], D.STEPS[r.dir]); assert.ok(r.isles.filter((i) => Math.max(Math.abs(i.at[0] - 4), Math.abs(i.at[1] - 3)) === 1).length >= 3); assert.equal(new Set(r.isles.map((i) => String(i.at))).size, 5);
  }
});

test('a pendulum wakes up in its own rhythm, even with shaky hands, and not from one side only', () => {
  K.T.forEach((T, i) => { for (let s = 1; s < 60; s++) { const rnd = seeded(s); let sw = K.still(), first = -1, n = 0; for (; n < 24 && first < 0; n++) { sw = K.push(sw, n ? T / 2 + (rnd() - 0.5) * 0.18 : 0, n % 2 ? -1 : 1); first = K.awake(sw); } assert.equal(first, i, `pendulum ${i}`); }
    let sw = K.still(); for (let n = 0; n < 60; n++) { sw = K.push(sw, n ? T : 0, 1); assert.equal(K.awake(sw), -1); } });
  let sw = K.still(); const rnd = seeded(5); for (let n = 0; n < 400; n++) { sw = K.push(sw, 0.2 + rnd() * 0.25, rnd() < 0.5 ? 1 : -1); } assert.ok(true);
});

test('the shaker gives up the valve key after three, in order', () => {
  const g = game(2, 6); g.p().done.jump = true; g.at('Ann', SPOTS.pushW); g.at('Ben', SPOTS.pushE);
  const wake = (i) => { for (let n = 0; n < 20; n++) { g.wait((K.T[i] / 2) * 1000); const r = g.do(n % 2 ? 'Ben' : 'Ann', 'shake', { side: n % 2 ? 1 : -1, t: g.now() }); if (r.i !== undefined || !r.ok) return r; } throw new Error('slept on'); };
  const o = g.p().game.shake, bad = [0, 1, 2, 3, 4].find((i) => !o.includes(i)); no(wake(bad), 'wrong-one'); g.wait(11000); g.p().shake.t = 0;
  for (const i of o) { g.wait(4000); g.p().shake.sw = K.still(); ok(wake(i)); } assert.equal(g.p().done.shaker, true); assert.equal(g.p().things.key, 'home');
  g.at('Ann', SPOTS.key); ok(g.do('Ann', 'take', { what: 'key' }));
});

test('the door to the Syrup Sea wants both speeds and the direction', () => {
  const g = game(2, 7), p = g.p(); p.done.jump = true; g.at('Ann', SPOTS.dials); const want = [D.SPEEDS.indexOf(p.game.west), D.SPEEDS.indexOf(p.game.east), p.game.rocks.dir];
  want.forEach((w, i) => { for (let k = 0; k < 9 && p.dials[i] !== w; k++) ok(g.do('Ann', 'dial', { i, by: 1 })); }); ok(g.do('Ann', 'dial', { i: 2, by: 1 })); no(g.do('Ann', 'door'), 'door-shut'); ok(g.do('Ann', 'dial', { i: 2, by: -1 })); no(g.do('Ann', 'door'), 'jammed'); g.wait(11000); ok(g.do('Ann', 'door'));
});

test('every tank can be solved, and takes as long as it says', () => {
  assert.ok(TANKS.length >= 30);
  for (const [burners, pos, best] of TANKS) { pos.forEach((q, i) => assert.ok(P.inTank(i, q))); const s = P.solve(pos, burners); assert.equal(s?.length, best); assert.ok(best >= 7 && best <= 11); }
});

test('playing the answer to a tank ends with a mountain at the dock', () => {
  for (let s = 1; s < 30; s++) {
    const g = game(2, s), p = g.p(); R.skipTo(g.room, 'sea', g.now()); g.at('Ann', SPOTS.console, 1); const t = p.game.tank;
    for (const x of P.solve(t.pos, t.burners)) { g.wait(1500); ok(g.do('Ann', 'valve', x)); }
    assert.ok(p.sea.ram, 'a mountain'); assert.ok(P.atDock(p.sea.pos, ...p.sea.ram)); g.wait(1500); ok(g.do('Ann', 'stir')); assert.deepEqual(p.sea.pos, t.pos); assert.equal(p.sea.ram, null);
  }
});

test('from everywhere the plates can get to, there is a way out: pulling the plug', () => {
  const g = game(2, 9), p = g.p(), rnd = seeded(3); R.skipTo(g.room, 'sea', g.now()); g.at('Ann', SPOTS.console, 1);
  for (let i = 0; i < 300; i++) { g.wait(1400); const r = g.do('Ann', 'valve', { b: Math.floor(rnd() * 4), heat: rnd() < 0.5 }); assert.ok(r.ok); p.sea.pos.forEach((q, a) => { assert.ok(P.inTank(a, q)); p.sea.pos.forEach((o, b) => { if (a < b && P.PLATES[a].k === P.PLATES[b].k) assert.ok(!(q[0] < o[0] + P.PLATES[b].w && o[0] < q[0] + P.PLATES[a].w && q[1] < o[1] + P.PLATES[b].d && o[1] < q[1] + P.PLATES[a].d)); }); }); if (p.sea.ram) assert.ok(P.seam(p.sea.pos, ...p.sea.ram).length); }
});

test('every hill: into the station by itself, never with two walls or fewer to the bay, always with three', () => {
  HILLS.forEach((seeds, v) => seeds.forEach((s) => { const h = L.hillFrom(s); assert.equal(L.ending(L.flow(h, v)), 'station'); const w = L.plan(h, v); assert.equal(w?.length, 3); assert.equal(L.ending(L.flow(h, v, w)), 'harbor'); assert.ok(Math.max(...h) * HILL.k < 7.5); }));
});

test('every flag can be reached from a nozzle', () => {
  for (let r = 1; r < L.H - 1; r++) for (let c = 0; c < L.W; c++) assert.ok([0, 1, 2].some((i) => R.inReach(i, L.at(c, r))), `${c},${r}`);
});

test('the model, then the real thing: missed flags cost time, frozen ones turn it', () => {
  for (let s = 1; s < 14; s++) {
    const g = game(3, s), p = g.p(); R.skipTo(g.room, 'model', g.now()); const h = R.hillOf(p), v = p.game.quakes.vent, w = L.plan(h, v); g.at('Ann', SPOTS.model, 1.6); g.at('Ben', SPOTS.pump, 1.6);
    ok(g.do('Ann', 'jug', { v })); assert.equal(ok(g.do('Ann', 'pour')).end, 'station'); for (const i of w) ok(g.do('Ann', 'clay', { i })); no(g.do('Ann', 'clay', { i: L.at(6, 6) === w[0] ? L.at(7, 7) : L.at(6, 6) }), w.includes(L.at(6, 6)) ? 'x' : 'no-more-clay');
    ok(g.do('Ann', 'jug', { v: (v + 1) % 6 })); const r = g.do('Ann', 'pour'); if (!r.ok) { assert.equal(r.reason, 'not-there'); g.wait(11000); } ok(g.do('Ann', 'jug', { v })); assert.equal(ok(g.do('Ann', 'pour')).job, 'model'); assert.equal(p.plan.length, 3);
    g.at('Ann', SPOTS.start, 1.6); ok(g.do('Ann', 'start')); ok(g.do('Ben', 'hold-start', { target: 'pump' }));
    const t = g.now(); let missed = false;
    while (!p.done.lava && g.now() - t < 400000) {
      g.wait(250); g.do('Cy', 'tick'); if (p.lava.hot === null) continue; if (!missed) { g.wait(R.WAIT_MS + 50); g.do('Cy', 'tick'); assert.equal(p.lava.spills, 1); missed = true; continue; }
      const i = [0, 1, 2].find((k) => R.inReach(k, p.lava.hot)); if (p.aims.Ann !== i) { g.at('Ann', SPOTS.nozzles[i], 1.6); ok(g.do('Ann', 'nozzle', { i })); } const q = g.do('Ann', 'spray', { cell: p.lava.hot }); assert.ok(q.ok || q.reason === 'dry');
    }
    assert.equal(p.done.lava, true); assert.equal(L.ending(R.lavaPath(p)), 'harbor'); assert.deepEqual([...p.lava.walls].sort(), [...p.plan].sort());
    for (const [k, at] of [['west', SPOTS.halfW], ['east', SPOTS.halfE]]) { g.at('Cy', at); ok(g.do('Cy', 'take', { what: k })); g.at('Cy', SPOTS.table, 0.9); ok(g.do('Cy', 'plate')); }
    no(g.do('Cy', 'bell'), 'not-everybody'); for (const id of ['Ann', 'Ben', 'Cy']) g.at(id, SPOTS.table, 0.9); ok(g.do('Cy', 'bell')); assert.equal(p.won, true);
  }
});

test('leaving lets everything go, and nothing gets lost', () => {
  const g = game(3, 5), p = g.p(); p.done.jump = true; g.at('Ben', SPOTS.halfE); ok(g.do('Ben', 'take', { what: 'east' })); g.at('Ben', [0, 2]); R.onLeave(g.room, 'Ben'); g.room.players.delete('Ben'); assert.ok(Array.isArray(p.things.east)); assert.ok(Math.abs(p.things.east[0]) > 1.4);
  const pin = R.pinAt(p, 1); g.at('Ann', pin); g.at('Cy', pin); ok(g.do('Ann', 'hold-start', { target: 'reel', i: 1 })); ok(g.do('Cy', 'string', { i: 1 })); R.onLeave(g.room, 'Ann'); g.room.players.delete('Ann'); assert.deepEqual(p.walk, {}); assert.equal(p.reels[1].by, null);
  for (const [x, z] of [[0, -15], [0, 0], [30, -20], [-3, -9]]) { const [a, y, b] = R.rest(x, z); assert.ok(Math.abs(groundAt(a, b) - y) < 0.01 && y >= 0, `${a},${y},${b}`); }
});

test('one thing in your hands at a time', () => {
  const g = game(3, 6), p = g.p(); p.done.jump = true; const a = R.pinAt(p, 0), b = R.pinAt(p, 1);
  g.at('Ann', a); ok(g.do('Ann', 'hold-start', { target: 'reel', i: 0 })); g.at('Ben', b); ok(g.do('Ben', 'hold-start', { target: 'reel', i: 1 })); assert.equal(p.reels[1].by, 'Ben');
  g.at('Ann', b); ok(g.do('Ann', 'string', { i: 1 })); assert.equal(p.reels[0].by, null); assert.deepEqual(p.walk, { Ann: 1 });
  g.at('Ann', SPOTS.flags); ok(g.do('Ann', 'take', { what: 'f0' })); assert.deepEqual(p.walk, {}); g.at('Ben', SPOTS.flags); ok(g.do('Ben', 'take', { what: 'f1' })); assert.equal(p.reels[1].by, null);
});

test('the string stays in the yellow half', () => {
  const g = game(2, 6), p = g.p(); p.done.jump = true; const pin = R.pinAt(p, 0); g.at('Ann', pin); g.at('Ben', pin); ok(g.do('Ann', 'hold-start', { target: 'reel', i: 0 })); ok(g.do('Ben', 'string', { i: 0 }));
  g.at('Ben', [pin[0] + 0.5, pin[1]]); g.do('Ann', 'tick'); assert.deepEqual(p.walk, { Ben: 0 });
  g.at('Ben', SPOTS.halfE); g.do('Ann', 'tick'); assert.deepEqual(p.walk, {}); assert.equal(p.reels[0].by, 'Ann');
});

test('the last hint for the plates says where to stand, and you can get there', () => {
  for (const [burners, start, best] of TANKS) {
    const steps = P.guide(start, burners); assert.equal(steps.length, best); let pos = start, on = steps.from, last;
    for (const t of steps) { assert.ok(P.walk(pos, on).includes(t.on), `${on} to ${t.on}`); on = t.on; last = P.turn(pos, burners[t.b], t.heat); pos = last.pos; }
    assert.ok(last.ram.some(([i, j]) => P.atDock(pos, i, j) && P.walk(pos, on).some((q) => q === i || q === j)));
  }
  const p = game(2, 4).p(); p.done.jump = p.done.map = p.done.shaker = p.done.hall = true; for (const on of [[-1], [0, -1], [1, 2, -1], [3, -1]]) { const t = R.lastHint(p, 'sea', on); assert.ok(/^(From the south dock: |Whoever is on |Somebody goes from the south dock to |From here it's hard)/.test(t), t); assert.ok(t.length < 330, t); }
});

test('skipping works for every stage, and there are hints for all of it', () => {
  for (const st of ['jump', 'station', 'sea', 'model', 'ready', 'lava', 'boat', 'end']) { const g = game(2, 8); R.skipTo(g.room, st, g.now()); for (const k of R.availableHints(g.p())) { const t = R.lastHint(g.p(), k); assert.ok(t && !/undefined|NaN|null/.test(t), `${st} ${k}: ${t}`); } g.do('Ann', 'tick'); assert.ok(JSON.stringify(g.p()).length < 9000); }
});

test('nothing breaks on nonsense', () => {
  const rnd = seeded(12), acts = ['land', 'hold-start', 'hold-end', 'reel', 'string', 'chalk', 'flag', 'shake', 'count', 'dial', 'door', 'key', 'valve', 'stir', 'lever', 'splash', 'clay', 'jug', 'pour', 'start', 'nozzle', 'spray', 'bell', 'plate', 'take', 'drop', 'hint', 'read', 'tick', 'nope'], vals = [null, undefined, -1, 0, 1, 2, 3, 1e9, 'x', NaN, {}, [], 'f0', 'r1', 'key', 'west', 'east', 'reel', 'pump'], ks = ['i', 'k', 't', 'by', 'q', 'x', 'y', 'side', 'b', 'heat', 'v', 'cell', 'what', 'target', 'puzzle'];
  const all = Object.values(SPOTS).flatMap((s) => (typeof s === 'function' ? [s(0)] : Array.isArray(s[0]) ? s : [s]));
  for (const st of ['jump', 'station', 'sea', 'model', 'ready', 'lava', 'boat']) { const g = game(3, 11); R.skipTo(g.room, st, g.now()); for (let i = 0; i < 6000; i++) { const id = NAMES[Math.floor(rnd() * 3)]; if (rnd() < 0.2) g.at(id, all[Math.floor(rnd() * all.length)]); g.wait(rnd() * 600); const pay = {}; for (const k of ks) if (rnd() < 0.4) pay[k] = vals[Math.floor(rnd() * vals.length)]; const r = g.do(id, acts[Math.floor(rnd() * acts.length)], rnd() < 0.05 ? null : pay); assert.equal(typeof r.ok, 'boolean'); } JSON.stringify(g.p()); const h = Object.values(g.p().hands); assert.equal(new Set(h).size, h.length); }
});
void cellAt;
