import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, addPlayer, movePlayer, interact, roomFull, removePlayer } from '../client/rooms.js';
import {
  info, availableHints, skipTo, heldBy, powered, allBreakers, fuelStatus, leakFixed, fuelLeft, appMissing, cabinSecure, headingOk, gearDown,
} from '../client/maps/red-eye/rules.js';
import {
  SEATS, BUSY, NEEDED, FAULTS, SHED, POPPED, BREAKER_NAMES, BEACONS, PLANE, KESTREL, FIX, HEADING, bearing, square, tuned, MORSE,
  CONTAINERS, containerAt, WINNIE_BAG, MANIFEST_LINES, MAGS, HATCH_FWD, HATCH_AFT, HATCH_FWD_DOWN, HATCH_AFT_DOWN, TOOLKIT, GEAR_HANDLES,
  NOSE_HANDLE, COCKPIT, FLIGHT_BAG, APPROACH, BAG_CODE, REGISTRATION, HINTS, FUEL_START, LEAK_RATE, roomAt, STAIR, UPPER, MAIN,
} from '../client/maps/red-eye/data.js';
import { mapById, MAP_IDS } from '../client/maps/index.js';

const MIN = 60000;
const IDS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];
function setup(n = 4, t0 = 1000) {
  const room = createRoom('REDEYE', 'red-eye', t0);
  IDS.slice(0, n).forEach((id, i) => addPlayer(room, id, id.toUpperCase(), undefined, undefined, t0 + i));
  const now = t0 + 5 * MIN;
  const go = (id, action, payload, at = now) => interact(room, id, action, payload, at);
  // stand somewhere: feet [x, floor, z]
  const at = (id, [x, y, z]) => movePlayer(room, id, [x, y + 1.6, z], 0, false);
  const cockpit = (id) => at(id, [0, 2.9, -25.6]);
  const bay = (id) => at(id, [-1.2, -2.4, -25.5]);
  return { room, p: room.puzzle, go, at, cockpit, bay, now };
}

test('the map is listed with its info', () => {
  assert.ok(MAP_IDS.includes('red-eye'));
  assert.equal(mapById('red-eye').info, info);
  assert.equal(info.look, 'cabin');
  assert.deepEqual([info.minPlayers, info.maxPlayers, info.difficulty], [4, 10, 10]);
});

test('4 to 10: the clock starts with the fourth volunteer; everyone starts in economy', () => {
  const room = createRoom('REDEYE', 'red-eye', 0);
  for (const [i, id] of ['a', 'b', 'c'].entries()) addPlayer(room, id, id, undefined, undefined, 10 + i);
  assert.equal(room.puzzle.started, false);
  assert.equal(fuelLeft(room, 5 * MIN), FUEL_START);
  addPlayer(room, 'd', 'D', undefined, undefined, 40);
  assert.equal(room.startedAt, 40);
  for (const id of IDS.slice(4)) addPlayer(room, id, id);
  assert.ok(roomFull(room));
  const spots = new Set();
  for (const pl of room.players.values()) { assert.equal(roomAt(pl.position), 'economy'); spots.add(pl.position.join()); }
  assert.equal(spots.size, 10);
});

