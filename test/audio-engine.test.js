import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AudioEngine } from '../client/audio.js';
import { VOLUME_STORAGE_KEY } from '../client/audio-settings.js';
import { STARTER_SOUNDS, DTMF, ROOM_TONE_SECONDS, synth, registerStarterSounds, footstep } from '../client/audio-synth.js';

// ---------- A minimal fake of the Web Audio graph ----------

class Param {
  constructor(value = 0) { this.value = value; }
}
class Node {
  constructor(ctx, type) { Object.assign(this, { ctx, type, outputs: new Set() }); ctx.nodes.push(this); }
  connect(dest) { this.outputs.add(dest); return dest; }
  disconnect() { this.outputs.clear(); }
}
class FakeBuffer {
  constructor(channels, length, sampleRate) { Object.assign(this, { length, sampleRate, data: new Float32Array(length) }); }
  getChannelData() { return this.data; }
  copyToChannel(src) { this.data.set(src); }
}
class FakeContext {
  constructor() {
    this.state = 'suspended';
    this.sampleRate = 8000;
    this.currentTime = 0;
    this.nodes = [];
    this.destination = new Node(this, 'destination');
    this.listener = {
      positionX: new Param(), positionY: new Param(), positionZ: new Param(),
      forwardX: new Param(), forwardY: new Param(), forwardZ: new Param(-1),
      upX: new Param(), upY: new Param(1), upZ: new Param(),
    };
    FakeContext.instances.push(this);
  }
  resume() { this.state = 'running'; return Promise.resolve(); }
  createGain() { const n = new Node(this, 'gain'); n.gain = new Param(1); return n; }
  createPanner() {
    const n = new Node(this, 'panner');
    Object.assign(n, { positionX: new Param(), positionY: new Param(), positionZ: new Param() });
    return n;
  }
  createBufferSource() {
    const n = new Node(this, 'source');
    n.playbackRate = new Param(1);
    n.start = (when = 0) => { n.started = when; };
    n.stop = () => { n.stopped = true; n.onended?.(); };
    return n;
  }
  createBuffer(channels, length, sampleRate) { return new FakeBuffer(channels, length, sampleRate); }
}
FakeContext.instances = [];

const memoryStorage = () => {
  const data = new Map();
  return { getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, String(v)), data };
};
const engine = (opts = {}) => new AudioEngine({ AudioContextClass: FakeContext, storage: memoryStorage(), ...opts });
const beep = synth((sr) => new Float32Array(sr / 10).fill(0.5));
// Follow a node's outputs down to the speakers, listing the node types on the way
const route = (node) => {
  const path = [node.type];
  while (node.outputs.size) {
    node = [...node.outputs][0];
    path.push(node === node.ctx.destination ? 'destination' : node.type);
  }
  return path;
};

// ---------- Without Web Audio ----------

test('with no Web Audio at all every call is a harmless no-op', async () => {
  const a = new AudioEngine({ AudioContextClass: null, storage: null });
  assert.equal(a.available, false);
  assert.equal(a.context, null);
  assert.deepEqual({ ...a.buses }, { master: null, sfx: null, music: null, voice: null });
  assert.equal(await a.unlock(), false);
  a.register('beep', beep);
  assert.equal(a.play('beep', { position: [1, 2, 3] }), null);
  assert.equal(await a.load('beep'), null);
  const e = a.emitter('beep', { position: [0, 0, 0] });
  assert.equal(e.playing, false);
  e.setPosition([1, 1, 1]); e.setVolume(0.5); e.stop();
  const p = a.createPanner({ position: [0, 0, 0] });
  assert.equal(p.input, null);
  p.setPosition([1, 1, 1]); p.setVolume(1); p.disconnect();
  a.setVolume('music', 0.2);
  assert.equal(a.getVolume('music'), 0.2);
  a.followCamera({ position: { x: 0, y: 0, z: 0 }, quaternion: { x: 0, y: 0, z: 0, w: 1 } });
});

test('an AudioContext that refuses to start is handled quietly', () => {
  const warn = console.warn;
  const warnings = [];
  console.warn = (...args) => warnings.push(args.join(' '));
  try {
    const a = new AudioEngine({ AudioContextClass: class { constructor() { throw new Error('blocked'); } }, storage: null });
    assert.equal(a.context, null);
    assert.equal(a.available, false);
    a.register('beep', beep);
    assert.equal(a.play('beep'), null);
    assert.equal(a.createPanner().input, null);
    assert.equal(warnings.length, 1, 'warns once, not on every call');
  } finally {
    console.warn = warn;
  }
});

// ---------- With (fake) Web Audio ----------

test('buses route effects, music and voice through master to the speakers', () => {
  const a = engine();
  const { master, sfx, music, voice } = a.buses;
  assert.deepEqual(route(master), ['gain', 'destination']);
  for (const bus of [sfx, music, voice]) assert.equal([...bus.outputs][0], master);
  assert.equal(a.context, master.ctx, 'one shared context');
});

