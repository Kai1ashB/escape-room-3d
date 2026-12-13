import * as THREE from 'three';

export const ROOM = 4, H = 3;
export const PLAYER_COLORS = ['#d55e00', '#56b4e9', '#009e73'];

// ---------------- Shared helpers ----------------
export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
export function noise(ctx, w, h, amount, alpha) {
  const img = ctx.getImageData(0, 0, w, h);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * amount;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
    if (alpha !== undefined) img.data[i + 3] = alpha;
  }
  ctx.putImageData(img, 0, 0);
}
// Every style places the same objects
export const LAYOUT = {
  door: { size: [1.2, 2.2, 0.12], pos: [0, 1.1, -ROOM + 0.06] },
  keypad: { size: [0.3, 0.4, 0.06], pos: [1.0, 1.3, -ROOM + 0.06] },
  desk: { size: [1.6, 0.8, 0.8], pos: [-2.5, 0.4, 1.5] },
  shelf: { size: [1.2, 0.08, 0.4], pos: [-ROOM + 0.2, 1.9, -1.2] },
  crate: { size: [0.7, 0.7, 0.7], pos: [2.6, 0.35, -2.2] },
  crate2: { size: [0.5, 0.5, 0.5], pos: [2.75, 0.95, -2.3] },
  key: { size: [0.22, 0.05, 0.09], pos: [-2.5, 0.83, 1.5] },
  painting: { size: [1.2, 0.6], pos: [ROOM - 0.01, 1.7, -1] },
  players: [[-1.4, 0, -0.6, 0.6], [1.6, 0, 0.2, -0.9], [-0.3, 0, -2.2, 0]],
};
export const CLUE = '4 7 2 1';

// Pixel-art texture: draw at tiny size, sample with nearest filtering
export function pixelTexture(w, h, draw) {
  const t = canvasTexture(w, h, draw);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.anisotropy = 1;
  return t;
}
// Place a box from LAYOUT
export function placeBox(scene, key, make) { const { size, pos } = LAYOUT[key]; const o = make(size); o.position.set(...pos); scene.add(o); return o; }