test('the layout: rooms by deck, the stair fits, things are where their rooms are', () => {
  assert.equal(roomAt([0, 4.5, -26]), 'cockpit');
  assert.equal(roomAt([0, 4.5, -22]), 'crewrest');
  assert.equal(roomAt([0, 4.5, -14]), 'lounge');
  assert.equal(roomAt([0, 1.6, -25]), 'galley');
  assert.equal(roomAt([0, -0.8, -25]), 'bay');
  assert.equal(roomAt([0, -0.8, -10]), 'fwdhold');
  assert.equal(roomAt([0, -0.8, 12]), 'afthold');
  assert.equal(roomAt([0, 1.6, 25]), 'aftgalley');
  assert.ok(Math.abs((STAIR.zBottom - STAIR.zTop) / STAIR.steps) >= 0.35);
  assert.ok(UPPER.floor / STAIR.steps <= 0.35); // each step is low enough to walk up
  assert.equal(roomAt([HATCH_FWD_DOWN[0], HATCH_FWD_DOWN[1] + 1.6, HATCH_FWD_DOWN[2]]), 'bay');
  assert.equal(roomAt([HATCH_AFT_DOWN[0], HATCH_AFT_DOWN[1] + 1.6, HATCH_AFT_DOWN[2]]), 'afthold');
  for (const c of Object.keys(CONTAINERS)) assert.equal(roomAt([containerAt(c)[0], -0.8, containerAt(c)[2]]), 'fwdhold', c);
  for (const s of Object.values(SEATS)) assert.ok(s.at[0] > MAIN.x0 && s.at[0] < MAIN.x1);
});

test('seats: a free seat for everyone, pilots\' seats free, Winnie in 2A', () => {
  const free = Object.keys(SEATS).filter((s) => !BUSY.includes(s));
  assert.ok(free.length > 100);
  assert.ok(BUSY.includes('2A'));
  assert.ok(!BUSY.includes('capt') && !BUSY.includes('fo'));
  assert.ok(BUSY.length >= 30 && BUSY.length <= 70, `${BUSY.length} passengers`);
});

test('the crew card opens the galley hatch, and only near it', () => {
  const { p, go, at } = setup();
  assert.equal(go('a', 'hatch', { which: 'fwd' }).reason, 'no-card');
  assert.equal(go('a', 'take', { item: 'card' }).reason, 'too-far');
  at('a', MAGS);
  assert.equal(go('a', 'take', { item: 'card' }).ok, true);
  assert.equal(heldBy(p, 'a'), 'card');
  assert.equal(go('a', 'take', { item: 'thandle' }).reason, 'hands-full');
  at('a', [0, 0, -22]);
  assert.equal(go('a', 'hatch', { which: 'fwd' }).reason, 'too-far');
  at('a', [0.5, 0, HATCH_FWD[2]]);
  assert.equal(go('a', 'hatch', { which: 'fwd' }).fresh, true);
  assert.equal(p.items.card, 'reader');
  assert.deepEqual(availableHints(p).includes('start'), false);
});

test('breakers: the six go in; a fault or a load-shed one trips the whole bank', () => {
  const { p, go, bay, at } = setup();
  skipTo({ puzzle: p, startedAt: 1 }, 'below');
  at('a', [0, 2.9, -25.6]);
  assert.equal(go('a', 'breaker', { code: 'C4' }).reason, 'too-far');
  bay('a');
  assert.equal(go('a', 'breaker', { code: 'A1' }).reason, 'already-in');
  assert.equal(go('a', 'breaker', { code: 'Z9' }).reason, 'no-such-thing');
  for (const c of ['C4', 'F7', 'B9']) assert.equal(go('a', 'breaker', { code: c }).ok, true);
  assert.ok(powered(p, 'adf') && powered(p, 'ils') && powered(p, 'apB'));
  const r = go('a', 'breaker', { code: 'B8' });
  assert.equal(r.reason, 'tripped');
  assert.equal(r.changed, true);
  assert.deepEqual(p.breakers, []);
  assert.equal(p.breakerTrips, 1);
  assert.equal(go('a', 'breaker', { code: 'C4' }).reason, 'bank-hot'); // it cools down first
  p.waits.bank = 0;
  go('a', 'breaker', { code: 'D1' });
  assert.equal(p.breakerTrips, 2);
  p.waits.bank = 0;
  for (const c of Object.keys(NEEDED)) go('a', 'breaker', { code: c });
  assert.ok(allBreakers(p));
  assert.equal(go('a', 'breaker', { code: 'C4' }).out, true); // pull one back out
  assert.equal(powered(p, 'adf'), false);
});

