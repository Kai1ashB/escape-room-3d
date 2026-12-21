import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, addPlayer, movePlayer, interact, roomFull, removePlayer } from '../client/rooms.js';
import {
  info, availableHints, skipTo, heldBy, bagCells, binGrids, allPacked, doorsDone, readyForPushback, cruiseLeft, cartZ, SOLUTION,
} from '../client/maps/tray-tables-up/rules.js';
import {
  SEATS, seatAt, across, rowZ, roomAt, CHILLER, BOILER, PA_HANDSET, DOORS, DOOR_IDS, LAV_DOOR, NAPKINS, PILE, PILE_AT, binAt,
  PACK_BINS, BIN_ROWS, BIN_COLS, BAGS, BAG_IDS, turned, CART_STOPS, SALE_STOP, MEALS, MEAL_FOR, DINERS, REFUSALS, CATALOG,
  SALE_ITEMS, RATE, PAID, CHANGE_USD, TILL, TILL_VALUE, MAE, KIDS, PUFFIN_BIN, PA_CHOICES, BIRTHDAY_SEAT, FAULTS, FAULT_IDS,
  faultAt, HINTS, NOTEBOOK_PAGES, BUMPS_MS, ITEMS, TRAYS, AISLE, FWD_BULK, AFT_BULK, LAV,
} from '../client/maps/tray-tables-up/data.js';
import { mapById, MAP_IDS } from '../client/maps/index.js';

const MIN = 60000;
const IDS = ['a', 'b', 'c', 'd', 'e', 'f'];
function setup(n = 2, t0 = 1000) {
  const room = createRoom('TRAYUP', 'tray-tables-up', t0);
  IDS.slice(0, n).forEach((id, i) => addPlayer(room, id, id.toUpperCase(), undefined, undefined, t0 + i));
  const now = t0 + 2 * MIN;
  const go = (id, action, payload, at = now) => interact(room, id, action, payload, at);
  // stand somewhere: feet [x, 0, z]
  const at = (id, [x, , z]) => movePlayer(room, id, [x, 1.6, z], 0, false);
  const atSeat = (id, seat) => at(id, [0, 0, SEATS[seat].at[2]]);
  return { room, p: room.puzzle, go, at, atSeat, now };
}
const aisle = (z) => [0, 0, z];

test('the map is listed with its info', () => {
  assert.ok(MAP_IDS.includes('tray-tables-up'));
  assert.equal(mapById('tray-tables-up').info, info);
  assert.equal(info.look, 'crew');
  assert.deepEqual([info.minPlayers, info.maxPlayers, info.difficulty, info.minutes], [2, 6, 6.5, 50]);
});

test('2 to 6: the clock starts with the second crew member; the crew splits between the galleys', () => {
  const room = createRoom('TRAYUP', 'tray-tables-up', 0);
  addPlayer(room, 'a', 'A', undefined, undefined, 10);
  assert.equal(room.puzzle.started, false);
  addPlayer(room, 'b', 'B', undefined, undefined, 20);
  assert.equal(room.startedAt, 20);
  for (const id of IDS.slice(2)) addPlayer(room, id, id);
  assert.ok(roomFull(room));
  const where = [...room.players.values()].map((pl) => roomAt(pl.position));
  assert.deepEqual(where, ['fwd', 'aft', 'fwd', 'aft', 'fwd', 'aft']);
  const spots = new Set([...room.players.values()].map((pl) => pl.position.join()));
  assert.equal(spots.size, 6);
  // nobody spawns inside the parked cart, the lavatory or a seat block
  for (const pl of room.players.values()) {
    const [x, , z] = pl.position;
    assert.ok(!(Math.abs(x) < 0.26 + 0.3 && Math.abs(z - CART_STOPS[0].z) < 0.42 + 0.3), 'not in the cart');
    assert.ok(!(x > LAV.x0 - 0.3 && z > LAV.z0 - 0.3), 'not in the lavatory');
    assert.ok(Math.abs(x) < 2.05 - 0.3);
    assert.ok(z < FWD_BULK - 0.3 || z > AFT_BULK + 0.3);
  }
});

