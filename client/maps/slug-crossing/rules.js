// Slug Crossing (map 20): the rules the host runs. Pure logic, no DOM or Three.js, so every puzzle is
// unit tested (test/slug-crossing.test.js). The story and puzzles are in design/maps/20-slug-crossing.md;
// the places, the shuffling and the words are in data.js.
//
// State (room.puzzle) is plain JSON, sent to everyone after each change:
//   game    how this game was shuffled (data.js shuffleGame): strips, posts, mud, rings, plants, planks...
//   done    which of the nine jobs are finished
//   board   per trail, the strip hung under it · posts: per post, the direction of its three arms
//   log, years, beds, lanes, pulled, plates, slug, wheels: each job's own progress
//   hands   what each player carries: { sign } or { plank }
//   marked  the loops with a ribbon on: three of them are pulled together, so no loop can be tried on its own
//   jam     per job: nobody can guess again until then
import {
  shuffleGame, groundAt, SPAWN, KIOSK, POSTS, dirTo, REGISTER, CORES, YEARS, bedAt, rackAt, PLANK_PILE, PLANK_SIZES, WALK, laneLength, jointsOf, ropeAt, ROPE_RACK, LOOPS,
  SAUCERS, slugWalk, pathLength, SLUG_SPEED, TOP_LOCK, BANNER_ROPE, MARKS, NOTES, HINTS, GERALD, DECK_Y, CLEARING, plankAnswers, slugAnswers,
} from './data.js';
import { INTRO } from './intro.js';

export const info = Object.freeze({
  id: 'slug-crossing',
  title: 'Slug Crossing',
  look: 'forest',
  difficulty: 6.5,
  minPlayers: 1,
  maxPlayers: 5,
  minutes: 45,
  intro: INTRO.seconds,
  blurb: 'April 1983, a redwood forest on the morning after a storm. The trail opens at noon, forty second graders are on the bus, and the wind has spun the signposts, floated off the boardwalk and scrambled every name in the fern glen. Read the hills, the mud, the tree rings and the ropes, buy a banana slug the right breakfast, and climb to the canopy walk to unroll the banner. Friendly, never scary, and fine to play on your own.',
});

export const HOLD_TARGETS = [];
export const JAM_MS = 10000; // after a wrong answer; twice that after the second for the same job, three times from the third on
export const JOB_IDS = ['board', 'posts', 'tracks', 'rings', 'plants', 'planks', 'ropes', 'slug', 'tops'];

export function createPuzzle(rand = Math.random) {
  const game = shuffleGame(rand);
  return {
    started: false, game,
    done: Object.fromEntries(JOB_IDS.map((k) => [k, false])),
    board: [null, null, null, null],
    posts: game.posts.map((p) => p.map((a) => a.dir)),
    log: null, years: null,
    beds: Array(7).fill(null),
    lanes: [[], []],
    marked: [], pulled: [], wrongs: {},
    plates: [],
    slug: null, // { path, at, ms, ok, why } while he walks
    wheels: [0, 0, 0, 0, 0],
    hands: {}, jam: {}, read: {}, pats: 0,
    won: false, slips: {}, hints: {}, hintCount: 0,
  };
}

const fail = (reason, extra) => ({ ok: false, reason, ...extra });
const near = (pos, at, reach = 3.6) => Boolean(pos) && Math.hypot(pos[0] - at[0], pos[2] - at[2]) <= reach;
const slip = (p, what) => { p.slips[what] = (p.slips[what] ?? 0) + 1; };
const whole = (v, n) => (Number.isInteger(v) && v >= 0 && v < n ? v : -1);

export const bridgeOpen = (p) => p.done.board && p.done.posts;
export const jobsDone = (p) => ['tracks', 'rings', 'plants', 'planks'].filter((k) => p.done[k]).length;
export const doorOpen = (p) => jobsDone(p) === 4;
export const stairsOpen = (p) => p.done.ropes && p.done.slug;
export const planksLeft = (p, size) => p.game.piles[size] - p.lanes.flat().filter((v) => v === size).length - Object.values(p.hands).filter((h) => h.plank === size).length;
const signTaken = (p, k) => p.beds.includes(k) || Object.values(p.hands).some((h) => h.sign === k);
export const slugBusy = (p, now) => Boolean(p.slug) && now < p.slug.at + p.slug.ms;
export const stageOf = (p) => (!bridgeOpen(p) ? 'trailhead' : !doorOpen(p) ? 'grove' : !stairsOpen(p) ? 'terrace' : !p.done.tops ? 'canopy' : p.won ? 'open' : 'banner');

