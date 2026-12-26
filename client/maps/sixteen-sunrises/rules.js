// Sixteen Sunrises (map 19): the rules the host runs. Pure logic, no DOM or Three.js, so every
// puzzle is unit tested (test/sixteen-sunrises.test.js). The story and the puzzles are in
// design/maps/19-sixteen-sunrises.md; the places, answers and words are in data.js.
//
// State (room.puzzle) is plain JSON, sent to everyone after each change:
//   phase    'roll' (locked in the Quarters) | 'wake' (six systems) | 'trim' | 'catch' | 'berth'
//            | 'hatch' | 'home'
//   numbers  player -> the number on their back; called: player -> true
//   crew     the most people there have been (more people, a little more power)
//   awake    module -> true: awake
//   done     system -> true: put right
//   beds     bunk -> whose name card is on it; hands: player -> the card they carry
//   view     what's to be seen from each side of the station; puffs: thrusters fired since the last
//            swing back; turn: { k, at } the last quarter turn, 'back' when the gyros did it
//   crates   crate -> its cell in the net
//   bean     { path: cells from the pot on, bumped }
//   wire     the clips the heater wire is on, in order; wireBy: who clipped it last
//   call     { i, at, on: modules that were awake } while one is coming in; heard: call -> 12 booleans
//   collar   the three rings, as last set
//   grips    handle -> the player holding it; level: since when the ball has been in the middle
//   arm      three joints, each { from, to, at }: moving from one setting to another since then
//   lock     { side: 'in' | 'out', at }: which airlock door is open, and since when
import * as D from './data.js';
import { INTRO } from './intro.js';

export const info = Object.freeze({
  id: 'sixteen-sunrises',
  title: 'Sixteen Sunrises',
  look: 'orbit',
  difficulty: 9.5,
  minPlayers: 3,
  maxPlayers: 10,
  minutes: 100,
  intro: INTRO.seconds,
  blurb: 'Your first morning on Station Heron, and something bumped the big SLEEP button. In one orbit a capsule comes by with Odile aboard, who designed every bolt of this place and has never once been up to see it. Float through twelve modules on three decks, share out what little power there is, turn the whole station the right way up, go outside for a walk, and catch her with the robot arm.',
});

export const HOLD_TARGETS = [];

export function createPuzzle() {
  return {
    phase: 'roll',
    numbers: {},
    called: {},
    crew: 0,
    awake: Object.fromEntries(D.MODULE_IDS.map((k) => [k, k === 'power'])),
    done: Object.fromEntries(D.SYSTEM_IDS.map((k) => [k, false])),
    beds: Object.fromEntries(D.BUNKS.map((b) => [b.id, null])),
    hands: {},
    view: { ...D.TUMBLED },
    puffs: [],
    turn: { k: null, at: 0 },
    crates: Object.fromEntries(D.CRATES.map((c) => [c.id, [...c.start]])),
    pushes: 0,
    bean: { path: [[...D.BEAN_START]], bumped: 0 },
    wire: [D.WIRE_START],
    wireBy: null,
    call: null,
    heard: D.CALLS.map(() => Array(12).fill(false)),
    collar: [0, 0, 0],
    collarJam: 0,
    grips: {},
    level: null,
    arm: D.ARM.parked.map((v) => ({ from: v, to: v, at: 0 })),
    snareJam: 0,
    lock: { side: 'in', at: 0 },
    read: {},
    poked: 0,
    won: false,
    slips: {},
    hints: {},
    hintCount: 0,
  };
}

const fail = (reason, extra) => ({ ok: false, reason, ...extra });
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const near = (pos, at, reach = 3.4) => Boolean(pos) && dist(pos, at) <= reach;
const slip = (p, what) => { p.slips[what] = (p.slips[what] ?? 0) + 1; };
const whole = (v, n) => (Number.isInteger(v) && v >= 0 && v < n ? v : -1);
const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);

// ----- Power -----
export const powerMade = (p) => D.baseKw(p.crew) + D.SYSTEMS.reduce((n, [k, , kw]) => n + (p.done[k] ? kw : 0), 0);
export const powerUsed = (p) => D.MODULES.reduce((n, m) => n + (p.awake[m.id] ? m.cost : 0), 0);
export const powerLeft = (p) => powerMade(p) - powerUsed(p);
export const floatsIn = (p, id) => !id || D.MODULE[id].floats === true || !p.awake[id];
export const doneCount = (p) => D.SYSTEM_IDS.filter((k) => p.done[k]).length;

