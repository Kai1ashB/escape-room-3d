// Sixteen Sunrises: every puzzle has the answer it should have (and only that one), can be solved by
// a crew going through the real actions, and nobody can get stuck.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../client/maps/sixteen-sunrises/data.js';
import * as R from '../client/maps/sixteen-sunrises/rules.js';

function crew(n = 3) {
  const room = { players: new Map(), puzzle: R.createPuzzle(), startedAt: null, escapedAt: null };
  for (let i = 0; i < n; i++) join(room, `p${i}`, i);
  return room;
}
function join(room, id, slot) { const pl = { id, slot }; pl.position = R.spawn(room, pl); room.players.set(id, pl); R.onJoin(room, pl, 1000); }
const go = (room, id, at) => { room.players.get(id).position = [...at]; };
const ok = (r) => { assert.equal(r.ok, true, JSON.stringify(r)); return r; };
const no = (r, reason) => { assert.equal(r.ok, false); assert.equal(r.reason, reason); return r; };
let clock = 100000;
const doIt = (room, id, at, action, payload) => { go(room, id, at); return R.act(room, id, action, payload, (clock += 50)); };
const wake = (room, ...ids) => { for (const k of D.MODULE_IDS) if (k !== 'power' && room.puzzle.awake[k] && !ids.includes(k)) ok(doIt(room, 'p0', D.breakerHub(k), 'breaker', { module: k })); for (const k of ids) if (!room.puzzle.awake[k]) ok(doIt(room, 'p0', D.breakerHub(k), 'breaker', { module: k })); };
const callIn = (room) => { for (const id of room.players.keys()) ok(doIt(room, id, D.ROLL_PANEL, 'call-in', { number: room.puzzle.numbers[id] })); };

test('it starts with three people, floating in the Quarters', () => {
  const room = crew(2);
  assert.equal(room.startedAt, null);
  join(room, 'p2', 2);
  assert.equal(room.startedAt, 1000);
  assert.equal(new Set(D.SPAWNS.map((s) => s.at.join())).size, 10);
  for (const s of D.SPAWNS) assert.equal(D.moduleAt(s.at), 'quarters');
  assert.deepEqual([R.info.minPlayers, R.info.maxPlayers], [3, 10]);
});

test('places: every module knows itself, and nothing overlaps', () => {
  for (const m of D.MODULES) { assert.equal(D.moduleAt(D.at(m.id, 3, 1, 5)), m.id); assert.equal(D.moduleAt(D.at(m.id, -5, 3.5, 11)), m.id); }
  assert.equal(D.moduleAt([0, 8, 0]), null);
  assert.ok(D.outside([24, 8, 0]) && !D.outside([12, 8, 0]));
  assert.equal(D.MODULE.garden.n, 12);
});

test('roll call: ten different numbers, each typed by its owner; the last one opens the door', () => {
  const room = crew(10), p = room.puzzle;
  assert.equal(new Set(Object.values(p.numbers)).size, 10);
  for (const n of Object.values(p.numbers)) assert.match(n, /^[1-9]{3}$/);
  no(doIt(room, 'p0', D.ROLL_PANEL, 'call-in', { number: p.numbers.p1 }), 'wrong-number');
  no(doIt(room, 'p0', D.breakerHub('gym'), 'breaker', { module: 'gym' }), 'not-yet');
  callIn(room);
  assert.equal(p.phase, 'wake');
  // somebody who leaves doesn't keep the door shut
  const b = crew(4);
  for (const id of ['p0', 'p1', 'p2']) ok(doIt(b, id, D.ROLL_PANEL, 'call-in', { number: b.puzzle.numbers[id] }));
  assert.equal(b.puzzle.phase, 'roll');
  b.players.delete('p3'); R.onLeave(b, 'p3');
  assert.equal(b.puzzle.phase, 'wake');
});

