import * as THREE from 'three';
import { ROOM, LAYOUT } from '../shared.js';
import { kit } from './kit.js';

// Old Growth: a redwood wilderness on the morning after rain. Trunks wider than a room, sword
// ferns, moss on everything, pale mist between the trees and one lit canvas tent. The door is in
// a hollow redwood, and every sign is brown wood with routed yellow letters.
const MIST = '#c3d4cc', BARK = '#8d5038', FERN = '#4f8a3f', MOSS = '#7f9c3a', SIGN = '#5b3a22', CREAM = '#f4dd9a', AMBER = '#f0a33c';
export const FOREST_PLAYERS = ['#d9542b', '#e8b23a', '#2f7f93'];

export function buildForest(ctx) {
  const { scene } = ctx, k = kit(ctx, { exposure: 1.02, env: 0.3 }), R = Math.random;
  const between = (a, b) => a + R() * (b - a);
  scene.background = k.tex(16, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#dfe9dc'); g.addColorStop(0.5, MIST); g.addColorStop(1, '#9fb8ae'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  scene.fog = new THREE.Fog(MIST, 7, 34);
  scene.add(new THREE.HemisphereLight('#e4f1ea', '#5d5a3a', 1.35)); k.sun('#ffe6b8', 3.4, [5.5, 9, 3.5]);

  // materials
  const barkMap = (rx, ry) => k.tex(512, 1024, (c, w, h) => {
    c.fillStyle = BARK; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const x = R() * w, y = R() * h, l = 140 + R() * 420, b = 3 + R() * 11; c.strokeStyle = ['rgba(58,28,20,0.5)', 'rgba(196,122,84,0.38)', 'rgba(120,62,42,0.5)'][i % 3]; c.lineWidth = b; for (const dy of [0, -h]) { c.beginPath(); c.moveTo(x, y + dy); c.bezierCurveTo(x + between(-14, 14), y + dy + l * 0.3, x + between(-14, 14), y + dy + l * 0.7, x + between(-8, 8), y + dy + l); c.stroke(); } }
  }, rx, ry);
  const bark = (rx = 3, ry = 2) => { const map = barkMap(rx, ry); return k.std('#fff', { map, bumpMap: map, bumpScale: 3, roughness: 0.95 }); };
  const barks = [bark(4, 1.5), bark(3, 2)];
  const moss = k.std(MOSS, { roughness: 1 }), wood = k.std('#8a5c38', { roughness: 0.85 }), sign = k.std(SIGN, { roughness: 0.8 }), steel = k.std('#5b6a68', { metalness: 0.6, roughness: 0.4 }), brass = k.std('#e0b04a', { metalness: 0.9, roughness: 0.3 }), stone = k.std('#74807c', { roughness: 0.75, flatShading: true });

  // the forest floor: needles, moss and a beaten path to the door
  const ground = k.tex(1024, 1024, (c, w, h) => {
    c.fillStyle = '#5b4a30'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 520; i++) { const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, i % 3 ? 'rgba(112,140,58,0.5)' : 'rgba(74,104,46,0.55)'); g.addColorStop(1, 'rgba(90,120,50,0)'); c.save(); c.translate(R() * w, R() * h); c.scale(24 + R() * 74, 18 + R() * 50); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); }
    const p = c.createLinearGradient(330, 0, 700, 0); p.addColorStop(0, 'rgba(158,112,68,0)'); p.addColorStop(0.35, 'rgba(158,112,68,0.85)'); p.addColorStop(0.65, 'rgba(158,112,68,0.85)'); p.addColorStop(1, 'rgba(158,112,68,0)'); c.fillStyle = p; c.fillRect(330, 0, 370, h);
    for (let i = 0; i < 4200; i++) { c.strokeStyle = ['rgba(186,112,58,0.5)', 'rgba(52,38,22,0.5)', 'rgba(214,170,96,0.4)'][i % 3]; c.lineWidth = 2; const x = R() * w, y = R() * h, a = R() * 7; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 13, y + Math.sin(a) * 13); c.stroke(); }
  });
  k.floor(k.std('#fff', { map: ground, roughness: 1 }));
  const far = k.add(new THREE.CircleGeometry(60, 48), k.std('#5f7339', { roughness: 1 }), [0, -0.03, 0]); far.rotation.x = -Math.PI / 2;

  // a redwood: fluted, flared at the root, and gone into the mist before it ends
  const redwood = (x, z, r, m = barks[0], h = 26) => {
    const g = new THREE.CylinderGeometry(r * 0.72, r, h, 56, 40), p = g.attributes.position, flutes = 7 + Math.floor(R() * 4), turn = R() * 7;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) + h / 2, a = Math.atan2(p.getZ(i), p.getX(i)), flare = 1 + 0.42 * Math.exp(-y / 0.75) * (0.55 + 0.45 * Math.cos(a * flutes + turn)) + 0.03 * Math.cos(a * flutes + turn); p.setX(i, p.getX(i) * flare); p.setZ(i, p.getZ(i) * flare); }
    g.computeVertexNormals(); return k.add(g, m, [x, h / 2 - 0.05, z]);
  };
  const hall = redwood(0, -ROOM - 3.08, 2.55, barks[0]); hall.rotation.y = 0.4; // the hollow one
  for (const [x, w] of [[-1.35, 0.62], [1.5, 0.7]]) { const root = k.add(new THREE.DodecahedronGeometry(w, 1), stone, [x, 0.02, -ROOM + 0.02]); root.scale.set(0.75, 0.75, 1.1); const cap = k.ball(w * 1.01, moss, [x, 0.05, -ROOM - 0.02]); cap.scale.set(0.62, 0.74, 0.95); }
  redwood(-5.9, -1.3, 1.35, barks[1]); redwood(6.9, -1.9, 1.5); redwood(-5.8, -8.2, 1.2); redwood(5.6, -9.2, 1.35, barks[1]); redwood(-7.4, 4.6, 1.5); redwood(7.2, 4.2, 1.3, barks[1]); redwood(0.5, 9, 1.7); redwood(-10.5, -13, 1.6); redwood(10.8, -14, 1.7); redwood(-3.8, -16, 1.3); redwood(3.4, -18, 1.5); redwood(-13, -5, 1.6); redwood(13.5, -6, 1.5); redwood(-17, -18, 1.8); redwood(17, -20, 1.8);

  // sword ferns, all one drawing call per shape
  const frond = () => { const s = new THREE.Shape(); s.moveTo(0, 0); const n = 13, side = (d) => { const out = []; for (let i = 0; i < n; i++) { const t = i / n, wide = 0.115 * Math.sin(Math.PI * Math.min(1, 0.22 + t * 0.78)) + 0.006; out.push([d * 0.008, t], [d * wide, t + 0.055], [d * 0.008, t + 0.05]); } return out; }; const a = side(1), b = side(-1).reverse(); for (const [x, y] of a) s.lineTo(x, y); s.lineTo(0, 1.02); for (const [x, y] of b) s.lineTo(x, y); const g = new THREE.ShapeGeometry(s), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i); p.setXYZ(i, p.getX(i), Math.sin(t * 1.9) * 0.55, t * 0.86); } g.computeVertexNormals(); return g; };
  const spots = []; const ferns = (x, z, s) => { const n = 9; for (let i = 0; i < n; i++) spots.push([x, z, (i / n) * Math.PI * 2 + R() * 0.4, s * between(0.8, 1.15), between(-0.12, 0.2)]); };
  for (const [x, z, s] of [[-2.2, -3.5, 0.95], [2.35, -3.55, 0.85], [-3.5, -2.9, 1.1], [3.75, -3.2, 1], [-3.7, 0.2, 0.9], [-3.8, 3, 1.1], [3.9, 0.9, 0.8], [3.55, -0.1, 0.55], [-1.75, -4.2, 0.7]]) ferns(x, z, s);
  for (let i = 0; i < 80; i++) { const a = R() * 7, d = between(5.2, 17); ferns(Math.cos(a) * d, Math.sin(a) * d - 1, between(0.7, 1.5)); }
  const fernMesh = new THREE.InstancedMesh(frond(), k.std(FERN, { roughness: 0.75, side: THREE.DoubleSide }), spots.length), o = new THREE.Object3D(); o.rotation.order = 'YXZ';
  spots.forEach(([x, z, ry, s, tilt], i) => { o.position.set(x, 0.02, z); o.rotation.set(tilt, ry, 0); o.scale.setScalar(s); o.updateMatrix(); fernMesh.setMatrixAt(i, o.matrix); fernMesh.setColorAt(i, new THREE.Color('#ffffff').offsetHSL(0, 0, -R() * 0.32)); });
  fernMesh.castShadow = fernMesh.receiveShadow = true; fernMesh.frustumCulled = false; scene.add(fernMesh);
  const fir = k.std('#3d6650', { roughness: 1, flatShading: true }); for (const [x, z, s] of [[-8.6, -4, 1.2], [8.9, -5.6, 1.5], [-2.9, -11, 1.3], [8, -11, 1.2], [-9, -10, 1.6], [2.8, -12.5, 1]]) for (let i = 0; i < 5; i++) { const t = k.add(new THREE.ConeGeometry((1.35 - i * 0.22) * s, 1.15 * s, 11), fir, [x, (0.9 + i * 0.72) * s, z]); t.rotation.y = i; }

  // the creek, its stones, and a mossy log with mushrooms
  const bank = [[11, -8], [6.4, -4.6], [5.0, -1.9], [4.75, 0.6], [3.9, 2.8], [2.9, 5.4]].map(([x, z]) => new THREE.Vector3(x, 0, z)), curve = new THREE.CatmullRomCurve3(bank);
  const ribbon = (half, y, m) => { const pts = curve.getPoints(50), v = [], uv = [], id = []; pts.forEach((p, i) => { const t = curve.getTangent(i / 50), nx = -t.z, nz = t.x, w = half * (1 + 0.16 * Math.sin(i * 0.9)); v.push(p.x + nx * w, y, p.z + nz * w, p.x - nx * w, y, p.z - nz * w); uv.push(0, i / 5, 1, i / 5); if (i) id.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals(); const q = k.add(g, m); q.castShadow = false; m.side = THREE.DoubleSide; return q; };
  ribbon(0.82, 0.012, k.std('#4c4635', { roughness: 0.6 }));
  const ripples = k.tex(256, 256, (c, w, h) => { c.fillStyle = '#6fa39d'; c.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { c.strokeStyle = i % 2 ? 'rgba(238,250,244,0.55)' : 'rgba(40,86,86,0.4)'; c.lineWidth = 2 + R() * 3; const x = R() * w, y = R() * h, l = 30 + R() * 70; for (const d of [0, -h]) { c.beginPath(); c.moveTo(x, y + d); c.quadraticCurveTo(x + 9, y + l / 2 + d, x, y + l + d); c.stroke(); } } });
  ribbon(0.6, 0.026, k.std('#fff', { map: ripples, roughness: 0.12, metalness: 0.1 }));
  const rock = (x, z, s, m = stone) => { const q = k.add(new THREE.DodecahedronGeometry(s, 1), m, [x, s * 0.3, z]); q.scale.set(1.25, 0.62, 1); q.rotation.y = R() * 6; return q; };
  for (let i = 0; i < 24; i++) { const t = between(0.12, 0.98), p = curve.getPoint(t), n = curve.getTangent(t), d = (i % 2 ? 1 : -1) * between(0.72, 0.95); rock(p.x - n.z * d, p.z + n.x * d, between(0.1, 0.27)); }
  const log = k.cyl(0.36, 0.42, 3.6, barks[1], [3.7, 0.36, -5.2]); log.rotation.set(0, 0.35, Math.PI / 2); const coat = k.cyl(0.385, 0.445, 2.9, moss, [3.7, 0.375, -5.2], scene, 24); coat.rotation.set(0, 0.35, Math.PI / 2); coat.scale.set(1, 1, 0.8);
  const shroom = (x, z, s, c = '#d9542b') => { k.turned([[0.028, 0], [0.02, 0.13], [0, 0.13]], k.std('#f3e6c9'), [x, 0, z]).scale.setScalar(s); const cap = k.turned([[0.012, 0.115], [0.095, 0.125], [0.085, 0.165], [0.045, 0.2], [0, 0.212]], k.std(c, { roughness: 0.45 }), [x, 0, z]); cap.scale.setScalar(s); };
  for (const [x, z, s, c] of [[-1.35, -3.45, 1], [-1.55, -3.3, 0.7], [-1.2, -3.25, 0.55], [2.15, -1.5, 0.9, '#e8b23a'], [2.32, -1.38, 0.6, '#e8b23a'], [-3.1, 0.75, 1.1], [-2.9, 0.62, 0.7]]) shroom(x, z, s, c);

  // a canvas tent, lit from inside
  const tent = new THREE.Group(), cloth = k.std('#dc9234', { roughness: 0.9, side: THREE.DoubleSide, emissive: AMBER, emissiveIntensity: 0.3 });
  for (const s of [-1, 1]) { const q = k.plane(2.7, 2.15, cloth, [s * 0.74, 0.83, 0], s * Math.PI / 2, tent); q.rotation.order = 'YXZ'; q.rotation.x = -0.72; }
  const flap = new THREE.Shape(); flap.moveTo(-1.42, 0); flap.lineTo(0, 1.64); flap.lineTo(1.42, 0); flap.lineTo(0.62, 0); flap.lineTo(0, 1.42); flap.lineTo(-0.62, 0); k.add(new THREE.ShapeGeometry(flap), cloth, [0, 0, 1.32], tent); const back = new THREE.Shape(); back.moveTo(-1.42, 0); back.lineTo(0, 1.64); back.lineTo(1.42, 0); k.add(new THREE.ShapeGeometry(back), cloth, [0, 0, -1.3], tent);
  k.cyl(0.03, 0.03, 3.1, wood, [0, 1.66, 0], tent).rotation.x = Math.PI / 2; k.ball(0.09, k.lit('#ffd98a', 1.5), [0, 1.0, 0.5], tent); tent.position.set(-3.75, 0, -4.7); tent.rotation.y = 0.42; tent.scale.setScalar(0.92); scene.add(tent); k.lamp('#ffb55a', 5, [-3.2, 0.9, -3.0], 4);

  // the door in the tree, with its lintel, lantern and keypad
  k.box([1.62, 2.46, 0.2], sign, [0, 1.2, -ROOM - 0.04]); k.place('door', k.std('#fff', { roughness: 0.8, map: k.tex(256, 512, (c, w, h) => { for (let i = 0; i < 5; i++) { c.fillStyle = ['#3f7a73', '#38716b', '#457f77', '#3b746d', '#417b74'][i]; c.fillRect(i * w / 5, 0, w / 5, h); c.fillStyle = 'rgba(14,34,34,0.6)'; c.fillRect(i * w / 5, 0, 4, h); } }) }));
  for (const y of [0.55, 1.7]) k.box([1.16, 0.09, 0.03], steel, [0, y, -ROOM + 0.13]); k.ball(0.055, brass, [-0.46, 1.08, -ROOM + 0.17]);
  const board = (w, h, lines, pos, ry = 0) => { const g = new THREE.Group(); k.add(new THREE.BoxGeometry(w, h, 0.07), sign, [0, 0, 0], g); k.plane(w - 0.02, h - 0.02, k.std('#fff', { roughness: 0.75, map: k.tex(1024, Math.round(1024 * h / w), (c, W, HH) => { c.fillStyle = SIGN; c.fillRect(0, 0, W, HH); for (let i = 0; i < 60; i++) { c.fillStyle = i % 2 ? 'rgba(30,16,8,0.2)' : 'rgba(170,112,66,0.16)'; c.fillRect(R() * W - 200, R() * HH, 200 + R() * 500, 2 + R() * 4); } c.strokeStyle = CREAM; c.lineWidth = 9; c.beginPath(); c.roundRect(20, 20, W - 40, HH - 40, 34); c.stroke(); for (const [s, y, size] of lines) { k.text(c, s, W / 2 + 3, HH * y + 5, `800 ${size}px "National Park"`, 'rgba(20,10,4,0.6)'); k.text(c, s, W / 2, HH * y, `800 ${size}px "National Park"`, CREAM); } }) }), [0, 0, 0.037], 0, g); g.position.set(...pos); g.rotation.y = ry; scene.add(g); return g; };
  board(1.9, 0.42, [['OLD GROWTH', 0.53, 150]], [0, 2.62, -ROOM + 0.16]);
  k.place('keypad', steel); k.box([0.36, 0.46, 0.4], sign, [1.0, 1.3, -ROOM - 0.18]); for (let i = 0; i < 9; i++) { const b = k.cyl(0.03, 0.03, 0.02, k.std(CREAM), [0.91 + (i % 3) * 0.09, 1.21 + Math.floor(i / 3) * 0.09, -ROOM + 0.1]); b.rotation.x = Math.PI / 2; }
  k.cyl(0.075, 0.09, 0.2, k.lit('#ffd98a', 1.4), [-1.02, 1.72, -ROOM + 0.25]); for (const y of [1.6, 1.85]) k.cyl(0.1, 0.1, 0.04, steel, [-1.02, y, -ROOM + 0.25]); k.box([0.05, 0.05, 0.4], sign, [-1.02, 1.93, -ROOM + 0.1]); k.lamp('#ffc573', 4, [-1.0, 1.7, -ROOM + 0.6], 3.5);

  // the clue: a trail sign on two posts, moss along the top
  for (const z of [-1.68, -0.32]) { k.cyl(0.075, 0.085, 2.2, wood, [ROOM + 0.05, 1.1, z]); k.ball(0.09, moss, [ROOM + 0.05, 2.2, z]).scale.y = 0.5; }
  k.box([0.07, 0.8, 1.6], sign, [ROOM - 0.06, 1.7, -1]); k.plane(1.56, 0.78, k.std('#fff', { roughness: 0.75, map: k.tex(1024, 512, (c, w, h) => { c.fillStyle = SIGN; c.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { c.fillStyle = i % 2 ? 'rgba(30,16,8,0.22)' : 'rgba(170,112,66,0.16)'; c.fillRect(R() * w - 200, R() * h, 200 + R() * 500, 2 + R() * 4); } c.strokeStyle = CREAM; c.lineWidth = 8; c.beginPath(); c.roundRect(18, 18, w - 36, h - 36, 34); c.stroke(); k.text(c, 'BIG TREE LOOP', w / 2, 104, '800 84px "National Park"', CREAM); k.text(c, k.CLUE, w / 2, 262, '800 178px "National Park"', CREAM); k.text(c, 'PLEASE YIELD TO SLUGS', w / 2, 422, '700 60px "National Park"', CREAM); }) }), [ROOM - 0.1, 1.7, -1], -Math.PI / 2);

  // a split-log table, a bracket fungus for a shelf, and two bear boxes
  k.box([1.75, 0.14, 0.82], wood, [-2.5, 0.73, 1.5]); for (const s of [-1, 1]) k.cyl(0.24, 0.27, 0.66, barks[1], [-2.5 + s * 0.55, 0.33, 1.5]);
  k.cyl(0.075, 0.06, 0.13, k.std('#2f7f93', { roughness: 0.3, metalness: 0.2 }), [-3.1, 0.87, 1.3]); const chart = k.plane(0.62, 0.42, k.std('#fff', { map: k.tex(512, 340, (c, w, h) => { c.fillStyle = '#e9efd9'; c.fillRect(0, 0, w, h); for (let i = 1; i < 9; i++) { c.strokeStyle = i % 4 ? '#b6936a' : '#8d5c36'; c.lineWidth = i % 4 ? 2 : 4; c.beginPath(); c.ellipse(210, 170, i * 27, i * 18, 0.35, 0, 7); c.stroke(); } c.strokeStyle = '#4c93a8'; c.lineWidth = 9; c.beginPath(); c.moveTo(440, 0); c.bezierCurveTo(350, 120, 480, 220, 400, 340); c.stroke(); }) }), [-1.95, 0.81, 1.5]); chart.rotation.set(-Math.PI / 2, 0, 0.2);
  const shelf = k.cyl(0.62, 0.42, 0.1, k.std('#e2b98a', { roughness: 0.8 }), [-ROOM - 0.35, 1.9, -1.2], scene, 30); shelf.scale.x = 0.95; k.cyl(0.6, 0.62, 0.03, k.std('#a3552f', { roughness: 0.8 }), [-ROOM - 0.35, 1.965, -1.2], scene, 30); k.cyl(0.4, 0.28, 0.08, k.std('#e2b98a'), [-ROOM - 0.5, 1.45, -0.85], scene, 24);
  const bear = k.std('#4f6d4a', { roughness: 0.55 }); for (const key of ['crate', 'crate2']) { const { size: [w, h, d], pos: [x, y, z] } = LAYOUT[key]; k.place(key, bear); k.box([w + 0.04, 0.05, d + 0.04], steel, [x, y + h / 2 - 0.04, z]); k.box([w * 0.34, h * 0.15, 0.04], brass, [x, y + h * 0.18, z + d / 2 + 0.01]); for (const s of [-1, 1]) k.box([0.05, h, 0.03], steel, [x + s * w * 0.4, y, z + d / 2 + 0.005]); }

  // players: knit caps, slickers and a pack with a bedroll
  k.players(FOREST_PLAYERS.map((c) => k.std(c, { roughness: 0.55 })), (g, i) => {
    const knit = k.std(['#f4dd9a', '#38545c', '#d9542b'][i], { roughness: 1 }), pack = k.std(['#38545c', '#7f9c3a', '#8a5c38'][i], { roughness: 0.9 });
    k.add(new THREE.SphereGeometry(0.318, 28, 14, 0, 7, 0, 1.25), knit, [0, 0.47, 0], g); k.cyl(0.322, 0.326, 0.15, knit, [0, 0.51, 0], g, 32); k.ball(0.095, k.std('#fff6e0', { roughness: 1 }), [0, 0.84, 0], g);
    k.eyes(g, k.std('#1d2523', { roughness: 0.2 }), { y: 0.32, r: 0.036 });
    k.add(new THREE.CapsuleGeometry(0.17, 0.3, 6, 14), pack, [0, -0.02, -0.36], g).scale.set(1.35, 1, 0.75); const roll = k.add(new THREE.CapsuleGeometry(0.1, 0.42, 6, 14), k.std(AMBER, { roughness: 0.9 }), [0, 0.32, -0.38], g); roll.rotation.z = Math.PI / 2;
    k.cyl(0.313, 0.313, 0.075, pack, [0, 0.0, 0], g, 32); k.box([0.1, 0.09, 0.03], brass, [0, 0.0, 0.312], g);
  });

  // a banana slug, in no hurry
  const slug = new THREE.Group(), yellow = k.std('#f2c62f', { roughness: 0.25 }); const body = k.add(new THREE.CapsuleGeometry(0.055, 0.34, 8, 16), yellow, [0, 0.045, 0], slug); body.rotation.z = Math.PI / 2; body.scale.z = 0.9; k.ball(0.062, yellow, [0.16, 0.075, 0], slug); for (const s of [-1, 1]) { const q = k.cyl(0.007, 0.01, 0.09, yellow, [0.225, 0.13, s * 0.03], slug); q.rotation.z = -0.5; k.ball(0.013, k.std('#2b2a22'), [0.25, 0.172, s * 0.03], slug); } slug.position.set(0.75, 0, -1.0); slug.rotation.y = 0.5; slug.scale.setScalar(1.15); scene.add(slug);

  // light through the canopy, and what floats in it
  const shaftMap = k.tex(64, 256, (c, w, h) => { const img = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = Math.sin(Math.PI * x / (w - 1)) ** 2 * Math.sin(Math.PI * Math.min(1, y / h)) ** 0.8; img.data.set([255, 240, 200, a * 255], (y * w + x) * 4); } c.putImageData(img, 0, 0); });
  const shafts = [[-2.2, -4.6, 1.3, 0.16], [2.2, -5, 1.7, 0.2], [4.6, -3.4, 1.1, 0.17], [-5.2, -5.6, 1.6, 0.15], [0.6, -2.9, 0.8, 0.08]].map(([x, z, w, a]) => { const m = new THREE.MeshBasicMaterial({ map: shaftMap, transparent: true, opacity: a, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide }), q = k.plane(w, 9, m, [x + 1.2, 3.7, z]); q.rotation.z = -0.36; q.castShadow = q.receiveShadow = false; return [m, a]; });
  const n = 150, mp = new Float32Array(n * 3); for (let i = 0; i < n; i++) mp.set([between(-5, 5), between(0.2, 4), between(-5, 3)], i * 3); const dot = k.tex(32, 32, (c) => { const g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); }), motes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(mp, 3)), new THREE.PointsMaterial({ color: '#fff3c9', size: 0.04, map: dot, transparent: true, opacity: 0.75, depthWrite: false })); scene.add(motes);
  return { key: k.place('key', brass), tick: (t) => { slug.position.x = 0.75 + t * 0.004; ripples.offset.y = t * 0.16; motes.position.set(Math.sin(t * 0.13) * 0.3, Math.sin(t * 0.2) * 0.15, 0); shafts.forEach(([m, a], i) => { m.opacity = a * (0.85 + 0.15 * Math.sin(t * 0.4 + i)); }); }, render: k.glow(0.16, 0.6, 0.92) };
}
