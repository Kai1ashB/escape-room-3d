// The map lists' seasons: twelve maps each, in the order they were made
import test from 'node:test';
import assert from 'node:assert/strict';
import { SEASONS, SEASON_SIZE, seasonOf, MAP_IDS } from '../client/maps/index.js';

test('every map but the Practice Room is in exactly one season, in order', () => {
  assert.deepEqual(SEASONS.flat(), MAP_IDS.filter((id) => id !== 'practice'));
  assert.equal(seasonOf('practice'), -1);
});
test('every season but the last is full', () => {
  for (const season of SEASONS.slice(0, -1)) assert.equal(season.length, SEASON_SIZE);
  assert.ok(SEASONS.at(-1).length >= 1 && SEASONS.at(-1).length <= SEASON_SIZE);
  assert.deepEqual([SEASONS[0][0], SEASONS[0].at(-1), SEASONS[1][0], SEASONS[1].at(-1), SEASONS[2][0]], ['golden-hour', 'songlight', 'vital-signs', 'afterimage', 'the-long-time-out']);
  assert.equal(seasonOf('red-eye'), 1);
});