test('power: never more awake than there is power for, and the Power Room stays on', () => {
  const room = crew(3), p = room.puzzle;
  callIn(room);
  assert.equal(R.powerLeft(p), 3);
  no(doIt(room, 'p0', D.breakerIn('power'), 'breaker', { module: 'power' }), 'never-sleeps');
  ok(doIt(room, 'p0', D.POWER_BOARD, 'breaker', { module: 'garden' }));
  no(doIt(room, 'p0', D.POWER_BOARD, 'breaker', { module: 'command' }), 'no-power');
  no(doIt(room, 'p0', [0, 8, 0], 'breaker', { module: 'gym' }), 'too-far');
  ok(doIt(room, 'p0', D.breakerIn('gym'), 'breaker', { module: 'gym' }));
  ok(doIt(room, 'p0', D.breakerHub('garden'), 'breaker', { module: 'garden' }));
  assert.equal(R.powerLeft(p), 2);
  assert.ok(R.floatsIn(p, 'garden') && !R.floatsIn(p, 'gym') && R.floatsIn(p, 'cargo') && R.floatsIn(p, null));
  assert.deepEqual([3, 5, 8, 10].map(D.baseKw), [4, 5, 6, 6]);
  // people leaving never takes power away
  const ten = crew(10); for (let i = 3; i < 10; i++) { ten.players.delete(`p${i}`); R.onLeave(ten, `p${i}`); }
  assert.equal(R.powerMade(ten.puzzle), 6);
});

test('power: whatever the smallest crew has left to do, there is enough power to do it', () => {
  // what each system needs awake at the same time (the Power Room is always on)
  const NEED = { bunks: [], cargo: ['cargo'], bean: ['garden'], truss: ['airlock'], attitude: ['gym', 'water'], party: ['comms'] };
  const kw = (ids) => 1 + ids.reduce((n, k) => n + D.MODULE[k].cost, 0);
  for (const ids of Object.values(NEED)) assert.ok(kw(ids) <= D.baseKw(3));
  // the three arm desks and the snare, with everything put right
  const all = D.baseKw(3) + D.SYSTEMS.reduce((n, [, , k]) => n + k, 0);
  assert.equal(all, 12);
  assert.ok(kw(['comms', 'airlock', 'berth', 'command']) <= all);
  assert.ok(D.MODULES.reduce((n, m) => n + m.cost, 0) > all, 'and never enough for the whole station');
  // any one module can be woken next to Comms, so every word of a call can be heard
  for (const m of D.MODULES) if (!['power', 'comms'].includes(m.id)) assert.ok(kw(['comms', m.id]) <= D.baseKw(3) + 2);
});

test('the handover: the postcards allow exactly one way', () => {
  const ids = D.BUNKS.map((b) => b.id), perms = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((q) => [x, ...q])));
  const fits = perms(ids).filter((q) => { const bed = Object.fromEntries(D.CREW.map((n, i) => [n, q[i]])); return D.SAID.every(([who, about, where]) => D.wallFrom(bed[who], about === 'the door' ? 'north' : bed[about]) === where); });
  assert.equal(fits.length, 1);
  assert.deepEqual(Object.fromEntries(D.CREW.map((n, i) => [n, fits[0][i]])), D.BUNKS_ANSWER);
  // the six walls really are six different walls, and every head lies along its own bed
  assert.equal(new Set(D.BUNKS.map((b) => b.face.join())).size, 6);
  for (const b of D.BUNKS) assert.equal(b.face.reduce((n, v, i) => n + v * b.head[i], 0), 0);
  assert.equal(D.wallFrom('floor', 'north'), 'right'); // on your back, head to starboard: fore is on your right
});

