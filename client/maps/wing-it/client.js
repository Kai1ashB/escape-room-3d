// Wing It, the players' side: draws the barn, the flight and the meadow from the room state, moves every
// bird in them, and turns aiming and E into actions for the host (rules.js). Opens the close-ups: the
// carriers, the feather drawers, the wing chart, the field guide (B) and the Professor (H).
import * as THREE from 'three';
import { audio } from '../../audio.js';
import { movingSolids, softSolids } from '../../drop.js';
import { inFront } from '../../held-view.js';
import { h, btn, small, paper, canvas, panels } from '../panel-kit.js';
import { buildWorld } from './world.js';
import { registerSounds } from './sounds.js';
import * as D from './data.js';
import * as X from './textures.js';
import * as B from './birds.js';
import { availableHints, brownFree, createPuzzle, doorsOpen, drawerFull, fanOf, flying, gateOpen, pigeonHome, pinsBack, stageOf } from './rules.js';
import { INTRO } from './intro.js';

const REASONS = {
  'need-two': 'This takes two of you. Wait for your partner.', 'too-far': 'Get a little closer.', 'already-done': 'That one\'s already done.', bad: 'That won\'t work.', finished: 'They\'re gone. Look up!', 'not-yet': 'Not yet. One thing at a time.', 'hands-full': 'Your glove is taken. Q puts that back.', 'someone-else': 'Your partner has that one.', 'empty-handed': 'You aren\'t carrying anything.',
  'need-brown': 'Bring a brown bird first: walk up to one and offer your glove.', 'box-full': 'There\'s a bird in that box already.', 'browns-wrong': 'Six full boxes, but', 'tags-missing': 'Hang a name on all five carriers first.', 'songs-wrong': 'Silence. Then all five start complaining at once. At least one of them has the wrong name.',
  'need-pigeon': 'Fetch a pigeon first.', 'pad-full': 'There\'s a pigeon on that side already.', 'rung-full': 'There\'s a pigeon on that rung already.', 'pigeons-wrong': 'SQUABBLE! All six go home in a huff. That isn\'t the order.',
  'need-feather': 'Fetch a feather from the drawers, under the loft.', 'gap-full': 'Your glove is full, so that feather stays where it is.', 'drawer-empty': 'That feather is out already.', 'wing-wrong': 'Duchess looks along her wing, shudders, and shakes all three out again. At least one of them is wrong.',
  'nobody-has-her': 'Duchess is on her perch. One of you takes her on the glove first.', 'you-have-her': 'She\'s on your glove. The one she ISN\'T with whistles.', flying: 'She\'s in the air!', 'not-in-flight': 'Both of you have to be inside the flight.', 'too-close': 'You\'re too close together. She\'d rather walk.', 'too-long': 'You\'re too far apart. She pretends she can\'t hear you.', 'deck-in-way': 'There\'s a deck between you. She isn\'t going to fly through a floor.',
  'need-party': 'Nobody to let go. Carry somebody here first.', 'hawk-last': 'Not yet! Nobody else will come outside with a hawk overhead. Duchess goes last.', running: 'You\'re already off!', 'no-hint': 'The Professor has nothing more to say about that one.', 'unknown-action': '', 'unknown-player': '', tick: '',
};
const MISS = { over: 'She goes over the top of the hoop.', under: 'She goes under the hoop.', left: 'She goes past the left side of it.', right: 'She goes past the right side of it.', far: 'She flies straight to you, nowhere near the hoop.', edge: 'She comes at the hoop edge-on and goes around it.' };
const SULKS = ['Violet looks at you as if you\'d asked her to juggle.', 'The pigeons sit in their basket and coo at you. Something\'s in the way here, or something\'s missing.', 'Bill looks around for some water to run on. He looks at you.', 'The swifts don\'t move. Nothing to fall off, here.', 'Eleven small birds look around for breakfast, and don\'t see any.', 'Duchess tests the air with one wing, and folds it again. Nothing\'s going up from here.'];
const DUCKS = ['Peep. Peep peep. PEEP.', 'Four ducklings try to climb your sleeve.', 'They think you\'re a very tall duck.'];
const CROW = ['Pockets hides something shiny behind his back.', 'Pockets: "Ha." (He learned that from June.)', 'Pockets unties your shoelace. Then he ties it to the other one.'];
const PETS = { bill: ['Bill gives you his foot. It\'s a large foot.', 'Bill opens his mouth. There\'s a sardine in there he\'s been saving.'], mabel: ['Mabel opens one eye. Mabel closes it again.', 'Mabel says something in her sleep. It sounds like "mice".'], duchess: ['Duchess lets you look at her. That\'s all you\'re getting.', 'Duchess tilts her head. You feel weighed.'], cranes: ['The crane nibbles your puppet. Then your sleeve. Then your hat.', 'Purrrrrr. It turns out that cranes purr.'] };

