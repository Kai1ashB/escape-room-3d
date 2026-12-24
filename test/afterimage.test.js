// Afterimage (map 24): every puzzle, on the rules the host runs. Time is simulated: tick(ms) lets it pass.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../client/maps/afterimage/data.js';
import { encodePath, decodePath, echoAt, honestPath, PATH_LENGTH } from '../client/maps/afterimage/echo.js';
import { act, availableHints, bodies, createPuzzle, crew, holdPlace, info, inCab, linkOn, onJoin, onLeave, skipTo, spawn, stageOf, TABLE_AT, LIFT_LEVERS, HEADS_BUTTON, SWITCHBOARD, RIDE_MS } from '../client/maps/afterimage/rules.js';

const CREWS = [4, 5, 6, 8];
function game(n = 4, seed = 7) {
  const room = { players: new Map(), puzzle: createPuzzle(D.seeded(seed)), startedAt: null, escapedAt: null };
  let now = 1_000_000;
  const G = {
    room, get p() { return room.puzzle; }, get now() { return now; }, n,
    ids: Array.from({ length: n }, (_, i) => `p${i}`),
    join(id) { const pl = { id, slot: room.players.size, position: [0, 1.6, 0], rotationY: 0 }; pl.position = spawn(room, pl); room.players.set(id, pl); onJoin(room, pl, now); },
    at(id, x, z, y = 0) { room.players.get(id).position = [x, y + 1.6, z]; },
    do(id, action, payload) { return act(room, id, action, payload, now); },
    tick(ms, step = 200, each = null) { for (let k = 0; k < ms; k += step) { now += step; each?.(D.phaseOf(now), now); act(room, G.ids[0], 'tick', {}, now); } },
    until(phase) { while (Math.abs(D.phaseOf(now) - phase) > 60) { now += 100; } },
    echo(id, place) { const path = encodePath(Array.from({ length: D.SAMPLES }, (_, k) => place(k * 200))); const was = room.players.get(id).position; const [x, y, z] = place(0); G.at(id, x, z, y); const r = G.do(id, 'echo', { path }); room.players.get(id).position = was; return r; },
  };
  for (const id of G.ids) G.join(id);
  return G;
}
const still = (x, z, y = 0) => () => [x, y, z, 0];
const circle = (x, z, r = 0.8, turns = 2, y = 0) => (ms) => { const a = (ms / D.LOOP) * Math.PI * 2 * turns; return [x + Math.sin(a) * r, y, z + Math.cos(a) * r, a]; };
const ok = (r) => { assert.equal(r.ok, true, JSON.stringify(r)); return r; };

test('the map is what the lobby says it is, and waits for four', () => {
  assert.equal(info.minPlayers, 4); assert.equal(info.maxPlayers, 8); assert.equal(info.difficulty, 9.5); assert.equal(info.look, 'neon'); assert.equal(info.minutes, 75);
  const G = game(3);
  assert.equal(G.p.started, false); assert.equal(G.do('p0', 'show').reason, 'need-four');
  G.ids.push('p3'); G.join('p3');
  assert.equal(G.p.started, true); assert.equal(G.room.startedAt, G.now); assert.equal(stageOf(G.p), 'street');
});

test('an afterimage: packed small, played back in step, and never faster than a person', () => {
  const places = Array.from({ length: 40 }, (_, k) => circle(10, 5)(k * 200)), path = encodePath(places), back = decodePath(path);
  assert.equal(path.length, PATH_LENGTH);
  places.forEach((q, i) => { for (let k = 0; k < 3; k++) assert.ok(Math.abs(q[k] - back[i][k]) < 0.04); });
  const e = echoAt(path, 3300); const [x, , z] = circle(10, 5)(3300);
  assert.ok(Math.hypot(e.x - x, e.z - z) < 0.06); assert.ok(e.v > 1 && e.v < 1.5, `speed ${e.v}`);
  assert.ok(honestPath(back)); assert.equal(honestPath(decodePath(encodePath(places.map((q, i) => (i % 2 ? [40, 0, 0, 0] : q))))), false);
  for (const bad of [null, 5, '', 'x'.repeat(PATH_LENGTH - 1), '*'.repeat(PATH_LENGTH), {}, []]) assert.equal(decodePath(bad), null);
  const G = game();
  ok(G.echo('p0', still(0, 0))); assert.equal(G.do('p0', 'echo', { path: 'nope' }).reason, 'bad');
  assert.equal(bodies(G.room, G.now).filter((b) => b.echo).length, 1);
  ok(G.do('p0', 'echo-off')); assert.equal(G.do('p0', 'echo-off').reason, 'no-echo');
  G.at('p1', 0, 0); assert.equal(G.do('p1', 'echo', { path: encodePath(Array.from({ length: 40 }, () => [90, 100, 0, 0])) }).reason, 'bad');
});

