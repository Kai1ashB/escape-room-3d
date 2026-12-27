// Put It Back (map 29): the rules the host runs. Pure logic, no DOM or Three.js, so every puzzle is unit tested (test/put-it-back.test.js). The story
// and the puzzles are in design/maps/29-put-it-back.md; the language is in tongue.js, the shuffling in data.js, the ground plan in vault.js, the
// boulder in boulder.js, the ride in rails.js and all the English in words.js.
//
// State (room.puzzle) is plain JSON, sent to everybody after each change:
//   game     how this game was shuffled (data.js shuffleGame)
//   done     which jobs are finished; when: the time each was
//   read     which carvings somebody has looked at (READS); guess: { [sign]: word }, both by number; ink: pages that are right for good
//   rung     how many of the four rings are right so far
//   racks    where each of the five feather racks is: { t, row, col } or null
//   rock     the boulder (boulder.js); push: { [player]: since when }; tired: { [player]: until when }; set: the wedge in each notch
//   hands    { [player]: 'spoon' | 'bag' | 'w0'.. a wedge | 'j0'.. a jar }
//   things   where the spoon and the bag are: 'none' | 'home' | 'hand' | 'set' | [x, y, z]
//   jars     how much sand is in each
//   asked    how many of the stone face's questions are answered; guest: how many of the guest book's
//   sand     the last handfuls thrown at the bridge: { n, at: [x, z], t }
//   lift     who has just lifted the peaches or put down the spoon: { peaches: time, spoon: time }
//   seats    { [player]: seat }; ride: the carts (rails.js) with { lever, turn, brake, heat, forks, wrong } or null
//   news     the last few things that happened: { n, k, by, ... }
//   jam      per job: nobody can guess again until then
import { WORDS, PAGES, say, same, sameWords } from './tongue.js';
import { shuffleGame, seeded, cell, cellsAt, ROWS, COLS, layRacks, moved, forkFor, FORKS, worth, ringLine } from './data.js';
import { SPOTS, JAR_AT, RING_X, SPAWN, AFTER, GAP, LANDING, placeOf, tileUnder, rest } from './vault.js';
import * as B from './boulder.js';
import * as R from './rails.js';
import { HINTS } from './words.js';
import { INTRO } from './intro.js';

export const info = Object.freeze({
  id: 'put-it-back',
  title: 'Put It Back',
  look: 'returns',
  difficulty: 9,
  minPlayers: 2,
  maxPlayers: 6,
  minutes: 80,
  intro: INTRO.seconds,
  blurb: 'Sorrel Canyon, 1926. A famous adventurer stole a golden spoon from a vault full of traps. You\'re the museum\'s Department of Returns: put it back, set every trap he sprang, and get out again. The traps are rude but harmless. The signs are in a language nobody has ever read, and it\'s a different one every game.',
});
export const HOLD_TARGETS = ['push', 'brake'];

export const JAM_MS = 10000; // after a wrong answer; twice that after the second for the same job, three times from the third on
export const SWAP_MS = 900, SWAP_JAM = 6000, SAND_MS = 1100, SAND_SHOWS = 6000;
export const JOKES = [ // the signs that only want you to go away: where they hang is in world.js
  { v: 'walk', not: true }, { v: 'eat', not: true, o: { n: 'sand' } }, { v: 'push', not: true, o: { n: 'stone' } },
  { v: 'take', not: true, o: { n: 'spoon' } }, { v: 'give', o: { n: 'spoon' } }, { s: { n: 'I' }, v: 'eat', not: true, o: { n: 'you' } },
];
export const PICS = Array.from({ length: 18 }, (_x, i) => `p${i}`);
export const READS = [...PICS, 'rings', 'floor', 'notch0', 'notch1', 'notch2', 'jar0', 'jar1', 'jar2', 'weigh', 'clerk', 'letter', 'guest', ...JOKES.map((_x, i) => `joke${i}`)];

// What a carving says, line by line. The words are WORDS; signOf turns one into the number of its sign.
export function linesOf(p, k) {
  const g = p.game, i = Number(k.replace(/\D/g, ''));
  if (k[0] === 'p') return [g.pics[i], ...(g.pics[i].is ? [{ s: { c: g.pics[i].is } }] : [])];
  if (k === 'rings') return g.rings.map(ringLine);
  if (k === 'floor') return g.gallery.lines;
  if (k.startsWith('notch')) { const { w, side } = g.notches[i]; return [{ s: { a: side } }, { s: g.wedges[w] }]; }
  if (k.startsWith('jar')) return [g.jars.says[i]];
  if (k === 'weigh') return [g.jars.weighs];
  if (k === 'clerk') return p.done.traps && !p.done.clerk ? [question(p)] : [];
  if (k === 'letter') return g.letter.lines;
  if (k === 'guest') return p.done.guest ? [] : [g.letter.asks[p.guest].q];
  if (k.startsWith('joke')) return [JOKES[i]];
  return [];
}
const question = (p) => p.game.questions[Math.min(p.asked, p.game.questions.length - 1)].q;
export const wordsIn = (p, x) => [...say(x, p.game.grammar), ...(x.what ? ['what'] : [])];
export const signOf = (p, word) => p.game.signs[WORDS.indexOf(word)];
export const wordOf = (p, sign) => WORDS[p.game.signs.indexOf(sign)];
// Every sign anybody has seen so far, in this game's own order
export function signsSeen(p) {
  const on = new Set(Object.keys(p.read).flatMap((k) => (k === 'clerk' ? p.game.questions.slice(0, p.asked + 1).map((x) => x.q) : k === 'guest' ? p.game.letter.asks.slice(0, p.guest + 1).map((x) => x.q) : linesOf(p, k)).flatMap((x) => wordsIn(p, x))).map((w) => signOf(p, w)));
  return p.game.order.filter((s) => on.has(s));
}

