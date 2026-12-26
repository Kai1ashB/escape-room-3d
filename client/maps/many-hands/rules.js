// Many Hands (map 11): the rules the host runs. Pure logic, no DOM or Three.js, so every puzzle is
// unit tested (test/many-hands.test.js). The story and puzzle design are in
// design/maps/11-many-hands.md; the words and answers are in data.js.
//
// State (room.puzzle) is plain JSON, sent to every player after each change:
//   started     the visit starts when the fourth player arrives (the rain clock starts too)
//   gate        the Hall's gate is open (the lintel's three counts are set)
//   items[id]   where each thing is: a place, 'p:<player>', 'm:<monkey>', 'seat:<trade>',
//               'ground' (with ground[id] = [x, z]), 'box', or null while it doesn't exist yet
//   sulks       { monkey: host ms } a monkey offered the wrong thing sulks out of reach
//   shakes      shakes of the mango tree since the last mango fell
//   gates       { b..k: open? } the terrace gates; awake: the water came out even
//   water       the last try: { overflow, short, brim, until } (until: the basins have drained)
//   seats       { trade: player id } who sits where at the council table
//   council     the table turned (the right eight sat down); box: the Gift Box is open
//   gifted      all three gifts are in the box; won: everyone is back across the ford
//
// Actions are { action, payload } from a player; act() returns { ok, reason?, ... }.
import { checkDrop } from '../../drop-rules.js';
import {
  GATE, BOX, toHands, fromHands, ITEMS, GIFTS, MONKEYS, SULK_SECONDS, SHAKES, GATES, OPEN_ANSWER,
  WATER_WAIT, fillResult, TRADES, HAND_SEATS, SITTERS, RULES, FINISH, AREAS, PARROT_WALL, WELL, TREE,
  RAIN_MINUTES, HINTS, inBox, areaAt, seatAt,
} from './data.js';
import { INTRO } from './intro.js';

export const info = Object.freeze({
  id: 'many-hands',
  title: 'Many Hands',
  look: 'ruins',
  difficulty: 8,
  minPlayers: 4,
  maxPlayers: 10,
  minutes: RAIN_MINUTES,
  intro: INTRO.seconds,
  blurb: 'June, 1972. Win Marlowe was seven when her family opened the Gift Box in the Hall of Many Hands. Sixty years on, her knee won\'t take the jungle, so she waits at the ford with lemonade while you count in hands, bargain with monkeys and share out the water. Back before the three o\'clock rain!',
});

export const HOLD_TARGETS = [];
export const OFFER_REACH = 2.0; // meters from your eyes to a monkey to hand it something
export const SEAT_REACH = 1.6;

// Eye positions (feet + 1.6 m) in the courtyard, facing the gate (north)
const SPAWNS = [
  [-1.2, 18.6], [1.2, 18.6], [-2.6, 19.8], [0, 19.8], [2.6, 19.8],
  [-1.3, 21.0], [1.3, 21.0], [-3.8, 18.4], [3.8, 18.4], [0, 17.4],
].map(([x, z]) => ({ at: [x, 1.6, z], yaw: 0 }));

export function createPuzzle() {
  const items = {};
  for (const [id, it] of Object.entries(ITEMS)) items[id] = it.home;
  for (const [m, mk] of Object.entries(MONKEYS)) items[mk.holds] = `m:${m}`;
  return {
    started: false,
    gate: false,
    gateWrong: 0,
    items,
    ground: {},
    sulks: {},
    trades: 0,
    shakes: 0,
    bucket: false, // the well bucket is up (with the bead in it, the first time)
    gates: Object.fromEntries(GATES.map((g) => [g, true])), // all open, the drain too
    awake: false,
    water: null,
    waterWrong: 0,
    seats: Object.fromEntries(TRADES.filter((t) => !HAND_SEATS.includes(t)).map((t) => [t, null])),
    council: false,
    councilWrong: 0,
    box: false,
    boxWrong: 0,
    gifted: false,
    won: false,
    wonMinutes: 0,
    hints: {},
    hintCount: 0,
  };
}

