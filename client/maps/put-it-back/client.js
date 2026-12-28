// Put It Back, the players' side: draws the camp, the vault and the ride from the room state, and turns aiming and E into actions for the host
// (rules.js). Where the boulder and the carts are is worked out from the host's clock. The close-ups are in panels.js.
import * as THREE from 'three';
import { audio } from '../../audio.js';
import { settled, softSolids } from '../../drop.js';
import { h } from '../panel-kit.js';
import { buildWorld } from './world.js';
import { registerSounds } from './sounds.js';
import { makePanels } from './panels.js';
import * as V from './vault.js';
import * as B from './boulder.js';
import * as R from './rails.js';
import * as W from './words.js';
import { WORDS, PAGES } from './tongue.js';
import { FORKS, cell } from './data.js';
import { PICS, armed, createPuzzle, forkNow, handOf, isHeld, legNow, linesOf, loadedCells, signOf, stageOf, trapsSet, wordsIn, SAND_SHOWS } from './rules.js';
import { INTRO } from './intro.js';

const { damp, clamp } = THREE.MathUtils, H = Math.PI / 2, { GAP, SPOTS } = V, SIDES = ['LEFT', 'RIGHT'];
const REASONS = {
  'need-two': 'This takes at least two of you. Wait for somebody.', finished: 'It\'s back. Nothing left to do.', bad: 'That doesn\'t do anything.', 'too-far': 'Get a little closer.', 'already-done': 'That\'s already done.', 'not-yet': 'Not yet.', 'no-hint': 'Miss Thripp has nothing more to say about that one.', gone: 'Somebody has it.', taken: 'Somebody\'s sitting there.', sitting: 'Not while you\'re sitting in a cart.', rolling: 'Please stay seated until the cart has stopped.',
  'hands-full': 'Your hands are full. Q puts that down.', 'empty-handed': 'You aren\'t carrying anything.', 'not-here': 'That doesn\'t go here.', inked: 'That one is in ink.', 'page-short': 'Every word on the page needs a sign first.', 'stamp-wrong': 'At least one of the three is wrong. It doesn\'t say which.', 'ring-wrong': 'A puff of dust in your face. All four rings start over.',
  'no-fit': 'It doesn\'t fit there.', 'not-loaded': 'It clicks, but nothing\'s armed. All five racks have to be in the feather wall.', 'lever-wrong': 'It won\'t catch. A safe tile isn\'t what the carving says it is.', 'no-wedge': 'That needs a wedge. They\'re on the rack at the foot of the ramp.', 'not-up': 'The boulder has to be up against the notch, and held there.', 'wedge-wrong': 'The wedge pops out and skitters down the ramp. Not that one, or not that side.', hot: 'The brake is glowing. It needs the next fork to cool off.',
  'no-jar': 'You need a jar for that.', 'jar-full': 'That one\'s full.', 'jar-empty': 'There\'s nothing in it.', 'sack-heavy': 'Too heavy. The bag tips itself out, a little smugly.', 'sack-light': 'Too light. The bag tips itself out, a little smugly.', 'answer-wrong': 'That isn\'t the answer.', grammar: 'The right words. But not in his order.', handful: 'One handful at a time.', 'no-bag': 'The hook wants the bag of sand.', 'no-weight': 'The pedestal shivers. The bag of sand should be on the hook first.', 'no-spoon': 'Somebody has to be here with the spoon.', 'too-late': 'Too late, you\'re over the switch.',
};
const JOB = { stamp: 'The stamp pad is drying', rings: 'The rings are stuck', gallery: 'The lever is winding back', weigh: 'The bag is swinging', clerk: 'He has his eyes shut', guest: 'The ink is drying', swap: 'The pedestal is still trembling' };
const why = (r) => (r.reason === 'jammed' ? `${JOB[r.job] ?? 'Wait'} · ${r.left} s` : r.reason === 'winded' ? `You're out of puff · ${r.left} s` : REASONS[r.reason] ?? '');
const JAR = ['the left jar', 'the middle jar', 'the right jar'], cap1 = (s) => s[0].toUpperCase() + s.slice(1);
const PLACE = { camp: 'The camp', hall: 'The hall', gallery: 'The feather gallery', ramp: 'The ramp', counting: 'The counting room', gap: 'The gap', treasury: 'The treasury', dining: 'The dining room', platform: 'The platform', rails: 'The rails', doorway: 'A doorway' };
const pick = (list, n) => list[Math.abs(n) % list.length];

