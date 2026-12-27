// Cleanup on Aisle Nine (map 17): the rules the host runs. Pure logic, no DOM or Three.js, so
// every puzzle is unit tested (test/aisle-nine.test.js). The story and puzzles are in
// design/maps/17-aisle-nine.md; the places and words are in data.js.
//
// State (room.puzzle) is plain JSON, sent to everyone after each change:
//   phase        'work' (nine departments) | 'drill' (all green) | 'first' (the first sale) | 'open'
//   done         department -> true, the green lamps on the STORE READY board
//   signs        aisle -> card hanging over it now
//   holds        freezer door -> the player holding it open
//   duke         { run, r, c, h, steps, mask (spills mopped), nextAt, bumps }
//   pallets[i]   each pallet's place along its track
//   cans         the pyramid: rows from the bottom, each spot a can or null
//   hands        player -> { can } or { tin }
//   ovens        tray -> null, { in: ms } while it bakes, { out: ms } on the rack
//   tongue       player -> tastes since their last bread
//   order        everyone who's in, in the order they came: who tastes what
//   rush         null or { endsAt, lanes: [{ lane, items, k }], tries }
import {
  SIGNS, CARDS, SMUDGED, SMUDGED_IDS, PRODUCT, PRODUCTS, PRODUCE, PRODUCE_PRICE, SPILLS, DOCK, BATTERY, STEP_MS, HEAD, cellAt,
  openCell, DUKE_BUTTON, freezerDoor, FREEZER_DOORS, DIALS, THERMOSTAT, BAKES, OVENS, OVEN_AT, BAKE_SLOP, RACK_WINDOW, SENSES, CHEESE_NAMES, CHEESES,
  SAMPLES, sampleAt, BREAD_AT, DELI, GRID, PALLETS, PALLET_MOVES, palletBox, PALLET_H, CANS, PYRAMID_ROWS, canAt, CRATE_AT, LANES, registerAt,
  RUSH_MS, RUSH_ITEMS, RUSH_SLIP_MS, rushLanes, TINS, FIRST_TIN, FIRST_PRICE, HAMPER, SIGN_BOARD, SCANNER, PRICE_BOARD, BELL, DEPT_IDS, SPAWNS,
  HINTS,
} from './data.js';
import { INTRO } from './intro.js';

export const info = Object.freeze({
  id: 'aisle-nine',
  title: 'Cleanup on Aisle Nine',
  look: 'market',
  difficulty: 9,
  minPlayers: 5,
  maxPlayers: 10,
  minutes: 90,
  intro: INTRO.seconds,
  blurb: 'July 2004, a heat wave, and the grand opening of the biggest store in the county. The night crew dozed off, Marge the store computer has mixed up everything, and she won\'t unlock the doors until all nine departments are ready. Survey eight aisles, steer a floor scrubber by standing in its way, read messages in the freezer frost, roll pallets, stack a pyramid of cans and survive the rush drill. The line outside is getting longer. Opening time is 8:00.',
});

export const HOLD_TARGETS = FREEZER_DOORS;

export function createPuzzle() {
  return {
    started: false,
    phase: 'work',
    done: Object.fromEntries(DEPT_IDS.map((d) => [d, false])),
    signs: { 1: 'A', 2: 'B', 3: 'C', 4: 'D', 5: 'E', 6: 'F', 7: 'G', 8: 'H' },
    holds: {},
    dials: { penguin: 0, fish: 0, pea: 0, cone: 0 },
    duke: { run: false, r: DOCK[0], c: DOCK[1], h: 0, steps: 0, mask: 0, nextAt: 0, runs: 0 },
    pallets: PALLETS.map(([v, r, c]) => (v ? r : c)),
    pushes: 0,
    cans: PYRAMID_ROWS.map((row) => row.map(() => null)),
    hands: {},
    ovens: Object.fromEntries(OVENS.map((o) => [o, null])),
    tongue: {},
    order: [],
    rush: null,
    tries: 0,
    openedAt: null,
    won: false,
    slips: {},
    hints: {},
    hintCount: 0,
  };
}

