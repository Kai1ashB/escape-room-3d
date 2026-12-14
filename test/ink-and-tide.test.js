import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, addPlayer, removePlayer, interact, MAX_PLAYERS } from '../client/rooms.js';
import { availableHints, heldBy, skipTo, info, act, isDamp, screenSolved, HOLD_TARGETS } from '../client/maps/ink-and-tide/rules.js';
import {
  CRESTS, CREST_CODE, SEASONS, VIEWS, PANELS, FACES, RIGHT_FACE, SCREEN_START, KEY_BLOCKS, RIGHT_KEY, SKETCH, COLOUR_BLOCKS, MIXES,
  LIGHT_ORDER, DESIGN_COLOURS, INK_SOLUTIONS, RIGHT_INKS, PASSES, PIGMENTS, BELLS, BELL_SEEN_FROM, DAMP_SECONDS, RUB_SECONDS, STORY,
  HINT_PUZZLES, ITEMS, tideText, tideLevel, mixOf,
} from '../client/maps/ink-and-tide/data.js';
import { mapById, MAP_IDS } from '../client/maps/index.js';

function setup(n = 3) {
  const room = createRoom('TIDE', 'ink-and-tide', 1000);
  for (let i = 0; i < n; i++) addPlayer(room, `p${i}`, `P${i}`, undefined, undefined, 1000 + i);
  const go = (id, action, payload, now = 5000) => interact(room, id, action, payload, now);
  return { room, p: room.puzzle, go };
}
const ok = (r) => { assert.ok(r.ok, JSON.stringify(r)); return r; };
const no = (r, reason) => { assert.equal(r.ok, false, JSON.stringify(r)); assert.equal(r.reason, reason); };
const carry = (go, id, item, place, now) => { ok(go(id, 'take', { item }, now)); return go(id, 'put', { place }, now); };

test('map registry: Ink & Tide is a woodblock map for 3-8 players, difficulty 8, about 50 minutes', () => {
  assert.ok(MAP_IDS.includes('ink-and-tide'));
  assert.equal(mapById('ink-and-tide').info.look, 'woodblock');
  assert.deepEqual([info.difficulty, info.minPlayers, info.maxPlayers, info.minutes], [8, 3, 8, 50]);
  assert.ok(info.maxPlayers <= MAX_PLAYERS);
});

