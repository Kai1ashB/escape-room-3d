import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, addPlayer, removePlayer, interact, chooseCharacter, KEYPAD_CODE, MAX_PLAYERS } from '../client/rooms.js';
import { CHARACTERS, characterById, playerColor } from '../client/characters.js';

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

test('rooms hold six players', () => {
  assert.equal(MAX_PLAYERS, 6);
  assert.ok(CHARACTERS.length >= MAX_PLAYERS);
});

test('characters have unique ids, names and colours', () => {
  for (const key of ['id', 'name', 'color']) assert.equal(new Set(CHARACTERS.map((c) => c[key])).size, CHARACTERS.length, key);
  for (const c of CHARACTERS) {
    assert.match(c.color, /^#[0-9a-f]{6}$/);
    assert.ok(typeof c.tagline === 'string' && c.tagline.length > 0, `${c.id} has a tagline`);
  }
});

test('characters are unique within a room, even when everyone asks for the same one', () => {
  const room = createRoom('ABC');
  for (let i = 0; i < MAX_PLAYERS; i++) addPlayer(room, `p${i}`, `P${i}`, 'ember');
  const chars = [...room.players.values()].map((p) => p.character);
  assert.equal(new Set(chars).size, MAX_PLAYERS);
  for (const p of room.players.values()) assert.equal(p.color, characterById(p.character).color);
});

test('a taken or invalid request falls back to the first free character', () => {
  const room = createRoom('ABC');
  assert.equal(addPlayer(room, 'a', 'A', 'sky').character, 'sky');
  assert.equal(addPlayer(room, 'b', 'B', 'sky').character, 'ember');
  assert.equal(addPlayer(room, 'c', 'C', 'bogus').character, 'jade');
  assert.equal(addPlayer(room, 'd', 'D').character, 'sunny');
  removePlayer(room, 'a');
  assert.equal(addPlayer(room, 'e', 'E', 'frost').character, 'frost');
  assert.equal(addPlayer(room, 'f', 'F', 'jade').character, 'sky'); // freed by the player who left
});

test('switching character: free works, taken and unknown are refused', () => {
  const room = createRoom('ABC');
  addPlayer(room, 'a', 'A', 'ember');
  addPlayer(room, 'b', 'B', 'sky');
  assert.deepEqual(chooseCharacter(room, 'a', 'orchid'), { ok: true });
  assert.equal(room.players.get('a').character, 'orchid');
  assert.equal(room.players.get('a').color, characterById('orchid').color);
  assert.equal(chooseCharacter(room, 'a', 'sky').reason, 'character-taken');
  assert.equal(chooseCharacter(room, 'a', 'nobody').reason, 'unknown-character');
  assert.equal(chooseCharacter(room, 'zz', 'frost').reason, 'not-in-room');
  assert.ok(chooseCharacter(room, 'a', 'orchid').ok, 'choosing your own character again is fine');
  assert.ok(chooseCharacter(room, 'b', 'ember').ok, 'a character freed by a switch can be taken');
  assert.equal(room.players.get('a').character, 'orchid');
});

test('spawn points are distinct for every character, whatever order players arrive in', () => {
  const room = createRoom('ABC');
  for (const c of [...CHARACTERS].reverse()) addPlayer(room, c.id, c.name, c.id);
  assert.equal(new Set([...room.players.values()].map((p) => p.position.join(','))).size, CHARACTERS.length);
});

test('player colour follows the character and tolerates unknown fields', () => {
  assert.equal(playerColor({ character: 'sky', crouching: true }), characterById('sky').color);
  assert.equal(playerColor({ color: '#123456' }), '#123456');
});
