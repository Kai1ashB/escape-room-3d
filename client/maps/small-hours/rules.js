// Small Hours (map 7): the rules the host runs. Pure logic, no DOM or Three.js, so every puzzle
// is unit tested (test/small-hours.test.js). The story and the puzzle design are in
// design/maps/07-small-hours.md; the words and answers are in data.js.
//
// Made to be played alone: nothing needs two people at once. The dawn starts coming as soon as
// the first figure wakes. State (room.puzzle) is plain JSON, sent to every player after each change:
//   act        1 (the desk) → 2 (the floor: the elevator has gone down) → 3 (the chest is open)
//   items[id]  where each carryable thing is: a place name, 'p:<playerId>' when someone
//              carries it, or null while it doesn't exist yet
//   zoetrope   the frame in each of the drum's eight slots (null: empty)
//   lift       { open: the code's been pressed, at: 'top' | 'bottom', movedAt }
//   press      { lump, at } while the sugar sets
//   flips      the marble run's four flippers (false left, true right)
//   points     { p1, p2 }; turns: how far the Night Mail's key is wound
//   house      Gull Cottage's spots: spot → piece (a piece that's carried isn't in it)
//   testRun / trainRun / machine   the last go of each, for everyone to watch
//   inside     the players in the chest
//
// Actions are { action, payload } from a player; act() returns { ok, reason?, ... }. A failure
// that still changes the room (the machine stopping somewhere) says changed: true.
import {
  LIFT_BUTTONS, LIFT_CODE, FRAME_IDS, LUMPS, SET_SECONDS, FLIPPERS, FLIPPER_START, runPath, runSings,
  POINTS, POINT_IDS, MAX_TURNS, trainRun, ROOMS, SPOTS, SPOT_IDS, PIECES, HOUSE_START, roomRight,
  machineSeconds, MACHINE_SECONDS, ITEMS, HIDDEN_ITEMS, HINT_PUZZLES, FRAMES, PHOTOS, RIGHT_YEAR,
} from './data.js';
import { INTRO } from './intro.js';

export const info = Object.freeze({
  id: 'small-hours',
  title: 'Small Hours',
  look: 'clay',
  difficulty: 7,
  minPlayers: 1,
  maxPlayers: 6,
  minutes: 40,
  intro: INTRO.seconds,
  blurb: 'You\'re the clay figures a girl made on the night before moving day. Fix her gran\'s toys, set them all off at once and get into the one box that\'s coming along before dawn. Great alone, better with friends.',
});

// Everyone wakes on the desk in a row by the lamp, facing the room (eye positions: feet + 1.6)
const DESK_TOP = 6;
// (between the zoetrope and the desk's edge, clear of both)
const SPAWNS = [[-13.7, -10.0], [-13.7, -9.1], [-13.7, -8.2], [-12.9, -10.0], [-12.9, -9.1], [-12.9, -8.2]].map(([x, z]) => [x, DESK_TOP + 1.6, z]);
export const HOLD_TARGETS = [];
// Places that hold one thing each
const SINGLE = new Set(['press', 'engine', 'perch', ...SPOT_IDS]);
// Places things can be taken from
const TAKE_FROM = new Set(['lamp-base', 'lump-1', 'lump-2', 'lump-3', 'sill', 'bed', 'desk', 'floor', 'set', 'chest', ...SINGLE]);

export function createPuzzle() {
  const items = {};
  for (const [id, item] of Object.entries(ITEMS)) items[id] = HIDDEN_ITEMS.includes(id) ? null : item.home;
  const house = {};
  for (const [spot, piece] of Object.entries(HOUSE_START)) house[spot] = piece;
  return {
    act: 1,
    started: false,
    items,
    dropped: {}, // where a thing you set down lies: id -> [x, y, z]
    zoetrope: Array(FRAME_IDS.length).fill(null),
    lift: { open: false, at: 'top', movedAt: 0 },
    press: null,
    flips: [...FLIPPER_START],
    points: Object.fromEntries(POINT_IDS.map((k) => [k, POINTS[k].start])),
    turns: 0,
    house,
    testRun: null,
    trainRun: null,
    machine: null,
    runs: 0,
    chestOpen: false,
    inside: [],
    won: false,
    hints: {},
    hintCount: 0,
  };
}

// ---------- Small helpers ----------
const holder = (id) => `p:${id}`;
export const heldBy = (puzzle, playerId) => Object.keys(puzzle.items).find((k) => puzzle.items[k] === holder(playerId)) ?? null;
export const itemAt = (puzzle, place) => Object.keys(puzzle.items).find((k) => puzzle.items[k] === place) ?? null;
const fail = (reason, extra) => ({ ok: false, reason, ...extra });
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const houseRooms = (p) => Object.fromEntries(ROOMS.map((r) => [r, roomRight(p.house, r)]));
const busy = (p, now) => p.machine && now < p.machine.at + p.machine.seconds * 1000;

