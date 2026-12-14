// The renderer: a WebGL canvas with soft bloom (so lights glow), ACES tone mapping and
// graphics quality that adapts to keep 60 frames a second. What's in the world comes from the
// map being played (client/maps/*/client.js), mounted with world.mount(map).
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPixelatedPass } from 'three/examples/jsm/postprocessing/RenderPixelatedPass.js';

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

function adaptiveQuality({ renderer, scene, camera, composer, bloom, maxRatio, pixel, flat }) {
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
      if (pixel.on) pixel.composer.render();
      else if (glow > 0) composer.render();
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
  const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 200);
  camera.position.set(0, 1.6, 3);

  // The glow pass draws into its own buffer, which gets no antialiasing unless asked for:
  // without it, thin and tiny bright things (fairy lights, LEDs, neon, edges) crawl and
  // sparkle as you move, and the glow around them pulses. 4x multisampling keeps them steady.
  const target = new THREE.WebGLRenderTarget(innerWidth * maxRatio, innerHeight * maxRatio, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.55, 0.5, 0.9);
  composer.addPass(bloom);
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
  });

  // The Blueprint look (design/style-explore/sheets/sheet-blueprint.png): flat unlit fills and
  // white ink lines, drawn straight to the screen with exact colours (no tone mapping or glow)
  const flat = { on: false, noGlow: false };
  const quality = adaptiveQuality({ renderer, scene, camera, composer, bloom, maxRatio, pixel, flat });

  // Each look sets up the renderer its own way
  function useLook(look) {
    const on = look === 'pixel';
    const isFlat = look === 'blueprint';
    // The Woodblock look (design/style-explore/sheets/sheet-woodblock.png): exact printed
    // colours (no tone mapping) and no glow, but it keeps its light and shadows
    const print = look === 'woodblock';
    flat.noGlow = print;
    const toneMapping = on || isFlat || print ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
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
      if (mounted) { scene.remove(mounted.root); mounted.dispose?.(); }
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
