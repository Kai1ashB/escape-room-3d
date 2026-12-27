// Olive Has the Keys (map 32): the rules the host runs. Pure logic, no DOM or Three.js, so every puzzle is unit tested
// (test/olive-has-the-keys.test.js). The story and puzzles are in design/maps/32-olive-has-the-keys.md; words in data.js.
//
// State (room.puzzle) is plain JSON, sent to everyone after each change:
//   game     how this game was shuffled (data.js shuffleGame)
//   found    how often Olive was found (0 to 3): she's hiding in hall game.halls[found]; each time she leaves a token
//   pip      the cell the submarine is in · moves: how often it was sent somewhere
//   toy      where the crab is: 'tank', 'tray', a player's id, or 'home' · toyAt: when Pip is back with it
//   dials    how Olive's tank is set
//   done     code, toy, water, home, keys · homeAt: when Olive came home
import { shuffleGame, SPAWN, LOCK, FRONT, HALLS, TOKENS, TRAY, DOCK, RETURN, slide, dialAt, LID, KEYS, NOTES, buttonAt } from './data.js';
import { common, fail, near, slip, whole } from '../easy-rules.js';
import { INTRO } from './intro.js';

export const info = Object.freeze({
  id: 'olive-has-the-keys',
  title: 'Olive Has the Keys',
  look: 'abyss',
  difficulty: 4,
  minPlayers: 1,
  maxPlayers: 8,
  minutes: 20,
  intro: INTRO.seconds,
  blurb: 'An easy one, alone or with friends. A rainy night in November 2011 at the Harbor Street Aquarium, with every tank glowing in the dark. Olive the octopus has slipped out of hers and taken the front-door keys, and the pizza is outside. Count the starfish, find an octopus who can look like a beanbag, drive a tiny submarine, and make her tank just right so she comes home. Floating lights show what you can do next.',
});
export const HOLD_TARGETS = [];

export function createPuzzle(rand = Math.random) {
  const game = shuffleGame(rand);
  return {
    started: false, game, found: 0, looks: 0, pip: [...DOCK], moves: 0, toy: 'tank', toyAt: 0, dials: [...game.dials], homeAt: 0,
    done: { code: false, toy: false, water: false, home: false, keys: false },
    read: {}, won: false, slips: {}, hints: {}, hintCount: 0,
  };
}
export const hallNow = (p) => (p.done.code && p.found < TOKENS ? p.game.halls[p.found] : -1);
export const oliveIs = (p, hall, spot) => hallNow(p) === hall && p.game.hide[p.found] === spot;

export function spawn(room, player) {
  const i = player.slot ?? room.players.size;
  player.rotationY = 0;
  return [SPAWN[0] + [0, -1, 1, -2, 2, -3, 3, 0][i % 8], 1.6, SPAWN[1] + (i === 7 ? 1.1 : (i % 2) * 0.5)];
}
export function onJoin(room, player, now = Date.now()) { if (!room.puzzle.started) { room.puzzle.started = true; room.startedAt = now; } }
export function onLeave(room, id) { if (room.puzzle.toy === id) room.puzzle.toy = 'tray'; }

export function availableHints(p) {
  if (p.won) return [];
  if (!p.done.code) return ['code'];
  if (p.done.keys) return ['doors'];
  if (p.done.home) return ['keys'];
  const out = [];
  if (p.found < TOKENS) out.push('hunt'); else if (!p.done.toy) out.push('pip');
  if (!p.done.water) out.push('water');
  if (p.done.toy && p.done.water) out.push('feed');
  return out;
}

