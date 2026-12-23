// Take With Tea's sounds, all synthesized (no sound files): a parlor clock and a coal fire, four engines
// that each work in their own way, a house that hums, a doorbell, and a tune on a slightly flat harmonium.
import { synth } from '../../audio-synth.js';
import { rng, buf, normalize, tone, noise, seamless, swell, pluck, bell, thock } from '../sound-kit.js';

const TAU = Math.PI * 2;
// ---------- Loops ----------
export function clock(sr) { const d = buf(sr, 4); for (let i = 0; i < 4; i++) thock(d, sr, i % 2 ? 900 : 1150, i, i % 2 ? 0.55 : 0.7); return normalize(d, 0.3); }
export function fire(sr) { const d = buf(sr, 6.4), r = rng(6); noise(d, sr, { length: 6.4, amp: 0.5, seed: 14, k: 0.04, env: (t) => 0.7 + 0.3 * Math.sin(t * 2.1) }); for (let i = 0; i < 34; i++) noise(d, sr, { start: r() * 6.1, length: 0.03 + r() * 0.05, amp: 0.4 + r() * 0.7, seed: 40 + i, k: 0.8, env: (t) => Math.exp(-t * 90) }); return normalize(seamless(d, sr, 0.4), 0.4); }
export function lab(sr) { const d = buf(sr, 8.4), r = rng(18); tone(d, sr, { freq: 55, length: 8.4, amp: 0.35, harmonics: [1, 0.4, 0.2], release: 0.001 }); noise(d, sr, { length: 8.4, amp: 0.25, seed: 9, k: 0.08, env: (t) => 0.6 + 0.4 * Math.sin(t * 1.3) }); for (let i = 0; i < 26; i++) { const f = 260 + r() * 420; tone(d, sr, { freq: (t) => f + 900 * t, start: r() * 8, length: 0.09, amp: 0.5, attack: 0.01, release: 0.05, harmonics: [1, 0.2] }); } return normalize(seamless(d, sr, 0.4), 0.4); }
export function hum(sr) { const d = buf(sr, 5.4); tone(d, sr, { freq: 98, length: 5.4, amp: 0.7, harmonics: [1, 0.7, 0.5, 0.35, 0.2], release: 0.001, vib: 0.006, rate: 5 }); tone(d, sr, { freq: 147.4, length: 5.4, amp: 0.4, harmonics: [1, 0.5, 0.3], release: 0.001 }); return normalize(seamless(d, sr, 0.4), 0.42); }
// The four engines at work, five seconds each
export function engine0(sr) { const d = buf(sr, 5), r = rng(5); noise(d, sr, { length: 4.9, amp: 0.4, seed: 3, k: 0.18, env: (t) => swell(4.9)(t) }); for (let i = 0; i < 34; i++) { const f = 220 + r() * 300; tone(d, sr, { freq: (t) => f + 1300 * t, start: 0.1 + i * 0.14, length: 0.1, amp: 0.8, attack: 0.01, release: 0.05, harmonics: [1, 0.25] }); } return normalize(d, 0.46); }
export function engine1(sr) { const d = buf(sr, 5); noise(d, sr, { length: 4.9, amp: 1, seed: 11, k: 0.055, env: (t) => swell(4.9)(t) * (0.75 + 0.25 * Math.sin(t * 31)) }); tone(d, sr, { freq: (t) => 70 + 18 * Math.sin(t * 1.3), length: 4.9, amp: 0.4, attack: 0.5, release: 0.8, harmonics: [1, 0.6, 0.3] }); return normalize(d, 0.5); }
export function engine2(sr) { const d = buf(sr, 5); for (let i = 0; i < 26; i++) { noise(d, sr, { start: 0.08 + i * 0.185, length: 0.12, amp: 0.8, seed: 60 + i, k: 0.7, env: swell(0.12) }); if (i % 2) thock(d, sr, 420, 0.1 + i * 0.185, 0.5); } return normalize(d, 0.44); }
export function engine3(sr) { const d = buf(sr, 5), r = rng(12); noise(d, sr, { length: 4.9, amp: 0.4, seed: 21, k: 0.4, env: (t) => swell(4.9)(t) * (0.6 + 0.4 * Math.sin(t * 2.6)) }); for (let i = 0; i < 26; i++) bell(d, sr, 2100 + r() * 2300, 0.1 + r() * 4.2, 0.25, 0.35); return normalize(d, 0.42); }

