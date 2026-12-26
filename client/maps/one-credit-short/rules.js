// One Credit Short (map 28): the rules the host runs. Pure logic, no DOM or Three.js, so every puzzle is unit tested
// (test/one-credit-short.test.js). The story and the puzzles are in design/maps/28-one-credit-short.md; the building is in
// school.js, the custodian in leon.js, the car in car.js, the shuffling in data.js and all the words in words.js.
//
// State (room.puzzle) is plain JSON, sent to everybody after each change:
//   game     how this game was shuffled (data.js shuffleGame)
//   done     which jobs are finished; when: the time each was
//   leon     what he's doing (a plan, see leon.js); tau: how far he was into his rounds when he last left them
//   call     the telephone: { by, from, to, as, t0, got, at, step, strikes, menu, keep, last, end } or null
//   facts    cap, cake, name: what he has let slip; heard: { [who you were]: how many of his lines }
//   film     the frame in the reader; seen: record, table, memo
//   board    the class in each of the seven periods, or null; walk: { n: punches so far, at, by, grass: been across a courtyard since }
//   row      the twelve lockers; cake: [size, frosting up] from the bottom; spell: tiles touched
//   stands   which sheet is on each of the four; tuner: what each last sounded; banner: { s, r } on each of the thirteen spaces
//   sten     { [player]: { s, r } }: a stencil in somebody's hand
//   car, seats { wheel, pedals }, bumps
//   items    { [what]: { at: 'none' | 'home' | 'hand' | 'lost' | 'set' | [x, y, z], by, size } }
//   loose    { [n]: when it was opened }; tight: { [n]: when he shut it }; ajar: when somebody pushed the Quad's doors open
//   hid      { [player]: which locker they're standing in }; cords: { cord0: player }; shh: when it's time to let go
//   news     the last few things that happened: { n, k, by, ... }
//   jam      per job: nobody can guess again until then
import {
  PHONES, CLASSES, ROW, rowZ, Z13, LOOSE, LOOSE_MS, HIDES, insideHide, frontOf, SPOTS, HOME, FRONT, QUAD_DOOR, STAND_AT, CORDS, STAGE, PLACE_BOX, BANNER_Z, spaceX, tileAt, SPAWN, LEG_MS,
  placeOf, phoneAt, clockAt, wayTo, toHall, tidy, walkMeters,
} from './school.js';
import { roundOf, leonAt, planEnds, whenAt, noticed, clearHall, SPEED, HURRY, RANGE, HEARS, TIDY_FROM } from './leon.js';
import { STARTS, LOT, drive, carAt, carStops, isParked, spotIn, SIDE } from './car.js';
import { shuffleGame, seeded, CAPS, FLAVORS, NAMES, YEARS, TICKS, FILM, swing, turnOver, cakeKey, CAKE_DONE, LAYERS, ELEMENTS, cellOf, said, BANNER, LETTERS, readsAs, stencilsFor, inTune, soundsIn, makesIt, fits, BY_HALLS, ACROSS } from './data.js';
import { FACTS, STORIES, ASK, BYE, CAUGHT, HINTS, NOTES, SHUTS } from './words.js';
import { INTRO } from './intro.js';

export const info = Object.freeze({
  id: 'one-credit-short',
  title: 'One Credit Short',
  look: 'homeroom',
  difficulty: 7.5,
  minPlayers: 2,
  maxPlayers: 5,
  minutes: 65,
  intro: INTRO.seconds,
  blurb: 'Tamarack High, June 2012, the last evening of the school year. Leon the custodian left here one credit short in 1971 and never went home. Tonight the senior class is giving him a graduation, and he mustn\'t find out. He\'s still in the building, he answers every telephone, and he will walk you out with a cookie if he catches you in the halls.',
});
export const HOLD_TARGETS = CORDS.map((_, i) => `cord${i}`);

export const JAM_MS = 10000; // after a wrong answer; twice that after the second for the same job, three times from the third on
export const READ_MS = 1200, SILENT_MS = 16000, LAST_MS = 6500, END_MS = 2600; // on the telephone
export const FAX_MS = 9000, BUS_MS = 15000, AJAR_MS = 12000, TIGHT_MS = 20000, WAIT_MS = 9000;
export const ITEMS = ['antler', 'card', 'flavor', 'capgown', 'cake', 'diploma', 'folder', 'banner'];
export const PLACES = { diploma: SPOTS.lectern, cake: SPOTS.stand, capgown: SPOTS.chair, folder: SPOTS.music, banner: SPOTS.rope }; // in the Quad
export const HOMES = { antler: SPOTS.antler, card: SPOTS.board, flavor: SPOTS.bottle, capgown: [ROW.x, Z13], cake: SPOTS.cake, diploma: SPOTS.computer, folder: SPOTS.baton, banner: [13, BANNER_Z] };
export const NEEDS = ['proof', 'diploma', 'cake', 'capgown', 'folder', 'banner', 'crowd'];
export const SEATS = { wheel: [1.25, -0.4], pedals: [1.25, 0.4] }; // ahead of the back axle, and to the right
const CELLS = [...BANNER].map((c, i) => (c === ' ' ? -1 : i)).filter((i) => i >= 0);
export const letterAt = (i) => [spaceX(CELLS[i]), BANNER_Z];

const ROUNDS = {};
export const roundFor = (p) => { const { east, west } = p.game.route; return (ROUNDS[`${east}${west}`] ??= roundOf({ east, west })); };
export const poseOf = (p, now) => leonAt(p.leon, now, roundFor(p));

export function createPuzzle(rand = Math.random) {
  const game = shuffleGame(rand);
  return {
    started: false, game, when: {},
    done: Object.fromEntries(['record', 'keys', 'plan', 'walk', 'proof', 'row', 'layers', 'cake', 'spell', 'band', 'paint', 'car', 'crowd', 'print', 'all', 'quad'].map((k) => [k, false])),
    leon: { mode: 'round', t0: 0, off: 0 }, tau: 0,
    call: null, facts: { cap: false, cake: false, name: false }, heard: {},
    film: null, seen: { record: false, table: false, memo: false }, board: Array(7).fill(null), walk: { n: 0, at: 0, by: null },
    row: Array(12).fill(false), cake: game.cake, flips: 0, spell: [], stands: [null, null, null, null], tuner: [null, null, null, null], played: 0, banner: Array(LETTERS.length).fill(null), sten: {},
    car: { ...STARTS[game.car], w: 0, g: 0, t0: 0, s: 0, hit: null }, seats: { wheel: null, pedals: null }, bumps: 0,
    items: Object.fromEntries(ITEMS.map((k) => [k, { at: k === 'antler' ? 'home' : 'none', by: null }])), fax: null, bus: null,
    loose: {}, tight: {}, ajar: null, hid: {}, cords: {}, shh: null, early: 0, shut: 0,
    cookies: 0, stats: {}, news: [], seq: 0, heardRun: 0, jam: {}, wrongs: {}, read: {},
    won: false, slips: {}, hints: {}, hintCount: 0,
  };
}

