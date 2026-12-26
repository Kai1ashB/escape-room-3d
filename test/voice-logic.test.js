import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isCaller, planCalls, diffPeers, relaySlots, voiceLines, VOICE_SLOTS, micStatus, micOnSignal, micErrorMessage, clampVolume, volumeFor,
  effectiveGain, volumeGain, BOOST_DB, sanitizeSettings, loadSettings, saveSettings, SETTINGS_KEY, DEFAULT_SETTINGS,
  rmsLevel, createSpeakingDetector, applyVoiceMessage,
} from '../client/voice-logic.js';
import { readPosition, toPositionArg, listenerFromMatrix, createEngineOutput, createVoiceStrip, LIMITER } from '../client/voice-output.js';

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return { getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, String(v)), data };
}

test('exactly one side of every pair places the call', () => {
  const ids = ['escroom3d-v1-ABCDE', '0f3a-guest', 'b71c-guest', 'zz-last', '9-first', 'a-mid'];
  for (const a of ids) for (const b of ids) {
    if (a === b) continue;
    assert.equal(isCaller(a, b) !== isCaller(b, a), true, `${a} / ${b}`);
  }
});

test('planCalls splits the room into calls to place and calls to expect', () => {
  const ids = ['b', 'a', 'c', 'd', 'a'];
  const plan = planCalls('b', ids);
  assert.deepEqual(plan, { call: ['c', 'd'], expect: ['a'] });
  // Across the whole room every pair appears exactly once in someone's call list
  const room = ['a', 'b', 'c', 'd', 'e', 'f'];
  const pairs = room.flatMap((self) => planCalls(self, room).call.map((other) => [self, other].sort().join('-')));
  assert.equal(pairs.length, 15);
  assert.equal(new Set(pairs).size, 15);
});

test('diffPeers reports who joined and who left', () => {
  assert.deepEqual(diffPeers(['a', 'b'], ['b', 'c']), { add: ['c'], remove: ['a'] });
  assert.deepEqual(diffPeers([], []), { add: [], remove: [] });
});

test('mic status covers off, pending, muted, push-to-talk and open mic', () => {
  assert.deepEqual(micStatus({}), { state: 'off', transmitting: false });
  assert.deepEqual(micStatus({ pending: true, hasMic: true }), { state: 'pending', transmitting: false });
  assert.deepEqual(micStatus({ hasMic: true, mode: 'ptt' }), { state: 'ptt', transmitting: false });
  assert.deepEqual(micStatus({ hasMic: true, mode: 'ptt', pttHeld: true }), { state: 'live', transmitting: true });
  assert.deepEqual(micStatus({ hasMic: true, mode: 'open' }), { state: 'open', transmitting: true });
  assert.deepEqual(micStatus({ hasMic: true, mode: 'open', muted: true }), { state: 'muted', transmitting: false });
  assert.deepEqual(micStatus({ hasMic: true, mode: 'ptt', muted: true, pttHeld: true }), { state: 'muted', transmitting: false });
  assert.deepEqual(micStatus({ hasMic: true, mode: 'open', sourceMuted: true }), { state: 'muted', transmitting: false });
  assert.deepEqual(micStatus({ hasMic: false, pttHeld: true }), { state: 'off', transmitting: false });
});

test('the room is told the mic is on only when it is acquired and not muted', () => {
  assert.equal(micOnSignal({ hasMic: true }), true);
  assert.equal(micOnSignal({ hasMic: true, muted: true }), false);
  assert.equal(micOnSignal({ hasMic: true, sourceMuted: true }), false);
  assert.equal(micOnSignal({ hasMic: false }), false);
});

