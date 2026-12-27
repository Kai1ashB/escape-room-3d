// Take With Tea (map 23): the rules the host runs. Pure logic, no DOM or Three.js, so every puzzle is unit
// tested (test/take-with-tea.test.js). The story and puzzles are in design/maps/23-take-with-tea.md; the
// places, the shuffling and the words are in data.js.
//
// State (room.puzzle) is plain JSON, sent to everybody after each change:
//   game     how this game was shuffled (data.js shuffleGame)
//   done     cards, candor, feather, thin, study, antidote, proper: what's finished
//   tray     the corner turned down on each of the four cards, or null
//   engines  what's in each engine: { it: a flask, at: since when, back } or null
//   known    known[e][x]: what engine e makes of essence x, or null: the notebook's table
//   walls    0: the engine faces the laboratory, 1: the parlor; turned: when each last moved
//   seam     the bookcases stand open; sash: the study's hidden door stands open
//   things   the eight things in the parlor, 0 or 1 (data.js THINGS)
//   effects  { [player]: { kind, until } }: who's full of what
//   found    what somebody with Candor has written down (data.js TRUTHS); labels: the shelf's labels were read
//   hands    what each player carries: { flask } { bottle } { cup }
//   pym      { state: 'out' | 'looking' | 'fetching' | 'done', at, why }
//   jam      per job: nobody can guess again until then
import {
  shuffleGame, SPAWN, sitting, CRISP, CORNERS, COOK_MS, DRUMS, POTIONS, EFFECT_MS, GALLERY, STUDY, LATCH, THINGS, PYM, NOTES, TRUTHS, HINTS, FOND, ESSENCES, ENGINES, jarAt, engineAt, urnAt, bottleAt, leverAt, turnsFor, upsetThings, walk,
} from './data.js';
import { INTRO } from './intro.js';

export const info = Object.freeze({
  id: 'take-with-tea',
  title: 'Take With Tea',
  look: 'gaslight',
  difficulty: 8.5,
  minPlayers: 2,
  maxPlayers: 6,
  minutes: 65,
  intro: INTRO.seconds,
  blurb: 'London, a foggy evening in 1886. Dr. Philippa Thistlewood has drunk her own potion and turned into a teapot. She\'s perfectly well, she\'s furious, and she\'s getting cold. You\'re her new assistants. Find the laboratory behind the books, learn what four peculiar engines make of a Yawn or a Storm, brew yourselves honest, weightless and thin as air, and bring her back. And do it before Lady Pym calls, who must find a parlor. Just a parlor.',
});

export const HOLD_TARGETS = [];
export const JAM_MS = 10000; // after a wrong answer; twice that after the second for the same job, three times from the third on
export const JOB_IDS = ['cards', 'candor', 'feather', 'thin', 'study', 'antidote', 'proper'];
export const LONGEST = 8; // engines one flask can go through

export function createPuzzle(rand = Math.random) {
  const game = shuffleGame(rand);
  return {
    started: false, game,
    done: Object.fromEntries(JOB_IDS.map((k) => [k, false])),
    tray: [null, null, null, null],
    engines: [null, null, null, null], known: [0, 1, 2, 3].map(() => Array(6).fill(null)), runs: 0,
    walls: [0, 0, 0, 0], turned: [0, 0, 0, 0], pulls: 0,
    seam: false, sash: false,
    things: [...game.start], effects: {}, found: {}, labels: false,
    hands: {}, pym: { state: 'out', at: 0, why: null }, calls: 0,
    jam: {}, wrongs: {}, read: {}, pats: {}, cups: 0,
    won: false, slips: {}, hints: {}, hintCount: 0,
  };
}

const fail = (reason, extra) => ({ ok: false, reason, ...extra });
const near = (pos, at, reach = 3.2) => Boolean(pos) && Math.hypot(pos[0] - at[0], pos[2] - at[2]) <= reach && Math.abs(pos[1] - 1.6 - at[1]) < 2.6;
const slip = (p, what) => { p.slips[what] = (p.slips[what] ?? 0) + 1; };
const whole = (v, n) => (Number.isInteger(v) && v >= 0 && v < n ? v : -1);

