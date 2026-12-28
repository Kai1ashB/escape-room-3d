// Take With Tea, the players' side: draws the parlor, the laboratory and the study from the room state,
// and turns aiming and E into actions for the host (rules.js). What a potion does to you happens here:
// Candor blanks all print and shows what's true, Featherlight jumps for you, Thin Air opens the paper wall.
// Opens the close-ups: Crisp's tray, the opera glasses, the notebook (B) and the Doctor (H).
import * as THREE from 'three';
import { audio } from '../../audio.js';
import { softSolids } from '../../drop.js';
import { h, btn, small, paper, canvas, panels } from '../panel-kit.js';
import { buildWorld } from './world.js';
import { registerSounds } from './sounds.js';
import * as D from './data.js';
import * as X from './textures.js';
import { availableHints, bottleOut, cooked, createPuzzle, effectOf, inStudy, potionsReady, seated, stageOf, wrongThings } from './rules.js';
import { INTRO } from './intro.js';

const REASONS = {
  'need-two': 'This takes at least two of you. Wait for somebody else.', 'too-far': 'Get a little closer.', 'already-done': 'That\'s done already.', bad: 'That won\'t work.', finished: 'It\'s over. Have some tea.', thin: 'Your hand goes right through it. (Q: pull yourself together)', blank: 'There\'s nothing printed here. Not as far as you can see.',
  'cards-missing': 'All four cards want a corner turned down first.', 'cards-wrong': 'Crisp reads the four cards, coughs politely, and hands them back. At least one corner is wrong.',
  'hands-full': 'You have your hands full. Q puts that away.', 'need-flask': 'You need a flask with something in it. Fill one at the jars.', 'engine-full': 'There\'s a flask in there already.', 'engine-empty': 'There\'s nothing in there.', 'other-side': 'It\'s facing the other way. Go around.', flat: 'Pfft. That bottle has gone flat. Down the sink with it.', tired: 'This brew has been through so many engines that it\'s forgotten what it was. Start again (Q).',
  'urn-empty': 'The urn is empty. It wants a finished brew.', 'have-cup': 'You have a cup already. F drinks it.', 'for-the-doctor': 'That one is for the Doctor.', 'not-old': 'The urn turns up its nose. This one takes OLD stock, from the high shelf.', 'not-home': 'Not yet. That bottle hasn\'t been through all four engines.',
  'brew-wrong': 'The urn gurgles, and spits the lot down the sink. Wrong road.', 'antidote-wrong': 'The urn goes gray and gurgles sadly. That wasn\'t the way home.',
  'no-cup': 'You aren\'t holding a cup.', sober: 'You\'re perfectly yourself.', 'empty-handed': 'Your hands are empty.', 'need-candor': 'There\'s something there, but you can\'t quite see it.',
  'too-high': 'Much too high. And no ladder since 1883.', 'someone-else': 'Somebody has that one already.', 'from-inside': 'It only opens from the inside.', turning: 'The walls are still turning.', locked: 'The books don\'t budge.', looking: 'Not while she\'s LOOKING!', 'no-hint': 'The Doctor has nothing more to say about that one.', 'unknown-action': '', 'unknown-player': '', tick: '',
};
const POT = ['The teapot: "Don\'t shake me. I\'m full."', 'The teapot: "I had a perfectly good nose yesterday. Now it POURS."', 'The teapot: "If anybody asks, I\'m Wedgwood."', 'The teapot: "I can hear everything, you know. It echoes."', 'The teapot: "Is that a fingerprint? On my FOREHEAD?"'];
const CRISP = ['Crisp bows. Something inside him goes "ting".', 'Crisp: "Tick," he says. He means it kindly.', 'Crisp straightens your collar with great care.'];
const CAT = ['Marmalade opens one eye. You\'re on his list.', 'Marmalade purrs like a very small engine. Backward or forward, it\'s hard to say.', 'Marmalade has never been fooled by a parlor in his life.'];
const NICE = { candor: 'Candor: everything printed has gone blank. Look around for what\'s TRUE.', feather: 'Featherlight: jump! You\'ll come down when you\'re good and ready.', thin: 'Thin Air: you can walk through paper. You can\'t touch a thing.' };

