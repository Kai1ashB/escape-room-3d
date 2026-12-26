import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { deckOf, decksSeen } from '../client/maps/red-eye/decks.js';

const LOW = 1, MAIN = 2, UP = 4;
const from = (at, look) => { const c = new THREE.PerspectiveCamera(75, 1.6, 0.05, 100); c.position.set(...at); c.lookAt(...look); c.updateMatrixWorld(true); return c; };
const shut = () => false, ajar = (h) => h === 'hatchFwd';

test('things belong to the deck they are on, and to every deck when they are on more than one', () => {
  assert.equal(deckOf(-2.4, -0.35), LOW);
  assert.equal(deckOf(0, 2.45), MAIN);
  assert.equal(deckOf(2.9, 4.9), UP);
  assert.equal(deckOf(-2.4, 4.9), LOW | MAIN | UP);
});

test('only the decks in sight are drawn', () => {
  assert.equal(decksSeen(from([1.4, 1.6, 15], [1.4, 1.6, 0]), shut), MAIN); // down the aisle
  assert.equal(decksSeen(from([1.4, 1.6, -8], [0, 2.6, -12]), shut), MAIN | UP); // up the stair
  assert.equal(decksSeen(from([0, 4.5, -25.4], [0, 3.6, -27.4]), shut), UP); // at the controls
  assert.equal(decksSeen(from([-1.6, 4.5, -13], [0, 1, -13]), shut), MAIN | UP); // down the stair from the lounge
  assert.equal(decksSeen(from([0, 1.6, -23.6], [0, 0, -25.6]), shut), MAIN); // a shut hatch
  assert.equal(decksSeen(from([0, 1.6, -23.6], [0, 0, -25.6]), ajar), LOW | MAIN); // an open one
  assert.equal(decksSeen(from([0, -0.8, -23.6], [0, 0, -25.6]), shut), LOW | MAIN); // its underside
  assert.equal(decksSeen(from([0, -0.8, 15], [0, -0.8, 19]), shut), LOW);
  assert.equal(decksSeen(from([0, 2.7, -14], [0, 2.7, -20]), shut), MAIN | UP); // halfway up the stair
});
