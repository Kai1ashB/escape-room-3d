// The 3D room, in the game's Sunset Lo-fi look: a cosy room at golden hour with a big
// sunset window, string lights, a neon sign (the keypad clue), a record player and cushions.
// Rendered with a soft bloom so the lights glow. The puzzle objects (door, keypad, key) and
// the solid desk are the same as before.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export const ROOM = 4; // half-size of the room in metres
export const ROOM_HEIGHT = 3; // floor to ceiling
const H = ROOM_HEIGHT;

export const KEYPAD_COLORS = { locked: '#3b2a5c', solved: '#7cf2d6' };

const soft = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...opts });
const glow = (color, boost = 3) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(boost), toneMapped: false });

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const redraw = () => { draw(c.getContext('2d'), w, h); tex.needsUpdate = true; };
  redraw();
  tex.userData.redraw = redraw;
  return tex;
}
function solid(geo, material, pos, rot) {
  const m = new THREE.Mesh(geo, material);
  m.castShadow = m.receiveShadow = true;
  if (pos) m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  return m;
}

// Graphics quality. The goal is never to drop below 60 frames a second; screens faster than
// 60 Hz (120, 144, ...) get every frame they can show, since the game draws once per screen
// refresh. In 'auto' mode, while more than one frame in ten takes longer than 1/55 s, the
// quality steps down (bloom off, lower resolution, then shadows drawn once a second instead
// of every frame); after a while at a lower level it tries the level above again, and steps
// back down if that's too slow, waiting longer before the next try. One-off hitches (loading a model, compiling a shader)
// are ignored. 'high' keeps full quality, 'low' keeps the cheapest.
export const GRAPHICS_MODES = ['auto', 'high', 'low'];
const SLOW = 1 / 55; // a frame slower than this would show as under 60 fps
const HITCH = 0.1; // frames slower than this are one-off hitches, not counted

function adaptiveQuality({ renderer, scene, camera, composer, sun, maxRatio }) {
  const LEVELS = [
    { bloom: true, ratio: maxRatio, shadows: true },
    { bloom: false, ratio: maxRatio, shadows: true },
    { bloom: false, ratio: Math.min(maxRatio, 1.5), shadows: true },
    { bloom: false, ratio: Math.min(maxRatio, 1), shadows: true },
    { bloom: false, ratio: Math.min(maxRatio, 1), shadows: 'static' },
    { bloom: false, ratio: Math.min(maxRatio, 0.75), shadows: 'static' },
  ].filter((l, i, all) => i === 0 || JSON.stringify(l) !== JSON.stringify(all[i - 1]));
  const LOW = LEVELS.length - 1;
  let mode = GRAPHICS_MODES.includes(localStorage.getItem('graphics.mode')) ? localStorage.getItem('graphics.mode') : 'auto';
  let level = mode === 'low' ? LOW : 0;
  let last = 0, frames = 0, slow = 0, hitches = 0, span = 0; // the current judging window
  let fps = 60, fpsFrames = 0, fpsTime = 0; // shown in the FPS counter
  let probing = false, retryIn = 15, wait = 0; // trying a higher level, and when to next
  let shadowAge = 0; // seconds since static shadows were last drawn
  apply(level, 0);

  function apply(next) {
    level = next;
    const now = LEVELS[level];
    renderer.setPixelRatio(now.ratio);
    composer.setPixelRatio(now.ratio);
    // Static shadows: the shadow map is drawn about once a second (without the players, who
    // move) instead of every frame. Turning shadows fully off would make the browser rebuild
    // every material, a visible freeze; this needs no rebuild.
    renderer.shadowMap.autoUpdate = now.shadows === true;
    if (now.shadows !== true) shadowAge = Infinity;
    frames = slow = hitches = span = 0;
  }
  function judge(dt) {
    span += Math.min(dt, 0.5);
    if (dt > HITCH) hitches++; // one is a hitch; several in a window means it's just slow
    else { frames++; if (dt > SLOW) slow++; }
    if (span < (probing ? 3 : 2)) return;
    const tooSlow = hitches >= 3 || (frames > 0 && slow / frames > 0.1);
    if (tooSlow && level < LOW) {
      if (probing) retryIn = Math.min(retryIn * 2, 240); // that level was too much: wait longer
      probing = false; wait = 0;
      apply(level + 1, level);
    } else {
      if (probing) { probing = false; retryIn = 15; }
      frames = slow = hitches = span = 0;
    }
  }
  return {
    get level() { return level; },
    get levels() { return LEVELS.length; },
    get fps() { return fps; },
    get mode() { return mode; },
    setMode(next) {
      if (!GRAPHICS_MODES.includes(next)) return;
      mode = next;
      try { localStorage.setItem('graphics.mode', mode); } catch {}
      apply(mode === 'low' ? LOW : 0, level);
      probing = false; retryIn = 15; wait = 0;
    },
    render() {
      const t = performance.now() / 1000;
      const dt = last ? t - last : 1 / 60;
      last = t;
      fpsFrames++; fpsTime += dt;
      if (fpsTime >= 0.5) { fps = fpsFrames / fpsTime; fpsFrames = 0; fpsTime = 0; }
      if (document.hidden) { frames = slow = hitches = span = 0; } // background tabs are throttled
      else if (mode === 'auto') {
        judge(dt);
        // after a while at a lower level, see if the one above is fast enough now
        if (level > 0 && !probing && (wait += Math.min(dt, 0.5)) > retryIn) { probing = true; wait = 0; apply(level - 1, level); }
      }
      let movers = null;
      if (LEVELS[level].shadows === 'static' && (shadowAge += dt) > 1) {
        shadowAge = 0;
        movers = [];
        scene.traverse((o) => { if (o.name.startsWith('character:')) o.traverse((m) => { if (m.castShadow) { m.castShadow = false; movers.push(m); } }); });
        renderer.shadowMap.needsUpdate = true;
      }
      if (LEVELS[level].bloom) composer.render();
      else renderer.render(scene, camera);
      if (movers) for (const m of movers) m.castShadow = true;
    },
  };
}

