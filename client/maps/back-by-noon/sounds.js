// Back by Noon's sounds, all synthesized (no sound files): a bell that was right for a hundred and twenty years, a
// ripple through time, snips, hammers, and the birds of four different mornings.
import { synth } from '../../audio-synth.js';
import { rng, buf, normalize, tone, noise, seamless, swell, pluck, bell, thock } from '../sound-kit.js';

const hz = (n) => 440 * 2 ** ((n - 69) / 12);
const SOUNDS = {
  cross(sr) { const d = buf(sr, 1.3); noise(d, sr, { length: 1.1, amp: 0.8, seed: 5, k: 0.16, env: swell(1.1) }); for (const [n, s] of [[64, 0], [71, 0.09], [76, 0.18], [83, 0.27]]) bell(d, sr, hz(n), s, 0.32, 0.9); return normalize(d, 0.42); },
  open(sr) { const d = buf(sr, 3.2); [52, 59, 64, 68, 71, 76, 80].forEach((n, i) => { pluck(d, sr, hz(n), i * 0.13, 0.7); bell(d, sr, hz(n + 12), i * 0.13 + 0.05, 0.3, 1.6); }); noise(d, sr, { length: 2.4, amp: 0.25, seed: 8, k: 0.3, env: swell(2.4) }); return normalize(d, 0.55); },
  ripple(sr) { const d = buf(sr, 2.8), r = rng(6); for (let i = 0; i < 26; i++) bell(d, sr, hz(60 + [0, 4, 7, 11, 12, 16, 19][i % 7] + (i > 12 ? 12 : 0)), i * 0.07 + r() * 0.02, 0.34, 0.7); noise(d, sr, { length: 2.4, amp: 0.5, seed: 12, k: 0.1, env: swell(2.4) }); return normalize(d, 0.46); },
  bong(sr) { const d = buf(sr, 5); for (const [f, a, q] of [[98, 0.7, 0.7], [196, 1, 0.8], [235, 0.6, 1], [294, 0.5, 1.3], [392, 0.55, 1.6], [523, 0.25, 2.4], [784, 0.12, 3.4]]) tone(d, sr, { freq: f, length: 4.8, amp: a * 0.4, decay: q, attack: 0.004 }); thock(d, sr, 420, 0, 0.7); return normalize(d, 0.7); },
  rope(sr) { const d = buf(sr, 0.9); for (let i = 0; i < 6; i++) thock(d, sr, 180 + i * 22, i * 0.12, 0.4); noise(d, sr, { length: 0.8, amp: 0.4, seed: 19, k: 0.2, env: swell(0.8) }); return normalize(d, 0.34); },
  sign(sr) { const d = buf(sr, 0.8); thock(d, sr, 340, 0, 0.9); tone(d, sr, { freq: (t) => 720 + 60 * Math.sin(t * 22), start: 0.06, length: 0.4, amp: 0.1, attack: 0.05, release: 0.2, harmonics: [1, 0.5, 0.4] }); thock(d, sr, 210, 0.2, 0.7); return normalize(d, 0.42); },
  dig(sr) { const d = buf(sr, 1); for (const s of [0, 0.32, 0.62]) { noise(d, sr, { start: s, length: 0.22, amp: 0.9, decay: 14, seed: 21 + s * 10, k: 0.22 }); thock(d, sr, 120, s, 0.7); } return normalize(d, 0.45); },
  tin(sr) { const d = buf(sr, 1.4); for (const [f, s] of [[1480, 0], [1975, 0.1], [2637, 0.22]]) bell(d, sr, f, s, 0.5, 0.7); thock(d, sr, 620, 0, 0.8); return normalize(d, 0.4); },
  lock(sr) { const d = buf(sr, 0.9); thock(d, sr, 1300, 0, 0.6); thock(d, sr, 700, 0.12, 0.8); thock(d, sr, 210, 0.36, 1.1); return normalize(d, 0.45); },
  snip(sr) { const d = buf(sr, 0.4); for (const s of [0, 0.09]) { noise(d, sr, { start: s, length: 0.05, amp: 0.8, decay: 60, seed: 31, k: 0.85 }); thock(d, sr, 1900, s, 0.4); } return normalize(d, 0.32); },
  leaf(sr) { const d = buf(sr, 0.6); noise(d, sr, { length: 0.5, amp: 1, seed: 33, k: 0.5, env: swell(0.5) }); return normalize(d, 0.24); },
  roll(sr) { const d = buf(sr, 0.6); for (let i = 0; i < 6; i++) thock(d, sr, 520 - i * 14, i * 0.07, 0.4); noise(d, sr, { length: 0.4, amp: 0.4, seed: 35, k: 0.12, env: swell(0.4) }); return normalize(d, 0.26); },
  page(sr) { const d = buf(sr, 0.35); noise(d, sr, { length: 0.3, amp: 1, seed: 29, k: 0.7, env: swell(0.3) }); return normalize(d, 0.26); },
  click(sr) { const d = buf(sr, 0.2); thock(d, sr, 900, 0, 0.7); return normalize(d, 0.3); },
  shutter(sr) { const d = buf(sr, 0.7); thock(d, sr, 1500, 0, 0.7); thock(d, sr, 800, 0.05, 0.9); noise(d, sr, { start: 0.02, length: 0.4, amp: 0.7, decay: 9, seed: 41, k: 0.4 }); return normalize(d, 0.45); },
  tick(sr) { const d = buf(sr, 0.12); thock(d, sr, 1150, 0, 0.6); return normalize(d, 0.24); },
  no(sr) { const d = buf(sr, 0.7); for (const [n, s] of [[57, 0], [52, 0.17]]) pluck(d, sr, hz(n), s, 0.8); return normalize(d, 0.36); },
  good(sr) { const d = buf(sr, 2.2); [[64, 0], [67, 0.12], [71, 0.24], [76, 0.36], [79, 0.5]].forEach(([n, s]) => { pluck(d, sr, hz(n), s, 0.8); bell(d, sr, hz(n + 12), s, 0.25, 1.1); }); return normalize(d, 0.5); },
  talk(sr) { const d = buf(sr, 1.2), r = rng(17); for (let i = 0; i < 8; i++) { const f = 230 + r() * 70 + 30 * Math.sin(i * 1.9); tone(d, sr, { freq: (t) => f + 20 * Math.sin(t * 24), start: i * 0.135, length: 0.12, amp: 0.6, attack: 0.014, release: 0.03, harmonics: [1, 0.55, 0.3, 0.12] }); } return normalize(d, 0.3); },
  press(sr) { const d = buf(sr, 2); for (let i = 0; i < 4; i++) { thock(d, sr, 130, i * 0.5, 1); thock(d, sr, 420, i * 0.5 + 0.24, 0.5); noise(d, sr, { start: i * 0.5 + 0.28, length: 0.14, amp: 0.3, seed: 50 + i, k: 0.4, env: swell(0.14) }); } return seamless(normalize(d, 0.36), sr); },
  day(sr) { const d = buf(sr, 9), r = rng(71); noise(d, sr, { length: 9, amp: 0.5, seed: 72, k: 0.03, env: (t) => 0.7 + 0.3 * Math.sin(t * 0.698) }); for (let i = 0; i < 17; i++) { const f = 2300 + r() * 1500, s = r() * 8.3, n = 2 + Math.floor(r() * 4); for (let q = 0; q < n; q++) tone(d, sr, { freq: (t) => f + 500 * Math.sin(t * 70), start: s + q * 0.11, length: 0.075, amp: 0.05 + r() * 0.06, attack: 0.012, release: 0.03 }); } return seamless(normalize(d, 0.2), sr); },
  finale(sr) { const d = buf(sr, 14), T = [[67, 0], [72, 0.5], [76, 1], [79, 1.5], [76, 2.25], [79, 2.5], [84, 3], [83, 4], [79, 4.5], [81, 5], [77, 5.5], [72, 6], [74, 7], [76, 7.5], [79, 8], [76, 8.5], [84, 9]]; for (const [n, s] of T) { pluck(d, sr, hz(n), s, 0.9); bell(d, sr, hz(n), s, 0.3, 1.8); } [[48, 0], [53, 2], [48, 3], [55, 4], [53, 5], [55, 7], [48, 9]].forEach(([n, s]) => { for (const q of [0, 4, 7]) for (let i = 0; i < 4; i++) pluck(d, sr, hz(n + q + (n === 53 ? 0 : 0)), s + i * 0.25, 0.32); }); for (const n of [60, 64, 67, 72, 84]) bell(d, sr, hz(n), 9.3, 0.4, 4); return normalize(d, 0.55); },
};
export function registerSounds(audio) { for (const [name, generate] of Object.entries(SOUNDS)) audio.register(`bn-${name}`, synth(generate)); }