const fail = (reason, extra) => ({ ok: false, reason, ...extra });
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const near = (pos, at, reach = 3) => Boolean(pos) && flat(pos, at) <= reach;
const slip = (p, what) => { p.slips[what] = (p.slips[what] ?? 0) + 1; };

// Can this department be worked on yet?
const NEEDS = { codes: 'signs', prices: 'codes', pallets: 'floor', cans: 'pallets', bakes: 'frozen', cheese: 'bakes' };
export const unlocked = (p, dept) => !NEEDS[dept] || p.done[NEEDS[dept]];
export const doneCount = (p) => DEPT_IDS.filter((d) => p.done[d]).length;

// ----- Joining and leaving -----
export function spawn(room, player) {
  const s = SPAWNS[(player.slot ?? room.players.size) % SPAWNS.length];
  player.rotationY = s.yaw;
  return [s.at[0], 1.6, s.at[2]];
}
export function onJoin(room, player, now = Date.now()) {
  const p = room.puzzle;
  if (!p.order.includes(player.id)) p.order.push(player.id);
  if (!p.started && room.players.size >= info.minPlayers) { p.started = true; room.startedAt = now; }
}
export function onLeave(room, id) {
  const p = room.puzzle;
  p.order = p.order.filter((x) => x !== id);
  delete p.hands[id];
  delete p.tongue[id];
  for (const d of Object.keys(p.holds)) if (p.holds[d] === id) delete p.holds[d];
}

// ----- What each person's tongue is good for -----
// The five senses are dealt out in the order people came in: with ten in, two share each; with
// fewer than five (somebody left), the rest pick up the spare ones, so nobody is ever stuck.
export function sensesOf(p, id) {
  const i = p.order.indexOf(id), n = p.order.length;
  if (i < 0) return [];
  return n >= SENSES.length ? [SENSES[i % SENSES.length]] : SENSES.filter((_, k) => k % n === i);
}

// ----- Duke -----
const inCell = (pos, r, c) => { // is somebody standing in (or well over the edge of) this square?
  if (!pos || pos[1] > 2.5) return false;
  const [x, , z] = cellAt(r, c);
  return Math.abs(pos[0] - x) < 0.75 && Math.abs(pos[2] - z) < 0.75;
};
const FULL = (1 << SPILLS.length) - 1;
// One move: forward if the square ahead is clear, otherwise a right turn on the spot
export function dukeStep(d, blockedAhead) {
  const [dr, dc] = HEAD[d.h];
  const r = d.r + dr, c = d.c + dc;
  d.steps++;
  if (!openCell(r, c) || blockedAhead(r, c)) { d.h = (d.h + 1) % 4; return 'turn'; }
  d.r = r; d.c = c;
  const i = SPILLS.findIndex(([a, b]) => a === r && b === c);
  if (i >= 0 && !(d.mask & (1 << i))) { d.mask |= 1 << i; return 'mop'; }
  return 'move';
}
export const dukeHome = (d) => d.mask === FULL && d.r === DOCK[0] && d.c === DOCK[1];
function dukeReset(d) { Object.assign(d, { run: false, r: DOCK[0], c: DOCK[1], h: 0, steps: 0, mask: 0, nextAt: 0 }); }
// Moves Duke on to `now`. Lags of more than a few moves are dropped, so he never jumps ahead.
function runDuke(room, now) {
  const p = room.puzzle, d = p.duke;
  if (!d.run) return null;
  const people = [...room.players.values()].map((pl) => pl.position);
  let what = null, n = 0;
  if (now - d.nextAt > 4 * STEP_MS) d.nextAt = now;
  while (d.run && now >= d.nextAt && n++ < 3) {
    const did = dukeStep(d, (r, c) => people.some((pos) => inCell(pos, r, c)));
    d.nextAt += STEP_MS;
    what = did === 'mop' || what === null ? did : what;
    if (dukeHome(d)) { d.run = false; p.done.floor = true; return 'home'; }
    if (d.steps >= BATTERY) { dukeReset(d); d.runs++; slip(p, 'Duke ran flat'); return 'flat'; }
  }
  return what;
}

