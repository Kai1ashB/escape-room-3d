import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, addPlayer, movePlayer, interact, roomFull, removePlayer } from '../client/rooms.js';
import { info, skipTo, sensesOf, dukeStep, dukeHome, palletMove, unlocked, doneCount, availableHints, createPuzzle } from '../client/maps/aisle-nine/rules.js';
import * as D from '../client/maps/aisle-nine/data.js';
import { mapById, MAP_IDS } from '../client/maps/index.js';

const T0 = 1000, NOW = 100000;
const IDS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];
function setup(n = 5) {
  const room = createRoom('AISLE9', 'aisle-nine', T0);
  IDS.slice(0, n).forEach((id, i) => addPlayer(room, id, id.toUpperCase(), undefined, undefined, T0 + i));
  const go = (id, action, payload, at = NOW) => interact(room, id, action, payload, at);
  const at = (id, [x, , z]) => movePlayer(room, id, [x, 1.6, z], 0, false);
  return { room, p: room.puzzle, go, at };
}
const combos = (n) => Array.from({ length: n }, (_, i) => i);

test('listed, 5 to 10 players, 9/10, 90 minutes, and nobody shares a starting spot', () => {
  assert.ok(MAP_IDS.includes('aisle-nine'));
  assert.equal(mapById('aisle-nine').info, info);
  assert.deepEqual([info.look, info.minPlayers, info.maxPlayers, info.difficulty, info.minutes], ['market', 5, 10, 9, 90]);
  const { room } = setup(4);
  assert.equal(room.puzzle.started, false);
  IDS.slice(4).forEach((id) => addPlayer(room, id, id, undefined, undefined, 50));
  assert.equal(room.startedAt, 50);
  assert.ok(roomFull(room));
  const spots = [...room.players.values()].map((pl) => pl.position);
  for (const a of spots) for (const b of spots) if (a !== b) assert.ok(Math.hypot(a[0] - b[0], a[2] - b[2]) > 4, 'scattered over the store');
});

test('the state survives JSON', () => { const p = createPuzzle(); assert.deepEqual(JSON.parse(JSON.stringify(p)), p); });

test('products: 64, each with its own name, shorthand, barcode and a true check digit', () => {
  assert.equal(D.PRODUCTS.length, 64);
  for (const k of ['id', 'full', 'code']) assert.equal(new Set(D.PRODUCTS.map((x) => x[k])).size, 64, k);
  assert.equal(new Set(D.PRODUCTS.map(D.shorthand)).size, 64);
  assert.equal(new Set(D.PRODUCTS.map((x) => x.at.join())).size, 64);
  for (const x of D.PRODUCTS) {
    assert.match(x.code, /^\d{12}$/);
    const sum = [...x.code].reduce((s, d, i) => s + Number(d) * (i % 2 ? 1 : 3), 0);
    assert.equal(sum % 10, 0, x.id);
    assert.ok(D.AISLE_CATS[x.aisle].includes(x.cat));
  }
});

test('the signs: exactly one way to hang eight of the ten cards', () => {
  const fits = combos(8).map((i) => Object.keys(D.CARDS).filter((c) => D.CARDS[c].every((w) => D.AISLE_CATS[i + 1].includes(w))));
  const all = [];
  const rec = (k, got) => { if (k === 8) { all.push([...got]); return; } for (const c of fits[k]) if (!got.includes(c)) rec(k + 1, [...got, c]); };
  rec(0, []);
  assert.equal(all.length, 1);
  assert.deepEqual(all[0], Object.values(D.SIGNS));
  assert.ok(fits.filter((f) => f.length > 1).length >= 4, 'at least four aisles look right two ways');
  const { p, go, at } = setup();
  assert.equal(go('a', 'signs', { cards: D.SIGNS }).reason, 'too-far');
  at('a', [18.6, 0, 14.5]);
  assert.equal(go('a', 'signs', { cards: { ...D.SIGNS, 1: 'A' } }).reason, 'eight-cards');
  assert.equal(go('a', 'signs', { cards: { ...D.SIGNS, 1: 'B', 7: 'F' } }).reason, 'signs-wrong');
  assert.equal(p.signs[1], 'B');
  assert.ok(go('a', 'signs', { cards: D.SIGNS }).ok);
  assert.ok(p.done.signs && unlocked(p, 'codes') && !unlocked(p, 'prices'));
});

