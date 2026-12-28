// The Sealed Move, the players' side: draws the hall, the two wings and the playroom from the room state, moves the
// big pieces, rings the bell under the floor, and turns aiming and E into actions for the host (rules.js). Opens the
// close-ups: the wall board, the blind boards, score sheets, samplers, the postcards, the notebook (B) and Pim (H).
import * as THREE from 'three';
import { audio } from '../../audio.js';
import { softSolids } from '../../drop.js';
import { btn, canvas, h, panels, paper, small } from '../panel-kit.js';
import { buildWorld } from './world.js';
import { registerSounds } from './sounds.js';
import { pieceURL } from './pieces.js';
import { guardedBy, isLight, legal, name, other, play as after, reach, unpack, unpackMove } from './chess.js';
import { PIECE_NAMES } from './notation.js';
import * as D from './data.js';
import * as X from './textures.js';
import { RULES, SAY, TEXTS, TITLES, WORDS } from './words.js';
import { availableHints, blindBoard, blindTurn, brakesOff, cardHeld, clockNow, colorOf, createPuzzle, flagTurn, floorBoard, floorCan, glassBoard, JOB_IDS, stageOf, TACK, wallBoard, wallTurn } from './rules.js';
import { INTRO } from './intro.js';

const REASONS = {
  'need-two': 'This takes two of you. Wait for the other second.', 'too-far': 'Get a little closer.', 'already-done': 'That one\'s already done.', bad: 'That won\'t work.', finished: 'It\'s over, and nobody lost.', 'not-now': 'Nothing to move just now.', 'not-yet': 'Not yet. One thing at a time.', 'hands-full': 'Your hands are full. Q puts that back.', 'empty-handed': 'You aren\'t carrying anything.', 'no-hint': 'Pim has nothing more to say about that one.',
  brakes: 'Mr. Tack\'s brakes are on. They come off when the three things on his notice are done.', 'not-yours': 'You only touch your own color. That rule is older than all of us.', 'cannot-go': 'That piece can\'t go there.', 'king-looked-at': 'Not like that: your own king would be looked at.', 'somebody-there': 'Somebody\'s standing there. Ask them to step aside.',
  'wall-full': 'All ten moves are on the board. Take some back first.', 'wall-wrong': 'Ten moves, but Pim shakes his head. "It ended somewhere else." One of the moves was different.', 'nothing-back': 'There\'s nothing to take back.', 'off-first': 'Somebody\'s still out on the squares. Everybody off first.',
  'need-man': 'Take a piece from your rack first.', numbered: 'Not on a number. A number has to be seen.', 'cell-full': 'There\'s a piece on that square already.', 'glass-missing': 'All six pieces have to be on the glass first.', 'glass-wrong': 'Mr. Tack\'s bell stays silent. At least one number doesn\'t agree with what\'s on the glass.',
  'blind-check': 'Not like that: your own king would be looked at. (By something you can\'t see.)', 'blind-way': 'It can\'t go there. Either that isn\'t how it moves, or something you can\'t see is in the way.', 'blind-almost': 'Check, but not mate. There\'s still a way out. The board goes back to where it was.', 'blind-quiet': 'That isn\'t even check. The board goes back to where it was.',
  'somebody-lost': 'That\'s mate! Somebody has LOST. The whole hall groans.', 'not-a-draw': 'Three moves each, and the black side can still move, or is in check. The whole hall sighs.',
  'no-key': '', 'not-your-hand': 'It isn\'t your hand that\'s running. Watch the other one\'s, and ring for them.', 'need-key': 'A small keyhole. You\'d need a small key.', 'time-lock': 'The key fits and turns, but a bolt holds the door. It\'s wired to the big clock.',
  'wrong-peg': 'Cream cards are hers and brown ones his, and so are the pegs. They took turns.', 'need-card': 'Take a card from the shelf first.', 'cards-missing': 'All ten cards have to be on the line first.', 'cards-wrong': 'You read it out, card by card, and somewhere a move can\'t be played. At least one card hangs too early.',
  'come-closer': 'Come closer. It\'s hard to shake hands across a hall.', 'unknown-action': '', 'unknown-player': '', tick: '',
};
const SIDE = { w: 'White', b: 'Black' }, cap = (s) => s[0].toUpperCase() + s.slice(1), manName = (man) => PIECE_NAMES[man[1]];

