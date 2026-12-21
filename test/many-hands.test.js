import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, addPlayer, removePlayer, movePlayer, interact, MAX_PLAYERS, roomFull } from '../client/rooms.js';
import {
  OFFER_REACH, info, availableHints, skipTo, heldBy, monkeyHas, handsPlaced, sitters, weather, elapsedMinutes,
} from '../client/maps/many-hands/rules.js';
import {
  toHands, fromHands, MARKET, GATE, BOX, MONKEYS, ITEMS, GIFTS, SULK_SECONDS, SHAKES, GATES, OPEN_ANSWER,
  flows, fillResult, JARS, BASINS, TRADES, HAND_SEATS, SITTERS, EMPTY, RULES, neighbors, seatAt, FINISH,
  PARROT_WALL, TREE, WELL, HINTS, WATER_WAIT, DIARY, areaAt, RAIN_MINUTES, STEPS, AREAS,
} from '../client/maps/many-hands/data.js';
import { mapById, MAP_IDS } from '../client/maps/index.js';

const MIN = 60000;
function setup(n = 4, t0 = 1000) {
  const room = createRoom('HANDS', 'many-hands', t0);
  for (let i = 0; i < n; i++) addPlayer(room, `p${i}`, `P${i}`, undefined, undefined, t0 + i);
  const go = (id, action, payload, now = t0 + 10 * MIN) => interact(room, id, action, payload, now);
  const put = (id, x, z, y = 1.6) => movePlayer(room, id, [x, y, z], 0, false);
  return { room, p: room.puzzle, go, put, t0 };
}
// Stand next to a monkey (eyes level with it)
const by = (put, id, m) => { const a = MONKEYS[m].at; put(id, a[0] + 1, a[2], a[1] + 0.4); };

test('the map is listed with its info', () => {
  assert.ok(MAP_IDS.includes('many-hands'));
  assert.equal(mapById('many-hands').info, info);
  assert.equal(info.look, 'ruins');
  assert.equal(info.minPlayers, 4);
  assert.equal(info.maxPlayers, 10);
  assert.equal(MAX_PLAYERS, 10);
  assert.equal(info.difficulty, 8);
  assert.equal(info.minutes, 60);
});

test('ten can come; the eleventh is turned away; spawns are all different', () => {
  const room = createRoom('HANDS', 'many-hands');
  for (let i = 0; i < 10; i++) assert.ok(addPlayer(room, `p${i}`, `P${i}`));
  assert.ok(roomFull(room));
  assert.equal(addPlayer(room, 'p10', 'P10'), null);
  const spots = new Set([...room.players.values()].map((pl) => pl.position.join(',')));
  assert.equal(spots.size, 10);
  for (const pl of room.players.values()) assert.equal(areaAt([pl.position[0], pl.position[2]]), 'courtyard');
});

test('the visit (and the rain clock) starts with the fourth player', () => {
  const { room, p, t0 } = setup(3);
  assert.equal(p.started, false);
  addPlayer(room, 'p3', 'P3', undefined, undefined, t0 + 5000);
  assert.equal(p.started, true);
  assert.equal(room.startedAt, t0 + 5000);
  assert.equal(weather(elapsedMinutes(room, t0 + 5000 + 59 * MIN)), 'dry');
  assert.equal(weather(elapsedMinutes(room, t0 + 5000 + 61 * MIN)), 'damp');
  assert.equal(weather(elapsedMinutes(room, t0 + 5000 + 80 * MIN)), 'soaked');
});

test('Lumari numbers: the top hand counts fives, a fist is zero', () => {
  assert.deepEqual(toHands(14), [2, 4]);
  assert.deepEqual(toHands(9), [1, 4]);
  assert.deepEqual(toHands(21), [4, 1]);
  assert.deepEqual(toHands(4), [0, 4]);
  for (let n = 0; n <= 24; n++) assert.equal(fromHands(toHands(n)), n);
  // the market frieze teaches: some counts need both hands, one only one
  assert.ok(MARKET.some((n) => n < 5) && MARKET.some((n) => n >= 15));
  // the diary's mistake (tens) would give different dials for every gate basket
  for (const n of GATE) assert.notDeepEqual(toHands(n), [Math.floor(n / 10), n % 10]);
});

