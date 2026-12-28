// Small painted shapes: geometry that carries its own colors (one color, or a color for every corner), so a
// thing made of many parts is one mesh with one material. Used by produce.js and the props of several maps.
import * as THREE from 'three';

export const hash = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
export const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), Math.min(1, Math.max(0, t)));

// geo in one color, or in color(x, y, z, corner) for every corner, stretched, turned and moved to its place
export const dye = (geo, color, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) => {
  const g = geo.index ? geo : geo.clone(), p = g.attributes.position, c = new Float32Array(p.count * 3), one = typeof color === 'function' ? null : new THREE.Color(color);
  for (let i = 0; i < p.count; i++) (one ?? color(p.getX(i), p.getY(i), p.getZ(i), i)).toArray(c, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
  if (!g.index) g.setIndex(Array.from({ length: p.count }, (_, i) => i));
  return g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot, 'YXZ')), new THREE.Vector3(...scale)));
};

// something turned on a lathe ([radius, height] from the bottom up), pushed in or out by bulge(angle, height).
// The corners run up one side after the other: corner i belongs to point i % points.length
export const turned = (points, seg, bulge = null) => {
  const g = new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  if (bulge) {
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = bulge(Math.atan2(p.getZ(i), p.getX(i)), p.getY(i)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    g.computeVertexNormals(); const n = g.attributes.normal, last = seg * points.length; // and no seam where it closes
    for (let j = 0; j < points.length; j++) { const v = new THREE.Vector3().fromBufferAttribute(n, j).add(new THREE.Vector3().fromBufferAttribute(n, last + j)).normalize(); for (const i of [j, last + j]) n.setXYZ(i, v.x, v.y, v.z); }
  }
  return g;
};

// a vessel one can look into: its profile (from the floor up to the rim), and back down on the inside
export const hollow = (pts, t = 0.006) => { const y0 = pts[0][1]; return [...pts, ...pts.slice(1).reverse().map(([r, y], i) => [Math.max(0.0015, r - t), i && y - y0 < t ? y0 + t : y]), [0, y0 + t]]; };
// the same skin from its other side: the lining of an open shell
export const inside = (geo) => { const g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = g.attributes[k].array; for (let i = 0; i < a.length; i += n * 3) for (let j = 0; j < n; j++) { const v = a[i + j]; a[i + j] = a[i + n * 2 + j]; a[i + n * 2 + j] = v; } if (k === 'normal') for (let i = 0; i < a.length; i++) a[i] = -a[i]; } return g; };

// Part of a ring, and a hose along a curve: the same as TorusGeometry and TubeGeometry, but with rounded ends. (three.js
// leaves those open, so that a hook, a handle or a smile looks like a cut straw.) The corners of the ends come last
const roundEnds = (g, ends, r, sides) => {
  const at = [...g.attributes.position.array], turn = [...g.attributes.normal.array], uv = [...g.attributes.uv.array], index = [...g.index.array], v = new THREE.Vector3(), n = new THREE.Vector3(), H = Math.PI / 2;
  for (const [c, a, b, out, u] of ends) {
    const first = at.length / 3, way = v.crossVectors(a, b).dot(out) > 0;
    for (let k = 0; k <= 2; k++) for (let j = 0; j <= sides; j++) { const f = (k * H) / 2, w = (j / sides) * Math.PI * 2, flat = Math.cos(f), up = Math.sin(f); n.copy(a).multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w)); v.copy(c).addScaledVector(n, flat * r).addScaledVector(out, up * r * 0.8); at.push(v.x, v.y, v.z); n.multiplyScalar(flat).addScaledVector(out, up / 0.8).normalize(); turn.push(n.x, n.y, n.z); uv.push(u, j / sides); }
    for (let k = 0; k < 2; k++) for (let j = 0; j < sides; j++) { const p = first + k * (sides + 1) + j, q = p + sides + 1; for (const t of [[p, p + 1, q], ...(k < 1 ? [[p + 1, q + 1, q]] : [])]) index.push(...(way ? t : [t[0], t[2], t[1]])); }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(turn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index);
  return g;
};
export const bow = (R, r, sides = 12, seg = 48, arc = Math.PI * 2) => {
  const g = new THREE.TorusGeometry(R, r, sides, seg, arc), V = (...q) => new THREE.Vector3(...q), end = (t, s, u) => [V(Math.cos(t) * R, Math.sin(t) * R, 0), V(Math.cos(t), Math.sin(t), 0), V(0, 0, 1), V(-Math.sin(t) * s, Math.cos(t) * s, 0), u];
  return arc > Math.PI * 2 - 0.01 ? g : roundEnds(g, [end(0, -1, 0), end(arc, 1, 1)], r, sides);
};
export const hose = (curve, seg = 64, r = 1, sides = 8, closed = false) => {
  const g = new THREE.TubeGeometry(curve, seg, r, sides, closed); if (closed) return g;
  return roundEnds(g, [[0, -1], [seg, 1]].map(([k, s]) => [curve.getPointAt(k / seg), g.normals[k].clone().negate(), g.binormals[k], g.tangents[k].clone().multiplyScalar(s), k / seg]), r, sides);
};

