// The Vanishing Act (map 10): the rules the host runs. Pure logic, no DOM or Three.js, so every
// puzzle is unit tested (test/the-vanishing-act.test.js). The story and puzzle design are in
// design/maps/10-the-vanishing-act.md; the words and answers are in data.js.
//
// State (room.puzzle) is plain JSON, sent to every player after each change:
//   started     Mirabel starts stalling when the third volunteer arrives
//   drawer      Henri's bench drawer is open (his key to the dressing room is in it)
//   trunks      { a, b }: who is shut in each trunk (a player id or null)
//   bolt        the wings door is unbolted; dressing: the dressing room is unlocked
//   brake       the revolve's brake is off; revolve: its angle in degrees
//   compartment the cage compartment's card lock is open
//   cue         { color, until } once someone switches the cue light on (host ms)
//   jamUntil    after a wrong card, the compartment's lock is jammed until this (host ms)
//   laughUntil  after a wrong finale, the next try waits until this (host ms)
//   wrong       wrong finales so far; won, jokes: how it ended
//
// Actions are { action, payload } from a player; act() returns { ok, reason?, ... }.
import {
  TRICK_MINUTES, TRICKS, TOTAL_MINUTES, JOKES, LINES, DRAWER_CODE, BRAKE_CODE, CARD, RANKS, SUITS,
  MARK, CUE_COLOR, CUE_COLORS, CRANK_STEP, CUE_SECONDS, LAUGH_SECONDS, JAM_SECONDS, COMPARTMENT, TRUNKS, HINTS,
  inBox, roomAt,
} from './data.js';
import { INTRO } from './intro.js';

export const info = Object.freeze({
  id: 'the-vanishing-act',
  title: 'The Vanishing Act',
  look: 'deco',
  difficulty: 6.5,
  minPlayers: 3,
  maxPlayers: 6,
  minutes: TOTAL_MINUTES,
  intro: INTRO.seconds,
  blurb: 'London, 1931. The Marvelous Mirabel made you vanish from her golden cage, and now you\'re under the stage of the Aurum Theater with the back way locked. Decode what she tells you through the floor, swap places through her trunks, and reappear before she runs out of tricks.',
});

export const HOLD_TARGETS = [];

// Eye positions (feet + 1.6 m) around the mattress under the stage, facing north
const SPAWNS = [[-0.9, 2.2], [0.9, 2.2], [0, 3.0], [-1.8, 3.0], [1.8, 3.0], [0, 1.4]].map(([x, z]) => ({ at: [x, 1.6, z], yaw: 0 }));

export function createPuzzle() {
  return {
    started: false,
    drawer: false,
    trunks: { a: null, b: null },
    bolt: false,
    dressing: false,
    brake: false,
    revolve: 0,
    compartment: false,
    cue: null,
    jamUntil: 0,
    laughUntil: 0,
    wrong: 0,
    won: false,
    jokes: 0,
    hints: {},
    hintCount: 0,
  };
}

const fail = (reason, extra) => ({ ok: false, reason, ...extra });
const posOf = (player) => (player?.position ? [player.position[0], player.position[2]] : null);

// ---------- The clock: which trick Mirabel is on ----------
export function elapsedMinutes(room, now) {
  return room.startedAt ? Math.max(0, (now - room.startedAt) / 60000) : 0;
}
// 1..12 while she has tricks left, then 13+ (jokes); 0 before the show starts
export function trickNumber(room, now) {
  if (!room.startedAt) return 0;
  return Math.floor(elapsedMinutes(room, now) / TRICK_MINUTES) + 1;
}
export function trickName(room, now) {
  const n = trickNumber(room, now);
  return n >= 1 && n <= TRICKS.length ? TRICKS[n - 1] : null;
}
// How many jokes she's had to tell (one a minute after the last trick)
export function jokesTold(room, now) {
  const over = elapsedMinutes(room, now) - TOTAL_MINUTES;
  return over > 0 ? Math.floor(over) + 1 : 0;
}
export const jokeAt = (i) => JOKES[i % JOKES.length];
// The coded lines she has said so far (the notepad under the stage)
export function linesHeard(room, now) {
  const n = trickNumber(room, now);
  return n ? LINES.filter((l) => n >= l.from || (l.after && room.puzzle[l.after])) : [];
}

