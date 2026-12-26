// Guest Star (map 18): the rules the host runs. Pure logic, no DOM or Three.js, so every puzzle is
// unit tested (test/guest-star.test.js). The story and puzzles are in design/maps/18-guest-star.md;
// the places, answers and words are in data.js.
//
// State (room.puzzle) is plain JSON, sent to everyone after each change:
//   phase    'floor1' (the shut house) | 'rooms' (seven chambers) | 'floor2' (two more patterns)
//            | 'wheels' (the turning floors) | 'wake' | 'roof' (the petals) | 'open'
//   round    which star-floor pattern is showing (0 to 2); stand: since when every gap is filled
//   done     chamber -> true: its star is lit
//   rings    the three rings' settings, 0 to 23
//   panel    nine places, each null or [tile, quarter turns]
//   turns    how each tile not in the panel is turned
//   board    25 squares, each null or a piece's id
//   scribe   { strokes, at }: what he drew last, and when
//   stacks   25 stacks of bricks: how high
//   hooks    six hooks, each null or a sign
//   hands    player -> { tile, turn } | { piece } | { lamp }
//   discs    each chamber floor's quarter turns
//   holds    rope -> the player pulling it; pulls: pair -> since when both ropes are pulled
//   petals   which pairs of petals stand open
import {
  DOORS, CHAMBER_IDS, SPAWNS, ROUNDS, gapsFor, STAND_MS, cellOf, RINGS, RING_STEPS, RINGS_START, RINGS_SOLVED, starsCovered, CRANKS,
  TILES, TILES_ANSWER, FRAME, edgeOf, panelAt, TILE_HOMES, PIECES, PIECE, pieceHome, squareAt, CUSHIONS, PEACE, bothers, STROKES, ROSETTE, SCRIBE, SCRIBE_MS,
  BRICKS, PLINTH, brickAt, NORTH_SHADOW, EAST_SHADOW, shadowsOf, SHADOWS_ANSWER, SIGNS, THREAD_ANSWER, hookAt, lampHome, YEAR_DIALS, YEARS_ANSWER, YEAR_WHEELS, JAM_MS,
  DISC_IDS, DISCS_START, DRAGS, WHEELS, lineCheck, ROPES, pairOf, pairFree, PULL_MS, ROOF_JAM_MS, LINUS_BED, NOTES, HINTS, roomAt,
} from './data.js';
import { INTRO } from './intro.js';

export const info = Object.freeze({
  id: 'guest-star',
  title: 'Guest Star',
  look: 'startile',
  difficulty: 8,
  minPlayers: 3,
  maxPlayers: 8,
  minutes: 90,
  intro: INTRO.seconds,
  blurb: 'June 1456, a hill above a sleepy village. Old Linus tiled his house to open like a flower, once, for a star with long hair that he last saw when he was eight. Tonight it\'s back, he\'s asleep behind the last door, and the house has folded shut. Stand in for missing stars, line up three rings, settle a chess feud, follow threads through the walls and turn the floors until the light runs through. The Guest sets behind the hills when the candle clock runs out.',
});

export const HOLD_TARGETS = ROPES.map((_, i) => `rope${i}`);

export function createPuzzle() {
  return {
    started: false,
    phase: 'floor1',
    round: 0,
    stand: null,
    done: Object.fromEntries(CHAMBER_IDS.map((k) => [k, false])),
    rings: [...RINGS_START],
    panel: Array(9).fill(null),
    turns: TILES.map((_, i) => (i * 3 + 1) % 4),
    board: Array(25).fill(null),
    scribe: null,
    stacks: Array(25).fill(0),
    hooks: Array(6).fill(null),
    years: null,
    yearJam: 0,
    hands: {},
    discs: { ...DISCS_START },
    holds: {},
    pulls: {},
    petals: [false, false, false, false],
    roofJam: 0,
    read: {},
    goat: 0,
    openedAt: null,
    won: false,
    slips: {},
    hints: {},
    hintCount: 0,
  };
}