test('the seats: 120, rows ahead are toward the nose, across swaps A/F B/E C/D', () => {
  assert.equal(Object.keys(SEATS).length, 120);
  assert.ok(rowZ(1) < rowZ(2));
  assert.equal(across('11E'), '11B');
  assert.equal(across('4A'), '4F');
  assert.equal(across('7C'), '7D');
  assert.ok(rowZ(1) > FWD_BULK && rowZ(20) < AFT_BULK);
  assert.equal(roomAt(CHILLER), 'fwd');
  assert.equal(roomAt(BOILER), 'fwd');
  assert.equal(roomAt(PA_HANDSET), 'fwd');
  assert.equal(roomAt(LAV_DOOR), 'aft');
  assert.equal(roomAt(NAPKINS), 'aft');
  assert.equal(roomAt(DOORS.L1), 'fwd');
  assert.equal(roomAt(DOORS.R2), 'aft');
  assert.ok(PILE.z0 < rowZ(7) && PILE.z1 > rowZ(8));
});

test('the bags fill the three bins exactly, and the solution packs', () => {
  const cells = BAG_IDS.reduce((n, b) => n + BAGS[b].cells.length, 0);
  assert.equal(cells, PACK_BINS.length * BIN_ROWS * BIN_COLS);
  assert.deepEqual(turned([[0, 0], [0, 1], [0, 2]], 1), [[0, 0], [1, 0], [2, 0]]);
  assert.equal(bagCells('guitar', 0, 0, 1), null); // standing on end it's too tall
  const p = { bags: { ...SOLUTION } };
  assert.ok(allPacked(p));
  const g = binGrids(p);
  for (const b of PACK_BINS) for (const row of g[b]) for (const cell of row) assert.ok(cell);
});

test('a solver finds the packing, and every packing has the guitar alone in a row', () => {
  // place bags one at a time in the first free cell of the bins (exact cover)
  const ids = [...BAG_IDS];
  const grids = PACK_BINS.map(() => Array.from({ length: BIN_ROWS }, () => Array(BIN_COLS).fill(null)));
  const solutions = [];
  function firstFree() {
    for (let b = 0; b < grids.length; b++) for (let r = 0; r < BIN_ROWS; r++) for (let c = 0; c < BIN_COLS; c++) if (!grids[b][r][c]) return [b, r, c];
    return null;
  }
  const used = new Set();
  function solve() {
    const free = firstFree();
    if (!free) { solutions.push(grids.map((g) => g.map((row) => [...row]))); return; }
    const [b, r, c] = free;
    const tried = new Set();
    for (const bag of ids) {
      if (used.has(bag)) continue;
      const shape = JSON.stringify(BAGS[bag].cells) + BAGS[bag].name;
      if (tried.has(shape)) continue; // identical bags: one is enough
      tried.add(shape);
      const seen = new Set();
      for (let rot = 0; rot < 4; rot++) {
        const t = turned(BAGS[bag].cells, rot);
        const key = JSON.stringify([...t].sort());
        if (seen.has(key)) continue; // a turn that looks the same
        seen.add(key);
        const [ar, ac] = t.find(([x, y]) => x === Math.min(...t.map(([q]) => q)) && y === Math.min(...t.filter(([q]) => q === Math.min(...t.map(([w]) => w))).map(([, w]) => w)));
        const cells = t.map(([x, y]) => [x - ar + r, y - ac + c]);
        if (!cells.every(([x, y]) => x >= 0 && x < BIN_ROWS && y >= 0 && y < BIN_COLS && !grids[b][x][y])) continue;
        for (const [x, y] of cells) grids[b][x][y] = bag;
        used.add(bag);
        solve();
        used.delete(bag);
        for (const [x, y] of cells) grids[b][x][y] = null;
      }
    }
  }
  solve();
  assert.ok(solutions.length > 0);
  for (const s of solutions) {
    const bin = s.find((g) => g.some((row) => row.includes('guitar')));
    assert.ok(bin.some((row) => row.every((x) => x === 'guitar')));
    // the two square cases always share a bin
    assert.ok(s.some((g) => g.flat().includes('case1') && g.flat().includes('case2')));
  }
});

