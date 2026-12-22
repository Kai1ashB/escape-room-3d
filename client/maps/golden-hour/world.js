// Golden Hour's apartment, in meters (y up, -z north). The lounge is x -4..4, z -4..4 (3 m
// high); the booth is east of the studio glass, x 4..8.5, z -2.5..2.5; the loft is above
// the booth (floor 3.15, ceiling 4.45: crouch); the roof is on top (4.6), with the harbor,
// the sea and the lighthouse around it. Stairs go up from the booth (north wall) to the loft
// and from the loft (south side) to the roof hatch.
//
// buildWorld() makes the meshes and returns the ones the game changes, the interactables
// (userData.id says what they are) and anchors: where things sit in each place.
import * as THREE from 'three';
import { soft, flat, glow, solid, boxBetween, label, canvasTexture } from '../kit.js';
import { DISCS, PARTS, RECORDS, MUSIC_BOX } from './data.js';
import { discTexture, projectionTexture, polaroidTexture, viewTexture, skyTexture, sunTexture, pawTexture, neonTexture, VIEW } from './textures.js';

export const LOFT_FLOOR = 3.15;
export const LOFT_CEILING = 4.45;
export const ROOF = 4.6;
export const LIGHTHOUSE = [-59.8, 0, 23.9]; // bearing 250° from the apartment (see data.js)
// Kept clear of the walk from the top of the booth stairs to the roof steps (a crouched player needs 0.6 m)
export const BOX_SPOTS = [[4.5, -2.1], [5.15, -2.1], [4.45, -1.25], [4.45, -0.3], [8.15, -0.6], [5.75, 0.85], [8.15, 1.95], [4.45, 0.55], [5.6, -0.6]];

const COL = {
  loungeWall: '#a58fd1', loungeFloor: '#c98f74', ceiling: '#8f7bb8', boothWall: '#6f5a9c', boothFloor: '#4a3a6e',
  wood: '#b98a6a', woodDark: '#8a5f48', loft: '#c79a78', roof: '#7a6a9c', cream: '#f6e6ff', plum: '#3b2a5c',
};

