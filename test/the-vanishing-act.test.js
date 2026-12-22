import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, addPlayer, removePlayer, movePlayer, interact, MAX_PLAYERS } from '../client/rooms.js';
import {
  info, createPuzzle, availableHints, skipTo, spawn, trickNumber, trickName, jokesTold, linesHeard, everyoneIn,
} from '../client/maps/the-vanishing-act/rules.js';
import {
  TRICKS, TRICK_MINUTES, TOTAL_MINUTES, LINES, decode, CODE_WORDS, DRAWER_CODE, CARD_POSITION, CUE_NUMBER, CUES,
  BRAKE_CODE, MARK, CUE_COLOR, CARD, cardAt, SCATTERED, CRANK_STEP, CUE_SECONDS, LAUGH_SECONDS, JAM_SECONDS, COMPARTMENT, ROOMS,
  TRUNKS, STAR, HINTS, roomAt, CODE_BOOK,
} from '../client/maps/the-vanishing-act/data.js';
import { mapById, MAP_IDS } from '../client/maps/index.js';

const MIN = 60000;
function setup(n = 3, t0 = 1000) {
  const room = createRoom('MAGIC', 'the-vanishing-act', t0);
  for (let i = 0; i < n; i++) addPlayer(room, `p${i}`, `P${i}`, undefined, undefined, t0 + i);
  const go = (id, action, payload, now = t0 + 10 * MIN) => interact(room, id, action, payload, now);
  const put = (id, x, z) => movePlayer(room, id, [x, 1.6, z], 0, false);
  return { room, p: room.puzzle, go, put, t0 };
}
const mid = (b) => [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2];

test('the map is listed with its info', () => {
  assert.ok(MAP_IDS.includes('the-vanishing-act'));
  assert.equal(mapById('the-vanishing-act').info, info);
  assert.equal(info.look, 'deco');
  assert.equal(info.minPlayers, 3);
  assert.equal(info.maxPlayers, 6);
  assert.ok(info.maxPlayers <= MAX_PLAYERS);
  assert.equal(info.difficulty, 7.5);
  assert.equal(info.minutes, 48);
  assert.equal(TRICKS.length, 12);
});

test('Mirabel starts stalling when the third volunteer arrives', () => {
  const { room, p, t0 } = setup(2);
  assert.equal(p.started, false);
  assert.equal(trickNumber(room, t0 + 5 * MIN), 0);
  addPlayer(room, 'p2', 'P2', undefined, undefined, t0 + 2000);
  assert.equal(p.started, true);
  assert.equal(room.startedAt, t0 + 2000);
});

test('the trick count and the jokes after the last trick', () => {
  const { room } = setup(3);
  const s = room.startedAt;
  assert.equal(trickNumber(room, s), 1);
  assert.equal(trickName(room, s), 'THE LINKING RINGS');
  assert.equal(trickNumber(room, s + TRICK_MINUTES * MIN), 2);
  assert.equal(trickNumber(room, s + 4 * TRICK_MINUTES * MIN + 1), 5);
  assert.equal(trickName(room, s + (TOTAL_MINUTES - 0.1) * MIN), 'THE GRAND SUNBURST');
  assert.equal(trickName(room, s + TOTAL_MINUTES * MIN), null);
  assert.equal(jokesTold(room, s + (TOTAL_MINUTES - 1) * MIN), 0);
  assert.equal(jokesTold(room, s + (TOTAL_MINUTES + 0.5) * MIN), 1);
  assert.equal(jokesTold(room, s + (TOTAL_MINUTES + 3.5) * MIN), 4);
});

test('every coded line decodes to its answer with Henri\'s code book', () => {
  assert.equal(decode(LINES[0].text), DRAWER_CODE);
  assert.equal(decode(LINES[1].text), String(CARD_POSITION));
  assert.equal(decode(LINES[2].text), String(CUE_NUMBER));
  for (const l of LINES) assert.ok(l.text.startsWith('Henri, are you listening?'), l.id);
  // the code book lists every code word
  const book = CODE_BOOK.join(' ');
  for (const [w, d] of CODE_WORDS) assert.ok(book.includes(`${w} = ${d}`), w);
  // the code words are all different
  assert.equal(new Set(CODE_WORDS.map(([w]) => w)).size, 10);
});

