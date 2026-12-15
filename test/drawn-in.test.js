import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, addPlayer, removePlayer, interact } from '../client/rooms.js';
import { availableHints, heldBy, skipTo, info, itemsAt, doorOpen } from '../client/maps/drawn-in/rules.js';
import {
  FEATURES, MODEL_SCALE, PLAN_SCALE, DOOR_A, DOOR_B, onModel, onPlan, KEY_CELL, PENCIL_CELLS, cellAt, cellCenter, roomAt,
  GEAR_RACK, PEG_RADII, GEAR_ANSWER, RISER, RISERS, GALLERY_HEIGHT, DATE, DATE_TEXT, HOLD_SECONDS, NOTES, STORY, HINT_PUZZLES,
  clockText, ITEMS,
} from '../client/maps/drawn-in/data.js';
import { mapById, MAP_IDS } from '../client/maps/index.js';

function setup(n = 2) {
  const room = createRoom('DRAW', 'drawn-in', 1000);
  for (let i = 0; i < n; i++) addPlayer(room, `p${i}`, `P${i}`, undefined, undefined, 1000 + i);
  const go = (id, action, payload, now = 5000) => interact(room, id, action, payload, now);
  return { room, p: room.puzzle, go };
}
const ok = (r) => { assert.ok(r.ok, JSON.stringify(r)); return r; };
const no = (r, reason) => { assert.equal(r.ok, false, JSON.stringify(r)); assert.equal(r.reason, reason); };

test('map registry: Drawn In is a blueprint map for 2-6 players, difficulty 5, about 40 minutes', () => {
  assert.ok(MAP_IDS.includes('drawn-in'));
  assert.equal(mapById('drawn-in').info.look, 'blueprint');
  assert.deepEqual([info.difficulty, info.minPlayers, info.maxPlayers, info.minutes], [5, 2, 6, 40]);
});

test('the answers in the data hang together', () => {
  // Measure Twice: each room can only measure the other room's door, and the numbers are whole mm
  const f = Object.fromEntries(FEATURES.map((x) => [x.id, x]));
  assert.ok(f['door-a'].model && !f['door-a'].plan, 'Door A only on the model (the Workshop)');
  assert.ok(f['door-b'].plan && !f['door-b'].model, 'Door B only on the plan (the Studio)');
  assert.equal(onModel(f['door-a']) * MODEL_SCALE, DOOR_A);
  assert.equal(onPlan(f['door-b']) * PLAN_SCALE, DOOR_B);
  assert.equal(onModel(f['door-a']), 40);
  assert.equal(onPlan(f['door-b']), 18);
  for (const x of FEATURES) {
    if (x.model) assert.ok(Number.isInteger(onModel(x) * 2), `${x.id} reads cleanly on the model`);
    if (x.plan) assert.ok(Number.isInteger(onPlan(x) * 2), `${x.id} reads cleanly on the plan`);
  }
  assert.notEqual(DOOR_A, DOOR_B, 'the two doors are different widths');
  assert.notEqual(onModel(f['door-a']) * PLAN_SCALE, DOOR_A, 'using the wrong scale gives a wrong answer');
  // Grid: the inked cross is in the Hall, the pencil ones are too, and they're all different
  for (const cell of [KEY_CELL, ...PENCIL_CELLS]) assert.equal(roomAt(...cellCenter(cell)), 'hall', cell);
  assert.equal(new Set([KEY_CELL, ...PENCIL_CELLS]).size, 3);
  assert.equal(cellAt(...cellCenter(KEY_CELL)), KEY_CELL);
  assert.equal(cellAt(-5, -5), 'A1');
  assert.equal(cellAt(4.99, 4.99), 'J10');
  assert.equal(cellAt(5.2, 0), null);
  // Gears: radius → diameter, all on the rack, all different; the naive radii are a trap
  assert.deepEqual([...GEAR_ANSWER], PEG_RADII.map((r) => r * 2));
  assert.ok(GEAR_ANSWER.every((g) => GEAR_RACK.includes(g)));
  assert.equal(new Set(GEAR_ANSWER).size, 4);
  assert.ok(PEG_RADII.filter((r) => GEAR_RACK.includes(r)).length >= 3, 'most of the radii are also gear sizes: tempting');
  // Stair: a whole number of risers, the right height, low enough to walk up
  assert.equal(RISERS, 15);
  assert.equal(RISERS * RISER, GALLERY_HEIGHT);
  assert.ok(RISER / 1000 < 0.35, 'each step is below the step-up height');
  assert.match(NOTES.rules.text, new RegExp(String(RISER)));
  assert.match(NOTES.elevation.text, /2 700/);
  // Date
  assert.equal(DATE_TEXT.replace(/\D/g, ''), DATE);
  // The job ticket lists every puzzle
  assert.ok(STORY.ticket.length >= 8);
  // Every hint answer matches the data
  const hint = (id) => HINT_PUZZLES.find((h) => h.id === id).hints[2];
  assert.match(hint('measure'), new RegExp(`${DOOR_A}.*${DOOR_B}`));
  assert.match(hint('grid'), new RegExp(KEY_CELL));
  assert.match(hint('gears'), new RegExp(GEAR_ANSWER.map((g) => `Ø${g}`).join('.*')));
  assert.match(hint('stair'), new RegExp(`= ${RISERS}`));
  assert.match(hint('title'), new RegExp(DATE));
});

