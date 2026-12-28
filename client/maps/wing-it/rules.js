// Wing It (map 22): the rules the host runs. Pure logic, no DOM or Three.js, so every puzzle is unit
// tested (test/wing-it.test.js). The story and puzzles are in design/maps/22-wing-it.md; the places, the
// shuffling and the words are in data.js.
//
// State (room.puzzle) is plain JSON, sent to both players after each change:
//   game     how this game was shuffled (data.js shuffleGame)
//   done     which jobs are finished
//   boxes    the brown bird in each nest box (0..5: which bird), or null
//   tags     the name hung on each covered carrier (an index into SONGS), or null
//   violet   { n, at, moves }: the patch Violet is on, since when, and how many she's walked
//   pads, rungs, pecks   the pigeons at the feeder and on the ladder; who gave way to whom, [winner, loser]
//   fitted   the drawer whose feather is in each of the three gaps, or null
//   hawk     { on, flight }: whose glove Duchess is on (null: her own perch), and her last flight
//   hoops    how many hoops she's been through
//   gone     which parties have left
//   run      { from, ids } while two people and two cranes are running; ran: how the last try ended
//   hands    what each player carries: { brown } { pigeon } { feather } { party }
//   jam      per job: nobody can guess again until then
import {
  shuffleGame, SPAWN, PERCHES, boxAt, SONGS, CARRIERS, carrierAt, VIOLET, CRATE, violetNext, facing, cubbyAt, padAt, rungAt, CABINET, PERCH, CHART, HOOPS, HOOPS_WANTED, GLOVE, gloveOf, passes, upwind, deckInWay,
  PARTIES, SPOTS, partyAt, RUN, NOTES, HINTS, FLIGHT, LOFT,
} from './data.js';
import { INTRO } from './intro.js';

export const info = Object.freeze({
  id: 'wing-it',
  title: 'Wing It',
  look: 'fieldguide',
  difficulty: 7,
  minPlayers: 2,
  maxPlayers: 2,
  minutes: 50,
  intro: INTRO.seconds,
  blurb: 'April 2009, a white barn on the Kansas prairie. It\'s release day at the Soft Landing Bird Rehabilitation Center, the south wind won\'t last, and overnight a crow called Pockets has opened every latch in the place. The two of you have a glove and a crane puppet each. Tell six identical brown birds apart, herd a quail who won\'t move while you\'re looking, fly a hawk from glove to glove, and teach two young cranes that they\'re allowed to leave.',
});

export const HOLD_TARGETS = [];
export const JAM_MS = 10000; // after a wrong answer; twice that after the second for the same job, three times from the third on
export const JOB_IDS = ['browns', 'songs', 'violet', 'pigeons', 'wing', 'hoops', 'leaving', 'cranes'];
export const BARN_JOBS = ['browns', 'songs', 'violet', 'pigeons'];

export function createPuzzle(rand = Math.random) {
  const game = shuffleGame(rand);
  return {
    started: false, game,
    done: Object.fromEntries(JOB_IDS.map((k) => [k, false])),
    boxes: Array(6).fill(null),
    tags: Array(CARRIERS).fill(null),
    violet: { n: game.violet, at: 0, moves: 0 },
    pads: [null, null], rungs: Array(6).fill(null), pecks: [], duel: null,
    fitted: [null, null, null],
    hawk: { on: null, flight: null }, hoops: 0,
    gone: [],
    run: null, ran: null,
    hands: {}, jam: {}, wrongs: {}, read: {}, pats: {},
    won: false, slips: {}, hints: {}, hintCount: 0,
  };
}

const fail = (reason, extra) => ({ ok: false, reason, ...extra });
const near = (pos, at, reach = 3.6) => Boolean(pos) && Math.hypot(pos[0] - at[0], pos[2] - at[2]) <= reach && Math.abs(pos[1] - 1.6 - at[1]) < 2.6;
const slip = (p, what) => { p.slips[what] = (p.slips[what] ?? 0) + 1; };
const whole = (v, n) => (Number.isInteger(v) && v >= 0 && v < n ? v : -1);

