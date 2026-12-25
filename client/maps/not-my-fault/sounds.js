// Not My Fault's sounds, all synthesized (no sound files): a drum that ticks, string and chalk, rock that clicks, syrup, a mountain being made, a siren, lava in
// cold water, and two professors who play the trombone when they talk.
import { synth } from '../../audio-synth.js';
import { rng, buf, normalize, tone, noise, seamless, swell, pluck, bell, thock } from '../sound-kit.js';

const hz = (n) => 440 * 2 ** ((n - 69) / 12);
const glug = (d, sr, s, f, a) => tone(d, sr, { freq: (t) => f + f * 3.2 * t, start: s, length: 0.13, amp: a, attack: 0.012, release: 0.05, harmonics: [1, 0.25] });
const rubble = (d, sr, s, l, n, seed, a) => { const r = rng(seed); for (let i = 0; i < n; i++) thock(d, sr, 60 + r() * 150, s + r() * l, a * (0.4 + r() * 0.6)); };
// Somebody shouting across the water, with the words worn off by the wind: a muted trombone. notes: [[note, start, length, slide], ...]
const shout = (d, sr, notes, a = 0.5) => { for (const [n, s, l, k = 0] of notes) { tone(d, sr, { freq: (t) => hz(n + k * Math.min(1, t / l) - 1.5 * Math.exp(-t * 34)), start: s, length: l, amp: a, attack: 0.03, release: 0.07, vib: 0.008, rate: 6.4, harmonics: [0.55, 0.9, 1, 0.75, 0.45, 0.24, 0.12] }); noise(d, sr, { start: s, length: 0.05, amp: a * 0.35, seed: n, k: 0.3, env: swell(0.05) }); } };

