// The music under the intro clips: a few bars that loop, made from a short score each map writes in
// its intro.js. Pure (score in, samples out), so tests can check every score without any sound.
//
//   music: { bpm, voice, chords: 'Am F C G', tune: 'a4 . c5 - e5 . . .', drums: 'k.h.s.h.' }
//
// chords: one a bar (beats: 4 unless it says otherwise), held softly with the bass under it.
// tune:   one step is half a beat: a note, "-" (hold the one before) or "." (rest).
// drums:  one step is half a beat as well, repeated: k(ick), s(nare), h(at) or "." (rest).
// voice:  what plays the tune (VOICES); pad: false leaves the chords out, only the bass stays.
import { rng } from './audio-synth.js';

const TAU = Math.PI * 2;
const STEPS = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const freq = (midi) => 440 * 2 ** ((midi - 69) / 12);
const sharp = (s) => (s === '#' ? 1 : s === 'b' ? -1 : 0);

// 'c#5' -> 73
export function noteMidi(name) {
  const m = /^([a-g])([#b]?)(\d)$/.exec(name);
  return m ? STEPS[m[1]] + sharp(m[2]) + (Number(m[3]) + 1) * 12 : null;
}
const KINDS = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 10], m7: [0, 3, 10], maj7: [0, 4, 11], sus: [0, 5, 7], dim: [0, 3, 6], 6: [0, 4, 9], m6: [0, 3, 9], add9: [0, 4, 14] };
// 'F#m7' -> { bass: 42, notes: [54, 57, 64] }: the notes sit round middle C, the bass below
export function chordNotes(name) {
  const m = /^([A-G])([#b]?)(m7|maj7|sus|dim|add9|m6|m|6|7|)$/.exec(name);
  if (!m) return null;
  const root = STEPS[m[1].toLowerCase()] + sharp(m[2]);
  return { bass: 36 + root, notes: KINDS[m[3]].map((k) => { const n = 48 + root + k; return n < 54 ? n + 12 : n; }) };
}

// How each instrument sounds: its wave (phase in radians, seconds since it was struck) and how it fades
const VOICES = {
  piano: { wave: (p, t) => Math.sin(p) + 0.45 * Math.exp(-3 * t) * Math.sin(2 * p) + 0.2 * Math.exp(-6 * t) * Math.sin(3 * p), decay: 2.4, ring: 1.4 },
  bell: { wave: (p, t) => Math.sin(p) + 0.4 * Math.exp(-5 * t) * Math.sin(2.76 * p) + 0.15 * Math.exp(-9 * t) * Math.sin(5.4 * p), decay: 2, ring: 1.8 },
  pluck: { wave: (p, t) => Math.sin(p) + 0.6 * Math.exp(-7 * t) * Math.sin(2 * p) + 0.45 * Math.exp(-10 * t) * Math.sin(3 * p) + 0.3 * Math.exp(-14 * t) * Math.sin(5 * p), decay: 3.6, ring: 1 },
  chip: { wave: (p) => 0.42 * Math.sign(Math.sin(p)), decay: 3, ring: 0.1 },
  flute: { wave: (p) => Math.sin(p) + 0.14 * Math.sin(2 * p), decay: 0.5, ring: 0.15, attack: 0.06, vibrato: 0.006 },
  horn: { wave: (p, t) => { const b = Math.min(1, t * 9); return Math.sin(p) + 0.55 * b * Math.sin(2 * p) + 0.35 * b * Math.sin(3 * p) + 0.18 * b * Math.sin(4 * p); }, decay: 0.7, ring: 0.12, attack: 0.03, vibrato: 0.003 },
  reed: { wave: (p) => Math.sin(p) + 0.5 * Math.sin(3 * p) + 0.25 * Math.sin(5 * p), decay: 0.5, ring: 0.12, attack: 0.04, vibrato: 0.004 },
  vibes: { wave: (p, t) => (0.75 + 0.25 * Math.sin(TAU * 5 * t)) * (Math.sin(p) + 0.25 * Math.exp(-8 * t) * Math.sin(4 * p)), decay: 1.5, ring: 1.6 },
  synth: { wave: (p, t) => { let v = 0; for (let k = 1; k < 7; k++) v += (Math.sin(k * p) + Math.sin(k * p * 1.004)) * Math.exp(-t * k * 0.7) / k; return 0.5 * v; }, decay: 1.2, ring: 0.5 },
  strings: { wave: (p) => Math.sin(p) + 0.4 * Math.sin(2 * p) + 0.25 * Math.sin(3 * p) + 0.12 * Math.sin(4 * p), decay: 0.25, ring: 0.3, attack: 0.12, vibrato: 0.005 },
};
export const VOICE_NAMES = Object.keys(VOICES);

// The score, note by note: [{ midi, at, length }] in seconds, and how long the loop is. Throws on
// anything it can't read, so a test catches a typo.
export function readScore({ bpm, voice, beats = 4, chords, tune = '', drums = '' }) {
  if (!VOICES[voice]) throw new Error(`no such voice: ${voice}`);
  const beat = 60 / bpm, step = beat / 2;
  const bars = chords.trim().split(/\s+/).map((c) => chordNotes(c) ?? (() => { throw new Error(`no such chord: ${c}`); })());
  const seconds = bars.length * beats * beat, notes = [];
  tune.trim().split(/\s+/).filter(Boolean).forEach((s, i) => {
    if (s === '-') { if (notes.length) notes.at(-1).length += step; } else if (s !== '.') {
      const midi = noteMidi(s);
      if (midi === null) throw new Error(`no such note: ${s}`);
      notes.push({ midi, at: i * step, length: step });
    }
  });
  const steps = Math.round(seconds / step), hits = [];
  if (drums) for (let i = 0; i < steps; i++) { const k = drums[i % drums.length]; if (k !== '.') hits.push({ kind: k, at: i * step }); }
  return { seconds, beat, beats, bars, notes, hits, played: tune.trim() ? tune.trim().split(/\s+/).length * step : 0 };
}

// One loop of the score, (sampleRate) => Float32Array. Notes ring on over the end into the start.
export const introMusic = (score) => (sr) => {
  const { seconds, beat, beats, bars, notes, hits } = readScore(score);
  const d = new Float32Array(Math.round(seconds * sr)), n = d.length;
  const add = (midi, at, length, amp, { wave, decay, ring = 0.1, attack = 0.006, vibrato = 0 }) => {
    const total = Math.round((length + ring) * sr), from = Math.round(at * sr), w = (TAU * freq(midi)) / sr;
    let phase = 0;
    for (let j = 0; j < total; j++) {
      const t = j / sr;
      phase += vibrato ? w * (1 + vibrato * Math.sin(TAU * 5 * t)) : w;
      const env = Math.min(1, t / attack) * Math.exp(-t * decay) * (t > length ? 1 - (t - length) / ring : 1);
      d[(from + j) % n] += amp * env * wave(phase, t);
    }
  };
  const bass = { wave: (p) => Math.sin(p) + 0.3 * Math.sin(2 * p), decay: 1.1, ring: 0.1, attack: 0.012 };
  const pad = { wave: (p) => Math.sin(p) + 0.22 * Math.sin(2 * p), decay: 0.12, ring: 0.35, attack: 0.25 };
  bars.forEach((bar, i) => {
    const at = i * beats * beat;
    for (let b = 0; b < beats; b += 2) add(bar.bass, at + b * beat, beat * 1.6, 0.34, bass);
    if (score.pad !== false) for (const m of bar.notes) add(m, at, beats * beat, 0.1, pad);
  });
  for (const { midi, at, length } of notes) add(midi, at, length, 0.3, VOICES[score.voice]);
  const r = rng(7);
  for (const { kind, at } of hits) {
    const from = Math.round(at * sr), long = { k: 0.16, s: 0.13, h: 0.05 }[kind];
    let y = 0, phase = 0;
    for (let j = 0; j < long * sr; j++) {
      const t = j / sr, fade = 1 - t / long;
      let v;
      if (kind === 'k') { phase += (TAU * (46 + 90 * Math.exp(-t * 32))) / sr; v = 0.42 * Math.sin(phase); } else { const w = r() * 2 - 1; y += 0.35 * (w - y); v = kind === 's' ? 0.2 * w * fade : 0.12 * (w - y) * fade; }
      d[(from + j) % n] += v * fade;
    }
  }
  let max = 0;
  for (let i = 0; i < n; i++) max = Math.max(max, Math.abs(d[i]));
  for (let i = 0; i < n; i++) d[i] *= 0.7 / (max || 1);
  return d;
};
