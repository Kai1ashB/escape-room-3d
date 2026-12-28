// Kapow!, the players' side: draws Bright City from the room state, turns aiming and E into
// actions for the host (rules.js): peel a sound effect off a thing, stick it on another (they
// swap). Runs the bits only you feel: the trampoline's bounce up to the High Striker's deck,
// climbing the ladder truck, riding the elevator up the mast. Opens the close-ups: the elevator's
// letter dial, the Professor's silent manual, Letty's counter, the handbook (B) and Letty's tips
// (H). Every two minutes the page turns. The design is design/maps/14-kapow.md.
import * as THREE from 'three';
import { audio } from '../../audio.js';
import { dropSpot, settled, movingSolids, softSolids, solidsIn } from '../../drop.js';
import { scatter } from '../moments.js';
import { buildWorld, STUCK_AT, LADDER_TILT } from './world.js';
import { truckAt } from './route.js';
import { FLY_IN, FLY_OUT } from './truck.js';
import { registerSounds } from './sounds.js';
import { drawStrip } from './textures.js';
import {
  ITEMS, SFX, TARGETS, TRUCK_HOME, TRUCK_PARK, LADDER_TOP, TRAMPOLINE, DECK_AT, OW_AT, POW_AT, PASS_DROP, ZEP_ARRIVE, ELEVATOR_ARRIVE, DIAL,
  WALL, PAGES, MARIGOLD_HELLO, MARIGOLD_LINES, HUSH_CALL, LETTY_HELLO, LETTY_MUFFS, LETTY_GONE, SNOOZEBOT, KITBAG_UP, FIX, CATALOG,
  HANDBOOK, MEANWHILE, HUSH_LINES, MARIGOLD_ARRIVES, HINTS, roomAt,
} from './data.js';
import {
  availableHints, createPuzzle, heldBy, wearing, isRight, doorOpen, ladderUp, powered, cleanDial, bouncy, catDown, pageNumber,
} from './rules.js';
import { INTRO } from './intro.js';

const REASONS = {
  'hands-full': 'Your hands are full. Stick it on something, or put it down (Q).',
  'nothing-on': 'There\'s no sound effect on that.',
  'keeps-it': 'That\'s wearing its own sound now. It keeps it.',
  'too-high': 'Way out of reach, up there.',
  'too-far': 'Get a little closer.',
  'no-sfx': 'You can only stick sound effects on things.',
  'no-marigold': 'Marigold isn\'t here.',
  'not-pow': 'Marigold: "That\'s not my POW! I need my POW."',
  wake: HUSH_LINES.wake,
  'not-a-thought': 'You hold it up to the thought bubble. It doesn\'t fit: Snoozebot isn\'t thinking about that.',
  'cant-take': 'You can\'t take that.',
  'empty-handed': 'You aren\'t carrying anything.',
  'no-pass': 'The turnstile won\'t budge. A sign: PIER PASS HOLDERS ONLY.',
  given: LETTY_GONE,
  'no-power': 'The dial is dark: NO POWER. A cable runs off along the gutter toward the park.',
  goo: 'Gray Hush goo covers the dial, thick and sticky. It says "shhh..." when you poke it.',
  'no-muffs': 'You need something for the Professor\'s ears.',
  'lever-down': 'That lever is down already.',
  'no-hint': 'Letty has nothing more to say about that.',
  finished: 'KAPOW! You did it!',
};
const word = (id) => SFX[id]?.word ?? ITEMS[id]?.short ?? id;
const cap = (s) => s[0].toUpperCase() + s.slice(1);

