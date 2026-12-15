import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ROOM, H, PLAYER_COLORS, LAYOUT, CLUE, canvasTexture, noise } from '../shared.js';

// Atomic Clinic: the Atomic Lounge recast as a 1960s space-age hospital. Mint tile and
// checkerboard lino, chrome on everything, an X-ray light box where the porthole was, a
// round surgical lamp, an exam table on splayed atomic legs, an IV stand, a balance-beam
// scale, a boomerang-print privacy curtain, and an eye chart that carries the clue.
// Players wear scrubs in their own colour, surgical masks and a head mirror, nurse's cap
// or scrub cap.
const MINT = '#93d1b9', SEAFOAM = '#5db5a3', DEEP = '#2b7d72', CREAM = '#f5f0e2', WHITE = '#fbfaf5';
const RED = '#d9443b', BUTTER = '#f3cd5d', NAVY = '#22385a', CORAL = '#f08a6c';

export function buildClinic({ scene, renderer }) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
  scene.background = new THREE.Color(CREAM);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.3;

  const std = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, envMapIntensity: 0.4, ...opts });
  const chromeMat = new THREE.MeshStandardMaterial({ color: '#e6eaec', metalness: 1, roughness: 0.18, envMapIntensity: 1.4 });
  const solid = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; return o; };
  const rbox = (size, mat, r = 0.05) => solid(new RoundedBoxGeometry(...size, 4, Math.min(r, ...size.map((s) => s / 2 - 0.001))), typeof mat === 'string' ? std(mat) : mat);
  const rod = (a, b, r, mat = chromeMat) => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), d = vb.clone().sub(va);
    const m = solid(new THREE.CylinderGeometry(r, r, d.length(), 10), mat);
    m.position.copy(va).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return m;
  };
  const ball = (r, mat, pos) => { const b = solid(new THREE.SphereGeometry(r, 16, 12), typeof mat === 'string' ? std(mat) : mat); b.position.set(...pos); return b; };
  // A flat red cross, facing +z
  const cross = (s, color = RED, depth = 0.01) => {
    const g = new THREE.Group(), m = std(color, { roughness: 0.4 });
    g.add(new THREE.Mesh(new THREE.BoxGeometry(s, s / 3, depth), m), new THREE.Mesh(new THREE.BoxGeometry(s / 3, s, depth), m));
    return g;
  };

  // Light: a bright, slightly cool clinic, warm lamp over the middle
  scene.add(new THREE.HemisphereLight('#fff9ec', '#d6c39c', 1.15));
  const sun = new THREE.DirectionalLight('#fffaf0', 2.3); sun.position.set(3, 6, 4); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); sun.shadow.radius = 6; sun.shadow.bias = -0.0005; scene.add(sun);

  // Floor: mint and cream checkerboard lino with a few flecks
  const lino = canvasTexture(512, 512, (c, w, h) => {
    const n = 4, s = w / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { c.fillStyle = (x + y) % 2 ? MINT : '#f1e6cb'; c.fillRect(x * s, y * s, s, s); }
    const flecks = [DEEP, '#ffffff', '#c9bfa8'];
    for (let i = 0; i < 500; i++) { c.fillStyle = flecks[i % 3]; c.globalAlpha = 0.35; c.beginPath(); c.arc(Math.random() * w, Math.random() * h, 0.8 + Math.random() * 1.6, 0, Math.PI * 2); c.fill(); }
    c.globalAlpha = 1; noise(c, w, h, 6);
  });
  lino.wrapS = lino.wrapT = THREE.RepeatWrapping; lino.repeat.set(4, 4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, ROOM * 2), std('#ffffff', { map: lino, roughness: 0.4, envMapIntensity: 0.35 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  // Walls: glazed mint tile to 1.25 m with a seafoam bullnose cap, a coral wayfinding stripe,
  // cream paint above, a chrome handrail on brackets
  const TILE_H = 1.25;
  const tiles = canvasTexture(256, 256, (c, w, h) => {
    c.fillStyle = '#f2efe4'; c.fillRect(0, 0, w, h);
    const n = 4, s = w / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const g = c.createLinearGradient(x * s, y * s, x * s + s, y * s + s); g.addColorStop(0, '#a6dac5'); g.addColorStop(1, '#7fc3aa');
      c.fillStyle = g; c.fillRect(x * s + 2, y * s + 2, s - 4, s - 4);
      c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x * s + 6, y * s + 6, s * 0.35, 3);
    }
    noise(c, w, h, 5);
  });
  tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping; tiles.repeat.set(ROOM * 2 / 0.6, TILE_H / 0.6);
  const paint = canvasTexture(256, 256, (c, w, h) => { c.fillStyle = '#f2e4c2'; c.fillRect(0, 0, w, h); noise(c, w, h, 5); });
  paint.wrapS = paint.wrapT = THREE.RepeatWrapping;
  const tileMat = std('#ffffff', { map: tiles, roughness: 0.25, envMapIntensity: 0.45 });
  const paintMat = std('#ffffff', { map: paint, roughness: 0.9 });
  const wall = (x, z, ry) => {
    const g = new THREE.Group();
    const up = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, H - TILE_H), paintMat); up.position.y = TILE_H + (H - TILE_H) / 2; up.receiveShadow = true; g.add(up);
    const low = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, TILE_H), tileMat); low.position.y = TILE_H / 2; low.receiveShadow = true; g.add(low);
    const cap = solid(new THREE.CylinderGeometry(0.035, 0.035, ROOM * 2, 10, 1, false, -Math.PI / 2, Math.PI), std(SEAFOAM, { roughness: 0.25 })); cap.rotation.z = Math.PI / 2; cap.position.set(0, TILE_H, 0.0); g.add(cap);
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, 0.05), std(CORAL, { roughness: 0.7 })); stripe.position.set(0, TILE_H + 0.12, 0.003); g.add(stripe);
    const stripe2 = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, 0.022), std(BUTTER, { roughness: 0.7 })); stripe2.position.set(0, TILE_H + 0.18, 0.003); g.add(stripe2);
    const base = solid(new THREE.BoxGeometry(ROOM * 2, 0.1, 0.02), std(DEEP, { roughness: 0.4 })); base.position.set(0, 0.05, 0.01); g.add(base);
    const rail = rod([-ROOM + 0.1, 0.92, 0.09], [ROOM - 0.1, 0.92, 0.09], 0.022); g.add(rail);
    for (let bx = -ROOM + 0.4; bx < ROOM; bx += 1.2) { g.add(rod([bx, 0.92, 0.0], [bx, 0.92, 0.09], 0.012)); }
    g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  };
  wall(0, -ROOM, 0); wall(-ROOM, 0, Math.PI / 2); wall(ROOM, 0, -Math.PI / 2); wall(0, ROOM, Math.PI);

  // X-ray light box where the porthole was: a chest film and a hand film, lit from behind
  const xray = canvasTexture(768, 512, (c, w, h) => {
    c.fillStyle = '#eef7ff'; c.fillRect(0, 0, w, h);
    const film = (x0, draw) => {
      c.save(); c.translate(x0, 34); const fw = w / 2 - 54, fh = h - 68;
      const g = c.createRadialGradient(fw / 2, fh / 2, 20, fw / 2, fh / 2, fh * 0.75); g.addColorStop(0, '#2c3f55'); g.addColorStop(1, '#101a26');
      c.fillStyle = g; c.fillRect(0, 0, fw, fh);
      c.fillStyle = '#7b8ea3'; c.fillRect(fw / 2 - 14, 4, 28, 10); // clip
      c.strokeStyle = 'rgba(214,234,248,0.9)'; c.fillStyle = 'rgba(214,234,248,0.85)'; c.lineCap = 'round';
      draw(fw, fh); c.restore();
    };
    film(22, (fw, fh) => { // chest
      const cx = fw / 2;
      c.lineWidth = 9; for (let i = 0; i < 9; i++) { const y = 70 + i * 34; c.beginPath(); c.moveTo(cx, y); c.quadraticCurveTo(cx + 120, y - 10, cx + 132, y + 44); c.stroke(); c.beginPath(); c.moveTo(cx, y); c.quadraticCurveTo(cx - 120, y - 10, cx - 132, y + 44); c.stroke(); }
      c.lineWidth = 12; c.beginPath(); c.moveTo(cx - 20, 58); c.quadraticCurveTo(cx - 80, 40, cx - 140, 62); c.stroke(); c.beginPath(); c.moveTo(cx + 20, 58); c.quadraticCurveTo(cx + 80, 40, cx + 140, 62); c.stroke();
      for (let i = 0; i < 13; i++) { c.beginPath(); c.roundRect(cx - 12, 42 + i * 28, 24, 22, 5); c.fill(); }
      c.globalAlpha = 0.18; c.beginPath(); c.ellipse(cx + 34, fh * 0.62, 58, 66, 0.3, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1; // heart shadow
    });
    film(w / 2 + 32, (fw, fh) => { // hand
      const cx = fw / 2, wy = fh - 40;
      c.lineWidth = 16; c.beginPath(); c.moveTo(cx - 34, fh); c.lineTo(cx - 30, wy); c.moveTo(cx + 26, fh); c.lineTo(cx + 24, wy); c.stroke();
      for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(cx - 40 + (i % 4) * 26, wy - 18 - Math.floor(i / 4) * 24, 11, 0, Math.PI * 2); c.fill(); }
      const fingers = [[-62, -0.55, 3], [-30, -0.15, 4], [0, 0, 4], [28, 0.12, 4], [52, 0.3, 4]];
      for (const [dx, a, n] of fingers) {
        let x = cx + dx * 0.9, y = wy - 64, len = dx === -62 ? 46 : 62;
        for (let k = 0; k < n; k++) { const nx = x + Math.sin(a) * len, ny = y - Math.cos(a) * len; c.lineWidth = 13 - k * 2; c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke(); x = nx + Math.sin(a) * 7; y = ny - Math.cos(a) * 7; len *= 0.68; }
      }
    });
  });
  const box = new THREE.Group();
  box.add(rbox([1.36, 0.88, 0.1], std(WHITE, { roughness: 0.35 }), 0.04));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.8), new THREE.MeshBasicMaterial({ map: xray, toneMapped: false })); screen.position.z = 0.052; box.add(screen);
  box.add(rod([-0.68, -0.44, 0.06], [0.68, -0.44, 0.06], 0.012));
  const sw = ball(0.022, RED, [0.6, -0.48, 0.05]); box.add(sw);
  box.position.set(-2.2, 1.78, -ROOM + 0.06); scene.add(box);
  const xlight = new THREE.PointLight('#dff0ff', 1.6, 3.2); xlight.position.set(-2.2, 1.7, -ROOM + 0.5); scene.add(xlight);

  // Swing door: seafoam, round window onto a lit corridor, chrome kick and push plates
  const { size: dsize, pos: dpos } = LAYOUT.door;
  const door = rbox(dsize, std(SEAFOAM, { roughness: 0.35 }), 0.05); door.position.set(...dpos); scene.add(door);
  const hall = canvasTexture(128, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fffbe8'); g.addColorStop(1, '#cfeee2'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(43,125,114,0.25)'; c.fillRect(0, h * 0.7, w, h * 0.3); });
  const dwin = new THREE.Mesh(new THREE.CircleGeometry(0.19, 40), new THREE.MeshBasicMaterial({ map: hall, toneMapped: false })); dwin.position.set(0, 0.5, 0.062); door.add(dwin);
  const dring = solid(new THREE.TorusGeometry(0.2, 0.025, 10, 40), chromeMat); dring.position.set(0, 0.5, 0.064); door.add(dring);
  const kick = rbox([1.1, 0.3, 0.012], chromeMat, 0.005); kick.position.set(0, -0.92, 0.064); door.add(kick);
  const push = rbox([0.12, 0.34, 0.012], chromeMat, 0.005); push.position.set(0.42, 0.0, 0.064); door.add(push);
  // Lit sign over the door
  const sign = new THREE.Group();
  sign.add(rbox([1.2, 0.34, 0.08], std(WHITE, { roughness: 0.3 }), 0.06));
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.27), new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTexture(512, 128, (c, w, h) => {
    c.fillStyle = '#fff8ea'; c.beginPath(); c.roundRect(0, 0, w, h, 50); c.fill();
    c.fillStyle = RED; c.fillRect(34, 40, 48, 16); c.fillRect(50, 24, 16, 48);
    c.fillStyle = DEEP; c.font = '700 64px Oswald'; c.textBaseline = 'middle'; c.fillText('EXAM 3', 118, h / 2 + 4);
    c.fillStyle = CORAL; c.beginPath(); c.arc(w - 50, h / 2, 16, 0, Math.PI * 2); c.fill();
  }) }));
  signFace.position.z = 0.042; sign.add(signFace);
  sign.position.set(0, 2.55, -ROOM + 0.06); scene.add(sign);

  // Nurse-call keypad: cream plate, chrome buttons, red call button, green lamp
  const { size: ksize, pos: kpos } = LAYOUT.keypad;
  const panel = rbox(ksize, std(WHITE, { roughness: 0.3 }), 0.04); panel.position.set(...kpos); scene.add(panel);
  for (let i = 0; i < 6; i++) { const b = solid(new THREE.CylinderGeometry(0.032, 0.032, 0.03, 16), chromeMat); b.rotation.x = Math.PI / 2; b.position.set(((i % 2) - 0.5) * 0.12, 0.08 - Math.floor(i / 2) * 0.09, 0.035); panel.add(b); }
  const call = solid(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 20), std(RED, { roughness: 0.3 })); call.rotation.x = Math.PI / 2; call.position.set(0, -0.15, 0.035); panel.add(call);
  const lampG = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), new THREE.MeshBasicMaterial({ color: '#57e39a' })); lampG.position.set(0.1, 0.16, 0.035); panel.add(lampG);

  // Exam table on splayed atomic legs with ball feet, seafoam vinyl, a strip of paper down the middle
  const table = new THREE.Group();
  const pad = rbox([1.6, 0.1, 0.72], std(SEAFOAM, { roughness: 0.35 }), 0.05); pad.position.y = 0.35; table.add(pad);
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.004, 0.46), std('#ffffff', { roughness: 0.95 })); sheet.position.y = 0.402; table.add(sheet);
  const head = rbox([0.42, 0.1, 0.66], std(SEAFOAM, { roughness: 0.35 }), 0.05); head.position.set(-0.68, 0.48, 0); head.rotation.z = -0.4; table.add(head);
  const roll = solid(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 16), std('#ffffff', { roughness: 0.9 })); roll.rotation.x = Math.PI / 2; roll.position.set(0.86, 0.32, 0); table.add(roll);
  const frame = rbox([1.5, 0.05, 0.62], chromeMat, 0.02); frame.position.y = 0.28; table.add(frame);
  for (const [x, z] of [[-0.62, -0.24], [0.62, -0.24], [-0.62, 0.24], [0.62, 0.24]]) {
    const foot = [x * 1.18, -0.38, z * 1.45];
    table.add(rod([x, 0.27, z], foot, 0.018));
    table.add(ball(0.035, BUTTER, foot));
  }
  table.add(rod([-0.62, -0.05, 0], [0.62, -0.05, 0], 0.012));
  // a step stool under the side
  const step = rbox([0.4, 0.06, 0.26], std(WHITE, { roughness: 0.4 }), 0.02); step.position.set(0.2, -0.18, 0.55); table.add(step);
  for (const s of [-1, 1]) table.add(rod([0.2 + s * 0.15, -0.2, 0.55], [0.2 + s * 0.17, -0.4, 0.55 + 0.06], 0.01));
  table.position.set(...LAYOUT.desk.pos); scene.add(table);

  // Medicine cabinet where the shelf was: white box, glass doors, bottles on two shelves
  const cab = new THREE.Group();
  cab.add(rbox([0.36, 0.9, 1.2], std(WHITE, { roughness: 0.3 }), 0.04));
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.8), std('#9fd2bf', { roughness: 0.9 })); inner.rotation.y = Math.PI / 2; inner.position.x = 0.1; cab.add(inner);
  for (const y of [-0.12, 0.2]) { const sh = solid(new THREE.BoxGeometry(0.3, 0.015, 1.1), chromeMat); sh.position.set(0.12, y - 0.13, 0); cab.add(sh); }
  const bottleCols = ['#8a4b22', '#3a6fb0', '#ffffff', '#8a4b22', BUTTER, '#3a6fb0', '#ffffff', CORAL];
  for (let i = 0; i < 12; i++) {
    const row = i < 6 ? 0 : 1, y = row ? 0.07 : -0.25, z = -0.45 + (i % 6) * 0.18 + (row ? 0.05 : 0);
    const hgt = 0.12 + ((i * 7) % 5) * 0.025, r = 0.035 + ((i * 3) % 3) * 0.01;
    const b = solid(new THREE.CylinderGeometry(r, r, hgt, 14), std(bottleCols[i % bottleCols.length], { roughness: 0.25 })); b.position.set(0.14, y + hgt / 2, z); cab.add(b);
    const capm = solid(new THREE.CylinderGeometry(r * 0.7, r * 0.7, 0.03, 12), std(i % 2 ? WHITE : NAVY)); capm.position.set(0.14, y + hgt + 0.015, z); cab.add(capm);
  }
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#e8fff6', roughness: 0.05, transparent: true, opacity: 0.14, envMapIntensity: 0.6 });
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.82), glassMat); pane.rotation.y = Math.PI / 2; pane.position.x = 0.185; cab.add(pane);
  cab.add(rod([0.19, -0.41, 0], [0.19, 0.41, 0], 0.01));
  for (const s of [-1, 1]) cab.add(ball(0.02, chromeMat, [0.2, 0, s * 0.06]));
  const cx = cross(0.16); cx.rotation.y = Math.PI / 2; cx.position.set(0.0, 0.62, 0); cab.add(cx);
  const crossBack = new THREE.Mesh(new THREE.CircleGeometry(0.14, 32), std(WHITE)); crossBack.rotation.y = Math.PI / 2; crossBack.position.set(-0.006, 0.62, 0); cab.add(crossBack);
  cab.position.set(-ROOM + 0.18, 1.85, LAYOUT.shelf.pos[2]); scene.add(cab);

  // Supply cases where the crates were: a big white case and a butter first-aid kit, red crosses
  const caseA = rbox(LAYOUT.crate.size, std(WHITE, { roughness: 0.35 }), 0.08); caseA.position.set(...LAYOUT.crate.pos); scene.add(caseA);
  const ca = cross(0.26); ca.position.set(0, 0.04, 0.356); caseA.add(ca);
  const band = rbox([0.72, 0.06, 0.72], chromeMat, 0.02); band.position.y = -0.2; caseA.add(band);
  const caseB = rbox(LAYOUT.crate2.size, std(BUTTER, { roughness: 0.35 }), 0.08); caseB.position.set(...LAYOUT.crate2.pos); caseB.rotation.y = 0.25; scene.add(caseB);
  const cb = cross(0.18, RED); cb.position.set(0, -0.02, 0.256); caseB.add(cb);
  const handle = solid(new THREE.TorusGeometry(0.09, 0.015, 8, 20, Math.PI), chromeMat); handle.position.set(0, 0.25, 0); caseB.add(handle);

  // IV stand by the table: five-star base on casters, chrome pole, a drip bag
  const iv = new THREE.Group();
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2, e = [Math.cos(a) * 0.3, 0.05, Math.sin(a) * 0.3]; iv.add(rod([0, 0.1, 0], e, 0.014)); iv.add(ball(0.03, NAVY, [e[0], 0.03, e[2]])); }
  iv.add(rod([0, 0.08, 0], [0, 1.95, 0], 0.014));
  iv.add(rod([-0.16, 1.92, 0], [0.16, 1.92, 0], 0.01));
  for (const s of [-1, 1]) iv.add(solid(new THREE.TorusGeometry(0.025, 0.006, 6, 12), chromeMat).translateX(s * 0.16).translateY(1.9));
  const bagMat = new THREE.MeshPhysicalMaterial({ color: '#f3fbff', roughness: 0.2, transparent: true, opacity: 0.6 });
  const bag = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.24, 0.05, 3, 0.02), bagMat); bag.position.set(0.16, 1.73, 0); iv.add(bag);
  const fluid = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.13, 0.04, 3, 0.015), std(BUTTER, { roughness: 0.2, transparent: true, opacity: 0.85 })); fluid.position.set(0.16, 1.68, 0); iv.add(fluid);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.16, 1.6, 0), new THREE.Vector3(0.18, 1.2, 0.02), new THREE.Vector3(0.1, 0.95, 0.04), new THREE.Vector3(-0.1, 0.9, 0.06)]), 24, 0.006, 6), std('#ffffff', { transparent: true, opacity: 0.7 }));
  iv.add(tube);
  iv.position.set(-2.15, 0, -1.75); scene.add(iv);

  // Balance-beam scale against the back wall
  const scale = new THREE.Group();
  scale.add(rbox([0.42, 0.08, 0.5], std(WHITE, { roughness: 0.35 }), 0.03).translateY(0.06));
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.36), std('#3b3f44', { roughness: 0.9 })); mat.rotation.x = -Math.PI / 2; mat.position.y = 0.102; scale.add(mat);
  scale.add(rod([0, 0.1, -0.2], [0, 1.45, -0.2], 0.025));
  scale.add(rbox([0.5, 0.07, 0.05], chromeMat, 0.015).translateY(1.42).translateZ(-0.16));
  scale.add(rbox([0.05, 0.09, 0.07], std(NAVY), 0.015).translateY(1.42).translateZ(-0.14).translateX(0.08));
  scale.add(rbox([0.12, 0.16, 0.05], std(WHITE), 0.02).translateY(1.6).translateZ(-0.2));
  scale.position.set(1.85, 0, -ROOM + 0.32); scene.add(scale);

  // Starburst wall clock: the space-age bit that stays
  const clock = new THREE.Group();
  clock.add(solid(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 32), std(WHITE)).rotateX(Math.PI / 2));
  const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.15, 32), std('#ffffff', { map: canvasTexture(256, 256, (c, w, h) => {
    c.fillStyle = '#d9f0e6'; c.fillRect(0, 0, w, h); c.translate(w / 2, h / 2);
    c.fillStyle = DEEP; for (let i = 0; i < 12; i++) { c.save(); c.rotate((i / 12) * Math.PI * 2); c.fillRect(-4, -112, 8, i % 3 ? 14 : 26); c.restore(); }
    c.strokeStyle = NAVY; c.lineCap = 'round'; c.lineWidth = 12; c.beginPath(); c.moveTo(0, 0); c.lineTo(46, -40); c.stroke();
    c.lineWidth = 7; c.beginPath(); c.moveTo(0, 0); c.lineTo(-20, -88); c.stroke();
    c.strokeStyle = RED; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 20); c.lineTo(60, 70); c.stroke();
    c.fillStyle = RED; c.beginPath(); c.arc(0, 0, 9, 0, Math.PI * 2); c.fill();
  }) }));
  clockFace.position.z = 0.021; clock.add(clockFace);
  const crim = solid(new THREE.TorusGeometry(0.16, 0.018, 8, 40), std(CORAL, { roughness: 0.4 })); crim.position.z = 0.02; clock.add(crim);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, r1 = 0.17, r2 = i % 3 ? 0.27 : 0.33;
    clock.add(rod([Math.cos(a) * r1, Math.sin(a) * r1, 0], [Math.cos(a) * r2, Math.sin(a) * r2, 0], 0.007, std(DEEP, { roughness: 0.3 })));
    clock.add(ball(i % 3 ? 0.016 : 0.024, i % 3 ? SEAFOAM : BUTTER, [Math.cos(a) * r2, Math.sin(a) * r2, 0]));
  }
  clock.position.set(2.9, 2.35, -ROOM + 0.05); scene.add(clock);

  // Privacy curtain on a ceiling track: boomerang print, gathered folds
  const print = canvasTexture(512, 512, (c, w, h) => {
    c.fillStyle = '#cdebdf'; c.fillRect(0, 0, w, h);
    const cols = [DEEP, '#e9a93a', CORAL];
    for (let i = 0; i < 16; i++) {
      const x = (i % 4) * 128 + 64 + ((i >> 2) % 2) * 40, y = (i >> 2) * 128 + 64;
      c.save(); c.translate(x, y); c.rotate(i * 1.7);
      if (i % 3 === 0) { c.strokeStyle = DEEP; c.lineWidth = 3; for (let k = 0; k < 8; k++) { c.rotate(Math.PI / 4); c.beginPath(); c.moveTo(0, 6); c.lineTo(0, 18); c.stroke(); } }
      else { c.fillStyle = cols[i % 3]; c.scale(1.5, 1.5); c.beginPath(); c.moveTo(-28, 10); c.quadraticCurveTo(0, -28, 28, 10); c.quadraticCurveTo(0, -8, -28, 10); c.fill(); }
      c.restore();
    }
  });
  print.wrapS = print.wrapT = THREE.RepeatWrapping; print.repeat.set(1.4, 3);
  const CURT = { x: 3.6, z0: -3.95, z1: -2.85, top: H - 0.12, bottom: 0.3 };
  const cg = new THREE.PlaneGeometry(CURT.z1 - CURT.z0, CURT.top - CURT.bottom, 120, 1);
  const pa = cg.attributes.position;
  for (let i = 0; i < pa.count; i++) { const u = pa.getX(i); pa.setZ(i, Math.sin(u * 34) * 0.08); }
  cg.computeVertexNormals();
  const curtain = new THREE.Mesh(cg, std('#ffffff', { map: print, roughness: 0.95, side: THREE.DoubleSide }));
  curtain.castShadow = curtain.receiveShadow = true;
  curtain.rotation.y = Math.PI / 2; curtain.position.set(CURT.x, (CURT.top + CURT.bottom) / 2, (CURT.z0 + CURT.z1) / 2); scene.add(curtain);
  scene.add(rod([CURT.x, H - 0.06, -ROOM], [CURT.x, H - 0.06, -1.6], 0.02));
  for (let z = CURT.z0; z <= CURT.z1; z += 0.25) scene.add(solid(new THREE.TorusGeometry(0.035, 0.006, 6, 12), chromeMat).translateX(CURT.x).translateY(H - 0.08).translateZ(z));

  // Surgical lamp: a round dome on an articulated arm, a ring of lenses underneath
  const lamp = new THREE.Group();
  const dome = solid(new THREE.SphereGeometry(0.42, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2.4), std(WHITE, { roughness: 0.3, side: THREE.DoubleSide })); lamp.add(dome);
  const rim = solid(new THREE.TorusGeometry(0.345, 0.03, 10, 48), chromeMat); rim.rotation.x = Math.PI / 2; rim.position.y = 0.11; lamp.add(rim);
  const lensMat = new THREE.MeshStandardMaterial({ color: '#fffbe9', emissive: '#fff3cf', emissiveIntensity: 2.2 });
  const under = new THREE.Mesh(new THREE.CircleGeometry(0.33, 40), std('#e9ecef', { roughness: 0.4, side: THREE.DoubleSide })); under.rotation.x = Math.PI / 2; under.position.y = 0.115; lamp.add(under);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2, r = i ? 0.2 : 0; const L = new THREE.Mesh(new THREE.CircleGeometry(0.065, 20), lensMat);
    const j = i ? i : 0; L.rotation.x = Math.PI / 2; L.position.set(j ? Math.cos(a) * r : 0, 0.11, j ? Math.sin(a) * r : 0); lamp.add(L);
  }
  lamp.add(rod([0, 0.11, 0], [0, -0.04, 0], 0.02));
  lamp.add(ball(0.035, chromeMat, [0, -0.06, 0]));
  lamp.add(ball(0.06, BUTTER, [0, 0.43, 0]));
  lamp.position.set(-0.6, H - 1.02, -2.0); scene.add(lamp);
  scene.add(rod([-0.6, H - 0.55, -2.0], [-0.15, H - 0.3, -2.0], 0.025));
  scene.add(ball(0.05, chromeMat, [-0.15, H - 0.3, -2.0]));
  scene.add(rod([-0.15, H - 0.3, -2.0], [-0.15, H, -2.0], 0.03));
  scene.add(solid(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 24), std(WHITE)).translateX(-0.15).translateY(H - 0.02).translateZ(-2.0));
  const lampLight = new THREE.SpotLight('#fff4da', 14, 6, 0.7, 0.6, 1.2); lampLight.position.set(-0.6, H - 1.1, -2.0); lampLight.target.position.set(-0.6, 0, -1.6); scene.add(lampLight, lampLight.target);

  // Key: chrome with a butter tag
  const key = new THREE.Group();
  const kring = solid(new THREE.TorusGeometry(0.04, 0.014, 8, 20), chromeMat); kring.rotation.x = Math.PI / 2; kring.position.x = -0.07; key.add(kring);
  const kbar = rbox([0.14, 0.03, 0.04], chromeMat, 0.012); kbar.position.x = 0.04; key.add(kbar);
  const tag = rbox([0.06, 0.012, 0.04], std(RED), 0.005); tag.position.set(-0.14, 0, 0); key.add(tag);
  key.position.set(...LAYOUT.key.pos); scene.add(key);

  // Clue: an eye chart. The red line is the code
  const chart = new THREE.Group();
  chart.add(rbox([0.06, 1.24, 0.78], std(WHITE, { roughness: 0.4 }), 0.02));
  const chartFace = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.16), std('#ffffff', { roughness: 0.9, map: canvasTexture(420, 696, (c, w, h) => {
    c.fillStyle = '#fffdf5'; c.fillRect(0, 0, w, h);
    c.fillStyle = SEAFOAM; c.fillRect(0, 0, w, 60); c.fillStyle = '#ffffff'; c.font = '700 30px Oswald'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('VISION TEST', w / 2, 32);
    c.fillStyle = NAVY;
    const rows = [['E', 130], ['F  P', 72], ['T O Z', 54], ['L P E D', 40], [CLUE, 58, RED], ['F E L O P Z D', 24], ['D E F P O T E C', 18], ['L E F O D P C T', 14]];
    let y = 150;
    for (const [txt, size, col] of rows) {
      c.fillStyle = col || NAVY; c.font = `700 ${size}px Oswald`; c.fillText(txt, w / 2, y);
      if (col) { c.strokeStyle = RED; c.lineWidth = 3; c.beginPath(); c.moveTo(30, y + size * 0.55); c.lineTo(w - 30, y + size * 0.55); c.stroke(); }
      y += size * 1.25 + 18;
    }
    c.strokeStyle = SEAFOAM; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6);
  }) }));
  chartFace.position.x = -0.032; chartFace.rotation.y = -Math.PI / 2; chart.add(chartFace);
  chart.position.set(ROOM - 0.03, 1.7, LAYOUT.painting.pos[2]); scene.add(chart);
  // Red cross roundel beside the chart
  const roundel = new THREE.Group();
  roundel.add(solid(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 40), std(WHITE)).rotateX(Math.PI / 2));
  const rr = solid(new THREE.TorusGeometry(0.19, 0.018, 8, 40), std(RED)); roundel.add(rr);
  const rc = cross(0.22); rc.position.z = 0.02; roundel.add(rc);
  roundel.rotation.y = -Math.PI / 2; roundel.position.set(ROOM - 0.02, 2.15, 0.2); scene.add(roundel);

  // Players: scrubs in their colour, surgical masks, and a head mirror, a nurse's cap or a scrub cap
  const maskTex = canvasTexture(256, 96, (c, w, h) => {
    c.fillStyle = '#d7f0e6'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(43,125,114,0.45)'; c.lineWidth = 3;
    for (const y of [0.3, 0.52, 0.74]) { c.beginPath(); c.moveTo(0, h * y); c.lineTo(w, h * y); c.stroke(); }
  });
  const capTex = canvasTexture(256, 128, (c, w, h) => { c.fillStyle = BUTTER; c.fillRect(0, 0, w, h); c.fillStyle = DEEP; for (let y = 8; y < h; y += 20) for (let x = (y / 20) % 2 * 10 + 6; x < w; x += 20) { c.beginPath(); c.arc(x, y, 3, 0, Math.PI * 2); c.fill(); } });
  for (const [i, [x, , z, ry]] of LAYOUT.players.entries()) {
    const g = new THREE.Group();
    g.add(solid(new THREE.CapsuleGeometry(0.3, 0.9, 8, 20), std(PLAYER_COLORS[i], { roughness: 0.6 })));
    const mask = new THREE.Mesh(new THREE.CylinderGeometry(0.312, 0.312, 0.17, 28, 1, true, -1.15, 2.3), std('#ffffff', { map: maskTex, roughness: 0.9, side: THREE.DoubleSide })); mask.position.y = 0.25; g.add(mask);
    for (const s of [-1, 1]) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.006, 6, 16), std('#ffffff')); loop.rotation.y = Math.PI / 2; loop.position.set(s * 0.3, 0.33, 0.02); g.add(loop);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), std(NAVY, { roughness: 0.2 })); eye.position.set(s * 0.1, 0.43, 0.265); g.add(eye);
    }
    // Stethoscope draped round the neck: ear tips on the left, chest piece on the right
    const R = 0.322, P = (a, y, r = R) => new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r);
    const tubeMat = std(NAVY, { roughness: 0.35 });
    const drape = new THREE.CatmullRomCurve3([P(-0.5, 0.0), P(-1.2, 0.12), P(-2.2, 0.15), P(Math.PI, 0.15), P(2.2, 0.15), P(1.2, 0.1), P(0.6, -0.02), P(0.35, -0.18, 0.33)]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(drape, 48, 0.014, 8), tubeMat));
    const ears = new THREE.CatmullRomCurve3([P(-0.5, 0.0), P(-0.55, -0.06, 0.33), P(-0.45, -0.1, 0.335)]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(ears, 10, 0.011, 6), chromeMat));
    g.add(ball(0.018, NAVY, P(-0.45, -0.1, 0.335).toArray()));
    const piece = solid(new THREE.CylinderGeometry(0.042, 0.042, 0.022, 20), chromeMat); piece.position.copy(P(0.35, -0.2, 0.34)); piece.lookAt(P(0.35, -0.2, 1)); piece.rotateX(Math.PI / 2); g.add(piece);
    if (i === 0) { // head mirror
      const bandM = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.018, 8, 32), std(NAVY)); bandM.rotation.x = Math.PI / 2 - 0.15; bandM.position.y = 0.62; g.add(bandM);
      const mirror = solid(new THREE.CylinderGeometry(0.1, 0.1, 0.015, 28), chromeMat); mirror.rotation.x = Math.PI / 2 - 0.35; mirror.position.set(0.04, 0.66, 0.28); g.add(mirror);
      const hole = new THREE.Mesh(new THREE.CircleGeometry(0.018, 12), std('#111')); hole.position.set(0.04, 0.663, 0.29); hole.rotation.x = -0.35; g.add(hole);
    } else if (i === 1) { // nurse's cap with a red cross
      const capG = rbox([0.34, 0.14, 0.2], std(WHITE, { roughness: 0.6 }), 0.04); capG.position.set(0, 0.76, 0.04); capG.rotation.x = -0.25; g.add(capG);
      const fold = rbox([0.36, 0.04, 0.22], std(WHITE, { roughness: 0.6 }), 0.015); fold.position.set(0, 0.7, 0.07); fold.rotation.x = -0.25; g.add(fold);
      const nc = cross(0.07, RED, 0.008); nc.position.set(0, 0.77, 0.155); nc.rotation.x = -0.25; g.add(nc);
    } else { // scrub cap
      const sc = new THREE.Mesh(new THREE.SphereGeometry(0.315, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2.6), std('#ffffff', { roughness: 0.8, map: capTex })); sc.position.y = 0.47; g.add(sc);
      const tie = rbox([0.1, 0.03, 0.02], std(BUTTER), 0.01); tie.position.set(0, 0.6, -0.29); g.add(tie);
    }
    g.position.set(x, 0.75, z); g.rotation.y = ry; scene.add(g);
  }

  return { key, tick: (t) => { lampLight.intensity = 14 + Math.sin(t * 1.3) * 0.2; } };
}
