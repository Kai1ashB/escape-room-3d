// Sixteen Sunrises, the players' side: draws Station Heron from the room state and turns aiming and E
// into actions for the host (rules.js). Opens the close-ups: the power board, the thruster desks, the
// arm's gauges, the calls, the collar, the bean's windows, the handbook (B) and Bram's hints (H).
import * as THREE from 'three';
import { audio } from '../../audio.js';
import { feetAt, insideBox } from '../../movement-browser.js';
import { buildWorld, skyTurn } from './world.js';
import { registerSounds } from './sounds.js';
import * as D from './data.js';
import * as X from './textures.js';
import { availableHints, armNow, ballAt, createPuzzle, doneCount, floatsIn, gauges, lockOpen, powerLeft, powerMade, powerUsed } from './rules.js';
import { INTRO } from './intro.js';

const REASONS = {
  'too-far': 'Get a little closer.', 'already-done': 'That one\'s already right.', bad: 'That won\'t work.', finished: 'She\'s here! Go and say hello.', 'not-yet': 'First roll call. The door is still shut.',
  'wait-crew': 'The station waits until three of you are aboard.', 'called-in': 'You\'re on the list. Somebody else is still missing.', 'wrong-number': 'BZZT. That isn\'t the number on your back.',
  'never-sleeps': 'The Power Room never sleeps. Somebody has to watch the batteries.', 'on-a-call': 'A call is coming in. Hold on a few seconds.', 'hands-full': 'You\'re already carrying a card. Put it down first (Q).', 'someone-else': 'Somebody\'s got that one.', 'empty-handed': 'You aren\'t carrying anything.',
  'need-card': 'Pick up a name card first. They\'re on the board by the door.', taken: 'There\'s a card on this bed already.', 'not-crew': '"Unknown crew." The station still thinks Crew 18 is in bed. Do the handover in the Quarters first.', turning: 'She\'s still turning. Give her a moment.', 'too-hot': 'That thruster is still too hot. Another one has to go next.',
  'wont-move': 'It won\'t budge that way. Something\'s in front of it.', 'you-in-the-way': 'You\'re floating right in its way.', 'net-busy': 'Somebody\'s still inside the net.', 'own-stem': 'He won\'t grow into himself.', 'wire-here': 'The wire is clipped on here already.', 'no-strut': 'No strut goes from the end of the wire to here.', 'strut-used': 'The wire has been over that strut. Once each!',
  'need-hot': 'Hot next: this strut has to be an orange one.', 'need-cold': 'Cold next: this strut has to be a blue one.', buddy: 'Buddy rule: you hold this end, somebody else clips the next one.', 'wire-start': 'That\'s the start. There\'s nothing to unclip.', 'no-antenna': 'Nothing but hiss. The antenna has to see the Earth first: turn her the right way up.', 'no-adapter': 'There\'s no docking adapter here yet. It\'s in the Cargo Hold.', 'collar-wrong': 'CLACK. The rings spring back. Not those settings.',
  'no-trim': 'Handles are for later, when there\'s something to balance.', 'not-holding': '', 'arm-stowed': 'The arm is folded away until all six systems are right and she\'s balanced.', 'joint-end': 'That joint won\'t go any further.', missed: 'SNAP. The hand closes on nothing at all.', 'nobody-there': 'There\'s nobody out there yet.', 'not-lined-up': 'She isn\'t lined up yet. All three gauges have to be near zero.', 'still-moving': 'Wait for the arm to stop.', 'lock-busy': 'The airlock is busy. One moment.', 'lock-open': 'That door is open.', 'no-hint': 'Bram has nothing more to say about that one.', 'unknown-action': '', 'unknown-player': '',
};