export const potionsReady = (p) => p.done.candor && p.done.feather && p.done.thin;
export const stageOf = (p) => (p.won ? 'won' : !p.done.cards ? 'parlor' : !potionsReady(p) ? 'works' : !p.done.antidote ? 'undo' : 'company');
export const effectOf = (p, id, now) => { const e = p.effects[id]; return e && now < e.until ? e.kind : null; };
export const cooked = (p, e, now) => Boolean(p.engines[e]) && now >= p.engines[e].at + COOK_MS;
export const inStudy = (pos) => Boolean(pos) && pos[0] > STUDY.x0 - 0.1 && pos[2] < STUDY.z1 + 0.2 && pos[2] > STUDY.z0 - 0.2;
export const bottleOut = (p, i) => Object.values(p.hands).some((h) => h.bottle === i);
export const wrongThings = (p) => THINGS.filter((_, i) => p.things[i] !== p.game.rules[i]).length;

// ----- Joining and leaving -----
export function spawn(room, player) {
  const [x, z] = SPAWN[(player.slot ?? room.players.size) % SPAWN.length];
  player.rotationY = 0; // looking up the parlor, at the bookcases
  return [x, 1.6, z];
}
export function onJoin(room, player, now = Date.now()) {
  if (!room.puzzle.started && room.players.size >= info.minPlayers) { room.puzzle.started = true; room.startedAt = now; }
}
export function onLeave(room, id) { delete room.puzzle.hands[id]; delete room.puzzle.effects[id]; }

// ----- What a parlor should look like -----
// The first thing Lady Pym would notice: [what, how many], or null if it's just a parlor
export function improper(room, now) {
  const p = room.puzzle, all = [...room.players.values()];
  const walls = p.walls.filter(Boolean).length, glowing = all.filter((q) => effectOf(p, q.id, now)).length, holding = all.filter((q) => p.hands[q.id]).length;
  const up = all.filter((q) => !q.position || sitting(q.position) < 0).length;
  if (walls) return ['panels', walls];
  if (p.seam) return ['seam', 1];
  if (p.sash) return ['hum', 1];
  if (glowing) return ['glow', glowing];
  if (holding) return ['hands', holding];
  if (up) return ['seats', up];
  const n = wrongThings(p);
  return n ? ['things', n] : null;
}
export const seated = (room) => room.players.size > 0 && [...room.players.values()].every((q) => q.position && sitting(q.position) >= 0);

// Things that happen by themselves: potions wear off, and Lady Pym comes and goes
function settle(room, now) {
  const p = room.puzzle;
  let changed = false;
  for (const [id, e] of Object.entries(p.effects)) if (now >= e.until) { delete p.effects[id]; changed = true; }
  if (!p.done.antidote || p.won) return changed;
  const y = p.pym;
  if (y.state === 'fetching' && now >= y.at + PYM.fetch) { y.state = 'out'; y.at = now; room.satAt = null; changed = true; }
  if (y.state === 'out') {
    if (!seated(room)) room.satAt = null;
    else if (!room.satAt) room.satAt = now;
    else if (now - room.satAt >= PYM.calm) { p.pym = { state: 'looking', at: now, why: null }; p.calls++; changed = true; }
  } else if (y.state === 'looking' && now >= y.at + PYM.look) {
    const why = improper(room, now);
    if (why) { p.pym = { state: 'fetching', at: now, why }; room.satAt = null; slip(p, 'trips to fetch the spectacles'); } else { p.pym = { state: 'done', at: now, why: null }; p.done.proper = true; p.won = true; p.effects = {}; p.hands = {}; room.escapedAt = now; }
    changed = true;
  }
  return changed;
}

// ---------- Actions ----------
export function act(room, id, action, payload = {}, now = Date.now()) {
  const p = room.puzzle, moved = settle(room, now);
  const res = p.won && !['hint', 'pat', 'read'].includes(action) ? fail('finished') : doAct(room, id, action, payload ?? {}, now);
  if (moved) res.changed = true;
  return res;
}