test('the breaker chart names every breaker, and the popped ones are the right ones', () => {
  assert.equal(Object.keys(BREAKER_NAMES).length, 80);
  assert.equal(new Set(Object.values(BREAKER_NAMES)).size, 80);
  assert.equal(POPPED.length, 14);
  for (const c of [...Object.keys(NEEDED), ...Object.keys(FAULTS), ...Object.keys(SHED)]) assert.ok(BREAKER_NAMES[c]);
});

test('fuel: the leak is MAIN 4; the fix is pump off, crossfeed on, center on', () => {
  const { room, p, go, cockpit, now } = setup();
  skipTo(room, 'below', 0);
  cockpit('a');
  assert.deepEqual(fuelStatus(p.fuel), ['FUEL LEAK CONTINUES']);
  assert.equal(go('a', 'fuel', { switch: 'x4' }).reason, 'no-xfeed');
  p.breakers = ['E2'];
  go('a', 'fuel', { switch: 'm4' });
  assert.deepEqual(go('a', 'fuelcheck').status, ['ENG 4 FUEL PRESS LOW']);
  go('a', 'fuel', { switch: 'x4' });
  assert.deepEqual(go('a', 'fuelcheck').status, ['ENG 4 FUEL PRESS LOW']);
  go('a', 'fuel', { switch: 'x2' });
  const r = go('a', 'fuel', { switch: 'c2' });
  assert.equal(r.fixed, false);
  assert.deepEqual(go('a', 'fuelcheck').status, ['FUEL IMBALANCE']);
  assert.equal(go('a', 'fuel', { switch: 'x2' }).fixed, true);
  assert.ok(leakFixed(p));
  assert.deepEqual(go('a', 'fuelcheck').status, ['FUEL CONFIG OK']);
  // fuel burns faster while it leaks
  const left = fuelLeft(room, now + 10 * MIN);
  assert.ok(Math.abs(left - (FUEL_START - 5 * LEAK_RATE - 10)) < 0.2, `${left}`);
  // breakers tripping again leaves the valves where they are
  p.breakers = [];
  assert.ok(leakFixed(p));
});

test('the chart case: the manifest names AKE 7104, and it\'s the only one with it', () => {
  const { p, go, at } = setup();
  const line = MANIFEST_LINES.find((l) => l.includes('WINIFRED'));
  assert.ok(line.endsWith(`AKE ${WINNIE_BAG}`));
  assert.ok(CONTAINERS[WINNIE_BAG].winnie);
  at('a', containerAt(WINNIE_BAG));
  assert.equal(go('a', 'take', { item: 'chartcase' }).reason, 'cant-take');
  assert.equal(go('a', 'container', { id: WINNIE_BAG }).open, true);
  assert.equal(go('a', 'take', { item: 'chartcase' }).ok, true);
  assert.equal(go('a', 'place', { spot: 'table' }).reason, 'too-far');
  at('a', [1.2, 2.9, -25.6]);
  assert.equal(go('a', 'place', { spot: 'yoke' }).reason, 'not-that');
  assert.equal(go('a', 'place', { spot: 'table' }).ok, true);
  assert.equal(p.items.chartcase, 'table');
});

test('the position fix: three bearings cross in E4, and the heading to Kestrel is 144', () => {
  assert.equal(square(PLANE), FIX);
  assert.equal(bearing(PLANE, BEACONS.FAR.at), 217);
  assert.equal(bearing(PLANE, BEACONS.GNB.at), 34);
  assert.equal(bearing(PLANE, BEACONS.CRV.at), 74);
  assert.equal(HEADING, 144);
  assert.equal(bearing(PLANE, KESTREL), 144);
  assert.ok(headingOk(140) && headingOk(150) && !headingOk(130) && !headingOk(325));
  for (const id of Object.keys(BEACONS)) { assert.equal(tuned(BEACONS[id].khz + 2), id); for (const ch of id) assert.ok(MORSE[ch]); }
  assert.equal(tuned(250), null);
  const khz = Object.values(BEACONS).map((b) => b.khz).sort((a, b) => a - b);
  for (let i = 1; i < khz.length; i++) assert.ok(khz[i] - khz[i - 1] > 10);
});