export function createPuzzle(rand = Math.random) {
  return {
    started: false, game: shuffleGame(rand), when: {},
    done: Object.fromEntries(['front', 'gallery', 'boulder', 'weigh', 'traps', 'clerk', 'gap', 'swap', 'guest', 'ride'].map((k) => [k, false])),
    read: {}, guess: {}, ink: {}, rung: 0, racks: [null, null, null, null, null],
    rock: { base: 0, s0: 0, v: 0, t0: 0 }, push: {}, tired: {}, set: [null, null, null], slipped: 0,
    hands: {}, things: { spoon: 'home', bag: 'none' }, jars: [0, 0, 0], asked: 0, guest: 0, sand: [], thrown: {}, lift: {},
    seats: {}, ride: null, seq: 0, stats: {}, news: [], jam: {}, wrongs: {},
    won: false, slips: {}, hints: {}, hintCount: 0,
  };
}

const fail = (reason, extra) => ({ ok: false, reason, ...extra });
const near = (pos, at, reach = 3.6) => Boolean(pos) && Math.hypot(pos[0] - at[0], pos[2] - at[1]) <= reach;
const slip = (p, what) => { p.slips[what] = (p.slips[what] ?? 0) + 1; };
const whole = (v, n) => (Number.isInteger(v) && v >= 0 && v < n ? v : -1);
const tell = (p, k, by = null, extra) => { p.news = [...p.news.slice(-5), { n: (p.news.at(-1)?.n ?? 0) + 1, k, by, ...extra }]; };
const stat = (p, id, k, n = 1) => { const s = (p.stats[id] ??= {}); s[k] = (s[k] ?? 0) + n; };
const roll = (p) => seeded(p.game.seed + (p.seq += 1) * 7919);

export const handOf = (p, id) => p.hands[id] ?? null;
export const isHeld = (p, what) => Object.values(p.hands).includes(what);
export const loadedCells = (p) => p.racks.flatMap((k, i) => (k ? cellsAt(p.game.gallery.racks[i], k.t, k.row, k.col) : []));
export const armed = (p) => p.racks.every(Boolean); // only a full wall shoots
export const TRAPS = ['gallery', 'boulder', 'weigh'];
export const trapsSet = (p) => TRAPS.filter((k) => p.done[k]).length;
export const stageOf = (p) => (p.won ? 'won' : p.ride ? 'ride' : p.done.guest ? 'carts' : p.done.swap ? 'letter' : p.done.gap ? 'swap' : p.done.clerk ? 'gap' : p.done.traps ? 'clerk' : p.done.front ? 'traps' : p.started ? 'front' : 'waiting');
export const legNow = (p) => R.legOf(p.ride.n, FORKS);
export const forkNow = (p) => p.ride?.forks[p.ride.n] ?? null;

