// Dead Heat (map 9): the rules the host runs. Pure logic, no DOM or Three.js, so every puzzle is
// unit tested (test/dead-heat.test.js). The story and the puzzle design are in
// design/maps/09-dead-heat.md; the words and answers are in data.js.
//
// State (room.puzzle) is plain JSON, sent to every player after each change:
//   started     the ice starts melting when the second detective arrives
//   order       player ids in the order they joined: the statements are dealt from it
//   brushes     who has taken a brush from the powder kit
//   dusted      surfaces dusted in Room 104; matched: surface -> whose print it was named as
//   jacket, film, darkroom, developed, box   what's been found or opened
//   reloadUntil after a spoiled roll, the spare is being loaded until this (host ms)
//   seen        documents anyone has read (the shared casebook)
//   tornUntil   after a wrong report, Ruiz won't read another until this (host ms)
//   wrong       wrong reports so far; report: the right one, once typed
//
// Actions are { action, payload } from a player; act() returns { ok, reason?, ... }.
import {
  SUSPECTS, WEAPONS, TIMES, ANSWER, TORN_UP_SECONDS, ICE_MINUTES, SURFACES, SURFACE_IDS, PRINT_CARDS, DEVELOP,
  RELOAD_SECONDS, MATCH_RETRY_SECONDS, SAFE_BOX, SAFE_BOXES, DOCS, HINTS, deal,
} from './data.js';
import { INTRO } from './intro.js';

export const info = Object.freeze({
  id: 'dead-heat',
  title: 'Dead Heat',
  look: 'noir',
  difficulty: 6,
  minPlayers: 2,
  maxPlayers: 4,
  minutes: ICE_MINUTES,
  intro: INTRO.seconds,
  blurb: 'The hottest night of 1951, and a gossip columnist knocked out cold in Room 104. Every detective holds different statements: talk it through, dust for prints, develop his film, and type up who, with what and when.',
});

export const HOLD_TARGETS = [];

// Eye positions (feet + 1.6 m) in the lobby, all facing north up the corridor
const SPAWNS = [[-1.2, 11.5], [1.2, 11.5], [-2.6, 12.6], [2.6, 12.6]].map(([x, z]) => ({ at: [x, 1.6, z], yaw: 0 }));

export function createPuzzle() {
  return {
    started: false,
    order: [],
    brushes: [],
    dusted: {},
    matched: {},
    jacket: false,
    film: false,
    darkroom: false,
    developed: false,
    reloadUntil: 0,
    box: false,
    seen: ['ruiz'],
    tornUntil: 0,
    wrong: 0,
    matchUntil: 0,
    matchWrong: 0,
    report: null,
    won: false,
    hints: {},
    hintCount: 0,
  };
}

const fail = (reason, extra) => ({ ok: false, reason, ...extra });
const see = (p, doc) => { if (!p.seen.includes(doc)) p.seen.push(doc); };

// Who holds which statement right now
export const dealt = (p) => deal(p.order);
export const statementsOf = (p, id) => dealt(p)[id] ?? [];

// Whether a document can be read yet (things locked away can't)
export function canRead(p, doc) {
  const d = DOCS[doc];
  if (!d) return false;
  return !d.needs || Boolean(p[d.needs]);
}

// Minutes of ice left (null before the clock starts)
export function iceLeft(room, now) {
  if (!room.startedAt) return null;
  return Math.max(0, ICE_MINUTES - (now - room.startedAt) / 60000);
}

