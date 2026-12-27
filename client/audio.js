// Audio engine: one shared Web Audio graph for sound effects, music/ambience and voice.
//
//   import { audio } from './audio.js';
//
// Everything here fails quietly: if Web Audio is missing or blocked, every call still
// works and simply makes no sound (no exceptions). Check `audio.available` if you care.
//
// ---------- API ----------
//   audio.available            false when Web Audio is missing or failed to start
//   audio.context              the AudioContext, created on first use (null if unavailable).
//                              It is resumed on the first click/key press (`gesture` event)
//                              and on any later click/key press if the browser suspended it.
//   audio.running              true once the context is actually producing sound
//   audio.unlock()             create/resume the context (call from a user gesture); Promise<boolean>
//   audio.buses                { master, sfx, music, voice } GainNodes: sfx/music/voice -> master
//                              -> speakers (all null if unavailable). Connect your own nodes here.
//
//   audio.register(name, source)
//       source: a URL (fetched and decoded the first time it's needed), an AudioBuffer, or a
//       synth function (ctx) => AudioBuffer (run once, on first use). See audio-synth.js.
//   audio.load(name)           Promise<AudioBuffer|null>, to preload a sound
//   audio.fill(name, buffer)   hands over a synth sound that was made ahead (sound-maker.js)
//   audio.has(name)
//
//   audio.play(name, { position, volume = 1, rate = 1, bus = 'sfx', delay = 0,
//                      refDistance, maxDistance, rolloffFactor })  -> { stop() } | null
//       One-shot. With `position` ([x, y, z] or THREE.Vector3, in world meters) the sound is
//       3D (HRTF panning, inverse distance falloff; see SPATIAL_DEFAULTS in audio-math.js),
//       otherwise it plays straight to the ears (UI sounds, your own footsteps).
//       Sounds requested while the context is suspended are dropped, not queued.
//
//   audio.emitter(name, { position, loop = true, volume = 1, rate = 1, bus = 'sfx',
//                         refDistance, maxDistance, rolloffFactor })
//       -> { setPosition(p), setVolume(v), stop(), playing }
//       An ongoing sound attached to something in the world (a humming machine, a ticking
//       clock). Give a position at creation for a 3D emitter; setPosition() moves it.
//       `playing` stays true until stop() is called or a non-looping sound ends.
//
//   audio.createPanner({ position, bus = 'voice', volume = 1, refDistance, maxDistance, rolloffFactor })
//       -> { input, setPosition(p), setVolume(v), disconnect() }
//       A 3D input any AudioNode can connect into, e.g. a voice chat stream:
//         const p = audio.createPanner({ position: avatar.position });
//         audio.context.createMediaStreamSource(stream).connect(p.input);
//         // every frame: p.setPosition(avatar.position)
//       `input` is null when audio is unavailable.
//
//   audio.volumes              { master, sfx, music, voice } slider values 0..1
//   audio.getVolume(bus) / audio.setVolume(bus, value)
//                              saved in localStorage ('audio.volumes'); the gain applied is
//                              volume² (see audio-settings.js)
//
//   audio.setListener(position, forward, up) / audio.followCamera(camera)
//       Where the ears are. Done for you every frame from the game camera (`tick` event).
//
//   audio.log                  with ?debug=1 in the page URL: an array of every play/emitter
//                              request ({ t, kind, name, bus, position, volume, rate, played }),
//                              and the engine is exposed as window.__audio. Otherwise null.
//
// Bus names for sliders: master = "Master volume", sfx = "Effects", music = "Music",
// voice = "Voice chat". Starter sound names are listed in audio-synth.js (STARTER_SOUNDS);
// client/game-audio.js decides which game event plays which sound.
//
// ---------- How puzzles use audio ----------
// Sound can be a clue, not just decoration. Because play() and emitter() take a world
// position and the listener follows the camera, players can find things by ear:
//   * A hidden clock: an emitter that loops 'clock-loop' (tick-tock, one second) from inside
//     a drawer or behind a painting. Players walk around until the ticking is loudest (and
//     comes from straight ahead with headphones), then search there. Stop it once found:
//       const clock = audio.emitter('clock-loop', { position: [3.5, 0.6, -2], volume: 0.7 });
//       ...when the room state says it was found: clock.stop();
//   * A melody clue: play notes in sequence with `delay` (e.g. keypad tones as a code:
//       [4, 7, 2, 1].forEach((d, i) => audio.play(`keypad-${d}`, { position: radio, delay: i * 0.4 }));
//     ) from a music box or radio, and have players repeat it on the keypad.
//   * Shared discoveries: drive sounds from the authoritative room state (see stateSounds()
//     in audio-rules.js) so every player hears the hidden compartment pop open, not just
//     the one who opened it.
//   * Distance as information: distanceGain() in audio-math.js says how loud a source is
//     from a given distance, e.g. to tune a "getting warmer" hum.
// Keep puzzle sounds on the 'sfx' bus (players turn music down) and keep clues audible
// without headphones by also giving a visual hint somewhere.
import { on } from './events.js';
import { BUS_NAMES, clampVolume, loadVolumes, saveVolumes, volumeToGain } from './audio-settings.js';
import { SPATIAL_DEFAULTS, listenerFrame, toXYZ } from './audio-math.js';