test('marking the square needs the chart on the table; wrong squares count', () => {
  const { room, p, go, cockpit } = setup();
  skipTo(room, 'fuel', 0);
  cockpit('a');
  assert.equal(go('a', 'fix', { square: 'E4' }).reason, 'no-chart');
  p.items.chartcase = 'table';
  assert.equal(go('a', 'fix', { square: 'D4' }).reason, 'wrong-square');
  assert.equal(p.fixTries, 1);
  assert.equal(go('a', 'fix', { square: 'E4' }).reason, 'winnie-busy');
  p.waits.square = 0;
  assert.equal(go('a', 'fix', { square: 'e4' }).fresh, true);
  p.breakers = p.breakers.filter((c) => c !== 'B9');
  assert.equal(go('a', 'mcp', { field: 'hdg', value: 144 }).reason, 'no-ap');
  p.breakers.push('B9');
  assert.equal(go('a', 'mcp', { field: 'hdg', value: 504 }).value, 144);
  assert.equal(go('a', 'mcp', { field: 'hdg', value: 144 }).toKestrel, true);
});

test('the radios: the ADF needs its breaker and stays in its band; the VHF tunes in steps', () => {
  const { room, p, go, cockpit } = setup();
  skipTo(room, 'below', 0);
  cockpit('a');
  assert.equal(go('a', 'adf', { khz: 291 }).reason, 'no-adf');
  p.breakers.push('C4');
  assert.equal(go('a', 'adf', { khz: 9999 }).khz, 535);
  assert.equal(go('a', 'adf', { khz: 291 }).khz, 291);
  assert.equal(go('a', 'vhf', { mhz: 127.25 }).mhz, 127.25);
  assert.equal(p.vhf, APPROACH.atis);
});

test('the flight bag: the registration backward', () => {
  const { p, go, at } = setup();
  assert.equal(BAG_CODE, REGISTRATION.replace(/\D/g, '').split('').reverse().join(''));
  at('a', FLIGHT_BAG);
  assert.equal(go('a', 'take', { item: 'approach' }).reason, 'locked');
  assert.equal(go('a', 'bagcode', { code: '428' }).reason, 'wrong-code');
  assert.equal(go('a', 'bagcode', { code: '824' }).reason, 'bag-stuck');
  p.waits.bag = 0;
  assert.equal(go('a', 'bagcode', { code: '824' }).fresh, true);
  assert.equal(go('a', 'take', { item: 'approach' }).ok, true);
  at('a', [-0.6, 2.9, -26.2]);
  assert.equal(go('a', 'place', { spot: 'yoke' }).ok, true);
  assert.equal(p.items.approach, 'yoke');
});

test('the gear: T-handle opens the aft hatch; both mains together, then the nose', () => {
  const { room, p, go, at, bay, now } = setup();
  skipTo(room, 'below', 0);
  at('a', TOOLKIT);
  assert.equal(go('a', 'take', { item: 'thandle' }).ok, true);
  at('a', HATCH_AFT);
  assert.equal(go('a', 'hatch', { which: 'aft' }).fresh, true);
  at('b', [-2.0, -2.4, 5.6]);
  at('c', [2.0, -2.4, 5.6]);
  assert.equal(go('b', 'gear', { handle: 'left' }).reason, 'no-gear-power');
  p.breakers.push('H5');
  assert.equal(go('c', 'gear', { handle: 'left' }).reason, 'too-far'); // the net is in the way
  bay('d');
  at('d', [NOSE_HANDLE[0], -2.4, NOSE_HANDLE[2] + 0.6]);
  assert.equal(go('d', 'gear', { handle: 'nose' }).reason, 'mains-first');
  assert.equal(go('b', 'gear', { handle: 'left' }, now).half, true);
  assert.equal(go('c', 'gear', { handle: 'right' }, now + 3000).half, true); // too late
  assert.equal(p.mains, false);
  assert.equal(p.gearTries, 2);
  assert.equal(go('b', 'gear', { handle: 'left' }, now + 3800).mains, true);
  assert.equal(go('d', 'gear', { handle: 'nose' }).down, true);
  assert.ok(gearDown(p));
});

