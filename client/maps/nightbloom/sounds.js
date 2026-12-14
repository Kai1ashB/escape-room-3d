// Nightbloom's sounds, all synthesized (no sound files): rain drumming on the dome, thunder, the
// grotto's waterfall, glass clinking, brass dials, the cellar's valves, a gas hiss and the pipes'
// knock, the pump's creak, the pool draining, a stone shell pressed, the winch's ratchet and the
// Lantern's chains, a struck match, the moth book's pages, little glass chimes, and a music-box
// nocturne for the end. Generators are pure, (sampleRate) => Float32Array; registerSounds(audio)
// registers them under 'nb-*' names.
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
function noise(d, sr, { start = 0, length, amp = 1, decay = 0, seed = 1, k = 0.3, attack = 0.002, env = null }) {
  const r = rng(seed), s0 = Math.round(start * sr), n = Math.round(length * sr);
  let y = 0;
  for (let j = 0; j < n; j++) {
    y += k * (r() * 2 - 1 - y);
    const t = j / sr;
    const e = env ? env(t, j / n) : Math.min(1, t / attack) * Math.exp(-t * decay) * Math.min(1, (n - j) / (0.02 * sr));
    d[(s0 + j) % d.length] += amp * e * y;
  }
}
// A glass bell: bright, inharmonic partials, ringing out
const glassBell = (d, sr, f, start = 0, amp = 1, decay = 4) => tone(d, sr, { freq: f, start, length: 2.4, amp, decay, harmonics: [1, 0, 0.5, 0, 0, 0.3, 0, 0.12] });

