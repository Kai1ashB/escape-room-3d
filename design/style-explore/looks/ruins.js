import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ROOM, H, LAYOUT, CLUE, canvasTexture, noise } from '../shared.js';

// Sunlit Ruins: an ancient temple hall from no real civilisation, long since given back to the
// jungle and to the sun. Warm sandstone blocks, a carved frieze of made-up glyphs (spirals, step
// frets, suns), moss in every joint, vines through a broken roof, and one big shaft of sunlight
// full of drifting dust. Turquoise inlay glows faintly in the carvings. Friendly and bright, never
// spooky: birdsong, not bats. Players are carved sandstone figures painted in their own colour,
// with turquoise eyes and a tuft of moss on top.
const SAND = '#d9b98a', SAND_D = '#a8865c', STONE_SHADE = '#7a6248', MOSS = '#6f9a3c', MOSS_D = '#3f6b2a', TURQ = '#3fd0c4', SKY = '#8fd0ff';
export const RUIN_PIGMENTS = ['#c8552f', '#3d7fb8', '#3f9a55'];

export function buildRuins({ scene, camera, renderer }) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  scene.background = canvasTexture(16, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#4fa8ee'); g.addColorStop(1, '#cdeeff'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  scene.fog = new THREE.Fog('#e9d9b8', 9, 26);
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.92, ...o });
  const solid = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; return o; };
  const place = (k, make) => { const { size, pos } = LAYOUT[k]; const o = make(size); o.position.set(...pos); scene.add(o); return o; };

  // A grainy sandstone surface with pits and the odd crack
  const stoneTex = (w, h, base, draw) => canvasTexture(w, h, (c) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h); noise(c, w, h, 26);
    for (let i = 0; i < w * h / 900; i++) { c.fillStyle = `rgba(80,55,30,${0.08 + Math.random() * 0.12})`; c.beginPath(); c.arc(Math.random() * w, Math.random() * h, 0.6 + Math.random() * 2.2, 0, Math.PI * 2); c.fill(); }
    draw?.(c, w, h);
  });
  const sandMat = std('#ffffff', { map: stoneTex(256, 256, SAND) });
  sandMat.map.wrapS = sandMat.map.wrapT = THREE.RepeatWrapping;
  const moss = (c, x, y, r) => { for (let i = 0; i < 26; i++) { c.fillStyle = i % 3 ? MOSS : MOSS_D; c.globalAlpha = 0.55; c.beginPath(); c.arc(x + (Math.random() - 0.5) * r * 2, y + (Math.random() - 0.5) * r, r * (0.15 + Math.random() * 0.3), 0, Math.PI * 2); c.fill(); } c.globalAlpha = 1; };

  // Floor: big worn flagstones, grass and moss in the joints
  const flags = stoneTex(1024, 1024, '#cfae80', (c, w, h) => {
    const rows = 5; let y = 0;
    for (let r = 0; r < rows; r++) {
      const rh = h / rows; let x = -Math.random() * 120;
      while (x < w) { const fw = 150 + Math.random() * 130; c.fillStyle = `rgba(${150 + Math.random() * 40},${115 + Math.random() * 30},${75 + Math.random() * 20},0.35)`; c.fillRect(x + 4, y + 4, fw - 8, rh - 8); c.strokeStyle = '#6a5236'; c.lineWidth = 7; c.strokeRect(x, y, fw, rh); if (Math.random() < 0.5) moss(c, x + fw * Math.random(), y + (Math.random() < 0.5 ? 0 : rh), 26); x += fw; }
      y += rh;
    }
    c.strokeStyle = 'rgba(70,50,30,0.6)'; c.lineWidth = 2; for (let i = 0; i < 8; i++) { c.beginPath(); let px = Math.random() * w, py = Math.random() * h; c.moveTo(px, py); for (let k = 0; k < 5; k++) c.lineTo((px += (Math.random() - 0.5) * 70), (py += (Math.random() - 0.5) * 70)); c.stroke(); }
  });
  flags.wrapS = flags.wrapT = THREE.RepeatWrapping; flags.repeat.set(2, 2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, ROOM * 2), std('#ffffff', { map: flags })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  // Walls: coursed ashlar blocks, moss creeping up from the floor, a carved glyph frieze
  const glyphs = (c, x0, y0, w, h) => {
    c.save(); c.translate(x0, y0); c.strokeStyle = '#5c4630'; c.lineWidth = 5; c.lineCap = 'round';
    const cell = h; for (let i = 0; i * cell < w; i++) {
      const cx = i * cell + cell / 2, cy = h / 2, r = cell * 0.32, kind = i % 4;
      c.beginPath();
      if (kind === 0) { for (let a = 0; a < Math.PI * 5; a += 0.2) { const rr = (a / (Math.PI * 5)) * r; c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } }
      else if (kind === 1) { c.moveTo(cx - r, cy + r); c.lineTo(cx - r, cy - r); c.lineTo(cx + r * 0.3, cy - r); c.lineTo(cx + r * 0.3, cy + r * 0.2); c.lineTo(cx - r * 0.3, cy + r * 0.2); c.moveTo(cx + r, cy - r); c.lineTo(cx + r, cy + r); }
      else if (kind === 2) { c.arc(cx, cy, r * 0.45, 0, Math.PI * 2); for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; c.moveTo(cx + Math.cos(a) * r * 0.65, cy + Math.sin(a) * r * 0.65); c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } }
      else { c.moveTo(cx - r, cy + r); c.lineTo(cx, cy - r); c.lineTo(cx + r, cy + r); c.closePath(); c.moveTo(cx, cy + r * 0.1); c.arc(cx, cy + r * 0.25, r * 0.2, 0, Math.PI * 2); }
      c.stroke();
      c.fillStyle = TURQ; c.globalAlpha = 0.55; c.beginPath(); c.arc(cx, cy, 4, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
    }
    c.restore();
  };
  const wallTex = stoneTex(1024, 384, SAND, (c, w, h) => {
    const courses = 6, ch = h / courses;
    for (let r = 0; r < courses; r++) { let x = (r % 2) * -70; while (x < w) { const bw = 120 + Math.random() * 60; c.fillStyle = `rgba(${140 + Math.random() * 50},${105 + Math.random() * 40},${70 + Math.random() * 25},0.3)`; c.fillRect(x, r * ch, bw, ch); c.strokeStyle = '#6a5236'; c.lineWidth = 4; c.strokeRect(x, r * ch, bw, ch); x += bw; } }
    // frieze band at about 2.2 m
    c.fillStyle = '#e3c89c'; c.fillRect(0, h * 0.18, w, h * 0.17); c.strokeStyle = '#5c4630'; c.lineWidth = 4; c.strokeRect(-4, h * 0.18, w + 8, h * 0.17);
    glyphs(c, 0, h * 0.19, w, h * 0.15);
    const g = c.createLinearGradient(0, h, 0, h * 0.55); g.addColorStop(0, 'rgba(70,110,40,0.75)'); g.addColorStop(1, 'rgba(70,110,40,0)'); c.fillStyle = g; c.fillRect(0, h * 0.55, w, h * 0.45);
    for (let i = 0; i < 18; i++) moss(c, Math.random() * w, h * (0.6 + Math.random() * 0.4), 22);
  });
  wallTex.wrapS = THREE.RepeatWrapping; wallTex.repeat.set(2, 1);
  const wallMat = std('#ffffff', { map: wallTex });
  for (const [x, z, ry] of [[0, -ROOM, 0], [ROOM, 0, -Math.PI / 2], [0, ROOM, Math.PI], [-ROOM, 0, Math.PI / 2]]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, H), wallMat); w.position.set(x, H / 2, z); w.rotation.y = ry; w.receiveShadow = true; scene.add(w);
    // A ragged top: blocks along the wall head, some missing
    for (let i = -ROOM + 0.4; i < ROOM; i += 0.8) {
      if (Math.random() < 0.3) continue;
      const b = solid(new THREE.BoxGeometry(0.78, 0.3 + Math.random() * 0.35, 0.5), sandMat); b.position.set(x, H + 0.15, z); b.rotation.y = ry; b.translateX(i); b.rotation.z = (Math.random() - 0.5) * 0.06; scene.add(b);
    }
  }

  // Roof: heavy stone slabs with a great hole broken out of the middle, open to the sky
  const roofAlpha = canvasTexture(256, 256, (c, w, h) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#000'; c.beginPath();
    for (let a = 0; a < Math.PI * 2; a += 0.35) { const r = 62 + Math.random() * 26; c.lineTo(w * 0.55 + Math.cos(a) * r * 1.2, h * 0.45 + Math.sin(a) * r); } c.fill();
  });
  const roof = new THREE.Mesh(new THREE.BoxGeometry(ROOM * 2, 0.35, ROOM * 2), std('#ffffff', { map: sandMat.map, alphaMap: roofAlpha, alphaTest: 0.5, color: '#b99a70' }));
  roof.position.y = H + 0.17; roof.castShadow = roof.receiveShadow = true; scene.add(roof);

  // Light: blue sky fill, warm bounce off the stone, one strong sun through the hole
  scene.add(new THREE.HemisphereLight('#bfe4ff', '#b08a5a', 0.75));
  const sun = new THREE.DirectionalLight('#fff0c8', 5.2); sun.position.set(2.4, 9, -2.2); sun.target.position.set(0, 0, 0);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 20 }); sun.shadow.bias = -0.0004; sun.shadow.radius = 3;
  scene.add(sun, sun.target);
  const bounce = new THREE.PointLight('#ffcf8a', 3, 7, 1.5); bounce.position.set(0.4, 0.6, -0.6); scene.add(bounce);
  // The shaft itself: a soft additive column, and dust drifting through it
  const shaftTex = canvasTexture(64, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,240,200,0)'); g.addColorStop(0.5, 'rgba(255,240,200,1)'); g.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); const v = c.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.2, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.85)'); c.globalCompositeOperation = 'destination-out'; c.fillStyle = v; c.fillRect(0, 0, w, h); });
  const shaftMat = new THREE.MeshBasicMaterial({ map: shaftTex, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const shaft = new THREE.Group();
  for (let k = 0; k < 3; k++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(2.0, H + 1.4), shaftMat); p.rotation.y = (k / 3) * Math.PI; shaft.add(p); }
  const dir = sun.position.clone().normalize(); shaft.position.set(0.4 + dir.x * 1.6, H / 2 + 0.3, -0.5 + dir.z * 1.6); shaft.lookAt(shaft.position.clone().add(dir)); shaft.rotateX(Math.PI / 2); scene.add(shaft);
  const motes = new THREE.BufferGeometry(); const mp = []; for (let i = 0; i < 260; i++) mp.push((Math.random() - 0.5) * 1.8 + 0.6, Math.random() * H, (Math.random() - 0.5) * 1.8 - 0.8);
  motes.setAttribute('position', new THREE.Float32BufferAttribute(mp, 3));
  const dust = new THREE.Points(motes, new THREE.PointsMaterial({ color: '#fff4d6', size: 0.025, transparent: true, opacity: 0.85, depthWrite: false })); scene.add(dust);

  // Columns, one fallen into drums; rubble and grass tufts
  const column = (x, z, h) => {
    const g = new THREE.Group();
    const shaftGeo = new THREE.CylinderGeometry(0.26, 0.3, h, 16, 1); const p = solid(shaftGeo, sandMat); p.position.y = h / 2; g.add(p);
    const base = solid(new THREE.BoxGeometry(0.75, 0.22, 0.75), sandMat); base.position.y = 0.11; g.add(base);
    if (h > 2.5) { const cap = solid(new THREE.BoxGeometry(0.8, 0.24, 0.8), sandMat); cap.position.y = h - 0.12; g.add(cap); }
    g.position.set(x, 0, z); scene.add(g);
  };
  column(-3.2, -3.2, H); column(3.2, -3.2, H); column(3.2, 3.2, 1.3); column(-3.2, 3.0, H);
  const rubbleMat = std(SAND_D);
  for (let i = 0; i < 26; i++) { const r = 0.06 + Math.random() * 0.16; const s = solid(new THREE.DodecahedronGeometry(r, 0), Math.random() < 0.5 ? rubbleMat : sandMat); const a = Math.random() * Math.PI * 2, d = 2 + Math.random() * 1.8; s.position.set(Math.cos(a) * d, r * 0.6, Math.sin(a) * d); s.rotation.set(Math.random() * 3, Math.random() * 3, 0); scene.add(s); }
  const grassTex = canvasTexture(128, 128, (c, w, h) => { for (let i = 0; i < 26; i++) { c.strokeStyle = i % 2 ? MOSS : '#8fbf4f'; c.lineWidth = 3; c.beginPath(); const x = w / 2 + (Math.random() - 0.5) * 70; c.moveTo(x, h); c.quadraticCurveTo(x + (Math.random() - 0.5) * 30, h * 0.5, x + (Math.random() - 0.5) * 60, h * (0.1 + Math.random() * 0.4)); c.stroke(); } });
  const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1 });
  for (let i = 0; i < 30; i++) { const t = new THREE.Group(); for (let k = 0; k < 2; k++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4), grassMat); p.rotation.y = k * Math.PI / 2; p.position.y = 0.19; t.add(p); } const edge = Math.random() < 0.6; t.position.set(edge ? (Math.random() < 0.5 ? -1 : 1) * (3.5 + Math.random() * 0.4) : (Math.random() - 0.5) * 6, 0, (Math.random() - 0.5) * 7.4); t.scale.setScalar(0.6 + Math.random() * 0.8); scene.add(t); }
  // Vines: hanging from the hole's lip and over the wall heads, with leaves
  const leafTex = canvasTexture(64, 64, (c, w, h) => { c.fillStyle = '#5f9a34'; c.beginPath(); c.ellipse(w / 2, h / 2, w * 0.24, h * 0.45, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#3f6b2a'; c.lineWidth = 2; c.beginPath(); c.moveTo(w / 2, h * 0.1); c.lineTo(w / 2, h * 0.9); c.stroke(); });
  const leafMat = new THREE.MeshStandardMaterial({ map: leafTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 });
  const vineMat = std('#4d7a2a');
  const vine = (x, z, len) => {
    const pts = []; for (let i = 0; i <= 8; i++) pts.push(new THREE.Vector3(x + Math.sin(i * 0.9) * 0.08, H - (i / 8) * len, z + Math.cos(i * 0.7) * 0.08));
    const curve = new THREE.CatmullRomCurve3(pts); scene.add(solid(new THREE.TubeGeometry(curve, 24, 0.018, 5), vineMat));
    for (let i = 0; i < len * 14; i++) { const p = curve.getPoint(Math.random()); const l = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.2), leafMat); l.position.copy(p); l.rotation.set(Math.random() * 1.5, Math.random() * 6, Math.random()); l.castShadow = true; scene.add(l); }
  };
  for (const [x, z, l] of [[1.0, -1.6, 1.6], [0.1, -1.3, 1.1], [1.6, -0.2, 1.9], [-0.6, 0.2, 0.9], [-3.85, -2.2, 2.2], [-3.85, 0.6, 1.4], [3.85, 1.6, 1.8], [-1.6, -3.85, 1.7], [2.4, -3.85, 2.3]]) vine(x, z, l);

  // Door: a great slab carved with a sun disc, between two jambs and under a lintel
  const doorTex = stoneTex(256, 470, '#c9a777', (c, w, h) => {
    const cx = w / 2, cy = h * 0.42;
    for (const [off, col] of [[2, 'rgba(255,240,210,0.6)'], [0, '#5c4630']]) {
      c.strokeStyle = col; c.lineWidth = 5; c.save(); c.translate(off, off);
      c.beginPath(); c.arc(cx, cy, 52, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.arc(cx, cy, 30, 0, Math.PI * 2); c.stroke();
      for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; c.beginPath(); c.moveTo(cx + Math.cos(a) * 62, cy + Math.sin(a) * 62); c.lineTo(cx + Math.cos(a) * (k % 2 ? 80 : 96), cy + Math.sin(a) * (k % 2 ? 80 : 96)); c.stroke(); }
      c.strokeRect(18, 18, w - 36, h - 36); c.restore();
    }
    c.fillStyle = TURQ; c.beginPath(); c.arc(cx, cy, 14, 0, Math.PI * 2); c.fill();
    moss(c, 40, h - 30, 30); moss(c, w - 50, h - 20, 26);
  });
  place('door', (s) => solid(new THREE.BoxGeometry(...s), [sandMat, sandMat, sandMat, sandMat, std('#ffffff', { map: doorTex }), sandMat]));
  for (const sx of [-1, 1]) { const j = solid(new THREE.BoxGeometry(0.4, 2.5, 0.5), sandMat); j.position.set(sx * 0.82, 1.25, -ROOM + 0.2); scene.add(j); }
  const lintel = solid(new THREE.BoxGeometry(2.2, 0.42, 0.55), sandMat); lintel.position.set(0, 2.68, -ROOM + 0.22); scene.add(lintel);
  // Keypad: a stone tablet of nine raised glyph stones with turquoise inlay
  place('keypad', (s) => {
    const g = new THREE.Group(); g.add(solid(new THREE.BoxGeometry(...s), sandMat));
    const inlay = new THREE.MeshStandardMaterial({ color: TURQ, emissive: TURQ, emissiveIntensity: 0.35, roughness: 0.4 });
    for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) { const b = solid(new THREE.BoxGeometry(0.07, 0.07, 0.03), k === 1 && r === 1 ? inlay : std(SAND_D)); b.position.set((k - 1) * 0.085, (1 - r) * 0.1 + 0.02, 0.04); g.add(b); }
    return g;
  });
  // Desk: a stone table, a slab on two blocks; shelf: a ledge with clay pots
  place('desk', (s) => { const g = new THREE.Group(); const top = solid(new THREE.BoxGeometry(s[0], 0.16, s[2]), sandMat); top.position.y = s[1] / 2 - 0.08; g.add(top); for (const sx of [-1, 1]) { const leg = solid(new THREE.BoxGeometry(0.34, s[1] - 0.16, s[2] - 0.16), std(SAND_D, { map: sandMat.map })); leg.position.set(sx * (s[0] / 2 - 0.3), -0.08, 0); g.add(leg); } return g; });
  place('shelf', (s) => solid(new THREE.BoxGeometry(...s), sandMat));
  const clay = std('#b5603a', { roughness: 0.8 });
  for (const [z, r, h] of [[-1.5, 0.11, 0.26], [-1.15, 0.08, 0.2], [-0.85, 0.1, 0.3]]) { const pot = solid(new THREE.SphereGeometry(r, 14, 10), clay); pot.scale.y = h / (2 * r); pot.position.set(-ROOM + 0.22, 1.94 + h / 2, z); scene.add(pot); const lip = solid(new THREE.CylinderGeometry(r * 0.55, r * 0.5, 0.05, 12), clay); lip.position.set(-ROOM + 0.22, 1.94 + h, z); scene.add(lip); }
  // Crates: fallen column drums
  place('crate', (s) => { const d = solid(new THREE.CylinderGeometry(s[0] * 0.55, s[0] * 0.55, s[1], 16), sandMat); return d; });
  place('crate2', (s) => { const d = solid(new THREE.CylinderGeometry(s[0] * 0.5, s[0] * 0.55, s[1] * 0.7, 16), std(SAND_D, { map: sandMat.map })); d.rotation.z = 0.1; return d; });
  const key = place('key', (s) => solid(new THREE.BoxGeometry(...s), new THREE.MeshStandardMaterial({ color: '#e3b23c', metalness: 1, roughness: 0.3 })));

  // The clue: a carved relief tablet, the numbers cut deep and inlaid with turquoise
  const tablet = new THREE.Group();
  tablet.add(solid(new THREE.BoxGeometry(0.12, 0.82, 1.42), sandMat));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.7), new THREE.MeshStandardMaterial({ roughness: 0.85, emissive: '#ffffff', emissiveIntensity: 0.0, map: stoneTex(512, 276, '#d4b285', (c, w, h) => {
    c.strokeStyle = '#5c4630'; c.lineWidth = 6; c.strokeRect(14, 14, w - 28, h - 28); glyphs(c, 20, 18, w - 40, 40); glyphs(c, 20, h - 58, w - 40, 40);
    c.font = '92px Metamorphous'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = 'rgba(255,240,210,0.7)'; c.fillText(CLUE, w / 2 + 3, h / 2 + 5); c.fillStyle = '#4a3825'; c.fillText(CLUE, w / 2, h / 2 + 2);
    c.fillStyle = TURQ; c.globalAlpha = 0.9; c.font = '86px Metamorphous'; c.fillText(CLUE, w / 2, h / 2 + 2); c.globalAlpha = 1;
    moss(c, 40, h - 24, 22);
  }) }));
  face.rotation.y = -Math.PI / 2; face.position.x = -0.065; tablet.add(face);
  tablet.position.set(ROOM - 0.08, 1.7, -1); scene.add(tablet);

  // Players: carved sandstone figures, painted with a band of their colour, turquoise eyes, moss on top
  const eyeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(TURQ).multiplyScalar(1.6), toneMapped: false });
  for (const [i, [x, , z, ry]] of LAYOUT.players.entries()) {
    const g = new THREE.Group();
    g.add(solid(new THREE.CapsuleGeometry(0.3, 0.9, 6, 18), std('#ffffff', { map: sandMat.map })));
    const band = solid(new THREE.CylinderGeometry(0.305, 0.305, 0.34, 24, 1, true), std(RUIN_PIGMENTS[i], { roughness: 0.95 })); band.position.y = -0.12; g.add(band);
    for (const y of [0.06, -0.3]) { const trim = solid(new THREE.TorusGeometry(0.306, 0.02, 6, 28), std(SAND_D)); trim.rotation.x = Math.PI / 2; trim.position.y = y; g.add(trim); }
    for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 8), eyeMat); e.scale.z = 0.5; e.position.set(sx * 0.1, 0.36, 0.28); g.add(e); }
    for (let k = 0; k < 7; k++) { const m = solid(new THREE.SphereGeometry(0.09 + Math.random() * 0.05, 10, 8), std(k % 2 ? MOSS : '#7fae45')); m.scale.y = 0.5; const a = (k / 7) * Math.PI * 2; m.position.set(Math.cos(a) * 0.12, 0.72, Math.sin(a) * 0.12); g.add(m); }
    g.position.set(x, 0.75, z); g.rotation.y = ry; scene.add(g);
  }

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.3, 0.5, 0.9));
  composer.addPass(new OutputPass());
  return { key, tick: (t) => { dust.rotation.y = t * 0.03; dust.position.y = Math.sin(t * 0.4) * 0.05; }, render: () => composer.render() };
}