// Which puzzles Pip can help with right now
export function availableHints(p) {
  const floor = p.act >= 2;
  const open = {
    lift: !p.lift.open,
    key: !p.items['sugar-key'],
    run: floor && !p.chestOpen,
    train: floor && !p.chestOpen,
    cottage: floor && !p.chestOpen,
    gull: floor && p.items.gull !== 'perch',
    machine: floor && !p.chestOpen,
    chest: p.chestOpen && !p.won,
  };
  return HINT_PUZZLES.filter((h) => open[h.id]).map((h) => h.id);
}

// What the machine does with things as they are: how far the marble gets and why it stops
export function runMachine(p) {
  const path = runPath(p.flips);
  if (!runSings(path)) return { stop: 'run', path };
  if (p.items['sugar-key'] !== 'engine') return { stop: 'train', path, train: { stop: 'no-key', reached: 0 } };
  const train = trainRun(p.points, p.turns);
  if (train.stop !== 'cottage') return { stop: 'train', path, train };
  if (p.items.gull !== 'perch') return { stop: 'gull', path, train };
  for (const room of ROOMS) if (!roomRight(p.house, room)) return { stop: room, path, train };
  return { stop: 'latch', path, train, open: true };
}

// ---------- Joining and leaving ----------
export function spawn(room, player) {
  const others = [...room.players.values()].filter((o) => o.id !== player.id).length;
  player.rotationY = -Math.PI / 2; // facing east, out over the room
  return [...SPAWNS[others % SPAWNS.length]];
}

// The night starts as soon as anyone wakes
export function onJoin(room, player, now = Date.now()) {
  const p = room.puzzle;
  if (!p.started) {
    p.started = true;
    room.startedAt = now;
  }
}

// Whatever a leaving player carried goes back (into the house, for a piece of furniture: to
// its first free spot); if everyone left is in the chest, that's the end
export function onLeave(room, id, now = Date.now()) {
  const p = room.puzzle;
  for (const [item, at] of Object.entries(p.items)) if (at === holder(id)) dropHome(p, item);
  p.inside = p.inside.filter((x) => x !== id);
  checkWin(room, now);
}
function dropHome(p, item) {
  delete p.dropped[item];
  if (PIECES.includes(item)) {
    const home = ITEMS[item].home;
    const room = ROOMS.find((r) => SPOTS[r].includes(home));
    const spot = [home, ...SPOTS[room], ...SPOT_IDS].find((s) => !p.house[s]);
    p.house[spot] = item;
    p.items[item] = spot;
    return;
  }
  p.items[item] = item.startsWith('sugar-') ? 'press-tray' : ITEMS[item].home;
}

