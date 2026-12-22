import * as THREE from 'three';
import { ROOM, H } from '../shared.js';
import { kit } from './kit.js';

// Ugly Sweater: a December evening where everything is knitted. The walls are loud sweaters, the
// tree is cable knit with a pom-pom on top, snow is loose fluff, and string lights hang from
// yarn. Cocoa, gift wrap, mittens and a slightly unraveled reindeer. Only buttons, mugs, bulbs
// and ribbon aren't wool.
const RED = '#c8323c', PINE = '#1f6b57', CREAM = '#fbf1de', BERRY = '#e8527a', ICE = '#a9dbe6', GOLD = '#f2b134', NIGHT = '#28345f', COCOA = '#6e4430';
export const KNIT_PLAYERS = [RED, '#2f8fb0', GOLD];

// Little pictures, one letter per stitch: r red, w cream, g green, p pink, b ice blue, y yellow, n navy, c cocoa
const INKS = { r: RED, w: CREAM, g: PINE, p: BERRY, b: ICE, y: GOLD, n: NIGHT, c: COCOA };
const FLAKE = ['....w....', '.w..w..w.', '..w.w.w..', '...www...', 'wwwwwwwww', '...www...', '..w.w.w..', '.w..w..w.', '....w....'];
const DEER = ['c.c....', 'ccc....', '.c.....', 'ccc....', 'rcc...c', '..ccccc', '..ccccc', '..c...c', '..c...c'];
const FIR = ['...g...', '..ggg..', '..ggg..', '.ggggg.', '.gpgyg.', 'ggggggg', 'gyggpgg', '...c...', '...c...'];
const MUG = ['.w..w..', '..w..w.', '.......', 'rrrrr..', 'rwrwrrr', 'rrrrr.r', 'rwrwrrr', 'rrrrr..', '.rrr...'];

