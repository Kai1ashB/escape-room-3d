// 3D models for the players: blobs in their character's color, drawn in the look of the
// map being played (STYLES below; the Sunset Lo-fi blob is the main one), with one optional
// accessory on top (a scarf, a monocle, ...).
//
// createCharacterModel(id, { accessory, style, player }) returns { group, character, accessory,
// update(dt), setAccessory(id), setCrouch(0..1), setSpeaking(bool), emote(id), dispose() }. The group's
// origin is between the feet and the blob faces -Z, the way the camera looks, so
// rotation.y = the player's yaw. update() animates from how the group moved since the last
// frame: a bouncy hop while walking, a goofy side-to-side wobble while sprinting, a stretch
// in the air, a squash when crouching, plus idle breathing, blinking and a mouth that pops
// open and flaps while the player talks.
//
// renderCharacterPortraits() draws small pictures of the blobs for the menus.
import * as THREE from 'three';
import { CHARACTERS, characterById, sanitizeAccessory } from './characters.js';
import { emoteById } from './emotes-data.js';
import { clayMat } from './clay-material.js';

const FRONT = -1; // faces point down -Z
const RADIUS = 0.3; // blob radius
const BODY = 1.0; // straight part of the capsule: 1.6 m tall in all
const CENTER = 0.8;
const TOP = CENTER + BODY / 2; // center of the top cap
const EYE_Y = 1.2;
const MOUTH_Y = 1.07;
const NECK_Y = 0.93;
// The blobs are modeled 1.6 m tall; players stand a little taller, so the eyes they see each other
// through (the camera's, at 1.6 m) sit nearer their faces than the tops of their heads
const PLAYER = { tall: 1.125, wide: 1.05 };
const WALK_SPEED = 3; // m/s; faster than ~4 is a sprint (see movement.js)

const materials = new Map();
function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!materials.has(key)) materials.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...opts }));
  return materials.get(key);
}
const soft = (color) => mat(color, { roughness: 0.9, flatShading: true });
function mesh(geo, material, parent, pos, rot, scale) {
  const m = new THREE.Mesh(geo, material);
  m.castShadow = true;
  if (pos) m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  if (scale) m.scale.set(...scale);
  parent?.add(m);
  return m;
}
const sphere = (r, w = 16, h = 12) => new THREE.SphereGeometry(r, w, h);
// z of the blob's front surface at height y (k < 1 sits a little inside, for the facets)
function frontZ(y, k = 1) {
  const dy = Math.max(0, y - TOP);
  return FRONT * Math.sqrt(Math.max(0, RADIUS ** 2 - dy ** 2)) * k;
}

const jerseys = new Map(); // a number on a shirt, per character
// Knitting in the player's color, with two cream bands and a row of snowflakes round the middle
const knits = new Map();
function knitMat(color) {
  if (knits.has(color)) return knits.get(color);
  const c = document.createElement('canvas'), W = 1024, H = 1024, cols = 64, rows = 64, g = c.getContext('2d'), base = new THREE.Color(color), hex = (k, to = '#000000') => `#${base.clone().lerp(new THREE.Color(to), k).getHexString()}`;
  c.width = W; c.height = H;
  const flake = ['...#...', '#..#..#', '.#.#.#.', '..###..', '.#.#.#.', '#..#..#', '...#...'], light = (r, k) => (r === 24 || r === 25 || r === 43 || r === 44 || (r === 22 && k % 2) || (r === 46 && k % 2) || (r >= 31 && r < 38 && flake[r - 31][k % 16 - 4] === '#')), own = [hex(0), hex(0.3), hex(0.28, '#ffffff')], cream = ['#fff3dc', '#cbb894', '#ffffff'];
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { const [main, dark, hi] = light(r, k) ? cream : own, x = k * 16, y = r * 16; g.fillStyle = dark; g.fillRect(x, y, 16, 16); g.lineCap = 'round'; for (const s of [-1, 1]) { g.strokeStyle = main; g.lineWidth = 5.6; g.beginPath(); g.moveTo(x + 8 + s * 5.8, y - 1); g.lineTo(x + 8 + s * 2, y + 12.5); g.stroke(); g.strokeStyle = hi; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x + 7 + s * 5.4, y + 1); g.lineTo(x + 7 + s * 2.4, y + 10); g.stroke(); } }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ map, roughness: 1 }); knits.set(color, m);
  return m;
}

