// Back by Noon's holes in time. The four squares stand far apart in one world and only one is ever drawn: the one
// you're in. An arch is a pane that shows a picture of another square, taken this very frame from exactly where
// you'd be standing there, so it looks like a hole; and when your eyes pass the arch you're moved over, so it is one.
// The looking glass does the same without an arch around it.
import * as THREE from 'three';
import { ARCH, ARCHES, OFF, eraOf } from './data.js';

export const SHIFT = 0.178; // the pane hangs a little to the far side, so you never see past its edge
const VERT = 'varying vec4 vAt; varying vec2 vUv; void main() { vUv = uv; vAt = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = vAt; }';
// live: 0 the painted view, 1 this frame's picture, 2 the same but already finished for the screen
const FRAG = `uniform sampler2D map; uniform sampler2D still; uniform float live; uniform float t; uniform vec3 ground; varying vec4 vAt; varying vec2 vUv;
  void main() {
    vec2 at = vAt.xy / vAt.w * 0.5 + 0.5;
    if (live > 1.5) { gl_FragColor = vec4(texture2D(map, at).rgb, 1.0); return; }
    vec2 w = vec2(sin(vUv.y * 9.0 + t) * 0.0025, 0.0);
    vec3 far = vUv.y > 0.34 ? texture2D(still, vec2(0.36 + vUv.x * 0.12, (vUv.y - 0.34) * 0.8) + w).rgb : ground * (0.75 + vUv.y);
    gl_FragColor = vec4(live > 0.5 ? texture2D(map, at).rgb : far, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export function archShape(r = ARCH.half, h = ARCH.h) { const s = new THREE.Shape(); s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, Math.PI, false); s.lineTo(-r, 0); return s; }

// years: [{ root, sky, ground, fog, sun: [color, strength, x, y, z], hemi: [sky, ground, strength] }]
export function createTime({ ctx, root, years, sun, hemi }) {
  const { renderer, scene } = ctx, size = new THREE.Vector2(), cam = new THREE.PerspectiveCamera(), frustum = new THREE.Frustum(), m4 = new THREE.Matrix4(), v = new THREE.Vector3(), plane = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4();
  cam.matrixAutoUpdate = cam.matrixWorldAutoUpdate = false;
  const on = [false, false, false], stale = [true, true, true, true], eye = new THREE.Vector3(), glass = { on: false, year: 0 };
  let shown = -1, busy = false, t = 0, frame = 0;
  // One sun, and a shadow picture for each year
  const shadows = years.map(() => { const s = new THREE.DirectionalLight().shadow, c = s.camera; s.mapSize.set(2048, 2048); c.left = c.bottom = -31; c.right = c.top = 31; c.near = 1; c.far = 90; c.updateProjectionMatrix(); s.bias = -0.0004; s.normalBias = 0.035; return s; });

  // ---------- The panes ----------
  const panes = [], paneGeo = new THREE.ShapeGeometry(archShape(), 24);
  { const p = paneGeo.attributes.position, uv = paneGeo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * ARCH.half) + 0.5, p.getY(i) / ARCH.h); }
  const material = () => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, uniforms: { map: { value: null }, still: { value: null }, live: { value: 0 }, t: { value: 0 }, ground: { value: new THREE.Color() } } });
  for (let e = 0; e < 4; e++) ARCHES.forEach((arch, a) => {
    const o = new THREE.Mesh(paneGeo, material()), to = arch.to[e]; o.position.set(arch.at[0] + e * OFF, 0, arch.at[1]); o.raycast = () => {}; o.userData.keep = true; o.visible = false;
    o.material.uniforms.still.value = years[to].sky; o.material.uniforms.ground.value.set(years[to].ground);
    const pane = { o, e, a, to, z: arch.at[1], x: arch.at[0] + e * OFF, slot: -1 };
    o.onBeforeRender = (r, s, camera) => { if (busy) { o.material.uniforms.live.value = 0; o.material.uniformsNeedUpdate = true; return; } if (pane.slot >= 0) look(pane.slot, camera, e, to, o.material, pane); else o.material.uniforms.live.value = 0; o.material.uniforms.t.value = t; o.material.uniformsNeedUpdate = true; };
    root.add(o); panes.push(pane);
  });
  // The looking glass: a round pane right in front of you
  const lens = new THREE.Mesh(new THREE.CircleGeometry(1, 56), material()); lens.material.depthTest = false; lens.material.depthWrite = false; lens.renderOrder = 999; lens.frustumCulled = false; lens.raycast = () => {}; lens.visible = false; lens.userData.keep = true; root.add(lens);
  lens.onBeforeRender = (r, s, camera) => { if (!busy) { look(0, camera, eraOf(camera.position.x), glass.year, lens.material, null); lens.material.uniformsNeedUpdate = true; } };

  // ---------- Taking the picture ----------
  const targets = {};
  function target(slot, direct) {
    const k = `${slot}${direct ? 'd' : ''}`; renderer.getDrawingBufferSize(size); const f = Math.min(1, 2048 / size.x) * (slot ? 0.6 : 1), w = Math.max(2, Math.round(size.x * f)), h = Math.max(2, Math.round(size.y * f)); let T = targets[k];
    if (!T) { T = targets[k] = new THREE.WebGLRenderTarget(w, h, { type: direct ? THREE.UnsignedByteType : THREE.HalfFloatType, samples: slot ? 0 : 4 }); if (direct) { T.isXRRenderTarget = true; T.texture.colorSpace = THREE.SRGBColorSpace; T.texture.internalFormat = 'RGBA8'; } } // (finished exactly like the screen, so nothing has to be built twice)
    else if (T.width !== w || T.height !== h) T.setSize(w, h);
    return T;
  }
  function light(e) {
    const y = years[e]; for (let i = 0; i < 4; i++) years[i].root.visible = i === e;
    const [color, k, x, h, z] = y.sun; sun.color.set(color); sun.intensity = k; sun.position.set(e * OFF + x, h, z); sun.target.position.set(e * OFF, 0, 0); sun.shadow = shadows[e]; sun.updateMatrixWorld(); sun.target.updateMatrixWorld();
    hemi.color.set(y.hemi[0]); hemi.groundColor.set(y.hemi[1]); hemi.intensity = y.hemi[2]; scene.fog = y.fog; scene.background?.set?.(y.fog.color);
  }
  const box = new THREE.Vector4();
  // Where an arch is in the picture (0 to 1): [x0, y0, x1, y1]
  function bounds(pane, camera) {
    let x0 = 1, y0 = 1, x1 = 0, y1 = 0; for (const dx of [-1, 1]) for (const y of [0, ARCH.h]) for (const dz of [-SHIFT, SHIFT]) { v.set(pane.x + dx * ARCH.half, y, pane.z + dz).applyMatrix4(camera.matrixWorldInverse); if (v.z > -0.12) return box.set(0, 0, 1, 1); v.applyMatrix4(camera.projectionMatrix); x0 = Math.min(x0, v.x * 0.5 + 0.5); x1 = Math.max(x1, v.x * 0.5 + 0.5); y0 = Math.min(y0, v.y * 0.5 + 0.5); y1 = Math.max(y1, v.y * 0.5 + 0.5); }
    return box.set(Math.max(0, x0 - 0.01), Math.max(0, y0 - 0.01), Math.min(1, x1 + 0.01), Math.min(1, y1 + 0.01));
  }
  function look(slot, camera, from, to, mat, pane) {
    const was = renderer.getRenderTarget(), direct = was === null, T = target(slot, direct), auto = renderer.shadowMap.autoUpdate, need = renderer.shadowMap.needsUpdate, live = shown;
    cam.matrixWorld.copy(camera.matrixWorld); cam.matrixWorld.elements[12] += (to - from) * OFF; cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); cam.projectionMatrix.copy(camera.projectionMatrix); cam.position.setFromMatrixPosition(cam.matrixWorld); cam.near = camera.near; cam.far = camera.far;
    if (pane) {
      // Nothing that stands between you and the arch over there belongs in the picture (but people half through it do)
      const side = Math.sign(cam.position.z - pane.z) || 1, gap = Math.abs(cam.position.z - pane.z);
      if (gap > 1.4) { plane.setFromNormalAndCoplanarPoint(v.set(0, 0, -side), new THREE.Vector3(0, 0, pane.z + side)).applyMatrix4(cam.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const P = cam.projectionMatrix.elements; q.set((Math.sign(clip.x) + P[8]) / P[0], (Math.sign(clip.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); clip.multiplyScalar(2 / clip.dot(q)); P[2] = clip.x; P[6] = clip.y; P[10] = clip.z + 1; P[14] = clip.w; }
      bounds(pane, camera);
    } else { const h = 0.34, w = 0.34 / camera.aspect; if (camera.aspect >= 1) box.set(0.5 - w, 0.5 - h, 0.5 + w, 0.5 + h); else box.set(0.16, 0.5 - 0.34 * camera.aspect, 0.84, 0.5 + 0.34 * camera.aspect); }
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    T.scissorTest = true; T.scissor.set(Math.floor(box.x * T.width), Math.floor(box.y * T.height), Math.ceil((box.z - box.x) * T.width), Math.ceil((box.w - box.y) * T.height)); T.viewport.set(0, 0, T.width, T.height);
    // that very arch has no pane in the picture, or you'd be looking at its back
    const twin = pane && panes.find((p) => p.e === to && p.a === pane.a), seen = twin?.o.visible, lensOn = lens.visible; if (twin) twin.o.visible = false; lens.visible = false;
    busy = true; light(to); renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = stale[to] || !shadows[to].map || (renderer.shadowMap.live && frame % 12 === to * 3); stale[to] = false; const upd = scene.matrixWorldAutoUpdate; scene.matrixWorldAutoUpdate = false;
    renderer.setRenderTarget(T); if (renderer.autoClear === false) renderer.clear(); renderer.render(scene, cam);
    scene.matrixWorldAutoUpdate = upd; light(live); renderer.shadowMap.autoUpdate = auto; renderer.shadowMap.needsUpdate = need; busy = false; if (twin) twin.o.visible = seen; lens.visible = lensOn;
    renderer.setRenderTarget(was); if (camera.viewport) renderer.state.viewport(camera.viewport);
    mat.uniforms.map.value = T.texture; mat.uniforms.live.value = direct ? 2 : 1;
  }

  // A photograph of a year, as pixels (upside down, the way the card hands them over)
  function photograph(e, { from, look: at, fov }, w, h) {
    const T = new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedByteType, samples: 4 }); T.isXRRenderTarget = true; T.texture.colorSpace = THREE.SRGBColorSpace; T.texture.internalFormat = 'RGBA8';
    const c = new THREE.PerspectiveCamera(fov, w / h, 0.2, 200), was = renderer.getRenderTarget(), back = Math.max(0, shown), px = new Uint8Array(w * h * 4), vis = panes.map((p) => p.o.visible), lensOn = lens.visible, need = renderer.shadowMap.needsUpdate; c.position.set(from[0] + e * OFF, 1.45, from[1]); c.lookAt(at[0] + e * OFF, at[1], at[2]); c.updateMatrixWorld(); c.updateProjectionMatrix();
    for (const p of panes) p.o.visible = false; lens.visible = false; busy = true; light(e); renderer.shadowMap.needsUpdate = true; renderer.setRenderTarget(T); renderer.render(scene, c); renderer.readRenderTargetPixels(T, 0, 0, w, h, px); renderer.setRenderTarget(was); light(back); busy = false; renderer.shadowMap.needsUpdate = need; stale[e] = true; panes.forEach((p, i) => { p.o.visible = vis[i]; }); lens.visible = lensOn; T.dispose(); return { px, camera: c };
  }

  // ---------- Every frame ----------
  // The last word before the picture is drawn. In third person the camera can still be on the other side of an arch
  function view(camera) {
    frame++; let e = eraOf(camera.position.x); if (!Number.isFinite(e)) e = 3;
    if (Math.abs(eye.x - camera.position.x) < 6) for (const p of panes) if (p.e === e && on[p.a]) { const a = camera.position.z - p.z, b = eye.z - p.z; if (a * b < 0) { const k = a / (a - b), x = camera.position.x + (eye.x - camera.position.x) * k, y = camera.position.y + (eye.y - camera.position.y) * k; if (Math.abs(x - p.x) < ARCH.half + 0.2 && y < ARCH.h + 0.3) { camera.position.x += (p.to - e) * OFF; e = p.to; break; } } }
    camera.updateMatrixWorld(); if (e !== shown) { shown = e; stale[e] = true; } light(e); if (stale[e]) { renderer.shadowMap.needsUpdate = true; stale[e] = false; }
    frustum.setFromProjectionMatrix(m4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const near = [];
    for (const p of panes) { p.slot = -1; p.o.visible = on[p.a]; p.o.position.z = p.z + (camera.position.z < p.z ? SHIFT : -SHIFT); p.o.updateMatrixWorld(); if (p.e === e && on[p.a] && frustum.intersectsObject(p.o)) near.push([Math.hypot(p.x - camera.position.x, p.z - camera.position.z), p]); }
    const most = (renderer.shadowMap.live ? 3 : 2) - (glass.on ? 2 : 0); near.sort((a, b) => a[0] - b[0]).slice(0, Math.max(0, most)).forEach(([, p], i) => { p.slot = i + (glass.on ? 1 : 0); });
    lens.visible = glass.on && glass.year !== e; if (lens.visible) { const d = 0.13, half = d * Math.tan((camera.fov * Math.PI) / 360), r = 0.64 * half * Math.min(1, camera.aspect); lens.position.set(0, 0, -d).applyQuaternion(camera.quaternion).add(camera.position); lens.quaternion.copy(camera.quaternion); lens.scale.setScalar(r); lens.updateMatrixWorld(); }
  }
  // Did you just walk through one? Returns how far to move you, in years' squares
  let last = null;
  function crossed(at) {
    eye.copy(at); const was = last; last = at.clone(); if (!was || was.distanceTo(at) > 1.6) return null;
    const e = eraOf(at.x); for (const p of panes) if (p.e === e && on[p.a]) { const a = was.z - p.z, b = at.z - p.z; if ((a < 0) === (b < 0)) continue; const k = a / (a - b), x = was.x + (at.x - was.x) * k; if (Math.abs(x - p.x) < ARCH.half && at.y < ARCH.h) { const dx = (p.to - e) * OFF; last.x += dx; eye.x += dx; return { a: p.a, from: e, to: p.to, dx }; } }
    return null;
  }
  return {
    on, glass, view, photograph, light, crossed, panes, get shown() { return shown; }, changed(e) { stale[e] = true; }, tick(dt, at) { t = at ?? t + dt; },
    // somebody else went through: their figure goes with them instead of sliding across
    follow(others) { for (const o of others.values()) { const d = o.target.x - o.mesh.position.x; if (Math.abs(d) > OFF / 2) o.mesh.position.x += Math.round(d / OFF) * OFF; } },
    dispose() { for (const T of Object.values(targets)) T.dispose(); for (const s of shadows) s.dispose(); paneGeo.dispose(); lens.geometry.dispose(); for (const p of panes) p.o.material.dispose(); lens.material.dispose(); },
  };
}
