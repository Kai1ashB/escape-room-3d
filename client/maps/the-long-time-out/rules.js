// The Long Time-Out (map 25): the rules the host runs. Pure logic, no DOM or Three.js, so every puzzle is unit
// tested (test/the-long-time-out.test.js). The story and puzzles are in design/maps/25-the-long-time-out.md; the
// places and the shuffling are in data.js, the words in words.js, and how a ball flies in flight.js.
//
// State (room.puzzle) is plain JSON, sent to everybody after each change:
//   game     how this game was shuffled (data.js shuffleGame)
//   done     five, sock, door, stairs, ball, score, play, all (the town's come in), win; when: the time each was
//   hang     which shirt (its place on the rail) is on each of the five hooks, or null
//   hold     { [player]: { k: 'shirt', i } | { k: 'ball', i } | { k: 'sock', n } | { k: 'old' } }
//   balls    [{ at: [x, y, z] or null when it's on the rack, in a hand or in the air, rack, fly }]
//   fly      a throw: { p, v, bits, k, t0, by, worth } (data.js flightOf works out the rest)
//   socks    { [player]: throw }: the last pair everybody threw
//   levers   three bits: which sections of the bleachers are out
//   show     { at }: when Mr. Blevins last began to act out the four calls; pad: the calls pressed on the door
//   score    [home, guest] on the board; last: the last basket
//   old      the ball of 1962: { at: 'roof' | 'fly' | 'floor' | 'hand' | 'stand' | 'ref' | 'npc' | 'pass', pos, fly, lb, test }
//   plan     { who: [player at each place], turn: [which touch at each place] }: the chalkboard
//   chalk    the dead boards found so far
//   final    { phase: 'wait' | 'town' | 'ready' | 'live', at, cast, leg, holder, star, pass, clock0, pen, tries, second, loose }
//   news     { n, k, by }: the last thing that happened in the four seconds
//   jam      per job: nobody can guess again until then
import {
  shuffleGame, SPAWN, COURT_SPAWN, HOOKS, RAIL, HAMPER, RACK, LEVER_AT, REF, REF_FINAL, CONSOLE, DESK_PHONE, CHALK, PUMP, CHART, OFFICE_LOCK, DOORS, DECK, HALL, ROOM_Z, SECTIONS, SECTION_X, outMask, DEAD_N, TOP_LB, bounceOf, goodBounce,
  worldBits, flightOf, worthAt, lockerOpen, STUCK, KNOCK, THROW, panelAt, panelMid, SHOW_MS, SECOND, WAIT_NPC, TOWN_MS, castFor, placeOfTouch, laneShut, passMs, HOLD_OFF, STAR, FREE, CALLS, along, legal,
} from './data.js';
import { HINTS, NOTES } from './words.js';
import { INTRO } from './intro.js';

export const info = Object.freeze({
  id: 'the-long-time-out',
  title: 'The Long Time-Out',
  look: 'rookie',
  difficulty: 7,
  minPlayers: 1,
  maxPlayers: 4,
  minutes: 50,
  intro: INTRO.seconds,
  blurb: 'Pickerel Falls, January 1993. In 1962 somebody called a time-out with four seconds left on the clock, the lights went out, and nobody has ever called time back in. The referee is still waiting. Put the five, the score, the ball and the play back exactly as they were, and then play the last four seconds yourselves.',
});

export const JAM_MS = 10000; // after a wrong answer; twice that after the second for the same job, three times from the third on
export const BALLS = 8, UPSTAIRS = [[-2.2, DECK.y + 0.12, 14.6], [-1.6, DECK.y + 0.12, 14.9]], SOCKS = 5, DROP_MS = 2600, PENALTY = 1500;
export const CHECKS = ['five', 'score', 'ball', 'play'];

export function createPuzzle(rand = Math.random) {
  const game = shuffleGame(rand);
  return {
    game, done: Object.fromEntries(['five', 'sock', 'door', 'stairs', 'ball', 'score', 'play', 'all', 'win'].map((k) => [k, false])), when: {},
    hang: [null, null, null, null, null], hold: {}, hung: 0,
    balls: Array.from({ length: BALLS }, (_, i) => ({ at: i < 2 ? [...UPSTAIRS[i]] : null, rack: i >= 2, fly: null })), socks: {},
    levers: game.stands.start, show: { at: 0 }, seen: false, pad: [],
    score: [...game.book.from], last: null,
    old: { at: 'roof', pos: [...STUCK], fly: null, lb: game.lb, test: null },
    plan: { who: [null, null, null, null, null], turn: [1, null, null, null, null] }, asked: {}, chalk: [],
    final: { phase: 'wait', at: 0, cast: [], leg: 0, holder: null, star: false, pass: null, clock0: null, pen: 0, tries: 0, second: SECOND, loose: false },
    news: { n: 0, k: '', by: null }, jam: {}, wrongs: {}, read: {}, made: {}, shots: 0, baskets: 0,
    won: false, slips: {}, hints: {}, hintCount: 0,
  };
}

