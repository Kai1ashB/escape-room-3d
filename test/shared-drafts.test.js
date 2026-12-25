import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RoomHost } from '../client/room-host.js';
import { createDrafts, takeDraft, MAX_DRAFTS, MAX_PATCH } from '../client/shared-drafts.js';

// A room whose messages wait until they're let through, so that players can act at the same time
function room(ids) {
  const wires = new Map(ids.map((id) => [id, []])); // to each player
  const toHost = [];
  const timers = [];
  let clock = 0;
  const host = new RoomHost('ABCDE', {
    send: (id, msg) => wires.get(id).push(msg),
    broadcast: (msg, except) => { for (const id of host.room.players.keys()) if (id !== except) wires.get(id).push(structuredClone(msg)); },
  });
  host.hostId = ids[0];
  const players = new Map();
  const join = (id) => {
    if (!wires.has(id)) wires.set(id, []);
    const drafts = createDrafts({
      send: (msg) => toHost.push([id, structuredClone({ t: 'draft', ...msg, game: host.room.game })]),
      later: (fn, ms) => timers.push({ at: clock + ms, fn }),
      now: () => clock,
    });
    players.set(id, drafts);
    host.handle(id, { t: 'join', name: id });
    drafts.load(wires.get(id).find((m) => m.t === 'welcome').drafts);
    return drafts;
  };
  for (const id of ids) join(id);
  const hostGets = () => { while (toHost.length) host.handle(...toHost.shift()); };
  const playersGet = (id) => { const w = wires.get(id); while (w.length) { const m = w.shift(); if (m.t === 'draft') players.get(id).receive(m, id); if (m.t === 'new-game') players.get(id).load(); } };
  const tick = (ms = 100) => { clock += ms; for (const t of timers.splice(0)) (t.at <= clock ? t.fn() : timers.push(t)); };
  const settle = () => { for (let i = 0; i < 4; i++) { tick(); hostGets(); for (const id of players.keys()) playersGet(id); } };
  return { host, join, players, hostGets, playersGet, tick, settle, toHost };
}

test('what one player dials, the other sees, and the other way around', () => {
  const r = room(['a', 'b']);
  let drawn = 0;
  const a = r.players.get('a').open('safe', [0, 0, 0]);
  const b = r.players.get('b').open('safe', [0, 0, 0], () => drawn++);
  a.set({ 0: 4 });
  assert.deepEqual(a.v, [4, 0, 0]); // right away on your own screen
  r.settle();
  assert.deepEqual(b.v, [4, 0, 0]);
  assert.equal(drawn, 1);
  b.set({ 2: 7 });
  r.settle();
  assert.deepEqual(a.v, [4, 0, 7]);
  a.reset();
  r.settle();
  assert.deepEqual(b.v, [0, 0, 0]);
});

test('two players on the same value at the same time end up with the same', () => {
  const r = room(['a', 'b', 'c']);
  const open = (id) => r.players.get(id).open('lock', { x: 0, word: '' });
  const [a, b, c] = ['a', 'b', 'c'].map(open);
  a.set({ x: 1 }); b.set({ x: 2 }); a.set({ word: 'HI' }); c.set({ x: 3 });
  r.settle();
  assert.equal(a.v.x, b.v.x);
  assert.equal(b.v.x, c.v.x);
  assert.equal(b.v.word, 'HI');
});

test('your own quick changes never jump back while they are on their way', () => {
  const r = room(['a', 'b']);
  const seen = [];
  const a = r.players.get('a').open('dial', { n: 0 }, () => seen.push(a.v.n));
  for (let i = 1; i <= 5; i++) { a.set({ n: i }); r.tick(70); if (i % 2) { r.hostGets(); r.playersGet('a'); } }
  r.settle();
  assert.deepEqual(seen, [1, 2, 3, 4, 5]);
  assert.equal(r.players.get('b').open('dial', { n: 0 }).v.n, 5);
});

test('a drag sends a few changes a second, and always the last one', () => {
  const r = room(['a', 'b']);
  const a = r.players.get('a').open('slider', { n: 0 });
  let sent = 0;
  for (let i = 1; i <= 100; i++) { a.set({ n: i }); r.tick(5); sent += r.toHost.length; r.hostGets(); }
  r.settle();
  assert.ok(sent <= 10, `${sent} messages`);
  assert.equal(r.players.get('b').open('slider', { n: 0 }).v.n, 100);
});

test('whoever comes in later finds things as they were left; a new game starts clean', () => {
  const r = room(['a', 'b']);
  r.players.get('a').open('safe', { code: '' }).set({ code: '42' });
  r.settle();
  const c = r.join('c');
  assert.equal(c.open('safe', { code: '' }).v.code, '42');
  r.host.handle('a', { t: 'new-game' });
  r.settle();
  for (const id of ['a', 'b', 'c']) assert.equal(r.players.get(id).open('safe', { code: '' }).v.code, '');
  // what was still on its way from the old game doesn't count
  r.host.handle('b', { t: 'draft', key: 'safe', set: { code: '9' }, n: 9, game: 1 });
  assert.equal(r.host.drafts.size, 0);
});

test('a value keeps its type, and values the map does not know are left out', () => {
  const r = room(['a', 'b']);
  const b = r.players.get('b').open('x', () => ({ n: 3, list: [1], any: null }));
  r.host.handle('a', { t: 'draft', key: 'x', set: { n: '<b>', list: 5, any: 'ok', extra: 1 }, n: 1 });
  r.settle();
  assert.deepEqual(b.v, { n: 3, list: [1], any: 'ok' });
  b.set({ extra: 2, n: NaN });
  assert.deepEqual(b.v, { n: 3, list: [1], any: 'ok' });
});

test('something in the room can show a draft without taking its place', () => {
  const r = room(['a', 'b']);
  const a = r.players.get('a'), b = r.players.get('b');
  let drawn = 0;
  const panel = b.open('slate', { signs: [] }, () => { drawn += 1; });
  assert.deepEqual(b.peek('slate', { signs: [] }), { signs: [] });
  a.open('slate', { signs: [] }).set({ signs: [4, 7] });
  r.settle();
  assert.deepEqual(b.peek('slate', { signs: [] }), { signs: [4, 7] });
  assert.deepEqual(b.peek('slate', { signs: 'text' }), { signs: 'text' });
  assert.equal(drawn, 1);
  assert.deepEqual(panel.v.signs, [4, 7]);
});

test('the host refuses what is no draft, or too much of it', () => {
  const drafts = new Map();
  for (const bad of [null, {}, { key: '', set: { a: 1 } }, { key: '__proto__', set: { a: 1 } }, { key: 'k', set: [] }, { key: 'k', set: {} }, { key: 'k', set: JSON.parse('{"__proto__": 1}') },
    { key: 'k', set: { constructor: 1 } }, { key: 'k', set: { a: 'x'.repeat(MAX_PATCH) } }, { key: 'k', set: Object.fromEntries(Array.from({ length: 201 }, (_, i) => [`f${i}`, 1])) }]) assert.equal(takeDraft(drafts, bad), null);
  assert.equal(drafts.size, 0);
  for (let i = 0; i < MAX_DRAFTS + 5; i++) takeDraft(drafts, { key: `k${i}`, set: { a: 1 } });
  assert.equal(drafts.size, MAX_DRAFTS);
  assert.ok(takeDraft(drafts, { key: 'k0', set: { a: 2 } })); // those there already still change
});