const LOG_LIMIT = 500;
const NO_BUSES = Object.freeze({ master: null, sfx: null, music: null, voice: null });
const noop = () => {};
const inertEmitter = () => ({ setPosition: noop, setVolume: noop, stop: noop, playing: false });
const inertPanner = () => ({ input: null, setPosition: noop, setVolume: noop, disconnect: noop });
const isAudioBuffer = (b) => Boolean(b) && typeof b.getChannelData === 'function';

function safeLocalStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null; // e.g. storage blocked by privacy settings
  }
}

function disconnectAll(...nodes) {
  for (const n of nodes) {
    try {
      n?.disconnect();
    } catch {
      // already disconnected
    }
  }
}

function setParam(param, value) {
  if (param) param.value = value;
}

function setPannerPosition(panner, [x, y, z]) {
  if (panner.positionX) {
    panner.positionX.value = x;
    panner.positionY.value = y;
    panner.positionZ.value = z;
  } else panner.setPosition?.(x, y, z);
}

// decodeAudioData is promise-based in current browsers and callback-only in old Safari
function decode(ctx, data) {
  return new Promise((resolve, reject) => {
    const result = ctx.decodeAudioData(data, resolve, reject);
    result?.then?.(resolve, reject);
  });
}

export class AudioEngine {
  #Ctx;
  #ctx = null;
  #failed = false;
  #buses = null;
  #storage;
  #volumes;
  #sounds = new Map(); // name -> { kind, source, buffer, promise, failed }
  #warned = new Set();

  // Options are for tests: AudioContextClass (null = no Web Audio), storage, debug.
  constructor({ AudioContextClass, storage, debug = false } = {}) {
    this.#Ctx = AudioContextClass === undefined ? globalThis.AudioContext || globalThis.webkitAudioContext || null : AudioContextClass;
    this.#storage = storage === undefined ? safeLocalStorage() : storage;
    this.#volumes = loadVolumes(this.#storage);
    this.log = debug ? [] : null;
  }