export function createMap(ctx) {
  registerSounds(audio);
  const { root, interactables, m } = buildWorld();
  const doorSolid = solidsIn(m.door), truckSolid = solidsIn(m.truck), marigoldSolid = solidsIn(m.npcs.marigoldZep);
  for (const o of marigoldSolid) o.userData.collider = false; // solid once she's aboard and nobody stands there
  const solidChange = () => ctx.emit?.('colliders-changed');

  // ---------- State ----------
  let state = null;
  let lastPuzzle = null;
  let panelRefresh = null;
  let toldStart = false;
  let lastPage = 0;
  let marigoldLine = -1;
  let snoozeLine = 0;
  let pageAt = 0;
  let movers = false; // something solid is moving: tell the walking code when it stops
  let truckT = -1; // the truck's drive out to the park: -1 at home, 0..1 driving, 1 parked
  let finaleAt = null;
  let bounceAt = 0, matAt = 0; // your own last bounce; anybody's last bounce (the mat dips)
  const flying = new Set(); // the other players in the air above the trampoline: their BOING has sounded
  let toldDamp = false;
  let toldZep = false;
  let dialAt = 0;
  const nextSound = {};
  let shownDial = '';
  let shownBubble = null;
  let jetUntil = 0;
  const loops = [];
  const P = () => state?.puzzle;
  const me = () => ctx.selfId();
  const hostNow = () => ctx.hostNow?.() ?? Date.now();
  const eye = () => ctx.camera.position;
  const play = (name, where, opts = {}) => audio.play(name, { position: where ? (Array.isArray(where) ? where : where.getWorldPosition(new THREE.Vector3()).toArray()) : undefined, ...opts });
  const names = () => (state?.players ?? []).map((pl) => pl.name).join(', ');
  const whoName = (id) => state?.players?.find((pl) => pl.id === id)?.name;
  const carrying = (p = P()) => (p ? heldBy(p, me()) : null);
  const near = (a, r) => Math.hypot(eye().x - a[0], eye().z - a[2]) <= r;
  const myRoom = () => roomAt(eye().toArray());

  draw(createPuzzle(), true);

  // ---------- Drawing the state ----------
  function apply(next) {
    state = next;
    const p = next.puzzle, q = lastPuzzle;
    lastPuzzle = JSON.parse(JSON.stringify(p));
    draw(p, !q, q);
    if (q) stateChanges(q, p);
    if (next.startedAt && !toldStart) {
      toldStart = true;
      setTimeout(() => { play('kp-zwoop', null, { volume: 0.7 }); ctx.toast('ZWOOP! You\'re inside the comic: The Mighty Marigold #50. She\'s right here in her clubhouse. Talk to her (E).', 8000); }, 1200);
    }
    syncLoops();
    panelRefresh?.();
  }
  function placeItems(p) {
    for (const [id, g] of Object.entries(m.items)) {
      const at = String(p.items[id]);
      g.visible = true;
      g.scale.setScalar(1);
      if (p.items[id] == null || at.startsWith('p:') || at === 'hush') { g.visible = false; continue; }
      if (at.startsWith('on:')) {
        const t = at.slice(3);
        if (t === 'bubble' || (t === 'marigold' && p.won)) { g.visible = false; continue; }
        let pos = STUCK_AT[t];
        if (t === 'cat' && catDown(p)) pos = [m.npcs.cat.position.x, 1.05, m.npcs.cat.position.z];
        g.position.set(...pos);
        if (TARGETS[t].right === id) g.scale.setScalar(0.8);
      } else if (at === 'striker') g.position.set(OW_AT[0], OW_AT[1], OW_AT[2] + 0.18);
      else if (at === 'tank') g.position.set(POW_AT[0], 0.5, POW_AT[2]);
      else if (at === 'park') g.position.set(...PASS_DROP);
      else if (at === 'ground') {
        const [x, y, z] = settled(p.ground[id] ?? [0, 0, 0]);
        if (ITEMS[id].sfx) { g.position.set(x, y + 0.32, z); g.scale.setScalar(0.6); } else g.position.set(x, y + 0.01, z);
      }
    }
    m.standMuffs.visible = p.items.earmuffs == null;
    m.hushMuffs.visible = p.muffs;
  }
  function draw(p, snap) {
    // Kitbag: up the tree until her MEOW comes back, then down by the trunk (before the things people carry about: one may be stuck to her)
    if (catDown(p)) { m.npcs.cat.position.set(-13.55, 0, 5.5); m.npcs.cat.rotation.y = 0.4; } else { m.npcs.cat.position.set(-14.75, 3.25, 4.1); m.npcs.cat.rotation.y = 0.9; }
    placeItems(p);
    // the dial, the gate, the power, the thought bubble
    const d = `${cleanDial(p)}|${p.elevator}`;
    if (d !== shownDial) { shownDial = d; m.dial.userData.tex.userData.redraw({ goo: !cleanDial(p), lit: p.elevator }); }
    m.elevatorGate.visible = !p.elevator;
    const ow = isRight(p, 'bubble');
    if (ow !== shownBubble) { shownBubble = ow; m.thought.userData.tex.userData.redraw({ ow }); }
    m.cable.color.set(powered(p) ? '#ffd93b' : '#555555');
    m.cable.emissive?.set(powered(p) ? '#806000' : '#000000');
    m.powerLamp.material.color.set(powered(p) ? '#3ddc84' : '#661111');
    // the funfair's turnstile bar
    m.gateBar.position.y = p.gate ? -50 : 1.2;
    // the levers, the Hush-O-Matic, Marigold
    for (const [c, pv] of Object.entries(m.levers)) pv.userData.down = p.reversed || p.levers.includes(c);
    m.npcs.marigold.visible = !p.reversed;
    m.npcs.marigoldZep.visible = p.reversed;
    m.swirl.visible = !p.reversed;
    if (snap) {
      if (ladderUp(p)) truckT = 1;
      for (const pv of Object.values(m.levers)) pv.rotation.x = pv.userData.down ? -0.45 : 0.45;
      m.door.rotation.y = doorOpen(p) ? -Math.PI / 2 : 0;
      if (p.won) { m.kapow.visible = true; m.tank.visible = false; }
    }
    if (ladderUp(p) && truckT < 0) truckT = 0;
    movers = true;
  }

  function stateChanges(q, p) {
    if (!q.reversed && p.reversed) {
      play('kp-whoosh', null, { volume: 1 });
      setTimeout(() => play('kp-cheer', null, { volume: 0.5 }), 900);
      const here = myRoom() === 'zeppelin';
      ctx.toast(`The Hush-O-Matic runs BACKWARD! Every stolen sound in Bright City zips home in a rainbow. ${here ? MARIGOLD_ARRIVES : 'And look up: Marigold is FLYING, straight up to the zeppelin! Get up there.'}`, 12000);
    }
    if (p.leverWrong > q.leverWrong) play('kp-pfft', m.tank, { volume: 0.9 });
    if (p.dialTries > q.dialTries) play('kp-pfft', DIAL, { volume: 0.6 });
    if (!q.elevator && p.elevator) play('kp-elevator', DIAL, { volume: 0.8 });
    if (!q.gate && p.gate) play('kp-lever', [13, 1, -4], { volume: 0.8 });
    if (!q.won && p.won) finaleAt = performance.now();
    // the phone rings when its RING comes back
    if (!isRight(q, 'phone') && isRight(p, 'phone')) setTimeout(() => play('kp-ring', m.phone, { volume: 1 }), 900);
    // SPLASH: the hydrant washes the dial
    if (!isRight(q, 'hydrant') && isRight(p, 'hydrant')) jetUntil = performance.now() + 2500;
  }

  // The city's (silent) hum
  function syncLoops() {
    if (loops.length) return;
    loops.push(audio.emitter('kp-city', { volume: 0.25 }));
  }
  function stopLoops() { for (const l of loops) l?.stop(); loops.length = 0; }

  // ---------- Every frame ----------
  const damp = (cur, target, rate, dt) => cur + (target - cur) * Math.min(1, dt * rate);
  let t = 0;
  const v = new THREE.Vector3();
  function update(dt, s) {
    t = ctx.time?.(dt) ?? t + dt;
    const cam = ctx.camera.position;
    // things that always turn to face you: the stuck-on sound effects, the thought bubble, KAPOW
    for (const g of [...Object.values(m.items).filter((x) => x.userData.billboard && x.visible), m.thought, m.zz, m.kapow]) {
      g.getWorldPosition(v);
      g.rotation.y = Math.atan2(cam.x - v.x, cam.z - v.z);
    }
    const p = s?.puzzle;
    if (!p) return;
    let moving = false;
    // the clubhouse door swings
    const doorTo = doorOpen(p) ? -Math.PI / 2 : 0;
    if (Math.abs(m.door.rotation.y - doorTo) > 0.002) { m.door.rotation.y = damp(m.door.rotation.y, doorTo, 4, dt); moving = true; } else m.door.rotation.y = doorTo;
    movingSolids(doorSolid, m.door.rotation.y === doorTo, solidChange); // not solid while it swings
    // the levers
    for (const pv of Object.values(m.levers)) pv.rotation.x = damp(pv.rotation.x, pv.userData.down ? -0.45 : 0.45, 10, dt);
    // the ladder truck drives out to the park and raises its ladder
    const tr = m.truck, { ladder, fly, basket, axles } = tr.userData;
    if (truckT >= 0 && truckT < 1) {
      truckT = Math.min(1, truckT + dt / 9);
      if (truckT < 0.02 && !tr.userData.honked) { tr.userData.honked = true; play('kp-clang', tr, { volume: 0.5, rate: 1.3 }); }
      moving = true;
    }
    if (truckT < 0) { tr.position.set(...TRUCK_HOME); tr.rotation.y = 0; ladder.rotation.x = 0; fly.position.z = FLY_IN; basket.visible = false; } else {
      const way = truckAt(truckT);
      const roll = Math.hypot(way.x - tr.position.x, way.z - tr.position.z); if (roll < 1) for (const a of axles) a.rotation.x += roll / 0.35;
      tr.position.set(way.x, 0, way.z); tr.rotation.y = way.h;
      const up = truckT >= 1;
      ladder.rotation.x = damp(ladder.rotation.x, up ? -LADDER_TILT : 0, 2, dt);
      if (up && Math.abs(ladder.rotation.x + LADDER_TILT) < 0.002) ladder.rotation.x = -LADDER_TILT;
      fly.position.z = FLY_IN + (FLY_OUT - FLY_IN) * Math.min(1, -ladder.rotation.x / LADDER_TILT); // the upper section slides out as it rises
      basket.visible = up && ladder.rotation.x < -LADDER_TILT * 0.9;
      basket.rotation.x = -ladder.rotation.x;
      if (up && Math.abs(ladder.rotation.x + LADDER_TILT) > 0.002) moving = true;
    }
    movingSolids(truckSolid, truckT < 0 || truckT >= 1, solidChange); // nor the truck on its way
    const floorY = truckT >= 1 && Math.abs(ladder.rotation.x + LADDER_TILT) < 0.01 ? m.basketFloor.userData.home : -50;
    if (m.basketFloor.position.y !== floorY) { m.basketFloor.position.y = floorY; moving = true; }
    if (movers && !moving) { movers = false; ctx.emit?.('colliders-changed'); }
    if (moving) movers = true;
    // the windmill spins while it WHIRRs; the turnstile; the swirl in the tank; Kitbag's tail
    m.blades.rotation.z = t * (powered(p) ? 3.2 : 0.15);
    m.turnArms.rotation.y = damp(m.turnArms.rotation.y, p.gate ? Math.PI * 2 / 3 : 0, 3, dt);
    for (const arm of m.turnArms.children) arm.rotation.z = damp(arm.rotation.z, p.gate ? 1.45 : 0, 4, dt);
    m.swirl.rotation.y = t * 0.7;
    m.npcs.cat.userData.tail.rotation.z = Math.sin(t * 2.4) * 0.4;
    m.npcs.snoozebot.userData.arm.rotation.z = Math.sin(t * 3) * 0.3;
    m.npcs.marigold.userData.body.position.y = Math.abs(Math.sin(t * 1.6)) * 0.05;
    if (p.reversed) softSolids(marigoldSolid, solidChange);
    if (p.reversed) { m.npcs.marigoldZep.userData.body.position.y = 0.25 + Math.sin(t * 2) * 0.08; }
    for (const [id, o] of ctx.others) { // somebody else bounces: you hear it, and the mat dips
      const q = o.mesh.position, up = q.y > 1.25 && Math.hypot(q.x - TRAMPOLINE[0], q.z - TRAMPOLINE[2]) < 1.3;
      if (up && !flying.has(id) && bouncy(p)) { matAt = performance.now(); play('kp-boing', TRAMPOLINE, { volume: 1 }); }
      if (up) flying.add(id); else flying.delete(id);
    }
    m.trampMat.position.y = 0.28 - Math.max(0, Math.sin((performance.now() - matAt) / 120)) * 0.15 * (performance.now() - matAt < 400 ? 1 : 0);
    m.zz.position.y = 2.2 + Math.sin(t * 1.2) * 0.12;
    // the hydrant's jet
    if (performance.now() < jetUntil) {
      const a = new THREE.Vector3(TARGETS.hydrant.at[0] + 0.2, 0.55, TARGETS.hydrant.at[2]), b = new THREE.Vector3(DIAL[0], DIAL[1], DIAL[2] - 0.05);
      const k = Math.min(1, (2500 - (jetUntil - performance.now())) / 400);
      const end = a.clone().lerp(b, k);
      m.jet.visible = true;
      m.jet.position.copy(a).add(end).multiplyScalar(0.5);
      m.jet.scale.set(1, a.distanceTo(end), 1);
      m.jet.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().sub(a).normalize());
    } else m.jet.visible = false;
    // the trampoline: BOING you go, up onto the High Striker's deck
    const feetY = cam.y - 1.6;
    if (near(TRAMPOLINE, 0.95) && feetY > 0.15 && feetY < 0.7 && performance.now() - bounceAt > 1500) {
      if (bouncy(p)) bounce();
      else if (!toldDamp) { toldDamp = true; play('kp-splash', TRAMPOLINE, { volume: 0.6 }); ctx.toast('You jump on the trampoline: SPLASH. It\'s soggy and not one bit bouncy. Wrong sound!', 5000); }
    }
    if (!near(TRAMPOLINE, 1.6)) toldDamp = false;
    // every thing sounds like whatever it's wearing (wrong ones are the clue)
    const now = performance.now();
    for (const target of Object.keys(STUCK_AT)) {
      const sfx = wearing(p, target);
      if (!sfx || target === 'marigold') continue;
      const at = STUCK_AT[target];
      if (Math.hypot(cam.x - at[0], cam.z - at[2]) > 11) continue;
      if (!nextSound[target]) nextSound[target] = now + 2000 + Math.random() * 4000;
      if (now >= nextSound[target]) {
        nextSound[target] = now + (isRight(p, target) ? 14000 : 8000) + Math.random() * 4000;
        play(`kp-${sfx}`, at, { volume: isRight(p, target) ? 0.35 : 0.6 });
      }
    }
    // the page turns
    if (s.startedAt && !p.won) {
      const n = pageNumber(s, hostNow());
      if (!lastPage) lastPage = n;
      else if (n > lastPage) {
        lastPage = n;
        play('kp-page', null, { volume: 0.7 });
        ctx.toast(`PAGE ${n}${n > PAGES ? ' (BONUS PAGE!)' : ''} · ${MEANWHILE[(n - 2) % MEANWHILE.length]}`, 7000);
      }
    }
    if (finaleAt != null) finale((performance.now() - finaleAt) / 1000, dt);
  }
  // up against the tree, and the basket there to stand in
  const ladderReady = () => m.basketFloor.position.y === m.basketFloor.userData.home;
  const inBasket = () => eye().y > LADDER_TOP[1] + 0.8 && Math.hypot(eye().x - LADDER_TOP[0], eye().z - LADDER_TOP[2]) < 0.9;
  function bounce() {
    bounceAt = matAt = performance.now();
    play('kp-boing', TRAMPOLINE, { volume: 1 });
    ctx.launch?.(12);
    setTimeout(() => { ctx.teleport([DECK_AT[0], DECK_AT[1] + 0.5, DECK_AT[2]]); }, 520);
    if (P()?.items.ow === 'striker') setTimeout(() => ctx.toast('BOOOING! You sail up and land on the High Striker\'s deck. The OW! is stuck on the pole right in front of you.', 6000), 700);
  }
  function finale(el, dt) {
    const conf = m.confetti, pos = conf.geometry.attributes.position, vel = conf.userData.v;
    if (!finale.started) {
      finale.started = true;
      play('kp-pow', m.npcs.marigoldZep, { volume: 1 });
      setTimeout(() => play('kp-kapow', m.tank, { volume: 1 }), 350);
      setTimeout(() => play('kp-cheer', null, { volume: 0.9 }), 1200);
      m.kapow.visible = true;
      conf.visible = true;
      for (let i = 0; i < pos.count; i++) {
        const n = (k) => scatter(i, k); // (thrown the same way on every screen)
        pos.setXYZ(i, m.tank.position.x + n(0) - 0.5, 1.5 + n(1), m.tank.position.z + n(2) - 0.5);
        vel.set([(n(3) - 0.5) * 7, 3 + n(4) * 5, (n(5) - 0.5) * 7], i * 3);
      }
      ctx.toast('POW! goes Marigold\'s fist, and the Hush-O-Matic goes... KAPOW!!! Confetti everywhere. The Professor smiles in his sleep.', 9000);
    }
    m.tank.scale.setScalar(Math.max(0.001, 1 - el * 3));
    if (el > 0.4) m.tank.visible = false;
    m.kapow.scale.setScalar(Math.min(1, el * 4) * (1 + Math.sin(el * 6) * 0.04));
    for (let i = 0; i < pos.count; i++) {
      vel[i * 3 + 1] -= 6 * dt;
      const y = pos.getY(i) + vel[i * 3 + 1] * dt;
      pos.setXYZ(i, pos.getX(i) + vel[i * 3] * dt, Math.max(0.02, y), pos.getZ(i) + vel[i * 3 + 2] * dt);
      if (y <= 0.02) { vel[i * 3] *= 0.8; vel[i * 3 + 2] *= 0.8; }
    }
    pos.needsUpdate = true;
    if (el > 14) finaleAt = null;
  }

  // ---------- What the crosshair says ----------
  function targetPrompt(target, p, held) {
    const T = TARGETS[target];
    const on = wearing(p, target);
    const name = cap(T.name);
    if (target === 'marigold') return held === 'pow' ? 'E · Give Marigold her POW' : 'Marigold, flying!';
    if (target === 'bubble') {
      if (isRight(p, 'bubble')) return 'Snoozebot\'s thought: PILL + OW!';
      return held ? `E · Stick the ${word(held)} in the thought bubble` : 'Snoozebot\'s thought bubble: PILL + ?';
    }
    if (on && isRight(p, target)) {
      if (target === 'phone') return 'E · Answer the phone';
      return `${name}: ${word(on)} (its own sound)`;
    }
    if (held) return ITEMS[held].sfx ? `E · Stick the ${word(held)} on ${T.name}${on ? ` (swap for its ${word(on)})` : ''}` : `${name}${on ? `, going ${word(on)}` : ''}`;
    if (target === 'cat' && !(ladderUp(p) && eye().y > 3.2)) return `Kitbag, up the tree, going ${word(on)}`;
    return on ? `E · Peel the ${word(on)} off ${T.name}` : name;
  }
  function prompt(obj) {
    const p = P();
    if (!p) return '';
    const u = obj.userData;
    const held = carrying(p);
    switch (u.id) {
      case 'target': return targetPrompt(u.target, p, held);
      case 'item': {
        const at = String(p.items[u.item]);
        if (at.startsWith('on:')) return targetPrompt(at.slice(3), p, held);
        if (at === 'striker') return eye().y > 4.4 ? 'E · Peel the OW! off the High Striker' : 'An OW!, stuck way up on the High Striker';
        if (held) return word(u.item);
        return `E · Take ${ITEMS[u.item].sfx ? `the ${word(u.item)}` : ITEMS[u.item].name}`;
      }
      case 'marigold-hq': return 'E · Talk to the Mighty Marigold';
      case 'letty': return 'E · Talk to Letty';
      case 'snoozebot': return 'E · Talk to Snoozebot';
      case 'hush': return held === 'earmuffs' ? 'E · Put the earmuffs on the Professor' : p.muffs ? 'Professor Hush, snug in his earmuffs' : 'Professor Hush, fast asleep';
      case 'catalog': return 'E · Read the SFX Catalog';
      case 'muffstand': return p.items.earmuffs == null ? 'Letty\'s SHHH-PROOF earmuffs' : 'An empty stand';
      case 'turnstile': return p.gate ? 'The turnstile: open' : held === 'pass' ? 'E · Show the Pier Pass' : 'The turnstile: PIER PASS HOLDERS ONLY';
      case 'truck': return ladderReady() ? (inBasket() ? 'E · Climb down the ladder' : 'E · Climb the ladder') : 'The ladder truck';
      case 'striker': return 'The High Striker';
      case 'pole': return 'E · The brass pole';
      case 'dial': return p.elevator ? 'The dial: PASSWORD ACCEPTED' : 'E · The elevator\'s letter dial';
      case 'elevator': return p.elevator ? 'E · Ride the elevator up' : 'The elevator (locked)';
      case 'powerbox': return 'E · The power box';
      case 'elevator-down': return 'E · Ride the elevator down';
      case 'tank': return p.items.pow === 'tank' ? 'E · Take the POW' : 'The Hush-O-Matic';
      case 'lever': return p.reversed ? 'A lever' : `E · Pull the ${u.color} lever`;
      case 'strip': return 'E · Look at the comic strip';
      case 'cover': return 'E · The cover of issue #1';
      case 'ad': return 'E · Read the ad';
      case 'fountain': return 'A fountain with a little statue of Marigold';
    }
    return '';
  }

  // ---------- Pressing E ----------
  async function act(action, payload) {
    const res = await ctx.request(action, payload);
    react(action, payload ?? {}, res, true);
    return res;
  }
  function react(action, payload, res, mine, who) {
    if (!res) return;
    const someone = who ?? 'Someone';
    if (!res.ok) {
      if (!mine) { if (res.reason === 'pfft') ctx.toast('PFFT! Wrong order: the Hush-O-Matic coughs, and all four levers spring back up.', 5000); return; }
      switch (res.reason) {
        case 'wrong-word': play('kp-pfft', DIAL, { volume: 0.6 }); return ctx.toast('BZZT! The dial shakes its letters back to A. Snoozebot: "THAT IS NOT WHAT I AM THINKING ABOUT."', 6000);
        case 'pfft': return ctx.toast(`PFFT! That wasn't the order: the Hush-O-Matic coughs and every lever springs back up. It needs ${Math.ceil(res.left / 1000)} seconds to catch its breath. Read the strip on the wall again.`, 7000);
        case 'lever-jam': return ctx.toast(`Still coughing. The levers won't budge for another ${Math.ceil(res.left / 1000)} seconds.`, 3000);
        case 'too-high': if (payload.target === 'cat') return ctx.toast(`${KITBAG_UP} She's way out of reach. If only there were a ladder...`, 8000); break;
      }
      return ctx.toast(REASONS[res.reason] ?? 'That didn\'t work.', 6000);
    }
    switch (action) {
      case 'peel': play('kp-peel', STUCK_AT[res.target] ?? null, { volume: 0.7 }); if (mine) ctx.toast(`SHHLUP! You peel the ${word(res.sfx)} off ${TARGETS[res.target].name}. Stick it on something (E).`, 4000); break;
      case 'stick': {
        play('kp-thwap', STUCK_AT[res.target] ?? null, { volume: 0.8 });
        if (res.won) break;
        if (res.fixed) {
          setTimeout(() => play(`kp-${res.sfx}`, STUCK_AT[res.target] ?? TARGETS[res.target].at, { volume: 1 }), 300);
          ctx.toast(mine ? FIX[res.target] : `${someone}: ${FIX[res.target]}`, 9000);
        } else if (mine) ctx.toast(`THWAP! The ${word(res.sfx)} goes on ${TARGETS[res.target].name}${res.got ? `, and you peel off its ${word(res.got)}` : ''}.`, 5000);
        break;
      }
      case 'take':
        play('kp-peel', null, { volume: 0.5 });
        if (mine && res.item === 'ow') ctx.toast('SHHLUP! You peel the OW! off the High Striker\'s pole. Snoozebot\'s bubble looked like it was missing something...', 6000);
        if (mine && res.item === 'pass') ctx.toast('Marigold\'s Pier Pass! The funfair\'s turnstile wants one of these.', 6000);
        if (mine && res.item === 'pow') ctx.toast('You scoop up the POW. It\'s warm, and it hums.', 5000);
        break;
      case 'drop': play('kp-thwap', null, { volume: 0.3 }); break;
      case 'gate': if (res.fresh) ctx.toast(mine ? 'The turnstile gobbles the Pier Pass and clicks round: CLICK-CLACK. The funfair is open!' : `${someone} opened the funfair's turnstile with Marigold's Pier Pass.`, 6000); break;
      case 'letty': ctx.toast(mine ? LETTY_MUFFS : `${someone} got Letty's SHHH-PROOF earmuffs.`, 8000); break;
      case 'password': if (res.fresh) ctx.toast(mine ? 'DING! The dial lights green and the elevator gate rattles open. Snoozebot: "PASSWORD ACCEPTED. MIND THE GAP." Step in (E).' : `${someone} cracked the elevator's password! It's open at the mooring mast.`, 7000); break;
      case 'lever': play('kp-lever', m.levers[res.color], { volume: 0.8 }); break;
      case 'muffs': if (res.fresh) ctx.toast(mine ? HUSH_LINES.muffs : `${someone} slipped the earmuffs on Professor Hush. He's smiling.`, 7000); break;
      case 'hint': {
        const hp = HINTS.find((x) => x.id === res.puzzle);
        if (!mine && hp) ctx.toast(`Letty's tip · ${hp.name}: ${hp.hints[res.level - 1]}`, 9000);
        play('kp-page', null, { volume: 0.3 });
        break;
      }
    }
  }

  function useTarget(target) {
    const p = P();
    const held = carrying(p);
    const on = wearing(p, target);
    if (target === 'marigold') {
      if (held) return act('stick', { target });
      return ctx.toast(p.muffs ? 'Marigold: "Earmuffs on? Then where\'s my POW? It popped out of the tank."' : 'Marigold, flying circles: "My POW popped out of the tank! But earmuffs on the Professor FIRST, or he\'ll wake up cranky."', 7000);
    }
    if (target === 'bubble') {
      if (held) return act('stick', { target });
      return ctx.toast(isRight(p, 'bubble') ? 'The bubble: a PILL, plus OW!' : 'Snoozebot\'s thought bubble: a PILL, a plus sign... and an empty burst where a sound effect should go.', 6000);
    }
    if (on && isRight(p, target)) {
      play(`kp-${on}`, STUCK_AT[target], { volume: 0.8 });
      if (target === 'phone') return readPage('The phone', [HUSH_CALL]);
      if (target === 'trampoline') return ctx.toast('BOING! Jump on it!', 3000);
      if (target === 'cat') return ctx.toast('MEOW. Kitbag purrs.', 3000);
      return ctx.toast(`${cap(TARGETS[target].name)} wears its own ${word(on)}. It keeps it.`, 4000);
    }
    if (held) return act('stick', { target });
    if (target === 'cat' && !(ladderUp(p) && eye().y > 3.2)) { play(`kp-${on}`, STUCK_AT.cat, { volume: 0.8 }); return ctx.toast(`${KITBAG_UP}${ladderUp(p) ? ' The ladder truck\'s right there: climb up (E on the truck).' : ' She\'s way out of reach. If only there were a ladder...'}`, 8000); }
    if (!on) return ctx.toast(REASONS['nothing-on']);
    return act('peel', { target });
  }

  function interact(obj) {
    const p = P();
    if (!p) return;
    const u = obj.userData;
    const held = carrying(p);
    switch (u.id) {
      case 'target': return useTarget(u.target);
      case 'item': {
        const at = String(p.items[u.item]);
        if (at.startsWith('on:')) return useTarget(at.slice(3));
        if (at === 'striker' && eye().y < 4.4) return ctx.toast('The OW! is stuck way up on the High Striker\'s pole, above the deck. You\'d need a mighty bounce to get up there.', 6000);
        return act('take', { item: u.item });
      }
      case 'marigold-hq': {
        play('kp-zwoop', null, { volume: 0.3, rate: 1.4 });
        if (marigoldLine < 0) { marigoldLine = 0; return readPage('The Mighty Marigold', [MARIGOLD_HELLO]); }
        const l = MARIGOLD_LINES[marigoldLine % MARIGOLD_LINES.length]; marigoldLine++;
        return ctx.toast(l, 8000);
      }
      case 'letty': return openLetty();
      case 'snoozebot': {
        if (snoozeLine++ === 0) return ctx.toast(SNOOZEBOT, 9000);
        return ctx.toast(p.elevator ? 'Snoozebot: "PASSWORD ACCEPTED. I AM NOW THINKING ABOUT DUSTING."' : 'Snoozebot dusts the dial and hums. Silently. "I NEVER FORGET THE PASSWORD. I ONLY THINK ABOUT IT."', 6000);
      }
      case 'hush': if (held === 'earmuffs') return act('muffs'); return ctx.toast(p.muffs ? 'The Professor, snug in his fuzzy earmuffs, sleeping like a baby.' : HUSH_LINES.asleep, 6000);
      case 'catalog': return readPage('The SFX Catalog', ['Every sound and what it belongs to:', ...CATALOG]);
      case 'muffstand': return ctx.toast(p.items.earmuffs == null ? 'SHHH-PROOF earmuffs, the fuzziest in Bright City. A little card: "Ask at the counter."' : 'The stand is empty.', 5000);
      case 'turnstile': if (p.gate) return; return act('gate');
      case 'truck': {
        if (ladderReady()) { play('kp-thwap', null, { volume: 0.3, rate: 1.5 }); return ctx.teleport(inBasket() ? [TRUCK_PARK[0], 0.05, TRUCK_PARK[2] + 1.6] : [LADDER_TOP[0], LADDER_TOP[1] + 0.3, LADDER_TOP[2]]); }
        return ctx.toast(ladderUp(p) ? 'The truck is on its way!' : 'The ladder truck, polished and ready. The firefighters are waiting for the bell.', 5000);
      }
      case 'striker': return ctx.toast(p.items.ow === 'striker' ? 'The High Striker. Something is stuck up on its pole, above the deck: an OW! The deck is far too high to climb.' : 'The High Striker. RING THE BELL!', 6000);
      case 'pole': return ctx.toast('Whee! (The pole is only as tall as the panel. You slide down it in no time.)', 4000);
      case 'dial': {
        if (p.elevator) return ctx.toast('PASSWORD ACCEPTED. The elevator is open.', 4000);
        if (!powered(p)) return ctx.toast(REASONS['no-power'], 6000);
        if (!cleanDial(p)) return ctx.toast(REASONS.goo, 6000);
        return openDial();
      }
      case 'elevator': {
        if (!p.elevator) return ctx.toast('The elevator gate is locked. The dial beside it wants a six-letter password.', 5000);
        play('kp-elevator', null, { volume: 0.9 });
        ctx.teleport(ZEP_ARRIVE);
        if (!toldZep) { toldZep = true; setTimeout(() => ctx.toast('ZWOOP! Up the mast you go, into the Quiet Zeppelin\'s gondola. It\'s very, very quiet up here. Shhh: the Professor is asleep.', 8000), 300); }
        return;
      }
      case 'elevator-down': play('kp-elevator', null, { volume: 0.7, rate: 0.85 }); ctx.teleport(ELEVATOR_ARRIVE); return;
      case 'powerbox': return ctx.toast(powered(p) ? 'The power box hums, its lamp green: the park windmill is spinning.' : 'The power box, its lamp red: NO POWER. The cable runs off along the gutter, all the way round to the park windmill.', 6000);
      case 'tank': if (p.items.pow === 'tank') return act('take', { item: 'pow' }); return ctx.toast(p.reversed ? 'The Hush-O-Matic, running backward and empty.' : 'The Hush-O-Matic: a glass tank of swirling, stolen sound effects. Its four levers are on the console by the wall.', 6000);
      case 'lever': if (p.reversed) return; return act('lever', { color: u.color });
      case 'strip': return openStrip();
      case 'cover': return readPage('THE MIGHTY MARIGOLD #1', ['The very first issue, framed. Marigold, flying, fist first: WHOOSH!', 'Somebody has written on the frame: "To my sidekicks, whoever you\'ll be. M."']);
      case 'ad': return readPage('SIDEKICKS WANTED!', ['Brave? Kind? Good at sticking things on other things?', 'Apply in person: The Mighty Marigold #50.', 'No capes required.', '(You applied. Here you are.)']);
      case 'fountain': return ctx.toast('A little statue of Marigold, fist up. The fountain should go splish. It doesn\'t.', 4000);
    }
  }
  function release() {}
  function dropIt() {
    const p = P();
    if (!p || !carrying(p)) return false;
    const at = dropSpot({ map: { root, interactables }, camera: ctx.camera, avoid: Object.values(m.items) });
    if (!at) { ctx.toast('No room to put it down here. Try a step away', 2500); return true; }
    act('drop', { at });
    return true;
  }

  // ---------- Panels ----------
  const h = (tag, props = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, val] of Object.entries(props)) {
      if (k === 'on') for (const [ev, fn] of Object.entries(val)) el.addEventListener(ev, fn);
      else if (k === 'class') el.className = val;
      else if (k === 'style') el.style.cssText = val;
      else if (k in el) el[k] = val;
      else el.setAttribute(k, val);
    }
    for (const kid of kids.flat()) if (kid != null) el.append(kid);
    return el;
  };
  const open = (title, build, { onKey, wide = false, onClose } = {}) => {
    panelRefresh = null;
    ctx.openPanel({ title, build, onKey, wide, onClose: () => { panelRefresh = null; onClose?.(); } });
  };
  const btn = (label, onClick, cls = '') => h('button', { type: 'button', class: cls, textContent: label, on: { click: onClick } });
  function readPage(title, lines) {
    play('kp-page', null, { volume: 0.4 });
    open(title, (b) => b.append(h('div', { class: 'paper', textContent: lines.join('\n\n') })));
  }

  // Letty's counter: hello, the earmuffs, the catalog
  function openLetty() {
    play('kp-page', null, { volume: 0.3 });
    open('Letty\'s Sound Effects', (b) => {
      const body = h('div');
      const drawIt = () => {
        const p = P();
        body.replaceChildren(
          h('div', { class: 'paper', textContent: LETTY_HELLO }),
          h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin-top:10px' },
            p.items.earmuffs == null ? btn('Ask about the earmuffs', () => act('letty').then((r) => { if (r?.ok) ctx.closePanel(); }), 'primary') : null,
            btn('Read the catalog', () => readPage('The SFX Catalog', ['Every sound and what it belongs to:', ...CATALOG])),
            btn('Ask for a tip (H)', () => openHints())),
        );
      };
      drawIt();
      b.append(body);
      panelRefresh = drawIt;
    });
  }

  // The elevator's dial: six letter wheels
  function openDial() {
    let drawIt = () => {};
    const word = ctx.draft('dial', ['A', 'A', 'A', 'A', 'A', 'A'], () => drawIt());
    const turn = (i, by) => { dialAt = i; word.set({ [i]: String.fromCharCode(((word.v[i].charCodeAt(0) - 65 + by + 26) % 26) + 65) }); };
    const enter = () => act('password', { word: word.v.join('') }).then((r) => { if (r?.ok) ctx.closePanel(); else if (r?.reason === 'wrong-word') { dialAt = 0; word.reset(); } });
    play('kp-lever', DIAL, { volume: 0.3, rate: 1.5 });
    open('The elevator\'s password', (b) => {
      const wheels = h('div', { class: 'kp-dial' });
      drawIt = () => {
        wheels.replaceChildren(...word.v.map((ch, i) => h('div', { class: `kp-wheel${i === dialAt ? ' on' : ''}` },
          btn('▲', () => { turn(i, 1); drawIt(); }),
          h('div', { class: 'kp-letter', textContent: ch, on: { click: () => { dialAt = i; drawIt(); } } }),
          btn('▼', () => { turn(i, -1); drawIt(); }))));
      };
      drawIt();
      b.append(
        h('div', { class: 'paper', textContent: 'Six letter wheels under a sign: PASSWORD, PLEASE. Click the arrows, or just type.' }),
        wheels,
        h('div', { style: 'display:flex;justify-content:center;margin-top:10px' }, btn('Enter', enter, 'primary')),
      );
      panelRefresh = () => { if (P().elevator) ctx.closePanel(); else drawIt(); };
    }, {
      onKey: (e) => {
        if (/^Key[A-Z]$/.test(e.code)) { word.set({ [dialAt]: e.code.slice(3) }); dialAt = Math.min(5, dialAt + 1); panelRefresh?.(); return true; }
        if (e.code === 'Backspace') { dialAt = Math.max(0, dialAt - 1); panelRefresh?.(); return true; }
        if (e.code === 'ArrowLeft') { dialAt = Math.max(0, dialAt - 1); panelRefresh?.(); return true; }
        if (e.code === 'ArrowRight') { dialAt = Math.min(5, dialAt + 1); panelRefresh?.(); return true; }
        if (e.code === 'ArrowUp' || e.code === 'ArrowDown') { turn(dialAt, e.code === 'ArrowUp' ? 1 : -1); return true; }
        if (e.code === 'Enter') { enter(); return true; }
        return false;
      },
    });
  }

  // The Professor's silent manual: the six panels as they hang, A to F
  function openStrip() {
    play('kp-page', null, { volume: 0.4 });
    open('How to switch off the Hush-O-Matic', (b) => {
      const grid = h('div', { class: 'kp-strip' });
      for (const [label, n] of Object.entries(WALL)) {
        const c = h('canvas', { width: 300, height: 300 });
        const g = c.getContext('2d');
        drawStrip(g, 300, 300, { n, label });
        document.fonts?.ready.then(() => drawStrip(g, 300, 300, { n, label }));
        grid.append(c);
      }
      b.append(h('div', { class: 'paper', textContent: 'Six panels, hung out of order, and every word bubble empty: the Hush-O-Matic sucked the words out too. Work out the true order, then do what the Professor does.' }), grid);
    }, { wide: true });
  }

  // B: the sidekick handbook
  let bookPage = 0;
  function openHandbook() {
    play('kp-page', null, { volume: 0.4 });
    open('The Sidekick Handbook', (b) => {
      const body = h('div');
      const drawIt = () => {
        bookPage = Math.max(0, Math.min(HANDBOOK.length - 1, bookPage));
        const pg = HANDBOOK[bookPage];
        body.replaceChildren(
          h('div', { style: 'display:flex;gap:4px;flex-wrap:wrap;margin-bottom:8px' }, ...HANDBOOK.map((x, i) => btn(x.title, () => { bookPage = i; drawIt(); }, i === bookPage ? 'primary' : ''))),
          h('div', { class: 'paper', textContent: `${pg.title}\n\n${pg.lines.join('\n\n')}` }));
      };
      drawIt();
      b.append(body);
      panelRefresh = drawIt;
    }, { wide: true, onKey: (e) => { if (e.code === 'ArrowRight') { bookPage++; panelRefresh?.(); return true; } if (e.code === 'ArrowLeft') { bookPage--; panelRefresh?.(); return true; } return false; } });
  }

  // H: Letty's tips
  function openHints() {
    play('kp-page', null, { volume: 0.3 });
    open('Letty\'s tips', (b) => {
      const list = h('div', { class: 'list' });
      const said = ctx.draft('hints', { text: 'Letty, leaning on her counter: "Stuck, sugar? Pick one: a nudge, then a clue, then I\'ll just tell you." Everybody hears it, and the end card counts them.' }, () => { out.textContent = said.v.text; });
      const out = h('div', { class: 'screen-text', textContent: said.v.text });
      const drawIt = () => {
        const p = P();
        const ids = [...new Set([...availableHints(p), ...Object.keys(p.hints)])];
        list.replaceChildren(...ids.map((id) => {
          const hp = HINTS.find((x) => x.id === id), used = p.hints[id] ?? 0;
          return h('button', { type: 'button', on: { click: () => act('hint', { puzzle: id }).then((r) => { if (r?.ok) said.set({ text: `${hp.name} · ${r.level}/3\n${hp.hints[r.level - 1]}` }); }) } },
            hp.name, h('small', { textContent: used ? `${used} of 3 tips heard` : 'No tips yet' }));
        }));
      };
      drawIt();
      b.append(out, list);
      panelRefresh = drawIt;
    });
  }

  return {
    root,
    background: '#8fd8ff',
    fog: null,
    bounds: [],
    interactables,
    // the ladder truck shoulders you aside on its way to the park
    movers: () => (truckT >= 0 && truckT < 1 ? [-1.15, 0, 1.15].map((d) => ({ x: m.truck.position.x + Math.sin(m.truck.rotation.y) * d, z: m.truck.position.z + Math.cos(m.truck.rotation.y) * d, r: 0.9, y1: 1.9 })) : []),
    named: { door: m.door, phone: m.phone, dial: m.dial, tank: m.tank },
    lobbyView: { position: [0, 13, 19], lookAt: [0, 0, -2] },
    intro: INTRO,
    help: 'WASD move · Shift sprint · Space jump · C crouch · E use (peel and stick sound effects) · Q put down · B handbook · H Letty\'s tips · Enter chat · Esc menu',
    apply,
    prompt,
    interact,
    release,
    event(msg) { react(msg.action, msg.payload ?? {}, msg.result, false, whoName(msg.id)); },
    update,
    key(e) {
      if (e.code === 'KeyH') { if (P()) openHints(); return true; }
      if (e.code === 'KeyB') { if (P()) openHandbook(); return true; }
      if (e.code === 'KeyQ') return dropIt();
      return false;
    },
    hud(s, now) {
      const p = s.puzzle;
      now ??= hostNow();
      let status;
      if (p.won) status = 'KAPOW!';
      else if (!s.startedAt) status = 'WAITING FOR ANOTHER SIDEKICK';
      else {
        const n = pageNumber(s, now);
        status = n > PAGES ? `BONUS PAGE ${n - PAGES} · THE ISSUE RUNS LONG` : `PAGE ${n} OF ${PAGES}`;
      }
      const held = carrying(p);
      const carry = held ? `Carrying: ${word(held)} · <kbd>Q</kbd> put down · ` : '';
      return { status, holding: `${carry}<kbd>B</kbd> handbook · <kbd>H</kbd> Letty's tips` };
    },
    heldBy: (s, id) => m.items[heldBy(s.puzzle, id)],
    playerTag: (pl) => {
      const p = state?.puzzle;
      if (!p) return '';
      const held = heldBy(p, pl.id);
      return held ? ` · ${word(held)}` : '';
    },
    ending(s) {
      const p = s.puzzle;
      const secs = Math.round((s.escapedAt - s.startedAt) / 1000);
      const n = p.hintCount;
      return {
        title: 'KAPOW!',
        lines: [
          `Bright City has its sounds back, on page ${p.wonPages} of ${PAGES}${p.wonPages > PAGES ? ' (the issue ran long, and nobody minded)' : ''}.`,
          { text: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, stat: true },
          `${p.swaps} sound effect${p.swaps === 1 ? '' : 's'} stuck on things.`,
          p.leverWrong ? `The Hush-O-Matic went PFFT ${p.leverWrong} time${p.leverWrong === 1 ? '' : 's'}.` : 'You read the silent manual right the first time.',
          n ? `${n} tip${n === 1 ? '' : 's'} from Letty` : 'No tips from Letty: "Sidekicks? You\'re HEROES."',
          names() ? `The sidekicks: ${names()}` : '',
          'Professor Hush sleeps right through it, earmuffs on, smiling. NEXT ISSUE: THE MIGHTY MARIGOLD AND HER AMAZING SIDEKICKS!',
        ].filter(Boolean),
        delay: 9000,
      };
    },
    dispose() {
      stopLoops();
      root.traverse((o) => { o.geometry?.dispose(); });
    },
  };
}
