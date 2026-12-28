// Slug Crossing, the players' side: draws the forest from the room state and turns aiming and E into
// actions for the host (rules.js). Opens the close-ups: the trail strips, the mud log, the tree cores,
// a rope loop up close, the things to read, the field book (B) and Juniper's radio (H).
import * as THREE from 'three';
import { audio } from '../../audio.js';
import { softSolids, movingSolids } from '../../drop.js';
import { carryLight } from '../kit.js';
import { inFront } from '../../held-view.js';
import { buildWorld } from './world.js';
import { registerSounds } from './sounds.js';
import * as D from './data.js';
import * as X from './textures.js';
import { availableHints, bridgeOpen, createPuzzle, doorOpen, jobsDone, planksLeft, slugBusy, stageOf, stairsOpen } from './rules.js';
import { INTRO } from './intro.js';

const REASONS = {
  'too-far': 'Get a little closer.', 'already-done': 'That one\'s already done.', bad: 'That won\'t work.', finished: 'The trail is open. Enjoy it!', 'not-yet': 'Not yet. One thing at a time.',
  'hands-full': 'Your hands are full. Q puts that back.', 'someone-else': 'Somebody\'s got that one.', 'empty-handed': 'You aren\'t carrying anything.',
  'strips-wrong': 'Somebody\'s knees would be in for a surprise. At least one strip is on the wrong trail.', 'log-wrong': 'That can\'t be the order: somewhere a later foot is under an earlier one.', 'years-wrong': 'Look again: at least one of those cores doesn\'t match its neighbor.',
  'need-sign': 'You need one of the name signs first. They\'re on the rack.', 'need-plank': 'Fetch a plank from the piles first.', 'no-planks': 'That pile is empty.', taken: 'This lane is finished.', 'too-long': 'Too long: it would stick out past the island.', 'no-post': 'There\'s no post for the far end to rest on. Try another length.', hinge: 'The other lane has a joint on that post already. Two joints side by side make a hinge.',
  'no-plank-there': 'Nothing to lift here.', 'stood-on': 'Somebody\'s standing on that one.', 'real-knot': 'The rope creaks and holds: at least one of those three is an honest knot.', 'no-ribbons': 'All three ribbons are tied on. Take one off another loop first.', 'three-ribbons': 'Three ribbons first, then pull.',
  walking: 'Shh. Gerald is on his way.', 'no-mushrooms': 'Four mushrooms is all he eats. Take one back first.', 'four-mushrooms': 'Gerald likes four mushrooms for breakfast. Not three.', 'marks-wrong': 'The gate stays shut. Not those marks, or not in that order.', 'no-hint': 'Juniper has nothing more to say about that one.', 'unknown-action': '', 'unknown-player': '',
};
const SLUG_SAYS = { gravel: 'Gerald touches the gravel, pulls in his eye stalks, and goes all the way home. Try another breakfast.', lost: 'Gerald falls asleep, happy, in the wrong place. After a while he wanders back to the gap.', hungry: 'Gerald is still hungry, and goes home.' };
const CORE_NAME = ['Core 1', 'Core 2', 'Core 3'];