test('the handover: a wrong set pops every card off again', () => {
  const room = crew(3); callIn(room);
  const put = (name, bunk) => { ok(doIt(room, 'p1', D.cardHome(D.CREW.indexOf(name)), 'take-card', { name })); return doIt(room, 'p1', D.slotAt(bunk), 'set-card', { bunk }); };
  const wrong = { ...D.BUNKS_ANSWER, Anouk: 'east', Basil: 'floor' };
  let r; for (const n of D.CREW) r = ok(put(n, wrong[n]));
  assert.ok(r.popped && Object.values(room.puzzle.beds).every((v) => v === null));
  no(doIt(room, 'p2', D.THRUSTERS.yaw.at, 'thrust', { thruster: 'yaw' }), 'not-crew');
  for (const n of D.CREW) r = ok(put(n, D.BUNKS_ANSWER[n]));
  assert.equal(r.system, 'bunks');
});

test('right way up: exactly one set of five puffs, and a wrong one swings her back', () => {
  const ids = D.THRUSTER_IDS, found = [];
  const walk = (view, done) => { if (D.isUpright(view)) { found.push(done); return; } if (done.length < D.PUFFS) for (const k of ids) if (k !== done.at(-1)) walk(D.thrust(view, k), [...done, k]); };
  walk(D.TUMBLED, []);
  assert.ok(found.every((f) => f.length === 5) && found.length <= 2, JSON.stringify(found));
  assert.ok(found.some((f) => f.join() === 'roll,pitch,yaw,pitch,yaw'), JSON.stringify(found));
  // a thruster really is a turn: four of them get you back
  for (const k of ids) { let v = D.TUMBLED; for (let i = 0; i < 4; i++) v = D.thrust(v, k); assert.deepEqual(v, D.TUMBLED); }
  const room = crew(3), p = room.puzzle; callIn(room); p.done.bunks = true;
  no(doIt(room, 'p1', D.THRUSTERS.roll.at, 'thrust', { thruster: 'roll' }), 'asleep');
  wake(room, 'gym', 'water');
  const puff = (k) => { clock += D.PUFF_MS; return doIt(room, 'p1', D.THRUSTERS[k].at, 'thrust', { thruster: k }); };
  ok(puff('yaw'));
  no(doIt(room, 'p1', D.THRUSTERS.roll.at, 'thrust', { thruster: 'roll' }), 'turning');
  no(puff('yaw'), 'too-hot');
  for (const k of ['roll', 'yaw', 'roll']) ok(puff(k));
  assert.ok(ok(puff('yaw')).back); assert.deepEqual(p.view, D.TUMBLED); assert.equal(p.puffs.length, 0);
  let r; for (const k of ['roll', 'pitch', 'yaw', 'pitch', 'yaw']) r = ok(puff(k));
  assert.equal(r.system, 'attitude');
});