// a pointed leaf along +z, folded a little along its middle; droop: how far its tip hangs
export const leaf = (w, l, droop = 0, long = 4) => { const g = new THREE.PlaneGeometry(1, 1, 2, long), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) + 0.5, x = p.getX(i); p.setXYZ(i, x * w * Math.sin(Math.PI * (0.1 + 0.88 * t)), Math.abs(x) * w * 0.5 - droop * t * t, t * l); } g.computeVertexNormals(); return g; };
export const stalk = (r, h) => new THREE.CylinderGeometry(r * 0.8, r, h, 6).translate(0, h / 2, 0);

// a pine cone lying around its middle, its tip up: woody scales in a spiral, lighter where they end (a list of parts)
export const pinecone = (r = 0.055, h = 0.14, seed = 1, scales = 44) => {
  const wide = (t) => r * Math.sin(Math.PI * (0.13 + 0.8 * t)) ** 0.75, parts = [dye(turned(Array.from({ length: 7 }, (_, i) => [i % 6 ? wide(i / 6) * 0.86 : 0, (i / 6 - 0.5) * h]), 9), '#4b2f1c')];
  for (let i = 0; i < scales; i++) { const t = (i + 0.5) / scales, a = i * 2.39996 + seed, R = wide(t), k = (1 - 0.4 * t) * (0.92 + 0.16 * hash(i + seed * 17)); parts.push(dye(new THREE.OctahedronGeometry(1, 0), (x, y, z) => mix('#6a4527', '#b98c5c', 0.45 + z * 0.55 + y * 0.2), [Math.sin(a) * R * 0.92, (t - 0.5) * h, Math.cos(a) * R * 0.92], [-0.25 - t * 0.95, a, 0], [r * 0.34 * k, r * 0.1, r * 0.4 * k])); }
  return parts;
};

// a bent rod through all the points
export const bent = (points, r, long = 10, round = 7) => hose(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), long, r, round);
// a straight rod from a to b
export const rod = (a, b, r, r2 = r, round = 10) => { const p = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(p); return new THREE.CylinderGeometry(r2, r, d.length(), round).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())).translate(...p.addScaledVector(d, 0.5).toArray()); };

// a soft thing pulled along a flat path ([x, y] points): size(t) = [half its width in that plane, half its thickness].
// Corner i belongs to ring Math.floor(i / (round + 1)) of rings + 1
export const pulled = (points, size, rings = 30, round = 14) => {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0))), at = [], index = [], t3 = new THREE.Vector3(), c = new THREE.Vector3();
  for (let j = 0; j <= rings; j++) { const t = j / rings; curve.getPointAt(t, c); curve.getTangentAt(t, t3); const [w, d] = size(t); for (let i = 0; i <= round; i++) { const a = (i / round) * Math.PI * 2; at.push(c.x - t3.y * Math.cos(a) * w, c.y + t3.x * Math.cos(a) * w, Math.sin(a) * d); } }
  for (let j = 0; j < rings; j++) for (let i = 0; i < round; i++) { const a = j * (round + 1) + i, b = a + round + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index); g.computeVertexNormals();
  const n = g.attributes.normal; for (let j = 0; j <= rings; j++) { const a = j * (round + 1), b = a + round, v = new THREE.Vector3().fromBufferAttribute(n, a).add(new THREE.Vector3().fromBufferAttribute(n, b)).normalize(); for (const i of [a, b]) n.setXYZ(i, v.x, v.y, v.z); }
  return g;
};
