// Kapow! (map 14): the rules the host runs. Pure logic, no DOM or Three.js, so every puzzle is
// unit tested (test/kapow.test.js). The story and puzzles are in design/maps/14-kapow.md; the
// places and words are in data.js.
//
// State (room.puzzle) is plain JSON, sent to everyone after each change:
//   items[id]    where each thing is: 'on:<target>' (a sound effect stuck on something),
//                'striker' (the OW! on the High Striker's bell), 'tank' (the POW, out of the
//                Hush-O-Matic), 'park' (the Pier Pass by the tree), 'hush' (the earmuffs, on the
//                Professor), 'p:<player>', 'ground' (with ground[id] = [x, y, z]) or null
//   gate         the funfair's turnstile took the Pier Pass
//   elevator         the elevator's password is in; dialTries: wrong ones
//   levers       the levers pulled so far, in order; leverWrong: resets
//   reversed     the Hush-O-Matic is reversed (every sound goes home, Marigold flies up)
//   muffs        the Professor has his earmuffs on
//   won          KAPOW!
import { checkDrop } from '../../drop-rules.js';
import {
  ITEMS, TARGETS, START_SFX, NEAR, LADDER_TOP, TURNSTILE, DIAL, PASSWORD, ANSWER, LEVER_COLORS, LETTY, HUSH, TANK,
  STRIKER, DECK_Y, roomAt, HINTS, PAGE_MINUTES,
} from './data.js';
import { INTRO } from './intro.js';

export const info = Object.freeze({
  id: 'kapow',
  title: 'Kapow!',
  look: 'comic',
  difficulty: 7,
  minPlayers: 2,
  maxPlayers: 6,
  minutes: 45,
  intro: INTRO.seconds,
  blurb: 'You answered the ad in The Mighty Marigold #50: SIDEKICKS WANTED. ZWOOP, you\'re in the comic. Professor Hush vacuumed every sound effect out of Bright City, Marigold\'s POW and WHOOSH too, and the leftovers landed on the wrong things. Peel them off, stick them back, read a silent comic strip and KAPOW the Hush-O-Matic before the issue runs out of pages.',
});

export const HOLD_TARGETS = [];
export const LEVER_JAM = 20; // seconds the Hush-O-Matic coughs after a wrong order, before the levers work again

// Eye positions in Marigold's clubhouse, facing east (the door)
const SPAWNS = [[-15, -9], [-15, -7], [-13.5, -10], [-13.5, -6], [-12, -9.5], [-12, -6.5]].map(([x, z]) => ({ at: [x, 1.6, z], yaw: -Math.PI / 2 }));

export function createPuzzle() {
  const items = { ow: 'striker', pow: null, pass: null, earmuffs: null };
  for (const [target, sfx] of Object.entries(START_SFX)) items[sfx] = `on:${target}`;
  for (const id of Object.keys(ITEMS)) if (!(id in items)) items[id] = null;
  return {
    started: false,
    items,
    ground: {},
    gate: false,
    elevator: false,
    dialTries: 0,
    levers: [],
    leverWrong: 0,
    leverJam: 0, // the levers are stuck until this (host ms)
    reversed: false,
    reversedAt: null,
    muffs: false,
    swaps: 0,
    won: false,
    wonPages: 0,
    hints: {},
    hintCount: 0,
  };
}

const fail = (reason, extra) => ({ ok: false, reason, ...extra });
const holder = (id) => `p:${id}`;
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const r2 = (n) => Math.round(n * 100) / 100;
export const heldBy = (p, id) => Object.keys(p.items).find((k) => p.items[k] === holder(id)) ?? null;
// The sound effect a thing wears right now (or null)
export const wearing = (p, target) => Object.keys(p.items).find((k) => p.items[k] === `on:${target}`) ?? null;
export const isRight = (p, target) => wearing(p, target) === TARGETS[target].right;
export const doorOpen = (p) => isRight(p, 'door');
export const ladderUp = (p) => isRight(p, 'bell');
export const powered = (p) => isRight(p, 'windmill');
export const cleanDial = (p) => isRight(p, 'hydrant');
export const bouncy = (p) => isRight(p, 'trampoline');
export const catDown = (p) => isRight(p, 'cat');
export const pageNumber = (room, now) => (room.startedAt ? Math.floor(Math.max(0, now - room.startedAt) / 60000 / PAGE_MINUTES) + 1 : 1);

// Which puzzles Letty can help with right now
export function availableHints(p) {
  const open = {
    door: !doorOpen(p),
    loop: doorOpen(p) && !(ladderUp(p) && powered(p) && catDown(p)),
    pass: catDown(p) && !p.gate,
    funfair: p.gate && !(bouncy(p) && cleanDial(p) && isRight(p, 'bubble')),
    elevator: doorOpen(p) && !p.elevator,
    manual: p.elevator && !p.reversed,
    kapow: p.reversed && !p.won,
  };
  return HINTS.filter((h) => open[h.id]).map((h) => h.id);
}