const fail = (reason, extra) => ({ ok: false, reason, ...extra });
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const near = (pos, at, reach = 3) => Boolean(pos) && flat(pos, at) <= reach;
const slip = (p, what) => { p.slips[what] = (p.slips[what] ?? 0) + 1; };
const whole = (v, n) => (Number.isInteger(v) && v >= 0 && v < n ? v : -1);

export const doneCount = (p) => CHAMBER_IDS.filter((k) => p.done[k]).length;
export const lightDone = (p) => ['wake', 'roof', 'open'].includes(p.phase);
// A corner chamber opens as soon as either chamber beside it is put right
const CORNERS = { ne: ['rings', 'tiles'], se: ['tiles', 'scribe'], sw: ['scribe', 'peace'] };
export function doorOpen(p, id) {
  if (p.phase === 'floor1') return false;
  const { a, b } = DOORS.find((d) => d.id === id);
  if (a === 'hall') return true;
  if (b === 'nw') return lightDone(p);
  return CORNERS[b].some((k) => p.done[k]);
}
export const roomOpen = (p, room) => room === 'hall' || DOORS.some((d) => (d.a === room || d.b === room) && doorOpen(p, d.id));
export const chamberOpen = (p, k) => p.phase === 'rooms' && roomOpen(p, { rings: 'n', tiles: 'e', scribe: 's', peace: 'w', shadows: 'ne', thread: 'se', years: 'sw' }[k]);

// ----- Joining and leaving -----
export function spawn(room, player) {
  const s = SPAWNS[(player.slot ?? room.players.size) % SPAWNS.length];
  player.rotationY = s.yaw;
  return [s.at[0], 1.6, s.at[2]];
}
export function onJoin(room, player, now = Date.now()) {
  const p = room.puzzle;
  if (!p.started && room.players.size >= info.minPlayers) { p.started = true; room.startedAt = now; }
  p.stand = null; // one more person, maybe one more gap
}
export function onLeave(room, id) {
  const p = room.puzzle;
  putBack(p, id);
  p.stand = null;
  for (const k of Object.keys(p.holds)) if (p.holds[k] === id) delete p.holds[k];
  checkPulls(room, 0);
}
// Whatever someone carries goes back to where it lives (a tile remembers how it was turned)
function putBack(p, id) {
  const h = p.hands[id];
  if (!h) return false;
  if (h.tile !== undefined) p.turns[h.tile] = h.turn;
  delete p.hands[id];
  return true;
}

// ----- The star floor -----
export const standing = (phase) => phase === 'floor1' || phase === 'floor2';
export function gapsNow(room) { return gapsFor(room.puzzle.round, room.players.size); }
function checkStand(room, now) {
  const p = room.puzzle;
  if (!standing(p.phase)) return null;
  const on = new Set([...room.players.values()].filter((pl) => pl.position && pl.position[1] < 2.6).map((pl) => cellOf(pl.position)));
  const all = gapsNow(room).every((g) => on.has(g));
  if (!all) { if (p.stand === null) return null; p.stand = null; return 'broken'; }
  if (p.stand === null) { p.stand = now; return 'still'; }
  if (now - p.stand < STAND_MS) return null;
  p.stand = null;
  if (p.phase === 'floor1') { p.phase = 'rooms'; p.round = 1; return 'opened'; }
  if (p.round === 1) { p.round = 2; return 'turned'; }
  p.phase = 'wheels';
  return 'loose';
}

// ----- The broken panel -----
export function panelFits(panel) {
  return panel.every((q, i) => {
    if (!q) return false;
    const r = Math.floor(i / 3), c = i % 3, e = (s) => edgeOf(q[0], q[1], s);
    const above = r ? panel[i - 3] : null, left = c ? panel[i - 1] : null;
    if (r ? !above || edgeOf(above[0], above[1], 2) !== e(0) : FRAME.n[c] !== e(0)) return false;
    if (c ? !left || edgeOf(left[0], left[1], 1) !== e(3) : FRAME.w[r] !== e(3)) return false;
    return (r < 2 || FRAME.s[c] === e(2)) && (c < 2 || FRAME.e[r] === e(1));
  });
}
export const tileLoose = (p, t) => !p.panel.some((q) => q?.[0] === t) && !Object.values(p.hands).some((h) => h.tile === t);

