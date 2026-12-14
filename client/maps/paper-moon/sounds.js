// Paper Moon's sounds, all synthesized (no sound files): paper rustles and flaps, a scissor snip,
// a creaky little gate, a wind-up clock, a pop-up stair unfolding, a toy music box, birdsong in
// the meadow and a soft lullaby once the moon is up. Generators are pure,
// (sampleRate) => Float32Array; registerSounds(audio) registers them under 'pm-*' names.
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
// A toy music-box note: bright, short, with a tinny overtone
const boxNote = (d, sr, n, start, amp = 1) => tone(d, sr, { freq: midi(n), start, length: 1.4, amp, decay: 3.6, harmonics: [1, 0, 0.22, 0, 0.08] });

// ---------- One-shots ----------
export function paper(sr) {
  const d = buf(sr, 0.45);
  noise(d, sr, { length: 0.45, amp: 1, seed: 8, k: 0.55, env: (t, x) => Math.sin(Math.PI * x) * (0.5 + 0.5 * Math.abs(Math.sin(t * 27))) });
  return normalize(d, 0.35);
}
// A flap lifting: a quick swish and a soft card tap
export function flap(sr) {
  const d = buf(sr, 0.5);
  noise(d, sr, { length: 0.25, amp: 1, seed: 14, k: 0.35, env: (t, x) => Math.sin(Math.PI * x) ** 2 });
  noise(d, sr, { start: 0.24, length: 0.05, amp: 1.2, seed: 15, k: 0.6, decay: 70 });
  tone(d, sr, { freq: 220, start: 0.24, length: 0.12, amp: 0.4, decay: 35 });
  return normalize(d, 0.4);
}
// Scissors along a dashed line: three snips
export function snip(sr) {
  const d = buf(sr, 0.8);
  for (let i = 0; i < 3; i++) {
    const s = i * 0.22;
    noise(d, sr, { start: s, length: 0.09, amp: 0.8, seed: 30 + i, k: 0.9, env: (t, x) => x < 0.7 ? x / 0.7 : (1 - x) / 0.3 });
    tone(d, sr, { freq: 3200 - i * 150, start: s + 0.08, length: 0.05, amp: 0.4, decay: 90 });
  }
  return normalize(d, 0.4);
}
// A little paper gate: a squeak and a soft clap
export function gate(sr) {
  const d = buf(sr, 1.0);
  for (let i = 0; i < d.length * 0.7; i++) {
    const t = i / sr, f = 420 + 160 * Math.sin(t * 7) + 120 * t;
    d[i] = Math.max(0, Math.sin(TAU * f * t)) ** 8 * Math.sin((Math.PI * t) / 0.7) * 0.5;
  }
  noise(d, sr, { start: 0.72, length: 0.1, amp: 1, seed: 40, k: 0.4, decay: 40 });
  return normalize(d, 0.4);
}
// A clock hand clicking round
export function click(sr) {
  const d = buf(sr, 0.12);
  noise(d, sr, { length: 0.02, amp: 1, seed: 50, k: 0.95, decay: 300 });
  tone(d, sr, { freq: 2600, length: 0.05, amp: 0.4, decay: 120 });
  return normalize(d, 0.3);
}
// The tower strikes moonrise: a small bell, three times
export function bell(sr) {
  const d = buf(sr, 3.2);
  for (let i = 0; i < 3; i++) tone(d, sr, { freq: midi(81), start: i * 0.7, length: 2.2, amp: 0.8, decay: 2.2, harmonics: [1, 0.5, 0.3, 0.15, 0.1] });
  return normalize(d, 0.45);
}
// The pop-up stair unfolding: a run of paper folds rising in pitch
export function popup(sr) {
  const d = buf(sr, 1.4);
  for (let i = 0; i < 10; i++) {
    noise(d, sr, { start: i * 0.1, length: 0.08, amp: 0.8, seed: 60 + i, k: 0.5, decay: 40 });
    tone(d, sr, { freq: 300 + i * 40, start: i * 0.1, length: 0.08, amp: 0.25, decay: 40 });
  }
  return normalize(d, 0.4);
}
export function wrong(sr) {
  const d = buf(sr, 0.6);
  tone(d, sr, { freq: midi(64), length: 0.2, amp: 0.7, decay: 6, harmonics: [1, 0.25] });
  tone(d, sr, { freq: midi(60), start: 0.18, length: 0.35, amp: 0.7, decay: 6, harmonics: [1, 0.25] });
  return normalize(d, 0.3);
}
// Paper crumpling
export function crumple(sr) {
  const d = buf(sr, 0.8);
  const r = rng(70);
  for (let i = 0; i < 26; i++) noise(d, sr, { start: r() * 0.65, length: 0.04, amp: 0.4 + r() * 0.6, seed: 71 + i, k: 0.7 + r() * 0.3, decay: 80 });
  return normalize(d, 0.4);
}
export function chime(sr) {
  const d = buf(sr, 2.0);
  [79, 83, 86, 91].forEach((n, i) => boxNote(d, sr, n, i * 0.1, 0.8));
  return normalize(d, 0.45);
}
export function post(sr) {
  const d = buf(sr, 0.6);
  noise(d, sr, { length: 0.2, amp: 0.8, seed: 80, k: 0.5, env: (t, x) => Math.sin(Math.PI * x) });
  tone(d, sr, { freq: 520, start: 0.2, length: 0.2, amp: 0.5, decay: 25, harmonics: [1, 0.4] });
  tone(d, sr, { freq: 780, start: 0.3, length: 0.25, amp: 0.4, decay: 20 });
  return normalize(d, 0.4);
}
export function hint(sr) {
  const d = buf(sr, 0.9);
  boxNote(d, sr, 88, 0, 0.6);
  boxNote(d, sr, 84, 0.12, 0.5);
  return normalize(d, 0.3);
}
// The moon going up the string: a rising swell and a shimmer
export function moonrise(sr) {
  const d = buf(sr, 5);
  [60, 64, 67, 72].forEach((n, i) => tone(d, sr, { freq: midi(n), start: i * 0.15, length: 4.5, amp: 0.25, attack: 1.5, decay: 0.4, harmonics: [1, 0.15] }));
  [84, 88, 91, 96, 91, 96, 100].forEach((n, i) => boxNote(d, sr, n, 1.6 + i * 0.28, 0.5));
  return normalize(d, 0.45);
}
// The ending: the book closing (a soft thump) and a lullaby phrase
export function close(sr) {
  const d = buf(sr, 6);
  noise(d, sr, { length: 0.5, amp: 0.8, seed: 90, k: 0.25, env: (t, x) => Math.sin(Math.PI * x) });
  tone(d, sr, { freq: (t) => 90 * Math.exp(-t * 3) + 45, start: 0.45, length: 0.5, amp: 1, decay: 8 });
  const phrase = [79, 76, 79, 81, 79, 76, 74, 76, 72];
  phrase.forEach((n, i) => boxNote(d, sr, n, 1.0 + i * 0.45, i === phrase.length - 1 ? 1 : 0.7));
  return normalize(d, 0.5);
}

