// The Long Time-Out, the players' side: draws the field house from the room state, turns a held button into a
// throw, a walk into a dribble, and aiming and E into actions for the host (rules.js). Every ball's flight is
// worked out here from the throw alone (flight.js), exactly as the host does it.
import * as THREE from 'three';
import { audio } from '../../audio.js';
import { softSolids } from '../../drop.js';
import { carryLight } from '../kit.js';
import { h, btn, small, paper, canvas, panels } from '../panel-kit.js';
import { buildWorld } from './world.js';
import { registerSounds } from './sounds.js';
import { signal } from './people.js';
import * as D from './data.js';
import * as T from './words.js';
import * as X from './textures.js';
import { availableHints, ballNow, casting, CHECKS, createPuzzle, DROP_MS, holderOf, secondsLeft, stageOf, testing } from './rules.js';
import { INTRO } from './intro.js';

const { C } = X, H = Math.PI / 2, TAU = Math.PI * 2, NAMES = D.PEOPLE.map((p) => p.short);
const REASONS = {
  'too-far': 'Get a little closer.', 'already-done': 'That\'s done already.', bad: 'That won\'t work.', finished: 'The game\'s over. Go and get some coffee.', 'hands-full': 'Your hands are full. Q puts it down.', gone: 'Somebody was quicker.', empty: 'You aren\'t holding anything.', 'no-ball': 'Every ball is taken. Ask nicely.', 'not-now': 'Not now! There are four seconds to play!',
  'no-shirt': 'Take a shirt off the rail first.', 'dropping-in': 'Let it drop!', 'flat-ball': 'It\'s flat, and it\'s precious. Don\'t throw this one around.', 'pass-first': 'It has to go through all five of you first.', 'hold-on': 'Hold on to it! There are four seconds to play!', busy: 'Give it a moment.', 'wrong-side': 'It only opens from the other side.', locked: 'It\'s locked.', 'no-old': 'Not without the ball of 1962.', 'no-more': 'That\'s as far as it goes.',
  unfinished: 'Five numbers and five touches first. Some of the board is still empty.', 'wait-town': 'Let everybody sit down first.', 'already-on': 'The clock\'s waiting for you!', shoot: 'No more passing. SHOOT!', 'star-first': 'Third touch: dribble it to the STAR first.', 'your-mark': 'Stand on your own mark, then pass.', 'no-hint': 'Coach Dunphy has nothing more to say about that one.', 'unknown-action': '', 'unknown-player': '', tick: '', alive: '',
};
const SNACKS = ['Forty percolators, all full, all perking. One plug. Nobody has learned a thing.', 'The menu: coffee. Large coffee. Coffee for the referee.', 'A sign: "Free refills until somebody wins."', 'It smells wonderful. The chicken wire is there because of an incident in 1957.'];
const RADIO = ['The radio in the press box: "...and it\'s 41 degrees in Pickerel Falls, in JANUARY, folks..."', 'The radio: "...the ice is off the falls, and the big game is, we are told, still going on..."', 'The radio plays eight bars of organ music, and coughs.'];
const COACH = ['Coach Dunphy: "Side, wing, star, and up. My grandmother could do it. She did, twice."', 'Coach Dunphy: "Thirty-one years. I\'ve had the same gum in since the time-out."', 'Coach Dunphy: "Don\'t think. Stand on your mark, and don\'t think."'];

