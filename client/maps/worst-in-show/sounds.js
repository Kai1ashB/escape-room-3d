// Worst in Show's sounds, all synthesized (no sound files): wind over a hall with no roof, a tin can on a
// string, a very big zipper, a knitting machine, six presents worth shaking, and a tune for the runway. 'ws-*'.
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


const pluck = (d, sr, freq, start, amp = 0.4, length = 1.1) => tone(d, sr, { freq, start, length, amp, decay: 4.2, attack: 0.002, harmonics: [1, 0.55, 0.32, 0.2, 0.1] });
const thock = (d, sr, f, start, amp = 1) => { tone(d, sr, { freq: f, start, length: 0.16, amp, decay: 34, harmonics: [1, 0.45, 0.3, 0.12] }); noise(d, sr, { start, length: 0.03, amp: amp * 0.6, decay: 90, seed: 3, k: 0.5 }); };

// ---------- Loops ----------
export function wind(sr) { const d = buf(sr, 12.4); noise(d, sr, { length: 12.4, amp: 0.8, seed: 12, k: 0.03, env: (t) => 0.55 + 0.45 * Math.sin(t * 0.9) * Math.sin(t * 0.37 + 1) }); return normalize(seamless(d, sr), 0.3); }
export function hum(sr) { const d = buf(sr, 2.3); for (let i = 0; i < 16; i++) thock(d, sr, i % 2 ? 420 : 340, i * 0.14, 0.4); return normalize(d, 0.24); }

