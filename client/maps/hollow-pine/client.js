// Hollow Pine, the players' side: draws the waystation from the room state, turns aiming and E
// into actions for the host (rules.js), opens the close-up panels (the three door locks, the
// papers, the telegraph tape, the trunk, the beacon's shutter), works the holds (bellows, tongs,
// the hoist ropes), lifts whoever stands on the hoist, and plays the storm. The design is
// design/maps/05-hollow-pine.md.
import * as THREE from 'three';
import { audio } from '../../audio.js';
import { buildWorld, makeItem, HOIST, PANS as PAN_SPOTS, VISTA } from './world.js';
import { registerSounds } from './sounds.js';
import { softSolids } from '../../drop.js';
import {
  drawCodeCard, drawTimetable, drawTrailMap, drawChalkboard, drawShoeBoard, drawStudBook, drawLedger, drawTape, drawNote,
  drawAgnesNote, COACH_PATH, flashes, PAL,
} from './textures.js';
import {
  ITEMS, STORY, HINT_PUZZLES, ROOM_NAMES, TAPE_1, TAPE_2, COAL_STRIKES, HOIST_SECONDS, WEIGHTS, NUGGET_OZ, hintPuzzle, itemName, clockText, coachText, COACH_MINUTES,
} from './data.js';
import { heldBy, itemAt, itemsAt, ironHot, panWeight, scaleTilt, availableHints, createPuzzle, info, doorOpen } from './rules.js';
import { INTRO } from './intro.js';

const HAND = 2.5; // how far you can reach (m)
const ACT = ['', 'SNOWBOUND', 'THREE KEYS', 'THE BEACON'];
// Places you can take things from (pressing E on the place takes what's in it)
const TAKE_FROM = new Set(['coal-bin', 'tin', 'bucket', 'hay', 'doorstop', 'case', 'anvil', 'strongbox', 'trunk', 'shelf', 'drawer', 'pan-left', 'pan-right']);
const HOLDS = { bellows: 'the bellows', tongs: 'the tongs', 'rope-a': 'a hoist rope', 'rope-b': 'a hoist rope' };
const LOCKS = {
  post: { title: 'The Trading Post\'s padlock', slots: 3, letters: false, tag: STORY.postTag, intro: 'A chain through the door handle and a brass padlock with three number rings.', button: 'Pull the shackle' },
  smithy: { title: 'The Smithy\'s latch', slots: 5, letters: true, tag: STORY.smithyTag, intro: 'The latch is frozen solid inside a ring lock: five rings of letters, rimed with frost.', button: 'Lift the latch' },
  office: { title: 'The Office\'s dial', slots: 4, letters: false, tag: STORY.officeTag, intro: 'A brass dial lock with four drums, like a clock\'s: two for the hour, two for the minutes.', button: 'Turn the handle' },
};

const REASONS = {
  'hands-full': 'Your hands are full. Q puts back what you carry.',
  'empty-hands': "You're not carrying anything.",
  'wrong-item': "That doesn't go there.",
  'cant-take': "You can't take that.",
  'already-open': "It's already open.",
  'bad-code': 'Set every ring first.',
  'wrong-code': "It won't give. That isn't it.",
  'someone-else': 'Someone else has hold of that.',
  'already-forged': 'The key is already forged.',
  'cold-forge': 'The forge is stone cold. It needs fuel.',
  'busy-hands': 'You can\'t swing the hammer while you\'re holding on to something.',
  'no-tongs': 'Somebody needs to hold the iron steady with the tongs.',
  'iron-cold': 'Clang. The iron isn\'t hot enough: it needs the bellows working, and the tongs holding it.',
  'need-two': 'It takes two people hauling, one on each rope.',
  'keep-holding': 'Keep hauling…',
  'need-can': 'You need something to fill.',
  'already-full': "It's already full.",
  'empty-can': 'The oil can is empty. The drum in the yard has lamp oil.',
  'no-oil': 'There\'s no oil in the lamp: a match would only burn your fingers.',
  'already-lit': 'The beacon is already burning.',
  'not-lit': 'The beacon isn\'t lit.',
  'bad-signal': 'Set the flashes first: two or three, each short or long.',
  'not-yet': 'Not yet.',
  'wrong-lock': 'The key won\'t go in. Wrong metal.',
  'scale-done': 'The scale is balanced and the strongbox open: leave it be.',
  finished: 'The coach is on its way up the high road.',
  'no-hint': 'The almanac has nothing on that yet.',
};

const LIGHT = { hemi: ['#7d8db0', '#3a2e22', 0.9], moon: ['#a9bde0', 1.1, [-7, 16, -9]], bg: '#0a101b', fog: ['#0f1724', 16, 48] };

