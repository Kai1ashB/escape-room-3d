// Sign Here (map 31): the rules the host runs. Pure logic, no DOM or Three.js, so every puzzle is unit tested
// (test/sign-here.test.js). The story and puzzles are in design/maps/31-sign-here.md; places, shuffling and words in data.js.
//
// State (room.puzzle) is plain JSON, sent to everyone after each change:
//   game     how this game was shuffled (data.js shuffleGame)
//   pulls    how often the generator's cord was pulled
//   fixed    per word sign: is its letter back?
//   gases    per part of the rooster, the gas in it (null: none) · numbers: per picture of the diver, when it lights up
//   hands    player id -> which letter of the rack they carry
//   done     power, letters, diver, rooster, word
import { shuffleGame, SPAWN, SIGNS, GENERATOR, PULLS, rackAt, knobAt, valveAt, BOARD, LEVER, NOTES, GASES, DOG } from './data.js';
import { common, fail, near, slip, whole } from '../easy-rules.js';
import { INTRO } from './intro.js';

export const info = Object.freeze({
  id: 'sign-here',
  title: 'Sign Here',
  look: 'neon',
  difficulty: 3,
  minPlayers: 1,
  maxPlayers: 5,
  minutes: 15,
  intro: INTRO.seconds,
  blurb: 'Made for your first escape room, alone or with friends. June 1994, a yard full of old neon signs in the desert, a line of cars at the gate, and not one light on. Start the generator, put the missing letters back, teach a rooster his colors and a diver her dive, and watch the place come alive around you. Floating lights show what you can do next. Nothing chases you, and nothing can go wrong.',
});
export const HOLD_TARGETS = [];

export function createPuzzle(rand = Math.random) {
  const game = shuffleGame(rand);
  return {
    started: false, game, pulls: 0, fixed: [false, false, false, false], gases: [null, null, null, null], numbers: [...game.numbers],
    done: { power: false, letters: false, diver: false, rooster: false, word: false },
    hands: {}, read: {}, pats: 0, won: false, slips: {}, hints: {}, hintCount: 0,
  };
}
export const litCount = (p) => p.fixed.filter(Boolean).length + (p.done.diver ? 1 : 0) + (p.done.rooster ? 1 : 0);
export const boardOn = (p) => litCount(p) === 6;
export const letterFree = (p, i) => !Object.values(p.hands).includes(i) && !(p.fixed[p.game.rack[i].from] && isMissing(p, i));
export const isMissing = (p, i) => p.game.rack[i].c === SIGNS[p.game.rack[i].from].word[p.game.missing[p.game.rack[i].from]];

export function spawn(room, player) {
  const i = player.slot ?? room.players.size, x = SPAWN[0] + [0, -1.1, 1.1, -2.2, 2.2][i % 5], z = SPAWN[1] + (i % 2) * 0.5;
  player.rotationY = 0;
  return [x, 1.6, z];
}
export function onJoin(room, player, now = Date.now()) { if (!room.puzzle.started) { room.puzzle.started = true; room.startedAt = now; } }
export function onLeave(room, id) { delete room.puzzle.hands[id]; } // (the letter goes back to the rack by itself)

export function availableHints(p) {
  if (p.won) return [];
  if (!p.done.power) return ['power'];
  if (p.done.word) return ['lever'];
  if (boardOn(p)) return ['word'];
  return ['letters', 'diver', 'rooster'].filter((k) => !p.done[k]);
}

