// Hollow Pine's sounds, all synthesized (no sound files): the mountain wind that never stops,
// old doors and chains, the forge's roar and the anvil's ring, brass weights, rope creak, the
// telegraph's clicks, a match and the beacon's flame, and a far coach bell at the end.
// Generators are pure, (sampleRate) => Float32Array; registerSounds(audio) registers them under
// 'hp-*' names.
import { rng, synth } from '../../audio-synth.js';

const TAU = Math.PI * 2;
const buf = (sr, s) => new Float32Array(Math.max(1, Math.round(sr * s)));
const midi = (n) => 440 * 2 ** ((n - 69) / 12);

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
// A struck metal partial set (inharmonic, like an anvil or a bell)
const metal = (d, sr, base, start, amp, decay, ratios = [1, 2.76, 5.4, 8.93]) =>
  ratios.forEach((r, i) => tone(d, sr, { freq: base * r, start, length: Math.min(3, 6 / decay), amp: amp / (i + 1), decay: decay * (1 + i * 0.6) }));
// Old wood creaking: a slow, rough, wavering low tone
function creakAt(d, sr, start, length, base, seed) {
  const r = rng(seed);
  const s0 = Math.round(start * sr), n = Math.round(length * sr);
  let ph = 0;
  for (let j = 0; j < n; j++) {
    const t = j / sr, x = j / n;
    const f = base * (1 + 0.25 * Math.sin(t * 7 + seed) + 0.1 * Math.sin(t * 31));
    ph += (TAU * f) / sr;
    const grit = 0.6 + 0.4 * (r() * 2 - 1);
    d[(s0 + j) % d.length] += Math.sin(Math.PI * x) * ((ph % TAU) / TAU - 0.5) * grit;
  }
}