const fail = (reason, extra) => ({ ok: false, reason, ...extra });
const gap = (pos, at) => Math.hypot(pos[0] - at[0], pos[pos.length - 1] - at[at.length - 1]);
const near = (pos, at, reach = 2.9) => Boolean(pos) && gap(pos, at) <= reach;
// Where a thing lies once you let go of it: never where the cars go, and never within a spot
// that's waiting for something (you'd aim at that spot, and not at the thing)
export function layAt([x, , z], here) {
  if (here === 'quad') for (const [a, b] of Object.values(PLACE_BOX)) if (x > a[0] - 0.2 && x < b[0] + 0.2 && z > a[2] - 0.2 && z < b[2] + 0.2) { z = b[2] + 0.3; break; }
  if (here === 'lot' && x > LOT.x0 - 0.3 && z > LOT.z0 - 0.3 && z < LOT.z1 + 0.3 && x < LOT.x1 + 0.3) { // onto the nearest sidewalk
    const west = x - LOT.x0, north = z - LOT.z0, south = LOT.z1 - z, least = Math.min(west, north, south);
    if (least === west) x = LOT.x0 - 0.6; else z = least === north ? LOT.z0 - 0.7 : LOT.z1 + 0.8;
  }
  const up = here === 'quad' && x > STAGE.x0 && x < STAGE.x1 && z < STAGE.z1 ? STAGE.y : 0;
  return [+x.toFixed(2), up, +z.toFixed(2)];
}
const slip = (p, what) => { p.slips[what] = (p.slips[what] ?? 0) + 1; };
const whole = (v, n) => (Number.isInteger(v) && v >= 0 && v < n ? v : -1);
const tell = (p, k, by = null, extra) => { p.news = [...p.news.slice(-5), { n: (p.news.at(-1)?.n ?? 0) + 1, k, by, ...extra }]; };
const stat = (p, id, k, n = 1) => { const s = (p.stats[id] ??= {}); s[k] = (s[k] ?? 0) + n; };
const roll = (p) => seeded(p.game.seed + (p.seq += 1) * 7919);
const mix = (r, a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

export const holdOf = (p, id) => ITEMS.find((k) => p.items[k].by === id) ?? null;
export const inPlace = (p, k) => (k === 'proof' ? p.done.proof : k === 'crowd' ? p.done.crowd : p.items[k].at === 'set');
export const placed = (p) => NEEDS.filter((k) => inPlace(p, k)).length;
export const stageOf = (p) => (p.won ? 'won' : p.done.quad ? 'shh' : p.done.all ? 'last' : p.started ? 'evening' : 'waiting');
export const hasPass = (p, id) => !p.done.all && p.items.antler.by === id; // the hall pass isn't good for the last round
// Somebody he can't do anything about: in a locker, behind the scenes, or with the pass
export const unseen = (p, id) => !p.started || p.won || p.done.quad || p.hid[id] !== undefined || hasPass(p, id) || p.seats.wheel === id || p.seats.pedals === id;
export const topicLines = (as) => (FACTS[as]?.steps ?? STORIES[as].lines).length;
export const knowsYou = (p, as) => (FACTS[as] ? p.facts[as] : (p.heard[as] ?? 0) >= topicLines(as)); // then it's only a short talk
const linesOf = (c) => (c.again ? STORIES.again.lines.length : topicLines(c.as));
export const seatSpot = (p, k, now) => spotIn(carAt(p.car, now), ...SEATS[k]);
// The next class on the time card, and how long is left to get there
export const nextClass = (p) => (p.done.walk ? null : p.game.order[p.walk.n]);
export const legLeft = (p, now) => (p.walk.n ? Math.max(0, p.walk.at + LEG_MS - now) : LEG_MS);
export const bannerSays = (p) => p.banner.map((s) => (s ? readsAs(s.s, s.r) : ''));

// ---------- Leon makes up his mind ----------
const leave = (p, now) => { if (p.leon.mode === 'round') p.tau = p.leon.off + (now - p.leon.t0) / 1000; };
const go = (p, now, at, to, why, v = SPEED, n) => { const same = placeOf(...at) === placeOf(...to) && placeOf(...to) !== 'hall'; leave(p, now); p.leon = { mode: 'walk', t0: now, pts: same ? [at, to] : wayTo(at, to), v, why, ...(n !== undefined && { n }) }; };
const stand = (p, now, at, a, why, ms, extra) => { leave(p, now); p.leon = { mode: 'stand', t0: now, at, a, ms, why, ...extra }; };
const FOREVER = 1e9;
// Back to what he was doing: his rounds, or his closet once everything's ready
function onward(p, now, at) {
  if (p.call && !p.call.got && !p.call.end) return go(p, now, at, phoneAt(p.call.to).stand, 'phone', HURRY, p.call.to);
  if (p.done.all) return go(p, now, at, HOME, 'home');
  const path = toHall(at), end = path.at(-1);
  if (path.length > 1) p.leon = { mode: 'walk', t0: now, pts: tidy(path), v: SPEED, why: 'back' };
  else p.leon = { mode: 'round', t0: now, off: whenAt(roundFor(p), end, p.tau) };
}
// Something open that he can see from here: the Quad's doors first, then the nearest locker
function lookFor(p, now, pose) {
  if (p.done.all && p.ajar !== null) {
    const at = [-17.4, 0];
    if (Math.hypot(at[0] - pose.x, at[1] - pose.z) < TIDY_FROM && clearHall(pose.x, pose.z, ...at)) { go(p, now, [pose.x, pose.z], [-18, 0], 'quad'); p.leon.pts.push([...QUAD_DOOR]); return true; }
  }
  const s = noticed(pose, Object.keys(p.loose).map((n) => ({ n: Number(n), at: frontOf(LOOSE[n], 0.3) })));
  if (!s) return false;
  go(p, now, [pose.x, pose.z], frontOf(LOOSE[s.n]), 'locker', SPEED, s.n);
  return true;
}
const facing = (l) => Math.atan2(-l.out[0], -l.out[1]);
function think(room, now) {
  const p = room.puzzle, plan = p.leon, pose = poseOf(p, now), at = [pose.x, pose.z], over = now >= planEnds(plan), last = p.done.all;
  if (plan.mode === 'round') return last ? (onward(p, now, at), true) : lookFor(p, now, pose);
  // things that can end early
  if (plan.why === 'phone' && !p.call) { stand(p, now, at, pose.a, 'hm', 900); return true; }
  if (!over) return ['home', 'closet', 'wait', 'back'].includes(plan.why) ? lookFor(p, now, pose) : false;
  switch (plan.why) {
    case 'phone': {
      if (plan.mode === 'stand') return false;
      const c = p.call; c.got = now; c.at = now; c.menu = menuFor(p, c); heardLine(p, c);
      stand(p, now, at, phoneAt(plan.n).a, 'phone', FOREVER, { n: plan.n });
      return true;
    }
    case 'locker': {
      const open = p.loose[plan.n] !== undefined;
      delete p.loose[plan.n]; p.tight[plan.n] = now;
      if (open) { p.shut += 1; tell(p, 'shut', null, { i: plan.n, line: p.shut % SHUTS.length }); }
      stand(p, now, at, facing(LOOSE[plan.n]), 'shut', 1400, { n: plan.n });
      return true;
    }
    case 'shut': stand(p, now, at, plan.a, 'look', 3200, { spin: 1 }); return true;
    case 'quad': p.done.quad = true; p.when.quad = now; p.ajar = null; p.loose = {}; stand(p, now, at, Math.PI / 2, 'door', FOREVER); tell(p, 'door'); return true;
    case 'home': stand(p, now, at, -Math.PI / 2, 'closet', FOREVER); return true;
    case 'aisle': if (plan.mode === 'stand') return false; p.shh = now; stand(p, now, at, Math.PI, 'aisle', FOREVER); tell(p, 'now'); return true;
    case 'retreat': stand(p, now, at, Math.PI / 2, 'door', FOREVER); return true;
    case 'look': case 'cookie': case 'listen': if (last && !lookFor(p, now, pose)) { stand(p, now, at, plan.a, 'wait', WAIT_MS, { spin: 1 }); return true; } if (last) return true; if (!p.call && lookFor(p, now, pose)) return true; onward(p, now, at); return true;
    case 'back': p.leon = { mode: 'round', t0: now, off: whenAt(roundFor(p), toHall(at).at(-1), p.tau) }; return true;
    default: onward(p, now, at); return true;
  }
}

// ---------- On the telephone ----------
// What the caller can say next, in a random order: 0 to 2 are the three answers in words.js; from 10 on a question, from 100 on a goodbye
function menuFor(p, c) {
  const r = roll(p);
  if (FACTS[c.as] && !c.again) return mix(r, c.keep ? [0, 2] : [0, 1, 2]);
  const [a, b] = mix(r, ASK.map((_, i) => 10 + i));
  return mix(r, [a, b, 100 + Math.floor(r() * BYE.length)]);
}
const heardLine = (p, c) => { if (!c.again) p.heard[c.as] = Math.max(p.heard[c.as] ?? 0, c.step + 1); };
function endCall(p, now, why) {
  const c = p.call;
  if (!c.got) { p.call = null; return; }
  c.end = { why, at: now }; c.menu = [];
}
function onThePhone(room, now) {
  const p = room.puzzle, c = p.call;
  if (!c) return false;
  if (c.end) { if (now < c.end.at + END_MS) return false; p.call = null; return true; }
  const me = room.players.get(c.by);
  if (!me || !near(me.position, phoneAt(c.from).stand, 3.2)) { endCall(p, now, 'gone'); return true; }
  if (!c.got) return false;
  if (c.last ? now > c.at + LAST_MS : now > c.at + SILENT_MS) { endCall(p, now, c.last ? 'end' : 'slow'); return true; }
  return false;
}

// ---------- Everything that happens by itself ----------
export function settle(room, now) {
  const p = room.puzzle;
  if (!p.started || p.won) return false;
  let hit = false;
  const finish = (k) => { p.done[k] = true; p.when[k] = now; hit = true; };
  for (const n of Object.keys(p.loose)) if (now - p.loose[n] >= LOOSE_MS && !(p.leon.why === 'locker' && p.leon.n === Number(n))) { delete p.loose[n]; hit = true; }
  if (p.ajar !== null && now - p.ajar >= AJAR_MS && p.leon.why !== 'quad') { p.ajar = null; hit = true; }
  for (const id of Object.keys(p.sten)) { const me = room.players.get(id); if (!me || placeOf(me.position[0], me.position[2]) !== 'art') { delete p.sten[id]; hit = true; } }
  if (p.fax && !p.done.proof && now >= p.fax + FAX_MS) { finish('proof'); p.read.proof = true; tell(p, 'proof'); }
  if (p.bus && !p.done.crowd && now >= p.bus + BUS_MS) { finish('crowd'); tell(p, 'crowd'); }
  if (p.walk.n && !p.walk.grass) { const q = room.players.get(p.walk.by)?.position; if (q && ['quad', 'garden'].includes(placeOf(q[0], q[2]))) p.walk.grass = true; }
  if (p.walk.n && !p.done.walk && now > p.walk.at + LEG_MS) { p.walk = { n: 0, at: 0, by: null }; tell(p, 'late', p.items.card.by); hit = true; }
  if (p.car.g && now >= carStops(p.car)) {
    const bump = p.car.hit;
    p.car = { ...drive(p.car, now, { g: 0 }), hit: bump }; p.bumps += 1; hit = true;
    tell(p, 'bump', p.seats.pedals, { what: bump?.k ?? 'curb', i: bump?.i ?? 0 });
  }
  if (onThePhone(room, now)) hit = true;
  // what he straightens up as he goes by
  const pose = poseOf(p, now), here = placeOf(pose.x, pose.z);
  if (!p.done.quad) {
    if (!p.done.row && here === 'hall' && pose.x > 15.9 && pose.z > ROW.z0 - 1.5 && pose.z < rowZ(11) + 1.5 && p.row.some(Boolean)) { p.row = p.row.map(() => false); tell(p, 'swept'); hit = true; }
    for (const k of ITEMS) {
      const it = p.items[k];
      if (Array.isArray(it.at) && Math.hypot(it.at[0] - pose.x, it.at[2] - pose.z) < 2.6 && placeOf(it.at[0], it.at[2]) === here && here !== 'lobby') { it.at = 'lost'; tell(p, 'tidied', null, { what: k }); hit = true; }
    }
  }
  if (!p.done.all && NEEDS.every((k) => inPlace(p, k))) {
    finish('all'); p.loose = {}; p.tight = {}; p.read.last = true; tell(p, 'all');
    if (p.call) endCall(p, now, 'end');
  }
  if (p.done.quad) {
    const ids = [...room.players.keys()], holding = new Set(Object.values(p.cords)), all = ids.length > 0 && ids.every((id) => holding.has(id)), at = [pose.x, pose.z];
    if (p.shh !== null) {
      if (!holding.size || (now > p.shh + 9000 && !all)) { p.won = true; p.when.won = now; room.escapedAt = now; tell(p, 'won'); return true; }
    } else if (all && ['door', 'retreat'].includes(p.leon.why)) {
      p.leon = { mode: 'walk', t0: now, pts: tidy([at, ...(at[0] < -9.05 ? [[-9, 0]] : []), [...FRONT]]), v: SPEED, why: 'aisle' }; tell(p, 'hush'); hit = true;
    } else if (!all && p.leon.why === 'aisle' && now < planEnds(p.leon)) {
      p.leon = { mode: 'walk', t0: now, pts: tidy([at, ...(at[1] < -0.05 ? [[-9, 0]] : []), [...QUAD_DOOR]]), v: SPEED, why: 'retreat' }; p.early += 1; tell(p, 'early'); hit = true;
    }
  }
  for (let i = 0; i < 3 && think(room, now); i++) hit = true;
  return hit;
}

// ---------- Actions ----------
const ANYTIME = ['tick', 'hint', 'read', 'hold-end', 'unhide', 'unseat'];
export function act(room, id, action, payload = {}, now = Date.now()) {
  const p = room.puzzle, moved = settle(room, now);
  const res = p.won && !ANYTIME.includes(action) ? fail('finished') : !p.started && !ANYTIME.includes(action) ? fail('need-two') : doAct(room, id, action, payload ?? {}, now);
  if (settle(room, now) || moved) res.changed = true;
  return res;
}

function doAct(room, id, action, payload, now) {
  const p = room.puzzle, g = p.game, me = room.players.get(id);
  if (!me) return fail('unknown-player');
  const pos = me.position, held = holdOf(p, id), here = placeOf(pos[0], pos[2]);
  const finish = (k, extra) => { p.done[k] = true; p.when[k] = now; return { ok: true, job: k, ...extra }; };
  const jammed = (k) => (now < (p.jam[k] ?? 0) ? fail('jammed', { left: Math.ceil((p.jam[k] - now) / 1000), job: k }) : null);
  const wrong = (k, reason, what, extra) => { p.wrongs[k] = (p.wrongs[k] ?? 0) + 1; p.jam[k] = now + JAM_MS * Math.min(3, p.wrongs[k]); slip(p, what); return fail(reason, { changed: true, job: k, ...extra }); };
  const make = (what) => { p.items[what] = { ...p.items[what], at: 'home', by: null }; };
  if (p.hid[id] !== undefined && !['tick', 'hint', 'read', 'unhide'].includes(action)) return fail('in-locker');
  switch (action) {
    case 'tick': return fail('tick'); // (settle already ran)

    // ----- In the halls -----
    case 'caught': {
      const pose = poseOf(p, now);
      if (unseen(p, id) || here === 'lobby' || here !== placeOf(pose.x, pose.z)) return fail('safe');
      if (gap(pos, [pose.x, pose.z]) > RANGE + 1.5 || p.leon.why === 'cookie') return fail('safe');
      const what = held;
      if (held) p.items[held] = { ...p.items[held], at: 'lost', by: null };
      if (p.walk.by === id && !p.done.walk) p.walk = { n: 0, at: 0, by: null };
      p.cookies += 1; stat(p, id, 'cookies');
      if (p.leon.why !== 'phone' || p.leon.mode === 'walk') stand(p, now, [pose.x, pose.z], Math.atan2(pos[0] - pose.x, pos[2] - pose.z), 'cookie', 2600);
      tell(p, 'caught', id, { line: (p.cookies - 1) % CAUGHT.length, what });
      const [x, z] = SPAWN[(me.slot ?? 0) % SPAWN.length];
      return { ok: true, to: [x, 0, z], what };
    }
    case 'run': { // sneakers on terrazzo
      let changed = false;
      if (p.walk.n && p.walk.by === id && !p.done.walk) { p.walk = { n: 0, at: 0, by: null }; tell(p, 'ran', id); changed = true; }
      const pose = poseOf(p, now), still = p.leon.mode === 'round' || ['home', 'back', 'wait', 'closet'].includes(p.leon.why);
      if (here === 'hall' && !unseen(p, id) && still && now - p.heardRun > 6000 && gap(pos, [pose.x, pose.z]) < HEARS && pose.why !== 'coffee') {
        p.heardRun = now; stat(p, id, 'runs'); stand(p, now, [pose.x, pose.z], Math.atan2(pos[0] - pose.x, pos[2] - pose.z), 'listen', 2200); tell(p, 'listen', id); changed = true;
      }
      return changed ? { ok: true } : fail('quiet');
    }
    case 'pop': {
      const n = whole(payload.n, LOOSE.length);
      if (n < 0) return fail('bad');
      if (!near(pos, frontOf(LOOSE[n], 0.3), 2.4)) return fail('too-far');
      if (p.done.quad) return fail('bad');
      if (p.loose[n] !== undefined) { if (p.leon.why === 'locker' && p.leon.n === n) return fail('his'); delete p.loose[n]; return { ok: true, open: false }; }
      if (now - (p.tight[n] ?? -Infinity) < TIGHT_MS) return fail('tight', { left: Math.ceil((p.tight[n] + TIGHT_MS - now) / 1000) });
      p.loose[n] = now; stat(p, id, 'lures');
      return { ok: true, open: true };
    }
    case 'ajar': { // the Quad's west doors, pushed open from the inside
      if (!p.done.all || p.done.quad) return fail('not-yet');
      if (here !== 'quad' || !near(pos, [-16, 0])) return fail('too-far');
      if (p.ajar !== null) return fail('already-done');
      p.ajar = now; stat(p, id, 'lures');
      return { ok: true };
    }
    case 'hide': {
      const i = whole(payload.i, HIDES.length);
      if (i < 0) return fail('bad');
      if (!near(pos, frontOf(HIDES[i], 0.4), 2.4)) return fail('too-far');
      if (held === 'antler') return fail('too-wide');
      if (Object.values(p.hid).includes(i)) return fail('taken');
      p.hid[id] = i; stat(p, id, 'hides');
      const [x, z] = insideHide(i);
      return { ok: true, to: [x, 0, z], i };
    }
    case 'unhide': {
      const i = p.hid[id];
      if (i === undefined) return fail('bad');
      delete p.hid[id];
      const [x, z] = frontOf(HIDES[i], 0.62);
      return { ok: true, to: [x, 0, z], i };
    }

    // ----- Things to carry -----
    case 'take': {
      const k = payload.what, it = p.items[k];
      if (!it || it.at === 'none' || it.at === 'set') return fail('bad');
      if (it.at === 'hand') { if (k === 'capgown' && it.by === id && near(pos, HOMES.capgown) && whole(payload.i, CAPS.length) >= 0) { it.size = payload.i; return { ok: true, what: k, size: it.size }; } return fail(it.by === id ? 'already-done' : 'gone'); }
      if (!near(pos, it.at === 'home' ? HOMES[k] : it.at === 'lost' ? SPOTS.lost : [it.at[0], it.at[2]])) return fail('too-far');
      if (held) return fail('hands-full');
      if (k === 'antler' && p.done.all) return fail('no-pass');
      if (p.seats.wheel === id || p.seats.pedals === id) return fail('driving');
      const size = k === 'capgown' ? (it.at === 'home' ? whole(payload.i, CAPS.length) : it.size) : undefined;
      if (size === -1) return fail('bad');
      delete p.sten[id];
      p.items[k] = { at: 'hand', by: id, ...(size !== undefined && { size }) };
      stat(p, id, k === 'antler' ? 'pass' : 'carried');
      return { ok: true, what: k, size };
    }
    case 'drop': {
      if (p.sten[id]) { delete p.sten[id]; return { ok: true, what: 'stencil' }; }
      if (!held) return fail('empty-handed');
      if (held === 'card' && !p.done.walk) p.walk = { n: 0, at: 0, by: null };
      const home = near(pos, HOMES[held], 2.4);
      p.items[held] = { ...p.items[held], at: home ? 'home' : layAt(pos, here), by: null };
      return { ok: true, what: held, home };
    }
    case 'place': {
      if (!held || !PLACES[held]) return fail(held ? 'not-here' : 'empty-handed');
      if (here !== 'quad' || !near(pos, PLACES[held])) return fail('too-far');
      if (held === 'capgown' && p.items.capgown.size !== g.cap) { slip(p, 'cap'); return fail(p.items.capgown.size > g.cap ? 'cap-big' : 'cap-small', { changed: true }); }
      p.items[held] = { ...p.items[held], at: 'set', by: null };
      tell(p, 'placed', id, { what: held });
      return { ok: true, what: held, n: placed(p) };
    }

    // ----- The record, the key box -----
    case 'film': {
      const c = whole(payload.c, FILM.cols), r = whole(payload.r, FILM.rows);
      if (c < 0 || r < 0) return fail('bad');
      if (!near(pos, SPOTS.reader)) return fail('too-far');
      p.film = [c, r];
      const k = Object.keys(g.frames).find((f) => g.frames[f][0] === c && g.frames[f][1] === r);
      if (!k || p.seen[k]) return { ok: true, k: null };
      p.seen[k] = true; p.read[k] = true;
      if (k === 'record') finish('record');
      return { ok: true, k };
    }
    case 'dial': {
      const n = Array.isArray(payload.n) ? payload.n.map((v) => whole(v, TICKS)) : [];
      if (n.length !== 3 || n.includes(-1)) return fail('bad');
      if (p.done.keys) return fail('already-done');
      if (here !== 'closet' || !near(pos, SPOTS.box)) return fail('too-far');
      const j = jammed('keys'); if (j) return j;
      if (!n.every((v, i) => v === g.comb[i])) return wrong('keys', 'dial-wrong', 'dial');
      return finish('keys');
    }

    // ----- The telephone -----
    case 'ring': {
      const from = PHONES.find((k) => here === k && near(pos, phoneAt(k).stand, 2.4)), { to, as } = payload;
      if (!from) return fail('too-far');
      if (!PHONES.includes(to) || to === from || !(FACTS[as] || (STORIES[as] && as !== 'again'))) return fail('bad');
      if (p.done.all) return fail('no-line');
      if (p.call) return fail('busy-line');
      const j = jammed(`call-${as}`); if (j) return j;
      const again = knowsYou(p, as);
      p.call = { by: id, from, to, as, t0: now, got: null, at: now, step: again || FACTS[as] ? 0 : p.heard[as] ?? 0, strikes: 0, menu: [], keep: false, last: false, again, end: null };
      const pose = poseOf(p, now);
      if (!['cookie', 'shut', 'listen'].includes(p.leon.why)) go(p, now, [pose.x, pose.z], phoneAt(to).stand, 'phone', HURRY, to);
      return { ok: true, to, as };
    }
    case 'say': {
      const c = p.call, i = whole(payload.i, 3);
      if (!c || c.by !== id || c.end) return fail('no-line');
      if (!c.got || now < c.at + READ_MS || c.last) return fail('listen');
      const what = c.menu[i];
      if (what === undefined) return fail('bad');
      stat(p, id, 'phone');
      const onTo = (step) => { c.step = step; c.at = now; c.keep = false; c.last = step === linesOf(c) - 1; heardLine(p, c); c.menu = c.last ? [] : menuFor(p, c); };
      if (what >= 100) { endCall(p, now, 'bye'); return { ok: true, said: what }; }
      if (what >= 10 || what === 0) {
        onTo(c.step + 1);
        if (c.last && FACTS[c.as] && !c.again && !p.facts[c.as]) { p.facts[c.as] = true; tell(p, 'fact', id, { what: c.as }); return { ok: true, said: what, fact: c.as }; }
        return { ok: true, said: what };
      }
      if (what === 1 && c.strikes === 0) { c.strikes = 1; c.keep = true; c.at = now; c.menu = menuFor(p, c); return { ok: true, said: what }; }
      endCall(p, now, what === 1 ? 'meh' : 'bad');
      return wrong(`call-${c.as}`, 'hung-up', 'phone', { said: what });
    }
    case 'hangup': {
      const c = p.call;
      if (!c || c.by !== id || c.end) return fail('no-line');
      endCall(p, now, 'bye');
      return { ok: true };
    }

    // ----- Seven classes -----
    case 'slot': {
      const i = whole(payload.i, 7), c = payload.c === null ? null : whole(payload.c, 7);
      if (i < 0 || c === -1) return fail('bad');
      if (p.done.plan) return fail('already-done');
      if (here !== 'history' || !near(pos, SPOTS.board, 3.6)) return fail('too-far');
      const from = c === null ? -1 : p.board.indexOf(c), was = p.board[i];
      if (from >= 0) p.board[from] = from === i ? null : was;
      p.board[i] = from === i ? null : c;
      return { ok: true };
    }
    case 'submit': {
      if (p.done.plan) return fail('already-done');
      if (here !== 'history' || !near(pos, SPOTS.board, 3.6)) return fail('too-far');
      if (p.board.includes(null)) return fail('board-empty');
      const j = jammed('plan'); if (j) return j;
      const off = p.board.findIndex((c, i) => !g.offer[c].includes(i + 1));
      if (off >= 0) return wrong('plan', 'not-offered', 'plan', { period: off + 1, c: p.board[off] });
      const slow = p.board.findIndex((c, i) => i && ACROSS[p.board[i - 1]][c] > 4);
      if (slow > 0) return wrong('plan', 'too-slow', 'plan', { a: p.board[slow - 1], b: p.board[slow], minutes: BY_HALLS[p.board[slow - 1]][p.board[slow]] });
      if (!fits(p.board, g.offer) || !makesIt(p.board, ACROSS)) return fail('bad');
      make('card');
      return finish('plan');
    }
    case 'punch': {
      const k = whole(payload.k, 7);
      if (k < 0) return fail('bad');
      if (!near(pos, clockAt(CLASSES[k]).at, 2.4)) return fail('too-far');
      if (held !== 'card') return fail('no-card');
      if (p.done.walk) return fail('already-done');
      const w = p.walk, want = g.order[w.n];
      if (k !== want) return fail(w.n && k === g.order[w.n - 1] ? 'just-did' : 'not-next', { want });
      if (w.n && BY_HALLS[g.order[w.n - 1]][k] > 4 && !w.grass) { p.walk = { n: 0, at: 0, by: null }; tell(p, 'late', id); return fail('by-halls', { changed: true }); } // the old clock goes by the old chart
      if (w.n) { const m = walkMeters(CLASSES[g.order[w.n - 1]], CLASSES[k], true); if (now - w.at < ((m - 8) / 3.3) * 1000) { p.walk = { n: 0, at: 0, by: null }; tell(p, 'ran', id); return fail('ran', { changed: true }); } }
      p.walk = { n: w.n + 1, at: now, by: id }; stat(p, id, 'walked');
      if (p.walk.n === 7) return finish('walk', { n: 7 });
      return { ok: true, n: p.walk.n };
    }
    case 'fax': {
      if (!near(pos, SPOTS.fax)) return fail('too-far');
      if (p.fax) return fail('already-done');
      if (held !== 'card') return fail('no-card');
      if (!p.done.walk) return fail('card-empty');
      p.fax = now; p.items.card = { at: 'set', by: null }; tell(p, 'fax', id);
      return { ok: true };
    }
    case 'print': {
      const name = whole(payload.name, NAMES.length), year = whole(payload.year, YEARS.length), credit = whole(payload.credit, 7);
      if (name < 0 || year < 0 || credit < 0) return fail('form-empty');
      if (!near(pos, SPOTS.computer)) return fail('too-far');
      if (p.done.print) return fail('already-done');
      if (!p.done.proof) return fail('short');
      const j = jammed('diploma'); if (j) return j;
      if (YEARS[year] !== 1971 || credit !== g.dropped) return wrong('diploma', 'form-record', 'form');
      if (name !== g.name) return wrong('diploma', 'form-name', 'form');
      make('diploma');
      return finish('print');
    }

    // ----- The lockers, the cake, the wall, the band, the banner -----
    case 'push': {
      const k = whole(payload.k, 13);
      if (k < 1) return fail('bad');
      if (p.done.row) return fail('already-done');
      if (!near(pos, [ROW.x, rowZ(k - 1)], 2.4)) return fail('too-far');
      p.row = swing(p.row, k); stat(p, id, 'pushes');
      if (!p.row.every((on, i) => on === g.photo[i])) return { ok: true, k };
      make('capgown');
      return finish('row', { k });
    }
    case 'flip': {
      const i = whole(payload.i, LAYERS);
      if (i < 0) return fail('bad');
      if (p.done.layers) return fail('already-done');
      if (here !== 'homeec' || !near(pos, SPOTS.cake)) return fail('too-far');
      p.cake = turnOver(p.cake, i); p.flips += 1; stat(p, id, 'flips');
      return cakeKey(p.cake) === cakeKey(CAKE_DONE) ? finish('layers', { i }) : { ok: true, i };
    }
    case 'pour': {
      if (here !== 'homeec' || !near(pos, SPOTS.cake)) return fail('too-far');
      if (p.done.cake) return fail('already-done');
      if (held !== 'flavor') return fail('no-flavor');
      if (!p.done.layers) return fail('cake-first');
      p.items.flavor = { at: 'set', by: null }; make('cake');
      return finish('cake');
    }
    case 'tile': {
      const e = whole(payload.e, ELEMENTS.length);
      if (e < 0) return fail('bad');
      if (p.done.spell) return fail('already-done');
      if (here !== 'chem' || !near(pos, [tileAt(cellOf(e + 1))[0], tileAt(cellOf(e + 1))[2]], 3)) return fail('too-far');
      if (p.spell.length >= 8) return fail('full');
      p.spell = [...p.spell, e];
      return { ok: true, e };
    }
    case 'wipe': if (here !== 'chem') return fail('too-far'); if (p.done.spell || !p.spell.length) return fail('already-done'); p.spell = []; return { ok: true };
    case 'speak': {
      if (here !== 'chem') return fail('too-far');
      if (p.done.spell) return fail('already-done');
      if (!p.spell.length) return fail('wall-empty');
      const j = jammed('spell'); if (j) return j;
      const word = said(p.spell.map((e) => ELEMENTS[e]));
      if (word === FLAVORS[g.flavor]) { make('flavor'); return finish('spell', { word }); }
      p.spell = [];
      return wrong('spell', FLAVORS.includes(word) ? 'not-his' : 'no-such', 'spell', { word });
    }
    case 'sheet': {
      const i = whole(payload.i, 4), s = payload.s === null ? null : whole(payload.s, 8);
      if (i < 0 || s === -1) return fail('bad');
      if (p.done.band) return fail('already-done');
      if (here !== 'band' || !near(pos, STAND_AT[i])) return fail('too-far');
      const from = s === null ? -1 : p.stands.indexOf(s), was = p.stands[i];
      if (from >= 0 && from !== i) p.stands[from] = was;
      p.stands[i] = s; p.tuner = p.tuner.map(() => null);
      return { ok: true, i };
    }
    case 'baton': {
      if (here !== 'band' || !near(pos, SPOTS.baton)) return fail('too-far');
      if (p.done.band) return fail('already-done');
      if (p.stands.includes(null)) return fail('stands-empty');
      const j = jammed('band'); if (j) return j;
      p.tuner = p.stands.map((s, i) => soundsIn(g.sheets[s], i)); p.played = now;
      if (inTune(g.sheets, p.stands, g.tune)) { make('folder'); return finish('band', { played: true }); }
      return wrong('band', p.stands.every((s) => g.sheets[s].tune === g.sheets[p.stands[0]].tune) ? (p.tuner.every((n) => n === p.tuner[0]) ? 'wrong-tune' : 'out-of-tune') : 'four-tunes', 'band', { played: true });
    }
    case 'stencil': {
      const all = stencilsFor(g.missing), s = payload.s;
      if (here !== 'art') return fail('too-far');
      if (p.done.paint) return fail('already-done');
      if (held) return fail('hands-full');
      if (!all.includes(s)) return fail('bad');
      if (!near(pos, SPOTS.pegs, 3.6)) return fail('too-far');
      if (p.sten[id]?.s === s) { delete p.sten[id]; return { ok: true, back: true }; }
      if (Object.values(p.sten).filter((q) => q.s === s).length) return fail('taken');
      p.sten[id] = { s, r: 0 };
      return { ok: true, s };
    }
    case 'turn': if (!p.sten[id]) return fail('empty-handed'); p.sten[id].r = (p.sten[id].r + 1) % 4; return { ok: true };
    case 'paint': {
      const i = whole(payload.i, LETTERS.length), s = p.sten[id];
      if (i < 0) return fail('bad');
      if (p.done.paint) return fail('already-done');
      if (!s) return fail('no-stencil');
      if (here !== 'art' || !near(pos, letterAt(i))) return fail('too-far');
      p.banner[i] = { s: s.s, r: s.r };
      if (!bannerSays(p).every((c, k) => c === LETTERS[k])) return { ok: true, i };
      p.sten = {}; make('banner');
      return finish('paint', { i });
    }

    // ----- Student driver -----
    case 'seat': {
      const k = payload.k;
      if (!SEATS[k]) return fail('bad');
      if (p.done.car) return fail('already-done');
      if (held) return fail('hands-full');
      if (p.seats[k] === id) return fail('already-done');
      if (p.seats[k]) return fail('taken');
      const other = k === 'wheel' ? 'pedals' : 'wheel', in_ = p.seats[other] === id;
      if (!in_ && !near(pos, seatSpot(p, k, now), 3)) return fail('too-far');
      if (in_) { p.seats[other] = null; if (p.car.g) p.car = drive(p.car, now, { g: 0 }); }
      p.seats[k] = id;
      return { ok: true, k };
    }
    case 'unseat': {
      const k = ['wheel', 'pedals'].find((s) => p.seats[s] === id);
      if (!k) return fail('bad');
      getOut(p, id, now);
      const c = carAt(p.car, now), side = k === 'wheel' ? -1 : 1;
      for (const [u, v] of [[1.25, side], [1.25, -side], [-1.4, 0], [3.9, 0]]) {
        const [x, z] = spotIn(c, u, v * (SIDE + 0.55));
        if (x > 21.7 && x < 45.4 && z > 8.6 && z < 31.2 && !inTheLot(x, z)) return { ok: true, to: [+x.toFixed(2), 0, +z.toFixed(2)] };
      }
      return { ok: true, to: [21, 0, 10] };
    }
    case 'steer': {
      const w = Number.isInteger(payload.w) && Math.abs(payload.w) <= 2 ? payload.w : null;
      if (w === null) return fail('bad');
      if (p.seats.wheel !== id) return fail('not-yours');
      if (p.done.car || w === p.car.w) return fail('already-done');
      p.car = drive(p.car, now, { w });
      return { ok: true };
    }
    case 'pedal': {
      const v = [-1, 0, 1].includes(payload.g) ? payload.g : null;
      if (v === null) return fail('bad');
      if (p.seats.pedals !== id) return fail('not-yours');
      if (p.done.car || (v === p.car.g && (v || !isParked(p.car)))) return fail('already-done'); // (rolled up against the curb, and there it is: that counts too)
      p.car = drive(p.car, now, { g: v });
      if (v) return { ok: true };
      if (!isParked(p.car)) return { ok: true };
      for (const s of Object.values(p.seats)) if (s) stat(p, s, 'drove');
      p.bus = now; tell(p, 'parked', id);
      return finish('car');
    }

    // ----- Shh -----
    case 'hold-start': {
      const i = HOLD_TARGETS.indexOf(payload.target);
      if (i < 0) return fail('bad');
      if (!p.done.quad) return fail('not-yet');
      if (here !== 'quad' || !near(pos, CORDS[i])) return fail('too-far');
      const who = p.cords[payload.target];
      if (who && who !== id) return fail('taken');
      if (p.shh !== null) return fail('let-go');
      for (const k of Object.keys(p.cords)) if (p.cords[k] === id) delete p.cords[k];
      p.cords[payload.target] = id;
      return { ok: true, target: payload.target };
    }
    case 'hold-end': {
      const mine = Object.keys(p.cords).filter((k) => p.cords[k] === id);
      if (!mine.length) return fail('bad');
      for (const k of mine) delete p.cords[k];
      return { ok: true };
    }

    case 'read': {
      if (!NOTES[payload.k]) return fail('bad');
      if (['proof', 'last', 'record', 'table', 'memo'].includes(payload.k) && !p.read[payload.k]) return fail('bad');
      if (p.read[payload.k]) return { ok: true, k: payload.k, seen: true };
      p.read[payload.k] = true;
      return { ok: true, k: payload.k, changed: true };
    }
    case 'hint': {
      const k = String(payload.puzzle);
      if (!availableHints(p).includes(k) || (p.hints[k] ?? 0) >= 3) return fail('no-hint');
      p.hints[k] = (p.hints[k] ?? 0) + 1; p.hintCount += 1;
      return { ok: true, puzzle: k, level: p.hints[k] };
    }
    default: return fail('unknown-action');
  }
}
const inTheLot = (x, z) => [[23.3, 28.6, 27.7, 30.5], [35.2, 40.5, 27.7, 30.5]].some(([a, b, c, d]) => x > a && x < b && z > c && z < d);
function getOut(p, id, now) {
  if (p.seats.pedals === id && p.car.g) p.car = drive(p.car, now, { g: 0 });
  for (const k of ['wheel', 'pedals']) if (p.seats[k] === id) p.seats[k] = null;
}

// ---------- Hints ----------
export function availableHints(p) {
  if (p.won) return [];
  if (p.done.quad) return ['shh'];
  if (p.done.all) return ['last'];
  const d = p.done, open = { start: true };
  if (!d.record) open.record = true;
  if (!d.keys) open.keys = true;
  if (!Object.values(p.facts).every(Boolean)) open.facts = true;
  if (!d.plan) open.plan = true; else if (!d.proof) open.walk = true;
  if (d.proof && !d.print) open.diploma = true;
  if (!d.row) open.lockers = true; else if (p.items.capgown.at !== 'set') open.cap = true;
  if (!d.layers) open.cake = true;
  if (!d.spell && (d.keys || p.read.spell)) open.spell = true;
  if (!d.band && (d.keys || p.read.band)) open.band = true;
  if (!d.paint) open.banner = true;
  if (!d.car && d.keys) open.car = true;
  if (['diploma', 'cake', 'capgown', 'folder', 'banner'].some((k) => !['none', 'set'].includes(p.items[k].at))) open.carry = true;
  return Object.keys(HINTS).filter((k) => open[k]);
}

// ---------- Coming and going ----------
export function spawn(room, player) {
  const p = room.puzzle, k = (player.slot ?? room.players.size) % SPAWN.length;
  player.rotationY = 0; // facing the halls
  if (stageOf(p) === 'shh') return [-3.2 - k * 0.9, 1.6, 1.4]; // in time for the end
  const [x, z] = SPAWN[k];
  return [x, 1.6, z];
}
export function onJoin(room, player, now = Date.now()) {
  const p = room.puzzle;
  if (p.started || room.players.size < info.minPlayers) return;
  p.started = true; room.startedAt = now;
  p.leon = { mode: 'round', t0: now, off: whenAt(roundFor(p), [0, -10]) + 4 }; // on the far side of the building, for now
}
export function onLeave(room, id) {
  const p = room.puzzle, now = Date.now(), k = holdOf(p, id);
  if (k) p.items[k] = { ...p.items[k], at: 'lost', by: null };
  if (p.walk.by === id && !p.done.walk) p.walk = { n: 0, at: 0, by: null };
  getOut(p, id, now);
  delete p.hid[id]; delete p.sten[id];
  for (const c of Object.keys(p.cords)) if (p.cords[c] === id) delete p.cords[c];
}

// ---------- For testing: straight to a later part ----------
export function skipTo(room, stage, now = Date.now()) {
  const p = room.puzzle, g = p.game;
  if (!p.started) { p.started = true; room.startedAt = now; p.leon = { mode: 'round', t0: now, off: whenAt(roundFor(p), [0, -10]) + 4 }; }
  const did = (...ks) => { for (const k of ks) { p.done[k] = true; p.when[k] ??= now; } }, home = (...ks) => { for (const k of ks) p.items[k] = { ...p.items[k], at: 'home', by: null }; };
  const order = ['record', 'keys', 'facts', 'plan', 'walk', 'proof', 'made', 'last', 'quad', 'end'], n = order.indexOf(stage);
  if (n < 0) return;
  if (n >= 0) { did('record'); Object.assign(p.seen, { record: true, table: true, memo: true }); Object.assign(p.read, { plan: true, rounds: true, record: true, table: true, memo: true, dial: true, phone: true }); }
  if (n >= 1) did('keys');
  if (n >= 2) p.facts = { cap: true, cake: true, name: true };
  if (n >= 3) { did('plan'); p.board = [...g.order]; p.read.rule = p.read.chart = true; if (p.items.card.at === 'none') home('card'); }
  if (n >= 4) { did('walk'); p.walk = { n: 7, at: now, by: null }; }
  if (n >= 5) { did('proof'); p.fax = now - FAX_MS; p.items.card = { at: 'set', by: null }; p.read.proof = true; }
  if (n >= 6) {
    did('row', 'layers', 'cake', 'spell', 'band', 'paint', 'print', 'car', 'crowd');
    p.row = [...g.photo]; p.cake = CAKE_DONE.map((c) => [...c]); p.items.flavor = { at: 'set', by: null }; p.bus = now - BUS_MS; p.seats = { wheel: null, pedals: null };
    p.stands = [0, 1, 2, 3].map((i) => g.sheets.findIndex((s) => s.tune === g.tune && soundsIn(s, i) === g.key)); p.tuner = p.stands.map(() => g.key);
    const has = stencilsFor(g.missing), TURNS = { E: ['3', 2], L: ['7', 2], O: ['0', 0], N: ['Z', 1], S: ['5', 0] };
    p.banner = [...LETTERS].map((l) => (has.includes(l) ? { s: l, r: 0 } : { s: TURNS[l][0], r: TURNS[l][1] }));
    p.car = { x: 30.65, z: 29.15, h: 0, w: 0, g: 0, t0: now, s: 0, hit: null };
    home('capgown', 'cake', 'diploma', 'folder', 'banner'); p.items.capgown.size = g.cap;
  }
  if (n >= 7) { for (const k of Object.keys(PLACES)) p.items[k] = { ...p.items[k], at: 'set', by: null }; p.call = null; settle(room, now); p.leon = { mode: 'stand', t0: now, at: [...HOME], a: -Math.PI / 2, ms: FOREVER, why: 'closet' }; }
  if (n >= 8) { p.done.quad = true; p.when.quad = now; p.leon = { mode: 'stand', t0: now, at: [...QUAD_DOOR], a: Math.PI / 2, ms: FOREVER, why: 'door' }; }
  if (n >= 9) { p.won = true; p.when.won = now; p.shh = now; room.escapedAt = now; p.leon = { mode: 'stand', t0: now, at: [...FRONT], a: Math.PI, ms: FOREVER, why: 'aisle' }; }
}
export { poseOf as leonNow, isParked };