test('rooms alternate, the clock starts with the second player, six is the most', () => {
  const room = createRoom('DRAW', 'drawn-in', 1000);
  addPlayer(room, 'a', 'A', 'ember', undefined, 2000);
  assert.equal(room.startedAt, null);
  addPlayer(room, 'b', 'B', 'sky', undefined, 3000);
  assert.equal(room.startedAt, 3000);
  for (const id of ['c', 'd', 'e', 'f']) addPlayer(room, id, id);
  const players = [...room.players.values()];
  assert.deepEqual(players.map((p) => p.side), ['studio', 'workshop', 'studio', 'workshop', 'studio', 'workshop']);
  for (const pl of players) assert.equal(roomAt(pl.position[0], pl.position[2]), pl.side, `${pl.id} spawns in their room`);
  assert.equal(new Set(players.map((p) => p.position.join())).size, 6, 'nobody spawns inside anyone');
  assert.equal(addPlayer(room, 'g', 'G'), null, 'six is the most');
  assert.equal(clockText(0), '5:00 AM');
  assert.equal(clockText(23 * 60000 + 5000), '5:23 AM');
  assert.equal(clockText(3 * 3600000), '5:59 AM');
});

test('a full two-player run, start to finish', () => {
  const { room, p, go } = setup(2);
  const [S, W] = ['p0', 'p1']; // Studio, Workshop
  assert.equal(room.players.get(S).side, 'studio');
  assert.equal(room.players.get(W).side, 'workshop');
  assert.deepEqual(availableHints(p), ['swap', 'measure']);
  assert.ok(!doorOpen(p, 'a') && !doorOpen(p, 'b'));

  // Act 1 · Swap Tools through the drawer
  ok(go(S, 'take', { item: 'calipers' }));
  ok(go(W, 'take', { item: 'scale-rule' }));
  ok(go(S, 'put', { place: 'drawer-studio' }));
  assert.equal(p.items.calipers, 'drawer-workshop');
  no(go(W, 'take', { item: 'calipers' }), 'hands-full');
  ok(go(W, 'put', { place: 'drawer-workshop' })); // the other way at the same time
  assert.equal(p.items['scale-rule'], 'drawer-studio');
  ok(go(W, 'take', { item: 'calipers' }));
  ok(go(S, 'take', { item: 'scale-rule' }));
  assert.equal(heldBy(p, S), 'scale-rule');
  assert.equal(heldBy(p, W), 'calipers');
  assert.deepEqual(availableHints(p), ['measure']);

  // Measure Twice: wrong widths (own-scale mistakes) don't fit
  no(go(S, 'door', { door: 'a', mm: 40 * PLAN_SCALE }), 'wrong-width');
  no(go(S, 'door', { door: 'a', mm: 'eight hundred' }), 'bad-width');
  ok(go(S, 'door', { door: 'a', mm: ' 800 ' }));
  assert.equal(p.act, 1);
  assert.ok(doorOpen(p, 'a') && !doorOpen(p, 'b'));
  no(go(W, 'pry', { cell: KEY_CELL }), 'not-yet');
  const both = ok(go(W, 'door', { door: 'b', mm: DOOR_B }));
  assert.ok(both.both);
  assert.equal(p.act, 2);
  no(go(W, 'door', { door: 'b', mm: DOOR_B }), 'already-inked');
  assert.deepEqual(availableHints(p), ['grid', 'stair']);
  no(go(W, 'gears', { set: [...GEAR_ANSWER] }), 'no-crank'); // no drawing of the gear train yet: the crank is dashed

  // Act 2 · Grid Reference: pencil crosses creak; the inked one has the key
  for (const cell of PENCIL_CELLS) no(go(S, 'pry', { cell }), 'creak');
  ok(go(S, 'pry', { cell: 'c8' }));
  assert.equal(p.items['brass-key'], 'floor-c8');
  no(go(S, 'pry', { cell: KEY_CELL }), 'already-found');
  ok(go(S, 'put-back')); // the scale rule goes home to the workbench
  ok(go(S, 'take', { item: 'brass-key' }));
  // Tracing Overlay: the key opens the plan chest
  no(go(W, 'put', { place: 'plan-chest' }), 'wrong-item');
  ok(go(S, 'put', { place: 'plan-chest' }));
  assert.ok(p.chest);
  assert.equal(p.items['sheet-1'], 'plan-chest');
  ok(go(S, 'take', { item: 'sheet-1' }));
  ok(go(S, 'put', { place: 'light-table' }));
  no(go(W, 'gears', { set: [...GEAR_ANSWER] }), 'no-crank'); // one sheet isn't the drawing
  ok(go(W, 'put-back'));
  ok(go(W, 'take', { item: 'sheet-2' }));
  const overlay = ok(go(W, 'put', { place: 'light-table' }));
  assert.ok(overlay.both);
  assert.equal(itemsAt(p, 'light-table').length, 2);

  // Gear Train: radii are a trap; the same gear twice is impossible; an empty peg isn't enough
  no(go(W, 'gears', { set: [...PEG_RADII].map((r) => (GEAR_RACK.includes(r) ? r : 50)) }), 'jammed');
  no(go(W, 'gears', { set: [30, 30, 40, 80] }), 'one-each');
  no(go(W, 'gears', { set: [30, 60, 40, null] }), 'empty-peg');
  no(go(W, 'gears', { set: [30, 60, 40, 70] }), 'bad-gears');
  ok(go(W, 'gears', { set: [...GEAR_ANSWER] }));
  assert.ok(p.clockwork);
  assert.equal(p.items.lens, 'clock-cabinet');
  no(go(W, 'gears', { set: [...GEAR_ANSWER] }), 'already-running');

  // Rise and Run
  no(go(S, 'stair', { risers: 14 }), 'wrong-risers');
  no(go(S, 'stair', { risers: GALLERY_HEIGHT / 100 }), 'wrong-risers'); // 27: a riser of 100
  no(go(S, 'stair', { risers: 'x' }), 'bad-risers');
  ok(go(S, 'stair', { risers: '15' }));
  assert.ok(p.stair);

  // Act 3 · The Lantern
  no(go(S, 'title', { date: DATE }), 'not-yet');
  ok(go(W, 'take', { item: 'lens' }));
  no(go(W, 'put', { place: 'light-table' }), 'wrong-item');
  ok(go(W, 'put', { place: 'lantern' }));
  assert.ok(p.lit);
  assert.equal(p.act, 3);
  assert.deepEqual(availableHints(p), ['title']);

  // Approved: the date, then two hands on the door
  no(go(S, 'title', { date: '510921' }), 'wrong-date');
  no(go(S, 'hold-start', { target: 'square' }), 'not-yet');
  ok(go(S, 'title', { date: DATE_TEXT }));
  assert.ok(p.approved);
  ok(go(S, 'hold-start', { target: 'square' }, 100000));
  ok(go(S, 'hold-start', { target: 'pen' }, 100100)); // moves their hand to the other jamb
  assert.equal(p.holds.square, null);
  no(go(S, 'door-check', {}, 103000), 'need-two');
  ok(go(S, 'hold-start', { target: 'square' }, 104000));
  no(go(W, 'hold-start', { target: 'square' }, 104000), 'someone-else');
  ok(go(W, 'hold-start', { target: 'pen' }, 104000));
  no(go(W, 'door-check', {}, 104500), 'keep-holding');
  ok(go(W, 'hold-end', { target: 'pen' }, 104600));
  no(go(W, 'door-check', {}, 107000), 'need-two');
  ok(go(W, 'hold-start', { target: 'pen' }, 110000));
  const won = ok(go(W, 'door-check', {}, 110000 + HOLD_SECONDS * 1000));
  assert.ok(won.won && p.frontDoor && p.won);
  assert.equal(room.escapedAt, 112000);
  no(go(S, 'take', { item: 'calipers' }), 'finished');
});

