// An afterimage: eight seconds of somebody, over and over. It's kept as a short string (it travels with the
// room's state), one place every 0.2 s, filed under WHEN in the city's eight-second loop it happened. So
// everybody's copy, and the host, agree on where each afterimage is at any moment. Pure logic.
import { LOOP, SAMPLES } from './data.js';

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', STEP = LOOP / SAMPLES, PER = 7;
const RANGE = [[-24, 116], [-4, 112], [-24, 24]]; // meters: x, y (the feet), z
const TAU = Math.PI * 2, wrap = (a) => a - TAU * Math.round(a / TAU);
export const PATH_LENGTH = SAMPLES * PER;
export const slotOf = (phase) => Math.floor(phase / STEP) % SAMPLES;

// places: one [x, y, z, yaw] for each of the 40 slots
export function encodePath(places) {
  let s = '';
  for (const [x, y, z, yaw] of places) {
    [x, y, z].forEach((v, k) => { const [a, b] = RANGE[k], n = Math.max(0, Math.min(4095, Math.round(((v - a) / (b - a)) * 4095))); s += ABC[n >> 6] + ABC[n & 63]; });
    s += ABC[Math.round((((yaw % TAU) + TAU) % TAU) / TAU * 64) % 64];
  }
  return s;
}
const known = new Map();
export function decodePath(path) {
  if (known.has(path)) return known.get(path);
  if (typeof path !== 'string' || path.length !== PATH_LENGTH || /[^\w-]/.test(path)) return null;
  const out = [];
  for (let i = 0; i < SAMPLES; i++) {
    const c = [...path.slice(i * PER, i * PER + PER)].map((q) => ABC.indexOf(q));
    out.push([...RANGE.map(([a, b], k) => a + ((c[k * 2] * 64 + c[k * 2 + 1]) / 4095) * (b - a)), (c[6] / 64) * TAU]);
  }
  if (known.size > 64) known.clear();
  known.set(path, out);
  return out;
}
const gap = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), JUMP = 1.7; // farther than anybody runs in 0.2 s: where the loop starts over
// Could somebody really have done that? One jump at most (from the end back to the start), and a real pace otherwise
export const honestPath = (places) => places.filter((p, i) => gap(p, places[(i + 1) % SAMPLES]) > JUMP).length <= 1;
// Where it is at this moment of the loop, and how fast it's going: { x, y, z, yaw, v }
export function echoAt(path, phase) {
  const p = decodePath(path);
  if (!p) return null;
  const f = (((phase % LOOP) + LOOP) % LOOP) / STEP, i = Math.floor(f) % SAMPLES, k = f - Math.floor(f), a = p[i], b = p[(i + 1) % SAMPLES], cut = gap(a, b) > JUMP;
  const m = (n) => (cut ? a[n] : a[n] + (b[n] - a[n]) * k);
  let v = 0;
  for (let j = 0; j < 3; j++) { const d = gap(p[(i - j + SAMPLES) % SAMPLES], p[(i - j + 1 + SAMPLES) % SAMPLES]); if (d <= JUMP) v += d; }
  return { x: m(0), y: m(1), z: m(2), yaw: cut ? a[3] : a[3] + wrap(b[3] - a[3]) * k, v: v / 0.6 };
}
