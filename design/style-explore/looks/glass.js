import * as THREE from 'three';
import { addFlashlights } from './flashlight.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ROOM, H, LAYOUT, CLUE, canvasTexture, noise } from '../shared.js';

// Nouveau Glass: an Art Nouveau glass atelier after dark. Botanical leaded panes (irises,
// dragonflies, ginkgo, moths) in whiplash lead lines, opalescent glass, verdigris and brass,
// and the colors landing on the floor in pools.
const JEWELS = ['#b3122e', '#1d4fb8', '#14875a', '#f2a51a', '#6b2fa0', '#0f8fa8', '#d9541e'];
export const GLASS_PLAYERS = ['#c8213a', '#2a63d4', '#1d9c68'];
const SKY = ['#f2a51a', '#e8b84a', '#d9541e', '#f0c46a', '#c98a2a'];
const WATER = ['#0f8fa8', '#1d4fb8', '#126a7a', '#2a7fb0', '#0d5560'];
const LEAF = ['#14875a', '#2f9e4a', '#5aa83a', '#0f6a48'];
const PETAL = ['#6b2fa0', '#8a45c4', '#4a2a90', '#a05ad0'];

// A pane of leaded glass with a botanical picture: dusk sky, water, irises and a dragonfly
// (shape 'panel': tall with a soft curved head; 'moon': a round window)
function glassTexture(w, h, { seed = 1, shape = 'panel' } = {}) {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  return canvasTexture(w, h, (c) => {
    const leads = []; // every outline, stroked in lead at the end
    const cell = (path, fill) => { c.fillStyle = fill; c.fill(path); leads.push(path); };
    c.fillStyle = '#0a0a0c'; c.fillRect(0, 0, w, h);
    c.save();
    const frame = new Path2D();
    if (shape === 'moon') frame.arc(w / 2, h / 2, w / 2 - 6, 0, Math.PI * 2);
    else { frame.moveTo(6, h - 6); frame.lineTo(6, w * 0.3); frame.bezierCurveTo(w * 0.3, -w * 0.02, w * 0.7, w * 0.22, w - 6, 8); frame.lineTo(w - 6, h - 6); frame.closePath(); }
    c.clip(frame);
    // the background: sky above, water below, in uneven opalescent pieces
    const horizon = h * (shape === 'moon' ? 0.62 : 0.68);
    const cols = 5, rows = Math.max(4, Math.round((h / w) * 5)), pts = [];
    for (let y = 0; y <= rows; y++) for (let x = 0; x <= cols; x++) pts.push([x * (w / cols) + (x % cols ? (rnd() - 0.5) * w * 0.09 : 0), y * (h / rows) + (y % rows ? (rnd() - 0.5) * h * 0.05 : 0)]);
    const P = (x, y) => pts[y * (cols + 1) + x];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const q = new Path2D(); q.moveTo(...P(x, y)); q.lineTo(...P(x + 1, y)); q.lineTo(...P(x + 1, y + 1)); q.lineTo(...P(x, y + 1)); q.closePath();
      const cy = (P(x, y)[1] + P(x, y + 1)[1]) / 2;
      const g = c.createLinearGradient(P(x, y)[0], P(x, y)[1], P(x + 1, y + 1)[0], P(x + 1, y + 1)[1]);
      const base = cy < horizon ? pick(SKY) : pick(WATER);
      g.addColorStop(0, base); g.addColorStop(1, cy < horizon ? pick(SKY) : pick(WATER));
      cell(q, g);
    }
    // a low moon (or sun) in the sky
    const moon = new Path2D(); moon.arc(w * 0.68, horizon * 0.42, w * 0.11, 0, Math.PI * 2); cell(moon, '#fff1c8');
    // iris blades: long whiplash leaves from the water
    for (let i = 0; i < 6; i++) {
      const x0 = w * (0.1 + rnd() * 0.8), lean = (rnd() - 0.5) * w * 0.5, top = horizon - h * (0.15 + rnd() * 0.3), wd = w * 0.035;
      const b = new Path2D(); b.moveTo(x0 - wd, h); b.bezierCurveTo(x0 - wd, horizon, x0 + lean * 0.4, top + h * 0.1, x0 + lean, top); b.bezierCurveTo(x0 + lean * 0.4 + wd, top + h * 0.12, x0 + wd, horizon, x0 + wd, h); b.closePath();
      cell(b, pick(LEAF));
    }
    // iris flowers: three falls and three standards, with a golden beard
    for (let i = 0; i < 3; i++) {
      const fx = w * (0.2 + i * 0.3 + (rnd() - 0.5) * 0.1), fy = horizon - h * (0.08 + rnd() * 0.14), r = w * 0.085;
      const stem = new Path2D(); stem.rect(fx - w * 0.01, fy, w * 0.02, h - fy); cell(stem, '#2f9e4a');
      for (const [ang, len, up] of [[-2.2, 1, 1], [-0.95, 1, 1], [-1.57, 1.15, 1], [2.5, 0.9, 0], [0.65, 0.9, 0], [1.57, 0.8, 0]]) {
        const tip = [fx + Math.cos(ang) * r * len * 1.3, fy + Math.sin(ang) * r * len * 1.3];
        const pe = new Path2D(); pe.moveTo(fx, fy); pe.quadraticCurveTo(fx + Math.cos(ang - 0.5) * r * 1.2, fy + Math.sin(ang - 0.5) * r * 1.2, ...tip); pe.quadraticCurveTo(fx + Math.cos(ang + 0.5) * r * 1.2, fy + Math.sin(ang + 0.5) * r * 1.2, fx, fy);
        cell(pe, up ? pick(PETAL) : PETAL[2]);
      }
      const beard = new Path2D(); beard.ellipse(fx, fy + r * 0.35, r * 0.18, r * 0.4, 0, 0, Math.PI * 2); cell(beard, '#f2a51a');
    }
    // a dragonfly across the sky: four long pale wings, a jeweled body
    const dx = w * 0.42, dy = horizon * 0.5, L = w * 0.32;
    for (const [sx, sy, rot] of [[-1, -1, -0.25], [1, -1, 0.25], [-1, 1, 0.35], [1, 1, -0.35]]) {
      const wing = new Path2D(); wing.ellipse(dx + sx * L * 0.48, dy + sy * L * 0.05 + (sy > 0 ? L * 0.1 : 0), L * 0.5, L * 0.1, rot * sx, 0, Math.PI * 2);
      cell(wing, sy < 0 ? '#d8f0ea' : '#bfe3f0');
    }
    for (let k = 0; k < 6; k++) { const seg = new Path2D(); seg.ellipse(dx, dy - L * 0.08 + k * L * 0.09, L * 0.045 * (k === 0 ? 1.5 : 1), L * 0.05, 0, 0, Math.PI * 2); cell(seg, k === 0 ? '#14875a' : JEWELS[5]); }
    // the glass isn't even: streaks and seeds
    for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(255,255,255,${rnd() * 0.1})`; c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 7); }
    // lead: every piece outlined, thick and black, with soft round joints
    c.strokeStyle = '#0a0a0c'; c.lineWidth = Math.max(4, w / 60); c.lineJoin = 'round'; c.lineCap = 'round';
    for (const path of leads) c.stroke(path);
    c.restore();
    c.lineWidth = Math.max(8, w / 30); c.stroke(frame);
  });
}

// Nouveau wall tiles: deep teal glaze with a gold whiplash line
function tileTexture() {
  return canvasTexture(512, 512, (c, w, h) => {
    c.fillStyle = '#0d2a2c'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const v = Math.random() * 10;
      c.fillStyle = `rgb(${16 + v},${52 + v},${56 + v})`; c.fillRect(x * 128 + 3, y * 128 + 3, 122, 122);
      c.strokeStyle = 'rgba(201,154,62,0.55)'; c.lineWidth = 3; c.beginPath();
      c.moveTo(x * 128 + 10, y * 128 + 118); c.bezierCurveTo(x * 128 + 30, y * 128 + 20, x * 128 + 100, y * 128 + 110, x * 128 + 118, y * 128 + 12); c.stroke();
    }
    noise(c, w, h, 14);
  });
}

export function buildGlass({ scene, camera, renderer }) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  scene.background = new THREE.Color('#07060b');
  scene.fog = new THREE.Fog('#0c0a12', 6, 16);
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
  const solid = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; return o; };
  const place = (k, make) => { const { size, pos } = LAYOUT[k]; const o = make(size); o.position.set(...pos); scene.add(o); return o; };

  // A mosaic floor of small dark tiles; walls in teal glazed tiles with gold whiplash lines
  const mosaic = canvasTexture(512, 512, (c, w, h) => {
    c.fillStyle = '#0b0a0e'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const d = Math.hypot(x - 15.5, y - 15.5), ring = Math.floor(d / 4) % 3, v = 26 + Math.random() * 16;
      c.fillStyle = ring === 1 ? `rgb(${v + 30},${v + 18},${v})` : `rgb(${v},${v + 6},${v + 10})`;
      c.fillRect(x * 16 + 1, y * 16 + 1, 14, 14);
    }
  });
  mosaic.wrapS = mosaic.wrapT = THREE.RepeatWrapping; mosaic.repeat.set(2, 2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, ROOM * 2), std('#ffffff', { map: mosaic, roughness: 0.45 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const tiles = tileTexture(); tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping; tiles.repeat.set(4, 1.5);
  const wallMat = std('#ffffff', { map: tiles, roughness: 0.35 });
  for (const [x, z, ry] of [[0, -ROOM, 0], [ROOM, 0, -Math.PI / 2], [0, ROOM, Math.PI], [-ROOM, 0, Math.PI / 2]]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, H), wallMat); w.receiveShadow = true; w.position.set(x, H / 2, z); w.rotation.y = ry; scene.add(w);
  }
  // a verdigris dado rail and skirting, whiplash brackets
  const verdigris = std('#3f8a74', { metalness: 0.55, roughness: 0.45 });
  for (const [x, z, ry] of [[0, -ROOM + 0.02, 0], [ROOM - 0.02, 0, Math.PI / 2], [-ROOM + 0.02, 0, Math.PI / 2]]) for (const y of [0.06, 1.05]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(ROOM * 2, y < 0.5 ? 0.12 : 0.05, 0.04), verdigris); rail.position.set(x, y, z); rail.rotation.y = ry; scene.add(rail);
  }

  // Two botanical panels in the left wall and a round moon window over the door, glowing
  const glow = (tex, boost = 1.6) => new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(boost, boost, boost), toneMapped: false, transparent: true });
  const winTex = [glassTexture(256, 640, { seed: 3 }), glassTexture(256, 640, { seed: 11 })];
  for (const [i, z] of [[0, -2.4], [1, 0.6]]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 2.25), glow(winTex[i]));
    win.position.set(-ROOM + 0.02, 1.6, z); win.rotation.y = Math.PI / 2; scene.add(win);
    // the colors fall on the floor: a spotlight that projects the window
    const spot = new THREE.SpotLight('#ffffff', 60, 12, 0.42, 0.35, 1.2);
    spot.position.set(-ROOM - 1.6, 4.4, z); spot.target.position.set(-1.3, 0, z + 0.4);
    spot.map = winTex[i]; spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0008;
    scene.add(spot, spot.target);
  }
  const moonWin = new THREE.Mesh(new THREE.CircleGeometry(0.5, 48), glow(glassTexture(512, 512, { shape: 'moon', seed: 7 }), 1.8)); moonWin.position.set(0, 2.55, -ROOM + 0.02); scene.add(moonWin);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.035, 8, 48), std('#b8872c', { metalness: 0.8, roughness: 0.35 })); ring.position.copy(moonWin.position); scene.add(ring);

  scene.add(new THREE.HemisphereLight('#5e7aa0', '#22262a', 0.95));
  const lampLight = new THREE.PointLight('#ffc27a', 6, 6, 1.6); lampLight.position.set(-2.95, 1.25, 1.6); scene.add(lampLight);

  // Dark walnut with brass; a brass keypad; the key glints gold
  const oak = std('#3a2a1e', { roughness: 0.6 });
  place('door', (s) => solid(new THREE.BoxGeometry(...s), oak));
  // the door's own little leaded light: a ginkgo leaf
  const doorLight = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.5), glow(glassTexture(200, 170, { seed: 21 }), 1.2)); doorLight.position.set(0, 1.6, -ROOM + 0.125); scene.add(doorLight);
  place('keypad', (s) => solid(new THREE.BoxGeometry(...s), std('#a8823a', { metalness: 0.8, roughness: 0.35 })));
  place('desk', (s) => solid(new THREE.BoxGeometry(...s), oak));
  place('shelf', (s) => solid(new THREE.BoxGeometry(...s), oak));
  place('crate', (s) => solid(new THREE.BoxGeometry(...s), std('#4a3626')));
  place('crate2', (s) => solid(new THREE.BoxGeometry(...s), std('#2f2520')));
  const key = place('key', (s) => solid(new THREE.BoxGeometry(...s), std('#e2b24a', { metalness: 1, roughness: 0.25, emissive: '#7a4a10', emissiveIntensity: 0.6 })));
  // a leaded dragonfly lamp on the desk: bronze stem, a dome of glowing glass
  const brass = std('#7a5a2a', { metalness: 0.8, roughness: 0.4 });
  const base = solid(new THREE.CylinderGeometry(0.12, 0.16, 0.05, 20), brass); base.position.set(-2.95, 0.825, 1.6); scene.add(base);
  const stem = solid(new THREE.CylinderGeometry(0.02, 0.03, 0.42, 10), brass); stem.position.set(-2.95, 1.06, 1.6); scene.add(stem);
  const shadeTex = glassTexture(512, 160, { seed: 5 }); shadeTex.wrapS = THREE.RepeatWrapping; shadeTex.repeat.set(2, 1);
  const shade = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), new THREE.MeshBasicMaterial({ map: shadeTex, color: new THREE.Color(1.5, 1.4, 1.2), toneMapped: false, side: THREE.DoubleSide }));
  shade.position.set(-2.95, 1.12, 1.6); scene.add(shade);

  // The clue: the glass cutter's pattern sheet, every piece numbered, the code in Nouveau capitals
  const page = new THREE.Mesh(new THREE.PlaneGeometry(...LAYOUT.painting.size), std('#ffffff', { roughness: 0.6, map: canvasTexture(512, 256, (c, w, h) => {
    c.fillStyle = '#e9dcbc'; c.fillRect(0, 0, w, h); noise(c, w, h, 18);
    c.strokeStyle = '#3f8a74'; c.lineWidth = 6; c.beginPath(); c.moveTo(18, h - 18); c.bezierCurveTo(40, 30, 140, 60, 200, 18); c.lineTo(w - 18, 18); c.lineTo(w - 18, h - 60); c.bezierCurveTo(w - 40, h - 20, w - 200, h - 30, 18, h - 18); c.stroke();
    c.strokeStyle = 'rgba(40,30,20,0.35)'; c.lineWidth = 1.5; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(30 + i * 52, 30); c.lineTo(10 + i * 58, h - 30); c.stroke(); }
    c.fillStyle = '#7a1424'; c.font = '104px Federant'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(CLUE, w / 2, h / 2 + 6);
    c.fillStyle = '#1d4fb8'; c.font = 'italic 20px "EB Garamond"'; c.fillText('cartoon no. 12 — irises at dusk', w / 2, h - 34);
  }) }));
  page.position.set(...LAYOUT.painting.pos); page.rotation.y = -Math.PI / 2; scene.add(page);

  // Players: faceted glass figures, each a jewel, with lead seams and bright little eyes,
  // each carrying a flashlight (the atelier is dark between the windows)
  const holders = [];
  for (const [i, [x, , z, ry]] of LAYOUT.players.entries()) {
    const g = new THREE.Group();
    holders.push({ group: g, forward: new THREE.Vector3(0, 0, 1), at: [0.3, -0.05, 0.18] });
    const body = solid(new THREE.CapsuleGeometry(0.32, 0.9, 2, 7), std(GLASS_PLAYERS[i], { flatShading: true, roughness: 0.15, metalness: 0.1, emissive: GLASS_PLAYERS[i], emissiveIntensity: 0.35 }));
    g.add(body);
    g.add(new THREE.LineSegments(new THREE.EdgesGeometry(body.geometry, 20), new THREE.LineBasicMaterial({ color: '#0a0a0c' })));
    for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.OctahedronGeometry(0.05), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.2, 1.6), toneMapped: false })); e.position.set(sx * 0.11, 0.38, 0.29); g.add(e); }
    g.position.set(x, 0.77, z); g.rotation.y = ry; scene.add(g);
  }

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.7, 0.6, 0.82));
  composer.addPass(new OutputPass());
  const flashlight = addFlashlights({ scene, camera, players: holders, color: '#ffe6bf' });
  return { key, render: () => composer.render(), tick: (t) => flashlight.tick(t) };
}
