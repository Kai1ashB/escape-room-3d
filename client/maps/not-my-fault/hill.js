// The hillside for real: a slope that's different every game, the lava on it, and the black walls that used to be lava. The page for it is lava.js, which
// says where everything goes; here it only gets drawn.
import * as THREE from 'three';
import * as L from './lava.js';
import { HILL } from './ground.js';
import * as X from './textures.js';

const Q = 4, NX = L.W * Q, NZ = L.H * Q, N = L.W * L.H, { damp, clamp } = THREE.MathUtils; // a cell is Q × Q pieces
const COOL = new THREE.Color('#3a2620'), WARM = new THREE.Color('#a8613f'), HOT = new THREE.Color('#fff1d8');

export function buildHill(K) {
  const { group, mesh, keep, deaf, tex, tile } = K, root = group([0, 0, 0]); keep(root);
  let hill = null;
  // Height of the bare hill, in meters, at a spot in the world; null when that isn't on it
  const yAt = (x, z) => { const u = (x - HILL.x0) / HILL.cell, v = (z - HILL.z0) / HILL.cell; return !hill || u < 0 || v < 0 || u > L.W || v > L.H ? null : HILL.k * X.heightAt(hill, u, v); };

  // ----- The slope, and the cut edge all around it that goes down into the ground -----
  const grid = (nx, nz) => {
    const g = new THREE.BufferGeometry(), a = nx + 1, b = nz + 1, idx = [], uv = new Float32Array(a * b * 2); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(a * b * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    for (let j = 0; j < b - 1; j++) for (let i = 0; i < a - 1; i++) { const k = j * a + i; idx.push(k, k + a, k + 1, k + 1, k + a, k + a + 1); } g.setIndex(idx); return { g, a, b };
  };
  const pic = tex(L.W * 64, L.H * 64, X.slope), land = grid(NX, NZ), slope = mesh(land.g, new THREE.MeshStandardMaterial({ map: pic, roughness: 0.96 }), [0, 0, 0], root); slope.castShadow = true; deaf(slope); slope.frustumCulled = false;
  { const uv = land.g.attributes.uv; for (let j = 0; j < land.b; j++) for (let i = 0; i < land.a; i++) uv.setXY(j * land.a + i, clamp(i / NX, 0.001, 0.999), 1 - clamp(j / NZ, 0.001, 0.999)); }
  const rim = []; for (let i = 0; i < NX; i++) rim.push([i, 0]); for (let j = 0; j < NZ; j++) rim.push([NX, j]); for (let i = NX; i > 0; i--) rim.push([i, NZ]); for (let j = NZ; j >= 0; j--) rim.push([0, j]);
  const cut = new THREE.BufferGeometry(); cut.setAttribute('position', new THREE.BufferAttribute(new Float32Array(rim.length * 6), 3)); cut.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(rim.length * 4), 2)); { const idx = []; for (let k = 0; k < rim.length - 1; k++) { const a = k * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } cut.setIndex(idx); }
  const side = mesh(cut, new THREE.MeshStandardMaterial({ map: tile(256, 256, X.strata(['#4b4f50', '#6b5a4a', '#565d5c', '#7a6a4c', '#4a4550', '#5f6a63'])), roughness: 0.96, side: THREE.DoubleSide }), [0, 0, 0], root); deaf(side); side.frustumCulled = false;
  function setHill(h) {
    hill = h; pic.userData.redraw({ hill: h }); const p = land.g.attributes.position, q = cut.attributes.position, uv = cut.attributes.uv, up = (i, j) => HILL.k * X.heightAt(h, i / Q, j / Q);
    for (let j = 0; j < land.b; j++) for (let i = 0; i < land.a; i++) p.setXYZ(j * land.a + i, HILL.x0 + (i / Q) * HILL.cell, up(i, j), HILL.z0 + (j / Q) * HILL.cell);
    rim.forEach(([i, j], k) => { const x = HILL.x0 + (i / Q) * HILL.cell, z = HILL.z0 + (j / Q) * HILL.cell, y = up(i, j), out = [i === 0 ? -0.35 : i === NX ? 0.35 : 0, j === 0 ? -0.35 : j === NZ ? 0.35 : 0]; q.setXYZ(k * 2, x, y, z); q.setXYZ(k * 2 + 1, x + out[0], -1.7, z + out[1]); uv.setXY(k * 2, k / 8, y / 2.4); uv.setXY(k * 2 + 1, k / 8, -1.7 / 2.4); });
    p.needsUpdate = q.needsUpdate = uv.needsUpdate = true; land.g.computeVertexNormals(); cut.computeVertexNormals(); for (let k = 0; k < skin.a * skin.b; k++) dirty.add(k); reset();
  }

  // ----- The lava: a skin over the slope that swells where a cell is full -----
  // Along the shore it rolls over the edge and down into the bay: FALL is how far in front of the edge and how high above it each of the last rows is
  const FALL = [[-0.14, 0.47], [0, 0.36], [0.08, 0.16], [0.12, -0.15], [0.15, -0.6], [0.3, -1.3]], EDGE = HILL.z0 + L.H * HILL.cell;
  const lavaMap = tile(512, 512, X.lava), skin = grid(NX, NZ + FALL.length - 1), col = new THREE.BufferAttribute(new Float32Array(skin.a * skin.b * 3), 3); skin.g.setAttribute('color', col);
  { const uv = skin.g.attributes.uv; for (let j = 0; j < skin.b; j++) for (let i = 0; i < skin.a; i++) uv.setXY(j * skin.a + i, (i / Q) * HILL.cell / 3.4, -(j / Q) * HILL.cell / 3.4); }
  const flow = mesh(skin.g, new THREE.MeshBasicMaterial({ map: lavaMap, vertexColors: true, color: new THREE.Color().setScalar(1.7) }), [0, 0, 0], root); flow.castShadow = flow.receiveShadow = false; deaf(flow); flow.frustumCulled = false; flow.visible = false;
  const full = new Float32Array(N), heat = new Float32Array(N), want = new Float32Array(N), wantHeat = new Float32Array(N), dirty = new Set(), c0 = new THREE.Color();
  const mark = (c) => { const x = L.col(c), z = L.row(c); for (let j = Math.max(0, (z - 1) * Q); j <= (z > L.H - 3 ? skin.b - 1 : (z + 2) * Q); j++) for (let i = Math.max(0, (x - 1) * Q); i <= Math.min(NX, (x + 2) * Q); i++) dirty.add(j * skin.a + i); };
  function draw() {
    if (!dirty.size || !hill) return; const p = skin.g.attributes.position;
    for (const k of dirty) {
      const i = k % skin.a, j = Math.floor(k / skin.a), u = i / Q, v = Math.min(j, NZ) / Q, over = j - NZ; let a = 0, h = 0;
      for (let z = Math.floor(v) - 1; z <= Math.floor(v) + 1; z++) for (let x = Math.floor(u) - 1; x <= Math.floor(u) + 1; x++) { if (x < 0 || z < 0 || x >= L.W || z >= L.H) continue; const c = L.at(x, z); if (full[c] < 0.004) continue; const dx = Math.abs(u - x - 0.5), dz = Math.abs(v - z - 0.5), d = 0.6 * Math.max(dx, dz) + 0.4 * Math.hypot(dx, dz), s = full[c] * clamp((0.8 - d) / 0.36, 0, 1); if (s > a) a = s; if (s > 0) h = Math.max(h, heat[c] * Math.min(1, s * 1.6)); }
      a *= clamp(Math.min(u, L.W - u, v) / 0.45, 0, 1); // at the other edges of the hill it ends in a round bank, or you'd look in under it from the side
      const y = HILL.k * X.heightAt(hill, u, v), thick = a > 0 ? Math.min(0.06, a * 0.8 - 0.35) + 0.5 * Math.sqrt(a) : -0.35;
      if (over < 0) p.setXYZ(k, HILL.x0 + u * HILL.cell, y + thick, HILL.z0 + v * HILL.cell);
      else { const [out, up] = FALL[over], there = clamp((thick + 0.35) / 0.42, 0, 1); p.setXYZ(k, HILL.x0 + u * HILL.cell, y + up - 0.55 * (1 - there), EDGE + out * there - 0.3 * (1 - there)); h *= 1 - over * 0.17; }
      c0.copy(COOL).lerp(WARM, clamp(h * 2, 0, 1)); if (h > 0.5) c0.lerp(HOT, (h - 0.5) * 2); col.setXYZ(k, c0.r, c0.g, c0.b);
    }
    dirty.clear(); p.needsUpdate = col.needsUpdate = true;
  }
  const reset = () => { full.fill(0); heat.fill(0); want.fill(0); wantHeat.fill(0); flow.visible = false; };
  // cells: how full each one should get, [[cell, 0..1, heat 0..1]]; now: without the slow part (for whoever comes in late)
  function setLava(cells, now = false) { want.fill(0); for (const [c, a, h] of cells) { want[c] = a; wantHeat[c] = h; } if (now) for (let c = 0; c < N; c++) { if (full[c] !== want[c] || heat[c] !== wantHeat[c]) mark(c); full[c] = want[c]; heat[c] = wantHeat[c]; } }
  function update(dt, running) {
    let any = false; for (let c = 0; c < N; c++) { if (Math.abs(full[c] - want[c]) > 0.002) { full[c] = Math.abs(full[c] - want[c]) < 0.01 ? want[c] : damp(full[c], want[c], want[c] > full[c] ? 2.4 : 1.6, dt); mark(c); } if (Math.abs(heat[c] - wantHeat[c]) > 0.01) { heat[c] = damp(heat[c], wantHeat[c], 1.4, dt); if (full[c] > 0) mark(c); } if (full[c] > 0.004) any = true; }
    flow.visible = any; if (running) lavaMap.offset.y = (lavaMap.offset.y + dt * 0.035) % 1; draw();
  }

  // ----- Where it froze -----
  const rock = new THREE.MeshStandardMaterial({ map: tile(256, 256, X.frozen), roughness: 0.95 }), r = X.R(88);
  const mounds = Array.from({ length: L.WALLS }, () => { const g = group([0, -5, 0], root), lump = (s, x, y, z, k) => mesh(new THREE.IcosahedronGeometry(s, 2), rock, [x, y, z], g, [r() * 3, r() * 3, 0]).scale.set(1, k, 1); lump(0.95, 0, 0.12, 0, 0.95); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28 + r(); lump(0.36 + r() * 0.24, Math.cos(a) * 0.72, 0.1 + r() * 0.3, Math.sin(a) * 0.72, 0.9); } g.visible = false; return { g, k: 0, to: 0 }; });
  function setMound(i, cell, k) { const o = mounds[i]; if (cell !== null) { const x = HILL.x0 + (L.col(cell) + 0.5) * HILL.cell, z = HILL.z0 + (L.row(cell) + 0.5) * HILL.cell; o.g.position.set(x, yAt(x, z) ?? 0, z); } o.to = k; }
  function updateMounds(dt, now) { for (const o of mounds) { o.k = now ? o.to : damp(o.k, o.to, 3, dt); if (Math.abs(o.k - o.to) < 0.004) o.k = o.to; o.g.visible = o.k > 0.02; o.g.scale.set(0.35 + 0.65 * o.k, Math.max(0.01, o.k), 0.35 + 0.65 * o.k); } }

  return { root, setHill, setLava, update, setMound, updateMounds, yAt, mounds, flow, topAt: (cell) => { const x = HILL.x0 + (L.col(cell) + 0.5) * HILL.cell, z = HILL.z0 + (L.row(cell) + 0.5) * HILL.cell; return [x, yAt(x, z) ?? 0, z]; } };
}
// Which cell a look along `dir` from `eye` ends on, and where: marching down until the ray is under the slope
export function lookAtHill(yAt, eye, dir, far = 34) {
  for (let d = 0.6; d < far; d += 0.2) { const x = eye.x + dir.x * d, y = eye.y + dir.y * d, z = eye.z + dir.z * d, h = yAt(x, z); if (h !== null && y <= h + 0.25) { const c = Math.floor((x - HILL.x0) / HILL.cell), r = Math.floor((z - HILL.z0) / HILL.cell); return { at: [x, h, z], cell: L.at(clamp(c, 0, L.W - 1), clamp(r, 0, L.H - 1)) }; } }
  return null;
}
