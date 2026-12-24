// How a ball flies, bounces, hits a rim and rolls to a stop. Only the throw is sent to the others: everybody
// (the host too) works out the same flight from it. So this uses nothing but + - * / and square roots, which
// give the same answer in every browser, and steps of exactly 1/120 s.
export const G = 9.8, STEP = 1 / 120, MOST_T = 9;

// boxes: [x0, y0, z0, x1, y1, z1]; hoops: [{ id, c: [x, y, z], R, board: [axis, face, side] }]
// kind: { r: radius, up: how much of the speed a floor gives back, side: the same for walls and glass, roll: how fast a roll slows }
export function fly(p0, v0, { boxes, hoops, kind }) {
  const { r, up, side, roll } = kind, most = Math.round(MOST_T / STEP);
  let [x, y, z] = p0, [vx, vy, vz] = v0, n = 0, still = 0, score = null, glass = false;
  const path = [x, y, z], hits = [];
  const near = boxes; // (few enough to try them all)
  while (n < most) {
    n++;
    const y0 = y;
    vy -= G * STEP;
    x += vx * STEP; y += vy * STEP; z += vz * STEP;
    for (let b = 0; b < near.length; b++) {
      const q = near[b];
      if (x + r < q[0] || x - r > q[3] || y + r < q[1] || y - r > q[4] || z + r < q[2] || z - r > q[5]) continue;
      const cx = x < q[0] ? q[0] : x > q[3] ? q[3] : x, cy = y < q[1] ? q[1] : y > q[4] ? q[4] : y, cz = z < q[2] ? q[2] : z > q[5] ? q[5] : z;
      let dx = x - cx, dy = y - cy, dz = z - cz, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d >= r) continue;
      if (d < 1e-6) { // its middle got inside: out by the nearest face
        const out = [x - q[0], q[3] - x, y - q[1], q[4] - y, z - q[2], q[5] - z]; let k = 0;
        for (let i = 1; i < 6; i++) if (out[i] < out[k]) k = i;
        dx = k === 0 ? -1 : k === 1 ? 1 : 0; dy = k === 2 ? -1 : k === 3 ? 1 : 0; dz = k === 4 ? -1 : k === 5 ? 1 : 0; d = 1;
        x += dx * (out[k] + r); y += dy * (out[k] + r); z += dz * (out[k] + r);
      } else { dx /= d; dy /= d; dz /= d; x += dx * (r - d); y += dy * (r - d); z += dz * (r - d); }
      const vn = vx * dx + vy * dy + vz * dz;
      if (vn >= 0) continue;
      const floor = dy > 0.7, e = floor ? (vn > -0.7 ? 0 : up) : side;
      if (vn < -0.7) hits.push([n * STEP, floor ? 'floor' : q[6] ?? 'wall', -vn]);
      if (q[6] === 'glass') glass = true;
      vx -= (1 + e) * vn * dx; vy -= (1 + e) * vn * dy; vz -= (1 + e) * vn * dz;
      if (floor) { const k = vn < -0.7 ? 0.94 : 1; vx *= k; vz *= k; }
    }
    for (let h = 0; h < hoops.length; h++) {
      const { id, c, R } = hoops[h], dx = x - c[0], dz = z - c[2], far = Math.sqrt(dx * dx + dz * dz);
      if (far > R + r + 0.05 || y > c[1] + r + 0.3 || y < c[1] - r - 0.5) continue;
      if (y0 > c[1] && y <= c[1] && vy < 0 && far < R) { if (!score) { score = { id, t: n * STEP, glass }; hits.push([n * STEP, 'net', 1]); } vx *= 0.3; vz *= 0.3; vy *= 0.55; } // the net slows it
      if (far < 1e-6) continue;
      const nx = x - (c[0] + (dx / far) * R), ny = y - c[1], nz = z - (c[2] + (dz / far) * R), d = Math.sqrt(nx * nx + ny * ny + nz * nz), s = r + 0.012;
      if (d >= s || d < 1e-6) continue;
      const ux = nx / d, uy = ny / d, uz = nz / d, vn = vx * ux + vy * uy + vz * uz;
      x += ux * (s - d); y += uy * (s - d); z += uz * (s - d);
      if (vn >= 0) continue;
      if (vn < -0.6) hits.push([n * STEP, 'rim', -vn]);
      vx -= 1.55 * vn * ux; vy -= 1.55 * vn * uy; vz -= 1.55 * vn * uz;
    }
    // rolling: on something level, and not going up or down
    const v = Math.sqrt(vx * vx + vz * vz);
    if (Math.abs(y - y0) < 0.0016 && Math.abs(vy) < 0.25) { const k = v > roll * STEP ? (v - roll * STEP) / v : 0; vx *= k; vz *= k; if (v < 0.12) still++; else still = 0; } else still = 0;
    path.push(x, y, z);
    if (still > 12) break;
  }
  return { path, time: n * STEP, score, hits, rest: [x, y, z], glass };
}

// Where it is t seconds after the throw
export function along(f, t, out = [0, 0, 0]) {
  const last = f.path.length / 3 - 1, k = Math.max(0, Math.min(last, t / STEP)), i = Math.min(last, Math.floor(k)), j = Math.min(last, i + 1), a = k - i;
  for (let q = 0; q < 3; q++) out[q] = f.path[i * 3 + q] * (1 - a) + f.path[j * 3 + q] * a;
  return out;
}

// Home-court advantage: a throw that would come down close to a hoop, straight or off the glass, is steadied so that it drops in
export function steady(p, v, world, reach) {
  const { hoops, kind, mark } = world, good = (w) => { const f = fly(p, w, world); return f.score || (mark && f.hits.some((h) => h[1] === 'old')); };
  if (good(v)) return v;
  let best = null;
  for (const { c, board } of mark ? [...hoops, { c: mark }] : hoops) {
    const up = v[1] * v[1] - 2 * G * (c[1] - p[1]);
    if (up <= 0) continue;
    const t = (v[1] + Math.sqrt(up)) / G, at = [p[0] + v[0] * t, p[2] + v[2] * t], aims = [[c[0], c[2]]];
    if (board) { const [axis, face, s] = board, wall = face - s * kind.r, far = [c[0], c[2]], i = axis === 'x' ? 0 : 1; far[i] = wall + (wall - far[i]) / kind.side; aims.push(far); }
    for (const a of aims) { const miss = Math.sqrt((at[0] - a[0]) ** 2 + (at[1] - a[1]) ** 2); if (miss < reach && (!best || miss < best.miss)) best = { miss, v: [(a[0] - p[0]) / t, v[1], (a[1] - p[2]) / t], alt: aims }; }
  }
  if (!best) return v;
  for (const k of [1, 0.985, 1.015, 0.97, 1.03]) { const w = [best.v[0] * k, best.v[1], best.v[2] * k]; if (good(w)) return w; }
  return v;
}
