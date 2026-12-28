// Every room of Red-Eye but the two cabins (cabin.js): the galleys, the exits, the stair and its
// lobby, the lounge, the crew rest, the cockpit, the avionics bay and the holds, with their lamps.
// Drawn only, like the cabin: what's solid and what you can use is in world.js, and whatever sticks
// out past something solid here is flat against a wall or over your head.
import * as THREE from 'three';
import { MAIN, UPPER, LOWER, STAIR, WING_BOX, CONTAINERS, containerAt, HATCH_FWD, HATCH_AFT, BREAKER_WALL } from './data.js';
import { roundBox, cutBox, pulled, frame, paneOf, curtain } from './shapes.js';
import { lamp } from './light.js';
import { skyMaterial } from './sky.js';
import { drawFin } from './cabin.js';
import { NAVY, TANGERINE, INK, AMBER } from './textures.js';
import { hollow, hose, turned } from '../shapes.js';

const H = Math.PI / 2;
const LABELS = ['CART 1', 'CART 2', 'CART 3', 'CART 4', 'DRAWERS', 'WASTE', 'ICE', 'CUPS', 'TEA', 'JUICE', 'SNACKS', 'TRAYS', 'OUT OF ORDER', 'LAV', 'SLIDE STOWED', 'MIND YOUR STEP'];
export function drawLabels(c, w, h) {
  const a = w / 4, b = h / 4;
  LABELS.forEach((t, i) => {
    const x = (i % 4) * a, y = Math.floor(i / 4) * b, red = t === 'OUT OF ORDER';
    c.fillStyle = red ? '#c8402a' : '#f3efe4'; c.fillRect(x, y, a, b); c.fillStyle = red ? '#ffd2b8' : NAVY; c.fillRect(x, y + b * 0.86, a, b * 0.14);
    c.fillStyle = red ? '#fff3e4' : INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${b * 0.5}px 'Barlow Condensed', sans-serif`; c.fillText(t, x + a / 2, y + b * 0.45, a * 0.9);
  });
}
// The little amber displays on the ovens and the coffee maker
export function drawDisplays(c, w, h) {
  c.fillStyle = '#0a0d12'; c.fillRect(0, 0, w, h); c.fillStyle = AMBER; c.textAlign = 'center'; c.textBaseline = 'middle';
  ['OVEN READY', '02:14', 'COFFEE', 'CHILLED 4°'].forEach((t, i) => { c.font = `700 ${h * 0.17}px 'Barlow Condensed', sans-serif`; c.fillText(t, w / 2, h * (0.125 + i * 0.25), w * 0.9); });
}
// The cockpit's own metal: gray panels, screws at the corners
export function drawFlightPanel(c, w, h) {
  c.fillStyle = '#565f6d'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const x = i * w / 2, y = j * h / 2; c.fillStyle = (i + j) % 2 ? '#5b6472' : '#525b69'; c.beginPath(); c.roundRect(x + 5, y + 5, w / 2 - 10, h / 2 - 10, 12); c.fill();
    c.strokeStyle = 'rgba(8,12,20,0.55)'; c.lineWidth = 4; c.stroke(); c.strokeStyle = 'rgba(255,255,255,0.16)'; c.lineWidth = 2; c.beginPath(); c.roundRect(x + 9, y + 9, w / 2 - 18, h / 2 - 18, 10); c.stroke();
    for (const [p, q] of [[0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]]) { const sx = x + p * w / 2, sy = y + q * h / 2; c.fillStyle = '#2d343e'; c.beginPath(); c.arc(sx, sy, 6.5, 0, 7); c.fill(); c.strokeStyle = '#8d97a5'; c.lineWidth = 2; c.beginPath(); c.moveTo(sx - 4, sy - 3); c.lineTo(sx + 4, sy + 3); c.stroke(); }
  }
}
// The quilted lining over the crew's heads and round the cockpit door
export function drawQuilt(c, w, h) {
  c.fillStyle = '#7d8798'; c.fillRect(0, 0, w, h); const n = 4, a = w / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const g = c.createRadialGradient((i + 0.45) * a, (j + 0.4) * a, 2, (i + 0.5) * a, (j + 0.5) * a, a * 0.75); g.addColorStop(0, 'rgba(255,255,255,0.18)'); g.addColorStop(0.7, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(10,14,26,0.35)'); c.fillStyle = g; c.fillRect(i * a, j * a, a, a); }
  c.strokeStyle = 'rgba(20,26,40,0.45)'; c.lineWidth = 3; for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(i * a, 0); c.lineTo(i * a, h); c.moveTo(0, i * a); c.lineTo(w, i * a); c.stroke(); }
}
// Lit buttons behind the throttles: rows of little keys, some of them on
export function drawKeys(c, w, h) {
  c.fillStyle = '#262c36'; c.fillRect(0, 0, w, h);
  for (let j = 0; j < 7; j++) for (let i = 0; i < 6; i++) { const x = (i + 0.5) * w / 6, y = (j + 0.5) * h / 7, on = (i * 5 + j * 3) % 7; c.fillStyle = '#12161c'; c.beginPath(); c.roundRect(x - w * 0.062, y - h * 0.045, w * 0.124, h * 0.09, 5); c.fill(); c.strokeStyle = '#5f6a7a'; c.lineWidth = 2; c.stroke(); c.fillStyle = on === 0 ? '#58e08a' : on === 3 ? AMBER : '#46566c'; c.fillRect(x - w * 0.036, y - h * 0.012, w * 0.072, h * 0.02); }
}

export function buildRooms(kit) {
  const { put, M, tex, repeatTex, glowMat, lamps, pic } = kit;
  const PLASTIC = M('#e2dccf', { roughness: 0.5 }), CREAMY = M('#ded7c8', { roughness: 0.45 }), DARK = M('#23272f', { roughness: 0.5 }), STEEL = M('#a8b0ba', { roughness: 0.3, metalness: 0.7 }), ALU = M('#b7bec8', { roughness: 0.45, metalness: 0.35 }), PALE = M('#d3d8de', { roughness: 0.45 });
  const GLOSS = M('#07090d', { roughness: 0.15 }), RED = M('#d0402a', { roughness: 0.45 }), TANG = M(TANGERINE, { roughness: 0.55 }), WOOD = M('#6b4630', { roughness: 0.45 }), BRASS = M('#c9a24a', { roughness: 0.3, metalness: 0.7 }), RUBBER = M('#171b22', { roughness: 0.75 });
  const WARM = glowMat('#ffdcae', 1.7), COOL = glowMat('#dce9ff', 1.7), LABEL = M('#ffffff', { map: tex(1024, 384, drawLabels), roughness: 0.6 }), DISPLAY = new THREE.MeshBasicMaterial({ map: tex(256, 256, drawDisplays), toneMapped: false });
  const SKY = skyMaterial(), BLUEGLOW = glowMat('#7f9cff', 1.5), PATH = glowMat(TANGERINE, 1.4);
  const box1 = new THREE.BoxGeometry(1, 1, 1), tube = new THREE.CylinderGeometry(1, 1, 1, 14), ball = new THREE.SphereGeometry(1, 16, 12), torus = new THREE.TorusGeometry(1, 0.1, 8, 28);
  const cell = (cols, rows, i, w, h) => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv, x = i % cols, y = rows - 1 - Math.floor(i / cols); for (let k = 0; k < uv.count; k++) uv.setXY(k, (x + uv.getX(k)) / cols, (y + uv.getY(k)) / rows); return g; };

  // A place to build on: x along it, y up from its foot, z out into the room
  const m4 = new THREE.Matrix4(), quat = new THREE.Quaternion(), eul = new THREE.Euler(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
  const facing = (x, y, z, ry = 0, rx = 0) => { const base = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')).setPosition(x, y, z); return (geo, mat, pos, rot = [0, 0, 0], scale = [1, 1, 1]) => put(geo, mat, undefined, null, null, m4.compose(v1.set(...pos), quat.setFromEuler(eul.set(...rot)), v2.set(...scale)).premultiply(base).clone()); };
  const here = facing(0, 0, 0);
  const bar = (on, mat, x, y, z, w, h, d, rot) => on(box1, mat, [x, y, z], rot, [w, h, d]);
  const block = (min, max, mat, r = 0.012, cut = 0.35) => put(roundBox(max[0] - min[0], max[1] - min[1], max[2] - min[2], r, cut), mat, [0, 1, 2].map((k) => (min[k] + max[k]) / 2));
  const label = (on, name, x, y, z, w = 0.16, h = 0.045) => on(cell(4, 4, LABELS.indexOf(name), w, h), LABEL, [x, y, z]);
  // a rod between two spots
  const rod = (a, b, r, mat) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length(); put(tube, mat, undefined, null, null, new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(r, len, r))); };
  // a flat four-cornered piece (a b along the bottom, c d back along the top), cut up n by k
  const quad = (a, b, c, d, n = 4, k = 3) => { const pos = [], uv = [], index = [], A = a.map((_, i) => b[i] - a[i]), B = a.map((_, i) => d[i] - a[i]), N = new THREE.Vector3(...A).cross(new THREE.Vector3(...B)).normalize(), nor = []; for (let j = 0; j <= k; j++) for (let i = 0; i <= n; i++) { const s = i / n, t = j / k; for (let q = 0; q < 3; q++) pos.push((a[q] * (1 - s) + b[q] * s) * (1 - t) + (d[q] * (1 - s) + c[q] * s) * t); nor.push(N.x, N.y, N.z); uv.push(s * Math.hypot(...A), t * Math.hypot(...B)); } for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) { const o = j * (n + 1) + i; index.push(o, o + 1, o + n + 1, o + 1, o + n + 2, o + n + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); return g; };
  // lights in a ceiling: a round one that throws a pool, and a long panel
  const ringGeo = frame([[0.075, 0.075, 0.075, 0], [0.07, 0.07, 0.07, 0.012], [0.052, 0.052, 0.052, 0.014], [0.048, 0.048, 0.048, 0.002]]), discGeo = paneOf(0.049, 0.049, 0.049);
  const downlight = (name, x, y, z, { color = '#ffd9a8', k = 1.9, r = 3.4, wide = 0.72, mat = WARM } = {}) => { put(ringGeo, PLASTIC, [x, y, z], [H, 0, 0]); put(discGeo, mat, [x, y - 0.005, z], [H, 0, 0]); lamps.push(lamp(name, [x, y - 0.02, z], color, k, r, { down: wide })); };
  const panelLight = (name, x, y, z, w, d, { color = '#ffe2bb', k = 0.8, r = 3.2, mat = WARM } = {}) => { put(frame([[w / 2, d / 2, 0.05, 0], [w / 2 - 0.008, d / 2 - 0.008, 0.045, 0.02], [w / 2 - 0.035, d / 2 - 0.035, 0.03, 0.022], [w / 2 - 0.045, d / 2 - 0.045, 0.025, 0.004]]), PLASTIC, [x, y, z], [H, 0, 0]); put(paneOf(w / 2 - 0.044, d / 2 - 0.044, 0.025), mat, [x, y - 0.006, z], [H, 0, 0]); const long = w > d; lamps.push(lamp(name, [x - (long ? w * 0.4 : 0), y - 0.05, z - (long ? 0 : d * 0.4)], color, k, r, { b: [x + (long ? w * 0.4 : 0), y - 0.05, z + (long ? 0 : d * 0.4)] })); };
  // a line of light from a to b, and the light it throws
  const glowLine = (name, a, b, mat, color, k, r, t = 0.012) => { put(box1, mat, [0, 1, 2].map((i) => (a[i] + b[i]) / 2), null, [0, 1, 2].map((i) => Math.abs(b[i] - a[i]) + t)); lamps.push(lamp(name, a, color, k, r, { b })); };

  // ===== Galleys: a counter w wide standing at `on`, its bays, the cupboards over it =====
  const KINDS = ['CART 1', 'DRAWERS', 'CART 2', 'WASTE', 'CART 3', 'ICE', 'CART 4', 'DRAWERS'];
  function counterFront(on, w, h, bays, from = 0) {
    const a = w / bays;
    bar(on, DARK, 0, h / 2, 0.004, w, h, 0.008); bar(on, RUBBER, 0, 0.045, 0.012, w, 0.09, 0.02); bar(on, TANG, 0, 0.098, 0.024, w, 0.01, 0.012);
    for (let i = 0; i < bays; i++) {
      const kind = KINDS[(i + from) % KINDS.length], x = (i + 0.5) * a - w / 2, b = a - 0.022, y0 = 0.115, high = h - y0 - 0.05, y = y0 + high / 2;
      if (kind === 'DRAWERS') { for (let k = 0; k < 4; k++) { const dy = y0 + (k + 0.5) * high / 4; on(roundBox(b, high / 4 - 0.014, 0.035, 0.01, 0.3), CREAMY, [x, dy, 0.022]); on(roundBox(b * 0.42, 0.022, 0.024, 0.009), STEEL, [x, dy + 0.02, 0.046]); on(roundBox(0.026, 0.042, 0.016, 0.006), RED, [x + b * 0.4, dy, 0.043]); } label(on, 'DRAWERS', x, y0 + high * 0.875 - 0.05, 0.0402, Math.min(0.13, b * 0.5), 0.032); continue; }
      if (kind === 'WASTE') { on(roundBox(b, high * 0.62, 0.035, 0.012, 0.3), CREAMY, [x, y0 + high * 0.31, 0.022]); on(roundBox(b, high * 0.33, 0.035, 0.012, 0.3), PALE, [x, y0 + high * 0.825, 0.022]); on(roundBox(b * 0.68, high * 0.2, 0.02, 0.01), STEEL, [x, y0 + high * 0.8, 0.04], [0.06, 0, 0]); label(on, 'WASTE', x, y0 + high * 0.55, 0.0402, Math.min(0.15, b * 0.55)); on(roundBox(0.03, 0.06, 0.016, 0.006), RED, [x + b * 0.38, y0 + high * 0.55, 0.043]); continue; }
      // a cart in its bay
      on(roundBox(b, high, 0.045, 0.014, 0.3), PALE, [x, y, 0.022]); on(roundBox(b * 0.86, high * 0.66, 0.014, 0.006, 0.3), CREAMY, [x, y - high * 0.08, 0.046]);
      on(roundBox(b * 0.66, 0.028, 0.032, 0.012), DARK, [x, y + high * 0.36, 0.056]); label(on, kind, x, y + high * 0.13, 0.0538, Math.min(0.2, b * 0.62), 0.05);
      for (let k = 0; k < 4; k++) bar(on, STEEL, x, y - high * (0.12 + k * 0.045), 0.054, b * 0.5, 0.008, 0.006);
      for (const s of [-1, 1]) { on(roundBox(0.03, 0.075, 0.018, 0.007), RED, [x + s * (b / 2 - 0.03), h - 0.03, 0.05]); on(roundBox(b * 0.18, 0.022, 0.03, 0.008), s < 0 ? M('#4faa5e', { roughness: 0.5 }) : RED, [x + s * b * 0.16, y0 + 0.02, 0.058]); }
    }
  }
  function cupboards(on, w, y0, y1, bays) {
    const a = w / bays, high = y1 - y0;
    for (let i = 0; i < bays; i++) { const x = (i + 0.5) * a - w / 2; on(roundBox(a - 0.018, high - 0.03, 0.035, 0.014, 0.3), CREAMY, [x, (y0 + y1) / 2, 0.016]); on(roundBox(a * 0.6, high * 0.5, 0.008, 0.003), PLASTIC, [x, (y0 + y1) / 2 + 0.05, 0.034]); on(roundBox(0.11, 0.045, 0.012, 0.005), STEEL, [x, y0 + 0.075, 0.037]); on(roundBox(0.028, 0.055, 0.02, 0.007), RED, [x, y0 + 0.075, 0.046]); }
    bar(on, ALU, 0, y0 - 0.002, 0.02, w, 0.032, 0.04); // (a lip deep enough to hide the lamp behind it)
  }
  const ovenDoor = (on, x, y, i) => {
    on(roundBox(0.6, 0.66, 0.1, 0.02, 0.3), ALU, [x, y, 0.04]); on(roundBox(0.52, 0.43, 0.03, 0.014, 0.3), PALE, [x, y - 0.075, 0.095]); on(roundBox(0.36, 0.22, 0.008, 0.003), GLOSS, [x, y - 0.045, 0.111]);
    on(roundBox(0.42, 0.024, 0.026, 0.01), STEEL, [x, y - 0.225, 0.135]); for (const s of [-1, 1]) bar(on, STEEL, x + s * 0.17, y - 0.225, 0.118, 0.018, 0.018, 0.03);
    on(roundBox(0.52, 0.12, 0.014, 0.006), DARK, [x, y + 0.235, 0.09]); on(cell(1, 4, i % 3 === 1 ? 1 : 0, 0.2, 0.05), DISPLAY, [x - 0.12, y + 0.235, 0.0985]); for (const k of [0, 1]) { on(tube, STEEL, [x + 0.08 + k * 0.1, y + 0.235, 0.107], [H, 0, 0], [0.026, 0.024, 0.026]); bar(on, RED, x + 0.08 + k * 0.1, y + 0.247, 0.12, 0.006, 0.022, 0.004); }
  };
  const coffeeMaker = (on, x, y) => {
    on(roundBox(0.6, 0.66, 0.1, 0.02, 0.3), ALU, [x, y, 0.04]); on(roundBox(0.5, 0.17, 0.08, 0.02), DARK, [x, y + 0.2, 0.11]); on(cell(1, 4, 2, 0.17, 0.042), DISPLAY, [x - 0.12, y + 0.21, 0.1515]); for (let k = 0; k < 3; k++) on(ball, k ? M('#5a636e', { roughness: 0.4 }) : glowMat('#ff8a3a', 1.6), [x + 0.05 + k * 0.07, y + 0.21, 0.152], [0, 0, 0], [0.016, 0.016, 0.008]);
    on(roundBox(0.42, 0.025, 0.2, 0.01), DARK, [x, y - 0.29, 0.13]); on(tube, M('#2a1a12', { roughness: 0.15 }), [x, y - 0.17, 0.14], [0, 0, 0], [0.085, 0.2, 0.085]); on(tube, STEEL, [x, y - 0.06, 0.14], [0, 0, 0], [0.06, 0.03, 0.06]); on(tube, DARK, [x, y - 0.035, 0.14], [0, 0, 0], [0.045, 0.03, 0.045]); on(roundBox(0.03, 0.15, 0.03, 0.01), DARK, [x + 0.115, y - 0.16, 0.16]);
  };
  const spun = (points, seg = 24) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  const CUP = spun([[0, 0.002], [0.026, 0.002], [0.027, 0], [0.0355, 0.086], [0.0375, 0.088], [0.0375, 0.092], [0.0345, 0.093], [0.0262, 0.01], [0, 0.01]], 22), cup = (x, y, z) => put(CUP, M('#f4f0e6', { roughness: 0.6 }), [x, y, z]);
  const BOTTLE = spun([[0, 0], [0.04, 0], [0.045, 0.006], [0.045, 0.158], [0.038, 0.188], [0.022, 0.204], [0.02, 0.212]]), CAP = spun([[0.02, 0.205], [0.0255, 0.207], [0.0255, 0.243], [0.022, 0.247], [0, 0.248]]);
  const JUG = spun([[0, 0], [0.085, 0], [0.09, 0.008], [0.092, 0.05], [0.086, 0.2], [0.07, 0.25], [0.055, 0.268]], 30), LID = spun([[0.054, 0.262], [0.06, 0.264], [0.06, 0.29], [0.05, 0.3], [0, 0.302]], 30), GRIP = hose(new THREE.CatmullRomCurve3([[0.066, 0.245, 0], [0.13, 0.238, 0], [0.152, 0.17, 0], [0.135, 0.09, 0], [0.086, 0.06, 0]].map((p) => new THREE.Vector3(...p))), 20, 0.0105, 10);

  // ----- The forward galley -----
  block([-3.25, 0, -28], [-2.312, 0.945, -24.62], ALU); block([-3.25, 0.945, -28], [-2.27, 0.985, -24.58], CREAMY, 0.018, 0.28); counterFront(facing(-2.312, 0, -26.31, H), 3.36, 0.945, 7); counterFront(facing(-2.78, 0, -24.62), 0.9, 0.945, 2, 3);
  block([-3.25, 1.38, -28], [-2.53, 2.12, -24.62], ALU); cupboards(facing(-2.53, 0, -26.31, H), 3.38, 1.38, 2.12, 6); glowLine('galley', [-2.62, 1.374, -27.9], [-2.62, 1.374, -24.72], WARM, '#ffdcae', 0.75, 1.15);
  block([-1.6, 0, -28], [1.6, 0.99, -27.32], ALU); block([-1.63, 0.985, -28], [1.63, 1.025, -27.27], CREAMY, 0.018, 0.28); counterFront(facing(0, 0, -27.32), 3.18, 0.985, 7, 2);
  { const back = facing(0, 0, -28); for (const [x, i] of [[-1.2, 0], [-0.58, 1], [1.2, 2]]) ovenDoor(back, x, 1.53, i); coffeeMaker(back, 0.58, 1.53); block([-1.55, 1.9, -28], [1.55, 1.93, -27.72], ALU); glowLine('galley', [-1.45, 1.888, -27.76], [1.45, 1.888, -27.76], WARM, '#ffdcae', 0.8, 1.3); }
  block([2.512, 0, -28], [3.25, 0.945, -26.612], ALU); block([2.47, 0.945, -28], [3.25, 0.985, -26.57], CREAMY, 0.018, 0.28); counterFront(facing(2.512, 0, -27.3, -H), 1.38, 0.945, 3, 4); counterFront(facing(2.88, 0, -26.612), 0.72, 0.945, 1, 6);
  for (const [x, col] of [[2.75, '#e6e0d2'], [2.95, '#f2a65a'], [3.1, '#7fb0d8']]) { put(BOTTLE, M(col, { roughness: 0.35 }), [x, 0.985, -27.7]); put(CAP, DARK, [x, 0.985, -27.7]); }
  for (let i = 0; i < 6; i++) cup(0.02 + i * 0.1, 1.025, -27.42);
  for (const [x, z] of [[-1.25, -26.3], [1.25, -26.3], [0, -24.2]]) panelLight('galley', x, MAIN.ceil, z, z > -25 ? 2.4 : 0.42, z > -25 ? 0.34 : 2.4, { k: 0.62, r: 3.0 });
  lamps.push(lamp('business', [0, 2.3, -22.9], '#ffdcae', 0.4, 2.2));

  // ----- The aft galley -----
  block([-3.25, 0, 28.915], [3.25, 0.985, 30], ALU); block([-3.25, 0.985, 28.87], [3.25, 1.03, 30], CREAMY, 0.018, 0.28); counterFront(facing(0, 0, 28.915, Math.PI), 4.76, 0.985, 10, 1);
  block([-3.25, 1.38, 29.22], [3.25, 2.22, 30], ALU); cupboards(facing(0, 0, 29.22, Math.PI), 6.48, 1.38, 2.22, 9); glowLine('aft', [-3.1, 1.374, 29.32], [3.1, 1.374, 29.32], WARM, '#ffdcae', 0.8, 1.2);
  for (const s of [-1, 1]) {
    block([s > 0 ? 2.412 : -3.25, 0, 25.52], [s > 0 ? 3.25 : -2.412, 0.985, 28.9], ALU); block([s > 0 ? 2.37 : -3.25, 0.985, 25.48], [s > 0 ? 3.25 : -2.37, 1.03, 28.9], CREAMY, 0.018, 0.28);
    counterFront(facing(s * 2.412, 0, 27.21, -s * H), 3.36, 0.985, 7, s > 0 ? 0 : 4); counterFront(facing(s * 2.83, 0, 25.52, Math.PI), 0.82, 0.985, 2, 5);
  }
  for (let i = 0; i < 3; i++) { // the carts left out, standing at the back counter
    const x = -1.025 + i * 0.85; block([x - 0.165, 0.06, 28.02], [x + 0.165, 0.99, 28.88], PALE, 0.02, 0.3); const on = facing(x, 0, 28.02, Math.PI); on(roundBox(0.28, 0.6, 0.014, 0.006, 0.3), CREAMY, [0, 0.47, 0.006]); on(roundBox(0.2, 0.03, 0.03, 0.012), DARK, [0, 0.86, 0.016]); label(on, ['JUICE', 'SNACKS', 'TRAYS'][i], 0, 0.64, 0.014, 0.17, 0.05); for (const q of [-1, 1]) on(roundBox(0.09, 0.02, 0.03, 0.008), q < 0 ? M('#4faa5e', { roughness: 0.5 }) : RED, [q * 0.06, 0.11, 0.014]); for (const q of [-1, 1]) for (const e of [0.08, 0.78]) put(tube, RUBBER, [x + q * 0.11, 0.04, 28.02 + e], [0, 0, H], [0.04, 0.03, 0.04]);
  }
  for (let i = 0; i < 5; i++) cup(2.6 + (i % 2) * 0.12, 1.03, 26.2 + i * 0.12);
  for (const z of [27.3, 27.65]) { put(JUG, STEEL, [2.95, 1.03, z]); put(LID, DARK, [2.95, 1.03, z]); put(GRIP, DARK, [2.95, 1.03, z], [0, Math.PI + (z - 27.5) * 2, 0]); }
  for (let i = 0; i < 4; i++) block([-3.05, 1.032 + i * 0.05, 26.0], [-2.6, 1.072 + i * 0.05, 26.6], M(['#e6e0d2', '#c9d4e6'][i % 2], { roughness: 0.8 }), 0.012);
  for (const [x, z] of [[-1.2, 26.4], [1.2, 26.4]]) panelLight('aft', x, MAIN.ceil, z, 0.42, 2.6, { k: 0.62, r: 3.1 });
  downlight('economy', 0, MAIN.ceil - 0.05, 22.1, { k: 1.2 });

  // ----- The exits: a real door in its frame -----
  const jamb = frame([[0.53, 1.04, 0.13, 0], [0.522, 1.032, 0.125, 0.045], [0.478, 0.988, 0.1, 0.045], [0.47, 0.98, 0.095, 0.012]]), port = frame([[0.13, 0.17, 0.08, 0], [0.125, 0.165, 0.078, 0.02], [0.1, 0.14, 0.06, 0.022], [0.09, 0.13, 0.055, 0.004]]), pane = paneOf(0.092, 0.132, 0.056);
  for (const d of [-23.9, -12.0, 22.6]) for (const s of [-1, 1]) {
    const on = facing(s * 3.248, 0, d, -s * H);
    on(jamb, PLASTIC, [0, 1.045, 0]); on(roundBox(0.95, 1.97, 0.05, 0.02, 0.3), CREAMY, [0, 1.04, 0.008]);
    on(port, ALU, [0, 1.62, 0.032]); on(pane, SKY, [0, 1.62, 0.0375]);
    // the lever in its recess, the slide's hump under it
    on(roundBox(0.7, 0.24, 0.02, 0.01, 0.3), DARK, [0, 1.2, 0.036]); on(roundBox(0.46, 0.05, 0.035, 0.014), STEEL, [-0.04, 1.215, 0.062], [0, 0, 0.1]); on(roundBox(0.14, 0.066, 0.05, 0.022), RED, [0.2, 1.242, 0.066], [0, 0, 0.1]); on(tube, STEEL, [-0.26, 1.19, 0.055], [H, 0, 0], [0.045, 0.03, 0.045]);
    on(roundBox(0.82, 0.5, 0.17, 0.07, 0.22), PLASTIC, [0, 0.46, 0.05]); bar(on, TANG, 0, 0.6, 0.137, 0.6, 0.012, 0.004); label(on, 'SLIDE STOWED', 0, 0.42, 0.1362, 0.3, 0.06); on(tube, M('#4faa5e', { roughness: 0.4 }), [0.3, 0.42, 0.137], [H, 0, 0], [0.024, 0.008, 0.024]);
    for (const q of [-1, 1]) { on(tube, STEEL, [q * 0.6, 1.25, 0.05], [0, 0, 0], [0.014, 0.62, 0.014]); for (const y of [0.95, 1.55]) bar(on, STEEL, q * 0.6, y, 0.025, 0.02, 0.02, 0.05); }
  }

  // ----- The stair: a smooth side with a rail over its steps, a glow under each tread -----
  const rise = UPPER.floor / STAIR.steps, run = (STAIR.zBottom - STAIR.zTop) / STAIR.steps, slope = Math.atan2(UPPER.floor, STAIR.zBottom - STAIR.zTop);
  const RISER = M('#ffffff', { map: tex(256, 64, (c, w, h) => { c.fillStyle = '#16233c'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,0.05)'; for (let i = 0; i < w; i += 8) c.fillRect(i, 0, 3, h); }), roughness: 0.8 });
  for (let k = 1; k <= STAIR.steps; k++) { const z = STAIR.zBottom - run * (k - 1); put(new THREE.PlaneGeometry(1.8, rise - 0.03, 6, 1), RISER, [0, rise * (k - 0.5) - 0.01, z + 0.002]); put(roundBox(1.8, 0.022, 0.05, 0.009, 0.3), ALU, [0, rise * k - 0.006, z - 0.012]); put(box1, PATH, [0, rise * k - 0.024, z + 0.008], null, [1.76, 0.012, 0.008]); lamps.push(lamp('stairs', [-0.8, rise * k - 0.03, z + 0.06], '#ff9a55', 0.62, 0.5, { b: [0.8, rise * k - 0.03, z + 0.06] })); }
  const top = (z) => 0.9 + rise * ((STAIR.zBottom - z) / run + 0.5);
  { const s = new THREE.Shape(); s.moveTo(-STAIR.zBottom, 0); s.lineTo(-STAIR.zTop, 0); s.lineTo(-STAIR.zTop, top(STAIR.zTop)); s.lineTo(-STAIR.zBottom, top(STAIR.zBottom)); s.closePath();
    // (its two faces are cut into squares, for the light)
    const n = 12, side = (x, face) => { const pos = [], nor = [], uv = [], index = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= 8; j++) { const z = STAIR.zBottom + (STAIR.zTop - STAIR.zBottom) * i / n, y = top(z) * j / 8; pos.push(x, y, z); nor.push(face, 0, 0); uv.push(z / 2.4, y / 2.45); } for (let i = 0; i < n; i++) for (let j = 0; j < 8; j++) { const a = i * 9 + j, b = a + 9; if (face > 0) index.push(a, b, a + 1, b, b + 1, a + 1); else index.push(a, a + 1, b, b, a + 1, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); return g; };
    const long = Math.hypot(STAIR.zBottom - STAIR.zTop, top(STAIR.zTop) - top(STAIR.zBottom)), mid = [(STAIR.zBottom + STAIR.zTop) / 2, (top(STAIR.zBottom) + top(STAIR.zTop)) / 2];
    for (const q of [-1, 1]) {
      const inner = q * STAIR.x1, outer = q * (STAIR.x1 + 0.06), mx = (inner + outer) / 2;
      put(side(inner, -q), PLASTIC); put(side(outer, q), kit.WALL);
      put(quad([Math.min(inner, outer), 0, STAIR.zBottom], [Math.max(inner, outer), 0, STAIR.zBottom], [Math.max(inner, outer), top(STAIR.zBottom), STAIR.zBottom], [Math.min(inner, outer), top(STAIR.zBottom), STAIR.zBottom], 1, 4), PLASTIC); put(quad([Math.max(inner, outer), 0, STAIR.zTop], [Math.min(inner, outer), 0, STAIR.zTop], [Math.min(inner, outer), top(STAIR.zTop), STAIR.zTop], [Math.max(inner, outer), top(STAIR.zTop), STAIR.zTop], 1, 6), PLASTIC);
      put(roundBox(0.1, 0.05, long, 0.022, 0.4), WOOD, [mx, mid[1] + 0.01, mid[0]], [slope, 0, 0]); put(roundBox(0.075, 0.02, long, 0.006, 0.4), BRASS, [mx, mid[1] - 0.026, mid[0]], [slope, 0, 0]);
      put(box1, PATH, [outer + q * 0.004, mid[1] - 0.075, mid[0]], [slope, 0, 0], [0.006, 0.014, long - 0.1]); lamps.push(lamp('stairs', [outer + q * 0.03, top(STAIR.zBottom) - 0.08, STAIR.zBottom], '#ff9a55', 0.42, 0.8, { b: [outer + q * 0.03, top(STAIR.zTop) - 0.08, STAIR.zTop] }));
    } }
  for (const [x, z] of [[-2.1, -10.7], [2.1, -10.7], [-2.1, -12.9], [2.1, -12.9], [-1.4, -16.3], [1.4, -16.3]]) downlight('stairs', x, MAIN.ceil, z, { k: 1.7, r: 3.3 });

  // ----- The lavatories, and the airline's fin on the walls that face you -----
  const FIN = M('#ffffff', { map: tex(512, 512, (c, w, h) => { c.fillStyle = '#e9e3d6'; c.fillRect(0, 0, w, h); drawFinOn(c, w, h); }), roughness: 0.6 });
  const fin = (on, x, y, w) => { on(new THREE.PlaneGeometry(w, w, 3, 3), FIN, [x, y, 0.006]); on(frame([[w / 2 + 0.03, w / 2 + 0.03, 0.05, 0], [w / 2 + 0.025, w / 2 + 0.025, 0.045, 0.024], [w / 2 - 0.005, w / 2 - 0.005, 0.03, 0.024], [w / 2 - 0.01, w / 2 - 0.01, 0.028, 0.004]]), BRASS, [x, y, 0]); };
  for (const s of [-1, 1]) {
    const on = facing(s * 1.9, 0, -15.5, -s * H);
    on(frame([[0.42, 1.0, 0.05, 0], [0.415, 0.995, 0.045, 0.03], [0.375, 0.965, 0.03, 0.03], [0.365, 0.955, 0.03, 0.004]]), ALU, [0, 1.0, 0]);
    for (const q of [-1, 1]) { on(roundBox(0.355, 1.88, 0.03, 0.012, 0.3), CREAMY, [q * 0.182, 0.99, 0.004]); on(roundBox(0.27, 0.72, 0.008, 0.003, 0.3), PLASTIC, [q * 0.182, 1.48, 0.0195]); on(roundBox(0.27, 0.72, 0.008, 0.003, 0.3), PLASTIC, [q * 0.182, 0.5, 0.0195]); }
    on(roundBox(0.2, 0.05, 0.012, 0.005), DARK, [0.18, 0.99, 0.024]); label(on, 'OUT OF ORDER', 0.18, 0.99, 0.0312, 0.19, 0.045); on(roundBox(0.03, 0.14, 0.03, 0.012), STEEL, [-0.08, 0.99, 0.034]);
    for (const z of [-17.0, -14.0]) put(roundBox(0.05, 2.45, 0.05, 0.02, 0.35), ALU, [s * 1.905, 1.225, z]);
    fin(facing(s * 2.55, 0, -14.0), 0, 1.45, 0.72); lamps.push(lamp('stairs', [s * 2.55, 2.25, -13.6], '#ffd9a8', 0.8, 1.6));
    bar(facing(s * 2.575, 0, -14.0), M(NAVY, { roughness: 0.6 }), 0, 0.766, 0.004, 1.3, 0.068, 0.008); bar(facing(s * 2.575, 0, -14.0), TANG, 0, 0.716, 0.004, 1.3, 0.016, 0.008); // (as high as the stripe on the side walls)
    // the bulkhead into economy
    for (const x of [s * 1.97, s * 0.92]) put(roundBox(0.05, 2.4, 0.2, 0.02, 0.35), ALU, [x, 1.2, -9.525]);
  }
  { const front = facing(0, 0, -9.6, Math.PI); fin(front, 0, 1.4, 0.8); lamps.push(lamp('stairs', [0, 2.2, -10.0], '#ffd9a8', 0.8, 1.6)); bar(front, M(NAVY, { roughness: 0.6 }), 0, 0.766, 0.004, 1.78, 0.068, 0.008); bar(front, TANG, 0, 0.716, 0.004, 1.78, 0.016, 0.008); }
  { const rear = facing(0, 0, -9.45); rear(frame([[0.49, 0.29, 0.05, 0], [0.485, 0.285, 0.045, 0.035], [0.452, 0.252, 0.03, 0.035], [0.445, 0.245, 0.03, 0.006]]), DARK, [0, 1.6, 0]); for (const s of [-1, 1]) { rear(roundBox(0.88, 0.53, 0.03, 0.012, 0.3), DARK, [s * 2.6, 1.6, 0.008]); rear(roundBox(0.8, 0.45, 0.006, 0.002), GLOSS, [s * 2.6, 1.6, 0.0235]); }
    for (const [x, w] of [[0, 1.8], [-2.61, 1.24], [2.61, 1.24]]) { rear(roundBox(w * 0.72, 0.26, 0.05, 0.014, 0.3), M('#46536e', { roughness: 0.6 }), [x, 0.6, 0.022]); for (let i = 0; i < 4; i++) rear(roundBox(0.15, 0.2, 0.01, 0.003), M(['#f4f0e6', '#ffb27a', '#bfe0ff', '#f4f0e6'][i], { roughness: 0.7 }), [x + (i - 1.5) * w * 0.17, 0.7, 0.03], [0.05, 0, 0.03 * (i - 1.5)]); } }

  // ===== The upper deck =====
  const U = UPPER, F = U.floor, QUILT = M('#ffffff', { map: repeatTex(512, 512, drawQuilt), roughness: 0.85 }), PANEL = M('#ffffff', { map: repeatTex(512, 512, drawFlightPanel), roughness: 0.6 });
  for (const s of [-1, 1]) {
    const curve = [[2.4, F], [2.375, F + 0.02], [2.375, F + 0.3], [2.4, F + 0.34], [2.4, F + 1.44], [2.37, F + 1.6], [2.28, F + 1.75], [2.12, F + 1.87], [1.9, F + 1.95], [1.66, F + 1.985], [1.5, F + 2.0]].map(([x, y]) => [s * x, y]);
    put(pulled(curve, -20.45, U.z1, { room: [0, F + 1], from: -20.05, tile: 2.2, vy: [F, F + 1.9], step: 0.36 }), kit.SIDE ?? PLASTIC);
    put(pulled(curve, -24.55, -20.55, { room: [0, F + 1], from: 0, tile: 1.2, vy: [F, F + 1.2], step: 0.36 }), QUILT);
    glowLine('lounge', [s * 1.47, F + 1.97, -20.3], [s * 1.47, F + 1.97, -10.1], BLUEGLOW, '#7f8cff', 0.5, 1.5, 0.014);
  }
  // ----- The lounge: soft sofas, a lamp on each, a bar lit from behind -----
  const SOFA = M('#2c4576', { roughness: 0.9 }), SEAM = M('#1d3056', { roughness: 0.9 });
  const shadeTex = tex(8, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#c98f4e'); g.addColorStop(0.35, '#ecc188'); g.addColorStop(0.75, '#ffe3b4'); g.addColorStop(1, '#ffeccb'); c.fillStyle = g; c.fillRect(0, 0, w, h); }), SHADE = M('#ffffff', { map: shadeTex, emissive: '#ffffff', emissiveMap: shadeTex, emissiveIntensity: 0.62, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    block([s > 0 ? 1.9 : -2.38, F + 0.03, -19.58], [s > 0 ? 2.38 : -1.9, F + 0.2, -16.82], SEAM, 0.02);
    for (let i = 0; i < 3; i++) { const z = -18.2 + (i - 1) * 0.86; put(roundBox(0.5, 0.25, 0.88, 0.07, 0.2), SOFA, [s * 2.1, F + 0.33, z]); put(roundBox(0.2, 0.58, 0.9, 0.06, 0.2), SOFA, [s * 2.3, F + 0.7, z], [0, 0, -s * 0.1]); }
    for (const z of [-19.55, -16.85]) put(roundBox(0.55, 0.5, 0.16, 0.07, 0.2), SOFA, [s * 2.12, F + 0.36, z]);
    for (const [z, col] of [[-19.25, TANGERINE], [-17.15, '#7fb0d8']]) if (s < 0 || z > -19) put(roundBox(0.12, 0.36, 0.38, 0.055), M(col, { roughness: 0.95 }), [s * 2.14, F + 0.63, z], [0, 0, s * 0.32]);
    // (its lamp: a brass plate on the wall, an arm that comes out under the shade, a rim round the shade's two ends)
    { const x = s * 2.27, z = -16.6, arm = new THREE.CatmullRomCurve3([[2.39, 1.06], [2.33, 1.035], [2.285, 1.05], [2.27, 1.1], [2.27, 1.17]].map(([q, y]) => new THREE.Vector3(s * q, F + y, z)));
      put(roundBox(0.016, 0.3, 0.06, 0.007), BRASS, [s * 2.393, F + 1.13, z]); put(hose(arm, 20, 0.0085, 8), BRASS); put(tube, BRASS, [x, F + 1.185, z], null, [0.017, 0.045, 0.017]); put(tube, BRASS, [x, F + 1.25, z], null, [0.003, 0.12, 0.003]); put(ball, BRASS, [x, F + 1.314, z], null, [0.009, 0.011, 0.009]);
      put(new THREE.CylinderGeometry(0.05, 0.085, 0.12, 26, 1, true), SHADE, [x, F + 1.24, z]); for (const [q, y] of [[0.085, 1.18], [0.05, 1.3]]) put(torus, BRASS, [x, F + y, z], [H, 0, 0], [q, q, 0.035]); lamps.push(lamp('lounge', [s * 2.2, F + 1.2, z], '#ffcf8e', 1.15, 1.7)); }
  }
  block([-2.4, F, -13.78], [-1.62, F + 1.04, -11.02], WOOD); block([-2.4, F + 1.04, -13.84], [-1.54, F + 1.09, -10.96], CREAMY, 0.02, 0.3);
  { const on = facing(-1.62, F, -12.4, H); bar(on, RUBBER, 0, 0.05, 0.006, 2.76, 0.1, 0.012); for (let i = 0; i < 14; i++) on(roundBox(0.176, 0.8, 0.028, 0.012, 0.3), i % 2 ? WOOD : M('#7d543a', { roughness: 0.45 }), [(i - 6.5) * 0.197, 0.55, 0.008]); bar(on, BRASS, 0, 0.13, 0.016, 2.76, 0.014, 0.012); bar(on, BRASS, 0, 0.97, 0.016, 2.76, 0.014, 0.012); on(tube, BRASS, [0, 0.2, 0.06], [0, 0, H], [0.016, 2.6, 0.016]); }
  glowLine('lounge', [-1.6, F + 1.025, -13.7], [-1.6, F + 1.025, -11.1], PATH, '#ff9a55', 0.5, 0.95);
  { const on = facing(-2.392, F, -12.4, H); on(roundBox(2.5, 0.5, 0.02, 0.008, 0.3), M('#3a2a3a', { roughness: 0.5 }), [0, 1.42, 0.0]); on(roundBox(2.5, 0.024, 0.13, 0.008, 0.3), WOOD, [0, 1.33, 0.06]); glowLine('lounge', [-2.375, F + 1.18, -13.6], [-2.375, F + 1.18, -11.2], WARM, '#ffcf8e', 0.9, 1.1);
    // bottles with a shoulder, a cap and a label around them (the ones on the counter fit under the shelf), and tumblers one can look into
    const bottle = turned([[0, 0], [0.031, 0], [0.036, 0.005], [0.0365, 0.013], [0.0365, 0.124], [0.0342, 0.142], [0.0275, 0.157], [0.018, 0.171], [0.0145, 0.184], [0.0145, 0.202], [0, 0.202]], 26), cap = turned([[0.0175, 0], [0.0175, 0.022], [0.0155, 0.026], [0, 0.026]], 20), glass = turned(hollow([[0, 0], [0.025, 0], [0.027, 0.004], [0.034, 0.112]], 0.0035), 24), around = new THREE.CylinderGeometry(0.0375, 0.0375, 0.036, 16, 1, true, -1.15, 2.3);
    { const uv = around.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, (1 + uv.getX(k)) / 4, (1 + uv.getY(k)) / 4); /* (JUICE) */ }
    ['#f2a65a', '#d66b6b', '#7aa35a', '#f2d27a', '#8a6ad0', '#5aa3c8', '#f2a65a', '#d66b6b'].forEach((col, i) => { const low = i < 5, k = [1, low ? 0.94 : 1.06, 1], y = low ? 1.09 : 1.342, x = low ? 1.0 - i * 0.17 : 0.2 + (i - 5) * 0.2, z = low ? 0.075 : 0.07; on(bottle, M(col, { roughness: 0.15 }), [x, y, z], [0, 0, 0], k); on(cap, CREAMY, [x, y + 0.194 * k[1], z], [0, 0, 0], k); on(around, LABEL, [x, y + 0.072 * k[1], z]); });
    for (let i = 0; i < 5; i++) { on(glass, M('#dfe9f2', { roughness: 0.15 }), [-0.35 - i * 0.12, 1.09, 0.35]); on(glass, M('#dfe9f2', { roughness: 0.15 }), [-0.4 - i * 0.12, 1.342, 0.075]); } }
  for (const [x, z] of [[-0.55, -18.8], [0.55, -18.8], [-0.55, -16.6], [0.55, -16.6], [1.33, -14.2], [1.33, -11.6], [-1.33, -14.6], [-1.2, -10.6]]) /* (in the flat part of the ceiling) */ downlight('lounge', x, U.ceil, z, { k: 1.25, r: 3.0, color: '#ffcf9a' });
  // the edge of the stair's opening, between the two decks, and the bar the sign hangs from
  { const y0 = MAIN.ceil - 0.012, y1 = F, far = -10.002; for (const s of [-1, 1]) put(quad(...[[s * 0.95, y0, -15.6], [s * 0.95, y0, far], [s * 0.95, y1, far], [s * 0.95, y1, -15.6]].map((q, i, l) => (s < 0 ? l[[1, 0, 3, 2][i]] : q)), 14, 2), PLASTIC); put(quad([0.95, y0, far], [-0.95, y0, far], [-0.95, y1 + 0.004, far], [0.95, y1 + 0.004, far], 5, 2), PLASTIC); block([-0.95, MAIN.ceil - 0.05, -11.53], [0.95, MAIN.ceil + 0.005, -11.47], ALU, 0.01); for (const s of [-1, 1]) put(box1, STEEL, [s * 0.36, 2.375, -11.5], null, [0.012, 0.08, 0.012]); }
  // the stair's rail upstairs
  for (const s of [-1, 1]) { const x = s * 0.977; block([x - 0.027, F, -15.604], [x + 0.027, F + 0.98, U.z1], PLASTIC, 0.012, 0.3); put(roundBox(0.1, 0.05, 5.6, 0.022, 0.4), WOOD, [x, F + 1.005, -12.8]); put(roundBox(0.075, 0.02, 5.6, 0.006, 0.4), BRASS, [x, F + 0.972, -12.8]); glowLine('lounge', [s * 1.012, F + 0.93, -15.5], [s * 1.012, F + 0.93, -10.1], PATH, '#ff9a55', 0.4, 0.9, 0.01); }

  // ----- The crew rest: two bunks a side, with curtains and a lamp each -----
  const LINEN = M('#eae5da', { roughness: 0.95 }), FRAMEM = M('#5d6880', { roughness: 0.55 }), RUG = M('#35558a', { roughness: 0.95 }), DRAPE = M('#3a4f80', { roughness: 0.95, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    const a = (x0, x1) => (s > 0 ? [x0, x1] : [-x1, -x0]), [p, q] = a(1.15, 2.4);
    block([p, F, -24.4], [q, F + 0.4, -21.4], FRAMEM, 0.02); const on = facing(s * 1.15, F, -22.9, -s * H); for (const x of [-0.75, 0.75]) { on(roundBox(1.4, 0.26, 0.02, 0.008, 0.3), M('#6d7993', { roughness: 0.55 }), [x, 0.2, 0.004]); on(roundBox(0.2, 0.022, 0.024, 0.009), STEEL, [x, 0.25, 0.02]); }
    put(roundBox(1.2, 0.13, 2.86, 0.05, 0.25), LINEN, [s * 1.775, F + 0.455, -22.9]);
    block([p, F + 1.23, -24.4], [q, F + 1.33, -21.4], FRAMEM, 0.02); put(roundBox(1.2, 0.13, 2.86, 0.05, 0.25), LINEN, [s * 1.775, F + 1.385, -22.9]); put(roundBox(1.22, 0.1, 1.75, 0.045, 0.2), RUG, [s * 1.77, F + 1.43, -22.55]); put(roundBox(1.22, 0.05, 0.3, 0.02, 0.2), LINEN, [s * 1.77, F + 1.485, -23.38]);
    put(roundBox(0.62, 0.15, 0.36, 0.065), LINEN, [s * 1.75, F + 1.5, -24.05]); for (let i = 0; i < 2; i++) put(roundBox(0.6 - i * 0.05, 0.085, 0.42 - i * 0.04, 0.035), M(i ? '#e08a5a' : '#4a6fa8', { roughness: 0.95 }), [s * 1.75, F + 1.52 + i * 0.08, -21.8]);
    for (const z of [-24.42, -21.38]) block([s > 0 ? 1.11 : -1.15, F, z - 0.03], [s > 0 ? 1.15 : -1.11, U.ceil - 0.02, z + 0.03], ALU, 0.012);
    for (const y of [1.22, 1.96]) put(tube, STEEL, [s * 1.12, F + y, -22.9], [H, 0, 0], [0.009, 3.0, 0.009]);
    put(curtain(0.5, 0.74, 5, 0.025), DRAPE, [s * 1.12, F + 0.84, -21.68], [0, H, 0]); put(curtain(0.62, 0.55, 6, 0.025), DRAPE, [s * 1.12, F + 1.67, -21.74], [0, H, 0]); // (drawn back)
    for (const y of [0.3, 0.6, 0.9, 1.2]) rod([s * 1.085, F + y, -24.32], [s * 1.085, F + y, -23.98], 0.014, STEEL); for (const z of [-24.32, -23.98]) rod([s * 1.085, F + 0.03, z], [s * 1.085, F + 1.62, z], 0.016, STEEL);
    put(ball, WARM, [s * 2.31, F + 1.02, -24.1], null, [0.04, 0.03, 0.04]); put(tube, BRASS, [s * 2.36, F + 1.04, -24.1], [0, 0, H], [0.03, 0.08, 0.03]); lamps.push(lamp('crewrest', [s * 2.1, F + 1.0, -24.0], '#ffcf8e', 1.0, 1.5), lamp('crewrest', [s * 1.7, F + 1.95, -23.9], '#ffcf8e', 0.55, 1.6));
    put(tube, M('#3fa35a', { roughness: 0.35 }), [s * 1.0, F + 0.28, -24.1], null, [0.08, 0.5, 0.08]); put(ball, M('#3fa35a', { roughness: 0.35 }), [s * 1.0, F + 0.53, -24.1], null, [0.08, 0.06, 0.08]); put(tube, BRASS, [s * 1.0, F + 0.62, -24.1], null, [0.022, 0.08, 0.022]); put(tube, STEEL, [s * 1.0, F + 0.63, -24.03], [H, 0, 0], [0.03, 0.02, 0.03]); put(tube, CREAMY, [s * 1.0, F + 0.3, -24.1], null, [0.082, 0.1, 0.082]);
  }
  downlight('crewrest', 0, U.ceil, -21.4, { k: 1.0, r: 2.8 }); downlight('crewrest', 0, U.ceil, -23.6, { k: 0.8, r: 2.8 });

  // ----- The cockpit -----
  cockpit({ put, M, tex, lamps, facing, here, bar, block, quad, rod, cell, glowMat, PANEL, QUILT, SKY, DARK, RUBBER, STEEL, GLOSS, RED, box1, tube, ball, torus, pic });

  // ===== The lower deck =====
  const L = LOWER, D = L.floor;
  const tubeLight = (name, x, z0, z1) => { const y = L.ceil; put(roundBox(0.14, 0.035, z1 - z0, 0.012, 0.4), ALU, [x, y - 0.018, (z0 + z1) / 2]); put(tube, COOL, [x, y - 0.045, (z0 + z1) / 2], [H, 0, 0], [0.016, z1 - z0 - 0.12, 0.016]); lamps.push(lamp(name, [x, y - 0.08, z0], '#dfeaff', 0.78, 2.9, { b: [x, y - 0.08, z1] })); };
  for (const x of [-1.5, 0.75]) tubeLight('bay', x, x < 0 ? -27.4 : -25.0, x < 0 ? -26.1 : -23.6); tubeLight('bay', -1.5, -24.0, -22.7);
  for (const z of [-20.8, -17.2, -13.6, -10, -6.8]) tubeLight('fwdhold', 0, z - 0.6, z + 0.6);
  for (const z of [6.6, 10.2, 13.2, 16.0, 18.8]) tubeLight('afthold', z < 11 ? (z < 8 ? -1.2 : 1.2) : -0.4, z - 0.6, z + 0.6); lamps.push(lamp('afthold', [-1.6, -0.6, 8.8], '#dfeaff', 0.5, 2.6), lamp('afthold', [1.6, -0.6, 6.4], '#dfeaff', 0.5, 2.6));
  // ribs: a flange and a web, curving in at the top
  for (let z = -27; z < L.z1; z += 1.5) if (z < WING_BOX.z0 || z > WING_BOX.z1) for (const s of [-1, 1]) { if (s < 0 && z > BREAKER_WALL.z0 - 0.2 && z < BREAKER_WALL.z1 + 0.2) continue; const on = facing(s * L.x1, D, z + 0.037, -s * H), h = L.ceil - D; on(roundBox(0.02, h, 0.075, 0.006, 0.35), M('#8b949f', { roughness: 0.5, metalness: 0.35 }), [0, h / 2, 0.035]); on(roundBox(0.07, h, 0.012, 0.005, 0.35), M('#99a2ad', { roughness: 0.5, metalness: 0.35 }), [0, h / 2, 0.074]); }
  // the breaker wall's frame and its own lamp
  { const B = BREAKER_WALL, on = facing(L.x0 + 0.004, (B.y0 + B.y1) / 2, (B.z0 + B.z1) / 2, H), w = B.z1 - B.z0, h = B.y1 - B.y0; for (const s of [-1, 1]) { on(roundBox(w + 0.2, 0.06, 0.08, 0.02, 0.4), DARK, [0, s * (h / 2 + 0.05), 0.03]); on(roundBox(0.06, h + 0.16, 0.08, 0.02, 0.4), DARK, [s * (w / 2 + 0.05), 0, 0.03]); } on(roundBox(w * 0.9, 0.03, 0.1, 0.01, 0.4), ALU, [0, h / 2 + 0.1, 0.09]); on(box1, COOL, [0, h / 2 + 0.082, 0.1], [0, 0, 0], [w * 0.86, 0.006, 0.03]); lamps.push(lamp('bay', [L.x0 + 0.3, B.y1 + 0.05, B.z0 + 0.2], '#e6efff', 0.7, 1.5, { b: [L.x0 + 0.3, B.y1 + 0.05, B.z1 - 0.2] })); }
  // the racks: rails, cooling pipes behind, a loom of wires overhead
  for (const [z0, z1] of [[-25.6, -24.2], [-24.0, -22.2]]) { for (const z of [z0, z1]) block([1.545, D, z - 0.025], [1.6, D + 1.84, z + 0.025], ALU, 0.01); block([1.55, D + 1.78, z0], [L.x1, D + 1.84, z1], ALU, 0.012); for (let y = 0.3; y < 1.75; y += 0.32) put(roundBox(0.02, 0.014, z1 - z0 - 0.06, 0.005), ALU, [1.572, D + y + 0.013, (z0 + z1) / 2]); }
  [['#3a6ad6', 1.18], ['#e8e8e8', 1.25], ['#5a636e', 1.32], ['#e08a3a', 1.39], ['#58a868', 1.46], ['#d04a3a', 1.53]].forEach(([col, x], i) => { const pts = []; for (let k = 0; k <= 12; k++) pts.push(new THREE.Vector3(x + Math.sin(k * 1.3 + i) * 0.012, L.ceil - 0.05 - (i % 2) * 0.022 - (k % 2) * 0.012, -27.95 + k * 0.49)); put(hose(new THREE.CatmullRomCurve3(pts), 36, 0.021, 7), M(col, { roughness: 0.6 })); });
  for (let z = -27.6; z < -22.2; z += 0.98) block([1.13, L.ceil - 0.1, z], [1.58, L.ceil - 0.088, z + 0.04], ALU, 0.004);
  // round each hatch's ladder: the opening's sides, through the floor, and a light in it
  for (const [[x, , z], r] of [[HATCH_FWD, 0.48], [HATCH_AFT, 0.38]]) for (let k = 0; k < 4; k++) facing(x, 0, z, k * H)(new THREE.PlaneGeometry(r * 2, -L.ceil, 3, 1), ALU, [0, L.ceil / 2, -r]);
  lamps.push(lamp('bay', [HATCH_FWD[0], L.ceil - 0.15, HATCH_FWD[2] + 0.2], '#ffdcae', 0.5, 1.4), lamp('afthold', [HATCH_AFT[0], L.ceil - 0.15, HATCH_AFT[2] + 0.2], '#ffdcae', 0.5, 1.4));
  // containers: an aluminum box with its edges, a sloped foot on the outside, straps
  const SHELL = M('#c3cad2', { roughness: 0.45, metalness: 0.35 }), EDGE = M('#8f99a6', { roughness: 0.5, metalness: 0.2 });
  for (const [id, c] of Object.entries(CONTAINERS)) {
    const [cx, , cz] = containerAt(id), s = c.side, inner = cx - s * 0.77, outer = cx + s * 0.78, xa = Math.min(inner, outer), xb = Math.max(inner, outer);
    put(cutBox(0.03, 1.58, 1.52, 0.4), SHELL, [outer - s * 0.02, D + 0.8, cz]); put(cutBox(xb - xa, 0.03, 1.54, 0.4), SHELL, [cx, D + 1.6, cz]); put(cutBox(xb - xa, 0.03, 1.5, 0.4), SHELL, [cx, D + 0.03, cz]);
    for (const e of [-1, 1]) { put(cutBox(xb - xa, 1.58, 0.03, 0.4), SHELL, [cx, D + 0.8, cz + e * 0.76]); put(roundBox(0.055, 1.62, 0.055, 0.012, 0.4), EDGE, [inner + s * 0.02, D + 0.81, cz + e * 0.755]); put(roundBox(xb - xa, 0.055, 0.055, 0.012, 0.4), EDGE, [cx, D + 1.6, cz + e * 0.755]); put(roundBox(xb - xa, 0.07, 0.05, 0.012, 0.4), EDGE, [cx, D + 0.036, cz + e * 0.757]); for (const x of [-0.25, 0.25]) put(roundBox(0.05, 1.5, 0.012, 0.004, 0.4), EDGE, [cx + x, D + 0.8, cz + e * 0.777]); }
    put(roundBox(0.055, 0.055, 1.5, 0.012, 0.4), EDGE, [inner + s * 0.02, D + 1.6, cz]); put(roundBox(0.06, 0.07, 1.5, 0.012, 0.4), EDGE, [inner + s * 0.025, D + 0.036, cz]);
  }
  // rails and roller tracks: raised edges down the middle of each hold
  for (const [z0, z1] of [[-21.9, -5.1], [5.1, 19.9]]) for (const s of [-1, 1]) put(roundBox(0.045, 0.035, z1 - z0, 0.01, 0.5), EDGE, [s * 0.78, D + 0.014, (z0 + z1) / 2]);
}
function drawFinOn(c, w, h) { const t = document.createElement('canvas'); t.width = w; t.height = h; drawFin(t.getContext('2d'), w, h); c.drawImage(t, 0, 0); }

// The flight deck: a wraparound windscreen, a hooded panel, throttles, side consoles, everything softly lit
function cockpit({ put, M, tex, lamps, facing, bar, block, quad, rod, glowMat, PANEL, QUILT, SKY, DARK, RUBBER, STEEL, RED, box1, tube, ball, torus }) {
  const F = UPPER.floor, ceil = UPPER.ceil, HULL = M('#4a5362', { roughness: 0.6 }), HOOD = M('#1a1e26', { roughness: 0.85 }), KNOB = M('#dfe3e8', { roughness: 0.4 });
  // the walls beside the seats, lined
  for (const s of [-1, 1]) {
    const curve = [[2.4, F], [2.4, F + 1.44], [2.37, F + 1.6], [2.28, F + 1.75], [2.12, F + 1.87], [1.9, F + 1.95], [1.66, F + 1.985], [1.5, F + 2.0]].map(([x, y]) => [s * x, y]);
    put(pulled(curve, -26.95, -24.65, { room: [0, F + 1], from: 0, tile: 1.0, vy: [F, F + 1], step: 0.34 }), QUILT);
  }
  // ----- The windscreen: four panes in heavy posts, leaning in at the top -----
  const foot = [[-2.4, -26.3], [-1.55, -27.42], [0, -27.62], [1.55, -27.42], [2.4, -26.3]], lean = (p, y) => { const t = (y - F - 1.0) / 0.85; return [p[0] * (1 - 0.07 * t), y, p[1] + 0.2 * t]; };
  const low = F + 1.02, high = F + 1.86;
  for (let i = 0; i < 4; i++) {
    const [a, b] = [foot[i], foot[i + 1]];
    put(quad(lean(a, low), lean(b, low), lean(b, high), lean(a, high), 6, 4), SKY);
    put(quad(lean(a, F), lean(b, F), lean(b, low), lean(a, low), 5, 5), PANEL); put(quad(lean(a, high), lean(b, high), lean(b, ceil + 0.03), lean(a, ceil + 0.03), 5, 1), HULL);
    // sill and header
    for (const [y, r] of [[low + 0.01, 0.035], [high - 0.01, 0.04]]) rod(lean(a, y), lean(b, y), r, HULL);
    // a wiper on the two in front
    if (i === 1 || i === 2) { const o = i === 1 ? -0.35 : 0.35; rod([o, low + 0.03, -27.55], [o * 3.2, low + 0.5, -27.4], 0.008, RUBBER); }
  }
  foot.forEach((p, i) => { rod(lean(p, low - 0.02), lean(p, high + 0.02), i === 2 ? 0.036 : 0.05, HULL); });
  // ----- The panel under its hood -----
  put(quad([-1.5, F, -27.396], [1.5, F, -27.396], [1.5, F + 0.95, -27.396], [-1.5, F + 0.95, -27.396], 12, 4), PANEL);
  put(roundBox(3.06, 0.07, 0.46, 0.03, 0.25), HOOD, [0, F + 0.965, -27.41]); put(roundBox(3.06, 0.05, 0.07, 0.024, 0.25), HOOD, [0, F + 0.945, -27.19]);
  { const on = facing(0, F + 1.06, -27.15, 0, -0.5); on(roundBox(1.72, 0.25, 0.1, 0.02, 0.25), HULL, [0, 0, -0.056]); for (const s of [-1, 1]) { on(roundBox(0.26, 0.2, 0.08, 0.02), HULL, [s * 1.02, -0.01, -0.05]); for (const k of [0, 1]) { on(tube, KNOB, [s * (0.97 + k * 0.1), 0.03, 0.0], [Math.PI / 2, 0, 0], [0.02, 0.024, 0.02]); on(roundBox(0.045, 0.03, 0.012, 0.004), k ? glowMat('#ffb547', 1.1) : RED, [s * (0.97 + k * 0.1), -0.045, -0.006]); } } }
  // bezels round the displays, a row of knobs under them, two standby dials
  const bezel = (x, y, w, h) => { for (const s of [-1, 1]) { put(roundBox(w + 0.06, 0.032, 0.035, 0.012), HOOD, [x, y + s * (h / 2 + 0.014), -27.385]); put(roundBox(0.032, h + 0.04, 0.035, 0.012), HOOD, [x + s * (w / 2 + 0.014), y, -27.385]); } for (const s of [-1, 1]) put(tube, KNOB, [x + s * w * 0.32, y - h / 2 - 0.055, -27.376], [Math.PI / 2, 0, 0], [0.014, 0.03, 0.014]); };
  bezel(0, F + 0.66, 0.42, 0.36); bezel(-0.62, F + 0.66, 0.34, 0.34); for (const x of [-1.15, 1.15, 0.62]) bezel(x, F + 0.66, 0.34, 0.3);
  for (const x of [-0.885, 0.885]) { for (const y of [0.74, 0.58]) { put(tube, HOOD, [x, F + y, -27.388], [Math.PI / 2, 0, 0], [0.056, 0.02, 0.056]); put(tube, STEEL, [x, F + y, -27.389], [Math.PI / 2, 0, 0], [0.062, 0.014, 0.062]); put(box1, glowMat('#cfe4ff', 0.9), [x + 0.012, F + y + 0.012, -27.376], [0, 0, -0.7 - y], [0.004, 0.05, 0.002]); } }
  for (let i = 0; i < 9; i++) { const x = -1.3 + i * 0.325; if (Math.abs(x) < 0.3) continue; put(roundBox(0.09, 0.05, 0.016, 0.006), HOOD, [x, F + 0.36, -27.39]); put(box1, glowMat(i % 3 ? '#4a7ab0' : '#ffb547', 0.9), [x, F + 0.36, -27.3815], null, [0.05, 0.012, 0.002]); }
  for (const s of [-1, 1]) for (const k of [-1, 1]) { put(roundBox(0.12, 0.2, 0.03, 0.012), STEEL, [s * 0.62 + k * 0.13, F + 0.17, -27.34], [-0.35, 0, 0]); } // the pedals
  lamps.push(lamp('cockpit', [-1.45, F + 0.9, -27.24], '#ffe0b4', 0.85, 0.85, { b: [1.45, F + 0.9, -27.24] }), lamp('cockpit', [-0.3, F + 0.66, -27.0], '#8fc4ff', 0.5, 1.5, { b: [0.3, F + 0.66, -27.0] }));
  // ----- The pedestal: throttles between the radios and the flaps, keys behind -----
  put(cutBox(0.5, 0.6, 1.9, 0.25), PANEL, [0, F + 0.3, -26.35]); put(roundBox(0.54, 0.03, 1.94, 0.012, 0.25), HULL, [0, F + 0.6, -26.35]);
  put(new THREE.CylinderGeometry(0.075, 0.075, 0.34, 22, 1, false, 0, Math.PI), HOOD, [0, F + 0.612, -26.57], [0, 0, Math.PI / 2]);
  for (let i = 0; i < 4; i++) { const x = -0.105 + i * 0.07; rod([x, F + 0.67, -26.59], [x, F + 0.735, -26.63], 0.007, STEEL); put(roundBox(0.052, 0.024, 0.036, 0.01), KNOB, [x, F + 0.74, -26.632], [0.4, 0, 0]); }
  { const keys = tex(256, 256, drawKeys), g = new THREE.PlaneGeometry(0.44, 0.5, 3, 3); put(g, M('#ffffff', { map: keys, roughness: 0.6, emissive: '#ffffff', emissiveMap: keys, emissiveIntensity: 0.4 }), [0, F + 0.619, -25.69], [-Math.PI / 2, 0, 0]); }
  for (const s of [-1, 1]) { put(tube, HOOD, [s * 0.275, F + 0.5, -26.55], [0, 0, Math.PI / 2], [0.13, 0.02, 0.13]); put(torus, KNOB, [s * 0.286, F + 0.5, -26.55], [0, Math.PI / 2, 0], [0.12, 0.12, 0.06]); } // the trim wheels
  // ----- The side consoles: a tiller, a cup, a clip of papers, a map lamp -----
  for (const s of [-1, 1]) {
    block([s > 0 ? 1.9 : -2.4, F, -27.0], [s > 0 ? 2.4 : -1.9, F + 0.87, -26.42], PANEL, 0.03); block([s > 0 ? 1.87 : -2.4, F + 0.86, -27.02], [s > 0 ? 2.4 : -1.87, F + 0.9, -26.4], HULL, 0.014);
    put(torus, STEEL, [s * 2.05, F + 0.93, -26.55], [Math.PI / 2 - 0.2, 0, 0], [0.055, 0.055, 0.055]); put(tube, KNOB, [s * 2.05, F + 0.92, -26.55], null, [0.012, 0.04, 0.012]);
    put(tube, M(s > 0 ? '#e6e0d2' : TANGERINE, { roughness: 0.5 }), [s * 2.25, F + 0.95, -26.52], null, [0.036, 0.1, 0.036]);
    rod([s * 2.3, F + 0.9, -26.85], [s * 2.12, F + 1.0, -26.78], 0.007, RUBBER); put(new THREE.ConeGeometry(0.03, 0.05, 12, 1, true), HOOD, [s * 2.1, F + 1.0, -26.77], [0.3, 0, -s * 0.9]); lamps.push(lamp('cockpit', [s * 2.08, F + 0.99, -26.76], '#ffcf8e', 0.9, 0.8));
  }
  // over the pilots' heads: the switch panel's housing, a dome lamp each side, handles
  block([-1.04, ceil - 0.042, -27.22], [1.04, ceil + 0.01, -25.18], HULL, 0.018); for (const s of [-1, 1]) { put(roundBox(0.03, 0.03, 0.3, 0.012), RUBBER, [s * 1.14, ceil - 0.05, -25.6]); for (const q of [-1, 1]) put(roundBox(0.022, 0.05, 0.03, 0.006), RUBBER, [s * 1.14, ceil - 0.022, -25.6 + q * 0.12]); put(ball, glowMat('#ffdcae', 1.6), [s * 1.42, ceil - 0.012, -25.6], null, [0.06, 0.018, 0.06]); lamps.push(lamp('cockpit', [s * 1.42, ceil - 0.1, -25.6], '#ffdcae', 0.8, 2.4)); }
  lamps.push(lamp('cockpit', [0, F + 1.35, -26.9], '#a8c8ff', 0.6, 1.3));
}
