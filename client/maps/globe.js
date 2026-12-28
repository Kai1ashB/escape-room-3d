// The continents for the globes that stand about in the maps: smooth-edged pieces of a slightly larger ball.
// continents(R) gives one geometry per part of the world (they lie just above the caller's own sea ball of radius R).
import * as THREE from 'three';

// Each part of the world is a handful of round spots that melt into each other: [longitude, latitude, size], all in degrees
const WORLD = {
  northAmerica: [[-102, 52, 17], [-122, 60, 11], [-145, 65, 9], [-80, 52, 11], [-94, 38, 13], [-80, 36, 6], [-104, 25, 7], [-92, 16, 4], [-84, 11, 3.4]],
  greenland: [[-42, 73, 8], [-46, 65, 4]],
  southAmerica: [[-64, -4, 12], [-50, -9, 9], [-56, -19, 10], [-65, -31, 7], [-69, -42, 4.6], [-72, 6, 6]],
  africa: [[-5, 19, 11], [12, 21, 11], [27, 19, 10], [22, 3, 11], [26, -12, 9], [24, -26, 7], [41, 7, 6]],
  eurasia: [[-4, 40, 5], [3, 47, 5.4], [14, 49, 7], [25, 61, 9], [40, 54, 12], [62, 58, 13], [84, 60, 14], [108, 60, 14], [132, 62, 12], [156, 66, 7.5], [50, 34, 8], [45, 24, 8], [72, 40, 12], [96, 40, 13], [112, 32, 10], [78, 22, 8], [79, 13, 4], [102, 18, 5.5], [15, 65, 5]],
  islands: [[-2, 54, 3], [138, 37, 3], [142, 43, 2.6], [114, 0, 5], [102, 1, 3.6], [141, -5, 4.6], [47, -19, 3.6], [173, -42, 3.4], [122, 12, 3]],
  australia: [[122, -26, 8], [133, -23, 9.5], [145, -25, 8]],
  antarctica: [[0, -90, 17], [70, -78, 9], [120, -78, 9], [-30, -82, 9]],
};

const D2R = Math.PI / 180, way = ([lon, lat]) => new THREE.Vector3(Math.cos(lat * D2R) * Math.cos(lon * D2R), Math.sin(lat * D2R), -Math.cos(lat * D2R) * Math.sin(lon * D2R));

export function continents(R, { lift = 1.007, seg = 72 } = {}) {
  const ball = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.6)).toNonIndexed(), at = ball.attributes.position, h = R * lift;
  const out = Object.entries(WORLD).map(([name, spots]) => {
    const S = spots.map((s) => [way(s), s[2] * D2R]), K = 7;
    // How far inside the coast a point lies (below zero = out at sea)
    const inside = (p) => { let sum = 0; for (const [c, r] of S) sum += Math.exp(K * (1 - Math.acos(Math.min(1, Math.max(-1, p.dot(c)))) / r)); return Math.log(sum) / K; };
    const pos = [], V = [0, 1, 2].map(() => new THREE.Vector3()), f = [0, 0, 0];
    for (let i = 0; i < at.count; i += 3) {
      for (let k = 0; k < 3; k++) f[k] = inside(V[k].fromBufferAttribute(at, i + k));
      if (Math.max(...f) <= 0) continue;
      const poly = []; // the triangle, cut off along the coast
      for (let k = 0; k < 3; k++) { const n = (k + 1) % 3; if (f[k] > 0) poly.push(V[k].clone()); if ((f[k] > 0) !== (f[n] > 0)) poly.push(V[k].clone().lerp(V[n], f[k] / (f[k] - f[n])).normalize()); }
      for (let k = 1; k + 1 < poly.length; k++) for (const p of [poly[0], poly[k], poly[k + 1]]) pos.push(p.x, p.y, p.z);
    }
    const g = new THREE.BufferGeometry(), n = pos.length / 3;
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos.map((v) => v * h), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
    return [name, g];
  });
  ball.dispose(); return Object.fromEntries(out);
}

// The same as painted parts ([geometry, color, position, rotation]), sea included. spin turns the world about its own axis, tilt leans that axis over.
export function globe(R, { sea = '#4f8fb0', land = '#8fae62', sand = '#d9b36a', ice = '#f7f4ea', pos = [0, 0, 0], spin = 0, tilt = 0.41 } = {}) {
  const paint = { africa: sand, australia: sand, greenland: ice, antarctica: ice }, rot = [0, 0, tilt];
  return [[new THREE.SphereGeometry(R, 40, 28), sea, pos, rot], ...Object.entries(continents(R)).map(([name, g]) => [g.rotateY(spin), paint[name] ?? land, pos, rot])];
}