test('the drawer: one thing waiting on each side, so two people can swap at once', () => {
  const { p, go } = setup(2);
  ok(go('p0', 'take', { item: 'calipers' }));
  ok(go('p0', 'put', { place: 'drawer-studio' }));
  assert.equal(p.items.calipers, 'drawer-workshop');
  ok(go('p1', 'take', { item: 'sheet-2' }));
  ok(go('p1', 'put', { place: 'drawer-workshop' }));
  assert.equal(p.items['sheet-2'], 'drawer-studio');
  ok(go('p1', 'take', { item: 'scale-rule' }));
  no(go('p1', 'put', { place: 'drawer-workshop' }), 'drawer-full'); // the Studio hasn't taken the sheet out yet
  ok(go('p0', 'take', { item: 'sheet-2' }));
  ok(go('p1', 'put', { place: 'drawer-workshop' }));
  assert.equal(p.items['scale-rule'], 'drawer-studio');
});

test('leaving: carried things go home, holds let go', () => {
  const { room, p, go } = setup(3); // studio, workshop, studio
  ok(go('p1', 'take', { item: 'scale-rule' }));
  removePlayer(room, 'p1');
  assert.equal(p.items['scale-rule'], 'workbench');
  skipTo(room, 'door');
  ok(go('p0', 'hold-start', { target: 'square' }, 1000));
  removePlayer(room, 'p0');
  assert.equal(p.holds.square, null);
  const fresh = setup(2);
  skipTo(fresh.room, 'act2');
  ok(fresh.go('p1', 'pry', { cell: KEY_CELL }));
  ok(fresh.go('p1', 'take', { item: 'brass-key' }));
  removePlayer(fresh.room, 'p1');
  assert.equal(fresh.p.items['brass-key'], 'floor-c8', 'a found key stays found');
});

