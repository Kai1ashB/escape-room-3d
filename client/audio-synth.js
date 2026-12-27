// Procedurally synthesized starter sounds, so the game has audio without any sound files.
// Each generator is pure: (sampleRate) => Float32Array of mono samples in [-1, 1]. Noise
// comes from a seeded generator, so a sound is identical every time it is built.
// registerStarterSounds(audio) registers them all with the engine under the names below.

const TAU = Math.PI * 2;

// Small fast seeded PRNG (mulberry32), returns floats in [0, 1)
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const samples = (sr, seconds) => new Float32Array(Math.max(1, Math.round(sr * seconds)));

function normalize(d, peak) {
  let max = 0;
  for (let i = 0; i < d.length; i++) max = Math.max(max, Math.abs(d[i]));
  if (max > 0) for (let i = 0; i < d.length; i++) d[i] *= peak / max;
  return d;
}

function lowpass(d, cutoff, sr) {
  const a = 1 - Math.exp((-TAU * cutoff) / sr);
  let y = 0;
  for (let i = 0; i < d.length; i++) d[i] = y += a * (d[i] - y);
  return d;
}

function highpass(d, cutoff, sr) {
  const a = 1 - Math.exp((-TAU * cutoff) / sr);
  let y = 0;
  for (let i = 0; i < d.length; i++) {
    y += a * (d[i] - y);
    d[i] -= y;
  }
  return d;
}

// Two-pole band-pass resonator: rings at `freq` when struck. Returns a new array.
function resonator(input, freq, q, sr) {
  const w = (TAU * freq) / sr, alpha = Math.sin(w) / (2 * q);
  const a0 = 1 + alpha, b0 = alpha / a0, b2 = -alpha / a0, a1 = (-2 * Math.cos(w)) / a0, a2 = (1 - alpha) / a0;
  const out = new Float32Array(input.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < input.length; i++) {
    const x = input[i];
    const y = b0 * x + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    out[i] = y;
  }
  return out;
}

// Adds a decaying bell-like note: partials are [ratio, amplitude] pairs; higher partials fade faster.
function bell(d, sr, { freq, start = 0, amp = 1, decay = 4, partials = [[1, 1], [2, 0.35], [3, 0.12]] }) {
  const s0 = Math.round(start * sr);
  for (let i = s0; i < d.length; i++) {
    const t = (i - s0) / sr;
    const attack = Math.min(1, t / 0.003);
    let v = 0;
    partials.forEach(([ratio, a], k) => { v += a * Math.sin(TAU * freq * ratio * t) * Math.exp(-t * decay * (1 + k * 0.8)); });
    d[i] += amp * attack * v;
  }
  return d;
}

// ---------- Movement ----------

export function footstep(sr, seed = 1) {
  const r = rng(seed * 7919);
  const d = samples(sr, 0.18);
  const thump = 55 + r() * 35;
  const cutoff = 1100 + r() * 1500;
  const toe = 0.016 + r() * 0.022; // heel, then toe
  const toeLevel = 0.4 + r() * 0.4;
  const scuff = new Float32Array(d.length);
  for (let i = 0; i < d.length; i++) {
    const t = i / sr;
    const env = Math.exp(-t * 55) + (t > toe ? toeLevel * Math.exp(-(t - toe) * 85) : 0);
    scuff[i] = (r() * 2 - 1) * env;
  }
  lowpass(scuff, cutoff, sr);
  highpass(scuff, 90, sr);
  for (let i = 0; i < d.length; i++) {
    const t = i / sr;
    d[i] = scuff[i] * 1.6 + 0.8 * Math.sin(TAU * thump * (t - 0.7 * t * t)) * Math.exp(-t * 45) * Math.min(1, t / 0.002);
  }
  return normalize(d, 0.9);
}

