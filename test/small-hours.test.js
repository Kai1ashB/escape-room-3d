import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, addPlayer, removePlayer, interact, MAX_PLAYERS } from '../client/rooms.js';
import { availableHints, heldBy, skipTo, info, runMachine, houseRooms, LIFT_SECONDS, TRAIN_TEST_SECONDS } from '../client/maps/small-hours/rules.js';
import {
  LIFT_CODE, LIFT_BUTTONS, FRAMES, FRAME_IDS, LUMPS, SET_SECONDS, runPath, runSings, FLIPPER_START, SONG, BELLS,
  trainRun, RIGHT_TURNS, STRETCHES, POINTS, PHOTOS, PHOTO_YEARS, RIGHT_YEAR, HEIGHTS, HOUSE_START, ROOMS, SPOTS, PIECES, roomRight,
  MACHINE_SECONDS, HINT_PUZZLES, ITEMS, STORY, skyName, DAWN_MINUTES,
} from '../client/maps/small-hours/data.js';
import { mapById, MAP_IDS } from '../client/maps/index.js';

function setup(n = 1) {
  const room = createRoom('CLAY', 'small-hours', 1000);
  for (let i = 0; i < n; i++) addPlayer(room, `p${i}`, `P${i}`, undefined, undefined, 1000 + i);
  const go = (id, action, payload, now = 5000) => interact(room, id, action, payload, now);
  return { room, p: room.puzzle, go };
}
const ok = (r) => { assert.ok(r.ok, JSON.stringify(r)); return r; };
const no = (r, reason) => { assert.equal(r.ok, false, JSON.stringify(r)); assert.equal(r.reason, reason); };
const carry = (go, id, item, place, now) => { ok(go(id, 'take', { item }, now)); return go(id, 'put', { place }, now); };
const RIGHT_FLIPS = [true, false, false, true];

test('map registry: Small Hours is a clay map for 1-6 players, difficulty 7, about 40 minutes', () => {
  assert.ok(MAP_IDS.includes('small-hours'));
  assert.equal(mapById('small-hours').info.look, 'clay');
  assert.deepEqual([info.difficulty, info.minPlayers, info.maxPlayers, info.minutes], [7, 1, 6, 40]);
  assert.ok(info.maxPlayers <= MAX_PLAYERS);
});

