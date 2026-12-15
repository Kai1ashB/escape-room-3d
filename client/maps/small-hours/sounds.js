// Small Hours' sounds, all synthesized (no sound files): a music box playing Gran's gull song,
// the lamp's pull cord, glass marbles rolling and clinking, the run's four little bells, the
// Night Mail's clockwork (winding, chuffing, the buffers), the elevator's hum, the sugar press, soft
// clay thumps, a bounce on the bed, the waterwheel's slosh, the gull's cry, the chest's latch,
// the room's night hush and the first birds at dawn. Generators are pure,
// (sampleRate) => Float32Array; registerSounds(audio) registers them under 'sh-*' names.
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
function noise(d, sr, { start = 0, length, amp = 1, decay = 0, seed = 1, k = 0.3, attack = 0.002, env = null }) {
  const r = rng(seed), s0 = Math.round(start * sr), n = Math.round(length * sr);
  let y = 0;
  for (let j = 0; j < n; j++) {
    y += k * (r() * 2 - 1 - y);
    const t = j / sr;
    const e = env ? env(t, j / n) : Math.min(1, t / attack) * Math.exp(-t * decay) * Math.min(1, (n - j) / (0.02 * sr));
    d[(s0 + j) % d.length] += amp * e * y;
  }
}
// A music-box tine: bright, a little metallic, ringing out
const tine = (d, sr, note, start, amp = 1) => tone(d, sr, { freq: midi(note), start, length: 1.6, amp, decay: 3.2, harmonics: [1, 0.25, 0, 0.12, 0, 0.05] });
// A small bell
const bell = (d, sr, f, start = 0, amp = 1, decay = 3) => tone(d, sr, { freq: f, start, length: 2.2, amp, decay, harmonics: [1, 0, 0.45, 0, 0.2, 0, 0.1] });

// Gran's gull song on the music box: "Hush, little wave, the moon's on the sea; hush, little gull, come home to me."
const SONG = [[72, 0], [69, 0.4], [67, 0.8], [69, 1.2], [72, 1.6], [74, 2.4], [72, 2.8], [69, 3.2], [67, 3.6],
  [72, 4.8], [69, 5.2], [67, 5.6], [64, 6.0], [65, 6.4], [67, 7.2], [64, 7.6], [62, 8.0], [60, 8.4]];