test('mic errors become clear messages', () => {
  assert.match(micErrorMessage({ name: 'NotAllowedError' }), /blocked/);
  assert.match(micErrorMessage({ name: 'NotFoundError' }), /No microphone/);
  assert.match(micErrorMessage({ name: 'NotReadableError' }), /busy/);
  assert.match(micErrorMessage({ name: 'insecure' }), /https/);
  assert.match(micErrorMessage(new Error('weird')), /weird/);
  for (const name of ['NotAllowedError', 'NotFoundError', 'NotReadableError', 'Other']) {
    assert.match(micErrorMessage({ name }), /still hear everyone/);
  }
});

test('volumes are clamped, default to 100% and deafen silences everyone', () => {
  assert.equal(clampVolume(5), 2);
  assert.equal(clampVolume(-1), 0);
  assert.equal(clampVolume('abc'), 1);
  assert.equal(volumeFor({ volumes: { Ann: 0.5 } }, 'Ann'), 0.5);
  assert.equal(volumeFor({ volumes: {} }, 'Bo'), 1);
  assert.equal(effectiveGain({ volume: 0.7 }), volumeGain(0.7));
  assert.equal(effectiveGain({ volume: 0.7, deafened: true }), 0);
});

test('a volume slider is clearly heard along its whole length', () => {
  assert.equal(volumeGain(0), 0);
  assert.equal(volumeGain(1), 1);
  const db = (v) => 20 * Math.log10(volumeGain(v));
  assert.ok(Math.abs(db(2) - BOOST_DB) < 1e-9 && BOOST_DB >= 12, 'the top is much louder than 100%');
  for (let v = 0.1; v < 2; v += 0.1) assert.ok(db(v + 0.1) - db(v) > 0.5, `louder from ${v.toFixed(1)}`);
});

test('every voice goes through its own volume and a limiter', () => {
  const links = [];
  const node = (name, extra = {}) => ({ name, connect: (to) => links.push(`${name}>${to.name}`), disconnect: () => links.push(`${name} off`), ...extra });
  const param = () => ({ value: 0, setTargetAtTime(v) { this.value = v; } });
  let gains = 0;
  const strip = createVoiceStrip({
    currentTime: 0,
    createGain: () => node(`gain${++gains}`, { gain: param() }),
    createDynamicsCompressor: () => node('limiter', Object.fromEntries(Object.keys(LIMITER).map((k) => [k, param()]))),
  });
  assert.deepEqual(links, ['gain1>limiter', 'limiter>gain2']);
  assert.equal(strip.output.name, 'gain2');
  assert.ok(strip.output.gain.value > 0.6 && strip.output.gain.value < 0.7, 'takes off the makeup gain');
  strip.setVolume(3);
  assert.equal(strip.input.gain.value, 3);
  strip.disconnect();
  assert.deepEqual(links.slice(2), ['gain1 off', 'limiter off', 'gain2 off']);
  const plain = createVoiceStrip({ currentTime: 0, createGain: () => node('only', { gain: param() }) });
  assert.equal(plain.input, plain.output);
});

test('settings default to push-to-talk with the mic off', () => {
  const s = loadSettings(memoryStorage());
  assert.deepEqual(s, { ...DEFAULT_SETTINGS, volumes: {} });
  assert.equal(s.mode, 'ptt');
  assert.equal(s.micWanted, false);
});

test('settings survive a save/load round trip', () => {
  const storage = memoryStorage();
  const s = { mode: 'open', micWanted: true, muted: true, deafened: true, volumes: { Ann: 0.25, Bo: 1.5 } };
  assert.equal(saveSettings(s, storage), true);
  assert.deepEqual(loadSettings(storage), s);
});