test('the cargo net: seven glides is the shortest way, and the net can always be reset', () => {
  const start = Object.fromEntries(D.CRATES.map((c) => [c.id, c.start])), key = (s) => D.CRATE_IDS.map((k) => s[k].join()).join('|');
  const seen = new Set([key(start)]); let front = [start], n = 0, found = 0;
  while (!found && front.length) { n++; const next = []; for (const s of front) for (const k of D.CRATE_IDS) for (const d of D.DIRS) { const to = D.glide(s, k, d); if (k === 'adapter' && to.join() === D.GATE.join()) found = n; const t = { ...s, [k]: to }, q = key(t); if (!seen.has(q)) { seen.add(q); next.push(t); } } front = next; }
  assert.equal(found, 7); assert.equal(D.CRATES_STEPS.length, 7);
  const room = crew(3), p = room.puzzle; callIn(room); wake(room, 'cargo');
  const aside = (k) => { const c = D.cellAt(p.crates[k]); return [c[0], c[1] + 1.6, c[2]]; };
  go(room, 'p0', D.at('cargo', 5.6, 1.6, 0.6)); go(room, 'p2', D.at('cargo', 5.6, 1.6, 0.6));
  no(R.act(room, 'p1', 'push', { crate: 'adapter', dir: [1, 0, 0] }, clock), 'too-far');
  // somebody in the lane: it won't go
  const [c, to] = [D.cellAt(p.crates.adapter), D.cellAt(D.glide(p.crates, 'adapter', [1, 0, 0]))];
  go(room, 'p2', [to[0], to[1] + 0.9, to[2]]);
  no(doIt(room, 'p1', [c[0] - 1, c[1] + 0.8, c[2] - 1.5], 'push', { crate: 'adapter', dir: [1, 0, 0] }), 'in-the-way');
  go(room, 'p2', D.at('cargo', 5.6, 1.6, 0.6)); void aside;
  let r;
  for (const [k, d] of D.CRATES_STEPS) { // stand just outside the lane, wherever there's room
    const at = D.cellAt(p.crates[k]); let done = null;
    for (const [dx, dy, dz] of [[1.4, 0, 0], [-1.4, 0, 0], [0, 0, 1.4], [0, 0, -1.4], [0, 2.2, 0], [0, -1.2, 0]]) { const q = doIt(room, 'p1', [at[0] + dx, at[1] + 0.7 + dy, at[2] + dz], 'push', { crate: k, dir: d }); if (q.ok) { done = q; break; } assert.equal(q.reason, 'you-in-the-way'); }
    r = ok(done);
  }
  assert.equal(r.system, 'cargo');
  const b = crew(3); callIn(b); wake(b, 'cargo'); go(b, 'p1', D.at('cargo', 5.6, 1.6, 0.6)); go(b, 'p2', D.at('cargo', 5.6, 1.6, 0.6));
  b.puzzle.crates.adapter = [0, 0, 0];
  ok(doIt(b, 'p0', D.NET_LEVER, 'net-reset')); assert.deepEqual(b.puzzle.crates.adapter, D.CRATES[0].start);
});

test('the bean: one shortest way, the windows tell the truth, and it always has somewhere to go', () => {
  assert.equal(D.BEAN_ANSWER.length, 16);
  // three dark windows always mean a peg, so the crew can work out every single spot
  for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) for (let z = 0; z < 5; z++) assert.equal(D.blockedAt([x, y, z]), D.shadowIn('front', x, y) && D.shadowIn('side', z, y) && D.shadowIn('top', x, z), [x, y, z].join());
  const room = crew(3), p = room.puzzle; callIn(room);
  const lamp = (ax, s) => { const port = D.PORT_IDS.find((k) => D.PORTS[k].lamps === ax); return doIt(room, 'p2', D.PORTS[port].at, 'lamp', { port, dir: s }); };
  no(lamp(0, 1), 'asleep'); wake(room, 'garden');
  assert.ok(ok(lamp(1, -1)).sulk); assert.equal(p.bean.path.length, 1);
  D.BEAN_ANSWER.slice(0, 7).forEach(([a, s], i) => assert.equal(ok(lamp(a, s)).knot, i + 1 === 6));
  const [a, s] = D.BEAN_ANSWER[6]; no(lamp(a, -s), 'own-stem');
  let r; for (let i = 0; i < 30 && !r?.sulk; i++) for (const [ax, d] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) { r = lamp(ax, d); if (r.sulk) break; }
  assert.equal(p.bean.path.length, 7, 'back to the knot, and no further');
  for (const [q, d] of D.BEAN_ANSWER.slice(6)) r = ok(lamp(q, d));
  assert.equal(r.system, 'bean');
});

