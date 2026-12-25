// The shaker: five pendulums hanging from one table. Every push swings all of them a little; only the one whose own rhythm you push in keeps the swing.
// Pure: a push is { t, s } (when, and from which side: 1 or -1). A pendulum's swing is a turning arrow (x, y) that fades.
export const T = [1.0, 1.3, 1.7, 2.2, 2.8]; // seconds for a full swing
export const KICK = 0.22, WAKE = 0.85, FADE = 3; // it forgets within a few swings
export const LENGTH = T.map((t) => (9.81 * t * t) / (4 * Math.PI * Math.PI)); // meters, like real ones
export const still = () => T.map(() => [0, 0]);
// The swings at time t (seconds after the last push)
export const fade = (sw, dt) => sw.map(([x, y], i) => { const a = (2 * Math.PI * dt) / T[i], k = Math.exp(-dt / (FADE * T[i])); return [k * (x * Math.cos(a) - y * Math.sin(a)), k * (x * Math.sin(a) + y * Math.cos(a))]; });
export const push = (sw, dt, side) => fade(sw, dt).map(([x, y]) => [x, y + KICK * side]);
export const size = ([x, y]) => Math.hypot(x, y);
export const awake = (sw) => sw.findIndex((s) => size(s) >= WAKE);
// The old earthquakes on the wall: how many waves fit in ten seconds
export const waves = (i) => 10 / T[i];
