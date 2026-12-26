import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BUS_NAMES, DEFAULT_VOLUMES, VOLUME_STORAGE_KEY, clampVolume, loadVolumes, saveVolumes, volumeToGain, formatPercent,
} from '../client/audio-settings.js';
import { toXYZ, rotateByQuaternion, listenerFrame, distanceGain, SPATIAL_DEFAULTS } from '../client/audio-math.js';
import {
  stateSounds, keypadSoundName, createPicker, stepSound, landSound, createOnceGuard, StrideTracker, STEP_VARIANTS,
} from '../client/audio-rules.js';

const memoryStorage = () => {
  const data = new Map();
  return { getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, String(v)), data };
};
const close = (a, b, eps = 1e-9) => a.every((v, i) => Math.abs(v - b[i]) < eps);

// ---------- Volume settings ----------

test('volumes default when nothing is saved, and survive a save/load round trip', () => {
  const storage = memoryStorage();
  assert.deepEqual(loadVolumes(storage), { ...DEFAULT_VOLUMES });
  assert.deepEqual(loadVolumes(null), { ...DEFAULT_VOLUMES });
  const v = { master: 0.25, sfx: 0.5, music: 0, voice: 1 };
  assert.ok(saveVolumes(storage, v));
  assert.deepEqual(JSON.parse(storage.data.get(VOLUME_STORAGE_KEY)), v);
  assert.deepEqual(loadVolumes(storage), v);
});

test('saved volumes are clamped and junk falls back to defaults', () => {
  const storage = memoryStorage();
  storage.setItem(VOLUME_STORAGE_KEY, JSON.stringify({ master: 7, sfx: -1, music: 'loud', voice: null }));
  assert.deepEqual(loadVolumes(storage), { master: 1, sfx: 0, music: DEFAULT_VOLUMES.music, voice: DEFAULT_VOLUMES.voice });
  storage.setItem(VOLUME_STORAGE_KEY, '{not json');
  assert.deepEqual(loadVolumes(storage), { ...DEFAULT_VOLUMES });
  assert.equal(clampVolume('0.3'), 0.3);
  assert.equal(clampVolume(undefined, 0.4), 0.4);
  assert.equal(clampVolume(NaN, 0.4), 0.4);
  assert.equal(clampVolume(true, 0.4), 0.4);
});

test('storage that throws (blocked or full) never breaks the game', () => {
  const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('full'); } };
  assert.deepEqual(loadVolumes(broken), { ...DEFAULT_VOLUMES });
  assert.equal(saveVolumes(broken, DEFAULT_VOLUMES), false);
});

test('slider volume maps to gain on a squared curve', () => {
  assert.equal(volumeToGain(0), 0);
  assert.equal(volumeToGain(1), 1);
  assert.equal(volumeToGain(0.5), 0.25);
  assert.equal(volumeToGain(3), 1);
  assert.equal(formatPercent(0.456), '46%');
  assert.deepEqual([...BUS_NAMES], ['master', 'sfx', 'music', 'voice']);
});

// ---------- Positional math ----------

test('positions come from arrays or Vector3-like objects', () => {
  assert.deepEqual(toXYZ([1, 2, 3]), [1, 2, 3]);
  assert.deepEqual(toXYZ({ x: 1, y: 2, z: 3 }), [1, 2, 3]);
  assert.deepEqual(toXYZ(new Float32Array([1, 2, 3])), [1, 2, 3]);
  assert.equal(toXYZ(null), null);
  assert.equal(toXYZ([1, 2]), null);
  assert.equal(toXYZ({ x: 1, y: NaN, z: 3 }), null);
});

