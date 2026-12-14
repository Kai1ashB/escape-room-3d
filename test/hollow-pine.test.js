import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, addPlayer, removePlayer, interact, MAX_PLAYERS } from '../client/rooms.js';
import { availableHints, heldBy, skipTo, info, panWeight, scaleTilt, doorOpen, HOLD_TARGETS } from '../client/maps/hollow-pine/rules.js';
import {
  HORSES, POST_CODE, SMITHY_WORD, OFFICE_TIME, TIMETABLE, CHALKBOARD, CODE, encode, TAPE_1, TAPE_2, NUGGET_OZ, WEIGHTS,
  TRUNK_WORD, SIGNALS, RIGHT_SIGNAL, STORY, HINT_PUZZLES, ITEMS, clockText, coachText,
} from '../client/maps/hollow-pine/data.js';
import { mapById, MAP_IDS } from '../client/maps/index.js';

function setup(n = 3) {
  const room = createRoom('PINE', 'hollow-pine', 1000);
  for (let i = 0; i < n; i++) addPlayer(room, `p${i}`, `P${i}`, undefined, undefined, 1000 + i);
  const go = (id, action, payload, now = 5000) => interact(room, id, action, payload, now);
  return { room, p: room.puzzle, go };
}
const ok = (r) => { assert.ok(r.ok, JSON.stringify(r)); return r; };
const no = (r, reason) => { assert.equal(r.ok, false, JSON.stringify(r)); assert.equal(r.reason, reason); };
const carry = (go, id, item, place) => { ok(go(id, 'take', { item })); return ok(go(id, 'put', { place })); };

test('map registry: Hollow Pine is a rustic map for 3-8 players, difficulty 8.5, about 55 minutes', () => {
  assert.ok(MAP_IDS.includes('hollow-pine'));
  assert.equal(mapById('hollow-pine').info.look, 'rustic');
  assert.deepEqual([info.difficulty, info.minPlayers, info.maxPlayers, info.minutes], [8.5, 3, 8, 55]);
  assert.ok(info.maxPlayers <= MAX_PLAYERS);
});

test('the answers in the data hang together', () => {
  // The Post: Agnes's three horses, eldest first, as nails
  const agnes = HORSES.filter((h) => h.owner === 'Agnes');
  assert.equal(agnes.length, 3);
  assert.equal(POST_CODE, '768');
  assert.notEqual(HORSES.filter((h) => h.owner === 'Agnes').map((h) => h.nails).join(''), POST_CODE, 'board order is not the answer');
  assert.notEqual([...agnes].sort((a, b) => a.name.localeCompare(b.name)).map((h) => h.nails).join(''), POST_CODE, 'nor is A-Z');
  assert.equal(new Set(HORSES.map((h) => h.foaled)).size, HORSES.length);
  // Sable carried Agnes up the pass: the trunk
  assert.ok(HORSES.find((h) => h.name.toUpperCase() === TRUNK_WORD).note.includes('up the pass'));
  // The code: every letter a different pattern of 1-4 marks, and not the usual Morse code
  const pats = Object.values(CODE);
  assert.equal(pats.length, 26);
  assert.equal(new Set(pats).size, 26);
  for (const pat of pats) assert.match(pat, /^[.-]{1,4}$/);
  assert.notEqual(CODE.E, '.');
  assert.notEqual(CODE.T, '-');
  assert.equal(TAPE_1, SMITHY_WORD);
  assert.deepEqual(encode('AB'), [[CODE.A, CODE.B]]);
  assert.ok(TAPE_2.includes('FORK'));
  // The last coach: Thursday's later coach plus the delay on the chalkboard
  const thursday = TIMETABLE.find((d) => d.day === 'Thursday').times;
  const late = CHALKBOARD.find((l) => l.includes(thursday[1]) && l.includes('late'));
  const mins = Number(/(\d+) min late/.exec(late)[1]);
  const [h, m] = thursday[1].split(':').map(Number);
  const t = h * 60 + m + mins;
  assert.equal(`${String(Math.floor(t / 60)).padStart(2, '0')}${String(t % 60).padStart(2, '0')}`, OFFICE_TIME);
  // The scale: no weights on one pan make the nugget; with both pans it balances
  const ws = Object.values(WEIGHTS);
  const subsets = (arr) => arr.reduce((acc, x) => acc.concat(acc.map((s) => [...s, x])), [[]]);
  assert.ok(!subsets(ws).some((s) => s.reduce((a, b) => a + b, 0) === NUGGET_OZ), 'one pan alone never balances');
  assert.equal(NUGGET_OZ + 9 + 1, 27 + 3);
  assert.ok(STORY.ledger.some((l) => l.includes(`${NUGGET_OZ} oz`)));
  // The signal: the coach is at the fork and the low road is out
  const fork = SIGNALS.find((s) => s.place === 'the Fork');
  assert.equal(fork.signals.find((s) => s.meaning.includes('high')).pattern, RIGHT_SIGNAL);
  assert.ok(CHALKBOARD.some((l) => /LOW ROAD washed out/.test(l)));
  assert.equal(new Set(SIGNALS.flatMap((s) => s.signals.map((x) => x.pattern))).size, 5, 'every signal different');
  // Hints: three each, every puzzle covered
  for (const hp of HINT_PUZZLES) assert.equal(hp.hints.length, 3, hp.id);
  assert.equal(clockText(0), '11:00 PM');
  assert.equal(clockText(61 * 60000), '12:01 AM');
  // the HUD's timer is the coach climbing the pass, not a clock
  assert.equal(coachText(0), 'COACH 6.0 MI OUT');
  assert.equal(coachText(22.5 * 60000), 'COACH 3.0 MI OUT');
  assert.equal(coachText(50 * 60000), 'COACH AT THE FORK');
});