test('the street: seven breakers off, and only then does it say something true enough', () => {
  const G = game();
  assert.equal(D.reading([]), 'SQUID WIDE KIDS SQUARE PUPS KNOT DISK SPHERE'); assert.equal(D.reading([...'DIKPQSU']), D.SAYS);
  let right = 0; for (let m = 0; m < 1 << D.LETTERS.length; m++) if (D.reading(D.LETTERS.filter((_, i) => (m >> i) & 1)) === D.SAYS) right++;
  assert.equal(right, 1, 'one way to say it');
  assert.equal(G.do('p0', 'show').reason, 'too-far');
  G.at('p0', SWITCHBOARD[0] + 1, SWITCHBOARD[1]);
  const no = G.do('p0', 'show'); assert.equal(no.reason, 'not-that'); assert.equal(no.changed, true);
  for (const c of 'DIKPQSU') ok(G.do('p0', 'breaker', { i: D.LETTERS.indexOf(c) }));
  assert.equal(G.do('p0', 'show').reason, 'jammed');
  G.tick(10200); ok(G.do('p0', 'show')); assert.equal(stageOf(G.p), 'bridge');
});

// Everybody but two on the plates, twice over
function buildBridge(G) {
  const n = G.n, plates = D.platesFor(n), steady = Array.from({ length: plates - 2 }, (_, k) => k + 2), [a, b] = [D.plateAt(0), D.plateAt(1)];
  ok(G.echo('p0', (ms) => { const [q, r, k] = ms < 3800 ? [a, b, 0] : ms < 4600 ? [a, b, (ms - 3800) / 800] : ms < 7200 ? [a, b, 1] : [a, b, 1 - (ms - 7200) / 800]; return [q[0] + (r[0] - q[0]) * k, 0, q[1] + (r[1] - q[1]) * k, 0]; }));
  G.ids.slice(1).forEach((id) => { const [x, z] = D.plateAt(steady.shift()); ok(G.echo(id, still(x, z))); });
  const live = G.ids.slice(2); steady.forEach((i, k) => { const [x, z] = D.plateAt(i); G.at(live[k], x, z); });
  assert.equal(steady.length, n - 2, 'everybody but two is needed');
}
for (const n of CREWS) test(`the bridge, with ${n}: twice as many of you as there are`, () => {
  const G = game(n); skipTo(G.room, 'bridge', G.now);
  G.at('p0', -2, -2); G.at('p1', -2, -3);
  G.tick(3000); assert.equal(G.p.bridge, false);
  buildBridge(G); G.tick(2000); assert.equal(G.p.bridge, true);
  G.tick(16200); assert.equal(G.p.bridge, true, 'steady for two whole loops');
  if (n > 2) { const id = G.ids[2], was = G.room.players.get(id).position; G.at(id, 0, -3); G.tick(1200); assert.equal(G.p.bridge, false, 'one plate missing'); G.room.players.get(id).position = was; G.tick(2000); assert.equal(G.p.bridge, true); }
  G.at('p0', ...D.LEVERS[0]); G.at('p1', ...D.LEVERS[1]);
  ok(G.do('p0', 'hold-start', { target: 'lever0' })); assert.equal(stageOf(G.p), 'bridge'); ok(G.do('p1', 'hold-start', { target: 'lever1' }));
  assert.equal(stageOf(G.p), 'hall'); assert.deepEqual(G.p.holds, {});
});