// ----- The arm -----
const speed = (p) => (p.phase === 'berth' ? D.RATE.berth : D.RATE.catch);
export function armNow(p, now) { // the three joints' settings right now (they take time to get there)
  return p.arm.map((j) => { const go = Math.max(0, now - j.at) / 1000 * speed(p), d = j.to - j.from; return Math.abs(d) <= go ? j.to : j.from + Math.sign(d) * go; });
}
export const armTarget = (p, now) => (p.phase === 'catch' ? D.pinNow(now) : D.DOCKED);
export function gauges(p, now) { const h = D.handOf(armNow(p, now)), t = armTarget(p, now); return h.map((v, i) => v - t[i]); } // [reach, height, side]
const armStill = (p, now) => armNow(p, now).every((v, i) => v === p.arm[i].to);

// ----- The airlock: one door at a time -----
export const lockOpen = (p, side, now) => p.lock.side === side && now - p.lock.at >= D.LOCK_MS;

// ----- The trim -----
export const ballAt = (p, people) => D.balance(people, Object.keys(p.grips).map(Number));
function checkTrim(room, now) {
  const p = room.puzzle;
  if (p.phase !== 'trim') return null;
  const level = room.players.size > 0 && Object.keys(p.grips).length > 0 && ballAt(p, room.players.size).every((v) => v === 0);
  if (!level) { if (p.level === null) return null; p.level = null; return 'off'; }
  if (p.level === null) { p.level = now; return 'level'; }
  if (now - p.level < D.TRIM_MS) return null;
  p.level = null; p.grips = {}; p.phase = 'catch';
  return 'done';
}

// ----- The party line -----
function endCall(p, now) {
  if (!p.call || now - p.call.at < D.CALL_MS) return false;
  p.call = null;
  return true;
}

// ----- Joining and leaving -----
export function spawn(room, player) {
  const s = D.SPAWNS[(player.slot ?? room.players.size) % D.SPAWNS.length];
  player.rotationY = s.yaw;
  return [s.at[0], s.at[1] + 1.6, s.at[2]];
}
export function onJoin(room, player, now = Date.now()) {
  const p = room.puzzle;
  if (!room.startedAt && room.players.size >= info.minPlayers) room.startedAt = now;
  p.numbers[player.id] = D.backNumber(player.id, Object.values(p.numbers));
  p.crew = Math.max(p.crew, room.players.size);
  p.level = null;
}
export function onLeave(room, id) {
  const p = room.puzzle;
  delete p.numbers[id]; delete p.called[id]; delete p.hands[id];
  for (const k of Object.keys(p.grips)) if (p.grips[k] === id) delete p.grips[k];
  if (p.wireBy === id) p.wireBy = null;
  p.level = null;
  checkRoll(room);
}
function checkRoll(room) {
  const p = room.puzzle;
  if (p.phase !== 'roll' || !room.startedAt || !room.players.size) return false;
  if (![...room.players.keys()].every((k) => p.called[k])) return false;
  p.phase = 'wake';
  return true;
}

// ---------- Actions ----------
export function act(room, id, action, payload = {}, now = Date.now()) {
  const p = room.puzzle;
  if (p.won && action !== 'hint') return fail('finished');
  const call = endCall(p, now), trim = checkTrim(room, now);
  const res = doAct(room, id, action, payload ?? {}, now);
  const after = checkTrim(room, now);
  if (call) { res.callOver = true; res.changed = true; }
  if (trim || after) { res.trim = after ?? trim; res.changed = true; }
  if (p.phase === 'wake' && doneCount(p) === D.SYSTEM_IDS.length) { p.phase = 'trim'; res.phase = 'trim'; }
  return res;
}

