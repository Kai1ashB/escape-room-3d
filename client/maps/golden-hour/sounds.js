// Golden Hour's sounds, all synthesized (no sound files): Biscuit's purr at exactly 84 a
// minute, piano notes, the music box, the records in the crate, the four parts of June's
// track and the finished mix. Generators are pure, (sampleRate) => Float32Array, like
// client/audio-synth.js; registerSounds(audio) registers them under 'gh-*' names. Each is
// built the first time it's played.
import { rng, synth } from '../../audio-synth.js';
import { TEMPO, MELODY, RECORDS } from './data.js';

const TAU = Math.PI * 2;
const BEAT = 60 / TEMPO;
export const PURR_SECONDS = 60 / TEMPO; // one purr per beat: 21 in 15 seconds
export const LOOP_BEATS = 16;
export const LOOP_SECONDS = LOOP_BEATS * BEAT; // the four parts loop together

const buf = (sr, s) => new Float32Array(Math.max(1, Math.round(sr * s)));
const midi = (n) => 440 * 2 ** ((n - 69) / 12);
const NOTE = { C: 60, D: 62, E: 64, F: 65, G: 67, A: 69, B: 71 };
export const noteFreq = (name, octave = 4) => midi(NOTE[name] + (octave - 4) * 12);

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
// Adds a note with an attack and exponential decay; `wave` maps phase (radians) to -1..1.
// Wraps round the end, so loops have no gap.
function note(d, sr, { freq, start, length, amp = 1, attack = 0.01, decay = 3, wave = Math.sin, vibrato = 0 }) {
  const s0 = Math.round(start * sr), n = Math.round(length * sr);
  let phase = 0;
  for (let j = 0; j < n; j++) {
    const t = j / sr;
    const env = Math.min(1, t / attack) * Math.exp(-t * decay) * Math.min(1, (n - j) / (0.02 * sr));
    phase += (TAU * freq * (1 + vibrato * Math.sin(TAU * 5 * t))) / sr;
    d[(s0 + j) % d.length] += amp * env * wave(phase);
  }
}
const rhodes = (p) => Math.sin(p) + 0.3 * Math.sin(2 * p) * Math.sin(p * 0.5) + 0.15 * Math.sin(3 * p);
const soft = (p) => Math.sin(p) + 0.2 * Math.sin(2 * p);

// ---------- Biscuit ----------
// One purr: a low, rough rumble that swells and fades (fills one beat, so the loop is 84/min)
export function purr(sr) {
  const r = rng(84);
  const d = buf(sr, PURR_SECONDS);
  let y = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / sr;
    const env = Math.sin(Math.PI * Math.min(1, t / (PURR_SECONDS * 0.7))) ** 2;
    const flutter = 0.5 + 0.5 * Math.sin(TAU * 26 * t); // the rattle of a purr
    y += 0.08 * ((r() * 2 - 1) - y);
    d[i] = env * (0.7 * flutter * y * 6 + 0.25 * Math.sin(TAU * 52 * t) * flutter);
  }
  return normalize(lowpass(d, 500, sr), 0.6);
}
// A short grumpy "mrrrp"
export function grumble(sr) {
  const d = buf(sr, 0.55);
  let phase = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / sr;
    const f = 180 + 120 * Math.sin(Math.PI * Math.min(1, t / 0.5)) - 60 * t;
    phase += (TAU * f) / sr;
    const env = Math.sin(Math.PI * Math.min(1, t / 0.55));
    d[i] = env * (Math.sin(phase) + 0.5 * Math.sin(2 * phase) + 0.3 * Math.sin(3 * phase)) * (0.7 + 0.3 * Math.sin(TAU * 30 * t));
  }
  return normalize(lowpass(d, 1800, sr), 0.5);
}
// A happy chirp
export function meow(sr) {
  const d = buf(sr, 0.45);
  let phase = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / sr;
    const f = 520 + 380 * Math.sin(Math.PI * Math.min(1, t / 0.4));
    phase += (TAU * f) / sr;
    const env = Math.sin(Math.PI * Math.min(1, t / 0.45)) ** 1.5;
    d[i] = env * (Math.sin(phase) + 0.4 * Math.sin(2 * phase) + 0.2 * Math.sin(3 * phase));
  }
  return normalize(lowpass(d, 3000, sr), 0.5);
}

// ---------- Instruments ----------
export function pianoNote(sr, freq) {
  const d = buf(sr, 1.6);
  for (const [ratio, amp, decay] of [[1, 1, 2.2], [2, 0.45, 3.5], [3, 0.2, 5], [4, 0.1, 7]]) {
    note(d, sr, { freq: freq * ratio, start: 0, length: 1.6, amp, attack: 0.004, decay });
  }
  return normalize(d, 0.55);
}

