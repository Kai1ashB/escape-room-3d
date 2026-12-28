// Not My Fault, the players' side: draws the station, the Syrup Sea, the hill and the bay from the room state, and turns aiming and E into actions for the
// host (rules.js). What moves by itself (the pendulums, the plates, the lava, the boat) is worked out from the host's clock. The close-ups are in panels.js.
import * as THREE from 'three';
import { audio } from '../../audio.js';
import { settled, softSolids } from '../../drop.js';
import { feetAt } from '../../movement-browser.js';
import { buildWorld } from './world.js';
import { registerSounds } from './sounds.js';
import { makePanels, pouredTo } from './panels.js';
import { lookAtHill } from './hill.js';
import * as G from './ground.js';
import * as Q from './quakes.js';
import * as L from './lava.js';
import * as W from './words.js';
import { QUAKE, QUAKE_NAME } from './textures.js';
import { BEATS, BEAT_MS, SPEEDS, COMPASS, ISLES, clicks } from './data.js';
import { COOL_S, WAIT_MS, createPuzzle, due, filled, handOf, hillOf, inReach, isHeld, lavaPath, nextFlag, pinAt, stageOf, swingsAt, waterAt } from './rules.js';
import { INTRO } from './intro.js';

const { damp, clamp } = THREE.MathUtils, H = Math.PI / 2, { SPOTS, SLAB, TANK, BOAT, SHORE } = G, UP = new THREE.Vector3(0, 1, 0), ease = (k) => k * k * (3 - 2 * k), step = (a, b, v) => ease(clamp((v - a) / (b - a), 0, 1)), frac = (v) => v - Math.floor(v);
const REACH = 2.5, JUMP_MS = 740; // how far away you can point at the floor; how long before a tick to jump, to land on it
const DOCKED = 14, AWAY = [30, 22, 0.5]; // seconds after the lava is in the bay; where the boat waits until then, and which way it points
const REASONS = {
  'need-two': 'This takes at least two of you. Wait for somebody.', finished: 'Nobody\'s fault, officially. Nothing left to do.', bad: 'That doesn\'t do anything.', 'too-far': 'Get a little closer.', 'already-done': 'That\'s already done.', 'not-yet': 'Not yet.', 'no-hint': 'The cook has nothing more to say about that one.',
  settling: 'Wait until it has stopped moving.', 'hands-full': 'Your hands are full. Q puts that down.', taken: 'Somebody has it.', 'empty-handed': 'You aren\'t carrying anything.', 'nobody-holds': 'Somebody has to hold the reel first, or it just unwinds.', 'own-reel': 'You\'re holding the reel. Somebody else has to walk with the end.', 'end-of-reel': 'That\'s as far as it goes.',
  'no-flag': 'That takes a flag. They\'re in the rack by the crack.', 'off-map': 'That\'s off the map.', 'flag-falls': 'The flag wobbles, and falls over. It wasn\'t there.', 'counter-full': 'There\'s a jar in there already.', 'counter-empty': 'It counts clicks. It wants a jar from the shelf.', 'in-counter': 'That one is in the counter.',
  'door-shut': 'It rattles, and stays shut. At least one of the three is wrong. It doesn\'t say which.', 'no-key': 'It wants a key. Bram keeps one in the box under his shaker.', locked: 'The valves are locked. Bram keeps the key in the box under his shaker.', 'no-clay-there': 'It\'s too hot for a wall up there, and too late for one down there.', 'no-more-clay': 'That was all the clay. Take a piece off first.',
  'which-vent': 'It ends in the bay! But would she open there? The three flags on Ida\'s floor should say.', 'not-there': 'It ends in the bay. But that isn\'t where she opens.', dry: 'The hose coughs. Somebody has to pump!', 'no-half': 'Two pencil marks on the tablecloth, and between them nothing. Something belongs here.', 'no-platter': 'They won\'t go without the platter. Both halves, on the table.',
};
const JOB = { map: 'Picking the flag up again', shaker: 'The pendulums are still settling', hall: 'The lock is winding back', model: 'Wiping up the syrup' };
const aboard = (names = []) => (names.length > 2 ? `${names.length} of you aren't` : `${names.join(' and ')} ${names.length > 1 ? 'aren\'t' : 'isn\'t'}`);
const why = (r) => (r.reason === 'jammed' ? `${JOB[r.job] ?? 'Wait'} · ${r.left} s` : r.reason === 'not-everybody' ? `${aboard(r.names)} aboard yet.` : REASONS[r.reason] ?? '');
const PLACE = { beach: 'The beach', hallway: 'The hallway', west: 'Ida\'s half', east: 'Bram\'s half', sea: 'The Syrup Sea', north: 'The north dock', hut: 'The hut with the model', walk: 'The boardwalk', shore: 'The shore', pier: 'The pier', boat: 'The mail boat' };
const pick = (list, n) => list[Math.abs(Math.floor(n)) % list.length], cap1 = (s) => s[0].toUpperCase() + s.slice(1), hash = (a, b) => frac(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453);
const FLAG = (q) => `the ${QUAKE_NAME[q]} flag`, thing = (k) => (k[0] === 'f' ? FLAG(Number(k[1])) : k[0] === 'r' ? `the rock from ${ISLES[Number(k[1])]}` : k === 'key' ? 'the key to the valves' : k === 'west' ? 'Ida\'s half of the platter' : 'Bram\'s half of the platter');
const inTank = (x, z) => x > TANK.x0 && x < TANK.x1 && z > TANK.z0 && z < TANK.z1;

