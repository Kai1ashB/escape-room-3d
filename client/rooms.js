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
// intro: maps that have an intro clip (info.intro, its length in seconds) wait for everyone to be
// ready, then show it, and only then does the game begin (see "The intro" below).
export function createRoom(code, mapId = 'practice', now = Date.now(), { intro = false } = {}) {
  const rules = mapById(mapId) ?? mapById('practice');
  return {
    code,
    map: rules.info.id,
    at: now, // when this game was set up: what moves by itself on the map runs from here, for everybody
    players: new Map(),
    puzzle: rules.createPuzzle(),
    startedAt: rules.info.id === 'practice' ? now : null,
    escapedAt: null,
    intros: Boolean(intro),
    intro: intro && rules.info.intro ? { phase: 'waiting', ready: [], skip: [], at: null } : null,
    game: 1, // which game this is: goes up when the same room starts over or moves to another map
  };
}

// The same room and players, a fresh game: this map again, or another one. Everyone is put at the
// new map's start as if they had just joined, in the order they came. Returns { ok, reason }.
export function newGame(room, mapId = room.map, now = Date.now()) {
  const rules = mapById(mapId);
  if (!rules) return { ok: false, reason: 'unknown-map' };
  if (room.players.size > Math.min(MAX_PLAYERS, rules.info.maxPlayers)) return { ok: false, reason: 'too-many-players' };
  const seen = room.map === rules.info.id && introOver(room); // starting over: they know the story
  Object.assign(room, createRoom(room.code, mapId, now, { intro: room.intros }), { game: (room.game ?? 1) + 1, players: room.players });
  if (room.intro && seen) room.intro.phase = 'done';
  seatEveryone(room, now);
  return { ok: true };
}

// Everyone at the map's start, as if they had just come in, in the order they came
function seatEveryone(room, now) {
  const rules = rulesOf(room), players = [...room.players.values()];
  room.players = new Map();
  for (const { id, slot, name, character, color, accessory } of players) {
    const player = { id, slot, name, character, color, accessory, position: [0, 1.6, 0], rotationY: 0 };
    player.position = rules.spawn(room, player);
    room.players.set(id, player);
    if (introOver(room)) rules.onJoin(room, player, now);
  }
}

// ---------- The intro ----------
// room.intro (null: this map has none, or the room doesn't show them) goes 'waiting' (who's ready?) ->
// 'clip' (everyone watches the same clip, from the host's clock) -> 'done' (the game is on). Until it's
// done the map's rules hear of nobody: they meet all the players at once when the game begins.
export const INTRO_LEAD = 700; // ms before the clip runs, so it starts together on every screen
export const introOver = (room) => !room.intro || room.intro.phase === 'done';
export const introLength = (room) => rulesOf(room).info.intro * 1000; // ms
export const enoughPlayers = (room) => room.players.size >= rulesOf(room).info.minPlayers;
export const everyoneReady = (room) => enoughPlayers(room) && [...room.players.keys()].every((id) => room.intro.ready.includes(id));

// list: 'ready' (while waiting) or 'skip' (while the clip runs). Returns whether anything changed.
export function markIntro(room, id, list, on = true) {
  const { intro } = room;
  if (intro?.phase !== { ready: 'waiting', skip: 'clip' }[list] || !room.players.has(id) || intro[list].includes(id) === on) return false;
  intro[list] = on ? [...intro[list], id] : intro[list].filter((o) => o !== id);
  return true;
}

export function startClip(room, now = Date.now()) {
  if (room.intro?.phase !== 'waiting' || !enoughPlayers(room)) return false;
  Object.assign(room.intro, { phase: 'clip', at: now + INTRO_LEAD, skip: [] });
  seatEveryone(room, now); // (somebody may have left since: the sides are shared out again)
  return true;
}

export function endIntro(room, now = Date.now()) {
  if (introOver(room)) return false;
  Object.assign(room.intro, { phase: 'done', ready: [], skip: [] });
  seatEveryone(room, now);
  return true;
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
  if (introOver(room)) rulesOf(room).onJoin(room, player, now);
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
  if (!introOver(room)) for (const list of ['ready', 'skip']) room.intro[list] = room.intro[list].filter((o) => o !== id);
  else rulesOf(room).onLeave(room, id, player); // the player as they were (some maps drop what they carried where they stood)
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
  if (!introOver(room)) return { ok: false, reason: 'not-started' };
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
    at: room.at,
    now: Date.now(), // the host's clock, so players can line their timers up with it
    players: [...room.players.values()],
    puzzle: { ...room.puzzle },
    startedAt: room.startedAt,
    escapedAt: room.escapedAt,
    hard: Boolean(room.hard),
    intro: room.intro && { ...room.intro },
    game: room.game ?? 1,
  };
}
