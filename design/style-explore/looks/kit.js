import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ROOM, H, LAYOUT, CLUE, canvasTexture } from '../shared.js';

// What the newer looks have in common: the plain room, the shared props' places, the players
// and the glow. Each look brings its own materials and set pieces.
export function kit({ scene, camera, renderer }, { exposure = 1, env = 0.35, flat = false } = {}) {
  if (!flat) {
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = exposure;
    scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = env;
  }
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
  const lit = (color, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: k <= 1 });
  const add = (geo, m, pos = [0, 0, 0], parent = scene) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = !m.isMeshBasicMaterial; o.position.set(...pos); parent.add(o); return o; };
  const box = (size, m, pos, parent) => add(new THREE.BoxGeometry(...size), m, pos, parent);
  const cyl = (r1, r2, h, m, pos, parent, n = 20) => add(new THREE.CylinderGeometry(r1, r2, h, n), m, pos, parent);
  const ball = (r, m, pos, parent) => add(new THREE.SphereGeometry(r, 20, 14), m, pos, parent);
  // a bottle, flask or jar turned from its outline
  const turned = (pts, m, pos, parent) => add(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 24), m, pos, parent);
  const tex = (w, h, draw, rx = 1, ry = 1) => { const t = canvasTexture(w, h, draw); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };
  const lamp = (color, power, pos, reach = 6) => { const l = new THREE.PointLight(color, power, reach, 1.6); l.position.set(...pos); scene.add(l); return l; };
  const sun = (color, power, pos) => { const l = new THREE.DirectionalLight(color, power); l.position.set(...pos); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); Object.assign(l.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 }); l.shadow.bias = -0.0005; l.shadow.normalBias = 0.02; scene.add(l); return l; };
  const plane = (w, h, m, pos, ry = 0, parent) => { const o = add(new THREE.PlaneGeometry(w, h), m, pos, parent); o.rotation.y = ry; return o; };
  const floor = (m) => { const o = add(new THREE.PlaneGeometry(ROOM * 2, ROOM * 2), m); o.rotation.x = -Math.PI / 2; return o; };
  const ceiling = (m) => { const o = add(new THREE.PlaneGeometry(ROOM * 2, ROOM * 2), m, [0, H, 0]); o.rotation.x = Math.PI / 2; o.castShadow = false; return o; };
  // back, right, front, left
  const WALLS = { back: [0, -ROOM, 0], right: [ROOM, 0, -Math.PI / 2], front: [0, ROOM, Math.PI], left: [-ROOM, 0, Math.PI / 2] };
  const wall = (side, m) => { const [x, z, ry] = WALLS[side]; const o = plane(ROOM * 2, H, m, [x, H / 2, z], ry); o.castShadow = false; return o; };
  // a strip along a wall: skirting, cornice, picture rail
  const trim = (side, y, h, d, m) => { const [x, z, ry] = WALLS[side]; const o = box([ROOM * 2, h, d], m, [x, y, z]); o.rotation.y = ry; o.translateZ(d / 2); return o; };
  const place = (k, m, geo) => { const { size, pos } = LAYOUT[k]; return add(geo?.(size) ?? new THREE.BoxGeometry(...size), m, pos); };
  const clue = (frameMat, draw, { basic = true } = {}) => {
    const map = canvasTexture(512, 256, draw);
    box([0.04, 0.72, 1.32], frameMat, [ROOM - 0.02, 1.7, -1]);
    return plane(1.2, 0.6, basic ? new THREE.MeshBasicMaterial({ map }) : std('#ffffff', { map }), [ROOM - 0.045, 1.7, -1], -Math.PI / 2);
  };
  // the three players: one capsule each, dressed by the look
  const players = (mats, dress) => LAYOUT.players.map(([x, , z, ry], i) => {
    const g = new THREE.Group(); add(new THREE.CapsuleGeometry(0.3, 0.9, 6, 24), mats[i], [0, 0, 0], g); dress?.(g, i);
    g.position.set(x, 0.75, z); g.rotation.y = ry; scene.add(g); return g;
  });
  const eyes = (g, m, { y = 0.36, r = 0.035, gap = 0.1, z = 0.285 } = {}) => { for (const s of [-1, 1]) ball(r, m, [s * gap, y, z], g); };
  const glow = (strength, radius, threshold) => {
    const c = new EffectComposer(renderer); c.addPass(new RenderPass(scene, camera));
    c.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), strength, radius, threshold)); c.addPass(new OutputPass());
    return () => c.render();
  };
  const text = (c, str, x, y, font, color, align = 'center') => { c.font = font; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(str, x, y); };
  return { std, lit, add, box, cyl, ball, turned, tex, lamp, sun, plane, floor, ceiling, wall, trim, place, clue, players, eyes, glow, text, CLUE };
}