// Rain on the glass dome: a steady wash and a patter of drops (a loop)
function rain(sr) {
  const len = 10, d = buf(sr, len);
  noise(d, sr, { length: len, amp: 0.5, k: 0.25, seed: 3, env: (t) => 0.8 + Math.sin((t / len) * TAU) * 0.15 });
  noise(d, sr, { length: len, amp: 0.4, k: 0.03, seed: 4, env: () => 1 });
  const r = rng(9);
  for (let i = 0; i < 260; i++) tone(d, sr, { freq: 2400 + r() * 3000, start: r() * len, length: 0.02, amp: 0.15 + r() * 0.2, decay: 220 });
  return normalize(d, 0.3);
}
function thunder(sr) {
  const d = buf(sr, 4.5);
  noise(d, sr, { length: 4.4, amp: 1, k: 0.02, seed: 11, env: (t) => Math.min(1, t / 0.08) * Math.exp(-t * 0.9) * (0.7 + 0.3 * Math.sin(t * 9)) });
  noise(d, sr, { length: 0.6, amp: 0.6, k: 0.2, seed: 12, env: (t) => Math.exp(-t * 6) });
  return normalize(d, 0.7);
}
// The waterfall in the grotto (a loop)
function falls(sr) {
  const len = 6, d = buf(sr, len);
  noise(d, sr, { length: len, amp: 0.7, k: 0.35, seed: 21, env: () => 1 });
  noise(d, sr, { length: len, amp: 0.6, k: 0.06, seed: 22, env: (t) => 0.8 + 0.2 * Math.sin(t * 3.1) });
  return normalize(d, 0.35);
}
function glass(sr) {
  const d = buf(sr, 1.2);
  glassBell(d, sr, 2350, 0, 0.6, 7); glassBell(d, sr, 3170, 0.03, 0.4, 9);
  return normalize(d, 0.4);
}
function chime(sr) {
  const d = buf(sr, 2.6);
  [76, 83, 88].forEach((n, i) => glassBell(d, sr, midi(n), i * 0.12, 0.7, 2.5));
  return normalize(d, 0.45);
}
function click(sr) {
  const d = buf(sr, 0.12);
  tone(d, sr, { freq: 3100, length: 0.02, amp: 0.7, decay: 160 });
  noise(d, sr, { length: 0.03, amp: 0.4, k: 0.6, seed: 31, decay: 120 });
  return normalize(d, 0.4);
}
function unlock(sr) {
  const d = buf(sr, 1.3);
  for (const [t, f] of [[0, 1800], [0.09, 1500], [0.2, 900]]) { tone(d, sr, { freq: f, start: t, length: 0.05, amp: 0.6, decay: 60 }); noise(d, sr, { start: t, length: 0.05, amp: 0.4, k: 0.5, seed: 33 + t * 10, decay: 80 }); }
  glassBell(d, sr, midi(81), 0.35, 0.5, 3);
  return normalize(d, 0.5);
}
function wrong(sr) {
  const d = buf(sr, 0.6);
  tone(d, sr, { freq: (t) => 220 - t * 80, length: 0.4, amp: 0.6, decay: 5, harmonics: [1, 0.4, 0.2] });
  noise(d, sr, { length: 0.08, amp: 0.4, k: 0.4, seed: 34, decay: 40 });
  return normalize(d, 0.4);
}
function valve(sr) {
  const d = buf(sr, 0.7);
  for (let i = 0; i < 5; i++) noise(d, sr, { start: i * 0.1, length: 0.06, amp: 0.6, k: 0.3, seed: 40 + i, decay: 50 });
  tone(d, sr, { freq: 140, length: 0.6, amp: 0.3, decay: 6 });
  return normalize(d, 0.45);
}
function hiss(sr) {
  const d = buf(sr, 3);
  noise(d, sr, { length: 3, amp: 1, k: 0.85, seed: 50, env: (t) => Math.min(1, t / 0.3) * Math.exp(-t * 0.7) });
  return normalize(d, 0.35);
}
function knock(sr) {
  const d = buf(sr, 1.4);
  for (const t of [0, 0.22, 0.5, 0.62]) { tone(d, sr, { freq: 90, start: t, length: 0.25, amp: 0.9, decay: 14, harmonics: [1, 0.5, 0.3] }); noise(d, sr, { start: t, length: 0.05, amp: 0.5, k: 0.3, seed: 51, decay: 60 }); }
  return normalize(d, 0.6);
}
function clunk(sr) {
  const d = buf(sr, 0.8);
  tone(d, sr, { freq: 110, length: 0.5, amp: 0.8, decay: 9, harmonics: [1, 0.6, 0.3, 0.2] });
  noise(d, sr, { length: 0.1, amp: 0.6, k: 0.25, seed: 52, decay: 40 });
  return normalize(d, 0.5);
}
function pump(sr) {
  const d = buf(sr, 0.6);
  tone(d, sr, { freq: (t) => 380 + Math.sin(t * 30) * 60, length: 0.35, amp: 0.4, decay: 4, harmonics: [1, 0.5, 0.4] });
  noise(d, sr, { start: 0.1, length: 0.4, amp: 0.5, k: 0.08, seed: 53, env: (t) => Math.sin(Math.min(1, t / 0.4) * Math.PI) });
  return normalize(d, 0.35);
}
function water(sr) {
  const d = buf(sr, 4);
  noise(d, sr, { length: 4, amp: 1, k: 0.05, seed: 54, env: (t) => Math.min(1, t / 0.5) * Math.exp(-t * 0.5) });
  const r = rng(55);
  for (let i = 0; i < 30; i++) tone(d, sr, { freq: (t) => 300 + r() * 500 + t * 900, start: r() * 3.4, length: 0.08, amp: 0.3, decay: 25 });
  return normalize(d, 0.45);
}
function shell(sr) {
  const d = buf(sr, 0.4);
  noise(d, sr, { length: 0.08, amp: 0.8, k: 0.4, seed: 56, decay: 60 });
  tone(d, sr, { freq: 620, length: 0.2, amp: 0.4, decay: 25 });
  return normalize(d, 0.4);
}
// The winch's ratchet and the drum (a loop)
function ratchet(sr) {
  const d = buf(sr, 1.2);
  for (let i = 0; i < 12; i++) { tone(d, sr, { freq: 2600, start: i * 0.1, length: 0.015, amp: 0.5, decay: 200 }); noise(d, sr, { start: i * 0.1, length: 0.02, amp: 0.3, k: 0.5, seed: 60 + i, decay: 150 }); }
  tone(d, sr, { freq: 70, length: 1.2, amp: 0.3, attack: 0.05, release: 0.05, harmonics: [1, 0.4] });
  return normalize(d, 0.35);
}
function match(sr) {
  const d = buf(sr, 2.2);
  noise(d, sr, { length: 0.25, amp: 0.8, k: 0.7, seed: 70, env: (t) => Math.min(1, t / 0.05) * Math.exp(-t * 8) });
  noise(d, sr, { start: 0.25, length: 1.8, amp: 0.7, k: 0.04, seed: 71, env: (t) => Math.min(1, t / 0.1) * Math.exp(-t * 1.4) });
  return normalize(d, 0.55);
}
function page(sr) {
  const d = buf(sr, 0.4);
  noise(d, sr, { length: 0.35, amp: 1, k: 0.5, seed: 72, env: (t) => Math.sin(Math.min(1, t / 0.35) * Math.PI) });
  return normalize(d, 0.25);
}
// The end: a slow nocturne on glass bells
function ending(sr) {
  const d = buf(sr, 9);
  const notes = [[69, 0], [72, 0.5], [76, 1.0], [81, 1.5], [79, 2.3], [76, 2.8], [77, 3.3], [74, 3.8], [76, 4.6], [72, 5.1], [69, 5.6], [76, 6.4], [81, 7.0]];
  for (const [n, t] of notes) glassBell(d, sr, midi(n), t, 0.8, 1.6);
  for (const [n, t] of [[45, 0], [52, 2.3], [50, 4.6], [45, 6.4]]) tone(d, sr, { freq: midi(n), start: t, length: 2.6, amp: 0.5, decay: 1.1, harmonics: [1, 0.3] });
  return normalize(d, 0.55);
}

export const SOUNDS = Object.freeze({
  'nb-rain': rain, 'nb-thunder': thunder, 'nb-falls': falls, 'nb-glass': glass, 'nb-chime': chime, 'nb-click': click, 'nb-unlock': unlock,
  'nb-wrong': wrong, 'nb-valve': valve, 'nb-hiss': hiss, 'nb-knock': knock, 'nb-clunk': clunk, 'nb-pump': pump, 'nb-water': water,
  'nb-shell': shell, 'nb-ratchet': ratchet, 'nb-match': match, 'nb-page': page, 'nb-ending': ending,
});

let registered = false;
export function registerSounds(audio) {
  if (registered) return;
  registered = true;
  for (const [name, generate] of Object.entries(SOUNDS)) audio.register(name, synth(generate));
}
