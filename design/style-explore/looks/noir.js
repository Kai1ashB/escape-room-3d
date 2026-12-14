import * as THREE from 'three';
import { ROOM, H, LAYOUT, CLUE, canvasTexture, noise } from '../shared.js';

// Noir: a detective's office at 2 a.m., in black and white. Hard light through venetian
// blinds slices the room into stripes, a desk lamp makes the only warm pool, smoke hangs in
// the air. Everything is a shade of grey; players are told apart by tone and by their hats.
// Film grain and a vignette are overlays in looks.css.
export const NOIR_PLAYERS = ['#ececec', '#a9a9a9', '#6b6b6b'];

export function buildNoir({ scene, renderer }) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.45;
  scene.background = new THREE.Color('#1c1c1c');
  scene.fog = new THREE.Fog('#222222', 7, 18);
  const grey = (v, o = {}) => new THREE.MeshStandardMaterial({ color: new THREE.Color(v, v, v), roughness: 0.8, ...o });
  const solid = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; return o; };
  const place = (k, make) => { const { size, pos } = LAYOUT[k]; const o = make(size); o.position.set(...pos); scene.add(o); return o; };

  // Floor: worn checker linoleum; walls: plaster with a dado rail
  const lino = canvasTexture(256, 256, (c, w, h) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { c.fillStyle = (x + y) % 2 ? '#3a3a3a' : '#9a9a9a'; c.fillRect(x * 64, y * 64, 64, 64); } noise(c, w, h, 40); });
  lino.wrapS = lino.wrapT = THREE.RepeatWrapping; lino.repeat.set(4, 4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, ROOM * 2), new THREE.MeshStandardMaterial({ map: lino, roughness: 0.45 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const plaster = canvasTexture(256, 256, (c, w, h) => { c.fillStyle = '#a8a8a8'; c.fillRect(0, 0, w, h); noise(c, w, h, 30); });
  plaster.wrapS = plaster.wrapT = THREE.RepeatWrapping; plaster.repeat.set(3, 1);
  const wallMat = new THREE.MeshStandardMaterial({ map: plaster, roughness: 0.9 });
  for (const [x, z, ry] of [[0, -ROOM, 0], [ROOM, 0, -Math.PI / 2], [0, ROOM, Math.PI], [-ROOM, 0, Math.PI / 2]]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, H), wallMat); w.receiveShadow = true; w.position.set(x, H / 2, z); w.rotation.y = ry; scene.add(w);
    const rail = solid(new THREE.BoxGeometry(ROOM * 2, 0.06, 0.04), grey(0.12)); rail.position.set(x, 0.95, z); rail.rotation.y = ry; rail.translateZ(0.02); scene.add(rail);
  }

  // The window on the left wall, its blinds, and the streetlight beyond throwing their stripes
  const blinds = canvasTexture(256, 256, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; for (let y = 8; y < h - 8; y += 22) c.fillRect(10, y, w - 20, 11); });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.4), new THREE.MeshBasicMaterial({ map: canvasTexture(256, 256, (c, w, h) => {
    c.fillStyle = '#c8c8c8'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 1;
    for (let i = 0; i < 90; i++) { const x = Math.random() * w, y = Math.random() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 3, y + 14 + Math.random() * 20); c.stroke(); } // rain
    c.fillStyle = '#1a1a1a'; for (let y = 8; y < h - 8; y += 22) c.fillRect(0, y + 11, w, 11);
    c.fillRect(w / 2 - 3, 0, 6, h);
  }) }));
  win.position.set(-ROOM + 0.02, 1.7, -0.6); win.rotation.y = Math.PI / 2; scene.add(win);
  const street = new THREE.SpotLight('#ffffff', 140, 14, 0.5, 0.15, 1.3);
  street.position.set(-ROOM - 2.2, 3.6, -0.9); street.target.position.set(1.2, 0.6, 0.2);
  street.map = blinds; street.castShadow = true; street.shadow.mapSize.set(2048, 2048); street.shadow.bias = -0.0006;
  scene.add(street, street.target);
  scene.add(new THREE.HemisphereLight('#c8c8c8', '#2e2e2e', 0.9));
  // a ceiling lamp on a chain gives the office a dim overall light; the blinds still do the drama
  const pendant = new THREE.Group();
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.6, 6), grey(0.1)); chain.position.y = 0.3; pendant.add(chain);
  const dish = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.16, 24, 1, true), grey(0.12, { side: THREE.DoubleSide })); pendant.add(dish);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.6, 1.5), toneMapped: false })); glow.position.y = -0.06; pendant.add(glow);
  pendant.position.set(0.4, H - 0.6, -0.4); scene.add(pendant);
  const overhead = new THREE.PointLight('#f2f2f2', 9, 9, 1.4); overhead.position.set(0.4, H - 0.75, -0.4); scene.add(overhead);

  // Desk, lamp, door with a frosted pane and stencilled lettering, filing cabinets for crates
  const wood = grey(0.16, { roughness: 0.55 });
  const door = place('door', (s) => solid(new THREE.BoxGeometry(...s), grey(0.2)));
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), new THREE.MeshStandardMaterial({ roughness: 0.3, emissive: '#3a3a3a', map: canvasTexture(512, 512, (c, w, h) => {
    c.fillStyle = '#b8b8b8'; c.fillRect(0, 0, w, h); noise(c, w, h, 24);
    c.fillStyle = '#111'; c.font = '64px "Special Elite"'; c.textAlign = 'center'; c.fillText('PRIVATE', w / 2, 200); c.font = '40px "Special Elite"'; c.fillText('KNOCK FIRST', w / 2, 290);
  }) }));
  pane.position.set(0, 1.55, -ROOM + 0.125); scene.add(pane); void door;
  place('keypad', (s) => solid(new THREE.BoxGeometry(...s), grey(0.55, { metalness: 0.7, roughness: 0.35 })));
  place('desk', (s) => solid(new THREE.BoxGeometry(...s), wood));
  place('shelf', (s) => solid(new THREE.BoxGeometry(...s), wood));
  place('crate', (s) => solid(new THREE.BoxGeometry(...s), grey(0.35, { metalness: 0.5, roughness: 0.4 })));
  place('crate2', (s) => solid(new THREE.BoxGeometry(...s), grey(0.3, { metalness: 0.5, roughness: 0.4 })));
  const key = place('key', (s) => solid(new THREE.BoxGeometry(...s), grey(0.9, { metalness: 1, roughness: 0.2 })));
  const lamp = new THREE.Group();
  lamp.add(solid(new THREE.CylinderGeometry(0.1, 0.12, 0.04, 16), grey(0.08, { metalness: 0.6 })));
  const arm = solid(new THREE.CylinderGeometry(0.015, 0.015, 0.45, 8), grey(0.1)); arm.position.y = 0.22; lamp.add(arm);
  const shade = solid(new THREE.ConeGeometry(0.14, 0.18, 16, 1, true), grey(0.06, { side: THREE.DoubleSide })); shade.position.set(0, 0.45, 0.05); shade.rotation.x = 0.5; lamp.add(shade);
  lamp.position.set(-3.0, 0.82, 1.3); scene.add(lamp);
  const bulb = new THREE.SpotLight('#fff4e0', 30, 4, 0.7, 0.5, 1.5); bulb.position.set(-3.0, 1.25, 1.36); bulb.target.position.set(-2.4, 0.8, 1.6); bulb.castShadow = true; scene.add(bulb, bulb.target);
  // a hat on the stand, a glass, smoke in the air
  const glass = solid(new THREE.CylinderGeometry(0.04, 0.035, 0.1, 12), grey(0.8, { transparent: true, opacity: 0.5, roughness: 0.1 })); glass.position.set(-2.0, 0.85, 1.3); scene.add(glass);
  const smoke = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 600 }, (_, i) => (i % 3 === 1 ? Math.random() * H : (Math.random() - 0.5) * ROOM * 2)), 3)),
    new THREE.PointsMaterial({ color: '#ffffff', size: 0.05, transparent: true, opacity: 0.18, depthWrite: false }));
  scene.add(smoke);

  // The clue: a newspaper clipping pinned to the wall, the code circled in grease pencil
  const clip = new THREE.Mesh(new THREE.PlaneGeometry(...LAYOUT.painting.size), new THREE.MeshStandardMaterial({ roughness: 0.9, map: canvasTexture(512, 256, (c, w, h) => {
    c.fillStyle = '#d6d3cc'; c.fillRect(0, 0, w, h); noise(c, w, h, 20);
    c.fillStyle = '#111'; c.font = '700 34px Oswald'; c.fillText('THE EVENING STAR', 24, 46);
    c.fillRect(24, 56, w - 48, 3); c.font = '18px "Special Elite"';
    for (let y = 86; y < h - 14; y += 22) c.fillText('—— ——— —— ———— —— ——— ———— —— ———'.slice(0, 26 + (y % 9)), 24, y);
    c.fillStyle = '#d6d3cc'; c.fillRect(250, 96, 236, 110);
    c.fillStyle = '#111'; c.font = '72px "Special Elite"'; c.textAlign = 'center'; c.fillText(CLUE, 368, 172);
    c.strokeStyle = '#111'; c.lineWidth = 4; c.beginPath(); c.ellipse(368, 150, 122, 54, -0.05, 0, Math.PI * 2); c.stroke();
  }) }));
  clip.position.set(...LAYOUT.painting.pos); clip.rotation.y = -Math.PI / 2; clip.rotation.z = 0.04; scene.add(clip);

  // Players: grey figures in fedoras, told apart by tone
  for (const [i, [x, , z, ry]] of LAYOUT.players.entries()) {
    const g = new THREE.Group();
    const tone = new THREE.Color(NOIR_PLAYERS[i]);
    g.add(solid(new THREE.CapsuleGeometry(0.3, 0.9, 6, 16), new THREE.MeshStandardMaterial({ color: tone, roughness: 0.7 })));
    const hatMat = grey(i === 2 ? 0.8 : 0.1);
    const brim = solid(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 24), hatMat); brim.position.y = 0.6; g.add(brim);
    const crown = solid(new THREE.CylinderGeometry(0.24, 0.27, 0.22, 24), hatMat); crown.position.y = 0.72; g.add(crown);
    const band = solid(new THREE.CylinderGeometry(0.272, 0.272, 0.05, 24), grey(i === 2 ? 0.1 : 0.85)); band.position.y = 0.63; g.add(band);
    for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: '#000' })); e.position.set(sx * 0.1, 0.36, 0.28); g.add(e); }
    g.position.set(x, 0.75, z); g.rotation.y = ry; scene.add(g);
  }
  return { key, tick: (t) => { smoke.rotation.y = t * 0.02; } };
}
