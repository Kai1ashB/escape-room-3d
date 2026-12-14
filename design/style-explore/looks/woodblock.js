import * as THREE from 'three';
import { ROOM, H, LAYOUT, CLUE, canvasTexture } from '../shared.js';

// Woodblock: the room as a woodblock print. A handful of flat inks (indigo, vermilion, ochre,
// sage) on cream washi paper, sumi-black keylines, carved wood grain and wave patterns.
// Exact flat colours: no tone mapping, no glow; the paper grain is an overlay in looks.css.
const INK = { paper: '#efe6d2', indigo: '#2c4a6e', pale: '#8fa8bf', red: '#c8402a', ochre: '#c99a3e', sage: '#8ea37a', sumi: '#23201c', wood: '#a8794a' };
export const WOODBLOCK_PLAYERS = [INK.red, INK.indigo, INK.sage];

export function buildWoodblock({ scene, renderer }) {
  renderer.toneMapping = THREE.NoToneMapping;
  scene.background = new THREE.Color(INK.paper);
  // Two flat tones per ink: lit and in shadow, like two passes of the same block
  const steps = new THREE.DataTexture(new Uint8Array([170, 255]), 2, 1, THREE.RedFormat);
  steps.minFilter = steps.magFilter = THREE.NearestFilter; steps.needsUpdate = true;
  const flat = (color, map) => new THREE.MeshToonMaterial({ color, map, gradientMap: steps });
  const sumi = new THREE.MeshBasicMaterial({ color: INK.sumi, side: THREE.BackSide });
  // A keyline: a slightly larger sumi-black copy turned inside out
  const keyline = (geo, mat, t = 0.025) => {
    const g = new THREE.Group();
    const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m);
    geo.computeBoundingBox(); const s = new THREE.Vector3(); geo.boundingBox.getSize(s);
    const hull = new THREE.Mesh(geo, sumi); hull.scale.set((s.x + 2 * t) / s.x, (s.y + 2 * t) / s.y, (s.z + 2 * t) / s.z); g.add(hull);
    return g;
  };
  const place = (k, make) => { const { size, pos } = LAYOUT[k]; const o = make(size); o.position.set(...pos); scene.add(o); return o; };
  const grain = (base, line, rep = [1, 1]) => {
    const t = canvasTexture(256, 256, (c, w, h) => {
      c.fillStyle = base; c.fillRect(0, 0, w, h); c.strokeStyle = line; c.lineWidth = 2;
      for (let y = 6; y < h; y += 11) { c.beginPath(); for (let x = 0; x <= w; x += 16) c.lineTo(x, y + Math.sin(x / 40 + y) * 3); c.stroke(); }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t;
  };

  scene.add(new THREE.AmbientLight('#ffffff', 1.6));
  const sun = new THREE.DirectionalLight('#ffffff', 2.2); sun.position.set(4, 7, 3); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); sun.shadow.bias = -0.001; scene.add(sun);

  // Floor: pale boards, carved grain
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, ROOM * 2), flat('#ffffff', grain('#d9c39a', '#b89668', [3, 3])));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  // Back wall: seigaiha waves in indigo, a vermilion sun; side walls: lattice screens on paper
  const waves = canvasTexture(1024, 384, (c, w, h) => {
    c.fillStyle = INK.paper; c.fillRect(0, 0, w, h);
    const r = 40;
    for (let row = Math.ceil(h / (r * 0.5)) + 1; row >= 0; row--) for (let col = -1; col < w / (r * 2) + 1; col++) {
      const x = col * r * 2 + (row % 2) * r, y = row * r * 0.5 + h * 0.35;
      for (let k = 4; k >= 1; k--) { c.beginPath(); c.arc(x, y, (r * k) / 4, Math.PI, 0); c.fillStyle = k % 2 ? INK.indigo : INK.paper; c.fill(); }
    }
    c.fillStyle = INK.red; c.beginPath(); c.arc(w * 0.78, h * 0.2, 46, 0, Math.PI * 2); c.fill();
    c.strokeStyle = INK.sumi; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6);
  });
  const lattice = canvasTexture(512, 256, (c, w, h) => {
    c.fillStyle = '#f5eedd'; c.fillRect(0, 0, w, h); c.strokeStyle = INK.wood; c.lineWidth = 7;
    for (let x = 0; x <= w; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    for (let y = 0; y <= h; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    c.strokeStyle = INK.sumi; c.lineWidth = 4; c.strokeRect(2, 2, w - 4, h - 4);
  });
  lattice.wrapS = THREE.RepeatWrapping; lattice.repeat.set(2, 1);
  const wall = (x, z, ry, tex) => { const w = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, H), flat('#ffffff', tex)); w.receiveShadow = true; w.position.set(x, H / 2, z); w.rotation.y = ry; scene.add(w); };
  wall(0, -ROOM, 0, waves); wall(-ROOM, 0, Math.PI / 2, lattice); wall(ROOM, 0, -Math.PI / 2, lattice); wall(0, ROOM, Math.PI, lattice);
  // Beams along the top of the walls
  const beamMat = flat(INK.wood, grain(INK.wood, '#7f5a36'));
  for (const [x, z, ry] of [[0, -ROOM + 0.1, 0], [0, ROOM - 0.1, 0], [-ROOM + 0.1, 0, Math.PI / 2], [ROOM - 0.1, 0, Math.PI / 2]]) {
    const b = keyline(new THREE.BoxGeometry(ROOM * 2, 0.18, 0.18), beamMat, 0.02); b.position.set(x, H - 0.09, z); b.rotation.y = ry; scene.add(b);
  }

  place('door', (s) => keyline(new THREE.BoxGeometry(...s), flat(INK.red)));
  place('keypad', (s) => keyline(new THREE.BoxGeometry(...s), flat(INK.ochre), 0.015));
  place('desk', (s) => keyline(new THREE.BoxGeometry(...s), flat('#ffffff', grain(INK.wood, '#7f5a36'))));
  place('shelf', (s) => keyline(new THREE.BoxGeometry(...s), flat(INK.wood), 0.015));
  place('crate', (s) => keyline(new THREE.BoxGeometry(...s), flat(INK.indigo)));
  place('crate2', (s) => keyline(new THREE.BoxGeometry(...s), flat(INK.ochre)));
  const key = place('key', (s) => keyline(new THREE.BoxGeometry(...s), flat(INK.ochre), 0.012));
  // a paper lantern and a pine branch in a pot
  const lantern = keyline(new THREE.CylinderGeometry(0.22, 0.22, 0.5, 16), flat('#f3d9a4'), 0.02); lantern.position.set(1.4, H - 0.6, 1.2); scene.add(lantern);
  const pot = keyline(new THREE.CylinderGeometry(0.2, 0.15, 0.3, 12), flat(INK.indigo)); pot.position.set(3.3, 0.15, 2.8); scene.add(pot);
  for (let i = 0; i < 5; i++) { const p = keyline(new THREE.ConeGeometry(0.18, 0.4, 6), flat(INK.sage), 0.015); p.position.set(3.3 + Math.sin(i * 2) * 0.15, 0.55 + i * 0.12, 2.8 + Math.cos(i * 2) * 0.15); scene.add(p); }

  // The clue: a hanging scroll, the code brushed top to bottom
  const scroll = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 1.35), flat('#ffffff', canvasTexture(256, 640, (c, w, h) => {
    c.fillStyle = INK.paper; c.fillRect(0, 0, w, h); c.fillStyle = INK.indigo; c.fillRect(0, 0, w, 40); c.fillRect(0, h - 40, w, 40);
    c.fillStyle = INK.sumi; c.font = '800 96px "Shippori Mincho"'; c.textAlign = 'center'; c.textBaseline = 'middle';
    CLUE.split(' ').forEach((d, i) => c.fillText(d, w / 2, 120 + i * 120));
    c.fillStyle = INK.red; c.fillRect(w - 62, h - 110, 40, 40);
  })));
  scroll.position.set(ROOM - 0.02, 1.6, -1); scroll.rotation.y = -Math.PI / 2; scene.add(scroll);

  // Players: flat ink figures with keylines, brush-stroke eyes and a little band of the other ink
  for (const [i, [x, , z, ry]] of LAYOUT.players.entries()) {
    const g = keyline(new THREE.CapsuleGeometry(0.3, 0.9, 4, 12), flat(WOODBLOCK_PLAYERS[i]), 0.03);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.305, 0.1, 16), flat(i === 1 ? INK.red : INK.indigo)); band.position.y = -0.05; g.add(band);
    for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.07, 3, 6), new THREE.MeshBasicMaterial({ color: INK.sumi })); e.rotation.z = Math.PI / 2 + sx * 0.25; e.position.set(sx * 0.1, 0.36, 0.28); g.add(e); }
    g.position.set(x, 0.75, z); g.rotation.y = ry; scene.add(g);
  }
  return { key };
}
