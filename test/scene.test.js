// What a map hands back when it's taken down (client/scene.js): shapes, pictures and shadow maps, once each
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { holdings } from '../client/scene.js';

test('a map that is taken down hands back every shape, picture and shadow map', () => {
  const root = new THREE.Group(), geo = new THREE.BoxGeometry(), map = new THREE.Texture(), normalMap = new THREE.Texture(), sky = new THREE.Texture();
  const plain = new THREE.MeshStandardMaterial({ map, normalMap }), shader = new THREE.ShaderMaterial({ uniforms: { sky: { value: sky }, t: { value: 1 }, none: { value: null } } });
  const crowd = new THREE.InstancedMesh(geo, plain, 3), light = new THREE.DirectionalLight();
  root.add(new THREE.Mesh(geo, [plain, shader]), crowd, light, new THREE.Group());
  const held = holdings(root);
  assert.deepEqual(new Set(held), new Set([geo, map, normalMap, sky, crowd, light]));
  assert.equal(held.length, 6, 'each only once');
  let gone = 0; map.addEventListener('dispose', () => gone++); for (const x of held) x.dispose(); assert.equal(gone, 1);
  assert.deepEqual(holdings(new THREE.Group()), []);
});
