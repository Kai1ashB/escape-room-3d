// The Sealed Move's sounds, all synthesized (no sound files): weighted wood on wood, a counter bell, a clock in a
// quiet hall, a warm wind around a hotel, and a room full of people trying not to cough.
import { synth } from '../../audio-synth.js';
import { rng, buf, normalize, tone, noise, seamless, swell, pluck, bell, thock } from '../sound-kit.js';

const hz = (n) => 440 * 2 ** ((n - 69) / 12);
const clap = (d, sr, s, r, a) => noise(d, sr, { start: s, length: 0.03, amp: a, decay: 120, seed: 1 + Math.floor(r() * 9999), k: 0.35 + r() * 0.4 });
const SOUNDS = {
  tap(sr) { const d = buf(sr, 0.35); thock(d, sr, 420, 0, 1); thock(d, sr, 260, 0.03, 0.6); return normalize(d, 0.42); }, // a small piece set down
  slide(sr) { const d = buf(sr, 1.3); noise(d, sr, { length: 1, amp: 1, seed: 4, k: 0.09, env: swell(1) }); thock(d, sr, 95, 0.98, 1.4); thock(d, sr, 210, 1.0, 0.6); return normalize(d, 0.55); }, // a big one glides on felt
  take(sr) { const d = buf(sr, 0.7); thock(d, sr, 240, 0, 1); thock(d, sr, 330, 0.14, 0.7); thock(d, sr, 180, 0.26, 0.8); return normalize(d, 0.45); },
  check(sr) { const d = buf(sr, 1.6); for (const s of [0, 0.16, 0.32]) bell(d, sr, 1560, s, 0.6, 1); thock(d, sr, 700, 0, 0.5); return normalize(d, 0.42); }, // Mr. Tack's floor bell
  ding(sr) { const d = buf(sr, 1.8); bell(d, sr, 2093, 0, 0.8, 1.6); thock(d, sr, 1500, 0, 0.3); return normalize(d, 0.5); },
  plunger(sr) { const d = buf(sr, 0.4); thock(d, sr, 820, 0, 1); thock(d, sr, 1500, 0.05, 0.5); return normalize(d, 0.5); },
  tick(sr) { const d = buf(sr, 0.1); thock(d, sr, 1700, 0, 0.7); return normalize(d, 0.2); },
  glass(sr) { const d = buf(sr, 0.6); bell(d, sr, 2900, 0, 0.3, 0.5); thock(d, sr, 1900, 0, 0.6); return normalize(d, 0.26); },
  page(sr) { const d = buf(sr, 0.35); noise(d, sr, { length: 0.3, amp: 1, seed: 29, k: 0.7, env: swell(0.3) }); return normalize(d, 0.26); },
  peg(sr) { const d = buf(sr, 0.3); thock(d, sr, 1150, 0, 0.8); thock(d, sr, 900, 0.05, 0.5); return normalize(d, 0.3); },
  lid(sr) { const d = buf(sr, 0.8); thock(d, sr, 520, 0, 0.8); noise(d, sr, { start: 0.05, length: 0.3, amp: 0.4, seed: 14, k: 0.4, env: swell(0.3) }); thock(d, sr, 380, 0.4, 0.9); return normalize(d, 0.36); },
  key(sr) { const d = buf(sr, 1.4); for (const [f, s] of [[1760, 0], [2217, 0.09], [2637, 0.2], [3520, 0.32]]) bell(d, sr, f, s, 0.4, 0.9); return normalize(d, 0.42); },
  door(sr) { const d = buf(sr, 2.6); thock(d, sr, 900, 0, 0.7); thock(d, sr, 420, 0.2, 1); tone(d, sr, { freq: (t) => 150 + 34 * Math.sin(t * 9) + t * 20, start: 0.5, length: 1.5, amp: 0.22, attack: 0.2, release: 0.5, harmonics: [1, 0.6, 0.45, 0.3, 0.2] }); noise(d, sr, { start: 0.5, length: 1.7, amp: 0.25, seed: 8, k: 0.12, env: swell(1.7) }); thock(d, sr, 80, 2.2, 1.2); return normalize(d, 0.5); },
  brakes(sr) { const d = buf(sr, 2.2); for (let i = 0; i < 7; i++) thock(d, sr, 210 - i * 12, 0.1 + i * 0.17, 0.9); noise(d, sr, { start: 1.2, length: 0.9, amp: 0.8, decay: 4, seed: 61, k: 0.5 }); return normalize(d, 0.5); },
  no(sr) { const d = buf(sr, 0.7); for (const [n, s] of [[55, 0], [50, 0.17]]) pluck(d, sr, hz(n), s, 0.8); return normalize(d, 0.36); },
  good(sr) { const d = buf(sr, 2.6); [[62, 0], [66, 0.13], [69, 0.26], [74, 0.4], [78, 0.56]].forEach(([n, s]) => { pluck(d, sr, hz(n), s, 0.8); pluck(d, sr, hz(n - 12), s, 0.4); bell(d, sr, hz(n + 12), s, 0.2, 1.2); }); return normalize(d, 0.5); },
  talk(sr) { const d = buf(sr, 1.1), r = rng(23); for (let i = 0; i < 8; i++) { const f = 280 + r() * 90; tone(d, sr, { freq: (t) => f + 26 * Math.sin(t * 26), start: i * 0.125, length: 0.11, amp: 0.6, attack: 0.012, release: 0.03, harmonics: [1, 0.55, 0.3, 0.16] }); } return normalize(d, 0.3); },
  crowd(sr) { const d = buf(sr, 5), r = rng(37); for (let i = 0; i < 46; i++) { const f = 120 + r() * 170, s = r() * 4.5; tone(d, sr, { freq: (t) => f * (1 + 0.05 * Math.sin(t * 17 + i)), start: s, length: 0.12 + r() * 0.3, amp: 0.13, attack: 0.03, release: 0.06, harmonics: [1, 0.6, 0.4, 0.2] }); } for (let i = 0; i < 24; i++) thock(d, sr, 110 + r() * 80, r() * 4.6, 0.12); noise(d, sr, { length: 5, amp: 0.25, seed: 39, k: 0.12, env: swell(5) }); return normalize(d, 0.36); },
  applause(sr) { const d = buf(sr, 9), r = rng(45); for (let i = 0; i < 1900; i++) { const s = r() * 8.6; clap(d, sr, s, r, Math.min(1, s / 0.5) * Math.min(1, (8.8 - s) / 3) * (0.25 + r() * 0.5)); } return normalize(d, 0.6); },
  wind(sr) { const d = buf(sr, 12); noise(d, sr, { length: 12, amp: 0.8, seed: 72, k: 0.025, env: (t) => 0.6 + 0.4 * Math.sin(t * 1.047) }); noise(d, sr, { length: 12, amp: 0.12, seed: 73, k: 0.2, env: (t) => 0.5 + 0.5 * Math.sin(t * 0.5236 + 2) }); return normalize(seamless(d, sr, 1), 0.16); },
  hall(sr) { const d = buf(sr, 8); for (let i = 0; i < 8; i++) thock(d, sr, i % 2 ? 700 : 820, i, 0.5); noise(d, sr, { length: 8, amp: 0.05, seed: 80, k: 0.05 }); return normalize(d, 0.13); }, // a big clock, a second at a time
  // The end: a slow waltz, the first four bars played by one hand, and then by two
  finale(sr) {
    const d = buf(sr, 17), A = [[69, 0], [74, 1], [78, 2], [76, 3], [74, 4], [71, 5], [69, 6], [66, 8], [69, 9], [74, 10], [73, 11], [71, 12], [74, 13], [74, 15]], B = [50, 57, 55, 57, 50];
    for (const [n, b] of A) { const s = b * 0.5; pluck(d, sr, hz(n), s, 0.7, 1.6); pluck(d, sr, hz(n), s + 8, 0.7, 1.6); pluck(d, sr, hz(n - 5), s + 8, 0.42, 1.6); bell(d, sr, hz(n + 12), s + 8, 0.16, 1.4); }
    B.forEach((n, i) => { for (const o of [0, 8]) { pluck(d, sr, hz(n - 12), i * 1.5 + o, 0.6, 1.8); for (const q of [0.5, 1]) { pluck(d, sr, hz(n + 4), i * 1.5 + q + o, 0.24, 0.8); pluck(d, sr, hz(n + 7), i * 1.5 + q + o, 0.24, 0.8); } } });
    [50, 57, 62, 66, 69, 74].forEach((n, i) => pluck(d, sr, hz(n), 15.6 + i * 0.05, 0.6, 1.3)); return normalize(d, 0.55);
  },
};

export function registerSounds(audio) { for (const [name, generate] of Object.entries(SOUNDS)) audio.register(`sm-${name}`, synth(generate)); }
