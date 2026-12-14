import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ROOM, H, LAYOUT, CLUE, canvasTexture } from '../shared.js';

// Gilded Deco: a private lounge in 1920s Art Deco. Black lacquer and polished marble, gold
// sunbursts and stepped frames, jade accents, fan-shaped wall sconces. Everything glossy:
// gold and marble reflect the room.
const GOLD = '#d4af37', JADE = '#2f7a68', IVORY = '#f4ecd8', ONYX = '#0d0d0f';
export const DECO_PLAYERS = [IVORY, JADE, '#8c2f39'];

export function buildDeco({ scene, camera, renderer }) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  scene.background = new THREE.Color('#08080a');
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.4, ...o });
  const gold = std(GOLD, { metalness: 1, roughness: 0.22 });
  const lacquer = std(ONYX, { roughness: 0.12, metalness: 0.2 });
  const solid = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; return o; };
  const place = (k, make) => { const { size, pos } = LAYOUT[k]; const o = make(size); o.position.set(...pos); scene.add(o); return o; };

  // Floor: black and ivory marble chevrons with gold seams
  const marble = canvasTexture(512, 512, (c, w, h) => {
    const s = 64;
    for (let y = -1; y < h / s + 1; y++) for (let x = 0; x < w / s; x++) {
      c.fillStyle = (x + y) % 2 ? '#111114' : '#e9e2d0';
      c.beginPath(); const yy = y * s + (x % 2 ? s / 2 : 0); c.moveTo(x * s, yy); c.lineTo(x * s + s, yy + (x % 2 ? -s / 2 : s / 2)); c.lineTo(x * s + s, yy + s + (x % 2 ? -s / 2 : s / 2)); c.lineTo(x * s, yy + s); c.closePath(); c.fill();
    }
    c.strokeStyle = 'rgba(160,160,160,0.25)'; c.lineWidth = 1; for (let i = 0; i < 60; i++) { c.beginPath(); let x = Math.random() * w, y = Math.random() * h; c.moveTo(x, y); for (let k = 0; k < 6; k++) c.lineTo((x += (Math.random() - 0.3) * 40), (y += (Math.random() - 0.5) * 30)); c.stroke(); }
    c.strokeStyle = GOLD; c.lineWidth = 3; for (let x = 0; x <= w; x += s) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
  });
  marble.wrapS = marble.wrapT = THREE.RepeatWrapping; marble.repeat.set(2, 2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, ROOM * 2), std('#ffffff', { map: marble, roughness: 0.15 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  // Walls: black lacquer panels, each with a gold sunburst fan rising from the dado
  const panel = canvasTexture(512, 512, (c, w, h) => {
    c.fillStyle = '#121216'; c.fillRect(0, 0, w, h);
    c.strokeStyle = GOLD; c.lineWidth = 4;
    const cx = w / 2, cy = h * 0.82;
    for (let i = 0; i <= 16; i++) { const a = Math.PI + (i / 16) * Math.PI; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * w * 0.48, cy + Math.sin(a) * w * 0.48); c.stroke(); }
    for (const r of [0.16, 0.3, 0.44]) { c.beginPath(); c.arc(cx, cy, w * r, Math.PI, 0); c.stroke(); }
    c.lineWidth = 6; c.strokeRect(10, 10, w - 20, h - 20); c.lineWidth = 2; c.strokeRect(26, 26, w - 52, h - 52);
    c.fillStyle = '#2f7a68'; c.fillRect(0, cy + 4, w, 14);
  });
  panel.wrapS = THREE.RepeatWrapping; panel.repeat.set(3, 1);
  const wallMat = std('#ffffff', { map: panel, roughness: 0.18, metalness: 0.1 });
  for (const [x, z, ry] of [[0, -ROOM, 0], [ROOM, 0, -Math.PI / 2], [0, ROOM, Math.PI], [-ROOM, 0, Math.PI / 2]]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, H), wallMat); w.receiveShadow = true; w.position.set(x, H / 2, z); w.rotation.y = ry; scene.add(w);
    // stepped gold cornice
    for (const [k, y] of [[0, H - 0.05], [1, H - 0.14]]) { const c = solid(new THREE.BoxGeometry(ROOM * 2, 0.05, 0.06 + k * 0.04), gold); c.position.set(x, y, z); c.rotation.y = ry; c.translateZ(0.03 + k * 0.02); scene.add(c); }
  }

  scene.add(new THREE.HemisphereLight('#fff1d6', '#1a1410', 0.35));
  // Fan sconces: frosted glass, warm uplight
  for (const [x, z, ry] of [[-ROOM + 0.05, -2.2, Math.PI / 2], [-ROOM + 0.05, 1.8, Math.PI / 2], [ROOM - 0.05, 1.8, -Math.PI / 2], [-1.6, -ROOM + 0.05, 0], [1.6, -ROOM + 0.05, 0]]) {
    const fan = new THREE.Mesh(new THREE.CircleGeometry(0.22, 24, 0, Math.PI), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.0, 1.4), toneMapped: false, side: THREE.DoubleSide }));
    fan.position.set(x, 2.1, z); fan.rotation.y = ry; scene.add(fan);
    const base = solid(new THREE.BoxGeometry(0.46, 0.04, 0.06), gold); base.position.set(x, 2.08, z); base.rotation.y = ry; scene.add(base);
    const l = new THREE.PointLight('#ffd9a0', 7, 5, 1.6); l.position.set(x + Math.sin(ry) * 0.3, 2.3, z + Math.cos(ry) * 0.3); scene.add(l);
  }
  const key1 = new THREE.SpotLight('#fff0d8', 40, 12, 0.6, 0.6, 1.2); key1.position.set(2, 4, 3); key1.target.position.set(-0.5, 0, -1); key1.castShadow = true; key1.shadow.bias = -0.0006; scene.add(key1, key1.target);

  // The door: lacquer with a gold sunburst; brass keypad; ebony desk with gold edging; lacquer boxes
  place('door', (s) => solid(new THREE.BoxGeometry(...s), lacquer));
  const burst = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.5), new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.25, color: GOLD, transparent: true, alphaMap: canvasTexture(256, 128, (c, w, h) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 5;
    for (let i = 0; i <= 12; i++) { const a = Math.PI + (i / 12) * Math.PI; c.beginPath(); c.moveTo(w / 2, h); c.lineTo(w / 2 + Math.cos(a) * w * 0.48, h + Math.sin(a) * h * 0.95); c.stroke(); }
    c.beginPath(); c.arc(w / 2, h, h * 0.35, Math.PI, 0); c.fillStyle = '#fff'; c.fill();
  }) }));
  burst.position.set(0, 1.7, -ROOM + 0.125); scene.add(burst);
  place('keypad', (s) => solid(new THREE.BoxGeometry(...s), gold));
  const desk = place('desk', (s) => solid(new THREE.BoxGeometry(...s), std('#1a1412', { roughness: 0.2 })));
  for (const sy of [0.4, -0.4]) { const e = solid(new THREE.BoxGeometry(1.62, 0.03, 0.82), gold); e.position.set(0, sy, 0); desk.add(e); }
  place('shelf', (s) => solid(new THREE.BoxGeometry(...s), gold));
  place('crate', (s) => solid(new THREE.BoxGeometry(...s), std(JADE, { roughness: 0.15 })));
  place('crate2', (s) => solid(new THREE.CylinderGeometry(s[0] / 2, s[0] / 2, s[1], 6), lacquer));
  const key = place('key', (s) => solid(new THREE.BoxGeometry(...s), gold));
  // a cocktail glass and a gramophone-less but very tall vase
  const vase = solid(new THREE.CylinderGeometry(0.16, 0.1, 0.8, 8), std(JADE, { roughness: 0.1 })); vase.position.set(3.3, 0.4, 3.0); scene.add(vase);
  for (const y of [0.15, 0.65]) { const band = solid(new THREE.CylinderGeometry(0.155, 0.155, 0.03, 8), gold); band.position.set(3.3, y, 3.0); scene.add(band); }

  // The clue: a stepped gold frame, the code in Deco capitals on black
  const frame = new THREE.Group();
  for (const [k, w2, h2] of [[0, 1.3, 0.72], [1, 1.22, 0.64]]) { const f = solid(new THREE.BoxGeometry(0.03, h2, w2), gold); f.position.x = -k * 0.015; frame.add(f); }
  const art = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 0.56), new THREE.MeshBasicMaterial({ map: canvasTexture(512, 256, (c, w, h) => {
    c.fillStyle = '#0d0d0f'; c.fillRect(0, 0, w, h); c.strokeStyle = GOLD; c.lineWidth = 3;
    for (const [i, k] of [[0, 14], [1, 26]]) c.strokeRect(k, k, w - 2 * k, h - 2 * k), void i;
    c.fillStyle = GOLD; c.font = '100px Limelight'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(CLUE, w / 2, h / 2 + 6);
  }) }));
  art.rotation.y = -Math.PI / 2; art.position.x = -0.035; frame.add(art);
  frame.position.set(ROOM - 0.03, 1.7, -1); scene.add(frame);

  // Players: lacquered figures in ivory, jade and garnet with a gold collar and a slim gold mask
  for (const [i, [x, , z, ry]] of LAYOUT.players.entries()) {
    const g = new THREE.Group();
    g.add(solid(new THREE.CapsuleGeometry(0.3, 0.9, 6, 20), std(DECO_PLAYERS[i], { roughness: 0.15, metalness: 0.15 })));
    const collar = solid(new THREE.TorusGeometry(0.3, 0.035, 8, 32), gold); collar.rotation.x = Math.PI / 2; collar.position.y = 0.12; g.add(collar);
    const mask = solid(new THREE.BoxGeometry(0.34, 0.05, 0.05), gold); mask.position.set(0, 0.37, 0.27); g.add(mask);
    for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), new THREE.MeshBasicMaterial({ color: ONYX })); e.position.set(sx * 0.09, 0.37, 0.3); g.add(e); }
    g.position.set(x, 0.75, z); g.rotation.y = ry; scene.add(g);
  }

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.35, 0.4, 0.92));
  composer.addPass(new OutputPass());
  return { key, render: () => composer.render() };
}
