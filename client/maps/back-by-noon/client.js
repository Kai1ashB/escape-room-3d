// Back by Noon, the players' side: draws four years from the room's choices (data.js works out what became of them),
// walks you through the arches, and turns aiming and E into actions for the host (rules.js).
import * as THREE from 'three';
import { audio } from '../../audio.js';
import { modelForPlayer } from '../../character-models.js';
import { emoteById } from '../../emotes-data.js';
import { insideBox } from '../../movement-browser.js';
import { h, btn, small, paper, canvas, panels } from '../panel-kit.js';
import { buildWorld } from './world.js';
import { createTime } from './arches.js';
import { registerSounds } from './sounds.js';
import { B, Cy, S as Orb, T as Ring } from './shops.js';
import * as D from './data.js';
import * as T from './words.js';
import * as X from './textures.js';
import { availableHints, chain, createPuzzle, crew, kept, past, pathOpen, pearAlive, ready, settling, SHOT_MS, stageOf, strokeAt } from './rules.js';
import { INTRO } from './intro.js';

const { C } = X, H = Math.PI / 2, TAU = Math.PI * 2, { YEARS, OFF } = D, cap = (s) => s[0].toUpperCase() + s.slice(1);
const REASONS = {
  'too-far': 'Get a little closer.', 'already-done': 'That\'s done already.', bad: 'That won\'t work.', finished: 'It\'s past noon. Go and enjoy your town.', 'wrong-year': 'Not in this year.', dug: 'Nothing but a very nice hole.', locked: 'It\'s locked. The key was buried somewhere on this square.', nailed: 'The signs are nailed down until the Land Office wagon is open.', signed: 'Dot has signed. Hands off history now.', settling: 'Wait for the ripple to run through. Then you can change it again.',
  'hands-full': 'Your hands are full.', empty: 'Nothing here.', taken: 'Somebody else has it.', 'no-wheel': 'You need the surveyor\'s wheel for that.', 'from-edge': 'A path starts on the EDGE of the green.', same: '', gap: 'From plot to plot, never slantwise, and never twice over the same one.', 'no-chalk': 'The chalk\'s used up, and this isn\'t the tower door. Step back to roll some of it up.', full: 'Something from an earlier year is already in there.', stump: 'There\'s only a stump here. Pears need a nursery next door.', enough: 'Two buds a year, or it sulks. Put one back first.', 'out-of-reach': 'You can\'t reach that branch from here.',
  'no-camera': 'No photographer without a newspaper.', busy: 'Hold still! It\'s taking one already.', 'in-it': 'You\'re IN this picture. Somebody else has to press the button.', 'not-yet': 'Dot looks at the form, and at the square. "Not yet, honey."', striking: 'It\'s already striking!', 'no-hint': 'June has nothing more to say about that one.', 'unknown-action': '', tick: '',
};