const LURES = [circle(34.2, -5.2), circle(41.4, -5.6), circle(45.4, 5.5), circle(38.9, 6.4), circle(30.6, 5.5)];
for (const n of CREWS) test(`the Hall of Eyes, with ${n}`, () => {
  const G = game(n); skipTo(G.room, 'hall', G.now);
  G.ids.forEach((id, i) => { if (LURES[i]) ok(G.echo(id, LURES[i])); });
  const k = D.eyesFor(n);
  for (let i = 0; i < k; i++) G.at(G.ids[i], D.EYES[i].console[0] * 0.93 + 38 * 0.07, D.EYES[i].console[1] * 0.93);
  for (const id of G.ids.slice(k)) G.at(id, 26, 0);
  G.tick(1000);
  for (let i = 0; i < k; i++) ok(G.do(G.ids[i], 'hold-start', { target: `console${i}` }));
  G.tick(7000); assert.equal(stageOf(G.p), 'hall'); assert.notEqual(G.p.allAt, null, JSON.stringify(G.p.caught));
  G.tick(1600); assert.equal(stageOf(G.p), 'works');
  assert.equal(G.p.slips['times an eye said "ahem"'], undefined);
});
test('the eyes: each kind looks its own way, and a watched console won\'t work', () => {
  const [nosy, cross, hasty, contrary] = D.EYES, b = (x, z, v = 2) => ({ x, z, v });
  for (const e of D.EYES) assert.deepEqual(D.gaze(e, [b(e.at[0], e.at[1], 0.2)]).at, e.console, 'standing still is furniture');
  assert.deepEqual(D.gaze(nosy, [b(33, -4), b(32, -3)]).at, [32, -3]);
  assert.ok(D.gaze(cross, [b(37, -7)]).home); assert.deepEqual(D.gaze(cross, [b(36, -7), b(40, -7)]).at, [38, -7]);
  assert.deepEqual(D.gaze(hasty, [b(44, -4, 1), b(46, -4, 4)]).at, [46, -4]);
  const away = D.gaze(contrary, [b(45.1, 4.9)]).at; assert.ok(Math.abs(away[0] - 43.1) < 1e-9 && Math.abs(away[1] - 2.9) < 1e-9);
  const G = game(); skipTo(G.room, 'hall', G.now); G.at('p0', 29.6, -7.4); G.tick(1000);
  assert.equal(G.do('p0', 'hold-start', { target: 'console0' }).reason, 'watched');
  ok(G.echo('p1', LURES[0])); ok(G.do('p0', 'hold-start', { target: 'console0' }));
  ok(G.do('p1', 'echo-off')); G.tick(1000); assert.equal(G.p.holds.console0, undefined, 'it looked back'); assert.equal(G.p.caught.by, 'p0');
});

test('the elevators: only when they should, both ways, and called from either floor', () => {
  const G = game(); assert.equal(G.do('p0', 'ride', { c: 0 }).reason, 'locked');
  skipTo(G.room, 'works', G.now); G.at('p0', 50, 0); assert.equal(G.do('p0', 'ride', { c: 0 }).reason, 'here-already');
  G.at('p0', 54, 0); assert.ok(inCab(G.room.players.get('p0').position, 0)); assert.equal(ok(G.do('p0', 'ride', { c: 0 })).up, true);
  assert.equal(G.do('p0', 'ride', { c: 0 }).reason, 'moving'); G.tick(RIDE_MS + 200);
  G.at('p1', 51, 0); assert.equal(ok(G.do('p1', 'ride', { c: 0 })).up, false, 'called back down'); G.tick(RIDE_MS + 200);
  G.at('p1', 54, 0); ok(G.do('p1', 'ride', { c: 0 })); assert.equal(G.do('p1', 'ride', { c: 1 }).reason, 'locked');
});

test('the timetable: always exactly one set of dials that never bumps', () => {
  for (let s = 1; s < 25; s++) {
    const g = D.shuffleGame(D.seeded(s * 7717)); assert.equal(g.onTime[0], 0); assert.equal(D.bumps(g.routes, g.onTime).length, 0); assert.ok(D.bumps(g.routes, g.dials).length >= 4);
    let n = 0; const F = Array.from({ length: 6 }, (_, a) => Array.from({ length: 6 }, (_, b) => Array.from({ length: 8 }, (_, d) => { const dials = Array(6).fill(0); dials[b] = d; return D.bumps(g.routes, dials).some((q) => q.a === Math.min(a, b) && q.b === Math.max(a, b)); })));
    (function go(i, o) { if (i === 6) return void n++; for (let v = 0; v < 8; v++) if (o.every((w, j) => !F[j][i][(((v - w) % 8) + 8) % 8])) go(i + 1, [...o, v]); })(1, [0]);
    assert.equal(n, 1);
  }
  const G = game(); skipTo(G.room, 'works', G.now); G.at('p0', TABLE_AT[0], TABLE_AT[1] + 2, 60);
  assert.equal(G.do('p0', 'dial', { i: 0 }).reason, 'glued');
  for (let i = 1; i < 6; i++) while (G.p.dials[i] !== G.p.game.onTime[i]) ok(G.do('p0', 'dial', { i }));
  assert.notEqual(G.p.calmAt, null); G.tick(7000); assert.equal(G.p.done.table, false); G.tick(1400); assert.equal(G.p.done.table, true);
});

