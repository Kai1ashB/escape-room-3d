// The Vanishing Act's sounds, all synthesized (no sound files): the matinee heard through the
// stage floor (a murmuring audience, a little pit band), applause and laughter, Mirabel's
// "Ta-da!" chord, three raps on a trunk lid and the trunk's whoosh, a crank and the revolve's
// gears, a bolt, a drawer, a card lock's click and the cue light's switch. registerSounds(audio)
// registers them under 'va-*' names.
import { rng, synth } from '../../audio-synth.js';

const TAU = Math.PI * 2;
const buf = (sr, s) => new Float32Array(Math.max(1, Math.round(sr * s)));
function normalize(d, peak) {
  let max = 0;
  for (let i = 0; i < d.length; i++) max = Math.max(max, Math.abs(d[i]));
  if (max > 0) for (let i = 0; i < d.length; i++) d[i] *= peak / max;
  return d;
}
function tone(d, sr, { freq, start = 0, length, amp = 1, decay = 0, attack = 0.004, release = 0.02, harmonics = [1], vibrato = 0 }) {
  const s0 = Math.round(start * sr), n = Math.round(length * sr);
  let ph = 0;
  for (let j = 0; j < n; j++) {
    const t = j / sr;
    const f0 = typeof freq === 'function' ? freq(t) : freq;
    const f = f0 * (1 + vibrato * Math.sin(TAU * 5.5 * t));
    ph += (TAU * f) / sr;
    const env = Math.min(1, t / attack) * Math.exp(-t * decay) * Math.min(1, (n - j) / (release * sr));
    let v = 0;
    harmonics.forEach((a, k) => { v += a * Math.sin(ph * (k + 1)); });
    d[(s0 + j) % d.length] += amp * env * v;
  }
}
function noise(d, sr, { start = 0, length, amp = 1, decay = 0, seed = 1, k = 0.3, env = null }) {
  const r = rng(seed), s0 = Math.round(start * sr), n = Math.round(length * sr);
  let y = 0;
  for (let j = 0; j < n; j++) {
    y += k * (r() * 2 - 1 - y);
    const t = j / sr;
    const e = env ? env(t, j / n) : Math.exp(-t * decay) * Math.min(1, (n - j) / (0.01 * sr));
    d[(s0 + j) % d.length] += amp * y * e;
  }
}
const knock = (d, sr, start, amp = 1, seed = 1, f = 140) => {
  noise(d, sr, { start, length: 0.08, amp, seed, k: 0.5, decay: 60 });
  tone(d, sr, { freq: f, start, length: 0.12, amp: amp * 0.8, decay: 40 });
};
const note = (m) => 440 * 2 ** ((m - 69) / 12);

// ---------- Loops ----------
// The matinee overhead, muffled by the floor: a murmuring house and a little pit band vamping
export function house(sr) {
  const len = 16, d = buf(sr, len);
  noise(d, sr, { length: len, amp: 0.7, seed: 4, k: 0.015, env: (t) => 0.6 + 0.4 * Math.sin((TAU * t) / 7) ** 2 });
  // a soft vamp: a bass walk and a muted chord, all low-passed by the floor
  const bass = [45, 47, 48, 50, 52, 50, 48, 47];
  bass.forEach((m, i) => { for (const off of [0, 8]) tone(d, sr, { freq: note(m), start: off + i, length: 0.9, amp: 0.12, decay: 2.5, harmonics: [1, 0.3] }); });
  for (let b = 0; b < 16; b += 2) for (const m of [57, 60, 64]) tone(d, sr, { freq: note(m), start: b + 0.5, length: 0.6, amp: 0.035, decay: 4, harmonics: [1, 0.2] });
  return normalize(d, 0.16);
}
// The work lights' gentle hum under the stage
export function hum(sr) {
  const len = 3, d = buf(sr, len);
  tone(d, sr, { freq: 100, length: len, amp: 0.2, attack: 0.01, release: 0.01, harmonics: [1, 0.3, 0.1] });
  noise(d, sr, { length: len, amp: 0.2, seed: 9, k: 0.03, env: () => 1 });
  return normalize(d, 0.08);
}

