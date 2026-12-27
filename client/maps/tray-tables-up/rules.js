// Tray Tables Up (map 16): the rules the host runs. Pure logic, no DOM or Three.js, so every
// puzzle is unit tested (test/tray-tables-up.test.js). The story and puzzles are in
// design/maps/16-tray-tables-up.md; the places and words are in data.js.
//
// State (room.puzzle) is plain JSON, sent to everyone after each change:
//   phase         'boarding' | 'cruise' | 'descent' | 'landed'
//   bags[id]      where each of the Puffins' bags is packed ({ bin, r, c, rot }) or null (in the pile)
//   binsShut      every bag packed: the bins latch and the aisle is clear
//   items[id]     'chiller', 'pile', 'lav', 'bin' (Pebble, in bin 9L), 'aft' (the napkins),
//                 'p:<player>', 'ground' (with ground[id] = [x, y, z]), 'served' (given away), 'used'
//   doors[id]     { armed, by (who armed or disarmed it), checked }
//   cart, brake   the cart's stop (an index of CART_STOPS) and its brake
//   served        seat -> tray, the special meals handed out
//   sale, bumps   the duty-free sale is done; when the bumps arrive (ms), then bumpsResult
//   boiler        the forward galley's hot water is on
//   napkins       Ray Ruiz got his napkins (only needed after a spill)
//   binOpen, puffinBack   Pebble found in bin 9L, and given back to Mae
//   lav           { lifted, open }: the back lavatory's door
//   cakeLit, pa, birthday   the candle on the cake, the announcement made, the cake delivered
//   faults        the cabin-check faults fixed
//   takeoffAt, descentAt, landedAt, won, fusses, hints, hintCount
import { checkDrop } from '../../drop-rules.js';
import {
  ROWS, SEATS, seatAt, CHILLER, BOILER, PA_HANDSET, DOORS, DOOR_IDS, LAV_DOOR, NAPKINS, PILE_AT, NEAR, SEAT_REACH,
  binAt, PACK_BINS, BIN_ROWS, BIN_COLS, BAGS, BAG_IDS, turned, CART_STOPS, SALE_STOP, MEAL_FOR, SALE_ITEMS,
  CHANGE_USD, RATE, TILL, TILL_VALUE, SATO, MAE, PUFFIN_BIN, BIRTHDAY_SEAT, PA_CHOICES, SPILL_SEAT, BUMPS_MS,
  FAULTS, FAULT_IDS, faultAt, ITEMS, TRAYS, HINTS, AISLE,
} from './data.js';
import { INTRO } from './intro.js';

export const info = Object.freeze({
  id: 'tray-tables-up',
  title: 'Tray Tables Up',
  look: 'crew',
  difficulty: 6.5,
  minPlayers: 2,
  maxPlayers: 6,
  minutes: 50,
  intro: INTRO.seconds,
  blurb: 'Saturday morning, Larkspur Air 214 to the islands: fifty minutes over the sea, every seat full, an under-11 soccer team on board, and you\'re the cabin crew. Pack the bins, arm the doors, find the right meal for every diet, make change in two currencies, track down a lost toy puffin, and keep one big birthday secret until the moment comes. Nothing is wrong with the airplane. Everything is wrong with the service.',
});

export const HOLD_TARGETS = [];

// Eye positions: the first player in the forward galley (facing the cabin), the second in the
// back galley (facing the nose), and so on
const FWD = [[0, -11.6], [-0.9, -12.0], [0.9, -12.0]];
const AFT = [[-0.9, 8.7], [0.3, 8.75], [-1.5, 9.6]];
const SPAWNS = [];
for (let i = 0; i < 3; i++) SPAWNS.push({ at: [FWD[i][0], 1.6, FWD[i][1]], yaw: Math.PI }, { at: [AFT[i][0], 1.6, AFT[i][1]], yaw: 0 });

