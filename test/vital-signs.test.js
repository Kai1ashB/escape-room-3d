import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, addPlayer, movePlayer, interact, roomFull, removePlayer } from '../client/rooms.js';
import { info, availableHints, skipTo, heldBy, onTable, inTray, doorOpen, elapsedMinutes } from '../client/maps/vital-signs/rules.js';
import {
  PATIENTS, ROUND_BEDS, unitAt, armAt, cuffPressure, DEFLATE, SQUEEZE, CUFF_MAX, SLOTS, BOOTH, TABLE, KEY_TOY, SURGERY, EXAM_TABLE,
  RIGHT_TRAY, TRAY_AT, VALVES, PODIUM, LUNGS_AT, TIN_AT, NIGHTINGALE, cardFor, readCard, holesFor, SURNAME, DOORS, DELIVERY,
  apart, CONTRACTIONS, contractionsBy, clockText, START_CLOCK, roomAt, chamberAt, CHAMBERS, HINTS, BOTTLES, TOYS, ROOMS, ITEMS,
} from '../client/maps/vital-signs/data.js';
import { mapById, MAP_IDS } from '../client/maps/index.js';

const MIN = 60000;
function setup(n = 2, t0 = 1000) {
  const room = createRoom('ORBIT', 'vital-signs', t0);
  const ids = ['a', 'b', 'c', 'd', 'e', 'f'].slice(0, n);
  ids.forEach((id, i) => addPlayer(room, id, id.toUpperCase(), undefined, undefined, t0 + i));
  let now = t0 + 5 * MIN;
  const go = (id, action, payload, at = now) => interact(room, id, action, payload, at);
  const put = (id, x, z) => movePlayer(room, id, [x, 1.6, z], 0, false);
  const putAt = (id, a, dx = 0.4, dz = 0.4) => put(id, a[0] + dx, a[2] + dz);
  return { room, p: room.puzzle, go, put, putAt, at: (t) => { now = t; }, get now() { return now; } };
}

test('the map is listed with its info', () => {
  assert.ok(MAP_IDS.includes('vital-signs'));
  assert.equal(mapById('vital-signs').info, info);
  assert.equal(info.look, 'clinic');
  assert.equal(info.minPlayers, 2);
  assert.equal(info.maxPlayers, 6);
  assert.equal(info.difficulty, 8.5);
});

test('2 to 6: the night starts with the second; the seventh is turned away; spawns are apart in the station', () => {
  const room = createRoom('ORBIT', 'vital-signs', 0);
  addPlayer(room, 'a', 'A', undefined, undefined, 10);
  assert.equal(room.puzzle.started, false);
  addPlayer(room, 'b', 'B', undefined, undefined, 20);
  assert.equal(room.startedAt, 20);
  for (const id of ['c', 'd', 'e', 'f']) addPlayer(room, id, id);
  assert.ok(roomFull(room));
  assert.equal(addPlayer(room, 'g', 'G'), null);
  const spots = [...room.players.values()].map((pl) => pl.position);
  for (const s of spots) assert.equal(roomAt(s), 'station');
  assert.equal(new Set(spots.map((s) => s.join())).size, 6);
});

test('Rosa: 10 minutes apart at the start, 1 apart by 55 minutes; contractions get closer', () => {
  assert.equal(apart(0), 10);
  assert.equal(apart(55), 1);
  assert.equal(apart(90), 1);
  assert.ok(apart(30) < apart(10));
  assert.equal(CONTRACTIONS[0], 1);
  for (let i = 2; i < 8; i++) assert.ok(CONTRACTIONS[i] - CONTRACTIONS[i - 1] <= CONTRACTIONS[i - 1] - CONTRACTIONS[i - 2] + 1e-9);
  assert.equal(contractionsBy(0.5), 0);
  assert.equal(contractionsBy(1), 1);
  assert.equal(clockText(START_CLOCK), '10:05 PM');
  assert.equal(clockText(START_CLOCK + 115), '12:00 AM');
});

