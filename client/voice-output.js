// Where remote voices are played. voice.js only talks to an "output adapter":
//
//   adapter = {
//     kind: 'default' | 'engine',
//     context: AudioContext,                          // MediaStreamSources are created on it
//     createPanner({ position }) -> {                 // one per remote player
//       input: AudioNode,                             // connect the voice here
//       setPosition(pos),                             // pos: {x, y, z} or [x, y, z]
//       setVolume(v),                                 // 0..2, 0 = silent (deafen)
//       disconnect(),
//     },
//     createDirect() -> the same handle, played equally in both ears wherever anyone stands
//     updateListener(camera),                         // every frame; no-op if the engine owns the listener
//     resume(): Promise,                              // after a user gesture
//     dispose(),                                      // stop using this adapter
//   }
//
// createDefaultOutput() is self-contained (its own AudioContext and listener).
// createEngineOutput(audio) plugs into the shared audio engine (client/audio.js:
// audio.context, audio.buses.voice, audio.createPanner({ position, bus: 'voice' })).

// Tuned for a small room (8 m across): voices fade with distance but stay understandable.
export const PANNER_OPTIONS = Object.freeze({
  panningModel: 'HRTF',
  distanceModel: 'inverse',
  refDistance: 1.5,
  maxDistance: 30,
  rolloffFactor: 0.8,
  coneInnerAngle: 360,
  coneOuterAngle: 360,
});

export function readPosition(pos) {
  if (!pos) return null;
  if (Array.isArray(pos)) return [Number(pos[0]) || 0, Number(pos[1]) || 0, Number(pos[2]) || 0];
  return [Number(pos.x) || 0, Number(pos.y) || 0, Number(pos.z) || 0];
}

// An [x, y, z] array that also has .x/.y/.z, so it suits either style of setPosition.
export function toPositionArg(pos) {
  const p = readPosition(pos);
  if (!p) return undefined;
  return Object.assign(p, { x: p[0], y: p[1], z: p[2] });
}

function setXYZ(target, prefix, [x, y, z], legacy) {
  if (target[prefix + 'X']) {
    target[prefix + 'X'].value = x;
    target[prefix + 'Y'].value = y;
    target[prefix + 'Z'].value = z;
  } else {
    legacy(x, y, z); // Firefox before AudioParam positions
  }
}

export function setPannerPosition(panner, pos) {
  const p = readPosition(pos);
  if (p) setXYZ(panner, 'position', p, (x, y, z) => panner.setPosition(x, y, z));
}

// Camera world matrix (column-major): position = column 3, up = column 1, forward = -column 2.
export function listenerFromMatrix(e) {
  return {
    position: [e[12], e[13], e[14]],
    forward: [-e[8], -e[9], -e[10]],
    up: [e[4], e[5], e[6]],
  };
}

export function setListener(listener, camera) {
  if (!listener || !camera?.matrixWorld) return;
  const { position, forward, up } = listenerFromMatrix(camera.matrixWorld.elements);
  setXYZ(listener, 'position', position, (x, y, z) => listener.setPosition(x, y, z));
  if (listener.forwardX) {
    setXYZ(listener, 'forward', forward, () => {});
    setXYZ(listener, 'up', up, () => {});
  } else {
    listener.setOrientation(...forward, ...up);
  }
}

function resumeContext(context) {
  return context && context.state === 'suspended' ? context.resume().catch(() => {}) : Promise.resolve();
}

// One player's volume: a gain, then a limiter, so a voice turned all the way up gets loud, not distorted.
// Browsers add a compressor's makeup gain by themselves; the last gain takes it off again, so 100%
// plays an ordinary voice as it came in.
export const LIMITER = Object.freeze({ threshold: -6, knee: 0, ratio: 20, attack: 0.002, release: 0.12 });
export const LIMITER_MAKEUP = 10 ** ((-LIMITER.threshold * (1 - 1 / LIMITER.ratio) * 0.6) / 20);
export function createVoiceStrip(context) {
  const gain = context.createGain(), nodes = [gain];
  gain.channelCount = 1; // (as in directVoice)
  gain.channelCountMode = 'explicit';
  if (context.createDynamicsCompressor) {
    const limiter = context.createDynamicsCompressor(), level = context.createGain();
    for (const [k, v] of Object.entries(LIMITER)) limiter[k].value = v;
    level.gain.value = 1 / LIMITER_MAKEUP;
    gain.connect(limiter);
    limiter.connect(level);
    nodes.push(limiter, level);
  }
  return {
    input: gain,
    output: nodes.at(-1),
    setVolume: (v) => gain.gain.setTargetAtTime(v, context.currentTime, 0.02),
    disconnect: () => { for (const n of nodes) n.disconnect(); },
  };
}

// A room-wide voice: no panner at all. (A panner sitting on the listener's own spot has no
// direction, so the smallest lag between the two while you move threw the voice to one ear.)
function directVoice(context, bus) {
  const gain = context.createGain();
  gain.channelCount = 1; // a stereo mic that only fills one side still lands in the middle
  gain.channelCountMode = 'explicit';
  gain.connect(bus);
  return {
    input: gain,
    setPosition: () => {},
    setVolume: (v) => gain.gain.setTargetAtTime(v, context.currentTime, 0.02),
    disconnect: () => gain.disconnect(),
  };
}

export function createDefaultOutput({ AudioContextClass = globalThis.AudioContext || globalThis.webkitAudioContext } = {}) {
  const context = new AudioContextClass();
  const bus = context.createGain();
  bus.connect(context.destination);

  return {
    kind: 'default',
    context,
    bus,
    createPanner({ position } = {}) {
      const gain = context.createGain();
      const panner = context.createPanner();
      Object.assign(panner, PANNER_OPTIONS);
      gain.connect(panner);
      panner.connect(bus);
      const handle = {
        input: gain,
        setPosition: (pos) => setPannerPosition(panner, pos),
        setVolume: (v) => gain.gain.setTargetAtTime(v, context.currentTime, 0.02),
        disconnect: () => {
          gain.disconnect();
          panner.disconnect();
        },
      };
      if (position) handle.setPosition(position);
      return handle;
    },
    createDirect: () => directVoice(context, bus),
    updateListener: (camera) => setListener(context.listener, camera),
    resume: () => resumeContext(context),
    dispose: () => {
      bus.disconnect();
      context.close().catch(() => {});
    },
  };
}

export function createEngineOutput(audio) {
  return {
    kind: 'engine',
    context: audio.context,
    bus: audio.buses?.voice,
    createPanner({ position } = {}) {
      const p = audio.createPanner({ position: toPositionArg(position), bus: 'voice' });
      return {
        input: p.input,
        setPosition: (pos) => p.setPosition(toPositionArg(pos)),
        setVolume: (v) => p.setVolume(v),
        disconnect: () => p.disconnect(),
      };
    },
    createDirect: () => directVoice(audio.context, audio.buses.voice),
    updateListener: () => {}, // the engine moves the listener with the camera itself
    resume: () => resumeContext(audio.context),
    dispose: () => {}, // the engine is shared; it outlives voice chat
  };
}
