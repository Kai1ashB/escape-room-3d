// What you carry, drawn in your hands (client/held-view.js): a copy of the drawn parts only,
// centered, sized for the hand, gone as soon as you put it down.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { copyModel, createHeldViews } from '../client/held-view.js';

const thing = () => {
  const g = new THREE.Group(), box = (w, x, mat, props = {}) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, w, w), mat); o.position.x = x; Object.assign(o, props); g.add(o); return o; };
  box(1, 3, new THREE.MeshBasicMaterial());
  box(9, 0, new THREE.MeshBasicMaterial({ visible: false })); // the block you aim at
  box(9, 0, new THREE.MeshBasicMaterial(), { visible: false }); // a part that isn't shown now
  box(9, 0, new THREE.MeshBasicMaterial()).userData.collider = true;
  g.position.set(5, 5, 5); g.rotation.y = 1; g.visible = false; // hidden, because it's in someone's hands
  return g;
};

test('a held thing copies only what is drawn, centered', () => {
  const src = thing(), { group, big } = copyModel(src);
  assert.equal(big, 1);
  const seen = []; group.updateMatrixWorld(true); group.traverse((o) => { if (o.isMesh) seen.push(o); });
  assert.equal(seen.filter((o) => o.visible).length, 1);
  assert.equal(seen[0].geometry, src.children[0].geometry); // shared, not doubled
  const mid = new THREE.Box3().setFromObject(seen.find((o) => o.visible)).getCenter(new THREE.Vector3());
  assert.ok(mid.length() < 1e-6);
  assert.equal(copyModel(new THREE.Group()), null);
});

test('a held thing keeps up when its model changes in your hands', () => {
  const src = thing(), { group, sync } = copyModel(src), copies = [];
  group.traverse((o) => { if (o.isMesh) copies.push(o); });
  const ink = new THREE.MeshBasicMaterial(); src.children[0].material = ink; src.children[2].visible = true; sync();
  assert.equal(copies[0].material, ink);
  assert.ok(copies.every((o) => o.visible));
});

test('it shows while carried, follows whoever carries it, and goes when set down', () => {
  const scene = new THREE.Scene(), views = createHeldViews(scene), camera = new THREE.PerspectiveCamera(), src = thing();
  camera.position.set(0, 1.6, 0);
  for (let i = 0; i < 10; i++) views.update(0.1, [{ id: 'me', src, camera }, { id: 'you', src: thing(), eye: new THREE.Vector3(4, 1.6, 0), yaw: 0 }, { id: 'empty', src: null }]);
  assert.equal(scene.children.length, 2);
  const [mine, theirs] = scene.children;
  assert.ok(mine.position.distanceTo(camera.position) < 0.5 && mine.position.z < 0); // close, in front
  assert.ok(theirs.position.z < -0.3 && theirs.position.y < 1.2 && Math.abs(theirs.position.x - 4) < 0.3); // before their chest
  views.update(0.1, [{ id: 'me', src: thing(), camera }]);
  assert.equal(scene.children.length, 1); assert.notEqual(scene.children[0], mine); // a different thing now
  views.clear();
  assert.equal(scene.children.length, 0);
});

test('yours is drawn in front of everything, so a wall never swallows it; somebody else\'s is not', () => {
  const scene = new THREE.Scene(), views = createHeldViews(scene), camera = new THREE.PerspectiveCamera(), src = thing(), said = [];
  const renderer = { getContext: () => ({ depthRange: (...a) => said.push(a) }) };
  const draw = (g) => { said.length = 0; let o = null; g.traverse((q) => { if (q.isMesh) o ??= q; }); o.onBeforeRender(renderer); o.onAfterRender(renderer); return said.map((a) => a.join('-')).join(' '); };
  const eye = new THREE.Vector3(0, 1.6, 0);
  views.update(0.1, [{ id: 'me', src, camera }, { id: 'you', src: thing(), eye, yaw: 0 }]);
  assert.equal(draw(scene.children[0]), '0-0.02 0-1');
  assert.equal(draw(scene.children[1]), '0-1');
  views.update(0.1, [{ id: 'me', src, eye, yaw: 0 }]); // seen from behind now
  assert.equal(draw(scene.children[0]), '0-1');
});
