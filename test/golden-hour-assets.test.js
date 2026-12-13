// Golden Hour's clues that live in sound and pictures: Biscuit's purr has to be exactly 84
// a minute (players count it), the four parts have to loop together, and the skyline's
// marked buildings have to have the mix's storeys.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { purr, PURR_SECONDS, LOOP_SECONDS, stemDrums, stemKeys, stemBass, stemVocal, fullMix, musicBox, recordLoop, SOUNDS } from '../client/maps/golden-hour/sounds.js';
import { markedStoreys, BUILDINGS } from '../client/maps/golden-hour/textures.js';
import { TEMPO, PURRS_PER_15S, MIX, RECORDS, PARTS } from '../client/maps/golden-hour/data.js';

const SR = 8000;

test('Biscuit purrs 21 times in 15 seconds: 84 a minute', () => {
  assert.equal(PURRS_PER_15S * 4, TEMPO);
  const one = purr(SR);
  assert.ok(Math.abs(one.length / SR - 60 / TEMPO) < 1 / SR, 'one purr loop is one beat long');
  assert.ok(Math.abs(15 / PURR_SECONDS - PURRS_PER_15S) < 1e-9);
  // It's a sound, not silence, and it stays in range
  const peak = one.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  assert.ok(peak > 0.3 && peak <= 1);
});

test('the four parts and the mix are the same length, so they loop together', () => {
  const lengths = [stemDrums, stemKeys, stemBass, stemVocal, fullMix].map((f) => f(SR).length);
  assert.ok(lengths.every((n) => n === lengths[0]));
  assert.ok(Math.abs(lengths[0] / SR - LOOP_SECONDS) < 1 / SR);
  for (const f of [stemDrums, stemKeys, stemBass, stemVocal, musicBox]) {
    const d = f(SR);
    assert.ok(d.every(Number.isFinite), `${f.name} has no NaNs`);
  }
});

test('every record has its own tune, and every sound is registered', () => {
  const a = recordLoop(SR, 0), b = recordLoop(SR, 1);
  assert.notDeepEqual(a.slice(0, 2000), b.slice(0, 2000));
  for (const r of RECORDS) assert.ok(SOUNDS[`gh-record-${r.id}`], r.id);
  for (const p of PARTS) assert.ok(SOUNDS[`gh-${p.id}`], p.id);
});

test('the skyline: the marked buildings are 7, 3, 9 and 5 storeys (the mix)', () => {
  assert.deepEqual(markedStoreys(), MIX);
  // Each part is marked on exactly one building
  for (const p of PARTS) assert.equal(BUILDINGS.filter((b) => b[3] === p.id).length, 1);
});
