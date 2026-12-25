// The Syrup Sea: floor plates on a tank of golden syrup. Heat pushes them apart, cold pulls them together. Pure: no page, no Three.js.
// Cells are 2.4 m, x from west (0) to east, z from the high north dock (0) to the south dock.
// A burner works in a cross: the first plate within REACH cells to the north, east, south and west of it goes one cell away (heat) or one cell nearer (cold).
// A thin ocean plate dives under a thick continent. Two oceans, or two continents, can't pass each other; two continents that are pushed together make a mountain.
export const W = 5, H = 6, REACH = 2;
export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
// kind 'c' continent, 'o' ocean; w × d cells
export const PLATES = [{ k: 'c', w: 2, d: 1 }, { k: 'c', w: 1, d: 2 }, { k: 'o', w: 2, d: 1 }, { k: 'o', w: 1, d: 1 }];

const covers = (i, p, x, z) => x >= p[0] && x < p[0] + PLATES[i].w && z >= p[1] && z < p[1] + PLATES[i].d;
const meet = (i, p, j, q) => p[0] < q[0] + PLATES[j].w && q[0] < p[0] + PLATES[i].w && p[1] < q[1] + PLATES[j].d && q[1] < p[1] + PLATES[i].d;
export const inTank = (i, p) => p[0] >= 0 && p[1] >= 0 && p[0] + PLATES[i].w <= W && p[1] + PLATES[i].d <= H;
// The plate you'd stand on at a cell: a continent is always on top
export function topAt(pos, x, z) { let best = -1; pos.forEach((p, i) => { if (covers(i, p, x, z) && (best < 0 || PLATES[i].k === 'c')) best = i; }); return best; }
// Do these two share an edge, or lie over each other?
export function touching(i, p, j, q) {
  if (meet(i, p, j, q)) return true;
  const ox = Math.min(p[0] + PLATES[i].w, q[0] + PLATES[j].w) - Math.max(p[0], q[0]), oz = Math.min(p[1] + PLATES[i].d, q[1] + PLATES[j].d) - Math.max(p[1], q[1]);
  return (ox === 0 && oz > 0) || (oz === 0 && ox > 0);
}
// Which plates a burner reaches, and which way each would go: [{ i, d }]
export function reached(pos, b, heat) {
  const out = []; if (topAt(pos, b[0], b[1]) >= 0) return out; // right on top of it nothing happens: it only gets warm
  DIRS.forEach(([dx, dz], n) => { for (let r = 1; r <= REACH; r++) { const x = b[0] + dx * r, z = b[1] + dz * r, i = x < 0 || z < 0 || x >= W || z >= H ? -1 : topAt(pos, x, z); if (i < 0) continue; if (!out.some((o) => o.i === i)) out.push({ i, d: heat ? n : (n + 2) % 4, r }); break; } });
  return out;
}
// One turn of a wheel. Returns { pos, moved: [i], ram: [[i, j]] (continents pushed into each other), dived: [i] }
export function turn(pos, b, heat) {
  const next = pos.map((p) => [...p]), moved = [], ram = [], blocked = []; let left = reached(pos, b, heat);
  for (let again = true; again && left.length;) { // whoever has room goes first, so the order doesn't matter
    again = false;
    for (const o of [...left]) {
      const to = [next[o.i][0] + DIRS[o.d][0], next[o.i][1] + DIRS[o.d][1]]; if (!inTank(o.i, to)) continue;
      if (next.some((q, j) => j !== o.i && PLATES[j].k === PLATES[o.i].k && meet(o.i, to, j, q))) continue;
      next[o.i] = to; moved.push(o.i); left = left.filter((q) => q !== o); again = true;
    }
  }
  for (const o of left) { const to = [next[o.i][0] + DIRS[o.d][0], next[o.i][1] + DIRS[o.d][1]]; if (!inTank(o.i, to)) continue; next.forEach((q, j) => { if (j === o.i || PLATES[j].k !== PLATES[o.i].k || !meet(o.i, to, j, q)) return; blocked.push([o.i, j]); if (PLATES[o.i].k === 'c') ram.push([Math.min(o.i, j), Math.max(o.i, j)]); }); }
  return { pos: next, moved, ram, blocked };
}
// The edge two plates share: the cells on either side of it, [[x, z, x2, z2]]
export function seam(pos, i, j) {
  const out = []; for (let x = pos[i][0]; x < pos[i][0] + PLATES[i].w; x++) for (let z = pos[i][1]; z < pos[i][1] + PLATES[i].d; z++) for (const [dx, dz] of DIRS) if (covers(j, pos[j], x + dx, z + dz)) out.push([x, z, x + dx, z + dz]);
  return out;
}
// A mountain helps when it stands against the north dock
export const atDock = (pos, i, j) => seam(pos, i, j).some(([, z, , z2]) => z === 0 || z2 === 0);

