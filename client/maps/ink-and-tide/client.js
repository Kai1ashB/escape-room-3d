// Ink & Tide, the players' side: draws the Tide-House from the room state, turns aiming and E
// into actions for the host (rules.js), opens the close-up panels (the crest lock, the prints and
// papers, the screen from the cushion, the inking table, the mirror, Kaede's box), works the two
// holds at the press (the paper and the baren), flares the bells across the bay, and raises the
// tide. The design is design/maps/06-ink-and-tide.md.
import * as THREE from 'three';
import { audio } from '../../audio.js';
import { buildWorld, makeItem, screenFaceY, BELL_SPOTS, WATER, DOORS, DOOR } from './world.js';
import { registerSounds } from './sounds.js';
import {
  drawView, drawChart, drawLetter, drawSketch, drawKeyBlock, drawColorBlock, drawMirrored, drawPrint, drawCrest, drawBellTower,
  drawDayPainting, drawNightPainting, drawRoomPainting, drawFinished, slice, PAL,
} from './textures.js';
import {
  ITEMS, STORY, VIEWS, CRESTS, CREST_NAMES, PANELS, FACES, FACE_NAMES, PIGMENTS, PIGMENT_IDS, BELLS, BELL_NAMES, BELL_GAP, BELL_DELAY,
  BLOCK_IDS, KEY_BLOCK_IDS, DAMP_SECONDS, RUB_SECONDS, PASSES, TIDE_MARKS, TIDE_MINUTES, tideLevel, tideText, hintPuzzle, itemName,
} from './data.js';
import { heldBy, itemAt, isDamp, availableHints, createPuzzle, info } from './rules.js';
import { INTRO } from './intro.js';

const HAND = 2.5; // how far you can reach (m)
const ACT = ['', 'LOOKING', 'THE CRAFTS', 'THE PRINT'];
const HOLDS = { paper: 'the paper on its marks', baren: 'the baren' };
const PAINTINGS = { day: drawDayPainting, night: drawNightPainting, room: drawRoomPainting };
const SLOT_ITEM = { 'rack-1': 'block-1', 'rack-2': 'block-2', 'rack-3': 'block-3', 'rack-4': 'block-4', 'rack-cloud': 'cloud', 'rack-wave': 'wave', 'rack-lamp': 'lamp' };
// Places an item sits in that act like the place itself when you aim at the item
const VIA = { press: 'press', kento: 'press', inking: 'inking', mirror: 'mirror', tub: 'tub', box: 'box' };

const REASONS = {
  'hands-full': 'Your hands are full. Q puts back what you carry.',
  'empty-hands': "You're not carrying anything.",
  'wrong-item': "That doesn't go there.",
  'cant-take': "You can't take that.",
  'already-open': "It's already open.",
  'bad-code': 'Set every wheel first.',
  'wrong-code': "The wheels won't give. That isn't it.",
  'not-the-bay': 'Kaede\'s voice, in your head: "That isn\'t the bay I drew." The bed won\'t take that block.',
  'place-full': "Something's already there.",
  'nothing-to-ink': 'Put a block (or the seal) on the inking table first.',
  'cant-ink': 'Ink goes on the blocks, not on the paper.',
  'no-ring': 'Nothing to listen for yet. Ring the hand bell on the deck.',
  'dry-sheet': 'Dry paper takes no ink. Soak the sheet in the tub on the deck first.',
  'not-printed': 'The print isn\'t finished yet: four passes first.',
  'seal-red': 'The seal\'s tag: "I sign in red, and only in red."',
  'someone-else': 'Someone else has hold of that.',
  'need-two': 'It takes two: one holds the paper on its marks, one rubs with the baren.',
  'already-printed': 'The Eighth View is printed. Only the seal is left.',
  'no-sheet': 'There\'s no sheet on the press. Lay a damp one over the block.',
  'no-block': 'There\'s no block on the press bed under the sheet.',
  dried: 'The sheet dried out before the pass took. Soak it in the tub again (the layers so far stay on it).',
  'leave-print': 'Leave the finished print where it is. It only wants the seal.',
  finished: 'The Eighth View is printed and sealed.',
  'no-hint': 'The sketchbook has nothing on that yet.',
  'bad-place': "That doesn't go there.",
};

const LIGHT = { bg: '#efe6d2', fog: ['#c9cfc9', 40, 190] };

