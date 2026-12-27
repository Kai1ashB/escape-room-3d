// Worst in Show (map 21): the rules the host runs. Pure logic, no DOM or Three.js, so every puzzle is
// unit tested (test/worst-in-show.test.js). The story and puzzles are in design/maps/21-worst-in-show.md;
// the places, the shuffling and the words are in data.js.
//
// State (room.puzzle) is plain JSON, sent to everyone after each change:
//   game    how this game was shuffled (data.js shuffleGame)
//   done    which jobs are finished
//   zip     the three number wheels on the zipper
//   mitts, next, dip, turns   the skein: the color on each mitt, which comes off next, which one is dipped, turns wound
//   drum, loads, sizes        the wash: what's in the machine, what went through at each heat, the sizes now
//   clips, tests, lamp, fixed the bulbs: where the two clips are, tests since the fuse rested, the last answer, bulbs swapped
//   heave, stockings          the presents: who is lifting what, and which one hangs in each stocking
//   grid    the front, stitch by stitch (0 empty, 1 knitted, 2 marked as empty)
//   jots    the counts people wrote on the Clacker's edge, 9 rows then 9 columns
//   look    the five choices on the sweater · seen: which old entries somebody has looked at
//   show    { call, from, posed, says } while the team is on the runway
//   hands   what each player carries: { parcel } or { bulb }
//   jam     per job: nobody can guess again until then
import {
  shuffleGame, SPAWN, ZIP, oddMittens, SKEIN, mittHook, DRUM, DRUM_HOLDS, HEATS, sleeveAt, washAnswers, BULBS, FUSE, SPARES, TESTS, FUSE_MS, bulbAt, live,
  THINGS, parcelAt, stockingAt, LIFT_MS, runSwaps, N, knitted, cellsOf, CLACKER, TRIMS, SWEATER, CURTAIN, RUNWAY, CALLS, CALL_MS, TOGETHER_MS, PAUSE_MS, onMark, NOTES, HINTS, COLLAR, portraitAt,
} from './data.js';
import { INTRO } from './intro.js';

export const info = Object.freeze({
  id: 'worst-in-show',
  title: 'Worst in Show',
  look: 'sweater',
  difficulty: 7.5,
  minPlayers: 3,
  maxPlayers: 7,
  minutes: 60,
  intro: INTRO.seconds,
  blurb: 'December 1976, in a hall the whole town knitted, walls and all, in the shape of a sweater. It\'s the night of the Ugly Sweater Contest. Aunt Bev has come second nineteen times, she\'s in bed with a cold, and you\'re her team. Pair the mittens, wind the wool, shrink the sleeves, sort out the Great Swap, find out what the judges can\'t resist, and walk the runway in one sweater with a neck hole each. Meanwhile, somebody\'s snowplow has hold of a loose thread.',
});

export const HOLD_TARGETS = [];
export const JAM_MS = 10000; // after a wrong answer; twice that after the second for the same job, three times from the third on
export const JOB_IDS = ['mittens', 'skein', 'wash', 'bulbs', 'swap', 'front', 'taste', 'show'];
const FOUR = ['skein', 'wash', 'bulbs', 'swap'];

export function createPuzzle(rand = Math.random) {
  const game = shuffleGame(rand);
  return {
    started: false, game,
    done: Object.fromEntries(JOB_IDS.map((k) => [k, false])),
    zip: [0, 0, 0],
    mitts: [0, 1, 2, 3], next: null, dip: null, turns: 0,
    drum: [], loads: [null, null, null], sizes: game.wash.map((s) => s.size),
    clips: [null, null], tests: 0, rest: 0, lamp: null, fixed: [],
    heave: {}, stockings: Array(6).fill(null),
    grid: Array(N * N).fill(0), jots: Array(N * 2).fill(''),
    look: [0, 0, 0, 0, 0], seen: [],
    show: null,
    hands: {}, jam: {}, wrongs: {}, read: {}, pats: 0,
    won: false, slips: {}, hints: {}, hintCount: 0,
  };
}

