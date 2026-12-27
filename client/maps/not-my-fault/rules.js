// Not My Fault (map 30): the rules the host runs. Pure logic, no DOM or Three.js, so every puzzle is unit tested (test/not-my-fault.test.js). The
// story and the puzzles are in design/maps/30-not-my-fault.md; the shuffling is in data.js, the ground plan in ground.js, and the science in
// quakes.js (circles), shaker.js (pendulums), plates.js (the Syrup Sea) and lava.js (the hill). All the English is in words.js.
//
// State (room.puzzle) is plain JSON, sent to everybody after each change:
//   game     how this game was shuffled (data.js shuffleGame)
//   done     which jobs are finished; when: the time each was
//   read     which notes, sheets and charts somebody has looked at
//   beat     the jump test that's running: { t0, got: { [beat]: [players] } } or null; last: the one before it, with ok
//   reels    three reels of string: { km, q, by }; walk: { [player]: reel }; arcs: arcs[reel][quake] = { km, mask } or null
//   flags    where each flag stands: null | [x, y] on the floor map
//   hands    { [player]: 'f0'.. a flag | 'r0'.. a jar | 'key' | 'west' | 'east' (halves of the platter) }
//   things   where the key and the halves are: 'none' | 'home' | 'hand' | 'set' | [x, y, z]
//   shake    the pendulums: { sw, t, lit } (shaker.js), lit: how many of the three are awake
//   counter  the jar in the counter, or null; counts: { [isle]: true } once it was counted
//   dials    [west speed, east speed, direction] as numbers of their lists
//   sea      { pos, from, t, ram, turns }: the plates now, where they were before the last turn, when that was, and the mountain [i, j] or null
//   clay     cells with a clay wall on the model; jug: which vent the jug is over; pour: { t, path, end }
//   lava     { walls, n, t, hot, cool, water, wt, spills } or null: the real thing (see `run`)
//   pumps    { [player]: since when }; aims: { [player]: nozzle }
//   news     the last few things that happened: { n, k, by, ... }
//   jam      per job: nobody can guess again until then
import { shuffleGame, BEATS, BEAT_MS, SPEEDS, COMPASS, ISLES, clicks } from './data.js';
import * as Q from './quakes.js';
import * as K from './shaker.js';
import * as P from './plates.js';
import * as L from './lava.js';
import { SPOTS, SLAB, SPAWN, NORTH, BOAT, SHORE, atDesk, placeOf, groundAt, pierY, onFloor, cellAt } from './ground.js';
import { HINTS, READS } from './words.js';
import { INTRO } from './intro.js';

export const info = Object.freeze({
  id: 'not-my-fault',
  title: 'Not My Fault',
  look: 'survey',
  difficulty: 8,
  minPlayers: 2,
  maxPlayers: 7,
  minutes: 70,
  intro: INTRO.seconds,
  blurb: 'Storr Island, 1968. A brother and a sister who haven\'t spoken for thirty years share a station on a brand-new volcano, right on the crack where the ground pulls apart. This afternoon it opens. Jump up an earthquake, ride the floor plates, build a mountain, and talk the lava into going somewhere useful.',
});
export const HOLD_TARGETS = ['reel', 'pump'];
export const JAM_MS = 10000, TURN_MS = 1300; // a turn of a valve takes this long
export const CELL_MS = 1050, COOL_S = 3.2, WAIT_MS = 15000, BACK = 6; // lava: one cell, the seconds of water a flag needs, how long the front waits there, how far back it starts again
export const PUMP = 0.17, SPRAY = 0.16; // of a full tank, a second
export const SHEETS = ['sheet0', 'sheet1', 'sheet2'], OLD = ['old0', 'old1', 'old2'], CHARTS = ['chartW', 'chartE', 'isles'];
export const NOTES = Object.keys(READS);
export const ALL_READS = [...NOTES, ...SHEETS, ...OLD, ...CHARTS, 'card'];

export function createPuzzle(rand = Math.random) {
  const game = shuffleGame(rand);
  return {
    started: false, game, when: {}, done: Object.fromEntries(['jump', 'map', 'shaker', 'hall', 'sea', 'model', 'lava', 'boat'].map((k) => [k, false])),
    read: {}, beat: null, last: null, reels: [0, 1, 2].map((i) => ({ km: 20, q: i, by: null })), walk: {}, arcs: [0, 1, 2].map(() => [null, null, null]), flags: [null, null, null],
    hands: {}, things: { key: 'none', west: 'home', east: 'home' }, shake: { sw: K.still(), t: 0, lit: 0 }, counter: null, counts: {}, dials: [0, 0, 0],
    sea: { pos: game.tank.pos, from: game.tank.pos, t: 0, ram: null, turns: 0 }, clay: [], jug: 0, pour: null, plan: null, lava: null, pumps: {}, aims: {},
    stats: {}, news: [], jam: {}, wrongs: {}, slips: {}, hints: {}, hintCount: 0, won: false,
  };
}

