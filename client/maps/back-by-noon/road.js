// What stands on the road at the south end of town, one thing a year, as painted parts [geometry, color, position, rotation,
// scale]: the land office on wheels, a sedan, a station wagon with wooden sides, and a road roller. They face -x, stand on
// y 0 around x 0 and z 0, and stay inside the invisible box around them (x -2.2 to 2.2).
import * as THREE from 'three';
import { bow, turned } from '../shapes.js';
import { arches, B, bar, CHROME, Cy, GLASS, LENS, RED, RUBBER, S, sideGlass, slab, slopeGlass, wheel } from '../cars.js';

const H = Math.PI / 2;

// ---------- 1907: the land office ----------
// the canvas: over five hoops, hanging a little in between, with a lining
function canvasTop() {
  const N = 40, M = 30, L = 1.73, at = [], index = [], place = (i, j, inner) => {
    const u = i / N, x = (u * 2 - 1) * L, sag = 0.03 * Math.abs(Math.sin(((x + 1.6) / 0.8) * Math.PI)) * (Math.abs(x) < 1.6 ? 1 : 0), k = j / M, r = 0.8 - inner * 0.018;
    if (k < 0.12 || k > 0.88) { const f = k < 0.5 ? k / 0.12 : (1 - k) / 0.12; return [x, 1.56 + f * 0.2, (k < 0.5 ? -1 : 1) * r]; }
    const a = ((k - 0.12) / 0.76) * Math.PI; return [x, 1.76 + Math.sin(a) * (0.7 - inner * 0.018 - sag), -Math.cos(a) * (r - sag * 0.6)];
  };
  for (const inner of [0, 1]) for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) at.push(...place(i, j, inner));
  const id = (inner, i, j) => inner * (N + 1) * (M + 1) + i * (M + 1) + j, quad = (a, b, c, d) => index.push(a, b, c, a, c, d);
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { quad(id(0, i, j), id(0, i, j + 1), id(0, i + 1, j + 1), id(0, i + 1, j)); quad(id(1, i, j), id(1, i + 1, j), id(1, i + 1, j + 1), id(1, i, j + 1)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((at.length / 3) * 2), 2)); g.setIndex(index); g.computeVertexNormals(); return g;
}
function landOffice(put) {
  const WOOD = '#6b4326', FLOOR = '#8a5c34', PAINT = '#3f7f7a', DEEP = '#2f625e', IRON = '#3a3430';
  put(B(3.4, 0.1, 1.5), FLOOR, [0, 0.99, 0]); for (const z of [-0.5, 0.5]) put(B(3.5, 0.12, 0.12), WOOD, [0, 0.88, z]); // the floor on two beams
  for (const s of [-1, 1]) { put(B(3.4, 0.62, 0.07), PAINT, [0, 1.265, s * 0.73]); put(B(3.44, 0.05, 0.1), DEEP, [0, 1.575, s * 0.73]); put(B(0.07, 0.62, 1.4), PAINT, [s * 1.665, 1.265, 0]); put(B(0.1, 0.05, 1.5), DEEP, [s * 1.67, 1.575, 0]); for (const x of [-1.62, 1.12, 1.62]) put(B(0.08, 0.6, 0.03), DEEP, [x, 1.26, s * 0.777]); }
  put(canvasTop(), '#e2d3b0'); for (let i = 0; i < 5; i++) put(bow(0.77, 0.016, 8, 30, Math.PI), WOOD, [-1.6 + i * 0.8, 1.755, 0], [0, H, 0], [1, 0.87, 1]);
  put(B(0.5, 0.4, 0.5), '#a87a4a', [-1.2, 1.24, 0.3]); put(B(0.42, 0.3, 0.44), '#94683c', [-1.22, 1.19, -0.3]); // (what's inside)
  for (const x of [-1.2, 1.2]) {
    put(Cy(0.045, 1.86, 0.045, 14), IRON, [x, 0.58, 0], [H, 0, 0]); put(B(0.16, 0.25, 1.24), WOOD, [x, 0.7, 0]); // axle and bolster
    for (const s of [-1, 1]) { const z = s * 0.88; put(bow(0.52, 0.05, 10, 40), WOOD, [x, 0.58, z]); put(bow(0.565, 0.014, 6, 44), IRON, [x, 0.58, z], null, [1, 1, 3]); for (let i = 0; i < 5; i++) put(Cy(0.024, 1.02, 0.024, 10), FLOOR, [x, 0.58, z], [0, 0, i * (Math.PI / 5)]); put(Cy(0.1, 0.17, 0.085), '#c9973a', [x, 0.58, z + s * 0.01], [s * H, 0, 0]); put(S(0.05), IRON, [x, 0.58, z + s * 0.095]); }
  }
  put(bar([1.3, 0.72, 0], [3.42, 0.66, 0], 0.045), WOOD); put(bar([3.26, 0.67, -0.4], [3.26, 0.67, 0.4], 0.03), WOOD); // the pole for the horses, who are at lunch
}