const fail = (reason, extra) => ({ ok: false, reason, ...extra });
const holder = (id) => `p:${id}`;
export const heldBy = (p, id) => Object.keys(p.items).find((k) => p.items[k] === holder(id)) ?? null;
export const monkeyHas = (p, m) => Object.keys(p.items).find((k) => p.items[k] === `m:${m}`) ?? null;
export const handsPlaced = (p) => HAND_SEATS.filter((t) => p.items[`hand-${t}`] === `seat:${t}`);
export const sitters = (p) => Object.keys(p.seats).filter((t) => p.seats[t]);
export const seatOf = (p, id) => Object.keys(p.seats).find((t) => p.seats[t] === id) ?? null;
export const giftsIn = (p) => GIFTS.filter((g) => p.items[g] === 'box');
const posOf = (pl) => (pl?.position ? [pl.position[0], pl.position[2]] : null);
// Where a dropped thing lands: [x, z, eye height of whoever put it down] (the client rests it on
// the surface under that eye, so things put down on a table stay on the table)
const r2 = (v) => Math.round(v * 100) / 100;
const groundSpot = (pl, at) => (Number.isFinite(pl?.position?.[1]) ? [r2(at[0]), r2(at[1]), r2(pl.position[1])] : [r2(at[0]), r2(at[1])]);
const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const validHands = (v) => Array.isArray(v) && v.length === 2 && v.every((n) => Number.isInteger(n) && n >= 0 && n <= 4);

// ---------- The rain clock ----------
export function elapsedMinutes(room, now) {
  return room.startedAt ? Math.max(0, (now - room.startedAt) / 60000) : 0;
}
// How wet you got: 'dry' before three, 'damp' in the first quarter hour of rain, then 'soaked'
export function weather(minutes) {
  if (minutes < RAIN_MINUTES) return 'dry';
  return minutes < RAIN_MINUTES + 15 ? 'damp' : 'soaked';
}

