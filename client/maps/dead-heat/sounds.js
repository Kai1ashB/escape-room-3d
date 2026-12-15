// Dead Heat's sounds, all synthesized (no sound files): ceiling fans turning in the heat, the
// hotel's hum, the city through open windows, a typewriter, paper, a fingerprint brush, a key in a
// lock, trays sloshing in the darkroom, ice clinking, a report torn in half and a stamp for the
// end. No music: the hotel is quiet at three in the morning. registerSounds(audio) registers them
// under 'dh-*' names.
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
const click = (d, sr, start, amp = 1, seed = 1, f = 1800) => { noise(d, sr, { start, length: 0.03, amp, seed, k: 0.8, decay: 160 }); tone(d, sr, { freq: f, start, length: 0.03, amp: amp * 0.3, decay: 120 }); };

// ---------- Loops ----------
// A ceiling fan: a soft whoosh four times a turn and a faint motor
export function fan(sr) {
  const len = 4, d = buf(sr, len);
  noise(d, sr, { length: len, amp: 1, seed: 3, k: 0.05, env: (t) => 0.55 + 0.45 * Math.sin(TAU * 4.5 * t) ** 2 });
  tone(d, sr, { freq: 118, length: len, amp: 0.06, attack: 0.01, release: 0.01, harmonics: [1, 0.4] });
  return normalize(d, 0.18);
}
// The hotel at night: a hum, the city through the windows, a far car now and then
export function night(sr) {
  const len = 12, d = buf(sr, len);
  tone(d, sr, { freq: 60, length: len, amp: 0.05, attack: 0.01, release: 0.01, harmonics: [1, 0.5, 0.2] });
  noise(d, sr, { length: len, amp: 0.5, seed: 21, k: 0.02, env: (t) => 0.7 + 0.3 * Math.sin((TAU * t) / len) });
  noise(d, sr, { start: 3, length: 4, amp: 0.9, seed: 22, k: 0.04, env: (t, x) => Math.sin(Math.PI * x) ** 2 }); // a car going by
  tone(d, sr, { freq: (t) => 330 - t * 8, start: 8.2, length: 0.5, amp: 0.05, decay: 1.5, harmonics: [1, 0.5, 0.25] }); // a far horn
  return normalize(d, 0.16);
}
// The ice machine, humming at nothing
export function hum(sr) {
  const len = 3, d = buf(sr, len);
  tone(d, sr, { freq: 100, length: len, amp: 0.4, attack: 0.01, release: 0.01, harmonics: [1, 0.6, 0.3, 0.15] });
  noise(d, sr, { length: len, amp: 0.15, seed: 31, k: 0.1, env: () => 1 });
  return normalize(d, 0.14);
}