const SOUNDS = {
  // the front door
  tick(sr) { const d = buf(sr, 0.2); thock(d, sr, 980, 0, 1); thock(d, sr, 1480, 0.004, 0.5); return normalize(d, 0.42); },
  tock(sr) { const d = buf(sr, 0.16); thock(d, sr, 520, 0, 1); return normalize(d, 0.2); },
  thump(sr) { const d = buf(sr, 0.5); tone(d, sr, { freq: (t) => 96 - 90 * t, length: 0.36, amp: 1, decay: 9, attack: 0.002, harmonics: [1, 0.4] }); noise(d, sr, { length: 0.2, amp: 0.7, decay: 22, seed: 2, k: 0.12 }); return normalize(d, 0.5); },
  quake(sr) { const d = buf(sr, 1.5); tone(d, sr, { freq: (t) => 58 - 14 * t, length: 1.3, amp: 1, decay: 2.4, attack: 0.004, harmonics: [1, 0.55, 0.2] }); noise(d, sr, { length: 1.2, amp: 1, decay: 4, seed: 6, k: 0.06 }); rubble(d, sr, 0.03, 0.5, 9, 8, 0.4); return normalize(d, 0.62); },
  door(sr) { const d = buf(sr, 1.3); noise(d, sr, { length: 0.9, amp: 0.7, seed: 11, k: 0.12, env: swell(0.9) }); for (let i = 0; i < 9; i++) thock(d, sr, 210 + (i % 3) * 30, i * 0.095, 0.25); thock(d, sr, 90, 0.92, 1.5); return normalize(d, 0.46); },
  gate(sr) { const d = buf(sr, 1); tone(d, sr, { freq: (t) => 640 + 160 * Math.sin(t * 8), length: 0.6, amp: 0.12, attack: 0.08, release: 0.2, harmonics: [1, 0.6, 0.5] }); thock(d, sr, 330, 0.66, 1); thock(d, sr, 420, 0.74, 0.5); return normalize(d, 0.32); },
  // the yellow half
  reel(sr) { const d = buf(sr, 0.22); for (const s of [0, 0.035, 0.07, 0.105]) thock(d, sr, 1250, s, 0.7); return normalize(d, 0.24); },
  chalk(sr) { const d = buf(sr, 0.3); noise(d, sr, { length: 0.26, amp: 1, seed: 60, k: 0.62, env: swell(0.26) }); return normalize(d, 0.13); },
  string(sr) { const d = buf(sr, 0.7); tone(d, sr, { freq: (t) => 210 + 40 * Math.exp(-t * 12), length: 0.6, amp: 0.6, decay: 6, attack: 0.002, harmonics: [1, 0.5, 0.3] }); return normalize(d, 0.26); },
  flag(sr) { const d = buf(sr, 0.5); thock(d, sr, 260, 0, 1.2); noise(d, sr, { start: 0.05, length: 0.3, amp: 0.5, seed: 63, k: 0.5, env: swell(0.3) }); return normalize(d, 0.42); },
  topple(sr) { const d = buf(sr, 0.8); tone(d, sr, { freq: (t) => 520 - 700 * t, length: 0.3, amp: 0.3, attack: 0.02, release: 0.08 }); thock(d, sr, 230, 0.34, 1.2); thock(d, sr, 300, 0.45, 0.6); thock(d, sr, 340, 0.52, 0.3); return normalize(d, 0.42); },
  // the blue half
  push(sr) { const d = buf(sr, 0.55); tone(d, sr, { freq: (t) => 170 + 60 * Math.sin(t * 11), length: 0.4, amp: 0.3, attack: 0.03, release: 0.14, harmonics: [1, 0.7, 0.5, 0.2] }); thock(d, sr, 120, 0, 1.1); return normalize(d, 0.36); },
  wake(sr) { const d = buf(sr, 2); [64, 71, 76].forEach((n, i) => bell(d, sr, hz(n), i * 0.09, 0.6, 1.6)); return normalize(d, 0.4); },
  click(sr) { const d = buf(sr, 0.05); noise(d, sr, { length: 0.02, amp: 1, decay: 220, seed: 5, k: 0.85 }); tone(d, sr, { freq: 2300, length: 0.02, amp: 0.5, decay: 180, attack: 0.0005, release: 0.004 }); return normalize(d, 0.36); },
  dial(sr) { const d = buf(sr, 0.22); thock(d, sr, 700, 0, 1); thock(d, sr, 900, 0.05, 0.4); return normalize(d, 0.3); },
  // the Syrup Sea
  valve(sr) { const d = buf(sr, 0.8); for (let i = 0; i < 5; i++) tone(d, sr, { freq: (t) => 380 + i * 26 + 40 * Math.sin(t * 30), start: i * 0.1, length: 0.09, amp: 0.28, attack: 0.01, release: 0.03, harmonics: [1, 0.6, 0.5] }); thock(d, sr, 170, 0.55, 1); return normalize(d, 0.34); },
  heat(sr) { const d = buf(sr, 1.6), r = rng(70); noise(d, sr, { length: 1.5, amp: 0.8, seed: 71, k: 0.45, env: swell(1.5) }); for (let i = 0; i < 12; i++) glug(d, sr, 0.1 + r() * 1.2, 110 + r() * 90, 0.4); return normalize(d, 0.34); },
  cold(sr) { const d = buf(sr, 1.5), r = rng(74); noise(d, sr, { length: 1.4, amp: 0.4, seed: 75, k: 0.7, env: swell(1.4) }); for (let i = 0; i < 9; i++) bell(d, sr, 1500 + r() * 1700, r() * 1.0, 0.12, 0.3); return normalize(d, 0.26); },
  slide(sr) { const d = buf(sr, 1.5); noise(d, sr, { length: 1.4, amp: 1.2, seed: 80, k: 0.035, env: swell(1.4) }); tone(d, sr, { freq: (t) => 52 + 6 * Math.sin(t * 9), length: 1.35, amp: 0.45, attack: 0.2, release: 0.3, harmonics: [1, 0.5, 0.3] }); thock(d, sr, 74, 1.26, 0.9); return normalize(d, 0.46); },
  mountain(sr) { const d = buf(sr, 2.6); noise(d, sr, { length: 2.4, amp: 1.4, seed: 84, k: 0.05, env: (t) => Math.min(1, t * 3) * Math.exp(-Math.max(0, t - 1.1) * 2.4) }); tone(d, sr, { freq: (t) => 44 + 26 * t, length: 1.7, amp: 0.8, attack: 0.1, release: 0.6, harmonics: [1, 0.7, 0.5, 0.25] }); rubble(d, sr, 0.1, 1.9, 40, 86, 0.6); return normalize(d, 0.62); },
  splash(sr) { const d = buf(sr, 1.4); thock(d, sr, 60, 0, 1.8); noise(d, sr, { start: 0.02, length: 0.5, amp: 0.7, decay: 9, seed: 88, k: 0.1 }); [0.3, 0.46, 0.64, 0.86].forEach((s, i) => glug(d, sr, s, 120 + i * 34, 0.9)); return normalize(d, 0.56); },
  stir(sr) { const d = buf(sr, 1.9), r = rng(90); for (let i = 0; i < 17; i++) glug(d, sr, i * 0.095, 90 + r() * 70 + i * 5, 0.8); noise(d, sr, { length: 1.7, amp: 0.5, seed: 91, k: 0.07, env: swell(1.7) }); return normalize(d, 0.42); },
  lever(sr) { const d = buf(sr, 0.9); tone(d, sr, { freq: (t) => 200 + 70 * Math.sin(t * 9), length: 0.35, amp: 0.14, attack: 0.05, release: 0.1, harmonics: [1, 0.7, 0.5] }); thock(d, sr, 120, 0.38, 1.4); thock(d, sr, 640, 0.4, 0.6); return normalize(d, 0.46); },
  flap(sr) { const d = buf(sr, 0.7); thock(d, sr, 210, 0, 0.8); thock(d, sr, 130, 0.34, 1.4); thock(d, sr, 190, 0.45, 0.5); return normalize(d, 0.42); },
  // the model
  clay(sr) { const d = buf(sr, 0.3); noise(d, sr, { length: 0.14, amp: 0.8, seed: 96, k: 0.14, env: swell(0.14) }); thock(d, sr, 130, 0.05, 0.9); return normalize(d, 0.3); },
  pour(sr) { const d = buf(sr, 2.4), r = rng(98); for (let i = 0; i < 24; i++) glug(d, sr, i * 0.09 + r() * 0.03, 170 + r() * 130, 0.4 * (1 - i / 34)); noise(d, sr, { length: 2.2, amp: 0.2, seed: 99, k: 0.12, env: swell(2.2) }); return normalize(d, 0.26); },
  // the real thing
  siren(sr) { const d = buf(sr, 4.4), f = (t) => 180 + 430 * Math.min(1, t / 1.5) * (t > 2.5 ? Math.max(0.12, 1 - (t - 2.5) / 2) : 1); tone(d, sr, { freq: f, length: 4.2, amp: 0.6, attack: 0.25, release: 0.7, harmonics: [1, 0.55, 0.4, 0.2, 0.1] }); noise(d, sr, { length: 4.2, amp: 0.25, seed: 102, k: 0.2, env: swell(4.2) }); return normalize(d, 0.4); },
  pump(sr) { const d = buf(sr, 0.9); tone(d, sr, { freq: (t) => 300 + 80 * Math.sin(t * 10), length: 0.28, amp: 0.1, attack: 0.03, release: 0.08, harmonics: [1, 0.6, 0.5] }); noise(d, sr, { start: 0.12, length: 0.6, amp: 0.7, seed: 106, k: 0.22, env: swell(0.6) }); thock(d, sr, 100, 0.02, 0.8); return normalize(d, 0.3); },
  jet(sr) { const d = buf(sr, 2.4); noise(d, sr, { length: 2.4, amp: 0.9, seed: 108, k: 0.6, env: () => 1 }); noise(d, sr, { length: 2.4, amp: 1.2, seed: 109, k: 0.09, env: (t) => 0.8 + 0.2 * Math.sin(t * 15.7) }); return normalize(seamless(d, sr, 0.3), 0.26); },
  grab(sr) { const d = buf(sr, 0.4); thock(d, sr, 420, 0, 1); thock(d, sr, 260, 0.07, 0.8); return normalize(d, 0.36); },
  lava(sr) { const d = buf(sr, 5), r = rng(112); noise(d, sr, { length: 5, amp: 1.5, seed: 113, k: 0.03, env: (t) => 0.75 + 0.25 * Math.sin(t * 2.51) }); for (let i = 0; i < 22; i++) { const s = r() * 4.6; glug(d, sr, s, 48 + r() * 40, 0.5); if (i % 2) noise(d, sr, { start: s, length: 0.05, amp: 0.5, decay: 60, seed: 200 + i, k: 0.6 }); } return normalize(seamless(d, sr, 0.5), 0.4); },
  steam(sr) { const d = buf(sr, 2.4); noise(d, sr, { length: 2.4, amp: 1, seed: 116, k: 0.7, env: () => 1 }); return normalize(seamless(d, sr, 0.3), 0.18); },
  black(sr) { const d = buf(sr, 2.2); noise(d, sr, { length: 2, amp: 1, decay: 1.9, seed: 118, k: 0.7 }); const r = rng(119); for (let i = 0; i < 16; i++) thock(d, sr, 500 + r() * 900, 0.1 + r() * 1.4, 0.35 * (1 - i / 20)); thock(d, sr, 84, 0.02, 1.2); return normalize(d, 0.46); },
  spill(sr) { const d = buf(sr, 1.8), r = rng(121); for (let i = 0; i < 11; i++) glug(d, sr, r() * 1.2, 44 + r() * 36, 1); noise(d, sr, { length: 1.7, amp: 1.2, seed: 122, k: 0.04, env: swell(1.7) }); return normalize(d, 0.5); },
  pier(sr) { const d = buf(sr, 6.4); noise(d, sr, { length: 6.2, amp: 0.9, seed: 126, k: 0.6, env: (t, k) => Math.min(1, t * 1.6) * (1 - k) ** 0.8 }); noise(d, sr, { length: 6.2, amp: 2, seed: 127, k: 0.03, env: (t, k) => Math.min(1, t) * (1 - k) }); rubble(d, sr, 0.3, 4, 34, 128, 0.35); return normalize(d, 0.56); },
  // the boat
  horn(sr) { const d = buf(sr, 2.6); for (const n of [43, 50]) for (const [s, l] of [[0, 0.5], [0.7, 1.6]]) tone(d, sr, { freq: hz(n), start: s, length: l, amp: 0.5, attack: 0.06, release: 0.22, harmonics: [1, 0.8, 0.6, 0.45, 0.25, 0.12] }); return normalize(d, 0.42); },
  bell(sr) { const d = buf(sr, 3); for (const s of [0, 0.42]) bell(d, sr, 880, s, 0.8, 2.4); return normalize(d, 0.46); },
  clink(sr) { const d = buf(sr, 0.9); bell(d, sr, 1660, 0, 0.7, 0.8); bell(d, sr, 2210, 0.05, 0.3, 0.5); thock(d, sr, 240, 0, 0.6); return normalize(d, 0.38); },
  ida(sr) { const d = buf(sr, 1.5); shout(d, sr, [[67, 0, 0.17], [71, 0.19, 0.14], [69, 0.35, 0.22, -1], [74, 0.62, 0.17], [72, 0.82, 0.4, -4]]); return normalize(d, 0.3); },
  bram(sr) { const d = buf(sr, 1.6); shout(d, sr, [[46, 0, 0.2], [46, 0.23, 0.13], [50, 0.39, 0.25, 1], [48, 0.69, 0.17], [43, 0.89, 0.5, -3]]); return normalize(d, 0.36); },
  laugh(sr) { const d = buf(sr, 2.2); for (let i = 0; i < 6; i++) shout(d, sr, [[50 - i * 0.7, i * 0.23, 0.13, -2]], 0.5); for (let i = 0; i < 7; i++) shout(d, sr, [[74 - i * 0.6, 0.35 + i * 0.2, 0.1, -2]], 0.32); return normalize(d, 0.36); },
  // hands, and news
  take(sr) { const d = buf(sr, 0.24); noise(d, sr, { length: 0.16, amp: 0.6, seed: 25, k: 0.28, env: swell(0.16) }); thock(d, sr, 380, 0.02, 0.7); return normalize(d, 0.26); },
  put(sr) { const d = buf(sr, 0.3); thock(d, sr, 170, 0, 1.1); noise(d, sr, { length: 0.07, amp: 0.5, decay: 40, seed: 26, k: 0.2 }); return normalize(d, 0.32); },
  page(sr) { const d = buf(sr, 0.35); noise(d, sr, { length: 0.3, amp: 1, seed: 29, k: 0.7, env: swell(0.3) }); return normalize(d, 0.22); },
  no(sr) { const d = buf(sr, 0.6); for (const [n, s] of [[50, 0], [45, 0.16]]) tone(d, sr, { freq: hz(n), start: s, length: 0.24, amp: 0.7, attack: 0.01, release: 0.08, harmonics: [1, 0.7, 0.4, 0.25] }); return normalize(d, 0.28); },
  good(sr) { const d = buf(sr, 2.2); [[60, 0], [64, 0.1], [67, 0.2], [72, 0.32], [76, 0.46]].forEach(([n, s]) => { pluck(d, sr, hz(n), s, 0.8); pluck(d, sr, hz(n - 12), s + 0.02, 0.4); }); return normalize(d, 0.46); },
  win(sr) { const d = buf(sr, 5); [[60, 0], [64, 0.18], [67, 0.36], [72, 0.6], [71, 0.98], [72, 1.18], [76, 1.5], [79, 2.0], [84, 2.4]].forEach(([n, s]) => { for (const k of [0, -12, -5]) tone(d, sr, { freq: hz(n + k), start: s, length: s > 2.2 ? 2.2 : 0.36, amp: k ? 0.2 : 0.4, attack: 0.02, release: 0.16, harmonics: [0.7, 1, 0.6, 0.35, 0.18] }); }); return normalize(d, 0.42); },
  // the place itself
  shore(sr) { const d = buf(sr, 12), r = rng(130); for (let i = 0; i < 3; i++) noise(d, sr, { start: i * 4, length: 4, amp: 0.8, seed: 131 + i, k: 0.2, env: (t) => 0.12 + 0.88 * Math.sin(Math.PI * Math.min(1, t / 4)) ** 3 }); noise(d, sr, { length: 12, amp: 1.2, seed: 140, k: 0.03, env: () => 0.6 }); for (let i = 0; i < 7; i++) { const s = r() * 10.8, f = 1500 + r() * 500; for (let j = 0; j < 3; j++) tone(d, sr, { freq: (t) => f + 420 * Math.sin(Math.min(1, t * 4) * Math.PI), start: s + j * 0.26, length: 0.2, amp: 0.045, attack: 0.03, release: 0.06, harmonics: [1, 0.5, 0.25] }); } return normalize(seamless(d, sr, 1), 0.26); },
  indoors(sr) { const d = buf(sr, 8); noise(d, sr, { length: 8, amp: 1, seed: 146, k: 0.012, env: (t) => 0.7 + 0.3 * Math.sin(t * 0.785) }); for (let i = 0; i < 7; i++) thock(d, sr, 1700, 0.4 + i, 0.012); return normalize(seamless(d, sr, 1), 0.1); },
  crack(sr) { const d = buf(sr, 6), r = rng(150); noise(d, sr, { length: 6, amp: 0.5, seed: 151, k: 0.6, env: (t) => 0.5 + 0.5 * Math.sin(t * 2.094) ** 2 }); noise(d, sr, { length: 6, amp: 1.2, seed: 152, k: 0.03, env: () => 1 }); for (let i = 0; i < 9; i++) glug(d, sr, r() * 5.5, 60 + r() * 50, 0.3); return normalize(seamless(d, sr, 0.6), 0.22); },
  syrup(sr) { const d = buf(sr, 7), r = rng(156); for (let i = 0; i < 17; i++) glug(d, sr, r() * 6.6, 70 + r() * 90, 0.3 + r() * 0.4); noise(d, sr, { length: 7, amp: 0.7, seed: 157, k: 0.02, env: () => 1 }); return normalize(seamless(d, sr, 0.5), 0.24); },
};
export function registerSounds(audio) { for (const [name, generate] of Object.entries(SOUNDS)) audio.register(`nf-${name}`, synth(generate)); }
