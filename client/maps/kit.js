// Small helpers for building map scenes in the Sunset Lo-fi look.
import * as THREE from 'three';

export const soft = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...opts });
export const flat = (color, opts = {}) => soft(color, { flatShading: true, ...opts });
// Unlit and brighter than white, so bloom makes it glow
export const glow = (color, boost = 3) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(boost), toneMapped: false });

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
