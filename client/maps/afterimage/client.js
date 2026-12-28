// Afterimage, the players' side: draws the city, the tower and the way home from the room state, remembers
// your last eight seconds when you press F (echo.js), and turns aiming and E into actions for the host
// (rules.js). Riding the elevators, looking both ways and walking through turnstiles happen here.
import * as THREE from 'three';
import { audio } from '../../audio.js';
import { softSolids } from '../../drop.js';
import { carryLight } from '../kit.js';
import { h, btn, small, paper, panels } from '../panel-kit.js';
import { buildWorld } from './world.js';
import { registerSounds } from './sounds.js';
import { ghosts, TINTS } from './ghosts.js';
import { encodePath, echoAt } from './echo.js';
import * as D from './data.js';
import { C } from './textures.js';
import { availableHints, cabMoving, cabReady, createPuzzle, HOLD_TARGETS, inCab, keepTrail, laneOpen, lifting, linkOn, needed, onPlate, onRing, paceOf, RIDE_MS, spotsOf, stageOf, worksDone } from './rules.js';
import { INTRO } from './intro.js';

const REASONS = {
  'need-four': 'This job takes at least four of you. Wait for the others.', 'too-far': 'Get a little closer.', 'already-done': 'That\'s done already.', bad: 'That won\'t work.', finished: 'It\'s over. Go and have some soup.',
  'no-echo': 'You haven\'t left an afterimage anywhere.', taken: 'Somebody\'s holding that already.', 'no-light': 'The lever\'s dead. It wants the bridge on first: every plate lit, all at once.', dark: 'Nothing happens. It isn\'t awake yet.', asleep: 'This one\'s asleep. It only wakes up for a bigger crew.', watched: 'An eye is looking RIGHT at this console. Give it something better to look at.',
  hot: 'Your hands are still too hot. Let somebody else.', locked: 'Locked. There\'s something to do first.', moving: 'It\'s moving. Give it a moment.', 'here-already': 'It\'s right here. Step in.', glued: 'NOODLES are always on time. That dial is glued.',
  'lift-away': 'The lift isn\'t on this floor.', 'lift-full': 'Two at most. The lift is firm about that.', 'gate-shut': '', running: 'It\'s going already!', 'not-begun': 'Not yet. Somebody has to press START at booth 1.', given: 'You\'ve said your number. Robots don\'t change their minds.', 'wait-turn': 'The booth before yours hasn\'t said its number yet.',
  'sum-wrong': 'Bzzt. A sum went wrong somewhere. New numbers, same round.', 'not-ringing': 'This one isn\'t ringing.', 'hands-full': 'You\'ve got hold of the link. Somebody else has to get that.', 'no-hint': 'Nana\'s got nothing more to say about that one.', 'unknown-action': '', 'unknown-player': '', tick: '',
};
const DUCK = ['The duck looks both ways, and stays.', 'Quack. (In no hurry.)', 'This is THE duck. The one with the four lanes.', 'The duck has seen the tower\'s eye blink. It isn\'t impressed.'];
const VEND = { 'HOT SOUP': ['The machine hums, thinks, and gives you soup. It\'s very hot, and quite good.', 'Clunk. More soup. Nana says it\'s hers, and she\'d like a word with whoever put it in a machine.'], 'DRY SOCKS': ['Two coins. One sock. The other one is LOST SOCKS\' problem.', 'Dry socks, fresh out of 2081. You feel ready for anything.'] };
const ROBOTS = ['It\'s dreaming about sorting things by size.', 'A little light blinks: 71%. It smiles, in its way.', 'It mumbles, "...and one for the duck," and goes on sleeping.'];
const TOYS = ['An enormous duck. Reason for impound: "Too much duck." You could never have too much duck.', 'A swing. Somebody was caught on it after dark, "enjoying it".', 'A bathtub with wheels. It came in second.', 'A drum kit. The neighbor asked for it back, actually. He misses it.', 'An ice cream cart: "Sprinkles handed out without a permit."', 'A slide. The file says: "Used TWICE in a row by a grown man."', 'Five umbrellas: "Lent to strangers."', 'A snow globe the size of a person. The weather in there is against the rules.'];
const ASLEEP = ['He\'s asleep, standing up. His glove is still up a little, just in case.', 'You straighten his cap. He\'d want that.', 'Somebody has put a sticker on him: LARGE ITEM.'];
const AMBLE = ['Amble: "Thank you. We do not run, though."', 'Amble: "You have grown. I remember your raincoat. It had frogs."', 'Amble: "Is the duck all right?"', 'Amble: "I counted cars, to pass the time. Then I counted them again, to be fair to them."'];
const NANA = ['Nana: "Sit. Eat. Tell me everything, and don\'t skip the eyes."', 'Nana: "There\'s seconds. There\'s always seconds."', 'Nana: "Look at the state of you. Wonderful."'];
const TOWER = (says) => D.TOWER_REPLIES[says] ?? `'${says}'? THE TOWER HAS LOOKED THAT UP, AND IT ISN'T ANYTHING. IT'S STILL WATCHING.`;
const FLOOR_Y = [[0, D.Y60], [D.Y60, D.Y88]], CABS = [D.CAB1, D.CAB2], LEVELS = [[1, 60], [60, 88]];

// Ten lamps, wherever you are: [x, y, z, color, how bright, how far]
const P2 = '#ff5aa0', B2 = '#6fdcff', V2 = '#a884ff', W2 = '#e6eeff', Y2 = '#ffd98a';
const LIGHTS = {
  roof: [[-10.4, 2.35, -5.5, Y2, 9, 9], [-9.6, 3.7, -0.9, P2, 13, 12], [-2, 7, -12.6, B2, 32, 20], [6, 7, -12.6, P2, 32, 20], [0, 3.6, 5, V2, 13, 13], [6.6, 3.2, 1, '#e6ff70', 9, 10], [-11.6, 2.4, 2.4, B2, 8, 8], [-4, 3.4, -5, P2, 9, 11], [22, 3.2, 0, W2, 12, 12], [13, 5, 0, B2, 12, 16]],
  hall: [[31.9, 7.6, -4.5, W2, 22, 16], [44.1, 7.6, -4.5, W2, 22, 16], [31.9, 7.6, 4.5, W2, 22, 16], [44.1, 7.6, 4.5, W2, 22, 16], [38, 7.6, -10.4, V2, 20, 14], [38, 7.6, 10.4, P2, 20, 14], [26, 3.6, 0, B2, 9, 11], [50.2, 3.6, 0, '#e6ff70', 9, 10], [54, 2.5, 0, W2, 6, 6], [21.8, 3, 0, B2, 8, 9]],
  works: [[33, 3.7, 0, W2, 9, 11], [41, 3.7, 0, W2, 9, 11], [49, 3.7, 0, W2, 9, 11], [46.5, 3.2, -9.1, B2, 15, 12], [31.4, 4.0, -11, P2, 9, 9], [36.8, 4.0, -7, '#e6ff70', 9, 9], [43.4, 6.3, 6.4, W2, 14, 14], [42.4, 6.6, 12.2, W2, 13, 12], [32.2, 3.6, 7.6, '#d7ff9a', 10, 11], [54, 2.5, 0, W2, 6, 6]],
  impound: [[44, 7.6, 0, W2, 26, 18], [35, 6.6, -7, P2, 17, 15], [35, 6.6, 7, V2, 17, 15], [53, 6.6, -7, B2, 17, 15], [53, 6.6, 7, P2, 17, 15], [44, 3.0, 2.6, B2, 7, 8], [35.5, 4, -11, W2, 10, 10], [52, 4, 11, W2, 10, 10], [28, 2.5, 0, W2, 6, 6], [60, 3.4, 0, '#e6ff70', 9, 9]],
  sky: [[56, 4, 0, W2, 9, 12], [60, 3.3, 1, '#e6ff70', 10, 10], [66.5, 4.5, 0, P2, 12, 14], [73.2, 3.3, 0, B2, 10, 11], [80, 4.5, 0, V2, 12, 14], [86.8, 3.3, 0, '#d7ff9a', 10, 11], [93.5, 4.5, 0, P2, 12, 14], [101.5, 3.2, 1.4, Y2, 13, 13], [105, 3, -0.2, P2, 11, 9], [104, 2.2, 2.6, Y2, 7, 7]],
};

