// Guest Star, the players' side: draws the House of the Open Flower from the room state and turns
// aiming and E into actions for the host (rules.js). Opens the close-ups: the sight, the scribe's
// pegs, the year wheels, the things to read, Linus's house book (B) and Posy's hints (H).
import * as THREE from 'three';
import { audio } from '../../audio.js';
import { softSolids } from '../../drop.js';
import { buildWorld } from './world.js';
import { registerSounds } from './sounds.js';
import * as D from './data.js';
import * as X from './textures.js';
import { availableHints, createPuzzle, doorOpen, doneCount, chamberOpen, standing, lightDone } from './rules.js';
import { INTRO } from './intro.js';

const REASONS = {
  'too-far': 'Get a little closer.', 'already-done': 'That one\'s already right. Its star is lit.', bad: 'That won\'t work.', finished: 'The roof is open. Go and look up!',
  'not-yet': 'Not yet: the house is still shut for the night.', 'hands-full': 'Your hands are full. Put that down first (Q).', 'someone-else': 'Somebody\'s got that one.', 'empty-handed': 'You aren\'t carrying anything.',
  'need-tile': 'You need a tile in your hands first.', 'need-piece': 'Pick up one of the pieces first.', 'need-lamp': 'Fetch a lamp from the bench first.', taken: 'There\'s one there already.', 'no-cushion': 'No cushion, no seat. They\'re very firm about it.',
  'no-pegs': 'He needs at least one peg pulled.', 'no-bricks': 'That\'s all thirteen bricks. Take some off another stack (Q).', 'too-high': 'Four high is as high as they\'ll go.', 'no-brick-there': 'There\'s no brick there to take.',
  'years-wrong': 'The wheels grind and stick. Not those years.', 'wheels-stuck': 'It won\'t turn. The hall holds all the wheels until its floor is right.', 'ropes-tied': 'The ropes are tied up tight. Only Linus knows the knots.', 'petal-open': 'That petal is open already.', 'no-hint': 'Posy has nothing more to say about that one.', 'not-holding': '', 'unknown-action': '', 'unknown-player': '',
};
const NUM = ['I', 'II', 'III', 'IV'];
const CHAMBER_NAME = Object.fromEntries(D.CHAMBERS.map(([k, n]) => [k, n]));
const TURN_NAME = { mirror: 'FOLD', quarter: 'QUARTER TURN', half: 'HALF TURN' };

