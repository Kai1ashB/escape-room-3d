// Put It Back's sounds, all synthesized (no sound files): sliding stone, feathers, a cork boulder, sand, an old iron track and a stone face that clears
// its throat.
import { synth } from '../../audio-synth.js';
import { rng, buf, normalize, tone, noise, seamless, swell, pluck, bell, thock } from '../sound-kit.js';

const hz = (n) => 440 * 2 ** ((n - 69) / 12);
const grind = (d, sr, s, l, a, seed) => { noise(d, sr, { start: s, length: l, amp: a, seed, k: 0.05, env: swell(l) }); const r = rng(seed); for (let i = 0; i < l * 26; i++) thock(d, sr, 70 + r() * 60, s + (i / 26) * 1 + r() * 0.02, a * 0.16); };
const SOUNDS = {
  door(sr) { const d = buf(sr, 3); grind(d, sr, 0, 2.6, 1, 5); thock(d, sr, 52, 2.55, 1.6); return normalize(d, 0.55); },
  ring(sr) { const d = buf(sr, 1.2); thock(d, sr, 180, 0, 1); for (const [k, a] of [[1, 1], [2.4, 0.5], [3.9, 0.25]]) tone(d, sr, { freq: 330 * k, length: 1, amp: a * 0.3, decay: 4 * k, attack: 0.002 }); return normalize(d, 0.4); },
  dust(sr) { const d = buf(sr, 1); noise(d, sr, { length: 0.7, amp: 1, seed: 9, k: 0.4, decay: 5 }); tone(d, sr, { freq: (t) => 130 - 60 * t, length: 0.4, amp: 0.4, attack: 0.02, release: 0.2 }); return normalize(d, 0.36); },
  feathers(sr) { const d = buf(sr, 1.3), r = rng(12); for (let i = 0; i < 11; i++) { const s = r() * 0.24; tone(d, sr, { freq: (t) => 620 - 900 * t, start: s, length: 0.1, amp: 0.3, attack: 0.004, release: 0.05 }); noise(d, sr, { start: s, length: 0.12, amp: 0.5, decay: 22, seed: 20 + i, k: 0.3 }); } noise(d, sr, { start: 0.3, length: 0.9, amp: 0.16, seed: 34, k: 0.6, env: swell(0.9) }); return normalize(d, 0.42); },
  rack(sr) { const d = buf(sr, 0.5); thock(d, sr, 420, 0, 1); for (let i = 0; i < 4; i++) thock(d, sr, 900 + i * 90, 0.06 + i * 0.035, 0.4); return normalize(d, 0.36); },
  lever(sr) { const d = buf(sr, 0.9); tone(d, sr, { freq: (t) => 200 + 70 * Math.sin(t * 9), length: 0.35, amp: 0.14, attack: 0.05, release: 0.1, harmonics: [1, 0.7, 0.5] }); thock(d, sr, 120, 0.4, 1.4); thock(d, sr, 640, 0.42, 0.6); return normalize(d, 0.45); },
  roll(sr) { const d = buf(sr, 2.4), r = rng(40); noise(d, sr, { length: 2.4, amp: 1, seed: 41, k: 0.03, env: (t) => 0.7 + 0.3 * Math.sin(t * 7.85) }); for (let i = 0; i < 26; i++) thock(d, sr, 60 + r() * 40, r() * 2.2, 0.3); return normalize(seamless(d, sr, 0.3), 0.4); },
  heave(sr) { const d = buf(sr, 0.6); tone(d, sr, { freq: (t) => 150 - 40 * t + 6 * Math.sin(t * 40), length: 0.45, amp: 0.5, attack: 0.08, release: 0.2, harmonics: [1, 0.6, 0.3] }); return normalize(d, 0.2); },
  wedge(sr) { const d = buf(sr, 0.5); thock(d, sr, 260, 0, 1.2); thock(d, sr, 340, 0.12, 0.9); return normalize(d, 0.46); },
  slip(sr) { const d = buf(sr, 0.8); tone(d, sr, { freq: (t) => 900 - 800 * t, length: 0.4, amp: 0.4, attack: 0.01, release: 0.1 }); thock(d, sr, 200, 0.42, 1); return normalize(d, 0.4); },
  sand(sr) { const d = buf(sr, 1.1); noise(d, sr, { length: 1, amp: 1, seed: 50, k: 0.55, env: swell(1) }); return normalize(d, 0.24); },
  pour(sr) { const d = buf(sr, 1.4); noise(d, sr, { length: 1.3, amp: 1, seed: 51, k: 0.42, env: swell(1.3) }); return normalize(d, 0.26); },
  trickle(sr) { const d = buf(sr, 2.2); noise(d, sr, { length: 2.2, amp: 1, seed: 52, k: 0.5, env: () => 1 }); return normalize(seamless(d, sr, 0.3), 0.08); },
  flomp(sr) { const d = buf(sr, 0.9); thock(d, sr, 66, 0, 1.6); noise(d, sr, { start: 0.01, length: 0.6, amp: 0.8, decay: 8, seed: 53, k: 0.12 }); return normalize(d, 0.5); },
  take(sr) { const d = buf(sr, 0.24); noise(d, sr, { length: 0.16, amp: 0.6, seed: 25, k: 0.28, env: swell(0.16) }); thock(d, sr, 380, 0.02, 0.7); return normalize(d, 0.26); },
  put(sr) { const d = buf(sr, 0.3); thock(d, sr, 170, 0, 1.1); noise(d, sr, { length: 0.07, amp: 0.5, decay: 40, seed: 26, k: 0.2 }); return normalize(d, 0.32); },
  page(sr) { const d = buf(sr, 0.35); noise(d, sr, { length: 0.3, amp: 1, seed: 29, k: 0.7, env: swell(0.3) }); return normalize(d, 0.22); },
  chalk(sr) { const d = buf(sr, 0.28); for (const s of [0, 0.12]) noise(d, sr, { start: s, length: 0.1, amp: 0.8, seed: 60 + s * 10, k: 0.62, env: swell(0.1) }); return normalize(d, 0.14); },
  stamp(sr) { const d = buf(sr, 0.4); thock(d, sr, 140, 0, 1.4); thock(d, sr, 520, 0.01, 0.5); thock(d, sr, 260, 0.16, 0.3); return normalize(d, 0.5); },
  wake(sr) { const d = buf(sr, 2.6); grind(d, sr, 0, 1.3, 0.7, 70); tone(d, sr, { freq: (t) => 92 + 10 * Math.sin(t * 21), start: 1.1, length: 1.1, amp: 0.8, attack: 0.15, release: 0.4, harmonics: [1, 0.8, 0.5, 0.4, 0.2] }); return normalize(d, 0.5); },
  hmm(sr) { const d = buf(sr, 1); tone(d, sr, { freq: (t) => 104 + 26 * t, length: 0.75, amp: 0.8, attack: 0.08, release: 0.25, harmonics: [1, 0.7, 0.4, 0.2] }); return normalize(d, 0.34); },
  clatter(sr) { const d = buf(sr, 1.7), r = rng(80); for (let i = 0; i < 17; i++) { const s = r() ** 1.6 * 1.3; bell(d, sr, 700 + r() * 1700, s, 0.3 * (1 - s / 2), 0.25); thock(d, sr, 300 + r() * 500, s, 0.5 * (1 - s / 2)); } return normalize(d, 0.46); },
  shine(sr) { const d = buf(sr, 3); [72, 76, 79, 84, 88, 91].forEach((n, i) => bell(d, sr, hz(n), i * 0.13, 0.5, 1.7)); return normalize(d, 0.4); },
  // the ride
  rails(sr) { const d = buf(sr, 2.4); noise(d, sr, { length: 2.4, amp: 0.8, seed: 90, k: 0.07, env: () => 1 }); for (let i = 0; i < 8; i++) { thock(d, sr, 150, i * 0.3, 0.9); thock(d, sr, 190, i * 0.3 + 0.08, 0.7); } return normalize(seamless(d, sr, 0.1), 0.32); },
  squeal(sr) { const d = buf(sr, 1.6); tone(d, sr, { freq: (t) => 1450 + 60 * Math.sin(t * 23), length: 1.6, amp: 0.3, harmonics: [1, 0.4] }); noise(d, sr, { length: 1.6, amp: 0.4, seed: 91, k: 0.5, env: () => 1 }); return normalize(seamless(d, sr, 0.2), 0.12); },
  switch(sr) { const d = buf(sr, 0.4); thock(d, sr, 620, 0, 1); thock(d, sr, 240, 0.1, 1.2); return normalize(d, 0.42); },
  bonk(sr) { const d = buf(sr, 0.4); tone(d, sr, { freq: (t) => 260 - 200 * t, length: 0.25, amp: 0.9, attack: 0.002, release: 0.08, harmonics: [1, 0.4] }); noise(d, sr, { length: 0.15, amp: 0.4, decay: 20, seed: 92, k: 0.1 }); return normalize(d, 0.42); },
  whistle(sr) { const d = buf(sr, 1.3); for (const n of [69, 73, 76]) tone(d, sr, { freq: hz(n), length: 1.1, amp: 0.4, attack: 0.06, release: 0.25, vib: 0.006, harmonics: [1, 0.35, 0.12] }); return normalize(d, 0.34); },
  // news
  no(sr) { const d = buf(sr, 0.6); for (const [n, s] of [[50, 0], [45, 0.16]]) tone(d, sr, { freq: hz(n), start: s, length: 0.24, amp: 0.7, attack: 0.01, release: 0.08, harmonics: [1, 0.7, 0.4, 0.25] }); return normalize(d, 0.28); },
  good(sr) { const d = buf(sr, 2.2); [[57, 0], [62, 0.12], [64, 0.24], [69, 0.36], [74, 0.5]].forEach(([n, s]) => { pluck(d, sr, hz(n), s, 0.8); pluck(d, sr, hz(n + 12), s + 0.02, 0.35); }); return normalize(d, 0.46); },
  win(sr) { const d = buf(sr, 4.4); [[57, 0], [57, 0.2], [62, 0.4], [66, 0.75], [69, 1.1], [74, 1.5], [71, 1.95], [74, 2.3]].forEach(([n, s]) => { for (const k of [0, -12, 7]) tone(d, sr, { freq: hz(n + k), start: s, length: s > 2 ? 1.9 : 0.34, amp: k ? 0.2 : 0.4, attack: 0.02, release: 0.14, harmonics: [0.7, 1, 0.7, 0.45, 0.25, 0.1] }); }); return normalize(d, 0.42); },
  // the place itself
  canyon(sr) { const d = buf(sr, 12), r = rng(130); noise(d, sr, { length: 12, amp: 0.9, seed: 131, k: 0.025, env: (t) => 0.55 + 0.45 * Math.sin(t * 0.524) }); for (let i = 0; i < 9; i++) { const s = r() * 11, f = 2300 + r() * 900; for (let j = 0; j < 3; j++) tone(d, sr, { freq: (t) => f + 500 * Math.sin(t * 30), start: s + j * 0.14, length: 0.09, amp: 0.035, attack: 0.02, release: 0.04 }); } return normalize(seamless(d, sr, 1), 0.2); },
  vault(sr) { const d = buf(sr, 12), r = rng(140); noise(d, sr, { length: 12, amp: 1, seed: 141, k: 0.012, env: (t) => 0.7 + 0.3 * Math.sin(t * 1.047) }); for (let i = 0; i < 10; i++) { const s = r() * 10.6; bell(d, sr, 900 + r() * 700, s, 0.02, 0.6); } return normalize(seamless(d, sr, 1), 0.17); },
};
export function registerSounds(audio) { for (const [name, generate] of Object.entries(SOUNDS)) audio.register(`pb-${name}`, synth(generate)); }
