// The map lists' floors: twelve maps each, in the order they were made
import test from 'node:test';
import assert from 'node:assert/strict';
import { FLOORS, FLOOR_SIZE, floorOf, MAP_IDS } from '../client/maps/index.js';

test('every map but the Practice Room is on exactly one floor, in order', () => {
  assert.deepEqual(FLOORS.flat(), MAP_IDS.filter((id) => id !== 'practice'));
  assert.equal(floorOf('practice'), -1);
});
test('every floor but the last is full', () => {
  for (const floor of FLOORS.slice(0, -1)) assert.equal(floor.length, FLOOR_SIZE);
  assert.ok(FLOORS.at(-1).length >= 1 && FLOORS.at(-1).length <= FLOOR_SIZE);
  assert.deepEqual([FLOORS[0][0], FLOORS[0].at(-1), FLOORS[1][0], FLOORS[1].at(-1), FLOORS[2][0]], ['golden-hour', 'songlight', 'vital-signs', 'afterimage', 'the-long-time-out']);
  assert.equal(floorOf('red-eye'), 1);
});