export function buildScene(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(innerWidth, innerHeight);
  const maxRatio = Math.min(devicePixelRatio, 2);
  renderer.setPixelRatio(maxRatio);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#3b2a5c');
  const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 100);
  camera.position.set(0, 1.6, 3);

  // Soft bloom makes the string lights, the neon sign and the sunset glow
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.55, 0.5, 0.9);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());


  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    composer.setSize(innerWidth, innerHeight);
    bloom.setSize(innerWidth / 2, innerHeight / 2);
  });

  // ---------- Light: golden hour through the window, a warm lamp inside ----------
  scene.add(new THREE.HemisphereLight('#d9c9ff', '#ffb08f', 1.9));
  const sun = new THREE.DirectionalLight('#ffb070', 3.2);
  sun.position.set(-7, 2.6, 1.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 });
  sun.shadow.radius = 4;
  sun.shadow.bias = -0.0006;
  scene.add(sun);
  const quality = adaptiveQuality({ renderer, scene, camera, composer, sun, maxRatio });
  const lamp = new THREE.PointLight('#ffcf8a', 9, 9);
  lamp.position.set(1.5, 2.6, 1.5);
  scene.add(lamp);

  // ---------- Floor, ceiling, walls ----------
  const floorTex = canvasTexture(256, 256, (c, w, h) => {
    c.fillStyle = '#c98f74'; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(80,40,60,0.25)'; for (let i = 0; i < 8; i++) c.fillRect(0, i * 32, w, 2);
    for (let i = 0; i < 4000; i++) { c.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '60,30,40'},0.05)`; c.fillRect(Math.random() * w, Math.random() * h, 2, 1); }
  });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(2, 2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, ROOM * 2), soft('#ffffff', { map: floorTex }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, ROOM * 2), soft('#8f7bb8'));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  scene.add(ceiling);
  const rug = solid(new THREE.CylinderGeometry(1.4, 1.4, 0.03, 10), soft('#ffb3a7', { flatShading: true }), [0.2, 0.015, -0.6]);
  scene.add(rug);

  const wallMat = soft('#a58fd1');
  const wall = (x, z, rotY) => {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, H), wallMat);
    w.position.set(x, H / 2, z);
    w.rotation.y = rotY;
    w.receiveShadow = true;
    scene.add(w);
  };
  wall(0, -ROOM, 0);
  wall(0, ROOM, Math.PI);
  wall(ROOM, 0, -Math.PI / 2);

  // The left wall is mostly window: a sunset over a friendly little city
  const sunset = canvasTexture(1024, 384, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#5b3f9e'); g.addColorStop(0.45, '#ff7eb6'); g.addColorStop(0.75, '#ffb067'); g.addColorStop(1, '#ffd98a');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff1b8'; c.beginPath(); c.arc(w * 0.55, h * 0.72, 120, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffb067'; for (let i = 0; i < 5; i++) c.fillRect(0, h * 0.68 + i * 18, w, 4 + i * 2);
    c.fillStyle = 'rgba(255,255,255,0.55)';
    for (const [x, y, r] of [[160, 90, 40], [210, 80, 50], [260, 95, 36], [760, 60, 34], [800, 54, 42]]) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
    let x = 0, seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    while (x < w) {
      const bw = 40 + rnd() * 60, bh = 50 + rnd() * 110;
      c.fillStyle = '#4a2f6e'; c.fillRect(x, h - bh, bw, bh);
      c.fillStyle = '#ffd98a';
      for (let wy = h - bh + 12; wy < h - 10; wy += 20) for (let wx = x + 8; wx < x + bw - 8; wx += 16) if (rnd() < 0.4) c.fillRect(wx, wy, 6, 8);
      x += bw + 4;
    }
  });
  const windowWall = new THREE.Group();
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2 - 1, H - 0.9), new THREE.MeshBasicMaterial({ map: sunset, toneMapped: false }));
  pane.position.y = 0.15;
  windowWall.add(pane);
  const frame = soft('#f6e6ff');
  for (const [w, h, x, y] of [[ROOM * 2, 0.45, 0, -H / 2 + 0.225], [ROOM * 2, 0.45, 0, H / 2 - 0.225], [0.5, H, -ROOM + 0.25, 0], [0.5, H, ROOM - 0.25, 0], [0.06, H - 0.9, -1.2, 0.15], [0.06, H - 0.9, 1.2, 0.15]]) {
    windowWall.add(solid(new THREE.BoxGeometry(w, h, 0.12), frame, [x, y, 0]));
  }
  windowWall.position.set(-ROOM, H / 2, 0);
  windowWall.rotation.y = Math.PI / 2;
  scene.add(windowWall);

  // String lights along the back and right walls
  const bulb = glow('#ffd27a', 4);
  const wire = new THREE.LineBasicMaterial({ color: '#3b2a5c' });
  const string = (a, b) => {
    const pts = [];
    for (let i = 0; i <= 40; i++) { const t = i / 40; const p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI * 3) ** 2 * 0.18; pts.push(p); }
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wire));
    for (let i = 2; i < 40; i += 3) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), bulb); s.position.copy(pts[i]); s.position.y -= 0.04; scene.add(s); }
  };
  string(new THREE.Vector3(-ROOM + 0.3, H - 0.1, -ROOM + 0.05), new THREE.Vector3(ROOM - 0.05, H - 0.1, -ROOM + 0.05));
  string(new THREE.Vector3(ROOM - 0.05, H - 0.1, -ROOM + 0.05), new THREE.Vector3(ROOM - 0.05, H - 0.1, ROOM - 0.3));

  // ---------- Puzzle objects ----------
  const door = solid(new THREE.BoxGeometry(1.2, 2.2, 0.1), soft('#ff8c6b'), [0, 1.1, -ROOM + 0.05]);
  door.userData = { action: 'open-door', label: 'Door' };
  scene.add(door);
  const knob = solid(new THREE.SphereGeometry(0.06, 12, 8), soft('#ffe08a'), [0.45, 1.05, 0.08]);
  door.add(knob);

  const keypad = solid(new THREE.BoxGeometry(0.3, 0.4, 0.05), soft(KEYPAD_COLORS.locked, { roughness: 0.6 }), [1.0, 1.3, -ROOM + 0.05]);
  keypad.userData = { action: 'use-keypad', label: 'Keypad' };
  scene.add(keypad);
  const keypadScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.06), glow('#7cf2d6', 2));
  keypadScreen.position.set(0, 0.12, 0.027);
  keypad.add(keypadScreen);

  const desk = solid(new THREE.BoxGeometry(1.6, 0.8, 0.8), soft('#f2a07b', { flatShading: true }), [-2.5, 0.4, 1.5]);
  desk.userData.collider = true; // solid: block, stand on top (see movement.js)
  scene.add(desk);

  const key = solid(new THREE.BoxGeometry(0.2, 0.05, 0.08), soft('#ffe08a', { emissive: '#ffb347', emissiveIntensity: 0.6, roughness: 0.4 }), [-2.5, 0.83, 1.5]);
  key.userData = { action: 'pickup-key', label: 'Key' };
  scene.add(key);

  // The clue: a neon sign with the keypad code
  const neonTex = canvasTexture(512, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.font = '120px Righteous, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 10; c.strokeStyle = '#ff7eb6'; c.strokeText('4 7 2 1', w / 2, h / 2);
    c.fillStyle = '#ffe1f0'; c.fillText('4 7 2 1', w / 2, h / 2);
    c.lineWidth = 6; c.strokeStyle = '#7cf2d6'; c.beginPath(); c.roundRect(14, 14, w - 28, h - 28, 40); c.stroke();
  });
  document.fonts?.load('120px Righteous').then(() => neonTex.userData.redraw()).catch(() => {});
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.7), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, color: new THREE.Color(2.2, 2.2, 2.2), map: neonTex }));
  neon.position.set(ROOM - 0.02, 1.75, -1);
  neon.rotation.y = -Math.PI / 2;
  scene.add(neon);

  // ---------- Cosy things ----------
  const player = new THREE.Group();
  player.add(solid(new THREE.BoxGeometry(0.5, 0.1, 0.4), soft('#f6e6ff')));
  player.add(solid(new THREE.CylinderGeometry(0.17, 0.17, 0.015, 24), soft('#2b1f40', { roughness: 0.4 }), [0, 0.06, 0]));
  player.add(solid(new THREE.CylinderGeometry(0.05, 0.05, 0.017, 16), soft('#ff7eb6'), [0, 0.062, 0]));
  player.position.set(-2.05, 0.85, 1.35);
  scene.add(player);
  const deskLamp = new THREE.Group();
  deskLamp.add(solid(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 6), soft('#3b2a5c')));
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.2, 10, 1, true), glow('#ffcf8a', 1.6));
  shade.position.y = 0.25;
  deskLamp.add(shade);
  deskLamp.position.set(-3.0, 1.0, 1.75);
  scene.add(deskLamp);
  for (const [x, z, col] of [[1.2, 0.9, '#ff7eb6'], [1.8, 0.4, '#7cd6c0']]) {
    const cushion = solid(new THREE.SphereGeometry(0.4, 8, 6), soft(col, { flatShading: true }), [x, 0.15, z]);
    cushion.scale.y = 0.4;
    scene.add(cushion);
  }
  scene.add(solid(new THREE.CylinderGeometry(0.2, 0.16, 0.35, 8), soft('#f6e6ff', { flatShading: true }), [3.4, 0.175, -3.4]));
  for (let i = 0; i < 6; i++) scene.add(solid(new THREE.ConeGeometry(0.1, 0.7, 4), soft('#4fb38a', { flatShading: true }), [3.4 + Math.sin(i) * 0.12, 0.65, -3.4 + Math.cos(i) * 0.12], [Math.sin(i) * 0.5, i, Math.cos(i) * 0.5]));
  // Two stacked crates: solid, so they can be climbed (a jump onto the big one, then the small one)
  for (const [size, col, pos] of [[0.7, '#7cd6c0', [2.6, 0.35, -2.2]], [0.5, '#ffd27a', [2.75, 0.95, -2.3]]]) {
    const crate = solid(new THREE.BoxGeometry(size, size, size), soft(col, { flatShading: true }), pos);
    crate.userData.collider = true;
    scene.add(crate);
  }

  // Get the materials ready for drawing without bloom too (the bloom pass draws them another
  // way), so the first switch to a lower quality doesn't freeze while they're prepared
  renderer.compileAsync?.(scene, camera).catch(() => {});

  return {
    renderer, scene, camera, door, keypad, key,
    interactables: [door, keypad, key],
    render: () => quality.render(),
    quality,
  };
}