test('in Act 1, if one room empties, both doors give way (and still need measuring)', () => {
  const { room, p, go } = setup(3); // studio, workshop, studio
  removePlayer(room, 'p1');
  assert.ok(p.gaveWay);
  assert.ok(doorOpen(p, 'a') && doorOpen(p, 'b'));
  assert.equal(p.act, 1);
  // The Studio players do everything themselves
  ok(go('p0', 'door', { door: 'a', mm: DOOR_A }));
  ok(go('p2', 'door', { door: 'b', mm: DOOR_B }));
  assert.equal(p.act, 2);
  assert.equal(addPlayer(room, 'z', 'Z').side, 'hall', 'late joiners start in the Hall');
});

test('one player alone never opens anything by leaving', () => {
  const { room, p } = setup(1);
  removePlayer(room, 'p0');
  assert.equal(p.gaveWay, false);
});

test('hints: three levels each, counted once; nothing for puzzles not open yet', () => {
  const { room, p, go } = setup(2);
  no(go('p0', 'hint', { puzzle: 'gears' }), 'no-hint');
  for (let i = 1; i <= 3; i++) assert.equal(ok(go('p0', 'hint', { puzzle: 'measure' })).level, i);
  assert.equal(ok(go('p1', 'hint', { puzzle: 'measure' })).level, 3);
  assert.equal(p.hintCount, 3);
  skipTo(room, 'act3');
  assert.deepEqual(availableHints(p), ['title']);
  ok(go('p0', 'hint', { puzzle: 'measure' })); // still there to re-read
  skipTo(room, 'door');
  assert.deepEqual(availableHints(p), ['door']);
});