export function createMap(ctx) {
  registerSounds(audio);
  const { root, interactables, m, bounds, SKY } = buildWorld();

  // ---------- State ----------
  let state = null, last = null, t = 0, lastTick = 0, wonAt = null, bookPage = 0, leapt = false, wasThin = false, warned = 0, potTalk = 0, told = {}, jolt = 0;
  const shown = {}, loops = {}, P = () => state?.puzzle, me = () => ctx.selfId(), hostNow = () => ctx.hostNow?.() ?? Date.now(), eye = () => ctx.camera.position;
  const V = (x, y, z) => new THREE.Vector3(x, y, z), at3 = (w) => (Array.isArray(w) ? w : w.getWorldPosition(V()).toArray());
  const play = (name, where, opts = {}) => audio.play(`tt-${name}`, { position: where ? at3(where) : undefined, ...opts });
  const nameOf = (id) => state?.players?.find((pl) => pl.id === id)?.name ?? 'Somebody', hand = (p = P()) => p?.hands[me()] ?? null, am = (p = P()) => (p ? effectOf(p, me(), hostNow()) : null);
  const minutes = (now = hostNow()) => (state?.startedAt ? Math.max(0, ((state.escapedAt ?? now) - state.startedAt) / 60000) : 0), side = () => (eye().z > 0 ? 1 : 0);
  const once = (key, value, fn) => { const k = JSON.stringify(value) ?? ''; if (shown[key] !== k) { shown[key] = k; fn(); } };
  const say = (text, ms = 6000) => ctx.toast(text, ms), pot = (volume = 0.7) => { potTalk = t; play('pot', m.teapot, { volume }); };
  const paint = (o, data) => o.userData.tex.userData.redraw(data);
  document.fonts?.ready.then(() => { for (const k of Object.keys(shown)) delete shown[k]; if (last) draw(P() ?? last, true); }).catch(() => {});
  const solidChanged = () => ctx.emit?.('colliders-changed');
  const setSolid = (o, on) => { if (o.userData.collider === on && o.visible === on) return; if (on && state) { o.visible = true; softSolids([o], solidChanged); } else { o.userData.collider = on; o.visible = on; } solidChanged(); };
  const ui = panels(ctx, P), H = Math.PI / 2;
  const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt)), ease = (k) => k * k * (3 - 2 * k), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
  const Es = (x) => D.ESSENCES[x];

  // ---------- Drawing the state ----------
  function apply(next) {
    state = next;
    const p = next.puzzle, q = last;
    last = JSON.parse(JSON.stringify(p));
    draw(p, !q);
    if (q) changes(q, p);
    if (next.startedAt && !told.start) { told.start = true; if (!q || stageOf(p) === 'parlor') setTimeout(() => { pot(0.9); say(D.SAY.start, 10000); }, 1200); }
    loops.clock ??= audio.emitter('tt-clock', { position: [7.4, 1.4, 1.6], volume: 0.4 }); loops.fire ??= audio.emitter('tt-fire', { position: [-7.6, 0.5, 5.2], volume: 0.6 }); loops.lab ??= audio.emitter('tt-lab', { position: [-7, 2, -7], volume: 0.5 });
    if (p.sash !== Boolean(loops.hum)) { loops.hum?.stop?.(); loops.hum = p.sash ? audio.emitter('tt-hum', { position: [6, 2.5, -3], volume: 0.75 }) : null; }
    ui.refresh();
  }
  m.bookK = 0; m.sashK = 0; m.doorK = 0; m.drums.forEach((d) => { d.a = 0; d.solidTo = 0; }); m.levers.forEach((l) => { l.k = 0; }); m.latch.k = 0;
  function draw(p, snap) {
    const g = p.game, candor = am(p) === 'candor';
    // the wall between the rooms
    setSolid(m.bookShut, !p.seam); m.bookOpen.forEach((o) => setSolid(o, p.seam)); setSolid(m.sashSolid, !p.sash);
    if (snap) { m.bookK = p.seam ? 1 : 0; m.sashK = p.sash ? 1 : 0; m.drums.forEach((d, e) => { d.a = p.walls[e] * Math.PI; }); }
    // print: blank for somebody full of Candor, who sees what's underneath instead
    once('print', [candor, g.code, g.cards], () => {
      for (const [id, o] of Object.entries(m.notes)) paint(o, candor ? { honest: D.NOTES[id].truth(g) } : { title: D.NOTES[id].title, text: D.NOTES[id].text(g), honest: null });
      for (const o of m.print) { o.userData.mat ??= o.material; o.material = candor ? m.blank : o.userData.mat; }
      m.bottles.forEach((b, i) => paint(b.label, candor ? { x: g.shelf[i].x } : { name: D.LABELS[g.shelf[i].label], x: null }));
      m.drums.forEach((d, e) => { d.rim.visible = candor; paint(d.rim, { x: candor ? g.drank.rims[e] : null }); }); m.dregs.visible = candor; paint(m.dregs, { x: candor ? g.drank.end : null });
    });
    m.cards.forEach((o, i) => once(`card${i}`, [p.tray[i], g.cards[i].who, candor], () => paint(o, candor ? { name: '', day: '', corner: p.tray[i] } : { name: D.CALLERS[g.cards[i].who], day: D.DAYS[i], corner: p.tray[i] })));
    // engines
    p.engines.forEach((q, e) => { m.drums[e].flask.visible = Boolean(q); });
    m.urns.forEach((u, i) => { const k = D.POTIONS[i].id; u.fill.visible = p.done[k]; });
    m.bottles.forEach((b, i) => { b.visible = !bottleOut(p, i); });
    // the parlor's eight things
    const [aunt, clock, curtains, screen, fern, lamp, cake, umbrella] = p.things, th = m.things;
    once('aunt', [aunt, candor], () => paint(th.aunt, { look: aunt, honest: candor })); once('clock', clock, () => paint(th.clock, { fast: clock === 0 }));
    th.curtains.open = curtains; if (snap) th.curtains.k = curtains;
    { const [x, y, z, ry] = th.screen.at[screen]; th.screen.position.set(x, y, z); th.screen.rotation.y = ry; setSolid(th.screen.s[1], screen === 1); }
    { const [x, y, z] = th.fern.at[fern]; th.fern.position.set(x, y, z); th.fern.s.forEach((o, i) => setSolid(o, fern === i)); }
    th.lamp.shade.material.emissiveIntensity = lamp ? 0 : 0.7; th.lamp.bulb.material.emissiveIntensity = lamp ? 0 : 1.4; th.lamp.bulb.material.color.set(lamp ? '#6b6250' : '#ffe6b0');
    th.cake.dome.position.set(...th.cake.at[cake]);
    { const [x, y, z, r] = th.umbrella.at[umbrella]; th.umbrella.position.set(x, y, z); th.umbrella.rotation.z = r; }
    m.teapot.visible = !(p.won && (snap || (wonAt !== null && performance.now() - wonAt > 6500)));
    if (snap && p.won && wonAt === null) { wonAt = performance.now() - 90000; m.doctor.visible = true; }
  }

  // Things that just happened, told once to everybody (from the state, so nobody misses them)
  function changes(q, p) {
    const now = (k) => p.done[k] && !q.done[k];
    let wait = 0; const tell = (text, ms, sound = null, where = null) => { const at = wait; wait += ms - 1200; setTimeout(() => { if (!P() || P().won) return; if (sound === 'pot') pot(); else if (sound) play(sound, where, { volume: 0.6 }); say(text, ms); }, at); };
    if (['cards', 'candor', 'feather', 'thin', 'study', 'antidote'].some(now)) play('good', null, { volume: 0.55 });
    if (p.seam !== q.seam) play('slide', [0, 1.4, 0.3], { volume: 0.9 });
    if (p.sash !== q.sash) play('slide', [9.1, 1.2, -6], { volume: 0.8 });
    p.walls.forEach((v, e) => { if (v !== q.walls[e]) play('turn', [D.DRUMS[e], 1.4, 0], { volume: 0.9 }); });
    if (now('cards')) { play('whirr', m.crisp, { volume: 0.8 }); tell(D.SAY.cards, 7000); }
    for (const k of ['candor', 'feather', 'thin']) if (now(k)) tell(D.SAY[k], 8000, 'pot');
    if (now('study')) tell(D.SAY.study, 6500);
    if (now('antidote')) { jolt = t; play('jolt', [0, 1, 5], { volume: 0.9 }); setTimeout(() => play('doorbell', [0, 2, 9.5], { volume: 1 }), 1300); tell(D.SAY.antidote, 11000, 'pot'); }
    p.things.forEach((v, i) => { if (v !== q.things[i] && !now('antidote')) play(i === 4 || i === 6 ? 'clink' : i === 5 ? 'click' : 'wood', D.THINGS[i].at, { volume: 0.6 }); });
    // Lady Pym
    const y = p.pym.state, was = q.pym.state;
    if (y !== was || p.pym.at !== q.pym.at) {
      if (y === 'looking') { play('door', [0, 1.4, 9.8], { volume: 0.9 }); setTimeout(() => play('steps', [0, 0.4, 9], { volume: 0.8 }), 700); say('The front door opens. Nobody breathe.', 4500); }
      if (y === 'fetching' && p.pym.why) { const [k, n] = p.pym.why; play('pym', m.pym, { volume: 0.9 }); say(D.PYM_SAYS[k][0].replace('{n}', n === 1 ? 'One thing is NOT as it should be' : `${n} things are NOT as they should be`), 9500); setTimeout(() => play('door', [0, 1.4, 9.8], { volume: 0.7 }), 2600); }
      if (y === 'out' && was === 'fetching') { play('doorbell', [0, 2, 9.5], { volume: 0.9 }); say('The doorbell. She\'s back, with her spectacles. Everybody SIT!', 6000); }
    }
    if (p.won && !q.won) { wonAt = performance.now(); ctx.closePanel?.(); }
  }

  // ---------- Every frame ----------
  const fwd = V(), sparks = m.sparks.geometry.attributes.position, steam = m.steam.geometry.attributes.position, mist = m.steam.geometry.attributes.color, puff = m.puff.geometry.attributes.position, bub = m.bubbles.geometry.attributes.position, bubHome = bub.array.slice(), A = new THREE.Color(), B = new THREE.Color();
  function update(dt, s) {
    t = ctx.time?.(dt) ?? t + dt;
    const p = s?.puzzle, cam = eye(), calm = t < 0.5;
    // the light: gas flames, coals, moon
    m.flames.forEach((f, i) => { f.scale.y = f.scale.x * (2.12 + Math.sin(t * 11 + i * 2.7) * 0.18 + Math.sin(t * 5.3 + i) * 0.12); });
    m.fire.forEach((f, i) => { const k = 0.85 + Math.sin(t * 7.3 + i * 1.9) * 0.28 + Math.sin(t * 13 + i) * 0.12; f.scale.set(1, k, 1); f.position.y = 0.32 + 0.2 * k; f.rotation.z = Math.sin(t * 4 + i * 2) * 0.09; }); m.fireLight.intensity = 4.6 + Math.sin(t * 9) * 0.5 + Math.sin(t * 14.3) * 0.35;
    m.glow.intensity = 6.3 + Math.sin(t * 1.7) * 0.4; m.orrery.arms.forEach((a, i) => { a.rotation.y = i * 1.7 + (t * 0.32) / (1 + i * 0.75); }); m.pendulum.rotation.x = Math.sin(t * Math.PI) * 0.09; m.dial.rotation.x = Math.sin(t * 0.9) * 0.5 + 0.3;
    for (let i = 0; i < bub.count; i++) { const k = (t * (0.1 + (i % 5) * 0.03) + i * 0.37) % 1; bub.setY(i, 1.07 + k * 0.42); bub.setX(i, bubHome[i * 3] + Math.sin(t * 2 + i) * 0.012); } bub.needsUpdate = true;
    if (!p) return;
    const now = hostNow(), mins = minutes(now), candor = am(p) === 'candor', mine = p.effects[me()] && now < p.effects[me()].until ? p.effects[me()] : null;
    if (candor !== (shown.sees ?? false)) { shown.sees = candor; draw(p, false); ui.refresh(); }
    // moving walls
    m.bookK = clamp(m.bookK + (p.seam ? dt : -dt) / 1.7); m.books.forEach((b) => { b.position.x = b.side * (0.655 + ease(m.bookK) * 1.34); });
    m.sashK = clamp(m.sashK + (p.sash ? dt : -dt) / 1.3); m.sash.position.y = ease(m.sashK) * 2.2; m.sash.visible = m.sashK < 1;
    m.drums.forEach((d, e) => { const to = p.walls[e] * Math.PI, step = (Math.PI / 1.2) * dt; d.a = Math.abs(to - d.a) <= step ? to : d.a + Math.sign(to - d.a) * step; d.g.rotation.y = d.a; });
    // engines at work
    p.engines.forEach((q, e) => {
      const d = m.drums[e], k = q ? clamp((now - q.at) / D.COOK_MS) : 0, on = q && k < 1, done = q && k >= 1;
      if (q) { A.set(Es(q.was).color).lerp(B.set(Es(q.it.now).color), ease(clamp((k - 0.55) / 0.45))); d.flask.fill.material.color.copy(A); d.flask.fill.material.emissive.copy(A); d.flask.position.set(on && e === 2 ? Math.sin(t * 31) * 0.012 : 0, 0.97 + (on ? Math.abs(Math.sin(t * 17)) * 0.008 : 0), -0.52); }
      if (d.job !== (q?.at ?? null)) { d.job = q?.at ?? null; d.rang = done; if (on && k < 0.5) play(`engine${e}`, [D.DRUMS[e], 1.4, 0], { volume: 0.85 }); }
      if (done && !d.rang) { d.rang = true; play('ding', [D.DRUMS[e], 1.4, 0], { volume: 1 }); }
      d.bulb.material.emissiveIntensity = damp(d.bulb.material.emissiveIntensity, done ? 1.5 : 0, 9, dt); d.work = damp(d.work ?? 0, on ? 1 : 0, 6, dt);
      if (e === 0) d.spin.children.forEach((f, i) => { f.scale.y = 1.4 + Math.sin(t * 12 + i * 2) * 0.2 + d.work * 0.9; });
      if (e === 1) d.mouth.material.emissiveIntensity = 0.4 + d.work * (1.3 + Math.sin(t * 15) * 0.25);
      if (e === 2) { d.spin.rotation.z = Math.sin(t * 23) * 0.3 * d.work; d.spin.rotation.x = Math.sin(t * 17) * 0.12 * d.work; }
      if (e === 3) { d.spin.rotation.z = 0; d.turn = (d.turn ?? 0) + dt * d.work * 5; d.spin.children.forEach((f, i) => { f.rotation.z = (i * Math.PI) / 3 + d.turn; }); d.mouth.material.emissiveIntensity = 0.3 + d.work * 1.1; }
    });
    m.urns.forEach((u, i) => { if (u.fill.visible) u.fill.position.y = 0.45 + Math.sin(t * 2 + i * 1.7) * 0.012; u.position.y = 0.94 + (i === 1 && p.done.feather ? 0.045 + Math.sin(t * 1.6) * 0.02 : 0); u.fill.material.opacity = i === 2 ? 0.62 + Math.sin(t * 1.3) * 0.2 : 0.92; });
    m.levers.forEach((l) => { l.k = Math.max(0, l.k - dt / 0.9); l.rotation.x = 0.75 + Math.sin(Math.min(1, l.k * 1.25) * Math.PI) * 1.15; }); m.latch.rotation.z = damp(m.latch.rotation.z, p.sash ? H : 0, 5, dt); m.model.rotation.y = Math.sin(t * 0.2) * 0.1;
    { const c = m.things.curtains; c.k = damp(c.k ?? 0, c.open ? 1 : 0, 6, dt); c.forEach((g3) => { const w = mix(g3.half + 0.05, 0.5, c.k); if (Math.abs((g3.at ?? -1) - c.k) > 0.0005) { g3.at = c.k; g3.gather(w, c.k); } g3.position.x = -4.6 + g3.side * (g3.half - w / 2); g3.tie.visible = c.k > 0.7; }); }
    // everybody who lives here
    m.crisp.key.rotation.z = t * 1.6; m.crisp.head.rotation.set(Math.sin(t * 0.7) * 0.04, Math.sin(t * 0.45) * 0.35, 0); if (!p.won) m.crisp.body.rotation.x = Math.max(0, 1 - (t - (m.crisp.bow ?? -9)) / 1.4) > 0 ? Math.sin(clamp((t - (m.crisp.bow ?? -9)) / 1.4) * Math.PI) * 0.4 : 0;
    m.cat.body.scale.set(1, 1 + Math.sin(t * 1.5) * 0.025, 1);
    { const temp = D.tempAt(mins), hot = clamp((temp - 95) / 110), talk = clamp(1 - (t - potTalk) / 1.3) * (potTalk ? 1 : 0), q = m.teapot.pot; q.rotation.z = Math.sin(t * 33) * 0.045 * talk; q.position.y = Math.abs(Math.sin(t * 19)) * 0.02 * talk; m.teapot.lid.position.y = 0.3 + (hot > 0.35 ? Math.max(0, Math.sin(t * 7)) * 0.008 * hot : 0) + talk * 0.03 * Math.abs(Math.sin(t * 27)); for (let i = 0; i < steam.count; i++) { const k = (t * 0.32 + i / steam.count) % 1; mist.setW(i, Math.sin(Math.PI * Math.sqrt(k)) * (0.14 + hot * 0.4)); steam.setXYZ(i, m.steam.from[0] + Math.sin(t * 1.3 + i * 2) * 0.05 * k + k * 0.06, m.teapot.visible ? m.steam.from[1] + k * (0.2 + hot * 0.55) : -50, m.steam.from[2] + Math.cos(t + i) * 0.04 * k); } steam.needsUpdate = mist.needsUpdate = true; m.steam.material.size = 0.08 + hot * 0.1; }
    { const k = clamp(1 - (t - jolt) / 1) * (jolt ? 1 : 0); m.things.cake.rotation.z = Math.sin(t * 30) * 0.05 * k; m.things.fern.rotation.z = Math.sin(t * 24) * 0.06 * k; m.things.umbrella.rotation.x = Math.sin(t * 6) * 0.25 * k; }
    pymWalks(p, now, dt);
    potions(p, now, dt, mine, cam, s);
    if (p.won) finale(p); m.crisp.arm.rotation.z = p.won ? m.crisp.arm.rotation.z : 0;
    // whoever is first in the list nudges the host: potions wear off, Lady Pym comes and goes
    if (s.players?.[0]?.id === me() && performance.now() - lastTick > 600 && !p.won) { const over = Object.values(p.effects).some((e) => now >= e.until), y = p.pym; if (over || (p.done.antidote && (y.state === 'out' || (y.state === 'looking' && now >= y.at + D.PYM.look) || (y.state === 'fetching' && now >= y.at + D.PYM.fetch)))) { lastTick = performance.now(); ctx.request('tick', {}); } }
    if (s.startedAt && !p.won) { const temp = D.tempAt(mins); if (!told.half && temp < 135) { told.half = true; if (temp > 132) { pot(); say(D.SAY.half, 7000); } } if (!told.late && temp < 100) { told.late = true; if (temp > 98) { pot(); say(D.SAY.late, 8000); } } }
    void calm;
  }
  // What a potion does to whoever drank it, and how it looks to everybody else
  function potions(p, now, dt, mine, cam, s) {
    const kind = mine?.kind ?? null, left = mine ? (mine.until - now) / 1000 : 0;
    if (kind === 'feather') {
      const vy = ctx.velocity()[1];
      if (ctx.grounded()) leapt = false;
      else if (!leapt && vy > 4) { leapt = true; ctx.launch(D.LEAP); play('jump', null, { volume: 0.7 }); }
      else if (vy < -D.SINK) ctx.launch(-D.SINK);
    } else leapt = false;
    const thin = kind === 'thin';
    if (thin !== wasThin) {
      wasThin = thin; m.paper.material.opacity = thin ? 0.42 : 1; m.paper.material.depthWrite = !thin; setSolid(m.paperSolid, !thin);
      const { z0, z1 } = D.PAPER; if (!thin && cam.z > z0 - 0.3 && cam.z < z1 + 0.3 && cam.x > D.LAB.x - 0.32 && cam.x < D.STUDY.x0 + 0.32) ctx.teleport([cam.x < 9.15 ? D.LAB.x - 0.4 : D.STUDY.x0 + 0.4, 0.01, clamp(cam.z, z0 + 0.35, z1 - 0.35)]);
    }
    if (mine && left < 10 && warned !== mine.until) { warned = mine.until; say('Ten seconds more, and you\'re yourself again.', 3000); }
    // in there: a wash of its color, and a few sparks
    const q = kind ? D.POTIONS.find((o) => o.id === kind) : null; m.tint.material.opacity = damp(m.tint.material.opacity, q ? (thin ? 0.12 : 0.045) + (left < 5 ? Math.sin(t * 9) * 0.03 : 0) : 0, 5, dt); m.tint.visible = m.tint.material.opacity > 0.004; m.tint.position.copy(cam); if (q) { m.tint.material.color.set(q.color); m.sparks.material.color.set(q.color); }
    for (let i = 0; i < sparks.count; i++) { if (!q) { sparks.setXYZ(i, 0, -50, 0); continue; } const a = i * 2.4 + t * 0.35, r = 0.9 + (i % 7) * 0.32, k = (t * 0.16 + i * 0.213) % 1; sparks.setXYZ(i, cam.x + Math.sin(a) * r, cam.y - 1.3 + k * 2.4, cam.z + Math.cos(a) * r); } sparks.needsUpdate = true;
    let n = 0; for (const pl of s.players ?? []) { const kind2 = pl.id === me() ? null : effectOf(p, pl.id, now), o = ctx.others.get(pl.id), au = m.auras[n]; if (!kind2 || !o || !au) continue; n++; au.visible = true; au.material.color.set(D.POTIONS.find((z) => z.id === kind2).color); au.material.opacity = 0.17 + Math.sin(t * 3 + n) * 0.05; au.position.set(o.mesh.position.x, o.mesh.position.y + (o.eyeY ?? 1.6) - (o.target?.y ?? 0) - 0.62, o.mesh.position.z); } for (; n < m.auras.length; n++) m.auras[n].visible = false;
  }
  // Lady Pym: in through the front door, a good long look, and out again for her spectacles
  function pymWalks(p, now, dt) {
    const y = p.pym, g = m.pym, el = (now - y.at) / 1000, inside = p.done.antidote && (y.state === 'looking' || y.state === 'done' || (y.state === 'fetching' && el < 2.8));
    m.doorK = damp(m.doorK, (y.state === 'looking' && el < 1.5) || (y.state === 'fetching' && el > 1 && el < 2.8) ? 1 : 0, 5, dt); m.door.rotation.y = -m.doorK * 1.65; g.visible = inside; if (!inside) return;
    const end = [0, 0, 8.75], start = [0, 0, 10.7]; let pos = end, face = Math.PI, nod = 0, step = 0;
    if (y.state === 'looking') { const k = ease(clamp((el - 0.4) / 1.3)); pos = end.map((v, i) => start[i] + (v - start[i]) * k); step = k > 0 && k < 1 ? 1 : 0; const u = clamp((el - 1.9) / 4.2); face = Math.PI + Math.sin(u * Math.PI * 2) * 1.05; nod = el > 1.8 ? 1 : 0; }
    if (y.state === 'fetching') { const k = ease(clamp((el - 1.1) / 1.4)); pos = end.map((v, i) => v + (start[i] - v) * k); face = Math.PI - ease(clamp((el - 0.6) / 0.6)) * Math.PI; step = k > 0 && k < 1 ? 1 : 0; }
    if (y.state === 'done') { const e2 = wonAt === null ? 99 : (performance.now() - wonAt) / 1000; face = Math.PI; nod = e2 < 4 ? 1 : 0; }
    g.position.set(pos[0], Math.abs(Math.sin(t * 9)) * 0.03 * step, pos[2]); g.rotation.y = face; g.body.rotation.x = 0.1 * nod; g.arm.rotation.x = damp(g.arm.rotation.x, nod ? -1.15 : 0, 7, dt); g.arm.position.y = damp(g.arm.position.y, nod ? 1.2 : 1.12, 7, dt); m.pymFace = face;
  }

  // ---------- Have some tea ----------
  const beats = new Set();
  function finale(p) {
    if (wonAt === null) return;
    const el = (performance.now() - wonAt) / 1000, at = (k, sec, fn) => { if (el >= sec && !beats.has(k)) { beats.add(k); if (el < 45) fn(); } }, c = m.crisp;
    if (c.solidOff === undefined) { c.solidOff = true; m.crispSolids.forEach((o) => setSolid(o, false)); }
    at('proper', 0.1, () => { play('pym', m.pym, { volume: 0.9 }); say(D.SAY.proper, 6500); }); at('whirr', 2.2, () => { play('whirr', c, { volume: 0.9 }); c.jug.visible = true; m.cards.forEach((o) => { o.visible = false; }); });
    // Crisp rolls up to the table, and pours
    const road = [[D.CRISP[0], D.CRISP[2]], [-0.1, 2.5], [-0.1, 4.28]], k = clamp((el - 2.4) / 3) * 2, i = Math.min(1, Math.floor(k)), f = ease(k - i), [ax, az] = road[i], [bx, bz] = road[i + 1]; c.position.x = mix(ax, bx, f); c.position.z = mix(az, bz, f); c.rotation.y = k <= 0 ? 0.35 : i === 0 ? mix(0.35, Math.atan2(bx - ax, bz - az), clamp((k - i) * 3)) : mix(Math.atan2(road[1][0] - ax * 0 - road[0][0], road[1][1] - road[0][1]), 0, clamp((k - i) * 3)); c.body.rotation.x = Math.sin(clamp((el - 5.4) / 1.6) * Math.PI) * 0.35;
    at('pour', 5.6, () => play('pour', m.teapot, { volume: 1 })); at('pop', 6.6, () => { play('pop', m.teapot, { volume: 1 }); m.teapot.visible = false; m.doctor.visible = true; say(D.SAY.won, 8500); }); at('tune', 7.4, () => play('finale', null, { volume: 0.8 })); at('end', 14, () => { play('pot', m.doctor, { volume: 0.6, rate: 0.8 }); say(D.SAY.end, 8000); });
    for (let n = 0; n < puff.count; n++) { const e2 = el - 6.55 - (n % 5) * 0.03; if (e2 < 0 || e2 > 1.7) { puff.setXYZ(n, 0, -50, 0); continue; } const a = n * 2.4, r = 0.2 + (1 - Math.exp(-e2 * 3)) * (0.5 + (n % 4) * 0.22); puff.setXYZ(n, Math.sin(a) * r, 1.15 + ((n % 9) / 9 - 0.4) * 0.9 + e2 * 0.35, D.TABLE[1] + Math.cos(a) * r); } puff.needsUpdate = true; m.puff.material.opacity = 0.85 * clamp((8.2 - el) / 1.3);
    if (m.doctor.visible) { const e2 = Math.max(0, el - 6.6), b = Math.exp(-e2 * 3) * Math.cos(e2 * 13); m.doctor.scale.set(1 + b * 0.2, 1 - b * 0.35, 1 + b * 0.2); m.doctor.rotation.y = Math.sin(t * 0.5) * 0.35; m.teapot.visible = false; }
    void p;
  }

  // ---------- What the crosshair says ----------
  const left = (until) => Math.max(0, Math.ceil(((until ?? 0) - hostNow()) / 1000)), wait = (k) => (left(P().jam[k]) ? ` · wait ${left(P().jam[k])} s` : '');
  const carrying = (q, p = P()) => (q.flask ? `${q.flask.old ? 'old stock, now ' : 'a flask of '}${Es(q.flask.now).name}` : q.bottle !== undefined ? `"${D.LABELS[p.game.shelf[q.bottle].label]}"` : `a cup of ${D.POTIONS[q.cup].name}`);
  function prompt(obj) {
    const p = P();
    if (!p) return '';
    const u = obj.userData, got = hand(p), now = hostNow(), kind = am(p), g = p.game;
    if (kind === 'thin' && !['note', 'pouf', 'paper', 'front', 'scope', 'photo'].includes(u.id)) return 'Your hand goes right through it · Q pull yourself together';
    switch (u.id) {
      case 'note': return kind === 'candor' ? (D.TRUTHS.includes(u.note) ? (p.found[u.note] ? 'Hidden ink (it\'s in the notebook)' : 'E · Write down the hidden ink') : 'E · Read what\'s underneath') : `E · ${D.NOTES[u.note].title}`;
      case 'crisp': return p.done.cards ? 'E · Crisp' : `E · Crisp's tray: four calling cards${wait('cards')}`;
      case 'doctor': return p.won ? '' : 'E · Ask the Doctor for a hint (H)'; case 'cat': return 'E · Marmalade'; case 'photo': return 'E · Two girls and a book, 1851'; case 'front': return p.done.antidote ? 'The front door. She\'s right outside.' : 'The front door. Foxglove Square, and a great deal of fog.';
      case 'cup': return kind === 'candor' ? (p.found.dregs ? `Her cup: ${Es(g.drank.end).name} (it's in the notebook)` : 'E · Write down what was in her cup') : 'The cup she drank from. There\'s a stain, but you can\'t tell of what.';
      case 'pouf': return `E · Sit down${stageOf(p) === 'company' ? '' : ' for a moment'}`;
      case 'books': return !p.done.cards ? 'Bookcases. Every single book is glued in.' : `E · Slide the bookcases ${p.seam ? 'shut' : 'open'}`;
      case 'thing': { const th = D.THINGS[u.i]; return `${th.is[p.things[u.i]]} · E change it`; }
      case 'jar': return got && !got.flask ? `${Es(u.x).name} · your hands are full (Q)` : got ? `E · Empty your flask, and fill it with ${Es(u.x).a}` : `E · Fill a flask with ${Es(u.x).a}`;
      case 'engine': {
        const e = u.e, q = p.engines[e], n = D.ENGINES[e], back = side() === 1; if (p.walls[e] !== side()) return '';
        if (kind === 'candor' && !p.found[`rim${e}`] && !got) return `E · Write down the ring in the ${n}`;
        if (q) return cooked(p, e, now) ? (got ? `The ${n} is done · your hands are full (Q)` : `E · Take the flask out of the ${n}`) : `The ${n} is at work: ${Math.max(1, Math.ceil((q.at + D.COOK_MS - now) / 1000))}`;
        return got && got.cup === undefined ? `E · Put ${carrying(got)} into the ${n}${back ? ', running BACKWARD' : ''}${wait('flat')}` : `The ${n}${back ? ' (from this side it runs BACKWARD)' : ''}. It wants a flask.`;
      }
      case 'urn': { const i = u.i, k = D.POTIONS[i].id, n = D.POTIONS[i].name; if (p.done[k]) return k === 'antidote' ? 'The antidote. Ready!' : got ? `${n} · your hands are full (Q)` : `E · Take a cup of ${n}`; return got?.flask ? `E · Pour your brew into the urn for ${n}${wait(k)}` : `The urn for ${n}. Empty.`; }
      case 'bottle': return `E · Take ${kind === 'candor' ? 'this bottle' : `"${D.LABELS[g.shelf[u.i].label]}"`}`;
      case 'scope': return 'E · Look through the opera glasses'; case 'paper': return kind === 'thin' ? 'Only paper. Walk straight at it.' : 'A stretch of the parlor\'s wallpaper, in a laboratory. It gives a little when you push.';
      case 'lever': return `E · Pull lever ${u.i + 1}`; case 'latch': return `E · ${p.sash ? 'Shut' : 'Open'} the study door`;
    }
    return '';
  }

  // ---------- Pressing E ----------
  async function act(action, payload) { const res = await ctx.request(action, payload); react(action, payload ?? {}, res, null); return res; }
  function sit(i) { const [x, , z] = D.poufAt(i), who = [...ctx.others.values()].some((o) => Math.hypot(o.mesh.position.x - x, o.mesh.position.z - z) < 0.5); if (who) return say('That one\'s taken.', 2500); ctx.teleport([x, D.POUF.h + 0.01, z]); play('page', null, { volume: 0.3 }); }
  function interact(obj) {
    const p = P();
    if (!p) return;
    const u = obj.userData, got = hand(p), kind = am(p), any = (a, n) => say(a[(n ?? Math.floor(t)) % a.length], 5000), pat = (who, list, sound, where) => { play(sound, where, { volume: 0.8 }); act('pat', { who }); if (kind === 'candor' && D.FOND[who]) say(D.FOND[who], 6000); else any(list, p.pats[who] ?? 0); };
    switch (u.id) {
      case 'note': if (kind === 'candor') { if (D.TRUTHS.includes(u.note)) return act('find', { what: u.note }); play('page', null, { volume: 0.4 }); return openTruth(u.note); } act('read', { note: u.note }); play('page', null, { volume: 0.4 }); return openNote(u.note);
      case 'crisp': if (!p.done.cards) return openTray(); m.crisp.bow = t; return pat('crisp', CRISP, 'whirr', m.crisp);
      case 'doctor': return p.won ? null : openHints(); case 'cat': return pat('cat', CAT, 'meow', m.cat);
      case 'photo': return say('Two girls sharing one book. On the back: "P. Thistlewood and H. Pym, 1851. We\'re going to know EVERYTHING."', 7500);
      case 'front': return say(p.done.antidote ? 'Not yet. Sit down, everybody, and let her come in by herself.' : 'It\'s foggy, it\'s dark, and there\'s a teapot depending on you.', 4000);
      case 'cup': return kind === 'candor' ? act('find', { what: 'dregs' }) : say('A brown ring, and a smell of thunder. If only one could see what it REALLY was.', 4500);
      case 'pouf': return sit(u.i); case 'books': return p.done.cards ? act('seam') : say('You pull at one. The whole bookcase sighs, and stays where it is.', 4000);
      case 'thing': if (u.i === 0 && kind === 'candor') say(D.FOND.aunt, 5000); return act('thing', { i: u.i });
      case 'jar': return act('fill', { x: u.x });
      case 'engine': { const e = u.e, q = p.engines[e]; if (kind === 'candor' && !p.found[`rim${e}`] && !got && p.walls[e] === side()) return act('find', { what: `rim${e}` }); if (q) return cooked(p, e, hostNow()) ? act('take', { e }) : say(`The ${D.ENGINES[e]} isn't done yet. It rings when it is.`, 2500); return act('load', { e }); }
      case 'urn': return act('urn', { i: u.i }); case 'bottle': return act('bottle', { i: u.i });
      case 'scope': return openScope(); case 'lever': return act('lever', { i: u.i }); case 'latch': return act('latch');
      case 'paper': return say(kind === 'thin' ? 'Don\'t push. Just walk.' : 'Paper, glued over nothing at all. There\'s a room behind it, and no door.', 4500);
    }
  }

  // What everybody sees and hears when someone does something. by: who did it (null: I did)
  function react(action, payload, r, by) {
    if (!r) return;
    const mine = by === null;
    if (!r.ok) {
      const spill = { 'cards-wrong': m.crisp, 'brew-wrong': m.urns[payload.i ?? 0], 'antidote-wrong': m.urns[3], flat: payload.e !== undefined ? m.drums[payload.e].g : null }[r.reason];
      if (spill) { play('no', spill, { volume: 0.8 }); if (r.reason === 'antidote-wrong' || r.reason === 'cards-wrong' || mine) say(r.reason === 'brew-wrong' && r.end ? 'The urn sniffs. The right essence, but it doesn\'t like the ROAD it took. Down the sink.' : REASONS[r.reason], 6500); return; }
      if (!mine || action === 'tick') return;
      const text = r.reason === 'jammed' ? `Give it a moment: ${r.left} more second${r.left === 1 ? '' : 's'}.` : r.reason === 'cooking' ? `Not yet: ${r.left} more second${r.left === 1 ? '' : 's'}.` : REASONS[r.reason];
      if (text) { play('no', null, { volume: 0.4 }); say(text, 3500); }
      return;
    }
    const who = nameOf(by);
    switch (action) {
      case 'fold': play('card', m.crisp, { volume: 0.5 }); break;
      case 'fill': play('pour', mine ? null : D.jarAt(payload.x), { volume: 0.7 }); break;
      case 'load': play('clink', [D.DRUMS[r.e], 1.2, 0], { volume: 0.7 }); break;
      case 'take': play('clink', mine ? null : [D.DRUMS[r.e], 1.2, 0], { volume: 0.7 }); if (mine) say(`${D.ENGINES[r.e]}${r.back ? ', backward' : ''}: ${Es(r.from).a} became ${Es(r.to).a}.${r.fresh ? ' Into the notebook with that (B).' : ''}`, 4500); break;
      case 'urn': play('pour', mine ? null : D.urnAt(payload.i), { volume: 0.7 }); if (mine && r.cup !== undefined) say(`A cup of ${D.POTIONS[r.cup].name}. ${D.POTIONS[r.cup].does} F drinks it.`, 5500); break;
      case 'drink': play('drink', mine ? null : ctx.others.get(by)?.mesh, { volume: 0.8 }); if (mine) say(NICE[r.kind], 6500); break;
      case 'sober': play('wearoff', mine ? null : ctx.others.get(by)?.mesh, { volume: 0.6 }); if (mine) say('You pull yourself together.', 2500); break;
      case 'find': if (r.fresh) { play('page', null, { volume: 0.5 }); const w = payload.what, text = w === 'dregs' ? `Her cup: she drank ${Es(P().game.drank.end).a}.` : w.startsWith('rim') ? `The ring in the ${D.ENGINES[+w[3]]}: ${Es(P().game.drank.rims[+w[3]]).name}.` : w === 'shelf' ? '' : `Under ${D.NOTES[w].title}: "${D.NOTES[w].truth(P().game).replace('\n', ' ')}"`; if (text) say(`${mine ? '' : `${who} writes: `}${text} (B)`, 7000); } break;
      case 'glasses': if (r.fresh && mine) say('Drawn into the notebook for everybody (B).', 3500); break;
      case 'bottle': play('clink', mine ? null : D.bottleAt(payload.i), { volume: 0.7 }); break;
      case 'put-away': if (mine) play('click', null, { volume: 0.4 }); break;
      case 'lever': m.levers[payload.i].k = 1; play('lever', D.leverAt(payload.i), { volume: 0.9 }); break;
      case 'latch': play('lever', D.LATCH, { volume: 0.6 }); break;
      case 'read': if (r.fresh && mine) say('Copied into the notebook (B) for everybody.', 3000); break;
      case 'pat': if (!mine && r.who === 'crisp') { m.crisp.bow = t; play('whirr', m.crisp, { volume: 0.5 }); } else if (!mine && r.who === 'cat') play('meow', m.cat, { volume: 0.5 }); break;
    }
  }

  // ---------- Panels ----------
  const answer = (out) => (r) => { if (r && !r.ok) out.textContent = r.reason === 'jammed' ? `Give him a moment: ${r.left} s.` : REASONS[r.reason] ?? ''; };
  const honest = (text) => h('div', { class: 'paper tt-honest', textContent: text }), BLANK = 'You\'re full of Candor, and this is all writing: only what people SAY. The pages are blank until it wears off (Q pulls you together sooner).';
  const openNote = (k) => ui.open(D.NOTES[k].title, (b, p) => b.append(paper(D.NOTES[k].text(p.game))), { wide: true });
  const openTruth = (k) => ui.open('Underneath', (b, p) => b.append(honest(D.NOTES[k].truth(p.game)), small('Hidden ink. The print is nowhere to be seen.')));
  function openTray() {
    let out = null;
    ui.open('Four calling cards', (b, p) => {
      const old = out?.textContent; out = small(old || 'Click a corner to turn it down, and again to turn it up. Then hand the tray back to Crisp.'); if (am(p) === 'candor') return void b.append(small('Four white cards with nothing on them. You\'re full of Candor (Q), and a calling card is nothing but print.'));
      b.append(h('div', { class: 'tt-cards' }, ...p.game.cards.map((c, i) => h('div', { class: 'tt-card' }, canvas(560, 330, (g, w, ht) => X.drawCard(g, w, ht, { name: D.CALLERS[c.who], day: D.DAYS[i], corner: p.tray[i], on: p.tray[i] !== null }), 26), ...D.CORNERS.map((n, k) => btn('', () => act('fold', { card: i, corner: k }).then(answer(out)), `tt-corner c${k}`, { title: n, ariaLabel: `${D.CALLERS[c.who]}: ${n}` }))))), h('div', { class: 'tt-row' }, btn('Hand it to Crisp', () => act('tray').then((r) => { if (r?.ok) ctx.closePanel(); else answer(out)(r); }), p.tray.includes(null) ? '' : 'primary', { disabled: p.tray.includes(null) })), out);
    }, { wide: true, watch: (p) => [p.tray, am(p)], shut: (p) => p.done.cards });
  }
  function openScope() {
    if (am() === 'thin') return say('You can\'t turn the little wheel, and it\'s all a blur.', 3500);
    play('click', null, { volume: 0.4 }); act('glasses');
    ui.open('The high shelf', (b, p) => { const see = am(p) === 'candor' ? 'truth' : 'labels'; b.append(canvas(1200, 640, (c, w, ht) => X.drawShelf(c, w, ht, { shelf: p.game.shelf, see, out: p.game.shelf.map((_, i) => i).filter((i) => bottleOut(p, i)) }), 56), small(see === 'truth' ? 'Candor: what\'s really in them. Which of each pair has gone flat doesn\'t show; there\'s a ledger for that, and it only knows the labels.' : 'Twelve labels, and every one of them is a lie. The ledger knows which bottles have gone flat.')); }, { wide: true, watch: (p) => [am(p), p.game.shelf.map((_, i) => bottleOut(p, i))] });
  }
  const foundText = (p) => { const f = p.found, d = p.game.drank, out = []; for (const k of ['feather', 'thin']) if (f[k]) out.push(`UNDER ${D.NOTES[k].title.toUpperCase()}\n${D.NOTES[k].truth(p.game)}`); const rims = [0, 1, 2, 3].filter((e) => f[`rim${e}`]); if (rims.length) out.push(`THE RING LEFT IN EACH ENGINE\n(the last thing it made that night)\n${rims.map((e) => `· ${D.ENGINES[e]}: ${Es(d.rims[e]).name}`).join('\n')}`); if (f.dregs) out.push(`HER CUP\nWhat the Doctor drank had ended as ${Es(d.end).a}.`); return out.join('\n\n') || 'Nothing yet. Somebody has to take a cup of Candor, and look at things. What they write down is copied here.'; };
  function openBook() {
    play('page', null, { volume: 0.4 });
    let body = null;
    const pages = () => { const p = P(), read = Object.keys(p.read), rims = [0, 1, 2, 3].every((e) => p.found[`rim${e}`]) ? p.game.drank.rims : null; return [
      { title: 'The Works', el: () => h('div', {}, canvas(1240, 700, (c, w, ht) => X.drawTable(c, w, ht, { known: p.known, rims }), 56), small('Each row is an engine: what you put in is on top, what comes out is underneath. Backward, you read it from the bottom up.')) },
      { title: 'Hidden ink', el: () => honest(foundText(p)) },
      { title: 'The high shelf', el: () => (p.labels || p.found.shelf ? h('div', {}, ...[p.labels ? 'labels' : null, p.found.shelf ? 'truth' : null].filter(Boolean).map((see) => canvas(1200, 640, (c, w, ht) => X.drawShelf(c, w, ht, { shelf: p.game.shelf, see }), p.labels && p.found.shelf ? 40 : 56))) : paper('Nobody has had a proper look at it. The opera glasses in the laboratory are aimed at it.')) },
      { title: 'What we\'ve read', el: () => paper(read.length ? read.map((k) => `${D.NOTES[k].title.toUpperCase()} (${D.NOTES[k].where})\n${D.NOTES[k].text(p.game)}`).join('\n\n· · ·\n\n') : 'Nothing yet. Whatever any of you reads out there is copied here for everybody.') }]; };
    const redo = () => { if (am() === 'candor') return void body.replaceChildren(small(BLANK)); const all = pages(); bookPage = (bookPage + all.length) % all.length; body.replaceChildren(h('div', { class: 'tt-tabs' }, ...all.map((q, i) => btn(q.title, () => { bookPage = i; redo(); }, i === bookPage ? 'on' : ''))), all[bookPage].el()); };
    ui.open('The notebook', (b) => { body = h('div'); b.append(body); redo(); }, { wide: true, watch: (p) => [p.read, p.known, p.found, p.labels, am(p)], onKey: (e) => { if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') { bookPage += e.code === 'ArrowRight' ? 1 : -1; redo(); return true; } return false; } });
  }
  function openHints() {
    let text = 'The Doctor has a great deal to say, and nothing to do but say it. Ask her once for a nudge, twice for a shove, and three times for the answer.'; pot();
    const said = ctx.draft('hints', { text: '' }, () => { text = said.v.text; const el = document.querySelector('#panel-body .screen-text'); if (el) el.textContent = text; });
    if (said.v.text) text = said.v.text;
    ui.open('Dr. Thistlewood', (b, p) => {
      const ids = availableHints(p), out = h('div', { class: 'screen-text', textContent: text }), name = (id) => D.HINTS.find((x) => x.id === id).name, show = (id, n) => { text = `${name(id)} · ${n}/3\n"${D.hintText(P(), id, n)}"`; const el = document.querySelector('#panel-body .screen-text') ?? out; el.textContent = text; };
      b.append(out, h('div', { class: 'list' }, ...ids.map((id) => { const used = p.hints[id] ?? 0; return h('button', { type: 'button', on: { click: () => { if (used >= 3) return show(id, 3); act('hint', { puzzle: id }).then((r) => { if (r?.ok) { pot(0.4); said.set({ text: `${name(id)} · ${r.level}/3\n"${D.hintText(P(), id, r.level)}"` }); } else react('hint', {}, r, null); }); } } }, name(id), h('small', { textContent: used ? `${used} of 3 asked${used < 3 ? ' · press for the next' : ''}` : 'Not asked yet' })); })));
      if (ids.some((id) => p.hints[id])) b.append(h('div', { class: 'tt-tabs', style: 'margin-top:10px' }, ...ids.flatMap((id) => Array.from({ length: p.hints[id] ?? 0 }, (_, i) => btn(`${name(id)} ${i + 1}`, () => show(id, i + 1))))));
    }, { wide: true, watch: (p) => [p.hints, availableHints(p)] });
  }

  // In the lobby the secret's out: the bookcases stand open, and one engine has turned around
  { const p = createPuzzle(); p.seam = true; p.walls = [0, 1, 0, 0]; p.things = [0, 0, 0, 1, 0, 0, 0, 0]; last = null; draw(p, true); m.books.forEach((b) => { b.position.x = b.side * 1.995; }); m.drums[1].g.rotation.y = Math.PI; }

  // ---------- HUD ----------
  const clock = (ms) => { const n = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };
  function status(s) {
    const p = s.puzzle;
    if (!s.startedAt) return `Waiting for company: ${s.players?.length ?? 1} of at least 2`;
    if (p.won) return 'Dr. Thistlewood is herself again';
    const st = stageOf(p), ok = (k) => (p.done[k] ? '✓' : '–'), y = p.pym, n = s.players?.length ?? 1;
    const line = st === 'parlor' ? 'Hand Crisp the right four cards' : st === 'works' ? `Candor ${ok('candor')}  Featherlight ${ok('feather')}  Thin Air ${ok('thin')}` : st === 'undo' ? `Brew the antidote · engines facing the parlor: ${p.walls.filter(Boolean).length} of 4` : y.state === 'looking' ? 'SHE\'S LOOKING. Sit still.' : y.state === 'fetching' ? `She's gone for her spectacles: ${clock(y.at + D.PYM.fetch - hostNow())}` : `A parlor. JUST a parlor. Then everybody sits: ${s.players.filter((q) => q.position && D.sitting(q.position) >= 0).length} of ${n}`;
    return `The Doctor: ${Math.round(D.tempAt(minutes()))} °F · ${line}`;
  }
  function placeName() { const { x, y, z } = eye(); if (inStudy([x, y, z])) return 'The study'; if (z > 0) return 'The parlor'; if (y > D.GALLERY.y + 1) return 'The gallery'; return 'The laboratory'; }

  return {
    root,
    background: SKY,
    fog: new THREE.Fog(SKY, 30, 90),
    bounds,
    interactables,
    named: { crisp: m.crisp, teapot: m.teapot, pym: m.pym, doctor: m.doctor, marmalade: m.cat },
    lobbyView: { position: [2.5, 1.95, 9.0], lookAt: [-0.9, 1.25, 1.2] },
    intro: INTRO,
    help: 'WASD move · Shift sprint · Space jump · C crouch · E use · F drink your cup · Q put away, or pull yourself together · B notebook · H hints · Enter chat · Esc menu',
    apply, prompt, interact, release() {},
    event(msg) { react(msg.action, msg.payload ?? {}, msg.result, msg.from ?? msg.id ?? msg.by ?? ''); },
    update,
    key(e) {
      const p = P();
      if (!p) return false;
      if (e.code === 'KeyH') { openHints(); return true; }
      if (e.code === 'KeyB') { openBook(); return true; }
      if (e.code === 'KeyF') { if (!e.repeat && !p.won) act('drink'); return true; }
      if (e.code === 'KeyQ') { if (hand(p)) { act('put-away'); return true; } if (am(p)) { act('sober'); return true; } }
      return false;
    },
    hud(s) {
      const p = s.puzzle, got = hand(p), e = p.effects[me()], on = e && hostNow() < e.until ? `<b>${D.POTIONS.find((q) => q.id === e.kind).name} ${clock(e.until - hostNow())}</b> · ${got ? '' : '<kbd>Q</kbd> pull yourself together · '}` : '';
      return { status: status(s), holding: `${on}${got ? `${carrying(got, p)} · ${got.cup !== undefined ? '<kbd>F</kbd> drink · ' : ''}<kbd>Q</kbd> put away · ` : ''}${placeName()} · <kbd>B</kbd> notebook · <kbd>H</kbd> hints` };
    },
    heldBy(s, id) { const q = s.puzzle.hands[id]; return !q ? null : q.flask ? m.flasks[q.flask.now] : q.bottle !== undefined ? m.bottles[q.bottle] : m.cups[q.cup]; },
    playerTag: (pl) => { const p = state?.puzzle, q = p?.hands[pl.id], k = p ? effectOf(p, pl.id, hostNow()) : null; return `${k ? ` · ${D.POTIONS.find((o) => o.id === k).name}` : ''}${q ? ` · ${carrying(q, p)}` : ''}${p && stageOf(p) === 'company' && pl.position && D.sitting(pl.position) >= 0 ? ' · sitting' : ''}`; },
    ending(s) {
      const p = s.puzzle, secs = Math.round((s.escapedAt - s.startedAt) / 1000), temp = Math.round(D.tempAt(secs / 60)), slips = Object.entries(p.slips), k = p.hintCount, names = (s.players ?? []).map((pl) => pl.name).join(', ');
      return {
        title: 'Have Some Tea',
        lines: [
          temp > 150 ? `Dr. Thistlewood is herself again, and still steaming at ${temp} °F. She'd like it known that she was never worried.` : temp > 115 ? `Dr. Thistlewood is herself again, and pleasantly warm at ${temp} °F. She'd like a biscuit.` : `Dr. Thistlewood is herself again, at a lukewarm ${temp} °F. She's sitting IN the fireplace, and won't discuss it.`,
          { text: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, stat: true },
          p.calls > 1 ? `Lady Pym called ${p.calls} times, and in the end she found a parlor.` : 'Lady Pym called once, looked twice, and found a parlor.',
          slips.length ? `Along the way: ${slips.map(([a, c]) => `${a}${c > 1 ? ` (x${c})` : ''}`).join(', ')}.` : 'Not one wrong card, not one brew down the sink. The Doctor is a little put out about it.',
          k ? `The teapot gave ${k} hint${k > 1 ? 's' : ''}. It can't help itself.` : 'Nobody asked the teapot anything. It noticed.',
          `Cups drunk: ${p.cups}. Assistants, February 18, 1886: ${names}`,
        ],
        delay: 17000,
      };
    },
    dispose() { for (const l of Object.values(loops)) l?.stop?.(); root.traverse((o) => { o.geometry?.dispose?.(); }); },
  };
}
