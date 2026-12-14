// Ink & Tide's sounds, all synthesized (no sound files): water lapping at the stilts and the
// wind in the shoji, sliding doors, wooden crest wheels, the screen's panels turning, jars and
// brushes, the baren's swish, the hand bell and the four bells across the bay, a koto's plucked
// strings, and a far festival drum at the end. Generators are pure, (sampleRate) => Float32Array;
// registerSounds(audio) registers them under 'it-*' names.
import { rng, synth } from '../../audio-synth.js';

const TAU = Math.PI * 2;
const buf = (sr, s) => new Float32Array(Math.max(1, Math.round(sr * s)));
const midi = (n) => 440 * 2 ** ((n - 69) / 12);
// The koto's scale (a Japanese pentatonic, hirajoshi on D)
const SCALE = [62, 64, 65, 69, 70, 74, 76, 77, 81];

function normalize(d, peak) {
  let max = 0;
  for (let i = 0; i < d.length; i++) max = Math.max(max, Math.abs(d[i]));
  if (max > 0) for (let i = 0; i < d.length; i++) d[i] *= peak / max;
  return d;
}
// A tone with an envelope; freq may be a function of time. Wraps round the end (for loops).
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
    d[(s0 + j) % d.length] += amp * env * v;
  }
}
// Filtered noise: k is how much of each new sample gets through (low = darker)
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
// A plucked string (Karplus-Strong): bright at first, mellowing as it rings
function pluck(d, sr, { freq, start = 0, length = 1.6, amp = 1, seed = 1, damp = 0.996 }) {
  const r = rng(seed), p = Math.max(2, Math.round(sr / freq)), line = new Float32Array(p);
  for (let i = 0; i < p; i++) line[i] = r() * 2 - 1;
  const s0 = Math.round(start * sr), n = Math.round(length * sr);
  let idx = 0;
  for (let j = 0; j < n; j++) {
    const a = line[idx], b = line[(idx + 1) % p];
    line[idx] = damp * 0.5 * (a + b);
    d[(s0 + j) % d.length] += amp * a * Math.min(1, (n - j) / (0.05 * sr));
    idx = (idx + 1) % p;
  }
}
// A bronze bell: inharmonic partials, a long hum
const bellAt = (d, sr, base, start, amp, decay) =>
  [[1, 1], [2.0, 0.6], [2.4, 0.5], [3.0, 0.35], [4.5, 0.2], [0.5, 0.45]].forEach(([r, a], i) => tone(d, sr, { freq: (t) => base * r * (1 + 0.002 * Math.sin(t * 6 + i)), start, length: Math.min(d.length / sr - start, 7 / decay), amp: amp * a, decay: decay * (1 + i * 0.35), attack: 0.002 }));

