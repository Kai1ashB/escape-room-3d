import * as THREE from 'three';
import '@fontsource/righteous';
import '@fontsource/quicksand/500.css';
import '@fontsource/quicksand/700.css';
import { buildScene, ROOM, KEYPAD_COLORS } from './scene.js';
import { modelForPlayer } from './character-models.js';
import { LookControls, settings } from './controls.js';
import { hostRoom, joinRoom, randomCode, normalizeCode, hostPeerId } from './net.js';
import { emit, on } from './events.js';
import { MAX_PLAYERS } from './rooms.js';
import { characterById, playerColor } from './characters.js';
import { STAND_EYE } from './movement.js';
import { preferredCharacter, preferredAccessory } from './character-picker.js';
import './game-audio.js';
import { isCrouching } from './movement-browser.js';
import './voice.js';

const $ = (id) => document.getElementById(id);
const world = buildScene($('game'));
// Mouths move while someone talks on voice chat
on('voice-speaking', ({ id, speaking }) => others.get(id)?.model.setSpeaking(speaking));
const { renderer, scene, camera } = world;

// ---------- State ----------
let mode = 'lobby'; // lobby | ready | play | pause | keypad | chat
let session = null;
let roomState = null;
const others = new Map(); // id -> { model, mesh (= model.group, origin at the feet), target: Vector3, yaw }
const pending = new Map(); // reqId -> resolve
let reqSeq = 0;
const keys = new Set();

const IN_GAME = ['play', 'chat', 'keypad'];
const controls = new LookControls(camera, renderer.domElement, {
  onLock: () => { if (mode === 'pause' || mode === 'ready') setMode('play'); },
  // Esc, alt-tab, or anything else that frees the mouse opens the pause menu
  onUnlock: () => { if (IN_GAME.includes(mode)) openPause(); },
});

function setMode(next) {
  const prev = mode;
  mode = next;
  controls.enabled = next === 'play';
  document.body.classList.toggle('playing', next === 'play');
  $('pause').hidden = next !== 'pause';
  $('keypad').hidden = next !== 'keypad';
  $('chat').classList.toggle('open', next === 'chat');
  $('chat-input').hidden = next !== 'chat';
  if (next === 'chat') $('chat-input').focus();
  else $('chat-input').blur();
  if (next !== 'play') keys.clear();
  if (next !== prev) emit('mode', { mode: next, prev });
}

// First click or key press: browsers only allow audio to start after one
const firstGesture = () => {
  removeEventListener('pointerdown', firstGesture, true);
  removeEventListener('keydown', firstGesture, true);
  emit('gesture');
};
addEventListener('pointerdown', firstGesture, true);
addEventListener('keydown', firstGesture, true);
addEventListener('blur', () => keys.clear());

// ---------- Lobby ----------
const nameInput = $('name');
nameInput.value = localStorage.getItem('player.name') || '';
const invitedCode = normalizeCode(new URLSearchParams(location.search).get('room'));
showLobby(invitedCode);

function showLobby(code, status = '', isError = false) {
  $('lobby').hidden = false;
  $('hud').hidden = true;
  const invited = Boolean(code) && !status;
  $('join-invite').hidden = !invited;
  $('join-normal').hidden = invited;
  $('invite-code').textContent = code || '';
  $('code').value = code || '';
  setStatus(status, isError);
  (nameInput.value ? (invited ? $('join-invited') : $('create')) : nameInput).focus();
}

function setStatus(text, isError = false) {
  const el = $('lobby-status');
  el.textContent = text;
  el.classList.toggle('error', isError);
}

function playerName() {
  const name = nameInput.value.trim() || 'Player';
  localStorage.setItem('player.name', name);
  return name;
}

let busy = false;
async function start(kind, code) {
  if (busy) return;
  busy = true;
  document.querySelectorAll('#lobby button').forEach((b) => (b.disabled = true));
  try {
    if (kind === 'host') {
      for (let attempt = 0; ; attempt++) {
        code = randomCode();
        setStatus('Creating room…');
        try {
          session = await hostRoom(code);
          break;
        } catch (err) {
          if (err.type !== 'unavailable-id' || attempt >= 3) throw err;
        }
      }
    } else {
      code = normalizeCode(code);
      if (!code) throw new Error('no-code');
      setStatus(`Connecting to room ${code}…`);
      session = await joinRoom(code);
    }
    session.onMessage(onMessage);
    session.send({ t: 'join', name: playerName(), character: preferredCharacter(), accessory: preferredAccessory() });
  } catch (err) {
    session = null;
    showLobby(code, errorText(err, code), true);
  } finally {
    busy = false;
    document.querySelectorAll('#lobby button').forEach((b) => (b.disabled = false));
  }
}

