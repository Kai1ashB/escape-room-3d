import * as THREE from 'three';
import { ROOM, H } from '../shared.js';
import { kit } from './kit.js';

// Gaslight Alchemy: one London room in 1886 with two faces. The left half is the doctor's proper
// parlor (plum damask, walnut); past a brass seam in the floor it turns into the laboratory
// nobody's meant to see (bottle-green tile, copper stills, potions that glow).
export const GAS_PLAYERS = ['#7d2f45', '#2f6b62', '#b98a3a'];

export function buildGaslight(ctx) {
  const { scene } = ctx, k = kit(ctx, { exposure: 0.8, env: 0.1 });
  scene.background = new THREE.Color('#0b0d0c');
  const brass = k.std('#c79a4b', { metalness: 1, roughness: 0.3 }), copper = k.std('#c4693d', { metalness: 1, roughness: 0.28 }), walnut = k.std('#4a2a1c', { roughness: 0.45 }), iron = k.std('#20211f', { roughness: 0.5, metalness: 0.6 });
  // parlor paper: damask blooms; laboratory: glazed brick tile
  const damask = (rx) => k.tex(256, 256, (c, w, h) => {
    c.fillStyle = '#5b2338'; c.fillRect(0, 0, w, h); c.fillStyle = '#7a3550';
    for (const [x, y] of [[64, 64], [192, 192], [64, 320], [192, -64]]) { for (let i = -2; i <= 2; i++) { c.save(); c.translate(x, y + 16); c.rotate(i * 0.5); c.beginPath(); c.ellipse(0, -36 + Math.abs(i) * 5, 9, 30 - Math.abs(i) * 4, 0, 0, 7); c.fill(); c.restore(); } c.beginPath(); c.arc(x, y + 20, 7, 0, 7); c.fillStyle = '#b98a3a'; c.fill(); c.fillStyle = '#7a3550'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(x + s * 36, y + 62, 8, 30, s * 0.6, 0, 7); c.fill(); } }
  }, rx, 3);
  const tile = (rx) => k.tex(256, 256, (c, w, h) => { c.fillStyle = '#0d211c'; c.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { c.fillStyle = ['#1f5546', '#23604f', '#1b4b3e', '#286a57'][(x * 7 + y * 5 + 40) % 4]; c.fillRect(x * 64 + (y % 2 ? 32 : 0) + 2, y * 32 + 2, 60, 28); } }, rx, 3);
  k.wall('left', k.std('#fff', { map: damask(8) })); k.wall('right', k.std('#fff', { map: tile(8), roughness: 0.22 }));
  for (const [z, ry] of [[-ROOM, 0], [ROOM, Math.PI]]) { k.plane(ROOM - 0.6, H, k.std('#fff', { map: damask(3.4) }), [-ROOM / 2 - 0.3, H / 2, z], ry); k.plane(ROOM + 0.6, H, k.std('#fff', { map: tile(4.6), roughness: 0.22 }), [ROOM / 2 - 0.3, H / 2, z], ry); }
  for (const s of ['left', 'back', 'front', 'right']) { k.trim(s, 0.12, 0.24, 0.05, walnut); k.trim(s, H - 0.08, 0.16, 0.1, s === 'right' ? brass : walnut); }
  k.box([ROOM - 0.6, 0.9, 0.05], walnut, [-ROOM / 2 - 0.3, 0.45, -ROOM + 0.03]);
  k.ceiling(k.std('#2a201c'));
  k.floor(k.std('#fff', { roughness: 0.4, map: k.tex(1024, 1024, (c, w, h) => {
    for (let x = 0; x < 13; x++) for (let y = 0; y < 8; y++) { c.fillStyle = ['#4b2c1d', '#54331f', '#432619'][(x * 5 + y * 3) % 3]; c.fillRect(x * 34, y * 128 + (x % 2) * 64 - 64, 32, 126); }
    for (let x = 0; x < 9; x++) for (let y = 0; y < 16; y++) { c.fillStyle = (x + y) % 2 ? '#1a1d1b' : '#c9c3ae'; c.fillRect(436 + x * 66, y * 64, 66, 64); }
    c.fillStyle = '#c79a4b'; c.fillRect(430, 0, 8, h); void w;
  }) }));
  // light: gas brackets in the parlor, the potions themselves in the laboratory
  scene.add(new THREE.HemisphereLight('#ffdcae', '#1c2a24', 0.28));
  const key1 = new THREE.SpotLight('#ffd9a0', 17, 12, 0.75, 0.7, 1.2); key1.position.set(-1, 2.95, 2.4); key1.target.position.set(0.4, 0, -1.6); key1.castShadow = true; key1.shadow.bias = -0.0006; scene.add(key1, key1.target);
  for (const [x, z, dx, dz] of [[-ROOM, -2.6, 1, 0], [-ROOM, 2.4, 1, 0], [-1.5, -ROOM, 0, 1], [1.75, -ROOM, 0, 1]]) {
    k.box([dx ? 0.3 : 0.04, 0.04, dz ? 0.3 : 0.04], brass, [x + dx * 0.15, 1.95, z + dz * 0.15]); const p = [x + dx * 0.3, 2.12, z + dz * 0.3];
    k.turned([[0.05, 0], [0.13, 0.1], [0.12, 0.2], [0.08, 0.27]], new THREE.MeshStandardMaterial({ color: '#ffe7b8', emissive: '#ffb347', emissiveIntensity: 0.8, transparent: true, opacity: 0.75, side: THREE.DoubleSide }), [p[0], p[1] - 0.1, p[2]]); k.ball(0.035, k.lit('#ffd27a', 2.5), p); k.lamp('#ffb765', 4.2, [p[0] + dx * 0.2, 2.25, p[2] + dz * 0.2]);
  }
  // potions: clear glass with a bright drink inside
  const glass = new THREE.MeshPhysicalMaterial({ color: '#dff5ea', roughness: 0.05, envMapIntensity: 3, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false });
  const drink = (c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.75, roughness: 0.2 });
  const SHAPES = { round: [[0, 0], [0.09, 0.01], [0.13, 0.09], [0.1, 0.18], [0.035, 0.23], [0.035, 0.34], [0.05, 0.35]], cone: [[0, 0], [0.13, 0.01], [0.13, 0.03], [0.035, 0.22], [0.035, 0.32], [0.05, 0.33]], jar: [[0, 0], [0.08, 0], [0.08, 0.24], [0.045, 0.28], [0.045, 0.33]] };
  const potion = (shape, c, [x, y, z], s = 1) => { const g = new THREE.Group(); const pts = SHAPES[shape]; k.turned(pts, glass, [0, 0, 0], g); const cut = shape === 'jar' ? 3 : 4; const d = pts.slice(0, cut).map(([a, b]) => [Math.max(0, a - 0.012), b + 0.008]); k.turned([...d, [0, d.at(-1)[1]]], drink(c), [0, 0, 0], g); k.cyl(0.036, 0.03, 0.06, k.std('#a9793f'), [0, pts.at(-1)[1], 0], g); g.position.set(x, y, z); g.scale.setScalar(s); scene.add(g); return g; };
  const G = '#4dff9a', V = '#b05cff', A = '#ffb02e', R = '#ff4f6d', B = '#43c9ff';
  for (const [y, row] of [[1.35, [G, A, V, B, R, G]], [1.95, [V, R, G, A, B, V]]]) { k.box([2.0, 0.05, 0.34], walnut, [2.75, y, -ROOM + 0.17]); row.forEach((c, i) => potion(['round', 'jar', 'cone'][(i + (y > 1.5 ? 1 : 0)) % 3], c, [1.95 + i * 0.32, y + 0.03, -ROOM + 0.18])); }
  k.lamp(G, 3.4, [2.6, 1.75, -3.3], 4); k.lamp(V, 3, [3.4, 2.4, -3.0], 4);
  // the bench: a copper still, coiled pipe, a big bubbling flask
  k.box([0.75, 0.06, 2.6], walnut, [3.55, 0.9, 1.3]); for (const z of [0.15, 2.45]) k.box([0.6, 0.88, 0.08], iron, [3.55, 0.44, z]);
  k.turned([[0, 0], [0.24, 0.02], [0.28, 0.2], [0.2, 0.36], [0.09, 0.44], [0.06, 0.62], [0, 0.66]], copper, [3.55, 0.93, 0.6]);
  k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[3.55, 1.55, 0.6], [3.5, 1.72, 0.85], [3.55, 1.6, 1.15], [3.55, 1.38, 1.35]].map((p) => new THREE.Vector3(...p))), 30, 0.025, 8), copper);
  k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 41 }, (_, i) => new THREE.Vector3(3.55 + Math.cos(i * 0.63) * 0.1, 1.38 - i * 0.008, 1.42 + Math.sin(i * 0.63) * 0.1))), 160, 0.014, 6), copper);
  potion('round', G, [3.5, 0.93, 2.05], 1.7); k.lamp(G, 4, [3.2, 1.4, 2.0], 3.5);
  // the parlor: a wing chair, a mantel clock on the shelf
  k.box([0.8, 0.45, 0.75], k.std('#6e2c3f'), [-3.2, 0.3, -2.7]); k.box([0.2, 1.15, 0.8], k.std('#6e2c3f'), [-3.6, 0.65, -2.7]); for (const z of [-3.1, -2.3]) k.box([0.75, 0.68, 0.12], k.std('#7d3549'), [-3.2, 0.4, z]);
  k.place('door', walnut); for (const [x, y] of [[-0.28, 1.6], [0.28, 1.6], [-0.28, 0.6], [0.28, 0.6]]) k.box([0.42, 0.8, 0.02], k.std('#5b3523'), [x, y, -ROOM + 0.13]); k.ball(0.05, brass, [0.48, 1.05, -ROOM + 0.17]);
  k.place('keypad', brass); for (let i = 0; i < 3; i++) k.cyl(0.05, 0.05, 0.02, k.std('#f1e6c8'), [0.91 + i * 0.09, 1.3, -ROOM + 0.1]).rotation.x = Math.PI / 2;
  k.place('desk', walnut); k.place('shelf', walnut); potion('jar', A, [-ROOM + 0.2, 1.95, -1.5]); potion('cone', V, [-ROOM + 0.2, 1.95, -0.95]);
  k.place('crate', k.std('#6b4a2e')); k.place('crate2', copper, (s) => new THREE.CylinderGeometry(s[0] / 2, s[0] / 2, s[1], 20));
  k.clue(brass, (c, w, h) => { c.fillStyle = '#efe2c0'; c.fillRect(0, 0, w, h); c.strokeStyle = '#3b2417'; c.lineWidth = 5; c.strokeRect(14, 14, w - 28, h - 28); c.lineWidth = 1.5; c.strokeRect(24, 24, w - 48, h - 48); k.text(c, 'TAKE AT BEDTIME', w / 2, 58, '30px "IM Fell English SC"', '#7d2f45'); k.text(c, k.CLUE, w / 2, 135, '96px "IM Fell English"', '#24150e'); k.text(c, 'Shake well. Do not mix.', w / 2, 212, 'italic 28px "IM Fell English"', '#24150e'); });
  // players: a waistcoat and top hat on one side, laboratory goggles over a glowing eye on the other
  k.players(GAS_PLAYERS.map((c) => k.std(c, { roughness: 0.4 })), (g, i) => {
    k.cyl(0.21, 0.23, 0.3, k.std('#171513', { roughness: 0.35 }), [0, 0.83, 0], g); k.cyl(0.36, 0.36, 0.03, k.std('#171513', { roughness: 0.35 }), [0, 0.69, 0], g); k.cyl(0.222, 0.228, 0.07, k.std(['#c79a4b', '#7d2f45', '#2f6b62'][i]), [0, 0.74, 0], g);
    k.ball(0.04, k.std('#14100e'), [-0.11, 0.36, 0.28], g); const rim = k.add(new THREE.TorusGeometry(0.075, 0.018, 8, 24), brass, [0.11, 0.36, 0.285], g); rim.rotation.y = 0.35; k.ball(0.055, k.lit([G, V, A][i], 1), [0.11, 0.36, 0.265], g);
    for (const y of [0.05, -0.1, -0.25]) k.ball(0.022, brass, [0, y, 0.3], g);
  });
  const bubbles = Array.from({ length: 14 }, (_, i) => k.ball(0.014 + (i % 3) * 0.006, k.lit(G, 1.6), [3.5, 1.5, 2.05]));
  return { key: k.place('key', brass), render: k.glow(0.4, 0.45, 0.9), tick: (t) => bubbles.forEach((b, i) => { const a = (t * 0.25 + i / 14) % 1; b.position.set(3.5 + Math.sin(i * 9 + t) * 0.05, 1.5 + a * 0.8, 2.05 + Math.cos(i * 5 + t) * 0.05); b.scale.setScalar(1 - a); }) };
}
