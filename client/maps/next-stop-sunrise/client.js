// Next Stop, Sunrise, the players' side: draws the train from the room state, sends the country past the windows, and turns
// aiming and E into actions for the host (rules.js). What every beginner map does the same is in guide-kit.js.
import * as THREE from 'three';
import { audio } from '../../audio.js';
import { insideBox } from '../../movement-browser.js';
import { clamp, damp, ease, guide } from '../guide-kit.js';
import { buildWorld, onMap } from './world.js';
import { registerSounds } from './sounds.js';
import * as D from './data.js';
import * as X from './textures.js';
import { availableHints, carNow, createPuzzle, holding, total } from './rules.js';
import { INTRO } from './intro.js';

const TAU = Math.PI * 2, H = Math.PI / 2, DAWN = [0, 0.06, 0.13, 0.21, 0.3, 0.4];
const turnTo = (a, want, k) => { let d = (want - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + d * k; };

export function createMap(ctx) {
  registerSounds(audio);
  const { root, interactables, m, bounds } = buildWorld();
  const G = guide(ctx, { prefix: 'ns', root, open: availableHints, words: { notes: D.NOTES, text: D.noteText, hints: D.HINTS, hintText: D.hintText, reasons: D.REASONS, helper: D.HELPER, beacon: '#ffd76a' } });
  const { P, play, say, tell, once, paint, act } = G, mine = (p = P()) => (p ? holding(p, G.me()) : -1);
  const loops = {}, mat4 = new THREE.Matrix4(), quat = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), fog = new THREE.Fog('#33457f', 45, 150), NIGHT = new THREE.Color('#33457f'), DAY = new THREE.Color('#ffbe92');
  let wonAt = null, talks = 0, ladyTalks = 0, boTalks = 0, dawn = 0, rung = 0, pressed = 0, pull = 0, inTunnel = false, lastRun = 0;
  const quill = { at: [...D.POSTS[0]], way: [], car: 0 };

  // ---------- Drawing the state ----------
  function draw(p, snap) {
    const g = p.game, car = carNow(p);
    m.dials.forEach((o, k) => once(`dial${k}`, [p.dials[k], p.done.view], () => paint(o, { v: p.dials[k], ok: p.done.view })));
    [p.done.view, p.done.order, p.done.shoes].forEach((on, i) => { G.setSolid(m.doors[i].s, !on); if (snap) m.doors[i].k = on ? 1 : 0; });
    m.domes.forEach((o, i) => { const what = g.domes[i], c = Math.floor(what / 3), on = p.picks[c] === what % 3; o.dishes.forEach((q, k) => { q.visible = k === what && (p.lifted[i] || o.k > 0.02); }); o.tag.visible = p.lifted[i]; o.ring.visible = on; once(`price${i}`, [g.prices, what, on], () => paint(o.tag, { cents: g.prices[c][what % 3], on })); if (snap) o.k = p.lifted[i] ? 1 : 0; });
    once('slip', [p.picks, g.prices, g.bill, p.done.order, p.read.order], () => paint(m.slip, { picks: p.picks, prices: g.prices, bill: g.bill, done: p.done.order, open: Boolean(p.read.order) }));
    m.shoes.forEach((o, i) => { const at = p.shoes[i]; o.visible = at === 'rack' || Number.isInteger(at); if (at === 'rack') { o.position.set(...m.rack[i]); o.rotation.y = -H; } else if (Number.isInteger(at)) { const [s, z] = D.ROOMS[at]; o.position.set(s * 1.14, 0.02, z); o.rotation.y = -s * H; } });
    m.tiles.forEach((o, i) => { if (snap || o.goal === undefined) { o.goal = -p.turns[i] * H; o.rotation.z = o.goal; } else if ((((Math.round(-o.goal / H) % 4) + 4) % 4) !== p.turns[i]) { const by = (((Math.round(-o.goal / H) - p.turns[i]) % 4) + 4) % 4; o.goal += by === 3 ? -H : by * H; } });
    G.setSolid(m.mosaicSolid, !p.done.heron); if (snap) m.slid = p.done.heron ? 1 : 0;
    m.levers.forEach((l, k) => { if (snap) l.k = p.levers[k] ? 1 : 0; });
    once('map', [g.track, p.levers, p.done.route], () => paint(m.map, { track: g.track, on: p.levers, done: p.done.route }));
    // Mr. Quill waits in the car the game is in
    const post = Math.min(car, 4); if (snap) { m.posts.forEach((s, i) => G.setSolid(s, i === post)); quill.car = post; quill.at = [...D.POSTS[post]]; quill.way = []; } else if (quill.car !== post) { const [, , z0] = D.POSTS[quill.car], [x1, , z1] = D.POSTS[post], round = z0 > -8 && z1 < -9; quill.way = [...(quill.car === 3 ? [] : [[0, z0 - 0.3]]), ...(round ? [[-1, -7.4], [-1, -9.5]] : []), [0, z1 + 0.3], [x1, z1]]; quill.car = post; } // around the bench in the gallery, not over it
    if (snap) { lastRun = p.run?.n ?? 0; dawn = p.won ? 1 : DAWN[car]; if (p.won && wonAt === null) wonAt = performance.now() - 60000; }
  }

  // Things that just happened, told once to everybody
  function changes(b, p) {
    const now = (k) => p.done[k] && !b.done[k];
    if (now('view')) { play('slide', [0, 1, 17.75], { volume: 0.9 }); play('good', null, { volume: 0.5 }); talks = 3; tell(D.SAY.view, 7500, 'talk', m.quill); }
    if (now('order')) { play('slide', [0, 1, 7.25], { volume: 0.9 }); play('good', null, { volume: 0.5 }); ladyTalks = 3; tell(D.SAY.order, 7500, 'talk', m.lady); }
    if (now('shoes')) { play('slide', [0, 1, -3.25], { volume: 0.9 }); play('good', null, { volume: 0.4 }); talks = 3; tell(D.SAY.shoes, 7500, 'talk', m.quill); }
    else if (p.right >= 0 && p.tries > b.tries) tell(p.right ? `Mr. Quill, whispering: "${p.right} of the five ${p.right === 1 ? 'is' : 'are'} right. Take a pair with you to trade it at another door."` : 'Mr. Quill, whispering: "Not one of them, I\'m afraid. Back to the book!"', 7000, 'talk', m.quill);
    if (now('heron')) { play('good', null, { volume: 0.5 }); setTimeout(() => play('slide', [0, 1, -13.4], { volume: 1 }), 900); tell(D.SAY.heron, 6500); }
    if (p.won && !b.won) { wonAt = performance.now(); G.hush(); ctx.closePanel?.(); play('whistle', D.CORD, { volume: 1 }); say(D.SAY.won, 7500); }
  }

  // ---------- Every frame ----------
  function targets(p) { // what can be done next: the guide lights float over these
    if (!p || p.won) return [];
    const eye = G.eye(), car = carNow(p), [z0, z1] = D.CARS[Math.min(car, 4)].z;
    if (car < 5 && eye.z > z1 + 0.3) { const s = [17.75, 7.25, -3.25, -13.75].filter((z) => z < eye.z && z >= z1 - 0.5); return [[0, 2.02, s[0] ?? z1]]; }
    if (car < 5 && eye.z < z0 - 0.3) return [[0, 2.02, z0]];
    switch (car) {
      case 0: return p.read.view ? [0, 1, 2, 3].map((k) => [D.dialAt(k)[0], 2.12, 18.15]) : [[-2.0, 1.98, 18.51]];
      case 1: { const out = []; if (!p.read.order) out.push([1.42, 1.25, 12.4]); m.domes.forEach((o, i) => { if (!p.lifted[i]) out.push([D.DOMES[i][0], 1.3, D.DOMES[i][1]]); }); if (p.picks.every((d) => d !== null)) out.push([D.BELL[0], 1.35, D.BELL[2]]); return out; }
      case 2: { if (!p.read.log) return [[-1.2, 1.4, 6.5]]; const out = []; if (mine(p) >= 0) D.ROOMS.forEach(([s, z], d) => { if (!p.shoes.includes(d)) out.push([s * 1.2, 2.2, z]); }); else if (p.shoes.includes('rack')) out.push([1.25, 1.12, 6.5]); return out; }
      case 3: return [[-0.95, 2.5, -13.2], [0.95, 2.5, -13.2]];
      case 4: return p.read.tracks ? [[1.7, 1.42, -19.6], [D.GO[0], 1.28, D.GO[2]]] : [[2.0, 2.02, -14.795]];
      default: return [[0, 1.6, D.CORD[2]]];
    }
  }
  function update(dt, s) {
    const p = s?.puzzle; G.update(dt, targets(p)); const t = G.t, eye = G.eye();
    if (!p) return;
    const car = carNow(p), won = p.won;
    outside(dt, t, s, p, won);
    m.doors.forEach((d, i) => { d.k = damp(d.k, [p.done.view, p.done.order, p.done.shoes][i] ? 1 : 0, 3.2, dt); d.g.position.x = d.k * 1.32; d.g.visible = d.k < 0.99; });
    m.slid = damp(m.slid ?? 0, p.done.heron && m.tiles.every((o) => Math.abs(o.rotation.z - o.goal) < 0.03) ? 1 : 0, 1.9, dt); m.leaves.forEach((g, i) => { g.position.x = (i ? 1 : -1) * m.slid * 1.0; });
    m.domes.forEach((o, i) => { const want = p.lifted[i] ? 1 : 0; o.k = damp(o.k, want, 6, dt); o.lid.rotation.z = -o.s * o.k * 1.72; });
    m.tiles.forEach((o) => { o.rotation.z = damp(o.rotation.z, o.goal, 13, dt); });
    m.levers.forEach((l, k) => { l.k = damp(l.k, p.levers[k] ? 1 : 0, 12, dt); l.g.rotation.z = -0.5 + l.k * 1.05; l.g.knob.material = p.levers[k] ? onMat : offMat; });
    pressed = damp(pressed, 0, 8, dt); m.go.position.y = 0.965 - pressed * 0.03; rung = damp(rung, 0, 5, dt); m.bell.rotation.z = Math.sin(t * 40) * rung * 0.12;
    m.lamps.forEach((g, i) => { g.rotation.x = Math.sin(t * 1.7 + i) * 0.02; g.rotation.z = Math.sin(t * 2.1 + i * 1.7) * 0.025; });
    m.globe.rotation.y = t * 0.3; m.gauges.forEach((n, i) => { n.rotation.z = Math.sin(t * (0.7 + i * 0.23) + i * 2) * 0.5 + (won ? 0.8 : 0); });
    // the light that tries the line
    { const r = p.run, now = G.now(); let show = false; if (r) { if (r.n !== lastRun) { lastRun = r.n; m.runEnd = r.n; play('run', [1.9, 1.8, -18], { volume: 0.7 }); } const k = (now - r.at) / D.RUN; if (k >= 0 && k < 1.35) { show = true; along(r, clamp(k)); } if (k >= 1 && m.runEnd === r.n) { m.runEnd = 0; ended(r); } } m.runner.visible = show; }
    // the people
    talks = Math.max(0, talks - dt); ladyTalks = Math.max(0, ladyTalks - dt); boTalks = Math.max(0, boTalks - dt);
    { const g = m.quill; if (quill.way.length) { const [x, z] = quill.way[0], dx = x - quill.at[0], dz = z - quill.at[2], d = Math.hypot(dx, dz), step = dt * 3.1; if (d < step + 0.02) { quill.at[0] = x; quill.at[2] = z; quill.way.shift(); } else { quill.at[0] += (dx / d) * step; quill.at[2] += (dz / d) * step; g.rotation.y = turnTo(g.rotation.y, Math.atan2(dx, dz), 1 - Math.exp(-8 * dt)); } } else { const who = G.nearest({ x: quill.at[0], z: quill.at[2] }), dx = who.x - quill.at[0], dz = who.z - quill.at[2]; g.rotation.y = turnTo(g.rotation.y, Math.hypot(dx, dz) < 7 ? Math.atan2(dx, dz) : quill.at[0] > 0 ? -1.2 : 1.2, 1 - Math.exp(-4 * dt)); } g.position.set(quill.at[0], quill.way.length ? Math.abs(Math.sin(t * 9)) * 0.05 : 0, quill.at[2]); g.wave(t, talks > 0 || won || !s.startedAt); }
    { const here = quill.way.length ? -1 : quill.car; m.posts.forEach((o, i) => { const [x, , z] = D.POSTS[i]; if (i !== here) G.setSolid(o, false); else if (!o.userData.collider && !insideBox({ min: [x - 0.26, 0, z - 0.26], max: [x + 0.26, 1.7, z + 0.26] })) G.setSolid(o, true); }); } // solid once he's there, and only if nobody stands in him
    { const g = m.driver, who = G.nearest(g.position), dx = who.x - g.position.x, dz = who.z - g.position.z; g.rotation.y = turnTo(g.rotation.y, who.z < -14 && !won ? Math.atan2(dx, dz) : Math.PI, 1 - Math.exp(-3 * dt)); g.wave(t, boTalks > 0 || won); m.lady.wave(t * 0.8, ladyTalks > 0 || won); }
    pull = damp(pull, 0, 2.2, dt); m.cord.position.y = 2.7 - pull * 0.16; m.cord.rotation.z = Math.sin(t * 1.3) * 0.025;
    for (const [id, l] of Object.entries(m.lights)) l.intensity = damp(l.intensity, l.userData.power * (id === 'fire' ? 0.85 + Math.sin(t * 7) * 0.1 + Math.sin(t * 11.3) * 0.06 : won ? 0.75 : 1), 4, dt);
    m.hemi.intensity = 1.55 + dawn * 0.75;
    if (won) finale();
  }
  const onMat = new THREE.MeshStandardMaterial({ color: '#ffc94a', roughness: 0.3, emissive: '#ffb020', emissiveIntensity: 0.7 }), offMat = m.levers[0].g.knob.material;
  // where the light is on its way over the map, k from 0 to 1
  function along(r, k) {
    const { MAP, mapX } = X, half = MAP.step * 0.24, end = mapX(4) + MAP.step * 0.8, u = MAP.left + (end - MAP.left) * k; let row = r.cells[0], x = u;
    for (let c = 0; c < 5; c++) { const a = mapX(c) - half, b = mapX(c) + half; if (c + 1 < r.cells.length && u > a) { const f = clamp((u - a) / (b - a)); row = r.cells[c] + (r.cells[c + 1] - r.cells[c]) * f; } }
    if (r.stuck === 0) x = Math.min(u, mapX(0) - half); else if (r.stuck > 0) { const stop = r.stuck === 5 ? mapX(4) + MAP.step * 0.36 : mapX(r.stuck - 1) + MAP.step * 0.42; x = Math.min(u, stop); }
    m.runner.position.set(...onMap(x, row));
  }
  function ended(r) {
    if (P()?.won) return;
    if (r.stuck >= 0) { play('lost', [1.9, 1.8, -18], { volume: 0.7 }); boTalks = 2; tell('Bo: "Stuck in the snow! Try another way around."', 4500, 'talk', m.driver); } else if (r.end > 0) { play('lost', [1.9, 1.8, -18], { volume: 0.7 }); boTalks = 2; tell(`Bo: "That would take us to ${['', 'the coal yard. It\'s closed, and it\'s dusty', 'the frozen lake. Pretty, but no', 'nowhere. I\'ve been. There\'s nothing there'][r.end]}."`, 5000, 'talk', m.driver); } else { play('good', null, { volume: 0.5 }); boTalks = 3; tell(D.SAY.route, 8000, 'talk', m.driver); }
  }

  // The country outside. Everything goes by the host's clock, so everybody sees the same sight at the same time
  function outside(dt, t, s, p, won) {
    const L = D.LOOP_SECONDS, going = Boolean(s.startedAt), T = going ? (G.now() - s.startedAt) / 1000 : t, far = T * D.SPEED, eye = G.eye();
    m.out.position.set(0, 0, 0); m.night.position.set(eye.x, eye.y - 1, eye.z);
    m.snowTex.offset.y = ((far / 10) % 1); m.tieTex.offset.y = (far / 4) % 1;
    const zone = 220; m.treeAt.forEach(([x, z0, k, a], i) => { const z = ((z0 * zone + far) % zone) - 145; quat.setFromAxisAngle(up, a); m.trees.setMatrixAt(i, mat4.compose(v1.set(x, -1.35, z), quat, v2.set(k, k * (0.9 + (i % 5) * 0.07), k))); }); m.trees.instanceMatrix.needsUpdate = true;
    quat.identity(); for (let i = 0; i < 10; i++) m.poles.setMatrixAt(i, mat4.compose(v1.set(6.2, -1.25, ((i * 22 + far) % 220) - 145), quat, v2.set(1, 1, 1))); m.poles.instanceMatrix.needsUpdate = true;
    { const q = m.flakes.geometry.attributes.position, a = q.array; m.flakes.from ??= a.slice(); const f = m.flakes.from; for (let i = 0; i < a.length; i += 3) { a[i + 1] = 7 - ((7 - f[i + 1] + t * (0.7 + (i % 9) * 0.08)) % 8.2); a[i + 2] = ((f[i + 2] + 45 + t * (D.SPEED * 0.8 + (i % 7) * 0.5)) % 90) - 45; } q.needsUpdate = true; m.flakes.material.opacity = 0.85 * (1 - clamp(dawn * 1.3 - 0.3)); }
    // the loop: 4 s after the start comes the tunnel, then the four sights
    const lt = (((T - 4) % L) + L) % L, near = (at) => { let d = lt - at; d = (((d + L / 2) % L) + L) % L - L / 2; return d; }, seat = 23;
    // (once the way is found there are no more tunnels: only the one that was already there goes by. Everybody sees that alike)
    const front = seat + near(0) * D.SPEED, lap = (x) => Math.round((x - 4) / L), found = p.routeAt ? (p.routeAt - s.startedAt) / 1000 : null;
    const last = found === null ? Infinity : (() => { const n = lap(found), at = seat + (found - 4 - n * L) * D.SPEED; return at - m.tunnelLong > 40 || at < -90 ? n - 1 : n; })(), noTunnel = won || lap(T) > last;
    m.tunnel.visible = going && !noTunnel && front > -150 && front - m.tunnelLong < 120; m.tunnel.position.z = front - m.tunnelLong / 2;
    const here = m.tunnel.visible && eye.z < front && eye.z > front - m.tunnelLong; if (here !== inTunnel) { inTunnel = here; if (here) play('tunnel', null, { volume: 0.8 }); } m.flakes.visible = !here;
    m.sights.forEach((g, i) => { const k = p.game.marks.indexOf(i), z = k < 0 || !going ? 1e4 : seat + near(D.LOOP.tunnel + D.LOOP.gap + D.LOOP.each * (k + 0.5)) * D.SPEED; g.visible = Math.abs(z - seat) < 105 && !(m.tunnel.visible && Math.abs(z - m.tunnel.position.z) < m.tunnelLong / 2 + 16); g.position.z = z; if (!g.visible) return; if (g.spin) { if (g.spin.axis === 'y') g.spin.rotation.y = t * 1.1; else g.spin.rotation.x = t * (g.cabins ? 0.35 : 0.9); } if (g.cabins) g.cabins.forEach((c) => { const a = c.a + t * 0.35; c.position.set(0, 7.8 + Math.cos(a) * 5.6, Math.sin(a) * 5.6); }); if (g.float) { g.float.position.y = 6.4 + Math.sin(t * 0.9) * 0.35; g.float.rotation.y = t * 0.2; } });
    // morning comes a little closer with every car, and all at once with the whistle
    const el = won ? (performance.now() - wonAt) / 1000 : 0; dawn = damp(dawn, won ? 0.42 + 0.58 * ease(clamp((el - 1.2) / 6)) : DAWN[carNow(p)], won ? 6 : 0.6, dt);
    for (const o of m.outs) o.mat.color.lerpColors(o.night, o.day, dawn); fog.color.lerpColors(NIGHT, DAY, ease(clamp(dawn))); m.dawn.value = clamp(dawn * 1.15); m.moon.material.opacity = 1 - clamp(dawn * 1.6);
    const rise = won ? ease(clamp((el - 1.6) / 7)) : 0; m.sun.position.y = -30 + rise * 47; m.disc.material.opacity = clamp(rise * 4); m.rays.material.opacity = rise * 0.75; m.rays.rotation.z = t * 0.03;
  }

  // ---------- The end of the line ----------
  const beats = new Set();
  function finale() {
    const el = (performance.now() - wonAt) / 1000, at = (k, sec, fn) => { if (el >= sec && !beats.has(k)) { beats.add(k); fn(el < sec + 5); } };
    if (el < 3.6) pull = Math.max(pull, el < 0.8 || (el > 0.95 && el < 3.4) ? 1 : 0);
    at('tune', 3.6, (live) => { if (live) play('finale', null, { volume: 0.75 }); }); at('end', 8.2, (live) => { if (live) { ladyTalks = 3; play('talk', null, { volume: 0.6 }); say(D.SAY.end, 6500); } });
  }

  // ---------- What the crosshair says ----------
  const shoesAt = (p, d) => p.shoes.indexOf(d);
  function prompt(obj) {
    const p = P(), u = obj.userData;
    if (!p) return '';
    const car = carNow(p);
    switch (u.id) {
      case 'note': return `E · ${D.NOTES[u.note].title}`;
      case 'quill': return 'E · Ask Mr. Quill for a hint (H)';
      case 'lady': return 'E · Say hello to Miss Finch';
      case 'driver': return 'E · Say hello to Bo, the engineer';
      case 'way': return [p.done.view, p.done.order, p.done.shoes][u.car] ? '' : ['Locked. It wants to see the right four pictures', 'Locked, until dinner is served', 'Locked, until everybody has the right shoes'][u.car];
      case 'dial': return `${u.dial + 1}: ${D.MARKS[p.dials[u.dial]].name}${p.done.view ? '' : ' · E next · Q back'}`;
      case 'dome': { const what = p.game.domes[u.dome], c = Math.floor(what / 3), d = D.DISHES[c][what % 3], on = p.picks[c] === what % 3, cost = D.money(p.game.prices[c][what % 3]); return !p.lifted[u.dome] ? (car === 1 ? 'E · Lift the dome' : 'A silver dome') : `${d.name[0].toUpperCase()}${d.name.slice(1)}, ${cost} (${D.COURSES[c]})${p.done.order ? '' : on ? ' · on the order · E take it off' : ' · E put it on the order'}`; }
      case 'bell': return p.done.order ? 'Dinner is served' : p.picks.some((d) => d === null) ? 'The kitchen\'s bell. First pick a soup, a main and a dessert' : `E · Ring for the kitchen (${D.money(total(p))})`;
      case 'rack': { const at = p.shoes[u.spot], q = D.PEOPLE[u.spot]; return at !== 'rack' ? '' : `${q.shoes[0].toUpperCase()}${q.shoes.slice(1)}${car === 2 && mine(p) < 0 ? ' · E take them' : ''}`; }
      case 'door': { const there = shoesAt(p, u.door), have = mine(p), n = `Number ${u.door + 1}`; if (p.done.shoes) return `${n}: ${D.PEOPLE[p.game.seat[u.door]].name}, fast asleep`; if (car < 2) return n; return have >= 0 ? (there >= 0 ? `${n} · E trade for the ${D.PEOPLE[there].shoes}` : `${n} · E leave the ${D.PEOPLE[have].shoes} here`) : there >= 0 ? `${n} · E take the ${D.PEOPLE[there].shoes}` : `${n}. No shoes here yet`; }
      case 'tile': return p.done.heron ? '' : 'E turn right · Q turn left';
      case 'lever': return `Lever ${u.lever + 1}: ${p.levers[u.lever] ? 'down, change tracks' : 'up, straight on'}${p.done.route ? '' : ' · E'}`;
      case 'go': return p.done.route ? 'The line is clear' : 'E · Send a little light along the line';
      case 'cord': return p.won ? '' : car === 5 ? 'E · Pull the whistle!' : 'The whistle. First: where are we going?';
    }
    return '';
  }

  // ---------- Pressing E ----------
  function interact(obj) {
    const p = P(), u = obj.userData;
    if (!p) return;
    switch (u.id) {
      case 'note': return G.openNote(u.note);
      case 'quill': talks = 1.5; play('talk', m.quill, { volume: 0.6 }); return G.openHints();
      case 'lady': ladyTalks = 2; play('talk', m.lady, { volume: 0.6 }); return say(p.done.order ? 'Miss Finch: "Best dinner of the year. Go on, the engine is that way!"' : p.done.view ? `Miss Finch: "I\'m starving! One soup, one main, one dessert. To the cent, please: my purse says ${D.money(p.game.bill)}."` : 'Miss Finch smiles and says nothing yet.', 5500);
      case 'driver': boTalks = 2; play('talk', m.driver, { volume: 0.6 }); return say(p.won ? 'Bo: "Would you look at that."' : p.done.route ? 'Bo: "The red cord. A good long pull!"' : 'Bo: "I only drive. Where the tracks go is up to those levers, and to you."', 5000);
      case 'dial': return p.done.view ? null : act('dial', { dial: u.dial, dir: 1 });
      case 'dome': return carNow(p) === 1 ? act('dome', { dome: u.dome }) : null;
      case 'bell': return p.done.order ? null : act('bell');
      case 'rack': return p.shoes[u.spot] === 'rack' && !p.done.shoes ? act('take-shoes', { pair: u.spot }) : null;
      case 'door': return p.done.shoes || carNow(p) !== 2 || (mine(p) < 0 && shoesAt(p, u.door) < 0) ? null : act('door', { door: u.door });
      case 'tile': return p.done.heron ? null : act('turn', { tile: u.tile, dir: 1 });
      case 'lever': return p.done.route ? null : act('lever', { lever: u.lever });
      case 'go': return p.done.route ? null : act('go');
      case 'cord': return p.won ? null : act('whistle');
    }
  }
  G.onReact((action, pay, r, own) => {
    if (action === 'bell' && (r.ok || r.reason === 'order-wrong')) { rung = 1; play('ding', D.BELL, { volume: 0.8 }); if (!r.ok && own && r.total !== undefined) say(`That comes to ${D.money(r.total)}. She has exactly ${D.money(P().game.bill)}.`, 5500); }
    if (!r.ok) return;
    if (action === 'dial') play('click', D.dialAt(pay.dial), { volume: 0.8 });
    if (action === 'dome') play(r.lifted ? 'lid' : 'pick', D.domeAt(pay.dome), { volume: 0.8 });
    if (action === 'take-shoes' || action === 'put-back') play('shoes', D.RACK, { volume: 0.7 });
    if (action === 'door') play('shoes', D.roomAt(pay.door), { volume: 0.9 });
    if (action === 'turn') play('tile', D.MOSAIC, { volume: 0.8 });
    if (action === 'lever') play('lever', D.leverAt(pay.lever), { volume: 0.8 });
    if (action === 'go') pressed = 1;
  });

  draw(createPuzzle(() => 0.42), true); G.redraw = (p) => draw(p, true);

  // ---------- HUD ----------
  function status(s) {
    const p = s.puzzle;
    if (p.won) return 'GOOD MORNING!';
    switch (carNow(p)) {
      case 0: return p.read.view ? 'Next: look left, then set the four dials by the door' : 'Next: read the brass plate by the left window';
      case 1: return !p.read.order ? 'Next: read Miss Finch\'s order, on her table' : p.picks.every((d) => d !== null) ? 'Next: ring the bell, or change the order' : 'Next: lift the domes and pick a soup, a main and a dessert';
      case 2: return p.read.log ? 'Next: bring every pair of shoes to its owner\'s door' : 'Next: read the night porter\'s book';
      case 3: return 'Next: turn the tiles until the heron is whole';
      case 4: return p.read.tracks ? 'Next: set the levers so the line ends at SUNRISE, then try it' : 'Next: read how the switches work, on the right';
      default: return 'Next: pull the red cord!';
    }
  }
  return {
    root, bounds, interactables, background: '#33457f', fog, intro: INTRO,
    named: { quill: m.quill, lady: m.lady, driver: m.driver }, lobbyView: { position: [0.9, 1.75, 27.2], lookAt: [-0.7, 1.4, 18] },
    help: 'WASD move · Shift sprint · Space jump · C crouch · E use · Q the other way, put back · B notebook · H hints · L guide lights · Enter chat · Esc menu',
    apply(next) { G.apply(next, { draw, changes, start: () => { loops.rails ??= audio.emitter('ns-rails', { volume: 0.55 }); loops.swing ??= audio.emitter('ns-swing', { position: [1.8, 1.2, 27.4], volume: 0.9 }); loops.snore ??= audio.emitter('ns-snore', { position: [-1.9, 0.9, 2.8], volume: 0.8 }); if (!P().done.view) setTimeout(() => { talks = 3; tell(D.SAY.start, 10000, 'talk', m.quill); }, 900); } }); },
    prompt, interact, release() {}, update,
    movers: () => (quill.way.length ? [{ x: quill.at[0], z: quill.at[2], r: 0.28, y1: 1.7 }] : []), // the steward on his way to his next post
    event(msg) { G.reacted(msg.action, msg.payload ?? {}, msg.result, false); if (msg.action === 'whistle') pull = 1; },
    key(e) {
      if (e.code === 'KeyQ' && P()) { const u = G.aimed(interactables)?.userData, p = P(); if (u?.id === 'dial' && !p.done.view) { act('dial', { dial: u.dial, dir: -1 }); return true; } if (u?.id === 'tile' && carNow(p) === 3) { act('turn', { tile: u.tile, dir: -1 }); return true; } if (mine() >= 0) { act('put-back'); return true; } return false; }
      return G.key(e);
    },
    hud(s) { const i = mine(s.puzzle); return { status: status(s), holding: `${i >= 0 ? `Carrying ${D.PEOPLE[i].shoes} · <kbd>Q</kbd> put them back · ` : ''}<kbd>H</kbd> hints · <kbd>B</kbd> notebook` }; },
    heldBy: (s, id) => { const i = holding(s.puzzle, id); return i < 0 ? null : m.shoes[i]; },
    playerTag: (pl) => { const p = G.state?.puzzle, i = p ? holding(p, pl.id) : -1; return i < 0 ? '' : ` · ${D.PEOPLE[i].shoes}`; },
    ending: (s) => G.card(s, { title: 'Next Stop, Sunrise', first: 'The sun came up right on time, which is to say: when you pulled the whistle.', clean: 'No dinner sent back, no shoes mixed up, no light lost in the snow. Miss Finch wants to know who you are.', helped: (n) => `Mr. Quill was asked ${n} time${n > 1 ? 's' : ''}. He loves being asked.`, alone: 'Mr. Quill wasn\'t asked once. He\'s a little hurt, and very proud.', extra: ['Miss Finch is already building next year\'s puzzles. She says they\'ll be harder. She says that every year.'] }),
    dispose() { for (const l of Object.values(loops)) l?.stop(); root.traverse((o) => { o.geometry?.dispose(); }); },
  };
}