export function createMap(ctx) {
  registerSounds(audio);
  const { root, interactables, m, bounds } = buildWorld();

  // ---------- State ----------
  let state = null, last = null, refresh = null, live = null, toldStart = false, t = 0, lastTick = 0, wonAt = null, bookPage = 0, saidHalf = false, saidLow = false, spoken = -1, solidAt = 0, puffAt = 0;
  const shown = {}, loops = {}, level = {}, sky = { from: null, to: null, at: -99, final: 0 }, plates = new Map();
  const P = () => state?.puzzle;
  const me = () => ctx.selfId();
  const hostNow = () => ctx.hostNow?.() ?? Date.now();
  const eye = () => ctx.camera.position;
  const play = (name, where, opts = {}) => audio.play(name, { position: where ? (Array.isArray(where) ? where : where.getWorldPosition(new THREE.Vector3()).toArray()) : undefined, ...opts });
  const nameOf = (id) => state?.players?.find((pl) => pl.id === id)?.name ?? 'Somebody';
  const people = () => Math.max(1, state?.players?.length ?? 3);
  const minutes = (now = hostNow()) => (state?.startedAt ? Math.max(0, ((state.escapedAt ?? now) - state.startedAt) / 60000) : 0);
  const once = (key, value, fn) => { const k = JSON.stringify(value); if (shown[key] !== k) { shown[key] = k; fn(); } };
  const redraw = (o, v) => o.userData.tex.userData.redraw(v);
  document.fonts?.ready.then(() => { for (const k of Object.keys(shown)) delete shown[k]; if (P()) draw(P(), true); }).catch(() => {});

  // ---------- Drawing the state ----------
  function apply(next) {
    state = next;
    const p = next.puzzle, q = last;
    last = JSON.parse(JSON.stringify(p));
    draw(p, !q);
    if (q) changes(q, p); else { saidHalf = minutes() > D.ORBIT_MIN / 2; saidLow = minutes() > D.ORBIT_MIN; }
    if (next.startedAt && !toldStart) { toldStart = true; if (p.phase === 'roll') setTimeout(() => { play('ss-radio', null, { volume: 0.6 }); ctx.toast(D.BRAM.start, 15000); }, 1200); }
    if (!loops.hum) loops.hum = audio.emitter('ss-hum', { position: [0, 8, 0], volume: 0.5 });
    refresh?.();
  }
  const setView = (view, k, snap) => {
    const to = skyTurn(view); if (sky.to && sky.to.angleTo(to) < 0.01 && !snap) return;
    if (snap || !sky.to) { sky.from = sky.to = to; sky.at = -99; m.turn.quaternion.copy(to); return; }
    sky.from = m.turn.quaternion.clone(); sky.to = to; sky.at = t; sky.slow = k === 'back' ? 1.4 : 1;
  };
  function draw(p, snap) {
    const now = hostNow();
    // which modules are awake: their lights, breakers and speakers
    const busy = p.call !== null;
    for (const q of D.MODULES) { const on = p.awake[q.id]; if (snap) level[q.id] = on ? 1 : 0; once(`br-${q.id}`, on, () => { for (const o of [m.breakersHub[q.id], m.breakersIn[q.id]]) redraw(o, { on }); }); }
    once('board', [p.awake, powerMade(p)], () => redraw(m.board, { awake: p.awake, made: powerMade(p), used: powerUsed(p) }));
    if (!busy) drawSpeakers(p);
    // roll call
    const roll = p.phase === 'roll'; once('roll', [roll, p.called, state?.players?.length], () => { const left = (state?.players ?? []).filter((pl) => !p.called[pl.id]); redraw(m.roll, { text: !roll ? 'All aboard' : !left.length || !state?.startedAt ? 'The number on YOUR back, please' : `Missing: ${left.map((pl) => pl.name).join(', ')}` }); });
    setDoor('quarters', !roll, snap);
    // the beds
    for (const [b, o] of Object.entries(m.beds)) once(`bed-${b}`, p.beds[b], () => redraw(o, { name: p.beds[b] }));
    for (const name of D.CREW) { const o = m.cards[name]; o.visible = !Object.values(p.hands).includes(name) && !Object.values(p.beds).includes(name); }
    // desks
    const desk = (key, o, on, big, small) => once(key, [on, big, small], () => redraw(o, { on, big, small }));
    for (const k of D.THRUSTER_IDS) desk(`th-${k}`, m.thrusters[k], p.awake[D.THRUSTERS[k].module], p.done.attitude ? 'RIGHT WAY UP' : p.puffs.at(-1) === k ? 'TOO HOT' : p.done.bunks ? 'READY' : 'UNKNOWN CREW', p.done.attitude ? 'thank you' : `puffs left: ${D.PUFFS - p.puffs.length}`);
    desk('collar', m.collar, p.awake.berth, p.done.party ? 'SET' : p.done.cargo ? 'SET THREE RINGS' : 'NO ADAPTER', p.done.party ? D.COLLAR_ANSWER.join(' · ') : p.done.cargo ? 'outer, middle, inner' : 'waiting for cargo');
    desk('comms', m.commsDesk, p.awake.comms, p.done.party ? 'MESSAGE GOT' : p.call ? `CALL ${p.call.i + 1}` : p.done.attitude ? '3 MESSAGES' : 'HISS', p.done.party ? '' : p.call ? 'listen to the speakers' : p.done.attitude ? 'from the Pelican' : 'the antenna sees no Earth');
    const stage = ['catch', 'berth'].includes(p.phase);
    desk('command', m.command, p.awake.command, p.phase === 'catch' ? 'SNARE READY' : p.phase === 'berth' ? 'GOT HER' : stage || p.won || p.phase === 'hatch' ? 'WELL DONE' : 'HULL CAMERAS', p.phase === 'catch' ? 'look for the pin' : p.phase === 'wake' || p.phase === 'roll' ? 'all six sides' : 'nice and steady');
    if (!stage) for (const j of D.JOINTS) desk(`joint-${j.id}`, m.desks[j.id], p.awake[j.module], p.phase === 'hatch' || p.won ? 'PARKED' : 'STOWED', p.phase === 'hatch' || p.won ? '' : 'not needed yet');
    // the bean
    for (const k of D.PORT_IDS) once(`port-${k}`, [p.awake.garden, p.bean.path], () => redraw(m.ports[k], { on: p.awake.garden, path: p.bean.path }));
    // the wire
    once('wire', p.wire, () => { const used = new Set(p.wire.slice(1).map((b, i) => D.strutOf(p.wire[i], b))); m.struts.forEach((o, i) => { const on = used.has(i), c = on ? '#46d06d' : D.STRUTS[i][2] ? '#ff6a1f' : '#3f8fd6'; o.material.color.set(c); o.material.emissive.set(c); o.material.emissiveIntensity = on ? 0.6 : 0.25; }); });
    for (const o of m.wingSolids) if (o.visible !== p.done.truss) { o.visible = p.done.truss; ctx.emit?.('colliders-changed'); }
    if (m.adapter.visible !== p.done.cargo) { m.adapter.visible = m.adapterSolid.visible = p.done.cargo; ctx.emit?.('colliders-changed'); }
    if (snap) for (const g of m.wings) g.scale.z = p.done.truss ? 1 : 0.05;
    // crates
    for (const c of D.CRATES) { const g = m.crates[c.id], to = D.cellAt(p.crates[c.id]); g.userData.to = to; if (snap) g.position.set(...to); }
    // trim
    const trim = p.phase === 'trim'; once('trim', [trim, trim && ballAt(p, people()), people(), p.level !== null, p.phase], () => { for (const o of m.trim) redraw(o, { v: trim ? ballAt(p, people()) : ['catch', 'berth', 'hatch', 'home'].includes(p.phase) ? [0, 0, 0] : null, people: people(), level: trim }); });
    m.handles.forEach((h, i) => once(`h-${i}`, p.grips[i] ? nameOf(p.grips[i]) : '', () => redraw(h.p, { held: p.grips[i] ? nameOf(p.grips[i]).toUpperCase() : '' })));
    // sky, capsule, hatch
    setView(p.view, p.turn.k, snap);
    void now;
  }
  function drawSpeakers(p) { D.MODULES.forEach((q, i) => { const words = p.heard.map((h, k) => (h[i] ? D.CALLS[k].words[i] : '')); once(`sp-${q.id}`, words, () => redraw(m.speakers[q.id], { words, live: '' })); }); }
  function setDoor(name, open, snap) { const d = m.doors[name], shut = !open; d.open = open; if (d.solid.userData.collider !== shut) { d.solid.userData.collider = shut; d.solid.visible = shut; ctx.emit?.('colliders-changed'); } if (snap) { d.k = open ? 1 : 0; pose(d); } }
  const pose = (d) => { const e = d.k * d.k * (3 - 2 * d.k); d.parts.forEach((o, i) => { o.position.x = (i ? 1 : -1) * (d.w / 2 + e * (d.w - 0.03)); }); };

  // Things that just happened, told once to everybody (from the state, so nobody misses them)
  function changes(q, p) {
    const bram = (text, ms) => { play('ss-radio', null, { volume: 0.5 }); ctx.toast(text, ms); };
    if (q.phase === 'roll' && p.phase !== 'roll') { play('ss-lock', [0, 8, 6.2], { volume: 0.8 }); bram(D.BRAM.out, 13000); }
    for (const q2 of D.MODULES) if (p.awake[q2.id] !== q.awake[q2.id] && !p.won) { const at = D.at(q2.id, 0, 2, 4); play(p.awake[q2.id] ? 'ss-wake' : 'ss-nap', at, { volume: 0.8 }); if (!p.awake[q2.id] && D.moduleAt(feetAt() ?? eye().toArray()) === q2.id && !q2.floats) ctx.toast('The room dozes off, and the floor lets go of your slippers.', 3500); }
    let wait = 0;
    for (const k of D.SYSTEM_IDS) if (p.done[k] && !q.done[k]) { play('ss-good', null, { volume: 0.6 }); bram(D.BRAM[k], 8000); wait = 7000; }
    if (p.phase === 'trim' && q.phase === 'wake') setTimeout(() => { if (P()?.phase === 'trim') bram(D.BRAM.six, 10000); }, wait);
    if (p.phase === 'catch' && q.phase === 'trim') { play('ss-good', null, { volume: 0.6 }); bram(D.BRAM.trim, 12000); }
    if (p.phase === 'berth' && q.phase === 'catch') { play('ss-clunk', D.pinNow(hostNow()), { volume: 1 }); play('ss-good', null, { volume: 0.5 }); bram(D.BRAM.caught, 11000); }
    if (p.phase === 'hatch' && q.phase === 'berth') { play('ss-clunk', D.HATCH, { volume: 1 }); ctx.toast(D.BRAM.docked, 10000); }
    if (p.turn.at !== q.turn.at) { const at = p.turn.k === 'back' ? [0, 8, 0] : D.THRUSTERS[p.turn.k].at; play('ss-puff', p.turn.k === 'back' ? null : at, { volume: 0.8 }); if (p.turn.k === 'back') { ctx.toast('A fifth puff, and she still isn\'t the right way up. The gyros sigh and swing her back to where she started.', 7000); } }
    if (p.slips['mixed-up beds'] !== q.slips['mixed-up beds']) { play('ss-no', [0, 8, 12], { volume: 0.7 }); ctx.toast('All six cards pop off again. At least two of them were in the wrong bed.', 6000); }
    if (p.bean.bumped !== q.bean.bumped) play('ss-sulk', D.at('garden', 0, 2, 6), { volume: 0.8 }); else if (p.bean.path.length > q.bean.path.length) play('ss-grow', D.at('garden', 0, 2, 6), { volume: 0.7 });
    if (p.call && !q.call) { spoken = -1; play('ss-ring', D.COMMS_DESK, { volume: 0.8 }); ctx.toast(`Call ${p.call.i + 1} is coming in. Listen to the speakers!`, 3000); }
    if (p.lock.at !== q.lock.at) play('ss-lock', D.at('airlock', 0, 1.5, 9.8), { volume: 0.7 });
    if (p.won && !q.won) { wonAt = performance.now(); ctx.closePanel?.(); }
  }

  // ---------- Every frame ----------
  const v3c = new THREE.Color();
  const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
  const ride = { how: null, at: null, slip: [0, 0, 0] }, v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), DARK = new THREE.Color('#8fa6c8'), qt = new THREE.Quaternion();
  const link = (o, a, b) => { v1.set(...a); v2.set(...b); o.position.copy(v1).add(v2).multiplyScalar(0.5); v3.copy(v2).sub(v1); o.scale.y = v3.length(); o.quaternion.setFromUnitVectors(UP, v3.normalize()); };
  function update(dt, s) {
    t = ctx.time?.(dt) ?? t + dt;
    const p = s?.puzzle;
    if (!p) return;
    const now = hostNow();
    // rooms wake and doze off gently
    for (const q of D.MODULES) { const want = p.awake[q.id] ? 1 : 0; level[q.id] ??= want; if (level[q.id] !== want || !shown[`lit-${q.id}`]) { level[q.id] = Math.abs(level[q.id] - want) < 0.01 ? want : damp(level[q.id], want, 4, dt); shown[`lit-${q.id}`] = '1'; const k = level[q.id]; for (const z of m.zones[q.id]) { z.mat.color.copy(z.color).lerp(v3c.copy(z.color).multiply(DARK), 1 - k).multiplyScalar(0.62 + 0.38 * k); if (z.mat.emissiveIntensity !== undefined) z.mat.emissiveIntensity = z.glow * (z.sign ? 0.55 + 0.45 * k : 0.04 + 0.96 * k); } } }
    // doors
    setDoor('in', lockOpen(p, 'in', now)); setDoor('out', lockOpen(p, 'out', now));
    for (const d of Object.values(m.doors)) { const want = d.open ? 1 : 0; if (d.k !== want) { d.k = want > d.k ? Math.min(1, d.k + dt / 0.9) : Math.max(0, d.k - dt / 0.5); pose(d); } }
    once('lamps', [p.lock.side, now - p.lock.at >= D.LOCK_MS], () => { const free = now - p.lock.at >= D.LOCK_MS; for (const [k, o] of Object.entries(m.lockLamps)) { const good = free && (k === 'mid' || p.lock.side === k); o.material.color.set(good ? '#2f7a45' : '#8a4a12'); o.material.emissive.set(good ? '#3fdc74' : '#ff9a3a'); } });
    // crates glide
    for (const g of Object.values(m.crates)) { const to = g.userData.to; if (!to) continue; v1.set(...to); const d = v1.distanceTo(g.position); if (d > 0.001) { const step = Math.min(d, dt * 6); g.position.lerp(v1, step / d); if (d - step < 0.001) { g.position.copy(v1); ctx.emit?.('colliders-changed'); } } }
    m.lever.rotation.x = damp(m.lever.rotation.x, 0, 6, dt);
    // the ball
    { const trim = p.phase === 'trim', b = trim ? ballAt(p, people()) : p.phase === 'wake' || p.phase === 'roll' ? [0, 0, 0] : [0, 0, 0], k = 0.105, w = trim ? 0 : 0.12; m.ball.position.set(damp(m.ball.position.x, b[0] * k + w * Math.sin(t * 0.7), 4, dt), damp(m.ball.position.y, b[1] * k + w * Math.sin(t * 0.9 + 1), 4, dt), damp(m.ball.position.z, b[2] * k + w * Math.sin(t * 0.6 + 2), 4, dt)); m.dot.visible = trim; if (p.phase !== 'trim' && p.phase !== 'wake' && p.phase !== 'roll') m.ball.position.multiplyScalar(0.9); }
    // the wings open
    for (const g of m.wings) if (p.done.truss && g.scale.z < 1) g.scale.z = Math.min(1, g.scale.z + dt / 4.5);
    for (const c of m.clips) { const end = c.i === p.wire.at(-1) && !p.done.truss, on = p.wire.includes(c.i); c.mat.color.set(end || on ? '#46d06d' : '#dfe5e7'); c.mat.emissive.set(end || on ? '#46d06d' : '#ffffff'); c.mat.emissiveIntensity = end ? 0.7 + 0.4 * Math.sin(t * 5) : on ? 0.4 : 0.12; }
    // the sky turns, and keeps its distance
    m.sky.position.copy(eye());
    if (sky.to) { const k = Math.min(1, (t - sky.at) / (3.4 * (sky.slow ?? 1))), e = k * k * (3 - 2 * k); m.turn.quaternion.copy(sky.from).slerp(sky.to, e); }
    m.earth.rotation.y = (m.earth.userData.home ??= m.earth.rotation.y) + t * 0.004;
    if (p.won) { const el = wonAt === null ? 30 : (performance.now() - wonAt) / 1000; sky.final = Math.min(1, Math.max(0, (el - 9) / 9)); m.turn.quaternion.premultiply(qt.setFromAxisAngle(v1.set(0, 0, 1), -(1 - sky.final) * 0.85)); }
    m.sun.position.copy(m.sunDir).applyQuaternion(m.turn.quaternion).multiplyScalar(50); m.sun.intensity = p.won ? 0.2 + 1.7 * sky.final : 1.05; if (p.won) { m.sun.color.set('#fff0da').lerp(v3c.set('#ffb765'), 0.8 * sky.final); m.hemi.intensity = 1.5 - 0.75 * Math.min(1, Math.max(0, (performance.now() - (wonAt ?? 0)) / 1000 - 5) / 4) + 0.35 * sky.final; }
    // the arm and the Pelican
    // the capsule: out there on her own, on the hand, or home. When that changes she slides across, and the hand with her
    const arm = armNow(p, now), free = D.handOf(arm), how = p.phase === 'berth' ? 'held' : p.phase === 'hatch' || p.won ? 'home' : 'free', spot = how === 'home' ? D.DOCKED : how === 'held' ? free : D.pinNow(now);
    if (ride.how !== how) { const d = ride.how ? ride.at.map((v, i) => v - spot[i]) : [0, 0, 0]; ride.slip = Math.hypot(...d) < 2 ? d : [0, 0, 0]; ride.how = how; } ride.slip = ride.slip.map((v) => damp(v, 0, 3, dt)); ride.at = spot.map((v, i) => v + ride.slip[i]);
    const hand = how === 'home' ? ride.at : free, base = [D.ARM.base[0] + 0.35, D.ARM.base[1], D.ARM.base[2]], elbow = D.elbowOf(arm); link(m.arm.upper, base, elbow); link(m.arm.fore, elbow, hand); m.arm.joints[1].position.set(...elbow); m.arm.joints[2].position.set(hand[0], hand[1] + 0.02, hand[2]); m.arm.hand.position.set(...hand);
    { const far = p.phase === 'roll' || p.phase === 'wake' || p.phase === 'trim', at = ride.at, x = far ? 95 - 35 * Math.min(1, minutes() / D.ORBIT_MIN) : 0; m.pelican.userData.x = m.pelican.userData.x === undefined ? x : damp(m.pelican.userData.x, x, 0.7, dt); m.pelican.position.set(at[0] + m.pelican.userData.x, at[1] - D.PIN, at[2]); m.cabin.visible = p.phase === 'hatch' || p.won; m.pelicanLid.rotation.z = m.cabin.visible ? 1.5 : 0;
      if (t - solidAt > 0.25) { solidAt = t; const c = m.pelican.position, near = c.distanceTo(eye()) < 7, box = { min: [c.x - 1.3, c.y - 1, c.z - 1.3], max: [c.x + 1.3, c.y + 1.4, c.z + 1.3] }, want = near && !insideBox(box); if (want || m.pelicanSolids[0].userData.collider) { for (const o of m.pelicanSolids) o.userData.collider = want; ctx.emit?.('colliders-changed'); } } }
    // gauges on the arm's desks
    if (p.phase === 'catch' || p.phase === 'berth') { const g = gauges(p, now); for (const j of D.JOINTS) { const v = g[j.gauge], on = p.awake[j.module]; once(`joint-${j.id}`, [on, Math.round(v * 5)], () => redraw(m.desks[j.id], { on, big: `${Math.abs(v).toFixed(1)} m`, small: `${j.gaugeName}: ${Math.abs(v) < 0.3 ? 'spot on' : v < 0 ? j.less : j.more}` })); } }
    // the hatch
    { const open = p.won ? 1 : 0; m.hatchWheel.rotation.z = damp(m.hatchWheel.rotation.z, p.phase === 'hatch' ? 0.4 : open * 5, 1.5, dt); m.hatch.rotation.x = damp(m.hatch.rotation.x, open * -1.72, 2, dt); m.hatchLamp.material.color.set(p.phase === 'hatch' || p.won ? '#2f7a45' : '#7a2a1a'); m.hatchLamp.material.emissive.set(p.phase === 'hatch' || p.won ? '#3fdc74' : '#ff4a2a'); }
    speak(p, now);
    // floating things
    m.floaty.forEach((f, i) => { const o = f.o; o.userData.home ??= o.position.clone(); const poke = Math.max(0, 1 - (t - (o.userData.poked ?? -9)) / 2.5); o.position.set(o.userData.home.x + Math.sin(t * 0.31 + i * 2) * 0.1 + Math.sin(t * 9) * 0.1 * poke, o.userData.home.y + Math.sin(t * 0.5 + i) * 0.08 + 0.2 * poke, o.userData.home.z + Math.cos(t * 0.27 + i * 3) * 0.1); if (f.wobble) o.scale.set(1 + Math.sin(t * 2.3) * 0.07, 1 + Math.sin(t * 2.9 + 1) * 0.07, 1 + Math.sin(t * 2.6 + 2) * 0.07); else o.rotation.set(t * 0.21 + i + poke * 9, t * 0.17 + i * 2, i); });
    m.model.rotation.y = t * 0.2;
    backPlates(s, p);
    // everybody nudges the host while there's something only time can settle
    const mine = Math.max(0, (s.players ?? []).findIndex((pl) => pl.id === me()));
    if (((p.phase === 'trim' && p.level !== null) || (p.call && now - p.call.at >= D.CALL_MS)) && performance.now() - lastTick > 420 + mine * 60) { lastTick = performance.now(); ctx.request('tick', {}); }
    // drifted away from my handle: let go
    if (p.phase === 'trim') { const h = Object.keys(p.grips).find((k) => p.grips[k] === me()); if (h !== undefined && Math.hypot(...D.handleAt(Number(h)).map((v, i) => v - eye().toArray()[i])) > 3.6 && performance.now() - puffAt > 800) { puffAt = performance.now(); ctx.request('let-go', {}); } }
    const mins = minutes(now); if (s.startedAt && !p.won) { if (!saidHalf && mins >= D.ORBIT_MIN / 2) { saidHalf = true; play('ss-radio', null, { volume: 0.5 }); ctx.toast(D.BRAM.half, 9000); } if (!saidLow && mins >= D.ORBIT_MIN) { saidLow = true; play('ss-radio', null, { volume: 0.5 }); ctx.toast(D.BRAM.low, 11000); } }
    live?.();
    if (p.won) finale(dt);
  }
  
  // A call: one word at a time, module 1 to 12. Asleep modules only hiss
  function speak(p, now) {
    if (!p.call) { if (spoken !== -1) { spoken = -1; for (const q of D.MODULES) delete shown[`sp-${q.id}`]; drawSpeakers(p); } return; }
    const i = Math.floor((now - p.call.at - D.LEAD_MS) / D.WORD_MS); if (i === spoken || i < 0 || i > 12) return;
    if (spoken >= 0) { const q = D.MODULES[spoken]; delete shown[`sp-${q.id}`]; drawSpeakers(p); }
    spoken = i; if (i > 11) return;
    const q = D.MODULES[i], on = p.call.on[i], at = D.speakerAt(q.id), here = D.moduleAt(eye().toArray()) === q.id; redraw(m.speakers[q.id], { live: on ? D.CALLS[p.call.i].words[i] : 'KSSSHH' });
    play(on ? 'ss-word' : 'ss-hiss', at, { volume: 0.9 }); if (here) ctx.toast(on ? `The speaker says: "${D.CALLS[p.call.i].words[i]}"` : 'The speaker only hisses. This module was asleep.', 3500);
  }

  // The number on everybody's back (only while roll call is on). You can't see your own.
  function backPlates(s, p) {
    const want = new Set(); if (p.phase === 'roll') for (const pl of s.players ?? []) if (pl.id !== me() && p.numbers[pl.id] && ctx.others.get(pl.id)) want.add(pl.id);
    for (const [id, o] of plates) { const other = ctx.others.get(id); if (!want.has(id) || o.parent !== other?.mesh || o.userData.n !== p.numbers[id]) { o.removeFromParent(); o.material.map.dispose(); o.material.dispose(); o.geometry.dispose(); plates.delete(id); } }
    for (const id of want) if (!plates.has(id)) { const c = document.createElement('canvas'); c.width = 256; c.height = 200; const g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(4, 4, 248, 192, 26); g.fill(); g.strokeStyle = X.ORANGE; g.lineWidth = 10; g.stroke(); X.fit(g, p.numbers[id], 128, 106, 220, 130); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const o = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.33), new THREE.MeshBasicMaterial({ map, transparent: true })); o.position.set(0, 0.74, 0.44); o.userData.n = p.numbers[id]; ctx.others.get(id).mesh.add(o); plates.set(id, o); }
  }

  // ---------- Odile ----------
  const beats = new Set();
  function finale(dt) {
    if (wonAt == null) wonAt = performance.now() - 40000;
    const el = (performance.now() - wonAt) / 1000, at = (k, sec, fn) => { if (el >= sec && !beats.has(k)) { beats.add(k); if (el < sec + 5) fn(); } };
    at('door', 0.1, () => { play('ss-lock', D.HATCH, { volume: 0.8 }); ctx.toast(D.BRAM.won, 7500); }); at('hello', 8, () => ctx.toast(D.BRAM.hello, 9500)); at('tune', 9, () => play('ss-sunrise', null, { volume: 0.8 })); at('sun', 18, () => ctx.toast(D.BRAM.sunrise, 9000));
    // headfirst and on her back through the ring, a swing that leaves her upside down, and then the right way up
    const ease = (a, b) => { const k = Math.min(1, Math.max(0, (el - a) / (b - a))); return k * k * (3 - 2 * k); }, out = ease(1.4, 4.9), over = ease(4.3, 7.9), tip = ease(4.4, 6.2), turn = ease(6.4, 8.8), o = m.odile;
    o.position.set(19.65 - 2.45 * out - 2 * over, 1.23 + 0.27 * out + 0.25 * over + Math.sin(t * 0.9) * 0.05 * out, 0.9 * over);
    m.odileBody.quaternion.setFromAxisAngle(AXES[2], -Math.PI * turn).multiply(qt.setFromAxisAngle(AXES[0], -H1 * (1 + tip))).multiply(qt.setFromAxisAngle(AXES[1], Math.PI));
    const who = ctx.nearest?.(o.position.x, o.position.z) ?? eye(), face = Math.atan2(-(who.x - o.position.x), -(who.z - o.position.z)); if (over < 1) o.rotation.y = H1; else o.rotation.y += Math.atan2(Math.sin(face - o.rotation.y), Math.cos(face - o.rotation.y)) * Math.min(1, dt * 1.2);
    o.visible = o.position.distanceTo(eye()) > 0.45; // nobody looks at her from the inside
    // once the hatch is up and she has stopped, both are solid, for whoever isn't in the way
    for (const [solid, sec, box] of [[m.hatchUp, 2.5, { min: [16.1, 2.25, -1], max: [18.3, 2.65, 1] }], [m.odileSolid, 9, { min: [14.9, 0.95, 0.6], max: [15.5, 2.55, 1.2] }]]) if (el > sec && !solid.userData.collider && !insideBox(box)) { if (solid === m.odileSolid) solid.position.set(15.2, 1.75, 0.9); solid.userData.collider = true; ctx.emit?.('colliders-changed'); }
  }
  const H1 = Math.PI / 2, AXES = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];

  // ---------- What the crosshair says ----------
  const left = (until) => Math.max(0, Math.ceil((until - hostNow()) / 1000));
  const mineGrip = (p) => Object.keys(p.grips).find((k) => p.grips[k] === me());
  const nap = (k) => `${D.MODULE[k].name} is asleep. Wake it at the breaker by its door.`;
  const pushWay = () => { const d = ctx.camera.getWorldDirection(v1).toArray(), i = [0, 1, 2].reduce((a, b) => (Math.abs(d[b]) > Math.abs(d[a]) ? b : a), 0); return [0, 1, 2].map((k) => (k === i ? Math.sign(d[k]) : 0)); };
  function prompt(obj) {
    const p = P();
    if (!p) return '';
    const u = obj.userData, card = p.hands[me()];
    switch (u.id) {
      case 'roll': return p.phase !== 'roll' ? 'Roll call: all aboard' : p.called[me()] ? 'You\'re on the list. Read out the others\' numbers' : 'E · Type the number on your own back';
      case 'breaker': { const q = D.MODULE[u.module]; if (p.phase === 'roll') return 'The breakers wake up after roll call'; if (u.module === 'power') return 'The Power Room never sleeps'; return p.awake[u.module] ? `E · Let ${q.name} take a nap (frees ${q.cost} kW)` : `E · Wake ${q.name}: needs ${q.cost} kW, there ${powerLeft(p) === 1 ? 'is' : 'are'} ${powerLeft(p)} to spare`; }
      case 'board': return 'E · Who is awake, all twelve at once';
      case 'speaker': return `Speaker ${D.MODULE[u.module].n}: the last word it heard of each call`;
      case 'note': return `E · ${D.NOTES[u.note].title}`;
      case 'card': return p.done.bunks ? '' : card ? 'You\'re carrying a card already (Q puts it back)' : `E · Take ${u.name}'s card`;
      case 'bunk': { const b = D.BUNKS.find((x) => x.id === u.bunk), on = p.beds[u.bunk]; if (p.done.bunks) return `${on}'s old bed. Yours now, if you like`; return on ? `${on}'s card · E take it off` : card ? `E · Put ${card}'s card here` : `This is ${b.name}`; }
      case 'thruster': { const k = u.thruster; if (p.done.attitude) return 'She\'s the right way up'; if (!p.awake[D.THRUSTERS[k].module]) return nap(D.THRUSTERS[k].module); return p.puffs.at(-1) === k ? `The ${k} thruster is too hot to go twice running` : `E · Fire the ${k} thruster (${D.PUFFS - p.puffs.length} puff${D.PUFFS - p.puffs.length === 1 ? '' : 's'} of gas left)`; }
      case 'crate': { const c = D.CRATES.find((x) => x.id === u.crate); if (p.done.cargo) return c.id === 'adapter' ? 'In the gate' : c.name[0].toUpperCase() + c.name.slice(1); if (!p.awake.cargo) return nap('cargo'); const d = pushWay(); return `${c.name[0].toUpperCase()}${c.name.slice(1)} · E push ${D.DIR_NAME[d.join()]} · R pull ${D.DIR_NAME[d.map((v) => 0 - v).join()]}`; }
      case 'net-lever': return p.done.cargo ? 'All tidied away' : 'E · Put every crate back where it was';
      case 'port': return p.done.bean ? 'He\'s arrived. Look at him' : p.awake.garden ? `E · ${D.PORTS[u.port].name}: look in, and light its lamps` : nap('garden');
      case 'clip': { const n = D.CLIPS.indexOf(u.clip) + 1; if (p.done.truss) return `Clip ${n}`; if (!p.awake.airlock) return nap('airlock'); if (u.clip === p.wire.at(-1)) return p.wire.length > 1 ? `Clip ${n}, the end of the wire · Q unclip${u.clip === D.WIRE_START ? ' · R wind it all back' : ''}` : `Clip ${n}, the start. Orange first`; return u.clip === D.WIRE_START && p.wire.length > 1 ? `Clip ${n}, the start · E clip here · R wind it all back` : `E · Clip the wire on at ${n} (${p.wire.length % 2 ? 'orange' : 'blue'} strut next)`; }
      case 'comms': return p.done.party ? 'The Pelican has said all she had to say' : !p.awake.comms ? nap('comms') : p.call ? 'A call is coming in. Listen!' : 'E · Play one of the calls';
      case 'collar': return p.done.party ? 'Outer 8, middle 7, inner 10' : !p.awake.berth ? nap('berth') : left(p.collarJam) ? `The rings are stuck: ${left(p.collarJam)} s` : 'E · Set the docking collar';
      case 'command': return !p.awake.command ? nap('command') : p.phase === 'catch' ? 'E · The snare: catch her' : 'E · Look out of all six sides';
      case 'joint': { const j = D.JOINTS.find((x) => x.id === u.joint); return !p.awake[j.module] ? nap(j.module) : ['catch', 'berth'].includes(p.phase) ? `E · Work the arm: ${j.name}` : p.won || p.phase === 'hatch' ? 'The arm has earned a rest' : `The arm's ${j.name} desk. Folded away for now`; }
      case 'hatch': return p.phase === 'hatch' ? 'E · Open the hatch' : p.phase === 'berth' ? (p.awake.berth ? 'E · Latch her on, when all three gauges are near zero' : nap('berth')) : p.won ? 'Welcome aboard' : 'The docking hatch. Nobody there yet';
      case 'handle': { if (p.phase !== 'trim') return `Handle ${u.handle + 1}. Handy, one day`; const who = p.grips[u.handle]; return who === me() ? 'Holding on! · E let go' : who ? `${nameOf(who)} has this one` : `E · Hold on to handle ${u.handle + 1}`; }
      case 'trim': return p.phase === 'trim' ? 'Bring the ball to the middle: everybody hold a handle' : 'The trim board. It shows which way she\'s heavy';
      case 'lock': { if (p.phase === 'roll') return ''; const k = u.button, busy = hostNow() - p.lock.at < D.LOCK_MS; return busy ? 'Hissss. One moment' : k === 'mid' ? `E · Open the ${p.lock.side === 'in' ? 'outer' : 'inner'} door` : p.lock.side === k ? 'This door is open' : 'E · Call the airlock'; }
      case 'model': return 'E · Turn the little station (just for practice)';
      case 'sleep': return 'SLEEP. DO NOT PRESS.';
      case 'science': return '';
      case 'tomato': return 'E · Catch the tomato';
    }
    return '';
  }

  // ---------- Pressing E ----------
  async function act(action, payload) { const res = await ctx.request(action, payload); react(action, payload ?? {}, res, true); return res; }
  function interact(obj) {
    const p = P();
    if (!p) return;
    const u = obj.userData, say = (r) => { play('ss-no', null, { volume: 0.4 }); ctx.toast(r, 3500); };
    switch (u.id) {
      case 'roll': return p.phase === 'roll' && !p.called[me()] ? openRoll() : null;
      case 'breaker': return act('breaker', { module: u.module });
      case 'board': return openPower();
      case 'note': act('read', { note: u.note }); return openNote(u.note);
      case 'card': return p.done.bunks ? null : act('take-card', { name: u.name });
      case 'bunk': return p.done.bunks ? null : p.beds[u.bunk] ? act('take-card', { name: p.beds[u.bunk] }) : act('set-card', { bunk: u.bunk });
      case 'thruster': return p.done.attitude ? null : act('thrust', { thruster: u.thruster });
      case 'crate': return p.done.cargo ? null : act('push', { crate: u.crate, dir: pushWay() });
      case 'net-lever': return p.done.cargo ? null : act('net-reset');
      case 'port': return p.awake.garden ? openPort(u.port) : say(nap('garden'));
      case 'clip': return p.done.truss ? null : act('clip', { clip: u.clip });
      case 'comms': return p.done.party ? null : p.awake.comms ? openCalls() : say(nap('comms'));
      case 'collar': return p.done.party ? null : p.awake.berth ? openCollar() : say(nap('berth'));
      case 'command': return p.awake.command ? openCommand() : say(nap('command'));
      case 'joint': { const j = D.JOINTS.find((x) => x.id === u.joint); return !p.awake[j.module] ? say(nap(j.module)) : ['catch', 'berth'].includes(p.phase) ? openJoint(j) : p.won || p.phase === 'hatch' ? null : say(REASONS['arm-stowed']); }
      case 'hatch': return p.phase === 'hatch' ? act('hatch') : p.won ? null : act('latch');
      case 'handle': return p.phase !== 'trim' ? say(REASONS['no-trim']) : p.grips[u.handle] === me() ? act('let-go') : act('grip', { handle: u.handle });
      case 'lock': return act('lock', { button: u.button });
      case 'model': return openModel();
      case 'sleep': play('ss-no', null, { volume: 0.4 }); return ctx.toast(['You don\'t. You were so close to it, though.', 'It\'s still warm. Something small, round and red has been leaning on it.', 'It says DO NOT PRESS. Twice, if you count the label.'][Math.floor(t) % 3], 4000);
      case 'tomato': return act('tomato', { tomato: u.tomato });
    }
  }

  // What everybody sees and hears when someone does something
  function react(action, payload, r, mine) {
    if (!r) return;
    const say = (text, ms = 5000) => ctx.toast(text, ms);
    if (!r.ok) {
      if (!mine || action === 'tick') return;
      const text = r.reason === 'jammed' ? `Stuck for ${r.left} more second${r.left === 1 ? '' : 's'}.` : r.reason === 'asleep' ? nap(r.module) : r.reason === 'no-power' ? `Not enough power: that takes ${r.need} kW and there ${r.left === 1 ? 'is' : 'are'} ${r.left} to spare. Let another module nap first.` : r.reason === 'in-the-way' ? `${nameOf(r.who)} is floating in its way.` : REASONS[r.reason];
      if (text) { play('ss-no', null, { volume: 0.4 }); say(text, 4000); }
      return;
    }
    switch (action) {
      case 'call-in': play('ss-click', D.ROLL_PANEL, { volume: 0.8 }); if (mine && !r.opened) say('You\'re on the list. Now help the others: read out their numbers.', 5000); break;
      case 'take-card': case 'put-back': if (mine) play('ss-card', null, { volume: 0.5 }); break;
      case 'set-card': if (!r.popped) play('ss-card', D.slotAt(payload.bunk), { volume: 0.8 }); break;
      case 'push': play('ss-glide', D.cellAt(P().crates[payload.crate]), { volume: 0.8 }); break;
      case 'net-reset': m.lever.rotation.x = 0.8; play('ss-glide', D.NET_LEVER, { volume: 0.8 }); if (mine) say('Every crate drifts back to where it was.', 3500); break;
      case 'lamp': if (mine) { if (r.sulk) say(r.lost ? `BONK. He sulks, and shrinks back ${r.lost} step${r.lost === 1 ? '' : 's'}.` : 'BONK. He sulks a little.', 3500); else if (r.knot) say('He ties a little knot round something. He won\'t shrink back past that.', 5000); } else if (r.knot) say('The bean ties a knot. He won\'t shrink back past that.', 4000); break;
      case 'clip': play('ss-clip', D.trussAt(payload.clip), { volume: 0.9 }); break;
      case 'unclip': play('ss-clip', null, { volume: 0.4 }); break;
      case 'grip': play('ss-click', D.handleAt(payload.handle), { volume: 0.7 }); if (r.trim === 'level') say('The ball is in the middle. Nobody move!', 3000); break;
      case 'joint': play('ss-motor', D.JOINTS.find((j) => j.id === payload.joint).at, { volume: 0.5 }); break;
      case 'read': if (r.fresh) { play('ss-page', null, { volume: 0.4 }); if (mine) say('Copied into the handbook (B) for everybody.', 3000); } break;
      case 'tomato': m.tomatoes[r.tomato].userData.poked = t; play('ss-boing', m.tomatoes[r.tomato], { volume: 0.7 }); if (mine) say(r.tomato === 0 ? 'It bounces off, looking guilty. It\'s the one nearest the SLEEP button.' : ['', 'It wobbles away. Not today.', 'It slips through your gloves. They always do.', 'It rolls off along the ceiling, very pleased.'][r.tomato], 3500); break;
    }
  }

  // ---------- Panels ----------
  const h = (tag, props = {}, ...kids) => { const el = document.createElement(tag); for (const [k, val] of Object.entries(props)) { if (k === 'on') for (const [ev, fn] of Object.entries(val)) el.addEventListener(ev, fn); else if (k === 'class') el.className = val; else if (k === 'style') el.style.cssText = val; else if (k in el) el[k] = val; else el.setAttribute(k, val); } for (const kid of kids.flat()) if (kid != null) el.append(kid); return el; };
  const btn = (label, onClick, cls = '') => h('button', { type: 'button', class: cls, textContent: label, on: { click: onClick } });
  const small = (text) => h('p', { class: 'note', textContent: text });
  const canvas = (w, ht, paint, vh = 56) => { const c = h('canvas', { width: w, height: ht, style: `max-width:100%;max-height:${vh}vh;width:auto;height:auto;display:block;margin:0 auto` }); paint(c.getContext('2d'), w, ht); return c; };
  // A panel redraws only when the part of the state it shows changes
  function open(title, build, { wide = false, watch = null, onKey = null, shut = null, onClose = null } = {}) {
    let seen = null, body = null;
    ctx.openPanel({ title, wide, onKey, onClose: () => { refresh = null; live = null; onClose?.(); }, build: (b) => { body = b; build(b); } });
    seen = JSON.stringify(watch?.(P()) ?? null);
    refresh = () => { const p = P(); if (shut?.(p)) { refresh = null; ctx.closePanel(); return; } if (!watch) return; const k = JSON.stringify(watch(p)); if (k !== seen) { seen = k; body.replaceChildren(); build(body); } };
  }

  function openRoll() {
    let text = '', busy = false;
    const alone = people() < 2, out = h('div', { class: 'big', style: 'text-align:center;letter-spacing:12px' }), also = small('');
    // everybody types their own number, and sees how the others are getting on
    const typing = ctx.hand('roll', () => tell()), tell = () => { also.textContent = typing.rest.map((x) => `${x.name}: ${x.v.padEnd(3, '_')}`).join(' · '); };
    const paint = () => { out.textContent = text.padEnd(3, '_'); typing.set(text || null); };
    const type = (k) => { if (busy) return; if (k === '<') text = text.slice(0, -1); else if (text.length < 3) text += k; paint(); play('ss-click', null, { volume: 0.4 }); if (text.length === 3) { busy = true; act('call-in', { number: text }).then((r) => { busy = false; if (r?.ok) ctx.closePanel(); else { text = ''; paint(); } }); } };
    open('Roll call', (b) => { paint(); tell(); b.append(small(alone ? `Nobody here to ask? The little mirror says ${P().numbers[me()] ?? ''}.` : 'What does it say on your back? You can\'t see it, but somebody else can. Turn round.'), out, also, h('div', { class: 'ss-row' }, ...'123456789'.split('').map((k) => btn(k, () => type(k))), btn('Rub out', () => type('<')))); }, { shut: (p) => p.phase !== 'roll' || p.called[me()], onKey: (e) => { const k = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1]; if (k) { type(k); return true; } if (e.code === 'Backspace') { type('<'); return true; } return false; } });
  }
  const openPower = () => open('Who is awake', (b) => { const p = P(); b.append(h('div', { class: 'big', textContent: `${powerUsed(p)} of ${powerMade(p)} kW in use` }), h('div', { class: 'ss-power' }, ...[2, 1, 0].flatMap((deck) => D.MODULES.filter((q) => q.deck === deck)).map((q) => h('button', { type: 'button', class: p.awake[q.id] ? 'on' : '', on: { click: () => act('breaker', { module: q.id }) } }, `${q.n} ${q.name}`, h('small', { textContent: `${p.awake[q.id] ? 'awake' : 'asleep'} · ${q.cost} kW` })))), small(p.call ? 'A call is coming in: nobody can touch the breakers.' : 'Press a module to wake it, or to let it nap. Systems you put right add power.')); }, { wide: true, watch: (p) => [p.awake, powerMade(p), p.call] });
  const openNote = (k) => { const n = D.NOTES[k]; open(n.title, (b) => b.append(h('div', { class: 'paper', textContent: n.text }), ...(k === 'wire' ? [canvas(900, 560, (c, w, ht) => X.drawTruss(c, w, ht, { wire: P().wire }), 34)] : [])), { wide: true, watch: k === 'wire' ? (p) => p.wire : null }); };
  function openPort(k) {
    const w = D.PORTS[k];
    open(w.name, (b) => { const p = P(); b.append(canvas(700, 700, (c, a, d) => X.drawPort(c, a, d, { port: k, path: p.bean.path }), 52), h('div', { class: 'ss-row' }, btn(`${w.less} (A)`, () => act('lamp', { port: k, dir: -1 })), btn(`${w.more} (D)`, () => act('lamp', { port: k, dir: 1 }), 'primary')), small('Your lamps pull him along the one way you can\'t see from here. Ask the other windows first.')); }, { wide: true, watch: (p) => p.bean, shut: (p) => p.done.bean || !p.awake.garden, onKey: (e) => { if (e.code === 'KeyA' || e.code === 'KeyD') { act('lamp', { port: k, dir: e.code === 'KeyD' ? 1 : -1 }); return true; } return false; } });
  }
  const openCalls = () => open('Incoming calls', (b) => { const p = P(); b.append(small(p.done.attitude ? 'Three messages from the Pelican, one for each ring of the docking collar. Every module says one word, if it\'s awake.' : 'Nothing but hiss. The antenna on the roof has to see the Earth first.'), h('div', { class: 'list' }, ...D.CALLS.map((c, i) => { const n = p.heard[i].filter(Boolean).length; return h('button', { type: 'button', disabled: !p.done.attitude || Boolean(p.call), on: { click: () => act('play-call', { call: i }).then((r) => { if (r?.ok) ctx.closePanel(); }) } }, `Play call ${i + 1}`, h('small', { textContent: n ? `${n} of 12 words heard so far. They're on the speakers.` : 'Not played yet' })); })), small('Twelve words, module 1 to module 12. The speakers remember what they heard.')); }, { watch: (p) => [p.heard, p.call, p.done.attitude], shut: (p) => p.done.party || !p.awake.comms });
  const openCollar = () => { let paint = () => {}; const rings = ctx.draft('collar', [0, 0, 0], () => paint()); open('The docking collar', (b) => { const p = P(), row = h('div', { class: 'ss-dials' }); paint = () => row.replaceChildren(...['Outer ring', 'Middle ring', 'Inner ring'].map((n, i) => h('div', {}, n, h('div', { class: 'dial', textContent: String(rings.v[i]) }), h('div', { class: 'ss-row' }, ...[[-1, '−'], [1, '+']].map(([d, s]) => btn(s, () => { rings.set({ [i]: (rings.v[i] + d + D.COLLAR_STEPS) % D.COLLAR_STEPS }); play('ss-click', null, { volume: 0.4 }); })))))); paint(); b.append(row, btn('Turn the collar', () => act('collar', { rings: rings.v }), 'primary'), small(p.done.cargo ? 'The Pelican calls with three settings. A wrong one jams the rings for a while.' : 'There\'s no docking adapter in here yet. It\'s in the Cargo Hold.')); }, { watch: (p) => p.done.cargo, shut: (p) => p.done.party || !p.awake.berth }); };
  function openCommand() {
    if (P().phase === 'catch') {
      let c = null; const paint = () => { const g = gauges(P(), hostNow()); X.drawSnare(c.getContext('2d'), c.width, c.height, { reach: g[0], height: g[1], side: g[2] }); };
      open('The snare', (b) => { c = canvas(900, 520, () => {}, 50); b.append(c, h('div', { class: 'ss-row' }, btn('Close the snare (Space)', () => act('snare'), 'primary')), small('The three arm desks bring the hand to her. When both lamps are green and the pin slides into the ring: now.')); paint(); live = paint; }, { wide: true, shut: (p) => p.phase !== 'catch' || !p.awake.command, onKey: (e) => { if (e.code === 'Space') { e.preventDefault?.(); act('snare'); return true; } return false; } });
    } else open('All six sides', (b) => { const p = P(); b.append(canvas(1000, 720, (c, w, ht) => X.drawViews(c, w, ht, { view: p.view, puffs: p.done.attitude ? null : p.puffs }), 58), small('What the hull cameras see. The note on the wall says what belongs where.')); }, { wide: true, watch: (p) => [p.view, p.puffs], shut: (p) => !p.awake.command });
  }
  function openModel() {
    let paint = () => {};
    const model = ctx.draft('model', { ...Object.fromEntries(Object.entries(D.TUMBLED)), puffs: [] }, () => paint());
    open('The little station', (b) => {
      paint = () => { const { puffs, ...view } = model.v; b.replaceChildren(canvas(1000, 720, (c, w, ht) => X.drawViews(c, w, ht, { view, puffs }), 48), h('div', { class: 'ss-row' }, ...D.THRUSTER_IDS.map((k) => btn(k[0].toUpperCase() + k.slice(1), () => { model.set({ ...D.thrust(view, k), puffs: [...puffs, k].slice(-12) }); play('ss-click', null, { volume: 0.4 }); })), btn('As she is now', () => model.set({ ...P().view, puffs: [] }))), small(D.isUpright(view) ? 'That\'s it! That\'s the right way up.' : 'Only a model: turn it as much as you like. The real thrusters are in the Gym (pitch), the Waterworks (roll) and the Power Room (yaw).')); };
      paint();
    }, { wide: true });
  }
  function openJoint(j) {
    let c = null, told = null; const paint = () => { const p = P(), v = gauges(p, hostNow())[j.gauge]; X.drawGauge(c.getContext('2d'), c.width, c.height, { name: j.gaugeName, value: v, less: j.less, more: j.more }); const i = D.JOINTS.indexOf(j), n = armNow(p, hostNow())[i]; told.textContent = `${j.name}: ${n.toFixed(0)}${Math.abs(n - p.arm[i].to) > 0.05 ? `, going to ${p.arm[i].to}` : ''}`; };
    const move = (by) => act('joint', { joint: j.id, by });
    open(`The arm · ${j.name}`, (b) => { c = canvas(900, 360, () => {}, 40); told = h('div', { class: 'big', style: 'text-align:center' }); b.append(c, told, h('div', { class: 'ss-row' }, btn('−5 (Q)', () => move(-5)), btn('−1 (A)', () => move(-1)), btn('+1 (D)', () => move(1)), btn('+5 (R)', () => move(5))), small(`This desk moves the ${j.name}, but its gauge shows the ${j.gaugeName}. Tell the others what it says.`)); paint(); live = paint; }, { wide: true, shut: (p) => !['catch', 'berth'].includes(p.phase) || !p.awake[j.module], onKey: (e) => { const by = { KeyQ: -5, KeyA: -1, KeyD: 1, KeyR: 5 }[e.code]; if (by) { move(by); return true; } return false; } });
  }
  function openBook() {
    play('ss-page', null, { volume: 0.4 });
    let body = null;
    const pages = () => [...D.BOOK, { title: 'What we\'ve read', text: Object.keys(P().read).length ? Object.keys(P().read).map((k) => `${D.NOTES[k].title} (${D.NOTES[k].where})\n${D.NOTES[k].text}`).join('\n\n· · ·\n\n') : 'Nothing yet. Whatever anyone reads on the walls is copied here for everybody.' }];
    const paint = () => { const all = pages(); bookPage = Math.max(0, Math.min(all.length - 1, bookPage)); body.replaceChildren(h('div', { class: 'ss-tabs' }, ...all.map((x, i) => btn(x.title, () => { bookPage = i; paint(); }, i === bookPage ? 'on' : ''))), h('div', { class: 'paper', textContent: all[bookPage].text })); };
    open('The handbook', (b) => { body = h('div'); b.append(body); paint(); }, { wide: true, watch: (p) => p.read, onKey: (e) => { if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') { bookPage += e.code === 'ArrowRight' ? 1 : -1; paint(); return true; } return false; } });
  }
  function openHints() {
    let text = 'Bram has the whole manual in front of him, and a sandwich. He\'ll tell you a little, then a lot, then the answer. Ask three times.';
    const said = ctx.draft('hints', { text: '' }, () => { text = said.v.text; const el = document.querySelector('#panel-body .screen-text'); if (el) el.textContent = text; });
    if (said.v.text) text = said.v.text;
    const name = (id) => D.HINTS.find((x) => x.id === id).name;
    open('Call Bram on the ground', (b) => {
      const p = P(), ids = availableHints(p), out = h('div', { class: 'screen-text', textContent: text });
      b.append(out, h('div', { class: 'list' }, ...ids.map((id) => { const used = p.hints[id] ?? 0; return h('button', { type: 'button', on: { click: () => { if (used >= 3) { text = `${name(id)} · 3/3\n${D.hintText(id, 3, people())}`; out.textContent = text; return; } act('hint', { puzzle: id }).then((r) => { if (r?.ok) said.set({ text: `${name(id)} · ${r.level}/3\n${D.hintText(id, r.level, people())}` }); }); } } }, name(id), h('small', { textContent: used ? `${used} of 3 asked${used < 3 ? ' · press for the next' : ''}` : 'Not asked yet' })); })));
      if (ids.some((id) => p.hints[id])) b.append(h('div', { class: 'ss-tabs', style: 'margin-top:10px' }, ...ids.flatMap((id) => Array.from({ length: p.hints[id] ?? 0 }, (_, i) => btn(`${name(id)} ${i + 1}`, () => { text = `${name(id)} · ${i + 1}/3\n${D.hintText(id, i + 1, people())}`; out.textContent = text; })))));
    }, { wide: true, watch: (p) => [p.hints, availableHints(p)] });
  }

  draw(createPuzzle(), true);

  // ---------- HUD ----------
  function status(s) {
    const p = s.puzzle;
    if (!s.startedAt) return `Waiting for the crew: ${s.players?.length ?? 1} of 3`;
    if (p.won) return 'Odile is home';
    const mins = Math.max(0, Math.ceil(D.ORBIT_MIN - minutes())), clock = mins ? `Pelican: ${mins} min` : 'Pelican: going round again';
    const line = { roll: `Roll call: ${Object.keys(p.called).length} of ${people()}`, wake: `Power ${powerUsed(p)}/${powerMade(p)} kW · Systems ${doneCount(p)}/6`, trim: `Trim: ${p.level !== null ? 'hold still!' : `${Object.keys(p.grips).length} holding on`}`, catch: 'Catch her with the arm', berth: 'Bring her in to the Berth', hatch: 'Somebody\'s knocking' }[p.phase];
    return `${clock} · ${line}`;
  }
  // What's under the crosshair right now, for the keys that act on it (Q and R)
  function targetNow() {
    const ray = targetNow.ray ??= new THREE.Raycaster(); ray.setFromCamera(targetNow.mid ??= new THREE.Vector2(0, 0), ctx.camera); ray.far = 2.5;
    const seen = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
    for (const { object } of ray.intersectObject(root, true)) { if (!seen(object)) continue; let o = object; while (o && !interactables.includes(o)) o = o.parent; if (!o && object.material?.visible === false && !object.userData.blocksAim) continue; return o ?? null; }
    return null;
  }
  const floatAt = (feet) => { const p = P(); if (!p) return true; if (D.outside(feet)) return true; return floatsIn(p, D.moduleAt([feet[0], feet[1] + 0.1, feet[2]])); };

  return {
    root,
    background: '#04060b',
    fog: null,
    bounds,
    interactables,
    named: {},
    lobbyView: { position: [4.6, 9.6, 4.9], lookAt: [-3.4, 6.6, -5.6] },
    intro: INTRO,
    help: 'WASD swim where you look (or walk) · Space up · C down · Shift faster · E use · Q / R second and third use · B handbook · H hints · Enter chat · Esc menu',
    apply, prompt, interact, floatAt,
    release() {},
    event(msg) { react(msg.action, msg.payload ?? {}, msg.result, false); },
    update,
    key(e) {
      const p = P();
      if (!p) return false;
      if (e.code === 'KeyH') { openHints(); return true; }
      if (e.code === 'KeyB') { openBook(); return true; }
      if (e.code !== 'KeyQ' && e.code !== 'KeyR') return false;
      const u = targetNow()?.userData;
      if (e.code === 'KeyR') { if (u?.id === 'crate' && !p.done.cargo) { act('push', { crate: u.crate, dir: pushWay().map((v) => 0 - v) }); return true; } if (u?.id === 'clip' && u.clip === D.WIRE_START && !p.done.truss && p.wire.length > 1) { act('unclip', { steps: 40 }); return true; } return false; }
      if (u?.id === 'clip' && !p.done.truss) { act('unclip', {}); return true; }
      if (p.hands[me()]) { act('put-back'); return true; }
      if (mineGrip(p) !== undefined) { act('let-go'); return true; }
      return false;
    },
    hud(s) {
      const p = s.puzzle, card = p.hands[me()], feet = feetAt() ?? eye().toArray(), grip = mineGrip(p);
      return { status: status(s), holding: `${card ? `Carrying ${card}'s card · <kbd>Q</kbd> put it back · ` : ''}${grip !== undefined ? `Holding handle ${Number(grip) + 1} · <kbd>Q</kbd> let go · ` : ''}${D.placeName(feet)}${floatAt(feet) ? ' · floating' : ''} · <kbd>B</kbd> handbook · <kbd>H</kbd> hints` };
    },
    heldBy: (s, id) => m.cards[s.puzzle.hands[id]],
    playerTag: (pl) => { const p = P(); if (!p) return ''; const c = p.hands[pl.id], g = Object.keys(p.grips).find((k) => p.grips[k] === pl.id); return p.phase === 'roll' && p.called[pl.id] ? ' · on the list' : c ? ` · ${c}'s card` : g !== undefined ? ` · handle ${Number(g) + 1}` : ''; },
    ending(s) {
      const p = s.puzzle, secs = Math.round((s.escapedAt - s.startedAt) / 1000), late = secs > D.ORBIT_MIN * 60, slips = Object.entries(p.slips), k = p.hintCount, names = (s.players ?? []).map((pl) => pl.name).join(', ');
      return {
        title: 'Welcome aboard, Odile',
        lines: [
          late ? 'The Pelican went round once more, the scenic way. Odile says she wouldn\'t have missed it.' : 'Caught on the first pass, with time to put the kettle on.',
          { text: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, stat: true },
          slips.length ? `Along the way: ${slips.map(([a, c]) => `${a}${c > 1 ? ` (x${c})` : ''}`).join(', ')}.` : 'Not one mixed-up bed, not one sulking bean.',
          k ? `Bram was called ${k} time${k > 1 ? 's' : ''}` : 'Bram wasn\'t called once. He ate his sandwich in peace.',
          names ? `Crew 19 of Station Heron: ${names}` : '',
          'She read every one of her own labels, laughed at two of them, and put the doormat down outside the Berth. It floated off. She said that was fine. There were fifteen more sunrises that day, and she watched them all.',
        ].filter(Boolean),
        delay: 29000,
      };
    },
    dispose() { for (const l of Object.values(loops)) l?.stop(); for (const o of plates.values()) o.removeFromParent(); root.traverse((o) => { o.geometry?.dispose(); }); },
  };
}
