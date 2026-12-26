// Back by Noon (map 26): the rules the host runs. Pure logic, no DOM or Three.js, so every puzzle is unit tested
// (test/back-by-noon.test.js). The story is in design/maps/26-back-by-noon.md; the square, the shuffling and what
// forty years do to a town, a tree and a horseshoe are in data.js, the words in words.js.
//
// State (room.puzzle) is plain JSON, sent to everybody after each change. Only choices are stored; what became
// of them in the later years is always worked out from them (data.js history, pears, keepsakes):
//   game     how this game was shuffled (data.js shuffleGame)
//   done     arch [three], key, wagon, path, proof, win; when: the time each was
//   lots     the signs of 1907 as they hang (null: somebody has it); town: the last eight that hung there together
//   wave     { n, e, at, what }: the last time somebody changed something, in which year; clock: how often
//   hold     { [player]: { k: 'sign', t, from } | { k: 'wheel' } | { k: 'keep', y } } (things don't go through arches)
//   roll     the plots chalked so far; path: the last path that reached the tower door
//   keeps    where the keepsake of 1907, 1947 and 1987 was hidden; cuts: the buds snipped in each of those years
//   poses    { [player]: { k, at } }: their last emote; shot: a picture being taken; photos: which three are done
//   perch    { [player]: where in the pear they sit }; champ: it held everybody
//   route    which box Dot ticked; noon: { phase, rung, at, tries, lost }; pull: { [player]: { e, at } }
//   known    per year, the version of history somebody last saw there; facts, habits: what people told you
//   jam      per job: nobody can guess again until then
import {
  shuffleGame, SPAWN, SIGNPOST, eraOf, local, ARCHES, SPOTS, PUMP, WAGON, WHEEL, DOT, PIP, PEAR, COUNTER, PLACES, KEEPER, ROPE, PHOTOS, DOOR, CAST, TREE, WAYS, STROKES, STROKE_MS, FADE,
  history, waysOf, openWay, shopPoint, keepsakes, allKept, keepWays, pears, tipKeys, SNIPS, canReach, perchAt, twigAt, castOf, pullers, isEdge, isTower, beside, cellMid, pathOK, census, SHOP, CELL,
} from './data.js';
import { HINTS, NOTES } from './words.js';
import { INTRO } from './intro.js';

export const info = Object.freeze({
  id: 'back-by-noon',
  title: 'Back by Noon',
  look: 'postcard',
  difficulty: 9,
  minPlayers: 3,
  maxPlayers: 8,
  minutes: 75,
  intro: INTRO.seconds,
  blurb: 'The town of Noon gets paved over today, at noon. You can\'t stop it in 2027, but there are three brass arches on the square, and through them you can see 1907, 1947 and 1987. Hang the right shop sign over the right door and watch a hundred and twenty years change their mind. There are three ways to save the town. Everybody has to be back by the twelfth stroke.',
});

export const JAM_MS = 10000; // after a wrong answer; twice that after the second for the same job, three times from the third on
export const SETTLE_MS = 6000, SHOT_MS = 4000, POSE_MS = 5000, PULL_MS = 900, SPOT_R = 1.1;

export function createPuzzle(rand = Math.random) {
  const game = shuffleGame(rand);
  return {
    game, done: { arch: [false, false, false], key: false, wagon: false, path: false, proof: false, win: false }, when: {},
    dug: [], lots: [...game.town.start], town: [...game.town.start], version: 1, wave: { n: 0, e: 0, at: 0, what: '' }, clock: 0,
    hold: {}, wheel: [...WHEEL], roll: [], path: null,
    keeps: [null, null, null], cuts: [[], [], []], perch: {}, champ: false,
    poses: {}, shot: null, photos: [false, false, false], last: null,
    route: null, noon: { phase: 'wait', rung: [], at: 0, tries: 0, lost: null }, pull: {},
    known: [null, null, null, null], facts: {}, habits: {}, heard: {},
    news: { n: 0, k: '', by: null }, jam: {}, wrongs: {}, read: {}, hints: {}, hintCount: 0, won: false,
  };
}

