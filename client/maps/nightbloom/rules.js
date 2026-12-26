// Nightbloom (map 8): the rules the host runs. Pure logic, no DOM or Three.js, so every puzzle
// is unit tested (test/nightbloom.test.js). The story and the puzzle design are in
// design/maps/08-nightbloom.md; the words and parts are in data.js.
//
// Made for two to eight: three things need two people at once (the kiln's two beams, the
// dome's two panes, the winch's brake and handle), never more. Each game's answers are drawn
// at random when the room is made. The Queen starts opening when the second keeper arrives.
// State (room.puzzle) is plain JSON, sent to every player after each change:
//   act        1 Lights Out → 2 Iron and Glass (the hatch or the workshop is open) →
//              3 The Gallery (the stair gate is open) → 4 The Nocturne (the Lantern is down)
//   items[id]  where each carryable thing is: a place, 'p:<id>' carried, 'f:<id>' a filter
//              clipped on someone's flashlight, or null while it can't be reached yet
//   lamps, plates, valves, kiln, table, glow, stair, panes   each game's answers
//   holds      the pump's two ends, the winch's brake and handle: who's holding (since when)
//   lantern    { at: 'up' | 'down', slots: point -> wing, set, lit, litAt }
//
// Actions are { action, payload } from a player; act() returns { ok, reason?, ... }.
import {
  COMPASS, ITEMS, WINGS, WING_HOMES, FILTERS, LAMPS, PLATE_COUNT, VALVE_PAINTS, VALVES, GAS_LOCK_SECONDS,
  MIXES, PUMP_SECONDS, SHELLS, GLOW_LENGTH, QUEEN_PARTS, STAIR_DIALS, PANE_PAIRS, WINCH_SECONDS, HOLD_TARGETS as TARGETS,
  HINTS, SIGNS, CLOCK, BLOOM,
} from './data.js';
import { INTRO } from './intro.js';

export const info = Object.freeze({
  id: 'nightbloom',
  title: 'Nightbloom',
  look: 'glass',
  difficulty: 9,
  minPlayers: 2,
  maxPlayers: 8,
  minutes: 70,
  intro: INTRO.seconds,
  flashlights: true,
  blurb: 'The power\'s out in an Art Nouveau glasshouse on the one night its old cactus flowers. By flashlight, find the eight glass wings of a lamp nobody has ever seen lit, and light it before the flower closes. The hardest map: it takes teamwork and a good eye for light.',
});
export const HOLD_TARGETS = TARGETS;

// Everyone starts under the dome, in a ring around the Queen's bed, facing her
const SPAWN_R = 4.2;
const SPAWNS = Array.from({ length: 8 }, (_, i) => {
  const a = Math.PI / 2 + (i - 3.5) * 0.32; // a short arc on the south side
  return { at: [Math.cos(a) * SPAWN_R, 1.6, Math.sin(a) * SPAWN_R], yaw: Math.atan2(Math.cos(a), Math.sin(a)) };
});

// Places things can be taken from, and when
const TAKE_FROM = {
  case: (p) => p.caseOpen,
  'hatch-step': (p) => p.hatch,
  'pipe-cupboard': (p) => p.gas,
  'kiln-drawer': (p) => p.kiln.open,
  pool: (p) => p.glow.drained,
  'winch-box': (p) => p.panes.open,
  crown: (p) => p.lantern.at === 'down',
  floor: () => true,
  pump: () => true,
};

// ---------- Each game's answers ----------
const shuffle = (list, random) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const digit = (random, lo = 1, hi = 9) => lo + Math.floor(random() * (hi - lo + 1));
const distinct = (random, n, lo, hi) => shuffle(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i), random).slice(0, n);