// ---------- 1947: a sedan ----------
function sedan(put) {
  const BODY = '#8fc7bf', LINE = '#5f958e', ROOF = '#e4dac0';
  put(slab((s) => { s.moveTo(1.78, 0.26); arches(s, 0.26, 0.3); s.lineTo(-1.78, 0.26); s.bezierCurveTo(-1.9, 0.26, -1.94, 0.34, -1.94, 0.46); s.lineTo(-1.94, 0.74); s.bezierCurveTo(-1.94, 0.93, -1.78, 1.02, -1.48, 1.04); s.lineTo(-0.7, 1.08); s.lineTo(0.9, 1.08); s.bezierCurveTo(1.5, 1.08, 1.94, 1.0, 1.94, 0.68); s.lineTo(1.94, 0.46); s.bezierCurveTo(1.94, 0.34, 1.9, 0.26, 1.78, 0.26); }, 1.56, 0.1), BODY);
  put(slab((s) => { s.moveTo(-0.9357, 0.9); s.lineTo(-0.4, 1.46); s.bezierCurveTo(-0.3, 1.56, -0.2, 1.6, 0, 1.6); s.lineTo(0.35, 1.6); s.bezierCurveTo(0.62, 1.6, 0.8, 1.53, 0.92, 1.4); s.lineTo(1.395, 0.9); }, 1.3, 0.08), ROOF);
  const front = [[-0.54, 1.13], [-0.225, 1.46], [0.16, 1.48], [0.16, 1.13]], back = [[0.25, 1.13], [0.25, 1.48], [0.5, 1.47], [0.68, 1.4], [0.93, 1.13]];
  sideGlass(put, front, 0.65); sideGlass(put, back, 0.65);
  for (const s of [-1, 1]) {
    put(bar([-1.5, 0.84, s * 0.78], [1.56, 0.84, s * 0.78], 0.015), CHROME); for (const x of [-0.72, 0.56]) put(B(0.014, 0.56, 0.006), LINE, [x, 0.66, s * 0.7805]); put(bar([0.36, 0.92, s * 0.798], [0.5, 0.92, s * 0.798], 0.012), CHROME); for (const x of [0.37, 0.49]) put(Cy(0.008, 0.03, 0.008, 10), CHROME, [x, 0.92, s * 0.788], [H, 0, 0]);
    for (const x of [-1.22, 1.22]) wheel(put, x, s * 0.66, s, { white: '#e6e1d4', rim: BODY });
    put(Cy(0.12, 0.07), CHROME, [-1.945, 0.72, s * 0.56], [0, 0, H]); put(S(0.1), LENS, [-1.976, 0.72, s * 0.56], null, [0.36, 1, 1]); // headlights and tail lights
    put(Cy(0.066, 0.05), CHROME, [1.935, 0.68, s * 0.57], [0, 0, H]); put(S(0.054), RED, [1.955, 0.68, s * 0.57], null, [0.5, 1, 1]);
  }
  slopeGlass(put, [-0.7305, 1.1145], [-0.4331, 1.4255], 1.0); put(B(0.45, 0.026, 0.024), CHROME, [-0.5818, 1.27, 0], [0, 0, 0.8077]); slopeGlass(put, [0.9538, 1.3646], [1.1812, 1.1254], 0.8);
  put(B(0.012, 0.28, 0.82), RUBBER, [-1.942, 0.59, 0]); for (let i = 0; i < 5; i++) put(bar([-1.954, 0.49 + i * 0.05, -0.4], [-1.954, 0.49 + i * 0.05, 0.4], 0.012), CHROME); put(bar([-1.96, 0.47, 0], [-1.96, 0.72, 0], 0.016), CHROME); // the grille
  for (const s of [-1, 1]) { put(bar([s * 2.05, 0.4, -0.72], [s * 2.05, 0.4, 0.72], 0.05, 16), CHROME); for (const z of [-0.3, 0.3]) put(bar([s * 2.085, 0.33, z], [s * 2.085, 0.51, z], 0.03), CHROME); for (const z of [-0.5, 0.5]) put(B(0.2, 0.05, 0.05), RUBBER, [s * 1.95, 0.4, z]); }
  put(bar([-1.52, 1.045, 0], [-0.86, 1.078, 0], 0.013), CHROME); put(S(0.035), CHROME, [-1.52, 1.06, 0], [0, 0, 0.2], [1.8, 0.8, 0.8]); put(B(2.9, 0.12, 1.1), RUBBER, [0, 0.24, 0]);
}