export function act(room, id, action, payload, now = Date.now()) {
  const p = room.puzzle, g = p.game, me = room.players.get(id);
  payload ??= {};
  if (!me) return fail('unknown-player');
  const pos = me.position, shared = common(p, pos, action, payload, { notes: NOTES, open: availableHints });
  if (shared) return shared;
  if (action === 'pat') { if (!near(pos, DOG)) return fail('too-far'); p.pats++; return { ok: true, pats: p.pats }; }
  if (p.won) return fail('finished');
  const hand = p.hands[id];
  switch (action) {
    case 'pull':
      if (p.done.power) return fail('already-done');
      if (!near(pos, GENERATOR, 3.9)) return fail('too-far');
      p.pulls++;
      if (p.pulls >= PULLS) p.done.power = true;
      return { ok: true, on: p.done.power };
    case 'put-back':
      if (hand === undefined) return fail('empty-handed');
      delete p.hands[id];
      return { ok: true };
    case 'take': {
      const i = whole(payload.letter, g.rack.length);
      if (i < 0) return fail('bad');
      if (!p.done.power) return fail('no-power');
      if (hand !== undefined) return fail('hands-full');
      if (!letterFree(p, i)) return fail('someone-else');
      if (!near(pos, rackAt(i))) return fail('too-far');
      p.hands[id] = i;
      return { ok: true };
    }
    case 'place': {
      const s = whole(payload.sign, SIGNS.length);
      if (s < 0) return fail('bad');
      if (p.fixed[s]) return fail('already-done');
      if (!p.done.power) return fail('no-power');
      if (!near(pos, [SIGNS[s].at[0], 0, SIGNS[s].at[1]], 4.7)) return fail('too-far');
      if (hand === undefined) return fail('need-letter');
      if (g.rack[hand].c !== SIGNS[s].word[g.missing[s]]) { slip(p, 'letters that didn\'t fit'); return fail('wrong-letter', { changed: true }); }
      delete p.hands[id];
      p.fixed[s] = true;
      if (p.fixed.every(Boolean)) p.done.letters = true;
      return { ok: true, lit: s };
    }
    case 'knob': {
      const k = whole(payload.knob, 5);
      if (k < 0) return fail('bad');
      if (p.done.diver) return fail('already-done');
      if (!p.done.power) return fail('no-power');
      if (!near(pos, knobAt(k))) return fail('too-far');
      const f = g.wires[k];
      p.numbers[f] = (p.numbers[f] % 5) + 1;
      if (p.numbers.every((n, i) => n === i + 1)) p.done.diver = true;
      return { ok: true, picture: f };
    }
    case 'valve': {
      const i = whole(payload.part, 4), d = payload.dir === -1 ? -1 : 1;
      if (i < 0) return fail('bad');
      if (p.done.rooster) return fail('already-done');
      if (!p.done.power) return fail('no-power');
      if (!near(pos, valveAt(i))) return fail('too-far');
      p.gases[i] = p.gases[i] === null ? (d > 0 ? 0 : GASES.length - 1) : (p.gases[i] + d + GASES.length) % GASES.length;
      if (p.gases.every((v, k) => v === g.gases[k])) p.done.rooster = true;
      return { ok: true };
    }
    case 'word': {
      if (p.done.word) return fail('already-done');
      if (!near(pos, BOARD)) return fail('too-far');
      if (!boardOn(p)) return fail('not-yet');
      const word = typeof payload.word === 'string' ? payload.word.toUpperCase().slice(0, 4) : '';
      if (!/^[A-Z]{4}$/.test(word)) return fail('bad');
      if (word !== g.word) { slip(p, 'words that weren\'t it'); return fail('word-wrong', { changed: true }); }
      p.done.word = true;
      return { ok: true };
    }
    case 'lever':
      if (!near(pos, LEVER)) return fail('too-far');
      if (!p.done.word) return fail('word-first');
      p.won = true; p.hands = {}; room.escapedAt = now;
      return { ok: true, won: true };
  }
  return fail('unknown-action');
}

// ----- Jump ahead (tests and ?debug=1) -----
export const STAGES = ['dark', 'power', 'letters', 'lit', 'lever', 'open'];
export function skipTo(room, stage, now = Date.now()) {
  const p = room.puzzle, n = STAGES.indexOf(stage);
  if (n < 0) return false;
  if (n >= 1) { p.pulls = PULLS; p.done.power = true; }
  if (n >= 2) { p.fixed = [true, true, true, true]; p.done.letters = true; p.hands = {}; }
  if (n >= 3) { p.numbers = [1, 2, 3, 4, 5]; p.gases = [...p.game.gases]; p.done.diver = p.done.rooster = true; }
  if (n >= 4) p.done.word = true;
  if (n >= 5) { p.won = true; room.escapedAt = now; }
  return true;
}
