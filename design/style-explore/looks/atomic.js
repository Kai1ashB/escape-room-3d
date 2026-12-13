import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { ROOM, H, PLAYER_COLORS, LAYOUT, CLUE, canvasTexture, noise } from '../shared.js';

// Atomic Lounge: a sunny retro space-age lounge. Boomerang wallpaper,
// terrazzo floor, a porthole onto a friendly ringed planet, a starburst
// lamp, and players in bubble helmets.
export function buildAtomic({ scene, renderer }) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  scene.background = new THREE.Color('#f6efe0');
  const std = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...opts });
  const solid = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; return o; };
  const rbox = (size, color, r = 0.06) => solid(new RoundedBoxGeometry(...size, 4, Math.min(r, ...size.map((s) => s / 2 - 0.001))), std(color));
  const place = (k, color, r) => { const { size, pos } = LAYOUT[k]; const o = rbox(size, color, r); o.position.set(...pos); scene.add(o); return o; };
  const TEAL = '#2fb5a8', MUSTARD = '#f2b134', ORANGE = '#ef6f3c', CREAM = '#f6efe0', PINK = '#f49ac1', NAVY = '#24305e';

  scene.add(new THREE.HemisphereLight('#fff8ec', '#e8c9a0', 1.3));
  const sun = new THREE.DirectionalLight('#fff1d6', 2.6); sun.position.set(3, 6, 4); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); sun.shadow.radius = 6; sun.shadow.bias = -0.0005; scene.add(sun);

  const terrazzo = canvasTexture(512, 512, (c, w, h) => {
    c.fillStyle = '#efe4d0'; c.fillRect(0, 0, w, h);
    const chips = [TEAL, MUSTARD, ORANGE, PINK, '#ffffff', '#c9b79a'];
    for (let i = 0; i < 900; i++) { c.fillStyle = chips[i % chips.length]; c.beginPath(); const x = Math.random() * w, y = Math.random() * h, r = 1.5 + Math.random() * 5; c.ellipse(x, y, r, r * (0.5 + Math.random() * 0.5), Math.random() * 3, 0, Math.PI * 2); c.fill(); }
    noise(c, w, h, 8);
  });
  terrazzo.wrapS = terrazzo.wrapT = THREE.RepeatWrapping; terrazzo.repeat.set(2, 2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, ROOM * 2), std('#ffffff', { map: terrazzo, roughness: 0.35 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const rug = solid(new THREE.CylinderGeometry(1.5, 1.5, 0.03, 48), std(TEAL, { roughness: 1 })); rug.scale.z = 0.65; rug.position.set(0, 0.015, -0.5); scene.add(rug);

  // Wallpaper: boomerangs and little starbursts on cream, a teal wainscot
  const paper = canvasTexture(512, 512, (c, w, h) => {
    c.fillStyle = CREAM; c.fillRect(0, 0, w, h);
    const cols = [TEAL, MUSTARD, ORANGE];
    for (let i = 0; i < 16; i++) {
      const x = (i % 4) * 128 + 64 + ((i >> 2) % 2) * 40, y = (i >> 2) * 128 + 64;
      c.save(); c.translate(x, y); c.rotate(i * 1.7);
      if (i % 3 === 0) { c.strokeStyle = MUSTARD; c.lineWidth = 3; for (let k = 0; k < 8; k++) { c.rotate(Math.PI / 4); c.beginPath(); c.moveTo(0, 6); c.lineTo(0, 22); c.stroke(); } }
      else { c.fillStyle = cols[i % 3]; c.beginPath(); c.moveTo(-30, 10); c.quadraticCurveTo(0, -30, 30, 10); c.quadraticCurveTo(0, -8, -30, 10); c.fill(); }
      c.restore();
    }
  });
  paper.wrapS = paper.wrapT = THREE.RepeatWrapping; paper.repeat.set(5, 2);
  const wallMat = std('#ffffff', { map: paper, roughness: 0.9 });
  const wall = (x, z, ry) => {
    const g = new THREE.Group();
    const w = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, H), wallMat); w.receiveShadow = true; g.add(w);
    const low = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, 0.9), std(TEAL, { roughness: 0.8 })); low.position.set(0, -H / 2 + 0.45, 0.01); low.receiveShadow = true; g.add(low);
    const rail = solid(new THREE.BoxGeometry(ROOM * 2, 0.06, 0.05), std(MUSTARD)); rail.position.set(0, -H / 2 + 0.92, 0.03); g.add(rail);
    g.position.set(x, H / 2, z); g.rotation.y = ry; scene.add(g);
  };
  wall(0, -ROOM, 0); wall(-ROOM, 0, Math.PI / 2); wall(ROOM, 0, -Math.PI / 2); wall(0, ROOM, Math.PI);

  // Porthole onto space: stars, a ringed planet and a little moon
  const space = canvasTexture(512, 512, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, 360); g.addColorStop(0, '#3b4a9e'); g.addColorStop(1, NAVY); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff'; for (let i = 0; i < 140; i++) { c.globalAlpha = 0.4 + Math.random() * 0.6; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); } c.globalAlpha = 1;
    c.fillStyle = PINK; c.beginPath(); c.arc(300, 290, 95, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(239,111,60,0.6)'; c.fillRect(205, 270, 190, 18); c.fillRect(215, 315, 170, 12);
    c.strokeStyle = MUSTARD; c.lineWidth = 12; c.beginPath(); c.ellipse(300, 290, 170, 42, -0.3, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#e8e3d8'; c.beginPath(); c.arc(130, 140, 32, 0, Math.PI * 2); c.fill();
  });
  const porthole = new THREE.Group();
  porthole.add(new THREE.Mesh(new THREE.CircleGeometry(0.55, 48), new THREE.MeshBasicMaterial({ map: space, toneMapped: false })));
  const ring = solid(new THREE.TorusGeometry(0.58, 0.08, 16, 48), std(ORANGE, { metalness: 0.2 })); porthole.add(ring);
  for (let i = 0; i < 8; i++) { const bolt = solid(new THREE.SphereGeometry(0.025, 8, 6), std(MUSTARD)); const a = (i / 8) * Math.PI * 2; bolt.position.set(Math.cos(a) * 0.58, Math.sin(a) * 0.58, 0.07); porthole.add(bolt); }
  porthole.position.set(-2.2, 1.75, -ROOM + 0.03); scene.add(porthole);

  // Door with a round window, control-panel keypad
  const door = place('door', TEAL, 0.08);
  const dwin = new THREE.Mesh(new THREE.CircleGeometry(0.18, 32), new THREE.MeshBasicMaterial({ map: space, toneMapped: false })); dwin.position.set(0, 0.55, 0.065); door.add(dwin);
  const dring = solid(new THREE.TorusGeometry(0.19, 0.03, 10, 32), std(MUSTARD)); dring.position.set(0, 0.55, 0.07); door.add(dring);
  const knob = solid(new THREE.SphereGeometry(0.06, 16, 12), std(MUSTARD, { metalness: 0.4, roughness: 0.3 })); knob.position.set(0.45, 1.05, -ROOM + 0.15); scene.add(knob);
  const panel = place('keypad', ORANGE, 0.04);
  [TEAL, MUSTARD, PINK, CREAM, TEAL, MUSTARD].forEach((col, i) => { const b = solid(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 16), std(col)); b.rotation.x = Math.PI / 2; b.position.set(((i % 2) - 0.5) * 0.12, 0.1 - Math.floor(i / 2) * 0.1, 0.035); panel.add(b); });

  // Kidney-ish desk on tapered legs, rounded crates, a planter with a spiky plant
  const desk = new THREE.Group();
  const top = rbox([1.6, 0.08, 0.8], MUSTARD, 0.04); top.position.y = 0.36; desk.add(top);
  for (const [x, z] of [[-0.65, -0.28], [0.65, -0.28], [-0.65, 0.28], [0.65, 0.28]]) { const leg = solid(new THREE.CylinderGeometry(0.025, 0.012, 0.76, 8), std(NAVY)); leg.position.set(x * 1.05, -0.04, z * 1.1); leg.rotation.set(z * 0.3, 0, -x * 0.12); desk.add(leg); }
  desk.position.set(...LAYOUT.desk.pos); scene.add(desk);
  place('shelf', ORANGE, 0.03);
  place('crate', ORANGE, 0.12); place('crate2', PINK, 0.1);
  const pot = solid(new THREE.CylinderGeometry(0.22, 0.12, 0.4, 24), std(CREAM)); pot.position.set(3.3, 0.45, 3.0); scene.add(pot);
  for (const s of [-1, 1]) { const leg = solid(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 6), std(NAVY)); leg.position.set(3.3 + s * 0.1, 0.12, 3.0); scene.add(leg); }
  for (let i = 0; i < 9; i++) { const spike = solid(new THREE.ConeGeometry(0.04, 0.6, 6), std('#3a9d6b')); spike.position.set(3.3, 0.85, 3.0); spike.rotation.set(Math.cos(i) * 0.6, 0, Math.sin(i * 1.3) * 0.6); scene.add(spike); }

  // Starburst lamp hanging in the middle of the room
  const lamp = new THREE.Group();
  lamp.add(solid(new THREE.SphereGeometry(0.12, 20, 14), std(MUSTARD, { metalness: 0.5, roughness: 0.3 })));
  const bulbMat = new THREE.MeshStandardMaterial({ color: '#fff6d8', emissive: '#ffe7a3', emissiveIntensity: 2 });
  const dirs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [1, 1, 1], [-1, 1, -1], [1, -1, -1], [-1, -1, 1], [1, 1, -1], [-1, -1, -1]];
  for (const d of dirs) { const v = new THREE.Vector3(...d).normalize(); const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 6), std(MUSTARD)); rod.position.copy(v.clone().multiplyScalar(0.2)); rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); lamp.add(rod); const b = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), bulbMat); b.position.copy(v.clone().multiplyScalar(0.39)); lamp.add(b); }
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.6, 4), std(NAVY)); cord.position.y = 0.42; lamp.add(cord);
  lamp.position.set(-0.6, H - 0.75, -2.0); scene.add(lamp);
  const lampLight = new THREE.PointLight('#ffe7a3', 4, 6); lampLight.position.copy(lamp.position); scene.add(lampLight);

  const key = new THREE.Group();
  const kring = solid(new THREE.TorusGeometry(0.04, 0.014, 8, 20), std(MUSTARD, { metalness: 0.5, roughness: 0.3 })); kring.rotation.x = Math.PI / 2; kring.position.x = -0.07; key.add(kring);
  const kbar = rbox([0.14, 0.03, 0.04], MUSTARD, 0.012); kbar.position.x = 0.04; key.add(kbar);
  key.position.set(...LAYOUT.key.pos); scene.add(key);

  // Clue: a starburst poster
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(...LAYOUT.painting.size), std('#ffffff', { roughness: 0.9, map: canvasTexture(512, 256, (c, w, h) => {
    c.fillStyle = CREAM; c.fillRect(0, 0, w, h); c.strokeStyle = ORANGE; c.lineWidth = 10; c.strokeRect(8, 8, w - 16, h - 16);
    c.save(); c.translate(w / 2, h / 2); c.strokeStyle = MUSTARD; c.lineWidth = 5; for (let i = 0; i < 16; i++) { c.rotate(Math.PI / 8); c.beginPath(); c.moveTo(0, 40); c.lineTo(0, i % 2 ? 110 : 150); c.stroke(); } c.restore();
    c.fillStyle = TEAL; c.font = '104px Lobster'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(CLUE, w / 2, h / 2 + 4);
  }) }));
  poster.position.set(...LAYOUT.painting.pos); poster.rotation.y = -Math.PI / 2; scene.add(poster);

  // Players in bubble helmets with a little antenna
  const glass = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, transmission: 0.0, transparent: true, opacity: 0.28, clearcoat: 1 });
  for (const [i, [x, , z, ry]] of LAYOUT.players.entries()) {
    const g = new THREE.Group();
    g.add(solid(new THREE.CapsuleGeometry(0.3, 0.9, 8, 20), std(PLAYER_COLORS[i], { roughness: 0.4 })));
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.4, 28, 20), glass); helmet.position.y = 0.42; g.add(helmet);
    const collar = solid(new THREE.TorusGeometry(0.31, 0.04, 10, 28), std(CREAM)); collar.rotation.x = Math.PI / 2; collar.position.y = 0.12; g.add(collar);
    const ant = solid(new THREE.CylinderGeometry(0.01, 0.01, 0.2, 6), std(NAVY)); ant.position.y = 0.88; g.add(ant);
    const tip = solid(new THREE.SphereGeometry(0.04, 12, 8), std(MUSTARD, { emissive: MUSTARD, emissiveIntensity: 0.5 })); tip.position.y = 0.99; g.add(tip);
    for (const s of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), std(NAVY, { roughness: 0.2 })); eye.position.set(s * 0.1, 0.4, 0.27); g.add(eye); }
    g.position.set(x, 0.75, z); g.rotation.y = ry; scene.add(g);
  }
  return { key, tick: (t) => { lamp.rotation.y = t * 0.2; } };
}
