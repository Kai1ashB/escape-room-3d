// Cleanup on Aisle Nine, the players' side: draws Tuttle's Megamart from the room state and turns
// aiming and E into actions for the host (rules.js). Runs what only you see and hear: the frost on
// the freezer doors, Duke rolling, the registers, the line outside. Opens the close-ups: the sign
// winch, the product finder, Marge's scanning desk, shelf tags and barcodes, old receipts, the
// thermostat, the display plan, the cheese chart and labels, the tills, Gus's binder (B), hints (H).
import * as THREE from 'three';
import { audio } from '../../audio.js';
import { softSolids, solidsIn } from '../../drop.js';
import { moments, scatter } from '../moments.js';
import { buildWorld } from './world.js';
import { registerSounds } from './sounds.js';
import * as D from './data.js';
import * as X from './textures.js';
import { availableHints, createPuzzle, unlocked, doneCount, palletMove, canRests, canFree, sensesOf } from './rules.js';
import { INTRO } from './intro.js';

const REASONS = {
  'too-far': 'Get a little closer.', 'already-done': 'That department\'s green already.', bad: 'That won\'t work.', finished: 'The store is open. Go say good morning!',
  'eight-cards': 'Hang eight different cards, one over each aisle.', 'signs-wrong': 'BZZT. "ONE OR MORE SIGNS TELL LIES." Marge won\'t say which.',
  'not-yet-codes': '"FINDER OFF. HANG THE AISLE SIGNS FIRST."', 'codes-wrong': 'BZZT. "THOSE ARE NOT ALL BARCODES."',
  'not-yet-prices': 'The label printer needs the registers. Fix the barcodes first.', 'prices-wrong': 'BZZT. "GUS WOULD NOT CHARGE THAT."',
  'on-the-mat': 'Somebody\'s standing on Duke\'s mat.', 'someone-else': 'Somebody\'s got that one.', 'not-holding': '',
  'dials-wrong': 'The motors groan and settle back. Not quite those numbers.', 'not-yet': 'Not yet: something else has to be ready first.', stuck: 'It won\'t roll that way: something\'s against it.',
  'somebody-there': 'Somebody\'s standing where it would go.', 'hands-full': 'Your hands are full. Put it back first (Q).', 'need-can': 'Fetch a can from the Grand Opening pallet first.', 'holding-up': 'It\'s holding up the ones above it.',
  taken: 'There\'s a can there already.', 'no-rest': 'It needs two cans under it.', 'empty-handed': 'You aren\'t carrying anything.', 'not-yet-bakes': 'The ovens share a line with the freezers. Get Frozen settled first.',
  'on-the-rack': 'That tray\'s out already, cooling on the rack.', 'not-yet-cheese': 'House rule: no bread, no tasting. The bakery comes first.', 'need-bread': 'Your tongue is worn out. Have a bite of bread first.', 'five-labels': 'Five different labels, one for each sample.',
  'labels-wrong': 'BZZT. "ONE OR MORE CHEESES ARE OFFENDED."', 'not-ready': '"NOT YET. THE BOARD MUST BE ALL GREEN."', 'drill-on': 'The drill\'s on! Go!', 'no-drill': 'No price checks right now.', 'lane-done': 'This lane\'s finished. Go help another!',
  'wrong-price': 'BLAAT. Wrong price! Ten seconds gone.', 'not-the-peaches': 'A hamper of peaches. Gus says hands off until the store is ready.', 'no-tin': 'Bring a can of peaches from the hamper by the doors.',
  'wrong-tin': '"NOT THE ONE." The can goes back in the hamper. Marge plays a tiny sad tune.', 'wrong-first-price': '"RIGHT PEACHES. WRONG PRICE."', 'no-hint': 'Gus has nothing more to say about that one.', 'unknown-action': '',
};
const ROOMS = { break: 'The break room', stock: 'The stockroom', office: 'Gus\'s office', frozen: 'Frozen', nine: 'Aisle 9', bakery: 'The bakery', produce: 'Produce', desk: 'The service desk', front: 'The checkouts', back: 'The back of the store', aisles: 'The aisles' };
const TIN_TEXT = (t) => `${t.cut.toLowerCase()} in ${t.pack.toLowerCase()}, a ${t.picture} on the label, the ${t.size} can`;
const CAN_WORD = { tomato: 'a red can (tomatoes)', corn: 'a yellow can (corn)', peas: 'a green can (peas)' };
const MOMENTS = [
  'Outside, someone in the line starts singing. Someone else asks them, kindly, to stop.', 'The freezer motors hum the first four notes of something. You\'ll be thinking about it all day.',
  'A receipt printer chatters: "IT IS 91 DEGREES OUTSIDE. I DO NOT HAVE SKIN BUT I AM SORRY."', 'Through the window, the lady at the front of the line pours tea from a flask and waves.', 'One wheel of one cart squeaks. Nobody is touching it. It\'s just that kind of cart.',
];

