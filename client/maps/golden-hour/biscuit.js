// Biscuit: a large orange low-poly cat with opinions. Poses: asleep (curled up), playing
// (on his side, purring, belly puffing on every purr), sitting. He trots between spots.
import * as THREE from 'three';
import { flat } from '../kit.js';
import { TEMPO } from './data.js';

const ORANGE = '#f29a4a', CREAM = '#fff1d6', DARK = '#c46a2a', PINK = '#ff9fb6';

export function createBiscuit() {
  const group = new THREE.Group(); // origin on the ground under him, facing +z
  group.name = 'biscuit';
  const fur = flat(ORANGE), cream = flat(CREAM), dark = flat(DARK);
  const mesh = (geo, mat, pos, scale) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    if (pos) m.position.set(...pos);
    if (scale) m.scale.set(...scale);
    return m;
  };
  const body = new THREE.Group();
  group.add(body);
  const belly = mesh(new THREE.SphereGeometry(0.2, 10, 8), fur, [0, 0.16, 0], [1, 0.75, 1.35]);
  body.add(belly);
  body.add(mesh(new THREE.SphereGeometry(0.12, 8, 6), cream, [0, 0.14, 0.17], [1, 0.8, 0.8]));
  for (const s of [-1, 1]) body.add(mesh(new THREE.BoxGeometry(0.03, 0.02, 0.2), dark, [s * 0.13, 0.26, -0.02], [1, 1, 1])); // stripes
  const head = new THREE.Group();
  head.position.set(0, 0.27, 0.27);
  body.add(head);
  head.add(mesh(new THREE.SphereGeometry(0.12, 10, 8), fur, [0, 0, 0], [1.1, 0.95, 1]));
  head.add(mesh(new THREE.SphereGeometry(0.06, 8, 6), cream, [0, -0.04, 0.08], [1.2, 0.8, 0.8]));
  head.add(mesh(new THREE.SphereGeometry(0.014, 6, 4), flat(PINK), [0, -0.01, 0.125]));
  for (const s of [-1, 1]) {
    const ear = mesh(new THREE.ConeGeometry(0.045, 0.09, 4), fur, [s * 0.065, 0.1, 0]);
    ear.rotation.z = -s * 0.3;
    head.add(ear);
    const eye = mesh(new THREE.BoxGeometry(0.035, 0.008, 0.01), flat('#3b2a5c'), [s * 0.045, 0.02, 0.1]);
    head.add(eye);
  }
  const eyes = head.children.filter((m) => m.geometry.type === 'BoxGeometry');
  const legs = [];
  for (const [x, z] of [[-0.1, 0.16], [0.1, 0.16], [-0.1, -0.16], [0.1, -0.16]]) {
    const leg = mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.14, 6), fur, [x, 0.07, z]);
    body.add(leg);
    legs.push(leg);
  }
  const tail = new THREE.Group();
  tail.position.set(0, 0.17, -0.25);
  body.add(tail);
  let seg = tail;
  const tailSegs = [];
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Group();
    s.position.z = i ? -0.09 : 0;
    s.add(mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.1, 6), i === 3 ? dark : fur, [0, 0, -0.045], null));
    s.children[0].rotation.x = Math.PI / 2;
    seg.add(s);
    tailSegs.push(s);
    seg = s;
  }

  let pose = 'sleep';
  let from = null, to = null, walkT = 1;
  const POSES = {
    sleep: { bodyY: -0.08, rotZ: 0, headY: 0.18, headZ: 0.24, tilt: 0.5, legs: 0, tailCurl: 0.9, eyes: 0.2 },
    play: { bodyY: -0.04, rotZ: 1.2, headY: 0.27, headZ: 0.27, tilt: -0.2, legs: 1, tailCurl: 0.3, eyes: 0.2 },
    sit: { bodyY: 0.02, rotZ: 0, headY: 0.36, headZ: 0.22, tilt: -0.15, legs: 1, tailCurl: 0.5, eyes: 1 },
    walk: { bodyY: 0.04, rotZ: 0, headY: 0.29, headZ: 0.28, tilt: 0, legs: 1, tailCurl: 0.1, eyes: 1 },
  };
  let t = 0;

  return {
    group,
    get pose() { return pose; },
    // Put him somewhere straight away (spot: { position, yaw, pose })
    place(spot) {
      group.position.fromArray(spot.position);
      group.rotation.y = spot.yaw ?? 0;
      pose = spot.pose;
      from = to = null; walkT = 1;
    },
    // Trot over to a new spot
    walkTo(spot) {
      from = { position: group.position.clone(), yaw: group.rotation.y };
      to = spot;
      walkT = 0;
    },
    update(dt, purring) {
      t += dt;
      let p = POSES[pose];
      if (to) {
        walkT = Math.min(1, walkT + dt / 1.8);
        const k = walkT < 0.5 ? 2 * walkT * walkT : 1 - (-2 * walkT + 2) ** 2 / 2;
        const target = new THREE.Vector3().fromArray(to.position);
        group.position.lerpVectors(from.position, target, k);
        group.position.y += Math.sin(walkT * Math.PI) * 0.5 + Math.abs(Math.sin(walkT * Math.PI * 8)) * 0.04; // a hop and a trot
        const dir = target.clone().sub(from.position);
        group.rotation.y = walkT < 0.9 ? Math.atan2(dir.x, dir.z) : to.yaw ?? 0;
        p = POSES.walk;
        if (walkT >= 1) { pose = to.pose; group.rotation.y = to.yaw ?? 0; to = null; }
      }
      body.position.y = p.bodyY;
      body.rotation.z = p.rotZ;
      head.position.set(0, p.headY, p.headZ);
      head.rotation.x = p.tilt;
      for (const e of eyes) e.scale.y = p.eyes;
      legs.forEach((l, i) => { l.scale.y = p.legs ? 1 : 0.4; l.rotation.x = to ? Math.sin(t * 14 + i * Math.PI) * 0.5 : 0; });
      tailSegs.forEach((s, i) => { s.rotation.y = p.tailCurl * 0.6 + Math.sin(t * 1.3 + i * 0.6) * 0.15 * (i + 1) * (pose === 'sleep' ? 0.3 : 1); });
      // Breathing; while purring the belly puffs once per purr, in time with the sound
      const breathe = purring ? 0.06 * Math.max(0, Math.sin((t * TEMPO) / 60 * Math.PI * 2)) : 0.02 * Math.sin(t * 1.6);
      belly.scale.set(1 + breathe, 0.75 + breathe * 1.2, 1.35);
    },
  };
}
