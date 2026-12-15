// Many Hands' sounds, all synthesized (no sound files): the jungle's birdsong and insects, the
// river at the ford, monkey chatter (happy and sulky), the parrots' shout, a mango thud, the well's
// windlass, stone grinding (the gate, the table turning), sluice gates, running water and its
// splash, a clay whistle, a chime when something comes right, and the three o'clock rain.
// registerSounds(audio) registers them under 'mh-*' names.
import { rng, synth } from '../../audio-synth.js';

const TAU = Math.PI * 2;
const buf = (sr, s) => new Float32Array(Math.max(1, Math.round(sr * s)));
function normalize(d, peak) {
  let max = 0;
  for (let i = 0; i < d.length; i++) max = Math.max(max, Math.abs(d[i]));
  if (max > 0) for (let i = 0; i < d.length; i++) d[i] *= peak / max;
  return d;
}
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
const note = (m) => 440 * 2 ** ((m - 69) / 12);
// A bird's little phrase: quick rising and falling chirps
function chirps(d, sr, start, base, count, seed) {
  const r = rng(seed);
  for (let i = 0; i < count; i++) {
    const f0 = base * (0.9 + r() * 0.3), up = r() < 0.5;
    tone(d, sr, { freq: (t) => f0 * (up ? 1 + t * 6 : 1.4 - t * 6), start: start + i * (0.09 + r() * 0.05), length: 0.07, amp: 0.25, attack: 0.005, decay: 20 });
  }
}

// ---------- Loops ----------
export function jungle(sr) {
  const len = 14, d = buf(sr, len);
  noise(d, sr, { length: len, amp: 0.25, seed: 3, k: 0.02, env: () => 1 });
  // insects: a soft high shimmer that swells
  tone(d, sr, { freq: 4200, length: len, amp: 0.012, attack: 1, release: 1, harmonics: [1] });
  const r = rng(9);
  for (let i = 0; i < 9; i++) chirps(d, sr, 0.4 + i * 1.45 + r() * 0.4, 2200 + r() * 1800, 3 + Math.floor(r() * 4), 20 + i);
  // a far-off dove: two soft hoots
  for (const s of [3.2, 10.1]) { tone(d, sr, { freq: 520, start: s, length: 0.35, amp: 0.08, attack: 0.05, decay: 3 }); tone(d, sr, { freq: 470, start: s + 0.45, length: 0.5, amp: 0.08, attack: 0.05, decay: 3 }); }
  return normalize(d, 0.22);
}
export function river(sr) {
  const len = 6, d = buf(sr, len);
  noise(d, sr, { length: len, amp: 1, seed: 5, k: 0.12, env: (t) => 0.7 + 0.3 * Math.sin(TAU * t / 3) ** 2 });
  const r = rng(7);
  for (let i = 0; i < 30; i++) tone(d, sr, { freq: 700 + r() * 900, start: r() * (len - 0.1), length: 0.06, amp: 0.06, decay: 40 });
  return normalize(d, 0.3);
}
export function stream(sr) {
  const len = 4, d = buf(sr, len);
  noise(d, sr, { length: len, amp: 1, seed: 8, k: 0.25, env: () => 1 });
  const r = rng(11);
  for (let i = 0; i < 40; i++) tone(d, sr, { freq: (t) => (900 + r() * 700) * (1 + t * 4), start: r() * (len - 0.1), length: 0.05, amp: 0.1, decay: 50 });
  return normalize(d, 0.3);
}
export function rain(sr) {
  const len = 5, d = buf(sr, len);
  noise(d, sr, { length: len, amp: 1, seed: 13, k: 0.5, env: () => 1 });
  const r = rng(17);
  for (let i = 0; i < 160; i++) noise(d, sr, { start: r() * len, length: 0.02, amp: 0.6, seed: 100 + i, k: 0.7, decay: 120 });
  return normalize(d, 0.32);
}

