import * as THREE from 'three';
import { ROOM, H } from '../shared.js';
import { kit } from './kit.js';

// Quiet Orbit: a small, tidy research station going round the Earth in 2049. Soft white padding,
// orange handrails, labels on everything, plants under grow lights, things floating where someone
// let go of them, and one big window full of planet.
const WHITE = '#eef0ef', ORANGE = '#ff6a1f', GRAY = '#9aa3a8', NAVY = '#1c2a3a', SAGE = '#6fa67a';
export const ORBIT_PLAYERS = ['#ff6a1f', '#3f8fd6', '#6fa67a'];

export function buildOrbit(ctx) {
  const { scene } = ctx, k = kit(ctx, { exposure: 0.74, env: 0.28 });
  scene.background = new THREE.Color('#04060b');
  const white = k.std(WHITE, { roughness: 0.75 }), orange = k.std(ORANGE, { roughness: 0.4 }), gray = k.std(GRAY, { roughness: 0.4, metalness: 0.5 }), navy = k.std(NAVY, { roughness: 0.5 });
  // quilted wall panels with small printed labels
  const labels = ['PANEL A-04', 'WATER 2', 'SOCKS', 'DO NOT SING HERE', 'AIR RETURN', 'SNACKS (SHARED)', 'BATTERY 7', 'THIS WAY UP*'];
  const quilt = (n) => k.tex(2048, 768, (c, w, h) => {
    c.fillStyle = '#e9ecec'; c.fillRect(0, 0, w, h); const s = 256; for (let x = 0; x < 8; x++) for (let y = 0; y < 3; y++) { const g = c.createRadialGradient(x * s + 128, y * s + 118, 20, x * s + 128, y * s + 128, 180); g.addColorStop(0, '#ffffff'); g.addColorStop(0.7, '#eceeee'); g.addColorStop(1, '#bfc6c9'); c.fillStyle = g; c.beginPath(); c.roundRect(x * s + 5, y * s + 5, s - 10, s - 10, 26); c.fill(); c.strokeStyle = '#a9b2b6'; c.lineWidth = 3; c.stroke(); c.setLineDash([9, 7]); c.strokeStyle = '#cdd3d5'; c.beginPath(); c.roundRect(x * s + 20, y * s + 20, s - 40, s - 40, 18); c.stroke(); c.setLineDash([]); if ((x * 3 + y * 5 + n) % 4 === 0) { c.fillStyle = (x + y) % 2 ? ORANGE : NAVY; c.fillRect(x * s + 36, y * s + 196, 8, 26); k.text(c, labels[(x + y * 3 + n) % 8], x * s + 52, y * s + 210, '700 17px "Space Mono"', NAVY, 'left'); } }
    c.fillStyle = ORANGE; c.fillRect(0, h - 14, w, 14);
  });
  const wallM = (n) => k.std('#fff', { map: quilt(n), roughness: 0.8 });
  k.wall('back', wallM(0)); k.wall('right', wallM(1)); k.wall('front', wallM(3));
  k.floor(k.std('#fff', { roughness: 0.6, map: k.tex(1024, 1024, (c, w, h) => { c.fillStyle = '#cfd5d7'; c.fillRect(0, 0, w, h); for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) { c.fillStyle = (x + y) % 2 ? '#dfe3e4' : '#d5dadc'; c.beginPath(); c.roundRect(x * 128 + 3, y * 128 + 3, 122, 122, 10); c.fill(); for (const [a, b] of [[16, 16], [112, 16], [16, 112], [112, 112]]) { c.fillStyle = '#a4adb1'; c.beginPath(); c.arc(x * 128 + a, y * 128 + b, 4, 0, 7); c.fill(); } } c.strokeStyle = ORANGE; c.lineWidth = 9; c.setLineDash([36, 22]); c.beginPath(); c.moveTo(w / 2, h); c.lineTo(w / 2, 20); c.stroke(); }) }));
  k.ceiling(white); for (const x of [-2.2, 0, 2.2]) { k.box([0.35, 0.05, 6.6], k.lit('#f6fbff', 1.15), [x, H - 0.03, 0]); }
  // the big window: a frame of twelve panes round the Earth
  const G = new THREE.Group(); const earth = k.tex(1024, 1024, (c, w, h) => {
    c.fillStyle = '#03050a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { c.fillStyle = `rgba(255,255,255,${Math.random() * 0.9})`; const r = Math.random() < 0.06 ? 2.4 : 1.1; c.fillRect(Math.random() * w, Math.random() * h, r, r); }
    const X = 470, Y = 960, R = 720; const halo = c.createRadialGradient(X, Y, R - 6, X, Y, R + 60); halo.addColorStop(0, 'rgba(140,205,255,0.95)'); halo.addColorStop(0.25, 'rgba(80,150,255,0.4)'); halo.addColorStop(1, 'rgba(60,120,255,0)'); c.fillStyle = halo; c.beginPath(); c.arc(X, Y, R + 60, 0, 7); c.fill();
    c.save(); c.beginPath(); c.arc(X, Y, R, 0, 7); c.clip(); const sea = c.createRadialGradient(X - 100, Y - 250, 100, X, Y, R); sea.addColorStop(0, '#2f86cf'); sea.addColorStop(1, '#0f3f8a'); c.fillStyle = sea; c.fillRect(0, 0, w, h);
    const blob = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i <= 26; i++) { const a = i / 26 * Math.PI * 2, q = r * (0.72 + 0.2 * Math.sin(a * 3 + x) + 0.13 * Math.sin(a * 7 + y)); c.lineTo(x + Math.cos(a) * q * 1.3, y + Math.sin(a) * q); } c.fill(); }; blob(330, 560, 170, '#5d9150'); blob(300, 590, 90, '#b99c5a'); blob(760, 620, 120, '#6b9a55'); blob(560, 880, 150, '#7a9c58');
    c.filter = 'blur(5px)'; for (let i = 0; i < 46; i++) { const a = Math.random() * 6.28, q = Math.sqrt(Math.random()) * R; c.fillStyle = `rgba(255,255,255,${0.3 + Math.random() * 0.5})`; c.beginPath(); c.ellipse(X + Math.cos(a) * q, Y + Math.sin(a) * q, 30 + Math.random() * 90, 6 + Math.random() * 14, -0.35, 0, 7); c.fill(); } c.filter = 'none'; c.restore();
  });
  k.plane(ROOM * 2, H, new THREE.MeshBasicMaterial({ map: quilt(2) }), [0, 0, -0.01], 0, G); k.add(new THREE.CircleGeometry(1.32, 48), new THREE.MeshBasicMaterial({ map: earth, toneMapped: false }), [0.2, 0.1, 0.03], G); k.add(new THREE.TorusGeometry(1.36, 0.1, 14, 60), white, [0.2, 0.1, 0.05], G); k.add(new THREE.TorusGeometry(1.24, 0.025, 10, 60), orange, [0.2, 0.1, 0.1], G);
  for (let i = 0; i < 3; i++) k.box([2.56, 0.045, 0.05], white, [0.2, 0.1, 0.07], G).rotation.z = i * Math.PI / 3; k.add(new THREE.TorusGeometry(0.5, 0.035, 10, 6), white, [0.2, 0.1, 0.07], G); G.position.set(-ROOM + 0.02, H / 2, 0); G.rotation.y = Math.PI / 2; scene.add(G);
  scene.add(new THREE.HemisphereLight('#ffffff', '#8c9aa3', 0.75)); k.sun('#fff4e6', 1.5, [1.4, 6, 2.4]); k.lamp('#7dbcff', 9, [-3.1, 1.6, 0], 6);
  for (const s of ['back', 'right']) { k.trim(s, H - 0.1, 0.2, 0.25, white); k.trim(s, 0.08, 0.16, 0.12, gray); }
  // handrails, a cable tray, and a planter under pink light
  const rail = (x, y, z, len, ry = 0) => { const g = new THREE.Group(); const r = k.add(new THREE.CapsuleGeometry(0.028, len, 6, 12), orange, [0, 0, 0.12], g); r.rotation.z = Math.PI / 2; for (const e of [-1, 1]) k.box([0.05, 0.05, 0.12], gray, [e * len / 2, 0, 0.06], g); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g); };
  rail(-2.3, 1.05, -ROOM + 0.02, 1.9); rail(2.6, 2.1, -ROOM + 0.02, 1.6); rail(ROOM - 0.02, 1.05, -1, 2.0, -Math.PI / 2); rail(ROOM - 0.02, 2.35, 1.6, 1.8, -Math.PI / 2);
  k.box([1.5, 0.24, 0.4], navy, [-2.4, 1.55, -ROOM + 0.24]); k.box([1.5, 0.05, 0.42], gray, [-2.4, 2.45, -ROOM + 0.24]); k.box([1.4, 0.02, 0.3], k.lit('#ff8fd8', 1.4), [-2.4, 2.415, -ROOM + 0.24]); k.lamp('#ff7fd0', 1.6, [-2.4, 2.2, -3.4], 2.5);
  const leaf = k.std(SAGE, { roughness: 0.7, side: THREE.DoubleSide }); for (let i = 0; i < 34; i++) { const o = k.add(new THREE.SphereGeometry(0.09, 10, 6), leaf, [-3.05 + (i % 9) * 0.165, 1.74 + (i % 4) * 0.075, -ROOM + 0.3 + (i % 3) * 0.06]); o.scale.set(0.45, 1.25, 0.3); o.rotation.set(0.35, i * 1.7, ((i % 5) - 2) * 0.3); }
  // the door is a round-cornered hatch with a wheel
  const hs = new THREE.Shape(); hs.absarc(0.42, 1.92, 0.4, 0, Math.PI / 2); hs.absarc(-0.42, 1.92, 0.4, Math.PI / 2, Math.PI); hs.absarc(-0.42, 0.42, 0.4, Math.PI, Math.PI * 1.5); hs.absarc(0.42, 0.42, 0.4, Math.PI * 1.5, Math.PI * 2);
  k.box([2.0, 2.55, 0.1], white, [0, 1.27, -ROOM + 0.03]); k.add(new THREE.ExtrudeGeometry(hs, { depth: 0.07, bevelSize: 0.03, bevelThickness: 0.03 }), k.std('#cfd6d9', { roughness: 0.4 }), [0, 0, -ROOM + 0.08]); const wheel = k.add(new THREE.TorusGeometry(0.24, 0.03, 10, 36), orange, [0, 1.15, -ROOM + 0.28]); for (let i = 0; i < 3; i++) k.box([0.46, 0.03, 0.03], orange, [0, 0, 0], wheel).rotation.z = i * Math.PI / 3; k.add(new THREE.CircleGeometry(0.17, 28), k.lit('#0c1626'), [0, 1.85, -ROOM + 0.19]); k.add(new THREE.TorusGeometry(0.17, 0.025, 8, 28), gray, [0, 1.85, -ROOM + 0.19]);
  k.place('keypad', navy).position.set(1.25, 1.3, -ROOM + 0.06); k.box([0.22, 0.12, 0.02], k.lit('#9fe8ff', 1), [1.25, 1.41, -ROOM + 0.1]); for (let i = 0; i < 6; i++) k.box([0.055, 0.045, 0.02], i === 5 ? orange : white, [1.18 + (i % 3) * 0.07, 1.18 + Math.floor(i / 3) * 0.08, -ROOM + 0.1]);
  k.place('desk', white); k.box([1.62, 0.04, 0.82], navy, [-2.5, 0.785, 1.5]); k.place('shelf', gray).position.y = 2.75; k.place('crate', white); for (const s of [-0.36, 0.36]) k.box([0.03, 0.72, 0.12], orange, [2.6 + s, 0.35, -2.2]); k.box([0.12, 0.04, 0.72], orange, [2.6, 0.7, -2.2]); k.place('crate2', navy);
  k.clue(gray, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = ORANGE; c.fillRect(0, 0, w, 48); k.text(c, 'HATCH 2 · CREW ONLY', 22, 26, '700 24px "Space Mono"', '#fff', 'left'); k.text(c, k.CLUE, w / 2, 142, '700 108px "Space Grotesk"', NAVY); k.text(c, 'PLEASE CLOSE BEHIND YOU', w / 2, 226, '20px "Space Mono"', '#5d6b75'); });
  // players: soft white suits, a colored band and a wide dark visor
  k.players([white, white, white], (g, i) => { const c = k.std(ORBIT_PLAYERS[i], { roughness: 0.5 }); k.cyl(0.308, 0.308, 0.09, c, [0, -0.02, 0], g, 32); k.cyl(0.308, 0.308, 0.03, c, [0, -0.13, 0], g, 32); const ring = k.add(new THREE.TorusGeometry(0.3, 0.04, 10, 32), gray, [0, 0.13, 0], g); ring.rotation.x = Math.PI / 2; const v = k.add(new THREE.SphereGeometry(0.25, 28, 18), k.std('#0d1826', { roughness: 0.05, metalness: 0.4 }), [0, 0.42, 0.095], g); v.scale.set(1, 0.72, 0.95); for (const s of [-1, 1]) { const e = k.add(new THREE.CapsuleGeometry(0.018, 0.045, 4, 10), k.lit('#bdf1ff', 1.3), [s * 0.085, 0.43, 0.325], g); void e; } k.box([0.36, 0.46, 0.16], white, [0, -0.02, -0.33], g); k.box([0.12, 0.05, 0.02], c, [0.12, -0.24, 0.29], g); });
  // let go of: a pen, a mug, an orange, a notebook, a ball of water
  const floaty = [k.add(new THREE.CapsuleGeometry(0.012, 0.16, 4, 8), navy, [-0.9, 1.9, -1.7]), k.cyl(0.055, 0.05, 0.12, orange, [0.75, 2.15, -1.9]), k.ball(0.06, k.std('#ff9a2e', { roughness: 0.6 }), [-2.1, 1.7, -1.4]), k.box([0.2, 0.26, 0.025], k.std('#3f8fd6'), [1.9, 1.75, -1.6]), k.ball(0.075, new THREE.MeshPhysicalMaterial({ color: '#d9f2ff', roughness: 0.02, transparent: true, opacity: 0.5, clearcoat: 1 }), [0.2, 2.3, -2.6])]; const base = floaty.map((o) => o.position.clone());
  return { key: k.place('key', orange), render: k.glow(0.12, 0.35, 1), tick: (t) => floaty.forEach((o, i) => { o.rotation.set(t * 0.3 + i, t * 0.22 + i * 2, i); o.position.y = base[i].y + Math.sin(t * 0.6 + i * 1.7) * 0.06; }) };
}
