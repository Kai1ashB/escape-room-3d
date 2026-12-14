// Player Two's sounds: 8-bit chiptune, all synthesized (no sound files). Square and
// triangle waves with a little noise, like the arcade's cabinets. Generators are pure,
// (sampleRate) => Float32Array; registerSounds(audio) registers them under 'p2-*' names.
import { rng, synth } from '../../audio-synth.js';

const TAU = Math.PI * 2;
const buf = (sr, s) => new Float32Array(Math.max(1, Math.round(sr * s)));
const midi = (n) => 440 * 2 ** ((n - 69) / 12);
const square = (ph, duty = 0.5) => ((ph / TAU) % 1 < duty ? 1 : -1);
const triangle = (ph) => { const x = (ph / TAU) % 1; return 4 * Math.abs(x - 0.5) - 1; };

function normalize(d, peak) {
  let max = 0;
  for (let i = 0; i < d.length; i++) max = Math.max(max, Math.abs(d[i]));
  if (max > 0) for (let i = 0; i < d.length; i++) d[i] *= peak / max;
  return d;
}
// Adds a tone: freq may be a function of time (for sweeps); wraps round the end, so loops have no gap
function tone(d, sr, { freq, start = 0, length, amp = 1, wave = square, decay = 0, attack = 0.004, release = 0.01 }) {
  const s0 = Math.round(start * sr), n = Math.round(length * sr);
  let ph = 0;
  for (let j = 0; j < n; j++) {
    const t = j / sr;
    const f = typeof freq === 'function' ? freq(t) : freq;
    ph += (TAU * f) / sr;
    const env = Math.min(1, t / attack) * Math.exp(-t * decay) * Math.min(1, (n - j) / (release * sr));
    d[(s0 + j) % d.length] += amp * env * wave(ph);
  }
}
function noise(d, sr, { start = 0, length, amp = 1, decay = 0, seed = 1, hold = 1 }) {
  const r = rng(seed), s0 = Math.round(start * sr), n = Math.round(length * sr);
  let v = 0;
  for (let j = 0; j < n; j++) {
    if (j % hold === 0) v = r() * 2 - 1;
    d[(s0 + j) % d.length] += amp * v * Math.exp((-j / sr) * decay) * Math.min(1, (n - j) / (0.01 * sr));
  }
}

// ---------- One-shots ----------
export function blip(sr) { const d = buf(sr, 0.07); tone(d, sr, { freq: 1320, length: 0.07, decay: 30 }); return normalize(d, 0.4); }
export function coin(sr) {
  const d = buf(sr, 0.45);
  tone(d, sr, { freq: midi(83), length: 0.08, amp: 0.8 });
  tone(d, sr, { freq: midi(88), start: 0.08, length: 0.37, decay: 6 });
  return normalize(d, 0.5);
}
export function accept(sr) {
  const d = buf(sr, 0.6);
  [72, 76, 79, 84].forEach((n, i) => tone(d, sr, { freq: midi(n), start: i * 0.08, length: i === 3 ? 0.3 : 0.08, decay: i === 3 ? 6 : 0, wave: (p) => square(p, 0.25) }));
  return normalize(d, 0.5);
}
export function error(sr) {
  const d = buf(sr, 0.35);
  tone(d, sr, { freq: (t) => 110 + 8 * Math.sin(t * 60), length: 0.15 });
  tone(d, sr, { freq: (t) => 92 + 8 * Math.sin(t * 60), start: 0.17, length: 0.18 });
  return normalize(d, 0.45);
}
export function zap(sr) {
  const d = buf(sr, 0.6);
  tone(d, sr, { freq: (t) => 1400 * Math.exp(-t * 7) + 60, length: 0.6, decay: 3, wave: (p) => square(p, 0.3) });
  noise(d, sr, { length: 0.3, amp: 0.5, decay: 12, seed: 7, hold: 3 });
  return normalize(d, 0.6);
}
export function whoosh(sr) {
  const d = buf(sr, 0.9);
  const r = rng(3);
  let y = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / sr, k = 0.02 + 0.25 * Math.sin((Math.PI * t) / 0.9);
    y += k * (r() * 2 - 1 - y);
    d[i] = y * Math.sin((Math.PI * t) / 0.9);
  }
  tone(d, sr, { freq: 2000, start: 0.82, length: 0.05, amp: 0.15, decay: 40 });
  return normalize(d, 0.55);
}
export function clawMove(sr) {
  const d = buf(sr, 0.16);
  tone(d, sr, { freq: 70, length: 0.16, amp: 0.6, wave: (p) => square(p, 0.2) });
  tone(d, sr, { freq: 140, length: 0.16, amp: 0.3, wave: triangle });
  return normalize(d, 0.35);
}
export function clawDrop(sr) {
  const d = buf(sr, 1.2);
  tone(d, sr, { freq: (t) => 600 - t * 400, length: 0.7, amp: 0.4, wave: (p) => square(p, 0.25) });
  tone(d, sr, { freq: (t) => 320 + t * 500, start: 0.75, length: 0.45, amp: 0.4, wave: (p) => square(p, 0.25) });
  noise(d, sr, { start: 0.7, length: 0.06, amp: 0.6, decay: 30, seed: 4 });
  return normalize(d, 0.45);
}
export function prize(sr) {
  const d = buf(sr, 1.2);
  [[67, 0], [72, 0.1], [76, 0.2], [79, 0.3], [84, 0.45]].forEach(([n, t], i) => tone(d, sr, { freq: midi(n), start: t, length: i === 4 ? 0.7 : 0.1, decay: i === 4 ? 4 : 0, wave: (p) => square(p, 0.25) }));
  [[48, 0], [55, 0.2], [60, 0.45]].forEach(([n, t]) => tone(d, sr, { freq: midi(n), start: t, length: 0.25, amp: 0.6, wave: triangle }));
  return normalize(d, 0.55);
}
export function crash(sr) {
  const d = buf(sr, 0.7);
  noise(d, sr, { length: 0.7, amp: 1, decay: 6, seed: 9, hold: 6 });
  tone(d, sr, { freq: (t) => 200 * Math.exp(-t * 4), length: 0.6, amp: 0.6, decay: 4 });
  return normalize(d, 0.6);
}
export function clunk(sr) {
  const d = buf(sr, 0.3);
  noise(d, sr, { length: 0.05, amp: 0.7, decay: 60, seed: 2, hold: 2 });
  tone(d, sr, { freq: 90, length: 0.25, amp: 0.8, decay: 18, wave: triangle });
  return normalize(d, 0.6);
}
export function step(sr) { const d = buf(sr, 0.06); tone(d, sr, { freq: 660, length: 0.06, decay: 40, wave: (p) => square(p, 0.125) }); return normalize(d, 0.3); }
export function fanfare(sr) {
  const d = buf(sr, 3.2);
  const lead = [[72, 0, 0.15], [72, 0.15, 0.15], [72, 0.3, 0.15], [76, 0.45, 0.45], [74, 0.9, 0.15], [77, 1.05, 0.15], [79, 1.2, 0.3], [84, 1.5, 1.4]];
  for (const [n, t, l] of lead) tone(d, sr, { freq: midi(n), start: t, length: l, decay: l > 1 ? 1.5 : 0, wave: (p) => square(p, 0.25) });
  for (const [n, t, l] of [[48, 0, 0.45], [52, 0.45, 0.45], [55, 0.9, 0.6], [48, 1.5, 1.6]]) tone(d, sr, { freq: midi(n), start: t, length: l, amp: 0.7, wave: triangle });
  return normalize(d, 0.6);
}