// Which puzzles the hunches can help with right now
export function availableHints(p) {
  const open = {
    prints: Object.keys(SURFACES).some((s) => SURFACES[s].print && !p.matched[s]) || !p.dusted.lamp,
    darkroom: !p.developed,
    safe: !p.box,
    ribbon: true,
    who: !p.won,
    what: !p.won,
    when: !p.won,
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

// A new detective is dealt in (the statements are dealt again); the ice starts with the second
export function onJoin(room, player, now = Date.now()) {
  const p = room.puzzle;
  if (!p.order.includes(player.id)) p.order.push(player.id);
  if (!p.started && room.players.size >= info.minPlayers) {
    p.started = true;
    room.startedAt = now;
  }
}

// A leaving detective's statements go back into the deal; their brush goes back in the kit
export function onLeave(room, id) {
  const p = room.puzzle;
  p.order = p.order.filter((x) => x !== id && room.players.has(x));
  p.brushes = p.brushes.filter((x) => x !== id);
}

// ---------- Actions ----------
export function act(room, id, action, payload = {}, now = Date.now()) {
  const p = room.puzzle;
  if (p.won && !['hint', 'read'].includes(action)) return fail('finished');
  switch (action) {
    case 'read': {
      const doc = String(payload.doc);
      if (!DOCS[doc]) return fail('no-such-doc');
      if (!canRead(p, doc)) return fail('locked');
      const fresh = !p.seen.includes(doc);
      see(p, doc);
      return { ok: true, doc, fresh };
    }

    // ----- Prints -----
    case 'brush': {
      if (p.brushes.includes(id)) return fail('have-brush');
      p.brushes.push(id);
      return { ok: true };
    }
    case 'dust': {
      const surface = String(payload.surface);
      if (!SURFACES[surface]) return fail('bad-surface');
      if (!p.brushes.includes(id)) return fail('no-brush');
      const fresh = !p.dusted[surface];
      p.dusted[surface] = true;
      return { ok: true, surface, fresh };
    }
    case 'match': {
      const surface = String(payload.surface), who = String(payload.who);
      const s = SURFACES[surface];
      if (!s || !s.print) return fail('bad-surface');
      if (!p.dusted[surface]) return fail('not-dusted');
      if (!PRINT_CARDS[who]) return fail('bad-card');
      if (p.matched[surface]) return { ok: true, surface, who: p.matched[surface] };
      if (now < p.matchUntil) return fail('match-wait', { left: p.matchUntil - now });
      if (who !== s.print) {
        p.matchWrong++;
        p.matchUntil = now + MATCH_RETRY_SECONDS * 1000;
        return fail('no-match', { changed: true, left: MATCH_RETRY_SECONDS * 1000 });
      }
      p.matched[surface] = who;
      return { ok: true, surface, who, fresh: true };
    }

    // ----- Room 104 -----
    case 'jacket': {
      const fresh = !p.jacket;
      p.jacket = true;
      see(p, 'jacket');
      return { ok: true, fresh };
    }
    case 'film': {
      const fresh = !p.film;
      p.film = true;
      see(p, 'camera');
      return { ok: true, fresh };
    }

    // ----- The darkroom -----
    case 'unlock': {
      if (p.darkroom) return fail('already-open');
      if (!p.jacket) return fail('no-key');
      p.darkroom = true;
      return { ok: true };
    }
    case 'develop': {
      if (!p.darkroom) return fail('locked');
      if (p.developed) return fail('already-developed');
      if (!p.film) return fail('no-film');
      if (now < p.reloadUntil) return fail('reloading', { left: p.reloadUntil - now });
      const dev = Number(payload.dev), stop = Number(payload.stop), fix = Number(payload.fix);
      if (![dev, stop, fix].every((v) => Number.isFinite(v) && v > 0)) return fail('bad-times');
      const spoil = (how) => { p.reloadUntil = now + RELOAD_SECONDS * 1000; return fail(how, { changed: true, left: RELOAD_SECONDS * 1000 }); };
      if (dev > DEVELOP.dev) return spoil('over');
      if (dev < DEVELOP.dev) return spoil('under');
      if (fix < DEVELOP.fix) return spoil('milky');
      p.developed = true;
      see(p, 'photos');
      return { ok: true };
    }

    // ----- The hotel safe -----
    case 'box': {
      const n = Number(payload.box);
      if (!Number.isInteger(n) || n < 1 || n > SAFE_BOXES) return fail('bad-box');
      if (p.box && n === SAFE_BOX) return { ok: true, box: n };
      if (!p.jacket) return fail('no-ticket');
      if (n !== SAFE_BOX) return fail('wrong-box');
      p.box = true;
      see(p, 'ledger');
      return { ok: true, box: n, fresh: true };
    }

    // ----- The report -----
    case 'report': {
      if (now < p.tornUntil) return fail('torn-up', { left: p.tornUntil - now });
      const suspect = String(payload.suspect), weapon = String(payload.weapon), time = String(payload.time);
      if (!SUSPECTS.some((s) => s.id === suspect) || !WEAPONS.some((w) => w.id === weapon) || !TIMES.includes(time)) return fail('incomplete');
      if (suspect !== ANSWER.suspect || weapon !== ANSWER.weapon || time !== ANSWER.time) {
        p.wrong++;
        p.tornUntil = now + TORN_UP_SECONDS * 1000;
        return fail('wrong-report', { changed: true, left: TORN_UP_SECONDS * 1000 });
      }
      p.report = { suspect, weapon, time };
      p.won = true;
      room.escapedAt = now;
      return { ok: true, won: true };
    }

    case 'hint': {
      const puzzle = String(payload.puzzle);
      if (!availableHints(p).includes(puzzle) && !(p.hints[puzzle] > 0)) return fail('no-hint');
      const level = Math.min(3, (p.hints[puzzle] ?? 0) + 1);
      if (level === p.hints[puzzle]) return { ok: true, puzzle, level }; // nothing more: the answer again
      p.hints[puzzle] = level;
      p.hintCount++;
      return { ok: true, puzzle, level };
    }

    default:
      return fail('unknown-action');
  }
}

// ---------- Testing aid: jump to a later point with everything before it done ----------
// stage: 'found' (the jacket and the film found, the darkroom open), 'evidence' (every print
// matched, the film developed, the safe open)
export function skipTo(room, stage, now = Date.now()) {
  const p = room.puzzle;
  if (!p.started) { p.started = true; room.startedAt = now; }
  p.jacket = p.film = p.darkroom = true;
  for (const d of ['jacket', 'camera']) see(p, d);
  if (stage === 'found') return;
  for (const id of room.players.keys()) if (!p.brushes.includes(id)) p.brushes.push(id);
  for (const s of SURFACE_IDS) { p.dusted[s] = true; if (SURFACES[s].print) p.matched[s] = SURFACES[s].print; }
  p.developed = p.box = true;
  for (const d of ['photos', 'ledger']) see(p, d);
}