test('the answers in the data hang together', () => {
  // The zoetrope: eight frames, cages 0-7 once each; in cage order the lit buttons spell the code
  assert.equal(FRAMES.length, 8);
  assert.deepEqual(FRAMES.map((f) => f.cage).sort(), [0, 1, 2, 3, 4, 5, 6, 7]);
  const ordered = [...FRAMES].sort((a, b) => a.cage - b.cage);
  assert.deepEqual(ordered.filter((f) => f.press).map((f) => f.press), LIFT_CODE);
  assert.deepEqual(ordered.filter((f) => f.reach).map((f) => f.reach), LIFT_CODE, 'each reach goes to the next press');
  assert.notDeepEqual(FRAMES.filter((f) => f.press).map((f) => f.press), LIFT_CODE, 'the desk order is not the answer');
  assert.ok(LIFT_CODE.every((b) => LIFT_BUTTONS.includes(b)));
  // The run: exactly one setting of the flippers sings the song and ends at Run's End
  const singing = [];
  for (let m = 0; m < 16; m++) {
    const flips = [0, 1, 2, 3].map((i) => Boolean(m & (1 << i)));
    if (runSings(runPath(flips))) singing.push(flips);
  }
  assert.deepEqual(singing, [RIGHT_FLIPS]);
  assert.ok(!runSings(runPath(FLIPPER_START)));
  assert.deepEqual(SONG, ['wave', 'moon', 'gull']);
  assert.ok(STORY.musicBox.join(' ').indexOf('wave') < STORY.musicBox.join(' ').indexOf('moon'));
  assert.ok(STORY.musicBox.join(' ').indexOf('moon') < STORY.musicBox.join(' ').indexOf('gull'));
  assert.ok(SONG.every((b) => BELLS.includes(b)));
  // The train: five stretches over the bridge to the cottage; the starting points are both wrong
  assert.equal(RIGHT_TURNS, 5);
  assert.equal(STRETCHES.bridge + STRETCHES.lighthouse + STRETCHES.cottage, 5);
  assert.equal(POINTS.p1.start, 'tunnel');
  assert.equal(POINTS.p2.start, 'toybox');
  assert.equal(trainRun({ p1: 'bridge', p2: 'cottage' }, 5).stop, 'cottage');
  assert.equal(trainRun({ p1: 'bridge', p2: 'cottage' }, 4).stop, 'short');
  assert.equal(trainRun({ p1: 'bridge', p2: 'cottage' }, 6).stop, 'spilled');
  assert.equal(trainRun({ p1: 'tunnel', p2: 'cottage' }, 5).stop, 'tunnel');
  assert.equal(trainRun({ p1: 'bridge', p2: 'toybox' }, 4).stop, 'toybox');
  // The cottage: Juno was born in 2016 (2 in 2018); the summer of '16 differs from every other
  const [age, year] = HEIGHTS[0];
  assert.equal(`${(year - age) % 100}`, RIGHT_YEAR);
  assert.equal(PHOTO_YEARS.length, 4);
  for (const y of PHOTO_YEARS) {
    const placed = Object.values(PHOTOS[y]);
    assert.equal(new Set(placed).size, placed.length, `no piece twice in '${y}`);
    assert.ok(placed.every((x) => PIECES.includes(x)));
    if (y !== RIGHT_YEAR) assert.ok(ROOMS.some((r) => !roomRight(PHOTOS[y], r)), `'${y} is not '16`);
  }
  assert.equal(Object.keys(PHOTOS[RIGHT_YEAR]).length, PIECES.length, 'every piece is in the house in \'16');
  assert.ok(ROOMS.every((r) => !roomRight(HOUSE_START, r)), 'Juno left no room right');
  assert.ok(ROOMS.every((r) => roomRight(PHOTOS[RIGHT_YEAR], r)));
  for (const piece of PIECES) assert.equal(HOUSE_START[ITEMS[piece].home], piece, `${piece} starts at its home`);
  // Hints: three levels each
  for (const h of HINT_PUZZLES) assert.equal(h.hints.length, 3, h.id);
  // The dawn
  assert.equal(skyName(0), 'DEEP NIGHT');
  assert.equal(skyName(1), 'DAWN');
  assert.ok(DAWN_MINUTES > info.minutes);
});

test('one player: the night starts at once; everyone spawns on the desk', () => {
  const { room, p } = setup(1);
  assert.ok(p.started);
  assert.equal(room.startedAt, 1000);
  for (const pl of room.players.values()) assert.ok(pl.position[1] > 7, 'on the desk top');
});

test('everyone starts on a free bit of the desk: clear of the zoetrope and the edge, and of each other', () => {
  const at = [...setup(6).room.players.values()].map((pl) => pl.position);
  for (const [x, , z] of at) assert.ok(x > -14.1 && x < -12.55 && z > -10.4 && z < -7.8, `${x}, ${z}`);
  for (let i = 0; i < 6; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(at[i][0] - at[j][0], at[i][2] - at[j][2]) > 0.7);
});

test('the elevator: the zoetrope order is kept for all; the code opens it; going down is Act 2', () => {
  const { p, go } = setup(2);
  no(go('p0', 'zoetrope', { order: ['f-a', 'f-a', null, null, null, null, null, null] }), 'bad-order');
  ok(go('p0', 'zoetrope', { order: ['f-d', 'f-g', null, null, null, null, null, null] }));
  assert.equal(p.zoetrope[1], 'f-g');
  no(go('p0', 'lift'), 'locked');
  no(go('p0', 'lift-code', { buttons: ['moon', 'shell', 'heart', 'star'] }), 'wrong-code');
  no(go('p0', 'lift-code', { buttons: ['shell'] }), 'bad-code');
  ok(go('p1', 'lift-code', { buttons: LIFT_CODE }));
  assert.equal(p.act, 1);
  ok(go('p1', 'lift', { to: 'bottom' }, 6000));
  assert.equal(p.lift.at, 'bottom');
  assert.equal(p.act, 2);
  no(go('p0', 'lift', { to: 'top' }, 6000 + LIFT_SECONDS * 1000 - 100), 'moving');
  ok(go('p0', 'lift', { to: 'top' }, 6000 + LIFT_SECONDS * 1000));
  no(go('p0', 'lift', { to: 'top' }, 20000), 'already-there');
});