test('barcodes: every smudge can be worked out from another product or the check rule', () => {
  for (const id of D.SMUDGED_IDS) {
    const item = D.PRODUCT[id], at = D.SMUDGED[id];
    const maker = at.filter((i) => i < 6), rest = at.filter((i) => i >= 6);
    assert.ok(rest.length <= 1);
    if (maker.length) assert.ok(D.PRODUCTS.some((o) => o.maker === item.maker && !D.SMUDGED[o.id]));
    const good = combos(10).filter((d) => { const c = [...item.code]; if (rest.length) c[rest[0]] = String(d); return D.checkDigit(c.slice(0, 11).join('')) === Number(c[11]); });
    if (rest.length) assert.deepEqual(good, [Number(item.code[rest[0]])]);
  }
  const { p, go, at } = setup();
  at('a', [24.2, 0, 14.5]);
  const answers = Object.fromEntries(D.SMUDGED_IDS.map((id) => [id, D.SMUDGED[id].map((i) => D.PRODUCT[id].code[i])]));
  assert.equal(go('a', 'codes', { answers }).reason, 'not-yet-codes');
  p.done.signs = true;
  assert.equal(go('a', 'codes', { answers: { ...answers, 'luna-jasmine': ['0', '0'] } }).reason, 'codes-wrong');
  assert.ok(go('a', 'codes', { answers }).ok);
});

test('the five receipts have one answer', () => {
  const P = D.PRODUCE_PRICE;
  assert.equal(2 * P.melon + 3 * P.lemon, D.RECEIPTS[0].total);
  assert.equal(4 * P.corn + P.melon, D.RECEIPTS[1].total);
  assert.equal(4 * P.peach + 2 * P.tomato, D.RECEIPTS[2].total);
  assert.equal(5 * P.tomato + 4 * P.corn, D.RECEIPTS[3].total);
  assert.equal(3 * P.peach + 1.5 * P.lemon + P.tomato, D.RECEIPTS[4].total);
  let n = 0; // corn settles the rest
  for (let c = 1; c < 95; c++) {
    const m = 380 - 4 * c, l = (570 - 2 * m) / 3, t = (415 - 4 * c) / 5, q = (290 - 2 * t) / 4;
    if ([m, l, t, q].every((v) => v > 0) && Math.abs(3 * q + 1.5 * l + t - 235) < 1e-6) n++;
  }
  assert.equal(n, 1);
  const { p, go, at } = setup();
  at('a', [-24.5, 0, 4.4]);
  p.done.signs = p.done.codes = true;
  assert.equal(go('a', 'prices', { prices: { ...P, corn: 40 } }).reason, 'prices-wrong');
  assert.ok(go('a', 'prices', { prices: P }).ok);
});

test('Duke: the listed nudges mop all six spills and bring him home on one battery', () => {
  const d = { run: true, r: D.DOCK[0], c: D.DOCK[1], h: 0, steps: 0, mask: 0 };
  const todo = D.DUKE_NUDGES.map((x) => x.join());
  while (d.steps < D.BATTERY && !dukeHome(d)) dukeStep(d, () => { if (todo[0] === `${d.r},${d.c}`) { todo.shift(); return true; } return false; });
  assert.ok(dukeHome(d), 'home and clean');
  assert.equal(todo.length, 0);
  for (const [r, c] of D.SPILLS) assert.ok(D.openCell(r, c));
});

test('Duke alone never manages it, people turn him, and a flat battery starts him over', () => {
  const alone = { run: true, r: D.DOCK[0], c: D.DOCK[1], h: 0, steps: 0, mask: 0 };
  while (alone.steps < 1000 && !dukeHome(alone)) dukeStep(alone, () => false);
  assert.ok(!dukeHome(alone));
  const { p, go, at } = setup();
  at('a', [9.4, 0, 5.2]);
  assert.ok(go('a', 'duke', {}, NOW).started);
  at('b', D.cellAt(7, 0)); // in his way, five squares up
  let t = NOW + 1500, turned = null;
  for (let i = 0; i < D.BATTERY + 2; i++, t += D.STEP_MS) { go('c', 'tick', {}, t); if (p.duke.h === 1 && turned === null) turned = [p.duke.r, p.duke.c]; if (!p.duke.run) break; }
  assert.deepEqual(turned, [8, 0]);
  assert.equal(p.duke.run, false);
  assert.equal(p.duke.mask, 0);
  assert.equal(p.slips['Duke ran flat'], 1);
});