export function createMap(ctx) {
  registerSounds(audio);
  const { root, interactables, m, anchors } = buildWorld();
  const camera = ctx.camera;
  const fog = new THREE.Fog(...LIGHT.fog);

  // ---------- Things you carry ----------
  const itemMeshes = {};
  for (const id of Object.keys(ITEMS)) {
    const mesh = makeItem(id);
    Object.assign(mesh.userData, { id: 'item', item: id });
    root.add(mesh);
    interactables.push(mesh);
    itemMeshes[id] = mesh;
  }
  // Lanterns the town sets on the water when the tide turns (hidden till then)
  const floats = new THREE.Group();
  root.add(floats);
  {
    const r = (i) => ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;
    for (let i = 0; i < 40; i++) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.5), new THREE.MeshBasicMaterial({ color: i % 5 ? '#f3c27a' : '#f08a5a' }));
      body.position.y = 0.22;
      g.add(body);
      g.position.set(-30 + r(i) * 70, WATER.high, 14 + r(i + 50) * 40);
      g.userData = { drift: [0.3 + r(i + 7) * 0.5, -(0.6 + r(i + 9) * 0.6)], phase: r(i + 3) * 6 };
      floats.add(g);
    }
    floats.visible = false;
  }

  // ---------- State ----------
  let state = null;
  let lastPuzzle = null;
  let panelRefresh = null;
  let holding = null; // the hold target I keep E down on
  let rubAsked = 0, swishT = 0, ended = 0;
  let screenAngle = []; // each prism's current turn (radians, always turning the same way)
  let screenTarget = [];
  let lastLevel = -1;
  let rangFor = new Set(); // bells already flared, as `${ring}:${i}`
  const flare = {}; // bell -> seconds of flare left
  const sounds = { water: null, koto: null };
  const P = () => state?.puzzle;
  const me = () => ctx.selfId();
  const carrying = () => (state && me() ? heldBy(P(), me()) : null);
  const at = (obj) => obj.getWorldPosition(new THREE.Vector3());
  const play = (name, where, opts = {}) => audio.play(name, { position: where ? (Array.isArray(where) ? where : at(where)) : undefined, ...opts });
  const holdMesh = { paper: m.paperMark, baren: m.barenHit };
  const elapsed = () => (state?.startedAt ? Math.max(0, ctx.hostNow() - state.startedAt) : 0);
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  const names = () => (state?.players ?? []).map((pl) => pl.name).filter(Boolean).join(' · ');

  // Before any room state (behind the lobby): the house as it starts
  {
    const start = createPuzzle();
    for (const [id, mesh] of Object.entries(itemMeshes)) placeItem(id, mesh, start);
    screenAngle = start.screen.map((f) => screenFaceY(f));
    screenTarget = [...screenAngle];
    m.prisms.forEach((pr, i) => { pr.rotation.y = screenAngle[i]; });
  }

  // ---------- Drawing the state ----------
  function apply(next) {
    state = next;
    // (a copy of the last puzzle: on the host the room's own objects are changed in place)
    const p = next.puzzle, q = lastPuzzle;
    lastPuzzle = JSON.parse(JSON.stringify(p));
    const changed = (k) => !q || JSON.stringify(q[k]) !== JSON.stringify(p[k]);
    const live = Boolean(q);

    // Doors: the blockers go when they open (the panels slide in update)
    if (changed('doors')) {
      for (const [name, d] of Object.entries(m.doors)) {
        d.block.visible = !p.doors[name];
        d.lock.visible = !p.doors[name];
        if (!live) d.group.position.x = d.x - (p.doors[name] ? DOOR.w * 0.95 : 0);
      }
      ctx.emit?.('colliders-changed');
      if (p.doors.carving) m.crestWheels.forEach((w, i) => w.userData.tex.userData.redraw(['crane', 'wave', 'boat', 'plum'][i]));
    }
    // The screen: each prism turns on to its face
    if (changed('screen')) {
      p.screen.forEach((f, i) => {
        const want = screenFaceY(f);
        if (!live) { screenAngle[i] = want; screenTarget[i] = want; return; }
        // keep turning the same way: find the next angle at or below the current target that matches
        let t = screenTarget[i];
        const norm = (a) => ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        let guard = 0;
        while (Math.abs(norm(t) - norm(want)) > 0.01 && Math.abs(norm(t) - norm(want)) < Math.PI * 2 - 0.01 && guard++ < 4) t -= (Math.PI * 2) / 3;
        screenTarget[i] = t;
      });
    }
    // Items and what's on them
    for (const [id, mesh] of Object.entries(itemMeshes)) placeItem(id, mesh, p);
    if (changed('inks')) {
      for (const id of BLOCK_IDS) itemMeshes[id].userData.tex.userData.redraw(p.inks[id]);
      itemMeshes.seal.userData.ink.visible = Boolean(p.inks.seal);
      itemMeshes.seal.userData.ink.material = itemMeshes.seal.userData.ink.material.clone();
      if (p.inks.seal) itemMeshes.seal.userData.ink.material.color.set(PIGMENTS[p.inks.seal].color);
    }
    if (changed('layers') || changed('damp') || changed('won') || changed('printed')) drawSheet(p);
    if (changed('items') || changed('inks')) {
      const onMirror = itemAt(p, 'mirror');
      m.mirror.userData.tex.userData.redraw(onMirror, onMirror ? p.inks[onMirror] : null);
    }
    // Kaede's box
    if (!live) m.boxLid.rotation.x = p.box ? -1.9 : 0;
    // A ring of the hand bell: the bay answers (update() flares each bell on time)
    if (live && p.rungAt !== q.rungAt) play('it-handbell', m.handBell, { volume: 1 });
    if (!live) for (let i = 0; i < BELLS.length; i++) rangFor.add(`${p.rings}:${i}`); // don't replay an old ring on joining
    if (q) stateSounds(q, p);
    syncLoops(p);
    if (p.won && !q?.won) ended = live ? 0.0001 : 30;
    // Let go of a hold the host has dropped (someone else took it, or it reset)
    if (holding && p.holds[holding]?.id !== me()) holding = null;
    panelRefresh?.();
  }
  function drawSheet(p) {
    const t = itemMeshes.sheet.userData.tex.userData;
    t.redraw({ layers: p.layers, damp: isDamp(p, ctx.hostNow()), seal: p.won, names: p.won ? names() : '' });
  }

  function stateSounds(q, p) {
    for (const door of ['carving', 'deck']) {
      if (!q.doors[door] && p.doors[door]) {
        play('it-unlock', m.doors[door].lock, { volume: 1 });
        play('it-slide', m.doors[door].panel, { volume: 0.9, delay: 0.3 });
        if (p.act === 1) ctx.toast(door === 'carving' ? 'The four crest wheels click home and the Carving Room\'s door slides open' : 'The brass key turns. The door to the Tide Deck slides open on the bay', 5000);
      }
    }
    if (q.act < 2 && p.act >= 2) ctx.toast('Both doors are open: the whole house is yours · ACT 2 · THE CRAFTS', 7000);
    if (!q.screenDone && p.screenDone) {
      play('it-unlock', m.jars.indigo, { volume: 0.8 });
      ctx.toast('Six panels, one painting: the Print Room, with a little brass key painted on the indigo jar…', 6500);
    }
    if (JSON.stringify(q.screen) !== JSON.stringify(p.screen)) {
      const i = p.screen.findIndex((f, k) => f !== q.screen[k]);
      if (i >= 0) play('it-turn', m.prisms[i], { volume: 0.8 });
    }
    if (!q.keyBlock && p.keyBlock) ctx.toast('The key block settles into the press bed as if it had always lived there', 5000);
    if (JSON.stringify(q.inks) !== JSON.stringify(p.inks)) play('it-brush', [2.4, 0.9, -4.9], { volume: 0.7 });
    if (!q.box && p.box) {
      play('it-box-open', m.box, { volume: 1 });
      ctx.toast('The last side slides home and the lid of Kaede\'s box springs up: a stack of washi, and the workshop\'s seal', 6500);
    }
    if (q.act < 3 && p.act >= 3) ctx.toast('The key block is on the press and the paper is out · ACT 3 · THE PRINT', 7000);
    if (p.damp && p.damp !== q.damp) play('it-splash', m.tubWater, { volume: 0.9 });
    if (p.layers.length > q.layers.length) {
      play('it-pass', m.baren, { volume: 1 });
      const [block, pig] = p.layers[p.layers.length - 1];
      if (!p.printed) ctx.toast(`Pass ${p.layers.length} of ${PASSES.length}: ${itemName(block)} in ${PIGMENTS[pig].name.toLowerCase()}. Lift the block, lay the next one under the sheet`, 5000);
    }
    if (p.spoiled > q.spoiled) {
      play('it-spoil', m.baren, { volume: 0.9 });
      ctx.toast('The colors run to mud and the sheet is spoiled. It goes back in the box: soak a fresh one', 6000);
    }
    if (!q.printed && p.printed) ctx.toast('The fourth pass lifts away clean. The Eighth View, in all its colors. Now sign it', 7000);
    if (!q.won && p.won) {
      play('it-ending', null, { volume: 0.9, bus: 'music' });
      ctx.toast('The seal goes down in vermilion. The Eighth View is printed', 6000);
    }
  }

  // Ongoing sounds: water under the floor, always; the koto in the quiet
  function syncLoops() {
    if (!sounds.water) sounds.water = audio.emitter('it-water', { volume: 0.5, bus: 'music' });
    if (!sounds.koto) sounds.koto = audio.emitter('it-koto', { volume: 0.35, bus: 'music' });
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
    if (where === 'kento' && id === 'seal') mesh.position.y += 0.002;
    mesh.visible = true;
    mesh.userData.reachable = true;
    if (VIA[where]) mesh.userData.via = { id: VIA[where] };
    else if (where.startsWith('rack-')) mesh.userData.via = { id: 'rack', slot: where };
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
    // Lanterns sway; the water's texture drifts
    for (const [i, l] of m.lanterns.entries()) {
      l.group.rotation.z = Math.sin(t * 0.9 + i) * 0.03;
      l.light.intensity = l.base * (1 + nightK * 0.6) * (0.97 + Math.sin(t * 3.1 + i * 2) * 0.03);
    }
    m.water.material.map.offset.set(Math.sin(t * 0.05) * 0.2, t * 0.004);
    // The bells across the bay: each flares and rings in its turn after the hand bell
    if (p?.bells && p.rungAt) {
      p.bells.forEach((bell, i) => {
        const when = p.rungAt + (BELL_DELAY + i * BELL_GAP) * 1000;
        const key = `${p.rings}:${i}`;
        if (now >= when && !rangFor.has(key)) {
          rangFor.add(key);
          if (now - when < 1500) {
            flare[bell] = 1.3;
            play(`it-bell-${bell}`, BELL_SPOTS[bell].lamp, { volume: 1, refDistance: 40, maxDistance: 400 });
          }
        }
      });
    }
    for (const bell of BELLS) {
      const b = m.bells[bell];
      const f = Math.max(0, flare[bell] ?? 0);
      flare[bell] = f - dt;
      const k = f > 0 ? Math.min(1, f / 0.4) * Math.min(1, (1.3 - f) * 8 + 0.2) : 0;
      b.halo.material.opacity = 0.85 * k;
      b.ring.material.opacity = 0.9 * k;
      b.ring.scale.setScalar(1 + (1.3 - Math.max(0, f)) * 0.6);
      b.lamp.material.color.set(k > 0.05 ? '#fff6d8' : '#f3c27a');
      b.lamp.scale.setScalar(1 + k * 0.5);
    }
    if (!p) return;
    // The tide rises up the pillar; evening goes to night
    tide(p);
    // Doors slide into the wall
    for (const [name, d] of Object.entries(m.doors)) d.group.position.x = damp(d.group.position.x, DOORS[name].x - (p.doors[name] ? DOOR.w * 0.95 : 0), 3, dt);
    // The screen's prisms turn
    m.prisms.forEach((pr, i) => {
      screenAngle[i] = damp(screenAngle[i], screenTarget[i], 6, dt);
      pr.rotation.y = screenAngle[i];
    });
    // Kaede's box
    m.boxLid.rotation.x = damp(m.boxLid.rotation.x, p.box ? -1.9 : 0, 3, dt);
    // The hand bell swings for a moment after it's rung
    const since = (now - (p.rungAt || 0)) / 1000;
    m.handBell.rotation.x = since < 1.2 ? Math.sin(since * 18) * 0.5 * (1 - since / 1.2) : 0;
    // The press: the baren circles while someone rubs; the swish
    const rubbing = Boolean(p.holds.baren);
    const bx = rubbing ? -0.2 + Math.cos(t * 6) * 0.08 : 0.55, bz = rubbing ? -3.0 + Math.sin(t * 6) * 0.06 : -3.0;
    m.baren.position.x = damp(m.baren.position.x, bx, 10, dt);
    m.baren.position.z = damp(m.baren.position.z, bz, 10, dt);
    m.baren.position.y = damp(m.baren.position.y, rubbing ? 0.82 : 0.76, 10, dt);
    if (rubbing && (swishT += dt) > 1.1) { swishT = 0; play('it-swish', m.baren, { volume: 0.5 }); }
    // the sheet dries: redraw now and then while it's damp
    if (p.damp && Math.floor(t) !== Math.floor(t - dt)) drawSheet(p);
    // The two at the press ask the host once they've held and rubbed long enough
    const [a, b] = [p.holds.paper, p.holds.baren];
    if (holding && a && b && a.id !== b.id && !p.printed && now - Math.max(a.since, b.since) >= RUB_SECONDS * 1000 && t - rubAsked > 0.6) {
      rubAsked = t;
      ctx.request('rub-check').then((res) => {
        if (!res || res.ok) return;
        if (['keep-rubbing', 'need-two', 'already-printed'].includes(res.reason)) return;
        if (res.reason === 'spoiled') {
          ctx.toast(res.why === 'order'
            ? `Mud. ${cap(itemName(res.block))} went down in the wrong order: the outline first, then the colors lightest first. The sheet is spoiled`
            : `Mud. ${cap(itemName(res.block))} wanted another color than ${PIGMENTS[res.pigment].name.toLowerCase()}. The sheet is spoiled`, 7000);
          return;
        }
        if (res.reason === 'no-ink') return ctx.toast('The block on the press has no ink on it. Ink it at the inking table.');
        ctx.toast(REASONS[res.reason] ?? 'The pass didn\'t take.');
      });
    }
    // Let go of a hold when you walk away from it, or once the print is done
    if (holding && (at(holdMesh[holding]).distanceTo(camera.position) > HAND + 0.6 || p.printed)) release();
    // The town's lanterns drift out once it's over (or the tide has turned)
    const turned = s.startedAt && elapsed() >= TIDE_MINUTES * 60000;
    floats.visible = p.won || turned;
    if (floats.visible) for (const f of floats.children) {
      f.position.x += f.userData.drift[0] * dt * 0.4;
      f.position.z += f.userData.drift[1] * dt * 0.4;
      if (f.position.z < -40) f.position.z += 90;
      f.position.y = m.water.position.y + Math.sin(t + f.userData.phase) * 0.05;
    }
    if (ended) ended += dt;
  }
  let nightK = 0;
  function tide(p) {
    const level = state.startedAt ? tideLevel(elapsed()) : 0;
    m.water.position.y = WATER.low + ((WATER.high - WATER.low) * level) / TIDE_MARKS;
    const step = Math.floor(level * 2);
    if (step !== lastLevel) {
      lastLevel = step;
      nightK = Math.min(0.85, (level / TIDE_MARKS) * 0.95);
      m.skyTex.userData.redraw({ night: nightK });
      m.sun.intensity = 1.6 * (1 - nightK * 0.75);
      m.sun.color.set(nightK > 0.5 ? '#b9c6e8' : '#ffd9a8');
      m.ambient.intensity = 1.25 - nightK * 0.3;
      m.hemi.intensity = 0.55 - nightK * 0.2;
      fog.color.set('#c9cfc9').lerp(new THREE.Color('#2a3550'), nightK);
    }
    void p;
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
    const dampLeft = () => {
      if (!p.damp) return 'dry';
      const left = Math.max(0, DAMP_SECONDS - (ctx.hostNow() - p.damp) / 1000);
      return left > 0 ? `damp for ${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}` : 'dry';
    };
    switch (u.id) {
      case 'door':
        if (u.door === 'deck') return p.doors.deck ? '' : held === 'deck-key' ? 'E · Try the brass key in the lock' : 'E · The Tide Deck\'s door (locked)';
        return p.doors.carving ? '' : 'E · The Carving Room\'s door · a crest lock';
      case 'crest-lock': return p.doors.carving ? '' : 'E · The crest lock (four wheels)';
      case 'deck-lock': return p.doors.deck ? '' : held === 'deck-key' ? 'E · Try the brass key in the lock' : 'E · A brass lock';
      case 'letter': return 'E · Kaede\'s letter';
      case 'chart': return 'E · The pigment chart';
      case 'view': return `E · ${VIEWS[u.view].title}`;
      case 'sketch': return 'E · The design sketch (a hanging scroll)';
      case 'screen': return `Panel ${u.panel + 1} of the screen · it turns from behind`;
      case 'knob': return `E · Turn panel ${u.panel + 1}`;
      case 'cushion': return 'E · Sit on Kaede\'s cushion and look at the screen';
      case 'jar': {
        if (u.pigment === 'indigo' && itemAt(p, 'jar-indigo')) return held ? `Hands full (${itemName(held)})` : 'E · Take the brass key from the indigo jar';
        return `A jar of ${PIGMENTS[u.pigment].name.toLowerCase()}`;
      }
      case 'inking': {
        const on = itemAt(p, 'inking');
        if (held && (BLOCK_IDS.includes(held) || held === 'seal')) return on ? `The inking table · ${itemName(on)} is on it` : `E · Lay ${itemName(held)} on the inking table`;
        if (on) return `E · Ink ${itemName(on)}${p.inks[on] ? ` (${PIGMENTS[p.inks[on]].name.toLowerCase()} on it)` : ''}`;
        return 'The inking table · lay a block on it to ink it';
      }
      case 'press': {
        const block = itemAt(p, 'press'), sheet = p.items.sheet === 'kento';
        if (p.printed) return p.won ? 'The Eighth View' : held === 'seal' ? 'E · Press the seal onto the print' : 'E · Look at the finished print';
        if (held === 'sheet') return sheet ? 'There\'s already a sheet on the press' : `E · Lay the sheet on the marks (${dampLeft()})`;
        if (held && BLOCK_IDS.includes(held)) return block ? `The press bed · ${itemName(block)} is on it` : `E · Set ${itemName(held)} in the press bed`;
        if (block && !held) return `E · Slide ${itemName(block)} out of the press${p.inks[block] ? ` (inked ${PIGMENTS[p.inks[block]].name.toLowerCase()})` : ''}${sheet ? ` · sheet ${dampLeft()}` : ''}`;
        if (sheet && !held) return `E · Lift the sheet off (${dampLeft()}, ${p.layers.length} of ${PASSES.length} passes)`;
        return 'The press bed · empty';
      }
      case 'paper': return p.printed ? 'The registration marks' : holdText('paper', 'hold the paper on its marks');
      case 'baren': return p.printed ? 'The baren' : holdText('baren', 'rub with the baren');
      case 'mirror': {
        const on = itemAt(p, 'mirror');
        if (held && BLOCK_IDS.includes(held)) return on ? 'The mirror\'s shelf is taken' : `E · Stand ${itemName(held)} before the mirror`;
        if (on && !held) return `E · Look into the mirror (${itemName(on)})`;
        return 'The bronze mirror';
      }
      case 'rack': {
        const it = itemAt(p, u.slot);
        if (held && ITEMS[held].home === u.slot) return `E · Put ${itemName(held)} back`;
        if (held && BLOCK_IDS.includes(held)) return `E · Put ${itemName(held)} back in its slot`;
        if (it && !held) return `E · Take ${itemName(it)}`;
        return `The rack · ${itemName(SLOT_ITEM[u.slot])}'s slot, empty`;
      }
      case 'tub':
        if (held === 'sheet') return 'E · Soak the sheet';
        if (p.items.sheet === 'tub' && !held) return `E · Lift the sheet out (${dampLeft()})`;
        return 'The soaking tub';
      case 'bell': return p.box ? 'The hand bell' : 'E · Ring the hand bell, and watch the bay';
      case 'box': {
        if (!p.box) return 'E · Kaede\'s box (four sliding sides)';
        if (held === 'sheet' || held === 'seal') return `E · Put ${itemName(held)} back in the box`;
        const it = itemAt(p, 'box');
        return it && !held ? `E · Take ${itemName(it)} from the box` : 'Kaede\'s box · open';
      }
      case 'pillar': return `The tide pillar · ${state.startedAt ? tideText(elapsed()).toLowerCase() : 'low water'}`;
      case 'sketchbook': return 'E · Kaede\'s sketchbook (hints)';
      case 'moon-window': return 'E · Look out of the moon window';
      case 'west-window': return 'E · Look out of the west window';
      case 'bay': return 'E · Look out over the bay';
      case 'item': {
        if (!u.reachable) return '';
        return held ? `Hands full (${itemName(held)})` : `E · Take ${itemName(u.item)}`;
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
      if (!mine) return;
      if (res.reason === 'wrong-code' && action === 'box') {
        play('it-wrong', m.box, { volume: 0.7 });
        return ctx.toast('The sides click back and the box stays shut. That wasn\'t the order the bay answered in. Ring again and watch.', 6000);
      }
      if (res.reason === 'no-ink' && action === 'put') return ctx.toast('The seal is dry. Ink it at the inking table.');
      ctx.toast(REASONS[res.reason] ?? "That didn't work.");
      if (['wrong-code', 'not-the-bay', 'seal-red'].includes(res.reason)) play('it-wrong', null, { volume: 0.6 });
      return;
    }
    switch (action) {
      case 'hint': {
        const h = hintPuzzle(res.puzzle);
        if (!mine && h) ctx.toast(`Kaede's sketchbook · ${h.name}: ${h.hints[res.level - 1]}`, 9000);
        play('it-page', null, { volume: 0.5 });
        break;
      }
      case 'take': case 'put-back': case 'put': if (mine) play('it-knock', null, { volume: 0.5, rate: 1.2 }); break;
      case 'ring': if (mine) ctx.toast('The hand bell rings out over the water. Watch the bay…', 3500); break;
    }
  }

  function interact(obj) {
    const p = P();
    if (!p) return;
    const u = obj.userData.via ?? obj.userData;
    const held = carrying();
    const takeFrom = (place) => { const it = itemAt(p, place); if (it && !held) return act('take', { item: it }); return null; };
    switch (u.id) {
      case 'door':
        if (u.door === 'carving') return p.doors.carving ? undefined : openCrests();
        return p.doors.deck ? undefined : deckLock(held);
      case 'crest-lock': return p.doors.carving ? undefined : openCrests();
      case 'deck-lock': return p.doors.deck ? undefined : deckLock(held);
      case 'letter': return openPicture('Kaede\'s letter', 600, 820, drawLetter);
      case 'chart': return openPicture('The pigment chart', 1200, 800, drawChart);
      case 'view': {
        const v = VIEWS[u.view];
        return openPicture(v.title, 560, 800, (g, w, h) => drawView(g, w, h, v), 'One of the Eight Views of Kasumi Bay, pegged on the drying line.');
      }
      case 'sketch': return openPicture('The design sketch', 700, 1250, drawSketch, STORY.sketch);
      case 'screen': return ctx.toast('The panels only turn from behind: the red knobs are on the back. The picture can only be seen from the front: try Kaede\'s cushion.', 6000);
      case 'knob': return act('turn', { panel: u.panel });
      case 'cushion': return openScreen();
      case 'jar':
        if (u.pigment === 'indigo' && itemAt(p, 'jar-indigo')) return takeFrom('jar-indigo') ?? ctx.toast(REASONS['hands-full']);
        play('it-brush', null, { volume: 0.3 });
        return ctx.toast(`A jar of ${PIGMENTS[u.pigment].name.toLowerCase()}, ground fine. Inking happens at the inking table, which has a dish of every color.`, 5000);
      case 'inking': {
        const on = itemAt(p, 'inking');
        if (held && (BLOCK_IDS.includes(held) || held === 'seal')) return on ? ctx.toast(REASONS['place-full']) : act('put', { place: 'inking' });
        if (held) return ctx.toast(held === 'sheet' ? REASONS['cant-ink'] : REASONS['wrong-item']);
        if (on) return openInking();
        return ctx.toast('A dish of every color and three brushes. Lay a block (or the seal) on the table to ink it.');
      }
      case 'press': {
        if (p.printed) {
          if (held === 'seal') return act('put', { place: 'kento' });
          return openPicture('The Eighth View', 760, 560, (g, w, h) => drawPrint(g, w, h, { layers: P().layers, seal: P().won, names: P().won ? names() : '' }));
        }
        if (held === 'sheet' || held === 'seal') return act('put', { place: 'kento' });
        if (held && BLOCK_IDS.includes(held)) return act('put', { place: 'press' });
        if (held) return ctx.toast(REASONS['wrong-item']);
        // the block slides out from under the sheet (which stays on its marks); then the sheet lifts
        if (itemAt(p, 'press')) return takeFrom('press');
        if (p.items.sheet === 'kento') return act('take', { item: 'sheet' });
        return ctx.toast(STORY.press, 6000);
      }
      case 'paper': case 'baren':
        if (p.printed) return;
        if (held === 'sheet' && u.id === 'paper') return act('put', { place: 'kento' });
        if (held) return ctx.toast('You need both hands free for that. Q puts back what you carry.');
        return hold(u.id);
      case 'mirror': {
        const on = itemAt(p, 'mirror');
        if (held && BLOCK_IDS.includes(held)) return on ? ctx.toast(REASONS['place-full']) : act('put', { place: 'mirror' });
        if (on && !held) return openMirror();
        return ctx.toast('A bronze mirror, polished bright. Stand a block on the shelf in front of it and it shows the block the right way round.');
      }
      case 'rack': {
        if (held && BLOCK_IDS.includes(held)) return act('put-back');
        if (held) return ctx.toast(REASONS['hands-full']);
        return takeFrom(u.slot) ?? ctx.toast('An empty slot.');
      }
      case 'tub':
        if (held === 'sheet') return act('put', { place: 'tub' });
        if (held) return ctx.toast('Only paper goes in the tub.');
        return takeFrom('tub') ?? ctx.toast('A tub of clean bay water. A sheet soaked in it stays damp for two minutes.');
      case 'bell': return p.box ? undefined : act('ring');
      case 'box':
        if (!p.box) return openBox();
        if (held === 'sheet' || held === 'seal') return act('put', { place: 'box' });
        return takeFrom('box') ?? (held ? ctx.toast(REASONS['hands-full']) : undefined);
      case 'pillar': return ctx.toast(`${STORY.pillar} ${state.startedAt ? `The water is at ${Math.floor(tideLevel(elapsed()))} of ${TIDE_MARKS}.` : 'The water is still low.'} At the eighth, the tide turns.`, 6000);
      case 'sketchbook': return openHints();
      case 'moon-window': return ctx.toast('Through the round window, north across the water: the Lighthouse on the far headland, its lantern glowing.', 5000);
      case 'west-window': return ctx.toast('Through the bars, west across the water: the Pine Spit, a lone pine on a sandbar with a lantern under it.', 5000);
      case 'bay': return ctx.toast(u.dir === 'east' ? 'East across the bay: the Hill Temple on its green hill. South, along the rail: the Harbor.' : 'South across the bay: the Harbor\'s lantern on its post. East, round the corner: the Hill Temple.', 5000);
      case 'item':
        if (!u.reachable) return;
        return act('take', { item: u.item });
    }
  }
  function deckLock(held) {
    if (held === 'deck-key') return act('put', { place: 'lock-deck' });
    return ctx.toast(STORY.deckLock);
  }

  // Holds: E down starts, E up (or walking off) lets go
  function hold(target) {
    return ctx.request('hold-start', { target }).then((res) => {
      if (res.ok) {
        holding = target;
        if (target === 'paper') ctx.toast('You press the sheet to the marks: hook in the corner, straight along the side. Keep holding while someone rubs.', 4000);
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
  const canvas = (w, hh, draw, style = '') => {
    const c = h('canvas', { width: w, height: hh, style: `width:auto;max-width:100%;max-height:56vh;margin:0 auto;display:block;box-shadow:4px 4px 0 rgba(35,32,28,0.85);${style}` });
    const g = c.getContext('2d');
    c.redraw = (...args) => draw(g, w, hh, ...args);
    c.redraw();
    document.fonts?.ready.then(() => c.redraw());
    return c;
  };
  function openPicture(title, w, hh, draw, note) {
    play('it-page', null, { volume: 0.4 });
    open(title, (b) => {
      b.append(canvas(w, hh, draw));
      if (note) b.append(h('p', { class: 'note', textContent: note }));
    }, { wide: w / hh > 1.1 || w >= 1000 });
  }

  // The crest lock: four wheels of eight crests
  function openCrests() {
    let draw = () => {};
    const code = ctx.draft('crests', [0, 0, 0, 0], () => draw());
    play('it-notch', null, { volume: 0.4 });
    open('The Carving Room\'s crest lock', (b) => {
      b.append(h('div', { class: 'paper', textContent: `Four wooden wheels set in the door, each carved with eight crests. A tag tied to the handle says: "${STORY.crestTag}"` }));
      const row = h('div', { style: 'display:flex;justify-content:center;gap:14px;margin:12px 0;flex-wrap:wrap' });
      draw = () => {
        row.replaceChildren(...code.v.map((d, i) => h('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:4px' },
          h('small', { textContent: ['Spring', 'Summer', 'Autumn', 'Winter'][i] }),
          h('button', { type: 'button', style: 'min-width:64px;margin:0', textContent: '▲', 'aria-label': `wheel ${i + 1} up`, on: { click: () => turnWheel(i, -1) } }),
          canvas(110, 110, (g, w, hh) => { g.fillStyle = PAL.paper; g.fillRect(0, 0, w, hh); drawCrest(g, w / 2, hh / 2, w * 0.86, CRESTS[d]); }, 'max-height:none;width:84px;box-shadow:none;border:3px solid #23201c;border-radius:50%'),
          h('div', { textContent: CREST_NAMES[CRESTS[d]], style: 'font-weight:700' }),
          h('button', { type: 'button', style: 'min-width:64px;margin:0', textContent: '▼', 'aria-label': `wheel ${i + 1} down`, on: { click: () => turnWheel(i, 1) } }))));
      };
      const turnWheel = (i, by) => { code.set({ [i]: (code.v[i] + by + CRESTS.length) % CRESTS.length }); play('it-notch', null, { volume: 0.5 }); };
      draw();
      b.append(row, h('button', { type: 'button', class: 'primary', textContent: 'Slide the door', on: { click: () => act('crests', { crests: code.v.map((i) => CRESTS[i]) }).then((r) => { if (r.ok) ctx.closePanel(); }) } }),
        h('p', { class: 'note', textContent: 'Click the arrows to turn each wheel. The Seven Views hang on the drying line along the west wall.' }));
      panelRefresh = () => { if (P().doors.carving) ctx.closePanel(); };
    });
  }

  // The screen from the cushion: all six panels side by side, as they are now
  function openScreen() {
    play('it-page', null, { volume: 0.3 });
    open('From Kaede\'s cushion', (b) => {
      const W = 200, HH = 620, gap = 8;
      const view = canvas(W * PANELS + gap * (PANELS - 1), HH, (g, w, hh) => {
        g.fillStyle = PAL.sumi; g.fillRect(0, 0, w, hh);
        P().screen.forEach((f, i) => slice(g, i * (W + gap), 0, W, hh, i, PANELS, PAINTINGS[FACES[f]]));
        P().screen.forEach((f, i) => { g.fillStyle = PAL.paper; g.fillRect(i * (W + gap) + 6, 6, 34, 34); g.fillStyle = PAL.sumi; g.font = `800 24px "Shippori Mincho", serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), i * (W + gap) + 23, 24); });
      }, 'max-height:50vh');
      b.append(h('div', { class: 'paper', textContent: `You kneel on the red cushion. The six panels of the screen stand before you, numbered over the top. A tag on the frame: "${STORY.screenTag}"` }), view,
        h('p', { class: 'note', textContent: 'The panels turn from behind (each has a red knob on the back). Call out which numbers to turn: each turn shows the next of three paintings.' }));
      panelRefresh = () => view.redraw();
    }, { wide: true });
  }

  // The inking table: a block (or the seal) on it, eight dishes to choose from
  function openInking() {
    play('it-brush', null, { volume: 0.4 });
    open('The inking table', (b) => {
      const draw = () => {
        const p = P();
        const on = itemAt(p, 'inking');
        if (!on) { ctx.closePanel(); return; }
        const pic = on === 'seal'
          ? canvas(200, 200, (g, w, hh) => { g.fillStyle = '#7d8a7a'; g.fillRect(0, 0, w, hh); if (p.inks.seal) { g.fillStyle = PIGMENTS[p.inks.seal].color; g.fillRect(20, 20, w - 40, hh - 40); } g.strokeStyle = PAL.sumi; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, hh - 6); }, 'max-height:24vh')
          : canvas(680, 500, (g, w, hh) => (KEY_BLOCK_IDS.includes(on) ? drawKeyBlock(g, w, hh, on, { ink: p.inks[on] }) : drawColorBlock(g, w, hh, on, { ink: p.inks[on] })), 'max-height:30vh');
        const dishes = h('div', { style: 'display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin:10px 0' }, PIGMENT_IDS.map((id) => h('button', {
          type: 'button', style: `margin:0;min-width:92px;border-left:18px solid ${PIGMENTS[id].color}`, textContent: PIGMENTS[id].name,
          on: { click: () => act('ink', { pigment: id }) },
        })));
        b.replaceChildren(h('div', { class: 'paper', textContent: `${cap(itemName(on))} lies on the inking table${p.inks[on] ? `, inked in ${PIGMENTS[p.inks[on]].name.toLowerCase()}` : ', clean'}. Choose a dish and brush the color on (it covers whatever was there).` }),
          pic, dishes, h('button', { type: 'button', textContent: `Take ${itemName(on)}`, on: { click: () => act('take', { item: on }).then((r) => { if (r.ok) ctx.closePanel(); }) } }));
      };
      draw();
      panelRefresh = draw;
    });
  }

  // The mirror: the block on the shelf, as the mirror shows it
  function openMirror() {
    open('In the bronze mirror', (b) => {
      const draw = () => {
        const p = P();
        const on = itemAt(p, 'mirror');
        if (!on) { ctx.closePanel(); return; }
        const face = (g, w, hh) => (KEY_BLOCK_IDS.includes(on) ? drawKeyBlock(g, w, hh, on, { ink: p.inks[on] }) : drawColorBlock(g, w, hh, on, { ink: p.inks[on] }));
        b.replaceChildren(h('div', { class: 'paper', textContent: `${cap(itemName(on))} stands on the shelf, its face to the mirror. In the bronze, it shows the other way round, as it would print.` }),
          canvas(680, 500, (g, w, hh) => drawMirrored(g, w, hh, face), 'max-height:42vh'),
          h('button', { type: 'button', textContent: `Take ${itemName(on)}`, on: { click: () => act('take', { item: on }).then((r) => { if (r.ok) ctx.closePanel(); }) } }),
          h('p', { class: 'note', textContent: 'Kaede\'s design sketch hangs in the alcove across the room.' }));
      };
      draw();
      panelRefresh = draw;
    });
  }

  // Kaede's box: slide the four sides in order
  function openBox() {
    let draw = () => {};
    const slid = ctx.draft('box', { order: [] }, () => draw());
    const slide = (bell) => {
      const order = [...slid.v.order, bell];
      slid.set({ order });
      play('it-box-slide', null, { volume: 0.5 });
      if (order.length === BELLS.length) act('box', { order }).then((r) => { if (r.ok) ctx.closePanel(); else slid.reset(); });
    };
    play('it-box-slide', m.box, { volume: 0.4 });
    open('Kaede\'s box', (b) => {
      draw = () => {
        const p = P(), { order } = slid.v;
        const sides = h('div', { style: 'display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin:10px 0' }, BELLS.map((bell) => {
          const n = order.indexOf(bell);
          return h('button', { type: 'button', disabled: n >= 0, style: 'margin:0;display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px', on: { click: () => slide(bell) } },
            canvas(150, 150, (g, w, hh) => { g.fillStyle = n >= 0 ? '#c99a3e' : PAL.paper; g.fillRect(0, 0, w, hh); drawBellTower(g, w / 2, hh * 0.85, hh * 0.72, bell); if (n >= 0) { g.fillStyle = PAL.red; g.beginPath(); g.arc(w - 24, 24, 18, 0, Math.PI * 2); g.fill(); g.fillStyle = PAL.paper; g.font = '800 22px "Shippori Mincho", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n + 1), w - 24, 25); } }, 'max-height:none;width:min(110px, 14vh);box-shadow:none;border:3px solid #23201c'),
            h('small', { textContent: cap(BELL_NAMES[bell]) }));
        }));
        b.replaceChildren(h('div', { class: 'paper', textContent: `A box of dark wood with four sliding sides, each painted with one of the bay's bell towers. On the lid: "${STORY.boxLid}"${p.rings ? '' : '\n(The hand bell hangs on its post by the deck rail.)'}` }),
          sides, h('button', { type: 'button', textContent: 'Push the sides back', on: { click: () => slid.reset() } }),
          h('p', { class: 'note', textContent: 'Click the sides in the order the bells answered. The box opens on the fourth if it\'s right.' }));
      };
      draw();
      panelRefresh = () => { if (P().box) ctx.closePanel(); };
    }, { wide: true }); // the four sides in one row, so the whole box fits a short screen
  }

  function openHints() {
    play('it-page', null, { volume: 0.5 });
    open('Kaede\'s sketchbook', (b) => {
      const body = h('div', { class: 'list' });
      const said = ctx.draft('hints', { text: 'Forty years of Kaede\'s sketches, notes crammed in the margins. Pick what you\'re stuck on: a nudge, then a clue, then the answer, for everyone.\n(Hints are free. The end card counts them.)' }, () => { out.textContent = said.v.text; });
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
    play('it-page', null, { volume: 0.3 });
    const p = P();
    if (BLOCK_IDS.includes(id)) {
      return open(cap(item.name), (b) => b.append(h('div', { class: 'paper', textContent: `${item.note}${p.inks[id] ? ` Inked in ${PIGMENTS[p.inks[id]].name.toLowerCase()}.` : ''}` }),
        canvas(680, 500, (g, w, hh) => (KEY_BLOCK_IDS.includes(id) ? drawKeyBlock(g, w, hh, id, { ink: p.inks[id] }) : drawColorBlock(g, w, hh, id, { ink: p.inks[id] })), 'max-height:40vh')));
    }
    if (id === 'sheet') {
      return open('The sheet', (b) => b.append(h('div', { class: 'paper', textContent: `${item.note} ${isDamp(p, ctx.hostNow()) ? 'It\'s damp, ready to take ink.' : 'It\'s dry.'}${p.layers.length ? ` ${p.layers.length} of ${PASSES.length} passes on it.` : ''}` }),
        canvas(760, 560, (g, w, hh) => drawPrint(g, w, hh, { layers: p.layers, damp: isDamp(p, ctx.hostNow()) }), 'max-height:40vh')));
    }
    const extra = id === 'seal' && p.inks.seal ? ` Its face is inked ${PIGMENTS[p.inks.seal].name.toLowerCase()}.` : '';
    return open(cap(item.name), (b) => b.append(h('div', { class: 'paper', textContent: item.note + extra })));
  }
  void FACE_NAMES; void info;

  return {
    root,
    background: LIGHT.bg,
    fog,
    bounds: [],
    interactables,
    named: { door: m.doors.carving.panel },
    lobbyView: { position: [-3.6, 1.9, -0.7], lookAt: [3.0, 1.1, -4.6] },
    intro: INTRO,
    help: 'WASD move · Shift sprint · Space jump · C crouch · E use (hold at the press) · R look at what you carry · Q put it back · Enter chat · Esc menu',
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
      if (p.won) status = 'THE EIGHTH VIEW IS PRINTED';
      else if (!s.startedAt) {
        const need = Math.max(0, info.minPlayers - (s.players?.length ?? 0));
        status = need ? `WAITING FOR ${need} MORE APPRENTICE${need === 1 ? '' : 'S'}` : ACT[p.act];
      } else {
        const ms = Math.max(0, hostNow - s.startedAt);
        status = `${tideText(ms)} · ${ACT[p.act]}`;
      }
      const held = carrying();
      let holdingText = '';
      if (held) {
        const dampNote = held === 'sheet' && p.damp ? ` (${isDamp(p, hostNow) ? `damp ${Math.max(0, Math.ceil(DAMP_SECONDS - (hostNow - p.damp) / 1000))}s` : 'dry'})` : '';
        holdingText = `Carrying <b>${escape(itemName(held))}</b>${dampNote} · <kbd>R</kbd> look · <kbd>Q</kbd> put back`;
      } else if (holding) holdingText = `Holding ${HOLDS[holding]}… (keep E held)`;
      return { status, holding: holdingText };
    },
    heldBy: (s, id) => (id === me() ? itemMeshes[heldBy(s.puzzle, id)] : null), // (everybody else's is drawn by placeItem)
    playerTag: (pl) => {
      const p = state?.puzzle;
      if (!p) return '';
      const held = heldBy(p, pl.id);
      const hold = Object.keys(HOLDS).find((k) => p.holds[k]?.id === pl.id);
      return `${held ? ` · ${itemName(held)}` : ''}${hold ? ` · ${hold === 'paper' ? 'holding the paper' : 'rubbing'}` : ''}`;
    },
    ending(s) {
      const secs = Math.round((s.escapedAt - s.startedAt) / 1000);
      const n = s.puzzle.hintCount;
      const beforeTurn = s.escapedAt - s.startedAt < TIDE_MINUTES * 60000;
      const spoiled = s.puzzle.spoiled;
      return {
        title: 'The Eighth View',
        lines: [
          'Purple sky, green sea, five orange lanterns and a little boat sailing west, signed in vermilion.',
          { text: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, stat: true },
          beforeTurn ? 'Printed before the tide turned' : 'Printed after the tide turned (Kaede won\'t mind much)',
          n ? `${n} hint${n === 1 ? '' : 's'} from Kaede's sketchbook` : 'No hints: Kaede would be proud',
          spoiled ? `${spoiled} sheet${spoiled === 1 ? '' : 's'} spoiled on the way` : 'Not a single sheet spoiled',
          names() ? STORY.ending.replace('the apprentices', `${names()}, apprentices`) : STORY.ending,
          STORY.endLine,
        ],
        delay: 6000,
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
export { drawFinished };
