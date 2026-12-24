import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import '@fontsource/architects-daughter';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/600.css';
import '@fontsource/patrick-hand';
import '@fontsource/fraunces/600.css';
import '@fontsource/fraunces/800.css';
import '@fontsource/fredoka/400.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import '@fontsource/press-start-2p';
import '@fontsource/vt323';
import '@fontsource/cinzel/700.css';
import '@fontsource/cinzel/900.css';
import '@fontsource/alegreya/400.css';
import '@fontsource/alegreya/700.css';
import '@fontsource/bangers';
import '@fontsource/comic-neue/400.css';
import '@fontsource/comic-neue/700.css';
import '@fontsource/righteous';
import '@fontsource/quicksand/500.css';
import '@fontsource/quicksand/700.css';
import '@fontsource/lobster';
import '@fontsource/lexend/400.css';
import '@fontsource/lexend/600.css';
import '@fontsource/federant';
import '@fontsource/eb-garamond/400.css';
import '@fontsource/eb-garamond/600.css';
import '@fontsource/eb-garamond/700.css';
import '@fontsource/shippori-mincho/500.css';
import '@fontsource/shippori-mincho/700.css';
import '@fontsource/shippori-mincho/800.css';
import '@fontsource/special-elite';
import '@fontsource/oswald/600.css';
import '@fontsource/oswald/700.css';
import '@fontsource/syne/700.css';
import '@fontsource/syne/800.css';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/800.css';
import '@fontsource/poiret-one';
import '@fontsource/limelight';
import '@fontsource/metamorphous';
import '@fontsource/marcellus';
import '@fontsource/rubik/500.css';
import '@fontsource/rubik/800.css';
import '@fontsource/courier-prime/400.css';
import '@fontsource/courier-prime/700.css';
import '@fontsource/barlow/500.css';
import '@fontsource/barlow/600.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/im-fell-english';
import '@fontsource/im-fell-english/400-italic.css';
import '@fontsource/im-fell-english-sc';
import '@fontsource/uncial-antiqua';
import '@fontsource/almendra/400.css';
import '@fontsource/almendra/700.css';
import '@fontsource/el-messiri/400.css';
import '@fontsource/el-messiri/600.css';
import '@fontsource/el-messiri/700.css';
import '@fontsource/reem-kufi/500.css';
import '@fontsource/chakra-petch/400.css';
import '@fontsource/chakra-petch/600.css';
import '@fontsource/chakra-petch/700.css';
import '@fontsource/tilt-neon';
import '@fontsource/graduate';
import '@fontsource/archivo/500.css';
import '@fontsource/archivo/700.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/space-mono/400.css';
import '@fontsource/space-mono/700.css';
import '@fontsource/rye';
import '@fontsource/sancreek';
import '@fontsource/zilla-slab/400.css';
import '@fontsource/zilla-slab/600.css';
import '@fontsource/national-park/500.css';
import '@fontsource/national-park/700.css';
import '@fontsource/national-park/800.css';
import '@fontsource/young-serif';
import '@fontsource/caveat/700.css';
import '@fontsource/karla/500.css';
import '@fontsource/karla/700.css';
import '@fontsource/yellowtail/400.css';
import '@fontsource/alfa-slab-one/400.css';
import '@fontsource/arvo/400.css';
import '@fontsource/arvo/700.css';
import '@fontsource/abril-fatface/400.css';
import '@fontsource/old-standard-tt/400.css';
import '@fontsource/old-standard-tt/400-italic.css';
import '@fontsource/old-standard-tt/700.css';
import '@fontsource/dm-serif-display/400.css';
import '@fontsource/libre-baskerville/400.css';
import '@fontsource/libre-baskerville/400-italic.css';
import '@fontsource/libre-baskerville/700.css';
import '@fontsource/oxanium/500.css';
import '@fontsource/oxanium/700.css';
import '@fontsource/barlow-condensed/500.css';
import '@fontsource/cabin/500.css';
import '@fontsource/cabin/600.css';
import '@fontsource/cabin/700.css';
import '@fontsource/sniglet/400.css';
import '@fontsource/sniglet/800.css';
import '@fontsource/baloo-2/500.css';
import '@fontsource/baloo-2/700.css';
import './styles.css';
import './looks.css';
import { buildPixel } from './looks/pixel.js';
import { buildRustic } from './looks/rustic.js';
import { buildComic } from './looks/comic.js';
import { buildDusk } from './looks/dusk.js';
import { buildAtomic } from './looks/atomic.js';
import { buildClinic } from './looks/clinic.js';
import { buildGlass } from './looks/glass.js';
import { buildWoodblock } from './looks/woodblock.js';
import { buildNoir } from './looks/noir.js';
import { buildAbyss } from './looks/abyss.js';
import { buildDeco } from './looks/deco.js';
import { buildRuins } from './looks/ruins.js';
import { buildMarket } from './looks/market.js';
import { buildCabin } from './looks/cabin.js';
import { buildGaslight } from './looks/gaslight.js';
import { buildScriptorium } from './looks/scriptorium.js';
import { buildZellige } from './looks/zellige.js';
import { buildNeon } from './looks/neon.js';
import { buildRookie } from './looks/rookie.js';
import { buildPostcard } from './looks/postcard.js';
import { buildTrace } from './looks/trace.js';
import { buildReactor } from './looks/reactor.js';
import { buildMine } from './looks/mine.js';
import { buildCoil } from './looks/coil.js';
import { buildChess } from './looks/chess.js';
import { buildOrbit } from './looks/orbit.js';
import { buildFrontier } from './looks/frontier.js';
import { buildForest } from './looks/forest.js';
import { buildAviary } from './looks/aviary.js';
import { buildKnit } from './looks/knit.js';