// ---------- Loops ----------
// "The tune": the one Oz wrote and Dot hummed all the way home. STARFALL's attract music.
export const TUNE_BPM = 140;
export function tune(sr) {
  const beat = 60 / TUNE_BPM, bars = 8, d = buf(sr, bars * 4 * beat);
  const melody = [
    76, 0, 79, 81, 79, 76, 74, 0, 72, 74, 76, 79, 76, 0, 74, 0,
    76, 0, 79, 81, 84, 81, 79, 0, 81, 79, 76, 74, 72, 0, 0, 0,
  ];
  melody.forEach((n, i) => { if (n) tone(d, sr, { freq: midi(n), start: i * beat, length: beat * 0.9, amp: 0.45, decay: 3, wave: (p) => square(p, 0.25) }); });
  const roots = [48, 48, 45, 45, 41, 41, 43, 43];
  roots.forEach((n, bar) => { for (let k = 0; k < 4; k++) tone(d, sr, { freq: midi(n + (k % 2 ? 12 : 0)), start: (bar * 4 + k) * beat, length: beat * 0.8, amp: 0.5, wave: triangle }); });
  for (let i = 0; i < bars * 8; i++) noise(d, sr, { start: (i * beat) / 2, length: 0.03, amp: i % 2 ? 0.08 : 0.15, decay: 80, seed: 11 + i, hold: 1 });
  return normalize(d, 0.5);
}
// MAXINE's servers: mains hum and fans
export function hum(sr) {
  const d = buf(sr, 4);
  for (const [f, a] of [[60, 0.5], [120, 0.3], [180, 0.12]]) tone(d, sr, { freq: f, length: 4, amp: a, wave: Math.sin, attack: 0.001, release: 0.001 });
  const r = rng(5);
  let y = 0;
  for (let i = 0; i < d.length; i++) { y += 0.04 * (r() * 2 - 1 - y); d[i] += y * 0.8; }
  return normalize(d, 0.35);
}
// The arcade around you: cabinets bleeping to themselves
export function arcade(sr) {
  const d = buf(sr, 8);
  const r = rng(21);
  for (let i = 0; i < 36; i++) {
    const t = r() * 7.8, n = 60 + Math.floor(r() * 30);
    const kind = Math.floor(r() * 3);
    if (kind === 0) tone(d, sr, { freq: midi(n), start: t, length: 0.07, amp: 0.3, decay: 20, wave: (p) => square(p, 0.25) });
    else if (kind === 1) tone(d, sr, { freq: (x) => midi(n) * (1 + x * 3), start: t, length: 0.15, amp: 0.2, wave: (p) => square(p, 0.5) });
    else noise(d, sr, { start: t, length: 0.08, amp: 0.15, decay: 30, seed: i, hold: 4 });
  }
  return normalize(d, 0.3);
}

export const SOUNDS = Object.freeze({
  'p2-blip': blip, 'p2-coin': coin, 'p2-accept': accept, 'p2-error': error, 'p2-zap': zap, 'p2-whoosh': whoosh,
  'p2-claw': clawMove, 'p2-drop': clawDrop, 'p2-prize': prize, 'p2-crash': crash, 'p2-clunk': clunk, 'p2-step': step,
  'p2-fanfare': fanfare, 'p2-tune': tune, 'p2-hum': hum, 'p2-arcade': arcade,
});

let registered = false;
export function registerSounds(audio) {
  if (registered) return;
  registered = true;
  for (const [name, generate] of Object.entries(SOUNDS)) audio.register(name, synth(generate));
}