test('the listener faces where the camera looks', () => {
  // Unrotated camera looks down -Z with +Y up
  let f = listenerFrame({ x: 1, y: 1.6, z: 3 }, { x: 0, y: 0, z: 0, w: 1 });
  assert.deepEqual(f.position, [1, 1.6, 3]);
  assert.ok(close(f.forward, [0, 0, -1]) && close(f.up, [0, 1, 0]));
  // Yaw 90 degrees left (positive rotation about Y): now looking down -X
  const h = Math.SQRT1_2;
  f = listenerFrame([0, 0, 0], { x: 0, y: h, z: 0, w: h });
  assert.ok(close(f.forward, [-1, 0, 0]), `forward ${f.forward}`);
  assert.ok(close(f.up, [0, 1, 0]));
  // Pitch 90 degrees up (about X): looking at the ceiling, up points backwards (+Z)
  f = listenerFrame([0, 0, 0], [h, 0, 0, h]);
  assert.ok(close(f.forward, [0, 1, 0]) && close(f.up, [0, 0, 1]), `forward ${f.forward} up ${f.up}`);
  assert.ok(close(rotateByQuaternion([1, 0, 0], [0, 0, 0, 1]), [1, 0, 0]));
});

test('the distance model is full volume up close and halves with each doubling of distance', () => {
  const ref = SPATIAL_DEFAULTS.refDistance;
  assert.equal(distanceGain(0), 1);
  assert.equal(distanceGain(ref), 1);
  assert.ok(Math.abs(distanceGain(2 * ref) - 0.5) < 1e-9);
  // Across the 8 m room a sound is quiet but clearly audible
  const far = distanceGain(8);
  assert.ok(far > 0.1 && far < 0.3, `gain at 8 m: ${far}`);
  // Beyond maxDistance it stops getting quieter
  assert.equal(distanceGain(1000), distanceGain(SPATIAL_DEFAULTS.maxDistance));
});

// ---------- State diff -> sounds ----------

const state = (puzzle = {}) => ({ puzzle: { keyPickedUpBy: null, keypadSolved: false, doorOpen: false, ...puzzle } });

test('the first state of a game and unchanged states make no sound', () => {
  assert.deepEqual(stateSounds(null, state()), []);
  assert.deepEqual(stateSounds(state(), state()), []);
  assert.deepEqual(stateSounds(state({ keypadSolved: true }), state({ keypadSolved: true })), []);
});

test('world changes by anyone map to sounds at the right object', () => {
  assert.deepEqual(stateSounds(state(), state({ keyPickedUpBy: 'b' })), [{ sound: 'key-pickup', at: 'key' }]);
  assert.deepEqual(stateSounds(state(), state({ keypadSolved: true })), [{ sound: 'keypad-accept', at: 'keypad' }]);
  assert.deepEqual(
    stateSounds(state({ keypadSolved: true, keyPickedUpBy: 'a' }), state({ keypadSolved: true, keyPickedUpBy: 'a', doorOpen: true })),
    [{ sound: 'door-open', at: 'door' }],
  );
  // Holder left: the key goes back on the desk
  assert.deepEqual(stateSounds(state({ keyPickedUpBy: 'a' }), state()), [{ sound: 'key-drop', at: 'key' }]);
  // Several changes in one update all sound
  assert.equal(stateSounds(state(), state({ keyPickedUpBy: 'a', keypadSolved: true })).length, 2);
});

test('keypad buttons have their own sounds', () => {
  assert.equal(keypadSoundName('7'), 'keypad-7');
  assert.equal(keypadSoundName(0), 'keypad-0');
  assert.equal(keypadSoundName('clear'), 'keypad-clear');
  assert.equal(keypadSoundName('enter'), 'keypad-enter');
  assert.equal(keypadSoundName('x'), null);
});

test('footstep variations never repeat back to back', () => {
  let seed = 1;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const pick = createPicker(STEP_VARIANTS, rand);
  let prev = null;
  const seen = new Set();
  for (let i = 0; i < 200; i++) {
    const s = pick();
    assert.notEqual(s, prev);
    assert.ok(STEP_VARIANTS.includes(s));
    seen.add(s);
    prev = s;
  }
  assert.equal(seen.size, STEP_VARIANTS.length);
  assert.equal(createPicker(['only'])(), 'only');
});

