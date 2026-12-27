// The Syrup Sea for real: the floor plates that float on it, the burners under it, and the land that goes up where two of them are pushed together.
// The page for it is plates.js, which says what goes where; here it's drawn, and yAt() says how high it is at a spot (that's what you walk on).
import * as THREE from 'three';
import * as P from './plates.js';
import { TANK } from './ground.js';
import * as X from './textures.js';
import { scatter } from '../moments.js';

const S = TANK.cell, Q = 10, GAP = 0.03, { clamp } = THREE.MathUtils; // Q: pieces to a cell
export const LAND = 0.3, PEAK = 1.6, SYRUP_Y = -0.45, TURN = 1300;
export const wx = (c) => TANK.x0 + c * S, wz = (c) => TANK.z0 + c * S;
const ease = (k) => k * k * (3 - 2 * k), near = (u, v, [a, b, c, d]) => { const dx = c - a, dz = d - b, n = dx * dx + dz * dz, k = n ? clamp(((u - a) * dx + (v - b) * dz) / n, 0, 1) : 0; return Math.hypot(u - a - k * dx, v - b - k * dz); };
// The ridge: along the edge the two share, and on to the north dock when they meet right behind the first row
export function ridge(pos, ram) {
  const out = []; if (!ram) return out;
  for (const [x, z, x2, z2] of P.seam(pos, ...ram)) { if (x !== x2) { const a = Math.max(x, x2); out.push([a, z, a, z + 1]); } else { const b = Math.max(z, z2); out.push([x, b, x + 1, b]); if (b === 1) out.push([x + 0.5, 1, x + 0.5, 0]); } }
  return out;
}
export const lift = (lines, u, v) => { let d = 9; for (const l of lines) d = Math.min(d, near(u, v, l)); return ease(clamp(1.14 - d, 0, 1)); }; // 0..1 at a spot in cells

