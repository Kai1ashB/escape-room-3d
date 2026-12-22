// Sixteen Sunrises' sounds, all synthesized (no sound files): the station's hum (a loop), breakers, puffs
// of the thrusters, crates gliding and bumping, the bean, clips on the wire, the party line's tones,
// the arm's motors, the airlock, and a slow tune for the sunrise. Registered as 'ss-*'.
import { rng, synth } from '../../audio-synth.js';

const TAU = Math.PI * 2;
const buf = (sr, s) => new Float32Array(Math.max(1, Math.round(sr * s)));
function normalize(d, peak) {
  let max = 0;
  for (let i = 0; i < d.length; i++) max = Math.max(max, Math.abs(d[i]));
  if (max > 0) for (let i = 0; i < d.length; i++) d[i] *= peak / max;
  return d;
}
function tone(d, sr, { freq, start = 0, length, amp = 1, decay = 0, attack = 0.004, release = 0.02, harmonics = [1], vib = 0 }) {
  const s0 = Math.round(start * sr), n = Math.round(length * sr);
  let ph = 0;
  for (let j = 0; j < n; j++) {
    const t = j / sr;
    const f = (typeof freq === 'function' ? freq(t) : freq) * (1 + vib * Math.sin(TAU * 5.5 * t));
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
function seamless(d, sr, fade = 0.3) {
  const n = Math.round(fade * sr);
  for (let j = 0; j < n; j++) { const a = j / n; d[j] = d[j] * a + d[d.length - n + j] * (1 - a); }
  return d.subarray(0, d.length - n);
}

// a plucked string, for the good news
const pluck = (d, sr, freq, start, amp = 0.4, length = 1.1) => tone(d, sr, { freq, start, length, amp, decay: 4.2, attack: 0.002, harmonics: [1, 0.55, 0.32, 0.2, 0.1] });

// ---------- Loops ----------
export function hum(sr) { const d = buf(sr, 6); for (const [f, a] of [[58, 0.5], [87, 0.25], [116.5, 0.16], [174, 0.06]]) for (let i = 0; i < d.length; i++) d[i] += a * Math.sin((TAU * Math.round(f * 6) * i) / d.length) * (1 + 0.15 * Math.sin((TAU * 2 * i) / d.length)); return normalize(d, 0.16); }
export function click(sr) { const d = buf(sr, 0.09); tone(d, sr, { freq: 900, length: 0.05, decay: 70 }); noise(d, sr, { length: 0.04, amp: 0.6, decay: 80, seed: 3, k: 0.6 }); return normalize(d, 0.5); }
export function wake(sr) { const d = buf(sr, 1.0); tone(d, sr, { freq: (t) => 170 + 330 * Math.min(1, t * 2), length: 0.95, amp: 0.6, decay: 2.2, harmonics: [1, 0.3, 0.15] }); [523, 659].forEach((f, i) => tone(d, sr, { freq: f, start: 0.25 + i * 0.13, length: 0.5, amp: 0.4, decay: 6 })); return normalize(d, 0.45); }
export function nap(sr) { const d = buf(sr, 1.0); tone(d, sr, { freq: (t) => 480 - 330 * Math.min(1, t * 1.3), length: 0.95, amp: 0.6, decay: 2.4, harmonics: [1, 0.3] }); return normalize(d, 0.4); }
export function puff(sr) { const d = buf(sr, 2.6); noise(d, sr, { length: 2.4, amp: 1, seed: 11, k: 0.35, env: (t) => Math.min(1, t / 0.08) * Math.exp(-t * 1.5) }); tone(d, sr, { freq: 48, length: 2, amp: 0.4, decay: 1.4 }); return normalize(d, 0.6); }
export function glide(sr) { const d = buf(sr, 0.9); noise(d, sr, { length: 0.6, amp: 0.5, seed: 5, k: 0.12, env: (t) => Math.sin(Math.min(1, t / 0.6) * Math.PI) }); tone(d, sr, { freq: 92, start: 0.55, length: 0.3, amp: 0.9, decay: 14, harmonics: [1, 0.5, 0.2] }); return normalize(d, 0.55); }
export function card(sr) { const d = buf(sr, 0.18); noise(d, sr, { length: 0.14, amp: 1, decay: 32, seed: 7, k: 0.5 }); return normalize(d, 0.4); }
export function grow(sr) { const d = buf(sr, 0.7); [392, 440, 523].forEach((f, i) => tone(d, sr, { freq: (t) => f * (1 + 0.04 * t), start: i * 0.09, length: 0.4, amp: 0.5, decay: 8 })); return normalize(d, 0.4); }
export function sulk(sr) { const d = buf(sr, 0.9); tone(d, sr, { freq: (t) => 330 - 170 * t, length: 0.8, amp: 0.7, decay: 3, harmonics: [1, 0.4], vib: 0.02 }); return normalize(d, 0.42); }
export function clip(sr) { const d = buf(sr, 0.35); for (const s of [0, 0.07]) { tone(d, sr, { freq: 1500 - s * 4000, start: s, length: 0.12, amp: 0.6, decay: 40, harmonics: [1, 0.6, 0.3] }); } return normalize(d, 0.5); }
export function word(sr) { const d = buf(sr, 0.5); tone(d, sr, { freq: (t) => 260 + 40 * Math.sin(t * 34), length: 0.42, amp: 0.7, decay: 3, attack: 0.03, harmonics: [1, 0.7, 0.4, 0.25] }); return normalize(d, 0.4); }
export function hiss(sr) { const d = buf(sr, 0.8); noise(d, sr, { length: 0.75, amp: 0.8, seed: 21, k: 0.7, env: (t) => Math.min(1, t / 0.05) * Math.min(1, (0.75 - t) / 0.2) }); return normalize(d, 0.22); }
export function ring(sr) { const d = buf(sr, 1.6); for (const s of [0, 0.8]) for (const f of [660, 830]) tone(d, sr, { freq: f, start: s, length: 0.5, amp: 0.5, decay: 3, vib: 0.01 }); return normalize(d, 0.4); }
export function motor(sr) { const d = buf(sr, 0.7); tone(d, sr, { freq: (t) => 120 + 60 * Math.sin(Math.min(1, t / 0.7) * Math.PI), length: 0.66, amp: 0.5, attack: 0.05, release: 0.15, harmonics: [1, 0.5, 0.4, 0.2] }); return normalize(d, 0.3); }
export function clunk(sr) { const d = buf(sr, 1.8); tone(d, sr, { freq: 62, length: 0.8, amp: 1, decay: 6, harmonics: [1, 0.6, 0.4, 0.2] }); noise(d, sr, { length: 0.1, amp: 0.8, decay: 40, seed: 8, k: 0.4 }); noise(d, sr, { start: 0.3, length: 1.4, amp: 0.25, seed: 9, k: 0.6, env: (t) => Math.sin(Math.min(1, t / 1.4) * Math.PI) }); return normalize(d, 0.7); }
export function lock(sr) { const d = buf(sr, 2.5); noise(d, sr, { length: 2.2, amp: 0.8, seed: 13, k: 0.5, env: (t) => Math.min(1, t / 0.2) * Math.exp(-t * 0.9) }); tone(d, sr, { freq: 80, start: 2.15, length: 0.3, amp: 0.8, decay: 12, harmonics: [1, 0.5] }); return normalize(d, 0.42); }
export function boing(sr) { const d = buf(sr, 0.5); tone(d, sr, { freq: (t) => 300 + 160 * Math.sin(t * 40) * Math.exp(-t * 8), length: 0.45, amp: 0.7, decay: 7 }); return normalize(d, 0.45); }
export function page(sr) { const d = buf(sr, 0.35); noise(d, sr, { length: 0.3, amp: 1, seed: 29, k: 0.7, env: (t) => Math.sin(Math.min(1, t / 0.3) * Math.PI) * (0.6 + 0.4 * Math.sin(t * 90)) }); return normalize(d, 0.32); }
export function no(sr) { const d = buf(sr, 0.45); tone(d, sr, { freq: 220, length: 0.16, amp: 0.6, decay: 10, harmonics: [1, 0.3] }); tone(d, sr, { freq: 175, start: 0.17, length: 0.24, amp: 0.6, decay: 9, harmonics: [1, 0.3] }); return normalize(d, 0.4); }
const bell = (d, sr, f, s, a = 0.4, dec = 2.2) => { tone(d, sr, { freq: f, start: s, length: 3 / dec, amp: a, decay: dec * 1.4, attack: 0.02, harmonics: [1, 0.25, 0.08] }); };
export function good(sr) { const d = buf(sr, 2.2); [440, 554, 659, 880].forEach((f, i) => bell(d, sr, f, i * 0.14)); return normalize(d, 0.45); }
export function radio(sr) { const d = buf(sr, 0.6); noise(d, sr, { length: 0.5, amp: 0.7, seed: 17, k: 0.6, env: (t) => Math.exp(-t * 7) }); tone(d, sr, { freq: 1200, start: 0.05, length: 0.08, amp: 0.4 }); tone(d, sr, { freq: 1600, start: 0.16, length: 0.08, amp: 0.4 }); return normalize(d, 0.3); }
export function sunrise(sr) { const d = buf(sr, 16); for (const [f, s, l] of [[110, 0, 15], [165, 0.5, 14], [220, 2, 13], [277, 4, 11], [330, 6, 9.5], [440, 8, 7.5]]) tone(d, sr, { freq: f, start: s, length: l, amp: 0.16, attack: 2.2, release: 3, harmonics: [1, 0.35, 0.12], vib: 0.002 }); [[440, 1], [554, 2], [659, 3], [880, 4.4], [831, 5.4], [659, 6.4], [740, 7.6], [880, 8.8], [1109, 10]].forEach(([f, s]) => bell(d, sr, f, s, 0.3, 0.9)); return normalize(d, 0.5); }

const SOUNDS = { hum, click, wake, nap, puff, glide, card, grow, sulk, clip, word, hiss, ring, motor, clunk, lock, boing, page, no, good, radio, sunrise };
export function registerSounds(audio) { for (const [name, generate] of Object.entries(SOUNDS)) audio.register(`ss-${name}`, synth(generate)); }
