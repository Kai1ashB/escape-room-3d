// Wing It's sounds, all synthesized (no sound files): the south wind, a barn fan, nine birdsongs made from
// the same notes the strip chart draws, a crow, a hawk, a quail with a bell on, and two very loud cranes.
import { synth } from '../../audio-synth.js';
import { rng, buf, normalize, tone, noise, seamless, swell, pluck, bell, thock } from '../sound-kit.js';
import { SONGS } from './data.js';

const TAU = Math.PI * 2;
// ---------- Loops ----------
export function wind(sr) { const d = buf(sr, 12.4); noise(d, sr, { length: 12.4, amp: 0.8, seed: 12, k: 0.035, env: (t) => 0.55 + 0.3 * Math.sin(t * 0.9) * Math.sin(t * 0.37 + 1) }); noise(d, sr, { length: 12.4, amp: 0.1, seed: 5, k: 0.5, env: (t) => 0.4 + 0.6 * Math.max(0, Math.sin(t * 0.7 + 2)) }); return normalize(seamless(d, sr), 0.28); }
export function fan(sr) { const d = buf(sr, 3.3); noise(d, sr, { length: 3.3, amp: 0.7, seed: 8, k: 0.12, env: (t) => 0.7 + 0.3 * Math.sin(TAU * 14 * t) }); tone(d, sr, { freq: 70, length: 3.3, amp: 0.25, harmonics: [1, 0.6, 0.3], release: 0.001 }); return normalize(seamless(d, sr), 0.3); }
export function birds(sr) { const d = buf(sr, 14), r = rng(44); for (let i = 0; i < 15; i++) { const at = r() * 12.5, f = 2500 + r() * 2600, n = 2 + Math.floor(r() * 4); for (let k = 0; k < n; k++) tone(d, sr, { freq: (t) => f * (1 + 0.16 * Math.sin(t * 40 + k)) - t * 900, start: at + k * 0.13, length: 0.09, amp: 0.1 + r() * 0.2, attack: 0.01, release: 0.03 }); } return normalize(d, 0.13); }

// ---------- Songs ----------
export function song(sr, { notes }) {
  const d = buf(sr, notes.reduce((n, a) => n + a[0], 0) + 0.25); let t = 0;
  for (const [len, a, b, loud] of notes) {
    if (a) { const low = a < 1; tone(d, sr, { freq: (x) => 1000 * (a + (b - a) * Math.min(1, x / len)), start: t, length: len, amp: 0.25 + loud * 0.75, attack: low ? 0.04 : 0.012, release: low ? 0.06 : 0.025, harmonics: low ? [1, 0.35, 0.1] : [1, 0.12, 0.05], vib: low ? 0.006 : 0.012, rate: low ? 7 : 28 }); }
    t += len;
  }
  return normalize(d, 0.42);
}

