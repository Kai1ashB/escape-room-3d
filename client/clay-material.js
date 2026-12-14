// Modelling clay, for the Clay look (design/maps/07-small-hours.md, Look and feel): a soft
// physical material with a sheen, and a surface of thumbprints, tool marks and fine grain drawn
// in code as a normal map. handmade() pushes a shape's surface in and out a little, so nothing
// looks machine-made. Used by the clay player figures and by maps in the clay look.
import * as THREE from 'three';

const SIZE = 512;
let normalMap; // built once, on first use (needs a canvas, so never in Node)

// A tileable height field: fine grain, then thumbprints (rings of ridges, fading out from the
// middle) and a few long, shallow tool strokes, all wrapping round the edges
function heightField() {
  const h = new Float32Array(SIZE * SIZE);
  let seed = 9;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // fine grain: a few octaves of smoothed noise
  for (const [cells, amp] of [[64, 0.18], [32, 0.22], [12, 0.3]]) {
    const g = Array.from({ length: cells * cells }, rnd);
    const at = (x, y) => g[((y % cells + cells) % cells) * cells + ((x % cells + cells) % cells)];
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const fx = (x / SIZE) * cells, fy = (y / SIZE) * cells;
      const ix = Math.floor(fx), iy = Math.floor(fy);
      const tx = fx - ix, ty = fy - iy;
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const v = (at(ix, iy) * (1 - sx) + at(ix + 1, iy) * sx) * (1 - sy) + (at(ix, iy + 1) * (1 - sx) + at(ix + 1, iy + 1) * sx) * sy;
      h[y * SIZE + x] += (v - 0.5) * amp;
    }
  }
  // thumbprints: soft dents with fine concentric ridges
  for (let n = 0; n < 7; n++) {
    const cx = rnd() * SIZE, cy = rnd() * SIZE, r = 50 + rnd() * 50, a = rnd() * Math.PI, squash = 0.65 + rnd() * 0.2;
    const ca = Math.cos(a), sa = Math.sin(a);
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const u = (dx * ca + dy * sa) / r, v = (-dx * sa + dy * ca) / (r * squash);
      const d = Math.hypot(u, v);
      if (d >= 1) continue;
      const fade = (1 - d * d) ** 2;
      const x = ((Math.round(cx + dx) % SIZE) + SIZE) % SIZE, y = ((Math.round(cy + dy) % SIZE) + SIZE) % SIZE;
      h[y * SIZE + x] += (-0.55 + Math.sin(d * 46 + u * 3) * 0.16) * fade;
    }
  }
  // tool strokes: long shallow grooves
  for (let n = 0; n < 5; n++) {
    const x0 = rnd() * SIZE, y0 = rnd() * SIZE, a = rnd() * Math.PI, len = 90 + rnd() * 140, w = 3 + rnd() * 4;
    for (let s = 0; s < len; s++) {
      const px = x0 + Math.cos(a) * s, py = y0 + Math.sin(a) * s;
      const depth = Math.sin((s / len) * Math.PI) * 0.4;
      for (let o = -w * 2; o <= w * 2; o++) {
        const x = ((Math.round(px - Math.sin(a) * o) % SIZE) + SIZE) % SIZE, y = ((Math.round(py + Math.cos(a) * o) % SIZE) + SIZE) % SIZE;
        const k = Math.exp(-((o / w) ** 2));
        h[y * SIZE + x] = Math.min(h[y * SIZE + x], h[y * SIZE + x] - depth * k * 0.5);
      }
    }
  }
  return h;
}

// The height field turned into a tangent-space normal map
export function clayNormalMap() {
  if (normalMap !== undefined) return normalMap;
  if (typeof document === 'undefined') return (normalMap = null);
  const h = heightField();
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  const g = c.getContext('2d');
  const img = g.createImageData(SIZE, SIZE);
  const at = (x, y) => h[((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)];
  const strength = 2.2;
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * strength, dy = (at(x, y + 1) - at(x, y - 1)) * strength;
    const len = Math.hypot(dx, dy, 1);
    const i = (y * SIZE + x) * 4;
    img.data[i] = (-dx / len * 0.5 + 0.5) * 255;
    img.data[i + 1] = (dy / len * 0.5 + 0.5) * 255;
    img.data[i + 2] = (1 / len * 0.5 + 0.5) * 255;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  normalMap = new THREE.CanvasTexture(c);
  normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.anisotropy = 4;
  return normalMap;
}

// Clay of a colour. repeat: how many times the surface pattern tiles per unit of UV (bigger
// for big flat things, so the thumbprints stay thumb-sized); bump: how deep they look.
const cache = new Map();
let detail = true;

// The thumbprints (normal maps) are the clay look's dearest part to draw; at the lowest graphics
// level they're left off. Changing this rebuilds every clay material once (a short pause).
export function setClayDetail(on) {
  if (on === detail) return;
  detail = on;
  for (const m of cache.values()) { m.normalMap = on ? m.userData.normalMap : null; m.needsUpdate = true; }
}
export function clayMat(color, { repeat = 1, bump = 0.45, rough = 0.6, sheen = 0.5, gloss = 0.06, map = null, side } = {}) {
  const key = [new THREE.Color(color).getHexString(), repeat, bump, rough, sheen, gloss, map?.uuid ?? '', side ?? ''].join('|');
  if (cache.has(key)) return cache.get(key);
  const base = new THREE.Color(color);
  let nm = clayNormalMap();
  if (nm && repeat !== 1) { nm = nm.clone(); nm.repeat.set(repeat, repeat); nm.needsUpdate = true; }
  const m = new THREE.MeshPhysicalMaterial({
    color: base, map, roughness: rough, metalness: 0,
    sheen, sheenRoughness: 0.55, sheenColor: base.clone().lerp(new THREE.Color('#ffffff'), 0.55),
    clearcoat: gloss, clearcoatRoughness: 0.5,
    normalMap: nm, normalScale: new THREE.Vector2(bump, bump),
  });
  if (side !== undefined) m.side = side;
  m.userData.normalMap = nm;
  if (!detail) m.normalMap = null;
  cache.set(key, m);
  return m;
}

// Push a geometry's surface in and out along its normals by smooth noise, so it looks pressed
// by hand. amount: how far (units); freq: how many bumps per unit. Returns the geometry.
export function handmade(geo, amount = 0.02, freq = 2.5, seed = 1) {
  const pos = geo.attributes.position, nor = geo.attributes.normal;
  if (!nor) geo.computeVertexNormals();
  const n = geo.attributes.normal;
  const s1 = seed * 1.7, s2 = seed * 2.3, s3 = seed * 3.1;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const w = Math.sin(x * freq + s1) * Math.cos(y * freq * 1.3 + s2) + Math.sin(z * freq * 0.9 + s3 + x * 0.7) * 0.6;
    const d = w * amount * 0.6;
    pos.setXYZ(i, x + n.getX(i) * d, y + n.getY(i) * d, z + n.getZ(i) * d);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}
