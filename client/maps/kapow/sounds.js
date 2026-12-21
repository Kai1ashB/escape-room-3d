// Kapow!'s sounds, all synthesized (no sound files). The city's sound effects, each the noise it
// spells (CREAK, RING, CLANG, MEOW, WHIRR, BOING, SPLASH, OW, POW), plus a sticker's peel and
// thwap, the comic's ZWOOP, a page turning, the elevator, the levers, the Hush-O-Matic's PFFT, the
// whoosh of a hero flying in, the big KAPOW and a cheer. Bright City itself is eerily quiet: a soft
// breeze and far-off birds that don't quite tweet. registerSounds(audio) registers them as 'kp-*'.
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
    if (s0 + j < d.length) d[s0 + j] += amp * env * v;
  }
}
function noise(d, sr, { start = 0, length, amp = 1, decay = 0, seed = 1, k = 0.3, env = null }) {
  const r = rng(seed), s0 = Math.round(start * sr), n = Math.round(length * sr);
  let y = 0;
  for (let j = 0; j < n; j++) {
    y += k * (r() * 2 - 1 - y);
    const t = j / sr;
    const e = env ? env(t, j / n) : Math.exp(-t * decay) * Math.min(1, (n - j) / (0.01 * sr));
    if (s0 + j < d.length) d[s0 + j] += amp * y * e;
  }
}

// ---------- The quiet city (a loop) ----------
export function city(sr) {
  const len = 8, d = buf(sr, len), r = rng(3);
  noise(d, sr, { length: len, amp: 0.5, seed: 4, k: 0.01, env: (t) => 0.6 + 0.4 * Math.sin((t / len) * TAU) });
  for (let i = 0; i < 4; i++) tone(d, sr, { freq: (t) => 2400 + 600 * Math.sin(t * 40), start: 0.5 + r() * 7, length: 0.08, amp: 0.08, decay: 30 });
  return normalize(d, 0.12);
}

// ---------- The sound effects ----------
export function creak(sr) {
  const len = 1.2, d = buf(sr, len), r = rng(7);
  for (let i = 0; i < 70; i++) {
    const s = (i / 70) * 1.1;
    tone(d, sr, { freq: 180 + 120 * Math.sin(s * 3) + r() * 20, start: s, length: 0.018, amp: 0.7, decay: 120, harmonics: [1, 0.6, 0.5, 0.3] });
  }
  return normalize(d, 0.6);
}
export function ring(sr) {
  const len = 1.6, d = buf(sr, len);
  for (const s of [0, 0.8]) for (let k = 0; k < 14; k++) tone(d, sr, { freq: k % 2 ? 1250 : 1500, start: s + k * 0.04, length: 0.05, amp: 0.6, harmonics: [1, 0.4, 0.2] });
  return normalize(d, 0.55);
}
export function clang(sr) {
  const len = 2.2, d = buf(sr, len);
  for (const s of [0, 0.7]) for (const [f, a] of [[620, 1], [1480, 0.6], [2270, 0.4], [3120, 0.25]]) tone(d, sr, { freq: f, start: s, length: 1.4, amp: a, decay: 2.6, attack: 0.002 });
  return normalize(d, 0.6);
}
export function meow(sr) {
  const len = 0.9, d = buf(sr, len);
  tone(d, sr, { freq: (t) => 520 + 380 * Math.sin(Math.min(1, t / 0.8) * Math.PI) - 120 * t, length: 0.8, amp: 0.8, attack: 0.05, release: 0.2, harmonics: [1, 0.8, 0.5, 0.3, 0.2], vibrato: 0.02 });
  return normalize(d, 0.55);
}
export function whirr(sr) {
  const len = 1.6, d = buf(sr, len);
  tone(d, sr, { freq: (t) => 70 + 50 * Math.min(1, t * 2), length: len, amp: 0.6, attack: 0.1, release: 0.3, harmonics: [1, 0.7, 0.5, 0.4, 0.3, 0.2] });
  noise(d, sr, { length: len, amp: 0.4, seed: 9, k: 0.2, env: (t) => Math.min(1, t * 3) * Math.min(1, (len - t) * 3) * (0.6 + 0.4 * Math.sin(t * 90)) });
  return normalize(d, 0.45);
}
export function boing(sr) {
  const len = 0.9, d = buf(sr, len);
  tone(d, sr, { freq: (t) => 180 + 220 * Math.exp(-t * 4) * (1 + 0.5 * Math.sin(t * 60)), length: 0.85, amp: 1, decay: 3, harmonics: [1, 0.3] });
  return normalize(d, 0.6);
}
export function splash(sr) {
  const len = 1.2, d = buf(sr, len), r = rng(21);
  noise(d, sr, { length: 1.1, amp: 1, seed: 22, k: 0.6, decay: 3.5 });
  for (let i = 0; i < 18; i++) tone(d, sr, { freq: 600 + r() * 1400, start: 0.1 + r() * 0.8, length: 0.05, amp: 0.25, decay: 60 });
  return normalize(d, 0.55);
}
export function ow(sr) {
  const len = 0.6, d = buf(sr, len);
  tone(d, sr, { freq: (t) => 420 - 220 * t, length: 0.5, amp: 0.9, attack: 0.01, release: 0.12, harmonics: [1, 0.6, 0.4, 0.2], vibrato: 0.02 });
  return normalize(d, 0.55);
}
export function pow(sr) {
  const len = 0.7, d = buf(sr, len);
  noise(d, sr, { length: 0.5, amp: 1, seed: 31, k: 0.9, decay: 14 });
  tone(d, sr, { freq: (t) => 110 * Math.exp(-t * 3), length: 0.5, amp: 1.2, decay: 7, attack: 0.001 });
  return normalize(d, 0.75);
}