// ----- The pallets -----
export function palletAt(p, r, c, skip = -1) {
  return PALLETS.findIndex(([v, r0, c0, n], i) => i !== skip && (v ? c === c0 && r >= p.pallets[i] && r < p.pallets[i] + n : r === r0 && c >= p.pallets[i] && c < p.pallets[i] + n));
}
export function palletMove(p, i, dir) { // the square it would roll into, or null if it can't
  const [v, r0, c0, n] = PALLETS[i];
  const e = dir > 0 ? p.pallets[i] + n : p.pallets[i] - 1;
  if (e < 0) return null;
  const [r, c] = v ? [e, c0] : [r0, e];
  if (e >= GRID.n) return i === 0 && dir > 0 ? { r, c, out: true } : null; // only the ribbon pallet leaves, through the shutter
  return palletAt(p, r, c, i) < 0 ? { r, c } : null;
}
const inBox = (pos, b) => pos && pos[1] - 1.6 < PALLET_H - 0.1 && pos[0] > b.x0 - 0.28 && pos[0] < b.x1 + 0.28 && pos[2] > b.z0 - 0.28 && pos[2] < b.z1 + 0.28;

// ----- The pyramid -----
export const cansStanding = (p) => p.cans.reduce((n, row) => n + row.filter(Boolean).length, 0);
export const canRests = (p, r, i) => r === 0 || Boolean(p.cans[r - 1][i] && p.cans[r - 1][i + 1]);
export const canFree = (p, r, i) => !p.cans[r + 1]?.[i - 1] && !p.cans[r + 1]?.[i]; // nothing standing on it
function checkPyramid(p) {
  if (p.cans.some((row) => row.some((c) => !c))) return null;
  // the bottom row wrong, or the law broken: everything from the first wrong row up comes down
  const bad = p.cans.findIndex((row, r) => row.some((c, i) => c !== PYRAMID_ROWS[r][i]));
  if (bad < 0) { p.done.cans = true; return 'stands'; }
  for (let r = bad; r < p.cans.length; r++) p.cans[r] = p.cans[r].map((c, i) => (r === bad && c === PYRAMID_ROWS[r][i] ? c : null));
  slip(p, 'can avalanche');
  return 'falls';
}

// ----- The rush drill -----
// Which products are asked for: a different set each time, no two from the same aisle in a row
function rushItems(p, lanes) {
  const out = [], total = lanes * RUSH_ITEMS;
  let n = (p.tries * 23 + 5) % PRODUCTS.length;
  while (out.length < total) {
    n = (n + 27) % PRODUCTS.length;
    while (out.includes(PRODUCTS[n].id)) n = (n + 1) % PRODUCTS.length;
    out.push(PRODUCTS[n].id);
  }
  return Array.from({ length: lanes }, (_, i) => ({ lane: LANES[i], items: out.slice(i * RUSH_ITEMS, (i + 1) * RUSH_ITEMS), k: 0 }));
}
function rushOver(p, now) {
  if (!p.rush || now < p.rush.endsAt) return false;
  p.rush = null;
  slip(p, 'failed rush drill');
  return true;
}

// ---------- Actions ----------
export function act(room, id, action, payload = {}, now = Date.now()) {
  const p = room.puzzle;
  if (p.won && action !== 'hint') return fail('finished');
  const duke = runDuke(room, now);
  const over = rushOver(p, now);
  const res = doAct(room, id, action, payload ?? {}, now);
  if (duke) { res.duke = duke; res.changed = true; }
  if (over) { res.rushOver = true; res.changed = true; }
  if (p.phase === 'work' && doneCount(p) === DEPT_IDS.length) { p.phase = 'drill'; res.phase = 'drill'; }
  return res;
}