const fail = (reason, extra) => ({ ok: false, reason, ...extra });
const whole = (v, n) => (Number.isInteger(v) && v >= 0 && v < n ? v : -1);
const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const tell = (p, k, by = null, extra = {}) => { p.news = { n: p.news.n + 1, k, by, ...extra }; };
export const crew = (room) => Math.max(1, Math.min(info.maxPlayers, room.players.size ?? room.players.length));
// What became of the town (kept, because it's asked for a lot)
let memo = { key: '', v: null };
export function past(p) {
  const key = p.town.join() + p.game.town.rules.foe.join() + p.game.town.rules.ad.join();
  if (memo.key !== key) { const h = history(p.town, p.game.town.rules); memo = { key, v: { ...h, ways: waysOf(h.years) } }; }
  return memo.v;
}
export const chain = (p) => { const { years, ways } = past(p); return ways.four < 0 ? null : years.map((y) => y[ways.four]); };
export const pearAlive = (p, e) => e === 0 || [1, 2, 3].slice(0, e).every((y) => [0, 1].some((i) => past(p).years[y][i] === 3));
export const kept = (p) => { const c = chain(p); return c ? keepsakes(c, p.game.town.habits, p.keeps) : null; };
// Has everything for this box on Dot's form been done?
export function ready(p, way) {
  const { ways } = past(p);
  if (!openWay(ways, way)) return false;
  if (way === 'four') return allKept(chain(p), p.game.town.habits, p.keeps);
  return way === 'promise' ? p.photos.every(Boolean) : p.champ;
}
export const pathOpen = (p, e) => e === 0 || Boolean(p.path && pathOK(p.path, p.game.green.things[e]));
export const stageOf = (p) => (p.won ? 'won' : p.noon.phase !== 'wait' ? 'noon' : p.done.wagon ? 'town' : p.done.arch.some(Boolean) ? 'years' : 'start');
export const strokeAt = (n, now) => (n.phase === 'strike' ? Math.min(STROKES, Math.floor((now - n.at) / STROKE_MS) + 1) : 0);
export const settling = (p, now) => p.wave.n > 0 && now < p.wave.at + SETTLE_MS;
export const need = (room) => Math.min(3, crew(room)); // how many the pear has to carry
export const fadeOf = (room, k) => FADE[k] * (crew(room) < 3 ? 3 : 1);

function change(p, e, what, now) { p.version++; p.clock++; p.wave = { n: p.wave.n + 1, e, at: now, what }; }
const holderOf = (p, k) => Object.keys(p.hold).find((id) => p.hold[id].k === k) ?? null;
const heldYear = (h) => (h.k === 'keep' ? h.y : 0);

// What somebody was carrying stays in its own year
function putBack(p, id) {
  const h = p.hold[id];
  if (!h) return false;
  delete p.hold[id];
  if (h.k === 'sign') p.lots[p.lots[h.from] === null ? h.from : p.lots.indexOf(null)] = h.t;
  if (h.k === 'wheel') { p.wheel = [...WHEEL]; p.roll = []; }
  return true;
}
// All eight hang: from here on it's history
function rewrite(p, now) {
  if (p.lots.includes(null) || p.lots.every((t, i) => t === p.town[i])) return false;
  const was = JSON.stringify(chain(p)), lot = past(p).ways.four;
  p.town = [...p.lots];
  change(p, 0, 'lots', now);
  if (JSON.stringify(chain(p)) !== was || past(p).ways.four !== lot) { p.keeps = [null, null, null]; for (const [id, h] of Object.entries(p.hold)) if (h.k === 'keep') delete p.hold[id]; }
  if (!openWay(past(p).ways, 'pear')) { p.champ = false; p.perch = {}; }
  return true;
}

// ---------- Actions ----------
export function act(room, id, action, payload = {}, now = Date.now()) {
  const p = room.puzzle, settled = settle(room, now);
  const res = p.won && !['hint', 'read', 'tick'].includes(action) ? fail('finished') : doAct(room, id, action, payload ?? {}, now);
  if (settled) res.changed = true;
  return res;
}

