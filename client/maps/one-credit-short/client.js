// One Credit Short, the players' side: draws the school from the room state, walks Leon along his rounds, works out whether his
// flashlight is on you, and turns aiming and E into actions for the host (rules.js). The close-ups are in panels.js.
import * as THREE from 'three';
import { audio } from '../../audio.js';
import { settled, softSolids } from '../../drop.js';
import { h } from '../panel-kit.js';
import { buildWorld } from './world.js';
import { CAKE, CELLS } from './rooms.js';
import { BAY } from './outside.js';
import { registerSounds, BAND } from './sounds.js';
import { makePanels, THINGS } from './panels.js';
import { sees, NOTICE_MS } from './leon.js';
import { AXLE, REAR, FRONT, SIDE, carAt, flatSide, bend, LOT } from './car.js';
import * as S from './school.js';
import * as D from './data.js';
import * as X from './textures.js';
import * as W from './words.js';
import { BUS_MS, FAX_MS, TIGHT_MS, createPuzzle, holdOf, nextClass, legLeft, placed, poseOf, seatSpot, stageOf, unseen } from './rules.js';
import { INTRO } from './intro.js';

const { damp, clamp } = THREE.MathUtils, H = Math.PI / 2, LETTER = (i) => String.fromCharCode(65 + i), CLASS = (k) => S.CLASS_NAME[S.CLASSES[k]];
const REASONS = {
  'need-two': 'This takes at least two of you. Wait for somebody.', finished: 'He\'s graduated. Nothing left to do.', bad: 'That doesn\'t do anything.', 'too-far': 'Get a little closer.', 'already-done': 'That\'s already done.', 'not-yet': 'Not yet.', 'in-locker': 'You\'re standing in a locker.', 'no-hint': 'Tess has nothing more to say about that one.', his: 'He has his hand on it already.', taken: 'Somebody has that one.',
  'too-wide': 'You fit in. The antler doesn\'t.', gone: 'Somebody has it.', 'hands-full': 'Your hands are full. Q puts that down.', 'empty-handed': 'You aren\'t carrying anything.', 'no-pass': 'It isn\'t good for the last round.', driving: 'Not while you\'re in the car.', 'not-here': 'That doesn\'t go here.', 'cap-big': 'It would come down over his ears. That size isn\'t his.', 'cap-small': 'It would sit up there like a bottle cap. That size isn\'t his.',
  'dial-wrong': 'It won\'t open. If it doesn\'t open, it\'s not the locker.', 'no-line': 'The line\'s quiet.', 'busy-line': 'Somebody\'s on the line already.', listen: 'Let him finish.', 'hung-up': 'He\'s hung up. That was the wrong thing to say.', 'board-empty': 'All seven periods need a class.', 'no-card': 'That needs the time card.', 'just-did': 'You\'ve punched that one already.', 'by-halls': 'It says six minutes. By the halls it always will. The card has gone blank: there must be a shorter way.', ran: 'It says you ran. Nobody runs in Mr. Lyman\'s halls. The card has gone blank.', 'card-empty': 'The school board will want to see all seven punches on it.',
  'form-empty': 'Every line has to be filled in.', short: 'One credit short. The school board has to agree first.', 'form-record': 'NOT FOUND. The class or the credit doesn\'t agree with his record.', 'form-name': 'That isn\'t his name. It should be exactly what his mother called him.', 'no-flavor': 'It needs a spoonful of something first.', 'cake-first': 'First the cake itself: the largest at the bottom, and frosting up.', full: 'The wall stops listening after eight. Wipe it.', 'wall-empty': 'Touch some tiles first.', 'not-his': 'The wall has that one too, but it isn\'t his favorite.', 'no-such': 'The wall has never heard of that.', 'stands-empty': 'Every stand needs a sheet.', 'wrong-tune': 'All together! But that isn\'t the tune he whistles.', 'out-of-tune': 'The same tune, four different ways. Not everybody starts on the same note.', 'four-tunes': 'Ouch. They aren\'t even playing the same tune.', 'no-stencil': 'Take a stencil from the pegboard first.', 'not-yours': 'That one\'s not in front of you.', 'let-go': 'Not now! Let go!', tick: '', safe: '', quiet: '', 'unknown-player': '', 'unknown-action': '',
};
const JOBNAME = { keys: 'The lock is stuck for a moment', plan: 'Rub it out and think again', diploma: 'The computer is sulking', spell: 'The wall is thinking', band: 'Everybody has to breathe first' };
const why = (r) => (r.reason === 'jammed' ? `${JOBNAME[r.job] ?? 'He won\'t pick up for that one again so soon'} · ${r.left} s` : r.reason === 'tight' ? `He shut that one tight. ${r.left} s.` : r.reason === 'not-offered' ? `${CLASS(r.c)} wasn't taught in period ${r.period}.` : r.reason === 'too-slow' ? `${CLASS(r.a)} to ${CLASS(r.b)}: ${r.minutes} minutes, and there are four. Isn't there a shorter way?` : r.reason === 'not-next' ? `The card says ${CLASS(r.want)} next.` : REASONS[r.reason] ?? '');
const PICTURE_AT = { 0: 0, 1: 2, 2: 3, 3: 4, 4: 5, 5: 6, 6: 8, 15: 0, 14: 1, 13: 2, 12: 3, 11: 4, 10: 5, 9: 6, 8: 7, 7: 8 }; // which picture is in which loose locker on the last round
const TILE_AT = Object.fromEntries(D.ELEMENTS.map((_, e) => [D.cellOf(e + 1).join(), e]));