test('APP: says what\'s missing, needs a pilot\'s seat and everyone braced', () => {
  const { room, p, go, at, now } = setup();
  skipTo(room, 'charts', now);
  assert.deepEqual(appMissing(room), ['GEAR NOT DOWN', 'CABIN NOT SECURE']);
  skipTo(room, 'gear', now);
  assert.equal(go('a', 'app').reason, 'not-pilot');
  at('a', [-0.6, 2.9, -25.9]);
  assert.equal(go('a', 'sit', { seat: 'capt' }).ok, true);
  at('b', [-0.6, 2.9, -25.9]);
  assert.equal(go('b', 'sit', { seat: 'capt' }).reason, 'seat-taken');
  assert.equal(go('b', 'sit', { seat: '2A' }).reason, 'seat-taken'); // Winnie's
  const r = go('a', 'app');
  assert.deepEqual(r.missing, ['CABIN NOT SECURE']);
  assert.equal(p.appTries, 1);
  for (const [id, seat] of [['b', 'fo'], ['c', '12C'], ['d', '1E']]) {
    const s = SEATS[seat].at;
    at(id, s);
    assert.equal(go(id, 'sit', { seat }).ok, true, seat);
  }
  at('a', SEATS.capt.at); // sits
  at('d', [SEATS['1E'].at[0], 0, SEATS['1E'].at[2] + 2]); // wanders off
  assert.equal(cabinSecure(room), false);
  at('d', SEATS['1E'].at);
  assert.equal(cabinSecure(room), true);
  const win = go('a', 'app', {}, now + 20 * MIN);
  assert.equal(win.won, true);
  assert.equal(room.escapedAt, now + 20 * MIN);
  assert.ok(p.wonFuel > 0 && p.wonFuel < FUEL_START);
  assert.equal(go('b', 'stand').reason, 'finished');
});

test('a mis-set MCP is named at APP', () => {
  const { room, go, at, now } = setup();
  skipTo(room, 'gear', now);
  room.puzzle.mcp.baro = 1013;
  room.puzzle.flaps = 25;
  room.puzzle.fuel.m4 = true;
  at('a', SEATS.capt.at);
  go('a', 'sit', { seat: 'capt' });
  const r = go('a', 'app');
  assert.deepEqual(r.missing.slice(0, 3), ['FUEL LEAK', 'CHECK BARO', 'FLAPS']);
});

test('leaving drops what you carry and frees your seat', () => {
  const { room, p, go, at } = setup(5);
  at('e', MAGS);
  go('e', 'take', { item: 'card' });
  at('e', SEATS['12C'].at);
  go('e', 'sit', { seat: '12C' });
  removePlayer(room, 'e');
  assert.equal(p.items.card, 'ground');
  assert.deepEqual(p.ground.card, SEATS['12C'].at.map((v) => Math.round(v * 100) / 100));
  assert.equal(p.seats.e, undefined);
});

test('hints: each puzzle has three, and they open as you go', () => {
  for (const h of HINTS) assert.equal(h.hints.length, 3, h.id);
  const { room, p, go } = setup();
  assert.ok(availableHints(p).includes('start'));
  assert.equal(go('a', 'hint', { puzzle: 'atis' }).reason, 'no-hint');
  skipTo(room, 'power', 0);
  assert.ok(availableHints(p).includes('leak'));
  for (let i = 1; i <= 4; i++) assert.equal(go('a', 'hint', { puzzle: 'leak' }).level, Math.min(3, i));
  assert.equal(p.hintCount, 3);
});