test('the sugar press: the butterfly lump makes the train key; the others make sweets that don\'t fit', () => {
  const { p, go } = setup(1);
  no(go('p0', 'pour'), 'no-lump');
  ok(carry(go, 'p0', 'lump-coin', 'press'));
  ok(go('p0', 'pour', {}, 10000));
  no(go('p0', 'take', { item: 'lump-coin' }, 11000), 'setting');
  no(go('p0', 'open-press', {}, 10000 + 5000), 'still-setting');
  const r = ok(go('p0', 'open-press', {}, 10000 + SET_SECONDS * 1000));
  assert.equal(r.made, 'sugar-coin');
  assert.equal(p.items['lump-coin'], 'lump-1', 'the lump goes back');
  ok(go('p0', 'take', { item: 'sugar-coin' }, 40000));
  no(go('p0', 'put', { place: 'engine' }, 40000), 'wont-fit');
  ok(go('p0', 'put-back', {}, 40000));
  assert.equal(p.items['sugar-coin'], 'press-tray');
  ok(carry(go, 'p0', 'lump-butterfly', 'press', 41000));
  ok(go('p0', 'pour', {}, 41000));
  assert.equal(ok(go('p0', 'open-press', {}, 41000 + SET_SECONDS * 1000)).made, 'sugar-key');
  ok(carry(go, 'p0', 'sugar-key', 'engine', 70000));
  assert.equal(p.items['sugar-key'], 'engine');
  assert.ok(Object.keys(LUMPS).every((l) => p.items[l]?.startsWith('lump-')));
});

test('the run: flippers toggle; the test marble shows what a setting does', () => {
  const { room, p, go } = setup(1);
  skipTo(room, 'floor');
  ok(go('p0', 'flip', { n: 0 }));
  assert.equal(p.flips[0], true);
  no(go('p0', 'flip', { n: 4 }), 'bad-flipper');
  let r = ok(go('p0', 'test-run', {}, 10000));
  // R R L L: wave, then straight to the fourth flipper, left to the cup
  assert.deepEqual(r.bells, ['wave']);
  assert.equal(r.end, 'cup');
  no(go('p0', 'test-run', {}, 11000), 'rolling');
  ok(go('p0', 'flip', { n: 1 }, 12000));
  ok(go('p0', 'flip', { n: 3 }, 12000));
  r = ok(go('p0', 'test-run', {}, 20000));
  assert.deepEqual(r.bells, SONG);
  assert.equal(r.end, 'runs-end');
  assert.equal(p.testRun.n, 2);
});

test('the Night Mail: points, winding, and an empty test run that unwinds it', () => {
  const { room, p, go } = setup(1);
  skipTo(room, 'floor');
  p.items['sugar-key'] = 'engine';
  no(go('p0', 'test-train'), 'not-wound');
  for (let i = 0; i < 5; i++) ok(go('p0', 'wind'));
  let r = ok(go('p0', 'test-train', {}, 10000));
  assert.equal(r.stop, 'tunnel');
  assert.equal(p.turns, 0);
  no(go('p0', 'wind', {}, 11000), 'busy');
  ok(go('p0', 'points', { points: 'p1' }, 20000));
  ok(go('p0', 'points', { points: 'p2' }, 20000));
  assert.deepEqual(p.points, { p1: 'bridge', p2: 'cottage' });
  for (let i = 0; i < 4; i++) ok(go('p0', 'wind', {}, 20000));
  assert.equal(ok(go('p0', 'test-train', {}, 21000)).stop, 'short');
  for (let i = 0; i < 6; i++) ok(go('p0', 'wind', {}, 21000 + TRAIN_TEST_SECONDS * 1000));
  ok(go('p0', 'unwind', {}, 40000));
  assert.equal(p.turns, 0);
  for (let i = 0; i < 5; i++) ok(go('p0', 'wind', {}, 40000));
  assert.equal(ok(go('p0', 'test-train', {}, 41000)).stop, 'cottage');
});

