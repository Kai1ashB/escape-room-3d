// The Long Time-Out's sounds, all synthesized (no sound files): a ball on maple, a rim, a net, a gym organ, forty
// percolators, and a whole town that has waited thirty-one years to stamp its feet.
import { synth } from '../../audio-synth.js';
import { rng, buf, normalize, tone, noise, seamless, swell, pluck, bell, thock } from '../sound-kit.js';

const hz = (n) => 440 * 2 ** ((n - 69) / 12);
const boom = (d, sr, f, start, amp, decay = 16, length = 0.3) => tone(d, sr, { freq: (t) => f * (1 + 0.5 * Math.exp(-t * 60)), start, length, amp, decay, attack: 0.001, harmonics: [1, 0.4, 0.16] });
const organ = (d, sr, n, start, length, amp = 0.2) => { for (const [k, a] of [[1, 1], [2, 0.6], [3, 0.3], [4, 0.28], [6, 0.1]]) tone(d, sr, { freq: hz(n) * k, start, length, amp: amp * a, attack: 0.012, release: 0.05, vib: 0.004, rate: 6.4 }); };

// ---------- A ball ----------
export function bounce(sr) { const d = buf(sr, 0.5); boom(d, sr, 118, 0, 1); boom(d, sr, 236, 0, 0.3, 26); noise(d, sr, { length: 0.02, amp: 0.5, decay: 140, seed: 3, k: 0.5 }); tone(d, sr, { freq: 930, length: 0.12, amp: 0.07, decay: 40 }); return normalize(d, 0.6); }
export function flat(sr) { const d = buf(sr, 0.5); boom(d, sr, 84, 0, 0.8, 26); noise(d, sr, { length: 0.16, amp: 0.8, decay: 22, seed: 6, k: 0.2 }); return normalize(d, 0.5); }
export function dead(sr) { const d = buf(sr, 0.7); boom(d, sr, 66, 0, 1.2, 14, 0.5); noise(d, sr, { length: 0.09, amp: 0.6, decay: 40, seed: 7, k: 0.12 }); thock(d, sr, 170, 0.012, 0.5); return normalize(d, 0.62); }
export function rim(sr) { const d = buf(sr, 1.1); for (const [f, a] of [[392, 1], [611, 0.7], [1043, 0.4], [1720, 0.2]]) tone(d, sr, { freq: f, length: 1, amp: a * 0.5, decay: 9 + f / 300, attack: 0.001, vib: 0.006, rate: 24 }); boom(d, sr, 150, 0, 0.5, 30); return normalize(d, 0.42); }
export function glass(sr) { const d = buf(sr, 0.5); boom(d, sr, 205, 0, 1, 20); noise(d, sr, { length: 0.05, amp: 0.4, decay: 70, seed: 11, k: 0.4 }); tone(d, sr, { freq: 512, length: 0.2, amp: 0.2, decay: 22 }); return normalize(d, 0.5); }
export function swish(sr) { const d = buf(sr, 0.6); noise(d, sr, { length: 0.34, amp: 1, seed: 19, k: 0.62, env: (t) => Math.sin(Math.min(1, t / 0.34) * Math.PI) ** 1.6 }); noise(d, sr, { start: 0.05, length: 0.3, amp: 0.5, seed: 4, k: 0.24, env: swell(0.3) }); return normalize(d, 0.46); }
export function toss(sr) { const d = buf(sr, 0.3); noise(d, sr, { length: 0.22, amp: 1, seed: 27, k: 0.34, env: swell(0.22) }); return normalize(d, 0.24); }
export function grab(sr) { const d = buf(sr, 0.22); noise(d, sr, { length: 0.07, amp: 0.8, decay: 50, seed: 15, k: 0.4 }); boom(d, sr, 190, 0, 0.6, 34); return normalize(d, 0.4); }
export function sock(sr) { const d = buf(sr, 0.3); noise(d, sr, { length: 0.16, amp: 1, decay: 26, seed: 21, k: 0.14 }); return normalize(d, 0.36); }
export function pump(sr) { const d = buf(sr, 0.7); noise(d, sr, { length: 0.3, amp: 1, seed: 33, k: 0.5, env: (t) => Math.min(1, t * 20) * Math.exp(-t * 6) }); thock(d, sr, 240, 0.3, 0.6); noise(d, sr, { start: 0.36, length: 0.2, amp: 0.4, seed: 34, k: 0.3, env: swell(0.2) }); return normalize(d, 0.4); }
export function hiss(sr) { const d = buf(sr, 0.8); noise(d, sr, { length: 0.6, amp: 1, seed: 36, k: 0.9, env: (t) => Math.exp(-t * 5) }); return normalize(d, 0.3); }

