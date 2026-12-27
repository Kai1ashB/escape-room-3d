import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { soft, falloff, calmed } from '../client/soft-lamps.js';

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

test('reflections of lamps: faint ones stay as they were, blinding ones level off, brighter never looks darker', () => {
  for (const v of [0, 0.1, 0.35, 0.6]) assert.equal(calmed(v), v);
  let last = 0;
  for (let v = 0; v < 400; v = v * 1.07 + 0.01) { const now = calmed(v); assert.ok(now >= last && now <= 1.2, `${v} → ${now}`); last = now; }
  assert.ok(Math.abs(calmed(0.601) - 0.601) < 1e-4, 'no step where it starts');
  assert.ok(calmed(90) > 1.15, 'still shines like a lamp');
  const chunk = THREE.ShaderChunk.lights_fragment_end;
  assert.equal(chunk.split('float shine').length, 2, 'once in the shader');
  assert.ok(chunk.indexOf('float shine') > chunk.indexOf('RE_IndirectSpecular'), 'after all the lamps are summed up');
});
