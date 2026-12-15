import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, addPlayer, removePlayer, interact, MAX_PLAYERS } from '../client/rooms.js';
import {
  info, createPuzzle, availableHints, heldBy, filterOf, skipTo, caseCode, hatchCode, atelierCode, darkValves, stairAnswer,
  winchCode, wingFor, pairKey, pumped, clockMinutes, bloomAt, HOLD_TARGETS,
} from '../client/maps/nightbloom/rules.js';
import {
  COMPASS, ITEMS, WINGS, FILTERS, LAMPS, VALVE_PAINTS, VALVES, GAS_LOCK_SECONDS, PUMP_SECONDS, GLOW_LENGTH, QUEEN_PARTS,
  WINCH_SECONDS, HINTS, SIGNS, BLOOM, ACTS, WINCH_CARD_PAIRS,
} from '../client/maps/nightbloom/data.js';
import { mapById, MAP_IDS } from '../client/maps/index.js';

// A small repeatable random, so each test plays the same game
function seeded(seed = 7) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}
function setup(n = 2, t0 = 1000) {
  const room = createRoom('BLOOM', 'nightbloom', t0);
  room.puzzle = createPuzzle(seeded());
  for (let i = 0; i < n; i++) addPlayer(room, `p${i}`, `P${i}`, undefined, undefined, t0 + i);
  const go = (id, action, payload, now = 5000) => interact(room, id, action, payload, now);
  return { room, p: room.puzzle, go };
}
const ok = (r) => { assert.ok(r.ok, JSON.stringify(r)); return r; };
const no = (r, reason) => { assert.equal(r.ok, false, JSON.stringify(r)); assert.equal(r.reason, reason); };
const flip = (code) => String(code).split('').map((d) => String((Number(d) % 9) + 1)).join('');

test('map registry: Nightbloom is a glass map with flashlights for 2-8, difficulty 9, about 70 minutes', () => {
  assert.ok(MAP_IDS.includes('nightbloom'));
  assert.ok(MAP_IDS.indexOf('nightbloom') > MAP_IDS.indexOf('small-hours'));
  assert.equal(mapById('nightbloom').info.look, 'glass');
  assert.deepEqual([info.difficulty, info.minPlayers, info.maxPlayers, info.minutes, info.flashlights], [9, 2, 8, 70, true]);
  assert.ok(info.maxPlayers <= MAX_PLAYERS);
  assert.deepEqual(HOLD_TARGETS, ['pump-a', 'pump-b', 'brake', 'crank']);
});

