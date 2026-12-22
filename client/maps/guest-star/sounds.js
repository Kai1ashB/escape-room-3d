// Guest Star's sounds, all synthesized (no sound files): crickets over the garden (a loop), the
// rings' clicks, tiles and pieces set down, bricks, the scribe's pen, a lamp catching and going out,
// stone floors turning, screens folding up, ropes and petals, the candle clock's ball, the goat,
// and a small plucked tune for good news. registerSounds(audio) registers them as 'gs-*'.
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
export function crickets(sr) { const len = 6, d = buf(sr, len), r = rng(5); for (let i = 0; i < 16; i++) { const s = (i / 16) * 5.4 + r() * 0.2, f = 3900 + r() * 500; for (let k = 0; k < 4; k++) tone(d, sr, { freq: f, start: s + k * 0.045, length: 0.03, amp: 0.12 + r() * 0.08, attack: 0.008 }); } noise(d, sr, { length: len, amp: 0.25, seed: 4, k: 0.02, env: (t) => 0.6 + 0.4 * Math.sin((t * TAU) / 6) }); return normalize(seamless(d, sr), 0.22); }

// ---------- One-shots ----------
export function click(sr) { const d = buf(sr, 0.25); tone(d, sr, { freq: 1900, length: 0.1, amp: 0.4, decay: 40, harmonics: [1, 0.5, 0.3] }); tone(d, sr, { freq: 420, length: 0.12, amp: 0.5, decay: 34 }); return normalize(d, 0.32); }
export function tile(sr) { const d = buf(sr, 0.3); noise(d, sr, { length: 0.03, amp: 0.9, seed: 9, k: 0.6, decay: 90 }); tone(d, sr, { freq: 880, length: 0.16, amp: 0.4, decay: 28, harmonics: [1, 0.4] }); return normalize(d, 0.4); }
export function wood(sr) { const d = buf(sr, 0.3); tone(d, sr, { freq: 260, length: 0.2, amp: 0.8, decay: 26, harmonics: [1, 0.4, 0.2] }); noise(d, sr, { length: 0.02, amp: 0.5, seed: 8, k: 0.5, decay: 90 }); return normalize(d, 0.42); }
export function brick(sr) { const d = buf(sr, 0.35); noise(d, sr, { length: 0.12, amp: 0.9, seed: 12, k: 0.25, decay: 30 }); tone(d, sr, { freq: 170, length: 0.16, amp: 0.6, decay: 22 }); return normalize(d, 0.45); }
export function pen(sr) { const len = 5.8, d = buf(sr, len); noise(d, sr, { length: len, amp: 0.6, seed: 15, k: 0.75, env: (t) => Math.max(0, Math.sin(t * 9)) * 0.7 + 0.08 }); for (let i = 0; i < 24; i++) tone(d, sr, { freq: 1500 + (i % 3) * 180, start: i * 0.24, length: 0.03, amp: 0.25, decay: 60 }); return normalize(d, 0.3); }
export function lamp(sr) { const d = buf(sr, 1.1); noise(d, sr, { length: 0.3, amp: 0.5, seed: 17, k: 0.2, env: (t) => Math.sin(Math.min(1, t / 0.3) * Math.PI) }); tone(d, sr, { freq: 1320, start: 0.05, length: 1, amp: 0.3, decay: 5, harmonics: [1, 0.3, 0.3] }); return normalize(d, 0.35); }
export function puff(sr) { const d = buf(sr, 1.2); for (let i = 0; i < 6; i++) noise(d, sr, { start: i * 0.14, length: 0.22, amp: 0.8, seed: 30 + i, k: 0.12, env: (t) => Math.sin(Math.min(1, t / 0.22) * Math.PI) }); return normalize(d, 0.45); }
export function stone(sr) { const len = 1.5, d = buf(sr, len); noise(d, sr, { length: len, amp: 1, seed: 21, k: 0.06, env: (t) => Math.min(1, t * 8) * Math.max(0, 1 - t / len) }); tone(d, sr, { freq: (t) => 62 + 5 * Math.sin(t * 20), length: 1.2, amp: 0.4, attack: 0.1, release: 0.3 }); tone(d, sr, { freq: 130, start: 1.2, length: 0.2, amp: 0.8, decay: 18 }); return normalize(d, 0.5); }
export function screen(sr) { const len = 1.6, d = buf(sr, len); for (let i = 0; i < 18; i++) tone(d, sr, { freq: 210 + i * 9, start: i * 0.075, length: 0.08, amp: 0.4, decay: 40, harmonics: [1, 0.5, 0.2] }); noise(d, sr, { length: len, amp: 0.4, seed: 25, k: 0.15, env: (t) => Math.sin(Math.min(1, t / len) * Math.PI) }); return normalize(d, 0.42); }
export function rope(sr) { const d = buf(sr, 0.7); for (let i = 0; i < 5; i++) noise(d, sr, { start: i * 0.11, length: 0.09, amp: 0.6, seed: 40 + i, k: 0.35, env: (t) => Math.sin(Math.min(1, t / 0.09) * Math.PI) }); return normalize(d, 0.3); }
export function creak(sr) { const d = buf(sr, 1.4); tone(d, sr, { freq: (t) => 150 + 60 * Math.sin(t * 7), length: 1.2, amp: 0.4, attack: 0.05, release: 0.3, harmonics: [1, 0.8, 0.6, 0.5, 0.3], vib: 0.05 }); return normalize(d, 0.4); }
export function petal(sr) { const len = 2.6, d = buf(sr, len); noise(d, sr, { length: len, amp: 0.8, seed: 27, k: 0.08, env: (t) => Math.sin(Math.min(1, t / len) * Math.PI) }); [330, 392, 494, 587].forEach((f, i) => pluck(d, sr, f, 0.2 + i * 0.3, 0.3)); return normalize(d, 0.45); }
export function ballDrop(sr) { const d = buf(sr, 1.6); tone(d, sr, { freq: 1180, length: 1.4, amp: 0.6, decay: 4, harmonics: [1, 0.5, 0.35, 0.2] }); [0.28, 0.44, 0.53].forEach((s, i) => tone(d, sr, { freq: 1180, start: s, length: 0.5, amp: 0.25 / (i + 1), decay: 9, harmonics: [1, 0.4] })); return normalize(d, 0.42); }
export function goat(sr) { const d = buf(sr, 0.9); tone(d, sr, { freq: (t) => 420 - 70 * t, length: 0.75, amp: 0.4, attack: 0.03, release: 0.15, harmonics: [1, 0.8, 0.7, 0.4, 0.3], vib: 0.09 }); return normalize(d, 0.38); }
export function page(sr) { const d = buf(sr, 0.35); noise(d, sr, { length: 0.3, amp: 1, seed: 29, k: 0.7, env: (t) => Math.sin(Math.min(1, t / 0.3) * Math.PI) * (0.6 + 0.4 * Math.sin(t * 90)) }); return normalize(d, 0.32); }
export function no(sr) { const d = buf(sr, 0.5); tone(d, sr, { freq: 196, length: 0.18, amp: 0.6, decay: 12, harmonics: [1, 0.4, 0.2] }); tone(d, sr, { freq: 165, start: 0.17, length: 0.28, amp: 0.6, decay: 10, harmonics: [1, 0.4, 0.2] }); return normalize(d, 0.34); }
export function good(sr) { const d = buf(sr, 2.4); [294, 370, 440, 587, 554, 587, 740].forEach((f, i) => pluck(d, sr, f, i * 0.13, 0.4, 1.4)); return normalize(d, 0.5); }
export function light(sr) { const d = buf(sr, 3.2); [147, 220, 294, 370, 440, 587, 740, 880].forEach((f, i) => pluck(d, sr, f, i * 0.2, 0.35, 1.8)); noise(d, sr, { length: 3, amp: 0.15, seed: 33, k: 0.05, env: (t) => Math.sin(Math.min(1, t / 3) * Math.PI) }); return normalize(d, 0.5); }
export function finale(sr) { const d = buf(sr, 9); [[294, 0], [440, 0.4], [587, 0.8], [554, 1.2], [440, 1.6], [494, 2.0], [587, 2.6], [740, 3.2], [659, 3.8], [587, 4.2], [440, 4.6], [370, 5.0], [440, 5.4], [587, 6.0], [294, 6.0], [880, 6.4]].forEach(([f, s]) => pluck(d, sr, f, s, 0.4, 2.4)); for (const f of [147, 220, 294]) tone(d, sr, { freq: f, length: 8.6, amp: 0.09, attack: 1, release: 2, harmonics: [1, 0.3] }); return normalize(d, 0.5); }

const SOUNDS = { crickets, click, tile, wood, brick, pen, lamp, puff, stone, screen, rope, creak, petal, ball: ballDrop, goat, page, no, good, light, finale };
export function registerSounds(audio) { for (const [name, generate] of Object.entries(SOUNDS)) audio.register(`gs-${name}`, synth(generate)); }
