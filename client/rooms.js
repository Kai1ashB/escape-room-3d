// Room state for the escape room. Kept free of networking code so it can be tested on its own.
import { CHARACTERS, characterById, sanitizeAccessory } from './characters.js';

export const KEYPAD_CODE = '4721';
export const MAX_PLAYERS = 6;

// One spawn point per character (same order as CHARACTERS). Characters are unique within a
// room, so players never start inside each other.
const SPAWNS = [[-1, 1.6, 3], [1, 1.6, 3], [-1, 1.6, 2], [1, 1.6, 2], [-2, 1.6, 3], [2, 1.6, 3]];

export function spawnPoint(characterId) {
  return [...SPAWNS[Math.max(0, CHARACTERS.findIndex((c) => c.id === characterId))]];
}

// Character ids in use, optionally ignoring one player
export function takenCharacters(room, exceptId) {
  return new Set([...room.players.values()].filter((p) => p.id !== exceptId).map((p) => p.character));
}

export function createRoom(code) {
  return {
    code,
    players: new Map(),
    puzzle: {
      keyPickedUpBy: null,
      keypadSolved: false,
      doorOpen: false,
    },
    startedAt: Date.now(),
    escapedAt: null,
  };
}

// Gives the player the requested character if it's free, otherwise the first free one.
export function addPlayer(room, id, name, character, accessory) {
  if (room.players.size >= MAX_PLAYERS) return null;
  const taken = takenCharacters(room);
  const wanted = characterById(character);
  const pick = wanted && !taken.has(wanted.id) ? wanted : CHARACTERS.find((c) => !taken.has(c.id));
  if (!pick) return null;
  const player = {
    id,
    name: (name || 'Player').slice(0, 20),
    character: pick.id,
    color: pick.color, // derived from the character; kept for chat and older code
    accessory: sanitizeAccessory(accessory), // one optional accessory on top of the blob
    position: spawnPoint(pick.id),
    rotationY: 0,
  };
  room.players.set(id, player);
  return player;
}

// Switch a player's character. Returns { ok, reason }; taken or unknown characters are refused.
export function chooseCharacter(room, id, character) {
  const player = room.players.get(id);
  if (!player) return { ok: false, reason: 'not-in-room' };
  const pick = characterById(character);
  if (!pick) return { ok: false, reason: 'unknown-character' };
  if (takenCharacters(room, id).has(pick.id)) return { ok: false, reason: 'character-taken' };
  player.character = pick.id;
  player.color = pick.color;
  return { ok: true };
}

// Change a player's accessory (anything unknown means none)
export function chooseAccessory(room, id, accessory) {
  const player = room.players.get(id);
  if (!player) return { ok: false, reason: 'not-in-room' };
  player.accessory = sanitizeAccessory(accessory);
  return { ok: true };
}

export function removePlayer(room, id) {
  room.players.delete(id);
  if (room.puzzle.keyPickedUpBy === id) room.puzzle.keyPickedUpBy = null;
}

// `crouching` is optional (older clients leave it out); anything but a boolean is rejected.
export function movePlayer(room, id, position, rotationY, crouching) {
  const player = room.players.get(id);
  if (!player) return null;
  if (!Array.isArray(position) || position.length !== 3 || !position.every(Number.isFinite)) return null;
  if (crouching !== undefined && typeof crouching !== 'boolean') return null;
  player.position = position;
  if (crouching !== undefined) player.crouching = crouching;
  player.rotationY = Number.isFinite(rotationY) ? rotationY : player.rotationY;
  return player;
}

// Returns { ok, reason } and mutates room.puzzle on success.
export function interact(room, id, action, payload = {}) {
  const p = room.puzzle;
  if (!room.players.has(id)) return { ok: false, reason: 'not-in-room' };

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
      room.escapedAt = Date.now();
      return { ok: true };

    default:
      return { ok: false, reason: 'unknown-action' };
  }
}

export function snapshot(room) {
  return {
    code: room.code,
    players: [...room.players.values()],
    puzzle: { ...room.puzzle },
    startedAt: room.startedAt,
    escapedAt: room.escapedAt,
  };
}
