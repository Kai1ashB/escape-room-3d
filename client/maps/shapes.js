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

// a pointed leaf along +z, folded a little along its middle; droop: how far its tip hangs
export const leaf = (w, l, droop = 0, long = 4) => { const g = new THREE.PlaneGeometry(1, 1, 2, long), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) + 0.5, x = p.getX(i); p.setXYZ(i, x * w * Math.sin(Math.PI * (0.1 + 0.88 * t)), Math.abs(x) * w * 0.5 - droop * t * t, t * l); } g.computeVertexNormals(); return g; };
export const stalk = (r, h) => new THREE.CylinderGeometry(r * 0.8, r, h, 6).translate(0, h / 2, 0);

// a bent rod through all the points
export const bent = (points, r, long = 10, round = 7) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), long, r, round);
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