const fail = (reason, extra) => ({ ok: false, reason, ...extra });
const near = (pos, at, reach = 3.6) => Boolean(pos) && Math.hypot(pos[0] - at[0], pos[2] - at[2]) <= reach;
const slip = (p, what) => { p.slips[what] = (p.slips[what] ?? 0) + 1; };
const whole = (v, n) => (Number.isInteger(v) && v >= 0 && v < n ? v : -1);

export const hallOpen = (p) => p.done.mittens;
export const jobsDone = (p) => FOUR.filter((k) => p.done[k]).length;
export const clackerOn = (p) => jobsDone(p) === 4;
export const collarOpen = (p) => p.done.front;
export const stageOf = (p) => (p.won ? 'won' : !hallOpen(p) ? 'cloakroom' : !clackerOn(p) ? 'jobs' : !p.done.front ? 'front' : !p.done.taste ? 'taste' : 'show');
export const parcelFree = (p, i) => !p.stockings.includes(i) && !Object.values(p.hands).some((h) => h.parcel === i);
export const sparesLeft = (p) => 2 - p.fixed.length - Object.values(p.hands).filter((h) => h.bulb).length;
// Somebody can always go home: with fewer than three left, two can lift what takes three
export const liftersFor = (room, thing) => Math.min(THINGS[thing].weight, Math.max(1, room.players.size));

// ----- Joining and leaving -----
export function spawn(room, player) {
  const i = player.slot ?? room.players.size;
  player.rotationY = Math.PI; // looking at the wall of mittens
  return [SPAWN[0] + (i % 4) * 1.5, 1.6, SPAWN[2] - Math.floor((i % 8) / 4) * 1.4];
}
export function onJoin(room, player, now = Date.now()) {
  if (!room.puzzle.started && room.players.size >= info.minPlayers) { room.puzzle.started = true; room.startedAt = now; }
}
export function onLeave(room, id, _player, now = Date.now()) { // what they carried goes back by itself
  const p = room.puzzle;
  delete p.hands[id];
  for (const k of Object.keys(p.heave)) delete p.heave[k][id];
  if (p.show) { delete p.show.posed[id]; settlePose(room, now); }
}

// ----- The runway -----
const calling = (p, now) => Boolean(p.show) && now >= p.show.from;
function settlePose(room, now) { // has everybody struck it?
  const p = room.puzzle, s = p.show, ids = [...room.players.keys()];
  if (!s || !ids.length || !ids.every((id) => s.posed[id] !== undefined)) return false;
  s.call++; s.posed = {}; s.from = now + PAUSE_MS; s.says = 'good';
  if (s.call >= CALLS) { p.done.show = true; p.won = true; p.show = null; p.hands = {}; room.escapedAt = now; }
  return true;
}
function spoil(p, now, why) {
  const s = p.show; s.posed = {}; s.from = now + PAUSE_MS; s.says = why; s.tries = (s.tries ?? 0) + 1;
  slip(p, why === 'slow' ? 'poses that never came together' : 'wrong poses');
  // (Pip's answer is always the one before his, so only a judge who isn't followed or copying changes his mind)
  const c = p.game.calls[s.call], free = ['wave', 'dance', 'cheer', 'laugh', 'love', 'shrug', 'thumbs', 'sleep'].filter((k) => k !== c.pose && k !== p.game.calls[s.call - 1]?.pose);
  if (c.j !== 2) { c.pose = free[(s.tries * 3 + s.call) % free.length]; const n = p.game.calls[s.call + 1]; if (n?.j === 2) n.pose = c.pose; }
}
function settleShow(room, now) { // nobody has all day: too slow, or too far apart
  const p = room.puzzle, s = p.show;
  if (!calling(p, now)) return false;
  const first = Math.min(...Object.values(s.posed));
  if (now - s.from > CALL_MS || now - first > TOGETHER_MS) { spoil(p, now, 'slow'); return true; }
  return false;
}
// Emotes (keys 1 to 8) are how you pose. True if it changed the room.
export function onEmote(room, id, emote, now = Date.now()) {
  const p = room.puzzle, me = room.players.get(id);
  if (!me || !p.show) return false;
  if (settleShow(room, now)) return true;
  if (!calling(p, now) || !onMark(me.position, p.show.call)) return false;
  if (emote !== p.game.calls[p.show.call].pose) { spoil(p, now, 'wrong'); return true; }
  if (p.show.posed[id] === undefined) p.show.posed[id] = now;
  settlePose(room, now);
  return true;
}