// ---------- 1987: a station wagon ----------
function stationWagon(put) {
  const BODY = '#c98a4a', LINE = '#96642f', PLANK = '#8a5a30', TRIM = '#dcc190';
  put(slab((s) => { s.moveTo(1.86, 0.26); arches(s, 0.26, 0.32); s.lineTo(-1.86, 0.26); s.lineTo(-1.95, 0.36); s.lineTo(-1.95, 0.8); s.quadraticCurveTo(-1.95, 0.91, -1.84, 0.918); s.lineTo(-0.9, 0.98); s.lineTo(1.86, 0.98); s.quadraticCurveTo(1.97, 0.98, 1.97, 0.87); s.lineTo(1.97, 0.36); }, 1.6, 0.06), BODY);
  put(slab((s) => { s.moveTo(-1.128, 0.84); s.lineTo(-0.5, 1.5); s.quadraticCurveTo(-0.44, 1.565, -0.34, 1.565); s.lineTo(1.7, 1.565); s.quadraticCurveTo(1.8, 1.565, 1.82, 1.48); s.lineTo(1.934, 0.84); }, 1.42, 0.05), BODY);
  const panes = [[[-0.8, 1.04], [-0.395, 1.465], [0.05, 1.465], [0.05, 1.04]], [[0.15, 1.04], [0.15, 1.465], [0.88, 1.465], [0.88, 1.04]], [[0.98, 1.04], [0.98, 1.465], [1.68, 1.465], [1.755, 1.04]]];
  const wood = () => { const s = new THREE.Shape(), a = Math.asin(0.16 / 0.44); s.moveTo(1.86, 0.5); for (const x of [1.22, -1.22]) { s.lineTo(x + Math.cos(a) * 0.44, 0.5); s.absarc(x, 0.34, 0.44, a, Math.PI - a, false); } s.lineTo(-1.8, 0.5); s.lineTo(-1.8, 0.85); s.lineTo(1.86, 0.85); return new THREE.ExtrudeGeometry(s, { depth: 0.01, bevelEnabled: false, curveSegments: 18 }); };
  for (const w of panes) sideGlass(put, w, 0.71);
  for (const s of [-1, 1]) {
    put(wood(), PLANK, [0, 0, s > 0 ? 0.796 : -0.806]); put(B(3.7, 0.032, 0.02), TRIM, [0.03, 0.852, s * 0.8]); put(B(1.62, 0.032, 0.02), TRIM, [0, 0.5, s * 0.8]); for (const x of [-0.74, 0.1, 0.7]) put(B(0.03, 0.34, 0.018), TRIM, [x, 0.676, s * 0.8]); for (const x of [-0.05, 0.55]) put(B(0.14, 0.022, 0.03, 0.008), CHROME, [x, 0.895, s * 0.808]);
    for (const x of [-1.22, 1.22]) wheel(put, x, s * 0.68, s, { rim: '#9aa0a2' });
    put(B(0.03, 0.2, 0.28), CHROME, [-1.945, 0.7, s * 0.58]); put(B(0.03, 0.15, 0.23), LENS, [-1.951, 0.7, s * 0.58]); put(B(0.03, 0.05, 0.28), '#e8963a', [-1.946, 0.555, s * 0.58]); // headlights, blinkers and tail lights
    put(B(0.03, 0.3, 0.13), CHROME, [1.966, 0.7, s * 0.65]); put(B(0.03, 0.26, 0.09), RED, [1.971, 0.7, s * 0.65]);
    put(bar([-0.16, 1.65, s * 0.5], [1.56, 1.65, s * 0.5], 0.014), CHROME); for (const x of [-0.1, 0.7, 1.5]) put(Cy(0.012, 0.1, 0.012, 10), CHROME, [x, 1.605, s * 0.5]); // the roof rack
    put(B(0.1, 0.13, 1.62, 0.03), CHROME, [s > 0 ? 2.055 : -2.035, 0.42, 0]); put(B(0.02, 0.04, 1.46), RUBBER, [s > 0 ? 2.1 : -2.08, 0.42, 0]); for (const z of [-0.5, 0.5]) put(B(0.16, 0.06, 0.06), RUBBER, [s * 1.96, 0.42, z]);
  }
  for (const x of [0.2, 0.7, 1.2]) put(bar([x, 1.65, -0.5], [x, 1.65, 0.5], 0.011), CHROME);
  slopeGlass(put, [-0.9473, 1.03], [-0.5475, 1.4499], 1.22); slopeGlass(put, [1.8236, 1.46], [1.8948, 1.06], 1.16);
  put(B(0.02, 0.2, 0.84), RUBBER, [-1.946, 0.7, 0]); for (let i = 0; i < 4; i++) put(B(0.02, 0.012, 0.84), CHROME, [-1.952, 0.62 + i * 0.053, 0]); put(B(0.012, 0.32, 1.1), PLANK, [1.97, 0.72, 0]); put(B(0.026, 0.03, 0.22, 0.008), CHROME, [1.984, 0.8, 0]); for (const x of [-0.78]) for (const s of [-1, 1]) put(B(0.012, 0.09, 0.006), LINE, [x, 0.915, s * 0.7995]); put(B(2.9, 0.12, 1.1), RUBBER, [0, 0.24, 0]);
}