const params = new URLSearchParams(location.search);
const STYLE = params.get('style') || 'blueprint';
const VIEW = params.get('view') || 'title';
document.body.dataset.style = STYLE;
document.body.dataset.view = VIEW;

import { ROOM, H, PLAYER_COLORS, canvasTexture, noise, LAYOUT, CLUE } from './shared.js';

// ---------------- Renderer & camera ----------------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(devicePixelRatio);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.getElementById('game').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 100);
camera.rotation.order = 'YXZ';
if (VIEW === 'title') { camera.position.set(2.6, 2.2, 3.4); camera.rotation.set(-0.28, 0.55, 0); }
else { camera.position.set(0.4, 1.6, 2.2); camera.rotation.set(-0.08, 0.12, 0); }

// ---------------- Style: Blueprint workshop ----------------
function buildBlueprint() {
  const ink = new THREE.Color('#eaf4ff');
  scene.background = new THREE.Color('#1f5aa6');
  scene.fog = new THREE.Fog('#1f5aa6', 9, 22);
  const fill = (c = '#2766b8', o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const lineMat = new THREE.LineBasicMaterial({ color: ink });
  const lineFaint = new THREE.LineBasicMaterial({ color: ink, transparent: true, opacity: 0.35 });
  const outlined = (geo, mat, lm = lineMat) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(geo, mat));
    g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 20), lm));
    return g;
  };
  const box = (k, c) => { const { size, pos } = LAYOUT[k]; const o = outlined(new THREE.BoxGeometry(...size), fill(c)); o.position.set(...pos); scene.add(o); return o; };

  // Floor grid: fine and coarse lines like drafting paper
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, ROOM * 2), fill('#215fad'));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const fine = new THREE.GridHelper(ROOM * 2, 32, ink, ink); fine.material.transparent = true; fine.material.opacity = 0.12; fine.position.y = 0.002; scene.add(fine);
  const coarse = new THREE.GridHelper(ROOM * 2, 8, ink, ink); coarse.material.transparent = true; coarse.material.opacity = 0.35; coarse.position.y = 0.003; scene.add(coarse);
  // Walls: faint fill, crisp edges, plus a wall grid
  const wall = (x, z, ry) => {
    const g = outlined(new THREE.PlaneGeometry(ROOM * 2, H), fill('#2463b2'));
    g.position.set(x, H / 2, z); g.rotation.y = ry; scene.add(g);
    const grid = new THREE.GridHelper(ROOM * 2, 16, ink, ink); grid.material.transparent = true; grid.material.opacity = 0.08;
    grid.rotation.x = Math.PI / 2; grid.scale.set(1, 1, H / (ROOM * 2)); grid.position.set(x, H / 2, z); grid.rotation.y = 0;
    const holder = new THREE.Group(); holder.add(grid); grid.position.set(0, 0, 0.005); holder.position.set(x, H / 2, z); holder.rotation.y = ry; scene.add(holder);
  };
  wall(0, -ROOM, 0); wall(-ROOM, 0, Math.PI / 2); wall(ROOM, 0, -Math.PI / 2); wall(0, ROOM, Math.PI);
  box('door', '#2a6dc2');
  const knob = outlined(new THREE.SphereGeometry(0.05, 12, 8), fill('#2a6dc2')); knob.position.set(0.45, 1.05, -ROOM + 0.14); scene.add(knob);
  box('keypad', '#163f78');
  box('desk'); box('shelf'); box('crate'); box('crate2');
  const key = box('key', '#ffd166');
  // Dimension annotation over the desk
  const dim = new THREE.Group();
  const pts = [[-3.3, 1.0, 1.9], [-1.7, 1.0, 1.9]];
  dim.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(...p))), lineMat));
  for (const p of pts) dim.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(p[0], 0.9, p[2]), new THREE.Vector3(p[0], 1.1, p[2])]), lineMat));
  scene.add(dim);
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.2), new THREE.MeshBasicMaterial({ transparent: true, map: canvasTexture(256, 64, (c) => { c.fillStyle = '#eaf4ff'; c.font = '34px "Architects Daughter"'; c.textAlign = 'center'; c.fillText('1.60 m', 128, 44); }) }));
  label.position.set(-2.5, 1.15, 1.9); label.lookAt(camera.position); scene.add(label);
  // Clue painting as a pinned sketch
  const paint = new THREE.Mesh(new THREE.PlaneGeometry(...LAYOUT.painting.size), new THREE.MeshBasicMaterial({ map: canvasTexture(512, 256, (c, w, h) => {
    c.fillStyle = '#2a6dc2'; c.fillRect(0, 0, w, h); c.strokeStyle = '#eaf4ff'; c.lineWidth = 6; c.strokeRect(10, 10, w - 20, h - 20);
    c.setLineDash([10, 8]); c.lineWidth = 2; c.strokeRect(28, 28, w - 56, h - 56); c.setLineDash([]);
    c.fillStyle = '#eaf4ff'; c.font = '96px "Architects Daughter"'; c.textAlign = 'center'; c.fillText(CLUE, w / 2, 160);
  }) }));
  paint.position.set(...LAYOUT.painting.pos); paint.rotation.y = -Math.PI / 2; scene.add(paint);
  // Players: character-colored fill, white outline
  for (const [i, [x, , z, ry]] of LAYOUT.players.entries()) {
    const g = outlined(new THREE.CapsuleGeometry(0.3, 1.0, 6, 14), fill(PLAYER_COLORS[i]), lineFaint);
    g.position.set(x, 0.8, z); g.rotation.y = ry; scene.add(g);
    const visor = outlined(new THREE.BoxGeometry(0.34, 0.1, 0.12), fill('#eaf4ff')); visor.position.set(0, 0.45, 0.26); g.add(visor);
  }
  return { key };
}