test('players split three ways in Act 1; the clock starts with the third; the yard later', () => {
  const room = createRoom('PINE', 'hollow-pine', 1000);
  const sides = [];
  for (let i = 0; i < 8; i++) { addPlayer(room, `p${i}`, `P${i}`, undefined, undefined, 1000 + i); sides.push(room.players.get(`p${i}`).side); if (i === 1) assert.equal(room.startedAt, null, 'two is not enough'); }
  assert.deepEqual(sides.slice(0, 3), ['post', 'smithy', 'office']);
  assert.deepEqual(sides.slice(3, 6), ['post', 'smithy', 'office']);
  assert.equal(room.startedAt, 1002);
  // eight different spots
  assert.equal(new Set([...room.players.values()].map((pl) => pl.position.join())).size, 8);
  skipTo(room, 'act2');
  addPlayer(room, 'late', 'Late', undefined, undefined, 9000);
  assert.equal(room.players.get('late')?.side ?? 'yard', 'yard');
});

test('Act 1: each door takes its own code; all three open the yard', () => {
  const { p, go } = setup();
  no(go('p0', 'door', { door: 'post', code: '123' }), 'wrong-code');
  no(go('p0', 'door', { door: 'post', code: '12' }), 'bad-code');
  ok(go('p0', 'door', { door: 'post', code: '7 6 8' }));
  no(go('p1', 'door', { door: 'smithy', code: 'AMBER' }), 'wrong-code');
  ok(go('p1', 'door', { door: 'smithy', code: 'ember' }));
  assert.equal(p.act, 1);
  ok(go('p2', 'door', { door: 'office', code: '0325' }));
  assert.equal(p.act, 2);
  no(go('p2', 'door', { door: 'office', code: '0325' }), 'already-open');
});

test('Act 1: if a building empties, the storm bursts every door', () => {
  const { room, p } = setup(4); // post, smithy, office, post
  removePlayer(room, 'p0');
  assert.ok(!p.gaveWay, 'the post still has p3');
  removePlayer(room, 'p1');
  assert.ok(p.gaveWay && p.act === 2 && doorOpen(p, 'smithy'));
});

test('The forge needs coal, two holds and a third person striking while the iron is hot', () => {
  const { room, p, go } = setup(3);
  skipTo(room, 'act2');
  no(go('p2', 'strike', {}, 6000), 'cold-forge');
  carry(go, 'p0', 'coal', 'forge');
  assert.equal(p.items.coal, 'coal-bin', 'the bin never runs out');
  ok(go('p0', 'hold-start', { target: 'bellows' }, 10000));
  no(go('p2', 'strike', {}, 10500), 'no-tongs');
  ok(go('p1', 'hold-start', { target: 'tongs' }, 10500));
  no(go('p2', 'strike', {}, 11000), 'iron-cold');
  no(go('p0', 'strike', {}, 13500), 'busy-hands');
  ok(go('p2', 'strike', {}, 13500));
  ok(go('p2', 'strike', {}, 14000));
  // letting go cools the iron
  ok(go('p1', 'hold-end', { target: 'tongs' }, 14200));
  assert.equal(p.strikes, 0);
  ok(go('p1', 'hold-start', { target: 'tongs' }, 14300));
  for (let i = 0; i < 2; i++) ok(go('p2', 'strike', {}, 14500 + i * 300));
  const r = ok(go('p2', 'strike', {}, 15500));
  assert.ok(r.forged && p.forged && p.items['iron-key'] === 'anvil');
  ok(go('p2', 'take', { item: 'iron-key' }));
});

test('The scale balances only with weights on both pans', () => {
  const { room, p, go } = setup(3);
  skipTo(room, 'act2');
  carry(go, 'p0', 'nugget', 'pan-left');
  carry(go, 'p0', 'w27', 'pan-right');
  assert.equal(scaleTilt(p), 1);
  carry(go, 'p1', 'w3', 'pan-right');
  carry(go, 'p1', 'w1', 'pan-right'); // 31 vs 20
  assert.ok(!p.scale);
  ok(go('p1', 'take', { item: 'w1' }));
  ok(go('p1', 'put', { place: 'pan-left' })); // 21 vs 30
  assert.equal(panWeight(p, 'pan-left'), 21);
  const r = carry(go, 'p2', 'w9', 'pan-left'); // 30 vs 30
  assert.ok(r.level && p.scale && p.items['brass-key'] === 'strongbox');
  no(go('p2', 'take', { item: 'w9' }), 'scale-done');
  // weights balanced without the nugget don't count
  const b = setup(3);
  skipTo(b.room, 'act2');
  carry(b.go, 'p0', 'w1', 'pan-left');
  carry(b.go, 'p0', 'w3', 'pan-left');
  assert.ok(!b.p.scale);
  no(b.go('p0', 'take', { item: 'coal' }) && b.go('p0', 'put', { place: 'pan-left' }), 'wrong-item');
});