test('every room and chamber is where the plan says', () => {
  assert.equal(roomAt([-10, 1.6, -8]), 'ward');
  assert.equal(roomAt([0, 1.6, -8]), 'labor');
  assert.equal(roomAt([9, 1.6, -8]), 'delivery');
  assert.equal(roomAt([-11, 1.6, 0]), 'xray');
  assert.equal(roomAt([11, 1.6, -2]), 'pharmacy');
  assert.equal(roomAt([11, 1.6, 2]), 'supply');
  assert.equal(roomAt([-10, 1.6, 8]), 'exam');
  assert.equal(roomAt([10, 1.6, 8]), 'waiting');
  assert.equal(roomAt([0, 1.6, 8]), 'lobby');
  assert.equal(roomAt([0, 1.6, 12]), 'lobby');
  assert.equal(roomAt([5.5, 1.6, 0]), 'corridor');
  assert.equal(roomAt([0, 1.6, 15]), 'heart');
  for (const [k, c] of Object.entries(CHAMBERS)) assert.equal(chamberAt([(c.x0 + c.x1) / 2, 1.6, (c.z0 + c.z1) / 2]), k);
  for (const v of Object.values(VALVES)) {
    if (v.to[0] < 6.5) assert.notEqual(chamberAt(v.to), v.from, 'a valve takes you to another chamber');
  }
  // the booth is inside the X-ray room, the table outside the booth
  assert.equal(roomAt([(BOOTH.x0 + BOOTH.x1) / 2, 1.6, (BOOTH.z0 + BOOTH.z1) / 2]), 'xray');
  assert.equal(roomAt([TABLE.x, 1.6, TABLE.z]), 'xray');
  for (const r of Object.values(ROOMS)) assert.ok(r.x0 < r.x1 && r.z0 < r.z1);
});

test('1 · lockout: Opal sends her card down the tube; it goes in the Nightingale', () => {
  const { p, go, putAt } = setup();
  putAt('a', NIGHTINGALE, 0, 2);
  assert.equal(go('a', 'round', { bed: 1, pulse: 56, sys: 142, dia: 86 }).reason, 'lockout');
  assert.equal(go('a', 'insert').reason, 'no-card');
  assert.deepEqual(go('b', 'intercom'), { ok: true, fresh: true });
  assert.equal(p.items.supcard, 'tube');
  assert.equal(go('a', 'take', { item: 'supcard' }).ok, true);
  assert.equal(heldBy(p, 'a'), 'supcard');
  assert.deepEqual(go('a', 'insert'), { ok: true, fresh: true });
  assert.equal(p.card, true);
  assert.equal(heldBy(p, 'a'), null);
  assert.deepEqual(availableHints(p).includes('round'), true);
});

test('2 · blood pressure: the cuff pumps up and falls steadily with the valve open', () => {
  const s = setup();
  const { p, go, putAt } = s;
  putAt('a', unitAt(3), 0, 0.6);
  for (let i = 0; i < 8; i++) go('a', 'pump', { bed: 3 });
  assert.equal(p.cuffs[3].at, CUFF_MAX);
  assert.equal(go('a', 'bp-valve', { bed: 3 }).open, true);
  assert.equal(cuffPressure(p.cuffs[3], s.now + 10000), CUFF_MAX - DEFLATE * 10);
  // close the valve: it holds where it got to
  assert.equal(go('a', 'bp-valve', { bed: 3 }, s.now + 10000).open, false);
  assert.equal(cuffPressure(p.cuffs[3], s.now + 60000), CUFF_MAX - DEFLATE * 10);
  // a squeeze pumps it back up
  assert.equal(go('a', 'pump', { bed: 3 }, s.now + 61000).at, CUFF_MAX - DEFLATE * 10 + SQUEEZE);
  // too far from the wall unit
  s.put('b', 0, 0);
  assert.equal(go('b', 'pump', { bed: 3 }).reason, 'too-far');
  void armAt;
});

