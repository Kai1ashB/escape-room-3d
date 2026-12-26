// Ink & Tide (map 6): the rules the host runs. Pure logic, no DOM or Three.js, so every puzzle
// is unit tested (test/ink-and-tide.test.js). The story and the puzzle design are in
// design/maps/06-ink-and-tide.md; the words and answers are in data.js.
//
// It needs three players: the tide starts rising when the third arrives. State (room.puzzle) is
// plain JSON, sent to every player after each change:
//   act        1 (looking: two locked doors) → 2 (the crafts) → 3 (the print)
//   doors      { carving, deck }
//   items[id]  where each carryable thing is: a place name, 'p:<playerId>' when someone carries
//              it, or null while it's hidden
//   holds      { paper, baren }: { id, since } while someone holds E on it
//   screen     the face (0 day, 1 night, 2 room) each of the six panels shows
//   inks[id]   the pigment on a block or the seal (null when clean)
//   bells      the order the bay answered the last ring (bell ids), rings: how many rings
//   damp       when the sheet was last soaked (null: dry); layers: the passes printed on it
//   ...one field per puzzle (see createPuzzle)
//
// Actions are { action, payload } from a player; act() returns { ok, reason?, ... }. A failure
// that still changes the room (a spoiled or dried sheet) says changed: true, so it's sent to all.
import {
  CRESTS, CREST_CODE, PANELS, FACES, RIGHT_FACE, SCREEN_START, RIGHT_KEY, PIGMENT_IDS, BELLS, DAMP_SECONDS, RUB_SECONDS,
  SEAL_PIGMENT, PASSES, ITEMS, HIDDEN_ITEMS, KEY_BLOCK_IDS, BLOCK_IDS, HINT_PUZZLES,
} from './data.js';
import { INTRO } from './intro.js';

export const info = Object.freeze({
  id: 'ink-and-tide',
  title: 'Ink & Tide',
  look: 'woodblock',
  difficulty: 8,
  minPlayers: 3,
  maxPlayers: 8,
  minutes: 50,
  intro: INTRO.seconds,
  blurb: 'A printmaker\'s last exam on Lantern Night. Read her prints, turn a screen you can\'t see, catch the bells across the bay and print the Eighth View before the tide turns. Takes at least three.',
});

// Everyone starts in the Print Room, facing the press (eye positions: feet + 1.6 m)
const SPAWNS = [[0, 1.6, -1.6], [-1.4, 1.6, -1.4], [1.4, 1.6, -1.4], [-2.8, 1.6, -1.2], [2.8, 1.6, -1.2], [0, 1.6, -0.8], [-1.8, 1.6, -0.6], [1.8, 1.6, -0.6]];
export const HOLD_TARGETS = ['paper', 'baren'];
// Places that hold one thing each
const SINGLE = new Set(['press', 'inking', 'mirror', 'kento', 'tub']);
// Places things can be taken from
const TAKE_FROM = new Set(['rack-1', 'rack-2', 'rack-3', 'rack-4', 'rack-cloud', 'rack-wave', 'rack-lamp', 'jar-indigo', 'box', ...SINGLE]);

export function createPuzzle() {
  const items = {};
  for (const [id, item] of Object.entries(ITEMS)) items[id] = HIDDEN_ITEMS.includes(id) ? null : item.home;
  return {
    act: 1,
    started: false,
    items,
    doors: { carving: false, deck: false },
    holds: Object.fromEntries(HOLD_TARGETS.map((t) => [t, null])),
    screen: [...SCREEN_START],
    screenDone: false,
    keyBlock: false, // the right key block has been put on the press
    inks: Object.fromEntries([...BLOCK_IDS, 'seal'].map((b) => [b, null])),
    bells: null,
    rings: 0,
    rungAt: 0,
    box: false,
    damp: null,
    layers: [],
    spoiled: 0,
    printed: false,
    won: false,
    hints: {},
    hintCount: 0,
  };
}