// ---------- 2027: a road roller ----------
function roller(put) {
  const YELLOW = '#f0b02a', DARK = '#33363a', STEEL = '#8f979a', x = -1.4, r = 0.72;
  put(turned([[r - 0.05, -0.82], [r - 0.01, -0.84], [r, -0.82], [r, 0.82], [r - 0.01, 0.84], [r - 0.05, 0.82]], 56), STEEL, [x, r, 0], [H, 0, 0]); for (const s of [-1, 1]) { put(turned([[r - 0.045, 0], [0.2, 0.03], [0.17, 0.05], [0, 0.05]], 48), '#767e81', [x, r, s * 0.76], [s * H, 0, 0]); for (let i = 0; i < 6; i++) put(Cy(0.022, 0.03, 0.022, 12), DARK, [x + Math.cos(i * 1.0472) * 0.13, r + Math.sin(i * 1.0472) * 0.13, s * 0.815], [H, 0, 0]); } // the drum and its hollow ends
  for (const s of [-1, 1]) { const arm = new THREE.Shape(); arm.moveTo(x, r - 0.13); arm.absarc(x, r, 0.13, -H, -Math.PI * 1.5, true); arm.lineTo(-0.7, 1.12); arm.lineTo(-0.46, 1.12); arm.lineTo(-0.46, 0.66); put(new THREE.ExtrudeGeometry(arm, { depth: 0.07, bevelEnabled: false, curveSegments: 14 }), YELLOW, [0, 0, s * 0.915 - 0.035]); put(Cy(0.075, 0.2), DARK, [x, r, s * 0.88], [H, 0, 0]); } // the fork that holds it
  put(B(0.24, 0.46, 1.9, 0.02), YELLOW, [-0.56, 0.89, 0]); put(B(0.05, 0.1, 1.6), DARK, [-0.69, 0.98, 0]); put(Cy(0.11, 0.5), DARK, [-0.36, 0.86, 0]); // (it bends in the middle)
  put(B(2.26, 0.3, 0.96, 0.03), DARK, [0.86, 0.72, 0]); put(B(1.06, 0.62, 1.06, 0.07), YELLOW, [1.5, 1.14, 0]); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) put(B(0.5, 0.035, 0.014), DARK, [1.6, 1.0 + i * 0.085, s * 0.532]); put(B(0.014, 0.34, 0.74), DARK, [2.032, 1.12, 0]); put(Cy(0.035, 0.42, 0.035, 16), DARK, [1.72, 1.62, -0.34]); // the engine
  put(B(1.24, 0.08, 1.3, 0.02), YELLOW, [0.36, 0.9, 0]); put(B(0.08, 0.5, 1.1, 0.02), YELLOW, [-0.2, 1.16, 0]); put(B(0.46, 0.14, 0.5, 0.04), DARK, [0.56, 1.24, 0]); put(B(0.2, 0.26, 0.34), DARK, [0.56, 1.04, 0]); put(B(0.12, 0.5, 0.5, 0.05), DARK, [0.8, 1.52, 0], [0, 0, -0.12]); put(bar([-0.14, 1.38, 0], [0.1, 1.56, 0], 0.022), DARK); put(bow(0.15, 0.018, 10, 32), DARK, [0.108, 1.566, 0], [-0.6435, H, 0]); put(Cy(0.036, 0.05, 0.036, 16), DARK, [0.1, 1.56, 0], [0, 0, 0.6435 - H]); for (const a of [H, H + 2.094, H - 2.094]) put(bar([0.1, 1.56, 0], [0.108 - 0.6 * 0.146 * Math.sin(a), 1.566 + 0.8 * 0.146 * Math.sin(a), 0.146 * Math.cos(a)], 0.011), DARK); // where one sits
  put(B(1.56, 0.07, 1.36, 0.03), YELLOW, [0.38, 2.48, 0]); for (const px of [-0.16, 0.9]) for (const s of [-1, 1]) put(Cy(0.032, 1.56, 0.032, 14), DARK, [px, 1.69, s * 0.56]);
  for (const s of [-1, 1]) { wheel(put, 1.16, s * 0.72, s, { r: 0.6, w: 0.4, rim: YELLOW, cap: DARK, small: 0.5 }); for (let i = 0; i < 18; i++) { const a = i * 0.34907; put(B(0.05, 0.05, 0.4), '#1f2225', [1.16 + Math.cos(a) * 0.588, 0.6 + Math.sin(a) * 0.588, s * 0.72], [0, 0, a]); } put(Cy(0.07, 0.08), DARK, [-0.24, 1.32, s * 0.42], [0, 0, H]); put(S(0.06), LENS, [-0.28, 1.32, s * 0.42], null, [0.4, 1, 1]); }
  put(Cy(0.05, 1.2, 0.05, 14), DARK, [1.16, 0.6, 0], [H, 0, 0]); put(Cy(0.05, 0.03), DARK, [0.38, 2.53, 0]); put(S(0.05), '#f28a2c', [0.38, 2.55, 0], null, [1, 1.3, 1]);
}

export function parked(e) { const p = [], put = (geo, color, pos, rot, scale) => p.push([geo, color, pos, rot, scale]); [landOffice, sedan, stationWagon, roller][e](put); return p; }
