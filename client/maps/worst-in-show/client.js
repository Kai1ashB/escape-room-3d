// Worst in Show, the players' side: draws the hall from the room state and turns aiming and E into
// actions for the host (rules.js). Opens the close-ups: the entry, the count cards, the Clacker, the past
// entries, the things to read, Bev's pattern book (B) and the tin-can telephone (H).
import * as THREE from 'three';
import { audio } from '../../audio.js';
import { softSolids } from '../../drop.js';
import { carryLight } from '../kit.js';
import { inFront } from '../../held-view.js';
import { buildWorld } from './world.js';
import { registerSounds } from './sounds.js';
import * as D from './data.js';
import * as X from './textures.js';
import { availableHints, clackerOn, collarOpen, createPuzzle, hallOpen, jobsDone, parcelFree, sparesLeft, stageOf } from './rules.js';
import { INTRO } from './intro.js';

const REASONS = {
  'need-three': 'This takes at least three of you. Wait for the rest of the team.', 'too-far': 'Get a little closer.', 'already-done': 'That one\'s already done.', bad: 'That won\'t work.', finished: 'You\'ve won. Enjoy it!', 'not-yet': 'Not yet. One thing at a time.',
  'zip-wrong': 'The zipper won\'t budge. Those aren\'t the three odd ones, or not in peg order.', 'crank-first': 'Nothing is winding yet. Somebody give the crank a first turn.', tangle: 'TANGLE! Four turns come off, and the colors change mitts.',
  'tank-empty': 'This tank has done all three heats. Pull the plug to fill it again.', 'tank-full': 'The tank is full of clean hot water already.', 'drum-full': 'Two sleeves at a time, never more.', 'drum-empty': 'The drum is empty. Put a sleeve in first.', 'heat-used': 'That heat is used up. Each one works once a tank.',
  'two-clips': 'Clip red and blue on a bulb each first.', 'no-bulbs': 'The box is empty.', 'need-bulb': 'Fetch a new bulb from the box first.', 'good-bulb': 'That one was fine. Back in it goes.',
  'hands-full': 'Your hands are full. Q puts that back.', 'someone-else': 'Somebody\'s got that one.', 'empty-handed': 'You aren\'t carrying anything.', 'need-parcel': 'Bring a present from the tree.', 'stocking-full': 'There\'s a present in that one already.', 'swap-wrong': 'Six presents in six stockings, but somebody is looking at the wrong one.',
  'front-wrong': 'The Clacker clacks, thinks, and unravels it. Some row or column doesn\'t match its count.', 'not-bad-enough': 'Bev: "Hmm. It\'s bad. It\'s not THAT bad." At least one judge could resist it.', 'no-hint': 'Bev has nothing more to say about that one.', 'unknown-action': '', 'unknown-player': '', tick: '',
};
const CHESTER = ['Chester Fink: "Nineteen years, nineteen cups. My chimney smokes. Does yours?"', 'Chester Fink: "Is that a sweater, or did a tent fall on you?"', 'Chester Fink: "Between you and me, I always vote for Bev."'];
const COCOA = ['Hot cocoa, extra marshmallows. Your mitten sticks to the mug.', 'You drink a cocoa. You now have a cocoa mustache.', 'The marshmallow is knitted. The cocoa, happily, isn\'t.'];
const PATS = ['Noodle wags the end he has left.', 'Noodle leans on your leg. He weighs about as much as a scarf.', 'Another inch of Noodle comes undone. He doesn\'t mind.', 'Noodle\'s nose is a pom-pom. Boop.'];
const SHAKES = ['ticks', 'jingles', 'sloshes', 'squeaks', 'thuds', 'rattles'];