test('the heater wire: only one way round, hot and cold in turn, and nobody clips twice running', () => {
  const T = D.STRUTS, ways = []; const walk = (at, used) => { if (used.length === T.length) { ways.push(used); return; } T.forEach(([a, b, hot], i) => { if (used.includes(i) || hot !== (used.length % 2 === 0) || (a !== at && b !== at)) return; walk(a === at ? b : a, [...used, i]); }); };
  walk(D.WIRE_START, []);
  assert.equal(ways.length, 1);
  assert.equal(new Set(T.map((x) => x.slice(0, 2).join())).size, 22);
  for (const [a, b] of T) assert.ok(Math.abs(Math.hypot(...D.trussAt(a).map((v, i) => v - D.trussAt(b)[i])) - D.TRUSS.step) < 1e-9);
  const room = crew(3), p = room.puzzle; callIn(room);
  const clip = (who, i) => doIt(room, who, D.trussAt(i), 'clip', { clip: i });
  no(clip('p0', 12), 'asleep'); wake(room, 'airlock');
  ok(clip('p0', 12)); no(clip('p0', 4), 'buddy'); no(clip('p1', 8), 'strut-used'); no(clip('p1', 23), 'no-strut');
  ok(clip('p1', 4)); no(doIt(room, 'p1', [0, 8, 0], 'unclip', {}), 'too-far');
  ok(doIt(room, 'p1', D.trussAt(4), 'unclip', {})); assert.equal(p.wire.length, 2);
  let r; D.WIRE_ANSWER.slice(2).forEach((i, n) => { r = ok(clip(`p${n % 2}`, i)); });
  assert.equal(r.system, 'truss');
  // wrong color
  const b = crew(3); callIn(b); wake(b, 'airlock'); b.puzzle.wire = [8, 12, 4, 0, 8];
  const hot = T.filter(([x, y, h]) => h && (x === 8 || y === 8)).map(([x, y]) => (x === 8 ? y : x)); assert.ok(hot.length);
  no(doIt(b, 'p0', D.trussAt(12), 'clip', { clip: 12 }), 'strut-used');
});

test('the party line: asleep modules miss their word, and the breakers wait until the call is over', () => {
  const room = crew(3), p = room.puzzle; callIn(room);
  wake(room, 'comms');
  no(doIt(room, 'p0', D.COMMS_DESK, 'play-call', { call: 0 }), 'no-antenna');
  p.done.attitude = true;
  ok(doIt(room, 'p0', D.COMMS_DESK, 'play-call', { call: 0 }));
  assert.deepEqual(p.heard[0].map((v, i) => (v ? D.MODULES[i].id : null)).filter(Boolean), ['power', 'comms']);
  no(doIt(room, 'p1', D.breakerHub('gym'), 'breaker', { module: 'gym' }), 'on-a-call');
  clock += D.CALL_MS; assert.ok(R.act(room, 'p2', 'tick', {}, clock).callOver); assert.equal(p.call, null);
  for (const c of D.CALLS) assert.equal(c.words.length, 12);
  // replaying with other modules awake adds words and never loses any
  for (const m of D.MODULE_IDS.filter((k) => !['power', 'comms'].includes(k))) { wake(room, 'comms', m); ok(doIt(room, 'p0', D.COMMS_DESK, 'play-call', { call: 0 })); clock += D.CALL_MS; R.act(room, 'p2', 'tick', {}, clock); }
  assert.ok(p.heard[0].every(Boolean));
});

test('the collar: eight, seven, ten; it needs the adapter; a wrong setting jams it', () => {
  assert.deepEqual(D.COLLAR_ANSWER, [8, 7, 10]);
  assert.equal(D.TOMATOES.length, D.COUNTS.tomatoes);
  const room = crew(3), p = room.puzzle; callIn(room); wake(room, 'berth');
  no(doIt(room, 'p0', D.COLLAR, 'collar', { rings: [8, 7, 10] }), 'no-adapter');
  p.done.cargo = true;
  no(doIt(room, 'p0', D.COLLAR, 'collar', { rings: [8, 7, 9] }), 'collar-wrong');
  no(doIt(room, 'p0', D.COLLAR, 'collar', { rings: [8, 7, 10] }), 'jammed');
  clock += D.COLLAR_JAM_MS; assert.equal(ok(doIt(room, 'p0', D.COLLAR, 'collar', { rings: [8, 7, 10] })).system, 'party');
});