export function createMap(ctx) {
  registerSounds(audio);
  const { root, interactables, m, anchors } = buildWorld();
  const camera = ctx.camera;

  // ---------- Light: a cold moon over the snow, the warmth all from lamps ----------
  const hemi = new THREE.HemisphereLight(...LIGHT.hemi);
  const moon = new THREE.DirectionalLight(LIGHT.moon[0], LIGHT.moon[1]);
  moon.position.set(...LIGHT.moon[2]);
  moon.target.position.set(0, 0, 0);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 50 });
  moon.shadow.bias = -0.0004;
  moon.shadow.normalBias = 0.03;
  root.add(hemi, moon, moon.target);

  // ---------- Things you carry ----------
  const itemMeshes = {};
  for (const id of Object.keys(ITEMS)) {
    const mesh = makeItem(id);
    Object.assign(mesh.userData, { id: 'item', item: id });
    root.add(mesh);
    interactables.push(mesh);
    itemMeshes[id] = mesh;
  }

  // ---------- State ----------
  let state = null;
  let lastPuzzle = null;
  let panelRefresh = null;
  let holding = null; // the hold target I keep E down on
  let hoistAsked = 0, bellowsPuff = 0, ended = 0;
  let hoistY = HOIST.low, riding = false;
  let hammer = 0; // the hammer's swing (seconds left)
  let flashQueue = []; // the shutter's flashes: [{ open, until }]
  let flashT = 0;
  let coach = { from: COACH_PATH.start, to: COACH_PATH.start, k: 1, dur: 1 }; // the coach's lamps on the pass
  let lastSignals = 0;
  const sounds = { wind: null, fire: null, telegraph: null, flame: null };
  const P = () => state?.puzzle;
  const me = () => ctx.selfId();
  const carrying = () => (state && me() ? heldBy(P(), me()) : null);
  const at = (obj) => obj.getWorldPosition(new THREE.Vector3());
  const play = (name, where, opts = {}) => audio.play(name, { position: where ? (Array.isArray(where) ? where : at(where)) : undefined, ...opts });
  const tex = (mesh) => mesh.userData.tex.userData;
  const holdMesh = { bellows: m.bellows, tongs: m.tongs, 'rope-a': m.ropes[0].knot, 'rope-b': m.ropes[1].knot };
  const elapsed = () => (state?.startedAt ? Math.max(0, ctx.hostNow() - state.startedAt) : 0);

  // Before any room state (behind the lobby): the station as it starts
  {
    const start = createPuzzle();
    for (const [id, mesh] of Object.entries(itemMeshes)) placeItem(id, mesh, start);
    tex(m.clock).redraw('11:00 PM');
    tex(m.tape).redraw(TAPE_1);
    tex(m.vista).redraw({ lit: false });
    placeCoach(COACH_PATH.start);
  }

  // ---------- Drawing the state ----------
  function apply(next) {
    state = next;
    // (a copy of the last puzzle: on the host the room's own objects are changed in place)
    const p = next.puzzle, q = lastPuzzle;
    lastPuzzle = JSON.parse(JSON.stringify(p));
    const changed = (k) => !q || JSON.stringify(q[k]) !== JSON.stringify(p[k]);
    const live = Boolean(q);

    // Doors: blockers go when they open
    if (changed('doors') || changed('gaveWay')) {
      for (const [room, d] of Object.entries(m.doors)) {
        const open = doorOpen(p, room);
        d.block.visible = !open;
        d.lock.visible = !open;
        if (!live) d.pivot.rotation.y = open ? d.swing * 1.7 : 0;
      }
      ctx.emit?.('colliders-changed');
    }
    if (changed('tower')) {
      m.towerDoor.block.visible = !p.tower;
      m.towerDoor.hit.visible = !p.tower;
      if (!live) m.towerDoor.pivot.rotation.y = p.tower ? 1.7 : 0;
      ctx.emit?.('colliders-changed');
    }
    for (const [metal, lock] of Object.entries(m.locks)) {
      lock.userData.shackle.position.y = p.locks[metal] ? 0.1 : 0.05;
      lock.visible = !p.tower;
    }
    m.hasp.visible = !p.tower;
    // The forge, the scale, the trunk, the lamp
    m.coals.visible = p.forge;
    if (!live) m.strongboxLid.rotation.x = p.scale ? -1.8 : 0;
    if (!live) m.trunk.userData.lid.rotation.x = p.trunk ? -1.9 : 0;
    m.lampOil.visible = p.oil;
    if (changed('lit')) tex(m.vista).redraw({ lit: p.lit });
    if (changed('tower')) tex(m.tape).redraw(p.tower ? TAPE_2 : TAPE_1);
    for (const [id, mesh] of Object.entries(itemMeshes)) placeItem(id, mesh, p);
    // The hoist: snap if we've just arrived
    if (!live) { hoistY = p.hoist ? HOIST.high : HOIST.low; setHoist(hoistY); ctx.emit?.('colliders-changed'); }
    // The coach on the pass
    if (!live || changed('won')) aimCoach(p, !live);
    lastSignals = p.signals;
    if (q) stateSounds(q, p);
    syncLoops(p);
    if (p.won && !q?.won) ended = live ? 0.0001 : 30;
    // Let go of a hold the host has dropped (someone else took it, or it reset)
    if (holding && p.holds[holding]?.id !== me()) holding = null;
    panelRefresh?.();
  }

  function stateSounds(q, p) {
    for (const room of ['post', 'smithy', 'office']) {
      if (!q.doors[room] && p.doors[room] && !q.gaveWay) {
        play('hp-latch', m.doors[room].pivot, { volume: 1 });
        play('hp-chain', m.doors[room].pivot, { volume: 0.7 });
        if (p.act === 1) ctx.toast(`${cap(ROOM_NAMES[room])}'s door swings open`, 4000);
      }
    }
    if (!q.gaveWay && p.gaveWay) {
      play('hp-burst', null, { volume: 1 });
      ctx.toast('A gust howls through the station and every door bursts open on its hinges. The yard is yours · ACT 2 · THREE KEYS', 7000);
    } else if (q.act < 2 && p.act >= 2) {
      play('hp-creak', null, { volume: 0.7, delay: 0.8 });
      ctx.toast('All three doors are open. The storm drops for a moment, and the yard is yours · ACT 2 · THREE KEYS', 7000);
    }
    if (!q.forge && p.forge) play('hp-coal', m.coals);
    if (p.strikes > q.strikes) { play('hp-anvil', m.ironBar, { volume: 1 }); hammer = 0.35; }
    if (q.strikes > 0 && p.strikes === 0 && !p.forged) play('hp-clunk', m.ironBar, { volume: 0.4 });
    if (!q.forged && p.forged) {
      play('hp-quench', m.ironBar, { volume: 1, delay: 0.3 });
      ctx.toast('Three good blows. The iron rings true, and Silas\'s key cools black on the anvil', 6000);
    }
    if (!q.scale && p.scale) {
      play('hp-counter', m.strongboxLid, { volume: 1 });
      ctx.toast('The beam steadies, dead level. With a clunk the counterweight drops and the strongbox lid springs up: a brass key', 6500);
    } else if (JSON.stringify(itemsAt(q, 'pan-left').concat(itemsAt(q, 'pan-right'))) !== JSON.stringify(itemsAt(p, 'pan-left').concat(itemsAt(p, 'pan-right')))) {
      play('hp-clink', m.beam, { volume: 0.7 });
    }
    if (!q.hoist && p.hoist) play('hp-rope', m.hoist, { volume: 1 });
    if (q.hoist && !p.hoist) play('hp-rope', m.hoist, { volume: 0.6, rate: 1.4 });
    if (!q.trunk && p.trunk) {
      play('hp-creak', m.trunk, { volume: 1, rate: 1.2 });
      ctx.toast('The rings line up: S A B L E. The trunk lid creaks open on a small silver key, tied with a faded ribbon', 6500);
    }
    for (const metal of ['iron', 'brass', 'silver']) {
      if (!q.locks[metal] && p.locks[metal]) {
        play('hp-padlock', m.locks[metal]);
        if (!p.tower) ctx.toast(`The ${metal} padlock turns and falls open. ${3 - Object.values(p.locks).filter(Boolean).length} to go`, 4000);
      }
    }
    if (!q.tower && p.tower) {
      play('hp-tower', m.towerDoor.pivot, { volume: 1, delay: 0.4 });
      ctx.toast('The third padlock falls and the tower door groans open. Across the yard, the telegraph starts clicking again · ACT 3 · THE BEACON', 8000);
    }
    if (!q.oil && p.oil) play('hp-oil', m.lampOil, { volume: 1 });
    if (!q.lit && p.lit) {
      play('hp-match', m.lampFlame, { volume: 1 });
      ctx.toast('The match flares, the wick catches, and the beacon roars into light. The shutter is ready: send the coach a signal', 7000);
    }
  }
  const cap = (s) => s[0].toUpperCase() + s.slice(1);

  // Ongoing sounds: the wind, always; the forge while the bellows work; the telegraph in Act 3
  function syncLoops(p) {
    if (!sounds.wind) sounds.wind = audio.emitter('hp-wind', { volume: 0.45, bus: 'music' });
    const roaring = p.forge && Boolean(p.holds.bellows);
    if (roaring && !sounds.fire) sounds.fire = audio.emitter('hp-fire', { volume: 0.7, position: at(m.coals) });
    if (!roaring && sounds.fire) { sounds.fire.stop(); sounds.fire = null; }
    const talking = p.tower && !p.won;
    if (talking && !sounds.telegraph) sounds.telegraph = audio.emitter('hp-telegraph', { volume: 0.55, position: at(m.sounder) });
    if (!talking && sounds.telegraph) { sounds.telegraph.stop(); sounds.telegraph = null; }
    if (p.lit && !sounds.flame) sounds.flame = audio.emitter('hp-flame', { volume: 0.5, position: at(m.lampFlame) });
  }
  function stopLoops() { for (const k of Object.keys(sounds)) { sounds[k]?.stop(); sounds[k] = null; } }

  // Where an item is drawn: its place, someone's hands, or nowhere
  function placeItem(id, mesh, p) {
    const where = p.items[id];
    mesh.visible = false;
    mesh.userData.reachable = false;
    mesh.userData.via = null;
    mesh.userData.holder = null;
    if (!where) return;
    if (where.startsWith('p:')) { mesh.userData.holder = where.slice(2); mesh.visible = mesh.userData.holder !== me(); return; }
    const spots = anchors[where];
    if (!spots) return;
    const here = Object.keys(p.items).filter((k) => p.items[k] === where);
    const spot = spots[Math.min(here.indexOf(id), spots.length - 1)];
    mesh.position.set(...spot.pos);
    mesh.rotation.set(...spot.rot);
    mesh.userData.panY = where in PAN_SPOTS ? spot.pos[1] : null;
    mesh.userData.pan = where in PAN_SPOTS ? where : null;
    mesh.visible = true;
    mesh.userData.reachable = TAKE_FROM.has(where);
    // An item in or on a place acts as that place does (the pans, the anvil, the trunk...)
    if (TAKE_FROM.has(where) && !['shelf', 'drawer', 'doorstop'].includes(where)) mesh.userData.via = { id: where };
  }

  // ---------- The hoist and the coach ----------
  function setHoist(y) {
    m.hoist.position.y = y;
    m.setHoistRopes(y);
  }
  const onPlatform = () => {
    const c = camera.position;
    const feet = c.y - (ctx.isCrouching?.() ? 1.0 : 1.6);
    return c.x > HOIST.x0 - 0.05 && c.x < HOIST.x1 + 0.05 && c.z > HOIST.z0 - 0.05 && c.z < HOIST.z1 + 0.05 && Math.abs(feet - hoistY) < 0.45;
  };
  function placeCoach([u, v]) {
    m.coachLamps.position.x = VISTA.x + (u - 0.5) * VISTA.w;
    m.coachLamps.position.y = VISTA.y + (0.5 - v) * VISTA.h;
  }
  function aimCoach(p, snap) {
    const where = p.won ? COACH_PATH.high : p.tower ? COACH_PATH.fork : null;
    if (!where) return; // still climbing: update() moves it with the clock
    const now = coachNow();
    coach = { from: now, to: where, k: snap ? 1 : 0, dur: p.won ? 9 : 4 };
  }
  function coachNow() {
    const k = Math.min(1, coach.k);
    return [coach.from[0] + (coach.to[0] - coach.from[0]) * k, coach.from[1] + (coach.to[1] - coach.from[1]) * k];
  }
  // A wrong signal: the lamps creep off down the low road, stop, and creep back
  function coachWrong() {
    const fork = COACH_PATH.fork, low = COACH_PATH.low;
    const mid = [fork[0] + (low[0] - fork[0]) * 0.35, fork[1] + (low[1] - fork[1]) * 0.35];
    coach = { from: fork, to: mid, k: 0, dur: 2.5, back: true };
  }

  // ---------- The shutter flashing a pattern (everyone sees it) ----------
  function flash(pattern) {
    flashQueue = [];
    let tt = 0.3;
    for (const c of pattern) {
      const len = c === 'L' ? 1.0 : 0.3;
      flashQueue.push({ from: tt, to: tt + len });
      tt += len + 0.4;
    }
    flashT = 0;
    play('hp-shutter', m.shutter, { volume: 0.8 });
    return tt;
  }

  // ---------- Every frame ----------
  const clock = new THREE.Clock();
  const damp = (cur, target, rate, dt) => cur + (target - cur) * Math.min(1, dt * rate);
  function update(dt, s) {
    const t = clock.getElapsedTime();
    const p = s?.puzzle;
    const now = ctx.hostNow();
    // Things other players carry float beside them
    for (const mesh of Object.values(itemMeshes)) {
      const holder = mesh.userData.holder;
      if (!holder || holder === me()) continue;
      const other = ctx.others.get(holder);
      if (!other) { mesh.visible = false; continue; }
      mesh.visible = true;
      const yaw = other.mesh.rotation.y;
      mesh.position.copy(other.mesh.position).add(new THREE.Vector3(Math.cos(yaw) * 0.42 - Math.sin(yaw) * 0.15, 0.9, -Math.sin(yaw) * 0.42 - Math.cos(yaw) * 0.15));
      mesh.rotation.set(0, yaw + t * 0.8, 0);
    }
    // Oil lamps flicker; windows glow
    for (const [i, l] of m.lanterns.entries()) {
      const f = 0.86 + Math.sin(t * 7.3 + i * 2) * 0.06 + Math.sin(t * 13.1 + i) * 0.05 + (Math.random() - 0.5) * 0.04;
      l.light.intensity = l.base * f;
      l.flame.scale.set(1, 1.6 * f, 1);
    }
    // Snow drifts down through the yard (moved on the GPU: see world.js)
    m.snowTime.value = t;
    if (!p) return;
    // Doors swing
    for (const [room, d] of Object.entries(m.doors)) d.pivot.rotation.y = damp(d.pivot.rotation.y, doorOpen(p, room) ? d.swing * 1.7 : 0, p.gaveWay ? 6 : 2, dt);
    m.towerDoor.pivot.rotation.y = damp(m.towerDoor.pivot.rotation.y, p.tower ? 1.7 : 0, 1.2, dt);
    // an open door is solid once it has stopped (and nobody here is standing in it)
    const stopped = [...Object.entries(m.doors).map(([room, d]) => [d, doorOpen(p, room)]), [m.towerDoor, p.tower]]
      .filter(([d, open]) => open && Math.abs(d.pivot.rotation.y) > 1.68).map(([d]) => d.leaf);
    softSolids(stopped, () => ctx.emit?.('colliders-changed'));
    // The forge: bellows pumping, fire, the iron glowing when it's hot
    const pumping = p.forge && p.holds.bellows;
    const squeeze = pumping ? (Math.sin(t * 4) * 0.5 + 0.5) : 0;
    m.bellowsTop.position.y = 0.18 - squeeze * 0.12;
    m.bellowsLeather.scale.y = 1 - squeeze * 0.5;
    m.bellowsLeather.position.y = 0.05 - squeeze * 0.06;
    if (pumping && (bellowsPuff += dt) > 1.55) { bellowsPuff = 0; play('hp-bellows', m.bellows, { volume: 0.5 }); }
    const hot = ironHot(p, now);
    const heat = p.forge ? (pumping ? 1 : 0.25) : 0;
    m.fire.visible = heat > 0;
    m.fire.scale.setScalar(0.6 + heat * 0.6 + Math.sin(t * 17) * 0.06 * heat);
    m.forgeLight.intensity = damp(m.forgeLight.intensity, heat * (40 + Math.sin(t * 11) * 8), 4, dt);
    for (const c of m.coals.children) c.material.emissiveIntensity = heat * 1.4;
    m.ironBar.visible = !p.forged;
    m.ironBar.material.emissiveIntensity = damp(m.ironBar.material.emissiveIntensity, hot ? 2.2 : 0, 2.5, dt);
    // the tongs hold the bar over the anvil while someone grips them
    const gripping = Boolean(p.holds.tongs);
    m.tongs.position.lerp(new THREE.Vector3(...(gripping ? [-8.8, 1.0, -1.6] : [-9.7, 1.0, -1.15])), Math.min(1, dt * 6));
    m.tongs.rotation.z = damp(m.tongs.rotation.z, gripping ? 1.2 : 0, 6, dt);
    if (hammer > 0) hammer -= dt;
    m.hammer.rotation.x = hammer > 0 ? -Math.sin((hammer / 0.35) * Math.PI) * 1.2 : 0;
    // The scale tips toward the heavier pan
    {
      const tilt = scaleTilt(p);
      m.beam.rotation.z = damp(m.beam.rotation.z, -tilt * 0.12, 3, dt);
      const s2 = Math.sin(m.beam.rotation.z);
      const off = { 'pan-left': -0.55 * s2, 'pan-right': 0.55 * s2 };
      for (const [id, pan] of Object.entries(m.pans)) pan.position.y = PAN_SPOTS[id][1] + off[id];
      for (const mesh of Object.values(itemMeshes)) if (mesh.userData.pan && mesh.visible && !mesh.userData.holder) mesh.position.y = mesh.userData.panY + off[mesh.userData.pan];
    }
    m.strongboxLid.rotation.x = damp(m.strongboxLid.rotation.x, p.scale ? -1.8 : 0, 3, dt);
    m.trunk.userData.lid.rotation.x = damp(m.trunk.userData.lid.rotation.x, p.trunk ? -1.9 : 0, 2.5, dt);
    // The hoist: up while two people haul, down when they let go; it lifts whoever rides it
    {
      const target = p.hoist ? HOIST.high : HOIST.low;
      if (Math.abs(hoistY - target) > 0.001) {
        const wasLow = hoistY < HOIST.high - 0.01;
        if (target > hoistY && onPlatform()) riding = true;
        hoistY = target > hoistY ? Math.min(target, hoistY + dt * 1.4) : Math.max(target, hoistY - dt * 3.5);
        setHoist(hoistY);
        if (riding) {
          const c = camera.position;
          ctx.teleport([c.x, hoistY + 0.01, c.z]);
        }
        if (Math.abs(hoistY - target) <= 0.001) { riding = false; ctx.emit?.('colliders-changed'); }
        void wasLow;
      }
      for (const r of m.ropes) {
        const held = Boolean(p.holds[r.id]);
        r.knot.position.y = damp(r.knot.position.y, held ? 1.15 : 0.9, 5, dt);
      }
      // the holders ask the host once both have hauled long enough
      const [a, b] = [p.holds['rope-a'], p.holds['rope-b']];
      if (holding?.startsWith('rope') && !p.hoist && a && b && a.id !== b.id && now - Math.max(a.since, b.since) >= HOIST_SECONDS * 1000 && t - hoistAsked > 0.6) {
        hoistAsked = t;
        ctx.request('hoist-check');
      }
    }
    // Let go of a hold when you walk away from it
    if (holding && at(holdMesh[holding]).distanceTo(camera.position) > HAND + 0.6) release();
    // The beacon: oil, flame, the shutter's flashes
    const flashing = flashQueue.length > 0;
    let open = 0;
    if (flashing) {
      flashT += dt;
      open = flashQueue.some((f) => flashT >= f.from && flashT < f.to) ? 1 : 0;
      if (flashT > flashQueue[flashQueue.length - 1].to + 0.6) flashQueue = [];
    }
    for (const s3 of m.slats) s3.rotation.x = damp(s3.rotation.x, open ? Math.PI / 2 : 0, 24, dt);
    m.lampFlame.visible = p.lit;
    if (p.lit) m.lampFlame.scale.set(1 + Math.sin(t * 9) * 0.05, 1.8 + Math.sin(t * 13) * 0.12, 1);
    m.lampGlass.material.emissiveIntensity = damp(m.lampGlass.material.emissiveIntensity, p.lit ? 0.9 + open * 1.5 : 0, 6, dt);
    m.lampLight.intensity = damp(m.lampLight.intensity, p.lit ? 45 + open * 140 : 0, 8, dt);
    // The telegraph's sounder chatters in Act 3
    m.sounder.position.y = p.tower && !p.won ? 0.16 + (Math.sin(t * 31) > 0.3 ? 0.008 : 0) : 0.16;
    // The coach's lamps crawl up the pass
    if (!p.tower) {
      const k = Math.min(1, elapsed() / (COACH_MINUTES * 60000));
      const a = COACH_PATH.start, b = COACH_PATH.fork;
      placeCoach([a[0] + (b[0] - a[0]) * k * 0.9, a[1] + (b[1] - a[1]) * k * 0.9]);
    } else {
      if (coach.k < 1) {
        coach.k = Math.min(1, coach.k + dt / coach.dur);
        if (coach.k >= 1 && coach.back) coach = { from: coach.to, to: COACH_PATH.fork, k: 0, dur: 3 };
      }
      placeCoach(coachNow());
    }
    m.coachLamps.visible = Math.sin(t * 0.9) > -0.95; // a tree passing in front now and then
    // Slower: the station clock
    if (Math.floor(t * 2) !== Math.floor((t - dt) * 2)) {
      const text = s.startedAt ? clockText(elapsed()) : '11:00 PM';
      if (m.clock.userData.text !== text) { m.clock.userData.text = text; tex(m.clock).redraw(text); }
    }
    if (ended) ended += dt;
  }

  // ---------- What the crosshair says ----------
  function prompt(obj) {
    const p = P();
    if (!p) return '';
    const u = obj.userData.via ?? obj.userData;
    const held = carrying();
    const holdText = (target, verb) => {
      const h = p.holds[target];
      if (h?.id === me()) return `Holding ${HOLDS[target]}… (keep E held)`;
      if (h) return `${cap(HOLDS[target])} · someone's on it`;
      return `Hold E · ${verb}`;
    };
    switch (u.id) {
      case 'door': {
        if (doorOpen(p, u.door)) return '';
        return `E · ${LOCKS[u.door].title}`;
      }
      case 'tower-door': return p.tower ? '' : `The tower door · ${Object.values(p.locks).filter(Boolean).length} of 3 padlocks open`;
      case 'lock-iron': case 'lock-brass': case 'lock-silver': {
        const metal = u.id.slice(5);
        if (p.locks[metal]) return `The ${metal} padlock · open`;
        if (held && held.endsWith('-key')) return `E · Try the ${itemName(held)} in the ${metal} padlock`;
        return `The ${metal} padlock`;
      }
      case 'code-card': return 'E · Agnes\'s station code';
      case 'timetable': return 'E · The coach timetable';
      case 'trail-map': return 'E · The trail map of Widow\'s Pass';
      case 'chalkboard': return 'E · Silas\'s chalkboard';
      case 'shoe-board': return 'E · The shoeing board';
      case 'studbook': return 'E · The stud book';
      case 'ledger': return 'E · Josiah\'s assay ledger';
      case 'agnes-note': return 'E · A note in Agnes\'s hand';
      case 'forge-note': return 'E · A note chalked on the hearth';
      case 'tower-note': case 'tower-sign': return 'E · A notice on the tower door';
      case 'telegraph': return p.tower && !p.won ? 'E · The telegraph · a new tape is coming in' : 'E · The telegraph and its tape';
      case 'clock': return `The station clock · ${state.startedAt ? clockText(elapsed()) : '11:00 PM'}`;
      case 'almanac': return 'E · Agnes\'s almanac (hints)';
      case 'vista': return 'E · Look down the pass';
      case 'drawer': return held === 'matches' ? 'E · Put the matches back' : 'The counter drawer';
      case 'coal-bin': return held === 'coal' ? 'E · Tip the coal back' : held ? 'The coal bin' : 'E · Fill a scuttle with coal';
      case 'forge':
        if (p.forged) return 'The forge · burnt down to ash';
        if (held === 'coal') return p.forge ? 'The forge is already full' : 'E · Tip the coal into the forge';
        return p.forge ? (p.holds.bellows ? 'The forge · roaring' : 'The forge · banked coal, barely glowing') : 'The forge · stone cold';
      case 'bellows': return p.forged ? 'The bellows' : holdText('bellows', 'work the bellows');
      case 'tongs': return p.forged ? 'The tongs' : holdText('tongs', 'grip the iron with the tongs');
      case 'anvil': {
        if (itemAt(p, 'anvil') && !held) return `E · Take the ${itemName(itemAt(p, 'anvil'))}`;
        if (p.forged) return 'The anvil';
        if (!p.forge) return 'The anvil · the forge is cold';
        return `E · Strike the anvil (${p.strikes}/${COAL_STRIKES})`;
      }
      case 'rope-a': case 'rope-b': return holdText(u.id, 'haul on the rope');
      case 'hoist': return p.hoist ? 'The hoist · up at the hayloft' : 'The hoist platform · stand on it while two others haul';
      case 'pan-left': case 'pan-right': {
        const side = u.id === 'pan-left' ? 'left' : 'right';
        const w = panWeight(p, u.id);
        if (p.scale) return `The ${side} pan · ${w} oz`;
        if (held && (held in WEIGHTS || held === 'nugget')) return `E · Put the ${itemName(held)} on the ${side} pan`;
        const top = itemsAt(p, u.id).at(-1);
        if (top && !held) return `E · Take the ${itemName(top)} off the ${side} pan`;
        return `The ${side} pan${w ? ` · ${itemsAt(p, u.id).map(itemName).join(', ')}` : ' · empty'}`;
      }
      case 'strongbox': {
        if (!p.scale) return 'The strongbox · "Weigh it true."';
        const k = itemAt(p, 'strongbox');
        return k && !held ? `E · Take the ${itemName(k)}` : 'The strongbox · open';
      }
      case 'trunk': {
        if (!p.trunk) return 'E · Agnes\'s trunk';
        const k = itemAt(p, 'trunk');
        return k && !held ? `E · Take the ${itemName(k)}` : 'Agnes\'s trunk · open';
      }
      case 'drum':
        if (held === 'oil-can') return p.canFull ? 'The oil can is full' : 'E · Fill the oil can';
        return 'The oil drum';
      case 'lamp':
        if (!p.tower) return '';
        if (held === 'oil-can' && !p.oil) return p.canFull ? 'E · Pour the oil into the lamp' : 'The oil can is empty';
        if (held === 'matches' && p.oil && !p.lit) return 'E · Strike a match';
        if (p.lit) return p.won ? 'The beacon' : 'E · Work the shutter';
        return p.oil ? 'The beacon · full of oil, unlit' : 'The beacon · its well dry';
      case 'tin': case 'bucket': case 'hay': case 'case': {
        const thing = itemAt(p, u.id);
        const name = { tin: 'The sugar tin', bucket: 'The quench bucket', hay: 'The hay crib', case: 'The glass case' }[u.id];
        if (thing && !held) return `E · Take the ${itemName(thing)} from ${name.toLowerCase()}`;
        if (held && ITEMS[held].home === u.id) return `E · Put the ${itemName(held)} back`;
        return name;
      }
      case 'item': {
        if (!u.reachable) return '';
        return held ? `Hands full (${itemName(held)})` : `E · Take the ${itemName(u.item)}`;
      }
    }
    return '';
  }

  // ---------- Using things ----------
  async function act(action, payload) {
    const res = await ctx.request(action, payload);
    react(action, payload ?? {}, res, true);
    return res;
  }
  function react(action, payload, res, mine) {
    if (!res) return;
    if (!res.ok) {
      if (action === 'signal' && res.reason === 'wrong-signal') {
        const len = flash(res.pattern ?? payload.pattern ?? '');
        setTimeout(() => {
          coachWrong();
          if (mine) ctx.toast('Far below, the coach\'s lamps swing off toward the low road… then stop, and creep back to the Fork. Wrong signal: they\'re waiting for another.', 7000);
        }, len * 1000);
        if (mine) play('hp-wrong', null, { volume: 0.5, delay: len });
        return;
      }
      if (!mine) return;
      if (res.reason === 'keep-holding' || (action === 'hoist-check')) return;
      ctx.toast(REASONS[res.reason] ?? "That didn't work.");
      if (['wrong-code', 'wrong-lock'].includes(res.reason)) play('hp-wrong', null, { volume: 0.6 });
      if (res.reason === 'iron-cold') play('hp-clunk', m.ironBar, { volume: 0.8 });
      return;
    }
    switch (action) {
      case 'hint': {
        const h = hintPuzzle(res.puzzle);
        if (!mine && h) ctx.toast(`Agnes's almanac · ${h.name}: ${h.hints[res.level - 1]}`, 9000);
        play('hp-page', null, { volume: 0.5 });
        break;
      }
      case 'take': case 'put-back': if (mine) play('hp-thud', null, { volume: 0.5, rate: 1.3 }); break;
      case 'put': if (mine && payload.place?.startsWith('pan')) play('hp-clink', m.beam, { volume: 0.7 }); break;
      case 'fill': if (mine) { play('hp-oil', null, { volume: 0.8 }); ctx.toast('You fill the oil can at the drum\'s tap', 3000); } break;
      case 'strike': if (mine && !res.forged) ctx.toast(`Clang! ${res.strikes} of ${COAL_STRIKES}. Keep it hot`, 2500); break;
      case 'signal': flash(payload.pattern); break;
    }
  }

  function interact(obj) {
    const p = P();
    if (!p) return;
    const u = obj.userData.via ?? obj.userData;
    const held = carrying();
    const takeFrom = (place) => { const it = itemAt(p, place); if (it && !held) return act('take', { item: it }); return null; };
    switch (u.id) {
      case 'door': return doorOpen(p, u.door) ? undefined : openLock(u.door);
      case 'tower-door': return p.tower ? undefined : ctx.toast('Three padlocks hang on the hasp: iron, brass and silver. "THE LIGHT GOES ON WHEN THE THREE OF YOU ARE IN ONE ROOM."', 6000);
      case 'lock-iron': case 'lock-brass': case 'lock-silver': {
        const metal = u.id.slice(5);
        if (p.locks[metal]) return;
        if (held && held.endsWith('-key')) return act('put', { place: u.id });
        return ctx.toast(`An old ${metal} padlock. It wants a key of its own metal.`);
      }
      case 'code-card': return openPicture('Agnes\'s station code', 900, 1350, drawCodeCard, 'Every letter as up to four long and short marks. Read a tape letter by letter: the gaps separate the letters.');
      case 'timetable': return openPicture('The coach timetable', 1000, 780, drawTimetable);
      case 'trail-map': return openPicture('The trail map', 1400, 760, drawTrailMap, STORY.map);
      case 'chalkboard': return openPicture('Silas\'s chalkboard', 1100, 790, drawChalkboard);
      case 'shoe-board': return openPicture('The shoeing board', 1300, 600, drawShoeBoard, 'A horseshoe for every horse Silas shod, nails still in, each over its nameplate.');
      case 'studbook': return openPicture('The stud book', 1200, 840, drawStudBook);
      case 'ledger': return openPicture('Josiah\'s assay ledger', 900, 650, drawLedger);
      case 'agnes-note': return openPicture('A note in Agnes\'s hand', 600, 800, drawAgnesNote);
      case 'forge-note': return openPicture('Chalked on the hearth', 700, 500, (g, w, h) => drawNote(g, w, h, { lines: [STORY.forgeNote], seed: 21, size: 44, nails: false }));
      case 'tower-note': case 'tower-sign': return openPicture('A notice on the tower door', 900, 360, (g, w, h) => drawNote(g, w, h, { lines: [STORY.towerSign], seed: 24, size: 40 }));
      case 'telegraph': return openTelegraph();
      case 'clock': return ctx.toast(`The station clock says ${state.startedAt ? clockText(elapsed()) : '11:00 PM'}. The doctor's coach left the valley at ten.`);
      case 'almanac': return openHints();
      case 'vista': return ctx.toast(p.won ? 'Far below, two little lamps climb the high road toward you.' : p.tower ? 'Down in the dark, two coach lamps have stopped at the Fork, waiting.' : 'Down the pass, two coach lamps crawl up through the snow toward the Fork.', 5000);
      case 'drawer': return held === 'matches' ? act('put-back') : ctx.toast('The counter drawer. Agnes kept her matches on top, where she could find them in the dark.');
      case 'coal-bin':
        if (held === 'coal') return act('put-back');
        if (held) return ctx.toast(REASONS['hands-full']);
        return act('take', { item: 'coal' });
      case 'forge':
        if (held === 'coal') return act('put', { place: 'forge' });
        if (p.forged) return ctx.toast('The forge has burnt down to ash. Silas\'s key is made.');
        return ctx.toast(p.forge ? 'The coal is in. It needs wind from the bellows to get hot.' : 'A cold forge. The coal bin is out in the yard.');
      case 'bellows': case 'tongs': case 'rope-a': case 'rope-b':
        if (p.forged && (u.id === 'bellows' || u.id === 'tongs')) return ctx.toast('The forge is done with.');
        if (held) return ctx.toast('You need both hands for that. Q puts back what you carry.');
        return hold(u.id);
      case 'anvil':
        if (itemAt(p, 'anvil')) return takeFrom('anvil') ?? ctx.toast(REASONS['hands-full']);
        if (p.forged) return;
        if (held) return ctx.toast('You need a free hand for the hammer. Q puts back what you carry.');
        return act('strike');
      case 'hoist': return ctx.toast(p.hoist ? 'The platform is up at the hayloft. It comes down when the ropes are let go.' : 'A platform on two ropes over a pulley. One rides, two haul.');
      case 'pan-left': case 'pan-right':
        if (p.scale) return ctx.toast(REASONS['scale-done']);
        if (held) return act('put', { place: u.id });
        return itemsAt(p, u.id).length ? act('take', { item: itemsAt(p, u.id).at(-1) }) : ctx.toast(`An empty brass pan. The ledger says the nugget weighs ${NUGGET_OZ} oz.`);
      case 'strongbox':
        if (!p.scale) return ctx.toast('A riveted iron strongbox, chained to the scale\'s counterweight. A plate on the lid: "Weigh it true."');
        return takeFrom('strongbox') ?? (held ? ctx.toast(REASONS['hands-full']) : undefined);
      case 'trunk':
        if (!p.trunk) return openTrunk();
        return takeFrom('trunk') ?? (held ? ctx.toast(REASONS['hands-full']) : undefined);
      case 'drum':
        if (held === 'oil-can') return act('fill');
        return ctx.toast('A drum of lamp oil with a brass spigot. You\'d need something to carry it in.');
      case 'lamp':
        if (!p.tower) return;
        if ((held === 'oil-can' && !p.oil) || (held === 'matches' && !p.lit)) return act('put', { place: 'lamp' });
        if (p.lit && !p.won) return openSignal();
        if (!p.lit) return ctx.toast(p.oil ? 'Full of oil. It wants a flame.' : 'The great lamp, its oil well dry.');
        return;
      case 'tin': case 'bucket': case 'hay': case 'case':
        if (held && ITEMS[held].home === u.id) return act('put-back');
        return takeFrom(u.id) ?? ctx.toast(held ? REASONS['hands-full'] : { tin: 'A sugar tin, nearly empty.', bucket: 'A quench bucket, a skin of ice on the water.', hay: 'Old hay, a few stalks.', case: 'An empty glass case.' }[u.id]);
      case 'item':
        if (!u.reachable) return;
        return act('take', { item: u.item });
    }
  }

  // Holds: E down starts, E up (or walking off) lets go
  function hold(target) {
    return ctx.request('hold-start', { target }).then((res) => {
      if (res.ok) {
        holding = target;
        if (target === 'bellows') { bellowsPuff = 1; }
        if (target.startsWith('rope')) play('hp-creak', holdMesh[target], { volume: 0.4, rate: 1.5 });
      } else ctx.toast(REASONS[res.reason] ?? 'Not yet.');
    });
  }
  function release() {
    if (!holding) return;
    const target = holding;
    holding = null;
    ctx.request('hold-end', { target });
  }

  // ---------- Panels ----------
  const h = (tag, props = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === 'on') for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, fn);
      else if (k === 'class') el.className = v;
      else if (k === 'style') el.style.cssText = v;
      else if (k in el) el[k] = v;
      else el.setAttribute(k, v);
    }
    for (const kid of kids.flat()) if (kid != null) el.append(kid);
    return el;
  };
  const open = (title, build, { onKey, wide = false, onClose } = {}) => {
    panelRefresh = null;
    ctx.openPanel({ title, build, onKey, wide, onClose: () => { panelRefresh = null; onClose?.(); } });
  };
  // A drawing on a canvas, shown full width
  const canvas = (w, hh, draw, style = '') => {
    const c = h('canvas', { width: w, height: hh, style: `width:auto;max-width:100%;max-height:56vh;margin:0 auto;display:block;box-shadow:0 3px 12px rgba(20,12,6,0.35);${style}` });
    const g = c.getContext('2d');
    c.redraw = (...args) => draw(g, w, hh, ...args);
    c.redraw();
    document.fonts?.ready.then(() => c.redraw());
    return c;
  };
  function openPicture(title, w, hh, draw, note) {
    play('hp-page', null, { volume: 0.4 });
    open(title, (b) => {
      b.append(canvas(w, hh, draw));
      if (note) b.append(h('p', { class: 'note', textContent: note }));
    }, { wide: w / hh > 1.1 || w >= 1000 });
  }

  // Rings of numbers or letters: arrows to turn them, or type
  function openRings({ title, intro, tag, slots, letters, button, submit, done }) {
    const ALPHA = letters ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' : '0123456789';
    let typed = 0, draw = () => {};
    const code = ctx.draft(`rings:${title}`, Array(slots).fill(0), () => draw());
    const go = () => submit(code.v.map((i) => ALPHA[i]).join('')).then((r) => { if (r.ok) ctx.closePanel(); else { typed = 0; if (input) input.select(); } });
    let input = null;
    play('hp-chain', null, { volume: 0.35, rate: 1.3 });
    open(title, (b) => {
      b.append(h('div', { class: 'paper', textContent: `${intro}\nA tag tied to it says: "${tag}"` }));
      const row = h('div', { style: 'display:flex;justify-content:center;gap:12px;margin:10px 0;flex-wrap:wrap' });
      const turn = (i, by) => { code.set({ [i]: (code.v[i] + by + ALPHA.length) % ALPHA.length }); play('hp-notch', null, { volume: 0.5 }); };
      draw = () => {
        row.replaceChildren(...code.v.map((d, i) => h('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:4px' },
          h('button', { type: 'button', style: 'min-width:52px;margin:0', textContent: '▲', 'aria-label': `ring ${i + 1} up`, on: { click: () => turn(i, 1) } }),
          h('div', { class: 'dial', textContent: ALPHA[d], style: 'font-size:38px;min-width:52px;text-align:center' }),
          h('button', { type: 'button', style: 'min-width:52px;margin:0', textContent: '▼', 'aria-label': `ring ${i + 1} down`, on: { click: () => turn(i, -1) } }))));
        // (while you're typing it keeps what you typed, unless somebody else turned one of those rings)
        const word = code.v.map((i) => ALPHA[i]).join('');
        if (input && (document.activeElement !== input || !word.startsWith(input.value.toUpperCase()))) input.value = word;
      };
      draw();
      b.append(row);
      if (letters) {
        // letter keys go to a text box (E would close the panel otherwise)
        input = h('input', { type: 'text', maxLength: slots, placeholder: 'or type it here', autocomplete: 'off', spellcheck: false, style: 'text-align:center;letter-spacing:8px;font-size:24px;text-transform:uppercase;max-width:260px;display:block;margin:6px auto' });
        input.addEventListener('input', () => {
          const v = input.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, slots);
          code.set(Object.fromEntries([...v].map((c, i) => [i, ALPHA.indexOf(c)])));
          play('hp-notch', null, { volume: 0.3 });
        });
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
        b.append(input);
      }
      b.append(h('button', { type: 'button', class: 'primary', textContent: button, on: { click: go } }),
        h('p', { class: 'note', textContent: letters ? 'Click the arrows, or type the letters in the box.' : `Click the arrows, or type the ${slots} numbers.` }));
      panelRefresh = () => { if (done()) ctx.closePanel(); };
    }, {
      onKey: letters ? undefined : (e) => {
        if (/^[0-9]$/.test(e.key)) { code.set({ [typed % slots]: Number(e.key) }); typed++; play('hp-notch', null, { volume: 0.4 }); }
        else if (e.key === 'Backspace') { typed = Math.max(0, typed - 1); }
        else if (e.key === 'Enter') go();
      },
    });
  }
  function openLock(room) {
    const L = LOCKS[room];
    openRings({ ...L, submit: (code) => act('door', { door: room, code }), done: () => doorOpen(P(), room) });
  }
  function openTrunk() {
    openRings({ title: 'Agnes\'s trunk', intro: 'A battered traveling trunk with iron straps and a ring lock of five letters.', tag: STORY.trunkTag, slots: 5, letters: true, button: 'Lift the lid', submit: (word) => act('trunk', { word }), done: () => P().trunk });
  }

  function openTelegraph() {
    play('hp-tick', m.sounder, { volume: 0.6 });
    open('The telegraph', (b) => {
      const draw = () => {
        const p = P();
        b.replaceChildren(h('div', { class: 'paper', textContent: STORY.telegraph }));
        b.append(h('p', { textContent: 'The last tape, from Josiah:' }), canvas(1400, 120, (g, w, hh) => drawTape(g, w, hh, TAPE_1), 'max-height:none'));
        if (p.tower) {
          b.append(h('p', { textContent: 'A new tape, just in from the valley station:' }), canvas(1400, 120, (g, w, hh) => drawTape(g, w, hh, TAPE_2), 'max-height:none'));
        }
        b.append(h('p', { class: 'note', textContent: 'Gaps between marks separate letters; the wider gaps with a faint line separate words. Agnes\'s station code hangs in the Trading Post.' }));
      };
      draw();
      panelRefresh = draw;
    }, { wide: true });
  }

  // The beacon's shutter: two or three flashes, each short or long
  function openSignal() {
    let draw = () => {};
    const slots = ctx.draft('shutter', ['', '', ''], () => draw());
    play('hp-shutter', m.shutter, { volume: 0.5 });
    open('The beacon\'s shutter', (b) => {
      b.append(h('div', { class: 'paper', textContent: 'The great lamp roars behind its iron shutter. Pull the lever and the slats open for a flash: a short one, or a long one. Down the pass, two coach lamps wait at the Fork.' }));
      const row = h('div', { style: 'display:flex;justify-content:center;gap:12px;margin:12px 0;flex-wrap:wrap' });
      const preview = canvas(420, 60, (g, w, hh) => { g.fillStyle = '#1b140e'; g.fillRect(0, 0, w, hh); flashes(g, slots.v.join(''), 20, hh / 2, 9, '#ffcf7a'); }, 'max-height:none;max-width:420px;box-shadow:none');
      draw = () => {
        row.replaceChildren(...slots.v.map((s, i) => h('button', {
          type: 'button', class: s ? 'primary' : '', style: 'min-width:110px;margin:0',
          textContent: `Flash ${i + 1}: ${s === 'S' ? 'short' : s === 'L' ? 'long' : '—'}`,
          on: { click: () => { slots.set({ [i]: s === '' ? 'S' : s === 'S' ? 'L' : '' }); play('hp-shutter', null, { volume: 0.3 }); } },
        })));
        preview.redraw();
      };
      draw();
      b.append(row, preview, h('button', { type: 'button', class: 'primary', textContent: 'Send the signal', on: { click: () => {
        const pattern = slots.v.join('');
        act('signal', { pattern }).then((r) => { if (r.ok || r.reason === 'wrong-signal') ctx.closePanel(); });
      } } }), h('p', { class: 'note', textContent: 'Click a flash to cycle it: short, long, none. The trail map in the Trading Post has Agnes\'s signals.' }));
      panelRefresh = () => { if (P().won) ctx.closePanel(); };
    });
  }

  function openHints() {
    play('hp-page', null, { volume: 0.5 });
    open('Agnes\'s almanac', (b) => {
      const body = h('div', { class: 'list' });
      const said = ctx.draft('hints', { text: 'A fat old almanac, its margins full of Agnes\'s pencil. Pick what you\'re stuck on: a nudge, then a clue, then the answer, for everyone.\n(Hints are free. The end card counts them.)' }, () => { out.textContent = said.v.text; });
      const out = h('div', { class: 'screen-text', textContent: said.v.text });
      const draw = () => {
        const p = P();
        const ids = [...new Set([...availableHints(p), ...Object.keys(p.hints)])];
        body.replaceChildren(...ids.map((id) => {
          const hp = hintPuzzle(id);
          const used = p.hints[id] ?? 0;
          return h('button', { type: 'button', on: { click: () => act('hint', { puzzle: id }).then((r) => { if (r.ok) said.set({ text: `${hp.name} · ${r.level}/3\n${hp.hints[r.level - 1]}` }); }) } },
            hp.name, h('small', { textContent: used ? `${used} of 3 hints seen` : 'No hints yet' }));
        }));
      };
      draw();
      b.append(out, body);
      panelRefresh = draw;
    });
  }

  // R: look at what you carry
  function read(id) {
    if (!id) return ctx.toast('Your hands are empty.');
    const item = ITEMS[id];
    play('hp-thud', null, { volume: 0.3, rate: 1.5 });
    const extra = id === 'oil-can' && P()?.canFull ? ' It sloshes: full.' : '';
    return open(item.name, (b) => b.append(h('div', { class: 'paper', textContent: item.note + extra })));
  }
  void HINT_PUZZLES; void PAL; void info;

  return {
    root,
    background: LIGHT.bg,
    fog: new THREE.Fog(...LIGHT.fog),
    bounds: [],
    interactables,
    named: { door: m.doors.post.block },
    lobbyView: { position: [-3.4, 1.9, 2.6], lookAt: [1.0, 2.9, -5.5] },
    intro: INTRO,
    help: 'WASD move · Shift sprint · Space jump · C crouch · E use (hold on some) · R look at what you carry · Q put it back · Enter chat · Esc menu',
    apply,
    prompt,
    interact,
    release,
    event(msg) { react(msg.action, msg.payload ?? {}, msg.result, false); },
    update,
    key(e) {
      if (e.code === 'KeyR') { read(carrying()); return true; }
      if (e.code === 'KeyQ') { if (carrying()) act('put-back'); return true; }
      return false;
    },
    hud(s, hostNow) {
      const p = s.puzzle;
      let status;
      if (p.won) status = 'THE COACH TURNS FOR THE HIGH ROAD';
      else if (!s.startedAt) {
        const need = Math.max(0, info.minPlayers - (s.players?.length ?? 0));
        status = need ? `WAITING FOR ${need} MORE TRAVELER${need === 1 ? '' : 'S'}` : ACT[p.act];
      } else {
        const ms = Math.max(0, hostNow - s.startedAt);
        status = `${coachText(ms)} · ${ACT[p.act]}`;
      }
      const held = carrying();
      const holdingText = held ? `Carrying <b>${escape(itemName(held))}</b> · <kbd>R</kbd> look · <kbd>Q</kbd> put back` : holding ? `Holding ${HOLDS[holding]}… (keep E held)` : '';
      return { status, holding: holdingText };
    },
    heldBy: (s, id) => (id === me() ? itemMeshes[heldBy(s.puzzle, id)] : null), // (everybody else's is drawn by placeItem)
    playerTag: (pl) => {
      const p = state?.puzzle;
      if (!p) return '';
      const held = heldBy(p, pl.id);
      const hold = Object.keys(HOLDS).find((k) => p.holds[k]?.id === pl.id);
      const where = p.act === 1 && !p.gaveWay && pl.side ? ` · ${{ post: 'Post', smithy: 'Smithy', office: 'Office' }[pl.side] ?? ''}` : '';
      return `${where}${held ? ` · ${itemName(held)}` : ''}${hold ? ` · ${hold.startsWith('rope') ? 'rope' : hold}` : ''}`;
    },
    ending(s) {
      const secs = Math.round((s.escapedAt - s.startedAt) / 1000);
      const n = s.puzzle.hintCount;
      return {
        title: 'The Coach Turns',
        lines: [
          'Short, short, long. Far below, the coach\'s lamps stop at the Fork, turn, and start up the high road.',
          { text: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, stat: true },
          n ? `${n} hint${n === 1 ? '' : 's'} from Agnes's almanac` : 'No hints: Agnes would be proud',
          'A quarter of an hour later the doctor is stamping snow off his boots in the Trading Post. On the back of Agnes\'s note, in a shaky hand: "Three of you in one room. I knew you could."',
        ],
        delay: 7000,
      };
    },
    dispose() {
      release();
      stopLoops();
      root.traverse((o) => { o.geometry?.dispose(); });
    },
  };
}

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
