// Where a thing can be set down: the host's check on the spot a player's screen suggests.
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkDrop, DROP_REACH } from '../client/drop-rules.js';

const eye = [2, 1.6, -3];

test('a spot near the player is kept, to the centimeter', () => {
  assert.deepEqual(checkDrop([2.5049, 0.7512, -3.4], eye), [2.5, 0.75, -3.4]);
});

test('a spot out of reach, over the player\'s head or far below is refused', () => {
  assert.equal(checkDrop([2 + DROP_REACH + 0.1, 0, -3], eye), null);
  assert.equal(checkDrop([2, 2.2, -3], eye), null);
  assert.equal(checkDrop([2, -3, -3], eye), null);
});

test('anything that isn\'t three numbers is refused', () => {
  for (const bad of [undefined, null, 'here', [1, 2], [1, 2, 3, 4], [1, NaN, 2], [1, 'x', 2], {}]) assert.equal(checkDrop(bad, eye), null);
});