export function createPuzzle() {
  return {
    started: false,
    phase: 'boarding',
    bags: Object.fromEntries(BAG_IDS.map((b) => [b, null])),
    binsShut: false,
    items: { ...Object.fromEntries(TRAYS.map((t) => [t, 'chiller'])), cake: 'pile', kit: 'lav', puffin: 'bin', napkins: 'aft' },
    ground: {},
    doors: Object.fromEntries(DOOR_IDS.map((d) => [d, { armed: false, by: null, checked: false }])),
    cart: 0,
    brake: true,
    served: {},
    sale: false,
    bumps: null,
    bumpsResult: null,
    boiler: true,
    napkins: false,
    binOpen: false,
    binsTried: [],
    puffinBack: false,
    lav: { lifted: false, open: false },
    cakeLit: false,
    pa: false,
    birthday: false,
    faults: [],
    takeoffAt: null,
    descentAt: null,
    landedAt: null,
    won: false,
    fusses: 0,
    fussLog: [],
    hints: {},
    hintCount: 0,
  };
}

const fail = (reason, extra) => ({ ok: false, reason, ...extra });
const holder = (id) => `p:${id}`;
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const r2 = (n) => Math.round(n * 100) / 100;
export const heldBy = (p, id) => Object.keys(p.items).find((k) => p.items[k] === holder(id)) ?? null;
export const cartZ = (p) => CART_STOPS[p.cart].z;
export const cartAt = (p) => [0, 0.5, cartZ(p)];

// ----- The bins -----
// The cells a packed bag fills in its bin, or null if it doesn't fit there
export function bagCells(bag, r, c, rot) {
  if (!BAGS[bag]) return null;
  const cells = turned(BAGS[bag].cells, rot).map(([a, b]) => [a + r, b + c]);
  return cells.every(([a, b]) => a >= 0 && a < BIN_ROWS && b >= 0 && b < BIN_COLS) ? cells : null;
}
// bin -> 2D grid of bag ids (or null)
export function binGrids(p) {
  const g = Object.fromEntries(PACK_BINS.map((b) => [b, Array.from({ length: BIN_ROWS }, () => Array(BIN_COLS).fill(null))]));
  for (const [bag, at] of Object.entries(p.bags)) {
    if (!at) continue;
    for (const [r, c] of bagCells(bag, at.r, at.c, at.rot) ?? []) g[at.bin][r][c] = bag;
  }
  return g;
}
export const allPacked = (p) => BAG_IDS.every((b) => p.bags[b]);

// ----- Doors: armed for the flight, disarmed at the gate -----
const doorTarget = (p) => p.phase !== 'landed';
export const doorDone = (p, d) => p.doors[d].armed === doorTarget(p) && p.doors[d].checked;
export const doorsDone = (p) => DOOR_IDS.every((d) => doorDone(p, d));

export const readyForPushback = (p) => p.binsShut && p.items.cake === 'chiller' && doorsDone(p);
// What still needs looking after before the descent (empty: everyone's happy)
export function cruiseLeft(p) {
  const out = [];
  const meals = Object.keys(MEAL_FOR).filter((s) => !p.served[s]).length;
  if (meals) out.push(`${meals} special meal${meals > 1 ? 's' : ''}`);
  if (!p.sale) out.push('duty-free in 15D');
  else if (!p.bumpsResult) out.push('the bumps');
  if (p.bumpsResult === 'spill' && !p.napkins) out.push('napkins for 14A');
  if (!p.puffinBack) out.push('Mae\'s puffin');
  if (!p.birthday) out.push('the birthday');
  return out;
}

// Which jobs Dot's notebook can help with right now
export function availableHints(p) {
  const cruise = p.phase === 'cruise';
  const open = {
    bins: !p.binsShut,
    cake: p.phase === 'boarding' && p.items.cake !== 'chiller',
    doors: (p.phase === 'boarding' || p.phase === 'landed') && !doorsDone(p),
    meals: cruise && Object.keys(MEAL_FOR).some((s) => !p.served[s]),
    dutyfree: cruise && !p.sale,
    bumps: cruise && p.sale && (!p.bumpsResult || (p.bumpsResult === 'spill' && !p.napkins)),
    puffin: cruise && !p.puffinBack,
    lav: !p.lav.open && p.phase !== 'landed',
    birthday: cruise && !p.birthday,
    check: p.phase === 'descent',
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
  }
}
// A crew member who leaves puts down what they carry; a door they armed can be checked by anyone
export function onLeave(room, id, player) {
  const p = room.puzzle;
  const pos = player?.position ?? [0, 1.6, 0];
  for (const [item, where] of Object.entries(p.items)) {
    if (where !== holder(id)) continue;
    p.items[item] = 'ground';
    p.ground[item] = groundAt(pos);
  }
  for (const d of DOOR_IDS) if (p.doors[d].by === id) p.doors[d].by = 'gone';
}
const groundAt = (eye) => [r2(Math.max(-AISLE + 0.12, Math.min(AISLE - 0.12, eye[0]))), 0, r2(eye[2])];