// ---------- Once ----------
export function click(sr) { const d = buf(sr, 0.18); thock(d, sr, 760, 0, 0.7); return normalize(d, 0.38); }
export function wood(sr) { const d = buf(sr, 0.35); thock(d, sr, 210, 0, 1); thock(d, sr, 170, 0.07, 0.5); return normalize(d, 0.5); }
export function page(sr) { const d = buf(sr, 0.35); noise(d, sr, { length: 0.3, amp: 1, seed: 29, k: 0.7, env: swell(0.3) }); return normalize(d, 0.3); }
export function card(sr) { const d = buf(sr, 0.14); noise(d, sr, { length: 0.08, amp: 1, seed: 7, k: 0.9, env: swell(0.08) }); thock(d, sr, 1200, 0.05, 0.4); return normalize(d, 0.32); }
export function no(sr) { const d = buf(sr, 1); tone(d, sr, { freq: (t) => 330 - 60 * t, length: 0.26, amp: 0.6, attack: 0.02, harmonics: [1, 0.6, 0.4, 0.3, 0.2] }); tone(d, sr, { freq: (t) => 262 - 110 * t, start: 0.3, length: 0.5, amp: 0.6, attack: 0.02, harmonics: [1, 0.6, 0.4, 0.3, 0.2] }); return normalize(d, 0.36); }
export function good(sr) { const d = buf(sr, 2.2); [392, 494, 587, 784, 988].forEach((f, i) => bell(d, sr, f, i * 0.1, 0.45)); return normalize(d, 0.42); }
export function ding(sr) { const d = buf(sr, 1.3); bell(d, sr, 1760, 0, 0.7); bell(d, sr, 2349, 0.02, 0.35); return normalize(d, 0.42); }
export function pour(sr) { const d = buf(sr, 1.3), r = rng(8); noise(d, sr, { length: 1.1, amp: 0.35, seed: 31, k: 0.35, env: swell(1.1) }); for (let i = 0; i < 15; i++) { const f = 320 + i * 42 + r() * 60; tone(d, sr, { freq: (t) => f + 500 * t, start: 0.04 + i * 0.07, length: 0.09, amp: 0.6, attack: 0.01, release: 0.04, harmonics: [1, 0.2] }); } return normalize(d, 0.42); }
export function clink(sr) { const d = buf(sr, 0.7); bell(d, sr, 2637, 0, 0.6, 0.4); bell(d, sr, 3520, 0.05, 0.3, 0.3); return normalize(d, 0.36); }
export function drink(sr) { const d = buf(sr, 2.1); for (let i = 0; i < 3; i++) tone(d, sr, { freq: (t) => 190 + 340 * t, start: i * 0.2, length: 0.13, amp: 0.7, attack: 0.02, release: 0.05, harmonics: [1, 0.4, 0.15] }); [659, 880, 1109, 1480, 1976].forEach((f, i) => bell(d, sr, f, 0.65 + i * 0.07, 0.35, 0.8)); return normalize(d, 0.42); }
export function wearoff(sr) { const d = buf(sr, 1.2); [988, 784, 587].forEach((f, i) => bell(d, sr, f, i * 0.12, 0.4, 0.6)); return normalize(d, 0.36); }
export function slide(sr) { const d = buf(sr, 3); noise(d, sr, { length: 2.6, amp: 0.9, seed: 13, k: 0.07, env: (t) => swell(2.6)(t) * (0.75 + 0.25 * Math.sin(t * 44)) }); thock(d, sr, 110, 0, 1); thock(d, sr, 95, 2.55, 1.1); return normalize(d, 0.52); }
export function turn(sr) { const d = buf(sr, 1.7); noise(d, sr, { length: 1.25, amp: 0.8, seed: 25, k: 0.06, env: swell(1.25) }); for (let i = 0; i < 9; i++) thock(d, sr, 300 + (i % 2) * 60, 0.06 + i * 0.13, 0.35); thock(d, sr, 100, 1.22, 1.2); return normalize(d, 0.5); }
export function lever(sr) { const d = buf(sr, 0.6); thock(d, sr, 340, 0, 0.6); for (let i = 0; i < 5; i++) thock(d, sr, 620, 0.06 + i * 0.045, 0.3); thock(d, sr, 170, 0.32, 1); return normalize(d, 0.5); }
export function doorbell(sr) { const d = buf(sr, 3); for (const [s, f] of [[0, 988], [0.5, 784], [1.25, 988], [1.75, 784]]) { bell(d, sr, f, s, 0.7, 1.1); bell(d, sr, f * 2.01, s, 0.25, 0.6); } return normalize(d, 0.5); }
export function door(sr) { const d = buf(sr, 1.6); tone(d, sr, { freq: (t) => 270 + 90 * Math.sin(t * 7) + 60 * t, length: 0.9, amp: 0.25, attack: 0.1, release: 0.2, harmonics: [1, 0.8, 0.6, 0.5, 0.3] }); thock(d, sr, 120, 0, 1); thock(d, sr, 105, 1.15, 0.9); return normalize(d, 0.46); }
export function steps(sr) { const d = buf(sr, 1.6); for (let i = 0; i < 4; i++) thock(d, sr, i % 2 ? 520 : 560, i * 0.36, 0.7); return normalize(d, 0.36); }
export function pot(sr) { const d = buf(sr, 1.1), r = rng(31); for (let i = 0; i < 8; i++) tone(d, sr, { freq: (t) => 520 + r() * 8 + 210 * Math.sin(i * 2.1) + 130 * Math.sin(t * 38), start: i * 0.115, length: 0.1, amp: 0.6, attack: 0.012, release: 0.03, harmonics: [1, 0.5, 0.3, 0.1] }); bell(d, sr, 2093, 0.95, 0.2, 0.2); return normalize(d, 0.4); }
export function pym(sr) { const d = buf(sr, 1.2), r = rng(17); for (let i = 0; i < 7; i++) tone(d, sr, { freq: (t) => 390 + r() * 8 + 90 * Math.sin(i * 1.7) + 40 * Math.sin(t * 30), start: i * 0.15, length: 0.13, amp: 0.6, attack: 0.02, release: 0.04, harmonics: [1, 0.8, 0.6, 0.35, 0.2] }); return normalize(d, 0.4); }
export function whirr(sr) { const d = buf(sr, 1.1); for (let i = 0; i < 16; i++) thock(d, sr, 900 + (i % 3) * 120, i * 0.05, 0.3); bell(d, sr, 1319, 0.85, 0.3, 0.3); return normalize(d, 0.36); }
export function meow(sr) { const d = buf(sr, 0.9); tone(d, sr, { freq: (t) => 520 + 330 * Math.sin(Math.min(1, t / 0.7) * Math.PI), length: 0.7, amp: 0.7, attack: 0.07, release: 0.2, harmonics: [1, 0.7, 0.55, 0.3, 0.15], vib: 0.01, rate: 7 }); return normalize(d, 0.36); }
export function jump(sr) { const d = buf(sr, 1.4); tone(d, sr, { freq: (t) => 300 + 900 * t, length: 0.7, amp: 0.4, attack: 0.03, release: 0.4, harmonics: [1, 0.3] }); [1319, 1760, 2217].forEach((f, i) => bell(d, sr, f, 0.1 + i * 0.09, 0.25, 0.5)); return normalize(d, 0.36); }
export function ghost(sr) { const d = buf(sr, 1.5); noise(d, sr, { length: 1.3, amp: 0.7, seed: 77, k: 0.3, env: swell(1.3) }); tone(d, sr, { freq: (t) => 700 - 200 * t, length: 1.2, amp: 0.2, attack: 0.3, release: 0.5 }); return normalize(d, 0.34); }
export function pop(sr) { const d = buf(sr, 2.4); tone(d, sr, { freq: (t) => 240 + 1500 * Math.min(1, t * 9), length: 0.13, amp: 1, attack: 0.004, release: 0.05, harmonics: [1, 0.3] }); [784, 988, 1175, 1568, 1976, 2349].forEach((f, i) => bell(d, sr, f, 0.16 + i * 0.06, 0.35, 1)); return normalize(d, 0.5); }
export function jolt(sr) { const d = buf(sr, 1.5), r = rng(2); thock(d, sr, 80, 0, 1.6); for (let i = 0; i < 14; i++) (i % 2 ? bell(d, sr, 1800 + r() * 1800, 0.06 + r() * 0.8, 0.25, 0.2) : thock(d, sr, 200 + r() * 300, 0.05 + r() * 0.7, 0.5)); return normalize(d, 0.52); }
// A waltz for one harmonium and somebody who's glad to have hands again
export function finale(sr) {
  const d = buf(sr, 15.5), q = 0.36, reed = (f, at, len, amp) => tone(d, sr, { freq: f, start: at, length: len, amp, attack: 0.05, release: 0.12, harmonics: [1, 0.55, 0.45, 0.22, 0.16, 0.08], vib: 0.004, rate: 5.5 });
  [[0, 587], [2, 659], [3, 740], [5, 880], [6, 784], [8, 659], [9, 587], [12, 494], [14, 587], [15, 659], [17, 784], [18, 740], [20, 587], [21, 659], [24, 880], [26, 988], [27, 1109], [29, 1175], [30, 1109], [32, 880], [33, 784], [35, 659], [36, 740], [37, 659], [38, 587]].forEach(([b, f], i, a) => reed(f, b * q, ((a[i + 1]?.[0] ?? 41.5) - b) * q * 0.95, 0.5));
  [[146.8, 370, 440], [146.8, 370, 440], [196, 392, 494], [146.8, 370, 440], [196, 392, 494], [146.8, 370, 440], [164.8, 392, 494], [220, 392, 554], [146.8, 370, 440], [185, 440, 554], [196, 494, 587], [220, 392, 554], [146.8, 370, 440]].forEach(([lo, a, b], i) => { const t = i * 3 * q; pluck(d, sr, lo, t, 0.55, 0.8); for (const k of [1, 2]) for (const f of [a, b]) reed(f, t + k * q, q * 0.4, 0.13); });
  [587, 740, 880, 1175].forEach((f, i) => bell(d, sr, f, 41.6 * q + i * 0.06, 0.4, 1)); void TAU;
  return normalize(d, 0.46);
}

export const SOUNDS = { clock, fire, lab, hum, engine0, engine1, engine2, engine3, click, wood, page, card, no, good, ding, pour, clink, drink, wearoff, slide, turn, lever, doorbell, door, steps, pot, pym, whirr, meow, jump, ghost, pop, jolt, finale };
export function registerSounds(audio) { for (const [name, generate] of Object.entries(SOUNDS)) audio.register(`tt-${name}`, synth(generate)); }
