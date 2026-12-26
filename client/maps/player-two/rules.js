// Player Two (map 2): the rules the host runs. Pure logic, no DOM or Three.js, so every
// puzzle is unit tested (test/player-two.test.js). The story and the puzzle design are in
// design/maps/02-player-two.md; the words and answers are in data.js.
//
// State (room.puzzle) is plain JSON, sent to every player after each change:
//   act        1 (lockdown, split by floor) → 2 (lockdown lifted) → 3 (Sector 8 compiled)
//   started    the clock starts when the second player arrives
//   items[id]  where each carryable thing is: a place name, 'p:<playerId>' when someone
//              carries it, or null while it's still hidden
//   ...one field per puzzle (see createPuzzle)
//
// Actions are { action, payload } from a player; act() returns { ok, reason?, ... }.
import {
  SPRITE_ANSWER, BLANK_SPRITE, SPRITE_SIZE, SWITCH_ANSWER, CLAW_COLS, CLAW_ROWS, CLAW_PRIZE, CLAW_SECONDS,
  TOKENS_PER_REFILL, PASSWORD, DISK_ORDER, KEYS_SECONDS, FIELD, FIELD_START, HEARTS, MOVES, ITEMS,
  HINT_PUZZLES, diskById,
} from './data.js';
import { INTRO } from './intro.js';

export const info = Object.freeze({
  id: 'player-two',
  title: 'Player Two',
  look: 'pixel',
  difficulty: 7,
  minPlayers: 2,
  maxPlayers: 6,
  minutes: 45,
  intro: INTRO.seconds,
  blurb: 'Locked in the Pixel Palace on closing night. Rebuild the secret last level of STARFALL and play it together.',
});

// Eye positions (feet + 1.6 m). Act 1 splits the team between the arcade and the lab upstairs.
export const LAB_FLOOR = 3.4;
const SPAWNS = {
  arcade: [[0, 1.6, 2.0], [1.1, 1.6, 2.3], [-1.1, 1.6, 2.3]], // clear of the prize counter (z 3.15 on)
  lab: [[0, LAB_FLOOR + 1.6, 1.8], [1, LAB_FLOOR + 1.6, 2.4], [-1, LAB_FLOOR + 1.6, 2.4]],
};
export const HOLD_TARGETS = ['key-lab', 'key-arcade'];
export const TUBE_ENDS = { arcade: 'tube-arcade', lab: 'tube-lab' };
// Places things can be taken from
const TAKE_FROM = new Set(['lost-found', 'shelf-top', 'tube-arcade', 'tube-lab', 'disk-tray', 'claw-chute', 'core-pedestal', 'devkit']);