  get available() {
    return Boolean(this.#Ctx) && !this.#failed;
  }

  get started() {
    return Boolean(this.#ctx);
  }

  get running() {
    return this.#ctx?.state === 'running';
  }

  get context() {
    return this.#ensure();
  }

  get buses() {
    this.#ensure();
    return this.#buses ?? NO_BUSES;
  }

  #ensure() {
    if (this.#ctx || this.#failed || !this.#Ctx) return this.#ctx;
    try {
      const ctx = new this.#Ctx({ latencyHint: 'interactive' });
      const gain = (destination) => {
        const g = ctx.createGain();
        g.connect(destination);
        return g;
      };
      const master = gain(ctx.destination);
      const buses = { master, sfx: gain(master), music: gain(master), voice: gain(master) };
      for (const bus of BUS_NAMES) setParam(buses[bus].gain, volumeToGain(this.#volumes[bus]));
      this.#ctx = ctx;
      this.#buses = buses;
    } catch (err) {
      this.#failed = true;
      this.#ctx = null;
      this.#buses = null;
      this.#warn('init', 'Web Audio is unavailable; the game continues without sound', err);
    }
    return this.#ctx;
  }

  #warn(key, message, err) {
    if (this.#warned.has(key)) return;
    this.#warned.add(key);
    console.warn(`[audio] ${message}`, err?.message ?? err ?? '');
  }

  #record(entry) {
    if (!this.log) return;
    this.log.push({ t: Math.round(globalThis.performance?.now() ?? Date.now()), ...entry });
    if (this.log.length > LOG_LIMIT) this.log.splice(0, this.log.length - LOG_LIMIT);
  }

  #bus(name) {
    return this.#buses[name] ?? this.#buses.sfx;
  }

  #panner(ctx, position, { refDistance, maxDistance, rolloffFactor } = {}) {
    const p = ctx.createPanner();
    p.panningModel = 'HRTF';
    p.distanceModel = 'inverse';
    p.refDistance = refDistance ?? SPATIAL_DEFAULTS.refDistance;
    p.maxDistance = maxDistance ?? SPATIAL_DEFAULTS.maxDistance;
    p.rolloffFactor = rolloffFactor ?? SPATIAL_DEFAULTS.rolloffFactor;
    setPannerPosition(p, position);
    return p;
  }

  // Create and/or resume the context. Browsers only allow this during a click or key press.
  unlock() {
    try {
      const ctx = this.#ensure();
      if (!ctx || ctx.state === 'closed') return Promise.resolve(false);
      if (ctx.state === 'running') return Promise.resolve(true);
      return Promise.resolve(ctx.resume()).then(() => ctx.state === 'running', () => false);
    } catch (err) {
      this.#warn('resume', 'could not start audio', err);
      return Promise.resolve(false);
    }
  }

  // ---------- Volumes ----------

  get volumes() {
    return { ...this.#volumes };
  }

  getVolume(bus) {
    return this.#volumes[bus] ?? 0;
  }

  setVolume(bus, value) {
    if (!BUS_NAMES.includes(bus)) return;
    const v = clampVolume(value, this.#volumes[bus]);
    this.#volumes[bus] = v;
    saveVolumes(this.#storage, this.#volumes);
    try {
      setParam(this.#buses?.[bus]?.gain, volumeToGain(v));
    } catch (err) {
      this.#warn('volume', 'could not change volume', err);
    }
  }

  // ---------- Sounds ----------

  register(name, source) {
    const kind = typeof source === 'string' ? 'url' : typeof source === 'function' ? 'synth' : isAudioBuffer(source) ? 'buffer' : null;
    if (typeof name !== 'string' || !name || !kind) {
      this.#warn(`register:${name}`, `can't register sound "${name}": expected a URL, AudioBuffer or synth function`);
      return this;
    }
    this.#sounds.set(name, { kind, source, buffer: kind === 'buffer' ? source : null, promise: null, failed: false });
    return this;
  }

  has(name) {
    return this.#sounds.has(name);
  }

  // A synth sound's buffer, made ahead of time (sound-maker.js): used unless the sound's been needed already
  fill(name, buffer) {
    const sound = this.#sounds.get(name);
    if (sound?.kind !== 'synth' || sound.buffer || sound.failed || !isAudioBuffer(buffer)) return false;
    sound.buffer = buffer;
    return true;
  }

  // The buffer if it can be had right now (already loaded, or a synth function)
  #bufferNow(name, sound, ctx) {
    if (sound.buffer || sound.failed) return sound.buffer;
    if (sound.kind === 'synth') {
      try {
        sound.buffer = sound.source(ctx);
        if (!isAudioBuffer(sound.buffer)) throw new Error('synth function did not return an AudioBuffer');
      } catch (err) {
        sound.buffer = null;
        sound.failed = true;
        this.#warn(`synth:${name}`, `couldn't synthesize sound "${name}"`, err);
      }
    }
    return sound.buffer;
  }

  load(name) {
    try {
      const sound = this.#sounds.get(name);
      const ctx = this.#ensure();
      if (!sound || !ctx) return Promise.resolve(null);
      const now = this.#bufferNow(name, sound, ctx);
      if (now || sound.kind !== 'url' || sound.failed) return Promise.resolve(now);
      sound.promise ??= fetch(sound.source)
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.arrayBuffer();
        })
        .then((data) => decode(ctx, data))
        .then(
          (buffer) => (sound.buffer = buffer),
          (err) => {
            sound.failed = true;
            this.#warn(`load:${name}`, `couldn't load sound "${name}" from ${sound.source}`, err);
            return null;
          },
        );
      return sound.promise;
    } catch (err) {
      this.#warn(`load:${name}`, `couldn't load sound "${name}"`, err);
      return Promise.resolve(null);
    }
  }

  // While you're only being shown the place (the waiting room before a map, its intro clip), nothing is
  // heard from any spot in it: no footsteps, nobody at work. Its hum, its weather and the music go on.
  quiet = false;

  play(name, options = {}) {
    try {
      return this.#play(name, options ?? {});
    } catch (err) {
      this.#warn(`play:${name}`, `couldn't play sound "${name}"`, err);
      return null;
    }
  }

  #play(name, { position, volume = 1, rate = 1, bus = 'sfx', delay = 0, ...spatial }) {
    const pos = toXYZ(position);
    if (this.quiet && pos) return null;
    this.overheard?.({ name, position: pos, volume, rate, delay });
    const ctx = this.#ensure();
    const sound = this.#sounds.get(name);
    const played = Boolean(ctx && sound && ctx.state === 'running');
    this.#record({ kind: 'play', name, bus, position: pos, volume, rate, played });
    if (!played) return null;

    const voice = { stopped: false, source: null };
    const start = (buffer) => {
      if (!buffer || voice.stopped) return;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      setParam(source.playbackRate, rate > 0 ? rate : 1);
      const gain = ctx.createGain();
      setParam(gain.gain, Math.max(0, Number(volume) || 0));
      source.connect(gain);
      const panner = pos ? this.#panner(ctx, pos, spatial) : null;
      if (panner) gain.connect(panner);
      (panner ?? gain).connect(this.#bus(bus));
      source.onended = () => disconnectAll(source, gain, panner);
      source.start(ctx.currentTime + Math.max(0, Number(delay) || 0));
      voice.source = source;
    };
    const now = this.#bufferNow(name, sound, ctx);
    if (now) start(now);
    else {
      // A sound file still loading: play it if it arrives soon, otherwise it's stale
      const requested = ctx.currentTime;
      this.load(name).then((buffer) => { if (ctx.currentTime - requested < 1.5) start(buffer); });
    }
    return {
      stop() {
        voice.stopped = true;
        try {
          voice.source?.stop();
        } catch {
          // already ended
        }
      },
    };
  }

  emitter(name, options = {}) {
    try {
      return this.#emitter(name, options ?? {});
    } catch (err) {
      this.#warn(`emitter:${name}`, `couldn't start sound "${name}"`, err);
      return inertEmitter();
    }
  }

  #emitter(name, { position, loop = true, volume = 1, rate = 1, bus = 'sfx', ...spatial }) {
    const ctx = this.#ensure();
    const sound = this.#sounds.get(name);
    const pos = toXYZ(position);
    this.#record({ kind: 'emitter', name, bus, position: pos, volume, rate, played: Boolean(ctx && sound) });
    if (!ctx || !sound) return inertEmitter();

    const gain = ctx.createGain();
    setParam(gain.gain, Math.max(0, Number(volume) || 0));
    const panner = pos ? this.#panner(ctx, pos, spatial) : null;
    if (panner) gain.connect(panner);
    (panner ?? gain).connect(this.#bus(bus));

    let source = null, stopped = false, ended = false;
    const cleanup = () => disconnectAll(source, gain, panner);
    const begin = (buffer) => {
      if (stopped) return;
      if (!buffer) {
        ended = true;
        return cleanup();
      }
      source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = Boolean(loop);
      setParam(source.playbackRate, rate > 0 ? rate : 1);
      source.connect(gain);
      source.onended = () => {
        ended = true;
        cleanup();
      };
      // Starts even while the context is suspended: an ambient loop just begins on unlock
      source.start();
    };
    const now = this.#bufferNow(name, sound, ctx);
    if (now) begin(now);
    else this.load(name).then(begin);

    return {
      setPosition: (p) => {
        const xyz = toXYZ(p);
        if (xyz && panner) setPannerPosition(panner, xyz);
      },
      setVolume: (v) => setParam(gain.gain, Math.max(0, Number(v) || 0)),
      stop: () => {
        if (stopped) return;
        stopped = true;
        try {
          source?.stop();
        } catch {
          // already ended
        }
        cleanup();
      },
      get playing() {
        return !stopped && !ended;
      },
    };
  }

  createPanner({ position, bus = 'voice', volume = 1, ...spatial } = {}) {
    try {
      const ctx = this.#ensure();
      if (!ctx) return inertPanner();
      const input = ctx.createGain();
      setParam(input.gain, Math.max(0, Number(volume) || 0));
      const panner = this.#panner(ctx, toXYZ(position) ?? [0, 0, 0], spatial);
      input.connect(panner);
      panner.connect(this.#bus(bus));
      return {
        input,
        setPosition: (p) => {
          const xyz = toXYZ(p);
          if (xyz) setPannerPosition(panner, xyz);
        },
        setVolume: (v) => setParam(input.gain, Math.max(0, Number(v) || 0)),
        disconnect: () => disconnectAll(input, panner),
      };
    } catch (err) {
      this.#warn('panner', "couldn't create a positional input", err);
      return inertPanner();
    }
  }

  // ---------- Listener ----------

  // Never creates the context: until something makes a sound there's nothing to hear.
  setListener(position, forward = [0, 0, -1], up = [0, 1, 0]) {
    const ctx = this.#ctx;
    const pos = toXYZ(position), f = toXYZ(forward), u = toXYZ(up);
    if (!ctx || !pos || !f || !u) return;
    try {
      const l = ctx.listener;
      if (l.positionX) {
        l.positionX.value = pos[0]; l.positionY.value = pos[1]; l.positionZ.value = pos[2];
        l.forwardX.value = f[0]; l.forwardY.value = f[1]; l.forwardZ.value = f[2];
        l.upX.value = u[0]; l.upY.value = u[1]; l.upZ.value = u[2];
      } else {
        l.setPosition(...pos);
        l.setOrientation(...f, ...u);
      }
    } catch (err) {
      this.#warn('listener', "couldn't move the listener", err);
    }
  }

  followCamera(camera) {
    if (!this.#ctx || !camera?.position || !camera.quaternion) return;
    const { position, forward, up } = listenerFrame(camera.position, camera.quaternion);
    this.setListener(position, forward, up);
  }
}

function debugEnabled() {
  try {
    return new URLSearchParams(globalThis.location?.search ?? '').get('debug') === '1';
  } catch {
    return false;
  }
}

export const audio = new AudioEngine({ debug: debugEnabled() });

// In the browser: start audio on the first gesture, wake it if the browser suspends it
// later (e.g. after a phone call or a long time in another tab), and keep the ears on the camera.
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  on('gesture', () => audio.unlock());
  const wake = () => { if (audio.started && !audio.running) audio.unlock(); };
  for (const type of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(type, wake, true);
  on('tick', ({ camera }) => audio.followCamera(camera));
  if (audio.log) window.__audio = audio;
}