// ---------- Once ----------
export function click(sr) { const d = buf(sr, 0.2); thock(d, sr, 640, 0, 0.7); return normalize(d, 0.4); }
export function wood(sr) { const d = buf(sr, 0.35); thock(d, sr, 230, 0, 1); thock(d, sr, 180, 0.07, 0.5); return normalize(d, 0.5); }
export function page(sr) { const d = buf(sr, 0.35); noise(d, sr, { length: 0.3, amp: 1, seed: 29, k: 0.7, env: swell(0.3) }); return normalize(d, 0.3); }
export function no(sr) { const d = buf(sr, 0.7); tone(d, sr, { freq: (t) => 420 - 170 * t, length: 0.22, amp: 0.6, attack: 0.02, harmonics: [1, 0.5, 0.35, 0.2] }); tone(d, sr, { freq: (t) => 330 - 170 * t, start: 0.26, length: 0.32, amp: 0.6, attack: 0.02, harmonics: [1, 0.5, 0.35, 0.2] }); return normalize(d, 0.34); }
export function good(sr) { const d = buf(sr, 2); [523, 659, 784, 1047, 1319].forEach((f, i) => pluck(d, sr, f, i * 0.09)); return normalize(d, 0.44); }
export function pin(sr) { const d = buf(sr, 1.8); bell(d, sr, 1480, 0, 0.5); bell(d, sr, 1976, 0.11, 0.35); return normalize(d, 0.4); }
export function flutter(sr) { const d = buf(sr, 0.8); noise(d, sr, { length: 0.7, amp: 1, seed: 3, k: 0.25, env: (t) => Math.max(0, Math.sin(TAU * 17 * t)) * (1 - t / 0.7) }); return normalize(d, 0.42); }
export function beat(sr) { const d = buf(sr, 1.3); for (let i = 0; i < 3; i++) noise(d, sr, { start: i * 0.32, length: 0.28, amp: 1 - i * 0.2, seed: 7 + i, k: 0.09, env: swell(0.28) }); return normalize(d, 0.42); }
export function caw(sr) { const d = buf(sr, 1); for (const [s, a] of [[0, 1], [0.4, 0.8]]) { tone(d, sr, { freq: (t) => 620 + 90 * Math.sin(t * 13) - 260 * t, start: s, length: 0.27, amp: a * 0.6, attack: 0.02, release: 0.08, harmonics: [1, 0.9, 0.8, 0.6, 0.5, 0.4, 0.3], vib: 0.05, rate: 62 }); noise(d, sr, { start: s, length: 0.25, amp: a * 0.35, seed: 5, k: 0.4, env: swell(0.25) }); } return normalize(d, 0.36); }
export function keer(sr) { const d = buf(sr, 1.7); tone(d, sr, { freq: (t) => 2750 - 900 * t + 260 * Math.exp(-t * 14), length: 1.4, amp: 0.7, attack: 0.03, release: 0.4, harmonics: [1, 0.5, 0.3, 0.12], vib: 0.018, rate: 40 }); noise(d, sr, { length: 1.2, amp: 0.25, seed: 9, k: 0.6, env: (t) => Math.max(0, 1 - t / 1.2) * Math.min(1, t * 20) }); return normalize(d, 0.27); }
export function coo(sr) { const d = buf(sr, 1.5); for (const [s, l, f] of [[0, 0.24, 330], [0.3, 0.62, 385], [0.98, 0.3, 320]]) tone(d, sr, { freq: (t) => f + 28 * Math.sin((t / l) * Math.PI), start: s, length: l, amp: 0.7, attack: 0.06, release: 0.09, harmonics: [1, 0.35, 0.12], vib: 0.02, rate: 24 }); return normalize(d, 0.32); }
export function quack(sr) { const d = buf(sr, 0.7); for (const s of [0, 0.16, 0.31]) tone(d, sr, { freq: (t) => 2500 + 900 * Math.sin((t / 0.09) * Math.PI), start: s, length: 0.09, amp: 0.6, attack: 0.008, release: 0.03, harmonics: [1, 0.2] }); return normalize(d, 0.26); }
export function clap(sr) { const d = buf(sr, 0.8), r = rng(5); for (let i = 0; i < 6; i++) thock(d, sr, 420 + r() * 130, i * 0.075, 0.8); return normalize(d, 0.36); }
export function snore(sr) { const d = buf(sr, 2.1); noise(d, sr, { length: 1.3, amp: 0.7, seed: 21, k: 0.2, env: swell(1.3) }); tone(d, sr, { freq: (t) => 900 - 260 * t, start: 1.35, length: 0.55, amp: 0.25, attack: 0.1, release: 0.3 }); return normalize(d, 0.24); }
export function jingle(sr) { const d = buf(sr, 0.55), r = rng(3); for (let i = 0; i < 6; i++) bell(d, sr, 3100 + r() * 900, i * 0.05, 0.3, 0.3); noise(d, sr, { length: 0.35, amp: 0.3, seed: 17, k: 0.5, env: (t) => Math.max(0, Math.sin(t * 60)) * 0.6 }); return normalize(d, 0.27); }
export function bobwhite(sr) { const d = buf(sr, 1.3); tone(d, sr, { freq: 1750, start: 0.05, length: 0.18, amp: 0.4, attack: 0.03, release: 0.05 }); tone(d, sr, { freq: 1900, start: 0.35, length: 0.2, amp: 0.7, attack: 0.03, release: 0.05 }); tone(d, sr, { freq: (t) => 1950 + 3300 * t * t * 8, start: 0.62, length: 0.32, amp: 1, attack: 0.02, release: 0.05 }); return normalize(d, 0.33); }
export function talk(sr) { const d = buf(sr, 1), r = rng(31); for (let i = 0; i < 7; i++) tone(d, sr, { freq: (t) => 640 + r() * 6 + 330 * Math.sin(i * 2.3) + 260 * Math.sin(t * 45), start: i * 0.115, length: 0.1, amp: 0.6, attack: 0.012, release: 0.03, harmonics: [1, 0.8, 0.5, 0.35, 0.2] }); return normalize(d, 0.27); }
export function whistle(sr) { const d = buf(sr, 0.9); tone(d, sr, { freq: (t) => 1500 + 900 * Math.min(1, t * 6), length: 0.28, amp: 0.9, attack: 0.02, release: 0.05, harmonics: [1, 0.08], vib: 0.006 }); tone(d, sr, { freq: (t) => 2300 - 800 * Math.min(1, t * 3.4), start: 0.34, length: 0.4, amp: 0.9, attack: 0.02, release: 0.1, harmonics: [1, 0.08], vib: 0.006 }); return normalize(d, 0.36); }
export function ring(sr) { const d = buf(sr, 2.2); [880, 1109, 1319, 1760].forEach((f, i) => bell(d, sr, f, i * 0.07, 0.4)); return normalize(d, 0.42); }
export function splash(sr) { const d = buf(sr, 1.1); noise(d, sr, { length: 1, amp: 1, seed: 18, k: 0.42, env: (t) => Math.min(1, t * 40) * Math.exp(-t * 5) }); const r = rng(9); for (let i = 0; i < 9; i++) tone(d, sr, { freq: (t) => 500 + r() * 60 + 2400 * t, start: 0.12 + i * 0.06, length: 0.05, amp: 0.25, attack: 0.004, release: 0.02 }); return normalize(d, 0.44); }
export function door(sr) { const d = buf(sr, 2.6); noise(d, sr, { length: 2.3, amp: 0.9, seed: 13, k: 0.06, env: (t) => swell(2.3)(t) * (0.7 + 0.3 * Math.sin(t * 38)) }); thock(d, sr, 120, 2.25, 1); return normalize(d, 0.5); }
export function bugle(sr) { const d = buf(sr, 2); for (const [s, l, a] of [[0, 0.75, 1], [0.85, 0.85, 0.85]]) tone(d, sr, { freq: (t) => 690 + 70 * Math.sin(Math.min(1, t * 4) * 1.57), start: s, length: l, amp: a, attack: 0.03, release: 0.16, harmonics: [1, 0.85, 0.7, 0.5, 0.35, 0.2], vib: 0.045, rate: 27 }); return normalize(d, 0.32); }
export function ready(sr) { const d = buf(sr, 0.5); pluck(d, sr, 784, 0, 0.6, 0.45); return normalize(d, 0.42); }
export function go(sr) { const d = buf(sr, 1); pluck(d, sr, 1047, 0, 0.6, 0.9); pluck(d, sr, 1568, 0.03, 0.45, 0.9); return normalize(d, 0.46); }
export function finale(sr) { const d = buf(sr, 13.5), q = 0.42; [[0, 523], [1, 659], [2, 784], [3, 1047], [5, 988], [6, 784], [8, 880], [9, 1047], [10, 1319], [12, 1175], [13, 1047], [14, 784], [16, 698], [17, 880], [18, 1047], [19, 1397], [21, 1319], [22, 1047], [24, 1175], [25, 988], [26, 1047]].forEach(([b, f]) => { pluck(d, sr, f, b * q, 0.5, 1.7); pluck(d, sr, f / 2, b * q, 0.2, 1.7); }); [[0, 131], [4, 165], [8, 175], [12, 196], [16, 175], [20, 165], [24, 196], [26, 131]].forEach(([b, f]) => { for (const k of [1, 1.5, 2]) tone(d, sr, { freq: f * k, start: b * q, length: 1.9, amp: 0.16, attack: 0.25, release: 0.9, harmonics: [1, 0.4, 0.15] }); }); return normalize(d, 0.5); }

export const SOUNDS = { wind, fan, birds, click, wood, page, no, good, pin, flutter, beat, caw, keer, coo, quack, clap, snore, jingle, bobwhite, talk, whistle, ring, splash, door, bugle, ready, go, finale };
export function registerSounds(audio) {
  for (const [name, generate] of Object.entries(SOUNDS)) audio.register(`wi-${name}`, synth(generate));
  SONGS.forEach((s, i) => audio.register(`wi-song${i}`, synth((sr) => song(sr, s))));
}
