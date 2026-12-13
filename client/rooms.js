// Room state for the escape room. Kept free of networking code so it can be tested on its own.

export const KEYPAD_CODE = '4721';
export const MAX_PLAYERS = 4;

const COLORS = ['#e6194b', '#3cb44b', '#4363d8', '#f58231'];
// One spawn point per colour slot so players don't start inside each other
const SPAWNS = [[-1, 1.6, 3], [1, 1.6, 3], [-1, 1.6, 2], [1, 1.6, 2]];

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

export function addPlayer(room, id, name) {
  if (room.players.size >= MAX_PLAYERS) return null;
  const used = new Set([...room.players.values()].map((p) => p.color));
  const slot = Math.max(0, COLORS.findIndex((c) => !used.has(c)));
  const color = COLORS[slot];
  const player = {
    id,
    name: (name || 'Player').slice(0, 20),
    color,
    position: [...SPAWNS[slot]],
    rotationY: 0,
  };
  room.players.set(id, player);
  return player;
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