test('2 · the round: within 4 beats and 6 mm; wrong numbers say which part was off; all three opens WARD MODE', () => {
  const { p, go, putAt } = setup();
  skipTo({ puzzle: p, startedAt: 1 }, 'round');
  putAt('a', NIGHTINGALE, 0, 2);
  const pk = PATIENTS[1];
  let r = go('a', 'round', { bed: 1, pulse: pk.pulse + 8, sys: pk.sys, dia: pk.dia });
  assert.equal(r.reason, 'off');
  assert.deepEqual(r.good, { pulse: false, bp: true });
  r = go('a', 'round', { bed: 1, pulse: pk.pulse + 4, sys: pk.sys - 10, dia: pk.dia });
  assert.deepEqual(r.good, { pulse: true, bp: false });
  assert.equal(p.roundTries, 2);
  assert.equal(go('a', 'round', { bed: 1, pulse: pk.pulse - 4, sys: pk.sys + 6, dia: pk.dia - 6 }).ok, true);
  assert.equal(go('a', 'round', { bed: 2, pulse: 70, sys: 120, dia: 80 }).reason, 'no-such-bed');
  assert.equal(go('a', 'round', { bed: 3, pulse: 'x' }).reason, 'incomplete');
  assert.equal(doorOpen(p, 'xray'), false);
  go('a', 'round', { bed: 3, ...PATIENTS[3] });
  const last = go('a', 'round', { bed: 4, ...PATIENTS[4] });
  assert.equal(last.ward, true);
  assert.equal(p.ward, true);
  assert.equal(doorOpen(p, 'xray'), true);
  assert.equal(doorOpen(p, 'exam'), true);
  assert.equal(doorOpen(p, 'pharmacy'), false);
  assert.equal(doorOpen(p, 'delivery'), false);
  for (const b of ROUND_BEDS) assert.equal(p.round[b], true);
});

test('3 · the X-ray: the table side must be clear and the shot taken from the booth', () => {
  const s = setup(3);
  const { p, go, put } = s;
  skipTo(s.room, 'ward');
  put('a', -7.8, 7.5); // Lucy's bed... the toys start with Lucy
  for (const t of ['elephant', 'bear']) assert.equal(p.items[t], 'lucy');
  go('a', 'take', { item: 'elephant' });
  assert.equal(go('a', 'take', { item: 'bear' }).reason, 'hands-full');
  put('a', TABLE.x + 0.5, TABLE.z + 1);
  assert.deepEqual(go('a', 'place'), { ok: true, item: 'elephant', slot: 0 });
  go('b', 'take', { item: 'monkey' });
  put('b', TABLE.x, TABLE.z + 1);
  assert.equal(go('b', 'place').slot, 1);
  assert.deepEqual(onTable(p), ['elephant', 'monkey']);
  // a in the booth, b still by the table
  put('a', BOOTH.x0 + 1, BOOTH.z0 + 1.2);
  assert.equal(go('a', 'expose').reason, 'not-clear');
  // c out in the corridor is fine; b goes in the booth too
  put('c', -5, 0);
  put('b', BOOTH.x0 + 1.5, BOOTH.z0 + 2);
  assert.equal(go('b', 'expose').ok, true);
  assert.deepEqual(p.xrayed, ['elephant', 'monkey']);
  assert.equal(go('b', 'expose').reason, 'developing');
  // not from the table side
  put('a', TABLE.x, TABLE.z + 1);
  assert.equal(go('a', 'expose', {}, s.now + 20000).reason, 'not-in-booth');
  // a full table
  const t = setup();
  skipTo(t.room, 'ward');
  for (const [i, toy] of ['bear', 'duck', 'giraffe'].entries()) { t.go('a', 'take', { item: toy }); t.put('a', TABLE.x, TABLE.z + 1); assert.equal(t.go('a', 'place').slot, i); }
  t.go('a', 'take', { item: 'rabbit' });
  assert.equal(t.go('a', 'place').reason, 'table-full');
});

test('3 · the operation: X-ray first, the tools in order, and Peanut gives up the key', () => {
  const s = setup();
  const { p, go, putAt } = s;
  skipTo(s.room, 'ward');
  go('a', 'take', { item: 'elephant' });
  putAt('a', EXAM_TABLE);
  assert.deepEqual(go('a', 'lay'), { ok: true, item: 'elephant' });
  assert.equal(go('a', 'operate', { tool: 'scissors' }).reason, 'no-xray');
  p.xrayed.push('elephant');
  const wrong = go('a', 'operate', { tool: 'needle' });
  assert.equal(wrong.reason, 'wrong-tool');
  assert.equal(p.surgeryWrong, 1);
  assert.equal(go('a', 'operate', { tool: 'scissors' }).ok, true);
  assert.equal(go('a', 'take', { item: 'elephant' }).reason, 'mid-surgery');
  const f = go('a', 'operate', { tool: 'forceps' });
  assert.equal(f.found, true);
  assert.equal(p.items.key, 'exam');
  go('a', 'operate', { tool: 'needle' });
  assert.equal(go('a', 'operate', { tool: 'bandage' }).done, true);
  assert.ok(p.operated.includes(KEY_TOY));
  assert.equal(go('b', 'take', { item: 'key' }).ok, true);
  // the pharmacy door
  s.put('b', DOORS.pharmacy.at - 1, -2.9);
  assert.deepEqual(go('b', 'unlock'), { ok: true, fresh: true });
  assert.equal(doorOpen(p, 'pharmacy'), true);
  assert.equal(SURGERY.length, 4);
});

