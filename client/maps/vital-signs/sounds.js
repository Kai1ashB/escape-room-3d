// Vital Signs' sounds, all synthesized (no sound files): the wing's soft fluorescent hum, the fog
// outside (a far foghorn now and then), the Nightingale's tape reels and teletype, the pneumatic
// tube's whoosh and thunk, the intercom's buzz, a phone bell, the heartbeat (a pulse under your
// fingers and a thump in the stethoscope), Harold's big LUB and DUB, the bulb's squeeze and the
// cuff's hiss, the X-ray's buzz, the processor, the keypunch, a door lock, a cheerful chime, and a
// very healthy newborn's first cry.
// registerSounds(audio) registers them under 'vs-*' names.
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

// ---------- Loops ----------
// The wing at night: a soft fluorescent hum and the air vents
export function ward(sr) {
  const len = 6, d = buf(sr, len);
  tone(d, sr, { freq: 120, length: len, amp: 0.05, attack: 0.01, release: 0.01, harmonics: [1, 0.3] });
  noise(d, sr, { length: len, amp: 0.5, seed: 3, k: 0.02, env: () => 1 });
  return normalize(d, 0.12);
}
// The Nightingale's tape reels turning and its relays ticking
export function reels(sr) {
  const len = 4, d = buf(sr, len), r = rng(5);
  tone(d, sr, { freq: 55, length: len, amp: 0.3, attack: 0.01, release: 0.01, harmonics: [1, 0.4] });
  for (let i = 0; i < 14; i++) noise(d, sr, { start: r() * len, length: 0.02, amp: 0.6, seed: 10 + i, k: 0.8, decay: 200 });
  return normalize(d, 0.2);
}
// The fog: a far foghorn, once, inside a long hush
export function fog(sr) {
  const len = 24, d = buf(sr, len);
  noise(d, sr, { length: len, amp: 0.4, seed: 8, k: 0.005, env: () => 1 });
  tone(d, sr, { freq: 98, start: 9, length: 3.2, amp: 0.35, attack: 0.5, release: 1.2, harmonics: [1, 0.6, 0.3] });
  return normalize(d, 0.12);
}