// ---------- Once ----------
export function click(sr) { const d = buf(sr, 0.2); thock(d, sr, 620, 0, 0.7); return normalize(d, 0.42); }
export function page(sr) { const d = buf(sr, 0.35); noise(d, sr, { length: 0.3, amp: 1, seed: 29, k: 0.7, env: (t) => Math.sin(Math.min(1, t / 0.3) * Math.PI) }); return normalize(d, 0.32); }
export function no(sr) { const d = buf(sr, 0.6); tone(d, sr, { freq: (t) => 230 - 90 * t, length: 0.45, amp: 0.6, attack: 0.02, harmonics: [1, 0.5, 0.35, 0.2] }); return normalize(d, 0.38); }
export function good(sr) { const d = buf(sr, 2); [349, 440, 523, 698, 880].forEach((f, i) => pluck(d, sr, f, i * 0.1)); return normalize(d, 0.46); }
export function can(sr) { const d = buf(sr, 0.9), r = rng(7); for (let i = 0; i < 9; i++) tone(d, sr, { freq: 1050 + r() * 260, start: i * 0.05, length: 0.12, amp: 0.4, decay: 24, harmonics: [1, 0.5, 0.6, 0.3] }); return normalize(d, 0.32); }
export function zip(sr) { const d = buf(sr, 1.8); for (let t = 0, i = 0; t < 1.5; i++) { thock(d, sr, 520 + i * 9, t, 0.6); t += 0.034 - Math.min(0.018, i * 0.0004); } noise(d, sr, { length: 1.6, amp: 0.3, seed: 5, k: 0.6, env: (t) => Math.min(1, t * 3) * Math.max(0, 1 - t / 1.6) }); return normalize(d, 0.5); }
export function crank(sr) { const d = buf(sr, 0.5); for (let i = 0; i < 6; i++) thock(d, sr, 380 + (i % 2) * 90, i * 0.05, 0.6); return normalize(d, 0.4); }
export function soft(sr) { const d = buf(sr, 0.3); noise(d, sr, { length: 0.25, amp: 1, seed: 14, k: 0.18, env: (t) => Math.sin(Math.min(1, t / 0.25) * Math.PI) }); return normalize(d, 0.36); }
export function twang(sr) { const d = buf(sr, 1.1); tone(d, sr, { freq: (t) => 190 + 60 * Math.sin(t * 60) * Math.exp(-t * 5), length: 1, amp: 0.7, decay: 4, harmonics: [1, 0.7, 0.4, 0.3] }); return normalize(d, 0.42); }
export function wash(sr) { const d = buf(sr, 3); noise(d, sr, { length: 2.9, amp: 1, seed: 22, k: 0.2, env: (t) => Math.min(1, t * 4) * Math.max(0, 1 - t / 2.9) * (0.55 + 0.45 * Math.sin(t * 15)) }); tone(d, sr, { freq: (t) => 70 + 12 * Math.sin(t * 15), length: 2.7, amp: 0.3, attack: 0.2, release: 0.5, harmonics: [1, 0.5, 0.3] }); return normalize(d, 0.42); }
export function gurgle(sr) { const d = buf(sr, 1.9), r = rng(4); for (let i = 0; i < 22; i++) { const f = 180 + r() * 260; tone(d, sr, { freq: (t) => f * (1 + 3 * t), start: i * 0.08, length: 0.1, amp: 0.5, attack: 0.01, decay: 10 }); } return normalize(d, 0.4); }
export function lit(sr) { const d = buf(sr, 0.8); tone(d, sr, { freq: 880, length: 0.7, amp: 0.5, decay: 5, harmonics: [1, 0.3, 0.2] }); tone(d, sr, { freq: 1320, start: 0.08, length: 0.6, amp: 0.3, decay: 5 }); return normalize(d, 0.34); }
export function dark(sr) { const d = buf(sr, 0.4); tone(d, sr, { freq: 110, length: 0.3, amp: 0.6, harmonics: [1, 0.8, 0.7, 0.5, 0.4] }); return normalize(d, 0.26); }
export function lift(sr) { const d = buf(sr, 0.4); tone(d, sr, { freq: (t) => 190 + 320 * t, length: 0.3, amp: 0.5, attack: 0.03, harmonics: [1, 0.4] }); return normalize(d, 0.32); }
export function clack(sr) { const d = buf(sr, 3.2), r = rng(6); for (let i = 0; i < 44; i++) thock(d, sr, 300 + r() * 260, i * 0.066, 0.6); tone(d, sr, { freq: 1568, start: 2.95, length: 0.24, amp: 0.4, decay: 9 }); return normalize(d, 0.46); }
export function ticks(sr) { const d = buf(sr, 1.6); for (let i = 0; i < 5; i++) thock(d, sr, i % 2 ? 1500 : 1900, i * 0.28, 0.8); return normalize(d, 0.42); }
export function jingles(sr) { const d = buf(sr, 1), r = rng(5); for (let i = 0; i < 26; i++) tone(d, sr, { freq: 3600 + r() * 2600, start: (i % 3) * 0.24 + r() * 0.05, length: 0.16, amp: 0.3, decay: 22 }); return normalize(d, 0.36); }
export function sloshes(sr) { const d = buf(sr, 1.4); for (const s of [0, 0.5]) { noise(d, sr, { start: s, length: 0.45, amp: 1, seed: 31 + s * 2, k: 0.14, env: (t) => Math.sin(Math.min(1, t / 0.45) * Math.PI) }); tone(d, sr, { freq: (t) => 260 + 500 * t, start: s + 0.2, length: 0.14, amp: 0.2, decay: 12 }); } return normalize(d, 0.46); }
export function squeaks(sr) { const d = buf(sr, 0.8); for (const s of [0, 0.34]) tone(d, sr, { freq: (t) => 900 + 900 * Math.sin(Math.min(1, t / 0.2) * Math.PI), start: s, length: 0.24, amp: 0.6, attack: 0.02, release: 0.05, harmonics: [1, 0.5, 0.3] }); return normalize(d, 0.36); }
export function thuds(sr) { const d = buf(sr, 1.1); noise(d, sr, { length: 0.6, amp: 0.7, seed: 8, k: 0.05, env: (t) => Math.min(1, t * 3) }); tone(d, sr, { freq: (t) => 95 - 40 * t, start: 0.6, length: 0.4, amp: 1, decay: 9, harmonics: [1, 0.5, 0.2] }); return normalize(d, 0.62); }
export function rattles(sr) { const d = buf(sr, 1), r = rng(15); for (let i = 0; i < 60; i++) thock(d, sr, 700 + r() * 1300, r() * 0.8, 0.3); return normalize(d, 0.4); }
export function toy(sr) { const d = buf(sr, 0.9); tone(d, sr, { freq: (t) => 420 + 130 * Math.sin(t * 9), length: 0.7, amp: 0.5, attack: 0.05, release: 0.2, harmonics: [1, 0.35, 0.2], vib: 0.02 }); return normalize(d, 0.34); }
export function drums(sr) { const d = buf(sr, 1.5); for (let i = 0; i < 24; i++) noise(d, sr, { start: i * 0.05, length: 0.05, amp: 0.3 + i * 0.03, decay: 40, seed: i + 2, k: 0.5 }); tone(d, sr, { freq: 98, start: 1.2, length: 0.25, amp: 0.7, decay: 10 }); return normalize(d, 0.4); }
export function clap(sr) { const d = buf(sr, 4.5), r = rng(33); for (let i = 0; i < 420; i++) { const s = r() * 4.2; noise(d, sr, { start: s, length: 0.025, amp: 0.7 * Math.min(1, s * 4) * Math.max(0.1, 1 - s / 4.4), decay: 90, seed: i + 9, k: 0.55 }); } return normalize(d, 0.42); }
export function finale(sr) { const d = buf(sr, 12.5); const T = [[523, 0], [659, 0.3], [784, 0.6], [659, 0.9], [698, 1.2], [880, 1.5], [784, 1.8], [587, 2.4], [698, 2.7], [880, 3], [698, 3.3], [784, 3.6], [988, 3.9], [880, 4.2], [523, 4.8], [659, 5.1], [784, 5.4], [1047, 5.7], [988, 6.3], [880, 6.6], [784, 6.9], [698, 7.2], [880, 7.8], [784, 8.1], [659, 8.4], [587, 8.7], [523, 9.3], [784, 9.6], [1047, 9.9]]; for (const [f, s] of T) pluck(d, sr, f, s, 0.45, 1); for (let i = 0; i < 34; i++) { const b = [131, 175, 196, 131][Math.floor(i / 8) % 4]; tone(d, sr, { freq: i % 2 ? b * 2 : b, start: i * 0.3, length: 0.24, amp: 0.3, decay: 6, harmonics: [1, 0.6, 0.35, 0.2] }); } return normalize(d, 0.5); }

const SOUNDS = { wind, hum, click, page, no, good, can, zip, crank, soft, twang, wash, gurgle, lit, dark, lift, clack, ticks, jingles, sloshes, squeaks, thuds, rattles, toy, drums, clap, finale };
export function registerSounds(audio) { for (const [name, generate] of Object.entries(SOUNDS)) audio.register(`ws-${name}`, synth(generate)); }
