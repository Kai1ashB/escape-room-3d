// The shapes Red-Eye is built from: soft-edged boxes, the cabin's cross-section pulled along the
// airplane, window frames. All of them are plain indexed geometry with position, normal and uv
// (uv in half meters, so cloth has the same weave everywhere), ready to be merged.
import * as THREE from 'three';

const geometry = (pos, nor, uv, index) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
};
const kept = new Map();

// A box with its edges rounded over r meters (cell: long sides cut up, so baked light has corners to land on)
export function roundBox(w, h, d, r = 0.03, cell = 0) {
  r = Math.min(r, w / 2, h / 2, d / 2);
  const key = [w, h, d, r, cell].map((v) => v.toFixed(4)).join('|');
  if (kept.has(key)) return kept.get(key);
  const half = [w / 2, h / 2, d / 2], pos = [], nor = [], uv = [], index = [], p = [0, 0, 0], n = [0, 0, 0];
  for (let k = 0; k < 3; k++) for (const s of [-1, 1]) {
    const a = (k + 1) % 3, b = (k + 2) % 3, base = pos.length / 3;
    const line = (i) => { const from = -half[i] + r, to = half[i] - r, cuts = cell ? Math.max(1, Math.round((to - from) / cell)) : 1; return [-half[i], ...Array.from({ length: cuts + 1 }, (_, q) => from + ((to - from) * q) / cuts), half[i]]; };
    const us = line(a), vs = line(b), nv = vs.length;
    for (const u of us) for (const v of vs) {
      p[k] = s * half[k]; p[a] = u; p[b] = v;
      let len = 0;
      for (let i = 0; i < 3; i++) { const inner = Math.max(-half[i] + r, Math.min(half[i] - r, p[i])); n[i] = p[i] - inner; len += n[i] * n[i]; }
      len = Math.sqrt(len) || 1;
      for (let i = 0; i < 3; i++) { const inner = Math.max(-half[i] + r, Math.min(half[i] - r, p[i])); n[i] /= len; pos.push(inner + n[i] * r); nor.push(n[i]); }
      const at = pos.slice(-3); uv.push(...(k === 0 ? [at[2], at[1]] : k === 1 ? [at[0], at[2]] : [at[0], at[1]]).map((x) => x / 0.5));
    }
    for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < nv - 1; j++) { const q = base + i * nv + j; if (s > 0) index.push(q, q + nv, q + 1, q + nv, q + nv + 1, q + 1); else index.push(q, q + 1, q + nv, q + nv, q + 1, q + nv + 1); }
  }
  const g = geometry(pos, nor, uv, index);
  kept.set(key, g);
  return g;
}

// A box cut up every `cell` meters, so baked light has corners to land on
export function cutBox(w, h, d, cell = 0.5) {
  const n = (v) => Math.max(1, Math.min(60, Math.ceil(v / cell - 0.6)));
  return new THREE.BoxGeometry(w, h, d, n(w), n(h), n(d));
}

