// Practice room: the small first room (find the key, read the neon sign, open the door).
// Map rules run on the host and are pure (no DOM, no Three.js) so they're unit tested.
import { CHARACTERS } from '../../characters.js';

export const KEYPAD_CODE = '4721';

export const info = Object.freeze({
  id: 'practice',
  title: 'Practice Room',
  look: 'lofi',
  difficulty: 1,
  minPlayers: 1,
  maxPlayers: 6,
  minutes: 3,
  blurb: 'A tiny room to try the controls: find the key and the code, open the door.',
});

// One spawn point per character (same order as CHARACTERS). Characters are unique within a
// room, so players never start inside each other.
const SPAWNS = [[-1, 1.6, 3], [1, 1.6, 3], [-1, 1.6, 2], [1, 1.6, 2], [-2, 1.6, 3], [2, 1.6, 3], [-2, 1.6, 2], [2, 1.6, 2], [0, 1.6, 2.5], [0, 1.6, 1.5]];

export function spawnPoint(characterId) {
  return [...SPAWNS[Math.max(0, CHARACTERS.findIndex((c) => c.id === characterId))]];
}

export function createPuzzle() {
  return { keyPickedUpBy: null, keypadSolved: false, doorOpen: false };
}

export const spawn = (room, player) => spawnPoint(player.character);

// The clock runs from when the room is made
export function onJoin() {}

export function onLeave(room, id) {
  if (room.puzzle.keyPickedUpBy === id) room.puzzle.keyPickedUpBy = null;
}

// Returns { ok, reason } and changes room.puzzle on success.
export function act(room, id, action, payload = {}, now = Date.now()) {
  const p = room.puzzle;
  switch (action) {
    case 'pickup-key':
      if (p.keyPickedUpBy) return { ok: false, reason: 'key-taken' };
      p.keyPickedUpBy = id;
      return { ok: true };

    case 'enter-code':
      if (p.keypadSolved) return { ok: false, reason: 'already-solved' };
      if (String(payload.code) !== KEYPAD_CODE) return { ok: false, reason: 'wrong-code' };
      p.keypadSolved = true;
      return { ok: true };

    case 'open-door':
      if (p.doorOpen) return { ok: false, reason: 'already-open' };
      if (!p.keypadSolved) return { ok: false, reason: 'keypad-locked' };
      if (p.keyPickedUpBy !== id) return { ok: false, reason: 'need-key' };
      p.doorOpen = true;
      room.escapedAt = now;
      return { ok: true };

    default:
      return { ok: false, reason: 'unknown-action' };
  }
}