test('crouching steps are quieter and sprinting steps louder than walking', () => {
  const mid = () => 0.5;
  const crouch = stepSound({ crouching: true }, mid), walk = stepSound({}, mid), sprint = stepSound({ sprinting: true }, mid);
  assert.ok(crouch.volume < walk.volume && walk.volume < sprint.volume);
  assert.ok(crouch.rate < walk.rate && walk.rate < sprint.rate);
  assert.equal(stepSound(undefined, mid).volume, walk.volume);
});

test('landing gets louder and deeper with impact speed', () => {
  const soft = landSound(2), hard = landSound(9);
  assert.ok(hard.volume > soft.volume && hard.rate < soft.rate);
  assert.ok(landSound(100).volume <= 1);
  assert.equal(landSound(0.1), null);
  assert.ok(landSound(undefined).volume > 0); // no speed given: a normal landing
});

test('the once guard lets a sound through once per window', () => {
  let now = 0;
  const once = createOnceGuard(1000, () => now);
  assert.ok(once('a'));
  assert.ok(!once('a'));
  assert.ok(once('b'));
  now = 999;
  assert.ok(!once('a'));
  now = 1001;
  assert.ok(once('a'));
});

// ---------- Other players' footsteps ----------

const walk = (tracker, id, { speed, seconds, dt = 1 / 60, y = () => 0.8, x0 = 0 }) => {
  const steps = [];
  for (let t = 0; t <= seconds + 1e-9; t += dt) {
    const s = tracker.update(id, [x0 + speed * t, y(t), 0], dt);
    if (s) steps.push(s);
  }
  return steps;
};

test('walking produces a step every stride', () => {
  const steps = walk(new StrideTracker({ stride: 1 }), 'a', { speed: 3, seconds: 4 });
  // 12 m walked -> about 12 steps
  assert.ok(steps.length >= 11 && steps.length <= 13, `${steps.length} steps`);
  assert.ok(steps.every((s) => !s.sprinting && !s.crouching));
});

test('standing still is silent and sneaking counts as crouching, running as sprinting', () => {
  assert.equal(walk(new StrideTracker(), 'a', { speed: 0, seconds: 3 }).length, 0);
  const sneak = walk(new StrideTracker(), 'a', { speed: 1, seconds: 4 });
  assert.ok(sneak.length > 0 && sneak.every((s) => s.crouching));
  const run = walk(new StrideTracker(), 'a', { speed: 6, seconds: 3 });
  // (the first step comes before the smoothed speed has caught up)
  assert.ok(run.length > 2 && run.slice(1).every((s) => s.sprinting));
});

test('somebody put somewhere else glides there without a flurry of steps', () => {
  const tracker = new StrideTracker(), dt = 1 / 60;
  let x = 0, steps = 0;
  tracker.update('a', [x, 0, 0], dt);
  for (let i = 0; i < 40; i++) { x += (6 - x) * dt * 12; if (tracker.update('a', [x, 0, 0], dt)) steps++; } // (main.js eases avatars like this)
  assert.ok(steps <= 1, `${steps} steps`);
});

test('teleports and time in the air make no footsteps', () => {
  const tracker = new StrideTracker();
  tracker.update('a', [0, 0.8, 0], 1 / 60);
  assert.equal(tracker.update('a', [5, 0.8, 5], 1 / 60), null); // respawn
  // A jump: moving forward while going up and down quickly
  const jumpSteps = walk(tracker, 'a', { speed: 3, seconds: 0.6, x0: 5, y: (t) => 0.8 + 4 * t - 5 * t * t * 1.3 });
  assert.equal(jumpSteps.length, 0);
  tracker.forget('a');
  assert.equal(tracker.players.size, 0);
});
