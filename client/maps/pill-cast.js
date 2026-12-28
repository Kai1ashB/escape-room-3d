// Dresses the people of the beginner maps: pills like everybody else in the game (pill-people.js), with a face,
// something on the head and two tiny hands. They look toward +z.
import * as THREE from 'three';
import { pill, shell, tinyHands } from './pill-people.js';
import { bow } from './shapes.js';

const H = Math.PI / 2, S = (r, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);
// who: { skin, top, bottom, tall, hair, hairStyle: 'bob' | 'bun' | 'short' | 'beehive', hat: { color, band, kind: 'cap' | 'brim' }, glasses, scarf, extra: [painted pieces] }
export function person(K, parent, at, ry, who) {
  const g = K.group(at, parent, ry), R = who.r ?? 0.24, tall = who.tall ?? 1.62, face = tall - R - 0.02, P = [], put = (...a) => P.push(a), skin = who.skin ?? '#e7b996';
  put(pill(R, tall), skin, [0, tall / 2, 0]);
  put(shell(R + 0.012, 0, 0.5), who.bottom ?? '#3a3f5c'); put(shell(R + 0.018, 0.36, face - 0.2), who.top ?? '#c95b4a');
  put(new THREE.TorusGeometry(R + 0.012, 0.016, 8, 34), who.trim ?? who.top ?? '#c95b4a', [0, face - 0.2, 0], [H, 0, 0]);
  if (who.scarf) put(new THREE.TorusGeometry(R + 0.012, 0.045, 10, 34), who.scarf, [0, face - 0.19, 0], [H, 0, 0]);
  if (who.buttons) for (let i = 0; i < 3; i++) put(S(0.018, 8, 6), who.buttons, [0, 0.56 + i * 0.15, R + 0.018]);
  // the face
  put(S(0.026, 10, 8), who.nose ?? '#d99a7c', [0, face - 0.01, R + 0.004]);
  for (const s of [-1, 1]) {
    put(S(0.021, 10, 8), '#22202a', [s * 0.078, face + 0.04, R * 0.948], [0, 0, 0], [0.9, 1.25, 0.6]);
    put(S(0.03, 10, 8), who.cheek ?? '#e59a86', [s * 0.125, face - 0.03, R * 0.86], [0, s * 0.55, 0], [1, 0.7, 0.3]);
    if (who.glasses) put(new THREE.TorusGeometry(0.046, 0.007, 6, 22), who.glasses, [s * 0.078, face + 0.04, R * 0.97], [0, s * 0.3, 0]);
  }
  if (who.glasses) put(new THREE.BoxGeometry(0.066, 0.008, 0.008), who.glasses, [0, face + 0.045, R + 0.012]);
  put(bow(0.042, 0.008, 6, 16, Math.PI * 0.8), '#9c4a3e', [0, face - (who.moustache ? 0.105 : 0.06), R + 0.001], [0, 0, Math.PI * 1.1]);
  if (who.moustache) for (const s of [-1, 1]) put(S(0.04, 12, 8), who.moustache, [s * 0.034, face - 0.05, R + 0.004], [0, 0, s * -0.35], [1.25, 0.5, 0.5]);
  if (who.hair) {
    put(new THREE.SphereGeometry(R + 0.022, 28, 14, 0, Math.PI * 2, 0, 1.22), who.hair, [0, face + 0.02, -0.018], [-0.34, 0, 0]);
    if (who.hairStyle === 'beehive') { put(S(0.2, 20, 14), who.hair, [0, face + 0.27, -0.05], [0, 0, 0], [1, 1.05, 1]); put(S(0.13, 18, 12), who.hair, [0, face + 0.46, -0.06]); }
    if (who.hairStyle === 'bun') put(S(0.1, 16, 12), who.hair, [0, face + 0.27, -0.09]);
    if (who.hairStyle === 'bob') { // from ear to ear, round the back
      const w = R + 0.02, open = 1.12;
      put(new THREE.LatheGeometry([[R - 0.02, -0.135], [w, -0.135], [w + 0.017, -0.115], [w + 0.022, -0.07], [w + 0.014, 0.02], [w - 0.002, 0.12], [R - 0.02, 0.13]].map((p) => new THREE.Vector2(...p)), 26, open, Math.PI * 2 - open * 2), who.hair, [0, face, 0]);
      for (const s of [-1, 1]) put(new THREE.CapsuleGeometry(0.03, 0.19, 5, 12), who.hair, [s * Math.sin(open) * (R + 0.008), face - 0.005, Math.cos(open) * (R + 0.008)]);
    }
  }
  if (who.hat) {
    const top = face + 0.12;
    put(new THREE.CylinderGeometry(R - 0.01, R + 0.02, 0.17, 30), who.hat.color, [0, top + 0.1, -0.01]);
    put(new THREE.CylinderGeometry(R + 0.024, R + 0.024, 0.045, 30), who.hat.band ?? '#e8c04a', [0, top + 0.045, -0.01]);
    if (who.hat.kind === 'brim') put(new THREE.CylinderGeometry(R + 0.15, R + 0.16, 0.022, 34), who.hat.color, [0, top + 0.015, -0.01]);
    else put(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 24, 1, false, -H, Math.PI), who.hat.peak ?? '#20222e', [0, top + 0.02, R - 0.03], [0.16, 0, 0]);
  }
  for (const e of who.extra ?? []) put(...e);
  g.body = K.group([0, 0, 0], g); g.body.add(K.painted(P));
  const { hands, lift } = tinyHands(K, g.body, { skin, R: R + 0.018, shoulder: face - 0.24, high: face - 0.02 });
  g.hands = hands; g.lift = lift; for (const i of [0, 1]) lift(i, 0.1, 0.16, 0.3);
  // wave(t, on): a friendly wave with one hand, a slow breath the rest of the time
  g.wave = (t, on = false) => { g.body.position.y = Math.abs(Math.sin(t * 1.6)) * 0.008; g.body.rotation.z = Math.sin(t * 0.8) * 0.015; lift(1, on ? 1.9 : 0.1, on ? 0.7 + Math.sin(t * 9) * 0.35 : 0.16, on ? 0.6 : 0.3); };
  K.keep(g); K.deaf(g);
  return g;
}