function doAct(room, id, action, payload, now) {
  const p = room.puzzle;
  const me = room.players.get(id);
  const pos = me?.position;
  const hand = p.hands[id];
  const finish = (dept, extra) => { p.done[dept] = true; return { ok: true, dept, ...extra }; };
  switch (action) {
    case 'tick': return fail('tick'); // (act() above has moved Duke and the clock on; that's what goes out)

    // ----- The signs -----
    case 'signs': {
      if (!near(pos, SIGN_BOARD, 3.5)) return fail('too-far');
      if (p.done.signs) return fail('already-done');
      const cards = payload.cards;
      if (!cards || typeof cards !== 'object') return fail('bad');
      const list = Object.keys(SIGNS).map((a) => cards[a]);
      if (list.some((c) => typeof c !== 'string' || !Object.hasOwn(CARDS, c)) || new Set(list).size !== 8) return fail('eight-cards');
      p.signs = Object.fromEntries(Object.keys(SIGNS).map((a, i) => [a, list[i]]));
      if (Object.keys(SIGNS).every((a) => p.signs[a] === SIGNS[a])) return finish('signs');
      slip(p, 'wrong set of signs');
      return fail('signs-wrong', { changed: true });
    }

    // ----- Barcodes -----
    case 'codes': {
      if (!near(pos, SCANNER, 3.5)) return fail('too-far');
      if (!unlocked(p, 'codes')) return fail('not-yet-codes');
      if (p.done.codes) return fail('already-done');
      const a = payload.answers ?? {};
      const ok = SMUDGED_IDS.every((pid) => Array.isArray(a[pid]) && a[pid].length === SMUDGED[pid].length && SMUDGED[pid].every((at, i) => String(a[pid][i]) === PRODUCT[pid].code[at]));
      if (ok) return finish('codes');
      slip(p, 'unreadable barcode');
      return fail('codes-wrong', { changed: true });
    }

    // ----- Loose produce -----
    case 'prices': {
      if (!near(pos, PRICE_BOARD, 3.5)) return fail('too-far');
      if (!unlocked(p, 'prices')) return fail('not-yet-prices');
      if (p.done.prices) return fail('already-done');
      if (PRODUCE.every((k) => Math.round(Number(payload.prices?.[k])) === PRODUCE_PRICE[k])) return finish('prices');
      slip(p, 'wrong produce price');
      return fail('prices-wrong', { changed: true });
    }

    // ----- Duke -----
    case 'duke': {
      if (!near(pos, DUKE_BUTTON, 3.2)) return fail('too-far');
      if (p.done.floor) return fail('already-done');
      const d = p.duke;
      if (d.run) { dukeReset(d); d.runs++; return { ok: true, stopped: true }; }
      if ([...room.players.values()].some((pl) => inCell(pl.position, ...DOCK))) return fail('on-the-mat');
      dukeReset(d);
      d.run = true; d.nextAt = now + 1500;
      return { ok: true, started: true };
    }

    // ----- Freezer doors: hold one open, and the one across the aisle frosts up -----
    case 'hold-start': {
      const door = payload.target;
      if (!FREEZER_DOORS.includes(door)) return fail('bad');
      if (!near(pos, freezerDoor(door).at, 3.6)) return fail('too-far');
      if (p.holds[door] && p.holds[door] !== id) return fail('someone-else');
      for (const d of Object.keys(p.holds)) if (p.holds[d] === id) delete p.holds[d]; // one door at a time
      p.holds[door] = id;
      return { ok: true };
    }
    case 'hold-end': {
      let any = false;
      for (const d of Object.keys(p.holds)) if (p.holds[d] === id) { delete p.holds[d]; any = true; }
      return any ? { ok: true } : fail('not-holding');
    }
    case 'dials': {
      if (!near(pos, THERMOSTAT, 3.5)) return fail('too-far');
      if (p.done.frozen) return fail('already-done');
      for (const k of Object.keys(DIALS)) {
        const v = Number(payload.dials?.[k]);
        if (!Number.isInteger(v) || v < 0 || v > 20) return fail('bad');
      }
      for (const k of Object.keys(DIALS)) p.dials[k] = Number(payload.dials[k]);
      if (Object.keys(DIALS).every((k) => p.dials[k] === DIALS[k])) return finish('frozen');
      slip(p, 'wrong freezer setting');
      return fail('dials-wrong', { changed: true });
    }

    // ----- Pallets -----
    case 'roll': {
      const i = payload.pallet, dir = payload.dir === 1 ? 1 : payload.dir === -1 ? -1 : 0;
      if (!Number.isInteger(i) || !PALLETS[i] || !dir) return fail('bad');
      if (!unlocked(p, 'pallets')) return fail('not-yet');
      if (p.done.pallets) return fail('already-done');
      const b = palletBox(i, p.pallets[i]);
      const dx = Math.max(b.x0 - pos[0], 0, pos[0] - b.x1), dz = Math.max(b.z0 - pos[2], 0, pos[2] - b.z1);
      if (Math.hypot(dx, dz) > 2) return fail('too-far');
      const to = palletMove(p, i, dir);
      if (!to) return fail('stuck');
      const x0 = GRID.x0 + to.c * GRID.cell, z0 = GRID.z0 + to.r * GRID.cell;
      const cell = { x0, z0, x1: x0 + GRID.cell, z1: z0 + GRID.cell };
      if ([...room.players.values()].some((pl) => inBox(pl.position, cell))) return fail('somebody-there');
      p.pushes++;
      if (to.out) { p.pallets[i] += 1; return finish('pallets'); }
      p.pallets[i] += dir;
      return { ok: true, rolled: i };
    }

    // ----- The pyramid -----
    case 'can': {
      if (!unlocked(p, 'cans')) return fail('not-yet');
      if (p.done.cans) return fail('already-done');
      if (!CANS.includes(payload.can)) return fail('bad');
      if (!near(pos, CRATE_AT, 4.1)) return fail('too-far');
      if (hand?.tin) return fail('hands-full');
      p.hands[id] = { can: payload.can };
      return { ok: true, can: payload.can };
    }
    case 'stack': {
      const { r, i } = payload;
      if (p.done.cans) return fail('already-done');
      if (!Number.isInteger(r) || !Number.isInteger(i) || p.cans[r]?.[i] === undefined) return fail('bad');
      if (!near(pos, canAt(r, i), 3.2)) return fail('too-far');
      if (!hand?.can) { // take one off again
        if (!p.cans[r][i]) return fail('need-can');
        if (!canFree(p, r, i)) return fail('holding-up');
        p.hands[id] = { can: p.cans[r][i] };
        p.cans[r][i] = null;
        return { ok: true, lifted: true };
      }
      if (p.cans[r][i]) return fail('taken');
      if (!canRests(p, r, i)) return fail('no-rest');
      p.cans[r][i] = hand.can;
      delete p.hands[id];
      const how = checkPyramid(p);
      return how === 'stands' ? { ok: true, dept: 'cans', stacked: true } : { ok: true, stacked: true, falls: how === 'falls' };
    }
    case 'put-back': {
      if (!hand) return fail('empty-handed');
      delete p.hands[id];
      return { ok: true };
    }

    // ----- The bakery -----
    case 'oven': {
      const o = payload.oven;
      if (!OVENS.includes(o)) return fail('bad');
      if (!near(pos, OVEN_AT[o], 3.7)) return fail('too-far');
      if (!unlocked(p, 'bakes')) return fail('not-yet-bakes');
      if (p.done.bakes) return fail('already-done');
      const st = p.ovens[o];
      if (!st) { p.ovens[o] = { in: now }; return { ok: true, baking: true }; }
      if (st.out) return fail('on-the-rack');
      const s = (now - st.in) / 1000;
      if (Math.abs(s - BAKES[o]) > BAKE_SLOP) {
        p.ovens[o] = null;
        slip(p, s < BAKES[o] ? 'pale tray' : 'burnt tray');
        return { ok: true, spoiled: s < BAKES[o] ? 'pale' : 'burnt' };
      }
      // anything that's been standing longer than ten seconds has gone cold
      let cold = 0;
      for (const k of OVENS) if (p.ovens[k]?.out && now - p.ovens[k].out > RACK_WINDOW * 1000) { p.ovens[k] = null; cold++; }
      p.ovens[o] = { out: now };
      if (cold) slip(p, 'cold tray');
      if (OVENS.every((k) => p.ovens[k]?.out)) return finish('bakes');
      return { ok: true, racked: true, cold };
    }

    // ----- Cheese -----
    case 'taste': {
      const s = payload.sample;
      if (typeof s !== 'string' || !Object.hasOwn(SAMPLES, s)) return fail('bad');
      if (!near(pos, sampleAt(s), 3.4)) return fail('too-far');
      if (!unlocked(p, 'cheese')) return fail('not-yet-cheese');
      if ((p.tongue[id] ?? 0) >= 2) return fail('need-bread');
      p.tongue[id] = (p.tongue[id] ?? 0) + 1;
      return { ok: true, sample: s, senses: sensesOf(p, id).map((k) => [k, CHEESES[SAMPLES[s]][SENSES.indexOf(k)]]) };
    }
    case 'bread': {
      if (!near(pos, BREAD_AT, 3.4)) return fail('too-far');
      if (!unlocked(p, 'cheese')) return fail('not-yet-cheese');
      p.tongue[id] = 0;
      return { ok: true };
    }
    case 'labels': {
      if (!near(pos, [(DELI.x0 + DELI.x1) / 2, 0, DELI.z], 6)) return fail('too-far');
      if (!unlocked(p, 'cheese')) return fail('not-yet-cheese');
      if (p.done.cheese) return fail('already-done');
      const l = payload.labels ?? {};
      const picks = Object.keys(SAMPLES).map((s) => l[s]);
      if (picks.some((c) => !CHEESE_NAMES.includes(c)) || new Set(picks).size !== picks.length) return fail('five-labels');
      if (Object.keys(SAMPLES).every((s) => l[s] === SAMPLES[s])) return finish('cheese');
      slip(p, 'mislabeled cheese');
      return fail('labels-wrong', { changed: true });
    }

    // ----- The rush drill -----
    case 'bell': {
      if (!near(pos, BELL, 3.2)) return fail('too-far');
      if (p.phase !== 'drill') return fail(p.phase === 'work' ? 'not-ready' : 'already-done');
      if (p.rush) return fail('drill-on');
      const n = rushLanes(room.players.size);
      for (let k = 0; k < n; k++) if (![...room.players.values()].some((pl) => near(pl.position, registerAt(LANES[k]), 2.2))) return fail('lanes-empty', { lanes: n });
      p.rush = { startedAt: now, endsAt: now + RUSH_MS, lanes: rushItems(p, n) };
      p.tries++;
      return { ok: true, rush: true };
    }
    case 'price': {
      const lane = p.rush?.lanes.find((l) => l.lane === payload.lane);
      if (!p.rush) return fail('no-drill');
      if (!lane || lane.k >= lane.items.length) return fail('lane-done');
      if (!near(pos, registerAt(lane.lane), 3.3)) return fail('too-far');
      const cents = Math.round(Number(payload.cents));
      if (!Number.isFinite(cents) || cents <= 0) return fail('bad');
      if (cents !== PRODUCT[lane.items[lane.k]].price) { p.rush.endsAt -= RUSH_SLIP_MS; slip(p, 'wrong price at the till'); return fail('wrong-price', { changed: true }); }
      lane.k++;
      if (p.rush.lanes.every((l) => l.k >= l.items.length)) { p.rush = null; p.phase = 'first'; return { ok: true, phase: 'first' }; }
      return { ok: true, sold: true };
    }

    // ----- The first sale -----
    case 'tin': {
      if (p.phase !== 'first') return fail('not-the-peaches');
      if (!TINS.some((t) => t.id === payload.tin)) return fail('bad');
      if (!near(pos, HAMPER, 3.6)) return fail('too-far');
      if (Object.values(p.hands).some((h) => h.tin === payload.tin)) return fail('someone-else');
      p.hands[id] = { tin: payload.tin };
      return { ok: true, tin: payload.tin };
    }
    case 'first-sale': {
      if (p.phase !== 'first') return fail('not-ready');
      if (!LANES.some((n) => near(pos, registerAt(n), 3.3))) return fail('too-far');
      if (!hand?.tin) return fail('no-tin');
      if (hand.tin !== FIRST_TIN) { slip(p, 'wrong peaches'); delete p.hands[id]; return fail('wrong-tin', { changed: true }); }
      if (Math.round(Number(payload.cents)) !== FIRST_PRICE) { slip(p, 'wrong price for the peaches'); return fail('wrong-first-price', { changed: true }); }
      p.phase = 'open'; p.won = true; p.openedAt = now; room.escapedAt = now;
      p.hands = {};
      return { ok: true, phase: 'open' };
    }

    // ----- Calls over the speakers, and the bits of fun -----
    case 'call': {
      const item = PRODUCTS.find((x) => x.id === payload.product);
      if (!item) return fail('bad');
      if (!near(pos, item.at, 4.4)) return fail('too-far');
      return { ok: true, call: item.id };
    }
    case 'fun': return ['gumball', 'rocket', 'radio'].includes(payload.what) ? { ok: true, fun: payload.what } : fail('bad');

    case 'hint': {
      const puzzle = payload.puzzle;
      if (!availableHints(p).includes(puzzle) && !(p.hints[puzzle] > 0)) return fail('no-hint');
      const used = p.hints[puzzle] ?? 0;
      if (used >= 3) return { ok: true, level: 3 };
      p.hints[puzzle] = used + 1;
      p.hintCount++;
      return { ok: true, level: used + 1 };
    }
    default: return fail('unknown-action');
  }
}

