// Thin flat things (posters, signs, notes, labels, cut-outs) are single planes that only face
// one way, so from behind they vanished. This gives each one a back: a plain sheet in the
// picture's own average color (so no mirrored writing), or, for plain and see-through sheets,
// simply draws both sides. Called on a map's root once it's built (and by mergeStatic, so the
// backs get merged with everything else).
import * as THREE from 'three';

const DONE = Symbol('two-sided');
const backs = new WeakMap(); // front material -> its back's material
const size = new THREE.Vector3(), white = new THREE.Color(1, 1, 1);
const flipped = new WeakMap(); // geometry -> the same, facing the other way

// The average color of a canvas or image texture (white when it can't be read)
function averageColor(tex) {
  const img = tex?.image;
  const out = new THREE.Color(1, 1, 1);
  if (!img || typeof document === 'undefined') return out;
  try {
    // (a small copy, then the mean of its pixels: straight down to one pixel would only sample a
    // few of them, and might pick up the lettering instead of the paper)
    const N = 24, c = document.createElement('canvas'); c.width = c.height = N;
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, N, N);
    const px = g.getImageData(0, 0, N, N).data, sum = [0, 0, 0];
    let weight = 0;
    for (let i = 0; i < px.length; i += 4) { const a = px[i + 3]; weight += a; for (let k = 0; k < 3; k++) sum[k] += px[i + k] * a; }
    if (weight) out.setRGB(sum[0] / weight / 255, sum[1] / weight / 255, sum[2] / weight / 255, THREE.SRGBColorSpace);
  } catch {}
  return out;
}

// A cut-out paper's back: its outline, filled with its average color
function silhouette(tex) {
  const c = document.createElement('canvas'); c.width = tex.image.width; c.height = tex.image.height;
  const g = c.getContext('2d');
  g.drawImage(tex.image, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = `#${averageColor(tex).getHexString()}`; g.fillRect(0, 0, c.width, c.height);
  const out = new THREE.CanvasTexture(c);
  out.colorSpace = THREE.SRGBColorSpace; out.anisotropy = 8;
  return out;
}

function backMaterial(mat) {
  let back = backs.get(mat);
  if (back) return back;
  back = mat.clone();
  back.map = mat.userData.paper ? silhouette(mat.map) : null; back.emissiveMap = null; back.alphaMap = null; back.normalMap = null; back.bumpMap = null;
  const paint = () => {
    back.color.copy(mat.userData.paper ? mat.color ?? white : averageColor(mat.map).multiply(mat.color ?? white));
    if (back.emissive) back.emissive.copy(mat.emissive).multiply(back.color);
  };
  paint();
  // (a picture with letters on it is painted again once its font is there: then so is its back. After the fronts, which wait for the same moment)
  if (!mat.userData.paper) globalThis.document?.fonts?.ready.then(() => setTimeout(paint, 0)).catch(() => {});
  back.side = THREE.FrontSide;
  backs.set(mat, back);
  return back;
}

// The same triangles wound the other way round, normals turned over
function reversed(geo) {
  let out = flipped.get(geo);
  if (out) return out;
  out = geo.clone();
  if (out.index) {
    const ix = out.index.array;
    for (let i = 0; i + 2 < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
  } else {
    for (const attr of Object.values(out.attributes)) {
      const a = attr.array, n = attr.itemSize;
      for (let i = 0; i + 2 < attr.count; i += 3) for (let k = 0; k < n; k++) { const t = a[(i + 1) * n + k]; a[(i + 1) * n + k] = a[(i + 2) * n + k]; a[(i + 2) * n + k] = t; }
    }
  }
  const nrm = out.attributes.normal;
  if (nrm) for (let i = 0; i < nrm.array.length; i++) nrm.array[i] = -nrm.array[i];
  flipped.set(geo, out);
  return out;
}

const isFlat = (geo) => {
  if (!geo?.attributes?.position) return false;
  if (!geo.boundingBox) geo.computeBoundingBox();
  geo.boundingBox.getSize(size);
  const dims = [size.x, size.y, size.z].sort((a, b) => a - b);
  return dims[0] < 1e-5 && dims[1] > 0 && dims[2] <= 4; // sheets, not floors, walls or ceilings
};

export function giveBacks(root) {
  const fronts = [];
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.userData[DONE] || o.userData.isBack) return;
    const mat = o.material;
    if (!mat || Array.isArray(mat) || mat.visible === false || mat.side !== THREE.FrontSide) return;
    if (!isFlat(o.geometry)) return;
    fronts.push(o);
  });
  for (const o of fronts) {
    o.userData[DONE] = true;
    const mat = o.material;
    // plain or see-through sheets: both sides drawn (a see-through one shows its picture backward)
    // (a cut-out paper, userData.paper, has a front and a blank back like any other picture)
    if (!mat.map || mat.transparent || mat.alphaTest > 0 && !mat.userData.paper || mat.blending !== THREE.NormalBlending || !mat.isMeshStandardMaterial && !mat.isMeshLambertMaterial && !mat.isMeshPhongMaterial && !mat.isMeshBasicMaterial) {
      mat.shadowSide ??= THREE.FrontSide; // shadows as before
      mat.side = THREE.DoubleSide;
      continue;
    }
    // a picture: a blank back in its colors, the same outline facing the other way
    const back = new THREE.Mesh(reversed(o.geometry), backMaterial(mat));
    back.userData.isBack = true;
    back.castShadow = false;
    back.receiveShadow = o.receiveShadow;
    back.raycast = () => {}; // aiming goes by the front
    o.add(back);
  }
  return fronts.length;
}