// ---------- Moving the story on ----------
function resolveBumps(p, now) {
  if (p.bumps == null || p.bumpsResult || now < p.bumps) return false;
  const safe = p.cart === 0 && p.brake && !p.boiler;
  p.bumpsResult = safe ? 'smooth' : 'spill';
  if (!safe) fuss(p, 'coffee on 14A');
  return true;
}
function fuss(p, what) {
  p.fusses++;
  p.fussLog.push(what);
}
// After every action: push back, start the descent, open the doors at the gate
function advance(room, now) {
  const p = room.puzzle;
  if (p.phase === 'boarding' && readyForPushback(p)) {
    p.phase = 'cruise';
    p.takeoffAt = now;
    for (const d of DOOR_IDS) p.doors[d].checked = false; // checked again at the gate
    return 'takeoff';
  }
  if (p.phase === 'cruise' && cruiseLeft(p).length === 0) {
    p.phase = 'descent';
    p.descentAt = now;
    return 'descent';
  }
  if (p.phase === 'landed' && doorsDone(p)) {
    p.won = true;
    room.escapedAt = now;
    return 'won';
  }
  return null;
}

// ---------- Actions ----------
export function act(room, id, action, payload = {}, now = Date.now()) {
  const p = room.puzzle;
  if (p.won && action !== 'hint') return fail('finished');
  const bumped = resolveBumps(p, now);
  const res = doAct(room, id, action, payload, now);
  if (bumped) { res.bumped = p.bumpsResult; res.changed = true; }
  const moved = res.ok || res.changed ? advance(room, now) : null;
  if (moved) res.phase = moved;
  return res;
}

