// Afterimage (map 24): the rules the host runs. Pure logic, no DOM or Three.js, so every puzzle is unit tested
// (test/afterimage.test.js). The story and puzzles are in design/maps/24-afterimage.md; the places, the
// shuffling and the words are in data.js; what an afterimage is, is in echo.js.
//
// State (room.puzzle) is plain JSON, sent to everybody after each change:
//   game     how this game was shuffled (data.js shuffleGame)
//   done     signs, bridge, hall, table, lift, count, robot, dance, link: what's finished; when: the time each was
//   echoes   { [player]: { path, at } }: everybody's afterimage (echo.js)
//   off      the letters switched off on the street
//   holds    { [target]: player }: levers, consoles and the link's handles
//   bridge   the light bridge is on; allAt: since when every console has been held
//   dials    the timetable's six dials; calmAt: since when nothing has bumped
//   cargo    which floor each of the seven things is on, 0 or 1; lift: { at, load, went }
//   heads    the headcount's board; known[g][way]: what each gate has been seen to do
//   robot    { round, go (how many sets of numbers there have been), start, steps, given, until }; link: { prog, at, heat, bells, next, rung }
//   walk     { open: when each lane was stopped, looked: who has looked at each curb, last }
//   cabs     the two elevators: { at: 0 or 1, went }
//   jam      per job: nobody can guess again until then
import {
  shuffleGame, SPAWN, LETTERS, reading, SAYS, plateAt, platesFor, plateNeeded, PLATE, LEVERS, STANDS_MS, EYES, eyesFor, gaze, watched, HOLD_MS, bumps, LOOP, CARGO, LIFT, feud, cargoAt, pass, gatePlace, MOST,
  ROUNDS, boothAt, roundMs, robotRound, danceFor, dancersFor, lightsIn, SLACK, ringAt, NEAR_RING, inBeat, RING, LINK, coolMs, hotMs, HANDLES, BELLS, bellsFor, LANES, onCurb, WALK_MS, FINISH, NOTES, HINTS, seeded,
  phaseOf, zoneOf, Y60, Y88, HALL, CAB1, CAB2, CONTROL, FREIGHT,
} from './data.js';
import { decodePath, echoAt, honestPath } from './echo.js';
import { INTRO } from './intro.js';

export const info = Object.freeze({
  id: 'afterimage',
  title: 'Afterimage',
  look: 'neon',
  difficulty: 9.5,
  minPlayers: 4,
  maxPlayers: 8,
  minutes: 75,
  intro: INTRO.seconds,
  blurb: 'The city, a warm wet night in 2088. Amble, the robot who walked you all to school, has been impounded on the 88th floor for unlicensed kindness, and at midnight they wipe him clean. Your coats remember the last eight seconds and do them again, over and over. So there are twice as many of you as anybody thinks.',
});

const LEVER_IDS = ['lever0', 'lever1'], CONSOLE_IDS = EYES.map((_, k) => `console${k}`), LINK_IDS = ['link0', 'link1'];
export const HOLD_TARGETS = [...LEVER_IDS, ...CONSOLE_IDS, ...LINK_IDS];
export const JAM_MS = 10000; // after a wrong answer; twice that after the second for the same job, three times from the third on
export const JOB_IDS = ['signs', 'bridge', 'hall', 'table', 'lift', 'count', 'robot', 'dance', 'link'];
export const TABLE_AT = [46.5, -9.1], LIFT_LEVERS = [[42.9, 8.9], [42.9, 10.9]], HEADS_BUTTON = [36.2, -4.3], SWITCHBOARD = [-13.4, -5.6];
export const RIDE_MS = 9500;

