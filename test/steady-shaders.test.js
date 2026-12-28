import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { steadyGlow } from '../client/steady-shaders.js';

test('no direction is worked out by dividing by a length that can be 0', () => {
  for (const name of ['normal_fragment_begin', 'bumpmap_pars_fragment', 'normal_fragment_maps']) {
    const chunk = THREE.ShaderChunk[name], bare = chunk.match(/normalize\( (?!vTangent|vBitangent|normalMatrix)[^;]*;/g);
    assert.equal(bare, null, `${name}: ${bare}`);
    assert.ok(chunk.includes('inversesqrt'), name);
  }
});

test('painted colors are blended inside the shape, on both sides of the shader', () => {
  for (const name of ['color_pars_vertex', 'color_pars_fragment']) {
    const chunk = THREE.ShaderChunk[name];
    assert.equal(chunk.match(/varying vec[34] vColor;/g).length, 2, name);
    assert.equal(chunk.match(/centroid varying vec[34] vColor;/g).length, 2, name);
  }
});

test('the glow leaves out pixels that are no color', () => {
  const bloom = new UnrealBloomPass(new THREE.Vector2(64, 64), 0.5, 0.5, 0.9);
  steadyGlow(bloom);
  const code = bloom.materialHighPassFilter.fragmentShader;
  for (const check of ['isnan( whole )', 'isinf( whole )', 'whole > 500.0']) assert.ok(code.includes(check), check);
  assert.ok(code.indexOf('isnan') < code.indexOf('luminance('), 'before anything is worked out from it');
});