test('the answers in the data hang together', () => {
  // Low water: one view per season at low water, and its crest; seven views, seven crests
  assert.equal(VIEWS.length, 7);
  assert.equal(new Set(VIEWS.map((v) => v.crest)).size, 7);
  for (const s of SEASONS) assert.equal(VIEWS.filter((v) => v.season === s && v.tide === 'low').length, 1, s);
  assert.deepEqual(CREST_CODE, ['crane', 'wave', 'boat', 'plum']);
  assert.ok(CREST_CODE.every((c) => CRESTS.includes(c)));
  assert.notDeepEqual(VIEWS.filter((v) => v.tide === 'low').map((v) => v.crest), CREST_CODE, 'line order is not the answer');
  assert.ok(STORY.crestTag.includes('low water'));
  // The screen: starts unsolved, three faces, the room is right
  assert.equal(SCREEN_START.length, PANELS);
  assert.ok(!screenSolved(SCREEN_START));
  assert.equal(FACES[RIGHT_FACE], 'room');
  assert.ok(STORY.screenTag.includes('workshop'));
  // The key block: exactly one mirrored carving of the true design; the trap looks like the sketch
  assert.equal(RIGHT_KEY, 'block-1');
  assert.equal(Object.values(KEY_BLOCKS).filter((b) => b.mirrored && b.design === 'true').length, 1);
  assert.ok(Object.values(KEY_BLOCKS).some((b) => !b.mirrored && b.design === 'true'), 'the trap block');
  assert.equal(SKETCH.lanterns, 5);
  assert.ok(STORY.chart.some((l) => l.includes('backwards')));
  // The colours: every part under exactly two blocks, one solution, mixes from the chart
  for (const part of Object.keys(DESIGN_COLOURS)) assert.equal(Object.values(COLOUR_BLOCKS).filter((ps) => ps.includes(part)).length, 2, part);
  assert.equal(INK_SOLUTIONS.length, 1, 'exactly one way to ink the blocks');
  assert.deepEqual(RIGHT_INKS, { cloud: 'vermilion', wave: 'indigo', lamp: 'yellow' });
  for (const [pair, colour] of Object.entries(MIXES)) assert.ok(STORY.chart.some((l) => l.includes(colour)), pair);
  assert.equal(mixOf('yellow', 'indigo'), 'green');
  assert.deepEqual(PASSES, [['block-1', 'sumi'], ['lamp', 'yellow'], ['cloud', 'vermilion'], ['wave', 'indigo']]);
  assert.deepEqual(LIGHT_ORDER, ['yellow', 'vermilion', 'indigo']);
  for (const [, pig] of PASSES) assert.ok(pig in PIGMENTS);
  // The bells: four, each seen from somewhere
  assert.equal(BELLS.length, 4);
  for (const b of BELLS) assert.ok(BELL_SEEN_FROM[b]);
  assert.equal(new Set(Object.values(BELL_SEEN_FROM)).size, 3, 'three places to watch from');
  // Hints: three each
  for (const hp of HINT_PUZZLES) assert.equal(hp.hints.length, 3, hp.id);
  // The timer is the tide
  assert.equal(tideText(0), 'TIDE 0 / 8');
  assert.equal(tideText(25 * 60000), 'TIDE 4 / 8');
  assert.equal(tideText(60 * 60000), 'HIGH WATER · THE TIDE TURNS');
  assert.equal(tideLevel(100 * 60000), 8);
});

test('everyone starts in the Print Room; the tide starts with the third; eight fit', () => {
  const room = createRoom('TIDE', 'ink-and-tide', 1000);
  for (let i = 0; i < 8; i++) {
    addPlayer(room, `p${i}`, `P${i}`, undefined, undefined, 1000 + i);
    if (i === 1) assert.equal(room.startedAt, null, 'two is not enough');
  }
  assert.equal(room.startedAt, 1002);
  const spots = [...room.players.values()].map((pl) => pl.position);
  assert.equal(new Set(spots.map((s) => s.join())).size, 8);
  for (const [x, , z] of spots) assert.ok(x > -8 && x < 8 && z > -6 && z < 0, 'in the Print Room');
});

test('Act 1: the crest lock takes the four low-water crests', () => {
  const { p, go } = setup();
  no(go('p0', 'crests', { crests: ['crane', 'wave', 'boat'] }), 'bad-code');
  no(go('p0', 'crests', { crests: ['crane', 'wave', 'boat', 'nope'] }), 'bad-code');
  no(go('p0', 'crests', { crests: ['crane', 'wave', 'plum', 'boat'] }), 'wrong-code');
  no(go('p0', 'crests', { crests: ['fan', 'moon', 'pine', 'plum'] }), 'wrong-code'); // the high-water views
  ok(go('p0', 'crests', { crests: CREST_CODE }));
  assert.ok(p.doors.carving);
  assert.equal(p.act, 1, 'the deck is still shut');
  no(go('p0', 'crests', { crests: CREST_CODE }), 'already-open');
});