export function createMap(ctx) {
  registerSounds(audio);
  const { root, interactables, m, bounds, SKY, K } = buildWorld();

  // ---------- State ----------
  let state = null, last = null, t = 0, heard = 0, fresh = true, sentTick = 0, holding = null, letGo = false, sayUntil = 0, aimAt = null, spraying = false, sprayAt = 0, sunk = 0, tickAt = null, clickAt = 0, keysDown = null, keyAt = 0, walking = null, leash = 0;
  let thumpAt = -9, thumpBig = 1, wokeAt = -99, woke = -1, trayAt = -9, traySide = 1, plugAt = -9, crankAt = -9, dryAt = -9, shyAt = -9, spin = 0, spun = 0; // when something last happened that takes a moment to look at
  const shown = {}, loops = {}, told = {}, soft = [], glides = new Map(), asked = new Map(), wheelAt = new Map(), jets = [0, 1, 2].map(() => ({ t: -9, at: null, look: null, on: false })), P = () => state?.puzzle, me = () => ctx.selfId(), hostNow = () => ctx.hostNow?.() ?? Date.now(), eye = () => ctx.camera.position, vec = (x, y, z) => new THREE.Vector3(x, y, z);
  const at3 = (w) => (Array.isArray(w) ? w : w.getWorldPosition(vec()).toArray()), play = (id, where, opts = {}) => audio.play(`nf-${id}`, { position: where ? at3(where) : undefined, ...opts });
  const once = (key, value, fn) => { const k = JSON.stringify(value) ?? ''; if (shown[key] !== k) { shown[key] = k; fn(); } }, paint = (o, data) => o.userData.tex.userData.redraw(data), solidChanged = () => ctx.emit?.('colliders-changed');
  const setSolid = (o, on) => { if (o.userData.want === on) return; o.userData.want = on; const i = soft.indexOf(o); if (i >= 0) soft.splice(i, 1); if (on && state) { o.visible = true; softSolids([o], solidChanged); if (!o.userData.collider) soft.push(o); } else { o.userData.collider = on; o.visible = on; } solidChanged(); };
  const glide = (key, to, set, rate = 8) => { let g = glides.get(key); if (!g) { g = { k: to }; glides.set(key, g); set(to); } g.to = to; g.set = set; g.rate = rate; if (fresh && g.k !== to) { g.k = to; set(to); } return g.k; };
  const nameOf = (id) => (id === me() ? 'You' : state?.players?.find((q) => q.id === id)?.name ?? 'Somebody'), heads = () => state?.players?.length ?? 1, placeOf = (id) => { const o = id === me() ? eye() : ctx.others.get(id)?.mesh.position; return o ? G.placeOf(o.x, o.z) : ''; };
  const say = (text, ms = 5000) => { if (text) ctx.toast(text, ms); };
  const tell = (text, ms = 6500, sound = null, where = null) => { const now = performance.now(), at = Math.max(now, sayUntil); sayUntil = at + ms - 1100; setTimeout(() => { if (!P()) return; if (sound) play(sound, where, { volume: 0.8 }); say(text, ms); }, at - now); }; // bigger news waits its turn
  const shout = (k) => { for (const line of W.SHOUTS[k]) tell(line, 5200, line.startsWith('IDA') ? 'ida' : 'bram'); };
  document.fonts?.ready.then(() => { for (const k of Object.keys(shown)) if (k !== 'hill' && k !== 'syrup') delete shown[k]; if (P()) draw(P()); }).catch(() => {});

  const air = K.hit([-0.3, -0.3, -0.3], [0.3, 0.3, 0.3], 'air'); air.visible = false; // what you aim at when you have a nozzle in your hands
  const chalks = QUAKE.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 })), rope = new THREE.MeshStandardMaterial({ color: '#f2e6c4', roughness: 0.9 }); for (const o of m.lines) o.line.material = rope;
  m.drift.home = m.drift.head.position.z;
  const myReel = (p = P()) => p?.reels.findIndex((r) => r.by === me()) ?? -1, walkerOf = (p, i) => Object.keys(p.walk).find((id) => p.walk[id] === i);
  const { ui, openNote, openSheet, openStrip, openChart, openFloor, openBoard, openModel, openBook, openHints } = makePanels({ ctx, P, act, play, why, hostNow, aim: () => aimAt, riders });
  // The plates somebody is standing on (-1: the south dock, that's always open)
  function riders() { const on = new Set(); for (const f of [feetAt(), ...[...ctx.others.values()].map((o) => o.mesh.position.toArray())]) { const i = f && inTank(f[0], f[2]) ? m.tank.plateAt(f[0], f[2]) : -1; if (i >= 0) on.add(i); } return [...on, -1]; }
  // Seconds since the lava got to the bay (-1: not yet), and how much of the pier there is
  const since = (p) => (p.done.lava ? Math.max(0, hostNow() - p.when.lava) / 1000 : -1), pierNow = () => { const p = P(); return p ? step(0.8, 6, since(p)) : 0; };

  // ---------- Drawing the state ----------
  function apply(next) {
    const p = next.puzzle, q = last; fresh = !q || !state || JSON.stringify(q.game) !== JSON.stringify(p.game); state = next; last = JSON.parse(JSON.stringify(p));
    if (fresh) { heard = p.news.at(-1)?.n ?? 0; sayUntil = 0; sunk = 0; spraying = false; asked.clear(); for (const k of Object.keys(told)) if (k !== 'start') delete told[k]; }
    if (holding === 'pump' && q?.pumps[me()] && !p.pumps[me()]) holding = null; if (p.aims[me()] === undefined) spraying = false;
    draw(p); if (q && !fresh) changes(q, p); fresh = false;
    if (next.startedAt && told.start !== next.startedAt) { told.start = next.startedAt; if (stageOf(p) === 'jump' && hostNow() - next.startedAt < 60000) { shout('start'); tell('Storr Island, July 1968. There\'s a card next to the door, and a slab in front of it. Land on the slab the way the card says.', 8500); } }
    loops.shore ??= audio.emitter('nf-shore', { volume: 0.5 }); loops.indoors ??= audio.emitter('nf-indoors', { volume: 0 }); loops.crack ??= audio.emitter('nf-crack', { position: [0, -1.4, 2.5], volume: 0.8 }); loops.syrup ??= audio.emitter('nf-syrup', { position: [0, -0.3, -15], volume: 0 });
    ui.refresh();
  }

  const lampOn = (p, i) => (p.done.shaker ? p.game.shake.includes(i) : p.game.shake.slice(0, p.shake.lit).includes(i));
  function draw(p) {
    const g = p.game, d = p.done, hill = hillOf(p);
    once('hill', g.hill, () => { m.hill.setHill(hill); m.model.set(hill); m.vents.forEach((o) => { o.g.position.y = m.hill.yAt(o.g.position.x, o.g.position.z) ?? 0; }); delete shown.lava; delete told.lava; });
    once('charts', [g.card, g.west, g.east, g.rocks, g.shake], () => { paint(m.card, { card: g.card }); paint(m.chartW, { west: true, speed: g.west }); paint(m.chartE, { west: false, speed: g.east }); paint(m.isles, { rocks: g.rocks }); m.strips.forEach((o, i) => paint(o, { i: g.shake[i], n: i })); });
    once('tank', g.tank.burners, () => m.tank.setBurners(g.tank.burners));
    // the doors and the gates
    for (const [k, on] of Object.entries({ front: d.jump, hall: d.hall, hut: d.sea })) { const o = m.doors[k]; glide(`door-${k}`, on ? 1 : 0, (n) => { o.halves.forEach((q, i) => { q.o.position[o.alongX ? 'x' : 'z'] = (i ? 1 : -1) * n * (o.hw + 0.05); }); }, 1.8); for (const q of o.halves) setSolid(q.box, !on); }
    for (const [k, on] of Object.entries({ cat: d.sea, walk: d.sea, shore: d.lava })) { const o = m.gates[k]; glide(`gate-${k}`, on ? 1 : 0, (n) => { for (const q of o.wings) q.o.rotation.y = (o.alongX ? 1 : -1) * q.s * o.to * n * 1.5; }, 2.2); setSolid(o.box, !on); }
    // Ida's half
    once('pins', g.quakes, () => { m.reels.forEach((o, i) => { const [x, z] = pinAt(p, i); o.g.position.set(x, 0, z); o.g.updateMatrixWorld(true); paint(o.sheet, { s: i, quakes: g.quakes }); }); solidChanged(); });
    once('floor', [g.quakes, p.arcs], () => paint(m.floor, { quakes: g.quakes, arcs: p.arcs }));
    p.reels.forEach((r, i) => { once(`reel${i}`, [r.km, r.q], () => paint(m.reels[i].dial, { km: r.km, q: r.q })); glide(`wind${i}`, r.km, (k) => { m.reels[i].drum.rotation.x = -k * 0.42; }, 10); m.lines[i].chalk.material = chalks[r.q]; });
    m.flags.forEach((o, q) => { const at = p.flags[q]; o.visible = !isHeld(p, `f${q}`); if (at) { const [x, z] = G.onFloor(...at); o.position.set(x, 0.012, z); o.rotation.y = 0.25 - q * 0.2; } else { o.position.set(-4.7, 0.47, 1.68 + q * 0.32); o.rotation.y = 0; } });
    // Bram's half
    m.pend.forEach((o, i) => { const on = lampOn(p, i); o.lamp.material.emissiveIntensity = on ? 1.1 : 0; o.lamp.material.color.set(on ? '#ffe9b0' : '#57605f'); });
    glide('lid', d.shaker ? 1 : 0, (k) => { m.lid.rotation.x = -1.95 * k; }, 4);
    m.dials.forEach((o, i) => once(`dial${i}`, p.dials[i], () => paint(o, i < 2 ? { value: String(SPEEDS[p.dials[i]]), label: i ? 'cm a year, Bram\'s side' : 'cm a year, Ida\'s side', bg: i ? '#cfe2ea' : '#f7e3a6' } : { value: COMPASS[p.dials[i]], label: 'where the floor is going', bg: '#f3ead2' })));
    m.jars.forEach((o, j) => { o.visible = !isHeld(p, `r${j}`); if (p.counter === j) o.position.set(...m.well); else { const [x, z] = SPOTS.jars(g.rocks.shelf.indexOf(j)); o.position.set(x + 0.42, 0.91, z); } });
    { const j = p.counter, n = j === null ? null : clicks(g.rocks.isles.find((o) => o.n === ISLES[j]).age); once('count', [n, j], () => paint(m.count, { n, name: j === null ? '' : ISLES[j] })); }
    // the key, and the platter
    { const k = p.things.key, o = m.key; o.visible = k === 'home' || Array.isArray(k); if (k === 'home') { o.position.set(SPOTS.key[0], 0.915, SPOTS.key[1]); o.rotation.set(0, 0.5, 0); } else if (Array.isArray(k)) { o.position.set(k[0], k[1] + 0.015, k[2]); o.rotation.set(0, k[0] * 5, 0); } m.keySet.visible = k === 'set'; }
    for (const [k, s] of [['west', -1], ['east', 1]]) {
      const a = p.things[k], o = m.halves[k]; o.visible = a !== 'hand';
      if (a === 'home') { o.position.set(s < 0 ? SPOTS.halfW[0] : SPOTS.halfE[0], s < 0 ? 2.02 : 0.66, s < 0 ? -3.955 : -3.5); o.rotation.set(0, 0, 0); } else if (a === 'set') { o.position.set(BOAT.x + s * 0.004, BOAT.y + 0.8, BOAT.z); o.rotation.set(-H, 0, 0); } else if (Array.isArray(a)) { o.position.set(a[0], a[1] + 0.022, a[2]); o.rotation.set(-H, 0, a[2] * 3); }
    }
    glide('lever', d.sea ? 1 : 0, (k) => { m.lever.rotation.x = -0.55 + 1.1 * k; }, 6);
    // the model
    glide('jug', L.VENTS[p.jug], (c) => { m.jug.position.x = m.model.cx + ((c + 0.5) / L.W - 0.5) * m.model.w; }, 7);
    m.clay.forEach((o, i) => { const c = p.clay[i]; if (c === undefined) o.position.set(m.model.cx + 1.12, G.HUT.y + 0.0375, m.model.cz - 0.4 + i * 0.3); else o.position.set(...m.model.at(hill, L.col(c) + 0.5, L.row(c) + 0.5)); });
    // the real thing: flags where the walls have to be
    m.hillFlags.forEach((o, i) => { const c = p.plan?.[i], on = c !== undefined && !p.lava?.walls.includes(c); o.g.visible = on; if (on) o.g.position.set(...m.hill.topAt(c)); });
  }

  // ---------- What just happened, for everybody ----------
  const IDAS_FLOOR = [-9.6, 0, 0.4];
  function changes(q, p) {
    p.reels.forEach((r, i) => { if (r.km !== q.reels[i].km || r.q !== q.reels[i].q) play('reel', m.reels[i].g, { volume: 0.7, rate: r.km < q.reels[i].km ? 0.9 : 1.1 }); });
    if (p.arcs.some((a, i) => a.some((c, k) => c && (c.mask !== q.arcs[i][k]?.mask || c.km !== q.arcs[i][k]?.km)))) play('chalk', IDAS_FLOOR, { volume: 0.7 });
    p.dials.forEach((v, i) => { if (v !== q.dials[i]) play('dial', m.dials[i], { volume: 0.8 }); });
    if (p.pour && p.pour.t !== q.pour?.t) play('pour', m.jug, { volume: 0.8 });
    for (const n of p.news.filter((x) => x.n > heard)) {
      heard = n.n; const mine = n.by === me(), who = nameOf(n.by);
      switch (n.k) {
        case 'jump': play('door', [0, 1.5, 10], { volume: 1 }); play('good', null, { volume: 0.6 }); shout('jump'); tell('Two halves, and a crack in between that gets a little wider every year. Three jobs in there: Ida\'s floor map, Bram\'s shaker, and the door at the back.', 9000); break;
        case 'flat': play('no', m.drum, { volume: 0.6 }); say('Not what it says on the card. The next landing starts the drum again.', 4500); break;
        case 'flag': play('flag', IDAS_FLOOR, { volume: 0.9 }); say(`${cap1(FLAG(n.q))} stands. That's where it was.`, 4000); break;
        case 'map': play('flag', IDAS_FLOOR, { volume: 0.9 }); play('good', null, { volume: 0.6 }); shout('map'); tell('Three flags in a line, and the line goes up to the rim. That\'s the letter where she opens. The model will want to know.', 8000); break;
        case 'woke': wokeAt = t; woke = n.i; play('wake', m.pend[n.i].g, { volume: 0.9 }); say(`Number ${n.i + 1} is awake, and its lamp is on. ${2 - p.game.shake.indexOf(n.i)} to go.`, 4500); break;
        case 'shaker': wokeAt = t; woke = p.game.shake[2]; play('wake', m.pend[woke].g, { volume: 0.9 }); play('good', null, { volume: 0.6 }); shout('shaker'); tell('The box under the shaker pops open. There\'s a key in it.', 5500); break;
        case 'hall': play('door', [0, 1.5, -4], { volume: 1 }); play('good', null, { volume: 0.6 }); shout('hall'); tell('Forty barrels of golden syrup, with a sea floor on top. The way on is the north dock, up high on the other side.', 8000); break;
        case 'valves': play('lever', m.lock, { volume: 0.8 }); say('Unlocked. Red pushes a plate away, blue pulls one in. The little map over the valves shows which.', 6500); break;
        case 'mountain': play('mountain', [0, 0.5, n.dock ? TANK.z0 + 2 : -15], { volume: 1 }); say(n.dock ? 'A mountain, right up against the north dock! Somebody could walk over it.' : 'Two lands can\'t get past each other, so the edge goes UP. A mountain! But not at the north dock.', 6500); break;
        case 'splash': if (!mine) { play('splash', ctx.others.get(n.by)?.mesh ?? [0, 0, -15], { volume: 0.9 }); if (['sea', 'north'].includes(placeOf(me()))) say(`${who} fell into the Syrup Sea.`, 2800); } break;
        case 'sea': play('lever', m.lever, { volume: 1 }); play('gate', [7, 1, -8.2], { volume: 0.9, delay: 0.5 }); play('good', null, { volume: 0.6 }); shout('sea'); tell('Every gate on the island swings open: the ramp along the tank, the hut with the model, the boardwalk.', 7500); break;
        case 'model': play('good', null, { volume: 0.6 }); shout('model'); tell('Three flags go up on the real hill, exactly where the clay is. On the boardwalk there\'s a siren, a pump, and three nozzles.', 8000); break;
        case 'start2': crankAt = t; play('siren', [SPOTS.start[0], 2.8, SPOTS.start[1]], { volume: 1 }); play('quake', null, { volume: 0.9, delay: 2.2 }); shout('start2'); tell('One pumps, the others aim. Be at a nozzle that reaches the flag before the lava does.', 6500); break;
        case 'front': play('wake', m.hill.topAt(n.cell), { volume: 0.9, rate: 1.4 }); say(`The lava is at flag ${p.plan.indexOf(n.cell) + 1}! Water on it, until it's black.`, 5000); break;
        case 'black': play('black', m.hill.topAt(p.lava.walls.at(-1)), { volume: 1 }); say(n.i >= p.plan.length ? 'Black. That was the last flag. Now it can only go one way.' : `Black, and it goes around. Flag ${p.plan.indexOf(nextFlag(p)?.cell) + 1} is next.`, 5000); break;
        case 'spill': play('spill', null, { volume: 0.8 }); say('Too hot for too long: it crusts over by itself, a little way back. She sends some more.', 5500); break;
        case 'lava': play('pier', [40, 0, 0], { volume: 1 }); play('good', null, { volume: 0.7, delay: 1 }); shout('lava'); tell('Hot rock, cold sea, and there it is: a pier. The gate to the shore is open. They\'ll want something of theirs from the station, though. Both of them.', 9500); break;
        case 'half': play('clink', m.boat, { volume: 1 }); say(n.both ? 'The two halves fit. They always did. Everybody aboard, and ring the bell!' : 'Half a platter. The other half can\'t be far.', 5500); break;
        case 'won': play('bell', m.bell, { volume: 1 }); play('horn', m.boat, { volume: 0.9, delay: 1.2 }); play('win', null, { volume: 0.9, delay: 2.4 }); play('laugh', m.boat, { volume: 0.9, delay: 5.5 }); say('The bell. The horn. And two people, four meters apart, who start laughing at the same moment.', 8000); break;
      }
    }
  }

  // ---------- Little clouds ----------
  // Puffs that come and go: at(k, a, b) says where one is, k of the way through its life (a and b are its own two numbers), alpha(k) how thick it is there
  function puffs(o, on, life, at, alpha) {
    o.visible = on >= 0.01; if (!o.visible) return; const pos = o.geometry.attributes.position, col = o.geometry.attributes.color, n = pos.count;
    for (let i = 0; i < n; i++) { const c = t / life + i / n + 9, k = frac(c), e = Math.floor(c), [x, y, z] = at(k, hash(i, e), hash(e, i + 0.5)); pos.setXYZ(i, x, y, z); col.setXYZW(i, 1, 1, 1, alpha(k) * on); } pos.needsUpdate = col.needsUpdate = true;
  }
  const cloud = (k) => Math.sin(Math.PI * Math.min(1, k * 1.15) ** 0.6) * 0.42;

  // ---------- Every frame ----------
  function update(dt, s) {
    t = ctx.time?.(dt) ?? t + dt; const p = s?.puzzle; if (!p || !state) return; const now = hostNow();
    for (const g of glides.values()) if (g.k !== g.to) { g.k = damp(g.k, g.to, g.rate, dt); if (Math.abs(g.k - g.to) < 0.002) g.k = g.to; g.set(g.k); }
    for (const o of Object.values(m.gates)) for (const q of o.wings) setSolid(q.leaf, Math.abs(q.o.rotation.y) > 1.47); // an open wing is in the way too
    if (soft.length) { softSolids(soft, solidChanged); for (let i = soft.length - 1; i >= 0; i--) if (soft[i].userData.collider) soft.splice(i, 1); }
    for (const [k, o, up] of [['key', m.key, 0.015], ['west', m.halves.west, 0.022], ['east', m.halves.east, 0.022]]) if (Array.isArray(p.things[k])) o.position.y = settled(p.things[k])[1] + up; // put down by somebody on a desk or a bench: it lies on that, not in it
    drawDrum(p, now); drawStrings(p, dt); drawShaker(p, now); drawCounter(p, dt); drawSea(p, now, dt, feetAt()); drawHut(p, now); drawHill(p, now, dt); drawBay(p, dt); drawRest(p, now, dt);
    if (s.startedAt && !p.won) { // the host only looks at the clock when somebody asks it to
      const busy = s.players?.[0]?.id === me() && (p.reels.some((r) => r.by) || [p.walk, p.pumps, p.aims].some((o) => Object.keys(o).length)), wait = due(p, now) ? 260 : busy ? 500 : Infinity;
      if (performance.now() - sentTick > wait) { sentTick = performance.now(); ctx.request('tick', {}); }
    }
  }

  // The drum next to the front door: a tock when it's time to jump, a tick when it's time to land
  function drawDrum(p, now) {
    const b = p.beat, k = b ? (now - b.t0) / BEAT_MS : 0; let got = p.last?.got ?? null, beat = null;
    if (b) { got = Array.from({ length: BEATS }, (_x, i) => { const n = new Set(b.got[i] ?? []).size; return n ? (n >= heads() && n > 1 ? 3 : n === 1 ? 1 : 2) : k > i + 0.5 ? 0 : null; }); beat = clamp(Math.round(k), 0, BEATS - 1); }
    once('drum', [got, beat, p.last?.ok ?? null, p.done.jump], () => paint(m.drum, { got: p.done.jump ? p.game.card : got, beat, ok: p.done.jump || (p.last?.ok ?? null) }));
    if (b) {
      const i = Math.floor(k), j = Math.floor(k + JUMP_MS / BEAT_MS), was = tickAt?.t0 === b.t0 ? tickAt : { t0: b.t0, i: 0, j: 0 }; tickAt = { t0: b.t0, i: Math.max(i, was.i), j: Math.max(j, was.j) };
      if (i > was.i && i < BEATS) play('tick', [2.55, 1.2, 10.6], { volume: 1 }); if (j > was.j && j < BEATS) play('tock', [2.55, 1.2, 10.6], { volume: 1 }); m.roller.rotation.x = -(now - b.t0) / 1100;
    }
    const e = t - thumpAt; m.needle.rotation.y = e < 1.6 ? Math.sin(e * 42) * 0.55 * thumpBig * Math.exp(-e * 3.6) : 0;
  }

  // The three reels: a string from each one that's in use to whoever walks with its end, and what it draws
  const HAND = vec(), FROM = vec(), DIR = vec();
  function drawStrings(p, dt) {
    walking = null;
    m.lines.forEach((o, i) => {
      const id = walkerOf(p, i), who = id === undefined ? null : id === me() ? eye() : ctx.others.get(id)?.mesh.position; o.line.visible = o.chalk.visible = Boolean(who); if (!who) return;
      const [px, pz] = pinAt(p, i), { km, q } = p.reels[i], dx = who.x - px, dz = who.z - pz, d = Math.hypot(dx, dz) || 0.01, r = km / Q.KM, taut = Math.abs(d - r) <= 1, k = taut ? r : Math.max(0.1, Math.min(d, r) - 0.12);
      FROM.set(px, 1.08, pz); HAND.set(px + (dx / d) * k, taut ? 0.05 : 0.95, pz + (dz / d) * k); DIR.copy(HAND).sub(FROM); const len = Math.max(0.05, DIR.length()); o.line.position.copy(FROM).addScaledVector(DIR, 0.5); o.line.scale.y = len; o.line.quaternion.setFromUnitVectors(UP, DIR.divideScalar(len)); o.chalk.position.copy(HAND);
      if (id !== me()) return; walking = { px, pz, dx: dx / d, dz: dz / d, r, taut }; leash = Math.max(r, leash - 3 * dt); if (!taut) return;
      const [u, v] = G.mapAt(HAND.x, HAND.z), c = Q.sectorOf(dx, dz), a = p.arcs[i][q], key = `${i}-${q}-${km}-${c}`; if (u < -0.3 || v < -0.3 || u > Q.MAP[0] + 0.3 || v > Q.MAP[1] + 0.3 || (a?.km === km && a.mask & (1 << c)) || performance.now() - (asked.get(key) ?? -9e9) < 900) return;
      asked.set(key, performance.now()); act('chalk', { k: c });
    });
    if (!walking) leash = 0;
    const i = myReel(p), by = keysDown?.has('KeyF') ? 1 : keysDown?.has('KeyQ') ? -1 : 0; if (i < 0 || !by || ctx.mode !== 'play' || performance.now() < keyAt) return; // Q or F held down: it keeps winding
    keyAt = performance.now() + 150; if (by > 0 ? p.reels[i].km < Q.MAX_KM : p.reels[i].km > Q.STEP) act('reel', { by });
  }

  function drawShaker(p, now) {
    const sw = swingsAt(p, now), e = t - trayAt, w = t - wokeAt; m.tray.position.x = 6.5 + (e < 1.2 ? traySide * 0.09 * Math.sin(e * 9) * Math.exp(-e * 3.2) : 0);
    m.pend.forEach((o, i) => { o.bob.rotation.z = sw[i][0] * 0.55 + (i === woke && w < 14 ? 0.5 * Math.sin((w * 6.283) / Math.sqrt(o.L * 4.0243)) * Math.exp(-w / 4.5) : 0); }); // whichever just woke up goes on swinging for a while
  }

  function drawCounter(p, dt) {
    const j = p.counter, lamp = m.tick.material; lamp.emissiveIntensity = damp(lamp.emissiveIntensity, 0, 9, dt); if (j === null) { clickAt = 0; return; }
    const gap = 10 / clicks(p.game.rocks.isles.find((o) => o.n === ISLES[j]).age); clickAt += dt; if (clickAt < gap) return; clickAt %= gap; lamp.emissiveIntensity = 2.2; if (Math.hypot(eye().x - 15.25, eye().z + 1.7) < 12) play('click', m.tick, { volume: 0.9 });
  }

  // The Syrup Sea. Whatever you're standing on takes you along
  function drawSea(p, now, dt, feet) {
    const over = feet && inTank(feet[0], feet[2]), on = over && !sunk && feet[1] > -0.3 && feet[1] < (m.tank.yAt(feet[0], feet[2]) ?? 0) + 1.3 ? m.tank.plateAt(feet[0], feet[2]) : -1, was = on < 0 ? null : m.tank.posOf(on);
    once('syrup', p.game.tank.pos, () => m.tank.update(p.sea, now, 0, true)); m.tank.update(p.sea, now, dt);
    if (was) { const is = m.tank.posOf(on), x = clamp(feet[0] + (is[0] - was[0]) * TANK.cell, TANK.x0 + 0.38, TANK.x1 - 0.38), z = clamp(feet[2] + (is[1] - was[1]) * TANK.cell, TANK.z0 + 0.38, TANK.z1 - 0.02); if (is[0] !== was[0] || is[1] !== was[1]) ctx.shift([x - feet[0], 0, z - feet[2]]); }
    const open = m.tank.open(); m.flaps.forEach((o, c) => { glide(`flap${c}`, open[c] ? 1 : 0, (k) => { o.g.rotation.x = -H * 0.98 * k; }, 5); if (o.open !== undefined && o.open !== open[c]) play('flap', o.g, { volume: 0.8 }); o.open = open[c]; setSolid(o.solid, !open[c]); });
    once('board', [p.sea.pos, p.sea.ram, aimAt], () => paint(m.board, { pos: p.sea.pos, burners: p.game.tank.burners, ram: p.sea.ram, aim: aimAt }));
    for (const o of m.wheels) { const e = t - (wheelAt.get(o) ?? -9); o.g.rotation.z = e < 0.9 ? (o.heat ? -1 : 1) * ease(e / 0.9) * (Math.PI / 1.5) : 0; } // three spokes: a third of a turn looks like none
    { const e = t - plugAt; m.plug.position.z = -9.95 + (e < 0.8 ? 0.09 * Math.sin((e / 0.8) * Math.PI) : 0); }
    // in the syrup: down, a moment to think about it, and back on the south dock
    if (over && feet[1] < -0.3 && !sunk) { sunk = performance.now(); play('splash', null, { volume: 0.9 }); act('splash'); say(pick(W.SPLASHES, p.slips.splash ?? 0), 3400); } else if (sunk && performance.now() - sunk > 1000) { sunk = 0; if (over) ctx.teleport([clamp(feet[0], -4.4, 4.4), 0, -6.3]); }
  }

  function drawHut(p, now) {
    const n = pouredTo(p, now), run = Boolean(p.pour) && n < p.pour.path.length; once('model', [p.game.hill, p.clay, p.jug, p.pour?.t, n], () => m.model.tex.userData.redraw({ hill: hillOf(p), clay: p.clay, jug: p.jug, path: p.pour?.path ?? [], n }));
    glide('tip', run ? 1 : 0, (k) => { m.jug.rotation.x = 1.15 * k; m.jug.position.z = m.model.cz - m.model.l / 2 - 0.04 - 0.1 * k; }, 9);
    m.syrupStream.visible = run; if (run) { const [x, y, z] = m.model.at(hillOf(p), L.VENTS[p.jug] + 0.5, 0.5), top = m.jug.position.y + 0.1; m.syrupStream.position.set(x, (y + top) / 2, z); m.syrupStream.scale.y = top - y; }
  }

  // ---------- The hill: the lava, the walls, and the water ----------
  function drawHill(p, now, dt) {
    const v = p.lava, done = p.done.lava, path = v ? lavaPath(p) : [], n = v ? filled(p, now) : 0, next = v && !done ? nextFlag(p) : null, cold = v && v.hot !== null ? clamp(v.cool / COOL_S, 0, 1) : 0;
    once('lava', [n, v?.hot ?? null, Math.round(cold * 12), done, v?.walls], () => { const list = path.slice(0, n).map((c, i) => [c, 1, done ? 0.38 : clamp(1 - (n - 1 - i) * 0.075, 0.46, 1)]); if (v && v.hot !== null) list.push([v.hot, 1, 1 - cold]); m.hill.setLava(list, !told.lava); told.lava = true; });
    for (let i = 0; i < L.WALLS; i++) { const wall = v?.walls[i], c = wall ?? (v && v.hot !== null && i === v.walls.length ? v.hot : null); m.hill.setMound(i, c, wall !== undefined ? 1 : c === null ? 0 : cold * 0.55); }
    m.hill.update(dt, Boolean(v) && !done); m.hill.updateMounds(dt, !told.mounds); told.mounds = true;
    m.vents.forEach((o, i) => { const on = v && i === p.game.quakes.vent; o.glow.material.color.set(on ? '#ff8a3a' : '#1a1412'); if (on) o.glow.material.color.multiplyScalar(done ? 0.55 : 0.8 + 0.2 * Math.sin(t * 5)); });
    m.hillFlags.forEach((o, i) => { const on = Boolean(next) && p.plan[i] === next.cell; o.ring.visible = on; if (on) { const k = frac(t * 0.9); o.ring.scale.setScalar(0.7 + k * 0.8); o.ring.material.opacity = 0.95 * (1 - k); } o.cloth.children[0].material.emissiveIntensity = on ? 0.35 + 0.75 * (0.5 + 0.5 * Math.sin(t * 6)) : 0.3; o.cloth.rotation.y = Math.sin(t * 1.9 + i) * 0.16; });
    // steam where the front is, and a lot more where water gets to it
    const hot = v && v.hot !== null ? m.hill.topAt(v.hot) : null, front = v && !done && n > 0 ? hot ?? m.hill.topAt(path[n - 1]) : hot, wet = Boolean(hot) && jets.some((j) => t - j.t < 0.45 && j.on);
    puffs(m.steam, front ? (hot ? 0.7 : 0.4) : 0, 2.6, (k, a, b) => [front[0] + (a - 0.5) * 1.5 + k * 0.9, front[1] + 0.75 + k * 3, front[2] + (b - 0.5) * 1.5], (k) => cloud(k) * 0.55); puffs(m.hiss, wet ? 1 : 0, 0.9, (k, a, b) => [hot[0] + (a - 0.5) * (1 + k * 2), hot[1] + 0.65 + k * 2.2, hot[2] + (b - 0.5) * (1 + k * 2)], cloud);
    if (v || loops.lava) { loops.lava ??= audio.emitter('nf-lava', { position: [32, 2, -20], volume: 0 }); loops.steam ??= audio.emitter('nf-steam', { position: [32, 2, -20], volume: 0 }); if (front) { loops.lava.setPosition?.(front); loops.steam.setPosition?.(front); } loops.lava.setVolume(front ? 1 : 0); loops.steam.setVolume(wet ? 1 : 0); }
    // the pump, and how much water there is
    const pumping = Object.keys(p.pumps).length > 0, water = waterAt(p, now), stroke = (x) => frac((x * 5.2) / 6.283); once('gauge', Math.round(water * 40), () => paint(m.gauge, { k: water })); m.beam.rotation.x = damp(m.beam.rotation.x, pumping ? Math.sin(t * 5.2) * 0.26 : 0.1, pumping ? 14 : 3, dt); if (pumping && stroke(t) < stroke(t - dt)) play('pump', m.beam, { volume: 0.9 });
    { const e = t - crankAt; if (e < 3) m.crank.rotation.x = -14 * ease(e / 3); }
    // your nozzle points where you look, and sprays while you hold E
    const mine = p.aims[me()]; if (mine !== undefined) {
      const j = jets[mine], q = aimOnHill(), near = (c) => v.hot !== null && Math.abs(L.col(c) - L.col(v.hot)) <= 1 && Math.abs(L.row(c) - L.row(v.hot)) <= 1; j.look = q ? vec(...q.at) : vec().copy(eye()).addScaledVector(dir, 16);
      if (spraying && v && !done) { if (water > 0.012) { j.t = t; j.at = j.look; j.on = Boolean(q) && near(q.cell); } if (performance.now() - sprayAt > 250) { sprayAt = performance.now(); act('spray', { cell: q?.cell ?? -1 }); } }
    }
    m.nozzles.forEach((o, i) => drawNozzle(o, i, Object.keys(p.aims).find((id) => p.aims[id] === i)));
  }
  // Where your water comes down: on the flag that's waiting for it, if you point anywhere near that (it can stand behind a bump), or else on whatever you're looking at
  function aimOnHill() {
    const c = eye(), d = look(), hot = P().lava?.hot ?? null, flat = Math.hypot(d.x, d.z) || 1e-6;
    if (hot !== null) { const [x, y, z] = m.hill.topAt(hot), dx = x - c.x, dz = z - c.z, side = (d.x * dz - d.z * dx) / flat, up = c.y + (d.y / flat) * Math.hypot(dx, dz) - y; if (d.x * dx + d.z * dz > 0 && Math.abs(side) < 1.9 && up > -1.7 && up < 3.6) return { at: [x, y + 0.35, z], cell: hot }; }
    return lookAtHill(m.hill.yAt, c, d);
  }
  const FOOT = vec(), TIP = vec(), SIDE = vec(), SPOT = vec();
  function drawNozzle(o, i, by) {
    const j = jets[i], jet = m.jet[i], drops = m.spray[i], aim = by === undefined ? null : by === me() ? j.look : j.at; FOOT.set(...o.at);
    const [yaw, pitch] = aim ? [Math.atan2(FOOT.x - aim.x, FOOT.z - aim.z), Math.atan2(aim.y - FOOT.y, Math.hypot(aim.x - FOOT.x, aim.z - FOOT.z)) + 0.1] : [-H, -0.1], turn = Math.atan2(Math.sin(yaw - o.head.rotation.y), Math.cos(yaw - o.head.rotation.y)), k = by === me() ? 1 : 0.14; o.head.rotation.y += turn * k; o.head.rotation.x += (pitch - o.head.rotation.x) * k;
    const on = Boolean(j.at) && t - j.t < 0.45; jet.visible = drops.visible = on; if (loops[`jet${i}`] || on) { loops[`jet${i}`] ??= audio.emitter('nf-jet', { position: o.at, volume: 0 }); loops[`jet${i}`].setVolume(on ? 0.9 : 0); } if (!on) return;
    // out of the barrel, up a little, and down where it's aimed
    TIP.set(0, 0, -0.68).applyEuler(o.head.rotation).add(FOOT); const arc = TIP.distanceTo(j.at) * 0.085, at = (u) => { SPOT.lerpVectors(TIP, j.at, u); SPOT.y += arc * 4 * u * (1 - u); return SPOT; }, pos = jet.geometry.attributes.position, d = drops.geometry.attributes.position; SIDE.set(j.at.z - TIP.z, 0, TIP.x - j.at.x).normalize();
    for (let a = 0; a <= 16; a++) { const u = a / 16, r = 0.022 + 0.1 * u * u + 0.012 * Math.sin(u * 40 - t * 30); at(u); for (let q = 0; q <= 7; q++) { const w = (q / 7) * 6.2832; pos.setXYZ(a * 8 + q, SPOT.x + SIDE.x * Math.cos(w) * r, SPOT.y + Math.sin(w) * r, SPOT.z + SIDE.z * Math.cos(w) * r); } } pos.needsUpdate = true;
    for (let a = 0; a < d.count; a++) { const c = t / 0.7 + a / d.count, u = frac(c), h1 = hash(a, Math.floor(c)), h2 = hash(Math.floor(c), a + 0.5); if (a % 2) { const w = h1 * 6.283, r = u * (0.4 + h2); d.setXYZ(a, j.at.x + Math.cos(w) * r, j.at.y + 0.15 + (1.6 * u - 2.6 * u * u) * (0.5 + h2), j.at.z + Math.sin(w) * r); } else { at(u); d.setXYZ(a, SPOT.x + (h1 - 0.5) * 0.3 * u, SPOT.y + (h2 - 0.6) * 0.3 * u, SPOT.z + (hash(h1, h2) - 0.5) * 0.3 * u); } } d.needsUpdate = true;
  }

  // ---------- The bay: the pier that wasn't there, and the boat that waited for it ----------
  function drawBay(p, dt) {
    const e = since(p), k = step(0.8, 6, e), sail = step(6, DOCKED, e), off = 1 - sail, docked = e >= DOCKED; m.pier.visible = k > 0; m.pier.scale.z = Math.max(0.001, k); m.pierMat.emissiveIntensity = e < 0 ? 0 : 0.95 * (1 - step(3, 13, e)); setSolid(m.pierEdge, k < 1); setSolid(m.chain, !docked);
    puffs(m.pierSteam, e < 0 ? 0 : 1 - step(5, 13, e), 3.2, (u, a, b) => [36.8 + a * 7.4, 1.5 + u * 4.4, -4 + b * 15.5 * Math.max(0.12, k) + u], (u) => cloud(u) * 1.1);
    m.boat.position.set(BOAT.x + (AWAY[0] - BOAT.x) * off, Math.sin(t * 0.9) * 0.05 * off, BOAT.z + (AWAY[1] - BOAT.z) * off); m.boat.rotation.set(Math.sin(t * 0.8) * 0.012 * off, AWAY[2] * off, Math.sin(t * 0.8) * 0.024 * off); m.gang.visible = docked;
    if (docked && told.dock === false) { play('horn', m.boat, { volume: 0.8 }); say('The mail boat ties up, and somebody lays out a plank.', 4500); } told.dock = docked;
    // two professors: at sea they watch the island, at the pier they look anywhere but at each other. Until the bell
    const { ida, bram } = m, face = (o, x, z) => { const by = Math.atan2(x, z) - m.boat.rotation.y - o.rotation.y; o.rotation.y += Math.atan2(Math.sin(by), Math.cos(by)) * Math.min(1, dt * 2.4); }, wave = Math.max(0, Math.sin(t * 0.43)) ** 6, call = Math.max(0, Math.sin(t * 0.37 + 2)) ** 6;
    if (p.won) { const x = bram.position.x - ida.position.x, z = bram.position.z - ida.position.z; face(ida, x, z); face(bram, -x, -z); ida.body.rotation.x = -0.08 - Math.abs(Math.sin(t * 7)) * 0.03; bram.body.rotation.x = -0.1 - Math.abs(Math.sin(t * 6)) * 0.04; ida.lift(0, 0.6, 0.3, 1.3); ida.lift(1, 0.5, 0.25, 1.4); bram.lift(0, 0.7, 0.2, 1.5); bram.lift(1, 0.15, 0.25, 0.3); return; }
    if (docked) { face(ida, -0.6, -1); face(bram, 0.9, -1); } else { face(ida, 6 - m.boat.position.x, 2 - m.boat.position.z); face(bram, 6 - m.boat.position.x, -4 - m.boat.position.z); }
    ida.body.rotation.x = bram.body.rotation.x = 0; ida.lift(1, 0.12 + 2.4 * wave, 0.16, 0.35); ida.lift(0, 0.2, 0.18, 0.6); bram.lift(1, 0.12 + 1.15 * call, 0.16, 0.3 + 1.1 * call); bram.lift(0, 0.1, 0.18, 0.3);
  }

  // ---------- Everything that's only there to look at ----------
  // Drift goes around on the beach, once every three minutes, the same for everybody
  const driftAt = (now) => { const at = (a) => [-7.4 + 2.7 * Math.cos(a) + 0.5 * Math.cos(a * 3), 23.1 + 1.25 * Math.sin(a)], a = now / 28000, [x, z] = at(a), [x2, z2] = at(a + 0.01); return { x, z, ry: Math.atan2(x2 - x, z2 - z) }; };
  function drawRest(p, now, dt) {
    const q = driftAt(now), shy = t - shyAt < 2.6, here = placeOf(me()), out = ['beach', 'walk', 'shore', 'pier', 'boat'].includes(here); m.drift.g.position.set(q.x, 0.004, q.z); m.drift.g.rotation.y = q.ry; m.drift.head.position.z = damp(m.drift.head.position.z, m.drift.home + (shy ? -0.1 : Math.sin(t * 0.8) * 0.012), 5, dt); m.drift.legs.forEach((o, i) => { o.rotation.x = Math.sin(t * 2.4 + (i % 3) * 2.1) * 0.24; });
    m.seaMap.offset.set(t * 0.004, Math.sin(t * 0.12) * 0.04); m.glowMap.offset.y = -t * 0.018; m.lights.crack.intensity = 5 + Math.sin(t * 2.1) * 0.7 + Math.sin(t * 5.3) * 0.35;
    m.spin[0].rotation.y = t * 2.3; m.sock.rotation.set(0, 0.5 + Math.sin(t * 0.4) * 0.3, -0.12 + Math.sin(t * 2.6) * 0.06); m.wash.forEach((o, i) => { o.rotation.x = Math.sin(t * 1.5 + i * 0.9) * 0.13 + 0.05; }); spun += dt * spin; m.globe.children[0].rotation.y = t * 0.05 + spun; spin = damp(spin, 0, 0.7, dt);
    m.puffins.forEach((o) => { const k = frac(t * 0.11 + o.ph), hop = k < 0.06 ? Math.sin((k / 0.06) * Math.PI) : 0; o.g.position.y = o.y + hop * 0.09; o.g.rotation.y = o.ry + 0.45 * Math.sin(t * 0.31 + o.ph * 3) + hop * 0.2; });
    puffs(m.crackSteam, 0.8, 5, (k, a, b) => [(a - 0.5) * 1.5, -2 + k * 3.4, -1.4 + b * 7.6], (k) => cloud(k) * 0.45); puffs(m.crater, 1, 15, (k, a, b) => [32 + (a - 0.5) * 6 + k * 15, 19.5 + k * 17, -66 + (b - 0.5) * 6], (k) => cloud(k) * 0.9);
    loops.shore?.setVolume(out ? 0.5 : 0.07); loops.indoors?.setVolume(out ? 0 : 0.5); loops.syrup?.setVolume(p.done.hall && ['sea', 'north'].includes(here) ? 0.9 : 0);
  }

  // ---------- Jumping, and which keys are down ----------
  const offLand = ctx.on?.('land', ({ speed } = {}) => { const p = P(), f = feetAt(); if (!p || p.done.jump || !f || !(speed >= 2.5) || Math.hypot(f[0] - SLAB.x, f[2] - SLAB.z) > SLAB.r + 0.2) return; act('land', { t: hostNow() }); });
  const offTick = ctx.on?.('tick', ({ keys }) => { keysDown = keys; });

  // ---------- Where you're looking ----------
  const dir = vec(), look = () => { ctx.camera.getWorldDirection(dir); return dir; };
  // The spot on the floor map you're pointing at, in squares, or null
  function floorAt() { const c = eye(), d = look(), k = d.y < -0.02 ? (0.012 - c.y) / d.y : 99; if (k > REACH) return null; const q = G.mapAt(c.x + d.x * k, c.z + d.z * k); return q[0] < 0 || q[1] < 0 || q[0] > Q.MAP[0] || q[1] > Q.MAP[1] ? null : q; }
  // The point you're pointing at on a wall that faces south, [x, y], or null; and which dial or valve that is
  const wallAt = (z) => { const c = eye(), d = look(), k = (z - c.z) / d.z; return k > 0 && k < 2.7 ? [c.x + d.x * k, c.y + d.y * k] : null; };
  const dialAt = () => { const q = wallAt(-3.915); return q && Math.abs(q[1] - 1.5) < 0.36 ? [0, 1, 2].findIndex((i) => Math.abs(q[0] - 1.52 - i * 0.6) < 0.29) : -1; };
  function valveAt() { const c = eye(), q = G.atDesk(c.x, c.z) ? wallAt(-9.86) : null, o = q && m.wheels.find((w) => Math.abs(q[0] - w.g.position.x) < 0.2 && Math.abs(q[1] - w.g.position.y) < 0.21); return o ? { b: o.b, heat: o.heat } : null; }

  // ---------- What the crosshair says ----------
  const jam = (k) => { const n = Math.ceil(((P().jam[k] ?? 0) - hostNow()) / 1000); return n > 0 ? ` · wait ${n} s` : ''; }, FULL = 'Your hands are full (Q puts it down)';
  const DOORS = { front: 'The front door. It opens for the right earthquake.', hut: 'The hut with the model. The lever on the north dock opens it.' }, GATES = { cat: 'The way up along the tank. The lever on the north dock opens it.', walk: 'The boardwalk. The lever on the north dock opens it.', shore: 'Closed, as long as there\'s lava about.' };
  const reelLine = (r) => `${r.km} km, ${QUAKE_NAME[r.q]} chalk`, clicksFor = (p, j) => (p.counts[j] ? ` (${clicks(p.game.rocks.isles.find((q) => q.n === ISLES[j]).age)} clicks)` : ''), bothSet = (p) => p.things.west === 'set' && p.things.east === 'set';
  function reelPrompt(p, i, held) {
    const r = p.reels[i], w = walkerOf(p, i); if (p.done.map) return 'A reel of string, for measuring how far'; if (r.by === me()) return `${reelLine(r)}. Q · Shorter. F · Longer. R · Next chalk. E · Let go`; if (w === me()) return 'E · Let go of the string'; if (held) return FULL;
    return !r.by ? 'E · Hold the reel, so that somebody can walk with the string' : w ? `${nameOf(w)} has the end of it` : `E · Take the end of the string (${reelLine(r)})`;
  }
  function nozzlePrompt(p, i, held) { const by = Object.keys(p.aims).find((id) => p.aims[id] === i); return p.done.lava ? 'It has done its job' : by === me() ? 'E · Let go' : by ? `${nameOf(by)} has this one` : held ? FULL : 'E · Take the nozzle'; }
  function prompt(obj) {
    const p = P(); if (!p) return ''; const u = obj.userData, held = handOf(p, me()), d = p.done;
    switch (u.id) {
      case 'air': return !p.lava || d.lava ? 'Q · Let go of the nozzle' : waterAt(p, hostNow()) > 0.02 ? 'Hold E · Water. Q · Let go' : 'No water! Somebody has to pump. Q · Let go';
      case 'note': return `E · Read: ${W.READS[u.k].t}`; case 'chart': return u.k === 'card' ? 'E · The card. Land on the slab like this' : 'E · Look closely'; case 'sheet': return 'E · Read the drum sheet'; case 'strip': return 'E · Look at the old earthquake'; case 'drum': return d.jump ? 'The drum. It has calmed down.' : 'The drum. It draws what the slab feels.';
      case 'door': return u.door === 'hall' ? `E · Try the door${jam('hall')}` : DOORS[u.door]; case 'gate': return GATES[u.gate]; case 'floor': return held?.[0] === 'f' ? `E · Put ${thing(held)} here${jam('map')}` : 'E · Ida\'s floor map, from above';
      case 'reel': return reelPrompt(p, u.i, held); case 'flag': return p.flags[u.q] ? `${cap1(FLAG(u.q))}, where it was` : held ? FULL : `E · Take ${FLAG(u.q)}`; case 'globe': return 'E · Give the world a push';
      case 'dial': return d.hall ? 'The lock' : `E · Next. F · Back (${u.i < 2 ? `${u.i ? 'Bram' : 'Ida'}'s side: ${SPEEDS[p.dials[u.i]]} cm a year` : `the floor is going ${COMPASS[p.dials[2]]}`})`;
      case 'push': return d.shaker ? 'The shaker' : `E · Push${jam('shaker')}`; case 'box': return !d.shaker ? 'A box with a lock that listens. Wake the right three, in the right order.' : p.things.key !== 'home' ? 'An empty box' : held ? FULL : 'E · Take the key';
      case 'jar': return held ? FULL : `E · ${p.counter === u.j ? 'Take out' : 'Take'} ${thing(`r${u.j}`)}${clicksFor(p, u.j)}`;
      case 'counter': return held?.[0] === 'r' ? (p.counter === null ? 'E · Put the rock in, and count' : 'There\'s a jar in there already') : p.counter === null ? 'The counter. It listens to one rock at a time.' : held ? FULL : `E · Take out ${thing(`r${p.counter}`)}`;
      case 'half': return p.things[u.k] === 'set' ? 'It fits. It always did.' : held ? FULL : `E · Take ${thing(u.k)}`; case 'key': return held ? FULL : 'E · Take the key'; case 'lever': return d.sea ? 'Every gate there is: open' : 'E · Pull the lever';
      case 'lock': return p.things.key === 'set' ? 'Unlocked' : held === 'key' ? 'E · Put the key in' : 'The valves are locked'; case 'plug': return p.things.key === 'set' ? 'E · Pull the plug: every plate back where it was' : 'The plug'; case 'valve': return p.things.key !== 'set' ? 'Locked' : `E · Valve ${u.b + 1}: ${u.heat ? 'heat, it pushes away' : 'cold, it pulls in'}`; case 'board': return 'E · The Syrup Sea, from above';
      case 'model': return `E · The model of the hill${d.model ? '. It ends in the bay' : ''}`; case 'start': return p.lava ? 'She\'s awake' : d.model ? 'E · Wake her up. Is somebody at the pump?' : 'A siren. First the model has to say where it goes.'; case 'pump': return d.lava ? 'The pump, off duty' : p.lava ? 'Hold E · Pump' : 'The pump. Nothing to cool yet.'; case 'nozzle': return nozzlePrompt(p, u.i, held);
      case 'radio': return 'E · Ask the boat\'s cook for a hint'; case 'drift': return 'E · Drift, a tortoise'; case 'table': return held === 'west' || held === 'east' ? 'E · Put it on the table' : bothSet(p) ? 'One platter' : 'A table for two. Something\'s missing from the middle.'; case 'bell': return bothSet(p) ? 'E · Ring the bell, when everybody\'s aboard' : 'The ship\'s bell. They won\'t go without their platter.';
    }
    return '';
  }

  // ---------- Pressing E ----------
  async function act(action, payload) { const r = await ctx.request(action, payload ?? {}); if (r) react(action, payload ?? {}, r, me()); return r; }
  const QUIET = ['read', 'hint', 'hold-end', 'tick', 'chalk', 'splash', 'spray', 'clay', 'jug', 'pour']; // (the model's own panel says why)
  function interact(obj) {
    const p = P(); if (!p) return null; const u = obj.userData, held = handOf(p, me()), d = p.done;
    switch (u.id) {
      case 'air': if (p.lava && !d.lava) { spraying = true; sprayAt = 0; } return null;
      case 'note': return openNote(u.k); case 'chart': return openChart(u.k); case 'sheet': return openSheet(u.s); case 'strip': return openStrip(u.at); case 'drum': return say(d.jump ? 'A flat line. For now.' : 'Everybody landing at once is a tall mark, one person alone a short one.', 4000);
      case 'door': return u.door === 'hall' ? act('door') : play('put', obj, { volume: 0.5 }); case 'gate': return play('gate', obj, { volume: 0.4 });
      case 'floor': { if (held?.[0] !== 'f') return openFloor(); const q = floorAt(); return q && act('flag', { x: q[0], y: q[1] }); }
      case 'reel': return d.map ? null : p.reels[u.i].by === me() ? act('hold-end') : p.reels[u.i].by || p.walk[me()] === u.i ? act('string', { i: u.i }) : act('hold-start', { target: 'reel', i: u.i });
      case 'flag': return p.flags[u.q] ? null : act('take', { what: `f${u.q}` }); case 'globe': spin = 5; play('reel', obj, { volume: 0.4 }); return null; case 'dial': return d.hall ? null : act('dial', { i: u.i, by: 1 }); case 'push': return d.shaker ? null : act('shake', { side: u.side, t: hostNow() });
      case 'box': return d.shaker && p.things.key === 'home' ? act('take', { what: 'key' }) : null; case 'jar': return p.counter === u.j ? act('count') : act('take', { what: `r${u.j}` }); case 'counter': return act('count'); case 'half': return p.things[u.k] === 'set' ? null : act('take', { what: u.k }); case 'key': return act('take', { what: 'key' });
      case 'lever': return d.sea ? null : act('lever'); case 'lock': return p.things.key === 'set' ? null : act('key'); case 'plug': return act('stir'); case 'valve': return act('valve', { b: u.b, heat: u.heat }); case 'board': return openBoard();
      case 'model': return openModel(); case 'start': return p.lava ? null : act('start'); case 'nozzle': return d.lava ? null : act('nozzle', { i: u.i }); case 'pump': return d.lava ? null : !p.lava ? say('Nothing to cool yet. First the siren.', 3000) : pump();
      case 'radio': return openHints(); case 'drift': shyAt = t; return say(pick(W.DRIFT, t), 4500); case 'bell': return act('bell');
      case 'table': return held === 'west' || held === 'east' ? act('plate') : say(bothSet(p) ? 'A wedding present, in one piece. It was never the platter\'s fault.' : p.things.west === 'set' ? 'Ida\'s half. It looks lonely.' : p.things.east === 'set' ? 'Bram\'s half. It looks lonely.' : REASONS['no-half'], 4500);
    }
    return null;
  }
  const pump = () => { letGo = false; holding = 'pump'; return act('hold-start', { target: 'pump' }).then((r) => { if (!r?.ok) holding = null; else if (letGo) release(true); }); };
  function release(sure) { spraying = false; if (holding !== 'pump' && sure !== true) return; letGo = true; if (sure === true || P()?.pumps[me()]) { holding = null; act('hold-end'); } }

  // What it looks and sounds like when somebody did something (you, or by: somebody else)
  function react(action, payload, r, by) {
    const mine = by === me(), p = P(); if (!p) return; const who = mine ? null : ctx.others.get(by)?.mesh ?? null, near = (id, vol = 0.7) => play(id, who, { volume: vol }), here = placeOf(me()), first = (k, text, ms) => { if (mine && !told[k]) { told[k] = true; say(text, ms); } };
    if (!r.ok) {
      if (r.reason === 'wrong-one') { wokeAt = t; woke = r.i; trayAt = t; play('no', m.tray, { volume: 0.7 }); if (mine || here === 'east') say(`Number ${r.i + 1} woke up, and it wasn't that one's turn. All the lamps go out.`, 4500); return; }
      if (r.reason === 'flag-falls') { play('topple', who ?? IDAS_FLOOR, { volume: 0.9 }); if (mine || here === 'west') say(REASONS['flag-falls'], 4200); return; }
      if (r.reason === 'dry') { if (mine && t - dryAt > 4) { dryAt = t; say(REASONS.dry, 3000); } return; }
      if (!mine || QUIET.includes(action)) return; const text = why(r); if (text) { say(text, 4200); play('no', null, { volume: 0.4 }); } return;
    }
    switch (action) {
      case 'land': { const n = new Set([...(p.beat?.got[r.i] ?? []), by]).size, all = n >= heads() && n > 1; thumpAt = t; thumpBig = all ? 1 : 0.35; play(all ? 'quake' : 'thump', [SLAB.x, 0.1, SLAB.z], { volume: 0.9 }); break; }
      case 'hold-start': near('grab', 0.5); if (payload.target === 'reel') first('reel', 'Now somebody can take the end of the string and walk. Q and F make it shorter and longer.', 6000); break;
      case 'string': near('string', 0.7); if (!r.off) first('string', 'Walk around the reel in a circle. The chalk draws where the string ends.', 5500); break;
      case 'shake': trayAt = t; traySide = -payload.side; play('push', [payload.side < 0 ? 4 : 9, 1.4, 1], { volume: 0.8 }); break;
      case 'count': clickAt = 0; near(r.j !== undefined ? 'put' : 'take', 0.8); break; case 'take': near('take'); break; case 'drop': near('put'); break;
      case 'valve': { const o = m.wheels.find((q) => q.b === r.b && q.heat === r.heat), at = m.tank.burners[r.b].g; wheelAt.set(o, t); play('valve', o.g, { volume: 0.8 }); m.tank.burn(r.b, r.heat); play(r.heat ? 'heat' : 'cold', at, { volume: 0.9 }); if (!r.still) play('slide', at, { volume: 0.9 }); else if (mine) say(r.warm ? 'There\'s a plate right on top of it. That one only gets warm.' : 'Nothing near enough. Two squares is as far as it reaches.', 3500); break; }
      case 'stir': plugAt = t; play('stir', [0, 0, -15], { volume: 0.9 }); break; case 'nozzle': near('grab', 0.7); if (!r.off) first('nozzle', 'Hold E for water. Aim at the blinking flag.', 5000); break;
      case 'clay': if (!mine && here === 'hut') play('clay', m.clay[0], { volume: 0.7 }); break; case 'jug': if (!mine && here === 'hut') play('put', m.jug, { volume: 0.6 }); break;
      case 'spray': { const j = jets[p.aims[by]]; if (!mine && j && payload.cell >= 0) { j.t = t; j.at = vec(...m.hill.topAt(payload.cell)); j.on = !r.miss; } break; }
    }
  }

  // ---------- HUD ----------
  const box = (on, text) => `${on ? '✓' : '○'} ${text}`;
  function status(s) {
    const p = s.puzzle, d = p.done, now = hostNow(), flags = p.flags.filter(Boolean).length; if (!s.startedAt) return `Waiting for another geologist: ${heads()} of at least 2`; if (p.won) return 'Nobody\'s fault, officially';
    switch (stageOf(p)) {
      case 'jump': return p.beat ? `Land on the ticks · beat ${clamp(Math.round((now - p.beat.t0) / BEAT_MS) + 1, 1, BEATS)} of ${BEATS}` : 'Land on the slab the way the card says · the first landing starts the drum';
      case 'station': return `The station · ${box(d.map, `flags ${flags} of 3`)}  ${box(d.shaker, 'the box under the shaker')}  ${box(d.hall, 'the door at the back')}`;
      case 'sea': return p.things.key === 'set' ? 'Over the syrup to the north dock, and pull the lever' : d.shaker ? 'The valves want their key' : 'The valves want a key · the box under Bram\'s shaker';
      case 'model': return `The model: syrup into the bay, with three walls${d.map ? '' : ` · where does she open? flags ${flags} of 3`}`; case 'ready': return 'Ready? The siren on the boardwalk wakes her up';
      case 'lava': { const v = p.lava, n = nextFlag(p); return `Black flags: ${v.walls.length} of ${p.plan.length} · water ${Math.round(waterAt(p, now) * 100)}%${v.hot !== null ? ` · flag ${p.plan.indexOf(v.hot) + 1}: ${Math.max(0, Math.ceil((WAIT_MS - (now - v.t)) / 1000))} s left` : n ? ` · flag ${p.plan.indexOf(n.cell) + 1} is next` : ' · on its way to the bay'}`; }
      case 'boat': { const n = ['west', 'east'].filter((k) => p.things[k] === 'set').length; return n < 2 ? `Half a platter in each half of the station · on the boat's table: ${n} of 2` : `Everybody aboard (${(s.players ?? []).filter((q) => placeOf(q.id) === 'boat').length} of ${heads()}), then ring the bell`; }
    }
    return '';
  }
  function doing(p) {
    const i = myReel(p), w = p.walk[me()], a = p.aims[me()], k = handOf(p, me()), key = (c, text) => `<kbd>${c}</kbd> ${text}`, n = p.lava && nextFlag(p);
    if (i >= 0) return `The reel: <b>${p.reels[i].km} km</b>, ${QUAKE_NAME[p.reels[i].q]} chalk · ${key('Q', 'shorter')} · ${key('F', 'longer')} · ${key('R', 'next chalk')} · `;
    if (w !== undefined) return `The string: <b>${p.reels[w].km} km</b>${walking && !walking.taut ? ' · slack, walk farther out' : ''} · ${key('Q', 'let go')} · `;
    if (a !== undefined) return `The ${['top', 'middle', 'bottom'][a]} nozzle · water ${Math.round(waterAt(p, hostNow()) * 100)}%${n && !inReach(a, n.cell) ? ' · the next flag is out of reach from here' : ''} · ${key('Q', 'let go')} · `;
    return k ? `Carrying ${thing(k)} · ${key('Q', 'put down')} · ` : '';
  }

  draw(createPuzzle());

  return {
    root, background: SKY, fog: new THREE.Fog(SKY, 90, 330), bounds, interactables, named: { drum: m.drum, boat: m.boat, tank: m.tank.root },
    lobbyView: { position: [3.4, 2.5, 22.5], lookAt: [0.4, 2.7, 6] },
    intro: INTRO,
    help: 'WASD move · Shift sprint · C crouch · Space jump · E use · Q put down · B notebook · H hints · Enter chat · Esc menu',
    apply, prompt, interact, release, update, seat: () => null,
    groundAt(x, z) {
      if (inTank(x, z)) return sunk ? -1.1 : m.tank.yAt(x, z) ?? -1.1;
      if (x > 36.4 && x < 44 && z > SHORE.z0) { const k = pierNow(); return k > 0 ? G.pierY(x, z) * (z > SHORE.z1 ? 1 : k) : 0; }
      return G.groundAt(x, z);
    },
    event(msg) { const by = msg.id ?? msg.from ?? msg.by; if (by !== me() && msg.result) react(msg.action, msg.payload ?? {}, msg.result, by); },
    key(e) {
      const p = P(); if (!p) return false; const i = myReel(p), by = e.code === 'KeyF' ? 1 : e.code === 'KeyQ' ? -1 : 0;
      if (e.code === 'KeyH') { openHints(); return true; } if (e.code === 'KeyB') { openBook(); return true; }
      if (i >= 0 && by) { keyAt = performance.now() + 250; act('reel', { by }); return true; } if (i >= 0 && e.code === 'KeyR') { act('reel', { q: true }); return true; }
      if (by > 0 && !p.done.hall) { const n = dialAt(); if (n >= 0) { act('dial', { i: n, by: -1 }); return true; } }
      if (by < 0) { const w = p.walk[me()], a = p.aims[me()]; if (w !== undefined) act('string', { i: w }); else if (a !== undefined) act('nozzle', { i: a }); else if (handOf(p, me())) act('drop'); else return false; return true; }
      return false;
    },
    hud(s) { return { status: status(s), holding: `${doing(s.puzzle)}${PLACE[placeOf(me())] ?? 'Storr Island'} · <kbd>B</kbd> notebook · <kbd>H</kbd> hints` }; },
    view(camera) {
      const p = P(); if (!p) return; air.visible = p.aims[me()] !== undefined; if (air.visible) air.position.copy(camera.position).addScaledVector(look(), 0.6);
      aimAt = p.done.hall ? valveAt() : null; const f = handOf(p, me())?.[0] === 'f' ? floorAt() : null; m.ghost.visible = Boolean(f); if (f) { const [x, z] = G.onFloor(...f); m.ghost.position.set(x, 0, z); }
    },
    movers() {
      const p = P(); if (!p) return []; const q = driftAt(hostNow()), out = [{ x: q.x, z: q.z, r: 0.3, y0: 0, y1: 0.46 }];
      if (walking && p.walk[me()] !== undefined) { const far = Math.max(leash, walking.r) + 0.35 + 0.27 + 2; out.push({ x: walking.px + walking.dx * far, z: walking.pz + walking.dz * far, r: 2, y0: -1, y1: 4 }); } // the string is only as long as it is
      return out;
    },
    heldBy(s, id) { const k = handOf(s.puzzle, id); return !k ? null : k[0] === 'f' ? m.flags[Number(k[1])] : k[0] === 'r' ? m.jars[Number(k[1])] : k === 'key' ? m.key : m.halves[k]; },
    playerTag: (pl) => { const p = state?.puzzle; if (!p) return ''; const k = handOf(p, pl.id); return p.pumps[pl.id] ? ' · at the pump' : p.aims[pl.id] !== undefined ? ' · at a nozzle' : p.reels.some((r) => r.by === pl.id) ? ' · holding a reel' : p.walk[pl.id] !== undefined ? ' · walking the string' : k ? ` · ${thing(k).replace(/^the /, '')}` : ''; },
    ending(s) {
      const p = s.puzzle, secs = Math.round((s.escapedAt - s.startedAt) / 1000), k = p.hintCount, got = {}, WEIGHT = { read: 0.25, jumps: 0.25, walked: 1.4, flags: 2.2, pushes: 0.12, counted: 1, valves: 0.5, climbed: 4, splashes: 1.1, poured: 0.6, pumped: 0.9, cooled: 0.35 }, wet = p.slips.splash ?? 0, spills = p.lava?.spills ?? 0;
      for (const q of s.players.flatMap((pl) => Object.entries(p.stats[pl.id] ?? {}).map(([key, n]) => ({ id: pl.id, key, n: n * (WEIGHT[key] ?? 1) }))).sort((a, b) => b.n - a.n)) if (!got[q.id] && !Object.values(got).includes(q.key) && W.TITLES[q.key]) got[q.id] = q.key;
      return {
        title: 'Nobody\'s Fault', lines: [
          'A pier where there wasn\'t one, a platter in one piece, and two professors at the same table for the first time in thirty years. The plates move. So do they.',
          { text: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, stat: true },
          `Valves turned: ${p.sea.turns}. Falls into the syrup: ${wet || 'none'}. Flags the lava got to first: ${spills || 'none'}.`,
          ...s.players.map((pl) => `${pl.name}: ${W.TITLES[got[pl.id] ?? 'none']}`),
          k ? `The boat's cook helped ${k} time${k > 1 ? 's' : ''}.` : 'The boat\'s cook never had to pick up the radio.',
        ],
        delay: 9500,
      };
    },
    dispose() { offLand?.(); offTick?.(); for (const l of Object.values(loops)) l?.stop?.(); root.traverse((o) => { o.geometry?.dispose?.(); }); },
  };
}
