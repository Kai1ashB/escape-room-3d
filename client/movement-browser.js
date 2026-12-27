// Browser side of movement: reads the keys, runs the controller in movement.js every
// frame, moves the camera, poses other players' meshes, and keeps browser shortcuts from
// getting in the way of the game.
//
// Keys: WASD/arrows move · Shift (hold) sprint · Space jump · C (hold) crouch.
// Where a map has no gravity (map.floatAt), W goes where you look, Space up and C down.
// Where a map has hills (map.groundAt), you walk on them. Where it has something to sit or hide in
// (map.seat), you go where that goes.
//
// Browser shortcuts the game guards against while you're in a room:
// - Ctrl isn't a game key, because Ctrl+W (close tab), Ctrl+T, Ctrl+N and Ctrl+Q can't be
//   blocked by a page in a normal window. Pressing Ctrl reminds you that C crouches. In
//   fullscreen with keyboard lock (Chrome/Edge) the game gets every key, so Ctrl crouches too.
// - Other Ctrl shortcuts (save, bookmark, find, zoom, ...) are blocked while playing.
// - Keys with a browser default (Tab, /, ', Alt, Backspace, arrows, ...) are blocked while
//   playing, so Firefox's quick find, focus jumps and the Alt menu bar don't pop up.
// - Back navigation (Alt+Left, mouse back button, trackpad swipe) stays in the game.
// - Ctrl+scroll and pinch zoom don't zoom the page; right-click shows no menu.
// - Closing or reloading the tab asks for confirmation.
import * as THREE from 'three';
import { on, emit } from './events.js';
import { MOVE, createBody, stepBody, nudge, requestJump, eyeHeight, STAND_EYE, CROUCH_EYE } from './movement.js';
import { setCeilingRoot, ceilingAbove } from './ceiling.js';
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

let inRoom = false;
let keyboardLocked = false; // fullscreen with navigator.keyboard.lock(): Ctrl+W is ours
let ctrlHinted = false;

let map = null;
// Solid things change as the game goes on (doors open, hatches lift), so the colliders are
// worked out again from the map whenever the room state changes
function refreshColliders() {
  if (!map) return;
  colliders.length = 0;
  colliders.push(...(map.bounds ?? []), ...sceneColliders(map.root));
}
on('map-changed', ({ map: m }) => { map = m; setCeilingRoot(m?.root ?? null); refreshColliders(); });
on('state', refreshColliders);
on('colliders-changed', refreshColliders);

on('game-enter', ({ camera: cam, others, map: m }) => {
  inRoom = true;
  guardHistory();
  camera = cam;
  baseFov ??= camera.fov;
  map = m;
  setCeilingRoot(m?.root ?? null);
  refreshColliders();
  // The room sends eye positions; the body tracks its feet
  body = createBody([camera.position.x, camera.position.y - STAND_EYE, camera.position.z]);
  addEventListener('beforeunload', confirmLeave);
  if (DEBUG) {
    Object.assign((window.__game ??= {}), { camera, others, movement: body, colliders, on, ceilingAbove });
  }
});

// The same room starts a new game: stand at its start (the camera is already there)
on('game-restart', () => {
  body = createBody([camera.position.x, camera.position.y - STAND_EYE, camera.position.z]);
  refreshColliders();
  if (DEBUG) window.__game.movement = body;
});

on('game-leave', () => {
  inRoom = false;
  body = null;
  removeEventListener('beforeunload', confirmLeave);
  if (camera && baseFov) { camera.fov = baseFov; camera.updateProjectionMatrix(); }
});

function confirmLeave(e) {
  e.preventDefault();
  e.returnValue = ''; // older browsers need this to show the "Leave site?" prompt
}

// Boxes for every mesh marked solid with userData.collider = true. They're measured with the map
// at rest: an airplane that sways for show (it moves its whole root) keeps its floors level and
// where they were, instead of lifting them into your feet.
function sceneColliders(scene) {
  const out = [];
  const b = new THREE.Box3();
  const at = scene.position.clone(), turn = scene.quaternion.clone();
  scene.position.set(0, 0, 0); scene.quaternion.identity();
  scene.updateMatrixWorld(true);
  scene.traverse((obj) => {
    if (!obj.isMesh || !obj.userData.collider) return;
    for (let p = obj; p; p = p.parent) if (!p.visible) return; // hidden things aren't solid
    b.setFromObject(obj);
    out.push({ min: b.min.toArray(), max: b.max.toArray() });
  });
  scene.position.copy(at); scene.quaternion.copy(turn);
  scene.updateMatrixWorld(true);
  return out;
}

