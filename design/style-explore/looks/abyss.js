import * as THREE from 'three';
import { addFlashlights } from './flashlight.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ROOM, H, LAYOUT, CLUE, canvasTexture, noise } from '../shared.js';

// Abyss: a flooded research station at the bottom of a trench. Nearly black water, and the
// only light is alive: teal and magenta anemones, drifting jellyfish, glowing glyphs, and
// rippling caustics on the sand. Marine snow falls slowly through everything.
export const ABYSS_PLAYERS = ['#ff8a3d', '#3ff0d0', '#ff4fd8'];
const TEAL = '#3ff0d0', MAGENTA = '#ff4fd8', CYAN = '#7fd8ff';

export function buildAbyss({ scene, camera, renderer }) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  scene.background = new THREE.Color('#010812');
  scene.fog = new THREE.FogExp2('#04182c', 0.1);
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.95, ...o });
  const solid = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; return o; };
  const glow = (color, k = 2.5, o = {}) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false, ...o });
  const place = (k, make) => { const { size, pos } = LAYOUT[k]; const o = make(size); o.position.set(...pos); scene.add(o); return o; };

  // Sand with rippling caustics (scrolled each frame), rough rock walls
  const caustics = canvasTexture(512, 512, (c, w, h) => {
    c.fillStyle = '#1b2a38'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(140, 240, 255, 0.35)'; c.lineWidth = 3;
    for (let i = 0; i < 70; i++) { c.beginPath(); const x = Math.random() * w, y = Math.random() * h; c.ellipse(x, y, 20 + Math.random() * 40, 12 + Math.random() * 24, Math.random() * 3, 0, Math.PI * 2); c.stroke(); }
    noise(c, w, h, 20);
  });
  caustics.wrapS = caustics.wrapT = THREE.RepeatWrapping; caustics.repeat.set(3, 3);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, ROOM * 2), std('#ffffff', { map: caustics, emissive: '#0a2a3a', emissiveMap: caustics, emissiveIntensity: 0.6 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const rock = canvasTexture(512, 256, (c, w, h) => { c.fillStyle = '#0c1824'; c.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(${30 + Math.random() * 30},${50 + Math.random() * 40},${70 + Math.random() * 40},0.5)`; c.beginPath(); c.arc(Math.random() * w, Math.random() * h, 4 + Math.random() * 26, 0, Math.PI * 2); c.fill(); } noise(c, w, h, 30); });
  rock.wrapS = rock.wrapT = THREE.RepeatWrapping; rock.repeat.set(2, 1);
  for (const [x, z, ry] of [[0, -ROOM, 0], [ROOM, 0, -Math.PI / 2], [0, ROOM, Math.PI], [-ROOM, 0, Math.PI / 2]]) {
    const geo = new THREE.PlaneGeometry(ROOM * 2, H, 24, 10);
    const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 2.3 + p.getY(i) * 1.7) * 0.12 + Math.random() * 0.06);
    geo.computeVertexNormals();
    const w = new THREE.Mesh(geo, std('#ffffff', { map: rock, flatShading: true })); w.receiveShadow = true; w.position.set(x, H / 2, z); w.rotation.y = ry; scene.add(w);
  }

  scene.add(new THREE.HemisphereLight('#3c8bb0', '#0a1824', 1.1));
  const down = new THREE.SpotLight('#7fd8ff', 30, 10, 0.6, 0.8, 1.4); down.position.set(0.5, 4.5, 0.5); down.target.position.set(0, 0, -0.5); down.castShadow = true; scene.add(down, down.target);

  // The station's leftovers: a pressure hatch, a sealed console, cargo pods; all crusted dark metal
  const metal = std('#1e2c36', { metalness: 0.6, roughness: 0.55 });
  place('door', (s) => solid(new THREE.BoxGeometry(...s), metal));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.025, 8, 40), glow(TEAL, 0.9)); rim.position.set(0, 1.4, -ROOM + 0.13); scene.add(rim);
  const wheel = solid(new THREE.TorusGeometry(0.2, 0.03, 8, 24), std('#3a4a55', { metalness: 0.8, roughness: 0.4 })); wheel.position.set(0, 1.4, -ROOM + 0.15); scene.add(wheel);
  place('keypad', (s) => solid(new THREE.BoxGeometry(...s), glow(MAGENTA, 0.75)));
  place('desk', (s) => solid(new THREE.BoxGeometry(...s), metal));
  place('shelf', (s) => solid(new THREE.BoxGeometry(...s), metal));
  place('crate', (s) => solid(new THREE.CapsuleGeometry(s[0] / 2.4, s[1] * 0.5, 4, 12), std('#2b3d48', { metalness: 0.5 })));
  place('crate2', (s) => solid(new THREE.SphereGeometry(s[0] / 2, 16, 12), std('#3a2f48', { metalness: 0.5 })));
  const key = place('key', (s) => solid(new THREE.BoxGeometry(...s), glow('#ffe27a', 1.0)));

  // Life: anemones along the walls, tube worms, jellyfish drifting overhead
  const life = [];
  const anemone = (x, z, color) => {
    const g = new THREE.Group();
    for (let i = 0; i < 9; i++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.025, 0.35, 5), glow(color, 0.85)); t.position.set(Math.cos(i) * 0.06, 0.17, Math.sin(i) * 0.06); t.rotation.set(Math.cos(i * 2) * 0.5, 0, Math.sin(i * 2) * 0.5); g.add(t); }
    const l = new THREE.PointLight(color, 0.45, 1.8); l.position.y = 0.3; g.add(l);
    g.position.set(x, 0, z); scene.add(g); life.push(g);
  };
  for (const [x, z, c] of [[-3.5, -3.4, TEAL], [3.4, -1.0, MAGENTA], [-3.6, 0.4, MAGENTA], [2.2, 3.4, TEAL], [0.9, -3.6, CYAN], [-1.2, 3.5, TEAL]]) anemone(x, z, c);
  const jellies = [];
  for (const [x, y, z, c] of [[-1.6, 2.3, -1.8, MAGENTA], [1.8, 2.5, -0.6, TEAL], [0.2, 2.7, 1.6, CYAN]]) {
    const j = new THREE.Group();
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.25, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), glow(c, 0.7, { transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })); j.add(bell);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; const tl = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.6, 3), glow(c, 0.8)); tl.position.set(Math.cos(a) * 0.15, -0.3, Math.sin(a) * 0.15); j.add(tl); }
    j.position.set(x, y, z); scene.add(j); jellies.push({ j, y, ph: x * 3 });
  }

  // The clue: glyphs grown into the rock, glowing
  const glyph = new THREE.Mesh(new THREE.PlaneGeometry(...LAYOUT.painting.size), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, color: new THREE.Color(0.85, 0.85, 0.85), map: canvasTexture(512, 256, (c, w, h) => {
    c.font = '800 112px Syne'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.shadowColor = TEAL; c.shadowBlur = 10; c.fillStyle = '#b9fff0'; c.fillText(CLUE, w / 2, h / 2);
    c.shadowBlur = 0; c.fillStyle = MAGENTA; for (let i = 0; i < 40; i++) { c.beginPath(); c.arc(30 + Math.random() * (w - 60), Math.random() < 0.5 ? 26 + Math.random() * 20 : h - 26 - Math.random() * 20, 2 + Math.random() * 4, 0, Math.PI * 2); c.fill(); }
  }) }));
  glyph.position.set(...LAYOUT.painting.pos); glyph.position.x -= 0.1; glyph.rotation.y = -Math.PI / 2; scene.add(glyph);

  // Marine snow
  const snowGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 1500 }, (_, i) => (i % 3 === 1 ? Math.random() * H : (Math.random() - 0.5) * ROOM * 2)), 3));
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: '#cfefff', size: 0.025, transparent: true, opacity: 0.6, depthWrite: false }));
  scene.add(snow);

  // Players: dark diving suits with a glowing visor, a little lamp in their own color, and a
  // dive flashlight for the dark
  const holders = [];
  for (const [i, [x, , z, ry]] of LAYOUT.players.entries()) {
    const g = new THREE.Group();
    holders.push({ group: g, forward: new THREE.Vector3(0, 0, 1), at: [0.3, -0.02, 0.2] });
    g.add(solid(new THREE.CapsuleGeometry(0.31, 0.9, 6, 16), std('#22323d', { metalness: 0.4, roughness: 0.5 })));
    const visor = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.26, 4, 10), glow(ABYSS_PLAYERS[i], 0.9)); visor.rotation.z = Math.PI / 2; visor.position.set(0, 0.36, 0.27); g.add(visor);
    const lampHead = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), glow(ABYSS_PLAYERS[i], 1.0)); lampHead.position.set(0, 0.66, 0.1); g.add(lampHead);
    const l = new THREE.PointLight(ABYSS_PLAYERS[i], 0.5, 1.8); l.position.set(0, 0.7, 0.3); g.add(l);
    g.position.set(x, 0.76, z); g.rotation.y = ry; scene.add(g);
  }

  const flashlight = addFlashlights({ scene, camera, players: holders, color: '#d8f6ff', lens: '#bff4ff', strength: 1.25 });
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.4, 0.35, 0.85));
  composer.addPass(new OutputPass());
  return {
    key,
    render: () => composer.render(),
    tick(t) {
      flashlight.tick(t);
      caustics.offset.set(Math.sin(t * 0.3) * 0.05, t * 0.02);
      for (const { j, y, ph } of jellies) { j.position.y = y + Math.sin(t * 0.8 + ph) * 0.12; j.scale.y = 1 + Math.sin(t * 2.2 + ph) * 0.08; }
      for (const [i, a] of life.entries()) a.rotation.y = Math.sin(t * 0.7 + i) * 0.3;
      const p = snowGeo.attributes.position; for (let i = 1; i < p.array.length; i += 3) { p.array[i] -= 0.002; if (p.array[i] < 0) p.array[i] = H; } p.needsUpdate = true;
    },
  };
}