test('the gate opens only with all three counts right', () => {
  const { p, go } = setup();
  assert.equal(go('p0', 'gate', { dials: [[1, 4], [0, 9], [2, 1]] }).reason, 'incomplete');
  const wrong = go('p0', 'gate', { dials: [[1, 4], [1, 4], [2, 1]] }); // tens, the diary's way
  assert.equal(wrong.reason, 'wrong-count');
  assert.equal(wrong.right, 1);
  assert.equal(p.gate, false);
  assert.ok(go('p0', 'gate', { dials: GATE.map(toHands) }).ok);
  assert.equal(p.gate, true);
  assert.equal(p.gateWrong, 1);
});

test('one thing each: take, drop, give', () => {
  const { p, go, put } = setup();
  assert.ok(go('p0', 'take', { item: 'jam' }).ok);
  assert.equal(heldBy(p, 'p0'), 'jam');
  assert.equal(go('p0', 'take', { item: 'scarf' }).reason, 'hands-full');
  assert.equal(go('p1', 'take', { item: 'jam' }).reason, 'cant-take');
  assert.equal(go('p1', 'take', { item: 'hand-weaver' }).reason, 'cant-take'); // Baby has it
  put('p0', 0, 15); put('p1', 1, 15);
  assert.ok(go('p0', 'give', { to: 'p1' }).ok);
  assert.equal(heldBy(p, 'p1'), 'jam');
  put('p1', 0, 5);
  assert.ok(go('p1', 'drop').ok);
  assert.equal(p.items.jam, 'ground');
  assert.deepEqual(p.ground.jam.slice(0, 2), [0, 5]);
  assert.ok(go('p2', 'take', { item: 'jam' }).ok);
  assert.equal(p.ground.jam, undefined);
  // dropped back on Win's side of the ford, the basket things go back in the basket
  put('p2', 2, 32);
  go('p2', 'drop');
  assert.equal(p.items.jam, 'basket');
});

test('leaving puts down what you carried where you stood, and gets you up from your seat', () => {
  const { room, p, go, put } = setup(5);
  skipTo(room, 'awake');
  go('p4', 'take', { item: 'scarf' });
  put('p4', 3, 12);
  removePlayer(room, 'p4');
  assert.equal(p.items.scarf, 'ground');
  assert.deepEqual(p.ground.scarf.slice(0, 2), [3, 12]);
  const [x, z] = seatAt(TRADES.indexOf('cook'));
  put('p3', x, z);
  assert.ok(go('p3', 'sit', { seat: 'cook' }).ok);
  removePlayer(room, 'p3');
  assert.equal(p.seats.cook, null);
});

test('the monkeys: the nooks tell what each wants, and every chain works out', () => {
  const kinds = Object.values(MONKEYS).map((m) => m.wants);
  assert.equal(new Set(kinds).size, 6); // one kind each
  // each monkey's own stash is what it gives away; exactly four of them hold a stone hand
  const held = Object.values(MONKEYS).map((m) => m.holds);
  assert.deepEqual(held.filter((h) => h.startsWith('hand-')).sort(), HAND_SEATS.map((t) => `hand-${t}`).sort());
  // every wanted kind can be had: from the map or from another monkey, never a gift
  for (const m of Object.values(MONKEYS)) {
    const sources = Object.keys(ITEMS).filter((i) => ITEMS[i].kind === m.wants && !GIFTS.includes(i));
    assert.ok(sources.length >= 1, m.name);
  }
});