export const isCrouching = () => Boolean(body?.crouched);
// The solid boxes you walk into (the third-person camera keeps out of them too)
export const solidBoxes = () => colliders;
// Moves you somewhere (feet position), e.g. a map sending you back to a door
export function teleport(feet) {
  if (!body) return;
  body.pos.splice(0, 3, ...feet);
  body.vel.fill(0);
}

// Moves you by [dx, dy, dz] without your noticing: no stop, no landing, and the view moves along at once
// (Back by Noon's arches, where the other side looks exactly like this one did)
export function shift([dx, dy, dz], camera) {
  if (!body) return;
  body.pos[0] += dx; body.pos[1] += dy; body.pos[2] += dz;
  camera.position.x += dx; camera.position.y += dy; camera.position.z += dz;
}

// Throws you upward at vy m/s (a map's springy things: Small Hours' bed). Your own sideways
// speed is kept; the jump's buffer and coyote time are used up so it can't double up.
export function launch(vy) {
  if (!body) return;
  body.vel[1] = vy;
  body.grounded = false;
  body.coyote = 0;
  body.jumpBuffer = 0;
}
// Your own speed (m/s), e.g. to tell a fall from a step
export const velocity = () => (body ? [...body.vel] : [0, 0, 0]);
export const grounded = () => Boolean(body?.grounded);
// Where your feet are, [x, y, z] (null when you aren't in a room)
export const feetAt = () => (body ? [...body.pos] : null);
// Is your body inside this box ({ min, max })? A thing that turns solid waits until you're clear.
export function insideBox({ min, max }) {
  if (!body) return false;
  const [x, y, z] = body.pos, r = 0.31;
  return x + r > min[0] && x - r < max[0] && z + r > min[2] && z - r < max[2] && y + body.height > min[1] && y < max[1] - 0.01;
}

// ---------- Keyboard ----------
const CTRL = ['ControlLeft', 'ControlRight'];
// Keys left to the browser while playing: Esc (leaves the mouse lock), the F keys (F5
// reload asks first, F11 fullscreen, F12 developer tools) and the system key (Cmd/Win)
const browserKey = (e) => e.key === 'Escape' || /^F\d{1,2}$/.test(e.key) || e.metaKey;

addEventListener('keydown', (e) => {
  if (mode !== 'play') return;
  if (!browserKey(e)) e.preventDefault(); // no scrolling, quick find, focus jumps, shortcuts
  if (e.code === 'Space' && !e.repeat && body) requestJump(body);
  if (CTRL.includes(e.code) && !keyboardLocked && !ctrlHinted) {
    ctrlHinted = true;
    emit('toast', { text: 'Crouch with C · Ctrl+W would close the tab', ms: 4000 });
  }
});
addEventListener('keyup', (e) => { if (mode === 'play' && !browserKey(e)) e.preventDefault(); });

// ---------- Mouse, zoom and back navigation ----------
// Mouse back/forward buttons (3, 4) navigate on release; middle click (1) may autoscroll
for (const type of ['mousedown', 'mouseup', 'auxclick']) {
  addEventListener(type, (e) => { if (inRoom && e.button >= 1) e.preventDefault(); });
}
addEventListener('contextmenu', (e) => { if (inRoom && !e.target.closest?.('input, textarea')) e.preventDefault(); });
// Ctrl+scroll and trackpad pinch (sent as Ctrl+wheel) would zoom the whole page
addEventListener('wheel', (e) => { if (inRoom && e.ctrlKey) e.preventDefault(); }, { passive: false });