// ---------- One-shots ----------
export function creak(sr) { const d = buf(sr, 1.1); creakAt(d, sr, 0, 1.0, 140, 3); return normalize(d, 0.4); }
// A chain dropping and a padlock springing
export function chain(sr) {
  const d = buf(sr, 0.9);
  const r = rng(7);
  for (let i = 0; i < 9; i++) metal(d, sr, 1800 + r() * 900, 0.05 + i * 0.045 + r() * 0.02, 0.4, 40);
  noise(d, sr, { length: 0.5, amp: 0.3, seed: 8, k: 0.7, decay: 8 });
  return normalize(d, 0.45);
}
// A ring or dial turned one notch
export function notch(sr) {
  const d = buf(sr, 0.12);
  noise(d, sr, { length: 0.02, amp: 1, seed: 11, k: 0.8, decay: 200 });
  metal(d, sr, 2400, 0.005, 0.4, 90);
  return normalize(d, 0.3);
}
// A latch or lock giving: clack, then the door shoved open
export function latch(sr) {
  const d = buf(sr, 1.4);
  metal(d, sr, 900, 0, 0.8, 25);
  noise(d, sr, { start: 0.02, length: 0.08, amp: 1, seed: 12, k: 0.6, decay: 60 });
  creakAt(d, sr, 0.25, 1.0, 110, 13);
  return normalize(d, 0.5);
}
export function wrong(sr) {
  const d = buf(sr, 0.45);
  metal(d, sr, 380, 0, 0.8, 30);
  metal(d, sr, 360, 0.16, 0.7, 30);
  noise(d, sr, { length: 0.08, amp: 0.4, seed: 14, k: 0.5, decay: 50 });
  return normalize(d, 0.4);
}
// The storm bursting every door open: a gust and three bangs
export function burst(sr) {
  const d = buf(sr, 2.4);
  noise(d, sr, { length: 2.2, amp: 1, seed: 20, k: 0.06, env: (t, x) => Math.sin(Math.PI * x) ** 0.5 * (1 - x * 0.5) });
  for (const s of [0.3, 0.55, 0.85]) { noise(d, sr, { start: s, length: 0.15, amp: 1.4, seed: 21 + s * 10, k: 0.35, decay: 25 }); tone(d, sr, { freq: 70, start: s, length: 0.3, amp: 1, decay: 14 }); }
  return normalize(d, 0.6);
}
// Coal tipped into the forge
export function coal(sr) {
  const d = buf(sr, 0.7);
  const r = rng(30);
  for (let i = 0; i < 18; i++) noise(d, sr, { start: r() * 0.45, length: 0.04, amp: 0.5 + r() * 0.5, seed: 31 + i, k: 0.5, decay: 90 });
  return normalize(d, 0.4);
}
// One push of the bellows
export function bellows(sr) {
  const d = buf(sr, 0.8);
  noise(d, sr, { length: 0.8, amp: 1, seed: 40, k: 0.08, env: (t, x) => Math.sin(Math.PI * x) ** 2 });
  creakAt(d, sr, 0.0, 0.3, 90, 41);
  return normalize(d, 0.35);
}
// The anvil: a hammer blow on hot iron
export function anvil(sr) {
  const d = buf(sr, 2.2);
  noise(d, sr, { length: 0.03, amp: 1.5, seed: 50, k: 0.9, decay: 150 });
  metal(d, sr, 820, 0, 1, 2.6, [1, 2.43, 3.98, 5.71, 7.3]);
  return normalize(d, 0.55);
}
// A clunk on a cold anvil (nothing happens)
export function clunk(sr) {
  const d = buf(sr, 0.4);
  metal(d, sr, 420, 0, 1, 18);
  noise(d, sr, { length: 0.04, amp: 1, seed: 51, k: 0.6, decay: 90 });
  return normalize(d, 0.4);
}
// The key forged: a quench hiss
export function quench(sr) {
  const d = buf(sr, 1.6);
  noise(d, sr, { length: 1.5, amp: 1, seed: 55, k: 0.85, env: (t) => Math.exp(-t * 2.5) * Math.min(1, t * 60) });
  metal(d, sr, 1200, 0, 0.3, 6);
  return normalize(d, 0.45);
}
// A brass weight set down
export function clink(sr) {
  const d = buf(sr, 0.6);
  metal(d, sr, 2100, 0, 0.8, 9, [1, 2.9, 5.2]);
  noise(d, sr, { length: 0.02, amp: 0.6, seed: 60, k: 0.8, decay: 200 });
  return normalize(d, 0.35);
}
// The counterweight drops and the strongbox lid springs
export function counter(sr) {
  const d = buf(sr, 1.4);
  tone(d, sr, { freq: (t) => 120 * Math.exp(-t * 4) + 50, length: 0.5, amp: 1, decay: 7 });
  noise(d, sr, { length: 0.2, amp: 0.8, seed: 61, k: 0.3, decay: 20 });
  metal(d, sr, 700, 0.35, 0.8, 12);
  creakAt(d, sr, 0.5, 0.7, 180, 62);
  return normalize(d, 0.5);
}
// Rope over a pulley, the platform going up
export function rope(sr) {
  const d = buf(sr, 2.2);
  for (let i = 0; i < 5; i++) creakAt(d, sr, i * 0.4, 0.5, 220 + i * 15, 70 + i);
  noise(d, sr, { length: 2.2, amp: 0.25, seed: 75, k: 0.2, env: (t, x) => Math.sin(Math.PI * x) });
  return normalize(d, 0.35);
}
// A heavy padlock turning and falling open
export function padlock(sr) {
  const d = buf(sr, 0.8);
  metal(d, sr, 1500, 0, 0.6, 30);
  metal(d, sr, 1100, 0.12, 0.8, 22);
  noise(d, sr, { start: 0.3, length: 0.05, amp: 0.5, seed: 80, k: 0.5, decay: 60 });
  return normalize(d, 0.45);
}
// The tower door: three locks open, a long groan
export function towerDoor(sr) {
  const d = buf(sr, 2.6);
  metal(d, sr, 600, 0, 0.8, 10);
  creakAt(d, sr, 0.3, 2.2, 80, 85);
  noise(d, sr, { start: 0.3, length: 2.2, amp: 0.3, seed: 86, k: 0.05, env: (t, x) => Math.sin(Math.PI * x) });
  return normalize(d, 0.55);
}
// Oil glugging out of the can
export function oil(sr) {
  const d = buf(sr, 1.4);
  for (let i = 0; i < 7; i++) tone(d, sr, { freq: (t) => 180 + 220 * t * 4 + i * 6, start: i * 0.17, length: 0.16, amp: 0.8, decay: 18 });
  noise(d, sr, { length: 1.3, amp: 0.15, seed: 90, k: 0.4, env: (t, x) => Math.sin(Math.PI * x) });
  return normalize(d, 0.4);
}
// A match struck, then a lamp catching
export function match(sr) {
  const d = buf(sr, 1.6);
  noise(d, sr, { length: 0.18, amp: 1, seed: 95, k: 0.9, env: (t, x) => Math.sin(Math.PI * x) });
  noise(d, sr, { start: 0.2, length: 1.3, amp: 0.9, seed: 96, k: 0.1, env: (t) => Math.min(1, t * 10) * Math.exp(-t * 1.5) });
  return normalize(d, 0.45);
}
// The shutter's slats clacking open and shut
export function shutter(sr) {
  const d = buf(sr, 0.18);
  noise(d, sr, { length: 0.04, amp: 1, seed: 100, k: 0.7, decay: 120 });
  metal(d, sr, 1300, 0, 0.3, 50);
  return normalize(d, 0.35);
}
// The telegraph sounder: one click
export function tick(sr) {
  const d = buf(sr, 0.08);
  noise(d, sr, { length: 0.012, amp: 1, seed: 105, k: 0.95, decay: 400 });
  tone(d, sr, { freq: 1900, length: 0.05, amp: 0.4, decay: 120 });
  return normalize(d, 0.35);
}
// A page of the almanac
export function page(sr) {
  const d = buf(sr, 0.4);
  noise(d, sr, { length: 0.4, amp: 1, seed: 110, k: 0.5, env: (t, x) => Math.sin(Math.PI * x) * (0.6 + 0.4 * Math.abs(Math.sin(t * 20))) });
  return normalize(d, 0.3);
}
// Picking up or putting down
export function thud(sr) {
  const d = buf(sr, 0.25);
  tone(d, sr, { freq: 140, length: 0.2, amp: 1, decay: 25 });
  noise(d, sr, { length: 0.05, amp: 0.5, seed: 115, k: 0.3, decay: 80 });
  return normalize(d, 0.3);
}
// The coach's bell far down the pass, then a fiddle tune: the end
export function ending(sr) {
  const d = buf(sr, 9);
  for (const s of [0.2, 0.9, 1.6]) metal(d, sr, 1250, s, 0.4, 3, [1, 2.1, 3.3]);
  const tune = [62, 66, 69, 74, 73, 71, 69, 66, 67, 66, 64, 62];
  tune.forEach((n, i) => tone(d, sr, { freq: (t) => midi(n) * (1 + 0.006 * Math.sin(t * 34)), start: 2.6 + i * 0.42, length: i === tune.length - 1 ? 1.6 : 0.5, amp: 0.5, attack: 0.05, decay: 1.2, harmonics: [1, 0.5, 0.35, 0.2, 0.1] }));
  [50, 45, 47, 50].forEach((n, i) => tone(d, sr, { freq: midi(n), start: 2.6 + i * 1.26, length: 1.3, amp: 0.25, attack: 0.08, decay: 1, harmonics: [1, 0.4, 0.2] }));
  return normalize(d, 0.5);
}

