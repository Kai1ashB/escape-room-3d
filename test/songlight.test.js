import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, addPlayer, removePlayer, movePlayer, interact, roomFull } from '../client/rooms.js';
import { info, availableHints, skipTo, heldBy, lit, reefLit, lanternAt, jellyAt, elapsedMinutes } from '../client/maps/songlight/rules.js';
import {
  CREATURES, REEF, PUMPS, VALVE, VALVE_START, VALVE_RIGHT, VALVE_STEPS, pressure, GREEN, MAST, BEDS, HYDRO, FLOOR_Y, ROOMS,
  miraKm, catchOf, clockText, START_CLOCK, MIRA_PASS, roomAt, HINTS, POOL, STATION, EARS, range,
} from '../client/maps/songlight/data.js';
import { mapById, MAP_IDS } from '../client/maps/index.js';

const MIN = 60000;
const EYE_IN = FLOOR_Y + 1.6;
function setup(t0 = 1000) {
  const room = createRoom('SONGS', 'songlight', t0);
  addPlayer(room, 'a', 'Ana', undefined, undefined, t0);
  addPlayer(room, 'b', 'Bo', undefined, undefined, t0 + 1);
  let now = t0 + 5 * MIN;
  const go = (id, action, payload, at = now) => interact(room, id, action, payload, at);
  const put = (id, x, z, y = 1.6) => movePlayer(room, id, [x, y, z], 0, false);
  const inside = (id, r) => { const b = ROOMS[r]; put(id, (b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, EYE_IN); };
  const by = (id, k, dx = 1) => { const a = CREATURES[k].at; put(id, a[0] + dx, a[2]); };
  return { room, p: room.puzzle, go, put, inside, by, t0, at: (t) => { now = t; }, get now() { return now; } };
}

test('the map is listed with its info', () => {
  assert.ok(MAP_IDS.includes('songlight'));
  assert.equal(mapById('songlight').info, info);
  assert.equal(info.look, 'abyss');
  assert.equal(info.minPlayers, 2);
  assert.equal(info.maxPlayers, 2);
  assert.equal(info.difficulty, 6.5);
  assert.equal(info.minutes, 50);
});

test('exactly two: the third is turned away; the night starts with the second', () => {
  const room = createRoom('SONGS', 'songlight', 0);
  addPlayer(room, 'a', 'Ana', undefined, undefined, 10);
  assert.equal(room.puzzle.started, false);
  addPlayer(room, 'b', 'Bo', undefined, undefined, 20);
  assert.equal(room.puzzle.started, true);
  assert.equal(room.startedAt, 20);
  assert.ok(roomFull(room));
  assert.equal(addPlayer(room, 'c', 'Cy'), null);
  // both start inside the moon pool room, apart
  const [a, b] = [...room.players.values()].map((pl) => pl.position);
  assert.equal(roomAt(a), 'pool');
  assert.equal(roomAt(b), 'pool');
  assert.notDeepEqual(a, b);
  for (const pos of [a, b]) assert.ok(Math.abs(pos[0] - POOL.x) > POOL.half + 0.3 || Math.abs(pos[2] - POOL.z) > POOL.half + 0.3, 'not over the pool');
});

test('Mira: 10 km at 11:00 pm, by the porthole at 11:50, then away again', () => {
  assert.equal(miraKm(0), 10);
  assert.equal(miraKm(25), 5);
  assert.equal(miraKm(MIRA_PASS), 0);
  assert.equal(MIRA_PASS, 50);
  assert.equal(miraKm(60), 2);
  assert.equal(clockText(START_CLOCK), '11:00 PM');
  assert.equal(clockText(START_CLOCK + 50), '11:50 PM');
  assert.equal(clockText(START_CLOCK + 75), '12:15 AM');
  assert.equal(catchOf(0.4), 'every');
  assert.equal(catchOf(2), 'most');
  assert.equal(catchOf(6), 'faint');
});

test('1 · four pumps wake the comb jellies, for good', () => {
  const { p, go, inside } = setup();
  inside('a', 'lab');
  for (let i = 1; i < PUMPS; i++) assert.deepEqual(go('a', 'pump'), { ok: true, pumps: i });
  assert.equal(p.combs, false);
  assert.equal(go('a', 'pump').combs, true);
  assert.ok(lit(p, 'combs', Infinity));
});

test('2 · the intake: the wheel turns only while PRIME is held, by the teal glow, and the gauge reads it', () => {
  const s = setup();
  const { p, go, put, inside, by } = s;
  // pressure climbs to the green band at the right turn and past it
  for (let t = 0; t < VALVE_STEPS; t++) {
    const n = pressure(t);
    assert.equal(n >= GREEN[0] && n <= GREEN[1], t === VALVE_RIGHT, `turn ${t}: ${n}`);
  }
  inside('a', 'engine');
  // the breaker: low pressure
  assert.equal(go('a', 'breaker').reason, 'low-pressure');
  assert.equal(p.breakerWrong, 1);
  // b outside at the wheel, in the dark
  put('b', VALVE[0] - 1, VALVE[2] - 1);
  assert.equal(go('b', 'turn', { dir: 1 }).reason, 'too-dark');
  by('b', 'teal');
  assert.equal(go('b', 'hum', { who: 'teal' }).ok, true);
  put('b', VALVE[0] - 1, VALVE[2] - 1);
  assert.equal(go('b', 'turn', { dir: 1 }).reason, 'not-primed');
  // PRIME is held inside the engine nook only
  inside('b', 'galley');
  assert.equal(interact(s.room, 'b', 'hold-start', { target: 'prime' }, s.now).reason, 'too-far');
  put('b', VALVE[0] - 1, VALVE[2] - 1);
  assert.equal(go('a', 'hold-start', { target: 'prime' }).ok, true);
  for (let t = VALVE_START; t < VALVE_RIGHT; t++) assert.equal(go('b', 'turn', { dir: 1 }).valve, t + 1);
  assert.equal(go('b', 'turn', { dir: 1 }).valve, VALVE_RIGHT + 1);
  assert.equal(go('b', 'turn', { dir: -1 }).valve, VALVE_RIGHT);
  // the teal glow fades after 30 seconds
  assert.equal(go('b', 'turn', { dir: 1 }, s.now + CREATURES.teal.lasts * 1000 + 1).reason, 'too-dark');
  // the stops at each end
  p.valve = 0;
  assert.equal(go('b', 'turn', { dir: -1 }).reason, 'stop');
  p.valve = VALVE_RIGHT;
  // reset the breaker
  assert.equal(go('a', 'hold-end', { target: 'prime' }).ok, true);
  assert.deepEqual(go('a', 'breaker'), { ok: true, fresh: true });
  assert.equal(p.power, true);
  assert.equal(go('b', 'turn', { dir: 1 }).reason, 'powered');
});

test('3 · the brittle stars: pellets from the galley, fed by Lantern\'s light', () => {
  const { p, go, put, inside, by } = setup();
  inside('a', 'galley');
  assert.equal(go('a', 'take', { item: 'tin' }).ok, true);
  assert.equal(heldBy(p, 'a'), 'tin');
  // out at the mast, in the dark
  put('a', MAST[0] + 1, MAST[2] - 1);
  assert.equal(go('a', 'feed').reason, 'too-dark');
  // Lantern: hum to her by the ladder; she follows you
  by('a', 'lantern');
  assert.deepEqual(go('a', 'hum', { who: 'lantern' }), { ok: true, who: 'lantern', fresh: true });
  assert.equal(p.lantern, 'a');
  put('a', MAST[0] + 1, MAST[2] - 1);
  assert.deepEqual(lanternAt(s0(p, 'a', [MAST[0] + 1, 1.6, MAST[2] - 1])), [MAST[0] + 1, 2, MAST[2] - 1]);
  assert.deepEqual(go('a', 'feed'), { ok: true, fresh: true });
  assert.equal(p.stars, true);
  assert.equal(p.items.tin, null);
  // feeding needs the pellets
  const t = setup();
  t.put('a', MAST[0] + 1, MAST[2]);
  assert.equal(t.go('a', 'feed').reason, 'no-pellets');
});
// a stand-in room with one player at a spot, for lanternAt
function s0(p, id, pos) { return { puzzle: p, players: new Map([[id, { id, position: pos }]]) }; }

test('Lantern follows whoever hummed last, and drifts home when they leave', () => {
  const { room, p, go, put, by } = setup();
  by('a', 'lantern');
  go('a', 'hum', { who: 'lantern' });
  put('a', 8, 8);
  put('b', 7, 8);
  assert.equal(go('b', 'hum', { who: 'lantern' }).fresh, false);
  assert.equal(p.lantern, 'b');
  removePlayer(room, 'b');
  assert.equal(p.lantern, null);
  assert.equal(p.lanternAwake, true);
  assert.deepEqual(lanternAt(room), CREATURES.lantern.at);
  // too far to hum to
  put('a', 20, 20);
  assert.equal(go('a', 'hum', { who: 'lantern' }).reason, 'too-far');
  // and nobody hums from inside the station
  put('a', -3, 3, FLOOR_Y + 1.6);
  assert.equal(go('a', 'hum', { who: 'teal' }).reason, 'inside');
});

test('Pip wakes only for Lantern, and goes to whoever is not with Lantern', () => {
  const { p, go, put, by, room } = setup();
  const [px, , pz] = CREATURES.pip.at;
  put('b', px + 1, pz);
  assert.equal(go('b', 'hum', { who: 'pip' }).reason, 'pip-asleep');
  assert.equal(p.pipAwake, false);
  // Lantern, still far away, doesn't count
  by('a', 'lantern');
  go('a', 'hum', { who: 'lantern' });
  assert.equal(go('b', 'hum', { who: 'pip' }).reason, 'pip-asleep');
  // brought over: Lantern's friend can't have Pip too, the other one can
  put('a', px - 1, pz + 1);
  assert.equal(go('a', 'hum', { who: 'pip' }).reason, 'pip-shy');
  assert.deepEqual(go('b', 'hum', { who: 'pip' }), { ok: true, who: 'pip', fresh: true });
  assert.equal(p.pip, 'b');
  assert.ok(lit(p, 'pip', 0));
  // she lights the way for b: the brittle stars can be fed by Pip's light too
  p.items.tin = 'p:b';
  put('b', MAST[0] + 1, MAST[2] - 1);
  assert.deepEqual(jellyAt(room, 'pip'), [MAST[0] + 1, 2, MAST[2] - 1]);
  assert.deepEqual(go('b', 'feed'), { ok: true, fresh: true });
  // awake for good; leaving lets her drift home
  removePlayer(room, 'b');
  assert.equal(p.pip, null);
  assert.equal(p.pipAwake, true);
  assert.deepEqual(jellyAt(room, 'pip'), CREATURES.pip.at);
});

test('the sonar\'s two range rings cross at the hydrophone, inside the beds', () => {
  const rw = range('west', HYDRO), re = range('east', HYDRO);
  // the other crossing (mirrored across the line between the legs) is up north, off the beds
  assert.equal(EARS.west[1], EARS.east[1]);
  const north = [HYDRO[0], 2 * EARS.west[1] - HYDRO[1]];
  assert.equal(range('west', north), rw);
  assert.equal(range('east', north), re);
  assert.ok(north[1] < BEDS.z0);
  assert.notEqual(rw, re);
});

test('4 · the hydrophone: stirring lights the plankton; right on the beacon it turns up', () => {
  const { p, go, put } = setup();
  put('a', 0, 10);
  assert.equal(go('a', 'stir').reason, 'not-in-beds');
  put('a', -5, 16);
  assert.deepEqual(go('a', 'stir'), { ok: true, found: false });
  assert.ok(lit(p, 'plankton', setup().now));
  put('a', HYDRO[0] + 1, HYDRO[1] - 0.8);
  assert.deepEqual(go('a', 'stir'), { ok: true, found: true });
  assert.equal(p.items.hydrophone, 'sand');
  assert.equal(go('a', 'take', { item: 'hydrophone' }).ok, true);
  // the socket needs the stars' light
  put('a', MAST[0], MAST[2] - 1.5);
  assert.equal(go('a', 'plug').reason, 'too-dark');
  p.stars = true;
  assert.deepEqual(go('a', 'plug'), { ok: true, fresh: true });
  assert.equal(p.items.hydrophone, 'mast');
  // the beds are where the design says, south of the mast, and the hydrophone is in them
  assert.ok(BEDS.z0 > MAST[2] && HYDRO[1] > BEDS.z0 && HYDRO[1] < BEDS.z1 && HYDRO[0] > BEDS.x0 && HYDRO[0] < BEDS.x1);
});

test('carry, put down, and leave: things stay where they were put', () => {
  const { room, p, go, put, inside } = setup();
  inside('a', 'galley');
  go('a', 'take', { item: 'tin' });
  assert.equal(go('a', 'take', { item: 'tin' }).reason, 'hands-full');
  put('a', 3, 6);
  assert.deepEqual(go('a', 'drop'), { ok: true, item: 'tin' });
  assert.deepEqual(p.ground.tin, [3, 0, 6]);
  go('b', 'take', { item: 'tin' });
  assert.equal(heldBy(p, 'b'), 'tin');
  inside('b', 'lab');
  removePlayer(room, 'b');
  assert.equal(p.items.tin, 'ground');
  assert.equal(p.ground.tin[1], FLOOR_Y);
});

test('5 · Mira: RECORD needs power, the hydrophone and all five reef lights at once', () => {
  const s = setup();
  const { room, p, go, put, inside, by } = s;
  inside('a', 'lab');
  assert.equal(go('a', 'record').reason, 'no-power');
  skipTo(room, 'mast');
  assert.equal(go('a', 'record').reason, 'no-signal');
  skipTo(room, 'signal');
  let r = go('a', 'record');
  assert.equal(r.reason, 'dim');
  assert.deepEqual(r.on, ['stars', 'lantern', 'pip']);
  // wake the teal, the pink and the plankton, in a hurry
  by('b', 'teal'); go('b', 'hum', { who: 'teal' }, s.now);
  by('b', 'pink'); go('b', 'hum', { who: 'pink' }, s.now + 6000);
  put('b', 0, 15); go('b', 'stir', {}, s.now + 10000);
  // the plankton first and the anemones after would be too late for it; this order works
  assert.deepEqual(reefLit(p, s.now + 12000), REEF);
  assert.equal(REEF.length, 6);
  // too late: the teal has faded
  inside('a', 'engine');
  assert.equal(go('a', 'record', {}, s.now + 12000).reason, 'too-far');
  inside('a', 'lab');
  r = go('a', 'record', {}, s.now + CREATURES.teal.lasts * 1000 + 1000);
  assert.equal(r.reason, 'dim');
  assert.ok(!r.on.includes('teal'));
  assert.equal(p.recordTries, 2);
  r = go('a', 'record', {}, s.now + 12000);
  assert.equal(r.won, true);
  assert.equal(p.won, true);
  assert.equal(room.escapedAt, s.now + 12000);
  assert.equal(r.km, miraKm(elapsedMinutes(room, s.now + 12000)));
  assert.equal(go('b', 'stir').reason, 'finished');
});

test('Ines\'s notes: three a puzzle, only for what\'s open, counted', () => {
  const { room, p, go } = setup();
  assert.deepEqual(availableHints(p), ['lab', 'intake', 'mast', 'hydrophone', 'pip']);
  for (const h of HINTS) assert.equal(h.hints.length, 3);
  assert.equal(go('a', 'hint', { puzzle: 'mira' }).reason, 'no-hint');
  for (let i = 1; i <= 4; i++) assert.equal(go('a', 'hint', { puzzle: 'lab' }).level, Math.min(i, 3));
  assert.equal(p.hintCount, 3);
  skipTo(room, 'signal');
  assert.deepEqual(availableHints(p), ['mira']);
  // a puzzle already asked about stays open
  assert.equal(go('a', 'hint', { puzzle: 'lab' }).level, 3);
});

test('the layout: rooms inside the hull, creatures outside it, the pool in the moon pool room', () => {
  for (const r of Object.values(ROOMS)) assert.ok(r.x0 >= STATION.x0 && r.x1 <= STATION.x1 && r.z0 >= STATION.z0 && r.z1 <= STATION.z1);
  assert.equal(roomAt([POOL.x, EYE_IN, POOL.z]), 'pool');
  assert.equal(roomAt([POOL.x, 1.6, POOL.z]), 'outside');
  for (const k of ['teal', 'pink', 'plankton', 'lantern', 'pip']) {
    const [x, , z] = CREATURES[k].at;
    assert.ok(x < STATION.x0 || x > STATION.x1 || z < STATION.z0 || z > STATION.z1, `${k} is outside`);
  }
  const [cx, , cz] = CREATURES.combs.at;
  assert.ok(cx > ROOMS.lab.x0 && cx < ROOMS.lab.x1, 'the comb jellies are in the lab');
  assert.ok(cz >= ROOMS.galley.z0 - 1 && cz <= ROOMS.lab.z1);
  // the finale is doable but not trivial: the anemones are far apart
  const d = Math.hypot(CREATURES.teal.at[0] - CREATURES.pink.at[0], CREATURES.teal.at[2] - CREATURES.pink.at[2]);
  assert.ok(d > 15 && d < 3 * CREATURES.teal.lasts, `teal to pink: ${d.toFixed(1)} m`);
});