test('the frost: every note is readable by somebody other than the door holder; one dial setting fits', () => {
  assert.equal(Object.keys(D.FROST).length, 16);
  const ok = [];
  for (let pe = 0; pe <= 20; pe++) for (let f = 0; f <= 20; f++) for (let e = 0; e <= 20; e++) for (let c = 0; c <= 20; c++) if (pe === f + 4 && c === 2 * e && pe === c - 2 && f + e === 18) ok.push([pe, f, e, c]);
  assert.deepEqual(ok, [[14, 10, 8, 16]]);
  const { p, go, at } = setup();
  at('a', [30, 0, D.freezerDoor('e1').at[2]]);
  assert.ok(go('a', 'hold-start', { target: 'e1' }).ok);
  assert.equal(p.holds.e1, 'a');
  assert.equal(go('a', 'hold-start', { target: 'w1' }).reason, 'too-far');
  assert.ok(go('a', 'hold-end').ok);
  assert.ok(go('a', 'hold-start', { target: 'e1' }).ok);
  at('b', D.THERMOSTAT);
  assert.equal(go('b', 'dials', { dials: { penguin: 12, fish: 8, pea: 7, cone: 14 } }).reason, 'dials-wrong');
  assert.ok(go('b', 'dials', { dials: D.DIALS }).ok);
});

test('bake times: one answer, and a staggered start gets all four out hot', () => {
  const { rolls: r, baguettes: b, pies: q, croissants: c } = D.BAKES;
  assert.ok(b === 2 * r && q === b - 5 && c + q === 130 && r + b + q + c === 250);
  const { p, go, at } = setup();
  p.done.frozen = true;
  D.OVENS.forEach((o, i) => at(IDS[i], D.OVEN_AT[o]));
  D.OVENS.forEach((o, i) => assert.ok(go(IDS[i], 'oven', { oven: o }, NOW + (80 - D.BAKES[o]) * 1000).baking));
  assert.ok(go('a', 'oven', { oven: 'rolls' }, NOW + 77000).racked);
  assert.ok(go('b', 'oven', { oven: 'croissants' }, NOW + 80000).racked);
  assert.ok(go('c', 'oven', { oven: 'baguettes' }, NOW + 82000).racked);
  assert.equal(go('d', 'oven', { oven: 'pies' }, NOW + 83000).dept, 'bakes');
  // too early, and too late for the first tray
  const q2 = setup(); q2.p.done.frozen = true;
  q2.at('a', D.OVEN_AT.rolls);
  q2.go('a', 'oven', { oven: 'rolls' }, NOW);
  assert.equal(q2.go('a', 'oven', { oven: 'rolls' }, NOW + 30000).spoiled, 'pale');
  assert.equal(q2.p.ovens.rolls, null);
});

test('cheese: together the five senses name every sample; nobody alone can; everyone left covers all five', () => {
  for (const s of Object.values(D.SAMPLES)) {
    assert.equal(D.CHEESE_NAMES.filter((n) => D.CHEESES[n].join() === D.CHEESES[s].join()).length, 1);
    for (let k = 0; k < 5; k++) assert.ok(D.CHEESE_NAMES.filter((n) => D.CHEESES[n][k] === D.CHEESES[s][k]).length > 1);
  }
  const { room, p, go, at } = setup(7);
  const all = () => new Set([...room.players.keys()].flatMap((id) => sensesOf(p, id)));
  assert.equal(all().size, 5);
  for (const id of ['a', 'c', 'd', 'e']) { removePlayer(room, id); assert.equal(all().size, 5); }
  p.done.frozen = p.done.bakes = true;
  at('b', D.sampleAt('A'));
  const r = go('b', 'taste', { sample: 'A' });
  assert.ok(r.ok && r.senses.length >= 1);
  go('b', 'taste', { sample: 'B' });
  assert.equal(go('b', 'taste', { sample: 'A' }).reason, 'need-bread');
  at('b', D.BREAD_AT);
  assert.ok(go('b', 'bread').ok);
  at('b', D.sampleAt('C'));
  assert.equal(go('b', 'labels', { labels: { ...D.SAMPLES, A: 'Dovecote' } }).reason, 'labels-wrong');
  assert.ok(go('b', 'labels', { labels: D.SAMPLES }).ok);
});

