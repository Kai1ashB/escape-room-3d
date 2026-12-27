import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHostClock, createMapTime, askAfter } from '../client/host-clock.js';
import { RoomHost } from '../client/room-host.js';
import { moments } from '../client/maps/moments.js';
import { createRoom, snapshot } from '../client/rooms.js';

test('until the host has answered, the clock goes by what the states say: they can only be late', () => {
  const c = createHostClock();
  assert.equal(c.now(1000), 1000); // nothing heard yet: our own clock
  c.hear(51_000, 1200); // the host is 50 s ahead and the message took 200 ms
  assert.equal(c.now(1200), 51_000);
  c.hear(52_000, 2030); // this one took 30 ms: a better reading
  for (let i = 0; i < 300; i++) c.tick(1 / 60);
  assert.ok(Math.abs(c.offset - 49_970) < 1, String(c.offset));
  c.hear(53_000, 3400); // a slow one says nothing
  for (let i = 0; i < 300; i++) c.tick(1 / 60);
  assert.ok(Math.abs(c.offset - 49_970) < 1, String(c.offset));
});

test('an answer from the host counts by how quickly it came back', () => {
  const c = createHostClock(), real = 50_000; // the host is 50 s ahead
  c.hear(49_400 + 1000, 1000); // a state that waited 600 ms while the map was loading
  c.answer(2000, 2400 + real, 2450); // there in 400 ms, back in 50: 450 for the round
  assert.ok(Math.abs(c.offset - real) < 226, String(c.offset));
  c.answer(3000, 3020 + real, 3040); // 20 and 20
  for (let i = 0; i < 400; i++) c.tick(1 / 60);
  assert.ok(Math.abs(c.offset - real) < 0.5, String(c.offset));
  c.answer(4000, 4500 + real, 4510); // a slow one doesn't spoil it
  c.hear(real + 5000 - 300, 5000);
  for (let i = 0; i < 400; i++) c.tick(1 / 60);
  assert.ok(Math.abs(c.offset - real) < 0.5, String(c.offset));
  // an hour later the clocks have drifted 100 ms apart: a fresh answer is believed again
  c.answer(3_600_000, 3_600_025 + real + 100, 3_600_050);
  for (let i = 0; i < 400; i++) c.tick(1 / 60);
  assert.ok(Math.abs(c.offset - real - 100) < 0.5, String(c.offset));
  for (const bad of [[NaN, 1, 2], [1, undefined, 2], [9, 5, 3]]) c.answer(...bad);
  assert.ok(Math.abs(c.offset - real - 100) < 0.5);
});

test('one message that got stuck on the way changes nothing, a changed clock does', () => {
  const c = createHostClock();
  c.hear(10_000, 10_000);
  c.hear(20_000, 28_000); // eight seconds late
  c.tick(1);
  assert.equal(Math.round(c.offset), 0);
  c.hear(30_000, 38_000); c.hear(31_000, 39_000); // it stays like that: the clock did change
  assert.equal(c.offset, -8000);
  c.hear(60_000, 39_500); // and a jump forward is believed at once
  assert.equal(c.offset, 20_500);
  c.answer(40_000, 90_010, 40_020); // so is an answer
  assert.equal(c.offset, 50_000);
  c.hear(undefined, 40_000); c.hear(NaN, 40_000);
  assert.equal(c.offset, 50_000);
  c.reset();
  assert.equal(c.now(5), 5);
});

test('a guest asks a few times soon after coming in, then now and again', () => {
  let at = 0; const when = Array.from({ length: 9 }, (_, n) => (at += askAfter(n)));
  assert.deepEqual(when.slice(0, 6), [0, 200, 500, 1000, 2000, 4000]);
  assert.equal(when[8] - when[7], 6000);
});

test('the host answers with its time, to whoever asked', () => {
  const sent = [], host = new RoomHost('ABCD', { map: 'kapow', send: (id, msg) => sent.push([id, msg]), broadcast() {} });
  host.handle('host', { t: 'join', name: 'Ann' }); host.handle('p1', { t: 'join', name: 'Ben' }); sent.length = 0; host.now = () => 777;
  host.handle('p1', { t: 'clock', at: 123 }); host.handle('p1', { t: 'clock', at: 'x' }); host.handle('stranger', { t: 'clock', at: 5 });
  assert.deepEqual(sent, [['p1', { t: 'clock', at: 123, now: 777 }]]);
});

test('the clock never jumps while it is being corrected', () => {
  const c = createHostClock(); c.hear(1000, 1300); let was = c.offset;
  c.hear(2000, 2000);
  for (let i = 0; i < 200; i++) { c.tick(1 / 60); assert.ok(c.offset >= was && c.offset - was < 20); was = c.offset; }
  assert.ok(Math.abs(c.offset) < 1);
});

test('map time: two players a while apart read the same seconds', () => {
  const host = createMapTime(), late = createMapTime();
  let h = 0, l = 0;
  for (let i = 0; i < 6000; i++) { h = host.tick(1 / 60, i / 60); if (i > 3000) l = late.tick(1 / 60, i / 60 + 0.01); }
  assert.ok(Math.abs(h - l) < 0.05, `${h} ${l}`);
  // frames that come unevenly don't make it run backward
  const t = createMapTime(); let was = 0;
  for (let i = 1, real = 0; i < 2000; i++) { const dt = i % 7 ? 0.01 : 0.09; real += dt; const now = t.tick(Math.min(dt, 0.05), real); assert.ok(now >= was); was = now; }
  assert.equal(createMapTime().tick(0.5), 0.5); // with no room it just runs
});

test('now-and-then lines come at the same moment, and are the same, for everybody', () => {
  const lines = ['a', 'b', 'c', 'd'], run = (from, start) => { const say = moments(lines, { first: 10, every: 20 }), out = []; for (let t = from; t < 100; t += 0.05) { const s = say(t, start); if (s) out.push([Math.round(t), s]); } return out; };
  const all = run(0, 5000), late = run(45, 5000);
  assert.deepEqual(all.map(([t]) => t), [10, 30, 50, 70, 90]);
  assert.deepEqual(late, all.slice(2)); // somebody who comes in later hears the rest
  assert.notDeepEqual(run(0, 6000).map(([, s]) => s), all.map(([, s]) => s)); // another game, another order
  for (let k = 1; k < all.length; k++) assert.notEqual(all[k][1], all[k - 1][1]);
});

test('a room says when its game was set up', () => {
  const room = createRoom('ABCD', 'kapow', 123_456);
  assert.equal(room.at, 123_456);
  assert.equal(snapshot(room).at, 123_456);
});