function checkWin(room, now) {
  const p = room.puzzle;
  if (p.won || !p.chestOpen || p.items.pip !== 'chest' || busy(p, now)) return false;
  const ids = [...room.players.keys()];
  if (ids.length === 0 || !ids.every((x) => p.inside.includes(x))) return false;
  p.won = true;
  room.escapedAt = now;
  return true;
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
      if (!at || !(TAKE_FROM.has(at) || at === 'press-tray')) return fail('cant-take');
      if (at === 'press' && p.press) return fail('setting'); // the lid's down: wait
      if (SPOT_IDS.includes(at)) delete p.house[at];
      delete p.dropped[item];
      p.items[item] = holder(id);
      return { ok: true, item };
    }
    case 'put-back': {
      if (!carrying) return fail('empty-hands');
      dropHome(p, carrying);
      return { ok: true, item: carrying };
    }
    case 'put':
      return put(room, p, id, carrying, String(payload.place), now, payload);

    // ----- Act 1 · Lamp-light -----
    case 'zoetrope': {
      const order = Array.isArray(payload.order) ? payload.order.map((x) => (x === null ? null : String(x))) : [];
      if (order.length !== FRAME_IDS.length) return fail('bad-order');
      const placed = order.filter(Boolean);
      if (!placed.every((f) => FRAME_IDS.includes(f)) || new Set(placed).size !== placed.length) return fail('bad-order');
      p.zoetrope = order;
      return { ok: true };
    }
    case 'lift-code': {
      if (p.lift.open) return fail('already-open');
      const buttons = Array.isArray(payload.buttons) ? payload.buttons.map(String) : [];
      if (buttons.length !== LIFT_CODE.length || !buttons.every((b) => LIFT_BUTTONS.includes(b))) return fail('bad-code');
      if (buttons.join() !== LIFT_CODE.join()) return fail('wrong-code');
      p.lift.open = true;
      return { ok: true };
    }
    case 'lift': {
      if (!p.lift.open) return fail('locked');
      const to = payload.to === 'bottom' || payload.to === 'top' ? payload.to : p.lift.at === 'top' ? 'bottom' : 'top';
      if (to === p.lift.at) return fail('already-there');
      if (now - p.lift.movedAt < LIFT_SECONDS * 1000) return fail('moving');
      p.lift.at = to;
      p.lift.movedAt = now;
      if (to === 'bottom' && p.act === 1) p.act = 2;
      return { ok: true, to };
    }
    case 'pour': {
      const lump = itemAt(p, 'press');
      if (!lump || !LUMPS[lump]) return fail('no-lump');
      if (p.press) return fail('setting');
      p.press = { lump, at: now };
      return { ok: true, lump };
    }
    case 'open-press': {
      if (!p.press) return fail('nothing-setting');
      if (now - p.press.at < SET_SECONDS * 1000 - 300) return fail('still-setting', { left: Math.ceil((p.press.at + SET_SECONDS * 1000 - now) / 1000) });
      const { lump } = p.press;
      const made = LUMPS[lump].makes;
      p.press = null;
      p.items[lump] = ITEMS[lump].home; // back on the desk, dent and all
      if (p.items[made] === null || p.items[made] === 'press-tray') p.items[made] = 'press-tray';
      return { ok: true, made };
    }

    // ----- Act 2 · Gran's toys -----
    case 'flip': {
      const n = Number(payload.n);
      if (!Number.isInteger(n) || n < 0 || n >= FLIPPERS.length) return fail('bad-flipper');
      if (busy(p, now)) return fail('busy');
      p.flips[n] = !p.flips[n];
      return { ok: true, n, right: p.flips[n] };
    }
    case 'test-run': {
      if (busy(p, now)) return fail('busy');
      if (p.testRun && now - p.testRun.at < TEST_SECONDS * 1000) return fail('rolling');
      const path = runPath(p.flips);
      p.testRun = { at: now, n: (p.testRun?.n ?? 0) + 1, bells: path.bells, end: path.end, tracks: path.tracks };
      return { ok: true, bells: path.bells, end: path.end };
    }
    case 'points': {
      const k = String(payload.points);
      if (!POINT_IDS.includes(k)) return fail('bad-points');
      if (busy(p, now)) return fail('busy');
      const opts = POINTS[k].options;
      p.points[k] = opts[(opts.indexOf(p.points[k]) + 1) % opts.length];
      return { ok: true, points: k, to: p.points[k] };
    }
    case 'wind': {
      if (p.items['sugar-key'] !== 'engine') return fail('no-key');
      if (busy(p, now) || (p.trainRun && now - p.trainRun.at < TRAIN_TEST_SECONDS * 1000)) return fail('busy');
      if (p.turns >= MAX_TURNS) return fail('fully-wound');
      p.turns++;
      return { ok: true, turns: p.turns };
    }
    case 'unwind': {
      if (busy(p, now)) return fail('busy');
      p.turns = 0;
      return { ok: true };
    }
    case 'test-train': {
      if (p.items['sugar-key'] !== 'engine') return fail('no-key');
      if (busy(p, now)) return fail('busy');
      if (p.trainRun && now - p.trainRun.at < TRAIN_TEST_SECONDS * 1000) return fail('running');
      if (p.turns <= 0) return fail('not-wound');
      const run = trainRun(p.points, p.turns);
      p.trainRun = { at: now, n: (p.trainRun?.n ?? 0) + 1, points: { ...p.points }, turns: p.turns, ...run };
      p.turns = 0; // the spring's run down
      return { ok: true, ...run };
    }

    // ----- Act 3 · Good night -----
    case 'cord': {
      if (p.chestOpen) return fail('already-open');
      if (busy(p, now)) return fail('busy');
      const result = runMachine(p);
      const seconds = result.open ? MACHINE_SECONDS : stopSeconds(result);
      p.runs++;
      p.machine = { at: now, n: p.runs, seconds, stop: result.stop, bells: result.path.bells, end: result.path.end, tracks: result.path.tracks, train: result.train ?? null, points: { ...p.points }, turns: p.turns };
      p.turns = 0; // the train ran (or tried to): wind it again next time
      if (result.open) {
        p.chestOpen = true;
        p.act = 3;
        return { ok: true, open: true, seconds };
      }
      return fail('stopped', { stop: result.stop, changed: true });
    }
    case 'in-chest': {
      const inside = Boolean(payload.inside);
      const was = p.inside.includes(id);
      if (inside && !p.chestOpen) return fail('shut');
      if (inside && !was) p.inside.push(id);
      if (!inside && was) p.inside = p.inside.filter((x) => x !== id);
      const won = checkWin(room, now);
      return { ok: true, inside, won };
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
export const LIFT_SECONDS = 4; // the elevator's ride
export const TEST_SECONDS = 6; // the spare marble's run
export const TRAIN_TEST_SECONDS = 9; // the empty train there and back
// How long the machine plays before the marble stops at `result.stop` (plus a beat to show it)
function stopSeconds(result) {
  const upTo = { run: 'run', train: 'train', gull: 'wheel', attic: 'attic', bedroom: 'bedroom', kitchen: 'kitchen' }[result.stop];
  return machineSeconds(upTo) + 2.5;
}

// Putting what you carry somewhere
function put(room, p, id, carrying, place, now, payload = {}) {
  if (!carrying) return fail('empty-hands');
  const full = () => itemAt(p, place) !== null;
  if (SPOT_IDS.includes(place)) {
    if (!PIECES.includes(carrying)) return fail('wrong-item');
    if (p.house[place]) return fail('place-full');
    if (busy(p, now)) return fail('busy');
    p.house[place] = carrying;
    p.items[carrying] = place;
    const room_ = ROOMS.find((r) => SPOTS[r].includes(place));
    return { ok: true, spot: place, right: roomRight(p.house, room_), room: room_ };
  }
  switch (place) {
    case 'press':
      if (!LUMPS[carrying]) return fail('wrong-item');
      if (full() || p.press) return fail('place-full');
      p.items[carrying] = 'press';
      return { ok: true };
    case 'engine':
      if (!carrying.startsWith('sugar-')) return fail('wrong-item');
      if (carrying !== 'sugar-key') return fail('wont-fit', { item: carrying });
      p.items['sugar-key'] = 'engine';
      return { ok: true };
    case 'perch':
      if (carrying !== 'gull') return fail('wrong-item');
      p.items.gull = 'perch';
      return { ok: true };
    case 'chest':
      if (!p.chestOpen) return fail('shut');
      p.items[carrying] = 'chest';
      if (carrying === 'pip') checkWin(room, now);
      return { ok: true, won: p.won };
    case 'desk': case 'floor': case 'bed': case 'set': {
      // anything can be set down anywhere, where the player is ('set': on something else than the
      // desk top, the floor or the bed)
      const pos = Array.isArray(payload.at) ? payload.at.slice(0, 3).map(Number) : null, fine = pos?.length === 3 && pos.every(Number.isFinite);
      if (place === 'set' && !fine) return fail('bad-place');
      p.items[carrying] = place;
      if (fine) p.dropped[carrying] = [clamp(pos[0], -16.8, 16.8), clamp(pos[1], 0, 19), clamp(pos[2], -13.8, 13.8)];
      else delete p.dropped[carrying];
      return { ok: true };
    }
    default:
      if (place === ITEMS[carrying]?.home) { p.items[carrying] = place; return { ok: true }; }
      return fail('bad-place');
  }
}

// ---------- Testing aid: jump to a later point with everything before it done ----------
// stage: 'floor' (the elevator open and down, the sugar key made), 'set' (every toy set, the train
// wound: only the cord to pull), 'open' (the chest open: only climbing in left)
export function skipTo(room, stage, now = Date.now()) {
  const p = room.puzzle;
  if (!p.started) { p.started = true; room.startedAt = now; }
  for (const [item, at] of Object.entries(p.items)) if (at?.startsWith('p:')) dropHome(p, item);
  p.lift = { open: true, at: 'bottom', movedAt: 0 };
  p.zoetrope = [...FRAME_IDS].sort((a, b) => FRAME_CAGE[a] - FRAME_CAGE[b]);
  p.items['sugar-key'] = 'engine';
  p.act = Math.max(p.act, 2);
  if (stage === 'floor') return;
  p.flips = [true, false, false, true];
  p.points = { p1: 'bridge', p2: 'cottage' };
  p.turns = 5;
  p.items.gull = 'perch';
  p.house = {};
  for (const piece of PIECES) p.items[piece] = null;
  for (const [spot, piece] of Object.entries(PHOTO_16)) { p.house[spot] = piece; p.items[piece] = spot; }
  if (stage === 'set') return;
  p.machine = { at: now - MACHINE_SECONDS * 1000, n: 1, seconds: MACHINE_SECONDS, stop: 'latch', bells: ['wave', 'moon', 'gull'], end: 'runs-end', tracks: [], train: null, points: { ...p.points }, turns: 5 };
  p.turns = 0;
  p.chestOpen = true;
  p.act = 3;
  p.items.pip = 'bed';
}
const FRAME_CAGE = Object.fromEntries(FRAMES.map((f) => [f.id, f.cage]));
const PHOTO_16 = PHOTOS[RIGHT_YEAR];
