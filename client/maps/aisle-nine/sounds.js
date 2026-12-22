// Cleanup on Aisle Nine's sounds, all synthesized (no sound files): the freezers' hum, Duke's
// brushes (loops), the registers, the receipt printer, the speakers' ding, pallets rolling, cans
// (and a lot of cans), a sliding door, an oven, a bite, the rush jingle, the rocket ride, the crowd.
// registerSounds(audio) registers them as 'an-*'.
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


// ---------- Loops ----------
export function hum(sr) { const len = 6, d = buf(sr, len); for (const [f, a] of [[60, 0.5], [120, 0.3], [181, 0.1]]) tone(d, sr, { freq: f, length: len, amp: a, attack: 0.3, release: 0.3 }); noise(d, sr, { length: len, amp: 0.25, seed: 4, k: 0.04 }); return normalize(seamless(d, sr, 0.5), 0.16); }
export function whir(sr) { const len = 2, d = buf(sr, len); tone(d, sr, { freq: (t) => 150 + 6 * Math.sin(t * 9), length: len, amp: 0.4, attack: 0.1, release: 0.1, harmonics: [1, 0.4, 0.2] }); noise(d, sr, { length: len, amp: 0.5, seed: 6, k: 0.3, env: (t) => 0.6 + 0.4 * Math.sin(t * 38) }); return normalize(seamless(d, sr, 0.3), 0.25); }

