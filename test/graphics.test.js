// Graphics quality: the steps Auto goes down, and when shadows are drawn again
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { qualityLevels, stepFrom } from '../client/quality-levels.js';
import { createShadowWatch } from '../client/shadow-watch.js';

test('Auto lowers the resolution a little before the glow goes, and never raises anything on the way down', () => {
  for (const ratio of [1, 1.25, 1.5, 2]) {
    const all = qualityLevels(ratio);
    assert.deepEqual(all[0], { bloom: true, ratio, shadows: true });
    assert.ok(all[1].bloom && all[1].ratio < ratio && all[1].ratio >= ratio * 0.8);
    all.slice(1).forEach((l, i) => { const up = all[i]; assert.ok(l.ratio <= up.ratio && l.bloom <= up.bloom && !(up.shadows === 'static' && l.shadows === true)); });
    assert.deepEqual(all.at(-1), { bloom: false, ratio: 0.75, shadows: 'static' });
  }
});
test('steps that change nothing in a look are passed over', () => {
  const all = qualityLevels(2), pixel = (l) => String(l.shadows);
  assert.equal(all[stepFrom(all, 0, 1, pixel)].shadows, 'static');
  assert.equal(stepFrom(all, 0, 1, (l) => JSON.stringify(l)), 1);
  assert.equal(stepFrom(all, all.length - 1, 1, pixel), all.length - 1);
  assert.equal(all[stepFrom(all, all.length - 1, -1, pixel)].shadows, true);
});

function room() {
  const scene = new THREE.Scene(), sun = new THREE.DirectionalLight(), mat = new THREE.MeshBasicMaterial(), geo = new THREE.BoxGeometry();
  sun.castShadow = true; sun.position.set(0, 20, 0); Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 40 }); sun.shadow.camera.updateProjectionMatrix();
  const box = (x) => { const o = new THREE.Mesh(geo, mat); o.castShadow = true; o.position.x = x; scene.add(o); return o; };
  scene.add(sun, sun.target); const near = box(0), far = box(50), watch = createShadowWatch(scene);
  // (what the renderer does when it draws the shadows)
  const frame = (dt = 0.016) => { scene.updateMatrixWorld(); const again = watch.changed(dt); if (again) { sun.shadow.map ??= {}; sun.shadow.updateMatrices(sun); } return again; };
  assert.equal(frame(), true); assert.equal(frame(), false);
  return { scene, sun, near, far, frame, box };
}
test('shadows: a still room keeps them, and anything a light sees moving draws them again', () => {
  const { near, frame } = room();
  near.position.x = 0.5; assert.equal(frame(), true); assert.equal(frame(), false);
  near.rotation.y = 0.3; assert.equal(frame(), true); assert.equal(frame(), false);
  near.visible = false; assert.equal(frame(), true); assert.equal(frame(), false);
  near.visible = true; assert.equal(frame(), true); assert.equal(frame(), false);
  near.castShadow = false; assert.equal(frame(), true); assert.equal(frame(), false);
});
test('shadows: a slow drift adds up, instead of never counting', () => {
  const { near, frame } = room(); let draws = 0;
  for (let i = 0; i < 40; i++) { near.position.x += 0.001; draws += frame(); }
  assert.ok(draws >= 7 && draws <= 14, String(draws));
});
test('shadows: what no light sees is left alone, until it comes in or as it goes out', () => {
  const { far, frame, box, scene } = room();
  far.position.x = 60; assert.equal(frame(), false); far.visible = false; assert.equal(frame(), false); far.visible = true; assert.equal(frame(), false);
  far.position.x = 2; assert.equal(frame(), true); far.position.x = 60; assert.equal(frame(), true); assert.equal(frame(), false);
  const more = box(3); assert.equal(frame(), true); scene.remove(more); assert.equal(frame(), true); assert.equal(frame(), false);
});
test('shadows: a light that moves, or changes to another shadow, draws them again, and so does a second gone by', () => {
  const { sun, frame } = room();
  sun.position.x = 1; assert.equal(frame(), true); assert.equal(frame(), false);
  sun.visible = false; frame(); assert.equal(frame(), false); sun.visible = true; assert.equal(frame(), true);
  assert.equal(frame(0.6), false); assert.equal(frame(0.6), true); assert.equal(frame(), false);
});
