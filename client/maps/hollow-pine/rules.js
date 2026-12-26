// Hollow Pine (map 5): the rules the host runs. Pure logic, no DOM or Three.js, so every puzzle
// is unit tested (test/hollow-pine.test.js). The story and the puzzle design are in
// design/maps/05-hollow-pine.md; the words and answers are in data.js.
//
// It needs three players: the clock starts when the third arrives. State (room.puzzle) is plain
// JSON, sent to every player after each change:
//   act        1 (snowbound in three buildings) → 2 (the yard: three keys) → 3 (the beacon)
//   doors      { post, smithy, office }: which buildings' doors are open; gaveWay: the storm
//              burst them all (someone's building emptied in Act 1)
//   items[id]  where each carryable thing is: a place name, 'p:<playerId>' when someone carries
//              it, or null while it's hidden (or used up)
//   holds      { bellows, tongs, rope-a, rope-b }: { id, since } while someone holds E on it
//   ...one field per puzzle (see createPuzzle)
//
// Actions are { action, payload } from a player; act() returns { ok, reason?, ... }.
import {
  ROOMS, POST_CODE, SMITHY_WORD, OFFICE_TIME, COAL_STRIKES, HEAT_SECONDS, HOIST_SECONDS, NUGGET_OZ, WEIGHTS,
  TRUNK_WORD, RIGHT_SIGNAL, ITEMS, HIDDEN_ITEMS, KEY_LOCKS, PANS, HINT_PUZZLES,
} from './data.js';
import { INTRO } from './intro.js';

export const info = Object.freeze({
  id: 'hollow-pine',
  title: 'Hollow Pine',
  look: 'rustic',
  difficulty: 8.5,
  minPlayers: 3,
  maxPlayers: 8,
  minutes: 55,
  intro: INTRO.seconds,
  blurb: 'Snowbound in an old mountain waystation, split three ways. Forge a key, weigh the gold, hoist a friend into the hayloft and light the beacon before the last coach misses the turning. Takes at least three.',
});

// Eye positions (feet + 1.6 m): three in each building, eight in the yard
const SPAWNS = {
  post: [[0, 1.6, 8.2], [-1.4, 1.6, 8.4], [1.4, 1.6, 8.4]],
  smithy: [[-7.2, 1.6, 2.2], [-8.6, 1.6, 2.4], [-6.4, 1.6, 2.8]],
  office: [[7.2, 1.6, 2.2], [8.6, 1.6, 2.4], [6.4, 1.6, 2.8]],
  yard: [[0, 1.6, 2.6], [-1.4, 1.6, 2.8], [1.4, 1.6, 2.8], [-2.8, 1.6, 3.0], [2.8, 1.6, 3.0], [0, 1.6, 1.4], [-1.8, 1.6, 1.6], [1.8, 1.6, 1.6]],
};
// Facing the middle of each building
const FACING = { post: 0, smithy: Math.PI / 2, office: -Math.PI / 2, yard: 0 };
export const HOLD_TARGETS = ['bellows', 'tongs', 'rope-a', 'rope-b'];
// Places things can be taken from (pans and the anvil included)
const TAKE_FROM = new Set(['coal-bin', 'tin', 'bucket', 'hay', 'doorstop', 'case', 'anvil', 'strongbox', 'trunk', 'shelf', 'drawer', ...PANS]);

export function createPuzzle() {
  const items = {};
  for (const [id, item] of Object.entries(ITEMS)) items[id] = HIDDEN_ITEMS.includes(id) ? null : item.home;
  return {
    act: 1,
    started: false,
    items,
    doors: { post: false, smithy: false, office: false },
    gaveWay: false,
    holds: Object.fromEntries(HOLD_TARGETS.map((t) => [t, null])),
    forge: false, // coal in the forge
    strikes: 0, // blows while the iron was hot
    forged: false,
    scale: false, // balanced: the strongbox opened
    hoist: false, // the platform is up at the loft
    trunk: false,
    locks: { iron: false, brass: false, silver: false },
    tower: false,
    canFull: false,
    oil: false,
    lit: false,
    signals: 0, // wrong signals sent
    won: false,
    hints: {},
    hintCount: 0,
  };
}

// ---------- Small helpers ----------
const holder = (id) => `p:${id}`;
export const heldBy = (puzzle, playerId) => Object.keys(puzzle.items).find((k) => puzzle.items[k] === holder(playerId)) ?? null;
export const itemAt = (puzzle, place) => Object.keys(puzzle.items).find((k) => puzzle.items[k] === place) ?? null;
export const itemsAt = (puzzle, place) => Object.keys(puzzle.items).filter((k) => puzzle.items[k] === place);
export const doorOpen = (puzzle, room) => puzzle.doors[room] || puzzle.gaveWay;
// What each pan of the scale holds, in ounces (the nugget is 20)
export const panWeight = (puzzle, pan) => itemsAt(puzzle, pan).reduce((sum, id) => sum + (id === 'nugget' ? NUGGET_OZ : WEIGHTS[id] ?? 0), 0);
export const scaleTilt = (puzzle) => Math.sign(panWeight(puzzle, 'pan-right') - panWeight(puzzle, 'pan-left')); // -1 left down, 1 right down
// The iron is hot: someone has worked the bellows long enough and someone else holds the tongs
export function ironHot(p, now) {
  const b = p.holds.bellows, t = p.holds.tongs;
  return Boolean(p.forge && b && t && b.id !== t.id && now - b.since >= HEAT_SECONDS * 1000 - 300);
}
const fail = (reason, extra) => ({ ok: false, reason, ...extra });