function errorText(err, code) {
  switch (err.message === 'no-room' || err.message === 'timeout' || err.message === 'no-code' ? err.message : err.type) {
    case 'no-code': return 'Type a room code first.';
    case 'no-room': return `There's no room ${code} right now. Check the code, or ask your friend to create a new one.`;
    case 'timeout': return `Couldn't connect to room ${code}. The host may have left, or a network is blocking the connection.`;
    case 'browser-incompatible': return "This browser can't do peer-to-peer connections. Try Chrome, Edge or Firefox.";
    case 'network':
    case 'server-error':
    case 'socket-error':
    case 'socket-closed': return "Couldn't reach the matchmaking server. Check your internet connection and try again.";
    default: return `Something went wrong: ${err.message || err.type || err}`;
  }
}

$('create').addEventListener('click', () => start('host'));
$('join').addEventListener('click', () => start('join', $('code').value));
$('join-invited').addEventListener('click', () => start('join', invitedCode));
$('code').addEventListener('input', (e) => { e.target.value = normalizeCode(e.target.value); });

// ---------- Messages from the room ----------
function onMessage(msg) {
  switch (msg.t) {
    case 'welcome': return enterGame(msg);
    case 'rejected':
      session.close();
      session = null;
      return showLobby('', msg.reason === 'room-full' ? `That room is full (${MAX_PLAYERS} players max).` : msg.reason, true);
    case 'joined':
      addOther(msg.player);
      emit('player-joined', { player: msg.player });
      return toast(`${msg.player.name} joined`);
    case 'moved': return placeOther(msg.player);
    case 'left': {
      const name = roomState?.players.find((p) => p.id === msg.id)?.name;
      removeOther(msg.id);
      emit('player-left', { id: msg.id });
      if (name) toast(`${name} left`);
      return;
    }
    case 'state': return applyState(msg.state);
    case 'chat':
      emit('chat', msg);
      return addChat(msg);
    case 'result':
      pending.get(msg.reqId)?.(msg.result);
      pending.delete(msg.reqId);
      return;
    case 'character-result':
      emit('character-result', msg);
      if (!msg.ok) toast(msg.reason === 'character-taken' ? `${characterById(msg.character)?.name ?? 'That character'} is already taken` : "Couldn't switch character");
      return;
    case 'host-left': return leaveGame('The host left, so the room closed. Create a new room to keep playing.');
    default: return emit('net:' + msg.t, msg); // feature modules (e.g. voice) handle their own messages
  }
}

function enterGame({ you, state, characterFallback }) {
  setStatus('');
  $('lobby').hidden = true;
  $('hud').hidden = false;
  $('room-label').textContent = `Room ${session.code}`;
  $('pause-code').textContent = session.code;
  history.replaceState(null, '', `?room=${session.code}`);
  camera.position.fromArray(you.position);
  controls.yaw = 0;
  controls.pitch = 0;
  state.players.forEach(addOther);
  applyState(state);
  setMode('ready');
  // The Join/Create click usually still counts as permission to capture the mouse;
  // if the browser says no, the pause menu offers a button to start.
  controls.lock().then((ok) => { if (!ok && mode === 'ready') openPause(true); });
  const fallback = characterFallback?.reason === 'taken'
    ? ` · ${characterById(characterFallback.requested).name} was taken, you're ${characterById(you.character).name}`
    : '';
  toast((session.isHost ? 'Room created · press Esc to copy the invite link' : `Joined room ${session.code}`) + fallback, fallback ? 5000 : 4000);
  emit('game-enter', { session, you, state, world, camera, others });
}

function leaveGame(status) {
  emit('game-leave');
  setMode('lobby');
  controls.unlock();
  session?.close();
  session = null;
  for (const id of [...others.keys()]) removeOther(id);
  roomState = null;
  setMode('lobby');
  history.replaceState(null, '', location.pathname);
  showLobby('', status, Boolean(status));
}

