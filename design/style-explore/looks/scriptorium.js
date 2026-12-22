import * as THREE from 'three';
import { ROOM, H, LAYOUT } from '../shared.js';
import { kit } from './kit.js';

// Illuminated Page: you're standing inside a medieval manuscript. Everything is flat paint on
// vellum with a wobbly brown ink line; only the gold leaf is real metal and catches the light.
const INK = '#4a2c1a', LAPIS = '#2b4c9b', RED = '#c23b22', LEAF = '#4f7d43', VELLUM = '#f1e3c2', PINK = '#d98f86';
export const PAGE_PLAYERS = [RED, LAPIS, LEAF];

export function buildScriptorium(ctx) {
  const { scene, camera } = ctx, k = kit(ctx, { flat: true });
  scene.background = new THREE.Color(VELLUM);
  const env = kit(ctx, { exposure: 1, env: 1.1 }); ctx.renderer.toneMapping = THREE.NoToneMapping;
  const gold = env.std('#f0bd3e', { metalness: 1, roughness: 0.24 });
  const flat = (color, map) => new THREE.MeshBasicMaterial({ color, map, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const line = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
  // a painted solid with a pen line round it
  const drawn = (geo, m, pos, parent) => { const o = k.add(geo, m, pos, parent); const e = k.add(geo, line, [0, 0, 0], o); geo.computeBoundingBox(); const s = geo.boundingBox.getSize(new THREE.Vector3()); e.scale.set(1 + 0.03 / s.x, 1 + 0.03 / s.y, 1 + 0.03 / s.z); if (geo.type === 'BoxGeometry') { const l = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: INK })); o.add(l); } return o; };
  const vellum = (c, w, h, base = VELLUM) => { c.fillStyle = base; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(140,95,45,${0.03 + Math.random() * 0.05})`; c.beginPath(); c.ellipse(Math.random() * w, Math.random() * h, 4 + Math.random() * 40, 3 + Math.random() * 20, Math.random() * 3, 0, 7); c.fill(); } };
  // a border vine: a curling stem with painted leaves and berries
  const vine = (c, x0, x1, y, amp, col = [LAPIS, RED, LEAF]) => { c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); for (let x = x0; x <= x1; x += 4) c.lineTo(x, y + Math.sin(x / 32) * amp); c.stroke(); let n = 0; for (let x = x0 + 14; x < x1; x += 34, n++) { const s = n % 2 ? 1 : -1, yy = y + Math.sin(x / 32) * amp; c.save(); c.translate(x, yy); c.rotate(s * 0.9); c.fillStyle = col[n % 3]; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.ellipse(16, 0, 15, 8, 0, 0, 7); c.fill(); c.stroke(); c.restore(); c.fillStyle = '#e3a92c'; c.beginPath(); c.arc(x + 6, yy - s * 22, 6, 0, 7); c.fill(); c.stroke(); } };
  const page = (title, first, body) => k.tex(2048, 768, (c, w, h) => {
    vellum(c, w, h); c.strokeStyle = 'rgba(190,60,40,0.35)'; c.lineWidth = 2; for (let y = 170; y < 560; y += 44) { c.beginPath(); c.moveTo(80, y + 16); c.lineTo(w - 80, y + 16); c.stroke(); }
    c.fillStyle = LAPIS; c.fillRect(0, 0, w, 84); c.fillStyle = '#e3a92c'; c.fillRect(0, 84, w, 10); for (let x = 40; x < w; x += 80) { c.fillStyle = x % 160 === 40 ? '#e3a92c' : '#fff3d6'; c.beginPath(); for (let i = 0; i < 4; i++) c.ellipse(x + Math.cos(i * 1.57) * 11, 42 + Math.sin(i * 1.57) * 11, 10, 10, 0, 0, 7); c.fill(); }
    c.fillStyle = RED; c.fillRect(90, 130, 200, 200); c.strokeStyle = '#e3a92c'; c.lineWidth = 12; c.strokeRect(96, 136, 188, 188); k.text(c, first, 190, 238, '170px "Uncial Antiqua"', '#ffe7a3');
    k.text(c, title, 330, 190, '64px "Uncial Antiqua"', RED, 'left'); body.forEach((l, i) => k.text(c, l, i < 3 ? 330 : 100, 258 + i * 52, '46px Almendra', INK, 'left'));
    vine(c, 0, w, h - 90, 26);
  });
  k.wall('back', flat('#fff', page('ere beginneth', 'H', ['of a locked door,', '& the three friends', '& a snail with a key.', ''])));
  k.wall('left', flat('#fff', page('f the shelf & what is on it', 'O', ['one jar of lapis, ground fine;', 'one jar of verdigris; gold leaf', 'in a little book, & a goose quill.', 'Whoso sneezeth near the gold leaf shall gather it up again.'])));
  k.wall('right', flat('#fff', page('numbre is writ upon the wall', 'A', ['', '', '', ''])));
  k.wall('front', flat('#fff', page('nd so to supper', 'A', ['pease, bread, & a cheese.'])));
  k.floor(flat('#fff', k.tex(1024, 1024, (c, w, h) => { vellum(c, w, h, '#e9d6ac'); const s = 128; for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) { c.fillStyle = (x + y) % 2 ? '#c9573f' : '#e8c98c'; c.beginPath(); c.moveTo(x * s + 64, y * s + 5); c.lineTo(x * s + 123, y * s + 64); c.lineTo(x * s + 64, y * s + 123); c.lineTo(x * s + 5, y * s + 64); c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); c.fillStyle = LAPIS; c.beginPath(); c.arc(x * s, y * s, 16, 0, 7); c.fill(); c.stroke(); } })));
  k.ceiling(flat('#fff', k.tex(256, 256, (c, w, h) => { c.fillStyle = '#25408a'; c.fillRect(0, 0, w, h); for (const [x, y] of [[64, 64], [192, 192]]) { c.fillStyle = '#f0bd3e'; c.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 2 ? 9 : 26, a = i * Math.PI / 8; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.fill(); } }, 6, 6)));
  scene.add(new THREE.HemisphereLight('#fff6df', '#c9a56a', 1.2)); k.sun('#fff2cf', 2.4, [2, 6, 3]).castShadow = false;
  // real gold leaf: columns, an arch over the door, the frame
  for (const x of [-1.05, 1.45]) { drawn(new THREE.CylinderGeometry(0.1, 0.1, 2.3, 16), flat(x < 0 ? LAPIS : LEAF), [x, 1.15, -ROOM + 0.14]); for (const y of [0.08, 2.32]) k.box([0.32, 0.16, 0.26], gold, [x, y, -ROOM + 0.14]); }
  const arch = k.add(new THREE.TorusGeometry(1.25, 0.07, 10, 40, Math.PI), gold, [0.2, 2.38, -ROOM + 0.1]); arch.scale.y = 0.42;
  for (const s of ['back', 'left', 'right', 'front']) k.trim(s, 0.06, 0.12, 0.05, gold);
  const plank = flat('#fff', k.tex(256, 512, (c, w, h) => { c.fillStyle = '#b0432f'; c.fillRect(0, 0, w, h); c.strokeStyle = INK; c.lineWidth = 4; for (let x = 0; x <= 256; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } vine(c, 0, w, 120, 14, ['#e3a92c', LAPIS, LEAF]); vine(c, 0, w, 390, 14, ['#e3a92c', LAPIS, LEAF]); }));
  const at = (id, m, geo) => drawn(geo ?? new THREE.BoxGeometry(...LAYOUT[id].size), m, LAYOUT[id].pos);
  at('door', plank); k.ball(0.06, gold, [0.45, 1.05, -ROOM + 0.17]); at('keypad', flat(LAPIS)); for (let i = 0; i < 6; i++) k.ball(0.028, gold, [0.92 + (i % 2) * 0.16, 1.18 + Math.floor(i / 2) * 0.12, -ROOM + 0.1]);
  at('desk', flat('#c98d4e')); at('shelf', flat('#c98d4e')); at('crate', flat(LAPIS)); at('crate2', gold);
  [LAPIS, LEAF, RED].forEach((c, i) => { drawn(new THREE.CylinderGeometry(0.08, 0.09, 0.16, 14), flat('#e9dcc0'), [-ROOM + 0.2, 2.03, -1.55 + i * 0.35]); k.cyl(0.07, 0.07, 0.02, flat(c), [-ROOM + 0.2, 2.115, -1.55 + i * 0.35]); });
  // the margin's snail, grown up: it minds the corner
  const snail = new THREE.Group(); drawn(new THREE.CapsuleGeometry(0.16, 0.9, 6, 16), flat('#e2c48f'), [0, 0.16, 0], snail).rotation.z = Math.PI / 2;
  drawn(new THREE.SphereGeometry(0.42, 24, 18), flat('#fff', k.tex(256, 256, (c, w, h) => { c.fillStyle = PINK; c.fillRect(0, 0, w, h); c.strokeStyle = RED; c.lineWidth = 11; c.beginPath(); for (let a = 0; a < 22; a += 0.1) c.lineTo(w / 4 + Math.cos(a) * a * 4.6, h / 2 + Math.sin(a) * a * 4.6); c.stroke(); c.beginPath(); for (let a = 0; a < 22; a += 0.1) c.lineTo(w * 0.75 + Math.cos(a) * a * 4.6, h / 2 + Math.sin(a) * a * 4.6); c.stroke(); })), [-0.1, 0.6, 0], snail).scale.z = 0.62;
  drawn(new THREE.CapsuleGeometry(0.13, 0.3, 6, 14), flat('#e2c48f'), [0.58, 0.42, 0], snail); for (const z of [-0.07, 0.07]) { drawn(new THREE.CylinderGeometry(0.015, 0.02, 0.24, 8), flat('#e2c48f'), [0.62, 0.78, z], snail); k.ball(0.03, flat(INK), [0.62, 0.92, z], snail); } snail.position.set(-3.0, 0, -2.9); snail.rotation.y = -0.5; scene.add(snail);
  k.clue(gold, (c, w, h) => { vellum(c, w, h); vine(c, 0, w, 38, 10); vine(c, 0, w, h - 32, 10); k.text(c, k.CLUE, w / 2, h / 2 + 4, '104px "Uncial Antiqua"', RED); });
  // players: robed figures in paint colors with a little gold halo of a hat brim and a dot-eyed face
  k.players(PAGE_PLAYERS.map((c) => flat(c)), (g, i) => {
    const e = k.add(new THREE.CapsuleGeometry(0.3, 0.9, 6, 24), line, [0, 0, 0], g); e.scale.set(1.06, 1.025, 1.06);
    drawn(new THREE.SphereGeometry(0.2, 20, 14), flat('#f3d3ae'), [0, 0.4, 0.2], g).scale.set(1, 0.95, 0.72); k.eyes(g, flat(INK), { y: 0.43, r: 0.024, gap: 0.07, z: 0.34 }); k.box([0.09, 0.016, 0.01], flat(INK), [0, 0.32, 0.332], g);
    const brim = k.add(new THREE.TorusGeometry(0.3, 0.035, 10, 32), gold, [0, 0.62, 0], g); brim.rotation.x = Math.PI / 2 - 0.15; drawn(new THREE.ConeGeometry(0.2, 0.3, 16), flat(PAGE_PLAYERS[(i + 1) % 3]), [0, 0.8, 0], g);
    const belt = k.add(new THREE.TorusGeometry(0.305, 0.025, 8, 28), gold, [0, -0.1, 0], g); belt.rotation.x = Math.PI / 2;
  });
  return { key: k.place('key', gold), render: () => ctx.renderer.render(scene, camera) };
}