export function createPuzzle(random = Math.random) {
  const items = {};
  for (const [id, item] of Object.entries(ITEMS)) items[id] = item.home === 'case' || id === 'filter-violet' || id === 'pump-handle' || id.startsWith('wing-') ? null : item.home;
  // the lamps: a catalog number each and the spots on their moths
  const cats = distinct(random, LAMPS.length, 11, 59);
  const lamps = Object.fromEntries(LAMPS.map((l, i) => [l.id, { cat: cats[i], spots: digit(random) }]));
  // the plates: three moths, two dragonflies, one plain; a number in ordinary light and another by red
  const marks = shuffle(['moth', 'moth', 'moth', 'dragonfly', 'dragonfly', null], random);
  const plates = Array.from({ length: PLATE_COUNT }, (_, i) => {
    const white = digit(random);
    let red = digit(random);
    while (red === white) red = digit(random);
    return { white, red, mark: marks[i] };
  });
  // the gas valves: at least two reds and two greens
  const reds = Object.keys(VALVE_PAINTS).filter((k) => VALVE_PAINTS[k].shade === 'dark');
  const greens = Object.keys(VALVE_PAINTS).filter((k) => VALVE_PAINTS[k].shade === 'light');
  const pick = (from) => from[Math.floor(random() * from.length)];
  const paints = shuffle([pick(reds), pick(reds), pick(greens), pick(greens), pick(random() < 0.5 ? reds : greens)], random);
  // the kiln tile's three fired numbers
  const [gold, rose, sea] = distinct(random, 3, 12, 98);
  // the light table: which wing's sign is at which point
  const order = shuffle(SIGNS, random);
  const table = Object.fromEntries(COMPASS.map((pt, i) => [pt, order[i]]));
  // the glow-worms: nine shells down the rock from the waterfall (spot 0, the highest) to the
  // pool, numbered at random; the true glow sits on five of them, read from the top down
  const shells = shuffle(Array.from({ length: SHELLS }, (_, i) => i + 1), random);
  const trueSpots = distinct(random, GLOW_LENGTH, 0, SHELLS - 1).sort((a, b) => a - b);
  const glowOrder = trueSpots.map((s) => shells[s]);
  // the stair's dials: four of the Queen's parts
  const parts = shuffle(Object.keys(QUEEN_PARTS), random).slice(0, STAIR_DIALS);
  // the dome panes: a number where each pair of moths crosses; the winch names three pairs
  const crossings = {};
  for (let i = 0; i < COMPASS.length; i++) for (let j = i + 1; j < COMPASS.length; j++) crossings[pairKey(COMPASS[i], COMPASS[j])] = digit(random);
  const pairs = [];
  const used = new Set();
  while (pairs.length < PANE_PAIRS) {
    const [a, b] = shuffle(COMPASS, random);
    const k = pairKey(a, b);
    const opposite = Math.abs(COMPASS.indexOf(a) - COMPASS.indexOf(b)) === 4;
    if (used.has(k) || opposite) continue; // opposite panes' moths fall on top of each other
    used.add(k);
    pairs.push([a, b]);
  }
  return {
    act: 1,
    started: false,
    items,
    dropped: {}, // where a thing put down on the floor lies: id -> [x, y, z]
    lamps,
    caseOpen: false,
    plates,
    hatch: false,
    atelier: false,
    valves: { paints, open: Array(VALVES).fill(false), lockUntil: 0, tries: 0 },
    gas: false,
    kiln: { gold, rose, sea, open: false },
    table,
    pump: { fitted: false, pumped: 0, open: false },
    glow: { shells, spots: trueSpots, order: glowOrder, pressed: [], drained: false },
    stair: { parts, open: false },
    panes: { pairs, crossings, open: false },
    holds: Object.fromEntries(TARGETS.map((t) => [t, null])),
    lantern: { at: 'up', movedAt: 0, slots: Object.fromEntries(COMPASS.map((pt) => [pt, null])), set: false, lit: false, litAt: 0, tries: 0 },
    won: false,
    wonAt: 0,
    hints: {},
    hintCount: 0,
  };
}
export const pairKey = (a, b) => [a, b].sort((x, y) => COMPASS.indexOf(x) - COMPASS.indexOf(y)).join('|');

// ---------- Answers, worked out from the state ----------
export const caseCode = (p) => Object.values(p.lamps).sort((a, b) => a.cat - b.cat).map((l) => l.spots).join('');
export const hatchCode = (p) => p.plates.filter((x) => x.mark === 'moth').map((x) => x.red).join('');
export const atelierCode = (p) => p.plates.filter((x) => x.mark === 'dragonfly').map((x) => x.white).join('');
export const darkValves = (p) => p.valves.paints.map((k) => VALVE_PAINTS[k].shade === 'dark');
export const stairAnswer = (p) => p.stair.parts.map((k) => QUEEN_PARTS[k].shade);
export const winchCode = (p) => p.panes.pairs.map(([a, b]) => p.panes.crossings[pairKey(a, b)]).join('');
export const wingFor = (p, point) => WINGS.find((w) => w.sign === p.table[point]).id;

