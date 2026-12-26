// The Sealed Move (map 27): the rules the host runs. Pure logic, no DOM or Three.js, so every puzzle is unit
// tested (test/sealed-move.test.js). The story and puzzles are in design/maps/27-the-sealed-move.md; the places, the
// shuffling and the sums are in data.js, the words in words.js, how the pieces move in chess.js.
//
// The first to join (slot 0) is White's second, the other one is Black's; each can only touch their own color.
//
// State (room.puzzle) is plain JSON, sent to both players after each change:
//   game     how this game was shuffled (data.js shuffleGame)
//   sides    who is White's second and who is Black's: { id: 'w' or 'b' }
//   done     which puzzles are finished
//   wall     the moves played on the wall board so far, as text ('e2e4')
//   glass    where each of the six pieces is on the pane: { wR: cell or null }
//   blind    { round, half }: which of the three blind boards, and Black's move in the third one
//   floor    { at, turn, moves, line }: where each big piece stands (game.men says what it is), or null; line: the last tries
//   across   who has crossed the floor
//   flag     { n, at }: how many times the clock was stopped in the red, and when this hand started
//   pegs     the postcard on each of the ten pegs (which move of the game it is), or null
//   hands    what each player carries: { man: 'wR' } from the glass, or { card }
//   clock    the match clock: milliseconds per color, whose is running and since when
//   jam      per puzzle: nobody can guess again until then
import { inCheck, isMate, legal, name, other, pack, play, reach as reachOf, sq, unpack, unpackMove } from './chess.js';
import { boardOf, COLORS, FLAG, GLASS_MEN, glassClues, glassCounts, glassSolution, HALF, HIDES, HINTS, hideAt, LOCK, missBy, angleOf, nobodyLoses, NOTES, PEGS, pegAt, PLUNGER, RACK, RING, shelfAt, shuffleGame, sideOf, SPAWN, squareOf, STAND, TABLE, CARD_BELL } from './data.js';
import { INTRO } from './intro.js';

export const info = Object.freeze({
  id: 'sealed-move',
  title: 'The Sealed Move',
  look: 'worldfinal',
  difficulty: 8,
  minPlayers: 2,
  maxPlayers: 2,
  minutes: 65,
  intro: INTRO.seconds,
  blurb: 'October 1965, a grand hotel halfway up a mountain. The last game for the chess title is on hold, the next move is in a sealed envelope, and this morning the sheet inside is blank. One of you is White\'s second, the other one is Black\'s, and you\'ve never been allowed to speak. Read two score sheets in two languages, place pieces on a pane of glass by numbers only the other one can see, cross a floor of pieces taller than you, and find out what two rivals have been hiding for thirty-four years. No chess knowledge needed.',
});

export const HOLD_TARGETS = [];
export const JAM_MS = 10000; // after a wrong answer; twice that after the second for the same puzzle, three times from the third on
export const JOB_IDS = ['wall', 'glass', 'blind', 'cross', 'stitch', 'flag', 'cards', 'draw'];
export const TACK = ['wall', 'glass', 'blind']; // Mr. Tack's three things
export const STAGES = ['apart', 'cross', 'free', 'cards', 'draw', 'shake', 'won'];

export function createPuzzle(rand = Math.random) {
  const game = shuffleGame(rand);
  return {
    started: false, sides: {}, game,
    done: Object.fromEntries(JOB_IDS.map((k) => [k, false])), door: false,
    wall: [], glass: Object.fromEntries(GLASS_MEN(game).map((k) => [k, null])), blind: { round: 0, half: null },
    floor: { at: [...game.crossAt], turn: game.cross.first, moves: 0, line: [] }, across: { w: false, b: false },
    looked: [], flag: { n: 0, at: null }, pegs: Array(PEGS).fill(null), shake: {},
    hands: {}, clock: { w: 0, b: 0, turn: 'w', since: null }, jam: {}, wrongs: {}, read: {}, seen: {},
    won: false, slips: {}, hints: {}, hintCount: 0,
  };
}