// ---------- Blob looks, one per map style ----------
// Each builds the body and face into `rig` and returns { eyes, mouth }; a map picks one with
// its look (maps/*/rules.js info.look). More can be added to match design/style-explore.
const STYLES = {
  // Sunset Lo-fi: a soft faceted low-poly blob, relaxed line eyes and pink headphones
  lofi(rig, color) {
    mesh(new THREE.CapsuleGeometry(RADIUS, BODY, 6, 12), soft(color), rig, [0, CENTER, 0]);
    const ink = new THREE.MeshBasicMaterial({ color: '#2b1f40' });
    const eyes = [-1, 1].map((s) => mesh(new THREE.CapsuleGeometry(0.02, 0.05, 4, 6), ink, rig, [s * 0.1, EYE_Y, frontZ(EYE_Y, 0.93)], [0, 0, Math.PI / 2]));
    const mouth = mesh(sphere(0.04, 10, 8), mat('#7a2e4a', { roughness: 0.5 }), rig, [0, MOUTH_Y, frontZ(MOUTH_Y, 0.97)], null, [1, 0.3, 0.4]);
    mouth.visible = false;
    // Headphones: everyone's listening to the same playlist
    mesh(new THREE.TorusGeometry(0.345, 0.03, 6, 16, Math.PI), soft('#f6e6ff'), rig, [0, EYE_Y + 0.06, 0]);
    for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 10), soft('#ff7eb6'), rig, [s * 0.33, EYE_Y + 0.06, 0], [0, 0, Math.PI / 2]);
    return { eyes, mouth };
  },
  // Pixel Retrotech: a blocky little person (box legs, box body, box head) with square eyes,
  // flat-shaded so the pixelated renderer gives it crisp outlines
  pixel(rig, color) {
    const flat = (c) => pixelMat(c);
    const head = new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.25);
    for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.18, 0.24, 0.22), flat('#2b2d42'), rig, [s * 0.13, 0.12, 0]);
    mesh(new THREE.BoxGeometry(0.54, 0.72, 0.38), flat(color), rig, [0, 0.6, 0]);
    mesh(new THREE.BoxGeometry(0.6, 0.6, 0.56), flat(`#${head.getHexString()}`), rig, [0, 1.28, 0]);
    const z = FRONT * 0.285;
    const white = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const ink = new THREE.MeshBasicMaterial({ color: '#1b1e34' });
    const eyes = [];
    for (const s of [-1, 1]) {
      // Each eye is a white square with a dark pixel; the whole eye squeezes shut to blink
      const eye = mesh(new THREE.BoxGeometry(0.13, 0.13, 0.02), white, rig, [s * 0.13, EYE_Y + 0.08, z], [0, 0, Math.PI / 2]);
      mesh(new THREE.BoxGeometry(0.07, 0.07, 0.022), ink, eye, [0.02, s * -0.02, FRONT * 0.002]);
      eye.castShadow = false;
      eyes.push(eye);
    }
    const mouth = mesh(new THREE.BoxGeometry(0.16, 0.08, 0.02), ink, rig, [0, MOUTH_Y + 0.06, z]);
    mouth.visible = false;
    return { eyes, mouth };
  },
  // Blueprint: a flat capsule in the character's color, outlined in faint white ink like a
  // drawn figure, with a white visor across the face and two ink slits for eyes
  blueprint(rig, color) {
    const body = mesh(new THREE.CapsuleGeometry(RADIUS, BODY, 4, 12), bpFill(color), rig, [0, CENTER, 0]);
    body.add(new THREE.LineSegments(new THREE.EdgesGeometry(body.geometry, 30), bpLine));
    const z = frontZ(EYE_Y) + FRONT * 0.02;
    const visor = mesh(new THREE.BoxGeometry(0.34, 0.1, 0.12), new THREE.MeshBasicMaterial({ color: '#eaf4ff' }), rig, [0, EYE_Y, z + 0.04]);
    visor.add(new THREE.LineSegments(new THREE.EdgesGeometry(visor.geometry), bpLine));
    const ink = new THREE.MeshBasicMaterial({ color: '#17478a' });
    const eyes = [-1, 1].map((s) => mesh(new THREE.BoxGeometry(0.05, 0.08, 0.01), ink, rig, [s * 0.08, EYE_Y, z + FRONT * 0.025], [0, 0, Math.PI / 2]));
    for (const e of eyes) e.castShadow = false;
    const mouth = mesh(new THREE.BoxGeometry(0.12, 0.05, 0.01), new THREE.MeshBasicMaterial({ color: '#eaf4ff' }), rig, [0, MOUTH_Y - 0.02, frontZ(MOUTH_Y) + FRONT * 0.01]);
    mouth.visible = false;
    return { eyes, mouth };
  },
  // Paper: a tube of rolled cardstock (soft vertical creases), matte, with two dot eyes like
  // a pop-up book character
  paper(rig, color) {
    const card = new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true });
    mesh(new THREE.CapsuleGeometry(RADIUS, BODY, 4, 9), card, rig, [0, CENTER, 0]);
    const ink = new THREE.MeshBasicMaterial({ color: '#2a1e18' });
    const eyes = [-1, 1].map((s) => mesh(new THREE.SphereGeometry(0.038, 10, 8), ink, rig, [s * 0.1, EYE_Y, frontZ(EYE_Y, 0.94)], null, [1, 1.15, 0.4]));
    for (const e of eyes) e.castShadow = false;
    const mouth = mesh(new THREE.SphereGeometry(0.04, 10, 8), ink, rig, [0, MOUTH_Y, frontZ(MOUTH_Y, 0.97)], null, [1, 0.45, 0.4]);
    mouth.visible = false;
    return { eyes, mouth };
  },
  // Rustic: an old felt blob, the color faded toward brown, with a stitched patch and two
  // mismatched button eyes (no hat, so it never fights a head accessory)
  rustic(rig, color) {
    const felt = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).lerp(new THREE.Color('#6b5a48'), 0.3), roughness: 1 });
    mesh(new THREE.CapsuleGeometry(RADIUS, BODY, 5, 10), felt, rig, [0, CENTER, 0]);
    const a = 0.9, r = RADIUS + 0.004;
    const patchMat = mat(new THREE.Color(color).lerp(new THREE.Color('#3a2c22'), 0.55).getStyle(), { roughness: 1 });
    mesh(new THREE.BoxGeometry(0.15, 0.15, 0.015), patchMat, rig, [Math.sin(a) * r, 0.62, -Math.cos(a) * r], [0, Math.PI - a, 0.12]);
    const thread = mat('#d9c48f', { roughness: 1 });
    for (let i = 0; i < 4; i++) mesh(new THREE.BoxGeometry(0.012, 0.035, 0.01), thread, rig, [Math.sin(a - 0.24) * (r + 0.008), 0.56 + i * 0.04, -Math.cos(a - 0.24) * (r + 0.008)], [0, Math.PI - a, 0.5]);
    const button = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0.1 });
    const eyes = [[-1, 0.042, '#2a1d14'], [1, 0.036, '#3b2a1e']].map(([s, size, c]) => mesh(new THREE.CylinderGeometry(size, size, 0.02, 12), button(c), rig, [s * 0.1, EYE_Y, frontZ(EYE_Y, 0.97)], [Math.PI / 2, 0, 0]));
    for (const e of eyes) e.castShadow = false;
    const mouth = mesh(new THREE.BoxGeometry(0.1, 0.018, 0.01), mat('#2a1d14', { roughness: 1 }), rig, [0, MOUTH_Y, frontZ(MOUTH_Y, 0.99)]);
    mouth.visible = false;
    return { eyes, mouth };
  },
  // Woodblock: a toon blob in two flat tones with a heavy sumi keyline (an inside-out hull a
  // little bigger than the body), a sash in a second color and brush-stroke eyes
  woodblock(rig, color) {
    const body = mesh(new THREE.CapsuleGeometry(RADIUS, BODY, 4, 14), toonMat(color), rig, [0, CENTER, 0]);
    const hull = mesh(new THREE.CapsuleGeometry(RADIUS + 0.028, BODY + 0.01, 4, 14), wbSumi, rig, [0, CENTER, 0]);
    hull.castShadow = false; void body;
    // the sash: indigo, or vermilion on a blue figure
    const hue = new THREE.Color(color).getHSL({}).h;
    const sash = hue > 0.5 && hue < 0.75 ? '#c8402a' : '#2c4a6e';
    mesh(new THREE.CylinderGeometry(RADIUS + 0.014, RADIUS + 0.014, 0.13, 20, 1, true), toonMat(sash), rig, [0, 0.64, 0]);
    const band = mesh(new THREE.CylinderGeometry(RADIUS + 0.03, RADIUS + 0.03, 0.15, 20, 1, true), wbSumi, rig, [0, 0.64, 0]);
    band.castShadow = false;
    const ink = new THREE.MeshBasicMaterial({ color: '#23201c' });
    const eyes = [-1, 1].map((s) => mesh(new THREE.CapsuleGeometry(0.016, 0.06, 4, 6), ink, rig, [s * 0.1, EYE_Y, frontZ(EYE_Y, 0.96)], [0, 0, Math.PI / 2 + s * 0.22]));
    for (const e of eyes) e.castShadow = false;
    const mouth = mesh(sphere(0.035, 10, 8), ink, rig, [0, MOUTH_Y, frontZ(MOUTH_Y, 0.98)], null, [1, 0.45, 0.4]);
    mouth.visible = false;
    return { eyes, mouth };
  },
  // Glass: a faceted jewel of stained glass in the player's color, glowing a little from
  // inside, with black lead along its facets and two bright little diamond eyes
  glass(rig, color) {
    const jewel = new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.15, metalness: 0.1, emissive: color, emissiveIntensity: 0.35 });
    const body = mesh(new THREE.CapsuleGeometry(RADIUS, BODY, 2, 7), jewel, rig, [0, CENTER, 0]);
    const lead = new THREE.LineSegments(new THREE.EdgesGeometry(body.geometry, 20), new THREE.LineBasicMaterial({ color: '#0a0a0c' }));
    lead.position.copy(body.position); lead.raycast = () => {};
    rig.add(lead);
    const bright = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.2, 1.6), toneMapped: false });
    const eyes = [-1, 1].map((s) => mesh(new THREE.OctahedronGeometry(0.045), bright, rig, [s * 0.1, EYE_Y, frontZ(EYE_Y, 0.98)], null, [1, 1.3, 0.6]));
    for (const e of eyes) e.castShadow = false;
    const mouth = mesh(new THREE.BoxGeometry(0.1, 0.02, 0.01), bright, rig, [0, MOUTH_Y, frontZ(MOUTH_Y, 0.99)]);
    mouth.visible = false;
    return { eyes, mouth };
  },
  // Noir: a gray blob in a belted trench coat and a fedora, its tone taken from the player's
  // color (the noir map is drawn in black and white, so tone is what tells players apart),
  // with a band on the hat in the opposite tone and two small dark eyes under the brim
  noir(rig, color) {
    const c = new THREE.Color(color);
    const lum = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; // (linear)
    const v = 0.08 + Math.pow(lum, 0.6) * 0.75;
    const tone = new THREE.Color(v, v, v), dark = v > 0.35;
    mesh(new THREE.CapsuleGeometry(RADIUS, BODY, 6, 16), mat(tone, { roughness: 0.75 }), rig, [0, CENTER, 0]);
    const shade = (k) => { const g = Math.max(0.02, Math.min(0.95, v * k)); return new THREE.Color(g, g, g); };
    // the coat: a belt with a buckle and a turned-up collar
    mesh(new THREE.CylinderGeometry(RADIUS + 0.012, RADIUS + 0.012, 0.06, 18), mat(shade(0.45), { roughness: 0.6 }), rig, [0, 0.62, 0]);
    mesh(new THREE.BoxGeometry(0.07, 0.07, 0.02), mat('#9a9a9a', { metalness: 0.7, roughness: 0.35 }), rig, [0, 0.62, -RADIUS - 0.02]);
    mesh(new THREE.CylinderGeometry(RADIUS + 0.02, RADIUS + 0.035, 0.14, 18, 1, true), mat(shade(0.8), { roughness: 0.8, side: THREE.DoubleSide }), rig, [0, NECK_Y + 0.02, 0]);
    // the fedora
    const felt = mat(dark ? new THREE.Color(0.06, 0.06, 0.06) : new THREE.Color(0.78, 0.78, 0.76), { roughness: 0.85 });
    const band = mat(dark ? new THREE.Color(0.82, 0.82, 0.8) : new THREE.Color(0.05, 0.05, 0.05), { roughness: 0.7 });
    const hatY = TOP + 0.17;
    mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.03, 28), felt, rig, [0, hatY, 0]);
    mesh(new THREE.CylinderGeometry(0.23, 0.27, 0.22, 24), felt, rig, [0, hatY + 0.12, 0]);
    mesh(new THREE.CylinderGeometry(0.273, 0.273, 0.05, 24), band, rig, [0, hatY + 0.04, 0]);
    const ink = new THREE.MeshBasicMaterial({ color: '#0a0a0a' });
    const eyes = [-1, 1].map((s) => mesh(sphere(0.032, 10, 8), ink, rig, [s * 0.1, EYE_Y, frontZ(EYE_Y, 0.97)]));
    for (const e of eyes) e.castShadow = false;
    const mouth = mesh(new THREE.BoxGeometry(0.09, 0.018, 0.01), ink, rig, [0, MOUTH_Y, frontZ(MOUTH_Y, 0.99)]);
    mouth.visible = false;
    return { eyes, mouth };
  },
  // Deco: a glazed porcelain figure in the player's color, a gold ring collar at the neck and
  // a slim gold mask band across the face with two dark eyes in it (sheet-deco.png). Gold is
  // half metal with a faint warm glow of its own, so it reads as gold without an environment map
  deco(rig, color) {
    mesh(new THREE.CapsuleGeometry(RADIUS, BODY, 8, 24), mat(color, { roughness: 0.16, metalness: 0.08 }), rig, [0, CENTER, 0]);
    const gold = mat('#d4af37', { metalness: 0.55, roughness: 0.28, emissive: '#5a4210', emissiveIntensity: 0.35 });
    const collar = mesh(new THREE.TorusGeometry(RADIUS + 0.005, 0.035, 10, 36), gold, rig, [0, NECK_Y, 0]);
    collar.rotation.x = Math.PI / 2;
    mesh(new THREE.TorusGeometry(RADIUS + 0.004, 0.012, 6, 36), gold, rig, [0, 0.62, 0], [Math.PI / 2, 0, 0]);
    mesh(new THREE.BoxGeometry(0.36, 0.06, 0.05), gold, rig, [0, EYE_Y, frontZ(EYE_Y, 0.93)]);
    const ink = new THREE.MeshBasicMaterial({ color: '#0d0d0f' });
    const eyes = [-1, 1].map((s) => mesh(sphere(0.026, 10, 8), ink, rig, [s * 0.09, EYE_Y, frontZ(EYE_Y, 1.02)]));
    for (const e of eyes) e.castShadow = false;
    const mouth = mesh(new THREE.BoxGeometry(0.08, 0.016, 0.01), gold, rig, [0, MOUTH_Y, frontZ(MOUTH_Y, 0.99)]);
    mouth.visible = false;
    return { eyes, mouth };
  },
  // Ruins: a carved sandstone figure (sheet-ruins.png): a pale stone body with a band painted in
  // the player's color between two carved rings, glowing turquoise inlay eyes, and a tuft of moss
  // on top. The stone is drawn in code (no textures), so it stays light for ten players
  ruins(rig, color) {
    mesh(new THREE.CapsuleGeometry(RADIUS, BODY, 6, 20), mat('#d9b98a', { roughness: 0.95 }), rig, [0, CENTER, 0]);
    const band = mesh(new THREE.CylinderGeometry(RADIUS + 0.006, RADIUS + 0.006, 0.34, 24, 1, true), mat(color, { roughness: 0.95 }), rig, [0, 0.66, 0]);
    band.material.side = THREE.DoubleSide;
    const carve = mat('#a8865c', { roughness: 1 });
    for (const y of [0.84, 0.48]) mesh(new THREE.TorusGeometry(RADIUS + 0.008, 0.02, 6, 28), carve, rig, [0, y, 0], [Math.PI / 2, 0, 0]);
    const inlay = new THREE.MeshBasicMaterial({ color: new THREE.Color('#3fd0c4').multiplyScalar(1.5), toneMapped: false });
    const eyes = [-1, 1].map((s) => mesh(sphere(0.038, 12, 8), inlay, rig, [s * 0.1, EYE_Y, frontZ(EYE_Y, 0.96)]));
    for (const e of eyes) { e.scale.z = 0.5; e.castShadow = false; }
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2;
      const tuft = mesh(sphere(0.085 + (k % 3) * 0.02, 10, 8), mat(k % 2 ? '#6f9a3c' : '#7fae45', { roughness: 1 }), rig, [Math.cos(a) * 0.12, TOP + 0.24, Math.sin(a) * 0.12]);
      tuft.scale.y = 0.5;
    }
    const mouth = mesh(new THREE.BoxGeometry(0.09, 0.018, 0.01), carve, rig, [0, MOUTH_Y, frontZ(MOUTH_Y, 0.99)]);
    mouth.visible = false;
    return { eyes, mouth };
  },
  // Abyss: a glossy dark diver (sheet-abyss.png): a deep-navy body with a sheen, a glowing band in
  // the player's color, two soft glowing eyes and a little lamp on the forehead, so in the dark
  // you can always see your partner coming. Unlit glow (MeshBasic), so it needs no lights
  abyss(rig, color) {
    mesh(new THREE.CapsuleGeometry(RADIUS, BODY, 8, 24), mat('#0b2236', { roughness: 0.25, metalness: 0.2 }), rig, [0, CENTER, 0]);
    const glow = (c, k = 1.6) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false });
    const band = mesh(new THREE.TorusGeometry(RADIUS + 0.01, 0.03, 8, 36), glow(color, 1.4), rig, [0, 0.62, 0], [Math.PI / 2, 0, 0]);
    band.castShadow = false;
    const ring = mesh(new THREE.TorusGeometry(RADIUS + 0.006, 0.012, 6, 36), glow('#3ff0d0', 1.2), rig, [0, NECK_Y, 0], [Math.PI / 2, 0, 0]);
    ring.castShadow = false;
    const eyeMat = glow('#bffcff', 1.5);
    const eyes = [-1, 1].map((s) => mesh(sphere(0.034, 12, 8), eyeMat, rig, [s * 0.095, EYE_Y, frontZ(EYE_Y, 0.97)]));
    for (const e of eyes) { e.scale.z = 0.5; e.castShadow = false; }
    const lamp = mesh(sphere(0.05, 12, 8), glow(color, 1.8), rig, [0, TOP + 0.12, frontZ(TOP + 0.12, 0.85)]);
    lamp.castShadow = false;
    const mouth = mesh(new THREE.BoxGeometry(0.08, 0.016, 0.01), eyeMat, rig, [0, MOUTH_Y, frontZ(MOUTH_Y, 0.99)]);
    mouth.visible = false;
    return { eyes, mouth };
  },
  // Clinic: a 1961 volunteer (sheet-clinic.png): a glossy body in scrubs of the player's color,
  // a white surgical mask over the lower face (it puffs while they talk), round navy eyes, and a
  // chrome head mirror on a white band
  clinic(rig, color) {
    mesh(new THREE.CapsuleGeometry(RADIUS, BODY, 8, 24), mat(color, { roughness: 0.35 }), rig, [0, CENTER, 0]);
    const white = mat('#f7f4ec', { roughness: 0.8 });
    // the V-neck of the scrubs: a pale collar line
    mesh(new THREE.TorusGeometry(RADIUS + 0.004, 0.012, 6, 32), mat(new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.45).getStyle(), { roughness: 0.6 }), rig, [0, 0.9, 0], [Math.PI / 2, 0, 0]);
    // the mask: a curved band over the front, with two pleats and ear loops
    const maskGeo = new THREE.CylinderGeometry(RADIUS + 0.012, RADIUS + 0.012, 0.15, 24, 1, true, Math.PI * 0.62, Math.PI * 0.76);
    const mask = mesh(maskGeo, white, rig, [0, MOUTH_Y + 0.005, 0]);
    mask.material.side = THREE.DoubleSide;
    for (const y of [-0.03, 0.03]) mesh(new THREE.CylinderGeometry(RADIUS + 0.016, RADIUS + 0.016, 0.008, 24, 1, true, Math.PI * 0.64, Math.PI * 0.72), mat('#d8d2c4', { roughness: 0.8 }), rig, [0, MOUTH_Y + 0.005 + y, 0]);
    const ink = new THREE.MeshBasicMaterial({ color: '#22385a' });
    const eyes = [-1, 1].map((sx) => mesh(sphere(0.034, 12, 8), ink, rig, [sx * 0.1, EYE_Y + 0.02, frontZ(EYE_Y + 0.02, 0.97)]));
    for (const e of eyes) { e.scale.z = 0.5; e.castShadow = false; }
    // the head mirror: a white band round the top and a chrome disc over the forehead
    mesh(new THREE.TorusGeometry(RADIUS - 0.02, 0.018, 6, 32), white, rig, [0, TOP + 0.1, 0], [Math.PI / 2 - 0.12, 0, 0]);
    const chrome = mat('#e6eaec', { metalness: 1, roughness: 0.15 });
    const disc = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.012, 24), chrome, rig, [0.06, TOP + 0.16, frontZ(TOP + 0.16, 0.95) - 0.02], [Math.PI / 2 - 0.3, 0, 0]);
    disc.castShadow = false;
    mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 16), mat('#22385a'), rig, [0.06, TOP + 0.16, frontZ(TOP + 0.16, 0.95) - 0.03], [-0.3, 0, 0]);
    // the mouth is under the mask: it puffs the mask out while talking
    const mouth = mesh(new THREE.SphereGeometry(0.05, 10, 8), white, rig, [0, MOUTH_Y, frontZ(MOUTH_Y, 1.02)], null, [1.4, 0.6, 0.5]);
    mouth.visible = false;
    return { eyes, mouth };
  },
  // Comic: a pop-art blob straight off a printed page (sheet-comic.png): flat two-tone color with a
  // thick black ink outline, big googly eyes (white with a black pupil and a ring of ink), and a
  // printed shine on the shoulder
  comic(rig, color) {
    mesh(new THREE.CapsuleGeometry(RADIUS, BODY, 6, 20), toonMat(color), rig, [0, CENTER, 0]);
    const hull = mesh(new THREE.CapsuleGeometry(RADIUS + 0.026, BODY + 0.01, 6, 20), wbInk, rig, [0, CENTER, 0]);
    hull.castShadow = false;
    const shine = mesh(new THREE.CapsuleGeometry(0.03, 0.22, 4, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }), rig, [-0.17, 1.25, frontZ(1.25, 0.86)], [0, -0.5, 0.25]);
    shine.castShadow = false;
    const white = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const black = new THREE.MeshBasicMaterial({ color: '#111111' });
    const eyes = [-1, 1].map((sx) => {
      const g = new THREE.Group();
      g.position.set(sx * 0.1, EYE_Y + 0.03, frontZ(EYE_Y + 0.03, 0.92));
      g.rotation.z = Math.PI / 2;
      rig.add(g);
      mesh(sphere(0.072, 16, 12), black, g, null, null, [1, 1, 0.5]);
      mesh(sphere(0.06, 16, 12), white, g, [0, 0, FRONT * 0.008], null, [1, 1, 0.5]);
      mesh(sphere(0.028, 12, 8), black, g, [0.008, sx * 0.012, FRONT * 0.03], null, [1, 1, 0.5]);
      for (const c of g.children) c.castShadow = false;
      return g;
    });
    const mouth = mesh(sphere(0.045, 12, 8), black, rig, [0, MOUTH_Y - 0.02, frontZ(MOUTH_Y - 0.02, 0.98)], null, [1.2, 0.6, 0.4]);
    mouth.visible = false;
    return { eyes, mouth };
  },
  // Jet Cabin: a red-eye passenger (sheet-cabin.png). A smooth satin blob in their own color, a
  // fleecy neck pillow in a pastel, and a navy sleep mask pushed up on the forehead (with little
  // stitched lashes on it)
  cabin(rig, color) {
    mesh(new THREE.CapsuleGeometry(RADIUS, BODY, 8, 24), mat(color, { roughness: 0.5 }), rig, [0, CENTER, 0]);
    const pastels = ['#ffc7a8', '#b8dcff', '#bfe8c9', '#f6d9ff', '#fff0a8'];
    const pick = pastels[[...String(color)].reduce((a, ch) => a + ch.charCodeAt(0), 0) % pastels.length];
    const arc = Math.PI * 1.55;
    mesh(new THREE.TorusGeometry(RADIUS, 0.085, 12, 28, arc), mat(pick, { roughness: 0.95 }), rig, [0, NECK_Y - 0.02, 0], [Math.PI / 2, 0, Math.PI / 2 - arc / 2]); // the gap at the front
    const navy = mat('#1e3557', { roughness: 0.6 });
    mesh(new THREE.TorusGeometry(RADIUS - 0.004, 0.014, 6, 32), navy, rig, [0, TOP + 0.05, 0], [Math.PI / 2 + 0.12, 0, 0]);
    mesh(new THREE.BoxGeometry(0.3, 0.09, 0.05), navy, rig, [0, TOP + 0.07, frontZ(TOP + 0.07, 0.96)], [0.35, 0, 0]);
    const white = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    for (const sx of [-1, 1]) {
      const lash = mesh(new THREE.TorusGeometry(0.03, 0.006, 4, 10, Math.PI), white, rig, [sx * 0.07, TOP + 0.06, frontZ(TOP + 0.06, 0.96) + FRONT * 0.03], [0.35, 0, Math.PI]);
      lash.castShadow = false;
    }
    const ink = new THREE.MeshBasicMaterial({ color: '#18202c' });
    const eyes = [-1, 1].map((sx) => mesh(sphere(0.034, 12, 8), ink, rig, [sx * 0.1, EYE_Y, frontZ(EYE_Y, 0.97)]));
    for (const e of eyes) { e.scale.z = 0.5; e.castShadow = false; }
    const mouth = mesh(sphere(0.04, 12, 8), ink, rig, [0, MOUTH_Y, frontZ(MOUTH_Y, 0.98)], null, [1.2, 0.6, 0.4]);
    mouth.visible = false;
    return { eyes, mouth };
  },
  // Sky Crew: cabin crew on a sunny morning flight (design/maps/16-tray-tables-up.md). A smooth blob
  // in their own color wearing a sky-blue uniform jacket, a coral neckerchief tied at the front, a
  // little sky-blue pillbox hat with a gold band, and gold wings on the chest
  crew(rig, color) {
    mesh(new THREE.CapsuleGeometry(RADIUS, BODY, 8, 24), mat(color, { roughness: 0.5 }), rig, [0, CENTER, 0]);
    const sky = mat('#2d7fc9', { roughness: 0.55 });
    const coral = mat('#ff7f6b', { roughness: 0.7 });
    const gold = mat('#e0b85a', { roughness: 0.3, metalness: 0.6 });
    mesh(new THREE.CylinderGeometry(RADIUS + 0.012, RADIUS + 0.02, 0.62, 28, 1, true), mat('#2d7fc9', { roughness: 0.55, side: THREE.DoubleSide }), rig, [0, 0.5, 0]);
    mesh(new THREE.TorusGeometry(RADIUS + 0.01, 0.045, 10, 28), coral, rig, [0, NECK_Y - 0.04, 0], [Math.PI / 2, 0, 0]);
    mesh(new THREE.ConeGeometry(0.07, 0.16, 8), coral, rig, [0.06, NECK_Y - 0.13, frontZ(NECK_Y - 0.13, 0.98)], [Math.PI, 0, 0.35]);
    mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.1, 22), sky, rig, [0, TOP + 0.03, 0.02], [-0.12, 0, 0]);
    mesh(new THREE.TorusGeometry(0.155, 0.012, 6, 24), gold, rig, [0, TOP + 0.0, 0.02], [Math.PI / 2 - 0.12, 0, 0]);
    mesh(new THREE.BoxGeometry(0.14, 0.025, 0.02), gold, rig, [-0.12, 0.98, frontZ(0.98, 1.0)]);
    const ink = new THREE.MeshBasicMaterial({ color: '#1d2b3a' });
    const eyes = [-1, 1].map((sx) => mesh(sphere(0.034, 12, 8), ink, rig, [sx * 0.1, EYE_Y, frontZ(EYE_Y, 0.97)]));
    for (const e of eyes) { e.scale.z = 0.5; e.castShadow = false; }
    const mouth = mesh(sphere(0.04, 12, 8), ink, rig, [0, MOUTH_Y, frontZ(MOUTH_Y, 0.98)], null, [1.2, 0.6, 0.4]);
    mouth.visible = false;
    return { eyes, mouth };
  },
  // Corner Supermarket: the opening crew at Tuttle's Megamart (design/maps/17-aisle-nine.md). A
  // smooth blob in the shop's green apron, its bib and straps, a white name badge and a paper cap
  // with a green band; the player's own color shows at the sides, the back and the head
  market(rig, color) {
    mesh(new THREE.CapsuleGeometry(RADIUS, BODY, 8, 28), mat(color, { roughness: 0.75 }), rig, [0, CENTER, 0]);
    const green = new THREE.MeshStandardMaterial({ color: '#1f9d55', roughness: 0.9, side: THREE.DoubleSide }), dark = mat('#14703c', { roughness: 0.9 }), white = mat('#ebe7db', { roughness: 0.9 });
    // cylinder angles start at +z and turn toward +x: the front of the figure is FRONT * z
    const mid = FRONT > 0 ? 0 : Math.PI, wrapAt = (r, h, y, wide, m) => mesh(new THREE.CylinderGeometry(r, r, h, 30, 1, true, mid - wide / 2, wide), m, rig, [0, y, 0]);
    wrapAt(RADIUS + 0.014, 0.5, 0.52, 3.5, green); // the skirt
    wrapAt(RADIUS + 0.014, 0.3, 0.92, 1.5, green); // the bib
    mesh(new THREE.CylinderGeometry(RADIUS + 0.018, RADIUS + 0.018, 0.05, 30, 1, true), new THREE.MeshStandardMaterial({ color: '#14703c', roughness: 0.9, side: THREE.DoubleSide }), rig, [0, 0.76, 0]); // the tie
    wrapAt(RADIUS + 0.02, 0.15, 0.5, 0.8, new THREE.MeshStandardMaterial({ color: '#188048', roughness: 0.9, side: THREE.DoubleSide })); // the pocket
    mesh(new THREE.BoxGeometry(0.15, 0.065, 0.014), white, rig, [0.11, 0.97, frontZ(0.97, 1.0) + FRONT * -0.008], [0, FRONT * 0.34, 0]);
    mesh(new THREE.BoxGeometry(0.1, 0.012, 0.014), dark, rig, [0.112, 0.97, frontZ(0.97, 1.0) + FRONT * -0.004], [0, FRONT * 0.34, 0]);
    mesh(new THREE.CylinderGeometry(0.2, 0.185, 0.1, 28), white, rig, [0, TOP + 0.0, 0]);
    mesh(new THREE.CylinderGeometry(0.189, 0.189, 0.035, 28), mat('#1f9d55', { roughness: 0.9 }), rig, [0, TOP - 0.035, 0]);
    const ink = new THREE.MeshBasicMaterial({ color: '#1d2430' });
    const eyes = [-1, 1].map((sx) => mesh(sphere(0.036, 14, 10), ink, rig, [sx * 0.1, EYE_Y, frontZ(EYE_Y, 0.97)]));
    for (const e of eyes) { e.scale.z = 0.5; e.castShadow = false; }
    const mouth = mesh(sphere(0.04, 12, 8), ink, rig, [0, MOUTH_Y, frontZ(MOUTH_Y, 0.98)], null, [1.2, 0.6, 0.4]);
    mouth.visible = false;
    return { eyes, mouth };
  },
  // Starry Tilework: travelers and tilemakers at the House of the Open Flower
  // (design/maps/18-guest-star.md). A smooth ceramic blob with a sash of star tiles and a wound
  // cloth hat with one glazed bead; the player's own color is the body and the bead
  startile(rig, color) {
    mesh(new THREE.CapsuleGeometry(RADIUS, BODY, 8, 28), mat(color, { roughness: 0.55 }), rig, [0, CENTER, 0]);
    const cobalt = mat('#1d439c', { roughness: 0.6 }), cream = mat('#e9dcbf', { roughness: 0.9 }), saff = mat('#e3a02c', { roughness: 0.6 });
    mesh(new THREE.CylinderGeometry(RADIUS + 0.014, RADIUS + 0.014, 0.17, 30, 1, true), cobalt, rig, [0, 0.66, 0]);
    for (const y of [0.565, 0.755]) mesh(new THREE.TorusGeometry(RADIUS + 0.01, 0.012, 8, 30), saff, rig, [0, y, 0], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5; mesh(sphere(0.034, 12, 8), i % 2 ? saff : cream, rig, [Math.sin(a) * (RADIUS + 0.012), 0.66, Math.cos(a) * (RADIUS + 0.012)], null, [1, 1, 0.5]); }
    // a floppy tilemaker's cap with a star pinned to it
    mesh(sphere(0.29, 24, 14), cobalt, rig, [0.03, TOP + 0.265, 0.01], [0, 0, -0.1], [1, 0.36, 1]);
    mesh(new THREE.TorusGeometry(0.215, 0.028, 8, 28), cream, rig, [0, TOP + 0.195, 0], [Math.PI / 2, 0, 0]);
    const pin = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 + Math.PI / 2, q = i % 2 ? 0.032 : 0.062; pin[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
    mesh(new THREE.ExtrudeGeometry(pin, { depth: 0.02, bevelEnabled: false }), saff, rig, [0.09, TOP + 0.25, FRONT * 0.295]);
    const ink = new THREE.MeshBasicMaterial({ color: '#151a30' });
    const eyes = [-1, 1].map((sx) => mesh(sphere(0.036, 14, 10), ink, rig, [sx * 0.1, EYE_Y, frontZ(EYE_Y, 0.97)]));
    for (const e of eyes) { e.scale.z = 0.5; e.castShadow = false; }
    const mouth = mesh(sphere(0.04, 12, 8), ink, rig, [0, MOUTH_Y, frontZ(MOUTH_Y, 0.98)], null, [1.2, 0.6, 0.4]);
    mouth.visible = false;
    return { eyes, mouth };
  },
  // Quiet Orbit: the crew of Station Heron (design/maps/19-sixteen-sunrises.md). A soft white suit with
  // bands in the player's color, a gray collar ring, a small pack and a wide dark visor with two eye lights
  orbit(rig, color) {
    const white = mat('#e9edee', { roughness: 0.75 }), band = mat(color, { roughness: 0.5 }), gray = mat('#8f999f', { roughness: 0.45, metalness: 0.3 });
    mesh(new THREE.CapsuleGeometry(RADIUS, BODY, 10, 32), white, rig, [0, CENTER, 0]);
    mesh(new THREE.CylinderGeometry(RADIUS + 0.01, RADIUS + 0.01, 0.13, 32, 1, true), band, rig, [0, 0.77, 0]);
    mesh(new THREE.CylinderGeometry(RADIUS + 0.01, RADIUS + 0.01, 0.04, 32, 1, true), band, rig, [0, 0.64, 0]);
    mesh(new THREE.TorusGeometry(RADIUS + 0.004, 0.036, 10, 32), gray, rig, [0, 0.96, 0], [Math.PI / 2, 0, 0]);
    mesh(new THREE.BoxGeometry(0.34, 0.44, 0.13), white, rig, [0, 0.72, -FRONT * 0.32]);
    mesh(new THREE.BoxGeometry(0.345, 0.05, 0.135), band, rig, [0, 0.9, -FRONT * 0.32]);
    mesh(new THREE.BoxGeometry(0.12, 0.05, 0.03), band, rig, [0.11, 0.5, FRONT * 0.285]);
    mesh(sphere(0.25, 30, 18), mat('#0d1826', { roughness: 0.18, metalness: 0.2 }), rig, [0, EYE_Y + 0.02, FRONT * 0.1], null, [1, 0.72, 0.95]);
    const lit = new THREE.MeshBasicMaterial({ color: '#bdf1ff' });
    const eyes = [-1, 1].map((sx) => mesh(sphere(0.03, 12, 10), lit, rig, [sx * 0.085, EYE_Y + 0.03, FRONT * 0.323], null, [0.75, 1.5, 0.5]));
    for (const e of eyes) e.castShadow = false;
    const mouth = mesh(sphere(0.035, 12, 8), lit, rig, [0, EYE_Y - 0.075, FRONT * 0.318], null, [1.2, 0.4, 0.3]);
    mouth.visible = false;
    return { eyes, mouth };
  },
  // Ugly Sweater: knitted from top to toe, in a patterned sweater of your color, with a bobble hat,
  // button eyes and mittens
  sweater(rig, color) {
    const wool = knitMat(color), cream = mat('#fff3dc', { roughness: 1 }), hat = mat(`#${new THREE.Color(color).multiplyScalar(0.62).getHexString()}`, { roughness: 1 }), button = mat('#2a1a22', { roughness: 0.4 });
    // stitches stay the same height from top to toe (a capsule's own texture stretches down the sides)
    const torso = new THREE.CapsuleGeometry(RADIUS, BODY, 10, 36), at = torso.attributes.position, uv = torso.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, at.getY(i) / (BODY + RADIUS * 2) + 0.5);
    mesh(torso, wool, rig, [0, CENTER, 0]);
    mesh(new THREE.SphereGeometry(RADIUS + 0.02, 36, 16, 0, Math.PI * 2, 0, Math.PI * 0.44), hat, rig, [0, EYE_Y + 0.12, 0], null, [1, 1.02, 1]);
    mesh(new THREE.CylinderGeometry(RADIUS + 0.045, RADIUS + 0.045, 0.13, 36), cream, rig, [0, EYE_Y + 0.17, 0]);
    for (const y of [0.105, 0.235]) mesh(new THREE.TorusGeometry(RADIUS + 0.02, 0.026, 8, 36), cream, rig, [0, EYE_Y + y, 0], [Math.PI / 2, 0, 0]);
    mesh(new THREE.IcosahedronGeometry(0.115, 2), cream, rig, [0, EYE_Y + 0.51, 0]);
    for (const s of [-1, 1]) mesh(sphere(0.085, 16, 12), cream, rig, [s * 0.36, 0.72, FRONT * 0.06], null, [0.85, 1.1, 0.95]);
    const eyes = [-1, 1].map((sx) => { const e = mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.022, 22), button, rig, [sx * 0.1, EYE_Y - 0.03, FRONT * 0.287], [Math.PI / 2, 0, 0]); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.025, 8), cream, e, [a * 0.014, 0, b * 0.014]).castShadow = false; e.castShadow = false; return e; });
    const mouth = mesh(sphere(0.04, 12, 8), mat('#8a2436'), rig, [0, EYE_Y - 0.14, FRONT * 0.295], null, [1.3, 0.5, 0.3]);
    mouth.visible = false;
    return { eyes, mouth };
  },
  // Old Growth: a trail crew volunteer (design/maps/20-slug-crossing.md). A rain jacket in the player's
  // color, a knit cap with a pom-pom, a chest strap, and a canvas pack with an amber bedroll on top
  forest(rig, color) {
    const coat = mat(color, { roughness: 0.75 }), cap = mat(color, { roughness: 1 }), canvas = mat('#6b7a4a', { roughness: 1 }), leather = mat('#5b3a22', { roughness: 0.8 }), cream = mat('#f4e6bf', { roughness: 1 }), amber = mat('#e8942e', { roughness: 0.8 }), skin = mat('#f0cfa6', { roughness: 0.8 });
    mesh(new THREE.CapsuleGeometry(RADIUS, BODY, 10, 32), coat, rig, [0, CENTER, 0]);
    mesh(sphere(0.235, 28, 16), skin, rig, [0, EYE_Y - 0.01, FRONT * 0.075], null, [0.96, 0.78, 0.95]);
    mesh(new THREE.SphereGeometry(RADIUS + 0.018, 32, 14, 0, Math.PI * 2, 0, Math.PI * 0.42), cap, rig, [0, EYE_Y + 0.07, 0], null, [1, 1.05, 1]);
    mesh(new THREE.TorusGeometry(RADIUS + 0.008, 0.042, 10, 32), cream, rig, [0, EYE_Y + 0.13, 0], [Math.PI / 2, 0, 0]);
    mesh(sphere(0.075, 14, 10), cream, rig, [0, EYE_Y + 0.42, 0]);
    mesh(new THREE.CylinderGeometry(RADIUS + 0.012, RADIUS + 0.012, 0.045, 32, 1, true), leather, rig, [0, 0.79, 0]);
    mesh(new THREE.BoxGeometry(0.075, 0.07, 0.03), mat('#e0b04a', { roughness: 0.35, metalness: 0.6 }), rig, [0, 0.79, FRONT * (RADIUS + 0.012)]);
    mesh(new THREE.BoxGeometry(0.4, 0.46, 0.2), canvas, rig, [0, 0.7, -FRONT * 0.36]);
    mesh(new THREE.BoxGeometry(0.3, 0.17, 0.06), leather, rig, [0, 0.62, -FRONT * 0.47]);
    mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.46, 18), amber, rig, [0, 1.0, -FRONT * 0.36], [0, 0, Math.PI / 2]);
    const dark = mat('#2c2018', { roughness: 0.4 });
    const eyes = [-1, 1].map((sx) => mesh(sphere(0.029, 12, 10), dark, rig, [sx * 0.085, EYE_Y + 0.01, FRONT * 0.293], null, [0.85, 1.2, 0.6]));
    for (const e of eyes) e.castShadow = false;
    const mouth = mesh(sphere(0.035, 12, 8), mat('#a04a38'), rig, [0, EYE_Y - 0.085, FRONT * 0.285], null, [1.3, 0.45, 0.3]);
    mouth.visible = false;
    return { eyes, mouth };
  },
  // Field Guide: a volunteer at the bird barn (design/maps/22-wing-it.md). A canvas apron with a pocket in
  // the player's color, a headband with a feather in it, and one long leather glove
  fieldguide(rig, color) {
    const cloth = mat(color, { roughness: 0.85 }), canvas = mat('#f4ead0', { roughness: 1 }), leather = mat('#8c5e3b', { roughness: 0.75 }), rust = mat('#a93f27', { roughness: 0.8 }), dark = mat('#2f3c46', { roughness: 0.35 });
    mesh(new THREE.CapsuleGeometry(RADIUS, BODY, 10, 32), cloth, rig, [0, CENTER, 0]);
    const wrap = (r, h, a, m, y) => mesh(new THREE.CylinderGeometry(r, r + 0.012, h, 26, 1, true, Math.PI - a, a * 2), m, rig, [0, y, 0]);
    canvas.side = THREE.DoubleSide; wrap(RADIUS + 0.012, 0.6, 1.25, canvas, 0.58); wrap(RADIUS + 0.012, 0.16, 0.62, canvas, 0.95);
    const pocket = mat(color, { roughness: 0.7 }); pocket.side = THREE.DoubleSide; wrap(RADIUS + 0.024, 0.2, 0.5, pocket, 0.52);
    mesh(new THREE.TorusGeometry(RADIUS + 0.008, 0.017, 8, 32), leather, rig, [0, 0.86, 0], [Math.PI / 2, 0, 0]);
    mesh(new THREE.TorusGeometry(RADIUS * 0.94, 0.032, 10, 32), canvas, rig, [0, EYE_Y + 0.16, 0], [Math.PI / 2, 0, 0]);
    const plume = mesh(sphere(0.06, 14, 10), rust, rig, [0.2, EYE_Y + 0.33, -FRONT * 0.13], [0.35, 0, -0.35], [0.5, 2.9, 0.18]); mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.38, 6), canvas, plume, [0, 0, 0]).scale.set(2, 0.32, 5.5);
    mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.2, 16), leather, rig, [0.35, 0.8, FRONT * 0.08], [0.35, 0, 0.2]); mesh(sphere(0.082, 16, 12), leather, rig, [0.365, 0.68, FRONT * 0.115], null, [0.85, 1.05, 1]);
    mesh(sphere(0.07, 14, 10), cloth, rig, [-0.345, 0.72, FRONT * 0.06], null, [0.85, 1.1, 0.95]);
    const eyes = [-1, 1].map((sx) => mesh(sphere(0.03, 12, 10), dark, rig, [sx * 0.09, EYE_Y, FRONT * 0.285], null, [0.9, 1.25, 0.6]));
    for (const e of eyes) e.castShadow = false;
    for (const sx of [-1, 1]) mesh(sphere(0.034, 12, 8), mat('#f0a48c', { roughness: 1 }), rig, [sx * 0.155, EYE_Y - 0.075, FRONT * 0.252], null, [1, 0.6, 0.4]).castShadow = false;
    const mouth = mesh(sphere(0.036, 12, 8), rust, rig, [0, EYE_Y - 0.09, FRONT * 0.288], null, [1.3, 0.45, 0.3]);
    mouth.visible = false;
    return { eyes, mouth };
  },
  // Gaslight: a doctor's assistant (design/maps/23-take-with-tea.md). A top hat, a brass monocle with a
  // glowing lens, a cravat and brass buttons on a waistcoat in the player's color
  gaslight(rig, color) {
    const coat = mat(color, { roughness: 0.38 }), felt = mat('#2a1a22', { roughness: 0.7 }), band = mat(color, { roughness: 0.5 }), brass = mat('#d2a24c', { roughness: 0.28, metalness: 0.85 }), linen = mat('#f7eeda', { roughness: 0.8 }), ink = mat('#1c120d', { roughness: 0.3 });
    mesh(new THREE.CapsuleGeometry(RADIUS, BODY, 10, 36), coat, rig, [0, CENTER, 0]);
    mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.022, 40), felt, rig, [0, EYE_Y + 0.2, 0]); mesh(new THREE.TorusGeometry(0.4, 0.016, 8, 40), felt, rig, [0, EYE_Y + 0.205, 0], [Math.PI / 2, 0, 0]);
    mesh(new THREE.CylinderGeometry(0.256, 0.236, 0.23, 36), felt, rig, [0, EYE_Y + 0.325, 0]); mesh(new THREE.CylinderGeometry(0.247, 0.242, 0.075, 36, 1, true), band, rig, [0, EYE_Y + 0.25, 0]);
    mesh(new THREE.TorusGeometry(RADIUS + 0.004, 0.03, 10, 36), linen, rig, [0, 0.95, 0], [Math.PI / 2, 0, 0]);
    for (const s of [-1, 1]) mesh(sphere(0.055, 14, 10), linen, rig, [s * 0.058, 0.94, FRONT * 0.315], [0, 0, s * 0.25], [1.15, 0.72, 0.5]); mesh(sphere(0.026, 12, 8), brass, rig, [0, 0.94, FRONT * 0.336]);
    for (const y of [0.8, 0.66, 0.52]) mesh(sphere(0.024, 12, 10), brass, rig, [0, y, FRONT * (RADIUS + 0.002)], null, [1, 1, 0.6]);
    for (const s of [-1, 1]) mesh(sphere(0.07, 14, 10), linen, rig, [s * 0.35, 0.7, FRONT * 0.06], null, [0.85, 1.1, 0.95]);
    const lens = new THREE.MeshBasicMaterial({ color: '#8dffc0' });
    mesh(new THREE.TorusGeometry(0.066, 0.013, 10, 28), brass, rig, [0.1, EYE_Y, FRONT * 0.286], [0, -FRONT * -0.33, 0]); const glow = mesh(new THREE.CircleGeometry(0.06, 24), lens, rig, [0.1, EYE_Y, FRONT * 0.286], [0, Math.PI - 0.33, 0]); glow.castShadow = false;
    { const pts = Array.from({ length: 12 }, (_, i) => { const k = i / 11; return new THREE.Vector3(0.16 + Math.sin(k * Math.PI) * 0.13, EYE_Y - 0.03 - k * 0.42, FRONT * (0.27 + Math.sin(k * Math.PI) * -0.02 + k * 0.03)); }); mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, 0.006, 6), brass, rig, [0, 0, 0]).castShadow = false; }
    const eyes = [-1, 1].map((sx) => mesh(sphere(0.031, 12, 10), ink, rig, [sx * 0.1, EYE_Y, FRONT * (sx > 0 ? 0.3 : 0.283)], null, [0.85, 1.25, 0.6]));
    for (const e of eyes) e.castShadow = false;
    const mouth = mesh(sphere(0.036, 12, 8), mat('#7d1830'), rig, [0, EYE_Y - 0.11, FRONT * 0.285], null, [1.3, 0.45, 0.3]);
    mouth.visible = false;
    return { eyes, mouth };
  },
  // Neon Rain: a courier on a wet night in 2088 (design/maps/24-afterimage.md). A tall-collared jacket with a
  // slipped, two-tone print, chrome cheek plates, a light-bar visor with two lit eyes, and glowing piping
  neon(rig, color) {
    const base = new THREE.Color(color), hex = (c) => `#${c.getHexString()}`, lit = (c, k = 1.35) => { const o = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) }); o.toneMapped = false; return o; };
    const skin = mat(color, { roughness: 0.34, metalness: 0.08 }), jacket = mat('#17102a', { roughness: 0.42, metalness: 0.15 }), panel = mat(hex(base.clone().lerp(new THREE.Color('#0b0614'), 0.45)), { roughness: 0.4 }), chrome = mat('#dfe6f5', { roughness: 0.16, metalness: 0.95 }), acid = lit('#f2ff2b', 1.1), glow = lit(hex(base.clone().lerp(new THREE.Color('#ffffff'), 0.12)), 1.5), visor = mat('#07040f', { roughness: 0.12, metalness: 0.6 });
    mesh(new THREE.CapsuleGeometry(RADIUS, BODY, 10, 36), skin, rig, [0, CENTER, 0]);
    // the jacket: boxy, cropped, one sleeve panel in the player's color, and a collar up to the ears
    const cut = [[0.31, 0.34], [0.35, 0.36], [0.365, 0.6], [0.35, 0.86], [0.325, 0.96]].map(([r, y]) => new THREE.Vector2(r, y));
    mesh(new THREE.LatheGeometry(cut, 36), jacket, rig); mesh(new THREE.LatheGeometry(cut.map((v) => new THREE.Vector2(v.x + 0.004, v.y)), 10, Math.PI * 0.62, Math.PI * 0.34), panel, rig);
    const collar = mesh(new THREE.CylinderGeometry(0.375, 0.325, 0.2, 30, 1, true, 0.62, Math.PI * 2 - 1.24), new THREE.MeshStandardMaterial({ color: '#17102a', roughness: 0.42, side: THREE.DoubleSide }), rig, [0, 1.03, 0], [0, Math.PI, 0]); void collar;
    const rim = (r, y, a, len, m, tube = 0.011) => { const o = mesh(new THREE.TorusGeometry(r, tube, 6, 40, len), m, rig, [0, y, 0], [-Math.PI / 2, 0, a]); o.castShadow = false; return o; };
    rim(0.376, 1.13, Math.PI / 2 + 0.62, Math.PI * 2 - 1.24, glow); rim(0.357, 0.36, 0, Math.PI * 2, glow, 0.014);
    for (const [y, w] of [[0.8, 0.13], [0.74, 0.08]]) mesh(new THREE.BoxGeometry(w, 0.022, 0.01), acid, rig, [0.14, y, FRONT * 0.33], [0, 0.42, 0]).castShadow = false;
    mesh(new THREE.BoxGeometry(0.012, 0.5, 0.012), acid, rig, [0, 0.64, FRONT * 0.362]).castShadow = false;
    // chrome: cheeks, one ear, and an antenna
    for (const s of [-1, 1]) mesh(sphere(0.085, 14, 10), chrome, rig, [s * 0.235, EYE_Y - 0.09, FRONT * 0.165], [0, 0, s * 0.3], [0.5, 1.05, 0.9]);
    mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.05, 20), chrome, rig, [0.305, EYE_Y + 0.03, 0], [0, 0, Math.PI / 2]); mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.3, 8), chrome, rig, [0.32, EYE_Y + 0.2, 0.02], [0.16, 0, -0.1]); mesh(sphere(0.022, 10, 8), acid, rig, [0.335, EYE_Y + 0.36, 0.045]).castShadow = false;
    // the visor: dark glass right round the face, with a lit edge
    mesh(new THREE.CylinderGeometry(0.313, 0.313, 0.17, 30, 1, true, Math.PI - 1.12, 2.24), new THREE.MeshStandardMaterial({ color: '#07040f', roughness: 0.12, metalness: 0.6, side: THREE.DoubleSide }), rig, [0, EYE_Y + 0.005, 0]); void visor;
    for (const y of [EYE_Y + 0.093, EYE_Y - 0.083]) { const o = mesh(new THREE.TorusGeometry(0.314, 0.008, 6, 30, 2.24), glow, rig, [0, y, 0], [-Math.PI / 2, 0, Math.PI / 2 - 1.12]); o.castShadow = false; }
    const eyes = [-1, 1].map((sx) => mesh(new THREE.BoxGeometry(0.052, 0.082, 0.012), lit('#eafcff', 1.5), rig, [sx * 0.092, EYE_Y + 0.004, FRONT * 0.309], [0, sx * -0.3, 0]));
    for (const e of eyes) e.castShadow = false;
    const mouth = mesh(new THREE.BoxGeometry(0.1, 0.03, 0.012), lit('#ff2e88', 1.4), rig, [0, EYE_Y - 0.13, FRONT * 0.303]);
    mouth.castShadow = false; mouth.visible = false;
    return { eyes, mouth };
  },
  // Rookie Card: a kid on a very small team (design/maps/25-the-long-time-out.md). A tank-top jersey in the player's color
  // with white piping and a number front and back, a terry headband, wristbands and white high-tops with a colored cuff
  rookie(rig, color, id) {
    const base = new THREE.Color(color), skin = mat(color, { roughness: 0.62 }), shirt = mat(`#${base.clone().lerp(new THREE.Color('#ffffff'), 0.86).getHexString()}`, { roughness: 0.92 }), trim = mat(`#${base.clone().lerp(new THREE.Color('#1c1a36'), 0.55).getHexString()}`, { roughness: 0.9 }), shorts = mat(`#${base.clone().lerp(new THREE.Color('#1c1a36'), 0.35).getHexString()}`, { roughness: 0.95 }), white = mat('#fbf7ee', { roughness: 0.75 }), ink = mat('#1c1a36', { roughness: 0.35 });
    mesh(new THREE.CapsuleGeometry(RADIUS, BODY, 10, 36), skin, rig, [0, CENTER, 0]);
    const turn = (pts, m) => mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 36), m, rig), hoop = (r, y, tube, m) => mesh(new THREE.TorusGeometry(r, tube, 8, 40), m, rig, [0, y, 0], [Math.PI / 2, 0, 0]);
    turn([[0.309, 0.42], [0.322, 0.46], [0.318, 0.7], [0.312, 0.9], [0.303, 0.955]], shirt); hoop(0.307, 0.95, 0.013, trim); hoop(0.32, 0.44, 0.013, trim);
    turn([[0.31, 0.16], [0.362, 0.17], [0.352, 0.3], [0.316, 0.435]], shorts); hoop(0.36, 0.178, 0.011, white);
    // the number: whichever two digits belong to this character, five fingers or fewer
    const n = [...String(id ?? color)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7), number = `${1 + (n % 5)}${Math.floor(n / 5) % 6}`, key = `${color}|${number}`;
    if (!jerseys.has(key)) { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const draw = () => { g.clearRect(0, 0, 256, 256); g.font = '190px Graduate, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 20; g.lineJoin = 'round'; g.strokeStyle = '#ffffff'; g.strokeText(number, 128, 138); g.fillStyle = `#${trim.color.getHexString()}`; g.fillText(number, 128, 138); }; draw(); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; document.fonts?.load?.('190px Graduate').then(() => { draw(); map.needsUpdate = true; }).catch(() => {}); jerseys.set(key, new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 })); }
    for (const a of [Math.PI, 0]) { const o = mesh(new THREE.CylinderGeometry(0.3225, 0.3265, 0.32, 20, 1, true, a - 0.5, 1.0), jerseys.get(key), rig, [0, 0.69, 0]); o.castShadow = false; }
    hoop(0.291, EYE_Y + 0.135, 0.034, white); mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 36, 1, true), trim, rig, [0, EYE_Y + 0.135, 0]).scale.set(1.09, 1, 1.09);
    for (const s of [-1, 1]) {
      mesh(sphere(0.085, 16, 12), skin, rig, [s * 0.365, 0.62, FRONT * 0.05], null, [0.8, 1.1, 0.95]); mesh(new THREE.CylinderGeometry(0.068, 0.072, 0.05, 18), white, rig, [s * 0.36, 0.71, FRONT * 0.045], [0, 0, s * 0.12]);
      mesh(sphere(0.115, 18, 12), white, rig, [s * 0.135, 0.055, FRONT * 0.12], null, [0.9, 0.55, 1.45]); mesh(new THREE.CylinderGeometry(0.082, 0.09, 0.11, 18), white, rig, [s * 0.135, 0.12, FRONT * 0.03]); mesh(new THREE.TorusGeometry(0.083, 0.014, 6, 20), shorts, rig, [s * 0.135, 0.165, FRONT * 0.03], [Math.PI / 2, 0, 0]);
    }
    const eyes = [-1, 1].map((sx) => mesh(sphere(0.032, 14, 10), ink, rig, [sx * 0.095, EYE_Y - 0.01, FRONT * 0.284], null, [0.9, 1.3, 0.6]));
    for (const e of eyes) e.castShadow = false;
    for (const s of [-1, 1]) mesh(sphere(0.034, 12, 8), mat(`#${base.clone().lerp(new THREE.Color('#ff6a5a'), 0.45).getHexString()}`, { roughness: 1 }), rig, [s * 0.16, EYE_Y - 0.085, FRONT * 0.25], null, [1, 0.6, 0.4]).castShadow = false;
    const mouth = mesh(sphere(0.036, 12, 8), mat('#7a1f2b'), rig, [0, EYE_Y - 0.12, FRONT * 0.284], null, [1.3, 0.45, 0.3]);
    mouth.visible = false;
    return { eyes, mouth };
  },
  // Linen Postcard: a traveler through time (design/maps/26-back-by-noon.md). A long duster coat in the player's color, open in
  // front over a cream shirt, a knitted scarf with a tail, a satchel on a strap, a flat traveling cap with goggles pushed up on it
  postcard(rig, color) {
    const base = new THREE.Color(color), tone = (c, k) => `#${base.clone().lerp(new THREE.Color(c), k).getHexString()}`;
    const skin = mat(color, { roughness: 0.6 }), coat = new THREE.MeshStandardMaterial({ color: tone('#3b2a20', 0.42), roughness: 0.92, side: THREE.DoubleSide }), hem = mat(tone('#24180f', 0.62), { roughness: 0.92 }), ink = mat('#2a1e18', { roughness: 0.35 }), cream = mat('#f3e6c8', { roughness: 0.95 }), leather = mat('#7a4a26', { roughness: 0.7 }), brass = mat('#d9a441', { roughness: 0.35, metalness: 0.55 }), glass = mat('#2f6f78', { roughness: 0.25 });
    const scarf = mat(`#${base.clone().offsetHSL(0.5, 0.05, 0.08).getHexString()}`, { roughness: 0.98 }), turn = (pts, m, from = 0, len = Math.PI * 2) => mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 36, from, len), m, rig);
    mesh(new THREE.CapsuleGeometry(RADIUS, BODY, 10, 36), skin, rig, [0, CENTER, 0]);
    turn([[0.306, 0.4], [0.314, 0.6], [0.306, 0.93]], cream);
    // the coat, open down the front (the front is -z), wider at the bottom
    const open = 0.34, from = Math.PI + open / 2, len = Math.PI * 2 - open;
    turn([[0.415, 0.13], [0.385, 0.32], [0.342, 0.56], [0.336, 0.78], [0.318, 0.955]], coat, from, len); turn([[0.419, 0.13], [0.414, 0.17]], hem, from, len);
    mesh(new THREE.TorusGeometry(0.343, 0.017, 8, 40), leather, rig, [0, 0.55, 0], [Math.PI / 2, 0, 0]); mesh(new THREE.BoxGeometry(0.07, 0.055, 0.014), brass, rig, [0, 0.55, FRONT * 0.356]);
    // the scarf: twice around, one end hanging
    for (const [r, y, tube] of [[0.306, 0.975, 0.046], [0.3, 1.035, 0.04]]) mesh(new THREE.TorusGeometry(r, tube, 10, 40), scarf, rig, [0, y, 0], [Math.PI / 2 + 0.05, 0, 0]);
    mesh(new THREE.BoxGeometry(0.1, 0.3, 0.032), scarf, rig, [0.13, 0.83, FRONT * 0.325], [FRONT * -0.06, -0.36, 0.08]); for (const x of [-0.034, 0, 0.034]) mesh(new THREE.BoxGeometry(0.018, 0.05, 0.02), cream, rig, [0.118 + x, 0.66, FRONT * 0.34], [0, -0.36, 0.08]);
    // the satchel on the other hip, and its strap
    const strap = mesh(new THREE.TorusGeometry(0.352, 0.014, 6, 44), leather, rig, [0, 0.74, 0], [Math.PI / 2, 0.72, 0]); strap.scale.set(1.12, 1, 1);
    const bag = new THREE.Group(); bag.position.set(-0.4, 0.46, FRONT * 0.03); bag.rotation.y = Math.PI / 2; rig.add(bag);
    mesh(new THREE.BoxGeometry(0.26, 0.2, 0.09), leather, bag); mesh(new THREE.BoxGeometry(0.27, 0.11, 0.1), mat('#93602f', { roughness: 0.7 }), bag, [0, 0.055, 0]); mesh(new THREE.BoxGeometry(0.035, 0.05, 0.11), brass, bag, [0, -0.005, 0]);
    // sleeves, hands and boots
    for (const s of [-1, 1]) { const arm = mesh(new THREE.CapsuleGeometry(0.07, 0.24, 6, 14), coat, rig, [s * 0.365, 0.72, FRONT * 0.02], [0, 0, s * 0.2]); void arm; mesh(sphere(0.068, 14, 10), skin, rig, [s * 0.405, 0.535, FRONT * 0.03]); mesh(sphere(0.115, 18, 12), leather, rig, [s * 0.135, 0.055, FRONT * 0.1], null, [0.92, 0.6, 1.4]); }
    // the cap, with goggles on it
    mesh(new THREE.CylinderGeometry(0.309, 0.313, 0.1, 40), hem, rig, [0, EYE_Y + 0.14, 0]); mesh(sphere(0.33, 32, 18), coat, rig, [0, EYE_Y + 0.215, FRONT * 0.012], [FRONT * -0.1, 0, 0], [1.08, 0.52, 1.1]); mesh(sphere(0.026, 10, 8), hem, rig, [0, EYE_Y + 0.39, 0], null, [1, 0.6, 1]); mesh(new THREE.CylinderGeometry(0.2, 0.215, 0.022, 28, 1, false, Math.PI - 1.15, 2.3), hem, rig, [0, EYE_Y + 0.11, FRONT * 0.16], [FRONT * -0.16, 0, 0], [1.1, 1, 1.15]);
    const band = mesh(new THREE.TorusGeometry(0.356, 0.014, 6, 44), leather, rig, [0, EYE_Y + 0.215, FRONT * 0.012], [Math.PI / 2 + 0.05, 0, 0]); void band;
    for (const s of [-1, 1]) { mesh(new THREE.TorusGeometry(0.058, 0.016, 8, 24), brass, rig, [s * 0.078, EYE_Y + 0.222, FRONT * 0.362], [0.2, s * -0.2, 0]); mesh(new THREE.CircleGeometry(0.055, 20), glass, rig, [s * 0.078, EYE_Y + 0.223, FRONT * 0.37], [0.2, Math.PI + s * -0.2, 0]).castShadow = false; }
    const eyes = [-1, 1].map((sx) => mesh(sphere(0.032, 14, 10), ink, rig, [sx * 0.095, EYE_Y - 0.01, FRONT * 0.284], null, [0.9, 1.3, 0.6]));
    for (const e of eyes) e.castShadow = false;
    for (const s of [-1, 1]) mesh(sphere(0.034, 12, 8), mat(tone('#ff6a5a', 0.45), { roughness: 1 }), rig, [s * 0.16, EYE_Y - 0.085, FRONT * 0.25], null, [1, 0.6, 0.4]).castShadow = false;
    const mouth = mesh(sphere(0.036, 12, 8), mat('#7a1f2b'), rig, [0, EYE_Y - 0.12, FRONT * 0.284], null, [1.3, 0.45, 0.3]);
    mouth.visible = false;
    return { eyes, mouth };
  },
  // World Final: a second at the championship (design/maps/27-the-sealed-move.md), turned on a lathe like a chess piece: a weighted
  // base with felt under it, collar rings, a pawn's round head in the player's color, and a small gold coronet, because everybody can be promoted
  worldfinal(rig, color) {
    const base = new THREE.Color(color), tone = (c, k) => `#${base.clone().lerp(new THREE.Color(c), k).getHexString()}`;
    const wood = mat(color, { roughness: 0.46 }), deep = mat(tone('#26201f', 0.45), { roughness: 0.46 }), gold = mat('#dcae52', { roughness: 0.34, metalness: 0.6 }), ivory = mat('#f4e9d2', { roughness: 0.5 }), ink = mat('#181312', { roughness: 0.35 }), felt = mat('#235c46', { roughness: 1 });
    const turn = (pts, m, y = 0) => mesh(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), 40), m, rig, [0, y, 0]);
    turn([[0.001, 0], [0.4, 0], [0.4, 0.025], [0.001, 0.025]], felt);
    turn([[0.4, 0.025], [0.425, 0.05], [0.425, 0.13], [0.385, 0.17], [0.36, 0.2], [0.375, 0.235], [0.36, 0.275], [0.31, 0.31], [0.285, 0.4]], deep);
    turn([[0.285, 0.4], [0.262, 0.55], [0.25, 0.72], [0.262, 0.86], [0.29, 0.93]], wood);
    turn([[0.29, 0.93], [0.36, 0.955], [0.375, 0.985], [0.34, 1.015], [0.27, 1.035]], deep); mesh(new THREE.TorusGeometry(0.352, 0.022, 10, 44), gold, rig, [0, 0.985, 0], [Math.PI / 2, 0, 0]);
    mesh(new THREE.TorusGeometry(0.283, 0.016, 8, 40), gold, rig, [0, 0.41, 0], [Math.PI / 2, 0, 0]);
    mesh(sphere(0.335, 36, 24), wood, rig, [0, EYE_Y - 0.03, 0], null, [1, 0.97, 1]);
    // the coronet
    mesh(new THREE.CylinderGeometry(0.205, 0.19, 0.075, 32, 1, true), mat('#dcae52', { roughness: 0.34, metalness: 0.6, side: THREE.DoubleSide }), rig, [0, EYE_Y + 0.285, 0]); mesh(sphere(0.186, 24, 12), deep, rig, [0, EYE_Y + 0.27, 0], null, [1, 0.5, 1]);
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; mesh(new THREE.ConeGeometry(0.036, 0.08, 10), gold, rig, [Math.cos(a) * 0.2, EYE_Y + 0.355, Math.sin(a) * 0.2]); mesh(sphere(0.019, 10, 8), ivory, rig, [Math.cos(a) * 0.2, EYE_Y + 0.4, Math.sin(a) * 0.2]); }
    // short arms with gloves, for touching pieces with
    for (const s of [-1, 1]) { mesh(new THREE.CapsuleGeometry(0.06, 0.2, 6, 14), wood, rig, [s * 0.325, 0.72, FRONT * 0.02], [0, 0, s * 0.28]); mesh(new THREE.TorusGeometry(0.058, 0.014, 8, 20), gold, rig, [s * 0.366, 0.6, FRONT * 0.02], [Math.PI / 2, s * 0.28, 0]); mesh(sphere(0.068, 14, 10), ivory, rig, [s * 0.385, 0.545, FRONT * 0.03]); }
    const eyes = [-1, 1].map((sx) => mesh(sphere(0.034, 14, 10), ink, rig, [sx * 0.105, EYE_Y - 0.0, FRONT * 0.318], null, [0.9, 1.3, 0.6]));
    for (const e of eyes) e.castShadow = false;
    for (const s of [-1, 1]) mesh(sphere(0.036, 12, 8), mat(tone('#ff6a5a', 0.45), { roughness: 1 }), rig, [s * 0.18, EYE_Y - 0.09, FRONT * 0.272], null, [1, 0.6, 0.4]).castShadow = false;
    const mouth = mesh(sphere(0.036, 12, 8), mat('#7a1f2b'), rig, [0, EYE_Y - 0.125, FRONT * 0.306], null, [1.3, 0.45, 0.3]);
    mouth.visible = false;
    return { eyes, mouth };
  },
  // Homeroom: a graduate on the last evening of the year (design/maps/28-one-credit-short.md). A bell-shaped gown in the player's
  // color with wide sleeves, a white collar, honor cords, sneakers, and a square cap whose tassel really swings
  homeroom(rig, color) {
    const base = new THREE.Color(color), tone = (c, k) => `#${base.clone().lerp(new THREE.Color(c), k).getHexString()}`;
    const skin = mat(tone('#ffe9cf', 0.42), { roughness: 0.6 }), gown = new THREE.MeshStandardMaterial({ color, roughness: 0.78, side: THREE.DoubleSide }), fold = mat(tone('#101822', 0.2), { roughness: 0.82 }), dark = mat(tone('#101822', 0.42), { roughness: 0.75 });
    const white = mat('#fbfaf4', { roughness: 0.8 }), gold = mat('#f2b632', { roughness: 0.5 }), red = mat('#c23b32', { roughness: 0.7 }), ink = mat('#1b212b', { roughness: 0.35 });
    const turn = (pts, m) => mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 44), m, rig);
    mesh(new THREE.CapsuleGeometry(RADIUS, BODY, 10, 36), skin, rig, [0, CENTER, 0]);
    // the gown, its hem and the yoke over the shoulders
    turn([[0.445, 0.15], [0.43, 0.3], [0.385, 0.56], [0.35, 0.8], [0.33, 0.93], [0.306, 1.0]], gown); turn([[0.449, 0.15], [0.446, 0.19]], dark); mesh(new THREE.TorusGeometry(0.449, 0.009, 6, 48), dark, rig, [0, 0.15, 0], [Math.PI / 2, 0, 0]);
    turn([[0.366, 0.79], [0.342, 0.93], [0.312, 1.008]], fold); mesh(new THREE.TorusGeometry(0.307, 0.022, 8, 40), white, rig, [0, 1.004, 0], [Math.PI / 2, 0, 0]);
    // the front: a zipper, a white V, and the cords
    mesh(new THREE.BoxGeometry(0.012, 0.6, 0.012), dark, rig, [0, 0.49, FRONT * 0.405], [FRONT * 0.135, 0, 0]);
    { const v = new THREE.Shape(); v.moveTo(-0.075, 0.075); v.lineTo(0.075, 0.075); v.lineTo(0, -0.075); mesh(new THREE.ShapeGeometry(v), new THREE.MeshStandardMaterial({ color: '#fbfaf4', roughness: 0.8, side: THREE.DoubleSide }), rig, [0, 0.93, FRONT * 0.352], [FRONT * 0.24, 0, 0]).castShadow = false; }
    for (const s of [-1, 1]) for (const [k, m] of [[0.115, gold], [0.145, white]]) { mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.5, 8), m, rig, [s * k, 0.735, FRONT * (0.364 - k * 0.2)], [FRONT * 0.11, 0, 0]); mesh(new THREE.ConeGeometry(0.019, 0.06, 8), m, rig, [s * k, 0.465, FRONT * (0.392 - k * 0.2)]); }
    // bell sleeves and hands
    for (const s of [-1, 1]) {
      const arm = new THREE.Group(); arm.position.set(s * 0.325, 0.86, 0); arm.rotation.z = s * 0.32; rig.add(arm);
      mesh(new THREE.CylinderGeometry(0.062, 0.125, 0.32, 20, 1, true), gown, arm, [0, -0.13, 0]); mesh(sphere(0.066, 16, 10), gown, arm, [0, 0.03, 0]); mesh(new THREE.TorusGeometry(0.125, 0.008, 6, 24), dark, arm, [0, -0.29, 0], [Math.PI / 2, 0, 0]);
      mesh(new THREE.CapsuleGeometry(0.047, 0.08, 6, 12), skin, arm, [0, -0.27, 0]); mesh(sphere(0.062, 14, 10), skin, arm, [0, -0.35, 0]);
      // sneakers
      mesh(sphere(0.11, 18, 12), red, rig, [s * 0.14, 0.066, FRONT * 0.1], null, [0.9, 0.6, 1.4]); mesh(sphere(0.111, 18, 8), white, rig, [s * 0.14, 0.036, FRONT * 0.1], null, [0.94, 0.36, 1.44]); mesh(sphere(0.06, 12, 8), white, rig, [s * 0.14, 0.066, FRONT * 0.215], null, [1.05, 0.7, 0.75]);
    }
    // the cap: a corner to the front, a button, and the tassel on its cord
    mesh(new THREE.CylinderGeometry(0.297, 0.308, 0.13, 40), fold, rig, [0, EYE_Y + 0.215, 0], [FRONT * -0.05, 0, 0]); mesh(sphere(0.3, 32, 16), fold, rig, [0, EYE_Y + 0.27, 0], null, [1, 0.42, 1]);
    const cap = new THREE.Group(); cap.position.set(0, EYE_Y + 0.418, 0); cap.rotation.set(FRONT * -0.07, Math.PI / 4, 0); rig.add(cap);
    mesh(new THREE.BoxGeometry(0.62, 0.024, 0.62), fold, cap); mesh(new THREE.BoxGeometry(0.636, 0.009, 0.636), dark, cap, [0, -0.0135, 0]); mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.02, 14), gold, cap, [0, 0.02, 0]);
    mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.34, 6), gold, cap, [0.155, 0.018, -0.07], [0, Math.atan2(0.07, 0.155) * 2, Math.PI / 2]);
    const tassel = new THREE.Group(); tassel.position.set(0.325, 0.016, -0.14); cap.add(tassel);
    mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.1, 6), gold, tassel, [0, -0.05, 0]); mesh(sphere(0.018, 10, 8), gold, tassel, [0, -0.105, 0]); mesh(new THREE.CylinderGeometry(0.013, 0.027, 0.13, 12), gold, tassel, [0, -0.17, 0]); mesh(new THREE.CylinderGeometry(0.0195, 0.0195, 0.014, 12), red, tassel, [0, -0.121, 0]);
    const eyes = [-1, 1].map((sx) => mesh(sphere(0.033, 14, 10), ink, rig, [sx * 0.1, EYE_Y - 0.01, FRONT * 0.283], null, [0.9, 1.3, 0.6]));
    for (const e of eyes) e.castShadow = false;
    for (const s of [-1, 1]) mesh(sphere(0.036, 12, 8), mat(tone('#ff6a5a', 0.5), { roughness: 1 }), rig, [s * 0.165, EYE_Y - 0.085, FRONT * 0.249], null, [1, 0.6, 0.4]).castShadow = false;
    const mouth = mesh(sphere(0.036, 12, 8), mat('#7a1f2b'), rig, [0, EYE_Y - 0.12, FRONT * 0.284], null, [1.3, 0.45, 0.3]);
    mouth.visible = false;
    return { eyes, mouth, sway: (t, m) => { tassel.rotation.z = Math.sin(m.phase) * 0.55 * m.move + Math.sin(t * 1.7) * 0.05; tassel.rotation.x = Math.sin(m.phase * 0.5 + 1) * 0.4 * m.move + Math.cos(t * 1.3) * 0.04 - m.air * 0.7; } };
  },
  // Return to Sender: a clerk of the Department of Returns on field duty (design/maps/29-put-it-back.md). A work coat in the player's color with the
  // sleeves rolled up, a round-brimmed felt hat that's too big, a satchel across the front, and a luggage tag on a string that swings
  returns(rig, color) {
    const base = new THREE.Color(color), tone = (c, k) => `#${base.clone().lerp(new THREE.Color(c), k).getHexString()}`;
    const skin = mat(tone('#ffe9cf', 0.42), { roughness: 0.6 }), coat = mat(color, { roughness: 0.85 }), dark = mat(tone('#2a1a10', 0.38), { roughness: 0.85 });
    const felt = new THREE.MeshStandardMaterial({ color: tone('#a87a4c', 0.62), roughness: 0.95, side: THREE.DoubleSide }), band = mat(tone('#3a2114', 0.7), { roughness: 0.8 }), leather = mat('#8a5527', { roughness: 0.6 }), flap = mat('#9d6531', { roughness: 0.6 }), brass = mat('#d6a540', { roughness: 0.35, metalness: 0.6 }), paper = new THREE.MeshStandardMaterial({ color: '#f2dfb4', roughness: 0.9, side: THREE.DoubleSide }), red = mat('#b03024', { roughness: 0.8 }), ink = mat('#1f150e', { roughness: 0.35 }), boot = mat('#5b3820', { roughness: 0.7 }), sole = mat('#33210f', { roughness: 0.9 });
    const turn = (pts, m) => mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 44), m, rig);
    mesh(new THREE.CapsuleGeometry(RADIUS, BODY, 10, 36), skin, rig, [0, CENTER, 0]);
    // the coat, buttoned up, with a turned-down collar and a belt
    turn([[0.36, 0.16], [0.378, 0.2], [0.372, 0.42], [0.356, 0.62], [0.352, 0.8], [0.33, 0.93], [0.308, 0.99]], new THREE.MeshStandardMaterial({ color, roughness: 0.85, side: THREE.DoubleSide }));
    turn([[0.3, 1.02], [0.345, 0.985], [0.352, 0.945], [0.322, 0.955]], dark); turn([[0.376, 0.5], [0.384, 0.51], [0.384, 0.56], [0.374, 0.57]], leather); mesh(new THREE.TorusGeometry(0.032, 0.008, 6, 4), brass, rig, [0, 0.535, FRONT * 0.386], [0, 0, Math.PI / 4]);
    for (const y of [0.66, 0.77, 0.88]) mesh(sphere(0.017, 10, 8), brass, rig, [0, y, FRONT * (0.362 - Math.max(0, y - 0.8) * 0.28)]);
    // the satchel on its strap
    mesh(new THREE.TorusGeometry(0.405, 0.013, 6, 48), leather, rig, [0, 0.735, 0], [Math.PI / 2, 0.62, 0]).scale.set(0.95, 0.95, 1.6);
    const bag = new THREE.Group(); bag.position.set(-0.385, 0.42, FRONT * 0.06); bag.rotation.y = Math.PI / 2; rig.add(bag);
    mesh(new THREE.BoxGeometry(0.25, 0.2, 0.09), leather, bag); mesh(new THREE.BoxGeometry(0.262, 0.115, 0.102), flap, bag, [0, 0.052, 0]); mesh(new THREE.BoxGeometry(0.034, 0.045, 0.112), brass, bag, [0, -0.008, 0]); mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.28, 12), paper, bag, [0, 0.13, 0], [0, 0, Math.PI / 2]);
    for (const s of [-1, 1]) {
      const arm = new THREE.Group(); arm.position.set(s * 0.335, 0.86, 0); arm.rotation.z = s * 0.3; rig.add(arm);
      mesh(new THREE.CapsuleGeometry(0.066, 0.14, 6, 14), coat, arm, [0, -0.09, 0]); mesh(new THREE.CylinderGeometry(0.077, 0.077, 0.05, 18), dark, arm, [0, -0.19, 0]); mesh(new THREE.CapsuleGeometry(0.047, 0.09, 6, 12), skin, arm, [0, -0.26, 0]); mesh(sphere(0.06, 14, 10), skin, arm, [0, -0.34, 0]);
      mesh(sphere(0.108, 18, 12), boot, rig, [s * 0.14, 0.075, FRONT * 0.09], null, [0.92, 0.72, 1.4]); mesh(sphere(0.111, 18, 8), sole, rig, [s * 0.14, 0.03, FRONT * 0.09], null, [0.95, 0.3, 1.43]); mesh(new THREE.CylinderGeometry(0.088, 0.09, 0.09, 18), boot, rig, [s * 0.14, 0.13, FRONT * 0.0]);
    }
    // the hat: a wide round brim that dips, a dented crown and a dark band, a little tipped back
    const hat = new THREE.Group(); hat.position.set(0, EYE_Y + 0.165, FRONT * -0.015); hat.rotation.x = FRONT * -0.1; rig.add(hat);
    mesh(new THREE.LatheGeometry([[0.24, 0.02], [0.32, 0.018], [0.42, -0.004], [0.5, -0.022], [0.53, -0.006], [0.525, 0.006], [0.49, -0.006], [0.41, 0.014], [0.3, 0.036]].map(([r, y]) => new THREE.Vector2(r, y)), 48), felt, hat);
    mesh(new THREE.LatheGeometry([[0.314, 0.01], [0.312, 0.1], [0.292, 0.19], [0.25, 0.245], [0.15, 0.25], [0.06, 0.215], [0.001, 0.208]].map(([r, y]) => new THREE.Vector2(r, y)), 44), felt, hat); mesh(new THREE.CylinderGeometry(0.316, 0.319, 0.062, 44, 1, true), band, hat, [0, 0.052, 0]);
    // the tag that says where to send you if you get lost
    const tag = new THREE.Group(); tag.position.set(0.13, 0.83, FRONT * 0.365); rig.add(tag);
    mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.09, 5), red, tag, [0, -0.045, 0]); mesh(new THREE.BoxGeometry(0.1, 0.15, 0.008), paper, tag, [0, -0.15, 0]); mesh(new THREE.BoxGeometry(0.074, 0.014, 0.011), red, tag, [0, -0.135, 0]); mesh(new THREE.BoxGeometry(0.074, 0.008, 0.011), ink, tag, [0, -0.165, 0]); mesh(new THREE.BoxGeometry(0.05, 0.008, 0.011), ink, tag, [0, -0.185, 0]); mesh(new THREE.TorusGeometry(0.011, 0.004, 6, 14), red, tag, [0, -0.09, 0]);
    const eyes = [-1, 1].map((sx) => mesh(sphere(0.033, 14, 10), ink, rig, [sx * 0.1, EYE_Y - 0.03, FRONT * 0.283], null, [0.9, 1.3, 0.6]));
    for (const e of eyes) e.castShadow = false;
    for (const s of [-1, 1]) mesh(sphere(0.036, 12, 8), mat(tone('#ff6a5a', 0.5), { roughness: 1 }), rig, [s * 0.165, EYE_Y - 0.105, FRONT * 0.249], null, [1, 0.6, 0.4]).castShadow = false;
    const mouth = mesh(sphere(0.036, 12, 8), mat('#7a1f2b'), rig, [0, EYE_Y - 0.14, FRONT * 0.284], null, [1.3, 0.45, 0.3]);
    mouth.visible = false;
    return { eyes, mouth, sway: (t, m) => { tag.rotation.z = Math.sin(m.phase) * 0.5 * m.move + Math.sin(t * 1.6) * 0.06; tag.rotation.x = FRONT * (0.05 + Math.abs(Math.sin(m.phase * 0.5)) * 0.3 * m.move + m.air * 0.8); hat.position.y = EYE_Y + 0.165 + m.air * 0.05; } };
  },
  // Survey Sheet: field crew on Storr Island (design/maps/30-not-my-fault.md). A shiny yellow oilskin coat, a sou'wester and rubber boots in the
  // player's color, big round goggles, and a rock hammer on the belt
  survey(rig, color) {
    const base = new THREE.Color(color), tone = (c, k) => `#${base.clone().lerp(new THREE.Color(c), k).getHexString()}`;
    const skin = mat(tone('#ffe9cf', 0.5), { roughness: 0.6 }), oil = new THREE.MeshStandardMaterial({ color: '#f0b92c', roughness: 0.42, side: THREE.DoubleSide }), seam = mat('#c78f17', { roughness: 0.5 }), hatM = new THREE.MeshStandardMaterial({ color, roughness: 0.45, side: THREE.DoubleSide }), boot = mat(color, { roughness: 0.4 }), sole = mat(tone('#1d2523', 0.7), { roughness: 0.9 });
    const dark = mat('#2c3a3a', { roughness: 0.6 }), rubber = mat('#3b4644', { roughness: 0.6 }), steel = mat('#c4ccca', { roughness: 0.35, metalness: 0.5 }), wood = mat('#b07d44', { roughness: 0.8 }), glass = new THREE.MeshStandardMaterial({ color: '#d9f1ee', roughness: 0.2, transparent: true, opacity: 0.3 }), ink = mat('#18201f', { roughness: 0.35 });
    const turn = (pts, m, parent = rig) => mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 44), m, parent);
    mesh(new THREE.CapsuleGeometry(RADIUS, BODY, 10, 36), skin, rig, [0, CENTER, 0]);
    // the coat: straight down, a storm flap in front, clasps, a turned-up collar and a belt
    turn([[0.41, 0.2], [0.4, 0.24], [0.378, 0.5], [0.36, 0.74], [0.338, 0.92], [0.312, 0.99]], oil); turn([[0.413, 0.2], [0.416, 0.215], [0.41, 0.235]], seam); turn([[0.3, 0.97], [0.335, 0.975], [0.342, 1.04], [0.326, 1.045]], oil); turn([[0.378, 0.52], [0.388, 0.53], [0.386, 0.575], [0.374, 0.58]], dark);
    const flap = mesh(new THREE.BoxGeometry(0.085, 0.7, 0.02), seam, rig, [0, 0.6, FRONT * 0.383], [FRONT * -0.085, 0, 0]); flap.castShadow = false;
    for (const y of [0.36, 0.68, 0.84]) mesh(new THREE.BoxGeometry(0.12, 0.028, 0.03), steel, rig, [0, y, FRONT * (0.404 - (y - 0.36) * 0.09)]);
    for (const s of [-1, 1]) {
      const arm = new THREE.Group(); arm.position.set(s * 0.34, 0.87, 0); arm.rotation.z = s * 0.34; rig.add(arm);
      mesh(new THREE.CapsuleGeometry(0.073, 0.2, 6, 14), oil, arm, [0, -0.12, 0]); mesh(new THREE.CylinderGeometry(0.086, 0.09, 0.045, 18), seam, arm, [0, -0.24, 0]); mesh(sphere(0.062, 14, 10), skin, arm, [0, -0.31, 0]);
      mesh(sphere(0.112, 18, 12), boot, rig, [s * 0.14, 0.075, FRONT * 0.09], null, [0.92, 0.72, 1.4]); mesh(sphere(0.115, 18, 8), sole, rig, [s * 0.14, 0.03, FRONT * 0.09], null, [0.95, 0.3, 1.43]); mesh(new THREE.CylinderGeometry(0.1, 0.092, 0.16, 18), boot, rig, [s * 0.14, 0.16, 0]);
    }
    // the hammer swings on its loop
    const hammer = new THREE.Group(); hammer.position.set(-0.39, 0.53, FRONT * 0.1); rig.add(hammer);
    mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.26, 8), wood, hammer, [0, -0.1, 0]); mesh(new THREE.BoxGeometry(0.03, 0.04, 0.09), steel, hammer, [0, 0.03, FRONT * 0.012]); mesh(new THREE.ConeGeometry(0.019, 0.08, 6), steel, hammer, [0, 0.03, FRONT * -0.07], [FRONT * -Math.PI / 2, 0, 0]);
    // the sou'wester: a short brim in front, a long one behind that keeps the rain out of your collar
    const hat = new THREE.Group(); hat.position.set(0, EYE_Y + 0.13, 0); rig.add(hat);
    mesh(new THREE.LatheGeometry([[0.325, 0], [0.322, 0.09], [0.29, 0.19], [0.21, 0.26], [0.1, 0.295], [0.001, 0.3]].map(([r, y]) => new THREE.Vector2(r, y)), 40), hatM, hat);
    const g = new THREE.LatheGeometry([[0.318, 0.022], [0.36, 0.008], [0.42, -0.012]].map(([r, y]) => new THREE.Vector2(r, y)), 48), p = g.attributes.position; // the brim gets longer and lower toward the back
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), back = (1 - (z * FRONT) / r) / 2, k = (r - 0.318) / 0.102; p.setXYZ(i, x * (1 + k * (0.2 * back * back)), p.getY(i) - k * (0.015 + 0.13 * back * back), z * (1 + k * (0.42 * back * back))); } g.computeVertexNormals(); mesh(g, hatM, hat);
    mesh(new THREE.TorusGeometry(0.327, 0.011, 6, 44), seam, hat, [0, 0.032, 0], [Math.PI / 2, 0, 0]);
    // goggles
    const eyes = [-1, 1].map((sx) => mesh(sphere(0.033, 14, 10), ink, rig, [sx * 0.1, EYE_Y - 0.02, FRONT * 0.283], null, [0.9, 1.3, 0.6]));
    for (const e of eyes) e.castShadow = false;
    for (const s of [-1, 1]) { mesh(new THREE.TorusGeometry(0.078, 0.014, 8, 26), rubber, rig, [s * 0.1, EYE_Y - 0.015, FRONT * 0.312], [0, s * FRONT * 0.2, 0]); mesh(new THREE.CircleGeometry(0.074, 24), glass, rig, [s * 0.1, EYE_Y - 0.015, FRONT * 0.316], [0, (FRONT < 0 ? Math.PI : 0) + s * FRONT * 0.2, 0]).castShadow = false; }
    mesh(new THREE.TorusGeometry(0.303, 0.013, 6, 44), rubber, rig, [0, EYE_Y - 0.005, 0], [Math.PI / 2, 0, 0]).scale.set(1, 1, 1.7);
    for (const s of [-1, 1]) mesh(sphere(0.036, 12, 8), mat(tone('#ff6a5a', 0.5), { roughness: 1 }), rig, [s * 0.172, EYE_Y - 0.125, FRONT * 0.245], null, [1, 0.6, 0.4]).castShadow = false;
    const mouth = mesh(sphere(0.036, 12, 8), mat('#7a1f2b'), rig, [0, EYE_Y - 0.14, FRONT * 0.284], null, [1.3, 0.45, 0.3]);
    mouth.visible = false;
    return { eyes, mouth, sway: (t, m) => { hammer.rotation.x = Math.sin(m.phase) * 0.5 * m.move + Math.sin(t * 1.5) * 0.05; hat.position.y = EYE_Y + 0.13 + m.air * 0.06; } };
  },
  // Clay: a little sculpted figure in polished modeling clay. A gumdrop body turned on a
  // lathe (with a thumbprint pressed into its back), stubby arms and feet, a rolled-clay belt
  // in a second color with bead buttons, shiny bead eyes with a highlight, and rosy cheeks
  clay(rig, color) {
    const base = new THREE.Color(color);
    const body = clayMat(color);
    const shade = clayMat(base.clone().lerp(new THREE.Color('#3d2b4f'), 0.22).getStyle());
    const profile = [[0, 0.0], [0.2, 0.0], [0.3, 0.05], [0.345, 0.2], [0.35, 0.42], [0.335, 0.72], [0.31, 1.02], [0.3, 1.22], [0.27, 1.4], [0.2, 1.53], [0.1, 1.59], [0, 1.605]];
    const lathe = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 36);
    mesh(lathe, body, rig);
    // feet and arms, a shade darker, as if rolled from the same stick
    for (const sx of [-1, 1]) {
      mesh(sphere(0.11, 18, 12), shade, rig, [sx * 0.15, 0.05, FRONT * 0.13], null, [1, 0.55, 1.35]);
      const arm = new THREE.Group(); arm.position.set(sx * 0.33, 0.82, 0); arm.rotation.z = sx * 0.42; rig.add(arm);
      mesh(new THREE.CapsuleGeometry(0.065, 0.2, 6, 12), body, arm, [0, -0.13, 0]);
      mesh(sphere(0.08, 14, 10), body, arm, [0, -0.28, 0]);
    }
    // the belt: a rolled coil in a complementary candy color, with three bead buttons
    const hsl = base.getHSL({});
    const belt = new THREE.Color().setHSL((hsl.h + 0.45) % 1, 0.72, 0.68).getStyle();
    mesh(new THREE.TorusGeometry(0.345, 0.032, 10, 44), clayMat(belt), rig, [0, 0.56, 0], [Math.PI / 2, 0, 0]);
    for (const [i, y] of [0.68, 0.79].entries()) mesh(sphere(0.026, 12, 8), clayMat(belt, { gloss: 0.4 }), rig, [0, y, frontZ(y) * 1.11 + i * 0.002], null, [1, 1, 0.6]);
    // bead eyes: white with a dark pupil and a highlight; each eye is a group turned on its
    // side, so the blink (which squeezes x) closes it like a lid
    const white = new THREE.MeshPhysicalMaterial({ color: '#fffdf8', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.15 });
    const pupil = new THREE.MeshPhysicalMaterial({ color: '#2a1d3a', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1 });
    const spark = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const eyes = [-1, 1].map((sx) => {
      const g = new THREE.Group();
      g.position.set(sx * 0.105, EYE_Y + 0.02, frontZ(EYE_Y, 0.9));
      g.rotation.z = Math.PI / 2;
      rig.add(g);
      mesh(sphere(0.07, 20, 14), white, g, null, null, [1, 1, 0.55]);
      mesh(sphere(0.036, 16, 12), pupil, g, [0, 0, FRONT * 0.032], null, [1, 1, 0.5]);
      const hl = mesh(sphere(0.011, 8, 6), spark, g, [0.018, 0.014, FRONT * 0.05]);
      hl.castShadow = false;
      return g;
    });
    // rosy cheeks, pressed flat on
    const blush = clayMat(base.clone().lerp(new THREE.Color('#ff6f96'), 0.55).getStyle(), { rough: 0.8 });
    for (const sx of [-1, 1]) mesh(sphere(0.045, 14, 10), blush, rig, [sx * 0.19, MOUTH_Y + 0.03, frontZ(MOUTH_Y + 0.03, 0.83)], [0, sx * 0.5, 0], [1, 0.62, 0.35]);
    const mouth = mesh(sphere(0.04, 14, 10), new THREE.MeshPhysicalMaterial({ color: '#5a2340', roughness: 0.4, clearcoat: 0.6 }), rig, [0, MOUTH_Y, frontZ(MOUTH_Y, 0.97)], null, [1, 0.5, 0.45]);
    mouth.visible = false;
    return { eyes, mouth };
  },
};
// Two flat tones per color, like two passes of the same block
const wbSteps = (() => {
  const t = new THREE.DataTexture(new Uint8Array([150, 255]), 2, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
})();
const toonMats = new Map();
function toonMat(color) {
  if (!toonMats.has(color)) toonMats.set(color, new THREE.MeshToonMaterial({ color, gradientMap: wbSteps }));
  return toonMats.get(color);
}
const wbSumi = new THREE.MeshBasicMaterial({ color: '#23201c', side: THREE.BackSide });
const wbInk = new THREE.MeshBasicMaterial({ color: '#111111', side: THREE.BackSide });
const bpLine = new THREE.LineBasicMaterial({ color: '#eaf4ff', transparent: true, opacity: 0.45 });
const bpFills = new Map();
function bpFill(color) {
  if (!bpFills.has(color)) bpFills.set(color, new THREE.MeshBasicMaterial({ color, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
  return bpFills.get(color);
}
const pixelMats = new Map();
function pixelMat(color) {
  if (!pixelMats.has(color)) pixelMats.set(color, new THREE.MeshLambertMaterial({ color, flatShading: true }));
  return pixelMats.get(color);
}
export const DEFAULT_STYLE = 'lofi';
export const STYLE_IDS = Object.keys(STYLES);

// ---------- Accessories: each builds into `p` and may return an animate(t, motion) ----------
// (or 'hides-eyes' for things worn over the eyes)
const ACCESSORY_BUILDERS = {
  none() {},
  scarf(p) {
    const knit = soft('#ffd166');
    mesh(new THREE.TorusGeometry(RADIUS + 0.02, 0.055, 6, 16), knit, p, [0, NECK_Y, 0], [Math.PI / 2, 0, 0]);
    const tail = new THREE.Group(); tail.position.set(0.14, NECK_Y - 0.02, FRONT * (RADIUS + 0.02)); p.add(tail);
    mesh(new THREE.BoxGeometry(0.1, 0.3, 0.05), knit, tail, [0, -0.15, 0]);
    mesh(new THREE.BoxGeometry(0.1, 0.04, 0.055), soft('#e85d75'), tail, [0, -0.26, 0]);
    // the tail flies out behind when running
    return (t, m) => {
      tail.rotation.x = FRONT * -(m.move * 0.7 + m.sprint * 0.5 + Math.sin(t * 9) * 0.12 * m.move);
      tail.rotation.z = 0.15 + Math.sin(m.phase) * 0.2 * m.sprint;
    };
  },
  monocle(p) {
    const g = new THREE.Group(); g.position.set(0.1, EYE_Y, frontZ(EYE_Y) + FRONT * 0.025); g.rotation.y = FRONT * 0.25; p.add(g);
    const gold = mat('#d4a84b', { metalness: 0.6, roughness: 0.3 });
    mesh(new THREE.TorusGeometry(0.066, 0.012, 8, 24), gold, g);
    mesh(new THREE.CircleGeometry(0.06, 20), mat('#dff4ff', { transparent: true, opacity: 0.35, roughness: 0.05 }), g, null, [0, Math.PI, 0]);
    const pts = [];
    for (let i = 0; i <= 12; i++) { const k = i / 12; pts.push(new THREE.Vector3(0.06 + k * 0.1, -0.06 - k * 0.28 - Math.sin(k * Math.PI) * 0.04, 0)); }
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.005, 5), gold, g);
  },
  glasses(p) {
    const g = new THREE.Group(); g.position.set(0, EYE_Y, frontZ(EYE_Y) + FRONT * 0.025); p.add(g);
    const frame = mat('#3b2a5c');
    for (const s of [-1, 1]) mesh(new THREE.TorusGeometry(0.062, 0.012, 8, 20), frame, g, [s * 0.1, 0, 0], [0, s * FRONT * 0.25, 0]);
    mesh(new THREE.BoxGeometry(0.07, 0.012, 0.012), frame, g);
  },
  shades(p) {
    const g = new THREE.Group(); g.position.set(0, EYE_Y + 0.01, frontZ(EYE_Y) + FRONT * 0.025); p.add(g);
    const lens = mat('#1f1b2e', { roughness: 0.12, metalness: 0.4 });
    for (const s of [-1, 1]) {
      const l = new THREE.Group(); l.position.x = s * 0.1; l.rotation.y = FRONT * s * 0.3; g.add(l);
      mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 20), lens, l, null, [Math.PI / 2, 0, 0], [1.2, 1, 0.85]);
      mesh(new THREE.CircleGeometry(0.02, 10), new THREE.MeshBasicMaterial({ color: '#ffffff' }), l, [-0.03, 0.022, FRONT * 0.012], [0, Math.PI, 0]);
    }
    mesh(new THREE.BoxGeometry(0.07, 0.014, 0.014), lens, g);
    return 'hides-eyes';
  },
  bowtie(p) {
    const g = new THREE.Group(); g.position.set(0, NECK_Y, FRONT * (RADIUS + 0.01)); p.add(g);
    for (const s of [-1, 1]) mesh(new THREE.ConeGeometry(0.055, 0.12, 4), soft('#c45b8a'), g, [s * 0.06, 0, 0], [0, 0, s * Math.PI / 2]);
    mesh(sphere(0.028, 8, 6), soft('#a3446f'), g);
  },
  bandana(p) {
    const cloth = soft('#e85d75');
    mesh(new THREE.TorusGeometry(RADIUS + 0.01, 0.03, 6, 16), cloth, p, [0, NECK_Y + 0.02, 0], [Math.PI / 2, 0, 0]);
    mesh(new THREE.ConeGeometry(0.16, 0.22, 3), cloth, p, [0, NECK_Y - 0.1, FRONT * (RADIUS + 0.005)], [FRONT * -0.15, 0, Math.PI], [1, 1, 0.25]);
  },
  mustache(p) {
    const g = new THREE.Group(); g.position.set(0, MOUTH_Y + 0.045, frontZ(MOUTH_Y) + FRONT * 0.01); p.add(g);
    const hair = soft('#5a3a28');
    for (const s of [-1, 1]) {
      mesh(sphere(0.05, 10, 6), hair, g, [s * 0.05, 0, 0], [0, 0, s * 0.35], [1.4, 0.55, 0.6]);
      mesh(sphere(0.025, 8, 6), hair, g, [s * 0.115, 0.03, 0.005], null, [1, 1, 0.6]);
    }
    return (t, m) => { g.rotation.z = Math.sin(m.phase * 2) * 0.05 * m.move; };
  },
  tophat(p) {
    const g = new THREE.Group(); g.position.y = 1.63; g.rotation.z = -0.12; p.add(g);
    mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.025, 16), soft('#2b2340'), g);
    mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.3, 16), soft('#2b2340'), g, [0, 0.16, 0]);
    mesh(new THREE.CylinderGeometry(0.172, 0.172, 0.05, 16), soft('#c45b8a'), g, [0, 0.04, 0]);
    return (t, m) => { g.rotation.z = -0.12 + Math.sin(m.phase) * 0.1 * m.sprint; };
  },
  bow(p) {
    const g = new THREE.Group(); g.position.set(0.12, 1.55, FRONT * 0.1); g.rotation.set(0.2, 0, -0.35); p.add(g);
    for (const s of [-1, 1]) mesh(new THREE.ConeGeometry(0.07, 0.15, 8), soft('#7cd6c0'), g, [s * 0.075, 0, 0], [0, 0, s * Math.PI / 2]);
    mesh(sphere(0.035, 8, 6), soft('#5fbfa8'), g);
  },
  flower(p) {
    const g = new THREE.Group(); g.position.set(-0.17, 1.47, FRONT * 0.18); g.rotation.set(0, 0.5, 0.3); p.add(g);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; mesh(sphere(0.045, 8, 6), soft('#ffb3d1'), g, [Math.cos(a) * 0.055, Math.sin(a) * 0.055, 0], null, [1, 1, 0.4]); }
    mesh(sphere(0.035, 8, 6), soft('#ffd166'), g, [0, 0, FRONT * 0.01]);
  },
  sprout(p) {
    const g = new THREE.Group(); g.position.set(0, 1.57, FRONT * 0.1); p.add(g);
    mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.18, 6), soft('#3f8a4f'), g, [0, 0.09, 0]);
    const leaves = [-1, 1].map((s) => {
      const l = new THREE.Group(); l.position.y = 0.17; g.add(l);
      mesh(sphere(0.07, 8, 6), soft('#5cc96f'), l, [s * 0.07, 0.02, 0], [0, 0, s * -0.5], [1, 0.35, 0.6]);
      return { l, s };
    });
    return (t, m) => {
      g.rotation.z = Math.sin(t * 1.7) * 0.1 + Math.sin(m.phase) * 0.25 * m.sprint;
      for (const { l, s } of leaves) l.rotation.z = s * (Math.sin(t * 2.3) * 0.12 + m.move * 0.25);
    };
  },
  medal(p) {
    mesh(new THREE.TorusGeometry(RADIUS + 0.005, 0.012, 6, 16), soft('#3d7dd8'), p, [0, NECK_Y, 0], [Math.PI / 2 - 0.25, 0, 0]);
    const m = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 12), mat('#f2c14e', { metalness: 0.6, roughness: 0.3, emissive: '#5a4300', emissiveIntensity: 0.3 }), p, [0, NECK_Y - 0.17, FRONT * (RADIUS + 0.02)], [Math.PI / 2, 0, 0]);
    return (t, mo) => { m.rotation.z = Math.sin(mo.phase) * 0.4 * mo.move; };
  },
  blush(p) {
    for (const s of [-1, 1]) mesh(sphere(0.05, 10, 8), mat('#ff9bb5', { roughness: 0.9, transparent: true, opacity: 0.85 }), p, [s * 0.17, MOUTH_Y + 0.05, frontZ(MOUTH_Y, 0.8)], null, [1, 0.6, 0.3]);
  },
};