test('getting on with it brings the next line at once: nobody waits for the clock', () => {
  const { room, p } = setup(3);
  const s = room.startedAt;
  p.drawer = true;
  assert.deepEqual(linesHeard(room, s + 1000).map((l) => l.id), ['drawer', 'card']);
  p.bolt = true;
  assert.deepEqual(linesHeard(room, s + 2000).map((l) => l.id), ['drawer', 'card', 'cue']);
});

test('the lines also come in trick by trick', () => {
  const { room } = setup(3);
  const s = room.startedAt;
  assert.deepEqual(linesHeard(room, s).map((l) => l.id), ['drawer']);
  assert.deepEqual(linesHeard(room, s + TRICK_MINUTES * MIN).map((l) => l.id), ['drawer', 'card']);
  assert.deepEqual(linesHeard(room, s + 3 * TRICK_MINUTES * MIN).map((l) => l.id), ['drawer', 'card', 'cue']);
});

test('the chalkboard: cue 31 gives the mark and the light, and the mark is reachable by the crank', () => {
  const cue = CUES.find((c) => c.n === CUE_NUMBER);
  assert.equal(cue.mark, MARK);
  assert.equal(cue.color, CUE_COLOR);
  assert.equal(MARK % CRANK_STEP, 0);
});

test('the stacked deck: card 23 is the Two of Spades, and the scattered cards follow the stack', () => {
  assert.deepEqual(cardAt(1), { rank: 'A', suit: 'clubs' });
  assert.deepEqual(cardAt(2), { rank: '4', suit: 'hearts' });
  assert.deepEqual(cardAt(5), { rank: 'K', suit: 'clubs' });
  assert.deepEqual(CARD, { rank: '2', suit: 'spades' });
  assert.deepEqual(cardAt(7), { rank: '6', suit: 'spades' });
  assert.ok(!SCATTERED.includes(CARD_POSITION));
  // no floor card gives away the answer's rank or suit
  for (const n of SCATTERED) { assert.notEqual(cardAt(n).rank, CARD.rank); assert.notEqual(cardAt(n).suit, CARD.suit); }
  // all 52 cards are different
  assert.equal(new Set(Array.from({ length: 52 }, (_, i) => JSON.stringify(cardAt(i + 1)))).size, 52);
});

test('the drawer opens with line 1, and its key opens the dressing room', () => {
  const { p, go } = setup();
  assert.equal(go('p0', 'dressing').reason, 'no-key');
  assert.equal(go('p0', 'drawer', { code: '528' }).reason, 'wrong-code');
  assert.equal(go('p0', 'drawer', { code: DRAWER_CODE }).ok, true);
  assert.equal(p.drawer, true);
  assert.equal(go('p1', 'dressing').ok, true);
  assert.equal(p.dressing, true);
});

test('the trunks: one inside, another raps, and they come out of the other trunk', () => {
  const { p, go } = setup();
  assert.equal(go('p0', 'rap', { trunk: 'a' }).reason, 'empty');
  assert.equal(go('p0', 'trunk-in', { trunk: 'a' }).ok, true);
  assert.equal(go('p1', 'trunk-in', { trunk: 'a' }).reason, 'occupied');
  assert.equal(go('p0', 'trunk-in', { trunk: 'b' }).reason, 'already-in');
  assert.equal(go('p0', 'rap', { trunk: 'a' }).reason, 'from-inside');
  const r = go('p1', 'rap', { trunk: 'a' });
  assert.equal(r.ok, true);
  assert.deepEqual(p.trunks, { a: null, b: 'p0' });
  // both full: they swap
  go('p2', 'trunk-in', { trunk: 'a' });
  go('p1', 'rap', { trunk: 'b' });
  assert.deepEqual(p.trunks, { a: 'p0', b: 'p2' });
  assert.equal(go('p2', 'trunk-out').trunk, 'b');
  assert.equal(go('p2', 'trunk-out').reason, 'not-in');
});