// ---------- Everything that happens by itself ----------
export function settle(room, now) {
  const p = room.puzzle;
  if (!p.started || p.won) return false;
  let hit = false;
  // the boulder: who's still pushing?
  if (!p.done.boulder) {
    for (const id of Object.keys(p.push)) {
      const me = room.players.get(id), worn = now - p.push[id] >= B.PUSH_MS;
      if (me && !worn && B.canPush(p.rock, now, me.position)) continue;
      delete p.push[id]; hit = true;
      if (worn) { p.tired[id] = now + B.REST_MS; tell(p, 'tired', id); }
      p.rock = B.turnTo(p.rock, now, B.speedFor(Object.keys(p.push).length));
    }
    if (p.rock.base === B.TOP - 1 && B.atRest(p.rock, now)) { p.done.boulder = true; p.when.boulder = now; p.push = {}; p.rock = { base: B.TOP, s0: B.TOP, v: 0, t0: now }; tell(p, 'boulder'); hit = true; }
  }
  for (const id of Object.keys(p.tired)) if (now >= p.tired[id]) { delete p.tired[id]; hit = true; }
  if (!p.done.traps && TRAPS.every((k) => p.done[k])) { p.done.traps = true; p.when.traps = now; p.read.clerk = true; tell(p, 'traps'); hit = true; }
  // the peaches and the spoon
  for (const k of ['peaches', 'spoon']) if (p.lift[k] && now - p.lift[k] > SWAP_MS) { p.lift = {}; p.jam.swap = now + SWAP_JAM; slip(p, 'swap'); tell(p, 'clatter', null, { what: k }); hit = true; break; }
  if (p.ride) hit = rolling(room, p, now) || hit;
  else if (p.done.guest) {
    const ids = [...room.players.keys()], taken = Object.values(p.seats);
    if (ids.length && ids.every((id) => p.seats[id] !== undefined) && taken.includes(R.LEVER) && (ids.length < 2 || taken.includes(R.BRAKE))) {
      p.ride = { n: -1, d0: 0, t0: now, v: R.SPEED, lever: 0, turn: null, brake: null, heat: 0, forks: p.game.forks, wrong: 0 }; p.when.out = now; tell(p, 'off'); hit = true;
    }
  }
  return hit;
}
const release = (p, now) => { const r = p.ride; if (!r?.brake) return; r.heat += now - r.brake.t; p.ride = { ...R.paced(r, now, R.SPEED), brake: null }; };
function rolling(room, p, now) {
  let hit = false;
  if (p.ride.brake && p.ride.heat + now - p.ride.brake.t >= R.BRAKE_MS) { const t = p.ride.brake.t + R.BRAKE_MS - p.ride.heat; release(p, Math.min(now, t)); p.ride.heat = R.BRAKE_MS; hit = true; }
  for (let i = 0; i < 12 && !p.won; i++) {
    const r = p.ride, leg = R.legOf(r.n, FORKS), L = R.LEGS[leg], when = (d) => r.t0 + ((d - r.d0) / r.v) * 1000;
    if (leg === 'fork' && r.turn === null && now >= when(R.FORK_AT)) { r.turn = r.lever; hit = true; }
    if (now < when(L)) break;
    const t = when(L); hit = true;
    if (leg === 'home') { p.won = true; p.done.ride = true; p.when.won = now; room.escapedAt = now; tell(p, 'won'); break; }
    const wrong = leg === 'fork' && r.turn !== r.forks[r.n].good, n = wrong ? Math.max(0, r.n - 1) : r.n + 1;
    let forks = r.forks;
    if (wrong) { const q = roll(p); forks = r.forks.map((f, k) => (k === n || k === r.n ? forkFor(q, k) : f)); slip(p, 'fork'); }
    if (leg === 'fork') tell(p, wrong ? 'detour' : 'right', null, { i: r.wrong });
    p.ride = { ...r, n, forks, d0: 0, t0: t, v: R.SPEED, turn: null, brake: null, heat: 0, wrong: r.wrong + (wrong ? 1 : 0) };
    if (R.legOf(n, FORKS) === 'home') { tell(p, 'sun'); p.ride.v = 4.2; }
  }
  return hit;
}

// ---------- Actions ----------
const ANYTIME = ['tick', 'hint', 'read', 'hold-end', 'unseat', 'guess'];
export function act(room, id, action, payload = {}, now = Date.now()) {
  const p = room.puzzle, before = settle(room, now);
  const res = p.won && !ANYTIME.includes(action) ? fail('finished') : !p.started && !ANYTIME.includes(action) ? fail('need-two') : doAct(room, id, action, payload ?? {}, now);
  if (settle(room, now) || before) res.changed = true;
  return res;
}