export function createPuzzle(rand = Math.random) {
  const game = shuffleGame(rand);
  return {
    started: false, game,
    done: Object.fromEntries(JOB_IDS.map((k) => [k, false])), when: {},
    echoes: {}, off: [], holds: {},
    bridge: false, allAt: null, caught: null,
    dials: [...game.dials], calmAt: null,
    cargo: CARGO.map(() => 0), lift: { at: 0, load: [], went: 0 }, trips: 0, row: null,
    heads: [...game.heads.start], known: [0, 1, 2, 3].map(() => [null, null]), walks: 0,
    robot: { round: 0, go: 0, start: 0, steps: [], given: [], until: null, said: null },
    link: { prog: 0, at: 0, heat: {}, bells: [], next: 0, rung: 0 },
    walk: { open: [0, 0, 0], looked: [{}, {}, {}], last: -1 }, homeAt: null,
    cabs: [{ at: 0, went: 0 }, { at: 0, went: 0 }],
    jam: {}, wrongs: {}, read: {}, pats: 0, made: 0,
    won: false, slips: {}, hints: {}, hintCount: 0,
  };
}

const fail = (reason, extra) => ({ ok: false, reason, ...extra });
const flat = (pos, at) => Math.hypot(pos[0] - at[0], pos[2] - at[1]);
const near = (pos, at, floor, reach = 3) => Boolean(pos) && flat(pos, at) <= reach && Math.abs(pos[1] - 1.6 - floor) < 2.2;
const slip = (p, what) => { p.slips[what] = (p.slips[what] ?? 0) + 1; };
const whole = (v, n) => (Number.isInteger(v) && v >= 0 && v < n ? v : -1);

export const crew = (room) => Math.max(1, Math.min(info.maxPlayers, room.players.size ?? room.players.length));
export const worksDone = (p) => p.done.table && p.done.lift && p.done.count;
export const stageOf = (p) => (p.won ? 'won' : !p.done.signs ? 'street' : !p.done.bridge ? 'bridge' : !p.done.hall ? 'hall' : !worksDone(p) ? 'works' : !p.done.robot ? 'robot' : !p.done.dance ? 'dance' : !p.done.link ? 'link' : 'cross');
export const cabReady = (p, c) => (c ? p.done.robot : p.done.hall);
export const cabMoving = (p, c, now) => now < p.cabs[c].went + RIDE_MS;
export const lifting = (p, now) => now < p.lift.went + LIFT.ms;
export const inCab = (pos, c) => { const q = c ? CAB2 : CAB1; return Boolean(pos) && pos[0] > q.x0 && pos[0] < q.x1 && Math.abs(pos[2]) < q.z; };

// ----- Joining and leaving -----
export function spawn(room, player) {
  const [x, z] = SPAWN[(player.slot ?? room.players.size) % SPAWN.length], st = stageOf(room.puzzle);
  if (st === 'street' || st === 'bridge') { player.rotationY = -Math.PI / 2; return [x, 1.6, z]; } // looking at the tower
  if (st === 'hall') { player.rotationY = -Math.PI / 2; return [26 + (x % 2) * 0.4, 1.6, z / 2]; }
  if (st === 'works' || st === 'robot') { player.rotationY = Math.PI / 2; return [49 + x * 0.4, Y60 + 1.6, z / 3]; }
  player.rotationY = -Math.PI / 2;
  return [33 + x * 0.3, Y88 + 1.6, z / 2];
}
export function onJoin(room, player, now = Date.now()) {
  if (!room.puzzle.started && room.players.size >= info.minPlayers) { room.puzzle.started = true; room.startedAt = now; }
}
export function onLeave(room, id) {
  const p = room.puzzle;
  delete p.echoes[id]; delete p.link.heat[id];
  for (const t of HOLD_TARGETS) if (p.holds[t] === id) delete p.holds[t];
  for (const l of p.walk.looked) delete l[id];
}

