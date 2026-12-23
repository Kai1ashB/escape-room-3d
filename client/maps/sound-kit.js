// Pieces for making sounds without sound files, shared by the newer maps (Wing It, Take With Tea).
// Each writes into a Float32Array of mono samples; sr is the sample rate, times are in seconds.
import { rng } from '../audio-synth.js';

const TAU = Math.PI * 2;
export { rng };
export const buf = (sr, s) => new Float32Array(Math.max(1, Math.round(sr * s)));
export function normalize(d, peak) {
  let max = 0;
  for (let i = 0; i < d.length; i++) max = Math.max(max, Math.abs(d[i]));
  if (max > 0) for (let i = 0; i < d.length; i++) d[i] *= peak / max;
  return d;
}
export function tone(d, sr, { freq, start = 0, length, amp = 1, decay = 0, attack = 0.004, release = 0.02, harmonics = [1], vib = 0, rate = 5.5 }) {
  const s0 = Math.round(start * sr), n = Math.round(length * sr);
  let ph = 0;
  for (let j = 0; j < n; j++) {
    const t = j / sr, f = (typeof freq === 'function' ? freq(t) : freq) * (1 + vib * Math.sin(TAU * rate * t));
    ph += (TAU * f) / sr;
    const env = Math.min(1, t / attack) * Math.exp(-t * decay) * Math.min(1, (n - j) / (release * sr));
    let v = 0;
    for (let k = 0; k < harmonics.length; k++) v += harmonics[k] * Math.sin(ph * (k + 1));
    if (s0 + j < d.length) d[s0 + j] += amp * env * v;
  }
}
// k: how bright (0.02 a rumble, 0.7 a hiss); env(t, 0..1) shapes it instead of the decay
export function noise(d, sr, { start = 0, length, amp = 1, decay = 0, seed = 1, k = 0.3, env = null }) {
  const r = rng(seed), s0 = Math.round(start * sr), n = Math.round(length * sr);
  let y = 0;
  for (let j = 0; j < n; j++) {
    y += k * (r() * 2 - 1 - y);
    const t = j / sr, e = env ? env(t, j / n) : Math.exp(-t * decay) * Math.min(1, (n - j) / (0.01 * sr));
    if (s0 + j < d.length) d[s0 + j] += amp * y * e;
  }
}
// The end fades into the beginning, so a loop has no click
export function seamless(d, sr, fade = 0.3) {
  const n = Math.round(fade * sr);
  for (let j = 0; j < n; j++) { const a = j / n; d[j] = d[j] * a + d[d.length - n + j] * (1 - a); }
  return d.subarray(0, d.length - n);
}
export const swell = (len) => (t) => Math.sin(Math.min(1, t / len) * Math.PI);
export const pluck = (d, sr, freq, start, amp = 0.4, length = 1.1) => tone(d, sr, { freq, start, length, amp, decay: 4.2, attack: 0.002, harmonics: [1, 0.55, 0.32, 0.2, 0.1] });
export const bell = (d, sr, freq, start, amp = 0.4, length = 1.6) => { for (const [k, a] of [[1, 1], [2.01, 0.5], [2.98, 0.3], [4.2, 0.16]]) tone(d, sr, { freq: freq * k, start, length: length / k, amp: amp * a, decay: 2.4 * k, attack: 0.002 }); };
export const thock = (d, sr, f, start, amp = 1) => { tone(d, sr, { freq: f, start, length: 0.16, amp, decay: 34, harmonics: [1, 0.45, 0.3, 0.12] }); noise(d, sr, { start, length: 0.03, amp: amp * 0.6, decay: 90, seed: 3, k: 0.5 }); };