function doAct(room, id, action, payload, now) {
  const p = room.puzzle, g = p.game, me = room.players.get(id);
  if (!me) return fail('unknown-player');
  const pos = me.position, held = handOf(p, id), here = placeOf(pos[0], pos[2]);
  const finish = (k, extra) => { p.done[k] = true; p.when[k] = now; tell(p, k, id); return { ok: true, job: k, ...extra }; };
  const jammed = (k) => (now < (p.jam[k] ?? 0) ? fail('jammed', { left: Math.ceil((p.jam[k] - now) / 1000), job: k }) : null);
  const wrong = (k, reason, what, extra) => { p.wrongs[k] = (p.wrongs[k] ?? 0) + 1; p.jam[k] = now + JAM_MS * Math.min(3, p.wrongs[k]); slip(p, what); return fail(reason, { changed: true, job: k, ...extra }); };
  if (p.seats[id] !== undefined && !['tick', 'hint', 'read', 'unseat', 'guess', 'stamp', 'seat', 'lever', 'hold-start', 'hold-end', 'bonk'].includes(action)) return fail('sitting');
  switch (action) {
    case 'tick': return fail('tick'); // (settle already ran)

    // ----- The notebook -----
    case 'read': {
      const k = String(payload.k);
      if (!READS.includes(k) || (k === 'clerk' && !p.done.traps)) return fail('bad');
      if (p.read[k]) return { ok: true, k, seen: true };
      p.read[k] = true; stat(p, id, 'read');
      return { ok: true, k, changed: true };
    }
    case 'guess': {
      const s = whole(payload.s, WORDS.length), w = payload.w === null ? null : whole(payload.w, WORDS.length);
      if (s < 0 || w === -1) return fail('bad');
      const inked = (word) => p.ink[Math.floor(word / 3)];
      if ((p.guess[s] !== undefined && inked(p.guess[s])) || (w !== null && inked(w))) return fail('inked');
      if (w === null && p.guess[s] === undefined) return { ok: true };
      for (const k of Object.keys(p.guess)) if (p.guess[k] === w) delete p.guess[k];
      if (w === null) delete p.guess[s]; else p.guess[s] = w;
      stat(p, id, 'wrote');
      return { ok: true, s, w };
    }
    case 'stamp': {
      const i = whole(payload.page, PAGES.length);
      if (i < 0) return fail('bad');
      if (p.ink[i]) return fail('already-done');
      const j = jammed('stamp'); if (j) return j;
      const got = PAGES[i].map((w) => Object.keys(p.guess).find((s) => WORDS[p.guess[s]] === w));
      if (got.some((s) => s === undefined)) return fail('page-short');
      if (!PAGES[i].every((w, n) => Number(got[n]) === signOf(p, w))) return wrong('stamp', 'stamp-wrong', 'stamp', { page: i });
      p.ink[i] = true; stat(p, id, 'stamped'); tell(p, 'ink', id, { page: i });
      return { ok: true, page: i };
    }

    // ----- The front -----
    case 'ring': {
      const i = whole(payload.i, 4);
      if (i < 0 || typeof payload.push !== 'boolean') return fail('bad');
      if (p.done.front) return fail('already-done');
      if (here !== 'camp' || !near(pos, [RING_X[i], 0.2])) return fail('too-far');
      const j = jammed('rings'); if (j) return j;
      const want = g.rings[p.rung];
      if (g.ringAt[i] !== want.n || payload.push !== want.push) { p.rung = 0; return wrong('rings', 'ring-wrong', 'ring', { i }); }
      p.rung += 1;
      return p.rung === 4 ? finish('front', { i }) : { ok: true, i };
    }

    // ----- Things in your hands -----
    case 'take': {
      const k = String(payload.what), i = whole(Number(k.slice(1)), 6);
      if (held) return fail('hands-full');
      if (isHeld(p, k)) return fail('gone');
      let at, reach;
      if (k === 'spoon' || k === 'bag') { const it = p.things[k]; if (it === 'none' || it === 'set') return fail('bad'); at = it === 'home' ? (k === 'spoon' ? SPOTS.spoon : SPOTS.sack) : [it[0], it[2]]; }
      else if (/^w[0-5]$/.test(k)) { if (p.done.boulder || p.set.includes(i)) return fail('bad'); at = SPOTS.crate; reach = 4.1; }
      else if (/^j[0-2]$/.test(k)) { if (p.done.weigh) return fail('already-done'); at = JAR_AT(i); }
      else return fail('bad');
      if (!near(pos, at, reach)) return fail('too-far');
      p.hands[id] = k; if (p.things[k] !== undefined) p.things[k] = 'hand';
      return { ok: true, what: k };
    }
    case 'drop': {
      if (!held) return fail('empty-handed');
      letGo(p, id, pos);
      return { ok: true, what: held };
    }

    // ----- The feather gallery -----
    case 'rack': {
      const i = whole(payload.i, 5);
      if (i < 0) return fail('bad');
      if (p.done.gallery) return fail('already-done');
      if (here !== 'gallery' || !near(pos, SPOTS.loader, 3.6)) return fail('too-far');
      if (payload.to === null) { if (!p.racks[i]) return fail('bad'); p.racks[i] = null; return { ok: true, i, off: true }; }
      const { t, row, col } = payload.to ?? {}, c = whole(t, 4) >= 0 && Number.isInteger(row) && Number.isInteger(col) ? cellsAt(g.gallery.racks[i], t, row, col) : null;
      if (!c) return fail('no-fit');
      const used = new Set(p.racks.flatMap((k, n) => (k && n !== i ? cellsAt(g.gallery.racks[n], k.t, k.row, k.col) : [])));
      if (c.some((x) => used.has(x))) return fail('no-fit');
      p.racks[i] = { t, row, col };
      return { ok: true, i };
    }
    case 'feathers': { // you stepped where the wall is loaded
      const r = whole(payload.row, ROWS), c = whole(payload.col, COLS);
      if (r < 0 || c < 0 || here !== 'gallery' || !armed(p) || !loadedCells(p).includes(cell(r, c))) return fail('safe');
      const t = tileUnder(pos[0], pos[2]);
      if (!t || Math.abs(t.row - r) > 1) return fail('safe');
      stat(p, id, 'feathers'); slip(p, 'feathers'); tell(p, 'feathers', id, { row: r, col: c });
      const back = p.done.gallery && payload.from === 'far';
      return { ok: true, row: r, col: c, to: back ? [23.5, -1.4, -8.5] : [10.6, 0, -8.5] };
    }
    case 'pull': {
      if (p.done.gallery) return fail('already-done');
      if (pos[0] < LANDING || !near(pos, SPOTS.lever)) return fail('too-far');
      if (!armed(p)) return fail('not-loaded');
      const j = jammed('gallery'); if (j) return j;
      const full = new Set(loadedCells(p));
      if (g.gallery.safe.some((c, r) => full.has(cell(r, c)))) return wrong('gallery', 'lever-wrong', 'lever');
      stat(p, id, 'walked');
      return finish('gallery');
    }

    // ----- The boulder -----
    case 'wedge': {
      if (p.done.boulder) return fail('already-done');
      if (held?.[0] !== 'w') return fail('no-wedge');
      const n = p.rock.base;
      if (n >= 3 || !['left', 'right'].includes(payload.side)) return fail('bad');
      if (!B.atRest(p.rock, now)) return fail('not-up');
      if (!near(pos, [B.rockX(n + 1), B.ROCK_Z], 4)) return fail('too-far');
      const w = Number(held[1]), want = g.notches[n];
      delete p.hands[id];
      if (w !== want.w || payload.side !== want.side) { slip(p, 'wedge'); p.slipped += 1; p.push = {}; p.rock = B.turnTo(p.rock, now, B.speedFor(0)); tell(p, 'slipped', id); return fail('wedge-wrong', { changed: true }); }
      p.set[n] = w; p.rock = { base: n + 1, s0: n + 1, v: 0, t0: now }; p.push = {}; tell(p, 'wedged', id, { i: n });
      return { ok: true, i: n };
    }
    case 'hold-start': {
      if (payload.target === 'brake') {
        if (!p.ride) return fail('not-yet');
        if (p.seats[id] !== R.BRAKE) return fail('bad');
        if (p.ride.brake || p.ride.heat >= R.BRAKE_MS - 50) return fail('hot');
        if (legNow(p) !== 'fork' || p.ride.turn !== null) return fail('not-yet');
        p.ride = { ...R.paced(p.ride, now, R.SLOW), brake: { by: id, t: now } };
        return { ok: true, target: 'brake' };
      }
      if (payload.target !== 'push') return fail('bad');
      if (p.done.boulder) return fail('already-done');
      if (p.tired[id] > now) return fail('winded', { left: Math.ceil((p.tired[id] - now) / 1000) });
      if (!B.canPush(p.rock, now, pos)) return fail('too-far');
      if (p.push[id]) return { ok: true, target: 'push' };
      p.push[id] = now; stat(p, id, 'pushes');
      p.rock = B.turnTo(p.rock, now, B.speedFor(Object.keys(p.push).length));
      return { ok: true, target: 'push' };
    }
    case 'hold-end': {
      if (p.ride?.brake?.by === id) { release(p, now); return { ok: true }; }
      if (!p.push[id]) return fail('bad');
      const since = now - p.push[id]; delete p.push[id];
      if (since > 1200) p.tired[id] = now + Math.min(B.REST_MS, since * 0.6); // the longer you pushed, the longer you puff
      p.rock = B.turnTo(p.rock, now, B.speedFor(Object.keys(p.push).length));
      return { ok: true };
    }

    // ----- The counting room -----
    case 'fill': case 'dump': case 'pour': case 'sack': {
      if (p.done.weigh) return fail('already-done');
      if (held?.[0] !== 'j') return fail('no-jar');
      const i = Number(held[1]), to = whole(payload.to, 3);
      if (action === 'pour' && (to < 0 || to === i)) return fail('bad');
      if (action === 'pour' && isHeld(p, `j${to}`)) { const who = Object.keys(p.hands).find((k) => p.hands[k] === `j${to}`), o = room.players.get(who)?.position; if (!o || !near(pos, [o[0], o[2]])) return fail('too-far'); }
      else if (!near(pos, { fill: SPOTS.spout, dump: SPOTS.drain, pour: JAR_AT(Math.max(0, to)), sack: SPOTS.sack }[action])) return fail('too-far');
      if (action === 'sack') {
        const j = jammed('weigh'); if (j) return j;
        if (!p.jars[i]) return fail('jar-empty');
        const got = p.jars[i]; p.jars[i] = 0;
        if (got !== g.jars.goal) return wrong('weigh', got > g.jars.goal ? 'sack-heavy' : 'sack-light', 'sack');
        p.things.bag = 'home'; for (const k of Object.keys(p.hands)) if (p.hands[k][0] === 'j') delete p.hands[k];
        return finish('weigh');
      }
      const next = moved(p.jars, g.jars.caps, action === 'pour' ? ['pour', i, to] : [action, i]);
      if (next.join() === p.jars.join()) return fail(action === 'fill' ? 'jar-full' : action === 'dump' || !p.jars[i] ? 'jar-empty' : 'jar-full');
      p.jars = next; stat(p, id, 'poured');
      return { ok: true, i, to };
    }

    // ----- The stone face and the guest book -----
    case 'answer': {
      const list = Array.isArray(payload.signs) && payload.signs.length <= 8 ? payload.signs.map((s) => whole(s, WORDS.length)) : [], at = payload.at;
      if (!list.length || list.includes(-1) || !['clerk', 'guest'].includes(at)) return fail('bad');
      if (at === 'clerk' ? !p.done.traps : !p.done.swap) return fail('not-yet');
      if (p.done[at]) return fail('already-done');
      if (!near(pos, at === 'clerk' ? SPOTS.slate : SPOTS.book2)) return fail('too-far');
      const j = jammed(at); if (j) return j;
      const words = list.map((s) => wordOf(p, s)), q = at === 'clerk' ? g.questions[p.asked] : g.letter.asks[p.guest], ok = q.a.map((x) => say(x, g.grammar));
      if (!ok.some((a) => same(a, words))) return wrong(at, ok.some((a) => sameWords(a, words)) ? 'grammar' : 'answer-wrong', at);
      stat(p, id, 'answered');
      if (at === 'clerk') { p.asked += 1; if (p.asked >= g.questions.length) return finish('clerk'); tell(p, 'nod', id, { left: g.questions.length - p.asked }); } else { p.guest += 1; if (p.guest >= g.letter.asks.length) return finish('guest'); tell(p, 'page', id); }
      return { ok: true, at };
    }

    // ----- The gap -----
    case 'sand': {
      if (p.done.gap) return fail('already-done');
      if (!near(pos, SPOTS.bowlNear, 2.6) && !near(pos, SPOTS.bowlFar, 2.6)) return fail('too-far');
      const [x, z] = Array.isArray(payload.at) ? payload.at : [];
      if (!Number.isFinite(x) || !Number.isFinite(z) || Math.abs(x) > 6 || z > GAP.edge || z < GAP.far) return fail('bad');
      if (now - (p.thrown[id] ?? 0) < SAND_MS) return fail('handful');
      p.thrown[id] = now; p.sand = [...p.sand.filter((s) => now - s.t < SAND_SHOWS).slice(-9), { n: (p.sand.at(-1)?.n ?? 0) + 1, at: [+x.toFixed(2), +z.toFixed(2)], t: now }];
      stat(p, id, 'sand');
      return { ok: true };
    }
    case 'fell': { stat(p, id, 'falls'); slip(p, 'fell'); return { ok: true, n: p.slips.fell }; }
    case 'rope': {
      if (p.done.gap) return fail('already-done');
      if (!p.done.clerk) return fail('not-yet');
      if (pos[2] > GAP.far || !near(pos, SPOTS.rope)) return fail('too-far');
      return finish('gap');
    }

    // ----- Putting it back -----
    case 'hang': {
      if (held !== 'bag') return fail(held ? 'not-here' : 'no-bag');
      if (!near(pos, SPOTS.hook)) return fail('too-far');
      delete p.hands[id]; p.things.bag = 'set'; tell(p, 'hung', id);
      return { ok: true };
    }
    case 'swap': {
      const k = held === 'spoon' ? 'spoon' : 'peaches';
      if (p.done.swap) return fail('already-done');
      if (held && held !== 'spoon') return fail('hands-full');
      if (here !== 'treasury' || !near(pos, SPOTS.pedestal)) return fail('too-far');
      if (p.things.bag !== 'set') return fail('no-weight');
      if (p.things.spoon !== 'hand') return fail('no-spoon');
      const j = jammed('swap'); if (j) return j;
      if (p.lift[k]) return fail('already-done');
      const other = k === 'spoon' ? 'peaches' : 'spoon';
      if (p.lift[other]) { p.lift = {}; for (const q of Object.keys(p.hands)) if (p.hands[q] === 'spoon') delete p.hands[q]; p.things.spoon = 'set'; return finish('swap', { k }); }
      p.lift[k] = now;
      return { ok: true, k };
    }

    // ----- The ride -----
    case 'seat': {
      const i = whole(payload.i, R.SEATS);
      if (i < 0) return fail('bad');
      if (!p.done.guest) return fail('not-yet');
      if (held) return fail('hands-full');
      if (p.seats[id] === undefined && here !== 'platform') return fail('too-far');
      if (Object.entries(p.seats).some(([k, s]) => s === i && k !== id)) return fail('taken');
      if (p.ride?.brake?.by === id) release(p, now);
      p.seats[id] = i;
      return { ok: true, i };
    }
    case 'unseat': {
      if (p.seats[id] === undefined) return fail('bad');
      if (p.ride && !p.won) return fail('rolling');
      const i = p.seats[id]; delete p.seats[id];
      if (p.won) return { ok: true, to: [-8.6 + R.seatOffset(i).back, 0, i % 2 ? 7 : 10.3] };
      return { ok: true, to: [-R.seatOffset(i).back + (i % 2 ? 0.5 : -0.5), 0, -76] };
    }
    case 'lever': {
      if (!p.ride) return fail('not-yet');
      if (p.seats[id] !== R.LEVER) return fail('bad');
      const to = whole(payload.to, 2);
      if (to < 0) return fail('bad');
      if (p.ride.turn !== null) return fail('too-late');
      if (p.ride.lever === to) return { ok: true, to };
      p.ride = { ...p.ride, lever: to }; stat(p, id, 'lever');
      return { ok: true, to };
    }
    case 'bonk': { if (!p.ride) return fail('bad'); stat(p, id, payload.ducked ? 'ducked' : 'bonks'); if (!payload.ducked) slip(p, 'bonk'); return { ok: true, ducked: Boolean(payload.ducked) }; }

    case 'hint': {
      const k = String(payload.puzzle);
      if (!availableHints(p).includes(k) || (p.hints[k] ?? 0) >= 3) return fail('no-hint');
      p.hints[k] = (p.hints[k] ?? 0) + 1; p.hintCount += 1;
      if (k === 'signs' && p.hints[k] === 3) p.tip = tipFor(p);
      return { ok: true, puzzle: k, level: p.hints[k] };
    }
    default: return fail('unknown-action');
  }
}

