// Shadows painted on the ground, for scenery far out. A light's real shadows reach only so far: a tree standing on that line
// had its shadow cut off with a ruler, and one beyond it had none at all.
import * as THREE from 'three';
import { canvasTexture } from './kit.js';

// The outline around some points on the ground
function outline(points) {
  const P = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), left = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => { const h = []; for (const p of list) { while (h.length > 1 && left(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
  return [...half(P), ...half(P.reverse())];
}

// things: [{ balls: [[x, y, z, r], …], sticks: [[from, to, r], …], blocks: [[[x, y, z], …], …] }, …] (a block is given by its
// corners). sun: which way it is. y: how high the shadows lie, and ground: how high the ground under them is. color: what's left
// of the light there (the sky's), and dark: how much of the sun's is gone. All in one mesh.
export function paintedShadows(things, sun, { y = 0.01, ground = 0, color = '#04302a', dark = 0.6, px = 256 } = {}) {
  const [sx, sy, sz] = sun, far = Math.hypot(sx, sz) || 1, long = Math.hypot(sx, sy, sz) / sy, turn = Math.atan2(sz, sx);
  const on = ([a, b, c]) => { const h = Math.max(0, b - ground); return [a - (sx / sy) * h, c - (sz / sy) * h]; };
  const made = things.map(({ balls = [], sticks = [], blocks = [] }) => {
    const L = [], reach = []; // what to draw, and how far it goes
    for (const [a, b, c, r] of balls) { const [u, v] = on([a, b, c]), w = r * long, ex = Math.hypot(w * (sx / far), r * (sz / far)), ez = Math.hypot(w * (sz / far), r * (sx / far)); L.push((g, X, Z, k) => { g.beginPath(); g.ellipse(X(u), Z(v), w * k, r * k, turn, 0, Math.PI * 2); g.fill(); }); reach.push([u - ex, v - ez], [u + ex, v + ez]); }
    for (const [a, b, r] of sticks) { const p = on(a), q = on(b); L.push((g, X, Z, k) => { g.lineWidth = 2 * r * k; g.beginPath(); g.moveTo(X(p[0]), Z(p[1])); g.lineTo(X(q[0]), Z(q[1])); g.stroke(); }); for (const e of [p, q]) reach.push([e[0] - r, e[1] - r], [e[0] + r, e[1] + r]); }
    for (const b of blocks) { const o = outline(b.map(on)); L.push((g, X, Z) => { g.beginPath(); for (const [u, v] of o) g.lineTo(X(u), Z(v)); g.closePath(); g.fill(); }); reach.push(...o); }
    const lo = [0, 1].map((i) => Math.min(...reach.map((p) => p[i]))), hi = [0, 1].map((i) => Math.max(...reach.map((p) => p[i]))), size = Math.max(hi[0] - lo[0], hi[1] - lo[1]) * 1.06;
    return { L, size, x: (lo[0] + hi[0]) / 2, z: (lo[1] + hi[1]) / 2 };
  });
  const n = Math.ceil(Math.sqrt(made.length)), rows = Math.ceil(made.length / n);
  const map = canvasTexture(n * px, rows * px, (c) => { c.clearRect(0, 0, n * px, rows * px); c.fillStyle = c.strokeStyle = '#fff'; c.lineCap = 'round'; made.forEach(({ L, size, x, z }, i) => { const k = px / size, ox = ((i % n) + 0.5) * px, oz = (Math.floor(i / n) + 0.5) * px; for (const draw of L) draw(c, (u) => ox + (u - x) * k, (v) => oz + (v - z) * k, k); }); });
  const pos = [], uv = []; made.forEach(({ size, x, z }, i) => { const h = size / 2, u = (i % n) / n, v = 1 - Math.floor(i / n) / rows; for (const [a, b] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) { pos.push(x + (a * 2 - 1) * h, y, z + (b * 2 - 1) * h); uv.push(u + a / n, v - b / rows); } });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  const o = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity: dark, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
  o.raycast = () => {}; o.userData.keep = true; return o;
}