// ---------- Emotes (emotes-data.js): how the blob acts each one out ----------
// Each runs every frame of the act on top of the walk/breathe pose: k is the time into it, e
// eases in and out (0..1), d is its length. Eyes squint with scale.x (like a blink); the mouth
// is the talking one.
const ease = (x) => x * x * (3 - 2 * x);
const EMOTE_MOVES = {
  wave(rig, { k, e }) { rig.rotation.z += Math.sin(k * 9) * 0.28 * e; rig.position.y += Math.abs(Math.sin(k * 9)) * 0.03 * e; },
  dance(rig, { k, e, d, mouth }) {
    rig.rotation.y += Math.PI * 4 * ease(Math.min(1, k / d)); // two full turns
    rig.position.y += Math.abs(Math.sin(k * 8)) * 0.14 * e;
    rig.rotation.z += Math.sin(k * 4) * 0.3 * e;
    mouth.visible = true; mouth.scale.y = 0.6;
  },
  cheer(rig, { k, e, mouth }) {
    const hop = Math.abs(Math.sin(k * 6.5));
    rig.position.y += hop * 0.4 * e;
    rig.scale.y *= 1 + hop * 0.12 * e;
    mouth.visible = true; mouth.scale.y = 0.9;
  },
  laugh(rig, { k, e, eyes, mouth }) {
    rig.position.y += Math.abs(Math.sin(k * 20)) * 0.035 * e;
    rig.rotation.x += -FRONT * 0.2 * e; // lean back
    for (const x of eyes) x.scale.x = 0.3;
    mouth.visible = true; mouth.scale.y = 0.4 + Math.abs(Math.sin(k * 16)) * 0.7;
  },
  love(rig, { k, e, eyes }) {
    rig.position.y += Math.abs(Math.sin(k * 5)) * 0.1 * e;
    rig.rotation.z += Math.sin(k * 3) * 0.1 * e;
    for (const x of eyes) x.scale.x = 0.4;
  },
  shrug(rig, { k, e }) {
    rig.scale.y *= 1 - 0.1 * e;
    rig.scale.x *= 1 + 0.07 * e; rig.scale.z *= 1 + 0.07 * e;
    rig.rotation.z += 0.15 * e;
    rig.position.y += Math.abs(Math.sin(k * 6)) * 0.03 * e;
  },
  thumbs(rig, { k, e }) { rig.rotation.x += FRONT * 0.25 * e * Math.max(0, Math.sin(k * 7)); rig.position.y += 0.03 * e; },
  sleep(rig, { k, e, eyes }) {
    rig.rotation.z += 0.35 * e;
    rig.position.y -= 0.03 * e;
    rig.scale.y *= 1 + Math.sin(k * 1.6) * 0.04 * e;
    for (const x of eyes) x.scale.x = 0.12;
  },
};

