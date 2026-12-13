// A tiny event hub so feature modules (audio, voice, movement, characters…) can react to
// the game without all editing main.js. main.js emits; modules subscribe with on().
//
// Events emitted by main.js:
//   gesture        {}                               first click/key press (unlock audio here)
//   mode           { mode, prev }                   lobby | ready | play | pause | keypad | chat
//   game-enter     { session, you, state, world, camera, others }
//   game-leave     {}
//   state          { state }                        authoritative room state changed
//   player-joined  { player }
//   player-left    { id }
//   interact       { action, result }               after the room answers an interaction
//   keypad-key     { key }                          a keypad button was pressed
//   keypad-result  { ok }
//   chat           { id, name, color, text }
//   character-result { ok, reason?, character }     host's answer to a character switch request
//   tick           { dt, camera, others }            every frame; others: Map id -> { mesh, target, yaw }
const handlers = new Map();

export function on(type, fn) {
  if (!handlers.has(type)) handlers.set(type, new Set());
  handlers.get(type).add(fn);
  return () => handlers.get(type).delete(fn);
}

export function emit(type, detail = {}) {
  for (const fn of handlers.get(type) ?? []) {
    try {
      fn(detail);
    } catch (err) {
      console.error(`[events] ${type} handler failed`, err);
    }
  }
}