function letGo(p, id, pos) {
  const k = p.hands[id];
  delete p.hands[id];
  if (p.things[k] !== undefined) p.things[k] = lay(pos[0], pos[2]).map((v) => +v.toFixed(2));
}
// Never where the boulder rolls, nor on the pedestal (you'd aim at that, and not at the thing)
export function lay(x, z) {
  const side = z - B.ROCK_Z, [px, pz] = SPOTS.pedestal;
  if (x < -12 && x > -30 && Math.abs(side) < 1.9) z = B.ROCK_Z + (side < 0 ? -2.2 : 2.2);
  if (Math.abs(x - px) < 0.9 && Math.abs(z - pz) < 0.9) z = pz + 1.2;
  return rest(x, z);
}

// ---------- Hints ----------
// The third hint about the signs gives three words away: the first page that isn't in ink yet
function tipFor(p) { const i = PAGES.findIndex((_x, n) => !p.ink[n]); return i < 0 ? null : { page: i, signs: PAGES[i].map((w) => signOf(p, w)) }; }
// The third hint of a puzzle, in words that fit this game
export function lastHint(p, k) {
  const g = p.game, eng = (x) => [x.not && 'don\'t', x.v, x.o?.c, x.o?.a, x.o?.n].filter(Boolean).join(' ');
  switch (k) {
    case 'signs': return p.tip ? `Miss Thripp found these three on a tax bill: ${PAGES[p.tip.page].join(', ')}. They're drawn below.` : null;
    case 'rings': return `${g.rings.map((x) => `${x.push ? 'push' : 'pull'} the ${x.n}`).join(', then ')}.`;
    case 'floor': return `The lines say: ${g.gallery.lines.map(eng).join('; ')}. Safe tiles, counted from the left, nearest row first: ${g.gallery.safe.map((c) => c + 1).join(', ')}.`;
    case 'boulder': return `The wedges: ${g.notches.map((x) => `${g.wedges[x.w].a} ${g.wedges[x.w].n} on the ${x.side}`).join(', then ')}.`;
    case 'weigh': return `The jars hold ${g.jars.caps.join(', ')}. The bag needs exactly ${g.jars.goal}.`;
    case 'clerk': return `Say this, in his word order: ${plain(g.questions[Math.min(p.asked, 3)].a[0])}.`;
    case 'gap': return `From this side, row by row, the bridge goes over these squares (counted from the left): ${Array.from({ length: 8 }, (_x, r) => { const c = g.bridge.filter((b) => b[0] === r).map((b) => b[1] + 1); return c.length > 1 ? `${c[0]} to ${c.at(-1)}` : c[0]; }).join(', ')}.`;
    case 'swap': return 'Both of you press E within one second of each other: the empty-handed one lifts the peaches, the one with the crate puts the spoon down.';
    case 'letter': return `The letter says: ${g.letter.lines.map(plain).join('. ')}. The book wants: ${plain(g.letter.asks[Math.min(p.guest, 1)].a[0])}.`;
    default: { const f = forkNow(p); return f ? `This fork: ${f.good ? 'right' : 'left'}.` : 'Everybody sits down. One at the lever in front, one at the brake in the back.'; }
  }
}
const plain = (x) => { const t = (y) => (y ? [y.c, y.a, y.n].filter(Boolean).join(' ') : ''); return [t(x.s), x.not && 'not', x.v, t(x.o)].filter(Boolean).join(' '); };
export { plain };
export function availableHints(p) {
  if (p.won) return [];
  const d = p.done, open = {};
  if (PAGES.some((_x, i) => !p.ink[i])) open.signs = true;
  if (!d.front) open.rings = true;
  else if (!d.traps) { open.floor = !d.gallery; open.boulder = !d.boulder; open.weigh = !d.weigh; } else if (!d.clerk) open.clerk = true; else if (!d.gap) open.gap = true; else if (!d.swap) open.swap = true; else if (!d.guest) open.letter = true; else open.ride = true;
  return Object.keys(HINTS).filter((k) => open[k]);
}