function doAct(room, id, action, payload, now) {
  const p = room.puzzle;
  const me = room.players.get(id);
  const pos = me?.position;
  const far = (at, reach = NEAR) => Boolean(pos) && flat(pos, at) > reach;
  const carrying = heldBy(p, id);
  const flying = p.phase === 'cruise' || p.phase === 'descent';
  switch (action) {
    case 'tick': return { ok: true };

    // ----- The bins (boarding) -----
    case 'pack': {
      if (p.binsShut) return fail('shut');
      if (far(PILE_AT, 3.7)) return fail('too-far');
      const bag = String(payload.bag);
      if (!BAGS[bag]) return fail('no-such-thing');
      const bin = String(payload.bin);
      if (!PACK_BINS.includes(bin)) return fail('no-such-thing');
      const r = Math.round(Number(payload.r)), c = Math.round(Number(payload.c)), rot = ((Math.round(Number(payload.rot) || 0) % 4) + 4) % 4;
      const cells = bagCells(bag, r, c, rot);
      if (!cells) return fail('doesnt-fit');
      const grid = binGrids(p)[bin];
      if (cells.some(([a, b]) => grid[a][b] && grid[a][b] !== bag)) return fail('overlaps');
      p.bags[bag] = { bin, r, c, rot };
      if (allPacked(p)) { p.binsShut = true; return { ok: true, bag, shut: true }; }
      return { ok: true, bag };
    }
    case 'unpack': {
      if (p.binsShut) return fail('shut');
      if (far(PILE_AT, 3.7)) return fail('too-far');
      const bag = String(payload.bag);
      if (!BAGS[bag]) return fail('no-such-thing');
      p.bags[bag] = null;
      return { ok: true, bag };
    }

    // ----- Carrying things (one each) -----
    case 'take': {
      const item = String(payload.item);
      if (!ITEMS[item]) return fail('no-such-item');
      if (carrying) return fail('hands-full', { carrying });
      const at = p.items[item];
      if (at === 'chiller') {
        if (TRAYS.includes(item) && !flying) return fail('belts-on');
        if (far(CHILLER)) return fail('too-far');
      } else if (at === 'pile') { if (far(PILE_AT, 3.7)) return fail('too-far'); }
      else if (at === 'lav') {
        if (!p.lav.open) return fail('locked');
        if (far(LAV_DOOR)) return fail('too-far');
      } else if (at === 'bin') {
        if (!p.binOpen) return fail('cant-take');
        if (far(binAt(PUFFIN_BIN), 3.7)) return fail('too-far');
      } else if (at === 'aft') { if (far(NAPKINS)) return fail('too-far'); }
      else if (at === 'ground') { if (p.ground[item] && far(p.ground[item], 2.9)) return fail('too-far'); }
      else return fail('cant-take');
      p.items[item] = holder(id);
      delete p.ground[item];
      return { ok: true, item };
    }
    case 'drop': {
      if (!carrying) return fail('empty-handed');
      p.items[carrying] = 'ground';
      p.ground[carrying] = checkDrop(payload.at, pos) ?? groundAt(pos ?? [0, 1.6, 0]);
      return { ok: true, item: carrying };
    }
    // put the cake (or a tray) in the chiller, the napkins back
    case 'stow': {
      if (!carrying) return fail('empty-handed');
      if (carrying === 'napkins') {
        if (far(NAPKINS)) return fail('too-far');
        p.items.napkins = 'aft';
        return { ok: true, item: carrying };
      }
      if (carrying !== 'cake' && !TRAYS.includes(carrying)) return fail('not-that');
      if (far(CHILLER)) return fail('too-far');
      p.items[carrying] = 'chiller';
      return { ok: true, item: carrying, chiller: true };
    }

    // ----- The doors -----
    case 'door': {
      const d = String(payload.door);
      if (!DOORS[d]) return fail('no-such-thing');
      if (far(DOORS[d], 3.1)) return fail('too-far');
      if (flying) return fail('in-flight');
      const door = p.doors[d];
      const want = doorTarget(p);
      if (door.armed === want) return fail(want ? 'already-armed' : 'already-disarmed');
      door.armed = want;
      door.by = id;
      door.checked = false;
      return { ok: true, door: d, armed: want };
    }
    case 'check': {
      const d = String(payload.door);
      if (!DOORS[d]) return fail('no-such-thing');
      if (far(DOORS[d], 3.1)) return fail('too-far');
      if (flying) return fail('in-flight');
      const door = p.doors[d];
      if (door.armed !== doorTarget(p) || !door.by) return fail(doorTarget(p) ? 'not-armed' : 'not-disarmed');
      if (door.checked) return fail('already-checked');
      if (door.by === id) return fail('own-door');
      door.checked = true;
      return { ok: true, door: d, checked: true };
    }

    // ----- Handing things to passengers -----
    case 'serve': {
      const seat = String(payload.seat);
      const at = seatAt(seat);
      if (!at) return fail('no-such-thing');
      if (!carrying) return fail('empty-handed');
      if (far(at, SEAT_REACH)) return fail('too-far');
      if (TRAYS.includes(carrying)) {
        if (!flying) return fail('belts-on');
        if (!MEAL_FOR[seat]) return fail('not-mine');
        if (p.served[seat]) return fail('already-served');
        const tray = +carrying.slice(4);
        if (MEAL_FOR[seat] !== tray) {
          fuss(p, `tray ${tray} to ${seat}`);
          return fail('refused', { changed: true, seat, tray });
        }
        p.served[seat] = carrying;
        p.items[carrying] = 'served';
        return { ok: true, seat, tray, served: true };
      }
      if (carrying === 'puffin') {
        if (seat !== MAE) return fail('not-mine');
        p.items.puffin = 'served';
        p.puffinBack = true;
        return { ok: true, seat, puffin: true };
      }
      if (carrying === 'napkins') {
        if (seat !== SPILL_SEAT || p.bumpsResult !== 'spill') return fail('no-thanks');
        p.items.napkins = 'served';
        p.napkins = true;
        return { ok: true, seat, napkins: true };
      }
      if (carrying === 'cake') {
        if (seat !== BIRTHDAY_SEAT) return fail('not-mine');
        if (!flying) return fail('belts-on');
        if (!p.cakeLit) return fail('no-candle');
        if (!p.pa) return fail('pa-first');
        p.items.cake = 'served';
        p.birthday = true;
        return { ok: true, seat, birthday: true };
      }
      return fail('not-mine');
    }

    // ----- The cart -----
    case 'brake': {
      if (far(cartAt(p), 3.1)) return fail('too-far');
      p.brake = !p.brake;
      return { ok: true, brake: p.brake };
    }
    case 'cart': {
      if (far(cartAt(p), 3.1)) return fail('too-far');
      if (p.phase === 'boarding') return fail('belts-on');
      if (p.brake) return fail('brake-on');
      // dir 'fwd' (toward the nose) or 'back'; without one it rolls away from whoever pushes it.
      // Rolling toward you is pulling: you walk backward with it (the client moves you along)
      const z = cartZ(p);
      const dir = payload.dir === 'fwd' ? 1 : payload.dir === 'back' ? -1 : pos ? (pos[2] > z ? 1 : -1) : 1;
      const next = p.cart + dir;
      if (next < 0 || next >= CART_STOPS.length) return fail('end');
      const nz = CART_STOPS[next].z;
      const pull = Boolean(pos) && (dir > 0 ? pos[2] < z : pos[2] > z);
      const lo = Math.min(z, nz) - 0.75, hi = Math.max(z, nz) + 0.75;
      const inWay = [...room.players.values()].find((o) => o.id !== id && o.position && Math.abs(o.position[0]) < 0.75
        && o.position[2] > lo && o.position[2] < hi && (dir > 0 ? o.position[2] < z : o.position[2] > z));
      if (inWay) return fail('someone-in-way', { who: inWay.name });
      p.cart = next;
      return { ok: true, stop: CART_STOPS[next].id, dz: r2(nz - z), pull };
    }
    case 'sell': {
      if (!flying) return fail('belts-on');
      if (p.sale) return fail('already-sold');
      if (p.cart !== SALE_STOP) return fail('cart-not-here');
      if (far(cartAt(p), 3.1)) return fail('too-far');
      const items = [...new Set((Array.isArray(payload.items) ? payload.items : []).map(String))].sort();
      const change = payload.change && typeof payload.change === 'object' ? payload.change : {};
      let crowns = 0;
      for (const [k, n] of Object.entries(change)) {
        const count = Math.round(Number(n));
        if (!TILL[k] && count) return fail('no-such-thing');
        if (!(count >= 0) || count > (TILL[k] ?? 0)) return fail('not-in-till');
        crowns += count * TILL_VALUE[k];
      }
      if (items.join() !== [...SALE_ITEMS].sort().join()) {
        fuss(p, 'the wrong duty-free');
        return fail('wrong-items', { changed: true, items });
      }
      if (crowns !== CHANGE_USD * RATE) {
        fuss(p, 'the wrong change');
        return fail('wrong-change', { changed: true, crowns });
      }
      p.sale = true;
      p.bumps = now + BUMPS_MS;
      return { ok: true, sold: true, crowns };
    }

    // ----- The forward galley -----
    case 'boiler': {
      if (far(BOILER)) return fail('too-far');
      p.boiler = !p.boiler;
      return { ok: true, boiler: p.boiler };
    }
    case 'decorate': {
      if (far(CHILLER)) return fail('too-far');
      if (p.cakeLit) return fail('already-done');
      if (carrying !== 'kit') return fail('no-kit');
      if (p.items.cake !== 'chiller') return fail('no-cake');
      p.cakeLit = true;
      p.items.kit = 'used';
      return { ok: true, lit: true };
    }
    case 'pa': {
      if (far(PA_HANDSET)) return fail('too-far');
      if (!flying) return fail('belts-on');
      if (p.pa) return fail('already-done');
      if (!p.cakeLit) return fail('no-candle');
      const seat = String(payload.seat);
      if (!PA_CHOICES.some((c) => c.seat === seat)) return fail('no-such-thing');
      if (seat !== BIRTHDAY_SEAT) {
        fuss(p, `the birthday PA for ${seat}`);
        return fail('wrong-arthur', { changed: true, seat });
      }
      p.pa = true;
      return { ok: true, pa: true };
    }

    // ----- Pass the Puffin: the overhead bins -----
    case 'bin': {
      const bin = String(payload.bin);
      const at = binAt(bin);
      if (!at) return fail('no-such-thing');
      if (far(at, 3.7)) return fail('too-far');
      if (!flying) return fail('belts-on');
      if (PACK_BINS.includes(bin)) return fail('team-bags');
      if (bin === PUFFIN_BIN) {
        if (p.binOpen) return { ok: true, bin, found: p.items.puffin === 'bin' };
        p.binOpen = true;
        return { ok: true, bin, found: true };
      }
      if (p.binOpen || p.puffinBack) return fail('just-coats', { bin });
      if (!p.binsTried.includes(bin)) { p.binsTried.push(bin); fuss(p, `bin ${bin}`); }
      return fail('just-coats', { changed: true, bin });
    }

    // ----- The back lavatory -----
    case 'lav': {
      if (far(LAV_DOOR, 3.1)) return fail('too-far');
      const step = String(payload.step);
      if (step === 'knock') return { ok: true, knock: true, open: p.lav.open };
      if (p.lav.open) return fail('already-open');
      if (step === 'lift') { p.lav.lifted = !p.lav.lifted; return { ok: true, lifted: p.lav.lifted }; }
      if (step === 'slide') {
        if (!p.lav.lifted) return fail('sign-down');
        p.lav.open = true;
        return { ok: true, open: true };
      }
      return fail('no-such-thing');
    }

    // ----- Cabin check (descent) -----
    case 'fix': {
      const f = String(payload.fault);
      if (!FAULTS[f]) return fail('no-such-thing');
      if (p.phase !== 'descent') return fail('not-yet');
      if (far(faultAt(f), 3.1)) return fail('too-far');
      if (p.faults.includes(f)) return fail('already-done');
      p.faults.push(f);
      if (FAULT_IDS.every((x) => p.faults.includes(x))) {
        p.phase = 'landed';
        p.landedAt = now;
        for (const d of DOOR_IDS) Object.assign(p.doors[d], { by: null, checked: false });
        return { ok: true, fault: f, landed: true };
      }
      return { ok: true, fault: f };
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
// stage: 'packed' (bins shut, cake in the chiller), 'cruise' (doors armed: in the air),
// 'served' (the meals handed out), 'sold' (duty-free done, bumps passed smoothly),
// 'descent' (puffin, lavatory, birthday too), 'landed' (the cabin check done)
export function skipTo(room, stage, now = Date.now()) {
  const p = room.puzzle;
  p.started = true;
  room.startedAt = room.startedAt ?? now;
  Object.assign(p.bags, SOLUTION);
  p.binsShut = true;
  if (p.items.cake === 'pile') p.items.cake = 'chiller';
  if (stage === 'packed') return;
  if (p.phase === 'boarding') { p.phase = 'cruise'; p.takeoffAt = now; }
  for (const d of DOOR_IDS) Object.assign(p.doors[d], { armed: true, by: 'skip', checked: false });
  if (stage === 'cruise') return;
  for (const [seat, tray] of Object.entries(MEAL_FOR)) { p.served[seat] = `tray${tray}`; p.items[`tray${tray}`] = 'served'; }
  if (stage === 'served') return;
  p.sale = true; p.bumps = now; p.bumpsResult = 'smooth'; p.cart = 0; p.brake = true;
  if (stage === 'sold') return;
  p.binOpen = true; p.puffinBack = true; p.items.puffin = 'served';
  p.lav = { lifted: true, open: true };
  p.cakeLit = true; p.items.kit = 'used'; p.pa = true; p.birthday = true; p.items.cake = 'served';
  p.phase = 'descent'; p.descentAt = now;
  if (stage === 'descent') return;
  p.faults = [...FAULT_IDS];
  p.phase = 'landed'; p.landedAt = now;
  for (const d of DOOR_IDS) Object.assign(p.doors[d], { by: null, checked: false });
}

// One way to pack the bins (the tests check it; skipTo uses it)
export const SOLUTION = {
  guitar: { bin: '7L', r: 0, c: 0, rot: 0 },
  duffel1: { bin: '7L', r: 1, c: 0, rot: 0 },
  pack1: { bin: '7L', r: 1, c: 4, rot: 0 },
  case1: { bin: '7R', r: 0, c: 0, rot: 0 },
  case2: { bin: '7R', r: 0, c: 2, rot: 0 },
  pack2: { bin: '7R', r: 0, c: 4, rot: 0 },
  pack3: { bin: '7R', r: 1, c: 4, rot: 0 },
  duffel2: { bin: '8R', r: 0, c: 0, rot: 0 },
  stroller: { bin: '8R', r: 1, c: 0, rot: 0 },
  boots: { bin: '8R', r: 0, c: 3, rot: 3 },
};