test('4 · the newborn tray: exactly the three right things', () => {
  const s = setup();
  const { p, go, putAt } = s;
  skipTo(s.room, 'pharmacy');
  putAt('a', TRAY_AT, 0, 1);
  const add = (k) => { assert.equal(go('a', 'take', { item: k }).ok, true); assert.equal(go('a', 'tray-add').ok, true); };
  add('vitk10'); add('agno1'); add('bags');
  assert.equal(go('a', 'seal').reason, 'tray-wrong');
  assert.equal(go('a', 'seal').reason, 'tray-wait'); // no guessing one tray after another
  p.trayWait = 0;
  assert.equal(go('a', 'take', { item: 'vitk10' }).ok, true);
  go('a', 'drop');
  add('vitk1'); add('kcl');
  assert.equal(go('a', 'seal').reason, 'tray-wrong');
  p.trayWait = 0;
  go('a', 'take', { item: 'kcl' }); go('a', 'drop');
  assert.deepEqual(inTray(p).sort(), [...RIGHT_TRAY].sort());
  assert.deepEqual(go('a', 'seal'), { ok: true, fresh: true });
  assert.equal(p.items.tray, 'counter');
  assert.equal(go('a', 'take', { item: 'tray' }).ok, true);
  assert.equal(RIGHT_TRAY.length, 3);
  assert.equal(Object.keys(BOTTLES).length, 8);
});

test('5 · Harold: valves open on the right beat, only red cells go down the left side', () => {
  const s = setup();
  const { p, go, put, putAt } = s;
  const inside = (id, k) => { const v = VALVES[k]; put(id, v.at[0] + (k === 'pulmonary' ? -0.8 : k === 'aortic' ? -0.8 : 0), v.at[2] + (k === 'tricuspid' || k === 'mitral' ? -0.8 : 0)); };
  putAt('b', PODIUM, 0, -0.5);
  inside('a', 'tricuspid');
  assert.equal(chamberAt(room0(s).players.get('a').position), 'ra');
  // squeezing: the tricuspid is shut
  assert.equal(go('b', 'hold-start', { target: 'lever' }).ok, true);
  assert.deepEqual(go('a', 'flap', { valve: 'tricuspid' }), { ok: false, reason: 'shut', phase: 'squeeze' });
  go('b', 'hold-end', { target: 'lever' });
  assert.equal(go('a', 'flap', { valve: 'tricuspid' }).ok, true);
  inside('a', 'pulmonary');
  assert.equal(go('a', 'flap', { valve: 'pulmonary' }).reason, 'shut');
  go('b', 'hold-start', { target: 'lever' });
  assert.equal(go('a', 'flap', { valve: 'pulmonary' }).ok, true);
  go('b', 'hold-end', { target: 'lever' });
  // the mitral: blue cells turned back
  inside('a', 'mitral');
  assert.equal(go('a', 'flap', { valve: 'mitral' }).reason, 'blue');
  put('a', LUNGS_AT[0] + 0.5, LUNGS_AT[2]);
  assert.deepEqual(go('a', 'breathe'), { ok: true, fresh: true });
  inside('a', 'mitral');
  assert.equal(go('a', 'flap', { valve: 'mitral' }).ok, true);
  // the tin in the left ventricle
  put('a', TIN_AT[0] - 0.6, TIN_AT[2] - 0.6);
  assert.deepEqual(go('a', 'tin'), { ok: true, fresh: true });
  assert.equal(p.manual, true);
  inside('a', 'aortic');
  assert.equal(go('a', 'flap', { valve: 'aortic' }).reason, 'shut');
  go('b', 'hold-start', { target: 'lever' });
  assert.equal(go('a', 'flap', { valve: 'aortic' }).ok, true);
  assert.equal(p.red.a, undefined);
  // only one on the lever, and only at the podium
  assert.equal(go('a', 'hold-start', { target: 'lever' }).reason, 'too-far');
  putAt('a', PODIUM, 0.3, -0.5);
  assert.equal(go('a', 'hold-start', { target: 'lever' }).reason, 'someone-else');
  // a flap from the wrong chamber
  put('a', 0, 8);
  assert.equal(go('a', 'flap', { valve: 'mitral' }).reason, 'too-far');
});
const room0 = (s) => s.room;