// ---------- Other players ----------
function addOther(p) {
  if (p.id === session?.selfId || others.has(p.id)) return;
  const model = modelForPlayer(p);
  scene.add(model.group);
  others.set(p.id, { model, mesh: model.group, look: lookKey(p), target: new THREE.Vector3(), yaw: 0 });
  placeOther(p, true);
}

const lookKey = (p) => `${p.character}:${p.accessory ?? 'none'}`;

// Characters and accessories can change mid-game: swap in the new model where the old one stood
function swapModel(o, p) {
  const model = modelForPlayer(p);
  o.look = lookKey(p);
  model.group.position.copy(o.mesh.position);
  model.group.rotation.y = o.yaw;
  model.setSpeaking(o.model.speaking);
  scene.remove(o.mesh);
  o.model.dispose();
  scene.add(model.group);
  o.model = model;
  o.mesh = model.group;
}

function placeOther(p, snap = false) {
  const o = others.get(p.id);
  if (!o) return;
  o.target.set(p.position[0], p.position[1] - STAND_EYE, p.position[2]); // feet
  o.yaw = p.rotationY;
  // movement-browser.js poses the mesh from these (crouched players are shorter)
  o.eyeY = p.position[1];
  o.crouching = p.crouching === true;
  if (snap) o.mesh.position.copy(o.target);
}

function removeOther(id) {
  const o = others.get(id);
  if (!o) return;
  scene.remove(o.mesh);
  o.model.dispose();
  others.delete(id);
}

function applyState(state) {
  roomState = state;
  emit('state', { state });
  const { puzzle } = state;
  world.key.visible = !puzzle.keyPickedUpBy;
  world.keypad.material.color.set(puzzle.keypadSolved ? KEYPAD_COLORS.solved : KEYPAD_COLORS.locked);
  world.door.visible = !puzzle.doorOpen;

  // Characters and accessories can change mid-game: swap the other players' models to match
  for (const p of state.players) {
    const o = others.get(p.id);
    if (o && o.look !== lookKey(p)) swapModel(o, p);
  }

  const hostId = hostPeerId(session.code);
  $('players').innerHTML = state.players
    .map((p) => {
      const tags = [p.id === session.selfId && 'you', p.id === hostId && 'host'].filter(Boolean);
      const key = puzzle.keyPickedUpBy === p.id ? ' 🔑' : '';
      // data-player-id lets voice chat highlight whoever is speaking
      return `<div data-player-id="${escapeHtml(p.id)}"><span style="color:${playerColor(p)}">●</span> ${escapeHtml(p.name)}${tags.length ? ` <small>(${tags.join(', ')})</small>` : ''}${key}</div>`;
    })
    .join('');

  if (puzzle.doorOpen) {
    const secs = Math.round((state.escapedAt - state.startedAt) / 1000);
    toast(`The door is open · you escaped in ${secs}s!`, 0);
  }
}

// ---------- Interaction ----------
const raycaster = new THREE.Raycaster();
raycaster.far = 2.5;
const CENTER = new THREE.Vector2(0, 0);

function currentTarget() {
  raycaster.setFromCamera(CENTER, camera);
  return raycaster.intersectObjects(world.interactables.filter((o) => o.visible))[0]?.object ?? null;
}

function promptFor(obj) {
  if (!obj || !roomState) return '';
  switch (obj.userData.action) {
    case 'pickup-key': return 'E · Pick up the key';
    case 'use-keypad': return roomState.puzzle.keypadSolved ? 'Keypad unlocked' : 'E · Use the keypad';
    case 'open-door': return 'E · Open the door';
  }
  return '';
}

function request(action, payload) {
  return new Promise((resolve) => {
    const reqId = ++reqSeq;
    pending.set(reqId, resolve);
    session.send({ t: 'interact', action, payload, reqId });
  });
}

const REASONS = {
  'key-taken': 'Someone already has the key.',
  'keypad-locked': 'The door is locked. Maybe the keypad controls it?',
  'need-key': 'The lock needs a key.',
  'already-solved': 'The keypad is already unlocked.',
};
const SUCCESS = { 'pickup-key': 'You picked up the key', 'open-door': 'The door swings open!' };

