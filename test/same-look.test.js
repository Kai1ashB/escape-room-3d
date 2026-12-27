import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { addLight, curved } from '../client/same-look.js';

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

test('what only adds light tells its shader so, and stops when it no longer does', () => {
  for (const Kind of [THREE.MeshBasicMaterial, THREE.SpriteMaterial, THREE.PointsMaterial, THREE.ShaderMaterial]) {
    const m = new Kind({ transparent: true, ...(Kind === THREE.ShaderMaterial && { defines: { MINE: 1 } }), blending: THREE.AdditiveBlending });
    assert.equal(m.blending, THREE.AdditiveBlending); assert.ok('ADDS' in m.defines, Kind.name);
    const copy = m.clone(); assert.equal(copy.blending, THREE.AdditiveBlending); assert.ok('ADDS' in copy.defines, `${Kind.name}, copied`);
    m.blending = THREE.NormalBlending; assert.ok(!('ADDS' in m.defines)); assert.ok('ADDS' in copy.defines, 'each has its own');
    if (Kind === THREE.ShaderMaterial) assert.equal(m.defines.MINE, 1, 'its own settings stay');
  }
  assert.equal(new THREE.MeshStandardMaterial().blending, THREE.NormalBlending);
});

test('light added straight to the screen never goes past white', () => {
  const asked = [], gl = { SRC_ALPHA: 1, ONE: 2, ONE_MINUS_DST_COLOR: 3, ONE_MINUS_SRC_ALPHA: 4, blendFunc: (...a) => asked.push(a), blendFuncSeparate: (...a) => asked.push(a) };
  const last = () => asked.at(-1), direct = addLight(gl);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE); assert.deepEqual(last(), [1, 2], 'through the glow pass: as three.js asks');
  direct(true); assert.deepEqual(last(), [3, 2], 'straight to the screen: from the very next thing on');
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); assert.deepEqual(last(), [1, 4], 'other kinds of mixing stay as they are');
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE); assert.deepEqual(last(), [3, 2]);
  gl.blendFuncSeparate(1, 4, 2, 4); direct(false); assert.deepEqual(last(), [1, 4, 2, 4], 'nothing gets asked twice');
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE); assert.deepEqual(last(), [1, 2]);
});

// The see-through sums again, as they are in the shader (its numbers are read from there)
test('see-through things over the night and over a lit wall come out as they would through the glow pass', () => {
  const [, bright, dim] = tone.match(/float light = mix\( ([\d.]+), ([\d.]+), saturate\( 4\.0/).map(Number), shares = [...tone.matchAll(/back\d = SEEN\( vec3\( light \* ([\d.]+) \) \)/g)].map((m) => +m[1]); assert.equal(shares.length, 3);
  const seen = (r, g, b) => { const c = curved(new THREE.Color(r, g, b), THREE.ACESFilmicToneMapping, 1.05).convertLinearToSRGB(); return [c.r, c.g, c.b]; };
  const mean = (l) => [0, 1, 2].map((i) => l.reduce((n, v) => n + v[i], 0) / l.length), dot = (p, q) => p.reduce((n, v, i) => n + v * q[i], 0), less = (p, q) => p.map((v, i) => v - q[i]);
  const mixed = (c, a, light, back) => {
    const backs = shares.map((k) => seen(light * k, light * k, light * k)), sum = (l, m) => l.reduce((n, v, i) => n + dot(v, m[i]), 0), seens = shares.map((k) => seen(...c.map((x) => x * a + light * k * (1 - a)))), B = mean(backs), S = mean(seens);
    const b = backs.map((v) => less(v, B)); let kept = sum(b, seens.map((v) => less(v, S))) / sum(b, b); if (dot(less(S, B.map((v) => v * kept)), [1, 1, 1]) < 0) kept = sum(backs, seens) / sum(backs, backs);
    kept = Math.min(1, Math.max(0, kept)); const added = S.map((v, i) => Math.max(0, v - kept * B[i])), cover = Math.min(1, Math.max(1 - kept, ...added));
    return seen(...back).map((v, i) => added[i] + v * (1 - cover));
  };
  const off = (c, a, light, back) => Math.max(...less(mixed(c, a, light, back), seen(...c.map((x, i) => x * a + back[i] * (1 - a)))).map(Math.abs)) * 255;
  const night = [0.004, 0.006, 0.012], out = [];
  // glass in the light of a dark, a normal and a sunny room: over the night outside, and over a dark, a middling and a pale wall in the same light
  for (const light of [0.15, 0.6, 1.2]) for (const [name, c, a] of [['clear', [0.75, 0.88, 0.92], 0.12], ['blue', [0.05, 0.11, 0.2], 0.35], ['smoky', [0.02, 0.02, 0.03], 0.5], ['green', [0.1, 0.4, 0.25], 0.3], ['amber', [0.9, 0.65, 0.35], 0.28], ['frosted', [0.8, 0.85, 0.9], 0.7]]) {
    for (const [where, back, most] of [['night', night, 22], ['dark wall', [0.05, 0.05, 0.05].map((v) => v * light), 17], ['wall', [0.25, 0.25, 0.25].map((v) => v * light), 17], ['pale wall', [0.7, 0.7, 0.7].map((v) => v * light), 17]]) { if (where === 'night' && light > 1) continue; // (sun in the room is never night outside)
      const n = off(c.map((v) => v * light), a, light, back); out.push([n, where, name, light]); assert.ok(n < most, `${name} glass in light ${light} over a ${where}: ${n.toFixed(1)} of 255 off`); }
  }
  // things that glow by themselves, in the dark
  for (const [name, c, a] of [['a cyan sign', [0.05, 0.9, 1.1], 0.6], ['a pink one', [1.1, 0.3, 0.8], 0.6], ['a lantern', [1.4, 1, 0.5], 0.55], ['mist', [0.3, 0.35, 0.5], 0.15]]) for (const [where, back, most] of [['night', night, 16], ['dim wall', [0.05, 0.05, 0.05], 16]]) { const n = off(c, a, dim, back); out.push([n, where, name]); assert.ok(n < most, `${name} over a ${where}: ${n.toFixed(1)} of 255 off`); }
  // painted shadows and ink, on floors and walls in the light
  for (const a of [0.2, 0.45]) for (const v of [0.12, 0.35, 0.8]) { const n = off([0, 0, 0], a, bright, [v, v, v]); out.push([n, `shadow ${a}`, `floor ${v}`]); assert.ok(n < 23, `a shadow of ${a} on a floor of ${v}: ${n.toFixed(1)} of 255 off`); }
  if (process.env.SHOW) console.log(out.sort((x, y) => y[0] - x[0]).slice(0, 20).map((r) => `${r[0].toFixed(1)} ${r.slice(1).join(' ')}`).join('\n'));
});