function doAct(room, id, action, payload, now) {
  const p = room.puzzle, me = room.players.get(id);
  if (!me) return fail('unknown-player');
  const pos = me.position;
  const finish = (k, extra) => { p.done[k] = true; return { ok: true, system: k, ...extra }; };
  const needAwake = (k) => (p.awake[k] ? null : fail('asleep', { module: k }));
  const open = (k) => (p.phase === 'roll' ? fail('not-yet') : p.done[k] ? fail('already-done') : null);
  switch (action) {
    case 'tick': return fail('tick'); // (act() has looked at the clock already; that's what goes out)

    // ----- Roll call -----
    case 'call-in': {
      if (p.phase !== 'roll') return fail('already-done');
      if (!room.startedAt) return fail('wait-crew');
      if (!near(pos, D.ROLL_PANEL)) return fail('too-far');
      if (p.called[id]) return fail('called-in');
      if (String(payload.number) !== p.numbers[id]) { slip(p, 'wrong numbers at roll call'); return fail('wrong-number', { changed: true }); }
      p.called[id] = true;
      return { ok: true, called: id, opened: checkRoll(room) };
    }

    // ----- Waking and napping -----
    case 'breaker': {
      const k = own(D.MODULE, payload.module) ? payload.module : null;
      if (!k) return fail('bad');
      if (p.phase === 'roll') return fail('not-yet');
      if (![D.breakerHub(k), D.breakerIn(k), D.POWER_BOARD].some((q) => near(pos, q))) return fail('too-far');
      if (k === 'power') return fail('never-sleeps');
      if (p.call) return fail('on-a-call');
      if (p.awake[k]) { p.awake[k] = false; return { ok: true, module: k, awake: false }; }
      if (powerLeft(p) < D.MODULE[k].cost) return fail('no-power', { left: powerLeft(p), need: D.MODULE[k].cost });
      p.awake[k] = true;
      return { ok: true, module: k, awake: true };
    }

    // ----- The handover -----
    case 'take-card': {
      const i = D.CREW.indexOf(payload.name);
      if (i < 0) return fail('bad');
      if (open('bunks')) return open('bunks');
      if (p.hands[id]) return fail('hands-full');
      const bed = D.BUNKS.find((b) => p.beds[b.id] === payload.name)?.id;
      if (!bed && Object.values(p.hands).includes(payload.name)) return fail('someone-else');
      if (!near(pos, bed ? D.slotAt(bed) : D.cardHome(i))) return fail('too-far');
      if (bed) p.beds[bed] = null;
      p.hands[id] = payload.name;
      return { ok: true, card: payload.name };
    }
    case 'set-card': {
      const b = D.BUNKS.find((x) => x.id === payload.bunk)?.id;
      if (!b) return fail('bad');
      if (open('bunks')) return open('bunks');
      if (!p.hands[id]) return fail('need-card');
      if (p.beds[b]) return fail('taken');
      if (!near(pos, D.slotAt(b))) return fail('too-far');
      p.beds[b] = p.hands[id];
      delete p.hands[id];
      if (!Object.values(p.beds).every(Boolean)) return { ok: true, bunk: b };
      if (D.CREW.every((n) => p.beds[D.BUNKS_ANSWER[n]] === n)) return finish('bunks');
      slip(p, 'mixed-up beds'); // the cards all pop off again, so there's no trying them one at a time
      for (const k of Object.keys(p.beds)) p.beds[k] = null;
      return { ok: true, bunk: b, popped: true };
    }
    case 'put-back': {
      if (!p.hands[id]) return fail('empty-handed');
      delete p.hands[id];
      return { ok: true };
    }

    // ----- Which way is up -----
    case 'thrust': {
      const k = own(D.THRUSTERS, payload.thruster) ? payload.thruster : null;
      if (!k) return fail('bad');
      if (open('attitude')) return open('attitude');
      if (!near(pos, D.THRUSTERS[k].at)) return fail('too-far');
      if (!p.done.bunks) return fail('not-crew');
      if (needAwake(D.THRUSTERS[k].module)) return needAwake(D.THRUSTERS[k].module);
      if (now - p.turn.at < D.PUFF_MS) return fail('turning');
      if (p.puffs.at(-1) === k) return fail('too-hot');
      p.view = D.thrust(p.view, k);
      p.puffs.push(k);
      p.turn = { k, at: now };
      if (D.isUpright(p.view)) return finish('attitude', { thrust: k });
      if (p.puffs.length < D.PUFFS) return { ok: true, thrust: k, left: D.PUFFS - p.puffs.length };
      p.view = { ...D.TUMBLED }; p.puffs = []; p.turn = { k: 'back', at: now };
      slip(p, 'swings back by the gyros');
      return { ok: true, thrust: k, back: true };
    }

    // ----- The cargo net -----
    case 'push': {
      const k = own(p.crates, payload.crate) ? payload.crate : null, d = D.DIRS.find((q) => q.join() === String(payload.dir));
      if (!k || !d) return fail('bad');
      if (open('cargo')) return open('cargo');
      if (!near(pos, D.cellAt(p.crates[k]))) return fail('too-far');
      if (needAwake('cargo')) return needAwake('cargo');
      const from = p.crates[k], to = D.glide(p.crates, k, d);
      if (to.join() === from.join()) return fail('wont-move');
      // nobody gets squashed: the whole lane has to be clear
      const a = D.cellAt(from), b = D.cellAt(to), half = D.NET.cell / 2 + 0.24;
      for (const [q, pl] of room.players) {
        if (!pl.position) continue;
        const [x, eye, z] = pl.position, lo = a.map((v, i) => Math.min(v, b[i]) - half), hi = a.map((v, i) => Math.max(v, b[i]) + half);
        if (x > lo[0] && x < hi[0] && z > lo[2] && z < hi[2] && eye + 0.2 > lo[1] + 0.24 && eye - 1.6 < hi[1] - 0.24) return fail(q === id ? 'you-in-the-way' : 'in-the-way', { who: q });
      }
      p.crates[k] = to;
      p.pushes++;
      return k === 'adapter' && to.join() === D.GATE.join() ? finish('cargo', { crate: k }) : { ok: true, crate: k };
    }
    case 'net-reset': {
      if (open('cargo')) return open('cargo');
      if (!near(pos, D.NET_LEVER)) return fail('too-far');
      if (needAwake('cargo')) return needAwake('cargo');
      for (const pl of room.players.values()) if (pl.position && D.inNetBox(pl.position)) return fail('net-busy');
      for (const c of D.CRATES) p.crates[c.id] = [...c.start];
      p.pushes = 0;
      return { ok: true, reset: true };
    }

    // ----- The bean -----
    case 'lamp': {
      const w = own(D.PORTS, payload.port) ? D.PORTS[payload.port] : null, s = payload.dir === 1 ? 1 : payload.dir === -1 ? -1 : 0;
      if (!w || !s) return fail('bad');
      if (open('bean')) return open('bean');
      if (!near(pos, w.at)) return fail('too-far');
      if (needAwake('garden')) return needAwake('garden');
      const path = p.bean.path, c = [...path.at(-1)];
      c[w.lamps] += s;
      if (path.some((q) => q.join() === c.join())) return fail('own-stem');
      if (c[w.lamps] < 0 || c[w.lamps] >= D.POT || D.blockedAt(c)) {
        const held = beanKnot(path);
        const lost = path.length - 1 - held;
        path.length = held + 1;
        p.bean.bumped++;
        slip(p, 'sulks by the bean');
        return { ok: true, sulk: true, lost };
      }
      path.push(c);
      return c.join() === D.BEAN_GOAL.join() ? finish('bean', { grew: true }) : { ok: true, grew: true, knot: beanKnot(path) === path.length - 1 };
    }

    // ----- The heater wire -----
    case 'clip': {
      const i = D.CLIPS.includes(payload.clip) ? payload.clip : -1;
      if (i < 0) return fail('bad');
      if (open('truss')) return open('truss');
      if (!near(pos, D.trussAt(i))) return fail('too-far');
      if (needAwake('airlock')) return needAwake('airlock');
      const last = p.wire.at(-1), k = D.strutOf(last, i);
      if (i === last) return fail('wire-here');
      if (k < 0) return fail('no-strut');
      if (wireUsed(p.wire).includes(k)) return fail('strut-used');
      if (D.STRUTS[k][2] !== (p.wire.length % 2 === 1)) return fail(p.wire.length % 2 ? 'need-hot' : 'need-cold');
      if (p.wireBy === id && room.players.size > 1) return fail('buddy');
      p.wire.push(i);
      p.wireBy = id;
      return p.wire.length === D.WIRE_ANSWER.length ? finish('truss', { clip: i }) : { ok: true, clip: i };
    }
    case 'unclip': {
      if (open('truss')) return open('truss');
      if (p.wire.length < 2) return fail('wire-start');
      const n = whole(payload.steps ?? 1, 99);
      if (n < 1) return fail('bad');
      if (![p.wire.at(-1), D.WIRE_START].some((q) => near(pos, D.trussAt(q)))) return fail('too-far');
      p.wire.length = Math.max(1, p.wire.length - n);
      p.wireBy = null;
      return { ok: true, unclip: true };
    }

    // ----- The party line and the collar -----
    case 'play-call': {
      const i = whole(payload.call, 3);
      if (i < 0) return fail('bad');
      if (open('party')) return open('party');
      if (!near(pos, D.COMMS_DESK)) return fail('too-far');
      if (needAwake('comms')) return needAwake('comms');
      if (!p.done.attitude) return fail('no-antenna');
      if (p.call) return fail('on-a-call');
      const on = D.MODULE_IDS.map((k) => p.awake[k]);
      p.call = { i, at: now, on };
      on.forEach((v, k) => { if (v) p.heard[i][k] = true; });
      return { ok: true, call: i };
    }
    case 'collar': {
      const v = Array.isArray(payload.rings) ? payload.rings.map((x) => whole(x, D.COLLAR_STEPS)) : [];
      if (v.length !== 3 || v.includes(-1)) return fail('bad');
      if (open('party')) return open('party');
      if (!near(pos, D.COLLAR)) return fail('too-far');
      if (needAwake('berth')) return needAwake('berth');
      if (!p.done.cargo) return fail('no-adapter');
      if (now < p.collarJam) return fail('jammed', { left: Math.ceil((p.collarJam - now) / 1000) });
      p.collar = v;
      if (v.join() === D.COLLAR_ANSWER.join()) { p.call = null; return finish('party'); }
      p.collarJam = now + D.COLLAR_JAM_MS;
      slip(p, 'stuck collars');
      return fail('collar-wrong', { changed: true });
    }

    // ----- Trim -----
    case 'grip': {
      const i = whole(payload.handle, D.HANDLES.length);
      if (i < 0) return fail('bad');
      if (p.phase !== 'trim') return fail('no-trim');
      if (!near(pos, D.handleAt(i))) return fail('too-far');
      if (p.grips[i] && p.grips[i] !== id) return fail('someone-else');
      for (const k of Object.keys(p.grips)) if (p.grips[k] === id) delete p.grips[k];
      p.grips[i] = id;
      return { ok: true, grip: i };
    }
    case 'let-go': {
      const mine = Object.keys(p.grips).filter((k) => p.grips[k] === id);
      if (!mine.length) return fail('not-holding');
      for (const k of mine) delete p.grips[k];
      return { ok: true };
    }

    // ----- The arm -----
    case 'joint': {
      const j = D.JOINTS.findIndex((x) => x.id === payload.joint), by = [-5, -1, 1, 5].includes(payload.by) ? payload.by : 0;
      if (j < 0 || !by) return fail('bad');
      if (p.phase !== 'catch' && p.phase !== 'berth') return fail(p.phase === 'hatch' ? 'already-done' : 'arm-stowed');
      if (!near(pos, D.JOINTS[j].at)) return fail('too-far');
      if (needAwake(D.JOINTS[j].module)) return needAwake(D.JOINTS[j].module);
      const to = Math.max(D.ARM.min[j], Math.min(D.ARM.max[j], p.arm[j].to + by));
      if (to === p.arm[j].to) return fail('joint-end');
      p.arm[j] = { from: armNow(p, now)[j], to, at: now };
      return { ok: true, joint: j };
    }
    case 'snare': {
      if (p.phase !== 'catch') return fail(['berth', 'hatch'].includes(p.phase) ? 'already-done' : 'arm-stowed');
      if (!near(pos, D.SNARE)) return fail('too-far');
      if (needAwake('command')) return needAwake('command');
      if (now < p.snareJam) return fail('jammed', { left: Math.ceil((p.snareJam - now) / 1000) });
      if (Math.hypot(...gauges(p, now)) > D.SNARE_REACH) { p.snareJam = now + D.SNARE_JAM_MS; slip(p, 'handfuls of nothing'); return fail('missed', { changed: true }); }
      const v = armNow(p, now);
      p.arm = v.map((x) => ({ from: Math.round(x), to: Math.round(x), at: now }));
      p.phase = 'berth';
      return { ok: true, caught: true };
    }
    case 'latch': {
      if (p.phase !== 'berth') return fail(p.phase === 'hatch' ? 'already-done' : 'nobody-there');
      if (!near(pos, D.HATCH)) return fail('too-far');
      if (needAwake('berth')) return needAwake('berth');
      if (Math.hypot(...gauges(p, now)) > D.LATCH_REACH) return fail('not-lined-up');
      if (!armStill(p, now)) return fail('still-moving');
      p.phase = 'hatch';
      return { ok: true, docked: true };
    }
    case 'hatch': {
      if (p.phase !== 'hatch') return fail('nobody-there');
      if (!near(pos, D.HATCH)) return fail('too-far');
      p.phase = 'home'; p.won = true; room.escapedAt = now; p.hands = {};
      return { ok: true, won: true };
    }

    // ----- The airlock (its doors have their own battery) -----
    case 'lock': {
      const b = own(D.LOCK_BUTTONS, payload.button) ? payload.button : null;
      if (!b) return fail('bad');
      if (p.phase === 'roll') return fail('not-yet');
      if (!near(pos, D.LOCK_BUTTONS[b])) return fail('too-far');
      if (now - p.lock.at < D.LOCK_MS) return fail('lock-busy');
      const side = b === 'mid' ? (p.lock.side === 'in' ? 'out' : 'in') : b;
      if (side === p.lock.side) return fail('lock-open');
      p.lock = { side, at: now };
      return { ok: true, lock: side };
    }

    // ----- Reading, and a tomato -----
    case 'read': {
      const k = own(D.NOTES, payload.note) ? payload.note : null;
      if (!k) return fail('bad');
      if (!near(pos, D.NOTES[k].at)) return fail('too-far');
      if (p.read[k]) return { ok: true, note: k };
      p.read[k] = true;
      return { ok: true, note: k, fresh: true };
    }
    case 'tomato': {
      const i = whole(payload.tomato, D.TOMATOES.length);
      if (i < 0) return fail('bad');
      if (!near(pos, D.TOMATOES[i])) return fail('too-far');
      p.poked++;
      return { ok: true, tomato: i };
    }

    case 'hint': {
      const k = payload.puzzle;
      if (!availableHints(p).includes(k)) return fail('no-hint');
      const used = p.hints[k] ?? 0;
      if (used >= 3) return { ok: true, level: 3 };
      p.hints[k] = used + 1;
      p.hintCount++;
      return { ok: true, level: used + 1 };
    }
    default: return fail('unknown-action');
  }
}