export function createCharacterModel(id, { accessory = 'none', style = DEFAULT_STYLE, player = false } = {}) {
  const character = characterById(id) ?? CHARACTERS[0];
  const group = new THREE.Group();
  group.name = `character:${character.id}`;
  const rig = new THREE.Group(); // everything that bobs, wobbles and squashes
  group.add(rig);
  const { tall, wide } = player ? PLAYER : { tall: 1, wide: 1 }; // player: at the height players are
  rig.scale.set(wide, tall, wide);
  const { eyes, mouth, sway } = (STYLES[style] ?? STYLES[DEFAULT_STYLE])(rig, character.color, character.id); // sway: what hangs loose on it (a tassel)

  let worn = new THREE.Group();
  let animate = null;
  let accessoryId = 'none';
  function setAccessory(newId) {
    rig.remove(worn);
    worn.traverse((o) => o.geometry?.dispose());
    worn = new THREE.Group();
    rig.add(worn);
    accessoryId = sanitizeAccessory(newId);
    const extra = ACCESSORY_BUILDERS[accessoryId](worn);
    animate = typeof extra === 'function' ? extra : null;
    for (const e of eyes) e.visible = extra !== 'hides-eyes';
  }
  setAccessory(accessory);

  let t = Math.random() * 10;
  const motion = { phase: 0, move: 0, sprint: 0, air: 0 };
  let crouch = 0, crouchTarget = 0, speaking = false;
  let blinkIn = 1 + Math.random() * 3, blinkLeft = 0;
  let lastPos = null, lastY = 0;
  let act = null; // the emote being acted out: { id, k, d }

  function update(dt) {
    dt = Math.min(dt, 0.1);
    t += dt;
    // How fast did we move? (main.js eases the group toward the network position)
    const p = group.position;
    let speed = 0, vy = 0;
    if (lastPos && dt > 0) { speed = Math.hypot(p.x - lastPos.x, p.z - lastPos.z) / dt; vy = (p.y - lastY) / dt; }
    lastPos = { x: p.x, z: p.z }; lastY = p.y;
    motion.move = THREE.MathUtils.damp(motion.move, Math.min(1, speed / WALK_SPEED), 10, dt);
    motion.sprint = THREE.MathUtils.damp(motion.sprint, THREE.MathUtils.clamp((speed - 3.8) / 1.0, 0, 1), 8, dt);
    motion.air = THREE.MathUtils.damp(motion.air, Math.abs(vy) > 0.6 ? 1 : 0, 12, dt);
    if (motion.move > 0.05) motion.phase += dt * (7 + speed * 1.6);
    crouch = THREE.MathUtils.damp(crouch, crouchTarget, 14, dt);
    const { phase, move, sprint, air } = motion;
    const ground = 1 - air;

    // Walking: a bouncy little hop on every step, squashing as it lands
    const hop = Math.abs(Math.sin(phase));
    const bob = hop * (0.07 + sprint * 0.06) * move * ground;
    const squash = (1 - hop) * 0.07 * move * ground;
    // Sprinting: a goofy side-to-side wobble, with a twist and a big lean
    const wobble = Math.sin(phase) * sprint;
    rig.position.y = bob + Math.sin(t * 2.2) * 0.008;
    rig.position.x = wobble * 0.05;
    rig.rotation.z = wobble * 0.32 + Math.sin(phase) * 0.05 * move;
    rig.rotation.y = Math.sin(phase * 0.5) * 0.18 * sprint;
    rig.rotation.x = FRONT * (move * 0.08 + sprint * 0.12);

    const breathe = 1 + Math.sin(t * 2.2) * 0.012;
    const stretch = 1 + air * 0.08;
    const sy = (1 - 0.36 * crouch) * (1 - squash) * stretch * breathe;
    const sxz = (1 + 0.14 * crouch) * (1 + squash * 0.6) / Math.sqrt(stretch * breathe);
    rig.scale.set(sxz * wide, sy * tall, sxz * wide);

    // Blink every few seconds (the line eyes squeeze shut)
    blinkIn -= dt;
    if (blinkIn <= 0) { blinkLeft = 0.13; blinkIn = 2 + Math.random() * 4; }
    if (blinkLeft > 0) blinkLeft -= dt;
    for (const e of eyes) e.scale.set(blinkLeft > 0 ? 0.3 : 1, 1, 1);

    // Talk: a little mouth pops open and flaps with the voice
    mouth.visible = speaking;
    if (speaking) mouth.scale.y = 0.25 + Math.abs(Math.sin(t * 13) * Math.sin(t * 5.3)) * 0.85;

    // An emote, on top of everything else
    if (act) {
      act.k += dt;
      if (act.k >= act.d) act = null;
      else EMOTE_MOVES[act.id]?.(rig, { k: act.k, d: act.d, e: Math.min(1, act.k * 5, (act.d - act.k) * 5), eyes, mouth });
    }

    animate?.(t, motion);
    sway?.(t, motion);
  }

  return {
    group,
    character: character.id,
    get accessory() { return accessoryId; },
    update,
    setAccessory,
    setCrouch(amount) { crouchTarget = THREE.MathUtils.clamp(amount, 0, 1); },
    get crouch() { return crouch; },
    get motion() { return { ...motion }; },
    setSpeaking(on) { speaking = Boolean(on); },
    get speaking() { return speaking; },
    emote(emoteId) { const em = emoteById(emoteId); act = em ? { id: em.id, k: 0, d: em.seconds } : null; },
    get emoting() { return act?.id ?? null; },
    dispose() { group.traverse((o) => o.geometry?.dispose()); },
  };
}

