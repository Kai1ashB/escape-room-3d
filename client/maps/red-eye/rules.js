// Red-Eye (map 15): the rules the host runs. Pure logic, no DOM or Three.js, so every puzzle is
// unit tested (test/red-eye.test.js). The story and puzzles are in design/maps/15-red-eye.md; the
// places and words are in data.js.
//
// State (room.puzzle) is plain JSON, sent to everyone after each change:
//   items[id]     where each thing is: 'mags', 'reader' (the card, in the hatch's reader),
//                 'toolkit', 'aft' (the T-handle, in the aft hatch), 'bag' (the chart case, in
//                 Winnie's suitcase), 'table' (on the cockpit's chart table), 'flightbag',
//                 'yoke' (the approach chart, clipped on the captain's yoke), 'p:<player>',
//                 'ground' (with ground[id] = [x, y, z])
//   hatchFwd, hatchAft   the floor hatches are open
//   breakers      codes of popped breakers pushed back in; breakerTrips: times the bank tripped
//   fuel          pump and crossfeed switches; fuelUsed / fuelAt: fuel burned up to fuelAt
//   open          containers opened in the forward hold
//   adf, vhf      the radios' frequencies; fix: our square marked; fixTries: wrong squares
//   bagOpen       the captain's flight bag; bagTries
//   mcp           the autopilot panel (nav, crs, hdg, alt, baro); flaps; autobrake
//   pulls         when each main gear handle was last pulled; mains, nose: gear down
//   seats         player id -> seat id (braced)
//   appTries, won, wonFuel
import { checkDrop } from '../../drop-rules.js';
import {
  ITEMS, SEATS, BUSY, SIT_REACH, BRACE_REACH, POPPED, NEEDED, SYSTEM, FUEL_START, LEAK_RATE, PUMPS, VALVES, FUEL_START_CONFIG,
  CONTAINERS, containerAt, WINNIE_BAG, ADF_MIN, ADF_MAX, FIX, HEADING, HEADING_SLACK, APPROACH, FLAP_STOPS, AUTOBRAKE_STOPS, BAG_CODE,
  GEAR_WINDOW, MCP_START, MAGS, HATCH_FWD, HATCH_AFT, TOOLKIT, GEAR_HANDLES, NOSE_HANDLE, COCKPIT, FLIGHT_BAG, NEAR, BREAKER_WALL,
  HINTS, roomAt,
} from './data.js';
import { INTRO } from './intro.js';

export const info = Object.freeze({
  id: 'red-eye',
  title: 'Red-Eye',
  look: 'cabin',
  difficulty: 10,
  minPlayers: 4,
  maxPlayers: 10,
  minutes: 90,
  intro: INTRO.seconds,
  blurb: 'Aurora Air 88, Halifax to Lisbon, 2:14 a.m., somewhere over the North Atlantic. Lightning hits the nose, fumes knock both pilots out cold (they\'re asleep on oxygen, and they\'ll be fine), and the fuel is leaking. You\'re the volunteers. Find what you need all over a double-deck airliner, from the cockpit to the cargo holds, and get the autopilot to land you on Kestrel Island. The hardest map in the game.',
});

export const HOLD_TARGETS = [];

// Eye positions in economy's two aisles, facing the nose: everyone gets up out of their seats
const SPAWNS = [];
for (let i = 0; i < 5; i++) for (const x of [-1.45, 1.45]) SPAWNS.push({ at: [x, 1.6, 2 + i * 1.6], yaw: 0 });

export function createPuzzle() {
  return {
    started: false,
    items: { card: 'mags', thandle: 'toolkit', chartcase: 'bag', approach: 'flightbag' },
    ground: {},
    hatchFwd: false,
    hatchAft: false,
    breakers: [],
    breakerTrips: 0,
    waits: { bank: 0, square: 0, bag: 0 }, // after a wrong try, the next one waits until this (host ms)
    fuel: { ...FUEL_START_CONFIG },
    fuelUsed: 0,
    fuelAt: null,
    leakFixedAt: null,
    open: [],
    adf: 250,
    vhf: 118.0,
    fix: false,
    fixTries: 0,
    bagOpen: false,
    bagTries: 0,
    mcp: { ...MCP_START },
    flaps: 0,
    autobrake: 'OFF',
    pulls: { left: 0, right: 0 },
    mains: false,
    nose: false,
    gearTries: 0,
    seats: {},
    app: [],
    appTries: 0,
    won: false,
    wonFuel: 0,
    hints: {},
    hintCount: 0,
  };
}