export function jump(sr) {
  const r = rng(11);
  const d = samples(sr, 0.28);
  let y = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / sr;
    // Cloth whoosh: noise through a low-pass that opens up as the body rises
    const a = 1 - Math.exp((-TAU * (300 + 2600 * (t / 0.28))) / sr);
    y += a * (r() * 2 - 1 - y);
    const env = Math.min(1, t / 0.025) * Math.exp(-Math.max(0, t - 0.025) * 13);
    d[i] = y * env + 0.5 * Math.sin(TAU * 85 * t) * Math.exp(-t * 35);
  }
  return normalize(d, 0.6);
}

export function land(sr) {
  const r = rng(23);
  const d = samples(sr, 0.4);
  const noise = new Float32Array(d.length);
  for (let i = 0; i < d.length; i++) noise[i] = (r() * 2 - 1) * Math.exp((-i / sr) * 28);
  lowpass(noise, 700, sr);
  for (let i = 0; i < d.length; i++) {
    const t = i / sr;
    d[i] = 0.9 * Math.sin(TAU * (50 * t - 12 * t * t)) * Math.exp(-t * 12) * Math.min(1, t / 0.002) + noise[i] * 2.2;
  }
  return normalize(d, 1);
}

// ---------- Keypad ----------

// Telephone (DTMF) tone pairs: C is the * key, Enter the # key
export const DTMF = Object.freeze({
  1: [697, 1209], 2: [697, 1336], 3: [697, 1477],
  4: [770, 1209], 5: [770, 1336], 6: [770, 1477],
  7: [852, 1209], 8: [852, 1336], 9: [852, 1477],
  clear: [941, 1209], 0: [941, 1336], enter: [941, 1477],
});

export function keypadBeep(sr, key) {
  const [lo, hi] = DTMF[key] ?? DTMF[0];
  const d = samples(sr, 0.12);
  const len = d.length / sr;
  for (let i = 0; i < d.length; i++) {
    const t = i / sr;
    const env = Math.min(1, t / 0.004, (len - t) / 0.015);
    d[i] = 0.4 * env * (Math.sin(TAU * lo * t) + Math.sin(TAU * hi * t));
  }
  return d;
}

export function keypadAccept(sr) {
  const d = samples(sr, 1.2);
  [1046.5, 1318.5, 1568, 2093].forEach((freq, k) => bell(d, sr, { freq, start: k * 0.09, amp: k === 3 ? 0.7 : 1, decay: 3.5 }));
  return normalize(d, 0.75);
}

export function keypadError(sr) {
  const d = samples(sr, 0.42);
  for (const [from, to] of [[0, 0.16], [0.22, 0.38]]) {
    for (let i = Math.round(from * sr); i < Math.round(to * sr) && i < d.length; i++) {
      const t = i / sr;
      const env = Math.min(1, (t - from) / 0.003, (to - t) / 0.006);
      d[i] = env * (Math.sign(Math.sin(TAU * 140 * t)) + Math.sign(Math.sin(TAU * 147 * t))) * 0.5;
    }
  }
  lowpass(d, 2200, sr);
  return normalize(d, 0.55);
}

// ---------- Key and door ----------

export function keyJingle(sr) {
  const r = rng(7);
  const d = samples(sr, 0.7);
  const hits = [0, ...Array.from({ length: 6 }, () => r() * 0.35)].sort((a, b) => a - b);
  for (const start of hits) {
    const freq = 2300 + r() * 1500;
    bell(d, sr, { freq, start, amp: 0.5 + 0.5 * r(), decay: 20, partials: [[1, 1], [2.76, 0.5], [5.4, 0.25]] });
  }
  return normalize(d, 0.7);
}