test('every game draws its own answers, and they hang together', () => {
  const games = Array.from({ length: 40 }, (_, i) => createPuzzle(seeded(i + 1)));
  for (const p of games) {
    // the lamps: distinct catalog numbers, spots 1-9
    assert.equal(new Set(Object.values(p.lamps).map((l) => l.cat)).size, LAMPS.length);
    assert.ok(Object.values(p.lamps).every((l) => l.spots >= 1 && l.spots <= 9));
    assert.match(caseCode(p), /^[1-9]{4}$/);
    // the plates: three moths, two dragonflies, and red never reads the same as white
    assert.deepEqual(p.plates.map((x) => x.mark).filter(Boolean).sort(), ['dragonfly', 'dragonfly', 'moth', 'moth', 'moth']);
    assert.ok(p.plates.every((x) => x.red !== x.white));
    assert.match(hatchCode(p), /^[1-9]{3}$/);
    assert.match(atelierCode(p), /^[1-9]{2}$/);
    // the valves: at least two of each shade, so it can't be all-or-nothing
    const dark = darkValves(p).filter(Boolean).length;
    assert.equal(p.valves.paints.length, VALVES);
    assert.ok(dark >= 2 && dark <= 3);
    // the kiln: three different two-digit numbers
    assert.equal(new Set([p.kiln.gold, p.kiln.rose, p.kiln.sea]).size, 3);
    assert.ok([p.kiln.gold, p.kiln.rose, p.kiln.sea].every((n) => n >= 12 && n <= 98));
    // the light table: each sign at one point
    assert.deepEqual(Object.values(p.table).sort(), [...SIGNS].sort());
    assert.deepEqual(Object.keys(p.table), COMPASS);
    // the glow-worms: five different shells
    assert.equal(new Set(p.glow.order).size, GLOW_LENGTH);
    assert.deepEqual([...p.glow.shells].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    assert.deepEqual(p.glow.order, p.glow.spots.map((s) => p.glow.shells[s]), 'top down');
    assert.deepEqual(p.glow.spots, [...p.glow.spots].sort((a, b) => a - b));
    // the stair: four different parts, and not all the same shade's answer is guessable from one
    assert.equal(new Set(p.stair.parts).size, 4);
    assert.ok(p.stair.parts.every((k) => QUEEN_PARTS[k]));
    // the panes: three different pairs, never opposite, a crossing number for every pair
    assert.equal(Object.keys(p.panes.crossings).length, 28);
    assert.equal(new Set(p.panes.pairs.map(([a, b]) => pairKey(a, b))).size, 3);
    for (const [a, b] of p.panes.pairs) assert.notEqual(Math.abs(COMPASS.indexOf(a) - COMPASS.indexOf(b)), 4);
    assert.match(winchCode(p), /^[1-9]{3}$/);
  }
  // and they differ from game to game
  assert.ok(new Set(games.map(caseCode)).size > 30);
  assert.ok(new Set(games.map((p) => JSON.stringify(p.table))).size > 30);
  // the data
  assert.equal(WINGS.length, 8);
  assert.deepEqual(Object.keys(FILTERS), ['filter-red', 'filter-green', 'filter-blue', 'filter-violet']);
  assert.deepEqual(BLOOM.map((b) => b.from), [...BLOOM.map((b) => b.from)].sort((a, b) => a - b));
  assert.equal(Object.keys(ACTS).length, 4);
  assert.match(WINCH_CARD_PAIRS([['NE', 'W'], ['S', 'E']]), /NE with W, S with E/);
  for (const h of HINTS) assert.equal(h.hints.length, 3, h.id);
});

test('the Queen starts opening when the second keeper comes, and the clock runs three to one', () => {
  const room = createRoom('BLOOM', 'nightbloom', 1000);
  addPlayer(room, 'p0', 'A', undefined, undefined, 1000);
  assert.equal(room.puzzle.started, false);
  assert.equal(clockMinutes(room, 99999), 22 * 60 + 5);
  addPlayer(room, 'p1', 'B', undefined, undefined, 2000);
  assert.equal(room.puzzle.started, true);
  assert.equal(room.startedAt, 2000);
  assert.equal(clockMinutes(room, 2000 + 10 * 60000), 22 * 60 + 35);
  assert.equal(bloomAt(22 * 60 + 5).name, 'IN BUD');
  assert.equal(bloomAt(clockMinutes(room, 2000 + 40 * 60000)).name, 'IN FULL BLOOM');
  assert.equal(bloomAt(26 * 60).name, 'CLOSED');
  // everyone spawns in the palm house, around the Queen
  for (const pl of room.players.values()) assert.ok(Math.hypot(pl.position[0], pl.position[2]) < 5);
});

test('Act 1: the filter case, filters on flashlights, the hatch and the workshop door', () => {
  const { p, go } = setup();
  no(go('p0', 'take', { item: 'filter-red' }), 'cant-take');
  no(go('p0', 'case', { code: flip(caseCode(p)) }), 'wrong-code');
  no(go('p0', 'case', { code: '12' }), 'bad-code');
  ok(go('p0', 'case', { code: caseCode(p) }));
  no(go('p1', 'case', { code: caseCode(p) }), 'already-open');
  assert.equal(p.items['wing-1'], 'case');
  // a filter: take it, clip it on; the next one swaps it into your hands
  ok(go('p0', 'take', { item: 'filter-red' }));
  ok(go('p0', 'fit'));
  assert.equal(filterOf(p, 'p0'), 'filter-red');
  assert.equal(heldBy(p, 'p0'), null);
  ok(go('p0', 'take', { item: 'filter-green' }));
  const swap = ok(go('p0', 'fit'));
  assert.equal(swap.off, 'filter-red');
  assert.equal(filterOf(p, 'p0'), 'filter-green');
  assert.equal(heldBy(p, 'p0'), 'filter-red');
  no(go('p0', 'unfit'), 'hands-full');
  ok(go('p0', 'put-back'));
  assert.equal(p.items['filter-red'], 'case');
  ok(go('p0', 'unfit'));
  assert.equal(heldBy(p, 'p0'), 'filter-green');
  no(go('p0', 'take', { item: 'wing-1' }), 'hands-full');
  // a wing isn't a filter
  ok(go('p0', 'put-back'));
  ok(go('p0', 'take', { item: 'wing-1' }));
  no(go('p0', 'fit'), 'not-a-filter');
  // the plates: Anselm's numbers open the hatch, Ottilie's the workshop
  no(go('p1', 'hatch', { code: p.plates.filter((x) => x.mark === 'moth').map((x) => x.white).join('') }), 'wrong-code');
  ok(go('p1', 'hatch', { code: hatchCode(p) }));
  assert.equal(p.act, 2);
  assert.equal(p.items['wing-2'], 'hatch-step');
  no(go('p1', 'atelier', { code: p.plates.filter((x) => x.mark === 'dragonfly').map((x) => x.red).join('') }), 'wrong-code');
  ok(go('p1', 'atelier', { code: atelierCode(p) }));
});

test('Act 2: the gas goes on only for the valves that look dark to Anselm; a wrong try knocks and waits', () => {
  const { room, p, go } = setup();
  no(go('p0', 'valve', { n: 0 }), 'locked');
  skipTo(room, 'act2', 5000);
  const want = darkValves(p);
  // open the light ones instead
  want.forEach((d, i) => { if (!d) ok(go('p0', 'valve', { n: i })); });
  const knock = go('p0', 'gas', {}, 6000);
  no(knock, 'knock');
  assert.equal(knock.changed, true);
  no(go('p0', 'gas', {}, 6000 + GAS_LOCK_SECONDS * 1000 - 1000), 'resetting');
  want.forEach((d, i) => { if (!d) ok(go('p0', 'valve', { n: i })); if (d) ok(go('p0', 'valve', { n: i })); });
  ok(go('p0', 'gas', {}, 6000 + GAS_LOCK_SECONDS * 1000));
  assert.equal(p.gas, true);
  assert.equal(p.items['pump-handle'], 'pipe-cupboard');
  assert.equal(p.items['wing-3'], 'pipe-cupboard');
  no(go('p0', 'valve', { n: 0 }), 'already-on');
  // every paint is one shade or the other
  for (const k of Object.keys(VALVE_PAINTS)) assert.ok(['dark', 'light'].includes(VALVE_PAINTS[k].shade));
});

test('Act 2: the kiln wants the gold number, not the rose or the sea', () => {
  const { room, p, go } = setup();
  skipTo(room, 'act2', 5000);
  const rose = go('p0', 'kiln', { code: String(p.kiln.rose) });
  no(rose, 'wrong-code');
  assert.equal(rose.mix, 'rose');
  assert.equal(go('p0', 'kiln', { code: String(p.kiln.sea) }).mix, 'sea');
  ok(go('p0', 'kiln', { code: String(p.kiln.gold) }));
  assert.equal(p.items['filter-violet'], 'kiln-drawer');
  assert.equal(p.items['wing-4'], 'kiln-drawer');
});

test('Act 2: the pump needs its handle; one keeper pumps it up in 16 s, two in 8', () => {
  const { room, p, go } = setup(3);
  skipTo(room, 'act2', 5000);
  no(go('p0', 'hold-start', { target: 'pump-a' }), 'no-handle');
  p.gas = true; p.items['pump-handle'] = 'pipe-cupboard';
  ok(go('p0', 'take', { item: 'pump-handle' }));
  ok(go('p0', 'fit-handle'));
  assert.equal(p.items['pump-handle'], 'pump');
  // one: half, let go, then the rest
  ok(go('p0', 'hold-start', { target: 'pump-a' }, 10000));
  no(go('p0', 'pump-check', {}, 18000), 'keep-pumping');
  ok(go('p0', 'hold-end', { target: 'pump-a' }, 18000));
  assert.ok(Math.abs(pumped(p, 18000) - 8) < 0.01);
  ok(go('p1', 'hold-start', { target: 'pump-b' }, 20000));
  ok(go('p2', 'hold-start', { target: 'pump-a' }, 20000));
  no(go('p0', 'hold-start', { target: 'pump-a' }, 20000), 'someone-else');
  // two at once: 8 more seconds of pumping in 4
  ok(go('p1', 'pump-check', {}, 24000));
  assert.equal(p.pump.open, true);
  assert.deepEqual([p.holds['pump-a'], p.holds['pump-b']], [null, null]);
  no(go('p0', 'hold-start', { target: 'pump-a' }, 25000), 'already-open');
});

test('Act 2: the glow-worms: the true ones, waterfall down; a wrong shell starts again', () => {
  const { room, p, go } = setup();
  skipTo(room, 'act2', 5000);
  no(go('p0', 'shell', { n: p.glow.order[0] }), 'locked');
  p.pump.open = true;
  const [a, b] = p.glow.order;
  ok(go('p0', 'shell', { n: a }));
  const wrong = [1, 2, 3, 4, 5, 6, 7, 8, 9].find((n) => n !== b);
  const w = go('p1', 'shell', { n: wrong });
  no(w, 'wrong-shell');
  assert.equal(w.changed, true);
  assert.deepEqual(p.glow.pressed, []);
  for (const n of p.glow.order) ok(go('p1', 'shell', { n }));
  assert.equal(p.glow.drained, true);
  assert.equal(p.items['wing-5'], 'pool');
  assert.equal(p.items['wing-6'], 'pool');
});

test('Act 3: the stair takes the Queen as Anselm saw her; the winch lock takes the crossing numbers', () => {
  const { room, p, go } = setup();
  skipTo(room, 'act2', 5000);
  const answer = stairAnswer(p);
  assert.deepEqual(answer, p.stair.parts.map((k) => QUEEN_PARTS[k].shade));
  no(go('p0', 'stair', { shades: answer.map((s) => (s === 'light' ? 'dark' : 'light')) }), 'wrong-code');
  no(go('p0', 'stair', { shades: ['light'] }), 'bad-code');
  no(go('p0', 'winch-lock', { code: winchCode(p) }), 'locked');
  ok(go('p0', 'stair', { shades: answer }));
  assert.equal(p.act, 3);
  no(go('p0', 'winch-lock', { code: flip(winchCode(p)) }), 'wrong-code');
  ok(go('p0', 'winch-lock', { code: winchCode(p) }));
  assert.equal(p.items['wing-7'], 'winch-box');
});

test('the winch takes two different keepers holding for twenty seconds; it won\'t go up without its wings', () => {
  const { room, p, go } = setup(3);
  skipTo(room, 'act3', 5000);
  no(go('p0', 'hold-start', { target: 'brake' }), 'locked');
  p.panes.open = true;
  ok(go('p0', 'hold-start', { target: 'brake' }, 10000));
  no(go('p0', 'winch-check', {}, 40000), 'need-two');
  // one keeper can't hold both: taking the handle lets go of the brake
  ok(go('p0', 'hold-start', { target: 'crank' }, 10000));
  assert.equal(p.holds.brake, null);
  ok(go('p1', 'hold-start', { target: 'brake' }, 11000));
  no(go('p1', 'winch-check', {}, 11000 + WINCH_SECONDS * 1000 - 2000), 'keep-winding');
  const down = ok(go('p1', 'winch-check', {}, 11000 + WINCH_SECONDS * 1000));
  assert.equal(down.at, 'down');
  assert.equal(p.act, 4);
  assert.equal(p.items['wing-8'], 'crown');
  assert.deepEqual([p.holds.brake, p.holds.crank], [null, null]);
  ok(go('p0', 'hold-start', { target: 'crank' }, 40000));
  ok(go('p2', 'hold-start', { target: 'brake' }, 40000));
  no(go('p2', 'winch-check', {}, 40000 + WINCH_SECONDS * 1000), 'empty-frame');
});

test('the finale: wings by the light table\'s map, swapped till right, lit, then wound up: the end', () => {
  const { room, p, go } = setup();
  skipTo(room, 'down', 5000);
  // put the wings in, every one a place round from where it belongs
  const homes = Object.fromEntries(COMPASS.map((pt) => [pt, wingFor(p, pt)]));
  no(go('p0', 'light'), 'no-wings');
  for (const [i, pt] of COMPASS.entries()) {
    const wing = homes[COMPASS[(i + 1) % 8]];
    ok(go('p0', 'take', { item: wing }));
    const r = ok(go('p0', 'slot', { point: pt }));
    if (i === 7) { assert.equal(r.full, true); assert.equal(r.right, 0); }
  }
  assert.equal(p.lantern.set, false);
  no(go('p0', 'slot', { point: 'N' }), 'wrong-item');
  // take them out and set them right
  for (const pt of COMPASS) { ok(go('p0', 'take', { item: p.lantern.slots[pt] })); ok(go('p0', 'put-back')); }
  assert.ok(COMPASS.every((pt) => p.lantern.slots[pt] === null));
  for (const pt of COMPASS) { ok(go('p1', 'take', { item: homes[pt] })); const r = ok(go('p1', 'slot', { point: pt })); if (pt === 'NW') assert.equal(r.set, true); }
  no(go('p0', 'take', { item: homes.N }), 'cant-take');
  // gas off: it won't light
  p.gas = false;
  no(go('p0', 'light'), 'no-gas');
  p.gas = true;
  ok(go('p0', 'light', {}, 6000));
  no(go('p0', 'light', {}, 6000), 'already-lit');
  // wind it up
  ok(go('p0', 'hold-start', { target: 'brake' }, 7000));
  ok(go('p1', 'hold-start', { target: 'crank' }, 7000));
  const up = ok(go('p1', 'winch-check', {}, 7000 + WINCH_SECONDS * 1000));
  assert.equal(up.won, true);
  assert.equal(p.won, true);
  assert.equal(room.escapedAt, 7000 + WINCH_SECONDS * 1000);
  no(go('p0', 'take', { item: 'filter-red' }), 'finished');
});

test('a keeper who leaves drops what they carry and lets go of what they hold', () => {
  const { room, p, go } = setup(3);
  skipTo(room, 'act3', 5000);
  p.panes.open = true;
  ok(go('p0', 'take', { item: 'filter-red' }));
  ok(go('p0', 'fit'));
  ok(go('p0', 'take', { item: 'wing-5' }));
  ok(go('p0', 'hold-start', { target: 'brake' }));
  removePlayer(room, 'p0');
  assert.equal(p.items['filter-red'], 'case');
  assert.equal(p.items['wing-5'], 'pool');
  assert.equal(p.holds.brake, null);
});

test('things can be put down on the floor for someone else', () => {
  const { room, p, go } = setup();
  skipTo(room, 'act2', 5000);
  ok(go('p0', 'take', { item: 'filter-blue' }));
  no(go('p0', 'drop', { at: ['x', 0, 0] }), 'bad-place');
  ok(go('p0', 'drop', { at: [3, 0, 99] }));
  assert.deepEqual(p.dropped['filter-blue'], [3, 0, 30]);
  ok(go('p1', 'take', { item: 'filter-blue' }));
  assert.equal(p.dropped['filter-blue'], undefined);
  assert.equal(heldBy(p, 'p1'), 'filter-blue');
});

test('the moth book: hints for what\'s open, three each, counted once per level', () => {
  const { room, p, go } = setup();
  assert.deepEqual(availableHints(p), ['lamps', 'plates']);
  no(go('p0', 'hint', { puzzle: 'gas' }), 'no-hint');
  for (let i = 1; i <= 3; i++) assert.equal(ok(go('p0', 'hint', { puzzle: 'lamps' })).level, i);
  assert.equal(ok(go('p1', 'hint', { puzzle: 'lamps' })).level, 3);
  assert.equal(p.hintCount, 3);
  skipTo(room, 'act2', 5000);
  assert.ok(availableHints(p).includes('gas') && availableHints(p).includes('kiln') && availableHints(p).includes('stair'));
  skipTo(room, 'set', 5000);
  assert.deepEqual(availableHints(p), ['winch', 'light']);
  for (const id of Object.keys(ITEMS)) assert.ok(ITEMS[id].name, id);
});

test('a whole game with two keepers, start to finish, by the rules alone', () => {
  const { room, p, go } = setup(2);
  let t = 10000;
  const at = (s) => (t += s * 1000);
  ok(go('p0', 'case', { code: caseCode(p) }, at(60)));
  ok(go('p1', 'hatch', { code: hatchCode(p) }, at(60)));
  ok(go('p0', 'atelier', { code: atelierCode(p) }, at(10)));
  // the cellar
  darkValves(p).forEach((d, i) => { if (d) ok(go('p1', 'valve', { n: i }, at(2))); });
  ok(go('p1', 'gas', {}, at(2)));
  // the kiln
  ok(go('p0', 'kiln', { code: String(p.kiln.gold) }, at(60)));
  // the pump, alone
  ok(go('p1', 'take', { item: 'pump-handle' }, at(30)));
  ok(go('p1', 'fit-handle', {}, at(30)));
  ok(go('p1', 'hold-start', { target: 'pump-a' }, at(1)));
  ok(go('p1', 'pump-check', {}, at(PUMP_SECONDS)));
  // the grotto
  for (const n of p.glow.order) ok(go('p0', 'shell', { n }, at(3)));
  // the stair and the panes
  ok(go('p0', 'stair', { shades: stairAnswer(p) }, at(60)));
  ok(go('p1', 'winch-lock', { code: winchCode(p) }, at(120)));
  // down
  ok(go('p0', 'hold-start', { target: 'brake' }, at(10)));
  ok(go('p1', 'hold-start', { target: 'crank' }, at(0)));
  ok(go('p1', 'winch-check', {}, at(WINCH_SECONDS)));
  // gather the wings and set them
  for (const pt of COMPASS) {
    const wing = wingFor(p, pt);
    ok(go('p0', 'take', { item: wing }, at(5)));
    ok(go('p0', 'slot', { point: pt }, at(2)));
  }
  assert.equal(p.lantern.set, true);
  ok(go('p1', 'light', {}, at(5)));
  ok(go('p0', 'hold-start', { target: 'brake' }, at(5)));
  ok(go('p1', 'hold-start', { target: 'crank' }, at(0)));
  assert.equal(ok(go('p1', 'winch-check', {}, at(WINCH_SECONDS))).won, true);
  assert.equal(bloomAt(clockMinutes(room, t)).name, 'IN BUD', 'played at test speed, the Queen has barely begun');
});