export const gateOpen = (p) => BARN_JOBS.every((k) => p.done[k]);
export const doorsOpen = (p) => p.done.hoops;
export const pinsBack = (p) => BARN_JOBS.filter((k) => p.done[k]).length;
export const stageOf = (p) => (p.won ? 'won' : !gateOpen(p) ? 'barn' : !p.done.wing ? 'wing' : !p.done.hoops ? 'hoops' : !p.done.leaving ? 'leaving' : 'cranes');
export const held = (p, kind, i) => Object.values(p.hands).some((h) => h[kind] === i);
export const brownFree = (p, i) => !p.boxes.includes(i) && !held(p, 'brown', i);
export const pigeonHome = (p, i) => !p.pads.includes(i) && !p.rungs.includes(i) && !held(p, 'pigeon', i);
export const drawerFull = (p, i) => !p.fitted.includes(i) && !held(p, 'feather', i);
export const flying = (p, now) => Boolean(p.hawk.flight) && now < p.hawk.flight.at + p.hawk.flight.ms;
export const fanOf = (p) => (p.done.wing && !p.done.hoops ? p.game.fans[Math.min(p.hoops, HOOPS_WANTED - 1)] : null);

// ----- Joining and leaving -----
export function spawn(room, player) {
  const i = player.slot ?? room.players.size;
  player.rotationY = 0; // looking up the barn, at the flight
  return [SPAWN[0] + (i % 2 ? 0.8 : -0.8), 1.6, SPAWN[2]];
}
export function onJoin(room, player, now = Date.now()) {
  if (!room.puzzle.started && room.players.size >= info.minPlayers) { room.puzzle.started = true; room.startedAt = now; }
}
export function onLeave(room, id) { // whatever they carried goes back by itself
  const p = room.puzzle;
  delete p.hands[id];
  if (p.hawk.on === id) p.hawk = { on: null, flight: null };
  if (p.run) { p.run = null; p.ran = 'alone'; }
}

// ----- Violet, and the run: things that happen by themselves -----
const people = (room) => [...room.players.values()].filter((q) => q.position);
export const watchers = (room) => people(room).filter((q) => q.position[1] < LOFT.y + 1 && facing([q.position[0], q.position[2]], q.rotationY ?? 0, room.puzzle.violet.n));
function settleViolet(room, now) {
  const p = room.puzzle, v = p.violet;
  if (!p.started || p.done.violet) return false;
  if (watchers(room).length) { room.violetSeen = now; return false; }
  if (now - (room.violetSeen ?? 0) < VIOLET.calm || now - v.at < VIOLET.step) return false;
  const to = violetNext(v.n, people(room).filter((q) => q.position[1] < LOFT.y + 1).map((q) => [q.position[0], q.position[2]]));
  if (to === null) return false;
  p.violet = { n: to, at: now, moves: v.moves + 1 };
  if (to === CRATE) p.done.violet = true;
  return true;
}
const stopRun = (p, why) => { p.run = null; p.ran = why; slip(p, why === 'puddle' ? 'stops to paddle' : 'false starts with the cranes'); return true; };
function settleRun(room, now) {
  const p = room.puzzle, r = p.run;
  if (!r || now < r.from) return false;
  const z = people(room).map((q) => q.position[2]);
  if (z.length < 2) return stopRun(p, 'alone');
  if (Math.min(...z) >= RUN.z1) { p.run = null; p.ran = 'up'; p.done.cranes = true; p.won = true; p.hands = {}; room.escapedAt = now; return true; }
  if (people(room).some((q) => Math.abs(q.position[0]) > RUN.wide)) return stopRun(p, 'strayed');
  if (Math.abs(z[0] - z[1]) > RUN.apart) return stopRun(p, 'apart');
  if (now - r.from > RUN.limit * 1000) return stopRun(p, 'slow');
  return false;
}

// ---------- Actions ----------
export function act(room, id, action, payload = {}, now = Date.now()) {
  const p = room.puzzle, moved = settleViolet(room, now), ran = settleRun(room, now);
  const res = p.won && !['hint', 'pat', 'read'].includes(action) ? fail('finished') : doAct(room, id, action, payload ?? {}, now);
  if (moved || ran) res.changed = true;
  return res;
}