const fail = (reason, extra) => ({ ok: false, reason, ...extra });
const near = (pos, at, reach = 3) => Boolean(pos) && Math.hypot(pos[0] - at[0], pos[2] - at[2]) <= reach;
const slip = (p, what) => { p.slips[what] = (p.slips[what] ?? 0) + 1; };
const whole = (v, n) => (Number.isInteger(v) && v >= 0 && v < n ? v : -1);

const free = (room, player) => COLORS[Number.isInteger(player.slot) ? player.slot % 2 : Object.values(room.puzzle.sides).includes('w') ? 1 : 0];
export const colorOf = (p, id) => p.sides[id] ?? 'w';
export const brakesOff = (p) => TACK.every((k) => p.done[k]);
export const stageOf = (p) => (p.won ? 'won' : p.done.draw ? 'shake' : p.done.cards ? 'draw' : p.door ? 'cards' : p.done.cross ? 'free' : brakesOff(p) ? 'cross' : 'apart');
export const floorBoard = (p) => boardOf(p.game.men, p.floor.at);
export const wallBoard = (p) => p.wall.reduce((b, m) => play(b, unpackMove(m)), unpack(p.game.sheet.start));
export const wallTurn = (p) => (p.wall.length % 2 ? 'w' : 'b');
export const blindBoard = (p) => { const m = p.game.mates[Math.min(2, p.blind.round)], b = unpack(m.at); return p.blind.half ? play(b, unpackMove(p.blind.half)) : b; };
export const blindTurn = (p) => (p.blind.round === 0 ? 'w' : p.blind.round === 1 ? 'b' : p.blind.half ? 'w' : 'b');
export const glassBoard = (p) => { const b = Array(36).fill(''); for (const [k, i] of Object.entries(p.glass)) if (i !== null) b[i] = k; return b; };
export const cardHeld = (p, i) => Object.values(p.hands).some((h) => h.card === i);
export const cardHome = (p, i) => !p.pegs.includes(i) && !cardHeld(p, i);
export const flagTurn = (p) => COLORS[p.flag.n % 2];
// Both sides' time, up to now
export const clockNow = (p, now) => { const c = p.clock, run = c.since === null ? 0 : Math.max(0, now - c.since); return { w: c.w + (c.turn === 'w' ? run : 0), b: c.b + (c.turn === 'b' ? run : 0) }; };
function press(p, color, now) { if (p.clock.turn !== color || p.clock.since === null) return; const c = clockNow(p, now); p.clock = { ...c, turn: other(color), since: now }; }

// ----- Joining and leaving -----
export function spawn(room, player) {
  const c = free(room, player), at = SPAWN(c);
  player.rotationY = c === 'w' ? 0 : Math.PI; // looking at each other across the board
  return [at[0], 1.6, at[2]];
}
export function onJoin(room, player, now = Date.now()) {
  const p = room.puzzle; p.sides[player.id] = free(room, player);
  if (!p.started && room.players.size >= info.minPlayers) { p.started = true; room.startedAt = now; p.clock.since = now; }
}
export function onLeave(room, id) { const p = room.puzzle; delete p.hands[id]; delete p.sides[id]; p.shake = {}; } // whatever they carried goes back by itself

// ---------- Actions ----------
export function act(room, id, action, payload = {}, now = Date.now()) {
  const p = room.puzzle, me = room.players.get(id);
  if (!me) return fail('unknown-player');
  if (p.won && !['hint', 'read'].includes(action)) return fail('finished');
  if (!p.started && !['read', 'tick'].includes(action)) return fail('need-two');
  const res = doAct(room, p, me, id, action, payload ?? {}, now);
  if (res.ok && !['read', 'hint', 'ding', 'caught'].includes(action)) press(p, colorOf(p, id), now);
  return res;
}