export function createMap(ctx) {
  registerSounds(audio);
  const { root, interactables, m, bounds, SKY } = buildWorld(); let gloveUp = false; inFront(m.glove); inFront(m.duchess, () => gloveUp);

  // ---------- State ----------
  let state = null, last = null, t = 0, lastTick = 0, wonAt = null, bookPage = 0, told = {}, jumpWait = 0, mySplash = 0, fetched = null, violetSeen = null;
  const shown = {}, loops = {}, P = () => state?.puzzle, me = () => ctx.selfId(), hostNow = () => ctx.hostNow?.() ?? Date.now(), eye = () => ctx.camera.position;
  const V = (x, y, z) => new THREE.Vector3(x, y, z), at3 = (w) => (Array.isArray(w) ? w : w.getWorldPosition(V()).toArray());
  const play = (name, where, opts = {}) => audio.play(`wi-${name}`, { position: where ? at3(where) : undefined, ...opts });
  const names = () => (state?.players ?? []).map((pl) => pl.name).join(' and ');
  const partner = () => state?.players?.find((pl) => pl.id !== me()), nameOf = (id) => state?.players?.find((pl) => pl.id === id)?.name ?? 'Somebody';
  const hand = (p = P()) => p?.hands[me()] ?? null;
  const minutes = (now = hostNow()) => (state?.startedAt ? Math.max(0, ((state.escapedAt ?? now) - state.startedAt) / 60000) : 0);
  const once = (key, value, fn) => { const k = JSON.stringify(value) ?? ''; if (shown[key] !== k) { shown[key] = k; fn(); } };
  const say = (text, ms = 6000) => ctx.toast(text, ms);
  const paint = (o, data) => o.userData.tex.userData.redraw(data);
  document.fonts?.ready.then(() => { for (const k of Object.keys(shown)) delete shown[k]; if (P()) draw(P(), true); }).catch(() => {});
  const solidChanged = () => ctx.emit?.('colliders-changed');
  const setSolid = (o, on) => { if (o.userData.collider === on && o.visible === on) return; if (on && state) { o.visible = true; softSolids([o], solidChanged); } else { o.userData.collider = on; o.visible = on; } solidChanged(); };
  const soft = [];
  const ui = panels(ctx, P);
  const others = () => [...ctx.others.values()], eyeOf = (o) => V(o.mesh.position.x, o.mesh.position.y + (o.eyeY ?? 0) - (o.target?.y ?? 0), o.mesh.position.z);
  const bob = (b, amp, speed, ph = 0) => { b.userData.hip.position.y = b.userData.hipY + Math.sin(t * speed + ph) * amp; };

  // ---------- Drawing the state ----------
  function apply(next) {
    state = next;
    const p = next.puzzle, q = last;
    last = JSON.parse(JSON.stringify(p));
    draw(p, !q);
    if (q) changes(q, p); else if (p.gone.includes(4)) trips.push({ i: 4, from: t - 60 }); // (you came in late: June's eleven are already up in the tree)
    if (next.startedAt && !told.start) { told.start = true; if (!q || stageOf(p) === 'barn') setTimeout(() => { play('talk', D.partyAt(2), { volume: 0.8 }); say(D.SAY.start, 11000); }, 1200); }
    loops.wind ??= audio.emitter('wi-wind', { position: [0, 9, 24], volume: 0.55 }); loops.birds ??= audio.emitter('wi-birds', { position: [-9, 4, 24], volume: 0.5 });
    ui.refresh();
  }
  const moving = [m.gate, m.doors, m.hayDoor]; moving.forEach((d) => { d.k ??= 0; });
  function draw(p, snap) {
    const g = p.game, st = stageOf(p);
    [[m.gate, gateOpen(p)], [m.doors, doorsOpen(p)], [m.hayDoor, doorsOpen(p)]].forEach(([d, open]) => { d.open = open; setSolid(d.s, !open); (d.sides ?? []).forEach((s) => setSolid(s, open)); if (snap) d.k = open ? 1 : 0; });
    m.pins.forEach((o, i) => { o.visible = i < pinsBack(p); });
    // brown jobs: on their perch, in a box, or on somebody's glove
    m.browns.forEach((b, i) => { const k = p.boxes.indexOf(i), gone = p.gone.includes(4) || p.hands[Object.keys(p.hands).find((id) => p.hands[id].party === 4)]; b.visible = (k >= 0 || brownFree(p, i)) && !gone; const [x, y, z] = k >= 0 ? D.boxAt(k) : D.PERCHES[i]; b.userData.at = k >= 0 ? [x, y - 0.075, z - 0.35] : [x, y, z]; b.userData.face = k >= 0 ? Math.PI : [0.6, -2.2, 0.4, -1.5, 0.9, -2.6][i]; b.userData.habit = g.browns[i]; });
    once('boxes', g.boxes, () => g.boxes.forEach((v, i) => paint(m.boxes[i], { text: D.HABITS[v].name })));
    // the singers
    const songsOut = p.gone.includes(4) || Object.values(p.hands).some((q) => q.party === 4); m.towels.forEach((o) => { o.g.visible = !songsOut; }); m.towelSolids.forEach((o) => setSolid(o, !songsOut)); m.tags.forEach((o, i) => once(`tag${i}`, p.tags[i], () => paint(o, { text: p.tags[i] === null ? '' : D.SONGS[p.tags[i]].name })));
    // Violet
    const out = (i) => p.gone.includes(i) || Object.values(p.hands).some((q) => q.party === i); m.crate.visible = !out(0); m.violet.visible = !out(0); if (snap || !violetSeen) { const [x, z] = D.patchAt(p.violet.n); m.violet.position.set(x, 0.015, z); violetSeen = [x, z]; }
    // the pigeons
    const packed = p.done.hoops; m.pigeons.forEach((b, i) => { const pad = p.pads.indexOf(i), rung = p.rungs.indexOf(i), duel = p.duel && p.duel.lose === i && hostNow() - p.duel.at < 1500; b.visible = !packed && (pad >= 0 || rung >= 0 || pigeonHome(p, i)); b.userData.at = pad >= 0 ? D.padAt(pad) : duel ? D.padAt(1 - p.duel.pad) : rung >= 0 ? [D.rungAt(rung)[0], D.rungAt(rung)[1], D.rungAt(rung)[2] + 0.02] : [D.cubbyAt(i)[0] + 0.1, D.cubbyAt(i)[1] - 0.29, D.cubbyAt(i)[2]]; b.userData.face = pad >= 0 || duel ? (pad === 0 || (duel && p.duel.pad === 1) ? H : -H) : rung >= 0 ? 0.25 : H; b.userData.duel = duel || (p.duel?.win === i && hostNow() - p.duel.at < 1500); if (snap) b.position.set(...b.userData.at); });
    m.basket.visible = packed && !out(1); m.shoebox.visible = !out(3); m.bill.visible = !out(2);
    // Duchess, her chart, her hoops
    m.duchess.visible = !out(5); m.duchessHit.userData.id = 'duchess';
    once('chart', [p.fitted, p.done.wing], () => paint(m.chart, { wing: g.wing, fitted: p.fitted.map((d) => (d === null ? null : g.wing.drawers[d])), done: p.done.wing }));
    m.hoops.forEach((o, i) => { const n = g.hoops.indexOf(i), on = p.done.wing, next = on && !p.done.hoops && n === p.hoops, was = n >= 0 && n < p.hoops; o.next = next; o.mat.emissiveIntensity = next ? 0.55 : 0; o.rib.visible = n >= 0 && !was; once(`hoop${i}`, [n, was, gateOpen(p)], () => o.face.forEach((f) => paint(f, { n: n < 0 ? '' : was ? '✓' : n + 1, on: n >= 0, color: was ? X.SAGE : X.BUTTER }))); });
    m.fans.forEach((f, i) => { f.on = fanOf(p) === i; });
    once('board', [p.gone, doorsOpen(p)], () => { for (const o of [m.board, m.boardBack]) paint(o, { gone: p.gone, open: doorsOpen(p) }); });
    m.cranes.forEach((c) => { c.visible = !p.won || Boolean(wonAt); });
    soft.length = 0; const s2 = (o, on) => { if (on) soft.push(o); else if (o.userData.collider) { o.userData.collider = false; solidChanged(); } }; s2(m.crateSolid, m.crate.visible); s2(m.basketSolid, m.basket.visible); s2(m.billSolid, m.bill.visible); if (p.run || p.won) m.cranes.forEach((c) => s2(c.userData.solid, false)); s2(m.gate.swung[0], gateOpen(p)); s2(m.gate.swung[1], gateOpen(p));
    m.basketSolid.visible = m.crateSolid.visible = m.billSolid.visible = true; m.gate.swung.forEach((o) => { o.visible = true; });
    if (snap && p.won && wonAt === null) wonAt = performance.now() - 90000;
    void st;
  }
  const H = Math.PI / 2;

  // Things that just happened, told once to both (from the state, so nobody misses them)
  function changes(q, p) {
    const now = (k) => p.done[k] && !q.done[k];
    let wait = 0; const tell = (text, ms, sound = null, where = null) => { const at = wait; wait += ms - 1200; setTimeout(() => { if (!P() || P().won) return; if (sound) play(sound, where, { volume: 0.6 }); say(text, ms); }, at); };
    if (['browns', 'songs', 'violet', 'pigeons', 'wing', 'hoops', 'leaving'].some(now)) play('good', null, { volume: 0.6 });
    for (const [k] of D.JOBS) if (now(k)) { tell(D.SAY[k], 7000); pocketsFly(pinsBack(p) - 1); }
    if (gateOpen(p) && !gateOpen(q)) { play('door', [0, 1.5, -0.2], { volume: 0.8 }); tell(D.SAY.gate, 8000, 'talk', m.professor); }
    if (now('wing')) { tell(D.SAY.wing, 9000, 'keer', m.duchess); }
    if (now('hoops')) { play('door', [0, 2, 16.4], { volume: 1 }); tell(D.SAY.hoops, 11000); }
    if (p.violet.n !== q.violet.n) { const [x, z] = D.patchAt(p.violet.n); play('jingle', [x, 0.2, z], { volume: 1 }); if (now('violet')) { play('wood', [x, 0.3, z], { volume: 1 }); setTimeout(() => play('bobwhite', [x, 0.3, z], { volume: 0.8 }), 900); } }
    for (const i of p.gone) if (!q.gone.includes(i)) { launch(i); tell(D.GONE[i], 8500); }
    if (now('leaving')) tell(D.SAY.leaving, 11000, 'bugle', m.cranes[0]);
    if (p.run && !q.run) { say('Ready…', 1500); const from = p.run.from; [2, 1, 0].forEach((n) => setTimeout(() => { if (P()?.run?.from !== from) return; play(n ? 'ready' : 'go', null, { volume: 0.7 }); say(n ? (n === 2 ? 'Set…' : 'Wait for it…') : 'GO! GO! GO!', n ? 1000 : 2600); }, Math.max(0, from - hostNow() - n * 1000))); }
    if (!p.run && q.run && !p.won) { play('no', null, { volume: 0.5 }); const why = { apart: 'One of you got ahead, so the cranes stopped to wait. Stay level with each other. Back to the start!', puddle: 'SPLASH. The cranes stop to paddle. Jump a step before the water. Back to the start!', slow: 'The cranes got bored and sat down. Run (hold Shift) all the way. Back to the start!', strayed: 'You ran out past the flags, and the cranes lost the wind. Stay on the mown strip. Back to the start!', alone: 'Two cranes need two of you.' }[p.ran]; say(why ?? 'Back to the start!', 6500); }
    if (p.won && !q.won) { wonAt = performance.now(); ctx.closePanel?.(); }
  }

  // ---------- Birds that move by themselves ----------
  const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt)), turn = (a, b, rate, dt) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * (1 - Math.exp(-rate * dt)), ease = (k) => k * k * (3 - 2 * k), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const pulse = (u, a, b) => (u > a && u < b ? Math.sin(((u - a) / (b - a)) * Math.PI) : 0), hold = (u, a, b, r = 0.35) => clamp(Math.min((u - a) / r, (b - u) / r));
  const eyes = () => [eye(), ...others().map(eyeOf)];
  // One of June's twelve habits, on a brown bird. k: how sure of itself it feels (0 when somebody is close)
  function habit(b, id, time, k) {
    const u = b.userData, hip = u.hip, head = u.head, tail = u.tail, [l, r] = u.fold; let spin = 0, dip = 0, hop = 0, puff = 0, w0 = 0, w1 = 0, ty = 0, tz = 0, hx = 0, hz = 0, bow = 0;
    if (id === 0) ty = Math.sin(time * 5.2) * 0.62; if (id === 1) tz = Math.sin(time * 5.2) * 0.75;
    if (id === 2 || id === 3) { const c = (time % 3) / 3, s = ease(clamp(c / 0.55)) * Math.PI * 2; spin = id === 2 ? -s : s; }
    if (id === 4) { const c = time % 3; dip = pulse(c, 0, 0.32) + pulse(c, 0.4, 0.72) + pulse(c, 0.8, 1.12); }
    if (id === 5) { const c = time % 3.6; bow = hold(c, 0.2, 2.9, 1.1); bow = ease(bow); }
    if (id === 6) { const c = time % 2.4; w0 = pulse(c, 0.2, 0.62); w1 = pulse(c, 1.4, 1.82); }
    if (id === 7) { const c = time % 2.4; w0 = w1 = pulse(c, 0.2, 0.55) + pulse(c, 0.65, 1); }
    if (id === 8) { const c = time % 4; hx = -ease(hold(c, 0.4, 3.2)) * 1.15; } if (id === 9) { const c = (time % 4) / 4; hz = (ease(hold(c * 4, 0.1, 1.7)) - ease(hold(c * 4, 2.1, 3.7))) * 0.85; }
    if (id === 10) { const c = time % 3.4; puff = ease(hold(c, 0.4, 2.4, 0.5)); } if (id === 11) { const c = time % 1.9; hop = Math.max(0, Math.sin((clamp(c / 0.42)) * Math.PI)); }
    hip.rotation.y = spin * k; hip.position.y = u.hipY - (dip * 0.036 + bow * 0.012) * k; hip.rotation.x = bow * 0.95 * k; b.position.y = u.at[1] + hop * 0.2 * k; const s = 1 + puff * 0.42 * k; hip.scale.set(s, 1 + puff * 0.2 * k, 1 + puff * 0.26 * k);
    tail.rotation.set(-ty * k, tz * k, 0); head.rotation.set(hx * k, 0, hz * k); l.rotation.z = -w0 * 1.25 * k; r.rotation.z = w1 * 1.25 * k; u.legs.scale.y = 1 - (dip * 0.5) * k;
  }
  let pocketTrip = null; const POCKET_HOME = [D.CABINET[0] + 1.02, 1.69, 0.3]; // on top of the feather drawers
  function pocketsFly(i) { pocketTrip = { from: t, i }; play('caw', m.pockets, { volume: 0.8 }); }
  // the parties on their way out: [{ party, from }]
  const trips = []; const L = m.leaving;
  function launch(i) { trips.push({ i, from: null }); play(['flutter', 'flutter', 'splash', 'flutter', 'flutter', 'keer'][i], D.SPOTS.find((s) => s.party === i).at, { volume: 1 }); }
  function pose(b, pos, to, flapAmp, rate, ph = 0, lift = 0.12) { b.visible = true; B.fly(b, true); b.position.set(...pos); if (to) { const dx = to[0] - pos[0], dy = to[1] - pos[1], dz = to[2] - pos[2]; b.rotation.set(-Math.atan2(dy, Math.hypot(dx, dz)) * 0.7, Math.atan2(dx, dz), 0, 'YXZ'); } B.flap(b, t * rate + ph, flapAmp, lift); }
  function travel(dt) {
    for (let n = trips.length - 1; n >= 0; n--) {
      const tr = trips[n], el = t - (tr.from ??= t), [sx, sy, sz] = D.SPOTS.find((s) => s.party === tr.i).at, path = (f, e) => [f(e), f(e + 0.05)]; let over = false;
      if (tr.i === 0) { const b = L.quail, k = clamp(el / 1.6); b.visible = el < 1.75; B.fly(b, false); b.position.set(sx - 1.9 + k * 1.6, Math.abs(Math.sin(k * 14)) * 0.05, sz + 0.7 - k * 0.6); b.rotation.y = H + 0.3; over = el > 2; }
      if (tr.i === 1) { L.pigeons.forEach((b, j) => { const e = Math.max(0, el - j * 0.12), f = (x) => { const a = x * 1.15 + j * 0.35, r = Math.min(9, 1 + x * 2.2) + (j % 3) * 0.6, away = Math.max(0, x - 15); return [sx + Math.cos(a) * r * (away ? Math.max(0, 1 - away / 3) : 1), 0.4 + Math.min(12, x * 1.7) + (j % 2) * 0.5 + away, sz + Math.sin(a) * r - away * away * 1.6]; }; pose(b, ...path(f, e), 0.95, 17, j); }); over = el > 24; }
      if (tr.i === 2) { const f = (x) => { const r = clamp(x / 4.5), air = Math.max(0, x - 4); return [sx - 1.8 - (r ** 1.6) * 9 - air * 5, 0.12 + Math.abs(Math.sin(x * 8)) * 0.05 * (1 - clamp(air)) + air * air * 0.3, sz - air * air * 0.34]; }; pose(L.bill, ...path(f, el), el < 9 ? 0.75 : 0.3, el < 9 ? 7.5 : 4, 0, 0.15); if (el < 4 && Math.floor(el * 2.5) !== tr.slap) { tr.slap = Math.floor(el * 2.5); play('splash', L.bill, { volume: 0.55, rate: 1.3 }); } over = el > 18; }
      if (tr.i === 3) { L.swifts.forEach((b, j) => { const e = Math.max(0, el - j * 0.22), f = (x) => { const fall = Math.min(x, 0.8), up = Math.max(0, x - 0.8); return [sx + (j - 3) * 0.3 + Math.sin(up * 1.3 + j) * Math.min(6, up * 2), 3.9 - fall * fall * 3.6 + Math.min(14, up * up * 1.1) + Math.sin(up * 2 + j) * 0.5, 16.6 + x * 4 + up * 1.4 - Math.max(0, up - 5) ** 2 * 1.5]; }; pose(b, ...path(f, e), 0.75, 30, j); if (e <= 0) b.visible = false; }); over = el > 17; }
      if (tr.i === 4) { L.songs.forEach((b, j) => { const e = clamp((el - j * 0.16) / 1.5), q = [sx + Math.cos(j * 2.1) * (0.8 + (j % 3) * 0.32), 2.35 + (j % 4) * 0.42, sz + Math.sin(j * 2.1) * (0.8 + (j % 3) * 0.32)], k = ease(e), f = (x) => { const y = ease(clamp(x)); return [sx + 1.5 + (q[0] - sx - 1.5) * y, 0.6 + (q[1] - 0.6) * y + Math.sin(y * Math.PI) * 0.5, sz + 1.2 + (q[2] - sz - 1.2) * y]; }; if (e < 1) pose(b, ...path(f, e), 1, 34, j); else { B.fly(b, false); b.position.set(...q); b.rotation.set(0, j * 1.3 + Math.sin(t * 0.6 + j) * 0.5, 0); b.userData.head.rotation.y = Math.sin(t * 1.1 + j * 2) * 0.6; } b.visible = el > j * 0.16; void k; }); if (el > 3 && Math.floor(el / 2.6) !== tr.sing) { tr.sing = Math.floor(el / 2.6); play(`song${[0, 2, 3, 6, 7][tr.sing % 5]}`, [sx, 3, sz], { volume: 0.5 }); } over = false; }
      if (tr.i === 5) { const f = (x) => { const a = x * 0.62, r = 3 + Math.min(7, x * 0.55), away = Math.max(0, x - 26); return [sx + 6 + Math.cos(a + Math.PI) * r, 2 + x * 0.85, sz - 3 + Math.sin(a + Math.PI) * r - away * away * 0.6]; }; pose(L.duchess, ...path(f, el), el < 1.6 ? 0.5 : 0.04, el < 1.6 ? 8 : 1.5, 0, 0.16); L.duchess.rotation.z = 0.28; over = el > 34; }
      if (over) { for (const b of [[L.quail], L.pigeons, [L.bill], L.swifts, [], [L.duchess]][tr.i]) b.visible = false; trips.splice(n, 1); }
    }
    void dt;
  }

  // ---------- Every frame ----------
  const fwd = V(), rt = V(), up = V(), sunDir = V(6.5, 11, 6).normalize(), A = V(), C = V(), seeds = m.seeds.geometry.attributes.position, seedHome = seeds.array.slice(), dots = m.line.geometry.attributes.position, fx = m.notesFx.geometry.attributes.position; let sing = null, camRight = V(), meadow = null;
  const wrap = (v, half) => ((v + half) % (half * 2) + half * 2) % (half * 2) - half;
  // the sun's shadows cover all of the barn and the flight cage, or all of the meadow (what they don't reach would look sunlit right through a roof)
  function aimSun(out) { meadow = out; const c = m.sun.shadow.camera; c.right = out ? 37 : 24.5; c.top = out ? 30 : 21.5; c.left = -c.right; c.bottom = -c.top; c.updateProjectionMatrix(); m.sun.target.position.set(0, 0, out ? 34 : -6); m.sun.position.copy(m.sun.target.position).addScaledVector(sunDir, 50); }
  aimSun(false);
  function hawkAt(p, id) { // where Duchess sits on somebody's glove, and which way she looks
    const mine = id === me(); if (mine && !ctx.thirdPerson?.()) { const cm = ctx.camera; cm.getWorldDirection(fwd); rt.set(1, 0, 0).applyQuaternion(cm.quaternion); const yaw = Math.atan2(fwd.x, fwd.z); return { pos: V(cm.position.x, cm.position.y - 0.52, cm.position.z).addScaledVector(V(Math.sin(yaw), 0, Math.cos(yaw)), 0.72).addScaledVector(rt, -0.4), yaw: yaw + 0.55, s: 0.62 }; }
    const o = mine ? { yaw: ctx.camera.rotation.y } : ctx.others.get(id); if (!o) return null; const e = mine ? eye() : eyeOf(o), yaw = (o.yaw ?? 0) + Math.PI; return { pos: V(e.x + Math.sin(yaw) * 0.42 + Math.cos(yaw) * 0.32, e.y - 0.42, e.z + Math.cos(yaw) * 0.42 - Math.sin(yaw) * 0.32), yaw, s: 1 };
  }
  function update(dt, s) {
    t = ctx.time?.(dt) ?? t + dt;
    const p = s?.puzzle, cam = eye();
    if (!p) return;
    const now = hostNow(), mins = minutes(now), g = p.game;
    softSolids(soft, solidChanged);
    if (cam.z > 17 !== meadow) aimSun(cam.z > 17);
    m.time.value = t; m.gust.value = 0.35 + D.windAt(mins) / 24; m.sky.position.set(cam.x, -6, cam.z); m.sky.rotation.y = t * 0.0011;
    m.millWheel.rotation.z = t * (0.6 + D.windAt(mins) * 0.07);
    // doors and gates
    for (const d of moving) if (d.k !== (d.open ? 1 : 0)) d.k = d.open ? Math.min(1, d.k + dt / 2.2) : 0;
    { const k = ease(m.doors.k); m.doors.leaves.forEach((l, i) => { l.position.x = (i ? 1 : -1) * (1.31 + k * 2.64); }); const q = ease(m.gate.k); m.gate.leaves.forEach((l, i) => { l.rotation.y = (i ? 1 : -1) * -q * H; }); const y = ease(m.hayDoor.k); m.hayDoor.leaves.forEach((l, i) => { l.rotation.y = (i ? -1 : 1) * -y * 2.4; }); }
    // the brown jobs: they hold still when somebody is close
    m.browns.forEach((b, i) => { const u = b.userData; if (!b.visible) { u.calm = 0; return; } b.position.x = damp(b.position.x || u.at[0], u.at[0], 9, dt); b.position.z = damp(b.position.z || u.at[2], u.at[2], 9, dt); b.rotation.y = u.face; const boxed = p.boxes.includes(i), near = eyes().some((e) => Math.hypot(e.x - u.at[0], e.z - u.at[2]) < (boxed ? 0.1 : D.SHY) && Math.abs(e.y - 1 - u.at[1]) < 2.4); u.calm = damp(u.calm ?? 1, near ? 0 : 1, near ? 14 : 2.5, dt); habit(b, u.habit, t + i * 1.7, u.calm < 0.02 ? 0 : u.calm); if (near && !boxed) { const e = eyes().sort((a, c) => a.distanceTo(b.position) - c.distanceTo(b.position))[0]; u.head.rotation.y = clamp(Math.atan2(Math.sin(Math.atan2(e.x - b.position.x, e.z - b.position.z) - u.face), Math.cos(Math.atan2(e.x - b.position.x, e.z - b.position.z) - u.face)), -1.1, 1.1) * (1 - u.calm); } });
    // singers shuffle under their towels
    m.towels.forEach((o, i) => { const on = sing && sing.c === i && t - sing.from < sing.len; o.inner.scale.y = 1 + (on ? Math.sin((t - sing.from) * 26) * 0.02 : 0); o.inner.rotation.z = on ? Math.sin((t - sing.from) * 11) * 0.02 : Math.sin(t * 0.7 + i * 2) > 0.985 ? 0.015 : 0; }); if (sing && t - sing.from > sing.len) sing = null;
    for (let i = 0; i < fx.count; i++) { const k = sing ? ((t - sing.from) * 0.55 + i / fx.count) % 1 : 0, c = sing ? D.carrierAt(sing.c) : null; fx.setXYZ(i, c ? c[0] + 0.7 + Math.sin(i * 3 + k * 5) * 0.16 : 0, c ? 1.35 + k * 0.8 : -50, c ? c[2] + Math.sin(i * 1.9) * 0.4 : 0); } fx.needsUpdate = true;
    // Violet: quick little steps to the next patch
    if (m.violet.visible) { const [x, z] = D.patchAt(p.violet.n), v = m.violet, dx = x - v.position.x, dz = z - v.position.z, d = Math.hypot(dx, dz), step = Math.min(d, dt * 3.4); if (d > 0.02) { v.position.x += (dx / d) * step; v.position.z += (dz / d) * step; v.rotation.y = turn(v.rotation.y, Math.atan2(dx, dz), 14, dt); v.position.y = 0.015 + Math.abs(Math.sin(t * 26)) * 0.035; v.userData.hip.rotation.x = 0.12; } else { v.position.y = 0.015; v.userData.hip.rotation.x = 0; v.rotation.y = turn(v.rotation.y, p.done.violet ? -1.9 : p.violet.n * 2.4, 5, dt); /* (at rest she faces the same way for everybody) */ const e = eyes().sort((a, b) => a.distanceTo(v.position) - b.distanceTo(v.position))[0], q = Math.atan2(e.x - v.position.x, e.z - v.position.z) - v.rotation.y; v.userData.head.rotation.y = damp(v.userData.head.rotation.y, p.done.violet ? Math.sin(t * 0.8) * 0.6 : clamp(Math.atan2(Math.sin(q), Math.cos(q)), -1.2, 1.2), 8, dt); bob(v, 0.003, 3); } }
    m.crateDoor.position.y = damp(m.crateDoor.position.y, p.done.violet ? 0.04 : 0.64, 7, dt);
    // pigeons: home, at the feeder, or on the ladder
    m.pigeons.forEach((b, i) => { const u = b.userData; if (!b.visible) { u.was = false; return; } const [x, y, z] = u.at; if (!u.was) { b.position.set(x, y, z); u.was = true; } const d = Math.hypot(x - b.position.x, y - b.position.y, z - b.position.z), air = d > 0.35; if (air !== u.air) { u.air = air; B.fly(b, air); if (air) play('flutter', b, { volume: 0.5 }); } const k = Math.min(1, (dt * 5.5) / Math.max(d, 0.001)); if (d > 0.002) { b.position.x += (x - b.position.x) * k; b.position.z += (z - b.position.z) * k; b.position.y += (y - b.position.y) * k + (air ? Math.sin(Math.min(1, d) * 1.5) * dt * 0.6 : 0); } b.rotation.y = air ? turn(b.rotation.y, Math.atan2(x - b.position.x, z - b.position.z), 12, dt) : turn(b.rotation.y, u.face, 8, dt); if (air) B.flap(b, t * 24, 0.9, 0.15); else { bob(b, 0.004, 2.2, i); u.head.position.z = (u.hz ??= u.head.position.z) + (u.duel ? Math.abs(Math.sin(t * 9)) * 0.03 : Math.max(0, Math.sin(t * 2.3 + i * 1.7)) * 0.012); u.head.rotation.y = Math.sin(t * 0.7 + i * 2.1) * 0.5; } });
    // everybody who lives here
    { const b = m.professor.userData; b.head.rotation.set(Math.sin(t * 0.9) * 0.1, Math.sin(t * 0.5) * 0.7, Math.sin(t * 0.37) * 0.3); bob(m.professor, 0.006, 1.8); }
    { const b = m.mabel.userData, awake = (b.until ?? 0) > t; b.hip.scale.y = 1 + Math.sin(t * 1.4) * 0.018; b.head.rotation.set(awake ? 0 : 0.16 + Math.sin(t * 1.4) * 0.03, 0, awake ? 0 : Math.sin(t * 0.3) * 0.12); b.lids[0].visible = awake; }
    { const b = m.bill.userData; b.head.rotation.y = Math.sin(t * 0.4) * 0.4; bob(m.bill, 0.012, 1.2); } m.water.position.y = 0.305 + Math.sin(t * 1.2) * 0.004;
    m.ducks.forEach((b, i) => { const w = ctx.nearest?.(b.position.x, b.position.z) ?? cam, e = Math.atan2(w.x - b.position.x, w.z - b.position.z), close = Math.hypot(w.x - b.position.x, w.z - b.position.z) < 4; b.rotation.y = turn(b.rotation.y, close ? e : i * 1.1 - 0.6 + Math.sin(t * 0.3 + i) * 0.4, 5, dt); b.position.y = 0.2 + (close ? Math.abs(Math.sin(t * 7 + i * 1.3)) * 0.03 : 0); b.userData.head.rotation.x = close ? -0.3 : Math.sin(t * 1.3 + i) * 0.2; });
    pockets(p); hawk(p, now, dt); cranes(p, now, dt); travel(dt);
    // the wind: fans, ribbons, seeds
    const fan = m.fans.find((f) => f.on), dir = fan ? fan.dir : [0, -1], inside = cam.z > 0 && cam.z < 16 && Math.abs(cam.x) < 12, inFlight = cam.z < 0 && cam.z > -28.5 && Math.abs(cam.x) < 9.5;
    m.fans.forEach((f) => { f.v = damp(f.v ?? 0, f.on ? 1 : 0, 1.6, dt); f.blades.rotation.z -= dt * f.v * 17; if (!f.on && f.v < 0.1) { const s = Math.PI * 0.4; f.blades.rotation.z = damp(f.blades.rotation.z, Math.round(f.blades.rotation.z / s) * s, 2.5, dt); } /* (it always stops with one blade up) */ f.lamp.material.emissiveIntensity = f.v * 1.6; f.streamers.forEach((r, k) => { r.rotation.x = (1 - f.v) * 1.45 + Math.sin(t * 9 + k * 2) * 0.12 * f.v; r.rotation.y = Math.sin(t * 7 + k) * 0.14 * f.v; }); });
    { const on = fan && inFlight ? m.fans.indexOf(fan) : -1; if (on !== (loops.fanOf ?? -1)) { loops.fan?.stop?.(); loops.fan = on >= 0 ? audio.emitter('wi-fan', { position: fan.g.position.toArray(), volume: 0.7 }) : null; loops.fanOf = on; } }
    m.hoops.forEach((o, i) => { const f = fan ?? { dir: [0, -1] }, blow = o.next ? 1 : 0; o.blow = damp(o.blow ?? 0, blow, 3, dt); const a = Math.atan2(f.dir[0], f.dir[1]) - o.g.rotation.y; o.rib.children.forEach((r, k) => { r.rotation.set((1 - o.blow) * 1.45 + Math.sin(t * 8 + k * 1.7) * 0.14 * (0.3 + o.blow), a + Math.sin(t * 5 + k + i) * 0.12 * o.blow, 0, 'YXZ'); }); if (o.next) o.mat.emissiveIntensity = 0.45 + 0.25 * Math.sin(t * 4); });
    { const speed = fan && inFlight ? 5 : 1.2 + D.windAt(mins) * 0.12; for (let i = 0; i < seeds.count; i++) { const j = i * 3; m.drift ??= new Float32Array(seeds.count * 3); m.drift[j] += dir[0] * speed * dt * (0.7 + (i % 5) * 0.13); m.drift[j + 2] += dir[1] * speed * dt * (0.7 + (i % 5) * 0.13); let x = wrap(seedHome[j] + m.drift[j] - cam.x + Math.sin(t * 0.8 + i) * 0.3, 9), y = wrap(seedHome[j + 1] - 3 + Math.sin(t * 0.6 + i * 2) * 0.5 - cam.y, 3.4), z = wrap(seedHome[j + 2] + m.drift[j + 2] - cam.z, 9); const wz = z + cam.z, wx = x + cam.x; if (inside || (wz > -0.3 && wz < 16.4 && Math.abs(wx) < 12.4) || x * x + y * y + z * z < 1.2 || y + cam.y < 0.08) y = -40; seeds.array[j] = x; seeds.array[j + 1] = y; seeds.array[j + 2] = z; } seeds.needsUpdate = true; m.seeds.position.copy(cam); }
    m.motes.position.y = Math.sin(t * 0.2) * 0.3; m.motes.rotation.y = Math.sin(t * 0.05) * 0.03;
    m.flocks.forEach((o, i) => { const w = ((t * (3.2 + i * 0.5) + i * 130) % 380) - 190; o.position.set(-46 + i * 55, 62 + i * 14, 40 - w); });
    // whoever is first in the list nudges the host, for Violet and for the run
    if (s.players?.[0]?.id === me() && performance.now() - lastTick > (p.run ? 120 : 280)) { const near = eyes().some((e) => Math.hypot(e.x - m.violet.position.x, e.z - m.violet.position.z) < 7); if ((p.started && !p.done.violet && near) || (p.run && now >= p.run.from)) { lastTick = performance.now(); ctx.request('tick', {}); } }
    if (p.run && now >= p.run.from && now - mySplash > 900 && ctx.grounded() && D.RUN.puddles.some((z) => Math.abs(cam.z - z) < D.RUN.long / 2 - 0.12)) { mySplash = now; play('splash', [cam.x, 0, cam.z], { volume: 0.8 }); ctx.request('splash', {}); }
    if (s.startedAt && !p.won) { if (!told.half && mins > 25) { told.half = true; if (mins < 26) { play('talk', m.professor, { volume: 0.6 }); say(D.SAY.halfway, 7000); } } if (!told.late && mins > 60) { told.late = true; if (mins < 61) say(D.SAY.late, 9000); } }
    if (p.won) finale(dt);
    void jumpWait; void camRight; void C; void g;
  }
  function pockets(p) {
    const b = m.pockets, u = b.userData, home = POCKET_HOME; let pos = home, air = false; const PIN = [0, 1.75, -0.3];
    if (pocketTrip) { const el = t - pocketTrip.from, from = [-3.5, 4.6, 5]; if (el < 1.4) { const k = ease(el / 1.4); pos = home.map((v, i) => v + (from[i] - v) * k); air = true; } else if (el < 3.2) { const k = ease((el - 1.4) / 1.8); pos = from.map((v, i) => v + (PIN[i] - v) * k); pos[1] += Math.sin(k * Math.PI) * 0.4; air = true; m.pocketPin.visible = true; } else if (el < 4.2) { pos = PIN; air = true; if (!pocketTrip.set) { pocketTrip.set = true; play('pin', PIN, { volume: 1 }); m.pocketPin.visible = false; } } else if (el < 5.2) { const k = ease(el - 4.2); pos = PIN.map((v, i) => v + (home[i] - v) * k); air = true; } else pocketTrip = null; }
    const dx = pos[0] - b.position.x, dz = pos[2] - b.position.z; if (air && Math.hypot(dx, dz) > 0.003) b.rotation.y = Math.atan2(dx, dz); else if (!air) b.rotation.y = 0.2 + Math.sin(t * 0.4) * 0.5; b.position.set(...pos); if (air !== u.air) { u.air = air; B.fly(b, air); } if (air) B.flap(b, t * 15, 0.8, 0.15); else { m.pocketPin.visible = false; u.head.rotation.set(0, Math.sin(t * 1.3) * 0.7, Math.sin(t * 0.8) * 0.4); u.tail.rotation.x = Math.max(0, Math.sin(t * 2.1)) * 0.25; } void p;
  }
  const lineTo = V(), lineFrom = V();
  function hawk(p, now, dt) {
    const b = m.duchess, u = b.userData, f = p.hawk.flight, air = flying(p, now), mineNow = p.hawk.on === me();
    let glove = false;
    if (air) { const k = clamp((now - f.at) / f.ms), to = f.to, from = f.from; if (u.mode !== 'air') { u.mode = 'air'; B.fly(b, true); play('beat', from, { volume: 0.7 }); u.rang = false; } b.position.set(from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k, from[2] + (to[2] - from[2]) * k); b.scale.setScalar(1); b.rotation.set(Math.atan2(from[1] - to[1], Math.hypot(to[0] - from[0], to[2] - from[2])), Math.atan2(to[0] - from[0], to[2] - from[2]), 0, 'YXZ'); u.hip.position.y = 0; B.flap(b, t * 11, k > 0.25 && k < 0.8 ? 0.16 : 0.55, 0.1); if (!u.rang && f.hoop !== null) { const at = D.HOOPS[p.game.hoops[f.hoop]].at, kk = D.passes({ at, n: [0, 1] }, from, to).t / Math.hypot(...to.map((v, i) => v - from[i])); if (k >= kk) { u.rang = true; play('ring', at, { volume: 1 }); } } }
    else if (p.hawk.on && !p.done.hoops) { const q = hawkAt(p, p.hawk.on); if (u.mode !== p.hawk.on) { u.mode = p.hawk.on; B.fly(b, false); u.hip.position.y = u.hipY; if (f) play('soft' in shown ? 'click' : 'flutter', b, { volume: 0.4 }); } if (q) { b.position.copy(q.pos); b.scale.setScalar(q.s); b.rotation.set(0, q.yaw, 0); glove = mineNow; } u.head.rotation.y = Math.sin(t * 0.8) * 0.5; }
    else if (p.done.hoops && u.mode === 'air') { u.mode = 'home'; u.back = { from: b.position.toArray(), at: t }; }
    else if (u.mode === 'home' && t - u.back.at < 1.9) { const k = ease((t - u.back.at) / 1.9), to = D.PERCH, f = u.back.from; b.position.set(f[0] + (to[0] - f[0]) * k, f[1] + (to[1] - f[1]) * k + Math.sin(k * Math.PI) * 1.2, f[2] + (to[2] - f[2]) * k); b.rotation.set(0, Math.atan2(to[0] - f[0], to[2] - f[2]), 0); B.flap(b, t * 11, 0.55, 0.12); }
    else { if (u.mode !== 'perch') { u.mode = 'perch'; B.fly(b, false); u.hip.position.y = u.hipY; b.scale.setScalar(1); b.position.set(...D.PERCH); b.rotation.set(0, -0.5, 0); } u.head.rotation.y = Math.sin(t * 0.6) * 0.8; bob(b, 0.004, 1.6); const flex = p.done.wing && !p.done.hoops && Math.sin(t * 0.5) > 0.9; if (flex !== Boolean(u.flex)) { u.flex = flex; u.wide.forEach((w) => { w.visible = flex; }); u.fold.forEach((w) => { w.visible = !flex; }); } if (flex) B.flap(b, 0, 0, 0.25); }
    if (u.flex && u.mode !== 'perch') u.flex = false;
    m.duchessHit.scale.setScalar(p.hawk.on && !p.done.hoops ? 0.0001 : 1);
    // (first person only: my own glove under her)
    const held = hand(p); const party5 = held?.party === 5; if (party5) { const q = hawkAt(p, me()); b.visible = true; b.position.copy(q.pos); b.scale.setScalar(q.s); b.rotation.set(0, q.yaw, 0); glove = true; u.mode = 'mine'; } else if (Object.values(p.hands).some((q) => q.party === 5)) { const id = Object.keys(p.hands).find((k) => p.hands[k].party === 5), q = hawkAt(p, id); if (q) { b.visible = true; b.position.copy(q.pos); b.scale.setScalar(1); b.rotation.set(0, q.yaw, 0); u.mode = 'theirs'; } }
    m.glove.visible = gloveUp = glove && !ctx.thirdPerson?.(); if (gloveUp) { const q = hawkAt(p, me()); m.glove.position.copy(q.pos); m.glove.position.y -= 0.035; m.glove.rotation.set(0, q.yaw - 0.55 + Math.PI, 0); }
    // the dotted line: from the glove she's on to the other one
    let on = false; if (p.done.wing && !p.done.hoops && p.hawk.on && !air) { const from = room(p.hawk.on), to = room(p.hawk.on === me() ? partner()?.id : me()); if (from && to) { lineFrom.set(...from); lineTo.set(...to); const d = lineFrom.distanceTo(lineTo); on = d > 1.5 && lineFrom.z < 0.2 && lineTo.z < 0.2; if (on) for (let i = 0; i < dots.count; i++) { const k = (((i + (t * 1.4) % 1) / dots.count)); A.copy(lineFrom).lerp(lineTo, 0.04 + k * 0.92); dots.setXYZ(i, A.x, A.y, A.z); } } }
    if (!on) for (let i = 0; i < dots.count; i++) dots.setXYZ(i, 0, -50, 0); dots.needsUpdate = true; void dt;
  }
  // The glove the host will measure from, for either player
  function room(id) { if (!id) return null; if (id === me()) { const c = eye(); return D.gloveOf([c.x, c.y + (ctx.isCrouching() ? 0 : 0), c.z], ctx.isCrouching()); } const o = ctx.others.get(id); if (!o) return null; const e = eyeOf(o); return D.gloveOf([e.x, e.y, e.z], Boolean(state.players.find((q) => q.id === id)?.crouching)); }
  function cranes(p, now, dt) {
    const st = stageOf(p), showing = st === 'cranes', run = p.run && now >= p.run.from - 400; const who = [me(), partner()?.id];
    m.cranes.forEach((b, i) => {
      if (wonAt !== null) return; const s = i ? 1 : -1, u = b.userData; let x = s * 1.6, z = 18.4, face = Math.sin(t * 0.3 + i * 2) * 0.6, going = false;
      if (showing) { const mine = (state?.players ?? []).findIndex((q) => q.id === who[i]); const e = i === 0 ? eye() : who[1] && ctx.others.get(who[1]) ? eyeOf(ctx.others.get(who[1])) : null; void mine; if (run && e) { const other = i === 0 ? (who[1] && ctx.others.get(who[1]) ? eyeOf(ctx.others.get(who[1])) : null) : eye(), side = other ? (e.x <= other.x ? -1 : 1) : s; x = clamp(e.x + side * 1.35, -7.2, 7.2); z = Math.max(19, e.z + 0.9); going = true; face = 0; } else if (!run) { x = s * 1.7; z = 20.2; } }
      const dx = x - b.position.x, dz = z - b.position.z, d = Math.hypot(dx, dz), sp = going || d > 2.5 ? 7 : 2.2, k = Math.min(1, (dt * sp) / Math.max(d, 0.001)); b.position.x += dx * k; b.position.z += dz * k; const walking = d > 0.06; b.rotation.y = turn(b.rotation.y, walking && !going ? Math.atan2(dx, dz) : face, 7, dt);
      const swing = going || walking ? Math.sin(t * (going ? 17 : 8) + i) : 0; u.legs.rotation.x = swing * 0.35; b.position.y = going ? Math.abs(swing) * 0.12 : 0;
      if (going !== Boolean(u.open)) { u.open = going; u.wide.forEach((w) => { w.visible = going; }); u.fold.forEach((w) => { w.visible = !going; }); } if (going) B.flap(b, t * 9 + i, 0.55, 0.2); else { u.head.rotation.set(Math.sin(t * 0.7 + i) * 0.15, Math.sin(t * 0.5 + i * 2) * 0.7, 0); u.hip.rotation.x = Math.max(0, Math.sin(t * 0.23 + i * 3) - 0.8) * 2; }
      { const o = u.solid, still = !walking && !going; if (still || !o.userData.collider) o.position.set(b.position.x, 0.75, b.position.z); movingSolids([o], still && !p.run && !p.won, solidChanged); } // (solid where it stands, not where it stood)
    });
  }

  // ---------- Up ----------
  const beats = new Set(), START = [];
  function finale() {
    if (wonAt === null) return;
    const el = (performance.now() - wonAt) / 1000, at = (k, sec, fn) => { if (el >= sec && !beats.has(k)) { beats.add(k); if (el < 45) fn(); } };
    at('won', 0.1, () => { play('bugle', m.cranes[0], { volume: 1 }); play('beat', null, { volume: 0.6 }); say(D.SAY.won, 9000); }); at('tune', 1.4, () => play('finale', null, { volume: 0.8 })); at('bugle', 6, () => play('bugle', m.cranes[1], { volume: 0.8 })); at('end', 11, () => say(D.SAY.end, 9500));
    m.cranes.forEach((b, i) => { START[i] ??= b.position.clone(); if (el > 46) { b.visible = false; return; } const s = i ? 1 : -1, f = (e) => { const c = clamp(e / 6), round = clamp((e - 5) / 6), a = round * Math.PI, away = Math.max(0, e - 11); return [START[i].x + s * c * 1.2 + Math.sin(a) * 0 + (1 - Math.cos(a)) * 9, 0.2 + e * e * 0.16 * (e < 8 ? 1 : 0) + (e >= 8 ? 10.24 + (e - 8) * 2.1 : 0), START[i].z + Math.min(e, 5) * 6 + Math.sin(a) * 11 - away * 6.5 - (round > 0 ? 0 : 0)]; }; pose(b, f(el), f(el + 0.05), 0.6, 6.5, i * 0.8, 0.12); });
    // everybody else, waiting for them in a V
    const crew = [...L.pigeons, L.bill, L.duchess, ...L.swifts]; crew.forEach((b, i) => { const e = el - 9; if (e < 0 || el > 46) { if (!trips.length) b.visible = false; return; } const s = i % 2 ? 1 : -1, r = Math.ceil((i + 1) / 2), f = (k) => [START[0].x + 18 + s * r * 1.5, 19 + k * 1.5 + Math.sin(i) * 0.4, START[0].z + 34 + r * 1.3 - k * 7.2]; pose(b, f(e), f(e + 0.05), i === 7 ? 0.15 : 0.7, i > 7 ? 26 : i > 5 ? 5 : 15, i); });
  }

  // ---------- What the crosshair says ----------
  const left = (until) => Math.max(0, Math.ceil(((until ?? 0) - hostNow()) / 1000)), wait = (k) => (left(P().jam[k]) ? ` · wait ${left(P().jam[k])} s` : '');
  const list = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}` : a[0] ?? 'nothing');
  const carrying = (q) => (q.brown !== undefined ? 'a little brown job' : q.pigeon !== undefined ? D.PIGEONS[q.pigeon].name : q.feather !== undefined ? `the feather from drawer ${q.feather + 1}` : D.PARTIES[q.party].carry);
  function prompt(obj) {
    const p = P();
    if (!p) return '';
    const u = obj.userData, got = hand(p), g = p.game;
    switch (u.id) {
      case 'note': return `E · ${D.NOTES[u.note].title}`;
      case 'gate': return gateOpen(p) ? '' : `The flight gate: ${pinsBack(p)} of 4 pins`;
      case 'brown': { const k = p.boxes.indexOf(u.brown); return p.done.browns ? `${D.HABITS[g.browns[u.brown]].name}, at home` : got ? 'A little brown job' : k >= 0 ? 'E · Offer your glove (takes this one out again)' : 'E · Offer your glove'; }
      case 'box': { const n = D.HABITS[g.boxes[u.box]].name; return p.done.browns ? `${n}'s box` : p.boxes[u.box] !== null ? `${n}'s box is taken · E take the bird out` : got?.brown !== undefined ? `E · Put this one in ${n}'s box${wait('browns')}` : `${n}'s box`; }
      case 'carrier': return doorsOpen(p) ? (got ? 'The songbirds' : `E · Pick up ${D.PARTIES[4].carry}`) : p.done.songs ? `${D.SONGS[g.songs[u.carrier]].name}, resting` : `E · Listen to carrier ${u.carrier + 1}`;
      case 'violet': return p.done.violet ? 'Violet. She meant to do that.' : 'Violet the bobwhite. She won\'t move while you\'re looking.';
      case 'cubby': { const q = D.PIGEONS[u.pigeon]; return p.done.hoops ? `${q.name}'s cubby` : pigeonHome(p, u.pigeon) && !p.done.pigeons ? (got ? `${q.name} (${q.note})` : `E · Take ${q.name} (${q.note})`) : `${q.name}'s cubby`; }
      case 'pad': { const w = p.pads[u.pad]; return p.done.pigeons ? '' : got?.pigeon !== undefined ? (w === null ? `E · Set ${D.PIGEONS[got.pigeon].name} down here` : `${D.PIGEONS[w].name} is on this side`) : w !== null ? `E · Take ${D.PIGEONS[w].name}` : 'The feeder. Room for two, briefly.'; }
      case 'rung': { const w = p.rungs[u.rung], n = u.rung ? `Rung ${u.rung + 1}` : 'The top rung'; return p.done.pigeons ? (p.done.hoops ? '' : `${D.PIGEONS[w].name}, number ${u.rung + 1}`) : got?.pigeon !== undefined ? (w === null ? `E · Put ${D.PIGEONS[got.pigeon].name} on ${n.toLowerCase()}${wait('pigeons')}` : `${n}: ${D.PIGEONS[w].name}`) : w !== null ? `${n}: E · take ${D.PIGEONS[w].name}` : n; }
      case 'drawers': return !gateOpen(p) ? 'Loose feathers, twelve drawers. For Duchess, later.' : p.done.wing ? 'Loose feathers' : 'E · Look through the feather drawers';
      case 'chart': return !gateOpen(p) ? '' : p.done.wing ? 'Duchess\'s wing, all there' : `E · Duchess's wing chart${got?.feather !== undefined ? ' (fit your feather)' : ''}`;
      case 'duchess': return p.done.hoops ? (got ? 'Duchess' : 'E · Take Duchess on the glove') : p.done.wing ? (p.hawk.on ? '' : 'E · Take Duchess on the glove') : 'Duchess. Three feathers short, and she knows it.';
      case 'party': { const i = u.party, q = D.PARTIES[i]; return i === 2 && !doorsOpen(p) ? 'E · Say hello to Bill' : !doorsOpen(p) ? (i === 0 ? (p.done.violet ? 'Violet, in her crate' : 'Violet\'s crate, open') : i === 3 ? 'A shoebox with air holes. It twitters.' : '') : got ? q.carry[0].toUpperCase() + q.carry.slice(1) : `E · Pick up ${q.carry}`; }
      case 'spot': { const n = D.SPOTS[u.spot].name; return !doorsOpen(p) ? (u.spot === 3 ? 'The hay door. Shut, until release.' : '') : got?.party !== undefined ? `E · Let ${D.PARTIES[got.party].name} go from ${n}${wait('leaving')}` : `${n[0].toUpperCase()}${n.slice(1)}`; }
      case 'crane': return p.done.leaving ? (p.run ? '' : 'E · Start running (both of you behind the white line)') : 'E · Say hello to a crane';
      case 'professor': return 'E · Ask the Professor for a hint (H)'; case 'mabel': return 'Mabel, asleep · E, very quietly'; case 'ducks': return 'E · Four ducklings'; case 'pockets': return 'E · Pockets the crow';
    }
    return '';
  }

  // ---------- Pressing E ----------
  async function act(action, payload) { const res = await ctx.request(action, payload); react(action, payload ?? {}, res, null); return res; }
  const pet = (who) => act('pat', { who });
  function interact(obj) {
    const p = P();
    if (!p) return;
    const u = obj.userData, got = hand(p), any = (a) => say(a[Math.floor(t) % a.length], 4500);
    switch (u.id) {
      case 'note': act('read', { note: u.note }); play('page', null, { volume: 0.4 }); return openNote(u.note);
      case 'brown': return doorsOpen(p) ? null : p.done.browns ? null : act('take-brown', { i: u.brown });
      case 'box': return p.done.browns ? null : p.boxes[u.box] !== null ? act('take-brown', { i: p.boxes[u.box] }) : got?.brown !== undefined ? act('box', { box: u.box }) : null;
      case 'carrier': return doorsOpen(p) ? act('take-party', { party: 4 }) : openCarrier(u.carrier);
      case 'cubby': return p.done.pigeons || !pigeonHome(p, u.pigeon) ? null : act('take-pigeon', { i: u.pigeon });
      case 'pad': return p.done.pigeons ? null : got?.pigeon !== undefined ? act('pad', { pad: u.pad }) : p.pads[u.pad] !== null ? act('take-pigeon', { i: p.pads[u.pad] }) : null;
      case 'rung': return p.done.pigeons ? null : got?.pigeon !== undefined ? act('rung', { rung: u.rung }) : p.rungs[u.rung] !== null ? act('take-pigeon', { i: p.rungs[u.rung] }) : null;
      case 'drawers': return !gateOpen(p) || p.done.wing ? null : openDrawers();
      case 'chart': return !gateOpen(p) || p.done.wing ? null : openChart();
      case 'duchess': return p.done.hoops ? act('take-party', { party: 5 }) : p.done.wing ? act('hawk-up') : pet('duchess');
      case 'party': return doorsOpen(p) ? act('take-party', { party: u.party }) : u.party === 2 ? pet('bill') : null;
      case 'spot': return doorsOpen(p) && got?.party !== undefined ? act('let-go', { spot: u.spot }) : null;
      case 'crane': return p.done.leaving ? (p.run ? null : act('ready')) : pet('cranes');
      case 'professor': return openHints();
      case 'mabel': return pet('mabel'); case 'ducks': play('quack', obj, { volume: 0.8 }); pet('ducks'); return any(DUCKS); case 'pockets': pet('pockets'); return any(CROW);
    }
  }

  // What both of you see and hear when someone does something. by: who did it (null: I did)
  function react(action, payload, r, by) {
    if (!r) return;
    const mine = by === null;
    if (!r.ok) {
      if (r.reason === 'browns-wrong') { play('flutter', D.boxAt(2), { volume: 1 }); play('no', null, { volume: 0.4 }); say(`Six full boxes, but ${r.out === 6 ? 'every single one of them comes' : r.out === 2 ? 'two of them come' : `${r.out} of them come`} straight back out. Watch them again.`, 6500); return; }
      if (r.reason === 'songs-wrong') { [0, 1, 2, 3, 4].forEach((i) => setTimeout(() => play(`song${P().game.songs[i]}`, D.carrierAt(i), { volume: 0.6 }), i * 130)); say(REASONS[r.reason], 6500); return; }
      if (r.reason === 'pigeons-wrong') { play('coo', D.rungAt(2), { volume: 1 }); play('no', null, { volume: 0.4 }); say(REASONS[r.reason], 6000); return; }
      if (r.reason === 'wing-wrong') { play('keer', D.PERCH, { volume: 1 }); say(REASONS[r.reason], 7000); return; }
      if (!mine || action === 'tick' || action === 'splash') return;
      const text = r.reason === 'jammed' ? `Let them settle first: ${r.left} more second${r.left === 1 ? '' : 's'}.` : r.reason === 'wrong-spot' ? SULKS[r.party] : r.reason === 'downwind' ? `She won't fly with the wind behind her. The ${D.FANS[r.fan].name} fan is running, so she has to fly ${D.FANS[r.fan].name}: the one who whistles stands to the ${D.FANS[r.fan].name}.` : r.reason === 'not-at-start' ? `Both of you behind the white line first, between the flags. Missing: ${list(r.who)}.` : REASONS[r.reason];
      if (text) { play('no', null, { volume: 0.5 }); say(text, r.changed || r.reason === 'downwind' ? 6500 : 3500); }
      return;
    }
    const who = mine ? 'You' : nameOf(by);
    switch (action) {
      case 'take-brown': play('flutter', mine ? null : D.PERCHES[payload.i], { volume: 0.5 }); break;
      case 'box': if (!r.job) play('wood', D.boxAt(payload.box), { volume: 0.7 }); break;
      case 'take-pigeon': play('coo', mine ? null : m.pigeons[payload.i], { volume: 0.5 }); break;
      case 'rung': if (!r.job) play('coo', D.rungAt(payload.rung), { volume: 0.7 }); break;
      case 'pad': play('coo', D.padAt(payload.pad), { volume: 0.8 }); if (r.win !== undefined && (mine || eye().y > D.LOFT.y + 1)) say(`${D.PIGEONS[r.lose].name} steps back. ${D.PIGEONS[r.win].name} stays. (It's in the field guide: B.)`, 5000); break;
      case 'tag': play('click', D.carrierAt(payload.carrier), { volume: 0.6 }); break;
      case 'take-feather': case 'fit': play('page', mine ? null : D.CHART, { volume: 0.4 }); break;
      case 'hawk-up': play('flutter', D.PERCH, { volume: 0.6 }); if (mine) say('Duchess steps onto your glove. She\'s lighter than you thought. Now your partner whistles (F).', 6000); break;
      case 'whistle': { play('whistle', mine ? null : P().hawk.flight?.to, { volume: 0.7 }); const f = P().hawk.flight, ms = f ? f.ms : 1200; setTimeout(() => { if (!P() || P().won) return; if (r.job) return; if (r.hoop === null) say(`${MISS[r.how]} She's on ${mine ? 'your' : `${who}'s`} glove now.`, 6000); else { const n = r.hoop + 1; say(`Through hoop ${n}! ${D.HOOPS.length - 1 - n > 0 ? `Next: hoop ${n + 1}, and the ${D.FANS[r.fan].name} fan starts up.` : ''}`, 6000); } }, ms); break; }
      case 'take-party': play(['bobwhite', 'coo', 'quack', 'birds', 'song6', 'keer'][payload.party], mine ? null : D.partyAt(payload.party), { volume: 0.6 }); break;
      case 'put-back': if (mine) play('flutter', null, { volume: 0.4 }); break;
      case 'read': if (r.fresh && mine) say('Copied into the field guide (B) for both of you.', 3000); break;
      case 'pat': { const k = r.who; if (k === 'mabel') { m.mabel.userData.until = t + 2.2; play('snore', m.mabel, { volume: 0.8 }); } else if (k === 'bill') play('clap', m.bill, { volume: 0.8 }); else if (k === 'cranes') play('bugle', m.cranes[0], { volume: 0.5 }); else if (k === 'duchess') play('keer', m.duchess, { volume: 0.5 }); else if (k === 'pockets') play('caw', m.pockets, { volume: 0.7 }); else if (k === 'ducks' && !mine) play('quack', D.partyAt(2), { volume: 0.4 }); if (mine && PETS[k]) say(PETS[k][r.n % PETS[k].length], 4000); break; }
    }
  }

  // ---------- Panels ----------
  const answer = (out) => (r) => { if (r && !r.ok) out.textContent = r.reason === 'jammed' ? `Let them settle first: ${r.left} s.` : REASONS[r.reason] ?? ''; };
  const openNote = (k) => ui.open(D.NOTES[k].title, (b) => b.append(paper(D.NOTES[k].text)), { wide: true });
  let heard = () => {}; // the open carrier's notes run along
  function openCarrier(i) {
    let out = null, cv = null, from = null, raf = 0; const songOf = () => D.SONGS[P().game.songs[i]], strip = (at) => X.drawSong(cv.getContext('2d'), cv.width, cv.height, { notes: songOf().notes, at });
    const go = () => { if (!cv?.isConnected) { from = null; return; } const el = (performance.now() - from) / 1000; if (el > D.songLength(songOf()) + 0.2) { from = null; strip(null); return; } strip(el); raf = requestAnimationFrame(go); };
    const listen = () => ctx.show('song', { i });
    heard = (c) => { if (c !== i) return; cancelAnimationFrame(raf); from = performance.now(); go(); };
    ui.open(`Carrier ${i + 1}`, (b, p) => {
      const old = out?.textContent; out = small(old || (p.done.songs ? `It's the ${songOf().name.toLowerCase()}: "${songOf().words}"` : 'High notes sit high, long ones are long, loud ones are dark. The words to every song are in the field guide (B).')); cv = canvas(1000, 360, () => {}, 30); strip(null);
      b.append(cv, h('div', { class: 'wi-row' }, btn('▶ Listen', listen, 'primary'), btn('◀ Carrier ' + (i || D.CARRIERS), () => openCarrier((i + D.CARRIERS - 1) % D.CARRIERS)), btn(`Carrier ${((i + 1) % D.CARRIERS) + 1} ▶`, () => openCarrier((i + 1) % D.CARRIERS))));
      if (!p.done.songs) b.append(h('div', { class: 'wi-names' }, ...D.SONGS.map((s, k) => { const c = p.tags.indexOf(k), el = btn(s.name, () => act('tag', { carrier: i, song: c === i ? null : k }).then(answer(out)), c === i ? 'on' : c >= 0 ? 'used' : ''); el.append(h('small', { textContent: c === i ? 'this one' : c >= 0 ? `on carrier ${c + 1}` : 'not hung' })); return el; })), h('div', { class: 'wi-row' }, btn('Roll call! (all five names)', () => act('roll-call').then(answer(out)), p.tags.includes(null) ? '' : 'primary', { disabled: p.tags.includes(null) })));
      b.append(out);
    }, { wide: true, watch: (p) => [p.tags, p.done.songs], onClose: () => { cancelAnimationFrame(raf); heard = () => {}; } });
  }
  let drawer = 0;
  function openDrawers() {
    let out = null, marks = () => {};
    const looking = ctx.hand('drawers', () => marks()); // whoever's at the same drawers sees which one you're at
    ui.open('Loose feathers', (b, p) => {
      const old = out?.textContent; out = small(old || 'Length in inches, bands from the quill end (every quarter inch is marked), narrow edge left or right. Somebody at the chart can tell you what\'s missing.'); const taken = !drawerFull(p, drawer);
      const row = h('div', { class: 'wi-drawers' }, ...p.game.wing.drawers.map((_, k) => btn(`${k + 1}`, () => { drawer = k; openDrawers(); }, k === drawer ? 'on' : drawerFull(p, k) ? '' : 'used'))); marks = () => [...row.children].forEach((el, k) => looking.mark(el, k)); marks();
      b.append(row, h('div', { class: 'wi-row' }, btn(taken ? 'This one is out' : `Take the feather from drawer ${drawer + 1}`, () => act('take-feather', { drawer }).then((r) => { if (r?.ok) ctx.closePanel(); else answer(out)(r); }), 'primary', { disabled: taken })), canvas(430, 940, (c, w, ht) => X.drawDrawer(c, w, ht, { f: p.game.wing.drawers[drawer], taken }), 50), out);
    }, { watch: (p) => p.game.wing.drawers.map((_, k) => drawerFull(p, k)), shut: (p) => p.done.wing, onKey: (e) => { if (e.code !== 'ArrowRight' && e.code !== 'ArrowLeft') return false; drawer = (drawer + (e.code === 'ArrowRight' ? 1 : 11)) % 12; openDrawers(); return true; } });
    looking.set(drawer);
  }
  function openChart() {
    let out = null;
    ui.open('Duchess\'s wing', (b, p) => {
      const got = hand(p)?.feather, old = out?.textContent; out = small(old || 'Three gaps. The dashed outline shows how long each missing feather was; its bands sat halfway between the bands of the feathers beside it.');
      b.append(h('div', { class: 'wi-row wi-wing' }, canvas(1400, 960, (c, w, ht) => X.drawWing(c, w, ht, { wing: p.game.wing, fitted: p.fitted.map((d) => (d === null ? null : p.game.wing.drawers[d])) }), 56), got === undefined ? null : canvas(210, 460, (c, w, ht) => X.drawDrawer(c, w, ht, { f: p.game.wing.drawers[got] }), 40)), h('div', { class: 'wi-row' }, ...p.game.wing.gaps.map((n, k) => (p.fitted[k] !== null ? btn(`Take ${n + 1} out again`, () => act('fit', { gap: k }).then(answer(out))) : btn(got === undefined ? `Gap ${n + 1}` : `Fit your feather at ${n + 1}`, () => act('fit', { gap: k }).then(answer(out)), got === undefined ? '' : 'primary', { disabled: got === undefined })))), out);
    }, { wide: true, watch: (p) => [p.fitted, p.hands[me()]], shut: (p) => p.done.wing });
  }
  function openBook() {
    play('page', null, { volume: 0.4 });
    let body = null;
    const pages = () => { const p = P(), read = Object.keys(p.read); return [...D.BOOK, { title: 'Pecking order', text: null }, { title: 'What we\'ve read', text: read.length ? read.map((k) => `${D.NOTES[k].title.toUpperCase()} (${D.NOTES[k].where})\n${D.NOTES[k].text}`).join('\n\n· · ·\n\n') : 'Nothing yet. Whatever either of you reads out there is copied here for both.' }]; };
    const redo = () => { const all = pages(), p = P(); bookPage = Math.max(0, Math.min(all.length - 1, bookPage)); const x = all[bookPage]; body.replaceChildren(h('div', { class: 'wi-tabs' }, ...all.map((q, i) => btn(q.title, () => { bookPage = i; redo(); }, i === bookPage ? 'on' : ''))), x.text === null ? h('div', {}, canvas(820, 760, (c, w, ht) => X.drawPecks(c, w, ht, { pecks: p.pecks }), 54), small(p.pecks.length ? 'Read across: a tick means that pigeon stayed and the one above the column stepped back.' : 'Nothing yet. Set two pigeons down at the feeder, up in the loft, and what happens is written here.')) : paper(x.text)); };
    ui.open('June\'s field guide', (b) => { body = h('div'); b.append(body); redo(); }, { wide: true, watch: (p) => [p.read, p.pecks], onKey: (e) => { if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') { bookPage += e.code === 'ArrowRight' ? 1 : -1; redo(); return true; } return false; } });
  }
  function openHints() {
    let text = 'The Professor has listened to June explain everything in this barn for twenty years. He\'ll repeat a little of it, then a lot of it, then the answer. Ask three times.'; play('talk', m.professor, { volume: 0.7 });
    const said = ctx.draft('hints', { text: '' }, () => { text = said.v.text; const el = document.querySelector('#panel-body .screen-text'); if (el) el.textContent = text; });
    if (said.v.text) text = said.v.text;
    ui.open('The Professor', (b, p) => {
      const ids = availableHints(p), out = h('div', { class: 'screen-text', textContent: text }), name = (id) => D.HINTS.find((x) => x.id === id).name, show = (id, n) => { text = `${name(id)} · ${n}/3\n"${D.hintText(P(), id, n)}"`; const el = document.querySelector('#panel-body .screen-text') ?? out; el.textContent = text; };
      b.append(out, h('div', { class: 'list' }, ...ids.map((id) => { const used = p.hints[id] ?? 0; return h('button', { type: 'button', on: { click: () => { if (used >= 3) return show(id, 3); act('hint', { puzzle: id }).then((r) => { if (r?.ok) { play('talk', null, { volume: 0.4 }); said.set({ text: `${name(id)} · ${r.level}/3\n"${D.hintText(P(), id, r.level)}"` }); } else react('hint', {}, r, null); }); } } }, name(id), h('small', { textContent: used ? `${used} of 3 asked${used < 3 ? ' · press for the next' : ''}` : 'Not asked yet' })); })));
      if (ids.some((id) => p.hints[id])) b.append(h('div', { class: 'wi-tabs', style: 'margin-top:10px' }, ...ids.flatMap((id) => Array.from({ length: p.hints[id] ?? 0 }, (_, i) => btn(`${name(id)} ${i + 1}`, () => show(id, i + 1))))));
    }, { wide: true, watch: (p) => [p.hints, availableHints(p)] });
  }

  draw(createPuzzle(), true);

  // ---------- HUD ----------
  function status(s) {
    const p = s.puzzle;
    if (!s.startedAt) return `Waiting for your partner: ${s.players?.length ?? 1} of 2`;
    if (p.won) return 'Everybody\'s up!';
    const st = stageOf(p), mins = minutes(), ok = (k) => (p.done[k] ? '✓' : '–'), now = hostNow();
    const line = p.run ? (now < p.run.from ? 'Ready…' : `RUN! ${Math.max(0, Math.round(D.RUN.z1 - eye().z))} m to go`) : st === 'barn' ? D.JOBS.map(([k, n]) => `${n} ${ok(k)}`).join('  ') : st === 'wing' ? 'Find Duchess\'s three feathers' : st === 'hoops' ? `Hoop ${p.hoops + 1} of ${D.HOOPS_WANTED} · fly her ${D.FANS[fanOf(p)].name}` : st === 'leaving' ? `Departures: ${p.gone.length} of ${D.PARTIES.length}` : 'Run with the cranes';
    return `South wind ${Math.round(D.windAt(mins))} mph · tonight: ${D.reachTonight(mins)} · ${line}`;
  }
  function placeName() { const { x, y, z } = eye(); if (z > 16.2) return z < 21 ? 'Out in front' : 'The meadow'; if (z < -0.1) return 'The flight'; if (y > D.LOFT.y + 0.8 && x < -4.6) return 'The loft'; if (x > 3.8 && z < 9.9) return 'The hay yard'; if (x < -6) return 'Under the loft'; return 'The barn'; }

  return {
    root,
    background: SKY,
    fog: new THREE.Fog(SKY, 55, 195),
    bounds,
    interactables,
    named: { duchess: m.duchess, violet: m.violet, bill: m.bill, professor: m.professor, pockets: m.pockets },
    lobbyView: { position: [-1.4, 2.3, 13.2], lookAt: [1.6, 1.55, 2] },
    intro: INTRO,
    help: 'WASD move · Shift sprint · Space jump · C crouch · E use · Q put back · F whistle for the hawk · B field guide · H hints · Enter chat · Esc menu',
    apply, prompt, interact, release() {},
    event(msg) { react(msg.action, msg.payload ?? {}, msg.result, msg.from ?? msg.id ?? msg.by ?? ''); },
    show(name, { i }) { if (name !== 'song' || !P() || !D.carrierAt(i)) return; play(`song${P().game.songs[i]}`, D.carrierAt(i), { volume: 1 }); sing = { c: i, from: t, len: D.songLength(D.SONGS[P().game.songs[i]]) }; heard(i); },
    update,
    key(e) {
      const p = P();
      if (!p) return false;
      if (e.code === 'KeyH') { openHints(); return true; }
      if (e.code === 'KeyB') { openBook(); return true; }
      if (e.code === 'KeyF') { if (p.done.wing && !p.done.hoops && !e.repeat) act('whistle'); return true; }
      if (e.code === 'KeyQ') { if (hand(p) || (p.hawk.on === me() && !p.done.hoops)) { act('put-back'); return true; } }
      return false;
    },
    hud(s) {
      const p = s.puzzle, got = hand(p), hawkMine = p.hawk.on === me() && !p.done.hoops, carry = got ? `On your glove: ${carrying(got)} · <kbd>Q</kbd> put back · ` : hawkMine ? 'Duchess is on your glove · <kbd>Q</kbd> put her back · ' : p.hawk.on && !p.done.hoops ? '<kbd>F</kbd> whistle for Duchess · ' : '';
      return { status: status(s), holding: `${carry}${placeName()} · <kbd>B</kbd> field guide · <kbd>H</kbd> hints` };
    },
    heldBy(s, id) {
      const p = s.puzzle, q = p.hands[id];
      if (!q) return p.done.leaving && !p.won ? m.puppet : null;
      if (q.brown !== undefined) return m.browns[q.brown]; if (q.pigeon !== undefined) return m.pigeons[q.pigeon];
      if (q.feather !== undefined) { once(`held-${q.feather}`, q.feather, () => { for (const k of Object.keys(shown)) if (k.startsWith('held-') && k !== `held-${q.feather}`) delete shown[k]; m.heldFeather.userData.tex.userData.redraw(p.game.wing.drawers[q.feather]); }); return m.heldFeather; }
      return [m.crate, m.basket, m.bill, m.shoebox, m.songCrates, null][q.party];
    },
    playerTag: (pl) => { const p = state?.puzzle, q = p?.hands[pl.id]; return q ? ` · ${carrying(q)}` : p?.hawk.on === pl.id && !p.done.hoops ? ' · Duchess' : ''; },
    ending(s) {
      const p = s.puzzle, secs = Math.round((s.escapedAt - s.startedAt) / 1000), slips = Object.entries(p.slips), k = p.hintCount, pats = Object.values(p.pats).reduce((a, b) => a + b, 0);
      return {
        title: 'Everybody Leaves',
        lines: [
          `All the way up on a ${Math.round(D.windAt(secs / 60))} mph south wind. They'll sleep in ${D.reachTonight(secs / 60)} tonight.`,
          { text: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, stat: true },
          slips.length ? `Along the way: ${slips.map(([a, c]) => `${a}${c > 1 ? ` (x${c})` : ''}`).join(', ')}.` : 'Not one wrong box, wrong name or wet foot. June will want to know how.',
          k ? `The Professor explained it ${k} time${k > 1 ? 's' : ''}` : 'Nobody asked the Professor anything. He\'s telling Mabel all about it.',
          pats ? `Somebody was petted ${pats} time${pats > 1 ? 's' : ''}` : 'Nobody was petted. Bill is still holding out his foot.',
          names() ? `Soft Landing, spring 2009: ${names()}` : '',
        ].filter(Boolean),
        delay: 19000,
      };
    },
    dispose() { for (const l of Object.values(loops)) l?.stop?.(); root.traverse((o) => { o.geometry?.dispose?.(); }); },
  };
}