const fail = (reason, extra) => ({ ok: false, reason, ...extra });
const near = (pos, at, reach = 3.5) => Boolean(pos) && Math.hypot(pos[0] - at[0], pos[2] - at[1]) <= reach;
const slip = (p, what) => { p.slips[what] = (p.slips[what] ?? 0) + 1; };
const whole = (v, n) => (Number.isInteger(v) && v >= 0 && v < n ? v : -1);
const tell = (p, k, by = null, extra) => { p.news = [...p.news.slice(-5), { n: (p.news.at(-1)?.n ?? 0) + 1, k, by, ...extra }]; };
const stat = (p, id, k, n = 1) => { const s = (p.stats[id] ??= {}); s[k] = (s[k] ?? 0) + n; };

const hills = new Map(); // worked out once a seed: it's a list of 280 numbers, too long to send with every change
export const hillOf = (p) => { const s = p.game.hill; if (!hills.has(s)) hills.set(s, L.hillFrom(s)); return hills.get(s); };
export const pinAt = (p, s) => onFloor(...p.game.quakes.pins[s]);
export const handOf = (p, id) => p.hands[id] ?? null;
export const isHeld = (p, what) => Object.values(p.hands).includes(what);
export const flagged = (p) => p.flags.every(Boolean);
export const stageOf = (p) => (p.won ? 'won' : p.done.lava ? 'boat' : p.lava ? 'lava' : p.done.model ? 'ready' : p.done.sea ? 'model' : p.done.hall ? 'sea' : p.done.jump ? 'station' : p.started ? 'jump' : 'waiting');
export const swingsAt = (p, now) => (p.shake.t ? K.fade(p.shake.sw, Math.max(0, (now - p.shake.t) / 1000)) : p.shake.sw);
export const waterAt = (p, now) => (p.lava ? Math.max(0, Math.min(1, p.lava.water + (Object.keys(p.pumps).length * PUMP * Math.max(0, now - p.lava.wt)) / 1000)) : 0);
// The real lava's way: with the walls that are frozen so far
const ways = new Map(); // (asked for several times a frame)
export function lavaPath(p) {
  const walls = p.lava?.walls ?? [], k = `${p.game.hill}|${p.game.quakes.vent}|${walls}`; let way = ways.get(k);
  if (!way) { if (ways.size > 50) ways.clear(); way = L.flow(hillOf(p), p.game.quakes.vent, walls); ways.set(k, way); } return way;
}
export const nextFlag = (p) => { if (!p.lava) return null; const path = lavaPath(p); for (let i = 0; i < path.length; i++) if (p.plan.includes(path[i]) && !p.lava.walls.includes(path[i])) return { cell: path[i], n: i }; return null; };
// Milliseconds for one cell. Once every flag is black there's nothing left to do up there, so it hurries
export const paceOf = (p) => (p.lava.walls.length >= p.plan.length ? 520 : CELL_MS);
// Would the host have something to do now? (Whoever sees that first gives it a nudge, so it doesn't matter whose page is asleep)
export function due(p, now) {
  if (!p.started || p.won) return false; if (p.beat) return now > p.beat.t0 + (BEATS - 1) * BEAT_MS + 780; const v = p.lava; if (!v || p.done.lava) return false;
  return v.hot !== null ? v.cool >= COOL_S || now - v.t > WAIT_MS + 30 : filled(p, now) >= (nextFlag(p)?.n ?? lavaPath(p).length);
}
// How many cells are full: n when it last changed, and one more every CELL_MS while nothing holds it
export const filled = (p, now) => { const v = p.lava; if (!v) return 0; const stop = nextFlag(p)?.n ?? lavaPath(p).length; return v.hot === null ? Math.min(stop, v.n + Math.floor(Math.max(0, now - v.t) / paceOf(p))) : v.n; };

