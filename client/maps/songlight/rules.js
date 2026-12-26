// Songlight (map 12): the rules the host runs. Pure logic, no DOM or Three.js, so every puzzle is
// unit tested (test/songlight.test.js). The story and puzzle design are in
// design/maps/12-songlight.md; the words and numbers are in data.js.
//
// State (room.puzzle) is plain JSON, sent to both players after each change:
//   started     the night starts when the second player arrives (Mira's clock starts too)
//   pumps       pumps of the lab tank's bubbler; combs: the comb jellies are lit (for good)
//   glow        { teal, pink, plankton: host ms } each glows until then
//   stars       the brittle stars on the mast are lit (for good)
//   lanternAwake, lantern   Lantern the moon jelly is lit, and who she follows (a player id or null)
//   pipAwake, pip   the same for Pip, her little sister (woken only by Lantern)
//   holds       { prime: { id, since } | null } someone holding the PRIME button
//   valve       the intake wheel's position, 0..11; power: the breaker is reset
//   items[id]   where each thing is: a place, 'p:<player>', 'ground' (with ground[id] = [x, y, z]),
//               'sand' (the hydrophone, dug up), 'mast' (plugged in), or null
//   found, plugged   the hydrophone is dug up / plugged into the mast
//   won         Mira recorded; km: how far away she was
//
// Actions are { action, payload } from a player; act() returns { ok, reason?, ... }.
import { checkDrop } from '../../drop-rules.js';
import {
  ITEMS, CREATURES, REEF, PUMPS, VALVE_STEPS, VALVE_START, VALVE_RIGHT, pressure, VALVE, MAST, BEDS, HYDRO,
  FIND_REACH, NEAR, FLOOR_Y, INSIDE_Y, MIRA_PASS, miraKm, HINTS, roomAt, in2, CLIMB_TO, JELLIES,
} from './data.js';
import { INTRO } from './intro.js';

export const info = Object.freeze({
  id: 'songlight',
  title: 'Songlight',
  look: 'abyss',
  difficulty: 6.5,
  minPlayers: 2,
  maxPlayers: 2,
  minutes: 50,
  intro: INTRO.seconds,
  blurb: 'December, 1997. Tethys Station sits on the sea floor of a calm bay, all its outside lights off for Dark Night, and Mira the humpback is singing her way past at 11:50. A grouper has knocked out the power. The two of you, one inside and one out on the reef, wake the glowing creatures, find the hydrophone and record her song.',
});

export const HOLD_TARGETS = ['prime'];
export const VALVE_REACH = 2.6; // meters from your eyes to the intake wheel
export const MAST_REACH = 2.6;

// Eye positions in the moon pool room, facing north (the engine nook)
const SPAWNS = [[-5.3, FLOOR_Y + 1.6, 3.3], [-2.7, FLOOR_Y + 1.6, 3.3]].map((at) => ({ at, yaw: 0 }));

export function createPuzzle() {
  const items = {};
  for (const [id, it] of Object.entries(ITEMS)) items[id] = it.home;
  return {
    started: false,
    pumps: 0,
    combs: false,
    glow: { teal: 0, pink: 0, plankton: 0 },
    stars: false,
    lanternAwake: false,
    lantern: null,
    pipAwake: false,
    pip: null,
    holds: { prime: null },
    valve: VALVE_START,
    power: false,
    breakerWrong: 0,
    items,
    ground: {},
    found: false,
    plugged: false,
    recordTries: 0,
    won: false,
    wonMinutes: 0,
    km: null,
    hints: {},
    hintCount: 0,
  };
}

const fail = (reason, extra) => ({ ok: false, reason, ...extra });
const holder = (id) => `p:${id}`;
export const heldBy = (p, id) => Object.keys(p.items).find((k) => p.items[k] === holder(id)) ?? null;
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const outside = (pl) => Boolean(pl?.position) && pl.position[1] <= INSIDE_Y;
const roomOf = (pl) => (pl?.position ? roomAt(pl.position) : 'outside');

// Is a light lit right now?
export function lit(p, k, now) {
  if (k === 'combs') return p.combs;
  if (k === 'stars') return p.stars;
  if (k === 'lantern') return p.lanternAwake;
  if (k === 'pip') return p.pipAwake;
  return now < (p.glow[k] ?? 0);
}
export const reefLit = (p, now) => REEF.filter((k) => lit(p, k, now));
// Where a moon jelly is: with whoever she follows, or drifting at home
export function jellyAt(room, k) {
  const p = room.puzzle;
  const f = p[k] ? room.players.get(p[k]) : null;
  if (f?.position && outside(f)) return [f.position[0], f.position[1] + 0.4, f.position[2]];
  return CREATURES[k].at;
}
export const lanternAt = (room) => jellyAt(room, 'lantern');
// A moon jelly lights whatever is near whoever she's following (outside)
const lanternWith = (room, id) => JELLIES.some((k) => room.puzzle[k] === id) && outside(room.players.get(id));