test('the bins: pack from the pile, overlaps refused, shut when the last bag is in', () => {
  const { p, go, at } = setup();
  at('a', aisle(PILE.z0 - 0.6));
  assert.equal(go('a', 'pack', { bag: 'guitar', bin: '7L', r: 0, c: 0, rot: 1 }).reason, 'doesnt-fit');
  assert.ok(go('a', 'pack', { bag: 'guitar', bin: '7L', r: 0, c: 0 }).ok);
  assert.equal(go('a', 'pack', { bag: 'duffel1', bin: '7L', r: 0, c: 1 }).reason, 'overlaps');
  assert.ok(go('a', 'unpack', { bag: 'guitar' }).ok);
  at('a', aisle(-11));
  assert.equal(go('a', 'pack', { bag: 'guitar', bin: '7L', r: 0, c: 0 }).reason, 'too-far');
  at('b', aisle(PILE.z1 + 0.6)); // from the back too
  let last;
  for (const [bag, s] of Object.entries(SOLUTION)) last = go('b', 'pack', { bag, ...s });
  assert.ok(last.shut);
  assert.ok(p.binsShut);
  assert.equal(go('b', 'unpack', { bag: 'guitar' }).reason, 'shut');
});

test('doors: armed by one, checked by a different one', () => {
  const { p, go, at } = setup();
  at('a', [-1.5, 0, DOORS.L1[2]]);
  assert.ok(go('a', 'door', { door: 'L1' }).ok);
  assert.equal(go('a', 'check', { door: 'L1' }).reason, 'own-door');
  at('b', [-1.5, 0, DOORS.L1[2]]);
  assert.ok(go('b', 'check', { door: 'L1' }).ok);
  assert.equal(go('b', 'check', { door: 'R1' }).reason, 'too-far');
  at('b', [1.5, 0, DOORS.R1[2]]);
  assert.equal(go('b', 'check', { door: 'R1' }).reason, 'not-armed');
  assert.ok(p.doors.L1.checked);
});

test('pushback needs the bins shut, the cake in the chiller and all four doors cross-checked', () => {
  const { p, go, at, now } = setup();
  for (const d of DOOR_IDS) {
    at('a', [Math.sign(DOORS[d][0]) * 1.5, 0, DOORS[d][2]]);
    at('b', [Math.sign(DOORS[d][0]) * 1.5, 0, DOORS[d][2]]);
    go('a', 'door', { door: d });
    go('b', 'check', { door: d });
  }
  assert.ok(doorsDone(p));
  assert.equal(p.phase, 'boarding');
  at('a', aisle(PILE.z0 - 0.6));
  for (const [bag, s] of Object.entries(SOLUTION)) go('a', 'pack', { bag, ...s });
  assert.equal(p.phase, 'boarding');
  assert.ok(go('a', 'take', { item: 'cake' }).ok);
  assert.equal(go('a', 'stow', {}).reason, 'too-far');
  assert.equal(go('a', 'take', { item: 'tray1' }).reason, 'hands-full');
  at('a', [CHILLER[0] + 0.3, 0, CHILLER[2] + 1.4]);
  const r = go('a', 'stow', {}, now + 1000);
  assert.ok(r.ok);
  assert.equal(r.phase, 'takeoff');
  assert.equal(p.phase, 'cruise');
  assert.equal(p.takeoffAt, now + 1000);
  assert.ok(!doorsDone(p)); // checked again at the gate
  assert.equal(go('a', 'door', { door: 'L1' }).reason, 'in-flight');
});