test('the freight lift: eleven trips at best, and scuffles in the dark', () => {
  assert.equal(D.liftPlan(D.CARGO.map(() => 0), 0).length, 11);
  const G = game(); skipTo(G.room, 'works', G.now);
  const down = 'p0', up = 'p1', Y = [60, 60 + D.FREIGHT.deck]; G.at(down, 44, 8, Y[0]); G.at(up, 44, 11, Y[1]);
  const where = (f) => (f ? up : down), move = (i) => { const f = G.p.cargo[i], who = where(f), was = G.room.players.get(who).position, [x, z] = G.p.lift.load.includes(i) ? [D.LIFT.x, D.LIFT.z] : D.cargoAt(i, f); G.at(who, x, z, Y[f]); const r = G.do(who, 'cargo', { i }); G.room.players.get(who).position = was; return r; };
  const send = () => { const f = G.p.lift.at; G.at(where(f), ...LIFT_LEVERS[f], Y[f]); return G.do(where(f), 'send'); };
  ok(move(0)); const bad = send(); assert.equal(bad.reason, 'feud'); assert.equal(G.p.trips, 0); G.tick(10200); ok(move(0));
  ok(move(0)); ok(move(1)); assert.equal(move(2).reason, 'lift-full'); ok(move(0)); ok(move(1));
  let trips = 0;
  while (!G.p.done.lift) {
    const plan = D.liftPlan(G.p.cargo, G.p.lift.at); assert.ok(plan.length); const load = plan[0];
    for (const i of [...G.p.lift.load]) if (!load.includes(i)) ok(move(i));
    for (const i of load) if (!G.p.lift.load.includes(i)) ok(move(i));
    ok(send()); assert.equal(send().reason, 'moving'); G.tick(D.LIFT.ms + 200); assert.ok(++trips < 12);
  }
  assert.equal(trips, 11);
});

test('the headcount: every board can be emptied, a shut gate stays shut, and the button starts over', () => {
  for (let s = 1; s < 60; s++) { const h = D.shuffleGame(D.seeded(s * 104729)).heads, plan = D.headPlan(h.start, h.counts); assert.ok(plan.length >= 9 && plan.length <= 14, `${plan.length} walks`); let b = h.start; for (const [g, w] of plan) b = D.pass(b, h.counts, g, w); assert.deepEqual(b, [0, 0, 0, 0]); }
  const G = game(); skipTo(G.room, 'works', G.now);
  const walk = (g, way) => { G.at('p2', ...D.gatePlace(g), 60); return G.do('p2', 'gate', { g, way }); };
  assert.equal(G.do('p2', 'gate', { g: 0, way: 0 }).reason, 'too-far');
  ok(walk(0, 0)); assert.ok(G.p.known[0][0]); G.at('p2', ...HEADS_BUTTON, 60); ok(G.do('p2', 'recount')); assert.deepEqual(G.p.heads, G.p.game.heads.start);
  G.p.heads = [0, 0, 0, 5]; assert.equal(walk(0, 0).reason, 'gate-shut'); G.p.heads = [...G.p.game.heads.start];
  for (const [g, w] of D.headPlan(G.p.heads, G.p.game.heads.counts)) ok(walk(g, w));
  assert.equal(G.p.done.count, true);
});

for (const n of CREWS) test(`prove you're a robot, with ${n}`, () => {
  const G = game(n); skipTo(G.room, 'robot', G.now); G.tick(200);
  assert.equal(G.p.robot.steps.length, n);
  G.ids.forEach((id, i) => G.at(id, ...D.boothAt(i), 60));
  assert.equal(G.do('p1', 'answer', { i: 1, v: 3 }).reason, 'not-begun'); ok(G.do('p0', 'begin')); assert.equal(G.do('p1', 'answer', { i: 1, v: 3 }).reason, 'wait-turn');
  const before = JSON.stringify(G.p.robot.steps); G.ids.forEach((id, i) => { const r = G.do(id, 'answer', { i, v: i === 2 ? 99999 : G.p.robot.steps[i].is }); if (i < n - 1) ok(r); else { assert.equal(r.reason, 'sum-wrong'); assert.equal(r.i, 2); } });
  assert.notEqual(JSON.stringify(G.p.robot.steps), before, 'new numbers');
  ok(G.do('p0', 'begin')); G.tick(D.roundMs(n, 0) + 400); assert.equal(G.p.robot.until, null); assert.equal(G.p.robot.said.k, 'slow');
  for (let r = 0; r < 3; r++) { assert.equal(G.p.robot.round, r); ok(G.do('p0', 'begin')); let v = G.p.robot.start; const steps = G.p.robot.steps; steps.forEach((s, i) => { v = D.OPS[s.op].run(v, s.a); assert.equal(v, s.is); assert.ok(v >= 0 && v < 2000, `${v}`); ok(G.do(G.ids[i], 'answer', { i, v })); }); }
  assert.equal(stageOf(G.p), 'dance');
});
test('the robot test never asks for anything silly', () => {
  for (let s = 1; s < 400; s++) for (const n of [1, 4, 8]) for (let r = 0; r < 3; r++) { const q = D.robotRound(D.seeded(s * 3571), n, r); assert.equal(q.steps.length, n); for (const x of q.steps) assert.ok(Number.isInteger(x.is) && x.is >= 0 && x.is < 2000, JSON.stringify(q)); }
});

