// Paper Moon (map 4): the rules the host runs. Pure logic, no DOM or Three.js, so every puzzle is
// unit tested (test/paper-moon.test.js). The story and the puzzle design are in
// design/maps/04-paper-moon.md; the words and answers are in data.js.
//
// It's the first map made to be played alone: nothing needs two people at once and nothing is
// split between rooms. State (room.puzzle) is plain JSON, sent to every player after each change:
//   act        1 (the Meadow) → 2 (the gate is open: the Village) → 3 (the tower is open: the Hilltop)
//   started    the clock starts with the first player
//   items[id]  where each carryable thing is: a place name, 'p:<playerId>' when someone carries
//              it, or null while it's hidden (or used up)
//   ...one field per puzzle (see createPuzzle)
//
// Actions are { action, payload } from a player; act() returns { ok, reason?, ... }.
import {
  BASKET_CODE, FLAPS, STAMPS, KEYS, GATE_KEY, LETTERS, LETTER_IDS, MOONRISE, FOLDS, FOLD_LINES, LAST_WORD,
  ITEMS, HIDDEN_ITEMS, HINT_PUZZLES,
} from './data.js';
import { INTRO } from './intro.js';

export const info = Object.freeze({
  id: 'paper-moon',
  title: 'Paper Moon',
  look: 'paper',
  difficulty: 4.5,
  minPlayers: 1,
  maxPlayers: 4,
  minutes: 35,
  intro: INTRO.seconds,
  blurb: 'Folded into a pop-up storybook. Lift the flaps, deliver the mail and fold a new moon so the story can end. Made for one player; friends welcome.',
});

// Eye positions (feet + 1.6 m) for each part of the book
const SPAWNS = {
  meadow: [[0, 1.6, 6.6], [-1.2, 1.6, 6.8], [1.2, 1.6, 6.8], [0, 1.6, 7.4]],
  village: [[0, 1.6, 0.8], [-1.2, 1.6, 0.8], [1.2, 1.6, 0.8], [0, 1.6, 1.4]],
};
export const HOLD_TARGETS = [];
export const LETTERBOXES = [1, 2, 3, 4].map((n) => `letterbox-${n}`);
// Places things can be taken from
const TAKE_FROM = new Set(['basket', 'card', 'post-bag', 'letterbox-3', 'tower', 'fold-table']);

export function createPuzzle() {
  const items = {};
  for (const [id, item] of Object.entries(ITEMS)) items[id] = HIDDEN_ITEMS.includes(id) ? null : item.home;
  return {
    act: 1,
    started: false,
    items,
    flaps: Object.fromEntries(FLAPS.map((f) => [f.id, false])), // lifted
    basket: false,
    keyShape: null, // which key the paper key was cut as
    cutKeys: [], // keys already cut out of the card (each one only once)
    stamps: [false, false, false, false], // gold stamps someone has actually looked at
    gate: false,
    post: false, // all four letters delivered
    clock: { hour: 12, minute: 0 }, // the tower clock's hands
    tower: false,
    folded: false,
    risen: false, // the moon is up
    won: false,
    hints: {},
    hintCount: 0,
  };
}

// ---------- Small helpers ----------
const holder = (id) => `p:${id}`;
export const heldBy = (puzzle, playerId) => Object.keys(puzzle.items).find((k) => puzzle.items[k] === holder(playerId)) ?? null;
export const itemAt = (puzzle, place) => Object.keys(puzzle.items).find((k) => puzzle.items[k] === place) ?? null;
export const delivered = (puzzle) => LETTER_IDS.filter((id) => puzzle.items[id] === `delivered-${LETTERS[id].house}`);
// Gold stamps found so far (letters of the last word, with their page numbers)
// (a stamp only counts once someone clicks on it, so it pays to look closely)
export const stampsFound = (p) => [...p.stamps];
// which stamps can be seen yet: under the basket lid, behind the open padlock, on the reply, in the tower
const stampOpen = (p) => [p.basket, p.gate, p.post, p.tower];
const fail = (reason, extra) => ({ ok: false, reason, ...extra });

// Which puzzles the bookworm can help with right now
export function availableHints(p) {
  const open = {
    flaps: !p.basket,
    key: p.basket && !p.gate,
    post: p.gate && !p.post,
    clock: p.post && !p.tower,
    fold: p.tower && !p.folded,
    moon: p.folded && !p.risen,
    last: p.risen && !p.won,
  };
  return HINT_PUZZLES.filter((h) => open[h.id]).map((h) => h.id);
}