// Which puzzles the almanac can help with right now
export function availableHints(p) {
  const act2 = p.act >= 2;
  const open = {
    horses: !doorOpen(p, 'post'),
    ember: !doorOpen(p, 'smithy'),
    coach: !doorOpen(p, 'office'),
    forge: act2 && !p.forged,
    scale: act2 && !p.scale,
    loft: act2 && !p.trunk,
    tower: act2 && !p.tower,
    lamp: p.tower && !p.lit,
    signal: p.tower && !p.won,
  };
  return HINT_PUZZLES.filter((h) => open[h.id]).map((h) => h.id);
}

// ---------- Joining and leaving ----------
// In Act 1 each newcomer goes to whichever building has fewest people; later, the yard
export function spawn(room, player) {
  const p = room.puzzle;
  const others = [...room.players.values()].filter((o) => o.id !== player.id);
  const count = (side) => others.filter((o) => o.side === side).length;
  const side = p.act >= 2 || p.gaveWay ? 'yard' : ROOMS.reduce((best, r) => (count(r) < count(best) ? r : best), ROOMS[0]);
  player.side = side;
  player.rotationY = FACING[side];
  const spots = SPAWNS[side];
  return [...spots[count(side) % spots.length]];
}

// The clock starts when there are three of you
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
  releaseAll(p, id);
  // In Act 1, if a building has emptied, the others could never reach its clues: the storm
  // bursts every door open
  if (p.act === 1 && !p.gaveWay && room.players.size > 0) {
    const sides = new Set([...room.players.values()].map((o) => o.side));
    if (ROOMS.some((r) => !sides.has(r))) {
      p.gaveWay = true;
      p.act = 2;
    }
  }
}
function releaseAll(p, id) {
  for (const t of HOLD_TARGETS) if (p.holds[t]?.id === id) release(p, t);
}
function release(p, target) {
  p.holds[target] = null;
  if (target === 'bellows' || target === 'tongs') p.strikes = 0; // the iron cools
  if (target === 'rope-a' || target === 'rope-b') p.hoist = false; // the platform comes down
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
      if (p.scale && PANS.includes(p.items[item])) return fail('scale-done'); // the box is open: leave it
      p.items[item] = holder(id);
      return { ok: true, item };
    }
    case 'put-back': {
      if (!carrying) return fail('empty-hands');
      p.items[carrying] = carrying === 'coal' ? 'coal-bin' : ITEMS[carrying].home;
      return { ok: true, item: carrying };
    }
    case 'put': return put(room, id, carrying, String(payload.place), now);

    // ----- Act 1 · Snowbound -----
    case 'door': {
      const door = String(payload.door);
      if (!ROOMS.includes(door)) return fail('no-such-door');
      if (p.doors[door]) return fail('already-open');
      const code = String(payload.code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      const want = { post: POST_CODE, smithy: SMITHY_WORD, office: OFFICE_TIME }[door];
      if (code.length !== want.length) return fail('bad-code');
      if (code !== want) return fail('wrong-code', { door });
      p.doors[door] = true;
      if (ROOMS.every((r) => p.doors[r])) p.act = Math.max(p.act, 2);
      return { ok: true, door, all: p.act >= 2 };
    }

    // ----- Act 2 · Three keys -----
    case 'hold-start': {
      const target = String(payload.target);
      if (!HOLD_TARGETS.includes(target)) return fail('bad-target');
      if (p.holds[target] && p.holds[target].id !== id) return fail('someone-else');
      if (p.holds[target]?.id === id) return { ok: true };
      if (target === 'tongs' && p.forged) return fail('already-forged');
      if (target.startsWith('rope') && p.trunk && p.items['silver-key'] !== 'trunk') { /* still allowed: people can ride up again */ }
      releaseAll(p, id); // one thing at a time
      p.holds[target] = { id, since: now };
      return { ok: true };
    }
    case 'hold-end': {
      const target = String(payload.target);
      if (!HOLD_TARGETS.includes(target)) return fail('bad-target');
      if (p.holds[target]?.id !== id) return fail('not-holding');
      release(p, target);
      return { ok: true };
    }
    case 'strike': {
      if (p.forged) return fail('already-forged');
      if (!p.forge) return fail('cold-forge');
      const b = p.holds.bellows, t = p.holds.tongs;
      if (b?.id === id || t?.id === id) return fail('busy-hands');
      if (!t) return fail('no-tongs');
      if (!b || !ironHot(p, now)) { p.strikes = 0; return fail('iron-cold'); }
      p.strikes++;
      if (p.strikes < COAL_STRIKES) return { ok: true, strikes: p.strikes };
      p.forged = true;
      p.forge = false; // burnt down
      p.items['iron-key'] = 'anvil';
      return { ok: true, strikes: p.strikes, forged: true };
    }
    case 'hoist-check': {
      const a = p.holds['rope-a'], b = p.holds['rope-b'];
      if (!a || !b || a.id === b.id) return fail('need-two');
      if (now - Math.max(a.since, b.since) < HOIST_SECONDS * 1000 - 300) return fail('keep-holding');
      p.hoist = true;
      return { ok: true };
    }
    case 'trunk': {
      if (p.trunk) return fail('already-open');
      const word = String(payload.word ?? '').toUpperCase().replace(/[^A-Z]/g, '');
      if (word.length !== TRUNK_WORD.length) return fail('bad-code');
      if (word !== TRUNK_WORD) return fail('wrong-code');
      p.trunk = true;
      p.items['silver-key'] ??= 'trunk';
      return { ok: true };
    }
    case 'fill': {
      if (carrying !== 'oil-can') return fail('need-can');
      if (p.canFull) return fail('already-full');
      p.canFull = true;
      return { ok: true };
    }

    // ----- Act 3 · The beacon -----
    case 'signal': {
      if (!p.lit) return fail('not-lit');
      const pattern = String(payload.pattern ?? '').toUpperCase().replace(/[^SL]/g, '');
      if (pattern.length < 2 || pattern.length > 3) return fail('bad-signal');
      if (pattern !== RIGHT_SIGNAL) { p.signals++; return fail('wrong-signal', { pattern }); }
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
  if (PANS.includes(place)) {
    if (p.scale) return fail('scale-done');
    if (!(carrying in WEIGHTS) && carrying !== 'nugget') return fail('wrong-item');
    p.items[carrying] = place;
    // Level, with the nugget weighed: the counterweight drops and the strongbox opens
    const nugget = PANS.includes(p.items.nugget);
    if (nugget && panWeight(p, 'pan-left') === panWeight(p, 'pan-right')) {
      p.scale = true;
      p.items['brass-key'] ??= 'strongbox';
    }
    return { ok: true, tilt: scaleTilt(p), level: p.scale };
  }
  if (place.startsWith('lock-')) {
    const metal = place.slice(5);
    if (!(metal in p.locks)) return fail('bad-place');
    if (p.locks[metal]) return fail('already-open');
    if (!(carrying in KEY_LOCKS)) return fail('wrong-item');
    if (KEY_LOCKS[carrying] !== place) return fail('wrong-lock');
    p.locks[metal] = true;
    p.items[carrying] = null; // turned and left in the lock
    if (Object.values(p.locks).every(Boolean)) {
      p.tower = true;
      p.act = 3;
    }
    return { ok: true, metal, open: p.tower };
  }
  switch (place) {
    case 'forge':
      if (p.forged) return fail('already-forged');
      if (carrying !== 'coal') return fail('wrong-item');
      if (p.forge) return fail('already-full');
      p.items.coal = 'coal-bin'; // the bin always has more
      p.forge = true;
      return { ok: true };
    case 'lamp':
      if (!p.tower) return fail('not-yet');
      if (carrying === 'oil-can') {
        if (p.oil) return fail('already-full');
        if (!p.canFull) return fail('empty-can');
        p.oil = true;
        p.canFull = false;
        p.items['oil-can'] = 'shelf';
        return { ok: true, oil: true };
      }
      if (carrying === 'matches') {
        if (p.lit) return fail('already-lit');
        if (!p.oil) return fail('no-oil');
        p.lit = true;
        p.items.matches = 'drawer';
        return { ok: true, lit: true };
      }
      return fail('wrong-item');
    default:
      return fail('bad-place');
  }
}

// ---------- Testing aid: jump to a later point with everything before it done ----------
// stage: 'act2' (all doors open), 'act3' (the tower open), 'lit' (the beacon burning)
export function skipTo(room, stage, now = Date.now()) {
  const p = room.puzzle;
  if (!p.started) { p.started = true; room.startedAt = now; }
  for (const [item, at] of Object.entries(p.items)) if (at?.startsWith('p:')) p.items[item] = ITEMS[item].home;
  for (const t of HOLD_TARGETS) p.holds[t] = null;
  for (const r of ROOMS) p.doors[r] = true;
  p.act = Math.max(p.act, 2);
  if (stage === 'act2') return;
  p.forged = true; p.forge = false; p.strikes = 0;
  p.scale = true;
  p.items.nugget = 'pan-left'; p.items.w9 = 'pan-left'; p.items.w1 = 'pan-left';
  p.items.w27 = 'pan-right'; p.items.w3 = 'pan-right';
  p.trunk = true;
  for (const k of Object.keys(KEY_LOCKS)) p.items[k] = null;
  p.locks = { iron: true, brass: true, silver: true };
  p.tower = true;
  p.act = 3;
  if (stage === 'act3') return;
  p.oil = true;
  p.lit = true;
}