// ---------- One-shots ----------
export function beep(sr) { const d = buf(sr, 0.22); tone(d, sr, { freq: 1050, length: 0.16, amp: 0.7, harmonics: [1, 0, 0.2] }); return normalize(d, 0.4); }
export function buzz(sr) { const d = buf(sr, 0.7); tone(d, sr, { freq: 130, length: 0.5, amp: 0.7, harmonics: [1, 0.7, 0.5, 0.4, 0.3] }); return normalize(d, 0.35); }
export function ding(sr) { const d = buf(sr, 1.6); tone(d, sr, { freq: 784, length: 1.1, amp: 0.5, decay: 2.6, harmonics: [1, 0.25] }); tone(d, sr, { freq: 988, start: 0.26, length: 1.2, amp: 0.5, decay: 2.6, harmonics: [1, 0.25] }); return normalize(d, 0.5); }
export function rush(sr) { const d = buf(sr, 2.2); for (let i = 0; i < 9; i++) tone(d, sr, { freq: 1568, start: i * 0.1, length: 0.35, amp: 0.4, decay: 11, harmonics: [1, 0.5, 0.25] }); [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(d, sr, { freq: f, start: 0.95 + i * 0.14, length: 0.22, amp: 0.45, decay: 6, harmonics: [1, 0.4, 0.2] })); return normalize(d, 0.5); }
export function printer(sr) { const d = buf(sr, 1.1), r = rng(12); for (let i = 0; i < 26; i++) noise(d, sr, { start: i * 0.034, length: 0.02, amp: 0.3 + r() * 0.5, seed: 50 + i, k: 0.7, decay: 90 }); noise(d, sr, { start: 0.92, length: 0.12, amp: 0.9, seed: 81, k: 0.8, decay: 26 }); return normalize(d, 0.4); }
export function tada(sr) { const d = buf(sr, 1.5); [523, 659, 784, 1047, 1319].forEach((f, i) => tone(d, sr, { freq: f, start: i * 0.08, length: 1.0, amp: 0.3, decay: 3, harmonics: [1, 0.3, 0.1] })); return normalize(d, 0.5); }
export function sad(sr) { const d = buf(sr, 1.5); [392, 370, 349, 330].forEach((f, i) => tone(d, sr, { freq: f, start: i * 0.27, length: i === 3 ? 0.6 : 0.25, amp: 0.4, decay: 2, harmonics: [1, 0.5, 0.3], vib: i === 3 ? 0.02 : 0 })); return normalize(d, 0.4); }
export function duke(sr) { const d = buf(sr, 0.7); tone(d, sr, { freq: (t) => 500 + t * 900, length: 0.18, amp: 0.4 }); tone(d, sr, { freq: (t) => 750 + t * 900, start: 0.24, length: 0.2, amp: 0.4 }); return normalize(d, 0.4); }
export function splat(sr) { const d = buf(sr, 0.5); noise(d, sr, { length: 0.4, amp: 1, seed: 17, k: 0.4, decay: 9 }); tone(d, sr, { freq: (t) => 420 - t * 700, length: 0.2, amp: 0.4, decay: 12 }); return normalize(d, 0.45); }
export function roll(sr) { const len = 0.9, d = buf(sr, len); noise(d, sr, { length: len, amp: 0.8, seed: 21, k: 0.07, env: (t) => Math.min(1, t * 9) * Math.max(0, 1 - t / len) }); tone(d, sr, { freq: 70, start: 0.55, length: 0.3, amp: 0.5, decay: 16 }); return normalize(d, 0.6); }
export function thud(sr) { const d = buf(sr, 0.3); tone(d, sr, { freq: 105, length: 0.25, amp: 0.8, decay: 18 }); noise(d, sr, { length: 0.04, amp: 0.4, seed: 23, k: 0.4, decay: 80 }); return normalize(d, 0.5); }
export function can(sr) { const d = buf(sr, 0.35); tone(d, sr, { freq: 1240, length: 0.22, amp: 0.3, decay: 26, harmonics: [1, 0.6, 0.4] }); tone(d, sr, { freq: 310, length: 0.12, amp: 0.5, decay: 32 }); noise(d, sr, { length: 0.02, amp: 0.5, seed: 27, k: 0.8, decay: 150 }); return normalize(d, 0.45); }
export function clatter(sr) { const len = 2.4, d = buf(sr, len), r = rng(31); for (let i = 0; i < 34; i++) { const s = r() ** 1.6 * 1.9, f = 800 + r() * 900; tone(d, sr, { freq: f, start: s, length: 0.2, amp: 0.3 * (1 - s / 2.4), decay: 24, harmonics: [1, 0.6, 0.4] }); tone(d, sr, { freq: 220 + r() * 160, start: s, length: 0.1, amp: 0.35 * (1 - s / 2.4), decay: 30 }); } return normalize(d, 0.65); }
export function slide(sr) { const len = 0.8, d = buf(sr, len); noise(d, sr, { length: len, amp: 0.7, seed: 33, k: 0.18, env: (t) => Math.sin(Math.min(1, t / len) * Math.PI) }); tone(d, sr, { freq: 160, start: 0.62, length: 0.15, amp: 0.5, decay: 25 }); return normalize(d, 0.4); }
export function oven(sr) { const d = buf(sr, 0.9); tone(d, sr, { freq: (t) => 420 + 60 * Math.sin(t * 22), length: 0.25, amp: 0.12, decay: 6 }); noise(d, sr, { start: 0.5, length: 0.06, amp: 1, seed: 35, k: 0.4, decay: 60 }); tone(d, sr, { freq: 120, start: 0.5, length: 0.3, amp: 0.7, decay: 15 }); return normalize(d, 0.5); }
export function munch(sr) { const d = buf(sr, 0.9), r = rng(37); for (let k = 0; k < 3; k++) for (let i = 0; i < 7; i++) noise(d, sr, { start: k * 0.26 + r() * 0.09, length: 0.025, amp: 0.6 * r() + 0.3, seed: 90 + k * 9 + i, k: 0.5, decay: 100 }); return normalize(d, 0.45); }
export function page(sr) { const d = buf(sr, 0.35); noise(d, sr, { length: 0.3, amp: 1, seed: 29, k: 0.7, env: (t) => Math.sin(Math.min(1, t / 0.3) * Math.PI) * (0.6 + 0.4 * Math.sin(t * 90)) }); return normalize(d, 0.35); }
export function rocket(sr) { const n = [523, 659, 784, 659, 523, 659, 784, 1047, 988, 784, 659, 587, 523], len = n.length * 0.26 + 0.6, d = buf(sr, len); n.forEach((f, i) => tone(d, sr, { freq: f, start: i * 0.26, length: 0.3, amp: 0.4, decay: 5, harmonics: [1, 0, 0.3, 0, 0.1] })); return normalize(d, 0.35); }
export function gumball(sr) { const d = buf(sr, 1.1); for (let i = 0; i < 6; i++) noise(d, sr, { start: i * 0.07, length: 0.02, amp: 0.6, seed: 110 + i, k: 0.8, decay: 150 }); [0.55, 0.72, 0.82, 0.88].forEach((s, i) => tone(d, sr, { freq: 700 + i * 60, start: s, length: 0.08, amp: 0.5 - i * 0.1, decay: 45 })); return normalize(d, 0.45); }
export function cheer(sr) { const len = 3, d = buf(sr, len), r = rng(19); for (let i = 0; i < 26; i++) { const s = r() * 0.6, f = 260 + r() * 340; tone(d, sr, { freq: (t) => f * (1 + 0.22 * Math.sin(t * (7 + (i % 5)))), start: s, length: 1.6 + r() * 0.7, amp: 0.07, attack: 0.1, release: 0.5, harmonics: [1, 0.5, 0.3] }); } noise(d, sr, { length: len, amp: 0.35, seed: 20, k: 0.6, env: (t) => Math.min(1, t * 4) * Math.max(0, 1 - t / len) }); return normalize(d, 0.5); }

const SOUNDS = { hum, whir, beep, buzz, ding, rush, printer, tada, sad, duke, splat, roll, thud, can, clatter, slide, oven, munch, page, rocket, gumball, cheer };
export function registerSounds(audio) { for (const [name, generate] of Object.entries(SOUNDS)) audio.register(`an-${name}`, synth(generate)); }
