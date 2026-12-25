// The hill: where slow lava goes, on the model table and for real. Pure: no page, no Three.js.
// Columns run from west (0, the station's side) to east, rows from the top of the hill (0) down to the shore (H - 1).
// Lava takes the lowest open cell next to anything it has already filled, so it runs downhill, fills hollows, and spills over the lowest edge.
export const W = 14, H = 20, WALL = 3, WALLS = 3;
export const STATION = [0, 4], HARBOR = [10, 13]; // columns along the shore; between them is open beach, where a pier is no use to anybody
export const VENTS = [2, 4, 6, 8, 10, 12]; // columns in row 0, A to F
export const at = (c, r) => r * W + c, col = (i) => i % W, row = (i) => Math.floor(i / W);
export const endOf = (i) => (row(i) !== H - 1 ? null : col(i) <= STATION[1] ? 'station' : col(i) >= HARBOR[0] ? 'harbor' : 'beach');

// The cells it fills, in order, from a vent to the shore. walls: cells that were made higher
export function flow(h, vent, walls = []) {
  const high = (i) => h[i] + (walls.includes(i) ? WALL : 0), done = new Set(), open = new Set([at(VENTS[vent], 0)]), path = [];
  while (open.size) {
    let best = -1; for (const i of open) if (best < 0 || high(i) < high(best) || (high(i) === high(best) && i > best)) best = i;
    open.delete(best); done.add(best); path.push(best); if (endOf(best)) break;
    const c = col(best), r = row(best); for (const [dc, dr] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { const x = c + dc, y = r + dr; if (x < 0 || x >= W || y < 0 || y >= H) continue; const i = at(x, y); if (!done.has(i)) open.add(i); }
  }
  return path;
}
export const ending = (path) => endOf(path.at(-1));

// The fewest walls (up to max) that bring it to the harbor, trying only cells it would run through. row 0 can't be walled: it's too hot up there
export function plan(h, vent, max = WALLS, budget = { n: 60000 }) {
  let edge = [[]]; const seen = new Set(['']);
  for (let k = 0; k <= max; k++) {
    const next = [];
    for (const walls of edge) {
      if (budget.n-- < 0) return null;
      const path = flow(h, vent, walls); if (ending(path) === 'harbor') return walls; if (k === max) continue;
      for (const i of path) { if (row(i) < 1 || row(i) > H - 2 || walls.includes(i)) continue; const w = [...walls, i].sort((a, b) => a - b), key = w.join(); if (!seen.has(key)) { seen.add(key); next.push(w); } }
    }
    edge = next;
  }
  return null;
}

// A hill that slopes to the shore, with a few winding valleys, always the same one for the same seed. The ones in hills.js were tried out beforehand:
// the lava runs into the station by itself, and two walls or fewer won't do.
export function hillFrom(seed) {
  let n = seed; const rand = () => (n = (n * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 5; i++) rand();
  const h = new Array(W * H), bumps = Array.from({ length: 16 }, () => [rand() * W, 1 + rand() * (H - 3), 0.6 + rand() * 1.5, 1.2 + rand() * 1.5]), lean = 0.12 + rand() * 0.16;
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) { let v = (H - r) * 0.42 + c * lean; for (const [x, y, a, s] of bumps) v += a * Math.exp(-((c - x) ** 2 + (r - y) ** 2) / (2 * s * s)); h[at(c, r)] = Math.round(v * 20) / 20; }
  return h;
}