export function createMap(ctx) {
  registerSounds(audio);
  const { root, interactables, m } = buildWorld();
  // the crate arrives where somebody may be standing: it turns solid once they're clear of it
  const crateSolid = solidsIn(m.crate); for (const o of crateSolid) o.userData.collider = false;

  // ---------- State ----------
  let state = null, last = null, refresh = null, toldStart = false, t = 0, holding = null, held = false, lastTick = 0, lastClock = '', finaleAt = null, bookPage = 0;
  const shown = {}, loops = {}, storeMoment = moments(MOMENTS, { first: 200, every: 320 });
  const P = () => state?.puzzle;
  const me = () => ctx.selfId();
  const hostNow = () => ctx.hostNow?.() ?? Date.now();
  const eye = () => ctx.camera.position;
  const play = (name, where, opts = {}) => audio.play(name, { position: where ? (Array.isArray(where) ? where : where.getWorldPosition(new THREE.Vector3()).toArray()) : undefined, ...opts });
  const nameOf = (id) => state?.players?.find((pl) => pl.id === id)?.name ?? 'Somebody';
  const names = () => (state?.players ?? []).map((pl) => pl.name).join(', ');
  const hand = (p = P()) => p?.hands[me()] ?? null;
  const canModels = {}; // a can to hold, by brand
  const minutes = (now = hostNow()) => (state?.startedAt ? Math.max(0, ((state.escapedAt ?? now) - state.startedAt) / 60000) : 0);
  const once = (key, value, fn) => { const k = JSON.stringify(value); if (shown[key] !== k) { shown[key] = k; fn(); } };
  document.fonts?.ready.then(() => { for (const k of Object.keys(shown)) delete shown[k]; if (P()) draw(P(), true); }).catch(() => {});

  // ---------- Drawing the state ----------
  function apply(next) {
    state = next;
    const p = next.puzzle, q = last;
    last = JSON.parse(JSON.stringify(p));
    draw(p, !q);
    if (q) changes(q, p);
    if (next.startedAt && !toldStart) { toldStart = true; if (!doneCount(p) && p.phase === 'work') setTimeout(() => { play('an-printer', null, { volume: 0.7 }); ctx.toast(D.MARGE.start, 12000); }, 1200); }
    if (!loops.hum) loops.hum = audio.emitter('an-hum', { volume: 0.3 });
    // (news from before the host heard about my hold doesn't end it)
    if (holding) { if (p.holds[holding] === me()) held = true; else if (held) holding = null; }
    refresh?.();
  }
  const setPallet = (g, i, pos) => { const b = D.palletBox(i, pos); g.position.set((b.x0 + b.x1) / 2, 0, (b.z0 + b.z1) / 2); };
  function draw(p, snap) {
    for (let a = 1; a <= 8; a++) once(`sign${a}`, [p.signs[a], p.done.signs], () => m.signs[a].userData.redraw({ aisle: a, card: p.signs[a], ok: p.done.signs }));
    once('desk', [p.done.signs, p.done.codes], () => {
      for (const o of m.finder) o.userData.tex.userData.redraw({ on: p.done.signs, lines: p.done.signs ? ['PRODUCT', 'FINDER', 'READY'] : ['PRODUCT', 'FINDER', 'OFF'] });
      for (const o of m.signDesk) o.userData.tex.userData.redraw({ on: p.done.signs, lines: p.done.signs ? ['SIGNS', 'CORRECT'] : ['SIGN WINCH', '8 AISLES', '10 CARDS'] });
      for (const o of m.scanner) o.userData.tex.userData.redraw({ on: p.done.codes, lines: p.done.codes ? ['ALL ITEMS', 'READ'] : p.done.signs ? ['5 ITEMS', 'UNREADABLE'] : ['MARGE', 'SCANNING', 'DESK'] });
    });
    for (const n of D.LANES) m.receipts[n].visible = p.done.codes;
    once('prices', p.done.prices, () => { for (const [k, o] of Object.entries(m.produce)) o.userData.tex.userData.redraw({ price: p.done.prices ? D.money(D.PRODUCE_PRICE[k]) : '$ ?' }); });
    // Duke
    p.duke && D.SPILLS.forEach((_, i) => { m.spills[i].visible = !(p.duke.mask & (1 << i)); });
    once('duke', [p.duke.r, p.duke.c, p.duke.h], () => {
      const [x, , z] = D.cellAt(p.duke.r, p.duke.c), from = m.duke.position;
      const dx = from.x - x, dz = from.z - z;
      m.duke.position.set(x, 0, z);
      if (!snap && Math.hypot(dx, dz) < 1.6) m.dukeBody.position.set(m.dukeBody.position.x + dx, 0, m.dukeBody.position.z + dz); else m.dukeBody.position.set(0, 0, 0);
      ctx.emit?.('colliders-changed');
      outOfDukesWay(p);
    });
    // the pallets
    p.pallets.forEach((pos, i) => once(`pallet${i}`, pos, () => { const g = m.pallets[i], b = D.palletBox(i, pos); g.userData.to = [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2]; const dx = g.position.x - g.userData.to[0], dz = g.position.z - g.userData.to[1]; setPallet(g, i, pos); if (!snap && Math.hypot(dx, dz) < 2) { g.userData.slide = [dx, dz]; } ctx.emit?.('colliders-changed'); }));
    once('shut', [p.done.floor, p.done.pallets], () => {
      m.shutter.visible = m.staffShut.visible = !p.done.floor; m.staffOpen.visible = p.done.floor; m.plan.visible = p.done.floor;
      m.crate.visible = p.done.pallets; m.pallets[0].visible = !p.done.pallets;
      ctx.emit?.('colliders-changed');
    });
    // the pyramid
    once('cans', [p.cans, p.done.pallets, hand(p)?.can ?? null], () => {
      const got = hand(p)?.can;
      p.cans.forEach((row, r) => { let any = false; row.forEach((c, i) => { const g = m.cans[r][i], can = g.userData.can; any ||= Boolean(c); const open = Boolean(!c && got && canRests(p, r, i)); g.visible = Boolean(c) || open; can.material = c ? m.canMats[c] : m.ghostOn; g.userData.rim.visible = Boolean(c); }); m.canRows[r].visible = any; });
      ctx.emit?.('colliders-changed');
    });
    once('dials', [p.dials, p.done.frozen], () => m.dialPic.userData.tex.userData.redraw({ dials: p.dials, ok: p.done.frozen }));
    m.bread.visible = p.done.bakes;
    for (const o of D.OVENS) { m.ovens[o].tray.visible = Boolean(p.ovens[o]?.in); m.trays[o].visible = Boolean(p.ovens[o]?.out) || p.done.bakes; }
    once('labels', p.done.cheese, () => { for (const [s, o] of Object.entries(m.samples)) o.userData.tex.userData.redraw({ name: p.done.cheese ? D.SAMPLES[s] : null }); });
    const heldTins = Object.values(p.hands).map((x) => x.tin).filter(Boolean);
    for (const tin of D.TINS) m.tins[tin.id].visible = !heldTins.includes(tin.id) && !(p.won && tin.id === D.FIRST_TIN);
    drawBoard(p);
    if (p.won && snap) for (const g of m.exit) g.position.x = g.userData.home + g.userData.side * 1.5;
  }
  function drawBoard(p) { const clock = D.storeClock(minutes()); once('board', [p.done, clock, p.phase], () => m.board.userData.tex.userData.redraw({ done: p.done, clock, phase: p.phase })); }
  // Duke's square and yours never overlap: if he turns up where you are, you step aside
  function outOfDukesWay(p) {
    const c = eye(), [x, , z] = D.cellAt(p.duke.r, p.duke.c), R = 0.73;
    if (!state?.players?.some((pl) => pl.id === me()) || c.y > 2.4 || Math.abs(c.x - x) >= R || Math.abs(c.z - z) >= R) return;
    const ways = [[1, 0, R - (c.x - x)], [-1, 0, R + (c.x - x)], [0, 1, R - (c.z - z)], [0, -1, R + (c.z - z)]].sort((a, b) => a[2] - b[2]);
    for (const [dx, dz] of ways) { const r = p.duke.r + dz, k = p.duke.c + dx; if (D.displayAt(r, k)) continue; ctx.teleport([dx ? x + dx * (R + 0.02) : c.x, 0, dz ? z + dz * (R + 0.02) : c.z]); return; }
  }
  // Things that just happened, told once to everybody (from the state, so nobody misses them)
  function changes(q, p) {
    for (const [d] of D.DEPARTMENTS) if (p.done[d] && !q.done[d]) { play('an-tada', null, { volume: 0.55 }); setTimeout(() => play('an-printer', null, { volume: 0.4 }), 500); if (D.MARGE[d]) ctx.toast(D.MARGE[d], 9000); }
    if (p.phase === 'drill' && q.phase === 'work') setTimeout(() => { play('an-ding', null, { volume: 0.7 }); ctx.toast(D.MARGE.all, 12000); }, 5200);
    if (p.rush && !q.rush) { play('an-rush', null, { volume: 0.6 }); ctx.toast(D.MARGE.rush, 5000); }
    if (!p.rush && q.rush && p.phase === 'drill') { play('an-sad', null, { volume: 0.6 }); ctx.toast(D.MARGE.rushFail, 8000); }
    if (p.phase === 'first' && q.phase !== 'first' && q.phase !== 'open') { play('an-tada', null, { volume: 0.7 }); ctx.toast(D.MARGE.rushDone, 13000); }
    if (p.rush && q.rush) p.rush.lanes.forEach((l, i) => { if (l.k > (q.rush.lanes[i]?.k ?? 0)) play('an-beep', D.registerAt(l.lane), { volume: 0.8 }); });
    if (p.duke.mask !== q.duke.mask && p.duke.run) play('an-splat', m.duke, { volume: 0.7 });
    if (p.duke.runs > q.duke.runs && !p.done.floor && p.slips['Duke ran flat'] !== q.slips['Duke ran flat']) { play('an-sad', m.duke, { volume: 0.7 }); ctx.toast('Duke\'s battery runs flat. Somebody wheels him home, and the spills ooze back out from under the displays.', 6000); }
    if (p.slips['can avalanche'] !== q.slips['can avalanche']) { play('an-clatter', [D.PYRAMID.x, 1, D.PYRAMID.z], { volume: 1 }); ctx.toast('CLATTER! The Law of Cans is the law. Everything from the first wrong row up comes down.', 6000); }
    if (p.slips['cold tray'] !== q.slips['cold tray']) ctx.toast('An earlier tray has gone cold on the rack. It goes round again.', 6000);
    if (p.won && !q.won) { finaleAt = performance.now(); ctx.closePanel?.(); }
  }

  // ---------- Every frame ----------
  const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
  const v = new THREE.Vector3(), mt = new THREE.Matrix4();
  let lastPuff = -1;
  function update(dt, s) {
    t = ctx.time?.(dt) ?? t + dt;
    const p = s?.puzzle;
    if (!p) return;
    const now = hostNow();
    // Duke glides between squares, turns, spins his brushes, blinks
    m.dukeBody.position.x = damp(m.dukeBody.position.x, 0, 5.5, dt); m.dukeBody.position.z = damp(m.dukeBody.position.z, 0, 5.5, dt);
    const want = -p.duke.h * Math.PI / 2; let dy = (want - m.dukeBody.rotation.y) % (Math.PI * 2); if (dy > Math.PI) dy -= Math.PI * 2; if (dy < -Math.PI) dy += Math.PI * 2; m.dukeBody.rotation.y += dy * (1 - Math.exp(-8 * dt));
    if (p.duke.run) for (const [i, b] of m.dukeBrush.entries()) b.rotation.y += dt * (i ? 9 : -9);
    m.dukeLight.material.emissiveIntensity = p.duke.run ? 0.35 + 0.3 * Math.sin(t * 7) : 0.12;
    const blink = t % 4.2 < 0.13 ? 0.12 : 1; for (const e of m.dukeEyes) e.scale.z = blink;
    if (p.duke.run && !loops.duke) loops.duke = audio.emitter('an-whir', { position: m.duke, volume: 0.35 }); else if (!p.duke.run && loops.duke) { loops.duke.stop(); delete loops.duke; }
    // pallets roll the last little way
    m.pallets.forEach((g) => { const sl = g.userData.slide; if (!sl) return; sl[0] = damp(sl[0], 0, 9, dt); sl[1] = damp(sl[1], 0, 9, dt); const end = Math.hypot(...sl) < 0.004; for (const c of g.children) if (!c.userData.collider) { c.userData.base ??= c.position.clone(); c.position.set(c.userData.base.x + (end ? 0 : sl[0]), c.userData.base.y, c.userData.base.z + (end ? 0 : sl[1])); } if (end) g.userData.slide = null; });
    // whoever's turn it is gives the host a nudge when Duke is due to move, or the drill runs out
    const due = p.duke.run ? p.duke.nextAt : p.rush ? p.rush.endsAt : null;
    if (due) { const k = Math.max(0, (s.players ?? []).findIndex((pl) => pl.id === me())); if (now > due + k * 130 && performance.now() - lastTick > 220) { lastTick = performance.now(); ctx.request('tick', {}); } }
    if (m.crate.visible) softSolids(crateSolid, () => ctx.emit?.('colliders-changed'));
    // freezer doors slide; the one across frosts while it's held, and clears slowly after
    if (holding && v.set(...D.freezerDoor(holding).at).setY(eye().y).distanceTo(eye()) > 2.7) release();
    for (const id of D.FREEZER_DOORS) {
      const g = m.doors[id]; g.position.z = damp(g.position.z, g.userData.home + (p.holds[id] ? g.userData.slide : 0), 6, dt);
      const on = p.holds[D.across(id)] && (id[0] === 'w' || p.done.frozen), f = m.frost[id];
      f.material.opacity = Math.max(0, Math.min(1, f.material.opacity + (on ? dt * 1.1 : -dt * 0.3))); f.visible = f.material.opacity > 0.01;
    }
    const held = Object.keys(p.holds);
    { const puff = Math.floor(t / 0.22); if (held.length && puff !== lastPuff) { lastPuff = puff; const id = held.sort()[Math.floor(scatter(puff, 1) * held.length)], d = D.freezerDoor(id), sp = m.mist[puff % m.mist.length]; sp.visible = true; sp.userData.born = puff * 0.22; sp.userData.dir = -d.side; sp.userData.x = d.at[0] - d.side * 0.3; sp.position.set(sp.userData.x, 0.32 + scatter(puff, 2) * 0.2, d.at[2] + (scatter(puff, 3) - 0.5) * 0.9); } }
    for (const sp of m.mist) if (sp.visible) { const e = t - sp.userData.born, l = e / 3.6; sp.position.x = sp.userData.x + sp.userData.dir * e * 2.35; sp.position.y += ((Math.abs(sp.position.x - 26.5) < 1.9 ? 1.25 : 0.4) - sp.position.y) * Math.min(1, dt * 2.5); sp.material.opacity = Math.sin(Math.min(1, Math.max(0, l)) * Math.PI) * 0.5; if (l >= 1 || l < 0) sp.visible = false; }
    // ovens
    for (const o of D.OVENS) { const st = p.ovens[o], q = m.ovens[o], sec = st?.in ? Math.max(0, Math.floor((now - st.in) / 1000)) : null; once(`oven${o}`, [sec, Boolean(st?.out)], () => q.clock.userData.tex.userData.redraw({ text: sec !== null ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : st?.out ? 'OUT' : '--' })); q.glow.material.emissiveIntensity = damp(q.glow.material.emissiveIntensity, st?.in ? 0.5 : 0, 3, dt); q.open = Math.max(0, (q.open ?? 0) - dt); q.door.rotation.x = damp(q.door.rotation.x, q.open > 0 ? 1.35 : 0, 7, dt); }
    // the lanes
    const left = p.rush ? Math.max(0, Math.ceil((p.rush.endsAt - now) / 1000)) : null;
    for (const n of D.LANES) {
      const l = p.rush?.lanes.find((q) => q.lane === n), lit = l ? l.k < l.items.length : p.phase === 'drill' && n <= rushLanesNow(s);
      m.lanes[n].lamp.material.emissiveIntensity = damp(m.lanes[n].lamp.material.emissiveIntensity, lit ? 0.5 + (l ? 0.12 * Math.sin(t * 6) : 0) : p.phase === 'first' ? 0.4 : 0, 5, dt);
      const lines = l ? (l.k < l.items.length ? ['PRICE CHECK', ...split(D.shorthand(D.PRODUCT[l.items[l.k]])), `${l.k + 1}/${l.items.length}  ${left}s`] : ['LANE DONE', 'THANK YOU']) : p.phase === 'first' ? ['FIRST SALE', 'OF THE DAY?'] : p.phase === 'open' ? ['OPEN'] : p.done.codes ? [`LANE ${n}`, lit ? 'STAFF ME' : 'READY'] : [`LANE ${n}`, 'CLOSED'];
      once(`lane${n}`, lines, () => m.lanes[n].screen.userData.tex.userData.redraw({ lines, hot: Boolean(l) }));
    }
    // the clock over the doors, the line outside
    const clock = D.storeClock(minutes(now)); if (clock !== lastClock) { lastClock = clock; drawBoard(p); const n = D.lineAt(minutes(now)); m.line.forEach((o) => { o.count = n * (o.userData.per ?? 1); }); }
    m.margeLamps.forEach((o, i) => once(`ml${i}`, Math.floor(t * 1.5 + i * 7.3) % 5 < 2, () => o.material.color.set(Math.floor(t * 1.5 + i * 7.3) % 5 < 2 ? '#cfa648' : '#5a4a2a')));
    if (m.rocket.userData.until > t) { m.rocket.rotation.z = Math.sin(t * 5) * 0.12; m.rocket.position.y = 0.92 + Math.sin(t * 7) * 0.03; } else { m.rocket.rotation.z = damp(m.rocket.rotation.z, 0, 5, dt); m.rocket.position.y = damp(m.rocket.position.y, 0.92, 5, dt); }
    if (s.startedAt && !p.won && !p.rush) { const line = storeMoment(t, s.startedAt); if (line) ctx.toast(line, 7000); }
    if (p.won) finale(dt);
  }
  const split = (text) => { const w = text.split(' '), k = Math.ceil(w.length / 2); return w.length > 2 ? [w.slice(0, k).join(' '), w.slice(k).join(' ')] : [text]; };
  const rushLanesNow = (s) => Math.max(1, Math.min(5, Math.floor(((s.players?.length ?? 5) + 1) / 2)));

  // ---------- Eight o'clock: the doors open ----------
  const beats = new Set(); let bits = null;
  function finale(dt) {
    if (finaleAt == null) return;
    const el = (performance.now() - finaleAt) / 1000;
    const at = (k, sec, fn) => { if (el >= sec && !beats.has(k)) { beats.add(k); fn(); } };
    at('sold', 0, () => { play('an-beep', null, { volume: 0.8 }); ctx.toast(D.MARGE.won, 8000); });
    at('open', 1.6, () => { play('an-slide', [11, 1.5, 20], { volume: 1 }); play('an-tada', null, { volume: 0.7 }); bits = Array.from({ length: m.confetti.count }, (_, i) => ({ x: 11 + (scatter(i) - 0.5) * 4.4, y: 3 + scatter(i, 1) * 2.4, z: 18.2 + (scatter(i, 2) - 0.5) * 2.4, r: scatter(i, 3) * 6, s: 0.5 + scatter(i, 4) * 0.6, i })); m.confetti.visible = true; });
    at('cheer', 2.4, () => { play('an-cheer', [11, 1.5, 21], { volume: 0.9 }); });
    at('clear', 4.5, () => ctx.emit?.('colliders-changed')); // the doors stand open: you can walk through
    at('nell', 6.5, () => ctx.toast('The lady with the tea flask is first through the doors. "Forty years," says Nell Tuttle, "and he STILL gives me the wrong change." Gus, right behind her, is not crying. He says it\'s the melons.', 12000));
    if (el > 1.6) for (const g of m.exit) g.position.x = damp(g.position.x, g.userData.home + g.userData.side * 1.5, 2.2, dt);
    if (el > 3) { const k = Math.min(1, (el - 3) / 3.5), z = -2.9 * k * k * (3 - 2 * k), y = k < 1 ? Math.abs(Math.sin(el * 7)) * 0.03 : 0, dz = z - (finale.z ?? 0), d2 = y - (finale.y ?? 0); finale.z = z; finale.y = y; for (const o of m.line) { for (let j = 0; j < (o.userData.per ?? 1); j++) { o.getMatrixAt(j, mt); mt.elements[13] += d2; mt.elements[14] += dz; o.setMatrixAt(j, mt); } o.instanceMatrix.needsUpdate = true; } }
    if (bits) { const o = new THREE.Object3D(); for (const b of bits) { b.y = Math.max(0.03, b.y - dt * b.s); b.r += b.y > 0.04 ? dt * 3 : 0; o.position.set(b.x + Math.sin(b.r) * 0.08, b.y, b.z); o.rotation.set(b.y > 0.04 ? b.r : Math.PI / 2, b.i, b.y > 0.04 ? b.r * 0.6 : 0); o.updateMatrix(); m.confetti.setMatrixAt(b.i, o.matrix); } m.confetti.instanceMatrix.needsUpdate = true; }
  }

  // ---------- What the crosshair says ----------
  const PULL = 'E push it away · Q pull it closer';
  function prompt(obj) {
    const p = P();
    if (!p) return '';
    const u = obj.userData, got = hand(p);
    switch (u.id) {
      case 'shelf': { const it = D.PRODUCT[u.product]; return `${it.full} (${it.cat.toLowerCase()}) · ${D.money(it.price)} · E call out the price · R read the tag`; }
      case 'sign-board': return p.done.signs ? 'The aisle signs: all correct' : 'E · The sign winch: hang the aisle signs';
      case 'finder': return p.done.signs ? (p.rush ? 'The finder is busy with the drill. You\'re the finder now!' : 'E · Product finder') : 'The product finder (off until the signs are right)';
      case 'scanner': return p.done.codes ? 'Marge\'s scanning desk: all items read' : 'E · Marge\'s scanning desk';
      case 'binder': return 'E · Gus\'s binder';
      case 'price-board': return p.done.prices ? 'The label printer: produce is priced' : 'E · The label printer: price the loose produce';
      case 'receipt': return `E · An old receipt (lane ${u.n})`;
      case 'register': return p.rush ? `E · Lane ${u.lane}: key in a price` : p.phase === 'first' ? (got?.tin ? 'E · Ring up the peaches' : 'Lane ready. Bring the right can of peaches.') : p.done.codes ? `E · Lane ${u.lane}'s old receipt` : `Lane ${u.lane}: closed`;
      case 'bell': return p.phase === 'drill' ? (p.rush ? 'The drill\'s on!' : 'E · Ring the bell: start the rush drill') : 'Marge\'s rush bell (not until the board is all green)';
      case 'duke-button': return p.done.floor ? 'Duke\'s post. Aisle 9 is clean.' : p.duke.run ? 'E · Call Duke home and start over' : 'E · Send Duke off';
      case 'duke': return p.done.floor ? 'E · Give Duke a pat' : p.duke.run ? `Duke · ${D.BATTERY - p.duke.steps} moves left` : 'E · Duke the floor scrubber';
      case 'freezer': {
        const f = m.frost[u.door], open = p.holds[u.door];
        if (f.material.opacity > 0.45) return `In the frost: "${D.FROST[u.door]}"`;
        return open === me() ? 'Holding it open: look across the aisle!' : open ? `${nameOf(open)} has it open` : `Hold E · ${u.door[0] === 'w' ? 'West' : 'East'} door ${u.door.slice(1)}: hold it open`;
      }
      case 'thermostat': return p.done.frozen ? 'The freezers are holding steady' : 'E · The freezer dials';
      case 'locked-stock': return 'The stockroom is locked. Someone dropped the key... in Aisle 9?';
      case 'pallet': return p.done.pallets ? 'Pallets, resting' : `${u.pallet ? `Pallet ${u.pallet}` : 'The Grand Opening pallet'} · ${PULL}`;
      case 'can-stack': return p.done.cans ? 'Spare cans' : got?.can ? `E · Swap for ${CAN_WORD[u.can]}` : `E · Take ${CAN_WORD[u.can]}`;
      case 'can-spot': { const c = p.cans[u.r][u.i]; if (p.done.cans) return 'The Great Can Pyramid. Don\'t breathe.'; if (got?.can) return c ? D.CAN_NAMES[c] : 'E · Stack it here'; return c ? (canFree(p, u.r, u.i) ? `E · Take it off (${D.CAN_NAMES[c]})` : D.CAN_NAMES[c]) : ''; }
      case 'plan': return p.done.floor ? 'E · The display plan' : 'An empty easel: PLAN GOES HERE';
      case 'photo': return 'E · A framed photograph';
      case 'oven': { const st = p.ovens[u.oven]; if (p.done.bakes) return 'The oven, ticking as it cools'; return !st ? `E · Put the ${u.oven} in` : st.in ? `E · Take the ${u.oven} out` : `The ${u.oven} are out, on the rack`; }
      case 'sample': return p.done.cheese ? D.SAMPLES[u.sample] : `E · Taste sample ${u.sample} · R the chart and the labels`;
      case 'bread': return 'E · Have a bite of bread';
      case 'chart': return p.done.cheese ? 'Know Your Cheese' : 'E · The cheese chart and the labels';
      case 'tin': { const tin = D.TINS.find((x) => x.id === u.tin); return `Peaches · ${p.phase === 'first' ? 'E take it · ' : ''}R read the label${tin.size === 'big' ? ' (a big can)' : ''}`; }
      case 'receipt-1964': return 'E · A framed receipt';
      case 'marge': return 'E · Say good morning to Marge';
      case 'exit': return p.won ? 'Open!' : 'The front doors: locked until the store is ready';
      case 'fun': return { gumball: 'E · Gumballs, one for everybody', rocket: 'E · Ride the rocket (free today)', radio: 'E · The break room radio' }[u.what];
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
      case 'shelf': return act('call', { product: u.product });
      case 'sign-board': return p.done.signs ? null : openSigns();
      case 'finder': return p.done.signs && !p.rush ? openFinder() : ctx.toast(p.rush ? 'The finder is busy with the drill.' : REASONS['not-yet-codes'], 4000);
      case 'scanner': return p.done.codes ? null : p.done.signs ? openScanner() : ctx.toast(REASONS['not-yet-codes'], 4000);
      case 'binder': return openBinder();
      case 'price-board': return p.done.prices ? null : p.done.codes ? openPrices() : ctx.toast(REASONS['not-yet-prices'], 4000);
      case 'receipt': return openReceipt(u.n);
      case 'register': return p.rush || p.phase === 'first' ? openTill(u.lane) : p.done.codes ? openReceipt(u.lane) : ctx.toast('"REGISTERS NEED BARCODES," says the little screen.', 4000);
      case 'bell': return act('bell');
      case 'duke-button': return act('duke');
      case 'duke': return p.duke.run ? null : ctx.toast(p.done.floor ? 'Duke beeps twice. That means he\'s happy.' : 'A sticker on his back: GO STRAIGHT. BUMP? TURN RIGHT. REPEAT. The yellow post by his mat sends him off.', 6000);
      case 'freezer': { if (m.frost[u.door].material.opacity > 0.45) return ctx.toast(`"${D.FROST[u.door]}"`, 7000); if (p.holds[u.door]) return; holding = u.door; held = false; return act('hold-start', { target: u.door }).then((r) => { if (!r?.ok) holding = null; else if (!holding) act('hold-end'); }); }
      case 'thermostat': return p.done.frozen ? null : openDials();
      case 'pallet': return roll(u.pallet, 1);
      case 'can-stack': return p.done.cans ? null : act('can', { can: u.can });
      case 'can-spot': return p.done.cans ? null : act('stack', { r: u.r, i: u.i });
      case 'plan': return p.done.floor ? openPlan() : null;
      case 'photo': return openPhoto();
      case 'oven': return p.done.bakes ? null : act('oven', { oven: u.oven });
      case 'sample': return p.done.cheese ? null : act('taste', { sample: u.sample });
      case 'bread': return act('bread');
      case 'chart': return openCheese();
      case 'tin': return p.phase === 'first' ? act('tin', { tin: u.tin }) : ctx.toast(REASONS['not-the-peaches'], 4000);
      case 'receipt-1964': return open('Our first sale', (b) => b.append(canvas(420, 460, (c, w, h) => X.drawReceipt(c, w, h, D.RECEIPT_1964, { size: 0.072 }))));
      case 'marge': return ctx.toast(p.won ? '"GOOD MORNING. WE ARE OPEN. I HAVE NEVER SAID THAT BEFORE."' : `"GOOD MORNING, ${(nameOf(me()) || 'CREW').toUpperCase()}. ${doneCount(p)} OF 9. I BELIEVE IN YOU. (GUS TAUGHT ME TO SAY THAT. I ALSO MEAN IT.)"`, 7000);
      case 'fun': return act('fun', { what: u.what });
    }
  }
  // Pallets only roll the long way: away from you (E) or toward you (Q)
  function roll(i, dir) {
    const p = P(), b = D.palletBox(i, p.pallets[i]), v0 = D.PALLETS[i][0];
    const away = v0 ? Math.sign((b.z0 + b.z1) / 2 - eye().z) : Math.sign((b.x0 + b.x1) / 2 - eye().x);
    const d = (away || 1) * dir;
    if (!palletMove(p, i, d)) { play('an-thud', m.pallets[i], { volume: 0.5 }); return ctx.toast(REASONS.stuck, 2500); }
    return act('roll', { pallet: i, dir: d });
  }
  function release() { if (!holding) return; holding = null; act('hold-end'); }

  // What everybody sees and hears when someone does something
  function react(action, payload, r, mine, who) {
    if (!r) return;
    const say = (text, ms = 5000) => ctx.toast(text, ms);
    if (!r.ok) { if (mine) { const text = r.reason === 'lanes-empty' ? `Marge wants somebody standing at lane${r.lanes > 1 ? `s 1 to ${r.lanes}` : ' 1'} first.` : REASONS[r.reason]; if (text) { play(r.changed ? 'an-buzz' : 'an-thud', null, { volume: 0.4 }); say(text, r.changed ? 6000 : 3500); } } else if (r.changed && action !== 'tick') play('an-buzz', null, { volume: 0.2 }); return; }
    switch (action) {
      case 'call': { const it = D.PRODUCT[r.call]; play('an-ding', null, { volume: 0.45 }); say(`Over the speakers${mine ? '' : ` (${who})`}: "${it.full}, ${D.money(it.price)}!"`, 6000); break; }
      case 'duke': if (r.started) { play('an-duke', m.duke, { volume: 0.8 }); say(`${mine ? 'You send' : `${who} sends`} Duke off. Get in his way!`, 3000); } break;
      case 'hold-start': play('an-slide', D.freezerDoor(payload.target).at, { volume: 0.5 }); break;
      case 'roll': play('an-roll', m.pallets[payload.pallet], { volume: 0.8 }); break;
      case 'can': if (mine) play('an-can', null, { volume: 0.5 }); break;
      case 'stack': play('an-can', D.canAt(payload.r, payload.i), { volume: 0.7 }); break;
      case 'put-back': if (mine) play('an-can', null, { volume: 0.3 }); break;
      case 'oven': { const q = m.ovens[payload.oven]; q.open = 0.9; play('an-oven', D.OVEN_AT[payload.oven], { volume: 0.8 }); if (r.spoiled && mine) say(r.spoiled === 'pale' ? 'Pale and doughy: too early. The tray goes back to dough.' : 'Charcoal: too long. Start that tray again.', 5000); if (r.racked && mine) say(`The ${payload.oven} are perfect. The others, quick, while it's hot!`, 4000); break; }
      case 'taste': play('an-munch', D.sampleAt(payload.sample), { volume: 0.7 }); if (mine) say(`Sample ${r.sample}, you notice: ${r.senses.map(([k, n]) => D.SENSE_WORDS[k][n]).join('; ')}.`, 8000); break;
      case 'bread': play('an-munch', D.BREAD_AT, { volume: 0.5 }); if (mine) say('Warm bread. Your tongue is as good as new.', 3000); break;
      case 'tin': if (mine) play('an-can', null, { volume: 0.6 }); break;
      case 'price': if (mine && r.sold) say('BEEP. Next!', 1500); break;
      case 'fun': if (r.fun === 'rocket') { m.rocket.userData.until = t + 7; play('an-rocket', m.rocket, { volume: 0.7 }); } else if (r.fun === 'gumball') { play('an-gumball', [2.7, 1, 19.4], { volume: 0.7 }); if (mine) say(['Blue. Blue is a flavor.', 'Cherry!', 'It rolls under a checkout. It lives there now.', 'Lemon. Or soap. Lemon!'][Math.floor(Math.random() * 4)], 3500); } else { play('an-rocket', [-6.45, 1.1, -24.4], { volume: 0.5, rate: 0.8 }); if (mine) say('"...ninety-one by noon, folks, and there\'s a line all the way down Mill Street for that new store..."', 6000); } break;
    }
  }

  // ---------- Panels ----------
  const h = (tag, props = {}, ...kids) => { const el = document.createElement(tag); for (const [k, val] of Object.entries(props)) { if (k === 'on') for (const [ev, fn] of Object.entries(val)) el.addEventListener(ev, fn); else if (k === 'class') el.className = val; else if (k === 'style') el.style.cssText = val; else if (k in el) el[k] = val; else el.setAttribute(k, val); } for (const kid of kids.flat()) if (kid != null) el.append(kid); return el; };
  const btn = (label, onClick, cls = '') => h('button', { type: 'button', class: cls, textContent: label, on: { click: onClick } });
  const note = (text) => h('div', { class: 'screen-text', textContent: text });
  const canvas = (w, ht, draw, size = 'max-width:100%') => { const c = h('canvas', { width: w, height: ht, style: `${size};height:auto;display:block;margin:0 auto` }); draw(c.getContext('2d'), w, ht); return c; };
  const field = (value, onInput, props = {}) => h('input', { type: 'text', autocomplete: 'off', value: value ?? '', ...props, on: { input: (e) => onInput(e.target.value), keydown: (e) => { if (e.key !== 'Escape') e.stopPropagation(); if (e.key === 'Enter') props.enter?.(); } } });
  const pickOne = (options, value, onPick, empty = 'pick one') => { const s = h('select', { on: { change: (e) => onPick(e.target.value || null), keydown: (e) => { if (e.key !== 'Escape') e.stopPropagation(); } } }, h('option', { value: '', textContent: empty }), ...options.map(([k, text]) => h('option', { value: k, textContent: text }))); s.value = value ?? ''; return s; };
  // A panel redraws only when the part of the state it shows changes, so nothing you're typing is lost
  function open(title, build, { wide = false, watch = null, onKey = null, shut = null } = {}) {
    let seen = null, body = null;
    ctx.openPanel({ title, wide, onKey, onClose: () => { refresh = null; }, build: (b) => { body = b; build(b); } });
    seen = JSON.stringify(watch?.(P()) ?? null);
    refresh = () => { const p = P(); if (shut?.(p)) { refresh = null; ctx.closePanel(); return; } if (!watch) return; const k = JSON.stringify(watch(p)); if (k !== seen) { seen = k; body.replaceChildren(); build(body); } };
  }

  function openSigns() {
    let paint = () => {};
    const board = ctx.draft('signs', () => ({ ...P().signs }), () => paint());
    open('The sign winch', (b) => {
      const grid = h('div', { class: 'an-signs' });
      paint = () => { const d = board.v; grid.replaceChildren(...Object.keys(D.SIGNS).map((a) => { const twice = Object.values(d).filter((c) => c === d[a]).length > 1; return h('label', { class: `an-sign${twice ? ' twice' : ''}` }, h('b', { textContent: a }), pickOne(Object.keys(D.CARDS).map((c) => [c, `${c} · ${D.CARDS[c].join(', ')}`]), d[a], (c) => { if (c) board.set({ [a]: c }); else paint(); })); })); };
      paint();
      b.append(note('Ten cards, eight aisles. All three things on a card must really be in that aisle.'), grid, btn('Raise the signs', () => act('signs', { cards: board.v }), 'primary'));
    }, { wide: true, shut: (p) => p.done.signs });
  }
  function openFinder() {
    let look = () => {};
    const search = ctx.draft('finder', { q: '' }, () => look());
    open('Product finder', (b) => {
      const out = h('div', { class: 'an-list' });
      const paint = (q) => out.replaceChildren(...D.PRODUCTS.filter((x) => !q || `${x.full} ${x.cat} ${D.MAKERS[x.maker].name}`.toLowerCase().includes(q)).sort((x, y) => x.full.localeCompare(y.full)).map((x) => h('div', {}, h('span', { textContent: x.full }), h('small', { textContent: x.cat.toLowerCase() }), h('b', { textContent: `AISLE ${x.aisle}` }))));
      look = () => paint(search.v.q.trim().toLowerCase());
      b.append(search.bind(field('', () => {}, { placeholder: 'A product or a maker', style: 'width:100%;box-sizing:border-box;margin:4px 0' }), 'q'), out); look();
    }, { wide: true });
  }
  function openScanner() {
    const typed = ctx.draft('codes', Object.fromEntries(D.SMUDGED_IDS.flatMap((id) => D.SMUDGED[id].map((_, k) => [`${id}:${k}`, '']))));
    const answers = () => { const v = typed.v; return Object.fromEntries(D.SMUDGED_IDS.map((id) => [id, D.SMUDGED[id].map((_, k) => v[`${id}:${k}`])])); };
    open('Marge\'s scanning desk', (b) => {
      b.append(note('"FIVE ITEMS WITH SMUDGED BARCODES. READ THE TAG ON THE SHELF. KEY IN THE MISSING DIGITS, LEFT TO RIGHT."'), ...D.SMUDGED_IDS.map((id) => {
        const it = D.PRODUCT[id];
        return h('div', { class: 'an-code' }, h('span', { textContent: it.full }), h('div', {}, ...[...it.code].map((c, i) => { const k = D.SMUDGED[id].indexOf(i); return k < 0 ? h('i', { textContent: '·' }) : typed.bind(field('', () => {}, { maxLength: 1, inputMode: 'numeric', 'aria-label': `Digit ${i + 1}` }), `${id}:${k}`, { read: (el) => el.value.replace(/\D/g, '').slice(-1) }); })));
      }), btn('Read them', () => act('codes', { answers: answers() }), 'primary'));
    }, { wide: true, shut: (p) => p.done.codes });
  }
  const toCents = (text) => { const n = Number(String(text ?? '').replace(/[^0-9.]/g, '')); return Number.isFinite(n) ? Math.round(n * 100) : 0; };
  function openPrices() {
    const typed = ctx.draft('prices', Object.fromEntries(D.PRODUCE.map((k) => [k, ''])));
    open('Loose produce', (b) => b.append(note('Old shop prices, one of each. Marge has the old receipts, one at each lane.'), h('div', { class: 'an-prices' }, ...D.PRODUCE.map((k) => h('label', {}, h('span', { textContent: D.PRODUCE_NAMES[k] }), typed.bind(field('', () => {}, { placeholder: '0.00', inputMode: 'decimal' }), k)))), btn('Print the labels', () => act('prices', { prices: Object.fromEntries(D.PRODUCE.map((k) => [k, toCents(typed.v[k])])) }), 'primary')), { shut: (p) => p.done.prices });
  }
  function openReceipt(n) {
    const q = D.RECEIPTS[n - 1]; play('an-printer', null, { volume: 0.3 });
    open(`An old receipt (lane ${n})`, (b) => b.append(h('div', { class: 'an-receipt', textContent: ['TUTTLE\'S CORNER SHOP', 'JUNE 2004', '', q.who.toUpperCase(), '------------------------', ...q.lines.flat(), '------------------------', `TOTAL          ${D.money(q.total)}`, '', 'THANK YOU, COME AGAIN'].join('\n') })));
  }
  function openTag(id) {
    const it = D.PRODUCT[id];
    open(it.full, (b) => b.append(canvas(840, 420, (c, w, ht) => X.drawTag(c, w, ht, it, { close: true })), h('p', { class: 'note', textContent: `${D.MAKERS[it.maker].name} · ${it.cat.toLowerCase()}${D.SMUDGED[id] ? ' · Something\'s smudged on the barcode.' : ''}` })), { wide: true });
  }
  function openDials() {
    let paint = () => {};
    const cold = ctx.draft('dials', () => ({ ...P().dials }), () => paint());
    const turn = (k, by) => { cold.set({ [k]: Math.max(0, Math.min(20, cold.v[k] + by)) }); play('an-beep', null, { volume: 0.2 }); };
    open('The freezer dials', (b) => {
      const grid = h('div', { class: 'an-dials' });
      paint = () => { const d = cold.v; grid.replaceChildren(...Object.keys(D.DIALS).map((k) => h('div', {}, h('b', { textContent: D.DIAL_NAMES[k] }), h('div', { class: 'dial', textContent: d[k] ? `-${d[k]}°` : '0°' }), h('div', { class: 'an-row' }, btn('colder', () => turn(k, 1)), btn('warmer', () => turn(k, -1)))))); };
      paint(); b.append(note('Degrees below zero. Walt knows the numbers.'), grid, btn('Set the dials', () => act('dials', { dials: cold.v }), 'primary'));
    }, { shut: (p) => p.done.frozen });
  }
  const openPlan = () => open('The display plan', (b) => b.append(canvas(900, 780, (c, w, ht) => X.drawPlan(c, w, ht), 'width:min(100%, 94vh, 900px)'), h('p', { class: 'note', textContent: 'Tuttle\'s Law of Cans: on two alike, the same again; on two different, the third kind.' })), { wide: true });
  const openPhoto = () => open('A framed photograph', (b) => b.append(canvas(640, 474, X.drawPhoto), note(D.PHOTO_TEXT)));
  function openCheese() {
    const p0 = P(), labels = ctx.draft('labels', Object.fromEntries(Object.keys(D.SAMPLES).map((s) => [s, ''])));
    open('Know your cheese', (b) => {
      const mine = sensesOf(P(), me()).map((k) => D.SENSE_NAMES[k].toLowerCase());
      const chart = canvas(1100, 652, (c, w, ht) => X.drawCheeseChart(c, w, ht));
      if (P().done.cheese) { b.append(chart); return; }
      b.append(h('div', { class: 'an-cheese' }, chart, h('div', {}, h('p', { class: 'note', textContent: `No dots: none. One dot: a little. Two dots: a lot. Your tongue picks up: ${mine.join(', ') || 'everything'}.` }), h('div', { class: 'an-prices' }, ...Object.keys(D.SAMPLES).map((s) => h('label', {}, h('span', { textContent: `Sample ${s}` }), labels.bind(pickOne(D.CHEESE_NAMES.map((n) => [n, n]), '', () => {}, 'which cheese?'), s)))), btn('Set out the labels', () => act('labels', { labels: labels.v }), 'primary'))));
    }, { wide: true, watch: (p) => p.order, shut: p0.done.cheese ? null : (p) => p.done.cheese });
  }
  function openTill(lane) {
    const tag = ctx.draft(`till:${lane}`, { typed: '' });
    open(`Lane ${lane}`, (b) => {
      const p = P(), l = p.rush?.lanes.find((q) => q.lane === lane), first = p.phase === 'first';
      if (!first && (!l || l.k >= l.items.length)) { b.append(note(p.rush ? 'This lane\'s done. Go help another!' : 'No price checks right now.')); return; }
      const got = hand(p)?.tin;
      if (first && !got) { b.append(note('"FIRST SALE OF THE DAY. PLEASE SCAN ITEM."\n\nBring a can of peaches from the hamper by the front doors.')); return; }
      const go = () => { const cents = toCents(tag.v.typed); if (!cents) return; tag.reset(); (first ? act('first-sale', { cents }) : act('price', { lane, cents })).then(() => { input.value = ''; input.focus(); }); };
      const input = tag.bind(field('', () => {}, { placeholder: '0.00', inputMode: 'decimal', enter: go, style: 'font-size:28px;text-align:center' }), 'typed');
      b.append(note(first ? `"PEACHES: ${TIN_TEXT(D.TINS.find((x) => x.id === got)).toUpperCase()}. PRICE?"` : `PRICE CHECK ${l.k + 1} OF ${l.items.length}`), first ? null : h('div', { class: 'big an-short', textContent: D.shorthand(D.PRODUCT[l.items[l.k]]) }), h('div', { class: 'an-row' }, input, btn(first ? 'Sell it' : 'Enter', go, 'primary')));
      setTimeout(() => input.focus(), 60);
    }, { watch: (p) => [p.phase, p.rush?.lanes.find((q) => q.lane === lane)?.k ?? null, p.hands[me()] ?? null, Boolean(p.rush)], shut: (p) => p.won || (!p.rush && p.phase === 'drill') });
  }
  function openBinder() {
    play('an-page', null, { volume: 0.4 });
    let body = null;
    const paint = () => { bookPage = Math.max(0, Math.min(D.BINDER_PAGES.length - 1, bookPage)); const pg = D.BINDER_PAGES[bookPage]; body.replaceChildren(h('div', { class: 'an-tabs' }, ...D.BINDER_PAGES.map((x, i) => btn(x.title, () => { bookPage = i; paint(); }, i === bookPage ? 'on' : ''))), h('div', { class: 'paper', textContent: `${pg.title}\n\n${pg.lines.join('\n\n')}` })); };
    open('Gus\'s binder', (b) => { body = h('div'); b.append(body); paint(); }, { wide: true, onKey: (e) => { if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') { bookPage += e.code === 'ArrowRight' ? 1 : -1; paint(); return true; } return false; } });
  }
  function openHints() {
    play('an-page', null, { volume: 0.3 });
    let text = 'Gus left three notes for each job, from a nudge to the answer. Everybody\'s count goes on the end card.';
    const said = ctx.draft('hints', { text: '' }, () => { text = said.v.text; const el = document.querySelector('#panel-body .screen-text'); if (el) el.textContent = text; });
    if (said.v.text) text = said.v.text;
    open('Gus\'s sticky notes', (b) => {
      const p = P(), ids = [...new Set([...availableHints(p), ...Object.keys(p.hints)])], out = note(text);
      b.append(out, h('div', { class: 'list' }, ...ids.map((id) => { const hp = D.HINTS.find((x) => x.id === id), used = p.hints[id] ?? 0; return h('button', { type: 'button', on: { click: () => act('hint', { puzzle: id }).then((r) => { if (r?.ok) said.set({ text: `${hp.name} · ${r.level}/3\n${hp.hints[r.level - 1]}` }); }) } }, hp.name, h('small', { textContent: used ? `${used} of 3 read${used < 3 ? ' · press for the next' : ''}` : 'No notes read yet' })); })));
      if (Object.values(p.hints).some(Boolean)) b.append(h('div', { class: 'an-tabs' }, ...ids.flatMap((id) => Array.from({ length: p.hints[id] ?? 0 }, (_, i) => btn(`${D.HINTS.find((x) => x.id === id).name} ${i + 1}`, () => { const hp = D.HINTS.find((x) => x.id === id); text = `${hp.name} · ${i + 1}/3\n${hp.hints[i]}`; out.textContent = text; })))));
    }, { watch: (p) => [p.hints, availableHints(p)] });
  }

  draw(createPuzzle(), true);
  m.line.forEach((o) => { o.count = 14 * (o.userData.per ?? 1); }); // the lobby picture: a good-sized line

  // ---------- HUD ----------
  let aimed = null;
  function status(s, now) {
    const p = s.puzzle;
    if (!s.startedAt) return `Waiting for the crew: ${s.players?.length ?? 1} of 5`;
    if (p.won) return 'Tuttle\'s Megamart is open!';
    if (p.rush) return `RUSH DRILL · ${Math.max(0, Math.ceil((p.rush.endsAt - now) / 1000))} s · ${p.rush.lanes.reduce((n, l) => n + l.k, 0)} of ${p.rush.lanes.length * D.RUSH_ITEMS} rung up`;
    const line = p.phase === 'first' ? 'The first sale of the day' : p.phase === 'drill' ? 'All green: staff the lanes and ring the bell' : `Store ready: ${doneCount(p)} of 9`;
    return `${D.storeClock(minutes(now))} AM · ${line}${p.duke.run ? ` · Duke: ${D.BATTERY - p.duke.steps} moves` : ''}`;
  }

  return {
    root,
    background: '#c5d6da',
    fog: null,
    bounds: [],
    interactables,
    named: { duke: m.duke, rocket: m.rocket },
    lobbyView: { position: [11.6, 2.9, 9.4], lookAt: [-5, 0.9, -6] },
    intro: INTRO,
    help: 'WASD move · Shift sprint · Space jump · C crouch · E use · Q put back / pull · R look closely · B Gus\'s binder · H hints · Enter chat · Esc menu',
    apply, prompt, interact, release,
    event(msg) { react(msg.action, msg.payload ?? {}, msg.result, false, nameOf(msg.id)); },
    update,
    key(e) {
      const p = P();
      if (!p) return false;
      if (e.code === 'KeyH') { openHints(); return true; }
      if (e.code === 'KeyB') { openBinder(); return true; }
      const u = targetNow()?.userData;
      if (e.code === 'KeyR') { if (u?.id === 'shelf') { openTag(u.product); return true; } if (u?.id === 'sample') { openCheese(); return true; } if (u?.id === 'tin') { const tin = D.TINS.find((x) => x.id === u.tin); open('Peaches', (b) => b.append(canvas(720, 520, (c, w, ht) => { c.save(); c.scale(2, 1); X.drawTin(c, w, ht, tin); c.restore(); }))); return true; } return false; }
      if (e.code === 'KeyQ') { if (u?.id === 'pallet' && !p.done.pallets) { roll(u.pallet, -1); return true; } if (hand(p)) { act('put-back'); return true; } }
      return false;
    },
    hud(s, now) {
      now ??= hostNow();
      const got = hand(s.puzzle), carry = got ? `Carrying: ${got.can ? CAN_WORD[got.can] : 'a can of peaches'} · <kbd>Q</kbd> put it back · ` : '';
      return { status: status(s, now), holding: `${carry}${ROOMS[D.roomAt(eye().toArray())] ?? ''} · <kbd>B</kbd> binder · <kbd>H</kbd> hints` };
    },
    heldBy: (s, id) => { const g = s.puzzle.hands[id]; return !g ? null : g.tin ? m.tins[g.tin] : (canModels[g.can] ??= new THREE.Group().add(new THREE.Mesh(m.canGeo, m.canMats[g.can]), new THREE.Mesh(m.canRim, m.canRimMat))); },
    playerTag: (pl) => { const g = state?.puzzle?.hands[pl.id]; return g ? ` · ${g.can ? `${g.can} can` : 'peaches'}` : ''; },
    ending(s) {
      const p = s.puzzle, secs = Math.round((s.escapedAt - s.startedAt) / 1000), late = Math.floor(secs / 60) - D.OPENING_MIN, slips = Object.entries(p.slips), n = p.hintCount;
      return {
        title: 'Open for business!',
        lines: [
          late <= 0 ? `The doors opened at ${D.storeClock(secs / 60)}, ${-late ? `${-late} minute${late === -1 ? '' : 's'} early` : 'right on the dot'}.` : `The doors opened at ${D.storeClock(secs / 60)}. Nobody in the line minded. Much.`,
          { text: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, stat: true },
          `${D.lineAt(secs / 60)} ${D.lineAt(secs / 60) === 1 ? 'person' : 'people'} in line, and one can of peaches sold: $0.29.`,
          slips.length ? `The slip sheet: ${slips.map(([k, c]) => `${k}${c > 1 ? ` (x${c})` : ''}`).join(', ')}.` : 'A clean slip sheet. Marge has framed it.',
          n ? `${n} of Gus's sticky notes read` : 'Not one sticky note read.',
          names() ? `The opening crew: ${names()}` : '',
          'On the wall of the office now: two receipts, side by side. 1964 and 2004. Same peaches. Same price. Same customer.',
        ].filter(Boolean),
        delay: 15000,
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