// ----- Joining and leaving -----
export function spawn(room, player) {
  const i = player.slot ?? room.players.size, x = SPAWN[0] + (i % 4) * 0.95, z = SPAWN[1] + Math.floor((i % 8) / 4) * 1.1;
  player.rotationY = Math.atan2(-(KIOSK[0] - x), -(KIOSK[2] - z));
  return [x, groundAt(x, z) + 1.6, z];
}
export function onJoin(room, player, now = Date.now()) {
  if (!room.puzzle.started) { room.puzzle.started = true; room.startedAt = now; }
}
export function onLeave(room, id) { delete room.puzzle.hands[id]; } // (signs and planks go back by themselves)

// Gerald gets where he's going whether or not anybody is watching
function settleSlug(p, now) {
  if (!p.slug || slugBusy(p, now)) return null;
  const { ok, why } = p.slug;
  p.slug = null;
  if (ok) { p.done.slug = true; return { slug: 'home' }; }
  p.plates = [];
  slip(p, 'breakfasts sent back');
  return { slug: why };
}

// ---------- Actions ----------
export function act(room, id, action, payload = {}, now = Date.now()) {
  const p = room.puzzle, settled = settleSlug(p, now);
  const res = p.won && action !== 'hint' && action !== 'pat' && action !== 'read' ? fail('finished') : doAct(room, id, action, payload ?? {}, now);
  if (settled) { Object.assign(res, settled); res.changed = true; }
  return res;
}