// ---------- Joining and leaving ----------
export function spawn(room, player) {
  const others = [...room.players.values()].filter((o) => o.id !== player.id).length;
  const s = SPAWNS[others % SPAWNS.length];
  player.rotationY = s.yaw;
  return [...s.at];
}
export function onJoin(room, player, now = Date.now()) {
  const p = room.puzzle;
  if (!p.started && room.players.size >= info.minPlayers) {
    p.started = true;
    room.startedAt = now;
  }
}
// A leaving sidekick puts down what they carry
export function onLeave(room, id, player) {
  const p = room.puzzle;
  const pos = player?.position ?? [-13, 1.6, -8];
  for (const [item, where] of Object.entries(p.items)) {
    if (where !== holder(id)) continue;
    p.items[item] = 'ground';
    p.ground[item] = groundAt(pos);
  }
}
// on the ground where you stand (up the ladder or on the High Striker's deck: at its foot)
function groundAt(eye) {
  const [x, y, z] = eye;
  if (y > 2.6) return flat(eye, STRIKER) < 3 ? [r2(STRIKER[0] - 1.6), 0, r2(STRIKER[2] + 1.6)] : [r2(LADDER_TOP[0] + 1.2), 0, r2(LADDER_TOP[2] + 1.2)];
  return [r2(x), 0, r2(z)];
}

// Can this player reach that thing from where they stand?
function reachable(p, target, pos) {
  if (!pos) return true;
  const t = TARGETS[target];
  if (flat(pos, t.at) > t.reach) return false;
  if (target === 'cat') return ladderUp(p) && pos[1] > 3.2; // only from the ladder truck's basket
  if (target === 'marigold') return p.reversed && roomAt(pos) === 'zeppelin';
  return true;
}

