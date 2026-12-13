import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, addPlayer, removePlayer, interact, KEYPAD_CODE, MAX_PLAYERS } from '../client/rooms.js';

test('players get distinct colours and the room caps at MAX_PLAYERS', () => {
  const room = createRoom('ABC');
  const colors = new Set();
  for (let i = 0; i < MAX_PLAYERS; i++) colors.add(addPlayer(room, `p${i}`, `P${i}`).color);
  assert.equal(colors.size, MAX_PLAYERS);
  assert.equal(addPlayer(room, 'extra', 'Extra'), null);
});

test('the door needs the keypad code and the key holder', () => {
  const room = createRoom('ABC');
  addPlayer(room, 'a', 'A');
  addPlayer(room, 'b', 'B');

  assert.equal(interact(room, 'a', 'open-door').reason, 'keypad-locked');
  assert.equal(interact(room, 'a', 'enter-code', { code: '0000' }).reason, 'wrong-code');
  assert.ok(interact(room, 'b', 'enter-code', { code: KEYPAD_CODE }).ok);
  assert.ok(interact(room, 'a', 'pickup-key').ok);
  assert.equal(interact(room, 'b', 'pickup-key').reason, 'key-taken');
  assert.equal(interact(room, 'b', 'open-door').reason, 'need-key');
  assert.ok(interact(room, 'a', 'open-door').ok);
  assert.ok(room.escapedAt);
});

test('the key drops when its holder leaves', () => {
  const room = createRoom('ABC');
  addPlayer(room, 'a', 'A');
  interact(room, 'a', 'pickup-key');
  removePlayer(room, 'a');
  assert.equal(room.puzzle.keyPickedUpBy, null);
});

test('each player gets a different spawn point', () => {
  const room = createRoom('ABC');
  const spawns = new Set();
  for (let i = 0; i < MAX_PLAYERS; i++) spawns.add(addPlayer(room, `p${i}`, `P${i}`).position.join(','));
  assert.equal(spawns.size, MAX_PLAYERS);
});