test('a monkey swaps for the right kind; the wrong kind and it sulks for 30 seconds', () => {
  const { p, go, put, t0 } = setup();
  skipTo({ puzzle: p }, 'hall');
  const now = t0 + 10 * MIN;
  go('p0', 'take', { item: 'scarf' });
  put('p0', 0, 0);
  assert.equal(go('p0', 'offer', { monkey: 'baby' }).reason, 'too-far');
  by(put, 'p0', 'grumpy');
  const no = go('p0', 'offer', { monkey: 'grumpy' }, now);
  assert.equal(no.reason, 'not-wanted');
  assert.equal(heldBy(p, 'p0'), 'scarf'); // it comes back
  go('p1', 'take', { item: 'jam' });
  by(put, 'p1', 'grumpy');
  assert.equal(go('p1', 'offer', { monkey: 'grumpy' }, now + 10000).reason, 'sulking');
  const yes = go('p1', 'offer', { monkey: 'grumpy' }, now + SULK_SECONDS * 1000 + 1);
  assert.ok(yes.ok);
  assert.equal(yes.got, 'hand-healer');
  assert.equal(heldBy(p, 'p1'), 'hand-healer');
  assert.equal(monkeyHas(p, 'grumpy'), 'jam');
  // the jam is a gift: a mango (sweet too) gets it back
  for (let i = 0; i < SHAKES; i++) go('p2', 'shake');
  assert.equal(p.items.mango, null); // too far from the tree
  put('p2', TREE[0] + 1, TREE[2]);
  for (let i = 0; i < SHAKES - 1; i++) assert.equal(go('p2', 'shake').mango, false);
  assert.equal(go('p2', 'shake').mango, true);
  assert.equal(p.items.mango, 'tree');
  assert.equal(go('p2', 'shake').ripe, false);
  go('p2', 'take', { item: 'mango' });
  by(put, 'p2', 'grumpy');
  assert.equal(go('p2', 'offer', { monkey: 'grumpy' }, now + 99 * 1000).got, 'jam');
});

test('the whole monkey chain: every stone hand can be won', () => {
  const { room, p, go, put } = setup();
  skipTo(room, 'hall');
  // scarf to Baby (top of the tower)
  go('p0', 'take', { item: 'scarf' }); by(put, 'p0', 'baby');
  assert.equal(go('p0', 'offer', { monkey: 'baby' }).got, 'hand-weaver');
  // the whistle at the parrot wall: a feather; feather to Ringtail, bracelet to Pip
  go('p1', 'take', { item: 'whistle' });
  assert.equal(go('p1', 'whistle').reason, 'no-parrots');
  put('p1', PARROT_WALL[0] - 2, PARROT_WALL[2]);
  assert.equal(go('p1', 'whistle').feather, true);
  go('p1', 'drop');
  go('p1', 'take', { item: 'feather' }); by(put, 'p1', 'ringtail');
  assert.equal(go('p1', 'offer', { monkey: 'ringtail' }).got, 'bracelet');
  by(put, 'p1', 'pip');
  assert.equal(go('p1', 'offer', { monkey: 'pip' }).got, 'hand-drummer');
  // the bead from the well to Sleepy for the ball; the ball to the Twins
  assert.equal(go('p2', 'take', { item: 'bead' }).reason, 'cant-take');
  put('p2', WELL[0] + 1, WELL[2]);
  assert.ok(go('p2', 'bucket').ok);
  assert.equal(p.items.bead, 'bucket');
  go('p2', 'take', { item: 'bead' }); by(put, 'p2', 'sleepy');
  assert.equal(go('p2', 'offer', { monkey: 'sleepy' }).got, 'ball');
  by(put, 'p2', 'twins');
  assert.equal(go('p2', 'offer', { monkey: 'twins' }).got, 'hand-potter');
  assert.equal(heldBy(p, 'p0'), 'hand-weaver');
  assert.equal(heldBy(p, 'p1'), 'hand-drummer');
  assert.equal(heldBy(p, 'p2'), 'hand-potter');
  assert.equal(p.trades, 5);
});

