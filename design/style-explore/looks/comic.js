import * as THREE from 'three';
import { ROOM, H, PLAYER_COLORS, LAYOUT, CLUE, canvasTexture } from '../shared.js';

// Comic Pop: a comic-book panel come to life. Thick ink outlines,
// two-tone shading, halftone dots and bold primary colours.
export function buildComic({ scene }) {
  scene.background = new THREE.Color('#ffffff');
  const gradientMap = new THREE.DataTexture(new Uint8Array([150, 255]), 2, 1, THREE.RedFormat);
  gradientMap.minFilter = gradientMap.magFilter = THREE.NearestFilter; gradientMap.needsUpdate = true;
  const toon = (color, map) => new THREE.MeshToonMaterial({ color, map, gradientMap });
  const ink = new THREE.MeshBasicMaterial({ color: '#111111', side: THREE.BackSide });
  // Ink outline: a slightly bigger black copy rendered inside out
  const inked = (geo, mat, t = 0.03) => {
    const g = new THREE.Group();
    const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m);
    geo.computeBoundingBox(); const s = new THREE.Vector3(); geo.boundingBox.getSize(s);
    const hull = new THREE.Mesh(geo, ink); hull.scale.set((s.x + 2 * t) / s.x, (s.y + 2 * t) / s.y, (s.z + 2 * t) / s.z); g.add(hull);
    return g;
  };
  const place = (k, make) => { const { size, pos } = LAYOUT[k]; const o = make(size); o.position.set(...pos); scene.add(o); return o; };
  const halftone = (base, dot, spacing = 16, grow = true) => canvasTexture(256, 256, (c, w, h) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h); c.fillStyle = dot;
    for (let y = 0; y < h; y += spacing) for (let x = (y / spacing) % 2 ? spacing / 2 : 0; x < w; x += spacing) {
      const r = grow ? 1.5 + (y / h) * spacing * 0.32 : spacing * 0.28; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    }
  });

  scene.add(new THREE.AmbientLight('#ffffff', 1.2));
  const sun = new THREE.DirectionalLight('#ffffff', 2.4); sun.position.set(3, 6, 5); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); sun.shadow.bias = -0.0008; scene.add(sun);

  // Floor: comic panels separated by white gutters and ink lines
  const floorTex = canvasTexture(512, 512, (c, w, h) => {
    c.fillStyle = '#111'; c.fillRect(0, 0, w, h);
    const panels = [[0, 0, 300, 220, '#ffe066'], [300, 0, 212, 220, '#7fd1ff'], [0, 220, 180, 292, '#ff8fa3'], [180, 220, 332, 292, '#a0e7a0']];
    for (const [x, y, pw, ph, col] of panels) { c.fillStyle = '#fff'; c.fillRect(x + 4, y + 4, pw - 8, ph - 8); c.fillStyle = col; c.fillRect(x + 12, y + 12, pw - 24, ph - 24);
      c.fillStyle = 'rgba(0,0,0,0.12)'; for (let yy = y + 20; yy < y + ph - 12; yy += 14) for (let xx = x + 20; xx < x + pw - 12; xx += 14) { c.beginPath(); c.arc(xx, yy, 2.5, 0, Math.PI * 2); c.fill(); } }
  });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(2, 2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, ROOM * 2), toon('#ffffff', floorTex)); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const wall = (x, z, ry, tex) => {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, H), toon('#ffffff', tex)); w.receiveShadow = true;
    w.position.set(x, H / 2, z); w.rotation.y = ry; scene.add(w);
  };
  const backTex = halftone('#ffd93b', '#ff9f1c'); backTex.wrapS = backTex.wrapT = THREE.RepeatWrapping; backTex.repeat.set(4, 1.5);
  const sideTex = halftone('#5ad1ff', '#2f80ff'); sideTex.wrapS = sideTex.wrapT = THREE.RepeatWrapping; sideTex.repeat.set(4, 1.5);
  wall(0, -ROOM, 0, backTex); wall(-ROOM, 0, Math.PI / 2, sideTex); wall(ROOM, 0, -Math.PI / 2, sideTex); wall(0, ROOM, Math.PI, backTex);
  // Ink lines along every corner and seam
  const inkFlat = new THREE.MeshBasicMaterial({ color: '#111111' });
  for (const [x, z] of [[-ROOM, -ROOM], [ROOM, -ROOM], [-ROOM, ROOM], [ROOM, ROOM]]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.07, H, 0.07), inkFlat); e.position.set(x, H / 2, z); scene.add(e); }
  for (const [x, z, ry] of [[0, -ROOM, 0], [0, ROOM, 0], [-ROOM, 0, Math.PI / 2], [ROOM, 0, Math.PI / 2]]) for (const y of [0.02, H - 0.02]) { const e = new THREE.Mesh(new THREE.BoxGeometry(ROOM * 2, 0.07, 0.07), inkFlat); e.position.set(x, y, z); e.rotation.y = ry; scene.add(e); }

  place('door', (s) => inked(new THREE.BoxGeometry(...s), toon('#ff4d4d')));
  const knob = inked(new THREE.SphereGeometry(0.06, 16, 12), toon('#ffd93b'), 0.015); knob.position.set(0.45, 1.05, -ROOM + 0.16); scene.add(knob);
  place('keypad', (s) => inked(new THREE.BoxGeometry(...s), toon('#2f3cff'), 0.02));
  place('desk', (s) => inked(new THREE.BoxGeometry(...s), toon('#ff9f1c')));
  place('shelf', (s) => inked(new THREE.BoxGeometry(...s), toon('#ff9f1c'), 0.02));
  place('crate', (s) => inked(new THREE.BoxGeometry(...s), toon('#3ddc84')));
  place('crate2', (s) => inked(new THREE.BoxGeometry(...s), toon('#b06cff')));
  const key = place('key', (s) => inked(new THREE.BoxGeometry(...s), toon('#ffd93b'), 0.015));

  // A friendly starburst sign above the door
  const burst = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.7), new THREE.MeshBasicMaterial({ transparent: true, map: canvasTexture(512, 256, (c, w, h) => {
    const spikes = 14; c.beginPath();
    for (let i = 0; i <= spikes * 2; i++) { const a = (i / (spikes * 2)) * Math.PI * 2; const r = i % 2 ? 0.62 : 1; c.lineTo(w / 2 + Math.cos(a) * r * 240, h / 2 + Math.sin(a) * r * 118); }
    c.fillStyle = '#fff'; c.fill(); c.lineWidth = 8; c.strokeStyle = '#111'; c.stroke();
    c.font = '96px Bangers'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 10; c.strokeStyle = '#111'; c.strokeText('EXIT!', w / 2, h / 2 + 6); c.fillStyle = '#ff4d4d'; c.fillText('EXIT!', w / 2, h / 2 + 6);
  }) }));
  burst.position.set(0, 2.6, -ROOM + 0.03); scene.add(burst);

  // Clue: a comic panel with the code shouted in a speech bubble
  const paint = new THREE.Mesh(new THREE.PlaneGeometry(...LAYOUT.painting.size), new THREE.MeshBasicMaterial({ map: canvasTexture(512, 256, (c, w, h) => {
    c.fillStyle = '#111'; c.fillRect(0, 0, w, h); c.fillStyle = '#ff8fa3'; c.fillRect(10, 10, w - 20, h - 20);
    c.fillStyle = 'rgba(0,0,0,0.13)'; for (let y = 20; y < h; y += 12) for (let x = 20; x < w; x += 12) { c.beginPath(); c.arc(x, y, 2.5, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(w / 2, h / 2 - 10, 200, 90, 0, 0, Math.PI * 2); c.fill(); c.lineWidth = 6; c.strokeStyle = '#111'; c.stroke();
    c.beginPath(); c.moveTo(w / 2 - 40, h / 2 + 72); c.lineTo(w / 2 - 80, h - 18); c.lineTo(w / 2 + 10, h / 2 + 78); c.fill(); c.stroke();
    c.fillStyle = '#111'; c.font = '110px Bangers'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(CLUE, w / 2, h / 2 - 4);
  }) }));
  paint.position.set(...LAYOUT.painting.pos); paint.rotation.y = -Math.PI / 2; scene.add(paint);

  // Players: outlined capsules with big cartoon eyes
  for (const [i, [x, , z, ry]] of LAYOUT.players.entries()) {
    const g = inked(new THREE.CapsuleGeometry(0.3, 0.9, 8, 18), toon(PLAYER_COLORS[i]), 0.035);
    for (const s of [-1, 1]) {
      const eye = inked(new THREE.SphereGeometry(0.085, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffffff' }), 0.018); eye.scale.z = 0.6; eye.position.set(s * 0.1, 0.36, 0.27); g.add(eye);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), new THREE.MeshBasicMaterial({ color: '#111' })); pupil.position.set(s * 0.1 + 0.01, 0.35, 0.33); g.add(pupil);
    }
    g.position.set(x, 0.75, z); g.rotation.y = ry; scene.add(g);
  }
  return { key };
}