test('leaving while shut in a trunk lets you out', () => {
  const { room, p, go } = setup(4);
  go('p3', 'trunk-in', { trunk: 'b' });
  removePlayer(room, 'p3');
  assert.equal(p.trunks.b, null);
});

test('the wings door is unbolted only from the wings', () => {
  const { p, go, put } = setup();
  put('p0', ...mid(ROOMS.props));
  assert.equal(go('p0', 'bolt').reason, 'wrong-side');
  put('p0', ...mid(ROOMS.wings));
  assert.equal(go('p0', 'bolt').ok, true);
  assert.equal(p.bolt, true);
});

test('the revolve: the brake code from the picture, then the crank in steps', () => {
  const { p, go } = setup();
  assert.equal(go('p0', 'crank', { dir: 1 }).reason, 'brake-on');
  assert.equal(go('p0', 'brake', { code: '1931' }).reason, 'wrong-code');
  assert.equal(go('p0', 'brake', { code: BRAKE_CODE }).ok, true);
  assert.equal(go('p0', 'crank', { dir: 1 }).revolve, CRANK_STEP);
  assert.equal(go('p0', 'crank', { dir: -1 }).revolve, 0);
  assert.equal(go('p0', 'crank', { dir: -1 }).revolve, 360 - CRANK_STEP);
  for (let i = 0; i < 24; i++) go('p0', 'crank', { dir: 1 });
  assert.equal(p.revolve, 360 - CRANK_STEP);
});

test('the compartment opens with the volunteer\'s card', () => {
  const { p, go, t0 } = setup();
  const now = t0 + 10 * MIN;
  assert.equal(go('p0', 'card', { rank: '2' }, now).reason, 'incomplete');
  assert.equal(go('p0', 'card', { rank: '2', suit: 'hearts' }, now).reason, 'wrong-card');
  // a wrong card jams the lock for everyone, and trying while it's jammed doesn't make it longer
  assert.equal(go('p1', 'card', { rank: '2', suit: 'spades' }, now + 1000).reason, 'jammed');
  assert.equal(p.compartment, false);
  assert.equal(go('p1', 'card', { rank: '2', suit: 'spades' }, now + JAM_SECONDS * 1000).ok, true);
  assert.equal(p.compartment, true);
});

function readyForFinale(n = 3) {
  const s = setup(n);
  skipTo(s.room, 'set', s.t0 + 10 * MIN);
  for (let i = 0; i < MARK / CRANK_STEP; i++) s.go('p0', 'crank', { dir: 1 });
  const [cx, cz] = mid(COMPARTMENT);
  const everyone = () => { for (let i = 0; i < n; i++) s.put(`p${i}`, cx - 1 + i * 0.4, cz); };
  return { ...s, everyone };
}

test('ta-da: everyone in, the revolve on its mark, the right cue light, then the cord', () => {
  const { room, p, go, put, everyone, t0 } = readyForFinale();
  const now = t0 + 20 * MIN;
  put('p0', ...mid(ROOMS.wings));
  assert.equal(go('p0', 'cue', { color: CUE_COLOR }, now).ok, true);
  put('p1', ...mid(COMPARTMENT));
  assert.equal(go('p1', 'cord', {}, now + 5000).reason, 'not-everyone');
  assert.deepEqual(everyoneIn(room).sort(), ['p0', 'p2']);
  everyone();
  const r = go('p1', 'cord', {}, now + 20000);
  assert.equal(r.ok, true);
  assert.equal(p.won, true);
  assert.equal(room.escapedAt, now + 20000);
  assert.equal(p.jokes, 0);
  assert.equal(go('p1', 'crank', { dir: 1 }, now + 30000).reason, 'finished');
});

test('the cue light runs out', () => {
  const { go, everyone, t0 } = readyForFinale();
  const now = t0 + 20 * MIN;
  everyone();
  assert.equal(go('p1', 'cord', {}, now).reason, 'no-cue');
  go('p0', 'cue', { color: CUE_COLOR }, now);
  assert.equal(go('p1', 'cord', {}, now + CUE_SECONDS * 1000 + 1).reason, 'no-cue');
});