test('meals: only during cruise; a wrong tray is a fuss with a reason; every diner has exactly one tray', () => {
  // the logic puzzle itself: each diner can eat exactly one tray (refusals cover the rest)
  for (const seat of Object.keys(MEAL_FOR)) {
    const ok = Object.keys(MEALS).filter((t) => !REFUSALS[seat][t]).map(Number);
    assert.deepEqual(ok, [MEAL_FOR[seat]], seat);
  }
  const { p, go, at, atSeat, room, now } = setup();
  at('a', [CHILLER[0] + 0.3, 0, CHILLER[2] + 1.4]);
  assert.equal(go('a', 'take', { item: 'tray6' }).reason, 'belts-on');
  skipTo(room, 'cruise', now);
  assert.ok(go('a', 'take', { item: 'tray6' }).ok);
  atSeat('a', '9D');
  const r = go('a', 'serve', { seat: '9D' });
  assert.equal(r.reason, 'refused');
  assert.equal(p.fusses, 1);
  assert.equal(go('a', 'serve', { seat: '9B' }).reason, 'not-mine');
  assert.equal(go('a', 'serve', { seat: '4A' }).reason, 'too-far');
  atSeat('a', '4A');
  assert.ok(go('a', 'serve', { seat: '4A' }).served);
  assert.equal(heldBy(p, 'a'), null);
  assert.equal(p.served['4A'], 'tray6');
});

test('duty-free: cart up to row 15, the right two things, $10 in crowns', () => {
  const { p, go, at, room, now } = setup();
  skipTo(room, 'served', now);
  at('a', aisle(cartZ(p) + 0.8));
  assert.equal(go('a', 'cart', {}).reason, 'brake-on');
  assert.ok(go('a', 'brake', {}).ok);
  // a crewmate in the way
  at('b', aisle(cartZ(p) - 1.0));
  assert.equal(go('a', 'cart', {}).reason, 'someone-in-way');
  at('b', aisle(-11));
  while (p.cart !== SALE_STOP) {
    assert.ok(go('a', 'cart', {}).ok);
    at('a', aisle(cartZ(p) + 0.8));
  }
  assert.equal(CART_STOPS[p.cart].id, 15);
  assert.equal(go('a', 'sell', { items: ['lagoon', 'plane'], change: { c10: 2 } }).reason, 'wrong-items');
  assert.equal(go('a', 'sell', { items: ['midnight', 'plane'], change: { c20: 1, c10: 1 } }).reason, 'wrong-change');
  assert.equal(go('a', 'sell', { items: ['midnight', 'plane'], change: { c20: 2 } }).reason, 'not-in-till');
  assert.equal(p.fusses, 2);
  // the arithmetic: $35 bought, $45 paid
  const usd = (id) => CATALOG.find((c) => c.id === id).usd;
  assert.equal(SALE_ITEMS.reduce((s, i) => s + usd(i), 0), 35);
  assert.equal(PAID.usd + PAID.crowns / RATE - 35, CHANGE_USD);
  const r = go('a', 'sell', { items: ['plane', 'midnight'], change: { b5: 1, c10: 2 } }, now);
  assert.ok(r.sold);
  assert.equal(p.bumps, now + BUMPS_MS);
  assert.equal(go('a', 'sell', { items: ['plane', 'midnight'], change: { c20: 1 } }).reason, 'already-sold');
});

test('the bumps: cart home with the brake on and the boiler off, or coffee on 14A', () => {
  for (const safe of [true, false]) {
    const { p, go, at, room, now } = setup();
    skipTo(room, 'served', now);
    p.sale = true; p.bumps = now + BUMPS_MS; p.cart = SALE_STOP; p.brake = false;
    if (safe) {
      at('a', aisle(cartZ(p) - 0.8));
      while (p.cart > 0) { assert.ok(go('a', 'cart', {}).ok); at('a', aisle(cartZ(p) - 0.8)); }
      assert.ok(go('a', 'brake', {}).ok);
      at('b', [BOILER[0], 0, BOILER[2] + 1.3]);
      assert.equal(go('b', 'boiler', {}).boiler, false);
    }
    assert.equal(p.bumpsResult, null);
    const r = go('a', 'tick', {}, now + BUMPS_MS + 10);
    assert.equal(r.bumped, safe ? 'smooth' : 'spill');
    assert.equal(p.fusses, safe ? 0 : 1);
    if (!safe) {
      assert.ok(cruiseLeft(p).includes('napkins for 14A'));
      at('b', [NAPKINS[0] + 0.5, 0, NAPKINS[2] - 0.6]);
      assert.ok(go('b', 'take', { item: 'napkins' }).ok);
      at('b', aisle(SEATS['14A'].at[2]));
      assert.ok(go('b', 'serve', { seat: '14A' }).napkins);
    }
  }
});