test('once the ribbon pallet is out, no pallet can stand in the shutter doorway', () => {
  const [a, b] = D.DOORWAYS.shutter, lane = D.palletBox(0, 0);
  assert.ok(a >= lane.x0 - 0.1 && b <= lane.x1 + 0.1); // the doorway is its lane, and the others can't be in the lane's front squares
  const g = setup(); skipTo(g.room, 'cans');
  const p = g.room.puzzle, taken = new Set();
  D.PALLETS.forEach(([v, r, c, n], i) => { if (i) for (let k = 0; k < n; k++) { const at = v ? `${p.pallets[i] + k},${c}` : `${r},${p.pallets[i] + k}`; assert.ok(!taken.has(at), at); taken.add(at); } });
  assert.ok(!taken.has('5,2') && !taken.has('4,2'));
});

test('the pallets: the listed moves roll the ribbon pallet out; people block a roll', () => {
  const p = createPuzzle();
  let out = false;
  for (const [i, n] of D.PALLET_MOVES) for (let k = 0; k < Math.abs(n); k++) {
    const m = palletMove(p, i, Math.sign(n));
    assert.ok(m, `pallet ${i}`);
    if (m.out) { out = true; break; }
    p.pallets[i] += Math.sign(n);
  }
  assert.ok(out);
  const g = setup();
  g.p.done.floor = true;
  g.at('a', [6, 0, -26.2]); g.at('b', [6, 0, -26.2]);
  assert.equal(g.go('a', 'roll', { pallet: 0, dir: 1 }).reason, 'stuck');
  const b3 = D.palletBox(3, 3);
  g.at('a', [b3.x1 + 0.5, 0, b3.z0 + 0.5]);
  g.at('b', [b3.x0 + 0.8, 0, b3.z1 - 0.4 + 0.8]);
  const r = g.go('a', 'roll', { pallet: 3, dir: 1 });
  assert.ok(['somebody-there', 'stuck'].includes(r.reason) || r.ok);
});

test('the pyramid: the stained plan leaves one answer, wrong cans tumble, right ones stand', () => {
  let n = 0;
  for (let k = 0; k < 729; k++) {
    let x = k; const rows = [[]];
    for (let i = 0; i < 6; i++) { rows[0].push(D.CANS[x % 3]); x = Math.floor(x / 3); }
    while (rows.at(-1).length > 1) { const q = rows.at(-1); rows.push(q.slice(1).map((c, i) => D.lawOfCans(q[i], c))); }
    if (D.PLAN_SEEN.every(([r, i]) => rows[r][i] === D.PYRAMID_ROWS[r][i])) n++;
  }
  assert.equal(n, 1);
  const { p, go, at } = setup();
  p.done.floor = p.done.pallets = true;
  at('a', [2, 0, -13]);
  assert.equal(go('a', 'stack', { r: 0, i: 0 }).reason, 'need-can');
  const put = (r, i, can) => { at('a', [4.4, 0, -14]); assert.ok(go('a', 'can', { can }).ok); at('a', [2, 0, -13]); return go('a', 'stack', { r, i }); };
  assert.equal(put(1, 0, 'corn').reason, 'no-rest');
  let last;
  D.PYRAMID_ROWS.forEach((row, r) => row.forEach((c, i) => { last = put(r, i, r === 5 ? 'corn' : c); }));
  assert.ok(last.falls);
  assert.equal(p.cans[4].filter(Boolean).length, 2);
  assert.equal(p.cans[5][0], null);
  assert.equal(put(5, 0, 'tomato').dept, 'cans');
});