export const wireUsed = (wire) => wire.slice(1).map((b, i) => D.strutOf(wire[i], b));
// How far back the bean lets go: to the last knot it tied, and it only ties one where it can see the way
export function beanKnot(path) {
  let on = 0;
  { const c = [...D.BEAN_START]; for (const [ax, s] of D.BEAN_ANSWER) { c[ax] += s; if (path[on + 1]?.join() !== c.join()) break; on++; } }
  return Math.max(0, ...D.KNOTS.filter((k) => k <= on));
}

export function availableHints(p) {
  if (p.phase === 'roll') return ['roll'];
  if (p.phase === 'wake') return D.SYSTEM_IDS.filter((k) => !p.done[k]);
  return { trim: ['trim'], catch: ['catch'], berth: ['berth'] }[p.phase] ?? [];
}

// ---------- For tests and checks: put the room at the start of a stage ----------
export const STAGES = ['roll', 'wake', 'trim', 'catch', 'berth', 'hatch'];
export function skipTo(room, stage) {
  const p = room.puzzle, n = STAGES.indexOf(stage);
  if (n < 0) return false;
  if (n >= 1) p.phase = 'wake';
  if (n >= 2) {
    for (const k of D.SYSTEM_IDS) p.done[k] = true;
    for (const c of D.CREW) p.beds[D.BUNKS_ANSWER[c]] = c;
    p.view = { ...D.UPRIGHT }; p.crates.adapter = [...D.GATE]; p.collar = [...D.COLLAR_ANSWER]; p.wire = [...D.WIRE_ANSWER];
    { const c = [...D.BEAN_START]; p.bean.path = [[...c], ...D.BEAN_ANSWER.map(([ax, s]) => { c[ax] += s; return [...c]; })]; }
    p.phase = 'trim';
  }
  if (n >= 3) { p.phase = 'catch'; for (const k of D.MODULE_IDS) p.awake[k] = ['power', 'comms', 'airlock', 'berth', 'command', 'quarters', 'lab', 'cargo', 'gym'].includes(k); }
  if (n >= 4) { p.phase = 'berth'; p.arm = D.CATCH_ANSWER.map((v) => ({ from: v, to: v, at: 0 })); }
  if (n >= 5) { p.phase = 'hatch'; p.arm = D.BERTH_ANSWER.map((v) => ({ from: v, to: v, at: 0 })); }
  return true;
}