// ---------- One-shots ----------
export function chatter(sr) {
  const d = buf(sr, 0.8);
  const r = rng(21);
  for (let i = 0; i < 6; i++) tone(d, sr, { freq: (t) => (900 + r() * 400) * (1 + Math.sin(t * 60) * 0.2), start: i * 0.11, length: 0.09, amp: 0.4, decay: 18, harmonics: [1, 0.5, 0.2] });
  return normalize(d, 0.5);
}
export function happy(sr) {
  const d = buf(sr, 1.0);
  for (let i = 0; i < 5; i++) tone(d, sr, { freq: (t) => (1100 + i * 90) * (1 + t * 3), start: i * 0.1, length: 0.12, amp: 0.4, decay: 12, harmonics: [1, 0.4] });
  tone(d, sr, { freq: note(79), start: 0.55, length: 0.4, amp: 0.15, decay: 5 });
  return normalize(d, 0.5);
}
export function sulk(sr) {
  const d = buf(sr, 0.9);
  tone(d, sr, { freq: (t) => 700 - t * 500, length: 0.5, amp: 0.5, decay: 3, harmonics: [1, 0.6, 0.3] });
  tone(d, sr, { freq: (t) => 500 - t * 300, start: 0.45, length: 0.35, amp: 0.35, decay: 4, harmonics: [1, 0.6] });
  return normalize(d, 0.5);
}
export function parrots(sr) {
  const d = buf(sr, 1.6);
  const r = rng(31);
  for (let i = 0; i < 14; i++) {
    const s = r() * 1.2;
    noise(d, sr, { start: s, length: 0.18, amp: 0.5, seed: 40 + i, k: 0.6, decay: 10 });
    tone(d, sr, { freq: (t) => (1400 + r() * 900) * (1 - t * 2), start: s, length: 0.16, amp: 0.25, decay: 10, harmonics: [1, 0.7, 0.5] });
  }
  return normalize(d, 0.55);
}
export function whistle(sr) {
  const d = buf(sr, 1.0);
  for (const [s, m] of [[0, 81], [0.25, 84], [0.5, 88]]) tone(d, sr, { freq: (t) => note(m) * (1 + 0.01 * Math.sin(t * 40)), start: s, length: 0.3, amp: 0.4, attack: 0.02, decay: 3, harmonics: [1, 0.08] });
  noise(d, sr, { length: 0.8, amp: 0.05, seed: 3, k: 0.6, decay: 3 });
  return normalize(d, 0.45);
}
export function rustle(sr) {
  const d = buf(sr, 0.7);
  noise(d, sr, { length: 0.7, amp: 1, seed: 51, k: 0.45, env: (t) => Math.sin(Math.PI * Math.min(1, t / 0.7)) * (0.6 + 0.4 * Math.sin(t * 50)) });
  return normalize(d, 0.4);
}
export function thud(sr) {
  const d = buf(sr, 0.4);
  tone(d, sr, { freq: (t) => 120 - t * 120, length: 0.3, amp: 1, decay: 14 });
  noise(d, sr, { length: 0.08, amp: 0.4, seed: 2, k: 0.4, decay: 50 });
  return normalize(d, 0.55);
}
export function creak(sr) {
  const d = buf(sr, 1.4);
  for (let i = 0; i < 5; i++) tone(d, sr, { freq: (t) => 180 + 60 * Math.sin(t * 25), start: i * 0.26, length: 0.22, amp: 0.4, decay: 5, harmonics: [1, 0.6, 0.4, 0.3] });
  return normalize(d, 0.4);
}
export function grind(sr) {
  const d = buf(sr, 2.2);
  noise(d, sr, { length: 2.2, amp: 1, seed: 61, k: 0.08, env: (t) => Math.min(1, t * 4) * Math.min(1, (2.2 - t) * 3) * (0.7 + 0.3 * Math.sin(t * 30)) });
  tone(d, sr, { freq: 55, length: 2.2, amp: 0.3, attack: 0.2, release: 0.4, harmonics: [1, 0.5] });
  return normalize(d, 0.5);
}
export function clack(sr) {
  const d = buf(sr, 0.3);
  noise(d, sr, { length: 0.06, amp: 1, seed: 71, k: 0.6, decay: 70 });
  tone(d, sr, { freq: 320, length: 0.12, amp: 0.5, decay: 40 });
  return normalize(d, 0.45);
}
export function splash(sr) {
  const d = buf(sr, 1.2);
  noise(d, sr, { length: 1.2, amp: 1, seed: 81, k: 0.4, decay: 3 });
  const r = rng(83);
  for (let i = 0; i < 20; i++) tone(d, sr, { freq: 600 + r() * 1200, start: r() * 0.8, length: 0.05, amp: 0.15, decay: 40 });
  return normalize(d, 0.45);
}
export function chime(sr) {
  const d = buf(sr, 2.4);
  [72, 76, 79, 84].forEach((m, i) => tone(d, sr, { freq: note(m), start: i * 0.14, length: 2, amp: 0.3, decay: 1.6, harmonics: [1, 0.3, 0.1] }));
  return normalize(d, 0.45);
}
export function dud(sr) {
  const d = buf(sr, 0.6);
  tone(d, sr, { freq: note(50), length: 0.5, amp: 0.4, decay: 6, harmonics: [1, 0.5] });
  tone(d, sr, { freq: note(49), start: 0.12, length: 0.4, amp: 0.3, decay: 6, harmonics: [1, 0.5] });
  return normalize(d, 0.35);
}
export function shutter(sr) {
  const d = buf(sr, 0.5);
  noise(d, sr, { length: 0.04, amp: 1, seed: 91, k: 0.8, decay: 90 });
  noise(d, sr, { start: 0.12, length: 0.05, amp: 0.7, seed: 92, k: 0.8, decay: 90 });
  return normalize(d, 0.4);
}

const SOUNDS = {
  'mh-jungle': jungle, 'mh-river': river, 'mh-stream': stream, 'mh-rain': rain,
  'mh-chatter': chatter, 'mh-happy': happy, 'mh-sulk': sulk, 'mh-parrots': parrots, 'mh-whistle': whistle,
  'mh-rustle': rustle, 'mh-thud': thud, 'mh-creak': creak, 'mh-grind': grind, 'mh-clack': clack,
  'mh-splash': splash, 'mh-chime': chime, 'mh-dud': dud, 'mh-shutter': shutter,
};
export function registerSounds(audio) {
  for (const [name, generate] of Object.entries(SOUNDS)) audio.register(name, synth(generate));
}
