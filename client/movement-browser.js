// Browser side of movement: reads the keys, runs the controller in movement.js every
// frame, moves the camera, poses other players' meshes, and guards against Ctrl+W.
//
// Keys: WASD/arrows move · Shift (hold) sprint · Space jump · Ctrl or C (hold) crouch.
// Ctrl+W closes the tab in a normal browser window and pages cannot stop it, so C also
// crouches, other Ctrl shortcuts are blocked while playing, leaving asks for confirmation,
// and the pause menu offers fullscreen with keyboard lock (Chrome/Edge), which lets the
// game keep Ctrl+W.
import * as THREE from 'three';
import { on, emit } from './events.js';
import { ROOM, ROOM_HEIGHT } from './scene.js';
import { createBody, stepBody, requestJump, roomColliders, eyeHeight, STAND_EYE, CROUCH_EYE } from './movement.js';
import './movement.css';

const SPRINT_FOV_KICK = 5; // degrees

let mode = 'lobby';
let body = null;
let camera = null;
let colliders = [];
let baseFov = null;
// Read at load: entering a room rewrites the address to ?room=CODE
const DEBUG = new URLSearchParams(location.search).get('debug') === '1';

// ---------- Game lifecycle ----------
on('mode', ({ mode: next }) => { mode = next; });

on('game-enter', ({ world, camera: cam, others }) => {
  camera = cam;
  baseFov ??= camera.fov;
  colliders = [...roomColliders(ROOM, ROOM_HEIGHT), ...sceneColliders(world.scene)];
  // The room sends eye positions; the body tracks its feet
  body = createBody([camera.position.x, camera.position.y - STAND_EYE, camera.position.z]);
  addEventListener('beforeunload', confirmLeave);
  if (DEBUG) {
    Object.assign((window.__game ??= {}), { camera, others, movement: body, colliders, on });
  }
});

on('game-leave', () => {
  body = null;
  removeEventListener('beforeunload', confirmLeave);
  if (camera && baseFov) { camera.fov = baseFov; camera.updateProjectionMatrix(); }
});

function confirmLeave(e) {
  e.preventDefault();
  e.returnValue = ''; // older browsers need this to show the "Leave site?" prompt
}

// Boxes for every mesh marked solid with userData.collider = true
function sceneColliders(scene) {
  const out = [];
  const b = new THREE.Box3();
  scene.updateMatrixWorld(true);
  scene.traverse((obj) => {
    if (!obj.isMesh || !obj.userData.collider) return;
    b.setFromObject(obj);
    out.push({ min: b.min.toArray(), max: b.max.toArray() });
  });
  return out;
}

export const isCrouching = () => Boolean(body?.crouched);

// ---------- Keyboard ----------
addEventListener('keydown', (e) => {
  if (mode !== 'play') return;
  if (e.code === 'Space') {
    e.preventDefault(); // never scroll the page or press a focused button
    if (!e.repeat && body) requestJump(body);
  } else if (e.ctrlKey && !e.altKey && !e.metaKey) {
    // Crouching holds Ctrl: block Ctrl+S, Ctrl+D, Ctrl+F… (Ctrl+W/T/N can't be blocked
    // in a normal window; fullscreen with keyboard lock catches them too)
    e.preventDefault();
  }
});
addEventListener('keyup', (e) => { if (mode === 'play' && e.code === 'Space') e.preventDefault(); });

// ---------- Every frame ----------
on('tick', ({ dt, camera: cam, others, keys }) => {
  if (body && keys) {
    const has = (...codes) => codes.some((c) => keys.has(c));
    const f = (has('KeyW', 'ArrowUp') ? 1 : 0) - (has('KeyS', 'ArrowDown') ? 1 : 0);
    const r = (has('KeyD', 'ArrowRight') ? 1 : 0) - (has('KeyA', 'ArrowLeft') ? 1 : 0);
    // Same ground directions as LookControls.forward()/right(); camera.rotation.y is the yaw
    const yaw = cam.rotation.y;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    let mx = fx * f + rx * r, mz = fz * f + rz * r;
    const len = Math.hypot(mx, mz);
    if (len > 0) { mx /= len; mz /= len; }

    const events = stepBody(body, {
      move: [mx, mz],
      sprint: has('ShiftLeft', 'ShiftRight'),
      crouch: has('ControlLeft', 'ControlRight', 'KeyC'),
    }, dt, colliders);
    for (const { type, ...detail } of events) emit(type, detail);

    cam.position.set(body.pos[0], body.pos[1] + eyeHeight(body), body.pos[2]);

    // Subtle FOV kick while actually sprinting on the ground
    const fast = body.sprinting && body.grounded && Math.hypot(body.vel[0], body.vel[2]) > 3.3;
    const fov = THREE.MathUtils.damp(cam.fov, baseFov + (fast ? SPRINT_FOV_KICK : 0), 8, dt);
    if (Math.abs(fov - cam.fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
  }
  for (const o of others?.values() ?? []) poseOther(o, dt);
});

// Other players send their eye position; crouching lowers the eye from 1.6 to 1.0 m.
// The character model stands on its feet (origin at the feet), so put the feet below the
// eye and let the model play its crouch pose. Runs before main.js eases the mesh towards
// o.target.
function poseOther(o, dt) {
  if (o.eyeY === undefined) return;
  const target = o.crouching ? CROUCH_EYE : STAND_EYE;
  o.eye = THREE.MathUtils.damp(o.eye ?? STAND_EYE, target, 14, dt);
  o.target.y = o.eyeY - o.eye;
  o.model?.setCrouch((STAND_EYE - o.eye) / (STAND_EYE - CROUCH_EYE));
}

// ---------- Pause menu: fullscreen + keyboard lock ----------
const section = document.getElementById('pause-movement');
if (section) {
  const canLock = Boolean(navigator.keyboard?.lock);
  section.innerHTML = `
    <button id="fullscreen" type="button">Fullscreen</button>
    <p class="note movement-hint">${canLock
      ? 'Crouch with Ctrl or C. In a normal window Ctrl+W closes the tab, so crouch-walk with C, or go fullscreen and the game keeps Ctrl+W.'
      : 'Crouch with C: in this browser Ctrl+W closes the tab, even in fullscreen.'}</p>`;
  const button = section.querySelector('#fullscreen');
  button.hidden = !document.fullscreenEnabled;
  button.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) return await document.exitFullscreen();
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      // Capture every key, including Ctrl+W; holding Esc still leaves fullscreen
      await navigator.keyboard?.lock?.();
    } catch (err) {
      console.warn('[movement] fullscreen failed', err);
    }
  });
  document.addEventListener('fullscreenchange', () => {
    button.textContent = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen';
    if (!document.fullscreenElement) navigator.keyboard?.unlock?.();
  });
}