test('Act 1: the screen gives up the brass key; the key opens the deck', () => {
  const { p, go } = setup();
  no(go('p0', 'turn', { panel: 6 }), 'bad-panel');
  assert.equal(p.items['deck-key'], null, 'hidden till the screen is right');
  // turn every panel round to the room
  let solved = null;
  for (let i = 0; i < PANELS; i++) while (p.screen[i] !== RIGHT_FACE) { const r = ok(go('p1', 'turn', { panel: i })); if (r.solved) solved = r; }
  assert.ok(solved && p.screenDone);
  assert.equal(p.items['deck-key'], 'jar-indigo');
  // still turns afterwards (to look at painting B); the key stays found
  ok(go('p1', 'turn', { panel: 0 }));
  assert.equal(p.screen[0], (RIGHT_FACE + 1) % FACES.length);
  assert.ok(p.screenDone);
  no(go('p2', 'put', { place: 'lock-deck' }), 'empty-hands');
  ok(go('p2', 'take', { item: 'deck-key' }));
  ok(go('p2', 'put', { place: 'lock-deck' }));
  assert.ok(p.doors.deck && p.items['deck-key'] === null);
  ok(go('p0', 'crests', { crests: CREST_CODE }));
  assert.equal(p.act, 2);
});

test('the key block: only Block 1; the trap block that matches the sketch is refused', () => {
  const { room, p, go } = setup();
  skipTo(room, 'act2');
  ok(go('p0', 'take', { item: 'block-2' }));
  no(go('p0', 'put', { place: 'press' }), 'not-the-bay');
  assert.equal(heldBy(p, 'p0'), 'block-2', 'you keep it');
  ok(go('p0', 'put', { place: 'mirror' })); // look at it in the mirror
  assert.equal(p.items['block-2'], 'mirror');
  no(carry(go, 'p1', 'block-1', 'mirror'), 'place-full');
  ok(go('p1', 'put-back'));
  for (const b of ['block-3', 'block-4']) { no(carry(go, 'p1', b, 'press'), 'not-the-bay'); ok(go('p1', 'put-back')); }
  const r = ok(carry(go, 'p1', 'block-1', 'press'));
  assert.ok(r.key && p.keyBlock);
  assert.equal(p.act, 2, 'the box is still shut');
});

test('the bells answer in a new order each ring; the box opens to the latest', () => {
  const { room, p } = setup();
  skipTo(room, 'act2');
  const go = (id, action, payload, now = 5000, rnd) => act(room, id, action, payload, now, rnd);
  no(go('p0', 'box', { order: BELLS }), 'no-ring');
  let s = 0.1;
  const rnd = () => { s = (s * 7.31 + 0.37) % 1; return s; };
  ok(go('p0', 'ring', {}, 6000, rnd));
  const first = [...p.bells];
  assert.deepEqual([...first].sort(), [...BELLS].sort());
  assert.equal(p.rungAt, 6000);
  ok(go('p0', 'ring', {}, 9000, rnd));
  const second = [...p.bells];
  assert.notDeepEqual(first, second, 'a new order');
  no(go('p1', 'box', { order: first }), 'wrong-code');
  no(go('p1', 'box', { order: [second[0], second[0], second[2], second[3]] }), 'bad-code');
  ok(go('p1', 'box', { order: second }));
  assert.ok(p.box && p.items.sheet === 'box' && p.items.seal === 'box');
  // with the key block already on the press, that's Act 3
  const b = setup();
  skipTo(b.room, 'act2');
  ok(carry(b.go, 'p0', 'block-1', 'press'));
  ok(b.go('p0', 'ring', {}));
  ok(b.go('p1', 'box', { order: b.p.bells }));
  assert.equal(b.p.act, 3);
});

test('inking: a block or the seal on the inking table takes a pigment', () => {
  const { room, p, go } = setup();
  skipTo(room, 'act3');
  no(go('p0', 'ink', { pigment: 'yellow' }), 'nothing-to-ink');
  ok(carry(go, 'p0', 'lamp', 'inking'));
  no(go('p0', 'ink', { pigment: 'gold' }), 'bad-pigment');
  ok(go('p0', 'ink', { pigment: 'yellow' }));
  assert.equal(p.inks.lamp, 'yellow');
  no(carry(go, 'p1', 'cloud', 'inking'), 'place-full');
  ok(go('p1', 'put-back'));
  no(carry(go, 'p1', 'sheet', 'inking'), 'wrong-item');
});