// ---------- One-shots ----------
// A sliding door on its wooden track
export function slide(sr) {
  const d = buf(sr, 0.9);
  noise(d, sr, { length: 0.8, amp: 1, seed: 1, k: 0.12, env: (t, x) => Math.sin(Math.PI * x) * (0.7 + 0.3 * Math.sin(t * 90)) });
  tone(d, sr, { freq: 90, start: 0.75, length: 0.15, amp: 0.8, decay: 30 });
  noise(d, sr, { start: 0.75, length: 0.05, amp: 0.6, seed: 2, k: 0.4, decay: 80 });
  return normalize(d, 0.45);
}
// A wooden wheel clicking round a notch
export function notch(sr) {
  const d = buf(sr, 0.12);
  noise(d, sr, { length: 0.03, amp: 1, seed: 3, k: 0.7, decay: 160 });
  tone(d, sr, { freq: 900, length: 0.06, amp: 0.4, decay: 70 });
  return normalize(d, 0.35);
}
// A lock that won't give: a dull clack and a low pluck
export function wrong(sr) {
  const d = buf(sr, 0.7);
  noise(d, sr, { length: 0.05, amp: 1, seed: 4, k: 0.4, decay: 60 });
  pluck(d, sr, { freq: midi(45), start: 0.06, length: 0.6, amp: 0.8, seed: 5, damp: 0.99 });
  return normalize(d, 0.4);
}
// A lock opening: a click and two rising koto notes
export function unlock(sr) {
  const d = buf(sr, 1.6);
  noise(d, sr, { length: 0.04, amp: 1, seed: 6, k: 0.8, decay: 120 });
  tone(d, sr, { freq: 1400, length: 0.08, amp: 0.4, decay: 60 });
  pluck(d, sr, { freq: midi(69), start: 0.12, length: 1.3, amp: 0.7, seed: 7 });
  pluck(d, sr, { freq: midi(74), start: 0.32, length: 1.2, amp: 0.7, seed: 8 });
  return normalize(d, 0.45);
}
// A screen panel turning on its pin
export function turn(sr) {
  const d = buf(sr, 0.5);
  noise(d, sr, { length: 0.4, amp: 1, seed: 9, k: 0.15, env: (t, x) => Math.sin(Math.PI * x) });
  noise(d, sr, { start: 0.38, length: 0.04, amp: 0.7, seed: 10, k: 0.6, decay: 120 });
  return normalize(d, 0.35);
}
// A jar's lid, a brush dipped, ink laid on a block
export function brush(sr) {
  const d = buf(sr, 0.6);
  tone(d, sr, { freq: 700, length: 0.08, amp: 0.4, decay: 50, harmonics: [1, 0.3] });
  noise(d, sr, { start: 0.1, length: 0.45, amp: 1, seed: 11, k: 0.35, env: (t, x) => Math.sin(Math.PI * x) * (0.6 + 0.4 * Math.sin(t * 40)) });
  return normalize(d, 0.3);
}
// The baren rubbing in circles over the paper
export function swish(sr) {
  const d = buf(sr, 1.2);
  noise(d, sr, { length: 1.2, amp: 1, seed: 12, k: 0.3, env: (t) => 0.5 + 0.5 * Math.abs(Math.sin(t * 9)) });
  return normalize(d, 0.3);
}
// The sheet going into the water, and coming out dripping
export function splash(sr) {
  const d = buf(sr, 1.0);
  noise(d, sr, { length: 0.3, amp: 1, seed: 13, k: 0.5, decay: 10 });
  const r = rng(14);
  for (let i = 0; i < 12; i++) tone(d, sr, { freq: (t) => 900 + r() * 900 + t * 2000, start: 0.2 + r() * 0.7, length: 0.05, amp: 0.25, decay: 70 });
  return normalize(d, 0.35);
}
// Picking up or putting down a wooden thing
export function knock(sr) {
  const d = buf(sr, 0.2);
  tone(d, sr, { freq: 320, length: 0.15, amp: 1, decay: 40, harmonics: [1, 0.4, 0.2] });
  noise(d, sr, { length: 0.03, amp: 0.5, seed: 15, k: 0.5, decay: 120 });
  return normalize(d, 0.3);
}
// A page turned (letters, the chart, the sketchbook)
export function page(sr) {
  const d = buf(sr, 0.4);
  noise(d, sr, { length: 0.4, amp: 1, seed: 16, k: 0.5, env: (t, x) => Math.sin(Math.PI * x) * (0.6 + 0.4 * Math.abs(Math.sin(t * 20))) });
  return normalize(d, 0.3);
}
// The hand bell on the deck
export function handbell(sr) {
  const d = buf(sr, 2.4);
  for (const s of [0, 0.32]) bellAt(d, sr, 1180, s, 0.5, 2.2);
  return normalize(d, 0.5);
}
// The four bells across the bay: each its own pitch and voice
function farBell(base, seed) {
  return (sr) => {
    const d = buf(sr, 4.5);
    bellAt(d, sr, base, 0, 1, 0.9);
    noise(d, sr, { length: 0.02, amp: 0.15, seed, k: 0.5, decay: 200 });
    return normalize(d, 0.55);
  };
}
export const bellLighthouse = farBell(523, 17);
export const bellTemple = farBell(262, 18);
export const bellHarbour = farBell(698, 19);
export const bellPine = farBell(392, 20);
// The box's side sliding; the box clicking shut on a wrong order
export function boxSlide(sr) {
  const d = buf(sr, 0.35);
  noise(d, sr, { length: 0.25, amp: 1, seed: 21, k: 0.25, env: (t, x) => Math.sin(Math.PI * x) });
  tone(d, sr, { freq: 520, start: 0.24, length: 0.08, amp: 0.5, decay: 60 });
  return normalize(d, 0.35);
}
export function boxOpen(sr) {
  const d = buf(sr, 2.2);
  noise(d, sr, { length: 0.05, amp: 1, seed: 22, k: 0.7, decay: 90 });
  [69, 72, 74, 77].forEach((n, i) => pluck(d, sr, { freq: midi(n), start: 0.1 + i * 0.18, length: 1.6, amp: 0.6, seed: 23 + i }));
  return normalize(d, 0.45);
}
// A pass printed: a soft koto chord
export function pass(sr) {
  const d = buf(sr, 2.0);
  [62, 69, 74].forEach((n, i) => pluck(d, sr, { freq: midi(n), start: i * 0.06, length: 1.8, amp: 0.6, seed: 30 + i }));
  return normalize(d, 0.4);
}
// A spoiled sheet: a slack, falling string
export function spoil(sr) {
  const d = buf(sr, 1.2);
  tone(d, sr, { freq: (t) => 220 * (1 - t * 0.35), length: 1.1, amp: 0.6, decay: 2.5, harmonics: [1, 0.5, 0.3, 0.2] });
  noise(d, sr, { length: 0.3, amp: 0.4, seed: 34, k: 0.2, decay: 8 });
  return normalize(d, 0.4);
}
// The end: a far festival drum and a koto melody as the lanterns go out on the tide
export function ending(sr) {
  const d = buf(sr, 10);
  for (const s of [0.2, 1.0, 1.4, 2.2, 3.0, 3.4]) { tone(d, sr, { freq: (t) => 70 * (1 + 0.4 * Math.exp(-t * 30)), start: s, length: 0.7, amp: 0.8, decay: 6 }); noise(d, sr, { start: s, length: 0.05, amp: 0.3, seed: 40 + s * 10, k: 0.2, decay: 40 }); }
  const tune = [4, 5, 6, 5, 3, 4, 2, 3, 1, 0];
  tune.forEach((k, i) => pluck(d, sr, { freq: midi(SCALE[k]), start: 3.8 + i * 0.5, length: i === tune.length - 1 ? 2.2 : 1.4, amp: 0.7, seed: 50 + i }));
  return normalize(d, 0.5);
}

