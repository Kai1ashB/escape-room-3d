import * as THREE from 'three';
import { ROOM, H } from '../shared.js';
import { kit } from './kit.js';

// Starry Tilework: a hilltop observatory on the Silk Road around 1420. Eight-pointed star tile in
// lapis, turquoise and white, carved plaster, brass sky instruments, and pierced lanterns that
// throw stars over every surface.
const LAPIS = '#173a8c', TURQ = '#1fa7a6', CREAM = '#f3e9d2', SAFF = '#e9a227', NIGHT = '#0f1a3d';
export const TILE_PLAYERS = [SAFF, TURQ, '#a83c52'];

function star(c, x, y, r, fill, line) { c.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 + Math.PI / 8 * 0, q = i % 2 ? r * 0.765 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fillStyle = fill; c.fill(); if (line) { c.strokeStyle = CREAM; c.lineWidth = line; c.stroke(); } }

export function buildZellige(ctx) {
  const { scene } = ctx, k = kit(ctx, { exposure: 0.72, env: 0.14 });
  scene.background = new THREE.Color(NIGHT);
  const brass = k.std('#d9a441', { metalness: 1, roughness: 0.25 }), cedar = k.std('#6d3f22', { roughness: 0.55 });
  const tiles = (rx, ry, ground) => k.tex(512, 512, (c, w) => { const s = w / 2; c.fillStyle = ground; c.fillRect(0, 0, w, w); for (let x = 0; x <= 2; x++) for (let y = 0; y <= 2; y++) { star(c, x * s, y * s, s * 0.5, (x + y) % 2 ? LAPIS : '#0f7f86', 7); star(c, x * s, y * s, s * 0.32, CREAM); star(c, x * s, y * s, s * 0.24, (x + y) % 2 ? SAFF : LAPIS); star(c, x * s, y * s, s * 0.1, CREAM); } for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) { const a = (x + 0.5) * s, b = (y + 0.5) * s; c.save(); c.translate(a, b); c.rotate(Math.PI / 4); c.fillStyle = TURQ; c.strokeStyle = CREAM; c.lineWidth = 6; c.fillRect(-s * 0.17, -s * 0.17, s * 0.34, s * 0.34); c.strokeRect(-s * 0.17, -s * 0.17, s * 0.34, s * 0.34); c.restore(); star(c, a, b, s * 0.09, SAFF); } }, rx, ry);
  // walls: tile below, carved plaster above, a band of brass between
  const wallTex = k.tex(2048, 768, (c, w, h) => {
    c.fillStyle = '#e6d6b4'; c.fillRect(0, 0, w, h); const img = tiles(1, 1, '#12307a').image; for (let x = 0; x < w; x += 256) for (let y = h - 384; y < h; y += 256) c.drawImage(img, x, y, 256, 256);
    c.fillStyle = LAPIS; c.fillRect(0, h - 420, w, 40); c.fillStyle = SAFF; for (let x = 20; x < w; x += 40) star(c, x, h - 400, 13, SAFF);
    c.strokeStyle = '#b99f6b'; c.lineWidth = 4; for (let x = 0; x <= w; x += 128) for (let y = 30; y < 340; y += 74) { c.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, q = i % 2 ? 26 : 35; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.stroke(); c.beginPath(); c.arc(x + 64, y + 37, 15, 0, 7); c.stroke(); }
  });
  for (const s of ['back', 'left', 'right', 'front']) { k.wall(s, k.std('#fff', { map: wallTex, roughness: 0.32 })); k.trim(s, 0.06, 0.12, 0.06, cedar); k.trim(s, H - 0.07, 0.14, 0.12, cedar); }
  k.floor(k.std('#fff', { map: tiles(4, 4, '#1b5f78'), roughness: 0.2 }));
  // the ceiling opens on the sky
  k.ceiling(new THREE.MeshBasicMaterial({ map: k.tex(1024, 1024, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 60, w / 2, h / 2, w * 0.7); g.addColorStop(0, '#2b3f86'); g.addColorStop(1, '#0a1130'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(255,${230 + Math.random() * 25},${200 + Math.random() * 55},${0.3 + Math.random() * 0.7})`; const r = Math.random() ** 4 * 3.6 + 0.6; c.beginPath(); c.arc(Math.random() * w, Math.random() * h, r, 0, 7); c.fill(); } c.strokeStyle = SAFF; c.lineWidth = 12; c.strokeRect(6, 6, w - 12, h - 12); }) }));
  scene.add(new THREE.HemisphereLight('#c9d8ff', '#6d5030', 0.42));
  const moon = new THREE.SpotLight('#dfe6ff', 10, 14, 0.8, 0.8, 1.2); moon.position.set(1.8, 2.95, 3.2); moon.target.position.set(-0.4, 0, -1.4); moon.castShadow = true; moon.shadow.bias = -0.0006; scene.add(moon, moon.target);
  // pierced lanterns; their starlight on the floor and walls
  const pierced = new THREE.MeshStandardMaterial({ color: '#d9a441', metalness: 0.9, roughness: 0.3, side: THREE.DoubleSide, transparent: true, alphaTest: 0.5, alphaMap: k.tex(256, 128, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); for (let x = 16; x < w; x += 32) for (let y = 16; y < h; y += 28) star(c, x + (y % 56 > 28 ? 16 : 0), y, 10, '#000'); }, 1, 1) });
  const splash = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5, map: k.tex(512, 512, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); for (let r = 40; r < 240; r += 38) for (let i = 0, n = Math.round(r / 8); i < n; i++) { const a = i / n * Math.PI * 2 + r; c.globalAlpha = 1 - r / 260; c.save(); c.translate(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); star(c, 0, 0, 6 + r / 26, '#ffc56b'); c.restore(); } }) });
  const lanterns = [[-2.2, 2.15, -1.6, 0.26], [0.4, 2.35, -0.6, 0.32], [2.5, 2.1, 0.9, 0.24], [2.3, 2.3, -2.9, 0.2]].map(([x, y, z, r]) => { const g = new THREE.Group(); k.add(new THREE.SphereGeometry(r, 24, 16), pierced, [0, 0, 0], g).scale.y = 1.25; k.ball(r * 0.55, k.lit('#ffcf7a', 1.8), [0, 0, 0], g); k.add(new THREE.ConeGeometry(r * 0.6, r * 0.7, 8), brass, [0, r * 1.5, 0], g); k.cyl(0.008, 0.008, H - y, brass, [0, (H - y) / 2 + r, 0], g); g.position.set(x, y, z); scene.add(g); k.lamp('#ffb75a', 5, [x, y - r * 1.6, z], 5); const sp = k.plane(r * 11, r * 11, splash, [x, 0.012, z]); sp.rotation.x = -Math.PI / 2; return g; });
  // brass sky instruments: a ringed sphere on a stand and a great wall quadrant
  const arm = new THREE.Group(); [[0.55, 0, 0], [0.5, 1.2, 0.4], [0.46, 0.4, 1.3], [0.42, Math.PI / 2, 0]].forEach(([r, a, b]) => { const o = k.add(new THREE.TorusGeometry(r, 0.018, 8, 60), brass, [0, 0, 0], arm); o.rotation.set(a, b, 0); }); k.ball(0.13, k.std(LAPIS, { roughness: 0.2 }), [0, 0, 0], arm); arm.position.set(-3.0, 1.45, -2.8); scene.add(arm); k.turned([[0, 0], [0.34, 0.02], [0.3, 0.1], [0.08, 0.2], [0.06, 0.7], [0.12, 0.86], [0, 0.88]], brass, [-3.0, 0, -2.8]);
  const quad = new THREE.Group(); for (const r of [0.95, 0.85]) k.add(new THREE.TorusGeometry(r, 0.02, 8, 40, Math.PI / 2), brass, [0, 0, 0], quad); for (let i = 0; i <= 9; i++) { const a = i * Math.PI / 18; const o = k.box([0.1, 0.012, 0.02], brass, [Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0], quad); o.rotation.z = a; } const hand = k.box([0.9, 0.03, 0.02], brass, [0.32, 0.32, 0.03], quad); hand.rotation.z = Math.PI / 4; quad.position.set(ROOM - 0.06, 1.3, 1.3); quad.rotation.y = -Math.PI / 2; scene.add(quad);
  // the door sits in a pointed arch
  const sh = new THREE.Shape(); sh.moveTo(-0.95, 0); sh.lineTo(-0.95, 1.7); sh.quadraticCurveTo(-0.9, 2.45, 0, 2.8); sh.quadraticCurveTo(0.9, 2.45, 0.95, 1.7); sh.lineTo(0.95, 0); sh.lineTo(0.66, 0); sh.lineTo(0.66, 2.2); sh.lineTo(-0.66, 2.2); sh.lineTo(-0.66, 0); k.add(new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelSize: 0.015, bevelThickness: 0.015 }), k.std(LAPIS, { roughness: 0.25 }), [0, 0, -ROOM + 0.02]);
  k.place('door', k.std('#fff', { map: k.tex(256, 512, (c, w, h) => { c.fillStyle = '#6d3f22'; c.fillRect(0, 0, w, h); for (let y = 64; y < h; y += 128) for (const x of [64, 192]) { star(c, x, y, 52, '#8a5630', 4); star(c, x, y, 24, SAFF); } c.fillStyle = '#3e2212'; c.fillRect(w / 2 - 3, 0, 6, h); }) }));
  k.place('keypad', brass).position.x = 1.25; k.place('desk', cedar); k.box([1.7, 0.03, 0.9], brass, [-2.5, 0.8, 1.5]).position.y = 0.795; k.place('shelf', cedar); for (let i = 0; i < 4; i++) k.box([0.07, 0.3, 0.24], k.std([LAPIS, '#a83c52', TURQ, SAFF][i]), [-ROOM + 0.2, 2.09, -1.6 + i * 0.1]).rotation.y = Math.PI / 2;
  k.place('crate', k.std('#fff', { map: tiles(1, 1, '#12307a'), roughness: 0.25 })); k.place('crate2', brass, (s) => new THREE.CylinderGeometry(s[0] / 2, s[0] / 2, s[1], 8));
  k.clue(brass, (c, w, h) => { c.fillStyle = NIGHT; c.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { c.fillStyle = '#fff6dd'; c.globalAlpha = Math.random(); c.fillRect(Math.random() * w, Math.random() * h, 2, 2); } c.globalAlpha = 1; for (let x = 22; x < w; x += 39) { star(c, x, 18, 11, SAFF); star(c, x, h - 18, 11, SAFF); } k.text(c, k.CLUE, w / 2, h / 2 + 4, '600 100px "El Messiri"', '#ffe2a0'); });
  // players: glazed ceramic with a star-tile sash and a wound cloth hat
  k.players(TILE_PLAYERS.map((c) => k.std(c, { roughness: 0.18 })), (g, i) => {
    const sash = k.cyl(0.306, 0.306, 0.2, k.std('#fff', { map: tiles(6, 1, '#12307a'), roughness: 0.2 }), [0, -0.05, 0], g, 32); void sash; k.eyes(g, k.std('#10131f', { roughness: 0.1 }), { r: 0.036 });
    for (let j = 0; j < 3; j++) { const t = k.add(new THREE.TorusGeometry(0.21 - j * 0.045, 0.075, 12, 32), k.std(j % 2 ? '#e4d5b4' : CREAM), [0, 0.6 + j * 0.075, 0], g); t.rotation.x = Math.PI / 2 + (j - 1) * 0.12; } k.ball(0.05, k.std([LAPIS, SAFF, TURQ][i], { roughness: 0.1 }), [0, 0.66, 0.24], g);
  });
  return { key: k.place('key', brass), render: k.glow(0.32, 0.45, 0.95), tick: (t) => { arm.rotation.y = t * 0.25; lanterns.forEach((l, i) => { l.rotation.z = Math.sin(t * 0.8 + i) * 0.02; }); } };
}
