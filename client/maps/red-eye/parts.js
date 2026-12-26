// The bin everything in Red-Eye that never moves goes into: a few thousand seats, latches, cushions
// and cups, drawn as a few dozen meshes. Pieces in a plain color share one material per finish (the
// color goes to their corners); every 10 m of a deck is its own mesh, so only what's in front of you
// is drawn (and only the decks you can see: decks.js).
import * as THREE from 'three';
import { lit } from './light.js';
import { deckOf } from './decks.js';

const REACH = 10; // meters of airplane per mesh
const FINISH = [0.15, 0.3, 0.45, 0.6, 0.75, 0.95], SHINE = [0, 0.35, 0.7];
const nearest = (list, v) => list.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));

export function partsBin(root, env) {
  const finishes = new Map(), bins = new Map();
  const at = new THREE.Vector3(), turn = new THREE.Quaternion(), size = new THREE.Vector3(), euler = new THREE.Euler(), box = new THREE.Box3();

  // A plain standard material: nothing but its color, how rough it is, and how much like metal
  const plain = (mat) => mat.userData.plain;
  function finish(mat) {
    const rough = nearest(FINISH, mat.roughness), shine = nearest(SHINE, mat.metalness), key = `${rough}|${shine}`;
    if (!finishes.has(key)) finishes.set(key, shiny(lit(new THREE.MeshStandardMaterial({ roughness: rough, metalness: shine, vertexColors: true })), env));
    return finishes.get(key);
  }
  // geo stays as it is (the same one can be put down many times); matrix instead of pos, rot, scale
  function put(geo, mat, pos = [0, 0, 0], rot = null, scale = null, matrix = null) {
    const m = matrix ?? new THREE.Matrix4().compose(at.set(...pos), rot ? turn.setFromEuler(euler.set(...rot)) : turn.identity(), scale ? size.set(...scale) : size.set(1, 1, 1));
    if (!geo.boundingSphere) geo.computeBoundingSphere();
    if (!geo.boundingBox) geo.computeBoundingBox();
    const { min, max } = box.copy(geo.boundingBox).applyMatrix4(m), deck = deckOf(min.y, max.y);
    const z = at.copy(geo.boundingSphere.center).applyMatrix4(m).z, look = plain(mat) ? finish(mat) : mat, key = `${look.uuid}|${deck}|${geo.boundingSphere.radius > REACH ? 'long' : Math.floor((z + 28) / REACH)}`;
    let bin = bins.get(key);
    if (!bin) bins.set(key, (bin = { mat: look, list: [] }));
    bin.list.push({ geo, m, color: plain(mat) ? mat.color : null });
  }
  function build() {
    const out = [], v = new THREE.Vector3(), turned = new THREE.Matrix3();
    for (const { mat, list } of bins.values()) {
      let nv = 0, ni = 0;
      for (const { geo } of list) { nv += geo.attributes.position.count; ni += geo.index ? geo.index.count : geo.attributes.position.count; }
      const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = mat.vertexColors ? new Float32Array(nv * 3) : null, index = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
      let a = 0, i = 0;
      for (const { geo, m, color } of list) {
        const p = geo.attributes.position, n = geo.attributes.normal, t = geo.attributes.uv, c = geo.attributes.color;
        turned.getNormalMatrix(m);
        for (let k = 0; k < p.count; k++) {
          v.fromBufferAttribute(p, k).applyMatrix4(m).toArray(pos, (a + k) * 3);
          if (n) v.fromBufferAttribute(n, k).applyMatrix3(turned).normalize().toArray(nor, (a + k) * 3);
          if (t) { uv[(a + k) * 2] = t.getX(k); uv[(a + k) * 2 + 1] = t.getY(k); }
          if (col) { const q = (a + k) * 3; if (color) color.toArray(col, q); else if (c) { col[q] = c.getX(k); col[q + 1] = c.getY(k); col[q + 2] = c.getZ(k); } else col[q] = col[q + 1] = col[q + 2] = 1; }
        }
        if (geo.index) { const ix = geo.index.array; for (let k = 0; k < ix.length; k++) index[i + k] = ix[k] + a; i += ix.length; } else { for (let k = 0; k < p.count; k++) index[i + k] = a + k; i += p.count; }
        a += p.count;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      if (col) geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geo.setIndex(new THREE.BufferAttribute(index, 1));
      const o = new THREE.Mesh(geo, mat);
      o.raycast = () => {}; o.userData.keep = true; // (already as few as they can be)
      if (mat.userData.overhead) o.userData.merged = list.length; // a ceiling to bump your head on (ceiling.js)
      if (mat.transparent) o.renderOrder = 2;
      root.add(o); out.push(o);
    }
    bins.clear();
    return out;
  }
  return { put, build };
}

// What's smooth enough shows the cabin's lights in it
export function shiny(mat, env) {
  if (env && (mat.roughness <= 0.5 || mat.metalness > 0.1)) { mat.envMap = env; mat.envMapIntensity = 0.75; }
  return mat;
}