export function elapsedMinutes(room, now) {
  return room.startedAt ? Math.max(0, (now - room.startedAt) / 60000) : 0;
}

// Which puzzles Ines's notes can help with right now
export function availableHints(p) {
  const open = {
    lab: !p.combs,
    intake: !p.power,
    mast: !p.stars,
    hydrophone: !p.plugged,
    pip: !p.pipAwake,
    mira: p.power && p.plugged && !p.won,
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

// The night starts when the second of you arrives
export function onJoin(room, player, now = Date.now()) {
  const p = room.puzzle;
  if (!p.started && room.players.size >= info.minPlayers) {
    p.started = true;
    room.startedAt = now;
  }
}

// A leaving player puts down what they carry, lets go of PRIME, and Lantern drifts home
export function onLeave(room, id, player) {
  const p = room.puzzle;
  const pos = player?.position ?? [CLIMB_TO[0], CLIMB_TO[1] + 1.6, CLIMB_TO[2]];
  for (const [item, where] of Object.entries(p.items)) {
    if (where !== holder(id)) continue;
    p.items[item] = 'ground';
    p.ground[item] = groundAt(pos);
  }
  if (p.holds.prime?.id === id) p.holds.prime = null;
  for (const k of JELLIES) if (p[k] === id) p[k] = null;
}
const r2 = (n) => Math.round(n * 100) / 100;
const groundAt = (eye) => [r2(eye[0]), eye[1] > INSIDE_Y ? FLOOR_Y : 0, r2(eye[2])];

// ---------- Actions ----------
export function act(room, id, action, payload = {}, now = Date.now()) {
  const p = room.puzzle;
  if (p.won && action !== 'hint') return fail('finished');
  const me = room.players.get(id);
  const carrying = heldBy(p, id);
  switch (action) {
    // ----- 1 · The lab tank -----
    case 'pump': {
      if (p.combs) return { ok: true };
      p.pumps++;
      if (p.pumps >= PUMPS) { p.combs = true; return { ok: true, combs: true }; }
      return { ok: true, pumps: p.pumps };
    }

    // ----- 2 · The intake: one holds PRIME inside, one turns the wheel outside -----
    case 'hold-start': {
      if (payload.target !== 'prime') return fail('bad-target');
      if (me?.position && roomOf(me) !== 'engine') return fail('too-far');
      if (p.holds.prime && p.holds.prime.id !== id) return fail('someone-else');
      p.holds.prime = { id, since: now };
      return { ok: true };
    }
    case 'hold-end': {
      if (p.holds.prime?.id !== id) return fail('not-holding');
      p.holds.prime = null;
      return { ok: true };
    }
    case 'turn': {
      const dir = Number(payload.dir);
      if (dir !== 1 && dir !== -1) return fail('bad-turn');
      if (p.power) return fail('powered');
      if (me?.position && (!outside(me) || dist3(me.position, VALVE) > VALVE_REACH)) return fail('too-far');
      if (!lit(p, 'teal', now) && !lanternWith(room, id)) return fail('too-dark');
      if (!p.holds.prime) return fail('not-primed');
      const next = p.valve + dir;
      if (next < 0 || next >= VALVE_STEPS) return fail('stop');
      p.valve = next;
      return { ok: true, valve: next };
    }
    case 'breaker': {
      if (p.power) return { ok: true };
      if (me?.position && roomOf(me) !== 'engine') return fail('too-far');
      if (p.valve !== VALVE_RIGHT) { p.breakerWrong++; return fail('low-pressure', { changed: true, needle: pressure(p.valve) }); }
      p.power = true;
      p.holds.prime = null;
      return { ok: true, fresh: true };
    }

    // ----- Carrying things (one each) -----
    case 'take': {
      const item = String(payload.item);
      if (!(item in p.items)) return fail('no-such-item');
      if (carrying) return fail('hands-full', { carrying });
      const at = p.items[item];
      if (!['galley', 'ground', 'sand'].includes(at)) return fail('cant-take');
      p.items[item] = holder(id);
      delete p.ground[item];
      return { ok: true, item };
    }
    case 'drop': {
      if (!carrying) return fail('empty-handed');
      p.items[carrying] = 'ground';
      p.ground[carrying] = checkDrop(payload.at, me?.position) ?? groundAt(me?.position ?? [CLIMB_TO[0], CLIMB_TO[1] + 1.6, CLIMB_TO[2]]);
      return { ok: true, item: carrying };
    }

    // ----- The creatures: hum to the anemones and to Lantern -----
    case 'hum': {
      const who = String(payload.who);
      if (!['teal', 'pink', 'lantern', 'pip'].includes(who)) return fail('no-one-to-hum-to');
      if (me?.position && !outside(me)) return fail('inside');
      const at = JELLIES.includes(who) ? jellyAt(room, who) : CREATURES[who].at;
      if (me?.position && flat(me.position, at) > NEAR) return fail('too-far');
      if (who === 'pip' && !p.pipAwake) {
        // she only wakes when Lantern is right by her, and not for whoever Lantern is with
        if (!p.lanternAwake || flat(lanternAt(room), at) > NEAR) return fail('pip-asleep');
        if (p.lantern === id) return fail('pip-shy');
      }
      if (JELLIES.includes(who)) {
        const fresh = !p[`${who}Awake`];
        p[`${who}Awake`] = true;
        p[who] = id;
        return { ok: true, who, fresh };
      }
      p.glow[who] = now + CREATURES[who].lasts * 1000;
      return { ok: true, who };
    }

    // ----- 3 · The mast: feed the brittle stars (by Lantern's light) -----
    case 'feed': {
      if (p.stars) return { ok: true };
      if (carrying !== 'tin') return fail('no-pellets');
      if (me?.position && (!outside(me) || flat(me.position, MAST) > MAST_REACH)) return fail('too-far');
      if (!lanternWith(room, id)) return fail('too-dark');
      p.stars = true;
      p.items.tin = null; // the stars eat the lot
      return { ok: true, fresh: true };
    }

    // ----- 4 · The plankton beds and the hydrophone -----
    case 'stir': {
      const pos = me?.position;
      if (pos && (!outside(me) || !in2(BEDS, [pos[0], pos[2]]))) return fail('not-in-beds');
      p.glow.plankton = now + CREATURES.plankton.lasts * 1000;
      if (!p.found && pos && Math.hypot(pos[0] - HYDRO[0], pos[2] - HYDRO[1]) <= FIND_REACH) {
        p.found = true;
        p.items.hydrophone = 'sand';
        return { ok: true, found: true };
      }
      return { ok: true, found: false };
    }
    case 'plug': {
      if (p.plugged) return { ok: true };
      if (carrying !== 'hydrophone') return fail('no-hydrophone');
      if (me?.position && (!outside(me) || flat(me.position, MAST) > MAST_REACH)) return fail('too-far');
      if (!p.stars) return fail('too-dark');
      p.plugged = true;
      p.items.hydrophone = 'mast';
      return { ok: true, fresh: true };
    }

    // ----- 5 · Mira: all six reef lights at once, then RECORD -----
    case 'record': {
      if (me?.position && roomOf(me) !== 'lab') return fail('too-far');
      if (!p.power) return fail('no-power');
      if (!p.plugged) return fail('no-signal');
      const on = reefLit(p, now);
      if (on.length < REEF.length) { p.recordTries++; return fail('dim', { changed: true, on }); }
      const minutes = elapsedMinutes(room, now);
      p.won = true;
      p.wonMinutes = minutes;
      p.km = miraKm(minutes);
      room.escapedAt = now;
      return { ok: true, won: true, km: p.km };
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
// stage: 'lab' (the comb jellies lit), 'power' (also the breaker reset), 'mast' (also Lantern
// and Pip awake and the brittle stars fed), 'signal' (also the hydrophone plugged in)
export function skipTo(room, stage, now = Date.now()) {
  const p = room.puzzle;
  p.started = true;
  room.startedAt = room.startedAt ?? now;
  p.combs = true; p.pumps = PUMPS;
  if (stage === 'lab') return;
  p.valve = VALVE_RIGHT; p.power = true;
  if (stage === 'power') return;
  p.lanternAwake = true; p.stars = true; p.items.tin = null; p.pipAwake = true;
  if (stage === 'mast') return;
  p.found = true; p.plugged = true; p.items.hydrophone = 'mast';
}

export { MIRA_PASS };