// ---------- Coming and going ----------
const freeSeat = (p) => [R.LEVER, R.BRAKE, 1, 2, 3, 4].find((i) => !Object.values(p.seats).includes(i));
export function spawn(room, player) {
  const p = room.puzzle, k = (player.slot ?? room.players.size) % SPAWN.length, st = stageOf(p);
  player.rotationY = 0;
  if (st === 'ride') return [0, 1.6, -76];
  const [x, z] = ['letter', 'carts'].includes(st) ? [AFTER[k][0], -58 + (k % 3) * 0.6] : ['gap', 'swap'].includes(st) ? AFTER[k] : SPAWN[k];
  return [x, 1.6, z];
}
export function onJoin(room, player, now = Date.now()) {
  const p = room.puzzle;
  if (p.ride && !p.won) { const i = freeSeat(p); if (i !== undefined) p.seats[player.id] = i; }
  if (p.started || room.players.size < info.minPlayers) return;
  p.started = true; room.startedAt = now;
}
export function onLeave(room, id) {
  const p = room.puzzle, now = Date.now(), k = handOf(p, id), pos = room.players.get(id)?.position ?? (p.done.front ? [0, 0, -22] : [-1.5, 0, 12]);
  if (k) letGo(p, id, pos);
  if (p.push[id]) { delete p.push[id]; p.rock = B.turnTo(p.rock, now, B.speedFor(Object.keys(p.push).length)); }
  if (p.ride?.brake?.by === id) release(p, now);
  const was = p.seats[id]; delete p.seats[id]; delete p.tired[id]; delete p.thrown[id];
  if (p.ride && was === R.LEVER) { const next = Object.entries(p.seats).sort((a, b) => (a[1] === R.BRAKE) - (b[1] === R.BRAKE))[0]; if (next) p.seats[next[0]] = R.LEVER; } // somebody has to steer
}

