import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRetry } from '../client/quality-levels.js';

// A computer that manages the higher level for `good` seconds at a time (a quiet corner), then not (a busy one).
// Plays ten minutes, and counts how often the picture changes level.
function hops(good, minutes = 10) {
  const retry = createRetry();
  let up = false, since = 0, changes = 0;
  for (let t = 0; t < minutes * 60; t += 0.5) {
    if (up) {
      since += 0.5;
      if (since % 2 === 0) { if (since > good) { retry.slow(); up = false; since = 0; changes++; } else retry.fine(2); }
    } else if (retry.due(0.5)) { up = true; since = 0; changes++; }
  }
  return changes;
}

test('a level that is too much right away is tried less and less often', () => {
  assert.ok(hops(0) <= 10, `${hops(0)} changes`);
});

test('nor does it hop up and down when the level above only holds for a while', () => {
  for (const good of [4, 10, 30, 50]) assert.ok(hops(good) <= 10, `holds ${good} s: ${hops(good)} changes`);
});

test('a level that holds is kept, and the next try after it comes soon again', () => {
  assert.equal(hops(Infinity), 1);
  const retry = createRetry(), wait = () => { let s = 0; while (!retry.due(1)) s++; return s; };
  assert.equal(wait(), 15); retry.slow();
  assert.equal(wait(), 30); retry.slow();
  assert.equal(wait(), 60); retry.fine(2);
  for (let s = 0; s < 60; s += 2) retry.fine(2);
  assert.equal(wait(), 15);
  retry.slow(); retry.reset();
  assert.equal(wait(), 15);
});