// ----- The long argument -----
export const pieceLoose = (p, id) => !p.board.includes(id) && !Object.values(p.hands).some((h) => h.piece === id);
export function quarrels(board) { // pairs of squares where one bothers the other
  const out = [];
  board.forEach((id, i) => { if (id) for (const j of bothers(PIECE[id].kind, i, (k) => Boolean(board[k]))) if (board[j]) out.push([i, j]); });
  return out;
}

// ----- The flower roof -----
function checkPulls(room, now) { // both ropes of a pair pulled? (if there's only one person left, one rope will do)
  const p = room.puzzle, need = Math.min(2, Math.max(1, room.players.size));
  for (const q of [0, 1, 2, 3]) {
    const n = [q, q + 4].filter((r) => p.holds[`rope${r}`]).length;
    if (n >= need && !p.petals[q]) p.pulls[q] ??= now; else delete p.pulls[q];
  }
}
function runPulls(room, now) {
  const p = room.puzzle;
  if (p.phase !== 'roof') return null;
  let what = null;
  for (const q of Object.keys(p.pulls).map(Number)) {
    if (now - p.pulls[q] < PULL_MS) continue;
    delete p.pulls[q];
    for (const r of [q, q + 4]) delete p.holds[`rope${r}`];
    if (!pairFree(p.petals, q)) { p.roofJam = now + ROOF_JAM_MS; slip(p, 'stuck petal'); p.holds = {}; p.pulls = {}; return { creak: q }; }
    p.petals[q] = true;
    what = { petal: q };
    if (p.petals.every(Boolean)) { p.phase = 'open'; p.won = true; p.openedAt = now; room.escapedAt = now; p.hands = {}; p.holds = {}; p.pulls = {}; return { petal: q, won: true }; }
  }
  return what;
}

// ---------- Actions ----------
export function act(room, id, action, payload = {}, now = Date.now()) {
  const p = room.puzzle;
  if (p.won && action !== 'hint') return fail('finished');
  const stand = checkStand(room, now), roof = runPulls(room, now);
  const res = p.won ? fail('finished') : doAct(room, id, action, payload ?? {}, now);
  if (stand) { res.stand = stand; res.changed = true; }
  if (roof) { res.roof = roof; res.changed = true; }
  if (p.phase === 'rooms' && doneCount(p) === CHAMBER_IDS.length) { p.phase = 'floor2'; p.round = 1; p.stand = null; res.phase = 'floor2'; }
  return res;
}