// ---------------- Style: Papercraft diorama ----------------
function buildPaper() {
  scene.background = new THREE.Color('#f6e7cf');
  const grain = (base) => canvasTexture(256, 256, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); noise(c, w, h, 18); for (let i = 0; i < 160; i++) { c.strokeStyle = 'rgba(0,0,0,0.04)'; c.beginPath(); const x = Math.random() * w, y = Math.random() * h; c.moveTo(x, y); c.lineTo(x + Math.random() * 30 - 15, y + Math.random() * 30 - 15); c.stroke(); } });
  const tones = new Uint8Array([90, 170, 255]);
  const gradientMap = new THREE.DataTexture(tones, 3, 1, THREE.RedFormat); gradientMap.minFilter = gradientMap.magFilter = THREE.NearestFilter; gradientMap.needsUpdate = true;
  const paper = (color) => { const t = grain('#ffffff'); t.wrapS = t.wrapT = THREE.RepeatWrapping; return new THREE.MeshToonMaterial({ color, map: t, gradientMap }); };
  const edge = new THREE.LineBasicMaterial({ color: '#6b4e3a', transparent: true, opacity: 0.55 });
  const sheet = (geo, color) => { const g = new THREE.Group(); const m = new THREE.Mesh(geo, paper(color)); m.castShadow = m.receiveShadow = true; g.add(m); g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 25), edge)); return g; };
  const box = (k, c) => { const { size, pos } = LAYOUT[k]; const o = sheet(new THREE.BoxGeometry(...size), c); o.position.set(...pos); scene.add(o); return o; };

  scene.add(new THREE.HemisphereLight('#fff8ec', '#e9d2b4', 1.6));
  const sun = new THREE.DirectionalLight('#fff3dc', 2.2); sun.position.set(3, 6, 4); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); sun.shadow.radius = 6; sun.shadow.bias = -0.0005; scene.add(sun);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, ROOM * 2), paper('#efd9b8')); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  // Floor "paper tiles": slightly offset cut squares
  for (let x = -3; x <= 3; x += 2) for (let z = -3; z <= 3; z += 2) {
    const t = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 1.86), paper((x + z) % 4 === 0 ? '#f4e2c4' : '#ead0aa'));
    t.rotation.x = -Math.PI / 2; t.rotation.z = (Math.random() - 0.5) * 0.04; t.position.set(x, 0.004, z); t.receiveShadow = true; scene.add(t);
  }
  const wall = (x, z, ry, color) => {
    const g = new THREE.Group();
    const back = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, H), paper(color)); back.receiveShadow = true; g.add(back);
    // Scalloped paper trim along the top, a layered wainscot below
    const wains = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, 1.0), paper('#f7c9a9')); wains.position.set(0, -1.0, 0.02); wains.receiveShadow = true; g.add(wains);
    for (let i = -ROOM + 0.25; i < ROOM; i += 0.5) { const s = new THREE.Mesh(new THREE.CircleGeometry(0.25, 20, Math.PI, Math.PI), paper('#9ccfb4')); s.position.set(i, H / 2 - 0.02, 0.03); g.add(s); }
    g.position.set(x, H / 2, z); g.rotation.y = ry; scene.add(g);
  };
  wall(0, -ROOM, 0, '#fbe9d0'); wall(-ROOM, 0, Math.PI / 2, '#fdf0dc'); wall(ROOM, 0, -Math.PI / 2, '#fdf0dc'); wall(0, ROOM, Math.PI, '#fbe9d0');
  box('door', '#e98b6d');
  const knob = sheet(new THREE.SphereGeometry(0.06, 16, 10), '#ffd166'); knob.position.set(0.45, 1.05, -ROOM + 0.15); scene.add(knob);
  box('keypad', '#6c8ead'); box('desk', '#c98f63'); box('shelf', '#b9825c'); box('crate', '#8fc4a4'); box('crate2', '#f2b880');
  const key = box('key', '#ffc93c');
  // Paper plant in a pot
  const pot = sheet(new THREE.CylinderGeometry(0.22, 0.17, 0.4, 7), '#e98b6d'); pot.position.set(-3.3, 0.2, -3.2); scene.add(pot);
  for (let i = 0; i < 5; i++) { const leaf = sheet(new THREE.ConeGeometry(0.12, 0.7, 4), '#7cbf8e'); leaf.position.set(-3.3 + Math.sin(i * 1.3) * 0.1, 0.7, -3.2 + Math.cos(i * 1.3) * 0.1); leaf.rotation.set(Math.sin(i) * 0.4, i, Math.cos(i) * 0.4); scene.add(leaf); }
  const paint = new THREE.Mesh(new THREE.PlaneGeometry(...LAYOUT.painting.size), new THREE.MeshToonMaterial({ gradientMap, map: canvasTexture(512, 256, (c, w, h) => {
    c.fillStyle = '#fff6e6'; c.fillRect(0, 0, w, h); noise(c, w, h, 14);
    c.fillStyle = '#9ccfb4'; c.beginPath(); c.arc(80, 200, 120, 0, Math.PI * 2); c.fill(); c.fillStyle = '#f7c9a9'; c.beginPath(); c.arc(440, 230, 110, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#4a3428'; c.font = '104px "Patrick Hand"'; c.textAlign = 'center'; c.fillText(CLUE, w / 2, 160);
  }) }));
  paint.position.set(...LAYOUT.painting.pos); paint.rotation.y = -Math.PI / 2; scene.add(paint);
  for (const [i, [x, , z, ry]] of LAYOUT.players.entries()) {
    const g = sheet(new THREE.CapsuleGeometry(0.3, 1.0, 4, 8), PLAYER_COLORS[i]);
    g.position.set(x, 0.8, z); g.rotation.y = ry; scene.add(g);
    for (const s of [-1, 1]) { const eye = new THREE.Mesh(new THREE.CircleGeometry(0.045, 12), new THREE.MeshBasicMaterial({ color: '#3b2a20' })); eye.position.set(s * 0.1, 0.45, 0.301); g.add(eye); }
  }
  return { key };
}