export function createMap(ctx) {
  registerSounds(audio);
  const { root, interactables, m, bounds, SKY, K } = buildWorld();

  // ---------- State ----------
  let state = null, last = null, t = 0, wonAt = null, page = 0, picked = null, turned = null, safe = { sq: -1, key: '' }, warned = null, lastSent = 0, caughtAt = -9, told = {}, crowd = 0, crowdWant = 0, bumped = { w: 0, b: 0 }, rung = { w: -9, b: -9 }, beamUntil = 0;
  const shown = {}, loops = {}, seen = { sheet: {}, sampler: {}, glass: false }, P = () => state?.puzzle, me = () => ctx.selfId(), hostNow = () => ctx.hostNow?.() ?? Date.now(), eye = () => ctx.camera.position;
  const V = (x, y, z) => new THREE.Vector3(x, y, z), at3 = (w) => (Array.isArray(w) ? w : w.getWorldPosition(V()).toArray());
  const play = (id, where, opts = {}) => audio.play(`sm-${id}`, { position: where ? at3(where) : undefined, ...opts });
  const nameOf = (id) => state?.players?.find((pl) => pl.id === id)?.name ?? 'Somebody';
  const hand = (p = P()) => p?.hands[me()] ?? null, mine = (p = P()) => colorOf(p, me());
  const once = (key, value, fn) => { const k = JSON.stringify(value) ?? ''; if (shown[key] !== k) { shown[key] = k; fn(); } };
  const say = (text, ms = 6000) => ctx.toast(text, ms);
  const paint = (o, data) => o.userData.tex.userData.redraw(data);
  const solidChanged = () => ctx.emit?.('colliders-changed');
  const setSolid = (o, on) => { if (o.userData.collider === on) return; if (on && state) { o.visible = true; softSolids([o], solidChanged); if (!o.userData.collider && !soft.includes(o)) soft.push(o); } else { o.userData.collider = on; o.visible = on; } solidChanged(); };
  const soft = [], ui = panels(ctx, P), damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt)), ease = (k) => k * k * (3 - 2 * k), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const others = () => [...ctx.others.values()];
  document.fonts?.ready.then(() => { for (const k of Object.keys(shown)) delete shown[k]; if (P()) draw(P(), true); }).catch(() => {});

  // ---------- Drawing the state ----------
  function apply(next) {
    state = next; const p = next.puzzle, q = last; last = JSON.parse(JSON.stringify(p));
    draw(p, !q || JSON.stringify(q.game) !== JSON.stringify(p.game));
    if (q) changes(q, p);
    if (next.startedAt && !told.start) { told.start = true; if (stageOf(p) === 'apart' && !p.done.wall && !p.done.glass && !p.done.blind) setTimeout(() => { play('talk', m.pim, { volume: 0.9 }); say(SAY.start, 11000); }, 1500); }
    loops.wind ??= audio.emitter('sm-wind', { position: [-12, 5, 0], volume: 0.5 }); loops.hall ??= audio.emitter('sm-hall', { position: [0, 5.3, 0], volume: 0.5 });
    ui.refresh();
  }
  const gate = { k: 0 }, door = { k: 0 };
  function draw(p, snap) {
    const g = p.game, st = stageOf(p);
    gate.open = p.done.cross; door.open = p.door; if (snap) { gate.k = gate.open ? 1 : 0; door.k = door.open ? 1 : 0; }
    setSolid(m.gateSolid, !gate.open); setSolid(m.doorSolid, !door.open); setSolid(m.leafSolid, door.open); setSolid(m.gateOpen, gate.open);
    bigMen(p, st, snap); wallMen(p, st, snap); glass(p); minis(p); cards(p);
    for (const c of D.COLORS) { once(`sheet${c}`, [g.sheet, c], () => paint(m.walls[c], { game: g, color: c })); once(`sampler${c}`, g.stitch, () => paint(m.stitch[c], { game: g, color: c })); }
    once('photo', g.end, () => { let b = unpack(g.end.at); for (const w of g.end.best.split(' ')) b = after(b, unpackMove(w)); paint(m.photo, { kings: { w: b.indexOf('wK'), b: b.indexOf('bK') } }); });
    // each face shows the other one's hand
    for (const s of [1, -1]) { const c = s > 0 ? 'b' : 'w', on = p.done.cross && !p.done.flag && p.flag.at !== null && flagTurn(p) === c, n = c === 'w' ? Math.ceil(p.flag.n / 2) : Math.floor(p.flag.n / 2); m.dials[s].color = c; m.dials[s].run = on; once(`dial${s}`, [on ? g.marks[p.flag.n] : null, n, p.done.flag], () => paint(m.dials[s], { mark: on ? g.marks[p.flag.n] : null, wide: D.FLAG.wide, label: `${SIDE[c].toUpperCase()}'S HAND`, on, flags: p.done.flag ? 3 : n })); }
    crowdWant = p.done.cards ? 1 : 0; if (snap) crowd = crowdWant;
    if (snap && p.won && wonAt === null) wonAt = performance.now() - 90000; if (!p.won) wonAt = null;
  }

  // The piece on the big floor that's about to move: both of you see which one, and where it could go
  const lift = ctx.draft('lift', { man: -1 }), drop = () => lift.set({ man: -1 });
  const lifted = (p) => { const i = lift.v.man; return i >= 0 && ['cross', 'draw'].includes(stageOf(p)) && p.floor.at[i] !== null && p.floor.at[i] !== undefined && p.game.men[i][0] === p.floor.turn ? i : null; };
  const chosen = (p) => (p.floor.turn === mine(p) ? lifted(p) : null); // yours

  // The big pieces: on the floor, parked beside the wall board, or not in the hall
  function bigMen(p, st, snap) {
    const g = p.game; m.men ??= [];
    once('men', g.men, () => { for (const o of m.men) root.remove(o); m.men = g.men.map((man) => m.makeMan(man)); snap = true; m.men.forEach((o) => K.deaf(o.body)); soft.length = 0; solidChanged(); });
    const late = ['draw', 'shake', 'won'].includes(st), first = ['apart', 'cross'].includes(st), aside = g.men.map((_, i) => i).filter((i) => p.floor.at[i] === null && (late ? g.endAt[i] !== null && g.endAt[i] !== undefined : !first && g.crossAt[i] !== null));
    m.men.forEach((o, i) => {
      const s = p.floor.at[i], k = aside.indexOf(i); let to = s !== null && s !== undefined ? D.squareAt(s) : k >= 0 && k < D.PARK.length ? D.PARK[k] : null;
      if (st === 'won') to = lineUp(p, i);
      const id = to?.join(); if (o.goes === id && !snap) return; o.goes = id;
      const here = o.position.toArray(), was = o.visible && o.placed;
      if (!to) { o.anim = null; if (was && !snap) o.anim = { from: here, to: [here[0], 0, here[2]], at: t, len: 0.5, fade: true }; else o.visible = false; o.placed = false; setBig(o, false); return; }
      if (snap || !was) { o.position.set(...to); o.scale.setScalar(snap ? 1 : 0.01); o.visible = true; o.anim = snap ? null : { from: to, to, at: t + i * 0.05, len: 0.6, grow: true }; o.placed = true; setBig(o, true); return; }
      const far = Math.hypot(to[0] - here[0], to[2] - here[2]), people = [eye(), ...others().map((q) => q.mesh.position)], near = people.some((q) => { const u = clamp(((q.x - here[0]) * (to[0] - here[0]) + (q.z - here[2]) * (to[2] - here[2])) / Math.max(0.01, far * far)); return Math.hypot(here[0] + (to[0] - here[0]) * u - q.x, here[2] + (to[2] - here[2]) * u - q.z) < 1; });
      const away = s === null || s === undefined || st === 'won'; o.anim = { from: here, to, at: t + (away && st !== 'won' ? i * 0.12 : 0), len: clamp(0.55 + far * 0.13, 0.7, 2) + (away || o.man[1] === 'N' || near ? 0.4 : 0), high: away || o.man[1] === 'N' || near ? 2.4 : 0 }; setBig(o, false); if (!away) play('slide', o, { volume: 1 }); else if (first || late) play('take', o, { volume: 0.8 });
    });
  }
  const setBig = (o, on) => { const s = o.solid; const i = soft.indexOf(s); if (!on) { if (i >= 0) soft.splice(i, 1); if (s.userData.collider) { s.userData.collider = false; solidChanged(); } } else if (i < 0) { s.userData.collider = false; soft.push(s); o.updateWorldMatrix(true, true); if (!o.anim) softSolids([s], solidChanged); } };
  function lineUp(p, i) { const c = p.game.men[i][0], k = p.game.men.slice(0, i).filter((q, j) => q[0] === c && p.floor.at[j] !== null).length; return p.floor.at[i] === null ? null : [[-4.8, 4.8, -3.2, 3.2, -5.6, 5.6, -4, 4][k % 8], 0, 7.4 * D.sideOf(c)]; }
  function moveMen() {
    for (const o of m.men ?? []) { const a = o.anim; if (!a) continue; const u = clamp((t - a.at) / a.len), k = ease(a.high ? clamp((u - 0.2) / 0.6) : u); /* (up first, then across, then down: over people's heads, never through them) */ if (a.fade) { o.scale.setScalar(Math.max(0.01, 1 - k)); if (u >= 1) { o.visible = false; o.anim = null; } continue; } if (a.grow) { o.scale.setScalar(Math.max(0.01, k)); if (u >= 1) o.anim = null; continue; } o.position.set(a.from[0] + (a.to[0] - a.from[0]) * k, Math.max(a.from[1] * (1 - k), (a.high ?? 0) * ease(clamp(Math.min(u, 1 - u) / 0.3))), a.from[2] + (a.to[2] - a.from[2]) * k); o.scale.setScalar(1); if (u >= 1) { o.position.set(...a.to); o.anim = null; setBig(o, true); if (a.high) play('tap', o, { volume: 1 }); } }
  }

  // The wall board: Pim's flat pieces follow the moves, and those on the door go with the door
  const flats = new Map(), flatOf = (man) => { if (!flats.has(man)) { const o = m.flat(man, 0.62); flats.set(man, o); } const o = flats.get(man), c = new THREE.Mesh(o.geometry, o.material); c.raycast = () => {}; return c; };
  function wallMen(p, st, snap) {
    const g = p.game, late = ['draw', 'shake', 'won'].includes(st), start = late ? g.end.at : g.sheet.start, list = late ? p.floor.line : p.wall, { men, at } = D.track(start, list);
    once('wallmen', [start], () => { for (const o of m.wallMen) o.removeFromParent(); m.wallMen = men.map((man) => { const o = flatOf(man); m.wallRoot.add(o); return o; }); snap = true; });
    m.wallMen.forEach((o, i) => { const s = at[i]; if (o.sq === s && !snap) return; o.sq = s; if (s === null) { o.visible = false; return; } const on = m.inDoor(s), parent = on ? m.door : m.wallRoot, w = D.wallAt(s), to = on ? [w[0] - 9.4 - 0.012, w[1], w[2] + 0.7] : [w[0] - 0.012, w[1], w[2]]; o.visible = true; if (o.parent !== parent) { if (o.parent && !snap) { const q = o.position; if (parent === m.door) o.position.set(q.x - 9.4, q.y, q.z + 0.7); else o.position.set(q.x + 9.4, q.y, q.z - 0.7); } parent.add(o); } o.rotation.set(0, -Math.PI / 2, 0); o.to = to; if (snap) o.position.set(...to); });
  }

  function glass(p) {
    const g = p.game, clues = D.glassClues(g), n = D.glassCounts(D.glassSolution(g));
    once('glass', g.glass, () => {
      m.glassRoot.clear(); m.glassMen = {}; for (const man of D.GLASS_MEN(g)) { const o = new THREE.Group(); for (const s of [1, -1]) { const f = m.flat(man, 0.37); f.position.z = s * 0.018; f.rotation.y = s > 0 ? 0 : Math.PI; f.material.side = THREE.FrontSide; o.add(f); } m.glassRoot.add(o); m.glassMen[man] = o; }
      for (const i of clues) { const [x, y] = D.cellAt(i); for (const s of [1, -1]) { const c = s > 0 ? 'b' : 'w', o = m.number(n[c][i], c, 0.36); o.position.set(x, y, s * 0.02); o.rotation.y = s > 0 ? 0 : Math.PI; m.glassRoot.add(o); } }
    });
    for (const [man, i] of Object.entries(p.glass)) { const o = m.glassMen[man]; o.visible = i !== null; if (i !== null) o.position.set(...D.cellAt(i)); }
    for (const c of D.COLORS) [...g.glass.set].forEach((k, i) => { const man = c + k, there = p.glass[man] === null && !Object.values(p.hands).some((q) => q.man === man); m.racks[c][i].man = man; once(`rack${c}${i}`, there ? man : null, () => paint(m.racks[c][i], there ? man : false)); });
  }
  function minis(p) {
    const b = blindBoard(p); for (const s of [1, -1]) once(`mini${s}`, [b, p.done.blind], () => { const g = m.minis[s]; for (const o of [...g.children]) if (o.mini) g.remove(o); b.forEach((man, q) => { if (!man || (man[0] !== (s > 0 ? 'w' : 'b') && !p.done.blind)) return; const o = m.mini(man, 0.105); o.mini = true; o.position.set(((q & 7) - 3.5) * 0.12 * s, -0.006, (3.5 - (q >> 3)) * 0.12 * s); if (s < 0) o.rotation.y += Math.PI; g.add(o); }); });
    once('child', p.game.cards.start, () => { for (const o of [...m.child.children]) if (o.mini) m.child.remove(o); unpack(p.game.cards.start).forEach((man, q) => { if (!man) return; const o = m.mini(man, 0.085); o.mini = true; o.position.set(((q & 7) - 3.5) * 0.0975, 0.009, (3.5 - (q >> 3)) * 0.0975); m.child.add(o); }); });
  }
  function cards(p) {
    const g = p.game; m.cards.forEach((o, i) => { once(`card${i}`, [g.cards.start, g.cards.moves], () => paint(o, { game: g, i })); const k = p.pegs.indexOf(i); o.visible = !cardHeld(p, i); if (k >= 0) { o.position.set(...D.pegAt(k)); o.rotation.set(0, 0, 0); } else { o.position.set(...D.shelfAt(g.cards.deal.indexOf(i))); o.position.y -= 0.011; o.rotation.set(-0.12, Math.PI, 0, 'YXZ'); } });
  }

  // Things that just happened, told once to both (from the state, so nobody misses them)
  function changes(q, p) {
    const now = (k) => p.done[k] && !q.done[k]; let wait = 0;
    const tell = (text, ms, sound = null, where = null) => { const at = wait; wait += ms - 1200; setTimeout(() => { if (!P() || P().won) return; if (sound) play(sound, where, { volume: 0.8 }); say(text, ms); }, at); };
    if (JOB_IDS.some(now)) play('good', null, { volume: 0.6 });
    for (const k of ['wall', 'glass', 'blind', 'stitch', 'flag', 'cards']) if (now(k)) { if (k === 'cards') play('page', null, { volume: 0.6 }); if (k === 'stitch') play('key', null, { volume: 0.8 }); if (k === 'flag') play('door', [9.4, 1.2, 0], { volume: 0.7 }); tell(SAY[k], 9000, TACK.includes(k) ? 'talk' : null, m.pim); }
    if (brakesOff(p) && !brakesOff(q)) { play('brakes', [0, 0.5, 0], { volume: 1 }); tell(SAY.cross, 12000, 'talk', m.pim); }
    if (now('cross')) tell(SAY.over, 10000, 'talk', m.pim);
    if (p.door && !q.door) { play('door', [9.4, 1.2, 0], { volume: 1 }); tell(SAY.door, 7000); ctx.closePanel?.(); }
    if (now('cards')) { play('crowd', [-9, 2, 0], { volume: 0.9 }); tell(SAY.ten, 12000, 'talk', m.pim); }
    if (now('draw')) tell(SAY.draw, 12000);
    if (q.across.w !== p.across.w || q.across.b !== p.across.b) { const c = p.across.w && !q.across.w ? 'w' : 'b'; if (!p.done.cross) { play('ding', null, { volume: 0.4 }); say(c === mine(p) ? 'You\'re across! Now help the other one over. You can still move your pieces.' : `${SIDE[c]}'s second is across! Now it's your turn to walk.`, 6500); } }
    if (p.blind.round > q.blind.round && !p.done.blind) { play('good', null, { volume: 0.5 }); say(p.blind.round === 1 ? 'Mate! On to the second board. This time Black finishes it, in one move.' : 'Mate again! In the third one Black moves first, and helps. Then White finishes it.', 7000); }
    if (p.wall.length !== q.wall.length) play(p.wall.length > q.wall.length ? 'tap' : 'peg', [9.3, 3, 0], { volume: 0.8 });
    if (p.flag.n > q.flag.n) play('plunger', null, { volume: 0.7 }); else if (p.flag.n < q.flag.n) play('no', null, { volume: 0.5 });
    if (p.won && !q.won) { wonAt = performance.now(); ctx.closePanel?.(); }
  }

  // ---------- Pointing at the big pieces, from anywhere in the hall ----------
  const dir = V(), ray = new THREE.Ray(), box = new THREE.Box3(), hitAt = V();
  const inHall = (c) => Math.abs(c.z) < 10.7 && c.x > -6.5 && c.x < 9.35;
  function pick(p, st) {
    const c = eye(); if (!inHall(c) || !['apart', 'cross', 'draw'].includes(st)) return null;
    ctx.camera.getWorldDirection(dir); ray.set(c, dir); let best = null;
    if (dir.y < -0.012) { const k = -c.y / dir.y, x = c.x + dir.x * k, z = c.z + dir.z * k, s = D.squareOf(x, z); if (s >= 0) best = { s, d: k }; }
    m.men.forEach((o, i) => { const s = p.floor.at[i]; if (s === null || s === undefined || o.anim) return; const [x, , z] = o.position.toArray(); box.min.set(x - 0.38, 0, z - 0.38); box.max.set(x + 0.38, o.high, z + 0.38); if (ray.intersectBox(box, hitAt)) { const d = hitAt.distanceTo(c); if (!best || d < best.d) best = { s, d, man: i }; } });
    if (best && best.man === undefined) { const i = p.floor.at.indexOf(best.s); if (i >= 0) best.man = i; }
    return best;
  }
  const mm = new THREE.Matrix4();
  function pointing(p, st) {
    const u = m.proxy.userData, c = eye(); picked = null;
    if (st === 'shake') { const o = others()[0], close = o && Math.hypot(o.mesh.position.x - c.x, o.mesh.position.z - c.z) < 2.4; m.proxy.visible = Boolean(close); u.id = 'shake'; if (close) { ctx.camera.getWorldDirection(dir); m.proxy.position.copy(c).addScaledVector(dir, 1.1); } }
    else { u.id = 'floor'; picked = pick(p, st); m.proxy.visible = Boolean(picked); if (picked) m.proxy.position.copy(c).addScaledVector(dir, Math.min(2.2, Math.max(0.3, picked.d))); }
    const sel = lifted(p), can = sel !== null ? floorCan(p, p.floor.at[sel]) : [];
    m.rings.count = can.length; can.forEach((s, i) => { const [x, , z] = D.squareAt(s); const big = p.floor.at.includes(s) ? 1.45 : 0.8; m.rings.setMatrixAt(i, mm.makeScale(big, 1, big).setPosition(x, 0.021, z)); }); if (can.length) m.rings.instanceMatrix.needsUpdate = true;
    const show = picked && st !== 'apart' ? picked.s : sel !== null ? p.floor.at[sel] : null; m.aim.visible = show !== null && show !== undefined; if (m.aim.visible) { const [x, , z] = D.squareAt(show); m.aim.position.set(x, 0.024, z); m.aim.scale.set(1.55, 1, 1.55); m.aim.material.color.set(can.includes(show) || sel === null ? '#ffd25e' : '#ffffff'); }
  }

  // ---------- The bell under the floor ----------
  function bell(p, st, c) {
    if (st !== 'apart' && st !== 'cross') { warned = null; return; }
    const pos = eye(), board = floorBoard(p), key = p.floor.at.join(), s = D.squareOf(pos.x, pos.z), bad = D.caught(board, c, pos.x, pos.z);
    if (bad === null) { warned = null; if (s >= 0 && !board[s] && !D.caught(board, c, ...[0, 2].map((i) => D.squareAt(s)[i]))) safe = { sq: s, key }; }
    else if (warned?.sq === bad ? t - warned.at < 1.7 : safe.sq === bad && safe.key !== key) { if (!warned) { warned = { sq: bad, at: t }; play('check', null, { volume: 0.7 }); beam(p, bad, c); say('Check! Step off this square, quickly!', 1700); } }
    else if (t - caughtAt > 0.8) {
      caughtAt = t; warned = null; safe = { sq: -1, key: '' }; const by = guardedBy(board, bad, other(c))[0]; play('check', null, { volume: 0.9 }); beam(p, bad, c); const [x, , z] = D.SPAWN(c); ctx.teleport([x, 0, z]); ctx.request('caught', { square: bad });
      say(`DING! ${name(bad)} is guarded by ${SIDE[other(c)]}'s ${manName(board[by])} on ${name(by)}. Back to your own side.`, 5000);
    }
    if (st === 'cross' && !p.across[c] && pos.z * D.sideOf(c) < -(D.HALF + 0.25) && performance.now() - lastSent > 400) { lastSent = performance.now(); ctx.request('across', {}); }
  }
  function beam(p, s, c) { const by = guardedBy(floorBoard(p), s, other(c))[0]; if (by === undefined) return; const a = D.squareAt(by), b = D.squareAt(s), o = m.beam; o.position.set((a[0] + b[0]) / 2, 0.03, (a[2] + b[2]) / 2); o.scale.set(1, 1, Math.hypot(a[0] - b[0], a[2] - b[2])); o.rotation.y = Math.atan2(b[0] - a[0], b[2] - a[2]); o.visible = true; beamUntil = t + 1.9; }

  // ---------- Every frame ----------
  function update(dt, s) {
    t = ctx.time?.(dt) ?? t + dt; const p = s?.puzzle; if (!p) return; const st = stageOf(p), c = mine(p), now = hostNow(), cam = eye();
    softSolids(soft.filter((o) => !o.parent?.anim), solidChanged); for (let i = soft.length - 1; i >= 0; i--) if (soft[i].userData.collider) soft.splice(i, 1); // (a piece is solid once it stands still, at its full size)
    moveMen(); pointing(p, st); if (s.startedAt && !p.won) bell(p, st, c);
    m.beam.visible = t < beamUntil; m.beam.material.opacity = 0.55 + 0.35 * Math.sin(t * 22);
    if (gate.k !== (gate.open ? 1 : 0)) gate.k = gate.open ? Math.min(1, gate.k + dt / 1.2) : 0; m.gate.rotation.y = ease(gate.k) * 2.93; if (door.k !== (door.open ? 1 : 0)) door.k = door.open ? Math.min(1, door.k + dt / 2) : 0; m.door.rotation.y = ease(door.k) * Math.PI / 2; m.door.position.z = -0.7 + 0.07 * ease(door.k);
    for (const o of m.wallMen) if (o.visible && o.to) o.position.set(damp(o.position.x, o.to[0], 9, dt), damp(o.position.y, o.to[1], 9, dt), damp(o.position.z, o.to[2], 9, dt));
    // the clock: a hand that runs, or an ordinary one that ticks
    for (const k of [1, -1]) { const d = m.dials[k], a = d.run ? D.angleOf(p.flag, now) : p.done.flag || !p.done.cross ? Math.floor(now / 1000) * 6 % 360 : 0; d.hand.rotation.z = (-a * Math.PI) / 180; if (d.run && Math.floor(a / 30) !== d.was) { d.was = Math.floor(a / 30); if (D.sideOf(other(d.color)) * cam.z > 0) play('tick', d, { volume: 0.7 }); } }
    for (const k of D.COLORS) { const s2 = D.sideOf(k); bumped[k] = Math.max(0, bumped[k] - dt * 5); m.plungers[s2].knob.position.y = 0.09 - bumped[k] * 0.045; const e = t - rung[k]; m.bells[s2].rotation.z = e < 0.7 ? Math.sin(e * 50) * 0.12 * (1 - e / 0.7) : 0; }
    // Pim
    { const g = m.pim, wave = !p.started || told.wave > t; g.body.rotation.y = Math.sin(t * 0.5) * 0.12; if (wave) g.lift(0, 2.6, 0.35, 0.5 + Math.sin(t * 7) * 0.35); else g.lift(0, 1.1, 0.1, 0.9); g.lift(1, 1.5 + Math.sin(t * 0.8) * 0.12, 0.05, 0.5); }
    crowd = damp(crowd, crowdWant, crowdWant ? 0.55 : 5, dt); if (Math.abs(crowd - crowdWant) < 0.004) crowd = crowdWant; if (crowd > 0 || m.crowded) { m.crowded = crowd > 0; m.audience.place(crowd, t, p.won ? clamp(1.2 - ((performance.now() - (wonAt ?? 0)) / 1000 - 22) / 6) : 0); }
    if (m.rocker) m.rocker.rotation.z = Math.sin(t * 3) * 0.12 * clamp((told.rock ?? 0) - t);
    m.sky.rotation.y = t * 0.0006;
    if (Math.hypot(cam.x - D.PANE.x, cam.z) < 4.5 && cam.x < -12.4) seen.glass = true;
    if (p.won) finale(dt);
  }

  // ---------- The end ----------
  const beats = new Set(); let meetX = 0.8;
  function finale() {
    if (wonAt === null) return; const el = (performance.now() - wonAt) / 1000, at = (k, sec, fn) => { if (el >= sec && !beats.has(k)) { beats.add(k); if (el < 45) fn(); } };
    at('won', 0.1, () => { play('applause', null, { volume: 0.9 }); play('crowd', null, { volume: 0.5 }); say(SAY.won, 6000); const people = [eye(), ...others().map((q) => q.mesh.position)]; meetX = [0.8, -2.4, 4].sort((a, b) => Math.min(...people.map((q) => Math.hypot(q.x - b, q.z))) - Math.min(...people.map((q) => Math.hypot(q.x - a, q.z))))[0]; });
    at('tune', 3, () => play('finale', null, { volume: 0.8 })); at('end', 10.5, () => say(SAY.end, 9000));
    const walk = (g, s) => { const pts = [[0.8, 12.2], [0.8, 9.2], [meetX, 7.2], [meetX, 0.29]], long = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1])), sum = long.reduce((a, b) => a + b, 0); let d = clamp((el - 2.2) / 7) * sum, i = 0; const going = d < sum && el > 2.2; while (i < 2 && d > long[i]) { d -= long[i]; i++; } const k = clamp(d / long[i]), x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, z = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k; g.visible = el > 2.2; g.position.set(x, going ? Math.abs(Math.sin(el * 5.5)) * 0.03 : 0, z * s); g.rotation.y = Math.atan2(pts[i + 1][0] - pts[i][0], (pts[i + 1][1] - pts[i][1]) * s); const sw = going ? Math.sin(el * 5.5) * 0.4 : 0; g.lift(0, sw, 0.12, 0.25); if (going) g.lift(1, -sw, 0.12, 0.25); else g.lift(1, 1.15 + Math.sin(el * 7) * 0.05 * clamp(14 - el), -0.35, 0.35); };
    walk(m.otto, 1); walk(m.casi, -1);
  }

  // ---------- What the crosshair says ----------
  const left = (k) => Math.max(0, Math.ceil(((P().jam[k] ?? 0) - hostNow()) / 1000)), wait = (k) => (left(k) ? ` · wait ${left(k)} s` : '');
  function prompt(obj) {
    const p = P(); if (!p) return ''; const u = obj.userData, got = hand(p), c = mine(p), st = stageOf(p);
    switch (u.id) {
      case 'note': return `E · ${TITLES[u.note]}`;
      case 'sheet': return `E · ${SIDE[u.c]}'s score sheet`; case 'sampler': return 'E · A sampler, cross-stitch on linen';
      case 'pim': return 'E · Ask Pim (H)'; case 'rocker': return 'E · A rocking knight'; case 'child': return 'E · The little board';
      case 'blind': return p.done.blind ? 'The green table. Mate in all three.' : u.c === c ? `E · The green table: board ${p.blind.round + 1} of 3` : `${SIDE[u.c]}'s table`;
      case 'stand': return st === 'apart' ? (p.done.wall ? 'The wall board. Last night\'s position, all there.' : `E · Move the wall board (${p.wall.length} of 10 moves)`) : st === 'cross' || st === 'draw' ? 'E · The floor, seen from above' : 'E · The wall board, on a stand';
      case 'floor': return floorPrompt(p, st, c);
      case 'shake': return p.shake[me()] ? 'Your hand is out. Now the other one.' : 'E · Shake hands';
      case 'rack': { const man = m.racks[u.c][u.i].man, there = man && p.glass[man] === null && !Object.values(p.hands).some((q) => q.man === man); return p.done.glass ? '' : got?.man && u.c === c ? 'Q · Put it back on its hook' : there ? (u.c === c ? `E · Take ${SIDE[c].toLowerCase()}'s ${manName(man)}` : `${SIDE[u.c]}'s ${manName(man)}`) : 'An empty hook'; }
      case 'cell': { const on = glassBoard(p)[u.i], nm = D.glassName(u.i); if (p.done.glass) return `${nm}${on ? ` · ${SIDE[on[0]]}'s ${manName(on)}` : ''}`; const clue = D.glassClues(p.game).includes(u.i); return on ? (on[0] === c && !got ? `${nm} · E · Take your ${manName(on)} off the glass` : `${nm} · ${SIDE[on[0]]}'s ${manName(on)}`) : clue ? `${nm} · a number: how many ${SIDE[other(c)].toLowerCase()} pieces guard this square` : got?.man ? `${nm} · E · Put your ${manName(got.man)} here` : nm; }
      case 'glass-ring': return p.done.glass ? 'You agreed.' : `E · "We agree"${wait('glass')}`;
      case 'hide': { const idx = D.HIDES.findIndex((q) => q.id === u.item), it = D.HIDES[idx]; return !p.done.cross ? `${cap(it.name)}` : p.done.stitch ? (p.game.hide.item === idx && p.game.hide.side === u.side ? `The ${it.name} the key was in` : cap(it.name)) : `E · Look in the ${it.name}${wait('stitch')}`; }
      case 'plunger': return p.done.flag ? '' : !p.done.cross ? `${SIDE[u.c]}'s half of the clock` : u.c !== c ? `${SIDE[u.c]}'s plunger. Yours is at the other end.` : p.flag.at === null ? 'E · Press your plunger: start the clock' : flagTurn(p) === c ? 'E · Stop your hand! (when you hear the bell)' : 'Your plunger. The other hand is running.';
      case 'ding': return u.c === c ? 'E · Ring your bell' : `${SIDE[u.c]}'s bell`;
      case 'lock': return p.door ? '' : !p.done.stitch ? 'A small keyhole, between d2 and e2' : !p.done.flag ? 'The key fits, but a bolt holds the door. It\'s wired to the clock.' : 'E · Unlock the wall board';
      case 'card': { const whose = u.i % 2 ? 'w' : 'b', k = p.pegs.indexOf(u.i); return p.done.cards ? 'E · Read this card' : got?.card !== undefined && k >= 0 && k % 2 === got.card % 2 ? `E · Swap it with card ${k + 1} on the line` : `E · Read ${whose === c ? 'this card (yours to move)' : `${whose === 'w' ? 'Aunt Mildred' : 'Uncle Horace'}'s card`}`; }
      case 'peg': { const on = p.pegs[u.i]; return p.done.cards ? '' : got?.card !== undefined ? (u.i % 2 !== got.card % 2 ? `Peg ${u.i + 1} is for a ${u.i % 2 ? 'cream' : 'brown'} card` : `E · Hang your card on peg ${u.i + 1}`) : on === null ? `Peg ${u.i + 1}, for a ${u.i % 2 ? 'cream' : 'brown'} card` : `Peg ${u.i + 1}`; }
      case 'card-ring': return p.done.cards ? '' : `E · Read out the whole line${wait('cards')}`;
    }
    return '';
  }
  function floorPrompt(p, st, c) {
    if (!picked) return ''; const { s, man } = picked, sel = chosen(p), on = man !== undefined ? p.game.men[man] : null, nm = name(s), whose = on ? (on[0] === c ? 'your' : `${SIDE[on[0]]}'s`) : '';
    if (st === 'apart') return on ? `${cap(whose)} ${manName(on)} on ${nm}. The brakes are on.` : `${nm}`;
    const turn = p.floor.turn === c;
    if (sel !== null) { const from = p.floor.at[sel], w = manName(p.game.men[sel]); if (from === s) return `${nm} · E · Put the ${w} down again`; if (floorCan(p, from).includes(s)) return on ? `E · ${cap(w)} takes the ${manName(on)} on ${nm}` : `E · ${cap(w)} to ${nm}`; if (on && on[0] === c) return `${nm} · E · Move your ${manName(on)} instead`; return `${nm} · The ${w} can't go there`; }
    if (!on) return `${nm}${turn ? ' · Your move: point at one of your pieces' : ` · ${SIDE[p.floor.turn]} moves next`}`;
    return on[0] !== c ? `${nm} · ${SIDE[on[0]]}'s ${manName(on)}` : turn ? `${nm} · E · Move your ${manName(on)}` : `${nm} · Your ${manName(on)}. ${SIDE[p.floor.turn]} moves next.`;
  }

  // ---------- Pressing E ----------
  async function act(action, payload) { const res = await ctx.request(action, payload); react(action, payload ?? {}, res, null); return res; }
  function interact(obj) {
    const p = P(); if (!p) return; const u = obj.userData, got = hand(p), c = mine(p), st = stageOf(p), idx = D.HIDES.findIndex((q) => q.id === u.item);
    switch (u.id) {
      case 'note': act('read', { note: u.note }); play('page', null, { volume: 0.4 }); return openNote(u.note);
      case 'sheet': seen.sheet[u.c] = true; play('page', null, { volume: 0.4 }); return openSheet(u.c);
      case 'sampler': seen.sampler[u.c] = true; play('page', null, { volume: 0.4 }); return openSampler(u.c);
      case 'pim': return openHints(); case 'rocker': told.rock = t + 4; return play('peg', obj, { volume: 0.7 }); case 'child': return openChild();
      case 'blind': return p.done.blind ? null : u.c === c ? openBlind() : say(REASONS['not-yours'], 3500);
      case 'stand': return openStand();
      case 'floor': return floorPress(p, st, c);
      case 'shake': return p.shake[me()] ? null : act('shake');
      case 'rack': { const man = m.racks[u.c][u.i].man; return p.done.glass ? null : got ? act('put-back') : p.glass[man] === null ? act('glass-take', { man }) : null; }
      case 'cell': { if (p.done.glass) return null; const on = glassBoard(p)[u.i]; return got?.man ? act('glass-put', { cell: u.i }) : on ? act('glass-take', { man: on }) : null; }
      case 'glass-ring': return p.done.glass ? null : act('glass-ring');
      case 'hide': return !p.done.cross || p.done.stitch ? null : act('look-in', { side: u.side, item: idx });
      case 'plunger': return p.done.flag || !p.done.cross ? null : u.c !== c ? say('That\'s the other one\'s plunger.', 3000) : act('plunger', { at: hostNow() });
      case 'ding': return u.c !== c ? say('That\'s the other one\'s bell.', 3000) : act('ding');
      case 'lock': return p.door ? null : act('unlock');
      case 'card': { const k = p.pegs.indexOf(u.i); return !p.done.cards && got?.card !== undefined && k >= 0 && k % 2 === got.card % 2 ? act('card-hang', { peg: k }) : openCard(u.i); }
      case 'peg': return p.done.cards ? null : got?.card !== undefined ? act('card-hang', { peg: u.i }) : p.pegs[u.i] !== null ? openCard(p.pegs[u.i]) : null;
      case 'card-ring': return p.done.cards ? null : act('card-ring');
    }
  }
  function floorPress(p, st, c) {
    if (!picked) return; if (st === 'apart') return say(REASONS.brakes, 5000);
    const { s, man } = picked, sel = chosen(p), on = man !== undefined ? p.game.men[man] : null;
    if (sel !== null) { const from = p.floor.at[sel]; if (from === s) { drop(); return play('tap', null, { volume: 0.4 }); } if (floorCan(p, from).includes(s)) { drop(); return act('floor-move', { from, to: s }); } if (!on || on[0] !== c) return react('floor-move', {}, { ok: false, reason: st === 'draw' && reach(floorBoard(p), from).includes(s) ? 'king-looked-at' : 'cannot-go' }, null); }
    if (!on) return; if (on[0] !== c) return react('floor-move', {}, { ok: false, reason: 'not-yours' }, null); if (p.floor.turn !== c) return say(`${SIDE[p.floor.turn]} moves next.`, 3000);
    lift.set({ man }); play('peg', null, { volume: 0.5 });
  }

  // What both of you see and hear when someone does something. by: who did it (null: I did)
  function react(action, payload, r, by) {
    if (!r) return; const me1 = by === null;
    if (!r.ok) {
      const both = { 'glass-wrong': 1, 'cards-wrong': 1, 'somebody-lost': 1, 'not-a-draw': 1, 'wall-wrong': 1, 'blind-almost': 1, 'blind-quiet': 1 }[r.reason];
      if (r.reason === 'no-key') { play('lid', me1 ? null : D.hideAt(payload.side, D.HIDES[payload.item]?.id ?? 'teapot'), { volume: 0.9 }); if (me1) say(`${D.HIDES[payload.item].empty} No key.`, 4500); return; }
      if (r.reason === 'somebody-lost' || r.reason === 'not-a-draw') { play('crowd', [-9, 2, 0], { volume: 0.9 }); say(REASONS[r.reason], 5000); setTimeout(() => { if (P() && stageOf(P()) === 'draw') say(SAY.again, 6000); }, 4600); return; }
      if (!me1 && !both || action === 'tick' || action === 'caught' || action === 'across') return;
      const text = r.reason === 'jammed' ? `Mr. Tack writes that down first: ${r.left} more second${r.left === 1 ? '' : 's'}.` : r.reason === 'not-your-turn' ? `It isn't your move. ${SIDE[other(mine())]} moves next.` : REASONS[r.reason];
      if (text) { play('no', null, { volume: 0.5 }); say(text, both ? 6500 : 3800); } return;
    }
    const c = me1 ? mine() : other(mine());
    switch (action) {
      case 'glass-take': play('glass', me1 ? null : m.racks[c][1], { volume: 0.6 }); break; case 'glass-put': if (!r.job) play('glass', D.cellAt(payload.cell), { volume: 1 }); break;
      case 'plunger': bumped[c] = 1; if (r.flag === 'start') { play('plunger', null, { volume: 0.6 }); say(`The clock starts. The first hand is White's, and only Black's second can see it.`, 6000); } if (r.flag === 'miss') say(me1 ? 'Not in the red! One step back.' : 'They stopped outside the red. One step back.', 3500); if (r.flag === 'hit' && !r.job) say(`In the red! ${P() ? D.FLAG.hits - P().flag.n : ''} to go. Now the other hand runs.`, 3200); break;
      case 'ding': rung[r.ding] = t; play('ding', null, { volume: me1 ? 0.6 : 1 }); if (!me1) say('DING!', 900); break;
      case 'caught': if (!me1) { play('check', null, { volume: 0.5 }); if (P() && r.square >= 0) beam(P(), r.square, c); } break;
      case 'card-take': case 'card-hang': play('peg', me1 ? null : [13, 1.5, -4.2], { volume: 0.7 }); break;
      case 'put-back': if (me1) play('peg', null, { volume: 0.4 }); break;
      case 'floor-again': say(r.cross ? SAY.back : SAY.again, 5000); break;
      case 'shake': if (r.offered) { play('ding', null, { volume: 0.3 }); say(me1 ? 'You hold out your hand.' : `${nameOf(by)} holds out a hand. Walk up and press E.`, 6000); } break;
      case 'read': if (r.fresh && me1) say('Copied into the notebook (B) for both of you.', 3000); break;
    }
  }

  // ---------- Panels ----------
  const answer = (out) => (r) => { if (r && !r.ok) out.textContent = r.reason === 'jammed' ? `Mr. Tack writes that down first: ${r.left} s.` : r.reason === 'not-your-turn' ? `It isn't your move. ${SIDE[other(mine())]} moves next.` : REASONS[r.reason] ?? ''; };
  // A board to click on: at (64 squares), can(s) where that piece may go, go(from, to)
  function board({ at, from = null, can = null, pressed, lastMove = null, flip = false }) {
    const list = from !== null ? can(from) : [], b = h('div', { class: 'chessboard', style: 'grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr)' });
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { const s = flip ? 7 - f + r * 8 : f + (7 - r) * 8, man = at[s], full = man ? `${SIDE[man[0]]}'s ${manName(man)}, ` : ''; const el = h('button', { type: 'button', class: [isLight(s) ? '' : 'dark', s === from ? 'from' : '', lastMove?.includes(s) ? 'last' : '', list.includes(s) ? `can${man ? ' full' : ''}` : ''].join(' ').trim(), 'aria-label': `${full}${name(s)}`, on: { click: () => pressed(s) } }, h('span', { class: 'coord', textContent: name(s) })); el.dataset.sq = name(s); if (man) el.append(h('img', { src: pieceURL(man), alt: '', draggable: false })); b.append(el); }
    return b;
  }
  const theirs = (b, held) => { for (const el of b.children) held.mark(el, (s) => name(s) === el.dataset.sq); return b; }; // the piece the other one has picked
  const flipped = () => turned ?? false, flipBtn = (redo) => btn('Turn the board', () => { turned = !flipped(); redo(); });
  const spell = (b, t) => { const [x, y] = unpackMove(t); return `${manName(b[x] || 'wP')} ${name(x)} → ${name(y)}`; };
  const moveList = (start, line) => { let b = unpack(start); const box = h('div', { class: 'moves' }); line.forEach((w, i) => { const [x] = unpackMove(w), c = b[x]?.[0] ?? 'w'; box.append(h('b', { textContent: `${i + 1}. ${SIDE[c]}` }), h('span', { textContent: spell(b, w) })); b = after(b, unpackMove(w)); }); return box; };
  const openNote = (k) => ui.open(TITLES[k], (b, p) => { if (k === 'photo') b.append(canvas(1000, 780, (x, w, ht) => X.photograph(x, w, ht, { kings: finalKings(p) }), 50)); if (k.startsWith('chart')) b.append(canvas(300, 520, X.growth, 34)); b.append(paper(TEXTS[k])); }, { wide: true });
  const finalKings = (p) => { let b = unpack(p.game.end.at); for (const w of p.game.end.best.split(' ')) b = after(b, unpackMove(w)); return { w: b.indexOf('wK'), b: b.indexOf('bK') }; };
  const sheetCanvas = (p, c, vh) => canvas(900, 1189, (x, w, ht) => X.scoreSheet(x, w, ht, { game: p.game, color: c }), vh), samplerCanvas = (p, c, vh) => canvas(1000, 1173, (x, w, ht) => X.sampler(x, w, ht, { game: p.game, color: c }), vh);
  const openSheet = (c) => ui.open(`${SIDE[c]}'s score sheet`, (b, p) => b.append(sheetCanvas(p, c, 68), small(c === 'w' ? 'The League\'s way of writing: squares are named after the piece that begins there, and counted from White\'s side. (The Great Split, on the wall, explains it.)' : 'The Union\'s way of writing: a letter and a number for every square.')), { wide: true });
  const openSampler = (c) => ui.open('Cross-stitch on linen', (b, p) => b.append(samplerCanvas(p, c, 70), small(p.done.stitch ? 'It says where the key was.' : 'Letters on half the squares only. The other half of the thread is in the other salon.')), { wide: true });

  // The stand in the hall: last night's moves first, later the floor seen from above
  function openStand() {
    let note = '', redo = () => {};
    const pickedUp = ctx.hand('stand', () => redo()), put = (s) => pickedUp.set(s); // the square your piece is on
    ui.open('The wall board', (b, p) => {
      const c = mine(p), out = h('p', { class: 'note', textContent: note }); redo = () => { b.replaceChildren(); build(); };
      const build = () => {
        const q = P(), s2 = stageOf(q), floor = s2 === 'cross' || s2 === 'draw', open = s2 === 'apart' && !q.done.wall, at = floor ? floorBoard(q) : wallBoard(q), turn = floor ? q.floor.turn : wallTurn(q), list = floor ? q.floor.line : q.wall, from = pickedUp.v;
        const can = (s) => (floor ? floorCan(q, s) : reach(at, s).filter((x) => legal(at, [s, x], c)));
        const pressed = (s) => { if (!floor && !open) return; if (from !== null && can(from).includes(s)) { const m1 = [from, s]; note = ''; put(null); (floor ? act('floor-move', { from: m1[0], to: m1[1] }) : act('wall-move', { from: m1[0], to: m1[1] })).then((r) => { if (r && !r.ok) { answer(out)(r); note = out.textContent; } }); redo(); return; } if (at[s]?.[0] === c && s !== from) { if (turn !== c) { note = `${SIDE[turn]} moves next.`; put(null); } else { note = ''; put(s); } } else { note = at[s] && at[s][0] !== c && from === null ? REASONS['not-yours'] : from !== null && s !== from ? REASONS['cannot-go'] : ''; put(null); } redo(); };
        out.textContent = note; const side = h('div', {}, h('p', { class: 'wf-says', textContent: floor ? (s2 === 'draw' ? `Three moves each, and nobody loses. Move ${q.floor.moves + 1} of 6: ${SIDE[turn]}.` : `The big floor, from above. ${SIDE[turn]} moves next.`) : q.done.wall ? 'Last night\'s position, all there.' : `Before the last ten moves. ${q.wall.length} of 10 played. ${q.wall.length < 10 ? `${SIDE[turn]} moves next.` : ''}` }));
        if (!floor) side.append(moveList(q.game.sheet.start, list)); else if (s2 === 'draw' && list.length) side.append(moveList(q.game.end.at, list)); side.append(out);
        const row = h('div', { class: 'wf-row' }); if (open) row.append(btn('Take one back', () => act('wall-back').then(answer(out)), '', { disabled: !q.wall.length }), btn('Take all back', () => act('wall-back', { all: true }).then(answer(out)), '', { disabled: !q.wall.length })); if (floor && q.floor.moves) row.append(btn('Begin again', () => act('floor-again').then(answer(out)))); row.append(flipBtn(redo)); side.append(row);
        if (open && seen.sheet[c]) side.append(sheetCanvas(q, c, 40)); else if (open) side.append(small('Your own side\'s score sheet is on the lectern in your salon.'));
        b.append(h('div', { class: 'boardside' }, theirs(board({ at, from, can, pressed, lastMove: list.length ? unpackMove(list.at(-1)) : null, flip: flipped() }), pickedUp), side));
      };
      build();
    }, { wide: true, watch: (p) => { const k = [p.wall, p.floor.at, p.floor.moves, stageOf(p), p.done.wall]; if (told.key !== JSON.stringify(k)) { told.key = JSON.stringify(k); put(null); } return k; } });
  }
  function openBlind() {
    let from = null, note = '';
    ui.open('The green table', (b) => {
      const c = mine(), out = h('p', { class: 'note', textContent: note }), redo = () => { b.replaceChildren(); build(); };
      const build = () => {
        const p = P(), full = blindBoard(p), at = full.map((x) => (x && x[0] === c ? x : '')), turn = blindTurn(p), { round, half } = p.blind;
        const can = (s) => { const r = reach(at, s); if (at[s][1] === 'P') { const d = c === 'w' ? 8 : -8; for (const e of [-1, 1]) { const q = s + d + e; if (q >= 0 && q < 64 && Math.abs((q & 7) - (s & 7)) === 1 && !at[q] && !r.includes(q)) r.push(q); } } return r; };
        const pressed = (s) => { if (from !== null && can(from).includes(s)) { const m1 = [from, s]; from = null; act('blind-move', { from: m1[0], to: m1[1] }).then((r) => { if (r && !r.ok) { answer(out)(r); note = out.textContent; } }); note = ''; redo(); return; } if (at[s] && s !== from) { if (turn !== c) { note = `${SIDE[turn]} moves this time. Tell them where your pieces are.`; from = null; } else { from = s; note = ''; } } else from = null; redo(); };
        out.textContent = note; const task = ['White finishes it: mate in ONE move.', 'Black finishes it: mate in ONE move.', half ? `Black has helped (${name(unpackMove(half)[0])} to ${name(unpackMove(half)[1])}). Now White finishes it: mate in ONE move.` : 'Together: Black makes ONE move that helps, then White gives mate.'][Math.min(2, round)];
        b.append(h('div', { class: 'boardside' }, board({ at, from, can, pressed, lastMove: half ? unpackMove(half) : null, flip: flipped() }), h('div', {}, h('p', { class: 'wf-says', textContent: `Board ${Math.min(3, round + 1)} of 3. ${task}` }), small(`You only see ${SIDE[c]}'s pieces. The same board stands in the other salon, with only the other half on it. Talk to each other: "king on e8, rook on a7".`), small('Mate: the king is looked at, and there\'s no way out for him.'), out, h('div', { class: 'wf-row' }, flipBtn(redo)))));
      };
      build();
    }, { wide: true, watch: (p) => { const k = [p.blind]; if (told.blind !== JSON.stringify(k)) { told.blind = JSON.stringify(k); from = null; note = ''; } return k; }, shut: (p) => p.done.blind });
  }
  // The board in the playroom: anybody may push the pieces around on it, to try things. It's only a board.
  function openChild() {
    let redo = () => {};
    const sand = ctx.draft('sand', () => ({ at: unpack(P().game.cards.start), last: null }), () => redo()), held = ctx.hand('child', () => redo());
    ui.open('The little board', (b) => {
      redo = () => { b.replaceChildren(); build(); };
      const build = () => {
        const p = P(), { at, last: moved } = sand.v, from = held.v; const pressed = (s) => { if (from !== null && s !== from) { sand.set({ at: after(at, [from, s]), last: [from, s] }); held.set(null); play('tap', null, { volume: 0.5 }); } else held.set(from === s || !at[s] ? null : s); };
        const row = (i) => { const q = p.pegs[i]; return [h('b', { textContent: `${i + 1}. ${i % 2 ? 'Mildred' : 'Horace'}` }), h('span', { textContent: q === null ? '…' : X.moveWords(p.game, q) })]; };
        b.append(h('div', { class: 'boardside' }, theirs(board({ at, from, can: () => [], pressed, lastMove: moved, flip: flipped() }), held), h('div', {}, h('p', { class: 'wf-says', textContent: 'This is how it stood when these ten cards began. Horace (Black) goes first.' }), small('You can push the pieces about to try things. It\'s only a board, so nobody minds and nothing happens.'), h('div', { class: 'wf-row' }, btn('Put it back', () => { sand.reset(); held.set(null); }), flipBtn(redo)), h('div', { class: 'divider', textContent: 'On the line so far' }), h('div', { class: 'moves' }, ...[...Array(10).keys()].flatMap(row)))));
      };
      build();
    }, { wide: true, watch: (p) => p.pegs });
  }
  const cardFigure = (p, i, extra = null) => { const x = X.cardText(p.game, i); return h('figure', {}, canvas(480, 432, (c, w, ht) => X.cardFront(c, w, ht, { game: p.game, i }), 40), h('figcaption', {}, x.text, h('b', { textContent: `${x.move}.` }), extra)); };
  function openCard(i) {
    let out = null;
    ui.open(i % 2 ? 'From Aunt Mildred' : 'From Uncle Horace', (b, p) => {
      const c = mine(p), my = (i % 2 ? 'w' : 'b') === c, x = X.cardText(p.game, i); out = small(out?.textContent ?? ''); play('page', null, { volume: 0.4 });
      b.append(canvas(640, 576, (g, w, ht) => X.cardFront(g, w, ht, { game: p.game, i }), 38), paper(`${x.text}\n\n${x.move}.`), out);
      if (!p.done.cards) b.append(my ? btn('Take this card', () => act('card-take', { card: i }).then((r) => { if (r?.ok) ctx.closePanel(); else answer(out)(r); }), 'primary', { disabled: Boolean(hand(p)) || cardHeld(p, i) }) : small(`Only ${SIDE[other(c)]}'s second hangs up the ${i % 2 ? 'cream' : 'brown'} ones.`));
    }, { watch: (p) => [p.pegs, p.hands, p.done.cards] });
  }

  function glassPage(p) {
    const c = mine(p), n = D.glassCounts(D.glassSolution(p.game))[other(c)], clues = D.glassClues(p.game), at = glassBoard(p), b = h('div', { class: 'chessboard', style: 'grid-template-columns:repeat(6,1fr);grid-template-rows:repeat(6,1fr);width:min(50vh,420px,100%)' });
    for (let r = 5; r >= 0; r--) for (let f0 = 0; f0 < 6; f0++) { const f = c === 'w' ? f0 : 5 - f0, i = f + r * 6; const el = h('button', { type: 'button', class: `shut ${(f + r) % 2 ? '' : 'dark'}`, tabIndex: -1 }, h('span', { class: 'coord', textContent: D.glassName(i) })); if (at[i]) el.append(h('img', { src: pieceURL(at[i]), alt: '' })); if (clues.includes(i)) el.append(h('i', { class: c === 'w' ? '' : 'white', textContent: String(n[i]) })); b.append(el); }
    return h('div', {}, b, small(`Your side of the glass, as it stands. The numbers count how many of ${SIDE[other(c)]}'s pieces guard that square. The other side has other numbers, about yours.`));
  }
  function openBook() {
    play('page', null, { volume: 0.4 }); let body = null;
    const pages = () => { const p = P(), out = [{ title: 'How they move', make: () => h('div', {}, h('div', { class: 'wf-rules' }, ...RULES.flatMap(([k, text]) => [h('img', { src: pieceURL(`${mine(p)}${k}`), alt: '' }), h('span', { textContent: text })])), paper(WORDS)) }]; for (const c of D.COLORS) if (seen.sheet[c]) out.push({ title: `${SIDE[c]}'s sheet`, make: () => sheetCanvas(p, c, 62) }); if (seen.glass && !p.done.glass) out.push({ title: 'The glass', make: () => glassPage(p) }); for (const c of D.COLORS) if (seen.sampler[c]) out.push({ title: `Sampler, ${c === 'w' ? 'light' : 'dark'}`, make: () => samplerCanvas(p, c, 62) }); if (p.door) out.push({ title: 'Postcards', make: () => h('div', { class: 'wf-cards' }, ...p.game.cards.deal.map((i) => cardFigure(p, i, h('small', { textContent: p.pegs.includes(i) ? `on peg ${p.pegs.indexOf(i) + 1}` : cardHeld(p, i) ? 'in somebody\'s hand' : 'on the shelf' })))) }); const read = Object.keys(p.read).filter((k, i, a) => a.findIndex((x) => TEXTS[x] === TEXTS[k]) === i); out.push({ title: 'What we\'ve read', make: () => paper(read.length ? read.map((k) => `${TITLES[k].toUpperCase()}\n${TEXTS[k]}`).join('\n\n· · ·\n\n') : 'Nothing yet. Whatever either of you reads out there is copied here for both.') }); return out; };
    const redo = () => { const all = pages(); page = clamp(page, 0, all.length - 1); body.replaceChildren(h('div', { class: 'wf-tabs' }, ...all.map((q, i) => btn(q.title, () => { page = i; redo(); }, i === page ? 'on' : ''))), all[page].make()); };
    ui.open('Your notebook', (b) => { body = h('div'); b.append(body); redo(); }, { wide: true, watch: (p) => [p.read, p.pegs, p.glass, p.door], onKey: (e) => { if (e.code !== 'ArrowRight' && e.code !== 'ArrowLeft') return false; page += e.code === 'ArrowRight' ? 1 : -1; redo(); return true; } });
  }
  function openHints() {
    let text = 'I\'m fifteen, I run the wall board, and I\'ve watched every game in this hall. I\'ll tell you a little, then a lot, then nearly everything. Ask me three times.'; told.wave = t + 3; play('talk', m.pim, { volume: 0.8 });
    const said = ctx.draft('hints', { text: '' }, () => { text = said.v.text; const el = document.querySelector('#panel-body .screen-text'); if (el) el.textContent = text; });
    if (said.v.text) text = said.v.text;
    ui.open('Pim', (b, p) => {
      const ids = availableHints(p), out = h('div', { class: 'screen-text', textContent: text }), nm = (id) => D.HINTS.find((x) => x.id === id).name, show = (id, n) => { text = `${nm(id)} · ${n}/3\n"${D.hintText(P(), id, n)}"`; const el = document.querySelector('#panel-body .screen-text') ?? out; el.textContent = text; };
      b.append(out, h('div', { class: 'list' }, ...ids.map((id) => { const used = p.hints[id] ?? 0; return h('button', { type: 'button', on: { click: () => { if (used >= 3) return show(id, 3); act('hint', { puzzle: id }).then((r) => { if (r?.ok) { play('talk', null, { volume: 0.4 }); said.set({ text: `${nm(id)} · ${r.level}/3\n"${D.hintText(P(), id, r.level)}"` }); } }); } } }, nm(id), h('small', { textContent: used ? `${used} of 3 asked${used < 3 ? ' · press for the next' : ''}` : 'Not asked yet' })); })));
      if (ids.some((id) => p.hints[id])) b.append(h('div', { class: 'wf-tabs', style: 'margin-top:10px' }, ...ids.flatMap((id) => Array.from({ length: p.hints[id] ?? 0 }, (_, i) => btn(`${nm(id)} ${i + 1}`, () => show(id, i + 1))))));
    }, { wide: true, watch: (p) => [p.hints, availableHints(p)] });
  }

  draw(createPuzzle(), true);

  // ---------- HUD ----------
  const clockText = (ms) => { const s = Math.floor(ms / 1000), hr = Math.floor(s / 3600); return `${hr ? `${hr}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}` : Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  function status(s) {
    const p = s.puzzle; if (!s.startedAt) return `Waiting for the other second: ${s.players?.length ?? 1} of 2`; if (p.won) return 'Nobody lost.';
    const st = stageOf(p), ok = (k) => (p.done[k] ? '✓' : '–'), c = mine(p), turn = p.floor.turn === c ? 'your move' : `${SIDE[p.floor.turn]}'s move`;
    const line = st === 'apart' ? `What happened ${ok('wall')}  What is there ${ok('glass')}  What comes next ${ok('blind')}` : st === 'cross' ? `Cross the floor · ${p.across[c] ? 'you\'re over' : 'you\'re not over yet'} · ${turn}` : st === 'free' ? `The key ${ok('stitch')}  The clock ${ok('flag')} ${p.flag.at !== null && !p.done.flag ? `(${p.flag.n} of ${D.FLAG.hits})` : ''}` : st === 'cards' ? `Postcards on the line: ${p.pegs.filter((x) => x !== null).length} of 10` : st === 'draw' ? `Nobody loses · move ${p.floor.moves + 1} of 6 · ${turn}` : 'Shake hands';
    return `You're ${SIDE[c]}'s second · ${line}`;
  }
  function placeName() { const { x, z } = eye(), side = z > 0 ? 'White' : 'Black'; if (x > 9.55 && Math.abs(z) < 4.6) return 'The playroom'; if (Math.abs(z) < 10.75 && x > -12.45) return Math.abs(z) < 6.4 && x < 6.4 ? `On ${name(Math.max(0, D.squareOf(x, z)))}` : x > 6.4 && Math.abs(z) < 3 ? 'Under the wall board' : `${side}'s apron`; if (x < -12.4 && Math.abs(z) < 10.9) return `The glass passage, ${side}'s side`; return x < -5.15 ? `${side}'s back passage` : `${side}'s salon`; }
  const carrying = (q) => (q.man ? `${SIDE[q.man[0]].toLowerCase()}'s ${manName(q.man)}, for the glass` : `a card from ${q.card % 2 ? 'Aunt Mildred' : 'Uncle Horace'}`);

  return {
    root, background: SKY, fog: new THREE.Fog(SKY, 60, 260), bounds, interactables, named: { pim: m.pim, clock: m.dials[1] },
    lobbyView: { position: [4.6, 2.9, 10.0], lookAt: [-2.2, 1.0, -3] },
    intro: INTRO,
    help: 'WASD move · Shift sprint · Space jump · C crouch · E use, or move a big piece you point at · Q put back · B notebook · H hints · Enter chat · Esc menu',
    apply, prompt, interact, release() {}, update,
    event(msg) { react(msg.action, msg.payload ?? {}, msg.result, msg.from ?? msg.id ?? msg.by ?? ''); },
    key(e) {
      const p = P(); if (!p) return false;
      if (e.code === 'KeyH') { openHints(); return true; } if (e.code === 'KeyB') { openBook(); return true; }
      if (e.code === 'KeyQ') { if (hand(p)) { act('put-back'); return true; } if (chosen(p) !== null) { drop(); return true; } }
      return false;
    },
    hud(s) {
      const p = s.puzzle, got = hand(p), k = clockNow(p, hostNow()), turn = p.clock.turn, run = p.clock.since !== null ? `${SIDE[turn]}'s clock ${clockText(k[turn])} · ` : '';
      return { status: status(s), holding: `${got ? `Holding ${carrying(got)} · <kbd>Q</kbd> put back · ` : chosen(p) !== null ? `Moving your ${manName(p.game.men[chosen(p)])} from ${name(p.floor.at[chosen(p)])} · <kbd>Q</kbd> never mind · ` : ''}${run}${placeName()} · <kbd>B</kbd> notebook · <kbd>H</kbd> hints` };
    },
    heldBy(s, id) { const q = s.puzzle.hands[id]; return !q ? null : q.man ? m.glassMen[q.man] : m.cards[q.card]; },
    playerTag: (pl) => { const p = state?.puzzle, q = p?.hands[pl.id]; return p?.sides[pl.id] ? ` · ${SIDE[p.sides[pl.id]]}${q ? `, ${q.man ? manName(q.man) : 'a card'}` : ''}` : ''; },
    ending(s) {
      const p = s.puzzle, secs = Math.round((s.escapedAt - s.startedAt) / 1000), slips = Object.entries(p.slips), k = p.hintCount, who = (c) => s.players.find((pl) => p.sides[pl.id] === c)?.name ?? '…';
      return {
        title: 'Nobody Lost',
        lines: [
          '12½ to 12½. The title is shared, for the first time ever, and the League and the Union are having lunch in the same cafeteria.',
          { text: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, stat: true },
          `White, ${who('w')}: ${clockText(p.clock.w)} · Black, ${who('b')}: ${clockText(p.clock.b)}`,
          slips.length ? `Along the way: ${slips.map(([a, c]) => `${a}${c > 1 ? ` (x${c})` : ''}`).join(', ')}.` : 'Not one wrong move from either side. Mr. Tack has framed the score sheet.',
          k ? `Pim whispered ${k} time${k > 1 ? 's' : ''}` : 'Nobody asked Pim anything. Pim is a little hurt.',
        ],
        delay: 19000,
      };
    },
    dispose() { for (const l of Object.values(loops)) l?.stop?.(); root.traverse((o) => { o.geometry?.dispose?.(); }); },
  };
}