test('the press: damp sheet, two people, four passes in order; mistakes spoil the sheet', () => {
  const { room, p, go } = setup();
  skipTo(room, 'act3');
  let t = 10000;
  const ink = (block, pigment) => {
    if (p.items[block] === 'press') { ok(go('p2', 'take', { item: block }, t)); } else ok(go('p2', 'take', { item: block }, t));
    ok(go('p2', 'put', { place: 'inking' }, t));
    ok(go('p2', 'ink', { pigment }, t));
    ok(go('p2', 'take', { item: block }, t));
  };
  const onPress = (block) => {
    const there = Object.keys(p.items).find((k) => p.items[k] === 'press');
    if (there && there !== block) { ok(go('p1', 'take', { item: there }, t)); ok(go('p1', 'put-back', {}, t)); }
    if (p.items[block] !== 'press') ok(go('p2', 'put', { place: 'press' }, t));
  };
  const rub = () => {
    ok(go('p0', 'hold-start', { target: 'paper' }, t));
    ok(go('p1', 'hold-start', { target: 'baren' }, t));
    t += RUB_SECONDS * 1000;
    return go('p1', 'rub-check', {}, t);
  };
  // a dry sheet can't go on the press
  ok(go('p0', 'take', { item: 'sheet' }, t));
  no(go('p0', 'put', { place: 'kento' }, t), 'dry-sheet');
  ok(go('p0', 'put', { place: 'tub' }, t));
  assert.ok(isDamp(p, t));
  ok(go('p0', 'take', { item: 'sheet' }, t));
  ok(go('p0', 'put', { place: 'kento' }, t));
  // the key block is on the press but not inked
  no(rub(), 'no-ink');
  // one person can't hold and rub
  ok(go('p1', 'hold-end', { target: 'baren' }, t));
  ok(go('p0', 'hold-start', { target: 'baren' }, t));
  no(go('p0', 'rub-check', {}, t + 4000), 'need-two');
  ok(go('p0', 'hold-end', { target: 'baren' }, t));
  // ink the key block in sumi and print it
  ink('block-1', 'sumi'); onPress('block-1');
  ok(go('p0', 'hold-start', { target: 'paper' }, t));
  ok(go('p1', 'hold-start', { target: 'baren' }, t));
  no(go('p1', 'rub-check', {}, t + 1000), 'keep-rubbing');
  t += RUB_SECONDS * 1000;
  let r = ok(go('p1', 'rub-check', {}, t));
  assert.equal(r.pass, 1);
  assert.equal(p.inks['block-1'], null, 'the ink went onto the paper');
  // wrong order: Cloud (vermilion) before Lamp (yellow) turns it to mud
  ink('cloud', 'vermilion'); onPress('cloud');
  r = go('p1', 'rub-check', {}, t += RUB_SECONDS * 1000);
  no(r, 'spoiled');
  assert.equal(r.why, 'order');
  assert.ok(r.changed, 'a spoiled sheet is still sent to everyone');
  assert.ok(p.items.sheet === 'box' && p.layers.length === 0 && p.damp === null && p.spoiled === 1);
  // a fresh sheet; wrong colour this time
  const lay = () => { ok(go('p0', 'hold-end', { target: 'paper' }, t)); ok(carry(go, 'p0', 'sheet', 'tub', t)); ok(carry(go, 'p0', 'sheet', 'kento', t)); ok(go('p0', 'hold-start', { target: 'paper' }, t)); };
  lay();
  ink('block-1', 'sumi'); onPress('block-1');
  ok(go('p1', 'rub-check', {}, t += RUB_SECONDS * 1000));
  ink('lamp', 'rose'); onPress('lamp');
  r = go('p1', 'rub-check', {}, t += RUB_SECONDS * 1000);
  no(r, 'spoiled');
  assert.equal(r.why, 'colour');
  // the sheet dries if it takes too long
  lay();
  ink('block-1', 'sumi'); onPress('block-1');
  t += DAMP_SECONDS * 1000;
  no(go('p1', 'rub-check', {}, t), 'dried');
  assert.equal(p.items.sheet, 'kento', 'still on the press, just dry');
  ok(go('p0', 'hold-end', { target: 'paper' }, t));
  ok(go('p0', 'take', { item: 'sheet' }, t));
  ok(go('p0', 'put', { place: 'tub' }, t));
  ok(carry(go, 'p0', 'sheet', 'kento', t));
  ok(go('p0', 'hold-start', { target: 'paper' }, t));
  // all four, right (a pass that finds the sheet dry leaves the ink on the block)
  ink('block-1', 'sumi'); onPress('block-1');
  ok(go('p1', 'rub-check', {}, t += RUB_SECONDS * 1000));
  for (const [block, pig] of PASSES.slice(1)) { ink(block, pig); onPress(block); r = ok(go('p1', 'rub-check', {}, t += RUB_SECONDS * 1000)); }
  assert.ok(r.printed && p.printed && p.layers.length === 4);
  no(go('p0', 'take', { item: 'sheet' }, t), 'leave-print');
});