export function createMap(ctx) {
  registerSounds(audio);
  const { root, interactables, m, bounds, MIST, MIST_END } = buildWorld(); inFront(m.held);

  // ---------- State ----------
  let state = null, last = null, refresh = null, toldStart = false, toldLate = false, t = 0, lastTick = 0, wonAt = null, bookPage = 0, eaten = 0;
  const shown = {}, loops = {};
  const P = () => state?.puzzle;
  const me = () => ctx.selfId();
  const hostNow = () => ctx.hostNow?.() ?? Date.now();
  const eye = () => ctx.camera.position;
  const play = (name, where, opts = {}) => audio.play(name, { position: where ? (Array.isArray(where) ? where : where.getWorldPosition(new THREE.Vector3()).toArray()) : undefined, ...opts });
  const nameOf = (id) => state?.players?.find((pl) => pl.id === id)?.name ?? 'Somebody';
  const names = () => (state?.players ?? []).map((pl) => pl.name).join(', ');
  const hand = (p = P()) => p?.hands[me()] ?? null;
  const minutes = (now = hostNow()) => (state?.startedAt ? Math.max(0, ((state.escapedAt ?? now) - state.startedAt) / 60000) : 0);
  const clock = () => { const n = Math.floor(D.CLOCK.start + minutes()); return `${((Math.floor(n / 60) + 11) % 12) + 1}:${String(n % 60).padStart(2, '0')}`; };
  const once = (key, value, fn) => { const k = JSON.stringify(value); if (shown[key] !== k) { shown[key] = k; fn(); } };
  const say = (text, ms = 6000) => ctx.toast(text, ms);
  document.fonts?.ready.then(() => { for (const k of Object.keys(shown)) delete shown[k]; if (P()) draw(P(), true); }).catch(() => {});
  const solidChanged = () => ctx.emit?.('colliders-changed');
  const setSolid = (o, on) => { if (o.userData.collider === on && o.visible === on) return; if (on && state) { o.visible = true; softSolids([o], solidChanged); } else { o.userData.collider = on; o.visible = on; } solidChanged(); };

  // ---------- Drawing the state ----------
  function apply(next) {
    state = next;
    const p = next.puzzle, q = last;
    last = JSON.parse(JSON.stringify(p));
    draw(p, !q);
    if (q) changes(q, p);
    if (next.startedAt && !toldStart) { toldStart = true; if (!p.done.board) setTimeout(() => { play('sc-radio', null, { volume: 0.5 }); say(D.SAY.start, 14000); }, 1200); }
    loops.creek ??= audio.emitter('sc-creek', { position: [D.creekX(0), 0.6, 0], volume: 0.9 });
    loops.woods ??= audio.emitter('sc-woods', { position: [0, 9, 0], volume: 0.5 });
    refresh?.();
  }
  const ends = [m.gate, m.door, m.slugGate, m.topGate];
  ends.forEach((d) => { d.k ??= 0; });
  const paint = (o, data) => o.userData.tex.userData.redraw(data);
  function draw(p, snap) {
    const g = p.game;
    [[m.gate, bridgeOpen(p)], [m.door, doorOpen(p)], [m.slugGate, p.done.slug], [m.topGate, p.done.tops]].forEach(([d, open]) => { d.open = open; setSolid(d.s, !open); if (snap) d.k = open ? 1 : 0; });
    // the trailhead
    once('map', g.letters, () => paint(m.map, { letters: g.letters }));
    m.slots.forEach((o, i) => once(`slot${i}`, [p.board[i], g.strips], () => paint(o, p.board[i] === null ? { k: null } : { k: g.strips[p.board[i]], letter: D.STRIP_LETTERS[p.board[i]] })));
    m.arms.forEach((arms, i) => arms.forEach((o, k) => { once(`arm${i}${k}`, g.posts[i][k].spot, () => o.userData.faces.forEach((f, side) => paint(f, { text: D.SPOT[g.posts[i][k].spot].name.toUpperCase(), left: side === 1 }))); if (snap) o.userData.a = undefined; }));
    // the mud, the rings
    once('mud', g.mud, () => paint(m.mud, { mud: g.mud }));
    once('log', p.log, () => paint(m.logPage, { log: p.log }));
    once('rings', [g.rings, g.cores], () => { paint(m.logEnd, { rings: g.rings }); m.cores.forEach((o, i) => paint(o, { list: ringsOf(g, ...g.cores[i]) })); });
    // the fern glen
    const taken = new Set([...p.beds.filter((k) => k !== null), ...Object.values(p.hands).filter((h) => h.sign !== undefined).map((h) => h.sign)]);
    once('beds', g.beds, () => g.beds.forEach((k, i) => { const [x, , z] = D.bedAt(i), o = m.plants[D.PLANTS[k].id]; o.position.set(x, D.groundAt(x, z) + 0.08, z); o.rotation.y = i * 1.3; }));
    m.stakes.forEach((o, i) => { o.userData.board.visible = p.beds[i] !== null; if (p.beds[i] !== null) once(`bed${i}`, p.beds[i], () => paint(o.userData.face, { text: D.NAMES[p.beds[i]] })); });
    m.signs.forEach((o, k) => { o.visible = !taken.has(k); });
    // the boardwalk
    once('joists', g.joists, () => m.joists.forEach((o, i) => { o.visible = g.joists.includes(i); }));
    for (let k = 0; k < 2; k++) once(`lane${k}`, p.lanes[k], () => layLane(k, p.lanes[k]));
    for (const s of D.PLANK_SIZES) m.piles[s].list.forEach((o, i) => { o.visible = i < planksLeft(p, s); });
    // the ropes, and the stairs they hold up
    once('loops', g.loops, () => m.loops.forEach((o, i) => {
      const l = g.loops[i], pts = D.ropePoints(D.LOOPS[l.k], l).map((q) => new THREE.Vector3(...q)), geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 260, 0.034, 9, true);
      if (o.userData.tube) { o.userData.tube.geometry.dispose(); o.userData.tube.geometry = geo; } else { const tube = new THREE.Mesh(geo, ropeMat); tube.castShadow = tube.receiveShadow = true; tube.raycast = () => {}; o.add(tube); o.userData.tube = tube; }
      const top = pts.reduce((a, b) => (b.y > a.y ? b : a)), u = o.userData; u.low = top.y; u.at = top.x; u.line.position.set(top.x, 0, top.z); u.turn.position.x = top.x; u.ribbon.position.set(top.x, top.y + 0.13, 0.03); /* (each hangs by its highest strand, from a turn round the beam) */
    }));
    m.loops.forEach((o, i) => { const gone = p.pulled.includes(i); o.userData.gone = gone; o.userData.ribbon.visible = p.marked.includes(i); if (snap) o.userData.k = gone ? 1 : 0; });
    m.down = p.done.ropes; if (snap || m.drop === undefined) m.drop = p.done.ropes ? 1 : 0;
    for (const h of m.hoist) for (const c of [h.c, ...h.rails]) setSolid(c, p.done.ropes);
    // Gerald's breakfast
    once('gravel', g.gravel, () => m.gravels.forEach((o, i) => { o.visible = g.gravel.some((q) => q[0] === D.GRAVELS[i][0] && q[1] === D.GRAVELS[i][1]); }));
    for (const o of m.saucers) for (const c of o.children) if (c.userData.id === 'saucer') c.visible = !p.done.slug; // (he's asleep on one of them)
    // the canopy
    D.TOPS.forEach((o, i) => once(`top${i}`, g.tops[i], () => paint(m.tops[o.id], { id: g.tops[i] })));
    m.wheels.forEach((o, i) => once(`wheel${i}`, [p.wheels[i], p.done.tops], () => paint(o.userData.face, { id: D.MARKS[p.wheels[i]], done: p.done.tops })));
    m.tags.forEach((o) => { o.g.visible = p.done[o.k]; });
    if (snap && p.won && wonAt === null) wonAt = performance.now() - 60000;
  }
  const ropeMat = new THREE.MeshStandardMaterial({ roughness: 0.95, map: (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const q = c.getContext('2d'); q.fillStyle = '#e2c98f'; q.fillRect(0, 0, 64, 64); q.strokeStyle = '#a37f45'; q.lineWidth = 7; for (let i = -4; i < 6; i++) { const x = (i * 64) / 3; q.beginPath(); q.moveTo(x - 16, -16); q.lineTo(x + 80, 80); q.stroke(); } const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(46, 2); return x; })() });
  const ringsOf = (g, a, b) => g.rings.slice(a - D.YEARS.from, b - D.YEARS.from + 1);
  // planks you can walk on, and the end of the lane, which you can't walk past
  function layLane(k, lane) {
    const { x, z, len, lane: w, y } = D.WALK, zc = z + (k - 0.5) * w, end = D.laneLength(lane); let from = 0;
    m.lanes[k].forEach((g, s) => {
      const size = lane[s]; for (const c of [...g.children]) g.remove(c); g.visible = Boolean(size); if (!size) return;
      g.position.set(x + from + size / 2, y, zc); from += size;
      const o = new THREE.Mesh(m.plankGeo[size], m.PLANK); o.position.y = -0.03; o.castShadow = o.receiveShadow = true; o.userData.shared = true; g.add(o);
      const n = new THREE.Mesh(numGeo, m.numbers[size]); n.position.set(-size / 2 + 0.3, 0.004, 0); n.rotation.set(-Math.PI / 2, 0, -Math.PI / 2, 'YXZ'); n.receiveShadow = true; g.add(n);
      const c = new THREE.Mesh(new THREE.BoxGeometry(size, 0.3, w), hidden); c.position.y = -0.15; c.userData.collider = true; g.add(c);
      Object.assign(g.userData, { id: 'lane', lane: k }); if (!interactables.includes(g)) interactables.push(g);
    });
    const b = m.blocks[k], left = len - end; b.visible = left > 0; b.userData.collider = left > 0; if (left > 0) { b.scale.x = left / len; b.position.x = x + end + left / 2; }
    m.ends[k].visible = left > 0; m.ends[k].position.set(x + end + 0.2, y - 0.115, zc);
    solidChanged();
  }
  const numGeo = new THREE.PlaneGeometry(0.24, 0.24), hidden = new THREE.MeshBasicMaterial({ visible: false });

  // Things that just happened, told once to everybody (from the state, so nobody misses them)
  function changes(q, p) {
    const now = (k) => p.done[k] && !q.done[k];
    let wait = 0; const tell = (text, ms, sound = 'sc-radio') => { const at = wait; wait += ms - 1200; setTimeout(() => { if (!P() || P().won) return; if (sound) play(sound, null, { volume: 0.4 }); say(text, ms); }, at); };
    if (['board', 'posts', 'tracks', 'rings', 'plants', 'planks', 'ropes', 'slug', 'tops'].some(now)) play('sc-good', null, { volume: 0.6 });
    if (now('board')) tell(D.SAY.boardDone, 6000); if (now('posts')) tell(D.SAY.postsDone, 6000);
    if (bridgeOpen(p) && !bridgeOpen(q)) { play('sc-chain', [-0.6, 3, 6], { volume: 1 }); tell(D.SAY.bridge, 9000, null); }
    for (const [k] of D.JOBS) if (now(k)) { play('sc-tag', D.DOOR, { volume: 0.7 }); tell(D.SAY[k], 7000); }
    if (doorOpen(p) && !doorOpen(q)) { play('sc-door', D.DOOR, { volume: 1 }); tell(D.SAY.hollow, 8000, null); }
    if (now('ropes')) { play('sc-stairs', [D.TILLY[0], D.TERRACE + 1, D.TILLY[1]], { volume: 1 }); tell(D.SAY.ropes, 7000, null); }
    if (now('slug')) { play('sc-chain', [32.7, 5.5, -27.6], { volume: 0.7 }); tell(D.SAY.slug, 7000, null); }
    if (stairsOpen(p) && !stairsOpen(q)) tell(D.SAY.stairs, 8000, null);
    if (now('tops')) { play('sc-door', D.TOP_LOCK, { volume: 0.7 }); tell(D.SAY.gate, 6000, null); }
    if (p.slug && !q.slug) { eaten = 0; play('sc-bell', m.bell, { volume: 1 }); m.bell.userData.until = t + 1.6; say('Ding ding! Two eye stalks go up. Gerald is on his way.', 4000); }
    if (q.slug && !p.slug && !p.done.slug) { play('sc-slug', m.gerald, { volume: 0.8 }); say(SLUG_SAYS[q.slug.why] ?? SLUG_SAYS.hungry, 7000); }
    if ((p.slips['honest knots pulled'] ?? 0) > (q.slips['honest knots pulled'] ?? 0)) { play('sc-wood', D.ropeAt(2), { volume: 1 }); play('sc-rope', D.ropeAt(2), { volume: 0.8 }); say(REASONS['real-knot'], 7000); }
    if (p.won && !q.won) { wonAt = performance.now(); ctx.closePanel?.(); }
  }

  // ---------- Every frame ----------
  const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
  const ease = (k) => k * k * (3 - 2 * k);
  const fwd = new THREE.Vector3(), rt = new THREE.Vector3(), up = new THREE.Vector3(), sunFrom = new THREE.Vector3(5.5, 9, 3.5).setLength(48);
  const motes = m.motes.geometry.attributes.position, home = motes.array.slice(), gerald = { x: D.GERALD[0], z: D.GERALD[1], turn: 0 };
  function update(dt, s) {
    t = ctx.time?.(dt) ?? t + dt;
    const cam = eye(); for (const q of m.patches) { const d = Math.hypot(q.x - cam.x, q.z - cam.z); q.o.visible = d >= q.from && d < q.reach; }
    const p = s?.puzzle;
    if (!p) return;
    const now = hostNow();
    // the sun keeps its shadows where I am; moving in steps, so their edges hold still
    carryLight(m.sun, cam.x, Math.round(D.groundAt(cam.x, cam.z)) + (cam.y > 9 ? 4 : 0), cam.z, sunFrom);
    m.flow.offset.y = (t * 0.32) % 1; m.pond.offset.set(Math.sin(t * 0.1) * 0.02, (t * 0.004) % 1);
    // gates and doors
    for (const d of ends) if (d.k !== (d.open ? 1 : 0)) d.k = d.open ? Math.min(1, d.k + dt / 1.6) : Math.max(0, d.k - dt / 1.6);
    m.gate.g.position.y = D.BRIDGE.y - ease(m.gate.k) * 1.5; m.gate.g.visible = m.gate.k < 0.98;
    for (const { p: leaf, s: side } of m.door.leaves) leaf.rotation.y = -side * ease(m.door.k) * 1.55;
    m.slugGate.g.rotation.x = -ease(m.slugGate.k) * 1.45; m.topGate.g.rotation.y = -ease(m.topGate.k) * 1.5;
    // the signposts' arms click round the short way
    m.arms.forEach((arms, i) => arms.forEach((o, k) => { const want = Math.PI / 2 - p.posts[i][k] * Math.PI / 4; o.userData.a ??= want; let d = (want - o.userData.a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; movingSolids(o.userData.stops, o.userData.set && Math.abs(d) < 0.02, solidChanged); o.userData.set = true; o.userData.a += d * (1 - Math.exp(-10 * dt)); o.rotation.y = o.userData.a; }));
    // ropes: a tangle shakes itself out into a straight line
    m.loops.forEach((o) => { const u = o.userData; u.k = damp(u.k ?? 0, u.gone ? 1 : 0, 3.2, dt); if (!u.tube) return; const k = u.k; u.tube.visible = k < 0.94; u.tube.scale.set(1 - k * 0.97, 1 + k * 0.35, 1 - k * 0.6); u.tube.position.x = u.at * k; const low = u.low - 0.9 * k; u.line.scale.y = (1.15 - low) / 0.8; u.line.position.y = (1.15 + low) / 2; });
    if (m.drop !== (m.down ? 1 : 0)) m.drop = m.down ? Math.min(1, m.drop + dt / 2.1) : 0;
    const lift = (1 - ease(m.drop)) * 2.7; m.hoist.forEach((h) => { h.g.position.y = h.y + lift; }); m.hoistLines.forEach((l) => { l.visible = m.drop < 1; l.position.y = D.TERRACE + 8.9 + lift * 0.5; });
    walkGerald(p, now, dt);
    // everybody nudges the host while Gerald is out
    const mine = Math.max(0, (s.players ?? []).findIndex((pl) => pl.id === me()));
    if (p.slug && !slugBusy(p, now) && performance.now() - lastTick > 420 + mine * 40) { lastTick = performance.now(); ctx.request('tick', {}); }
    if (s.startedAt && !p.won && !toldLate && minutes(now) > D.CLOCK.minutes) { toldLate = true; if (minutes(now) < D.CLOCK.minutes + 1) { play('sc-horn', null, { volume: 0.5 }); say(D.SAY.late, 9000); } }
    // small life: light, dust, the beaver, the bell
    m.shafts.forEach(({ o, a }, i) => { o.rotation.y = Math.atan2(cam.x - o.position.x, cam.z - o.position.z); o.rotation.z = -0.32; const d = Math.hypot(cam.x - o.position.x, cam.z - o.position.z); o.material.opacity = a * (0.75 + 0.25 * Math.sin(t * 0.35 + i)) * Math.min(1, Math.max(0, (d - 3) / 6)); o.visible = o.material.opacity > 0.004 && cam.y < 10; });
    const wrap = (v, half) => ((v + half) % (half * 2) + half * 2) % (half * 2) - half; for (let i = 0; i < motes.count; i++) { const j = i * 3; motes.array[j] = wrap(home[j] - cam.x + Math.sin(t * 0.3 + i) * 0.6, 14); motes.array[j + 1] = wrap(home[j + 1] - cam.y - t * 0.05, 5); motes.array[j + 2] = wrap(home[j + 2] - cam.z + Math.cos(t * 0.23 + i) * 0.6, 14); if (motes.array[j] ** 2 + motes.array[j + 1] ** 2 + motes.array[j + 2] ** 2 < 2.2) motes.array[j + 1] = -30; } motes.needsUpdate = true; m.motes.position.copy(cam);
    m.beaverHead.rotation.y = Math.sin(t * 0.6) * 0.5; m.beaverHead.rotation.x = Math.max(0, Math.sin(t * 9)) * 0.06 * (Math.sin(t * 0.4) > 0 ? 1 : 0);
    m.bell.rotation.x = (m.bell.userData.until ?? 0) > t ? Math.sin(t * 17) * 0.4 * (m.bell.userData.until - t) : 0;
    // what I'm carrying
    const h = hand(p); m.held.visible = Boolean(h) && !ctx.thirdPerson?.(); if (m.held.visible) { m.heldSign.visible = h.sign !== undefined; m.heldPlank.visible = Boolean(h.plank); if (h.sign !== undefined) once('held', h.sign, () => paint(m.heldSign, { text: D.NAMES[h.sign] })); const c = ctx.camera; c.getWorldDirection(fwd); rt.set(1, 0, 0).applyQuaternion(c.quaternion); up.set(0, 1, 0).applyQuaternion(c.quaternion); m.held.position.copy(c.position).addScaledVector(fwd, 0.55).addScaledVector(rt, 0.26).addScaledVector(up, -0.2); m.held.quaternion.copy(c.quaternion); if (h.plank) m.heldPlank.scale.z = 0.5 + h.plank * 0.16; }
    if (p.won) finale(dt);
  }
  // Where Gerald is right now: along his path while he walks, else in the gap or outside the Inn
  function walkGerald(p, now, dt) {
    const g = m.gerald, sl = p.slug; let at = p.done.slug ? D.SAUCERS[D.LAST_SAUCER] : D.GERALD, awake = false, turn = p.done.slug ? Math.atan2(D.HOTEL[0] - D.SAUCERS[9][0], D.HOTEL[1] - D.SAUCERS[9][1]) : 0, ate = 0;
    if (sl) {
      let d = Math.max(0, (now - sl.at - 500) / 1000 * D.SLUG_SPEED); awake = true; at = sl.path[sl.path.length - 1]; turn = gerald.turn; ate = sl.eaten.length;
      for (let i = 0; i + 1 < sl.path.length; i++) { const a = sl.path[i], b = sl.path[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < len) { const k = d / len; at = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; turn = Math.atan2(b[0] - a[0], b[1] - a[1]); ate = i; break; } d -= len; }
      gerald.x = at[0]; gerald.z = at[1]; if (ate > eaten) { eaten = ate; play('sc-munch', [at[0], D.TERRACE, at[1]], { volume: 0.9 }); }
    } else { const dx = at[0] - gerald.x, dz = at[1] - gerald.z, d = Math.hypot(dx, dz); if (d > 0.03) { const step = Math.min(d, dt * 5); gerald.x += (dx / d) * step; gerald.z += (dz / d) * step; if (d > 0.2) turn = Math.atan2(dx, dz); awake = true; } }
    let d = (turn - gerald.turn) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; gerald.turn += d * (1 - Math.exp(-7 * dt));
    g.position.set(gerald.x, D.TERRACE + 0.01, gerald.z); g.rotation.y = gerald.turn; const wave = awake ? Math.sin(t * 9) * 0.05 : Math.sin(t * 1.3) * 0.015; m.geraldBody.scale.set(1 - wave * 0.5, 1 + (awake ? 0 : wave), 1 + wave);
    const pat = (g.userData.until ?? 0) > t, upK = awake || pat ? 1 : 0; m.stalks.forEach((o, i) => { o.userData.k = damp(o.userData.k ?? 0, upK, 6, dt); o.scale.y = 0.35 + 0.65 * o.userData.k; o.rotation.x = 0.7 * (1 - o.userData.k) + Math.sin(t * 2.2 + i) * 0.08; });
    m.zz.visible = !awake && !pat; if (m.zz.visible) { const k = (t * 0.35) % 1; m.zz.position.set(gerald.x + Math.sin(gerald.turn) * 0.5, D.TERRACE + 0.45 + k * 0.5, gerald.z + Math.cos(gerald.turn) * 0.5); m.zz.material.opacity = Math.sin(k * Math.PI) * 0.9; m.zz.quaternion.copy(ctx.camera.quaternion); }
    m.shrooms.forEach((o, i) => { const k = sl ? sl.eaten.indexOf(i) : -1; o.visible = p.done.slug ? false : p.plates.includes(i) && !(k >= 0 && k < ate); });
  }

  // ---------- The bus is here ----------
  const beats = new Set();
  function finale(dt) {
    if (wonAt === null) return;
    const el = (performance.now() - wonAt) / 1000, at = (k, sec, fn) => { if (el >= sec && !beats.has(k)) { beats.add(k); fn(); } };
    m.unroll = Math.min(1, (m.unroll ?? 0) + dt / 1.8);
    at('open', 0.2, () => { play('sc-rope', D.BANNER_ROPE, { volume: 1 }); if (el < 30) say(D.SAY.won, 9000); });
    at('tune', 1.6, () => { if (el < 30) play('sc-finale', null, { volume: 0.8 }); });
    at('horn', 2.6, () => { if (el < 30) play('sc-horn', [-14, 3, 10], { volume: 1 }); });
    at('end', 10, () => { if (el < 30) say(D.SAY.end, 11000); });
    m.kids.forEach((g, i) => { const k = Math.min(1, Math.max(0, (el - 2.4 - (i % 7) * 0.3) / 2.6)); g.visible = k > 0; if (!g.visible) return; const u = g.userData; u.home ??= g.position.clone(); const x = u.home.x - (1 - ease(k)) * 9, z = u.home.z + (1 - ease(k)) * 5; g.position.set(x, D.groundAt(x, z) + Math.abs(Math.sin(t * (4 + (i % 3)) + i)) * (k < 1 ? 0.12 : 0.09), z); u.arm.rotation.z = Math.sin(t * 7 + i) * 0.5 + 0.3; });
  }
  function roll() { const k = ease(m.unroll ?? 0); m.banner.g.children.forEach((o) => { if (o === m.banner.roll) return; o.scale.y = Math.max(0.01, k); o.position.y = -0.815 * k; o.visible = k > 0.02; }); m.banner.roll.position.y = -0.02 - 1.6 * k; m.banner.roll.scale.set(1 - k * 0.6, 1, 1 - k * 0.6); }

  // ---------- What the crosshair says ----------
  const left = (until) => Math.max(0, Math.ceil(((until ?? 0) - hostNow()) / 1000));
  const wait = (k) => (left(P().jam[k]) ? ` · wait ${left(P().jam[k])} s` : '');
  function prompt(obj) {
    const p = P();
    if (!p) return '';
    const u = obj.userData, got = hand(p), g = p.game, there = bridgeOpen(p);
    switch (u.id) {
      case 'map': return 'E · Look at the map';
      case 'strips': return p.done.board ? 'Four trails, four strips, all true' : 'E · Hang the trail strips';
      case 'book': return 'E · Field book (B)';
      case 'radio': return 'E · Ask Juniper for a hint (H)';
      case 'note': return `E · ${D.NOTES[u.note].title}`;
      case 'arm': { const a = g.posts[u.post][u.arm], n = D.SPOT[a.spot].name; return p.done.posts ? `${n}: that way` : `${n}, pointing ${D.DIRS[p.posts[u.post][u.arm]]} · E turn it right · Q turn it left`; }
      case 'bridge': return bridgeOpen(p) ? '' : `The footbridge is chained: ${[p.done.board ? '' : 'the map board', p.done.posts ? '' : 'the three signposts'].filter(Boolean).join(' and ')} first`;
      case 'mud': return 'E · Look at the tracks from above';
      case 'log': return p.done.tracks ? 'The mud log, all signed' : there ? 'E · Fill in the mud log' : 'The mud log';
      case 'cores': return p.done.rings ? 'Three cores, three years' : 'E · Match the cores to the tree';
      case 'sign': return p.done.plants ? '' : got ? 'Your hands are full (Q puts it back)' : `E · Take the sign "${D.NAMES[u.sign]}"`;
      case 'bed': { const s = p.beds[u.bed], n = s === null ? '' : D.NAMES[s]; return p.done.plants ? `Bed ${u.bed + 1}: ${n}` : got?.sign !== undefined ? `E · Plant "${D.NAMES[got.sign]}" at bed ${u.bed + 1}${n ? `, and take "${n}"` : ''}` : n ? `Bed ${u.bed + 1}: ${n} · E take the sign` : `Bed ${u.bed + 1} has no name yet`; }
      case 'pile': { const n = planksLeft(p, u.size); return p.done.planks ? 'What\'s left of the planks' : got ? 'Your hands are full (Q puts it back)' : n ? `E · Take a ${u.size} m plank (${n} left)` : `No ${u.size} m planks left`; }
      case 'lane': { if (p.done.planks) return ''; const lane = p.lanes[u.lane], end = D.laneLength(lane), side = u.lane ? 'Right' : 'Left'; return got?.plank ? (end < D.WALK.len ? `E · Lay the ${got.plank} m plank · ${side} lane, ${end} m so far` : 'This lane is finished') : got ? '' : `${side} lane: ${end} of ${D.WALK.len} m${lane.length ? ` · Q lift the last plank (${lane[lane.length - 1]} m)` : ' · bring a plank'}`; }
      case 'beaver': return 'E · Say hello';
      case 'door': return doorOpen(p) ? '' : `The way through: ${jobsDone(p)} of 4 brass tags`;
      case 'loop': return p.done.ropes ? 'Honest knots stay' : `E · Loop ${u.loop + 1}, up close · ${p.marked.includes(u.loop) ? 'ribbon on, ' : ''}${p.marked.length} of 3 ribbons tied${wait('ropes')}`;
      case 'saucer': return p.done.slug ? '' : slugBusy(p, hostNow()) ? 'Shh. He\'s eating.' : p.plates.includes(u.saucer) ? `E · Take the mushroom off saucer ${u.saucer + 1}` : `E · Put a mushroom on saucer ${u.saucer + 1} (${4 - p.plates.length} left)`;
      case 'bell': return p.done.slug ? 'The breakfast bell' : slugBusy(p, hostNow()) ? 'He heard you' : p.plates.length < 4 ? `The breakfast bell · ${p.plates.length} of 4 mushrooms out` : 'E · Ring for breakfast';
      case 'gerald': return 'E · Pat Gerald, gently';
      case 'arm-gate': return p.done.slug ? '' : 'Gerald is asleep in the gap. He has right of way.';
      case 'wheel': return p.done.tops ? D.MARK_NAME[D.MARKS[p.wheels[u.wheel]]] : `Wheel ${u.wheel + 1}: ${D.MARK_NAME[D.MARKS[p.wheels[u.wheel]]]} · E next · Q back`;
      case 'latch': return p.done.tops ? '' : `E · Try the gate${wait('tops')}`;
      case 'top-gate': return p.done.tops ? '' : 'Shut. Five wheels beside it.';
      case 'banner': return p.won ? '' : p.done.tops ? 'E · Pull the rope!' : '';
    }
    return '';
  }

  // ---------- Pressing E ----------
  async function act(action, payload) { const res = await ctx.request(action, payload); react(action, payload ?? {}, res, true); return res; }
  function interact(obj) {
    const p = P();
    if (!p) return;
    const u = obj.userData;
    switch (u.id) {
      case 'map': return openMap();
      case 'strips': return p.done.board ? openMap() : openStrips();
      case 'book': return openBook();
      case 'radio': return openHints();
      case 'note': act('read', { note: u.note }); return openNote(u.note);
      case 'arm': return p.done.posts ? null : act('arm', { post: u.post, arm: u.arm, dir: 1 });
      case 'mud': return openMud();
      case 'log': return p.done.tracks ? openMud() : openLog();
      case 'cores': return openCores();
      case 'sign': return p.done.plants ? null : act('take-sign', { sign: u.sign });
      case 'bed': return p.done.plants ? null : hand(p)?.sign !== undefined ? act('plant-sign', { bed: u.bed }) : p.beds[u.bed] !== null ? act('take-sign', { sign: p.beds[u.bed] }) : null;
      case 'pile': return p.done.planks ? null : act('take-plank', { size: u.size });
      case 'lane': return p.done.planks || !hand(p)?.plank ? null : act('lay-plank', { lane: u.lane });
      case 'beaver': return say(['The beaver looks at the boardwalk, then at you. He nods, like a boss.', 'The beaver offers you a stick. It\'s a very good stick.', 'Slap, goes the tail. That means hello. Probably.'][Math.floor(t) % 3], 4500);
      case 'loop': return p.done.ropes ? null : openLoop(u.loop);
      case 'saucer': return p.done.slug ? null : act('plate', { saucer: u.saucer });
      case 'bell': return p.done.slug ? play('sc-bell', m.bell) : act('breakfast');
      case 'gerald': return act('pat');
      case 'wheel': return p.done.tops ? null : act('wheel', { wheel: u.wheel, dir: 1 });
      case 'latch': return p.done.tops ? null : act('try-gate');
      case 'banner': return p.won || !p.done.tops ? null : act('banner');
    }
  }

  // What everybody sees and hears when someone does something
  function react(action, payload, r, mine) {
    if (!r) return;
    if (!r.ok) { if (mine && action !== 'tick') { const text = r.reason === 'jammed' ? `Take a breath first: ${r.left} more second${r.left === 1 ? '' : 's'}.` : r.reason === 'real-knot' ? '' : REASONS[r.reason]; if (text) { play('sc-no', null, { volume: 0.5 }); say(text, r.changed ? 6000 : 3500); } } return; }
    switch (action) {
      case 'arm': play('sc-arm', [D.POSTS[payload.post].at[0], 4, D.POSTS[payload.post].at[2]], { volume: 0.8 }); break;
      case 'take-sign': case 'take-plank': if (mine) play('sc-wood', null, { volume: 0.4 }); break;
      case 'plant-sign': play('sc-wood', D.bedAt(payload.bed), { volume: 0.8 }); if (mine && r.full) say('Seven signs, seven beds, but somebody has the wrong name.', 5000); break;
      case 'lay-plank': case 'lift-plank': play('sc-wood', [D.WALK.x, 2.2, D.WALK.z], { volume: 1 }); break;
      case 'put-back': if (mine) play('sc-wood', null, { volume: 0.3 }); break;
      case 'mark': play('sc-rope', D.ropeAt(payload.loop), { volume: 0.4 }); break;
      case 'pull': play('sc-rope', D.ropeAt(2), { volume: 1 }); break;
      case 'plate': play('sc-plop', [D.SAUCERS[payload.saucer][0], 4.8, D.SAUCERS[payload.saucer][1]], { volume: 0.8 }); break;
      case 'wheel': play('sc-click', D.TOP_LOCK, { volume: 0.7 }); break;
      case 'read': if (r.fresh) { play('sc-page', null, { volume: 0.4 }); if (mine) say('Copied into the field book (B) for everybody.', 3000); } break;
      case 'pat': m.gerald.userData.until = t + 1.6; play('sc-slug', m.gerald, { volume: 0.8 }); if (mine) say(['Gerald is cool and damp, and deeply pleased.', 'You have been slimed, a little. It\'s an honor.', 'One eye stalk looks at you. The other is still asleep.', 'Gerald dreams of mushrooms.'][r.pats % 4], 3500); break;
    }
  }

  // ---------- Panels ----------
  const h = (tag, props = {}, ...kids) => { const el = document.createElement(tag); for (const [k, val] of Object.entries(props)) { if (k === 'on') for (const [ev, fn] of Object.entries(val)) el.addEventListener(ev, fn); else if (k === 'class') el.className = val; else if (k === 'style') el.style.cssText = val; else if (k in el) el[k] = val; else el.setAttribute(k, val); } for (const kid of kids.flat()) if (kid != null) el.append(kid); return el; };
  const btn = (label, onClick, cls = '') => h('button', { type: 'button', class: cls, textContent: label, on: { click: onClick } });
  const note = (text) => h('div', { class: 'screen-text', textContent: text });
  const small = (text) => h('p', { class: 'note', textContent: text });
  // vh: the most of the window's height it may take, so nothing below it is pushed off the panel
  const canvas = (w, ht, draw, vh = 60) => { const c = h('canvas', { width: w, height: ht, style: `max-width:100%;max-height:${vh}vh;width:auto;height:auto;display:block;margin:0 auto` }); draw(c.getContext('2d'), w, ht); return c; };
  // A panel redraws only when the part of the state it shows changes
  function open(title, build, { wide = false, watch = null, onKey = null, shut: close = null } = {}) {
    let seen = null, body = null;
    ctx.openPanel({ title, wide, onKey, onClose: () => { refresh = null; }, build: (b) => { body = b; build(b); } });
    seen = JSON.stringify(watch?.(P()) ?? null);
    refresh = () => { const p = P(); if (close?.(p)) { refresh = null; ctx.closePanel(); return; } if (!watch) return; const k = JSON.stringify(watch(p)); if (k !== seen) { seen = k; body.replaceChildren(); build(body); } };
  }
  const mapPic = (vh) => canvas(1000, 1064, (c, w, ht) => X.drawMap(c, w, ht, { letters: P().game.letters }), vh);
  const openMap = () => open('Fernhollow Grove, west side', (b) => b.append(mapPic(66), small('One line to the next is one meter up or down. Ticks point downhill. Every trail starts at its dot and ends at its arrow.')), { wide: true });
  const openNote = (k) => open(D.NOTES[k].title, (b) => b.append(h('div', { class: 'paper', textContent: D.NOTES[k].text })), { wide: true });
  function openStrips() {
    let paintRows = () => {};
    const hung = ctx.draft('strips', [null, null, null, null], () => paintRows());
    open('Hang the trail strips', (b) => {
      const g = P().game, rows = h('div'), out = small('Five strips, four trails. Up is up, and every strip runs from the dot to the arrow.');
      paintRows = () => { const d = hung.v; rows.replaceChildren(...D.TRAILS.map((tr, i) => h('div', { class: 'sc-trail' }, h('span', {}, h('i', { style: `background:${tr.color}` }), tr.name), h('div', { class: 'sc-pick' }, ...D.STRIP_LETTERS.map((l, s) => btn(l, () => { const was = d.indexOf(s); hung.set({ ...(was >= 0 ? { [was]: null } : {}), [i]: was === i ? null : s }); play('sc-click', null, { volume: 0.3 }); }, d[i] === s ? 'on' : '')))))); };
      paintRows();
      b.append(h('div', { class: 'sc-two' }, mapPic(62), h('div', {}, ...g.strips.map((k, s) => { const c = canvas(640, 118, (q, w, ht) => X.drawStrip(q, w, ht, { k, letter: D.STRIP_LETTERS[s] }), 9.5); c.style.marginBottom = '6px'; return c; }), rows, h('div', { class: 'sc-row' }, btn('Hang them up', () => { const d = hung.v; if (d.includes(null)) { out.textContent = 'Every trail needs a strip.'; return; } act('strips', { set: d }).then((r) => { if (r && !r.ok) out.textContent = r.reason === 'jammed' ? `Take a breath first: ${r.left} s.` : REASONS[r.reason] ?? ''; }); }, 'primary')), out)));
    }, { wide: true, shut: (p) => p.done.board });
  }
  const mudPic = (vh) => canvas(1440, 990, (c, w, ht) => X.drawMud(c, w, ht, { mud: P().game.mud }), vh);
  const openMud = () => open('The mud, from above', (b) => b.append(mudPic(64), small('Where two tracks cross, the later foot is on top.')), { wide: true });
  function openLog() {
    let redo = () => {};
    const log = ctx.draft('log', { order: [] }, () => redo());
    open('The mud log: who came first?', (b) => {
      const list = h('div', { class: 'sc-row' }), pick = h('div', { class: 'sc-row' }), out = small('Click the visitors in the order they came by. Click one in the list to take it out again.');
      redo = () => { const d = log.v.order; list.replaceChildren(...Array.from({ length: 6 }, (_, i) => btn(d[i] ? `${i + 1}. ${D.ANIMAL[d[i]].name}` : `${i + 1}. ...`, () => { if (d[i]) log.set({ order: d.filter((a) => a !== d[i]) }); }, d[i] ? 'on' : ''))); pick.replaceChildren(...D.ANIMALS.filter((a) => !d.includes(a.id)).map((a) => btn(a.name, () => { log.set({ order: [...d, a.id] }); play('sc-click', null, { volume: 0.3 }); }))); };
      redo();
      b.append(h('div', { class: 'sc-two', style: 'grid-template-columns:minmax(0,1.7fr) minmax(0,1fr)' }, mudPic(50), canvas(560, 560, X.drawTrackChart, 50)), list, pick, h('div', { class: 'sc-row' }, btn('Sign the log', () => { const d = log.v.order; if (d.length < 6) { out.textContent = 'All six of them, please.'; return; } act('log', { order: d }).then((r) => { if (r && !r.ok) out.textContent = r.reason === 'jammed' ? `Take a breath first: ${r.left} s.` : REASONS[r.reason] ?? ''; }); }, 'primary')), out);
    }, { wide: true, shut: (p) => p.done.tracks });
  }
  // The cores slide along under the giant's own rings; every column is a year
  function openCores() {
    const done = P().done.rings; let paint = () => {};
    const ends = ctx.draft('cores', [1925, 1965, 1978], () => paint()), years = () => (done ? P().years : ends.v);
    open('Which year is the last ring?', (b) => {
      const g = P().game, W = 1240, yw = W / (D.YEARS.to - D.YEARS.from + 6), x = (y) => (y - D.YEARS.from + 2.5) * yw, len = g.cores.map((c) => c[1] - c[0]), out = small('Every column is a year: tall for a wet one, short and dark for a dry one. The bark is on the right.');
      const pic = canvas(W, 560, () => {}, 44), rows = h('div');
      const redo = () => { const c = pic.getContext('2d'), d = years(); c.fillStyle = '#f6edd6'; c.fillRect(0, 0, W, 560); for (let y = 1880; y <= 1980; y += 10) { c.fillStyle = 'rgba(91,58,34,0.25)'; c.fillRect(x(y), 30, 1, 520); X.fit(c, String(y), x(y) + yw / 2, 16, 90, 20, { color: '#5b3a22' }); } const row = (label, i, a, b2, list) => { const Y = 42 + i * 128; X.fit(c, label, 12, Y + 14, 600, 21, { color: '#5b3a22', align: 'left' }); X.drawRings(c, x(a), Y + 28, yw, 82, list); void b2; }; row('The fallen giant, last ring 1950', 0, ...D.LOG_YEARS, ringsOf(g, ...D.LOG_YEARS)); g.cores.forEach((q, i) => row(`${CORE_NAME[i]}, last ring ${d[i]}`, i + 1, d[i] - len[i], d[i], ringsOf(g, ...q))); };
      const set = (i, v) => ends.set({ [i]: Math.max(D.YEARS.from + len[i], Math.min(D.YEARS.to, v)) }), d = years();
      paint = () => { redo(); years().forEach((y, i) => { const r = rows.children[i]; r.querySelector('input').value = y; r.querySelector('output').textContent = `last ring ${y}`; }); };
      g.cores.forEach((q, i) => rows.append(h('div', { class: 'sc-core' }, h('span', { textContent: CORE_NAME[i] }), btn('◀', () => set(i, years()[i] - 1)), h('input', { type: 'range', min: D.YEARS.from + len[i], max: D.YEARS.to, step: 1, value: d[i], disabled: done, 'aria-label': CORE_NAME[i], on: { input: (e) => set(i, Number(e.target.value)) } }), btn('▶', () => set(i, years()[i] + 1)), h('output', { textContent: `last ring ${d[i]}` }))));
      redo(); b.append(pic, rows); if (done) { b.querySelectorAll('button').forEach((q) => { q.disabled = true; }); return; }
      b.append(h('div', { class: 'sc-row' }, btn('Write down these years', () => act('years', { years: years() }).then((r) => { if (r && !r.ok) out.textContent = r.reason === 'jammed' ? `Take a breath first: ${r.left} s.` : r.reason === 'not-yet' ? 'Not yet.' : REASONS[r.reason] ?? ''; }), 'primary')), out);
    }, { wide: true, shut: (p) => p.done.rings && !done });
  }
  // One loop, flat and large: which strand is on top is easy to see here
  function drawLoop(c, w, ht, l) {
    X.drawPlanks(c, w, ht, { base: '#8a6a4c' }); const pts = D.ropePoints(D.LOOPS[l.k], { ...l, n: 420 }), k = w * 0.92, at = (q) => [w / 2 + q[0] * k, ht / 2 - q[1] * k], n = pts.length; c.lineCap = 'round'; c.lineJoin = 'round';
    const seg = (i, width, color) => { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); for (let j = 0; j <= 3; j++) c.lineTo(...at(pts[(i + j) % n])); c.stroke(); };
    const order = Array.from({ length: n / 3 }, (_, i) => i * 3).sort((a, b) => pts[a][2] - pts[b][2]), levels = 14; for (let q = 0; q < levels; q++) { const part = order.slice((q * order.length) / levels, ((q + 1) * order.length) / levels); for (const i of part) { c.lineCap = 'butt'; seg(i, w * 0.074, 'rgba(38,22,10,0.9)'); } c.lineCap = 'round'; for (const i of part) seg(i, w * 0.056, '#e2c98f'); for (const i of part) { const [a, b] = at(pts[i]), [a2, b2] = at(pts[(i + 3) % n]), g = Math.atan2(b2 - b, a2 - a) + 0.8, r = w * 0.024; c.strokeStyle = '#a98548'; c.lineWidth = w * 0.006; c.beginPath(); c.moveTo(a - Math.cos(g) * r, b - Math.sin(g) * r); c.lineTo(a + Math.cos(g) * r, b + Math.sin(g) * r); c.stroke(); } }
  }
  function openLoop(i) {
    open(`Loop ${i + 1}`, (b) => { const l = P().game.loops[i], on = P().marked.includes(i), n = P().marked.length; b.append(canvas(700, 700, (c, w, ht) => drawLoop(c, w, ht, l), 46), small('Follow it round. Is it honestly knotted, or does it only look that way?'), h('div', { class: 'sc-row' }, btn(on ? 'Take the ribbon off' : 'Tie a ribbon on it', () => act('mark', { loop: i }), n < 3 ? 'primary' : ''), n === 3 ? btn('Pull all three', () => act('pull').then((r) => { if (r?.reason === 'real-knot') ctx.closePanel(); }), 'primary') : null), small(n ? `Ribbons on: ${[...P().marked].sort().map((v) => `loop ${v + 1}`).join(', ')}.` : 'Three ribbons for the three that only look knotted.')); }, { shut: (p) => p.done.ropes, watch: (p) => p.marked });
  }
  function openBook() {
    play('sc-page', null, { volume: 0.4 });
    let body = null;
    const pages = () => { const p = P(), read = Object.keys(p.read); return [...D.BOOK.map((pg) => (pg.title === 'Plant key' ? { ...pg, text: D.keyText(p.game.names) } : pg)), { title: 'What we\'ve read', text: read.length ? read.map((k) => `${D.NOTES[k].title} (${D.NOTES[k].where})\n${D.NOTES[k].text}`).join('\n\n· · ·\n\n') : 'Nothing yet. Whatever anyone reads out there is copied here for everybody.' }]; };
    const redo = () => { const all = pages(); bookPage = Math.max(0, Math.min(all.length - 1, bookPage)); const pg = all[bookPage]; body.replaceChildren(h('div', { class: 'sc-tabs' }, ...all.map((x, i) => btn(x.title, () => { bookPage = i; redo(); }, i === bookPage ? 'on' : ''))), ...(pg.title === 'Tracks' ? [canvas(760, 560, X.drawTrackChart, 44)] : pg.title === 'The places' ? [mapPic(40)] : []), h('div', { class: 'paper', style: 'margin-top:8px', textContent: pg.text })); };
    open('Juniper\'s field book', (b) => { body = h('div'); b.append(body); redo(); }, { wide: true, watch: (p) => p.read, onKey: (e) => { if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') { bookPage += e.code === 'ArrowRight' ? 1 : -1; redo(); return true; } return false; } });
  }
  function openHints() {
    let text = 'Juniper is driving a bus full of second graders, but she always has time for you. She\'ll tell you a little, then a lot, then the answer. Ask three times.';
    const said = ctx.draft('hints', { text: '' }, () => { text = said.v.text; const el = document.querySelector('#panel-body .screen-text'); if (el) el.textContent = text; });
    if (said.v.text) text = said.v.text;
    open('Juniper\'s radio', (b) => {
      const p = P(), ids = availableHints(p), out = note(text), name = (id) => D.HINTS.find((x) => x.id === id).name, show = (id, n) => { text = `${name(id)} · ${n}/3\n${D.hintText(P(), id, n)}`; const el = document.querySelector('#panel-body .screen-text') ?? out; el.textContent = text; };
      b.append(out, h('div', { class: 'list' }, ...ids.map((id) => { const used = p.hints[id] ?? 0; return h('button', { type: 'button', on: { click: () => { if (used >= 3) return show(id, 3); act('hint', { puzzle: id }).then((r) => { if (r?.ok) { play('sc-radio', null, { volume: 0.4 }); said.set({ text: `${name(id)} · ${r.level}/3\n${D.hintText(P(), id, r.level)}` }); } }); } } }, name(id), h('small', { textContent: used ? `${used} of 3 asked${used < 3 ? ' · press for the next' : ''}` : 'Not asked yet' })); })));
      if (ids.some((id) => p.hints[id])) b.append(h('div', { class: 'sc-tabs', style: 'margin-top:10px' }, ...ids.flatMap((id) => Array.from({ length: p.hints[id] ?? 0 }, (_, i) => btn(`${name(id)} ${i + 1}`, () => show(id, i + 1))))));
    }, { wide: true, watch: (p) => [p.hints, availableHints(p)] });
  }

  draw(createPuzzle(), true); roll();

  // ---------- HUD ----------
  function status(s) {
    const p = s.puzzle;
    if (!s.startedAt) return 'Waiting for the crew';
    if (p.won) return 'TRAIL OPEN';
    const left2 = D.CLOCK.minutes - minutes(), st = stageOf(p);
    const line = st === 'trailhead' ? `Open the footbridge: map board ${p.done.board ? '✓' : '–'}, signposts ${p.done.posts ? '✓' : '–'}` : st === 'grove' ? `Brass tags: ${jobsDone(p)} of 4` : st === 'terrace' ? `Up Old Tilly: ropes ${p.done.ropes ? '✓' : '–'}, Gerald ${p.done.slug ? '✓' : '–'}` : st === 'canopy' ? 'Five marks for the last bridge' : 'Pull the banner rope!';
    return `${clock()}${left2 > 0 ? ' · bus at noon' : ' · the bus is here'} · ${line}`;
  }
  function placeName() {
    const { x, y, z } = eye();
    if (y > 11) return 'The canopy walk'; if (Math.abs(x - D.TUNNEL_X) < 1.6 && z < -18 && z > -24.5) return 'Big Tree Tunnel'; if (z < D.BLUFF_Z && x > 5) return x > 23 ? 'Gerald\'s clearing' : 'The rope rack';
    if (x < D.creekX(z) + 1.6) return Math.hypot(x + 36, z - 21) < 9 ? 'The trailhead' : 'The west woods';
    if (x > 29 && z > 4 && z < 19) return 'The marsh'; if (z > 18.6) return 'The fern glen'; if (z < -7) return 'The fallen giant'; return Math.hypot(x - 22, z - 12) < 7 ? 'The mud' : 'The grove';
  }
  const carrying = (g) => (g.sign !== undefined ? `the sign "${D.NAMES[g.sign]}"` : `a ${g.plank} m plank`);

  return {
    root,
    background: MIST,
    fog: new THREE.Fog(MIST, 15, MIST_END),
    bounds,
    interactables,
    groundAt: D.groundAt,
    // Gerald has right of way: you step round him (or hop over)
    movers: () => [-0.42, 0, 0.42].map((k) => ({ x: gerald.x + Math.sin(gerald.turn) * k, z: gerald.z + Math.cos(gerald.turn) * k, r: 0.2, y0: D.TERRACE, y1: D.TERRACE + 0.42 })),
    named: { gerald: m.gerald, beaver: m.beaver },
    lobbyView: { position: [-32.6, 4, 26.6], lookAt: [-41, 3.95, 19.9] },
    intro: INTRO,
    help: 'WASD move · Shift sprint · Space jump · C crouch · E use · Q back / put down · B field book · H hints · Enter chat · Esc menu',
    apply, prompt, interact, release() {},
    event(msg) { react(msg.action, msg.payload ?? {}, msg.result, false); },
    update(dt, s) { update(dt, s); roll(); },
    key(e) {
      const p = P();
      if (!p) return false;
      if (e.code === 'KeyH') { openHints(); return true; }
      if (e.code === 'KeyB') { openBook(); return true; }
      if (e.code === 'KeyQ') {
        if (hand(p)) { act('put-back'); return true; }
        const u = targetNow()?.userData;
        if (u?.id === 'arm' && !p.done.posts) { act('arm', { post: u.post, arm: u.arm, dir: -1 }); return true; }
        if (u?.id === 'wheel' && !p.done.tops) { act('wheel', { wheel: u.wheel, dir: -1 }); return true; }
        if (u?.id === 'lane' && !p.done.planks) { act('lift-plank', { lane: u.lane }); return true; }
      }
      return false;
    },
    hud(s) {
      const got = hand(s.puzzle), carry = got ? `Carrying ${carrying(got)} · <kbd>Q</kbd> put it back · ` : '';
      return { status: status(s), holding: `${carry}${placeName()} · <kbd>B</kbd> field book · <kbd>H</kbd> hints` };
    },
    heldBy: (s, id, inView) => { const g = s.puzzle.hands[id]; return !g || inView ? null : g.sign !== undefined ? m.signs[g.sign] : m.heldPlank; }, // (yours is m.held)
    playerTag: (pl) => { const g = state?.puzzle?.hands[pl.id]; return g ? ` · ${carrying(g)}` : ''; },
    ending(s) {
      const p = s.puzzle, secs = Math.round((s.escapedAt - s.startedAt) / 1000), early = Math.floor(D.CLOCK.minutes - secs / 60), slips = Object.entries(p.slips), k = p.hintCount;
      return {
        title: 'Trail open!',
        lines: [
          early > 0 ? `The banner came down ${early} minute${early > 1 ? 's' : ''} before noon. Forty second graders are now extremely interested in moss.` : 'The bus got here first, but nobody minded: there were sandwiches, and a very interesting stick.',
          { text: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, stat: true },
          slips.length ? `Along the way: ${slips.map(([a, c]) => `${a}${c > 1 ? ` (x${c})` : ''}`).join(', ')}.` : 'Not one wrong strip, wrong year or wrong breakfast.',
          k ? `Juniper was radioed ${k} time${k > 1 ? 's' : ''}` : 'Juniper\'s radio never crackled once. She checked the battery.',
          p.pats ? `Gerald was patted ${p.pats} time${p.pats > 1 ? 's' : ''}. He\'d like you to know that he noticed.` : 'Nobody patted Gerald. He\'s asleep. He won\'t hold it against you.',
          names() ? `Storm crew: ${names()}` : '',
        ].filter(Boolean),
        delay: 20000,
      };
    },
    dispose() { for (const l of Object.values(loops)) l?.stop(); root.traverse((o) => { o.geometry?.dispose(); }); },
  };
  // What's under the crosshair right now, for the keys that act on it (Q)
  function targetNow() {
    const ray = targetNow.ray ??= new THREE.Raycaster(); ray.setFromCamera(targetNow.mid ??= new THREE.Vector2(0, 0), ctx.camera); ray.far = 2.5;
    const seen = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
    for (const { object } of ray.intersectObject(root, true)) { if (!seen(object)) continue; let o = object; while (o && !interactables.includes(o)) o = o.parent; if (!o && object.material?.visible === false && !object.userData.blocksAim) continue; return o ?? null; }
    return null;
  }
}