// ---------- Everything that happens by itself ----------
export function settle(room, now) {
  const p = room.puzzle; if (!p.started || p.won) return false; let hit = false;
  if (p.beat && now > p.beat.t0 + (BEATS - 1) * BEAT_MS + 750) { // the last tick has gone by
    const n = room.players.size, got = Array.from({ length: BEATS }, (_x, i) => { const c = new Set(p.beat.got[i] ?? []).size; return c === 0 ? 0 : c === n && n > 1 ? 3 : c === 1 ? 1 : 2; });
    const ok = got.every((v, i) => v === p.game.card[i]); p.last = { got, ok, n: (p.last?.n ?? 0) + 1 }; p.beat = null; hit = true;
    if (ok) { p.done.jump = true; p.when.jump = now; tell(p, 'jump'); } else { slip(p, 'jump'); p.jam.jump = now + 1500; tell(p, 'flat'); }
  }
  for (const r of p.reels) if (r.by && !(room.players.has(r.by) && near(room.players.get(r.by).position, pinAt(p, p.reels.indexOf(r)), 3.4))) { dropReel(p, p.reels.indexOf(r)); hit = true; }
  for (const id of Object.keys(p.walk)) { const q = room.players.get(id)?.position; if (!q || placeOf(q[0], q[2]) !== 'west') { delete p.walk[id]; hit = true; } } // the string stays in the yellow half
  for (const id of Object.keys(p.pumps)) if (!near(room.players.get(id)?.position, SPOTS.pump, 4.2)) { stopPump(p, id, now); hit = true; }
  for (const id of Object.keys(p.aims)) if (!near(room.players.get(id)?.position, SPOTS.nozzles[p.aims[id]], 3.8)) { delete p.aims[id]; hit = true; }
  if (p.lava && !p.done.lava) hit = run(p, now) || hit;
  return hit;
}
const stopPump = (p, id, now) => { if (p.lava) { p.lava.water = waterAt(p, now); p.lava.wt = now; } delete p.pumps[id]; };
const offReels = (p, id) => p.reels.forEach((r, i) => { if (r.by === id) dropReel(p, i); });
function dropReel(p, s) { p.reels[s].by = null; for (const id of Object.keys(p.walk)) if (p.walk[id] === s) delete p.walk[id]; }
// The lava. n cells are full since t; hot: the flagged cell the front is in, until it's cold or has waited WAIT_MS
function run(p, now) {
  const v = p.lava; let hit = false;
  if (v.hot !== null) {
    if (v.cool >= COOL_S) { v.walls = [...v.walls, v.hot]; v.hot = null; v.cool = 0; v.t = now; tell(p, 'black', null, { i: v.walls.length }); hit = true; }
    else if (now - v.t >= WAIT_MS) { v.n = Math.max(0, v.n - BACK); v.hot = null; v.cool = 0; v.t = now; v.spills += 1; slip(p, 'spill'); tell(p, 'spill'); hit = true; }
    return hit;
  }
  const path = lavaPath(p), flag = nextFlag(p), stop = flag?.n ?? path.length, pace = paceOf(p), steps = Math.floor((now - v.t) / pace); if (v.n + steps < stop) return hit;
  v.t += (stop - v.n) * pace; v.n = stop;
  if (flag) { v.hot = flag.cell; v.cool = 0; v.t = now; tell(p, 'front', null, { cell: flag.cell }); } else { p.done.lava = true; p.when.lava = now; p.pumps = {}; p.aims = {}; tell(p, 'lava'); }
  return true;
}

// ---------- Actions ----------
const ANYTIME = ['tick', 'hint', 'read', 'hold-end'];
export function act(room, id, action, payload = {}, now = Date.now()) {
  const p = room.puzzle, before = settle(room, now);
  const res = p.won && !ANYTIME.includes(action) ? fail('finished') : !p.started && !ANYTIME.includes(action) ? fail('need-two') : doAct(room, id, action, payload ?? {}, now);
  if (settle(room, now) || before) res.changed = true;
  return res;
}
const HOME = { west: SPOTS.halfW, east: SPOTS.halfE, key: SPOTS.key };

