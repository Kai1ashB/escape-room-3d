import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, addPlayer, removePlayer, interact } from '../client/rooms.js';
import { availableHints, heldBy, skipTo, info, delivered, stampsFound } from '../client/maps/paper-moon/rules.js';
import {
  BASKET_CODE, FLAPS, KEYS, GATE_KEY, HOUSES, LETTERS, LETTER_IDS, LINE_BIRDS, TOWER_STARS, MOONRISE, FOLDS, SHAPES,
  STRIP_ORDER, LAST_WORD, STAMPS, STORY, HINT_PUZZLES, ITEMS,
} from '../client/maps/paper-moon/data.js';
import { mapById, MAP_IDS } from '../client/maps/index.js';

function setup(n = 1) {
  const room = createRoom('MOON', 'paper-moon', 1000);
  for (let i = 0; i < n; i++) addPlayer(room, `p${i}`, `P${i}`, undefined, undefined, 1000 + i);
  const go = (id, action, payload, now = 5000) => interact(room, id, action, payload, now);
  return { room, p: room.puzzle, go };
}
const ok = (r) => { assert.ok(r.ok, JSON.stringify(r)); return r; };
const no = (r, reason) => { assert.equal(r.ok, false, JSON.stringify(r)); assert.equal(r.reason, reason); };
const STEPS = FOLDS.map((f) => ({ ...f }));

test('map registry: Paper Moon is a papercraft map for 1-4 players, difficulty 4.5, about 35 minutes', () => {
  assert.ok(MAP_IDS.includes('paper-moon'));
  assert.equal(mapById('paper-moon').info.look, 'paper');
  assert.deepEqual([info.difficulty, info.minPlayers, info.maxPlayers, info.minutes], [4.5, 1, 4, 35]);
});

test('the answers in the data hang together', () => {
  // Flap Friends: the three friends the page describes, in its order, give the basket code
  const num = (c) => FLAPS.find((f) => f.creature === c).number;
  assert.equal(`${num('hedgehog')}${num('frog')}${num('snail')}`, BASKET_CODE);
  assert.equal(new Set(FLAPS.map((f) => f.number)).size, FLAPS.length, 'every flap a different number');
  const page = STORY.page1.join(' ');
  assert.ok(page.indexOf('spines') < page.indexOf('lily pad') && page.indexOf('lily pad') < page.indexOf('house on her back'));
  // The key: what you see through the paper (the mirror image) is a different key from the one that fits
  const fits = KEYS.find((k) => k.n === GATE_KEY);
  const seen = KEYS.find((k) => JSON.stringify(k.teeth) === JSON.stringify([...fits.teeth].reverse()));
  assert.ok(seen && seen.n !== GATE_KEY, 'the mirrored keyhole looks like another key on the card');
  assert.equal(new Set(KEYS.map((k) => k.teeth.join())).size, KEYS.length);
  // Mailman's Round: the gossip pins down one answer
  const houses = [1, 2, 3, 4];
  const solutions = [];
  for (const t of houses) for (const b of houses) for (const h of houses) for (const w of houses) {
    if (new Set([t, b, h, w]).size !== 4) continue;
    const door = (n) => HOUSES[n - 1].door;
    const far = Math.max(...houses.filter((x) => x !== b).map((x) => Math.abs(x - b)));
    if (door(b) !== 'butter yellow') continue;
    if (Math.abs(t - b) !== 1) continue;
    if (HOUSES[h - 1].feature !== 'a round window') continue;
    if (Math.abs(w - b) !== far) continue;
    solutions.push([t, b, h, w]);
  }
  assert.deepEqual(solutions, [[1, 2, 3, 4]]);
  assert.deepEqual(LETTER_IDS.map((id) => LETTERS[id].house).sort(), [1, 2, 3, 4]);
  // the letters aren't listed in the houses' west-to-east order (that would give it away)
  assert.notDeepEqual(LETTER_IDS.map((id) => LETTERS[id].house), [1, 2, 3, 4]);
  // Moonrise: roof birds are the hour, stars are five minutes each
  assert.equal(HOUSES.reduce((s, h) => s + h.birds, 0), MOONRISE.hour);
  assert.equal(TOWER_STARS * 5, MOONRISE.minute);
  assert.ok(LINE_BIRDS > 0, 'decoy birds on the washing line');
  // The fold diagram: four strips, shuffled (not already in order), one fold per shape change
  assert.equal(FOLDS.length, SHAPES.length - 1);
  assert.deepEqual([...STRIP_ORDER].sort(), [0, 1, 2, 3]);
  assert.notDeepEqual(STRIP_ORDER, [0, 1, 2, 3]);
  assert.ok(FOLDS.some((f) => f.type === 'mountain') && FOLDS.some((f) => f.type === 'valley'));
  // The last word, from the gold stamps in page order
  assert.equal([...STAMPS].sort((a, b) => a.page - b.page).map((s) => s.letter).join(''), LAST_WORD);
});