export function createMap(ctx) {
  registerSounds(audio);
  const { root, interactables, m, S, bounds, SKY } = buildWorld(), ghost = ghosts(root);

  // ---------- State ----------
  let state = null, last = null, t = 0, lastTick = 0, wonAt = null, bookPage = 0, told = {}, looks = { k: -1, n: 0, at: 0 }, rec = null, shownZone = null, loopNo = null, eyeReads = -99, pulled = -99, pressed = -99, pending = null, trailAt = 0, saidHot = 0;
  const shown = {}, loops = {}, P = () => state?.puzzle, me = () => ctx.selfId(), hostNow = () => ctx.hostNow?.() ?? Date.now(), eye = () => ctx.camera.position;
  const V = (x, y, z) => new THREE.Vector3(x, y, z), at3 = (w) => (Array.isArray(w) ? w : w.getWorldPosition(V()).toArray());
  const play = (name, where, opts = {}) => audio.play(`af-${name}`, { position: where ? at3(where) : undefined, ...opts });
  const nameOf = (id) => state?.players?.find((pl) => pl.id === id)?.name ?? 'Somebody', slotOf = (id) => { const i = state?.players?.findIndex((pl) => pl.id === id) ?? 0; return state?.players?.[i]?.slot ?? Math.max(0, i); }, lookOf = (id) => { const q = state?.players?.find((pl) => pl.id === id); return { character: q?.character, accessory: q?.accessory ?? 'none' }; };
  const crewSize = (s = state) => Math.max(1, Math.min(8, s?.players?.length ?? 1)), minutes = (now = hostNow()) => (state?.startedAt ? Math.max(0, ((state.escapedAt ?? now) - state.startedAt) / 60000) : 0);
  const once = (key, value, fn) => { const k = JSON.stringify(value) ?? ''; if (shown[key] !== k) { shown[key] = k; fn(); } };
  const say = (text, ms = 6000) => ctx.toast(text, ms), nana = (volume = 0.6) => play('nana', null, { volume });
  const paint = (o, data) => (o.userData.tex ?? o.material.map).userData.redraw(data), show = (key, o, v) => once(key, v, () => o.userData.show(v));
  document.fonts?.ready.then(() => { for (const k of Object.keys(shown)) delete shown[k]; if (last) draw(P() ?? last, true); }).catch(() => {});
  const solidChanged = () => ctx.emit?.('colliders-changed');
  // Something that's only sometimes in the way. It turns solid once you're clear of it, and never around you
  const soft = new Set();
  const setSolid = (o, on) => { if (!on) { soft.delete(o); if (o.userData.collider || o.visible) { o.userData.collider = false; o.visible = false; solidChanged(); } return; } if (o.userData.collider && o.visible) return; o.visible = true; if (state) soft.add(o); else { o.userData.collider = true; solidChanged(); } };
  const ui = panels(ctx, P), H = Math.PI / 2, TAU = Math.PI * 2;
  const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt)), ease = (k) => k * k * (3 - 2 * k), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, wrapA = (a) => a - TAU * Math.round(a / TAU), turnTo = (a, b, rate, dt) => a + wrapA(b - a) * (1 - Math.exp(-rate * dt));
  const lampOn = (o, color, k = 1.4) => { const mat = o.isMaterial ? o : o.material; mat.color.set(color).multiplyScalar(k); };
  const feet = () => { const c = eye(); return [c.x, c.y - (ctx.isCrouching?.() ? 1.0 : 1.6), c.z]; };
  const holding = (p = P()) => (p ? HOLD_TARGETS.find((k) => p.holds[k] === me()) ?? null : null);

  // ---------- Which places are drawn ----------
  const SEEN = { roof: ['city', 'street', 'hall'], ledge: ['city', 'street', 'hall'], hall: ['city', 'street', 'hall'], cab1: ['city', 'hall'], 'cab1-top': ['city', 'works'], works: ['city', 'works'], cab2: ['works'], 'cab2-top': ['impound'], impound: ['city', 'impound'], sky: ['city', 'impound'] };
  function showZone(zone) {
    if (zone === shownZone) return;
    const now = SEEN[zone]; shownZone = zone;
    for (const [k, g] of Object.entries(m.zones)) { const on = now.includes(k); if (g.userData.on === on) continue; g.userData.on = on; g.traverse((o) => o.layers.set(on ? 0 : 31)); }
    const set = LIGHTS[zone === 'ledge' ? 'hall' : zone === 'cab1' ? 'hall' : zone === 'cab1-top' || zone === 'cab2' ? 'works' : zone === 'cab2-top' ? 'impound' : zone] ?? LIGHTS.roof, up = set === LIGHTS.works ? D.Y60 : set === LIGHTS.impound || set === LIGHTS.sky ? D.Y88 : 0;
    (zone === 'ledge' ? [...LIGHTS.hall.slice(0, 4), ...LIGHTS.hall.slice(6, 8), LIGHTS.roof[2], LIGHTS.roof[3], LIGHTS.roof[8], LIGHTS.roof[9]] : set).forEach(([x, y, z, color, k, far], i) => { const l = m.lights[i]; l.position.set(x, y + up, z); l.color.set(color); l.intensity = k; l.userData.k = k; l.distance = far; });
    const out = ['roof', 'ledge', 'sky'].includes(zone); m.hemi.intensity = out ? 1.75 : zone === 'hall' || zone === 'cab1' ? 1.5 : 2.1; m.key.intensity = out ? 1.25 : 1.1;
  }

  // ---------- Drawing the state ----------
  function apply(next) {
    state = next;
    const p = next.puzzle, q = last;
    last = JSON.parse(JSON.stringify(p));
    draw(p, !q);
    if (q) changes(q, p);
    if (next.startedAt && !told.start) { told.start = true; if (!q || stageOf(p) === 'street') setTimeout(() => { nana(0.8); say(D.SAY.start, 11000); }, 1200); }
    loops.rain ??= audio.emitter('af-rain', { volume: 0 }); loops.hum ??= audio.emitter('af-hum', { volume: 0 });
    const lit = p.bridge || p.done.bridge; if (lit !== Boolean(loops.light)) { loops.light?.stop?.(); loops.light = lit ? audio.emitter('af-light', { position: [14, 0.5, 0], volume: 0.7 }) : null; }
    D.BELLS.forEach(([x, z], i) => { const on = p.link.bells.some((b) => b.i === i) && !p.done.link, k = `bell${i}`; if (on !== Boolean(loops[k])) { loops[k]?.stop?.(); loops[k] = on ? audio.emitter('af-alarm', { position: [x, D.Y88 + 1.9, z], volume: 1.3 }) : null; } });
    ui.refresh();
  }
  m.boom.children.forEach((o) => { o.position.y -= 0.95; }); m.boom.position.y = 0.95; m.boom.k = 0; m.bridge.k = 0; m.front.k = 0; m.lids.k = 1; m.shutter.k = 0; m.glassTube.k = 0; m.lift.k = 0; m.cargo.forEach((o) => { o.at = ''; });
  m.gates.forEach((g) => { g.side = 0; g.open = 0; }); m.amble.walkT = 0;
  function draw(p, snap) {
    const n = crewSize(), lit = p.bridge || p.done.bridge, st = stageOf(p);
    m.letters.forEach((l) => { const on = !p.off.includes(l.c); if (l.is !== on) { l.is = on; l.t = snap ? -9 : t; l.mat.color.copy(on ? l.on : l.off); } });
    once('board', p.off, () => paint(m.board, { off: p.off }));
    m.bridgeSolid.forEach((o) => setSolid(o, lit)); setSolid(m.boomSolid, !lit); setSolid(m.frontSolid, !p.done.bridge);
    for (const c of [0, 1]) for (const f of [0, 1]) { const q = m.cabs[c][f]; show(`panel${c}${f}`, q.panel, cabReady(p, c) ? { lines: ['E'], color: C.acid, foot: f ? 'GO DOWN' : 'GO UP' } : { lines: ['–'], color: C.red, foot: 'LOCKED' }); show(`call${c}${f}`, q.call, !cabReady(p, c) ? { lines: ['–'], color: C.red, foot: 'LOCKED' } : p.cabs[c].at === f ? { lines: ['↔'], color: C.lime, foot: 'STEP IN' } : { lines: ['E'], color: C.blue, foot: 'CALL' }); }
    // the works
    ['table', 'lift', 'count'].forEach((k, i) => show(`lock${i}`, m.locks[i], { color: p.done[k] ? C.lime : C.red, foot: p.done[k] ? 'OPEN' : 'LOCKED' }));
    once('routes', p.game.routes, () => paint(m.tableTop, { routes: p.game.routes, colors: D.LINES.map((l) => l.color) }));
    m.dials.forEach((o, i) => once(`dial${i}`, p.dials[i], () => paint(o, { n: p.dials[i], color: D.LINES[i].color, name: D.LINES[i].name, glued: !i })));
    m.cargo.forEach((o, i) => { const on = p.lift.load.indexOf(i), place = on >= 0 ? `lift${on}` : `floor${p.cargo[i]}`; if (o.at === place) return; o.at = place; if (on >= 0) { setSolid(o.solid, false); return; } const up = p.cargo[i], [x, z] = D.cargoAt(i, up), y = up ? D.FREIGHT.deck : 0; o.g.position.set(x, y + 0.014, z); o.hit.position.set(x, y + 0.48, z); o.solid.position.set(x, y + 0.35, z); o.solid.userData.collider = false; o.solid.visible = false; setSolid(o.solid, true); });
    const plan = (g, way) => D.pass(p.heads, p.game.heads.counts, g, way);
    m.gates.forEach((q, g) => q.signs.forEach((o, way) => once(`sign${g}${way}`, Boolean(p.done.count || plan(g, way)), () => { const [a, b] = o.ends; paint(o, { a, b, open: Boolean(p.done.count || plan(g, way)) }); })));
    once('heads', [p.heads, p.done.count], () => m.heads.forEach((o) => paint(o, { n: p.heads, calm: p.done.count })));
    m.booths.forEach((o, i) => { const r = p.robot, on = st === 'robot' && i < Math.min(n, 8), turn = on && r.until && r.given[i] === null && (i === 0 || r.given[i - 1] !== null), said = on && r.given[i] !== null && r.given[i] !== undefined; show(`booth${i}`, o, { lines: on && turn ? [`BOOTH ${i + 1}`, 'YOUR TURN'] : on && !i && !r.until ? ['BOOTH 1', 'START'] : [`BOOTH ${i + 1}`], size: on ? 0.17 : 0.19, color: p.done.robot ? C.lime : !on ? '#8a7ab8' : said ? C.lime : turn ? C.acid : C.blue, foot: p.done.robot ? 'HELLO, FELLOW MACHINE' : !on ? 'NOT NEEDED' : said ? 'SAID IT' : turn ? 'E: TYPE IT' : 'E: SEE WHAT YOU DO' }); });
    // the impound
    m.glassSolid.forEach((o) => setSolid(o, !p.done.dance)); setSolid(m.shutterSolid, !p.done.link);
    if (snap) { m.boom.k = m.bridge.k = lit ? 1 : 0; m.front.k = p.done.bridge ? 1 : 0; m.glassTube.k = p.done.dance ? 1 : 0; m.shutter.k = p.done.link ? 1 : 0; m.lids.k = p.done.signs ? 0 : 1; if (p.won && wonAt === null) wonAt = performance.now() - 90000; }
  }

  // Things that just happened, told once to everybody (from the state, so nobody misses them)
  function changes(q, p) {
    const now = (k) => p.done[k] && !q.done[k], mine = me();
    let wait = 0; const tell = (text, ms, who = null) => { const at = wait; wait += ms - 1200; setTimeout(() => { if (!P() || (P().won && who !== 'end')) return; if (who === 'nana') nana(); else if (who === 'amble') play('amble', m.amble, { volume: 0.9 }); say(text, ms); }, at); };
    if (['signs', 'bridge', 'hall', 'table', 'lift', 'count', 'robot', 'dance', 'link'].some(now)) play('good', null, { volume: 0.5 });
    if (String(p.off) !== String(q.off)) play('buzz', [2, 7, -15], { volume: 0.9 });
    if (now('signs')) { eyeReads = t; tell(D.SAY.signs, 8000, 'nana'); }
    if (p.bridge !== q.bridge) { play(p.bridge ? 'bridge' : 'off', [12, 1, 0], { volume: 1 }); if (p.bridge && !p.done.bridge) say('The bridge is ON! Two of you, run across and hold both levers. Everybody else, stay EXACTLY where you are.', 7000); else if (!p.bridge && !p.done.bridge) say('A plate went dark, and the bridge with it.', 3500); }
    if (now('bridge')) { play('lever', [21.4, 1, 0]); tell(D.SAY.bridge, 8000, 'nana'); }
    if (p.caught && p.caught.at !== q.caught?.at) { const e = D.EYES[p.caught.i]; play('eye', [e.at[0], D.EYE_Y, e.at[1]], { volume: 1 }); say(p.caught.by === mine ? `"AHEM," says the ${D.KINDS[e.kind].name} eye, looking right at your hand.` : `"AHEM." An eye looked at ${nameOf(p.caught.by)}'s console.`, 4500); }
    if (p.allAt && !q.allAt && !p.done.hall) { play('hold', null, { volume: 0.7 }); say('Every console, all at once! Eight seconds. NOBODY MOVE.', 5000); }
    if (!p.allAt && q.allAt && !p.done.hall) play('lost', null, { volume: 0.5 });
    if (now('hall')) { play('shut', [38, 5, 0], { volume: 1 }); tell(D.SAY.hall, 7500, 'nana'); }
    for (const k of ['table', 'lift', 'count']) if (now(k)) tell(D.SAY[k], 7000);
    if (worksDone(p) && !worksDone(q)) tell(D.SAY.locks, 7000);
    if (p.calmAt && !q.calmAt && !p.done.table) play('hold', [46.5, D.Y60 + 1.2, -9.1], { volume: 0.8 });
    if (p.lift.went !== q.lift.went) play('lift', [D.LIFT.x, D.Y60 + 2, D.LIFT.z], { volume: 1 });
    else if (String(p.lift.load) !== String(q.lift.load)) play('clunk', [D.LIFT.x, D.Y60 + (p.lift.at ? 4 : 1), D.LIFT.z], { volume: 0.8 });
    if (p.row && p.row.at !== q.row?.at) { const [a, b] = p.row.pair, where = [41, D.Y60 + (p.lift.at ? 4 : 1), p.lift.at ? 12 : 6]; play('scuffle', where, { volume: 1.1 }); say(`The light goes, and in the dark ${D.CARGO[a].name} ${a === 3 ? 'grabs' : 'goes after'} ${D.CARGO[b].name}! Everything's back where it was. The lift is sulking.`, 7000); }
    if (now('robot')) { play('robot', [30, D.Y60 + 2, 0], { volume: 1 }); tell(D.SAY.robot, 7500, 'nana'); }
    if (p.robot.said && p.robot.said.at !== q.robot.said?.at && !p.done.robot) { const r = p.robot.said; if (r.k === 'good') { play('robot', [40, D.Y60 + 2, 0], { volume: 0.9 }); say(`Round ${p.robot.round} passed! "MOST ROBOTIC." Round ${p.robot.round + 1} is quicker.`, 6000); } else { play('no', null, { volume: 0.5 }); say(r.k === 'slow' ? 'Too slow: "HM. A HUMAN MIGHT DO THAT." New numbers, same round.' : `Booth ${r.i + 1} said ${r.got}, and it should have been ${r.is}. New numbers, same round.`, 7000); } }
    if (p.robot.until && !q.robot.until) play('robot', [32.4, D.Y60 + 1.6, -3.2], { volume: 0.7 });
    if (now('dance')) { play('glass', [44, D.Y88 + 2, 0], { volume: 1 }); tell(D.SAY.dance, 9000, 'nana'); }
    // the link
    if (p.done.dance && !p.done.link) {
      const was = q.link, is = p.link;
      for (const k of ['link0', 'link1']) if (q.holds[k] && !p.holds[k] && (is.heat[q.holds[k]] ?? 0) > 0.95) { play('hot', D.HANDLES[+k[4]].length ? [D.HANDLES[+k[4]][0], D.Y88 + 1.1, D.HANDLES[+k[4]][1]] : null, { volume: 0.9 }); if (q.holds[k] === mine) say('OW! Too hot. Shake it off, and let somebody else.', 4000); }
      if (was.prog > 4000 && !is.prog) { play('lost', null, { volume: 0.7 }); say('The link slipped all the way back. One hand on it, ALWAYS.', 5000); }
      if (is.rung !== was.rung && is.bells.length) say(is.bells.length > 1 ? 'Two alarms! Somebody at each, before the link feels it!' : 'An alarm! Somebody hit the bell, before the link feels it!', 4500);
      else if (was.bells.some((b) => !is.bells.some((c) => c.i === b.i)) && is.prog < was.prog - 4000 && is.prog) { play('lost', null, { volume: 0.6 }); say('Nobody got to that alarm. The link drops back.', 4000); }
    }
    if (now('link')) { play('awake', m.amble, { volume: 1 }); setTimeout(() => play('shutter', [58, D.Y88 + 2, 0], { volume: 1 }), 3200); tell(D.SAY.link, 7500, 'amble'); tell(D.SAY.first, 8500, 'amble'); }
    p.walk.open.forEach((v, k) => { if (v && v !== q.walk.open[k]) { play('whistle', m.amble, { volume: 1 }); setTimeout(() => play('brakes', [(D.LANES[k][0] + D.LANES[k][1]) / 2, D.Y88 + 1, -8], { volume: 1 }), 500); say('Up goes the glove, and everything stops. WALK!', 4000); } else if (!v && q.walk.open[k] && !p.won) { play('gone', [(D.LANES[k][0] + D.LANES[k][1]) / 2, D.Y88, 0], { volume: 0.8 }); if (k < 2) tell(D.SAY.lane[k], 6000, 'amble'); } });
    // elevators
    for (const c of [0, 1]) { const x = c ? 28 : 54; if (cabReady(p, c) && !cabReady(q, c)) play('ding', [x, FLOOR_Y[c][p.cabs[c].at] + 2, 0], { volume: 0.9 }); if (p.cabs[c].went !== q.cabs[c].went) { const f = p.cabs[c].at; play('doors', [x, FLOOR_Y[c][f ^ 1] + 1.5, 0], { volume: 0.9 }); if (riding(p, c) !== null) play('ride', null, { volume: 0.7 }); setTimeout(() => { play('ding', [x, FLOOR_Y[c][f] + 2, 0], { volume: 0.9 }); play('doors', [x, FLOOR_Y[c][f] + 1.5, 0], { volume: 0.9 }); }, RIDE_MS); } }
    if (p.won && !q.won) { wonAt = performance.now(); ctx.closePanel?.(); }
  }

  // ---------- The elevators ----------
  // The floor you're standing on, if you're inside elevator c and it has left (or gone) without your floor knowing yet
  function riding(p, c) { const pos = eye().toArray(); if (!inCab(pos, c)) return null; const f = Math.abs(pos[1] - 1.6 - FLOOR_Y[c][0]) < 3.4 ? 0 : Math.abs(pos[1] - 1.6 - FLOOR_Y[c][1]) < 3.4 ? 1 : null; return f === null || p.cabs[c].at === f ? null : f; }
  function elevators(p, now, dt) {
    let slide = 0;
    for (const c of [0, 1]) {
      const cab = p.cabs[c], moving = cabMoving(p, c, now), k = clamp((now - cab.went) / RIDE_MS), floor = moving ? Math.round(mix(LEVELS[c][cab.at ^ 1], LEVELS[c][cab.at], ease(k))) : LEVELS[c][cab.at];
      for (const f of [0, 1]) {
        const q = m.cabs[c][f], open = cabReady(p, c) && !moving && cab.at === f; q.k = damp(q.k ?? 0, open ? 1 : 0, 5, dt); for (const g of q.doors) { g.position.z = g.s * 1.27 * q.k; g.scale.z = 1 - 0.46 * q.k; }
        show(`count${c}${f}`, q.count, { lines: [`${moving ? (cab.at ? '▲ ' : '▼ ') : ''}${floor}`] });
        if (open !== q.open) { q.open = open; setSolid(q.solid, !open); if (!open) { const cam = eye(), door = q.face - q.side * 0.08; if (Math.abs(cam.x - door) < 0.5 && Math.abs(cam.z) < 1.4 && Math.abs(cam.y - 1.6 - FLOOR_Y[c][f]) < 3) ctx.teleport([inCab(cam.toArray(), c) ? q.face - q.side * 0.62 : q.face + q.side * 0.62, FLOOR_Y[c][f] + 0.01, clamp(cam.z, -1, 1)]); } }
      }
      const from = riding(p, c); if (from === null) continue;
      if (c === 0) slide = (from === 0 ? -1 : 1) * D.Y60 * ease(k);
      m.lights[9].position.y = FLOOR_Y[c][from] + 1.6 + Math.sin(now / 260) * 1.2;
      if (!moving) { const [x, , z] = feet(); ctx.teleport([x, FLOOR_Y[c][cab.at] + 0.01, z]); if (!told[`arrive${c}`] && cab.at) { told[`arrive${c}`] = true; setTimeout(() => { nana(); say(c ? D.SAY.impound : D.SAY.works, 7500); }, 900); } }
    }
    m.zones.city.position.y = slide;
    return slide;
  }

  // ---------- Every body there is, twice (as the host sees it) ----------
  const trails = {}; let all = [];
  function bodiesNow(p, now, s) {
    const f = feet(), list = [], phase = D.phaseOf(now), sample = now - trailAt > 95; if (sample) trailAt = now;
    const live = (id, x, y, z) => { if (sample) trails[id] = keepTrail(trails[id] ?? [], now, x, z); list.push({ id, echo: false, x, y, z, v: paceOf(trails[id] ?? []) }); };
    live(me(), ...f); for (const pl of s.players ?? []) { const o = pl.id === me() ? null : ctx.others.get(pl.id); if (o) live(pl.id, o.target.x, o.target.y, o.target.z); }
    for (const [id, e] of Object.entries(p.echoes)) { const q = echoAt(e.path, phase); if (q) list.push({ id, echo: true, ...q }); }
    return list;
  }
  function drawEchoes(p, dt, s) {
    for (const id of ghost.ids()) if (!p.echoes[id]) { const e = ghost.echo(id, lookOf(id), slotOf(id)); play('gone', e.mesh.position.toArray(), { volume: 0.5 }); ghost.drop(id); }
    for (const b of all) {
      if (b.echo) { const e = ghost.echo(b.id, lookOf(b.id), slotOf(b.id)), k = clamp(b.v / 3); e.hop += dt * (7 + b.v * 1.6) * (k > 0.05 ? 1 : 0); const near = Math.hypot(eye().x - b.x, eye().z - b.z); e.mesh.position.set(b.x, b.y + Math.abs(Math.sin(e.hop)) * 0.08 * k, b.z); e.mesh.rotation.set(0, b.yaw, Math.sin(e.hop) * 0.1 * clamp(b.v / 4 - 0.4), 'YXZ'); e.mesh.material.uniforms.opacity.value = 0.85 * clamp((near - 0.35) / 0.8, 0.08, 1); e.foot.position.set(b.x, b.y + 0.035, b.z); e.foot.visible = near > 0.5; } else if (b.v > 4.1) { const r = trails[b.id]; if (t - (r.ghostAt ?? -9) > 0.11) { r.ghostAt = t; const o = b.id === me() ? null : ctx.others.get(b.id); if (o || b.id === me()) ghost.trail(lookOf(b.id), slotOf(b.id), o ? [o.mesh.position.x, o.mesh.position.y, o.mesh.position.z] : [b.x, b.y, b.z], o ? o.yaw : ctx.camera.rotation.y); } }
    }
    void s; ghost.update(dt, eye(), t);
  }

  // ---------- F: remember the next eight seconds ----------
  const STEP = D.LOOP / D.SAMPLES;
  function startRec() { const now = hostNow(); rec = { at: now, next: Math.ceil(now / STEP), was: [now, ...feet(), ctx.camera.rotation.y], places: Array(D.SAMPLES).fill(null), n: 0 }; play('rec', null, { volume: 0.7 }); }
  function record(now) {
    if (!rec) return;
    const is = [now, ...feet(), ctx.camera.rotation.y], w = rec.was;
    while (rec.next * STEP <= now && rec.n < D.SAMPLES) { const k = clamp((rec.next * STEP - w[0]) / Math.max(1, is[0] - w[0])); rec.places[((rec.next % D.SAMPLES) + D.SAMPLES) % D.SAMPLES] = [mix(w[1], is[1], k), mix(w[2], is[2], k), mix(w[3], is[3], k), w[4] + wrapA(is[4] - w[4]) * k]; rec.next++; rec.n++; }
    rec.was = is; const left = Math.ceil((D.SAMPLES - rec.n) * STEP / 1000); if (left !== rec.left) { rec.left = left; if (left < 4 && left > 0) play('tick', null, { volume: 0.5 }); }
    if (rec.n >= D.SAMPLES) { const path = encodePath(rec.places); rec = null; act('echo', { path }); }
  }

  // ---------- Every frame ----------
  const rainAt = m.rain.geometry.attributes.position, spark = m.sparks.geometry.attributes.position, drops = Array.from({ length: rainAt.count / 2 }, (_, i) => { const r = D.seeded(i * 7919 + 13); return [r() * 26, r() * 14, r() * 26, 13 + r() * 5]; });
  const wet = (x, y, z) => (y < 45 ? x < 23.9 && !(x < D.BAR.x1 + 0.3 && z < D.BAR.z1 + 0.3 && y < 3.3) && z > -15.8 : y > 85 ? x > 58.1 : false);
  function weather(dt, zone, slide) {
    const cam = eye(), on = ['roof', 'ledge', 'hall', 'sky', 'impound'].includes(zone) || slide !== 0; m.rain.visible = on; if (!on) return;
    for (let i = 0; i < drops.length; i++) { const d = drops[i], x = cam.x - 13 + (((d[0] - cam.x) % 26) + 26) % 26, z = cam.z - 13 + (((d[2] - cam.z) % 26) + 26) % 26, y = cam.y - 6 + (((d[1] - t * d[3] - cam.y) % 14) + 14) % 14, ok = slide ? x > 56.2 || Math.abs(z) > 2.3 && x > 52.4 : wet(x, y, z), l = 0.34; if (ok) { rainAt.setXYZ(i * 2, x + 0.02, y, z); rainAt.setXYZ(i * 2 + 1, x, y + l, z); } else { rainAt.setXYZ(i * 2, 0, -90, 0); rainAt.setXYZ(i * 2 + 1, 0, -90, 0); } }
    rainAt.needsUpdate = true;
  }
  function splashes(zone, p) {
    const cam = eye(), base = zone === 'sky' ? D.Y88 : 0, party = wonAt !== null && zone === 'sky' ? (performance.now() - wonAt) / 1000 : -1;
    for (let i = 0; i < spark.count; i++) {
      if (party > 0 && party < 26 && i < 60) { const k = (party * 0.42 + i * 0.317) % 1, a = i * 2.4; spark.setXYZ(i, 102.6 + Math.cos(a) * (0.5 + (i % 7) * 0.55), D.Y88 + 4.8 - k * 4.4, Math.sin(a) * (0.5 + (i % 5) * 0.7)); continue; }
      const life = t * 2.1 + i * 0.61, turn = Math.floor(life), k = life - turn, r = D.seeded(((turn * 131 + i * 977) % 99991) + 3); r(); const x = cam.x + (r() - 0.5) * 18, z = cam.z + (r() - 0.5) * 18, on = (zone === 'roof' || zone === 'ledge' ? wet(x, 0.1, z) && (x < 7.6 || x > 20.3 && x < 23.6) && Math.abs(z) < (x > 8 ? 4.6 : 8.6) : zone === 'sky' && Math.abs(z) < 3.7 && (x > 58.2 && x < 61.4 || x > 71.6 && x < 74.9 || x > 85.1 && x < 88.4 || x > 98.6 && x < 106)) && k < 0.4; spark.setXYZ(i, on ? x : 0, on ? base + 0.03 + k * 0.12 : -80, on ? z : 0);
    }
    spark.needsUpdate = true; m.sparks.material.size = party > 0 && party < 26 ? 0.13 : 0.07; m.sparks.material.color.set(party > 0 && party < 26 ? [C.pink, C.acid, C.blue][Math.floor(t * 3) % 3] : '#d9e6ff'); void p;
  }
  const keyFrom = V(-5, 17, 7);
  function city(dt, zone, slide) {
    const cam = eye(); m.dome.position.set(cam.x, cam.y - slide, cam.z); carryLight(m.key, cam.x, Math.round(cam.y), cam.z, keyFrom);
    if (!SEEN[zone]?.includes('city')) return;
    const clock = hostNow() / 1000; let i = 0;
    for (const s of m.streams) { const [a, b] = m.spanOf(s.axis), L = b - a; for (let j = 0; j < s.n; j++) { const u = (((j * L) / s.n + ((j * 37) % 11) * 0.6 + clock * s.v) % L + L) % L, at = s.dir > 0 ? a + u : b - u, k = clamp(Math.min(u, L - u) / 8), y = s.y + Math.sin(clock * 0.7 + j * 2.1) * 0.25; if (s.axis === 'z') m.traffic.put(i++, s.at + ((j % 2) - 0.5) * 0.7, y, at, s.dir > 0 ? Math.PI : 0, k); else m.traffic.put(i++, at, y, s.at, s.dir > 0 ? -H : H, k); } }
    m.traffic.set(); m.bands.forEach((o) => { o.rotation.y = (o.userData.home ??= o.rotation.y) + o.userData.spin * t * 3; });
    m.moth.wings.forEach((w) => { w.rotation.y = -w.side * (0.45 + Math.sin(t * 2.2) * 0.42); }); m.moth.rotation.x = 0.25; m.moth.position.y = 8.6 + Math.sin(t * 2.2 + 1) * 0.25; m.koi.position.z = ((t * 2.6 + 40) % 130) - 65; m.koi.position.y = 27 + Math.sin(t * 0.6) * 1.6; m.koi.rotation.y = Math.sin(t * 1.3) * 0.08;
  }
  // The lanes' cars: they keep their distance, and they stop for him. Each has a place it would be in if nobody had ever
  // crossed (worked out from the shared clock), and hurries back toward it: so it's the same car for everybody
  const cars = m.laneRows.map((r) => Array.from({ length: r.n }, (_, j) => ({ s: null, v: r.v, home: 88 - j * 20 + ((j * 7) % 5) })));
  function lanes(p, now, dt, zone) {
    m.lanes.forEach((l, k) => { const open = p ? laneOpen(p, k, now) || p.won : false, left = p ? (p.walk.open[k] + D.WALK_MS - now) / 1000 : 0; if (open !== l.open) { l.open = open; l.solids.forEach((o) => setSolid(o, open)); l.waits.forEach((w) => setSolid(w.solid, !open)); } l.k = damp(l.k ?? 0, open ? 1 : 0, 8, dt); l.deck.visible = l.k > 0.02 && !(open && !p.won && left < 3 && (left * 4) % 1 < 0.3); l.deck.children[0].material.opacity = 0.92 * l.k; l.waits.forEach((w) => { w.g.visible = !open; w.g.children[0].material.opacity = 0.8 + Math.sin(t * 5) * 0.2; }); });
    if (zone !== 'sky' && zone !== 'impound') return;
    const STOP = -6.2; let i = 0; dt = Math.min(dt, 0.05);
    m.laneRows.forEach((r, n) => { const row = cars[n], stop = m.lanes[r.k].open; const drove = r.v * t; for (const c of row) { c.at = ((((c.home + drove + 90) % 180) + 180) % 180) - 90; c.s ??= c.at; } row.forEach((c, j) => { let late = c.at - c.s; late -= 180 * Math.round(late / 180); const cruise = r.v * (1 + clamp(late * 0.06, -0.25, 0.25)); const lead = row[(j + r.n - 1) % r.n], gap = (((lead.s - c.s) % 180) + 180) % 180 - 5.2; let want = Math.min(cruise, Math.max(0, gap - 0.8) * 1.7); if (stop && c.s < STOP + 0.4 && c.s + c.v * 0.28 < STOP + 1.6) want = Math.min(want, Math.max(0, STOP - c.s) * 1.9); c.v = Math.max(0, c.v + clamp(want - c.v, -34 * dt, 8 * dt)); }); row.forEach((c, j) => { c.s += c.v * dt; if (c.s > 90) c.s -= 180; const k = clamp((90 - Math.abs(c.s)) / 9); m.laneCars.put(i++, r.x, 0.62 + Math.sin(t * 1.7 + j + n) * 0.05, c.s * r.dir, r.dir > 0 ? Math.PI : 0, k, clamp((c.v - r.v) * 0.004, -0.06, 0.06)); }); });
    m.laneCars.set();
  }

  // The tower's big eye, and the six small ones
  const spotsNow = [], down = V(0, 0, -1), dir = V(), q4 = new THREE.Quaternion();
  const lookAt = (ball, from, to, rate, dt) => { dir.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]).normalize(); q4.setFromUnitVectors(down, dir); ball.quaternion.slerp(q4, 1 - Math.exp(-rate * dt)); };
  function eyes(p, st, now, dt, zone) {
    const n = crewSize(), cam = eye(), reading = t - eyeReads, shut = p.done.signs && reading > 3.4; m.lids.k = damp(m.lids.k, shut ? 0 : 1, 2.6, dt); for (const g of m.lids) g.rotation.z = -g.s * m.lids.k * (0.95 - 0.25 * Math.max(0, Math.sin(t * 0.9) ** 40 * 2.4));
    if (zone === 'roof' || zone === 'ledge') { const r = clamp(reading / 3.2), at = reading < 3.4 ? [-7 + ((r * 4) % 1) * 20, 10.6 - Math.floor(r * 4) * 2.75, -16] : (() => { const w = ctx.nearest?.(4, 0) ?? cam; return [Math.min(w.x, 19), w.y, w.z]; })(); lookAt(m.bigBall, [22.9, 17, 0], at, 6, dt); }
    if (!SEEN[zone].includes('hall')) return;
    const k = D.eyesFor(n), live = st === 'hall', spots = live ? spotsOf(all, n) : [];
    m.eyes.forEach((e, i) => {
      const awake = live && i < k, at = awake ? spots[i].at : D.EYES[i].console, q = (spotsNow[i] ??= [...at]); q[0] = damp(q[0], at[0], 9, dt); q[1] = damp(q[1], at[1], 9, dt); const [x, z] = D.EYES[i].at, y = D.EYE_Y;
      e.lidK = damp(e.lidK ?? 1, awake ? 0 : 1, 4, dt); e.spot.visible = e.beam.visible = awake; e.sight.visible = awake; e.spot.position.x = q[0]; e.spot.position.z = q[1]; e.spot.rotation.z = t * 0.6; e.lid.rotation.set(0, Math.atan2(-(q[0] - x), -(q[1] - z)), 0, 'YXZ'); e.lid.rotation.x = e.lidK * Math.PI * -0.95 + Math.max(0, Math.sin(t * 0.8 + i * 2) - 0.985) * -60 * (awake ? 1 : 0);
      lookAt(e.ball, [x, y, z], [q[0], 0, q[1]], 14, dt); dir.set(q[0] - x, -y, q[1] - z); const len = dir.length(); e.beam.scale.set(1, len, 1); e.beam.quaternion.setFromUnitVectors(V(0, -1, 0), dir.normalize()); e.beam.material.opacity = awake && !spots[i].home ? 0.16 : 0.1;
      const face = Math.atan2(cam.x - x, cam.z - z); e.plate.rotation.y = face; e.plate.position.x = x + Math.sin(face) * 0.16; e.plate.position.z = z + Math.cos(face) * 0.16;
      const seen = awake && D.watched(spots, i), held = p.holds[`console${i}`]; once(`pad${i}`, p.done.hall ? 'done' : !awake ? 'asleep' : held ? 'held' : seen ? 'seen' : 'free', () => paint(e.pad, { n: i, state: p.done.hall ? 'done' : !awake ? 'asleep' : held ? 'held' : seen ? 'seen' : 'free' }));
    });
    const held = D.EYES.slice(0, k).filter((_, i) => p.holds[`console${i}`]).length, left = p.allAt ? Math.max(0, Math.ceil((p.allAt + D.HOLD_MS - now) / 1000)) : 0;
    show('hallSign', m.hallSign, p.done.hall ? { lines: ['GOING UP'], color: C.lime } : live ? { lines: [p.allAt ? `HOLD STILL: ${left}` : `${held} OF ${k} CONSOLES HELD`], color: p.allAt ? C.acid : C.blue } : { lines: ['GOOD EVENING, NOBODY'], color: C.blue });
  }
  function plates(p, st, now, dt, zone) {
    if (!SEEN[zone].includes('street')) return;
    const n = D.platesFor(crewSize()), phase = D.phaseOf(now), live = st === 'bridge'; let lit = 0, want = 0;
    m.plates.forEach((o, i) => { const used = i < n, need = live && used && D.plateLit(i, phase), on = live && used && all.some((b) => onPlate(b, i)); if (need) { want++; if (on) lit++; } const look = p.done.bridge && used ? 'done' : !live || !used ? 'off' : `${need ? 1 : 0}${on ? 1 : 0}`; once(`plate${i}`, look, () => paint(o, { label: used && i < 2 ? (i ? 'BEATS 4-7' : 'BEATS 0-3') : '', color: look === 'done' ? C.lime : on ? C.lime : i < 2 ? C.acid : C.blue, on: on || look === 'done', need: need || look === 'done' })); });
    show('bridgeSign', m.bridgeSign, p.done.bridge ? { lines: ['BRIDGE', 'LOCKED ON'], color: C.lime, size: 0.27 } : !p.done.signs ? { lines: ['BRIDGE', 'OFF'], color: C.red, size: 0.32 } : p.bridge ? { lines: ['BRIDGE ON', 'HOLD THE LEVERS'], color: C.acid, size: 0.24 } : { lines: ['PLATES LIT', `${lit} OF ${want}`], color: C.blue, size: 0.3 }); shown.plates = [lit, want];
    m.levers.forEach((g, i) => { g.rotation.z = damp(g.rotation.z, p.holds[`lever${i}`] || p.done.bridge ? -0.6 : 0.6, 10, dt); });
    m.handle.rotation.x = Math.sin(clamp((t - pulled) / 0.7) * Math.PI) * 1.1; m.pots.forEach(() => {}); m.duck.rotation.y = Math.sin(t * 0.3) * 0.6;
  }
  function works(p, now, dt, zone) {
    if (zone !== 'works' && zone !== 'cab1-top' && zone !== 'cab2') return;
    // traffic control
    const phase = D.phaseOf(now), beat = Math.floor(phase / 1000), f = (phase % 1000) / 1000, R = p.game.routes, list = shown.bumpsOf === String(p.dials) ? shown.bumpList : (shown.bumpsOf = String(p.dials), shown.bumpList = D.bumps(R, p.dials));
    m.drones.forEach((g, i) => { const a = m.crossing(D.droneAt(R, p.dials, i, beat)), b = m.crossing(D.droneAt(R, p.dials, i, beat + 1)), k = ease(clamp((f - 0.12) / 0.8)), hit = list.some((q) => q.beat === beat && (q.a === i || q.b === i)); g.position.set(mix(a[0], b[0], k), 1.2 + Math.sin(t * 3 + i) * 0.012 + (hit && !p.done.table ? Math.abs(Math.sin(f * 14)) * 0.05 * (1 - f) : 0), mix(a[1], b[1], k)); g.rotation.z = hit && !p.done.table ? Math.sin(f * 30) * 0.3 * (1 - f) : 0; });
    const here = p.done.table ? [] : list.filter((q) => q.beat === beat); m.bang.forEach((o, i) => { const q = here[i]; o.visible = false; if (!q) return; const s = q.swap !== undefined, a = m.crossing(q.at), b = s ? m.crossing(q.swap) : a, k = s ? clamp((f - 0.45) / 0.35) : clamp(f / 0.4); if (k <= 0 || k >= 1) return; o.visible = true; o.position.x = (a[0] + b[0]) / 2; o.position.z = (a[1] + b[1]) / 2; o.scale.setScalar(0.7 + k * 1.6); o.material.opacity = 1 - k; });
    if (here.length && shown.bumpBeat !== beat) { const c = eye(); if (Math.hypot(c.x - 46.5, c.z + 9.1) < 8) play('bump', [46.5, D.Y60 + 1.2, -9.1], { volume: 0.55 }); } shown.bumpBeat = beat;
    once('board2', [beat, p.dials, p.done.table, Boolean(p.calmAt)], () => { const per = Array(8).fill(0); if (!p.done.table) for (const q of list) per[q.beat]++; paint(m.board2, { beat, per, done: p.done.table, calm: p.calmAt ? Math.max(0, Math.ceil((p.calmAt + D.LOOP - now) / 1000)) : 8 }); });
    // freight
    const L = p.lift, k = ease(clamp((now - L.went) / D.LIFT.ms)), up = L.at ? k : 1 - k, y = up * D.FREIGHT.deck, moving = lifting(p, now); m.lift.position.y = 0.05 + y;
    m.cargo.forEach((o, i) => { const on = L.load.indexOf(i); if (on >= 0) { const [x, , z] = m.liftAt(on); o.g.position.set(x, y + 0.13, z); o.hit.position.set(x, y + 0.6, z); } const row = p.row && p.row.pair.includes(i) ? clamp(1 - (now - p.row.at) / 1900) : 0; o.g.rotation.z = row ? Math.sin(t * 34 + i) * 0.35 * row : 0; });
    m.floorLamps.forEach((o, i) => { const on = !moving && L.at === i || p.done.lift; o.b = damp(o.b ?? 0, on ? 1 : 0.06, 9, dt); lampOn(o, '#fff2c0', 1.9 * o.b); show(`dark${i}`, m.darkSigns[i], on ? { lines: ['LIGHT ON'], color: C.lime } : { lines: ['DARK'], color: C.red }); }); if (zone === 'works') { m.lights[6].intensity = 5 + 10 * m.floorLamps[0].b; m.lights[7].intensity = 4 + 10 * m.floorLamps[1].b; }
    m.sends.forEach((g, i) => { g.k = Math.max(0, (g.k ?? 0) - dt / 0.8); g.rotation.x = 0.5 - Math.sin(g.k * Math.PI) * 1.0; void i; });
    m.recount.position.y = 1.03 - 0.035 * clamp(1 - (t - pressed) / 0.4);
    m.robots.forEach((g, i) => { const b = 1 + Math.sin(t * 1.3 + i * 2) * 0.015; g.scale.set(1, b, 1); g.eyes.forEach((e) => { e.material.opacity = 1; e.scale.x = 0.7 + Math.sin(t * 1.3 + i * 2) * 0.2; }); });
    turnstiles(p, dt);
  }
  // Four gates that open for you if there's anybody left (as they see it) to let out
  function turnstiles(p, dt) {
    const [x, y, z] = feet(), there = y > D.Y60 - 1 && y < D.Y60 + 1.5;
    m.gates.forEach((q, g) => {
      const dirn = g < 2 ? 1 : -1, d = (q.along ? x - q.x : z - q.z) * dirn, off = Math.abs(q.along ? z - q.z : x - q.x), near = there && off < 0.75 && Math.abs(d) < 1.6, jumped = Math.abs(d - (q.was ?? d)) > 0.9; q.was = d;
      if (!near || jumped) q.side = d < 0 ? -1 : 1; else if (q.side < 0 && d > 0.34) { q.side = 1; if (!p.done.count) act('gate', { g, way: 0 }); } else if (q.side > 0 && d < -0.34) { q.side = -1; if (!p.done.count) act('gate', { g, way: 1 }); }
      const way = q.side < 0 ? 0 : 1, ok = Boolean(p.done.count || D.pass(p.heads, p.game.heads.counts, g, way)); setSolid(q.bar, !ok); once(`post${g}`, ok, () => lampOn(q.col, ok ? C.lime : C.red, ok ? 0.8 : 1.3)); const go = ok && near && Math.abs(d) < 1.35; q.open = damp(q.open, go ? 1 : 0, 11, dt); const swing = (way ? -1 : 1) * dirn; for (const leaf of q.leaves) { leaf.rotation.y = (q.along ? 0 : -H) + leaf.s * swing * q.open * 1.35; leaf.children[0].material.color.set(ok ? C.lime : C.red).multiplyScalar(1.1); leaf.children[0].material.opacity = ok ? 0.3 : 0.6; }
    });
  }
  // The ring, the link and the four bells
  const hits = new Map(); let link = { prog: 0, heat: {} }, linkFrom = null, linkCopy = null;
  function impound(p, st, now, dt, zone) {
    if (!['impound', 'cab2-top', 'sky'].includes(zone)) return;
    const n = crewSize(), w = D.dancersFor(n), phase = D.phaseOf(now), beat = Math.floor(phase / 1000), f = (phase % 1000) / 1000, live = st === 'dance', lit = live ? D.danceFor(p.game.dance, w) : null;
    if (live) { for (const b of all) if (D.inBeat(phase)) for (const i of lit[beat]) if (onRing(b, i)) hits.set(beat * D.RING + i, now); for (const [k, at] of hits) if (now - at > D.LOOP + 300 || !lit[Math.floor(k / D.RING)].includes(k % D.RING)) hits.delete(k); }
    m.ring.forEach((o, i) => { const on = live && lit[beat].includes(i), soon = live && !on && f > 0.55 && lit[(beat + 1) % 8].includes(i), stood = live && all.some((b) => onRing(b, i)); once(`ring${i}`, [p.done.dance, on, soon, stood], () => lampOn(o, p.done.dance ? '#2a6a52' : on ? (stood ? C.lime : C.pink) : soon ? '#8a2a5c' : stood ? '#4a4478' : '#241b40', on ? 1.25 : 1)); });
    m.glassTube.k = clamp(m.glassTube.k + (p.done.dance ? dt / 3.4 : 0)); m.glassTube.position.y = ease(m.glassTube.k) * 5.4;
    if (p.done.dance && !p.done.link) { if (linkFrom !== p) { linkFrom = p; linkCopy = { link: JSON.parse(JSON.stringify(p.link)), holds: { ...p.holds }, game: p.game }; } if (linkCopy.link.at && now - linkCopy.link.at < 90000) linkOn(linkCopy, now, n); link = linkCopy.link; } /* (carries on from the last news, a little every frame) */
    const k = p.done.link ? 1 : p.done.dance ? link.prog / D.LINK.need : 0, need = live ? D.lightsIn(lit) : 0, label = live ? `RING: ${hits.size} OF ${need} LIGHTS` : p.done.link ? 'GOOD EVENING' : p.done.dance ? `THE LINK: ${Math.floor(k * 100)}%` : 'DO NOT WAKE'; m.linkSigns.forEach((o, i) => show(`link${i}`, o, { k: live ? Math.min(1, hits.size / (need - D.SLACK)) : Math.round(k * 100) / 100, label, color: p.done.link ? C.lime : live ? C.pink : C.blue })); shown.dance = [hits.size, need];
    m.handles.forEach((o, i) => { const id = p.holds[`link${i}`], q = id ? link.heat?.[id] ?? 0 : 0; lampOn(o, st === 'link' ? (q > 0.75 ? C.red : q > 0.45 ? C.amber : id ? C.acid : C.blue) : p.done.link ? C.lime : '#2b2148', st === 'link' && !id ? 1 + Math.sin(t * 5) * 0.4 : 1.4); });
    m.bells.forEach((b, i) => { const on = st === 'link' && p.link.bells.some((q) => q.i === i); b.g.rotation.z = on ? Math.sin(t * 40) * 0.2 : 0; lampOn(b.mat, on ? (Math.sin(t * 16) > 0 ? C.red : C.acid) : '#5a3a58', on ? 1.7 : 1); lampOn(b.b, on ? C.lime : C.red, on ? 1.6 : 0.7); });
    m.shutter.k = clamp(m.shutter.k + (p.done.link && now - (p.when.link ?? 0) > 3200 ? dt / 2.7 : 0)); m.shutter.position.y = ease(m.shutter.k) * 4.38; m.swing.rotation.x = Math.sin(t * 1.6) * 0.16; m.snow.rotation.y = t * 0.22;
    amble(p, st, now, dt);
  }
  // Amble: asleep on his feet, and then very much awake
  const road = { x: D.MIDDLE[0], z: D.MIDDLE[1], ry: 0 };
  function amble(p, st, now, dt) {
    const g = m.amble, up = p.done.link, since = up ? (now - (p.when.link ?? 0)) / 1000 : 0; g.k = damp(g.k ?? 0, up ? 1 : 0, 1.8, dt);
    g.eyes.forEach((e, i) => lampOn(e, up && since > 0.4 + i * 0.8 ? (Math.sin(t * 0.9 + i * 0.02) > 0.992 ? '#3c5a4c' : '#6dffb0') : '#3c5a4c', up && since > 0.4 + i * 0.8 ? 1.4 : 1)); lampOn(g.mouth, up && since > 1.6 ? '#ffb25a' : '#5a3c28', 1.2);
    let to = [D.MIDDLE[0], D.MIDDLE[1]], face = 0, palm = 0, sayIt = up ? 'wait' : 'sleep', haste = 2.5;
    if (p.won) { to = [103.2, 1.0]; face = Math.PI; palm = 0.75 + Math.sin(t * 7) * 0.12; sayIt = 'heart'; haste = 3.2; } else if (st === 'cross' && since > 5.5) {
      const xs = [...all.filter((b) => !b.echo && b.y > D.Y88 - 2)].map((b) => b.x), k = D.LANES.findIndex(([, x1]) => xs.some((x) => x < x1 - 0.3));
      if (k < 0) { to = [102.4, 0.4]; face = H; sayIt = 'heart'; } else if (laneOpen(p, k, now)) { to = [(D.LANES[k][0] + D.LANES[k][1]) / 2, -1.55]; face = 0; palm = 1; sayIt = 'walk'; haste = 5; } else { to = [D.LANES[k][0] - 0.75, 2.35]; face = H; const mine = looks.k === k ? looks.n : 0; sayIt = p.walk.looked[k][me()] ? 'wait' : D.LOOKS[Math.min(2, mine)]; haste = 3.4; }
    }
    const dx = to[0] - road.x, dz = to[1] - road.z, d = Math.hypot(dx, dz), go = up && d > 0.06; if (d > 30 && up) { road.x = to[0]; road.z = to[1]; }
    // out from behind the handles first
    const via = road.x < 47.5 && to[0] > 48 && Math.abs(road.z) < 0.4 ? [48, 0] : to, vx = via[0] - road.x, vz = via[1] - road.z, vd = Math.hypot(vx, vz) || 1; if (go) { const s = Math.min(vd, haste * dt); road.x += (vx / vd) * s; road.z += (vz / vd) * s; g.walkT += dt * haste * 2.6; }
    road.ry = turnTo(road.ry, go && d > 0.3 ? Math.atan2(-vx, -vz) : face, 7, dt); const stepUp = Math.hypot(road.x - D.MIDDLE[0], road.z - D.MIDDLE[1]) < 1.35 ? 0.2 : 0; g.y = damp(g.y ?? 0.2, stepUp, 9, dt); const bob = go ? Math.abs(Math.sin(g.walkT)) * 0.05 : 0; g.position.set(road.x, g.y + bob, road.z); g.rotation.y = road.ry;
    g.legs.forEach((l, i) => { l.position.y = 0.52 + (go ? Math.max(0, Math.sin(g.walkT + i * Math.PI)) * 0.12 : 0); l.rotation.x = go ? Math.sin(g.walkT + i * Math.PI) * 0.35 : 0; }); g.head.rotation.x = mix(-0.42, 0, g.k) + (up ? Math.sin(t * 1.1) * 0.03 : Math.sin(t * 0.8) * 0.02); g.head.rotation.y = up && !go ? Math.sin(t * 0.7) * 0.35 : 0; g.body.rotation.z = go ? Math.sin(g.walkT) * 0.05 : 0;
    g.palm = damp(g.palm ?? 0, palm, 6, dt); g.arms[1].rotation.x = mix(0.12, 2.75, g.palm) + (go && !palm ? Math.sin(g.walkT) * 0.4 : 0); g.arms[1].rotation.z = 0.1; g.arms[0].rotation.x = 0.15 + (go ? -Math.sin(g.walkT) * 0.25 : 0); g.arms[0].rotation.z = -0.08;
    once('chest', sayIt, () => paint(g.chest, { say: sayIt }));
  }

  // At a curb you really have to look: left, right, and left again
  function looking(p, st, now) {
    if (st !== 'cross') return;
    const pos = eye().toArray(), k = D.LANES.findIndex((_, i) => D.onCurb(pos, i)); if (k < 0 || laneOpen(p, k, now) || p.walk.looked[k][me()]) { looks = { k: -1, n: 0, at: 0 }; return; }
    if (looks.k !== k || (looks.n && now - looks.at > D.LOOK_MS)) looks = { k, n: 0, at: now };
    const z = -Math.cos(ctx.camera.rotation.y), side = z < -0.72 ? 'left' : z > 0.72 ? 'right' : null;
    if (side === D.LOOKS[looks.n]) { if (!looks.n) looks.at = now; looks.n++; play('step', null, { volume: 0.6, rate: [1, 0.8, 1.2][looks.n - 1] }); if (looks.n === 3) { act('looked', { k }); looks.n = 0; } }
  }
  // Nobody falls very far around here
  function caught(p, zone) {
    const [x, y] = feet(); let to = null;
    if (y < -7 && y > -400) to = x > 14 && zone !== 'roof' ? [22, 0.01, 0] : [6.2, 0.01, 3]; else if (y > 14 && y < D.Y60 - 5) to = [48, D.Y60 + 0.01, 0]; else if (y > D.Y60 + 12 && y < D.Y88 - 6.5) { const i = D.LANES.findIndex(([a, b]) => x < (a + b) / 2), k = i < 0 ? 3 : i; to = [k === 0 ? 60 : k === 3 ? 100 : (D.LANES[k - 1][1] + D.LANES[k][0]) / 2, D.Y88 + 0.01, 0]; }
    if (!to) return; if (rec) rec = null; ctx.teleport(to); play('drone', null, { volume: 0.8 }); say('A delivery drone catches you by the collar and puts you back. "SIGN HERE, PLEASE."', 4500); void p;
  }

  function update(dt, s) {
    t = ctx.time?.(dt) ?? t + dt; const p = s?.puzzle;
    if (!p) { city(dt, 'roof', 0); weather(dt, 'roof', 0); splashes('roof'); lobbyGhosts(dt); return; }
    const now = hostNow(), st = stageOf(p), mins = minutes(now); if (soft.size) { softSolids([...soft], solidChanged); for (const o of soft) if (o.userData.collider) soft.delete(o); }
    const slide = elevators(p, now, dt), zone = D.zoneOf(eye().toArray()); showZone(zone); all = bodiesNow(p, now, s);
    city(dt, zone, slide); weather(dt, zone, slide); splashes(zone, p); drawEchoes(p, dt, s); record(now); plates(p, st, now, dt, zone); eyes(p, st, now, dt, zone); works(p, now, dt, zone); lanes(p, now, dt, zone); impound(p, st, now, dt, zone); looking(p, st, now); caught(p, zone);
    // the bridge, its barrier, and the tower's front door
    const lit = p.bridge || p.done.bridge; m.bridge.k = damp(m.bridge.k, lit ? 1 : 0, 7, dt); m.bridge.visible = m.bridge.k > 0.03; m.bridge.children[0].material.opacity = m.bridge.k; m.boom.k = damp(m.boom.k, lit ? 1 : 0, 5, dt); m.boom.rotation.x = -m.boom.k * 1.45; m.front.k = damp(m.front.k, p.done.bridge ? 1 : 0, 3, dt); m.front.forEach((g) => { g.position.z = g.s * 1.56 * m.front.k; });
    for (const l of m.letters) { const e = t - l.t; if (e < 0.5) { const on = Math.sin(e * 90 + l.t * 7) > 0 ? !l.is : l.is; l.mat.color.copy(on ? l.on : l.off); } else if (!l.calm || l.calm !== l.t) { l.calm = l.t; l.mat.color.copy(l.is ? l.on : l.off); } }
    // the city's beat: everybody hears the same eight seconds
    const no = Math.floor(now / D.LOOP); if (no !== loopNo) { if (loopNo !== null && s.startedAt) play(p.done.link ? 'home' : ['roof', 'ledge', 'hall', 'cab1'].includes(zone) ? 'street' : 'works', null, { bus: 'music', volume: p.won ? 0 : 0.55 }); loopNo = no; }
    const wetK = ['roof', 'ledge'].includes(zone) ? (eye().x < D.BAR.x1 && eye().z < D.BAR.z1 ? 0.35 : 0.8) : zone === 'sky' ? 0.7 : zone === 'hall' || zone === 'cab1' ? 0.16 : 0.05; loops.rainK = damp(loops.rainK ?? 0, wetK, 3, dt); once('rainV', Math.round(loops.rainK * 50), () => loops.rain?.setVolume?.(loops.rainK)); once('humV', wetK < 0.5, () => loops.hum?.setVolume?.(wetK < 0.5 ? 0.5 : 0));
    // nudge the host (the first in the list often, the others now and then, in case the first has wandered off)
    const i = s.players?.findIndex((q) => q.id === me()) ?? 0, often = ['bridge', 'hall', 'dance', 'link', 'cross'].includes(st) ? 230 : 700; if (s.startedAt && !p.won && performance.now() - lastTick > (i <= 0 ? often : 1300 + i * 170) && (st !== 'street')) { lastTick = performance.now(); ctx.request('tick', {}); }
    if (s.startedAt && !p.won) for (const [k, at, text] of [['half', D.JOB_MINUTES / 2, D.SAY.half], ['late', D.JOB_MINUTES - 10, D.SAY.late], ['midnight', D.JOB_MINUTES, D.SAY.midnight]]) if (!told[k] && mins >= at) { told[k] = true; if (mins < at + 1) { nana(); say(text, 8000); } }
    { const c = document.querySelector('.af-booth .clock'); if (c && p.robot.until) { const left = Math.max(0, Math.ceil((p.robot.until - now) / 1000)); if (c.textContent !== `${left}`) c.textContent = `${left}`; } }
    m.van.position.y = 0.34 + Math.sin(t * 1.4) * 0.03; m.nanaArm.rotation.z = -0.25 + Math.sin(t * (p.won ? 7 : 1.8)) * (p.won ? 0.45 : 0.12);
    if (p.won) finale(); void saidHot;
  }

  // ---------- Home ----------
  const beats = new Set();
  function finale() {
    if (wonAt === null) return;
    const el = (performance.now() - wonAt) / 1000, at = (k, sec, fn) => { if (el >= sec && !beats.has(k)) { beats.add(k); if (el < 45) fn(); } };
    at('home', 0.2, () => { nana(0.9); say(D.SAY.won, 8000); }); at('tune', 0.8, () => play('finale', null, { volume: 0.9 })); at('quack', 5, () => play('quack', [100.1, D.Y88 + 0.4, 3.3], { volume: 1 })); at('amble', 7.2, () => { play('amble', m.amble, { volume: 1 }); say('Amble: "Everybody across? Everybody ACROSS. Good. Then I believe I am off duty."', 8000); });
  }

  // ---------- What the crosshair says ----------
  const left = (until) => Math.max(0, Math.ceil(((until ?? 0) - hostNow()) / 1000)), wait = (k) => (left(P().jam[k]) ? ` · wait ${left(P().jam[k])} s` : '');
  function prompt(obj) {
    const p = P(); if (!p) return '';
    const u = obj.userData, now = hostNow(), st = stageOf(p), mine = holding(p), n = crewSize();
    switch (u.id) {
      case 'note': return `E · ${D.NOTES[u.note].title}`;
      case 'board': return p.done.signs ? 'The street\'s breakers' : 'E · The street\'s breakers'; case 'handle': return p.done.signs ? 'The big handle. The tower has read enough.' : `E · Make the tower look${wait('signs')}`;
      case 'vend': return `E · ${u.sells === 'HOT SOUP' ? 'Hot soup' : 'Dry socks'}`; case 'duck': return 'E · A duck'; case 'drone': return 'E · Fly back to the roof';
      case 'lever': { const by = p.holds[`lever${u.i}`]; return p.done.bridge ? '' : !p.bridge ? 'A lever. It\'s dead while the bridge is off.' : by ? (by === me() ? 'Keep holding E!' : `${nameOf(by)} has this one`) : 'Hold E · The lever'; }
      case 'console': { const by = p.holds[`console${u.i}`]; return p.done.hall ? '' : u.i >= D.eyesFor(n) ? 'This console is asleep' : by ? (by === me() ? 'Keep holding E!' : `${nameOf(by)} has this one`) : D.watched(spotsOf(all, n), u.i) && st === 'hall' ? `The ${D.KINDS[D.EYES[u.i].kind].name} eye is looking right at it` : 'Hold E · The console'; }
      case 'cab': return !cabReady(p, u.c) ? '' : cabMoving(p, u.c, now) ? (p.cabs[u.c].at ? 'Going up' : 'Going down') : `E · ${p.cabs[u.c].at ? 'Down' : 'Up'}`;
      case 'call': return !cabReady(p, u.c) ? (u.c ? (worksDone(p) ? 'MACHINES ONLY. It wants proof.' : 'Three locks: traffic, freight, headcount') : 'The elevator is waiting for every console at once') : cabMoving(p, u.c, now) ? 'On its way' : p.cabs[u.c].at === u.floor ? 'It\'s here. Step in.' : 'E · Call the elevator';
      case 'dial': return p.done.table ? '' : !u.i ? 'NOODLES are always on time (glued)' : `E · ${D.LINES[u.i].name}: ${u.by > 0 ? 'one second earlier (+1)' : 'one second later (−1)'}`;
      case 'cargo': { const c = D.CARGO[u.i], on = p.lift.load.includes(u.i); return p.done.lift ? '' : lifting(p, now) ? c.name.replace(/^the /, 'The ') : on ? `E · Take ${c.name} off the lift` : p.cargo[u.i] !== p.lift.at ? `${c.name.replace(/^the /, 'The ')} · the lift is on the other floor` : p.lift.load.length >= D.LIFT.room ? `${c.name.replace(/^the /, 'The ')} · the lift is full` : `E · Put ${c.name} on the lift`; }
      case 'send': return p.done.lift ? '' : lifting(p, now) ? 'It\'s moving' : p.lift.at === u.floor ? `E · Send the lift ${u.floor ? 'down' : 'up'}${p.lift.load.length ? '' : ', empty'}${wait('lift')}` : `E · Call the lift ${u.floor ? 'up' : 'down'}${wait('lift')}`;
      case 'recount': return p.done.count ? '' : 'E · Back to tonight\'s numbers';
      case 'booth': return p.done.robot ? 'HELLO, FELLOW MACHINE' : st !== 'robot' ? `Booth ${u.i + 1}. It isn't on yet.` : u.i >= Math.min(8, n) ? `Booth ${u.i + 1}. Not needed tonight.` : `E · Booth ${u.i + 1}`;
      case 'robot': return 'E · A robot, recharging'; case 'toy': return 'E · What\'s this?'; case 'nana': return 'E · Nana Volt';
      case 'link': { const by = p.holds[`link${u.i}`], heat = link.heat?.[me()] ?? 0; return p.done.link ? '' : !p.done.dance ? '' : by ? (by === me() ? 'Keep holding E!' : `${nameOf(by)} has this one`) : heat > 0.35 ? 'Your hands are still too hot' : 'Hold E · The link'; }
      case 'bell': return st === 'link' && p.link.bells.some((b) => b.i === u.i) ? (mine ? 'You\'ve got the link! Somebody else!' : 'E · STOP THAT NOISE') : 'An alarm bell. Quiet, for now.';
      case 'amble': return p.done.link ? 'E · Pat Amble' : p.done.dance ? 'E · Amble, asleep' : '';
    }
    return '';
  }

  // ---------- Pressing E ----------
  async function act(action, payload) { const res = await ctx.request(action, payload); react(action, payload ?? {}, res, null); return res; }
  function interact(obj) {
    const p = P(); if (!p) return;
    const u = obj.userData, now = hostNow(), any = (a) => say(a[p.pats % a.length], 5500), pat = (list, sound, where) => { play(sound, where, { volume: 0.8 }); any(list); act('pat'); };
    switch (u.id) {
      case 'note': act('read', { note: u.note }); play('page', null, { volume: 0.4 }); return openNote(u.note);
      case 'board': return openBoard(); case 'handle': return p.done.signs ? say('It\'s read all it wants to read.', 3000) : pullHandle();
      case 'vend': return pat(VEND[u.sells], 'clunk', null); case 'duck': return pat(DUCK, 'quack', m.duck);
      case 'drone': ctx.teleport([6.2, 0.01, 3]); play('drone', null, { volume: 0.8 }); return say('"ONE PASSENGER. THIS WAY UP." You\'re back on the roof.', 3500);
      case 'lever': case 'console': case 'link': { const target = `${u.id}${u.i}`; pending = target; return act('hold-start', { target }).then((r) => { pending = null; return r; }); }
      case 'cab': case 'call': return cabMoving(p, u.c, now) ? null : u.id === 'call' && cabReady(p, u.c) && p.cabs[u.c].at === u.floor ? say('It\'s right here. Step in.', 2500) : act('ride', { c: u.c });
      case 'dial': return act('dial', { i: u.i, by: u.by }); case 'cargo': return act('cargo', { i: u.i }); case 'send': return act('send'); case 'recount': return act('recount');
      case 'booth': return stageOf(p) === 'robot' && u.i < Math.min(8, crewSize()) ? openBooth(u.i) : say(p.done.robot ? 'The booth hums. It\'s proud of you.' : 'It isn\'t on yet. All three locks have to be open first.', 3000);
      case 'robot': play('robot', m.robots[u.i], { volume: 0.5, rate: 0.7 }); act('pat'); return say(ROBOTS[u.i], 5000); case 'toy': play('click', null, { volume: 0.4 }); return say(TOYS[u.i], 6500);
      case 'bell': return act('bell', { i: u.i }); case 'amble': return p.done.link ? pat(AMBLE, 'amble', m.amble) : p.done.dance ? pat(ASLEEP, 'click', m.amble) : null; case 'nana': return pat(NANA, 'nana', m.nana);
    }
  }
  const pullHandle = () => { pulled = t; play('lever', [-13.4, 1.4, -4.6], { volume: 0.8 }); return act('show'); };

  // What everybody sees and hears when someone does something. by: who did it (null: I did)
  function react(action, payload, r, by) {
    if (!r) return;
    const mine = by === null;
    if (!r.ok) {
      if (r.reason === 'not-that') { eyeReads = t; if (!mine) pulled = t; play('no', [22, 12, 0], { volume: 1 }); setTimeout(() => say(`The big eye reads the street. "${TOWER(r.says)}"`, 8000), mine ? 1400 : 1400); return; }
      if (!mine || ['tick', 'gate', 'hold-end'].includes(action) || ['feud', 'sum-wrong'].includes(r.reason)) return;
      const text = r.reason === 'jammed' ? `${action === 'show' ? 'The tower\'s still thinking about that' : 'The lift\'s still sulking'}: ${r.left} more second${r.left === 1 ? '' : 's'}.` : action === 'echo' && r.reason === 'bad' ? 'That one came out blurred. Try again.' : REASONS[r.reason];
      if (text) { play('no', null, { volume: 0.4 }); say(text, 3800); }
      return;
    }
    switch (action) {
      case 'echo': play('echo', mine ? null : ctx.others.get(by)?.mesh, { volume: 0.7 }); if (mine) say(r.first ? 'There you go again. Your afterimage does those eight seconds forever. F makes a new one, Q lets it go.' : 'Your afterimage has learned something new.', r.first ? 7000 : 3000); break;
      case 'show': if (!mine) pulled = t; break;
      case 'hold-start': play(r.target.startsWith('lever') ? 'lever' : 'hold', mine ? null : ctx.others.get(by)?.mesh, { volume: 0.6 }); break;
      case 'dial': play('click', [46.5, D.Y60 + 1, -9.1], { volume: 0.6 }); break;
      case 'send': { const f = P().lift.at ^ 1; for (const i of [f]) m.sends[i].k = 1; break; }
      case 'gate': play('gate', [m.gates[r.g].x, D.Y60 + 1.2, m.gates[r.g].z], { volume: 0.7 }); if (mine && r.fresh !== undefined) { const [out, into] = P().game.heads.counts[r.g][r.way], [a, b] = D.gateEnds(r.g, r.way); say(`${D.NOOKS[a]} −${out}, ${D.NOOKS[b]} ${into ? `+${into}` : 'never noticed'}.${r.fresh ? ' That\'s in the notebook now (B).' : ''}`, 4000); } break;
      case 'recount': pressed = t; play('clunk', [36.2, D.Y60 + 1, -3.9], { volume: 0.7 }); break;
      case 'answer': play('click', mine ? null : ctx.others.get(by)?.mesh, { volume: 0.6 }); break;
      case 'bell': play('bellhit', [D.BELLS[payload.i][0], D.Y88 + 1.9, D.BELLS[payload.i][1]], { volume: 1 }); break;
      case 'looked': play('good', null, { volume: 0.3, rate: 1.3 }); if (mine) { const p = P(), k = payload.k; if (!laneOpen(p, k, hostNow())) { const q = [...(state.players ?? [])].filter((o) => p.walk.looked[k][o.id]).length; say(`Left, right, and left again. Well looked! ${q} of you so far.`, 3500); } } break;
      case 'read': if (r.fresh && mine) say('Copied into the notebook (B) for everybody.', 3000); break;
    }
  }

  // ---------- Panels ----------
  const openNote = (k) => ui.open(D.NOTES[k].title, (b) => b.append(paper(D.NOTES[k].text)), { wide: true });
  function openBoard() {
    ui.open('Halide Street, signs', (b, p) => {
      const says = D.reading(p.off), out = h('div', { class: 'screen-text', textContent: `THE STREET SAYS:\n${says || '(nothing at all)'}` });
      b.append(out, h('div', { class: 'af-breakers' }, ...D.LETTERS.map((c) => { const on = !p.off.includes(c); return h('button', { type: 'button', class: on ? 'on' : 'off', disabled: p.done.signs, on: { click: () => act('breaker', { i: D.LETTERS.indexOf(c) }) } }, c, h('small', { textContent: on ? 'ON' : 'OFF' })); })), h('div', { class: 'row', style: 'margin-top:14px;text-align:center' }, btn('Pull the big handle', () => { ctx.closePanel(); pullHandle(); }, 'primary', { disabled: p.done.signs })), small('One breaker for each letter, on every sign at once. The signs, in order: ' + D.SIGNS.map((s) => s.word).join(', ') + '.'));
    }, { wide: true, watch: (p) => [p.off, p.done.signs] });
  }
  function openBooth(i) {
    const mine = ctx.draft(`booth:${i}`, { typed: '' }); play('click', null, { volume: 0.4 });
    ui.open(`Booth ${i + 1}`, (b, p) => {
      const r = p.robot, s = r.steps[i]; if (!s) return void b.append(small('This booth is switched off.'));
      const go = () => { const v = Number.parseInt(mine.v.typed.replace(/[^\d-]/g, ''), 10); if (Number.isFinite(v)) act('answer', { i, v }).then((q) => { if (q?.ok || q?.reason === 'sum-wrong') mine.reset(); }); }, ready = i === 0 || (r.given[i - 1] !== null && r.given[i - 1] !== undefined), said = r.given[i] !== null && r.given[i] !== undefined;
      const field = h('input', { type: 'text', inputMode: 'numeric', maxLength: 6, autocomplete: 'off', ariaLabel: 'Your number', disabled: said || !r.until, on: { keydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } } } });
      mine.bind(field, 'typed');
      b.append(h('div', { class: 'af-booth' }, small(`Round ${r.round + 1} of ${D.ROUNDS}`), h('div', { class: 'clock', textContent: r.until ? String(Math.max(0, left(r.until))) : `${D.roundMs(r.steps.length, r.round) / 1000} s` }), h('div', { class: 'op', textContent: i === 0 ? `START WITH ${r.start}` : `TAKE BOOTH ${i}'S NUMBER` }), h('div', { class: 'op', textContent: D.OPS[s.op].text(s.a) }),
        said ? small(`You said ${r.given[i]}. ${i === r.steps.length - 1 ? '' : `Shout it to booth ${i + 2}!`}`) : r.until ? h('div', {}, field, ' ', btn('Say it', go, 'primary')) : i === 0 ? btn('Start the clock', () => act('begin'), 'primary') : small('Read yours out loud to the others. Then somebody presses START at booth 1.'),
        small(said ? 'Robots don\'t change their minds.' : !r.until ? '' : ready ? 'Type what YOU get, and press Enter.' : `Booth ${i} hasn't said a number yet. LISTEN for it.`)));
      if (r.until && !said) setTimeout(() => { field.focus(); field.setSelectionRange?.(field.value.length, field.value.length); }, 30);
    }, { watch: (p) => [p.robot.round, p.robot.go, p.robot.given, Boolean(p.robot.until)], shut: (p) => p.done.robot, onClose: () => {} });
  }
  function openBook() {
    play('page', null, { volume: 0.4 });
    let body = null;
    const gates = (p) => { const line = (g, way) => { const [a, b] = D.gateEnds(g, way), k = p.known[g][way]; return `${D.NOOKS[a]} → ${D.NOOKS[b]}:  ${k ? `${D.NOOKS[a]} −${k[0]}, ${D.NOOKS[b]} +${k[1]}${k[0] === k[1] ? '' : k[0] > k[1] ? `   (${k[0] - k[1]} vanish${k[0] - k[1] === 1 ? 'es' : ''})` : `   (${k[1] - k[0]} out of thin air)`}` : '?'}`; }; return `THE BOARD NOW:  ${D.NOOKS.map((q, i) => `${q} ${p.heads[i]}`).join('   ')}\nTonight's numbers:  ${D.NOOKS.map((q, i) => `${q} ${p.game.heads.start[i]}`).join('   ')}\n\nWHAT EACH GATE DOES (walked through once, it's written down here):\n\n${[0, 1, 2, 3].map((g) => `${line(g, 0)}\n${line(g, 1)}`).join('\n\n')}`; };
    const freight = (p) => { const list = (f) => D.CARGO.filter((_, i) => p.cargo[i] === f && !p.lift.load.includes(i)).map((c) => c.name).join(', ') || 'nothing'; return `DOWN HERE: ${list(0)}\nUP ON THE DECK: ${list(1)}\nON THE LIFT (${p.lift.at ? 'up' : 'down'}): ${p.lift.load.map((i) => D.CARGO[i].name).join(', ') || 'nothing'}\nTRIPS SO FAR: ${p.trips}\n\nIN THE DARK, KEEP APART:\n· the big magnet, and anything metal: the wind-up mouse, the roller skate, the robot puppy, the trombone\n· the robot puppy, and anything that rolls, squeaks or bounces: the wind-up mouse, the roller skate, the rubber duck, the beach ball`; };
    const kinds = Object.values(D.KINDS).map((k) => `${k.name}\n${k.does}`).join('\n\n');
    const pages = () => { const p = P(), read = Object.keys(p.read); return [
      { title: 'What we\'ve read', el: () => paper(read.length ? read.map((k) => `${D.NOTES[k].title.toUpperCase()} (${D.NOTES[k].where})\n${D.NOTES[k].text}`).join('\n\n· · ·\n\n') : 'Nothing yet. Whatever any of you reads out there is copied here for everybody. Nana\'s notes are in the noodle bar.') },
      { title: 'The street', el: () => paper(`THE SIGNS, IN ORDER: ${D.SIGNS.map((s) => s.word).join(', ')}\n\nSWITCHED OFF: ${p.off.join(' ') || 'nothing'}\nTHE STREET SAYS: ${D.reading(p.off) || '(nothing)'}`) },
      ...(p.done.bridge ? [{ title: 'The eyes', el: () => paper(p.read.doorman ? `${kinds}\n\nThey see about five meters. Stand still, and you're furniture. An afterimage that walks never gets tired of being looked at.` : 'There\'s a page about them somewhere in the hall. Try the doorman\'s desk.') }] : []),
      ...(p.done.hall ? [{ title: 'The freight lift', el: () => paper(p.read.lift ? freight(p) : 'There\'s a card with the rules by the freight lift.') }, { title: 'The gates', el: () => paper(gates(p)) }] : []) ]; };
    const redo = () => { const all2 = pages(); bookPage = (bookPage + all2.length) % all2.length; body.replaceChildren(h('div', { class: 'af-tabs' }, ...all2.map((q, i) => btn(q.title, () => { bookPage = i; redo(); }, i === bookPage ? 'on' : ''))), all2[bookPage].el()); };
    ui.open('The notebook', (b) => { body = h('div'); b.append(body); redo(); }, { wide: true, watch: (p) => [p.read, p.off, p.known, p.heads, p.cargo, p.lift.load, p.done], onKey: (e) => { if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') { bookPage += e.code === 'ArrowRight' ? 1 : -1; redo(); return true; } return false; } });
  }
  function openHints() {
    let text = 'Nana, in your ear: "Stuck? Ask. Once for a nudge, twice for a shove, three times and I\'ll just tell you."'; nana(0.4);
    const said = ctx.draft('hints', { text: '' }, () => { text = said.v.text; const el = document.querySelector('#panel-body .screen-text'); if (el) el.textContent = text; });
    if (said.v.text) text = said.v.text;
    ui.open('Ask Nana', (b, p) => {
      const ids = availableHints(p), out = h('div', { class: 'screen-text', textContent: text }), name = (id) => D.HINTS.find((x) => x.id === id).name, put = (id, n) => { text = `${name(id)} · ${n}/3\n"${D.hintText(P(), id, n, crewSize())}"`; const el = document.querySelector('#panel-body .screen-text') ?? out; el.textContent = text; };
      b.append(out, h('div', { class: 'list' }, ...ids.map((id) => { const used = p.hints[id] ?? 0; return h('button', { type: 'button', on: { click: () => { if (used >= 3) return put(id, 3); act('hint', { puzzle: id }).then((r) => { if (r?.ok) { nana(0.4); said.set({ text: `${name(id)} · ${r.level}/3\n"${D.hintText(P(), id, r.level, crewSize())}"` }); } else react('hint', {}, r, null); }); } } }, name(id), h('small', { textContent: used ? `${used} of 3 asked${used < 3 ? ' · press for the next' : ''}` : 'Not asked yet' })); })));
      if (ids.some((id) => p.hints[id])) b.append(h('div', { class: 'af-tabs', style: 'margin-top:10px' }, ...ids.flatMap((id) => Array.from({ length: p.hints[id] ?? 0 }, (_, i) => btn(`${name(id)} ${i + 1}`, () => put(id, i + 1))))));
    }, { wide: true, watch: (p) => [p.hints, availableHints(p)] });
  }

  // In the lobby the bridge is on already, and four afterimages are running across it
  const RUN = [['ember', 4.2, -0.7, -H], ['sky', 8.6, 0.55, -H], ['jade', 11.9, -0.4, -H], ['orchid', 15.4, 0.3, -H]];
  function lobbyGhosts(dt) { RUN.forEach(([who, x, z, yaw], i) => { const e = ghost.echo(`lobby${i}`, { character: who, accessory: 'none' }, i); e.hop += dt * 13; const at = -1 + ((x + t * 2.6) % 21); e.mesh.position.set(at, Math.abs(Math.sin(e.hop)) * 0.11, z); e.mesh.rotation.set(0, yaw, Math.sin(e.hop) * 0.12, 'YXZ'); e.foot.position.set(at, 0.04, z); }); ghost.update(dt, null); }
  { const p = createPuzzle(); p.bridge = true; p.done.signs = true; last = null; draw(p, true); m.bridge.k = 1; m.boom.rotation.x = -1.45; m.lids.k = 1; for (const g of m.lids) g.rotation.z = -g.s * 0.95; m.bigBall.quaternion.setFromUnitVectors(down, V(-22, -13, 5).normalize()); m.eyes.forEach((e) => { e.spot.visible = e.beam.visible = e.sight.visible = false; e.lid.rotation.x = -Math.PI * 0.95; }); m.plates.forEach((o, i) => paint(o, { label: '', color: i % 3 ? C.blue : C.lime, on: i % 3 === 0, need: true })); m.lanes.forEach((l) => { l.deck.visible = false; }); showZone('roof'); m.bridgeSign.userData.show({ lines: ['BRIDGE', 'ON'], color: C.lime, size: 0.32 }); lobbyGhosts(0.01); }

  // ---------- HUD ----------
  function status(s) {
    const p = s.puzzle, n = s.players?.length ?? 1, now = hostNow();
    if (!s.startedAt) return `Waiting for the crew: ${n} of at least 4`;
    if (p.won) return 'Amble is home';
    const st = stageOf(p), ok = (k) => (p.done[k] ? '✓' : '–'), secs = (ms) => Math.max(0, Math.ceil(ms / 1000)), [lit, want] = shown.plates ?? [0, 0], [got, need] = shown.dance ?? [0, 0];
    const lane = p.walk.open.findIndex((v, k) => laneOpen(p, k, now)), next = D.LANES.findIndex(([, x1]) => s.players.some((q) => q.position && q.position[0] < x1 - 0.3)), k = Math.max(0, next), room = { players: new Map(s.players.map((q) => [q.id, q])), puzzle: p };
    const line = { street: 'Make the street tell the tower something', bridge: p.bridge ? 'THE BRIDGE IS ON. Two of you: hold both levers' : `Plates lit: ${lit} of ${want}`, hall: p.allAt ? `HOLD STILL: ${secs(p.allAt + D.HOLD_MS - now)}` : `Consoles held: ${D.EYES.slice(0, D.eyesFor(n)).filter((_, i) => p.holds[`console${i}`]).length} of ${D.eyesFor(n)}`, works: `Traffic ${ok('table')}  Freight ${ok('lift')}  Headcount ${ok('count')}`, robot: `Robot test, round ${p.robot.round + 1} of ${D.ROUNDS}${p.robot.until ? `: ${secs(p.robot.until - now)}` : ''}`, dance: `The ring: ${got} of ${need} lights in one loop (${need - D.SLACK} will do)`, link: `The link: ${Math.floor((link.prog / D.LINK.need) * 100)}%${p.link.bells.length ? ' · ALARM!' : ''}`, cross: lane >= 0 ? `WALK: ${secs(p.walk.open[lane] + D.WALK_MS - now)}` : next < 0 ? 'Everybody across? Everybody across' : `Lane ${k + 1} of 3 · looked both ways: ${Object.keys(p.walk.looked[k]).length} of ${needed(room, k)}` }[st];
    return `${D.clockAt(minutes(now))} · beat ${D.beatOf(now)} · ${line}`;
  }
  const PLACES = { ledge: 'The ledge', hall: 'The Hall of Eyes', cab1: 'The glass elevator', 'cab1-top': 'The glass elevator', cab2: 'The service elevator', 'cab2-top': 'The service elevator', impound: 'Floor 88, the impound', sky: 'The crosswalk in the sky' };
  function placeName() { const { x, y, z } = eye(), k = D.zoneOf([x, y, z]); if (k === 'roof') return x < D.BAR.x1 && z < D.BAR.z1 ? 'Moth Tea' : x > D.ROOF.x1 ? 'The bridge' : 'The roof'; if (k === 'works') { if (z < -D.HUB.z) return x > D.GATES_ROOM.x1 ? 'Traffic control' : 'The turnstiles'; if (z > D.HUB.z) return x > D.LOUNGE.x1 ? 'Freight' : 'The robots\' lounge'; return 'Floor 60, the works'; } return PLACES[k] ?? ''; }

  return {
    root,
    background: SKY,
    fog: new THREE.Fog(SKY, 34, 190),
    bounds,
    interactables,
    named: { amble: m.amble, duck: m.duck, nana: m.nana },
    lobbyView: { position: [-5.6, 2.5, 7.4], lookAt: [12, 4.6, -5] },
    intro: { ...INTRO, see: () => showZone(D.zoneOf(eye().toArray())) },
    help: 'WASD move · Shift sprint · Space jump · C crouch · E use (hold for levers) · F remember 8 seconds · Q let go · B notebook · H hints · Enter chat · Esc menu',
    apply, prompt, interact,
    release() { if (holding() || pending) ctx.request('hold-end', {}); },
    event(msg) { react(msg.action, msg.payload ?? {}, msg.result, msg.from ?? msg.id ?? msg.by ?? ''); },
    update,
    movers: () => (shownZone === 'impound' || shownZone === 'sky' ? [{ x: road.x, z: road.z, r: 0.46, y0: D.Y88, y1: D.Y88 + 2.4 }] : []),
    key(e) {
      const p = P(); if (!p) return false;
      if (e.code === 'KeyH') { openHints(); return true; }
      if (e.code === 'KeyB') { openBook(); return true; }
      if (e.code === 'KeyF') { if (e.repeat || p.won) return true; if (!state.startedAt) say(REASONS['need-four'], 3000); else if (rec) { rec = null; play('gone', null, { volume: 0.4 }); say('Never mind. Nothing remembered.', 2500); } else startRec(); return true; }
      if (e.code === 'KeyQ') { if (rec) { rec = null; play('gone', null, { volume: 0.4 }); } else if (p.echoes[me()]) act('echo-off'); return true; }
      return false;
    },
    hud(s) {
      const p = s.puzzle, mineIs = Boolean(p.echoes[me()]), on = holding(p), heat = link.heat?.[me()] ?? 0, st = stageOf(p), nx = st === 'cross' && looks.k >= 0 ? `<b>LOOK ${D.LOOKS[Math.min(2, looks.n)].toUpperCase()}</b> · ` : '';
      const head = rec ? `<b>REMEMBERING: ${rec.left ?? 8}</b> · <kbd>F</kbd> never mind · ` : `${on ? `<b>HOLDING ON${on.startsWith('link') ? `: ${Math.min(99, Math.round(heat * 100))}% hot` : ''}</b> · ` : st === 'link' && heat > 0.02 ? `<b>Hands ${Math.round(heat * 100)}% hot</b> · ` : ''}${nx}<kbd>F</kbd> ${mineIs ? 'new afterimage · <kbd>Q</kbd> let it go' : 'remember 8 seconds'} · `;
      return { status: status(s), holding: `${head}${placeName()} · <kbd>B</kbd> notebook · <kbd>H</kbd> hints` };
    },
    heldBy: () => null,
    playerTag: (pl) => { const p = state?.puzzle; if (!p) return ''; const on = HOLD_TARGETS.find((k) => p.holds[k] === pl.id); return `${on ? ' · holding on' : ''}${p.echoes[pl.id] ? ' · twice' : ''}`; },
    ending(s) {
      const p = s.puzzle, secs = Math.round((s.escapedAt - s.startedAt) / 1000), mins = secs / 60, slips = Object.entries(p.slips), k = p.hintCount, names = (s.players ?? []).map((pl) => pl.name).join(', '), early = Math.floor(D.JOB_MINUTES - mins);
      return {
        title: 'Everybody Across',
        lines: [
          mins < D.JOB_MINUTES ? `Amble was home at ${D.clockAt(mins)}, ${early > 0 ? `${early} minute${early === 1 ? '' : 's'} before midnight` : 'with seconds to spare'}. He has already straightened everybody's collars.` : `Amble was home at ${D.clockAt(mins)}. At midnight the tower asked if he was sure. He said no, thank you, ${Math.max(2, Math.floor((mins - D.JOB_MINUTES) * 4))} times.`,
          { text: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, stat: true },
          `You left ${p.made} afterimage${p.made === 1 ? '' : 's'} around the city. The tower still thinks there are ${s.players.length * 2} of you.`,
          slips.length ? `Along the way: ${slips.map(([a, c]) => `${a}${c > 1 ? ` (x${c})` : ''}`).join(', ')}.` : 'Not one eye, not one scuffle, not one wrong sum. Nana wants to hire you.',
          k ? `Nana gave ${k} hint${k > 1 ? 's' : ''}, and enjoyed every one.` : 'Nobody asked Nana anything. She talked anyway.',
          `The crew: ${names}. The duck got across, too, in its own time.`,
        ],
        delay: 15000,
      };
    },
    dispose() { for (const l of Object.values(loops)) l?.stop?.(); root.traverse((o) => { o.geometry?.dispose?.(); }); },
  };
}
export { TINTS };