test('volumes set bus gains, persist, and load into a new engine', () => {
  const storage = memoryStorage();
  const a = new AudioEngine({ AudioContextClass: FakeContext, storage });
  a.setVolume('sfx', 0.5);
  a.setVolume('music', 2); // clamped
  a.setVolume('nonsense', 0.1); // ignored
  assert.equal(a.buses.sfx.gain.value, 0.25);
  assert.equal(a.buses.music.gain.value, 1);
  assert.deepEqual(JSON.parse(storage.data.get(VOLUME_STORAGE_KEY)), { master: 0.8, sfx: 0.5, music: 1, voice: 1 });
  const b = new AudioEngine({ AudioContextClass: FakeContext, storage });
  assert.equal(b.getVolume('sfx'), 0.5);
  assert.equal(b.buses.sfx.gain.value, 0.25, 'saved volume applied when the context is created');
  assert.ok(Math.abs(b.buses.master.gain.value - 0.64) < 1e-9);
});

test('unlock resumes the context; sounds requested while suspended are dropped', async () => {
  const a = engine();
  a.register('beep', beep);
  assert.equal(a.play('beep'), null);
  assert.equal(await a.unlock(), true);
  assert.equal(a.running, true);
  assert.ok(a.play('beep'));
});

test('positional one-shots go through an HRTF panner at the given position', async () => {
  const a = engine();
  a.register('beep', beep);
  await a.unlock();
  a.play('beep', { position: { x: 1, y: 1.3, z: -3.95 }, volume: 0.6, rate: 1.5 });
  const ctx = a.context;
  const src = ctx.nodes.find((n) => n.type === 'source');
  assert.deepEqual(route(src), ['source', 'gain', 'panner', 'gain', 'gain', 'destination']);
  const panner = ctx.nodes.find((n) => n.type === 'panner');
  assert.equal(panner.panningModel, 'HRTF');
  assert.equal(panner.distanceModel, 'inverse');
  assert.deepEqual([panner.positionX.value, panner.positionY.value, panner.positionZ.value], [1, 1.3, -3.95]);
  assert.equal(src.playbackRate.value, 1.5);
  assert.equal([...src.outputs][0].gain.value, 0.6);
  assert.equal([...panner.outputs][0], a.buses.sfx);
  // When the sound ends its nodes are released
  src.stop();
  assert.equal(src.outputs.size, 0);
});

test('non-positional sounds skip the panner and can target another bus', async () => {
  const a = engine();
  a.register('beep', beep);
  await a.unlock();
  a.play('beep', { bus: 'music', delay: 0.2 });
  const ctx = a.context;
  const src = ctx.nodes.find((n) => n.type === 'source');
  assert.equal(ctx.nodes.filter((n) => n.type === 'panner').length, 0);
  assert.equal([...[...src.outputs][0].outputs][0], a.buses.music);
  assert.equal(src.started, 0.2);
});

test('synth sounds are built once and reused; unknown sounds are ignored', async () => {
  const a = engine();
  let builds = 0;
  a.register('beep', (ctx) => { builds++; return beep(ctx); });
  await a.unlock();
  a.play('beep'); a.play('beep');
  assert.equal(builds, 1);
  assert.equal(a.play('missing'), null);
  assert.ok(a.has('beep') && !a.has('missing'));
  // Bad registrations don't throw
  const warn = console.warn;
  console.warn = () => {};
  try {
    a.register('bad', 42);
    assert.ok(!a.has('bad'));
    a.register('broken', () => { throw new Error('boom'); });
    assert.equal(await a.load('broken'), null);
  } finally {
    console.warn = warn;
  }
});

