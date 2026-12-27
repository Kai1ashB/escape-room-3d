// Next Stop, Sunrise (map 33): the rules the host runs. Pure logic, no DOM or Three.js, so every puzzle is unit tested
// (test/next-stop-sunrise.test.js). The story and puzzles are in design/maps/33-next-stop-sunrise.md; words in data.js.
//
// State (room.puzzle) is plain JSON, sent to everyone after each change:
//   game     how this game was shuffled (data.js shuffleGame)
//   dials    the four pictures by the lounge door
//   lifted   per dome: is it off? · picks: per course, which dish is on the order (null: none)
//   shoes    per pair: 'rack', a player's id, or the number of a door (0 to 4) · right: how many were right last time
//   turns    per tile of the heron, how many quarter turns it's off (0: right)
//   levers   the five switches · run: the light that was sent last { n, at, cells, stuck, end }
//   done     view, order, shoes, heron, route
import { shuffleGame, SPAWN, dialAt, domeAt, BELL, RACK, roomAt, MOSAIC, TILES, leverAt, GO, CORD, RUN, ride, arrives, NOTES } from './data.js';
import { common, fail, near, slip, whole } from '../easy-rules.js';
import { INTRO } from './intro.js';

export const info = Object.freeze({
  id: 'next-stop-sunrise',
  title: 'Next Stop, Sunrise',
  look: 'deco',
  difficulty: 5,
  minPlayers: 1,
  maxPlayers: 6,
  minutes: 25,
  intro: INTRO.seconds,
  blurb: 'A gentle one, alone or with friends. The last night of 1936, aboard the Golden Heron, a night train all in green lacquer and gold. The lady who built it plays a game every year: five cars, one puzzle in each, and whoever reaches the engine may pull the whistle and wake up the sun. Watch the snow go by, order dinner to the cent, and bring five pairs of shoes home. The sun will wait for you.',
});
export const HOLD_TARGETS = [];
export const ORDER = ['view', 'order', 'shoes', 'heron', 'route'];

export function createPuzzle(rand = Math.random) {
  const game = shuffleGame(rand);
  return {
    started: false, game, dials: [...game.dials], lifted: Array(9).fill(false), picks: [null, null, null], shoes: Array(5).fill('rack'), right: -1, tries: 0, turns: [...game.turns],
    levers: [false, false, false, false, false], run: null, done: { view: false, order: false, shoes: false, heron: false, route: false },
    read: {}, won: false, slips: {}, hints: {}, hintCount: 0,
  };
}
// which car the game is in: 0 the lounge ... 4 the engine, 5 the whistle
export const carNow = (p) => { const i = ORDER.findIndex((k) => !p.done[k]); return i < 0 ? 5 : i; };
export const total = (p) => p.picks.reduce((s, d, c) => s + (d === null ? 0 : p.game.prices[c][d]), 0);
export const holding = (p, id) => p.shoes.indexOf(id);

export function spawn(room, player) {
  const i = player.slot ?? room.players.size;
  player.rotationY = 0;
  return [SPAWN[0] + [0, -0.7, 0.7][i % 3], 1.6, SPAWN[1] + Math.floor((i % 6) / 3) * 0.95];
}
export function onJoin(room, player, now = Date.now()) { if (!room.puzzle.started) { room.puzzle.started = true; room.startedAt = now; } }
export function onLeave(room, id) { const i = holding(room.puzzle, id); if (i >= 0) room.puzzle.shoes[i] = 'rack'; }
export function availableHints(p) { return p.won ? [] : [[...ORDER, 'whistle'][carNow(p)]]; }