// ---------- One-shots ----------
export function paper(sr) {
  const d = buf(sr, 0.4);
  noise(d, sr, { length: 0.4, amp: 1, seed: 8, k: 0.5, env: (t, x) => Math.sin(Math.PI * x) * (0.5 + 0.5 * Math.abs(Math.sin(t * 31))) });
  return normalize(d, 0.3);
}
// A fingerprint brush: soft swirls
export function brush(sr) {
  const d = buf(sr, 0.9);
  for (let i = 0; i < 3; i++) noise(d, sr, { start: i * 0.28, length: 0.26, amp: 1, seed: 40 + i, k: 0.7, env: (t, x) => Math.sin(Math.PI * x) ** 2 * 0.5 });
  return normalize(d, 0.2);
}
// A few typewriter keys, then the carriage bell
export function type(sr) {
  const d = buf(sr, 1.3), r = rng(5);
  let t = 0;
  for (let i = 0; i < 9; i++) { click(d, sr, t, 0.9 + r() * 0.3, 50 + i, 1200 + r() * 600); t += 0.07 + r() * 0.06; }
  tone(d, sr, { freq: 2350, start: t + 0.05, length: 0.6, amp: 0.5, decay: 6, harmonics: [1, 0, 0.3] });
  noise(d, sr, { start: t + 0.15, length: 0.18, amp: 0.4, seed: 60, k: 0.2 }); // the carriage return
  return normalize(d, 0.42);
}
export function key(sr) {
  const d = buf(sr, 0.6);
  click(d, sr, 0, 0.6, 70, 2600); click(d, sr, 0.08, 0.5, 71, 2900);
  click(d, sr, 0.3, 1, 72, 900); tone(d, sr, { freq: 140, start: 0.3, length: 0.15, amp: 0.4, decay: 25 });
  return normalize(d, 0.45);
}
export function drawer(sr) {
  const d = buf(sr, 0.5);
  noise(d, sr, { length: 0.35, amp: 1, seed: 80, k: 0.15, env: (t, x) => Math.sin(Math.PI * x) });
  click(d, sr, 0.36, 0.8, 81, 600);
  return normalize(d, 0.35);
}
// Film going through the trays: liquid sloshing
export function slosh(sr) {
  const d = buf(sr, 1.6);
  for (let i = 0; i < 4; i++) noise(d, sr, { start: i * 0.38, length: 0.36, amp: 1, seed: 90 + i, k: 0.08, env: (t, x) => Math.sin(Math.PI * x) * (0.6 + 0.4 * Math.sin(t * 40)) });
  for (let i = 0; i < 5; i++) tone(d, sr, { freq: 900 + i * 230, start: 0.2 + i * 0.27, length: 0.06, amp: 0.15, decay: 40 });
  return normalize(d, 0.3);
}
export function ice(sr) {
  const d = buf(sr, 0.8), r = rng(9);
  for (let i = 0; i < 4; i++) tone(d, sr, { freq: 2600 + r() * 1800, start: i * 0.11 + r() * 0.04, length: 0.25, amp: 0.4, decay: 22, harmonics: [1, 0.3, 0.1] });
  return normalize(d, 0.3);
}
export function tear(sr) {
  const d = buf(sr, 0.7);
  noise(d, sr, { length: 0.55, amp: 1, seed: 100, k: 0.65, env: (t, x) => (0.4 + 0.6 * Math.abs(Math.sin(t * 90))) * Math.min(1, x * 5) * (1 - x) });
  return normalize(d, 0.4);
}
export function wrong(sr) {
  const d = buf(sr, 0.5);
  tone(d, sr, { freq: 110, length: 0.4, amp: 1, decay: 8, harmonics: [1, 0.5, 0.2] });
  noise(d, sr, { length: 0.08, amp: 0.4, seed: 110, k: 0.3, decay: 40 });
  return normalize(d, 0.35);
}
export function found(sr) {
  const d = buf(sr, 1.2);
  tone(d, sr, { freq: 196, length: 1.1, amp: 0.6, decay: 3, harmonics: [1, 0.3, 0.15] });
  tone(d, sr, { freq: 293.7, start: 0.12, length: 1.0, amp: 0.4, decay: 3.2, harmonics: [1, 0.3] });
  return normalize(d, 0.3);
}
// The end: a rubber stamp, CASE CLOSED
export function stamp(sr) {
  const d = buf(sr, 1.4);
  noise(d, sr, { length: 0.12, amp: 1, seed: 120, k: 0.4, decay: 30 });
  tone(d, sr, { freq: 80, length: 0.3, amp: 1, decay: 14 });
  tone(d, sr, { freq: 196, start: 0.35, length: 1.0, amp: 0.4, decay: 2.5, harmonics: [1, 0.4] });
  tone(d, sr, { freq: 246.9, start: 0.45, length: 0.9, amp: 0.3, decay: 2.5, harmonics: [1, 0.4] });
  tone(d, sr, { freq: 293.7, start: 0.55, length: 0.85, amp: 0.3, decay: 2.5, harmonics: [1, 0.4] });
  return normalize(d, 0.45);
}
export function hint(sr) {
  const d = buf(sr, 0.4);
  noise(d, sr, { length: 0.3, amp: 1, seed: 130, k: 0.4, env: (t, x) => Math.sin(Math.PI * x) });
  return normalize(d, 0.25);
}

export const SOUNDS = Object.freeze({
  'dh-fan': fan, 'dh-night': night, 'dh-hum': hum, 'dh-paper': paper, 'dh-brush': brush, 'dh-type': type, 'dh-key': key,
  'dh-drawer': drawer, 'dh-slosh': slosh, 'dh-ice': ice, 'dh-tear': tear, 'dh-wrong': wrong, 'dh-found': found, 'dh-stamp': stamp, 'dh-hint': hint,
});

let registered = false;
export function registerSounds(audio) {
  if (registered) return;
  registered = true;
  for (const [name, generate] of Object.entries(SOUNDS)) audio.register(name, synth(generate));
}