test('the water: even shares, one answer, overflow tells you who was short', () => {
  // ratio 4:1:1:2 from the jar marks
  const f = flows(OPEN_ANSWER);
  const total = BASINS.reduce((s, b) => s + JARS[b], 0);
  for (const b of BASINS) assert.equal(f[b], JARS[b] / total);
  // exactly one setting of the ten gates works
  let found = 0;
  for (let m = 0; m < 1 << GATES.length; m++) if (fillResult(GATES.filter((g, i) => (m >> i) & 1)).ok) found++;
  assert.equal(found, 1);
  // a fork with nowhere to go brims over
  assert.equal(fillResult(['b', 'c', 'g', 'h', 'j', 'k']).brim, true);

  const { room, p, go, t0 } = setup();
  assert.equal(go('p0', 'flip', { gate: 'f' }).reason, 'closed');
  skipTo(room, 'hall');
  const now = t0 + 10 * MIN;
  const first = go('p0', 'spring', {}, now); // all open, the drain too
  assert.equal(first.reason, 'uneven');
  assert.equal(first.drain, true);
  assert.ok(first.overflow.length && first.short.length);
  assert.equal(go('p0', 'spring', {}, now + 1000).reason, 'draining');
  for (const g of GATES) if (p.gates[g] !== OPEN_ANSWER.includes(g)) go('p1', 'flip', { gate: g });
  assert.ok(go('p0', 'spring', {}, now + WATER_WAIT * 1000 + 1).ok);
  assert.equal(p.awake, true);
  assert.equal(go('p1', 'flip', { gate: 'b' }).reason, 'awake');
});

test('the council: eight at the table, four rules, one answer', () => {
  // the only four sitters that keep all four rules
  const free = TRADES.filter((t) => !HAND_SEATS.includes(t));
  const ok = [];
  for (let m = 0; m < 1 << free.length; m++) {
    const s = free.filter((t, i) => (m >> i) & 1);
    if (s.length !== 4) continue;
    const present = new Set([...HAND_SEATS, ...s]);
    if (RULES.every((r) => r.keep(present))) ok.push(s.sort().join());
  }
  assert.deepEqual(ok, [[...SITTERS].sort().join()]);
  assert.deepEqual(neighbors('child'), ['fisher', 'potter']);
  assert.deepEqual([...EMPTY].sort(), free.filter((t) => !SITTERS.includes(t)).sort());

  const { room, p, go, put } = setup(5);
  skipTo(room, 'hall');
  // a hand only fits its own socket
  p.items['hand-drummer'] = 'p:p0';
  assert.equal(go('p0', 'place-hand', { seat: 'weaver' }).reason, 'wrong-socket');
  assert.ok(go('p0', 'place-hand', { seat: 'drummer' }).ok);
  for (const t of ['weaver', 'healer', 'potter']) p.items[`hand-${t}`] = `seat:${t}`;
  assert.equal(handsPlaced(p).length, 4);
  const sit = (id, t) => { const [x, z] = seatAt(TRADES.indexOf(t)); put(id, x, z); return go(id, 'sit', { seat: t }); };
  assert.equal(go('p4', 'sit', { seat: 'weaver' }).reason, 'no-seat');
  // the wrong four: Builder instead of Farmer (the Cook then breaks the arrow)
  sit('p0', 'cook'); sit('p1', 'builder'); sit('p2', 'fisher');
  assert.equal(sit('p3', 'child').shudder, undefined); // still asleep: the water isn't done
  skipTo(room, 'awake');
  go('p3', 'stand');
  const bad = sit('p3', 'child');
  assert.equal(bad.shudder, true);
  assert.equal(bad.broken, 1);
  assert.equal(sit('p4', 'cook').reason, 'taken');
  // Builder gets up, someone sits in the Farmer's seat
  go('p1', 'stand');
  assert.equal(sitters(p).length, 3);
  const good = sit('p1', 'farmer');
  assert.equal(good.council, true);
  assert.equal(p.council, true);
  assert.equal(sitters(p).length, 0); // everyone stands as the table turns
});

