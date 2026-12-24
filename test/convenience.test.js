import test from 'node:test';
import assert from 'node:assert/strict';
import { codeFromLink, fitsCrew, readingTime } from '../client/convenience.js';
import { MAPS } from '../client/maps/index.js';

test('invite links: the code comes out of a pasted link, anything else is left alone', () => {
  assert.equal(codeFromLink('https://kai1ashb.github.io/escape-room-3d/?room=5F8T-EYJ4'), '5F8TEYJ4');
  assert.equal(codeFromLink('come play! https://x.test/?map=practice&room=abcd2345#top'), 'ABCD2345');
  for (const t of ['5F8T-EYJ4', '', null, undefined, '?room=']) assert.equal(codeFromLink(t), null);
});
test('every number of players from 1 to 10 has maps to choose from', () => {
  const infos = Object.values(MAPS).map((m) => m.info);
  assert.equal(infos.filter((i) => fitsCrew(i, 0)).length, infos.length);
  for (let n = 1; n <= 10; n++) assert.ok(infos.some((i) => i.id !== 'practice' && fitsCrew(i, n)), String(n));
  assert.ok(!fitsCrew({ minPlayers: 2, maxPlayers: 2 }, 3) && !fitsCrew({ minPlayers: 2, maxPlayers: 2 }, 1));
});
test('long messages stay up long enough to read', () => {
  assert.ok(readingTime('Get a little closer.') < 2500); assert.ok(readingTime('x'.repeat(150)) >= 6500); assert.ok(readingTime('x'.repeat(900)) <= 9000);
});