test('skip stages: each one is reachable and consistent', () => {
  for (const stage of ['act2', 'act3', 'door']) {
    const { room, p } = setup(2);
    skipTo(room, stage);
    assert.equal(p.act, stage === 'act2' ? 2 : 3);
    assert.ok(p.doors.a && p.doors.b);
    if (stage !== 'act2') assert.ok(p.clockwork && p.stair && p.lit && p.items.lens === 'lantern');
    assert.equal(p.approved, stage === 'door');
    for (const at of Object.values(p.items)) assert.ok(at === null || !at.startsWith('p:'));
  }
  // Items all have a home
  for (const [id, item] of Object.entries(ITEMS)) assert.ok(item.home, id);
});

// ---------- The 3D house agrees with the drawings ----------
test('the house is built to the numbers on the drawings', async () => {
  const W = await import('../client/maps/drawn-in/world.js');
  const D = await import('../client/maps/drawn-in/data.js');
  const close = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, `${msg}: ${a} vs ${b}`);
  close((W.DOORS.a.x1 - W.DOORS.a.x0) * 1000, D.DOOR_A, 'Door A is as wide as its answer');
  close((W.DOORS.b.x1 - W.DOORS.b.x0) * 1000, D.DOOR_B, 'Door B is as wide as its answer');
  close((W.FRONT.x1 - W.FRONT.x0) * 1000, D.FRONT_DOOR, 'the front door');
  close(W.GALLERY_Y * 1000, D.GALLERY_HEIGHT, 'the gallery is 2 700 up');
  // 14 treads then the landing: 15 risers of 180 mm, each one an easy step up
  close((W.STAIR.steps + 1) * W.STAIR.rise, W.GALLERY_Y, 'the risers reach the gallery');
  assert.ok(W.STAIR.rise <= 0.35, 'each riser is a step you can walk up');
  assert.ok(W.LANDING_Z < 5 - 0.5, 'room for a landing at the top');
  // the key's cell is open floor in the Hall
  const [kx, kz] = D.cellCenter(D.KEY_CELL);
  assert.equal(D.roomAt(kx, kz), 'hall');
});

test('the right gears mesh on the pegs; the tempting wrong ones do not', async () => {
  const W = await import('../client/maps/drawn-in/world.js');
  const D = await import('../client/maps/drawn-in/data.js');
  const meshes = (set) => set.every((d, i) => i === 0 || Math.abs(W.PEGS[i][0] - W.PEGS[i - 1][0] - W.gearRadius(d) - W.gearRadius(set[i - 1])) < 1e-9);
  assert.ok(meshes(D.GEAR_ANSWER), 'Ø30 Ø60 Ø40 Ø80 touch tooth to tooth');
  assert.ok(!meshes([30, 20, 40, 50]), 'radii read as diameters do not');
  // the rack's gears hang apart from each other
  for (let i = 1; i < W.RACK.length; i++) assert.ok(W.RACK[i][0] - W.RACK[i - 1][0] > W.gearRadius(D.GEAR_RACK[i]) + W.gearRadius(D.GEAR_RACK[i - 1]));
});

test('every sound builds: finite, not silent, within range', async () => {
  const { SOUNDS } = await import('../client/maps/drawn-in/sounds.js');
  const SR = 8000;
  for (const [name, gen] of Object.entries(SOUNDS)) {
    assert.ok(name.startsWith('bp-'), name);
    const d = gen(SR);
    assert.ok(d.length > SR * 0.05, `${name} has length`);
    let peak = 0;
    for (const v of d) { assert.ok(Number.isFinite(v), `${name} is finite`); peak = Math.max(peak, Math.abs(v)); }
    assert.ok(peak > 0.05 && peak <= 1, `${name} peak ${peak}`);
  }
});