// The bolt clicks open, then the door creaks as it swings
export function doorUnlock(sr) {
  const r = rng(31);
  const d = samples(sr, 2.4);
  const click = (start, amp) => {
    const s0 = Math.round(start * sr);
    for (let i = s0; i < Math.min(d.length, s0 + Math.round(0.012 * sr)); i++) d[i] += amp * (r() * 2 - 1) * Math.exp((-(i - s0) / sr) * 500);
  };
  click(0, 0.6);
  click(0.07, 0.9);
  for (let i = Math.round(0.07 * sr); i < d.length; i++) {
    const t = i / sr - 0.07;
    d[i] += 0.7 * Math.sin(TAU * 140 * t) * Math.exp(-t * 40);
  }
  // Creak: stick-slip friction, a train of tiny impulses exciting the door's resonances
  const excite = new Float32Array(d.length);
  const from = 0.35, dur = 1.75;
  for (let t = from; t < from + dur; ) {
    const p = (t - from) / dur;
    const swell = Math.sin(Math.PI * p);
    excite[Math.round(t * sr)] += Math.pow(swell, 0.7) * (0.6 + 0.4 * r());
    t += 1 / (35 + 60 * swell + r() * 12);
  }
  const lo = resonator(excite, 520, 9, sr), mid = resonator(excite, 1250, 12, sr), hi = resonator(excite, 2900, 15, sr);
  const creak = new Float32Array(d.length);
  for (let i = 0; i < d.length; i++) creak[i] = lo[i] + 0.6 * mid[i] + 0.3 * hi[i];
  normalize(creak, 0.8);
  for (let i = 0; i < d.length; i++) d[i] += creak[i];
  return normalize(d, 0.85);
}

// A locked door handle rattling
export function doorRattle(sr) {
  const r = rng(41);
  const d = samples(sr, 0.45);
  const excite = new Float32Array(d.length);
  for (const start of [0, 0.09, 0.17, 0.27]) {
    const s0 = Math.round(start * sr), amp = 0.5 + 0.5 * r();
    for (let i = s0; i < Math.min(d.length, s0 + Math.round(0.02 * sr)); i++) excite[i] += amp * (r() * 2 - 1) * Math.exp((-(i - s0) / sr) * 150);
  }
  const a = resonator(excite, 900, 4, sr), b = resonator(excite, 2100, 6, sr);
  for (let i = 0; i < d.length; i++) d[i] = a[i] + 0.7 * b[i];
  return normalize(d, 0.6);
}

// ---------- Players, chat and menus ----------

export function playerJoined(sr) {
  const d = samples(sr, 0.9);
  bell(d, sr, { freq: 784, start: 0, decay: 4, partials: [[1, 1], [3, 0.2]] });
  bell(d, sr, { freq: 1046.5, start: 0.13, decay: 3.5, partials: [[1, 1], [3, 0.2]] });
  return normalize(d, 0.5);
}

export function chatBlip(sr) {
  const d = samples(sr, 0.08);
  const len = d.length / sr;
  for (let i = 0; i < d.length; i++) {
    const t = i / sr;
    d[i] = Math.sin(TAU * (1500 * t - 3000 * t * t)) * Math.sin((Math.PI * t) / len) ** 2;
  }
  return normalize(d, 0.4);
}

export function uiClick(sr) {
  const r = rng(53);
  const d = samples(sr, 0.035);
  for (let i = 0; i < d.length; i++) {
    const t = i / sr;
    d[i] = Math.sin(TAU * 2800 * t) * Math.exp(-t * 250) + 0.3 * (r() * 2 - 1) * Math.exp(-t * 400);
  }
  return normalize(d, 0.45);
}

// A wooden clock tick, for puzzles (see "How puzzles use audio" in audio.js)
export function clockTick(sr) {
  const r = rng(61);
  const d = samples(sr, 0.06);
  const excite = new Float32Array(d.length);
  for (let i = 0; i < Math.min(d.length, Math.round(0.004 * sr)); i++) excite[i] = r() * 2 - 1;
  const a = resonator(excite, 2500, 8, sr), b = resonator(excite, 4100, 10, sr);
  for (let i = 0; i < d.length; i++) d[i] = a[i] + 0.6 * b[i];
  return normalize(d, 0.5);
}

