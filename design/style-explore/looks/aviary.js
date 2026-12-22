import * as THREE from 'three';
import { ROOM, H } from '../shared.js';
import { kit } from './kit.js';

// Soft Landing: a bird rehabilitation center in a white timber barn, with a wire flight aviary
// built on the back. Everything is washed in like a page of a field guide: robin's-egg blue,
// butter yellow, coral, soft gray. The patients are all on the mend and mostly nosy.
const WHITE = '#f7f4ea', EGG = '#8ecbd0', BUTTER = '#f3cf63', CORAL = '#e8765a', INK = '#35424c', SAGE = '#9db58a', STRAW = '#d9b777', PAPER = '#fbf6e6';
export const REHAB_PLAYERS = [CORAL, '#4f9db3', '#e3b23c'];

export function buildAviary(ctx) {
  const { scene } = ctx, k = kit(ctx, { exposure: 0.98, env: 0.42 }), R = Math.random, between = (a, b) => a + R() * (b - a);
  scene.background = k.tex(1024, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8fc9dd'); g.addColorStop(0.7, '#e3f0ea'); g.addColorStop(1, '#f7efd2'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  scene.fog = new THREE.Fog('#dcebe2', 14, 46);
  scene.add(new THREE.HemisphereLight('#fbf7ea', '#ecd6a6', 1.75)); k.sun('#fff1cf', 3.1, [4, 8.5, -3.5]);

  // a watercolor wash: pigment pooling at the edges, a little paper showing through
  const wash = (color, rx = 1, ry = 1, boards = 0) => k.std('#fff', { roughness: 0.92, map: k.tex(512, 512, (c, w, h) => {
    const deep = new THREE.Color(color).offsetHSL(-0.01, 0.12, -0.13), pool = [deep.r, deep.g, deep.b].map((v) => Math.round(255 * v ** (1 / 2.2))).join(',');
    c.fillStyle = color; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) { const x = R() * w, y = R() * h, r = 40 + R() * 110, tone = i % 2 ? '255,253,244' : pool; for (const dx of [0, -w, w]) for (const dy of [0, -h, h]) { const g = c.createRadialGradient(x + dx, y + dy, r * 0.4, x + dx, y + dy, r); g.addColorStop(0, `rgba(${tone},0.05)`); g.addColorStop(0.9, `rgba(${tone},0.1)`); g.addColorStop(1, `rgba(${tone},0)`); c.fillStyle = g; c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); } }
    for (let i = 0; i < boards; i++) { c.fillStyle = 'rgba(50,70,80,0.3)'; c.fillRect((i * w) / boards, 0, 4, h); c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect((i * w) / boards + 4, 0, 3, h); }
  }, rx, ry) });
  const white = k.std(WHITE, { roughness: 0.75 }), egg = k.std(EGG, { roughness: 0.6 }), straw = k.std(STRAW, { roughness: 0.95 }), branch = k.std('#94735a', { roughness: 0.95 }), leaf = k.std('#6f9a5c', { roughness: 0.85, side: THREE.DoubleSide }), brass = k.std('#dba83f', { metalness: 0.9, roughness: 0.3 }), ink = k.std(INK, { roughness: 0.3 }), steel = k.std('#c9d2d4', { metalness: 0.75, roughness: 0.25 }), towel = k.std('#f3a893', { roughness: 1 });

  // outside: meadow, a pond, round trees
  const field = k.add(new THREE.CircleGeometry(60, 48), wash('#a9c07e', 20, 20), [0, -0.04, 0]); field.rotation.x = -Math.PI / 2;
  const pond = k.add(new THREE.CircleGeometry(4.5, 40), k.std('#8cc4d2', { roughness: 0.1 }), [-3, -0.02, -16]); pond.rotation.x = -Math.PI / 2; pond.scale.set(1.6, 1, 1);
  for (const [x, z, s] of [[-13, -20, 2.4], [-8.5, -24, 2], [5.5, -21, 2.5], [9.5, -17, 1.9], [14, -23, 2.8], [1, -27, 2.2], [-18, -14, 2.3]]) { k.cyl(0.14 * s, 0.2 * s, 1.6 * s, branch, [x, 0.8 * s, z]); for (let i = 0; i < 5; i++) k.add(new THREE.IcosahedronGeometry(between(0.75, 1.1) * s, 2), k.std(['#8fae6d', '#a4bd7a', '#7fa268'][i % 3], { roughness: 1 }), [x + between(-0.7, 0.7) * s, between(1.8, 2.7) * s, z + between(-0.5, 0.5) * s]); }

  // floor: pale scrubbed boards with a painted walkway of leg-band numbers
  k.floor(k.std('#fff', { roughness: 0.85, map: k.tex(1024, 1024, (c, w, h) => { for (let i = 0; i < 16; i++) { c.fillStyle = ['#ead9b6', '#e4d1ab', '#efe0c0', '#e7d5b0'][(i * 7) % 4]; c.fillRect(i * 64, 0, 64, h); c.fillStyle = 'rgba(110,84,52,0.4)'; c.fillRect(i * 64, 0, 3, h); for (let j = 0; j < 14; j++) { c.fillStyle = 'rgba(150,112,66,0.12)'; c.fillRect(i * 64 + 6 + R() * 48, R() * h, 2, 60 + R() * 160); } c.fillStyle = 'rgba(110,84,52,0.4)'; c.fillRect(i * 64, (i * 397) % h, 64, 3); } }) }));
  const rug = k.add(new THREE.CircleGeometry(1.35, 48), k.std('#fff', { roughness: 0.95, map: k.tex(512, 512, (c, w, h) => { for (const [r, col] of [[256, INK], [248, EGG], [196, PAPER], [184, EGG]]) { c.fillStyle = col; c.beginPath(); c.arc(256, 256, r, 0, 7); c.fill(); } c.save(); c.translate(256, 256); c.fillStyle = PAPER; for (let i = 0; i < 3; i++) { c.save(); c.rotate((i * Math.PI * 2) / 3); c.beginPath(); c.moveTo(0, -20); c.bezierCurveTo(56, -46, 46, -128, 0, -160); c.bezierCurveTo(-46, -128, -56, -46, 0, -20); c.fill(); c.strokeStyle = EGG; c.lineWidth = 5; c.beginPath(); c.moveTo(0, -20); c.lineTo(0, -150); c.stroke(); c.lineWidth = 3; for (let j = 0; j < 8; j++) for (const d of [-1, 1]) { c.beginPath(); c.moveTo(0, -38 - j * 13); c.lineTo(d * 44, -62 - j * 13); c.stroke(); } c.restore(); } c.restore(); c.fillStyle = INK; c.font = '700 25px Karla'; c.textAlign = 'center'; c.textBaseline = 'middle'; const s = 'PLEASE WALK SOFTLY  ·  SOMEBODY IS NAPPING  ·  '; for (let i = 0; i < s.length; i++) { c.save(); c.translate(256, 256); c.rotate((i / s.length) * Math.PI * 2); c.fillText(s[i], 0, -222); c.restore(); } }) }), [0.35, 0.012, -0.9]); rug.rotation.x = -Math.PI / 2;

  // the barn: boarded side walls, and a back wall that is mostly wire and daylight
  const wire = (w, h) => k.std('#fff', { transparent: true, side: THREE.DoubleSide, depthWrite: false, map: k.tex(256, 256, (c) => { c.strokeStyle = 'rgba(92,108,112,0.95)'; c.lineWidth = 6; for (let i = -4; i <= 8; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64 + 256, 256); c.stroke(); c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64 - 256, 256); c.stroke(); } }, w * 1.6, h * 1.6) });
  for (const side of ['left', 'right', 'front']) { k.wall(side, wash('#fdf6e2', 2, 1, 8)); const panel = k.wall(side, wash(EGG, 4, 0.4, 5)); panel.scale.y = 0.36; panel.position.y = 0.54; panel.translateZ(0.015); k.trim(side, 1.1, 0.09, 0.07, white); k.trim(side, 0.06, 0.12, 0.05, white); }
  k.wall('back', wash(EGG, 4, 0.4, 5)).scale.y = 0.36; scene.children.at(-1).position.y = 0.54; k.trim('back', 1.1, 0.09, 0.09, white); k.trim('back', 0.06, 0.12, 0.05, white); k.trim('back', 2.95, 0.12, 0.14, white);
  for (const [x, w] of [[-2.4, 3.1], [2.6, 2.7]]) { const m = k.plane(w, 1.8, wire(w, 1.8), [x, 2.03, -ROOM - 0.02]); m.castShadow = false; } for (const x of [-3.94, -2.4, -0.78, 1.3, 2.62, 3.94]) k.box([0.13, 1.9, 0.12], white, [x, 2.05, -ROOM + 0.02]); k.box([0.72, 1.9, 0.08], white, [1.02, 2.05, -ROOM]); k.box([1.5, 0.75, 0.08], white, [0, 2.6, -ROOM]);
  // open rafters, with glass between them
  for (let i = 0; i < 5; i++) k.box([8, 0.16, 0.12], white, [0, H + 0.02, -3.6 + i * 1.8]); k.box([0.16, 0.2, 8], white, [0, H + 0.18, 0]);
  // the flight: hoops of white pipe running out over the grass
  for (let i = 0; i < 6; i++) { const hoop = k.add(new THREE.TorusGeometry(3.7, 0.045, 8, 40, Math.PI), white, [0, 0, -4.6 - i * 1.7]); hoop.castShadow = false; } for (const a of [0.45, 1.05, Math.PI / 2, 2.1, 2.7]) { const q = k.cyl(0.025, 0.025, 8.6, white, [Math.cos(a) * 3.7, Math.sin(a) * 3.7, -8.8]); q.rotation.x = Math.PI / 2; }

  // ---------------- birds ----------------
  // One round-bodied bird, dressed by options; it faces +z and stands on y = 0
  const bird = ({ s = 1, body, belly = body, wing = body, beak = BUTTER, r = 0.13, tall = 1.15, head = 0.095, legs = 0.06, bill = 0.07, billR = 0.026, wrap, crest, disc, tail = 0.16 }, pos, ry = 0) => {
    const g = new THREE.Group(), m = (c) => k.std(c, { roughness: 0.9 }), B = k.ball(r, m(body), [0, legs + r * tall, 0], g); B.scale.set(1, tall, 1.12);
    const v = k.ball(r * 0.9, m(belly), [0, legs + r * tall * 0.92, r * 0.27], g); v.scale.set(0.92, tall * 0.96, 0.98);
    const hy = legs + r * tall * 2 + head * 0.35, hg = new THREE.Group(); hg.position.set(0, hy, r * 0.34); g.add(hg); k.ball(head, m(body), [0, 0, 0], hg);
    for (const d of [-1, 1]) { const w = k.ball(r * 0.85, m(wing), [d * r * 0.86, legs + r * tall * 1.05, -r * 0.12], g); w.scale.set(0.32, tall * 0.88, 1.12); w.rotation.x = 0.35; k.ball(head * 0.17, ink, [d * head * (disc ? 0.38 : 0.62), head * 0.18, head * (disc ? 0.98 : 0.77)], hg); k.cyl(0.008 * (r / 0.13), 0.008 * (r / 0.13), legs, m(beak), [d * r * 0.4, legs / 2, r * 0.1], g); const f = k.ball(0.028 * (r / 0.13), m(beak), [d * r * 0.4, 0.006, r * 0.25], g); f.scale.set(0.9, 0.3, 1.5); }
    if (disc) for (const d of [-1, 1]) { const q = k.ball(head * 0.62, m(disc), [d * head * 0.4, 0.004, head * 0.52], hg); q.scale.z = 0.62; }
    const b = k.add(new THREE.ConeGeometry(billR, bill, 12), m(beak), [0, -head * 0.12, head * 0.9 + bill * 0.4], hg); b.rotation.x = Math.PI / 2;
    const t = k.box([r * 0.8, 0.02, tail], m(wing), [0, legs + r * tall * 0.75, -r * 1.05 - tail * 0.3], g); t.rotation.x = 0.4;
    if (crest) for (let i = 0; i < 3; i++) { const q = k.add(new THREE.ConeGeometry(head * 0.16, head * 0.9, 8), m(crest), [0, head * (1.1 - i * 0.12), -head * i * 0.38], hg); q.rotation.x = -0.25 - i * 0.4; }
    if (wrap) { const q = k.add(new THREE.CylinderGeometry(r * 1.07, r * 1.07, r * 0.62, 28), m(wrap), [0, legs + r * tall * 1.02, r * 0.04], g); q.scale.set(1.08, 1, 1.12); q.rotation.x = 0.06; }
    g.position.set(...pos); g.rotation.y = ry; g.scale.setScalar(s); g.userData.head = hg; scene.add(g); return g;
  };
  const DUCK = { body: '#f6d861', wing: '#efca45', beak: '#e98b3a', r: 0.085, tall: 0.9, head: 0.068, legs: 0.03, bill: 0.045, billR: 0.028, tail: 0.05 }, ROBIN = { body: '#8a7a6c', belly: '#e2734a', beak: '#e6b23c', r: 0.1, head: 0.075 }, JAY = { body: '#5b94c6', belly: '#eef2f2', wing: '#3f78ad', beak: '#4b5560', crest: '#3f78ad', r: 0.11, head: 0.085 }, CHICK = { body: '#8d9aa0', belly: '#f4ecd9', wing: '#76858c', beak: '#424c53', r: 0.075, head: 0.066, legs: 0.035, bill: 0.03, billR: 0.014, tail: 0.1 };
  const birds = [];
  // branches strung on rope across the wire, and everyone sitting on them
  const perch = (x0, x1, y, z, r = 0.045) => { const c = new THREE.CatmullRomCurve3([[x0, y + 0.03, z], [(x0 * 2 + x1) / 3, y - 0.02, z + 0.04], [(x0 + x1 * 2) / 3, y + 0.03, z - 0.03], [x1, y, z]].map((p) => new THREE.Vector3(...p))); k.add(new THREE.TubeGeometry(c, 30, r, 10), branch); for (const x of [x0 + 0.12, x1 - 0.12]) k.cyl(0.013, 0.013, H - y, straw, [x, (H + y) / 2, z]); for (let i = 0; i < 9; i++) { const q = k.add(new THREE.CircleGeometry(0.085, 12), leaf, [between(x0, x1), y + between(0.03, 0.1), z + between(-0.07, 0.07)]); q.scale.x = 0.5; q.rotation.set(between(-1, 0.4), between(-1, 1), between(-1.4, 1.4)); } };
  perch(-3.6, -0.95, 1.78, -3.35); perch(1.55, 3.7, 2.2, -3.3);
  birds.push(bird({ body: '#d2a468', belly: '#fbf3e0', wing: '#c18f52', beak: '#e4c08c', disc: '#fffaf0', r: 0.19, tall: 1.3, head: 0.165, legs: 0.05, bill: 0.05, billR: 0.022, wrap: '#5fb0b8', tail: 0.12 }, [-1.55, 1.8, -3.33], 0.35), bird(ROBIN, [-3.05, 1.82, -3.35], 0.7), bird(JAY, [-2.35, 1.81, -3.32], -0.2), bird({ ...CHICK, wrap: CORAL }, [2.1, 2.24, -3.3], 0.3), bird(CHICK, [2.42, 2.25, -3.31], -0.5), bird(ROBIN, [3.2, 2.24, -3.31], -0.4));

  // a pelican in the kiddie pool
  const pool = new THREE.Group(); k.cyl(0.86, 0.82, 0.24, k.std('#5fb0b8', { roughness: 0.4 }), [0, 0.12, 0], pool, 40); const rim = k.add(new THREE.TorusGeometry(0.86, 0.06, 12, 44), k.std(CORAL, { roughness: 0.4 }), [0, 0.24, 0], pool); rim.rotation.x = Math.PI / 2; const water = k.add(new THREE.CircleGeometry(0.81, 40), k.std('#bfe6ea', { roughness: 0.08 }), [0, 0.246, 0], pool); water.rotation.x = -Math.PI / 2; pool.position.set(2.55, 0, -0.85); scene.add(pool);
  const pel = new THREE.Group(), pw = k.std('#fbf8ee', { roughness: 0.9 }), pg = k.std('#b9c4c6', { roughness: 0.9 }), pb = k.std('#f0a64a', { roughness: 0.6 }); const hull = k.ball(0.3, pw, [0, 0.32, 0], pel); hull.scale.set(0.9, 0.82, 1.3); for (const d of [-1, 1]) { const w = k.ball(0.27, pg, [d * 0.21, 0.38, -0.07], pel); w.scale.set(0.35, 0.68, 1.35); w.rotation.x = 0.12; }
  k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.42, 0.25], [0, 0.62, 0.4], [0, 0.82, 0.31], [0, 0.99, 0.33]].map((p) => new THREE.Vector3(...p))), 24, 0.078, 12), pw, [0, 0, 0], pel); const ph = new THREE.Group(); ph.position.set(0, 1.01, 0.34); pel.add(ph); k.ball(0.115, pw, [0, 0, 0], ph); for (const d of [-1, 1]) k.ball(0.019, ink, [d * 0.085, 0.04, 0.07], ph); const up = k.add(new THREE.ConeGeometry(0.052, 0.52, 14), pb, [0, -0.03, 0.33], ph); up.rotation.x = Math.PI / 2 + 0.22; up.scale.x = 1.2; const pouch = k.ball(0.11, k.std('#f6c877', { roughness: 0.6 }), [0, -0.13, 0.24], ph); pouch.scale.set(0.6, 0.72, 1.75); pouch.rotation.x = 0.25; pel.position.set(2.55, 0.1, -0.85); pel.rotation.y = -0.75; scene.add(pel);
  bird(DUCK, [2.98, 0.22, -0.42], -1.9);

  // the door out, in butter yellow, split like a stable door
  k.box([1.44, 2.32, 0.1], white, [0, 1.16, -ROOM + 0.03]); k.place('door', wash(BUTTER, 1, 1, 4)); k.box([1.2, 0.05, 0.03], k.std('#c99a34'), [0, 1.12, -ROOM + 0.13]); k.add(new THREE.TorusGeometry(0.2, 0.035, 10, 32), white, [0, 1.68, -ROOM + 0.13]); const glass = k.add(new THREE.CircleGeometry(0.2, 32), k.std('#bfe3ea', { roughness: 0.05 }), [0, 1.68, -ROOM + 0.128]); glass.castShadow = false; k.ball(0.05, brass, [0.46, 1.0, -ROOM + 0.17]);
  k.plane(1.5, 0.36, k.std('#fff', { map: k.tex(1024, 246, (c, w, h) => { c.fillStyle = PAPER; c.fillRect(0, 0, w, h); c.strokeStyle = INK; c.lineWidth = 7; c.strokeRect(14, 14, w - 28, h - 28); k.text(c, 'Soft Landing', w / 2, 104, '112px "Young Serif"', INK); k.text(c, 'BIRD REHABILITATION CENTER', w / 2, 196, '700 40px Karla', '#b5472e'); }) }), [0, 2.62, -ROOM + 0.06]);
  k.place('keypad', k.std('#4a7c86', { roughness: 0.5 })); for (let i = 0; i < 9; i++) { const q = k.ball(0.032, k.std(['#8ecbd0', '#f3cf63', '#e8765a'][i % 3], { roughness: 0.5 }), [0.91 + (i % 3) * 0.09, 1.2 + Math.floor(i / 3) * 0.1, -ROOM + 0.095]); q.scale.set(0.78, 1, 0.5); }

  // the exam table: a scale with a mug on it, and a chickadee in the mug
  k.box([1.75, 0.07, 0.92], white, [-2.5, 0.77, 1.5]); for (const [x, z] of [[-3.25, 1.15], [-1.75, 1.15], [-3.25, 1.85], [-1.75, 1.85]]) k.box([0.08, 0.74, 0.08], egg, [x, 0.37, z]); k.box([1.5, 0.05, 0.7], white, [-2.5, 0.25, 1.5]);
  k.box([0.42, 0.09, 0.36], egg, [-1.98, 0.85, 1.25]); k.cyl(0.16, 0.16, 0.025, steel, [-1.98, 0.91, 1.22]); k.plane(0.18, 0.055, k.std('#fff', { map: k.tex(180, 56, (c, w, h) => { c.fillStyle = '#2f4a45'; c.fillRect(0, 0, w, h); k.text(c, '11 g', w / 2, h / 2 + 3, '700 42px Karla', '#cdeeb0'); }) }), [-1.98, 0.853, 1.431]);
  k.turned([[0, 0.01], [0.07, 0.01], [0.082, 0.14], [0.074, 0.14], [0.064, 0.03], [0, 0.03]], k.std(CORAL, { roughness: 0.4, side: THREE.DoubleSide }), [-1.98, 0.92, 1.22]); k.add(new THREE.TorusGeometry(0.036, 0.01, 8, 20), k.std(CORAL, { roughness: 0.4 }), [-1.88, 0.995, 1.22]); birds.push(bird({ ...CHICK, s: 0.72 }, [-1.98, 0.965, 1.22], 0.5));
  for (const [i, c] of [EGG, '#f6c9ba', BUTTER].entries()) k.box([0.42 - i * 0.02, 0.055, 0.3], k.std(c, { roughness: 1 }), [-3.08, 0.835 + i * 0.056, 1.6]);
  // a basket of ducklings on the floor
  const basket = (x, z, r) => { for (let i = 0; i < 6; i++) { const q = k.add(new THREE.TorusGeometry(r + i * 0.008, 0.028, 8, 36), straw, [x, 0.03 + i * 0.045, z]); q.rotation.x = Math.PI / 2; } const t = k.add(new THREE.SphereGeometry(r, 24, 10, 0, 7, 0, 1.4), towel, [x, 0.06, z]); t.scale.y = 0.45; }; basket(-2.75, -0.75, 0.33); for (const [x, z, ry] of [[-2.9, -0.82, 0.5], [-2.62, -0.86, 0.9], [-2.74, -0.6, 0.6]]) birds.push(bird(DUCK, [x, 0.17, z], ry)); birds.push(bird(DUCK, [-2.15, 0, -0.35], 0.7));
  // nest boxes on the left wall, and the shelf of supplies
  const nest = (y, z, c, n) => { const g = new THREE.Group(); k.box([0.46, 0.5, 0.36], wash(c), [0, 0, 0], g); const rf = k.box([0.58, 0.05, 0.48], white, [0, 0.28, 0.03], g); rf.rotation.x = 0.18; const hole = k.add(new THREE.CircleGeometry(0.095, 26), k.std('#3c3a38'), [0, 0.05, 0.182], g); hole.castShadow = false; k.cyl(0.013, 0.013, 0.14, branch, [0, -0.11, 0.24], g).rotation.x = Math.PI / 2; k.plane(0.13, 0.09, k.std('#fff', { map: k.tex(130, 90, (cx, w, h) => { cx.fillStyle = PAPER; cx.fillRect(0, 0, w, h); k.text(cx, n, w / 2, h / 2 + 4, '700 62px Karla', INK); }) }), [0, -0.19, 0.182], 0, g); g.position.set(-ROOM + 0.19, y, z); g.rotation.y = Math.PI / 2; scene.add(g); return g; };
  nest(1.72, -2.5, CORAL, '3'); nest(1.72, 0.15, BUTTER, '4'); nest(1.72, 0.85, SAGE, '5'); k.place('shelf', white); [[-1.62, '#f6c9ba'], [-1.4, BUTTER], [-1.18, EGG], [-0.96, WHITE]].forEach(([z, c], i) => { k.cyl(0.075, 0.075, 0.2, k.std(c, { roughness: 0.35 }), [-ROOM + 0.22, 2.04, z]); k.cyl(0.08, 0.08, 0.035, i % 2 ? brass : white, [-ROOM + 0.22, 2.155, z]); }); const roll = k.add(new THREE.TorusGeometry(0.06, 0.035, 12, 24), k.std('#5fb0b8', { roughness: 1 }), [-ROOM + 0.25, 1.975, -0.74]); roll.rotation.x = Math.PI / 2;
  // carriers: slatted crates with a towel over one
  for (const key of ['crate', 'crate2']) { const q = k.place(key, straw), p = q.geometry.parameters, [x, y, z] = q.position.toArray(); q.scale.setScalar(0.94); for (let i = 0; i < 4; i++) k.box([p.width, p.height * 0.17, p.depth], k.std(['#e8cc93', '#dfbf82'][i % 2], { roughness: 0.95 }), [x, y - p.height / 2 + p.height * (0.115 + i * 0.257), z]); }
  k.box([0.6, 0.035, 0.58], towel, [2.75, 1.22, -2.3]); k.box([0.6, 0.22, 0.02], towel, [2.75, 1.13, -2.01]);

  // the clue: a plate from the center's own field guide
  k.clue(white, (c, w, h) => { c.fillStyle = PAPER; c.fillRect(0, 0, w, h); const blot = (x, y, r, col) => { const g = c.createRadialGradient(x, y, r * 0.2, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }; blot(80, 150, 90, 'rgba(142,203,208,0.7)'); blot(440, 80, 80, 'rgba(243,207,99,0.55)');
    for (const [x, rot, col] of [[62, -0.25, '#3f78ad'], [448, 0.28, '#e2734a']]) { c.save(); c.translate(x, 150); c.rotate(rot); c.fillStyle = col; c.beginPath(); c.moveTo(0, 78); c.bezierCurveTo(36, 30, 30, -50, 0, -88); c.bezierCurveTo(-30, -50, -36, 30, 0, 78); c.fill(); c.strokeStyle = PAPER; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 96); c.lineTo(0, -80); c.stroke(); for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(0, 50 - i * 22); c.lineTo(i % 2 ? 26 : -26, 28 - i * 22); c.stroke(); } c.restore(); }
    k.text(c, 'Plate 9. Leg band', w / 2, 46, '34px "Young Serif"', INK); k.text(c, k.CLUE, w / 2, 134, '96px "Young Serif"', '#b5472e'); k.text(c, 'ask her about the sardines', w / 2, 214, '700 36px Caveat', '#3f7480'); });

  // players: canvas aprons, a feather in the headband, one falconer's glove and one feeding puppet
  k.players(REHAB_PLAYERS.map((c) => k.std(c, { roughness: 0.8 })), (g, i) => {
    const apron = k.std('#f4ecd7', { roughness: 0.95, side: THREE.DoubleSide }), leather = k.std('#9a6a43', { roughness: 0.75 });
    k.add(new THREE.CylinderGeometry(0.308, 0.312, 0.62, 28, 1, true, -1.15, 2.3), apron, [0, -0.16, 0], g); k.add(new THREE.CylinderGeometry(0.318, 0.32, 0.2, 20, 1, true, -0.5, 1), k.std([EGG, BUTTER, CORAL][i], { side: THREE.DoubleSide }), [0, -0.26, 0], g);
    k.add(new THREE.CylinderGeometry(0.292, 0.303, 0.07, 32), k.std([BUTTER, WHITE, EGG][i], { roughness: 0.9 }), [0, 0.53, 0], g); const f = new THREE.Shape(); f.moveTo(0, 0); f.bezierCurveTo(0.075, 0.09, 0.06, 0.24, 0, 0.34); f.bezierCurveTo(-0.06, 0.24, -0.075, 0.09, 0, 0); const q = k.add(new THREE.ShapeGeometry(f), k.std(['#3f78ad', CORAL, '#7f6a5a'][i], { side: THREE.DoubleSide, roughness: 0.9 }), [0.2, 0.52, 0.17], g); q.rotation.set(-0.1, 0.5, -0.3);
    k.eyes(g, ink, { y: 0.36, r: 0.035 });
    const glove = k.cyl(0.115, 0.075, 0.26, leather, [-0.38, 0.0, 0.12], g); glove.rotation.x = 0.9; k.ball(0.09, leather, [-0.38, -0.08, 0.26], g);
    const pup = new THREE.Group(); k.cyl(0.075, 0.09, 0.24, k.std(WHITE, { roughness: 1 }), [0, 0, 0], pup); k.ball(0.105, k.std(WHITE, { roughness: 1 }), [0, 0.17, 0], pup); k.ball(0.068, k.std('#d94f3d', { roughness: 1 }), [0, 0.245, -0.01], pup).scale.set(0.9, 0.55, 1.1); const pk = k.add(new THREE.ConeGeometry(0.032, 0.17, 12), ink, [0, 0.155, 0.16], pup); pk.rotation.x = Math.PI / 2 + 0.12; for (const d of [-1, 1]) k.ball(0.015, ink, [d * 0.06, 0.2, 0.08], pup); pup.position.set(0.4, 0.04, 0.14); pup.rotation.x = 0.12; g.add(pup);
  });

  // two swallows, well enough to be out in the flight
  const swallow = () => { const g = new THREE.Group(), m = k.std('#3a5f8a', { roughness: 0.7, side: THREE.DoubleSide }), b = k.ball(0.09, m, [0, 0, 0], g); b.scale.set(0.8, 0.8, 1.8); k.ball(0.065, k.std('#e0734c'), [0, -0.02, 0.13], g); const ws = [-1, 1].map((d) => { const s = new THREE.Shape(); s.moveTo(0, 0.1); s.quadraticCurveTo(d * 0.28, 0.13, d * 0.52, -0.12); s.quadraticCurveTo(d * 0.24, -0.04, 0, -0.07); const p = new THREE.Group(), q = k.add(new THREE.ShapeGeometry(s), m, [0, 0, 0], p); q.rotation.x = Math.PI / 2; g.add(p); return p; }); for (const d of [-1, 1]) { const q = k.box([0.022, 0.012, 0.26], m, [d * 0.035, 0, -0.24], g); q.rotation.y = -d * 0.2; } scene.add(g); return { g, ws }; };
  const flock = [swallow(), swallow()];
  const LIVE = birds.map((b, i) => [b.userData.head, i * 1.7]);
  return { key: k.place('key', brass), tick: (t) => {
    LIVE.forEach(([h, o]) => { h.rotation.y = Math.max(-0.7, Math.min(0.7, Math.sin(t * 0.5 + o) * 2.2)); h.rotation.z = Math.sin(t * 0.33 + o * 2) * 0.18; });
    ph.rotation.y = Math.sin(t * 0.4) * 0.35; pel.position.y = 0.1 + Math.sin(t * 1.2) * 0.008;
    flock.forEach(({ g, ws }, i) => { const a = t * 0.55 + i * 2.6; g.position.set(Math.cos(a) * 2.1 - 0.5, 2.15 + i * 0.35 + Math.sin(a * 2) * 0.22, -7.4 + Math.sin(a) * 1.7); g.rotation.y = -a; ws.forEach((w, j) => { w.rotation.z = (j ? 1 : -1) * Math.sin(t * 11 + i) * 0.55; }); });
  } };
}
