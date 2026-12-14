// Drawn In's sounds, all synthesized (no sound files): pencil and paper, ink going down, brass
// gears and clockwork, a drawer, a rubber stamp, floorboards, a soft music box, and the sea
// below Gull Point. Generators are pure, (sampleRate) => Float32Array; registerSounds(audio)
// registers them under 'bp-*' names.
import { rng, synth } from '../../audio-synth.js';

const TAU = Math.PI * 2;
const buf = (sr, s) => new Float32Array(Math.max(1, Math.round(sr * s)));
const midi = (n) => 440 * 2 ** ((n - 69) / 12);

function normalize(d, peak) {
  let max = 0;
  for (let i = 0; i < d.length; i++) max = Math.max(max, Math.abs(d[i]));
  if (max > 0) for (let i = 0; i < d.length; i++) d[i] *= peak / max;
  return d;
}
// A tone with an envelope; freq may be a function of time. Wraps round the end (for loops).
function tone(d, sr, { freq, start = 0, length, amp = 1, decay = 0, attack = 0.004, release = 0.02, harmonics = [1] }) {
  const s0 = Math.round(start * sr), n = Math.round(length * sr);
  let ph = 0;
  for (let j = 0; j < n; j++) {
    const t = j / sr;
    const f = typeof freq === 'function' ? freq(t) : freq;
    ph += (TAU * f) / sr;
    const env = Math.min(1, t / attack) * Math.exp(-t * decay) * Math.min(1, (n - j) / (release * sr));
    let v = 0;
    harmonics.forEach((a, k) => { v += a * Math.sin(ph * (k + 1)); });
    d[(s0 + j) % d.length] += amp * env * v;
  }
}
// Filtered noise: k is how much of each new sample gets through (low = darker)
function noise(d, sr, { start = 0, length, amp = 1, decay = 0, seed = 1, k = 0.3, env = null }) {
  const r = rng(seed), s0 = Math.round(start * sr), n = Math.round(length * sr);
  let y = 0;
  for (let j = 0; j < n; j++) {
    y += k * (r() * 2 - 1 - y);
    const t = j / sr;
    const e = env ? env(t, j / n) : Math.exp(-t * decay) * Math.min(1, (n - j) / (0.01 * sr));
    d[(s0 + j) % d.length] += amp * y * e;
  }
}
// A music-box note: a bright decaying sine with a little bell overtone
const boxNote = (d, sr, n, start, amp = 1) => tone(d, sr, { freq: midi(n), start, length: 1.6, amp, decay: 3.2, harmonics: [1, 0, 0.18, 0, 0.06] });

// ---------- One-shots ----------
// A pencil line: scratchy noise that rises and falls with the stroke
export function pencil(sr) {
  const d = buf(sr, 0.45);
  noise(d, sr, { length: 0.45, amp: 1, seed: 3, k: 0.9, env: (t, x) => Math.sin(Math.PI * x) * (0.6 + 0.4 * Math.sin(t * 70)) });
  return normalize(d, 0.3);
}
export function paper(sr) {
  const d = buf(sr, 0.5);
  noise(d, sr, { length: 0.5, amp: 1, seed: 8, k: 0.5, env: (t, x) => Math.sin(Math.PI * x) * (0.5 + 0.5 * Math.abs(Math.sin(t * 23))) });
  return normalize(d, 0.35);
}
// Ink going down: a soft pen stroke, then a shimmer as the line turns solid
export function ink(sr) {
  const d = buf(sr, 1.4);
  noise(d, sr, { length: 0.35, amp: 0.5, seed: 5, k: 0.6, env: (t, x) => Math.sin(Math.PI * x) });
  [79, 83, 86, 91].forEach((n, i) => tone(d, sr, { freq: midi(n), start: 0.25 + i * 0.07, length: 1.0, amp: 0.35, decay: 4, harmonics: [1, 0.2] }));
  return normalize(d, 0.45);
}
export function gear(sr) {
  const d = buf(sr, 0.3);
  noise(d, sr, { length: 0.05, amp: 1, seed: 12, k: 0.8, decay: 60 });
  tone(d, sr, { freq: 900, length: 0.25, amp: 0.4, decay: 22, harmonics: [1, 0, 0.5, 0, 0.3] });
  tone(d, sr, { freq: 1370, length: 0.2, amp: 0.25, decay: 28 });
  return normalize(d, 0.4);
}
// Gears that won't turn: a clunk and a grind
export function jam(sr) {
  const d = buf(sr, 0.6);
  noise(d, sr, { length: 0.08, amp: 1, seed: 2, k: 0.4, decay: 30 });
  tone(d, sr, { freq: 90, length: 0.3, amp: 0.8, decay: 12 });
  noise(d, sr, { start: 0.1, length: 0.45, amp: 0.4, seed: 9, k: 0.25, env: (t) => (0.5 + 0.5 * Math.sin(t * 90)) * Math.exp(-t * 5) });
  return normalize(d, 0.45);
}
export function drawer(sr) {
  const d = buf(sr, 0.9);
  noise(d, sr, { length: 0.65, amp: 1, seed: 21, k: 0.2, env: (t, x) => Math.sin(Math.PI * x) * (0.7 + 0.3 * Math.sin(t * 40)) });
  noise(d, sr, { start: 0.66, length: 0.12, amp: 1.4, seed: 22, k: 0.5, decay: 40 });
  tone(d, sr, { freq: 140, start: 0.66, length: 0.2, amp: 0.6, decay: 25 });
  return normalize(d, 0.45);
}
export function stamp(sr) {
  const d = buf(sr, 0.7);
  tone(d, sr, { freq: (t) => 120 * Math.exp(-t * 6) + 50, length: 0.4, amp: 1, decay: 9 });
  noise(d, sr, { length: 0.06, amp: 0.8, seed: 4, k: 0.5, decay: 50 });
  return normalize(d, 0.6);
}
export function creak(sr) {
  const d = buf(sr, 0.7);
  for (let i = 0; i < d.length; i++) {
    const t = i / sr;
    const f = 180 + 60 * Math.sin(t * 9) + 40 * t;
    const pulse = Math.max(0, Math.sin(TAU * f * t)) ** 6;
    d[i] = pulse * Math.sin((Math.PI * t) / 0.7) * (0.6 + 0.4 * Math.sin(t * 31));
  }
  return normalize(d, 0.4);
}
// Wrong answer: two soft low notes, falling
export function wrong(sr) {
  const d = buf(sr, 0.6);
  tone(d, sr, { freq: midi(57), length: 0.22, amp: 0.7, decay: 6, harmonics: [1, 0.3] });
  tone(d, sr, { freq: midi(53), start: 0.2, length: 0.35, amp: 0.7, decay: 6, harmonics: [1, 0.3] });
  return normalize(d, 0.35);
}
// Something solved: a music-box arpeggio
export function chime(sr) {
  const d = buf(sr, 2.0);
  [72, 76, 79, 84].forEach((n, i) => boxNote(d, sr, n, i * 0.11, 0.8));
  return normalize(d, 0.45);
}
export function door(sr) {
  const d = buf(sr, 1.2);
  const c = creak(sr);
  for (let i = 0; i < c.length && i < d.length; i++) d[i] += c[i] * 0.7;
  tone(d, sr, { freq: 70, start: 0.75, length: 0.35, amp: 0.8, decay: 10 });
  noise(d, sr, { start: 0.75, length: 0.1, amp: 0.6, seed: 31, k: 0.3, decay: 30 });
  return normalize(d, 0.5);
}
export function hint(sr) {
  const d = buf(sr, 0.9);
  boxNote(d, sr, 84, 0, 0.6);
  boxNote(d, sr, 79, 0.12, 0.5);
  return normalize(d, 0.3);
}
// The ending: a long, warm music-box phrase as the door opens on the dawn
export function dawn(sr) {
  const d = buf(sr, 6);
  const phrase = [72, 76, 79, 81, 79, 76, 77, 81, 84, 83, 79, 76, 74, 79, 84];
  phrase.forEach((n, i) => boxNote(d, sr, n, i * 0.34, i === phrase.length - 1 ? 1 : 0.7));
  [48, 53, 55, 48].forEach((n, i) => tone(d, sr, { freq: midi(n), start: i * 1.36, length: 1.6, amp: 0.3, decay: 1.5 }));
  return normalize(d, 0.5);
}