function doAct(room, id, action, payload, now) {
  const p = room.puzzle;
  const me = room.players.get(id);
  if (!me) return fail('unknown-player');
  const pos = me.position, hand = p.hands[id];
  const finish = (k, extra) => { p.done[k] = true; return { ok: true, chamber: k, ...extra }; };
  const open = (k) => (p.done[k] ? fail('already-done') : chamberOpen(p, k) ? null : fail('not-yet'));
  switch (action) {
    case 'tick': return fail('tick'); // (act() has looked at the floor and the ropes already; that's what goes out)

    case 'put-back': return putBack(p, id) ? { ok: true } : fail('empty-handed');

    // ----- The three rings -----
    case 'crank': {
      const i = whole(payload.ring, RINGS.length), d = payload.dir === -1 ? -1 : payload.dir === 1 ? 1 : 0;
      if (i < 0 || !d) return fail('bad');
      if (open('rings')) return open('rings');
      if (!near(pos, CRANKS[i])) return fail('too-far');
      p.rings[i] = (p.rings[i] + d + RING_STEPS) % RING_STEPS;
      return starsCovered(p.rings).every(Boolean) ? finish('rings') : { ok: true, ring: i };
    }

    // ----- The broken panel -----
    case 'take-tile': {
      const t = whole(payload.tile, TILES.length);
      if (t < 0) return fail('bad');
      if (p.done.tiles) return fail('already-done');
      if (p.phase !== 'rooms') return fail('not-yet');
      if (hand) return fail('hands-full');
      const place = p.panel.findIndex((q) => q?.[0] === t);
      if (place < 0 && !tileLoose(p, t)) return fail('someone-else');
      if (!near(pos, place < 0 ? TILE_HOMES[t] : panelAt(place))) return fail('too-far');
      p.hands[id] = { tile: t, turn: place < 0 ? p.turns[t] : p.panel[place][1] };
      if (place >= 0) p.panel[place] = null;
      return { ok: true, tile: t };
    }
    case 'turn-tile': { // the one in hand, or one in the panel
      if (hand?.tile !== undefined) { hand.turn = (hand.turn + 1) % 4; return { ok: true, turned: true }; }
      const i = whole(payload.place, 9);
      if (i < 0 || !p.panel[i]) return fail('empty-handed');
      if (open('tiles')) return open('tiles');
      if (!near(pos, panelAt(i))) return fail('too-far');
      p.panel[i][1] = (p.panel[i][1] + 1) % 4;
      return panelFits(p.panel) ? finish('tiles') : { ok: true, turned: true };
    }
    case 'set-tile': {
      const i = whole(payload.place, 9);
      if (i < 0) return fail('bad');
      if (open('tiles')) return open('tiles');
      if (hand?.tile === undefined) return fail('need-tile');
      if (p.panel[i]) return fail('taken');
      if (!near(pos, panelAt(i))) return fail('too-far');
      p.panel[i] = [hand.tile, hand.turn];
      delete p.hands[id];
      if (panelFits(p.panel)) return finish('tiles');
      return { ok: true, set: i, full: p.panel.every(Boolean) };
    }

    // ----- The long argument -----
    case 'take-piece': {
      const piece = typeof payload.piece === 'string' && Object.hasOwn(PIECE, payload.piece) ? payload.piece : null;
      if (!piece) return fail('bad');
      if (open('peace')) return open('peace');
      if (hand) return fail('hands-full');
      const sq = p.board.indexOf(piece);
      if (sq < 0 && !pieceLoose(p, piece)) return fail('someone-else');
      if (!near(pos, sq < 0 ? pieceHome(PIECES.indexOf(PIECE[piece])) : squareAt(sq))) return fail('too-far');
      if (sq >= 0) p.board[sq] = null;
      p.hands[id] = { piece };
      return { ok: true, piece };
    }
    case 'set-piece': {
      const i = whole(payload.square, 25);
      if (i < 0) return fail('bad');
      if (open('peace')) return open('peace');
      if (!hand?.piece) return fail('need-piece');
      if (!CUSHIONS.includes(i)) return fail('no-cushion');
      if (p.board[i]) return fail('taken');
      if (!near(pos, squareAt(i))) return fail('too-far');
      p.board[i] = hand.piece;
      delete p.hands[id];
      const seated = p.board.filter(Boolean).length === PIECES.length;
      if (seated && !quarrels(p.board).length) return finish('peace');
      return { ok: true, set: i, arguing: seated };
    }

    // ----- The brass scribe -----
    case 'draw': {
      if (open('scribe')) return open('scribe');
      if (!near(pos, SCRIBE)) return fail('too-far');
      if (p.scribe && now < p.scribe.at + SCRIBE_MS) return fail('drawing', { left: Math.ceil((p.scribe.at + SCRIBE_MS - now) / 1000) });
      const strokes = Array.isArray(payload.strokes) ? [...new Set(payload.strokes)].filter((k) => whole(k, STROKES.length) >= 0).sort((a, b) => a - b) : [];
      if (!strokes.length) return fail('no-pegs');
      p.scribe = { strokes, at: now };
      return strokes.join() === ROSETTE.join() ? finish('scribe', { drew: true }) : { ok: true, drew: true };
    }

    // ----- Two shadows -----
    case 'brick': {
      const i = whole(payload.stack, 25), up = payload.up !== false;
      if (i < 0) return fail('bad');
      if (open('shadows')) return open('shadows');
      if (!near(pos, brickAt(i))) return fail('too-far');
      const used = p.stacks.reduce((a, b) => a + b, 0);
      if (up && used >= BRICKS) return fail('no-bricks');
      if (up && p.stacks[i] >= PLINTH.n - 1) return fail('too-high');
      if (!up && !p.stacks[i]) return fail('no-brick-there');
      p.stacks[i] += up ? 1 : -1;
      const s = shadowsOf(p.stacks);
      if (s.north.join() === NORTH_SHADOW.join() && s.east.join() === EAST_SHADOW.join()) return finish('shadows');
      return { ok: true, brick: i, up };
    }

    // ----- The six threads -----
    case 'take-lamp': {
      const k = SIGNS.findIndex(([s]) => s === payload.lamp);
      if (k < 0) return fail('bad');
      if (open('thread')) return open('thread');
      if (hand) return fail('hands-full');
      const hook = p.hooks.indexOf(payload.lamp);
      if (hook < 0 && Object.values(p.hands).some((h) => h.lamp === payload.lamp)) return fail('someone-else');
      if (!near(pos, hook < 0 ? lampHome(k) : hookAt(hook))) return fail('too-far');
      if (hook >= 0) p.hooks[hook] = null;
      p.hands[id] = { lamp: payload.lamp };
      return { ok: true, lamp: payload.lamp };
    }
    case 'hang-lamp': {
      const i = whole(payload.hook, 6);
      if (i < 0) return fail('bad');
      if (open('thread')) return open('thread');
      if (!hand?.lamp) return fail('need-lamp');
      if (p.hooks[i]) return fail('taken');
      if (!near(pos, hookAt(i))) return fail('too-far');
      p.hooks[i] = hand.lamp;
      delete p.hands[id];
      if (!p.hooks.every(Boolean)) return { ok: true, hook: i };
      if (p.hooks.join() === THREAD_ANSWER.join()) return finish('thread');
      p.hooks = Array(6).fill(null);
      slip(p, 'lamps blown out');
      return { ok: true, hook: i, out: true };
    }

    // ----- The year wheels -----
    case 'years': {
      if (open('years')) return open('years');
      if (!near(pos, YEAR_WHEELS, 4)) return fail('too-far');
      if (now < p.yearJam) return fail('jammed', { left: Math.ceil((p.yearJam - now) / 1000) });
      const set = {};
      for (const { id: k } of YEAR_DIALS) { const v = payload.dials?.[k], color = whole(v?.color, 5), animal = whole(v?.animal, 12); if (color < 0 || animal < 0) return fail('bad'); set[k] = { color, animal }; }
      p.years = set;
      if (YEAR_DIALS.every(({ id: k }) => set[k].color === YEARS_ANSWER[k].color && set[k].animal === YEARS_ANSWER[k].animal)) return finish('years');
      p.yearJam = now + JAM_MS;
      slip(p, 'wrong year');
      return fail('years-wrong', { changed: true, left: JAM_MS / 1000 });
    }

    // ----- The turning floors -----
    case 'wheel': {
      const k = DISC_IDS.includes(payload.floor) ? payload.floor : null;
      if (!k) return fail('bad');
      if (p.phase !== 'wheels') return fail(lightDone(p) ? 'already-done' : 'wheels-stuck');
      if (!near(pos, WHEELS[k])) return fail('too-far');
      p.discs[k] = (p.discs[k] + 1) % 4;
      if (DRAGS[k]) p.discs[DRAGS[k]] = (p.discs[DRAGS[k]] + 1) % 4;
      if (lineCheck(p.discs).ok) { p.phase = 'wake'; return { ok: true, wheel: k, light: true }; }
      return { ok: true, wheel: k, dragged: DRAGS[k] ?? null };
    }

    // ----- The last room and the roof -----
    case 'wake': {
      if (p.phase !== 'wake') return fail('not-yet');
      if (!near(pos, LINUS_BED)) return fail('too-far');
      p.phase = 'roof';
      return { ok: true, awake: true };
    }
    case 'hold-start': {
      const r = HOLD_TARGETS.indexOf(payload.target);
      if (r < 0) return fail('bad');
      if (p.phase !== 'roof') return fail('ropes-tied');
      if (p.petals[pairOf(r)]) return fail('petal-open');
      if (now < p.roofJam) return fail('jammed', { left: Math.ceil((p.roofJam - now) / 1000) });
      if (!near(pos, ROPES[r])) return fail('too-far');
      if (p.holds[payload.target] && p.holds[payload.target] !== id) return fail('someone-else');
      for (const k of Object.keys(p.holds)) if (p.holds[k] === id) delete p.holds[k];
      p.holds[payload.target] = id;
      checkPulls(room, now);
      return { ok: true, held: payload.target };
    }
    case 'hold-end': {
      const mine = Object.keys(p.holds).filter((k) => p.holds[k] === id);
      if (!mine.length) return fail('not-holding');
      for (const k of mine) delete p.holds[k];
      checkPulls(room, now);
      return { ok: true };
    }

    // ----- Reading, and the goat -----
    case 'read': {
      const k = typeof payload.note === 'string' && Object.hasOwn(NOTES, payload.note) ? payload.note : null;
      if (!k) return fail('bad');
      if (!near(pos, NOTES[k].at)) return fail('too-far');
      if (p.read[k]) return { ok: true, note: k };
      p.read[k] = true;
      return { ok: true, note: k, fresh: true };
    }
    case 'goat': {
      if (roomAt(pos ?? [0, 0, 0]) !== 'se') return fail('too-far');
      p.goat++;
      return { ok: true, goat: p.goat };
    }

    case 'hint': {
      const k = payload.puzzle;
      if (!availableHints(p).includes(k)) return fail('no-hint');
      const used = p.hints[k] ?? 0;
      if (used >= 3) return { ok: true, level: 3 };
      p.hints[k] = used + 1;
      p.hintCount++;
      return { ok: true, level: used + 1 };
    }
    default: return fail('unknown-action');
  }
}