function doAct(room, p, me, id, action, payload, now) {
  const g = p.game, c = colorOf(p, id), pos = me.position, hand = p.hands[id];
  const finish = (k, extra) => { p.done[k] = true; return { ok: true, job: k, ...extra }; };
  const jammed = (k) => (now < (p.jam[k] ?? 0) ? fail('jammed', { left: Math.ceil((p.jam[k] - now) / 1000) }) : null);
  const wrong = (k, reason, what, extra) => { p.wrongs[k] = (p.wrongs[k] ?? 0) + 1; p.jam[k] = now + JAM_MS * Math.min(3, p.wrongs[k]); slip(p, what); return fail(reason, { changed: true, ...extra }); };
  const move = () => { const a = whole(payload.from, 64), b = whole(payload.to, 64); return a < 0 || b < 0 ? null : [a, b]; };
  switch (action) {
    case 'tick': return fail('tick');
    case 'put-back': if (!hand) return fail('empty-handed'); delete p.hands[id]; return { ok: true };

    // ----- What happened: the wall board -----
    case 'wall-move': {
      if (p.done.wall) return fail('already-done');
      if (!near(pos, STAND(c))) return fail('too-far');
      if (jammed('wall')) return jammed('wall');
      const m = move(), b = wallBoard(p); if (!m || !b[m[0]]) return fail('bad');
      if (b[m[0]][0] !== c) return fail('not-yours');
      if (p.wall.length >= 10) return fail('wall-full');
      if (wallTurn(p) !== c) return fail('not-your-turn');
      if (!legal(b, m, c)) return fail(inCheck(play(b, m), c) ? 'king-looked-at' : 'cannot-go');
      p.wall.push(name(m[0]) + name(m[1]));
      if (p.wall.length < 10) return { ok: true, wall: true };
      if (pack(wallBoard(p)) === pack(unpack(g.end.at))) return finish('wall');
      return wrong('wall', 'wall-wrong', 'evenings remembered differently');
    }
    case 'wall-back': {
      if (p.done.wall) return fail('already-done');
      if (!near(pos, STAND(c))) return fail('too-far');
      if (!p.wall.length) return fail('nothing-back');
      if (payload.all === true) p.wall = []; else p.wall.pop();
      return { ok: true, wall: true };
    }

    // ----- What is there: the glass -----
    case 'glass-take': { // from the rack, or off the pane
      const k = String(payload.man); if (!Object.hasOwn(p.glass, k)) return fail('bad');
      if (p.done.glass) return fail('already-done');
      if (k[0] !== c) return fail('not-yours');
      if (hand) return fail('hands-full');
      if (!near(pos, p.glass[k] === null ? RACK(c, 1) : RING(c), 4)) return fail('too-far');
      p.glass[k] = null; p.hands[id] = { man: k }; return { ok: true };
    }
    case 'glass-put': {
      const i = whole(payload.cell, 36); if (i < 0) return fail('bad');
      if (p.done.glass) return fail('already-done');
      if (!hand?.man) return fail('need-man');
      if (!near(pos, RING(c), 4)) return fail('too-far');
      if (glassClues(g).includes(i)) return fail('numbered');
      if (glassBoard(p)[i]) return fail('cell-full');
      p.glass[hand.man] = i; delete p.hands[id]; return { ok: true };
    }
    case 'glass-ring': {
      if (p.done.glass) return fail('already-done');
      if (!near(pos, RING(c), 4)) return fail('too-far');
      if (Object.values(p.glass).some((i) => i === null)) return fail('glass-missing');
      if (jammed('glass')) return jammed('glass');
      const n = glassCounts(glassBoard(p)), want = glassCounts(glassSolution(g));
      if (glassClues(g).every((i) => n.w[i] === want.w[i] && n.b[i] === want.b[i])) return finish('glass');
      return wrong('glass', 'glass-wrong', 'disagreements through glass');
    }

    // ----- What comes next: the blind boards -----
    case 'blind-move': {
      if (p.done.blind) return fail('already-done');
      if (!near(pos, TABLE(c))) return fail('too-far');
      if (jammed('blind')) return jammed('blind');
      const m = move(), b = blindBoard(p); if (!m || !b[m[0]]) return fail('bad');
      if (b[m[0]][0] !== c) return fail('not-yours');
      if (blindTurn(p) !== c) return fail('not-your-turn');
      if (!legal(b, m, c)) return fail(inCheck(play(b, m), c) && b[m[0]] ? 'blind-check' : 'blind-way');
      const x = play(b, m), t = name(m[0]) + name(m[1]);
      if (p.blind.round === 2 && !p.blind.half) { p.blind.half = t; return { ok: true, half: true }; }
      if (isMate(x, other(c))) { p.blind = { round: p.blind.round + 1, half: null }; return p.blind.round > 2 ? finish('blind') : { ok: true, mate: true, round: p.blind.round }; }
      p.blind.half = null;
      return wrong('blind', inCheck(x, other(c)) ? 'blind-almost' : 'blind-quiet', 'moves made in the dark');
    }

    // ----- The floor: crossing it, and the last game -----
    case 'floor-move': {
      const st = stageOf(p); if (st === 'apart') return fail('brakes');
      if (st !== 'cross' && st !== 'draw') return fail('not-now');
      const m = move(), b = floorBoard(p); if (!m || !b[m[0]]) return fail('bad');
      if (b[m[0]][0] !== c) return fail('not-yours');
      if (p.floor.turn !== c) return fail('not-your-turn');
      if (st === 'draw' && jammed('draw')) return jammed('draw');
      const x = play(b, m);
      if (st === 'cross' ? b[m[1]] || !reachOf(b, m[0]).includes(m[1]) : !legal(b, m, c)) return fail(st === 'draw' && reachOf(b, m[0]).includes(m[1]) ? 'king-looked-at' : 'cannot-go');
      if ([...room.players.values()].some((q) => q.position && squareOf(q.position[0], q.position[2]) === m[1] && Math.abs(q.position[1]) < 4)) return fail('somebody-there');
      const at = p.floor.at.map((s) => (s === m[1] ? null : s === m[0] ? m[1] : s));
      p.floor = { at, turn: other(c), moves: p.floor.moves + 1, line: [...p.floor.line, name(m[0]) + name(m[1])].slice(-6) };
      if (st === 'cross') return { ok: true, floor: m };
      if (nobodyLoses(x, other(c))) return finish('draw', { floor: m });
      if (isMate(x, other(c)) || p.floor.moves >= 6) { const mate = isMate(x, other(c)); resetEnd(p); return wrong('draw', mate ? 'somebody-lost' : 'not-a-draw', 'last games that somebody would have lost', { floor: m }); }
      return { ok: true, floor: m };
    }
    case 'floor-again': {
      const st = stageOf(p); if (!['cross', 'draw'].includes(st) || !p.floor.moves) return fail('nothing-back');
      if (!COLORS.some((k) => near(pos, STAND(k)))) return fail('too-far');
      if (st === 'draw') { resetEnd(p); return { ok: true, again: true }; }
      // while you're still crossing: only with nobody on the squares, so that no piece comes down on anybody
      if ([...room.players.values()].some((q) => q.position && squareOf(q.position[0], q.position[2]) >= 0)) return fail('off-first');
      p.floor = { at: [...p.game.crossAt], turn: p.game.cross.first, moves: 0, line: [] }; return { ok: true, again: true, cross: true };
    }
    case 'caught': { // you noticed it yourself: you stood where the other color was looking
      if (!['apart', 'cross'].includes(stageOf(p))) return fail('tick');
      slip(p, 'times in check'); return { ok: true, square: whole(payload.square, 64) };
    }
    case 'across': {
      if (stageOf(p) !== 'cross' || p.across[c]) return fail('tick');
      if (!pos || pos[2] * sideOf(c) > -(HALF + 0.1)) return fail('too-far');
      p.across[c] = true;
      if (!COLORS.every((k) => p.across[k])) return { ok: true, across: c };
      p.floor = { ...p.floor, at: p.floor.at.map(() => null), line: [] };
      return finish('cross');
    }

    // ----- The key and the clock -----
    case 'look-in': {
      const i = whole(payload.item, HIDES.length), side = payload.side; if (i < 0 || !COLORS.includes(side)) return fail('bad');
      if (!p.done.cross) return fail('not-yet');
      if (p.done.stitch) return fail('already-done');
      if (!near(pos, hideAt(side, HIDES[i].id))) return fail('too-far');
      if (jammed('stitch')) return jammed('stitch');
      if (g.hide.side === side && g.hide.item === i) return finish('stitch', { item: i });
      return wrong('stitch', 'no-key', 'drawers opened on a hunch', { item: i });
    }
    case 'plunger': {
      if (!p.done.cross) return fail('not-yet');
      if (p.done.flag) return fail('already-done');
      if (!near(pos, PLUNGER(c))) return fail('too-far');
      if (p.flag.at === null) { p.flag = { n: 0, at: now }; return { ok: true, flag: 'start' }; }
      if (flagTurn(p) !== c) return fail('not-your-hand');
      const at = Number.isFinite(payload.at) ? Math.min(now, Math.max(now - 1000, payload.at)) : now;
      if (missBy(angleOf(p.flag, at), g.marks[p.flag.n]) > FLAG.wide) { p.flag = { n: Math.max(0, p.flag.n - 1), at: now }; slip(p, 'flags that fell too soon'); return { ok: true, flag: 'miss' }; }
      p.flag = { n: p.flag.n + 1, at: now };
      return p.flag.n >= FLAG.hits ? finish('flag', { flag: 'hit' }) : { ok: true, flag: 'hit' };
    }
    case 'ding': if (!near(pos, PLUNGER(c))) return fail('too-far'); return { ok: true, ding: c };
    case 'unlock': {
      if (p.door) return fail('already-done');
      if (!near(pos, LOCK)) return fail('too-far');
      if (!p.done.stitch) return fail('need-key');
      if (!p.done.flag) return fail('time-lock');
      p.door = true; return { ok: true, door: true };
    }

    // ----- The postcards -----
    case 'card-take': {
      const i = whole(payload.card, PEGS); if (i < 0) return fail('bad');
      if (!p.door) return fail('not-yet');
      if (p.done.cards) return fail('already-done');
      if ((i % 2 ? 'w' : 'b') !== c) return fail('not-yours');
      if (hand || cardHeld(p, i)) return fail('hands-full');
      const peg = p.pegs.indexOf(i);
      if (!near(pos, peg >= 0 ? pegAt(peg) : shelfAt(g.cards.deal.indexOf(i)))) return fail('too-far');
      if (peg >= 0) p.pegs[peg] = null;
      p.hands[id] = { card: i }; return { ok: true };
    }
    case 'card-hang': {
      const k = whole(payload.peg, PEGS); if (k < 0) return fail('bad');
      if (p.done.cards) return fail('already-done');
      if (hand?.card === undefined) return fail('need-card');
      if (!near(pos, pegAt(k))) return fail('too-far');
      if (k % 2 !== hand.card % 2) return fail('wrong-peg');
      const was = p.pegs[k]; p.pegs[k] = hand.card;
      if (was === null) delete p.hands[id]; else p.hands[id] = { card: was };
      return { ok: true, swapped: was !== null };
    }
    case 'card-ring': {
      if (p.done.cards) return fail('already-done');
      if (!p.door) return fail('not-yet');
      if (!near(pos, CARD_BELL)) return fail('too-far');
      if (p.pegs.includes(null)) return fail('cards-missing');
      if (jammed('cards')) return jammed('cards');
      if (p.pegs.every((k, i) => k === i)) { p.hands = {}; resetEnd(p); return finish('cards'); }
      return wrong('cards', 'cards-wrong', 'postcards that crossed in the mail');
    }

    // ----- The end -----
    case 'shake': {
      if (stageOf(p) !== 'shake') return fail('not-now');
      const q = [...room.players.values()].find((o) => o.id !== id);
      if (!q) return fail('need-two');
      if (!pos || !q.position || Math.hypot(pos[0] - q.position[0], pos[2] - q.position[2]) > 2.6) return fail('come-closer');
      p.shake[id] = true;
      if (!p.shake[q.id]) return { ok: true, offered: true };
      const t = clockNow(p, now); p.clock = { ...t, turn: p.clock.turn, since: null };
      p.won = true; p.hands = {}; room.escapedAt = now; return { ok: true, won: true };
    }

    // ----- Reading and hints -----
    case 'read': {
      const k = typeof payload.note === 'string' && Object.hasOwn(NOTES, payload.note) ? payload.note : null; if (!k) return fail('bad');
      if (!near(pos, NOTES[k].at, 3.6)) return fail('too-far');
      if (p.read[k]) return { ok: true };
      p.read[k] = true; return { ok: true, fresh: true };
    }
    case 'hint': {
      const k = availableHints(p).includes(payload.puzzle) ? payload.puzzle : null;
      if (!k || (p.hints[k] ?? 0) >= 3) return fail('no-hint');
      p.hints[k] = (p.hints[k] ?? 0) + 1; p.hintCount++;
      return { ok: true, puzzle: k, level: p.hints[k] };
    }
  }
  return fail('unknown-action');
}