async function tryInteract() {
  const target = currentTarget();
  if (!target) return;
  const { action } = target.userData;
  if (action === 'use-keypad') {
    if (roomState.puzzle.keypadSolved) return toast('The keypad is already unlocked.');
    return openKeypad();
  }
  const res = await request(action);
  emit('interact', { action, result: res });
  toast(res.ok ? SUCCESS[action] : REASONS[res.reason] ?? res.reason);
}

// ---------- Keypad ----------
let entry = '';
let keypadBusy = false;

function openKeypad() {
  entry = '';
  renderKeypad();
  setMode('keypad');
}

function renderKeypad(text, isError = false) {
  const display = $('keypad-display');
  display.textContent = text ?? (entry + '____').slice(0, 4);
  display.classList.toggle('error', isError);
}

async function keypadPress(k) {
  if (keypadBusy) return;
  const btn = document.querySelector(`.keys button[data-key="${k}"]`);
  btn?.classList.add('pressed');
  setTimeout(() => btn?.classList.remove('pressed'), 100);
  emit('keypad-key', { key: k });

  if (k === 'clear') entry = '';
  else if (k === 'enter') return submitCode();
  else if (entry.length < 4) entry += k;
  renderKeypad();
}

async function submitCode() {
  if (entry.length < 4) return;
  keypadBusy = true;
  const res = await request('enter-code', { code: entry });
  emit('keypad-result', { ok: res.ok || res.reason === 'already-solved' });
  if (res.ok || res.reason === 'already-solved') {
    renderKeypad('OPEN');
    toast('The keypad beeps · something unlocked');
    setTimeout(() => { keypadBusy = false; if (mode === 'keypad') setMode('play'); }, 800);
  } else {
    renderKeypad('ERR', true);
    setTimeout(() => { keypadBusy = false; entry = ''; renderKeypad(); }, 700);
  }
}

document.querySelectorAll('.keys button').forEach((b) =>
  b.addEventListener('click', () => keypadPress(b.dataset.key)),
);

// ---------- Chat ----------
function addChat({ name, color, text }) {
  const line = document.createElement('div');
  line.className = 'line';
  line.innerHTML = `<b style="color:${color}">${escapeHtml(name)}</b> ${escapeHtml(text)}`;
  const log = $('chat-log');
  log.appendChild(line);
  while (log.children.length > 8) log.firstChild.remove();
  setTimeout(() => line.classList.add('faded'), 10000);
}

function sendChat() {
  const input = $('chat-input');
  const text = input.value.trim();
  input.value = '';
  if (text) session.send({ t: 'chat', text });
  setMode('play');
}

// ---------- Pause menu ----------
function openPause(starting = false) {
  controls.unlock();
  $('pause-title').textContent = starting ? 'Ready' : 'Paused';
  $('resume').textContent = starting ? 'Start playing' : 'Resume';
  $('pause-hint').textContent = 'Click Resume or press Enter to jump back in';
  $('pause-hint').classList.remove('error');
  $('sensitivity').value = settings.sensitivity;
  $('sens-value').textContent = `${Number(settings.sensitivity).toFixed(1)}×`;
  $('invert-y').checked = settings.invertY;
  setMode('pause');
}

async function resume() {
  if (await controls.lock()) return;
  // Browsers briefly refuse to re-capture the mouse right after Esc
  $('pause-hint').textContent = "Couldn't capture the mouse yet. Click Resume again.";
  $('pause-hint').classList.add('error');
}
$('resume').addEventListener('click', resume);
// Clicking the dimmed game around the menu also resumes
$('pause').addEventListener('click', (e) => { if (e.target === $('pause')) resume(); });
$('leave').addEventListener('click', () => leaveGame(''));
$('copy-link').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    $('copy-link').textContent = 'Link copied!';
  } catch {
    $('copy-link').textContent = location.href;
  }
  setTimeout(() => { $('copy-link').textContent = 'Copy invite link'; }, 2500);
});
$('sensitivity').addEventListener('input', (e) => {
  settings.sensitivity = Number(e.target.value);
  $('sens-value').textContent = `${settings.sensitivity.toFixed(1)}×`;
  settings.save();
});
// Graphics: quality mode and an optional frame-rate counter
const { quality } = world;
function syncGraphics() {
  for (const b of document.querySelectorAll('#graphics-mode button')) b.setAttribute('aria-checked', String(b.dataset.mode === quality.mode));
}
for (const b of document.querySelectorAll('#graphics-mode button')) b.addEventListener('click', () => { quality.setMode(b.dataset.mode); syncGraphics(); });
syncGraphics();
let showFps = localStorage.getItem('graphics.showFps') === '1';
$('show-fps').checked = showFps;
$('show-fps').addEventListener('change', (e) => {
  showFps = e.target.checked;
  try { localStorage.setItem('graphics.showFps', showFps ? '1' : '0'); } catch {}
});
let fpsShownAt = 0;
function updateFps(now) {
  $('fps').hidden = !showFps;
  if (!showFps || now - fpsShownAt < 500) return;
  fpsShownAt = now;
  const auto = quality.mode === 'auto' && quality.level > 0 ? ` · auto ${quality.levels - quality.level}/${quality.levels}` : '';
  $('fps').textContent = `${Math.round(quality.fps)} fps${auto}`;
}
if (new URLSearchParams(location.search).has('debug')) (window.__game ??= {}).quality = quality;

