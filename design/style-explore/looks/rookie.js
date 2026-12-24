import * as THREE from 'three';
import { ROOM, H } from '../shared.js';
import { kit } from './kit.js';

// Rookie Card: the back end of a small-town field house in January 1993. Honey-colored parquet, glazed brick in teal
// with an orange line round it, felt pennants, a dot-lamp scoreboard, and players who look like they'd stay in
// mint condition if nobody touched them. Bright, square and a bit proud. (Built as map 25, The Long Time-Out.)
const ORANGE = '#f0671a', TEAL = '#0b7f7d', PURPLE = '#4d2c91', GOLD = '#ffc531', CARD = '#fffdf6', INK = '#1c1a36';
export const ROOKIE_PLAYERS = [ORANGE, TEAL, PURPLE];

export function buildRookie(ctx) {
  const { scene } = ctx, k = kit(ctx, { exposure: 1.02, env: 0.3 });
  scene.background = new THREE.Color('#f3dfc0');
  // the court: parquet, a painted key and its lines
  const court = k.tex(2048, 2048, (c, w, h) => {
    const n = 16, s = w / n, tone = ['#e9b878', '#e2ad69', '#efc489', '#dba25d']; let seed = 9; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let q = 0; q < 5; q++) { c.fillStyle = tone[Math.floor(rnd() * 4)]; if ((i + j) % 2) c.fillRect(i * s, j * s + (q * s) / 5, s, s / 5 + 1); else c.fillRect(i * s + (q * s) / 5, j * s, s / 5 + 1, s); c.strokeStyle = 'rgba(120,70,20,0.22)'; c.lineWidth = 2; c.strokeRect(i * s, j * s, s, s); }
    c.fillStyle = TEAL; c.fillRect(w * 0.3, 0, w * 0.4, h * 0.56); c.strokeStyle = '#ffffff'; c.lineWidth = 16; c.strokeRect(w * 0.3, -20, w * 0.4, h * 0.56 + 20); c.beginPath(); c.arc(w / 2, h * 0.56, w * 0.2, 0, 7); c.stroke(); c.beginPath(); c.arc(w / 2, 0, w * 0.47, 0, Math.PI); c.stroke();
  });
  k.floor(k.std('#ffffff', { map: court, roughness: 0.42 }));
  k.ceiling(k.std('#ffffff', { roughness: 0.8, map: k.tex(1024, 1024, (c, w, h) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#c98a4e' : '#bf7f43'; c.fillRect((i * w) / 16, 0, w / 16, h); c.fillStyle = 'rgba(70,35,10,0.35)'; c.fillRect((i * w) / 16, 0, 4, h); } }) }));
  // glazed brick below, painted block above, and the line round the room
  const brick = k.std('#ffffff', { roughness: 0.55, map: k.tex(2048, 768, (c, w, h) => {
    let seed = 4; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, split = h * 0.56;
    c.fillStyle = '#d9c4a0'; c.fillRect(0, 0, w, h); for (let r = 0; r < 6; r++) for (let i = -1; i < 14; i++) { const v = Math.floor(rnd() * 12); c.fillStyle = `rgb(${234 - v},${215 - v},${182 - v})`; c.fillRect(i * 156 + (r % 2) * 78 + 3, (r * split) / 6 + 3, 150, split / 6 - 6); }
    c.fillStyle = '#075957'; c.fillRect(0, split, w, h - split); for (let r = 0; r < 5; r++) for (let i = -1; i < 14; i++) { const v = Math.floor(rnd() * 14); c.fillStyle = `rgb(${11 + v},${127 - v},${120 - v})`; c.fillRect(i * 156 + (r % 2) * 78 + 3, split + (r * (h - split)) / 5 + 3, 150, (h - split) / 5 - 6); }
  }) });
  for (const s of ['back', 'left', 'right', 'front']) { k.wall(s, brick); k.trim(s, 1.34, 0.11, 0.05, k.std(ORANGE)); k.trim(s, 0.05, 0.1, 0.06, k.std(INK)); }
  // steel across the roof
  const steel = k.std('#2f9c96', { roughness: 0.5 }), dark = k.std(INK), white = k.std('#fbf7ee'), wood = k.std('#d59a5c');
  for (const z of [-2.2, 0.9]) { k.box([ROOM * 2, 0.08, 0.1], steel, [0, 2.93, z]); k.box([ROOM * 2, 0.06, 0.08], steel, [0, 2.62, z]); for (let i = 0; i < 8; i++) { const o = k.cyl(0.02, 0.02, 0.64, steel, [-ROOM + 0.5 + i, 2.77, z]); o.rotation.z = i % 2 ? 1.0 : -1.0; } }
  for (const x of [-1.9, 1.9]) { k.cyl(0.03, 0.03, 0.22, dark, [x, 2.88, -0.7]); k.cyl(0.12, 0.26, 0.16, white, [x, 2.7, -0.7]); k.cyl(0.22, 0.22, 0.02, k.lit('#fff3d2', 1.4), [x, 2.615, -0.7]); k.lamp('#fff0d4', 7, [x, 2.4, -0.7], 7); }
  // the scoreboard: lamps behind a black board, exactly as they were left
  const FONT = { 0: '01110100011001110101110011000101110', 2: '01110100010000100010001000100011111', 3: '11111000100010000010000011000101110', 4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110' };
  const lamps = (c, str, x, y, u, col) => { [...str].forEach((ch, n) => { for (let i = 0; i < 35; i++) { c.beginPath(); c.arc(x + n * u * 6.4 + (i % 5) * u, y + Math.floor(i / 5) * u, u * 0.36, 0, 7); c.fillStyle = FONT[ch]?.[i] === '1' ? col : '#272c33'; c.fill(); } }); };
  k.box([1.92, 0.84, 0.1], k.std(ORANGE), [-2.3, 2.18, -ROOM + 0.05]); k.plane(1.82, 0.74, new THREE.MeshBasicMaterial({ map: k.tex(1400, 570, (c, w, h) => { c.fillStyle = '#10151b'; c.fillRect(0, 0, w, h); k.text(c, 'HOME', 240, 70, '56px Graduate', '#f6efe0'); k.text(c, 'GUEST', w - 240, 70, '56px Graduate', '#f6efe0'); lamps(c, '52', 85, 160, 30, '#ffd257'); lamps(c, '53', w - 400, 160, 30, '#ffd257'); lamps(c, '04', w / 2 - 110, 150, 20, '#ff6a4a'); k.text(c, 'TIME-OUT', w / 2, 420, '44px Graduate', '#ff9c5a'); k.text(c, 'PERCOLATORS', 240, 500, '700 34px Archivo', '#8fe6bf'); k.text(c, 'TYPEWRITERS', w - 240, 500, '700 34px Archivo', '#c6a9ff'); }) }), [-2.3, 2.18, -ROOM + 0.105]);
  // felt pennants on a string
  const felt = (x, y, z, ry, col, year) => { const s = new THREE.Shape([[-0.17, 0], [0.17, 0], [0, -0.44]].map((p) => new THREE.Vector2(...p))), o = k.add(new THREE.ShapeGeometry(s), k.std(col, { side: THREE.DoubleSide, roughness: 0.9 }), [x, y, z]); o.rotation.y = ry; const t = k.plane(0.26, 0.1, new THREE.MeshBasicMaterial({ transparent: true, map: k.tex(256, 100, (c) => k.text(c, year, 128, 52, '74px Graduate', '#fffdf6')) }), [x + Math.sin(ry) * 0.008, y - 0.09, z + Math.cos(ry) * 0.008], ry); t.castShadow = false; };
  for (let i = 0; i < 6; i++) felt(1.35 + i * 0.44, 2.5, -ROOM + 0.03, 0, [ORANGE, PURPLE, GOLD, TEAL][i % 4], String(1951 + i * 2)); k.box([2.7, 0.012, 0.012], white, [2.45, 2.5, -ROOM + 0.03]);
  for (let i = 0; i < 6; i++) felt(-ROOM + 0.03, 2.5, 0.2 + i * 0.5, Math.PI / 2, [PURPLE, ORANGE, TEAL, GOLD][i % 4], String(1950 + i * 2)); k.box([0.012, 0.012, 3.2], white, [-ROOM + 0.03, 2.5, 1.4]);
  // a hoop over the door, for the socks
  const door = k.std(ORANGE, { roughness: 0.5 }); k.place('door', door); k.box([1.42, 0.12, 0.16], wood, [0, 2.27, -ROOM + 0.07]); for (const x of [-0.66, 0.66]) k.box([0.12, 2.24, 0.16], wood, [x, 1.12, -ROOM + 0.07]); k.box([0.86, 0.62, 0.02], white, [0, 1.42, -ROOM + 0.13]).castShadow = false;
  k.plane(0.82, 0.58, new THREE.MeshBasicMaterial({ map: k.tex(660, 464, (c, w, h) => { c.fillStyle = CARD; c.fillRect(0, 0, w, h); c.strokeStyle = '#c3431a'; c.lineWidth = 10; c.strokeRect(18, 18, w - 36, h - 36); ['NOBODY GOES', 'OUT UNTIL', 'ONE SHOT IS IN'].forEach((l, i) => k.text(c, l, w / 2, 120 + i * 112, '64px Graduate', '#c3431a')); }) }), [0, 1.42, -ROOM + 0.142]);
  k.box([0.95, 0.56, 0.04], white, [0, 2.62, -ROOM + 0.05]); k.box([0.36, 0.03, 0.01], door, [0, 2.7, -ROOM + 0.075]); k.box([0.36, 0.03, 0.01], door, [0, 2.48, -ROOM + 0.075]); for (const x of [-0.17, 0.17]) k.box([0.03, 0.24, 0.01], door, [x, 2.59, -ROOM + 0.075]);
  const rim = k.add(new THREE.TorusGeometry(0.17, 0.016, 10, 40), door, [0, 2.44, -ROOM + 0.27]); rim.rotation.x = Math.PI / 2; k.turned([[0.165, 0], [0.13, -0.2], [0.105, -0.34]], k.std('#ffffff', { side: THREE.DoubleSide, transparent: true, map: k.tex(256, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#ffffff'; c.lineWidth = 7; for (let i = -4; i < 14; i++) { c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32 + 128, h); c.moveTo(i * 32, 0); c.lineTo(i * 32 - 128, h); c.stroke(); } }) }), [0, 2.44, -ROOM + 0.27]);
  k.place('keypad', dark); for (let i = 0; i < 4; i++) k.box([0.22, 0.05, 0.02], k.std(i % 2 ? TEAL : ORANGE), [1.0, 1.42 - i * 0.08, -ROOM + 0.1]);
  // basketballs, wherever there's room
  const skin = k.std('#ffffff', { roughness: 0.75, map: k.tex(1024, 512, (c, w, h) => { c.fillStyle = '#e8762c'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(150,60,10,0.25)'; for (let i = 0; i < 2600; i++) c.fillRect((i * 379) % w, (i * 197) % h, 3, 3); c.strokeStyle = '#2b1a12'; c.lineWidth = 9; c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); for (const x of [0, w / 2, w]) { c.moveTo(x, 0); c.lineTo(x, h); } for (const x of [w / 4, (3 * w) / 4]) { c.moveTo(x + 100, h / 2); c.ellipse(x, h / 2, 100, h * 0.36, 0, 0, 7); } c.stroke(); }) });
  const bb = (pos, ry = 0) => { const o = k.ball(0.12, skin, pos); o.rotation.set(0.5, ry, 0.35); return o; };
  bb([0.55, 0.12, 0.7], 0.6); bb([-1.15, 0.12, -2.9], 2.1); bb([3.4, 0.12, 0.35], 1.2);
  k.place('desk', k.std(PURPLE, { roughness: 0.5 })); k.box([1.75, 0.05, 0.95], wood, [-2.5, 0.8, 1.5]).position.y = 0.785; k.place('shelf', wood); for (let i = 0; i < 3; i++) bb([-ROOM + 0.21, 2.06, -1.58 + i * 0.37], i * 1.3);
  k.place('crate', k.std(TEAL, { roughness: 0.6 })); k.plane(0.6, 0.24, new THREE.MeshBasicMaterial({ map: k.tex(360, 144, (c, w, h) => { c.fillStyle = GOLD; c.fillRect(0, 0, w, h); k.text(c, 'SOCKS', w / 2, h / 2 + 4, '84px Graduate', INK); }) }), [2.6, 0.38, -1.845]); k.place('crate2', k.std(ORANGE, { roughness: 0.6 }));
  // a big foil card on the left wall, with nobody on it yet
  const foil = k.tex(700, 980, (c, w, h) => { c.fillStyle = ORANGE; c.fillRect(0, 0, w, h); const g = c.createLinearGradient(0, 0, w, h); ['#ffd45e', '#ff9b52', '#ff7f8f', '#b98af0', '#6fc7ee', '#8fe6bf', '#ffe07a'].forEach((q, i) => g.addColorStop(i / 6, q)); c.fillStyle = CARD; c.fillRect(40, 40, w - 80, h - 80); c.fillStyle = g; c.fillRect(60, 60, w - 120, 700); c.save(); c.globalAlpha = 0.25; c.strokeStyle = '#ffffff'; c.lineWidth = 16; for (let i = 0; i < 16; i++) { c.beginPath(); c.moveTo(60 + i * 50, 760); c.lineTo(160 + i * 50, 60); c.stroke(); } c.restore(); c.fillStyle = PURPLE; c.beginPath(); c.roundRect(w / 2 - 120, 330, 240, 460, 120); c.fill(); c.fillStyle = CARD; c.fillRect(60, 760, w - 120, 20); k.text(c, '?', w / 2, 560, '190px Graduate', '#ffffff'); k.text(c, 'YOUR NAME', w / 2, 846, '76px Graduate', PURPLE); k.text(c, 'ROOKIE · 1993', w / 2, 910, '700 36px Archivo', '#b8420a'); });
  k.box([0.03, 1.02, 0.74], white, [-ROOM + 0.02, 1.98, 0.95].map((v, i) => (i === 1 ? 1.72 : v))); k.plane(0.7, 0.98, new THREE.MeshBasicMaterial({ map: foil }), [-ROOM + 0.04, 1.72, 0.95], Math.PI / 2);
  k.clue(wood, (c, w, h) => { c.fillStyle = '#26493c'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 4; c.beginPath(); c.arc(w, h / 2, 110, 0, 7); c.moveTo(24, 24); c.lineTo(w - 24, 24); c.moveTo(24, h - 24); c.lineTo(w - 24, h - 24); c.stroke(); k.text(c, k.CLUE, w / 2 - 10, h / 2 + 4, '92px Graduate', '#ffffff'); });
  scene.add(new THREE.HemisphereLight('#fff6e6', '#c08a56', 1.15)); k.sun('#fff0d8', 1.5, [2.5, 7, 4]);
  // players: a sweatband, a shirt with a number and piping, shorts, clean white shoes
  k.players(ROOKIE_PLAYERS.map((c) => k.std(c, { roughness: 0.5 })), (g, i) => {
    const c = k.std(ROOKIE_PLAYERS[i], { roughness: 0.5 }), deep = k.std(new THREE.Color(ROOKIE_PLAYERS[i]).multiplyScalar(0.55), { roughness: 0.6 });
    k.cyl(0.318, 0.322, 0.44, white, [0, 0.0, 0], g, 40); for (const y of [0.225, -0.225]) { const r = k.add(new THREE.TorusGeometry(0.322, 0.013, 8, 48), deep, [0, y, 0], g); r.rotation.x = Math.PI / 2; } k.turned([[0.325, -0.22], [0.385, -0.5], [0.345, -0.51]], deep, [0, 0, 0], g); const hem = k.add(new THREE.TorusGeometry(0.385, 0.012, 8, 48), white, [0, -0.5, 0], g); hem.rotation.x = Math.PI / 2;
    const band = k.add(new THREE.TorusGeometry(0.305, 0.026, 10, 48), white, [0, 0.5, 0], g); band.rotation.x = Math.PI / 2; band.scale.z = 1.3; k.eyes(g, dark); for (const s of [-1, 1]) { k.ball(0.085, c, [s * 0.4, -0.06, 0.06], g); const cuff = k.add(new THREE.TorusGeometry(0.07, 0.02, 8, 24), white, [s * 0.385, 0.01, 0.055], g); cuff.rotation.x = Math.PI / 2; const shoe = k.ball(0.12, white, [s * 0.14, -0.69, 0.07], g); shoe.scale.set(0.95, 0.5, 1.35); }
    const n = new THREE.Mesh(new THREE.CylinderGeometry(0.327, 0.327, 0.32, 24, 1, true, -0.5, 1), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.7, map: k.tex(256, 256, (x) => k.text(x, ['23', '41', '10'][i], 128, 134, '170px Graduate', ROOKIE_PLAYERS[i])) })); n.position.y = 0.0; g.add(n);
  });
  return { key: k.place('key', k.std(GOLD, { metalness: 0.5, roughness: 0.3 })) };
}