test('pass the puffin: the kids\' directions lead to bin 9L; wrong bins are fusses', () => {
  // the chain, from the kids' words
  const seat = (s) => SEATS[s];
  assert.equal(`${seat('8E').row + 3}E`, '11E'); // straight back three rows
  assert.equal(across('11E'), '11B');
  assert.equal(`${seat('11B').row - 2}A`, '9A'); // the window two rows ahead
  assert.equal(PUFFIN_BIN, '9L');
  assert.ok(KIDS['5C'] && KIDS['8E'] && KIDS['11E'] && KIDS['11B'] && KIDS['9A']);
  assert.equal(MAE, '5C');
  const { p, go, at, room, now } = setup();
  skipTo(room, 'cruise', now);
  at('a', aisle(rowZ(10)));
  assert.equal(go('a', 'bin', { bin: '10R' }).reason, 'just-coats');
  assert.equal(go('a', 'bin', { bin: '10R' }).reason, 'just-coats');
  assert.equal(p.fusses, 1);
  assert.equal(go('a', 'take', { item: 'puffin' }).reason, 'cant-take');
  assert.ok(go('a', 'bin', { bin: '9L' }).found);
  assert.ok(go('a', 'take', { item: 'puffin' }).ok);
  assert.equal(go('a', 'serve', { seat: '9A' }).reason, 'not-mine');
  at('a', aisle(rowZ(5)));
  assert.ok(go('a', 'serve', { seat: '5C' }).puffin);
  assert.ok(p.puffinBack);
});

test('the lavatory: lift the sign, then slide; the kit is inside', () => {
  const { p, go, at } = setup();
  at('b', [LAV_DOOR[0], 0, LAV_DOOR[2] - 0.8]);
  assert.ok(go('b', 'lav', { step: 'knock' }).knock);
  assert.equal(go('b', 'take', { item: 'kit' }).reason, 'locked');
  assert.equal(go('b', 'lav', { step: 'slide' }).reason, 'sign-down');
  assert.ok(go('b', 'lav', { step: 'lift' }).lifted);
  assert.ok(go('b', 'lav', { step: 'slide' }).open);
  assert.ok(p.lav.open);
  assert.ok(go('b', 'take', { item: 'kit' }).ok);
});

test('the birthday: candle, the PA for the right Arthur, then the cake to 12F', () => {
  const { p, go, at, atSeat, room, now } = setup();
  skipTo(room, 'cruise', now);
  p.lav.open = true;
  p.items.kit = 'p:a';
  at('a', aisle(-11));
  assert.equal(go('a', 'pa', { seat: '12F' }).reason, 'no-candle');
  at('a', [CHILLER[0] + 0.3, 0, CHILLER[2] + 1.4]);
  assert.ok(go('a', 'decorate', {}).lit);
  assert.ok(go('a', 'take', { item: 'cake' }).ok);
  atSeat('a', '12F');
  assert.equal(go('a', 'serve', { seat: '12F' }).reason, 'pa-first');
  at('a', [PA_HANDSET[0] - 0.6, 0, PA_HANDSET[2]]);
  assert.equal(go('a', 'pa', { seat: '16C' }).reason, 'wrong-arthur');
  assert.equal(p.fusses, 1);
  assert.ok(go('a', 'pa', { seat: '12F' }).pa);
  atSeat('a', '16C');
  assert.equal(go('a', 'serve', { seat: '16C' }).reason, 'not-mine');
  atSeat('a', '12F');
  assert.ok(go('a', 'serve', { seat: '12F' }).birthday);
  assert.deepEqual(PA_CHOICES.map((c) => c.seat).filter((s) => s === BIRTHDAY_SEAT), ['12F']);
});