// One second of a ticking clock (tick, then a slightly lower tock), made to be looped
export function clockLoop(sr) {
  const d = samples(sr, 1);
  const tick = clockTick(sr);
  for (let i = 0; i < tick.length; i++) d[i] += tick[i];
  // The tock: the same click played back 15% slower, half a second later
  const tock = Math.round(0.5 * sr);
  for (let j = 0; j < Math.floor(tick.length * 1.15) && tock + j < d.length; j++) d[tock + j] += 0.8 * tick[Math.floor(j / 1.15)];
  return d;
}

// Quiet room tone: low rumble plus a faint electrical hum. Loops seamlessly: the hum fits
// a whole number of cycles in the loop, and the noise crossfades from the end into the start.
export const ROOM_TONE_SECONDS = 6;
export function roomTone(sr) {
  const r = rng(71);
  const loop = Math.round(sr * ROOM_TONE_SECONDS), fade = Math.round(sr * 0.5);
  const a = new Float32Array(loop + fade);
  let brown = 0;
  for (let i = 0; i < a.length; i++) {
    brown = brown * 0.995 + (r() * 2 - 1) * 0.05;
    a[i] = brown;
  }
  lowpass(a, 250, sr);
  for (let i = 0; i < a.length; i++) {
    const t = i / sr;
    const wobble = 1 + 0.15 * Math.sin((TAU * 2 * t) / ROOM_TONE_SECONDS);
    a[i] = a[i] * 6 * wobble + 0.04 * Math.sin(TAU * 50 * t) + 0.02 * Math.sin(TAU * 100 * t) + 0.01 * Math.sin(TAU * 150 * t);
  }
  const d = new Float32Array(loop);
  for (let i = 0; i < loop; i++) {
    if (i < fade) {
      const x = i / fade;
      d[i] = a[i] * Math.sqrt(x) + a[loop + i] * Math.sqrt(1 - x);
    } else d[i] = a[i];
  }
  return normalize(d, 0.5);
}

// ---------- Registration ----------

export const STARTER_SOUNDS = Object.freeze({
  'step-1': (sr) => footstep(sr, 1),
  'step-2': (sr) => footstep(sr, 2),
  'step-3': (sr) => footstep(sr, 3),
  'step-4': (sr) => footstep(sr, 4),
  jump,
  land,
  ...Object.fromEntries(Object.keys(DTMF).map((k) => [`keypad-${k}`, (sr) => keypadBeep(sr, k)])),
  'keypad-accept': keypadAccept,
  'keypad-error': keypadError,
  'key-pickup': keyJingle,
  'door-unlock': doorUnlock,
  'door-rattle': doorRattle,
  'player-joined': playerJoined,
  'chat-blip': chatBlip,
  'ui-click': uiClick,
  'clock-tick': clockTick,
  'clock-loop': clockLoop,
  'room-tone': roomTone,
});

// Wraps a generator as an engine synth source: (ctx) => AudioBuffer
export function synth(generate) {
  return (ctx) => {
    const data = generate(ctx.sampleRate);
    const buffer = ctx.createBuffer(1, data.length, ctx.sampleRate);
    if (buffer.copyToChannel) buffer.copyToChannel(data, 0);
    else buffer.getChannelData(0).set(data);
    return buffer;
  };
}

// The samples such a source makes, one array per channel, without any sound engine: for making
// sounds on another thread (sound-worker.js)
export function samplesOf(source, sampleRate) {
  let channels = [];
  source({
    sampleRate,
    createBuffer: (count, length) => {
      channels = Array.from({ length: count }, () => new Float32Array(length));
      return { copyToChannel: (data, i) => channels[i].set(data), getChannelData: (i) => channels[i] };
    },
  });
  return channels;
}

export function registerStarterSounds(audio) {
  for (const [name, generate] of Object.entries(STARTER_SOUNDS)) audio.register(name, synth(generate));
}