// ----- Everybody, twice -----
// Every body the tower can feel: the crew, and their afterimages. { id, echo, x, y (feet), z, v }
export function bodies(room, now) {
  const out = [];
  for (const q of room.players.values()) {
    if (q.position) { const s = room.trail?.[q.id]; out.push({ id: q.id, echo: false, x: q.position[0], y: q.position[1] - 1.6, z: q.position[2], v: s ? paceOf(s) : 0 }); }
    const e = room.puzzle.echoes[q.id], at = e && echoAt(e.path, phaseOf(now));
    if (at) out.push({ id: q.id, echo: true, ...at });
  }
  return out;
}
// How fast somebody has been going, from the last half second of where they were: [[time, x, z], ...]
export function paceOf(trail) {
  if (trail.length < 2) return 0;
  let d = 0;
  for (let i = 1; i < trail.length; i++) { const k = Math.hypot(trail[i][1] - trail[i - 1][1], trail[i][2] - trail[i - 1][2]); if (k < 2.6) d += k; }
  return d / Math.max(0.2, (trail[trail.length - 1][0] - trail[0][0]) / 1000);
}
export const keepTrail = (trail, now, x, z) => { const t = trail.filter(([at]) => now - at <= 650 && at < now); t.push([now, x, z]); return t; };
export const inHall = (b) => b.y > -1 && b.y < 6 && b.x > HALL.x0 - 0.5 && b.x < HALL.x1 + 0.5;
export const onPlate = (b, i) => { const [x, z] = plateAt(i); return b.y > -0.6 && b.y < 1.2 && Math.abs(b.x - x) <= PLATE && Math.abs(b.z - z) <= PLATE; };
export const onRing = (b, i) => { const [x, z] = ringAt(i); return b.y > Y88 - 0.6 && b.y < Y88 + 1.4 && Math.hypot(b.x - x, b.z - z) <= NEAR_RING; };
export const spotsOf = (all, n) => { const there = all.filter(inHall); return EYES.slice(0, eyesFor(n)).map((e) => gaze(e, there)); };

// ----- The link: what it's like at `now` if nobody does anything in between. Returns the news on the way -----
export function linkOn(p, now, n) {
  const L = p.link, news = [], hands = LINK_IDS.map((t) => p.holds[t]);
  const hot = hotMs(n), cool = coolMs(n);
  while (L.at < now) {
    const dt = Math.min(100, now - L.at), held = LINK_IDS.some((t) => p.holds[t]);
    L.at += dt;
    for (const t of LINK_IDS) { const id = p.holds[t]; if (!id) continue; L.heat[id] = (L.heat[id] ?? 0) + dt / hot; if (L.heat[id] >= 1) { L.heat[id] = 1; delete p.holds[t]; news.push({ k: 'hot', id }); } }
    for (const id of Object.keys(L.heat)) if (!LINK_IDS.some((t) => p.holds[t] === id)) { L.heat[id] -= dt / cool; if (L.heat[id] <= 0) delete L.heat[id]; }
    const was = L.prog;
    L.prog = Math.max(0, Math.min(LINK.need, held ? L.prog + dt : L.prog - dt * LINK.back));
    if (was > 0 && !L.prog) news.push({ k: 'lost' });
    if (L.prog >= LINK.need) { news.push({ k: 'done' }); break; }
    if (!L.prog) { if (L.bells.length) news.push({ k: 'quiet' }); L.bells = []; L.next = L.at + 4000; continue; }
    const missed = L.bells.filter((b) => L.at >= b.until);
    if (missed.length) { L.bells = L.bells.filter((b) => L.at < b.until); L.prog = Math.max(0, L.prog - LINK.penalty * missed.length); L.next = L.at + LINK.gap; news.push({ k: 'missed', n: missed.length }); }
    if (!L.bells.length && L.at >= L.next && LINK.need - L.prog > 3000 && bellsFor(n)) {
      const rand = seeded(p.game.dance + L.rung * 131 + 7), first = Math.floor(rand() * 4), second = (first + 1 + Math.floor(rand() * 3)) % 4;
      L.bells = [first, second].slice(0, bellsFor(n)).map((i) => ({ i, until: L.at + LINK.bell })); L.rung++; news.push({ k: 'ring' });
    }
  }
  void hands;
  return news;
}

// ----- The crosswalk -----
export const looking = (room, k) => [...room.players.values()].filter((q) => room.puzzle.walk.looked[k][q.id] && onCurb(q.position, k)).length;
export const needed = (room, k) => { const n = [...room.players.values()].filter((q) => !q.position || q.position[0] < LANES[k][1] - 0.3 || q.position[1] < Y88 - 1).length; return Math.max(1, Math.floor(n * 0.75)); };
export const laneOpen = (p, k, now) => p.walk.open[k] > 0 && now < p.walk.open[k] + WALK_MS;

