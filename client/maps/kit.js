// Small helpers for building map scenes in the Sunset Lo-fi look.
import * as THREE from 'three';

export const soft = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...opts });
export const flat = (color, opts = {}) => soft(color, { flatShading: true, ...opts });
// Unlit and brighter than white, so bloom makes it glow
export const glow = (color, boost = 3) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(boost), toneMapped: false });

// Dust, snow and sparks (THREE.Points) shrink away over the last meter in front of your eyes: a mote that drifts right
// past them doesn't flash up as a big white disc
export function shyPoints(mat) {
  mat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <logdepthbuf_vertex>', 'gl_PointSize *= smoothstep( 0.2, 1.1, - mvPosition.z );\n#include <logdepthbuf_vertex>'); };
  return mat;
}

// Drawn boxes are this much bigger than asked for (meters, half of it on each side): boxes that only just touch
// would let single dots of light through along the joint. Only what's drawn; what stops you keeps its exact size
export const HAIR = 0.0006;

// A shadow map holds only the sides that face away from the sun, so right beside the inner side of a wall or under a roof
// a strip of light gets in. With the outer sides in it too, that light stays out. Called once a map's root is built.
// And everything solid takes shadows: a sheet of paper that didn't would be sunlit in the middle of a dark room
export function solidShadows(root) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    const mats = [o.material].flat();
    if (o.castShadow) for (const m of mats) if (m.side === THREE.FrontSide && !m.transparent) m.shadowSide ??= THREE.DoubleSide;
    if (!o.receiveShadow && mats.every((m) => m.lights !== false && !m.transparent && !m.isMeshBasicMaterial && !m.isShaderMaterial)) o.receiveShadow = true;
  });
}

// Lettering with a widest width (fillText's fourth number) is squeezed by the browser when it's too long. A little of
// that looks fine; from there on it's set smaller instead, so letters never get thin and tall
export function roomy(c) {
  if (c.roomy) return c;
  const put = c.fillText; c.roomy = true;
  c.fillText = (text, x, y, max) => {
    if (max === undefined) return put.call(c, text, x, y);
    const font = c.font, size = parseFloat(/([\d.]+)px/.exec(font)?.[1] ?? 0), wide = c.measureText(text).width;
    // (a wide typeface can take more of it than a narrow one)
    const least = Math.min(0.82, 0.5 / (wide / size / Math.max(1, String(text).length))), k = max / (wide * least);
    if (!(k < 1)) return put.call(c, text, x, y, max);
    c.font = font.replace(/[\d.]+px/, `${size * k}px`); put.call(c, text, x, y, max); c.font = font;
  };
  return c;
}

// A texture drawn on a canvas; texture.userData.redraw() draws it again (e.g. after a font loads)
export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  let last = [];
  const redraw = (...args) => { last = args; draw(c.getContext('2d'), w, h, ...args); tex.needsUpdate = true; };
  redraw();
  // (its letters should be there by now, see fonts.js. If the line was too slow for that: again when they are)
  if (globalThis.document?.fonts?.status === 'loading') document.fonts.ready.then(() => redraw(...last)).catch(() => {});
  tex.userData.redraw = redraw;
  tex.userData.canvas = c;
  return tex;
}

// A wisp of steam: thins out softly toward its edge (for points whose colors have a fourth part: how thick each one is)
export const wisp = () => canvasTexture(64, 64, (c) => {
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, `rgba(255,255,255,${((1 - i / 8) ** 2 * 0.9).toFixed(3)})`);
  c.fillStyle = g; c.fillRect(0, 0, 64, 64);
});

// A mesh that casts and receives shadows
export function solid(geo, material, pos, rot) {
  const m = new THREE.Mesh(geo, material);
  m.castShadow = m.receiveShadow = true;
  if (pos) m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  return m;
}

// A box given by its min and max corners (handy for walls and floors). collider: solid to walk on/into.
export function boxBetween(min, max, material, { collider = true, shadow = true } = {}) {
  const size = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
  const m = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  m.position.set((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
  m.castShadow = m.receiveShadow = shadow;
  if (collider) m.userData.collider = true;
  return m;
}

// Takes a light with shadows along with somebody: it shines on (x, y, z) from `from` away. It moves in steps that are
// whole dots of its shadow map, so the edges of the shadows stay where they are.
const UP = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(), over = new THREE.Vector3(), back = new THREE.Vector3();
export function carryLight(light, x, y, z, from, step = 1.5) {
  const c = light.shadow.camera, map = light.shadow.mapSize;
  back.copy(from).normalize(); side.crossVectors(UP, back).normalize(); over.crossVectors(back, side);
  const snap = (v, size, dots) => { const s = Math.max(1, Math.round((step * dots) / size)) * (size / dots); return Math.round(v / s) * s; };
  const a = snap(x * side.x + z * side.z, c.right - c.left, map.x), b = snap(x * over.x + y * over.y + z * over.z, c.top - c.bottom, map.y);
  light.target.position.copy(side).multiplyScalar(a).addScaledVector(over, b).addScaledVector(back, (y - b * over.y) / back.y);
  light.position.copy(light.target.position).add(from);
}

// A flat sign with text on it (notes, labels), facing +Z
export function label(text, { width = 0.3, height = 0.2, bg = '#fff4c2', fg = '#3b2a5c', font = 'Quicksand', size = 34, lines = null } = {}) {
  const pxW = 512, pxH = Math.round((512 * height) / width);
  const tex = canvasTexture(pxW, pxH, (c, w, h) => {
    c.fillStyle = bg; c.fillRect(0, 0, w, h);
    c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `700 ${size}px ${font}, sans-serif`;
    const rows = lines ?? wrap(c, text, w - 40);
    rows.forEach((row, i) => c.fillText(row, w / 2, h / 2 + (i - (rows.length - 1) / 2) * size * 1.2));
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }));
}

export function wrap(c, text, maxWidth) {
  const words = String(text).split(' ');
  const rows = [];
  let row = '';
  for (const word of words) {
    const next = row ? `${row} ${word}` : word;
    if (c.measureText(next).width > maxWidth && row) { rows.push(row); row = word; } else row = next;
  }
  if (row) rows.push(row);
  return rows;
}

// Something you can press E on: tags the object (and lets the map look it up by id)
export function interactive(obj, id, extra = {}) {
  obj.userData = { ...obj.userData, id, ...extra };
  return obj;
}
