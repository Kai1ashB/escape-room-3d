import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ROOM, LAYOUT, CLUE, canvasTexture, noise } from '../shared.js';

// Window Seat: the cabin of a wide-body airliner at cruising height on a bright morning. A curved
// cream fuselage with real window holes that let the sun in (their light lands in patches on the
// seats and the aisle), a sea of cloud below and deep blue above, overhead bins, a navy-and-
// tangerine livery, floor-path lights, an exit door, a drinks trolley and a drop-down map
// screen. Calm and airy. The UI is a boarding pass, luggage tags and cabin signs. Players wear a
// neck pillow and a sleep mask pushed up on their forehead.
const NAVY = '#1e3557', TANGERINE = '#ff7a2f', CREAM = '#f4f0e6', SKYBLUE = '#2f6fd6', INK = '#18202c';
export const CABIN_PILLOWS = ['#ffc7a8', '#b8dcff', '#bfe8c9'];
const PLAYER_COLORS = ['#d55e00', '#56b4e9', '#009e73'];
const R = 3.3, CY = 1.3, LEN = ROOM * 2;

export function buildCabin({ scene, camera, renderer }) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.35;
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
  const solid = (geo, m) => { const o = new THREE.Mesh(geo, typeof m === 'string' ? std(m) : m); o.castShadow = o.receiveShadow = true; return o; };
  const rbox = (size, m, r = 0.04) => solid(new RoundedBoxGeometry(...size, 3, Math.min(r, ...size.map((s) => s / 2 - 0.001))), m);
  const place = (k, make) => { const { size, pos } = LAYOUT[k]; const o = make(size); o.position.set(...pos); scene.add(o); return o; };

  // Outside: deep blue sky to a pale horizon, a sea of cloud far below, and a wing
  const sky = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, map: canvasTexture(8, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1d4fb0'); g.addColorStop(0.42, '#6fa8ee'); g.addColorStop(0.5, '#e3f1ff'); g.addColorStop(1, '#ffffff'); c.fillStyle = g; c.fillRect(0, 0, w, h); }) }));
  scene.add(sky);
  const cloudTex = canvasTexture(512, 512, (c, w, h) => { c.fillStyle = '#d6e7f7'; c.fillRect(0, 0, w, h); for (let i = 0; i < 240; i++) { const x = Math.random() * w, y = Math.random() * h, r = 12 + Math.random() * 46; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); } });
  cloudTex.wrapS = cloudTex.wrapT = THREE.RepeatWrapping; cloudTex.repeat.set(10, 10);
  const clouds = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), new THREE.MeshBasicMaterial({ map: cloudTex, fog: false })); clouds.rotation.x = -Math.PI / 2; clouds.position.y = -9; scene.add(clouds);
  const wingShape = new THREE.Shape(); wingShape.moveTo(0, 2.2); wingShape.lineTo(11, -4.5); wingShape.lineTo(11.6, -5.4); wingShape.lineTo(10.6, -5.6); wingShape.lineTo(0, -1.6); wingShape.closePath();
  const wing = new THREE.Mesh(new THREE.ExtrudeGeometry(wingShape, { depth: 0.18, bevelEnabled: false }), std('#e9edf1', { metalness: 0.4, roughness: 0.35 }));
  wing.rotation.x = -Math.PI / 2; wing.position.set(R - 0.2, -0.3, 1.0); scene.add(wing);
  const winglet = solid(new THREE.BoxGeometry(0.08, 1.4, 0.9), std(TANGERINE)); winglet.position.set(R + 11.2, 0.4, -3.9); winglet.rotation.z = -0.3; scene.add(winglet);

  // The fuselage: two curved walls with window holes cut by an alpha map
  const sideWall = (side) => {
    const a0 = Math.acos(CY / R), thetaLen = Math.PI - 2 * a0, ts = side > 0 ? a0 : Math.PI + a0;
    const W = 1024, Hc = 2048;
    const uv = (y, z) => { let th = Math.acos(-(y - CY) / R); if (side < 0) th = Math.PI * 2 - th; return [((th - ts) / thetaLen) * W, (1 - (z + LEN / 2) / LEN) * Hc]; };
    const wins = []; for (let z = -3.4; z <= 3.6; z += 0.86) if (!(side < 0 && z > 2.0 && z < 3.4)) wins.push(z);
    const shape = (c, z, pad) => { const [x1, y1] = uv(1.08 - pad, z - 0.16 - pad), [x2, y2] = uv(1.56 + pad, z + 0.16 + pad); const x = Math.min(x1, x2), y = Math.min(y1, y2); c.beginPath(); c.roundRect(x, y, Math.abs(x2 - x1), Math.abs(y2 - y1), 26); };
    const alpha = canvasTexture(W, Hc, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, W, Hc); c.fillStyle = '#000'; for (const z of wins) { shape(c, z, 0); c.fill(); } });
    const map = canvasTexture(W, Hc, (c) => {
      c.fillStyle = CREAM; c.fillRect(0, 0, W, Hc); noise(c, W, Hc, 5);
      c.strokeStyle = 'rgba(120,110,95,0.35)'; c.lineWidth = 3; for (let z = -4; z <= 4; z += 1.72) { const [, y] = uv(1.3, z); c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
      wins.forEach((z) => { c.fillStyle = '#d9d3c6'; shape(c, z, 0.07); c.fill(); c.fillStyle = '#bfb8aa'; shape(c, z, 0.025); c.fill(); });
      // a navy dado band below the windows
      const [xd1] = uv(0.55, 0), [xd2] = uv(0.68, 0); c.fillStyle = NAVY; c.fillRect(Math.min(xd1, xd2), 0, Math.abs(xd2 - xd1), Hc);
    });
    const mat = std('#ffffff', { map, alphaMap: alpha, alphaTest: 0.5, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide, roughness: 0.75 });
    const geo = new THREE.CylinderGeometry(R, R, LEN, 64, 1, true, ts, thetaLen);
    const m = new THREE.Mesh(geo, mat); m.rotation.x = Math.PI / 2; m.position.y = CY; m.castShadow = m.receiveShadow = true; scene.add(m);
    // window shades: a few pulled half down
    wins.forEach((z, i) => { if (i % 3 !== 1) return; const xr = Math.sqrt(R * R - (1.45 - CY) ** 2) - 0.03; const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.24), std('#efe9dd', { side: THREE.DoubleSide })); sh.position.set(side * xr, 1.44, z); sh.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; sh.castShadow = true; scene.add(sh); });
    return m;
  };
  sideWall(1); sideWall(-1);
  const halfFloor = Math.sqrt(R * R - CY * CY);
  // Floor: navy carpet with a small tangerine pattern, a lighter aisle runner, floor-path lights
  const carpet = canvasTexture(256, 256, (c, w, h) => { c.fillStyle = '#2a3d5c'; c.fillRect(0, 0, w, h); noise(c, w, h, 14); c.fillStyle = TANGERINE; for (let y = 16; y < h; y += 32) for (let x = (y / 32) % 2 ? 16 : 0; x < w; x += 32) { c.globalAlpha = 0.6; c.beginPath(); c.arc(x, y, 2.5, 0, Math.PI * 2); c.fill(); } c.globalAlpha = 1; });
  carpet.wrapS = carpet.wrapT = THREE.RepeatWrapping; carpet.repeat.set(6, 8);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(halfFloor * 2, LEN), std('#ffffff', { map: carpet, roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const runner = new THREE.Mesh(new THREE.PlaneGeometry(1.3, LEN), std('#4a5f80', { roughness: 1, map: carpet })); runner.rotation.x = -Math.PI / 2; runner.position.set(-0.1, 0.003, 0); runner.receiveShadow = true; scene.add(runner);
  const pathMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.3, 0.8), toneMapped: false });
  for (const sx of [-0.76, 0.56]) for (let z = -3.8; z < 3.8; z += 0.3) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.01, 0.12), pathMat); d.position.set(sx, 0.006, z); scene.add(d); }
  // Ceiling with a cove light, and the two runs of overhead bins with service units below
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(halfFloor * 2, LEN), std(CREAM, { roughness: 0.9 })); ceil.rotation.x = Math.PI / 2; ceil.position.y = 2.6; scene.add(ceil);
  const cove = new THREE.Mesh(new THREE.PlaneGeometry(0.5, LEN), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.65, 1.4), toneMapped: false })); cove.rotation.x = Math.PI / 2; cove.position.set(-0.1, 2.59, 0); scene.add(cove);
  for (const side of [1, -1]) {
    for (let z = -3.8; z < 3.8; z += 1.27) {
      const bin = rbox([1.15, 0.5, 1.24], std('#f6f3ec', { roughness: 0.45 }), 0.05); bin.position.set(side * 2.45, 2.22, z + 0.63); bin.rotation.z = side * 0.12; scene.add(bin);
      const latch = rbox([0.04, 0.12, 0.3], '#c9c3b6', 0.01); latch.position.set(side * 1.88, 2.12, z + 0.63); scene.add(latch);
      const psu = rbox([0.5, 0.06, 1.2], '#e8e3d8', 0.02); psu.position.set(side * 2.1, 1.93, z + 0.63); scene.add(psu);
      for (const dz of [-0.25, 0.25]) { const rl = new THREE.Mesh(new THREE.CircleGeometry(0.03, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.4, 1.1), toneMapped: false })); rl.rotation.x = Math.PI / 2; rl.position.set(side * 2.0, 1.899, z + 0.63 + dz); scene.add(rl); }
    }
  }

  // Light: blue sky fill, warm cabin glow, and the morning sun coming in through the right-hand windows
  scene.add(new THREE.HemisphereLight('#cfe4ff', '#3a4760', 0.9));
  const sun = new THREE.DirectionalLight('#fff3dc', 6); sun.position.set(9, 5.5, -1); sun.target.position.set(0, 0.6, 0);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 25 }); sun.shadow.bias = -0.0006; sun.shadow.radius = 2;
  scene.add(sun, sun.target);
  for (const z of [-2.5, 0.5, 3]) { const p = new THREE.PointLight('#ffe8c8', 2.4, 5, 1.6); p.position.set(-0.1, 2.4, z); scene.add(p); }

  // Seats: navy, tangerine headrest covers, a screen on every seat back
  const seatMat = std(NAVY, { roughness: 0.85 }), coverMat = std(TANGERINE, { roughness: 0.9 }), armMat = std('#c9c4b8', { roughness: 0.5 });
  const screenTex = canvasTexture(128, 80, (c, w, h) => { c.fillStyle = '#0c1a30'; c.fillRect(0, 0, w, h); c.strokeStyle = '#3d6fb8'; c.lineWidth = 2; c.beginPath(); c.moveTo(10, 60); c.quadraticCurveTo(64, 10, 118, 40); c.stroke(); c.fillStyle = TANGERINE; c.beginPath(); c.arc(60, 32, 4, 0, Math.PI * 2); c.fill(); c.fillStyle = '#cfe0ff'; c.font = '600 11px "Barlow Condensed"'; c.fillText('2h 14m to go', 8, 74); });
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTex });
  const seat = (x, z) => {
    const g = new THREE.Group();
    const pan = rbox([0.48, 0.14, 0.48], seatMat, 0.05); pan.position.y = 0.46; g.add(pan);
    const back = rbox([0.48, 0.74, 0.13], seatMat, 0.05); back.position.set(0, 0.9, 0.24); back.rotation.x = 0.1; g.add(back);
    const cover = rbox([0.4, 0.2, 0.02], coverMat, 0.01); cover.position.set(0, 1.16, 0.17); cover.rotation.x = 0.1; g.add(cover);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.14), screenMat); scr.position.set(0, 0.98, 0.315); scr.rotation.x = 0.1; g.add(scr);
    for (const sx of [-0.26, 0.26]) { const arm = rbox([0.05, 0.06, 0.46], armMat, 0.02); arm.position.set(sx, 0.66, 0.02); g.add(arm); }
    const leg = solid(new THREE.BoxGeometry(0.06, 0.4, 0.3), armMat); leg.position.y = 0.2; g.add(leg);
    g.position.set(x, 0, z); scene.add(g);
  };
  for (const z of [-3.3, -2.3, -1.3, -0.3, 0.7, 1.7, 2.7]) {
    if (z !== -2.3 && z !== -0.3) for (const x of [2.05, 2.6]) seat(x, z);
    if (z < 0.5) for (const x of [-2.05, -2.6]) seat(x, z);
  }

  // Front bulkhead: cockpit door, the seatbelt sign and the airline's tail swoosh on its panels
  const bulk = canvasTexture(1024, 400, (c, w, h) => {
    c.fillStyle = CREAM; c.fillRect(0, 0, w, h); noise(c, w, h, 5);
    for (const cx of [w * 0.18, w * 0.82]) { c.fillStyle = NAVY; c.beginPath(); c.moveTo(cx - 70, h * 0.62); c.quadraticCurveTo(cx, h * 0.25, cx + 70, h * 0.3); c.lineTo(cx + 40, h * 0.62); c.closePath(); c.fill(); c.fillStyle = TANGERINE; c.beginPath(); c.moveTo(cx - 40, h * 0.6); c.quadraticCurveTo(cx + 5, h * 0.36, cx + 60, h * 0.36); c.lineTo(cx + 46, h * 0.44); c.quadraticCurveTo(cx + 5, h * 0.46, cx - 22, h * 0.6); c.fill(); c.fillStyle = NAVY; c.font = '700 34px "Barlow Condensed"'; c.textAlign = 'center'; c.fillText('AURORA AIR', cx, h * 0.74); }
  });
  const bulkhead = new THREE.Mesh(new THREE.PlaneGeometry(halfFloor * 2 + 0.6, 2.6), std('#ffffff', { map: bulk })); bulkhead.position.set(0, 1.3, -ROOM + 0.001); bulkhead.receiveShadow = true; scene.add(bulkhead);
  const rear = new THREE.Mesh(new THREE.PlaneGeometry(halfFloor * 2 + 0.6, 2.6), std(CREAM)); rear.position.set(0, 1.3, ROOM - 0.001); rear.rotation.y = Math.PI; scene.add(rear);
  place('door', (s) => { const g = new THREE.Group(); g.add(rbox(s, std('#d9d5cc', { roughness: 0.4 }), 0.03)); const peep = new THREE.Mesh(new THREE.CircleGeometry(0.03, 12), std('#222')); peep.position.set(0, 0.45, s[2] / 2 + 0.002); g.add(peep); const h = rbox([0.04, 0.24, 0.05], '#8f8a80', 0.015); h.position.set(0.46, 0, s[2] / 2 + 0.03); g.add(h); return g; });
  const signs = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 0.06), [std('#ccc'), std('#ccc'), std('#ccc'), std('#ccc'), new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTexture(256, 74, (c, w, h) => { c.fillStyle = '#20242b'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd88a'; c.strokeStyle = '#ffd88a'; c.lineWidth = 5; c.beginPath(); c.arc(64, 30, 10, 0, Math.PI * 2); c.fill(); c.beginPath(); c.moveTo(48, 62); c.lineTo(52, 44); c.lineTo(76, 44); c.lineTo(80, 62); c.fill(); c.beginPath(); c.moveTo(38, 52); c.lineTo(90, 52); c.stroke(); c.font = '700 22px "Barlow Condensed"'; c.fillText('FASTEN', 120, 36); c.fillText('SEAT BELT', 120, 60); }) }), std('#ccc')]);
  signs.position.set(0, 2.42, -ROOM + 0.04); scene.add(signs);
  place('keypad', (s) => { const g = new THREE.Group(); g.add(rbox([s[0] * 0.6, s[1] * 0.6, s[2] * 0.6], '#2d3138', 0.015)); for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) { const b = rbox([0.038, 0.03, 0.01], '#d9dde3', 0.006); b.position.set((k - 1) * 0.048, 0.06 - r * 0.042, 0.022); g.add(b); } return g; });

  // Exit door on the left, with its red EXIT sign
  const exitG = new THREE.Group();
  exitG.add(rbox([0.06, 1.9, 1.0], std('#e7e2d6', { roughness: 0.45 }), 0.08));
  const exWin = new THREE.Mesh(new THREE.CircleGeometry(0.11, 20), new THREE.MeshBasicMaterial({ color: '#9cc6f2' })); exWin.rotation.y = Math.PI / 2; exWin.position.set(0.035, 0.45, 0); exitG.add(exWin);
  const lever = rbox([0.06, 0.06, 0.5], '#9a9488', 0.02); lever.position.set(0.06, 0.1, 0); exitG.add(lever);
  const exSign = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.16), new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTexture(256, 82, (c, w, h) => { c.fillStyle = '#c8102e'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '700 58px "Barlow Condensed"'; c.textAlign = 'center'; c.fillText('EXIT', w / 2, 62); }) })); exSign.rotation.y = Math.PI / 2; exSign.position.set(0.04, 1.1, 0); exitG.add(exSign);
  exitG.position.set(-halfFloor + 0.02, 0.98, 2.9); scene.add(exitG);

  // Desk: the drinks trolley, parked in the galley gap
  const trolley = place('desk', (s) => {
    const g = new THREE.Group(); const alu = new THREE.MeshStandardMaterial({ color: '#cfd4da', metalness: 0.85, roughness: 0.3 });
    const body = rbox([0.42, s[1], 0.78], alu, 0.03); g.add(body);
    for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.5), std(TANGERINE, { roughness: 0.5 })); p.rotation.y = sx * Math.PI / 2; p.position.set(sx * 0.215, 0.05, 0); g.add(p); }
    const items = [[TANGERINE, -0.12, -0.2], ['#ffffff', 0.05, -0.25], ['#c8102e', -0.1, 0.24], ['#2f9b57', 0.1, 0.2]];
    for (const [col, x, z] of items) { const cn = solid(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 12), std(col, { metalness: 0.5, roughness: 0.3 })); cn.position.set(x, s[1] / 2 + 0.06, z); g.add(cn); }
    const pot = solid(new THREE.CylinderGeometry(0.06, 0.07, 0.2, 14), alu); pot.position.set(0.1, s[1] / 2 + 0.1, -0.02); g.add(pot);
    for (let k = 0; k < 4; k++) { const cup = solid(new THREE.CylinderGeometry(0.03, 0.022, 0.06, 10), std('#fff')); cup.position.set(-0.13, s[1] / 2 + 0.03 + k * 0.012, 0.05); g.add(cup); }
    return g;
  });
  trolley.position.x += 0.45;
  const key = place('key', (s) => solid(new THREE.BoxGeometry(...s), new THREE.MeshStandardMaterial({ color: '#d9b440', metalness: 1, roughness: 0.25 })));
  key.position.x += 0.45;

  // Crates: a ribbed hard-shell suitcase with a duffel bag on top, luggage tag and all
  place('crate', (s) => { const g = new THREE.Group(); const c = rbox([0.28, s[1], 0.48], std(TANGERINE, { roughness: 0.35 }), 0.05); g.add(c); for (let k = -2; k <= 2; k++) { const rib = rbox([0.29, s[1] * 0.92, 0.02], std('#e86a22', { roughness: 0.35 }), 0.01); rib.position.z = k * 0.08; g.add(rib); } const hd = rbox([0.06, 0.04, 0.2], '#333', 0.01); hd.position.y = s[1] / 2 + 0.03; g.add(hd); return g; });
  place('crate2', (s) => { const g = new THREE.Group(); const d = solid(new THREE.CapsuleGeometry(0.16, 0.34, 6, 14), std(NAVY, { roughness: 0.9 })); d.rotation.x = Math.PI / 2; g.add(d); const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.16), std('#fffbe8', { side: THREE.DoubleSide })); tag.position.set(0.17, -0.05, 0.1); tag.rotation.set(0, Math.PI / 2, 0.3); g.add(tag); g.position.set(-0.1, -0.18, 0.06); return g; });

  // The clue: a drop-down map screen over the aisle, flight number and all
  const mapScreen = new THREE.Group();
  mapScreen.add(rbox([1.24, 0.66, 0.05], '#2b2f36', 0.03));
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 0.56), new THREE.MeshBasicMaterial({ map: canvasTexture(512, 252, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0e2a52'); g.addColorStop(1, '#174a86'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#2f6f4f'; c.beginPath(); c.ellipse(90, 200, 120, 70, 0.3, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(450, 60, 120, 60, -0.2, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#ffffff'; c.setLineDash([8, 8]); c.lineWidth = 3; c.beginPath(); c.moveTo(80, 190); c.quadraticCurveTo(260, 40, 450, 70); c.stroke(); c.setLineDash([]);
    c.fillStyle = TANGERINE; c.beginPath(); c.moveTo(250, 108); c.lineTo(232, 100); c.lineTo(234, 116); c.fill();
    c.fillStyle = '#ffffff'; c.font = '700 26px "Barlow Condensed"'; c.fillText('FLIGHT', 24, 40); c.font = '700 64px "Barlow Condensed"'; c.fillText(CLUE, 24, 100);
    c.font = '600 22px "Barlow Condensed"'; c.fillText('ALT 38,000 FT  ·  GROUND SPEED 880 KM/H', 150, 238);
  }) }));
  disp.position.z = 0.026; mapScreen.add(disp);
  const arm = rbox([0.06, 0.24, 0.06], '#2b2f36', 0.01); arm.position.y = 0.44; mapScreen.add(arm);
  mapScreen.position.set(0.3, 2.04, -1.2); mapScreen.rotation.x = 0.12; scene.add(mapScreen);

  // Players: their own colour, a neck pillow and a sleep mask pushed up onto the forehead
  for (const [i, [x, , z, ry]] of LAYOUT.players.entries()) {
    const g = new THREE.Group();
    g.add(solid(new THREE.CapsuleGeometry(0.3, 0.9, 6, 20), std(PLAYER_COLORS[i], { roughness: 0.55 })));
    const pillow = solid(new THREE.TorusGeometry(0.3, 0.085, 12, 28, Math.PI * 1.55), std(CABIN_PILLOWS[i], { roughness: 0.95 }));
    pillow.rotation.x = Math.PI / 2; pillow.rotation.z = Math.PI / 2 + (Math.PI * 2 - Math.PI * 1.55) / 2; pillow.position.y = 0.2; g.add(pillow);
    const band = solid(new THREE.TorusGeometry(0.296, 0.014, 6, 32), std('#20242c')); band.rotation.x = Math.PI / 2 - 0.12; band.position.y = 0.6; g.add(band);
    const mask = rbox([0.3, 0.09, 0.05], std('#20242c', { roughness: 0.6 }), 0.03); mask.position.set(0, 0.62, 0.255); mask.rotation.x = -0.35; g.add(mask);
    for (const sx of [-1, 1]) { const lash = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 4, 10, Math.PI), new THREE.MeshBasicMaterial({ color: '#ffffff' })); lash.position.set(sx * 0.07, 0.6, 0.285); lash.rotation.set(-0.35, 0, Math.PI); g.add(lash); const e = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 8), new THREE.MeshBasicMaterial({ color: INK })); e.position.set(sx * 0.1, 0.4, 0.278); g.add(e); }
    g.position.set(x, 0.75, z); g.rotation.y = ry; scene.add(g);
  }

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.25, 0.4, 0.95));
  composer.addPass(new OutputPass());
  return { key, tick: (t) => { cloudTex.offset.y = t * 0.02; }, render: () => composer.render() };
}