function doAct(room, id, action, payload, now) {
  const p = room.puzzle, g = p.game, me = room.players.get(id); if (!me) return fail('unknown-player');
  const pos = me.position, held = handOf(p, id), here = placeOf(pos[0], pos[2]);
  const finish = (k, extra) => { p.done[k] = true; p.when[k] = now; tell(p, k, id); return { ok: true, job: k, ...extra }; };
  const jammed = (k) => (now < (p.jam[k] ?? 0) ? fail('jammed', { left: Math.ceil((p.jam[k] - now) / 1000), job: k }) : null);
  const wrong = (k, reason, extra) => { p.wrongs[k] = (p.wrongs[k] ?? 0) + 1; p.jam[k] = now + JAM_MS * Math.min(3, p.wrongs[k]); slip(p, k); return fail(reason, { changed: true, job: k, ...extra }); };
  if (p.aims[id] !== undefined && !['tick', 'hint', 'read', 'spray', 'nozzle', 'hold-end'].includes(action)) delete p.aims[id];
  switch (action) {
    case 'tick': return fail('tick'); // (settle already ran)
    case 'read': {
      const k = String(payload.k); if (!ALL_READS.includes(k)) return fail('bad');
      if (p.read[k]) return { ok: true, k, seen: true };
      p.read[k] = true; stat(p, id, 'read'); return { ok: true, k, changed: true };
    }

    // ----- The front door -----
    case 'land': { // somebody has landed on the slab: t is when, by the host's clock
      if (p.done.jump) return fail('already-done');
      if (!near(pos, [SLAB.x, SLAB.z], SLAB.r + 0.9)) return fail('too-far');
      const t = Number(payload.t); const at = Number.isFinite(t) && Math.abs(t - now) < 700 ? t : now;
      if (!p.beat) { if (now < (p.jam.jump ?? 0)) return fail('settling'); p.beat = { t0: at, got: {} }; }
      const i = Math.round((at - p.beat.t0) / BEAT_MS); if (i < 0 || i >= BEATS) return fail('late');
      const got = (p.beat.got[i] ??= []); if (!got.includes(id)) got.push(id);
      stat(p, id, 'jumps'); return { ok: true, i };
    }

    // ----- Where was it? -----
    case 'hold-start': {
      if (payload.target === 'pump') { if (!p.lava || p.done.lava) return fail('not-yet'); if (!near(pos, SPOTS.pump, 3.9)) return fail('too-far'); p.lava.water = waterAt(p, now); p.lava.wt = now; p.pumps[id] = now; stat(p, id, 'pumped'); return { ok: true, target: 'pump' }; }
      const s = whole(payload.i, 3); if (payload.target !== 'reel' || s < 0) return fail('bad');
      if (p.done.map) return fail('already-done'); if (held) return fail('hands-full');
      const r = p.reels[s]; if (r.by && r.by !== id) return fail('taken'); if (!near(pos, pinAt(p, s), 3.1)) return fail('too-far');
      offReels(p, id); delete p.walk[id]; r.by = id; return { ok: true, target: 'reel', s };
    }
    case 'hold-end': {
      if (p.pumps[id]) { stopPump(p, id, now); return { ok: true }; }
      const s = p.reels.findIndex((r) => r.by === id); if (s < 0) return fail('bad');
      dropReel(p, s); return { ok: true };
    }
    case 'reel': { // longer, shorter, or the next color of chalk
      const s = p.reels.findIndex((r) => r.by === id); if (s < 0) return fail('not-holding'); const r = p.reels[s];
      if (payload.q) r.q = (r.q + 1) % 3; else { const km = r.km + (payload.by > 0 ? Q.STEP : -Q.STEP); if (km < Q.STEP || km > Q.MAX_KM) return fail('end-of-reel'); r.km = km; }
      return { ok: true, km: r.km, q: r.q };
    }
    case 'string': { // take the end of the string, or let it go
      if (p.walk[id] !== undefined) { delete p.walk[id]; return { ok: true, off: true }; }
      const s = whole(payload.i, 3); if (s < 0) return fail('bad'); if (held) return fail('hands-full'); if (p.done.map) return fail('already-done');
      if (!p.reels[s].by) return fail('nobody-holds'); if (p.reels[s].by === id) return fail('own-reel'); if (Object.values(p.walk).includes(s)) return fail('taken'); if (!near(pos, pinAt(p, s), 2.9)) return fail('too-far');
      offReels(p, id); p.walk[id] = s; stat(p, id, 'walked'); return { ok: true, s };
    }
    case 'chalk': {
      const s = p.walk[id]; if (s === undefined) return fail('bad'); const r = p.reels[s], pin = pinAt(p, s), d = Math.hypot(pos[0] - pin[0], pos[2] - pin[1]), k = whole(payload.k, Q.SECTORS);
      if (k < 0 || Math.abs(d - r.km / Q.KM) > 1.1) return fail('slack');
      const a = p.arcs[s][r.q]; if (!a || a.km !== r.km) p.arcs[s][r.q] = { km: r.km, mask: 0 };
      const arc = p.arcs[s][r.q]; if (arc.mask & (1 << k)) return fail('drawn');
      arc.mask |= 1 << k; return { ok: true, s, k };
    }
    case 'flag': {
      const q = held?.[0] === 'f' ? Number(held[1]) : -1; if (q < 0) return fail('no-flag');
      const j = jammed('map'); if (j) return j; const at = [Number(payload.x), Number(payload.y)]; if (!at.every(Number.isFinite) || at[0] < 0 || at[1] < 0 || at[0] > Q.MAP[0] || at[1] > Q.MAP[1]) return fail('off-map');
      if (!near(pos, onFloor(...at), 3.4)) return fail('too-far');
      if (Math.hypot(at[0] - g.quakes.spots[q][0], at[1] - g.quakes.spots[q][1]) > Q.SPOT) return wrong('map', 'flag-falls', { q });
      p.flags[q] = g.quakes.spots[q]; delete p.hands[id]; stat(p, id, 'flags');
      if (flagged(p)) { p.reels.forEach((_r, i) => dropReel(p, i)); return finish('map'); }
      tell(p, 'flag', id, { q }); return { ok: true, q };
    }

    // ----- The shaker -----
    case 'shake': {
      if (p.done.shaker) return fail('already-done'); const side = payload.side === 1 ? 1 : payload.side === -1 ? -1 : 0; if (!side) return fail('bad');
      if (!near(pos, side < 0 ? SPOTS.pushW : SPOTS.pushE, 3.9)) return fail('too-far'); const j = jammed('shaker'); if (j) return j;
      const t = Number(payload.t), at = Math.max(p.shake.t, Number.isFinite(t) && Math.abs(t - now) < 700 ? t : now); if (at - p.shake.t < 180) return fail('too-soon');
      const sw = K.push(p.shake.t ? p.shake.sw : K.still(), p.shake.t ? (at - p.shake.t) / 1000 : 0, side), i = K.awake(sw); p.shake = { ...p.shake, sw, t: at }; stat(p, id, 'pushes');
      if (i < 0) return { ok: true, side };
      p.shake.sw = K.still();
      if (i !== g.shake[p.shake.lit]) { p.shake.lit = 0; return wrong('shaker', 'wrong-one', { i }); }
      p.shake.lit += 1; if (p.shake.lit < 3) { tell(p, 'woke', id, { i }); return { ok: true, side, i }; }
      p.things.key = 'home'; return finish('shaker', { i });
    }

    // ----- Hot rocks -----
    case 'count': {
      const j = held?.[0] === 'r' ? Number(held[1]) : -1; if (!near(pos, SPOTS.counter)) return fail('too-far');
      if (j >= 0) { if (p.counter !== null) return fail('counter-full'); p.counter = j; delete p.hands[id]; p.counts[j] = true; stat(p, id, 'counted'); return { ok: true, j }; }
      if (p.counter === null) return fail('counter-empty'); if (held) return fail('hands-full'); p.hands[id] = `r${p.counter}`; p.counter = null; return { ok: true, what: held };
    }

    // ----- The door to the Syrup Sea -----
    case 'dial': { const i = whole(payload.i, 3); if (i < 0) return fail('bad'); if (p.done.hall) return fail('already-done'); if (!near(pos, SPOTS.dials, 3.6)) return fail('too-far'); const n = i < 2 ? SPEEDS.length : COMPASS.length; p.dials[i] = (p.dials[i] + (payload.by < 0 ? n - 1 : 1)) % n; return { ok: true, i }; }
    case 'door': {
      if (p.done.hall) return fail('already-done'); const j = jammed('hall'); if (j) return j; if (!near(pos, SPOTS.dials, 3.6) && !near(pos, SPOTS.hallDoor, 3.9)) return fail('too-far');
      if (SPEEDS[p.dials[0]] !== g.west || SPEEDS[p.dials[1]] !== g.east || p.dials[2] !== g.rocks.dir) return wrong('hall', 'door-shut'); return finish('hall');
    }

    // ----- The Syrup Sea -----
    case 'key': { if (held !== 'key') return fail('no-key'); if (!atDesk(pos[0], pos[2])) return fail('too-far'); delete p.hands[id]; p.things.key = 'set'; tell(p, 'valves', id); return { ok: true }; }
    case 'valve': {
      const b = whole(payload.b, g.tank.burners.length); if (b < 0) return fail('bad'); if (!atDesk(pos[0], pos[2])) return fail('too-far'); if (p.things.key !== 'set') return fail('locked');
      if (p.sea.t && now - p.sea.t < TURN_MS) return fail('settling'); const heat = Boolean(payload.heat), t = P.turn(p.sea.pos, g.tank.burners[b], heat);
      const r = t.ram[0] ?? (p.sea.ram && P.seam(t.pos, ...p.sea.ram).length && !t.moved.some((i) => p.sea.ram.includes(i)) ? p.sea.ram : null);
      if (!t.moved.length && !t.ram.length) return { ok: true, b, heat, still: true, warm: P.topAt(p.sea.pos, ...g.tank.burners[b]) >= 0 };
      p.sea = { pos: t.pos, from: p.sea.pos, t: now, ram: r, turns: p.sea.turns + 1, dived: t.moved.filter((i) => P.PLATES[i].k === 'o' && P.PLATES.some((q, k) => q.k === 'c' && P.touching(i, t.pos[i], k, t.pos[k]) && P.topAt(t.pos, ...t.pos[i]) !== i)) };
      stat(p, id, 'valves'); if (t.ram.length) tell(p, 'mountain', id, { ram: r, dock: P.atDock(t.pos, ...r) }); return { ok: true, b, heat };
    }
    case 'stir': { if (!atDesk(pos[0], pos[2])) return fail('too-far'); if (p.things.key !== 'set') return fail('locked'); if (p.sea.t && now - p.sea.t < TURN_MS) return fail('settling'); p.sea = { pos: g.tank.pos, from: p.sea.pos, t: now, ram: null, turns: p.sea.turns + 1, dived: [] }; return { ok: true }; }
    case 'lever': { if (p.done.sea) return fail('already-done'); if (!p.done.hall || pos[2] > NORTH.z1 + 0.2 || !near(pos, SPOTS.northLever)) return fail('too-far'); stat(p, id, 'climbed'); return finish('sea'); }
    case 'splash': { slip(p, 'splash'); stat(p, id, 'splashes'); tell(p, 'splash', id); return { ok: true }; }

    // ----- The model -----
    case 'clay': {
      const i = whole(payload.i, L.W * L.H); if (i < 0 || L.row(i) < 1 || L.row(i) > L.H - 2) return fail('no-clay-there'); if (p.done.model) return fail('already-done'); if (here !== 'hut') return fail('too-far');
      if (p.clay.includes(i)) p.clay = p.clay.filter((c) => c !== i); else { if (p.clay.length >= L.WALLS) return fail('no-more-clay'); p.clay = [...p.clay, i]; } p.pour = null; return { ok: true, i };
    }
    case 'jug': { const v = whole(payload.v, 6); if (v < 0) return fail('bad'); if (p.done.model) return fail('already-done'); if (here !== 'hut') return fail('too-far'); p.jug = v; p.pour = null; return { ok: true, v }; }
    case 'pour': {
      if (p.done.model) return fail('already-done'); if (here !== 'hut') return fail('too-far'); const path = L.flow(hillOf(p), p.jug, p.clay), end = L.ending(path); p.pour = { t: now, path, end }; stat(p, id, 'poured');
      if (end !== 'harbor') return { ok: true, end };
      if (!p.done.map) return fail('which-vent', { changed: true, end }); const j = jammed('model'); if (j) return { ...j, changed: true }; if (p.jug !== g.quakes.vent) return wrong('model', 'not-there', { end });
      const used = p.clay.filter((c) => L.ending(L.flow(hillOf(p), p.jug, p.clay.filter((x) => x !== c))) !== 'harbor' || path.some((q) => Math.abs(L.col(q) - L.col(c)) + Math.abs(L.row(q) - L.row(c)) === 1));
      p.plan = trim(hillOf(p), p.jug, used.length ? used : p.clay); return finish('model', { end });
    }

    // ----- The real thing -----
    case 'start': { if (!p.done.model) return fail('not-yet'); if (p.lava) return fail('already-done'); if (!near(pos, SPOTS.start)) return fail('too-far'); p.lava = { walls: [], n: 0, t: now, hot: null, cool: 0, water: 0.5, wt: now, spills: 0 }; tell(p, 'start2', id); return { ok: true }; }
    case 'nozzle': { const i = whole(payload.i, 3); if (i < 0) return fail('bad'); if (p.aims[id] === i) { delete p.aims[id]; return { ok: true, off: true }; } if (held) return fail('hands-full'); if (Object.values(p.aims).includes(i)) return fail('taken'); if (!near(pos, SPOTS.nozzles[i])) return fail('too-far'); p.aims[id] = i; return { ok: true, i }; }
    case 'spray': { // the water's on: cell is where it comes down; sent four times a second
      const i = p.aims[id]; if (i === undefined || !p.lava || p.done.lava) return fail('bad'); const v = p.lava, dt = Math.min(0.4, Math.max(0, (now - (v.sp?.[id] ?? now - 250)) / 1000)), w = waterAt(p, now);
      if (w <= 0.005) return fail('dry'); v.water = Math.max(0, w - SPRAY * dt); v.wt = now; v.sp = { ...v.sp, [id]: now };
      const c = whole(payload.cell, L.W * L.H); if (v.hot === null || c < 0 || !inReach(i, v.hot) || Math.abs(L.col(c) - L.col(v.hot)) > 1 || Math.abs(L.row(c) - L.row(v.hot)) > 1) return { ok: true, miss: true };
      v.cool += dt; stat(p, id, 'cooled', dt); return { ok: true };
    }

    // ----- The boat -----
    case 'bell': {
      if (!p.done.lava) return fail('not-yet'); if (!near(pos, SPOTS.bell)) return fail('too-far'); if (p.things.west !== 'set' || p.things.east !== 'set') return fail('no-platter');
      const away = [...room.players.values()].filter((q) => placeOf(q.position[0], q.position[2]) !== 'boat'); if (away.length) return fail('not-everybody', { names: away.map((q) => q.name) });
      p.won = true; p.done.boat = true; p.when.won = now; room.escapedAt = now; tell(p, 'won', id); return { ok: true, job: 'boat' };
    }
    case 'plate': { if (held !== 'west' && held !== 'east') return fail('no-half'); if (!p.done.lava) return fail('not-yet'); if (!near(pos, SPOTS.table, 4.1)) return fail('too-far'); delete p.hands[id]; p.things[held] = 'set'; tell(p, 'half', id, { both: p.things.west === 'set' && p.things.east === 'set' }); return { ok: true, what: held }; }

    // ----- Things to carry -----
    case 'take': {
      const k = String(payload.what); if (held) return fail('hands-full'); if (isHeld(p, k)) return fail('taken');
      if (/^f[0-2]$/.test(k)) { if (p.flags[Number(k[1])]) return fail('already-done'); if (!near(pos, SPOTS.flags)) return fail('too-far'); }
      else if (/^r[0-4]$/.test(k)) { if (p.counter === Number(k[1])) return fail('in-counter'); if (!near(pos, SPOTS.jars(g.rocks.shelf.indexOf(Number(k[1]))))) return fail('too-far'); }
      else if (k in p.things) { const at = p.things[k]; if (at === 'home' ? !near(pos, HOME[k]) : Array.isArray(at) ? !near(pos, [at[0], at[2]]) : true) return fail('too-far'); p.things[k] = 'hand'; } else return fail('bad');
      offReels(p, id); delete p.walk[id]; p.hands[id] = k; return { ok: true, what: k }; // one thing at a time
    }
    case 'drop': { if (!held) return fail('empty-handed'); letGo(p, id, pos); return { ok: true, what: held }; }
    case 'hint': { const k = String(payload.puzzle); if (!availableHints(p).includes(k) || (p.hints[k] ?? 0) >= 3) return fail('no-hint'); p.hints[k] = (p.hints[k] ?? 0) + 1; p.hintCount += 1; return { ok: true, puzzle: k, level: p.hints[k] }; }
    default: return fail('unknown-action');
  }
}
// Only the walls the lava really runs into get a flag, in the order it meets them
export function trim(h, vent, clay) {
  const out = []; let walls = [];
  for (let i = 0; i <= clay.length; i++) { const hit = L.flow(h, vent, walls).find((c) => clay.includes(c) && !walls.includes(c)); if (hit === undefined) break; walls = [...walls, hit]; out.push(hit); }
  return out;
}
// A nozzle reaches this far along the hill
export const REACH = 23; export const inReach = (i, cell) => { const [x, z] = cellAt(L.col(cell), L.row(cell)), [nx, nz] = SPOTS.nozzles[i]; return Math.hypot(x - nx, z - nz) <= REACH && Math.abs(z - nz) <= 9; };
// Flags and jars go back where they belong; the key and the halves lie where they were let go
function letGo(p, id, pos) { const k = p.hands[id]; delete p.hands[id]; if (p.things[k] !== undefined) p.things[k] = rest(pos[0], pos[2]).map((v) => +v.toFixed(2)); }
export function rest(x, z) {
  if (x > -6.2 && x < 6.2 && z < -7.8 && z > -22.6) return [2, 0, -6]; // never in the syrup
  if (Math.abs(x) < 1.4 && z < 7 && z > -2.3) return [x < 0 ? -1.8 : 1.8, 0, z]; // nor down the crack
  if (x > 34 && z > SHORE.z1) { const table = Math.abs(x - SPOTS.table[0]) < 0.9 && Math.abs(z - SPOTS.table[1]) < 0.9, q = table ? SPOTS.table[1] - 1.1 : z > 11 && z < 12.9 ? 12.9 : z; return [Math.max(38.6, Math.min(42.2, x)), q > 11.5 ? BOAT.y : pierY(x, q), q]; } // on the pier or on deck, not on the plank between them
  if (x > 36 && z > SHORE.z0) return [x, pierY(x, z), z]; // where the lava came down
  if (x > 21.4 && z < -4) return [19.5, groundAt(19.5, z), z];
  if (Math.hypot(x - SPOTS.northLever[0], z - SPOTS.northLever[1]) < 0.9) x = SPOTS.northLever[0] + 1; // by the lever, not on it
  if (Math.abs(x - SPOTS.model[0]) < 1.2 && Math.abs(z - SPOTS.model[1]) < 1.5) z = SPOTS.model[1] + 1.65; // on the floor by the model, not on it
  return [x, groundAt(x, z), z];
}

