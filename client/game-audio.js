// Game sounds: which game event plays which sound. Subscribes to the event hub
// (client/events.js) and the movement controller's jump/land/step events; main.js only
// imports this file. The engine itself is client/audio.js, the rules in audio-rules.js.
import * as THREE from 'three';
import { on, emit } from './events.js';
import { audio } from './audio.js';
import { registerStarterSounds } from './audio-synth.js';
import { mountAudioSettings } from './audio-ui.js';
import './sound-maker.js';
import {
  STEP_VARIANTS,
  StrideTracker,
  createOnceGuard,
  createPicker,
  keypadSoundName,
  landSound,
  stateSounds,
  stepSound,
} from './audio-rules.js';

registerStarterSounds(audio);
mountAudioSettings(document.getElementById('pause-audio'), audio);
// Debug pages (?debug=1) only: lets browser tests fire game events such as `step`
if (audio.log) window.__gameEvents = { emit };

let world = null; // scene objects, for where world sounds come from
let lastState = null;
let ambient = null;
const strides = new StrideTracker();
const nextStep = createPicker(STEP_VARIANTS);
const nextRemoteStep = createPicker(STEP_VARIANTS);
// Our own keypad result and the state update after it both announce a solved keypad
const once = createOnceGuard(1500);

// Where a named thing in the map is (maps list theirs in map.named)
const at = (name) => world?.map?.named?.[name]?.getWorldPosition(new THREE.Vector3()) ?? null;

// Room state changes -> sounds, heard by every player (see stateSounds). `once`: another
// code path may announce the same moment, so play it only once.
const STATE_SOUNDS = {
  'key-pickup': { name: 'key-pickup', volume: 0.9 },
  'key-drop': { name: 'key-pickup', volume: 0.5, rate: 0.8 },
  'keypad-accept': { name: 'keypad-accept', volume: 0.9, once: true },
  'door-open': { name: 'door-unlock', volume: 1, refDistance: 2.5 },
};

on('game-enter', ({ world: w, state }) => {
  world = w;
  lastState = state;
  strides.clear();
  ambient?.stop();
  ambient = audio.emitter('room-tone', { loop: true, bus: 'music', volume: 0.5 });
});

on('game-restart', ({ state }) => { lastState = state; strides.clear(); });

on('game-leave', () => {
  ambient?.stop();
  ambient = null;
  world = null;
  lastState = null;
  strides.clear();
});

on('state', ({ state }) => {
  // These sounds belong to the practice room; other maps play their own
  if (state.map === 'practice') for (const { sound, at: where } of stateSounds(lastState, state)) {
    const { name, once: onlyOnce, ...options } = STATE_SOUNDS[sound];
    if (!onlyOnce || once(sound)) audio.play(name, { position: at(where), ...options });
  }
  lastState = state;
});

// ---------- Keypad ----------
on('keypad-key', ({ key }) => {
  const name = keypadSoundName(key);
  if (name) audio.play(name, { position: at('keypad'), volume: 0.6 });
});

on('keypad-result', ({ ok }) => {
  if (ok) {
    if (once('keypad-accept')) audio.play('keypad-accept', { position: at('keypad'), volume: 0.9, delay: 0.05 });
  }
  else audio.play('keypad-error', { position: at('keypad'), volume: 0.8, delay: 0.05 });
});

// Trying a locked door rattles its handle
on('interact', ({ action, result }) => {
  if (action === 'open-door' && result && !result.ok && result.reason !== 'already-open') {
    audio.play('door-rattle', { position: at('door'), volume: 0.8 });
  }
});

// ---------- Players and chat ----------
on('player-joined', () => audio.play('player-joined', { volume: 0.7 }));
on('player-left', ({ id }) => {
  strides.forget(id);
  audio.play('player-joined', { volume: 0.45, rate: 0.75 });
});
on('chat', () => audio.play('chat-blip', { volume: 0.6 }));

// ---------- Our own movement (events from the movement controller) ----------
// (audio.quiet: in the waiting room and during the intro nobody's feet are heard, yours or theirs)
on('step', (detail) => { if (!audio.quiet) audio.play(nextStep(), stepSound(detail)); });
on('jump', () => { if (!audio.quiet) audio.play('jump', { volume: 0.6 }); });
on('land', ({ speed } = {}) => {
  if (audio.quiet) return;
  const sound = landSound(speed);
  if (sound) audio.play('land', sound);
});

// Other players' footsteps, worked out from how their avatars move
on('tick', ({ dt, others }) => {
  if (!world || !others) return;
  if (audio.quiet) return strides.clear(); // (they start afresh when the game does)
  for (const [id, other] of others) {
    const p = other.mesh?.position; // the model's feet
    if (!p) continue;
    const step = strides.update(id, [p.x, p.y, p.z], dt);
    if (step) audio.play(nextRemoteStep(), { ...stepSound(step), position: [p.x, Math.max(0, p.y + 0.1), p.z] });
  }
});

// ---------- Menus ----------
for (const id of ['pause', 'lobby']) {
  document.getElementById(id)?.addEventListener('click', (e) => {
    if (e.target.closest?.('button')) audio.play('ui-click', { volume: 0.5 });
  });
}