// ---------- For testing: straight to a later part ----------
export function skipTo(room, stage, now = Date.now()) {
  const p = room.puzzle, g = p.game, order = ['front', 'traps', 'set', 'clerk', 'gap', 'swap', 'letter', 'carts', 'ride', 'home', 'end'], n = order.indexOf(stage);
  if (n < 0) return;
  if (!p.started) { p.started = true; room.startedAt = now; }
  const did = (...ks) => { for (const k of ks) { p.done[k] = true; p.when[k] ??= now; } };
  if (n >= 1) { did('front'); p.rung = 4; }
  if (n >= 2) { // two of the three traps, and the boulder one push from the top
    did('gallery', 'weigh'); p.racks = layRacks(g.gallery.racks, g.gallery.safe); p.jars = [0, 0, 0]; p.things.bag = 'home';
    p.set = g.notches.map((x) => x.w); p.rock = { base: 3, s0: 3, v: 0, t0: now }; p.hands = Object.fromEntries(Object.entries(p.hands).filter(([, k]) => !/^[wj]/.test(k)));
  }
  if (n >= 3) { did('boulder', 'traps'); p.rock = { base: B.TOP, s0: B.TOP, v: 0, t0: now }; p.push = {}; p.read.clerk = true; }
  if (n >= 4) { did('clerk'); p.asked = g.questions.length; }
  if (n >= 5) did('gap');
  if (n >= 6) { did('swap'); p.things = { spoon: 'set', bag: 'set' }; p.hands = {}; }
  if (n >= 7) { did('guest'); p.guest = 2; }
  if (n >= 8) {
    const ids = [...room.players.keys()]; p.seats = {}; ids.forEach((id, i) => { p.seats[id] = [R.LEVER, R.BRAKE, 1, 2, 3, 4][i]; });
    p.ride = { n: n >= 9 ? FORKS : 0, d0: 0, t0: now, v: n >= 9 ? 4.2 : R.SPEED, lever: 0, turn: null, brake: null, heat: 0, forks: g.forks, wrong: 0 };
  }
  if (n >= 10) { p.won = true; p.when.won = now; did('ride'); room.escapedAt = now; p.ride = { ...p.ride, d0: R.LEGS.home, v: 0 }; }
}
export { worth };