export const WAIT = { bank: 15, square: 10, bag: 15 }; // seconds: the bank cools down, Winnie checks the lines, the lock's wheels stick
const fail = (reason, extra) => ({ ok: false, reason, ...extra });
const holder = (id) => `p:${id}`;
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const r2 = (n) => Math.round(n * 100) / 100;
export const heldBy = (p, id) => Object.keys(p.items).find((k) => p.items[k] === holder(id)) ?? null;
export const powered = (p, sys) => p.breakers.includes(SYSTEM[sys]);
export const allBreakers = (p) => Object.keys(NEEDED).every((c) => p.breakers.includes(c));
export const gearDown = (p) => p.mains && p.nose;
export const headingOk = (hdg) => Math.abs(((hdg - HEADING + 540) % 360) - 180) <= HEADING_SLACK;

// ----- Fuel -----
// Each engine is fed by its own main pump, or by the center tank through its open crossfeed
export const engineFed = (f, i) => f[`m${i}`] || (f[`x${i}`] && (f.c1 || f.c2));
export function fuelStatus(f) {
  const out = [];
  for (let i = 1; i <= 4; i++) if (!engineFed(f, i)) out.push(`ENG ${i} FUEL PRESS LOW`);
  if (f.m4) out.push('FUEL LEAK CONTINUES');
  if (f.x1 || f.x2 || f.x3) out.push('FUEL IMBALANCE');
  return out;
}
export const leakFixed = (p) => fuelStatus(p.fuel).length === 0;
const rate = (p) => (leakFixed(p) ? 1 : LEAK_RATE);
// Minutes of fuel left (it can go below zero: the reserve tanks)
export function fuelLeft(room, now) {
  const p = room.puzzle;
  if (!room.startedAt || p.fuelAt == null) return FUEL_START;
  const at = p.won ? p.fuelAt : now;
  return FUEL_START - p.fuelUsed - (Math.max(0, at - p.fuelAt) / 60000) * rate(p);
}
function settle(room, now) {
  const p = room.puzzle;
  if (p.fuelAt == null) return;
  p.fuelUsed = r2(p.fuelUsed + (Math.max(0, now - p.fuelAt) / 60000) * rate(p));
  p.fuelAt = now;
}

// What APP is waiting for (empty: ready)
export function appMissing(room) {
  const p = room.puzzle;
  const out = [];
  if (!powered(p, 'apB')) return ['AUTOPILOT B OFF'];
  if (!leakFixed(p)) out.push('FUEL LEAK');
  if (!p.fix) out.push('POSITION UNKNOWN');
  else if (!headingOk(p.mcp.hdg)) out.push('OFF COURSE');
  if (!powered(p, 'ils') || p.mcp.nav !== APPROACH.nav) out.push('NO ILS SIGNAL');
  if (p.mcp.crs !== APPROACH.crs) out.push('COURSE ≠ RUNWAY');
  if (p.mcp.baro !== APPROACH.baro) out.push('CHECK BARO');
  if (p.mcp.alt !== APPROACH.alt) out.push('ALT ≠ INTERCEPT');
  if (p.flaps !== APPROACH.flaps) out.push('FLAPS');
  if (p.autobrake !== APPROACH.autobrake) out.push('AUTOBRAKE');
  if (!gearDown(p)) out.push('GEAR NOT DOWN');
  if (!cabinSecure(room)) out.push('CABIN NOT SECURE');
  return out;
}
// Everyone on board is braced in a seat
export function cabinSecure(room) {
  const p = room.puzzle;
  for (const pl of room.players.values()) {
    const s = SEATS[p.seats[pl.id]];
    if (!s) return false;
    if (pl.position && (flat(pl.position, s.at) > BRACE_REACH || Math.abs(pl.position[1] - 1.6 - s.at[1]) > 0.8)) return false;
  }
  return room.players.size > 0;
}
export const seatTaken = (p, seat, except) => BUSY.includes(seat) || Object.entries(p.seats).some(([id, s]) => s === seat && id !== except);