// ---------------- Style: Candy clay toybox ----------------
function buildClay() {
  const sky = canvasTexture(16, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffd6e8'); g.addColorStop(1, '#c9e8ff'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  scene.background = sky;
  const clayTex = canvasTexture(256, 256, (c, w, h) => { c.fillStyle = '#808080'; c.fillRect(0, 0, w, h); noise(c, w, h, 40); });
  clayTex.wrapS = clayTex.wrapT = THREE.RepeatWrapping;
  const clay = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0, bumpMap: clayTex, bumpScale: 0.6 });
  const rounded = (size, color, r = 0.08) => { const m = new THREE.Mesh(new RoundedBoxGeometry(...size, 5, Math.min(r, ...size.map((s) => s / 2 - 0.001))), clay(color)); m.castShadow = m.receiveShadow = true; return m; };
  const box = (k, c, r) => { const { size, pos } = LAYOUT[k]; const o = rounded(size, c, r); o.position.set(...pos); scene.add(o); return o; };

  scene.add(new THREE.HemisphereLight('#fff4fb', '#d6c4ff', 1.5));
  const sun = new THREE.DirectionalLight('#fff7ea', 2.4); sun.position.set(-3, 6, 4); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); sun.shadow.radius = 8; sun.shadow.bias = -0.0005; scene.add(sun);
  const fillL = new THREE.PointLight('#ffd1a8', 6, 10); fillL.position.set(2, 2.6, 1); scene.add(fillL);

  const floor = rounded([ROOM * 2, 0.2, ROOM * 2], '#ffe3a3', 0.1); floor.position.y = -0.1; scene.add(floor);
  // Rug
  const rug = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.04, 48), clay('#ff9fb8')); rug.position.set(0, 0.02, 0); rug.receiveShadow = true; scene.add(rug);
  const rug2 = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.05, 48), clay('#ffc4d3')); rug2.position.set(0, 0.03, 0); rug2.receiveShadow = true; scene.add(rug2);
  const wall = (pos, size, color) => { const w = rounded(size, color, 0.12); w.position.set(...pos); scene.add(w); };
  wall([0, H / 2, -ROOM - 0.1], [ROOM * 2 + 0.4, H, 0.2], '#a8d8ff');
  wall([-ROOM - 0.1, H / 2, 0], [0.2, H, ROOM * 2], '#b9f0d2');
  wall([ROOM + 0.1, H / 2, 0], [0.2, H, ROOM * 2], '#b9f0d2');
  wall([0, H / 2, ROOM + 0.1], [ROOM * 2 + 0.4, H, 0.2], '#a8d8ff');
  // Chunky baseboard bumps
  for (let x = -3.5; x <= 3.5; x += 1) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), clay('#7cc4ff')); b.scale.y = 0.6; b.position.set(x, 0.1, -ROOM + 0.05); b.castShadow = true; scene.add(b); }
  box('door', '#ff8a5c', 0.12);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 20, 14), clay('#ffd23f')); knob.position.set(0.45, 1.05, -ROOM + 0.17); knob.castShadow = true; scene.add(knob);
  box('keypad', '#6c63ff', 0.05);
  box('desk', '#ffb74d', 0.12); box('shelf', '#ff8fab', 0.04); box('crate', '#7ee0a8', 0.12); box('crate2', '#c79bff', 0.1);
  const key = box('key', '#ffd23f', 0.02);
  // Gumdrop lamp
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), clay('#fff1a8')); lamp.position.set(0, H - 0.02, 0); lamp.rotation.x = Math.PI; scene.add(lamp);
  const paint = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.7, 1.3, 4, 0.03), [clay('#ffffff'), clay('#ffffff'), clay('#ffffff'), clay('#ffffff'), clay('#ffffff'), clay('#ffffff')]);
  paint.position.set(ROOM - 0.03, 1.7, -1); scene.add(paint);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.55), new THREE.MeshStandardMaterial({ roughness: 0.9, map: canvasTexture(512, 256, (c, w, h) => {
    c.fillStyle = '#fff8e7'; c.fillRect(0, 0, w, h); c.fillStyle = '#5b3fd6'; c.font = '700 120px Fredoka'; c.textAlign = 'center'; c.fillText(CLUE, w / 2, 170);
  }) }));
  face.position.set(ROOM - 0.065, 1.7, -1); face.rotation.y = -Math.PI / 2; scene.add(face);
  for (const [i, [x, , z, ry]] of LAYOUT.players.entries()) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.9, 8, 20), clay(PLAYER_COLORS[i])); body.castShadow = true; g.add(body);
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), clay('#ffffff')); eye.position.set(s * 0.11, 0.38, 0.27); g.add(eye);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), clay('#2b2240')); pupil.position.set(s * 0.11, 0.38, 0.34); g.add(pupil);
    }
    g.position.set(x, 0.78, z); g.rotation.y = ry; scene.add(g);
  }
  return { key };
}