export function createMap(ctx) {
  registerSounds(audio);
  const world = buildWorld(), { root, interactables, m, bounds } = world, Y = m.years, b0 = Y[0].b;
  const hemi = new THREE.HemisphereLight('#ffffff', '#888888', 1.4), sun = new THREE.DirectionalLight('#ffffff', 3); sun.castShadow = true; root.add(hemi, sun, sun.target);

  // ---------- State ----------
  let state = null, last = null, t = 0, lastTick = 0, wonAt = null, bookPage = 0, pulling = false, rollAt = 0, lastCell = -1, off = false, strokes = 0, shotK = '', wave = 0, yearSeen = null, flash = 0, photoKey = '';
  const shown = {}, told = {}, loops = {}, due = [0, 0, 0, 0], rip = [null, null, null, null], swing = [], heads = [];
  const P = () => state?.puzzle, me = () => ctx.selfId(), hostNow = () => ctx.hostNow?.() ?? Date.now(), eye = () => ctx.camera.position, V = (...a) => new THREE.Vector3(...a);
  const play = (name, where, opts = {}) => audio.play(`bn-${name}`, { position: where ? (Array.isArray(where) ? where : where.getWorldPosition(V()).toArray()) : undefined, ...opts });
  const nameOf = (id) => (id === me() ? 'You' : state?.players?.find((q) => q.id === id)?.name ?? 'Somebody'), room = () => ({ players: new Map((state?.players ?? []).map((q) => [q.id, q])), puzzle: P() });
  const say = (text, ms = 6000) => ctx.toast(text, ms), once = (key, value, fn) => { const k = JSON.stringify(value) ?? ''; if (shown[key] !== k) { shown[key] = k; fn(); return true; } return false; }, paint = (o, data) => (o.userData.tex ?? o.material.map).userData.redraw(data);
  const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt)), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), year = () => D.eraOf(eye().x), here = () => D.local(eye().toArray()), holds = (id = me()) => P()?.hold[id] ?? null;
  const ui = panels(ctx, P), solidChanged = () => ctx.emit?.('colliders-changed');
  document.fonts?.ready.then(() => { for (const k of Object.keys(shown)) delete shown[k]; drawAll(P() ?? last ?? LOBBY); }).catch(() => {});

  // What turns up around you isn't solid until you've stepped out of it
  const soft = new Set(), box3 = new THREE.Box3();
  const setSolid = (o, on) => { if (!on) { soft.delete(o); if (o.userData.collider || o.visible) { o.userData.collider = false; o.visible = false; solidChanged(); } return; } if (o.userData.collider && o.visible) return; o.visible = true; if (state) soft.add(o); else { o.userData.collider = true; solidChanged(); } };
  m.onToggle(setSolid);
  function soften() { let any = false; for (const o of soft) { box3.setFromObject(o); if (insideBox({ min: box3.min.toArray(), max: box3.max.toArray() })) continue; o.userData.collider = true; soft.delete(o); any = true; } if (any) solidChanged(); }

  // The keepsake of each trade, the things people carry, and a place under your feet in the pear
  const KEEP = [
    [[B(0.34, 0.03, 0.24), '#d9b26a', [0.1, 0.02, 0]], [Cy(0.022, 0.4), '#c98a45', [-0.24, 0.02, 0], [0, 0, H]]], [[Ring(0.12, 0.028, 18, Math.PI * 1.4), '#c9973a', [0, 0.03, 0], [-H, 0, 0.9]]], [[B(0.3, 0.02, 0.4), '#efe0bb', [0, 0.012, 0]], [B(0.24, 0.006, 0.06), '#2a2118', [0, 0.024, -0.12]], [B(0.24, 0.006, 0.16), '#8d8470', [0, 0.024, 0.04]]],
    [[Cy(0.09, 0.2, 0.09, 20), '#5f8a86', [0, 0.1, 0]], [Cy(0.095, 0.03, 0.095, 20), '#c9973a', [0, 0.205, 0]], [B(0.1, 0.1, 0.02), '#fbf3e0', [0, 0.1, 0.085]]], [[Ring(0.045, 0.014, 14), '#e0b23c', [-0.16, 0.02, 0.05], [H, 0, 0]], [Ring(0.045, 0.014, 14), '#e0b23c', [-0.16, 0.02, -0.05], [H, 0, 0]], [B(0.3, 0.014, 0.03), '#e8c55a', [0.02, 0.025, 0.012], [0, 0.18, 0]], [B(0.3, 0.014, 0.03), '#e8c55a', [0.02, 0.02, -0.012], [0, -0.18, 0]]], [[Orb(0.1), '#f0b43c', [0, 0.09, 0], null, [1.3, 0.85, 1]], [Orb(0.065), '#f0b43c', [0.11, 0.19, 0]], [B(0.06, 0.02, 0.05), '#e2583a', [0.19, 0.185, 0]], [Ring(0.03, 0.009, 12), '#c9973a', [-0.02, 0.1, 0.13]]],
  ].map((l) => b0.painted(l));
  const spare = new THREE.Group(); spare.visible = false; root.add(spare);
  const heldKeep = KEEP.map((o) => { const g = new THREE.Group(); g.add(o); g.userData.hold = [0.4, 0.5, 0]; spare.add(g); return g; }), heldSign = m.signTex.map((mat) => { const g = new THREE.Group(); b0.mesh(B(1.05, 0.82, 0.06), b0.M('#5e3c20'), [0, 0, 0], g); for (const s of [1, -1]) b0.mesh(new THREE.PlaneGeometry(1.01, 0.79), mat, [0, 0, s * 0.034], g, [0, s > 0 ? 0 : Math.PI, 0]); spare.add(g); return g; }), heldWheel = m.wheel.clone(); heldWheel.userData = { push: 0.72 }; spare.add(heldWheel);
  const keepMesh = [0, 1, 2].map((e) => { const o = new THREE.Mesh(KEEP[0].geometry, KEEP[0].material); o.castShadow = true; o.raycast = () => {}; Y[e].keeps.add(o); return o; });
  const perch = Y[3].gate(() => Y[3].solid([-0.42, -0.1, -0.3], [0.42, 0, 0.3])), perchBox = Y[3].bones.children.at(-1);
  const climbs = Array.from({ length: D.TREE.w * D.TREE.h }, (_, k) => { const [x, y] = D.twigAt(k), o = Y[3].b.hit([x - 0.27, y - 0.27, D.TREE.z - 0.1], [x + 0.27, y + 0.27, D.TREE.z + 0.08], 'climb', { c: k }, m.pears[3].hits); interactables.push(o); o.visible = false; return o; });
  const starGeo = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 + H, r = i % 2 ? 0.09 : 0.21; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }); })(), brass = b0.M('#f0b43c', { roughness: 0.35, metalness: 0.4, emissive: '#7a5000', emissiveIntensity: 0.4 }), paneMat = b0.M('#a9dce6', { roughness: 0.2, emissive: '#6fb4c4', emissiveIntensity: 0.35 });

  const time = createTime({ ctx, root, years: Y, sun, hemi });
  const reach = (e) => { const on = time.on; if (e === 3) return true; if (on.filter(Boolean).length >= 2) return true; return D.ARCHES.some((a, i) => on[i] && a.to[3] === e); };

  // ---------- Drawing the state ----------
  function apply(next) {
    state = next; const p = next.puzzle, q = last; last = JSON.parse(JSON.stringify(p));
    if (p.wave.n !== wave) { const fresh = q && p.wave.n > wave; wave = p.wave.n; if (fresh) { for (let e = p.wave.e + 1; e < 4; e++) { const d = 0.5 + (e - p.wave.e - 1) * 0.9; due[e] = t + d + 0.55; rip[e] = t + d; } play('ripple', null, { volume: year() > p.wave.e ? 0.7 : 0.3 }); if (p.wave.what === 'lots') say(year() === p.wave.e ? T.SAY.ripple : `Something in ${YEARS[p.wave.e]} just changed. Look around!`, 4500); } }
    draw(p); if (q) changes(q, p);
    if (next.startedAt && !told.start) { told.start = true; if (stageOf(p) === 'start') setTimeout(() => say(T.SAY.start, 10000), 900); }
    loops.day ??= audio.emitter('bn-day', { volume: 0.4 });
    ui.refresh();
  }
  const drawAll = (p) => { due.fill(0); draw(p); };
  const holderOf = (p, k) => Object.values(p.hold).find((x) => x.k === k);
  function draw(p) {
    const g = p.game, strike = p.noon.phase === 'strike' ? strokeAt(p.noon, hostNow()) : p.won ? 99 : 0;
    p.done.arch.forEach((on, a) => { time.on[a] = on && strike < D.DARK_AT[g.out.indexOf(a)]; });
    once('cards', [g.cards.cards], () => { g.cards.cards.forEach((c, i) => paint(m.rack[i], { card: c })); paint(m.timeline, { line: g.cards.line }); Y.forEach((y, e) => { const c = D.cardOf(g.cards.line, YEARS[e]); y.roof.color.set(D.TINTS[c[0]].hex).multiplyScalar(e === 3 ? 0.8 : 1); y.bench.color.set(D.TINTS[c[1]].hex).multiplyScalar(e === 3 ? 0.8 : 1); time.changed(e); }); });
    p.done.arch.forEach((on, a) => once(`frame${a}`, [on, g.cards.right], () => paint(m.frames[a], on ? { card: g.cards.cards[g.cards.right[D.cardYear(a)]] } : { card: null })));
    once('pearwall', [g.pear.marks, g.pear.panes], () => { for (const y of Y) { y.wall.clear(); for (const k of g.pear.marks) { const [x, yy] = D.twigAt(k); const o = b0.mesh(starGeo, brass, [x, yy, D.TREE.z - 0.1], y.wall); o.raycast = () => {}; } for (const k of g.pear.panes) { const [x, yy] = D.twigAt(k), a = b0.mesh(new THREE.CircleGeometry(0.25, 28), paneMat, [x, yy, D.TREE.z - 0.095], y.wall), r = b0.mesh(Ring(0.255, 0.035, 28), b0.M(C.cream), [x, yy, D.TREE.z - 0.09], y.wall), bar = b0.mesh(B(0.5, 0.025, 0.02), b0.M(C.cream), [x, yy, D.TREE.z - 0.085], y.wall), bar2 = b0.mesh(B(0.025, 0.5, 0.02), b0.M(C.cream), [x, yy, D.TREE.z - 0.085], y.wall); for (const o of [a, r, bar, bar2]) o.raycast = () => {}; } } });
    // 1907's odds and ends
    m.spots.forEach((s, i) => { const dug = p.dug.includes(i); s.mound.visible = !dug; s.hole.visible = dug; s.tin.visible = dug && i === g.key.spot; }); m.key.visible = !p.done.key; Y[0].lock.visible = !p.done.wagon;
    const wheeled = holderOf(p, 'wheel'); m.wheel.visible = m.wheelHit.visible = !wheeled; m.wheel.position.set(p.wheel[0], 0, p.wheel[1]); m.wheelHit.position.set(p.wheel[0], 0.65, p.wheel[1] + 0.1); once('wheelbox', wheeled ? null : p.wheel, () => { setSolid(m.wheelBox, false); if (!wheeled) { m.wheelBox.position.set(p.wheel[0], 0.63, p.wheel[1] + 0.07); setSolid(m.wheelBox, true); } }); m.grid.visible = !p.done.path && p.done.wagon;
    once('roll', p.roll, () => { Y[0].green.roll(p.roll); });
    once('years', [p.town, p.lots, p.cuts, p.path, p.keeps, p.photos, p.done.proof], () => { for (let e = 0; e < 4; e++) if (t >= due[e]) drawYear(e, p); });
    drawKeeps(p); photos(p); hands(p); perchBox.position.y = -50;
    const on = p.perch[me()]; if (on !== undefined) { const [x, y, z] = D.perchAt(on); perchBox.position.set(x, y - 0.06, z); perchBox.visible = true; perchBox.userData.collider = true; } once('perch', on ?? -1, solidChanged);
    { const open = p.done.wagon && D.openWay(past(p).ways, 'pear'), cells = open ? new Set(D.pears(p.cuts)[3].cells.map((c) => c[0])) : null; climbs.forEach((o, k) => { o.visible = Boolean(cells?.has(k)); }); }
  }
  // One year, as it is now
  function drawYear(e, p) {
    const { years, ways } = past(p), y = Y[e], lots = e ? years[e] : p.lots;
    lots.forEach((k, i) => { const s = y.kit.shops[i]; if (once(`shop${e}${i}`, k, () => s.set(k)) && k === -1 && state && year() === e) { const [x, , z] = here(); if (D.shopAt([x, 0, z]) === i) { const [a, c] = D.shopPoint(i, 0, 1.3); ctx.teleport([a + e * OFF, 0.02, c]); say('The shop closed forty years ago, all of a sudden. You find yourself outside.', 4500); } } });
    if (!e) p.lots.forEach((k, i) => { const s = m.signs[0][i]; s.swing.visible = k !== null; if (k !== null) for (const f of s.faces) f.material = m.signTex[k]; });
    once(`pear${e}`, [pearAlive(p, e), p.cuts.slice(0, e + 1)], () => drawPear(e, p)); const paper = D.PRESS_LOTS.some((i) => years[e][i] === D.PAPER); y.runs = paper; y.sheet.visible = paper;
    once(`green${e}`, [p.path, p.done.wagon], () => { y.green.set(p.path, p.game.green.things[e]); paint(m.plans[e], { year: YEARS[e], things: p.game.green.things[e], path: p.path }); }); void ways; time.changed(e);
  }
  function drawPear(e, p) {
    const y = Y[e], g = y.pear; for (const o of g.children) o.geometry.dispose(); g.clear(); const parts = [], z = D.TREE.z, wood = ['#7a5a40', '#6b4a33', '#5e4030', '#5a4234'][e];
    if (!pearAlive(p, e)) { parts.push([Cy(0.16, 0.34, 0.14, 12), '#6b4a33', [0, 0.28, z + 0.14]], [Cy(0.135, 0.02, 0.135, 12), '#d9b98c', [0, 0.46, z + 0.14]]); } else {
      const { cells } = D.pears(p.cuts)[e], tips = new Set(D.tipKeys(D.pears(p.cuts)[e])), thick = [0.03, 0.045, 0.055, 0.075][e];
      cells.forEach(([k, from], i) => { const [x, yy] = D.twigAt(k), [u, v] = from < 0 ? [x, 0.1] : D.twigAt(from), lo = 1 - 0.45 * (i / cells.length); parts.push([b0.rodGeo([u, v, z], [x, yy, z], thick * lo, 8), wood, [0, 0, 0]], [Orb(thick * lo * 1.05, 8), wood, [x, yy, z]]); const r = D.seeded(k * 97 + 11), n = e === 0 ? 2 : 3; for (let q = 0; q < n; q++) parts.push([Orb(0.085, 6), ['#5d9b4f', '#7ab05a', '#4a8a4f'][q % 3], [x + (r() - 0.5) * 0.42, yy + (r() - 0.5) * 0.36, z + 0.05 + r() * 0.08], [0, 0, r() * 3], [1.35, 0.65, 0.4]]); if (e === 3 && i % 4 === 1) parts.push([Orb(0.075, 10), '#d8c04a', [x + 0.12, yy - 0.16, z + 0.1], null, [0.9, 1.25, 0.9]], [Orb(0.045, 8), '#d8c04a', [x + 0.12, yy - 0.07, z + 0.1]]); if (e && e < 3 && i % 3 === 0) parts.push([Orb(0.05, 6), '#fff4f0', [x - 0.12, yy + 0.09, z + 0.1]]); });
      for (const k of tips) { const [x, yy] = D.twigAt(k), cut = p.cuts[e]?.includes(k); parts.push(cut ? [Cy(0.05, 0.03), '#f0dcb4', [x, yy, z + 0.07], [H, 0, 0]] : [Orb(0.075, 10), '#a8dc5a', [x, yy, z + 0.07]]); }
    }
    const o = b0.painted(parts); o.raycast = () => {}; g.add(o);
  }
  function drawKeeps(p) {
    const c = chain(p), lot = past(p).ways.four, live = c && past(p).ways.alive, now = live ? kept(p) : null;
    for (let e = 0; e < 4; e++) { const y = Y[e]; y.house.visible = Boolean(live); if (live) { const l = D.LOTS[lot]; y.house.position.set(l.x, 0, l.z); y.house.rotation.y = l.ry; y.keeps.position.copy(y.house.position); y.keeps.rotation.y = l.ry; } if (e === 3) continue; const o = keepMesh[e], held = Object.values(p.hold).some((q) => q.k === 'keep' && q.y === e), at = p.keeps[e]; o.visible = Boolean(live) && !held && at === null; if (live) { o.geometry = KEEP[c[e]].geometry; o.position.set(0, 0.95, D.COUNTER[1] + 0.05); } y.counter.visible = o.visible; }
    void now;
  }
  function hands(p) { const strike = p.noon.phase === 'strike', st = stageOf(p), left = strike || p.won ? 0 : st === 'noon' ? 1 + Math.min(4, p.noon.tries) : clamp(38 - p.clock * 1.5 - p.done.arch.filter(Boolean).length * 2, 4, 40), a = (-left / 60) * TAU; for (const set of m.hands) for (const [mm, hh] of set) { mm.rotation.z = -a; hh.rotation.z = -a / 12; } }

  // The photographs of 1907, 1947 and 1987, with you in them
  const plan = (e, p) => D.castOf([...(state?.players ?? []).map((q) => q.id)], e).map((id, i) => ({ id, spot: D.PHOTOS[e].spots[p.game.photos[e].spots[i]], pose: p.game.photos[e].poses[i] }));
  function photos(p) {
    const open = Boolean(state) && D.openWay(past(p).ways, 'promise');
    for (let e = 0; e < 3; e++) { const tr = m.tripods[e], up = open && !p.photos[e]; if (tr.g.visible !== up || shown[`tri${e}`] === undefined) { shown[`tri${e}`] = '1'; tr.set(up); } const n = up ? plan(e, p).map((q) => D.PHOTOS[e].spots.indexOf(q.spot)) : []; tr.xs.forEach((o, i) => { o.visible = n.includes(i); }); }
    const key = open ? JSON.stringify([(state.players ?? []).map((q) => [q.id, q.character, q.accessory, q.name]), p.game.photos, p.photos, p.town]) : ''; if (key !== photoKey) { photoKey = key; photoNext = 0; photoDue = t + 0.4; }
  }
  let photoDue = 0, photoNext = 0; // one at a time, a moment apart: each takes a while
  function takePhotos() {
    const p = P(), e = photoNext; photoDue = 0; if (!p) return; const open = D.openWay(past(p).ways, 'promise');
    photoNext = open ? (e + 1) % 3 : 0; if (!open) { for (const plate of m.plates) paint(plate, { image: null }); return; } if (photoNext) photoDue = t + 0.15;
    {
      const cast = plan(e, p), W = 660, HH = 458, dolls = cast.map((q) => { const o = modelForPlayer(state.players.find((x) => x.id === q.id), 'postcard'), [x, z] = q.spot, [cx, cz] = D.PHOTOS[e].from; o.group.position.set(x + e * OFF, 0, z); o.group.rotation.y = Math.atan2(-(cx - x), -(cz - z)); ctx.scene.add(o.group); o.update(0.016); o.emote(q.pose); const secs = emoteById(q.pose)?.seconds ?? 2; for (let i = 0; i < 12; i++) o.update((secs * 0.45) / 12); return o; });
      const away = [...ctx.others.values()].filter((o) => o.mesh.visible); for (const o of away) o.mesh.visible = false; const tr = m.tripods[e], was = tr.g.visible, gx = tr.xs.map((o) => o.visible); tr.g.visible = false; for (const o of tr.xs) o.visible = false; const grid = m.grid.visible; m.grid.visible = false;
      const { px, camera } = time.photograph(e, D.PHOTOS[e], W, HH); tr.g.visible = was; tr.xs.forEach((o, i) => { o.visible = gx[i]; }); m.grid.visible = grid; for (const o of away) o.mesh.visible = true; for (const o of dolls) { o.group.removeFromParent(); o.dispose(); }
      const cv = document.createElement('canvas'); cv.width = W; cv.height = HH; const c = cv.getContext('2d'), im = c.createImageData(W, HH), k = [0.86, 0.6, 0.38][e]; for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) { const a = ((HH - 1 - y) * W + x) * 4, i = (y * W + x) * 4, g = px[a] * 0.3 + px[a + 1] * 0.59 + px[a + 2] * 0.11, s = [Math.min(255, g * 1.12 + 14), g * 0.98 + 8, g * 0.78]; for (let q = 0; q < 3; q++) im.data[i + q] = px[a + q] * (1 - k) + s[q] * k; im.data[i + 3] = 255; } c.putImageData(im, 0, 0);
      const order = cast.map((q) => ({ q, x: V(q.spot[0] + e * OFF, 1, q.spot[1]).project(camera).x })).sort((a, b) => a.x - b.x); m.plates[e].userData.shot = cv; m.plates[e].userData.names = `From left: ${order.map(({ q }) => `${state.players.find((x) => x.id === q.id)?.name ?? '?'} (${T.POSING[q.pose]})`).join(', ')}.`; paint(m.plates[e], { image: cv, names: m.plates[e].userData.names, done: p.photos[e] });
    }
    time.changed(year());
  }

  // ---------- What's new ----------
  function changes(q, p) {
    p.done.arch.forEach((on, a) => { if (on && !q.done.arch[a]) { play('open', [D.ARCHES[a].at[0] + year() * OFF, 1.6, D.ARCHES[a].at[1]]); say(p.done.arch.filter(Boolean).length === 1 ? T.SAY.first : T.SAY.arch, 7000); } });
    if (p.done.wagon && !q.done.wagon) { play('lock', null, { volume: 0.7 }); say(T.SAY.wagon, 8000); } if (p.done.key && !q.done.key) say(T.SAY.key, 8000);
    if (p.path && JSON.stringify(p.path) !== JSON.stringify(q.path)) { play('good', null, { volume: 0.5 }); const shut = [1, 2, 3].filter((e) => !pathOpen(p, e)); say(shut.length ? `${T.SAY.half} Something\'s in the way in ${T.list(shut.map((e) => YEARS[e]))}.` : T.SAY.path, 7000); }
    if (p.done.proof && !q.done.proof) { play('good'); say(p.done.path ? T.SAY.proof : T.SAY.proofNoPath, 9000); }
    if (p.route === null) { const c = chain(p); if (c && D.allKept(c, p.game.town.habits, p.keeps) && JSON.stringify(q.keeps) !== JSON.stringify(p.keeps)) say(T.SAY.kept, 7000); }
    if (p.news.n !== q.news.n) { const n = p.news, mine = n.by === me();
      if (n.k === 'stayed' && mine) { play('no', null, { volume: 0.4 }); say(T.SAY.stayed, 5000); } if (n.k === 'champ') { play('good'); say(T.SAY.champ, 8000); } if (n.k === 'noon') setTimeout(() => say(T.SAY.noon, 9000), p.done.proof && !q.done.proof ? 6500 : 0);
      if (n.k === 'photo') { flash = 1; play('good'); say(p.photos.every(Boolean) ? T.SAY.photos : T.SAY.photo, 7000); } if (n.k === 'blurry') { flash = 1; play('no', null, { volume: 0.5 }); const off = p.last?.got.filter((x) => !x.there || !x.pose).map((x) => `${nameOf(x.id)}: ${!x.there ? 'not on the right spot' : 'not doing what they did'}`) ?? []; say(`${T.SAY.blurry} ${off.join('. ')}.`, 7000); }
      if (n.k === 'rung') { play('bong', null, { volume: 0.8 }); const e = p.noon.rung.length - 1; if (p.noon.phase !== 'strike') say(`${YEARS[Math.max(0, e)]} has rung. Now ${YEARS[e + 1]}, before it fades!`, 4000); else say('TWELVE STROKES. Everybody home to 2027!', 6000); } if (n.k === 'faded' || n.k === 'order' || n.k === 'late') { play('no', null, { volume: 0.6 }); say(T.SAY[n.k], 7000); }
      if (n.k === 'win') { play('finale'); }
    }
  }

  // ---------- Looking at things ----------
  const wait = (k) => { const s = Math.ceil(((P()?.jam[k] ?? 0) - hostNow()) / 1000); return s > 0 ? ` (in ${s} s)` : ''; };
  function prompt(obj) {
    const p = P(); if (!p) return ''; const u = obj.userData, q = holds(), e = year(), st = stageOf(p);
    switch (u.id) {
      case 'note': return `E · ${T.NOTES[u.note].title}`; case 'rack': return 'E · Eight old postcards'; case 'plan': return `E · The garden club's plan of the green, ${YEARS[u.e]}`; case 'page': return `E · Front page, May 15, ${YEARS[u.i]}`;
      case 'frame': return p.done.arch[u.a] ? `May 15, ${YEARS[D.cardYear(u.a)]}` : `E · Which card is ${YEARS[D.cardYear(u.a)]}?${wait('card')}`;
      case 'dig': return p.done.key ? (u.i === p.game.key.spot ? 'Where Pip buried it' : '') : p.dug.includes(u.i) ? 'Dug that one' : `E · Dig here${wait('dig')}`; case 'wagon': return p.done.wagon ? 'The Land Office is open' : p.done.key ? 'E · Unlock the Land Office wagon' : 'A brass padlock. The key\'s been missing since 1907';
      case 'sign': { const t0 = p.lots[u.k], lot = `lot ${u.k + 1}`, own = q?.k === 'sign' ? D.TRADES[q.t].names[0] : null; if (!p.done.wagon) return `${cap(lot)}: ${D.TRADES[t0]?.names[0] ?? 'empty'}`; if (p.done.proof) return ''; if (settling(p, hostNow()) && p.wave.e === 0) return 'The ripple is still running'; return own ? `E · Hang the ${own} sign on ${lot}${t0 === null ? '' : `, and take ${D.TRADES[t0].names[0]}`}` : q ? '' : t0 === null ? `${cap(lot)} has no sign` : `E · Take the ${D.TRADES[t0].names[0]} sign off ${lot}`; }
      case 'wheel': return p.done.wagon ? (st === 'noon' ? '' : 'E · Take the surveyor\'s wheel') : 'The surveyor\'s wheel, chained to a locked wagon'; case 'ask': return `E · Talk to ${T.speaker(u.e)}`; case 'dot': return p.done.proof ? 'Dot, on her break' : 'E · Dot, County Paving';
      case 'keeper': return `E · ${D.TRADES[u.e ? past(p).years[u.e][u.k] : p.lots[u.k]]?.names[u.e] ?? 'Hello'}`; case 'counter': return q ? '' : `E · Take ${D.KEEPSAKES[chain(p)?.[u.e] ?? 0]}`;
      case 'place': { const name = D.PLACES[u.i].name; if (q?.k === 'keep' && q.y === u.e) return `E · Hide it: ${name}`; return `E · Look: ${name}`; }
      case 'pear': return !pearAlive(p, u.e) ? 'Only a stump. A pear needs a nursery next door' : u.e < 3 ? (p.done.wagon && !p.done.proof ? 'E · Pruning shears' : 'The pear') : D.openWay(past(p).ways, 'pear') ? 'Aim at a branch to climb it' : 'E · The pear';
      case 'climb': { const from = p.perch[me()] ?? null; return from === u.c ? 'You\'re sitting here' : D.canReach(D.pears(p.cuts)[3].cells, from, u.c) ? `E · Climb here${p.game.pear.marks.includes(u.c) ? ' (a brass star!)' : ''}` : 'Out of reach'; }
      case 'camera': return p.shot ? 'Smile!' : D.castOf((state.players ?? []).map((x) => x.id), u.e).includes(me()) ? 'You\'re in this one. Somebody else takes it' : `E · Take the picture${wait('photo')}`; case 'rope': return p.noon.phase === 'strike' ? '' : 'Hold E · The bell rope';
    }
    void e; return '';
  }

  async function act(action, payload) { const res = await ctx.request(action, payload); react(action, payload ?? {}, res, null); return res; }
  function interact(obj) {
    const p = P(); if (!p) return; const u = obj.userData, q = holds();
    switch (u.id) {
      case 'note': act('read', { note: u.note }); play('page'); return openNote(u.note); case 'rack': act('read', { note: 'rack' }); play('page'); return openRack(); case 'plan': play('page'); return openPlan(u.e); case 'page': play('page'); return openPage(u.i); case 'frame': return p.done.arch[u.a] ? null : openFrame(u.a);
      case 'dig': return p.done.key ? null : act('dig', { i: u.i }); case 'wagon': return p.done.wagon ? null : act('wagon'); case 'sign': return act('sign', { k: u.k }); case 'wheel': return act('wheel');
      case 'ask': play('talk', obj, { rate: [1.35, 0.95, 0.85, 1.1][u.e] }); return openAsk(u.e); case 'dot': play('talk', obj, { rate: 0.9 }); act('read', { note: 'form' }); return openForm(); case 'keeper': play('talk', obj, { rate: 0.85 + ((u.k * 7) % 5) * 0.08 }); return openKeeper(u.k);
      case 'counter': return act('keepsake'); case 'place': return usePlace(u.i, u.e, q); case 'pear': return u.e < 3 && pearAlive(p, u.e) ? (p.done.wagon ? openPear(u.e) : say('Nice little tree. Leave it alone until you know what you\'re doing.', 3500)) : u.e === 3 && pearAlive(p, 3) ? openPear(3) : null;
      case 'climb': return act('climb', { c: u.c }); case 'camera': return act('shoot'); case 'rope': pulling = true; play('rope', obj); return act('rope-start');
    }
  }
  function usePlace(i, e, q) {
    const p = P(); if (q?.k === 'keep' && q.y === e) return act('hide', { place: i }); const now = kept(p)?.[e] ?? [], k = now.findIndex((v, y) => v === i && y <= e); play('click');
    if (k < 0) return say(`Nothing ${D.PLACES[i].name.startsWith('the') ? 'in ' : ''}${D.PLACES[i].name} but dust.`, 3000); const what = D.KEEPSAKES[chain(p)[k]];
    if (k === e && e < 3 && !p.done.proof) return act('keepsake'); say(`${cap(what)}, from ${YEARS[k]}! Best leave it where it is.`, 4000);
  }

  // What everybody sees and hears when someone does something. by: who did it (null: I did)
  function react(action, payload, r, by) {
    if (!r) return; const mine = by === null, who = mine ? null : ctx.others.get(by)?.mesh ?? null;
    if (!r.ok) {
      if (r.reason === 'wrong-card') { play('no', null, { volume: 0.5 }); return say(`The arch hums a little, and stops. That isn't ${YEARS[D.cardYear(payload.a)]}. (It needs ${r.wait} seconds to forget that.)`, 6000); }
      if (r.reason === 'wrong-spot') { play('dig', who); return mine ? say(`A hole. A very nice one. No key. (Your back needs ${r.wait} seconds.)`, 5000) : null; }
      if (!mine || ['tick', 'rope-stop'].includes(action)) return; if (action === 'roll' && ['same', 'too-far', 'bad'].includes(r.reason)) return;
      const text = r.reason === 'jammed' ? `Give it ${r.wait} more second${r.wait === 1 ? '' : 's'}.` : r.reason === 'enough' ? REASONS.enough : REASONS[r.reason]; if (text) { play('no', null, { volume: 0.35 }); say(text, 3600); } return;
    }
    switch (action) {
      case 'dig': play('dig', who); setTimeout(() => play('tin', who), 700); break; case 'sign': play('sign', who, { volume: 0.7 }); break; case 'wheel': play('roll', who); if (mine && !told.wheel) { told.wheel = true; say('Walk. Start on the edge of the green, finish at the tower door (E7). Q puts it down.', 6000); } break; case 'drop': play(r.k === 'sign' ? 'sign' : 'click', who, { volume: 0.6 }); if (mine) say({ wheel: (r.home ? 'It rolls back to the wagon, out of everybody\'s way.' : 'Down it goes.') + (r.wiped ? ' The chalk\'s wiped off.' : ''), sign: 'Back where it hung.', keep: 'Back on the counter.' }[r.k], 2500); break; case 'roll': play('roll', who, { volume: 0.5, rate: r.back ? 0.8 : 1 }); break;
      case 'keepsake': play('click', who); break; case 'hide': play('leaf', who); if (mine) say(`Hidden. ${YEARS[r.y]} won't be the problem.`, 3500); break; case 'snip': play('snip', who); break; case 'climb': play('leaf', who); if (mine) ctx.teleport([r.at[0] + 3 * OFF, r.at[1], r.at[2]]); break;
      case 'shoot': say(mine ? 'Everybody hold it...' : `${nameOf(by)} is taking the picture! Poses, everybody!`, 3500); break; case 'read': if (mine && r.fresh) say('Copied into the notebook (B) for everybody.', 2500); break; case 'ask': case 'keeper': if (mine && (r.fresh === true || r.fresh?.length)) say('That\'s in the notebook now (B).', 2500); break;
    }
  }

  // ---------- Panels ----------
  const px2 = (c) => { c.style.cssText += ';max-height:72vh'; return c; };
  function openNote(id) {
    const n = T.NOTES[id]; if (id === 'timeline') return ui.open(n.title, (b, p) => b.append(px2(canvas(1240, 700, (c, w, hh) => X.timeline(c, w, hh, { line: p.game.cards.line }))), small('Everything stays as it is until the next year on the line.')), { wide: true });
    ui.open(n.title, (b, p) => b.append(paper(noteText(id, p))), { watch: (p) => [p.done.key, p.path] });
  }
  const noteText = (id, p) => ({ timeline: () => T.timelineText(p.game), rack: () => p.game.cards.cards.map((c, i) => `${i + 1}  ${T.cardText(c)}`).join('\n'), case: () => T.caseText(p), wheel: () => T.wheelText(p.game), bell: () => T.bellText(p.game, (state?.players?.length ?? 1) >= 6), form: () => D.WAYS.map((w) => `${T.WAY_NAMES[w].toUpperCase()}\n${T.WAY_TEXT[w]}`).join('\n\n') }[id]?.() ?? T.NOTES[id].text);
  const cardEl = (g, i) => canvas(400, 260, (c, w, hh) => X.postcard(c, w, hh, g.cards.cards[i], i), 24);
  function openRack() { ui.open('Eight old postcards', (b, p) => b.append(h('div', { class: 'bn-cards' }, ...p.game.cards.cards.map((c, i) => h('figure', {}, cardEl(p.game, i), `Card ${i + 1}`))), small('Look at the tower roof, the benches, the lamps, and the corner by the road.')), { wide: true }); }
  function openFrame(a) {
    const y = YEARS[D.cardYear(a)]; let cool = null;
    ui.open(`The square, May 15, ${y}`, (b, p) => { cool = h('p', { class: 'note', textContent: `Show it what the square looked like in ${y}, and it will remember.` }); b.append(cool, h('div', { class: 'bn-cards' }, ...p.game.cards.cards.map((c, i) => h('button', { type: 'button', on: { click: () => act('card', { a, c: i }) } }, cardEl(p.game, i), `Card ${i + 1}`)))); }, { wide: true, shut: (p) => p.done.arch[a], live: () => { const w = wait('card'); if (cool) cool.textContent = w ? `The arch is still humming${w}.` : `Show it what the square looked like in ${y}, and it will remember.`; } });
  }
  function openPlan(e) { ui.open(`The green, ${YEARS[e]}`, (b, p) => b.append(px2(canvas(760, 820, (c, w, hh) => X.greenPlan(c, w, hh, { year: YEARS[e], things: p.game.green.things[e], path: p.path }))), small(e === 0 ? 'Open lawn, for now.' : 'Red plots have something standing on them that year.')), { watch: (p) => [p.path], onKey: null }); }
  function openPage(i) {
    ui.open(`The Noon Reader, May 15, ${YEARS[i]}`, (b, p) => {
      const o = m.plates[i].userData, open = D.openWay(past(p).ways, 'promise') && o.shot, page = canvas(900, 1220, (c, w, hh) => X.frontPage(i)(c, w, hh, { image: open ? o.shot : null, names: open ? o.names : '', done: p.photos[i] }));
      if (!open) return b.append(px2(page), small('There\'s an empty box where the picture should be. The Reader has to be next door to its press in all four years.'));
      b.append(h('div', { class: 'bn-page' }, page, h('figure', {}, canvas(o.shot.width, o.shot.height, (c) => c.drawImage(o.shot, 0, 0)), h('figcaption', { textContent: o.names }), h('p', { textContent: p.photos[i] ? 'It\'s true now. That was you.' : `Be in ${YEARS[i]}, on the chalk crosses, each where the picture has you, doing what it says (keys 1 to 8). Somebody who isn't in it presses the button.` }))));
    }, { wide: true, watch: (p) => [p.photos, D.openWay(past(p).ways, 'promise'), photoKey, photoDue === 0] });
  }
  function openAsk(e) { let list = T.askText(P(), e); act('ask'); ui.open(T.speaker(e), (b, p) => { list = T.askText(p, e); b.append(h('div', { class: 'paper bn-says' }, ...list.map((x) => h('p', { textContent: x })))); }, { watch: (p) => [p.town, p.done.key, p.done.wagon, p.path] }); }
  function openKeeper(k) { const e = year(), p = P(), t0 = e ? past(p).years[e][k] : p.lots[k]; if (t0 === null || t0 < 0) return; act('keeper', { k }); ui.open(D.TRADES[t0].names[e], (b, q) => b.append(paper(T.keeperText(t0, k, e, q.game)))); }
  function openForm() {
    const n = (told.dot = ((told.dot ?? -1) + 1) % T.DOT.length);
    ui.open('Form 12-N: Objections to Paving', (b, p) => {
      const { ways } = past(p); b.append(h('div', { class: 'paper', textContent: p.done.proof ? 'Dot has signed. "Valid from noon. So let\'s hear it."' : T.DOT[n] }), h('p', { class: 'note', textContent: `Shops open in 2027: ${ways.open} of 8 (the county wants ${D.ALIVE}). And ONE of these:` }));
      for (const w of D.WAYS) { const open = D.openWay(ways, w), ok = ready(p, w), done = p.route === w, todo = done ? 'Ticked, signed, stamped.' : ok ? 'It\'s all there.' : !open ? 'Not this town. Not yet.' : { four: 'The building is right. Now the keepsakes: 1907, 1947 and 1987, still in the house today.', promise: `The paper's next to its press. Pictures: ${p.photos.filter(Boolean).length} of 3.`, pear: 'The pear\'s alive. Now it has to reach three stars, miss two windows, and carry you.' }[w];
        b.append(h('div', { class: `bn-box${open || done ? ' on' : ''}` }, h('i', { textContent: done ? 'X' : '' }), h('b', { textContent: T.WAY_NAMES[w] }), h('span'), h('p', { textContent: T.WAY_TEXT[w] }), h('div', { class: 'todo', textContent: todo }), ok && !p.done.proof ? btn('Show Dot', () => act('form', { way: w }), 'primary') : null)); }
    }, { wide: true, watch: (p) => [p.town, p.keeps, p.photos, p.champ, p.route] });
  }
  function openPear(e) {
    ui.open(`The pear, ${YEARS[e]}`, (b, p) => {
      const all = D.pears(p.cuts), tree = all[e], tips = e < 3 ? D.tipKeys(tree) : []; let at = null; const cv = px2(canvas(900, 790, (c, w, hh) => { at = X.pearPlan(c, w, hh, { tree, tips, cuts: p.cuts[e] ?? [], marks: p.game.pear.marks, panes: p.game.pear.panes }); }));
      cv.addEventListener('click', (ev) => { const r = cv.getBoundingClientRect(), x = ((ev.clientX - r.left) * 900) / r.width, y = ((ev.clientY - r.top) * 790) / r.height, k = tips.map((c) => [Math.hypot(at.at(c)[0] - x, at.at(c)[1] - y), c]).sort((a, c) => a[0] - c[0])[0]; if (k && k[0] < at.s * 0.62) act('snip', { c: k[1] }); });
      b.append(h('div', { class: 'bn-tree' }, cv), small(e < 3 ? `Click a green bud to snip it, and again to change your mind. ${p.cuts[e].length} of ${D.SNIPS} snipped this year. What it does, you'll see in ${YEARS[e + 1]}.` : 'Every branch has to reach a star, and no branch may cross a round window. Then climb it: three of you, on the three stars.'));
    }, { wide: true, watch: (p) => [p.cuts, pearAlive(p, e)], shut: (p) => !pearAlive(p, e) });
  }
  // The notebook: what you've read, what you've seen, what people told you
  function pages(p) {
    const out = [], v = past(p), row = (k) => h('tr', {}, h('th', { textContent: String(k + 1) }), ...YEARS.map((_, e) => { const known = e === 0 || p.known[e] === p.version, x = v.years[e][k]; return h('td', { class: !known ? 'old' : x < 0 ? 'gone' : '', textContent: !known ? '?' : x < 0 ? '(closed)' : D.TRADES[x].names[e === 0 ? 0 : e] }); }));
    if (p.done.wagon) out.push(['The town', (b) => { b.append(h('table', { class: 'bn-town' }, h('tr', {}, h('th', { textContent: 'Lot' }), ...YEARS.map((y) => h('th', { textContent: String(y) }))), ...Array.from({ length: 8 }, (_, k) => row(k)))); if (p.known.some((n, e) => e && n !== p.version)) b.append(small('A question mark: history has changed since anybody was there. Go and look (or use the glass in that year).')); }]);
    const facts = Object.keys(p.facts); if (facts.length || p.done.wagon) out.push(['Neighbors', (b) => b.append(paper(facts.length ? facts.map((k) => T.ruleText(k, p.game.town.rules)).join('\n') : 'Nobody has told you anything about the neighbors yet. Pip and June saw it all.'))]);
    const hab = Object.keys(p.habits).map(Number); if (hab.length) out.push(['Moving in', (b) => b.append(paper(hab.map((k) => `A new owner of ${T.TRADEN?.[k] ?? D.TRADE[k]} ${T.HABIT(p.game.town.habits[k]).replace('threw out', 'throws out').replace('and moved', 'and moves').replace('what was in', 'what is in').replace('whatever was in', 'whatever is in')}.`).join('\n\n')))]);
    const keys = [1, 2, 3].filter((e) => p.heard[`key${e}`]); if (keys.length) out.push(['The key', (b) => b.append(paper(`Where Pip buried it:\n\n${keys.flatMap((e) => p.game.key.say[e - 1].map((f) => `${T.speaker(e)}: ${T.factText(f)}`)).join('\n')}`))]);
    for (const id of Object.keys(T.NOTES)) if (p.read[id]) out.push([T.NOTES[id].title, (b) => { b.append(id === 'timeline' ? px2(canvas(1240, 700, (c, w, hh) => X.timeline(c, w, hh, { line: p.game.cards.line }))) : id === 'rack' ? h('div', { class: 'bn-cards' }, ...p.game.cards.cards.map((c, i) => h('figure', {}, cardEl(p.game, i), `Card ${i + 1}`))) : paper(noteText(id, p)), small(T.NOTES[id].where)); }]);
    return out;
  }
  function openBook() {
    let body = null; const redo = () => { const p = P(), list = pages(p); bookPage = list.length ? ((bookPage % list.length) + list.length) % list.length : 0; body.replaceChildren(); if (!list.length) return body.append(paper('Nothing in it yet. What you read ends up here, for everybody.')); body.append(h('div', { class: 'keys', style: 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px' }, ...list.map(([n], i) => btn(n, () => { bookPage = i; redo(); }, i === bookPage ? 'on' : '', { style: 'width:auto;margin:0;padding:5px 11px;font-size:14px' })))); list[bookPage][1](body); };
    play('page'); ui.open('The notebook', (b) => { body = h('div'); b.append(body); redo(); }, { wide: true, watch: (p) => [p.read, p.town, p.known, p.facts, p.habits, p.heard], onKey: (e) => { if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') { bookPage += e.code === 'ArrowRight' ? 1 : -1; redo(); return true; } return false; } });
  }
  function openHints() {
    let text = 'June, on the phone: "Historical Society, this is the whole Society speaking. What are you stuck on? I\'ll start small."'; play('talk', null, { rate: 1.1 });
    const said = ctx.draft('hints', { text: '' }, () => { text = said.v.text; const el = document.querySelector('#panel-body .screen-text'); if (el) el.textContent = text; });
    if (said.v.text) text = said.v.text;
    ui.open('Ask the Society', (b, p) => {
      const ids = availableHints(p), out = h('div', { class: 'screen-text', textContent: text }), name = (id) => T.HINTS.find((q) => q.id === id).name, put = (id, n) => { text = `${name(id)} · ${n}/3\n${T.hintText(P(), id, n, state.players)}`; const el = document.querySelector('#panel-body .screen-text') ?? out; el.textContent = text; };
      b.append(out, h('div', { class: 'list' }, ...ids.map((id) => { const used = p.hints[id] ?? 0; return h('button', { type: 'button', on: { click: () => { if (used >= 3) return put(id, 3); act('hint', { puzzle: id }).then((r) => { if (r?.ok) { play('talk', null, { rate: 1.1 }); said.set({ text: `${name(id)} · ${r.level}/3\n${T.hintText(P(), id, r.level, state.players)}` }); } }); } } }, name(id), h('small', { textContent: used ? `${used} of 3 asked${used < 3 ? ' · press for the next' : ''}` : 'Not asked yet' })); })));
      if (ids.some((id) => p.hints[id])) b.append(h('div', { style: 'margin-top:10px' }, ...ids.flatMap((id) => Array.from({ length: p.hints[id] ?? 0 }, (_, i) => btn(`${name(id)} ${i + 1}`, () => put(id, i + 1))))));
    }, { wide: true, watch: (p) => [p.hints, availableHints(p)] });
  }

  // ---------- The looking glass ----------
  const ring = h('div', { id: 'bn-glass', hidden: true }, h('span')); document.body.append(ring);
  const nextYear = (from) => { for (let i = 1; i <= 4; i++) { const e = (from + i) % 4; if (e !== year() && reach(e)) return e; } return -1; };
  function glass(on) { if (on) { let e = time.glass.year; if (e === year() || !reach(e)) e = nextYear(e); if (e < 0) { play('no', null, { volume: 0.3 }); return say('Only fog. The glass can\'t find another year until an arch remembers one.', 4000); } time.glass.year = e; play('click'); } time.glass.on = on; }

  // ---------- Every frame ----------
  function update(dt) {
    t = ctx.time?.(dt) ?? t + dt; time.tick(dt, t); const p = P(), now = hostNow();
    if (!p) { time.view; for (const y of Y) if (y.runs) y.fly.rotation.x += dt * 5; return; }
    if (t - lastTick > 0.25) { lastTick = t; ctx.request('tick').catch?.(() => {}); }
    const went = time.crossed(eye()); if (went) { ctx.shift([went.dx, 0, 0]); play('cross'); if (time.glass.on && time.glass.year === went.to) glass(false); say(`May 15, ${YEARS[went.to]}`, 2200); if (pulling) release(); }
    time.follow(ctx.others); soften(); const e = year(), [x, , z] = here();
    for (let i = 0; i < 4; i++) { if (due[i] && t >= due[i]) { due[i] = 0; drawYear(i, p); ui.refresh(); } const r = m.ripples[i]; if (rip[i] !== null) { const k = (t - rip[i]) / 1.5; r.visible = k > 0 && k < 1; if (r.visible) { const s = 2 + k * 30; r.scale.set(s, 1, s); r.material.opacity = 0.5 * (1 - k); } if (k >= 1) rip[i] = null; } }
    if (yearSeen !== e) { yearSeen = e; if (time.glass.on && time.glass.year === e) glass(false); }
    if (photoDue && t > photoDue) takePhotos();
    // the wheel paves what you walk over
    if (holds()?.k === 'wheel' && e === 0) { const c = D.cellAt(x, z); if (c >= 0 && !D.isTower(c) && (off || c !== p.roll.at(-1)) && (c !== lastCell || t - rollAt > 1.2)) { const [cx, cz] = D.cellMid(c); if (Math.max(Math.abs(cx - x), Math.abs(cz - z)) < 0.56 && t - rollAt > 0.12 && (p.roll.length || D.isEdge(c) || t - rollAt > 3)) { lastCell = c; rollAt = t; act('roll', off ? { c, fresh: true } : { c }); off = false; } } if (c < 0) lastCell = -1; if (Math.max(Math.abs(x), Math.abs(z)) > (D.SIDE * D.CELL) / 2 + 0.4) off = p.roll.length > 0; }
    // Say cheese
    if (p.shot) { const n = Math.ceil((p.shot.at + SHOT_MS - now) / 1000), k = `${p.shot.at}|${n}`; if (k !== shotK && n > 0) { shotK = k; play('tick'); } } else if (shotK) { shotK = ''; play('shutter'); }
    // Twelve strokes
    if (p.noon.phase === 'strike') { const n = strokeAt(p.noon, now); if (n !== strokes) { strokes = n; if (n > 1) play('bong', null, { volume: 0.75 }); draw(p); const i = D.DARK_AT.indexOf(n); if (i >= 0 && i < 2) say(`${cap(T.archName(p.game.out[i]))} goes dark!`, 3500); } } else if (strokes) { strokes = 0; draw(p); }
    if (p.won && wonAt === null) { wonAt = t; draw(p); }
    // small lives
    const ringing = p.noon.phase === 'strike' || (p.noon.rung.length && now - p.noon.rung.at(-1) < 4000); for (const y of Y) { y.bell.rotation.x = damp(y.bell.rotation.x, ringing ? Math.sin(t * 4.2) * 0.5 : 0, 6, dt); const tug = Object.values(p.pull).some((q) => q.e === y.e); y.rope.position.y = damp(y.rope.position.y, tug ? -0.28 + Math.sin(t * 5) * 0.12 : 0, 9, dt); if (!y.runs) { const q = y.fly.rotation.x; y.fly.rotation.x = damp(q, Math.round(q / (TAU / 6)) * (TAU / 6), 6, dt); } else if (y.e === e) { y.fly.rotation.x = (t * 5) % TAU; y.rolls.forEach((o, i) => { o.rotation.x = ((i % 2 ? -4 : 4) * t) % TAU; }); y.sheet.position.z = -1.35 + ((t * 0.7) % 1) * 0.5; } }
    const face = (o, q = 0.9) => { const w = o.getWorldPosition(V()), head = o.userData.head; if (!head) return; const who = ctx.nearest?.(w.x, w.z) ?? eye(), dx = who.x - w.x, dz = who.z - w.z, near = Math.hypot(dx, dz) < 5; let a = near ? Math.atan2(dx, dz) - (o.userData.ry ??= (() => { const v = o.getWorldDirection(V()); return Math.atan2(v.x, v.z); })()) : 0; a -= TAU * Math.round(a / TAU); head.rotation.y = damp(head.rotation.y, clamp(a, -q, q), 5, dt); head.rotation.x = Math.sin(t * 1.3 + w.x) * 0.03; };
    face(m.people[e], 1.1); if (e === 3) face(m.dot, 1.1); for (const s of Y[e].kit.shops) if (s.who && s.trade >= 0) face(s.who); if (!e) m.signs[0].forEach((s, i) => { s.swing.rotation.x = Math.sin(t * 1.1 + i) * 0.035; }); if (e === 3) m.rackG.rotation.y = t * 0.12;
    if (flash > 0) { flash = Math.max(0, flash - dt * 2.4); ctx.renderer.toneMappingExposure = 1.05 + flash * 1.6; }
    loops.press ??= audio.emitter('bn-press', { position: [20, 1.4, 1.7], volume: 0 }); loops.press?.setPosition?.([20 + e * OFF, 1.4, 1.7]); loops.press?.setVolume?.(Y[e].runs ? 0.5 : 0); loops.day?.setVolume?.([0.5, 0.45, 0.35, 0.22][e]);
    ring.hidden = !time.glass.on || !['play', 'chat'].includes(ctx.mode); if (!ring.hidden) once('ring', time.glass.year, () => { ring.firstChild.textContent = YEARS[time.glass.year]; });
    void swing; void heads;
  }
  function release() { if (pulling) { pulling = false; act('rope-stop'); } }

  // ---------- In the lobby: 1947, a sunny morning, with 1907 in an arch ----------
  const LOBBY = createPuzzle(D.seeded(7)); LOBBY.done.arch = [true, true, true]; LOBBY.done.wagon = true;
  { const keep = { four: [], promise: [], pear: [] }; D.census(LOBBY.game.town.signs, LOBBY.game.town.rules, keep); LOBBY.town = keep.promise[0] ?? keep.four[0] ?? LOBBY.town; LOBBY.lots = [...LOBBY.town]; LOBBY.path = LOBBY.game.green.way; }
  drawAll(LOBBY); LOBBY.done.arch.forEach((_, a) => { time.on[a] = true; });

  function status(s) {
    const p = s.puzzle, st = stageOf(p); if (!s.startedAt) return 'Waiting to start'; if (p.won) return 'Noon. Everybody\'s home.'; const y = YEARS[year()];
    if (st === 'start') return `${y} · Which postcard goes on which arch?`; if (st === 'years') return `${y} · Arches ${p.done.arch.filter(Boolean).length}/3 · What did Pip bury, and where?`;
    if (st === 'noon') { const n = p.noon; if (n.phase === 'strike') return `STROKE ${strokeAt(n, hostNow())} OF 12 · ${year() === 3 ? 'You\'re home!' : 'GET BACK TO 2027!'}`; return `${y} · The bell: ${YEARS.map((q, i) => `${q} ${i < n.rung.length ? '✓' : '○'}`).join('  ')}`; }
    const { ways } = past(p); return `${y} · Path ${p.done.path ? '✓' : p.path ? 'blocked' : '○'} · ${p.done.proof ? 'Dot has signed ✓' : `2027: ${p.known[3] === p.version ? `${ways.open} of 8 shops open` : 'nobody has looked yet'}`} · History changed ${p.clock}x`;
  }
  const KEY = (k) => `<kbd>${k}</kbd>`;
  return {
    root, background: Y[1].fog.color.getStyle(), fog: Y[1].fog, bounds, interactables, named: { dot: m.dot, june: m.people[3] },
    lobbyView: { position: [OFF + 4.2, 2.1, 12.6], lookAt: [OFF - 5.4, 3.3, -9] },
    intro: INTRO,
    help: 'WASD move · Shift sprint · Space jump · C crouch · E use (hold for the bell rope) · Q put down · F looking glass · R its year · 1–8 poses · B notebook · H hints · Enter chat · Esc menu',
    apply, prompt, interact, release, update, view: (camera) => time.view(camera), movers: () => [],
    event(msg) { react(msg.action, msg.payload ?? {}, msg.result, msg.from ?? msg.id ?? msg.by ?? ''); },
    key(e) { if (!P()) return false; if (e.code === 'KeyH') { openHints(); return true; } if (e.code === 'KeyB') { openBook(); return true; } if (e.code === 'KeyQ') { if (!e.repeat && holds()) act('drop'); return true; } if (e.code === 'KeyF') { if (!e.repeat) glass(!time.glass.on); return true; } if (e.code === 'KeyR') { if (!e.repeat) { if (!time.glass.on) glass(true); else { const n = nextYear(time.glass.year); if (n >= 0 && n !== time.glass.year) { time.glass.year = n; play('click'); } } } return true; } return false; },
    hud(s) {
      const p = s.puzzle, q = holds(); let head = ''; if (q?.k === 'sign') head = `<b>The ${D.TRADES[q.t].names[0]} sign</b> · hang it on a lot · ${KEY('Q')} back · `; else if (q?.k === 'wheel') { const [x, , z] = here(), c = D.cellAt(x, z); head = `<b>The wheel</b> · ${c >= 0 && !D.isTower(c) ? `plot ${D.cellName(c)} · ` : ''}chalk ${p.game.green.chalk - p.roll.length} of ${p.game.green.chalk} · ${KEY('Q')} down · `; } else if (q?.k === 'keep') head = `<b>${cap(D.KEEPSAKES[chain(p)?.[q.y] ?? 0])}</b> · hide it in the house · ${KEY('Q')} back · `;
      return { status: status(s), holding: `${head}${time.glass.on ? `Looking at ${YEARS[time.glass.year]} · ${KEY('R')} year · ` : ''}${KEY('F')} glass · ${KEY('B')} notebook · ${KEY('H')} hints` };
    },
    heldBy(s, id) { const p = s.puzzle, q = p.hold[id]; if (!q) return null; return q.k === 'sign' ? heldSign[q.t] : q.k === 'wheel' ? heldWheel : heldKeep[chain(p)?.[q.y] ?? 0]; },
    playerTag(pl) { const p = state?.puzzle, pos = pl.id === me() ? [eye().x] : [ctx.others.get(pl.id)?.target.x ?? pl.position?.[0] ?? 600]; if (!p) return ''; return ` · ${YEARS[D.eraOf(pos[0])]}`; },
    ending(s) {
      const p = s.puzzle, secs = Math.round((s.escapedAt - s.startedAt) / 1000), { years } = past(p), open = years[3].filter((v) => v >= 0), names = (s.players ?? []).map((q) => q.name).join(', '), miss = Object.values(p.wrongs).reduce((a, v) => a + v, 0), times = (n) => (n === 0 ? 'zero times' : n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
      return { title: 'Greetings from Noon', delay: 9000, lines: [
        { four: 'A building that has been four different shops belongs to everybody. The square hangs full of old signs, and nobody will ever park on it.', promise: 'As long as the Reader is printed on this square, the square stays a square. You\'re on the front page. You always were.', pear: 'It\'s a county champion now, with a plaque. It blooms over the whole square, and nobody parks on a champion.' }[p.route] ?? 'The town of Noon stays.',
        { text: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, stat: true }, `Open in 2027: ${T.list([...new Set(open)].map((v) => D.TRADES[v].names[3] + (open.filter((q) => q === v).length > 1 ? ` (${open.filter((q) => q === v).length})` : '')))}.`, `You rewrote history ${times(p.clock)}, guessed wrong ${times(miss)} and asked June for ${p.hintCount || 'no'} hint${p.hintCount === 1 ? '' : 's'}.`, p.noon.tries ? `Noon struck ${times(p.noon.tries + 1)} before everybody was home.` : 'Everybody was back by the first noon.', 'Dot says it\'s the best parking lot she never built.', `Back by noon: ${names}.`,
      ] };
    },
    debug: { time, m, wallHits: climbs },
    dispose() { ring.remove(); for (const l of Object.values(loops)) l?.stop?.(); ctx.renderer.toneMappingExposure = 1.05; time.dispose(); for (const y of Y) { y.kit.dispose(); y.green.dispose?.(); y.sky.dispose(); } for (const mat of m.signTex) { mat.map.dispose(); mat.dispose(); } root.traverse((o) => o.geometry?.dispose?.()); },
  };
  void perch; void crew;
}