// Where a big piece can go: while you're crossing nobody is taken, and there are no kings to mind
export const floorCan = (p, s) => { const b = floorBoard(p); if (!b[s]) return []; return stageOf(p) === 'cross' ? reachOf(b, s).filter((t) => !b[t]) : reachOf(b, s).filter((t) => legal(b, [s, t], b[s][0])); };
function resetEnd(p) { p.floor = { at: p.game.men.map((_, i) => p.game.endAt[i] ?? null), turn: 'b', moves: 0, line: [] }; }

export function availableHints(p) {
  if (p.won) return [];
  const st = stageOf(p), open = { wall: true, glass: true, blind: true, cross: st === 'cross', stitch: p.done.cross, flag: p.done.cross, cards: p.door, draw: p.done.cards };
  return HINTS.map((h) => h.id).filter((k) => open[k] && !p.done[k]);
}

// ----- Jump ahead (tests and ?debug=1) -----
export function skipTo(room, stage, now = Date.now()) {
  const p = room.puzzle, g = p.game, n = STAGES.indexOf(stage);
  if (n < 0) return false;
  if (!p.started) { p.started = true; room.startedAt = now; p.clock.since = now; }
  if (n >= 1) { for (const k of TACK) p.done[k] = true; p.hands = {}; p.wall = g.sheet.moves.split(' '); glassSolution(g).forEach((k, i) => { if (k) p.glass[k] = i; }); p.blind = { round: 3, half: null }; }
  if (n >= 2) { p.done.cross = true; p.across = { w: true, b: true }; p.floor = { at: g.men.map(() => null), turn: 'w', moves: 4, line: [] }; }
  if (n >= 3) { p.done.stitch = p.done.flag = true; p.flag = { n: FLAG.hits, at: now }; p.door = true; }
  if (n >= 4) { p.done.cards = true; p.pegs = [...Array(PEGS).keys()]; resetEnd(p); }
  if (n >= 5) { p.done.draw = true; const b = g.end.best.split(' '); for (const t of b) { const [x, y] = [sq(t.slice(0, 2)), sq(t.slice(2))]; p.floor.at = p.floor.at.map((s) => (s === y ? null : s === x ? y : s)); } p.floor = { ...p.floor, turn: 'b', moves: 6, line: b }; }
  if (n >= 6) { p.won = true; p.clock = { ...clockNow(p, now), turn: 'w', since: null }; room.escapedAt = now; }
  return true;
}
