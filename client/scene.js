// The renderer: a WebGL canvas with soft bloom (so lights glow), ACES tone mapping and
// graphics quality that adapts to keep 60 frames a second. What's in the world comes from the
// map being played (client/maps/*/client.js), mounted with world.mount(map).
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPixelatedPass } from 'three/examples/jsm/postprocessing/RenderPixelatedPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { setClayDetail } from './clay-material.js';

// Everything a map holds on the graphics card: shapes, pictures and shadow maps. A game starts with a fresh copy of its
// map, so whatever isn't handed back piles up with every restart. (Anything shared that's still in use is simply sent
// to the card again the next time it's drawn. Shaders are kept: the next map often needs the same ones.)
export function holdings(root) {
  const found = new Set();
  root.traverse((o) => {
    if (o.geometry) found.add(o.geometry);
    if (o.isInstancedMesh || o.isLight) found.add(o);
    for (const m of [o.material, o.customDepthMaterial].flat()) {
      if (!m) continue;
      for (const v of Object.values(m)) if (v?.isTexture) found.add(v);
      for (const u of Object.values(m.uniforms ?? {})) if (u?.value?.isTexture) found.add(u.value);
    }
  });
  return [...found].filter((x) => typeof x.dispose === 'function');
}

// The clay look's miniature blur: the top and bottom of the picture go soft, a wide band across
// the middle stays sharp, as in a photo of a tabletop model. One pass per direction.
const TiltShiftShader = {
  uniforms: { tDiffuse: { value: null }, step: { value: new THREE.Vector2() } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 step; varying vec2 vUv;
    void main() {
      float k = smoothstep(0.2, 0.5, abs(vUv.y - 0.5));
      vec2 d = step * k;
      vec4 sum = texture2D(tDiffuse, vUv) * 0.1633;
      sum += (texture2D(tDiffuse, vUv - d) + texture2D(tDiffuse, vUv + d)) * 0.1531;
      sum += (texture2D(tDiffuse, vUv - 2.0 * d) + texture2D(tDiffuse, vUv + 2.0 * d)) * 0.12245;
      sum += (texture2D(tDiffuse, vUv - 3.0 * d) + texture2D(tDiffuse, vUv + 3.0 * d)) * 0.0918;
      sum += (texture2D(tDiffuse, vUv - 4.0 * d) + texture2D(tDiffuse, vUv + 4.0 * d)) * 0.051;
      gl_FragColor = sum;
    }`,
};
const TILT = 1.4;

// The noir look's black and white: every color drained to its gray, except a pure, deep red
// (the darkroom's safelight), which keeps a little of itself
const NoirShader = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      float gray = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
      float red = clamp(((c.r - max(c.g, c.b)) / max(c.r, 1e-4) - 0.7) * 3.0, 0.0, 1.0);
      gl_FragColor = vec4(mix(vec3(gray), c.rgb, red * 0.8), c.a);
    }`,
}; // the blur's reach at the very top and bottom, in screen pixels per tap

// Graphics quality. The goal is never to drop below 60 frames a second; screens faster than
// 60 Hz (120, 144, ...) get every frame they can show, since the game draws once per screen
// refresh. In 'auto' mode, while more than one frame in ten takes longer than 1/55 s, the
// quality steps down (bloom off, lower resolution, then shadows drawn once a second instead
// of every frame); after a while at a lower level it tries the level above again, and steps
// back down if that's too slow, waiting longer before the next try. One-off hitches (loading a model, compiling a shader)
// are ignored. 'high' keeps full quality, 'low' keeps the cheapest.
export const GRAPHICS_MODES = ['auto', 'high', 'low'];
const SLOW = 1 / 55; // a frame slower than this would show as under 60 fps
const HITCH = 0.1; // frames slower than this are one-off hitches, not counted
const PIXEL_SIZE = 4; // the pixel look's chunky pixels, in screen pixels

function adaptiveQuality({ renderer, scene, camera, composer, bloom, maxRatio, pixel, flat, clay, noir }) {
  const GLOW = bloom.strength;
  let glow = 1; // how much of the glow is showing: it fades in and out instead of popping
  const LEVELS = [
    { bloom: true, ratio: maxRatio, shadows: true },
    { bloom: false, ratio: maxRatio, shadows: true },
    { bloom: false, ratio: Math.min(maxRatio, 1.5), shadows: true },
    { bloom: false, ratio: Math.min(maxRatio, 1), shadows: true },
    { bloom: false, ratio: Math.min(maxRatio, 1), shadows: 'static' },
    { bloom: false, ratio: Math.min(maxRatio, 0.75), shadows: 'static' },
  ].filter((l, i, all) => i === 0 || JSON.stringify(l) !== JSON.stringify(all[i - 1]));
  const LOW = LEVELS.length - 1;
  let mode = GRAPHICS_MODES.includes(localStorage.getItem('graphics.mode')) ? localStorage.getItem('graphics.mode') : 'auto';
  let level = mode === 'low' ? LOW : 0;
  let last = 0, frames = 0, slow = 0, hitches = 0, span = 0; // the current judging window
  let fps = 60, fpsFrames = 0, fpsTime = 0; // shown in the FPS counter
  let probing = false, retryIn = 15, wait = 0; // trying a higher level, and when to next
  let shadowAge = 0; // seconds since static shadows were last drawn
  let plain = false; // clay without its thumbprints (see render)
  apply(level, 0);

  function apply(next) {
    level = next;
    const now = LEVELS[level];
    // The pixel look draws a quarter-size picture and scales it up with hard edges, so the
    // screen's resolution doesn't change what it costs: it always runs at ratio 1
    renderer.setPixelRatio(pixel.on ? 1 : now.ratio);
    composer.setPixelRatio(now.ratio);
    // Static shadows: the shadow map is drawn about once a second (without the players, who
    // move) instead of every frame. Turning shadows fully off would make the browser rebuild
    // every material, a visible freeze; this needs no rebuild.
    // Flat looks (blueprint) are unlit, so they draw no shadows and no glow at any level
    renderer.shadowMap.autoUpdate = now.shadows === true && !flat.on;
    if (now.shadows !== true) shadowAge = Infinity;
    frames = slow = hitches = span = 0;
  }
  function judge(dt) {
    span += Math.min(dt, 0.5);
    if (dt > HITCH) hitches++; // one is a hitch; several in a window means it's just slow
    else { frames++; if (dt > SLOW) slow++; }
    if (span < (probing ? 3 : 2)) return;
    const tooSlow = hitches >= 3 || (frames > 0 && slow / frames > 0.1);
    if (tooSlow && level < LOW) {
      if (probing) retryIn = Math.min(retryIn * 2, 240); // that level was too much: wait longer
      probing = false; wait = 0;
      apply(level + 1, level);
    } else {
      if (probing) { probing = false; retryIn = 15; }
      frames = slow = hitches = span = 0;
    }
  }
  return {
    get level() { return level; },
    get levels() { return LEVELS.length; },
    get fps() { return fps; },
    get mode() { return mode; },
    reapply() { apply(level); },
    setMode(next) {
      if (!GRAPHICS_MODES.includes(next)) return;
      mode = next;
      try { localStorage.setItem('graphics.mode', mode); } catch {}
      apply(mode === 'low' ? LOW : 0, level);
      probing = false; retryIn = 15; wait = 0;
    },
    render() {
      const t = performance.now() / 1000;
      const dt = last ? t - last : 1 / 60;
      last = t;
      fpsFrames++; fpsTime += dt;
      if (fpsTime >= 0.5) { fps = fpsFrames / fpsTime; fpsFrames = 0; fpsTime = 0; }
      if (document.hidden) { frames = slow = hitches = span = 0; } // background tabs are throttled
      else if (mode === 'auto') {
        judge(dt);
        // after a while at a lower level, see if the one above is fast enough now
        if (level > 0 && !probing && (wait += Math.min(dt, 0.5)) > retryIn) { probing = true; wait = 0; apply(level - 1, level); }
      }
      let movers = null;
      if (LEVELS[level].shadows === 'static' && !flat.on && (shadowAge += dt) > 1) {
        shadowAge = 0;
        movers = [];
        scene.traverse((o) => { if (o.name.startsWith('character:')) o.traverse((m) => { if (m.castShadow) { m.castShadow = false; movers.push(m); } }); });
        renderer.shadowMap.needsUpdate = true;
      }
      // Fade the glow when the quality level turns it on or off (a pop would read as a flash)
      glow = LEVELS[level].bloom && !flat.on && !flat.noGlow ? Math.min(1, glow + Math.min(dt, 0.1) * 2.5) : Math.max(0, glow - Math.min(dt, 0.1) * 2.5);
      bloom.strength = GLOW * glow;
      // The clay look's soft contact shadows and miniature blur, at full quality only
      const extras = clay.on && LEVELS[level].bloom;
      if (clay.ao.enabled !== extras) clay.ao.enabled = clay.tiltX.enabled = clay.tiltY.enabled = extras;
      // and its thumbprints, left off from the cheapest level until full quality comes back
      // (turning them on or off rebuilds the clay materials, so it doesn't flip back and forth)
      if (level === LOW) plain = true; else if (level === 0) plain = false;
      setClayDetail(!(clay.on && plain));
      if (pixel.on) pixel.composer.render();
      // (the noir look's black and white is a pass too, so it always goes through the passes;
      // the glow pass is skipped while it has nothing to add)
      else if (glow > 0 || extras || noir.enabled) { bloom.enabled = glow > 0; composer.render(); }
      else renderer.render(scene, camera);
      if (movers) for (const m of movers) m.castShadow = true;
    },
  };
}

export function buildScene(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(innerWidth, innerHeight);
  const maxRatio = Math.min(devicePixelRatio, 2);
  renderer.setPixelRatio(maxRatio);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#3b2a5c');
  const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 200);
  camera.position.set(0, 1.6, 3);

  // The glow pass draws into its own buffer, which gets no antialiasing unless asked for:
  // without it, thin and tiny bright things (fairy lights, LEDs, neon, edges) crawl and
  // sparkle as you move, and the glow around them pulses. 4x multisampling keeps them steady.
  const target = new THREE.WebGLRenderTarget(innerWidth * maxRatio, innerHeight * maxRatio, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  // The clay look: soft contact shadows where things meet (ambient occlusion), then the glow,
  // then the miniature blur. Off for every other look.
  const clay = { on: false };
  clay.ao = new GTAOPass(scene, camera, innerWidth, innerHeight);
  clay.ao.updateGtaoMaterial({ radius: 0.55, distanceExponent: 1.6, thickness: 1.2, scale: 1, samples: 12 });
  clay.ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
  clay.ao.blendIntensity = 0.85;
  clay.ao.enabled = false;
  composer.addPass(clay.ao);
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.55, 0.5, 0.9);
  composer.addPass(bloom);
  clay.tiltX = new ShaderPass(TiltShiftShader);
  clay.tiltY = new ShaderPass(TiltShiftShader);
  const tiltSize = () => {
    clay.tiltX.uniforms.step.value.set(TILT / innerWidth, 0);
    clay.tiltY.uniforms.step.value.set(0, TILT / innerHeight);
  };
  tiltSize();
  clay.tiltX.enabled = clay.tiltY.enabled = false;
  composer.addPass(clay.tiltX);
  composer.addPass(clay.tiltY);
  const noir = new ShaderPass(NoirShader);
  noir.enabled = false;
  composer.addPass(noir);
  composer.addPass(new OutputPass());

  // The Pixel Retrotech look (design/style-explore/looks/pixel.js): the scene drawn at a
  // quarter of the size with crisp outlines, scaled up with hard pixel edges
  const pixel = { on: false, composer: new EffectComposer(renderer) };
  pixel.pass = new RenderPixelatedPass(PIXEL_SIZE, scene, camera, { normalEdgeStrength: 0.35, depthEdgeStrength: 0.5 });
  pixel.composer.addPass(pixel.pass);
  pixel.composer.addPass(new OutputPass());
  pixel.composer.setPixelRatio(1);

  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    composer.setSize(innerWidth, innerHeight);
    pixel.composer.setSize(innerWidth, innerHeight);
    bloom.setSize(innerWidth / 2, innerHeight / 2);
    tiltSize();
  });

  // The Blueprint look (design/styles/used/blueprint-workshop.png): flat unlit fills and
  // white ink lines, drawn straight to the screen with exact colors (no tone mapping or glow)
  const flat = { on: false, noGlow: false };
  const quality = adaptiveQuality({ renderer, scene, camera, composer, bloom, maxRatio, pixel, flat, clay, noir });

  // Each look sets up the renderer its own way
  function useLook(look) {
    const on = look === 'pixel';
    const isFlat = look === 'blueprint';
    // The Woodblock look (design/styles/used/ukiyo-e-woodblock.png): exact printed
    // colors (no tone mapping) and no glow, but it keeps its light and shadows
    // Comic Pop (design/maps/14-kapow.md) prints the same way: flat ink colors, no glow
    const print = look === 'woodblock' || look === 'comic';
    flat.noGlow = print;
    // The Clay look (design/maps/07-small-hours.md): tone mapping that keeps candy colors
    // candy-colored (ACES turns pinks orange), plus contact shadows and a miniature blur
    clay.on = look === 'clay';
    // The Noir look (design/maps/09-dead-heat.md): black and white after everything else
    noir.enabled = look === 'noir';
    // pale clay under bright light would cross the usual glow threshold and haze everything:
    // in clay only lit things (lamps, fairy lights) glow
    bloom.threshold = clay.on ? 1.05 : 0.9;
    const toneMapping = on || isFlat || print ? THREE.NoToneMapping : clay.on ? THREE.NeutralToneMapping : THREE.ACESFilmicToneMapping;
    if (on === pixel.on && isFlat === flat.on && renderer.toneMapping === toneMapping) return;
    pixel.on = on;
    flat.on = isFlat;
    renderer.toneMapping = toneMapping;
    renderer.shadowMap.type = on ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
    renderer.domElement.style.imageRendering = on ? 'pixelated' : '';
    quality.reapply();
    // Materials are built for one shadow type and tone mapping: rebuild them for the new one
    scene.traverse((o) => { for (const m of [o.material].flat()) if (m) m.needsUpdate = true; });
  }

  let mounted = null;
  return {
    renderer, scene, camera, quality,
    render: () => quality.render(),
    get map() { return mounted; },
    // Swap the map shown: the old one is taken out (and disposed), the new one added
    mount(map) {
      if (mounted === map) return;
      if (mounted) { scene.remove(mounted.root); const held = holdings(mounted.root); mounted.dispose?.(); for (const x of held) x.dispose(); }
      mounted = map;
      if (!map) return;
      useLook(map.look);
      scene.add(map.root);
      scene.background = new THREE.Color(map.background ?? '#3b2a5c');
      scene.fog = map.fog ?? null;
      renderer.shadowMap.needsUpdate = true;
      // Get the materials ready for drawing without bloom too (the bloom pass draws them
      // another way), so the first switch to a lower quality doesn't freeze
      renderer.compileAsync?.(scene, camera).catch(() => {});
    },
  };
}