test('Gull Cottage: furniture moves between spots; each room is right only as in summer \'16', () => {
  const { room, p, go } = setup(1);
  skipTo(room, 'floor');
  assert.deepEqual(houseRooms(p), { attic: false, bedroom: false, kitchen: false });
  no(carry(go, 'p0', 'trunk', 'attic-eaves'), 'place-full');
  ok(go('p0', 'put', { place: 'attic-window' }));
  ok(carry(go, 'p0', 'horse', 'attic-middle'));
  assert.equal(houseRooms(p).attic, true);
  // the bedroom: the bed's in the window spot the crib needs; move it out first
  ok(carry(go, 'p0', 'bed', 'bedroom-fire'));
  const r = ok(carry(go, 'p0', 'crib', 'bedroom-window'));
  assert.equal(r.right, true);
  ok(carry(go, 'p0', 'dresser', 'kitchen-range'));
  ok(carry(go, 'p0', 'table', 'kitchen-middle'));
  assert.deepEqual(houseRooms(p), { attic: true, bedroom: true, kitchen: true });
  // only furniture goes in the house
  ok(go('p0', 'take', { item: 'pip' }));
  no(go('p0', 'put', { place: 'kitchen-window' }), 'wrong-item');
});

test('the machine stops at the first thing not set, and plays for longer the further it gets', () => {
  const { room, p, go } = setup(1);
  skipTo(room, 'floor');
  let r = go('p0', 'cord', {}, 10000);
  no(r, 'stopped');
  assert.equal(r.stop, 'run');
  assert.ok(r.changed);
  no(go('p0', 'cord', {}, 11000), 'busy');
  const t0 = p.machine.seconds;
  p.flips = [...RIGHT_FLIPS];
  r = go('p0', 'cord', {}, 60000);
  assert.equal(r.stop, 'train'); // not wound
  assert.equal(p.machine.train.stop, 'still');
  assert.ok(p.machine.seconds > t0);
  p.points = { p1: 'bridge', p2: 'cottage' };
  p.turns = 5;
  assert.equal(runMachine(p).stop, 'gull');
  p.items.gull = 'perch';
  assert.equal(runMachine(p).stop, 'attic');
  r = go('p0', 'cord', {}, 120000);
  assert.equal(r.stop, 'attic');
  assert.equal(p.turns, 0, 'the train has to be wound again');
});

test('the whole machine opens the chest; then everyone in, with Pip, and it\'s over', () => {
  const { room, p, go } = setup(2);
  skipTo(room, 'set', 5000);
  no(go('p0', 'in-chest', { inside: true }, 9000), 'shut');
  const r = ok(go('p1', 'cord', {}, 10000));
  assert.ok(r.open);
  assert.equal(p.act, 3);
  assert.ok(p.chestOpen);
  const opened = 10000 + MACHINE_SECONDS * 1000;
  // Both in, but Pip's still being carried: not yet
  ok(go('p0', 'take', { item: 'pip' }, opened));
  ok(go('p0', 'in-chest', { inside: true }, opened + 100));
  ok(go('p1', 'in-chest', { inside: true }, opened + 200));
  assert.ok(!p.won, 'Pip is not in');
  ok(go('p1', 'in-chest', { inside: false }, opened + 300));
  ok(go('p0', 'put', { place: 'chest' }, opened + 350));
  assert.ok(!p.won, 'not everyone in');
  const last = ok(go('p1', 'in-chest', { inside: true }, opened + 400));
  assert.ok(last.won);
  assert.equal(room.escapedAt, opened + 400);
  no(go('p0', 'flip', { n: 0 }), 'finished');
});