function newRound(room, now) {
  const p = room.puzzle, n = Math.min(crew(room), 8), seed = p.game.dance * 31 + (p.robot.go + 1) * 7919;
  p.robot = { ...p.robot, go: p.robot.go + 1, ...robotRound(seeded(1 + (seed % 2147483000)), n, p.robot.round), given: Array(n).fill(null), until: null };
}

// ----- What happens by itself -----
function settle(room, now) {
  const p = room.puzzle, st = stageOf(p), n = crew(room);
  let changed = false;
  const finish = (k) => { p.done[k] = true; p.when[k] = now; changed = true; }, letGo = (ids) => { for (const t of ids) if (p.holds[t]) { delete p.holds[t]; changed = true; } };
  if (!p.started || p.won) return false;
  // hands slip off a thing you've walked away from
  for (const t of Object.keys(p.holds)) { const at = holdPlace(t), q = room.players.get(p.holds[t])?.position; if (!q || !near(q, at.at, at.y, 3.6)) { delete p.holds[t]; changed = true; } }
  if (st === 'bridge') {
    const all = bodies(room, now), phase = phaseOf(now), count = platesFor(n);
    let good = true;
    for (let i = 0; i < count && good; i++) if (plateNeeded(i, phase) && !all.some((b) => onPlate(b, i))) good = false;
    if (good) { room.badAt = null; room.standAt ??= now; if (!p.bridge && now - room.standAt >= STANDS_MS) { p.bridge = true; changed = true; } } else { room.badAt ??= now; if (now - room.badAt > 600) { room.standAt = null; if (p.bridge) { p.bridge = false; changed = true; letGo(LEVER_IDS); } } }
    if (p.bridge && LEVER_IDS.filter((t) => p.holds[t]).length >= Math.min(2, n)) { finish('bridge'); letGo(LEVER_IDS); }
  }
  if (st === 'hall') {
    room.trail ??= {}; room.seen ??= {};
    for (const q of room.players.values()) if (q.position) room.trail[q.id] = keepTrail(room.trail[q.id] ?? [], now, q.position[0], q.position[2]);
    const spots = spotsOf(bodies(room, now), n), k = eyesFor(n);
    for (let i = 0; i < k; i++) {
      if (!watched(spots, i)) { room.seen[i] = null; continue; }
      room.seen[i] ??= now;
      if (p.holds[CONSOLE_IDS[i]] && now - room.seen[i] > 400) { p.caught = { i, at: now, by: p.holds[CONSOLE_IDS[i]] }; delete p.holds[CONSOLE_IDS[i]]; slip(p, 'times an eye said "ahem"'); changed = true; }
    }
    const all = CONSOLE_IDS.slice(0, k).every((t) => p.holds[t]);
    if (all && p.allAt === null) { p.allAt = now; changed = true; }
    if (!all && p.allAt !== null) { p.allAt = null; changed = true; }
    if (all && now - p.allAt >= HOLD_MS) { finish('hall'); p.allAt = null; letGo(CONSOLE_IDS); }
  }
  if (p.done.hall && !p.done.table) {
    const quiet = !bumps(p.game.routes, p.dials).length;
    if (quiet && p.calmAt === null) { p.calmAt = now; changed = true; }
    if (!quiet && p.calmAt !== null) { p.calmAt = null; changed = true; }
    if (quiet && now - p.calmAt >= LOOP) finish('table');
  }
  if (p.done.hall && !p.done.lift && p.cargo.every(Boolean) && !lifting(p, now)) finish('lift');
  if (st === 'robot') {
    const r = p.robot;
    if (r.steps.length !== Math.min(n, 8)) { newRound(room, now); changed = true; } else if (r.until && now >= r.until) { slip(p, 'rounds a human might have failed'); r.said = { k: 'slow', at: now }; newRound(room, now); changed = true; }
  }
  if (st === 'dance') {
    const w = dancersFor(n), lit = danceFor(p.game.dance, w), hits = (room.hits ??= new Map()), from = Math.max(room.dancedAt ?? now, now - 1000), all = bodies(room, now);
    if (room.dancers !== w) { hits.clear(); room.dancers = w; }
    const touch = (b, at) => { const phase = phaseOf(at); if (!inBeat(phase)) return; const beat = Math.floor(phase / 1000); for (const i of lit[beat]) if (onRing(b, i)) hits.set(beat * RING + i, at); };
    for (const b of all) if (!b.echo) touch(b, now);
    for (const q of room.players.values()) { const e = p.echoes[q.id]; if (e) for (let at = from; at <= now; at += 100) { const b = echoAt(e.path, phaseOf(at)); if (b) touch(b, at); } }
    room.dancedAt = now;
    if ([...hits.values()].filter((at) => now - at <= LOOP + 300).length >= lightsIn(lit) - SLACK) finish('dance');
  }
  if (st === 'link') {
    if (!p.link.at) { p.link.at = now; p.link.next = now + 4000; }
    const news = linkOn(p, now, n);
    if (news.length) { changed = true; const last = news[news.length - 1]; if (news.some((q) => q.k === 'missed')) slip(p, 'alarms nobody got to'); if (news.some((q) => q.k === 'hot')) slip(p, 'hot hands'); if (last.k === 'done') { finish('link'); letGo(LINK_IDS); p.link.bells = []; } }
  }
  if (st === 'cross') {
    LANES.forEach((_, k) => { if (p.walk.open[k] && now >= p.walk.open[k] + WALK_MS) { p.walk.open[k] = 0; p.walk.looked[k] = {}; changed = true; } if (!p.walk.open[k] && looking(room, k) >= needed(room, k)) { p.walk.open[k] = now; p.walk.last = k; changed = true; } });
    const home = [...room.players.values()].filter((q) => q.position && q.position[0] > FINISH.x0 + 0.2 && q.position[1] > Y88 - 1).length;
    if (home < Math.max(1, Math.floor(n * 0.75))) p.homeAt = null; else p.homeAt ??= now;
    if (p.homeAt !== null && (home === n || now - p.homeAt > 25000)) { p.won = true; p.holds = {}; room.escapedAt = now; changed = true; }
  }
  return changed;
}
export function holdPlace(t) {
  const i = Number(t.slice(-1));
  return t.startsWith('lever') ? { at: LEVERS[i], y: 0 } : t.startsWith('console') ? { at: EYES[i].console, y: 0 } : { at: HANDLES[i], y: Y88 };
}