function musicBox(sr) {
  const d = buf(sr, 10.4);
  for (const [n, t] of SONG) tine(d, sr, n, t, 0.8);
  for (const t of [0, 1.6, 3.2, 4.8, 6.4, 8.0]) tine(d, sr, 48 + (t % 3.2 ? 7 : 0), t, 0.35);
  return normalize(d, 0.5);
}
function cord(sr) {
  const d = buf(sr, 0.4);
  tone(d, sr, { freq: 2200, length: 0.03, amp: 0.6, decay: 80 });
  noise(d, sr, { start: 0.02, length: 0.08, amp: 0.5, k: 0.6, decay: 40, seed: 3 });
  tone(d, sr, { freq: 1500, start: 0.12, length: 0.05, amp: 0.4, decay: 60 });
  return normalize(d, 0.6);
}
// A glass marble rolling along a track (a loop)
function roll(sr) {
  const d = buf(sr, 2);
  noise(d, sr, { length: 2, amp: 1, k: 0.08, seed: 11, env: (t) => 0.6 + Math.sin(t * TAU * 7) * 0.15 });
  tone(d, sr, { freq: (t) => 180 + Math.sin(t * TAU * 3) * 12, length: 2, amp: 0.15, attack: 0.01, release: 0.01 });
  return normalize(d, 0.4);
}
function clink(sr) {
  const d = buf(sr, 0.5);
  tone(d, sr, { freq: 3100, length: 0.4, amp: 0.7, decay: 30, harmonics: [1, 0, 0.4] });
  tone(d, sr, { freq: 4700, length: 0.3, amp: 0.3, decay: 40 });
  return normalize(d, 0.6);
}
function plop(sr) {
  const d = buf(sr, 0.6);
  tone(d, sr, { freq: (t) => 300 + t * 900, length: 0.12, amp: 0.8, decay: 14 });
  noise(d, sr, { start: 0.04, length: 0.4, amp: 0.4, k: 0.25, decay: 10, seed: 5 });
  return normalize(d, 0.6);
}
const BELL_NOTES = { wave: 84, moon: 81, gull: 79, star: 88 };
const bellSound = (b) => (sr) => { const d = buf(sr, 2.2); bell(d, sr, midi(BELL_NOTES[b]), 0, 1, 2.4); return normalize(d, 0.6); };
function lift(sr) {
  const d = buf(sr, 4);
  tone(d, sr, { freq: (t) => 92 + Math.sin(t * TAU * 0.5) * 4, length: 4, amp: 0.6, attack: 0.3, release: 0.4, harmonics: [1, 0.5, 0.25] });
  noise(d, sr, { length: 4, amp: 0.25, k: 0.05, seed: 7, env: (t) => Math.min(1, t * 3) * Math.min(1, (4 - t) * 3) });
  tone(d, sr, { freq: 1200, start: 3.85, length: 0.15, amp: 0.4, decay: 30 });
  return normalize(d, 0.5);
}
function ding(sr) {
  const d = buf(sr, 1.4);
  bell(d, sr, midi(84), 0, 0.8, 3); bell(d, sr, midi(79), 0.18, 0.8, 3);
  return normalize(d, 0.55);
}
function button(sr) {
  const d = buf(sr, 0.25);
  tone(d, sr, { freq: 700, length: 0.08, amp: 0.7, decay: 40, harmonics: [1, 0.3] });
  noise(d, sr, { length: 0.05, amp: 0.3, k: 0.4, decay: 60, seed: 2 });
  return normalize(d, 0.5);
}
function wrong(sr) {
  const d = buf(sr, 0.6);
  tone(d, sr, { freq: 220, length: 0.2, amp: 0.6, decay: 6, harmonics: [1, 0.4] });
  tone(d, sr, { freq: 196, start: 0.18, length: 0.35, amp: 0.6, decay: 5, harmonics: [1, 0.4] });
  return normalize(d, 0.45);
}
// A soft clay thump (picking up and setting down)
function thump(sr) {
  const d = buf(sr, 0.3);
  tone(d, sr, { freq: (t) => 140 - t * 200, length: 0.15, amp: 1, decay: 22 });
  noise(d, sr, { length: 0.08, amp: 0.4, k: 0.15, decay: 40, seed: 9 });
  return normalize(d, 0.5);
}
function boing(sr) {
  const d = buf(sr, 0.8);
  tone(d, sr, { freq: (t) => 120 + Math.sin(t * TAU * 14) * 40 * Math.exp(-t * 4) + t * 300, length: 0.7, amp: 1, decay: 4, harmonics: [1, 0.3] });
  noise(d, sr, { length: 0.15, amp: 0.3, k: 0.1, decay: 20, seed: 12 });
  return normalize(d, 0.55);
}
function press(sr) {
  const d = buf(sr, 1.2);
  noise(d, sr, { length: 0.6, amp: 0.5, k: 0.15, seed: 21, env: (t) => Math.min(1, t * 10) * Math.exp(-t * 3) });
  tone(d, sr, { freq: 160, start: 0.55, length: 0.2, amp: 0.8, decay: 18 });
  tone(d, sr, { freq: 2400, start: 0.6, length: 0.1, amp: 0.3, decay: 40 });
  return normalize(d, 0.5);
}
function pop(sr) {
  const d = buf(sr, 0.9);
  tone(d, sr, { freq: (t) => 600 + t * 900, length: 0.12, amp: 0.7, decay: 18 });
  bell(d, sr, midi(91), 0.1, 0.5, 4);
  bell(d, sr, midi(96), 0.22, 0.4, 4);
  return normalize(d, 0.5);
}
function wind(sr) {
  const d = buf(sr, 0.5);
  for (let i = 0; i < 6; i++) tone(d, sr, { freq: 2600 + (i % 2) * 400, start: i * 0.06, length: 0.03, amp: 0.6, decay: 90 });
  noise(d, sr, { length: 0.4, amp: 0.2, k: 0.5, decay: 8, seed: 4 });
  return normalize(d, 0.5);
}
// The Night Mail running: a clockwork whirr and a chuff (a loop)
function train(sr) {
  const d = buf(sr, 2);
  tone(d, sr, { freq: (t) => 310 + Math.sin(t * TAU * 2) * 8, length: 2, amp: 0.25, attack: 0.01, release: 0.01, harmonics: [1, 0.6, 0.3, 0.2] });
  for (let i = 0; i < 8; i++) noise(d, sr, { start: i * 0.25, length: 0.16, amp: 0.6, k: 0.3, decay: 18, seed: 30 + i });
  for (let i = 0; i < 4; i++) tone(d, sr, { freq: 1800, start: i * 0.5 + 0.1, length: 0.03, amp: 0.2, decay: 80 });
  return normalize(d, 0.4);
}
function whistle(sr) {
  const d = buf(sr, 1.1);
  tone(d, sr, { freq: (t) => 1150 + Math.min(1, t * 8) * 80, length: 0.9, amp: 0.6, attack: 0.04, release: 0.2, harmonics: [1, 0.2, 0.15] });
  tone(d, sr, { freq: (t) => 1450 + Math.min(1, t * 8) * 90, length: 0.9, amp: 0.4, attack: 0.04, release: 0.2 });
  noise(d, sr, { length: 0.9, amp: 0.12, k: 0.6, seed: 8, env: (t) => Math.min(1, t * 10) * Math.min(1, (0.9 - t) * 5) });
  return normalize(d, 0.45);
}
function buffers(sr) {
  const d = buf(sr, 0.9);
  tone(d, sr, { freq: 110, length: 0.3, amp: 1, decay: 12, harmonics: [1, 0.5] });
  noise(d, sr, { length: 0.25, amp: 0.6, k: 0.2, decay: 20, seed: 13 });
  for (let i = 0; i < 3; i++) tone(d, sr, { freq: 2600 - i * 300, start: 0.25 + i * 0.13, length: 0.2, amp: 0.4, decay: 25 });
  return normalize(d, 0.6);
}
function points(sr) {
  const d = buf(sr, 0.4);
  tone(d, sr, { freq: 420, length: 0.06, amp: 0.7, decay: 40 });
  noise(d, sr, { start: 0.05, length: 0.1, amp: 0.4, k: 0.4, decay: 40, seed: 6 });
  tone(d, sr, { freq: 900, start: 0.12, length: 0.08, amp: 0.6, decay: 40 });
  return normalize(d, 0.5);
}
function flipper(sr) {
  const d = buf(sr, 0.35);
  tone(d, sr, { freq: 1300, length: 0.05, amp: 0.6, decay: 60 });
  tone(d, sr, { freq: 520, start: 0.04, length: 0.12, amp: 0.6, decay: 30 });
  return normalize(d, 0.5);
}
function wheel(sr) {
  const d = buf(sr, 3);
  noise(d, sr, { length: 3, amp: 0.6, k: 0.12, seed: 40, env: (t) => 0.5 + 0.5 * Math.sin(t * TAU * 1.2) ** 2 });
  for (let i = 0; i < 6; i++) tone(d, sr, { freq: 600 + (i % 3) * 120, start: i * 0.5, length: 0.15, amp: 0.25, decay: 18 });
  return normalize(d, 0.4);
}
function gull(sr) {
  const d = buf(sr, 1.2);
  for (let i = 0; i < 3; i++) tone(d, sr, { freq: (t) => 1400 + 500 * Math.sin(Math.min(1, t / 0.22) * Math.PI) - t * 400, start: i * 0.32, length: 0.28, amp: 0.7, attack: 0.02, release: 0.05, harmonics: [1, 0.5, 0.3] });
  return normalize(d, 0.45);
}
function latch(sr) {
  const d = buf(sr, 1.6);
  tone(d, sr, { freq: 2800, length: 0.06, amp: 0.7, decay: 50 });
  tone(d, sr, { freq: 180, start: 0.05, length: 0.3, amp: 0.8, decay: 14 });
  noise(d, sr, { start: 0.3, length: 1.1, amp: 0.4, k: 0.06, seed: 17, env: (t) => Math.min(1, t * 5) * Math.exp(-t * 1.5) });
  tone(d, sr, { freq: (t) => 90 + t * 30, start: 0.3, length: 1.0, amp: 0.3, attack: 0.1, release: 0.3 });
  return normalize(d, 0.6);
}
function page(sr) {
  const d = buf(sr, 0.45);
  noise(d, sr, { length: 0.4, amp: 1, k: 0.5, seed: 23, env: (t) => Math.sin(Math.min(1, t / 0.4) * Math.PI) ** 2 });
  return normalize(d, 0.35);
}
function whirr(sr) {
  const d = buf(sr, 1.2);
  for (let i = 0; i < 12; i++) tone(d, sr, { freq: 1700 + (i % 3) * 220, start: i * 0.09, length: 0.04, amp: 0.5 * (1 - i / 14), decay: 70 });
  noise(d, sr, { length: 1.1, amp: 0.15, k: 0.4, seed: 31, env: (t) => Math.exp(-t * 2) });
  return normalize(d, 0.45);
}
function hint(sr) {
  const d = buf(sr, 1);
  tine(d, sr, 79, 0, 0.6); tine(d, sr, 84, 0.12, 0.6);
  return normalize(d, 0.4);
}
// The room at night: a soft hush, a far car now and then (a loop)
function night(sr) {
  const len = 12, d = buf(sr, len);
  noise(d, sr, { length: len, amp: 0.4, k: 0.02, seed: 50, env: (t) => 0.7 + Math.sin((t / len) * TAU) * 0.2 });
  noise(d, sr, { start: 5, length: 3.5, amp: 0.25, k: 0.04, seed: 51, env: (t) => Math.sin(Math.min(1, t / 3.5) * Math.PI) });
  return normalize(d, 0.2);
}
// The first birds at dawn (a loop)
function birds(sr) {
  const len = 9, d = buf(sr, len);
  const r = rng(77);
  for (let i = 0; i < 11; i++) {
    const t0 = r() * (len - 1), f0 = 2600 + r() * 1600, n = 2 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) tone(d, sr, { freq: (t) => f0 + Math.sin(t * TAU * 18) * 300 - t * 900, start: t0 + k * 0.13, length: 0.1, amp: 0.4, attack: 0.01, release: 0.03 });
  }
  return normalize(d, 0.25);
}
function alarm(sr) {
  const d = buf(sr, 2);
  for (let i = 0; i < 8; i++) tone(d, sr, { freq: 2100, start: i * 0.25, length: 0.12, amp: 0.6, decay: 4, harmonics: [1, 0.5, 0.2] });
  return normalize(d, 0.4);
}
function ending(sr) {
  const d = buf(sr, 7);
  const notes = [[72, 0], [76, 0.3], [79, 0.6], [84, 0.9], [79, 1.6], [81, 1.9], [84, 2.2], [88, 2.8], [84, 3.6], [79, 4.0], [76, 4.4], [72, 4.8]];
  for (const [n, t] of notes) tine(d, sr, n, t, 0.8);
  for (const [n, t] of [[48, 0], [55, 1.6], [53, 3.2], [48, 4.8]]) tine(d, sr, n, t, 0.5);
  return normalize(d, 0.55);
}

export const SOUNDS = Object.freeze({
  'sh-musicbox': musicBox, 'sh-cord': cord, 'sh-roll': roll, 'sh-clink': clink, 'sh-plop': plop,
  'sh-bell-wave': bellSound('wave'), 'sh-bell-moon': bellSound('moon'), 'sh-bell-gull': bellSound('gull'), 'sh-bell-star': bellSound('star'),
  'sh-lift': lift, 'sh-ding': ding, 'sh-button': button, 'sh-wrong': wrong, 'sh-thump': thump, 'sh-boing': boing, 'sh-press': press,
  'sh-pop': pop, 'sh-wind': wind, 'sh-train': train, 'sh-whistle': whistle, 'sh-buffers': buffers, 'sh-points': points,
  'sh-flipper': flipper, 'sh-wheel': wheel, 'sh-gull': gull, 'sh-latch': latch, 'sh-page': page, 'sh-whirr': whirr, 'sh-hint': hint,
  'sh-night': night, 'sh-birds': birds, 'sh-alarm': alarm, 'sh-ending': ending,
});

let registered = false;
export function registerSounds(audio) {
  if (registered) return;
  registered = true;
  for (const [name, generate] of Object.entries(SOUNDS)) audio.register(name, synth(generate));
}
