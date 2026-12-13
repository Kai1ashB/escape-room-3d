import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RoomHost } from '../client/room-host.js';
import { KEYPAD_CODE } from '../client/rooms.js';

// A fake transport that records what each player receives
function setup() {
  const inbox = new Map();
  const deliver = (id, msg) => { if (!inbox.has(id)) inbox.set(id, []); inbox.get(id).push(msg); };
  const host = new RoomHost('ABCDE', {
    send: deliver,
    broadcast: (msg, except) => { for (const id of host.room.players.keys()) if (id !== except) deliver(id, msg); },
  });
  const last = (id, t) => inbox.get(id)?.filter((m) => m.t === t).at(-1);
  return { host, inbox, last };
}

test('joining welcomes the player and tells the others', () => {
  const { host, last } = setup();
  host.handle('a', { t: 'join', name: 'Ann' });
  host.handle('b', { t: 'join', name: 'Bo' });
  assert.equal(last('b', 'welcome').state.players.length, 2);
  assert.equal(last('a', 'joined').player.name, 'Bo');
  assert.equal(last('a', 'state').state.players.length, 2);
});

test('messages from players who have not joined are ignored', () => {
  const { host, inbox } = setup();
  host.handle('x', { t: 'chat', text: 'hi' });
  host.handle('x', { t: 'interact', action: 'pickup-key', reqId: 1 });
  assert.equal(inbox.size, 0);
  assert.equal(host.room.puzzle.keyPickedUpBy, null);
});

test('interactions answer the sender and broadcast new state on success', () => {
  const { host, last } = setup();
  host.handle('a', { t: 'join', name: 'Ann' });
  host.handle('b', { t: 'join', name: 'Bo' });
  host.handle('a', { t: 'interact', action: 'enter-code', payload: { code: '0000' }, reqId: 7 });
  assert.deepEqual(last('a', 'result'), { t: 'result', reqId: 7, result: { ok: false, reason: 'wrong-code' } });
  host.handle('a', { t: 'interact', action: 'enter-code', payload: { code: KEYPAD_CODE }, reqId: 8 });
  assert.equal(last('a', 'result').result.ok, true);
  assert.equal(last('b', 'state').state.puzzle.keypadSolved, true);
});

test('chat is trimmed, capped and sent to everyone', () => {
  const { host, last } = setup();
  host.handle('a', { t: 'join', name: 'Ann' });
  host.handle('b', { t: 'join', name: 'Bo' });
  host.handle('a', { t: 'chat', text: `  ${'x'.repeat(500)}  ` });
  assert.equal(last('b', 'chat').text.length, 200);
  assert.equal(last('a', 'chat').name, 'Ann');
  host.handle('a', { t: 'chat', text: '   ' });
  assert.equal(last('b', 'chat').text.length, 200);
});

test('a fifth player is turned away', () => {
  const { host, last } = setup();
  for (const id of ['a', 'b', 'c', 'd']) host.handle(id, { t: 'join', name: id });
  host.handle('e', { t: 'join', name: 'e' });
  assert.equal(last('e', 'rejected').reason, 'room-full');
});

test('leaving tells the others', () => {
  const { host, last } = setup();
  host.handle('a', { t: 'join', name: 'Ann' });
  host.handle('b', { t: 'join', name: 'Bo' });
  host.leave('b');
  assert.equal(last('a', 'left').id, 'b');
  assert.equal(last('a', 'state').state.players.length, 1);
});