// ---------- Actions ----------
export function act(room, id, action, payload = {}, now = Date.now()) {
  const p = room.puzzle, moved = settle(room, now);
  const res = p.won && !['hint', 'read', 'pat', 'tick'].includes(action) ? fail('finished') : doAct(room, id, action, payload ?? {}, now);
  if (moved || settle(room, now)) res.changed = true;
  return res;
}

function doAct(room, id, action, payload, now) {
  const p = room.puzzle, g = p.game, me = room.players.get(id), n = crew(room);
  if (!me) return fail('unknown-player');
  if (!p.started && !['read', 'pat', 'tick'].includes(action)) return fail('need-four');
  const pos = me.position, st = stageOf(p);
  const finish = (k, extra) => { p.done[k] = true; p.when[k] = now; return { ok: true, job: k, ...extra }; };
  const jammed = (k) => (now < (p.jam[k] ?? 0) ? fail('jammed', { left: Math.ceil((p.jam[k] - now) / 1000) }) : null);
  const wrong = (k, reason, what, extra) => { p.wrongs[k] = (p.wrongs[k] ?? 0) + 1; p.jam[k] = now + JAM_MS * Math.min(3, p.wrongs[k]); slip(p, what); return fail(reason, { changed: true, ...extra }); };
  switch (action) {
    case 'tick': return fail('tick'); // (settle already ran)

    // ----- Your afterimage -----
    case 'echo': {
      const path = decodePath(payload.path);
      if (!path || !honestPath(path)) return fail('bad');
      if (!pos || path.every(([x, y, z]) => Math.hypot(x - pos[0], y + 1.6 - pos[1], z - pos[2]) > 12)) return fail('bad');
      const first = !p.echoes[id];
      p.echoes[id] = { path: payload.path, at: now };
      p.made++;
      return { ok: true, first };
    }
    case 'echo-off':
      if (!p.echoes[id]) return fail('no-echo');
      delete p.echoes[id];
      return { ok: true };

    // ----- The street -----
    case 'breaker': {
      const c = LETTERS[whole(payload.i, LETTERS.length)];
      if (!c) return fail('bad');
      if (p.done.signs) return fail('already-done');
      if (!near(pos, SWITCHBOARD, 0)) return fail('too-far');
      p.off = p.off.includes(c) ? p.off.filter((q) => q !== c) : [...p.off, c].sort();
      return { ok: true, on: !p.off.includes(c) };
    }
    case 'show': {
      if (p.done.signs) return fail('already-done');
      if (!near(pos, SWITCHBOARD, 0)) return fail('too-far');
      const no = jammed('signs'); if (no) return no;
      const says = reading(p.off);
      if (says !== SAYS) return wrong('signs', 'not-that', 'odd things the street said', { says });
      return finish('signs');
    }

    // ----- Holding on -----
    case 'hold-start': {
      const t = payload.target;
      if (!HOLD_TARGETS.includes(t)) return fail('bad');
      const { at, y } = holdPlace(t), i = Number(t.slice(-1));
      if (!near(pos, at, y, 3.4)) return fail('too-far');
      if (p.holds[t] && p.holds[t] !== id) return fail('taken');
      if (LEVER_IDS.includes(t) && (st !== 'bridge' || !p.bridge)) return fail(p.done.bridge ? 'already-done' : 'no-light');
      if (CONSOLE_IDS.includes(t)) {
        if (st !== 'hall') return fail(p.done.hall ? 'already-done' : 'dark');
        if (i >= eyesFor(n)) return fail('asleep');
        if (watched(spotsOf(bodies(room, now), n), i)) return fail('watched', { i });
      }
      if (LINK_IDS.includes(t)) { if (st !== 'link') return fail(p.done.link ? 'already-done' : 'dark'); if ((p.link.heat[id] ?? 0) > 0.35) return fail('hot'); }
      for (const k of HOLD_TARGETS) if (p.holds[k] === id) delete p.holds[k]; // one thing at a time
      p.holds[t] = id;
      return { ok: true, target: t };
    }
    case 'hold-end': {
      const mine = HOLD_TARGETS.filter((t) => p.holds[t] === id);
      if (!mine.length) return fail('not-holding');
      for (const t of mine) delete p.holds[t];
      return { ok: true, target: mine[0] };
    }

    // ----- The elevators -----
    case 'ride': {
      const c = whole(payload.c, 2);
      if (c < 0) return fail('bad');
      if (!cabReady(p, c)) return fail('locked');
      if (cabMoving(p, c, now)) return fail('moving');
      const q = c ? CAB2 : CAB1, floor = c ? (pos[1] > 90 ? 1 : 0) : pos[1] > 45 ? 1 : 0, by = Math.hypot(pos[0] - (c ? q.x1 : q.x0), pos[2]);
      if (by > 6) return fail('too-far');
      if (!inCab(pos, c) && p.cabs[c].at === floor) return fail('here-already');
      p.cabs[c] = { at: p.cabs[c].at ^ 1, went: now };
      return { ok: true, c, up: p.cabs[c].at === 1 };
    }

    // ----- The works -----
    case 'dial': {
      const i = whole(payload.i, 6), by = payload.by === -1 ? -1 : 1;
      if (i < 0) return fail('bad');
      if (!p.done.hall) return fail('locked');
      if (p.done.table) return fail('already-done');
      if (!i) return fail('glued');
      if (!near(pos, TABLE_AT, Y60, 5.2)) return fail('too-far');
      p.dials[i] = (p.dials[i] + by + 8) % 8;
      return { ok: true, i, to: p.dials[i] };
    }
    case 'cargo': { // onto the lift, or off it
      const i = whole(payload.i, CARGO.length);
      if (i < 0) return fail('bad');
      if (!p.done.hall) return fail('locked');
      if (p.done.lift) return fail('already-done');
      if (lifting(p, now)) return fail('moving');
      const floor = pos[1] - 1.6 > Y60 + 2 ? 1 : 0, L = p.lift, there = L.load.includes(i);
      if (p.cargo[i] !== floor) return fail('too-far');
      if (!near(pos, there ? [LIFT.x, LIFT.z] : cargoAt(i, floor), Y60 + floor * FREIGHT.deck, 3.4)) return fail('too-far');
      if (there) { L.load = L.load.filter((q) => q !== i); return { ok: true, i, on: false }; }
      if (L.at !== floor) return fail('lift-away');
      if (L.load.length >= LIFT.room) return fail('lift-full');
      L.load = [...L.load, i];
      return { ok: true, i, on: true };
    }
    case 'send': {
      if (!p.done.hall) return fail('locked');
      if (p.done.lift) return fail('already-done');
      const floor = pos[1] - 1.6 > Y60 + 2 ? 1 : 0, L = p.lift;
      if (!near(pos, LIFT_LEVERS[floor], Y60 + floor * FREIGHT.deck)) return fail('too-far');
      if (lifting(p, now)) return fail('moving');
      const no = jammed('lift'); if (no) return no;
      const left = CARGO.map((_, i) => i).filter((i) => p.cargo[i] === L.at && !L.load.includes(i)), row = feud(left);
      if (row) { p.row = { pair: row, at: now }; return wrong('lift', 'feud', 'scuffles in the dark', { pair: row, floor: L.at }); }
      for (const i of L.load) p.cargo[i] ^= 1;
      p.lift = { at: L.at ^ 1, load: L.load, went: now };
      p.trips++;
      return { ok: true, up: p.lift.at === 1, load: L.load };
    }
    case 'gate': { // somebody walked through a turnstile
      const i = whole(payload.g, 4), way = whole(payload.way, 2);
      if (i < 0 || way < 0) return fail('bad');
      if (!p.done.hall) return fail('locked');
      if (p.done.count) return fail('already-done');
      if (!near(pos, gatePlace(i), Y60, 2.6)) return fail('too-far');
      const next = pass(p.heads, g.heads.counts, i, way);
      if (!next) return fail('gate-shut');
      const fresh = !p.known[i][way];
      p.heads = next; p.known[i][way] = g.heads.counts[i][way]; p.walks++;
      return next.every((v) => !v) ? finish('count', { g: i, way, fresh }) : { ok: true, g: i, way, fresh };
    }
    case 'recount':
      if (!p.done.hall) return fail('locked');
      if (p.done.count) return fail('already-done');
      if (!near(pos, HEADS_BUTTON, Y60)) return fail('too-far');
      p.heads = [...g.heads.start];
      return { ok: true };

    // ----- Prove you're a robot -----
    case 'begin': {
      const r = p.robot;
      if (st !== 'robot') return fail(p.done.robot ? 'already-done' : 'locked');
      if (!near(pos, boothAt(0), Y60)) return fail('too-far');
      if (r.until) return fail('running');
      r.until = now + roundMs(r.steps.length, r.round);
      return { ok: true };
    }
    case 'answer': {
      const r = p.robot, i = whole(payload.i, r.steps.length), v = payload.v;
      if (st !== 'robot') return fail(p.done.robot ? 'already-done' : 'locked');
      if (i < 0 || !Number.isInteger(v) || Math.abs(v) > 99999) return fail('bad');
      if (!near(pos, boothAt(i), Y60)) return fail('too-far');
      if (!r.until) return fail('not-begun');
      if (r.given[i] !== null) return fail('given');
      if (i && r.given[i - 1] === null) return fail('wait-turn');
      r.given[i] = v;
      if (i < r.steps.length - 1) return { ok: true, i };
      const bad = r.steps.findIndex((s, k) => r.given[k] !== s.is);
      if (bad >= 0) { slip(p, 'sums a human might have done'); r.said = { k: 'wrong', i: bad, got: r.given[bad], is: r.steps[bad].is, at: now }; newRound(room, now); return fail('sum-wrong', { changed: true, i: bad }); }
      if (r.round === ROUNDS - 1) return finish('robot', { i });
      p.robot = { ...r, round: r.round + 1, said: { k: 'good', at: now } };
      newRound(room, now);
      return { ok: true, i, round: p.robot.round };
    }

    // ----- The impound -----
    case 'bell': {
      const i = whole(payload.i, BELLS.length);
      if (i < 0) return fail('bad');
      if (st !== 'link') return fail('dark');
      if (!near(pos, BELLS[i], Y88)) return fail('too-far');
      if (!p.link.bells.some((b) => b.i === i)) return fail('not-ringing');
      if (HOLD_TARGETS.some((t) => p.holds[t] === id)) return fail('hands-full');
      p.link.bells = p.link.bells.filter((b) => b.i !== i);
      if (!p.link.bells.length) p.link.next = now + LINK.gap;
      return { ok: true, i };
    }

    // ----- The way home -----
    case 'looked': {
      const k = whole(payload.k, LANES.length);
      if (k < 0) return fail('bad');
      if (st !== 'cross') return fail('dark');
      if (!onCurb(pos, k)) return fail('too-far');
      if (p.walk.looked[k][id] || laneOpen(p, k, now)) return fail('already-done');
      p.walk.looked[k][id] = 1;
      return { ok: true, k };
    }

    // ----- For everybody -----
    case 'read': {
      if (!Object.hasOwn(NOTES, payload.note)) return fail('bad');
      const fresh = !p.read[payload.note];
      p.read[payload.note] = true;
      return { ok: true, fresh };
    }
    case 'pat': p.pats++; return { ok: true, n: p.pats };
    case 'hint': {
      const k = String(payload.puzzle);
      if (!availableHints(p).includes(k) || (p.hints[k] ?? 0) >= 3) return fail('no-hint');
      p.hints[k] = (p.hints[k] ?? 0) + 1;
      p.hintCount++;
      return { ok: true, puzzle: k, level: p.hints[k] };
    }
    default: return fail('unknown-action');
  }
}

