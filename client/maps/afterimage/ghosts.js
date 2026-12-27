// What an afterimage looks like: the player's own shape, made of light in their own color, with a scan line
// running through it. One mesh and one draw call each. The same shapes, quickly fading, trail behind anybody
// who runs.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createCharacterModel } from '../../character-models.js';

const shapes = new Map();
// Everything a character is wearing, as one plain shape
function shapeOf(character, accessory) {
  const id = `${character}|${accessory}`;
  if (shapes.has(id)) return shapes.get(id);
  const { group } = createCharacterModel(character, { accessory, style: 'neon', player: true }), parts = [];
  group.updateMatrixWorld(true);
  group.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    parts.push(g.applyMatrix4(o.matrixWorld));
  });
  const all = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  shapes.set(id, all);
  return all;
}
const light = (color, opacity) => new THREE.ShaderMaterial({
  transparent: true, toneMapped: false,
  uniforms: { color: { value: new THREE.Color(color) }, time: { value: 0 }, opacity: { value: opacity } },
  vertexShader: `uniform float time; varying vec3 vN; varying vec3 vV; varying float vY;
    float chance(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
    void main() { vec4 w = modelMatrix * vec4(position, 1.0); float row = floor(position.y * 11.0); w.x += step(0.982, chance(row + floor(time * 8.0) * 7.0)) * 0.07;
      vY = position.y; vN = normalize(mat3(modelMatrix) * normal); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform vec3 color; uniform float time; uniform float opacity; varying vec3 vN; varying vec3 vV; varying float vY;
    void main() { float rim = pow(max(0.0, 1.0 - abs(dot(normalize(vN), normalize(vV)))), 1.7), row = 0.78 + 0.22 * step(0.45, fract(vY * 24.0 - time * 1.1)), sweep = smoothstep(0.93, 1.0, 1.0 - abs(fract(vY * 0.5 - time * 0.35) * 2.0 - 1.0));
      gl_FragColor = vec4((color * (0.42 + 1.5 * rim) + vec3(0.5) * sweep) * row, opacity * (0.34 + 0.66 * rim) * row);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
export const TINTS = ['#ff2e88', '#19e3ff', '#f2ff2b', '#b6ff3a', '#ff8a2a', '#b07bff', '#ff5d5d', '#e9f6ff'];

// root: where they're drawn. Returns { echo(id, look, slot), drop(id), trail(look, slot, at, yaw), update(dt, t) }
export function ghosts(root) {
  const echoes = new Map(), pool = [], rings = [], unseen = (o) => { o.raycast = () => {}; o.castShadow = o.receiveShadow = false; o.userData.noCeiling = true; o.userData.keep = true; root.add(o); return o; };
  const glow = (slot) => { const t = (rings[slot % 8] ??= new THREE.CanvasTexture(ringOf(TINTS[slot % 8]))); const o = unseen(new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }))); return o; };
  let time = 0, next = 0;
  return {
    echo(id, { character, accessory }, slot) {
      const key = `${character}|${accessory}|${slot}`; let e = echoes.get(id);
      if (e && e.key !== key) { this.drop(id); e = null; }
      if (!e) { e = { key, mesh: unseen(new THREE.Mesh(shapeOf(character, accessory), light(TINTS[slot % 8], 0.85))), foot: glow(slot), hop: 0 }; echoes.set(id, e); }
      return e;
    },
    has: (id) => echoes.has(id), ids: () => [...echoes.keys()],
    drop(id) { const e = echoes.get(id); if (!e) return; root.remove(e.mesh, e.foot); echoes.delete(id); }, // (nothing to free: the shapes, the rings and the shader are all shared)
    // somebody running: leave one of these behind
    trail({ character, accessory }, slot, at, yaw) {
      if (pool.length < 24) pool.push({ mesh: unseen(new THREE.Mesh(shapeOf(character, accessory), light('#ffffff', 0))), left: 0 });
      const p = pool[next++ % 24] ?? pool[pool.length - 1]; p.mesh.geometry = shapeOf(character, accessory); p.mesh.position.set(...at); p.mesh.rotation.y = yaw; p.left = 1; p.mesh.material.uniforms.color.value.set(TINTS[(slot + (next % 2) * 1) % 8]);
    },
    update(dt, eye, t) {
      time = t ?? time + dt;
      for (const e of echoes.values()) e.mesh.material.uniforms.time.value = time;
      for (const p of pool) { p.left = Math.max(0, p.left - dt / 0.55); const near = eye ? Math.hypot(eye.x - p.mesh.position.x, eye.z - p.mesh.position.z) : 9; p.mesh.visible = p.left > 0 && near > 0.8; p.mesh.material.uniforms.opacity.value = p.left * 0.6 * Math.min(1, (near - 0.8) / 1.2); p.mesh.material.uniforms.time.value = time; }
    },
  };
}
function ringOf(color) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.strokeStyle = color; g.lineWidth = 7; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.stroke(); const f = g.createRadialGradient(64, 64, 0, 64, 64, 60); f.addColorStop(0, color); f.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = 0.5; g.fillStyle = f; g.fillRect(0, 0, 128, 128); return c; }
