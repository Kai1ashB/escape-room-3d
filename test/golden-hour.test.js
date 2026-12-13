import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, addPlayer, removePlayer, interact, snapshot } from '../client/rooms.js';
import { availableHints, heldBy, signalStrength, roofOpen, skipTo, info } from '../client/maps/golden-hour/rules.js';
import { HATCH_CODE, MIX, MELODY, MUSIC_BOX, DISCS, LIGHTHOUSE_BEARING, crosswordAnswer, RECORDS, ITEMS } from '../client/maps/golden-hour/data.js';
import { mapById, sanitizeMap, DEFAULT_MAP } from '../client/maps/index.js';

function setup(n = 2) {
  const room = createRoom('GOLD', 'golden-hour', 1000);
  const ids = [];
  for (let i = 0; i < n; i++) { ids.push(`p${i}`); addPlayer(room, `p${i}`, `P${i}`, undefined, undefined, 1000 + i); }
  const go = (id, action, payload, now = 5000) => interact(room, id, action, payload, now);
  return { room, p: room.puzzle, ids, go };
}
const ok = (r) => { assert.ok(r.ok, JSON.stringify(r)); return r; };
const no = (r, reason) => { assert.equal(r.ok, false); assert.equal(r.reason, reason); };

// Turns every disc until it's at its target
function solveSuncatcher(go, id, p) {
  DISCS.forEach((d, i) => { while (p.discs[i] !== d.target) ok(go(id, 'turn-disc', { disc: i })); });
}

test('map registry: golden hour is the default, 2-6 players, difficulty 8', () => {
  assert.equal(DEFAULT_MAP, 'golden-hour');
  assert.equal(sanitizeMap('nope'), 'golden-hour');
  assert.equal(mapById('golden-hour').info.difficulty, 8);
  assert.deepEqual([info.minPlayers, info.maxPlayers, info.minutes], [2, 6, 45]);
});

test('players alternate between the lounge and the booth; the clock starts with the second', () => {
  const room = createRoom('GOLD', 'golden-hour', 1000);
  addPlayer(room, 'a', 'A', 'ember', undefined, 2000);
  assert.equal(room.startedAt, null, 'no clock with one player');
  assert.equal(room.puzzle.started, false);
  addPlayer(room, 'b', 'B', 'sky', undefined, 3000);
  assert.equal(room.startedAt, 3000);
  for (const [id, c] of [['c', 'jade'], ['d', 'sunny'], ['e', 'orchid'], ['f', 'frost']]) addPlayer(room, id, id, c);
  const sides = [...room.players.values()].map((p) => p.side);
  assert.deepEqual(sides, ['lounge', 'booth', 'lounge', 'booth', 'lounge', 'booth']);
  const lounge = [...room.players.values()].filter((p) => p.side === 'lounge');
  assert.ok(lounge.every((p) => p.position[0] < 4), 'lounge spawns are west of the glass');
  assert.ok([...room.players.values()].filter((p) => p.side === 'booth').every((p) => p.position[0] > 4), 'booth spawns are east of it');
  assert.equal(new Set([...room.players.values()].map((p) => p.position.join())).size, 6, 'nobody spawns inside anyone');
  assert.equal(addPlayer(room, 'g', 'G'), null, 'six is the most');
  // Someone from the booth leaves: the next player fills the booth
  removePlayer(room, 'b');
  assert.equal(addPlayer(room, 'h', 'H').side, 'booth');
});

