// Drawn In (map 3): the rules the host runs. Pure logic, no DOM or Three.js, so every puzzle is
// unit tested (test/drawn-in.test.js). The story and the puzzle design are in
// design/maps/03-drawn-in.md; the words and answers are in data.js.
//
// State (room.puzzle) is plain JSON, sent to every player after each change:
//   act        1 (split: Studio and Workshop) → 2 (both doors inked: the whole house)
//              → 3 (the lantern is lit)
//   started    the clock starts when the second player arrives
//   items[id]  where each carryable thing is: a place name, 'p:<playerId>' when someone
//              carries it, or null while it's still hidden
//   ...one field per puzzle (see createPuzzle)
//
// Actions are { action, payload } from a player; act() returns { ok, reason?, ... }.
import { DOOR_A, DOOR_B, KEY_CELL, GEAR_RACK, GEAR_ANSWER, RISERS, DATE, HOLD_SECONDS, ITEMS, HIDDEN_ITEMS, HINT_PUZZLES } from './data.js';
import { INTRO } from './intro.js';

export const info = Object.freeze({
  id: 'drawn-in',
  title: 'Drawn In',
  look: 'blueprint',
  difficulty: 5,
  minPlayers: 2,
  maxPlayers: 6,
  minutes: 40,
  intro: INTRO.seconds,
  blurb: 'Pulled into an architect\'s unfinished blueprint. Measure, draw and ink the Lantern House until you can walk out of its front door.',
});

// Eye positions (feet + 1.6 m). Act 1 splits the team between the Studio and the Workshop.
const SPAWNS = {
  studio: [[-2.5, 1.6, -1.3], [-1.4, 1.6, -1.6], [-3.6, 1.6, -1.6]],
  workshop: [[2.5, 1.6, -0.6], [1.4, 1.6, -0.6], [3.6, 1.6, -0.6]],
  hall: [[-1.0, 1.6, 3.8], [-2.2, 1.6, 3.8], [0.2, 1.6, 3.8]],
};
export const HOLD_TARGETS = ['square', 'pen'];
export const DRAWER_ENDS = { studio: 'drawer-studio', workshop: 'drawer-workshop' };
// Places things can be taken from
const TAKE_FROM = new Set(['drafting-table', 'workbench', 'floor-c8', 'plan-chest', 'pinboard', 'clock-cabinet', 'drawer-studio', 'drawer-workshop', 'light-table']);