test('6 · the card code: DELGADO from column 1, read back if wrong', () => {
  assert.deepEqual(holesFor('A'), ['12', '1']);
  assert.deepEqual(holesFor('L'), ['11', '3']);
  assert.deepEqual(holesFor('O'), ['11', '6']);
  assert.deepEqual(holesFor('S'), ['0', '2']);
  assert.deepEqual(holesFor('Z'), ['0', '9']);
  assert.deepEqual(holesFor('7'), ['7']);
  assert.equal(readCard(cardFor('DELGADO')), 'DELGADO');
  assert.equal(readCard(cardFor('ROSA')), 'ROSA');
  const s = setup();
  const { p, go, put } = s;
  put('a', DOORS.delivery.b + 0.5, DOORS.delivery.at + 1);
  assert.equal(go('a', 'feed', { card: cardFor(SURNAME) }).reason, 'lockout');
  skipTo(s.room, 'tray');
  const bad = go('a', 'feed', { card: cardFor('DELGARDO') });
  assert.equal(bad.reason, 'card-wrong');
  assert.equal(bad.read, 'DELGARDO');
  // shifted one column is wrong too
  assert.equal(go('a', 'feed', { card: [[], ...cardFor(SURNAME).slice(0, 9)] }).reason, 'card-wrong');
  assert.deepEqual(go('a', 'feed', { card: cardFor(SURNAME) }), { ok: true, fresh: true });
  assert.equal(doorOpen(p, 'delivery'), true);
});

test('7 · ready: the lamp, the incubator and the tray, then READY', () => {
  const s = setup();
  const { p, go, put, putAt } = s;
  skipTo(s.room, 'delivery');
  go('a', 'take', { item: 'tray' });
  put('b', 8, -7);
  assert.equal(go('b', 'ready').reason, 'not-ready');
  assert.deepEqual(go('b', 'lamp'), { ok: true, on: true });
  assert.deepEqual(go('b', 'incubator'), { ok: true, on: true });
  putAt('a', DELIVERY.stand, 0.6, 0.6);
  assert.deepEqual(go('a', 'stand'), { ok: true, fresh: true });
  const r = go('b', 'ready', {}, s.room.startedAt + 40 * MIN);
  assert.equal(r.won, true);
  assert.equal(p.apartAt, apart(40));
  assert.equal(go('a', 'lamp').reason, 'finished');
  assert.equal(doorOpen(p, 'labor'), true);
});

test('leaving: carried things go down where you stood, the lever is let go', () => {
  const s = setup(3);
  const { p, go, put, putAt } = s;
  go('c', 'take', { item: 'steth1' });
  putAt('c', PODIUM, 0, -0.5);
  go('c', 'hold-start', { target: 'lever' });
  put('c', 3, 9);
  removePlayer(s.room, 'c');
  assert.equal(p.items.steth1, 'ground');
  assert.deepEqual(p.ground.steth1, [3, 0, 9]);
  assert.equal(p.holds.lever, null);
  assert.equal(go('a', 'take', { item: 'steth1' }).ok, true);
});

test('hints: three per puzzle, counted; and every item, toy and hint is described', () => {
  const { p, go } = setup();
  assert.ok(availableHints(p).includes('lockout'));
  assert.ok(availableHints(p).includes('heart'));
  for (let i = 1; i <= 3; i++) assert.equal(go('a', 'hint', { puzzle: 'lockout' }).level, i);
  assert.equal(go('a', 'hint', { puzzle: 'lockout' }).level, 3);
  assert.equal(p.hintCount, 3);
  assert.equal(go('a', 'hint', { puzzle: 'tray' }).reason, 'no-hint');
  for (const h of HINTS) assert.equal(h.hints.length, 3);
  for (const t of Object.keys(TOYS)) assert.ok(ITEMS[t].short && ITEMS[t].toy);
  assert.equal(elapsedMinutes({ startedAt: 1 }, 2 * MIN + 1), 2);
});