// A cross-section ([x, y] points, in order) pulled along z. in: which way is the room ([x, y]).
// uv: u goes round once every `tile` meters from `from`; v from 0 to 1 along the section, or by height (vy: [y0, y1]).
export function pulled(points, z0, z1, { room, step = 0.5, tile = 1.9, from = 0, vy = null, smooth = 0.6 }) {
  const pos = [], nor = [], uv = [], index = [], nz = Math.max(1, Math.round((z1 - z0) / step));
  const seg = points.slice(1).map((b, i) => { const a = points[i], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1; return { a, b, len, n: [dy / len, -dx / len] }; });
  // the room is on the same side of the whole section, whichever way each bit of it leans
  if (seg.reduce((s, q) => { const mx = room[0] - (q.a[0] + q.b[0]) / 2, my = room[1] - (q.a[1] + q.b[1]) / 2; return s + (q.len * (q.n[0] * mx + q.n[1] * my)) / (Math.hypot(mx, my) || 1); }, 0) < 0) for (const q of seg) q.n = [-q.n[0], -q.n[1]];
  const total = seg.reduce((s, q) => s + q.len, 0);
  let done = 0;
  seg.forEach((q, i) => {
    const mix = (o) => { if (!o || o.n[0] * q.n[0] + o.n[1] * q.n[1] < smooth) return q.n; const x = o.n[0] + q.n[0], y = o.n[1] + q.n[1], l = Math.hypot(x, y); return [x / l, y / l]; };
    const ends = [[q.a, mix(seg[i - 1]), done / total], [q.b, mix(seg[i + 1]), (done + q.len) / total]], base = pos.length / 3;
    done += q.len;
    for (const [at, n, v] of ends) for (let k = 0; k <= nz; k++) { const z = z0 + ((z1 - z0) * k) / nz; pos.push(at[0], at[1], z); nor.push(n[0], n[1], 0); uv.push((z - from) / tile, vy ? (at[1] - vy[0]) / (vy[1] - vy[0]) : v); }
    // wound to face the room
    const dx = q.b[0] - q.a[0], dy = q.b[1] - q.a[1], turned = dy * q.n[0] - dx * q.n[1] < 0;
    for (let k = 0; k < nz; k++) { const a = base + k, b = a + 1, c = a + nz + 1, e = c + 1; if (turned) index.push(a, b, c, b, e, c); else index.push(a, c, b, b, c, e); }
  });
  return geometry(pos, nor, uv, index);
}

// The flat end of such a section, closed: at z, facing +1 or -1
export function capAt(points, z, face) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), g = new THREE.ShapeGeometry(shape);
  if (face < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setZ(i, -1); }
  return g.translate(0, 0, z);
}

// The outline of a rounded rectangle, a by b from its middle, corners of radius r
export function outline(a, b, r, per = 6) {
  const out = [];
  [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([sx, sy, q]) => { for (let i = 0; i < per; i++) { const t = (q + i / (per - 1)) * Math.PI / 2; out.push([sx * (a - r) + Math.cos(t) * r, sy * (b - r) + Math.sin(t) * r]); } });
  return out;
}
// Rings of outline ([half width, half height, corner, depth]) joined up into a frame facing +z
export function frame(rings) {
  const loops = rings.map(([a, b, r, z]) => outline(a, b, r).map(([x, y]) => [x, y, z])), n = loops[0].length, pos = [], uv = [], index = [];
  for (const l of loops) for (const [x, y, z] of l) { pos.push(x, y, z); uv.push(x * 2, y * 2); }
  for (let i = 0; i < loops.length - 1; i++) for (let k = 0; k < n; k++) { const a = i * n + k, b = i * n + ((k + 1) % n), c = a + n, d = b + n; index.push(a, b, c, b, d, c); }
  const g = geometry(pos, pos.map(() => 0), uv, index);
  g.computeVertexNormals();
  return g;
}
// The pane that fills such a frame
export function paneOf(a, b, r) {
  const pts = outline(a, b, r), pos = [0, 0, 0], nor = [0, 0, 1], uv = [0.5, 0.5], index = [];
  for (const [x, y] of pts) { pos.push(x, y, 0); nor.push(0, 0, 1); uv.push(0.5 + x / a / 2, 0.5 + y / b / 2); }
  for (let k = 0; k < pts.length; k++) index.push(0, k + 1, ((k + 1) % pts.length) + 1);
  return geometry(pos, nor, uv, index);
}

// Cloth hanging in folds, w wide and h tall, from its top edge down
export function curtain(w, h, folds, deep = 0.035) {
  const g = new THREE.PlaneGeometry(w, h, folds * 6, 4), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w + 0.5; p.setZ(i, Math.sin(u * folds * Math.PI * 2) * deep * (0.75 + 0.25 * (0.5 - p.getY(i) / h))); }
  g.computeVertexNormals();
  return g;
}