// ---------- The clock ----------
// Game minutes since midnight the day before (22:05 at the start), from the host's clock
export function clockMinutes(room, now = Date.now()) {
  if (!room.startedAt) return CLOCK.start;
  return CLOCK.start + ((now - room.startedAt) / 60000) * CLOCK.rate;
}
export function bloomAt(minutes) {
  let stage = BLOOM[0];
  for (const b of BLOOM) if (minutes >= b.from) stage = b;
  return stage;
}

// ---------- Small helpers ----------
const holder = (id) => `p:${id}`;
const fitted = (id) => `f:${id}`;
export const heldBy = (p, id) => Object.keys(p.items).find((k) => p.items[k] === holder(id)) ?? null;
export const filterOf = (p, id) => Object.keys(p.items).find((k) => p.items[k] === fitted(id)) ?? null;
export const itemAt = (p, place) => Object.keys(p.items).filter((k) => p.items[k] === place);
const fail = (reason, extra) => ({ ok: false, reason, ...extra });
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const digits = (v) => String(v ?? '').replace(/\D/g, '');

// Which puzzles the moth book can help with right now
export function availableHints(p) {
  const open = {
    lamps: !p.caseOpen,
    plates: !p.hatch || !p.atelier,
    gas: p.hatch && !p.gas,
    kiln: p.atelier && !p.kiln.open,
    table: p.atelier && !p.lantern.set,
    pump: !p.pump.open && (p.hatch || p.atelier),
    glow: p.pump.open && !p.glow.drained,
    stair: p.act >= 2 && !p.stair.open,
    panes: p.stair.open && !p.panes.open,
    winch: p.panes.open && !p.won,
    wings: p.lantern.at === 'down' && !p.lantern.set,
    light: p.lantern.set && !p.won,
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

// The Queen starts opening when the second keeper arrives
export function onJoin(room, player, now = Date.now()) {
  const p = room.puzzle;
  if (!p.started && room.players.size >= info.minPlayers) {
    p.started = true;
    room.startedAt = now;
  }
}

// A leaving keeper drops what they carry where they stood, and lets go of what they held
export function onLeave(room, id, now = Date.now()) {
  const p = room.puzzle;
  for (const [item, at] of Object.entries(p.items)) if (at === holder(id) || at === fitted(id)) dropHome(p, item);
  for (const t of TARGETS) if (p.holds[t]?.id === id) release(p, t, now);
}
function dropHome(p, item) {
  delete p.dropped[item];
  p.items[item] = item.startsWith('filter-') && item !== 'filter-violet' ? 'case' : ITEMS[item].home;
  if (item === 'filter-violet') p.items[item] = 'kiln-drawer';
}

// Letting go of a hold: the pump keeps what was pumped
function release(p, target, now) {
  const h = p.holds[target];
  if (!h) return;
  if (target.startsWith('pump') && p.pump.fitted && !p.pump.open) p.pump.pumped += (now - h.since) / 1000;
  p.holds[target] = null;
}
const releaseAll = (p, id, now) => { for (const t of TARGETS) if (p.holds[t]?.id === id) release(p, t, now); };
export function pumped(p, now) {
  let s = p.pump.pumped;
  if (p.pump.fitted && !p.pump.open) for (const t of ['pump-a', 'pump-b']) if (p.holds[t]) s += (now - p.holds[t].since) / 1000;
  return s;
}

// ---------- Actions ----------
export function act(room, id, action, payload = {}, now = Date.now()) {
  const p = room.puzzle;
  if (p.won && action !== 'hint') return fail('finished');
  const carrying = heldBy(p, id);
  switch (action) {
    // ----- Things you carry -----
    case 'take': {
      const item = String(payload.item);
      if (!(item in p.items)) return fail('no-such-item');
      if (carrying) return fail('hands-full', { carrying });
      const at = p.items[item];
      const fromSlot = at && at.startsWith('slot-');
      if (!at || !(TAKE_FROM[at]?.(p) || (fromSlot && p.lantern.at === 'down' && !p.lantern.set))) return fail('cant-take');
      if (at === 'pump') { if (p.holds['pump-a'] || p.holds['pump-b']) return fail('in-use'); p.pump.fitted = false; }
      if (fromSlot) p.lantern.slots[at.slice(5)] = null;
      delete p.dropped[item];
      p.items[item] = holder(id);
      return { ok: true, item };
    }
    case 'put-back': {
      if (!carrying) return fail('empty-hands');
      dropHome(p, carrying);
      return { ok: true, item: carrying };
    }
    case 'drop': {
      // set what you carry down on the floor where you stand
      if (!carrying) return fail('empty-hands');
      const pos = Array.isArray(payload.at) ? payload.at.slice(0, 3).map(Number) : null;
      if (!pos || pos.length !== 3 || !pos.every(Number.isFinite)) return fail('bad-place');
      p.items[carrying] = 'floor';
      p.dropped[carrying] = [clamp(pos[0], -34, 34), clamp(pos[1], -4, 12), clamp(pos[2], -26, 30)];
      return { ok: true, item: carrying };
    }
    case 'fit': {
      // clip the glass you carry over your flashlight (the one that was on comes off into your hands)
      if (!carrying || !FILTERS[carrying]) return fail('not-a-filter');
      const old = filterOf(p, id);
      p.items[carrying] = fitted(id);
      if (old) p.items[old] = holder(id);
      return { ok: true, filter: carrying, off: old };
    }
    case 'unfit': {
      const old = filterOf(p, id);
      if (!old) return fail('no-filter');
      if (carrying) return fail('hands-full', { carrying });
      p.items[old] = holder(id);
      return { ok: true, filter: old };
    }

    // ----- Act 1 · Lights Out -----
    case 'case': {
      if (p.caseOpen) return fail('already-open');
      const code = digits(payload.code);
      if (code.length !== 4) return fail('bad-code');
      if (code !== caseCode(p)) return fail('wrong-code');
      p.caseOpen = true;
      for (const f of ['filter-red', 'filter-green', 'filter-blue', 'wing-1']) p.items[f] ??= 'case';
      return { ok: true };
    }
    case 'hatch': {
      if (p.hatch) return fail('already-open');
      const code = digits(payload.code);
      if (code.length !== 3) return fail('bad-code');
      if (code !== hatchCode(p)) return fail('wrong-code');
      p.hatch = true;
      p.items['wing-2'] ??= 'hatch-step';
      p.act = Math.max(p.act, 2);
      return { ok: true };
    }
    case 'atelier': {
      if (p.atelier) return fail('already-open');
      const code = digits(payload.code);
      if (code.length !== 2) return fail('bad-code');
      if (code !== atelierCode(p)) return fail('wrong-code');
      p.atelier = true;
      p.act = Math.max(p.act, 2);
      return { ok: true };
    }

    // ----- Act 2 · Iron and Glass -----
    case 'valve': {
      if (!p.hatch) return fail('locked');
      if (p.gas) return fail('already-on');
      const n = Number(payload.n);
      if (!Number.isInteger(n) || n < 0 || n >= VALVES) return fail('bad-valve');
      p.valves.open[n] = !p.valves.open[n];
      return { ok: true, n, open: p.valves.open[n] };
    }
    case 'gas': {
      if (!p.hatch) return fail('locked');
      if (p.gas) return fail('already-on');
      if (now < p.valves.lockUntil) return fail('resetting', { left: Math.ceil((p.valves.lockUntil - now) / 1000) });
      const want = darkValves(p);
      p.valves.tries++;
      if (!want.every((v, i) => v === p.valves.open[i])) {
        p.valves.lockUntil = now + GAS_LOCK_SECONDS * 1000;
        return fail('knock', { changed: true, seconds: GAS_LOCK_SECONDS });
      }
      p.gas = true;
      p.items['wing-3'] ??= 'pipe-cupboard';
      p.items['pump-handle'] ??= 'pipe-cupboard';
      return { ok: true };
    }
    case 'kiln': {
      if (!p.atelier) return fail('locked');
      if (p.kiln.open) return fail('already-open');
      const code = digits(payload.code);
      if (code.length !== 2) return fail('bad-code');
      if (Number(code) !== p.kiln.gold) return fail('wrong-code', { mix: Number(code) === p.kiln.rose ? 'rose' : Number(code) === p.kiln.sea ? 'sea' : null });
      p.kiln.open = true;
      p.items['filter-violet'] ??= 'kiln-drawer';
      p.items['wing-4'] ??= 'kiln-drawer';
      return { ok: true };
    }
    case 'fit-handle': {
      if (carrying !== 'pump-handle') return fail('wrong-item');
      p.items['pump-handle'] = 'pump';
      p.pump.fitted = true;
      return { ok: true };
    }
    case 'hold-start': {
      const target = String(payload.target);
      if (!TARGETS.includes(target)) return fail('bad-target');
      if (p.holds[target] && p.holds[target].id !== id) return fail('someone-else');
      if (p.holds[target]?.id === id) return { ok: true };
      if (target.startsWith('pump')) {
        if (!p.pump.fitted) return fail('no-handle');
        if (p.pump.open) return fail('already-open');
      } else if (!p.panes.open) return fail('locked');
      releaseAll(p, id, now); // one thing at a time
      p.holds[target] = { id, since: now };
      return { ok: true };
    }
    case 'hold-end': {
      const target = String(payload.target);
      if (!TARGETS.includes(target)) return fail('bad-target');
      if (p.holds[target]?.id !== id) return fail('not-holding');
      release(p, target, now);
      return { ok: true };
    }
    case 'pump-check': {
      if (p.pump.open) return fail('already-open');
      if (pumped(p, now) < PUMP_SECONDS - 0.3) return fail('keep-pumping', { pumped: pumped(p, now) });
      p.pump.open = true;
      p.pump.pumped = PUMP_SECONDS;
      p.holds['pump-a'] = p.holds['pump-b'] = null;
      return { ok: true };
    }
    case 'shell': {
      if (!p.pump.open) return fail('locked');
      if (p.glow.drained) return fail('already-drained');
      const n = Number(payload.n);
      if (!Number.isInteger(n) || n < 1 || n > SHELLS) return fail('bad-shell');
      if (n !== p.glow.order[p.glow.pressed.length]) {
        const had = p.glow.pressed.length;
        p.glow.pressed = [];
        return fail('wrong-shell', { changed: had > 0 });
      }
      p.glow.pressed.push(n);
      if (p.glow.pressed.length < p.glow.order.length) return { ok: true, n, pressed: p.glow.pressed.length };
      p.glow.drained = true;
      p.items['wing-5'] ??= 'pool';
      p.items['wing-6'] ??= 'pool';
      return { ok: true, n, drained: true };
    }

    // ----- Act 3 · The Gallery -----
    case 'stair': {
      if (p.stair.open) return fail('already-open');
      if (p.act < 2) return fail('locked');
      const shades = Array.isArray(payload.shades) ? payload.shades.map(String) : [];
      if (shades.length !== STAIR_DIALS || !shades.every((s) => s === 'light' || s === 'dark')) return fail('bad-code');
      if (shades.join() !== stairAnswer(p).join()) return fail('wrong-code');
      p.stair.open = true;
      p.act = Math.max(p.act, 3);
      return { ok: true };
    }
    case 'winch-lock': {
      if (!p.stair.open) return fail('locked');
      if (p.panes.open) return fail('already-open');
      const code = digits(payload.code);
      if (code.length !== PANE_PAIRS) return fail('bad-code');
      if (code !== winchCode(p)) return fail('wrong-code');
      p.panes.open = true;
      p.items['wing-7'] ??= 'winch-box';
      return { ok: true };
    }
    case 'winch-check': {
      if (!p.panes.open) return fail('locked');
      const b = p.holds.brake, c = p.holds.crank;
      if (!b || !c || b.id === c.id) return fail('need-two');
      const since = Math.max(b.since, c.since, p.lantern.movedAt);
      if (now - since < WINCH_SECONDS * 1000 - 300) return fail('keep-winding', { left: Math.ceil((since + WINCH_SECONDS * 1000 - now) / 1000) });
      const to = p.lantern.at === 'up' ? 'down' : 'up';
      if (to === 'up' && !p.lantern.set) return fail('empty-frame'); // no use raising it without its wings
      p.lantern.at = to;
      p.lantern.movedAt = now;
      p.holds.brake = p.holds.crank = null;
      if (to === 'down') {
        p.items['wing-8'] ??= 'crown';
        p.act = Math.max(p.act, 4);
        return { ok: true, at: to };
      }
      if (p.lantern.lit) {
        p.won = true;
        p.wonAt = now;
        room.escapedAt = now;
      }
      return { ok: true, at: to, won: p.won };
    }

    // ----- The Nocturne -----
    case 'slot': {
      const point = String(payload.point);
      if (!COMPASS.includes(point)) return fail('bad-place');
      if (p.lantern.at !== 'down') return fail('out-of-reach');
      if (p.lantern.set) return fail('already-set');
      if (!carrying || !carrying.startsWith('wing-')) return fail('wrong-item');
      if (p.lantern.slots[point]) return fail('place-full');
      p.lantern.slots[point] = carrying;
      p.items[carrying] = `slot-${point}`;
      const all = COMPASS.every((pt) => p.lantern.slots[pt]);
      if (!all) return { ok: true, point };
      const right = COMPASS.filter((pt) => p.lantern.slots[pt] === wingFor(p, pt)).length;
      p.lantern.tries++;
      if (right < COMPASS.length) return { ok: true, point, full: true, right };
      p.lantern.set = true;
      return { ok: true, point, full: true, right, set: true };
    }
    case 'light': {
      if (p.lantern.lit) return fail('already-lit');
      if (p.lantern.at !== 'down') return fail('out-of-reach');
      if (!p.lantern.set) return fail('no-wings');
      if (!p.gas) return fail('no-gas');
      p.lantern.lit = true;
      p.lantern.litAt = now;
      return { ok: true };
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

// ---------- Testing aid: jump to a later point with everything before it done ----------
// 'act2' (the case, hatch and workshop open), 'act3' (gas on, kiln open, pump done, pool drained,
// stair open), 'down' (the Lantern lowered, all the wings in hand's reach), 'set' (wings set,
// lit: only the raising left)
export function skipTo(room, stage, now = Date.now()) {
  const p = room.puzzle;
  if (!p.started) { p.started = true; room.startedAt = now; }
  for (const [item, at] of Object.entries(p.items)) if (at?.startsWith('p:') || at?.startsWith('f:')) dropHome(p, item);
  for (const t of TARGETS) p.holds[t] = null;
  p.caseOpen = p.hatch = p.atelier = true;
  for (const f of ['filter-red', 'filter-green', 'filter-blue', 'wing-1']) p.items[f] ??= 'case';
  p.items['wing-2'] ??= 'hatch-step';
  p.act = Math.max(p.act, 2);
  if (stage === 'act2') return;
  p.gas = true;
  p.valves.open = darkValves(p);
  p.items['wing-3'] ??= 'pipe-cupboard';
  p.items['pump-handle'] ??= 'pipe-cupboard';
  p.kiln.open = true;
  p.items['filter-violet'] ??= 'kiln-drawer';
  p.items['wing-4'] ??= 'kiln-drawer';
  p.pump.open = true;
  p.glow.drained = true;
  p.glow.pressed = [...p.glow.order];
  p.items['wing-5'] ??= 'pool';
  p.items['wing-6'] ??= 'pool';
  p.stair.open = true;
  p.act = Math.max(p.act, 3);
  if (stage === 'act3') return;
  p.panes.open = true;
  p.items['wing-7'] ??= 'winch-box';
  p.lantern.at = 'down';
  p.lantern.movedAt = now - WINCH_SECONDS * 1000;
  p.items['wing-8'] ??= 'crown';
  p.act = 4;
  if (stage === 'down') return;
  for (const pt of COMPASS) { const w = wingFor(p, pt); p.lantern.slots[pt] = w; p.items[w] = `slot-${pt}`; }
  p.lantern.set = true;
  p.lantern.lit = true;
  p.lantern.litAt = now;
}