const fail = (reason, extra) => ({ ok: false, reason, ...extra });
const gap = (pos, at) => Math.hypot(pos[0] - at[0], pos[2] - at[1]);
const near = (pos, at, floor = 0, reach = 2.9) => Boolean(pos) && gap(pos, at) <= reach && Math.abs(pos[1] - 1.6 - floor) < 1.9;
const slip = (p, what) => { p.slips[what] = (p.slips[what] ?? 0) + 1; };
const whole = (v, n) => (Number.isInteger(v) && v >= 0 && v < n ? v : -1);
const triple = (v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
const tell = (p, k, by = null) => { p.news = { n: p.news.n + 1, k, by }; };

export const crew = (room) => Math.max(1, Math.min(info.maxPlayers, room.players.size ?? room.players.length));
export const stageOf = (p) => (p.won ? 'won' : p.done.all ? 'final' : lockerOpen(p) ? 'court' : 'locker');
export const holderOf = (p, what) => Object.keys(p.hold).find((id) => p.hold[id].k === what) ?? null;
export const secondsLeft = (f, now) => (f.clock0 === null ? 4 : Math.max(0, Math.min(4, 4 - (now - f.clock0) / f.second - f.pen / f.second)));
export const hornAt = (f) => (f.clock0 === null ? Infinity : f.clock0 + 4 * f.second - f.pen);
export const casting = (room) => { const ids = [...room.players.keys()]; return castFor(Math.min(4, ids.length)).map((i) => (i < 0 ? 'npc' : ids[i])); };

// Where something ends up when it's put down at somebody's feet: never on a section that moves, or on the stairs
export function floorAt(pos) {
  const [x, eye, z] = pos, up = eye - 1.6 > 2.6;
  if (z > HALL.z1 && up) return x > 10.4 && x < 13.2 && z < 20.2 ? [x, DECK.y + 0.12, 20.7] : [x, DECK.y + 0.12, Math.max(13.4, z)];
  if (z > ROOM_Z[0] && x > 10.4 && x < 13.2) return [11.8, 0.12, 14.4];
  if (z > 8.3 && z < 13 && x > SECTION_X(0) - 0.4 && x < SECTION_X(SECTIONS) + 0.4) return [x, 0.12, 7.9];
  return [x, 0.12, z];
}
// A ball that has stopped somewhere silly (on the seats, the table, a ledge) goes back on the rack
const fine = ([x, y, z]) => (y > 0.05 && y < 0.2 && !(z > 8.3 && z < 13.05 && x > SECTION_X(0) - 0.3 && x < SECTION_X(SECTIONS) + 0.3) && !(z > ROOM_Z[0] - 0.4 && x > 10.4)) || (y > DECK.y && y < DECK.y + 0.2 && z > 13.05);
export const ballNow = (p, b, now) => (b.fly ? along(flightOf(p.game, b.fly), (now - b.fly.t0) / 1000) : b.at);
const toRack = (b) => { b.at = null; b.fly = null; b.rack = true; };
const letGo = (p, id, pos) => {
  const h = p.hold[id];
  if (!h) return;
  delete p.hold[id];
  if (h.k === 'ball') { const at = pos && floorAt(pos), b = p.balls[h.i]; if (at && fine(at)) { b.at = at; b.rack = false; b.fly = null; } else toRack(b); }
  if (h.k === 'old') { p.old.at = 'floor'; p.old.pos = floorAt(pos ?? [-12, 1.6, 14.2]); if (p.done.all) tell(p, 'loose', id); }
};

// ---------- Actions ----------
export function act(room, id, action, payload = {}, now = Date.now()) {
  const p = room.puzzle, moved = settle(room, now);
  const res = p.won && !['hint', 'read', 'tick'].includes(action) ? fail('finished') : doAct(room, id, action, payload ?? {}, now);
  if (settle(room, now) || moved) res.changed = true;
  return res;
}

function doAct(room, id, action, payload, now) {
  const p = room.puzzle, g = p.game, me = room.players.get(id), f = p.final;
  if (!me) return fail('unknown-player');
  const pos = me.position, held = p.hold[id];
  const finish = (k, extra) => { p.done[k] = true; p.when[k] = now; return { ok: true, job: k, ...extra }; };
  const jammed = (k) => (now < (p.jam[k] ?? 0) ? fail('jammed', { left: Math.ceil((p.jam[k] - now) / 1000), job: k }) : null);
  const wrong = (k, reason, what, extra) => { p.wrongs[k] = (p.wrongs[k] ?? 0) + 1; p.jam[k] = now + JAM_MS * Math.min(3, p.wrongs[k]); slip(p, what); return fail(reason, { changed: true, job: k, ...extra }); };
  switch (action) {
    case 'tick': return fail('tick'); // (settle already ran)

    // ----- The locker room -----
    case 'shirt': {
      const i = whole(payload.i, g.shirts.rail.length);
      if (i < 0) return fail('bad');
      if (p.done.five) return fail('already-done');
      if (!near(pos, [RAIL.x, RAIL.z0 + i * RAIL.dz])) return fail('too-far');
      if (held && held.k !== 'shirt') return fail('hands-full');
      if (p.hang.includes(i) || Object.entries(p.hold).some(([k, h]) => k !== id && h.k === 'shirt' && h.i === i)) return fail('gone');
      if (held?.i === i) { delete p.hold[id]; return { ok: true, back: true }; }
      p.hold[id] = { k: 'shirt', i };
      return { ok: true, number: g.shirts.rail[i] };
    }
    case 'hook': {
      const h = whole(payload.h, 5);
      if (h < 0) return fail('bad');
      if (p.done.five) return fail('already-done');
      if (!near(pos, HOOKS[h])) return fail('too-far');
      if (held && held.k !== 'shirt') return fail('hands-full');
      const was = p.hang[h];
      if (!held && was === null) return fail('no-shirt');
      p.hang[h] = held ? held.i : null;
      if (was !== null) p.hold[id] = { k: 'shirt', i: was }; else delete p.hold[id];
      if (p.hang.includes(null)) return { ok: true, hung: held ? g.shirts.rail[held.i] : null };
      p.hung++;
      if (p.hang.every((i, k) => g.shirts.rail[i] === g.shirts.numbers[k])) { for (const [k, q] of Object.entries(p.hold)) if (q.k === 'shirt') delete p.hold[k]; return finish('five'); }
      return { ok: true, hung: g.shirts.rail[held.i], notYet: true };
    }
    case 'sock':
      if (!near(pos, HAMPER)) return fail('too-far');
      if (lockerOpen(p)) return fail('already-done');
      if (held && held.k !== 'sock') return fail('hands-full');
      p.hold[id] = { k: 'sock', n: SOCKS };
      return { ok: true };

    // ----- Balls -----
    case 'rack': {
      if (!near(pos, RACK, 0, 4.1)) return fail('too-far');
      if (p.done.all) return fail('not-now');
      if (held?.k === 'ball') { toRack(p.balls[held.i]); delete p.hold[id]; return { ok: true, back: true }; }
      if (held) return fail('hands-full');
      let i = p.balls.findIndex((b) => b.rack);
      if (i < 0) i = p.balls.findIndex((b) => b.at && !b.fly); // none left: one that's lying about somewhere rolls home
      if (i < 0) return fail('no-ball');
      Object.assign(p.balls[i], { rack: false, at: null, fly: null });
      p.hold[id] = { k: 'ball', i };
      return { ok: true };
    }
    case 'take': {
      const old = payload.i === 'old', i = old ? 0 : whole(payload.i, BALLS), b = old ? p.old : p.balls[i];
      if (i < 0) return fail('bad');
      if (held) return fail('hands-full');
      if (!old && p.done.all) return fail('not-now');
      const loose = old ? ['floor', 'fly', 'stand'].includes(p.old.at) : !b.rack && (b.at || b.fly);
      if (!loose || !pos) return fail('gone');
      const at = old && p.old.at === 'stand' ? [PUMP[0], 1, PUMP[1]] : old && p.old.at === 'floor' ? p.old.pos : ballNow(p, b, now);
      if (Math.hypot(at[0] - pos[0], at[2] - pos[2]) > 2.8 || at[1] > pos[1] + 1.3 || at[1] < pos[1] - 2.6) return fail('too-far');
      if (b.fly && now < b.fly.t0 + 350) return fail('gone');
      if (b.fly && b.fly.p) { const s = flightOf(g, b.fly).score; if (s && now < b.fly.t0 + s.t * 1000 + 60) return fail('dropping-in'); }
      b.fly = null;
      if (old) { p.old.at = 'hand'; p.old.test = null; if (f.phase === 'live') { if (f.cast[f.leg + 1] === id) f.cast[f.leg + 1] = f.cast[f.leg]; f.cast[f.leg] = id; f.holder = id; f.loose = false; } } else b.at = null;
      p.hold[id] = old ? { k: 'old' } : { k: 'ball', i };
      return { ok: true, old };
    }
    case 'throw': {
      const { p: from, v } = payload;
      if (!held || !['ball', 'sock', 'old'].includes(held.k)) return fail('empty');
      if (!triple(from) || !triple(v) || !pos) return fail('bad');
      if (Math.hypot(from[0] - pos[0], from[1] - pos[1], from[2] - pos[2]) > 1.6 || Math.hypot(...v) > THROW.max * 1.12) return fail('bad');
      if (held.k === 'old' && (!p.done.all || f.phase !== 'live')) return fail('flat-ball');
      if (held.k === 'old' && f.leg < 4) return fail('pass-first');
      const th = { p: from, v, bits: worldBits(p), k: held.k === 'sock' ? 'sock' : 'ball', t0: now, by: id, worth: [worthAt(pos, { id: 'home', c: [10.9] }), worthAt(pos, { id: 'guest', c: [-10.9] })] };
      if (held.k === 'sock') { p.socks[id] = th; held.n--; if (held.n <= 0) delete p.hold[id]; return { ok: true, sock: true }; }
      p.shots++;
      delete p.hold[id];
      if (held.k === 'old') { p.old.at = 'fly'; p.old.fly = th; f.holder = null; f.loose = true; } else { const b = p.balls[held.i]; b.at = null; b.rack = false; b.fly = th; }
      return { ok: true };
    }
    case 'drop': {
      if (!held) return fail('empty');
      if (f.phase === 'live') return fail('hold-on');
      letGo(p, id, pos);
      return { ok: true, what: held.k };
    }
    // A ball bounced on a board: only a dead one needs telling
    case 'dribble': {
      const i = whole(payload.i, 30);
      if (i < 0 || !held || !['ball', 'old'].includes(held.k)) return fail('bad');
      if (!g.dead.includes(i)) return fail('alive');
      const [x, z] = panelMid(i);
      if (!pos || Math.abs(pos[0] - x) > 2.3 || Math.abs(pos[2] - z) > 2.4 || pos[1] > 3) return fail('too-far');
      const fresh = !p.chalk.includes(i);
      if (fresh) p.chalk = [...p.chalk, i].sort((a, b) => a - b);
      delete p.hold[id];
      if (held.k === 'old') { p.old.at = 'floor'; p.old.pos = [x, 0.12, z]; if (f.phase === 'live') { f.holder = null; f.loose = true; tell(p, 'dead', id); } } else Object.assign(p.balls[held.i], { at: [x, 0.12, z], rack: false, fly: null });
      return { ok: true, dead: true, fresh, all: fresh && p.chalk.length === DEAD_N };
    }

    // ----- The bleachers -----
    case 'lever': {
      const k = whole(payload.k, 3);
      if (k < 0) return fail('bad');
      if (p.done.all) return fail('already-done');
      if (!near(pos, LEVER_AT, 0, 3.5)) return fail('too-far');
      for (const q of room.players.values()) for (const i of [k, k + 3]) { const [x, y, z] = q.position ?? [0, 1.6, 0]; if (x > SECTION_X(i) - 0.35 && x < SECTION_X(i) + 3.35 && z > 8.4 && z < 13.05 && y - 1.6 < DECK.y - 0.2) return fail('in-the-way', { who: q.id }); }
      p.levers ^= 1 << k;
      for (const b of p.balls) if (b.at && b.at[2] > 8.3 && b.at[2] < 13.05 && b.at[0] > SECTION_X(0) - 0.4) toRack(b);
      return { ok: true, k };
    }
    case 'stairs':
      if (p.done.stairs) return fail('already-done');
      if (!pos || pos[2] < ROOM_Z[0] || !near(pos, [11.8, 16.2], 0, 3.2)) return fail('wrong-side');
      return finish('stairs');

    // ----- Mr. Blevins, and the coach's door -----
    case 'ask':
      if (p.done.all) return fail('bad');
      if (!near(pos, REF, 0, 3.4)) return fail('too-far');
      if (held?.k === 'old') return doAct(room, id, 'certify', {}, now);
      if (p.done.door) return { ok: true, nod: true };
      if (now < p.show.at + SHOW_MS && p.show.at) return fail('busy');
      p.show = { at: now };
      return { ok: true, show: true };
    case 'call': {
      const i = whole(payload.i, CALLS.length);
      if (i < 0) return fail('bad');
      if (p.done.door) return fail('already-done');
      if (!near(pos, OFFICE_LOCK)) return fail('too-far');
      const no = jammed('door'); if (no) return no;
      p.pad = [...p.pad, i];
      if (p.pad.length < 4) return { ok: true };
      const right = p.pad.every((c, k) => c === g.calls[k]);
      p.pad = [];
      return right ? finish('door') : wrong('door', 'wrong-calls', 'a wrong call at the coach\'s door');
    }
    case 'call-clear': p.pad = []; return { ok: true };

    // ----- The score -----
    case 'reset':
      if (p.done.score) return fail('already-done');
      if (!near(pos, CONSOLE)) return fail('too-far');
      p.score = [...g.book.from]; p.last = null;
      return { ok: true };
    case 'horn': {
      if (p.done.score) return fail('already-done');
      if (!near(pos, CONSOLE)) return fail('too-far');
      const no = jammed('score'); if (no) return no;
      if (p.score[0] === g.book.home && p.score[1] === g.book.guest) return finish('score');
      return wrong('score', 'wrong-score', 'a score Mr. Blevins didn\'t like');
    }

    // ----- The ball of 1962 -----
    case 'stand':
      if (!near(pos, PUMP)) return fail('too-far');
      if (held?.k === 'old') { delete p.hold[id]; p.old.at = 'stand'; return { ok: true, put: true }; }
      if (p.old.at !== 'stand') return fail('no-old');
      if (held) return fail('hands-full');
      return doAct(room, id, 'take', { i: 'old' }, now);
    case 'pump': {
      const by = payload.by === -1 ? -1 : 1;
      if (!near(pos, PUMP)) return fail('too-far');
      if (p.old.at !== 'stand') return fail('no-old');
      if (testing(p, now)) return fail('busy');
      if (p.old.lb + by < 0 || p.old.lb + by > TOP_LB) return fail('no-more');
      p.old.lb += by; p.old.test = null;
      return { ok: true, by };
    }
    case 'test':
      if (!near(pos, CHART)) return fail('too-far');
      if (held?.k !== 'old' && p.old.at !== 'stand') return fail('no-old');
      if (testing(p, now)) return fail('busy');
      p.old.test = { at: now, inch: bounceOf(p.old.lb) };
      p.old.lb = Math.max(0, p.old.lb - 1);
      return { ok: true };
    case 'certify': {
      if (!near(pos, REF, 0, 3.4)) return fail('too-far');
      if (held?.k !== 'old') return fail('no-old');
      const no = jammed('ball'); if (no) return no;
      const inch = bounceOf(p.old.lb), good = goodBounce(p.old.lb);
      p.old.test = null;
      if (good) { delete p.hold[id]; p.old.at = 'ref'; return finish('ball', { inch }); }
      p.old.lb = Math.max(0, p.old.lb - 1);
      return wrong('ball', 'bad-bounce', 'a bounce Mr. Blevins frowned at', { inch });
    }

    // ----- The play -----
    case 'phone': {
      const i = whole(payload.i, 5);
      if (i < 0) return fail('bad');
      if (!p.done.door) return fail('locked');
      if (!near(pos, DESK_PHONE)) return fail('too-far');
      const fresh = !p.asked[i];
      p.asked[i] = true;
      return { ok: true, i, fresh };
    }
    case 'plan': {
      const s = whole(payload.s, 5), kind = payload.kind === 'turn' ? 'turn' : 'who', v = payload.v === null ? null : kind === 'who' ? whole(payload.v, 5) : whole(payload.v, 6);
      if (s < 0 || v === -1 || (kind === 'turn' && (s === 0 || v === 0 || v === 1))) return fail('bad');
      if (p.done.play) return fail('already-done');
      if (!p.done.door) return fail('locked');
      if (!near(pos, CHALK, 0, 3.4)) return fail('too-far');
      const list = [...p.plan[kind]], was = list.indexOf(v);
      if (v !== null && was >= 0) list[was] = list[s]; // it was somewhere else: they swap
      list[s] = v; p.plan = { ...p.plan, [kind]: list };
      return { ok: true };
    }
    case 'tell': {
      if (p.done.play) return fail('already-done');
      if (!p.done.door) return fail('locked');
      if (!near(pos, CHALK, 0, 3.4) && !near(pos, DESK_PHONE)) return fail('too-far');
      if (p.plan.who.includes(null) || p.plan.turn.includes(null)) return fail('unfinished');
      const no = jammed('play'); if (no) return no;
      if (p.plan.who.every((i, s) => g.play.place[i] === s && g.play.touch.indexOf(i) === p.plan.turn[s] - 1)) return finish('play');
      return wrong('play', 'wrong-play', 'a play Coach Dunphy never drew');
    }

    // ----- Four seconds -----
    case 'start': {
      if (!p.done.all) return fail('bad');
      if (f.phase === 'town') return fail('wait-town');
      if (f.phase !== 'ready') return fail('already-on');
      if (!near(pos, REF_FINAL, 0, 3.2)) return fail('too-far');
      const cast = casting(room);
      if (cast[0] !== id) return fail('not-yours', { who: cast[0] });
      if (held) letGo(p, id, pos);
      p.final = { ...f, phase: 'live', at: now, cast, leg: 0, holder: id, star: false, pass: null, clock0: null, pen: 0, loose: false };
      p.old = { ...p.old, at: 'hand', fly: null }; p.hold[id] = { k: 'old' };
      tell(p, 'go', id);
      return { ok: true };
    }
    case 'pass': {
      if (f.phase !== 'live' || held?.k !== 'old' || f.holder !== id) return fail('empty');
      if (f.leg >= 4) return fail('shoot');
      const from = f.leg === 2 ? STAR : placeOfTouch(g, f.leg);
      if (f.leg === 2 && !f.star) return fail('star-first');
      if (gap(pos, from) > 1.75) return fail(f.leg === 2 ? 'star-first' : 'your-mark');
      startPass(p, id, [pos[0], pos[2]], now);
      return { ok: true };
    }

    // ----- Reading and hints -----
    case 'read': {
      const k = String(payload.note);
      if (!NOTES[k] && !/^card[0-4]$/.test(k)) return fail('bad');
      const fresh = !p.read[k];
      p.read[k] = true;
      return { ok: true, note: k, fresh };
    }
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
export const testing = (p, now) => Boolean(p.old.test) && now < p.old.test.at + DROP_MS;

function startPass(p, by, from, now) {
  const f = p.final, b = placeOfTouch(p.game, f.leg + 1), shut = laneShut(p.game, f.leg, from, now), ms = passMs(from, b);
  f.pass = { a: from, b, t0: now, ms, shut, by }; f.holder = null;
  if (by !== 'npc') delete p.hold[by];
  p.old.at = 'pass';
}
export const passEnd = (q) => { const L = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]); return q.t0 + (q.shut ? q.ms * Math.max(0.2, 1 - HOLD_OFF / L) : q.ms); };

// Which hints can be asked for right now
export function availableHints(p) {
  const st = stageOf(p), d = p.done;
  if (st === 'won') return [];
  if (st === 'final') return ['final'];
  if (st === 'locker') return ['five', 'sock'].filter((k) => !d[k]);
  return HINTS.map((h) => h.id).filter((k) => (k === 'stands' ? !d.stairs : ['door', 'score', 'ball', 'play'].includes(k) && !d[k]));
}

// ----- Joining and leaving -----
export function spawn(room, player) {
  const p = room.puzzle, k = (player.slot ?? room.players.size) % 4;
  if (stageOf(p) === 'locker') { const [x, z] = SPAWN[k]; player.rotationY = 0; return [x, 1.6, z]; } // facing the door, and the hoop over it
  const [x, z] = COURT_SPAWN[k];
  player.rotationY = -Math.PI / 4;
  return [x, 1.6, z];
}
export function onJoin(room, player, now = Date.now()) { room.startedAt ??= now; }
export function onLeave(room, id, player) {
  const p = room.puzzle, f = p.final;
  letGo(p, id, player?.position ?? null);
  delete p.socks[id];
  if (f.phase === 'live' && f.cast.includes(id)) again(p, 'left', id);
}

// Everybody back to their places
function again(p, why, by = null) {
  const f = p.final;
  for (const [k, h] of Object.entries(p.hold)) if (h.k === 'old') delete p.hold[k];
  p.final = { ...f, phase: 'ready', leg: 0, holder: null, star: false, pass: null, clock0: null, pen: 0, loose: false, tries: f.tries + 1, second: Math.min(16000, f.second + (why === 'horn' ? 1000 : 0)) };
  p.old = { ...p.old, at: 'ref', fly: null, pos: [...p.old.pos] };
  tell(p, why, by);
}

// ----- What happens by itself -----
function settle(room, now) {
  const p = room.puzzle, g = p.game, f = p.final;
  let changed = false;
  const finish = (k) => { p.done[k] = true; p.when[k] = now; changed = true; };
  if (p.won) return false;
  // socks
  for (const [id, th] of Object.entries(p.socks)) {
    const r = flightOf(g, th);
    if (r.score && !p.done.sock && now >= th.t0 + r.score.t * 1000) { finish('sock'); p.made[id] = (p.made[id] ?? 0) + 1; }
  }
  if (lockerOpen(p)) for (const [id, h] of Object.entries(p.hold)) if (h.k === 'sock' || h.k === 'shirt') { delete p.hold[id]; changed = true; }
  // balls in the air: through a hoop, into the old one, and to a stop
  for (const b of p.balls) {
    if (!b.fly) continue;
    const r = flightOf(g, b.fly), t = (now - b.fly.t0) / 1000;
    if (r.score && !b.fly.counted && t >= r.score.t) {
      b.fly.counted = true; changed = true; p.baskets++; p.made[b.fly.by] = (p.made[b.fly.by] ?? 0) + 1;
      if (!p.done.score) { const side = r.score.id === 'home' ? 0 : 1, worth = b.fly.worth[side]; p.score[side] = Math.min(99, p.score[side] + worth); p.last = { side, worth, by: b.fly.by, at: now }; }
    }
    const hit = p.old.at === 'roof' && r.hits.find((h) => h[1] === 'old');
    if (hit && t >= hit[0]) { p.old.at = 'fly'; p.old.fly = { p: [...STUCK], v: [...KNOCK], bits: worldBits(p) & ~128, k: 'flat', t0: b.fly.t0 + Math.round(hit[0] * 1000), by: b.fly.by }; changed = true; }
    if (t >= r.time) { changed = true; if (fine(r.rest)) { b.at = r.rest.map((v) => Math.round(v * 1000) / 1000); b.fly = null; } else toRack(b); }
  }
  // the old one
  if (p.old.at === 'fly' && p.old.fly) {
    const r = flightOf(g, p.old.fly), t = (now - p.old.fly.t0) / 1000;
    if (p.done.all && r.score && !p.old.fly.counted && t >= r.score.t) {
      p.old.fly.counted = true; changed = true;
      if (r.score.id === 'home') { const by = p.old.fly.by; p.made[by] = (p.made[by] ?? 0) + 1; p.baskets++; tell(p, 'win', by); finish('win'); p.won = true; room.escapedAt = now; p.score = [g.book.home + 2, g.book.guest]; return true; }
      tell(p, 'own', p.old.fly.by);
    }
    if (t >= r.time) { const at = r.rest.map((v) => Math.round(v * 1000) / 1000); p.old.at = 'floor'; p.old.pos = fine(at) && Math.abs(at[0]) < HALL.x1 - 0.3 ? at : p.done.all ? [9.4, 0.12, 0.6] : [-1.5, 0.12, 4.5]; p.old.fly = null; changed = true; }
  }
  if (!p.seen && p.show.at && now >= p.show.at + SHOW_MS - 400) { p.seen = true; changed = true; }
  // all as it was: the town comes in
  if (!p.done.all && CHECKS.every((k) => p.done[k])) {
    finish('all');
    for (const [id, h] of Object.entries(p.hold)) if (h.k !== 'old') delete p.hold[id];
    p.balls.forEach(toRack);
    p.final = { ...f, phase: 'town', at: now }; p.score = [g.book.home, g.book.guest];
    return true;
  }
  if (f.phase === 'town' && now >= f.at + TOWN_MS) { f.phase = 'ready'; tell(p, 'time'); changed = true; }
  if (f.phase === 'live') changed = play(room, now) || changed;
  return changed;
}

// The four seconds: passes that arrive, the old Percolators passing by themselves, the star, and the horn
function play(room, now) {
  const p = room.puzzle, g = p.game, f = p.final, at = (id) => room.players.get(id)?.position ?? null;
  let changed = false;
  if (f.pass && now >= passEnd(f.pass)) {
    const q = f.pass, to = f.cast[f.leg + 1], pos = to === 'npc' ? null : at(to);
    f.pass = null; changed = true;
    if (!q.shut && (to === 'npc' || (pos && gap(pos, q.b) < 1.9))) {
      f.leg++; f.star = false; f.holder = to; f.at = now;
      if (f.clock0 === null) f.clock0 = now;
      if (to === 'npc') p.old.at = 'npc'; else { if (p.hold[to]) letGo(p, to, pos); p.hold[to] = { k: 'old' }; p.old.at = 'hand'; }
      tell(p, 'caught', to);
    } else { // slapped away, or nobody there: back to whoever threw it
      f.holder = q.by; f.at = now;
      if (q.by === 'npc') p.old.at = 'npc'; else { p.hold[q.by] = { k: 'old' }; p.old.at = 'hand'; }
      if (f.clock0 !== null) f.pen += PENALTY;
      tell(p, q.shut ? 'slap' : 'nobody', q.by);
    }
  }
  if (f.holder === 'npc' && !f.pass && now >= f.at + WAIT_NPC) {
    const to = at(f.cast[f.leg + 1]), a = placeOfTouch(g, f.leg), b = placeOfTouch(g, f.leg + 1);
    if (to && gap(to, b) < 1.5 && !laneShut(g, f.leg, a, now)) { startPass(p, 'npc', a, now); changed = true; }
  }
  if (f.leg === 2 && !f.star && f.holder && f.holder !== 'npc') { const pos = at(f.holder); if (pos && gap(pos, STAR) < 0.85) { f.star = true; tell(p, 'star', f.holder); changed = true; } }
  if (now >= hornAt(f)) {
    const th = p.old.at === 'fly' && p.old.fly, r = th && flightOf(g, th), inAir = r && r.score?.id === 'home' && th.t0 < hornAt(f) && now < th.t0 + r.score.t * 1000 + 50;
    if (!inAir) { again(p, 'horn'); changed = true; }
  }
  return changed;
}

// Test helper: jump to a chapter with everything before it finished
export function skipTo(room, stage, now = Date.now()) {
  const p = room.puzzle, g = p.game, order = ['locker', 'court', 'deck', 'office', 'ball', 'checks', 'final'], at = order.indexOf(stage), past = (k) => at >= order.indexOf(k);
  if (at < 0) return;
  room.startedAt ??= now;
  const set = (k) => { if (!p.done[k]) { p.done[k] = true; p.when[k] = now; } };
  if (past('court')) { set('five'); set('sock'); p.hang = g.shirts.numbers.map((n) => g.shirts.rail.indexOf(n)); p.hold = {}; for (const k of ['door', 'fingers', 'letter', 'card0', 'card1', 'card2', 'card3', 'card4']) p.read[k] = true; }
  if (past('deck')) { set('stairs'); p.levers = g.stands.way; }
  if (past('office')) { set('door'); p.seen = true; p.read.signals = true; }
  if (past('ball') && p.old.at === 'roof') { p.old.at = 'floor'; p.old.pos = [-2.4, 0.12, 3.2]; }
  if (past('checks')) { set('score'); set('ball'); p.old.at = 'ref'; p.old.pos = [...STUCK]; p.score = [g.book.home, g.book.guest]; p.read.klack = true; for (let i = 0; i < 5; i++) p.asked[i] = true; }
  if (past('final')) { set('play'); p.plan = { who: [0, 1, 2, 3, 4].map((s) => g.play.place.indexOf(s)), turn: [0, 1, 2, 3, 4].map((s) => g.play.touch.indexOf(g.play.place.indexOf(s)) + 1) }; set('all'); p.levers = 0; p.balls.forEach(toRack); p.final = { ...p.final, phase: 'ready', at: now }; }
}
export { FREE, legal, DOORS, outMask, panelAt };