// ---------- Actions ----------
export function act(room, id, action, payload = {}, now = Date.now()) {
  const p = room.puzzle, settled = settleShow(room, now);
  const res = p.won && !['hint', 'pat', 'read'].includes(action) ? fail('finished') : doAct(room, id, action, payload ?? {}, now);
  if (settled) res.changed = true;
  return res;
}

function doAct(room, id, action, payload, now) {
  const p = room.puzzle, g = p.game, me = room.players.get(id);
  if (!me) return fail('unknown-player');
  if (!p.started && !['read', 'pat', 'tick'].includes(action)) return fail('need-three');
  const pos = me.position, hand = p.hands[id];
  const finish = (k, extra) => { p.done[k] = true; return { ok: true, job: k, ...extra }; };
  const jammed = (k) => (now < (p.jam[k] ?? 0) ? fail('jammed', { left: Math.ceil((p.jam[k] - now) / 1000) }) : null);
  const wrong = (k, reason, what) => { p.wrongs[k] = (p.wrongs[k] ?? 0) + 1; p.jam[k] = now + JAM_MS * Math.min(3, p.wrongs[k]); slip(p, what); return fail(reason, { changed: true }); };
  const job = (k) => (p.done[k] ? fail('already-done') : hallOpen(p) ? null : fail('not-yet'));
  const nextStrand = () => { let n = Math.floor(Math.random() * 4); if (n === p.next && Math.random() < 0.7) n = (n + 1) % 4; p.next = n; };
  const slipMitts = () => { const was = p.mitts.join(); while (p.mitts.join() === was) p.mitts = p.mitts.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((v) => v[1]); };
  switch (action) {
    case 'tick': return fail('tick'); // (settleShow already ran)
    case 'put-back': if (!hand) return fail('empty-handed'); delete p.hands[id]; return { ok: true };

    // ----- The odd mittens -----
    case 'zip': {
      const i = whole(payload.wheel, 3), d = payload.dir === -1 ? -1 : 1;
      if (i < 0) return fail('bad');
      if (p.done.mittens) return fail('already-done');
      if (!near(pos, ZIP)) return fail('too-far');
      p.zip[i] = (p.zip[i] + d + 10) % 10;
      return { ok: true };
    }
    case 'unzip': {
      if (p.done.mittens) return fail('already-done');
      if (!near(pos, ZIP)) return fail('too-far');
      if (jammed('mittens')) return jammed('mittens');
      return oddMittens(g.mittens).every((m, i) => g.mittens[m].n === p.zip[i]) ? finish('mittens') : wrong('mittens', 'zip-wrong', 'tugs at a stuck zipper');
    }

    // ----- The skein -----
    case 'dip': {
      const i = whole(payload.mitt, 4);
      if (i < 0) return fail('bad');
      if (job('skein')) return job('skein');
      if (!near(pos, mittHook(i))) return fail('too-far');
      if (p.next === null) return fail('crank-first');
      if (now < (p.jam.skein ?? 0)) return jammed('skein');
      if (i !== p.next) { p.turns = Math.max(0, p.turns - SKEIN.drop); p.dip = null; p.jam.skein = now + 3000; slipMitts(); nextStrand(); slip(p, 'tangles'); return fail('tangle', { changed: true }); }
      p.dip = { mitt: i, by: id, at: now };
      return { ok: true };
    }
    case 'crank': {
      if (job('skein')) return job('skein');
      if (!near(pos, SKEIN.crank)) return fail('too-far');
      if (now < (p.jam.skein ?? 0)) return jammed('skein');
      if (p.next === null) { slipMitts(); nextStrand(); return { ok: true, begun: true }; }
      // (the winder can't dip for themselves, unless there's nobody else left)
      const wait = room.players.size >= 3 ? SKEIN.window : 30000, dipped = p.dip && now - p.dip.at <= wait && (p.dip.by !== id || room.players.size < 2);
      if (!dipped) { p.turns = Math.max(0, p.turns - SKEIN.drop); p.dip = null; p.jam.skein = now + 3000; slipMitts(); nextStrand(); slip(p, 'tangles'); return fail('tangle', { changed: true }); }
      p.dip = null; p.turns++;
      if (p.turns >= SKEIN.turns) { p.next = null; return finish('skein'); }
      nextStrand(); if (p.turns % 5 === 0) { slipMitts(); return { ok: true, slipped: true }; }
      return { ok: true };
    }

    // ----- The hot wash -----
    case 'load': {
      const i = whole(payload.sleeve, 4);
      if (i < 0) return fail('bad');
      if (job('wash')) return job('wash');
      if (!near(pos, p.drum.includes(i) ? DRUM : sleeveAt(i), 3.4)) return fail('too-far');
      if (p.drum.includes(i)) { p.drum = p.drum.filter((v) => v !== i); return { ok: true, off: true }; }
      if (p.loads.every((l) => l)) return fail('tank-empty');
      if (p.drum.length >= DRUM_HOLDS) return fail('drum-full');
      p.drum.push(i);
      return { ok: true };
    }
    case 'wash': {
      const h = whole(payload.heat, 3);
      if (h < 0) return fail('bad');
      if (job('wash')) return job('wash');
      if (!near(pos, DRUM, 3.6)) return fail('too-far');
      if (p.loads[h]) return fail('heat-used');
      if (!p.drum.length) return fail('drum-empty');
      if (jammed('wash')) return jammed('wash');
      p.loads[h] = [...p.drum]; for (const i of p.drum) p.sizes[i] -= HEATS[h] * (g.wash[i].angora ? 2 : 1);
      p.drum = []; p.jam.wash = now + 3000; // it takes a moment
      if (p.sizes.every((v, i) => v === g.wash[i].want)) return finish('wash');
      return { ok: true, spin: true, tank: p.loads.every((l) => l) };
    }
    case 'plug': { // everything stretches back
      if (job('wash')) return job('wash');
      if (!near(pos, DRUM, 3.6)) return fail('too-far');
      if (!p.loads.some((l) => l)) return fail('tank-full');
      if (jammed('wash')) return jammed('wash');
      p.wrongs.wash = (p.wrongs.wash ?? 0) + 1; p.jam.wash = now + 5000 * Math.min(4, p.wrongs.wash); slip(p, 'tanks of hot water let out');
      p.loads = [null, null, null]; p.drum = []; p.sizes = g.wash.map((s) => s.size);
      return { ok: true };
    }

    // ----- The bulbs -----
    case 'clip': {
      const i = whole(payload.bulb, BULBS), c = payload.clip === 1 ? 1 : 0;
      if (i < 0) return fail('bad');
      if (job('bulbs')) return job('bulbs');
      if (!near(pos, bulbAt(i))) return fail('too-far');
      p.clips[c] = i; p.lamp = null;
      return { ok: true };
    }
    case 'test': {
      if (job('bulbs')) return job('bulbs');
      if (!near(pos, FUSE)) return fail('too-far');
      if (p.clips.includes(null)) return fail('two-clips');
      if (now < p.rest) return fail('jammed', { left: Math.ceil((p.rest - now) / 1000) });
      if (p.tests >= TESTS) p.tests = 0;
      p.tests++; if (p.tests >= TESTS) p.rest = now + FUSE_MS;
      p.lamp = live(g.dead.filter((d) => !p.fixed.includes(d)), ...p.clips);
      return { ok: true, lamp: p.lamp, blown: p.tests >= TESTS };
    }
    case 'take-bulb': {
      if (job('bulbs')) return job('bulbs');
      if (hand) return fail('hands-full');
      if (!near(pos, SPARES)) return fail('too-far');
      if (sparesLeft(p) < 1) return fail('no-bulbs');
      p.hands[id] = { bulb: true };
      return { ok: true };
    }
    case 'swap-bulb': {
      const i = whole(payload.bulb, BULBS);
      if (i < 0) return fail('bad');
      if (job('bulbs')) return job('bulbs');
      if (!hand?.bulb) return fail('need-bulb');
      if (!near(pos, bulbAt(i))) return fail('too-far');
      if (jammed('bulbs')) return jammed('bulbs');
      if (!g.dead.includes(i) || p.fixed.includes(i)) return wrong('bulbs', 'good-bulb', 'good bulbs unscrewed');
      delete p.hands[id]; p.fixed.push(i); p.lamp = null;
      return p.fixed.length === g.dead.length ? finish('bulbs') : { ok: true, fixed: i };
    }

    // ----- The Great Swap -----
    case 'shake': {
      const i = whole(payload.parcel, 6);
      if (i < 0) return fail('bad');
      if (!hallOpen(p)) return fail('not-yet');
      const s = p.stockings.indexOf(i);
      if (hand?.parcel !== i && !(s < 0 ? parcelFree(p, i) && near(pos, parcelAt(i)) : near(pos, stockingAt(s)))) return fail('too-far');
      return { ok: true, thing: g.swap.wraps[i] };
    }
    case 'lift': {
      const i = whole(payload.parcel, 6);
      if (i < 0) return fail('bad');
      if (job('swap')) return job('swap');
      if (hand) return fail('hands-full');
      const s = p.stockings.indexOf(i);
      if (s < 0 && !parcelFree(p, i)) return fail('someone-else');
      if (!near(pos, s < 0 ? parcelAt(i) : stockingAt(s))) return fail('too-far');
      const need = liftersFor(room, g.swap.wraps[i]), h = p.heave[i] ??= {};
      for (const k of Object.keys(h)) if (now - h[k] > LIFT_MS || !room.players.has(k) || p.hands[k]) delete h[k];
      h[id] = now;
      const n = Object.keys(h).length;
      if (n < need) return { ok: true, more: need - n };
      delete p.heave[i];
      if (s >= 0) p.stockings[s] = null;
      p.hands[id] = { parcel: i };
      return { ok: true, up: true, need };
    }
    case 'hang': {
      const i = whole(payload.stocking, 6);
      if (i < 0) return fail('bad');
      if (job('swap')) return job('swap');
      if (hand?.parcel === undefined) return fail('need-parcel');
      if (!near(pos, stockingAt(i))) return fail('too-far');
      if (p.stockings[i] !== null) return fail('stocking-full');
      if (jammed('swap')) return jammed('swap');
      p.stockings[i] = hand.parcel; delete p.hands[id];
      if (p.stockings.includes(null)) return { ok: true };
      const has = runSwaps(g.swap.brought, g.swap.swaps);
      return p.stockings.every((q, who) => g.swap.wraps[q] === has[who]) ? finish('swap') : wrong('swap', 'swap-wrong', 'presents in the wrong stockings');
    }

    // ----- The Clacker -----
    case 'stitch': {
      const c = whole(payload.cell, N * N), v = whole(payload.v, 3);
      if (c < 0 || v < 0) return fail('bad');
      if (p.done.front) return fail('already-done');
      if (!clackerOn(p)) return fail('not-yet');
      if (!near(pos, CLACKER, 4.2)) return fail('too-far');
      p.grid[c] = v;
      return { ok: true };
    }
    case 'jot': { // write down a count somebody shouted
      const i = whole(payload.line, N * 2), text = String(payload.text ?? '').replace(/[^0-9 ]/g, '').replace(/ +/g, ' ').slice(0, 9);
      if (i < 0) return fail('bad');
      if (p.done.front) return fail('already-done');
      if (!hallOpen(p)) return fail('not-yet');
      if (!near(pos, CLACKER, 4.2)) return fail('too-far');
      p.jots[i] = text;
      return { ok: true };
    }
    case 'clack': {
      if (p.done.front) return fail('already-done');
      if (!clackerOn(p)) return fail('not-yet');
      if (!near(pos, CLACKER, 4.2)) return fail('too-far');
      if (jammed('front')) return jammed('front');
      return knitted(g.picture, p.grid) ? finish('front') : wrong('front', 'front-wrong', 'fronts unraveled');
    }

    // ----- Dressing the sweater -----
    case 'trim': {
      const a = whole(payload.trim, TRIMS.length), v = whole(payload.v, 4);
      if (a < 0 || v < 0) return fail('bad');
      if (p.done.taste) return fail('already-done');
      if (!collarOpen(p)) return fail('not-yet');
      if (!near(pos, SWEATER, 5)) return fail('too-far');
      p.look[a] = v;
      return { ok: true };
    }
    case 'enter': {
      if (p.done.taste) return fail('already-done');
      if (!collarOpen(p)) return fail('not-yet');
      if (!near(pos, SWEATER, 5)) return fail('too-far');
      if (jammed('taste')) return jammed('taste');
      return p.look.every((v, a) => v === g.taste.best[a]) ? finish('taste') : wrong('taste', 'not-bad-enough', 'sweaters that weren\'t bad enough');
    }

    // ----- The runway -----
    case 'curtain': {
      if (!p.done.taste) return fail('not-yet');
      if (p.show) return fail('already-done');
      if (!near(pos, CURTAIN)) return fail('too-far');
      const away = [...room.players.values()].filter((q) => !q.position || Math.abs(q.position[0]) > 4.5 || q.position[2] < -9.6 || q.position[2] > RUNWAY.z0 + 4 || q.position[1] > 3.2);
      if (away.length) return fail('all-aboard', { who: away.map((q) => q.name) });
      p.show = { call: 0, from: now + PAUSE_MS, posed: {}, says: 'start' };
      return { ok: true };
    }

    // ----- Reading, hints and Noodle -----
    case 'pat': p.pats++; return { ok: true, pats: p.pats };
    case 'read': {
      const k = typeof payload.note === 'string' && Object.hasOwn(NOTES, payload.note) ? payload.note : null;
      if (!k) return fail('bad');
      if (!near(pos, NOTES[k].at, 3.4) || (NOTES[k].at[1] === COLLAR.y && !collarOpen(p))) return fail('too-far');
      if (p.read[k]) return { ok: true };
      p.read[k] = true;
      return { ok: true, fresh: true };
    }
    case 'past': { // one of the last eight entries, copied into the book for everybody
      const i = whole(payload.i, 8);
      if (i < 0) return fail('bad');
      if (!collarOpen(p) || !near(pos, portraitAt(i).at, 4)) return fail('too-far');
      const fresh = !p.seen.includes(i); if (fresh) p.seen.push(i);
      return { ok: true, fresh };
    }
    case 'hint': {
      const k = availableHints(p).includes(payload.puzzle) ? payload.puzzle : null;
      if (!k || (p.hints[k] ?? 0) >= 3) return fail('no-hint');
      p.hints[k] = (p.hints[k] ?? 0) + 1; p.hintCount++;
      return { ok: true, puzzle: k, level: p.hints[k] };
    }
  }
  return fail('unknown-action');
}

