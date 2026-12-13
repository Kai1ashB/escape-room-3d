import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ROOM, H, PLAYER_COLORS, LAYOUT, CLUE, canvasTexture, noise } from '../shared.js';

// Sunset Lo-fi: a cozy room at golden hour. Soft low-poly shapes, a big
// sunset window, glowing string lights, a neon sign and players in headphones.
export function buildDusk({ scene, camera, renderer }) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  scene.background = new THREE.Color('#3b2a5c');
  const soft = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true, ...opts });
  const solid = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; return o; };
  const glowMat = (color, boost = 3) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(boost), toneMapped: false });
  const place = (k, make) => { const { size, pos } = LAYOUT[k]; const o = make(size); o.position.set(...pos); scene.add(o); return o; };

  scene.add(new THREE.HemisphereLight('#d9c9ff', '#ffb08f', 1.9));
  const sun = new THREE.DirectionalLight('#ffb070', 3.4); sun.position.set(-7, 2.4, 1.5); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 }); sun.shadow.radius = 4; sun.shadow.bias = -0.0006; scene.add(sun);
  const warm = new THREE.PointLight('#ffcf8a', 9, 9); warm.position.set(1.5, 2.6, 1.5); scene.add(warm);

  const floorTex = canvasTexture(256, 256, (c, w, h) => { c.fillStyle = '#c98f74'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(80,40,60,0.25)'; for (let i = 0; i < 8; i++) c.fillRect(0, i * 32, w, 2); noise(c, w, h, 10); });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(2, 2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, ROOM * 2), soft('#ffffff', { map: floorTex, flatShading: false })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const rug = solid(new THREE.CylinderGeometry(1.4, 1.4, 0.03, 10), soft('#ffb3a7')); rug.position.set(0.2, 0.015, -0.6); scene.add(rug);

  const wallMat = soft('#a58fd1', { flatShading: false });
  const wall = (x, z, ry, mat = wallMat) => { const w = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, H), mat); w.receiveShadow = true; w.position.set(x, H / 2, z); w.rotation.y = ry; scene.add(w); return w; };
  wall(0, -ROOM, 0); wall(ROOM, 0, -Math.PI / 2); wall(0, ROOM, Math.PI);
  // Left wall is mostly window: a sunset over a friendly little city
  const sunset = canvasTexture(1024, 384, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5b3f9e'); g.addColorStop(0.45, '#ff7eb6'); g.addColorStop(0.75, '#ffb067'); g.addColorStop(1, '#ffd98a'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff1b8'; c.beginPath(); c.arc(w * 0.55, h * 0.72, 120, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffb067'; for (let i = 0; i < 5; i++) c.fillRect(0, h * 0.68 + i * 18, w, 4 + i * 2);
    c.fillStyle = 'rgba(255,255,255,0.55)'; for (const [x, y, r] of [[160, 90, 40], [210, 80, 50], [260, 95, 36], [760, 60, 34], [800, 54, 42]]) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
    let x = 0; while (x < w) { const bw = 40 + Math.random() * 60, bh = 50 + Math.random() * 110; c.fillStyle = '#4a2f6e'; c.fillRect(x, h - bh, bw, bh); c.fillStyle = '#ffd98a'; for (let wy = h - bh + 12; wy < h - 10; wy += 20) for (let wx = x + 8; wx < x + bw - 8; wx += 16) if (Math.random() < 0.4) c.fillRect(wx, wy, 6, 8); x += bw + 4; }
  });
  const sideWall = new THREE.Group();
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2 - 1, H - 0.9), new THREE.MeshBasicMaterial({ map: sunset, toneMapped: false })); pane.position.y = 0.15; sideWall.add(pane);
  const frame = soft('#f6e6ff');
  for (const [w, h, x, y] of [[ROOM * 2, 0.45, 0, -H / 2 + 0.225], [ROOM * 2, 0.45, 0, H / 2 - 0.225], [0.5, H, -ROOM + 0.25, 0], [0.5, H, ROOM - 0.25, 0], [0.06, H - 0.9, -1.2, 0.15], [0.06, H - 0.9, 1.2, 0.15]]) { const f = solid(new THREE.BoxGeometry(w, h, 0.12), frame); f.position.set(x, y, 0); sideWall.add(f); }
  sideWall.position.set(-ROOM, H / 2, 0); sideWall.rotation.y = Math.PI / 2; scene.add(sideWall);

  // String lights along the back and right walls
  const bulb = glowMat('#ffd27a', 4);
  const wire = new THREE.LineBasicMaterial({ color: '#3b2a5c' });
  const string = (a, b) => {
    const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40; const p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI * 3) ** 2 * 0.18; pts.push(p); }
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wire));
    for (let i = 2; i < 40; i += 3) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), bulb); s.position.copy(pts[i]); s.position.y -= 0.04; scene.add(s); }
  };
  string(new THREE.Vector3(-ROOM + 0.3, H - 0.1, -ROOM + 0.05), new THREE.Vector3(ROOM - 0.05, H - 0.1, -ROOM + 0.05));
  string(new THREE.Vector3(ROOM - 0.05, H - 0.1, -ROOM + 0.05), new THREE.Vector3(ROOM - 0.05, H - 0.1, ROOM - 0.3));

  place('door', (s) => solid(new THREE.BoxGeometry(...s), soft('#ff8c6b')));
  const knob = solid(new THREE.SphereGeometry(0.06, 8, 6), soft('#ffe08a')); knob.position.set(0.45, 1.05, -ROOM + 0.15); scene.add(knob);
  place('keypad', (s) => solid(new THREE.BoxGeometry(...s), soft('#3b2a5c')));
  const keyLight = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.06), glowMat('#7cf2d6', 2)); keyLight.position.set(1.0, 1.42, -ROOM + 0.1); scene.add(keyLight);
  place('desk', (s) => solid(new THREE.BoxGeometry(...s), soft('#f2a07b')));
  place('shelf', (s) => solid(new THREE.BoxGeometry(...s), soft('#f6e6ff')));
  place('crate', (s) => solid(new THREE.BoxGeometry(...s), soft('#7cd6c0')));
  place('crate2', (s) => solid(new THREE.BoxGeometry(...s), soft('#ffd27a')));
  const key = place('key', (s) => solid(new THREE.BoxGeometry(...s), soft('#ffe08a', { emissive: '#ffb347', emissiveIntensity: 0.6 })));

  // Record player and a glowing lamp on the desk, floor cushions, a plant
  const player = new THREE.Group();
  player.add(solid(new THREE.BoxGeometry(0.5, 0.1, 0.4), soft('#f6e6ff')));
  const disc = solid(new THREE.CylinderGeometry(0.17, 0.17, 0.015, 24), soft('#2b1f40', { flatShading: false, roughness: 0.4 })); disc.position.y = 0.06; player.add(disc);
  const label = solid(new THREE.CylinderGeometry(0.05, 0.05, 0.017, 16), soft('#ff7eb6')); label.position.y = 0.062; player.add(label);
  player.position.set(-2.1, 0.85, 1.4); scene.add(player);
  const lamp = new THREE.Group();
  lamp.add(solid(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 6), soft('#3b2a5c')));
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.2, 10, 1, true), glowMat('#ffcf8a', 1.6)); shade.position.y = 0.25; lamp.add(shade);
  lamp.position.set(-3.0, 1.0, 1.7); scene.add(lamp);
  for (const [x, z, col] of [[1.2, 0.9, '#ff7eb6'], [1.8, 0.4, '#7cd6c0']]) { const cush = solid(new THREE.SphereGeometry(0.4, 8, 6), soft(col)); cush.scale.y = 0.4; cush.position.set(x, 0.15, z); scene.add(cush); }
  const pot = solid(new THREE.CylinderGeometry(0.2, 0.16, 0.35, 8), soft('#f6e6ff')); pot.position.set(3.4, 0.175, -3.4); scene.add(pot);
  for (let i = 0; i < 6; i++) { const leaf = solid(new THREE.ConeGeometry(0.1, 0.7, 4), soft('#4fb38a')); leaf.position.set(3.4 + Math.sin(i) * 0.12, 0.65, -3.4 + Math.cos(i) * 0.12); leaf.rotation.set(Math.sin(i) * 0.5, i, Math.cos(i) * 0.5); scene.add(leaf); }

  // Clue: a neon sign with the code
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.7), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, color: new THREE.Color(2.2, 2.2, 2.2), map: canvasTexture(512, 256, (c, w, h) => {
    c.font = '120px Righteous'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 10; c.strokeStyle = '#ff7eb6'; c.strokeText(CLUE, w / 2, h / 2); c.fillStyle = '#ffe1f0'; c.fillText(CLUE, w / 2, h / 2);
    c.lineWidth = 6; c.strokeStyle = '#7cf2d6'; c.beginPath(); c.roundRect(14, 14, w - 28, h - 28, 40); c.stroke();
  }) }));
  neon.position.set(ROOM - 0.02, 1.75, -1); neon.rotation.y = -Math.PI / 2; scene.add(neon);

  // Players wearing headphones
  for (const [i, [x, , z, ry]] of LAYOUT.players.entries()) {
    const g = new THREE.Group();
    g.add(solid(new THREE.CapsuleGeometry(0.3, 0.9, 6, 12), soft(PLAYER_COLORS[i])));
    const band = solid(new THREE.TorusGeometry(0.32, 0.03, 6, 16, Math.PI), soft('#f6e6ff')); band.position.y = 0.42; g.add(band);
    for (const s of [-1, 1]) {
      const cup = solid(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 10), soft('#ff7eb6')); cup.rotation.z = Math.PI / 2; cup.position.set(s * 0.32, 0.42, 0); g.add(cup);
      const eye = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.05, 4, 6), new THREE.MeshBasicMaterial({ color: '#2b1f40' })); eye.rotation.z = Math.PI / 2; eye.position.set(s * 0.1, 0.36, 0.28); g.add(eye);
    }
    g.position.set(x, 0.75, z); g.rotation.y = ry; scene.add(g);
  }

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.55, 0.5, 0.9));
  composer.addPass(new OutputPass());
  return { key, render: () => composer.render() };
}
