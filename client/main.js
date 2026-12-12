import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';
import { io } from 'socket.io-client';

const $ = (id) => document.getElementById(id);
const socket = io();

// ---------- Scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#1a1a22');
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 1.6, 3);

scene.add(new THREE.HemisphereLight('#ffffff', '#333344', 0.6));
const lamp = new THREE.PointLight('#ffddaa', 30, 20);
lamp.position.set(0, 2.8, 0);
scene.add(lamp);

const ROOM = 4; // half-size of the room in metres
const mat = (color) => new THREE.MeshStandardMaterial({ color });

const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, ROOM * 2), mat('#3b3530'));
floor.rotation.x = -Math.PI / 2;
scene.add(floor);
const ceiling = floor.clone();
ceiling.rotation.x = Math.PI / 2;
ceiling.position.y = 3;
scene.add(ceiling);

function wall(x, z, rotY) {
  const w = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, 3), mat('#6b6158'));
  w.position.set(x, 1.5, z);
  w.rotation.y = rotY;
  scene.add(w);
}
wall(0, -ROOM, 0);
wall(0, ROOM, Math.PI);
wall(-ROOM, 0, Math.PI / 2);
wall(ROOM, 0, -Math.PI / 2);

// Interactive objects: each has userData.action
const interactables = [];

const door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, 0.1), mat('#5a3a1e'));
door.position.set(0, 1.1, -ROOM + 0.05);
door.userData = { action: 'open-door', label: 'Door' };
scene.add(door);
interactables.push(door);

const keypad = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.4, 0.05), mat('#222'));
keypad.position.set(1.0, 1.3, -ROOM + 0.05);
keypad.userData = { action: 'enter-code', label: 'Keypad' };
scene.add(keypad);
interactables.push(keypad);

const desk = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.8, 0.8), mat('#4a3020'));
desk.position.set(-2.5, 0.4, 1.5);
scene.add(desk);

const key = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.08), new THREE.MeshStandardMaterial({ color: '#ffd700', metalness: 0.8, roughness: 0.3 }));
key.position.set(-2.5, 0.83, 1.5);
key.userData = { action: 'pickup-key', label: 'Key' };
scene.add(key);
interactables.push(key);

// The clue: a painting with the keypad code written on it
const canvas = document.createElement('canvas');
canvas.width = 256; canvas.height = 128;
const ctx = canvas.getContext('2d');
ctx.fillStyle = '#d8cfb0'; ctx.fillRect(0, 0, 256, 128);
ctx.fillStyle = '#5a2020'; ctx.font = 'bold 56px serif'; ctx.textAlign = 'center';
ctx.fillText('4 7 2 1', 128, 84);
const painting = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.6), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(canvas) }));
painting.position.set(ROOM - 0.01, 1.7, -1);
painting.rotation.y = -Math.PI / 2;
scene.add(painting);

// ---------- Controls ----------
const controls = new PointerLockControls(camera, document.body);
renderer.domElement.addEventListener('click', () => controls.lock());
const keys = {};
addEventListener('keydown', (e) => { keys[e.code] = true; if (e.code === 'KeyE') tryInteract(); });
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// ---------- Multiplayer ----------
const others = new Map(); // id -> mesh
let puzzle = null;

function addOther(p) {
  if (p.id === socket.id || others.has(p.id)) return;
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1.0, 4, 8), mat(p.color));
  scene.add(mesh);
  others.set(p.id, { mesh, player: p });
  placeOther(p);
}
function placeOther(p) {
  const o = others.get(p.id);
  if (!o) return;
  o.player = p;
  o.mesh.position.set(p.position[0], p.position[1] - 0.8, p.position[2]);
  o.mesh.rotation.y = p.rotationY;
}
function removeOther(id) {
  const o = others.get(id);
  if (o) { scene.remove(o.mesh); others.delete(id); }
}

function applyState(state) {
  puzzle = state.puzzle;
  key.visible = !puzzle.keyPickedUpBy;
  keypad.material.color.set(puzzle.keypadSolved ? '#2a6' : '#222');
  door.visible = !puzzle.doorOpen;
  const names = state.players.map((p) => `<span style="color:${p.color}">●</span> ${escapeHtml(p.name)}`);
  $('players').innerHTML = names.join('<br>');
  if (puzzle.doorOpen) {
    const secs = Math.round((state.escapedAt - state.startedAt) / 1000);
    showMessage(`The door is open: you escaped in ${secs}s!`, 0);
  }
}

socket.on('player-joined', (p) => { addOther(p); showMessage(`${p.name} joined`); });
socket.on('player-moved', placeOther);
socket.on('player-left', removeOther);
socket.on('puzzle', applyState);

// Invite links look like https://host/?room=ABC123
const invited = new URLSearchParams(location.search).get('room');
if (invited) $('room').value = invited.toUpperCase().slice(0, 6);

$('copy-link').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    showMessage('Invite link copied');
  } catch {
    showMessage(location.href, 6000);
  }
});

$('join').addEventListener('click', () => {
  const name = $('name').value.trim() || 'Player';
  const code = $('room').value.trim() || Math.random().toString(36).slice(2, 8);
  socket.emit('join', { code, name }, (res) => {
    if (!res.ok) { $('lobby-error').textContent = `Could not join: ${res.reason}`; return; }
    $('lobby').hidden = true;
    $('hud').hidden = false;
    $('room-label').textContent = `Room ${res.state.code}`;
    history.replaceState(null, '', `?room=${res.state.code}`);
    camera.position.fromArray(res.you.position);
    res.state.players.forEach(addOther);
    applyState(res.state);
  });
});

// ---------- Interaction ----------
const raycaster = new THREE.Raycaster();
raycaster.far = 2.5;

function tryInteract() {
  if (!controls.isLocked) return;
  raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
  const hit = raycaster.intersectObjects(interactables.filter((o) => o.visible))[0];
  if (!hit) return;
  const { action, label } = hit.object.userData;
  let payload = {};
  if (action === 'enter-code') {
    controls.unlock();
    const code = prompt('Enter the 4-digit code');
    if (code === null) return;
    payload = { code };
  }
  socket.emit('interact', { action, payload }, (res) => {
    if (res.ok) showMessage(`${label}: done`);
    else showMessage(REASONS[res.reason] ?? res.reason);
  });
}

const REASONS = {
  'key-taken': 'Someone already has the key.',
  'wrong-code': 'Wrong code.',
  'keypad-locked': 'The door is locked by the keypad.',
  'need-key': 'You need the key to open the door.',
  'already-solved': 'The keypad is already solved.',
};

let messageTimer;
function showMessage(text, ms = 2500) {
  $('message').textContent = text;
  clearTimeout(messageTimer);
  if (ms) messageTimer = setTimeout(() => { $('message').textContent = ''; }, ms);
}
function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

// ---------- Loop ----------
const clock = new THREE.Clock();
let sendTimer = 0;
const SPEED = 3;

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1);
  if (controls.isLocked) {
    const forward = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0);
    const right = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
    controls.moveForward(forward * SPEED * dt);
    controls.moveRight(right * SPEED * dt);
    const limit = ROOM - 0.3;
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, -limit, limit);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, -limit, limit);
  }
  sendTimer += dt;
  if (sendTimer > 0.05 && puzzle) {
    sendTimer = 0;
    const euler = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
    socket.emit('move', { position: camera.position.toArray(), rotationY: euler.y });
  }
  renderer.render(scene, camera);
});