export function createPuzzle() {
  const items = {};
  for (const [id, item] of Object.entries(ITEMS)) items[id] = ['disk-ship', 'disk-music', 'disk-stars'].includes(id) ? null : item.home;
  return {
    act: 1,
    started: false,
    items,
    sprite: BLANK_SPRITE,
    tube: false, // powered once Player Two is drawn
    switchPanel: false, // the switch key is in: marquees lit downstairs
    switches: '00000000',
    lockdown: true,
    stairs: false, // the stair door (opens with the lockdown, or if a floor empties)
    coinDoor: false,
    tokens: 0,
    claw: { x: 0, z: 0, until: 0, by: null },
    zaps: 0,
    starfall: 'lockdown', // lockdown → attract (after the lockdown) → scores (a token in) → sector8
    stars: false,
    drive: [], // disks loaded into MAXINE, in order
    compiled: false,
    holds: Object.fromEntries(HOLD_TARGETS.map((t) => [t, null])),
    keysTurned: false,
    seats: { 1: null, 2: null },
    ship: { x: FIELD_START[0], y: FIELD_START[1], hearts: HEARTS, check: [...FIELD_START], crashes: 0 },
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
export const clawActive = (puzzle, now) => puzzle.claw.until > 0 && now <= puzzle.claw.until;
const fail = (reason, extra) => ({ ok: false, reason, ...extra });
const backTo = (item) => (ITEMS[item].disk ? 'disk-tray' : ITEMS[item].home);

// Which puzzles HELP.EXE can help with right now
export function availableHints(p) {
  const gotDisk = (d) => p.items[`disk-${d}`] !== null;
  const keyIn = { switch: p.switchPanel, coin: p.coinDoor };
  const open = {
    sprite: !p.tube,
    search: p.tube && (!keyIn.switch || !keyIn.coin),
    switches: p.switchPanel && p.lockdown,
    claw: p.act >= 2 && !gotDisk('music'),
    core: p.act >= 2 && p.items['disk-lives'] === 'core-pedestal',
    highscore: p.act >= 2 && !p.stars,
    order: p.act >= 2 && gotDisk('music') && p.stars && !p.compiled,
    keys: p.compiled && !p.keysTurned,
    sector8: p.keysTurned && !p.won,
  };
  return HINT_PUZZLES.filter((h) => open[h.id]).map((h) => h.id);
}

// ---------- Joining and leaving ----------
// Players alternate floors during the lockdown: whichever floor has fewer people
export function spawn(room, player) {
  const p = room.puzzle;
  const count = (side) => [...room.players.values()].filter((o) => o.id !== player.id && o.side === side).length;
  const side = p.stairs || count('arcade') <= count('lab') ? 'arcade' : 'lab';
  player.side = side;
  player.rotationY = 0; // facing north: the cabinets downstairs, MAXINE upstairs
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

// Whatever a leaving player carried goes back; their holds, seat and claw go too
export function onLeave(room, id) {
  const p = room.puzzle;
  for (const [item, at] of Object.entries(p.items)) if (at === holder(id)) p.items[item] = backTo(item);
  for (const t of HOLD_TARGETS) if (p.holds[t]?.id === id) p.holds[t] = null;
  for (const s of [1, 2]) if (p.seats[s] === id) p.seats[s] = null;
  if (p.claw.by === id) p.claw = { ...p.claw, until: 0, by: null };
  // During the lockdown, if everyone on one floor has gone, the others could never get there:
  // MAXINE opens the stairs
  if (!p.stairs && room.players.size > 0) {
    const sides = new Set([...room.players.values()].map((o) => o.side));
    if (!sides.has('arcade') || !sides.has('lab')) { p.stairs = true; p.stairsGaveWay = true; }
  }
}

// ---------- Actions ----------
export function act(room, id, action, payload = {}, now = Date.now()) {
  const p = room.puzzle;
  if (p.won && action !== 'hint') return fail('finished');
  const carrying = heldBy(p, id);
  switch (action) {
    // ----- Act 1 -----
    case 'sprite': {
      if (p.tube) return fail('already-drawn');
      const bits = String(payload.bits ?? '');
      if (!/^[01]+$/.test(bits) || bits.length !== SPRITE_SIZE * SPRITE_SIZE) return fail('bad-sprite');
      p.sprite = bits;
      if (bits !== SPRITE_ANSWER) return fail('wrong-sprite', { wrong: [...bits].filter((b, i) => b !== SPRITE_ANSWER[i]).length });
      p.tube = true;
      return { ok: true };
    }
    case 'take': {
      const item = String(payload.item);
      if (!(item in p.items)) return fail('no-such-item');
      if (carrying) return fail('hands-full', { carrying });
      const at = p.items[item];
      if (!TAKE_FROM.has(at)) return fail('cant-take');
      if (at === 'core-pedestal' && p.lockdown) return fail('locked');
      p.items[item] = holder(id);
      return { ok: true, item };
    }
    case 'put-back': {
      if (!carrying) return fail('empty-hands');
      p.items[carrying] = backTo(carrying);
      return { ok: true, item: carrying };
    }
    case 'put': return put(room, id, carrying, String(payload.place), now);

    case 'set-switches': {
      if (!p.switchPanel) return fail('panel-locked');
      if (!p.lockdown) return fail('already-open');
      const bits = String(payload.bits ?? '');
      if (!/^[01]{8}$/.test(bits)) return fail('bad-switches');
      p.switches = bits;
      if (bits !== SWITCH_ANSWER) return fail('wrong-switches');
      liftLockdown(p);
      return { ok: true };
    }
    case 'refill': {
      if (!p.coinDoor) return fail('coin-door-locked');
      if (p.tokens > 0) return fail('still-tokens', { tokens: p.tokens });
      p.tokens = TOKENS_PER_REFILL;
      return { ok: true, tokens: p.tokens };
    }

    // ----- Act 2 -----
    case 'claw-start': {
      if (p.lockdown) return fail('out-of-order');
      if (p.items['disk-music'] !== null) return fail('claw-empty');
      if (clawActive(p, now)) return fail(p.claw.by === id ? 'already-playing' : 'someone-else');
      if (p.tokens <= 0) return fail('no-tokens');
      p.tokens--;
      p.claw = { x: 0, z: 0, until: now + CLAW_SECONDS * 1000, by: id };
      return { ok: true, tokens: p.tokens };
    }
    case 'claw-move': {
      if (!clawActive(p, now)) return fail('claw-idle');
      if (p.claw.by !== id) return fail('someone-else');
      const dx = Math.sign(Number(payload.dx) || 0), dz = Math.sign(Number(payload.dz) || 0);
      p.claw = { ...p.claw, x: Math.max(0, Math.min(CLAW_COLS - 1, p.claw.x + dx)), z: Math.max(0, Math.min(CLAW_ROWS - 1, p.claw.z + dz)) };
      return { ok: true, x: p.claw.x, z: p.claw.z };
    }
    case 'claw-drop': {
      // Allowed a moment after time runs out: the operator's screen drops it automatically
      if (!(p.claw.until > 0 && now <= p.claw.until + 3000)) return fail('claw-idle');
      if (p.claw.by !== id) return fail('someone-else');
      const won = p.claw.x === CLAW_PRIZE.x && p.claw.z === CLAW_PRIZE.z;
      p.claw = { ...p.claw, until: 0, by: null };
      if (won) p.items['disk-music'] = 'claw-chute';
      return { ok: true, won, x: p.claw.x, z: p.claw.z };
    }
    case 'zap': {
      if (p.lockdown) return fail('locked');
      p.zaps++;
      return { ok: true };
    }
    case 'starfall-token': {
      if (p.lockdown) return fail('lockdown');
      if (p.starfall !== 'attract') return fail(p.starfall === 'scores' ? 'already-on' : 'busy');
      if (p.tokens <= 0) return fail('no-tokens');
      p.tokens--;
      p.starfall = 'scores';
      return { ok: true, tokens: p.tokens };
    }
    case 'password': {
      if (p.lockdown) return fail('lockdown');
      if (p.stars) return fail('already-open');
      const word = String(payload.word ?? '').trim().toUpperCase();
      if (word !== PASSWORD) return fail('wrong-password');
      p.stars = true;
      p.items['disk-stars'] = 'devkit';
      return { ok: true };
    }

    // ----- Act 3 -----
    case 'hold-start': {
      const target = String(payload.target);
      if (!HOLD_TARGETS.includes(target)) return fail('bad-target');
      if (!p.compiled) return fail('not-yet');
      if (p.keysTurned) return fail('already-turned');
      if (p.holds[target] && p.holds[target].id !== id) return fail('someone-else');
      for (const t of HOLD_TARGETS) if (p.holds[t]?.id === id) p.holds[t] = null; // one key at a time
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
    case 'keys-check': {
      if (p.keysTurned) return fail('already-turned');
      const [a, b] = HOLD_TARGETS.map((t) => p.holds[t]);
      if (!a || !b || a.id === b.id) return fail('need-two');
      const since = Math.max(a.since, b.since);
      if (now - since < KEYS_SECONDS * 1000 - 300) return fail('keep-holding', { left: KEYS_SECONDS * 1000 - (now - since) });
      p.keysTurned = true;
      p.starfall = 'sector8';
      for (const t of HOLD_TARGETS) p.holds[t] = null;
      return { ok: true };
    }
    case 'seat': {
      const seat = Number(payload.seat);
      if (seat !== 1 && seat !== 2) return fail('bad-seat');
      if (!p.keysTurned) return fail('not-yet');
      if (p.seats[seat] && p.seats[seat] !== id) return fail('seat-taken');
      const other = seat === 1 ? 2 : 1;
      if (p.seats[other] === id) p.seats[other] = null; // one stick each
      p.seats[seat] = id;
      return { ok: true, seat };
    }
    case 'unseat': {
      let left = false;
      for (const s of [1, 2]) if (p.seats[s] === id) { p.seats[s] = null; left = true; }
      return left ? { ok: true } : fail('not-seated');
    }
    case 'fly': return fly(room, id, String(payload.dir), now);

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
function put(room, id, carrying, place, now) {
  const p = room.puzzle;
  if (!carrying) return fail('empty-hands');
  switch (place) {
    case 'tube-arcade':
    case 'tube-lab': {
      if (!p.tube) return fail('tube-off');
      const other = place === 'tube-arcade' ? 'tube-lab' : 'tube-arcade';
      if (itemAt(p, other)) return fail('tube-full');
      p.items[carrying] = other; // whoosh: it arrives at the other end
      return { ok: true, to: other };
    }
    case 'switch-panel':
      if (carrying !== 'switch-key') return fail('wrong-item');
      p.items['switch-key'] = 'switch-panel';
      p.switchPanel = true;
      return { ok: true };

    case 'coin-door':
      if (carrying !== 'coin-key') return fail('wrong-item');
      p.items['coin-key'] = 'coin-door';
      p.coinDoor = true;
      p.tokens = TOKENS_PER_REFILL;
      return { ok: true, tokens: p.tokens };

    case 'disk-tray':
      if (!ITEMS[carrying].disk) return fail('wrong-item');
      p.items[carrying] = 'disk-tray';
      return { ok: true };

    case 'drive': {
      const disk = ITEMS[carrying].disk;
      if (!disk) return fail('wrong-item');
      if (p.compiled) return fail('already-compiled');
      if (DISK_ORDER[p.drive.length] !== disk) {
        // LOAD ERROR: MAXINE spits everything back into the tray
        for (const d of [...p.drive, disk]) p.items[diskById(d).item] = 'disk-tray';
        p.drive = [];
        return { ok: true, ejected: true };
      }
      p.items[carrying] = 'drive';
      p.drive = [...p.drive, disk];
      if (p.drive.length === DISK_ORDER.length) {
        p.compiled = true;
        p.act = 3;
        return { ok: true, compiled: true };
      }
      return { ok: true, loaded: p.drive.length };
    }
    default:
      return fail('bad-place');
  }
}

// Sector 8: one step of the ship. P1 steers left/right, P2 up/down, and both must be seated.
function fly(room, id, dir, now) {
  const p = room.puzzle;
  const move = MOVES[dir];
  if (!move) return fail('bad-move');
  if (!p.keysTurned) return fail('not-yet');
  if (!p.seats[1] || !p.seats[2]) return fail('need-two');
  const [dx, dy, seat] = move;
  if (p.seats[seat] !== id) return fail('other-stick', { seat });
  const x = p.ship.x + dx, y = p.ship.y + dy;
  if (y < 0 || y >= FIELD.length || x < 0 || x >= FIELD[0].length) return fail('edge');
  const cell = FIELD[y][x];
  if (cell === '#') {
    const hearts = p.ship.hearts - 1;
    if (hearts <= 0) { // FREE PLAY: back to the very start
      p.ship = { x: FIELD_START[0], y: FIELD_START[1], hearts: HEARTS, check: [...FIELD_START], crashes: p.ship.crashes + 1 };
      return { ok: true, crash: true, gameOver: true };
    }
    p.ship = { ...p.ship, x: p.ship.check[0], y: p.ship.check[1], hearts, crashes: p.ship.crashes + 1 };
    return { ok: true, crash: true, hearts };
  }
  p.ship = { ...p.ship, x, y, check: cell === '*' ? [x, y] : p.ship.check };
  if (cell === '8') {
    p.won = true;
    p.starfall = 'credits';
    room.escapedAt = now;
    return { ok: true, won: true };
  }
  return { ok: true, checkpoint: cell === '*' };
}

// The switches are right: the stairs and the Dark Core open, the SHIP disk ejects, and the
// arcade wakes up
function liftLockdown(p) {
  p.lockdown = false;
  p.stairs = true;
  p.act = Math.max(p.act, 2);
  if (p.starfall === 'lockdown') p.starfall = 'attract';
  p.items['disk-ship'] ??= 'disk-tray';
}

// ---------- Testing aid: jump to a later point with everything before it done ----------
// stage: 'act2' (lockdown lifted), 'act3' (all four disks loaded), 'sector8' (keys turned)
export function skipTo(room, stage, now = Date.now()) {
  const p = room.puzzle;
  if (!p.started) { p.started = true; room.startedAt = now; }
  p.sprite = SPRITE_ANSWER;
  p.tube = true;
  p.items['switch-key'] = 'switch-panel';
  p.switchPanel = true;
  p.items['coin-key'] = 'coin-door';
  if (!p.coinDoor) { p.coinDoor = true; p.tokens = TOKENS_PER_REFILL; }
  p.switches = SWITCH_ANSWER;
  if (p.lockdown) liftLockdown(p);
  if (stage === 'act2') return;
  p.items['disk-music'] = 'drive';
  p.items['disk-ship'] = 'drive';
  p.items['disk-stars'] = 'drive';
  p.items['disk-lives'] = 'drive';
  p.stars = true;
  p.starfall = 'scores';
  p.drive = [...DISK_ORDER];
  p.compiled = true;
  p.act = 3;
  if (stage === 'act3') return;
  p.keysTurned = true;
  p.starfall = 'sector8';
}