export function createMap(ctx) {
  registerSounds(audio);
  const { root, interactables, m, bounds, SKY, K } = buildWorld();

  // ---------- State ----------
  let state = null, last = null, t = 0, heard = 0, fresh = true, sentTick = 0, holding = null, letGo = false, sayUntil = 0, featherAt = -9, featherWait = 0, fellAt = 0, headingWas = null, ducked = false, beamAt = null, clatterAt = -9, wakeAt = -9, sandHit = null, inCave = false, shakeAt = -9, wasD = 0, dIn = 0;
  let aimedRing = null, farSign = null, lookedAt = 0; // which ring the crosshair is on (for F), and which carving, from farther away than an arm
  const shown = {}, loops = {}, told = {}, soft = [], glides = new Map(), P = () => state?.puzzle, me = () => ctx.selfId(), hostNow = () => ctx.hostNow?.() ?? Date.now(), eye = () => ctx.camera.position, vec = (x, y, z) => new THREE.Vector3(x, y, z);
  const at3 = (w) => (Array.isArray(w) ? w : w.getWorldPosition(vec()).toArray()), play = (id, where, opts = {}) => audio.play(`pb-${id}`, { position: where ? at3(where) : undefined, ...opts });
  const once = (key, value, fn) => { const k = JSON.stringify(value) ?? ''; if (shown[key] !== k) { shown[key] = k; fn(); } }, paint = (o, data) => o.userData.tex.userData.redraw(data), solidChanged = () => ctx.emit?.('colliders-changed');
  const setSolid = (o, on) => { if (o.userData.want === on) return; o.userData.want = on; const i = soft.indexOf(o); if (i >= 0) soft.splice(i, 1); if (on && state) { o.visible = true; softSolids([o], solidChanged); if (!o.userData.collider) soft.push(o); } else { o.userData.collider = on; o.visible = on; } solidChanged(); };
  const glide = (key, to, set, rate = 8) => { let g = glides.get(key); if (!g) { g = { k: to }; glides.set(key, g); set(to); } g.to = to; g.set = set; g.rate = rate; if (fresh && g.k !== to) { g.k = to; set(to); } return g.k; };
  const others = () => [...ctx.others.values()], nameOf = (id) => (id === me() ? 'You' : state?.players?.find((q) => q.id === id)?.name ?? 'Somebody'), mySeat = () => P()?.seats[me()];
  const say = (text, ms = 5000) => { if (text) ctx.toast(text, ms); };
  const tell = (text, ms = 6500, sound = null, where = null) => { const now = performance.now(), at = Math.max(now, sayUntil); sayUntil = at + ms - 1100; setTimeout(() => { if (!P()) return; if (sound) play(sound, where, { volume: 0.8 }); say(text, ms); }, at - now); }; // bigger news waits its turn
  document.fonts?.ready.then(() => { for (const k of Object.keys(shown)) delete shown[k]; if (P()) draw(P()); }).catch(() => {});

  const darkness = h('div', { id: 'pb-dark' }); document.body.append(darkness);
  const air = K.hit([-0.3, -0.3, -0.3], [0.3, 0.3, 0.3], 'air'); air.visible = false; // what you aim at when you're sitting, or throwing sand
  const far = K.hit([-0.2, -0.2, -0.2], [0.2, 0.2, 0.2], 'sign'), aimable = [], ray = new THREE.Raycaster(); far.visible = false; ray.far = 16; root.traverse((o) => { if (o.isMesh && (o.userData.blocksAim || o.userData.id) && o !== far && o !== air) aimable.push(o); });
  const { ui, openSign, openBook, openLoader, openWriter, openHints, openPapers, rowsOf } = makePanels({ ctx, P, act, play, why, hostNow });
  for (const s of m.slabSolids) { s.userData.collider = s.visible = false; s.userData.want = false; }

  // ---------- Drawing the state ----------
  function apply(next) {
    const p = next.puzzle, q = last; fresh = !q || q.game.seed !== p.game.seed || !state; state = next; last = JSON.parse(JSON.stringify(p));
    if (fresh) { heard = p.news.at(-1)?.n ?? 0; headingWas = null; sayUntil = 0; for (const k of Object.keys(told)) if (k !== 'start') delete told[k]; }
    if (holding === 'push' && q?.push[me()] && !p.push[me()]) holding = null;
    if (holding === 'brake' && q?.ride?.brake?.by === me() && p.ride?.brake?.by !== me()) holding = null;
    draw(p); if (q && !fresh) changes(q, p); fresh = false;
    if (next.startedAt && told.start !== next.startedAt) { told.start = next.startedAt; if (stageOf(p) === 'front' && Date.now() - next.startedAt < 60000) { tell('Sorrel Canyon, October 1926. The spoon is in the crate on the table, with the form and Miss Thripp\'s letter.', 8500, 'whistle'); tell('Look at the carvings on the front. What you write under a sign, everybody sees, everywhere (B).', 8500); } }
    loops.canyon ??= audio.emitter('pb-canyon', { volume: 0.5 }); loops.vault ??= audio.emitter('pb-vault', { volume: 0 }); loops.trickle ??= audio.emitter('pb-trickle', { position: [SPOTS.spout[0], 1, SPOTS.spout[1]], volume: 0.8 });
    ui.refresh();
  }

  const chalk = (p) => Object.fromEntries(Object.entries(p.guess).map(([s, w]) => [s, WORDS[w]]));
  // the slate at his window shows an answer while it's being chalked, to everybody around
  function drawSlate(p) { const signs = p.done.clerk ? [] : ctx.peek('write:clerk', { signs: [] }).signs; once('slate', signs, () => paint(m.slate, signs)); }
  function draw(p) {
    const g = p.game, d = p.done, words = chalk(p), has = (k) => { const rows = rowsOf(p, k), mine = {}; for (const s of rows.flat()) if (words[s]) mine[s] = words[s]; return { rows, words: mine }; };
    m.pics.forEach((o, slot) => { const i = g.hang[slot], x = has(`p${i}`); once(`pic${slot}`, [g.seed, i, x], () => paint(o, { x: g.pics[i], ...x })); });
    for (const [k, list] of Object.entries(m.signs)) { const x = has(k); once(`sign-${k}`, [g.seed, x], () => { for (const o of list) paint(o, { ...x, cols: k === 'letter' || k === 'floor' ? 2 : 1 }); }); }
    { const x = has('guest'); once('guest', [g.seed, x], () => paint(m.guest, x)); }
    // the front
    m.rings.forEach((o, i) => { once(`ring${i}`, g.ringAt[i], () => paint(o.tile, { n: g.ringAt[i], c: 1, big: true })); });
    for (const [k, on] of Object.entries({ front: d.front, clerk: d.clerk, dine: d.swap, rails: d.guest })) { const o = m.doors[k]; glide(`door-${k}`, on ? 1 : 0, (n) => { o.halves.forEach((q, i) => { q.o.position[o.alongX ? 'x' : 'z'] = (i ? 1 : -1) * n * (o.hw + 0.08); }); }, 1.6); for (const q of o.halves) setSolid(q.box, !on); }
    // the gallery
    m.tiles.forEach((o) => { const { row, col } = o.userData; once(`tile${row}-${col}`, [g.seed], () => { const x = g.gallery.tiles[row]; paint(o, Array.isArray(x) ? x[col] : g.gallery.tiles[cell(row, col)]); }); });
    once('holes', [g.seed, p.racks], () => paint(m.holes, p.racks.map((k, i) => (k ? loadedCells({ ...p, racks: p.racks.map((q, n) => (n === i ? q : null)) }) : []))));
    glide('lever', d.gallery ? 1 : 0, (k) => { m.leverArm.rotation.z = 1.25 * k; }, 6);
    // the wedges and the jars
    m.wedges.forEach((o, i) => {
      once(`wedge${i}`, g.wedges[i], () => paint(o.tile, { n: g.wedges[i].n, c: 1, big: g.wedges[i].a === 'big' })); const n = p.set.indexOf(i);
      o.g.visible = !isHeld(p, `w${i}`); if (n >= 0) { const s = m.sockets.find((q) => q.n === n && q.side === g.notches[n].side); o.g.position.copy(s.g.position); o.g.rotation.set(-B.SLOPE, -H, 0, 'YXZ'); } else { o.g.position.set(...o.home); o.g.rotation.set(0, 0, 0, 'YXZ'); }
    });
    m.jars.forEach((o, i) => {
      const c = g.jars.caps[i], tall = 0.2 + c * 0.045, wide = 0.115 + c * 0.011;
      once(`jar${i}`, c, () => { o.glass.scale.set(wide, tall, wide); o.glass.position.y = tall / 2; o.rim.scale.setScalar(wide); o.rim.position.y = tall; o.foot.scale.set(wide, 0.03, wide); o.foot.position.y = 0.015; o.sands.forEach((q, n) => { const y = Math.max(0.01, ((tall - 0.05) * (n + 1)) / c); q.scale.set(wide, y, wide); q.position.y = 0.03 + y / 2; }); });
      o.sands.forEach((q, n) => { q.visible = p.jars[i] === n + 1; }); o.g.visible = !isHeld(p, `j${i}`);
    });
    // things to carry
    const put = (k, x, y, z, ry = 0) => { const o = m.items[k]; o.visible = true; o.position.set(x, y, z); o.rotation.set(0, ry, 0); };
    { const a = p.things.spoon, b = p.things.bag; for (const o of Object.values(m.items)) o.visible = false; if (a === 'home') put('spoon', SPOTS.spoon[0], 0.82, SPOTS.spoon[1], 0.1); else if (Array.isArray(a)) put('spoon', a[0], a[1], a[2], a[0] * 5); if (b === 'home') put('bag', SPOTS.sack[0], 0.96, SPOTS.sack[1]); else if (b === 'set') put('bag', SPOTS.hook[0], 1.3, SPOTS.hook[1]); else if (Array.isArray(b)) put('bag', b[0], b[1], b[2], b[2] * 3); m.sackEmpty.visible = b === 'none'; }
    m.spoonSet.visible = d.swap; m.peaches.visible = !d.swap;
    // the face
    glide('lids', d.traps ? 1 : 0, (k) => { for (const o of m.lids) { o.position.y = 0.02 + 0.17 * k; o.position.z = 0.012 - 0.09 * k; } }, 2.2); glide('smile', d.clerk ? 1 : 0, (k) => { m.mouth.scale.x = 1.3 + 0.6 * k; }, 3);
    drawSlate(p);
    // the bridge
    once('bridge', g.seed, () => { m.slabs.forEach((o, i) => { const c = g.bridge[i], [x, z] = c ? V.slabSpot(...c) : [0, -40]; o.on = Boolean(c); o.at = [x, z]; o.g.position.set(x, 0, z); o.g.visible = false; const s = m.slabSolids[i]; s.position.set(x, -0.12, z); s.updateMatrixWorld(true); s.userData.want = null; setSolid(s, o.on); }); solidChanged(); });
    glide('rope', d.gap ? 1 : 0, (k) => { m.pullRope.position.y = 1.1 - 0.35 * k; }, 5);
    // the ride
    once('fork', [p.ride?.n, forkNow(p)], () => { const f = forkNow(p); m.themes.forEach((o, i) => { o.visible = Boolean(f) && i === p.ride.n % m.themes.length; }); if (!f) return; paint(m.fork, { rows: [wordsIn(p, f.line).map((w) => signOf(p, w))], words: {}, opts: { chalk: false } }); m.arms.forEach((o, i) => paint(o, f.arms[i])); });
    glide('steer', p.ride?.lever ?? 0, (k) => { m.steer.rotation.z = 0.42 - 0.84 * k; }, 12); glide('brake', p.ride?.brake ? 1 : 0, (k) => { m.brake.rotation.x = 0.7 * k; }, 12);
    for (const o of m.cartSolids) setSolid(o, !p.ride || p.won);
  }

  // ---------- What just happened, for everybody ----------
  function changes(q, p) {
    const by = (n) => nameOf(n.by);
    p.jars.forEach((v, i) => { if (v !== q.jars[i] && !p.done.weigh) play(v > q.jars[i] ? 'pour' : 'sand', isHeld(p, `j${i}`) ? m.sackEmpty : m.jars[i].g, { volume: 0.7 }); });
    if (p.racks.some((k, i) => Boolean(k) !== Boolean(q.racks[i]))) { play('rack', m.loader, { volume: 0.8 }); if (armed(p) && !armed(q)) tell('All five racks are in. The gallery shoots again. Now somebody has to walk the safe way to the lever.', 7500); }
    const s = p.sand.at(-1); if (s && s.n !== q.sand.at(-1)?.n) { sandHit = { at: s.at, t }; play('sand', [s.at[0], 0, s.at[1]], { volume: 0.9 }); }
    for (const n of p.news.filter((x) => x.n > heard)) {
      heard = n.n; const mine = n.by === me();
      switch (n.k) {
        case 'ink': play('stamp', null, { volume: 0.6 }); say(`${PAGES[n.page].map((w) => `"${w}"`).join(', ')}: in ink.`, 3500); break;
        case 'front': play('door', [0, 1.5, -0.5], { volume: 1 }); play('good', null, { volume: 0.6 }); tell('It said how the door works. Fifteen years, and nobody asked.', 6500); tell('Three traps to set again: feathers through the first door on the right, the boulder on the left, the counting room farther down.', 8500); break;
        case 'gallery': play('lever', m.lever); play('good', null, { volume: 0.6 }); tell('The feather gallery is armed, just as he found it.', 5500); break;
        case 'weigh': play('good', null, { volume: 0.6 }); tell('The bag is exactly right. Somebody should bring it: it\'s the pedestal\'s other half.', 6500); break;
        case 'boulder': play('put', m.rock, { volume: 1 }); play('good', null, { volume: 0.6 }); tell('The boulder rocks once, and sits. It\'s cork, but it\'s a great deal of cork.', 6000); break;
        case 'tired': if (mine) { play('heave'); say('You\'re out of puff. Let somebody else push for a moment.', 3500); } break;
        case 'wedged': play('wedge', m.sockets.find((o) => o.n === n.i).g, { volume: 1 }); say(`The wedge holds. Notch ${n.i + 1} of 3.`, 4000); break;
        case 'slipped': play('slip', m.rock, { volume: 0.9 }); break;
        case 'traps': wakeAt = t; tell('All three traps are set. Somewhere at the end of the hall, a stone face opens its eyes.', 7500, 'wake', m.face); tell('He has questions. Answer in his language, on the slate in front of him.', 7000); break;
        case 'nod': play('hmm', m.face); say(`He nods. ${n.left} more.`, 3500); break;
        case 'clerk': play('hmm', m.face, { rate: 1.2 }); play('door', [0, 1.5, -26.5], { volume: 1 }); play('good', null, { volume: 0.6 }); tell('The stone face looks almost pleased. The door under him slides open.', 6500); tell('Bring the spoon and the bag of sand!', 5000); break;
        case 'gap': play('door', [0, 0, -36], { volume: 0.8, rate: 1.5 }); play('good', null, { volume: 0.6 }); tell('The bridge can\'t be invisible with its lights on. Everybody can cross.', 6000); break;
        case 'hung': play('put', m.items.bag, { volume: 0.8 }); say('The bag swings on the hook. Now the peaches for the spoon, both at the same moment.', 6000); break;
        case 'clatter': clatterAt = t; play('clatter', m.ped, { volume: 1 }); say(n.what === 'peaches' ? 'The pedestal jumps, and the peaches are back on it. The spoon has to go down in the same second.' : 'The pedestal jumps, and hands the spoon back. The peaches have to come off in the same second.', 6000); break;
        case 'swap': play('shine', m.ped, { volume: 1 }); play('door', [0, 1.5, -59.5], { volume: 1, delay: 1 }); tell('The spoon is back.', 4000); tell('And behind the treasury a door opens that Halloran never got through. There\'s a table, laid for guests.', 8000); break;
        case 'page': play('page', m.guest); tell('The ink dries by itself. The book has one more question.', 5000); break;
        case 'guest': play('good', null, { volume: 0.7 }); play('door', [0, 1.5, -71.5], { volume: 1 }); tell('"Friend." The last word. He lent people things, and nobody ever brought one back. Until today.', 9000); tell('The way out is by rail. Everybody into the carts: one at the lever in front, one at the brake in the back.', 8000); break;
        case 'off': play('whistle', m.carts[0], { volume: 1 }); say('At every fork there\'s a sign. Read it out loud, and steer. C ducks under the beams.', 6500); break;
        case 'right': play('good', null, { volume: 0.4 }); break;
        case 'detour': play('no', null, { volume: 0.6 }); say(pick(W.DETOUR, n.n), 4500); break;
        case 'sun': play('whistle', null, { volume: 0.7 }); say('Daylight!', 3000); break;
        case 'won': play('win', null, { volume: 0.9 }); say('Returned. Signed for. Mind the step.', 6000); break;
        case 'feathers': play('feathers', n.by === me() ? null : [...V.tileSpot(n.row, n.col).slice(0, 1), 0, V.tileSpot(n.row, n.col)[1]], { volume: 0.9 }); burst(n.row, n.col); if (mine) say(pick(W.FEATHERS, n.n), 3000); else if (V.placeOf(eye().x, eye().z) === 'gallery') say(`${by(n)} got the feathers.`, 2500); break;
      }
    }
  }

  // ---------- Feathers and sand ----------
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S1 = vec(1, 1, 1), flock = Array.from({ length: 70 }, (_x, i) => ({ s: i % 2 ? 1 : -1, a: (i * 0.618) % 1, b: (i * 0.755 + 0.3) % 1, c: (i * 0.414 + 0.7) % 1 })); let from = [0, 0];
  function burst(row, col) { from = V.tileSpot(row, col); featherAt = t; }
  function feathers() {
    const e = t - featherAt; m.feathers.visible = e < 3.4; if (!m.feathers.visible) return;
    flock.forEach((f, i) => { const k = Math.min(1, e / (0.12 + f.a * 0.2)), fall = Math.max(0, e - 0.3), z0 = f.s > 0 ? V.TILES.z0 + 6.5 : V.TILES.z0, y = Math.max(-1.36, -0.4 + f.b * 1.6 - fall * (0.35 + f.c * 0.5)); E.set(e * 3 * f.a + i, i, Math.sin(e * 4 + i)); M4.compose(vec(from[0] + (f.a - 0.5) * 1.3 + Math.sin(e * 3 + i) * 0.12, y, z0 + (from[1] + (f.c - 0.5) * 1.2 - z0) * k), Q.setFromEuler(E), S1); m.feathers.setMatrixAt(i, M4); }); m.feathers.instanceMatrix.needsUpdate = true;
  }
  function sand(p, now) {
    const c = m.sandCloud, e = sandHit ? t - sandHit.t : 9; c.visible = e < 1.4;
    if (c.visible) { const a = c.geometry.attributes.position; flock.slice(0, 60).forEach((f, i) => { const r = 1.9 * Math.sqrt(f.a), w = f.b * 6.28, miss = Math.max(0, e - 0.35) * 3 * f.c; a.setXYZ(i, sandHit.at[0] + Math.cos(w) * r, 0.75 - Math.min(0.72, e * 2) - (e > 0.5 ? miss : 0), sandHit.at[1] + Math.sin(w) * r); }); a.needsUpdate = true; }
    m.slabs.forEach((o) => { let k = 0; if (o.on && !p.done.gap) for (const s of p.sand) if (Math.hypot(s.at[0] - o.at[0], s.at[1] - o.at[1]) < 2.2) k = Math.max(k, clamp((s.t + SAND_SHOWS - now) / 1500, 0, 1) * clamp((now - s.t) / 250, 0, 1)); o.g.visible = o.on && (p.done.gap || k > 0.01); o.body.visible = p.done.gap; o.top.material.opacity = p.done.gap ? 1 : k; });
  }

  // A quarter of a meter of mercy at the edge of a safe tile, so corners can be cut from one to the next
  function onLoaded(p, x, z) { const on = new Set(loadedCells(p)); return [0, -0.25, 0.25].every((a) => [0, -0.25, 0.25].every((b) => { const q = V.tileUnder(x + a, z + b); return q && on.has(cell(q.row, q.col)); })); }

  // ---------- Every frame ----------
  function update(dt, s) {
    t = ctx.time?.(dt) ?? t + dt; const p = s?.puzzle; if (!p || !state) return; const now = hostNow(), cam = eye(), here = V.placeOf(cam.x, cam.z);
    for (const g of glides.values()) if (g.k !== g.to) { g.k = damp(g.k, g.to, g.rate, dt); if (Math.abs(g.k - g.to) < 0.002) g.k = g.to; g.set(g.k); }
    if (soft.length) { softSolids(soft, solidChanged); for (let i = soft.length - 1; i >= 0; i--) if (soft[i].userData.collider) soft.splice(i, 1); }
    for (const k of ['spoon', 'bag']) if (Array.isArray(p.things[k])) m.items[k].position.y = settled(p.things[k])[1]; // put down by somebody on a desk or a bench: it lies on that, not in it
    m.fire.scale.set(1 + Math.sin(t * 13) * 0.06, 1 + Math.sin(t * 9) * 0.14, 1 + Math.sin(t * 11) * 0.06);
    // the boulder
    { const k = B.sAt(p.rock, now), x = B.rockX(k), y = B.rockY(k), moving = m.rock.position.x !== x; m.rock.position.set(x, y, B.ROCK_Z); m.rock.rotation.z = -(x - B.rockX(0)) / B.R; m.rockHit.position.copy(m.rock.position); if (moving || loops.roll) { loops.roll ??= audio.emitter('pb-roll', { position: [x, y, B.ROCK_Z], volume: 0 }); loops.roll.setPosition?.([x, y, B.ROCK_Z]); loops.roll.setVolume(moving ? 0.9 : 0); } m.chocks.forEach((o, i) => { o.position.z = damp(o.position.z, (i ? 1 : -1) * (k > 3.98 ? 1.34 : 1.78), 6, dt); }); } // the two chocks slide in once it's home
    // the pedestal, the face
    { const lift = p.lift.peaches || p.lift.spoon, e = t - clatterAt; m.ped.position.y = damp(m.ped.position.y, lift ? 0.33 : 0.4, 10, dt); m.ped.rotation.z = e < 0.8 ? Math.sin(e * 40) * 0.05 * (1 - e / 0.8) : 0; m.peaches.position.y = damp(m.peaches.position.y, p.lift.peaches ? 1.02 : 0.82, 14, dt); }
    if (p.done.traps) { const w = ctx.nearest?.(0, -22) ?? cam, a = clamp(w.x / 12, -1, 1) * 0.07, b = clamp((w.y - 5.55) / 14, -1, 0) * 0.13; for (const o of m.eyes) { o.position.x = damp(o.position.x, a, 6, dt); o.position.y = damp(o.position.y, b, 6, dt); } m.brows.forEach((o) => { o.position.y = 0.62 + Math.max(0, Math.sin(t * 0.7)) ** 12 * 0.07; }); m.mouth.scale.y = 0.35 + (t - wakeAt < 3 ? Math.abs(Math.sin(t * 9)) * 0.5 : 0); }
    feathers(); sand(p, now); ride(p, now, dt, here);
    // sound and light
    const outside = here === 'camp'; loops.canyon?.setVolume(outside ? 0.5 : here === 'hall' && p.done.front ? 0.12 : 0); loops.vault?.setVolume(outside ? 0 : 0.5);
    { const cave = cam.x > 60; if (cave !== inCave) { inCave = cave; m.sun.intensity = cave ? 0 : 3.1; m.hemi.intensity = cave ? 1.9 : 1.45; m.sky.visible = !cave; } if (cave) { m.lights.rail.position.set(cam.x, cam.y + 4, cam.z - 5); m.lights.rail.intensity = 30; } else if (m.lights.rail.position.z !== -76) { m.lights.rail.position.set(0, 2.8, -76); m.lights.rail.intensity = 16; } }
    if (s.startedAt && !p.won) {
      if (s.players?.[0]?.id === me() && performance.now() - sentTick > (p.ride ? 140 : 420)) { sentTick = performance.now(); ctx.request('tick', {}); }
      if (here === 'gallery' && armed(p) && performance.now() > featherWait) { const q = V.tileUnder(cam.x, cam.z); if (q && onLoaded(p, cam.x, cam.z)) { featherWait = performance.now() + 700; const far = p.done.gallery && !dIn; act('feathers', { ...q, from: far ? 'far' : 'near' }); } }
      if (here === 'gallery') { if (cam.x > V.LANDING) dIn = 0; else if (cam.x < V.TILES.x0) dIn = 1; }
    }
    // down among the cushions
    if (here === 'gap' && cam.y < -1.7) { if (!fellAt) { fellAt = performance.now(); play('flomp', null, { volume: 0.9, delay: 0.15 }); act('fell').then((r) => { if (r?.ok) say(pick(W.FALLS, r.n), 3000); }); } else if (performance.now() - fellAt > 900) { fellAt = 0; ctx.teleport([(Math.random() - 0.5) * 3, 0, -28.4]); } } else fellAt = 0;
    if (holding === 'push' && !B.canPush(p.rock, now, [cam.x, 0, cam.z])) release();
  }

  // ---------- The ride ----------
  const placeCart = (o, leg, d, turn) => { const q = R.trainAt(leg, d, turn); o.position.set(q.x, q.y, q.z); o.rotation.set(q.p, q.h, 0, 'YXZ'); return q; };
  const turnOf = (r) => r.turn ?? r.lever;
  function ride(p, now, dt) {
    const r = p.ride, leg = r ? legNow(p) : 'out', d = r ? R.dAt(r, now) : 0, turn = r ? turnOf(r) : 0; m.carts.forEach((o, i) => placeCart(o, leg, d - i * R.CART, turn));
    const mine = mySeat(), rolling = r && !p.won; if (r || loops.rails) { loops.rails ??= audio.emitter('pb-rails', { volume: 0 }); loops.squeal ??= audio.emitter('pb-squeal', { volume: 0 }); loops.rails.setVolume(rolling ? 0.7 : 0); loops.squeal.setVolume(rolling && r.brake ? 0.8 : 0); }
    const back = mine === undefined ? 0 : R.seatOffset(mine).back; darkness.style.opacity = rolling && mine !== undefined ? R.darkAt(leg, d, back).toFixed(3) : 0;
    if (mine === undefined) { headingWas = null; return; }
    // your view goes around the bends with the cart
    const at = R.trainAt(leg, d - back, turn), sit = leg + (r?.n ?? ''); if (headingWas === null) { face(at.h); ctx.level?.(); } else { let by = at.h - headingWas; by = Math.atan2(Math.sin(by), Math.cos(by)); if (by) ctx.turn?.(by); } headingWas = at.h;
    if (sit !== beamAt?.sit) { beamAt = { sit, n: 0 }; wasD = 0; }
    if (rolling && leg === 'fork' && beamAt.n < R.BEAMS.length && d - back >= R.BEAMS[beamAt.n] - 0.25) { beamAt.n++; act('bonk', { ducked }); }
    void dt; wasD = d;
  }
  const face = (yaw) => { const v = vec(); ctx.camera.getWorldDirection(v); const by = yaw - Math.atan2(-v.x, -v.z); ctx.turn?.(Math.atan2(Math.sin(by), Math.cos(by))); };
  const offTick = ctx.on?.('tick', ({ keys }) => { ducked = keys.has('KeyC') || keys.has('ControlLeft') || keys.has('ControlRight'); });
  const seatNow = () => { const p = P(), i = mySeat(); if (!p || i === undefined) return null; const r = p.ride, leg = r ? legNow(p) : 'out', d = r ? R.dAt(r, hostNow()) : 0, q = R.seatSpot(leg, d, r ? turnOf(r) : 0, i), e = t - shakeAt, bump = e < 0.5 ? Math.sin(e * 30) * 0.04 * (1 - e * 2) : 0, z = 0.3; return { feet: [q.x - Math.sin(q.h) * -z, q.y + (ducked ? 0.15 : 0.46), q.z - Math.cos(q.h) * -z], eye: [q.x + Math.sin(q.h) * z, q.y + (ducked ? 1.02 : 1.42) + bump, q.z + Math.cos(q.h) * z], low: true }; };

  // ---------- Where you're looking ----------
  const dir = vec();
  // Where a handful of sand would land: on the bridge's height, along your view, inside the gap
  function throwAt() { ctx.camera.getWorldDirection(dir); const c = eye(), k = dir.y < -0.02 ? -c.y / dir.y : 99, far = Math.min(k, 9.5 / Math.max(0.05, Math.hypot(dir.x, dir.z))), x = c.x + dir.x * far, z = c.z + dir.z * far; return z > GAP.edge || z < GAP.far || Math.abs(x) > 6 ? null : [x, z]; }
  const byBowl = () => [SPOTS.bowlNear, SPOTS.bowlFar].some(([x, z]) => Math.hypot(eye().x - x, eye().z - z) < 2.5);

  const seen = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };

  // ---------- What the crosshair says ----------
  const jam = (k) => { const n = Math.ceil(((P().jam[k] ?? 0) - hostNow()) / 1000); return n > 0 ? ` · wait ${n} s` : ''; };
  const wedgeName = (p, i) => `the wedge with the ${p.game.wedges[i].a} ${p.game.wedges[i].n}`, thing = (p, k) => (k === 'spoon' ? 'the golden spoon' : k === 'bag' ? 'the bag of sand' : k[0] === 'w' ? wedgeName(p, Number(k[1])) : JAR[Number(k[1])]);
  function prompt(obj) {
    const p = P(); if (!p) return ''; const u = obj.userData, held = handOf(p, me()), d = p.done, jar = held?.[0] === 'j' ? Number(held[1]) : -1;
    switch (u.id) {
      case 'air': return mySeat() !== undefined ? seatPrompt(p) : `E · Throw a handful of sand there`;
      case 'form': return 'E · Read the form, and Miss Thripp\'s letter'; case 'book': return 'E · Read Buck Halloran\'s book'; case 'truck': return 'The museum\'s truck'; case 'mouth': return 'The old mine rails go in here. Too dark to walk'; case 'orrun': return 'Orrun himself, two arms\' lengths wide';
      case 'sign': return 'E · Look closely, and write under the signs'; case 'niches': return 'Empty. In the dust: the shapes of things that never came back.';
      case 'ring': return d.front ? '' : `E · Push the ring. F · Pull it.${jam('rings')}`;
      case 'door': return u.door === 'front' ? 'The front door. Four rings, and four lines above it.' : u.door === 'clerk' ? (d.traps ? 'He\'s in charge of this door. The slate is right here.' : 'Shut. The stone face above it is asleep.') : u.door === 'dine' ? 'There\'s a door here. Halloran\'s book says it wouldn\'t open.' : 'Shut. The guest book lies next to it.';
      case 'loader': return d.gallery ? 'The feather wall, loaded and armed' : 'E · The feather wall'; case 'lever': return d.gallery ? 'The lever. It\'s armed.' : `E · Pull the lever${jam('gallery')}`;
      case 'rock': return d.boulder ? 'The boulder, where it belongs' : p.tired[me()] ? 'You\'re out of puff for a moment' : B.canPush(p.rock, hostNow(), [eye().x, 0, eye().z]) ? 'Hold E · Push (W walks after it)' : 'It weighs less than it looks. Push from below.';
      case 'wedge': return d.boulder || p.set.includes(u.i) ? 'A wedge, holding' : held ? `${cap1(wedgeName(p, u.i))}. Your hands are full (Q puts it down).` : `E · Take ${wedgeName(p, u.i)}`;
      case 'socket': return d.boulder || p.set[u.n] !== null ? '' : held?.[0] === 'w' ? (u.n === p.rock.base ? 'E · Put the wedge in here' : 'First the notch below') : `Notch ${u.n + 1}, a slot for a wedge`;
      case 'jar': return d.weigh ? 'A jar' : jar === u.i ? '' : jar >= 0 ? `E · Pour ${JAR[jar]} into this one` : held ? 'Your hands are full (Q puts it down)' : isHeld(p, `j${u.i}`) ? `Where ${JAR[u.i]} stands` : `E · Take ${JAR[u.i]}`;
      case 'spout': return d.weigh || jar < 0 ? 'A stone fish, spouting sand since forever' : 'E · Fill the jar to the top'; case 'drain': return d.weigh || jar < 0 ? 'A drain for sand' : 'E · Empty the jar';
      case 'sack': return d.weigh ? (p.things.bag === 'home' ? (held ? 'The bag of sand. Your hands are full (Q puts it down).' : 'E · Take the bag of sand') : 'The stand for the bag') : jar >= 0 ? `E · Pour all of it into the bag${jam('weigh')}` : 'The bag. It wants an exact amount.';
      case 'slate': return d.clerk ? 'The slate' : d.traps ? `E · Write on the slate${jam('clerk')}` : 'A slate and a piece of chalk, waiting'; case 'guestbook': return d.guest ? 'The guest book, signed at last' : `E · The guest book${jam('guest')}`;
      case 'bowl': return d.gap ? 'A bowl of sand' : 'Look out over the gap and press E to throw a handful'; case 'rope': return d.gap ? 'The rope' : 'E · Pull the rope';
      case 'pedestal': return d.swap ? 'One golden spoon. Returned.' : p.things.bag !== 'set' ? 'A can of peaches, on a very sensitive pedestal. The bag of sand goes on the hook first.' : held === 'spoon' ? `E · Put the spoon down, as the peaches go up${jam('swap')}` : held ? 'Your hands are full (Q puts it down)' : `E · Lift the peaches, as the spoon goes down${jam('swap')}`;
      case 'hook': return p.things.bag === 'set' ? 'The bag, on its hook' : held === 'bag' ? 'E · Hang up the bag of sand' : 'An empty hook, on the pedestal\'s scale';
      case 'item': return u.what === 'bag' && p.things.bag === 'set' ? 'The bag, on its hook' : held ? `${cap1(thing(p, u.what))}. Your hands are full (Q puts it down).` : `E · Take ${thing(p, u.what)}`;
      case 'seat': return p.ride || !d.guest ? '' : Object.values(p.seats).includes(u.i) ? 'Taken' : held ? 'Not with your hands full (Q puts it down)' : u.i === R.LEVER ? 'E · Sit down at the lever' : u.i === R.BRAKE ? 'E · Sit down at the brake' : 'E · Sit down';
    }
    return '';
  }
  function seatPrompt(p) {
    const i = mySeat(), r = p.ride; if (p.won) return 'E · Get out';
    if (!r) return `${i === R.LEVER ? 'You have the lever. ' : i === R.BRAKE ? 'You have the brake. ' : ''}E · Get out. F · Another seat`;
    if (i === R.LEVER) return `A and D · The switch is set to the ${SIDES[r.lever]}`;
    if (i === R.BRAKE) { const left = Math.max(0, R.BRAKE_MS - r.heat - (r.brake ? hostNow() - r.brake.t : 0)) / 1000; return left > 0.1 ? `Hold E · Brake (${left.toFixed(1)} s left on this stretch)` : 'The brake is hot'; }
    return 'Read the sign out loud. C · Duck. F · Another seat';
  }

  // ---------- Pressing E ----------
  async function act(action, payload) { const r = await ctx.request(action, payload ?? {}); if (r) react(action, payload ?? {}, r, me()); return r; }
  const QUIET = ['read', 'guess', 'stamp', 'rack', 'answer', 'hint', 'hold-end', 'fell', 'feathers', 'tick', 'bonk'];
  const hold = (target) => { letGo = false; holding = target; return act('hold-start', { target }).then((r) => { if (!r?.ok) holding = null; else if (letGo) release(true); }); };
  function interact(obj) {
    const p = P(); if (!p) return null; const u = obj.userData, held = handOf(p, me()), d = p.done, jar = held?.[0] === 'j' ? Number(held[1]) : -1;
    switch (u.id) {
      case 'air': { if (mySeat() !== undefined) return !p.ride || p.won ? act('unseat') : mySeat() === R.BRAKE ? hold('brake') : null; const at = throwAt(); return at && act('sand', { at }); }
      case 'form': case 'book': return openPapers(); case 'truck': return say('"We bring it back." Since last Tuesday, mostly.', 3000); case 'mouth': return say('Pitch black, and a long way down by the sound of it. This is a place to come out of, not to walk into.', 4500); case 'orrun': return say('Orrun. Stout, mustache, warm hat. He looks like somebody who lends people things.', 4500); case 'niches': return say('A bird bath, a good hammer, eleven umbrellas… All lent. All out.', 4000);
      case 'sign': return openSign(u.k ?? `p${p.game.hang[u.slot]}`); case 'ring': return d.front ? null : act('ring', { i: u.i, push: true });
      case 'door': play('put', obj, { volume: 0.5 }); return null;
      case 'loader': return d.gallery ? null : openLoader(); case 'lever': return d.gallery ? null : act('pull'); case 'rock': return d.boulder || !B.canPush(p.rock, hostNow(), [eye().x, 0, eye().z]) ? null : hold('push');
      case 'wedge': return d.boulder || p.set.includes(u.i) || held ? null : act('take', { what: `w${u.i}` }); case 'socket': return d.boulder || p.set[u.n] !== null ? null : u.n !== p.rock.base ? null : act('wedge', { side: u.side });
      case 'jar': return d.weigh || jar === u.i ? null : jar >= 0 ? act('pour', { to: u.i }) : act('take', { what: `j${u.i}` }); case 'spout': return d.weigh || jar < 0 ? null : act('fill'); case 'drain': return d.weigh || jar < 0 ? null : act('dump');
      case 'sack': return d.weigh ? (p.things.bag === 'home' ? act('take', { what: 'bag' }) : null) : jar >= 0 ? act('sack') : null; case 'slate': return d.clerk ? null : d.traps ? openWriter('clerk') : say('Nobody to show it to. He\'s asleep until all three traps are set.', 4000); case 'guestbook': return d.guest ? null : openWriter('guest');
      case 'rope': return d.gap ? null : act('rope'); case 'pedestal': return d.swap ? null : act('swap'); case 'hook': return p.things.bag === 'set' ? null : act('hang'); case 'item': return u.what === 'bag' && p.things.bag === 'set' ? null : act('take', { what: u.what }); case 'seat': return p.ride || !d.guest ? null : act('seat', { i: u.i });
    }
    return null;
  }
  function release(sure = false) { if (!holding && !sure) return; letGo = true; const p = P(); if (sure || p?.push[me()] || p?.ride?.brake?.by === me()) { holding = null; act('hold-end'); } }

  // What it looks and sounds like when somebody did something (you, or by: somebody else)
  function react(action, payload, r, by) {
    const mine = by === me(), p = P(); if (!p) return;
    if (!r.ok) { if (action === 'ring' && r.reason === 'ring-wrong') { play('dust', m.rings[r.i].g, { volume: 0.9 }); } if (action === 'sack' && r.changed) play('clatter', m.sackEmpty, { volume: 0.4 }); if (mine && !QUIET.includes(action)) { const text = why(r); if (text) { say(text, 4200); play('no', null, { volume: 0.4 }); } } return; }
    const who = mine ? null : ctx.others.get(by)?.mesh ?? null, near = (id, vol = 0.7) => play(id, who, { volume: vol });
    switch (action) {
      case 'take': near('take'); break; case 'drop': near('put'); break; case 'ring': play('ring', m.rings[payload.i].g, { volume: 0.9 }); glideRing(payload.i, payload.push); break;
      case 'feathers': if (mine && r.to) { ctx.teleport(r.to); dIn = r.to[0] > 20 ? 0 : 1; } break; case 'unseat': if (mine && r.to) ctx.teleport(r.to); break; case 'seat': near('put', 0.5); break; case 'lever': play('switch', m.steer, { volume: 0.9 }); break;
      case 'hold-start': if (payload.target === 'push') near('heave', 0.6); break; case 'swap': near('take', 0.8); break;
      case 'bonk': if (mine && !r.ducked) { play('bonk'); shakeAt = t; say(pick(W.BONKS, Math.floor(t)), 2500); } break;
    }
  }
  const nudged = new Map(); function glideRing(i, push) { clearTimeout(nudged.get(i)); const g = m.rings[i].g; g.position.z = push ? -0.045 : 0.14; nudged.set(i, setTimeout(() => { g.position.z = 0.02; }, 350)); }

  // ---------- HUD ----------
  function status(s) {
    const p = s.puzzle, st = stageOf(p), n = s.players?.length ?? 1; if (!s.startedAt) return `Waiting for another clerk: ${n} of at least 2`; if (p.won) return 'Form 11-B: returned, and signed for';
    return {
      front: `Open the front door · ring ${p.rung + 1} of 4`, traps: `Traps set: ${trapsSet(p)} of 3 · ${[['gallery', 'feathers'], ['boulder', 'boulder'], ['weigh', 'bag of sand']].map(([k, w]) => `${p.done[k] ? '✓' : '○'} ${w}`).join('  ')}`, clerk: `The stone face's questions: ${p.asked} of ${p.game.questions.length}`, gap: 'Cross the gap, and pull the rope on the far side',
      swap: p.things.bag === 'set' ? 'The spoon for the peaches, both in the same second' : 'Put it back: bring the spoon, and the bag of sand for the hook', letter: `Orrun's letter, and his guest book: ${p.guest} of 2`,
      carts: `Everybody into the carts: ${Object.keys(p.seats).length} of ${n}${Object.values(p.seats).includes(R.LEVER) ? '' : ' · nobody at the lever'}${Object.values(p.seats).includes(R.BRAKE) ? '' : ' · nobody at the brake'}`,
      ride: p.ride ? (p.ride.n < 0 ? 'Hold on to your hat' : p.ride.n >= FORKS ? 'Daylight!' : `Fork ${p.ride.n + 1} of ${FORKS} · switch: ${SIDES[p.ride.lever]}`) : '',
    }[st] ?? '';
  }

  m.themes.forEach((o) => { o.visible = false; }); draw(createPuzzle());

  return {
    root, background: SKY, fog: new THREE.Fog(SKY, 80, 260), bounds, interactables, named: { rock: m.rock, face: m.face, carts: m.carts },
    lobbyView: { position: [3.4, 2.3, 13.4], lookAt: [-1.6, 3.5, 0] },
    intro: INTRO,
    help: 'WASD move · Shift sprint · C crouch · E use · Q put down · B notebook · H hints · Enter chat · Esc menu',
    apply, prompt, interact, release, update, groundAt: V.groundAt, seat: seatNow,
    event(msg) { const by = msg.id ?? msg.from ?? msg.by; if (by !== me() && msg.result) react(msg.action, msg.payload ?? {}, msg.result, by); },
    key(e) {
      const p = P(); if (!p) return false; const i = mySeat();
      if (e.code === 'KeyH') { openHints(); return true; } if (e.code === 'KeyB') { openBook(); return true; }
      if (i !== undefined) {
        const to = ['KeyA', 'ArrowLeft'].includes(e.code) ? 0 : ['KeyD', 'ArrowRight'].includes(e.code) ? 1 : -1; if (to >= 0) { if (i === R.LEVER && p.ride && !e.repeat && p.ride.lever !== to) act('lever', { to }); return true; }
        if (e.code === 'KeyF') { if (!e.repeat) for (let k = 1; k < R.SEATS; k++) { const j = (i + k) % R.SEATS; if (!Object.values(p.seats).includes(j)) { if (p.ride && [R.LEVER, R.BRAKE].includes(i) && ![R.LEVER, R.BRAKE].includes(j)) continue; act('seat', { i: j }); break; } } return true; }
        if (e.code === 'KeyQ' && (!p.ride || p.won)) { act('unseat'); return true; } return false;
      }
      if (e.code === 'KeyF' && aimedRing && !p.done.front) { if (!e.repeat) act('ring', { i: aimedRing.i, push: false }); return true; }
      if (e.code === 'KeyQ' && handOf(p, me())) { act('drop'); return true; }
      return false;
    },
    hud(s) {
      const p = s.puzzle, k = handOf(p, me()), full = k?.[0] === 'j' ? (p.jars[Number(k[1])] ? p.jars[Number(k[1])] === p.game.jars.caps[Number(k[1])] ? ' (full)' : ' (some sand in it)' : ' (empty)') : '', where = PLACE[V.placeOf(eye().x, eye().z)] ?? 'The vault';
      return { status: status(s), holding: `${k ? `Carrying ${thing(p, k)}${full} · <kbd>Q</kbd> put down · ` : ''}${where} · <kbd>B</kbd> notebook · <kbd>H</kbd> hints` };
    },
    view(camera) {
      const p = P(), sat = p && mySeat() !== undefined, toss = p && !sat && !p.done.gap && p.done.clerk && byBowl() && throwAt(); air.visible = Boolean(sat || toss); if (air.visible) { camera.getWorldDirection(dir); air.position.copy(camera.position).addScaledVector(dir, 0.55); }
      // carvings are large, and can be read from across the room
      if (!sat && !toss && p && t - lookedAt > 0.08) { lookedAt = t; far.visible = false; camera.getWorldDirection(dir); ray.set(camera.position, dir); const q = ray.intersectObjects(aimable, false).find((k) => seen(k.object)); farSign = q && q.distance > 2.45 && q.object.userData.id === 'sign' ? q.object.userData : null; if (farSign) { far.userData.k = farSign.k; far.userData.slot = farSign.slot; } } else if (sat || toss) farSign = null;
      far.visible = Boolean(farSign); if (farSign) { camera.getWorldDirection(dir); far.position.copy(camera.position).addScaledVector(dir, 0.6); }
      aimedRing = null; if (p && !p.done.front && camera.position.z < 4 && camera.position.z > 0) { camera.getWorldDirection(dir); const k = (0.15 - camera.position.z) / dir.z, x = camera.position.x + dir.x * k, y = camera.position.y + dir.y * k; if (k > 0 && k < 3.2) { const i = V.RING_X.findIndex((r) => Math.abs(r - x) < 0.44 && y > 0.88 && y < 2.54); if (i >= 0) aimedRing = { i }; } }
    },
    drafted(key) { if (key === 'write:clerk' && P()) drawSlate(P()); },
    movers() { const p = P(); if (!p) return []; const o = m.rock.position; return [{ x: o.x, z: o.z, r: B.R * 0.94, y0: o.y - B.R, y1: o.y + B.R }]; },
    heldBy(s, id) { const p = s.puzzle, k = handOf(p, id); return !k ? null : k[0] === 'w' ? m.wedges[Number(k[1])].g : k[0] === 'j' ? m.jars[Number(k[1])].g : m.items[k]; },
    playerTag: (pl) => { const p = state?.puzzle; if (!p) return ''; const k = handOf(p, pl.id), i = p.seats[pl.id]; return i === R.LEVER ? ' · at the lever' : i === R.BRAKE ? ' · at the brake' : i !== undefined ? ' · in a cart' : p.push[pl.id] ? ' · pushing' : k ? ` · ${thing(p, k).replace(/^the /, '')}` : ''; },
    ending(s) {
      const p = s.puzzle, secs = Math.round((s.escapedAt - s.startedAt) / 1000), k = p.hintCount, got = {}, WEIGHT = { pushes: 0.5, walked: 6, feathers: 1.2, falls: 1.2, poured: 0.4, sand: 0.4, read: 0.25, wrote: 0.12, stamped: 1.2, bonks: 0.8, ducked: 0.3, lever: 0.6, answered: 2 }, feathered = p.slips.feathers ?? 0, inked = PAGES.filter((_x, i) => p.ink[i]).length;
      for (const q of s.players.flatMap((pl) => Object.entries(p.stats[pl.id] ?? {}).map(([key, n]) => ({ id: pl.id, key, n: n * (WEIGHT[key] ?? 1) }))).sort((a, b) => b.n - a.n)) if (!got[q.id] && !Object.values(got).includes(q.key) && W.TITLES[q.key]) got[q.id] = q.key;
      return {
        title: 'Returned', lines: [
          'One spoon, gold, back where it lives. All three traps set, exactly as it was found. And a name in the guest book, after all this time.',
          { text: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, stat: true },
          `Pages in ink: ${inked} of 9. Feathers: ${feathered ? `${feathered} time${feathered > 1 ? 's' : ''}` : 'not one'}. Cushions: ${p.slips.fell ? `${p.slips.fell} time${p.slips.fell > 1 ? 's' : ''}` : 'never tested'}. Detours: ${p.ride?.wrong || 'none'}.`,
          ...s.players.map((pl) => `${pl.name}: ${W.TITLES[got[pl.id] ?? 'none']}`),
          k ? `Miss Thripp sent ${k} telegram${k > 1 ? 's' : ''}.` : 'Miss Thripp didn\'t have to send one telegram.',
        ],
        delay: 9000,
      };
    },
    dispose() { offTick?.(); darkness.remove(); for (const l of Object.values(loops)) l?.stop?.(); root.traverse((o) => { o.geometry?.dispose?.(); }); },
  };
}
