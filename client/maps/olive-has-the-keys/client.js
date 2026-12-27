// Olive Has the Keys, the players' side: draws the aquarium from the room state, keeps everything swimming, and turns
// aiming and E into actions for the host (rules.js). What every beginner map does the same is in guide-kit.js.
import * as THREE from 'three';
import { audio } from '../../audio.js';
import { clamp, damp, ease, guide } from '../guide-kit.js';
import { buildWorld, HOLES, IN_TANK } from './world.js';
import { registerSounds } from './sounds.js';
import * as D from './data.js';
import * as X from './textures.js';
import { availableHints, createPuzzle, hallNow, oliveIs } from './rules.js';
import { INTRO } from './intro.js';

const TAU = Math.PI * 2, SPEED = 3.4; // cells a second

export function createMap(ctx) {
  registerSounds(audio);
  const { root, interactables, m, bounds } = buildWorld();
  const G = guide(ctx, { prefix: 'ol', root, open: availableHints, words: { notes: D.NOTES, text: D.noteText, hints: D.HINTS, hintText: D.hintText, reasons: D.REASONS, helper: D.HELPER, beacon: X.C.gold } });
  const { P, play, say, tell, once, paint, act } = G, mineToy = (p = P()) => p?.toy === G.me();
  const loops = {}, v3 = new THREE.Vector3(), mat4 = new THREE.Matrix4(), quat = new THREE.Quaternion(), look = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3();
  let wonAt = null, talks = 0, olive = null, homeSeen = false;
  const pip = { at: [...D.DOCK], queue: [], back: false, dir: 1, carry: false };

  // ---------- Drawing the state ----------
  function draw(p, snap) {
    const g = p.game;
    m.starfish.forEach((o, i) => { o.visible = i < g.counts.starfish; }); m.seahorses.forEach((o, i) => { o.visible = i < g.counts.seahorses; }); m.turtles.forEach((o, i) => { o.visible = i < g.counts.turtles; });
    for (const [k, o] of Object.entries(m.plates)) once(`plate-${k}`, g.gauges[k], () => paint(o, { title: D.TANKS[k].title, values: g.gauges[k] }));
    once('lock', p.done.code, () => paint(m.lock, { open: p.done.code }));
    m.doors.forEach((d) => { G.setSolid(d.s, !p.done.code); if (snap) d.k = p.done.code ? 1 : 0; });
    // the thing that's Olive is only there while she is
    D.HALLS.forEach((h, hi) => h.spots.forEach((q, i) => { const s = m.spots[hi][i], isHers = g.hide[g.halls.indexOf(hi)] === i, there = !isHers || oliveIs(p, hi, i); s.g.visible = there; s.hers = isHers; s.eyes.visible = isHers; G.setSolid(s.box, there); }));
    once('prints', hallNow(p) < 0 ? null : [hallNow(p), g.hide[p.found]], () => layPrints(p));
    // Pip
    once('maze', g.maze.rows, () => { m.buildMaze(g.maze); pip.at = [...p.pip]; pip.queue = []; if (snap && p.done.toy) { pip.at = [...D.DOCK]; pip.back = true; } });
    once('controls', [p.found, p.done.toy], () => paint(m.controls, { tokens: p.found, done: p.done.toy })); m.buttons.forEach((b, i) => { b.press.material.emissiveIntensity = p.found >= 3 && !p.done.toy ? 0.7 : 0.05; once(`arrow${i}`, p.found >= 3, () => { const o = b.press.children[0]; o.material.map.userData.redraw({ dir: i, on: p.found >= 3 }); }); });
    // Olive's tank
    D.DIALS.forEach((_, k) => once(`dial${k}`, [p.dials[k], p.done.water], () => paint(m.dials[k], { dial: k, v: p.dials[k], ok: p.done.water })));
    m.oliveBack.material.color.setScalar(0.42 + p.dials[2] * 0.15); m.oliveTop.material.color.set('#4fb9c9').multiplyScalar(0.42 + p.dials[2] * 0.15);
    m.keys.visible = p.done.home && !p.done.keys && (snap || homeSeen);
    G.setSolid(m.front.s, !p.won);
    if (snap) { if (p.done.home) { homeSeen = true; m.keys.visible = !p.done.keys; } if (p.won && wonAt === null) wonAt = performance.now() - 60000; }
  }
  // Wet prints from the doorway to whatever she is now, a little to one side of the straight line
  function layPrints(p) {
    const hall = hallNow(p); m.prints.forEach((o) => { o.visible = false; });
    if (hall < 0) return;
    const [x0, , z0] = D.HALLS[hall].door, [x1, , z1] = D.HALLS[hall].spots[p.game.hide[p.found]].at, dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), n = Math.min(m.prints.length, Math.round((L - 0.9) / 0.62));
    for (let i = 0; i < n; i++) { const u = (0.5 + i * 0.62) / L, side = (i % 2 ? 0.16 : -0.16) + Math.sin(u * Math.PI) * 0.35, o = m.prints[i]; o.position.set(x0 + dx * u - (dz / L) * side, 0.02 + i * 0.0002, z0 + dz * u + (dx / L) * side); o.rotation.z = i * 1.7; o.visible = true; }
  }
  // Olive on the move: from where she was, over the floor in hops, to a pipe or into her tank
  function run(from, to, seconds, then) { olive = { from, to, t: 0, seconds, then }; m.olive.visible = true; m.olive.scale.setScalar(1); }

  // Things that just happened, told once to everybody
  function changes(b, p) {
    const now = (k) => p.done[k] && !b.done[k], g = p.game;
    if (now('code')) { m.doors.forEach((d) => play('shutter', d.g, { volume: 0.8 })); play('good', null, { volume: 0.5 }); tell(D.SAY.code, 9000, 'talk', m.gil); setTimeout(() => { if (P() && hallNow(P()) === g.halls[0]) { play('slap', D.HALLS[g.halls[0]].door, { volume: 0.7 }); tell(D.SAY.next(D.HALLS[g.halls[0]]), 6000); } }, 8500); }
    if (p.found > b.found) {
      const hall = g.halls[b.found], spot = D.HALLS[hall].spots[g.hide[b.found]]; play('pop', spot.at, { volume: 1 }); run([spot.at[0], 0.05, spot.at[2]], [HOLES[hall][0], HOLES[hall][1] - 0.2, HOLES[hall][2]], 2.2, () => { m.olive.visible = false; play('slap', HOLES[hall], { volume: 0.5 }); });
      say(`OLIVE! She was the ${spot.name}. She goes pink, drops a token (${p.found} of ${D.TOKENS}) and is gone.`, 6000);
      if (p.found < D.TOKENS) { const next = D.HALLS[g.halls[p.found]]; tell(D.SAY.next(next), 7000, 'slap', next.door); } else tell(D.SAY.hunted, 9500, 'talk', [0, 1, -21]);
    }
    if (p.moves > b.moves) { const path = pathOf(g.maze, b.pip, p.pip); pip.queue.push(...path); play('chug', cellPos(b.pip), { volume: 0.8 }); }
    if (now('water')) { play('good', null, { volume: 0.5 }); play('splash', IN_TANK, { volume: 0.5 }); if (p.done.toy) tell(D.SAY.both, 8000, 'talk', m.gil); else tell(D.SAY.water, 6500); }
    if (now('toy')) tell(p.done.water ? D.SAY.both : D.SAY.toy, 7000, 'toot', [0, 3, -30]);
    if (now('home')) { homeSeen = false; play('slap', [0, 0, -19.5], { volume: 0.9 }); run([0, 0.05, -20], [D.LID[0] - 0.35, 1.1, D.LID[2]], 2.4, () => { play('splash', IN_TANK, { volume: 1 }); olive = null; homeSeen = true; m.keys.visible = !P()?.done.keys; play('keys', D.KEYS, { volume: 0.8 }); }); tell(D.SAY.home, 7000); play('good', null, { volume: 0.4 }); }
    if (now('keys')) { play('keys', null, { volume: 0.8 }); tell(D.SAY.keys, 8000, 'talk', m.gil); }
    if (p.won && !b.won) { wonAt = performance.now(); G.hush(); ctx.closePanel?.(); play('doors', D.FRONT, { volume: 1 }); say(D.SAY.won, 6500); }
  }
  const cellPos = (c) => D.cellAt(c);
  const pathOf = (maze, a, b) => { const d = D.DIRS.findIndex(([x, y]) => x === Math.sign(b[0] - a[0]) && y === Math.sign(b[1] - a[1])); return d < 0 ? [] : D.slide(maze, a, d); };
  // the whole way home, cell by cell
  function wayHome(maze, from) { const key = (a) => a.join(), seen = new Map([[key(from), null]]), q = [from]; while (q.length) { const at = q.shift(); if (key(at) === key(D.DOCK)) { const out = []; let k = at; while (k) { out.unshift(k); k = seen.get(key(k)); } return out.slice(1); } for (const [x, y] of D.DIRS) { const to = [at[0] + x, at[1] + y]; if (D.open(maze, to) && !seen.has(key(to))) { seen.set(key(to), at); q.push(to); } } } return []; }

  // ---------- Every frame ----------
  // What can be done next: the guide lights float over these
  function targets(p) {
    if (!p || p.won) return [];
    const eye = G.eye(), north = eye.z < -10;
    if (!p.done.code) return p.read.desk ? [[D.LOCK[0], 2.15, -8.6], [-8.5, 3.75, 5], [8.5, 3.75, 5], [0, 4.0, 2.7]] : [[4.4, 1.45, 5.7]];
    if (p.done.keys) return [[0, 3.1, 8.6]];
    if (p.done.home) return [[-7.5, 2.0, D.LID[2]]];
    const out = [], door = [0, 3.0, -8.7];
    if (p.found < D.TOKENS) { const h = hallNow(p); if (h === 2) { if (!north) out.push(door); } else if (Math.abs(eye.x) < 9.6) out.push([h === 0 ? -8.7 : 8.7, 3.0, 0]); }
    else if (!p.done.toy) out.push(north ? [0, 1.85, -25.5] : door);
    if (!p.done.water) { if (!p.read.care) out.push(north ? [-7.6, 2.3, -26.8] : door); else { const need = p.game.care.filter((k) => !p.read[k]); for (const k of need) { const [x, , z] = D.TANKS[k].at; if (Math.abs(x) > 10 && Math.abs(eye.x) < 9.6) out.push([Math.sign(x) * 8.7, 3.0, 0]); else out.push([x + (Math.abs(x) > 1 ? -Math.sign(x) * 0.2 : 0), 2.0, z]); } if (!need.length) out.push(north ? [-7.4, 1.6, -24.2] : door); } }
    if (p.done.toy && p.done.water) out.push(mineToy(p) ? (north ? [-7.5, 1.7, D.LID[2]] : door) : p.toy === 'tray' ? (north ? [D.TRAY[0], 1.75, D.TRAY[2]] : door) : null);
    else if (p.done.toy && p.toy === 'tray' && !p.done.water && north) out.push([D.TRAY[0], 1.75, D.TRAY[2]]);
    return out.filter(Boolean).filter((a, i, l) => l.findIndex((b) => b[0] === a[0] && b[2] === a[2]) === i);
  }
  function update(dt, s) {
    const p = s?.puzzle; G.update(dt, targets(p)); const t = G.t, eye = G.eye();
    if (!p) return;
    const north = eye.z < -9.5, won = p.won;
    // water light on the floors
    m.net.map.offset.set(t * 0.022, t * 0.013); m.net.opacity = 0.15 + Math.sin(t * 0.6) * 0.03;
    m.doors.forEach((d) => { d.k = damp(d.k, p.done.code ? 1 : 0, 2.6, dt); d.g.position.y = d.k * 2.82; d.g.visible = d.k < 0.985; });
    // who lives here
    m.turtles.forEach((o, i) => { const a = o.a + t * o.v, side = Math.sign(o.v); o.position.set(Math.cos(a) * o.r, o.y + Math.sin(t * 0.5 + i * 2) * 0.09, Math.sin(a) * o.r); o.rotation.y = -a + (side > 0 ? 0 : Math.PI); o.flips.forEach((f) => { f.rotation.z = f.side * Math.sin(t * 1.7 + i) * 0.45; }); });
    m.seahorses.forEach((o, i) => { o.position.y = o.y + Math.sin(t * 0.8 + i * 1.7) * 0.05; o.rotation.z = Math.sin(t * 0.7 + i) * 0.06; });
    m.starfish.forEach((o, i) => { o.children[0].rotation.x = Math.sin(t * 0.5 + i) * 0.02; });
    if (eye.x < -4 || won) m.jellies.forEach((o, i) => { const q = Math.sin(t * 1.5 + o.p), k = o.k; o.position.set(o.home.x + Math.sin(t * 0.21 + i) * 0.16, o.home.y + Math.sin(t * 0.36 + o.p) * 0.32 + q * 0.04, o.home.z + Math.sin(t * 0.17 + i * 2) * 0.35); o.scale.set(k * (1 + q * 0.09), k * (1 - q * 0.1), k * (1 + q * 0.09)); o.rotation.z = Math.sin(t * 0.4 + i) * 0.14; });
    m.fish.forEach((o, fi) => { if (fi < 2 ? eye.x < 4 : Math.abs(eye.x) > 9.6) return; const { c, r, v } = o.path; o.offs.forEach(([a0, y, z, k, w], i) => { const at = (q) => { const a = a0 * 0.35 + q * v * w; return one.set(c[0] + Math.sin(a * 2 + y) * r[0] * (0.55 + y * 0.5) + z * 0.6, c[1] + y * r[1] * 2 + Math.sin(a * 3 + a0) * 0.12, c[2] + Math.cos(a) * r[2] * (0.75 + z * 0.4)); }; const n = at(t + 0.05).clone(), h = at(t); look.lookAt(n, h, up); quat.setFromRotationMatrix(look); mat4.compose(h, quat, v3.setScalar(k)); o.setMatrixAt(i, mat4); }); o.instanceMatrix.needsUpdate = true; });
    { const a = t * 0.16, g = m.manta; g.position.set(Math.sin(a) * 5.4, 4.0 + Math.sin(t * 0.4) * 0.3, -14.5 + Math.cos(a * 2) * 2.1); const dx = Math.cos(a) * 5.4, dz = -Math.sin(a * 2) * 4.2; g.rotation.y = Math.atan2(dx, dz); g.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * Math.sin(t * 1.5) * 0.4; }); }
    { const q = m.bubbles.geometry.attributes.position; m.bubbles.from ??= Array.from({ length: q.count }, (_, i) => q.getY(i) - 0.62); for (let i = 0; i < q.count; i++) q.setY(i, 0.62 + ((m.bubbles.from[i] + t * (0.25 + (i % 7) * 0.05)) % 3.78)); q.needsUpdate = true; }
    if (!north) { const q = m.rain.geometry.attributes.position, a = q.array; m.rain.from ??= a.slice(); for (let i = 0; i < a.length; i += 6) { a[i + 1] = 7 - ((7 - m.rain.from[i + 1] + t * 7.5) % 7); a[i + 4] = a[i + 1] + 0.26; } q.needsUpdate = true; }
    // (things in the middle of a room can turn all the way; the ones by a wall only so far)
    const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a)), peek = (q, id) => { q.ry ??= q.g.rotation.y; const who = G.nearest(q.g.position), to = Math.atan2(who.x - q.g.position.x, who.z - q.g.position.z), now = q.g.rotation.y, all = id === 'stack' || id === 'barrel' || id === 'cone'; q.g.rotation.y = all ? now + turn(to - now) * (1 - Math.exp(-2.6 * dt)) : damp(now, q.ry + clamp(turn(to - q.ry), -0.8, 0.8), 2.6, dt); };
    // the hiding places: hers breathes, looks back now and then, and can't help turning toward you a little
    m.spots.forEach((list, hi) => list.forEach((q, i) => { if (!q.hers || !q.g.visible) return; const b = Math.sin(t * 2.1), blink = (t + hi * 1.3) % 4.6, open = blink < 2.7 ? clamp(blink * 7) * clamp((2.7 - blink) * 7) : 0; q.body.scale.set(1 + b * 0.028, 1 - b * 0.03, 1 + b * 0.028); q.eyes.scale.y = Math.max(0.01, open); q.eyes.children[0].visible = open > 0.03; q.eyes.position.x = Math.sin(t * 0.9 + i) * 0.012; peek(q, D.HALLS[hi].spots[i].id); }));
    // Olive in a hurry, or at home
    if (olive) { olive.t += dt / olive.seconds; const k = clamp(olive.t), e = ease(k), [ax, ay, az] = olive.from, [bx, by, bz] = olive.to; m.olive.position.set(ax + (bx - ax) * e, ay + (by - ay) * clamp((k - 0.72) / 0.28) + Math.abs(Math.sin(k * Math.PI * 5)) * 0.42 * (1 - k * 0.4), az + (bz - az) * e); m.olive.rotation.y = Math.atan2(bx - ax, bz - az); m.olive.scale.setScalar(k > 0.86 ? Math.max(0.25, 1 - (k - 0.86) * 5) : 1); wiggle(t, 9, 0.5); if (olive.t >= 1) { const then = olive.then; olive = null; then?.(); } }
    else if (p.done.home && homeSeen) { m.olive.visible = true; m.olive.scale.setScalar(1.2); m.olive.position.set(IN_TANK[0] + Math.sin(t * 0.5) * 0.05, IN_TANK[1] - 0.35 + Math.sin(t * 0.9) * 0.14, IN_TANK[2] + Math.sin(t * 0.33) * 0.7); m.olive.rotation.y = Math.PI / 2 + Math.sin(t * 0.33) * 0.35; wiggle(t, 2.2, 0.3); m.olive.skin.emissiveIntensity = 0.3 + Math.sin(t * 2.4) * 0.14; }
    else if (!olive) m.olive.visible = false;
    { const b = (t % 5.2) < 0.16 ? 0.08 : 1; m.olive.eyes.scale.y = b; }
    if (m.keys.visible) { m.keys.arm.rotation.z = Math.sin(t * 2) * 0.06; m.keys.ring.rotation.z = Math.sin(t * 3.1) * 0.2; m.keys.ring.rotation.y = Math.sin(t * 1.3) * 0.5; }
    // Pip goes where he's sent, one cell after the other
    drive(dt, t, p);
    // the crab: in the tank, in Pip's arms, in the tray, in somebody's hands, back with Olive
    { const carried = p.done.toy && !pip.back; m.crabInTank.visible = !p.done.toy || carried; if (!p.done.toy) { const [x, y] = D.cellAt(p.game.maze.toy); m.crabInTank.position.set(x, y + Math.sin(t * 1.6) * 0.03, D.MAZE.z + 0.05); m.crabInTank.rotation.z = Math.sin(t * 2.2) * 0.12; } else if (carried) { if (pip.carry) { m.crabInTank.position.set(m.pip.position.x + pip.dir * 0.3, m.pip.position.y - 0.06, D.MAZE.z + 0.12); m.crabInTank.rotation.z = 0; } }
      const c = m.crab; c.visible = p.done.toy && (p.toy === 'tray' ? pip.back : p.toy === 'home' && homeSeen);
      if (p.toy === 'home') { c.position.set(m.olive.position.x + 0.42, m.olive.position.y - 0.02, m.olive.position.z + Math.sin(t * 1.1) * 0.12); c.rotation.set(0, Math.PI / 2, Math.sin(t * 2) * 0.2); } else { c.position.set(D.TRAY[0], 1.12, D.TRAY[2]); c.rotation.set(0, Math.sin(t) * 0.25, 0); } }
    // Gil and the pizza
    talks = Math.max(0, talks - dt); { const who = G.nearest(m.gil.position), dx = who.x - m.gil.position.x, dz = who.z - m.gil.position.z, near = Math.hypot(dx, dz) < 6, want = near ? Math.atan2(dx, dz) : Math.PI + 0.4; let d = (want - m.gil.rotation.y) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; m.gil.rotation.y += d * (1 - Math.exp(-4 * dt)); m.gil.wave(t, talks > 0 || won || !s.startedAt); }
    m.pizza.wave(t * 0.8, t % 7 < 2.4 && !won); m.buttons.forEach((b) => { b.k = damp(b.k ?? 0, 0, 9, dt); b.press.position.y = 0.07 - b.k * 0.045; });
    // lights: brighter when everything's well
    const joy = won ? 1.35 + Math.sin(t * 2.2) * 0.12 : 1; for (const [k, l] of Object.entries(m.lights)) l.intensity = damp(l.intensity, l.userData.power * (k === 'olive' ? (p.done.home ? 1.7 : 0.55 + p.dials[2] * 0.2) : joy), 3, dt);
    if (won) finale(t);
  }
  const wiggle = (t, speed, amount) => m.olive.arms.forEach((a, i) => { a.rotation.x = Math.sin(t * speed + i * 1.3) * amount * 0.55 + 0.05; a.rotation.y = a.a + Math.sin(t * speed * 0.7 + i) * amount * 0.35; });
  function drive(dt, t, p) {
    const g = m.pip, [hx, hy] = D.cellAt(pip.at);
    if (pip.queue.length) {
      const next = pip.queue[0], [nx, ny] = D.cellAt(next); pip.k = (pip.k ?? 0) + dt * SPEED * (pip.carry ? 2.6 : 1) * (1 + pip.queue.length * 0.06); const k = clamp(pip.k);
      if (nx !== hx) pip.dir = Math.sign(nx - hx); g.position.set(hx + (nx - hx) * k, hy + (ny - hy) * k, D.MAZE.z + 0.06); g.prop.rotation.x = t * 30;
      if (pip.k >= 1) { pip.k = 0; pip.at = pip.queue.shift(); }
    } else { g.position.set(hx, hy + Math.sin(t * 1.7) * 0.025, D.MAZE.z + 0.06); g.prop.rotation.x = t * 3; if (p.done.toy && !pip.back) { if (!pip.carry) { pip.carry = true; pip.queue = wayHome(p.game.maze, pip.at); play('toot', cellPos(pip.at), { volume: 0.9 }); } else { pip.back = true; pip.carry = false; play('pop', D.TRAY, { volume: 0.8 }); } } }
    g.rotation.y = damp(g.rotation.y, pip.dir > 0 ? 0 : Math.PI, 9, dt); g.rotation.z = damp(g.rotation.z, 0, 6, dt);
  }

  // ---------- The doors open ----------
  const beats = new Set();
  function finale(t) {
    const el = (performance.now() - wonAt) / 1000, at = (k, sec, fn) => { if (el >= sec && !beats.has(k)) { beats.add(k); fn(el < sec + 5); } }, k = ease(clamp((el - 0.4) / 1.6));
    m.front.leaves.forEach((g, i) => { g.rotation.y = (i ? 1 : -1) * k * 1.5; });
    at('tune', 1.2, (live) => { if (live) play('finale', null, { volume: 0.75 }); }); at('end', 6.8, (live) => { if (live) { talks = 3; play('talk', m.gil, { volume: 0.7 }); say(D.SAY.end, 7000); } });
    m.pizza.position.y = el > 1.5 ? Math.abs(Math.sin(t * 4)) * 0.06 : 0; m.pizza.wave(t, el > 1.5);
  }

  // ---------- What the crosshair says ----------
  function prompt(obj) {
    const p = P(), u = obj.userData;
    if (!p) return '';
    switch (u.id) {
      case 'note': return `E · ${D.NOTES[u.note].title}`;
      case 'gil': return 'E · Ask Gil for a hint (H)';
      case 'lock': return p.done.code ? 'The halls are open' : 'E · The night lock';
      case 'thing': { const s = D.HALLS[u.hall].spots[u.spot]; return m.spots[u.hall][u.spot].g.visible ? `E · Take a closer look at the ${s.name}` : ''; }
      case 'drive': return p.done.toy ? 'Pip is home' : p.found < D.TOKENS ? `Pip wants three tokens. You have ${p.found}.` : `E · Send Pip ${D.DIR_NAMES[u.dir]}`;
      case 'tray': return !p.done.toy ? 'Whatever Pip brings back ends up here' : p.toy === 'tray' ? (pip.back ? 'E · Take the red crab' : 'Pip is on his way back') : p.done.home ? 'Empty. Olive has her crab back' : 'Empty. Somebody has the crab';
      case 'dial': { const d = D.DIALS[u.dial]; return `${d.name}: ${d.values[p.dials[u.dial]]}${d.unit}${p.done.water ? ', just right' : ' · E up · Q down'}`; }
      case 'lid': return p.done.keys ? 'Olive waves with three arms' : p.done.home ? (m.keys.visible ? 'E · Take the keys' : 'Something\'s coming!') : mineToy(p) ? (p.done.water ? 'E · Drop in the red crab' : 'Her water isn\'t right yet') : 'Olive\'s toy hatch';
      case 'front': return p.won ? '' : p.done.keys ? 'E · Unlock the front doors' : 'Locked. Olive has the keys.';
    }
    return '';
  }

  // ---------- Pressing E ----------
  function interact(obj) {
    const p = P(), u = obj.userData;
    if (!p) return;
    switch (u.id) {
      case 'note': return G.openNote(u.note);
      case 'gil': talks = 1.5; play('talk', m.gil, { volume: 0.6 }); return G.openHints();
      case 'lock': return p.done.code ? null : ctx.openKeypad({ id: 'night-lock', length: 3, submit: async (code) => (await act('code', { code })).ok });
      case 'thing': return m.spots[u.hall][u.spot].g.visible ? act('look', { hall: u.hall, spot: u.spot }) : null;
      case 'drive': return p.done.toy ? null : act('drive', { dir: u.dir });
      case 'tray': return p.done.toy && p.toy === 'tray' ? act('take-toy') : null;
      case 'dial': return p.done.water ? null : act('dial', { dial: u.dial, dir: 1 });
      case 'lid': return p.done.keys ? null : p.done.home ? act('keys') : act('feed');
      case 'front': return p.won ? null : act('unlock');
    }
  }
  G.onReact((action, pay, r, mine) => {
    if (action === 'drive') { m.buttons[pay.dir]?.press && (m.buttons[pay.dir].k = 1); if (!r.ok && r.reason === 'wall') { play('bump', cellPos(pip.at), { volume: 0.6 }); m.pip.rotation.z = 0.35; } }
    if (!r.ok) return;
    if (action === 'look' && !r.olive && mine) { play('page', null, { volume: 0.3 }); say(D.HALLS[pay.hall].spots[pay.spot].says, 4800); }
    if (action === 'dial') play('click', D.dialAt(pay.dial), { volume: 0.8 });
    if (action === 'take-toy') { play('pop', D.TRAY, { volume: 0.5 }); if (mine) say('The red crab! It squeaks. Olive\'s hatch is on the left side of her tank.', 4500); }
  });

  draw(createPuzzle(() => 0.42), true); G.redraw = (p) => draw(p, true);

  // ---------- HUD ----------
  function status(s) {
    const p = s.puzzle;
    if (p.won) return 'PIZZA!';
    if (!p.done.code) return p.read.desk ? 'Next: count your friends in the front hall, then the night lock' : 'Next: read the note on Gil\'s desk';
    if (p.done.keys) return 'Next: open the front doors';
    if (p.done.home) return 'Next: take the keys from Olive';
    if (p.done.toy && p.done.water) return 'Next: drop the red crab into Olive\'s hatch';
    const a = p.found < D.TOKENS ? `find Olive in ${D.HALLS[hallNow(p)].name} (${p.found} of ${D.TOKENS} tokens)` : p.done.toy ? '' : 'fetch the crab with Pip', b = p.done.water ? '' : 'set up her tank';
    return `Next: ${[a, b].filter(Boolean).join(' or ')}`;
  }
  return {
    root, bounds, interactables, background: '#04182c', fog: new THREE.Fog('#04182c', 22, 70), intro: INTRO,
    named: { gil: m.gil, olive: m.olive }, lobbyView: { position: [-4.6, 2.3, 7.7], lookAt: [1.2, 2.1, -1.5] },
    help: 'WASD move · Shift sprint · Space jump · C crouch · E use · Q dial down, put back · B notebook · H hints · L guide lights · Enter chat · Esc menu',
    apply(next) { G.apply(next, { draw, changes, start: () => { loops.tanks ??= audio.emitter('ol-tanks', { position: [0, 2, 0], volume: 0.8 }); loops.rain ??= audio.emitter('ol-rain', { position: [0, 2, 12], volume: 0.8 }); loops.pad ??= audio.emitter('ol-pad', { volume: 0.25 }); if (!P().done.code) setTimeout(() => { talks = 3; tell(D.SAY.start, 11000, 'talk', m.gil); }, 1200); } }); },
    prompt, interact, release() {}, update,
    event(msg) { G.reacted(msg.action, msg.payload ?? {}, msg.result, false); },
    key(e) {
      if (e.code === 'KeyQ' && P()) { const u = G.aimed(interactables)?.userData; if (u?.id === 'dial' && !P().done.water) { act('dial', { dial: u.dial, dir: -1 }); return true; } if (mineToy()) { act('put-back'); return true; } return false; }
      return G.key(e);
    },
    hud(s) { return { status: status(s), holding: `${mineToy(s.puzzle) ? 'Carrying Olive\'s red crab · <kbd>Q</kbd> put it back · ' : ''}<kbd>H</kbd> hints · <kbd>B</kbd> notebook` }; },
    heldBy: (s, id) => (s.puzzle.toy === id ? m.crab : null),
    playerTag: (pl) => (G.state?.puzzle?.toy === pl.id ? ' · the red crab' : ''),
    ending: (s) => G.card(s, { title: 'Pizza time!', first: 'Olive is home, the keys are back on Gil\'s belt, and there\'s a slice with your name on it.', clean: 'You counted right the first time. The starfish are impressed.', helped: (n) => `Gil was asked ${n} time${n > 1 ? 's' : ''}. He says that\'s what he\'s for.`, alone: 'Gil was never asked. He\'s telling everybody.', extra: [s.puzzle.looks ? `Perfectly normal objects you looked at very closely: ${s.puzzle.looks}.` : 'You never once took a beanbag for an octopus.', `Pip took ${s.puzzle.moves} turns. He'd do it again.`] }),
    dispose() { for (const l of Object.values(loops)) l?.stop(); root.traverse((o) => { o.geometry?.dispose(); }); },
  };
}
