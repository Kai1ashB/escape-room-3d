import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPixelatedPass } from 'three/examples/jsm/postprocessing/RenderPixelatedPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ROOM, H, PLAYER_COLORS, LAYOUT, pixelTexture, placeBox } from '../shared.js';

// Pixel Retrotech: a cheerful 8-bit computer lab. Chunky pixel textures,
// blocky players, everything rendered at quarter resolution with crisp edges.
export function buildPixel({ scene, camera, renderer }) {
  renderer.shadowMap.type = THREE.BasicShadowMap;
  scene.background = new THREE.Color('#1b1e34');
  const mat = (opts) => new THREE.MeshLambertMaterial({ flatShading: true, ...opts });
  const solid = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; return o; };
  const px = (w, h, rows, palette) => pixelTexture(w, h, (c) => {
    rows.forEach((row, y) => [...row].forEach((ch, x) => { c.fillStyle = palette[ch]; c.fillRect(x, y, 1, 1); }));
  });
  const tile = (tex, rx, ry) => { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(rx, ry); return tex; };

  scene.add(new THREE.HemisphereLight('#e9e6ff', '#3b3f72', 1.7));
  const sun = new THREE.DirectionalLight('#fff4d6', 2.0); sun.position.set(3, 7, 4); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); sun.shadow.bias = -0.002; scene.add(sun);

  // Floor: two-tone checker tiles with a highlight pixel on each tile
  const floorTex = tile(px(8, 8, [
    'aaaabbbb', 'acaabbbb', 'aaaabbbb', 'aaaabbbb', 'bbbbaaaa', 'bbbbacaa', 'bbbbaaaa', 'bbbbaaaa',
  ], { a: '#36456e', b: '#2c3859', c: '#4d5f91' }), 8, 8);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, ROOM * 2), mat({ map: floorTex })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  // Walls: periwinkle panels with seams, a yellow trim stripe near the floor
  const wallTex = tile(px(16, 16, [
    'dddddddddddddddd', 'abbbbbbbabbbbbbb', 'abbbbbbbabbbbbbb', 'abbbbbbbabbbbbbb', 'abbbbbbbabbbbbbb', 'abbbbbbbabbbbbbb', 'abbbbbbbabbbbbbb', 'aaaaaaaaaaaaaaaa',
    'bbbbabbbbbbbabbb', 'bbbbabbbbbbbabbb', 'bbbbabbbbbbbabbb', 'bbbbabbbbbbbabbb', 'bbbbabbbbbbbabbb', 'bbbbabbbbbbbabbb', 'bbbbabbbbbbbabbb', 'aaaaaaaaaaaaaaaa',
  ], { a: '#5560c4', b: '#6c7ae0', d: '#8390f0' }), 8, 3);
  const wallMat = mat({ map: wallTex });
  const trimMat = mat({ color: '#ffd23f' });
  const wall = (x, z, ry) => {
    const g = new THREE.Group();
    const w = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, H), wallMat); w.receiveShadow = true; g.add(w);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(ROOM * 2, 0.16, 0.06), trimMat); trim.position.set(0, -H / 2 + 0.25, 0.03); g.add(trim);
    g.position.set(x, H / 2, z); g.rotation.y = ry; scene.add(g);
  };
  wall(0, -ROOM, 0); wall(-ROOM, 0, Math.PI / 2); wall(ROOM, 0, -Math.PI / 2); wall(0, ROOM, Math.PI);

  // Door with pixel panels and a knob pixel
  const doorTex = px(12, 22, [
    'aaaaaaaaaaaa', 'abbbbbbbbbba', 'abccccccccba', 'abcbbbbbbcba', 'abcbbbbbbcba', 'abcbbbbbbcba', 'abcbbbbbbcba', 'abccccccccba', 'abbbbbbbbbba', 'abbbbbbbbbba',
    'abbbbbbbbyba', 'abbbbbbbbbba', 'abccccccccba', 'abcbbbbbbcba', 'abcbbbbbbcba', 'abcbbbbbbcba', 'abcbbbbbbcba', 'abcbbbbbbcba', 'abccccccccba', 'abbbbbbbbbba', 'abbbbbbbbbba', 'aaaaaaaaaaaa',
  ], { a: '#c94a4a', b: '#ff6b6b', c: '#e85a5a', y: '#ffd23f' });
  placeBox(scene, 'door', (s) => solid(new THREE.BoxGeometry(...s), [mat({ color: '#c94a4a' }), mat({ color: '#c94a4a' }), mat({ color: '#c94a4a' }), mat({ color: '#c94a4a' }), mat({ map: doorTex }), mat({ color: '#c94a4a' })]));

  const keypadTex = px(6, 8, ['aaaaaa', 'agggga', 'aaaaaa', 'abybya', 'aybyba', 'abybya', 'aybyba', 'aaaaaa'], { a: '#2b2d42', g: '#2ec4b6', b: '#8d99ae', y: '#ffd23f' });
  placeBox(scene, 'keypad', (s) => solid(new THREE.BoxGeometry(...s), [mat({ color: '#2b2d42' }), mat({ color: '#2b2d42' }), mat({ color: '#2b2d42' }), mat({ color: '#2b2d42' }), mat({ map: keypadTex }), mat({ color: '#2b2d42' })]));

  const woodTex = tile(px(8, 8, ['aaaaaaaa', 'abaaaaab', 'aaaaaaaa', 'bbbbbbbb', 'aaaaaaaa', 'aaabaaaa', 'aaaaaaaa', 'bbbbbbbb'], { a: '#c97b49', b: '#a35f35' }), 2, 1);
  placeBox(scene, 'desk', (s) => solid(new THREE.BoxGeometry(...s), mat({ map: woodTex })));
  placeBox(scene, 'shelf', (s) => solid(new THREE.BoxGeometry(...s), mat({ map: woodTex })));
  const crateTex = px(8, 8, ['aaaaaaaa', 'abbbbbba', 'acbbbbca', 'abcbbcba', 'abbccbba', 'abcbbcba', 'acbbbbca', 'aaaaaaaa'], { a: '#b5763a', b: '#e0a458', c: '#c98a48' });
  placeBox(scene, 'crate', (s) => solid(new THREE.BoxGeometry(...s), mat({ map: crateTex })));
  placeBox(scene, 'crate2', (s) => solid(new THREE.BoxGeometry(...s), mat({ map: crateTex })));
  const key = placeBox(scene, 'key', (s) => solid(new THREE.BoxGeometry(...s), mat({ color: '#ffd23f', emissive: '#5a4300' })));

  // Retro computer on the desk
  const pc = new THREE.Group();
  pc.add(solid(new THREE.BoxGeometry(0.6, 0.45, 0.45), mat({ color: '#e8dcc4' })));
  const screenTex = px(16, 12, [
    'aaaaaaaaaaaaaaaa', 'abbbbbbbbbbbbbba', 'abccbcbbbbbbbbba', 'abcbcbcbbbbbbbba', 'abccbcbbbbbbbbba', 'abbbbbbbbbbbbbba',
    'abbbbbbbbbbbbbba', 'abcbbbbbbbbbbbba', 'abbcbbbbbbbbbbba', 'abcbbccccbbbbbba', 'abbbbbbbbbbbbbba', 'aaaaaaaaaaaaaaaa',
  ], { a: '#e8dcc4', b: '#123a3a', c: '#5cf2d6' });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.36), new THREE.MeshBasicMaterial({ map: screenTex })); screen.position.set(0, 0.02, 0.226); pc.add(screen);
  const kb = solid(new THREE.BoxGeometry(0.55, 0.05, 0.2), mat({ color: '#d4c6aa' })); kb.position.set(0, -0.2, 0.38); pc.add(kb);
  pc.position.set(-2.8, 1.03, 1.4); pc.rotation.y = 0.5; scene.add(pc);

  // Arcade-style cabinet in the corner, showing a pixel heart
  const cab = new THREE.Group();
  cab.add(solid(new THREE.BoxGeometry(0.7, 1.7, 0.6), mat({ color: '#7b5cff' })));
  const heartTex = px(9, 8, ['aaaaaaaaa', 'accaaacca', 'ccccacccc', 'ccccccccc', 'accccccca', 'aacccccaa', 'aaacccaaa', 'aaaacaaaa'], { a: '#1b1e34', c: '#ff6b9a' });
  const cabScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.42), new THREE.MeshBasicMaterial({ map: heartTex })); cabScreen.position.set(0, 0.35, 0.301); cab.add(cabScreen);
  const marquee = solid(new THREE.BoxGeometry(0.7, 0.2, 0.2), mat({ color: '#ffd23f', emissive: '#4a3a00' })); marquee.position.set(0, 0.8, 0.25); cab.add(marquee);
  cab.position.set(-3.4, 0.85, -3.3); cab.rotation.y = 0.35; scene.add(cab);

  // Clue painting: the code in pixel font inside a framed screen
  const paint = new THREE.Mesh(new THREE.PlaneGeometry(...LAYOUT.painting.size), new THREE.MeshBasicMaterial({ map: pixelTexture(96, 48, (c, w, h) => {
    c.fillStyle = '#ffd23f'; c.fillRect(0, 0, w, h); c.fillStyle = '#2b2d42'; c.fillRect(3, 3, w - 6, h - 6);
    c.fillStyle = '#5cf2d6'; c.font = '16px "Press Start 2P"'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillText('4721', w / 2, h / 2 + 1);
  }) }));
  paint.position.set(...LAYOUT.painting.pos); paint.rotation.y = -Math.PI / 2; scene.add(paint);

  // Blocky players: box body, box head with a pixel face
  const faceTex = px(8, 8, ['........', '........', '.aa..aa.', '.ab..ab.', '........', '..c..c..', '...cc...', '........'], { '.': 'rgba(0,0,0,0)', a: '#ffffff', b: '#1b1e34', c: '#1b1e34' });
  for (const [i, [x, , z, ry]] of LAYOUT.players.entries()) {
    const col = new THREE.Color(PLAYER_COLORS[i]);
    const g = new THREE.Group();
    const body = solid(new THREE.BoxGeometry(0.5, 0.8, 0.34), mat({ color: col })); body.position.y = 0.6; g.add(body);
    const head = solid(new THREE.BoxGeometry(0.46, 0.42, 0.42), mat({ color: col.clone().lerp(new THREE.Color('#ffffff'), 0.25) })); head.position.y = 1.25; g.add(head);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.4), new THREE.MeshBasicMaterial({ map: faceTex, transparent: true })); face.position.set(0, 1.25, 0.211); g.add(face);
    for (const s of [-1, 1]) { const leg = solid(new THREE.BoxGeometry(0.18, 0.22, 0.2), mat({ color: '#2b2d42' })); leg.position.set(s * 0.12, 0.11, 0); g.add(leg); }
    g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  }

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPixelatedPass(4, scene, camera, { normalEdgeStrength: 0.35, depthEdgeStrength: 0.5 }));
  composer.addPass(new OutputPass());
  return { key, render: () => composer.render() };
}