test('Act 1: flaps lift, the basket opens with 3 8 5 and holds the scissors', () => {
  const { p, go } = setup();
  ok(go('p0', 'flap', { flap: 'bush' }));
  assert.equal(p.flaps.bush, true);
  ok(go('p0', 'flap', { flap: 'bush' }));
  assert.equal(p.flaps.bush, false);
  no(go('p0', 'flap', { flap: 'tree' }), 'no-such-flap');
  no(go('p0', 'basket', { code: '12' }), 'bad-code');
  no(go('p0', 'basket', { code: '358' }), 'wrong-code');
  assert.equal(p.items.scissors, null);
  ok(go('p0', 'basket', { code: '3 8 5' }));
  assert.equal(p.items.scissors, 'basket');
  no(go('p0', 'basket', { code: '385' }), 'already-open');
});

test('Act 1: cut a key with the scissors; the mirror-image key crumples, key 2 opens the gate', () => {
  const { p, go } = setup(2);
  ok(go('p0', 'basket', { code: BASKET_CODE }));
  no(go('p0', 'cut', { key: 1 }), 'need-scissors');
  ok(go('p0', 'take', { item: 'scissors' }));
  ok(go('p0', 'cut', { key: 1 }));
  assert.equal(heldBy(p, 'p0'), 'paper-key');
  assert.equal(p.items.scissors, 'card');
  no(go('p0', 'put', { place: 'gate' }), 'wrong-key');
  assert.equal(p.items['paper-key'], null, 'a wrong key crumples');
  assert.equal(p.gate, false);
  no(go('p0', 'put', { place: 'letterbox-1' }), 'empty-hands');
  ok(go('p0', 'take', { item: 'scissors' }));
  // each key can only be cut out once
  no(go('p0', 'cut', { key: 1 }), 'already-cut');
  ok(go('p0', 'cut', { key: 3 }));
  ok(go('p1', 'take', { item: 'scissors' }));
  // one paper key at a time
  no(go('p1', 'cut', { key: GATE_KEY }), 'key-out');
  no(go('p0', 'put', { place: 'gate' }), 'wrong-key');
  ok(go('p1', 'cut', { key: GATE_KEY }));
  assert.deepEqual(p.cutKeys, [1, 3, GATE_KEY]);
  ok(go('p1', 'put', { place: 'gate' }));
  assert.equal(p.gate, true);
  assert.equal(p.act, 2);
  assert.equal(p.items['paper-key'], null, 'the key is used up once it opens the gate');
});

test('Gold stamps only count once someone has looked at them', () => {
  const { room, p, go } = setup();
  no(go('p0', 'stamp', { stamp: 0 }), 'no-stamp');
  skipTo(room, 'act2');
  assert.deepEqual(stampsFound(p), [false, false, false, false]);
  assert.equal(ok(go('p0', 'stamp', { stamp: 1 })).fresh, true);
  assert.equal(ok(go('p0', 'stamp', { stamp: 1 })).fresh, false);
  no(go('p0', 'stamp', { stamp: 2 }), 'no-stamp');
  no(go('p0', 'stamp', { stamp: 9 }), 'no-stamp');
  assert.deepEqual(stampsFound(p), [false, true, false, false]);
});

test('Act 2: letters go to the right houses only; all four bring Professor Hoot\'s reply', () => {
  const { room, p, go } = setup();
  skipTo(room, 'act2');
  ok(go('p0', 'take', { item: 'letter-hoot' }));
  no(go('p0', 'put', { place: 'letterbox-2' }), 'wrong-address');
  assert.equal(heldBy(p, 'p0'), 'letter-hoot', 'a wrong address pops the letter back to you');
  ok(go('p0', 'put', { place: 'letterbox-3' }));
  no(go('p0', 'take', { item: 'letter-hoot' }), 'cant-take');
  no(go('p0', 'clock', { hour: 8, minute: 30 }), 'clock-stuck');
  for (const id of ['letter-thimble', 'letter-bramble', 'letter-wick']) {
    ok(go('p0', 'take', { item: id }));
    ok(go('p0', 'put', { place: `letterbox-${LETTERS[id].house}` }));
  }
  assert.equal(delivered(p).length, 4);
  assert.equal(p.post, true);
  assert.equal(p.items['hoot-reply'], 'letterbox-3');
  ok(go('p0', 'take', { item: 'hoot-reply' }));
});

test('Act 2: the tower clock opens at 8:30 only', () => {
  const { room, p, go } = setup();
  skipTo(room, 'act2');
  for (const id of LETTER_IDS) { ok(go('p0', 'take', { item: id })); ok(go('p0', 'put', { place: `letterbox-${LETTERS[id].house}` })); }
  no(go('p0', 'clock', { hour: 13, minute: 0 }), 'bad-time');
  no(go('p0', 'clock', { hour: 8, minute: 31 }), 'bad-time');
  no(go('p0', 'clock', { hour: 10, minute: 30 }), 'wrong-time'); // counting the washing-line birds too
  assert.deepEqual(p.clock, { hour: 10, minute: 30 }, 'the hands stay where they were set');
  ok(go('p0', 'clock', { hour: 8, minute: 30 }));
  assert.equal(p.tower, true);
  assert.equal(p.act, 3);
  assert.equal(p.items['moon-paper'], 'tower');
  assert.equal(p.items.diagram, 'tower');
});