// Which puzzles the hints can help with right now
export function availableHints(p, room, now) {
  const heard = room ? linesHeard(room, now).length : LINES.length;
  const open = {
    code: !p.drawer,
    trunk: !p.bolt,
    picture: !p.brake,
    deck: !p.compartment && heard >= 2,
    revolve: (!p.brake || p.revolve !== MARK) && heard >= 3,
    finale: !p.won,
  };
  return HINTS.filter((h) => open[h.id]).map((h) => h.id);
}

// ---------- Joining and leaving ----------
export function spawn(room, player) {
  const others = [...room.players.values()].filter((o) => o.id !== player.id).length;
  const s = SPAWNS[others % SPAWNS.length];
  player.rotationY = s.yaw;
  return [...s.at];
}

// The show goes on (and the clock starts) once the third volunteer is under the stage
export function onJoin(room, player, now = Date.now()) {
  const p = room.puzzle;
  if (!p.started && room.players.size >= info.minPlayers) {
    p.started = true;
    room.startedAt = now;
  }
}

// Someone who leaves while shut in a trunk is let out
export function onLeave(room, id) {
  const p = room.puzzle;
  for (const t of Object.keys(p.trunks)) if (p.trunks[t] === id) p.trunks[t] = null;
}

const trunkOf = (p, id) => Object.keys(p.trunks).find((t) => p.trunks[t] === id) ?? null;

// Everyone who is playing, standing in the compartment?
export function everyoneIn(room) {
  const out = [];
  for (const pl of room.players.values()) {
    const at = posOf(pl);
    if (!at || !inBox(COMPARTMENT, at)) out.push(pl.id);
  }
  return out;
}