function doAct(room, id, action, payload, now) {
  const p = room.puzzle, g = p.game, me = room.players.get(id);
  if (!me) return fail('unknown-player');
  const pos = me.position, hand = p.hands[id];
  const finish = (k, extra) => { p.done[k] = true; return { ok: true, job: k, ...extra }; };
  const jammed = (k) => (now < (p.jam[k] ?? 0) ? fail('jammed', { left: Math.ceil((p.jam[k] - now) / 1000) }) : null);
  const wrong = (k, reason, what) => { p.wrongs[k] = (p.wrongs[k] ?? 0) + 1; p.jam[k] = now + JAM_MS * Math.min(3, p.wrongs[k]); slip(p, what); return fail(reason, { changed: true }); };
  const grove = (k) => (p.done[k] ? fail('already-done') : bridgeOpen(p) ? null : fail('not-yet'));
  const terrace = (k) => (p.done[k] ? fail('already-done') : doorOpen(p) ? null : fail('not-yet'));
  switch (action) {
    case 'tick': return fail('tick');
    case 'put-back': if (!hand) return fail('empty-handed'); delete p.hands[id]; return { ok: true };

    // ----- The trailhead -----
    case 'strips': {
      if (p.done.board) return fail('already-done');
      if (!near(pos, KIOSK, 4)) return fail('too-far');
      if (jammed('board')) return jammed('board');
      const set = Array.isArray(payload.set) ? payload.set.slice(0, 4).map((v) => whole(v, 5)) : [];
      if (set.length !== 4 || set.includes(-1) || new Set(set).size !== 4) return fail('bad');
      p.board = set;
      return set.every((s, i) => g.strips[s] === i) ? finish('board') : wrong('board', 'strips-wrong', 'strips on the wrong trail');
    }
    case 'arm': {
      const i = whole(payload.post, POSTS.length), a = whole(payload.arm, 3), d = payload.dir === -1 ? -1 : 1;
      if (i < 0 || a < 0) return fail('bad');
      if (p.done.posts) return fail('already-done');
      if (!near(pos, POSTS[i].at, 4.2)) return fail('too-far');
      p.posts[i][a] = (p.posts[i][a] + d + 8) % 8;
      return p.posts.every((arms, k) => arms.every((v, n) => v === dirTo(k, g.posts[k][n].spot).dir)) ? finish('posts') : { ok: true };
    }

    // ----- The mud -----
    case 'log': {
      if (grove('tracks')) return grove('tracks');
      if (!near(pos, REGISTER, 4)) return fail('too-far');
      if (jammed('tracks')) return jammed('tracks');
      const order = Array.isArray(payload.order) ? payload.order.slice(0, 6) : [], who = g.mud.lines.map((l) => l.who);
      if (order.length !== 6 || new Set(order).size !== 6 || order.some((k) => !who.includes(k))) return fail('bad');
      p.log = order;
      return order.join() === who.join() ? finish('tracks') : wrong('tracks', 'log-wrong', 'visitors out of order');
    }

    // ----- The tree years -----
    case 'years': {
      if (grove('rings')) return grove('rings');
      if (!near(pos, CORES, 6)) return fail('too-far');
      if (jammed('rings')) return jammed('rings');
      const set = Array.isArray(payload.years) ? payload.years.slice(0, 3) : [];
      if (set.length !== 3 || set.some((y) => !Number.isInteger(y) || y < YEARS.from || y > YEARS.to)) return fail('bad');
      p.years = set;
      return set.every((y, i) => y === g.cores[i][1]) ? finish('rings') : wrong('rings', 'years-wrong', 'trees given the wrong year');
    }

    // ----- The fern glen -----
    case 'take-sign': {
      const k = whole(payload.sign, 7);
      if (k < 0) return fail('bad');
      if (grove('plants')) return grove('plants');
      if (hand) return fail('hands-full');
      const bed = p.beds.indexOf(k);
      if (bed < 0 && signTaken(p, k)) return fail('someone-else');
      if (!near(pos, bed < 0 ? rackAt(k) : bedAt(bed))) return fail('too-far');
      if (bed >= 0) p.beds[bed] = null;
      p.hands[id] = { sign: k };
      return { ok: true };
    }
    case 'plant-sign': {
      const i = whole(payload.bed, 7);
      if (i < 0) return fail('bad');
      if (grove('plants')) return grove('plants');
      if (hand?.sign === undefined) return fail('need-sign');
      if (!near(pos, bedAt(i))) return fail('too-far');
      const was = p.beds[i];
      p.beds[i] = hand.sign;
      if (was === null) delete p.hands[id]; else p.hands[id] = { sign: was }; // swap them over
      if (p.beds.every((k, b) => k === g.names[g.beds[b]])) return finish('plants');
      return { ok: true, full: !p.beds.includes(null), swapped: was !== null };
    }

    // ----- The boardwalk -----
    case 'take-plank': {
      const n = PLANK_SIZES.includes(payload.size) ? payload.size : 0;
      if (!n) return fail('bad');
      if (grove('planks')) return grove('planks');
      if (hand) return fail('hands-full');
      if (planksLeft(p, n) < 1) return fail('no-planks');
      if (!near(pos, [PLANK_PILE[0] + 0.2, 0, PLANK_PILE[2] + 1.7], 4.4)) return fail('too-far');
      p.hands[id] = { plank: n };
      return { ok: true };
    }
    case 'lay-plank': {
      const k = whole(payload.lane, 2);
      if (k < 0) return fail('bad');
      if (grove('planks')) return grove('planks');
      if (!hand?.plank) return fail('need-plank');
      const from = laneLength(p.lanes[k]), end = from + hand.plank;
      if (!near(pos, [WALK.x + from, 0, WALK.z], 3.4)) return fail('too-far');
      if (from >= WALK.len) return fail('taken');
      if (end > WALK.len) return fail('too-long');
      if (!g.joists.includes(end)) return fail('no-post');
      if (end < WALK.len && jointsOf(p.lanes[1 - k]).includes(end)) return fail('hinge');
      p.lanes[k].push(hand.plank);
      delete p.hands[id];
      return p.lanes.every((l) => laneLength(l) === WALK.len) ? finish('planks') : { ok: true, laid: end };
    }
    case 'lift-plank': { // the last one of a lane, if nobody's standing on it
      const k = whole(payload.lane, 2);
      if (k < 0) return fail('bad');
      if (grove('planks')) return grove('planks');
      if (hand) return fail('hands-full');
      const lane = p.lanes[k], to = laneLength(lane), from = to - (lane[lane.length - 1] ?? 0);
      if (!lane.length) return fail('no-plank-there');
      if (!near(pos, [Math.min(Math.max(pos?.[0] ?? 0, WALK.x + from), WALK.x + to), 0, WALK.z], 3.4)) return fail('too-far');
      const z = WALK.z + (k - 0.5) * WALK.lane;
      if ([...room.players.values()].some((q) => q.position && q.position[1] < 6 && q.position[0] > WALK.x + from + 0.25 && q.position[0] < WALK.x + to + 0.32 && Math.abs(q.position[2] - z) < WALK.lane / 2 + 0.28)) return fail('stood-on');
      p.hands[id] = { plank: lane.pop() };
      return { ok: true, lifted: true };
    }

    // ----- The rope loops -----
    case 'mark': { // tie a ribbon on a loop, or take it off
      const i = whole(payload.loop, 6);
      if (i < 0) return fail('bad');
      if (terrace('ropes')) return terrace('ropes');
      if (!near(pos, ropeAt(i), 3.6)) return fail('too-far');
      if (p.marked.includes(i)) { p.marked = p.marked.filter((v) => v !== i); return { ok: true, off: true }; }
      if (p.marked.length >= 3) return fail('no-ribbons');
      p.marked.push(i);
      return { ok: true };
    }
    case 'pull': { // all three at once, and it never says which one was wrong
      if (terrace('ropes')) return terrace('ropes');
      if (!near(pos, ROPE_RACK.at, 5.5)) return fail('too-far');
      if (p.marked.length < 3) return fail('three-ribbons');
      if (jammed('ropes')) return jammed('ropes');
      if (p.marked.some((i) => LOOPS[g.loops[i].k].knotted)) return wrong('ropes', 'real-knot', 'honest knots pulled');
      p.pulled = [...p.marked];
      return finish('ropes');
    }

    // ----- Gerald -----
    case 'plate': {
      const i = whole(payload.saucer, SAUCERS.length);
      if (i < 0) return fail('bad');
      if (terrace('slug')) return terrace('slug');
      if (slugBusy(p, now)) return fail('walking');
      if (!near(pos, [SAUCERS[i][0], 0, SAUCERS[i][1]])) return fail('too-far');
      if (p.plates.includes(i)) { p.plates = p.plates.filter((v) => v !== i); return { ok: true, off: true }; }
      if (p.plates.length >= 4) return fail('no-mushrooms');
      p.plates.push(i);
      return { ok: true };
    }
    case 'breakfast': {
      if (terrace('slug')) return terrace('slug');
      if (slugBusy(p, now)) return fail('walking');
      if (!near(pos, [CLEARING.x1 - 0.9, 0, CLEARING.z1 + 0.2], 3.4)) return fail('too-far');
      if (p.plates.length < 4) return fail('four-mushrooms');
      const w = slugWalk(p.plates, g.gravel);
      p.slug = { path: w.path.map((q) => q.map((v) => Math.round(v * 100) / 100)), eaten: w.eaten, ok: w.ok, why: w.why, at: now, ms: Math.round((pathLength(w.path) / SLUG_SPEED) * 1000) + 900 };
      return { ok: true };
    }
    case 'pat': if (!near(pos, p.done.slug ? [SAUCERS[9][0], 0, SAUCERS[9][1]] : [GERALD[0], 0, GERALD[1]])) return fail('too-far'); p.pats++; return { ok: true, pats: p.pats };

    // ----- The canopy walk -----
    case 'wheel': {
      const i = whole(payload.wheel, 5), d = payload.dir === -1 ? -1 : 1;
      if (i < 0) return fail('bad');
      if (p.done.tops) return fail('already-done');
      if (!stairsOpen(p)) return fail('not-yet');
      if (!near(pos, TOP_LOCK) || pos[1] < DECK_Y) return fail('too-far');
      p.wheels[i] = (p.wheels[i] + d + MARKS.length) % MARKS.length;
      return { ok: true };
    }
    case 'try-gate': {
      if (p.done.tops) return fail('already-done');
      if (!stairsOpen(p)) return fail('not-yet');
      if (!near(pos, TOP_LOCK) || pos[1] < DECK_Y) return fail('too-far');
      if (jammed('tops')) return jammed('tops');
      return p.wheels.every((w, i) => MARKS[w] === g.tops[i]) ? finish('tops') : wrong('tops', 'marks-wrong', 'wrong marks at the gate');
    }
    case 'banner': {
      if (!p.done.tops) return fail('not-yet');
      if (!near(pos, BANNER_ROPE) || pos[1] < DECK_Y) return fail('too-far');
      p.won = true; p.hands = {}; room.escapedAt = now;
      return { ok: true, won: true };
    }

    // ----- Reading and hints -----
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
  const open = { board: true, posts: true, tracks: bridgeOpen(p), rings: bridgeOpen(p), plants: bridgeOpen(p), planks: bridgeOpen(p), ropes: doorOpen(p), slug: doorOpen(p), tops: stairsOpen(p) };
  if (p.done.tops) return p.won ? [] : ['banner'];
  return HINTS.map((h) => h.id).filter((k) => open[k] && !p.done[k]);
}

// ----- Jump ahead (tests and ?debug=1) -----
export function skipTo(room, stage, now = Date.now()) {
  const p = room.puzzle, g = p.game, order = ['trailhead', 'grove', 'terrace', 'canopy', 'banner', 'open'], n = order.indexOf(stage);
  if (n < 0) return false;
  if (n >= 1) { p.done.board = p.done.posts = true; p.board = [0, 1, 2, 3].map((i) => g.strips.indexOf(i)); p.posts = g.posts.map((arms, i) => arms.map((a) => dirTo(i, a.spot).dir)); }
  if (n >= 2) { for (const k of ['tracks', 'rings', 'plants', 'planks']) p.done[k] = true; p.log = g.mud.lines.map((l) => l.who); p.years = g.cores.map((c) => c[1]); p.beds = g.beds.map((k) => g.names[k]); p.lanes = plankAnswers(g.joists, g.piles)[0]; p.hands = {}; }
  if (n >= 3) { p.done.ropes = p.done.slug = true; p.slug = null; p.pulled = g.loops.map((l, i) => (LOOPS[l.k].knotted ? -1 : i)).filter((i) => i >= 0); p.marked = [...p.pulled]; p.plates = slugAnswers(g.gravel)[0]; }
  if (n >= 4) { p.done.tops = true; p.wheels = g.tops.map((k) => MARKS.indexOf(k)); }
  if (n >= 5) { p.won = true; room.escapedAt = now; }
  return true;
}