const key = (pos, on) => pos.map((p) => p.join('')).join('') + on;
// Everywhere a rider can walk to from plate `on` (-1: the south dock)
export function walk(pos, on) {
  const seen = new Set([on]), todo = [on];
  while (todo.length) { const a = todo.pop(); pos.forEach((p, i) => { if (seen.has(i)) return; if (a < 0 ? p[1] + PLATES[i].d === H : touching(a, pos[a], i, p)) { seen.add(i); todo.push(i); } }); if (a >= 0 && !seen.has(-1) && pos[a][1] + PLATES[a].d === H) { seen.add(-1); todo.push(-1); } }
  return [...seen].sort((a, b) => a - b);
}
// The fewest turns that bring somebody up to the north dock; null when it can't be done. riderless: only the mountain has to stand
export function solve(pos, burners, { on = [-1], limit = 60000 } = {}) {
  const g0 = reach(pos, on), start = { pos, on: g0, by: null, n: 0 }, seen = new Set([key(pos, g0)]); let edge = [start], count = 0;
  while (edge.length) {
    const next = [];
    for (const s of edge) for (let b = 0; b < burners.length; b++) for (const heat of [true, false]) {
      const t = turn(s.pos, burners[b], heat), step = { b, heat };
      for (const [i, j] of t.ram) if (atDock(t.pos, i, j)) { const w = reach(t.pos, s.on); if (w.includes(i) || w.includes(j)) { const path = [step]; for (let q = s; q.by; q = q.from) path.push(q.by); return path.reverse(); } }
      if (!t.moved.length) continue;
      const w = reach(t.pos, s.on), k = key(t.pos, w); if (seen.has(k)) continue; seen.add(k); if (++count > limit) return null; next.push({ pos: t.pos, on: w, by: step, from: s, n: s.n + 1 });
    }
    edge = next;
  }
  return null;
}
// After the plates have moved, everything a rider who was free to be on any of `on` can get to
function reach(pos, on) { const out = new Set(); for (const o of on) if (!out.has(o)) for (const i of walk(pos, o)) out.add(i); return [...out].sort((a, b) => a - b); }

// The same with somebody on it: which plate to be on for every turn, [{ on, b, heat }], changing as seldom as possible. `on`: where people are now
export function guide(pos, burners, on = [-1]) {
  const turns = solve(pos, burners, { on }); if (!turns) return null; const at = [pos]; for (const t of turns) at.push(turn(at.at(-1), burners[t.b], t.heat).pos); const ram = turn(at.at(-2), burners[turns.at(-1).b], turns.at(-1).heat).ram.filter(([i, j]) => atDock(at.at(-1), i, j)).flat();
  let costs = new Map(on.map((o) => [o, { cost: 0, by: null }])); const steps = [];
  for (const [k, t] of turns.entries()) {
    const next = new Map(); for (const [o, c] of costs) for (const to of walk(at[k], o)) { const cost = c.cost + (to === o ? 0 : 1); if (!(next.get(to)?.cost <= cost)) next.set(to, { cost, by: o }); }
    steps.push({ next, t }); costs = new Map([...next].map(([o, c]) => [o, { cost: c.cost }]));
  }
  const far = (o) => (ram.includes(o) ? 0 : walk(at.at(-1), o).some((q) => ram.includes(q)) ? 1 : 99); let end = [...costs].map(([o, c]) => [o, c.cost + far(o)]).filter(([, c]) => c < 99).sort((a, b) => a[1] - b[1])[0]?.[0]; if (end === undefined) return null; const out = []; for (const { next, t } of steps.reverse()) { out.unshift({ on: end, b: t.b, heat: t.heat }); end = next.get(end).by; } return Object.assign(out, { from: end });
}

// A tank that takes at least `least` turns
export function makeTank(rand, least = 9, most = 14) {
  const int = (n) => Math.floor(rand() * n);
  for (let tries = 0; tries < 4000; tries++) {
    const burners = []; while (burners.length < 4) { const b = [int(W), 1 + int(H - 1)]; if (burners.every((q) => Math.abs(q[0] - b[0]) + Math.abs(q[1] - b[1]) >= 2)) burners.push(b); }
    const pos = []; let ok = true; for (let i = 0; i < PLATES.length && ok; i++) { ok = false; for (let k = 0; k < 20 && !ok; k++) { const p = [int(W), 1 + int(H - 1)]; if (inTank(i, p) && pos.every((q, j) => !meet(i, p, j, q))) { pos.push(p); ok = true; } } }
    if (!ok || !pos.some((p, i) => p[1] + PLATES[i].d === H)) continue;
    const s = solve(pos, burners, { limit: 9000 }); if (s && s.length >= least && s.length <= most) return { burners, pos, best: s.length };
  }
  return null;
}