export function createMap(ctx) {
  registerSounds(audio);
  const { root, interactables, m } = buildWorld();

  // ---------- State ----------
  let state = null, last = null, refresh = null, toldStart = false, t = 0, holding = null, held = false, lastTick = 0, wonAt = null, bookPage = 0, balls = D.CANDLE_BALLS, litSince = 0;
  const shown = {}, loops = {};
  const P = () => state?.puzzle;
  const me = () => ctx.selfId();
  const hostNow = () => ctx.hostNow?.() ?? Date.now();
  const eye = () => ctx.camera.position;
  const play = (name, where, opts = {}) => audio.play(name, { position: where ? (Array.isArray(where) ? where : where.getWorldPosition(new THREE.Vector3()).toArray()) : undefined, ...opts });
  const nameOf = (id) => state?.players?.find((pl) => pl.id === id)?.name ?? 'Somebody';
  const names = () => (state?.players ?? []).map((pl) => pl.name).join(', ');
  const people = () => Math.max(1, state?.players?.length ?? 3);
  const hand = (p = P()) => p?.hands[me()] ?? null;
  const minutes = (now = hostNow()) => (state?.startedAt ? Math.max(0, ((state.escapedAt ?? now) - state.startedAt) / 60000) : 0);
  const once = (key, value, fn) => { const k = JSON.stringify(value); if (shown[key] !== k) { shown[key] = k; fn(); } };
  document.fonts?.ready.then(() => { for (const k of Object.keys(shown)) delete shown[k]; if (P()) draw(P(), true); }).catch(() => {});

  // ---------- Drawing the state ----------
  function apply(next) {
    state = next;
    const p = next.puzzle, q = last;
    last = JSON.parse(JSON.stringify(p));
    draw(p, !q);
    if (q) changes(q, p); else balls = D.ballsLeft(minutes());
    if (next.startedAt && !toldStart) { toldStart = true; if (p.phase === 'floor1') setTimeout(() => { play('gs-page', null, { volume: 0.5 }); ctx.toast(D.POSY_SAYS.start, 14000); }, 1200); }
    if (!loops.crickets) loops.crickets = audio.emitter('gs-crickets', { position: [11, 1, 11], volume: 0.5 });
    // (news from before the host heard about my hold doesn't end it)
    if (holding) { if (p.holds[holding] === me()) held = true; else if (held) holding = null; }
    refresh?.();
  }
  const shut = (id, open, snap) => { const d = m.doors[id]; if (open === d.open) return; d.open = open; d.s.userData.collider = !open; d.s.visible = !open; if (snap) { d.k = open ? 1 : 0; pose(d); } ctx.emit?.('colliders-changed'); };
  const pose = (d) => { const o = d.g.children[0], k = Math.max(0.02, 1 - d.k); o.scale.y = k; o.position.y = (-D.DOOR.h / 2) * k; d.g.visible = d.k < 0.985; };
  function draw(p, snap) {
    for (const d of D.DOORS) shut(d.id, doorOpen(p, d.id), snap);
    // the star floor and the sayings on the wall
    const show = standing(p.phase), n = people();
    once('floor', [p.phase, p.round, n, p.stand !== null, p.hints.floor1 ?? 0, p.hints.floor2 ?? 0], () => {
      const full = D.fullPattern(p.round), gaps = D.gapsFor(p.round, n), told = (p.phase === 'floor1' ? p.hints.floor1 : p.hints.floor2) >= 3;
      const past = !show;
      m.starFloor.userData.tex.userData.redraw({ lit: past ? [...D.fullPattern(p.phase === 'rooms' ? 0 : 2)] : [...full].filter((i) => p.stand !== null || !gaps.includes(i)), show: show && told ? gaps : [], glow: p.stand !== null || past });
      for (const s of m.sayings) s.userData.tex.userData.redraw(show ? { title: `${gaps.length} star${gaps.length > 1 ? 's have' : ' has'} gone out. Stand in the gaps.`, text: D.TURN_TEXT[D.ROUNDS[p.round].turn] } : p.phase === 'rooms' ? { title: 'Put seven rooms right', text: 'Each one lights a star. A lit room opens the corner rooms beside it.' } : p.phase === 'wheels' ? { title: 'Bring the light to the last door', text: 'Turn the floors with the brass wheels. No line may point at nothing.' } : { title: 'The roof opens once', text: 'Two ropes at a time. Look up: the gold edge is on the petal that lies on top.' });
    });
    for (const [k, , r] of D.CHAMBERS) once(`star-${k}`, p.done[k], () => { m.stars[k].material.emissiveIntensity = p.done[k] ? 0.95 : 0; m.stars[k].material.color.set(p.done[k] ? '#e3a02c' : '#767b92'); for (const o of m.plaques[r] ?? []) o.userData.tex.userData.redraw({ lit: p.done[k] }); });
    once('star-last', lightDone(p), () => { m.stars.last.material.emissiveIntensity = lightDone(p) ? 0.95 : 0; });
    // the rings
    p.rings.forEach((v, i) => once(`crank${i}`, v, () => m.cranks[i].userData.tex.userData.redraw({ i, n: v })));
    if (snap) p.rings.forEach((v, i) => { m.rings[i].userData.a = undefined; });
    // the tiles
    const inHand = {}; for (const h of Object.values(p.hands)) { if (h.tile !== undefined) inHand[h.tile] = true; if (h.piece) inHand[h.piece] = true; if (h.lamp) inHand[h.lamp] = true; }
    m.tiles.forEach((g, i) => {
      const place = p.panel.findIndex((q) => q?.[0] === i); g.visible = !inHand[i];
      if (place >= 0) { const at = D.panelAt(place); g.position.set(15.345, at[1], at[2]); g.rotation.set(0, -Math.PI / 2, 0); g.scale.setScalar(1); g.userData.face.rotation.z = -p.panel[place][1] * Math.PI / 2; }
      else { const [x, y, z] = D.TILE_HOMES[i], south = z > 5; g.scale.setScalar(0.74); g.userData.face.rotation.z = -p.turns[i] * Math.PI / 2; if (i === 6) { g.position.set(x - 0.12, y + 0.205, z); g.rotation.set(-0.3, Math.PI / 2, 0, 'YXZ'); } else if (south || z > 14) { g.position.set(x, y + 0.2, z + 0.04); g.rotation.set(-0.3, Math.PI, 0, 'YXZ'); } else if (i === 4) { g.position.set(x, y + 0.02, z); g.rotation.set(-Math.PI / 2, 0, Math.PI, 'YXZ'); } else if (i === 8) { g.position.set(x, y + 0.02, z - 0.05); g.rotation.set(-Math.PI / 2, 0, 0, 'YXZ'); g.scale.setScalar(0.62); } else { g.position.set(x, y + 0.2, z - 0.04); g.rotation.set(-0.3, 0, 0, 'YXZ'); } }
    });
    // the pieces
    D.PIECES.forEach((pc, i) => { const g = m.pieces[pc.id], sq = p.board.indexOf(pc.id); g.visible = !inHand[pc.id]; g.position.set(...(sq >= 0 ? D.squareAt(sq) : D.pieceHome(i))); g.rotation.y = sq >= 0 ? 0.35 : 0; });
    // the scribe's slate
    // (update() draws it stroke by stroke)
    // the bricks and their shadows
    once('stacks', p.stacks, () => { p.stacks.forEach((h, i) => m.stacks[i].userData.bricks.forEach((b, k) => { b.visible = k < h; })); const s = D.shadowsOf(p.stacks); s.north.forEach((h, i) => { m.shadeN[i].visible = h > 0; m.shadeN[i].scale.y = Math.max(0.01, h * D.PLINTH.brick); }); s.east.forEach((h, i) => { m.shadeE[i].visible = h > 0; m.shadeE[i].scale.y = Math.max(0.01, h * D.PLINTH.brick); }); });
    // the lamps
    D.SIGNS.forEach(([s], i) => { const g = m.lamps[s], h = p.hooks.indexOf(s); g.visible = !inHand[s]; if (h >= 0) { const q = D.hookAt(h); g.position.set(q[0] - 0.02, q[1] - 0.44, q[2]); g.rotation.y = 0; } else { g.position.set(...D.lampHome(i)); g.rotation.y = 0; } g.userData.lit.emissiveIntensity = p.done.thread ? 1.1 : h >= 0 ? 0.6 : 0.2; });
    // the years
    once('years', [p.years, p.done.years], () => { for (const d of D.YEAR_DIALS) m.dials[d.id].userData.tex.userData.redraw(p.years?.[d.id] ?? null); });
    // the turning floors
    for (const id of D.DISC_IDS) { const q = m.discs[id]; if (q.turn === null || snap) { q.turn = p.discs[id]; q.g.rotation.y = -q.turn * Math.PI / 2; } else if (p.discs[id] !== q.turn % 4) q.turn += (p.discs[id] - (q.turn % 4) + 4) % 4; }
    // the last room, and the roof
    const awake = p.phase === 'roof' || p.phase === 'open';
    m.linusBed.visible = !awake; m.linusUp.visible = awake; m.blanket.scale.z = awake ? 0.4 : 0.95; m.blanket.position.y = awake ? 0.52 : 0.66;
    m.guest.visible = awake;
    if (snap) m.petals.forEach((leaf, i) => { leaf.userData.k = p.petals[D.pairOf(i)] ? 1 : 0; });
  }
  // Things that just happened, told once to everybody (from the state, so nobody misses them)
  function changes(q, p) {
    if (q.stand === null && p.stand !== null) play('gs-click', [0, 0.5, 0], { volume: 0.9 });
    if (q.phase === 'floor1' && p.phase !== 'floor1') { play('gs-screen', [0, 1.4, 0], { volume: 1 }); play('gs-good', null, { volume: 0.5 }); ctx.toast(D.POSY_SAYS.opened, 12000); }
    let wait = 0;
    for (const [k] of D.CHAMBERS) if (p.done[k] && !q.done[k]) { play('gs-good', null, { volume: 0.6 }); ctx.toast(D.POSY_SAYS[k], 8000); wait = 6500; if (k === 'thread') play('gs-lamp', [15, 2, 9.5], { volume: 0.8 }); }
    if (q.phase !== 'floor1' && D.DOORS.some((d) => doorOpen(p, d.id) && !doorOpen(q, d.id))) for (const d of D.DOORS) if (doorOpen(p, d.id) && !doorOpen(q, d.id)) play('gs-screen', [d.at[0], 1.4, d.at[1]], { volume: 0.9 });
    if (p.phase === 'floor2' && q.phase === 'rooms') setTimeout(() => { if (P()?.phase === 'floor2') ctx.toast(D.POSY_SAYS.seven, 9000); }, wait);
    if (p.round === 2 && q.round === 1 && p.phase === 'floor2') { play('gs-good', null, { volume: 0.5 }); ctx.toast('The floor clicks round. New stars, new gaps, and a new saying on the wall.', 7000); }
    if (p.phase === 'wheels' && q.phase === 'floor2') { play('gs-stone', null, { volume: 0.7 }); play('gs-good', null, { volume: 0.5 }); ctx.toast(D.POSY_SAYS.wheels, 9000); }
    if (p.phase === 'wake' && q.phase === 'wheels') { play('gs-light', null, { volume: 0.8 }); ctx.toast(D.POSY_SAYS.light, 9000); }
    if (p.phase === 'roof' && q.phase === 'wake') { play('gs-page', null, { volume: 0.4 }); ctx.toast(D.POSY_SAYS.awake, 15000); }
    if (p.slips['lamps blown out'] !== q.slips['lamps blown out']) { play('gs-puff', [14.5, 1.9, 9.5], { volume: 0.9 }); ctx.toast('A little wind comes over the wall, and all six lamps go out. They end up back on the bench. Not that order, then.', 7000); }
    if (p.slips['wrong year'] !== q.slips['wrong year']) play('gs-creak', D.YEAR_WHEELS, { volume: 0.7 });
    p.petals.forEach((o, i) => { if (o && !q.petals[i]) play('gs-petal', [0, 4, 0], { volume: 1 }); });
    if (p.slips['stuck petal'] !== q.slips['stuck petal']) { play('gs-creak', [0, 4, 0], { volume: 0.9 }); ctx.toast('CREAK. Something still lies on top of that petal. The ropes tangle for a moment.', 6000); }
    if (p.won && !q.won) { wonAt = performance.now(); ctx.closePanel?.(); }
  }

  // ---------- Every frame ----------
  const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
  const fwd = new THREE.Vector3(), rt = new THREE.Vector3(), up = new THREE.Vector3();
  const changedSolids = () => ctx.emit?.('colliders-changed');
  function update(dt, s) {
    t += dt;
    const p = s?.puzzle;
    if (!p) return;
    const now = hostNow();
    for (const d of Object.values(m.doors)) if (d.open && d.k < 1) { d.k = Math.min(1, d.k + dt / 1.5); pose(d); }
    // the rings glide to their settings, the short way
    p.rings.forEach((v, i) => { const g = m.rings[i], want = (v * Math.PI) / 12; if (g.userData.a === undefined) g.userData.a = want; let d = (want - g.userData.a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; g.userData.a += d * (1 - Math.exp(-9 * dt)); g.rotation[['y', 'x', 'z'][i]] = g.userData.a; });
    // the floors turn; when they're all still, the light runs along whatever's joined
    let moving = false;
    for (const id of D.DISC_IDS) { const q = m.discs[id], want = -q.turn * Math.PI / 2; if (Math.abs(q.g.rotation.y - want) > 0.004) { q.g.rotation.y = damp(q.g.rotation.y, want, 5, dt); moving = true; } else q.g.rotation.y = want; }
    const flows = p.phase === 'wheels' || lightDone(p), lit = flows && !moving ? D.lightReaches(p.discs) : [];
    litSince = flows ? litSince + dt : 0;
    const glow = (mat, on, rate = 4) => { mat.emissiveIntensity = damp(mat.emissiveIntensity, on ? 0.75 + 0.12 * Math.sin(t * 2.2) : 0, rate, dt); };
    for (const id of D.DISC_IDS) glow(m.discs[id].mat, lit.includes(id));
    for (const [k, o] of Object.entries(m.runs)) { const id = k.slice(0, -1), side = Number(k.slice(-1)); const on = id === 'hall' ? flows : id === 'nw' ? side === 2 && lightDone(p) && !moving : lit.includes(id) && D.opens(id, p.discs[id], side); glow(o.material, on); }
    if (flows && !lightDone(p)) for (const w of Object.values(m.wheels)) w.position.y = 0.95 + Math.max(0, Math.sin(t * 2.4)) * 0.015;
    for (const id of D.DISC_IDS) m.wheels[id].rotation.y = m.discs[id].g.rotation.y * 2;
    // the scribe at work
    const st = p.scribe, part = st ? Math.min(1, (now - st.at) / D.SCRIBE_MS) : 0;
    once('slate', st ? [st.strokes, Math.floor(part * 10)] : null, () => m.slate.userData.tex.userData.redraw({ strokes: st?.strokes ?? [], part: Math.floor(part * 10) / 10 + 0.001 }));
    m.arm.rotation.y = st && part < 1 ? Math.sin(t * 3.1) * 0.35 - 0.2 : damp(m.arm.rotation.y, 0.35, 3, dt); m.arm.rotation.z = st && part < 1 ? Math.sin(t * 4.3) * 0.25 : damp(m.arm.rotation.z, -0.1, 3, dt);
    // petals fold back
    m.petals.forEach((leaf, i) => { const want = p.petals[D.pairOf(i)] ? 1 : 0; leaf.userData.k ??= want; leaf.userData.k = leaf.userData.k < want ? Math.min(want, leaf.userData.k + dt / 2.6) : want; const k = leaf.userData.k, e = k * k * (3 - 2 * k); const pull = p.holds[`rope${i}`] ? 0.02 + Math.sin(t * 20) * 0.004 : 0; leaf.rotation.x = e * 2.35 + (want ? 0 : pull); });
    m.ropes.forEach((g, i) => { g.position.y = damp(g.position.y, p.holds[`rope${i}`] ? -0.12 : 0, 8, dt); });
    // everybody nudges the host while there's something only time can settle
    const mine = Math.max(0, (s.players ?? []).findIndex((pl) => pl.id === me())), on = D.cellOf([eye().x, 0, eye().z]) >= 0;
    const due = (standing(p.phase) && s.startedAt && (on || mine === 0)) || Object.keys(p.pulls).length > 0;
    if (due && performance.now() - lastTick > 420 + mine * 40) { lastTick = performance.now(); ctx.request('tick', {}); }
    if (holding && Math.hypot(D.ROPES[Number(holding.slice(4))][0] - eye().x, D.ROPES[Number(holding.slice(4))][2] - eye().z) > 2.6) release();
    if (m.linusUp.visible && !m.linusSolid.userData.collider) softSolids([m.linusSolid], changedSolids);
    // the candle clock
    const mins = minutes(now), left = D.ballsLeft(mins); m.candle.scale.y = Math.max(0.04, 1 - mins / (D.CANDLE_BALLS * D.BALL_MIN)); m.flame.position.y = 1.1 + 0.8 * m.candle.scale.y + 0.05 + Math.sin(t * 9) * 0.004; m.flame.visible = left > 0 || p.won;
    m.balls.forEach((b, i) => { b.visible = i < left; });
    if (left < balls) { balls = left; if (s.startedAt && !p.won) { play('gs-ball', D.CLOCK, { volume: 0.9 }); ctx.toast(left ? `Clang. A ball drops from the candle clock: ${left} left.` : D.POSY_SAYS.low, left ? 3500 : 9000); } }
    // small life
    m.lanterns.forEach((l, i) => { l.rotation.z = Math.sin(t * 0.8 + i) * 0.018; });
    const blink = t % 4.6 < 0.13 ? 0.1 : 1; for (const e of [...m.posy.userData.eyes, ...m.linusUp.userData.eyes]) e.scale.y = blink; for (const e of m.linusBed.userData.eyes) e.scale.y = 0.14;
    m.posy.position.y = 0.2 + Math.abs(Math.sin(t * 1.7)) * 0.015; m.goatHead.rotation.x = Math.sin(t * 0.6) * 0.12 + ((m.goat.userData.until ?? 0) > t ? Math.sin(t * 14) * 0.18 : 0); m.goatHead.rotation.y = Math.sin(t * 0.37) * 0.3; m.blanket.scale.x = 1.45 + (m.linusBed.visible ? Math.sin(t * 1.4) * 0.02 : 0);
    if (m.guest.visible) m.guest.material.opacity = 0.9 + 0.08 * Math.sin(t * 1.3);
    // what I'm carrying: a tile shows how it's turned
    const h = hand(p); m.held.visible = h?.tile !== undefined;
    if (m.held.visible) { once('held', [h.tile], () => { m.heldTile.material.map = m.tiles[h.tile].userData.face.material.map; m.heldTile.material.needsUpdate = true; }); const c = ctx.camera; c.getWorldDirection(fwd); rt.set(1, 0, 0).applyQuaternion(c.quaternion); up.set(0, 1, 0).applyQuaternion(c.quaternion); m.held.position.copy(c.position).addScaledVector(fwd, 0.55).addScaledVector(rt, 0.27).addScaledVector(up, -0.16); m.held.quaternion.copy(c.quaternion); m.heldTile.rotation.z = -h.turn * Math.PI / 2; }
    if (p.won) finale();
  }

  // ---------- The Guest ----------
  const beats = new Set();
  function finale() {
    if (wonAt == null) return;
    const el = (performance.now() - wonAt) / 1000, at = (k, sec, fn) => { if (el >= sec && !beats.has(k)) { beats.add(k); fn(); } };
    at('sky', 1.2, () => { play('gs-finale', null, { volume: 0.8 }); ctx.toast(D.POSY_SAYS.won, 8000); });
    at('wave', 9.5, () => ctx.toast(D.POSY_SAYS.end, 11000));
  }

  // ---------- What the crosshair says ----------
  const left = (until) => Math.max(0, Math.ceil((until - hostNow()) / 1000));
  function prompt(obj) {
    const p = P();
    if (!p) return '';
    const u = obj.userData, got = hand(p);
    switch (u.id) {
      case 'door': { const d = D.DOORS.find((x) => x.id === u.door); if (doorOpen(p, u.door)) return ''; return d.b === 'nw' ? 'The last door. Somebody\'s snoring behind it.' : p.phase === 'floor1' ? 'A cedar screen, folded shut for the night' : `${D.ROOMS[d.b].name}: opens when a room beside it is put right`; }
      case 'night-door': return 'The night door. It opens again in the morning.';
      case 'wheel': return p.phase === 'wheels' ? `E · Turn this floor a quarter${D.DRAGS[u.floor] ? ` (its chain also turns ${D.ROOMS[D.DRAGS[u.floor]].name.replace('The ', 'the ')})` : ''}` : lightDone(p) ? 'The floors are where they should be' : 'A brass wheel. It won\'t budge yet.';
      case 'clock': { const n = D.ballsLeft(minutes()); return n ? `The candle clock · ${n} ball${n > 1 ? 's' : ''} left, one every ${D.BALL_MIN} minutes. The Guest sets with the last one.` : 'The candle clock has burned down'; }
      case 'posy': return 'E · Ask Posy for a hint';
      case 'book': return 'E · Linus\'s house book';
      case 'linus': return p.phase === 'wake' ? 'E · Wake Linus, gently' : 'Linus, 86. Snoring like a bear.';
      case 'linus-up': return 'E · Ask Linus';
      case 'crank': return p.done.rings ? `The ${D.RINGS[u.ring].name} ring` : `The ${D.RINGS[u.ring].name} ring's handle, at ${p.rings[u.ring]} · E forward · Q back`;
      case 'sight': return p.done.rings ? 'E · Look: a bead on every star' : 'E · Look through the sight';
      case 'tile': return p.panel.some((q) => q?.[0] === u.tile) ? '' : got ? 'Your hands are full (Q puts it back)' : `E · Take tile ${u.tile + 1}`;
      case 'place': { const q = p.panel[u.place]; if (p.done.tiles) return 'The star panel, whole again'; if (q) return got ? 'There\'s a tile here already' : `Tile ${q[0] + 1} · E take it off · R turn it`; return got?.tile !== undefined ? 'E · Set the tile here' : 'An empty place'; }
      case 'piece': { const name = D.PIECE[u.piece].name, sq = p.board.indexOf(u.piece); if (p.done.peace) return `${name[0].toUpperCase()}${name.slice(1)}, at peace`; return got ? `${name[0].toUpperCase()}${name.slice(1)} · your hands are full` : `E · ${sq >= 0 ? 'Move' : 'Take'} ${name}`; }
      case 'square': { if (p.done.peace) return 'Everybody\'s sitting quietly'; const cush = D.CUSHIONS.includes(u.square); return got?.piece ? (cush ? `E · Seat ${D.PIECE[got.piece].name} here` : 'No cushion on this one') : cush ? 'An empty cushion' : ''; }
      case 'moves': return 'E · Whom each piece bothers';
      case 'plate': return 'E · The big blue plate';
      case 'scribe': return p.done.scribe ? 'The scribe remembers' : 'E · Set the scribe\'s pegs';
      case 'stack': { const n = p.stacks[u.stack]; return p.done.shadows ? 'Thirteen bricks, two shadows' : `Column ${(u.stack % 5) + 1}, row ${Math.floor(u.stack / 5) + 1}: ${n} high · E add a brick · Q take one off · ${D.BRICKS - p.stacks.reduce((a, b) => a + b, 0)} left`; }
      case 'lamp': return p.done.thread ? `The lamp of ${D.SIGN_NAME[u.lamp]}` : got ? 'Your hands are full (Q puts it back)' : `E · Take the lamp of ${D.SIGN_NAME[u.lamp]}`;
      case 'hook': { const s = p.hooks[u.hook]; return s ? `The lamp of ${D.SIGN_NAME[s]}${p.done.thread || got ? '' : ' · E take it down'}` : got?.lamp ? `E · Hang the lamp of ${D.SIGN_NAME[got.lamp]} on hook ${u.hook + 1}` : `Hook ${u.hook + 1}, at the end of a thread`; }
      case 'years': return p.done.years ? 'White ox, yellow horse, red mouse: a whole life apart' : left(p.yearJam) ? `The wheels are stuck: ${left(p.yearJam)} s` : 'E · Set the year wheels';
      case 'note': return `E · ${D.NOTES[u.note].title}`;
      case 'goat': return 'E · Pat the goat';
      case 'rope': return p.phase !== 'roof' ? (p.won ? 'A rope, done for another seventy-odd years' : `Rope ${NUM[D.pairOf(u.rope)]}, tied up tight`) : p.petals[D.pairOf(u.rope)] ? 'This petal is open' : left(p.roofJam) ? `The ropes are tangled: ${left(p.roofJam)} s` : p.holds[`rope${u.rope}`] === me() ? 'Holding! Somebody pull the other one across the hall' : p.holds[`rope${u.rope}`] ? `${nameOf(p.holds[`rope${u.rope}`])} has it: pull the other ${NUM[D.pairOf(u.rope)]}` : `Hold E · Pull rope ${NUM[D.pairOf(u.rope)]} (with the other ${NUM[D.pairOf(u.rope)]}, across the hall)`;
    }
    return '';
  }

  // ---------- Pressing E ----------
  async function act(action, payload) { const res = await ctx.request(action, payload); react(action, payload ?? {}, res, true); return res; }
  function interact(obj) {
    const p = P();
    if (!p) return;
    const u = obj.userData, got = hand(p);
    switch (u.id) {
      case 'wheel': return act('wheel', { floor: u.floor });
      case 'posy': return openHints();
      case 'book': return openBook();
      case 'linus': return p.phase === 'wake' ? act('wake') : null;
      case 'linus-up': return ctx.toast(p.won ? D.POSY_SAYS.end : '"Two and two, across from each other! A petal can\'t open while another lies on it. The gold edge is on the upper one. I\'d do it myself, but I\'m eighty-six and I built it heavy."', 9000);
      case 'crank': return p.done.rings ? null : act('crank', { ring: u.ring, dir: 1 });
      case 'sight': return openSight();
      case 'tile': return act('take-tile', { tile: u.tile });
      case 'place': return p.done.tiles ? null : p.panel[u.place] ? act('take-tile', { tile: p.panel[u.place][0] }) : act('set-tile', { place: u.place });
      case 'piece': return p.done.peace ? null : act('take-piece', { piece: u.piece });
      case 'square': return p.done.peace || !got?.piece ? null : act('set-piece', { square: u.square });
      case 'moves': return openMoves();
      case 'plate': return open('The big blue plate', (b) => b.append(canvas(760, 760, (c, w, h) => X.drawRosette(c, w, h, { strokes: D.ROSETTE }), 62)), { wide: true });
      case 'scribe': return p.done.scribe ? null : chamberOpen(p, 'scribe') ? openScribe() : ctx.toast(REASONS['not-yet'], 3500);
      case 'stack': return p.done.shadows ? null : act('brick', { stack: u.stack, up: true });
      case 'lamp': return p.done.thread ? null : act('take-lamp', { lamp: u.lamp });
      case 'hook': return p.done.thread ? null : p.hooks[u.hook] ? act('take-lamp', { lamp: p.hooks[u.hook] }) : act('hang-lamp', { hook: u.hook });
      case 'years': return p.done.years ? null : openYears();
      case 'note': act('read', { note: u.note }); return openNote(u.note);
      case 'goat': return act('goat');
      case 'rope': { const k = `rope${u.rope}`; if (p.phase !== 'roof') return p.won ? null : ctx.toast(REASONS['ropes-tied'], 3500); if (p.holds[k] || holding || p.petals[D.pairOf(u.rope)]) return; holding = k; held = false; return act('hold-start', { target: k }).then((r) => { if (!r?.ok) holding = null; else if (!holding) act('hold-end'); }); }
    }
  }
  function release() { if (!holding) return; holding = null; act('hold-end'); }

  // What everybody sees and hears when someone does something
  function react(action, payload, r, mine) {
    if (!r) return;
    const say = (text, ms = 5000) => ctx.toast(text, ms);
    if (!r.ok) { if (mine && action !== 'tick') { const text = r.reason === 'jammed' ? `Stuck for ${r.left} more second${r.left === 1 ? '' : 's'}.` : r.reason === 'drawing' ? `He's still drawing. ${r.left} s.` : REASONS[r.reason]; if (text) { play('gs-no', null, { volume: 0.4 }); say(text, r.changed ? 6000 : 3500); } } return; }
    switch (action) {
      case 'crank': play('gs-click', D.CRANKS[payload.ring], { volume: 0.7 }); break;
      case 'take-tile': case 'turn-tile': if (mine) play('gs-tile', null, { volume: 0.4 }); break;
      case 'set-tile': play('gs-tile', [15.2, 1.6, 0], { volume: 0.8 }); if (r.full && mine) say('Nine tiles, nine places, but some shapes are still cut in half.', 5000); break;
      case 'take-piece': if (mine) play('gs-wood', null, { volume: 0.4 }); break;
      case 'set-piece': play('gs-wood', [D.BOARD.x, 0.8, D.BOARD.z], { volume: 0.8 }); if (r.arguing && !r.chamber) say('Everyone has a cushion, and somebody is still bothering somebody.', 5000); break;
      case 'draw': play('gs-pen', D.SCRIBE, { volume: 0.8 }); break;
      case 'brick': play('gs-brick', D.brickAt(payload.stack), { volume: 0.7 }); break;
      case 'take-lamp': if (mine) play('gs-click', null, { volume: 0.4 }); break;
      case 'hang-lamp': if (!r.out) play('gs-lamp', D.hookAt(payload.hook), { volume: 0.7 }); break;
      case 'wheel': play('gs-stone', D.WHEELS[payload.floor], { volume: 0.9 }); if (r.dragged) play('gs-stone', D.WHEELS[r.dragged], { volume: 0.6 }); break;
      case 'hold-start': play('gs-rope', D.ROPES[Number(payload.target.slice(4))], { volume: 0.8 }); break;
      case 'read': if (r.fresh) { play('gs-page', null, { volume: 0.4 }); if (mine) say('Copied into the house book (B) for everybody.', 3000); } break;
      case 'put-back': if (mine) play('gs-wood', null, { volume: 0.3 }); break;
      case 'goat': m.goat.userData.until = t + 1.2; play('gs-goat', m.goat, { volume: 0.8 }); if (mine) say(['The goat approves.', 'The goat leans on you. It\'s heavier than it looks.', 'It eats one of your buttons. You didn\'t need that one.', 'Meh, says the goat, kindly.'][r.goat % 4], 3000); break;
    }
  }

  // ---------- Panels ----------
  const h = (tag, props = {}, ...kids) => { const el = document.createElement(tag); for (const [k, val] of Object.entries(props)) { if (k === 'on') for (const [ev, fn] of Object.entries(val)) el.addEventListener(ev, fn); else if (k === 'class') el.className = val; else if (k === 'style') el.style.cssText = val; else if (k in el) el[k] = val; else el.setAttribute(k, val); } for (const kid of kids.flat()) if (kid != null) el.append(kid); return el; };
  const btn = (label, onClick, cls = '') => h('button', { type: 'button', class: cls, textContent: label, on: { click: onClick } });
  const note = (text) => h('div', { class: 'screen-text', textContent: text });
  // vh: the most of the window's height it may take, so nothing below it is pushed off the panel
  const canvas = (w, ht, draw, vh = 60) => { const c = h('canvas', { width: w, height: ht, style: `max-width:100%;max-height:${vh}vh;width:auto;height:auto;display:block;margin:0 auto` }); draw(c.getContext('2d'), w, ht); return c; };
  const pickOne = (options, value, onPick, empty) => { const s = h('select', { on: { change: (e) => onPick(e.target.value === '' ? null : Number(e.target.value)), keydown: (e) => { if (e.key !== 'Escape') e.stopPropagation(); } } }, h('option', { value: '', textContent: empty }), ...options.map(([k, text]) => h('option', { value: String(k), textContent: text }))); s.value = value === null ? '' : String(value); return s; };
  // A panel redraws only when the part of the state it shows changes
  function open(title, build, { wide = false, watch = null, onKey = null, shut: close = null } = {}) {
    let seen = null, body = null;
    ctx.openPanel({ title, wide, onKey, onClose: () => { refresh = null; }, build: (b) => { body = b; build(b); } });
    seen = JSON.stringify(watch?.(P()) ?? null);
    refresh = () => { const p = P(); if (close?.(p)) { refresh = null; ctx.closePanel(); return; } if (!watch) return; const k = JSON.stringify(watch(p)); if (k !== seen) { seen = k; body.replaceChildren(); build(body); } };
  }

  const openSight = () => open('Through the sight', (b) => { const p = P(), n = D.starsCovered(p.rings).filter(Boolean).length; b.append(canvas(900, 900, (c, w, ht) => X.drawSight(c, w, ht, p.rings), 58), h('div', { class: 'gs-rings' }, ...D.RINGS.map((r, i) => h('span', { textContent: `${r.name} ${p.rings[i]}`, style: `color:${r.hex}` }))), h('p', { class: 'note', textContent: n === 9 ? 'A bead on every star.' : 'Nine white stars painted on the wall, nine beads on three rings. It moves while the others turn the handles.' })); }, { wide: true, watch: (p) => p.rings });
  const openMoves = () => open('Whom each piece bothers', (b) => b.append(note(Object.values(D.MOVES).join('\n\n')), h('p', { class: 'note', textContent: 'Seat all eight on the ten cushions so that nobody bothers anybody.' })), { wide: true });
  const openNote = (k) => { const n = D.NOTES[k], pic = { scrawl: [420, 420, X.drawScrawl], hazel: [420, 620, X.drawHanging], birthdays: [848, 770, X.drawBirthdays], animals: [840, 1100, X.drawAnimals], goat: [640, 440, X.drawChalk] }[k]; open(n.title, (b) => b.append(canvas(pic[0], pic[1], pic[2], k === 'animals' ? 60 : 38), h('div', { class: 'paper', style: 'margin-top:10px', textContent: n.text })), { wide: true }); };
  function openScribe() {
    let paint = () => {};
    const board = ctx.draft('pegs', { pegs: [] }, () => paint());
    open('The brass scribe', (b) => {
      const pic = h('div'), grid = h('div', { class: 'gs-pegs' });
      paint = () => { const { pegs } = board.v; pic.replaceChildren(canvas(1000, 740, (c, w, ht) => X.drawSlice(c, w, ht, pegs), 46)); grid.replaceChildren(...D.STROKES.map((_, i) => btn(String(i + 1), () => { board.set({ pegs: pegs.includes(i) ? pegs.filter((k) => k !== i) : [...pegs, i] }); play('gs-click', null, { volume: 0.3 }); }, pegs.includes(i) ? 'on' : ''))); };
      paint();
      b.append(pic, grid, btn('Draw it', () => act('draw', { strokes: board.v.pegs }).then((r) => { if (r?.ok) ctx.closePanel(); }), 'primary'), h('p', { class: 'note', textContent: 'One slice of the star. He repeats it ten times, turned and flipped. Watch the slate.' }));
    }, { wide: true, shut: (p) => p.done.scribe });
  }
  function openYears() {
    const wheels = ctx.draft('years', Object.fromEntries(D.YEAR_DIALS.flatMap((x) => [[`${x.id}-color`, ''], [`${x.id}-animal`, '']])));
    const dials = () => { const v = wheels.v, n = (s) => (s === '' ? null : Number(s)); return Object.fromEntries(D.YEAR_DIALS.map((x) => [x.id, { color: n(v[`${x.id}-color`]), animal: n(v[`${x.id}-animal`]) }])); };
    open('The year wheels', (b) => {
      const bad = h('p', { class: 'note', textContent: 'Tonight, June 20, 1456, is in the year of the red mouse.' });
      b.append(h('div', { class: 'gs-years' }, ...D.YEAR_DIALS.map((x) => h('div', {}, h('span', { textContent: x.text }), wheels.bind(pickOne(D.YEAR_COLORS.map(([n], i) => [i, n]), null, () => {}, 'color'), `${x.id}-color`), wheels.bind(pickOne(D.ANIMALS.map((n, i) => [i, n]), null, () => {}, 'animal'), `${x.id}-animal`)))),
        btn('Turn the wheels', () => { const d = dials(); if (Object.values(d).some((v) => v.color === null || v.animal === null)) { bad.textContent = 'Every line needs a color and an animal.'; return; } act('years', { dials: d }); }, 'primary'), bad);
    }, { wide: true, shut: (p) => p.done.years });
  }
  function openBook() {
    play('gs-page', null, { volume: 0.4 });
    let body = null;
    const pages = () => [...D.BOOK, { title: 'What we\'ve read', text: Object.keys(P().read).length ? Object.keys(P().read).map((k) => `${D.NOTES[k].title} (${D.NOTES[k].where})\n${D.NOTES[k].text}`).join('\n\n· · ·\n\n') : 'Nothing yet. Whatever anyone reads on the walls is copied here for everybody.' }];
    const paint = () => { const all = pages(); bookPage = Math.max(0, Math.min(all.length - 1, bookPage)); const pg = all[bookPage]; body.replaceChildren(h('div', { class: 'gs-tabs' }, ...all.map((x, i) => btn(x.title, () => { bookPage = i; paint(); }, i === bookPage ? 'on' : ''))), h('div', { class: 'paper', textContent: pg.text })); };
    open('Linus\'s house book', (b) => { body = h('div'); b.append(body); paint(); }, { wide: true, watch: (p) => p.read, onKey: (e) => { if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') { bookPage += e.code === 'ArrowRight' ? 1 : -1; paint(); return true; } return false; } });
  }
  function openHints() {
    let text = 'Posy knows every corner of this house. She\'ll tell you a little, then a lot, then the answer. Ask three times.';
    const said = ctx.draft('hints', { text: '' }, () => { text = said.v.text; const el = document.querySelector('#panel-body .screen-text'); if (el) el.textContent = text; });
    if (said.v.text) text = said.v.text;
    open('Ask Posy', (b) => {
      const p = P(), ids = availableHints(p), out = note(text), name = (id) => D.HINTS.find((x) => x.id === id).name;
      b.append(out, h('div', { class: 'list' }, ...ids.map((id) => { const used = p.hints[id] ?? 0; return h('button', { type: 'button', on: { click: () => { if (used >= 3) { text = `${name(id)} · 3/3\n${D.hintText(id, 3)}`; out.textContent = text; return; } act('hint', { puzzle: id }).then((r) => { if (r?.ok) said.set({ text: `${name(id)} · ${r.level}/3\n${D.hintText(id, r.level)}` }); }); } } }, name(id), h('small', { textContent: used ? `${used} of 3 asked${used < 3 ? ' · press for the next' : ''}` : 'Not asked yet' })); })));
      if (ids.some((id) => p.hints[id])) b.append(h('div', { class: 'gs-tabs', style: 'margin-top:10px' }, ...ids.flatMap((id) => Array.from({ length: p.hints[id] ?? 0 }, (_, i) => btn(`${name(id)} ${i + 1}`, () => { text = `${name(id)} · ${i + 1}/3\n${D.hintText(id, i + 1)}`; out.textContent = text; })))));
    }, { wide: true, watch: (p) => [p.hints, availableHints(p)] });
  }

  draw(createPuzzle(), true);

  // ---------- HUD ----------
  function status(s) {
    const p = s.puzzle;
    if (!s.startedAt) return `Waiting for travelers: ${s.players?.length ?? 1} of 3`;
    if (p.won) return 'The Guest is here';
    const n = D.ballsLeft(minutes()), clock = n ? `Candle: ${n} ball${n > 1 ? 's' : ''} left` : 'The candle is out. Hurry!';
    const line = standing(p.phase) ? (p.stand !== null ? 'Hold still!' : `${TURN_NAME[D.ROUNDS[p.round].turn]}: ${D.gapsFor(p.round, people()).length} gaps to fill`) : p.phase === 'rooms' ? `Stars lit: ${doneCount(p)} of 7` : p.phase === 'wheels' ? `Light: ${D.lightReaches(p.discs).length} of 7 floors` : p.phase === 'wake' ? 'The last door is open' : `Petals open: ${p.petals.filter(Boolean).length * 2} of 8`;
    return `${clock} · ${line}`;
  }
  const carrying = (g) => (g.tile !== undefined ? `tile ${g.tile + 1}` : g.piece ? D.PIECE[g.piece].name : `the lamp of ${D.SIGN_NAME[g.lamp]}`);

  return {
    root,
    background: '#101c44',
    fog: null,
    bounds: [],
    interactables,
    named: { posy: m.posy, goat: m.goat },
    lobbyView: { position: [4.9, 2.5, 5.2], lookAt: [-3.2, 1.5, -5.4] },
    intro: INTRO,
    help: 'WASD move · Shift sprint · Space jump · C crouch · E use · Q back / put down · R turn a tile · B house book · H hints · Enter chat · Esc menu',
    apply, prompt, interact, release,
    event(msg) { react(msg.action, msg.payload ?? {}, msg.result, false); },
    update,
    key(e) {
      const p = P();
      if (!p) return false;
      if (e.code === 'KeyH') { openHints(); return true; }
      if (e.code === 'KeyB') { openBook(); return true; }
      const u = targetNow()?.userData, got = hand(p);
      if (e.code === 'KeyR') { if (got?.tile !== undefined) { act('turn-tile'); return true; } if (u?.id === 'place' && p.panel[u.place] && !p.done.tiles) { act('turn-tile', { place: u.place }); return true; } return false; }
      if (e.code === 'KeyQ') { if (u?.id === 'crank' && !p.done.rings) { act('crank', { ring: u.ring, dir: -1 }); return true; } if (u?.id === 'stack' && !p.done.shadows) { act('brick', { stack: u.stack, up: false }); return true; } if (got) { act('put-back'); return true; } }
      return false;
    },
    hud(s) {
      const got = hand(s.puzzle), carry = got ? `Carrying ${carrying(got)}${got.tile !== undefined ? ' · <kbd>R</kbd> turn it' : ''} · <kbd>Q</kbd> put it back · ` : '';
      return { status: status(s), holding: `${carry}${D.ROOMS[D.roomAt(eye().toArray())].name} · <kbd>B</kbd> house book · <kbd>H</kbd> hints` };
    },
    heldBy: (s, id, inView) => { const g = s.puzzle.hands[id]; return !g ? null : g.tile !== undefined ? (inView ? null : m.tiles[g.tile]) : g.piece ? m.pieces[g.piece] : m.lamps[g.lamp]; }, // (your own tile is drawn turned the way you've turned it)
    playerTag: (pl) => { const g = state?.puzzle?.hands[pl.id]; return g ? ` · ${carrying(g)}` : ''; },
    ending(s) {
      const p = s.puzzle, secs = Math.round((s.escapedAt - s.startedAt) / 1000), n = D.ballsLeft(secs / 60), slips = Object.entries(p.slips), k = p.hintCount;
      return {
        title: 'The Guest is here',
        lines: [
          n ? `The roof opened with ${n} ball${n > 1 ? 's' : ''} still on the candle clock. The Guest stood high over the hall.` : 'The candle was out, and the Guest was brushing the hilltops. It waited. Guests do, if you hurry.',
          { text: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, stat: true },
          slips.length ? `Along the way: ${slips.map(([a, c]) => `${a}${c > 1 ? ` (x${c})` : ''}`).join(', ')}.` : 'Not one lamp blown out, not one petal stuck.',
          k ? `Posy was asked ${k} time${k > 1 ? 's' : ''}` : 'Posy wasn\'t asked once. She\'s a little offended.',
          names() ? `Under the open roof that night: ${names()}` : '',
          'Hazel saw it in 1301 and 1378. Linus in 1378 and 1456. Posy, says the family, waved at it again when she was eighty-three. These days it goes by the name of Halley. It\'s due back in 2061.',
        ].filter(Boolean),
        delay: 21000,
      };
    },
    dispose() { for (const l of Object.values(loops)) l?.stop(); root.traverse((o) => { o.geometry?.dispose(); }); },
  };
  // What's under the crosshair right now, for the keys that act on it (Q and R)
  function targetNow() {
    const ray = targetNow.ray ??= new THREE.Raycaster(); ray.setFromCamera(targetNow.mid ??= new THREE.Vector2(0, 0), ctx.camera); ray.far = 2.5;
    const seen = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
    for (const { object } of ray.intersectObject(root, true)) { if (!seen(object)) continue; let o = object; while (o && !interactables.includes(o)) o = o.parent; if (!o && object.material?.visible === false && !object.userData.blocksAim) continue; return o ?? null; }
    return null;
  }
}