export function createPuzzle() {
  const items = {};
  for (const [id, item] of Object.entries(ITEMS)) items[id] = HIDDEN_ITEMS.includes(id) ? null : item.home;
  return {
    act: 1,
    started: false,
    items,
    doors: { a: false, b: false }, // inked in (measured)
    gaveWay: false, // a room emptied during Act 1: both doors open, still dashed
    chest: false, // the plan chest is unlocked
    gears: [null, null, null, null], // the last gears fitted on P1..P4
    clockwork: false,
    stair: false,
    lit: false, // the lens is in the lantern
    approved: false, // the title block is dated
    holds: Object.fromEntries(HOLD_TARGETS.map((t) => [t, null])),
    frontDoor: false,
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
// Both tracing sheets lie together on the light table: the gear train is drawn, so its crank is too
export const overlaid = (puzzle) => itemsAt(puzzle, 'light-table').length === 2;
// A door you can walk through: inked, or given way because a room emptied
export const doorOpen = (puzzle, door) => puzzle.doors[door] || puzzle.gaveWay;
const fail = (reason, extra) => ({ ok: false, reason, ...extra });

// Which puzzles the pencil pots can help with right now
export function availableHints(p) {
  const toolsHome = p.items.calipers === 'drafting-table' || p.items['scale-rule'] === 'workbench';
  const sheetsOnTable = itemsAt(p, 'light-table').length === 2;
  const open = {
    swap: p.act === 1 && toolsHome,
    measure: p.act === 1,
    grid: p.act >= 2 && p.items['brass-key'] === null,
    overlay: p.act >= 2 && p.items['brass-key'] !== null && !sheetsOnTable && !p.clockwork,
    gears: sheetsOnTable && !p.clockwork,
    stair: p.act >= 2 && !p.stair,
    lantern: p.clockwork && !p.lit,
    title: p.lit && !p.approved,
    door: p.approved && !p.won,
  };
  return HINT_PUZZLES.filter((h) => open[h.id]).map((h) => h.id);
}

// ---------- Joining and leaving ----------
// Players alternate rooms during Act 1: whichever room has fewer people. Later, the Hall.
export function spawn(room, player) {
  const p = room.puzzle;
  const count = (side) => [...room.players.values()].filter((o) => o.id !== player.id && o.side === side).length;
  const side = p.act >= 2 || p.gaveWay ? 'hall' : count('studio') <= count('workshop') ? 'studio' : 'workshop';
  player.side = side;
  player.rotationY = 0; // facing north: the drafting table, the gear wall, or the doors from the Hall
  const spots = SPAWNS[side];
  return [...spots[count(side) % spots.length]];
}

// The clock starts when there are two of you
export function onJoin(room, player, now = Date.now()) {
  const p = room.puzzle;
  if (!p.started && room.players.size >= 2) {
    p.started = true;
    room.startedAt = now;
  }
}

// Whatever a leaving player carried goes back; their holds go too
export function onLeave(room, id) {
  const p = room.puzzle;
  for (const [item, at] of Object.entries(p.items)) if (at === holder(id)) p.items[item] = ITEMS[item].home;
  for (const t of HOLD_TARGETS) if (p.holds[t]?.id === id) p.holds[t] = null;
  // In Act 1, if everyone in one room has gone, the others could never get there: both
  // dashed doors give way (they still have to be measured to start Act 2)
  if (p.act === 1 && !p.gaveWay && room.players.size > 0) {
    const sides = new Set([...room.players.values()].map((o) => o.side));
    if (!sides.has('studio') || !sides.has('workshop')) p.gaveWay = true;
  }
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
      const at = p.items[item];
      if (!TAKE_FROM.has(at)) return fail('cant-take');
      p.items[item] = holder(id);
      return { ok: true, item };
    }
    case 'put-back': {
      if (!carrying) return fail('empty-hands');
      p.items[carrying] = ITEMS[carrying].home;
      return { ok: true, item: carrying };
    }
    case 'put': return put(room, id, carrying, String(payload.place), now);

    // ----- Act 1 · Measure Twice -----
    case 'door': {
      const door = String(payload.door);
      if (door !== 'a' && door !== 'b') return fail('bad-door');
      if (p.doors[door]) return fail('already-inked');
      const mm = Number(String(payload.mm ?? '').trim());
      if (!Number.isFinite(mm) || mm <= 0) return fail('bad-width');
      if (mm !== (door === 'a' ? DOOR_A : DOOR_B)) return fail('wrong-width', { mm });
      p.doors[door] = true;
      if (p.doors.a && p.doors.b) p.act = Math.max(p.act, 2);
      return { ok: true, both: p.doors.a && p.doors.b };
    }

    // ----- Act 2 -----
    case 'pry': {
      if (p.act < 2) return fail('not-yet');
      if (p.items['brass-key'] !== null) return fail('already-found');
      const cell = String(payload.cell ?? '').toUpperCase();
      if (cell !== KEY_CELL) return fail('creak', { cell });
      p.items['brass-key'] = 'floor-c8';
      return { ok: true };
    }
    case 'gears': {
      if (p.clockwork) return fail('already-running');
      if (!overlaid(p)) return fail('no-crank'); // the crank is still a dashed outline
      const set = Array.isArray(payload.set) ? payload.set.map((g) => (g === null ? null : Number(g))) : [];
      if (set.length !== 4 || set.some((g) => g !== null && !GEAR_RACK.includes(g))) return fail('bad-gears');
      if (new Set(set.filter((g) => g !== null)).size !== set.filter((g) => g !== null).length) return fail('one-each'); // one of each gear on the rack
      p.gears = set;
      if (set.some((g) => g === null)) return fail('empty-peg');
      if (set.some((g, i) => g !== GEAR_ANSWER[i])) return fail('jammed');
      p.clockwork = true;
      p.items.lens ??= 'clock-cabinet';
      return { ok: true };
    }
    case 'stair': {
      if (p.stair) return fail('already-inked');
      const n = Number(String(payload.risers ?? '').trim());
      if (!Number.isInteger(n) || n <= 0) return fail('bad-risers');
      if (n !== RISERS) return fail('wrong-risers', { risers: n });
      p.stair = true;
      return { ok: true };
    }

    // ----- Act 3 · Approved -----
    case 'title': {
      if (!p.lit) return fail('not-yet');
      if (p.approved) return fail('already-approved');
      const date = String(payload.date ?? '').replace(/\D/g, '');
      if (date !== DATE) return fail('wrong-date');
      p.approved = true;
      return { ok: true };
    }
    case 'hold-start': {
      const target = String(payload.target);
      if (!HOLD_TARGETS.includes(target)) return fail('bad-target');
      if (!p.approved) return fail('not-yet');
      if (p.holds[target] && p.holds[target].id !== id) return fail('someone-else');
      for (const t of HOLD_TARGETS) if (p.holds[t]?.id === id) p.holds[t] = null; // one jamb at a time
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
    case 'door-check': {
      const [a, b] = HOLD_TARGETS.map((t) => p.holds[t]);
      if (!a || !b || a.id === b.id) return fail('need-two');
      const since = Math.max(a.since, b.since);
      if (now - since < HOLD_SECONDS * 1000 - 300) return fail('keep-holding', { left: HOLD_SECONDS * 1000 - (now - since) });
      p.frontDoor = true;
      p.won = true;
      for (const t of HOLD_TARGETS) p.holds[t] = null;
      room.escapedAt = now;
      return { ok: true, won: true };
    }

    case 'hint': {
      const puzzle = String(payload.puzzle);
      if (!availableHints(p).includes(puzzle) && !(p.hints[puzzle] > 0)) return fail('no-hint');
      const level = Math.min(3, (p.hints[puzzle] ?? 0) + 1);
      if (level === p.hints[puzzle]) return { ok: true, puzzle, level }; // nothing more: repeat the answer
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
  switch (place) {
    case 'drawer-studio':
    case 'drawer-workshop': {
      const other = place === 'drawer-studio' ? 'drawer-workshop' : 'drawer-studio';
      if (itemAt(p, other)) return fail('drawer-full');
      p.items[carrying] = other; // it slides out on the other side
      return { ok: true, to: other };
    }
    case 'plan-chest':
      if (p.chest) return fail('already-open');
      if (carrying !== 'brass-key') return fail('wrong-item');
      p.items['brass-key'] = 'chest-lock';
      p.chest = true;
      p.items['sheet-1'] ??= 'plan-chest';
      return { ok: true };

    case 'light-table':
      if (carrying !== 'sheet-1' && carrying !== 'sheet-2') return fail('wrong-item');
      p.items[carrying] = 'light-table';
      return { ok: true, both: itemsAt(p, 'light-table').length === 2 };

    case 'lantern':
      if (carrying !== 'lens') return fail('wrong-item');
      p.items.lens = 'lantern';
      p.lit = true;
      p.act = 3;
      return { ok: true };

    default:
      return fail('bad-place');
  }
}

// ---------- Testing aid: jump to a later point with everything before it done ----------
// stage: 'act2' (both doors inked), 'act3' (the lantern lit), 'door' (the title block dated)
export function skipTo(room, stage, now = Date.now()) {
  const p = room.puzzle;
  if (!p.started) { p.started = true; room.startedAt = now; }
  for (const [item, at] of Object.entries(p.items)) if (at?.startsWith('p:')) p.items[item] = ITEMS[item].home;
  p.doors = { a: true, b: true };
  p.act = Math.max(p.act, 2);
  if (stage === 'act2') return;
  p.items['brass-key'] = 'chest-lock';
  p.chest = true;
  p.items['sheet-1'] = 'light-table';
  p.items['sheet-2'] = 'light-table';
  p.gears = [...GEAR_ANSWER];
  p.clockwork = true;
  p.stair = true;
  p.items.lens = 'lantern';
  p.lit = true;
  p.act = 3;
  if (stage === 'act3') return;
  p.approved = true;
}