test('descent when everyone is looked after; landing after the cabin check; doors disarmed to win', () => {
  const { p, go, at, room, now } = setup();
  skipTo(room, 'sold', now);
  assert.deepEqual(cruiseLeft(p), ['Mae\'s puffin', 'the birthday']);
  skipTo(room, 'descent', now);
  assert.equal(p.phase, 'descent');
  assert.deepEqual(availableHints(p), ['check']);
  for (const f of FAULT_IDS) {
    const [x, , z] = faultAt(f);
    at('a', aisle(z));
    assert.ok(Math.hypot(x, 0) <= 2.6);
    assert.ok(go('a', 'fix', { fault: f }, now + 1000).ok);
  }
  assert.equal(p.phase, 'landed');
  for (const d of DOOR_IDS) {
    at('a', [Math.sign(DOORS[d][0]) * 1.5, 0, DOORS[d][2]]);
    at('b', [Math.sign(DOORS[d][0]) * 1.5, 0, DOORS[d][2]]);
    assert.ok(go('b', 'door', { door: d }, now + 2000).ok);
    assert.equal(go('b', 'check', { door: d }, now + 2000).reason, 'own-door');
    go('a', 'check', { door: d }, now + 2000);
  }
  assert.ok(p.won);
  assert.equal(room.escapedAt, now + 2000);
});

test('hints open as jobs come up', () => {
  const { p, go, room, now } = setup();
  assert.deepEqual(availableHints(p), ['bins', 'cake', 'doors', 'lav']);
  assert.equal(go('a', 'hint', { puzzle: 'meals' }).reason, 'no-hint');
  assert.equal(go('a', 'hint', { puzzle: 'bins' }).level, 1);
  skipTo(room, 'cruise', now);
  assert.ok(availableHints(p).includes('meals'));
  assert.ok(availableHints(p).includes('birthday'));
  for (const h of HINTS) assert.equal(h.hints.length, 3);
  assert.ok(NOTEBOOK_PAGES.length >= 5);
});

test('leaving: things drop in the aisle, a door they armed can be checked by anyone', () => {
  const { p, go, at, room } = setup(3);
  at('a', [-1.5, 0, DOORS.L1[2]]);
  go('a', 'door', { door: 'L1' });
  at('a', aisle(PILE.z0 - 0.6));
  go('a', 'take', { item: 'cake' });
  removePlayer(room, 'a');
  assert.equal(p.items.cake, 'ground');
  assert.ok(Math.abs(p.ground.cake[0]) < AISLE);
  at('c', [-1.5, 0, DOORS.L1[2]]);
  assert.ok(go('c', 'check', { door: 'L1' }).ok);
});

