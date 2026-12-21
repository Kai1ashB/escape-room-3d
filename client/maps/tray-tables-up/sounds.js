// Tray Tables Up's sounds, all synthesized (no sound files): the engines' soft daytime hum and
// the cabin's chatter (loops), the two-tone crew chime, a call-light ping, a bin lid, a latch,
// the cart rolling, a till's coins, a door's girt bar, a knock, the bumps' rattle, the coffee
// splash, the kids cheering, the cabin singing, the touchdown and a happy chime.
// registerSounds(audio) registers them as 'tt-*'.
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

// ---------- Loops ----------
export function engines(sr) {
  const len = 6.3, d = buf(sr, len);
  noise(d, sr, { length: len, amp: 1, seed: 4, k: 0.03, env: () => 1 });
  tone(d, sr, { freq: 118, length: len, amp: 0.04, attack: 0.3, harmonics: [1, 0.3] });
  return normalize(seamless(d, sr), 0.3);
}
export function chatter(sr) { // a happy cabin: murmurs, a laugh, the odd kid
  const len = 7.3, d = buf(sr, len), r = rng(21);
  for (let i = 0; i < 60; i++) {
    const start = r() * (len - 0.5), f = 140 + r() * 160;
    tone(d, sr, { freq: (t) => f * (1 + 0.15 * Math.sin(t * (6 + r() * 6))), start, length: 0.15 + r() * 0.3, amp: 0.05 + r() * 0.04, attack: 0.03, release: 0.06, harmonics: [1, 0.5, 0.3, 0.2] });
  }
  for (let i = 0; i < 6; i++) { const start = r() * (len - 0.4), f = 330 + r() * 120; tone(d, sr, { freq: (t) => f * (1 + 0.2 * Math.sin(t * 30)), start, length: 0.2, amp: 0.05, attack: 0.02, release: 0.05, harmonics: [1, 0.4] }); }
  return normalize(seamless(d, sr, 0.5), 0.2);
}