export function createMap(ctx) {
  registerSounds(audio);
  const { root, interactables, m, bounds, SKY, K } = buildWorld();

  // ---------- State ----------
  let state = null, last = null, t = 0, heard = 0, fresh = true, watch = 0, sentTick = 0, sentRun = 0, sprint = 0, caughtUntil = 0, asking = false, carWas = null, wasSeat = null, pedal = 0, holding = null, letGo = false, tuneFor = 0, noteWas = -1, stepAt = 0, keysAt = 0, ringAt = 0, purrAt = 0, whyWas = '', saidWas = '', wrongWord = 0, inLot = false, dusk = 0, bubbleUntil = 0, sayUntil = 0;
  const shown = {}, loops = {}, told = {}, soft = [], glides = new Map(), cones = new Map(), beats = new Set(), P = () => state?.puzzle, me = () => ctx.selfId(), hostNow = () => ctx.hostNow?.() ?? Date.now(), eye = () => ctx.camera.position, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const at3 = (w) => (Array.isArray(w) ? w : w.getWorldPosition(V()).toArray()), play = (id, where, opts = {}) => audio.play(`oc-${id}`, { position: where ? at3(where) : undefined, ...opts });
  const once = (key, value, fn) => { const k = JSON.stringify(value) ?? ''; if (shown[key] !== k) { shown[key] = k; fn(); } }, paint = (o, data) => o.userData.tex.userData.redraw(data), solidChanged = () => ctx.emit?.('colliders-changed');
  const setSolid = (o, on) => { if (o.userData.collider === on) return; if (on && state) { o.visible = true; softSolids([o], solidChanged); if (!o.userData.collider && !soft.includes(o)) soft.push(o); } else { const i = soft.indexOf(o); if (i >= 0) soft.splice(i, 1); o.userData.collider = on; o.visible = on; } solidChanged(); };
  const glide = (key, to, set, rate = 8) => { let g = glides.get(key); if (!g) { g = { k: to }; glides.set(key, g); set(to); } g.to = to; g.set = set; g.rate = rate; if (fresh && g.k !== to) { g.k = to; set(to); } return g.k; };
  const nameOf = (id) => (id === me() ? 'You' : state?.players?.find((q) => q.id === id)?.name ?? 'Somebody'), others = () => [...ctx.others.values()], seatOf = (p) => ['wheel', 'pedals'].find((k) => p.seats[k] === me());
  const say = (text, ms = 5000) => { if (text) ctx.toast(text, ms); };
  // Bigger news waits its turn
  let batch = 0; const hush = () => { batch++; sayUntil = 0; }; // whatever was still waiting to be said is old news now
  const tell = (text, ms = 6500, sound = null, where = null) => { const now = performance.now(), at = Math.max(now, sayUntil), mine = batch; sayUntil = at + ms - 1100; setTimeout(() => { if (!P() || mine !== batch) return; if (sound) play(sound, where, { volume: 0.8 }); say(text, ms); }, at - now); };
  const spot = () => { const d = V(); ctx.camera.getWorldDirection(d); return { x: eye().x, z: eye().z, a: Math.atan2(d.x, d.z) }; };
  document.fonts?.ready.then(() => { for (const k of Object.keys(shown)) delete shown[k]; if (P()) draw(P()); }).catch(() => {});

  const meter = h('div', { id: 'oc-eye', hidden: true }, h('b', { textContent: 'He sees you' }), h('span', {}, h('i'))); document.body.append(meter);
  const out = K.hit([-0.3, -0.3, -0.3], [0.3, 0.3, 0.3], 'out'); out.visible = false;
  const crowdSolids = [[-13.42, -9.98], [-8.02, -4.58]].flatMap(([a, b]) => [[-2.47, -1.08], [2.12, 7.12]].map(([c, d]) => K.solid([a, 0, c], [b, 2.6, d], undefined, false))); for (const o of crowdSolids) o.userData.collider = o.visible = false;
  const ghostTex = K.tex(192, 217, X.space); m.stamp.material.map = ghostTex; m.stamp.visible = false;

  const { ui, said, ...open } = makePanels({ ctx, P, act, play, why, me, nameOf, hostNow, spot });

  // ---------- Drawing the state ----------
  function apply(next) {
    const p = next.puzzle, q = last; fresh = !q || q.game.seed !== p.game.seed || !state; state = next; last = JSON.parse(JSON.stringify(p));
    if (fresh) { heard = p.news.at(-1)?.n ?? 0; beats.clear(); cones.clear(); LOT.cones.forEach((_, i) => m.cone(i, 0, 0)); watch = 0; }
    draw(p); if (q && !fresh) changes(q, p); fresh = false;
    if (next.startedAt && told.start !== next.startedAt) { told.start = next.startedAt; if (stageOf(p) === 'evening' && Date.now() - next.startedAt < 60000) { tell('Tonight Leon graduates, and he can\'t find out. Tess\'s plan is on the wall of the lobby (and in your notebook, B).', 9500, 'bell'); tell('He\'s out there on his rounds. Don\'t let his flashlight find you in the halls.', 8000); } }
    loops.evening ??= audio.emitter('oc-evening', { volume: 0.5 }); loops.outside ??= audio.emitter('oc-outside', { volume: 0 });
    ui.refresh();
  }

  function draw(p) {
    const g = p.game, d = p.done;
    once('papers', g.seed, () => { for (const o of m.notes) if (o !== m.map && o !== m.photo && o !== m.hearing && o !== m.faxed && o.userData.note !== 'rule') paint(o, { g }); paint(m.photo, { row: g.photo }); });
    once('map', [g.route, d.keys], () => paint(m.map, { route: g.route, keys: d.keys })); once('screen', [d.proof, d.print], () => paint(m.screen, { proof: d.proof, done: d.print })); m.faxed.visible = d.proof; m.batonHit.visible = !d.band; // (the march lies right behind it)
    once('reader', [g.seed, p.film], () => paint(m.reader, { g, at: p.film ?? [0, 0] })); once('board', [p.board, d.plan], () => paint(m.board, { board: p.board, done: d.plan }));
    // the cake
    p.cake.forEach(([s, up], i) => { const o = m.layers[s], from = o.at ?? i, y = (i + 0.5) * CAKE.h; if (o.at !== undefined && !fresh && (o.at !== i || o.up !== up)) { o.flip = 0; o.y0 = o.position.y; o.r0 = o.rotation.x; } else if (o.flip === undefined || fresh) { o.position.set(0, y, 0); o.rotation.x = up ? 0 : Math.PI; o.flip = 1; } o.y1 = y; o.r1 = up ? 0 : Math.PI; o.at = i; o.up = up; void from; });
    m.cake.visible = !d.cake;
    // the wall that speaks element
    once('said', [p.spell, d.spell], () => { if (performance.now() > wrongWord) paint(m.said, { parts: p.spell.map((e) => D.ELEMENTS[e]), done: d.spell }); }); glide('cabinet', d.spell ? 1 : 0, (k) => { m.cabinet.position.y = 1.52 - k * 0.86; m.cabinet.visible = k < 0.99; }, 3); setSolid(m.cakeSolid, ['none', 'home'].includes(p.items.cake.at)); for (const o of interactables) if (o.userData.id === 'cabinet') o.visible = !d.spell;
    // the banner on the art room's wall, and the pegboard
    const up = ['none', 'home'].includes(p.items.banner.at); m.paper.visible = up; m.spaces.forEach((o, i) => { o.visible = up; once(`space${i}`, [p.banner[i], d.paint], () => paint(o, { ...(p.banner[i] ?? {}), ok: d.paint })); });
    const has = D.stencilsFor(g.missing), held = new Set(Object.values(p.sten).map((q) => q.s)); for (const [s, q] of Object.entries(m.pegs)) { const i = has.indexOf(s); q.g.visible = i >= 0 && !held.has(s); if (i >= 0) q.g.position.set(19.93, 2.2 - Math.floor(i / 5) * 0.55, -17.4 + (i % 5) * 0.5); }
    // the band
    p.stands.forEach((s, i) => { once(`stand${i}`, [g.seed, s], () => paint(m.stands[i], { sheet: s === null ? null : g.sheets[s] })); once(`tuner${i}`, [p.tuner[i], d.band], () => { const data = { note: p.tuner[i], name: D.STANDS[i].name, ok: d.band }; paint(m.tuners[i], data); }); });
    // lockers
    p.row.forEach((on, i) => { const o = m.row[i]; glide(`row${i}`, on ? 1 : 0, (k) => { o.hinge.rotation.y = -1.57 * k; }); setSolid(o.leaf, on); }); glide('thirteen', d.row ? 1 : 0, (k) => { m.thirteen.hinge.rotation.y = -1.9 * k; }, 2.5); setSolid(m.thirteen.leaf, d.row); m.thirteen.hit.visible = !d.row;
    m.loose.forEach((o, n) => { const on = p.loose[n] !== undefined; glide(`loose${n}`, on ? 1 : 0, (k) => { o.hinge.rotation.y = -1.57 * k; }, 9); setSolid(o.leaf, on); once(`face${n}`, d.all, () => paint(o.face, { k: d.all ? PICTURE_AT[n] : undefined })); });
    // punch clocks, the key box, telephones
    const punched = new Set(d.walk ? g.order : g.order.slice(0, p.walk.n)); S.CLASSES.forEach((k, i) => { m.punches[k].lamp.material.emissiveIntensity = punched.has(i) ? 1.7 : 0; });
    glide('box', d.keys ? 1 : 0, (k) => { m.keyDoor.rotation.y = -2.1 * k; }, 4); setSolid(m.keyLeaf, Boolean(d.keys)); m.keys.visible = !d.keys; m.padlock.visible = !d.keys;
    const c = p.call, talking = c && !c.end; for (const [k, q] of Object.entries(m.phones)) q.hs.visible = !(talking && (c.from === k || (c.to === k && c.got)));
    items(p); if (m.label) once('label', g.flavor, () => m.label.userData.redraw({ name: D.FLAVORS[g.flavor] })); once('card', [g.order, d.plan, d.walk, p.walk.n], () => paint(m.card, { order: d.plan ? g.order : null, n: d.walk ? 7 : p.walk.n })); once('size', p.items.capgown.size, () => paint(m.sizeTag, { size: p.items.capgown.size ?? 0 }));
    // the Quad
    for (const o of m.sheets) o.visible = p.items.folder.at === 'set'; m.rolled.visible = p.items.banner.at === 'set' && !p.won; m.drop.visible = p.won; once('strip', p.banner, () => paint(m.strip, { cells: p.banner }));
    m.cords.forEach((o, i) => glide(`cord${i}`, p.cords[`cord${i}`] ? 1 : 0, (k) => { o.position.y = -0.13 * k; }, 12)); m.crowd.show(d.crowd); m.shoes.visible = d.crowd; if (d.crowd && !p.won) m.crowd.place(0, 0); for (const o of crowdSolids) setSolid(o, d.crowd);
  }

  // Where everything that can be carried is
  const LIFT = (k) => (k === 'antler' ? 0.1 : k === 'card' ? 0.012 : 0);
  function items(p) {
    let bin = 0;
    for (const [k, g] of Object.entries(m.items)) {
      const it = p.items[k], put = (x, y, z, ry = 0, rx = 0, use = true) => { g.visible = true; g.position.set(x, y, z); g.rotation.set(rx, ry, 0, 'YXZ'); g.hit.visible = use; };
      g.visible = false;
      if (it.at === 'home') { if (k === 'antler') { put(-4.655, 1.7, 15.6, -H); g.hit.visible = !p.done.all; } else if (k === 'card') put(-28.925, 0.948, 0.62, H, -0.224); /* (it stands on the ledge and leans on the board) */ else if (k === 'flavor') put(0.82, 1.1, -18.2, -H); else if (k === 'cake') put(CAKE.x, CAKE.y, CAKE.z); else if (k === 'diploma') put(-6.65, 0.94, 18.29, 0.12); else if (k === 'folder') put(-17, 1.17, 15.56, Math.PI, 0.5); }
      else if (it.at === 'lost') { put(-4.02 + (bin % 2) * 0.05, 0.34 + bin * 0.1, 15.2, H + (bin % 2) * 0.3); bin++; }
      else if (it.at === 'set') { const y = S.STAGE.y; if (k === 'diploma') put(-11.4, y + 1.075, -5.6, 0, 0.16, false); else if (k === 'cake') put(-6.6, y + 0.75, -5.6, 0, 0, false); else if (k === 'capgown') { put(-9, y + 0.49, -6.0, 0, 0, false); g.visible = !beats.has('gown'); } }
      else if (Array.isArray(it.at)) put(it.at[0], it.at[1] + LIFT(k), it.at[2], it.at[0] * 7 + it.at[2], k === 'antler' || k === 'card' ? -H : 0);
    }
    const cap = p.items.capgown; m.caps.forEach((o, i) => { o.visible = cap.at === 'none' || cap.at === 'home' || cap.size !== i; });
  }

  // ---------- What just happened, for everybody ----------
  function changes(q, p) {
    const now = (k) => p.done[k] && !q.done[k], th = (k) => THINGS[k] ?? k;
    if (['record', 'keys', 'plan', 'walk', 'row', 'layers', 'cake', 'spell', 'band', 'paint', 'print', 'car'].some(now)) play('good', null, { volume: 0.6 });
    if (now('record')) tell('Leon\'s record: one credit short, and the combination of his locker. It\'s in the notebook (B).');
    if (now('keys')) { play('unlock', m.keybox); tell('Leon\'s spare keys! Every room is open now, both courtyards too, and the parking lot.', 7000); }
    if (now('plan')) { play('magnet', m.board); tell('It can be done. His old time card is on the ledge under the board. Somebody has to walk it, to prove it.', 8500); }
    if (now('walk')) tell('Seven punches, seven classes, four minutes each. Now fax that card to the school board, from the office!', 8000);
    if (now('row')) { play('weld', m.thirteen.g, { volume: 1 }); tell('Number 13 swings open. Six caps and gowns. Which size is his?', 7500); }
    if (now('layers')) tell('It\'s a cake again. All it needs now is a spoonful of his favorite.', 6500);
    if (now('cake')) { play('pour', m.cake); tell('Leon\'s cake is ready. It has to get to the Quad in one piece.', 6500); }
    if (now('spell')) { play('slide', m.cabinet); tell('The wall says thank you. The cabinet next to it slides open.', 6500); }
    if (now('band')) tell('All four together, and it\'s his tune! The march is on the conductor\'s stand.', 7500);
    if (now('paint')) { play('bell'); tell('TAKE A SEAT LEON. Nobody will ever know about the numbers. Take it down and hang it in the Quad.', 8000); }
    if (now('print')) { play('print', m.screen); tell('It\'s printing. There\'s a diploma with his whole name on it in the tray.', 7000); }
    for (const k of ['record', 'table', 'memo', 'rule', 'tune']) if (p.read[k] && !q.read[k] && k !== 'record') { if (k === 'tune') tell('That\'s the tune he whistles! Everybody has it written down now (B).', 6000); else if (k === 'table') tell('When each class was taught, spring 1971. It\'s in the notebook (B).', 5500); else if (k === 'memo') tell('Mr. Lyman\'s memo is in the notebook (B).', 5000); }
    for (const n of Object.keys(p.loose)) if (q.loose[n] === undefined) play('pop', m.loose[n].g, { volume: 1 }); for (const n of Object.keys(q.loose)) if (p.loose[n] === undefined) play('bang', m.loose[n].g, { volume: 0.9 });
    p.row.forEach((on, i) => { if (on !== q.row[i]) play(on ? 'swing' : 'bang', m.row[i].g, { volume: 0.5, delay: i * 0.02 }); });
    if (p.flips > q.flips) play('flip', m.cake); if (p.hid && Object.keys(p.hid).length !== Object.keys(q.hid).length) for (let i = 0; i < 6; i++) { const a = Object.values(p.hid).includes(i), b = Object.values(q.hid).includes(i); if (a !== b) { play('hide', m.hides[i].g, { volume: 0.7 }); m.hides[i].k = 1; } }
    if (p.call?.got && !q.call?.got) { play('hook', m.phones[p.call.to].g); } if (p.call?.end && !q.call?.end) play('hook', m.phones[p.call.to].g); if (p.fax && !q.fax) play('fax', [-9.4, 1, 15.2], { volume: 0.9 });
    if (p.walk.n > q.walk.n && !p.done.walk) { const k = nextClass(p); tell(`Punch ${p.walk.n} of 7. Next: ${CLASS(k)}. Walk, don't run.`, 4500); }
    for (const x of p.news) {
      if (x.n <= heard) continue; const by = x.by === me(), who = nameOf(x.by), L = m.leon;
      switch (x.k) {
        case 'shut': { const pic = PICTURE_AT[x.i], text = p.done.all ? W.LAST_SHUTS[pic] : W.SHUTS[x.line]; bubble(text, p.done.all ? 4200 : 2800); if (p.done.all) play('hum', L.g, { volume: 0.9 }); break; }
        case 'proof': play('page', [-9.4, 1, 15.2]); tell('The school board writes back: approved, 6 to 0! Now the office computer will print his diploma.', 8500, 'bell'); break;
        case 'crowd': play('feet', [20, 0, 10], { volume: 0.9 }); tell('Ninety-six seniors, on tiptoe, behind their chairs. Shhh.', 7000); break;
        case 'late': tell('Too slow. The bell rang, and the time card has gone blank. From the first class again.', 6500, 'bell'); break;
        case 'bump': { if (x.what === 'cone') { cones.set(x.i, t); play('bump', [LOT.cones[x.i][0], 0.3, LOT.cones[x.i][1]]); } else play(x.what === 'curb' ? 'curb' : 'bump', m.car); if (seatOf(p)) say(x.what === 'cone' ? 'A cone. It\'s used to it.' : x.what === 'curb' ? 'That\'s the curb.' : 'Don\'t. That\'s the principal\'s.', 2600); break; }
        case 'swept': tell('Leon has walked by the Math Club\'s lockers and shut them all.', 5500); break;
        case 'tidied': tell(`Leon has tidied up ${th(x.what)}. It's in the lost and found, in the lobby.`, 5500); break;
        case 'placed': play('put', [-9, 1, -6]); tell(`${who} brought ${th(x.what)}. ${placed(p)} of 7 in place.`, 5000, 'good'); break;
        case 'fact': tell(`${W.FACTS[x.what].label}: ${W.FACTS[x.what].it(p.game)}. He told you himself. It's in the notebook (B).`, 7000, 'good'); break;
        case 'fax': tell('The card goes to the school board. Seven people are looking for their glasses.', 6000); break;
        case 'parked': play('horn2', m.car); tell('Parked! Here comes the bus with everybody on it.', 6500); break;
        case 'all': ctx.closePanel?.(); tell('Everything is in place. He\'s standing at his closet, one door from going home.', 7500, 'bell'); tell('Open the loose lockers one by one, the ones with the yellow dot, and let him follow them to the Quad. Stay out of his light!', 11000); break;
        case 'door': hush(); play('door', L.g); tell('He\'s at the Quad\'s doors! In by the east side, everybody, and take hold of a cord by the stage (hold E).', 10000); break;
        case 'hush': tell('He\'s coming up the aisle. Hold on… not a sound…', 5000, 'shh'); break;
        case 'early': tell('Somebody let go too early. He\'s turned around for a moment. Take hold again!', 5500, 'no'); break;
        case 'now': hush(); say('NOW! LET GO!', 4000); play('bell'); break;
        case 'caught': { bubble(W.CAUGHT[x.line], 4200); play('hello', L.g); if (!by) say(`Leon walked ${who} back to the lobby, with a cookie.${x.what ? ` ${th(x.what)[0].toUpperCase()}${th(x.what).slice(1)} ${x.what === 'capgown' ? 'are' : 'is'} in the lost and found.` : ''}`, 5000); break; }
        case 'ran': if (by) tell('It says you ran. The time card has gone blank. From the first class again, and walk!', 6000, 'no'); else tell(`${who} ran. The time card has gone blank.`, 5000); break;
        case 'listen': bubble('Hm? Sneakers.', 2200); play('hello', L.g, { volume: 0.7 }); if (by) say('He heard you running!', 3000); break;
      }
    }
    heard = p.news.at(-1)?.n ?? heard;
    if (p.won && !q.won) { hush(); ctx.closePanel?.(); }
  }
  const bubble = (text, ms = 3000) => { m.leon.say(text, ms); bubbleUntil = performance.now() + ms; };

  // ---------- Every frame ----------
  function update(dt, s) {
    t = ctx.time?.(dt) ?? t + dt; const p = s?.puzzle; if (!p) return; const now = hostNow(), cam = eye(), here = S.placeOf(cam.x, cam.z), pose = poseOf(p, now), st = stageOf(p);
    if (soft.length) softSolids(soft, solidChanged); for (let i = soft.length - 1; i >= 0; i--) if (soft[i].userData.collider) soft.splice(i, 1);
    for (const [k, g] of Object.entries(m.items)) if (Array.isArray(p.items[k].at)) g.position.y = settled(p.items[k].at)[1] + LIFT(k); // put down by somebody on a desk or a bench: it lies on that, not in it
    doors(p, pose, st); for (const g of glides.values()) if (g.k !== g.to) { g.k = damp(g.k, g.to, g.rate, dt); if (Math.abs(g.k - g.to) < 0.002) g.k = g.to; g.set(g.k); }
    for (const o of Object.values(m.layers)) if (o.flip < 1) { o.flip = Math.min(1, o.flip + dt / 0.55); const k = o.flip * o.flip * (3 - 2 * o.flip), a = Math.sin(o.flip * Math.PI); o.position.set(a * 0.16, o.y0 + (o.y1 - o.y0) * k + a * 0.42, 0); o.rotation.x = o.r0 + (o.r1 - o.r0) * k; }
    for (const o of m.hides) if (o.k > 0) { o.k = Math.max(0, o.k - dt / 0.7); o.hinge.rotation.y = -Math.sin(Math.min(1, o.k * 1.4) * Math.PI) * 0.9; }
    // the time on every clock: he winds them himself, and they're two minutes slow
    const mins = 7 * 60 + 38 + (s.startedAt ? Math.max(0, ((s.escapedAt ?? now) - s.startedAt) / 60000) : 0); once('clocks', Math.floor(mins * 4), () => { for (const [a, b] of m.clocks) { a.rotation.z = -((mins / 60) % 12) * (Math.PI / 6); b.rotation.z = -(mins % 60) * (Math.PI / 30); } });
    // telephones
    const c = p.call, ringing = c && !c.got && !c.end; for (const [k, q] of Object.entries(m.phones)) q.lamp.material.emissiveIntensity = ringing && c.to === k ? (Math.sin(t * 14) > 0 ? 2.4 : 0.2) : c?.got && !c.end && (c.to === k || c.from === k) ? 1.2 : 0; if (ringing && t > ringAt) { ringAt = t + 2.6; play('ring', m.phones[c.to].g, { volume: 1 }); } if (ringing && c.by === me() && t > purrAt) { purrAt = t + 2.6; play('purr', null, { volume: 0.5 }); }
    m.faxLamp.material.emissiveIntensity = p.fax && !p.done.proof ? (Math.sin(t * 9) > 0 ? 2.2 : 0.2) : p.done.proof ? 1.2 : 0; if (wrongWord && performance.now() > wrongWord) { wrongWord = 0; delete shown.said; draw(p); }
    aimed(p); spatula(p, dt); leon(p, pose, st, now, dt); drive(p, now, dt); if (p.bus) bus(p, now);
    // evening comes
    const want = { waiting: 0.12, evening: 0.12 + 0.43 * clamp(s.startedAt ? (now - s.startedAt) / (55 * 60000) : 0, 0, 1), last: 0.72, shh: 0.9, won: 1 }[st]; dusk = fresh || !dusk ? want : damp(dusk, want, 0.4, dt); once('dusk', Math.round(dusk * 50), () => { m.duskSky.material.opacity = dusk; m.sun.color.set('#ffd9a0').lerp(C2, dusk); m.sun.intensity = 3 - dusk * 1.7; m.hemi.intensity = 1.5 - dusk * 0.55; });
    const lot = here === 'lot'; if (lot !== inLot) { inLot = lot; m.lightOn(lot); }
    loops.evening?.setVolume(['quad', 'garden', 'lot'].includes(here) ? 0.12 : 0.5); loops.outside?.setVolume(['quad', 'garden', 'lot'].includes(here) ? 0.55 : 0.05);
    for (const [i, at] of cones) { const e = t - at; if (e > 1.6) { cones.delete(i); m.cone(i, 0, 0); } else m.cone(i, Math.sin(e * 16) * 0.32 * (1 - e / 1.6), i); }
    if (s.startedAt && !p.won) { notice(p, pose, cam, dt, now); running(p, here, dt); whistling(p, pose, now); if (s.players?.[0]?.id === me() && now - sentTick > 450) { sentTick = now; ctx.request('tick', {}); } }
    meter.hidden = watch < 0.04 || p.won; if (!meter.hidden) meter.lastChild.firstChild.style.width = `${Math.round(watch * 100)}%`;
    if (holding && Math.hypot(cam.x - S.CORDS[Number(holding.slice(4))][0], cam.z - S.CORDS[Number(holding.slice(4))][1]) > 2.8) release();
    if (p.won) finale(p, now);
  }
  const C2 = new THREE.Color('#ff9a5e');

  // Doors: every computer works out for itself which of them somebody's standing in front of
  function doors(p, pose, st) {
    const people = [eye(), ...others().map((o) => o.mesh.position)];
    for (const d of Object.values(m.doors)) {
      const r = S.ROOMS[d.room], near = (x, z, by) => Math.hypot(x - d.at[0], z - d.at[1]) < by, his = near(pose.x, pose.z, 1.75) && p.started, inside = people.some((q) => S.inBox(q.x, q.z, r, 0.05) && near(q.x, q.z, 1.9));
      let on = d.wide ? his || inside || (p.done.keys && people.some((q) => near(q.x, q.z, 1.9))) : r.open || p.done.keys || his || inside, gap = 0;
      if (d.k === 'quadW' && p.done.all) { on = p.done.quad && (his || (p.won && people.some((q) => near(q.x, q.z, 1.9)))); gap = p.ajar !== null && !on ? 0.26 : 0; }
      if (d.on !== on) { if (d.on !== undefined && !fresh) play(d.wide ? 'bar' : 'door', [d.at[0], 1.2, d.at[1]], { volume: 0.55 }); d.on = on; setSolid(d.shut, !on); for (const b of d.wide ? d.backs : [d.back]) setSolid(b, on); d.hit.visible = !on; }
      glide(`door-${d.k}`, on ? 1 : gap, (k) => { if (d.wide) for (const l of d.leaves) l.hinge.rotation.y = l.swing * k; else d.hinge.rotation.y = d.swing * k; }, d.wide ? 7 : 5);
    }
  }

  // Is his light on you? How sure he is fills up while it is, and fades again when it isn't
  function notice(p, pose, cam, dt, now) {
    const mine = holdOf(p, me()); let k = 0;
    if (!unseen(p, me()) && now > caughtUntil && !asking && pose.why !== 'cookie' && mine !== 'antler') { k = sees(pose, cam.x, cam.z); if (pose.why === 'phone' && !pose.moving && Math.hypot(pose.x - cam.x, pose.z - cam.z) > 1.8) k = 0; }
    if (k && !watch) play('no', null, { volume: 0.25 }); watch = clamp(watch + (k ? (dt * 1000 * k) / NOTICE_MS : -dt * 0.8), 0, 1);
    if (watch >= 1) { asking = true; act('caught').then((r) => { asking = false; watch = 0; caughtUntil = hostNow() + 3500; if (r?.ok) { ctx.closePanel?.(); if (r.to) ctx.teleport(r.to); play('munch', null, { volume: 0.8, delay: 1.2 }); say(`Leon found you, and walked you back to the lobby. Here's a cookie.${r.what ? ` ${THINGS[r.what][0].toUpperCase()}${THINGS[r.what].slice(1)} is in the lost and found, right next to you.` : ''}`, 6500); } }); }
  }
  function running(p, here, dt) {
    const v = ctx.velocity?.() ?? [0, 0, 0], fast = Math.hypot(v[0], v[2]) > 4 && (ctx.grounded?.() ?? true), card = p.walk.n > 0 && p.walk.by === me() && !p.done.walk;
    sprint = fast && (here === 'hall' || card) ? sprint + dt : 0; if (sprint > 0.35 && performance.now() - sentRun > 1000) { sentRun = performance.now(); ctx.request('run', {}); }
  }

  // ---------- Leon ----------
  const HOP = 0.48;
  function leon(p, pose, st, now, dt) {
    const L = m.leon, phone = p.call?.got && !p.call.end; let how = { x: pose.x, z: pose.z, a: pose.a, y: 0, moving: pose.moving, why: pose.why, spin: p.leon.spin, power: 0.3 + watch * 0.5 };
    if (p.won) how = { ...how, ...graduate(p, now) }; L.g.visible = true; L.update(dt, t, how);
    if (p.won) return;
    if (pose.why !== whyWas) { whyWas = pose.why; if (W.HUMS[pose.why] && !pose.moving && performance.now() > bubbleUntil) { bubble(W.HUMS[pose.why], 2600); play('hum', L.g, { volume: 0.6 }); } if (pose.why === 'hm') { bubble('Hm. Nobody there.', 1800); play('hum', L.g); } if (pose.why === 'closet' && p.done.all) bubble('Well. That\'s the floors.', 3000); if (pose.why === 'look' && p.done.all) bubble('Who\'s putting these up?', 2600); }
    if (phone) { const text = said(p.call, p.game), key = `${p.call.t0}/${p.call.step}/${p.call.keep}`; if (saidWas !== key) { saidWas = key; bubble(text, 6200); play('talk', L.g, { volume: 0.9 }); if (p.call.by === me()) play('talk', null, { volume: 0.35 }); } }
    const d = Math.hypot(eye().x - pose.x, eye().z - pose.z); if (pose.moving && d < 26) { if (t > stepAt) { stepAt = t + (p.leon.v > 2 ? 0.36 : 0.54); play('step', [pose.x, 0.1, pose.z], { volume: 0.55 }); } if (t > keysAt) { keysAt = t + 1.5 + Math.random(); play('keys', [pose.x, 0.9, pose.z], { volume: 0.7 }); } }
  }
  // The same eight notes on every computer: which one it is comes from the host's clock
  function whistling(p, pose, now) {
    const n = Math.floor(now / (HOP * 1000)), i = n % 13; if (n === noteWas) return; noteWas = n; if (!pose.moving || !['round', 'back'].includes(pose.why) || i > 7) { if (i > 7) tuneFor = tuneFor >= 8 ? tuneFor : 0; return; }
    const d = Math.hypot(eye().x - pose.x, eye().z - pose.z); m.leon.whistles(); play('whistle', [pose.x, 1.5, pose.z], { volume: 1, rate: 2 ** (D.TUNES[p.game.tune][i] / 12) });
    if (d < 13) { tuneFor = i === 0 ? 1 : tuneFor + 1; if (i === 7 && tuneFor >= 8 && !p.read.tune) act('read', { k: 'tune' }); } else tuneFor = 0;
  }

  // ---------- The driver's ed car, and the bus ----------
  function drive(p, now, dt) {
    const c = carAt(p.car, now), g = m.car, rolled = carWas ? (Math.cos(c.h) * (c.x - carWas.x) + Math.sin(c.h) * (c.z - carWas.z)) : 0, turned = carWas ? c.h - carWas.h : 0, seat = seatOf(p); g.position.set(c.x, 0, c.z); g.rotation.y = -c.h; carWas = c;
    const ang = Math.atan(bend(p.car.w) * AXLE); g.lean = damp(g.lean ?? 0, ang, 9, dt); for (const i of [2, 3]) g.wheels[i].rotation.y = -g.lean; if (Math.abs(rolled) < 2) for (const w of g.wheels) w.spin.rotation.z -= rolled / 0.31; g.steer.wheel.rotation.x = damp(g.steer.wheel.rotation.x, -p.car.w * 1.25, 9, dt); g.pedals.forEach((q, i) => { q.rotation.z = damp(q.rotation.z, (i ? p.car.g > 0 : p.car.g < 0) ? -0.35 : 0, 14, dt); });
    if (seat && wasSeat && Math.abs(turned) < 0.6 && turned) ctx.turn?.(-turned); wasSeat = seat; const on = Boolean(p.seats.wheel || p.seats.pedals); if (on || loops.engine) { loops.engine ??= audio.emitter('oc-engine', { position: [c.x, 0.6, c.z], volume: 0 }); loops.engine.setPosition?.([c.x, 0.6, c.z]); loops.engine.setVolume(on ? (p.car.g ? 0.8 : 0.45) : 0); }
  }
  const offTick = ctx.on?.('tick', ({ keys }) => { const p = P(); if (!p) return; const at = p.seats.pedals === me() && !p.done.car, g = at ? (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) : 0; if (g !== pedal) { pedal = g; if (at) ctx.request('pedal', { g }); } });
  const busAt = (p, now) => { const k = clamp((now - p.bus) / (BUS_MS * 0.62), 0, 1); return 70 + (BAY[0] - 70) * (1 - (1 - k) ** 2.4); };
  function bus(p, now) {
    const b = m.bus, x = busAt(p, now), was = b.position.x; b.visible = true; if (!told.bus && !p.done.crowd) { told.bus = true; play('bus', [52, 1, BAY[1]], { volume: 1 }); } b.position.x = x; for (const w of b.wheels) w.rotation.z += (was - x) / 0.46; for (const o of b.solids) setSolid(o, x === BAY[0]);
    /* the gate swings out toward the road, and shuts again behind the bus */ const k = Math.min(clamp((now - p.bus) / 1600, 0, 1), 1 - clamp((now - p.bus - BUS_MS * 0.5) / 1600, 0, 1)); for (const q of m.gate) q.g.rotation.y = -q.s * 1.45 * k * k * (3 - 2 * k);
  }

  // ---------- The end ----------
  // the march, for whoever has ears: twice through his tune, four instruments and a drum
  function march(tune) {
    const T0 = 1.6, beat = 0.42, at = [-13.1, 1.2, -3.9], drum = [-13.6, 0.8, -3.9];
    for (const rep of [0, 1]) D.TUNES[tune].forEach((n, i) => BAND.forEach(({ s }, k) => play(s, at, { volume: 0.5, rate: 2 ** ((k === 1 ? n + 7 : n) / 12), delay: T0 + (rep * 8 + i) * beat })));
    for (let i = 0; i < 16; i++) { play('drum', drum, { volume: 0.7, delay: T0 + i * beat }); if (i % 2) play('snare', drum, { volume: 0.5, delay: T0 + i * beat }); }
  }
  const wonFor = (p, now) => (now - (p.when.won ?? now)) / 1000;
  // Up the three steps, into a gown, and down on a chair he set up himself
  function graduate(p, now) {
    const e = wonFor(p, now), [fx, fz] = S.FRONT, smooth = (a, b) => { const k = clamp((e - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
    if (e < 6.4) return { a: Math.PI * (1 - smooth(1.2, 2.2)), off: true, dressed: e > 5.2, why: 'done', x: fx, z: fz };
    const k = clamp((e - 6.4) / 2.2, 0, 1), z = fz + (-6.02 - fz) * k, y = S.STAGE.y * clamp((-4.35 - z) / 0.5, 0, 1); return { x: fx, z, y, a: k < 1 ? Math.PI : Math.PI * (1 - smooth(8.7, 9.5)), moving: k > 0 && k < 1, dressed: true, seated: e > 9.5, off: true, why: 'done' };
  }
  function finale(p, now) {
    const e = wonFor(p, now), at = (k, sec, fn) => { if (e >= sec && !beats.has(k)) { beats.add(k); if (e < sec + 12) fn(); } };
    m.drop.scale.y = Math.max(0.02, 1 - Math.abs(Math.cos(clamp(e / 0.9, 0, 1) * H)) * (1 - clamp(e / 0.9, 0, 1))); const glow = clamp(e / 0.8, 0, 1); m.bulbMat.emissiveIntensity = 2.4 * glow; m.glow.intensity = 9 * glow;
    m.crowd.show(p.done.crowd); m.crowd.place(clamp((e - 0.2) / 1.5, 0, 1), t, e > 3 && e < 9 ? e - 3 : null, clamp(e, 0, 1) * clamp((13 - e) / 3, 0.12, 1));
    at('drop', 0, () => { play('unroll', [-9, 3, -7], { volume: 1 }); play('cheer', [-9, 1.5, 3], { volume: 1 }); play('clap', [-9, 1.5, 3], { volume: 0.8 }); march(p.game.tune); say('SURPRISE!', 3000); });
    at('caps', 3, () => play('caps', [-9, 3, 3], { volume: 0.9 })); at('oh', 2.6, () => { bubble('…Oh. Oh, you kids.', 3000); play('hello', m.leon.g); }); at('gown', 5.2, () => { items(p); play('take', m.leon.g); });
    at('sit', 9.7, () => { play('clap', [-9, 1.5, 3], { volume: 0.7 }); }); at('says', 11, () => { bubble('I\'ve been setting these up since 1971. They\'re not very comfortable, are they?', 7500); play('talk', m.leon.g, { volume: 1 }); }); at('wave', 13, () => { m.leon.now.wave = 3; });
  }

  // ---------- Aiming at a tile, or a space on the banner ----------
  const dir = V(), spat = { i: 0, till: 0, hand: null, home: [m.spatula.position.x, m.spatula.position.y, m.spatula.position.z, m.spatula.rotation.y] }; let target = { tile: null, space: null };
  const onWall = (z) => { ctx.camera.getWorldDirection(dir); const c = eye(); if (Math.abs(dir.z) < 0.01) return null; const k = (z - c.z) / dir.z; return k > 0 && k < 6 ? [c.x + dir.x * k, c.y + dir.y * k] : null; };
  // The spatula shows which layer somebody's about to turn: it goes in right under it, from their side, on everybody's screen
  function spatula(p, dt) {
    const o = m.spatula, on = performance.now() < spat.till && !p.done.layers, mine = on ? [spat.i, Math.round(Math.atan2(eye().z - CAKE.z, eye().x - CAKE.x) * 20) / 20] : null;
    const hand = spat.hand ??= ctx.hand?.('spatula') ?? null; if (hand && JSON.stringify(hand.v) !== JSON.stringify(mine)) hand.set(mine);
    const at = mine ?? (p.done.layers ? null : hand?.rest.map((q) => q.v).find((v) => Array.isArray(v) && p.cake[v[0]] && Number.isFinite(v[1]))), [i, a] = at ?? [0, 0], to = at ? [CAKE.x + Math.cos(a) * 0.46, CAKE.y + i * CAKE.h + (i ? 0 : 0.006), CAKE.z + Math.sin(a) * 0.46, -a] : spat.home;
    ['x', 'y', 'z'].forEach((k, n) => { o.position[k] = damp(o.position[k], to[n], 16, dt); }); const d = Math.atan2(Math.sin(to[3] - o.rotation.y), Math.cos(to[3] - o.rotation.y)); o.rotation.y += Math.abs(d) < 0.002 ? 0 : d * Math.min(1, 16 * dt);
  }
  function aimed(p) {
    const here = S.placeOf(eye().x, eye().z); target = { tile: null, space: null };
    if (here === 'chem' && !p.done.spell) { const q = onWall(-20.88); if (q) { const c = Math.round((q[0] - S.TILE.x) / S.TILE.w + 8.5); let r = (S.TILE.y - q[1]) / S.TILE.h; r = Math.round(r > 6.6 ? r - 0.1 / S.TILE.h : r); const e = TILE_AT[[c, r].join()]; if (e !== undefined) target.tile = e; } }
    m.frame.visible = target.tile !== null; if (m.frame.visible) { const [x, y] = S.tileAt(D.cellOf(target.tile + 1)); m.frame.position.set(x, y, -20.892); }
    if (here === 'art' && ['none', 'home'].includes(p.items.banner.at)) { const q = onWall(-20.93); if (q && Math.abs(q[1] - 1.6) < 0.6) { const c = Math.round((q[0] - S.spaceX(0)) / S.SPACE_W), i = CELLS.indexOf(c); if (i >= 0) target.space = i; } }
    const s = p.sten[me()], on = s && target.space !== null && !p.done.paint; m.stamp.visible = Boolean(on); if (on) { m.stamp.position.x = S.spaceX(CELLS[target.space]); once('ghost', s, () => ghostTex.userData.redraw({ ...s, ghost: true })); }
  }

  // ---------- What the crosshair says ----------
  const jam = (k) => { const n = Math.ceil(((P().jam[k] ?? 0) - hostNow()) / 1000); return n > 0 ? ` · wait ${n} s` : ''; }, THING = (k) => THINGS[k];
  function prompt(obj) {
    const p = P(); if (!p) return ''; const u = obj.userData, held = holdOf(p, me()), st = stageOf(p), d = p.done, sten = p.sten[me()], last_ = d.all;
    switch (u.id) {
      case 'out': return p.hid[me()] !== undefined ? 'E · Step out' : p.seats.wheel === me() ? 'A and D · turn the wheel, and it stays there. F · slide over to the pedals. E · get out' : 'Hold W or S · forward or back. F · slide over to the wheel. E · get out';
      case 'note': return `E · Read: ${W.NOTES[u.note].title}`;
      case 'front': return 'The front doors. Not without Leon.'; case 'moose': return 'E · Salute the General';
      case 'computer': return d.print ? 'The office computer: PRINTED' : d.proof ? 'E · Print his diploma' : 'E · The office computer';
      case 'fax': return p.fax ? (d.proof ? 'The fax machine' : 'Sending… the school board is reading it') : held === 'card' ? (d.walk ? 'E · Fax the time card to the school board' : 'The school board will want to see all seven punches') : 'The fax machine to the school board';
      case 'reader': return 'E · The microfiche reader'; case 'board': return d.plan ? 'E · Mr. Lyman\'s board. It can be done.' : 'E · Mr. Lyman\'s board: seven classes';
      case 'layer': spat.i = u.i; spat.till = performance.now() + 150; return d.layers ? (d.cake ? '' : held === 'flavor' ? 'E · Pour the flavoring over it' : 'It needs a spoonful of his favorite flavor') : u.i ? 'E · Spatula under this layer: it and all above it turn over' : 'E · Spatula under the whole cake: all of it turns over';
      case 'tile': return d.spell ? 'The wall of elements' : target.tile === null ? 'The wall of elements' : `E · ${D.ELEMENTS[target.tile]}`; case 'speak': return d.spell ? '' : `E · Say it${jam('spell')}`; case 'wipe': return d.spell || !p.spell.length ? 'The wipe button' : 'E · Wipe it'; case 'cabinet': return d.keys || p.read.spell ? 'The flavorings, behind glass. The wall opens it.' : 'The flavorings, behind glass';
      case 'space': { if (d.paint) return p.items.banner.at === 'home' ? (held ? 'Your hands are full' : 'E · Take down the banner') : 'The banner'; if (target.space === null) return 'The banner'; const on = p.banner[target.space], what = on ? D.readsAs(on.s, on.r) || 'a mess' : null; return sten ? `E · Paint it here${what ? `, over the ${what}` : ''}. F · Turn the stencil` : what ? `Letter ${target.space + 1} of 13 says ${what}` : `Letter ${target.space + 1} of 13 is missing. Stencils are on the pegboard.`; }
      case 'stencil': return d.paint ? '' : sten?.s === u.s ? 'E · Hang it back' : `E · Take the ${/\d/.test(u.s) ? 'number' : 'letter'} ${u.s}`;
      case 'stand': return d.band ? `The ${D.STANDS[u.i].name.toLowerCase()}'s stand` : `E · The ${D.STANDS[u.i].name.toLowerCase()}'s stand${p.stands[u.i] === null ? ', empty' : `: sheet ${LETTER(p.stands[u.i])}`}`; case 'baton': return d.band ? 'The conductor\'s stand' : `E · Raise the baton${p.stands.includes(null) ? ' (every stand needs a sheet)' : jam('band')}`;
      case 'box': return d.keys ? 'The key box, empty' : `E · Leon's key box. The padlock is as old as he is.${jam('keys')}`;
      case 'item': return held ? (held === u.what ? '' : `${THING(u.what)[0].toUpperCase()}${THING(u.what).slice(1)}. Your hands are full (Q puts it down).`) : p.seats.wheel === me() || p.seats.pedals === me() ? '' : `E · Take ${THING(u.what)}`;
      case 'cap': return p.items.capgown.at === 'home' && d.row ? (held ? `Size ${D.CAPS[u.i]}. Your hands are full.` : `E · Take the cap and gown, size ${D.CAPS[u.i]}`) : held === 'capgown' ? (p.items.capgown.size === u.i ? '' : `E · Swap it for size ${D.CAPS[u.i]}`) : `Size ${D.CAPS[u.i]}`;
      case 'row': return d.row ? `Locker ${u.i + 1}` : `E · Push ${u.i + 1}`; case 'thirteen': return 'Number 13. Welded shut since 1958, ha.';
      case 'punch': { const k = S.CLASSES.indexOf(u.k), want = nextClass(p); return held !== 'card' ? `The old punch clock for ${CLASS(k)}` : d.walk ? 'All seven are punched. Off to the fax machine!' : `E · Punch the card: ${CLASS(k)}${want === k ? '' : ` (it wants ${CLASS(want)} next)`}`; }
      case 'phone': return last_ ? 'The telephone. The line\'s quiet.' : p.call && !p.call.end && p.call.by !== me() ? `E · Listen in on ${nameOf(p.call.by)}` : 'E · The telephone: ring another room';
      case 'loose': { if (st === 'shh' || p.won) return ''; const on = p.loose[u.n] !== undefined, wait = Math.ceil(((p.tight[u.n] ?? -1e12) + TIGHT_MS - hostNow()) / 1000); return on ? (last_ ? `“${W.PICTURES[PICTURE_AT[u.n]][1]}” Class of ${W.PICTURES[PICTURE_AT[u.n]][0]}` : 'E · Push it shut') : wait > 0 ? `He shut this one tight · ${wait} s` : last_ ? 'E · Open this locker for him to find' : 'E · Pop it open (it shuts by itself, unless he gets there first)'; }
      case 'hide': return Object.values(p.hid).includes(u.i) ? 'Somebody\'s in there' : held === 'antler' ? 'You\'d fit. The antler wouldn\'t.' : 'E · Get in and pull the door shut';
      case 'door': return door(p, u.door); case 'seat': return d.car ? 'The driver\'s ed car, parked' : p.seats[u.k] ? 'Taken' : held ? 'Not with your hands full' : u.k === 'wheel' ? 'E · Get in at the wheel' : 'E · Get in at the pedals';
      case 'cord': return !d.quad ? 'The cord that lets the banner down. Not yet.' : p.cords[`cord${u.cord}`] === me() ? (p.shh !== null ? 'LET GO!' : 'Hold on, and don\'t let go. You can look around!') : p.cords[`cord${u.cord}`] ? 'Somebody has this one' : p.shh !== null ? '' : 'Hold E · Take hold of this cord';
      case 'place': { const k = u.what, q = p.items[k], there = { diploma: 'The lectern, for the diploma', cake: 'A little table, for the cake', capgown: 'The chair of honor, for the cap and gown', folder: 'The band\'s music stands, for the march', banner: 'The rope for the banner' }[k]; return q.at === 'set' ? '' : held === k ? `E · ${{ diploma: 'Put the diploma on the lectern', cake: 'Put down the cake', capgown: 'Lay the cap and gown on the chair', folder: 'Hand out the march', banner: 'Hoist the banner, rolled up' }[k]}` : there; }
    }
    return '';
  }
  function door(p, k) {
    if (k === 'quadW' && p.done.all) return p.done.quad ? '' : S.placeOf(eye().x, eye().z) === 'quad' ? (p.ajar !== null ? 'It\'s open a little. Now out of the way!' : 'E · Push it open a little, for him to see') : 'Those are for him. Go around, by the east side.';
    return k === 'lot' ? 'Locked. The keys to the parking lot are in Leon\'s closet.' : m.doors[k].wide ? 'Rule 9: kept locked. His spare keys are in his closet.' : 'Locked. His spare keys are in his closet, in the east hall.';
  }

  // ---------- Pressing E ----------
  async function act(action, payload) { const r = await ctx.request(action, payload ?? {}); if (r) react(action, payload ?? {}, r, me()); return r; }
  const LOUD = ['ring', 'say', 'slot', 'submit', 'sheet', 'print', 'dial', 'hint', 'read', 'film', 'caught', 'hangup', 'steer', 'hold-end']; // (their panels tell why themselves)
  const face = (ox, oz) => { const v = V(); ctx.camera.getWorldDirection(v); let by = Math.atan2(-ox, -oz) - Math.atan2(-v.x, -v.z); by = ((by + Math.PI * 3) % (Math.PI * 2)) - Math.PI; ctx.turn?.(by); };
  function interact(obj) {
    const p = P(); if (!p) return null; const u = obj.userData, held = holdOf(p, me()), d = p.done, go = (a, b) => act(a, b);
    switch (u.id) {
      case 'out': return go(p.hid[me()] !== undefined ? 'unhide' : 'unseat');
      case 'note': return open.openNote(u.note); case 'front': return say('Locked, and the bus isn\'t here yet anyway. Not without Leon.', 3500); case 'moose': play('hum', obj); return say('The General, class of 1922. He came by train. They\'d ordered a mouse.', 4500);
      case 'computer': return open.openComputer(); case 'reader': return open.openFilm(); case 'board': return open.openBoard(); case 'phone': return d.all ? say('The line\'s quiet. No more telephone calls tonight.', 3000) : open.openPhone(u.room); case 'stand': return d.band ? null : open.openSheets(u.i); case 'box': return d.keys ? null : open.openDial();
      case 'fax': return p.fax ? null : go('fax'); case 'layer': return d.cake ? null : d.layers ? go('pour') : go('flip', { i: u.i });
      case 'tile': return d.spell || target.tile === null ? null : go('tile', { e: target.tile }); case 'speak': return d.spell ? null : go('speak'); case 'wipe': return d.spell || !p.spell.length ? null : go('wipe');
      case 'space': return d.paint ? (p.items.banner.at === 'home' ? go('take', { what: 'banner' }) : null) : target.space === null ? null : go('paint', { i: target.space }); case 'stencil': return d.paint ? null : go('stencil', { s: u.s }); case 'baton': return d.band ? null : go('baton');
      case 'item': return held === u.what ? null : go('take', { what: u.what }); case 'cap': return d.row ? go('take', { what: 'capgown', i: u.i }) : null; case 'row': return d.row ? null : go('push', { k: u.i + 1 }); case 'thirteen': play('no', obj, { volume: 0.4 }); return say('Welded shut since 1958. It says so.', 3000);
      case 'punch': return held === 'card' ? go('punch', { k: S.CLASSES.indexOf(u.k) }) : say('A punch clock from 1971, still running. It wants a time card.', 3500); case 'loose': return p.won || d.quad || (d.all && p.loose[u.n] !== undefined) ? null : go('pop', { n: u.n }); case 'hide': return go('hide', { i: u.i });
      case 'door': if (u.door === 'quadW' && d.all && !d.quad && S.placeOf(eye().x, eye().z) === 'quad') return p.ajar === null ? go('ajar') : null; play('click', obj, { volume: 0.6 }); return say(door(p, u.door), 3500);
      case 'seat': return d.car ? null : go('seat', { k: u.k }); case 'place': return p.items[u.what].at === 'set' || !held ? null : go('place');
      case 'cord': { if (!d.quad || p.shh !== null) return null; const target_ = `cord${u.cord}`; letGo = false; holding = target_; return go('hold-start', { target: target_ }).then((r) => { if (!r?.ok) holding = null; else if (letGo) release(true); }); }
    }
    return null;
  }
  function release(sure = false) { if (!holding && !sure) return; letGo = true; if (P()?.cords[holding] === me() || sure) { holding = null; act('hold-end'); } }

  // What it looks and sounds like when somebody did something (you, or by: somebody else)
  function react(action, payload, r, by) {
    const mine = by === me(), p = P(); if (!p) return;
    if (!r.ok) { if (action === 'speak' && ['not-his', 'no-such'].includes(r.reason)) { wrongWord = performance.now() + 2400; paint(m.said, { parts: r.reason === 'not-his' ? [r.word] : [], wrong: true }); play('no', m.said); } if (action === 'baton' && r.played) band(p); if (mine && !LOUD.includes(action)) { const text = why(r); if (text) { say(text, 4200); if (!r.played) play('no', null, { volume: 0.45 }); } } else if (mine && ['dial', 'submit', 'print', 'say'].includes(action) && r.job) play('no', null, { volume: 0.5 }); return; }
    const who = mine ? null : ctx.others.get(by)?.mesh ?? null, near = (id, vol = 0.7) => play(id, who, { volume: vol });
    switch (action) {
      case 'hide': if (mine) { ctx.teleport(r.to); face(...S.HIDES[r.i].out); } break; case 'unhide': if (mine) ctx.teleport(r.to); break; case 'unseat': if (mine) { ctx.teleport(r.to); play('cardoor', m.car); } break;
      case 'seat': play('cardoor', m.car); if (mine) { const c = carAt(p.car, hostNow()); face(Math.cos(c.h), Math.sin(c.h)); if (!loops.started) { loops.started = { stop() {} }; play('start', m.car); } } break;
      case 'take': near('take'); break; case 'drop': near('put'); break; case 'place': near('put'); break; case 'punch': play('punch', m.punches[S.CLASSES[payload.k]].g, { volume: 0.9 }); break; case 'slot': play('magnet', m.board, { volume: 0.7 }); break; case 'ring': play('lift', m.phones[p.call?.from]?.g ?? who, { volume: 0.7 }); break; case 'say': near('you', 0.8); break;
      case 'tile': { const [x, y, z] = S.tileAt(D.cellOf(payload.e + 1)); play('tile', [x, y, z], { volume: 0.8 }); break; } case 'wipe': play('wipe', m.said); break; case 'speak': play('wall', m.said); break; case 'sheet': play('page', m.stands[payload.i], { volume: 0.6 }); break; case 'baton': band(p); break;
      case 'stencil': play('stencil', who, { volume: 0.6 }); break; case 'turn': play('stencil', who, { volume: 0.35, rate: 1.3 }); break; case 'paint': play('roll', [S.spaceX(CELLS[payload.i]), 1.6, -20.9], { volume: 0.8 }); break; case 'steer': play('wheel', m.car, { volume: 0.5 }); break; case 'hold-start': play('cord', who, { volume: 0.7 }); break; case 'film': if (!mine) play('film', m.reader, { volume: 0.4 }); break; case 'ajar': play('bar', [-16, 1.2, 0], { volume: 0.5 }); break;
    }
  }
  // Everybody plays what's on their stand, and it sounds the way it would
  function band(p) { play('baton', m.baton); p.stands.forEach((s, i) => { if (s === null) return; const sh = p.game.sheets[s], n0 = D.soundsIn(sh, i), up = n0 > 6 ? n0 - 12 : n0, [x, z] = S.STAND_AT[i]; D.TUNES[sh.tune].forEach((n, j) => play(BAND[i].s, [x, 1.2, z], { volume: 0.75, rate: 2 ** ((up + n) / 12), delay: 0.5 + j * 0.42 })); }); }

  // ---------- HUD ----------
  const clockText = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, HERE = { hall: 'In the halls', quad: 'The Quad', garden: 'The garden', lot: 'The parking lot' };
  function status(s) {
    const p = s.puzzle, st = stageOf(p); if (!s.startedAt) return `Waiting for the rest of the class: ${s.players?.length ?? 1} of at least 2`; if (p.won) return 'Class of 1971, and of 2012.';
    if (st === 'shh') { const n = Object.keys(p.cords).length, all = s.players?.length ?? 1; return p.shh !== null ? 'NOW! LET GO!' : n < all ? `Everybody on a cord, and quiet: ${n} of ${all}` : 'Hold on… not a sound…'; }
    if (st === 'last') return 'The last round: bring him to the west doors of the Quad, one open locker at a time';
    const w = p.walk.n && !p.done.walk ? ` · Card ${p.walk.n} of 7, next ${CLASS(nextClass(p))}: ${clockText(legLeft(p, hostNow()))}` : p.fax && !p.done.proof ? ` · Fax: ${clockText(p.fax + FAX_MS - hostNow())}` : '';
    return `${placed(p)} of 7 in place · Cookies ${p.cookies}${w}`;
  }
  function placeName() { const k = S.placeOf(eye().x, eye().z); return HERE[k] ?? S.ROOMS[k]?.name ?? 'Tamarack High'; }

  draw(createPuzzle()); m.leon.say('');

  return {
    root, background: SKY, fog: new THREE.Fog(SKY, 70, 260), bounds, interactables, named: { leon: m.leon.g, car: m.car, banner: m.drop },
    lobbyView: { position: [-9, 2.35, 7.4], lookAt: [-9, 1.25, -6] },
    intro: INTRO,
    help: 'WASD move · Shift sprint (he hears it) · C crouch · E use · Q put down · B notebook · H hints · Enter chat · Esc menu',
    apply, prompt, interact, release, update,
    event(msg) { const by = msg.id ?? msg.from ?? msg.by; if (by !== me() && msg.result) react(msg.action, msg.payload ?? {}, msg.result, by); },
    key(e) {
      const p = P(); if (!p) return false; const seat = seatOf(p);
      if (e.code === 'KeyH') { open.openHints(); return true; } if (e.code === 'KeyB') { open.openBook(); return true; }
      if (seat) { if (e.code === 'KeyF') { if (!e.repeat) act('seat', { k: seat === 'wheel' ? 'pedals' : 'wheel' }); return true; } if (e.code === 'KeyQ') { act('unseat'); return true; } const by = ['KeyA', 'ArrowLeft'].includes(e.code) ? -1 : ['KeyD', 'ArrowRight'].includes(e.code) ? 1 : 0; if (by) { const w = clamp(p.car.w + by, -2, 2); if (seat === 'wheel' && !e.repeat && w !== p.car.w) act('steer', { w }); return true; } return false; }
      if (p.hid[me()] !== undefined) { if (['KeyQ', 'KeyF'].includes(e.code)) { act('unhide'); return true; } return false; }
      if (e.code === 'KeyF' && p.sten[me()]) { act('turn'); return true; } if (e.code === 'KeyQ' && (p.sten[me()] || holdOf(p, me()))) { act('drop'); return true; }
      return false;
    },
    hud(s) {
      const p = s.puzzle, k = holdOf(p, me()), q = p.sten[me()], got = q ? `Stencil <b>${q.s}</b>${q.r ? `, ${['', 'a quarter turn', 'upside down', 'three quarter turns'][q.r]}` : ''} · <kbd>F</kbd> turn · <kbd>Q</kbd> back · ` : k ? `Carrying ${THINGS[k]}${k === 'capgown' ? `, size ${D.CAPS[p.items.capgown.size]}` : ''} · <kbd>Q</kbd> put down · ` : '';
      return { status: status(s), holding: `${p.hid[me()] !== undefined ? 'In a locker · ' : ''}${got}${placeName()} · <kbd>B</kbd> notebook · <kbd>H</kbd> hints` };
    },
    seat() {
      const p = P(); if (!p) return null; const i = p.hid[me()]; if (i !== undefined) { const [x, z] = S.insideHide(i); return { feet: [x, 0, z], eye: [x, 1.6, z] }; }
      const k = seatOf(p); if (!k) return null; const [x, z] = seatSpot(p, k, hostNow()); return { feet: [x, 0.1, z], eye: [x, 1.14, z], low: true };
    },
    view(camera) { const p = P(), sat = p && (p.hid[me()] !== undefined || seatOf(p)); out.visible = Boolean(sat); if (sat) { camera.getWorldDirection(dir); out.position.copy(camera.position).addScaledVector(dir, 0.55); } },
    movers(at) {
      const p = P(); if (!p) return []; const now = hostNow(), a = [], pose = poseOf(p, now); if (p.started) { const e = p.won ? graduate(p, now) : null; a.push({ x: e?.x ?? pose.x, z: e?.z ?? pose.z, r: 0.34 }); }
      const c = carAt(p.car, now); a.push(flatSide(at, c, -REAR, FRONT, SIDE, 1.5)); if (p.bus) { const x = busAt(p, now); if (x !== BAY[0]) a.push(flatSide(at, { x, z: BAY[1], h: 0 }, -4.4, 4.4, 1.22, 2.8)); }
      return a;
    },
    heldBy(s, id) { const p = s.puzzle, k = holdOf(p, id), q = p.sten[id]; return k ? m.items[k] : q ? m.pegs[q.s].g : null; },
    playerTag: (pl) => { const p = state?.puzzle; if (!p) return ''; const k = holdOf(p, pl.id); return p.hid[pl.id] !== undefined ? ' · in a locker' : p.seats.wheel === pl.id ? ' · at the wheel' : p.seats.pedals === pl.id ? ' · at the pedals' : p.call?.by === pl.id && !p.call.end ? ' · on the telephone' : k ? ` · ${THINGS[k].replace(/^the /, '')}` : ''; },
    ending(s) {
      const p = s.puzzle, secs = Math.round((s.escapedAt - s.startedAt) / 1000), k = p.hintCount, WEIGHT = { cookies: 3, phone: 0.6, hides: 2, runs: 2.5, pass: 2, flips: 0.6, drove: 5, carried: 1.4, lures: 0.9, walked: 0.8, pushes: 0.5 }, got = {};
      for (const q of s.players.flatMap((pl) => Object.entries(p.stats[pl.id] ?? {}).map(([key, n]) => ({ id: pl.id, key, n: n * (WEIGHT[key] ?? 1) }))).sort((a, b) => b.n - a.n)) if (!got[q.id] && !Object.values(got).includes(q.key)) got[q.id] = q.key;
      return {
        title: 'Class of 1971',
        lines: [
          `${D.NAMES[p.game.name]} Applegate, 24 of 24 credits. He's still on the chair in the middle, and nobody is folding anything.`,
          { text: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, stat: true },
          p.cookies ? `He caught you ${p.cookies} time${p.cookies > 1 ? 's' : ''}, and that's ${p.cookies} cookie${p.cookies > 1 ? 's' : ''}.` : 'He never saw one of you all evening. There\'s a whole bag of cookies left.',
          ...s.players.map((pl) => `${pl.name}: ${W.SUPERLATIVES[got[pl.id] ?? 'none']}`),
          k ? `Tess helped ${k} time${k > 1 ? 's' : ''}.` : 'Nobody asked Tess for a single hint.',
        ],
        delay: 20000,
      };
    },
    dispose() { offTick?.(); meter.remove(); for (const l of Object.values(loops)) l?.stop?.(); root.traverse((o) => { o.geometry?.dispose?.(); }); },
  };
}
