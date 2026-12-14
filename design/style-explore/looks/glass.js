import * as THREE from 'three';
import { addFlashlights } from './flashlight.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ROOM, H, LAYOUT, CLUE, canvasTexture, noise } from '../shared.js';

// Chapel Glass: a dark stone room lit only through stained glass. Jewel-coloured panes in
// black lead, and the colours landing on the floor in pools.
const JEWELS = ['#b3122e', '#1d4fb8', '#14875a', '#f2a51a', '#6b2fa0', '#0f8fa8', '#d9541e'];
export const GLASS_PLAYERS = ['#c8213a', '#2a63d4', '#1d9c68'];

// A pane of stained glass: random cells in jewel colours, leaded, inside a pointed arch (or a rose)
function glassTexture(w, h, { seed = 1, shape = 'arch' } = {}) {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return canvasTexture(w, h, (c) => {
    c.fillStyle = '#0a0a0c'; c.fillRect(0, 0, w, h);
    c.save();
    c.beginPath();
    if (shape === 'rose') c.arc(w / 2, h / 2, w / 2 - 6, 0, Math.PI * 2);
    else { c.moveTo(6, h - 6); c.lineTo(6, w / 2); c.quadraticCurveTo(6, 6, w / 2, 4); c.quadraticCurveTo(w - 6, 6, w - 6, w / 2); c.lineTo(w - 6, h - 6); c.closePath(); }
    c.clip();
    if (shape === 'rose') {
      for (let ring = 4; ring >= 1; ring--) for (let i = 0; i < 12; i++) {
        const a0 = (i / 12) * Math.PI * 2, a1 = ((i + 1) / 12) * Math.PI * 2, r = (ring / 4) * (w / 2);
        c.beginPath(); c.moveTo(w / 2, h / 2); c.arc(w / 2, h / 2, r, a0, a1); c.closePath();
        c.fillStyle = JEWELS[(i + ring * 3) % JEWELS.length]; c.fill();
      }
    } else {
      // irregular quads on a jittered grid
      const cols = 4, rows = Math.round((h / w) * 4), pts = [];
      for (let y = 0; y <= rows; y++) for (let x = 0; x <= cols; x++) pts.push([x * (w / cols) + (x % cols ? (rnd() - 0.5) * 28 : 0), y * (h / rows) + (y % rows ? (rnd() - 0.5) * 28 : 0)]);
      const P = (x, y) => pts[y * (cols + 1) + x];
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        c.beginPath(); c.moveTo(...P(x, y)); c.lineTo(...P(x + 1, y)); c.lineTo(...P(x + 1, y + 1)); c.lineTo(...P(x, y + 1)); c.closePath();
        c.fillStyle = JEWELS[Math.floor(rnd() * JEWELS.length)]; c.fill();
      }
    }
    // the glass isn't even: streaks and bubbles
    for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(255,255,255,${rnd() * 0.12})`; c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 8); }
    // lead: every cell edge in thick black
    c.strokeStyle = '#0a0a0c'; c.lineWidth = 7; c.lineJoin = 'round';
    if (shape === 'rose') {
      for (let ring = 1; ring <= 4; ring++) { c.beginPath(); c.arc(w / 2, h / 2, (ring / 4) * (w / 2), 0, Math.PI * 2); c.stroke(); }
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2 + Math.cos(a) * w / 2, h / 2 + Math.sin(a) * w / 2); c.stroke(); }
    } else {
      const cols = 4, rows = Math.round((h / w) * 4);
      s = seed; const pts = [];
      for (let y = 0; y <= rows; y++) for (let x = 0; x <= cols; x++) pts.push([x * (w / cols) + (x % cols ? (rnd() - 0.5) * 28 : 0), y * (h / rows) + (y % rows ? (rnd() - 0.5) * 28 : 0)]);
      const P = (x, y) => pts[y * (cols + 1) + x];
      for (let y = 0; y <= rows; y++) { c.beginPath(); for (let x = 0; x <= cols; x++) c.lineTo(...P(x, y)); c.stroke(); }
      for (let x = 0; x <= cols; x++) { c.beginPath(); for (let y = 0; y <= rows; y++) c.lineTo(...P(x, y)); c.stroke(); }
    }
    c.restore();
  });
}

export function buildGlass({ scene, camera, renderer }) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  scene.background = new THREE.Color('#07060b');
  scene.fog = new THREE.Fog('#0c0a12', 6, 16);
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
  const solid = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; return o; };
  const place = (k, make) => { const { size, pos } = LAYOUT[k]; const o = make(size); o.position.set(...pos); scene.add(o); return o; };

  // Stone: big grey-violet blocks, dark mortar
  const stone = (rep) => {
    const t = canvasTexture(512, 512, (c, w, h) => {
      c.fillStyle = '#1b1820'; c.fillRect(0, 0, w, h);
      for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) {
        const bx = x * 136 + (y % 2) * 68 + 4, by = y * 64 + 4, v = 46 + Math.random() * 22;
        c.fillStyle = `rgb(${v},${v - 4},${v + 8})`; c.fillRect(bx, by, 128, 56);
      }
      noise(c, w, h, 26);
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t;
  };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, ROOM * 2), std('#ffffff', { map: stone([3, 3]), roughness: 0.7 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const wallMat = std('#ffffff', { map: stone([3, 1.2]) });
  for (const [x, z, ry] of [[0, -ROOM, 0], [ROOM, 0, -Math.PI / 2], [0, ROOM, Math.PI], [-ROOM, 0, Math.PI / 2]]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, H), wallMat); w.receiveShadow = true; w.position.set(x, H / 2, z); w.rotation.y = ry; scene.add(w);
  }

  // Lancet windows in the left wall and a rose window over the door, glowing
  const glow = (tex, boost = 1.6) => new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(boost, boost, boost), toneMapped: false, transparent: true });
  const winTex = [glassTexture(256, 640, { seed: 3 }), glassTexture(256, 640, { seed: 11 })];
  for (const [i, z] of [[0, -2.4], [1, 0.6]]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 2.25), glow(winTex[i]));
    win.position.set(-ROOM + 0.02, 1.6, z); win.rotation.y = Math.PI / 2; scene.add(win);
    // the colours fall on the floor: a spotlight that projects the window
    const spot = new THREE.SpotLight('#ffffff', 60, 12, 0.42, 0.35, 1.2);
    spot.position.set(-ROOM - 1.6, 4.4, z); spot.target.position.set(-1.3, 0, z + 0.4);
    spot.map = winTex[i]; spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0008;
    scene.add(spot, spot.target);
  }
  const rose = new THREE.Mesh(new THREE.CircleGeometry(0.5, 48), glow(glassTexture(512, 512, { shape: 'rose' }), 1.8)); rose.position.set(0, 2.55, -ROOM + 0.02); scene.add(rose);

  scene.add(new THREE.HemisphereLight('#6e62a0', '#2a2228', 0.95));
  const candle = new THREE.PointLight('#ffb35a', 6, 6, 1.6); candle.position.set(-2.4, 1.3, 1.6); scene.add(candle);

  // Dark oak with iron straps; a brass keypad; the key glints gold
  const oak = std('#3a2a1e', { roughness: 0.75 });
  place('door', (s) => solid(new THREE.BoxGeometry(...s), oak));
  for (const y of [0.45, 1.7]) { const strap = solid(new THREE.BoxGeometry(1.24, 0.08, 0.02), std('#18171a', { metalness: 0.6, roughness: 0.5 })); strap.position.set(0, y, -ROOM + 0.13); scene.add(strap); }
  place('keypad', (s) => solid(new THREE.BoxGeometry(...s), std('#a8823a', { metalness: 0.8, roughness: 0.35 })));
  place('desk', (s) => solid(new THREE.BoxGeometry(...s), oak));
  place('shelf', (s) => solid(new THREE.BoxGeometry(...s), oak));
  place('crate', (s) => solid(new THREE.BoxGeometry(...s), std('#4a3626')));
  place('crate2', (s) => solid(new THREE.BoxGeometry(...s), std('#2f2520')));
  const key = place('key', (s) => solid(new THREE.BoxGeometry(...s), std('#e2b24a', { metalness: 1, roughness: 0.25, emissive: '#7a4a10', emissiveIntensity: 0.6 })));
  // candles on the desk
  for (const [dx, hgt] of [[-0.5, 0.3], [-0.35, 0.22], [0.55, 0.26]]) {
    const c = solid(new THREE.CylinderGeometry(0.035, 0.035, hgt, 10), std('#efe6cf')); c.position.set(-2.5 + dx, 0.8 + hgt / 2, 1.75); scene.add(c);
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2, 0.8), toneMapped: false })); f.scale.y = 1.8; f.position.set(-2.5 + dx, 0.84 + hgt, 1.75); scene.add(f);
  }

  // The clue: an illuminated page, gilt border, the code in uncials
  const page = new THREE.Mesh(new THREE.PlaneGeometry(...LAYOUT.painting.size), std('#ffffff', { roughness: 0.6, map: canvasTexture(512, 256, (c, w, h) => {
    c.fillStyle = '#e9dcbc'; c.fillRect(0, 0, w, h); noise(c, w, h, 18);
    c.strokeStyle = '#b8872c'; c.lineWidth = 10; c.strokeRect(12, 12, w - 24, h - 24);
    c.strokeStyle = '#7a1424'; c.lineWidth = 3; c.strokeRect(26, 26, w - 52, h - 52);
    c.fillStyle = '#7a1424'; c.font = '110px "Uncial Antiqua"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(CLUE, w / 2, h / 2 + 6);
    for (const [x, y] of [[26, 26], [w - 26, 26], [26, h - 26], [w - 26, h - 26]]) { c.fillStyle = '#1d4fb8'; c.beginPath(); c.arc(x, y, 9, 0, Math.PI * 2); c.fill(); }
  }) }));
  page.position.set(...LAYOUT.painting.pos); page.rotation.y = -Math.PI / 2; scene.add(page);

  // Players: faceted glass figures, each a jewel, with lead seams and bright little eyes,
  // each carrying a torch (the chapel is dark between the windows)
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
  const torch = addFlashlights({ scene, camera, players: holders, color: '#ffe6bf' });
  return { key, render: () => composer.render(), tick: (t) => torch.tick(t) };
}