// ---------- Loops ----------
// The wind over the pass, gusting, with a high whistle in the eaves
export function wind(sr) {
  const len = 12, d = buf(sr, len);
  noise(d, sr, { length: len, amp: 1, seed: 120, k: 0.025, env: (t) => 0.55 + 0.3 * Math.sin((TAU * t) / len) + 0.15 * Math.sin((TAU * 3 * t) / len) });
  tone(d, sr, { freq: (t) => 640 + 80 * Math.sin((TAU * 2 * t) / len), length: len, amp: 0.025, attack: 0.5, release: 0.5, harmonics: [1] });
  return normalize(d, 0.3);
}
// The forge roaring while the bellows work
export function fire(sr) {
  const len = 4, d = buf(sr, len);
  noise(d, sr, { length: len, amp: 1, seed: 130, k: 0.04, env: (t) => 0.8 + 0.2 * Math.sin((TAU * 2 * t) / len) });
  const r = rng(131);
  for (let i = 0; i < 26; i++) noise(d, sr, { start: r() * len, length: 0.01, amp: 0.6, seed: 132 + i, k: 0.9, decay: 400 });
  return normalize(d, 0.3);
}
// The telegraph rattling off a message (looping while the new tape comes in)
export function telegraph(sr) {
  const len = 3, d = buf(sr, len);
  const r = rng(140);
  let t = 0.1;
  while (t < len - 0.2) {
    const long = r() < 0.4;
    tone(d, sr, { freq: 1900, start: t, length: 0.04, amp: 0.4, decay: 120 });
    noise(d, sr, { start: t, length: 0.01, amp: 1, seed: 141 + t * 100, k: 0.95, decay: 400 });
    t += long ? 0.22 : 0.09;
    noise(d, sr, { start: t, length: 0.01, amp: 0.6, seed: 151 + t * 100, k: 0.9, decay: 400 });
    t += r() < 0.25 ? 0.3 : 0.08;
  }
  return normalize(d, 0.3);
}
// The beacon's flame, a low steady roar
export function flame(sr) {
  const len = 3, d = buf(sr, len);
  noise(d, sr, { length: len, amp: 1, seed: 160, k: 0.02, env: (t) => 0.85 + 0.15 * Math.sin((TAU * 3 * t) / len) });
  return normalize(d, 0.22);
}

export const SOUNDS = Object.freeze({
  'hp-creak': creak, 'hp-chain': chain, 'hp-notch': notch, 'hp-latch': latch, 'hp-wrong': wrong, 'hp-burst': burst,
  'hp-coal': coal, 'hp-bellows': bellows, 'hp-anvil': anvil, 'hp-clunk': clunk, 'hp-quench': quench, 'hp-clink': clink,
  'hp-counter': counter, 'hp-rope': rope, 'hp-padlock': padlock, 'hp-tower': towerDoor, 'hp-oil': oil, 'hp-match': match,
  'hp-shutter': shutter, 'hp-tick': tick, 'hp-page': page, 'hp-thud': thud, 'hp-ending': ending,
  'hp-wind': wind, 'hp-fire': fire, 'hp-telegraph': telegraph, 'hp-flame': flame,
});

let registered = false;
export function registerSounds(audio) {
  if (registered) return;
  registered = true;
  for (const [name, generate] of Object.entries(SOUNDS)) audio.register(name, synth(generate));
}
