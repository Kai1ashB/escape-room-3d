import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RoomHost } from '../client/room-host.js';
import { KEYPAD_CODE } from '../client/rooms.js';
import { CHARACTERS } from '../client/characters.js';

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

test('six players fit and a seventh is turned away', () => {
  const { host, last } = setup();
  for (const id of ['a', 'b', 'c', 'd', 'e', 'f']) host.handle(id, { t: 'join', name: id });
  for (const id of ['a', 'b', 'c', 'd', 'e', 'f']) assert.ok(last(id, 'welcome'), `${id} welcomed`);
  assert.equal(host.room.players.size, 6);
  host.handle('g', { t: 'join', name: 'g' });
  assert.equal(last('g', 'rejected').reason, 'room-full');
  assert.equal(last('g', 'welcome'), undefined);
});

test('a requested free character is given without a fallback note', () => {
  const { host, last } = setup();
  host.handle('a', { t: 'join', name: 'Ann', character: 'jade' });
  assert.equal(last('a', 'welcome').you.character, 'jade');
  assert.equal(last('a', 'welcome').characterFallback, undefined);
});

test('a taken character falls back to a free one and the welcome says so', () => {
  const { host, last } = setup();
  host.handle('a', { t: 'join', name: 'Ann', character: 'ember' });
  host.handle('b', { t: 'join', name: 'Bo', character: 'ember' });
  const welcome = last('b', 'welcome');
  assert.equal(welcome.you.character, 'sky');
  assert.deepEqual(welcome.characterFallback, { requested: 'ember', reason: 'taken' });
  host.handle('c', { t: 'join', name: 'Cy', character: 'nope' });
  assert.equal(last('c', 'welcome').you.character, 'jade');
  assert.equal(last('c', 'welcome').characterFallback.reason, 'unknown');
});

test('switching to a free character broadcasts the new state', () => {
  const { host, last } = setup();
  host.handle('a', { t: 'join', name: 'Ann', character: 'ember' });
  host.handle('b', { t: 'join', name: 'Bo', character: 'sky' });
  host.handle('b', { t: 'choose-character', character: 'orchid' });
  assert.deepEqual(last('b', 'character-result'), { t: 'character-result', character: 'orchid', ok: true });
  const bo = last('a', 'state').state.players.find((p) => p.id === 'b');
  assert.equal(bo.character, 'orchid');
  assert.equal(bo.color, CHARACTERS.find((c) => c.id === 'orchid').color);
  host.handle('b', { t: 'chat', text: 'hi' });
  assert.equal(last('a', 'chat').color, bo.color);
});

test('switching to a taken or unknown character is rejected', () => {
  const { host, last, inbox } = setup();
  host.handle('a', { t: 'join', name: 'Ann', character: 'ember' });
  host.handle('b', { t: 'join', name: 'Bo', character: 'sky' });
  const statesBefore = inbox.get('a').filter((m) => m.t === 'state').length;
  host.handle('b', { t: 'choose-character', character: 'ember' });
  assert.equal(last('b', 'character-result').reason, 'character-taken');
  host.handle('b', { t: 'choose-character', character: { evil: true } });
  assert.equal(last('b', 'character-result').reason, 'unknown-character');
  assert.equal(host.room.players.get('b').character, 'sky');
  assert.equal(inbox.get('a').filter((m) => m.t === 'state').length, statesBefore);
});

test('leaving tells the others', () => {
  const { host, last } = setup();
  host.handle('a', { t: 'join', name: 'Ann' });
  host.handle('b', { t: 'join', name: 'Bo' });
  host.leave('b');
  assert.equal(last('a', 'left').id, 'b');
  assert.equal(last('a', 'state').state.players.length, 1);
});

test('players join with an accessory and can change it; junk is dropped', () => {
  const { host, last } = setup();
  host.handle('a', { t: 'join', name: 'Ann', character: 'ember', accessory: 'monocle' });
  assert.equal(last('a', 'welcome').you.accessory, 'monocle');
  host.handle('b', { t: 'join', name: 'Bo', character: 'sky', accessory: 'laser-eyes' });
  assert.equal(last('b', 'welcome').you.accessory, 'none');
  host.handle('a', { t: 'choose-accessory', accessory: 'scarf' });
  assert.equal(last('b', 'state').state.players.find((p) => p.id === 'a').accessory, 'scarf');
  host.handle('a', { t: 'choose-accessory', accessory: { nope: 1 } });
  assert.equal(last('b', 'state').state.players.find((p) => p.id === 'a').accessory, 'none');
});

test('emotes are relayed to everyone, only known ones, and not too fast', () => {
  const { host, inbox, last } = setup();
  let now = 1000;
  host.now = () => now;
  host.handle('a', { t: 'join', name: 'Ann' });
  host.handle('b', { t: 'join', name: 'Bo' });
  host.handle('a', { t: 'emote', emote: 'dance' });
  assert.deepEqual(last('b', 'emote'), { t: 'emote', id: 'a', emote: 'dance' });
  assert.deepEqual(last('a', 'emote'), { t: 'emote', id: 'a', emote: 'dance' }); // the sender too
  const count = () => inbox.get('b').filter((m) => m.t === 'emote').length;
  host.handle('a', { t: 'emote', emote: 'wave' }); // too soon
  assert.equal(count(), 1);
  now += 700;
  host.handle('a', { t: 'emote', emote: 'not-an-emote' });
  host.handle('a', { t: 'emote', emote: { toString: () => 'wave' } });
  assert.equal(count(), 1);
  host.handle('a', { t: 'emote', emote: 'wave' });
  assert.equal(last('b', 'emote').emote, 'wave');
  host.handle('x', { t: 'emote', emote: 'wave' }); // not in the room
  assert.equal(count(), 2);
});

test('hard mode is a room setting every player sees in the state', async () => {
  const { RoomHost } = await import('../client/room-host.js');
  const sent = [];
  const host = new RoomHost('HARDX', { send: (id, m) => sent.push(m), broadcast: () => {}, map: 'practice', hard: true });
  host.handle('a', { t: 'join', name: 'Ann' });
  assert.equal(sent.find((m) => m.t === 'welcome').state.hard, true);
  const easy = new RoomHost('EASYX', { send: (id, m) => sent.push(m), broadcast: () => {}, map: 'practice' });
  assert.equal(easy.room.hard, false);
});