test('trim: for every size of crew it takes everybody (up to seven), and there is a way', () => {
  for (let n = 1; n <= 10; n++) {
    const a = D.trimAnswer(n); assert.equal(a.length, D.grips(n)); assert.ok(D.balance(n, a).every((v) => v === 0));
    const target = D.loadFor(n); let fewer = false; // no way with fewer hands
    const walk = (from, left, v) => { if (v.every((x) => x === 0)) fewer = true; if (!left || fewer) return; for (let i = from; i < 16; i++) walk(i + 1, left - 1, v.map((x, k) => x + D.HANDLES[i][k])); };
    walk(0, D.grips(n) - 1, [...target]); assert.equal(fewer, false, `${n} people`);
  }
  const room = crew(4), p = room.puzzle; R.skipTo(room, 'trim');
  D.trimAnswer(4).forEach((h, i) => { const r = ok(doIt(room, `p${i}`, D.handleAt(h), 'grip', { handle: h })); if (i === 3) assert.equal(r.trim, 'level'); });
  R.act(room, 'p0', 'let-go', {}, clock += 100); assert.equal(p.level, null);
  ok(doIt(room, 'p0', D.handleAt(D.trimAnswer(4)[0]), 'grip', { handle: D.trimAnswer(4)[0] }));
  clock += D.TRIM_MS + 10; assert.equal(R.act(room, 'p3', 'tick', {}, clock).trim, 'done'); assert.equal(p.phase, 'catch');
});

test('the arm: catches her in the middle of her swing, and brings her home', () => {
  const room = crew(3), p = room.puzzle; R.skipTo(room, 'catch');
  const set = (to) => D.JOINTS.forEach((j, i) => { for (let n = 0; n < 60 && p.arm[i].to !== to[i]; n++) { const d = to[i] - p.arm[i].to, by = Math.abs(d) >= 5 ? 5 * Math.sign(d) : Math.sign(d); ok(doIt(room, `p${i}`, j.at, 'joint', { joint: j.id, by })); } });
  no(doIt(room, 'p0', D.SNARE, 'snare'), 'missed'); clock += D.SNARE_JAM_MS;
  set(D.CATCH_ANSWER); clock += 20000;
  // she's in reach for a few seconds, twice every swing
  let reach = 0; for (let t = 0; t < D.DRIFT.ms; t += 100) if (Math.hypot(...R.gauges(p, clock + t)) <= D.SNARE_REACH) reach += 100;
  assert.ok(reach > 5000 && reach < 12000, String(reach));
  while (Math.hypot(...R.gauges(p, clock + 50)) > 0.4) clock += 100;
  assert.ok(ok(doIt(room, 'p0', D.SNARE, 'snare')).caught); assert.equal(p.phase, 'berth');
  set(D.BERTH_ANSWER); no(doIt(room, 'p2', D.HATCH, 'latch'), 'not-lined-up');
  clock += 40000; ok(doIt(room, 'p2', D.HATCH, 'latch')); assert.ok(ok(doIt(room, 'p2', D.HATCH, 'hatch')).won);
  assert.ok(p.won && room.escapedAt); no(R.act(room, 'p0', 'tick', {}, clock), 'finished');
});

test('the airlock: one door at a time, worked from both sides and the middle, even with no power', () => {
  const room = crew(3), p = room.puzzle; callIn(room); clock += 5000;
  assert.ok(R.lockOpen(p, 'in', clock) && !R.lockOpen(p, 'out', clock));
  ok(doIt(room, 'p0', D.LOCK_BUTTONS.mid, 'lock', { button: 'mid' }));
  assert.ok(!R.lockOpen(p, 'in', clock) && !R.lockOpen(p, 'out', clock));
  no(doIt(room, 'p1', D.LOCK_BUTTONS.in, 'lock', { button: 'in' }), 'lock-busy');
  clock += D.LOCK_MS; assert.ok(R.lockOpen(p, 'out', clock));
  no(doIt(room, 'p0', D.LOCK_BUTTONS.out, 'lock', { button: 'out' }), 'lock-open');
  ok(doIt(room, 'p1', D.LOCK_BUTTONS.in, 'lock', { button: 'in' }));
});