$('invert-y').addEventListener('change', (e) => {
  settings.invertY = e.target.checked;
  settings.save();
});

// ---------- Keyboard and mouse ----------
addEventListener('keydown', (e) => {
  switch (mode) {
    case 'lobby':
      if (e.key === 'Enter') {
        if (!$('join-invite').hidden) $('join-invited').click();
        else if (document.activeElement === $('code') || $('code').value) $('join').click();
        else $('create').click();
      }
      return;

    case 'chat':
      if (e.key === 'Enter') { e.preventDefault(); sendChat(); }
      else if (e.key === 'Escape') { e.preventDefault(); $('chat-input').value = ''; openPause(); }
      return;

    case 'keypad':
      e.preventDefault();
      if (/^[0-9]$/.test(e.key)) keypadPress(e.key);
      else if (e.key === 'Backspace' && !keypadBusy) { entry = entry.slice(0, -1); renderKeypad(); }
      else if (e.key === 'Enter') keypadPress('enter');
      else if (e.code === 'KeyE') setMode('play');
      else if (e.key === 'Escape') openPause();
      return;

    case 'pause':
      // Esc can't re-capture the mouse (browser rule), but Enter can
      if (e.key === 'Enter') { e.preventDefault(); resume(); }
      return;

    case 'play':
      if (e.key === 'Escape') return openPause();
      if (e.key === 'Enter' || e.code === 'KeyT') { e.preventDefault(); return setMode('chat'); }
      if (e.code === 'KeyE' && !e.repeat) tryInteract();
      keys.add(e.code);
  }
});
addEventListener('keyup', (e) => keys.delete(e.code));
renderer.domElement.addEventListener('mousedown', (e) => {
  if (e.button !== 0) return;
  if (mode === 'play') tryInteract();
  else if (mode === 'ready') resume();
});

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

let toastTimer;
on('toast', ({ text, ms }) => toast(text, ms));
function toast(text, ms = 2500) {
  $('toast').textContent = text;
  clearTimeout(toastTimer);
  if (ms) toastTimer = setTimeout(() => { $('toast').textContent = ''; }, ms);
}

// ---------- Main loop ----------
const clock = new THREE.Clock();
let sendTimer = 0;
let lastSent = '';

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1);

  // Walking, jumping, crouching and collisions run in movement-browser.js on 'tick'
  controls.update();

  const target = mode === 'play' ? currentTarget() : null;
  $('crosshair').classList.toggle('target', Boolean(target));
  $('prompt').textContent = promptFor(target);

  emit('tick', { dt, camera, others, keys });

  for (const o of others.values()) {
    o.mesh.position.lerp(o.target, Math.min(1, dt * 12));
    o.mesh.rotation.y = o.yaw;
    o.model.update(dt);
  }

  sendTimer += dt;
  if (session && roomState && sendTimer > 0.05) {
    sendTimer = 0;
    const msg = { t: 'move', position: camera.position.toArray().map((v) => +v.toFixed(3)), rotationY: +controls.yaw.toFixed(3), crouching: isCrouching() };
    const key = JSON.stringify(msg);
    if (key !== lastSent) {
      lastSent = key;
      session.send(msg);
    }
  }

  world.render();
  updateFps(performance.now());
});
