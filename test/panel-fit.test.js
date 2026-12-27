import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fitScale } from '../client/panel-fit.js';

test('a panel that fits the window keeps its size', () => {
  assert.equal(fitScale(600, 626, 'work'), 1);
  assert.equal(fitScale(626, 626, 'read'), 1);
});

test('a panel that is a bit too tall shrinks until all of it fits', () => {
  for (const [need, room, kind] of [[724, 626, 'work'], [754, 626, 'press'], [674, 626, 'read'], [887, 626, 'work']]) {
    const k = fitScale(need, room, kind);
    assert.ok(k < 1 && need * k <= room && need * (k + 0.001) > room, `${need} in ${room}: ${k}`);
  }
});

test('nothing gets too small to read: a long page scrolls, at its own size', () => {
  assert.equal(fitScale(6927, 626, 'press'), 1);
  assert.equal(fitScale(900, 626, 'work'), 1);
  assert.equal(fitScale(800, 626, 'press'), 1);
  assert.equal(fitScale(780, 626, 'read'), 1);
});
