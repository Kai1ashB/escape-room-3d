import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { curved } from '../client/same-look.js';

const { tonemapping_fragment: tone, fog_fragment: fog } = THREE.ShaderChunk;

test('haze goes on before the tone curve, and only once', () => {
  assert.ok(tone.indexOf('fogFactor') > 0, 'the haze is mixed in where the curve is');
  assert.ok(tone.indexOf('fogFactor') < tone.indexOf('toneMapping( gl_FragColor.rgb )'), 'and before it');
  assert.ok(tone.includes('sRGBTransferEOTF( vec4( fogColor, 1.0 ) ).rgb'), 'in the same kind of color as the picture');
  assert.match(fog, /^#ifndef HAZED/, 'and not a second time after it');
  assert.ok(THREE.ShaderChunk.colorspace_pars_fragment.includes('vec4 sRGBTransferEOTF'), 'every shader has that sum at hand');
});

test('nothing skips the curve: signs and screens look the same at every quality', () => {
  for (const Kind of [THREE.MeshBasicMaterial, THREE.MeshStandardMaterial, THREE.SpriteMaterial, THREE.PointsMaterial, THREE.LineBasicMaterial, THREE.ShaderMaterial]) {
    const m = new Kind({ toneMapped: false });
    assert.equal(m.toneMapped, true, Kind.name);
    m.toneMapped = false;
    assert.equal(m.clone().toneMapped, true, `${Kind.name}, copied`);
  }
});

test('the background gets the same curve as everything in front of it', () => {
  const at = (v, mapping, exposure = 1.05) => curved(new THREE.Color(v, v, v), mapping, exposure).r;
  assert.ok(at(0, THREE.ACESFilmicToneMapping) < 0.002);
  assert.ok(at(1, THREE.ACESFilmicToneMapping) > 0.75 && at(1, THREE.ACESFilmicToneMapping) < 0.85, 'white rolls off');
  assert.equal(at(1, THREE.NoToneMapping), 1);
  assert.ok(Math.abs(at(0.5, THREE.NeutralToneMapping, 1) - 0.46) < 1e-9, 'neutral leaves colors alone, but for a little lift');
  assert.ok(at(3, THREE.NeutralToneMapping, 1) < 1);
  for (const mapping of [THREE.ACESFilmicToneMapping, THREE.NeutralToneMapping]) {
    let last = -1;
    for (let v = 0; v <= 2; v += 0.05) { const now = at(v, mapping); assert.ok(now >= last, 'brighter in, brighter out'); last = now; }
  }
  const sky = new THREE.Color('#8fd8ff'), kept = sky.getHex();
  curved(sky, THREE.ACESFilmicToneMapping, 1.05);
  assert.equal(sky.getHex(), kept, 'the map keeps its own color');
});

test('hand-written shaders go along with it', () => {
  const list = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? list(path.join(dir, f.name)) : f.name.endsWith('.js') ? [path.join(dir, f.name)] : []));
  let seen = 0;
  for (const file of list('client')) {
    const text = fs.readFileSync(file, 'utf8');
    if (!text.includes('new THREE.ShaderMaterial(')) continue;
    seen++;
    for (const part of ['tonemapping_fragment', 'colorspace_fragment']) assert.ok(text.includes(`#include <${part}>`), `${file} needs ${part}`);
  }
  assert.ok(seen >= 3);
});