export function availableHints(p) {
  if (p.phase === 'rooms') return CHAMBER_IDS.filter((k) => !p.done[k] && chamberOpen(p, k));
  return HINTS.some((h) => h.id === p.phase) ? [p.phase] : [];
}

// Jump ahead (tests and ?debug=1): 'rooms' opens the house; a chamber's id finishes it; 'floor2',
// 'wheels', 'wake', 'roof' and 'last' (one pair of petals to go) go to those parts
export function skipTo(room, stage, now = Date.now()) {
  const p = room.puzzle;
  p.started = true;
  room.startedAt ??= now;
  p.stand = null;
  if (p.phase === 'floor1') { p.phase = 'rooms'; p.round = 1; }
  const finish = (k) => {
    p.done[k] = true;
    if (k === 'rings') p.rings = [...RINGS_SOLVED];
    if (k === 'tiles') { p.panel = TILES_ANSWER.map((q) => [...q]); for (const id of Object.keys(p.hands)) if (p.hands[id].tile !== undefined) delete p.hands[id]; }
    if (k === 'peace') { const left = PIECES.map((x) => x.id); p.board = Array(25).fill(null); for (const [i, kind] of Object.entries(PEACE)) p.board[i] = left.splice(left.findIndex((x) => PIECE[x].kind === kind), 1)[0]; for (const id of Object.keys(p.hands)) if (p.hands[id].piece) delete p.hands[id]; }
    if (k === 'scribe') p.scribe = { strokes: [...ROSETTE], at: now - SCRIBE_MS };
    if (k === 'shadows') p.stacks = [...SHADOWS_ANSWER];
    if (k === 'thread') { p.hooks = [...THREAD_ANSWER]; for (const id of Object.keys(p.hands)) if (p.hands[id].lamp) delete p.hands[id]; }
    if (k === 'years') p.years = JSON.parse(JSON.stringify(YEARS_ANSWER));
  };
  if (stage === 'rooms') return;
  if (CHAMBER_IDS.includes(stage)) { finish(stage); if (doneCount(p) === CHAMBER_IDS.length && p.phase === 'rooms') { p.phase = 'floor2'; p.round = 1; } return; }
  for (const k of CHAMBER_IDS) finish(k);
  if (stage === 'floor2') { p.phase = 'floor2'; p.round = 1; return; }
  p.round = 2;
  if (stage === 'wheels') { p.phase = 'wheels'; return; }
  p.discs = Object.fromEntries(DISC_IDS.map((k) => [k, 0]));
  p.phase = stage === 'wake' ? 'wake' : 'roof';
  if (stage === 'last') p.petals = [false, true, true, true];
}