const ctx = { scene, camera, renderer, VIEW };
const looks = { blueprint: buildBlueprint, paper: buildPaper, clay: buildClay, pixel: buildPixel, rustic: buildRustic, comic: buildComic, dusk: buildDusk, atomic: buildAtomic, clinic: buildClinic, glass: buildGlass, woodblock: buildWoodblock, noir: buildNoir, abyss: buildAbyss, deco: buildDeco, ruins: buildRuins, market: buildMarket, cabin: buildCabin, gaslight: buildGaslight, scriptorium: buildScriptorium, zellige: buildZellige, neon: buildNeon, orbit: buildOrbit, frontier: buildFrontier, forest: buildForest, aviary: buildAviary, knit: buildKnit, rookie: buildRookie, postcard: buildPostcard, trace: buildTrace, reactor: buildReactor, mine: buildMine, coil: buildCoil, chess: buildChess };
// Canvas textures draw text, so load the fonts they use before building
const CANVAS_FONTS = ['700 40px "National Park"', '800 40px "National Park"', '40px "Young Serif"', '700 40px Caveat', '700 40px Karla', '40px "IM Fell English"', 'italic 40px "IM Fell English"', '40px "IM Fell English SC"', '40px "Uncial Antiqua"', '40px Almendra', '600 40px "El Messiri"', '700 40px "Chakra Petch"', '40px "Tilt Neon"', '40px Graduate', '700 40px Archivo', '40px Yellowtail', '600 40px "Barlow Condensed"', '700 40px "Barlow Condensed"', '40px "Alfa Slab One"', '40px "Abril Fatface"', 'italic 40px "Old Standard TT"', '40px "DM Serif Display"', '700 40px "Libre Baskerville"', 'italic 40px "Libre Baskerville"', '600 40px Cabin', '700 40px Cabin', '700 40px "Space Grotesk"', '40px "Space Mono"', '700 40px "Space Mono"', '40px Rye', '40px Sancreek', '600 40px "Zilla Slab"', '34px "Architects Daughter"', '104px "Patrick Hand"', '700 120px Fredoka', '16px "Press Start 2P"', '20px VT323', '700 40px Cinzel', '400 40px Alegreya', '40px Bangers', '700 40px "Comic Neue"', '40px Righteous', '40px Lobster', '600 40px Lexend', '40px Federant', '800 40px "Shippori Mincho"', '40px "Special Elite"', '700 40px Oswald', '800 40px Syne', '40px Limelight', '40px Metamorphous', '40px Marcellus', '800 40px Rubik', '600 40px Rubik', '700 40px "Courier Prime"', '700 40px "Barlow Condensed"', '600 40px "Barlow Condensed"'];
Promise.all(CANVAS_FONTS.map((f) => document.fonts.load(f))).then(() => {
  const built = looks[STYLE](ctx);
  renderer.setAnimationLoop((ms) => {
    const t = ms / 1000;
    built.key.rotation.y = t * 0.8;
    built.key.position.y = 0.86 + Math.sin(t * 2) * 0.02;
    built.tick?.(t);
    if (built.render) built.render(); else renderer.render(scene, camera);
  });
  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('ready')));
});
