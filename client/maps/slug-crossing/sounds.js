// Slug Crossing's sounds, all synthesized (no sound files): the creek and the woods (loops), wooden arms
// clicking round, planks, paper, ropes, a bell, a very contented slug, and a tune for the bus. 'sc-*'.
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
export function creek(sr) { const d = buf(sr, 7.3), r = rng(6); noise(d, sr, { length: 7.3, amp: 0.55, seed: 2, k: 0.22, env: (t) => 0.8 + 0.2 * Math.sin(t * 2.1) }); for (let i = 0; i < 150; i++) { const f = 380 + r() * 900, s = r() * 7.1; tone(d, sr, { freq: (t) => f * (1 + t * 3), start: s, length: 0.05 + r() * 0.06, amp: 0.05 + r() * 0.09, attack: 0.01, decay: 20 }); } return normalize(seamless(d, sr), 0.4); }
export function woods(sr) { const d = buf(sr, 16.4), r = rng(14); noise(d, sr, { length: 16.4, amp: 0.4, seed: 8, k: 0.045, env: (t) => 0.6 + 0.4 * Math.sin(t * 0.77) }); for (let i = 0; i < 9; i++) { const s = 0.6 + i * 1.7 + r() * 0.7, f = 2300 + r() * 1300, n = 2 + Math.floor(r() * 4), a = 0.025 + r() * 0.03; for (let k = 0; k < n; k++) tone(d, sr, { freq: (t) => f * (1 + 0.16 * Math.sin(t * 60 + k)), start: s + k * 0.13, length: 0.09, amp: a, attack: 0.015, decay: 12 }); } return normalize(seamless(d, sr, 0.4), 0.22); }