// ---------- Loops ----------
// The meadow by day: soft air and a few birds
export function meadow(sr) {
  const len = 10, d = buf(sr, len);
  noise(d, sr, { length: len, amp: 0.25, seed: 100, k: 0.03, env: (t) => 0.6 + 0.4 * Math.sin((TAU * t) / len) });
  const r = rng(101);
  for (let i = 0; i < 7; i++) {
    const s = 0.5 + r() * (len - 1.5), base = 2600 + r() * 1400, n = 2 + Math.floor(r() * 3);
    for (let j = 0; j < n; j++) tone(d, sr, { freq: (t) => base + 900 * Math.sin(t * 60), start: s + j * 0.12, length: 0.08, amp: 0.2, decay: 20 });
  }
  return normalize(d, 0.22);
}
// Night: crickets
export function night(sr) {
  const len = 6, d = buf(sr, len);
  for (let i = 0; i < d.length; i++) {
    const t = i / sr;
    const chirp = Math.max(0, Math.sin(TAU * 3 * t)) ** 12 * (0.5 + 0.5 * Math.sin(TAU * 0.3 * t));
    d[i] = Math.sin(TAU * 4400 * t) * chirp * (0.5 + 0.5 * Math.sin(TAU * 40 * t));
  }
  return normalize(d, 0.12);
}
// The lullaby once the moon is up (on the music bus)
export const LULLABY_BPM = 72;
export function lullaby(sr) {
  const beat = 60 / LULLABY_BPM, d = buf(sr, 24 * beat);
  const tune = [76, 0, 74, 72, 74, 0, 76, 0, 79, 0, 76, 0, 74, 0, 72, 74, 76, 0, 74, 0, 72, 0, 0, 0];
  tune.forEach((n, i) => { if (n) boxNote(d, sr, n, i * beat, 0.6); });
  [48, 43, 45, 48].forEach((n, bar) => boxNote(d, sr, n + 12, bar * 6 * beat, 0.3));
  return normalize(d, 0.35);
}

export const SOUNDS = Object.freeze({
  'pm-paper': paper, 'pm-flap': flap, 'pm-snip': snip, 'pm-gate': gate, 'pm-click': click, 'pm-bell': bell,
  'pm-popup': popup, 'pm-wrong': wrong, 'pm-crumple': crumple, 'pm-chime': chime, 'pm-post': post, 'pm-hint': hint,
  'pm-moonrise': moonrise, 'pm-close': close, 'pm-meadow': meadow, 'pm-night': night, 'pm-lullaby': lullaby,
});

let registered = false;
export function registerSounds(audio) {
  if (registered) return;
  registered = true;
  for (const [name, generate] of Object.entries(SOUNDS)) audio.register(name, synth(generate));
}
