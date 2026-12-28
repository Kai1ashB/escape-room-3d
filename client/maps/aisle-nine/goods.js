// Tuttle's bigger goods: striped beach balls, the beach umbrella one of the night crew dozed off under, sacks of
// potatoes and flour, and Stinking Percy under his dome. Painted shapes (see shapes.js), except the sacks' print.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bent, dye, hash, mix, rod, turned } from '../shapes.js';

const PI = Math.PI, TAU = PI * 2, CREAM = '#efe9d8';
const joined = (parts) => { const g = mergeGeometries(parts, false); for (const p of parts) p.dispose(); return g; };

// a beach ball: six panels, every other one white, and a white button at both ends
export function beachBall(r, color, seg = 18) {
  const s = new THREE.SphereGeometry(r, seg, 12), g = s.toNonIndexed(), p = g.attributes.position, c = new Float32Array(p.count * 3), v = new THREE.Vector3(), a = new THREE.Vector3(), on = new THREE.Color(color), off = new THREE.Color(CREAM); s.dispose();
  for (let i = 0; i < p.count; i += 3) { v.set(0, 0, 0); for (let k = 0; k < 3; k++) v.add(a.fromBufferAttribute(p, i + k)); const k = Math.floor(((Math.atan2(v.z, v.x) / TAU + 1) % 1) * 6), up = Math.abs(v.y) / (3 * r); for (let q = 0; q < 3; q++) (up > 0.95 || k % 2 ? off : on).toArray(c, (i + q) * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); g.setIndex(Array.from({ length: p.count }, (_, i) => i)); return g;
}

// a beach umbrella in its foot, open: eight panels, a frill, ribs and a push-up ring
export function umbrella(color) {
  const R = 1.24, TOP = 2.66, EDGE = 2.17, y = (q) => TOP - (TOP - EDGE) * Math.pow(q, 1.75), parts = [], POLE = '#d9d6ca';
  for (let n = 0; n < 8; n++) {
    const a0 = (n / 8) * TAU, at = [], idx = [], IN = 6, ON = 6; // from the top out, and from one rib to the next
    for (let i = 0; i <= IN; i++) for (let j = 0; j <= ON; j++) { const q = i / IN, u = j / ON, sag = 4 * u * (1 - u), a = a0 + u * TAU / 8, r = R * q * (1 - 0.055 * sag * q); at.push(Math.cos(a) * r, y(q) - 0.035 * sag * q, Math.sin(a) * r); }
    for (let j = 0; j <= ON; j++) { const u = j / ON, sag = 4 * u * (1 - u), a = a0 + u * TAU / 8, r = R * (1 - 0.055 * sag) + 0.004; at.push(Math.cos(a) * r, EDGE - 0.035 * sag - 0.085 - 0.035 * sag, Math.sin(a) * r); }
    for (let i = 0; i <= IN; i++) for (let j = 0; j < ON; j++) { const q = i * (ON + 1) + j, w = q + ON + 1; idx.push(q, q + 1, w, w, q + 1, w + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(idx); g.computeVertexNormals(); parts.push(dye(g, n % 2 ? CREAM : color));
    const c = Math.cos(a0), s = Math.sin(a0); parts.push(dye(bent([0.03, 0.35, 0.7, 1].map((q) => [c * R * q, y(q) - 0.012, s * R * q]), 0.006, 10, 5), POLE), dye(rod([c * 0.03, 2.02, s * 0.03], [c * R * 0.5, y(0.5) - 0.014, s * R * 0.5], 0.005, 0.005, 5), POLE), dye(new THREE.SphereGeometry(0.014, 8, 6), POLE, [c * (R + 0.004), EDGE, s * (R + 0.004)]));
  }
  const post = [[0, 0.004], [0.27, 0.004], [0.285, 0.02], [0.285, 0.055], [0.262, 0.078], [0.07, 0.1], [0.036, 0.11], [0.036, 0.24], [0.03, 0.25], [0.021, 0.25]];
  parts.push(dye(turned(post, 32), '#4c555c'), dye(new THREE.CylinderGeometry(0.02, 0.02, TOP - 0.24, 16).translate(0, (TOP + 0.24) / 2, 0), POLE), dye(new THREE.CylinderGeometry(0.034, 0.034, 0.07, 16), POLE, [0, 2.02, 0]), dye(turned([[0, 0], [0.03, 0.002], [0.034, 0.02], [0.02, 0.04], [0.016, 0.07], [0, 0.09]], 16), color, [0, TOP - 0.006, 0]), dye(new THREE.TorusGeometry(0.012, 0.004, 6, 14), POLE, [0.045, 0.19, 0]));
  return joined(parts);
}

// a full sack lying down, l long and flat at both ends where it's sewn shut. The print runs over its top (uv: from above)
export function sack(w, h, l, seed = 1) {
  const RINGS = 26, ROUND = 30, at = [], uv = [], idx = [], pow = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
  for (let i = 0; i <= RINGS; i++) {
    const t = (i / RINGS) * 2 - 1, e = Math.abs(t), full = Math.pow(Math.max(0, 1 - Math.pow(e, 4.6)), 0.55), H = 0.012 + (h / 2 - 0.012) * full, W = (w / 2) * (0.955 + 0.045 * Math.pow(e, 7)), low = 0.55 * H + (1 - full) * h * 0.09;
    for (let j = 0; j <= ROUND; j++) {
      const a = (j / ROUND) * TAU, x = pow(Math.cos(a), 0.62) * W, s = pow(Math.sin(a), 0.86), crease = 0.011 * Math.sin(x * 46 + seed * 3 + t * 5) * Math.pow(e, 3) * full * (s > 0 ? 1 : 0), dent = 0.012 * Math.sin(x * 9 + seed) * Math.cos(t * 5 + seed * 2) * full * Math.max(0, s);
      at.push(x, Math.max(0.001, low + s * H + crease + dent + (h - 1.55 * h / 2) * 0.5 * full * (s > 0 ? s : 0)), (t * l) / 2); uv.push(x / w + 0.5, 0.5 - t / 2);
    }
  }
  for (let i = 0; i < RINGS; i++) for (let j = 0; j < ROUND; j++) { const a = i * (ROUND + 1) + j, b = a + ROUND + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// what's printed on a sack: a weave (or plain paper), a band, two or three lines, the stitching at both ends
export function drawSack(c, w, h, { cloth = '#b89a68', ink = '#4a3320', lines = [], paper = false } = {}) {
  c.fillStyle = cloth; c.fillRect(0, 0, w, h);
  if (!paper) for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { c.fillStyle = `rgba(${(x + y) % 8 ? '60,38,12' : '255,236,190'},${0.05 + 0.1 * hash(x * 3.1 + y * 7.7)})`; c.fillRect(x, y, 3, 3); }
  else { c.fillStyle = 'rgba(120,100,70,0.05)'; for (let i = 0; i < 60; i++) c.fillRect(hash(i) * w, hash(i + 90) * h, 30 + hash(i + 7) * 60, 1.5); c.fillStyle = ink; c.fillRect(0, h * 0.17, w, h * 0.02); c.fillRect(0, h * 0.81, w, h * 0.02); }
  c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle';
  lines.forEach(([text, y, size]) => { c.font = `800 ${h * size}px 'Rubik', sans-serif`; c.fillText(text, w / 2, h * y, w * 0.6); });
  c.strokeStyle = paper ? 'rgba(90,70,50,0.75)' : '#f0dfb4'; c.lineWidth = h * 0.007; c.setLineDash([h * 0.018, h * 0.012]); for (const y of [0.032, 0.968]) { c.beginPath(); c.moveTo(0, h * y); c.lineTo(w, h * y); c.stroke(); } c.setLineDash([]);
}

// Stinking Percy: a soft, sunken, blue-veined cheese on his board (the glass dome is its own mesh)
export function percy() {
  const parts = [dye(turned([[0, 0.001], [0.235, 0.001], [0.243, 0.012], [0.243, 0.024], [0.23, 0.03], [0, 0.03]], 34), '#7d4a26')], RIND = '#d9b878', BLUE = '#6f8b96';
  const rind = (x, y, z) => { const n = hash(Math.round(Math.atan2(z, x) * 9) * 3.7 + Math.round(y * 60)); return mix(RIND, n > 0.72 ? BLUE : '#b98a4a', n > 0.72 ? 0.65 : n * 0.5); };
  parts.push(dye(turned([[0, 0.03], [0.142, 0.03], [0.158, 0.045], [0.161, 0.075], [0.15, 0.104], [0.128, 0.116], [0.06, 0.111], [0, 0.108]], 40, (a, y) => 1 + 0.018 * Math.sin(a * 5) + (y < 0.05 ? 0.03 * Math.sin(a * 3 + 1) : 0)), rind));
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.03 + (i % 3) * 0.036; parts.push(dye(new THREE.SphereGeometry(1, 8, 6), i % 2 ? BLUE : '#a77b3f', [Math.cos(a) * r, 0.1115, Math.sin(a) * r], [0, a, 0], [0.013 + (i % 3) * 0.004, 0.003, 0.009])); }
  parts.push(dye(turned([[0.2, 0.03], [0.206, 0.03], [0.206, 0.036], [0.2, 0.036]], 36), '#c9d6d8'), dye(turned([[0, 0.33], [0.012, 0.33], [0.012, 0.344], [0.026, 0.356], [0.026, 0.37], [0.014, 0.381], [0, 0.383]], 18), '#c9d6d8'));
  return joined(parts);
}
export const dome = () => turned([[0.2035, 0.032], [0.2035, 0.17], [0.196, 0.225], [0.172, 0.274], [0.132, 0.308], [0.075, 0.327], [0.0005, 0.333]], 36);