// The music box: June's melody on little bells, round and round (also the vocal line)
const SONG = [...MELODY, 'E', 'G']; // G E A G C D, then home
export function musicBox(sr) {
  const d = buf(sr, SONG.length * BEAT);
  SONG.forEach((n, i) => {
    const f = noteFreq(n, n === 'C' || n === 'D' ? 6 : 5);
    for (const [ratio, amp] of [[1, 1], [2.76, 0.3], [5.4, 0.1]]) note(d, sr, { freq: f * ratio, start: i * BEAT, length: BEAT * 2, amp, attack: 0.002, decay: 4 });
  });
  return normalize(d, 0.5);
}

// ---------- Golden Hour, the track (C major, 84 BPM, 16 beats) ----------
const CHORDS = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]]; // C Am F G, 4 beats each
export function stemDrums(sr) {
  const r = rng(7);
  const d = buf(sr, LOOP_SECONDS);
  for (let b = 0; b < LOOP_BEATS; b++) {
    const t0 = b * BEAT;
    if (b % 2 === 0) { // kick
      const s0 = Math.round(t0 * sr);
      let ph = 0;
      for (let j = 0; j < 0.35 * sr; j++) { const t = j / sr; ph += (TAU * (50 + 90 * Math.exp(-t * 30))) / sr; d[(s0 + j) % d.length] += Math.sin(ph) * Math.exp(-t * 9); }
    } else { // snare (a soft lo-fi one)
      const s0 = Math.round(t0 * sr);
      let y = 0;
      for (let j = 0; j < 0.25 * sr; j++) { const t = j / sr; y += 0.5 * ((r() * 2 - 1) - y); d[(s0 + j) % d.length] += 0.45 * y * Math.exp(-t * 16) + 0.2 * Math.sin(TAU * 190 * t) * Math.exp(-t * 20); }
    }
    for (const half of [0, 0.5]) { // hats
      const s0 = Math.round((t0 + half * BEAT + (half ? 0.04 : 0)) * sr);
      for (let j = 0; j < 0.05 * sr; j++) { const t = j / sr; d[(s0 + j) % d.length] += 0.12 * (r() * 2 - 1) * Math.exp(-t * 80); }
    }
  }
  return normalize(lowpass(d, 6000, sr), 0.7);
}
export function stemKeys(sr) {
  const d = buf(sr, LOOP_SECONDS);
  CHORDS.forEach((chord, c) => {
    for (const n of chord) note(d, sr, { freq: midi(n), start: c * 4 * BEAT, length: 4 * BEAT, amp: 0.35, attack: 0.02, decay: 0.6, wave: rhodes });
  });
  // June's right hand: G E A G C D over the first bars
  MELODY.forEach((n, i) => note(d, sr, { freq: noteFreq(n, n === 'C' || n === 'D' ? 5 : 4), start: (i * 1.5 + 1) * BEAT, length: 1.4 * BEAT, amp: 0.5, attack: 0.005, decay: 2, wave: rhodes }));
  return normalize(d, 0.6);
}
export function stemBass(sr) {
  const d = buf(sr, LOOP_SECONDS);
  CHORDS.forEach((chord, c) => {
    const root = midi(chord[0] - 24);
    for (const beat of [0, 1.5, 2.5]) note(d, sr, { freq: root, start: (c * 4 + beat) * BEAT, length: BEAT, amp: 1, attack: 0.01, decay: 3, wave: soft });
  });
  return normalize(lowpass(d, 700, sr), 0.7);
}
export function stemVocal(sr) {
  const d = buf(sr, LOOP_SECONDS);
  // A hummed "mmm" line: soft, with vibrato
  const hum = (p) => Math.sin(p) + 0.25 * Math.sin(2 * p) + 0.08 * Math.sin(3 * p);
  [['E', 0, 2], ['G', 2, 2], ['A', 4, 3], ['G', 7, 1], ['E', 8, 2], ['D', 10, 2], ['C', 12, 4]].forEach(([n, start, len]) => {
    note(d, sr, { freq: noteFreq(n, 5), start: start * BEAT, length: len * BEAT, amp: 0.6, attack: 0.12, decay: 0.4, wave: hum, vibrato: 0.006 });
  });
  return normalize(lowpass(d, 2500, sr), 0.55);
}
export function fullMix(sr) {
  const parts = [stemDrums(sr), stemKeys(sr), stemBass(sr), stemVocal(sr)];
  const levels = [0.7, 0.3, 0.9, 0.5];
  const d = buf(sr, LOOP_SECONDS);
  parts.forEach((p, k) => { for (let i = 0; i < d.length; i++) d[i] += p[i] * levels[k]; });
  return normalize(d, 0.8);
}