export function availableHints(p) {
  if (p.won) return [];
  const open = { mittens: true, front: clackerOn(p), taste: collarOpen(p), show: p.done.taste };
  for (const k of FOUR) open[k] = hallOpen(p);
  return HINTS.map((h) => h.id).filter((k) => open[k] && !p.done[k]);
}

// ----- Jump ahead (tests and ?debug=1) -----
export function skipTo(room, stage, now = Date.now()) {
  const p = room.puzzle, g = p.game, order = ['cloakroom', 'jobs', 'front', 'taste', 'show', 'won'], n = order.indexOf(stage);
  if (n < 0) return false;
  if (!p.started) { p.started = true; room.startedAt = now; }
  if (n >= 1) { p.done.mittens = true; p.zip = oddMittens(g.mittens).map((i) => g.mittens[i].n); }
  if (n >= 2) {
    for (const k of FOUR) p.done[k] = true;
    p.turns = SKEIN.turns; p.next = null; p.dip = null; p.loads = washAnswers(g.wash)[0]; p.drum = []; p.sizes = g.wash.map((s) => s.want); p.fixed = [...g.dead]; p.hands = {}; p.heave = {};
    p.stockings = runSwaps(g.swap.brought, g.swap.swaps).map((t) => g.swap.wraps.indexOf(t));
  }
  if (n >= 3) { p.done.front = true; p.grid = cellsOf(g.picture); }
  if (n >= 4) { p.done.taste = true; p.look = [...g.taste.best]; }
  if (n >= 5) { p.done.show = true; p.won = true; p.show = null; room.escapedAt = now; }
  return true;
}