// ---------- Small helpers ----------
const holder = (id) => `p:${id}`;
export const heldBy = (puzzle, playerId) => Object.keys(puzzle.items).find((k) => puzzle.items[k] === holder(playerId)) ?? null;
export const itemAt = (puzzle, place) => Object.keys(puzzle.items).find((k) => puzzle.items[k] === place) ?? null;
export const isDamp = (p, now) => p.damp !== null && now - p.damp < DAMP_SECONDS * 1000;
export const screenSolved = (screen) => screen.every((f) => f === RIGHT_FACE);
const fail = (reason, extra) => ({ ok: false, reason, ...extra });

// Which puzzles the sketchbook can help with right now
export function availableHints(p) {
  const act2 = p.act >= 2;
  const open = {
    seasons: !p.doors.carving,
    screen: !p.doors.deck,
    mirror: p.doors.carving && !p.keyBlock,
    colors: p.doors.carving && !p.printed,
    bells: p.doors.deck && !p.box,
    print: act2 && !p.printed,
    seal: p.printed && !p.won,
  };
  return HINT_PUZZLES.filter((h) => open[h.id]).map((h) => h.id);
}

// ---------- Joining and leaving ----------
export function spawn(room, player) {
  const others = [...room.players.values()].filter((o) => o.id !== player.id).length;
  player.rotationY = 0;
  return [...SPAWNS[others % SPAWNS.length]];
}

// The tide starts rising when there are three of you
export function onJoin(room, player, now = Date.now()) {
  const p = room.puzzle;
  if (!p.started && room.players.size >= info.minPlayers) {
    p.started = true;
    room.startedAt = now;
  }
}

// Whatever a leaving player carried goes back; their holds go too
export function onLeave(room, id) {
  const p = room.puzzle;
  for (const [item, at] of Object.entries(p.items)) if (at === holder(id)) p.items[item] = ITEMS[item].home;
  for (const t of HOLD_TARGETS) if (p.holds[t]?.id === id) p.holds[t] = null;
}

// A wrong pass ruins the sheet: it goes back in the box (there are plenty), dry and blank
function spoil(p) {
  p.layers = [];
  p.damp = null;
  p.items.sheet = 'box';
  p.spoiled++;
}