// ---------- Loops ----------
// The clockwork once it runs: a tick and a tock, with a faint gear whirr
export function tick(sr) {
  const d = buf(sr, 1.0);
  for (const [t, f] of [[0, 2400], [0.5, 1900]]) {
    noise(d, sr, { start: t, length: 0.025, amp: 0.8, seed: 40 + t * 10, k: 0.9, decay: 200 });
    tone(d, sr, { freq: f, start: t, length: 0.06, amp: 0.5, decay: 80 });
  }
  noise(d, sr, { length: 1.0, amp: 0.05, seed: 44, k: 0.15, env: () => 1 });
  return normalize(d, 0.35);
}
// The lantern turning: a slow music-box tune (on the music bus)
export const LANTERN_BPM = 84;
export function musicBox(sr) {
  const beat = 60 / LANTERN_BPM, d = buf(sr, 32 * beat);
  const tune = [76, 0, 79, 0, 84, 83, 79, 0, 76, 0, 74, 76, 72, 0, 0, 0, 77, 0, 81, 0, 84, 0, 83, 81, 79, 0, 76, 79, 72, 0, 0, 0];
  tune.forEach((n, i) => { if (n) boxNote(d, sr, n, i * beat, 0.7); });
  [48, 45, 41, 43].forEach((n, bar) => boxNote(d, sr, n + 12, bar * 8 * beat, 0.35));
  return normalize(d, 0.4);
}
// The sea under the cliff, far off: slow swells of dark noise
export function sea(sr) {
  const len = 12, d = buf(sr, len);
  const r = rng(77);
  let y = 0, y2 = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / sr;
    y += 0.02 * (r() * 2 - 1 - y);
    y2 += 0.08 * (y - y2);
    const swell = 0.35 + 0.65 * Math.max(0, Math.sin((TAU * t) / 6)) ** 2;
    d[i] = y2 * swell;
  }
  return normalize(d, 0.25);
}

export const SOUNDS = Object.freeze({
  'bp-pencil': pencil, 'bp-paper': paper, 'bp-ink': ink, 'bp-gear': gear, 'bp-jam': jam, 'bp-drawer': drawer,
  'bp-stamp': stamp, 'bp-creak': creak, 'bp-wrong': wrong, 'bp-chime': chime, 'bp-door': door, 'bp-hint': hint,
  'bp-dawn': dawn, 'bp-tick': tick, 'bp-musicbox': musicBox, 'bp-sea': sea,
});

let registered = false;
export function registerSounds(audio) {
  if (registered) return;
  registered = true;
  for (const [name, generate] of Object.entries(SOUNDS)) audio.register(name, synth(generate));
}
