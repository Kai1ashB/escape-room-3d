// Room state: players, characters, and the map being played (whose rules own the puzzle
// state). Kept free of networking code so it can be tested on its own.
import { CHARACTERS, characterById, sanitizeAccessory } from './characters.js';
import { mapById } from './maps/index.js';

export { KEYPAD_CODE, spawnPoint } from './maps/practice/rules.js';
export const MAX_PLAYERS = 10; // the most any map allows (Many Hands takes 10)

// Character ids in use, optionally ignoring one player
export function takenCharacters(room, exceptId) {
  return new Set([...room.players.values()].filter((p) => p.id !== exceptId).map((p) => p.character));
}

export const rulesOf = (room) => mapById(room.map);

// mapId: a key of MAPS (maps/index.js). The practice room starts its clock straight away;
// other maps start it from their onJoin (e.g. once enough players are in).
export function createRoom(code, mapId = 'practice', now = Date.now()) {
  const rules = mapById(mapId) ?? mapById('practice');
  return {
    code,
    map: rules.info.id,
    players: new Map(),
    puzzle: rules.createPuzzle(),
    startedAt: rules.info.id === 'practice' ? now : null,
    escapedAt: null,
    game: 1, // which game this is: goes up when the same room starts over or moves to another map
  };
}

// The same room and players, a fresh game: this map again, or another one. Everyone is put at the
// new map's start as if they had just joined, in the order they came. Returns { ok, reason }.
export function newGame(room, mapId = room.map, now = Date.now()) {
  const rules = mapById(mapId);
  if (!rules) return { ok: false, reason: 'unknown-map' };
  if (room.players.size > Math.min(MAX_PLAYERS, rules.info.maxPlayers)) return { ok: false, reason: 'too-many-players' };
  const players = [...room.players.values()];
  Object.assign(room, createRoom(room.code, mapId, now), { game: (room.game ?? 1) + 1 });
  for (const { id, slot, name, character, color, accessory } of players) {
    const player = { id, slot, name, character, color, accessory, position: [0, 1.6, 0], rotationY: 0 };
    player.position = rules.spawn(room, player);
    room.players.set(id, player);
    rules.onJoin(room, player, now);
  }
  return { ok: true };
}

export const roomFull = (room) => room.players.size >= Math.min(MAX_PLAYERS, rulesOf(room).info.maxPlayers);

// Gives the player the requested character if it's free, otherwise the first free one.
export function addPlayer(room, id, name, character, accessory, now = Date.now()) {
  if (roomFull(room)) return null;
  const taken = takenCharacters(room);
  const wanted = characterById(character);
  const pick = wanted && !taken.has(wanted.id) ? wanted : CHARACTERS.find((c) => !taken.has(c.id));
  if (!pick) return null;
  const used = new Set([...room.players.values()].map((p) => p.slot));
  let slot = 0;
  while (used.has(slot)) slot++;
  const player = {
    id,
    slot, // 0..MAX_PLAYERS-1, unique in the room: which voice channel carries this player (voice.js)
    name: String(name || 'Player').slice(0, 20),
    character: pick.id,
    color: pick.color, // derived from the character; kept for chat and older code
    accessory: sanitizeAccessory(accessory), // one optional accessory on top of the blob
    position: [0, 1.6, 0],
    rotationY: 0,
  };
  player.position = rulesOf(room).spawn(room, player);
  room.players.set(id, player);
  rulesOf(room).onJoin(room, player, now);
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
  const player = room.players.get(id);
  room.players.delete(id);
  rulesOf(room).onLeave(room, id, player); // the player as they were (some maps drop what they carried where they stood)
}

// `crouching` is optional (older clients leave it out); anything but a boolean is rejected.
// pitch: how far up or down they look (radians); flashlight: whether their flashlight is on (dark maps)
export function movePlayer(room, id, position, rotationY, crouching, { pitch, flashlight } = {}) {
  const player = room.players.get(id);
  if (!player) return null;
  if (!Array.isArray(position) || position.length !== 3 || !position.every(Number.isFinite)) return null;
  if (crouching !== undefined && typeof crouching !== 'boolean') return null;
  player.position = position;
  if (crouching !== undefined) player.crouching = crouching;
  player.rotationY = Number.isFinite(rotationY) ? rotationY : player.rotationY;
  if (Number.isFinite(pitch)) player.pitch = Math.max(-1.6, Math.min(1.6, pitch));
  if (typeof flashlight === 'boolean') player.flashlight = flashlight;
  return player;
}

// A puzzle action from a player, handled by the map's rules. Returns { ok, reason, ... }
// and changes room.puzzle on success.
export function interact(room, id, action, payload = {}, now = Date.now()) {
  if (!room.players.has(id)) return { ok: false, reason: 'not-in-room' };
  const details = payload && typeof payload === 'object' ? payload : {};
  // names every object has ('constructor', '__proto__') would pass for a map's own things
  if (Object.values(details).some((v) => (typeof v === 'string' || Array.isArray(v)) && v.toString() in Object.prototype)) return { ok: false, reason: 'no-such-thing' };
  try {
    return rulesOf(room).act(room, id, String(action), details, now);
  } catch (err) { // one bad request mustn't stop the room for everybody
    console.error(err);
    return { ok: false, reason: 'error' };
  }
}

export function snapshot(room) {
  return {
    code: room.code,
    map: room.map,
    now: Date.now(), // the host's clock, so players can line their timers up with it
    players: [...room.players.values()],
    puzzle: { ...room.puzzle },
    startedAt: room.startedAt,
    escapedAt: room.escapedAt,
    hard: Boolean(room.hard),
    game: room.game ?? 1,
  };
}