// ---------- Actions ----------
export function act(room, id, action, payload = {}, now = Date.now(), random = Math.random) {
  const p = room.puzzle;
  if (p.won && action !== 'hint') return fail('finished');
  const carrying = heldBy(p, id);
  switch (action) {
    case 'take': {
      const item = String(payload.item);
      if (!(item in p.items)) return fail('no-such-item');
      if (carrying) return fail('hands-full', { carrying });
      if (!TAKE_FROM.has(p.items[item])) return fail('cant-take');
      if (item === 'sheet' && p.printed) return fail('leave-print'); // the finished print stays put
      p.items[item] = holder(id);
      return { ok: true, item };
    }
    case 'put-back': {
      if (!carrying) return fail('empty-hands');
      p.items[carrying] = ITEMS[carrying].home;
      return { ok: true, item: carrying };
    }
    case 'put': {
      const res = put(p, id, carrying, String(payload.place), now);
      if (res.won) room.escapedAt = now;
      return res;
    }

    // ----- Act 1 · Looking -----
    case 'crests': {
      if (p.doors.carving) return fail('already-open');
      const crests = Array.isArray(payload.crests) ? payload.crests.map(String) : [];
      if (crests.length !== CREST_CODE.length || !crests.every((c) => CRESTS.includes(c))) return fail('bad-code');
      if (crests.join() !== CREST_CODE.join()) return fail('wrong-code');
      p.doors.carving = true;
      if (p.doors.deck) p.act = Math.max(p.act, 2);
      return { ok: true, door: 'carving' };
    }
    case 'turn': {
      const panel = Number(payload.panel);
      if (!Number.isInteger(panel) || panel < 0 || panel >= PANELS) return fail('bad-panel');
      p.screen[panel] = (p.screen[panel] + 1) % FACES.length;
      if (!p.screenDone && screenSolved(p.screen)) {
        p.screenDone = true;
        p.items['deck-key'] ??= 'jar-indigo';
        return { ok: true, panel, face: p.screen[panel], solved: true };
      }
      return { ok: true, panel, face: p.screen[panel] };
    }

    // ----- Act 2 · The crafts -----
    case 'ink': {
      const pigment = String(payload.pigment);
      if (!PIGMENT_IDS.includes(pigment)) return fail('bad-pigment');
      const what = itemAt(p, 'inking');
      if (!what) return fail('nothing-to-ink');
      if (what === 'sheet') return fail('cant-ink');
      p.inks[what] = pigment;
      return { ok: true, item: what, pigment };
    }
    case 'ring': {
      // The bay answers in a new order every time
      const order = [...BELLS];
      for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      p.bells = order;
      p.rings++;
      p.rungAt = now;
      return { ok: true, rings: p.rings };
    }
    case 'box': {
      if (p.box) return fail('already-open');
      if (!p.bells) return fail('no-ring');
      const order = Array.isArray(payload.order) ? payload.order.map(String) : [];
      if (order.length !== BELLS.length || new Set(order).size !== BELLS.length || !order.every((b) => BELLS.includes(b))) return fail('bad-code');
      if (order.join() !== p.bells.join()) return fail('wrong-code');
      p.box = true;
      p.items.sheet ??= 'box';
      p.items.seal ??= 'box';
      if (p.keyBlock && p.act === 2) p.act = 3;
      return { ok: true };
    }

    // ----- Act 3 · The print -----
    case 'hold-start': {
      const target = String(payload.target);
      if (!HOLD_TARGETS.includes(target)) return fail('bad-target');
      if (p.holds[target] && p.holds[target].id !== id) return fail('someone-else');
      if (p.holds[target]?.id === id) return { ok: true };
      for (const t of HOLD_TARGETS) if (p.holds[t]?.id === id) p.holds[t] = null; // one thing at a time
      p.holds[target] = { id, since: now };
      return { ok: true };
    }
    case 'hold-end': {
      const target = String(payload.target);
      if (!HOLD_TARGETS.includes(target)) return fail('bad-target');
      if (p.holds[target]?.id !== id) return fail('not-holding');
      p.holds[target] = null;
      return { ok: true };
    }
    case 'rub-check': {
      const a = p.holds.paper, b = p.holds.baren;
      if (!a || !b || a.id === b.id) return fail('need-two');
      if (p.printed) return fail('already-printed');
      if (now - Math.max(a.since, b.since) < RUB_SECONDS * 1000 - 300) return fail('keep-rubbing');
      if (p.items.sheet !== 'kento') return fail('no-sheet');
      const block = itemAt(p, 'press');
      if (!block) return fail('no-block');
      const pigment = p.inks[block];
      if (!pigment) return fail('no-ink');
      // The next pass starts its own three seconds
      a.since = now; b.since = now;
      if (!isDamp(p, now)) {
        p.damp = null;
        return fail('dried', { changed: true });
      }
      const [wantBlock, wantPigment] = PASSES[p.layers.length];
      p.inks[block] = null; // the ink goes onto the paper, right or wrong
      if (block !== wantBlock) { spoil(p); return fail('spoiled', { why: 'order', block, pigment, changed: true }); }
      if (pigment !== wantPigment) { spoil(p); return fail('spoiled', { why: 'color', block, pigment, changed: true }); }
      p.layers.push([block, pigment]);
      if (p.layers.length === PASSES.length) {
        p.printed = true;
        p.holds.paper = null; p.holds.baren = null;
      }
      return { ok: true, pass: p.layers.length, printed: p.printed };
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
function put(p, id, carrying, place, now) {
  if (!carrying) return fail('empty-hands');
  const full = () => itemAt(p, place) !== null; // the one-thing places
  switch (place) {
    case 'lock-deck':
      if (p.doors.deck) return fail('already-open');
      if (carrying !== 'deck-key') return fail('wrong-item');
      p.items['deck-key'] = null; // turned and left in the lock
      p.doors.deck = true;
      if (p.doors.carving) p.act = Math.max(p.act, 2);
      return { ok: true, door: 'deck' };
    case 'press':
      if (!BLOCK_IDS.includes(carrying)) return fail('wrong-item');
      if (KEY_BLOCK_IDS.includes(carrying) && carrying !== RIGHT_KEY) return fail('not-the-bay', { block: carrying });
      if (full()) return fail('place-full');
      p.items[carrying] = 'press';
      if (carrying === RIGHT_KEY && !p.keyBlock) {
        p.keyBlock = true;
        if (p.box && p.act === 2) p.act = 3;
        return { ok: true, key: true };
      }
      return { ok: true };
    case 'inking':
      if (!BLOCK_IDS.includes(carrying) && carrying !== 'seal') return fail('wrong-item');
      if (full()) return fail('place-full');
      p.items[carrying] = 'inking';
      return { ok: true };
    case 'mirror':
      if (!BLOCK_IDS.includes(carrying)) return fail('wrong-item');
      if (full()) return fail('place-full');
      p.items[carrying] = 'mirror';
      return { ok: true };
    case 'tub':
      if (carrying !== 'sheet') return fail('wrong-item');
      if (full()) return fail('place-full');
      p.items.sheet = 'tub';
      p.damp = now;
      return { ok: true };
    case 'kento':
      if (carrying === 'seal') {
        if (!p.printed) return fail('not-printed');
        if (!p.inks.seal) return fail('no-ink');
        if (p.inks.seal !== SEAL_PIGMENT) return fail('seal-red');
        p.items.seal = 'kento';
        p.won = true;
        return { ok: true, won: true };
      }
      if (carrying !== 'sheet') return fail('wrong-item');
      if (full()) return fail('place-full');
      if (!isDamp(p, now)) return fail('dry-sheet');
      p.items.sheet = 'kento';
      return { ok: true };
    case 'box':
      if (carrying !== 'sheet' && carrying !== 'seal') return fail('wrong-item');
      p.items[carrying] = 'box';
      return { ok: true };
    default:
      if (place === ITEMS[carrying]?.home) { p.items[carrying] = place; return { ok: true }; }
      return fail('bad-place');
  }
}

// ---------- Testing aid: jump to a later point with everything before it done ----------
// stage: 'act2' (both doors open), 'act3' (the box open, the key block on the press),
// 'printed' (the Eighth View printed: only the seal left)
export function skipTo(room, stage, now = Date.now()) {
  const p = room.puzzle;
  if (!p.started) { p.started = true; room.startedAt = now; }
  for (const [item, at] of Object.entries(p.items)) if (at?.startsWith('p:')) p.items[item] = ITEMS[item].home;
  for (const t of HOLD_TARGETS) p.holds[t] = null;
  p.doors = { carving: true, deck: true };
  p.screen = Array(PANELS).fill(RIGHT_FACE);
  p.screenDone = true;
  p.items['deck-key'] = null;
  p.act = Math.max(p.act, 2);
  if (stage === 'act2') return;
  p.keyBlock = true;
  p.items[RIGHT_KEY] = 'press';
  p.box = true;
  p.bells = [...BELLS];
  p.items.sheet = 'box';
  p.items.seal = 'box';
  p.act = 3;
  if (stage === 'act3') return;
  p.layers = PASSES.map(([b, pig]) => [b, pig]);
  p.printed = true;
  p.items.sheet = 'kento';
  p.damp = now;
}

