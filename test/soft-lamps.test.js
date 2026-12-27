import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { soft, falloff } from '../client/soft-lamps.js';

test('a soft lamp is as bright as before from 3 m, and levels off up close', () => {
  for (const decay of [1.2, 1.3, 1.6, 2]) for (const size of [1, 2]) {
    const l = soft(new THREE.PointLight('#ffffff', 5, 12, decay), size);
    assert.equal(Math.floor(l.decay / 10), size);
    assert.ok(Math.abs(falloff(3, l.decay) - 1 / 3 ** decay) < 1e-9, 'the same at 3 m');
    assert.ok(falloff(0.1, l.decay) < falloff(0.1, decay) / 2, 'no burned spots right next to it');
    let last = Infinity;
    for (let d = 0; d < 12; d += 0.25) { const now = falloff(d, l.decay); assert.ok(now <= last, 'farther is never brighter'); last = now; }
  }
});

test('making a lamp soft twice changes nothing, and other lamps stay as they were', () => {
  const l = soft(soft(new THREE.SpotLight('#ffffff', 5, 12, 1, 0.5, 1.4)));
  assert.ok(Math.abs(l.decay - 11.4) < 1e-9);
  assert.ok(Math.abs(falloff(2, 1.4) - 1 / 2 ** 1.4) < 1e-9);
  assert.ok(THREE.ShaderChunk.lights_pars_begin.includes('float softness'));
});