test('a full two-player run, start to finish', () => {
  const { room, p, go } = setup(2);
  const [L, B] = ['p0', 'p1'];

  // Act 1 · Suncatcher → hatch code
  no(go(B, 'hatch-code', { code: '4721' }), 'wrong-code');
  solveSuncatcher(go, L, p);
  assert.ok(p.suncatcher);
  ok(go(B, 'hatch-code', { code: HATCH_CODE }));
  // Under and over: swap the key and the mouse through the hatch (it holds one thing)
  ok(go(L, 'take', { item: 'brass-key' }));
  no(go(L, 'take', { item: 'record:slow-tides' }), 'hands-full');
  ok(go(B, 'take', { item: 'toy-mouse' }));
  ok(go(L, 'put', { place: 'hatch' }));
  no(go(B, 'put', { place: 'hatch' }), 'hatch-full');
  no(go(B, 'take', { item: 'brass-key' }), 'hands-full'); // B still holds the mouse
  assert.equal(heldBy(p, B), 'toy-mouse');
  ok(go(B, 'put-back'));
  assert.equal(p.items['toy-mouse'], 'speakers');
  ok(go(B, 'take', { item: 'brass-key' }));
  no(go(B, 'set-tempo', { bpm: 84 }), 'cover-locked');
  no(go(B, 'put', { place: 'biscuit' }), 'wrong-item');
  ok(go(B, 'put', { place: 'drum-cover' }));
  ok(go(B, 'take', { item: 'toy-mouse' }));
  ok(go(B, 'put', { place: 'hatch' }));
  ok(go(L, 'take', { item: 'toy-mouse' }));
  // Biscuit purrs once he has his mouse; the drum machine wants his tempo
  ok(go(L, 'put', { place: 'biscuit' }));
  assert.equal(p.biscuit, 'playing');
  assert.equal(ok(go(B, 'set-tempo', { bpm: 80 })).ejected, false);
  assert.equal(ok(go(B, 'set-tempo', { bpm: 84 })).ejected, true);
  ok(go(B, 'take', { item: 'tape-drums' }));
  no(go(B, 'put', { place: 'deck-keys' }), 'wrong-slot');
  ok(go(B, 'put', { place: 'deck-drums' }));
  assert.equal(p.act, 2);
  assert.ok(p.boothDoor && p.trapdoor);
  assert.equal(p.biscuit, 'bass-case');

  // Act 2 · Keys: the songbook page, then the piano
  ok(go(L, 'take', { item: 'songbook-page' }));
  for (const note of ['G', 'E', 'A', 'C']) ok(go(L, 'piano', { note })); // a wrong note resets
  assert.equal(p.items['tape-keys'], null);
  let last;
  for (const note of MELODY) last = ok(go(L, 'piano', { note }));
  assert.equal(last.solved, true);
  ok(go(L, 'put-back'));
  assert.equal(p.items['songbook-page'], 'bookcase-top');
  ok(go(L, 'take', { item: 'tape-keys' }));
  ok(go(L, 'put', { place: 'deck-keys' }));

  // Bass: the crossword says TIDES → Slow Tides at 45 gets Biscuit off the case
  assert.equal(crosswordAnswer(), 'TIDES');
  no(go(B, 'take', { item: 'tape-bass' }), 'cant-take');
  ok(go(B, 'take', { item: 'record:slow-tides' }));
  assert.equal(ok(go(B, 'put', { place: 'record-player' })).biscuit, 'grumble', 'at 33 he grumbles');
  assert.equal(p.biscuit, 'bass-case');
  assert.equal(ok(go(B, 'record-speed')).biscuit, 'leaves', 'at 45 he gets up');
  assert.equal(p.biscuit, 'window');
  ok(go(B, 'take', { item: 'tape-bass' }));
  ok(go(B, 'put', { place: 'deck-bass' }));

  // Vocal: find the box by ear, then two people wind it together
  assert.equal(ok(go(L, 'open-box', { box: 0 })).musicBox, false);
  assert.equal(ok(go(L, 'open-box', { box: MUSIC_BOX })).musicBox, true);
  ok(go(L, 'hold-start', { target: 'duet-left' }, 10000));
  no(go(L, 'duet-check', {}, 13500), 'need-two');
  ok(go(L, 'hold-start', { target: 'duet-right' }, 10000)); // one player can't hold both
  assert.equal(p.holds['duet-left'], null);
  ok(go(B, 'hold-start', { target: 'duet-left' }, 11000));
  no(go(L, 'duet-check', {}, 12000), 'keep-winding');
  ok(go(B, 'duet-check', {}, 14000));
  ok(go(B, 'take', { item: 'tape-vocal' }));
  ok(go(B, 'put', { place: 'deck-vocal' }));
  assert.equal(p.act, 3);

  // Act 3 · the mix, the roof hatch, the broadcast
  no(go(L, 'hold-start', { target: 'roof-hatch' }), 'hatch-latched');
  MIX.forEach((v, ch) => { if (ch < 3) ok(go(B, 'set-fader', { ch, value: v })); });
  assert.equal(p.mix, false);
  assert.equal(ok(go(B, 'set-fader', { ch: 3, value: MIX[3] })).mixed, true);
  assert.equal(p.roofHatch, 'closed');
  no(go(B, 'prop-hatch'), 'hatch-shut');
  ok(go(L, 'hold-start', { target: 'roof-hatch' }));
  assert.ok(roofOpen(p));
  no(go(L, 'prop-hatch'), 'hatch-shut'); // the holder can't also be up top
  ok(go(B, 'prop-hatch'));
  no(go(L, 'hold-end', { target: 'roof-hatch' }), 'not-holding'); // propping took it off their hands
  assert.ok(roofOpen(p));
  no(go(B, 'broadcast'), 'static');
  ok(go(B, 'set-freq', { value: '47.21' }));
  no(go(B, 'broadcast'), 'weak-signal');
  const weak = signalStrength(p);
  while (Math.abs(p.antenna - LIGHTHOUSE_BEARING) > 5) ok(go(L, 'turn-antenna', { dir: 1 }));
  assert.ok(signalStrength(p) > 0.9 && weak < 0.5, `signal ${weak} → ${signalStrength(p)}`);
  ok(go(B, 'broadcast', {}, 99000));
  assert.ok(p.onAir);
  assert.equal(room.escapedAt, 99000);
  assert.equal(p.biscuit, 'roof');
  no(go(L, 'turn-disc', { disc: 0 }), 'finished');
  assert.equal(p.hintCount, 0);
});