test('a wrong mark or a wrong light gets a laugh and a wait', () => {
  const { p, go, everyone, t0 } = readyForFinale();
  let now = t0 + 20 * MIN;
  everyone();
  go('p0', 'crank', { dir: 1 }, now);
  go('p0', 'cue', { color: CUE_COLOR }, now);
  const r = go('p1', 'cord', {}, now + 1000);
  assert.equal(r.reason, 'wrong-mark');
  assert.equal(r.changed, true);
  assert.equal(p.wrong, 1);
  assert.equal(p.cue, null);
  assert.equal(go('p0', 'cue', { color: CUE_COLOR }, now + 2000).reason, 'laughing');
  now += LAUGH_SECONDS * 1000 + 2000;
  go('p0', 'crank', { dir: -1 }, now);
  go('p0', 'cue', { color: 'green' }, now);
  assert.equal(go('p1', 'cord', {}, now + 1000).reason, 'wrong-light');
  assert.equal(p.wrong, 2);
  now += LAUGH_SECONDS * 1000 + 2000;
  go('p0', 'cue', { color: CUE_COLOR }, now);
  assert.equal(go('p1', 'cord', {}, now + 1000).ok, true);
});

test('jokes she had to tell are counted at the end', () => {
  const { room, p, go, everyone } = readyForFinale();
  const late = room.startedAt + (TOTAL_MINUTES + 2.5) * MIN;
  everyone();
  go('p0', 'cue', { color: CUE_COLOR }, late);
  assert.equal(go('p1', 'cord', {}, late + 1000).ok, true);
  assert.equal(p.jokes, 3);
});

test('six volunteers all have to squeeze in', () => {
  const { room, go, everyone, t0 } = readyForFinale(6);
  const now = t0 + 20 * MIN;
  everyone();
  for (const pl of room.players.values()) assert.equal(roomAt([pl.position[0], pl.position[2]]), 'compartment');
  go('p0', 'cue', { color: CUE_COLOR }, now);
  assert.equal(go('p5', 'cord', {}, now + 1000).ok, true);
});

test('hints follow what is left to do, three levels each', () => {
  const { room, p, go } = setup();
  const s = room.startedAt;
  assert.deepEqual(availableHints(p, room, s), ['code', 'trunk', 'picture', 'finale']);
  assert.deepEqual(availableHints(p, room, s + 3 * TRICK_MINUTES * MIN), ['code', 'trunk', 'picture', 'deck', 'revolve', 'finale']);
  for (let i = 1; i <= 4; i++) assert.equal(go('p0', 'hint', { puzzle: 'code' }, s + 1000).level, Math.min(3, i));
  assert.equal(p.hintCount, 3);
  assert.equal(go('p0', 'hint', { puzzle: 'deck' }, s + 1000).reason, 'no-hint');
  for (const h of HINTS) assert.equal(h.hints.length, 3, h.id);
});

test('the places fit together', () => {
  // spawns are under the stage
  const room = createRoom('MAGIC', 'the-vanishing-act');
  for (let i = 0; i < 6; i++) {
    const pl = { id: `x${i}` };
    const at = spawn(room, pl);
    room.players.set(pl.id, pl);
    assert.equal(roomAt([at[0], at[2]]), 'under');
  }
  assert.equal(roomAt(TRUNKS.a.at), 'props');
  assert.equal(roomAt(TRUNKS.b.at), 'wings');
  assert.equal(roomAt(STAR.at), 'dressing');
  // the compartment holds six (about 0.6 m each)
  assert.ok((COMPARTMENT.x1 - COMPARTMENT.x0) * (COMPARTMENT.z1 - COMPARTMENT.z0) >= 6 * 0.6);
});

test('skipTo sets up the later stages', () => {
  const { room, p, t0 } = setup();
  skipTo(room, 'backstage', t0 + MIN);
  assert.ok(p.drawer && p.bolt && p.dressing && !p.brake);
  assert.equal(linesHeard(room, t0 + MIN).length, 3);
  skipTo(room, 'set', t0 + MIN);
  assert.ok(p.brake && p.compartment);
  assert.deepEqual(createPuzzle().trunks, { a: null, b: null });
});