// ---------- The building ----------
export function click(sr) { const d = buf(sr, 0.16); thock(d, sr, 900, 0, 0.7); return normalize(d, 0.34); }
export function magnet(sr) { const d = buf(sr, 0.2); thock(d, sr, 640, 0, 0.9); thock(d, sr, 1300, 0.01, 0.3); return normalize(d, 0.4); }
export function page(sr) { const d = buf(sr, 0.35); noise(d, sr, { length: 0.3, amp: 1, seed: 29, k: 0.7, env: swell(0.3) }); return normalize(d, 0.3); }
export function hanger(sr) { const d = buf(sr, 0.6); noise(d, sr, { length: 0.2, amp: 0.6, seed: 8, k: 0.3, env: swell(0.2) }); for (const [t, f] of [[0.08, 2300], [0.13, 2750]]) tone(d, sr, { freq: f, start: t, length: 0.3, amp: 0.2, decay: 14 }); return normalize(d, 0.3); }
export function no(sr) { const d = buf(sr, 0.7); for (const [t, n] of [[0, 58], [0.2, 53]]) organ(d, sr, n, t, 0.2, 0.4); return normalize(d, 0.36); }
export function good(sr) { const d = buf(sr, 1.9); [[0, 67], [0.14, 72], [0.28, 76], [0.42, 79], [0.7, 76], [0.84, 79]].forEach(([t, n], i) => organ(d, sr, n, t, i === 5 ? 0.8 : 0.13, 0.34)); organ(d, sr, 60, 0.84, 0.8, 0.2); organ(d, sr, 64, 0.84, 0.8, 0.18); return normalize(d, 0.42); }
export function lever(sr) { const d = buf(sr, 0.6); thock(d, sr, 300, 0, 0.8); for (let i = 0; i < 4; i++) thock(d, sr, 560, 0.06 + i * 0.05, 0.3); thock(d, sr, 130, 0.3, 1.2); return normalize(d, 0.5); }
export function slide(sr) { const d = buf(sr, 1.5), r = rng(5); noise(d, sr, { length: 1.1, amp: 0.7, seed: 41, k: 0.12, env: swell(1.1) }); for (let i = 0; i < 10; i++) thock(d, sr, 150 + r() * 130, 0.06 + i * 0.1, 0.7); boom(d, sr, 70, 1.08, 1.1, 12); return normalize(d, 0.55); }
export function door(sr) { const d = buf(sr, 1.2); thock(d, sr, 420, 0, 0.9); tone(d, sr, { freq: (t) => 330 + 90 * Math.sin(t * 9), start: 0.16, length: 0.6, amp: 0.1, attack: 0.1, release: 0.2, harmonics: [1, 0.6, 0.5, 0.3] }); boom(d, sr, 90, 0.78, 0.9, 16); return normalize(d, 0.42); }
export function doors(sr) { const d = buf(sr, 1.6); for (const s of [0, 0.05]) { thock(d, sr, 260, s, 1); boom(d, sr, 78, s + 0.3, 1.1, 11, 0.6); } noise(d, sr, { start: 0.1, length: 1.3, amp: 0.5, seed: 44, k: 0.09, env: swell(1.3) }); return normalize(d, 0.55); }
export function horn(sr) { const d = buf(sr, 1.7); for (const [f, a] of [[196, 1], [247, 0.8], [98, 0.6]]) tone(d, sr, { freq: f, length: 1.45, amp: a * 0.4, attack: 0.012, release: 0.12, harmonics: [1, 0.9, 0.75, 0.62, 0.5, 0.4, 0.3, 0.22] }); return normalize(d, 0.5); }
export function whistle(sr) { const d = buf(sr, 0.9); tone(d, sr, { freq: (t) => 2350 + 140 * Math.sin(t * 200), length: 0.62, amp: 0.5, attack: 0.02, release: 0.08, harmonics: [1, 0.2] }); noise(d, sr, { length: 0.62, amp: 0.25, seed: 9, k: 0.8, env: swell(0.62) }); return normalize(d, 0.34); }
export function cloth(sr) { const d = buf(sr, 0.35); noise(d, sr, { length: 0.28, amp: 1, seed: 52, k: 0.2, env: swell(0.28) }); return normalize(d, 0.24); }
export function key(sr) { const d = buf(sr, 0.18); thock(d, sr, 1250, 0, 0.8); noise(d, sr, { length: 0.03, amp: 0.6, decay: 90, seed: 13, k: 0.8 }); thock(d, sr, 420, 0.03, 0.5); return normalize(d, 0.4); }
export function carriage(sr) { const d = buf(sr, 1.2); bell(d, sr, 1760, 0, 0.5, 0.9); for (let i = 0; i < 9; i++) thock(d, sr, 700, 0.3 + i * 0.035, 0.4); thock(d, sr, 260, 0.64, 0.9); return normalize(d, 0.4); }
export function ring(sr) { const d = buf(sr, 1.5); for (let i = 0; i < 22; i++) bell(d, sr, i % 2 ? 1180 : 1420, i * 0.045, 0.35, 0.18); return normalize(d, 0.32); }
export function pickup(sr) { const d = buf(sr, 0.5); thock(d, sr, 520, 0, 0.8); noise(d, sr, { start: 0.06, length: 0.36, amp: 0.3, seed: 61, k: 0.7, env: () => 0.7 }); return normalize(d, 0.32); }
export function drip(sr) { const d = buf(sr, 0.5); tone(d, sr, { freq: (t) => 900 + 1700 * Math.min(1, t * 14), length: 0.09, amp: 0.7, decay: 26 }); tone(d, sr, { freq: (t) => 640 + 900 * Math.min(1, t * 12), start: 0.07, length: 0.12, amp: 0.4, decay: 24 }); return normalize(d, 0.26); }
export function plink(sr) { const d = buf(sr, 0.4); bell(d, sr, 2093, 0, 0.5, 0.3); return normalize(d, 0.24); }
export function perk(sr) { const d = buf(sr, 6.4), r = rng(14); for (let i = 0; i < 70; i++) { const f = 240 + r() * 420; tone(d, sr, { freq: (t) => f * (1 + 3 * t), start: r() * 6.1, length: 0.07 + r() * 0.06, amp: 0.2 + r() * 0.4, attack: 0.008, release: 0.03 }); } noise(d, sr, { length: 6.4, amp: 0.2, seed: 71, k: 0.06, env: () => 0.7 }); return seamless(normalize(d, 0.26), sr); }
export function room(sr) { const d = buf(sr, 6.4); for (const [f, a] of [[60, 0.5], [120, 0.26], [180.6, 0.1]]) tone(d, sr, { freq: f, length: 6.4, amp: a, release: 0.001, attack: 0.001 }); noise(d, sr, { length: 6.4, amp: 0.5, seed: 81, k: 0.05, env: (t) => 0.7 + 0.2 * Math.sin(t * 0.98) }); return seamless(normalize(d, 0.13), sr); }