// The model for a player object from the room state (their character and accessory)
export const modelForPlayer = (player, style) => createCharacterModel(player?.character, { accessory: player?.accessory, style, player: true });

// Small portraits for the menus: { [id]: dataURL }, one per character in `ids`, each wearing
// `accessory`. Uses one small renderer of its own, kept for the next call (the preview
// redraws on every change). Returns {} if WebGL isn't available.
let studio = null;
function portraitStudio() {
  if (studio) return studio;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#fff4fb', '#b9a3ff', 1.8));
  const key = new THREE.DirectionalLight('#ffd2b0', 2.2); key.position.set(-1.5, 2.5, -3); scene.add(key);
  const rim = new THREE.DirectionalLight('#ff9ecb', 1.4); rim.position.set(2, 1.5, 2); scene.add(rim);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
  return (studio = { renderer, scene, camera });
}

// style: the map look to draw them in (the pixel look is drawn small, for the page to scale up crisply)
export function renderCharacterPortraits({ size = 160, accessory = 'none', ids = CHARACTERS.map((c) => c.id), style = DEFAULT_STYLE } = {}) {
  if (!STYLES[style]) style = DEFAULT_STYLE;
  const pixel = style === 'pixel';
  if (pixel) size = size >= 200 ? 44 : 22; // shown at twice this, pixelated
  const out = {};
  let s;
  try { s = portraitStudio(); } catch { return out; }
  const { renderer, scene, camera } = s;
  renderer.setPixelRatio(pixel ? 1 : Math.min(globalThis.devicePixelRatio || 1, 2));
  renderer.setSize(size, size, false);
  for (const id of ids) {
    const model = createCharacterModel(id, { accessory, style });
    model.update(0.016);
    model.group.rotation.y = -0.4;
    scene.add(model.group);
    const box = new THREE.Box3().setFromObject(model.group);
    const center = box.getCenter(new THREE.Vector3());
    const height = Math.max(1.7, box.max.y - box.min.y);
    camera.position.set(center.x, center.y + 0.05, -(height * 1.95));
    camera.lookAt(center.x, center.y, center.z);
    renderer.render(scene, camera);
    out[id] = renderer.domElement.toDataURL('image/png');
    scene.remove(model.group);
    model.dispose();
  }
  return out;
}
