// Sounds made ahead of time on another thread (client/sound-maker.js, client/sound-worker.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, existsSync } from 'node:fs';
import { AudioEngine } from '../client/audio.js';
import { STARTER_SOUNDS, samplesOf, synth } from '../client/audio-synth.js';

const MAPS = new URL('../client/maps/', import.meta.url);
const ids = readdirSync(MAPS).filter((id) => existsSync(new URL(`${id}/sounds.js`, MAPS)));
const RATE = 4000; // (low, to be quick about it)

test('the samples are the ones the page would make itself', () => {
  for (const generate of Object.values(STARTER_SOUNDS).slice(0, 6)) {
    const [data, ...rest] = samplesOf(synth(generate), RATE);
    assert.equal(rest.length, 0);
    assert.deepEqual([...data], [...Float32Array.from(generate(RATE))]);
  }
});

test('they are copies: handing them to another thread leaves the generator what it keeps', () => {
  const kept = new Float32Array([0.1, 0.2]);
  const [data] = samplesOf(synth(() => kept), RATE);
  assert.notEqual(data.buffer, kept.buffer);
});

for (const id of ids) test(`${id}: every sound can be made with nothing but a sample rate`, async () => {
  const list = [], audio = { register(name, source) { list.push([name, source]); return audio; } };
  (await import(new URL(`${id}/sounds.js`, MAPS))).registerSounds(audio);
  assert.ok(list.length > 0);
  for (const [name, source] of list) {
    assert.equal(typeof source, 'function', name);
    const channels = samplesOf(source, RATE);
    assert.ok(channels.length > 0 && channels[0].length > 0, `${name} is empty`);
    assert.ok(channels.every((c) => c.every(Number.isFinite)), `${name} has a bad sample`);
  }
});

test('a sound made ahead is used, but never replaces one that is there already', () => {
  const buffer = (tag) => ({ tag, getChannelData: () => new Float32Array(1) });
  let made = 0;
  class Ctx { state = 'running'; destination = {}; currentTime = 0; sampleRate = RATE; createGain() { return { gain: { value: 1 }, connect() {} }; } createBufferSource() { return { playbackRate: { value: 1 }, connect() {}, start() {} }; } }
  const audio = new AudioEngine({ AudioContextClass: Ctx, storage: null });
  const source = () => { made++; return buffer('page'); };
  audio.register('hum', source).register('tick', source).register('file', './x.mp3');
  assert.equal(audio.fill('hum', buffer('ahead')), true);
  audio.play('hum');
  assert.equal(made, 0);
  audio.play('tick');
  assert.equal(made, 1);
  assert.equal(audio.fill('tick', buffer('ahead')), false);
  assert.equal(audio.fill('file', buffer('ahead')), false);
  assert.equal(audio.fill('nobody', buffer('ahead')), false);
  assert.equal(audio.fill('hum', null), false);
});