export function createMap(ctx) {
  registerSounds(audio);
  const { root, interactables, m, S, SKY, bounds } = buildWorld(), K = m.K;

  // ---------- State ----------
  let state = null, last = null, t = 0, lastTick = 0, wonAt = null, bookPage = 0, wind = null, hitAt = -9, throwing = 0, shownZone = null, nodUntil = -9, noUntil = -9, refBounce = null, passAsk = 0, townK = 0, seats = [], lobbyBall = null, handsetK = 0;
  const told = {}, shown = {}, loops = {}, marksSeen = [], heard = new Map(), dr = new Map(), snackN = { snack: 0, radio: 0, coach: 0 };
  const P = () => state?.puzzle, me = () => ctx.selfId(), hostNow = () => ctx.hostNow?.() ?? Date.now(), eye = () => ctx.camera.position, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const at3 = (w) => (Array.isArray(w) ? w : w.getWorldPosition(V()).toArray()), play = (name, where, opts = {}) => audio.play(`lt-${name}`, { position: where ? at3(where) : undefined, ...opts });
  const nameOf = (id) => (id === me() ? 'You' : state?.players?.find((q) => q.id === id)?.name ?? 'Somebody'), room = () => ({ players: new Map((state?.players ?? []).map((q) => [q.id, q])), puzzle: P() });
  const once = (key, value, fn) => { const k = JSON.stringify(value) ?? ''; if (shown[key] !== k) { shown[key] = k; fn(); } };
  const say = (text, ms = 6000) => ctx.toast(text, ms), paint = (o, data) => (o.userData.tex ?? o.material.map).userData.redraw(data);
  document.fonts?.ready.then(() => { for (const k of Object.keys(shown)) delete shown[k]; draw(P() ?? last ?? LOBBY, true); }).catch(() => {});
  const solidChanged = () => ctx.emit?.('colliders-changed');
  // Something that's only sometimes in the way. It turns solid once you're clear of it, and never around you
  const soft = new Set();
  const setSolid = (o, on) => { if (!on) { soft.delete(o); if (o.userData.collider || o.visible) { o.userData.collider = false; o.visible = false; solidChanged(); } return; } if (o.userData.collider && o.visible) return; o.visible = true; if (state) soft.add(o); else { o.userData.collider = true; solidChanged(); } };
  const ui = panels(ctx, P), damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt)), ease = (k) => k * k * (3 - 2 * k), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), wrapA = (a) => a - TAU * Math.round(a / TAU), turnTo = (a, b, rate, dt) => a + wrapA(b - a) * (1 - Math.exp(-rate * dt));
  const feet = () => { const c = eye(); return [c.x, c.y - (ctx.isCrouching?.() ? 1.0 : 1.6), c.z]; }, holds = (id = me()) => P()?.hold[id] ?? null, minutes = (now = hostNow()) => (state?.startedAt ? Math.max(0, ((state.escapedAt ?? now) - state.startedAt) / 60000) : 0);
  const coachSays = (text, ms = 8000) => { play('talk', null, { volume: 0.5, rate: 1.05 }); say(text, ms); };

  // ---------- Where you are, and what's drawn there ----------
  function placeAt([x, y, z]) { if (y > 2.95 && z > 12.9) return 'deck'; if (z < 13.1) return y > 0.2 && z > 8.4 ? 'stands' : 'court'; if (z < 15.5) return 'tunnel'; for (const [k, r] of Object.entries(D.ROOMS)) if (x > r.x0 - 0.1 && x < r.x1 + 0.1) return k; return 'tunnel'; }
  const W = '#fff4dc', LAMPS = {
    court: [[-8, 6.4, -2, W, 8, 17], [0, 6.4, 4, W, 8, 17], [8, 6.4, -2, W, 8, 17], [8, 6.4, 7, W, 6, 15], [0, 4.2, -7.4, '#ffd9a0', 4, 9], [-15, 2.4, -2, '#ffcf7a', 5, 8]],
    deck: [[-3, 6.6, 17, W, 8, 16], [8, 6.6, 17, W, 8, 16], [-12, 6.6, 17, W, 7, 15], [0, 6.4, 4, W, 8, 17], [11.8, 2.8, 16, W, 5, 8], [0, 6, 12, W, 4, 12]],
    rooms: [[-3.6, 2.15, 18.4, W, 2.2, 9], [-0.2, 2.15, 18.4, W, 2.2, 9], [-10, 2.15, 18.4, W, 2.6, 10], [6.8, 2.15, 18.4, W, 2.6, 10], [-6, 2.1, 14.3, W, 1.8, 9], [5, 2.1, 14.3, W, 1.8, 9]],
  };
  function showZone(zone, snap = false) {
    const p = P() ?? last, shut = p && !D.lockerOpen(p) && m.doors.locker.k < 0.01, [, , z] = feet(), gym = !(zone === 'locker' && shut), rooms = !(zone === 'deck' || zone === 'stairs' || zone === 'stands' || (zone === 'court' && z < 9));
    for (const [g, on] of [[m.zones.gym, gym], [m.zones.rooms, rooms || !state]]) if (g.userData.on !== on || snap) { g.userData.on = on; g.traverse((o) => o.layers.set(on ? 0 : 31)); }
    const set = zone === 'court' || zone === 'stands' ? 'court' : zone === 'deck' || (zone === 'stairs' && feet()[1] > 1.4) ? 'deck' : 'rooms';
    if (set !== shownZone || snap) { shownZone = set; LAMPS[set].forEach(([x, y, zz, color, k, far], i) => { const l = m.lights[i]; l.position.set(x, y, zz); l.color.set(color); l.intensity = k; l.distance = far; }); m.hemi.intensity = set === 'rooms' ? 1.4 : 1.3; m.key.intensity = set === 'rooms' ? 0.75 : 1.25; }
  }

  // ---------- Drawing the state ----------
  function apply(next) {
    state = next;
    const p = next.puzzle, q = last;
    last = JSON.parse(JSON.stringify(p));
    lobbyBall = null; draw(p, !q); if (q) changes(q, p); else { for (const i of Object.keys(p.asked)) void i; }
    if (next.startedAt && !told.start) { told.start = true; if (stageOf(p) === 'locker') setTimeout(() => { play('ring', null, { volume: 0.4 }); setTimeout(() => coachSays(T.SAY.start, 10500), 900); }, 900); }
    loops.room ??= audio.emitter('lt-room', { volume: 0.5 }); loops.perk ??= audio.emitter('lt-perk', { position: [-17, 1.6, -2], volume: 0.8 }); loops.crowd ??= audio.emitter('lt-crowd', { volume: 0 }); loops.stomp ??= audio.emitter('lt-stomp', { volume: 0 });
    ui.refresh();
  }
  const HOOK = [null, null, null, null, null];
  function draw(p, snap) {
    const g = p.game, st = stageOf(p);
    once('rows', g.stands.rows, () => buildStands(g.stands.rows));
    const mask = p.done.all ? D.ALL_OUT : D.outMask(p.levers);
    m.sections.forEach((s, i) => { const out = Boolean(mask & (1 << i)); s.on = out; if (snap) s.k = out ? 1 : 0; for (const o of s.out) setSolid(o, out); setSolid(s.shut, !out); }); if (snap) slideRows(1, true);
    m.leverArms.forEach((a, k) => { a.to = p.levers & (1 << k) ? -0.28 : 0.28; if (snap) a.rotation.x = a.to; });
    m.leverSigns.forEach((o, k) => once(`lever${k}`, p.done.all ? 'all' : Boolean(p.levers & (1 << k)), () => paint(o, { a: D.LETTERS[k], b: D.LETTERS[k + 3], second: Boolean(p.levers & (1 << k)) })));
    // shirts: on the rail, on a hook, or in somebody's hands
    g.shirts.rail.forEach((n, i) => { const o = m.shirts[i], hook = p.hang.indexOf(i), held = Object.values(p.hold).some((q) => q.k === 'shirt' && q.i === i); once(`shirt${i}`, n, () => o.tex.userData.redraw({ n: String(n) })); if (held) o.position.y = -30; else if (hook >= 0) m.shirtOnHook(o, hook); else m.shirtOnRail(o, i); });
    // the board, the lock, and everything painted
    once('book', g.book, () => { paint(m.book, { game: g }); paint(m.gazette, { points: g.book.points, name: D.PEOPLE[g.book.stain].name }); });
    once('page', D.klackLines(g), () => paint(m.page, { lines: T.klackText(g, D.klackLines(g), D.slipped).split('\n').map((l) => l.trim()) }));
    once('lock', [p.pad.length, p.done.door], () => paint(m.lock, { pressed: p.pad.length, open: p.done.door })); once('console', p.done.score, () => paint(m.console, { ok: p.done.score }));
    once('plan', [p.plan, p.done.play], () => paint(m.plan, { ...p.plan, numbers: g.shirts.numbers, done: p.done.play }));
    m.olds.forEach((o, i) => once(`old${i}`, g.shirts.numbers[i], () => o.nums[0].material.map.userData.redraw({ n: String(g.shirts.numbers[i]) })));
    m.chalk.forEach((o, i) => { o.visible = p.chalk.includes(i); });
    // doors
    for (const [k, open] of [['locker', D.lockerOpen(p)], ['office', p.done.door], ['stairs', p.done.stairs]]) { const d = m.doors[k]; d.to = open ? 1 : 0; if (snap) { d.k = d.to; d.rotation.y = d.right * Math.PI * d.k; } setSolid(d.solid, !open); }
    for (const o of interactables) { const u = o.userData; if (u.id === 'stairs' || u.id === 'stairs-out') o.visible = !p.done.stairs; if (u.id === 'note' && u.note === 'code') o.visible = !p.done.door; if (u.id === 'coach') o.visible = p.done.all; if (u.id === 'lever') o.visible = !p.done.all; }
    // everybody who comes in when all is as it was
    const all = p.done.all; setSolid(m.refSolid[0], !all); setSolid(m.refSolid[1], all && p.final.phase !== 'town'); for (const o of [m.coachSolid, m.guardSolid, m.benchSolid, ...m.ropeSolid]) setSolid(o, all);
    for (const o of [...m.olds, ...m.guards, m.coach]) o.visible = all; m.rope.visible = all && p.final.phase !== 'town';
    if (all && !seats.length) seatTown(g.stands.rows);
    m.balls.forEach((o, i) => { const b = p.balls[i]; if (b.rack) o.position.set(...m.rackAt(i)); o.visible = Boolean(b.rack || b.at || b.fly); o.hit.visible = Boolean(b.at || b.fly) && !all; });
    if (snap && p.won && wonAt === null) wonAt = performance.now() - 90000;
    void st; void HOOK;
  }
  // The bleachers are drawn for the boards this game happens to have
  function buildStands(rows) {
    m.sections.forEach((s, i) => {
      const there = rows[i], tops = D.profile(there); for (const o of s.out) o.removeFromParent();
      s.out = D.sectionBoxes(i, there, true).map((b) => { const o = K.keep(K.solid(b.slice(0, 3), b.slice(3))); o.visible = false; o.userData.collider = false; o.layers.set(m.zones.gym.userData.on === false ? 31 : 0); return o; });
      s.rows.forEach((g, j) => { if (g.body) { g.body.geometry.dispose(); g.body.removeFromParent(); } g.body = m.rowGeo(j + 1, there.includes(j + 1), tops[j], j ? tops[j - 1] : 0); if (g.body) { g.add(K.deaf(g.body)); g.body.layers.set(m.zones.gym.userData.on === false ? 31 : 0); } g.label.visible = there.includes(j + 1); });
    });
    solidChanged();
  }
  function slideRows(dt, snap) { for (const s of m.sections) { const to = s.on ? 1 : 0; if (!snap && s.k === to) continue; if (!snap) s.k = clamp(s.k + Math.sign(to - s.k) * dt / 1.15); const k = ease(s.k); s.rows.forEach((g, j) => { g.position.z = D.rowZ(j + 1, k)[0]; }); } }

  // Things that just happened, told once to everybody (from the state, so nobody misses them)
  function changes(q, p) {
    const now = (k) => p.done[k] && !q.done[k], g = p.game, mine = me(); let wait = 0;
    const tell = (text, ms, who = null) => { const at = wait; wait += ms - 900; setTimeout(() => { if (!P() || (P().won && who !== 'end')) return; if (who === 'coach') play('talk', null, { volume: 0.5, rate: 1.05 }); if (who === 'ref') play('harrumph', m.ref, { volume: 1 }); say(text, ms); }, at); };
    if (['five', 'sock', 'door', 'stairs', 'ball', 'score', 'play'].some(now)) play('good', null, { volume: 0.5 });
    if (now('five')) tell(p.done.sock ? T.SAY.sock : T.SAY.five, 6000); if (now('sock')) { m.nets.sock.swing = 1; play('swish', [...D.LAUNDRY.c], { volume: 1 }); tell(p.done.five ? T.SAY.sock : T.SAY.sockFirst, 6000); }
    if (D.lockerOpen(p) && !D.lockerOpen(q)) { play('door', [-1.6, 1, 15.4], { volume: 1 }); setTimeout(() => { if (P() && !P().done.all && !told.court) { told.court = true; say(T.SAY.court, 7000); } }, 9000); }
    if (now('door')) { play('door', [6.8, 1, 15.4], { volume: 1 }); tell(T.SAY.door, 6500); } if (now('stairs')) { play('door', [11.8, 1, 15.4], { volume: 1 }); tell(T.SAY.stairs, 5000); }
    if (p.levers !== q.levers && !p.done.all) { const k = Math.log2(p.levers ^ q.levers); play('lever', [-8 + k * 0.5, 1.2, 12.7], { volume: 0.9 }); play('slide', [D.SECTION_X(k) + 1.5, 1, 11], { volume: 1 }); play('slide', [D.SECTION_X(k + 3) + 1.5, 1, 11], { volume: 0.8, rate: 0.93 }); }
    if (p.show.at !== q.show.at) play('whistle', m.ref, { volume: 0.8 });
    if (p.seen && !q.seen) tell('That was all four. What he did is in the notebook now (B).', 5000);
    // baskets
    if (p.baskets !== q.baskets && !p.won) { const l = p.last; if (!p.done.score && l && l.at !== q.last?.at) say(`${l.by === mine ? 'You' : nameOf(l.by)}: ${l.side ? 'GUEST' : 'HOME'} +${l.worth}`, 2200); }
    if (p.score[0] !== q.score[0] || p.score[1] !== q.score[1]) play(p.baskets === q.baskets && !p.done.all ? 'click' : 'plink', [0, 6.4, -10], { volume: 1.4 });
    // the old ball
    if (q.old.at === 'roof' && p.old.at === 'fly') { play('flat', D.STUCK, { volume: 1.6 }); tell(T.SAY.knock, 5000); } if (q.old.at === 'fly' && p.old.at === 'floor' && !told.landed && !p.done.all) { told.landed = true; tell(T.SAY.landed, 6500); }
    if (p.old.test && p.old.test.at !== q.old.test?.at) { const inch = p.old.test.inch; setTimeout(() => { marksSeen.push(inch); if (marksSeen.length > 5) marksSeen.shift(); paint(m.chart, { marks: [...marksSeen] }); play('magnet', [D.CHART[0], 1.2, 21.3], { volume: 0.5 }); ui.refresh(); }, Math.max(0, p.old.test.at + 612 + Math.sqrt(2 * Math.max(0, inch * 0.0254 - 0.24) / 9.8) * 1000 - hostNow())); }
    if (now('score')) { play('horn', [0, 6.4, -10], { volume: 1.3 }); nodUntil = t + 3; tell(T.SAY.score, 7000); } if (now('ball')) setTimeout(() => { nodUntil = t + 3; say(T.SAY.ball, 6000); }, 1500); if (now('play')) tell(T.SAY.play, 7500, 'coach');
    if (now('all')) { if (q.old.at !== 'roof') told.landed = true; setTimeout(() => { play('doors', [16.4, 1.4, -4.7], { volume: 1.4 }); play('cheer', [14, 2, -4], { volume: 0.9 }); }, 1200); setTimeout(() => say(T.SAY.town, 6500), Math.max(0, wait)); clearSeats(); }
    // the four seconds
    const n = p.news; if (n.n !== q.news.n) {
      const f = p.final, sound = { go: 'whistle', caught: 'grab', slap: 'no', nobody: 'aww', star: 'plink', loose: 'aww', own: 'aww', horn: 'horn', left: 'whistle', time: 'harrumph' }[n.k]; if (sound) play(sound, ['horn'].includes(n.k) ? [0, 6.4, -10] : ['time', 'go', 'left'].includes(n.k) ? m.ref : null, { volume: ['caught', 'star'].includes(n.k) ? 0.7 : 0.9 });
      if (n.k === 'time') { say(T.SAY.time, 7500); setTimeout(() => play('charge', [0, 6, -9], { volume: 0.8 }), 2600); }
      else if (n.k === 'star') { if (n.by === mine) say(T.SAY.star, 3000); } else if (n.k === 'caught') { if (n.by === mine) say(f.leg === 4 ? 'You\'ve got it. SHOOT!' : f.leg === 2 ? 'You\'ve got it. Drive to the STAR, around the crosses!' : 'You\'ve got it. Pass it on!', 3500); }
      else if (n.k === 'left') say('Somebody left the floor. Everybody back to their places.', 5000); else if (T.SAY[n.k]) say(T.SAY[n.k], 4200); if (['horn', 'slap'].includes(n.k)) play('aww', null, { volume: 0.7 });
    }
    if (p.won && !q.won) { wonAt = performance.now(); wind = null; ctx.closePanel?.(); }
    void g;
  }

  // ---------- Balls ----------
  // Bounces, rims and nets you should be hearing about now
  function listen(key, th, now) {
    const f = D.flightOf(P().game, th), el = (now - th.t0) / 1000, id = `${key}:${th.t0}`; let done = heard.get(id) ?? -1; if (done < 0) { done = 0; while (done < f.hits.length && f.hits[done][0] < el - 0.35) done++; }
    while (done < f.hits.length && f.hits[done][0] <= el) { const [at, what, v] = f.hits[done++], where = D.along(f, at), vol = clamp(v / 6, 0.12, 1); if (th.k === 'sock') { if (what === 'net') m.nets.sock.swing = 1; else play('sock', where, { volume: vol * 0.7 }); continue; } if (what === 'net') { const s = f.score.id; m.nets[s].swing = 1; play('swish', where, { volume: 1 }); if (P().done.all) play('cheer', null, { volume: 0.6 }); } else if (what === 'rim') play('rim', where, { volume: vol }); else if (what === 'glass') play('glass', where, { volume: vol }); else if (th.k === 'flat') play('flat', where, { volume: vol }); else if (what === 'floor' && D.panelAt(where[0], where[2]) >= 0 && where[1] < 0.2 && P().game.dead.includes(D.panelAt(where[0], where[2]))) play('dead', where, { volume: vol }); else play('bounce', where, { volume: vol, rate: what === 'floor' ? 1 : 0.85 }); }
    heard.set(id, done); if (heard.size > 40) heard.delete(heard.keys().next().value); return f;
  }
  const pt = [0, 0, 0], roll = new THREE.Quaternion(), axis = V(1, 0, 0);
  function flyBall(o, b, key, now, r) {
    const f = listen(key, b.fly, now), el = (now - b.fly.t0) / 1000; D.along(f, el, pt); const px = o.position.x, pz = o.position.z; let [x, y, z] = pt;
    if (b.fly.by === me() && el < 0.3) { const k = 1 - Math.max(0, el) / 0.3, a = ctx.camera.rotation.y; x += Math.cos(a) * 0.22 * k; z -= Math.sin(a) * 0.22 * k; y -= 0.1 * k; } // out of your hands, not out of your nose
    o.position.set(x, y, z); const dx = x - px, dz = z - pz, d = Math.hypot(dx, dz); if (d > 1e-4 && d < 1) { axis.set(dz / d, 0, -dx / d); (o.ball ?? o).quaternion.premultiply(roll.setFromAxisAngle(axis, d / r)); }
  }
  function balls(p, now, dt) {
    m.balls.forEach((o, i) => { const b = p.balls[i]; if (b.fly) flyBall(o, b, `b${i}`, now, 0.12); else if (b.at) o.position.set(...b.at); });
    const ids = Object.keys(p.socks); m.socks.forEach((o, i) => { const th = p.socks[ids[i]]; if (!th || D.lockerOpen(p) && now > th.t0 + 9000) { o.position.y = -5; return; } flyBall(o, { fly: th }, `s${ids[i]}`, now, 0.2); });
    // the ball of 1962
    const o = m.old, at = p.old.at, f = p.final; let where = null, squash = clamp(0.72 + p.old.lb * 0.035, 0.72, 1), test = testing(p, now); o.hit.visible = false;
    if (at === 'roof') { where = D.STUCK; squash = 1; } else if (at === 'fly' && p.old.fly) { flyBall(o, p.old, 'old', now, 0.12); o.hit.visible = true; } else if (at === 'floor') { where = p.old.pos; o.hit.visible = true; } else if (at === 'stand') where = test ? null : [D.PUMP[0], 0.953, D.PUMP[1]]; else if (at === 'pass' && f.pass) { const q = f.pass, k = clamp((now - q.t0) / q.ms); where = [q.a[0] + (q.b[0] - q.a[0]) * k, 1.18 + Math.sin(k * Math.PI) * 0.16, q.a[1] + (q.b[1] - q.a[1]) * k]; o.ball.rotation.x += dt * 14; } else if (at === 'npc') { const c = figureOf(f); if (c) { where = handsOf(c); } } else if (at === 'ref') where = refBounce && t < refBounce.until ? bounceBy(m.ref, refBounce) : p.show.at && now < p.show.at + D.SHOW_MS ? [m.ref.position.x + 0.52, 0.12, m.ref.position.z + 0.22] : handsOf(m.ref); else if (refBounce && t < refBounce.until) where = bounceBy(m.ref, refBounce);
    o.visible = Boolean(where) || o.hit.visible; if (where) o.position.set(...where); o.ball.scale.set(1, at === 'floor' || at === 'stand' ? squash : 1, 1); if (at === 'floor') o.position.y = where[1] - 0.12 * (1 - squash);
    // dropped by the chart: six feet down, and however far it comes back
    if (test) { const el = (now - p.old.test.at) / 1000, top = 1.949, down = Math.sqrt((2 * (top - 0.12)) / 9.8), peak = Math.max(0.02, p.old.test.inch * 0.0254 - 0.24), up = Math.sqrt((2 * peak) / 9.8); let y = el < down ? top - 4.9 * el * el : null, e = el - down, h2 = peak, u = up, n = 0; while (y === null && n < 5) { if (e < 2 * u) y = 0.12 + h2 - 4.9 * (e - u) ** 2; else { e -= 2 * u; h2 *= 0.35; u = Math.sqrt((2 * h2) / 9.8); n++; } } m.dropBall.position.set(m.dropAt[0], y ?? 0.12, m.dropAt[1]); once('testhit', [p.old.test.at, el > down ? 1 : 0], () => { if (el > down && el < down + 0.4) play('flat', [m.dropAt[0], 0.1, m.dropAt[1]], { volume: 0.7 }); }); } else m.dropBall.position.y = -5;
    for (const n of Object.values(m.nets)) { n.swing = Math.max(0, (n.swing ?? 0) - dt * 1.7); const k = Math.sin(n.swing * 15) * n.swing; n.scale.set(1 + k * 0.1, 1 + k * 0.22, 1 + k * 0.1); }
    void squash;
  }
  const handsOf = (g) => { const s = g.scale.x, a = g.rotation.y; return [g.position.x + Math.sin(a) * 0.43 * s, g.position.y + 0.9 * s, g.position.z + Math.cos(a) * 0.43 * s]; };
  const bounceBy = (g, b) => { const el = t - b.from, a = g.rotation.y, hgt = b.good ? 0.86 : 0.45, T1 = 0.42; let y = 0.12; if (el < 0.25) y = 0.98; else if (el < 0.25 + T1) y = 0.98 - 4.88 * (el - 0.25) ** 2; else { const u = Math.sqrt((2 * hgt) / 9.8), e = el - 0.25 - T1; y = 0.12 + Math.max(0, hgt - 4.9 * (e - u) ** 2); } return [g.position.x + Math.sin(a) * 0.5, Math.max(0.12, y), g.position.z + Math.cos(a) * 0.5]; };

  // ---------- Dribbling ----------
  // Up against a wall (or the bleachers, or a table) the ball bounces between you and it, not in it: how much of its way out there is clear
  function inTheWay(p, pos, dx, dz) {
    const boxes = D.worldOf(p.game.stands.rows, D.worldBits(p), 'ball').boxes, hit = (x, z) => boxes.some((b) => b[1] < 0.9 && b[4] > 0.05 && x > b[0] - 0.12 && x < b[3] + 0.12 && z > b[2] - 0.12 && z < b[5] + 0.12);
    let k = 1; while (k > 0.3 && hit(pos[0] + dx * k, pos[2] + dz * k)) k -= 0.1;
    return k;
  }
  function dribble(p, s, now, dt) {
    let n = 0; const mine = me(), seen = new Set();
    for (const q of s.players ?? []) {
      const k = p.hold[q.id]?.k, self = q.id === mine, o = self ? null : ctx.others.get(q.id); if (!self && !o) continue;
      const pos = self ? feet() : [o.target.x, o.target.y, o.target.z], d = dr.get(q.id) ?? { was: pos, v: 0, k: 0, on: false, stuck: 0 }; dr.set(q.id, d); seen.add(q.id);
      const v = Math.hypot(pos[0] - d.was[0], pos[2] - d.was[2]) / Math.max(dt, 0.004); d.v = damp(d.v, Math.min(v, 7), self ? 14 : 7, dt); d.was = pos;
      const can = (k === 'ball' || k === 'old') && pos[2] < 12.9 && pos[1] < 0.25 && pos[1] > -0.25 && !(self && (wind || ctx.isCrouching?.() || ctx.grounded?.() === false)); if (!can) { d.on = false; d.k = 0; d.stuck = 0; continue; }
      if (d.stuck) { if (now - d.stuck > 1500) d.stuck = 0; else { d.on = true; n = show(n, d.at, k); continue; } }
      if (d.v > 0.7) d.on = true; else if (d.on && (d.k % 1 > 0.42 && d.k % 1 < 0.62)) d.on = false; if (!d.on) { d.k = 0.5; continue; }
      const yaw = self ? ctx.camera.rotation.y : o.yaw ?? 0, fx = -Math.sin(yaw), fz = -Math.cos(yaw), F2 = self ? 0.8 : 0.5, R2 = self ? 0.26 : 0.3, clear = inTheWay(p, pos, fx * F2 - fz * R2, fz * F2 + fx * R2), x = pos[0] + (fx * F2 - fz * R2) * clear, z = pos[2] + (fz * F2 + fx * R2) * clear, before = d.k; d.k += dt * (1.75 + d.v * 0.16);
      const f = d.k % 1, y = 0.12 + 0.86 * 4 * f * (1 - f), i = D.panelAt(x, z), mid = i >= 0 ? D.panelMid(i) : null; d.at = [x, y, z];
      if (self && mid && p.game.dead.includes(i) && Math.abs(x - mid[0]) < D.PANEL[0] / 2 - 0.1 && Math.abs(z - mid[1]) < D.PANEL[1] / 2 - 0.1) { d.stuck = now; d.at = [x, 0.12, z]; act('dribble', { i }).then((r) => { if (!r?.ok) d.stuck = 0; }); continue; } // it stops, wherever in its bounce it was
      if (Math.floor(d.k) !== Math.floor(before)) play('bounce', self ? null : d.at, { volume: self ? 0.4 : 0.7, rate: 0.97 + ((Math.floor(d.k) * 7) % 5) * 0.015 }); n = show(n, d.at, k);
    }
    for (const id of dr.keys()) if (!seen.has(id)) dr.delete(id); for (let i = n; i < m.bounced.length; i++) m.bounced[i].visible = false;
  }
  const show = (n, at, k) => { const o = m.bounced[n]; if (o) { o.visible = true; o.position.set(...at); o.fresh.visible = k !== 'old'; o.aged.visible = k === 'old'; o.fresh.rotation.x += 0.12; o.aged.rotation.x += 0.12; } return n + 1; };

  // ---------- Winding up and letting go ----------
  const canThrow = () => { const p = P(), k = holds()?.k; if (!p || p.won || !['ball', 'sock', 'old'].includes(k)) return null; return k === 'old' ? (p.done.all && p.final.phase === 'live' ? (p.final.leg < 4 ? 'pass' : 'ball') : null) : k; };
  const from = () => { const c = eye(); return [c.x, c.y - 0.12, c.z].map((v) => Math.round(v * 1000) / 1000); }, look = V(0, 0, 0), facing = () => { ctx.camera.getWorldDirection(look); return [look.x, look.y, look.z]; };
  function startWind(by) {
    if (ctx.mode !== 'play' || wind) return false; const what = canThrow();
    if (!what) { if (holds()?.k === 'old' && !P().done.all) say(REASONS['flat-ball'], 3000); return false; }
    if (what === 'pass') { if (performance.now() - passAsk > 350) { passAsk = performance.now(); act('pass'); } return true; }
    if (throwing > performance.now()) return true; wind = { by, at: performance.now(), k: what }; return true;
  }
  function letFly(by) {
    if (!wind || wind.by !== by) return; const w = wind, ms = performance.now() - w.at, p = P(); wind = null; if (ms < 110 || !p || ctx.mode !== 'play' || canThrow() !== w.k) return;
    const at = from(), sock = w.k === 'sock', v0 = D.throwVelocity(facing(), D.throwSpeed(ms, sock)), v = D.steady(at, v0, D.worldOf(p.game.stands.rows, D.worldBits(p), sock ? 'sock' : 'ball'), D.REACH).map((q) => Math.round(q * 1000) / 1000);
    throwing = performance.now() + 500; play('toss', null, { volume: 0.7 }); act('throw', { p: at, v }).then(() => { throwing = Math.min(throwing, performance.now() + 60); });
  }
  const dot = new THREE.Object3D();
  function dots() {
    const o = m.dots; if (wind && (ctx.mode !== 'play' || !canThrow())) wind = null; if (!wind) { o.count = 0; return; }
    const sock = wind.k === 'sock', ms = performance.now() - wind.at, speed = D.throwSpeed(ms, sock), v = D.throwVelocity(facing(), speed), at = from(), a = ctx.camera.rotation.y, up = v[1] / 9.8, most = (up > 0 ? up : 0.1) * (state.hard ? 0.45 : 1.12) + 0.05, gap = Math.max(0.045, most / 24); let n = 0;
    for (let k = 1; k <= 25; k++) { const q = k * gap; if (q > most) break; const side = Math.max(0, 1 - q / 0.3) * 0.2, x = at[0] + v[0] * q + Math.cos(a) * side, y = at[1] + v[1] * q - 4.9 * q * q - side * 0.5, z = at[2] + v[2] * q - Math.sin(a) * side; if (y > 8.7 || y < 0.05 || Math.abs(x) > 16.4 || z < -10.4 || z > 21.4) break; dot.position.set(x, y, z); dot.scale.setScalar((sock ? 0.016 : 0.026) * (0.8 + q * 0.5)); dot.updateMatrix(); o.setMatrixAt(n++, dot.matrix); }
    o.count = n; o.instanceMatrix.needsUpdate = true;
  }
  const canvasEl = ctx.renderer.domElement;
  const onDown = (e) => { if (e.button === 0 && ctx.mode === 'play' && performance.now() - hitAt > 12) startWind('mouse'); }, onUp = (e) => { if (e.button === 0) letFly('mouse'); }, onKeyUp = (e) => { if (e.code === 'KeyF') letFly('key'); }, onBlur = () => { wind = null; };
  canvasEl.addEventListener('mousedown', onDown); window.addEventListener('mouseup', onUp); window.addEventListener('keyup', onKeyUp); window.addEventListener('blur', onBlur);

  // ---------- Mr. Blevins, the town, and four seconds ----------
  const figureOf = (f) => (f.holder === 'npc' ? m.olds[P().game.play.touch[f.leg]] : null);
  const steps = (pts) => { let sum = 0; const L = pts.map((q, i) => { if (i) sum += Math.hypot(q[0] - pts[i - 1][0], q[2] - pts[i - 1][2], (q[1] - pts[i - 1][1]) * 0.6); return sum; }); return { pts, L, sum }; };
  const walk = (w, d, out) => { d = clamp(d, 0, w.sum); let i = 1; while (i < w.L.length - 1 && w.L[i] < d) i++; const k = w.L[i] === w.L[i - 1] ? 1 : (d - w.L[i - 1]) / (w.L[i] - w.L[i - 1]), a = w.pts[i - 1], b = w.pts[i]; out.x = a[0] + (b[0] - a[0]) * k; out.y = a[1] + (b[1] - a[1]) * k; out.z = a[2] + (b[2] - a[2]) * k; out.ry = Math.atan2(b[0] - a[0], b[2] - a[2]); out.on = d < w.sum - 0.01; return out; };
  const DOOR = [17.3, 0, -4.7], spotAt = {};
  function seatTown(rows) {
    const r = D.seeded(911), list = []; rows.forEach((there, i) => { for (const row of there) for (let s = 0; s < 6; s++) if (r() < 0.93) list.push([D.SECTION_X(i) + 0.3 + s * 0.48 + (r() - 0.5) * 0.05, row * 0.35, D.rowZ(row)[0] + 0.23]); });
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    seats = list.slice(0, m.townN).map(([x, y, z], i) => { const lane = 14.15 + (r() - 0.5) * 0.7, zz = 7.7 + (r() - 0.5) * 0.7; return { w: steps([DOOR, [lane, 0, -4.7 + (r() - 0.5) * 1.4], [lane, 0, zz], [x, 0, zz], [x, 0, 8.5], [x, y - 0.03, z]]), late: (i / m.townN) * 3.6 + r() * 0.3, size: 0.74 + r() * 0.16, beat: r() * TAU, v: 5.6 + r() * 1.2 }; }); for (const o of m.town) o.count = seats.length;
  }
  function clearSeats() { const [x, y, z] = feet(); if (z > 8.35 && z < 13.15 && x > -6.45 && x < 12.45 && y < 3.4) { ctx.teleport([clamp(x, -6, 12), 0.02, 7.5]); } }
  const spotNow = { x: 0, y: 0, z: 0, ry: 0, on: false }, body = new THREE.Object3D(); body.rotation.order = 'YXZ'; let townStill = false;
  function town(p, now, dt) {
    if (!p.done.all) { for (const o of m.town) o.visible = false; m.outside.visible = false; return; }
    const f = p.final, el = f.phase === 'town' ? (now - f.at) / 1000 - 1.2 : 99, party = wonAt === null ? -1 : (performance.now() - wonAt) / 1000, open = f.phase === 'town' && el < 8.8 ? 1 : 0; townK = damp(townK, open, 4, dt); for (const g of m.main) g.rotation.y = -g.s * townK * 1.9; m.outside.visible = townK > 0.01; once('shutdoors', open, () => { if (!open && f.phase === 'town') play('doors', [16.4, 1.4, -4.7], { volume: 1 }); });
    const live = f.phase === 'live', jump = party >= 0 && party < 40 ? 1 : live ? 0.3 : 0, still = f.phase !== 'town' && !jump; for (const o of m.town) o.visible = true; if (still && townStill) return void 0; townStill = still;
    seats.forEach((q, i) => { walk(q.w, (el - q.late) * q.v, spotNow); const on = spotNow.on, bob = on ? Math.abs(Math.sin(now / 95 + q.beat)) * 0.07 : jump ? Math.max(0, Math.sin(now / 125 + (jump === 1 ? q.beat : 0))) * 0.13 * jump : 0; body.position.set(spotNow.x, spotNow.y + bob, spotNow.z); body.rotation.set(0, on ? spotNow.ry : Math.PI + Math.sin(q.beat) * 0.2, on ? Math.sin(now / 95 + q.beat) * 0.06 : 0); body.scale.setScalar(el < q.late ? 0.0001 : q.size); body.updateMatrix(); for (const o of m.town) o.setMatrixAt(i, body.matrix); }); for (const o of m.town) o.instanceMatrix.needsUpdate = true;
  }
  const rideOf = (key, pts) => (spotAt[key] ??= steps(pts));
  function people(p, now, dt) {
    const g = p.game, f = p.final, ref = m.ref, all = p.done.all, el = f.phase === 'town' ? (now - f.at) / 1000 : 99, party = wonAt !== null, k = 1 - Math.exp(-11 * dt);
    // Mr. Blevins
    const showing = p.show.at && now >= p.show.at && now < p.show.at + D.SHOW_MS && !all; let sig = 'rest', st = t;
    if (all) { walk(rideOf('ref', [[D.REF[0], 0, D.REF[1]], [-2.7, 0, -7.75], [4.0, 0, -7.7], [D.REF_FINAL[0], 0, D.REF_FINAL[1]]]), (el - 3) * 1.7, spotNow); ref.position.set(spotNow.x, spotNow.on ? Math.abs(Math.sin(t * 7)) * 0.03 : 0, spotNow.z); ref.rotation.y = turnTo(ref.rotation.y, spotNow.on ? spotNow.ry : 0.15, 7, dt); sig = p.old.at === 'ref' ? 'ball' : party ? 'jump' : f.phase === 'live' && now - f.at < 900 && f.leg === 0 ? 'whistle' : 'rest'; } else {
      const c = ctx.nearest?.(ref.position.x, ref.position.z) ?? eye(), d = Math.hypot(c.x - ref.position.x, c.z - ref.position.z), face = showing || d > 7 || c.z < ref.position.z ? 0 : clamp(Math.atan2(c.x - ref.position.x, c.z - ref.position.z), -0.8, 0.8); ref.rotation.y = turnTo(ref.rotation.y, face, 5, dt);
      if (showing) { const q = now - p.show.at - 700, i = Math.floor(q / D.CALL_MS), inn = q - i * D.CALL_MS; sig = i >= 0 && i < 4 && inn < D.CALL_MS - 380 ? D.CALLS[g.calls[i]].id : 'rest'; st = Math.max(0, inn) / 1000; once('refcall', [p.show.at, sig === 'rest' ? -1 : i], () => { if (sig !== 'rest') play('cloth', ref, { volume: 0.8 }); }); } else sig = t < nodUntil ? 'nod' : p.old.at === 'ref' && !(refBounce && t < refBounce.until) ? 'ball' : 'rest';
    }
    ref.pose(signal(sig, st), k); ref.body.rotation.x = t < nodUntil ? Math.max(0, Math.sin(t * 7)) * 0.12 : damp(ref.body.rotation.x, 0, 8, dt); ref.body.rotation.y = t < noUntil ? Math.sin(t * 11) * 0.28 : damp(ref.body.rotation.y, 0, 8, dt); ref.body.scale.y = 1 + Math.sin(t * 1.7) * 0.006;
    if (refBounce && t > refBounce.until) refBounce = null; if (refBounce && !refBounce.hit && t > refBounce.from + 0.67) { refBounce.hit = true; play('flat', ref, { volume: 0.8 }); }
    if (!all) return;
    // the old Percolators: on the bench, or on a mark if there aren't enough of you
    const cast = f.phase === 'live' ? f.cast : casting(room()); m.olds.forEach((o, i) => {
      const touch = g.play.touch.indexOf(i), stand = cast[touch] === 'npc', s = g.play.place[i], [mx, mz] = D.PLACES[s].at, seat = [8.35 + i * 0.86, 0.44, -9.38], key = `old${i}${stand}`, w = rideOf(key, stand ? [DOOR, [14.3, 0, -5], [mx + 0.01, 0, mz]] : [DOOR, [14.2, 0, -7.6], [seat[0], 0, -8.6], seat]); walk(w, (el - 2.2 - i * 0.45) * 3.4, spotNow); const holding = f.phase === 'live' && f.holder === 'npc' && f.leg === touch, act2 = party ? 'cheer' : holding ? 'ball' : stand && !spotNow.on && f.phase === 'live' && f.leg === touch - 1 ? 'up' : 'rest';
      if (el >= 99 && o.home !== key) { o.home = key; o.position.set(spotNow.x, spotNow.y, spotNow.z); } if (el < 99) { o.home = key; o.position.set(spotNow.x, spotNow.y, spotNow.z); } o.position.y = spotNow.y + (spotNow.on ? Math.abs(Math.sin(t * 9 + i)) * 0.05 : party ? Math.abs(Math.sin(t * 5 + i)) * (stand ? 0.2 : 0.06) : 0);
      const to = holding ? D.placeOfTouch(g, touch + 1) : touch ? (touch === 3 ? D.STAR : D.placeOfTouch(g, touch - 1)) : [8, 0]; o.rotation.y = turnTo(o.rotation.y, spotNow.on ? spotNow.ry : stand ? Math.atan2(to[0] - mx, to[1] - mz) : 0, 7, dt); o.pose(signal(act2, t + i * 0.3), k);
    });
    // the Typewriters: four of them in the way, and one under the basket
    m.guards.forEach((o, i) => { let x, z, up = false; if (i < 4) { const q = D.guardAt(g, i, now); x = q.x; z = q.z; up = Math.abs(q.off) < 0.5 && f.phase === 'live'; } else [x, z] = D.TALL_GUARD; const w = rideOf(`g${i}`, [DOOR, [14.2, 0, i === 3 ? 0 : -3.6], [i < 4 ? D.placeOfTouch(g, i + 1)[0] * 0.8 + 1.2 : D.TALL_GUARD[0], 0, i < 4 ? D.placeOfTouch(g, i + 1)[1] * 0.8 : D.TALL_GUARD[1]]]), d = (el - 1.6 - i * 0.4) * 3.6; walk(w, d, spotNow); const come = clamp(1 - (d - w.sum) / 1.6), ox = spotNow.on ? spotNow.x : x + (spotNow.x - x) * come, oz = spotNow.on ? spotNow.z : z + (spotNow.z - z) * come, moving = spotNow.on || i < 4; o.position.set(ox, moving && !party ? Math.abs(Math.sin(t * 6 + i)) * 0.035 : 0, oz); const line = i < 4 ? D.passLine(g, i) : null, face = spotNow.on ? spotNow.ry : line ? Math.atan2(line[0][0] - line[1][0], line[0][1] - line[1][1]) : -H; o.rotation.y = turnTo(o.rotation.y, face, 8, dt); o.pose(signal(party ? 'rest' : up ? 'guard' : 'rest', t + i), k); });
    { const o = m.coach; walk(rideOf('coach', [DOOR, [14.2, 0, -7.2], [D.COACH[0], 0, -7.6], [D.COACH[0], 0, D.COACH[1]]]), (el - 1.5) * 3.2, spotNow); o.position.set(spotNow.x, spotNow.on ? Math.abs(Math.sin(t * 8)) * 0.04 : party ? Math.abs(Math.sin(t * 5)) * 0.18 : 0, spotNow.z); o.rotation.y = turnTo(o.rotation.y, spotNow.on ? spotNow.ry : 0.1, 7, dt); o.pose(party ? signal('cheer', t) : signal('ball', t), k); }
    // the marks on the floor, and the way the next pass goes
    const marksOn = f.phase === 'ready' || f.phase === 'live' || f.phase === 'town'; m.marks.forEach((o, s) => { o.visible = marksOn && !party; const touch = g.play.touch.findIndex((i) => g.play.place[i] === s), who = cast[touch], label = who === 'npc' ? NAMES[g.play.touch[touch]] : who === me() ? 'YOU' : nameOf(who), hot = f.phase === 'live' && (f.leg === touch && touch !== 2 || f.leg + 1 === touch); once(`mark${s}`, [touch, label, hot], () => paint(o, { n: touch + 1, name: label, now: hot })); });
    const L = m.lane, on = f.phase === 'live' && f.leg < 4 && !f.pass && f.holder; L.visible = Boolean(on); if (on) { const [a, b] = D.passLine(g, f.leg), len = Math.hypot(b[0] - a[0], b[1] - a[1]); L.position.x = (a[0] + b[0]) / 2; L.position.z = (a[1] + b[1]) / 2; L.scale.x = len; L.rotation.z = -Math.atan2(b[1] - a[1], b[0] - a[0]); once('lane', Math.round(len * 10), () => { L.material.map.repeat.x = len / 0.5; }); }
  }

  // ---------- Every frame ----------
  const keyFrom = new THREE.Vector3(4, 15, -7), lampFrom = new THREE.Vector3(0.35, 3.12, -0.25);
  function update(dt, s) {
    t = ctx.time?.(dt) ?? t + dt; const p = s?.puzzle; { const c = eye(), inside = shownZone === 'rooms'; carryLight(m.key, c.x, inside ? 0 : Math.round(c.y), c.z, inside ? lampFrom : keyFrom); }
    if (!p) { lobby(dt); return; }
    const now = hostNow(), f = p.final, zone = placeAt(feet()); if (soft.size) { softSolids([...soft], solidChanged); for (const o of soft) if (o.userData.collider) soft.delete(o); }
    showZone(zone); slideRows(dt, false); dribble(p, s, now, dt); balls(p, now, dt); people(p, now, dt); town(p, now, dt); dots(); drips(dt);
    for (const a of m.leverArms) a.rotation.x = damp(a.rotation.x, a.to, 9, dt); for (const d of Object.values(m.doors)) { if (d.k !== d.to) d.k = clamp(d.k + Math.sign(d.to - d.k) * dt / 1.1); d.rotation.y = d.right * Math.PI * ease(d.k); }
    m.pump.k = Math.max(0, (m.pump.k ?? 0) - dt / 0.45); m.pump.rod.position.y = -0.2 * Math.sin((m.pump.k ?? 0) * Math.PI); for (const o of Object.values(m.buttons)) { o.k = Math.max(0, (o.k ?? 0) - dt / 0.3); o.position.y = 0.935 - 0.025 * Math.sin(o.k * Math.PI); } handsetK = damp(handsetK, document.querySelector('.lt-phone') ? 1 : 0, 8, dt); m.handset.position.y = 0.9 + handsetK * 0.35;
    const secs = Math.ceil(secondsLeft(f, p.won ? p.when.win : now)), good = p.done.score; once('board', [p.score, secs, good, p.won, f.phase], () => paint(m.board, { home: p.score[0], guest: p.score[1], clock: `0:0${secs}`, note: p.won ? 'FINAL' : f.phase === 'live' ? 'TIME IN' : f.phase === 'ready' ? 'READY' : 'TIME-OUT', good }));
    // nudge the host (the first in the list often, the others now and then, in case the first has wandered off)
    const i = s.players?.findIndex((q) => q.id === me()) ?? 0, hot = f.phase === 'live' || p.balls.some((b) => b.fly) || p.old.at === 'fly' || (Object.keys(p.socks).length && !p.done.sock), often = hot ? 110 : f.phase === 'town' ? 400 : 700; if (s.startedAt && !p.won && performance.now() - lastTick > (i <= 0 ? often : hot ? 420 + i * 90 : 1300 + i * 170)) { lastTick = performance.now(); ctx.request('tick', {}); }
    const [x, y, z] = feet(); if (y < -4 && y > -500) ctx.teleport(z > 13 ? [-14.2, 0.02, 14.3] : [0, 0.02, 4]); void x;
    const loud = p.won ? clamp(1 - (performance.now() - (wonAt ?? 0) - 26000) / 20000, 0.25, 1) * 0.9 : f.phase === 'town' ? clamp((now - f.at) / 6000) * 0.7 : p.done.all ? 0.5 : 0, room2 = zone === 'court' || zone === 'stands' || zone === 'deck' ? 1 : 0.45; loops.loud = damp(loops.loud ?? 0, loud * room2, 2, dt); once('crowdV', Math.round(loops.loud * 40), () => loops.crowd?.setVolume?.(loops.loud)); loops.beat = damp(loops.beat ?? 0, f.phase === 'live' ? 0.65 : 0, 3, dt); once('stompV', Math.round(loops.beat * 40), () => loops.stomp?.setVolume?.(loops.beat));
    if (p.won) finale(dt);
  }
  function drips(dt) { m.drips.forEach((o, i) => { const k = ((t + i * 0.83) % 3.2) / 3.2, fall = k * 3.2 - 1.7; const y = fall < 0 ? 8.75 : 8.75 - 4.9 * fall * fall; o.visible = fall > -0.5 && y > 0.25; o.position.y = Math.max(0.25, y); o.scale.setScalar(fall < 0 ? 0.6 + (0.5 + fall) * 0.8 : 1); if (fall > 0 && y <= 0.25 && !o.hit) { o.hit = true; if (state) play('drip', [o.position.x, 0.3, o.position.z], { volume: 0.55, rate: 0.9 + i * 0.09 }); } if (fall < 0) o.hit = false; }); void dt; }

  // ---------- The end, thirty-one years late ----------
  const beats = new Set(), conf = new THREE.Object3D(); m.confetti.visible = false;
  function finale(dt) {
    if (wonAt === null) return; const el = (performance.now() - wonAt) / 1000, at = (k, sec, fn) => { if (el >= sec && !beats.has(k)) { beats.add(k); if (el < 45) fn(); } };
    at('horn', 0.1, () => { play('horn', [0, 6.4, -10], { volume: 1.2 }); play('cheer', null, { volume: 1 }); say(`${nameOf(P().news.by)} got it in! PERCOLATORS WIN, ${P().score[0]} to ${P().score[1]}. Final. FINAL. It's over. It's finally over.`, 8000); }); at('tune', 1.2, () => play('finale', null, { volume: 0.9 })); at('cheer2', 4.5, () => play('cheer', null, { volume: 0.8 })); at('ref', 8, () => { play('harrumph', m.ref, { volume: 1.1 }); say('"In thirty-one years," says Mr. Blevins, "I have had a great deal to say. I\'ll start with the parking."', 8000); });
    const o = m.confetti; o.visible = el < 40; if (!o.visible) return; for (let i = 0; i < o.count; i++) { const a = i * 2.39996, r = 0.6 + ((i * 53) % 100) / 100 * 9, fall = 0.9 + ((i * 31) % 10) * 0.05, y = 8.4 - ((el * fall + ((i * 17) % 97) / 97 * 8.4) % 8.4), start = clamp(el * 1.2 - ((i * 17) % 97) / 97); conf.position.set(4.5 + Math.cos(a) * r + Math.sin(el * 1.7 + i) * 0.2, y, Math.sin(a) * r * 0.75); conf.rotation.set(el * 3 + i, el * 2 + i * 1.3, i); conf.scale.setScalar(start > 0 && y > 0.05 ? 1 : 0.0001); conf.updateMatrix(); o.setMatrixAt(i, conf.matrix); } o.instanceMatrix.needsUpdate = true; void dt;
  }

  // ---------- What the crosshair says ----------
  const left = (k) => Math.max(0, Math.ceil(((P().jam[k] ?? 0) - hostNow()) / 1000)), wait = (k) => (left(k) ? ` · wait ${left(k)} s` : ''), title = (k) => T.NOTES[k]?.title ?? D.PEOPLE[+k.slice(4)].name;
  const roundHands = (k, id) => ['ball', 'sock'].includes(k) && ['ball', 'snack', 'shirt', 'hook', 'card'].includes(id); // (you can't pick these up now)
  function prompt(obj) {
    const p = P(); if (!p) return ''; const u = obj.userData, mine = holds(), k = mine?.k, f = p.final, numbers = p.game.shirts; if (roundHands(k, u.id)) return '';
    switch (u.id) {
      case 'note': return `E · ${title(u.note)}`; case 'card': return `E · ${D.PEOPLE[u.i].name}'s card`; case 'book': return 'E · The Percolators\' scorebook'; case 'typer': return 'E · Miss Klack\'s typewriter';
      case 'shirt': { if (p.done.five) return 'The rest of the shirts'; const own = k === 'shirt' && mine.i === u.i, gone = p.hang.includes(u.i) || Object.values(p.hold).some((q) => q.k === 'shirt' && q.i === u.i); return own ? `E · Hang number ${numbers.rail[u.i]} back` : gone ? '' : `E · ${k === 'shirt' ? 'Swap for' : 'Take'} number ${numbers.rail[u.i]}`; }
      case 'hook': { const on = p.hang[u.h], who = NAMES[u.h]; return p.done.five ? `${who}, number ${numbers.numbers[u.h]}` : k === 'shirt' ? `E · Hang number ${numbers.rail[mine.i]} on ${who}'s hook` : on !== null ? `E · Take number ${numbers.rail[on]} off ${who}'s hook` : `${who}'s hook. It wants a shirt.`; }
      case 'hamper': return D.lockerOpen(p) ? 'Socks' : k === 'sock' ? 'E · More socks' : 'E · A handful of rolled-up socks'; case 'ball': return u.i === 'old' ? 'E · The ball of 1962' : 'E · A ball';
      case 'rack': return p.done.all ? '' : k === 'ball' ? 'E · Put the ball back' : 'E · Take a ball'; case 'lever': { const second = Boolean(p.levers & (1 << u.k)); return `E · ${D.LETTERS[u.k + (second ? 0 : 3)]} out, ${D.LETTERS[u.k + (second ? 3 : 0)]} in`; }
      case 'stairs': return 'E · Open the back stairs'; case 'stairs-out': return 'It only opens from the other side'; case 'lock': return p.done.door ? 'The coach\'s door is open' : `E · Eight buttons${wait('door')}`; case 'phone': return p.done.door ? 'E · Call the bus' : '';
      case 'ref': if (p.done.all) return f.phase === 'town' ? 'He\'s getting ready to say something' : f.phase === 'ready' ? (casting(room())[0] === me() ? 'E · Take the ball: TIME IN' : `${nameOf(casting(room())[0])} takes the ball from him`) : ''; return k === 'old' ? `E · Give Mr. Blevins the ball${wait('ball')}` : p.done.door ? 'E · Mr. Blevins' : p.show.at && hostNow() < p.show.at + D.SHOW_MS ? 'Watch his hands' : 'E · Ask Mr. Blevins about the calls';
      case 'reset': return p.done.score ? '' : 'E · START OVER'; case 'horn': return p.done.score ? '' : `E · HORN: that's the score${wait('score')}`;
      case 'stand': return k === 'old' ? 'E · Put the ball on the pump' : p.old.at === 'stand' ? 'E · Take the ball' : 'It\'s missing a ball. An old one.'; case 'pump': return p.old.at !== 'stand' ? (u.by > 0 ? 'The pump' : 'A valve key') : u.by > 0 ? 'E · One pump' : 'E · Let one pump\'s worth out';
      case 'chart': return k === 'old' || p.old.at === 'stand' ? 'E · Drop the old ball from six feet' : 'Inches, from the floor. For testing a ball.'; case 'plan': return p.done.play ? 'ONE MORE CUP, exactly as she drew it' : 'E · The coach\'s board';
      case 'snack': return 'E · Snacks and coffee'; case 'radio': return 'E · The press radio'; case 'coach': return 'E · Coach Dunphy';
    }
    return '';
  }

  // ---------- Pressing E ----------
  async function act(action, payload) { const res = await ctx.request(action, payload); react(action, payload ?? {}, res, null); return res; }
  function interact(obj) {
    const p = P(); if (!p) return; const u = obj.userData, k = holds()?.k;
    if (roundHands(k, u.id)) return; // both hands on something round: that's a throw
    if (k === 'old' && p.final.phase === 'live') return; hitAt = performance.now();
    switch (u.id) {
      case 'note': act('read', { note: u.note }); play('page', null, { volume: 0.4 }); return openNote(u.note); case 'card': act('read', { note: `card${u.i}` }); play('page', null, { volume: 0.4 }); return openCard(u.i);
      case 'book': act('read', { note: 'bookmarks' }); play('page', null, { volume: 0.4 }); return openScorebook(); case 'typer': act('read', { note: 'klack' }); play('key', null, { volume: 0.6 }); return openTyper();
      case 'shirt': return p.done.five ? say('The bowling team\'s, and whoever\'s left.', 2500) : act('shirt', { i: u.i }); case 'hook': return p.done.five ? null : act('hook', { h: u.h }); case 'hamper': return act('sock');
      case 'ball': return act('take', { i: u.i }); case 'rack': return p.done.all ? null : act('rack'); case 'lever': return act('lever', { k: u.k }); case 'stairs': return act('stairs'); case 'stairs-out': play('click', null, { volume: 0.5 }); return say(REASONS['wrong-side'], 3000);
      case 'lock': return p.done.door ? null : openLock(); case 'phone': return p.done.door ? openPhone() : null; case 'plan': return openPlan();
      case 'ref': return p.done.all ? (p.final.phase === 'live' ? null : act('start')) : act('ask'); case 'reset': m.buttons.reset.k = 1; play('click', null, { volume: 0.6 }); return p.done.score ? null : act('reset'); case 'horn': m.buttons.horn.k = 1; return p.done.score ? play('click', null, { volume: 0.6 }) : act('horn');
      case 'stand': return act('stand'); case 'pump': return p.old.at === 'stand' ? act('pump', { by: u.by }) : say(REASONS['no-old'], 3000); case 'chart': return act('test');
      case 'snack': play('perk', null, { volume: 0.2 }); return say(SNACKS[snackN.snack++ % SNACKS.length], 5000); case 'radio': play('charge', null, { volume: 0.25, rate: 0.9 }); return say(RADIO[snackN.radio++ % RADIO.length], 5500); case 'coach': return coachSays(COACH[snackN.coach++ % COACH.length], 5500);
    }
  }

  // What everybody sees and hears when someone does something. by: who did it (null: I did)
  function react(action, payload, r, by) {
    if (!r) return; const mine = by === null, who = mine ? null : ctx.others.get(by)?.mesh ?? null;
    if (!r.ok) {
      if (['wrong-calls', 'wrong-score', 'bad-bounce', 'wrong-play'].includes(r.reason)) {
        const secs = Math.max(1, left(r.job) || 10); noUntil = t + 1.6; if (r.reason === 'bad-bounce') { refBounce = { from: t, until: t + 1.5, good: false }; noUntil = t + 3.2; } play(r.reason === 'wrong-score' ? 'horn' : 'no', r.reason === 'wrong-score' ? [0, 6.4, -10] : null, { volume: r.reason === 'wrong-score' ? 0.8 : 0.5 });
        const text = { 'wrong-calls': `Bzzt. That isn't what he showed you. The buttons sulk for ${secs} seconds.`, 'wrong-score': `BWAAAMP. Mr. Blevins looks at the board, and slowly shakes his head. (The horn needs ${secs} seconds to get its breath back.)`, 'bad-bounce': `Mr. Blevins bounces it once and frowns. ${r.inch < D.LEGAL_BOUNCE[0] ? 'Too low.' : 'Too high.'} That cost it a pump, too. (He'll look again in ${secs} seconds.)`, 'wrong-play': `"No, no, no," says Coach Dunphy. "That's not my play. That's a traffic accident." (Give her ${secs} seconds.)` }[r.reason];
        return void setTimeout(() => say(text, 6000), r.reason === 'bad-bounce' ? 1400 : 0);
      }
      if (!mine || ['tick', 'dribble'].includes(action)) return; if (action === 'throw' && r.reason === 'empty') return;
      const text = r.reason === 'jammed' ? `${{ door: 'The buttons are still sulking', score: 'The horn\'s still out of breath', ball: 'Mr. Blevins is still shaking his head', play: 'Coach Dunphy is still counting to ten' }[r.job]}: ${r.left} more second${r.left === 1 ? '' : 's'}.` : r.reason === 'in-the-way' ? `${nameOf(r.who)}${r.who === me() ? ' are' : ' is'} standing right where the bleachers go!` : r.reason === 'not-yours' ? `${nameOf(r.who)} ${r.who === me() ? 'have' : 'has'} the first touch. ${r.who === me() ? 'You' : 'They'} take the ball.` : r.reason === 'busy' && action === 'ask' ? 'He\'s in the middle of it. Watch his hands.' : REASONS[r.reason];
      if (text) { play('no', null, { volume: 0.35 }); say(text, 3600); } return;
    }
    switch (action) {
      case 'shirt': play('hanger', who, { volume: 0.6 }); break; case 'hook': play('hanger', who, { volume: 0.7 }); if (mine && r.notYet) say('Five shirts up. But the door hasn\'t moved, so one of them (at least) is on the wrong hook.', 5000); break;
      case 'sock': play('cloth', who, { volume: 0.6 }); if (mine && !told.sock) { told.sock = true; say('Hold the mouse button (or F), look at the hoop, and let go.', 5000); } break; case 'rack': case 'take': play('grab', who, { volume: 0.6 }); if (mine && !r.back && !r.old && !told.ball) { told.ball = true; say('Walk to dribble. Hold the mouse button (or F) to throw, Q to put it down.', 5000); } break;
      case 'throw': if (!mine) play('toss', who, { volume: 0.7 }); break; case 'drop': play('cloth', who, { volume: 0.4 }); break;
      case 'dribble': play('dead', who, { volume: 1 }); if (mine && stageOf(P()) !== 'final') say(r.fresh ? `THUD. A dead board! It gets a chalk cross. That's ${P().chalk.length} of ${D.DEAD_N}.${r.all ? ' That\'s all of them.' : ''}` : 'THUD. Yes, that one\'s still dead.', 3500); break;
      case 'ask': if (r.nod) { nodUntil = t + 2.2; if (mine) say('Mr. Blevins nods. He\'d say something, but it\'s a time-out.', 3500); } else if (r.job === 'ball') refBounce = { from: t, until: t + 1.5, good: true }; else if (mine) say('Four calls. Watch his hands!', 1300); break; case 'certify': if (r.job === 'ball') refBounce = { from: t, until: t + 1.5, good: true }; break;
      case 'call': play('magnet', D.OFFICE_LOCK && [D.OFFICE_LOCK[0], 1.4, 15.3], { volume: 0.7 }); break; case 'reset': if (!mine) m.buttons.reset.k = 1; if (mine) say('Back to Thursday\'s score.', 2200); break; case 'horn': if (!mine) m.buttons.horn.k = 1; break;
      case 'stand': play('grab', who, { volume: 0.5 }); if (mine && r.put) say(`It feels ${T.pumpFeel(P().old.lb)}.`, 3000); break; case 'pump': m.pump.k = r.by > 0 ? 1 : m.pump.k; play(r.by > 0 ? 'pump' : 'hiss', [D.PUMP[0], 1, D.PUMP[1]], { volume: 0.8 }); if (mine) say(`It feels ${T.pumpFeel(P().old.lb)}.`, 2200); break;
      case 'phone': play('pickup', who, { volume: 0.6 }); setTimeout(() => play('talk', who, { volume: 0.5, rate: [0.78, 1.15, 1.32, 0.88, 0.7][r.i] }), 350); break; case 'plan': play('magnet', who ?? null, { volume: 0.5 }); break;
      case 'pass': play('toss', who, { volume: 0.8 }); break; case 'read': if (r.fresh && mine) say('Copied into the notebook (B) for everybody.', 3000); break;
    }
  }

  // ---------- Panels ----------
  const callsText = () => D.CALLS.map((c) => `${c.name}: ${c.how}`).join('\n'), noteText = (k) => { const g = P().game; return k === 'gazette' ? T.gazetteText(g) : k === 'klack' ? T.klackText(g, D.klackLines(g), D.slipped) : k === 'signals' ? `KNOW YOUR REFEREE\n\n${callsText()}` : k.startsWith('card') ? T.cardText(g, +k[4]) : T.NOTES[k].text; };
  function openNote(k) { ui.open(T.NOTES[k].title, (b) => { if (k === 'signals') b.append(canvas(1536, 922, (c, w, q) => X.poster(c, w, q), 46)); b.append(paper(noteText(k))); }, { wide: true }); }
  function openCard(i) { ui.open(D.PEOPLE[i].name, (b) => b.append(h('div', { style: 'display:flex;gap:18px;align-items:center;flex-wrap:wrap;justify-content:center' }, h('div', { style: 'flex:0 0 200px' }, canvas(420, 590, (c, w, q) => X.tradingCard(c, w, q, { i }), 44)), h('div', { style: 'flex:1 1 300px' }, paper(T.cardText(P().game, i))))), { wide: true }); }
  const drawBook = () => canvas(1600, 980, (c, w, q) => X.book(c, w, q, { game: P().game }), 52);
  function openScorebook() { ui.open('The Percolators\' scorebook', (b) => b.append(drawBook(), paper(T.NOTES.bookmarks.text)), { wide: true }); }
  function openTyper() {
    let line = null; const scrap = ctx.draft('scrap', { text: '' }, () => { if (line) line.textContent = scrap.v.text || ' '; }), put = (c) => { const was = scrap.v.text; scrap.set({ text: c === null ? was.slice(0, -1) : c === '' ? '' : (was + c).slice(-46) }); play(c === '' ? 'carriage' : 'key', null, { volume: 0.5, rate: c === '' ? 1 : 0.95 + Math.random() * 0.1 }); };
    ui.open('Miss Klack\'s typewriter', (b) => {
      const page = h('div', { class: 'paper typed', textContent: noteText('klack'), style: 'white-space:pre-wrap;overflow-x:auto' }), sheet = h('div', { class: 'paper typed', style: 'min-height:2.2em;white-space:pre-wrap;overflow-wrap:anywhere', textContent: scrap.v.text || ' ' }); line = sheet;
      b.append(page, h('div', { class: 'lt-desk' }, h('div', { class: 'lt-keys' }, ...D.KEYS.map((row) => h('div', {}, ...[...row].map((c) => btn(c, () => put(c)))))), h('div', {}, small('Her keys still work. Try things out on the scrap paper:'), sheet, h('div', { class: 'lt-tabs' }, btn('Space', () => put(' ')), btn('Back', () => put(null)), btn('New line', () => put(''))))));
    }, { wide: true, onKey: (e) => { if (e.ctrlKey || e.metaKey || e.altKey) return false; if (e.key === 'Backspace') { put(null); return true; } const c = e.key.length === 1 ? e.key.toUpperCase() : ''; if (c === ' ' || (c && D.KEYS.some((r) => r.includes(c)))) { put(c); return true; } return false; } });
  }
  function openLock() {
    ui.open('The coach\'s door', (b, p) => { const n = p.pad.length, l = left('door'); b.append(h('div', { class: 'screen-text', textContent: l ? 'BZZT.  THAT ISN\'T IT.' : `${'● '.repeat(n)}${'○ '.repeat(4 - n)}`.trim(), style: 'text-align:center' }), h('div', { class: 'lt-calls', style: 'margin:12px 0' }, ...D.CALLS.map((c, i) => btn(c.name, () => act('call', { i })))), h('div', { class: 'lt-tabs' }, btn('Clear', () => act('call-clear'), '', { disabled: !n })), small('Four bad calls, in order. The poster along the wall says which is which.')); }, { wide: true, watch: (p) => [p.pad, p.wrongs.door], shut: (p) => p.done.door });
  }
  function openPhone() {
    let on = null, show = () => {}; const line = ctx.draft('phone', { on: null }, () => { on = line.v.on; show(); }); play('ring', null, { volume: 0.3 });
    ui.open('The bus', (b, p) => { const out = h('div', { class: 'paper lt-phone', textContent: on === null ? 'Somebody picks up at once. There\'s singing.\n\n"Pickerel Falls bus! Who do you want?"' : T.phoneText(p.game, on) }); show = () => { if (on === null) return; out.textContent = T.phoneText(P().game, on); for (const [k, el] of [...b.querySelectorAll('.lt-tabs button')].entries()) el.classList.toggle('on', k === on); };
      b.append(h('div', { class: 'lt-tabs' }, ...D.PEOPLE.map((q, i) => btn(`${q.short}${p.asked[i] ? ' ✓' : ''}`, () => { line.set({ on: i }); act('phone', { i }); }, i === on ? 'on' : ''))), out, small('Whatever they say goes into the notebook (B), for everybody.')); }, { wide: true, watch: (p) => p.asked });
  }
  function openPlan() {
    let mark = () => {}, redo = () => {}; const at = ctx.hand('plan', () => { redo(); mark(); }); play('click', null, { volume: 0.4 }); // the magnet you're setting
    ui.open('The coach\'s board', (b, p) => {
      const g = p.game, n = g.shirts.numbers, done = p.done.play, tray = h('div', { class: 'lt-tabs', style: 'min-height:46px;margin-top:12px' }), court = h('div', { class: 'lt-court' }, canvas(1280, 880, (c, w, q) => X.chalkCourt(c, w, q), 100)); court.querySelector('canvas').style.cssText = '';
      redo = () => { const spot = at.v; tray.replaceChildren(); if (done) return void tray.append(small('"Side, wing, star, and up. Don\'t drop it this time."')); if (!spot) return void tray.append(small('Press a round magnet to say WHO stood there, or a square one for WHICH TOUCH they had.')); const { s, kind } = spot, now = p.plan[kind][s], put = (v) => { at.set(null); act('plan', { s, kind, v }); }; tray.append(...(kind === 'who' ? n.map((v, i) => btn(String(v), () => put(i), i === now ? 'on' : '')) : [2, 3, 4, 5].map((v) => btn(`Touch ${v}`, () => put(v), v === now ? 'on' : ''))), btn('Take it off', () => put(null), '', { disabled: now === null })); };
      mark = () => { const spot = at.v; for (const el of court.querySelectorAll('button')) { el.classList.toggle('on', Boolean(spot) && el.dataset.k === `${spot.kind}${spot.s}`); at.mark(el, (v) => el.dataset.k === `${v.kind}${v.s}`); } };
      D.PLACES.forEach((q, s) => { const [x, y] = X.onBoard(q.at, 100, 100), who = p.plan.who[s], turn = p.plan.turn[s], pick = (kind) => () => { if (done) return; const v = at.v; at.set(v && v.s === s && v.kind === kind ? null : { s, kind }); }; const a = btn(who === null ? '?' : String(n[who]), pick('who')), c = btn(turn === null ? '?' : String(turn), pick('turn'), 'turn', { disabled: s === 0 }); a.dataset.k = `who${s}`; c.dataset.k = `turn${s}`; court.append(h('div', { class: 'lt-spot', style: `left:${clamp(s ? x : x - 1.6, 11, 89)}%;top:${clamp(y, 13, 86)}%` }, h('div', {}, a, c), h('small', { textContent: q.name }))); });
      b.append(court, tray); if (!done) b.append(h('div', { class: 'lt-tabs' }, btn(left('play') ? `Coach Dunphy is counting to ten` : 'Read it to Coach Dunphy', () => act('tell'), 'primary'))); redo(); mark();
    }, { wide: true, watch: (p) => [p.plan, p.done.play, p.wrongs.play] });
  }
  function openBook() {
    play('page', null, { volume: 0.4 }); let body2 = null;
    const pages = () => { const p = P(), g = p.game, read = Object.keys(p.read), asked = [0, 1, 2, 3, 4].filter((i) => p.asked[i]); return [
      { title: 'What we\'ve read', el: () => paper(read.length ? read.reverse().map((k) => `${(k.startsWith('card') ? 'A card on a locker' : T.NOTES[k].title).toUpperCase()} (${k.startsWith('card') ? 'locker room' : T.NOTES[k].where})\n${noteText(k)}`).join('\n\n· · ·\n\n') : 'Nothing yet. Whatever any of you reads is copied here for everybody.') },
      ...(D.lockerOpen(p) ? [{ title: 'The five', el: () => paper(D.PEOPLE.map((q, i) => `${g.shirts.numbers[i]}   ${q.name}`).join('\n')) }] : []),
      ...(p.seen ? [{ title: 'The calls', el: () => paper(`WHAT MR. BLEVINS SHOWED US, IN ORDER\n\n${g.calls.map((c, i) => `${i + 1}. ${D.CALLS[c].how}${p.read.signals ? `   (${D.CALLS[c].name})` : ''}`).join('\n')}${p.read.signals ? '' : '\n\nThere must be something around here that says what they\'re called.'}`) }] : []),
      ...(p.read.bookmarks ? [{ title: 'The scorebook', el: () => h('div', {}, drawBook(), small('How to read it is on the first page, with everything else we\'ve read.')) }] : []),
      ...(asked.length ? [{ title: 'The phone calls', el: () => paper(asked.map((i) => `${D.PEOPLE[i].name.toUpperCase()}, NUMBER ${g.shirts.numbers[i]}\n${T.phoneText(g, i)}`).join('\n\n· · ·\n\n')) }] : []),
      ...(p.chalk.length || p.read.dead || marksSeen.length ? [{ title: 'Floor and ball', el: () => paper(`DEAD BOARDS FOUND: ${p.chalk.length} of ${D.DEAD_N}\nThey've all got a chalk cross, on the floor in front of the HOME basket.${marksSeen.length ? `\n\nTHE OLD BALL, DROPPED FROM SIX FEET, CAME BACK TO:\n${marksSeen.map((v) => `${v} inches`).join('\n')}` : ''}`) }] : []) ]; };
    const redo = () => { const all = pages(); bookPage = (bookPage + all.length) % all.length; body2.replaceChildren(h('div', { class: 'lt-tabs' }, ...all.map((q, i) => btn(q.title, () => { bookPage = i; redo(); }, i === bookPage ? 'on' : ''))), all[bookPage].el()); };
    ui.open('The notebook', (b) => { body2 = h('div'); b.append(body2); redo(); }, { wide: true, watch: (p) => [p.read, p.seen, p.asked, p.chalk, D.lockerOpen(p), marksSeen.length], onKey: (e) => { if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') { bookPage += e.code === 'ArrowRight' ? 1 : -1; redo(); return true; } return false; } });
  }
  function openHints() {
    let text = 'Coach Dunphy, on the car phone: "What? WHAT? Hal, turn that down. Right. What are you stuck on? I\'ll go easy on you the first time."'; play('talk', null, { volume: 0.4, rate: 1.05 });
    const said = ctx.draft('hints', { text: '' }, () => { text = said.v.text; const el = document.querySelector('#panel-body .screen-text'); if (el) el.textContent = text; });
    if (said.v.text) text = said.v.text;
    ui.open('Ask Coach Dunphy', (b, p) => {
      const ids = availableHints(p), out = h('div', { class: 'screen-text', textContent: text }), name = (id) => T.HINTS.find((q) => q.id === id).name, put = (id, n) => { text = `${name(id)} · ${n}/3\n"${T.hintText(P(), id, n)}"`; const el = document.querySelector('#panel-body .screen-text') ?? out; el.textContent = text; };
      b.append(out, h('div', { class: 'list' }, ...ids.map((id) => { const used = p.hints[id] ?? 0; return h('button', { type: 'button', on: { click: () => { if (used >= 3) return put(id, 3); act('hint', { puzzle: id }).then((r) => { if (r?.ok) { play('talk', null, { volume: 0.4, rate: 1.05 }); said.set({ text: `${name(id)} · ${r.level}/3\n"${T.hintText(P(), id, r.level)}"` }); } }); } } }, name(id), h('small', { textContent: used ? `${used} of 3 asked${used < 3 ? ' · press for the next' : ''}` : 'Not asked yet' })); })));
      if (ids.some((id) => p.hints[id])) b.append(h('div', { class: 'lt-tabs', style: 'margin-top:10px' }, ...ids.flatMap((id) => Array.from({ length: p.hints[id] ?? 0 }, (_, i) => btn(`${name(id)} ${i + 1}`, () => put(id, i + 1))))));
    }, { wide: true, watch: (p) => [p.hints, availableHints(p)] });
  }

  // ---------- In the lobby: a ball that never comes down, and a referee who's seen everything ----------
  const LOBBY = createPuzzle(D.seeded(20)); LOBBY.score = [62, 63]; LOBBY.levers = LOBBY.game.stands.way;
  draw(LOBBY, true); last = null; m.guards.forEach((g) => { g.visible = false; }); m.old.position.set(...D.STUCK); showZone('court', true); m.ref.position.set(D.REF[0], 0, D.REF[1]); m.ref.pose(signal('jump', 0.3)); paint(m.board, { home: 62, guest: 63, clock: '0:04', note: 'TIME-OUT' });
  { const a = [6.6, 1.7, 0.2]; lobbyBall = D.steady(a, D.throwVelocity([0.95, 0.12, 0], 6.6), D.worldOf(LOBBY.game.stands.rows, 0, 'ball'), 1.2); lobbyBall = { a, v: lobbyBall }; }
  function lobby(dt) { if (!lobbyBall) return; const T2 = 1.5, k = (t % 5) / T2, o = m.bounced[0], q = Math.min(k, 1) * T2; o.visible = true; o.fresh.visible = true; o.aged.visible = false; if (k <= 1) o.position.set(lobbyBall.a[0] + lobbyBall.v[0] * q * 0.72, lobbyBall.a[1] + lobbyBall.v[1] * q - 4.9 * q * q, lobbyBall.a[2]); else o.visible = false; o.fresh.rotation.x -= dt * 9; const call = D.CALLS[Math.floor(t / 2.6) % 8].id; m.ref.pose(signal(t % 2.6 < 2.2 ? call : 'rest', t), 1 - Math.exp(-9 * dt)); drips(dt); for (const x of m.town) x.visible = false; [[3.35, 0.4], [4.3, -4.6], [9.4, 3.1]].forEach(([x, z], i) => { m.balls[i].visible = true; m.balls[i].position.set(x, 0.12, z); }); }

  // ---------- HUD ----------
  function status(s) {
    const p = s.puzzle, f = p.final, g = p.game, now = hostNow(); if (!s.startedAt) return 'Waiting to start'; if (p.won) return `FINAL: ${p.score[0]} to ${p.score[1]}`; const ok = (k) => (p.done[k] ? '✓' : '–'), st = stageOf(p);
    if (st === 'locker') return `TIME-OUT: ${D.PAUSED(minutes(now))} · Five shirts ${ok('five')}  One shot ${ok('sock')}`;
    if (st === 'court') return `TIME-OUT: ${D.PAUSED(minutes(now))} · ${CHECKS.map((k) => `${k[0].toUpperCase()}${k.slice(1)} ${ok(k)}`).join('  ')}`;
    const cast = f.phase === 'live' ? f.cast : casting(room()), who = (k) => { const id = cast[k]; return id === 'npc' ? NAMES[g.play.touch[k]] : id === me() ? 'YOU' : nameOf(id); }, mark = (k) => D.PLACES[g.play.place[g.play.touch[k]]].name;
    if (f.phase === 'town') return 'All is as it was. Here they come.'; if (f.phase === 'ready') return cast[0] === me() ? `Take the ball from Mr. Blevins when everybody's on their mark` : `${who(0)} will take the ball. Your first mark: ${mark(cast.indexOf(me()) < 0 ? 0 : cast.indexOf(me()))}`;
    const clock = `0:0${Math.ceil(secondsLeft(f, now))}`, mine = f.holder === me(); if (f.pass) return `${clock} · ${who(f.leg)} to ${who(f.leg + 1)}...`; if (!f.holder) return `${clock} · Loose ball! GET IT!`;
    if (mine) return f.leg === 4 ? `${clock} · Touch 5: SHOOT!` : f.leg === 2 && !f.star ? `${clock} · Touch 3: dribble to the STAR` : `${clock} · Touch ${f.leg + 1}: pass to ${who(f.leg + 1)} (${mark(f.leg + 1)})`;
    const next = cast.indexOf(me(), f.leg + 1); return `${clock} · Touch ${f.leg + 1}: ${who(f.leg)}${next < 0 ? '' : next === f.leg + 1 ? ` · you're NEXT, on mark ${next + 1} (${mark(next)})` : ` · you're touch ${next + 1} (${mark(next)})`}`;
  }
  const PLACE = { court: 'The court', stands: 'The bleachers', tunnel: 'The tunnel', deck: 'The press deck', locker: 'The locker room', cage: 'The equipment cage', office: 'The coach\'s office', stairs: 'The back stairs' }, KEY = (k) => `<kbd>${k}</kbd>`;
  return {
    root, background: SKY, fog: new THREE.Fog(SKY, 60, 160), bounds, interactables,
    named: { ref: m.ref, coach: m.coach }, lobbyView: { position: [-0.6, 2.35, 5.4], lookAt: [7.4, 2.75, -5.6] }, intro: { ...INTRO, see: () => showZone(placeAt(feet())) },
    help: 'WASD move · Shift sprint · Space jump · C crouch · E use · Hold the mouse button (or F) to throw · Q put down · B notebook · H hints · Enter chat · Esc menu',
    apply, prompt, interact, release() {}, update,
    event(msg) { react(msg.action, msg.payload ?? {}, msg.result, msg.from ?? msg.id ?? msg.by ?? ''); },
    movers() { const p = P(); if (!p?.done.all) return []; const f = p.final, list = m.guards.slice(0, 4).map((o) => ({ x: o.position.x, z: o.position.z, r: 0.38, y0: 0, y1: 1.7 })); if (f.phase === 'town') list.push({ x: m.ref.position.x, z: m.ref.position.z, r: 0.36, y0: 0, y1: 1.7 }); m.olds.forEach((o) => { if (o.position.z > -9 && o.home?.endsWith('true')) list.push({ x: o.position.x, z: o.position.z, r: 0.36, y0: 0, y1: 1.7 }); }); return list; },
    key(e) {
      const p = P(); if (!p) return false;
      if (e.code === 'KeyH') { openHints(); return true; } if (e.code === 'KeyB') { openBook(); return true; }
      if (e.code === 'KeyF') { if (!e.repeat) startWind('key'); return true; }
      if (e.code === 'KeyQ') { if (wind) wind = null; else if (holds()) act('drop'); return true; }
      return false;
    },
    hud(s) {
      const p = s.puzzle, q = p.hold[me()], k = q?.k, zone = PLACE[placeAt(feet())] ?? '', live = p.final.phase === 'live', put = ` · ${KEY('Q')} put down · `; let head = '';
      if (wind) { const v = clamp((performance.now() - wind.at) / D.THROW.ms); head = `<b>${'●'.repeat(Math.round(v * 10))}${'○'.repeat(10 - Math.round(v * 10))}</b> let go to throw · ${KEY('Q')} never mind · `; } else if (k === 'shirt') head = `<b>Shirt number ${p.game.shirts.rail[q.i]}</b>${put}`; else if (k === 'sock') head = `<b>${q.n} pair${q.n === 1 ? '' : 's'} of socks</b> · hold the mouse button or ${KEY('F')} to throw · `; else if (k === 'ball') head = `<b>A ball</b> · hold the mouse button or ${KEY('F')} to throw${put}`; else if (k === 'old') head = live ? (p.final.leg < 4 ? `<b>THE BALL</b> · click or ${KEY('F')} to pass · ` : `<b>THE BALL</b> · hold the mouse button or ${KEY('F')} to shoot · `) : `<b>The ball of 1962</b>${put}`;
      return { status: status(s), holding: `${head}${zone} · ${KEY('B')} notebook · ${KEY('H')} hints` };
    },
    heldBy(s, id) { const p = s.puzzle, q = p.hold[id]; if (!q || dr.get(id)?.on) return null; if (id === me() && throwing > performance.now() && q.k !== 'sock' && q.k !== 'shirt') return null; if (q.k === 'shirt') return m.shirts[q.i]; if (q.k === 'old' && (testing(p, hostNow()) || (refBounce && t < refBounce.until && !refBounce.good))) return null; return m.held[q.k] ?? null; },
    playerTag(pl) { const p = state?.puzzle; if (!p) return ''; if (p.done.all && !p.won) { const cast = p.final.phase === 'live' ? p.final.cast : casting(room()), mine = cast.map((id, i) => (id === pl.id ? i + 1 : 0)).filter(Boolean); return mine.length ? ` · touch ${mine.join(' and ')}` : ''; } return p.made[pl.id] ? ` · ${p.made[pl.id]} in` : ''; },
    ending(s) {
      const p = s.puzzle, secs = Math.round((s.escapedAt - s.startedAt) / 1000), slips = Object.entries(p.slips), k = p.hintCount, names = (s.players ?? []).map((q) => q.name).join(', '), tries = p.final.tries, made = p.baskets;
      return { title: 'Time In', delay: 15000, lines: [
        `PERCOLATORS ${p.score[0]}, TYPEWRITERS ${p.score[1]}. The Coffee Cup stands at 7 to 6, and the longest game in the world is over.`,
        { text: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, stat: true },
        `The time-out lasted ${D.PAUSED(secs / 60)}. Mr. Blevins says it was the coffee.`,
        `${p.shots} shot${p.shots === 1 ? '' : 's'}, ${made} basket${made === 1 ? '' : 's'}${tries ? `, and the last four seconds took you ${tries + 1} tries` : ', and the last four seconds went right the first time'}.`,
        slips.length ? `Along the way: ${slips.map(([a, c]) => `${a}${c > 1 ? ` (x${c})` : ''}`).join(', ')}.` : 'Not one wrong answer. Miss Klack has put that in the book, in ink.',
        k ? `Coach Dunphy gave ${k} hint${k > 1 ? 's' : ''}, and enjoyed every one.` : 'Nobody asked Coach Dunphy anything. She\'s a little hurt.', `The five: ${names}${(s.players ?? []).length < 5 ? ', and whoever was on the bench' : ''}.`,
      ] };
    },
    dispose() { canvasEl.removeEventListener('mousedown', onDown); window.removeEventListener('mouseup', onUp); window.removeEventListener('keyup', onKeyUp); window.removeEventListener('blur', onBlur); for (const l of Object.values(loops)) l?.stop?.(); root.traverse((o) => { o.geometry?.dispose?.(); }); },
  };
}