export function buildWorld() {
  const root = new THREE.Group();
  root.name = 'golden-hour';
  const interactables = [];
  const m = {}; // meshes the game changes
  const anchors = {}; // place -> [x, y, z] where an item there sits

  const add = (obj, parent = root) => { parent.add(obj); return obj; };
  const box = (min, max, color, opts = {}) => add(boxBetween(min, max, typeof color === 'string' ? soft(color, opts.mat) : color, opts));
  const hidden = new THREE.MeshBasicMaterial({ visible: false });
  const wall = (min, max) => add(boxBetween(min, max, hidden, { shadow: false })); // invisible but solid
  const stop = (min, max) => { wall(min, max).raycast = () => {}; }; // solid, but never in the crosshair's way
  const use = (obj, id, extra = {}) => { obj.userData = { ...obj.userData, id, ...extra }; interactables.push(obj); return obj; };
  const sticky = (text, { w = 0.16, h = 0.16, size = 30, bg = '#fff27a' } = {}) => label(text, { width: w, height: h, size, bg });

  // ---------- Ground and outer shell ----------
  wall([-30, -1, -30], [30, 0, 30]); // the ground everything stands on
  // Lounge
  const floorTex = canvasTexture(256, 256, (c, w, h) => {
    c.fillStyle = COL.loungeFloor; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(80,40,60,0.25)'; for (let i = 0; i < 8; i++) c.fillRect(0, i * 32, w, 2);
    for (let i = 0; i < 3000; i++) { c.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '60,30,40'},0.05)`; c.fillRect(Math.random() * w, Math.random() * h, 2, 1); }
  });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(3, 3);
  const loungeFloor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), soft('#ffffff', { map: floorTex }));
  loungeFloor.rotation.x = -Math.PI / 2;
  loungeFloor.receiveShadow = true;
  add(loungeFloor);
  box([-4.2, 3.0, -4.2], [4.0, 3.21, 4.2], COL.ceiling); // stops at the glass wall and covers the walls' tops, so no two faces share a plane
  box([-4.3, 0, -4.3], [4.15, 3.2, -4], COL.loungeWall); // north
  box([-4.3, 0, 4], [4.15, 3.2, 4.3], COL.loungeWall); // south
  // West: the big window (a painted view) between a low wall and the ceiling
  box([-4.3, 0, -4], [-4, 0.6, 4], COL.loungeWall);
  box([-4.3, 2.75, -4], [-4, 3.0, 4], COL.loungeWall);
  box([-4.3, 0.6, -4], [-4, 2.75, -3.3], COL.loungeWall);
  box([-4.3, 0.6, 3.3], [-4, 2.75, 4], COL.loungeWall);
  box([-4.0, 0.6, -3.3], [-3.7, 0.68, 3.3], COL.cream); // the sill (Biscuit's sunny spot)
  for (const z of [-1.1, 1.1]) box([-4.02, 0.68, z - 0.03], [-3.98, 2.75, z + 0.03], COL.cream, { collider: false });
  wall([-4.3, 0.68, -3.3], [-4.0, 2.75, 3.3]); // you can't climb out
  const sky = skyTexture();
  m.skyMat = new THREE.MeshBasicMaterial({ map: sky, toneMapped: false });
  const view = viewTexture();
  m.viewTex = view;
  const W = 6.6, Hh = (W * VIEW.height) / VIEW.width; // 6.6 x 2.06
  const plane = (mat, x) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(W, Hh), mat); p.position.set(x, 0.68 + Hh / 2, 0); p.rotation.y = Math.PI / 2; return add(p); };
  m.windowSky = plane(m.skyMat, -4.12);
  m.sun = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: sunTexture(), transparent: true, toneMapped: false, depthWrite: false, color: new THREE.Color(1.6, 1.5, 1.3) }));
  m.sun.rotation.y = Math.PI / 2;
  m.sun.position.set(-4.1, 2, 0);
  m.sun.renderOrder = 1; // the window is layered: sky, sun, view, then the discs in front. A fixed
  add(m.sun);             // order, so the layers can't swap (and flicker) as you move
  m.windowView = plane(new THREE.MeshBasicMaterial({ map: view, transparent: true, toneMapped: false }), -4.08);
  m.windowView.userData.window = true;
  m.windowView.renderOrder = 2;
  use(m.windowView, 'window');
  m.windowY = { bottom: 0.68, height: Hh, horizon: 0.68 + Hh * (1 - VIEW.horizon / VIEW.height) };

  // East: the studio glass, with the booth door and the tape hatch
  box([4, 0, -4], [4.15, 3.2, -2.5], COL.loungeWall);
  box([4, 0, 2.5], [4.15, 3.2, 4], COL.loungeWall);
  box([4, 0, -2.5], [4.15, 1.12, 1.3], COL.loungeWall); // under the glass
  box([4, 2.6, -2.5], [4.15, 3.2, 2.5], COL.loungeWall); // over the glass and the door
  box([4, 0, 1.3], [4.15, 2.6, 1.5], COL.cream);
  box([4, 0, 2.4], [4.15, 2.6, 2.5], COL.cream);
  box([4, 2.2, 1.5], [4.15, 2.6, 2.4], COL.loungeWall);
  const glass = add(boxBetween([4.05, 1.12, -2.5], [4.1, 2.6, 1.3], new THREE.MeshStandardMaterial({ color: '#d6ecff', transparent: true, opacity: 0.14, roughness: 0.3, depthWrite: false }), { shadow: false }));
  glass.userData.glass = true;
  glass.renderOrder = 5; // drawn after everything else see-through, which is all behind it
  box([3.95, 1.1, -2.5], [4.2, 1.14, 1.3], COL.cream, { collider: false }); // glass frame
  // The tape hatch: a drawer through the wall under the glass
  box([3.82, 0.86, -0.85], [4.33, 0.9, -0.15], COL.plum);
  box([3.82, 1.095, -0.85], [4.33, 1.145, -0.15], COL.plum);
  m.hatchDrawer = new THREE.Group();
  m.hatchDrawer.position.set(4.07, 0.9, -0.5);
  add(m.hatchDrawer);
  m.hatchDrawer.add(solid(new THREE.BoxGeometry(0.44, 0.02, 0.6), soft('#d9cfe9'), [0, 0.01, 0]));
  for (const x of [-0.235, 0.235]) {
    const face = solid(new THREE.BoxGeometry(0.04, 0.2, 0.66), soft('#ffb067'), [x, 0.1, 0]);
    m.hatchDrawer.add(face);
  }
  m.hatchLoungeSide = use(boxBetween([3.8, 0.88, -0.84], [3.86, 1.12, -0.16], soft('#ffb067'), { collider: false }), 'hatch', { side: 'lounge' });
  add(m.hatchLoungeSide);
  m.hatchBoothSide = use(boxBetween([4.29, 0.88, -0.84], [4.35, 1.12, -0.16], soft('#ffb067'), { collider: false }), 'hatch', { side: 'booth' });
  add(m.hatchBoothSide);
  m.hatchLock = add(solid(new THREE.BoxGeometry(0.03, 0.12, 0.1), soft(COL.plum), [4.37, 1.0, -0.06]));
  m.hatchLockLight = add(new THREE.Mesh(new THREE.PlaneGeometry(0.04, 0.02), glow('#ff7eb6', 2)));
  m.hatchLockLight.position.set(4.39, 1.04, -0.06);
  m.hatchLockLight.rotation.y = Math.PI / 2;
  m.hatchLock.userData.lock = true;
  use(m.hatchLock, 'hatch', { side: 'booth' });
  anchors.hatch = [4.07, 0.96, -0.5];
  // The booth door (stuck until the drums play)
  m.doorPivot = new THREE.Group();
  m.doorPivot.position.set(4.075, 0, 2.4);
  add(m.doorPivot);
  m.door = solid(new THREE.BoxGeometry(0.1, 2.2, 0.9), soft('#ff8c6b'), [0, 1.1, -0.45]);
  m.door.userData.collider = true;
  m.doorPivot.add(m.door);
  for (const s of [-1, 1]) { // the knobs hang on the pivot, so the solid door is no thicker than its leaf
    const knob = solid(new THREE.SphereGeometry(0.05, 10, 8), soft('#ffe08a'), [s * 0.08, 1.1, -0.78]);
    knob.raycast = () => {};
    m.doorPivot.add(knob);
  }
  use(m.door, 'booth-door');

  // ---------- Lounge furniture ----------
  add(solid(new THREE.CylinderGeometry(1.5, 1.5, 0.02, 12), flat('#ffb3a7'), [0.2, 0.01, 0.4]));
  // Suncatcher discs hanging in the window
  m.discs = DISCS.map((d, i) => {
    const z = [-1.2, 0, 1.2][i];
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.5, 4), soft('#f6e6ff')), root).position.set(-3.82, 2.5, z);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.22, 32), new THREE.MeshBasicMaterial({ map: discTexture(d), transparent: true, side: THREE.DoubleSide, toneMapped: false, color: new THREE.Color(1.4, 1.4, 1.4) }));
    disc.position.set(-3.82, 2.0, z);
    disc.renderOrder = 3;
    disc.rotation.y = Math.PI / 2;
    add(disc);
    return use(disc, 'disc', { disc: i });
  });
  // Sofa (the brass key is under it)
  const sofa = soft('#ff8fae');
  box([-1.5, 0.3, 3.15], [1.5, 0.45, 3.95], sofa, { collider: false });
  box([-1.5, 0.45, 3.65], [1.5, 1.0, 3.95], sofa);
  box([-1.7, 0, 3.15], [-1.5, 0.7, 3.95], sofa);
  box([1.5, 0, 3.15], [1.7, 0.7, 3.95], sofa);
  for (const x of [-1.4, 1.4]) for (const z of [3.22, 3.88]) box([x - 0.04, 0, z - 0.04], [x + 0.04, 0.3, z + 0.04], COL.woodDark, { collider: false });
  wall([-1.5, 0, 3.15], [1.5, 0.45, 3.95]); // solid to walk into and onto, the gap underneath is only for looking
  for (const x of [-0.75, 0.75]) add(solid(new THREE.BoxGeometry(1.4, 0.12, 0.5), soft('#ffb3c8'), [x, 0.51, 3.4]));
  anchors['under-sofa'] = [-0.35, 0.03, 3.35];
  // Bookcase (the songbook is on top)
  box([-3.95, 0, -3.95], [-3.05, 2.0, -3.55], COL.wood);
  for (let s = 0; s < 4; s++) {
    let x = -3.9;
    while (x < -3.1) {
      const w = Math.min(0.04 + Math.random() * 0.05, -3.07 - x), hgt = 0.26 + Math.random() * 0.14;
      add(solid(new THREE.BoxGeometry(w, hgt, 0.26), soft(['#ff7eb6', '#7cf2d6', '#ffb067', '#c9a3ff', '#ffe08a'][Math.floor(Math.random() * 5)]), [x + w / 2, 0.08 + s * 0.48 + hgt / 2, -3.53]));
      x += w + 0.01;
    }
  }
  anchors['bookcase-top'] = [-3.5, 2.02, -3.75];
  // Front door (locked; flavor)
  box([-2.1, 0, -4.02], [-0.9, 2.2, -3.94], soft('#ffb067'), { collider: false });
  add(solid(new THREE.SphereGeometry(0.05, 10, 8), soft('#ffe08a'), [-1.0, 1.05, -3.9]));
  const doorNote = add(sticky('Finish the set first.', { w: 0.22, h: 0.16, size: 34 }));
  doorNote.position.set(-1.5, 1.5, -3.93);
  use(add(boxBetween([-2.1, 0, -4.0], [-0.9, 2.2, -3.92], hidden, { collider: false, shadow: false })), 'note', { note: 'front-door' });
  // Piano (KEYS tape inside)
  box([1.0, 0, -4.0], [2.4, 1.25, -3.45], COL.woodDark);
  box([1.05, 0.72, -3.45], [2.35, 0.78, -3.2], '#fdf6ea', { collider: false });
  stop([1.05, 0, -3.45], [2.35, 0.78, -3.24]);
  for (let k = 0; k < 22; k++) if (k % 7 !== 2 && k % 7 !== 6) box([1.1 + k * 0.058, 0.78, -3.45], [1.13 + k * 0.058, 0.81, -3.3], '#2a1d45', { collider: false });
  m.pianoLid = new THREE.Group();
  m.pianoLid.position.set(1.7, 1.25, -3.98);
  add(m.pianoLid);
  m.pianoLid.add(solid(new THREE.BoxGeometry(1.4, 0.04, 0.52), soft(COL.woodDark), [0, 0.02, 0.26]));
  use(boxBetween([1.0, 0.0, -3.45], [2.4, 1.0, -3.15], hidden, { collider: false, shadow: false }), 'piano');
  add(interactables.at(-1));
  anchors.piano = [1.7, 1.32, -3.72];
  // Wall clock over the piano (ticks every second)
  const clockFace = add(solid(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 24), soft('#fdf6ea'), [1.7, 2.3, -3.97]));
  clockFace.rotation.x = Math.PI / 2;
  m.clockHands = [0.15, 0.11, 0.18].map((len, i) => {
    const pivot = new THREE.Group();
    pivot.position.set(1.7, 2.3, -3.94 + i * 0.004);
    pivot.add(new THREE.Mesh(new THREE.BoxGeometry(i === 2 ? 0.008 : 0.02, len, 0.004), soft(i === 2 ? '#ff7eb6' : COL.plum)).translateY(len / 2));
    return add(pivot);
  });
  use(clockFace, 'clock');
  // Neon 4 7 2 1 on the south wall
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.6), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, color: new THREE.Color(2.2, 2.2, 2.2), map: neonTexture('4 7 2 1') }));
  neon.position.set(0, 2.2, 3.98);
  neon.rotation.y = Math.PI;
  add(neon);
  // Side table: answering machine and the hint phone
  box([1.9, 0, 3.1], [2.8, 0.6, 3.85], COL.wood);
  m.answering = add(solid(new THREE.BoxGeometry(0.26, 0.07, 0.18), soft('#2d1f4a'), [2.15, 0.64, 3.5]));
  m.answeringLight = add(new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), glow('#ff4d6d', 3)));
  m.answeringLight.position.set(2.08, 0.68, 3.42);
  use(m.answering, 'answering');
  const phone = add(new THREE.Group());
  phone.position.set(2.55, 0.6, 3.45);
  phone.add(solid(new THREE.BoxGeometry(0.22, 0.09, 0.2), soft('#ff7eb6'), [0, 0.045, 0]));
  phone.add(solid(new THREE.CylinderGeometry(0.06, 0.06, 0.01, 16), soft('#fdf6ea'), [0, 0.095, 0.02]));
  const handset = solid(new THREE.CapsuleGeometry(0.03, 0.16, 4, 8), soft('#ff7eb6'), [0, 0.13, -0.05]);
  handset.rotation.z = Math.PI / 2;
  phone.add(handset);
  use(phone, 'phone');
  // Record cabinet, record player and crate
  box([-3.95, 0, 2.9], [-3.1, 0.75, 3.95], COL.wood);
  const turntable = add(new THREE.Group());
  turntable.position.set(-3.5, 0.75, 3.4);
  turntable.add(solid(new THREE.BoxGeometry(0.5, 0.08, 0.4), soft('#fdf6ea'), [0, 0.04, 0]));
  turntable.add(solid(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 24), soft('#2d1f4a'), [0, 0.09, 0]));
  turntable.add(solid(new THREE.BoxGeometry(0.02, 0.02, 0.24), soft('#c9a3ff'), [0.18, 0.11, -0.02]));
  m.speedLabel = label('33', { width: 0.08, height: 0.05, size: 60, bg: '#2d1f4a', fg: '#7cf2d6' });
  m.speedLabel.rotation.x = -Math.PI / 2;
  m.speedLabel.position.set(-0.17, 0.083, 0.14);
  turntable.add(m.speedLabel);
  m.turntable = turntable;
  use(turntable, 'record-player');
  anchors['record-player'] = [-3.5, 0.86, 3.4];
  const crate = add(new THREE.Group());
  crate.position.set(-3.6, 0, 2.4);
  crate.add(solid(new THREE.BoxGeometry(0.55, 0.36, 0.6), soft('#ffb067', { flatShading: true }), [0, 0.18, 0]));
  m.crateRecords = RECORDS.map((r, i) => {
    const sleeve = solid(new THREE.BoxGeometry(0.33, 0.33, 0.012), soft(['#ff7eb6', '#7cf2d6', '#c9a3ff', '#ffe08a', '#6b8cff', '#ff8c6b'][i % 6]), [0, 0.38, -0.25 + i * 0.044]);
    crate.add(sleeve);
    return sleeve;
  });
  wall([-3.88, 0, 2.1], [-3.32, 0.4, 2.7]);
  use(crate, 'crate');
  const crateSign = add(sticky('Records', { w: 0.18, h: 0.08, size: 44 }));
  crateSign.position.set(-3.6, 0.3, 2.71);
  // The bass case, lying in the corner by the glass
  m.bassCase = add(new THREE.Group());
  m.bassCase.position.set(3.25, 0, -3.35);
  // a hard case with rounded corners: a body, a lid on hinges along the back, a handle and two latches
  const caseSlab = (h, color, inset = 0) => {
    const x = 0.5 - inset, z = 0.15 - inset, r = 0.09, s = new THREE.Shape();
    s.moveTo(-x + r, -z); s.lineTo(x - r, -z); s.absarc(x - r, -z + r, r, -Math.PI / 2, 0); s.lineTo(x, z - r); s.absarc(x - r, z - r, r, 0, Math.PI / 2);
    s.lineTo(-x + r, z); s.absarc(-x + r, z - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -z + r); s.absarc(-x + r, -z + r, r, Math.PI, Math.PI * 1.5);
    return solid(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 6 }), soft(color), null, [-Math.PI / 2, 0, 0]);
  };
  m.bassCase.add(caseSlab(0.34, '#c9a3ff'));
  const lining = caseSlab(0.01, '#5a3f86', 0.02); lining.position.y = 0.338; m.bassCase.add(lining);
  m.bassCaseLid = new THREE.Group(); m.bassCaseLid.position.set(0, 0.35, -0.15);
  const caseLid = caseSlab(0.07, '#b38bff'); caseLid.position.z = 0.15; m.bassCaseLid.add(caseLid);
  m.bassCase.add(m.bassCaseLid);
  m.bassCase.add(solid(new THREE.TorusGeometry(0.055, 0.012, 6, 14, Math.PI), soft(COL.plum), [0, 0.2, 0.152], [Math.PI / 2, 0, 0]));
  for (const x of [-0.3, 0.12]) m.bassCase.add(solid(new THREE.BoxGeometry(0.05, 0.06, 0.012), soft('#ffe08a'), [x, 0.31, 0.156]));
  const bassTag = label('■', { width: 0.08, height: 0.08, size: 60, bg: '#c9a3ff', fg: '#3b2a5c' });
  bassTag.position.set(0.3, 0.2, 0.154);
  m.bassCase.add(bassTag);
  wall([2.75, 0, -3.5], [3.75, 0.42, -3.2]);
  use(m.bassCase, 'bass-case');
  anchors['bass-case'] = [3.25, 0.37, -3.35];
  // A plant and a floor lamp
  add(solid(new THREE.CylinderGeometry(0.2, 0.16, 0.35, 8), flat('#f6e6ff'), [-3.5, 0.175, -2.6]));
  for (let i = 0; i < 6; i++) add(solid(new THREE.ConeGeometry(0.1, 0.7, 4), flat('#4fb38a'), [-3.5 + Math.sin(i) * 0.12, 0.65, -2.6 + Math.cos(i) * 0.12], [Math.sin(i) * 0.5, i, Math.cos(i) * 0.5]));
  stop([-3.72, 0, -2.82], [-3.28, 0.95, -2.38]);
  add(solid(new THREE.CylinderGeometry(0.02, 0.02, 1.6, 8), soft(COL.plum), [3.4, 0.8, 3.4]));
  add(solid(new THREE.CylinderGeometry(0.16, 0.18, 0.04, 18), soft(COL.plum), [3.4, 0.02, 3.4]));
  stop([3.22, 0, 3.22], [3.58, 1.78, 3.58]);
  add(new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.25, 20, 1, true), glow('#ffcf8a', 1.4))).position.set(3.4, 1.65, 3.4);
  // String lights along the lounge ceiling
  stringLights(root, [new THREE.Vector3(-3.9, 2.9, -3.9), new THREE.Vector3(3.9, 2.9, -3.9), new THREE.Vector3(3.9, 2.9, 3.9)]);

  // ---------- Booth ----------
  box([4.15, -0.01, -2.5], [8.5, 0, 2.5], COL.boothFloor, { collider: false });
  box([4.15, 0, -2.8], [8.8, 5.4, -2.5], COL.boothWall); // north (also the roof's parapet)
  box([4.15, 0, 2.5], [8.8, 5.4, 2.8], COL.boothWall); // south
  box([8.5, 0, -2.8], [8.8, 5.4, 2.8], COL.boothWall); // east
  box([3.85, 3.2, -2.8], [4.15, 5.4, 2.8], COL.boothWall); // west, above the lounge
  // Acoustic panels on the walls
  for (let i = 0; i < 5; i++) box([8.46, 0.6 + (i % 2) * 0.1, -2.3 + i * 0.95], [8.5, 0.95, -1.6 + i * 0.95], '#8f7bb8', { collider: false });
  // Booth ceiling = loft floor, with the stairwell cut out of it
  const loftFloor = soft(COL.loft);
  box([4.15, 3.0, -1.5], [8.5, LOFT_FLOOR, 2.5], loftFloor);
  box([4.15, 3.0, -2.5], [5.6, LOFT_FLOOR, -1.5], loftFloor);
  box([8.0, 3.0, -2.5], [8.5, LOFT_FLOOR, -1.5], loftFloor);
  m.trapdoor = box([5.6, 3.02, -2.495], [7.995, 3.13, -1.505], soft(COL.woodDark));
  m.trapdoorOpen = add(boxBetween([5.6, LOFT_FLOOR, -2.5], [5.66, LOFT_FLOOR + 1.0, -1.5], soft(COL.woodDark)));
  // Stairs up to the loft along the north wall: 9 steps of 0.35 m
  for (let i = 0; i < 9; i++) box([5.3 + i * 0.3, 0, -2.5], [5.6 + i * 0.3, 0.35 * (i + 1), -1.5], i % 2 ? '#9c7aa8' : '#a886b4');
  // The projection wall and the polaroid
  m.projectionTex = projectionTexture();
  m.projection = add(new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.25), new THREE.MeshBasicMaterial({ map: m.projectionTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })));
  m.projection.position.set(8.44, 1.75, -0.25);
  m.projection.rotation.y = -Math.PI / 2;
  const polaroid = add(new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.3), new THREE.MeshStandardMaterial({ map: polaroidTexture(), roughness: 0.8 })));
  polaroid.position.set(8.45, 1.55, -1.3);
  polaroid.rotation.y = -Math.PI / 2;
  use(polaroid, 'polaroid');
  // Mixing desk along the south wall, with the four-track deck, the faders and the cassette
  box([5.2, 0, 1.75], [7.8, 0.9, 2.5], '#5a4a7e');
  box([5.2, 0.9, 1.75], [7.8, 0.93, 2.5], '#2d1f4a', { collider: false });
  m.slots = PARTS.map((p, i) => {
    const x = 5.55 + i * 0.26;
    const slot = add(boxBetween([x - 0.11, 0.93, 1.85], [x + 0.11, 0.97, 2.2], soft('#1d1433'), { collider: false }));
    const tag = label(p.symbol, { width: 0.1, height: 0.06, size: 70, bg: p.color, fg: '#3b2a5c' });
    tag.rotation.x = -Math.PI / 2;
    tag.position.set(x, 0.972, 1.8);
    add(tag);
    anchors[`deck-${p.id}`] = [x, 1.0, 2.05];
    return use(slot, 'deck', { part: p.id });
  });
  const reels = add(new THREE.Group());
  for (const x of [5.75, 6.15]) { const r = solid(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 20), soft('#c9a3ff'), [x, 1.2, 2.42]); r.rotation.x = Math.PI / 2; reels.add(r); }
  reels.add(solid(new THREE.BoxGeometry(0.7, 0.4, 0.06), soft('#2d1f4a'), [5.95, 1.2, 2.47]));
  m.reels = reels.children.slice(0, 2);
  m.mixer = add(new THREE.Group());
  m.mixer.add(solid(new THREE.BoxGeometry(0.75, 0.04, 0.45), soft('#2d1f4a'), [6.95, 0.95, 2.05]));
  m.faderKnobs = PARTS.map((p, i) => {
    const x = 6.7 + i * 0.17;
    m.mixer.add(solid(new THREE.BoxGeometry(0.02, 0.01, 0.36), soft('#120c22'), [x, 0.975, 2.05]));
    const knob = solid(new THREE.BoxGeometry(0.06, 0.04, 0.03), soft(p.color), [x, 0.99, 2.05]);
    m.mixer.add(knob);
    return knob;
  });
  use(m.mixer, 'mixer');
  const mixNote = add(sticky('Mix it like the skyline', { w: 0.2, h: 0.12, size: 30 }));
  mixNote.rotation.x = -Math.PI / 2;
  mixNote.position.set(7.55, 0.935, 1.95);
  use(mixNote, 'note', { note: 'mix-note' });
  m.cassette = add(solid(new THREE.BoxGeometry(0.24, 0.08, 0.16), soft('#ffb067'), [7.6, 0.97, 2.3]));
  use(m.cassette, 'cassette');
  // ON AIR lamp over the desk (red from Act 2 on: the songbook filter)
  const onAir = add(new THREE.Group());
  onAir.position.set(6.4, 2.25, 2.45);
  onAir.add(solid(new THREE.BoxGeometry(0.5, 0.18, 0.08), soft('#2d1f4a')));
  m.onAirSign = label('ON AIR', { width: 0.44, height: 0.13, size: 80, bg: '#5a1f2f', fg: '#ff9a9a', font: 'Righteous' });
  m.onAirSign.position.z = -0.045;
  m.onAirSign.rotation.y = Math.PI;
  onAir.add(m.onAirSign);
  m.onAirLight = new THREE.SpotLight('#ff2a2a', 0, 4, 0.75, 0.6, 1);
  m.onAirLight.position.set(6.4, 2.15, 2.3);
  m.onAirLight.target.position.set(6.4, 0.9, 1.2);
  add(m.onAirLight);
  add(m.onAirLight.target);
  m.onAirLamp = onAir;
  anchors['on-air'] = [6.4, 2.1, 2.3];
  // Drum machine on a stand (the brass key opens its cover)
  box([4.95, 0, -1.25], [5.45, 0.85, -0.75], '#5a4a7e');
  const drum = add(new THREE.Group());
  drum.position.set(5.2, 0.85, -1.0);
  drum.add(solid(new THREE.BoxGeometry(0.6, 0.1, 0.42), soft('#ffb067'), [0, 0.05, 0]));
  m.tempoTex = canvasTexture(128, 48, (c, w, h, bpm = 120) => { c.fillStyle = '#1d1433'; c.fillRect(0, 0, w, h); c.fillStyle = '#7cf2d6'; c.font = '700 34px Quicksand, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(bpm), w / 2, h / 2); });
  const tempo = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.06), new THREE.MeshBasicMaterial({ map: m.tempoTex, toneMapped: false }));
  tempo.rotation.x = -Math.PI / 2;
  tempo.position.set(-0.12, 0.103, 0.05);
  drum.add(tempo);
  for (let i = 0; i < 8; i++) drum.add(solid(new THREE.BoxGeometry(0.05, 0.02, 0.05), soft(i % 4 ? '#fdf6ea' : '#ff7eb6'), [-0.2 + i * 0.058, 0.105, -0.12]));
  m.drumCover = new THREE.Group();
  m.drumCover.position.set(0, 0.1, -0.21);
  drum.add(m.drumCover);
  m.drumCover.add(solid(new THREE.BoxGeometry(0.62, 0.03, 0.44), new THREE.MeshStandardMaterial({ color: '#ffd0a0', transparent: true, opacity: 0.85 }), [0, 0.015, 0.22]));
  const keyhole = label('●', { width: 0.05, height: 0.05, size: 70, bg: '#ffb067', fg: '#3b2a5c' });
  keyhole.position.set(0.25, 0.05, 0.212);
  drum.add(keyhole);
  m.drum = drum;
  use(drum, 'drum-machine');
  const drumNote = add(sticky('Biscuit sets the tempo.', { w: 0.18, h: 0.14, size: 30 }));
  drumNote.position.set(5.2, 0.6, -0.745);
  use(drumNote, 'note', { note: 'drum-note' });
  anchors['drum-machine'] = [5.2, 1.0, -0.95];
  anchors['drum-cover'] = [5.45, 0.92, -0.78];
  // Speaker stack (the toy mouse is on top: stand on the stool to see it) and the stool
  box([7.8, 0, 0.9], [8.45, 1.75, 1.7], '#2d1f4a');
  for (const y of [0.45, 1.25]) { const cone = add(solid(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 20), soft('#5a4a7e'), [7.79, y, 1.3])); cone.rotation.z = Math.PI / 2; }
  for (const [a, b] of [[[7.8, 1.75, 0.9], [8.45, 1.83, 0.95]], [[7.8, 1.75, 1.65], [8.45, 1.83, 1.7]], [[7.8, 1.75, 0.9], [7.85, 1.83, 1.7]]]) box(a, b, '#2d1f4a', { collider: false });
  const speakerNote = add(sticky("Biscuit's mouse.", { w: 0.16, h: 0.12, size: 30 }));
  speakerNote.position.set(7.785, 0.85, 1.3);
  speakerNote.rotation.y = -Math.PI / 2;
  use(speakerNote, 'note', { note: 'speaker-note' });
  anchors.speakers = [8.12, 1.79, 1.3];
  box([7.2, 0, 1.0], [7.6, 0.5, 1.4], '#ffb067');
  // Booth lights
  stringLights(root, [new THREE.Vector3(4.3, 2.9, -2.4), new THREE.Vector3(8.4, 2.9, -2.4)]);

  // ---------- Loft ----------
  // Ceiling = roof, with the stair hut (over the top of the booth stairs) and the roof hatch cut out
  const roofMat = soft(COL.roof);
  box([4.15, LOFT_CEILING, -1.35], [8.5, ROOF, 1.5], roofMat);
  box([4.15, LOFT_CEILING, -1.5], [6.45, ROOF, -1.35], roofMat);
  box([4.15, LOFT_CEILING, -2.5], [6.45, ROOF, -1.5], roofMat);
  box([4.15, LOFT_CEILING, 1.5], [4.4, ROOF, 2.5], roofMat);
  box([7.1, LOFT_CEILING, 1.5], [8.5, ROOF, 2.5], roofMat); // the opening runs past the first step, so your head clears it
  // The stair hut starts over step 5, so your head clears its wall as you step up onto step 7
  box([6.45, LOFT_CEILING, -2.5], [6.6, 5.3, -1.5], COL.boothWall); // stair hut
  box([6.45, LOFT_CEILING, -1.5], [8.5, 5.3, -1.35], COL.boothWall);
  box([6.45, 5.3, -2.5], [8.5, 5.45, -1.35], roofMat);
  const mind = add(label('Low ceiling · crouch (C)', { width: 0.5, height: 0.1, size: 34, bg: '#ffe08a' }));
  mind.position.set(7.6, LOFT_CEILING - 0.08, -1.34);
  // Steps up to the roof hatch (south side, rising west)
  for (let i = 0; i < 5; i++) box([6.3 - 0.38 * (i + 1), LOFT_FLOOR, 1.5], [6.3 - 0.38 * i, LOFT_FLOOR + 0.29 * (i + 1), 2.5], i % 2 ? '#9c7aa8' : '#a886b4');
  // The roof hatch: heavy, springs shut; hold it (E) while someone goes up, then prop it
  m.roofLid = box([4.78, LOFT_CEILING, 1.5], [7.1, ROOF, 2.5], soft(COL.woodDark));
  m.roofLidOpen = add(boxBetween([4.78, ROOF, 2.42], [7.1, ROOF + 1.0, 2.5], soft(COL.woodDark), { collider: false }));
  m.roofHandle = add(solid(new THREE.TorusGeometry(0.07, 0.015, 6, 12), soft('#ffe08a'), [6.8, LOFT_CEILING - 0.08, 2.0]));
  m.roofHandle.rotation.x = Math.PI / 2;
  m.roofHandle.add(new THREE.Mesh(new THREE.CircleGeometry(0.09, 12), new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide }))); // fills the ring, so aiming at its middle still finds it
  use(m.roofHandle, 'roof-hatch');
  // June's desk with tomorrow's crossword
  box([7.6, LOFT_FLOOR, 0.2], [8.45, LOFT_FLOOR + 0.55, 1.2], COL.wood);
  const crossword = add(label('', { width: 0.36, height: 0.26, bg: '#fdf6ea' }));
  crossword.rotation.x = -Math.PI / 2;
  crossword.position.set(8.0, LOFT_FLOOR + 0.555, 0.7);
  drawCrosswordThumb(crossword.material.map);
  use(crossword, 'crossword');
  add(new THREE.PointLight('#ffcf8a', 1.4, 5)).position.set(7.4, 3.95, 0.3);
  // Moving boxes (one has the music box in it)
  m.boxes = BOX_SPOTS.map(([x, z], i) => {
    const g = add(new THREE.Group());
    g.position.set(x, LOFT_FLOOR, z);
    g.add(solid(new THREE.BoxGeometry(0.5, 0.45, 0.5), flat('#d9a66b'), [0, 0.225, 0]));
    const flaps = [-1, 1].map((s) => { const f = solid(new THREE.BoxGeometry(0.25, 0.01, 0.5), flat('#c99556'), [s * 0.125, 0.455, 0]); g.add(f); return f; });
    const tape = solid(new THREE.BoxGeometry(0.06, 0.005, 0.5), soft('#e8d9b0'), [0, 0.462, 0]);
    g.add(tape);
    wall([x - 0.25, LOFT_FLOOR, z - 0.25], [x + 0.25, LOFT_FLOOR + 0.45, z + 0.25]);
    use(g, 'box', { box: i });
    return { group: g, flaps, tape };
  });
  // The duet music box (inside box 7): two wind-up keys, one at each end
  const [mbx, mbz] = BOX_SPOTS[MUSIC_BOX];
  m.musicBox = add(new THREE.Group());
  m.musicBox.position.set(mbx, LOFT_FLOOR + 0.45, mbz);
  m.musicBox.add(solid(new THREE.BoxGeometry(0.26, 0.14, 1.1), soft('#ff9fb6'), [0, 0.07, 0]));
  m.musicBox.add(solid(new THREE.BoxGeometry(0.2, 0.02, 0.3), soft('#ffe08a'), [0, 0.15, 0]));
  m.duetKeys = [-1, 1].map((s, i) => {
    const key = new THREE.Group();
    key.position.set(0, 0.09, s * 0.6);
    key.add(solid(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 6), soft('#ffe08a'), [0, 0, s * 0.03]).rotateX(Math.PI / 2));
    key.add(solid(new THREE.BoxGeometry(0.1, 0.05, 0.015), soft('#ffe08a'), [0, 0, s * 0.075]));
    m.musicBox.add(key);
    return use(key, 'duet', { target: i ? 'duet-right' : 'duet-left' });
  });
  const boxLabel = label('Two hands', { width: 0.2, height: 0.08, size: 40, bg: '#fdf6ea' });
  boxLabel.position.set(0.131, 0.07, 0);
  boxLabel.rotation.y = Math.PI / 2;
  m.musicBox.add(boxLabel);
  use(boxLabel, 'note', { note: 'box-label' });
  anchors['music-box'] = [mbx, LOFT_FLOOR + 0.62, mbz + 0.2];
  // Biscuit's dusty paw prints, from the top of the stairs to that box
  const paw = new THREE.MeshBasicMaterial({ map: pawTexture(), transparent: true, depthWrite: false });
  m.pawPrints = add(new THREE.Group());
  const pawFrom = new THREE.Vector2(7.6, -1.2), pawTo = new THREE.Vector2(mbx + 0.4, mbz - 0.1);
  for (let i = 0; i < 12; i++) {
    const k = i / 11, p = pawFrom.clone().lerp(pawTo, k);
    const print = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.09), paw);
    print.rotation.x = -Math.PI / 2;
    print.rotation.z = Math.atan2(pawTo.x - pawFrom.x, pawTo.y - pawFrom.y) + Math.PI;
    print.position.set(p.x + (i % 2 ? 0.06 : -0.06), LOFT_FLOOR + 0.002, p.y);
    m.pawPrints.add(print);
  }
  add(new THREE.PointLight('#ffb38a', 1.2, 5)).position.set(5.4, 3.95, -0.4);

  // ---------- Roof ----------
  for (const [a, b] of [[[3.6, ROOF, -3.2], [9.2, 9, -2.8]], [[3.6, ROOF, 2.8], [9.2, 9, 3.2]], [[8.8, ROOF, -3.2], [9.2, 9, 3.2]], [[3.5, ROOF, -3.2], [3.85, 9, 3.2]]]) wall(a, b);
  // Transmitter (frequency dial, signal meter, BROADCAST)
  const tx = add(new THREE.Group());
  tx.position.set(5.0, ROOF, -1.0);
  tx.add(solid(new THREE.BoxGeometry(0.8, 1.0, 0.55), soft('#5a4a7e'), [0, 0.5, 0]));
  m.meterTex = canvasTexture(256, 96, (c, w, h, level = 0, freq = '00.00', onAir = false) => {
    c.fillStyle = '#1d1433'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#7cf2d6'; c.font = '700 40px Quicksand, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillText(freq, 12, 30);
    c.fillStyle = onAir ? '#ff4d6d' : '#5a4a7e'; c.beginPath(); c.arc(w - 26, 30, 12, 0, Math.PI * 2); c.fill();
    const g = c.createLinearGradient(12, 0, w - 12, 0);
    g.addColorStop(0, '#ff7eb6'); g.addColorStop(0.6, '#ffe08a'); g.addColorStop(1, '#7cf2d6');
    c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(12, 62, w - 24, 22);
    c.fillStyle = g; c.fillRect(12, 62, (w - 24) * level, 22);
  });
  const meter = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.19), new THREE.MeshBasicMaterial({ map: m.meterTex, toneMapped: false }));
  meter.position.set(0.404, 0.78, 0);
  meter.rotation.y = Math.PI / 2;
  tx.add(meter);
  tx.add(solid(new THREE.BoxGeometry(0.06, 0.16, 0.16), soft('#ff4d6d'), [0.41, 0.45, 0]));
  wall([4.6, ROOF, -1.28], [5.4, ROOF + 1.0, -0.72]);
  use(tx, 'transmitter');
  const txNote = add(sticky('Point the aerial at the light that keeps the ships safe.', { w: 0.26, h: 0.16, size: 26 }));
  txNote.position.set(5.405, ROOF + 0.3, -1.0);
  txNote.rotation.y = Math.PI / 2;
  use(txNote, 'note', { note: 'transmitter-note' });
  // Water tank in the middle (so the wheel can't see the meter)
  const tank = add(solid(new THREE.CylinderGeometry(0.75, 0.75, 1.5, 16), flat('#8fd0c0'), [6.6, ROOF + 0.95, 0.2]));
  for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) add(solid(new THREE.CylinderGeometry(0.04, 0.04, 0.2, 6), soft(COL.plum), [6.6 + x, ROOF + 0.1, 0.2 + z]));
  tank.add(solid(new THREE.ConeGeometry(0.8, 0.35, 16), flat('#7cc0b0'), [0, 0.92, 0]));
  wall([5.85, ROOF, -0.55], [7.35, ROOF + 2.0, 0.95]);
  // The antenna mast and its steering wheel
  m.antenna = add(new THREE.Group());
  m.antenna.position.set(8.1, ROOF, 1.6);
  m.antenna.add(solid(new THREE.CylinderGeometry(0.05, 0.06, 2.6, 8), soft('#d9cfe9'), [0, 1.3, 0]));
  m.aerial = new THREE.Group();
  m.aerial.position.y = 2.6;
  m.antenna.add(m.aerial);
  m.aerial.add(solid(new THREE.BoxGeometry(0.04, 0.04, 1.2), soft('#d9cfe9'), [0, 0, -0.4]));
  for (let i = 0; i < 5; i++) m.aerial.add(solid(new THREE.BoxGeometry(0.7 - i * 0.08, 0.02, 0.02), soft('#d9cfe9'), [0, 0, -0.9 + i * 0.25]));
  m.aerial.add(new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), glow('#ff4d6d', 3))).position.set(0, 0.06, -1.0);
  wall([7.95, ROOF, 1.45], [8.25, ROOF + 2.6, 1.75]);
  const wheel = add(new THREE.Group());
  wheel.position.set(8.1, ROOF, 0.55);
  wheel.add(solid(new THREE.CylinderGeometry(0.04, 0.04, 1.0, 6), soft(COL.plum), [0, 0.5, 0]));
  m.wheel = new THREE.Group();
  m.wheel.position.set(-0.06, 1.0, 0);
  m.wheel.rotation.z = Math.PI / 2;
  wheel.add(m.wheel);
  m.wheel.add(solid(new THREE.TorusGeometry(0.28, 0.025, 6, 20), soft('#ffb067')).rotateX(Math.PI / 2));
  for (let i = 0; i < 4; i++) m.wheel.add(solid(new THREE.BoxGeometry(0.62, 0.02, 0.02), soft('#ffb067')).rotateY((i * Math.PI) / 4));
  use(wheel, 'antenna-wheel');
  wall([7.9, ROOF, 0.4], [8.3, ROOF + 1.0, 0.7]);
  // Prop for the hatch: a brick by the hatch, up top
  m.brick = add(solid(new THREE.BoxGeometry(0.22, 0.1, 0.11), flat('#ff8c6b'), [7.4, ROOF + 0.05, 2.1]));
  use(m.brick, 'prop-brick');
  // Fairy lights round the parapet, deck chairs
  stringLights(root, [new THREE.Vector3(4.0, 5.6, -2.7), new THREE.Vector3(8.65, 5.6, -2.7), new THREE.Vector3(8.65, 5.6, 2.7), new THREE.Vector3(4.0, 5.6, 2.7)], '#ffd27a', (m.roofBulbs = []));
  for (const [x, z, c] of [[5.3, 0.6, '#ff7eb6'], [4.6, 0.9, '#7cf2d6']]) {
    const chair = add(new THREE.Group());
    chair.position.set(x, ROOF, z);
    // canvas slung between two wooden frames that cross at the seat
    const wood = soft('#e0b48a');
    chair.add(solid(new THREE.BoxGeometry(0.42, 0.03, 0.5), soft(c), [0, 0.29, -0.02], [0.12, 0, 0]));
    chair.add(solid(new THREE.BoxGeometry(0.42, 0.56, 0.03), soft(c), [0, 0.53, 0.29], [0.35, 0, 0]));
    for (const s of [-1, 1]) {
      chair.add(solid(new THREE.BoxGeometry(0.035, 0.98, 0.035), wood, [s * 0.235, 0.4, 0.2], [0.42, 0, 0]));
      chair.add(solid(new THREE.BoxGeometry(0.035, 0.62, 0.035), wood, [s * 0.235, 0.17, 0.03], [-1.08, 0, 0]));
    }
    for (const [y, z] of [[0.33, -0.25], [0.8, 0.385]]) chair.add(solid(new THREE.CylinderGeometry(0.018, 0.018, 0.47, 8), wood, [0, y, z], [0, 0, Math.PI / 2]));
    stop([x - 0.25, ROOF, z - 0.27], [x + 0.25, ROOF + 0.8, z + 0.4]);
  }
  anchors.roof = [5.6, ROOF, 0.9];

  // ---------- Outside: the harbor, the sea, the lighthouse, the sky ----------
  m.outside = buildOutside(root, m);

  return { root, interactables, m, anchors };
}

// A line of glowing bulbs through some points
function stringLights(root, points, color = '#ffd27a', bulbs) {
  const bulb = glow(color, 4);
  const wire = new THREE.LineBasicMaterial({ color: '#3b2a5c' });
  for (let s = 0; s < points.length - 1; s++) {
    const a = points[s], b = points[s + 1];
    const pts = [];
    for (let i = 0; i <= 30; i++) { const t = i / 30; const p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI * 3) ** 2 * 0.15; pts.push(p); }
    root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wire));
    for (let i = 2; i < 30; i += 3) {
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 4), bulb);
      sphere.position.copy(pts[i]);
      sphere.position.y -= 0.035;
      root.add(sphere);
      bulbs?.push(sphere);
    }
  }
}

// Little picture of the crossword for the desk
function drawCrosswordThumb(tex) {
  const c = tex.userData.canvas.getContext('2d');
  const { width: w, height: h } = tex.userData.canvas;
  c.fillStyle = '#fdf6ea'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#3b2a5c'; c.font = '700 30px Quicksand, sans-serif'; c.textAlign = 'left';
  c.fillText('The Amberly Gazette', 20, 40);
  for (let r = 0; r < 5; r++) for (let k = 0; k < 5; k++) {
    c.strokeStyle = '#3b2a5c'; c.lineWidth = 3;
    c.strokeRect(30 + k * 40, 70 + r * 40, 40, 40);
  }
  for (let i = 0; i < 7; i++) c.fillRect(260, 80 + i * 26, 210 - (i % 3) * 30, 8);
  tex.needsUpdate = true;
}

// Sky dome, sea, town, the lighthouse and a sun that follows the clock
function buildOutside(root, m) {
  const out = new THREE.Group();
  out.name = 'outside';
  root.add(out);
  const skyTex = canvasTexture(16, 256, (c, w, h, night = 0) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    const mix = (a, b) => { const ca = new THREE.Color(a), cb = new THREE.Color(b); return '#' + ca.lerp(cb, night).getHexString(); };
    g.addColorStop(0, mix('#4a3590', '#0c0a24')); g.addColorStop(0.35, mix('#8f63c0', '#1d1640'));
    g.addColorStop(0.47, mix('#ff7eb6', '#3b2a5c')); g.addColorStop(0.5, mix('#ffb067', '#5b3f9e'));
    g.addColorStop(0.52, mix('#ff9a7a', '#2a1d45')); g.addColorStop(1, mix('#3b2a5c', '#0c0a24'));
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  });
  m.domeTex = skyTex;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(170, 24, 16), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, toneMapped: false, fog: false }));
  dome.position.set(6, 0, 0);
  out.add(dome);
  // Stars (shown at the end)
  const starGeo = new THREE.BufferGeometry();
  const pts = [];
  for (let i = 0; i < 300; i++) { const a = Math.random() * Math.PI * 2, e = 0.1 + Math.random() * 1.2; pts.push(6 + Math.cos(a) * Math.cos(e) * 160, Math.sin(e) * 160, Math.sin(a) * Math.cos(e) * 160); }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  m.stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#fff6e0', size: 1.2, transparent: true, opacity: 0, fog: false }));
  out.add(m.stars);
  // The sea to the west, land to the east
  const sea = new THREE.Mesh(new THREE.CircleGeometry(165, 32), new THREE.MeshStandardMaterial({ color: '#ff9a8a', roughness: 0.4, metalness: 0.1 }));
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(6, -1.5, 0);
  out.add(sea);
  m.seaMat = sea.material;
  const land = new THREE.Mesh(new THREE.PlaneGeometry(120, 220), soft('#5b4a80'));
  land.rotation.x = -Math.PI / 2;
  land.position.set(40, -1.0, 0);
  out.add(land);
  // The town: blocks of flats round the apartment (not over the sea)
  const town = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), soft('#5b4a80', { flatShading: true }), 140);
  const lit = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), glow('#ffd98a', 1.6), 140);
  const mat = new THREE.Matrix4();
  let n = 0;
  let seed = 3;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  while (n < 140) {
    const x = -14 + rnd() * 70, z = -70 + rnd() * 140;
    if (Math.abs(z) < 7 && x > -6 && x < 12) continue; // the apartment itself
    if (x < -8 && Math.abs(z) < 25) continue; // the harbor mouth
    const w = 3 + rnd() * 4, d = 3 + rnd() * 4, h = 3 + rnd() * (x < 0 ? 6 : 16);
    mat.compose(new THREE.Vector3(x, h / 2 - 1, z), new THREE.Quaternion(), new THREE.Vector3(w, h, d));
    town.setMatrixAt(n, mat);
    mat.compose(new THREE.Vector3(x - w / 2 - 0.02, h * 0.6 - 1, z), new THREE.Quaternion(), new THREE.Vector3(0.05, h * 0.5, d * 0.6));
    lit.setMatrixAt(n, mat);
    n++;
  }
  town.castShadow = false;
  out.add(town);
  lit.visible = false;
  out.add(lit);
  m.townLights = lit;
  // The lighthouse on its rock
  const lh = new THREE.Group();
  lh.position.fromArray(LIGHTHOUSE);
  lh.add(solid(new THREE.CylinderGeometry(4, 5, 2, 10), flat('#4a2f6e'), [0, -0.5, 0]));
  lh.add(solid(new THREE.CylinderGeometry(0.9, 1.3, 12, 12), soft('#fdf3e7'), [0, 6, 0]));
  for (const y of [3, 7]) lh.add(solid(new THREE.CylinderGeometry(1.15 - y * 0.03, 1.2 - y * 0.03, 1.4, 12), soft('#ff7eb6'), [0, y, 0]));
  m.beacon = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8), glow('#fff1b8', 4));
  m.beacon.position.y = 12.8;
  lh.add(m.beacon);
  out.add(lh);
  // The sun (a glowing disc to the west); main sun light comes from the same side
  m.sky = { sun: new THREE.Mesh(new THREE.CircleGeometry(7, 32), new THREE.MeshBasicMaterial({ map: sunTexture(), transparent: true, toneMapped: false, fog: false, depthWrite: false, color: new THREE.Color(1.8, 1.6, 1.4) })) };
  m.sky.sun.scale.setScalar(3);
  m.sky.sun.position.set(6 - 148, 22, -8); // moved with the clock by the map (client.js)
  m.sky.sun.lookAt(6, 4, 0);
  out.add(m.sky.sun);
  return out;
}
