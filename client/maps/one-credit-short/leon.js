// Leon Applegate, custodian: where he is, where he's going and what he can see. Pure functions of a plan and the time, so the
// host only has to send a new plan when something changes his mind, and every computer knows where he is at every moment.
//
// A plan is one of
//   { mode: 'round', t0, off }            his rounds, off seconds into them at t0
//   { mode: 'walk', t0, pts, v, why, n }  on his way somewhere: why is 'phone', 'locker', 'home' or 'quad', n which one
//   { mode: 'stand', t0, at, a, ms, why, n, spin }  standing: on the phone, shutting a locker, looking around, handing you a cookie
// Angles are for rotation.y: 0 faces south (+z), a quarter turn faces east.
import { CORNER, inHall, inBox, ROOMS, onLine, toHall, hallPath, lengthOf, tidy, placeOf } from './school.js';

export const SPEED = 1.45, HURRY = 2.2; // m/s
export const RANGE = 9, CONE = 0.72, TOUCH = 1.1; // what the flashlight shows: meters, and how far to either side (about 41 degrees)
export const NOTICE_MS = 850; // how long you can be in the light before he's sure
export const HEARS = 8.5; // running, from this close
export const TIDY_FROM = 11; // an open locker, from this far
export const COFFEE = [22.6, 5.8];

const STOPS = [
  { why: 'trophies', at: [0, 10], face: 0, s: 3.6 }, { why: 'clock', at: [0, -10], face: Math.PI, s: 3.6 },
  { why: 'fern', at: [-15.4, -10], face: 0, s: 3.6 }, { why: 'fountain', at: [-8.6, 10], face: Math.PI, s: 3.2 }, { why: 'moose', at: [9, -10], face: 0, s: 3 },
];
export const COFFEE_S = 7;
const heading = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);

// His rounds: east and west say which way he takes each half of the eight
export function roundOf({ east, west }) {
  const nodes = [...(east > 0 ? 'BCDEB' : 'BEDCB'), ...(west > 0 ? 'AFEB' : 'EFAB')].map((k) => CORNER[k]);
  const segs = [], used = new Set();
  let t = 0;
  const go = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < 0.01) return; segs.push({ a, b, t0: t, t1: t + d / SPEED }); t += d / SPEED; };
  const stop = ({ at, face, why, s }) => { segs.push({ at, face, why, t0: t, t1: t + s }); t += s; };
  for (let i = 0; i < nodes.length - 1; i++) {
    const [a, b] = [nodes[i], nodes[i + 1]], along = (p) => Math.hypot(p[0] - a[0], p[1] - a[1]);
    const here = STOPS.filter((s) => !used.has(s.why) && (a[0] === b[0] ? Math.abs(s.at[0] - a[0]) < 0.01 && (s.at[1] - a[1]) * (s.at[1] - b[1]) <= 0 : Math.abs(s.at[1] - a[1]) < 0.01 && (s.at[0] - a[0]) * (s.at[0] - b[0]) <= 0) && along(s.at) < Math.hypot(b[0] - a[0], b[1] - a[1]) - 0.01).map((s) => ({ ...s, d: along(s.at) }));
    if (a[0] === 18 && b[0] === 18) here.push({ why: 'coffee', d: along([18, COFFEE[1]]) });
    let from = a;
    for (const s of here.sort((p, q) => p.d - q.d)) {
      if (s.why === 'coffee') { const door = [18, COFFEE[1]]; go(from, door); go(door, COFFEE); stop({ at: COFFEE, face: Math.PI / 2, why: 'coffee', s: COFFEE_S }); go(COFFEE, door); from = door; } else { used.add(s.why); go(from, s.at); stop(s); from = s.at; }
    }
    go(from, b);
  }
  return { segs, T: t };
}
const segAt = (round, tau) => round.segs.find((s) => tau < s.t1) ?? round.segs.at(-1);
export function onRound(round, tau) {
  const q = ((tau % round.T) + round.T) % round.T, s = segAt(round, q);
  if (s.at) return { x: s.at[0], z: s.at[1], a: s.face, moving: false, why: s.why };
  const k = (q - s.t0) / (s.t1 - s.t0);
  return { x: s.a[0] + (s.b[0] - s.a[0]) * k, z: s.a[1] + (s.b[1] - s.a[1]) * k, a: heading(s.a, s.b), moving: true, why: 'round' };
}
// When he's next at a spot, no earlier than `after` seconds into his rounds
export function whenAt(round, [x, z], after = 0) {
  let best = Infinity;
  for (const s of round.segs) {
    if (s.at) continue;
    const L = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]), k = ((x - s.a[0]) * (s.b[0] - s.a[0]) + (z - s.a[1]) * (s.b[1] - s.a[1])) / (L * L);
    if (k < -0.001 || k > 1.001 || Math.hypot(s.a[0] + (s.b[0] - s.a[0]) * k - x, s.a[1] + (s.b[1] - s.a[1]) * k - z) > 0.05) continue;
    let t = s.t0 + k * (s.t1 - s.t0);
    while (t < after - 1e-6) t += round.T;
    best = Math.min(best, t);
  }
  return best;
}

