import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMoveBatcher, freshness, unbatch, counter } from '../client/move-relay.js';

test('the host sends each guest one batch with everyone else\'s latest position', () => {
  const b = createMoveBatcher();
  b.add({ id: 'a', position: [0, 1.6, 0] });
  b.add({ id: 'b', position: [1, 1.6, 0] });
  b.add({ id: 'a', position: [2, 1.6, 0] }); // newer: replaces the first
  const out = b.flush(['a', 'b', 'c']);
  assert.deepEqual(out.get('a').players, [{ id: 'b', position: [1, 1.6, 0] }]);
  assert.deepEqual(out.get('b').players, [{ id: 'a', position: [2, 1.6, 0] }]);
  assert.equal(out.get('c').players.length, 2);
  assert.ok(out.get('c').n > out.get('a').n);
  assert.equal(b.size, 0);
  assert.equal(b.flush(['a']).size, 0); // nothing new: nothing sent
});

test('a batch that arrives after a newer one is dropped', () => {
  const f = freshness();
  const fresh = (from, n) => f.fresh(from, n);
  const newer = { t: 'moves', n: 5, players: [{ id: 'a' }, { id: 'b' }] };
  const older = { t: 'moves', n: 4, players: [{ id: 'a' }] };
  assert.deepEqual(unbatch(newer, fresh), [{ t: 'moved', player: { id: 'a' } }, { t: 'moved', player: { id: 'b' } }]);
  assert.deepEqual(unbatch(older, fresh), []);
  // anything else passes straight through
  assert.deepEqual(unbatch({ t: 'state' }, fresh), [{ t: 'state' }]);
  // per sender, and unnumbered moves (older clients) are always taken
  assert.equal(f.fresh('x', 1), true);
  assert.equal(f.fresh('x', 1), false);
  assert.equal(f.fresh('y', 1), true);
  assert.equal(f.fresh('x', undefined), true);
  f.forget('x');
  assert.equal(f.fresh('x', 1), true);
  const c = counter();
  assert.deepEqual([c(), c(), c()], [1, 2, 3]);
});