// ---------- Actions ----------
export function act(room, id, action, payload = {}, now = Date.now()) {
  const p = room.puzzle;
  if (p.won && action !== 'hint') return fail('finished');
  const me = room.players.get(id);
  switch (action) {
    // ----- Henri's bench drawer (line 1) -----
    case 'drawer': {
      if (p.drawer) return { ok: true };
      if (String(payload.code) !== DRAWER_CODE) return fail('wrong-code');
      p.drawer = true;
      return { ok: true, fresh: true };
    }

    // ----- The substitution trunks -----
    case 'trunk-in': {
      const t = String(payload.trunk);
      if (!TRUNKS[t]) return fail('bad-trunk');
      if (trunkOf(p, id)) return fail('already-in');
      if (p.trunks[t]) return fail('occupied');
      p.trunks[t] = id;
      return { ok: true, trunk: t };
    }
    case 'trunk-out': {
      const t = trunkOf(p, id);
      if (!t) return fail('not-in');
      p.trunks[t] = null;
      return { ok: true, trunk: t };
    }
    // Three raps on a lid: whoever is in each trunk comes out of the other one
    case 'rap': {
      const t = String(payload.trunk);
      if (!TRUNKS[t]) return fail('bad-trunk');
      if (trunkOf(p, id)) return fail('from-inside');
      if (!p.trunks.a && !p.trunks.b) return fail('empty');
      [p.trunks.a, p.trunks.b] = [p.trunks.b, p.trunks.a];
      return { ok: true, trunks: { ...p.trunks } };
    }

    // ----- The wings door: the bolt is on the wings side -----
    case 'bolt': {
      if (p.bolt) return { ok: true };
      const at = posOf(me);
      if (at && roomAt(at) !== 'wings') return fail('wrong-side');
      p.bolt = true;
      return { ok: true, fresh: true };
    }

    // ----- The dressing room (Henri's key) -----
    case 'dressing': {
      if (p.dressing) return { ok: true };
      if (!p.drawer) return fail('no-key');
      p.dressing = true;
      return { ok: true, fresh: true };
    }

    // ----- The revolve -----
    case 'brake': {
      if (p.brake) return { ok: true };
      if (String(payload.code) !== BRAKE_CODE) return fail('wrong-code');
      p.brake = true;
      return { ok: true, fresh: true };
    }
    case 'crank': {
      if (!p.brake) return fail('brake-on');
      const dir = Number(payload.dir) < 0 ? -1 : 1;
      p.revolve = (p.revolve + dir * CRANK_STEP + 360) % 360;
      return { ok: true, revolve: p.revolve };
    }

    // ----- The compartment's card lock (line 2 + the stacked deck) -----
    case 'card': {
      if (p.compartment) return { ok: true };
      const rank = String(payload.rank), suit = String(payload.suit);
      if (!RANKS.includes(rank) || !SUITS.includes(suit)) return fail('incomplete');
      if (now < p.jamUntil) return fail('jammed', { left: p.jamUntil - now });
      if (rank !== CARD.rank || suit !== CARD.suit) {
        p.jamUntil = now + JAM_SECONDS * 1000;
        return fail('wrong-card', { changed: true, left: JAM_SECONDS * 1000 });
      }
      p.compartment = true;
      return { ok: true, fresh: true };
    }

    // ----- Henri's cue light (prompt corner) -----
    case 'cue': {
      const color = String(payload.color);
      if (!CUE_COLORS.includes(color)) return fail('bad-color');
      if (now < p.laughUntil) return fail('laughing', { left: p.laughUntil - now });
      p.cue = { color, until: now + CUE_SECONDS * 1000 };
      return { ok: true, color };
    }

    // ----- Ta-da: the cord inside the compartment -----
    case 'cord': {
      if (!p.compartment) return fail('locked');
      if (now < p.laughUntil) return fail('laughing', { left: p.laughUntil - now });
      const out = everyoneIn(room);
      if (out.length) return fail('not-everyone', { out: out.length });
      if (!p.cue || now > p.cue.until) return fail('no-cue');
      const laugh = (how) => {
        p.wrong++;
        p.cue = null;
        p.laughUntil = now + LAUGH_SECONDS * 1000;
        return fail(how, { changed: true, left: LAUGH_SECONDS * 1000 });
      };
      if (p.revolve !== MARK) return laugh('wrong-mark');
      if (p.cue.color !== CUE_COLOR) return laugh('wrong-light');
      p.won = true;
      p.jokes = jokesTold(room, now);
      room.escapedAt = now;
      return { ok: true, won: true };
    }

    case 'hint': {
      const puzzle = String(payload.puzzle);
      if (!availableHints(p, room, now).includes(puzzle) && !(p.hints[puzzle] > 0)) return fail('no-hint');
      const level = Math.min(3, (p.hints[puzzle] ?? 0) + 1);
      if (level === p.hints[puzzle]) return { ok: true, puzzle, level };
      p.hints[puzzle] = level;
      p.hintCount++;
      return { ok: true, puzzle, level };
    }

    default:
      return fail('unknown-action');
  }
}

// ---------- Testing aid: jump to a later point with everything before it done ----------
// stage: 'backstage' (drawer open, wings unbolted, dressing room open, all three lines heard),
// 'set' (also the brake off, the compartment open)
export function skipTo(room, stage, now = Date.now()) {
  const p = room.puzzle;
  p.started = true;
  const atLeast = now - (LINES[LINES.length - 1].from - 1) * TRICK_MINUTES * 60000 - 1000;
  room.startedAt = Math.min(room.startedAt ?? now, atLeast);
  p.drawer = p.bolt = p.dressing = true;
  if (stage === 'backstage') return;
  p.brake = p.compartment = true;
}