test('The hoist needs two hauling; the trunk takes SABLE', () => {
  const { room, p, go } = setup(3);
  skipTo(room, 'act2');
  ok(go('p0', 'hold-start', { target: 'rope-a' }, 10000));
  no(go('p0', 'hoist-check', {}, 13000), 'need-two');
  no(go('p0', 'hold-start', { target: 'rope-a' }, 10000) && go('p1', 'hold-start', { target: 'rope-a' }, 10000), 'someone-else');
  ok(go('p1', 'hold-start', { target: 'rope-b' }, 11000));
  no(go('p1', 'hoist-check', {}, 11500), 'keep-holding');
  ok(go('p1', 'hoist-check', {}, 13100));
  assert.ok(p.hoist);
  ok(go('p0', 'hold-end', { target: 'rope-a' }, 14000));
  assert.ok(!p.hoist, 'let go and it comes down');
  no(go('p2', 'trunk', { word: 'PEPPER' }), 'bad-code');
  no(go('p2', 'trunk', { word: 'BLAKE' }), 'wrong-code');
  ok(go('p2', 'trunk', { word: 'sable' }));
  assert.equal(p.items['silver-key'], 'trunk');
});

test('The tower: each key in its own lock; then oil, matches and the signal', () => {
  const { room, p, go } = setup(3);
  skipTo(room, 'act2');
  p.items['iron-key'] = 'anvil'; p.items['brass-key'] = 'strongbox'; p.items['silver-key'] = 'trunk';
  ok(go('p0', 'take', { item: 'iron-key' }));
  no(go('p0', 'put', { place: 'lock-brass' }), 'wrong-lock');
  ok(go('p0', 'put', { place: 'lock-iron' }));
  carry(go, 'p1', 'brass-key', 'lock-brass');
  assert.ok(!p.tower);
  no(go('p1', 'put', { place: 'lamp' }), 'empty-hands');
  carry(go, 'p2', 'silver-key', 'lock-silver');
  assert.ok(p.tower && p.act === 3);
  // the lamp: matches before oil, an empty can, then right
  ok(go('p0', 'take', { item: 'matches' }));
  no(go('p0', 'put', { place: 'lamp' }), 'no-oil');
  ok(go('p1', 'take', { item: 'oil-can' }));
  no(go('p1', 'put', { place: 'lamp' }), 'empty-can');
  ok(go('p1', 'fill', {}));
  no(go('p1', 'fill', {}), 'already-full');
  ok(go('p1', 'put', { place: 'lamp' }));
  no(go('p2', 'signal', { pattern: 'SSL' }), 'not-lit');
  ok(go('p0', 'put', { place: 'lamp' }));
  assert.ok(p.lit);
  no(go('p2', 'signal', { pattern: 'LSS' }), 'wrong-signal');
  assert.equal(p.signals, 1);
  const r = ok(go('p2', 'signal', { pattern: 's s l' }, 9999));
  assert.ok(r.won && p.won && room.escapedAt === 9999);
  no(go('p2', 'take', { item: 'w1' }), 'finished');
});

test('leaving drops what you carried and lets go of what you held', () => {
  const { room, p, go } = setup(4);
  skipTo(room, 'act2');
  ok(go('p0', 'take', { item: 'w9' }));
  ok(go('p1', 'hold-start', { target: 'rope-a' }, 1));
  ok(go('p2', 'hold-start', { target: 'rope-b' }, 1));
  ok(go('p2', 'hoist-check', {}, 5000));
  removePlayer(room, 'p0');
  removePlayer(room, 'p2');
  assert.equal(p.items.w9, 'hay');
  assert.ok(!p.hoist && p.holds['rope-b'] === null && p.holds['rope-a']?.id === 'p1');
  assert.equal(heldBy(p, 'p0'), null);
  assert.deepEqual(HOLD_TARGETS, ['bellows', 'tongs', 'rope-a', 'rope-b']);
});

test('hints follow the story, and every item has a home', () => {
  const { room, p, go } = setup(3);
  assert.deepEqual(availableHints(p), ['horses', 'ember', 'coach']);
  ok(go('p0', 'hint', { puzzle: 'horses' }));
  no(go('p0', 'hint', { puzzle: 'signal' }), 'no-hint');
  skipTo(room, 'act2');
  assert.deepEqual(availableHints(p), ['forge', 'scale', 'loft', 'tower']);
  skipTo(room, 'lit');
  assert.deepEqual(availableHints(p), ['signal']);
  const r = ok(go('p1', 'hint', { puzzle: 'horses' }));
  assert.equal(r.level, 2, 'used hints stay open');
  for (const it of Object.values(ITEMS)) assert.ok(it.home && it.name);
});