export function act(room, id, action, payload, now = Date.now()) {
  const p = room.puzzle, g = p.game, me = room.players.get(id), car = carNow(p);
  payload ??= {};
  if (!me) return fail('unknown-player');
  const pos = me.position, shared = common(p, pos, action, payload, { notes: NOTES, open: availableHints });
  if (shared) return shared;
  if (p.won) return fail('finished');
  const inCar = (n) => (car > n ? fail('already-done') : car < n ? fail('not-yet') : null), back = payload.dir === -1 ? -1 : 1;
  switch (action) {
    case 'dial': {
      const k = whole(payload.dial, 4); if (k < 0) return fail('bad');
      const no = inCar(0); if (no) return no;
      if (!near(pos, dialAt(k))) return fail('too-far');
      p.dials[k] = (p.dials[k] + back + 6) % 6;
      if (p.dials.every((v, i) => v === g.marks[i])) p.done.view = true;
      return { ok: true };
    }
    case 'dome': {
      const i = whole(payload.dome, 9); if (i < 0) return fail('bad');
      const no = inCar(1); if (no) return no;
      if (!near(pos, domeAt(i))) return fail('too-far');
      if (!p.lifted[i]) { p.lifted[i] = true; return { ok: true, lifted: true }; }
      const c = Math.floor(g.domes[i] / 3), d = g.domes[i] % 3;
      p.picks[c] = p.picks[c] === d ? null : d;
      return { ok: true, picked: p.picks[c] === d };
    }
    case 'bell': {
      const no = inCar(1); if (no) return no;
      if (!near(pos, BELL)) return fail('too-far');
      if (p.picks.some((d) => d === null)) return fail('need-three');
      if (total(p) !== g.bill) { slip(p, 'dinners sent back'); return fail('order-wrong', { changed: true, total: total(p) }); }
      p.done.order = true;
      return { ok: true };
    }
    case 'take-shoes': {
      const i = whole(payload.pair, 5); if (i < 0) return fail('bad');
      const no = inCar(2); if (no) return no;
      if (!near(pos, RACK)) return fail('too-far');
      if (holding(p, id) >= 0) return fail('hands-full');
      if (p.shoes[i] !== 'rack') return fail('someone-else');
      p.shoes[i] = id;
      return { ok: true, pair: i };
    }
    case 'door': { // leave what you carry at a door, take what's there, or trade the two
      const d = whole(payload.door, 5); if (d < 0) return fail('bad');
      const no = inCar(2); if (no) return no;
      if (!near(pos, roomAt(d))) return fail('too-far');
      const mine = holding(p, id), there = p.shoes.indexOf(d);
      if (mine < 0 && there < 0) return fail('empty-handed');
      if (there >= 0) p.shoes[there] = id;
      if (mine >= 0) p.shoes[mine] = d;
      p.right = -1;
      if (p.shoes.every((v) => Number.isInteger(v))) {
        p.right = p.shoes.filter((v, i) => g.seat[v] === i).length; p.tries++;
        if (p.right === 5) p.done.shoes = true; else slip(p, 'mixed-up shoes');
      }
      return { ok: true, left: mine >= 0, right: p.right };
    }
    case 'put-back': {
      const mine = holding(p, id); if (mine < 0) return fail('empty-handed');
      p.shoes[mine] = 'rack';
      return { ok: true };
    }
    case 'turn': {
      const i = whole(payload.tile, TILES * TILES); if (i < 0) return fail('bad');
      const no = inCar(3); if (no) return no;
      if (!near(pos, MOSAIC, 3.9)) return fail('too-far');
      p.turns[i] = (p.turns[i] + back + 4) % 4;
      if (p.turns.every((t) => t === 0)) p.done.heron = true;
      return { ok: true };
    }
    case 'lever': {
      const k = whole(payload.lever, 5); if (k < 0) return fail('bad');
      const no = inCar(4); if (no) return no;
      if (!near(pos, leverAt(k))) return fail('too-far');
      if (p.run && now < p.run.at + RUN) return fail('running');
      p.levers[k] = !p.levers[k];
      return { ok: true, on: p.levers[k] };
    }
    case 'go': {
      const no = inCar(4); if (no) return no;
      if (!near(pos, GO)) return fail('too-far');
      if (p.run && now < p.run.at + RUN) return fail('running');
      const r = ride(g.track, p.levers);
      p.run = { n: (p.run?.n ?? 0) + 1, at: now, cells: r.cells, stuck: r.stuck, end: r.stuck < 0 ? g.track.ends[r.cells.at(-1)] : -1 };
      if (arrives(g.track, p.levers)) { p.done.route = true; p.routeAt = now; } else slip(p, 'test lights that got lost');
      return { ok: true };
    }
    case 'whistle':
      if (!near(pos, CORD)) return fail('too-far');
      if (car < 5) return fail('route-first');
      if (now < p.run.at + RUN) return fail('running');
      p.won = true; room.escapedAt = now;
      return { ok: true, won: true };
  }
  return fail('unknown-action');
}

// ----- Jump ahead (tests and ?debug=1) -----
export const STAGES = ['lounge', 'dining', 'sleeper', 'gallery', 'cab', 'whistle', 'sunrise'];
export function skipTo(room, stage, now = Date.now()) {
  const p = room.puzzle, g = p.game, n = STAGES.indexOf(stage);
  if (n < 0) return false;
  if (n >= 1) { p.dials = [...g.marks]; p.done.view = true; }
  if (n >= 2) { p.lifted.fill(true); p.picks = [...g.pick]; p.done.order = true; }
  if (n >= 3) { p.shoes = p.shoes.map((_, i) => g.seat.indexOf(i)); p.right = 5; p.done.shoes = true; }
  if (n >= 4) { p.turns.fill(0); p.done.heron = true; }
  if (n >= 5) { p.levers = [...solutionOf(g.track)]; const r = ride(g.track, p.levers); p.run = { n: 1, at: now - RUN, cells: r.cells, stuck: -1, end: 0 }; p.done.route = true; p.routeAt = now - RUN; }
  if (n >= 6) { p.won = true; room.escapedAt = now; }
  return true;
}
function solutionOf(track) { for (let n = 0; n < 32; n++) { const on = [0, 1, 2, 3, 4].map((k) => Boolean(n & (1 << k))); if (arrives(track, on)) return on; } return []; }
