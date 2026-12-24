// One Credit Short's sounds, all synthesized (no sound files): a big building in the evening, a ring of keys, somebody
// whistling, old telephones, lockers, four school instruments that don't agree, and a car with a student at the wheel.
import { synth } from '../../audio-synth.js';
import { rng, buf, normalize, tone, noise, seamless, swell, pluck, bell, thock } from '../sound-kit.js';

const hz = (n) => 440 * 2 ** ((n - 69) / 12);
const clang = (d, sr, f, s, a = 1, l = 0.5) => { for (const [k, q] of [[1, 1], [1.47, 0.7], [2.09, 0.5], [2.73, 0.3], [3.9, 0.2]]) tone(d, sr, { freq: f * k, start: s, length: l / k ** 0.5, amp: a * q * 0.5, decay: 9 * k ** 0.5, attack: 0.001 }); noise(d, sr, { start: s, length: 0.05, amp: a * 0.7, decay: 70, seed: Math.round(f), k: 0.45 }); };
const ring = (d, sr, s, l, a) => { for (let i = 0; i < l * 22; i++) { bell(d, sr, i % 2 ? 1318 : 1046, s + i / 22, a * 0.5, 0.35); } };
const mumble = (d, sr, base, n, step, seed, a = 0.6) => { const r = rng(seed); for (let i = 0; i < n; i++) { const f = base * (0.86 + r() * 0.34), s = i * step + r() * 0.02; tone(d, sr, { freq: (t) => f * (1 + 0.07 * Math.sin(t * 22 + i)), start: s, length: step * (0.7 + r() * 0.35), amp: a * (0.7 + r() * 0.3), attack: 0.018, release: 0.04, harmonics: [1, 0.72, 0.5, 0.36, 0.2, 0.12] }); } };
const NOTE = 0.4; // how long one note of the band lasts
const SOUNDS = {
  // Leon
  keys(sr) { const d = buf(sr, 0.5), r = rng(5); for (let i = 0; i < 6; i++) bell(d, sr, 2600 + r() * 2600, r() * 0.16, 0.14 + r() * 0.2, 0.22); return normalize(d, 0.24); },
  step(sr) { const d = buf(sr, 0.22); thock(d, sr, 92, 0, 1); noise(d, sr, { start: 0.015, length: 0.08, amp: 0.4, decay: 34, seed: 8, k: 0.16 }); return normalize(d, 0.26); },
  whistle(sr) { const d = buf(sr, 0.42); tone(d, sr, { freq: hz(84), length: 0.4, attack: 0.05, release: 0.12, amp: 0.8, vib: 0.009, rate: 6.2, harmonics: [1, 0.07] }); noise(d, sr, { length: 0.4, amp: 0.05, seed: 3, k: 0.75, env: swell(0.4) }); return normalize(d, 0.16); },
  talk(sr) { const d = buf(sr, 1.3); mumble(d, sr, 128, 9, 0.135, 31); return normalize(d, 0.36); },
  hello(sr) { const d = buf(sr, 0.7); mumble(d, sr, 140, 4, 0.15, 12); return normalize(d, 0.36); },
  you(sr) { const d = buf(sr, 0.8); mumble(d, sr, 250, 6, 0.115, 77, 0.5); return normalize(d, 0.22); },
  hum(sr) { const d = buf(sr, 0.8); tone(d, sr, { freq: (t) => 132 + 16 * Math.sin(t * 5.4), length: 0.66, attack: 0.08, release: 0.2, amp: 0.8, harmonics: [1, 0.4, 0.15] }); return normalize(d, 0.26); },
  munch(sr) { const d = buf(sr, 0.9), r = rng(14); for (const s of [0, 0.26, 0.5]) for (let i = 0; i < 5; i++) noise(d, sr, { start: s + r() * 0.08, length: 0.05, amp: 0.7, decay: 50, seed: 40 + i, k: 0.55 }); return normalize(d, 0.3); },
  // the telephones
  ring(sr) { const d = buf(sr, 2); ring(d, sr, 0, 1.15, 1); return normalize(d, 0.5); },
  purr(sr) { const d = buf(sr, 1.2); for (const f of [440, 480]) tone(d, sr, { freq: f, length: 1.05, amp: 0.5, attack: 0.02, release: 0.03 }); return normalize(d, 0.12); }, // what the one who rings hears
  lift(sr) { const d = buf(sr, 0.35); thock(d, sr, 760, 0, 0.9); thock(d, sr, 1250, 0.07, 0.5); return normalize(d, 0.36); },
  hook(sr) { const d = buf(sr, 0.4); thock(d, sr, 520, 0, 1); bell(d, sr, 1046, 0.02, 0.16, 0.3); return normalize(d, 0.36); },
  dialtone(sr) { const d = buf(sr, 0.9); for (let i = 0; i < 7; i++) tone(d, sr, { freq: [697, 770, 852, 941][(i * 3) % 4], start: i * 0.11, length: 0.075, amp: 0.4 }), tone(d, sr, { freq: [1209, 1336, 1477][(i * 2) % 3], start: i * 0.11, length: 0.075, amp: 0.4 }); return normalize(d, 0.13); },
  // lockers and doors
  pop(sr) { const d = buf(sr, 0.8); clang(d, sr, 420, 0, 0.7); tone(d, sr, { freq: (t) => 620 + 240 * t + 30 * Math.sin(t * 60), start: 0.05, length: 0.4, amp: 0.07, attack: 0.05, release: 0.15, harmonics: [1, 0.6, 0.4] }); clang(d, sr, 260, 0.38, 0.4); return normalize(d, 0.42); },
  bang(sr) { const d = buf(sr, 0.9); clang(d, sr, 230, 0, 1, 0.7); clang(d, sr, 340, 0.05, 0.5); thock(d, sr, 110, 0, 1); return normalize(d, 0.5); },
  swing(sr) { const d = buf(sr, 0.7), r = rng(9); for (let i = 0; i < 4; i++) clang(d, sr, 300 + r() * 160, i * 0.05 + r() * 0.02, 0.6, 0.35); return normalize(d, 0.38); },
  hide(sr) { const d = buf(sr, 0.9); tone(d, sr, { freq: (t) => 340 + 90 * Math.sin(t * 8), length: 0.35, amp: 0.1, attack: 0.05, release: 0.1, harmonics: [1, 0.7, 0.5] }); clang(d, sr, 190, 0.4, 0.8); return normalize(d, 0.34); },
  weld(sr) { const d = buf(sr, 2.2); clang(d, sr, 170, 0, 1, 1.2); tone(d, sr, { freq: (t) => 210 + 60 * t + 22 * Math.sin(t * 13), start: 0.3, length: 1.2, amp: 0.2, attack: 0.2, release: 0.3, harmonics: [1, 0.7, 0.5, 0.3] }); clang(d, sr, 240, 1.45, 0.7); return normalize(d, 0.5); },
  door(sr) { const d = buf(sr, 0.9); thock(d, sr, 620, 0, 0.8); noise(d, sr, { start: 0.06, length: 0.5, amp: 0.5, seed: 21, k: 0.07, env: swell(0.5) }); thock(d, sr, 120, 0.55, 0.9); return normalize(d, 0.34); },
  bar(sr) { const d = buf(sr, 1.1); clang(d, sr, 380, 0, 0.6, 0.3); noise(d, sr, { start: 0.05, length: 0.8, amp: 0.7, seed: 23, k: 0.06, env: swell(0.8) }); thock(d, sr, 84, 0.8, 0.7); return normalize(d, 0.36); },
  unlock(sr) { const d = buf(sr, 1.6); for (const [f, s] of [[2093, 0], [2637, 0.08], [3136, 0.17], [2349, 0.3]]) bell(d, sr, f, s, 0.35, 0.6); thock(d, sr, 700, 0.45, 1); thock(d, sr, 400, 0.6, 1); return normalize(d, 0.42); },
  tick(sr) { const d = buf(sr, 0.05); thock(d, sr, 2300, 0, 0.8); return normalize(d, 0.13); },
  click(sr) { const d = buf(sr, 0.1); thock(d, sr, 1100, 0, 1); return normalize(d, 0.22); },
  take(sr) { const d = buf(sr, 0.22); noise(d, sr, { length: 0.16, amp: 0.7, seed: 25, k: 0.28, env: swell(0.16) }); thock(d, sr, 420, 0.02, 0.6); return normalize(d, 0.26); },
  put(sr) { const d = buf(sr, 0.3); thock(d, sr, 150, 0, 1.1); noise(d, sr, { start: 0, length: 0.07, amp: 0.6, decay: 40, seed: 26, k: 0.2 }); return normalize(d, 0.34); },
  // office, library, history
  page(sr) { const d = buf(sr, 0.35); noise(d, sr, { length: 0.3, amp: 1, seed: 29, k: 0.7, env: swell(0.3) }); return normalize(d, 0.24); },
  film(sr) { const d = buf(sr, 0.4); noise(d, sr, { length: 0.35, amp: 1, seed: 33, k: 0.3, env: swell(0.35) }); thock(d, sr, 900, 0.3, 0.5); return normalize(d, 0.2); },
  magnet(sr) { const d = buf(sr, 0.16); thock(d, sr, 1500, 0, 1); thock(d, sr, 700, 0.012, 0.7); return normalize(d, 0.3); },
  punch(sr) { const d = buf(sr, 0.9); thock(d, sr, 300, 0, 1); clang(d, sr, 520, 0.09, 0.8, 0.3); bell(d, sr, 2093, 0.2, 0.45, 0.7); return normalize(d, 0.46); },
  fax(sr) { const d = buf(sr, 8.6), r = rng(61); tone(d, sr, { freq: 1100, length: 0.7, amp: 0.4 }); tone(d, sr, { freq: 2100, start: 0.9, length: 0.6, amp: 0.4 }); for (let i = 0; i < 38; i++) { tone(d, sr, { freq: 1300 + r() * 1100, start: 1.7 + i * 0.09, length: 0.085, amp: 0.26, harmonics: [1, 0.3] }); } noise(d, sr, { start: 1.7, length: 3.4, amp: 0.16, seed: 62, k: 0.6, env: () => 1 }); for (let i = 0; i < 24; i++) noise(d, sr, { start: 5.6 + i * 0.115, length: 0.085, amp: 0.5, seed: 70 + i, k: 0.3, env: swell(0.085) }); return normalize(d, 0.2); },
  print(sr) { const d = buf(sr, 2.6); for (let i = 0; i < 12; i++) { noise(d, sr, { start: i * 0.19, length: 0.15, amp: 0.7, seed: 90 + i, k: 0.45, env: swell(0.15) }); tone(d, sr, { freq: 620 + (i % 3) * 70, start: i * 0.19, length: 0.13, amp: 0.12 }); } thock(d, sr, 500, 2.35, 0.9); return normalize(d, 0.28); },
  // the cake, the wall, the banner
  flip(sr) { const d = buf(sr, 0.7); noise(d, sr, { length: 0.3, amp: 0.7, seed: 37, k: 0.2, env: swell(0.3) }); thock(d, sr, 140, 0.33, 1); noise(d, sr, { start: 0.34, length: 0.12, amp: 0.8, decay: 24, seed: 38, k: 0.09 }); return normalize(d, 0.42); },
  pour(sr) { const d = buf(sr, 1.4), r = rng(44); for (let i = 0; i < 9; i++) tone(d, sr, { freq: (t) => 500 + i * 60 + 900 * t, start: i * 0.1 + r() * 0.03, length: 0.09, amp: 0.4, attack: 0.006 }); for (let i = 0; i < 6; i++) bell(d, sr, hz(84 + i * 2), 0.8 + i * 0.05, 0.12, 0.5); return normalize(d, 0.3); },
  tile(sr) { const d = buf(sr, 0.5); bell(d, sr, 1175, 0, 0.6, 0.45); thock(d, sr, 1600, 0, 0.3); return normalize(d, 0.26); },
  wall(sr) { const d = buf(sr, 1.4); for (const [n, s] of [[60, 0], [64, 0.1], [67, 0.2], [72, 0.3]]) tone(d, sr, { freq: hz(n), start: s, length: 1, amp: 0.3, attack: 0.05, release: 0.3, decay: 1.6, harmonics: [1, 0.3, 0.2] }); return normalize(d, 0.3); },
  slide(sr) { const d = buf(sr, 0.9); noise(d, sr, { length: 0.7, amp: 1, seed: 52, k: 0.13, env: swell(0.7) }); thock(d, sr, 420, 0.66, 0.9); return normalize(d, 0.32); },
  wipe(sr) { const d = buf(sr, 0.6); for (const s of [0, 0.2]) noise(d, sr, { start: s, length: 0.24, amp: 0.8, seed: 55 + s * 10, k: 0.35, env: swell(0.24) }); return normalize(d, 0.2); },
  stencil(sr) { const d = buf(sr, 0.25); noise(d, sr, { length: 0.12, amp: 0.6, decay: 26, seed: 57, k: 0.5 }); thock(d, sr, 620, 0.02, 0.8); return normalize(d, 0.26); },
  roll(sr) { const d = buf(sr, 0.8); for (const [s, a] of [[0, 1], [0.34, 0.8]]) noise(d, sr, { start: s, length: 0.34, amp: a, seed: 58, k: 0.16, env: swell(0.34) }); return normalize(d, 0.3); },
  // the band: one note each, on a written C; the client plays them faster or slower for the others
  flute(sr) { const d = buf(sr, NOTE); tone(d, sr, { freq: hz(72), length: NOTE, amp: 0.8, attack: 0.04, release: 0.07, vib: 0.006, harmonics: [1, 0.22, 0.05] }); noise(d, sr, { length: NOTE, amp: 0.06, seed: 6, k: 0.6, env: swell(NOTE) }); return normalize(d, 0.2); },
  trumpet(sr) { const d = buf(sr, NOTE); tone(d, sr, { freq: hz(60), length: NOTE, amp: 0.6, attack: 0.02, release: 0.05, harmonics: [0.7, 1, 0.9, 0.7, 0.5, 0.34, 0.2, 0.12] }); return normalize(d, 0.17); },
  horn(sr) { const d = buf(sr, NOTE); tone(d, sr, { freq: hz(48), length: NOTE, amp: 0.8, attack: 0.045, release: 0.08, harmonics: [1, 0.85, 0.5, 0.26, 0.12, 0.05] }); return normalize(d, 0.24); },
  sax(sr) { const d = buf(sr, NOTE); tone(d, sr, { freq: hz(60), length: NOTE, amp: 0.6, attack: 0.03, release: 0.06, vib: 0.007, harmonics: [1, 0.5, 0.8, 0.35, 0.5, 0.2, 0.22, 0.1] }); return normalize(d, 0.18); },
  drum(sr) { const d = buf(sr, 0.5); tone(d, sr, { freq: (t) => 92 - 60 * Math.min(0.5, t), length: 0.4, amp: 1, decay: 9 }); noise(d, sr, { length: 0.05, amp: 0.4, decay: 60, seed: 7, k: 0.2 }); return normalize(d, 0.4); },
  snare(sr) { const d = buf(sr, 0.3); noise(d, sr, { length: 0.2, amp: 1, decay: 20, seed: 71, k: 0.6 }); tone(d, sr, { freq: 190, length: 0.12, amp: 0.5, decay: 24 }); return normalize(d, 0.16); },
  baton(sr) { const d = buf(sr, 0.5); thock(d, sr, 1300, 0, 1); thock(d, sr, 1300, 0.17, 1); thock(d, sr, 1300, 0.34, 0.9); return normalize(d, 0.32); },
  // out in the parking lot
  engine(sr) { const d = buf(sr, 2.4), r = rng(81); for (let i = 0; i < 2.4 * 27; i++) { thock(d, sr, 62 + (i % 4) * 5, i / 27 + r() * 0.002, 0.5); } tone(d, sr, { freq: 54, length: 2.4, amp: 0.4, harmonics: [1, 0.7, 0.5, 0.3, 0.2] }); noise(d, sr, { length: 2.4, amp: 0.22, seed: 82, k: 0.08, env: () => 1 }); return normalize(seamless(d, sr, 0.25), 0.26); },
  start(sr) { const d = buf(sr, 1.5), r = rng(84); for (let i = 0; i < 9; i++) { tone(d, sr, { freq: 150 + (i % 2) * 24, start: i * 0.085, length: 0.07, amp: 0.4, harmonics: [1, 0.8, 0.6, 0.4] }); } for (let i = 0; i < 22; i++) thock(d, sr, 70 + r() * 12, 0.8 + i * 0.03, 0.6 * (1 - i / 30)); return normalize(d, 0.32); },
  bump(sr) { const d = buf(sr, 0.8); thock(d, sr, 85, 0, 1.4); noise(d, sr, { start: 0.01, length: 0.3, amp: 0.6, decay: 16, seed: 86, k: 0.14 }); tone(d, sr, { freq: (t) => 300 - 160 * t, start: 0.05, length: 0.3, amp: 0.16, attack: 0.02, release: 0.1, vib: 0.05, rate: 18 }); return normalize(d, 0.46); },
  curb(sr) { const d = buf(sr, 0.6); thock(d, sr, 70, 0, 1.3); thock(d, sr, 105, 0.12, 0.8); noise(d, sr, { start: 0, length: 0.4, amp: 0.5, decay: 12, seed: 87, k: 0.1 }); return normalize(d, 0.42); },
  wheel(sr) { const d = buf(sr, 0.35); noise(d, sr, { length: 0.3, amp: 0.8, seed: 88, k: 0.12, env: swell(0.3) }); thock(d, sr, 500, 0.24, 0.3); return normalize(d, 0.16); },
  cardoor(sr) { const d = buf(sr, 0.6); thock(d, sr, 380, 0, 0.7); thock(d, sr, 95, 0.12, 1.4); noise(d, sr, { start: 0.12, length: 0.1, amp: 0.6, decay: 40, seed: 89, k: 0.2 }); return normalize(d, 0.42); },
  bus(sr) { const d = buf(sr, 7), r = rng(91); for (let i = 0; i < 6 * 17; i++) thock(d, sr, 50 + r() * 7, i / 17, 0.7 * Math.min(1, i / 40) * (i > 80 ? (102 - i) / 22 : 1)); noise(d, sr, { length: 6, amp: 0.5, seed: 92, k: 0.05, env: swell(6) }); noise(d, sr, { start: 5.4, length: 1.3, amp: 0.7, decay: 3, seed: 93, k: 0.65 }); return normalize(d, 0.42); },
  horn2(sr) { const d = buf(sr, 0.6); for (const f of [370, 466]) tone(d, sr, { freq: f, length: 0.5, amp: 0.4, attack: 0.02, release: 0.06, harmonics: [1, 0.8, 0.7, 0.5, 0.3] }); return normalize(d, 0.2); },
  // everybody else
  feet(sr) { const d = buf(sr, 5), r = rng(96); for (let i = 0; i < 260; i++) { const s = r() * 4.8; noise(d, sr, { start: s, length: 0.06, amp: 0.4 * Math.sin((s / 5) * Math.PI), decay: 40, seed: i + 1, k: 0.08 }); } for (let i = 0; i < 26; i++) { const f = 220 + r() * 190; tone(d, sr, { freq: (t) => f * (1 + 0.05 * Math.sin(t * 20)), start: r() * 4.4, length: 0.16, amp: 0.05, attack: 0.03, release: 0.06, harmonics: [1, 0.5, 0.3] }); } return normalize(d, 0.26); }, // ninety-six people in their socks
  shh(sr) { const d = buf(sr, 1.6); for (const [s, l, a] of [[0, 1.1, 1], [0.1, 1.2, 0.7], [0.3, 1.1, 0.6]]) noise(d, sr, { start: s, length: l, amp: a, seed: 100 + s * 10, k: 0.8, env: swell(l) }); return normalize(d, 0.2); },
  cheer(sr) { const d = buf(sr, 8), r = rng(103); for (let i = 0; i < 210; i++) { const f = 210 + r() * 420, s = r() * 6, l = 0.5 + r() * 1.3; tone(d, sr, { freq: (t) => f * (1 + 0.16 * Math.sin(Math.min(1, t / l) * Math.PI) + 0.012 * Math.sin(t * 34 + i)), start: s, length: l, amp: 0.1 * (1 - s / 9), attack: 0.1, release: 0.3, harmonics: [1, 0.7, 0.5, 0.3, 0.2] }); } for (let i = 0; i < 1300; i++) { const s = r() * 7.6; noise(d, sr, { start: s, length: 0.03, amp: (0.2 + r() * 0.4) * Math.min(1, s / 0.3) * Math.min(1, (7.9 - s) / 3), decay: 120, seed: i + 5, k: 0.4 + r() * 0.35 }); } return normalize(d, 0.62); },
  clap(sr) { const d = buf(sr, 6), r = rng(104); for (let i = 0; i < 1300; i++) { const s = r() * 5.7; noise(d, sr, { start: s, length: 0.03, amp: (0.2 + r() * 0.4) * Math.min(1, s / 0.4) * Math.min(1, (5.9 - s) / 2), decay: 120, seed: i + 5, k: 0.4 + r() * 0.35 }); } return normalize(d, 0.5); },
  caps(sr) { const d = buf(sr, 2.4), r = rng(106); noise(d, sr, { length: 0.8, amp: 0.9, seed: 107, k: 0.24, env: swell(0.8) }); for (let i = 0; i < 40; i++) noise(d, sr, { start: 1.2 + r() * 1.1, length: 0.04, amp: 0.35, decay: 60, seed: 110 + i, k: 0.2 }); return normalize(d, 0.36); },
  unroll(sr) { const d = buf(sr, 1.4); noise(d, sr, { length: 1, amp: 1, seed: 120, k: 0.22, env: (t) => (0.5 + 0.5 * Math.sin(t * 60)) * Math.max(0, 1 - t) }); thock(d, sr, 90, 0.95, 0.9); return normalize(d, 0.4); },
  cord(sr) { const d = buf(sr, 0.4); tone(d, sr, { freq: (t) => 240 + 120 * t + 14 * Math.sin(t * 70), length: 0.3, amp: 0.2, attack: 0.04, release: 0.1, harmonics: [1, 0.7, 0.4] }); thock(d, sr, 300, 0.02, 0.4); return normalize(d, 0.22); },
  // good and bad news
  no(sr) { const d = buf(sr, 0.6); for (const [n, s] of [[52, 0], [47, 0.16]]) tone(d, sr, { freq: hz(n), start: s, length: 0.24, amp: 0.7, attack: 0.01, release: 0.08, harmonics: [1, 0.7, 0.4, 0.25] }); return normalize(d, 0.28); },
  good(sr) { const d = buf(sr, 2.2); [[60, 0], [64, 0.12], [67, 0.24], [72, 0.38], [76, 0.52]].forEach(([n, s]) => { pluck(d, sr, hz(n), s, 0.8); bell(d, sr, hz(n + 12), s, 0.22, 1.1); }); return normalize(d, 0.46); },
  bell(sr) { const d = buf(sr, 2.6); for (let i = 0; i < 42; i++) bell(d, sr, i % 2 ? 1760 : 1865, i / 24, 0.5 * Math.min(1, (44 - i) / 6), 0.5); return normalize(d, 0.36); }, // the bell that ends the day
  // the building itself: lights that hum, crickets, a flagpole
  evening(sr) { const d = buf(sr, 12), r = rng(130); tone(d, sr, { freq: 120, length: 12, amp: 0.16, harmonics: [1, 0.5, 0.2] }); for (let i = 0; i < 30; i++) { const s = r() * 11.2; for (let j = 0; j < 4; j++) tone(d, sr, { freq: 4100 + (i % 3) * 160, start: s + j * 0.055, length: 0.035, amp: 0.05, attack: 0.008, release: 0.012 }); } noise(d, sr, { length: 12, amp: 0.4, seed: 131, k: 0.018, env: (t) => 0.7 + 0.3 * Math.sin(t * 1.047) }); return normalize(seamless(d, sr, 0.8), 0.1); },
  outside(sr) { const d = buf(sr, 12), r = rng(140); noise(d, sr, { length: 12, amp: 0.9, seed: 141, k: 0.03, env: (t) => 0.6 + 0.4 * Math.sin(t * 0.785) }); for (let i = 0; i < 46; i++) { const s = r() * 11.2, f = 3900 + (i % 4) * 180; for (let j = 0; j < 5; j++) tone(d, sr, { freq: f, start: s + j * 0.05, length: 0.033, amp: 0.13, attack: 0.008, release: 0.012 }); } for (let i = 0; i < 7; i++) { const s = r() * 10.6, f = 1900 + r() * 900; for (let j = 0; j < 3; j++) tone(d, sr, { freq: (t) => f * (1.1 - t * 1.6 + j * 0.05), start: s + j * 0.16, length: 0.12, amp: 0.2, attack: 0.02, release: 0.04 }); } return normalize(seamless(d, sr, 0.8), 0.13); },
};

export function registerSounds(audio) { for (const [name, generate] of Object.entries(SOUNDS)) audio.register(`oc-${name}`, synth(generate)); }
export const BAND = [{ s: 'flute', base: 72 }, { s: 'trumpet', base: 60 }, { s: 'horn', base: 48 }, { s: 'sax', base: 60 }]; // the note each of them was recorded on