// ---------- The comic ----------
export function peel(sr) {
  const len = 0.35, d = buf(sr, len);
  noise(d, sr, { length: 0.3, amp: 1, seed: 41, k: 0.5, env: (t, f) => f * (1 - f) * 4 });
  return normalize(d, 0.35);
}
export function thwap(sr) {
  const len = 0.25, d = buf(sr, len);
  noise(d, sr, { length: 0.08, amp: 1, seed: 43, k: 0.8, decay: 40 });
  tone(d, sr, { freq: 160, length: 0.12, amp: 0.8, decay: 30 });
  return normalize(d, 0.45);
}
export function zwoop(sr) {
  const len = 0.8, d = buf(sr, len);
  tone(d, sr, { freq: (t) => 200 + 1400 * t * t, length: 0.75, amp: 0.8, attack: 0.02, release: 0.1, harmonics: [1, 0.3] });
  return normalize(d, 0.45);
}
export function page(sr) {
  const len = 0.6, d = buf(sr, len);
  noise(d, sr, { length: 0.55, amp: 1, seed: 51, k: 0.35, env: (t, f) => Math.sin(f * Math.PI) ** 2 });
  return normalize(d, 0.3);
}
export function elevator(sr) {
  const len = 2.4, d = buf(sr, len);
  tone(d, sr, { freq: (t) => 90 + 30 * t, length: 2.2, amp: 0.5, attack: 0.3, release: 0.4, harmonics: [1, 0.5, 0.3] });
  tone(d, sr, { freq: 1320, start: 2.1, length: 0.3, amp: 0.5, decay: 8 });
  return normalize(d, 0.45);
}
export function lever(sr) {
  const len = 0.3, d = buf(sr, len);
  noise(d, sr, { length: 0.06, amp: 1, seed: 61, k: 0.9, decay: 60 });
  tone(d, sr, { freq: 240, start: 0.04, length: 0.15, amp: 0.6, decay: 25 });
  return normalize(d, 0.45);
}
export function pfft(sr) {
  const len = 0.9, d = buf(sr, len);
  noise(d, sr, { length: 0.85, amp: 1, seed: 71, k: 0.4, env: (t, f) => (1 - f) * Math.min(1, t * 30) });
  tone(d, sr, { freq: (t) => 220 - 120 * t, length: 0.7, amp: 0.3, decay: 3, harmonics: [1, 0.5] });
  return normalize(d, 0.4);
}
export function whoosh(sr) {
  const len = 1.6, d = buf(sr, len);
  noise(d, sr, { length: 1.5, amp: 1, seed: 81, k: 0.08, env: (t, f) => Math.sin(f * Math.PI) ** 1.5 });
  return normalize(d, 0.55);
}
export function kapow(sr) {
  const len = 2.4, d = buf(sr, len), r = rng(91);
  noise(d, sr, { length: 1.4, amp: 1.4, seed: 92, k: 0.9, decay: 3 });
  tone(d, sr, { freq: (t) => 80 * Math.exp(-t * 1.2), length: 1.6, amp: 1.4, decay: 2.2, attack: 0.001 });
  for (let i = 0; i < 40; i++) tone(d, sr, { freq: 900 + r() * 2500, start: 0.4 + r() * 1.8, length: 0.04, amp: 0.25, decay: 50 });
  return normalize(d, 0.8);
}
export function cheer(sr) {
  const len = 3, d = buf(sr, len), r = rng(101);
  for (let i = 0; i < 160; i++) noise(d, sr, { start: r() * 2.6, length: 0.02, amp: 0.4 + r() * 0.5, seed: 110 + i, k: 0.8, decay: 150 });
  for (let i = 0; i < 5; i++) tone(d, sr, { freq: (t) => 500 + i * 60 + 300 * t, start: r() * 1.5, length: 0.6, amp: 0.25, attack: 0.05, release: 0.2, harmonics: [1, 0.5, 0.3], vibrato: 0.03 });
  return normalize(d, 0.5);
}

const SOUNDS = {
  'kp-city': city, 'kp-creak': creak, 'kp-ring': ring, 'kp-clang': clang, 'kp-meow': meow, 'kp-whirr': whirr, 'kp-boing': boing,
  'kp-splash': splash, 'kp-ow': ow, 'kp-pow': pow, 'kp-peel': peel, 'kp-thwap': thwap, 'kp-zwoop': zwoop, 'kp-page': page,
  'kp-elevator': elevator, 'kp-lever': lever, 'kp-pfft': pfft, 'kp-whoosh': whoosh, 'kp-kapow': kapow, 'kp-cheer': cheer,
};
export function registerSounds(audio) {
  for (const [name, generate] of Object.entries(SOUNDS)) audio.register(name, synth(generate));
}