test('broken or hostile stored settings fall back to safe values', () => {
  assert.deepEqual(loadSettings(memoryStorage({ [SETTINGS_KEY]: '{not json' })).mode, 'ptt');
  const s = loadSettings(memoryStorage({ [SETTINGS_KEY]: JSON.stringify({ mode: 'shout', micWanted: 'yes', volumes: { Ann: 99, Bo: 'x', '': 1 } }) }));
  assert.deepEqual(s, { mode: 'ptt', micWanted: false, muted: false, deafened: false, volumes: { Ann: 2 } });
  assert.deepEqual(sanitizeSettings(null), { ...DEFAULT_SETTINGS, volumes: {} });
  // Storage that throws (private mode) doesn't break anything
  const throwing = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
  assert.equal(loadSettings(throwing).mode, 'ptt');
  assert.equal(saveSettings(DEFAULT_SETTINGS, throwing), false);
});

test('rms level of silence, a full-scale square wave and a sine', () => {
  assert.equal(rmsLevel(new Float32Array(128)), 0);
  assert.equal(rmsLevel(Float32Array.from({ length: 128 }, (_, i) => (i % 2 ? 1 : -1))), 1);
  const sine = Float32Array.from({ length: 1000 }, (_, i) => Math.sin((i / 1000) * Math.PI * 2 * 10));
  assert.ok(Math.abs(rmsLevel(sine) - Math.SQRT1_2) < 0.01);
  assert.equal(rmsLevel([]), 0);
});

test('speaking detector has a threshold, hysteresis and a hold time', () => {
  const d = createSpeakingDetector({ on: 0.02, off: 0.01, holdMs: 300 });
  assert.equal(d.update(0.015, 0), false); // below the start threshold
  assert.equal(d.update(0.05, 100), true);
  assert.equal(d.update(0.012, 200), true); // above the stop threshold keeps talking
  assert.equal(d.update(0.001, 400), true); // short pause inside the hold
  assert.equal(d.update(0.001, 600), false); // hold expired (last loud at 200)
  d.update(0.5, 700);
  d.reset();
  assert.equal(d.speaking, false);
});

test('voice messages update who has their mic on', () => {
  const map = new Map();
  assert.equal(applyVoiceMessage(map, { t: 'voice', id: 'a', micOn: true }), true);
  assert.equal(applyVoiceMessage(map, { t: 'voice', id: 'a', micOn: true }), false);
  assert.equal(applyVoiceMessage(map, { t: 'voice', id: 'a', micOn: false }), true);
  assert.equal(applyVoiceMessage(map, { t: 'voice' }), false);
  assert.equal(map.get('a'), false);
});

test('output helpers read positions and the camera listener', () => {
  assert.deepEqual(readPosition([1, 2, 3]), [1, 2, 3]);
  assert.deepEqual(readPosition({ x: 4, y: 5, z: 6 }), [4, 5, 6]);
  const p = toPositionArg({ x: 1, y: 2, z: 3 });
  assert.deepEqual([p[0], p[1], p[2], p.x, p.y, p.z], [1, 2, 3, 1, 2, 3]);
  // Identity camera at (1, 1.6, 3): looks down -Z with +Y up
  const m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 1.6, 3, 1];
  assert.deepEqual(listenerFromMatrix(m), { position: [1, 1.6, 3], forward: [-0, -0, -1], up: [0, 1, 0] });
});

test('the audio-engine adapter maps onto audio.createPanner on the voice bus', () => {
  const calls = [];
  const audio = {
    context: { state: 'running' },
    buses: { voice: { name: 'voice-bus' } },
    createPanner(opts) {
      calls.push(['create', opts.bus, [...opts.position]]);
      return {
        input: { name: 'input' },
        setPosition: (pos) => calls.push(['pos', pos.x, pos.y, pos.z]),
        setVolume: (v) => calls.push(['vol', v]),
        disconnect: () => calls.push(['disconnect']),
      };
    },
  };
  const out = createEngineOutput(audio);
  assert.equal(out.context, audio.context);
  assert.equal(out.bus, audio.buses.voice);
  const p = out.createPanner({ position: { x: 1, y: 2, z: 3 } });
  assert.equal(p.input.name, 'input');
  p.setPosition({ x: 4, y: 5, z: 6 });
  p.setVolume(0.5);
  p.disconnect();
  out.updateListener({}); // engine owns the listener: no-op
  assert.deepEqual(calls, [['create', 'voice', [1, 2, 3]], ['pos', 4, 5, 6], ['vol', 0.5], ['disconnect']]);
});