export const walkEnds = (plan) => plan.t0 + (lengthOf(plan.pts) / plan.v) * 1000;
export const planEnds = (plan) => (plan.mode === 'walk' ? walkEnds(plan) : plan.mode === 'stand' ? plan.t0 + plan.ms : Infinity);
export function leonAt(plan, now, round) {
  if (plan.mode === 'round') return onRound(round, Math.max(0, now - plan.t0) / 1000 + plan.off);
  if (plan.mode === 'stand') { const k = Math.max(0, Math.min(1, (now - plan.t0) / plan.ms)); return { x: plan.at[0], z: plan.at[1], a: plan.a + (plan.spin ? plan.spin * Math.PI * 2 * k : 0), moving: false, why: plan.why }; }
  let d = (Math.max(0, now - plan.t0) / 1000) * plan.v;
  for (let i = 1; i < plan.pts.length; i++) {
    const [a, b] = [plan.pts[i - 1], plan.pts[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d <= L || i === plan.pts.length - 1) { const k = L ? Math.min(1, d / L) : 1; return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, a: heading(a, b), moving: d < L, why: plan.why }; }
    d -= L;
  }
  return { x: plan.pts[0][0], z: plan.pts[0][1], a: 0, moving: false, why: plan.why };
}

// ----- What he can see -----
// Nothing in the way between two spots in the halls
export function clearHall(ax, az, bx, bz) {
  const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25);
  for (let i = 0; i <= n; i++) if (!inHall(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n, 0.02)) return false;
  return true;
}
// How well he sees somebody standing at x, z: 0 not at all, up to 1 right in front of him. In a hall he sees down the hall; in a
// room he sees that room. The lobby is everybody's.
export function sees(pose, x, z) {
  const dx = x - pose.x, dz = z - pose.z, d = Math.hypot(dx, dz);
  if (d > RANGE) return 0;
  const mine = placeOf(x, z), his = placeOf(pose.x, pose.z);
  if (!mine || mine === 'lobby' || mine !== his) return 0;
  if (d > TOUCH) { let off = Math.abs(Math.atan2(dx, dz) - pose.a) % (Math.PI * 2); if (off > Math.PI) off = Math.PI * 2 - off; if (off > CONE) return 0; }
  if (mine === 'hall' && !clearHall(pose.x, pose.z, x, z)) return 0;
  return 1 - (d / RANGE) * 0.62;
}
// The nearest open locker he notices: spots [{ n, at: [x, z] }]
export function noticed(pose, spots) {
  let best = null;
  for (const s of spots) { const d = Math.hypot(s.at[0] - pose.x, s.at[1] - pose.z); if (d < TIDY_FROM && (!best || d < best.d) && inHall(pose.x, pose.z, 0.02) && clearHall(pose.x, pose.z, ...s.at)) best = { ...s, d }; }
  return best;
}
export { toHall, hallPath, tidy, onLine, inBox, ROOMS };
