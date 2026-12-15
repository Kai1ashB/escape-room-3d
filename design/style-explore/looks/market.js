import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ROOM, H, PLAYER_COLORS, LAYOUT, CLUE, canvasTexture, noise } from '../shared.js';

// Corner Supermarket: a bright neighbourhood grocery after closing, every light still on. Glossy
// speckled vinyl with a green walkway stripe, a ceiling grid of fluorescent tubes, a gondola of
// colourful (made-up) groceries, a glowing freezer run, produce crates, a checkout with a belt,
// a hanging aisle sign and a trolley. High-key, clean and cheerful. The UI is shelf-edge price
// labels, yellow price tags, sale starbursts and receipt paper. Players wear the shop's green
// apron over their own colour, a name badge and a little paper cap.
const GREEN = '#1f9d55', GREEN_D = '#14703c', TOMATO = '#e8412c', BANANA = '#ffd43b', CREAM = '#f7f6f1', FREEZE = '#cfefff', INK = '#1d2430';

export function buildMarket({ scene, camera, renderer }) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.78;
  scene.background = new THREE.Color('#dfe5e2');
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.25;
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...o });
  const solid = (geo, m) => { const o = new THREE.Mesh(geo, typeof m === 'string' ? std(m) : m); o.castShadow = o.receiveShadow = true; return o; };
  const rbox = (size, m, r = 0.03) => solid(new RoundedBoxGeometry(...size, 3, Math.min(r, ...size.map((s) => s / 2 - 0.001))), m);
  const place = (k, make) => { const { size, pos } = LAYOUT[k]; const o = make(size); o.position.set(...pos); scene.add(o); return o; };
  const chrome = new THREE.MeshStandardMaterial({ color: '#dfe4e8', metalness: 1, roughness: 0.2 });

  // Floor: big speckled vinyl tiles, glossy, with a green walkway stripe down the middle
  const vinyl = canvasTexture(512, 512, (c, w, h) => {
    c.fillStyle = '#f3f2ec'; c.fillRect(0, 0, w, h);
    const flecks = ['#b9b7ae', '#8d8b84', '#d6d3c7', '#9fc7ad'];
    for (let i = 0; i < 2600; i++) { c.fillStyle = flecks[i % 4]; c.globalAlpha = 0.5; c.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2.5, 1 + Math.random() * 2); }
    c.globalAlpha = 1; c.strokeStyle = 'rgba(120,118,110,0.35)'; c.lineWidth = 2; c.strokeRect(1, 1, w / 2 - 2, h / 2 - 2); c.strokeRect(w / 2 + 1, 1, w / 2 - 2, h / 2 - 2); c.strokeRect(1, h / 2 + 1, w / 2 - 2, h / 2 - 2); c.strokeRect(w / 2 + 1, h / 2 + 1, w / 2 - 2, h / 2 - 2);
  });
  vinyl.wrapS = vinyl.wrapT = THREE.RepeatWrapping; vinyl.repeat.set(4, 4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, ROOM * 2), std('#ffffff', { map: vinyl, roughness: 0.18 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.5, ROOM * 2), std(GREEN, { roughness: 0.2 })); stripe.rotation.x = -Math.PI / 2; stripe.position.set(0.4, 0.003, 0); stripe.receiveShadow = true; scene.add(stripe);

  // Walls: cream above a green kick band, a fruit-mural strip and the shop's signs
  const wallMat = std('#ebe8de', { roughness: 0.85 });
  for (const [x, z, ry] of [[0, -ROOM, 0], [ROOM, 0, -Math.PI / 2], [0, ROOM, Math.PI], [-ROOM, 0, Math.PI / 2]]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, H), wallMat); w.position.set(x, H / 2, z); w.rotation.y = ry; w.receiveShadow = true; scene.add(w);
    const kick = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, 0.16), std(GREEN_D)); kick.position.set(x, 0.08, z); kick.rotation.y = ry; kick.translateZ(0.005); scene.add(kick);
  }
  const mural = canvasTexture(2048, 160, (c, w, h) => {
    c.fillStyle = GREEN; c.fillRect(0, 0, w, h);
    const fruit = [[TOMATO, 'apple'], ['#ff9f1c', 'orange'], [BANANA, 'banana'], ['#7bc043', 'pear'], ['#8e44ad', 'plum']];
    for (let i = 0; i < 26; i++) { const [col, kind] = fruit[i % 5], x = 40 + i * 78, y = h / 2; c.fillStyle = col; c.beginPath();
      if (kind === 'banana') { c.ellipse(x, y, 34, 14, -0.4, 0, Math.PI * 2); } else if (kind === 'pear') { c.arc(x, y + 10, 26, 0, Math.PI * 2); c.arc(x, y - 14, 16, 0, Math.PI * 2); } else c.arc(x, y, 28, 0, Math.PI * 2);
      c.fill(); c.fillStyle = '#2d6a2f'; c.beginPath(); c.ellipse(x + 8, y - 30, 10, 5, -0.6, 0, Math.PI * 2); c.fill(); }
  });
  const muralMesh = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, 0.32), new THREE.MeshStandardMaterial({ map: mural, roughness: 0.7 })); muralMesh.position.set(0, 2.62, -ROOM + 0.01); scene.add(muralMesh);
  const signTex = (text, sub, bg = GREEN, fg = '#ffffff', w = 1024, h = 256) => canvasTexture(w, h, (c) => {
    c.fillStyle = bg; c.beginPath(); c.roundRect(0, 0, w, h, 40); c.fill(); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `800 ${sub ? 110 : 140}px Rubik`; c.fillText(text, w / 2, sub ? h * 0.38 : h / 2);
    if (sub) { c.font = '600 56px Rubik'; c.fillText(sub, w / 2, h * 0.78); }
  });
  const fresh = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.55), new THREE.MeshStandardMaterial({ map: signTex('FRESH DAILY', 'fruit · veg · bakery', TOMATO), roughness: 0.6 })); fresh.position.set(-2.1, 2.15, -ROOM + 0.02); scene.add(fresh);

  // Ceiling: a white grid with long fluorescent tube fittings
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, ROOM * 2), std('#fbfbf8', { roughness: 0.9, map: canvasTexture(256, 256, (c, w, h) => { c.fillStyle = '#fbfbf8'; c.fillRect(0, 0, w, h); noise(c, w, h, 8); c.strokeStyle = '#c9cbc8'; c.lineWidth = 4; c.strokeRect(0, 0, w, h); }) }));
  ceiling.material.map.wrapS = ceiling.material.map.wrapT = THREE.RepeatWrapping; ceiling.material.map.repeat.set(6, 6);
  ceiling.rotation.x = Math.PI / 2; ceiling.position.y = H; scene.add(ceiling);
  const tubeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.95, 2.0), toneMapped: false });
  for (const x of [-2.2, 0.4, 2.8]) for (const z of [-2.4, 0.4, 3.0]) {
    const fit = rbox([0.34, 0.06, 1.6], std('#e9ebe9'), 0.02); fit.position.set(x, H - 0.04, z); fit.castShadow = false; scene.add(fit);
    for (const dx of [-0.07, 0.07]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.5, 8), tubeMat); t.rotation.x = Math.PI / 2; t.position.set(x + dx, H - 0.085, z); scene.add(t); }
  }
  scene.add(new THREE.HemisphereLight('#ffffff', '#c9ccbf', 0.75));
  const key1 = new THREE.DirectionalLight('#f6fbff', 1.1); key1.position.set(1.5, 8, 2.5); key1.castShadow = true; key1.shadow.mapSize.set(2048, 2048); Object.assign(key1.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); key1.shadow.radius = 8; key1.shadow.bias = -0.0005; scene.add(key1);
  for (const [x, z] of [[-2.2, -2.4], [2.8, 0.4], [0.4, 3.0], [-2.2, 1.5]]) { const p = new THREE.PointLight('#f4f9ff', 1.6, 6, 1.4); p.position.set(x, H - 0.3, z); scene.add(p); }

  // Groceries: made-up brands in bright packaging
  const brands = [['CRUNCHO', TOMATO, BANANA], ['OATY', '#f6c453', '#7a4a1f'], ['BREKKY', '#3f7fd6', '#ffffff'], ['SUNNY', BANANA, TOMATO], ['MOO', '#ffffff', '#1f6fd0'], ['ZEST', '#7bc043', '#ffffff'], ['PIPPA', '#ff7aa8', '#ffffff'], ['TEA·TIME', '#1d5b45', '#f3d27a']];
  const packTex = brands.map(([name, bg, fg]) => canvasTexture(128, 192, (c, w, h) => {
    c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.globalAlpha = 0.25; c.beginPath(); c.arc(w * 0.7, h * 0.62, 46, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
    c.font = '800 24px Rubik'; c.textAlign = 'center'; c.fillText(name, w / 2, 46); c.fillRect(16, 58, w - 32, 5); c.font = '600 15px Rubik'; c.fillText('family size', w / 2, h - 18);
  }));
  const packMats = packTex.map((t) => std('#ffffff', { map: t, roughness: 0.45 }));
  const plain = brands.map(([, bg]) => std(bg, { roughness: 0.45 }));
  const box = (w, h, d, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [plain[i], plain[i], plain[i], plain[i], packMats[i], plain[i]]); m.castShadow = true; return m; };
  const can = (i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 14), [std(plain[i].color, { metalness: 0.3 }), chrome, chrome]); m.castShadow = true; return m; };
  const bottle = (col) => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.22, 12), new THREE.MeshPhysicalMaterial({ color: col, transmission: 0.4, roughness: 0.1, thickness: 0.05 })); b.position.y = 0.11; const n = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.04, 0.08, 10), b.material); n.position.y = 0.26; const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 10), std(TOMATO)); cap.position.y = 0.315; g.add(b, n, cap); return g; };

  // Gondola run along the left wall: four shelves of groceries, price strips on every edge
  const gx = -ROOM + 0.3;
  const back = solid(new THREE.BoxGeometry(0.05, 2.2, 6.4), std('#e6e8e6')); back.position.set(-ROOM + 0.05, 1.1, -0.4); scene.add(back);
  const priceStrip = canvasTexture(1024, 32, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { c.fillStyle = BANANA; c.fillRect(i * 64 + 6, 4, 46, h - 8); c.fillStyle = INK; c.font = '800 18px Rubik'; c.fillText(`£${(0.49 + (i * 37 % 300) / 100).toFixed(2)}`, i * 64 + 8, 23); } });
  for (const [k, y] of [0.12, 0.62, 1.12, 1.62].entries()) {
    const sh = solid(new THREE.BoxGeometry(0.5, 0.03, 6.4), std('#dfe2df', { metalness: 0.2, roughness: 0.35 })); sh.position.set(gx, y, -0.4); scene.add(sh);
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 0.05), std('#ffffff', { map: priceStrip })); strip.rotation.y = Math.PI / 2; strip.position.set(gx + 0.255, y, -0.4); scene.add(strip);
    for (let z = -3.5; z < 2.7;) {
      const i = (k * 3 + Math.floor((z + 4) * 1.7)) % brands.length;
      if (k === 1) { for (let r = 0; r < 3; r++) for (let s = 0; s < 3; s++) { const cn = can(i); cn.position.set(gx - 0.12 + s * 0.1, y + 0.075 + r * 0.0, z + r * 0.1); scene.add(cn); } z += 0.32; }
      else if (k === 3 && z > 0) { for (let s = 0; s < 3; s++) { const b = bottle(['#f4d35e', '#ffffff', '#ffb86b'][s % 3]); b.position.set(gx - 0.1 + (s % 2) * 0.12, y + 0.015, z + s * 0.1); scene.add(b); } z += 0.34; }
      else { const w = 0.07 + (i % 3) * 0.02, h = 0.26 + (i % 2) * 0.08; for (let s = 0; s < 3; s++) { const b = box(w, h, 0.18, i); b.rotation.y = Math.PI / 2; b.position.set(gx - 0.08 + s * 0.012, y + 0.015 + h / 2, z + s * (w + 0.005)); scene.add(b); } z += 3 * (w + 0.005) + 0.06; }
    }
  }
  const header = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 0.28), new THREE.MeshStandardMaterial({ map: signTex('BREAKFAST · TEA · TINS', null, GREEN, '#ffffff', 2048, 128), roughness: 0.6 })); header.rotation.y = Math.PI / 2; header.position.set(-ROOM + 0.08, 2.05, -0.4); scene.add(header);
  // The given shelf (LAYOUT) is the top board: dress it with cereal boxes
  place('shelf', (s) => solid(new THREE.BoxGeometry(s[0] * 0.42, s[1] * 0.4, s[2] * 1.2), std('#dfe2df')));

  // Freezer run on the right wall: frosted glass doors glowing cool white
  const doorTex = canvasTexture(256, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f3fbff'); g.addColorStop(1, '#bfe6ff'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) { c.fillStyle = [TOMATO, '#3f7fd6', '#7bc043', BANANA, '#ff7aa8'][(r + k) % 5]; c.globalAlpha = 0.55; c.fillRect(24 + k * 74, 40 + r * 118, 58, 74); }
    c.globalAlpha = 1; c.strokeStyle = '#c0c8cc'; c.lineWidth = 16; c.strokeRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect(30, 0, 18, h);
  });
  const doorMat = new THREE.MeshStandardMaterial({ map: doorTex, emissive: '#ffffff', emissiveMap: doorTex, emissiveIntensity: 0.55, roughness: 0.1 });
  for (let i = 0; i < 4; i++) { const d = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 1.95), doorMat); d.rotation.y = -Math.PI / 2; d.position.set(ROOM - 0.12, 1.02, 0.55 + i * 0.8); scene.add(d); const handle = solid(new THREE.BoxGeometry(0.03, 0.6, 0.03), chrome); handle.position.set(ROOM - 0.15, 1.1, 0.25 + i * 0.8); scene.add(handle); }
  const fcab = solid(new THREE.BoxGeometry(0.25, 2.2, 3.3), std('#e4e7e8')); fcab.position.set(ROOM - 0.02, 1.1, 1.75); scene.add(fcab);
  const fl = new THREE.PointLight('#cfefff', 3, 3.5, 1.6); fl.position.set(ROOM - 0.6, 1.2, 1.8); scene.add(fl);
  const frozen = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.3), new THREE.MeshStandardMaterial({ map: signTex('FROZEN', null, '#3f7fd6', '#ffffff', 1024, 128), roughness: 0.6 })); frozen.rotation.y = -Math.PI / 2; frozen.position.set(ROOM - 0.02, 2.35, 1.75); scene.add(frozen);

  // Door: STAFF ONLY swing doors with round portholes and kick plates; keypad: a card reader
  place('door', (s) => {
    const g = new THREE.Group();
    for (const sx of [-1, 1]) {
      const leaf = rbox([s[0] / 2 - 0.01, s[1], s[2]], std('#dfe3e1', { roughness: 0.4 }), 0.02); leaf.position.x = sx * s[0] / 4; g.add(leaf);
      const port = new THREE.Mesh(new THREE.CircleGeometry(0.13, 24), new THREE.MeshStandardMaterial({ color: '#a9c9d6', roughness: 0.05, metalness: 0.2 })); port.position.set(sx * s[0] / 4, 0.45, s[2] / 2 + 0.002); g.add(port);
      const ring = solid(new THREE.TorusGeometry(0.135, 0.015, 8, 24), chrome); ring.position.copy(port.position); g.add(ring);
      const kick = solid(new THREE.BoxGeometry(s[0] / 2 - 0.08, 0.3, 0.01), chrome); kick.position.set(sx * s[0] / 4, -s[1] / 2 + 0.2, s[2] / 2 + 0.005); g.add(kick);
    }
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.22), new THREE.MeshStandardMaterial({ map: signTex('STAFF ONLY', null, INK, BANANA, 1024, 256) })); sign.position.set(0, s[1] / 2 + 0.2, 0); g.add(sign);
    return g;
  });
  place('keypad', (s) => { const g = new THREE.Group(); g.add(rbox([s[0] * 0.7, s[1] * 0.7, s[2]], std('#3a3f47', { roughness: 0.35 }), 0.02)); const led = new THREE.Mesh(new THREE.CircleGeometry(0.015, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 2, 0.6), toneMapped: false })); led.position.set(0.07, 0.11, 0.031); g.add(led); for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) { const b = rbox([0.04, 0.03, 0.012], '#d7dbe0', 0.006); b.position.set((k - 1) * 0.05, 0.05 - r * 0.042, 0.032); g.add(b); } return g; });

  // Desk: the checkout, with a belt, a till and a lit lane number
  place('desk', (s) => {
    const g = new THREE.Group();
    g.add(rbox([s[0], s[1], s[2]], std('#2e3440', { roughness: 0.4 }), 0.04));
    const front = new THREE.Mesh(new THREE.PlaneGeometry(s[0] - 0.1, 0.18), std(GREEN)); front.position.set(0, 0.2, s[2] / 2 + 0.002); g.add(front);
    const belt = solid(new THREE.BoxGeometry(s[0] * 0.62, 0.02, s[2] * 0.6), std('#15171b', { roughness: 0.95 })); belt.position.set(-s[0] * 0.16, s[1] / 2 + 0.01, 0); g.add(belt);
    const till = rbox([0.34, 0.12, 0.3], '#dfe3e6', 0.02); till.position.set(s[0] / 2 - 0.25, s[1] / 2 + 0.06, -0.08); g.add(till);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.16), new THREE.MeshBasicMaterial({ map: canvasTexture(128, 86, (c, w, h) => { c.fillStyle = '#0d2a1a'; c.fillRect(0, 0, w, h); c.fillStyle = '#7dffa8'; c.font = '700 18px "Courier Prime"'; c.fillText('TOTAL', 8, 26); c.font = '700 26px "Courier Prime"'; c.fillText('£0.00', 8, 64); }) }));
    screen.position.set(s[0] / 2 - 0.25, s[1] / 2 + 0.24, -0.16); screen.rotation.x = -0.3; g.add(screen);
    const pole = solid(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 8), chrome); pole.position.set(s[0] / 2 - 0.05, s[1] / 2 + 0.6, s[2] / 2 - 0.08); g.add(pole);
    const lane = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.08), [std('#ddd'), std('#ddd'), std('#ddd'), std('#ddd'), new THREE.MeshBasicMaterial({ map: signTex('3', null, GREEN, '#ffffff', 128, 128) }), new THREE.MeshBasicMaterial({ map: signTex('3', null, GREEN, '#ffffff', 128, 128) })]);
    lane.position.set(s[0] / 2 - 0.05, s[1] / 2 + 1.3, s[2] / 2 - 0.08); g.add(lane);
    for (const [x, col] of [[-0.5, '#ff9f1c'], [-0.32, TOMATO], [-0.18, BANANA]]) { const f = solid(new THREE.SphereGeometry(0.05, 12, 10), col); f.position.set(x, s[1] / 2 + 0.07, 0.05); g.add(f); }
    return g;
  });

  // Crates: a wooden produce crate of apples, a basket of lemons on top
  place('crate', (s) => {
    const g = new THREE.Group(); const wood = std('#c99a5f', { roughness: 0.85 });
    for (let k = 0; k < 4; k++) { const sl = solid(new THREE.BoxGeometry(s[0], 0.12, 0.02), wood); sl.position.set(0, -s[1] / 2 + 0.08 + k * 0.17, s[2] / 2 - 0.01); g.add(sl); const sl2 = sl.clone(); sl2.position.z = -s[2] / 2 + 0.01; g.add(sl2); const sl3 = solid(new THREE.BoxGeometry(0.02, 0.12, s[2]), wood); sl3.position.set(s[0] / 2 - 0.01, sl.position.y, 0); g.add(sl3); const sl4 = sl3.clone(); sl4.position.x = -s[0] / 2 + 0.01; g.add(sl4); }
    const bottom = solid(new THREE.BoxGeometry(s[0], 0.02, s[2]), wood); bottom.position.y = -s[1] / 2 + 0.01; g.add(bottom);
    const apple = std(TOMATO, { roughness: 0.3 }); for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) { const a = solid(new THREE.SphereGeometry(0.065, 12, 10), apple); a.position.set(x * 0.13, s[1] / 2 - 0.08 + Math.random() * 0.03, z * 0.13); g.add(a); }
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.2), new THREE.MeshStandardMaterial({ map: canvasTexture(256, 140, (c, w, h) => { c.fillStyle = BANANA; c.beginPath(); c.roundRect(0, 0, w, h, 16); c.fill(); c.fillStyle = INK; c.font = '800 36px Rubik'; c.fillText('APPLES', 18, 48); c.font = '800 64px Rubik'; c.fillText('6 for £1', 18, 118); }) }));
    tag.position.set(0, -0.02, s[2] / 2 + 0.012); g.add(tag);
    return g;
  });
  place('crate2', (s) => { const g = new THREE.Group(); const bask = solid(new THREE.CylinderGeometry(s[0] * 0.5, s[0] * 0.4, s[1] * 0.5, 16, 1, true), std('#b07a3f', { side: THREE.DoubleSide, roughness: 0.9 })); g.add(bask); for (let i = 0; i < 7; i++) { const l = solid(new THREE.SphereGeometry(0.06, 12, 10), BANANA); l.scale.z = 1.3; l.position.set(Math.cos(i) * 0.1, 0.1, Math.sin(i) * 0.1); g.add(l); } g.position.y = -0.1; return g; });
  const key = place('key', (s) => { const g = new THREE.Group(); g.add(solid(new THREE.BoxGeometry(...s), new THREE.MeshStandardMaterial({ color: '#d9b440', metalness: 1, roughness: 0.25 }))); const fob = rbox([0.12, 0.04, 0.07], TOMATO, 0.015); fob.position.x = 0.15; g.add(fob); return g; });

  // The clue: a big "Today's deal" poster, the code as a price
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(...LAYOUT.painting.size), new THREE.MeshStandardMaterial({ roughness: 0.6, map: canvasTexture(512, 256, (c, w, h) => {
    c.fillStyle = BANANA; c.fillRect(0, 0, w, h);
    c.fillStyle = TOMATO; c.beginPath(); for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2, r = i % 2 ? 62 : 78; c.lineTo(76 + Math.cos(a) * r, 82 + Math.sin(a) * r); } c.fill();
    c.fillStyle = '#ffffff'; c.font = '800 30px Rubik'; c.textAlign = 'center'; c.fillText('TODAY', 76, 78); c.fillText('ONLY', 76, 108);
    c.fillStyle = INK; c.font = '800 34px Rubik'; c.fillText("TODAY'S DEAL", 330, 58);
    c.font = '800 112px Rubik'; c.fillText(CLUE, 300, 190); c.fillStyle = TOMATO; c.fillRect(170, 214, 270, 8);
  }) }));
  poster.position.set(...LAYOUT.painting.pos); poster.position.x -= 0.03; poster.rotation.y = -Math.PI / 2; scene.add(poster);

  // A hanging aisle sign and a trolley
  const aisle = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.42, 0.04), [std('#fff'), std('#fff'), std('#fff'), std('#fff'), new THREE.MeshStandardMaterial({ map: signTex('AISLE 3', 'cereal · jam · tea', GREEN) }), new THREE.MeshStandardMaterial({ map: signTex('AISLE 3', 'cereal · jam · tea', GREEN) })]);
  aisle.position.set(-1.6, 2.3, -1.3); scene.add(aisle);
  for (const sx of [-0.6, 0.6]) { const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.5, 4), std('#888')); wire.position.set(-1.6 + sx, 2.76, -1.3); scene.add(wire); }
  const meshTex = canvasTexture(64, 64, (c, w, h) => { c.strokeStyle = '#fff'; c.lineWidth = 6; for (let i = 0; i <= w; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); } });
  meshTex.wrapS = meshTex.wrapT = THREE.RepeatWrapping; meshTex.repeat.set(5, 3);
  const trolley = new THREE.Group();
  const basket = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.85), new THREE.MeshStandardMaterial({ color: '#dfe4e8', metalness: 0.9, roughness: 0.25, alphaMap: meshTex, alphaTest: 0.5, side: THREE.DoubleSide })); basket.position.y = 0.72; basket.castShadow = true; trolley.add(basket);
  const handle = solid(new THREE.CylinderGeometry(0.02, 0.02, 0.56, 10), std(TOMATO)); handle.rotation.z = Math.PI / 2; handle.position.set(0, 0.98, 0.47); trolley.add(handle);
  for (const [x, z] of [[-0.22, -0.36], [0.22, -0.36], [-0.22, 0.36], [0.22, 0.36]]) { const leg = solid(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 6), chrome); leg.position.set(x, 0.3, z); trolley.add(leg); const wh = solid(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 12), std('#333')); wh.rotation.z = Math.PI / 2; wh.position.set(x, 0.045, z); trolley.add(wh); }
  const cereal = box(0.08, 0.3, 0.2, 0); cereal.position.set(-0.05, 0.75, 0.1); trolley.add(cereal);
  trolley.position.set(1.4, 0, 2.6); trolley.rotation.y = 0.5; scene.add(trolley);

  // Players: their own colour under the shop's green apron, a name badge and a paper cap
  const apron = std(GREEN, { roughness: 0.85 });
  for (const [i, [x, , z, ry]] of LAYOUT.players.entries()) {
    const g = new THREE.Group();
    g.add(solid(new THREE.CapsuleGeometry(0.3, 0.9, 6, 20), std(PLAYER_COLORS[i], { roughness: 0.7 })));
    const ap = solid(new THREE.CylinderGeometry(0.312, 0.312, 0.72, 24, 1, true, -1.15, 2.3), apron); ap.material.side = THREE.DoubleSide; ap.position.y = -0.2; g.add(ap);
    const bib = solid(new THREE.CylinderGeometry(0.31, 0.31, 0.22, 24, 1, true, -0.55, 1.1), apron); bib.position.y = 0.24; g.add(bib);
    const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.06), new THREE.MeshStandardMaterial({ map: canvasTexture(96, 48, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = GREEN; c.fillRect(0, 0, w, 12); c.fillStyle = INK; c.font = '800 20px Rubik'; c.textAlign = 'center'; c.fillText(['KAI', 'RIO', 'SAM'][i], w / 2, 38); }) }));
    badge.position.set(0.12, 0.2, 0.322); badge.rotation.y = 0.35; g.add(badge);
    for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), new THREE.MeshBasicMaterial({ color: INK })); e.position.set(sx * 0.1, 0.42, 0.275); g.add(e); }
    const cap = solid(new THREE.BoxGeometry(0.42, 0.1, 0.24), std('#ffffff', { roughness: 0.9 })); cap.position.y = 0.72; g.add(cap);
    const capBand = solid(new THREE.BoxGeometry(0.425, 0.035, 0.245), std(GREEN)); capBand.position.y = 0.69; g.add(capBand);
    g.position.set(x, 0.75, z); g.rotation.y = ry; scene.add(g);
  }

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.15, 0.3, 1.0));
  composer.addPass(new OutputPass());
  return { key, render: () => composer.render() };
}