test('room-wide voices play straight to the voice bus, with no panner to throw them to one ear', () => {
  const links = [], bus = { name: 'voice-bus' };
  const gain = { gain: { setTargetAtTime: (v) => links.push(['vol', v]) }, connect: (to) => links.push(['connect', to]), disconnect: () => links.push(['disconnect']) };
  const audio = { context: { currentTime: 0, createGain: () => gain }, buses: { voice: bus }, createPanner: () => assert.fail('no panner') };
  const v = createEngineOutput(audio).createDirect();
  assert.equal(v.input, gain);
  assert.equal(gain.channelCount, 1);
  v.setPosition({ x: 4, y: 5, z: 6 }); // does nothing
  v.setVolume(0.5);
  v.disconnect();
  assert.deepEqual(links, [['connect', bus], ['vol', 0.5], ['disconnect']]);
});

test('the host forwards each voice on its owner\'s channel, never back to its owner', () => {
  const players = [{ id: 'host', slot: 0 }, { id: 'pA', slot: 1 }, { id: 'pB', slot: 2 }, { id: 'pC', slot: 4 }];
  const on = new Set(['host', 'pA', 'pC']);
  const toA = relaySlots(players, 'pA', (id) => on.has(id));
  assert.equal(toA.length, VOICE_SLOTS);
  const pad = (a) => [...a, ...Array(VOICE_SLOTS - a.length).fill(null)];
  assert.deepEqual(toA, pad(['host', null, null, null, 'pC']));
  assert.deepEqual(relaySlots(players, 'pB', (id) => on.has(id)), pad(['host', 'pA', null, null, 'pC']));
  // bad slots are ignored
  assert.deepEqual(relaySlots([{ id: 'x', slot: VOICE_SLOTS }, { id: 'y' }, { id: 'z', slot: -1 }], 'q', () => true), Array(VOICE_SLOTS).fill(null));
});

test('voice channels are ordered by m-line (numbered mids), stopped ones skipped', () => {
  const t = (mid, stopped = false) => ({ mid, stopped });
  assert.deepEqual(voiceLines([t('2'), t('0'), t('1'), t('3', true)]).map((x) => x.mid), ['0', '1', '2']);
  assert.deepEqual(voiceLines([t(null), t('0')]).map((x) => x.mid), [null, '0']); // not negotiated yet: as given
});

test('there is a voice channel for every player a room can hold', async () => {
  const { MAX_PLAYERS } = await import('../client/rooms.js');
  assert.equal(VOICE_SLOTS, MAX_PLAYERS);
});

test('voice calls ask Opus for mono, error correction and silence suppression', async () => {
  const { tuneOpus } = await import('../client/voice-logic.js');
  const sdp = 'v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111 0\r\na=rtpmap:111 opus/48000/2\r\na=fmtp:111 minptime=10;useinbandfec=0\r\na=rtpmap:0 PCMU/8000\r\n';
  const out = tuneOpus(sdp);
  assert.match(out, /a=fmtp:111 minptime=10;useinbandfec=1;stereo=0;sprop-stereo=0;usedtx=1;maxaveragebitrate=32000\r\n/);
  assert.ok(out.includes('a=rtpmap:0 PCMU/8000'));
  // no fmtp line yet: one is added after the rtpmap
  const bare = tuneOpus('m=audio 9 x 96\r\na=rtpmap:96 opus/48000/2\r\na=other\r\n');
  assert.match(bare, /a=rtpmap:96 opus\/48000\/2\r\na=fmtp:96 stereo=0;sprop-stereo=0;useinbandfec=1;usedtx=1;maxaveragebitrate=32000\r\na=other/);
});