// ---------- Once ----------
export function click(sr) { const d = buf(sr, 0.2); thock(d, sr, 620, 0, 0.7); return normalize(d, 0.42); }
export function arm(sr) { const d = buf(sr, 0.45); tone(d, sr, { freq: (t) => 210 + 70 * Math.sin(t * 46), length: 0.2, amp: 0.25, attack: 0.03, harmonics: [1, 0.6, 0.5, 0.3] }); thock(d, sr, 330, 0.2); return normalize(d, 0.5); }
export function wood(sr) { const d = buf(sr, 0.4); thock(d, sr, 180, 0); thock(d, sr, 150, 0.07, 0.5); return normalize(d, 0.6); }
export function page(sr) { const d = buf(sr, 0.35); noise(d, sr, { length: 0.3, amp: 1, seed: 29, k: 0.7, env: (t) => Math.sin(Math.min(1, t / 0.3) * Math.PI) * (0.6 + 0.4 * Math.sin(t * 90)) }); return normalize(d, 0.32); }
export function no(sr) { const d = buf(sr, 0.45); thock(d, sr, 200, 0); thock(d, sr, 150, 0.16); return normalize(d, 0.42); }
export function good(sr) { const d = buf(sr, 2); [392, 494, 587, 784].forEach((f, i) => pluck(d, sr, f, i * 0.12)); return normalize(d, 0.46); }
export function chain(sr) { const d = buf(sr, 1), r = rng(5); for (let i = 0; i < 16; i++) tone(d, sr, { freq: 1900 + r() * 1700, start: i * 0.05 + r() * 0.03, length: 0.08, amp: 0.3 + r() * 0.3, decay: 45, harmonics: [1, 0.6, 0.4] }); return normalize(d, 0.36); }
export function tagged(sr) { const d = buf(sr, 1.4); tone(d, sr, { freq: 1318, length: 1.3, amp: 0.5, decay: 4, harmonics: [1, 0.3, 0.25, 0.1] }); return normalize(d, 0.36); }
export function door(sr) { const d = buf(sr, 2.2); tone(d, sr, { freq: (t) => 96 + 34 * Math.sin(t * 5) + 14 * Math.sin(t * 31), length: 1.6, amp: 0.4, attack: 0.2, release: 0.4, harmonics: [1, 0.7, 0.55, 0.4, 0.25] }); thock(d, sr, 92, 1.6); return normalize(d, 0.42); }
export function rope(sr) { const d = buf(sr, 0.9); noise(d, sr, { length: 0.6, amp: 1, seed: 41, k: 0.4, env: (t) => Math.sin(Math.min(1, t / 0.6) * Math.PI) * (0.5 + 0.5 * Math.sin(t * 130)) }); thock(d, sr, 240, 0.6, 0.6); return normalize(d, 0.42); }
export function stairs(sr) { const d = buf(sr, 2.6); for (let i = 0; i < 5; i++) thock(d, sr, 130 + i * 14, 0.5 + i * 0.36); tone(d, sr, { freq: (t) => 160 - 30 * t, length: 1.9, amp: 0.18, attack: 0.2, harmonics: [1, 0.6, 0.5] }); return normalize(d, 0.6); }
export function plop(sr) { const d = buf(sr, 0.3); tone(d, sr, { freq: (t) => 300 + 1100 * t, length: 0.16, amp: 0.8, decay: 14, attack: 0.01 }); return normalize(d, 0.42); }
export function bell(sr) { const d = buf(sr, 2.8); for (const s of [0, 0.42]) for (const [f, a] of [[988, 0.5], [1976, 0.2], [2960, 0.12], [742, 0.14]]) tone(d, sr, { freq: f, start: s, length: 2.2, amp: a, decay: 2.6 }); return normalize(d, 0.42); }
export function munch(sr) { const d = buf(sr, 0.8), r = rng(9); for (let i = 0; i < 4; i++) noise(d, sr, { start: i * 0.16, length: 0.09, amp: 0.8, decay: 26, seed: 50 + i, k: 0.45 }); void r; return normalize(d, 0.36); }
export function slug(sr) { const d = buf(sr, 1.1); tone(d, sr, { freq: (t) => 150 + 60 * Math.sin(t * 5), length: 1, amp: 0.6, attack: 0.08, release: 0.3, harmonics: [1, 0.3, 0.1], vib: 0.02 }); return normalize(d, 0.36); }
export function radio(sr) { const d = buf(sr, 0.6); noise(d, sr, { length: 0.5, amp: 0.7, seed: 17, k: 0.6, env: (t) => Math.exp(-t * 7) }); tone(d, sr, { freq: 1200, start: 0.05, length: 0.08, amp: 0.4 }); return normalize(d, 0.26); }
export function horn(sr) { const d = buf(sr, 1.5); for (const s of [0, 0.5]) for (const f of [349, 440]) tone(d, sr, { freq: f, start: s, length: s ? 0.8 : 0.3, amp: 0.4, attack: 0.02, release: 0.06, harmonics: [1, 0.7, 0.5, 0.35, 0.2] }); return normalize(d, 0.32); }
export function finale(sr) { const d = buf(sr, 13); const T = [[392, 0], [494, 0.4], [587, 0.8], [784, 1.2], [740, 2], [659, 2.4], [587, 2.8], [494, 3.6], [523, 4], [659, 4.4], [784, 4.8], [880, 5.6], [784, 6], [659, 6.4], [587, 7.2], [784, 8], [988, 8.4], [1175, 8.8]]; for (const [f, s] of T) pluck(d, sr, f, s, 0.45, 1.6); for (const [f, s] of [[98, 0], [147, 0.8], [98, 1.6], [147, 2.4], [131, 3.2], [196, 4], [131, 4.8], [196, 5.6], [147, 6.4], [220, 7.2], [98, 8], [98, 8.8]]) pluck(d, sr, f, s, 0.5, 1.8); [392, 494, 587, 784].forEach((f, i) => pluck(d, sr, f, 9.8 + i * 0.04, 0.4, 2.8)); return normalize(d, 0.5); }

const SOUNDS = { creek, woods, click, arm, wood, page, no, good, chain, tag: tagged, door, rope, stairs, plop, bell, munch, slug, radio, horn, finale };
export function registerSounds(audio) { for (const [name, generate] of Object.entries(SOUNDS)) audio.register(`sc-${name}`, synth(generate)); }