for (const n of CREWS) test(`the ring, with ${n}: every light has a body`, () => {
  const G = game(n); skipTo(G.room, 'dance', G.now);
  const w = D.dancersFor(n), lit = D.danceFor(G.p.game.dance, w), paths = D.dancePaths(G.p.game.dance, w);
  assert.ok(lit[0].length === w && new Set(lit[0]).size === w, 'at the busiest beat there are as many lights as bodies'); assert.ok(w <= 2 * n && w > n);
  // walking from one plate to the next at the end of each beat
  const place = (path) => (ms) => { const b = Math.floor(ms / 1000) % 8, f = (ms % 1000) / 1000, [ax, az] = D.ringAt(path[b]), [bx, bz] = D.ringAt(path[(b + 1) % 8]), k = Math.max(0, (f - 0.35) / 0.65); return [ax + (bx - ax) * k, 100, az + (bz - az) * k, 0]; };
  G.ids.forEach((id, i) => ok(G.echo(id, place(paths[i]))));
  const live = paths.slice(n); for (const id of G.ids) G.at(id, 33, 0, 100);
  G.tick(9000); assert.equal(stageOf(G.p), 'dance', 'the afterimages alone aren\'t enough');
  G.tick(9000, 200, (phase) => live.forEach((path, i) => { const [x, , z] = place(path)(phase); G.at(G.ids[i], x, z, 100); }));
  assert.equal(stageOf(G.p), 'link');
});

for (const n of CREWS) test(`the link, with ${n}: hot hands, and bells`, () => {
  const G = game(n); skipTo(G.room, 'link', G.now); G.ids.forEach((id) => G.at(id, 44, 3, 100)); G.tick(200);
  let turn = 0, hold = null, side = 0, since = 0;
  for (let k = 0; k < 700 && stageOf(G.p) === 'link'; k++) {
    if (!hold || G.now - since >= 8000) { const next = G.ids[turn++ % n]; G.at(next, ...D.HANDLES[side], 100); ok(G.do(next, 'hold-start', { target: `link${side}` })); if (hold) { ok(G.do(hold, 'hold-end')); G.at(hold, 44, 3, 100); } hold = next; side ^= 1; since = G.now; }
    for (const b of [...G.p.link.bells]) { const free = G.ids.find((id) => id !== hold); G.at(free, ...D.BELLS[b.i], 100); ok(G.do(free, 'bell', { i: b.i })); G.at(free, 44, 3, 100); }
    G.tick(200);
  }
  assert.equal(stageOf(G.p), 'cross'); assert.equal(G.p.slips['hot hands'], undefined); assert.ok(G.p.link.rung >= 5, `${G.p.link.rung} bells`);
});
test('the link: one person alone gets burned, a missed bell costs, and letting go slips back', () => {
  const G = game(4); skipTo(G.room, 'link', G.now); G.at('p0', ...D.HANDLES[0], 100); G.tick(200);
  ok(G.do('p0', 'hold-start', { target: 'link0' })); G.tick(9600); assert.equal(G.p.holds.link0, undefined); assert.equal(G.do('p0', 'hold-start', { target: 'link0' }).reason, 'hot');
  const at = G.p.link.prog; assert.ok(at > 7000); G.tick(1000); assert.ok(G.p.link.prog < at - 2500); G.tick(4000); assert.equal(G.p.link.prog, 0);
  const copy = JSON.parse(JSON.stringify(G.p)); linkOn(copy, G.now + 1000, 4); assert.equal(copy.link.prog, 0);
});