// ---------- One-shots ----------
// The teletype: a burst of hammering keys and a carriage bell
export function teletype(sr) {
  const len = 1.8, d = buf(sr, len), r = rng(21);
  for (let i = 0; i < 26; i++) noise(d, sr, { start: i * 0.055 + r() * 0.01, length: 0.03, amp: 0.8, seed: 30 + i, k: 0.7, decay: 120 });
  tone(d, sr, { freq: 2100, start: 1.55, length: 0.25, amp: 0.25, decay: 14, harmonics: [1, 0.3] });
  return normalize(d, 0.6);
}
// The pneumatic tube: a rushing whoosh, then the capsule's thunk in the basket
export function tube(sr) {
  const len = 1.6, d = buf(sr, len);
  noise(d, sr, { length: 1.2, amp: 0.8, seed: 41, k: 0.15, env: (t) => Math.sin(Math.PI * Math.min(1, t / 1.2)) ** 2 });
  tone(d, sr, { freq: (t) => 140 - 60 * t, start: 1.2, length: 0.3, amp: 0.9, decay: 18 });
  noise(d, sr, { start: 1.2, length: 0.08, amp: 0.6, seed: 42, k: 0.6, decay: 60 });
  return normalize(d, 0.6);
}
// The intercom's buzz
export function buzz(sr) {
  const len = 0.45, d = buf(sr, len);
  tone(d, sr, { freq: 220, length: len, amp: 0.6, harmonics: [1, 0.8, 0.6, 0.4, 0.3, 0.2] });
  return normalize(d, 0.35);
}
// A desk phone's bell: two short rings
export function phone(sr) {
  const len = 2.4, d = buf(sr, len);
  for (const s of [0, 0.5]) for (let i = 0; i < 16; i++) tone(d, sr, { freq: 1450 + (i % 2) * 60, start: s + i * 0.025, length: 0.05, amp: 0.4, decay: 30, harmonics: [1, 0.4] });
  return normalize(d, 0.4);
}
// A heartbeat: a soft double thump (for a pulse under your fingers, or the stethoscope)
export function thump(sr) {
  const len = 0.4, d = buf(sr, len);
  tone(d, sr, { freq: (t) => 70 - 30 * t, length: 0.12, amp: 1, decay: 22 });
  tone(d, sr, { freq: (t) => 85 - 30 * t, start: 0.16, length: 0.1, amp: 0.6, decay: 26 });
  return normalize(d, 0.7);
}
// Korotkoff's tap through the stethoscope: a sharper single knock
export function tap(sr) {
  const len = 0.16, d = buf(sr, len);
  tone(d, sr, { freq: (t) => 120 - 60 * t, length: 0.1, amp: 1, decay: 30 });
  noise(d, sr, { length: 0.03, amp: 0.4, seed: 51, k: 0.5, decay: 90 });
  return normalize(d, 0.75);
}
// Harold's LUB (a big low thud) and DUB (a shorter, higher one)
export function lub(sr) {
  const len = 0.7, d = buf(sr, len);
  tone(d, sr, { freq: (t) => 52 - 18 * t, length: 0.5, amp: 1, decay: 7, harmonics: [1, 0.5, 0.2] });
  noise(d, sr, { length: 0.1, amp: 0.3, seed: 61, k: 0.1, decay: 30 });
  return normalize(d, 0.9);
}
export function dub(sr) {
  const len = 0.5, d = buf(sr, len);
  tone(d, sr, { freq: (t) => 78 - 20 * t, length: 0.32, amp: 1, decay: 12, harmonics: [1, 0.4] });
  return normalize(d, 0.75);
}
// The rubber bulb squeezed, and the valve's hiss
export function squeeze(sr) {
  const len = 0.35, d = buf(sr, len);
  noise(d, sr, { length: 0.3, amp: 0.7, seed: 71, k: 0.25, env: (t) => Math.sin(Math.PI * Math.min(1, t / 0.3)) });
  tone(d, sr, { freq: 180, length: 0.08, amp: 0.3, decay: 40 });
  return normalize(d, 0.4);
}
export function hiss(sr) {
  const len = 1.2, d = buf(sr, len);
  noise(d, sr, { length: len, amp: 0.6, seed: 72, k: 0.9, env: (t) => Math.exp(-t * 2) });
  return normalize(d, 0.2);
}
// The X-ray: a warning beep, then a short electric buzz
export function xray(sr) {
  const len = 1.6, d = buf(sr, len);
  tone(d, sr, { freq: 880, length: 0.3, amp: 0.5, harmonics: [1, 0.2] });
  tone(d, sr, { freq: 120, start: 0.7, length: 0.6, amp: 0.6, attack: 0.02, release: 0.05, harmonics: [1, 0.9, 0.7, 0.5, 0.4, 0.3, 0.2] });
  return normalize(d, 0.5);
}
// The film processor: rollers whirring, then the film dropping out
export function processor(sr) {
  const len = 2, d = buf(sr, len);
  tone(d, sr, { freq: 90, length: 1.6, amp: 0.3, attack: 0.2, release: 0.3, harmonics: [1, 0.5, 0.3] });
  noise(d, sr, { start: 1.6, length: 0.25, amp: 0.6, seed: 81, k: 0.4, decay: 18 });
  return normalize(d, 0.4);
}
// The keypunch: a sharp chunk
export function punch(sr) {
  const len = 0.12, d = buf(sr, len);
  noise(d, sr, { length: 0.06, amp: 1, seed: 91, k: 0.8, decay: 70 });
  tone(d, sr, { freq: 300, length: 0.05, amp: 0.4, decay: 60 });
  return normalize(d, 0.55);
}
// A card fed into the reader: a fast riffle
export function reader(sr) {
  const len = 0.9, d = buf(sr, len);
  for (let i = 0; i < 18; i++) noise(d, sr, { start: i * 0.04, length: 0.025, amp: 0.7, seed: 100 + i, k: 0.6, decay: 120 });
  return normalize(d, 0.45);
}
// A lock giving way (a door, the pharmacy, the delivery room)
export function lock(sr) {
  const len = 0.6, d = buf(sr, len);
  noise(d, sr, { length: 0.05, amp: 0.8, seed: 111, k: 0.6, decay: 80 });
  noise(d, sr, { start: 0.18, length: 0.08, amp: 1, seed: 112, k: 0.5, decay: 50 });
  tone(d, sr, { freq: 160, start: 0.18, length: 0.25, amp: 0.4, decay: 18 });
  return normalize(d, 0.55);
}
// A cheerful three-note chime (a step done right)
export function chime(sr) {
  const len = 1.3, d = buf(sr, len);
  [784, 988, 1175].forEach((f, i) => tone(d, sr, { freq: f, start: i * 0.13, length: 0.8, amp: 0.4, decay: 4, harmonics: [1, 0.3, 0.1] }));
  return normalize(d, 0.4);
}
// A gentle low "nope" (something not quite right)
export function nope(sr) {
  const len = 0.5, d = buf(sr, len);
  tone(d, sr, { freq: 330, length: 0.18, amp: 0.5, decay: 8, harmonics: [1, 0.4] });
  tone(d, sr, { freq: 262, start: 0.18, length: 0.28, amp: 0.5, decay: 8, harmonics: [1, 0.4] });
  return normalize(d, 0.35);
}
// Paper (the guide, the order, a chart)
export function paper(sr) {
  const len = 0.4, d = buf(sr, len);
  noise(d, sr, { length: len, amp: 0.8, seed: 121, k: 0.6, env: (t) => Math.sin(Math.PI * t / 0.4) * (0.6 + 0.4 * Math.sin(t * 60)) });
  return normalize(d, 0.3);
}
// A squeaky toy
export function squeak(sr) {
  const len = 0.35, d = buf(sr, len);
  tone(d, sr, { freq: (t) => 1400 + 900 * Math.sin(t * 18), length: len, amp: 0.6, attack: 0.01, harmonics: [1, 0.5, 0.2] });
  return normalize(d, 0.35);
}
// The newborn's first cry: three wavering wails, loud and healthy
export function cry(sr) {
  const len = 3.4, d = buf(sr, len);
  for (const [s, l] of [[0, 0.9], [1.1, 1.0], [2.3, 0.95]]) {
    tone(d, sr, { freq: (t) => 420 + 90 * Math.sin(t * 3.2) - 40 * t, start: s, length: l, amp: 0.7, attack: 0.05, release: 0.15, harmonics: [1, 0.7, 0.5, 0.3, 0.2], vibrato: 0.03 });
  }
  return normalize(d, 0.55);
}
// Applause from the corridor (a small, happy crowd)
export function cheer(sr) {
  const len = 3, d = buf(sr, len), r = rng(131);
  for (let i = 0; i < 160; i++) noise(d, sr, { start: r() * 2.6, length: 0.02, amp: 0.4 + r() * 0.5, seed: 140 + i, k: 0.8, decay: 150 });
  return normalize(d, 0.45);
}

const SOUNDS = {
  'vs-ward': ward, 'vs-reels': reels, 'vs-fog': fog, 'vs-teletype': teletype, 'vs-tube': tube, 'vs-buzz': buzz, 'vs-phone': phone,
  'vs-thump': thump, 'vs-tap': tap, 'vs-lub': lub, 'vs-dub': dub, 'vs-squeeze': squeeze, 'vs-hiss': hiss, 'vs-xray': xray,
  'vs-processor': processor, 'vs-punch': punch, 'vs-reader': reader, 'vs-lock': lock, 'vs-chime': chime, 'vs-nope': nope,
  'vs-paper': paper, 'vs-squeak': squeak, 'vs-cry': cry, 'vs-cheer': cheer,
};
export function registerSounds(audio) {
  for (const [name, generate] of Object.entries(SOUNDS)) audio.register(name, synth(generate));
}