function doAct(room, id, action, payload, now) {
  const p = room.puzzle, g = p.game, me = room.players.get(id);
  if (action === 'tick') return fail('tick');
  if (!me) return fail('bad');
  const e = eraOf(me.position[0]), here = local(me.position), at = [here[0], here[2]], held = p.hold[id];
  const near = (spot, r = 3.3) => gap(at, spot) < r;
  const jammed = (k) => (now < (p.jam[k] ?? 0) ? fail('jammed', { wait: Math.ceil((p.jam[k] - now) / 1000) }) : null);
  const wrong = (k, reason, extra) => { const n = (p.wrongs[k] = (p.wrongs[k] ?? 0) + 1); p.jam[k] = now + JAM_MS * Math.min(3, n); return { ok: false, reason, changed: true, wait: (JAM_MS * Math.min(3, n)) / 1000, ...extra }; };
  const finish = (k, extra) => { p.done[k] = true; p.when[k] = now; return { ok: true, ...extra }; };
  const year = (y) => (e === y ? null : fail('wrong-year'));
  const { years, why, ways } = past(p);

  switch (action) {
    // ----- 2027: which year is this? -----
    case 'card': {
      const a = whole(payload.a, 3), c = whole(payload.c, g.cards.cards.length);
      if (a < 0 || c < 0) return fail('bad');
      if (e !== 3) return fail('wrong-year');
      if (p.done.arch[a]) return fail('already-done');
      if (!near(ARCHES[a].at, 5.2)) return fail('too-far');
      const no = jammed('card'); if (no) return no;
      if (g.cards.right[ARCHES[a].to[3]] !== c) return wrong('card', 'wrong-card', { a });
      p.done.arch[a] = true; p.when[`arch${a}`] = now;
      return { ok: true, a, c };
    }

    // ----- 1907: what Pip buried -----
    case 'dig': {
      const i = whole(payload.i, SPOTS.length);
      if (i < 0) return fail('bad');
      const y = year(0); if (y) return y;
      if (p.done.key) return fail('already-done');
      if (!near(SPOTS[i], 3.3)) return fail('too-far');
      if (p.dug.includes(i)) return fail('dug');
      const no = jammed('dig'); if (no) return no;
      p.dug = [...p.dug, i];
      if (i !== g.key.spot) return wrong('dig', 'wrong-spot', { i });
      change(p, 0, 'key', now);
      return finish('key', { i });
    }
    case 'wagon': {
      const y = year(0); if (y) return y;
      if (p.done.wagon) return fail('already-done');
      if (!near(WAGON, 4.9)) return fail('too-far');
      if (!p.done.key) return fail('locked');
      return finish('wagon');
    }

    // ----- 1907: the eight lots -----
    case 'sign': {
      const k = whole(payload.k, 8);
      if (k < 0) return fail('bad');
      const y = year(0); if (y) return y;
      if (!p.done.wagon) return fail('nailed');
      if (p.done.proof) return fail('signed');
      if (!near(shopPoint(k, ...SIGNPOST), 3.5)) return fail('too-far');
      if (settling(p, now) && p.wave.e === 0) return fail('settling', { wait: Math.ceil((p.wave.at + SETTLE_MS - now) / 1000) });
      if (held && held.k !== 'sign') return fail('hands-full');
      const was = p.lots[k];
      if (!held) { if (was === null) return fail('empty'); p.hold[id] = { k: 'sign', t: was, from: k }; p.lots[k] = null; return { ok: true, k, took: was }; }
      p.lots[k] = held.t; delete p.hold[id];
      if (was !== null) p.hold[id] = { k: 'sign', t: was, from: k };
      return { ok: true, k, hung: held.t, took: was, history: rewrite(p, now) };
    }

    // ----- 1907: the keeper's path -----
    case 'wheel': {
      const y = year(0); if (y) return y;
      if (held) return fail('hands-full');
      if (!p.done.wagon) return fail('locked');
      if (p.noon.phase !== 'wait') return fail('signed');
      if (holderOf(p, 'wheel')) return fail('taken');
      if (!near(p.wheel)) return fail('too-far');
      p.hold[id] = { k: 'wheel' }; p.roll = [];
      return { ok: true };
    }
    // whatever you're carrying: the wheel stays where you stand, a sign goes back up, a keepsake back on the counter
    case 'drop': {
      if (!held) return fail('empty');
      if (held.k === 'wheel') { delete p.hold[id]; p.wheel = wheelSpot(p, at); const wiped = p.roll.length > 0; p.roll = []; return { ok: true, k: 'wheel', wiped, home: p.wheel[0] === WHEEL[0] && p.wheel[1] === WHEEL[1] }; }
      putBack(p, id); rewrite(p, now);
      return { ok: true, k: held.k };
    }
    case 'roll': {
      const c = whole(payload.c, 81);
      if (c < 0 || isTower(c)) return fail('bad');
      if (held?.k !== 'wheel' || e !== 0) return fail('no-wheel');
      if (gap(at, cellMid(c)) > 1.9) return fail('too-far');
      const roll = p.roll, last = roll.at(-1);
      if (!roll.length) { if (!isEdge(c)) return fail('from-edge'); p.roll = [c]; return { ok: true, c }; }
      if (c === last && payload.fresh !== true) return fail('same');
      if (c === roll.at(-2) && payload.fresh !== true) { p.roll = roll.slice(0, -1); return { ok: true, c, back: true }; }
      // walked off the green and came back somewhere else: that's a new start
      if (isEdge(c) && (payload.fresh === true || (!roll.includes(c) && gap(cellMid(c), cellMid(last)) > CELL * 1.6))) { p.roll = [c]; return { ok: true, c, fresh: true }; }
      if (!beside(c, last) || roll.includes(c)) return fail('gap');
      if (roll.length >= g.green.chalk) return fail('no-chalk');
      p.roll = [...roll, c];
      if (c !== DOOR) return { ok: true, c };
      p.path = p.roll; p.roll = [];
      change(p, 0, 'path', now);
      const open = [1, 2, 3].map((y) => pathOpen(p, y));
      p.done.path = open.every(Boolean); if (p.done.path) { p.when.path = now; delete p.hold[id]; p.wheel = [...WHEEL]; } // done with it: back to the wagon
      startNoon(p);
      return { ok: true, c, laid: true, open };
    }

    // ----- People who know things -----
    case 'ask': {
      if (!near(PIP[e], 3.4)) return fail('too-far');
      const fresh = [];
      if (e > 0) {
        if (!p.heard[`key${e}`]) { p.heard[`key${e}`] = true; fresh.push('key'); }
        for (const w of why[e]) if (w) { const k = w[0] === 'lonely' ? 'lonely' : `${w[0]}${w[1]}`; if (!p.facts[k]) { p.facts[k] = true; fresh.push(k); } }
      }
      return { ok: true, e, fresh };
    }
    case 'keeper': {
      const k = whole(payload.k, 8);
      if (k < 0) return fail('bad');
      if (!near(shopPoint(k, ...KEEPER), 3.6)) return fail('too-far');
      const t = years[e][k];
      if (t < 0) return fail('empty');
      const fresh = e > 0 && !p.habits[t];
      if (e > 0) p.habits[t] = true;
      return { ok: true, k, t, e, fresh };
    }

    // ----- The Four Lives -----
    case 'keepsake': { // off the counter, or back out of the place it's in, in its own year
      if (p.done.proof) return fail('signed');
      if (ways.four < 0 || !ways.alive || e > 2) return fail('empty');
      if (!near(shopPoint(ways.four, ...COUNTER), 4.4)) return fail('too-far');
      if (held) return fail('hands-full');
      if (Object.values(p.hold).some((h) => h.k === 'keep' && h.y === e)) return fail('taken');
      const from = p.keeps[e];
      p.hold[id] = { k: 'keep', y: e };
      if (from !== null) { p.keeps = p.keeps.map((q, i) => (i === e ? null : q)); change(p, e, 'keep', now); }
      return { ok: true, y: e, from };
    }
    case 'hide': {
      const place = whole(payload.place, PLACES.length);
      if (place < 0) return fail('bad');
      if (held?.k !== 'keep' || held.y !== e || ways.four < 0) return fail('empty');
      if (!near(shopPoint(ways.four, ...PLACES[place].at), 3.4)) return fail('too-far');
      if (kept(p)[e].some((q, j) => j < e && q === place)) return fail('full');
      delete p.hold[id];
      p.keeps = p.keeps.map((q, i) => (i === e ? place : q));
      change(p, e, 'keep', now);
      return { ok: true, y: e, place };
    }

    // ----- The Champion Pear -----
    case 'snip': {
      const c = whole(payload.c, TREE.w * TREE.h);
      if (c < 0 || e > 2) return fail('bad');
      if (!p.done.wagon) return fail('locked');
      if (p.done.proof) return fail('signed');
      if (!near(PEAR, 6.5)) return fail('too-far');
      if (!pearAlive(p, e)) return fail('stump');
      const tips = tipKeys(pears(p.cuts)[e]), cuts = p.cuts[e].filter((k) => tips.includes(k));
      if (!tips.includes(c)) return fail('bad');
      const off = cuts.includes(c);
      if (!off && cuts.length >= SNIPS) return fail('enough');
      p.cuts = p.cuts.map((l, y) => (y === e ? (off ? cuts.filter((k) => k !== c) : [...cuts, c]) : l));
      p.champ = false; p.perch = {};
      change(p, e, 'pear', now);
      return { ok: true, e, c, off };
    }
    case 'climb': {
      const c = whole(payload.c, TREE.w * TREE.h);
      const y = year(3); if (y) return y;
      if (!openWay(ways, 'pear')) return fail('stump');
      if (held) return fail('hands-full');
      const from = p.perch[id] ?? null, cells = pears(p.cuts)[3].cells;
      if (from === null && !near(PEAR, 6.5)) return fail('too-far');
      if (from === c || !canReach(cells, from, c)) return fail('out-of-reach');
      p.perch[id] = c; (room.climbed ??= {})[id] = now;
      return { ok: true, c, at: perchAt(c) };
    }

    // ----- The Promise -----
    case 'shoot': {
      if (e > 2) return fail('wrong-year');
      if (!openWay(ways, 'promise')) return fail('no-camera');
      if (p.photos[e]) return fail('already-done');
      if (!near(PHOTOS[e].from)) return fail('too-far');
      if (p.shot) return fail('busy');
      if (castOf([...room.players.keys()], e).includes(id)) return fail('in-it');
      const no = jammed('photo'); if (no) return no;
      p.shot = { e, by: id, at: now };
      return { ok: true, e };
    }

    // ----- Dot, and noon -----
    case 'form': {
      const way = String(payload.way);
      if (!WAYS.includes(way)) return fail('bad');
      const y = year(3); if (y) return y;
      if (!near(DOT, 3.4)) return fail('too-far');
      if (p.done.proof) return fail('already-done');
      if (!ready(p, way)) return fail('not-yet');
      p.route = way;
      for (const h of Object.keys(p.hold)) if (p.hold[h].k !== 'wheel') putBack(p, h);
      p.lots = [...p.town];
      finish('proof'); startNoon(p);
      return { ok: true, way };
    }
    case 'rope-start': {
      if (gap(at, ROPE) > 3) return fail('too-far');
      if (p.noon.phase === 'strike') return fail('striking');
      if (held) return fail('hands-full');
      p.pull[id] = { e, at: now };
      return { ok: true, e };
    }
    case 'rope-stop': { if (!p.pull[id]) return fail('empty'); delete p.pull[id]; return { ok: true }; }

    // ----- Reading and hints -----
    case 'read': {
      const k = String(payload.note);
      if (!NOTES[k]) return fail('bad');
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

// where the wheel ends up when it's put down: never in or around the tower, where it would stand in the only door
const wheelSpot = (p, at) => (p.noon.phase !== 'wait' || Math.max(Math.abs(at[0]), Math.abs(at[1])) < 3.6 ? [...WHEEL] : at.map((v) => Math.max(-15, Math.min(15, v))));
function startNoon(p) { if (p.noon.phase === 'wait' && p.done.proof && p.done.path) { const who = holderOf(p, 'wheel'); if (who) delete p.hold[who]; p.wheel = [...WHEEL]; p.noon = { ...p.noon, phase: 'ring', rung: [] }; tell(p, 'noon'); } }

// Emotes (keys 1 to 8) are how you pose for a picture
export function onEmote(room, id, emote, now = Date.now()) {
  const p = room.puzzle;
  if (!room.players.has(id) || p.won || !openWay(past(p).ways, 'promise') || p.photos.every(Boolean)) return false;
  p.poses[id] = { k: emote, at: now };
  return true;
}

// Which hints can be asked for right now
export function availableHints(p) {
  const st = stageOf(p), { ways } = past(p);
  if (st === 'won') return [];
  if (st === 'noon') return ['noon'];
  const out = [];
  if (!p.done.arch.every(Boolean)) out.push('cards');
  if (st === 'start') return out;
  if (!p.done.wagon) return [...out, 'key'];
  if (!p.done.path) out.push('path');
  if (!p.done.proof) { const open = WAYS.filter((w) => openWay(ways, w)); out.push('lots', ...open); }
  return out;
}
export { HINTS };

// ---------- Joining and leaving ----------
export function spawn(room, player) {
  const [x, z] = SPAWN[(player.slot ?? room.players.size) % SPAWN.length];
  player.rotationY = 0;
  return [x + 600, 1.6, z];
}
export function onJoin(room, player, now = Date.now()) { room.startedAt ??= now; }
export function onLeave(room, id) {
  const p = room.puzzle;
  putBack(p, id); rewrite(p, Date.now());
  delete p.perch[id]; delete p.pull[id]; delete p.poses[id];
  if (p.shot) p.shot = null; // (who's in the picture changes)
}

// ---------- What happens by itself ----------
function settle(room, now) {
  const p = room.puzzle, g = p.game;
  if (p.won) return false;
  let changed = false;
  const ids = [...room.players.keys()], who = ids.map((id) => { const q = room.players.get(id).position; return { id, e: eraOf(q[0]), at: local(q) }; });
  for (const { id, e, at } of who) {
    // things stay in their own year
    if (p.hold[id] && heldYear(p.hold[id]) !== e) { putBack(p, id); rewrite(p, now); tell(p, 'stayed', id); changed = true; }
    if (p.known[e] !== p.version && (e > 0 || p.done.arch.some(Boolean))) { p.known[e] = p.version; changed = true; }
    // (on their way up: where they stand takes a moment to get here)
    if (p.perch[id] !== undefined && now - (room.climbed?.[id] ?? 0) > 1500) { const [x, y, z] = perchAt(p.perch[id]); if (e !== 3 || Math.abs(at[0] - x) > 0.9 || at[1] - 1.6 < y - 0.7 || Math.abs(at[2] - z) > 0.9) { delete p.perch[id]; changed = true; } }
    if (p.pull[id] && (p.pull[id].e !== e || gap([at[0], at[2]], ROPE) > 3.3)) { delete p.pull[id]; changed = true; }
  }
  // the pear holds everybody
  if (!p.champ && openWay(past(p).ways, 'pear')) {
    const sat = g.pear.marks.filter((m) => Object.values(p.perch).includes(m)).length, cells = new Set(pears(p.cuts)[3].cells.map((c) => c[0]));
    if (sat >= need(room) && g.pear.panes.every((m) => !cells.has(m)) && g.pear.marks.every((m) => cells.has(m))) { p.champ = true; p.when.champ = now; tell(p, 'champ'); changed = true; }
  }
  if (p.shot && now >= p.shot.at + SHOT_MS) { develop(room, now); changed = true; }
  if (p.noon.phase === 'ring') changed = ringing(room, who, now) || changed;
  if (p.noon.phase === 'strike' && now >= p.noon.at + (STROKES - 1) * STROKE_MS) {
    const lost = who.filter((q) => q.e !== 3).map((q) => q.e);
    changed = true;
    if (lost.length) { p.noon = { phase: 'ring', rung: [], at: now, tries: p.noon.tries + 1, lost }; tell(p, 'late'); }
    else { p.done.win = true; p.when.win = now; p.won = true; room.escapedAt = now; tell(p, 'win'); }
    p.pull = {};
  }
  return changed;
}

// Click. Was it the same picture?
function develop(room, now) {
  const p = room.puzzle, { e, by, at } = p.shot, plan = p.game.photos[e], cast = castOf([...room.players.keys()], e);
  const got = cast.map((id, i) => {
    const q = room.players.get(id), pose = p.poses[id], l = local(q.position), spot = PHOTOS[e].spots[plan.spots[i]];
    return { id, there: eraOf(q.position[0]) === e && gap([l[0], l[2]], spot) <= SPOT_R, pose: Boolean(pose && pose.k === plan.poses[i] && pose.at > at - 1500 && pose.at <= now) };
  });
  p.shot = null;
  const good = got.every((q) => q.there && q.pose);
  p.last = { e, got, at: now, good };
  if (good) { p.photos = p.photos.map((v, i) => v || i === e); p.when[`photo${e}`] = now; p.wrongs.photo = 0; tell(p, 'photo', by, { e }); } else { p.jam.photo = now + 3000; tell(p, 'blurry', by, { e }); }
}

// The bell, oldest year first, each before the last one has faded
function ringing(room, who, now) {
  const p = room.puzzle, n = p.noon;
  if (n.rung.length && now > n.rung.at(-1) + fadeOf(room, n.rung.length - 1)) { p.noon = { ...n, rung: [] }; tell(p, 'faded'); return true; }
  for (let e = 0; e < 4; e++) {
    const on = who.filter((q) => p.pull[q.id]?.e === e && now >= p.pull[q.id].at + PULL_MS);
    if (on.length < pullers(who.length, e)) continue;
    for (const q of on) delete p.pull[q.id];
    if (e !== n.rung.length) { p.noon = { ...n, rung: [] }; tell(p, 'order', on[0].id, { e }); return true; }
    const rung = [...n.rung, now];
    p.noon = rung.length === 4 ? { ...n, phase: 'strike', rung, at: now, lost: null } : { ...n, rung, lost: null };
    tell(p, 'rung', on[0].id, { e });
    if (rung.length === 4) for (const h of Object.keys(p.hold)) putBack(p, h);
    return true;
  }
  return false;
}

// ---------- Test helper: jump to a chapter with everything before it finished ----------
export const STAGES = ['start', 'years', 'town', 'four', 'promise', 'pear', 'noon', 'noon-four', 'noon-pear'];
export function townFor(p, way) { const keep = { four: [], promise: [], pear: [] }; census(p.game.town.signs, p.game.town.rules, keep); const open = (a) => waysOf(history(a, p.game.town.rules).years).open; return keep[way].sort((a, b) => open(b) - open(a))[0]; }
export function skipTo(room, stage, now = Date.now()) {
  const p = room.puzzle, at = STAGES.indexOf(stage), set = (k) => { if (!p.done[k]) { p.done[k] = true; p.when[k] = now; } };
  if (at < 0) return;
  room.startedAt ??= now;
  if (at >= 1) { p.done.arch = [true, true, true]; for (const k of ['letter', 'timeline', 'rack', 'rules']) p.read[k] = true; }
  if (at >= 2) { set('key'); set('wagon'); p.dug = [p.game.key.spot]; for (const e of [1, 2, 3]) p.heard[`key${e}`] = true; }
  if (at < 3) return;
  const way = { four: 'four', promise: 'promise', pear: 'pear', noon: 'promise', 'noon-four': 'four', 'noon-pear': 'pear' }[stage];
  p.hold = {}; p.town = townFor(p, way); p.lots = [...p.town]; change(p, 0, 'lots', now - SETTLE_MS);
  if (at < 6) return;
  if (way === 'four') p.keeps = keepWays(chain(p), p.game.town.habits)[0];
  if (way === 'pear') { p.cuts = p.game.pear.cuts; p.champ = true; }
  if (way === 'promise') p.photos = [true, true, true];
  p.path = p.game.green.way; set('path'); p.route = way; set('proof'); startNoon(p);
}
export { PUMP, twigAt, SHOP, CAST };