// ---------- Joining and leaving ----------
export function spawn(room, player) {
  const p = room.puzzle;
  const side = p.act >= 2 ? 'village' : 'meadow';
  const n = [...room.players.values()].filter((o) => o.id !== player.id).length;
  player.side = side;
  player.rotationY = 0; // facing north, into the book
  const spots = SPAWNS[side];
  return [...spots[n % spots.length]];
}

// The clock starts with the first reader
export function onJoin(room, player, now = Date.now()) {
  const p = room.puzzle;
  if (!p.started) {
    p.started = true;
    room.startedAt = now;
  }
}

// Whatever a leaving player carried goes back where it came from
export function onLeave(room, id) {
  const p = room.puzzle;
  for (const [item, at] of Object.entries(p.items)) if (at === holder(id)) p.items[item] = ITEMS[item].home;
}

// ---------- Actions ----------
export function act(room, id, action, payload = {}, now = Date.now()) {
  const p = room.puzzle;
  if (p.won && action !== 'hint') return fail('finished');
  const carrying = heldBy(p, id);
  switch (action) {
    case 'take': {
      const item = String(payload.item);
      if (!(item in p.items)) return fail('no-such-item');
      if (carrying) return fail('hands-full', { carrying });
      if (!TAKE_FROM.has(p.items[item])) return fail('cant-take');
      p.items[item] = holder(id);
      return { ok: true, item };
    }
    case 'put-back': {
      if (!carrying) return fail('empty-hands');
      p.items[carrying] = ITEMS[carrying].home;
      return { ok: true, item: carrying };
    }
    case 'put': return put(room, id, carrying, String(payload.place), now);

    // ----- Act 1 · The Meadow -----
    case 'flap': {
      const flap = String(payload.flap);
      if (!(flap in p.flaps)) return fail('no-such-flap');
      p.flaps[flap] = !p.flaps[flap];
      return { ok: true, flap, up: p.flaps[flap] };
    }
    case 'basket': {
      if (p.basket) return fail('already-open');
      const code = String(payload.code ?? '').replace(/\D/g, '');
      if (code.length !== 3) return fail('bad-code');
      if (code !== BASKET_CODE) return fail('wrong-code');
      p.basket = true;
      p.items.scissors ??= 'basket';
      return { ok: true };
    }
    case 'cut': {
      if (carrying !== 'scissors') return fail('need-scissors');
      const n = Number(payload.key);
      if (!KEYS.some((k) => k.n === n)) return fail('bad-key');
      if (p.gate) return fail('already-open');
      if (p.cutKeys.includes(n)) return fail('already-cut', { key: n });
      // one paper key at a time: try the one you've cut first
      if (p.items['paper-key']) return fail('key-out', { key: p.keyShape });
      // The scissors are laid by the card and you hold the new key
      p.items.scissors = 'card';
      p.cutKeys.push(n);
      p.items['paper-key'] = holder(id);
      p.keyShape = n;
      return { ok: true, key: n };
    }

    // ----- Act 2 · The Village -----
    case 'clock': {
      if (p.tower) return fail('already-open');
      if (!p.post) return fail('clock-stuck');
      const hour = Number(payload.hour), minute = Number(payload.minute);
      if (!Number.isInteger(hour) || hour < 1 || hour > 12 || !Number.isInteger(minute) || minute < 0 || minute > 55 || minute % 5) return fail('bad-time');
      p.clock = { hour, minute };
      if (hour !== MOONRISE.hour || minute !== MOONRISE.minute) return fail('wrong-time', { hour, minute });
      p.tower = true;
      p.act = 3;
      p.items['moon-paper'] ??= 'tower';
      p.items.diagram ??= 'tower';
      return { ok: true };
    }

    // ----- Act 3 · The Hilltop -----
    case 'fold': {
      if (p.folded) return fail('already-folded');
      if (p.items['moon-paper'] !== 'fold-table') return fail('no-paper');
      const steps = Array.isArray(payload.steps) ? payload.steps : [];
      if (steps.length !== FOLDS.length || steps.some((s) => !s || !FOLD_LINES.includes(s.line) || !['valley', 'mountain'].includes(s.type))) return fail('bad-folds');
      if (steps.some((s, i) => s.line !== FOLDS[i].line || s.type !== FOLDS[i].type)) {
        // how far it got before going wrong, for the crumple animation
        const right = steps.findIndex((s, i) => s.line !== FOLDS[i].line || s.type !== FOLDS[i].type);
        return fail('crumpled', { right });
      }
      p.folded = true;
      p.items['moon-paper'] = null;
      p.items.moon = 'fold-table';
      return { ok: true };
    }
    case 'moonrise': {
      if (p.risen) return fail('already-risen');
      if (p.items.moon !== 'hook') return fail('empty-hook');
      p.risen = true;
      p.items.moon = 'sky';
      return { ok: true };
    }
    case 'stamp': {
      const i = Number(payload.stamp);
      if (!Number.isInteger(i) || i < 0 || i >= STAMPS.length || !stampOpen(p)[i]) return fail('no-stamp');
      const fresh = !p.stamps[i];
      p.stamps[i] = true;
      return { ok: true, stamp: i, fresh };
    }
    case 'last': {
      if (!p.risen) return fail('not-yet');
      const word = String(payload.word ?? '').toUpperCase().replace(/[^A-Z]/g, '');
      if (word !== LAST_WORD) return fail('wrong-word');
      p.won = true;
      room.escapedAt = now;
      return { ok: true, won: true };
    }

    case 'hint': {
      const puzzle = String(payload.puzzle);
      if (!availableHints(p).includes(puzzle) && !(p.hints[puzzle] > 0)) return fail('no-hint');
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

// Putting what you carry somewhere
function put(room, id, carrying, place) {
  const p = room.puzzle;
  if (!carrying) return fail('empty-hands');
  if (LETTERBOXES.includes(place)) {
    if (!p.gate) return fail('not-yet');
    if (!(carrying in LETTERS)) return fail('wrong-item');
    const n = Number(place.slice(-1));
    if (LETTERS[carrying].house !== n) return fail('wrong-address', { house: n });
    p.items[carrying] = `delivered-${n}`;
    if (delivered(p).length === LETTER_IDS.length) {
      p.post = true;
      p.items['hoot-reply'] ??= 'letterbox-3';
    }
    return { ok: true, house: n, all: p.post };
  }
  switch (place) {
    case 'gate':
      if (p.gate) return fail('already-open');
      if (carrying !== 'paper-key') return fail('wrong-item');
      if (p.keyShape !== GATE_KEY) {
        p.items['paper-key'] = null; // it won't turn, and crumples
        return fail('wrong-key', { key: p.keyShape });
      }
      p.items['paper-key'] = null; // it turns once and is used up
      p.gate = true;
      p.act = Math.max(p.act, 2);
      return { ok: true };
    case 'fold-table':
      if (carrying !== 'moon-paper') return fail('wrong-item');
      p.items['moon-paper'] = 'fold-table';
      return { ok: true };
    case 'hook':
      if (carrying !== 'moon') return fail('wrong-item');
      p.items.moon = 'hook';
      return { ok: true };
    case 'post-bag':
      if (!(carrying in LETTERS)) return fail('wrong-item');
      p.items[carrying] = 'post-bag';
      return { ok: true };
    default:
      return fail('bad-place');
  }
}

// ---------- Testing aid: jump to a later point with everything before it done ----------
// stage: 'act2' (the gate open), 'act3' (the tower open), 'moon' (the moon folded), 'end' (the moon up)
export function skipTo(room, stage, now = Date.now()) {
  const p = room.puzzle;
  if (!p.started) { p.started = true; room.startedAt = now; }
  for (const [item, at] of Object.entries(p.items)) if (at?.startsWith('p:')) p.items[item] = ITEMS[item].home;
  p.basket = true;
  p.items.scissors = 'card';
  p.keyShape = GATE_KEY;
  if (!p.cutKeys.includes(GATE_KEY)) p.cutKeys.push(GATE_KEY);
  p.items['paper-key'] = null;
  p.gate = true;
  p.act = Math.max(p.act, 2);
  if (stage === 'act2') return;
  for (const l of LETTER_IDS) p.items[l] = `delivered-${LETTERS[l].house}`;
  p.post = true;
  p.items['hoot-reply'] = 'letterbox-3';
  p.clock = { ...MOONRISE };
  p.tower = true;
  p.act = 3;
  p.items.diagram = 'tower';
  p.items['moon-paper'] = 'fold-table';
  if (stage === 'act3') return;
  p.folded = true;
  p.items['moon-paper'] = null;
  p.items.moon = 'fold-table';
  if (stage === 'moon') return;
  p.items.moon = 'sky';
  p.risen = true;
  p.stamps = [true, true, true, true];
}