export function createMap(ctx) {
  registerSounds(audio);
  const { root, interactables, m, bounds, NIGHT } = buildWorld(); inFront(m.held);

  // ---------- State ----------
  let state = null, last = null, refresh = null, toldStart = false, toldLate = false, toldPlow = false, t = 0, lastTick = 0, wonAt = null, bookPage = 0, spin = 0, crankTurn = 0;
  const shown = {}, loops = {};
  const P = () => state?.puzzle;
  const me = () => ctx.selfId();
  const hostNow = () => ctx.hostNow?.() ?? Date.now();
  const eye = () => ctx.camera.position;
  const play = (name, where, opts = {}) => audio.play(`ws-${name}`, { position: where ? (Array.isArray(where) ? where : where.getWorldPosition(new THREE.Vector3()).toArray()) : undefined, ...opts });
  const names = () => (state?.players ?? []).map((pl) => pl.name).join(', ');
  const nameOf = (id) => state?.players?.find((pl) => pl.id === id)?.name ?? 'Somebody';
  const hand = (p = P()) => p?.hands[me()] ?? null;
  const minutes = (now = hostNow()) => (state?.startedAt ? Math.max(0, ((state.escapedAt ?? now) - state.startedAt) / 60000) : 0);
  const clock = () => { const n = Math.floor(D.CLOCK.start + minutes()); return `${((Math.floor(n / 60) + 11) % 12) + 1}:${String(n % 60).padStart(2, '0')}`; };
  const once = (key, value, fn) => { const k = JSON.stringify(value) ?? ''; if (shown[key] !== k) { shown[key] = k; fn(); } };
  const say = (text, ms = 6000) => ctx.toast(text, ms);
  document.fonts?.ready.then(() => { for (const k of Object.keys(shown)) delete shown[k]; if (P()) draw(P(), true); }).catch(() => {});
  const solidChanged = () => ctx.emit?.('colliders-changed');
  const setSolid = (o, on) => { if (o.userData.collider === on && o.visible === on) return; if (on && state) { o.visible = true; softSolids([o], solidChanged); } else { o.userData.collider = on; o.visible = on; } solidChanged(); };
  // Things in the way that come and go (presents, sleeves, the audience): solid once you're clear of them
  const soft = [], off = (o) => { if (o.userData.collider) { o.userData.collider = false; solidChanged(); } };
  const necks = () => Math.max(3, Math.min(7, state?.players?.length ?? 3));
  const entryView = (p) => ({ look: p.look, necks: necks(), cells: p.done.front ? p.grid : null, missing: { wool: !p.done.skein, sleeves: !p.done.wash, lights: !p.done.bulbs, trim: !p.done.swap, front: !p.done.front }, sizes: p.done.wash ? null : p.game.wash.map((s) => s.want) });

  // ---------- Drawing the state ----------
  function apply(next) {
    state = next;
    const p = next.puzzle, q = last;
    last = JSON.parse(JSON.stringify(p));
    draw(p, !q);
    if (q) changes(q, p);
    if (next.startedAt && !toldStart) { toldStart = true; if (!p.done.mittens) setTimeout(() => { play('can', null, { volume: 0.6 }); say(D.SAY.start, 14000); }, 1200); }
    loops.wind ??= audio.emitter('ws-wind', { position: [0, 11, 0], volume: 0.6 });
    refresh?.();
  }
  const paint = (o, data) => o.userData.tex.userData.redraw(data);
  const moving = [m.zip, m.gate]; moving.forEach((d) => { d.k ??= 0; });
  function draw(p, snap) {
    const g = p.game;
    [[m.zip, p.done.mittens], [m.gate, collarOpen(p)]].forEach(([d, open]) => { d.open = open; setSolid(d.s, !open); if (snap) d.k = open ? 1 : 0; });
    once('mittens', g.mittens, () => g.mittens.forEach((d, i) => paint(m.mittens[i], d)));
    m.wheels.forEach((o, i) => once(`wheel${i}`, p.zip[i], () => paint(o, { n: p.zip[i] })));
    // the skein
    m.mitts.forEach((o, i) => { const c = D.SKEIN_COLORS[p.mitts[i]]; o.mat.color.set(c); m.strands[i].material.color.set(c); m.strands[i].visible = !p.done.skein; });
    once('next', [p.next, p.mitts, p.done.skein], () => paint(m.next, p.next === null ? { text: p.done.skein ? 'Done' : 'Crank' } : { color: D.SKEIN_COLORS[p.mitts[p.next]], text: D.SKEIN_NAMES[p.mitts[p.next]] }));
    // the wash
    m.sleeves.forEach((o, i) => { const s = g.wash[i], n = p.sizes[i], k = 0.62 + (Math.max(8, n) - 8) * 0.0165; o.g.visible = !p.drum.includes(i); o.want = [k, k]; if (snap) o.b.scale.set(k, k, k); o.fluff.visible = s.angora; once(`sleeve${i}`, [n, s.angora], () => paint(o.tag, { n, kind: s.angora ? 'ANGORA' : 'wool' })); });
    m.inDrum.forEach((o, k) => { const i = p.drum[k]; o.visible = i !== undefined; if (o.visible) o.material.color.set(D.SLEEVES[i].color); });
    m.heats.forEach((o, i) => once(`heat${i}`, Boolean(p.loads[i]), () => paint(o, { used: Boolean(p.loads[i]) })));
    once('counts', g.picture, () => { const c = D.countsOf(D.cellsOf(g.picture)); paint(m.rowCard, { list: c.rows }); paint(m.colCard, { list: c.cols }); });
    // the bulbs
    m.bulbs.forEach((mt, i) => { mt.color.set(p.done.bulbs ? D.BULB_COLORS[i % 5] : p.fixed.includes(i) ? '#ffe9b0' : '#8d8794'); mt.emissiveIntensity = p.done.bulbs ? 0.9 : 0; });
    m.clips.forEach((o, c) => { const i = p.clips[c]; o.visible = i !== null && !p.done.bulbs; if (o.visible) { const [x, y, z] = D.bulbAt(i); o.position.set(x + (c ? 0.09 : -0.09), y + 0.2, z + (i < 8 ? 0.12 : -0.12)); } });
    m.lamp.material.emissiveIntensity = p.lamp || p.done.bulbs ? 1.7 : 0; m.lamp.material.color.set(p.lamp || p.done.bulbs ? '#ffe08a' : '#6a5a50');
    m.spares.forEach((o, i) => { o.visible = !p.done.bulbs && i < sparesLeft(p); });
    // the presents: under the tree, in somebody's arms, or in a stocking
    m.parcels.forEach((o, i) => { const s = p.stockings.indexOf(i); o.visible = s >= 0 || parcelFree(p, i); if (s >= 0) { const [x, y, z] = D.stockingAt(s); o.position.set(x, y + 0.62, z + 0.22); o.rotation.y = 0; o.scale.setScalar(0.5); /* (it fits in the top, in front of the rod) */ } else { const [x, , z] = D.parcelAt(i); o.position.set(x, 0, z); o.rotation.y = i * 1.1; o.scale.setScalar(1); } if (s >= 0 || !o.visible) off(o.userData.solid); });
    // the Clacker, the entry, the collar
    once('board', [p.grid, clackerOn(p), p.done.front], () => paint(m.board, { grid: p.grid, on: clackerOn(p), done: p.done.front }));
    m.clackLamp.material.emissiveIntensity = clackerOn(p) ? 1.4 : 0; m.clackLamp.material.color.set(clackerOn(p) ? '#4fe08a' : '#7a2b2b');
    once('entry', entryView(p), () => paint(m.entry, entryView(p)));
    { const n = necks(), end = p.done.swap && p.look[2] === 0 ? 10.2 : 22; m.hangers.forEach((o, i) => { o.visible = i < n && !(p.show || p.won); o.position.z = D.SWEATER[2] + ((i + 0.5) / n - 0.5) * 6.4; o.userData.stem.scale.y = 3.63 - 0.165 - (3.58 - 0.032 * end); }); } // a hanger in every neck
    once('past', g.taste.past, () => g.taste.past.forEach((d, i) => paint(m.past[i], d)));
    // the show
    const on = Boolean(p.show), wearing = on || p.won; m.entry.visible = !wearing; m.crowd.forEach((o) => { o.visible = p.done.taste; }); m.sleeves.forEach((o, i) => { if (!o.g.visible) off(m.sleeveSolid[i]); }); soft.length = 0; m.parcels.forEach((o) => { if (o.visible && o.scale.x === 1) soft.push(o.userData.solid); }); if (p.done.taste) soft.push(...m.crowdSolid); m.sleeves.forEach((o, i) => { if (o.g.visible) soft.push(m.sleeveSolid[i]); });
    once('worn', [p.look, p.done.front], () => paint(m.worn, { look: p.look, cells: p.grid }));
    m.marks.forEach((o, i) => { const lit = on && D.MARKS[i] === D.markOf(p.show.call); o.visible = lit; o.material.emissiveIntensity = 0.9; o.material.opacity = 0.75; });
    m.runwayGlow.emissiveIntensity = p.done.taste ? 1.6 : 0.4;
    m.judges.forEach((o, i) => { o.userData.paddle.visible = p.won; once(`judge${i}`, p.won, () => paint(o.userData.face, { text: p.won ? '10' : '' })); });
    if (snap && p.won && wonAt === null) wonAt = performance.now() - 60000;
  }

  // Things that just happened, told once to everybody (from the state, so nobody misses them)
  function changes(q, p) {
    const now = (k) => p.done[k] && !q.done[k];
    let wait = 0; const tell = (text, ms, sound = 'can') => { const at = wait; wait += ms - 1200; setTimeout(() => { if (!P() || P().won) return; if (sound) play(sound, null, { volume: 0.4 }); say(text, ms); }, at); };
    if (['mittens', 'skein', 'wash', 'bulbs', 'swap', 'front', 'taste'].some(now)) play('good', null, { volume: 0.6 });
    if (now('mittens')) { play('zip', [0, 1.5, 12], { volume: 1 }); tell(D.SAY.mittens, 5000, null); tell(D.SAY.hall, 11000); }
    for (const [k] of D.JOBS) if (now(k)) tell(D.SAY[k], 7000, null);
    if (clackerOn(p) && !clackerOn(q)) tell(D.SAY.clacker, 11000);
    if (now('front')) { play('clack', D.CLACKER, { volume: 1 }); tell(D.SAY.front, 8000, null); }
    if (now('taste')) tell(D.SAY.taste, 9000);
    if (p.show && !q.show) { play('drums', null, { volume: 0.6 }); say(D.SAY.show, 4500); }
    if (p.show && q.show) {
      const fresh = p.show.from !== q.show.from;
      if (fresh && p.show.says === 'good') { play('clap', [0, 1, 7], { volume: 0.7 }); say('The judges nod. Next!', 2600); }
      if (fresh && p.show.says === 'wrong') { play('no', null, { volume: 0.5 }); say('Somebody struck a different pose. The judge starts over: listen again.', 4000); }
      if (fresh && p.show.says === 'slow') { play('no', null, { volume: 0.5 }); say('Not quite together. All of you, within a few seconds of each other.', 4000); }
      if (!fresh && Object.keys(p.show.posed).length > Object.keys(q.show.posed).length) play('click', null, { volume: 0.4 });
    }
    if (p.next !== null && p.next !== q.next && !p.done.skein) play('soft', D.SKEIN.crank, { volume: 0.4 });
    if (p.won && !q.won) { wonAt = performance.now(); ctx.closePanel?.(); }
  }

  // ---------- Every frame ----------
  const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
  const ease = (k) => k * k * (3 - 2 * k);
  const fwd = new THREE.Vector3(), rt = new THREE.Vector3(), up = new THREE.Vector3(), sunFrom = new THREE.Vector3(-4, 11, 5).setLength(28), A = new THREE.Vector3(), B = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const flakes = m.snow.geometry.attributes.position, home = flakes.array.slice(), puffs = m.puffs.geometry.attributes.position, mist = m.puffs.geometry.attributes.color;
  function update(dt, s) {
    t = ctx.time?.(dt) ?? t + dt;
    const p = s?.puzzle, cam = eye();
    if (!p) return;
    const now = hostNow(), mins = minutes(now);
    softSolids(soft, solidChanged);
    carryLight(m.sun, cam.x, 0, cam.z, sunFrom);
    // the walls come undone, one row at a time; the thread runs from the wall to the plow
    const row = 0.15, want = Math.ceil(D.wallHeight(mins) / row) * row; m.top.value = Math.abs(m.top.value - want) > 1 ? want : damp(m.top.value, want, 1.2, dt); m.rim.position.y = m.top.value + 0.03;
    const a = t * 0.075, px = Math.cos(a) * 52, pz = Math.sin(a) * 34 + 2; m.plow.position.set(px, -0.3, pz); m.plow.rotation.y = Math.atan2(-Math.sin(a) * 52, Math.cos(a) * 34); m.beacon.material.emissiveIntensity = Math.sin(t * 7) > 0 ? 2 : 0.3;
    const cl = (v, lo, hi) => Math.min(hi, Math.max(lo, v)), box = (x0, x1, z0, z1) => [cl(px, x0, x1), cl(pz, z0, z1)], b1 = box(-13.4, 13.4, 12.4, 19.8), b2 = box(-41.8, 41.8, -11.4, -2.6), far = (q) => Math.hypot(q[0] - px, q[1] - pz), e = far(b1) < far(b2) ? b1 : b2;
    A.set(e[0], m.top.value, e[1]); B.set(px, 2.5, pz); /* (tied round the lamp on its roof) */ m.tow.position.copy(A).add(B).multiplyScalar(0.5); m.tow.scale.set(1, A.distanceTo(B), 1); m.tow.quaternion.setFromUnitVectors(UP, B.sub(A).normalize());
    // the zipper and the turtleneck
    for (const d of moving) if (d.k !== (d.open ? 1 : 0)) d.k = d.open ? Math.min(1, d.k + dt / 1.7) : 0;
    { const k = ease(m.zip.k); m.zip.leaves.forEach((l) => { l.g.scale.x = 1 - k * 0.93; l.g.visible = true; }); m.zip.slider.position.y = 0.75 + Math.min(1, m.zip.k * 1.4) * 2.05; m.zip.slider.visible = m.zip.k < 0.98; }
    { const k = ease(m.gate.k); m.gate.g.scale.y = 1 - k * 0.985; m.gate.g.visible = m.gate.k < 1; }
    // wool, water, needles
    m.mitts.forEach((o, i) => { const d = p.dip?.mitt === i; o.g.position.y = damp(o.g.position.y, d ? -0.24 : 0, 12, dt); o.g.rotation.x = damp(o.g.rotation.x, d ? 0.7 : 0, 12, dt); });
    { const k = 0.4 + 0.6 * p.turns / D.SKEIN.turns, c = damp(m.yarnBall.scale.x, k, 4, dt); m.yarnBall.scale.setScalar(c); m.yarnBall.position.y = 0.06 + 0.62 * c; crankTurn = damp(crankTurn, spin, 5, dt); m.crank.rotation.z = -crankTurn; m.yarnBall.rotation.y = crankTurn;
      const o = m.yarnSolid; if (o.scale.x !== k && Math.abs(c - k) < 0.02) { off(o); o.scale.setScalar(k); o.position.y = 0.55 * k; } if (!o.userData.collider) softSolids([o], solidChanged); } // (as big as the ball is by now)
    m.sleeves.forEach((o) => { const k = damp(o.b.scale.x, o.want[0], 3, dt); o.b.scale.setScalar(k); o.tag.position.z = (o.fluff.visible ? 0.205 : 0.145) * k + 0.014; });
    { const busy = (p.jam.wash ?? 0) > now && p.loads.some((l) => l); m.drum.rotation.z = t * (busy ? 7 : 0.25); }
    m.needles.position.x = p.done.front ? 0 : clackerOn(p) ? Math.sin(t * 16) * 0.02 : 0; if (clackerOn(p) && !p.done.front) loops.hum ??= audio.emitter('ws-hum', { position: D.CLACKER, volume: 0.35 }); else if (loops.hum) { loops.hum.stop?.(); loops.hum = null; }
    m.chain.position.y = damp(m.chain.position.y, 1.0, 9, dt); m.tassel.position.y = damp(m.tassel.position.y, 1.2, 6, dt);
    m.parcels.forEach((o, i) => { const h = p.heave[i], on = h && p.stockings.indexOf(i) < 0 && Object.values(h).some((at) => now - at < D.LIFT_MS); if (on) o.rotation.z = Math.sin(t * 22) * 0.05; else o.rotation.z = 0; if (p.stockings.indexOf(i) < 0) o.position.y = damp(o.position.y, on ? 0.09 : 0, 9, dt); });
    if (p.done.bulbs) m.bulbs.forEach((mt, i) => { mt.emissiveIntensity = 0.55 + 0.45 * Math.sin(t * 2.6 + i * 1.7); });
    m.party.forEach((mt, i) => { mt.emissiveIntensity = 0.75 + 0.3 * Math.sin(t * 1.7 + i * 1.25); });
    // Noodle, Chester, the cans, the cocoa
    m.noodleHead.rotation.y = Math.sin(t * 0.7) * 0.35; m.noodleHead.rotation.x = (m.noodle.userData.until ?? 0) > t ? Math.sin(t * 14) * 0.16 : Math.sin(t * 1.1) * 0.04;
    m.chester.userData.arm.rotation.z = p.won ? Math.sin(t * 12) * 0.5 + 0.9 : Math.sin(t * 0.8) * 0.1;
    for (let i = 0; i < puffs.count; i++) { const k = (t * 0.16 + i / puffs.count) % 1, c = i % 2; if (c) { A.set(-0.18, 1.32, -0.2); m.chester.localToWorld(A); } else A.set(m.steam[0] + (i % 8) * 0.16, m.steam[1], m.steam[2]); puffs.setXYZ(i, A.x + Math.sin(k * 5 + i) * 0.07 * (c ? 1 : 0.35 + k * 0.5), A.y + k * (c ? 1.1 : 0.34), A.z + Math.cos(k * 4 + i) * 0.05); mist.setW(i, Math.sin(Math.PI * Math.sqrt(k)) * 0.5); } puffs.needsUpdate = mist.needsUpdate = true;
    const wrap = (v, half) => ((v + half) % (half * 2) + half * 2) % (half * 2) - half; for (let i = 0; i < flakes.count; i++) { const j = i * 3; let x = wrap(home[j] - cam.x + Math.sin(t * 0.5 + i) * 0.5, 16), y = wrap(home[j + 1] - 6 - cam.y - t * (0.55 + (i % 5) * 0.08), 7), z = wrap(home[j + 2] - cam.z + Math.cos(t * 0.4 + i) * 0.5, 16); if (x * x + y * y + z * z < 2) y = -40; flakes.array[j] = x; flakes.array[j + 1] = y; flakes.array[j + 2] = z; } flakes.needsUpdate = true; m.snow.position.copy(cam); m.stars.position.copy(cam);
    // the show: who's calling, and one sweater round all of us
    const c = p.show && now >= p.show.from ? p.game.calls[p.show.call] : null; m.bubble.visible = Boolean(c); if (c) { m.bubble.position.x = m.judges[c.j].position.x; once('bubble', [p.show.call, c], () => paint(m.bubble, { text: D.callText(c), who: D.JUDGES[c.j].name, color: D.JUDGES[c.j].color })); once('called', [p.show.from], () => play('can', m.judges[c.j], { volume: 0.7 })); }
    m.judges.forEach((o, i) => { const hop = p.won || c?.j === i; o.position.y = 0.42 + (hop ? Math.abs(Math.sin(t * 7 + i)) * 0.09 : 0); o.userData.arm.rotation.z = hop ? 0.8 + Math.sin(t * 9) * 0.4 : 0; });
    m.crowd.forEach((o, i) => { o.position.y = 0.3 + (p.won ? Math.abs(Math.sin(t * 6 + i)) * 0.16 : 0); o.userData.arm.rotation.z = p.won ? 0.9 + Math.sin(t * 9 + i) * 0.5 : Math.sin(t * 1.1 + i) * 0.08; });
    wear(p);
    // whoever is first in the list nudges the host when a call has run out
    if (c && performance.now() - lastTick > 1000) { const first = Math.min(...Object.values(p.show.posed), Infinity); if (now - p.show.from > D.CALL_MS + 100 || now - first > D.TOGETHER_MS + 100) { lastTick = performance.now(); ctx.request('tick', {}); } }
    if (s.startedAt && !p.won) { if (!toldPlow && mins > 6) { toldPlow = true; if (mins < 7) { play('can', null, { volume: 0.5 }); say(D.SAY.plow, 11000); } } if (!toldLate && mins > D.CLOCK.minutes) { toldLate = true; if (mins < D.CLOCK.minutes + 1) say(D.SAY.late, 10000); } }
    // what I'm carrying
    const h = hand(p); m.held.visible = Boolean(h) && !ctx.thirdPerson?.(); if (m.held.visible) { m.heldParcels.forEach((o, i) => { o.visible = h.parcel === i; }); m.heldBulb.visible = Boolean(h.bulb); const cm = ctx.camera; cm.getWorldDirection(fwd); rt.set(1, 0, 0).applyQuaternion(cm.quaternion); up.set(0, 1, 0).applyQuaternion(cm.quaternion); m.held.position.copy(cm.position).addScaledVector(fwd, 0.72).addScaledVector(rt, h.bulb ? 0.26 : 0.3).addScaledVector(up, h.bulb ? -0.22 : -0.46); m.held.quaternion.copy(cm.quaternion); }
    if (p.won) finale(dt);
  }
  function wear(p) {
    const on = Boolean(p.show) || (p.won && wonAt !== null && performance.now() - wonAt < 40000); m.worn.visible = on; if (!on) return;
    // it goes round whoever is on the runway, whether I'm in it or watching
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const q of [eye(), ...[...ctx.others.values()].map((o) => o.mesh.position)]) { if (Math.abs(q.x) > 4 || Math.abs(q.z + 1) > 9) continue; x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); z0 = Math.min(z0, q.z); z1 = Math.max(z1, q.z); }
    if (x0 === Infinity) { m.worn.visible = false; return; }
    m.worn.position.set((x0 + x1) / 2, D.RUNWAY.y + 0.72, (z0 + z1) / 2); m.worn.scale.set(Math.min(2.6, (x1 - x0) * 0.7 + 0.62), 1, Math.min(2.9, (z1 - z0) * 0.7 + 0.62));
  }

  // ---------- Ten, ten, TEN ----------
  const beats = new Set(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), S1 = new THREE.Vector3(1, 1, 1);
  function finale() {
    if (wonAt === null) return;
    const el = (performance.now() - wonAt) / 1000, at = (k, sec, fn) => { if (el >= sec && !beats.has(k)) { beats.add(k); if (el < 30) fn(); } };
    at('won', 0.2, () => { play('drums', null, { volume: 0.6 }); say(D.SAY.won, 9000); });
    at('clap', 1.2, () => play('clap', [0, 1, 6], { volume: 1 }));
    at('tune', 1.6, () => play('finale', null, { volume: 0.8 }));
    at('end', 10, () => { play('can', null, { volume: 0.5 }); say(D.SAY.end, 9000); });
    m.confetti.visible = el < 16; if (!m.confetti.visible) return;
    for (let i = 0; i < m.confetti.count; i++) { const k = i * 0.618, life = (el * 0.32 + k) % 1; A.set(((i * 37) % 100) / 100 * 11 - 5.5 + Math.sin(el + i) * 0.4, el < 0.8 ? -20 : 6.4 - life * 6.6, ((i * 61) % 100) / 100 * 16 - 8.5); M4.compose(A, Q.setFromEuler(EU.set(el * 3 + i, el * 2 + i, i)), S1); m.confetti.setMatrixAt(i, M4); } m.confetti.instanceMatrix.needsUpdate = true;
  }

  // ---------- What the crosshair says ----------
  const left = (until) => Math.max(0, Math.ceil(((until ?? 0) - hostNow()) / 1000));
  const wait = (k) => (left(P().jam[k]) ? ` · wait ${left(P().jam[k])} s` : '');
  const list = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}` : a[0] ?? 'nothing');
  function prompt(obj) {
    const p = P();
    if (!p) return '';
    const u = obj.userData, got = hand(p);
    switch (u.id) {
      case 'note': return `E · ${D.NOTES[u.note].title}`;
      case 'phone': return 'E · Ask Bev for a hint (H)';
      case 'mitten': return `E · Look at mitten ${u.mitten + 1} up close`;
      case 'zipper': return `Zipped shut. ${p.done.mittens ? '' : 'Three number wheels beside it.'}`;
      case 'zip': return p.done.mittens ? '' : `Wheel ${u.wheel + 1}: ${p.zip[u.wheel]} · E up · Q down`;
      case 'tug': return p.done.mittens ? '' : `E · Tug the zipper${wait('mittens')}`;
      case 'mitt': { const c = D.SKEIN_NAMES[p.mitts[u.mitt]]; return p.done.skein ? 'A mitt with nothing to do' : p.next === null ? `The ${c} mitt · waiting for the crank` : `E · Dip the ${c} mitt${wait('skein')}`; }
      case 'crank': return p.done.skein ? 'All wound' : p.next === null ? 'E · Start winding' : `Call out ${D.SKEIN_NAMES[p.mitts[p.next]].toUpperCase()}, then E · Crank (${p.turns} of ${D.SKEIN.turns})${wait('skein')}`;
      case 'sleeve': { const s = p.game.wash[u.sleeve], n = `${D.SLEEVES[u.sleeve].name}, size ${p.sizes[u.sleeve]}, ${s.angora ? 'angora' : 'wool'}`; return p.done.wash ? n : `${n} · E put it in the drum`; }
      case 'drum': return p.done.wash ? 'All washed' : p.drum.length ? `In the drum: ${list(p.drum.map((i) => D.SLEEVES[i].name))} · E take ${D.SLEEVES[p.drum[p.drum.length - 1]].name} out` : 'The drum is empty';
      case 'heat': return p.done.wash ? '' : p.loads[u.heat] ? `${'●'.repeat(u.heat + 1)} is used up (${list(p.loads[u.heat].map((i) => D.SLEEVES[i].name))})` : `E · Wash at ${'●'.repeat(u.heat + 1)}${wait('wash')}`;
      case 'plug': return p.done.wash ? '' : p.loads.some((l) => l) ? `E · Pull the plug and start over${wait('wash')}` : 'The plug';
      case 'counts': return u.kind === 'rows' ? 'E · Row counts, up close' : 'E · Column counts, up close';
      case 'bulb': { const i = u.bulb, on = ['RED', 'BLUE'].filter((_, c) => p.clips[c] === i).join(' and '); return p.done.bulbs ? `Bulb ${i + 1}, shining` : got?.bulb ? `E · Swap the new bulb in at ${i + 1}${wait('bulbs')}` : `Bulb ${i + 1}${on ? ` (${on} clip)` : ''} · E clip red · Q clip blue`; }
      case 'tester': { const r = left(p.rest); return p.done.bulbs ? 'The lamp stays lit' : r ? `The fuse is resting: ${r} s` : p.clips.includes(null) ? 'Both clips need a bulb first' : `E · Pull the chain: ${p.clips.map((v) => v + 1).join(' to ')} (${D.TESTS - (p.tests % D.TESTS)} tests left)`; }
      case 'spares': return p.done.bulbs ? '' : `E · Take a new bulb (${sparesLeft(p)} left)`;
      case 'parcel': return p.done.swap ? '' : !hallOpen(p) ? '' : got ? `The one in ${D.WRAPS[u.parcel]} · Q puts yours back` : `The one in ${D.WRAPS[u.parcel]} · E lift · Q shake`;
      case 'stocking': { const s = p.stockings[u.stocking], n = D.PEOPLE[u.stocking]; return p.done.swap ? `${n} has what's ${n}'s` : got?.parcel !== undefined ? (s === null ? `E · Hang it in ${n}'s stocking${wait('swap')}` : `${n}'s stocking is full`) : s === null ? `${n}'s stocking` : `${n}: the one in ${D.WRAPS[s]} · E take it out · Q shake`; }
      case 'clacker': return p.done.front ? 'The front, as knitted' : clackerOn(p) ? `E · Knit the front${wait('front')}` : `E · Write down counts · the Clacker wakes up after the four jobs (${jobsDone(p)} of 4)`;
      case 'collar': return collarOpen(p) ? '' : 'The big turtleneck is rolled up tight. It opens when the front is knitted.';
      case 'past': return 'E · Look closer, and copy it into the book';
      case 'entry': return p.done.taste ? 'It\'s perfect. It\'s terrible.' : collarOpen(p) ? `E · Dress the sweater${wait('taste')}` : 'E · Our entry, so far';
      case 'curtain': return p.won ? '' : p.show ? 'Showtime!' : p.done.taste ? 'E · Pull the cord when everybody is at the top of the runway' : 'The curtain cord. Not yet.';
      case 'judge': return p.won ? `${D.JUDGES[u.judge].name}: TEN!` : `${D.JUDGES[u.judge].name}, judge`;
      case 'chester': return 'E · Talk to Chester Fink'; case 'cocoa': return 'E · Have a cocoa'; case 'noodle': return 'E · Pet Noodle';
    }
    return '';
  }

  // ---------- Pressing E ----------
  async function act(action, payload) { const res = await ctx.request(action, payload); react(action, payload ?? {}, res, null); return res; }
  function interact(obj) {
    const p = P();
    if (!p) return;
    const u = obj.userData, any = (a) => say(a[Math.floor(t) % a.length], 4500);
    switch (u.id) {
      case 'note': act('read', { note: u.note }); return openNote(u.note);
      case 'phone': return openHints();
      case 'mitten': return openMitten(u.mitten);
      case 'zip': return p.done.mittens ? null : act('zip', { wheel: u.wheel, dir: 1 });
      case 'tug': return p.done.mittens ? null : act('unzip');
      case 'mitt': return p.done.skein ? null : act('dip', { mitt: u.mitt });
      case 'crank': return p.done.skein ? null : act('crank');
      case 'sleeve': return p.done.wash ? null : act('load', { sleeve: u.sleeve });
      case 'drum': return p.done.wash || !p.drum.length ? null : act('load', { sleeve: p.drum[p.drum.length - 1] });
      case 'heat': return p.done.wash ? null : act('wash', { heat: u.heat });
      case 'plug': return p.done.wash ? null : act('plug');
      case 'counts': return openCounts(u.kind);
      case 'bulb': return p.done.bulbs ? null : hand(p)?.bulb ? act('swap-bulb', { bulb: u.bulb }) : act('clip', { bulb: u.bulb, clip: 0 });
      case 'tester': return p.done.bulbs ? null : act('test');
      case 'spares': return p.done.bulbs ? null : act('take-bulb');
      case 'parcel': return p.done.swap || !hallOpen(p) ? null : act('lift', { parcel: u.parcel });
      case 'stocking': return p.done.swap ? null : hand(p)?.parcel !== undefined ? act('hang', { stocking: u.stocking }) : p.stockings[u.stocking] !== null ? act('lift', { parcel: p.stockings[u.stocking] }) : null;
      case 'clacker': return openClacker();
      case 'past': act('past', { i: u.past }); return openPast(u.past);
      case 'entry': return collarOpen(p) && !p.done.taste ? openTrims() : openEntry();
      case 'curtain': return p.won || p.show ? null : act('curtain');
      case 'judge': return p.won ? null : any([`${D.JUDGES[u.judge].name} hides a clipboard. "No peeking."`, `${D.JUDGES[u.judge].name} says there's a program up in the collar.`]);
      case 'chester': return any(CHESTER);
      case 'cocoa': play('soft', null, { volume: 0.4 }); return any(COCOA);
      case 'noodle': return act('pat');
    }
  }

  // What everybody sees and hears when someone does something. by: who did it (null: I did)
  function react(action, payload, r, by) {
    if (!r) return;
    const mine = by === null;
    if (!r.ok) {
      if (r.reason === 'tangle') { play('twang', D.SKEIN.crank, { volume: 1 }); if (mine || Math.hypot(eye().x - D.SKEIN.crank[0], eye().z - D.SKEIN.crank[2]) < 14) say(REASONS.tangle, 4000); return; }
      if (['swap-wrong', 'front-wrong', 'not-bad-enough'].includes(r.reason)) { play('no', null, { volume: 0.5 }); say(REASONS[r.reason], 7000); return; }
      if (!mine || action === 'tick') return;
      const text = r.reason === 'jammed' ? `Give it a moment: ${r.left} more second${r.left === 1 ? '' : 's'}.` : r.reason === 'all-aboard' ? `Everybody behind the red posts at the top of the runway first. Missing: ${list(r.who)}.` : REASONS[r.reason];
      if (text) { play('no', null, { volume: 0.5 }); say(text, r.changed ? 6000 : 3500); }
      return;
    }
    switch (action) {
      case 'zip': play('click', D.ZIP, { volume: 0.6 }); break;
      case 'dip': play('soft', D.mittHook(payload.mitt), { volume: 0.8 }); break;
      case 'crank': spin += Math.PI * 2; play('crank', D.SKEIN.crank, { volume: 0.9 }); if (r.slipped) { play('twang', D.SKEIN.crank, { volume: 0.6 }); if (mine || Math.hypot(eye().x - D.SKEIN.crank[0], eye().z - D.SKEIN.crank[2]) < 14) say('The wool slips: the colors have changed mitts!', 3500); } break;
      case 'load': play('soft', D.DRUM, { volume: 0.8 }); break;
      case 'wash': play('wash', D.DRUM, { volume: 1 }); if (mine && r.tank) setTimeout(() => { if (P() && !P().done.wash) say('All three heats are used and a sleeve still isn\'t right. Pull the plug to stretch them back.', 6000); }, 3000); break;
      case 'plug': play('gurgle', D.DRUM, { volume: 1 }); break;
      case 'clip': play('click', D.bulbAt(payload.bulb), { volume: 0.7 }); break;
      case 'test': m.chain.position.y = 0.86; play(r.lamp ? 'lit' : 'dark', D.FUSE, { volume: 1 }); if (mine || eye().x > 13) say(`${P().clips.map((v) => v + 1).join(' to ')}: the lamp ${r.lamp ? 'LIGHTS. Every bulb from red to blue is good.' : 'stays dark. There\'s a dead one in there.'}${r.blown ? ' And the fuse needs a rest.' : ''}`, 5000); break;
      case 'take-bulb': case 'put-back': if (mine) play('click', null, { volume: 0.4 }); break;
      case 'swap-bulb': play('lit', D.bulbAt(payload.bulb), { volume: 0.8 }); if (r.fixed !== undefined && (mine || eye().x > 13)) say(`Bulb ${r.fixed + 1} was dead all right. One more to go.`, 4500); break;
      case 'shake': { const s = P()?.stockings.indexOf(payload.parcel), where = s >= 0 ? D.stockingAt(s) : D.parcelAt(payload.parcel); play(SHAKES[r.thing], mine ? null : where, { volume: 0.8 }); if (mine) say(D.THINGS[r.thing].says, 3500); break; }
      case 'lift': if (r.up) { play('lift', null, { volume: mine ? 0.6 : 0.3 }); break; } play('lift', D.parcelAt(payload.parcel), { volume: 0.5 }); say(mine ? `Heavy! It takes ${r.more} more of you: press E on it too.` : `${nameOf(by)} is lifting the present in ${D.WRAPS[payload.parcel]} and needs ${r.more} more.`, 4000); break;
      case 'hang': play('soft', D.stockingAt(payload.stocking), { volume: 0.8 }); break;
      case 'trim': play('soft', D.SWEATER, { volume: 0.7 }); break;
      case 'curtain': m.tassel.position.y = 0.95; break;
      case 'past': if (r.fresh && mine) { play('page', null, { volume: 0.4 }); say('Copied into the pattern book (B) for everybody.', 3000); } break;
      case 'read': if (r.fresh && mine) { play('page', null, { volume: 0.4 }); say('Copied into the pattern book (B) for everybody.', 3000); } break;
      case 'pat': m.noodle.userData.until = t + 1.5; play('toy', m.noodle, { volume: 0.8 }); if (mine) say(PATS[r.pats % 4], 3500); break;
    }
  }

  // ---------- Panels ----------
  const h = (tag, props = {}, ...kids) => { const el = document.createElement(tag); for (const [k, val] of Object.entries(props)) { if (k === 'on') for (const [ev, fn] of Object.entries(val)) el.addEventListener(ev, fn); else if (k === 'class') el.className = val; else if (k === 'style') el.style.cssText = val; else if (k in el) el[k] = val; else el.setAttribute(k, val); } for (const kid of kids.flat()) if (kid != null) el.append(kid); return el; };
  const btn = (label, onClick, cls = '') => h('button', { type: 'button', class: cls, textContent: label, on: { click: onClick } });
  const small = (text) => h('p', { class: 'note', textContent: text });
  const canvas = (w, ht, draw, vh = 60) => { const c = h('canvas', { width: w, height: ht, style: `max-width:100%;max-height:${vh}vh;width:auto;height:auto;display:block;margin:0 auto` }); draw(c.getContext('2d'), w, ht); return c; };
  // A panel redraws only when the part of the state it shows changes; live() may update it in place instead
  function open(title, build, { wide = false, watch = null, live = null, onKey = null, shut: close = null, onClose = null } = {}) {
    let seen = null, body = null;
    ctx.openPanel({ title, wide, onKey, onClose: () => { refresh = null; onClose?.(); }, build: (b) => { body = b; build(b); } });
    seen = JSON.stringify(watch?.(P()) ?? null);
    refresh = () => { const p = P(); if (close?.(p)) { refresh = null; ctx.closePanel(); return; } live?.(p); if (!watch) return; const k = JSON.stringify(watch(p)); if (k !== seen) { seen = k; body.replaceChildren(); build(body); } };
  }
  const answer = (out) => (r) => { if (r && !r.ok) out.textContent = r.reason === 'jammed' ? `Give it a moment: ${r.left} s.` : REASONS[r.reason] ?? ''; };
  const openNote = (k) => open(D.NOTES[k].title, (b) => b.append(h('div', { class: 'paper', textContent: D.noteText(k, P().game) })), { wide: true });
  function openMitten(i) {
    const d = P().game.mittens[i];
    open(`Peg ${i + 1}`, (b) => b.append(canvas(480, 580, (c, w, ht) => X.drawMitten(c, w, ht, d), 52), small('Color, picture, stripes, and which way the thumb points. The number is on the cuff.'), h('div', { class: 'ws-row' }, btn('◀ Peg ' + (i || D.MITTENS), () => openMitten((i + D.MITTENS - 1) % D.MITTENS)), btn(`Peg ${((i + 1) % D.MITTENS) + 1} ▶`, () => openMitten((i + 1) % D.MITTENS)))));
  }
  function openCounts(kind) {
    const c = D.countsOf(D.cellsOf(P().game.picture)), rows = kind === 'rows';
    open(rows ? 'Row counts' : 'Column counts', (b) => b.append(canvas(860, 1040, (q, w, ht) => X.drawCounts(q, w, ht, { list: rows ? c.rows : c.cols, kind: rows ? 'ROW' : 'COLUMN' }), 62), small('Knitted right into the wall, so it isn\'t coming along. Shout it (or type it: Enter) to whoever is at the Clacker.')));
  }
  function openEntry() { open('Our entry', (b) => b.append(canvas(1500, 600, (c, w, ht) => X.drawSweater(c, w, ht, entryView(P())), 56), small(P().done.wash ? 'One sweater, a neck hole each.' : 'The labels are the sizes the four sleeves have to BE. Shrink them in the left cuff.')), { wide: true, watch: (p) => entryView(p) }); }
  function openTrims() {
    let out = null;
    open('Dress the sweater', (b) => {
      const p = P(), old = out?.textContent; out = small(old || 'Make it exactly what all three judges can\'t resist. Everybody sees it change.');
      b.append(canvas(1250, 500, (c, w, ht) => X.drawSweater(c, w, ht, entryView(p)), 36), h('div', { class: 'ws-trims' }, ...D.TRIMS.flatMap((tr, a) => [h('b', { textContent: tr.name }), ...tr.of.map((name, v) => btn(name, () => act('trim', { trim: a, v }).then(answer(out)), p.look[a] === v ? 'on' : ''))])), h('div', { class: 'ws-row' }, btn('That\'s the one: enter it!', () => act('enter').then(answer(out)), 'primary')), out);
    }, { wide: true, watch: (p) => p.look, shut: (p) => p.done.taste });
  }
  const pastText = (i) => { const d = P().game.taste.past[i]; return `${D.PAST[i][0]} · ${D.PAST[i][1]}\n${D.TRIMS.map((tr, a) => `${tr.name}: ${tr.of[d.look[a]]}`).join(' · ')}\n${D.JUDGES.map((j, k) => `${j.name} ${d.scores[k]}`).join('   ')}`; };
  function openPast(i) { open(`${D.PAST[i][0]}: ${D.PAST[i][1]}`, (b) => b.append(canvas(720, 720, (c, w, ht) => X.drawPast(c, w, ht, { i, ...P().game.taste.past[i] }), 46), h('div', { class: 'paper', textContent: pastText(i).split('\n').slice(1).join('\n') }))); }
  // The front, stitch by stitch. Everybody at the machine works on the same one.
  function openClacker() {
    const cells = [], jots = []; let press = null, dirty = null;
    const paintCell = (i, v) => { cells[i].className = `ws-cell${v === 1 ? ' knit' : v === 2 ? ' gap' : ''}${i % 9 % 3 === 2 && i % 9 < 8 ? ' r' : ''}${Math.floor(i / 9) % 3 === 2 && i < 72 ? ' b' : ''}`; cells[i].dataset.v = v; };
    const set = (i, v) => { if (Number(cells[i].dataset.v) === v) return; paintCell(i, v); play('click', null, { volume: 0.2 }); ctx.request('stitch', { cell: i, v }).then((r) => { if (r && !r.ok) { paintCell(i, P().grid[i]); react('stitch', {}, r, null); } }); };
    const jot = (k) => { const col = k >= 9, el = h('input', { type: 'text', class: `ws-jot${col ? ' col' : ''}`, inputMode: 'numeric', maxLength: 9, value: P().jots[k], placeholder: col ? `${k - 8}` : `row ${k + 1}`, 'aria-label': col ? `Column ${k - 8} counts` : `Row ${k + 1} counts`, on: { input: () => { if (/[^0-9 ]/.test(el.value)) el.value = el.value.replace(/[^0-9 ]/g, ''); /* counts only: nobody else would see a letter */ clearTimeout(dirty); dirty = setTimeout(save, 200); }, blur: () => save(), keydown: (e) => e.stopPropagation() } }); const save = () => { if (el.value !== P()?.jots[k]) ctx.request('jot', { line: k, text: el.value }); }; jots[k] = el; return el; };
    const stop = () => { press = null; }; window.addEventListener('pointerup', stop);
    open('The Clacker', (b) => {
      const p = P(), on = clackerOn(p), done = p.done.front, out = small(done ? 'Perfect. Perfectly awful.' : on ? 'Click to knit, right-click to mark a gap. Write the counts along the edges: everybody at the machine sees them.' : 'Still asleep, until the four jobs are done. You can already write down counts along the edges, though.');
      const grid = h('div', { class: `ws-grid${on ? '' : ' off'}`, on: { contextmenu: (e) => e.preventDefault() } }, h('span'), ...Array.from({ length: 9 }, (_, c) => jot(9 + c)));
      for (let r = 0; r < 9; r++) { grid.append(jot(r)); for (let c = 0; c < 9; c++) { const i = r * 9 + c; cells[i] = h('div', { class: 'ws-cell', on: { pointerdown: (e) => { if (!on || done) return; e.preventDefault(); document.activeElement?.blur?.(); if (e.target.hasPointerCapture?.(e.pointerId)) e.target.releasePointerCapture(e.pointerId); const w = e.button === 2 ? 2 : 1, was = Number(cells[i].dataset.v); press = was === w ? 0 : w; set(i, press); }, pointerenter: () => { if (press !== null) set(i, press); } } }); paintCell(i, p.grid[i]); grid.append(cells[i]); } }
      if (done) jots.forEach((el) => { el.disabled = true; });
      b.append(grid, h('div', { class: 'ws-row' }, on && !done ? btn('Clack it!', () => act('clack').then(answer(out)), 'primary') : null), out);
    }, { wide: true, watch: (p) => [clackerOn(p), p.done.front], live: (p) => { if (press === null) p.grid.forEach((v, i) => { if (cells[i] && Number(cells[i].dataset.v) !== v) paintCell(i, v); }); p.jots.forEach((v, k) => { if (jots[k] && document.activeElement !== jots[k] && jots[k].value !== v) jots[k].value = v; }); }, onClose: () => window.removeEventListener('pointerup', stop) });
  }
  function openBook() {
    play('page', null, { volume: 0.4 });
    let body = null;
    const pages = () => { const p = P(), read = Object.keys(p.read), seen = [...p.seen].sort((a, b) => a - b); return [...D.BOOK, { title: 'What we\'ve read', text: read.length ? read.map((k) => `${D.NOTES[k].title} (${D.NOTES[k].where})\n${D.noteText(k, p.game)}`).join('\n\n· · ·\n\n') : 'Nothing yet. Whatever anyone reads out there is copied here for everybody.' }, ...(collarOpen(p) ? [{ title: `Past entries (${seen.length} of 8)`, text: seen.length ? seen.map(pastText).join('\n\n') : 'Nothing yet. Look at the eight pictures up in the collar, and each one is copied here for everybody.' }] : [])]; };
    const redo = () => { const all = pages(); bookPage = Math.max(0, Math.min(all.length - 1, bookPage)); body.replaceChildren(h('div', { class: 'ws-tabs' }, ...all.map((x, i) => btn(x.title, () => { bookPage = i; redo(); }, i === bookPage ? 'on' : ''))), h('div', { class: 'paper', style: 'margin-top:8px', textContent: all[bookPage].text })); };
    open('Bev\'s pattern book', (b) => { body = h('div'); b.append(body); redo(); }, { wide: true, watch: (p) => [p.read, p.seen, p.done.front], onKey: (e) => { if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') { bookPage += e.code === 'ArrowRight' ? 1 : -1; redo(); return true; } return false; } });
  }
  function openHints() {
    let text = 'Bev: "Hello? Hold it up to your ear, dear, not your mouth." She\'ll tell you a little, then a lot, then the answer. Ask three times.';
    const said = ctx.draft('hints', { text: '' }, () => { text = said.v.text; const el = document.querySelector('#panel-body .screen-text'); if (el) el.textContent = text; });
    if (said.v.text) text = said.v.text;
    open('The tin-can telephone', (b) => {
      const p = P(), ids = availableHints(p), out = h('div', { class: 'screen-text', textContent: text }), name = (id) => D.HINTS.find((x) => x.id === id).name, show = (id, n) => { text = `${name(id)} · ${n}/3\n${D.hintText(P(), id, n)}`; const el = document.querySelector('#panel-body .screen-text') ?? out; el.textContent = text; };
      b.append(out, h('div', { class: 'list' }, ...ids.map((id) => { const used = p.hints[id] ?? 0; return h('button', { type: 'button', on: { click: () => { if (used >= 3) return show(id, 3); act('hint', { puzzle: id }).then((r) => { if (r?.ok) { play('can', null, { volume: 0.4 }); said.set({ text: `${name(id)} · ${r.level}/3\n${D.hintText(P(), id, r.level)}` }); } else react('hint', {}, r, null); }); } } }, name(id), h('small', { textContent: used ? `${used} of 3 asked${used < 3 ? ' · press for the next' : ''}` : 'Not asked yet' })); })));
      if (ids.some((id) => p.hints[id])) b.append(h('div', { class: 'ws-tabs', style: 'margin-top:10px' }, ...ids.flatMap((id) => Array.from({ length: p.hints[id] ?? 0 }, (_, i) => btn(`${name(id)} ${i + 1}`, () => show(id, i + 1))))));
    }, { wide: true, watch: (p) => [p.hints, availableHints(p)] });
  }

  draw(createPuzzle(), true);

  // ---------- HUD ----------
  function status(s) {
    const p = s.puzzle;
    if (!s.startedAt) return `Waiting for the team: ${s.players?.length ?? 1} of at least 3`;
    if (p.won) return 'WORST IN SHOW!';
    if (p.show) { const c = p.game.calls[p.show.call], n = `Call ${p.show.call + 1} of ${D.CALLS}`; return hostNow() < p.show.from ? `${n} · onto the lit mark` : `${n} · ${D.JUDGES[c.j].name}: "${D.callText(c)}" · ${Object.keys(p.show.posed).length} of ${s.players.length} posing`; }
    const st = stageOf(p), late = minutes() >= D.CLOCK.minutes, ok = (k) => (p.done[k] ? '✓' : '–');
    const line = st === 'cloakroom' ? 'Three odd mittens open the zipper' : st === 'jobs' ? D.JOBS.map(([k, n]) => `${n} ${ok(k)}`).join('  ') : st === 'front' ? 'Knit the front on the Clacker' : st === 'taste' ? 'What can\'t the judges resist? Dress the sweater' : 'Everybody to the top of the runway, then the curtain cord';
    return `${clock()} PM · ${late ? 'the judges are waiting in the snow' : 'judging at 9'} · ${line}`;
  }
  function placeName() {
    const { x, z } = eye();
    if (z > 12.2) return 'The cloakroom (the hem)'; if (z < -12.4 && Math.abs(x) < 7) return 'The collar'; if (x < -33.2) return 'The left cuff'; if (x > 33.2) return 'The right cuff'; if (x < -13.2) return 'The left sleeve'; if (x > 13.2) return 'The right sleeve'; return 'The hall';
  }
  const carrying = (g) => (g.bulb ? 'a new bulb' : `the present in ${D.WRAPS[g.parcel]}`);

  return {
    root,
    background: NIGHT,
    fog: new THREE.Fog(NIGHT, 45, 130),
    bounds,
    interactables,
    named: { noodle: m.noodle, chester: m.chester },
    lobbyView: { position: [-6.4, 2.6, 7.6], lookAt: [6.2, 1.7, 3.4] },
    intro: INTRO,
    help: 'WASD move · Shift sprint · Space jump · C crouch · E use · Q other / put down · 1–8 pose · B pattern book · H hints · Enter chat · Esc menu',
    apply, prompt, interact, release() {},
    event(msg) { react(msg.action, msg.payload ?? {}, msg.result, msg.from ?? msg.id ?? msg.by ?? ''); },
    update,
    key(e) {
      const p = P();
      if (!p) return false;
      if (e.code === 'KeyH') { openHints(); return true; }
      if (e.code === 'KeyB') { openBook(); return true; }
      if (e.code === 'KeyQ') {
        const u = targetNow()?.userData;
        if (u?.id === 'parcel' && !p.done.swap && !hand(p)) { act('shake', { parcel: u.parcel }); return true; }
        if (hand(p)) { act('put-back'); return true; }
        if (u?.id === 'stocking' && !p.done.swap && p.stockings[u.stocking] !== null) { act('shake', { parcel: p.stockings[u.stocking] }); return true; }
        if (u?.id === 'zip' && !p.done.mittens) { act('zip', { wheel: u.wheel, dir: -1 }); return true; }
        if (u?.id === 'bulb' && !p.done.bulbs) { act('clip', { bulb: u.bulb, clip: 1 }); return true; }
      }
      return false;
    },
    hud(s) {
      const got = hand(s.puzzle), carry = got ? `Carrying ${carrying(got)} · <kbd>Q</kbd> put it back · ` : '', pose = s.puzzle.show ? '<kbd>1</kbd>–<kbd>8</kbd> strike a pose · ' : '';
      return { status: status(s), holding: `${pose}${carry}${placeName()} · <kbd>B</kbd> pattern book · <kbd>H</kbd> hints` };
    },
    heldBy: (s, id, inView) => { const g = s.puzzle.hands[id]; return !g || inView ? null : g.bulb ? m.heldBulb : m.parcels[g.parcel]; }, // (yours is m.held)
    playerTag: (pl) => { const g = state?.puzzle?.hands[pl.id]; return g ? ` · ${carrying(g)}` : ''; },
    ending(s) {
      const p = s.puzzle, secs = Math.round((s.escapedAt - s.startedAt) / 1000), early = Math.floor(D.CLOCK.minutes - secs / 60), slips = Object.entries(p.slips), k = p.hintCount;
      return {
        title: 'Worst in Show!',
        lines: [
          early > 0 ? `Three tens, with ${early} minute${early > 1 ? 's' : ''} to go before nine. Chester Fink stood on a chair and cheered.` : 'Three tens, from three judges wrapped in blankets. What was left of the hall went wild.',
          { text: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, stat: true },
          slips.length ? `Along the way: ${slips.map(([a, c]) => `${a}${c > 1 ? ` (x${c})` : ''}`).join(', ')}.` : 'Not one tangle, wrong stocking or stray pose. Suspiciously neat, for an ugly sweater.',
          k ? `Bev was called ${k} time${k > 1 ? 's' : ''}` : 'Nobody called Bev once. She called you, twice, to make sure the string wasn\'t broken.',
          p.pats ? `Noodle was petted ${p.pats} time${p.pats > 1 ? 's' : ''}, and is a little shorter now.` : 'Nobody petted Noodle. He\'s knitted. He can wait.',
          names() ? `Team Pomfret: ${names()}` : '',
        ].filter(Boolean),
        delay: 17000,
      };
    },
    dispose() { for (const l of Object.values(loops)) l?.stop?.(); root.traverse((o) => { o.geometry?.dispose(); }); },
  };
  // What's under the crosshair right now, for the keys that act on it (Q)
  function targetNow() {
    const ray = targetNow.ray ??= new THREE.Raycaster(); ray.setFromCamera(targetNow.mid ??= new THREE.Vector2(0, 0), ctx.camera); ray.far = 2.5;
    const seen = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
    for (const { object } of ray.intersectObject(root, true)) { if (!seen(object)) continue; let o = object; while (o && !interactables.includes(o)) o = o.parent; if (!o && object.material?.visible === false && !object.userData.blocksAim) continue; return o ?? null; }
    return null;
  }
}