// ---------- Hints ----------
export const PLATE = ['the wide land', 'the long land', 'the wide sea plate', 'the small sea plate'];
// on: the plates somebody stands on now (-1: the south dock)
export function lastHint(p, k, on = [-1]) {
  const g = p.game, h = hillOf(p);
  switch (k) {
    case 'jump': return `${g.card.map((v) => ['nobody', 'one', '', 'everybody'][v]).join(', ')}.`;
    case 'map': { const q = p.flags.findIndex((f) => !f), n = ['salmon', 'mustard', 'lilac'][q], [x, y] = g.quakes.spots[Math.max(0, q)]; return `The ${n} quake: ${g.quakes.lags[q].map((l) => Q.kmOf(l)).join(', ')} km from the first, second and third reel. That's ${x.toFixed(1)} squares from the left edge of the map and ${y.toFixed(1)} from the top.`; }
    case 'stripes': return `Ida's side goes ${g.west} centimeters a year, Bram's side ${g.east}.`;
    case 'shaker': return `The strips have ${g.shake.map((i) => K.waves(i).toFixed(0)).join(', ')} waves. One wave takes ${g.shake.map((i) => K.T[i]).join(', then ')} seconds: ${g.shake.map((i) => `number ${i + 1}`).join(', ')} counting from the shortest.`;
    case 'rocks': return `${g.rocks.isles.find((i) => i.age === 1).n} is the youngest. The floor is going ${COMPASS[g.rocks.dir]}.`;
    case 'sea': {
      if (p.sea.ram && P.atDock(p.sea.pos, ...p.sea.ram)) return 'The mountain is where it has to be. Over it, and up to the lever.';
      const s = P.guide(p.sea.pos, g.tank.burners, on); if (!s) return 'From here it\'s hard. Pull the plug (the black knob), and the plates float back to where they were.';
      let at = s.from, text = at < 0 ? '' : `Whoever is on ${PLATE[at]}: `; for (const x of s.slice(0, 5)) { if (x.on !== at) { text += `${text.endsWith(': ') ? 'over' : text ? '. Then over' : 'Somebody goes from the south dock'} ${x.on < 0 ? 'to the south dock' : `to ${PLATE[x.on]}`}: `; at = x.on; } else if (!text.endsWith(': ')) text += text ? ', ' : 'From the south dock: '; text += `${x.heat ? 'red' : 'blue'} ${x.b + 1}`; }
      return `${text}${s.length > 5 ? `. That's 5 of ${s.length}: ask again from there` : ', and there\'s your mountain. Over it, and up to the lever'}.`;
    }
    case 'model': { const w = L.plan(h, g.quakes.vent); return `It opens at ${'ABCDEF'[g.quakes.vent]}. Walls at ${w.map((i) => `${L.col(i) + 1} across and ${L.row(i) + 1} down`).join(', ')}.`; }
    case 'lava': { const f = nextFlag(p); if (!f) return 'It\'s going the right way. Let it.'; const n = SPOTS.nozzles.map((_x, i) => i).filter((i) => inReach(i, f.cell)).map((i) => ['the top', 'the middle', 'the bottom'][i]); return `The next flag: from ${n.join(' or ')} nozzle.`; }
    default: return 'Ida\'s half is on the wall in the northeast corner of the yellow side, Bram\'s in the northeast corner of the blue side. Out to the pier, onto the boat\'s table, then ring the bell with everybody aboard.';
  }
}
export function availableHints(p) {
  if (p.won || !p.started) return []; const d = p.done, open = {};
  if (!d.jump) open.jump = true; else { open.map = !d.map; if (!d.hall) { open.stripes = true; open.rocks = true; } open.shaker = !d.shaker; if (d.hall && !d.sea) open.sea = true; if (d.sea && !d.model) open.model = true; if (d.model && !d.lava) open.lava = true; if (d.lava) open.boat = true; }
  return Object.keys(HINTS).filter((k) => open[k]);
}

// ---------- Coming and going ----------
export function spawn(room, player) { const [x, z] = SPAWN[(player.slot ?? room.players.size) % SPAWN.length]; player.rotationY = 0; return [x, 1.6, z]; }
export function onJoin(room, _player, now = Date.now()) { const p = room.puzzle; if (p.started || room.players.size < info.minPlayers) return; p.started = true; room.startedAt = now; tell(p, 'start'); }
export function onLeave(room, id) {
  const p = room.puzzle, now = Date.now(), pos = room.players.get(id)?.position ?? [0, 0, 8.5];
  if (p.hands[id]) letGo(p, id, pos); offReels(p, id); delete p.walk[id]; delete p.aims[id]; if (p.pumps[id]) stopPump(p, id, now);
}
export function skipTo(room, stage, now = Date.now()) {
  const p = room.puzzle, g = p.game, order = ['jump', 'station', 'sea', 'model', 'ready', 'lava', 'boat', 'end'], n = order.indexOf(stage); if (n < 0) return;
  if (!p.started) { p.started = true; room.startedAt = now; } const did = (...ks) => { for (const k of ks) { p.done[k] = true; p.when[k] ??= now; } };
  if (n >= 1) { did('jump'); p.beat = null; }
  if (n >= 2) { did('map', 'shaker', 'hall'); p.flags = [...g.quakes.spots]; p.things.key = 'set'; p.hands = {}; p.walk = {}; p.reels.forEach((r) => { r.by = null; }); p.dials = [SPEEDS.indexOf(g.west), SPEEDS.indexOf(g.east), g.rocks.dir]; }
  if (n >= 3) did('sea');
  if (n >= 4) { did('model'); p.jug = g.quakes.vent; p.clay = [...L.plan(hillOf(p), p.jug)]; p.plan = trim(hillOf(p), p.jug, p.clay); p.pour = null; }
  if (n >= 5) p.lava ??= { walls: [], n: 0, t: now, hot: null, cool: 0, water: 0.5, wt: now, spills: 0 };
  if (n >= 6) { did('lava'); p.lava = { ...p.lava, walls: [...p.plan], hot: null, t: now }; p.lava.n = lavaPath(p).length; p.pumps = {}; p.aims = {}; }
  if (n >= 7) { p.things = { key: 'set', west: 'set', east: 'set' }; p.won = true; did('boat'); p.when.won = now; room.escapedAt = now; }
}
export { ISLES, SPEEDS, COMPASS, clicks };