test('the Gift Box: the child-seat numbers in hands, then the three gifts', () => {
  const { room, p, go, put, t0 } = setup();
  skipTo(room, 'council');
  assert.deepEqual(BOX, [7, 10, 6, 4]);
  assert.equal(go('p0', 'put-gift').reason, 'shut');
  assert.equal(go('p0', 'box', { dials: [[0, 7], [1, 0], [0, 6], [0, 4]] }).reason, 'incomplete');
  assert.equal(go('p0', 'box', { dials: [[0, 4], [1, 1], [2, 0], [1, 2]] }).reason, 'wrong-code'); // backward
  assert.ok(go('p0', 'box', { dials: BOX.map(toHands) }).ok);
  go('p0', 'take', { item: 'scarf' });
  assert.equal(go('p0', 'put-gift').reason, 'not-a-gift');
  go('p0', 'drop');
  for (const [i, g] of GIFTS.entries()) {
    const id = `p${i}`;
    if (heldBy(p, id)) go(id, 'drop');
    assert.ok(go(id, 'take', { item: g }).ok, g);
    assert.equal(go(id, 'put-gift').gifted, i === GIFTS.length - 1);
  }
  // everyone back across the ford for Win's photo
  put('p0', 0, 31); put('p1', 2, 32); put('p2', -2, 33);
  put('p3', 0, 24);
  const missing = go('p0', 'photo');
  assert.equal(missing.reason, 'missing');
  assert.equal(missing.out, 1);
  put('p3', 1, 30);
  const won = go('p0', 'photo', {}, t0 + 50 * MIN);
  assert.ok(won.won);
  assert.ok(p.won);
  assert.ok(p.wonMinutes < RAIN_MINUTES);
  assert.equal(go('p0', 'drop').reason, 'finished');
});

test('hints follow the visit, three levels each', () => {
  const { room, p, go } = setup();
  assert.deepEqual(availableHints(p), ['gate']);
  skipTo(room, 'hall');
  assert.deepEqual(availableHints(p), ['monkeys', 'water']);
  skipTo(room, 'awake');
  assert.deepEqual(availableHints(p), ['council']);
  assert.equal(go('p0', 'hint', { puzzle: 'gate' }).reason, 'no-hint');
  for (let i = 1; i <= 4; i++) assert.equal(go('p0', 'hint', { puzzle: 'council' }).level, Math.min(3, i));
  assert.equal(p.hintCount, 3);
  for (const h of HINTS) assert.equal(h.hints.length, 3);
  assert.ok(DIARY.length >= 6);
});

test('the finish line is on Win\'s side of the river', () => {
  assert.equal(areaAt([0, 31]), 'ford');
  assert.ok(FINISH.z0 > 29);
});

test('the tower: Pip, Ringtail and Baby can only be reached by climbing; every step is a 0.3 m climb', () => {
  const T = AREAS.tower;
  const onStep = (x, z) => STEPS.find((s) => x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1);
  const reach = (m, y) => {
    const a = MONKEYS[m].at, c = [a[0], a[1] + 0.4, a[2]];
    let best = Infinity;
    for (let x = T.x0 + 0.3; x <= T.x1 - 0.3; x += 0.1) for (let z = T.z0 + 0.3; z <= T.z1 - 0.3; z += 0.1) {
      const s = onStep(x, z);
      const eye = (y === 'ground' ? (s ? null : 0) : (s ? s.top : null));
      if (eye == null) continue;
      best = Math.min(best, Math.hypot(x - c[0], eye + 1.6 - c[1], z - c[2]));
    }
    return best;
  };
  for (const m of ['pip', 'ringtail', 'baby']) {
    assert.ok(reach(m, 'ground') > OFFER_REACH, `${m} from the ground`);
    assert.ok(reach(m, 'steps') <= OFFER_REACH, `${m} from the steps`);
  }
  assert.ok(reach('sleepy', 'ground') <= OFFER_REACH);
  // the climb: from the ground, each step is reachable from the one before (0.3 m up)
  const tops = STEPS.map((s) => s.top);
  assert.equal(tops[0], 0.3);
  for (let i = 1; i < tops.length; i++) assert.ok(Math.abs(tops[i] - tops[i - 1] - 0.3) < 1e-9, `step ${i}`);
});
