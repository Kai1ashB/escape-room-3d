import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { ROOM, H } from '../shared.js';
import { kit } from './kit.js';

// Neon Rain: a covered night market in 2088. Wet black pavement that mirrors every sign, noodle
// steam, bundled cables, shutters and vending machines, all lit by hand-bent neon. Cozy, not grim.
const PINK = '#ff3d9a', CYAN = '#2de2ff', LIME = '#b8ff3d', AMBER = '#ffa733', VIOLET = '#8a4dff', DARK = '#12101f';
export const NEON_PLAYERS = [PINK, CYAN, LIME];

export function buildNeon(ctx) {
  const { scene } = ctx, k = kit(ctx, { exposure: 1.05, env: 0.12 });
  scene.background = new THREE.Color('#0a0815'); scene.fog = new THREE.Fog('#1a1033', 7, 19);
  const steel = k.std('#343149', { metalness: 0.6, roughness: 0.45 }), black = k.std('#15131f', { roughness: 0.5 });
  const tube = (pts, c, r = 0.022, closed = false) => k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed, 'catmullrom', 0.15), 90, r, 8, closed), k.lit(c, 1.7));
  // walls: ribbed shutters and patched panels, with stickers
  const shutter = k.tex(1024, 512, (c, w, h) => {
    c.fillStyle = '#232038'; c.fillRect(0, 0, w, h); for (let p = 0; p < 4; p++) { const x = p * 256; if (p % 2) { for (let y = 60; y < h; y += 18) { c.fillStyle = '#39345a'; c.fillRect(x + 10, y, 236, 9); c.fillStyle = '#191629'; c.fillRect(x + 10, y + 9, 236, 9); } } else { c.fillStyle = '#2d2946'; c.fillRect(x + 6, 40, 244, h); c.fillStyle = '#1b182c'; c.fillRect(x + 26, 70, 90, 60); for (let i = 0; i < 6; i++) { c.fillStyle = '#4a4570'; c.fillRect(x + 30, 76 + i * 9, 82, 4); } } c.fillStyle = '#0f0d1a'; c.fillRect(x, 0, 6, h); }
    const words = ['NOODLES', 'OPEN LATE', 'DRY SOCKS', 'BOLTS 4 YOU', 'MOTH TEA', 'NO DUCKS']; for (let i = 0; i < 9; i++) { c.save(); c.translate(60 + i * 112, 180 + (i * 97) % 250); c.rotate(((i * 37) % 20 - 10) / 60); c.fillStyle = [PINK, CYAN, LIME, AMBER, VIOLET][i % 5]; c.globalAlpha = 0.8; c.fillRect(-46, -15, 92, 30); k.text(c, words[i % 6], 0, 1, '700 15px "Chakra Petch"', DARK); c.restore(); }
  }, 2, 1);
  for (const s of ['back', 'left', 'right', 'front']) { k.wall(s, k.std('#fff', { map: shutter, roughness: 0.5, metalness: 0.2 })); k.trim(s, 0.1, 0.2, 0.08, steel); }
  k.ceiling(k.std('#16132a'));
  // the wet floor: a mirror under dark pavement with puddles
  const mirror = new Reflector(new THREE.PlaneGeometry(ROOM * 2, ROOM * 2), { textureWidth: 1280, textureHeight: 720, color: '#8f8aa8' }); mirror.rotation.x = -Math.PI / 2; scene.add(mirror);
  const pave = k.floor(k.std('#fff', { roughness: 0.55, transparent: true, map: k.tex(1024, 1024, (c, w, h) => { c.fillStyle = 'rgba(28,25,44,0.62)'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(8,7,14,0.95)'; c.lineWidth = 5; for (let i = 0; i <= w; i += 128) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); } c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 26; i++) { const x = Math.random() * w, y = Math.random() * h, r = 40 + Math.random() * 90, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(0,0,0,0.75)'); g.addColorStop(0.7, 'rgba(0,0,0,0.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); } }) })); pave.position.y = 0.006;
  scene.add(new THREE.HemisphereLight('#8f7dff', '#241a3c', 0.9));
  const wash = new THREE.SpotLight('#d9d2ff', 22, 13, 0.8, 0.8, 1.2); wash.position.set(1, 2.95, 3); wash.target.position.set(-0.2, 0, -1.4); wash.castShadow = true; wash.shadow.bias = -0.0006; scene.add(wash, wash.target);
  // signs, bent by hand: a noodle bowl, a moth, an arrow, a lettered sign
  const Z = -ROOM + 0.12; tube([[-3.2, 2.05, Z], [-3.1, 1.75, Z], [-2.85, 1.6, Z], [-2.35, 1.6, Z], [-2.1, 1.75, Z], [-2.0, 2.05, Z]], PINK); tube([[-3.3, 2.05, Z], [-1.9, 2.05, Z]], PINK);
  for (const [i, c] of [AMBER, CYAN, AMBER].entries()) { const x = -2.85 + i * 0.25; tube([[x, 2.12, Z], [x + 0.07, 2.25, Z], [x - 0.05, 2.38, Z], [x + 0.05, 2.52, Z]], c, 0.016); } tube([[-2.2, 2.08, Z], [-1.75, 2.62, Z]], LIME, 0.016); tube([[-2.3, 2.08, Z], [-1.9, 2.66, Z]], LIME, 0.016);
  tube([[-0.75, 0.05, Z], [-0.75, 2.35, Z], [0.75, 2.35, Z], [0.75, 0.05, Z]], CYAN, 0.026);
  const sign = (str, font, c, w, h, pos, ry) => { const o = k.plane(w, h, new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, color: new THREE.Color(1.5, 1.5, 1.5), map: k.tex(1024, 256, (x) => { x.shadowColor = c; x.shadowBlur = 26; k.text(x, str, 512, 134, font, c); x.shadowBlur = 0; }) }), pos, ry); return o; };
  k.box([1.9, 0.5, 0.06], black, [2.4, 2.45, Z - 0.05]); sign('MOTH TEA', '150px Monoton', LIME, 1.9, 0.48, [2.4, 2.45, Z + 0.03], 0); k.box([0.06, 0.62, 2.5], black, [-ROOM + 0.05, 2.45, 1.0]); sign('OPEN LATE', '140px Monoton', AMBER, 2.4, 0.6, [-ROOM + 0.1, 2.45, 1.0], Math.PI / 2); k.box([0.06, 0.6, 2.4], black, [ROOM - 0.05, 2.55, 1.3]); sign('ARCADE', '160px Monoton', PINK, 2.3, 0.58, [ROOM - 0.1, 2.55, 1.3], -Math.PI / 2);
  for (const [c, p, x, y, z] of [[PINK, 16, -2.6, 1.9, -3.2], [CYAN, 13, 0, 1.9, -3.2], [LIME, 10, 2.4, 2.1, -3.1], [AMBER, 14, -3.2, 2.2, 1.0], [PINK, 14, 3.2, 2.2, 1.3], [VIOLET, 14, 0, 2.6, 1.6]]) k.lamp(c, p, [x, y, z], 6);
  // cables and paper lamps across the lane
  for (let i = 0; i < 7; i++) { const x = -3.4 + i * 1.1; k.add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, 2.95, -4), new THREE.Vector3(x + 0.4, 2.35, 0), new THREE.Vector3(x - 0.3, 2.95, 4)), 30, 0.014, 6), black); if (i % 2) k.ball(0.15, k.lit([AMBER, PINK, CYAN][(i >> 1) % 3], 1.2), [x + 0.18, 2.52, -1.2 + (i % 3) * 0.9]).scale.y = 1.2; }
  // a vending machine and a noodle cart
  k.box([0.75, 1.9, 0.9], k.std('#5a2bd0', { roughness: 0.35 }), [3.55, 0.95, 0.9]); k.box([0.02, 1.0, 0.66], k.lit('#dff9ff', 0.9), [3.165, 1.3, 0.9]); for (let y = 0; y < 3; y++) for (let z = 0; z < 5; z++) k.cyl(0.045, 0.045, 0.19, k.std([PINK, LIME, AMBER, CYAN][(y + z) % 4], { roughness: 0.3 }), [3.13, 0.98 + y * 0.3, 0.66 + z * 0.12]); k.box([0.03, 0.16, 0.5], black, [3.17, 0.45, 0.9]);
  k.place('desk', k.std('#c22f63', { roughness: 0.4 })); k.box([1.75, 0.05, 0.95], steel, [-2.5, 0.8, 1.5]).position.y = 0.785; for (const x of [-3.2, -1.8]) k.cyl(0.02, 0.02, 1.3, steel, [x, 1.45, 1.85]); const awn = k.box([1.9, 0.04, 1.1], k.std('#fff', { map: k.tex(256, 64, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#ffe9d1' : '#c22f63'; c.fillRect(i * 32, 0, 32, 64); } }) }), [-2.5, 2.1, 1.6]); awn.rotation.x = 0.18;
  k.place('door', k.std('#2a2645', { metalness: 0.5, roughness: 0.4 })); for (const y of [0.5, 1.1, 1.7]) k.box([1.0, 0.04, 0.02], steel, [0, y, -ROOM + 0.13]); k.place('keypad', black); k.box([0.22, 0.1, 0.02], k.lit(LIME, 1.1), [1.0, 1.42, -ROOM + 0.1]); for (let i = 0; i < 9; i++) k.box([0.05, 0.045, 0.02], k.lit(CYAN, 0.8), [0.93 + (i % 3) * 0.07, 1.17 + Math.floor(i / 3) * 0.065, -ROOM + 0.1]);
  k.place('shelf', steel); for (let i = 0; i < 3; i++) k.cyl(0.09, 0.06, 0.12, k.std([AMBER, PINK, CYAN][i]), [-ROOM + 0.2, 2.0, -1.55 + i * 0.32]); k.place('crate', k.std('#2f6f7a', { roughness: 0.5 })); k.place('crate2', k.std('#d9861f', { roughness: 0.5 }));
  k.clue(steel, (c, w, h) => { c.fillStyle = '#0c0a18'; c.fillRect(0, 0, w, h); c.strokeStyle = CYAN; c.lineWidth = 6; c.shadowColor = CYAN; c.shadowBlur = 18; c.strokeRect(20, 20, w - 40, h - 40); c.shadowColor = PINK; k.text(c, k.CLUE, w / 2, h / 2 + 4, '88px Monoton', '#ff7dbd'); });
  // players: clear rain ponchos with a glowing piped edge, and a light-bar visor
  const poncho = new THREE.MeshPhysicalMaterial({ color: '#e7e2ff', roughness: 0.12, transparent: true, opacity: 0.09, side: THREE.DoubleSide, depthWrite: false });
  const rigs = k.players(NEON_PLAYERS.map((c) => k.std(new THREE.Color(c).multiplyScalar(0.8), { roughness: 0.4 })), (g, i) => { const c = NEON_PLAYERS[i]; k.turned([[0.13, 0.76], [0.33, 0.6], [0.37, 0.25], [0.4, -0.05], [0.5, -0.42]], poncho, [0, 0, 0], g); const hem = k.add(new THREE.TorusGeometry(0.5, 0.013, 8, 48), k.lit(c, 1.5), [0, -0.42, 0], g); hem.rotation.x = Math.PI / 2; const v = k.add(new THREE.TorusGeometry(0.312, 0.05, 10, 30, 1.7), k.std('#0c0a18', { roughness: 0.1 }), [0, 0.38, 0], g); v.rotation.set(Math.PI / 2, 0, Math.PI / 2 - 0.85); for (const s of [-1, 1]) k.box([0.05, 0.05, 0.02], k.lit(c, 1.6), [s * 0.09, 0.38, 0.352], g); });
  void rigs;
  // rain through the gap in the roof, only at the back
  const rain = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#b9c6ff', transparent: true, opacity: 0.35 })); const drops = Array.from({ length: 130 }, () => [Math.random() * 7.6 - 3.8, Math.random() * H, -3.9 + Math.random() * 1.2]); rain.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(drops.length * 6), 3)); rain.frustumCulled = false; scene.add(rain);
  return { key: k.place('key', k.lit(AMBER, 1.2)), render: k.glow(0.55, 0.6, 0.8), tick: (t) => { const p = rain.geometry.attributes.position; drops.forEach(([x, y, z], i) => { const yy = ((y - t * 5) % H + H) % H; p.setXYZ(i * 2, x, yy, z); p.setXYZ(i * 2 + 1, x, yy + 0.13, z); }); p.needsUpdate = true; } };
}