test('a whole flight by real actions only: four volunteers, gate to touchdown', () => {
  const { room, p, go, at, cockpit, bay, now } = setup(4);
  let t = now;
  const ok = (r, what) => { assert.equal(r.ok, true, `${what}: ${r.reason}`); return r; };
  // the crew card from Mags opens the galley hatch
  at('a', MAGS); ok(go('a', 'take', { item: 'card' }), 'card');
  at('a', [0.5, 0, HATCH_FWD[2]]); ok(go('a', 'hatch', { which: 'fwd' }), 'hatch fwd');
  // the six breakers, from the wall
  bay('b');
  for (const code of Object.keys(NEEDED)) ok(go('b', 'breaker', { code }), code);
  assert.ok(allBreakers(p));
  // the fuel leak
  cockpit('c');
  for (const sw of ['m4', 'x4', 'c2']) ok(go('c', 'fuel', { switch: sw }, (t += 1000)), sw);
  assert.ok(leakFixed(p));
  // Winnie's chart case from AKE 7104, onto the chart table
  at('d', containerAt(WINNIE_BAG));
  ok(go('d', 'container', { id: WINNIE_BAG }), 'container');
  ok(go('d', 'take', { item: 'chartcase' }), 'chartcase');
  at('d', [COCKPIT.chartTable[0] - 0.6, 2.9, COCKPIT.chartTable[2]]);
  ok(go('d', 'place', { spot: 'table' }), 'table');
  // the ADF bearings fix us in E4; turn to Kestrel
  for (const b of Object.values(BEACONS).filter((x) => x.at)) ok(go('c', 'adf', { khz: b.khz }), 'adf');
  ok(go('c', 'fix', { square: FIX }), 'fix');
  assert.equal(ok(go('c', 'mcp', { field: 'hdg', value: HEADING }), 'hdg').toKestrel, true);
  // the flight bag and the approach chart on the yoke
  at('a', FLIGHT_BAG); ok(go('a', 'bagcode', { code: BAG_CODE }), 'bag');
  ok(go('a', 'take', { item: 'approach' }), 'approach');
  at('a', [-0.6, 2.9, -26.2]); ok(go('a', 'place', { spot: 'yoke' }), 'yoke');
  // the ATIS and the approach set-up
  ok(go('c', 'vhf', { mhz: APPROACH.atis }), 'vhf');
  for (const field of ['nav', 'crs', 'alt', 'baro']) ok(go('c', 'mcp', { field, value: APPROACH[field] }), field);
  ok(go('c', 'flaps', { value: APPROACH.flaps }), 'flaps');
  ok(go('c', 'autobrake', { value: APPROACH.autobrake }), 'autobrake');
  // the T-handle opens the aft hatch; two pull the mains together, one the nose
  at('b', TOOLKIT); ok(go('b', 'take', { item: 'thandle' }), 'thandle');
  at('b', HATCH_AFT); ok(go('b', 'hatch', { which: 'aft' }), 'hatch aft');
  at('b', [-2.0, -2.4, 5.6]); at('d', [2.0, -2.4, 5.6]);
  t += 60000;
  ok(go('b', 'gear', { handle: 'left' }, t), 'left');
  ok(go('d', 'gear', { handle: 'right' }, t + 600), 'right');
  bay('a'); at('a', [NOSE_HANDLE[0], -2.4, NOSE_HANDLE[2] + 0.6]);
  ok(go('a', 'gear', { handle: 'nose' }, t + 2000), 'nose');
  assert.ok(gearDown(p));
  // everyone in a seat, a pilot presses APP
  for (const [id, seat] of [['c', 'capt'], ['a', 'fo'], ['b', '1E'], ['d', '12C']]) { at(id, SEATS[seat].at); ok(go(id, 'sit', { seat }), seat); }
  assert.deepEqual(appMissing(room), []);
  assert.equal(ok(go('c', 'app', {}, t + 5 * MIN), 'app').won, true);
  assert.equal(p.appTries, 0);
  assert.ok(p.wonFuel > 0);
});