test('the seal signs in vermilion and ends the game', () => {
  const { room, p, go } = setup();
  skipTo(room, 'act3');
  ok(carry(go, 'p0', 'seal', 'inking'));
  ok(go('p0', 'ink', { pigment: 'vermilion' }));
  ok(go('p0', 'take', { item: 'seal' }));
  no(go('p0', 'put', { place: 'kento' }), 'not-printed');
  skipTo(room, 'printed');
  ok(carry(go, 'p0', 'seal', 'inking'));
  ok(go('p0', 'ink', { pigment: 'indigo' }));
  ok(go('p0', 'take', { item: 'seal' }));
  no(go('p0', 'put', { place: 'kento' }), 'seal-red');
  ok(go('p0', 'put', { place: 'inking' }));
  ok(go('p0', 'ink', { pigment: 'vermilion' }));
  ok(go('p0', 'take', { item: 'seal' }));
  const r = ok(go('p0', 'put', { place: 'kento' }, 99000));
  assert.ok(r.won && p.won);
  assert.equal(room.escapedAt, 99000);
  no(go('p1', 'turn', { panel: 0 }), 'finished');
});

test('leaving drops what you carried and lets go of the press', () => {
  const { room, p, go } = setup(4);
  skipTo(room, 'act3');
  ok(go('p3', 'take', { item: 'cloud' }));
  ok(go('p3', 'hold-start', { target: 'baren' }));
  removePlayer(room, 'p3');
  assert.equal(p.items.cloud, ITEMS.cloud.home);
  for (const t of HOLD_TARGETS) assert.equal(p.holds[t], null);
});

test('hints follow the story', () => {
  const { room, p, go } = setup();
  assert.deepEqual(availableHints(p), ['seasons', 'screen']);
  no(go('p0', 'hint', { puzzle: 'print' }), 'no-hint');
  ok(go('p0', 'hint', { puzzle: 'seasons' }));
  ok(go('p0', 'hint', { puzzle: 'seasons' }));
  assert.equal(p.hints.seasons, 2);
  skipTo(room, 'act2');
  assert.deepEqual(availableHints(p), ['mirror', 'colours', 'bells', 'print']);
  skipTo(room, 'printed');
  assert.deepEqual(availableHints(p), ['seal']);
  assert.equal(p.hintCount, 2);
});

test('every sound builds: finite, not silent, within range', async () => {
  const { SOUNDS } = await import('../client/maps/ink-and-tide/sounds.js');
  const SR = 8000;
  for (const [name, gen] of Object.entries(SOUNDS)) {
    assert.ok(name.startsWith('it-'), name);
    const d = gen(SR);
    assert.ok(d.length > SR * 0.05, `${name} has length`);
    let peak = 0;
    for (const v of d) { assert.ok(Number.isFinite(v), `${name} is finite`); peak = Math.max(peak, Math.abs(v)); }
    assert.ok(peak > 0.05 && peak <= 1, `${name} peak ${peak}`);
  }
});