test('items: leavers drop what they carry back home; put-back; hatch lock', () => {
  const { p, go, room } = setup(2);
  no(go('p0', 'put', { place: 'hatch' }), 'empty-hands');
  ok(go('p0', 'take', { item: 'record:low-tide' }));
  no(go('p0', 'put', { place: 'hatch' }), 'hatch-locked');
  no(go('p1', 'take', { item: 'record:low-tide' }), 'cant-take');
  removePlayer(room, 'p0');
  assert.equal(p.items['record:low-tide'], 'crate');
  no(go('p1', 'take', { item: 'tape-drums' }), 'cant-take'); // still hidden
  no(go('p1', 'take', { item: 'nonsense' }), 'no-such-item');
  assert.equal(Object.keys(ITEMS).filter((k) => k.startsWith('record:')).length, RECORDS.length);
});

test("Biscuit only gets off the case for his favourite, at the speed it was cut", () => {
  const { p, room, go } = setup(2);
  skipTo(room, 'act2');
  for (const r of RECORDS.filter((r) => r.id !== 'slow-tides')) {
    ok(go('p0', 'take', { item: `record:${r.id}` }));
    ok(go('p0', 'put', { place: 'record-player' }));
    for (let i = 0; i < 3; i++) ok(go('p0', 'record-speed'));
    assert.equal(p.biscuit, 'bass-case', r.title);
    ok(go('p0', 'take', { item: `record:${r.id}` }));
    ok(go('p0', 'put', { place: 'crate' }));
  }
  assert.equal(p.items['tape-bass'], null);
});

test('hints: three levels per puzzle, only for puzzles you can work on, counted', () => {
  const { p, room, go } = setup(2);
  assert.deepEqual(availableHints(p), ['suncatcher']);
  no(go('p0', 'hint', { puzzle: 'mix' }), 'no-hint');
  for (let i = 1; i <= 3; i++) assert.equal(ok(go('p0', 'hint', { puzzle: 'suncatcher' })).level, i);
  assert.equal(ok(go('p1', 'hint', { puzzle: 'suncatcher' })).level, 3, 'asking again repeats the answer');
  assert.equal(p.hintCount, 3);
  skipTo(room, 'act2');
  assert.deepEqual(availableHints(p), ['keys', 'bass', 'vocal']);
  skipTo(room, 'act3');
  assert.deepEqual(availableHints(p), ['mix']);
  skipTo(room, 'roof');
  assert.deepEqual(availableHints(p), ['broadcast']);
  assert.equal(snapshot(room).map, 'golden-hour');
});

test('a held roof hatch closes again when its holder lets go or leaves', () => {
  const { p, room, go } = setup(3);
  skipTo(room, 'act3');
  MIX.forEach((value, ch) => ok(go('p0', 'set-fader', { ch, value })));
  ok(go('p0', 'hold-start', { target: 'roof-hatch' }));
  no(go('p1', 'hold-start', { target: 'roof-hatch' }), 'someone-else');
  ok(go('p0', 'hold-end', { target: 'roof-hatch' }));
  assert.equal(roofOpen(p), false);
  ok(go('p1', 'hold-start', { target: 'roof-hatch' }));
  removePlayer(room, 'p1');
  assert.equal(roofOpen(p), false);
});

test('before Act 2, if one side of the glass empties, the stuck booth door gives way', () => {
  const { room, p } = setup(3); // p0 lounge, p1 booth, p2 lounge
  assert.equal(room.players.get('p1').side, 'booth');
  removePlayer(room, 'p2');
  assert.equal(p.boothDoor, false, 'both sides still have someone');
  removePlayer(room, 'p1');
  assert.equal(p.boothDoor, true, 'the booth is empty: the door opens');
  assert.equal(p.act, 1, "it's still Act 1");
  assert.equal(p.trapdoor, false);
});