// ---------- Loops ----------
// Water lapping at the stilts under the floor, wind in the shoji
export function water(sr) {
  const len = 10, d = buf(sr, len);
  noise(d, sr, { length: len, amp: 1, seed: 60, k: 0.03, env: (t) => 0.6 + 0.25 * Math.sin((TAU * 2 * t) / len) + 0.15 * Math.sin((TAU * 5 * t) / len) });
  const r = rng(61);
  for (let i = 0; i < 18; i++) noise(d, sr, { start: r() * len, length: 0.35, amp: 0.35, seed: 62 + i, k: 0.25, env: (t, x) => Math.sin(Math.PI * x) ** 2 });
  return normalize(d, 0.28);
}
// A slow koto, now and then, in the quiet (wraps round)
export function koto(sr) {
  const len = 16, d = buf(sr, len);
  const phrase = [[0, 4], [1.2, 3], [2.0, 5], [4.5, 2], [5.4, 3], [6.2, 1], [9.0, 6], [9.6, 5], [10.4, 4], [11.8, 3], [13.0, 0]];
  phrase.forEach(([t, k], i) => pluck(d, sr, { freq: midi(SCALE[k]), start: t, length: 2.4, amp: 0.6, seed: 70 + i, damp: 0.997 }));
  return normalize(d, 0.22);
}

export const SOUNDS = Object.freeze({
  'it-slide': slide, 'it-notch': notch, 'it-wrong': wrong, 'it-unlock': unlock, 'it-turn': turn, 'it-brush': brush, 'it-swish': swish,
  'it-splash': splash, 'it-knock': knock, 'it-page': page, 'it-handbell': handbell, 'it-bell-lighthouse': bellLighthouse,
  'it-bell-temple': bellTemple, 'it-bell-harbour': bellHarbour, 'it-bell-pine': bellPine, 'it-box-slide': boxSlide, 'it-box-open': boxOpen,
  'it-pass': pass, 'it-spoil': spoil, 'it-ending': ending, 'it-water': water, 'it-koto': koto,
});

let registered = false;
export function registerSounds(audio) {
  if (registered) return;
  registered = true;
  for (const [name, generate] of Object.entries(SOUNDS)) audio.register(name, synth(generate));
}