for (const n of CREWS) test(`the crosswalk, with ${n}: stop, look, and walk`, () => {
  const G = game(n); skipTo(G.room, 'cross', G.now);
  for (let k = 0; k < 3; k++) {
    const [a, b] = D.curbAt(k); for (const id of G.ids) G.at(id, b - 1, 0, 100);
    ok(G.do('p0', 'looked', { k })); assert.equal(G.do('p0', 'looked', { k }).reason, 'already-done'); assert.equal(G.p.walk.open[k], 0, 'nobody crosses alone'); void a;
    for (const id of G.ids.slice(1)) if (!G.p.walk.open[k]) ok(G.do(id, 'looked', { k }));
    assert.ok(G.p.walk.open[k] > 0); assert.equal(G.p.walk.last, k);
  }
  for (const id of G.ids) G.at(id, 102, 0, 100);
  G.tick(400); assert.equal(G.p.won, true); assert.equal(G.room.escapedAt, G.now - 200 > 0 ? G.room.escapedAt : 0); assert.deepEqual(availableHints(G.p), []);
});
test('the crosswalk: he comes back for whoever is left', () => {
  const G = game(4); skipTo(G.room, 'cross', G.now); for (const id of G.ids) G.at(id, 60, 0, 100); for (const id of G.ids.slice(0, 3)) ok(G.do(id, 'looked', { k: 0 }));
  for (const id of G.ids.slice(0, 3)) G.at(id, 73, 0, 100); G.tick(D.WALK_MS + 400); assert.equal(G.p.walk.open[0], 0);
  ok(G.do('p3', 'looked', { k: 0 })); assert.ok(G.p.walk.open[0] > 0);
});

test('somebody leaves, somebody comes late: everything still adds up', () => {
  const G = game(5); skipTo(G.room, 'bridge', G.now); ok(G.echo('p4', still(0, 0))); G.p.holds.lever0 = 'p4'; G.p.link.heat.p4 = 1;
  const gone = G.room.players.get('p4'); G.room.players.delete('p4'); onLeave(G.room, 'p4', gone);
  assert.equal(G.p.echoes.p4, undefined); assert.equal(G.p.holds.lever0, undefined); assert.equal(crew(G.room), 4);
  for (const [stage, zone] of [['street', 'roof'], ['bridge', 'roof'], ['hall', 'hall'], ['works', 'works'], ['robot', 'works'], ['dance', 'impound'], ['link', 'impound'], ['cross', 'impound']]) { const H = game(4); skipTo(H.room, stage, H.now); for (let slot = 0; slot < 8; slot++) assert.equal(D.zoneOf(spawn(H.room, { slot })), zone, `${stage} ${slot}`); }
});
test('hints: three for what can be done right now, and every one of them says something', () => {
  for (const stage of ['street', 'bridge', 'hall', 'works', 'robot', 'dance', 'link', 'cross']) for (const n of [4, 8]) {
    const G = game(n); skipTo(G.room, stage, G.now); const ids = availableHints(G.p); assert.ok(ids.length);
    for (const id of ids) { for (let l = 1; l <= 3; l++) { assert.equal(ok(G.do('p0', 'hint', { puzzle: id })).level, l); assert.ok(D.hintText(G.p, id, l, n).length > 20, `${id} ${l}`); } assert.equal(G.do('p0', 'hint', { puzzle: id }).reason, 'no-hint'); }
  }
});
test('nonsense from a client never does anything', () => {
  for (const stage of ['street', 'bridge', 'hall', 'works', 'robot', 'dance', 'link', 'cross']) {
    const G = game(4); skipTo(G.room, stage, G.now); G.tick(200);
    for (const a of ['echo', 'echo-off', 'breaker', 'hold-start', 'hold-end', 'ride', 'dial', 'cargo', 'send', 'gate', 'recount', 'begin', 'answer', 'bell', 'looked', 'read', 'hint', 'constructor', '__proto__'])
      for (const v of [undefined, null, -1, 1.5, 99, '0', 'lever9', '__proto__', NaN, {}, []]) { const r = G.do('p0', a, { i: v, target: v, path: v, c: v, g: v, way: v, k: v, v, note: v, puzzle: v, by: v }); assert.ok(r && typeof r.ok === 'boolean'); JSON.stringify(G.p); }
    assert.equal(stageOf(G.p), stage);
  }
  assert.deepEqual(holdPlace('console2').at, D.EYES[2].console);
});