export function act(room, id, action, payload, now = Date.now()) {
  const p = room.puzzle, g = p.game, me = room.players.get(id);
  payload ??= {};
  if (!me) return fail('unknown-player');
  const pos = me.position, shared = common(p, pos, action, payload, { notes: NOTES, open: availableHints });
  if (shared) return shared;
  if (p.won) return fail('finished');
  switch (action) {
    case 'code': {
      if (p.done.code) return fail('already-done');
      if (!near(pos, LOCK)) return fail('too-far');
      if (typeof payload.code !== 'string' || !/^\d{3}$/.test(payload.code)) return fail('bad');
      if (payload.code !== g.code) { slip(p, 'counts that were off'); return fail('code-wrong', { changed: true }); }
      p.done.code = true;
      return { ok: true };
    }
    case 'look': {
      const hall = whole(payload.hall, 3), spot = whole(payload.spot, 5);
      if (hall < 0 || spot < 0) return fail('bad');
      if (!p.done.code) return fail('code-first');
      if (!near(pos, HALLS[hall].spots[spot].at)) return fail('too-far');
      if (oliveIs(p, hall, spot)) { p.found++; return { ok: true, olive: true, tokens: p.found }; }
      // the thing in the place where she was (or will be) isn't there
      if (g.hide[g.halls.indexOf(hall)] === spot) return fail('gone');
      p.looks++;
      return { ok: true, olive: false };
    }
    case 'drive': {
      const dir = whole(payload.dir, 4);
      if (dir < 0) return fail('bad');
      if (p.done.toy) return fail('already-done');
      if (!near(pos, buttonAt(dir))) return fail('too-far');
      if (p.found < TOKENS) return fail('need-tokens');
      const path = slide(g.maze, p.pip, dir);
      if (!path.length) return fail('wall');
      p.pip = path.at(-1); p.moves++;
      if (p.pip[0] === g.maze.toy[0] && p.pip[1] === g.maze.toy[1]) { p.done.toy = true; p.toy = 'tray'; p.toyAt = now + RETURN; }
      return { ok: true, toy: p.done.toy };
    }
    case 'dial': {
      const k = whole(payload.dial, 3), d = payload.dir === -1 ? -1 : 1;
      if (k < 0) return fail('bad');
      if (p.done.water) return fail('already-done');
      if (!near(pos, dialAt(k))) return fail('too-far');
      p.dials[k] = (p.dials[k] + d + 5) % 5;
      if (p.dials.every((v, i) => v === g.right[i])) p.done.water = true;
      return { ok: true, water: p.done.water };
    }
    case 'take-toy':
      if (!p.done.toy || p.done.home) return fail(p.done.home ? 'already-done' : 'need-toy');
      if (p.toy !== 'tray') return fail('someone-else');
      if (!near(pos, TRAY)) return fail('too-far');
      if (now < p.toyAt) return fail('on-its-way');
      p.toy = id;
      return { ok: true };
    case 'put-back':
      if (p.toy !== id) return fail('empty-handed');
      p.toy = 'tray';
      return { ok: true };
    case 'feed':
      if (p.done.home) return fail('already-done');
      if (!near(pos, LID)) return fail('too-far');
      if (!p.done.toy) return fail('need-toy');
      if (p.toy !== id) return fail('empty-handed');
      if (!p.done.water) return fail('water-first');
      p.toy = 'home'; p.done.home = true; p.homeAt = now;
      return { ok: true };
    case 'keys':
      if (!p.done.home || p.done.keys) return fail(p.done.keys ? 'already-done' : 'need-keys');
      if (!near(pos, KEYS)) return fail('too-far');
      if (now < p.homeAt + 4000) return fail('let-her');
      p.done.keys = true;
      return { ok: true };
    case 'unlock':
      if (!near(pos, FRONT, 4.4)) return fail('too-far');
      if (!p.done.keys) return fail('need-keys');
      p.won = true; room.escapedAt = now;
      return { ok: true, won: true };
  }
  return fail('unknown-action');
}

// ----- Jump ahead (tests and ?debug=1) -----
export const STAGES = ['locked', 'code', 'tokens', 'toy', 'water', 'home', 'keys', 'open'];
export function skipTo(room, stage, now = Date.now()) {
  const p = room.puzzle, n = STAGES.indexOf(stage);
  if (n < 0) return false;
  if (n >= 1) p.done.code = true;
  if (n >= 2) p.found = TOKENS;
  if (n >= 3) { p.done.toy = true; p.pip = [...p.game.maze.toy]; if (p.toy === 'tank') { p.toy = 'tray'; p.toyAt = now; } }
  if (n >= 4) { p.dials = [...p.game.right]; p.done.water = true; }
  if (n >= 5) { p.toy = 'home'; p.done.home = true; p.homeAt = now - 4000; }
  if (n >= 6) p.done.keys = true;
  if (n >= 7) { p.won = true; room.escapedAt = now; }
  return true;
}