test('all nine green, then the drill: every lit lane staffed, right prices, and it can run out', () => {
  const { room, p, go, at } = setup(5);
  skipTo(room, 'drill', NOW);
  assert.equal(doneCount(p), 9);
  at('a', D.BELL);
  assert.equal(go('a', 'bell').reason, 'lanes-empty');
  at('a', D.registerAt(1)); at('b', D.registerAt(2)); at('c', D.registerAt(3));
  at('d', [-15.5, 0, 13.2]);
  assert.ok(go('d', 'bell').rush);
  assert.equal(p.rush.lanes.length, 3);
  const first = JSON.stringify(p.rush.lanes.map((l) => l.items));
  const end = p.rush.endsAt;
  assert.equal(go('a', 'price', { lane: 1, cents: 1 }).reason, 'wrong-price');
  assert.equal(p.rush.endsAt, end - D.RUSH_SLIP_MS);
  assert.ok(go('b', 'tick', {}, end).rushOver);
  assert.equal(p.rush, null);
  go('d', 'bell');
  assert.notEqual(JSON.stringify(p.rush.lanes.map((l) => l.items)), first, 'new price checks');
  for (const [id, n] of [['a', 1], ['b', 2], ['c', 3]]) for (const it of [...p.rush.lanes[n - 1].items]) go(id, 'price', { lane: n, cents: D.PRODUCT[it].price });
  assert.equal(p.phase, 'first');
});

test('the first sale: one right can, one right price, and the doors open', () => {
  const { room, p, go, at } = setup(5);
  skipTo(room, 'first', NOW);
  at('a', D.HAMPER);
  assert.ok(go('a', 'tin', { tin: 't2' }).ok);
  at('a', D.registerAt(3));
  assert.equal(go('a', 'first-sale', { cents: 29 }).reason, 'wrong-tin');
  at('a', D.HAMPER);
  go('a', 'tin', { tin: D.FIRST_TIN });
  at('a', D.registerAt(3));
  assert.equal(go('a', 'first-sale', { cents: 129 }).reason, 'wrong-first-price');
  assert.ok(go('a', 'first-sale', { cents: 29 }, NOW + 5).ok);
  assert.ok(p.won && room.escapedAt === NOW + 5);
  const fit = D.TINS.filter((t) => t.cut === 'HALVES' && t.pack === 'HEAVY SYRUP' && t.picture === 'bird' && t.size === 'small');
  assert.deepEqual(fit.map((t) => t.id), [D.FIRST_TIN]);
});

test('hints: three for each open job; leaving puts everything down', () => {
  const { room, p, go, at } = setup(6);
  assert.deepEqual(availableHints(p).sort(), ['floor', 'frozen', 'signs']);
  for (const h of D.HINTS) assert.equal(h.hints.length, 3);
  assert.equal(go('a', 'hint', { puzzle: 'signs' }).level, 1);
  assert.equal(go('a', 'hint', { puzzle: 'first' }).reason, 'no-hint');
  at('a', [23, 0, D.freezerDoor('w2').at[2]]);
  go('a', 'hold-start', { target: 'w2' });
  p.hands.a = { can: 'corn' };
  removePlayer(room, 'a');
  assert.deepEqual([p.holds, p.hands], [{}, {}]);
});

test('odd payloads never crash the host', () => {
  const { room, go, at } = setup(5);
  skipTo(room, 'floor', NOW);
  const junk = [undefined, null, {}, { pallet: 'x', dir: 9 }, { cards: 5 }, { r: 99, i: -1 }, { sample: 'constructor' }, { target: '__proto__' }, { product: 'toString' }, { lane: {}, cents: 'NaN' }, { answers: 3 }, { labels: [] }, { oven: null }];
  for (const spot of [D.SIGN_BOARD, D.SCANNER, D.BELL, [5, 0, -25]]) {
    at('a', spot);
    for (const action of ['signs', 'codes', 'prices', 'duke', 'hold-start', 'hold-end', 'dials', 'roll', 'can', 'stack', 'put-back', 'oven', 'taste', 'bread', 'labels', 'bell', 'price', 'tin', 'first-sale', 'call', 'fun', 'hint', 'nope']) for (const j of junk) assert.doesNotThrow(() => go('a', action, j), `${action} ${JSON.stringify(j)}`);
  }
});