test('a player who leaves drops what they carried; the last one outside leaving ends it', () => {
  const { room, p, go } = setup(2);
  skipTo(room, 'open', 5000);
  ok(go('p0', 'take', { item: 'crib' }, 6000));
  assert.equal(heldBy(p, 'p0'), 'crib');
  delete p.house['bedroom-window'];
  removePlayer(room, 'p0');
  assert.ok(Object.values(p.house).includes('crib'));
  ok(go('p1', 'take', { item: 'pip' }, 7000));
  ok(go('p1', 'put', { place: 'chest' }, 7000));
  addPlayer(room, 'p2', 'P2', undefined, undefined, 8000);
  ok(go('p1', 'in-chest', { inside: true }, 9000));
  assert.ok(!p.won);
  removePlayer(room, 'p2');
  assert.ok(p.won);
});

test('hints: Pip helps with what\'s open now; levels go up to three and are counted', () => {
  const { room, p, go } = setup(1);
  assert.deepEqual(availableHints(p), ['lift', 'key']);
  no(go('p0', 'hint', { puzzle: 'run' }), 'no-hint');
  ok(go('p0', 'hint', { puzzle: 'lift' }));
  ok(go('p0', 'hint', { puzzle: 'lift' }));
  ok(go('p0', 'hint', { puzzle: 'lift' }));
  ok(go('p0', 'hint', { puzzle: 'lift' }));
  assert.equal(p.hints.lift, 3);
  assert.equal(p.hintCount, 3);
  skipTo(room, 'floor');
  assert.ok(availableHints(p).includes('run'));
  assert.ok(availableHints(p).includes('cottage'));
  assert.ok(!availableHints(p).includes('chest'));
});

test('things set down anywhere stay where they were set', () => {
  const { p, go } = setup(1);
  go('p0', 'take', { item: 'lump-coin' });
  assert.equal(go('p0', 'put', { place: 'desk', at: [-13, 6.02, -7] }).ok, true);
  assert.deepEqual(p.dropped['lump-coin'], [-13, 6.02, -7]);
  go('p0', 'take', { item: 'lump-coin' });
  assert.equal(p.dropped['lump-coin'], undefined);
  // nonsense positions are ignored; far-off ones are kept in the room
  go('p0', 'put', { place: 'floor', at: ['x', 1, 2] });
  assert.equal(p.dropped['lump-coin'], undefined);
  go('p0', 'take', { item: 'lump-coin' });
  go('p0', 'put', { place: 'floor', at: [99, -5, -99] });
  assert.deepEqual(p.dropped['lump-coin'], [16.8, 0, -13.8]);
  // on a shelf, a roof, a toy: the same, and it can be picked up again
  go('p0', 'take', { item: 'lump-coin' });
  assert.equal(go('p0', 'put', { place: 'set', at: [-15, 7.2, 10] }).ok, true);
  assert.deepEqual(p.dropped['lump-coin'], [-15, 7.2, 10]);
  assert.equal(go('p0', 'take', { item: 'lump-coin' }).ok, true);
  assert.equal(go('p0', 'put', { place: 'set' }).reason, 'bad-place');
  assert.equal(p.items['lump-coin'], 'p:p0');
});

test('every sound builds: finite, not silent, within range', async () => {
  const { SOUNDS } = await import('../client/maps/small-hours/sounds.js');
  const SR = 8000;
  for (const [name, gen] of Object.entries(SOUNDS)) {
    assert.ok(name.startsWith('sh-'), name);
    const d = gen(SR);
    assert.ok(d.length > SR * 0.05, `${name} has length`);
    let peak = 0;
    for (const v of d) { assert.ok(Number.isFinite(v), `${name} is finite`); peak = Math.max(peak, Math.abs(v)); }
    assert.ok(peak > 0.05 && peak <= 1, `${name} peak ${peak}`);
  }
});