test('URL sounds are fetched and decoded once', async () => {
  const fetched = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url) => { fetched.push(url); return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) }; };
  try {
    const a = engine();
    const ctx = a.context;
    ctx.decodeAudioData = (data) => Promise.resolve(ctx.createBuffer(1, 100, 8000));
    a.register('door', 'sounds/door.ogg');
    const [b1, b2] = await Promise.all([a.load('door'), a.load('door')]);
    assert.ok(b1 && b1 === b2);
    assert.deepEqual(fetched, ['sounds/door.ogg']);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('emitters loop, move, change volume and stop', async () => {
  const a = engine();
  a.register('hum', beep);
  await a.unlock();
  const hum = a.emitter('hum', { position: [0, 1, 0], volume: 0.4 });
  const ctx = a.context;
  const src = ctx.nodes.find((n) => n.type === 'source');
  const panner = ctx.nodes.find((n) => n.type === 'panner');
  assert.equal(src.loop, true);
  assert.equal(hum.playing, true);
  hum.setPosition({ x: 2, y: 0.5, z: -1 });
  assert.deepEqual([panner.positionX.value, panner.positionY.value, panner.positionZ.value], [2, 0.5, -1]);
  hum.setVolume(0.1);
  assert.equal([...src.outputs][0].gain.value, 0.1);
  hum.stop();
  assert.equal(hum.playing, false);
  assert.ok(src.stopped);
  hum.stop(); // twice is fine
  // A one-shot emitter stops "playing" when it ends
  const once = a.emitter('hum', { loop: false });
  const src2 = ctx.nodes.filter((n) => n.type === 'source').at(-1);
  assert.equal(src2.loop, false);
  src2.onended();
  assert.equal(once.playing, false);
});

test('createPanner gives a positional input that feeds the voice bus', () => {
  const a = engine();
  const p = a.createPanner({ position: [1, 1.6, 2] });
  assert.ok(p.input);
  assert.deepEqual(route(p.input), ['gain', 'panner', 'gain', 'gain', 'destination']);
  const panner = [...p.input.outputs][0];
  assert.equal([...panner.outputs][0], a.buses.voice);
  p.setPosition({ x: -1, y: 1.6, z: 0 });
  assert.deepEqual([panner.positionX.value, panner.positionY.value, panner.positionZ.value], [-1, 1.6, 0]);
  p.setVolume(0.3);
  assert.equal(p.input.gain.value, 0.3);
  p.disconnect();
  assert.equal(p.input.outputs.size, 0);
  // Other buses on request
  const q = a.createPanner({ bus: 'sfx' });
  assert.equal([...[...q.input.outputs][0].outputs][0], a.buses.sfx);
});

test('the listener follows the camera but never creates the context itself', () => {
  const before = FakeContext.instances.length;
  const a = engine();
  const h = Math.SQRT1_2;
  const camera = { position: { x: 1, y: 1.6, z: 3 }, quaternion: { x: 0, y: h, z: 0, w: h } };
  a.followCamera(camera);
  assert.equal(FakeContext.instances.length, before, 'no context created just to move the ears');
  const l = a.context.listener;
  a.followCamera(camera);
  assert.deepEqual([l.positionX.value, l.positionY.value, l.positionZ.value], [1, 1.6, 3]);
  assert.ok(Math.abs(l.forwardX.value + 1) < 1e-9 && Math.abs(l.forwardZ.value) < 1e-9);
  assert.ok(Math.abs(l.upY.value - 1) < 1e-9);
});

test('the play log exists only in debug mode', async () => {
  assert.equal(engine().log, null);
  const a = engine({ debug: true });
  a.register('beep', beep);
  a.play('beep', { position: [1, 2, 3] });
  await a.unlock();
  a.play('beep', { bus: 'music' });
  assert.deepEqual(a.log.map(({ name, played, position, bus }) => ({ name, played, position, bus })), [
    { name: 'beep', played: false, position: [1, 2, 3], bus: 'sfx' },
    { name: 'beep', played: true, position: null, bus: 'music' },
  ]);
});

test('while the place is only being shown, nothing is heard from a spot in it', async () => {
  const a = engine({ debug: true });
  a.register('beep', beep);
  await a.unlock();
  a.quiet = true;
  assert.equal(a.play('beep', { position: [1, 2, 3] }), null);
  assert.ok(a.play('beep'), 'sounds for you (buttons, somebody joining) still play');
  a.quiet = false;
  assert.ok(a.play('beep', { position: [1, 2, 3] }));
  assert.equal(a.log.length, 2);
});

// ---------- Synthesized starter sounds ----------

test('every starter sound synthesizes to clean, audible samples', () => {
  for (const sr of [16000, 48000]) {
    for (const [name, generate] of Object.entries(STARTER_SOUNDS)) {
      const d = generate(sr);
      assert.ok(d instanceof Float32Array && d.length > 0, name);
      let peak = 0;
      for (const v of d) {
        assert.ok(Number.isFinite(v), `${name} has a non-finite sample`);
        peak = Math.max(peak, Math.abs(v));
      }
      assert.ok(peak <= 1, `${name} clips (${peak})`);
      assert.ok(peak > 0.05, `${name} is silent (${peak})`);
      assert.ok(d.length / sr <= ROOM_TONE_SECONDS, `${name} is too long`);
    }
  }
});

test('the starter set covers the game sounds and every keypad button', () => {
  for (const name of ['step-1', 'step-4', 'jump', 'land', 'keypad-accept', 'keypad-error', 'key-pickup', 'door-unlock',
    'player-joined', 'chat-blip', 'ui-click', 'room-tone', 'clock-loop']) {
    assert.ok(STARTER_SOUNDS[name], name);
  }
  for (const k of Object.keys(DTMF)) assert.ok(STARTER_SOUNDS[`keypad-${k}`], k);
  assert.equal(Object.keys(DTMF).length, 12);
  const a = engine();
  registerStarterSounds(a);
  assert.ok(a.has('door-unlock') && a.has('keypad-5'));
});

test('footstep variations differ from each other and are repeatable', () => {
  const [a, b] = [footstep(16000, 1), footstep(16000, 2)];
  assert.notDeepEqual(a, b);
  assert.deepEqual(footstep(16000, 1), a);
});

test('the room tone loops without a click at the seam', () => {
  const d = STARTER_SOUNDS['room-tone'](16000);
  // The jump from the last sample back to the first is no bigger than a typical step
  let maxStep = 0;
  for (let i = 1; i < d.length; i++) maxStep = Math.max(maxStep, Math.abs(d[i] - d[i - 1]));
  assert.ok(Math.abs(d[0] - d[d.length - 1]) <= maxStep, `seam ${Math.abs(d[0] - d[d.length - 1])} vs max step ${maxStep}`);
});
