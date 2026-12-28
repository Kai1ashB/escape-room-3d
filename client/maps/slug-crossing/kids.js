// The second graders who come up the trail once it's open: pills like everybody else in the game, in raincoats
// and rubber boots, with a pack on their back. They look toward +z.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bent, dye, mix, turned } from '../shapes.js';

const COATS = ['#f2c230', '#d9542b', '#2f7f93', '#7f9c3a', '#c8528a'], SKIN = ['#f0c8a0', '#c98f63', '#8a5a3c', '#e8b48c'], HAIR = ['#3b2a20', '#1f1b1c', '#c99a4a', '#a4532c', '#5a3a26'], BOOTS = ['#2f7f93', '#f2c230', '#c8482f', '#4a6b3a', '#f0ece0'];
const R = 0.2, TALL = 1.15, HEAD = TALL - R, S = (r, w = 12, h = 8) => new THREE.SphereGeometry(r, w, h);
const round = (a, y, r) => [Math.sin(a) * r, y, Math.cos(a) * r];

// Everything but the hand that waves, as one piece. Which coat, face and pack it is depends on i
export function secondGrader(i) {
  const coat = COATS[i % 5], dark = mix(coat, '#1c1a20', 0.28), light = mix(coat, '#ffffff', 0.55), skin = SKIN[i % 4], hair = HAIR[(i * 3) % 5], pack = COATS[(i + 2 + (i % 3)) % 5], hood = i % 4 !== 3, eye = '#22202a', P = [];
  P.push(dye(new THREE.CapsuleGeometry(R, TALL - 2 * R, 6, 22), skin, [0, TALL / 2, 0]));
  P.push(dye(turned([[0.02, 0], [0.15, 0.004], [0.196, 0.03], [0.21, 0.07], [0.21, 0.2]], 22), BOOTS[(i * 2) % 5]));
  // the coat, a little wider at the hem, with a reflecting stripe, a flap and three buttons
  P.push(dye(turned([[0.205, 0.17], [0.25, 0.155], [0.254, 0.165], [0.238, 0.4], [0.222, 0.62], [0.217, 0.8], [0.213, 0.83], [0.198, 0.836]], 26), coat)); P.push(dye(turned([[0.246, 0.275], [0.25, 0.277], [0.2465, 0.318], [0.242, 0.32]], 26), light));
  for (const [y, h, r] of [[0.7, 0.25, 0.22], [0.47, 0.21, 0.235], [0.255, 0.18, 0.248]]) P.push(dye(new THREE.BoxGeometry(0.03, h, 0.012), dark, [0, y, r], [-0.07, 0, 0])); for (const [y, r] of [[0.74, 0.223], [0.6, 0.23], [0.46, 0.24]]) P.push(dye(S(0.017, 10, 6), light, [0, y, r + 0.004], [0, 0, 0], [1, 1, 0.6]));
  // the face
  for (const s of [-1, 1]) { P.push(dye(S(0.02, 10, 8), eye, [s * 0.066, HEAD + 0.012, R * 0.945], [0, 0, 0], [0.9, 1.25, 0.6])); P.push(dye(S(0.026, 10, 6), mix(skin, '#e2705e', 0.45), round(s * 0.56, HEAD - 0.045, R - 0.001), [0, s * 0.56, 0], [1, 0.7, 0.3])); }
  P.push(dye(S(0.019, 8, 6), mix(skin, '#c96a4e', 0.3), [0, HEAD - 0.022, R + 0.002])); P.push(dye(new THREE.TorusGeometry(0.036, 0.0075, 6, 12, Math.PI * 0.8), '#8c3f35', [0, HEAD - 0.052, R + 0.001], [0, 0, Math.PI * 1.1]));
  P.push(dye(new THREE.SphereGeometry(R + 0.012, 22, 8, 0, Math.PI * 2, 0, hood ? 0.86 : 1.2), hair, [0, HEAD + 0.004, hood ? 0.004 : -0.012], [hood ? 0.18 : -0.3, 0, 0]));
  if (hood) { const open = 0.9, r = R + 0.026; P.push(dye(new THREE.SphereGeometry(r, 26, 12, 0, Math.PI * 2, open, Math.PI - open), coat, [0, HEAD, 0], [Math.PI / 2 - 0.1, 0, 0])); P.push(dye(new THREE.TorusGeometry(Math.sin(open) * r, 0.013, 8, 26), dark, [0, HEAD + Math.sin(0.1) * Math.cos(open) * r, Math.cos(0.1) * Math.cos(open) * r], [-0.1, 0, 0])); }
  else P.push(dye(new THREE.TorusGeometry(0.2, 0.042, 8, 22), coat, [0, 0.845, -0.03], [Math.PI / 2 - 0.22, 0, 0], [1, 1, 1.1]));
  // the pack, and its straps round to the front
  P.push(dye(new THREE.CapsuleGeometry(0.11, 0.12, 6, 14), pack, [0, 0.55, -0.265], [0, 0, 0], [1.2, 1, 0.75])); P.push(dye(new THREE.CapsuleGeometry(0.055, 0.07, 5, 10), mix(pack, '#1c1a20', 0.2), [0, 0.49, -0.335], [0, 0, Math.PI / 2], [1, 1, 0.7]));
  for (const s of [-1, 1]) P.push(dye(bent([round(s * 2.7, 0.7, 0.228), round(s * 1.9, 0.755, 0.229), round(s * 1.1, 0.735, 0.231), round(s * 0.72, 0.62, 0.236), round(s * 0.95, 0.47, 0.243), round(s * 1.9, 0.41, 0.246)], 0.012, 16, 6), mix(pack, '#1c1a20', 0.35)));
  P.push(dye(S(0.042, 12, 8), skin, round(-1.25, 0.5, 0.245), [0, 0, 0], [0.8, 1.1, 0.8]));
  const g = mergeGeometries(P, false); for (const q of P) q.dispose(); return { body: g, hand: dye(S(0.045, 12, 8), skin, [0.07, 0.1, 0.05], [0, 0, 0], [0.8, 1.1, 0.7]) };
}