// Which hints can be asked for right now
export function availableHints(p) {
  const st = stageOf(p);
  if (st === 'won') return [];
  if (st === 'works') return ['table', 'lift', 'count'].filter((k) => !p.done[k]);
  const k = { street: 'signs', bridge: 'bridge', hall: 'hall', robot: 'robot', dance: 'dance', link: 'link', cross: 'cross' }[st];
  return HINTS.map((h) => h.id).filter((q) => q === k);
}

// Test helper: jump to a chapter with everything before it finished
export function skipTo(room, stage, now = Date.now()) {
  const p = room.puzzle, order = ['street', 'bridge', 'hall', 'works', 'robot', 'dance', 'link', 'cross'], at = order.indexOf(stage), past = (k) => at >= order.indexOf(k);
  if (at < 0) return;
  p.started = true;
  room.startedAt ??= now;
  const set = (k) => { if (!p.done[k]) { p.done[k] = true; p.when[k] = now; } };
  if (past('bridge')) { p.off = [...'DIKPQSU']; set('signs'); for (const k of ['job', 'rig', 'tower', 'breakers']) p.read[k] = true; }
  if (past('hall')) { set('bridge'); p.bridge = true; }
  if (past('works')) { set('hall'); p.read.doorman = true; }
  if (past('robot')) { set('table'); set('lift'); set('count'); p.dials = [...p.game.onTime]; p.cargo = CARGO.map(() => 1); p.lift = { at: 1, load: [], went: 0 }; p.heads = [0, 0, 0, 0]; p.cabs[0] = { at: 1, went: 0 }; for (const k of ['timetable', 'lift', 'count']) p.read[k] = true; }
  if (past('dance')) { set('robot'); p.cabs[1] = { at: 1, went: 0 }; p.read.robots = true; }
  if (past('link')) { set('dance'); p.read.tag = true; }
  if (past('cross')) { set('link'); p.read.rules = true; }
}
export { MOST, zoneOf, CONTROL };