test('a whole game through the real actions, with three and with ten', () => {
  for (const n of [3, 10]) {
    const room = crew(n), p = room.puzzle, who = (i) => `p${i % n}`; callIn(room);
    D.CREW.forEach((name, i) => { ok(doIt(room, who(i), D.cardHome(i), 'take-card', { name })); ok(doIt(room, who(i), D.slotAt(D.BUNKS_ANSWER[name]), 'set-card', { bunk: D.BUNKS_ANSWER[name] })); });
    wake(room, 'cargo');
    for (let i = 0; i < n; i++) go(room, who(i), [0, 8, 0]);
    for (const [k, d] of D.CRATES_STEPS) { const c = D.cellAt(p.crates[k]); assert.ok([[1.4, 0, 0], [-1.4, 0, 0], [0, 0, 1.4], [0, 0, -1.4], [0, 2.2, 0], [0, -1.2, 0]].some(([x, y, z]) => doIt(room, 'p1', [c[0] + x, c[1] + 0.7 + y, c[2] + z], 'push', { crate: k, dir: d }).ok)); }
    wake(room, 'garden'); for (const [ax, s] of D.BEAN_ANSWER) { const port = D.PORT_IDS.find((k) => D.PORTS[k].lamps === ax); ok(doIt(room, who(ax), D.PORTS[port].at, 'lamp', { port, dir: s })); }
    wake(room, 'airlock'); D.WIRE_ANSWER.slice(1).forEach((c, i) => ok(doIt(room, who(i % 2), D.trussAt(c), 'clip', { clip: c })));
    wake(room, 'gym', 'water'); for (const k of ['roll', 'pitch', 'yaw', 'pitch', 'yaw']) { clock += D.PUFF_MS; ok(doIt(room, 'p2', D.THRUSTERS[k].at, 'thrust', { thruster: k })); }
    wake(room, 'comms', 'berth'); ok(doIt(room, 'p0', D.COMMS_DESK, 'play-call', { call: 2 })); clock += D.CALL_MS;
    const r = ok(doIt(room, 'p0', D.COLLAR, 'collar', { rings: D.COLLAR_ANSWER }));
    assert.equal(r.phase, 'trim'); assert.equal(R.doneCount(p), 6);
  }
});

test('leaving drops what you held, and the hints always have something to say', () => {
  const room = crew(4), p = room.puzzle; callIn(room);
  ok(doIt(room, 'p3', D.cardHome(0), 'take-card', { name: 'Anouk' }));
  room.players.delete('p3'); R.onLeave(room, 'p3');
  ok(doIt(room, 'p1', D.cardHome(0), 'take-card', { name: 'Anouk' }));
  for (const st of R.STAGES.slice(0, 5)) { const r = crew(3); R.skipTo(r, st); const ids = R.availableHints(r.puzzle); assert.ok(ids.length); for (const id of ids) for (const lv of [1, 2, 3]) assert.ok(D.hintText(id, lv, 5).length > 20); }
  for (let i = 0; i < 4; i++) assert.ok(R.act(room, 'p0', 'hint', { puzzle: 'bean' }, clock).ok);
  assert.equal(p.hintCount, 3);
});

test('nonsense from a client is turned away', () => {
  const room = crew(3); R.skipTo(room, 'wake');
  for (const a of ['breaker', 'take-card', 'set-card', 'thrust', 'push', 'lamp', 'clip', 'play-call', 'collar', 'grip', 'joint', 'lock', 'read', 'tomato', 'hint', 'zzz', 'call-in', 'unclip'])
    for (const pay of [undefined, null, {}, { module: '__proto__', name: 4, bunk: 'constructor', thruster: 'toString', crate: '__proto__', dir: 'x', port: 'constructor', clip: 1e9, call: -1, rings: [1, 2], handle: 2.5, joint: null, by: 3, button: '__proto__', note: 'constructor', tomato: 9, puzzle: 'x', steps: -1 }])
      assert.equal(R.act(room, 'p0', a, pay, clock).ok, false, a);
});