// Which puzzles Mags can help with right now
export function availableHints(p) {
  const open = {
    start: !p.hatchFwd,
    breakers: p.hatchFwd && !allBreakers(p),
    leak: powered(p, 'xfeed') && !leakFixed(p),
    bag: p.items.chartcase !== 'table',
    fix: p.items.chartcase === 'table' && !p.fix,
    heading: p.fix && !headingOk(p.mcp.hdg),
    flightbag: !p.bagOpen || p.items.approach === 'flightbag',
    atis: p.bagOpen && p.mcp.baro !== APPROACH.baro,
    gear: !gearDown(p),
    approach: gearDown(p) && p.fix && !p.won,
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
export function onJoin(room, player, now = Date.now()) {
  const p = room.puzzle;
  if (!p.started && room.players.size >= info.minPlayers) {
    p.started = true;
    room.startedAt = now;
    p.fuelAt = now;
  }
}
// A leaving volunteer puts down what they carry, and gets out of their seat
export function onLeave(room, id, player) {
  const p = room.puzzle;
  delete p.seats[id];
  const pos = player?.position ?? [1.45, 1.6, 2];
  for (const [item, where] of Object.entries(p.items)) {
    if (where !== holder(id)) continue;
    p.items[item] = 'ground';
    p.ground[item] = groundAt(pos);
  }
}
const deckFloor = (eyeY) => (eyeY > 3.6 ? 2.9 : eyeY < -0.3 ? -2.4 : 0); // from an eye height
const floorOf = (y) => (y > 2.5 ? 2.9 : y < -0.2 ? -2.4 : 0); // from a thing's height
const groundAt = (eye) => [r2(eye[0]), deckFloor(eye[1]), r2(eye[2])];

// ---------- Actions ----------
export function act(room, id, action, payload = {}, now = Date.now()) {
  const p = room.puzzle;
  if (p.won && action !== 'hint') return fail('finished');
  const me = room.players.get(id);
  const pos = me?.position;
  const where = pos ? roomAt(pos) : null;
  // too far from a thing at `at` (eye heights compared by deck)
  const far = (at, reach = NEAR) => Boolean(pos) && (flat(pos, at) > reach || deckFloor(pos[1]) !== floorOf(at[1]));
  const carrying = heldBy(p, id);
  switch (action) {
    // ----- Carrying things (one each) -----
    case 'take': {
      const item = String(payload.item);
      if (!ITEMS[item]) return fail('no-such-item');
      if (carrying) return fail('hands-full', { carrying });
      const at = p.items[item];
      if (at === 'mags') { if (far(MAGS, 3)) return fail('too-far'); }
      else if (at === 'toolkit') { if (far(TOOLKIT, 2.6)) return fail('too-far'); }
      else if (at === 'bag') {
        if (!p.open.includes(WINNIE_BAG)) return fail('cant-take');
        if (far(containerAt(WINNIE_BAG), 2.6)) return fail('too-far');
      } else if (at === 'flightbag') {
        if (!p.bagOpen) return fail('locked');
        if (far(FLIGHT_BAG, 2.6)) return fail('too-far');
      } else if (at === 'table') { if (far(COCKPIT.chartTable, 2.6)) return fail('too-far'); }
      else if (at === 'yoke') { if (far(COCKPIT.yoke, 2.6)) return fail('too-far'); }
      else if (at === 'ground') { if (pos && p.ground[item] && far(p.ground[item], 2.6)) return fail('too-far'); }
      else return fail('cant-take');
      p.items[item] = holder(id);
      delete p.ground[item];
      return { ok: true, item };
    }
    case 'drop': {
      if (!carrying) return fail('empty-handed');
      p.items[carrying] = 'ground';
      p.ground[carrying] = checkDrop(payload.at, pos) ?? groundAt(pos ?? [1.45, 1.6, 2]);
      return { ok: true, item: carrying };
    }
    // put the chart case on the chart table, the approach chart on the yoke
    case 'place': {
      const spot = String(payload.spot);
      const want = { table: 'chartcase', yoke: 'approach' }[spot];
      if (!want) return fail('no-such-thing');
      if (carrying !== want) return fail('not-that');
      if (far(spot === 'table' ? COCKPIT.chartTable : COCKPIT.yoke, 2.6)) return fail('too-far');
      p.items[want] = spot;
      return { ok: true, item: want, spot };
    }

    // ----- The floor hatches -----
    case 'hatch': {
      const which = payload.which === 'aft' ? 'aft' : 'fwd';
      if (which === 'fwd') {
        if (p.hatchFwd) return { ok: true };
        if (carrying !== 'card') return fail('no-card');
        if (far(HATCH_FWD, 2.2)) return fail('too-far');
        p.hatchFwd = true;
        p.items.card = 'reader';
        return { ok: true, which, fresh: true };
      }
      if (p.hatchAft) return { ok: true };
      if (carrying !== 'thandle') return fail('no-tool');
      if (far(HATCH_AFT, 2.2)) return fail('too-far');
      p.hatchAft = true;
      p.items.thandle = 'aft';
      return { ok: true, which, fresh: true };
    }

    // ----- The breaker wall -----
    case 'breaker': {
      const code = String(payload.code);
      if (pos && (where !== 'bay' || Math.abs(pos[0] - BREAKER_WALL.x) > 2.2)) return fail('too-far');
      if (!POPPED.includes(code)) return fail(/^[A-H]([1-9]|10)$/.test(code) ? 'already-in' : 'no-such-thing');
      if (p.breakers.includes(code)) { p.breakers = p.breakers.filter((c) => c !== code); return { ok: true, code, out: true }; }
      if (now < p.waits.bank) return fail('bank-hot', { left: p.waits.bank - now });
      if (!NEEDED[code]) {
        p.waits.bank = now + WAIT.bank * 1000;
        p.breakers = [];
        p.breakerTrips++;
        return fail('tripped', { changed: true, code });
      }
      p.breakers.push(code);
      return { ok: true, code, in: true };
    }

    // ----- The fuel panel (overhead in the cockpit) -----
    case 'fuel': {
      const sw = String(payload.switch);
      if (!PUMPS.includes(sw) && !VALVES.includes(sw)) return fail('no-such-thing');
      if (pos && where !== 'cockpit') return fail('too-far');
      if (VALVES.includes(sw) && !powered(p, 'xfeed')) return fail('no-xfeed');
      const was = leakFixed(p);
      settle(room, now);
      p.fuel[sw] = !p.fuel[sw];
      if (!was && leakFixed(p)) p.leakFixedAt = now;
      if (was && !leakFixed(p)) p.leakFixedAt = null;
      return { ok: true, switch: sw, on: p.fuel[sw], fixed: !was && leakFixed(p) };
    }
    case 'fuelcheck': {
      if (pos && where !== 'cockpit') return fail('too-far');
      const status = fuelStatus(p.fuel);
      return { ok: true, status: status.length ? status : ['FUEL CONFIG OK'] };
    }

    // ----- The forward hold's containers -----
    case 'container': {
      const c = String(payload.id);
      if (!CONTAINERS[c]) return fail('no-such-thing');
      if (far(containerAt(c), 2.6)) return fail('too-far');
      if (p.open.includes(c)) p.open = p.open.filter((x) => x !== c); else p.open.push(c);
      return { ok: true, id: c, open: p.open.includes(c) };
    }

    // ----- The radios -----
    case 'adf': {
      if (pos && where !== 'cockpit') return fail('too-far');
      if (!powered(p, 'adf')) return fail('no-adf');
      const khz = Math.round(Number(payload.khz));
      if (!Number.isFinite(khz)) return fail('bad-number');
      p.adf = Math.max(ADF_MIN, Math.min(ADF_MAX, khz));
      return { ok: true, khz: p.adf };
    }
    case 'vhf': {
      if (pos && where !== 'cockpit') return fail('too-far');
      const mhz = Math.round(Number(payload.mhz) * 40) / 40;
      if (!Number.isFinite(mhz)) return fail('bad-number');
      p.vhf = Math.max(118, Math.min(136.975, +mhz.toFixed(3)));
      return { ok: true, mhz: p.vhf };
    }

    // ----- Winnie's chart: mark our square -----
    case 'fix': {
      if (p.items.chartcase !== 'table') return fail('no-chart');
      if (pos && where !== 'cockpit') return fail('too-far');
      const sq = String(payload.square ?? '').toUpperCase();
      if (!/^[A-J]([1-9]|10)$/.test(sq)) return fail('no-such-thing');
      if (p.fix) return { ok: true, square: FIX };
      if (now < p.waits.square) return fail('winnie-busy', { left: p.waits.square - now });
      if (sq !== FIX) { p.fixTries++; p.waits.square = now + WAIT.square * 1000; return fail('wrong-square', { changed: true, square: sq }); }
      p.fix = true;
      return { ok: true, square: sq, fresh: true };
    }

    // ----- The captain's flight bag -----
    case 'bagcode': {
      if (p.bagOpen) return { ok: true };
      if (far(FLIGHT_BAG, 2.6)) return fail('too-far');
      const code = String(payload.code ?? '').replace(/\D/g, '');
      if (now < p.waits.bag) return fail('bag-stuck', { left: p.waits.bag - now });
      if (code !== BAG_CODE) { p.bagTries++; p.waits.bag = now + WAIT.bag * 1000; return fail('wrong-code', { changed: true }); }
      p.bagOpen = true;
      return { ok: true, fresh: true };
    }

    // ----- The autopilot panel, flaps, autobrake -----
    case 'mcp': {
      if (pos && where !== 'cockpit') return fail('too-far');
      if (!powered(p, 'apB')) return fail('no-ap');
      const field = String(payload.field);
      let v = Number(payload.value);
      if (!Number.isFinite(v)) return fail('bad-number');
      if (field === 'nav') v = Math.max(108, Math.min(117.95, Math.round(v * 20) / 20));
      else if (field === 'crs' || field === 'hdg') v = ((Math.round(v) % 360) + 360) % 360;
      else if (field === 'alt') v = Math.max(0, Math.min(41000, Math.round(v / 100) * 100));
      else if (field === 'baro') v = Math.max(940, Math.min(1060, Math.round(v)));
      else return fail('no-such-thing');
      p.mcp[field] = +v.toFixed(2);
      const turned = field === 'hdg' && headingOk(v);
      return { ok: true, field, value: p.mcp[field], turned, toKestrel: turned && p.fix };
    }
    case 'flaps': {
      if (pos && where !== 'cockpit') return fail('too-far');
      const v = Number(payload.value);
      if (!FLAP_STOPS.includes(v)) return fail('no-such-thing');
      if (!powered(p, 'flaps')) return fail('no-flaps');
      p.flaps = v;
      return { ok: true, value: v };
    }
    case 'autobrake': {
      if (pos && where !== 'cockpit') return fail('too-far');
      const v = AUTOBRAKE_STOPS.find((s) => String(s) === String(payload.value));
      if (v === undefined) return fail('no-such-thing');
      p.autobrake = v;
      return { ok: true, value: v };
    }

    // ----- The gear: both mains together, then the nose -----
    case 'gear': {
      const handle = String(payload.handle);
      const at = handle === 'nose' ? NOSE_HANDLE : GEAR_HANDLES[handle];
      if (!at) return fail('no-such-thing');
      if (far(at, 1.6) || (pos && handle !== 'nose' && Math.sign(pos[0]) !== Math.sign(at[0]))) return fail('too-far');
      if (!powered(p, 'gearAlt')) return fail('no-gear-power');
      if (handle === 'nose') {
        if (p.nose) return { ok: true };
        if (!p.mains) { p.gearTries++; return fail('mains-first', { changed: true }); }
        p.nose = true;
        return { ok: true, handle, down: true };
      }
      if (p.mains) return { ok: true };
      const other = handle === 'left' ? 'right' : 'left';
      if (p.pulls[other] && now - p.pulls[other] <= GEAR_WINDOW) {
        p.mains = true;
        p.pulls = { left: 0, right: 0 };
        return { ok: true, handle, mains: true };
      }
      if (p.pulls[other]) p.gearTries++;
      p.pulls[handle] = now;
      p.pulls[other] = 0;
      return { ok: true, handle, half: true };
    }

    // ----- Seats -----
    case 'sit': {
      const seat = String(payload.seat);
      const s = SEATS[seat];
      if (!s) return fail('no-such-thing');
      if (seatTaken(p, seat, id)) return fail('seat-taken');
      if (pos && (flat(pos, s.at) > SIT_REACH + (s.pilot ? 0.6 : 0) || Math.abs(deckFloor(pos[1]) - s.at[1]) > 0.5)) return fail('too-far');
      p.seats[id] = seat;
      return { ok: true, seat };
    }
    case 'stand': {
      if (!p.seats[id]) return { ok: true };
      delete p.seats[id];
      return { ok: true, stood: true };
    }

    // ----- APP: the autoland -----
    case 'app': {
      if (!SEATS[p.seats[id]]?.pilot) return fail('not-pilot');
      const missing = appMissing(room);
      p.app = missing;
      if (missing.length) { p.appTries++; return fail('not-ready', { changed: true, missing }); }
      settle(room, now);
      p.won = true;
      p.wonFuel = Math.round(fuelLeft(room, now));
      room.escapedAt = now;
      return { ok: true, won: true };
    }

    case 'hint': {
      const puzzle = String(payload.puzzle);
      if (!availableHints(p).includes(puzzle) && !(p.hints[puzzle] > 0)) return fail('no-hint');
      const used = p.hints[puzzle] ?? 0;
      if (used >= 3) return { ok: true, puzzle, level: 3 };
      p.hints[puzzle] = used + 1;
      p.hintCount++;
      return { ok: true, puzzle, level: used + 1 };
    }
  }
  return fail('unknown-action');
}

// ---------- Testing aid: jump to a later point with everything before it done ----------
// stage: 'below' (the galley hatch open), 'power' (the breakers too), 'fuel' (the leak stopped),
// 'fix' (the chart case on the table, the square marked, heading set), 'charts' (the approach
// chart on the yoke, the MCP, flaps and autobrake set), 'gear' (the gear down: only seats and APP left)
export function skipTo(room, stage, now = Date.now()) {
  const p = room.puzzle;
  p.started = true;
  room.startedAt = room.startedAt ?? now;
  p.fuelAt = p.fuelAt ?? now;
  p.hatchFwd = true; p.items.card = 'reader';
  if (stage === 'below') return;
  p.breakers = Object.keys(NEEDED);
  if (stage === 'power') return;
  settle(room, now);
  Object.assign(p.fuel, { m4: false, x4: true, c1: true });
  p.leakFixedAt = now;
  if (stage === 'fuel') return;
  p.open = [...new Set([...p.open, WINNIE_BAG])];
  p.items.chartcase = 'table';
  p.fix = true;
  p.mcp.hdg = HEADING;
  if (stage === 'fix') return;
  p.bagOpen = true; p.items.approach = 'yoke';
  Object.assign(p.mcp, { nav: APPROACH.nav, crs: APPROACH.crs, alt: APPROACH.alt, baro: APPROACH.baro });
  p.flaps = APPROACH.flaps; p.autobrake = APPROACH.autobrake;
  p.vhf = APPROACH.atis;
  if (stage === 'charts') return;
  p.hatchAft = true; p.items.thandle = 'aft';
  p.mains = true; p.nose = true;
}
