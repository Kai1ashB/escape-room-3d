// Little things that happen every now and then (a chime, a line of small talk): the same one, at the same moment, for
// everybody in the room. Hand it the map's shared time (ctx.time) each frame: it returns the line when one is due.
// first, every: seconds. start: a number that differs from game to game (when it began), so they don't always come in the same order.
export function moments(lines, { first = 150, every = 200 } = {}) {
  let at = null;
  return (t, start = 0) => {
    const n = Math.floor((t - first) / every), was = at;
    at = n;
    if (was === null || n <= was || n < 0) return null; // (just come in: the next one will do)
    return lines[(n + Math.floor(Math.abs(start) / 1000)) % lines.length];
  };
}

// A number from 0 to 1 for thing number i (k: which of its numbers): confetti and the like, thrown the same way on every screen
export const scatter = (i, k = 0) => { const v = Math.sin(i * 12.9898 + k * 78.233 + 1.7) * 43758.5453; return v - Math.floor(v); };