// ---------- Actions ----------
export function act(room, id, action, payload = {}, now = Date.now()) {
  const p = room.puzzle;
  if (p.won && action !== 'hint') return fail('finished');
  const me = room.players.get(id);
  const pos = me?.position;
  const far = (at, reach = NEAR) => Boolean(pos) && flat(pos, at) > reach;
  const carrying = heldBy(p, id);
  switch (action) {
    // ----- Sound effects: peel one off, stick one on (swapping) -----
    case 'peel': {
      const target = String(payload.target);
      if (!TARGETS[target]) return fail('no-such-thing');
      if (carrying) return fail('hands-full', { carrying });
      const sfx = wearing(p, target);
      if (!sfx) return fail('nothing-on');
      if (isRight(p, target)) return fail('keeps-it');
      if (!reachable(p, target, pos)) return fail(target === 'cat' && !ladderUp(p) ? 'too-high' : 'too-far');
      p.items[sfx] = holder(id);
      return { ok: true, target, sfx };
    }
    case 'stick': {
      const target = String(payload.target);
      const t = TARGETS[target];
      if (!t) return fail('no-such-thing');
      if (!carrying || !ITEMS[carrying].sfx) return fail('no-sfx');
      if (isRight(p, target)) return fail('keeps-it');
      if (!reachable(p, target, pos)) return fail(target === 'cat' && !ladderUp(p) ? 'too-high' : target === 'marigold' && !p.reversed ? 'no-marigold' : 'too-far');
      if (target === 'marigold') {
        if (carrying !== 'pow') return fail('not-pow');
        if (!p.muffs) return fail('wake');
        p.items.pow = 'on:marigold';
        p.won = true;
        p.wonPages = pageNumber(room, now);
        room.escapedAt = now;
        return { ok: true, target, sfx: 'pow', fixed: true, won: true };
      }
      if (target === 'bubble' && carrying !== 'ow') return fail('not-a-thought');
      const old = wearing(p, target);
      p.items[carrying] = `on:${target}`;
      if (old) p.items[old] = holder(id);
      p.swaps++;
      const fixed = carrying === t.right;
      // Kitbag comes down with Marigold's Pier Pass in her collar
      if (fixed && target === 'cat' && p.items.pass == null && !p.gate) p.items.pass = 'park';
      return { ok: true, target, sfx: carrying, got: old, fixed };
    }

    // ----- Carrying things (one each) -----
    case 'take': {
      const item = String(payload.item);
      if (!(item in p.items)) return fail('no-such-item');
      if (carrying) return fail('hands-full', { carrying });
      const at = String(p.items[item]);
      if (!['striker', 'tank', 'park', 'ground'].includes(at)) return fail('cant-take');
      if (at === 'striker' && pos && (pos[1] < DECK_Y + 0.8 || flat(pos, STRIKER) > 3)) return fail('too-high');
      if (at === 'park' && far([-13.8, 0, 6.2], 3)) return fail('too-far');
      if (at === 'tank' && far(TANK, 4.1)) return fail('too-far'); // (from any side of the machine)
      p.items[item] = holder(id);
      delete p.ground[item];
      return { ok: true, item };
    }
    case 'drop': {
      if (!carrying) return fail('empty-handed');
      p.items[carrying] = 'ground';
      p.ground[carrying] = checkDrop(payload.at, pos) ?? groundAt(pos ?? [-13, 1.6, -8]);
      return { ok: true, item: carrying };
    }

    // ----- The funfair's turnstile -----
    case 'gate': {
      if (p.gate) return { ok: true };
      if (carrying !== 'pass') return fail('no-pass');
      if (far(TURNSTILE, 4.3)) return fail('too-far');
      p.gate = true;
      p.items.pass = null;
      return { ok: true, fresh: true };
    }

    // ----- Letty's earmuffs -----
    case 'letty': {
      if (p.items.earmuffs != null) return fail('given');
      if (carrying) return fail('hands-full', { carrying });
      if (far(LETTY, 3.2)) return fail('too-far');
      p.items.earmuffs = holder(id);
      return { ok: true, item: 'earmuffs' };
    }

    // ----- The elevator's letter dial -----
    case 'password': {
      if (p.elevator) return { ok: true };
      if (far(DIAL, 3.3)) return fail('too-far');
      if (!powered(p)) return fail('no-power');
      if (!cleanDial(p)) return fail('goo');
      const word = String(payload.word ?? '').toUpperCase().replace(/[^A-Z]/g, '');
      if (word !== PASSWORD) { p.dialTries++; return fail('wrong-word', { changed: true }); }
      p.elevator = true;
      return { ok: true, fresh: true };
    }

    // ----- The Hush-O-Matic's levers -----
    case 'lever': {
      if (p.reversed) return { ok: true };
      const color = String(payload.color);
      if (!LEVER_COLORS.includes(color)) return fail('no-such-lever');
      if (pos && roomAt(pos) !== 'zeppelin') return fail('too-far');
      if (now < p.leverJam) return fail('lever-jam', { left: p.leverJam - now });
      if (p.levers.includes(color)) return fail('lever-down');
      p.levers.push(color);
      // it only judges all four together, so the order can't be felt out one lever at a time
      if (p.levers.length === ANSWER.length && p.levers.some((c, i) => c !== ANSWER[i])) {
        p.levers = [];
        p.leverWrong++;
        p.leverJam = now + LEVER_JAM * 1000;
        return fail('pfft', { changed: true, color, left: LEVER_JAM * 1000 });
      }
      if (p.levers.length < ANSWER.length) return { ok: true, color, step: p.levers.length };
      // reversed: every sound goes home, the POW pops out, Marigold flies up
      p.reversed = true;
      p.reversedAt = now;
      for (const [target, t] of Object.entries(TARGETS)) {
        if (target === 'marigold') continue;
        if (!isRight(p, target)) {
          const old = wearing(p, target);
          if (old) { p.items[old] = 'ground'; p.ground[old] = [r2(t.at[0]), 0, r2(t.at[2] + 0.8)]; }
          p.items[t.right] = `on:${target}`;
          delete p.ground[t.right];
        }
      }
      if (p.items.pass == null && !p.gate) p.items.pass = 'park';
      p.items.pow = 'tank';
      return { ok: true, color, step: ANSWER.length, reversed: true };
    }

    // ----- The Professor's earmuffs -----
    case 'muffs': {
      if (p.muffs) return { ok: true };
      if (carrying !== 'earmuffs') return fail('no-muffs');
      if (pos && (roomAt(pos) !== 'zeppelin' || flat(pos, HUSH) > 4.2)) return fail('too-far');
      p.muffs = true;
      p.items.earmuffs = 'hush';
      return { ok: true, fresh: true };
    }

    case 'hint': {
      const puzzle = String(payload.puzzle);
      if (!availableHints(p).includes(puzzle) && !(p.hints[puzzle] > 0)) return fail('no-hint');
      const used = p.hints[puzzle] ?? 0;
      if (used >= 3) return { ok: true, puzzle, level: 3 };
      p.hints[puzzle] = used + 1;
      p.hintCount++;
      return { ok: true, puzzle, level: used + 1 };
    }
  }
  return fail('unknown-action');
}

// ---------- Testing aid: jump to a later point with everything before it done ----------
// stage: 'out' (the clubhouse door open), 'city' (every sound in the city fixed, the pass used and
// the OW! in the bubble), 'zeppelin' (the elevator's password in too), 'reversed' (the levers too)
export function skipTo(room, stage, now = Date.now()) {
  const p = room.puzzle;
  p.started = true;
  room.startedAt = room.startedAt ?? now;
  const fix = (target) => {
    const t = TARGETS[target];
    const old = wearing(p, target);
    if (old && old !== t.right) p.items[old] = null;
    p.items[t.right] = `on:${target}`;
  };
  fix('door'); fix('phone');
  if (stage === 'out') return;
  for (const t of ['bell', 'windmill', 'cat', 'trampoline', 'hydrant', 'bubble']) fix(t);
  for (const k of Object.keys(START_SFX)) { const right = TARGETS[k].right; p.items[right] = `on:${k}`; }
  p.items.ow = 'on:bubble';
  p.gate = true; p.items.pass = null;
  if (stage === 'city') return;
  p.elevator = true;
  if (stage === 'zeppelin') return;
  p.levers = [...ANSWER]; p.reversed = true; p.reversedAt = now; p.items.pow = 'tank';
}