// Back (Alt+Left, a mouse's back button, a trackpad swipe) would leave the room. Keep an
// extra history entry while playing: going back just uses it up, and we add it again.
function guardHistory() {
  if (!history.state?.inGame) history.pushState({ ...history.state, inGame: true }, '', location.href);
}
addEventListener('popstate', () => {
  // after leaving, going back lands on the old room's entry: show the plain lobby address
  if (!inRoom) { if (history.state?.inGame) history.replaceState(null, '', location.pathname); return; }
  history.pushState({ inGame: true }, '', location.href);
  emit('toast', { text: 'To leave the room, use Leave room in the menu (Esc)', ms: 3000 });
});

// ---------- Every frame ----------
on('tick', ({ dt, camera: cam, others, keys }) => {
  const seat = body && keys ? map?.seat?.() : null;
  if (seat) {
    // Sitting in something, or hiding in it (map.seat): you stay where it is, and only look around
    body.pos.splice(0, 3, ...seat.feet); body.vel.fill(0);
    body.grounded = true; body.jumpBuffer = 0; body.sprinting = false;
    body.crouched = Boolean(seat.low); body.height = seat.low ? MOVE.crouchHeight : MOVE.standHeight;
    cam.position.set(...seat.eye);
    if (cam.fov !== baseFov) { cam.fov = baseFov; cam.updateProjectionMatrix(); }
  } else if (body && keys) {
    const has = (...codes) => codes.some((c) => keys.has(c));
    const f = (has('KeyW', 'ArrowUp') ? 1 : 0) - (has('KeyS', 'ArrowDown') ? 1 : 0);
    const r = (has('KeyD', 'ArrowRight') ? 1 : 0) - (has('KeyA', 'ArrowLeft') ? 1 : 0);
    // Same ground directions as LookControls.forward()/right(); camera.rotation.y is the yaw
    const yaw = cam.rotation.y;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    let mx = fx * f + rx * r, mz = fz * f + rz * r;
    const len = Math.hypot(mx, mz);
    if (len > 0) { mx /= len; mz /= len; }

    // Whatever is drawn overhead stops your head, collider or not (never below where it is now; on
    // a hill with some room to spare, or low branches would hold you when the path climbs)
    const [bx, by, bz] = body.pos;
    const ceil = Math.max(ceilingAbove(bx, bz, by + 1.2), by + body.height + (map?.groundAt && body.grounded ? 0.2 : 0.001));
    const solid = Number.isFinite(ceil) ? [...colliders, { min: [bx - 0.28, ceil, bz - 0.28], max: [bx + 0.28, ceil + 0.5, bz + 0.28] }] : colliders;
    // A map can have places without gravity (floatAt): there you swim where you look, Space up, C down
    const float = Boolean(map?.floatAt?.(body.pos));
    let wish = null;
    if (float) {
      const p = cam.rotation.x, up = (has('Space') ? 1 : 0) - (has('KeyC') ? 1 : 0);
      wish = [fx * Math.cos(p) * f + rx * r, Math.sin(p) * f + up, fz * Math.cos(p) * f + rz * r];
    }
    const events = stepBody(body, {
      float, wish, groundAt: map?.groundAt,
      move: [mx, mz],
      sprint: has('ShiftLeft', 'ShiftRight'),
      crouch: has('KeyC') || (keyboardLocked && has(...CTRL)),
    }, dt, float ? colliders : solid);
    // Whoever and whatever moves about (map.movers) shoulders you aside instead of passing through you
    const moving = map?.movers?.(body.pos);
    if (moving?.length) nudge(body, moving, dt, colliders);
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
// eye and let the model play its crouch pose. Runs before main.js eases the mesh toward
// o.target.
export function poseOther(o, dt) {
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
      ? 'Crouch with C. In fullscreen the game gets every key, so Ctrl crouches too.'
      : 'Crouch with C.'}</p>`;
  const button = section.querySelector('#fullscreen');
  button.hidden = !document.fullscreenEnabled;
  button.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) return await document.exitFullscreen();
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      // Capture every key, including Ctrl+W; holding Esc still leaves fullscreen
      await navigator.keyboard?.lock?.();
      keyboardLocked = Boolean(navigator.keyboard?.lock) && Boolean(document.fullscreenElement);
    } catch (err) {
      console.warn('[movement] fullscreen failed', err);
    }
  });
  document.addEventListener('fullscreenchange', () => {
    button.textContent = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen';
    if (!document.fullscreenElement) { navigator.keyboard?.unlock?.(); keyboardLocked = false; }
  });
}
