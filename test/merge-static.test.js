// The unseen stand-ins that merging leaves behind must stop the aim exactly where the drawn pieces did
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { mergeStatic } from '../client/merge-static.js';

test('an inside-out ink outline in front of a button does not swallow the aim; a wall still does', () => {
  const root = new THREE.Group();
  const ink = new THREE.MeshBasicMaterial({ side: THREE.BackSide });
  const wall = new THREE.MeshBasicMaterial();
  const box = (mat, w, z, d) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, w, d), mat); o.position.z = z; root.add(o); return o; };
  const outline = box(ink, 1, 0, 0.4); // its front is at z = 0.2
  box(ink, 1, -9, 0.4);
  const button = box(new THREE.MeshBasicMaterial(), 0.8, 0.05, 0.1); // its front is at z = 0.1
  assert.equal(mergeStatic(root, [button]), 2);
  root.updateMatrixWorld(true);
  const aim = () => new THREE.Raycaster(new THREE.Vector3(0, 0, 3), new THREE.Vector3(0, 0, -1)).intersectObject(root, true)[0].object;
  assert.equal(outline.material.visible, false);
  assert.equal(aim(), button);
  box(wall, 1, 1, 0.1); box(wall, 1, -5, 0.1);
  assert.equal(mergeStatic(root, [button, outline]), 2);
  root.updateMatrixWorld(true);
  assert.equal(aim().userData.blocksAim, true);
});