// ---------- One-shots ----------
export function applause(sr) {
  const len = 4.5, d = buf(sr, len);
  const r = rng(31);
  for (let i = 0; i < 520; i++) {
    const t = r() * (len - 0.3);
    const fade = Math.min(1, t / 0.4) * Math.min(1, (len - t) / 1.6);
    noise(d, sr, { start: t, length: 0.02, amp: fade * (0.4 + r() * 0.6), seed: 100 + i, k: 0.9, decay: 220 });
  }
  return normalize(d, 0.32);
}
export function laugh(sr) {
  const len = 2.6, d = buf(sr, len);
  const r = rng(41);
  for (let v = 0; v < 18; v++) {
    const base = 150 + r() * 220, start = r() * 0.5;
    for (let k = 0; k < 4 + Math.floor(r() * 3); k++) {
      tone(d, sr, { freq: (t) => base * (1.15 - t * 0.6), start: start + k * 0.17, length: 0.12, amp: 0.15, decay: 10, harmonics: [1, 0.5, 0.3, 0.15] });
    }
  }
  noise(d, sr, { length: len, amp: 0.2, seed: 42, k: 0.05, env: (t, x) => Math.sin(Math.PI * x) });
  return normalize(d, 0.3);
}
export function gasp(sr) {
  const d = buf(sr, 1.0);
  noise(d, sr, { length: 0.9, amp: 1, seed: 51, k: 0.25, env: (t, x) => Math.min(1, x * 8) * (1 - x) });
  return normalize(d, 0.22);
}
// Mirabel's "Ta-da!": a fanfare from the pit
export function tada(sr) {
  const d = buf(sr, 2.6);
  const brass = [1, 0.7, 0.5, 0.35, 0.2];
  tone(d, sr, { freq: note(67), length: 0.18, amp: 0.5, decay: 2, harmonics: brass });
  tone(d, sr, { freq: note(72), start: 0.2, length: 2.2, amp: 0.5, decay: 0.9, harmonics: brass, vibrato: 0.004 });
  for (const m of [64, 67, 76]) tone(d, sr, { freq: note(m), start: 0.2, length: 2.2, amp: 0.32, decay: 0.9, harmonics: brass, vibrato: 0.004 });
  noise(d, sr, { start: 0.2, length: 0.5, amp: 0.4, seed: 61, k: 0.7, decay: 6 }); // a cymbal
  return normalize(d, 0.5);
}
// Three raps on a trunk lid
export function rap(sr) {
  const d = buf(sr, 0.9);
  for (let i = 0; i < 3; i++) knock(d, sr, i * 0.25, 1, 70 + i, 120);
  return normalize(d, 0.45);
}
// The trunk trick: a whoosh and a soft thud
export function whoosh(sr) {
  const d = buf(sr, 1.1);
  noise(d, sr, { length: 0.8, amp: 1, seed: 80, k: 0.15, env: (t, x) => Math.sin(Math.PI * x) ** 2 });
  tone(d, sr, { freq: (t) => 300 + 900 * t, length: 0.7, amp: 0.15, decay: 1, attack: 0.2 });
  knock(d, sr, 0.85, 0.7, 81, 90);
  return normalize(d, 0.35);
}
// The trunk lid opening or shutting
export function lid(sr) {
  const d = buf(sr, 0.5);
  noise(d, sr, { length: 0.25, amp: 0.5, seed: 85, k: 0.2, env: (t, x) => x });
  knock(d, sr, 0.25, 0.9, 86, 110);
  return normalize(d, 0.35);
}
// One turn of the revolve's crank: a ratchet and a heavy gear
export function crank(sr) {
  const d = buf(sr, 0.6);
  for (let i = 0; i < 5; i++) noise(d, sr, { start: i * 0.08, length: 0.02, amp: 0.8, seed: 90 + i, k: 0.9, decay: 200 });
  tone(d, sr, { freq: 55, length: 0.55, amp: 0.6, decay: 5, harmonics: [1, 0.5, 0.3] });
  return normalize(d, 0.4);
}
export function bolt(sr) {
  const d = buf(sr, 0.5);
  noise(d, sr, { length: 0.22, amp: 0.6, seed: 95, k: 0.4, env: (t, x) => 1 - x });
  tone(d, sr, { freq: 1500, start: 0.22, length: 0.06, amp: 0.5, decay: 60 });
  knock(d, sr, 0.24, 0.5, 96, 300);
  return normalize(d, 0.35);
}
export function drawer(sr) {
  const d = buf(sr, 0.7);
  noise(d, sr, { length: 0.5, amp: 0.7, seed: 100, k: 0.12, env: (t, x) => Math.sin(Math.PI * x) });
  knock(d, sr, 0.52, 0.6, 101, 160);
  return normalize(d, 0.32);
}
export function lock(sr) {
  const d = buf(sr, 0.5);
  tone(d, sr, { freq: 2200, length: 0.04, amp: 0.6, decay: 90 });
  tone(d, sr, { freq: 1700, start: 0.12, length: 0.05, amp: 0.6, decay: 80 });
  noise(d, sr, { start: 0.12, length: 0.05, amp: 0.5, seed: 105, k: 0.8, decay: 120 });
  return normalize(d, 0.3);
}
export function wrong(sr) {
  const d = buf(sr, 0.5);
  tone(d, sr, { freq: 196, length: 0.18, amp: 0.5, decay: 10, harmonics: [1, 0.5] });
  tone(d, sr, { freq: 185, start: 0.18, length: 0.25, amp: 0.5, decay: 8, harmonics: [1, 0.5] });
  return normalize(d, 0.25);
}
export function cueSwitch(sr) {
  const d = buf(sr, 0.4);
  noise(d, sr, { length: 0.03, amp: 1, seed: 110, k: 0.9, decay: 200 });
  tone(d, sr, { freq: 880, start: 0.05, length: 0.3, amp: 0.3, decay: 8, harmonics: [1, 0.4] });
  return normalize(d, 0.3);
}
export function paper(sr) {
  const d = buf(sr, 0.5);
  noise(d, sr, { length: 0.45, amp: 1, seed: 120, k: 0.6, env: (t, x) => Math.sin(Math.PI * x) * (0.6 + 0.4 * Math.sin(TAU * 18 * t)) });
  return normalize(d, 0.2);
}
export function hiccup(sr) {
  const d = buf(sr, 0.4);
  tone(d, sr, { freq: (t) => 420 + 900 * t, length: 0.1, amp: 0.6, decay: 20, harmonics: [1, 0.6, 0.3] });
  noise(d, sr, { length: 0.08, amp: 0.4, seed: 125, k: 0.6, decay: 40 });
  return normalize(d, 0.25);
}

export const SOUNDS = Object.freeze({
  'va-house': house, 'va-hum': hum, 'va-applause': applause, 'va-laugh': laugh, 'va-gasp': gasp, 'va-tada': tada,
  'va-rap': rap, 'va-whoosh': whoosh, 'va-lid': lid, 'va-crank': crank, 'va-bolt': bolt, 'va-drawer': drawer,
  'va-lock': lock, 'va-wrong': wrong, 'va-cue': cueSwitch, 'va-paper': paper, 'va-hiccup': hiccup,
});

let registered = false;
export function registerSounds(audio) {
  if (registered) return;
  registered = true;
  for (const [name, generate] of Object.entries(SOUNDS)) audio.register(name, synth(generate));
}