// ---------- Records ----------
// Each record is a little loop of its own, cut at 33, 45 or 78: played at another speed it
// runs too fast or too slow (the engine changes the playback rate).
export function recordLoop(sr, index) {
  const r = rng(100 + index);
  const length = 6;
  const d = buf(sr, length);
  const root = 48 + Math.floor(r() * 7);
  const minor = r() < 0.5;
  const prog = [0, minor ? 8 : 5, minor ? 3 : 7, minor ? 10 : 9].map((s) => root + s);
  const beat = length / 8;
  prog.forEach((base, c) => {
    for (const s of [0, minor ? 3 : 4, 7]) note(d, sr, { freq: midi(base + s + 12), start: c * 2 * beat, length: 2 * beat, amp: 0.3, attack: 0.05, decay: 0.8, wave: rhodes });
    note(d, sr, { freq: midi(base - 12), start: c * 2 * beat, length: 2 * beat, amp: 0.6, decay: 1.5, wave: soft });
  });
  const scale = minor ? [0, 3, 5, 7, 10, 12] : [0, 2, 4, 7, 9, 12];
  for (let i = 0; i < 8; i++) note(d, sr, { freq: midi(root + 24 + scale[Math.floor(r() * scale.length)]), start: i * beat + beat * 0.5, length: beat, amp: 0.35, attack: 0.005, decay: 3 });
  for (let i = 0; i < d.length; i += Math.round(sr * (0.02 + r() * 0.15))) d[i] += (r() - 0.5) * 0.6; // crackle
  return normalize(lowpass(d, 4000, sr), 0.6);
}

// ---------- Small effects ----------
export function drawerSlide(sr) {
  const r = rng(9);
  const d = buf(sr, 0.4);
  let y = 0;
  for (let i = 0; i < d.length; i++) { const t = i / sr; y += 0.1 * ((r() * 2 - 1) - y); d[i] = y * Math.sin(Math.PI * t / 0.4) * 4 + (t > 0.36 ? Math.sin(TAU * 300 * t) * Math.exp(-(t - 0.36) * 60) : 0); }
  return normalize(d, 0.5);
}
export function clunk(sr) {
  const d = buf(sr, 0.4);
  let ph = 0;
  for (let i = 0; i < d.length; i++) { const t = i / sr; ph += (TAU * (90 + 60 * Math.exp(-t * 20))) / sr; d[i] = Math.sin(ph) * Math.exp(-t * 12) + 0.3 * Math.sin(TAU * 420 * t) * Math.exp(-t * 40); }
  return normalize(d, 0.6);
}
export function staticNoise(sr) {
  const r = rng(47);
  const d = buf(sr, 2);
  for (let i = 0; i < d.length; i++) d[i] = (r() * 2 - 1) * (0.6 + 0.4 * Math.sin(TAU * 3 * i / sr));
  return normalize(lowpass(d, 3500, sr), 0.35);
}
export function beep(sr) {
  const d = buf(sr, 0.5);
  for (let i = 0; i < d.length; i++) { const t = i / sr; d[i] = Math.sin(TAU * 1000 * t) * (t < 0.4 ? 1 : Math.exp(-(t - 0.4) * 60)); }
  return normalize(d, 0.35);
}

export const SOUNDS = {
  'gh-purr': purr,
  'gh-grumble': grumble,
  'gh-meow': meow,
  'gh-music-box': musicBox,
  'gh-drums': stemDrums,
  'gh-keys': stemKeys,
  'gh-bass': stemBass,
  'gh-vocal': stemVocal,
  'gh-mix': fullMix,
  'gh-drawer': drawerSlide,
  'gh-clunk': clunk,
  'gh-static': staticNoise,
  'gh-beep': beep,
  ...Object.fromEntries(['C', 'D', 'E', 'F', 'G', 'A', 'B'].map((n) => [`gh-piano-${n}`, (sr) => pianoNote(sr, noteFreq(n, 4))])),
  'gh-piano-C5': (sr) => pianoNote(sr, noteFreq('C', 5)),
  ...Object.fromEntries(RECORDS.map((rec, i) => [`gh-record-${rec.id}`, (sr) => recordLoop(sr, i)])),
};

let registered = false;
export function registerSounds(audio) {
  if (registered) return;
  registered = true;
  for (const [name, generate] of Object.entries(SOUNDS)) audio.register(name, synth(generate));
}
