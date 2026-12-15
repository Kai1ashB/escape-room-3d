// Songlight's sounds, all synthesized (no sound files): the sea's low hush, the station's machine
// hum (once the power is back), the lab tank's bubbler and its hand pump, the hydrophone's
// beacon ping, a hummed tune (to wake the anemones and Lantern), the twinkle of a creature
// lighting up, the breaker's clunk and the intake wheel's click, the moon pool's splash, the
// ladder, digging in sand, radio crackle and, last of all, Mira's song.
// registerSounds(audio) registers them under 'sl-*' names.
import { rng, synth } from '../../audio-synth.js';

const TAU = Math.PI * 2;
const buf = (sr, s) => new Float32Array(Math.max(1, Math.round(sr * s)));
function normalize(d, peak) {
  let max = 0;
  for (let i = 0; i < d.length; i++) max = Math.max(max, Math.abs(d[i]));
  if (max > 0) for (let i = 0; i < d.length; i++) d[i] *= peak / max;
  return d;
}
function tone(d, sr, { freq, start = 0, length, amp = 1, decay = 0, attack = 0.004, release = 0.02, harmonics = [1], vibrato = 0 }) {
  const s0 = Math.round(start * sr), n = Math.round(length * sr);
  let ph = 0;
  for (let j = 0; j < n; j++) {
    const t = j / sr;
    const f = (typeof freq === 'function' ? freq(t) : freq) * (1 + vibrato * Math.sin(TAU * 5.5 * t));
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

// ---------- Loops ----------
// The sea: a deep, slow hush that swells and falls
export function ocean(sr) {
  const len = 12, d = buf(sr, len);
  noise(d, sr, { length: len, amp: 0.6, seed: 4, k: 0.01, env: (t) => 0.6 + 0.4 * Math.sin((TAU * t) / len) ** 2 });
  tone(d, sr, { freq: 48, length: len, amp: 0.05, attack: 1, release: 1 });
  return normalize(d, 0.3);
}
// The station's machines, back on: a steady 60 Hz hum with a soft fan
export function machines(sr) {
  const len = 4, d = buf(sr, len);
  tone(d, sr, { freq: 60, length: len, amp: 0.4, attack: 0.01, release: 0.01, harmonics: [1, 0.5, 0.25] });
  noise(d, sr, { length: len, amp: 0.15, seed: 7, k: 0.2, env: () => 1 });
  return normalize(d, 0.18);
}
// Bubbles rising in the lab tank
export function bubbles(sr) {
  const len = 5, d = buf(sr, len), r = rng(11);
  for (let i = 0; i < 46; i++) {
    const s = r() * (len - 0.1), f = 500 + r() * 900;
    tone(d, sr, { freq: (t) => f * (1 + t * 14), start: s, length: 0.05, amp: 0.3 + r() * 0.3, decay: 50 });
  }
  return normalize(d, 0.3);
}
// The hydrophone's beacon: a soft rising ping
export function ping(sr) {
  const d = buf(sr, 1.2);
  tone(d, sr, { freq: (t) => 1400 + t * 120, length: 1.2, amp: 0.6, decay: 4, harmonics: [1, 0.15] });
  return normalize(d, 0.5);
}

// ---------- One-shots ----------
export function pump(sr) {
  const d = buf(sr, 0.6);
  tone(d, sr, { freq: (t) => 380 - t * 200, length: 0.22, amp: 0.25, decay: 8, harmonics: [1, 0.4, 0.2] });
  noise(d, sr, { start: 0.15, length: 0.4, amp: 0.6, seed: 2, k: 0.25, decay: 6 });
  return normalize(d, 0.5);
}
// A hummed little tune, like someone humming through a mouthpiece
export function hum(sr) {
  const d = buf(sr, 1.8);
  [[60, 0, 0.4], [64, 0.42, 0.4], [67, 0.84, 0.4], [64, 1.26, 0.5]].forEach(([m, s, l]) =>
    tone(d, sr, { freq: note(m), start: s, length: l, amp: 0.5, attack: 0.06, release: 0.08, harmonics: [1, 0.5, 0.3, 0.12], vibrato: 0.006 }));
  noise(d, sr, { length: 1.8, amp: 0.04, seed: 5, k: 0.5, env: () => 1 });
  return normalize(d, 0.45);
}
// A creature lights up: a shimmer of rising bell notes
export function glow(sr) {
  const d = buf(sr, 1.6);
  [72, 76, 79, 84, 88].forEach((m, i) => tone(d, sr, { freq: note(m), start: i * 0.07, length: 1.2, amp: 0.35, decay: 3, harmonics: [1, 0.25] }));
  return normalize(d, 0.45);
}
export function clunk(sr) {
  const d = buf(sr, 0.4);
  tone(d, sr, { freq: 110, length: 0.3, amp: 0.8, decay: 18, harmonics: [1, 0.6, 0.3] });
  noise(d, sr, { length: 0.08, amp: 0.6, seed: 3, k: 0.6, decay: 40 });
  return normalize(d, 0.6);
}
export function click(sr) {
  const d = buf(sr, 0.15);
  noise(d, sr, { length: 0.04, amp: 1, seed: 8, k: 0.8, decay: 80 });
  tone(d, sr, { freq: 900, length: 0.06, amp: 0.3, decay: 60 });
  return normalize(d, 0.5);
}
export function dud(sr) {
  const d = buf(sr, 0.6);
  tone(d, sr, { freq: 98, length: 0.5, amp: 0.6, decay: 4, harmonics: [1, 0.8, 0.6, 0.4] });
  return normalize(d, 0.45);
}
export function splash(sr) {
  const d = buf(sr, 1.4);
  noise(d, sr, { length: 1.3, amp: 1, seed: 12, k: 0.35, decay: 3 });
  const r = rng(13);
  for (let i = 0; i < 12; i++) { const f = 400 + r() * 700; tone(d, sr, { freq: (t) => f * (1 + t * 10), start: 0.2 + r() * 0.8, length: 0.05, amp: 0.3, decay: 50 }); }
  return normalize(d, 0.55);
}
export function ladder(sr) {
  const d = buf(sr, 0.9);
  for (const s of [0, 0.3, 0.6]) tone(d, sr, { freq: 520, start: s, length: 0.2, amp: 0.5, decay: 20, harmonics: [1, 0.5, 0.35, 0.2] });
  return normalize(d, 0.4);
}
export function dig(sr) {
  const d = buf(sr, 0.9);
  for (const s of [0, 0.35]) noise(d, sr, { start: s, length: 0.3, amp: 1, seed: 20 + s * 10, k: 0.15, decay: 9 });
  return normalize(d, 0.45);
}
export function radio(sr) {
  const d = buf(sr, 1.2);
  noise(d, sr, { length: 1.2, amp: 1, seed: 31, k: 0.9, env: (t) => 0.4 + 0.6 * Math.abs(Math.sin(t * 23)) });
  return normalize(d, 0.25);
}
// Mira's song: long, low sweeping calls and a few high whoops, with a slow echo
export function whale(sr) {
  const len = 14, d = buf(sr, len);
  const calls = [
    [0.2, 2.6, (t) => 120 + 90 * Math.sin(t * 1.3)],
    [3.0, 1.6, (t) => 300 + 260 * t],
    [5.0, 3.0, (t) => 220 - 40 * t + 30 * Math.sin(t * 7)],
    [8.4, 1.2, (t) => 700 - 380 * t],
    [9.8, 3.4, (t) => 95 + 60 * Math.sin(t * 2.1)],
  ];
  for (const [s, l, f] of calls) {
    tone(d, sr, { freq: f, start: s, length: l, amp: 0.6, attack: 0.25, release: 0.4, harmonics: [1, 0.45, 0.2, 0.08], vibrato: 0.004 });
    tone(d, sr, { freq: f, start: s + 0.45, length: l, amp: 0.2, attack: 0.3, release: 0.4, harmonics: [1, 0.3] });
  }
  return normalize(d, 0.6);
}

const SOUNDS = {
  'sl-ocean': ocean, 'sl-machines': machines, 'sl-bubbles': bubbles, 'sl-ping': ping, 'sl-pump': pump, 'sl-hum': hum,
  'sl-glow': glow, 'sl-clunk': clunk, 'sl-click': click, 'sl-dud': dud, 'sl-splash': splash, 'sl-ladder': ladder,
  'sl-dig': dig, 'sl-radio': radio, 'sl-whale': whale,
};
export function registerSounds(audio) {
  for (const [name, generate] of Object.entries(SOUNDS)) audio.register(name, synth(generate));
}