// Which puzzles Win can help with right now
export function availableHints(p) {
  const hands = HAND_SEATS.every((t) => ['p:', 'seat:', 'ground'].some((s) => String(p.items[`hand-${t}`]).startsWith(s)));
  const open = {
    gate: !p.gate,
    monkeys: p.gate && !hands,
    water: p.gate && !p.awake,
    council: p.awake && !p.council,
    box: p.council && !p.gifted,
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

// Win only sends you off once there are four of you: the clock starts then
export function onJoin(room, player, now = Date.now()) {
  const p = room.puzzle;
  if (!p.started && room.players.size >= info.minPlayers) {
    p.started = true;
    room.startedAt = now;
  }
}

// Whatever a leaving player carried is put down where they stood; they get up from their seat
export function onLeave(room, id, player) {
  const p = room.puzzle;
  const at = posOf(player) ?? [0, 16];
  for (const [item, where] of Object.entries(p.items)) {
    if (where !== holder(id)) continue;
    p.items[item] = 'ground';
    p.ground[item] = groundSpot(player, at);
  }
  for (const t of Object.keys(p.seats)) if (p.seats[t] === id) p.seats[t] = null;
}

// ---------- Actions ----------
// Places you can pick things up from (and where things lie until then)
const TAKE_FROM = new Set(['basket', 'tree', 'parrots', 'bucket', 'ground']);

export function act(room, id, action, payload = {}, now = Date.now()) {
  const p = room.puzzle;
  if (p.won && action !== 'hint') return fail('finished');
  const me = room.players.get(id);
  const carrying = heldBy(p, id);
  switch (action) {
    // ----- The gate: count the lintel's fruit, in hands -----
    case 'gate': {
      if (p.gate) return { ok: true };
      const dials = payload.dials;
      if (!Array.isArray(dials) || dials.length !== GATE.length || !dials.every(validHands)) return fail('incomplete');
      if (!dials.every((d, i) => fromHands(d) === GATE[i])) {
        p.gateWrong++;
        return fail('wrong-count', { changed: true, right: dials.filter((d, i) => fromHands(d) === GATE[i]).length });
      }
      p.gate = true;
      return { ok: true, fresh: true };
    }

    // ----- Carrying things (one each) -----
    case 'take': {
      const item = String(payload.item);
      if (!(item in p.items)) return fail('no-such-item');
      if (carrying) return fail('hands-full', { carrying });
      const at = p.items[item];
      if (!TAKE_FROM.has(at)) return fail('cant-take');
      p.items[item] = holder(id);
      delete p.ground[item];
      return { ok: true, item };
    }
    case 'drop': {
      if (!carrying) return fail('empty-handed');
      const at = posOf(me) ?? [0, 16];
      if (ITEMS[carrying].home === 'basket' && inBox(FINISH, at)) p.items[carrying] = 'basket';
      else { p.items[carrying] = 'ground'; p.ground[carrying] = groundSpot(me, at); const spot = checkDrop(payload.at, me?.position); if (spot) p.ground[carrying] = [spot[0], spot[2], r2(me.position[1]), spot[1]]; }
      return { ok: true, item: carrying };
    }
    // Hand what you carry to someone else (they must have their hands free)
    case 'give': {
      const to = String(payload.to);
      const other = room.players.get(to);
      if (!other || to === id) return fail('no-one');
      if (!carrying) return fail('empty-handed');
      if (heldBy(p, to)) return fail('their-hands-full');
      const a = me?.position, b = other.position;
      if (a && b && dist3(a, b) > 3) return fail('too-far');
      p.items[carrying] = holder(to);
      return { ok: true, item: carrying, to };
    }

    // ----- The monkeys: a swap for the right kind of thing -----
    case 'offer': {
      const m = String(payload.monkey);
      const mk = MONKEYS[m];
      if (!mk) return fail('no-monkey');
      if (!carrying) return fail('empty-handed');
      if (me?.position && dist3(me.position, [mk.at[0], mk.at[1] + 0.4, mk.at[2]]) > OFFER_REACH) return fail('too-far');
      if (now < (p.sulks[m] ?? 0)) return fail('sulking', { left: p.sulks[m] - now });
      if (ITEMS[carrying].kind !== mk.wants) {
        p.sulks[m] = now + SULK_SECONDS * 1000;
        return fail('not-wanted', { changed: true, left: SULK_SECONDS * 1000, item: carrying });
      }
      const theirs = monkeyHas(p, m);
      p.items[carrying] = `m:${m}`;
      if (theirs) p.items[theirs] = holder(id);
      p.trades++;
      return { ok: true, gave: carrying, got: theirs };
    }

    // ----- The grove -----
    case 'whistle': {
      if (carrying !== 'whistle') return fail('no-whistle');
      const at = me?.position;
      if (at && Math.hypot(at[0] - PARROT_WALL[0], at[2] - PARROT_WALL[2]) > 5) return fail('no-parrots');
      if (p.items.feather !== null) return { ok: true, feather: false };
      p.items.feather = 'parrots';
      return { ok: true, feather: true };
    }
    case 'shake': {
      const at = me?.position;
      if (at && Math.hypot(at[0] - TREE[0], at[2] - TREE[2]) > 3) return fail('too-far');
      if (p.items.mango !== null) return { ok: true, mango: false, ripe: false };
      p.shakes++;
      if (p.shakes < SHAKES) return { ok: true, mango: false, shakes: p.shakes };
      p.shakes = 0;
      p.items.mango = 'tree';
      return { ok: true, mango: true };
    }
    // The dry well's bucket: wind it up and whatever glints at the bottom comes with it
    case 'bucket': {
      const at = me?.position;
      if (at && Math.hypot(at[0] - WELL[0], at[2] - WELL[2]) > 3) return fail('too-far');
      if (p.bucket) return { ok: true };
      p.bucket = true;
      if (p.items.bead === 'well') p.items.bead = 'bucket';
      return { ok: true, fresh: true };
    }

    // ----- The water terraces -----
    case 'flip': {
      const g = String(payload.gate);
      if (!GATES.includes(g)) return fail('bad-gate');
      if (!p.gate) return fail('closed');
      if (p.awake) return fail('awake');
      p.gates[g] = !p.gates[g];
      return { ok: true, gate: g, open: p.gates[g] };
    }
    case 'spring': {
      if (!p.gate) return fail('closed');
      if (p.awake) return { ok: true };
      if (p.water && now < p.water.until) return fail('draining', { left: p.water.until - now });
      const open = GATES.filter((g) => p.gates[g]);
      const r = fillResult(open);
      if (r.ok) {
        p.awake = true;
        p.water = { ok: true, until: 0 };
        return { ok: true, fresh: true };
      }
      p.waterWrong++;
      p.water = { overflow: r.overflow, short: r.short, brim: Boolean(r.brim), drain: r.drain > 0, until: now + WATER_WAIT * 1000 };
      return fail('uneven', { changed: true, ...p.water });
    }

    // ----- The council table -----
    case 'place-hand': {
      const seat = String(payload.seat);
      if (!HAND_SEATS.includes(seat)) return fail('no-socket');
      if (!carrying?.startsWith('hand-')) return fail('no-hand');
      if (carrying !== `hand-${seat}`) return fail('wrong-socket', { item: carrying });
      p.items[carrying] = `seat:${seat}`;
      return { ok: true, ...councilCheck(p) };
    }
    case 'sit': {
      const seat = String(payload.seat);
      if (!(seat in p.seats)) return fail('no-seat');
      if (p.council) return fail('done');
      if (p.seats[seat] && p.seats[seat] !== id) return fail('taken');
      const at = posOf(me);
      if (at) {
        const [sx, sz] = seatAt(TRADES.indexOf(seat));
        if (Math.hypot(at[0] - sx, at[1] - sz) > SEAT_REACH + 0.6) return fail('too-far');
      }
      const was = seatOf(p, id);
      if (was) p.seats[was] = null;
      p.seats[seat] = id;
      return { ok: true, seat, ...councilCheck(p) };
    }
    case 'stand': {
      const was = seatOf(p, id);
      if (was) p.seats[was] = null;
      return { ok: true, seat: was };
    }

    // ----- The Gift Box -----
    case 'box': {
      if (!p.council) return fail('sunk');
      if (p.box) return { ok: true };
      const dials = payload.dials;
      if (!Array.isArray(dials) || dials.length !== BOX.length || !dials.every(validHands)) return fail('incomplete');
      if (!dials.every((d, i) => fromHands(d) === BOX[i])) { p.boxWrong++; return fail('wrong-code', { changed: true }); }
      p.box = true;
      return { ok: true, fresh: true };
    }
    case 'put-gift': {
      if (!p.box) return fail('shut');
      if (!carrying) return fail('empty-handed');
      if (!GIFTS.includes(carrying)) return fail('not-a-gift', { item: carrying });
      p.items[carrying] = 'box';
      if (giftsIn(p).length === GIFTS.length) p.gifted = true;
      return { ok: true, item: carrying, gifted: p.gifted };
    }

    // ----- Home: everyone across the ford for Win's photo -----
    case 'photo': {
      if (!p.gifted) return fail('not-yet');
      const out = [...room.players.values()].filter((pl) => { const at = posOf(pl); return !at || !inBox(FINISH, at); });
      if (out.length) return fail('missing', { out: out.length });
      p.won = true;
      room.escapedAt = now;
      p.wonMinutes = elapsedMinutes(room, now);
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

// Once the Hall is awake and all four stone hands are home, eight at the table: does the
// seating keep the four carved rules? Right: the table turns. Wrong: it shudders.
function councilCheck(p) {
  if (p.council) return {};
  const sat = sitters(p);
  if (!p.awake || handsPlaced(p).length < HAND_SEATS.length || sat.length !== SITTERS.length) return {};
  const present = new Set([...HAND_SEATS, ...sat]);
  const broken = RULES.filter((r) => !r.keep(present)).length;
  if (broken) { p.councilWrong++; return { shudder: true, broken }; }
  p.council = true;
  for (const t of Object.keys(p.seats)) p.seats[t] = null; // everyone stands as the table turns
  return { council: true };
}

// ---------- Testing aid: jump to a later point with everything before it done ----------
// stage: 'hall' (the gate open), 'hands' (also every stone hand in its seat), 'awake' (also the
// water even), 'council' (also the table turned), 'box' (also the box open)
export function skipTo(room, stage, now = Date.now()) {
  const p = room.puzzle;
  p.started = true;
  room.startedAt = room.startedAt ?? now;
  p.gate = true;
  if (stage === 'hall') return;
  for (const t of HAND_SEATS) p.items[`hand-${t}`] = `seat:${t}`;
  if (stage === 'hands') return;
  for (const g of GATES) p.gates[g] = OPEN_ANSWER.includes(g);
  p.awake = true;
  if (stage === 'awake') return;
  p.council = true;
  if (stage === 'council') return;
  p.box = true;
}

export { toHands, fromHands, areaAt, AREAS };