// ---------- People ----------
// Nobody here speaks in words, but you can hear who it is (the rate does the rest)
export function talk(sr) { const d = buf(sr, 1.4), r = rng(17); for (let i = 0; i < 9; i++) { const f = 215 + r() * 60 + 34 * Math.sin(i * 1.7); tone(d, sr, { freq: (t) => f + 22 * Math.sin(t * 24), start: i * 0.14, length: 0.125, amp: 0.6, attack: 0.014, release: 0.03, harmonics: [1, 0.8, 0.55, 0.36, 0.2] }); } return normalize(d, 0.36); }
export function harrumph(sr) { const d = buf(sr, 2.6); noise(d, sr, { length: 0.5, amp: 0.6, seed: 91, k: 0.16, env: swell(0.5) }); for (const [s, f] of [[0.1, 128], [0.55, 116]]) tone(d, sr, { freq: (t) => f + 9 * Math.sin(t * 44), start: s, length: 0.34, amp: 0.7, attack: 0.03, release: 0.08, harmonics: [1, 0.8, 0.7, 0.5, 0.4, 0.3] }); for (const [s, f, l] of [[1.2, 138, 0.42], [1.95, 176, 0.5]]) tone(d, sr, { freq: (t) => f - 20 * t, start: s, length: l, amp: 0.9, attack: 0.03, release: 0.14, harmonics: [1, 0.9, 0.7, 0.5, 0.36, 0.2] }); return normalize(d, 0.5); }
const people = (d, sr, len, amp, env, seed = 100) => { for (let i = 0; i < 5; i++) noise(d, sr, { length: len, amp: amp * (0.6 + i * 0.12), seed: seed + i * 7, k: 0.1 + i * 0.07, env: (t) => env(t) * (0.75 + 0.25 * Math.sin(t * (2.1 + i * 0.9) + i * 2)) }); };
export function crowd(sr) { const d = buf(sr, 8.4), r = rng(55); people(d, sr, 8.4, 0.5, () => 0.8); for (let i = 0; i < 46; i++) { const f = 170 + r() * 260; tone(d, sr, { freq: (t) => f + 25 * Math.sin(t * 20), start: r() * 8, length: 0.12 + r() * 0.2, amp: 0.05 + r() * 0.05, attack: 0.03, release: 0.05, harmonics: [1, 0.7, 0.4, 0.2] }); } return seamless(normalize(d, 0.22), sr); }
export function cheer(sr) { const d = buf(sr, 4.6), r = rng(66); people(d, sr, 4.6, 1, (t) => Math.min(1, t * 5) * Math.exp(-Math.max(0, t - 1.6) * 1.1), 140); for (let i = 0; i < 26; i++) { const f = 420 + r() * 520; tone(d, sr, { freq: (t) => f * (1 + 0.35 * Math.sin(Math.min(1, t * 2) * Math.PI)), start: r() * 1.8, length: 0.5 + r() * 0.5, amp: 0.07, attack: 0.06, release: 0.2, harmonics: [1, 0.6, 0.35] }); } return normalize(d, 0.55); }
export function aww(sr) { const d = buf(sr, 1.8); for (const f of [196, 233, 262, 294, 349]) tone(d, sr, { freq: (t) => f * (1.06 - 0.16 * Math.min(1, t)), length: 1.4, amp: 0.2, attack: 0.12, release: 0.4, harmonics: [1, 0.7, 0.35, 0.16], vib: 0.01, rate: 5 }); people(d, sr, 1.6, 0.35, swell(1.6), 180); return normalize(d, 0.36); }
// Stamp, stamp, clap: eight beats, over and over while the last four seconds are on
export function stomp(sr) { const d = buf(sr, 4); for (let b = 0; b < 4; b++) { for (const o of [0, 0.25]) for (const w of [0, 0.011, 0.023]) boom(d, sr, 62 + w * 400, b + o + w, 0.6, 15); for (const w of [0, 0.009, 0.019, 0.031]) noise(d, sr, { start: b + 0.5 + w, length: 0.13, amp: 0.4, decay: 34, seed: 7 + Math.round(w * 999), k: 0.42 }); } [[0, 48], [1, 48], [2, 53], [3, 55]].forEach(([t, n]) => { organ(d, sr, n, t, 0.22, 0.16); organ(d, sr, n + 12, t + 0.5, 0.12, 0.12); }); return normalize(d, 0.42); }
export function charge(sr) { const d = buf(sr, 2.4); [[0, 60, 0.13], [0.16, 65, 0.13], [0.32, 69, 0.13], [0.48, 72, 0.26], [0.8, 69, 0.13], [0.96, 72, 0.9]].forEach(([t, n, l]) => { organ(d, sr, n, t, l, 0.32); organ(d, sr, n + 12, t, l, 0.14); }); return normalize(d, 0.42); }
// Thirty-one years late: an organ, a drum and a very happy trombone
export function finale(sr) {
  const d = buf(sr, 17), slideTone = (n, t, len, amp = 0.28) => tone(d, sr, { freq: (q) => hz(n) * (0.94 + 0.06 * Math.min(1, q * 9)), start: t, length: len, amp, attack: 0.04, release: 0.1, harmonics: [1, 0.8, 0.6, 0.42, 0.28, 0.16], vib: 0.006, rate: 5.4 });
  [[0, 67, 0.4], [0.5, 67, 0.2], [0.75, 69, 0.2], [1, 71, 0.4], [1.5, 74, 0.9], [2.5, 71, 0.4], [3, 72, 0.4], [3.5, 69, 0.4], [4, 72, 0.4], [4.5, 76, 0.9], [5.5, 74, 0.4], [6, 71, 0.4], [6.5, 67, 0.4], [7, 69, 0.9], [8, 67, 0.4], [8.5, 67, 0.2], [8.75, 69, 0.2], [9, 71, 0.4], [9.5, 74, 0.9], [10.5, 79, 0.4], [11, 76, 0.4], [11.5, 72, 0.4], [12, 74, 0.4], [12.5, 71, 0.4], [13, 69, 0.4], [13.5, 66, 0.4], [14, 67, 2]].forEach(([t, n, l]) => { slideTone(n, t, l); pluck(d, sr, hz(n + 12), t, 0.1, 0.8); });
  [[55, 59, 62], [55, 59, 62], [60, 64, 67], [57, 60, 62], [55, 59, 62], [60, 64, 67], [62, 66, 69], [55, 59, 62]].forEach((c, b) => { for (let i = 0; i < 4; i++) { organ(d, sr, c[0] - 12 + (i % 2 ? 7 : 0), b * 2 + i * 0.5, 0.2, 0.2); for (const n of c) organ(d, sr, n, b * 2 + i * 0.5 + 0.25, 0.13, 0.08); } });
  for (let i = 0; i < 32; i++) { if (i % 2 === 0) boom(d, sr, 62, i / 2, 0.5, 14); else noise(d, sr, { start: i / 2, length: 0.12, amp: 0.2, decay: 32, seed: i, k: 0.5 }); }
  return normalize(d, 0.46);
}

export const SOUNDS = { bounce, flat, dead, rim, glass, swish, toss, grab, sock, pump, hiss, click, magnet, page, hanger, no, good, lever, slide, door, doors, horn, whistle, cloth, key, carriage, ring, pickup, drip, plink, perk, room, talk, harrumph, crowd, cheer, aww, stomp, charge, finale };
export function registerSounds(audio) { for (const [name, generate] of Object.entries(SOUNDS)) audio.register(`lt-${name}`, synth(generate)); }