test('Act 3: fold the moon in the diagram\'s order, hang it, raise it, write HOME', () => {
  const { room, p, go } = setup();
  skipTo(room, 'act2');
  for (const id of LETTER_IDS) { go('p0', 'take', { item: id }); go('p0', 'put', { place: `letterbox-${LETTERS[id].house}` }); }
  ok(go('p0', 'clock', MOONRISE));
  no(go('p0', 'fold', { steps: STEPS }), 'no-paper');
  ok(go('p0', 'take', { item: 'moon-paper' }));
  ok(go('p0', 'put', { place: 'fold-table' }));
  no(go('p0', 'fold', { steps: STEPS.slice(0, 3) }), 'bad-folds');
  const wrong = STEPS.map((s, i) => (i === 1 ? { ...s, type: 'valley' } : s));
  const r = go('p0', 'fold', { steps: wrong });
  no(r, 'crumpled');
  assert.equal(r.right, 1, 'it tells how far the folding got');
  no(go('p0', 'last', { word: 'HOME' }), 'not-yet');
  ok(go('p0', 'fold', { steps: STEPS }));
  assert.equal(p.items.moon, 'fold-table');
  assert.equal(p.items['moon-paper'], null);
  no(go('p0', 'moonrise'), 'empty-hook');
  ok(go('p0', 'take', { item: 'moon' }));
  no(go('p0', 'put', { place: 'fold-table' }), 'wrong-item');
  ok(go('p0', 'put', { place: 'hook' }));
  ok(go('p0', 'moonrise'));
  assert.equal(p.items.moon, 'sky');
  no(go('p0', 'last', { word: 'HOUSE' }), 'wrong-word');
  const res = ok(go('p0', 'last', { word: ' home ' }, 9000));
  assert.equal(res.won, true);
  assert.equal(p.won, true);
  assert.equal(room.escapedAt, 9000);
  no(go('p0', 'flap', { flap: 'bush' }), 'finished');
});

test('one player can do everything; the clock starts with them', () => {
  const room = createRoom('SOLO', 'paper-moon', 1000);
  addPlayer(room, 'solo', 'Solo', undefined, undefined, 2000);
  assert.equal(room.puzzle.started, true);
  assert.equal(room.startedAt, 2000);
});

test('the room holds four; carried things go home when their carrier leaves', () => {
  const { room, p, go } = setup(4);
  assert.equal(addPlayer(room, 'p4', 'P4'), null);
  skipTo(room, 'act2');
  ok(go('p1', 'take', { item: 'letter-wick' }));
  removePlayer(room, 'p1');
  assert.equal(p.items['letter-wick'], 'post-bag');
  ok(go('p2', 'take', { item: 'letter-wick' }));
  ok(go('p2', 'put', { place: 'post-bag' }));
  assert.equal(p.items['letter-wick'], 'post-bag');
});

test('late joiners land in the village once the gate is open', () => {
  const { room } = setup(1);
  skipTo(room, 'act2');
  const pl = addPlayer(room, 'late', 'Late');
  assert.ok(pl.position[2] < 2, `spawned north of the gate: ${pl.position}`);
});

test('the bookworm only helps with what is open, and counts every new hint once', () => {
  const { room, p, go } = setup();
  assert.deepEqual(availableHints(p), ['flaps']);
  no(go('p0', 'hint', { puzzle: 'fold' }), 'no-hint');
  for (let i = 1; i <= 3; i++) assert.equal(ok(go('p0', 'hint', { puzzle: 'flaps' })).level, i);
  assert.equal(ok(go('p0', 'hint', { puzzle: 'flaps' })).level, 3);
  assert.equal(p.hintCount, 3);
  skipTo(room, 'act3');
  assert.deepEqual(availableHints(p), ['fold']);
  skipTo(room, 'moon');
  assert.deepEqual(availableHints(p), ['moon']);
  skipTo(room, 'end');
  assert.deepEqual(availableHints(p), ['last']);
  assert.deepEqual(stampsFound(p), [true, true, true, true]);
  for (const h of HINT_PUZZLES) assert.equal(h.hints.length, 3);
  for (const [id, item] of Object.entries(ITEMS)) assert.ok(item.name && item.home, id);
});

test('every sound builds: finite, not silent, within range', async () => {
  const { SOUNDS } = await import('../client/maps/paper-moon/sounds.js');
  const SR = 8000;
  for (const [name, gen] of Object.entries(SOUNDS)) {
    assert.ok(name.startsWith('pm-'), name);
    const d = gen(SR);
    assert.ok(d.length > SR * 0.05, `${name} has length`);
    let peak = 0;
    for (const v of d) { assert.ok(Number.isFinite(v), `${name} is finite`); peak = Math.max(peak, Math.abs(v)); }
    assert.ok(peak > 0.05 && peak <= 1, `${name} peak ${peak}`);
  }
});
