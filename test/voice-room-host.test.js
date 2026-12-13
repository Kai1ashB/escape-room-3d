import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RoomHost } from '../client/room-host.js';

function setup() {
  const inbox = new Map();
  const deliver = (id, msg) => { if (!inbox.has(id)) inbox.set(id, []); inbox.get(id).push(msg); };
  const host = new RoomHost('ABCDE', {
    send: deliver,
    broadcast: (msg, except) => { for (const id of host.room.players.keys()) if (id !== except) deliver(id, msg); },
  });
  const all = (id, t) => (inbox.get(id) ?? []).filter((m) => m.t === t);
  return { host, all };
}

test('voice state is relayed to everyone else with the sender id', () => {
  const { host, all } = setup();
  for (const id of ['a', 'b', 'c']) host.handle(id, { t: 'join', name: id });
  host.handle('a', { t: 'voice', micOn: true });
  assert.deepEqual(all('b', 'voice'), [{ t: 'voice', id: 'a', micOn: true }]);
  assert.deepEqual(all('c', 'voice'), [{ t: 'voice', id: 'a', micOn: true }]);
  assert.deepEqual(all('a', 'voice'), []); // not echoed back
  host.handle('a', { t: 'voice', micOn: false });
  assert.equal(all('b', 'voice').at(-1).micOn, false);
});

test('voice messages are sanitized and need a joined player', () => {
  const { host, all } = setup();
  host.handle('a', { t: 'join', name: 'a' });
  host.handle('b', { t: 'join', name: 'b' });
  host.handle('a', { t: 'voice', micOn: 'yes', extra: 'x'.repeat(1000) });
  assert.deepEqual(all('b', 'voice').at(-1), { t: 'voice', id: 'a', micOn: false });
  host.handle('x', { t: 'voice', micOn: true });
  assert.equal(all('b', 'voice').length, 1);
  assert.equal(all('a', 'voice').length, 0);
});