test('a whole flight with two crew, by real actions only', () => {
  const { p, go, at, atSeat, room } = setup(2);
  let t = 10 * MIN;
  const g = (id, a, pl) => { const r = go(id, a, pl, (t += 1000)); return r; };
  const ok = (id, a, pl) => { const r = g(id, a, pl); assert.ok(r.ok, `${id} ${a} ${JSON.stringify(pl)}: ${r.reason}`); return r; };
  const chiller = (id) => at(id, [CHILLER[0] + 0.3, 0, CHILLER[2] + 1.4]);
  const door = (id, d) => at(id, [Math.sign(DOORS[d][0]) * 1.5, 0, DOORS[d][2]]);
  // a forward, b aft: arm your own end
  door('a', 'L1'); ok('a', 'door', { door: 'L1' }); door('a', 'R1'); ok('a', 'door', { door: 'R1' });
  door('b', 'L2'); ok('b', 'door', { door: 'L2' }); door('b', 'R2'); ok('b', 'door', { door: 'R2' });
  // pack from both sides
  at('a', aisle(PILE.z0 - 0.6)); at('b', aisle(PILE.z1 + 0.6));
  const entries = Object.entries(SOLUTION);
  entries.forEach(([bag, s], i) => ok(i % 2 ? 'b' : 'a', 'pack', { bag, ...s }));
  ok('a', 'take', { item: 'cake' });
  // swap ends and check each other's doors
  door('a', 'L2'); ok('a', 'check', { door: 'L2' }); door('a', 'R2'); ok('a', 'check', { door: 'R2' });
  door('b', 'L1'); ok('b', 'check', { door: 'L1' }); door('b', 'R1'); ok('b', 'check', { door: 'R1' });
  assert.equal(p.phase, 'boarding');
  assert.equal(g('a', 'stow', {}).reason, 'too-far'); // a is aft with the cake
  chiller('a'); // walks forward with it
  assert.equal(ok('a', 'stow', {}).phase, 'takeoff');
  // meals
  for (const [seat, tray] of Object.entries(MEAL_FOR)) {
    chiller('a'); ok('a', 'take', { item: `tray${tray}` });
    atSeat('a', seat); ok('a', 'serve', { seat });
  }
  // the lavatory and the kit, the puffin
  at('b', [LAV_DOOR[0], 0, LAV_DOOR[2] - 0.8]);
  ok('b', 'lav', { step: 'knock' }); ok('b', 'lav', { step: 'lift' }); ok('b', 'lav', { step: 'slide' });
  ok('b', 'take', { item: 'kit' });
  chiller('b'); ok('b', 'decorate', {});
  at('b', aisle(rowZ(9))); ok('b', 'bin', { bin: '9L' }); ok('b', 'take', { item: 'puffin' });
  atSeat('b', '5C'); ok('b', 'serve', { seat: '5C' });
  // duty-free: a pushes the cart up from the back galley
  at('b', aisle(-11)); at('a', aisle(CART_STOPS[0].z + 0.8));
  ok('a', 'brake', {});
  while (p.cart !== SALE_STOP) { ok('a', 'cart', {}); at('a', aisle(cartZ(p) + 0.8)); }
  ok('a', 'sell', { items: ['midnight', 'plane'], change: { c20: 1, c10: 1, c5: 2 } });
  // the bumps: a takes the cart home, b turns off the boiler
  at('a', aisle(cartZ(p) - 0.8));
  while (p.cart > 0) { ok('a', 'cart', {}); at('a', aisle(cartZ(p) - 0.8)); }
  ok('a', 'brake', {});
  at('b', [BOILER[0], 0, BOILER[2] + 1.3]); ok('b', 'boiler', {});
  t = p.bumps + 1;
  assert.equal(ok('a', 'tick', {}).bumped, 'smooth');
  // the birthday
  ok('b', 'boiler', {});
  chiller('b'); ok('b', 'take', { item: 'cake' });
  at('b', [PA_HANDSET[0] - 0.6, 0, PA_HANDSET[2]]); ok('b', 'pa', { seat: '12F' });
  atSeat('b', '12F');
  assert.equal(ok('b', 'serve', { seat: '12F' }).phase, 'descent');
  // cabin check
  for (const f of FAULT_IDS) { at('a', aisle(faultAt(f)[2])); ok('a', 'fix', { fault: f }); }
  assert.equal(p.phase, 'landed');
  // disarm: b at the front, a at the back, then swap
  door('b', 'L1'); ok('b', 'door', { door: 'L1' }); door('b', 'R1'); ok('b', 'door', { door: 'R1' });
  door('a', 'L2'); ok('a', 'door', { door: 'L2' }); door('a', 'R2'); ok('a', 'door', { door: 'R2' });
  door('a', 'L1'); ok('a', 'check', { door: 'L1' }); door('a', 'R1'); ok('a', 'check', { door: 'R1' });
  door('b', 'L2'); ok('b', 'check', { door: 'L2' }); door('b', 'R2');
  assert.equal(ok('b', 'check', { door: 'R2' }).phase, 'won');
  assert.ok(p.won);
  assert.equal(p.fusses, 0);
  assert.equal(g('a', 'boiler', {}).reason, 'finished');
});

test('every item, tray and seat the words mention exists', () => {
  for (const s of [...Object.keys(MEAL_FOR), ...Object.keys(DINERS), ...Object.keys(KIDS), ...PA_CHOICES.map((c) => c.seat)]) assert.ok(SEATS[s], s);
  for (const f of Object.values(FAULTS)) assert.ok(SEATS[f.seat]);
  for (const t of TRAYS) assert.ok(ITEMS[t]);
  for (const k of Object.keys(TILL)) assert.ok(TILL_VALUE[k]);
  assert.ok(binAt('9L') && !binAt('21L') && !binAt('9X'));
});
