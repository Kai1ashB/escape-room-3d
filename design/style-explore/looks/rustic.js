import * as THREE from 'three';
import { ROOM, H, PLAYER_COLORS, LAYOUT, canvasTexture, noise } from '../shared.js';

// Rustic Adventure: a sunny explorer's lodge. Log walls, plank floors,
// brass fittings, a treasure map, and players in explorer hats.
export function buildRustic({ scene, renderer }) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  scene.background = new THREE.Color('#bfe3ff');
  const std = (opts) => new THREE.MeshStandardMaterial({ roughness: 0.85, ...opts });
  const solid = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; return o; };
  const brass = std({ color: '#d4a84b', roughness: 0.35, metalness: 0.55, emissive: '#3a2500', emissiveIntensity: 0.4 });
  const iron = std({ color: '#3b3330', roughness: 0.6, metalness: 0.3 });

  const planks = (base, count, vertical = true) => canvasTexture(256, 256, (c, w, h) => {
    const tones = ['#000', '#fff'];
    for (let i = 0; i < count; i++) {
      const shade = (Math.random() - 0.5) * 0.14;
      const col = new THREE.Color(base).offsetHSL(0, 0, shade).getStyle();
      c.fillStyle = col;
      const size = w / count;
      if (vertical) c.fillRect(i * size, 0, size, h); else c.fillRect(0, i * size, w, size);
      c.strokeStyle = 'rgba(40,20,5,0.18)';
      for (let g = 0; g < 7; g++) { c.beginPath(); const o = i * size + Math.random() * size; if (vertical) { c.moveTo(o, 0); c.bezierCurveTo(o + 4, h / 3, o - 4, h * 2 / 3, o, h); } else { c.moveTo(0, o); c.bezierCurveTo(w / 3, o + 4, w * 2 / 3, o - 4, w, o); } c.stroke(); }
      c.fillStyle = 'rgba(40,20,5,0.55)';
      if (vertical) c.fillRect(i * size, 0, 2, h); else c.fillRect(0, i * size, w, 2);
    }
    noise(c, w, h, 14); void tones;
  });

  scene.add(new THREE.HemisphereLight('#fff3dc', '#8a5a32', 1.4));
  const sun = new THREE.DirectionalLight('#ffe7b8', 3.2); sun.position.set(-4, 6, 3); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); sun.shadow.radius = 5; sun.shadow.bias = -0.0005; scene.add(sun);
  const glow = new THREE.PointLight('#ffb35c', 5, 6); glow.position.set(-2.3, 1.4, 1.2); scene.add(glow);

  // Plank floor and a woven rug
  const floorTex = planks('#b7814f', 8); floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(2, 2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, ROOM * 2), std({ map: floorTex })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const rugTex = canvasTexture(256, 256, (c, w, h) => {
    const bands = ['#b8432f', '#f1e2c0', '#2f6b4f', '#f1e2c0', '#d98c2b', '#f1e2c0', '#b8432f'];
    bands.forEach((b, i) => { c.fillStyle = b; c.fillRect(0, (i * h) / bands.length, w, h / bands.length + 1); });
    c.fillStyle = 'rgba(241,226,192,0.9)'; for (let x = 0; x < w; x += 32) for (let y = 36; y < h; y += 73) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 16, y - 10); c.lineTo(x + 32, y); c.lineTo(x + 16, y + 10); c.fill(); }
    noise(c, w, h, 22);
  });
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3, 2), std({ map: rugTex, roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.006, -0.4); rug.receiveShadow = true; scene.add(rug);

  // Log walls: stacked rounded logs in front of a plank backing
  const logMat = std({ color: '#d29a62', map: planks('#c48a52', 1, false) });
  const backMat = std({ color: '#8a5a32' });
  const wall = (x, z, ry) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, H), backMat));
    for (let i = 0; i < 10; i++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, ROOM * 2 + 0.3, 14), logMat);
      log.rotation.z = Math.PI / 2; log.position.set(0, -H / 2 + 0.15 + i * 0.3, 0.02); log.receiveShadow = true; g.add(log);
    }
    g.position.set(x, H / 2, z); g.rotation.y = ry; scene.add(g);
  };
  wall(0, -ROOM, 0); wall(-ROOM, 0, Math.PI / 2); wall(ROOM, 0, -Math.PI / 2); wall(0, ROOM, Math.PI);
  // Plank ceiling and beams
  const ceilTex = planks('#b98252', 8); ceilTex.wrapS = ceilTex.wrapT = THREE.RepeatWrapping; ceilTex.repeat.set(2, 2);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, ROOM * 2), std({ map: ceilTex })); ceil.rotation.x = Math.PI / 2; ceil.position.y = H; scene.add(ceil);
  for (const z of [-2.5, 0, 2.5]) { const beam = solid(new THREE.BoxGeometry(ROOM * 2, 0.22, 0.25), std({ color: '#7a4b27' })); beam.position.set(0, H - 0.11, z); scene.add(beam); }

  // Window with a sunny landscape
  const view = canvasTexture(512, 384, (c, w, h) => {
    const sky = c.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#7cc8ff'); sky.addColorStop(1, '#d9f1ff'); c.fillStyle = sky; c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff6c9'; c.beginPath(); c.arc(400, 80, 40, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.9)'; for (const [x, y] of [[100, 90], [160, 70], [220, 95]]) { c.beginPath(); c.arc(x, y, 34, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = '#9db7d9'; c.beginPath(); c.moveTo(0, 260); c.lineTo(120, 150); c.lineTo(230, 250); c.lineTo(340, 140); c.lineTo(512, 260); c.lineTo(512, h); c.lineTo(0, h); c.fill();
    c.fillStyle = '#6fb36a'; c.beginPath(); c.moveTo(0, 300); c.quadraticCurveTo(256, 230, 512, 300); c.lineTo(512, h); c.lineTo(0, h); c.fill();
    c.fillStyle = '#3f8a4f'; for (let x = 20; x < w; x += 46) { c.beginPath(); c.moveTo(x, 330); c.lineTo(x + 14, 290); c.lineTo(x + 28, 330); c.fill(); }
  });
  const win = new THREE.Group();
  win.add(new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.0), new THREE.MeshBasicMaterial({ map: view, toneMapped: false })));
  const frameMat = std({ color: '#5e3a1e' });
  for (const [w, h, x, y] of [[1.45, 0.08, 0, 0.54], [1.45, 0.12, 0, -0.54], [0.08, 1.1, -0.69, 0], [0.08, 1.1, 0.69, 0], [0.05, 1.0, 0, 0], [1.3, 0.05, 0, 0]]) { const f = solid(new THREE.BoxGeometry(w, h, 0.08), frameMat); f.position.set(x, y, 0.04); win.add(f); }
  win.position.set(-2.3, 1.7, -ROOM + 0.2); scene.add(win);

  // Plank door with iron bands and a ring pull
  const doorTex = planks('#9a6438', 5);
  const door = new THREE.Group();
  door.add(solid(new THREE.BoxGeometry(...LAYOUT.door.size), std({ map: doorTex })));
  for (const y of [-0.7, 0.7]) { const band = solid(new THREE.BoxGeometry(1.22, 0.1, 0.03), iron); band.position.set(0, y, 0.07); door.add(band); }
  const ring = solid(new THREE.TorusGeometry(0.07, 0.015, 8, 20), brass); ring.position.set(0.42, -0.05, 0.1); door.add(ring);
  door.position.set(...LAYOUT.door.pos); door.position.z += 0.14; scene.add(door);
  // Keypad becomes a brass combination lock with four dials
  const lock = new THREE.Group();
  lock.add(solid(new THREE.BoxGeometry(0.34, 0.42, 0.06), brass));
  for (let i = 0; i < 4; i++) { const d = solid(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 12), std({ color: '#efe3c8' })); d.rotation.z = Math.PI / 2; d.position.set(0, 0.13 - i * 0.085, 0.05); lock.add(d); }
  lock.position.set(...LAYOUT.keypad.pos); lock.position.z += 0.16; scene.add(lock);

  // Table with a lantern and an open journal
  const wood = std({ map: planks('#a66c3c', 4, false) });
  const table = new THREE.Group();
  const top = solid(new THREE.BoxGeometry(1.6, 0.08, 0.8), wood); top.position.y = 0.36; table.add(top);
  for (const [x, z] of [[-0.7, -0.32], [0.7, -0.32], [-0.7, 0.32], [0.7, 0.32]]) { const leg = solid(new THREE.BoxGeometry(0.08, 0.76, 0.08), wood); leg.position.set(x, -0.04, z); table.add(leg); }
  table.position.set(...LAYOUT.desk.pos); scene.add(table);
  const lantern = new THREE.Group();
  lantern.add(solid(new THREE.CylinderGeometry(0.1, 0.12, 0.04, 8), brass));
  const lglass = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 8), new THREE.MeshStandardMaterial({ color: '#ffd27a', emissive: '#ffb347', emissiveIntensity: 1.6, transparent: true, opacity: 0.9 })); lglass.position.y = 0.12; lantern.add(lglass);
  const lcap = solid(new THREE.ConeGeometry(0.12, 0.1, 8), brass); lcap.position.y = 0.27; lantern.add(lcap);
  lantern.position.set(-3.0, 0.82, 1.35); scene.add(lantern);
  const journal = new THREE.Group();
  for (const s of [-1, 1]) { const page = solid(new THREE.BoxGeometry(0.22, 0.015, 0.3), std({ color: '#f3e4c4' })); page.position.x = s * 0.115; page.rotation.z = s * -0.08; journal.add(page); }
  journal.position.set(-2.1, 0.815, 1.6); journal.rotation.y = 0.3; scene.add(journal);

  // Shelf with books, a chest and a crate, rope coil, potted plant
  const shelf = solid(new THREE.BoxGeometry(...LAYOUT.shelf.size), wood); shelf.position.set(...LAYOUT.shelf.pos); scene.add(shelf);
  ['#b8432f', '#2f6b4f', '#d98c2b', '#3d5a80', '#8c4f9e'].forEach((col, i) => { const b = solid(new THREE.BoxGeometry(0.28, 0.24 + (i % 2) * 0.06, 0.08), std({ color: col })); b.rotation.y = Math.PI / 2; b.position.set(-ROOM + 0.2, 2.06 + (i % 2) * 0.03, -1.6 + i * 0.12); scene.add(b); });
  const chest = new THREE.Group();
  const chestWood = std({ map: planks('#8d5a30', 4, false) });
  chest.add(solid(new THREE.BoxGeometry(0.8, 0.5, 0.55), chestWood));
  const lid = solid(new THREE.CylinderGeometry(0.275, 0.275, 0.8, 16, 1, false, 0, Math.PI), chestWood); lid.rotation.z = Math.PI / 2; lid.rotation.y = Math.PI / 2; lid.position.y = 0.25; chest.add(lid);
  for (const x of [-0.3, 0.3]) { const band = solid(new THREE.BoxGeometry(0.06, 0.52, 0.57), iron); band.position.x = x; chest.add(band); }
  const clasp = solid(new THREE.BoxGeometry(0.1, 0.12, 0.03), brass); clasp.position.set(0, 0.18, 0.29); chest.add(clasp);
  chest.position.set(2.6, 0.25, -2.2); chest.rotation.y = -0.3; scene.add(chest);
  const crate = solid(new THREE.BoxGeometry(0.45, 0.45, 0.45), std({ map: planks('#c08a55', 3) })); crate.position.set(2.9, 0.225, -1.4); crate.rotation.y = 0.4; scene.add(crate);
  const rope = solid(new THREE.TorusGeometry(0.2, 0.05, 8, 24), std({ color: '#d8b77a' })); rope.rotation.x = -Math.PI / 2; rope.position.set(2.1, 0.05, -1.3); scene.add(rope);
  const pot = solid(new THREE.CylinderGeometry(0.2, 0.15, 0.35, 12), std({ color: '#c0643a' })); pot.position.set(-3.4, 0.175, -3.4); scene.add(pot);
  for (let i = 0; i < 7; i++) { const leaf = solid(new THREE.SphereGeometry(0.16, 8, 6), std({ color: i % 2 ? '#4f9a57' : '#3f8a4f' })); leaf.scale.set(0.6, 1.4, 0.6); leaf.position.set(-3.4 + Math.sin(i * 0.9) * 0.15, 0.55 + (i % 3) * 0.1, -3.4 + Math.cos(i * 0.9) * 0.15); leaf.rotation.set(Math.sin(i) * 0.5, i, Math.cos(i) * 0.5); scene.add(leaf); }

  // Brass skeleton key
  const key = new THREE.Group();
  const bow = solid(new THREE.TorusGeometry(0.045, 0.014, 8, 16), brass); bow.rotation.x = Math.PI / 2; bow.position.x = -0.08; key.add(bow);
  const shaft = solid(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 8), brass); shaft.rotation.z = Math.PI / 2; shaft.position.x = 0.03; key.add(shaft);
  for (const x of [0.08, 0.1]) { const tooth = solid(new THREE.BoxGeometry(0.014, 0.012, 0.04), brass); tooth.position.set(x, 0, 0.02); key.add(tooth); }
  key.position.set(...LAYOUT.key.pos); scene.add(key);

  // Clue: a treasure map in a wooden frame
  const mapTex = canvasTexture(512, 256, (c, w, h) => {
    c.fillStyle = '#f1dfb6'; c.fillRect(0, 0, w, h); noise(c, w, h, 22);
    const edge = c.createRadialGradient(w / 2, h / 2, 60, w / 2, h / 2, 300); edge.addColorStop(0, 'rgba(0,0,0,0)'); edge.addColorStop(1, 'rgba(140,90,40,0.35)'); c.fillStyle = edge; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#7a5230'; c.lineWidth = 3; c.beginPath(); c.moveTo(30, 200); c.bezierCurveTo(90, 120, 60, 60, 150, 40); c.stroke();
    c.fillStyle = 'rgba(111,179,106,0.45)'; c.beginPath(); c.ellipse(90, 150, 70, 50, 0.3, 0, Math.PI * 2); c.fill();
    c.setLineDash([8, 8]); c.strokeStyle = '#b8432f'; c.beginPath(); c.moveTo(70, 190); c.bezierCurveTo(180, 230, 300, 60, 440, 170); c.stroke(); c.setLineDash([]);
    c.strokeStyle = '#b8432f'; c.lineWidth = 6; c.beginPath(); c.moveTo(428, 158); c.lineTo(452, 182); c.moveTo(452, 158); c.lineTo(428, 182); c.stroke();
    c.fillStyle = '#4a3020'; c.font = '700 74px Cinzel'; c.textAlign = 'center'; c.fillText(CLUE_TEXT, w / 2 + 30, 120);
    c.save(); c.translate(440, 60); c.fillStyle = '#7a5230'; for (let r = 0; r < 4; r++) { c.rotate(Math.PI / 2); c.beginPath(); c.moveTo(0, -36); c.lineTo(7, 0); c.lineTo(-7, 0); c.fill(); } c.restore();
  });
  const mapFrame = new THREE.Group();
  mapFrame.add(solid(new THREE.BoxGeometry(1.34, 0.74, 0.05), frameMat));
  const mapFace = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.6), std({ map: mapTex, roughness: 1 })); mapFace.position.z = 0.03; mapFrame.add(mapFace);
  mapFrame.position.set(LAYOUT.painting.pos[0] - 0.18, 1.7, -1); mapFrame.rotation.y = -Math.PI / 2; scene.add(mapFrame);

  // Explorers: coloured bodies with a hat, a backpack and friendly eyes
  const hatMat = std({ color: '#c8a165' }); const bandMat = std({ color: '#6b4226' });
  for (const [i, [x, , z, ry]] of LAYOUT.players.entries()) {
    const g = new THREE.Group();
    g.add(solid(new THREE.CapsuleGeometry(0.3, 0.9, 8, 16), std({ color: PLAYER_COLORS[i], roughness: 0.7 })));
    const brim = solid(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 24), hatMat); brim.position.y = 0.66; g.add(brim);
    const crown = solid(new THREE.CylinderGeometry(0.2, 0.25, 0.2, 20), hatMat); crown.position.y = 0.77; g.add(crown);
    const band = solid(new THREE.CylinderGeometry(0.252, 0.252, 0.05, 20), bandMat); band.position.y = 0.7; g.add(band);
    const pack = solid(new THREE.BoxGeometry(0.36, 0.42, 0.18), std({ color: '#7a5230' })); pack.position.set(0, 0.05, -0.32); g.add(pack);
    for (const s of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), std({ color: '#2a1d14', roughness: 0.3 })); eye.position.set(s * 0.1, 0.38, 0.27); g.add(eye); }
    g.position.set(x, 0.75, z); g.rotation.y = ry; scene.add(g);
  }
  return { key };
}
const CLUE_TEXT = '4 7 2 1';