export function buildTank(K) {
  const { group, mesh, keep, deaf, tile, W, M, pic, painted, points } = K, root = group([0, 0, 0]); keep(root);
  const rockSide = W(256, 256, X.strata(['#8a5b34', '#6f7b63', '#a8764a', '#4d5350', '#c08a4a'])), seaSide = W(256, 256, X.strata(['#2f3a3d', '#3c4a4e', '#28343a', '#46575b', '#323d40'])), basalt = W(256, 256, X.frozen, { roughness: 0.95 });

  // ----- The syrup -----
  const skin = tile(512, 512, X.syrup), W0 = TANK.x1 - TANK.x0, D0 = TANK.z1 - TANK.z0, cx = (TANK.x0 + TANK.x1) / 2, cz = (TANK.z0 + TANK.z1) / 2; skin.repeat.set(W0 / 5, D0 / 5);
  const syrup = mesh(new THREE.PlaneGeometry(W0, D0), new THREE.MeshStandardMaterial({ map: skin, roughness: 0.34, emissive: '#7a4300', emissiveIntensity: 0.22 }), [cx, SYRUP_Y, cz], root, [-Math.PI / 2, 0, 0]); syrup.castShadow = false; deaf(syrup);
  const bubbles = Array.from({ length: 14 }, (_x, i) => { const o = mesh(new THREE.SphereGeometry(0.12, 14, 7, 0, 6.3, 0, Math.PI / 2), M('#eeb23c', { roughness: 0.3 }), [0, SYRUP_Y, 0], root); o.castShadow = false; deaf(o); return o; });

  // ----- The plates: land is a grid, so that it can fold -----
  const plates = P.PLATES.map((d, i) => {
    const g = group([0, 0, 0], root), w = d.w * S - 2 * GAP, l = d.d * S - 2 * GAP;
    if (d.k === 'o') { const top = new THREE.MeshStandardMaterial({ map: K.tex(256 * d.w, 256 * d.d, X.ocean), roughness: 0.8 }), b = mesh(new THREE.BoxGeometry(w, 0.56, l), [seaSide, seaSide, top, seaSide, seaSide, seaSide], [0, -0.28, 0], g); b.castShadow = b.receiveShadow = true; deaf(g); return { d, g, i }; }
    const nx = d.w * Q, nz = d.d * Q, geo = new THREE.BufferGeometry(), a = nx + 1, n = a * (nz + 1), loop = []; for (let k = 0; k < nx; k++) loop.push(k); for (let k = 0; k < nz; k++) loop.push(k * a + nx); for (let k = nx; k > 0; k--) loop.push(nz * a + k); for (let k = nz; k > 0; k--) loop.push(k * a);
    const r = X.R(40 + i), coast = new Map(loop.map((k) => [k, 0.012 + 0.05 * r()])), at = [], idx = [], uv = [], wob = X.R(70 + i), bump = [];
    for (let z = 0; z <= nz; z++) for (let x = 0; x <= nx; x++) { const k = z * a + x, c = coast.get(k) ?? 0, px = (x / nx - 0.5) * w, pz = (z / nz - 0.5) * l; at.push([px - Math.sign(px) * (x === 0 || x === nx ? c : 0), pz - Math.sign(pz) * (z === 0 || z === nz ? c : 0)]); uv.push(x / nx, 1 - z / nz); bump.push(wob()); }
    for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) { const k = z * a + x; idx.push(k, k + a, k + 1, k + 1, k + a, k + a + 1); }
    const flat = idx.length; loop.forEach((k, m) => { const q = loop[(m + 1) % loop.length], b = n + m * 4; for (const [j, v] of [[k, 1], [q, 1], [k, 0], [q, 0]]) { at.push([...at[j], v]); uv.push((j === k ? m : m + 1) / Q, v); } idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); });
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at.length * 3), 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(at.length * 3).fill(1), 3)); geo.setIndex(idx); geo.addGroup(0, flat, 0); geo.addGroup(flat, idx.length - flat, 1);
    const o = mesh(geo, [new THREE.MeshStandardMaterial({ map: K.tex(320 * d.w, 320 * d.d, X.land(i ? 4 : 7)), roughness: 0.92, vertexColors: true }), rockSide], [0, 0, 0], g); o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
    mesh(new THREE.BoxGeometry(w - 0.8, 1, l - 0.8), basalt, [0, -0.45, 0], g); deaf(g);
    const shape = (pos, lines, k) => { const p = geo.attributes.position, c = geo.attributes.color; for (let j = 0; j < at.length; j++) { const [x, z, v] = at[j], up = k > 0 && lines.length ? k * lift(lines, pos[0] + (x + w / 2 + GAP) / S, pos[1] + (z + l / 2 + GAP) / S) : 0, y = LAND + (PEAK - LAND) * up; p.setXYZ(j, x, v === 0 ? 0.02 : y + (v === undefined ? (bump[j] - 0.5) * 0.1 * Math.min(1, up * 3) * (up < 0.98 ? 1 : 0.2) : 0), z); const s = 1 - 0.42 * ease(clamp(up * 1.5, 0, 1)) * (0.7 + 0.6 * (bump[j % n] ?? 0.5)); c.setXYZ(j, s, s * (1 - 0.06 * up), s * (1 - 0.12 * up)); } p.needsUpdate = c.needsUpdate = true; geo.computeVertexNormals(); };
    shape([0, 0], [], 0); return { d, g, i, shape };
  });

  // ----- The burners: a numbered lid with a ring that glows -----
  const burners = Array.from({ length: 4 }, (_x, i) => {
    const g = group([0, SYRUP_Y + 0.02, 0], root); g.add(painted([[new THREE.CylinderGeometry(0.5, 0.54, 0.05, 32), '#2b3231', [0, 0.0, 0]], [new THREE.TorusGeometry(0.5, 0.035, 8, 36), '#d3a53c', [0, 0.02, 0], [Math.PI / 2, 0, 0]]]));
    pic(0.78, 0.78, X.lid(i + 1), [0, 0.032, 0], [-Math.PI / 2, 0, 0], 192, g, { transparent: true, alphaTest: 0.5 }); const ring = mesh(new THREE.RingGeometry(0.9, 1, 48), new THREE.MeshBasicMaterial({ color: '#ff8a4a', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }), [0, 0.05, 0], g, [-Math.PI / 2, 0, 0]); deaf(g); return { g, ring, hot: 0, heat: true };
  });
  const smoke = points(26, () => [0, -9, 0], 0.5, { vertexColors: true }); smoke.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(26 * 4), 4));

  // ----- Where everything is now -----
  let pos = P.PLATES.map(() => [0, 0]), cells = pos, lines = [], key = '', grown = 0, mountain = null;
  function setBurners(list) { list.forEach(([x, z], i) => burners[i].g.position.set(wx(x + 0.5), SYRUP_Y + 0.02, wz(z + 0.5))); }
  // sea: the host's; now: the host's clock. at once: without the way there (for whoever comes in late)
  function update(sea, now, dt, at = false) {
    const k = at ? 1 : ease(clamp((now - sea.t) / TURN, 0, 1)); pos = sea.pos.map((q, i) => [sea.from[i][0] + (q[0] - sea.from[i][0]) * k, sea.from[i][1] + (q[1] - sea.from[i][1]) * k]); cells = sea.pos;
    plates.forEach((o, i) => { o.g.position.set(wx(pos[i][0] + o.d.w / 2), 0, wz(pos[i][1] + o.d.d / 2)); });
    const id = JSON.stringify([sea.ram, sea.ram && sea.ram.map((i) => sea.pos[i])]), to = sea.ram ? 1 : 0; let change = false; if (sea.ram && id !== key) { key = id; lines = ridge(sea.pos, sea.ram); mountain = sea.pos.map((q) => [...q]); if (grown > 0.5) grown = 0; change = true; } if (!sea.ram && key) key = '';
    if (at && grown !== to) { grown = to; change = true; } else if (grown !== to) { grown = to > grown ? Math.min(1, grown + dt / (TURN / 1000)) : Math.max(0, grown - dt * 2.6); change = true; }
    if (change) for (const o of plates) o.shape?.(mountain ? mountain[o.i] : [0, 0], lines, ease(grown));
    skin.offset.x = (now / 90000) % 1; skin.offset.y = Math.sin(now / 9000) * 0.03;
    // bubbles: each spot has its own rhythm, worked out from the time, so everybody sees the same ones
    bubbles.forEach((o, i) => { const every = 2.6 + scatter(i, 3) * 1.4, q = now / 1000 / every + scatter(i, 4), n = Math.floor(q) % 1e6, e = (q % 1) * every; o.position.set(TANK.x0 + 0.4 + scatter(i + n * 14, 1) * (W0 - 0.8), SYRUP_Y, TANK.z0 + 0.4 + scatter(i + n * 14, 2) * (D0 - 0.8)); const s = e < 1.7 ? 0.25 * Math.min(1, e * 8) + 0.75 * ease(e / 1.7) : Math.max(0, 1 - (e - 1.7) * 12); o.visible = s > 0.02 && at_(o.position.x, o.position.z) === null; o.scale.set(s * (1 + 0.1 * Math.sin(e * 5)), s, s); });
    const col = smoke.geometry.attributes.color, sp = smoke.geometry.attributes.position; let n = 0; burners.forEach((b) => { b.hot = Math.max(0, b.hot - dt / 1.8); const e = 1 - b.hot; b.ring.visible = b.hot > 0; b.ring.scale.setScalar(b.heat ? 0.6 + e * 3.4 : 4 - e * 3.4); b.ring.material.opacity = 0.75 * Math.sin(Math.min(1, b.hot * 1.2) * Math.PI * 0.5) * (b.hot > 0 ? 1 : 0); if (b.hot > 0) for (let q = 0; q < 13 && n < 26; q++, n++) { const f = (q / 13 + e * 1.4) % 1, w = q * 2.4; sp.setXYZ(n, b.g.position.x + Math.cos(w) * (0.3 + f * 0.5), SYRUP_Y + 0.1 + f * 1.3, b.g.position.z + Math.sin(w) * (0.3 + f * 0.5)); col.setXYZW(n, 1, 1, 1, 0.5 * (1 - f) * Math.min(1, b.hot * 2)); } }); for (; n < 26; n++) col.setXYZW(n, 1, 1, 1, 0); sp.needsUpdate = col.needsUpdate = true;
  }
  const over = (i, x, z) => { const u = (x - TANK.x0) / S, v = (z - TANK.z0) / S, q = pos[i], d = P.PLATES[i]; return u >= q[0] && u <= q[0] + d.w && v >= q[1] && v <= q[1] + d.d; };
  // How high the plate at a spot is; null over open syrup
  const at_ = (x, z) => { let y = null; for (let i = 0; i < P.PLATES.length; i++) { if (!over(i, x, z)) continue; if (P.PLATES[i].k === 'o') { y ??= 0; continue; } const e = mountain && lines.length && grown > 0 ? ease(grown) * lift(lines, (x - TANK.x0) / S, (z - TANK.z0) / S) : 0; return LAND + (PEAK - LAND) * e; } return y; };
  // The plate you're standing on: land is on top. -1: none
  const plateAt = (x, z) => { let k = -1; P.PLATES.forEach((d, i) => { if (over(i, x, z) && (k < 0 || d.k === 'c')) k = i; }); return k; };
  // Which columns of the north dock you can walk up to: where the land is as high as the dock
  const open = () => Array.from({ length: P.W }, (_x, c) => grown > 0.97 && [0.12, 0.3, 0.5, 0.7, 0.88].some((k) => (at_(wx(c + k), TANK.z0 + 0.04) ?? 0) > PEAK - 0.12));
  return { root, plates, burners, setBurners, update, yAt: at_, plateAt, posOf: (i) => pos[i], open, burn: (i, heat) => { const b = burners[i]; b.hot = 1; b.heat = heat; b.ring.material.color.set(heat ? '#ff7a3a' : '#8fdcff'); }, get grown() { return grown; }, get cells() { return cells; } };
}
