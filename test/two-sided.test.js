import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { giveBacks } from '../client/two-sided.js';

test('a poster gets a blank back facing the other way; a plain sheet draws both sides', () => {
  const root = new THREE.Group();
  const tex = new THREE.Texture();
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.6), new THREE.MeshStandardMaterial({ map: tex }));
  const plain = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial());
  const cube = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial());
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshStandardMaterial());
  root.add(poster, plain, cube, floor);
  assert.equal(giveBacks(root), 2);
  const back = poster.children[0];
  assert.ok(back && back.material.map === null);
  assert.equal(back.geometry.attributes.normal.getZ(0), -1);
  assert.equal(plain.material.side, THREE.DoubleSide);
  assert.equal(cube.material.side, THREE.FrontSide);
  assert.equal(floor.material.side, THREE.FrontSide);
  assert.equal(giveBacks(root), 0); // only once
});