// ---------- One-shots ----------
export function chime(sr) { const d = buf(sr, 1.6); tone(d, sr, { freq: 880, length: 1.2, amp: 0.5, decay: 2.4, harmonics: [1, 0.2] }); tone(d, sr, { freq: 698, start: 0.32, length: 1.2, amp: 0.5, decay: 2.4, harmonics: [1, 0.2] }); return normalize(d, 0.55); }
export function ping(sr) { const d = buf(sr, 0.6); tone(d, sr, { freq: 1175, length: 0.55, amp: 0.6, decay: 6, harmonics: [1, 0.15] }); return normalize(d, 0.45); }
export function lid(sr) { const d = buf(sr, 0.35); noise(d, sr, { length: 0.05, amp: 1, seed: 3, k: 0.6, decay: 60 }); tone(d, sr, { freq: 180, start: 0.01, length: 0.25, amp: 0.4, decay: 18 }); return normalize(d, 0.6); }
export function latch(sr) { const d = buf(sr, 0.25); noise(d, sr, { length: 0.02, amp: 1, seed: 7, k: 0.8, decay: 200 }); noise(d, sr, { start: 0.07, length: 0.02, amp: 0.8, seed: 8, k: 0.8, decay: 200 }); tone(d, sr, { freq: 900, start: 0.07, length: 0.08, amp: 0.2, decay: 40 }); return normalize(d, 0.55); }
export function cart(sr) {
  const len = 1.4, d = buf(sr, len), r = rng(5);
  noise(d, sr, { length: len, amp: 0.5, seed: 6, k: 0.08, env: (t) => Math.min(1, t * 6) * Math.min(1, (len - t) * 4) });
  for (let i = 0; i < 14; i++) noise(d, sr, { start: r() * (len - 0.05), length: 0.012, amp: 0.4, seed: 30 + i, k: 0.9, decay: 300 });
  return normalize(d, 0.45);
}
export function coins(sr) {
  const d = buf(sr, 0.9), r = rng(9);
  for (let i = 0; i < 7; i++) { const s = 0.05 + i * 0.09 + r() * 0.03, f = 2400 + r() * 1800; tone(d, sr, { freq: f, start: s, length: 0.2, amp: 0.4, decay: 25, harmonics: [1, 0.5, 0.25] }); }
  return normalize(d, 0.45);
}
export function girt(sr) { const d = buf(sr, 0.5); noise(d, sr, { length: 0.04, amp: 1, seed: 11, k: 0.6, decay: 80 }); tone(d, sr, { freq: 140, length: 0.3, amp: 0.5, decay: 14 }); tone(d, sr, { freq: 1300, start: 0.12, length: 0.1, amp: 0.15, decay: 40 }); return normalize(d, 0.6); }
export function knock(sr) { const d = buf(sr, 0.8); for (const s of [0, 0.22, 0.44]) { tone(d, sr, { freq: 150, start: s, length: 0.15, amp: 0.8, decay: 30 }); noise(d, sr, { start: s, length: 0.03, amp: 0.4, seed: 13 + s * 10, k: 0.5, decay: 120 }); } return normalize(d, 0.6); }
export function bumps(sr) {
  const len = 3, d = buf(sr, len), r = rng(15);
  noise(d, sr, { length: len, amp: 0.6, seed: 16, k: 0.05, env: (t) => Math.sin((t / len) * Math.PI) });
  for (let i = 0; i < 40; i++) noise(d, sr, { start: r() * (len - 0.05), length: 0.02, amp: 0.3 + r() * 0.4, seed: 40 + i, k: 0.8, decay: 150 });
  return normalize(d, 0.6);
}
export function splash(sr) { const d = buf(sr, 0.7); noise(d, sr, { length: 0.6, amp: 1, seed: 17, k: 0.4, decay: 7 }); tone(d, sr, { freq: (t) => 500 - t * 400, length: 0.15, amp: 0.2, decay: 20 }); return normalize(d, 0.5); }
export function cheer(sr) {
  const len = 2.2, d = buf(sr, len), r = rng(19);
  for (let i = 0; i < 18; i++) { const s = r() * 0.4, f = 380 + r() * 260; tone(d, sr, { freq: (t) => f * (1 + 0.25 * Math.sin(t * (8 + r() * 6))), start: s, length: 1.2 + r() * 0.5, amp: 0.08, attack: 0.08, release: 0.4, harmonics: [1, 0.5, 0.3] }); }
  noise(d, sr, { length: len, amp: 0.3, seed: 20, k: 0.6, env: (t) => Math.min(1, t * 5) * Math.max(0, 1 - t / len) });
  return normalize(d, 0.5);
}
// "Happy birthday" hummed by the whole cabin (the tune, many slightly-off voices)
export function sing(sr) {
  const notes = [[392, 0.3], [392, 0.15], [440, 0.45], [392, 0.45], [523, 0.45], [494, 0.9], [392, 0.3], [392, 0.15], [440, 0.45], [392, 0.45], [587, 0.45], [523, 0.9]];
  const len = notes.reduce((s, [, l]) => s + l, 0) + 0.6, d = buf(sr, len), r = rng(23);
  for (let v = 0; v < 8; v++) {
    let t = r() * 0.04;
    const det = 1 + (r() - 0.5) * 0.02, oct = v % 3 === 0 ? 0.5 : 1;
    for (const [f, l] of notes) { tone(d, sr, { freq: f * det * oct, start: t, length: l * 0.95, amp: 0.12, attack: 0.04, release: 0.06, harmonics: [1, 0.4, 0.2, 0.1], vib: 0.006 }); t += l; }
  }
  return normalize(d, 0.5);
}
export function touchdown(sr) { const d = buf(sr, 2.5); noise(d, sr, { length: 0.25, amp: 1, seed: 25, k: 0.15, decay: 10 }); noise(d, sr, { start: 0.1, length: 2.3, amp: 0.5, seed: 26, k: 0.06, env: (t) => Math.max(0, 1 - t / 2.3) }); return normalize(d, 0.7); }
export function tada(sr) { const d = buf(sr, 1.4); [523, 659, 784, 1047].forEach((f, i) => tone(d, sr, { freq: f, start: i * 0.09, length: 1.0, amp: 0.3, decay: 3, harmonics: [1, 0.3] })); return normalize(d, 0.5); }
export function oops(sr) { const d = buf(sr, 0.6); tone(d, sr, { freq: 440, length: 0.18, amp: 0.4, decay: 6 }); tone(d, sr, { freq: 349, start: 0.18, length: 0.35, amp: 0.4, decay: 5 }); return normalize(d, 0.4); }
export function paper(sr) { const d = buf(sr, 0.35); noise(d, sr, { length: 0.3, amp: 1, seed: 29, k: 0.7, env: (t) => Math.sin(Math.min(1, t / 0.3) * Math.PI) * (0.6 + 0.4 * Math.sin(t * 90)) }); return normalize(d, 0.35); }

const SOUNDS = {
  'tt-engines': engines, 'tt-chatter': chatter, 'tt-chime': chime, 'tt-ping': ping, 'tt-lid': lid, 'tt-latch': latch, 'tt-cart': cart,
  'tt-coins': coins, 'tt-girt': girt, 'tt-knock': knock, 'tt-bumps': bumps, 'tt-splash': splash, 'tt-cheer': cheer, 'tt-sing': sing,
  'tt-touchdown': touchdown, 'tt-tada': tada, 'tt-oops': oops, 'tt-paper': paper,
};
export function registerSounds(audio) {
  for (const [name, generate] of Object.entries(SOUNDS)) audio.register(name, synth(generate));
}