const HANDLESS = ['tick', 'read', 'find', 'sober', 'hint', 'put-away', 'glasses']; // what somebody who's Thin Air can still do
function doAct(room, id, action, payload, now) {
  const p = room.puzzle, g = p.game, me = room.players.get(id);
  if (!me) return fail('unknown-player');
  if (!p.started && !['read', 'pat', 'tick'].includes(action)) return fail('need-two');
  const pos = me.position, hand = p.hands[id], am = effectOf(p, id, now), side = pos && pos[2] > 0 ? 1 : 0;
  const finish = (k, extra) => { p.done[k] = true; return { ok: true, job: k, ...extra }; };
  const jammed = (k) => (now < (p.jam[k] ?? 0) ? fail('jammed', { left: Math.ceil((p.jam[k] - now) / 1000) }) : null);
  const wrong = (k, reason, what, extra) => { p.wrongs[k] = (p.wrongs[k] ?? 0) + 1; p.jam[k] = now + JAM_MS * Math.min(3, p.wrongs[k]); slip(p, what); return fail(reason, { changed: true, ...extra }); };
  if (am === 'thin' && !HANDLESS.includes(action)) return fail('thin');
  switch (action) {
    case 'tick': return fail('tick'); // (settle already ran)

    // ----- Crisp's tray -----
    case 'fold': { // turn a corner of one card down, or the same one up again
      const c = whole(payload.card, 4), k = whole(payload.corner, CORNERS.length);
      if (c < 0 || k < 0) return fail('bad');
      if (p.done.cards) return fail('already-done');
      p.tray[c] = p.tray[c] === k ? null : k;
      return { ok: true };
    }
    case 'tray': { // hand it to Crisp
      if (p.done.cards) return fail('already-done');
      if (!near(pos, CRISP)) return fail('too-far');
      if (p.tray.includes(null)) return fail('cards-missing');
      const no = jammed('cards'); if (no) return no;
      if (!p.tray.every((k, i) => k === g.code[g.cards[i].why])) return wrong('cards', 'cards-wrong', 'cards with the wrong corner');
      p.seam = true;
      return finish('cards');
    }

    // ----- The Works -----
    case 'fill': {
      const x = whole(payload.x, ESSENCES.length);
      if (x < 0) return fail('bad');
      if (hand && !hand.flask) return fail('hands-full');
      if (!near(pos, jarAt(x))) return fail('too-far');
      p.hands[id] = { flask: { start: x, now: x, road: [] } };
      return { ok: true };
    }
    case 'load': {
      const e = whole(payload.e, 4);
      if (e < 0) return fail('bad');
      if (!hand || hand.cup !== undefined) return fail('need-flask');
      if (p.walls[e] !== side) return fail('other-side');
      if (!near(pos, engineAt(e, side))) return fail('too-far');
      if (p.engines[e]) return fail('engine-full');
      const b = hand.bottle !== undefined ? g.shelf[hand.bottle] : null, f = b ? { start: b.x, now: b.x, road: [], old: true } : hand.flask, backward = side === 1;
      if (b?.flat) { const no = jammed('flat'); if (no) return no; delete p.hands[id]; return wrong('flat', 'flat', 'bottles gone flat', { e }); }
      if (f.road.length >= LONGEST) return fail('tired');
      const to = backward ? g.perms[e].indexOf(f.now) : g.perms[e][f.now];
      p.engines[e] = { it: { ...f, now: to, road: [...f.road, [e, backward ? 1 : 0]] }, was: f.now, back: backward, at: now };
      delete p.hands[id];
      p.runs++;
      return { ok: true, e };
    }
    case 'take': {
      const e = whole(payload.e, 4), q = p.engines[e];
      if (!q) return fail('engine-empty');
      if (hand) return fail('hands-full');
      if (p.walls[e] !== side) return fail('other-side');
      if (!near(pos, engineAt(e, side))) return fail('too-far');
      if (!cooked(p, e, now)) return fail('cooking', { left: Math.ceil((q.at + COOK_MS - now) / 1000) });
      const [a, b] = q.back ? [q.it.now, q.was] : [q.was, q.it.now], fresh = p.known[e][a] === null;
      p.known[e][a] = b;
      p.engines[e] = null;
      p.hands[id] = { flask: q.it };
      return { ok: true, e, from: q.was, to: q.it.now, back: q.back, fresh };
    }
    case 'urn': { // a finished brew goes in; a cup comes out
      const i = whole(payload.i, POTIONS.length);
      if (i < 0) return fail('bad');
      const k = POTIONS[i].id;
      if (!near(pos, urnAt(i))) return fail('too-far');
      if (p.done[k]) {
        if (k === 'antidote') return fail('for-the-doctor');
        if (hand) return fail(hand.cup === i ? 'have-cup' : 'hands-full');
        p.hands[id] = { cup: i };
        return { ok: true, cup: i };
      }
      if (!hand) return fail('urn-empty', { i });
      if (!hand.flask) return fail('need-flask');
      const no = jammed(k); if (no) return no;
      const f = hand.flask, straight = f.road.every(([, b]) => b === 0), steps = f.road.map(([e]) => e);
      if (k === 'antidote') {
        const want = [...g.drank.order].reverse();
        if (!f.old) return fail('not-old');
        if (f.road.length < 4) return fail('not-home');
        delete p.hands[id];
        if (!(f.road.every(([, b]) => b === 1) && steps.join() === want.join() && f.start === g.drank.end)) return wrong(k, 'antidote-wrong', 'antidotes that weren\'t');
        p.things = upsetThings(g);
        p.pym = { state: 'out', at: now, why: null };
        return finish(k);
      }
      const r = g.recipes[k], good = !f.old && straight && f.start === r.start && steps.join() === r.steps.join();
      delete p.hands[id];
      if (!good) return wrong(k, 'brew-wrong', 'brews down the sink', { i, end: f.now === r.end });
      return finish(k, { i });
    }

    // ----- Potions -----
    case 'drink': {
      if (hand?.cup === undefined) return fail('no-cup');
      delete p.hands[id];
      p.effects[id] = { kind: POTIONS[hand.cup].id, until: now + EFFECT_MS };
      p.cups++;
      return { ok: true, kind: POTIONS[hand.cup].id };
    }
    case 'sober': // pull yourself together
      if (!p.effects[id]) return fail('sober');
      { const kind = p.effects[id].kind; delete p.effects[id]; return { ok: true, kind }; }
    case 'put-away':
      if (!hand) return fail('empty-handed');
      delete p.hands[id];
      return { ok: true, was: hand };
    case 'find': { // write down something only Candor shows
      if (!TRUTHS.includes(payload.what)) return fail('bad');
      if (am !== 'candor') return fail('need-candor');
      const fresh = !p.found[payload.what];
      p.found[payload.what] = true;
      return { ok: true, fresh };
    }
    case 'glasses': { // the opera glasses: labels for anybody sober, contents for somebody with Candor
      const k = am === 'candor' ? 'shelf' : 'labels', fresh = k === 'shelf' ? !p.found.shelf : !p.labels;
      if (k === 'shelf') p.found.shelf = true; else p.labels = true;
      return { ok: true, fresh };
    }

    // ----- The high shelf -----
    case 'bottle': {
      const i = whole(payload.i, g.shelf.length);
      if (i < 0) return fail('bad');
      if (!pos || pos[1] < GALLERY.y + 0.5) return fail('too-high');
      if (!near(pos, bottleAt(i))) return fail('too-far');
      if (hand) return fail('hands-full');
      if (bottleOut(p, i)) return fail('someone-else');
      p.hands[id] = { bottle: i };
      return { ok: true };
    }

    // ----- The study -----
    case 'latch': {
      if (!inStudy(pos)) return fail('from-inside');
      if (!near(pos, LATCH)) return fail('too-far');
      const first = !p.done.study;
      p.sash = !p.sash; p.done.study = true;
      return { ok: true, open: p.sash, ...(first ? { job: 'study' } : {}) };
    }
    case 'lever': {
      const i = whole(payload.i, 4);
      if (i < 0) return fail('bad');
      if (!inStudy(pos) || !near(pos, leverAt(i))) return fail('too-far');
      if (p.turned.some((t) => now - t < 1300)) return fail('turning');
      const which = [];
      DRUMS.forEach((_, e) => { if (g.levers[i] & (1 << e)) { p.walls[e] ^= 1; p.turned[e] = now; which.push(e); } });
      p.pulls++;
      return { ok: true, i, which };
    }

    // ----- Company -----
    case 'seam':
      if (!p.done.cards) return fail('locked');
      if (!near(pos, [Math.max(-2, Math.min(2, pos?.[0] ?? 0)), 1, 0], 3.6)) return fail('too-far'); // either case, shut or slid aside
      p.seam = !p.seam;
      return { ok: true, open: p.seam };
    case 'thing': {
      const i = whole(payload.i, THINGS.length);
      if (i < 0) return fail('bad');
      if (!near(pos, THINGS[i].at)) return fail('too-far');
      if (p.pym.state === 'looking') return fail('looking');
      p.things[i] ^= 1;
      return { ok: true, i, now: p.things[i] };
    }

    // ----- For everybody -----
    case 'read': {
      if (!Object.hasOwn(NOTES, payload.note)) return fail('bad');
      if (am === 'candor') return fail('blank');
      const fresh = !p.read[payload.note];
      p.read[payload.note] = true;
      return { ok: true, fresh };
    }
    case 'pat': {
      if (!Object.hasOwn(FOND, payload.who) && payload.who !== 'doctor') return fail('bad');
      p.pats[payload.who] = (p.pats[payload.who] ?? 0) + 1;
      return { ok: true, who: payload.who, n: p.pats[payload.who] };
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

// Which hints can be asked for right now
export function availableHints(p) {
  if (p.won) return [];
  if (!p.done.cards) return ['cards'];
  if (p.done.antidote) return ['company'];
  const open = [];
  if (!p.done.candor) open.push('candor');
  else {
    if (!TRUTHS.filter((k) => k !== 'shelf').every((k) => p.found[k])) open.push('ink');
    if (!p.done.feather) open.push('feather');
    if (!p.done.thin) open.push('thin'); else if (!p.done.study || !turnsAll(p)) open.push('study');
    if (p.done.feather || p.done.thin) open.push('drank');
    if (p.done.feather) open.push('shelf');
    if (p.done.feather && p.done.thin) open.push('antidote');
  }
  return HINTS.map((h) => h.id).filter((k) => open.includes(k));
}
const turnsAll = (p) => p.walls.every(Boolean);

// Test helper: jump to a chapter with everything before it finished ('works', 'candid', 'undo', 'antidote', 'company')
export function skipTo(room, stage, now = Date.now()) {
  const p = room.puzzle, order = ['parlor', 'works', 'candid', 'undo', 'antidote', 'company'], at = order.indexOf(stage), past = (k) => at >= order.indexOf(k);
  if (at < 0) return;
  p.started = true;
  room.startedAt ??= now;
  if (past('works')) { p.tray = p.game.cards.map((c) => p.game.code[c.why]); p.done.cards = true; p.seam = true; for (const k of ['letter', 'manners', 'diary']) p.read[k] = true; }
  if (past('candid')) { p.done.candor = true; p.read.candor = p.read.works = true; walk(p.game.perms, p.game.recipes.candor.start, p.game.recipes.candor.steps).forEach((x, k, w) => { if (k < 2) p.known[p.game.recipes.candor.steps[k]][x] = w[k + 1]; }); }
  if (past('undo')) { p.done.feather = p.done.thin = true; p.read.feather = p.read.thin = true; p.found.feather = p.found.thin = true; }
  if (past('antidote')) { p.done.study = p.sash = true; p.walls = [1, 1, 1, 1]; for (const k of TRUTHS) p.found[k] = true; p.labels = true; p.read.ledger = p.read.night = p.read.study = true; p.known = p.game.perms.map((a) => [...a]); }
  if (past('company')) { p.done.antidote = true; p.things = upsetThings(p.game); p.pym = { state: 'out', at: now, why: null }; }
}
export { turnsFor };
