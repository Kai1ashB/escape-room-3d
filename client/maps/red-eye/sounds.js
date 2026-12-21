// Red-Eye's sounds, all synthesized (no sound files): the engines' drone and the rain on the
// fuselage (loops), thunder, the cabin chime, a breaker clicking in and the bank tripping, switch
// clicks, the radio compass's Morse dits and dahs, static, the weather broadcast's murmur, a hatch,
// a container door, the gear dropping and locking, a corgi's woof, the autopilot's chime, the
// touchdown thump, reverse thrust and applause. registerSounds(audio) registers them as 're-*'.
import { rng, synth } from '../../audio-synth.js';

const TAU = Math.PI * 2;
const buf = (sr, s) => new Float32Array(Math.max(1, Math.round(sr * s)));
function normalize(d, peak) {
  let max = 0;
  for (let i = 0; i < d.length; i++) max = Math.max(max, Math.abs(d[i]));
  if (max > 0) for (let i = 0; i < d.length; i++) d[i] *= peak / max;
  return d;
}
function tone(d, sr, { freq, start = 0, length, amp = 1, decay = 0, attack = 0.004, release = 0.02, harmonics = [1] }) {
  const s0 = Math.round(start * sr), n = Math.round(length * sr);
  let ph = 0;
  for (let j = 0; j < n; j++) {
    const t = j / sr;
    const f = typeof freq === 'function' ? freq(t) : freq;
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
// a loop that fades into itself
function seamless(d, sr, fade = 0.3) {
  const n = Math.round(fade * sr);
  for (let j = 0; j < n; j++) { const a = j / n; d[j] = d[j] * a + d[d.length - n + j] * (1 - a); }
  return d.subarray(0, d.length - n);
}

// ---------- Loops ----------
export function engines(sr) {
  const len = 6.3, d = buf(sr, len);
  noise(d, sr, { length: len, amp: 1, seed: 2, k: 0.02, env: () => 1 });
  noise(d, sr, { length: len, amp: 0.3, seed: 3, k: 0.12, env: () => 1 });
  tone(d, sr, { freq: 96, length: len, amp: 0.05, attack: 0.3, harmonics: [1, 0.4] });
  return normalize(seamless(d, sr), 0.4);
}
export function rain(sr) {
  const len = 5.3, d = buf(sr, len), r = rng(8);
  noise(d, sr, { length: len, amp: 0.4, seed: 9, k: 0.5, env: (t) => 0.7 + 0.3 * Math.sin(t * 1.3) });
  for (let i = 0; i < 700; i++) noise(d, sr, { start: r() * (len - 0.02), length: 0.006, amp: 0.3 + r() * 0.5, seed: 20 + i, k: 0.9, decay: 400 });
  return normalize(seamless(d, sr), 0.25);
}
export function hum(sr) { // the cockpit's avionics fans
  const len = 4.2, d = buf(sr, len);
  noise(d, sr, { length: len, amp: 0.5, seed: 40, k: 0.25, env: () => 1 });
  tone(d, sr, { freq: 400, length: len, amp: 0.04, attack: 0.2 });
  return normalize(seamless(d, sr), 0.18);
}
export function statics(sr) {
  const len = 3.1, d = buf(sr, len), r = rng(55);
  noise(d, sr, { length: len, amp: 0.6, seed: 56, k: 0.95, env: (t) => 0.6 + 0.4 * Math.abs(Math.sin(t * 7 + Math.sin(t * 3))) });
  for (let i = 0; i < 30; i++) noise(d, sr, { start: r() * 3, length: 0.01, amp: 1.5, seed: 60 + i, k: 1, decay: 300 });
  return normalize(seamless(d, sr, 0.1), 0.3);
}
export function atis(sr) { // a clipped, far-off automatic voice: syllables through a radio
  const len = 8.4, d = buf(sr, len), r = rng(91);
  noise(d, sr, { length: len, amp: 0.15, seed: 92, k: 0.9, env: () => 1 });
  let t = 0.2;
  while (t < len - 0.5) {
    const n = 2 + Math.floor(r() * 4);
    for (let i = 0; i < n; i++) {
      const f0 = 150 + r() * 50;
      tone(d, sr, { freq: (x) => f0 * (1 - x * 0.4), start: t, length: 0.12 + r() * 0.08, amp: 0.5, attack: 0.02, release: 0.04, harmonics: [0.2, 0.8, 1, 0.7, 0.5, 0.3] });
      t += 0.17 + r() * 0.08;
    }
    t += 0.25 + r() * 0.3;
  }
  return normalize(d, 0.35);
}

// ---------- One-shots ----------
export function thunder(sr) {
  const len = 4.5, d = buf(sr, len), r = rng(13);
  noise(d, sr, { length: 0.25, amp: 1, seed: 14, k: 0.6, decay: 12 });
  noise(d, sr, { start: 0.05, length: len - 0.1, amp: 1.6, seed: 15, k: 0.025, env: (t) => Math.exp(-t * 0.9) * (0.7 + 0.3 * Math.sin(t * 9 + r())) });
  return normalize(d, 0.9);
}
export function chime(sr) {
  const len = 1.6, d = buf(sr, len);
  tone(d, sr, { freq: 880, length: 1.2, amp: 0.6, decay: 3, harmonics: [1, 0.2, 0.1] });
  tone(d, sr, { freq: 698, start: 0.45, length: 1.1, amp: 0.6, decay: 3, harmonics: [1, 0.2, 0.1] });
  return normalize(d, 0.5);
}
export function click(sr) {
  const d = buf(sr, 0.08);
  noise(d, sr, { length: 0.02, amp: 1, seed: 31, k: 0.9, decay: 300 });
  tone(d, sr, { freq: 2200, length: 0.02, amp: 0.3, decay: 200 });
  return normalize(d, 0.6);
}
export function breakerIn(sr) {
  const d = buf(sr, 0.2);
  noise(d, sr, { length: 0.03, amp: 1, seed: 33, k: 0.7, decay: 200 });
  tone(d, sr, { freq: 900, start: 0.01, length: 0.08, amp: 0.4, decay: 60 });
  return normalize(d, 0.7);
}
export function trip(sr) { // the whole bank pops at once
  const len = 1.0, d = buf(sr, len), r = rng(70);
  noise(d, sr, { length: 0.15, amp: 1.2, seed: 71, k: 0.5, decay: 25 });
  for (let i = 0; i < 9; i++) noise(d, sr, { start: 0.02 + r() * 0.25, length: 0.025, amp: 0.8, seed: 72 + i, k: 0.9, decay: 250 });
  tone(d, sr, { freq: (t) => 120 - t * 60, length: 0.6, amp: 0.5, decay: 6 });
  return normalize(d, 0.9);
}
export function dit(sr) { const d = buf(sr, 0.11); tone(d, sr, { freq: 1020, length: 0.09, amp: 1, attack: 0.005, release: 0.005 }); return normalize(d, 0.3); }
export function dah(sr) { const d = buf(sr, 0.3); tone(d, sr, { freq: 1020, length: 0.27, amp: 1, attack: 0.005, release: 0.005 }); return normalize(d, 0.3); }
export function caution(sr) {
  const d = buf(sr, 0.7);
  for (const s of [0, 0.3]) tone(d, sr, { freq: 1300, start: s, length: 0.18, amp: 0.6, harmonics: [1, 0.3] });
  return normalize(d, 0.4);
}
export function hatch(sr) {
  const len = 1.1, d = buf(sr, len);
  noise(d, sr, { length: 0.08, amp: 1, seed: 80, k: 0.6, decay: 60 });
  noise(d, sr, { start: 0.1, length: 0.8, amp: 0.4, seed: 81, k: 0.08, env: (t, f) => Math.sin(Math.PI * f) });
  noise(d, sr, { start: 0.9, length: 0.15, amp: 1, seed: 82, k: 0.3, decay: 40 });
  return normalize(d, 0.7);
}
export function container(sr) {
  const len = 0.9, d = buf(sr, len);
  noise(d, sr, { length: 0.7, amp: 0.6, seed: 84, k: 0.4, env: (t, f) => Math.sin(Math.PI * f) * (0.6 + 0.4 * Math.sin(t * 80)) });
  tone(d, sr, { freq: 210, start: 0.65, length: 0.2, amp: 0.4, decay: 20, harmonics: [1, 0.5, 0.4] });
  return normalize(d, 0.6);
}
export function gear(sr) { // the gear drops, swings and locks
  const len = 2.4, d = buf(sr, len);
  noise(d, sr, { length: 1.6, amp: 0.9, seed: 86, k: 0.04, env: (t, f) => Math.sin(Math.PI * f) });
  noise(d, sr, { start: 1.7, length: 0.3, amp: 1.4, seed: 87, k: 0.35, decay: 20 });
  tone(d, sr, { freq: 70, start: 1.7, length: 0.5, amp: 0.8, decay: 8 });
  return normalize(d, 0.9);
}
export function swingBack(sr) {
  const len = 1.6, d = buf(sr, len);
  noise(d, sr, { length: 1.4, amp: 0.8, seed: 88, k: 0.05, env: (t, f) => Math.sin(Math.PI * f) });
  tone(d, sr, { freq: (t) => 140 - t * 50, length: 1.3, amp: 0.25, attack: 0.1, release: 0.3 });
  return normalize(d, 0.6);
}
export function woof(sr) {
  const len = 0.9, d = buf(sr, len);
  for (const s of [0, 0.4]) {
    tone(d, sr, { freq: (t) => 420 - t * 900, start: s, length: 0.16, amp: 0.8, attack: 0.01, harmonics: [1, 0.7, 0.5, 0.3, 0.2] });
    noise(d, sr, { start: s, length: 0.14, amp: 0.4, seed: 90 + s * 10, k: 0.6, decay: 20 });
  }
  return normalize(d, 0.6);
}
export function snore(sr) {
  const len = 2.6, d = buf(sr, len);
  noise(d, sr, { length: 1.2, amp: 0.8, seed: 95, k: 0.05, env: (t, f) => Math.sin(Math.PI * f) * (0.6 + 0.4 * Math.sin(t * 160)) });
  noise(d, sr, { start: 1.4, length: 1.0, amp: 0.3, seed: 96, k: 0.3, env: (t, f) => Math.sin(Math.PI * f) });
  return normalize(d, 0.3);
}
export function armed(sr) {
  const d = buf(sr, 1.2);
  tone(d, sr, { freq: 660, length: 0.25, amp: 0.6, harmonics: [1, 0.3] });
  tone(d, sr, { freq: 880, start: 0.22, length: 0.25, amp: 0.6, harmonics: [1, 0.3] });
  tone(d, sr, { freq: 1320, start: 0.44, length: 0.6, amp: 0.6, decay: 3, harmonics: [1, 0.3] });
  return normalize(d, 0.45);
}
export function touchdown(sr) {
  const len = 3.5, d = buf(sr, len);
  noise(d, sr, { length: 0.4, amp: 1.5, seed: 97, k: 0.1, decay: 10 });
  tone(d, sr, { freq: 55, length: 0.6, amp: 1, decay: 6 });
  noise(d, sr, { start: 0.3, length: 3.1, amp: 1.1, seed: 98, k: 0.08, env: (t) => Math.min(1, t * 2) * Math.exp(-t * 0.5) });
  return normalize(d, 1);
}
export function applause(sr) {
  const len = 5, d = buf(sr, len), r = rng(110);
  for (let i = 0; i < 600; i++) noise(d, sr, { start: r() * 4.6, length: 0.015, amp: 0.3 + r() * 0.6, seed: 111 + i, k: 0.9, decay: 220 });
  for (let i = 0; i < 4; i++) tone(d, sr, { freq: (t) => 600 + i * 90 + 200 * t, start: 0.5 + r() * 2, length: 0.5, amp: 0.15, attack: 0.05, release: 0.2, harmonics: [1, 0.5] });
  return normalize(d, 0.6);
}
export function paper(sr) {
  const len = 0.5, d = buf(sr, len);
  noise(d, sr, { length: 0.4, amp: 0.6, seed: 120, k: 0.8, env: (t, f) => Math.sin(Math.PI * f) * (0.5 + 0.5 * Math.sin(t * 90)) });
  return normalize(d, 0.4);
}

const SOUNDS = {
  're-engines': engines, 're-rain': rain, 're-hum': hum, 're-static': statics, 're-atis': atis,
  're-thunder': thunder, 're-chime': chime, 're-click': click, 're-breaker': breakerIn, 're-trip': trip, 're-dit': dit, 're-dah': dah,
  're-caution': caution, 're-hatch': hatch, 're-container': container, 're-gear': gear, 're-swing': swingBack, 're-woof': woof,
  're-snore': snore, 're-armed': armed, 're-touchdown': touchdown, 're-applause': applause, 're-paper': paper,
};
export function registerSounds(audio) {
  for (const [name, generate] of Object.entries(SOUNDS)) audio.register(name, synth(generate));
}