export function availableHints(p) {
  if (p.won) return [];
  const out = DEPT_IDS.filter((d) => !p.done[d] && unlocked(p, d));
  if (p.phase === 'drill') out.push('rush');
  if (p.phase === 'first') out.push('first');
  return out.filter((d) => HINTS.some((h) => h.id === d));
}

// Jump ahead (tests and ?debug=1): 'signs', 'codes', 'prices', 'floor', 'pallets', 'cans', 'frozen',
// 'bakes', 'cheese' finish that department (and what it needs); 'drill', 'rush' and 'first' go to the end
export function skipTo(room, stage, now = Date.now()) {
  const p = room.puzzle;
  p.started = true;
  room.startedAt ??= now;
  const finish = (d) => {
    if (NEEDS[d]) finish(NEEDS[d]);
    p.done[d] = true;
    if (d === 'signs') p.signs = { ...SIGNS };
    if (d === 'frozen') p.dials = { ...DIALS };
    if (d === 'floor') { dukeReset(p.duke); p.duke.mask = FULL; }
    if (d === 'pallets') { p.pallets = PALLETS.map(([v, r, c]) => (v ? r : c)); for (const [i, n] of PALLET_MOVES) p.pallets[i] += n; }
    if (d === 'cans') p.cans = PYRAMID_ROWS.map((r) => [...r]);
    if (d === 'bakes') for (const o of OVENS) p.ovens[o] = { out: now };
  };
  if (DEPT_IDS.includes(stage)) { finish(stage); if (doneCount(p) === DEPT_IDS.length && p.phase === 'work') p.phase = 'drill'; return; }
  for (const d of DEPT_IDS) finish(d);
  p.phase = 'drill';
  if (stage === 'rush') { p.rush = { startedAt: now, endsAt: now + RUSH_MS, lanes: rushItems(p, rushLanes(room.players.size)) }; p.tries++; }
  if (stage === 'first') { p.phase = 'first'; p.rush = null; }
}
