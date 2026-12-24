// The cork boulder on its ramp. Where it is depends only on the state and the time: { s0, v, t0, base }, counted in notches (0 is the foot of the
// ramp, 1 to 3 are the notches, 4 is the cradle at the top). It never rolls back past the last notch that has a wedge in it.
import { RAMP, groundAt } from './vault.js';

export const R = 1.5, TOP = 4, CLIMB = 9000, FALL = 3600, PUSH_MS = 7000, REST_MS = 4000;
const FIRST = -14.4, LAST = -27.4;
export const rockX = (s) => FIRST + ((LAST - FIRST) * s) / TOP;
export const rockY = (s) => groundAt(rockX(s), -8.5) + R * 1.06;
export const ROCK_Z = -8.5;
export const sAt = (b, now) => Math.max(b.base, Math.min(b.base + 1, b.s0 + b.v * (now - b.t0)));
export const SLOPE = Math.atan2(RAMP.up, RAMP.foot - RAMP.top);
export const speedFor = (n) => (n ? (1 + 0.28 * Math.min(2, n - 1)) / CLIMB : -1 / FALL);
// Start going another way from where it is now
export const turnTo = (b, now, v) => ({ ...b, s0: sAt(b, now), v, t0: now });
export const atRest = (b, now) => sAt(b, now) >= b.base + 1 - 1e-6;
// The right place to put your shoulder: on the low side of it, close by
export function canPush(b, now, [x, , z]) { const dx = x - rockX(sAt(b, now)); return dx > 0.2 && dx < 3.6 && Math.abs(z - ROCK_Z) < 2.3; }