function doAct(room, id, action, payload, now) {
  const p = room.puzzle, g = p.game, me = room.players.get(id);
  if (!me) return fail('unknown-player');
  if (!p.started && !['read', 'pat', 'tick'].includes(action)) return fail('need-two');
  const pos = me.position, hand = p.hands[id];
  const finish = (k, extra) => { p.done[k] = true; return { ok: true, job: k, ...extra }; };
  const jammed = (k) => (now < (p.jam[k] ?? 0) ? fail('jammed', { left: Math.ceil((p.jam[k] - now) / 1000) }) : null);
  const wrong = (k, reason, what, extra) => { p.wrongs[k] = (p.wrongs[k] ?? 0) + 1; p.jam[k] = now + JAM_MS * Math.min(3, p.wrongs[k]); slip(p, what); return fail(reason, { changed: true, ...extra }); };
  const hawk = p.hawk.on === id && !p.done.hoops, busy = () => Boolean(hand) || hawk; // (after the last hoop she flies home by herself)
  switch (action) {
    case 'tick': return fail('tick'); // (settleViolet and settleRun already ran)
    case 'put-back': // it hops off your glove and goes home
      if (hawk) { if (flying(p, now)) return fail('flying'); p.hawk = { on: null, flight: null }; return { ok: true, hawk: true }; }
      if (!hand) return fail('empty-handed');
      delete p.hands[id];
      return { ok: true };

    // ----- Little brown jobs -----
    case 'take-brown': {
      const i = whole(payload.i, 6), b = p.boxes.indexOf(i);
      if (i < 0) return fail('bad');
      if (p.done.browns) return fail('already-done');
      if (busy()) return fail('hands-full');
      if (b < 0 && !brownFree(p, i)) return fail('someone-else');
      if (!near(pos, b < 0 ? PERCHES[i] : boxAt(b))) return fail('too-far');
      if (b >= 0) p.boxes[b] = null;
      p.hands[id] = { brown: i };
      return { ok: true };
    }
    case 'box': {
      const b = whole(payload.box, 6);
      if (b < 0) return fail('bad');
      if (p.done.browns) return fail('already-done');
      if (hand?.brown === undefined) return fail('need-brown');
      if (!near(pos, boxAt(b))) return fail('too-far');
      if (p.boxes[b] !== null) return fail('box-full');
      if (jammed('browns')) return jammed('browns');
      p.boxes[b] = hand.brown; delete p.hands[id];
      if (p.boxes.includes(null)) return { ok: true };
      const bad = p.boxes.map((i, k) => (g.browns[i] === g.boxes[k] ? -1 : k)).filter((k) => k >= 0);
      if (!bad.length) return finish('browns');
      for (const k of bad) p.boxes[k] = null; // straight back out
      return wrong('browns', 'browns-wrong', 'birds in the wrong box', { out: bad.length });
    }

    // ----- Under the towels -----
    case 'tag': {
      const c = whole(payload.carrier, CARRIERS), s = payload.song === null ? null : whole(payload.song, SONGS.length);
      if (c < 0 || s === -1) return fail('bad');
      if (p.done.songs) return fail('already-done');
      if (!near(pos, carrierAt(c), 4.4)) return fail('too-far');
      if (s !== null) p.tags = p.tags.map((v) => (v === s ? null : v)); // there's one of each name
      p.tags[c] = s;
      return { ok: true };
    }
    case 'roll-call': {
      if (p.done.songs) return fail('already-done');
      if (!near(pos, carrierAt(2), 8)) return fail('too-far');
      if (p.tags.includes(null)) return fail('tags-missing');
      if (jammed('songs')) return jammed('songs');
      return p.tags.every((s, c) => s === g.songs[c]) ? finish('songs') : wrong('songs', 'songs-wrong', 'singers called the wrong name');
    }

    // ----- The pecking order -----
    case 'take-pigeon': {
      const i = whole(payload.i, 6), pad = p.pads.indexOf(i), rung = p.rungs.indexOf(i);
      if (i < 0) return fail('bad');
      if (p.done.pigeons) return fail('already-done');
      if (busy()) return fail('hands-full');
      if (held(p, 'pigeon', i)) return fail('someone-else');
      if (!near(pos, pad >= 0 ? padAt(pad) : rung >= 0 ? rungAt(rung) : cubbyAt(i))) return fail('too-far');
      if (pad >= 0) p.pads[pad] = null;
      if (rung >= 0) p.rungs[rung] = null;
      p.hands[id] = { pigeon: i };
      return { ok: true };
    }
    case 'pad': {
      const k = whole(payload.pad, 2);
      if (k < 0) return fail('bad');
      if (p.done.pigeons) return fail('already-done');
      if (hand?.pigeon === undefined) return fail('need-pigeon');
      if (!near(pos, padAt(k))) return fail('too-far');
      if (p.pads[k] !== null) return fail('pad-full');
      p.pads[k] = hand.pigeon; delete p.hands[id];
      if (p.pads.includes(null)) return { ok: true };
      const [a, b] = p.pads, win = g.order.indexOf(a) < g.order.indexOf(b) ? a : b, lose = win === a ? b : a;
      p.pads = p.pads.map((v) => (v === lose ? null : v)); // back to its cubby
      if (!p.pecks.some(([w, l]) => w === win && l === lose)) p.pecks.push([win, lose]);
      p.duel = { win, lose, pad: win === a ? 0 : 1, at: now };
      return { ok: true, win, lose };
    }
    case 'rung': {
      const k = whole(payload.rung, 6);
      if (k < 0) return fail('bad');
      if (p.done.pigeons) return fail('already-done');
      if (hand?.pigeon === undefined) return fail('need-pigeon');
      if (!near(pos, rungAt(k))) return fail('too-far');
      if (p.rungs[k] !== null) return fail('rung-full');
      if (jammed('pigeons')) return jammed('pigeons');
      p.rungs[k] = hand.pigeon; delete p.hands[id];
      if (p.rungs.includes(null)) return { ok: true };
      if (p.rungs.every((v, i) => v === g.order[i])) return finish('pigeons');
      p.rungs = Array(6).fill(null);
      return wrong('pigeons', 'pigeons-wrong', 'squabbles on the ladder');
    }

    // ----- Duchess's feathers -----
    case 'take-feather': {
      const i = whole(payload.drawer, 12);
      if (i < 0) return fail('bad');
      if (!gateOpen(p)) return fail('not-yet');
      if (p.done.wing) return fail('already-done');
      if (busy()) return fail('hands-full');
      if (!drawerFull(p, i)) return fail('drawer-empty');
      if (!near(pos, CABINET, 3.4)) return fail('too-far');
      p.hands[id] = { feather: i };
      return { ok: true };
    }
    case 'fit': {
      const k = whole(payload.gap, 3);
      if (k < 0) return fail('bad');
      if (!gateOpen(p)) return fail('not-yet');
      if (p.done.wing) return fail('already-done');
      if (!near(pos, CHART, 3.6)) return fail('too-far');
      if (p.fitted[k] !== null) { // take it out again
        if (busy()) return fail('gap-full');
        p.hands[id] = { feather: p.fitted[k] }; p.fitted[k] = null;
        return { ok: true, out: true };
      }
      if (hand?.feather === undefined) return fail('need-feather');
      if (jammed('wing')) return jammed('wing');
      p.fitted[k] = hand.feather; delete p.hands[id];
      if (p.fitted.includes(null)) return { ok: true };
      if (p.fitted.every((d, i) => g.wing.drawers[d].fits === i)) return finish('wing');
      p.fitted = [null, null, null];
      return wrong('wing', 'wing-wrong', 'feathers shaken out');
    }

    // ----- Glove to glove -----
    case 'hawk-up': {
      if (!p.done.wing) return fail('not-yet');
      if (p.done.hoops) return fail('already-done');
      if (hand) return fail('hands-full');
      if (p.hawk.on) return fail('someone-else');
      if (!near(pos, PERCH)) return fail('too-far');
      p.hawk = { on: id, flight: null };
      return { ok: true };
    }
    case 'whistle': {
      if (!p.done.wing) return fail('not-yet');
      if (p.done.hoops) return fail('already-done');
      if (!p.hawk.on) return fail('nobody-has-her');
      if (p.hawk.on === id) return fail('you-have-her');
      if (hand) return fail('hands-full');
      if (flying(p, now)) return fail('flying');
      const from = room.players.get(p.hawk.on);
      const inside = (q) => q.position && q.position[2] < FLIGHT.z1 - 0.4 && Math.abs(q.position[0]) < FLIGHT.x;
      if (!from || !inside(from) || !inside(me)) return fail('not-in-flight');
      const a = gloveOf(from.position, from.crouching), b = gloveOf(pos, me.crouching), fan = fanOf(p), d = Math.hypot(...a.map((v, i) => v - b[i]));
      if (d < GLOVE.min) return fail('too-close');
      if (d > GLOVE.max) return fail('too-long');
      if (deckInWay(a, b)) return fail('deck-in-way');
      if (!upwind(fan, a, b)) { slip(p, 'whistles with the wind behind her'); return fail('downwind', { fan }); }
      const q = passes(HOOPS[g.hoops[p.hoops]], a, b), hoop = q.through ? p.hoops : null;
      p.hawk = { on: id, flight: { from: a, to: b, at: now, ms: Math.round((d / GLOVE.speed) * 1000), hoop } };
      if (!q.through) { slip(p, 'hoops flown past'); return { ok: true, hoop: null, how: q.edge ? 'edge' : q.miss > 2.2 ? 'far' : Math.abs(q.up) > Math.abs(q.side) ? (q.up > 0 ? 'over' : 'under') : q.side > 0 ? 'right' : 'left' }; }
      p.hoops++;
      return p.hoops >= HOOPS_WANTED ? finish('hoops', { hoop }) : { ok: true, hoop, fan: fanOf(p) };
    }

    // ----- Departures -----
    case 'take-party': {
      const i = whole(payload.party, PARTIES.length);
      if (i < 0) return fail('bad');
      if (!doorsOpen(p)) return fail('not-yet');
      if (p.done.leaving) return fail('already-done');
      if (busy()) return fail('hands-full');
      if (p.gone.includes(i) || held(p, 'party', i)) return fail('someone-else');
      if (!near(pos, partyAt(i), i === 4 ? 8 : 4)) return fail('too-far'); // (the songbirds' carriers stand in a row nine meters long)
      p.hands[id] = { party: i };
      return { ok: true };
    }
    case 'let-go': {
      const s = whole(payload.spot, SPOTS.length);
      if (s < 0) return fail('bad');
      if (!doorsOpen(p)) return fail('not-yet');
      if (p.done.leaving) return fail('already-done');
      if (hand?.party === undefined) return fail('need-party');
      if (!near(pos, SPOTS[s].at, 3.4)) return fail('too-far');
      if (jammed('leaving')) return jammed('leaving');
      if (SPOTS[s].party !== hand.party) { p.jam.leaving = now + 4000; slip(p, 'parties who would rather not, from there'); return fail('wrong-spot', { changed: true, party: hand.party }); }
      if (hand.party === PARTIES.length - 1 && p.gone.length < PARTIES.length - 1) return fail('hawk-last');
      const party = hand.party;
      p.gone.push(party); delete p.hands[id];
      return p.gone.length === PARTIES.length ? finish('leaving', { party }) : { ok: true, party };
    }

    // ----- Running with the cranes -----
    case 'ready': {
      if (!p.done.leaving) return fail('not-yet');
      if (p.run) return fail('running');
      const all = [...room.players.values()];
      if (all.length < 2) return fail('need-two');
      const away = all.filter((q) => !q.position || q.position[2] > RUN.z0 + 0.6 || q.position[2] < RUN.z0 - 4.5 || Math.abs(q.position[0]) > RUN.wide);
      if (away.length) return fail('not-at-start', { who: away.map((q) => q.name) });
      p.run = { from: now + RUN.count, ids: all.map((q) => q.id) }; p.ran = null;
      return { ok: true };
    }
    case 'splash': {
      if (!p.run || now < p.run.from) return fail('tick');
      stopRun(p, 'puddle');
      return { ok: true };
    }

    // ----- Reading, hints and saying hello -----
    case 'pat': {
      const who = ['bill', 'ducks', 'mabel', 'pockets', 'duchess', 'cranes'].find((k) => k === payload.who);
      if (!who) return fail('bad');
      p.pats[who] = (p.pats[who] ?? 0) + 1;
      return { ok: true, who, n: p.pats[who] };
    }
    case 'read': {
      const k = typeof payload.note === 'string' && Object.hasOwn(NOTES, payload.note) ? payload.note : null;
      if (!k) return fail('bad');
      if (!near(pos, NOTES[k].at, 3.4)) return fail('too-far');
      if (p.read[k]) return { ok: true };
      p.read[k] = true;
      return { ok: true, fresh: true };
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
  const open = { browns: true, songs: true, violet: true, pigeons: true, wing: gateOpen(p), hoops: p.done.wing, leaving: p.done.hoops, cranes: p.done.leaving };
  return HINTS.map((h) => h.id).filter((k) => open[k] && !p.done[k]);
}

// ----- Jump ahead (tests and ?debug=1) -----
export function skipTo(room, stage, now = Date.now()) {
  const p = room.puzzle, g = p.game, n = ['barn', 'wing', 'hoops', 'leaving', 'cranes', 'won'].indexOf(stage);
  if (n < 0) return false;
  if (!p.started) { p.started = true; room.startedAt = now; }
  if (n >= 1) {
    for (const k of BARN_JOBS) p.done[k] = true;
    p.hands = {}; p.boxes = g.boxes.map((h) => g.browns.indexOf(h)); p.tags = [...g.songs]; p.violet = { n: CRATE, at: now, moves: 9 }; p.pads = [null, null]; p.rungs = [...g.order];
  }
  if (n >= 2) { p.done.wing = true; p.fitted = [0, 1, 2].map((k) => g.wing.drawers.findIndex((f) => f.fits === k)); }
  if (n >= 3) { p.done.hoops = true; p.hoops = HOOPS_WANTED; p.hawk = { on: null, flight: null }; }
  if (n >= 4) { p.done.leaving = true; p.gone = PARTIES.map((_, i) => i); p.hands = {}; }
  if (n >= 5) { p.done.cranes = true; p.won = true; p.run = null; p.ran = 'up'; room.escapedAt = now; }
  return true;
}