export function buildKnit(ctx) {
  const { scene } = ctx, k = kit(ctx, { exposure: 1.0, env: 0.32 }), R = Math.random;
  scene.background = new THREE.Color(NIGHT); scene.fog = new THREE.Fog('#3a4878', 13, 42);
  scene.add(new THREE.HemisphereLight('#ffe9d2', '#a07c98', 1.7)); k.sun('#ffe2ba', 1.7, [3.5, 6.5, 4.5]);

  // ---------------- knitting ----------------
  // cols x rows stitches; ink(x, y) gives each stitch's color. Two slanted loops make one stitch.
  const S = 16, shade = (c, l) => `#${new THREE.Color(c).offsetHSL(0, 0, l).getHexString()}`;
  const knit = (cols, rows, ink, rx = 1, ry = 1) => {
    const draw = (bump) => (c, w, h) => {
      c.fillStyle = bump ? '#111' : '#3a2430'; c.fillRect(0, 0, w, h); const sx = w / cols, sy = h / rows;
      for (let y = -1; y <= rows; y++) for (let x = 0; x < cols; x++) { const col = ink(x, (y + rows) % rows); for (const s of [-1, 1]) { c.save(); c.translate((x + 0.5 + s * 0.235) * sx, (y + 0.5) * sy); c.rotate(-s * 0.52); const g = c.createLinearGradient(-sx * 0.26, 0, sx * 0.26, 0); if (bump) { g.addColorStop(0, '#444'); g.addColorStop(0.5, '#fff'); g.addColorStop(1, '#444'); } else { g.addColorStop(0, shade(col, -0.1)); g.addColorStop(0.45, shade(col, 0.035)); g.addColorStop(1, shade(col, -0.12)); } c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, sx * 0.29, sy * 0.76, 0, 0, 7); c.fill(); if (!bump) { c.strokeStyle = shade(col, -0.16); c.globalAlpha = 0.4; c.lineWidth = 1; c.beginPath(); c.moveTo(-sx * 0.06, -sy * 0.55); c.lineTo(sx * 0.06, sy * 0.55); c.stroke(); } c.restore(); } }
    };
    return k.std('#fff', { map: k.tex(cols * S, rows * S, draw(false), rx, ry), bumpMap: k.tex(cols * S, rows * S, draw(true), rx, ry), bumpScale: 2.2, roughness: 1 });
  };
  const plain = (color, rx = 1, ry = 1) => knit(12, 12, () => color, rx, ry);
  const stamp = (art, ox, oy, x, y) => { const q = art[y - oy]?.[x - ox]; return q && q !== '.' ? INKS[q] : null; };
  // a sweater: bands of zigzag and pictures. width in stitches repeats every `cols`
  const sweater = (base, art, { cols = 44, rows = 40, band = CREAM, second = PINE, rx = 2, ry = 1 } = {}) => knit(cols, rows, (x, y) => {
    if (y < 2 || (y >= 35 && y < 37)) return band;
    if (y >= 3 && y < 7) { const z = Math.abs(((x + 2) % 4) - 2); return z === y - 3 || z === y - 4 ? band : second; }
    if (y >= 30 && y < 34) return (x + (y % 2 ? 0 : 2)) % 4 < 2 ? second : band;
    if (y >= 37) return second;
    if (y === 9 || y === 28) return x % 4 === 0 ? band : base;
    for (let i = 0; i < 4; i++) { const pic = art[i % art.length], hit = stamp(pic, i * 11 + (pic[0].length > 8 ? 1 : 2), 14, x, y); if (hit) return hit; }
    return (x + y * 3) % 11 === 0 && (y < 12 || y > 25) ? band : base;
  }, rx, ry);
  const cream = plain(CREAM, 2, 2), red = plain(RED, 2, 2), pine = plain(PINE, 2, 2), ice = plain(ICE, 2, 2), gold = plain(GOLD, 2, 2), berry = plain(BERRY, 2, 2), cocoa = plain(COCOA, 2, 2), navy = plain(NIGHT, 2, 2);
  const gloss = (c) => k.std(c, { roughness: 0.25 }), satin = (c) => k.std(c, { roughness: 0.35, metalness: 0.15 });
  const fuzz = (r, m, pos, parent) => { const g = new THREE.IcosahedronGeometry(r, 4), p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 210 + v.y * 90) * Math.sin(v.y * 230 + v.z * 70) * Math.sin(v.z * 190 + v.x * 60); v.multiplyScalar(1 + n * 0.17); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return k.add(g, m, pos, parent); };
  const wool = (c) => k.std(c, { roughness: 1 });

  // ---------------- the room ----------------
  k.floor(knit(48, 48, (x, y) => { const a = (x + y) % 12, b = (x - y + 48) % 12; return a === 0 || b === 0 ? CREAM : (Math.floor((x + y) / 12) + Math.floor((x - y + 48) / 12)) % 2 ? '#b32c37' : '#c53a44'; }, 2.4, 2.4));
  k.wall('back', sweater(NIGHT, [FLAKE], { second: '#3f8fb0' })); k.wall('left', sweater('#24705d', [DEER, FIR], { second: RED })); k.wall('right', sweater(RED, [FIR, FLAKE], { second: PINE })); k.wall('front', sweater(BERRY, [MUG, FLAKE], { second: NIGHT }));
  k.ceiling(plain('#39477c', 8, 8));
  const rib = knit(4, 6, (x) => (x % 2 ? CREAM : '#e7d8bd'), 24, 1); for (const s of ['back', 'left', 'right', 'front']) { k.trim(s, 0.11, 0.22, 0.08, rib); k.trim(s, 2.93, 0.16, 0.1, rib); }
  // the window: a snowy street of knitted houses
  k.plane(1.75, 1.25, new THREE.MeshBasicMaterial({ map: k.tex(1024, 730, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1d2850'); g.addColorStop(1, '#6d78ad'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#fdf6e4'; c.beginPath(); c.arc(840, 130, 52, 0, 7); c.fill(); for (const [x, y, ww, hh, col, roof] of [[60, 330, 200, 300, '#c8485a', '#fbf1de'], [290, 270, 230, 360, '#d99a3c', '#fbf1de'], [560, 350, 190, 280, '#3f8f86', '#fbf1de'], [770, 300, 220, 330, '#a8567f', '#fbf1de']]) { c.fillStyle = col; c.fillRect(x, y, ww, hh); c.fillStyle = roof; c.beginPath(); c.moveTo(x - 24, y + 12); c.lineTo(x + ww / 2, y - 100); c.lineTo(x + ww + 24, y + 12); c.fill(); c.fillStyle = '#ffd98a'; for (const a of [0.2, 0.6]) for (const b of [0.16, 0.5]) { c.beginPath(); c.roundRect(x + ww * a, y + hh * b, ww * 0.2, hh * 0.18, 8); c.fill(); } } c.fillStyle = '#eef3fb'; c.beginPath(); c.moveTo(0, 610); c.bezierCurveTo(260, 550, 520, 660, 1024, 580); c.lineTo(1024, 730); c.lineTo(0, 730); c.fill(); for (let i = 0; i < 130; i++) { c.fillStyle = `rgba(255,255,255,${0.4 + R() * 0.6})`; c.beginPath(); c.arc(R() * w, R() * h, 2 + R() * 6, 0, 7); c.fill(); } }) }), [-2.35, 1.72, -ROOM + 0.05]);
  for (const [w, h, x, y] of [[1.95, 0.13, 0, 0.68], [1.95, 0.13, 0, -0.68], [0.13, 1.45, -0.92, 0], [0.13, 1.45, 0.92, 0], [0.06, 1.3, 0, 0], [1.8, 0.06, 0, 0]]) k.box([w, h, 0.09], cream, [-2.35 + x, 1.72 + y, -ROOM + 0.07]); for (let i = 0; i < 7; i++) { const f = fuzz(0.1 + R() * 0.05, wool('#ffffff'), [-3.15 + i * 0.27, 1.13, -ROOM + 0.14]); f.scale.y = 0.55; }

  // the door is one enormous present
  k.place('door', knit(24, 44, (x, y) => ((x + y) % 8 < 4 ? '#2a7f69' : '#23705c'), 1, 1)); const bow = satin(GOLD); k.box([0.2, 2.2, 0.04], bow, [-0.18, 1.1, -ROOM + 0.13]); k.box([1.2, 0.2, 0.045], bow, [0, 1.32, -ROOM + 0.13]);
  const ribbon = (x, y, z, s, m, parent) => { const g = new THREE.Group(); for (const d of [-1, 1]) { const l = k.add(new THREE.TorusGeometry(0.13, 0.045, 10, 26), m, [d * 0.15, 0.05, 0], g); l.scale.set(1.15, 0.72, 0.7); l.rotation.z = d * 0.35; const t = k.box([0.075, 0.26, 0.02], m, [d * 0.09, -0.15, 0], g); t.rotation.z = d * 0.42; } k.ball(0.062, m, [0, 0.02, 0.02], g); g.position.set(x, y, z); g.scale.setScalar(s); (parent ?? scene).add(g); return g; }; ribbon(-0.18, 1.35, -ROOM + 0.2, 1.7, bow); k.ball(0.06, gloss(RED), [0.47, 1.02, -ROOM + 0.17]);
  for (const x of [-0.7, 0.7]) k.box([0.17, 2.4, 0.13], red, [x, 1.2, -ROOM + 0.06]); k.box([1.57, 0.17, 0.13], red, [0, 2.32, -ROOM + 0.06]);
  k.place('keypad', cream); for (let i = 0; i < 9; i++) { const b = k.cyl(0.031, 0.031, 0.02, gloss([RED, GOLD, '#2f8fb0'][i % 3]), [0.91 + (i % 3) * 0.09, 1.2 + Math.floor(i / 3) * 0.1, -ROOM + 0.1]); b.rotation.x = Math.PI / 2; }

  // string lights on yarn, all round
  const BULBS = [RED, GOLD, '#46c08a', BERRY, '#58b7e0'], bulbs = []; const yarn = k.std('#f7ead0', { roughness: 1 });
  const string = (a, b, sag, n) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), M = A.clone().lerp(B, 0.5); M.y -= sag * 2; const c = new THREE.QuadraticBezierCurve3(A, M, B); k.add(new THREE.TubeGeometry(c, 40, 0.013, 6), yarn); for (let i = 0; i < n; i++) { const p = c.getPoint((i + 0.5) / n), m = k.lit(BULBS[i % 5], 1.15); k.cyl(0.022, 0.026, 0.05, pine, [p.x, p.y - 0.03, p.z]); const o = k.ball(0.052, m, [p.x, p.y - 0.1, p.z]); o.scale.y = 1.35; bulbs.push([m, new THREE.Color(BULBS[i % 5]), i]); } };
  for (const [a, b] of [[[-4, 2.84, -3.86], [-0.9, 2.84, -3.86]], [[-0.9, 2.84, -3.86], [2.0, 2.84, -3.86]], [[2.0, 2.84, -3.86], [4, 2.84, -3.86]], [[-3.88, 2.84, -4], [-3.88, 2.84, 0]], [[-3.88, 2.84, 0], [-3.88, 2.84, 4]], [[3.88, 2.84, -4], [3.88, 2.84, 0]], [[3.88, 2.84, 0], [3.88, 2.84, 4]]]) string(a, b, 0.2, 9);

  // the tree: five knitted skirts, and a pom-pom where the pom-pom goes
  const tree = new THREE.Group(); k.cyl(0.13, 0.15, 0.4, cocoa, [0, 0.2, 0], tree); const cable = knit(24, 14, (x, y) => ((x % 6 === 0) ? '#3f9a7c' : y > 11 ? CREAM : (x + y) % 6 < 3 ? '#27806a' : '#216f5b'), 2, 1);
  for (let i = 0; i < 5; i++) { const r = 1.02 - i * 0.17, y = 0.36 + i * 0.4, pts = []; for (let j = 0; j <= 14; j++) { const t = j / 14; pts.push(new THREE.Vector2(r * (1 - t) ** 0.8 + 0.03, y + t * 0.72 + (t < 0.08 ? 0.03 : 0))); } k.add(new THREE.LatheGeometry(pts, 40), cable, [0, 0, 0], tree); const hem = k.add(new THREE.TorusGeometry(r + 0.01, 0.045, 10, 44), cream, [0, y + 0.015, 0], tree); hem.rotation.x = Math.PI / 2; for (let j = 0; j < 9 - i; j++) { const a = j / (9 - i) * 6.283 + i, q = 0.82 * r; (j % 3 ? k.ball(0.062, gloss(BULBS[(j + i) % 5]), [Math.cos(a) * q, y + 0.17, Math.sin(a) * q], tree) : fuzz(0.075, wool([CREAM, ICE][j % 2]), [Math.cos(a) * q, y + 0.17, Math.sin(a) * q], tree)); } }
  fuzz(0.17, wool('#fff6e2'), [0, 2.63, 0], tree); tree.position.set(2.75, 0, -3.0); tree.scale.setScalar(0.98); scene.add(tree); k.lamp('#ffcf8a', 2.6, [1.9, 1.5, -1.9], 4.5);
  // presents where the crates go
  const wrap = [knit(20, 20, (x, y) => (stamp(FLAKE, 5, 5, x, y) ?? '#58a7c4'), 1, 1), knit(16, 16, (x) => (x % 4 < 2 ? RED : CREAM), 1, 1)]; const gift = (size, [x, y, z], m, rib2) => { const [w, h, d] = size; k.box(size, m, [x, y, z]); k.box([w + 0.012, h + 0.012, 0.1], rib2, [x, y, z]); k.box([0.1, h + 0.012, d + 0.012], rib2, [x, y, z]); ribbon(x, y + h / 2 + 0.06, z, 0.85, rib2); };
  gift([0.7, 0.7, 0.7], [1.75, 0.35, -2.0], wrap[0], satin(RED)); gift([0.46, 0.42, 0.46], [3.45, 0.21, -1.75], wrap[1], satin(PINE)); gift([0.5, 0.5, 0.5], [1.8, 0.95, -2.05], knit(16, 16, (x, y) => ((x >> 1) + (y >> 1)) % 2 ? PINE : '#2d8a70', 1, 1), satin(GOLD));

  // cocoa on the desk, with fluff for marshmallows; a mitten, and a ball of yarn with needles
  k.box([1.75, 0.09, 0.95], cocoa, [-2.5, 0.765, 1.5]); for (const [x, z] of [[-3.2, 1.2], [-1.8, 1.2], [-3.2, 1.8], [-1.8, 1.8]]) k.cyl(0.06, 0.05, 0.73, cocoa, [x, 0.365, z]); const mug = (x, z, c, y = 0.81) => { k.turned([[0, 0], [0.075, 0], [0.085, 0.16], [0.075, 0.16], [0.066, 0.03], [0, 0.03]], gloss(c), [x, y, z]); k.cyl(0.074, 0.074, 0.01, k.std('#5a3020', { roughness: 0.3 }), [x, y + 0.135, z]); k.add(new THREE.TorusGeometry(0.045, 0.013, 8, 20), gloss(c), [x + 0.1, y + 0.085, z]); for (const [a, b] of [[-0.03, 0.02], [0.025, -0.02], [0.01, 0.035]]) k.ball(0.026, wool('#fffaf0'), [x + a, y + 0.15, z + b]); }; mug(-1.95, 1.3, RED); mug(-3.1, 1.35, '#2f8fb0');
  const skein = (x, y, z, r, c) => { k.ball(r * 0.95, wool(c), [x, y, z]); for (let i = 0; i < 26; i++) { const t = k.add(new THREE.TorusGeometry(r, r * 0.07, 6, 30), wool(shade(c, (i % 3 - 1) * 0.035)), [x, y, z]); t.rotation.set(i * 1.9, i * 0.83, i * 0.4); } }; skein(-3.35, 0.27, -0.1, 0.25, BERRY); skein(-2.95, 0.17, 0.28, 0.16, GOLD); for (const d of [-1, 1]) { const n = k.cyl(0.014, 0.006, 0.8, k.std('#e8c48a', { roughness: 0.5 }), [-3.35 + d * 0.06, 0.62, -0.1]); n.rotation.z = d * 0.3; k.ball(0.03, gloss(RED), [-3.35 - d * 0.06, 1.0, -0.1]); }
  // the shelf, with mittens and stockings hanging under it
  k.place('shelf', cocoa); for (let i = 0; i < 6; i++) { const f = fuzz(0.09, wool('#fff'), [-ROOM + 0.2, 1.965, -1.7 + i * 0.2]); f.scale.y = 0.5; } for (const [z, c, trimC] of [[-1.55, red, cream], [-1.15, gold, pine], [-0.8, ice, berry]]) { k.box([0.12, 0.34, 0.17], c, [-ROOM + 0.22, 1.66, z]); const toe = k.add(new THREE.CapsuleGeometry(0.07, 0.13, 6, 14), c, [-ROOM + 0.22, 1.47, z + 0.075]); toe.rotation.x = Math.PI / 2; k.box([0.15, 0.09, 0.2], trimC, [-ROOM + 0.22, 1.83, z]); }

  // the clue: a sampler in a hoop-stitched frame
  const FONT = { 4: ['w..w', 'w..w', 'wwww', '...w', '...w'], 7: ['wwww', '...w', '..w.', '.w..', '.w..'], 2: ['www.', '...w', '.ww.', 'w...', 'wwww'], 1: ['.w..', 'ww..', '.w..', '.w..', 'www.'] };
  k.box([0.07, 0.78, 1.4], gold, [ROOM - 0.03, 1.7, -1]); k.plane(1.26, 0.64, knit(38, 19, (x, y) => { if (x < 1 || x > 36 || y < 1 || y > 17) return RED; if ((y === 3 || y === 15) && x % 3 === 0) return PINE; if (x > 2 && x < 36) { let i = 0; for (const d of '4721') { const hit = FONT[d][Math.floor((y - 5) / 1.6)]?.[Math.floor((x - 5 - i * 7.4) / 1.5)]; if (y >= 5 && y < 13 && hit === 'w') return RED; i++; } } return CREAM; }), [ROOM - 0.07, 1.7, -1], -Math.PI / 2);

  // a reindeer on wheels, one antler coming loose
  const deer = new THREE.Group(); const body = k.add(new THREE.CapsuleGeometry(0.17, 0.36, 8, 20), cocoa, [0, 0.52, 0], deer); body.rotation.x = Math.PI / 2; for (const [x, z] of [[-0.1, 0.2], [0.1, 0.2], [-0.1, -0.2], [0.1, -0.2]]) { k.cyl(0.05, 0.04, 0.36, cocoa, [x, 0.22, z], deer); const w = k.cyl(0.075, 0.075, 0.035, gloss(RED), [x * 1.5, 0.075, z], deer); w.rotation.z = Math.PI / 2; } const neck = k.cyl(0.09, 0.12, 0.32, cocoa, [0, 0.74, 0.27], deer); neck.rotation.x = 0.35; const dh = new THREE.Group(); dh.position.set(0, 0.95, 0.36); deer.add(dh); const hd = k.ball(0.14, cocoa, [0, 0, 0], dh); hd.scale.set(0.9, 0.9, 1.25); fuzz(0.06, wool('#e8313c'), [0, -0.01, 0.19], dh); for (const d of [-1, 1]) { k.ball(0.022, gloss('#1d1a26'), [d * 0.07, 0.05, 0.12], dh); for (const [a, b, l, r] of [[0.08, 0.2, 0.26, 0.3], [0.15, 0.25, 0.14, 1.1]]) { const an = k.cyl(0.016, 0.02, l, gold, [d * a, b, -0.02], dh); an.rotation.z = -d * r; } } const scarf = k.add(new THREE.TorusGeometry(0.115, 0.045, 10, 26), knit(12, 4, (x) => (x % 4 < 2 ? RED : CREAM), 3, 1), [0, 0.72, 0.27], deer); scarf.rotation.x = Math.PI / 2 + 0.35; deer.position.set(0.72, 0, -1.55); deer.rotation.y = 0.55; deer.scale.setScalar(0.85); scene.add(deer);

  // players: each in a sweater of their own, with a bobble hat and button eyes
  const jumpers = [[RED, FLAKE, PINE], ['#2f8fb0', DEER, CREAM], [GOLD, FIR, RED]].map(([base, art, sec]) => knit(44, 40, (x, y) => { if (y < 9 || y > 36) return base; if (y === 12 || y === 33) return CREAM; if (y === 14 || y === 31) return x % 2 ? sec : CREAM; for (let i = 0; i < 4; i++) { const hit = stamp(art, i * 11 + 1, 18, x, y); if (hit) return hit === INKS.y && base === GOLD ? CREAM : hit; } return base; }));
  k.players(jumpers, (g, i) => { const { position: at, uv } = g.children[0].geometry.attributes; for (let j = 0; j < uv.count; j++) uv.setY(j, (at.getY(j) + 0.75) / 1.5); const hat = [pine, red, navy][i]; k.add(new THREE.SphereGeometry(0.322, 30, 14, 0, 7, 0, 1.2), hat, [0, 0.49, 0], g); k.cyl(0.33, 0.335, 0.14, rib, [0, 0.54, 0], g, 32); fuzz(0.12, wool([CREAM, ICE, BERRY][i]), [0, 0.89, 0], g); for (const s of [-1, 1]) { const b = k.cyl(0.052, 0.052, 0.024, gloss('#231d2b'), [s * 0.105, 0.37, 0.289], g); b.rotation.x = Math.PI / 2; b.rotation.z = -s * 0.36; for (const [a, c] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) k.ball(0.008, wool('#fff'), [s * 0.105 + a * 0.016, 0.37 + c * 0.016, 0.303], g); const m = k.ball(0.095, [cream, gold, berry][i], [s * 0.36, -0.08, 0.12], g); m.scale.set(0.8, 1.1, 0.9); } });

  // fluff falling, slowly, indoors: nobody has asked why
  const n = 110, fp = new Float32Array(n * 3); for (let i = 0; i < n; i++) fp.set([(R() - 0.5) * 7.6, R() * H, (R() - 0.5) * 7.6], i * 3); const dot = k.tex(32, 32, (c) => { const g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(0.55, 'rgba(255,255,255,0.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); }); const snow = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(fp, 3)), new THREE.PointsMaterial({ map: dot, size: 0.055, transparent: true, depthWrite: false, opacity: 0.85 })); scene.add(snow); const base = fp.slice();
  return { key: k.place('key', gloss(GOLD)), tick: (t) => { bulbs.forEach(([m, c, i]) => m.color.copy(c).multiplyScalar(0.95 + 0.25 * Math.sin(t * 1.1 + i * 1.3))); dh.rotation.y = Math.sin(t * 0.7) * 0.25; for (let i = 0; i < n; i++) { fp[i * 3 + 1] = (((base[i * 3 + 1] - t * 0.16) % H) + H) % H; fp[i * 3] = base[i * 3] + Math.sin(t * 0.5 + i) * 0.12; } snow.geometry.attributes.position.needsUpdate = true; }, render: k.glow(0.22, 0.5, 0.95) };
}
