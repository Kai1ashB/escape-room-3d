// Vital Signs, the players' side: draws the Orbit Wing from the room state, turns aiming and E into
// actions for the host (rules.js), and runs the things only one player sees or hears: counting a
// pulse, the mercury column at a wall unit, the thumps in a stethoscope. Opens the close-ups: the
// Nightingale's teletype and the round, the X-ray film, Lucy's teddy surgery, the doctor's order and
// the newborn tray, the keypunch card, the Pocket Guide (B) and Opal's tips (H). Rosa's contractions
// come closer together as the night goes on. The design is design/maps/13-vital-signs.md.
import * as THREE from 'three';
import { audio } from '../../audio.js';
import { dropSpot, settled, softSolids, movingSolids, solidsIn } from '../../drop.js';
import { buildWorld } from './world.js';
import { registerSounds } from './sounds.js';
import { drawFilm, drawMercury, drawOrder, drawText, drawNightingale } from './textures.js';
import {
  ITEMS, PATIENTS, ROUND_BEDS, BP_REACH, CUFF_MAX, cuffPressure, unitAt, armAt, BED_X, BED_HEAD_Z, PULSE_SECONDS, SLOTS, TABLE, DEVELOP,
  TOYS, SURGERY, TOOL_NAMES, EXAM_TABLE, BOTTLES, SHELF, TRAY_AT, VALVES, CHAMBERS, chamberAt, DELIVERY, DOORS, CARD_ROWS, CARD_COLS,
  START_CLOCK, apart, contractionsBy, clockText, isSteth, TELETYPE, OPAL_FIRST, DOCTOR_CALL, ORDER, GUIDE, MANUAL, TEDDY_POSTER,
  LUCY_LINES, BERTIE_LINES, MANNY_LINES, PIKE_LINES, OPAL_CONTRACTION, HINTS, KEY_TOY, roomAt, HEART,
} from './data.js';
import { availableHints, createPuzzle, heldBy, inTray, squeezing, doorOpen, elapsedMinutes, info } from './rules.js';
import { INTRO } from './intro.js';

const REASONS = {
  'no-card': 'The Nightingale wants the supervisor card. Carry it here first.',
  'too-far': 'Get a little closer.',
  lockout: 'The Nightingale is in LOCKOUT. It wants a supervisor card.',
  'no-such-bed': 'That bed isn\'t on tonight\'s round.',
  incomplete: 'Fill in all three numbers: the pulse, and both numbers of the blood pressure.',
  flat: 'The cuff is already flat. Squeeze the bulb first.',
  'hands-full': 'Your hands are full. Put down what you carry (Q) first.',
  'cant-take': 'You can\'t take that right now.',
  locked: 'Locked.',
  sealed: 'The tray is sealed. Take the whole tray.',
  'mid-surgery': 'Not in the middle of an operation! Finish it first.',
  'empty-handed': 'You aren\'t carrying anything.',
  'no-patient': 'Bring one of Lucy\'s patients.',
  'table-full': 'There\'s no room on the table.',
  'not-in-booth': 'You press EXPOSE... and the panel won\'t let you. It only works from inside the booth, behind the lead wall.',
  'empty-table': 'There\'s nothing on the X-ray table.',
  developing: 'The processor is still developing the last film.',
  'no-xray': LUCY_LINES.xray,
  'no-such-tool': 'That isn\'t in the kit.',
  done: 'This patient is all patched up already.',
  'no-key': 'The pharmacy\'s half door has a key lock. The key is missing from the station\'s hook.',
  'no-bottle': 'Bring something from the shelves to put on the tray.',
  'someone-else': 'Someone else is already on the lever.',
  'no-tray': 'The instrument stand is for the newborn tray.',
  'no-hint': 'Opal has nothing more to say about that.',
  finished: 'The baby\'s on the way!',
};

export function createMap(ctx) {
  registerSounds(audio);
  const { root, interactables, m } = buildWorld();
  const doorSolid = Object.fromEntries(Object.entries(m.doors).map(([k, g]) => [k, solidsIn(g)]));

  // ---------- State ----------
  let state = null;
  let lastPuzzle = null;
  let panelRefresh = null;
  let livePanel = null; // redrawn every frame while open (the column, the pulse count)
  let holding = false;
  let toldStart = false;
  let lastContractions = -1;
  let filmShown = '';
  let screenMode = '';
  let doorsMoving = false;
  let finaleAt = null;
  const cardDraft = (onChange) => ctx.draft('punch-card', Array.from({ length: CARD_COLS }, () => []), onChange); // the card everybody punches
  let pulse = null; // { bed, from } while counting a pulse
  let nextTap = 0;
  let mannyLine = 0, mannyT = 0, mannyNear = false;
  const mannySolid = new THREE.Mesh(new THREE.BoxGeometry(0.54, 1.6, 0.54), new THREE.MeshBasicMaterial({ visible: false }));
  mannySolid.position.y = 0.8; mannySolid.raycast = () => {}; m.npcs.manny.add(mannySolid);
  let guidePage = 0;
  const loops = [];
  const P = () => state?.puzzle;
  const me = () => ctx.selfId();
  const hostNow = () => ctx.hostNow?.() ?? Date.now();
  const eye = () => ctx.camera.position;
  const play = (name, where, opts = {}) => audio.play(name, { position: where ? (Array.isArray(where) ? where : where.getWorldPosition(new THREE.Vector3()).toArray()) : undefined, ...opts });
  const names = () => (state?.players ?? []).map((pl) => pl.name).join(', ');
  const whoName = (id) => state?.players?.find((pl) => pl.id === id)?.name;
  const carrying = (p = P()) => (p ? heldBy(p, me()) : null);
  const short = (id) => ITEMS[id]?.short ?? id;
  const near = (a, r) => Math.hypot(eye().x - a[0], eye().z - a[2]) <= r;
  const myRoom = () => roomAt(eye().toArray());
  const myChamber = () => chamberAt(eye().toArray());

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
      if (!p.opal) setTimeout(() => { play('vs-buzz', m.npcs.opal, { volume: 0.6 }); ctx.toast('The intercom on the station desk crackles: "Hello? Is anybody out there? It\'s Nurse Opal, in the labor room." Press E on the intercom.', 9000); }, 1500);
    }
    syncLoops();
    panelRefresh?.();
  }
  function placeItems(p) {
    const trayOrder = inTray(p);
    for (const [id, g] of Object.entries(m.items)) {
      const at = p.items[id];
      g.visible = true;
      g.rotation.set(0, 0, 0);
      if (at == null || String(at).startsWith('p:')) { g.visible = false; continue; }
      const it = ITEMS[id];
      if (at === 'supply') { const k = id === 'steth1' ? 0 : 1; g.position.set(14.82, 1.32, 2.4 + k * 0.8); g.rotation.set(0, -Math.PI / 2, Math.PI / 2); }
      else if (at === 'tube') g.position.set(3.25, 0.93, 1.25);
      else if (at === 'exam') {
        if (it.toy) g.position.set(EXAM_TABLE[0], EXAM_TABLE[1] + 0.05, EXAM_TABLE[2]);
        else g.position.set(EXAM_TABLE[0] + 0.5, EXAM_TABLE[1] + 0.06, EXAM_TABLE[2] + 0.15);
        if (it.toy) g.rotation.y = Math.PI / 2;
      } else if (at === 'counter') g.position.set(TRAY_AT[0], TRAY_AT[1] + 0.01, TRAY_AT[2]);
      else if (at === 'stand') g.position.set(DELIVERY.stand[0], 0.94, DELIVERY.stand[2]);
      else if (at === 'lucy') {
        const n = TOYS[id].bed;
        if (n < 3) g.position.set(BED_X[3] + 0.925 + (n - 1) * 0.2, 0.66, -9.25);
        else g.position.set(BED_X[3] + (n - 4) * 0.27, 0.8, BED_HEAD_Z + 1.55);
        g.rotation.y = n < 3 ? -0.3 : 0;
      } else if (String(at).startsWith('slot:')) { const [x, z] = SLOTS[Number(at.slice(5))]; g.position.set(x, TABLE.y + 0.01, z); }
      else if (at === 'shelf') {
        const i = Object.keys(BOTTLES).indexOf(id);
        g.position.set(SHELF.x, i < 4 ? 1.25 : 0.8, SHELF.z0 + ((i % 4) + 0.5) * ((SHELF.z1 - SHELF.z0) / 4));
        g.rotation.y = -Math.PI / 2;
      } else if (at === 'tray') {
        const i = trayOrder.indexOf(id);
        g.position.set(TRAY_AT[0] - 0.2 + (i % 4) * 0.13, TRAY_AT[1] + 0.02, TRAY_AT[2] + (i >= 4 ? 0.1 : -0.05));
        g.scale.setScalar(1.1);
        continue;
      } else if (at === 'ground') { const [x, y, z] = settled(p.ground[id] ?? [0, 0, 4]); g.position.set(x, y + 0.01, z); }
      g.scale.setScalar(it.bottle ? 1.5 : 1);
    }
    for (const t of Object.keys(TOYS)) m.items[t].userData.bandage.visible = p.operated.includes(t);
    // the empty tray fixture on the counter, until the tray's made up and lifted off
    m.trayFixture.visible = !p.sealed;
  }
  function draw(p, snap, q) {
    placeItems(p);
    const mode = !p.card ? 'lockout' : !p.ward ? 'round' : 'ward';
    if (mode !== screenMode) { screenMode = mode; m.screens.nightingale.userData.tex.userData.redraw({ mode }); }
    m.readerLamp.material.color.set(p.delivery ? '#3bff7a' : '#ff4a3a').multiplyScalar(1.6);
    m.lampGlass.material.color.set(p.lamp ? '#fffbe0' : '#5a5a5a');
    m.lights.delivery.intensity = p.lamp ? 40 : 0;
    m.incubatorLamp.material.color.set(p.incubator ? '#ffb040' : '#3a3a3a');
    m.incubatorGlow.material.color.set(p.incubator ? '#ff8a3a' : '#3a2a20');
    m.lever.rotation.x = squeezing(p) ? 0.5 : -0.5;
    if (snap) for (const k of Object.keys(m.doors)) slideDoor(k, p, 1);
    if (!q || Object.keys(DOORS).some((k) => doorOpen(q, k) !== doorOpen(p, k))) { doorsMoving = true; ctx.emit?.('colliders-changed'); }
  }
  // the doors slide into the wall when open
  function slideDoor(k, p, a) {
    const g = m.doors[k];
    const open = doorOpen(p, k) ? 1 : 0;
    let moving = false;
    for (const L of g.userData.leaves) {
      const target = L.home + L.dir * L.travel * open;
      const key = g.userData.axis === 'x' ? 'x' : 'z';
      const cur = L.l.position[key];
      const nx = cur + (target - cur) * Math.min(1, a);
      if (Math.abs(nx - target) > 0.002) moving = true; else L.l.position[key] = target;
      if (moving) L.l.position[key] = nx;
    }
    return moving;
  }

  function stateChanges(q, p) {
    if (!q.opal && p.opal) { play('vs-tube', m.items.supcard, { volume: 0.9 }); }
    if (!q.card && p.card) { play('vs-teletype', m.screens.nightingale, { volume: 0.8 }); ctx.toast('The Nightingale swallows the card. Its reels spin up, and the teletype clatters: ROUND REQUIRED.', 6000); }
    if (!q.ward && p.ward) {
      play('vs-teletype', m.screens.nightingale, { volume: 0.8 });
      play('vs-lock', m.doors.xray); play('vs-lock', m.doors.exam);
      ctx.toast('WARD MODE! The X-ray and exam room doors slide open. And the red phone at the station is ringing.', 7000);
      setTimeout(() => play('vs-phone', [-0.9, 1.1, 2.2], { volume: 0.9 }), 1200);
    }
    if (p.films > q.films) { play('vs-xray', [TABLE.x, 2, TABLE.z], { volume: 1 }); setTimeout(() => play('vs-processor', [-14.4, 1, 4.55], { volume: 0.8 }), 800); }
    if (!q.pharmacy && p.pharmacy) play('vs-lock', m.doors.pharmacy);
    if (!q.sealed && p.sealed) play('vs-paper', TRAY_AT);
    if (!q.delivery && p.delivery) { play('vs-reader', m.readerLamp); play('vs-lock', m.doors.delivery); }
    if (Boolean(q.holds.lever) !== Boolean(p.holds.lever)) {
      if (p.holds.lever) { play('vs-lub', [0, 1.5, 17], { volume: 1 }); play('vs-squeeze', [0, 1.5, 17], { volume: 0.6 }); }
      else play('vs-dub', [0, 1.5, 17], { volume: 1 });
    }
    if (q.lamp !== p.lamp || q.incubator !== p.incubator) play('vs-chime', m.lampGlass, { volume: 0.4, rate: p.lamp ? 1.2 : 0.9 });
    if (p.trayTries > q.trayTries || p.cardTries > q.cardTries || p.roundTries > q.roundTries) play('vs-nope', null, { volume: 0.4 });
    if (!q.won && p.won) { finaleAt = performance.now(); play('vs-lock', m.doors.labor); }
  }

  // The ward's hum, the reels, the foghorn far off
  function syncLoops() {
    if (loops.length) return;
    loops.push(audio.emitter('vs-ward', { volume: 0.35 }));
    loops.push(audio.emitter('vs-reels', { position: [-1.2, 1.2, -2], volume: 0.4, refDistance: 1.5, maxDistance: 9 }));
  }
  function stopLoops() { for (const l of loops) l?.stop(); loops.length = 0; }

  // ---------- Every frame ----------
  const damp = (cur, target, rate, dt) => cur + (target - cur) * Math.min(1, dt * rate);
  let t = 0;
  function update(dt, s) {
    t += dt;
    const p = s?.puzzle;
    if (!p) return;
    const now = hostNow();
    // the doors
    let moving = false;
    for (const k of Object.keys(m.doors)) {
      const sliding = slideDoor(k, p, dt * 3);
      movingSolids(doorSolid[k], !sliding, () => ctx.emit?.('colliders-changed')); // not solid while it slides
      moving = sliding || moving;
    }
    if (doorsMoving && !moving) { doorsMoving = false; ctx.emit?.('colliders-changed'); }
    // the X-ray: the film goes up on the light box once it's developed
    const film = p.film && now - p.film.at >= DEVELOP * 1000 ? `${p.film.at}` : '';
    if (film !== filmShown) {
      filmShown = film;
      m.lightbox.userData.tex.userData.redraw(film ? p.film.toys : null);
      if (film && myRoom() === 'xray') { play('vs-chime', m.lightbox, { volume: 0.5 }); ctx.toast('The processor whirs and drops the film. It goes up on the light box.', 4000); }
    }
    m.xrayLamp.material.color.set(p.film && now - p.film.at < 2500 ? '#ff3a2a' : '#5a2a20');
    // Harold's valves: the flaps swing open when he lets them
    const sq = squeezing(p);
    for (const [k, v] of Object.entries(VALVES)) {
      const open = (v.open === 'squeeze') === sq;
      m.flaps[k].userData.flaps.forEach((pv, i) => { pv.rotation.y = damp(pv.rotation.y, open ? (i ? -1.25 : 1.25) : 0, 6, dt); });
    }
    m.lever.rotation.x = damp(m.lever.rotation.x, sq ? 0.5 : -0.5, 10, dt);
    m.lungs.scale.setScalar(1 + Math.sin(t * 1.3) * 0.05);
    // the clock on the corridor wall, and Rosa's contractions
    const mins = s.startedAt ? elapsedMinutes(s, now) : 0;
    const clock = START_CLOCK + (p.won ? p.wonMinutes : mins);
    m.clockHands[0].rotation.z = -((clock / 60) % 12) / 12 * Math.PI * 2;
    m.clockHands[1].rotation.z = -(clock % 60) / 60 * Math.PI * 2;
    if (s.startedAt && !p.won) {
      const n = contractionsBy(mins);
      if (lastContractions < 0) lastContractions = n;
      else if (n > lastContractions) {
        lastContractions = n;
        play('vs-buzz', [0, 1.4, -5.6], { volume: 0.35, rate: 0.7 });
        ctx.toast(`${OPAL_CONTRACTION[n % OPAL_CONTRACTION.length]} (Contractions ${apart(mins)} minutes apart.)`, 6000);
      }
    }
    // Manny paces; the patients breathe
// Manny paces, and stops for anyone who comes close (then he's solid: you can't walk through him)
    const byManny = Math.hypot(ctx.camera.position.x - m.npcs.manny.position.x, ctx.camera.position.z - m.npcs.manny.position.z) < 1.1;
    if (!byManny) mannyT += dt;
    if (byManny !== mannyNear) { mannyNear = byManny; if (!byManny) { mannySolid.userData.collider = false; ctx.emit?.('colliders-changed'); } }
    if (byManny) softSolids([mannySolid], () => ctx.emit?.('colliders-changed'));
    m.npcs.manny.position.x = 12 + Math.sin(mannyT * 0.45) * 1.6;
    m.npcs.manny.rotation.y = Math.cos(mannyT * 0.45) > 0 ? Math.PI / 2 : -Math.PI / 2;
    m.npcs.pike.userData.body.scale.x = 1 + Math.sin(t * 0.9) * 0.03;
    m.npcs.lucy.userData.body.rotation.y = Math.sin(t * 0.6) * 0.2;
    m.npcs.bertie.userData.body.rotation.z = Math.sin(t * 1.1) * 0.05;
    // the pulse I'm counting: a thump at the patient's rate (only I can feel it)
    if (pulse) {
      const el = (performance.now() - pulse.from) / 1000;
      if (el >= PULSE_SECONDS) { pulse.done = true; livePanel?.(); pulse = null; }
      else if (el >= pulse.next) { pulse.next += 60 / PATIENTS[pulse.bed].pulse; play('vs-thump', null, { volume: 0.9 }); pulse.flash = performance.now(); }
    }
    // the wall units' columns (hidden from whoever has a stethoscope: they listen, they don't look)
    const mineNow = carrying(p);
    for (const bed of ROUND_BEDS) {
      const col = m.units[bed].col;
      col.scale.y = Math.max(0.02, cuffPressure(p.cuffs[bed], now) / 260);
      col.visible = !isSteth(mineNow);
    }
    // the stethoscope: thumps at the arm while the column's between the two numbers, falling
    const mine = carrying(p);
    if (isSteth(mine)) {
      for (const bed of ROUND_BEDS) {
        const c = p.cuffs[bed];
        if (!c || c.since == null || !near(armAt(bed), 1.4)) continue;
        const v = cuffPressure(c, now), pt = PATIENTS[bed];
        if (v <= pt.sys && v >= pt.dia && now >= nextTap) { nextTap = now + 60000 / pt.pulse; play('vs-tap', null, { volume: 1 }); tapFlash = performance.now(); }
      }
    }
    livePanel?.();
    // the finale: Opal wheels Rosa across to the delivery room
    if (finaleAt != null) finale((performance.now() - finaleAt) / 1000);
  }
  let tapFlash = 0;
  const FINALE_PATH = [[0, -8.6], [0, -4.2], [5, -4.2], [5, -7.0], [8.3, -8.8]];
  function finale(el) {
    const k = Math.min(1, el / 9) * (FINALE_PATH.length - 1);
    const i = Math.min(FINALE_PATH.length - 2, Math.floor(k)), f = k - i;
    const [x0, z0] = FINALE_PATH[i], [x1, z1] = FINALE_PATH[i + 1];
    const x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f;
    m.gurney.position.set(x, 0, z);
    m.gurney.rotation.y = Math.abs(x1 - x0) > Math.abs(z1 - z0) ? Math.PI / 2 : 0;
    m.npcs.opal.position.set(x - (x1 - x0 ? Math.sign(x1 - x0) : 0) * 1.3, 0, z - (z1 - z0 ? Math.sign(z1 - z0) : 0) * 1.3);
    m.npcs.opal.rotation.y = Math.atan2(x1 - x0, z1 - z0);
    if (el > 2 && !finale.cheer) { finale.cheer = true; ctx.toast('The labor-room door slides open, and out comes Nurse Opal, wheeling Rosa, both of them beaming. "Look at this! Lamp, incubator, tray. Perfect. Make way, volunteers!"', 8000); }
    if (el > 10 && !finale.cry) { finale.cry = true; play('vs-cry', [9.6, 1, -8.8], { volume: 1 }); setTimeout(() => play('vs-cheer', null, { volume: 0.9 }), 1500); }
    if (el > 12) finaleAt = null;
  }

  // ---------- What the crosshair says ----------
  function prompt(obj) {
    const p = P();
    if (!p) return '';
    const u = obj.userData;
    const held = carrying(p);
    switch (u.id) {
      case 'item': {
        const at = String(p.items[u.item]);
        if (at === 'stand') return 'The newborn tray, on the instrument stand';
        if (at === 'tray') return held ? `${short(u.item)}, on the tray` : `E · Take ${short(u.item)} back off the tray`;
        if (at === 'exam' && ITEMS[u.item].toy) return held ? `${short(u.item)}, on the exam table` : `E · Operate on ${short(u.item)}`;
        if (ITEMS[u.item].bottle && at === 'shelf') return held ? `${BOTTLES[u.item].label} · your hands are full` : `E · Take: ${BOTTLES[u.item].label}`;
        return held ? `${short(u.item)} · your hands are full` : `E · Pick up ${ITEMS[u.item].name}`;
      }
      case 'nightingale': return held === 'supcard' ? 'E · Put the supervisor card in the Nightingale' : !p.card ? 'E · The Nightingale 7 · LOCKOUT' : !p.ward ? 'E · The Nightingale 7 · enter the round' : 'E · The Nightingale 7 · WARD MODE';
      case 'teletype': return 'E · Read the teletype';
      case 'intercom': return 'E · The intercom to the labor room (Opal)';
      case 'phone': return p.ward ? 'E · The red phone (Dr. Lindqvist)' : 'E · The red phone';
      case 'guides': return 'E · A Pocket Guide (B)';
      case 'tube': return p.items.supcard === 'tube' ? 'E · Take the capsule from the tube' : 'The pneumatic tube station';
      case 'keypunch': return 'E · The keypunch: punch a card';
      case 'reader': return p.delivery ? 'The card reader · green' : 'E · Feed your card into the reader';
      case 'chart': return `E · Read bed ${u.bed}'s chart`;
      case 'patient': return `E · ${PATIENTS[u.bed].short} (take the pulse)`;
      case 'bulb': return `E · Squeeze the bulb (+30) · bed ${u.bed}`;
      case 'valve': return `E · ${p.cuffs[u.bed]?.since != null ? 'Shut' : 'Open'} the valve · bed ${u.bed}`;
      case 'unit': return isSteth(held) ? `Bed ${u.bed}'s wall unit · you're the listener: go to the arm` : `E · Watch bed ${u.bed}'s mercury column`;
      case 'door': return doorPrompt(u.door, p, held);
      case 'xtable': return held && ITEMS[held].toy ? `E · Lay ${short(held)} on the X-ray table` : 'The X-ray table · the film is underneath';
      case 'expose': return 'E · EXPOSE';
      case 'processor': return 'The film processor';
      case 'lightbox': return 'E · The light box';
      case 'examtable': return held && ITEMS[held].toy ? `E · Lay ${short(held)} on the exam table` : 'E · The exam table';
      case 'kit': return 'E · The surgery kit';
      case 'poster': return 'E · Lucy\'s poster';
      case 'eyechart': return 'E · The eye chart';
      case 'scale': return 'E · The scale';
      case 'tray': return held && ITEMS[held].bottle ? `E · Put ${short(held)} on the newborn tray` : 'E · The newborn tray';
      case 'order': return 'E · Dr. Lindqvist\'s order';
      case 'vending': return 'E · The vending machine';
      case 'tv': return 'E · The TV';
      case 'manny': return 'E · Manny Delgado';
      case 'elevator': return 'The elevators · OUT OF ORDER';
      case 'vena': case 'harold-sign': return 'E · Harold\'s sign';
      case 'lever': return p.won ? '' : holding ? 'Harold is SQUEEZING · let go of E to relax' : p.holds.lever ? `${whoName(p.holds.lever.id) ?? 'Someone'} is squeezing Harold` : 'E (hold) · SQUEEZE Harold';
      case 'flap': return `E · Squeeze through ${VALVES[u.valve].name} (${VALVES[u.valve].door})`;
      case 'lungs': return 'E · Breathe in';
      case 'tin': return 'E · Bertie\'s treasure tin';
      case 'exit': return 'E · Staff exit (out of Harold)';
      case 'lamp': return p.delivery ? `E · The delivery lamp · ${p.lamp ? 'on' : 'off'}` : 'The delivery lamp';
      case 'incubator': return p.delivery ? `E · The incubator · ${p.incubator ? 'warming' : 'off'}` : 'The incubator';
      case 'stand': return held === 'tray' ? 'E · Set the tray on the stand' : 'The instrument stand';
      case 'ready': return 'E · READY (call Opal)';
    }
    return '';
  }
  function doorPrompt(k, p, held) {
    if (doorOpen(p, k)) return '';
    if (k === 'pharmacy') return held === 'key' ? 'E · Unlock the pharmacy' : 'The pharmacy · key lock';
    if (k === 'delivery') return 'The delivery room · sterile · the card reader is to the right';
    if (k === 'labor') return 'The labor room · QUIET PLEASE';
    return 'E · Locked by the Nightingale';
  }

  // ---------- Using things ----------
  async function act(action, payload) {
    const res = await ctx.request(action, payload);
    react(action, payload ?? {}, res, true);
    return res;
  }
  function react(action, payload, res, mine, who) {
    if (!res) return;
    const someone = who ?? 'Someone';
    if (!res.ok) {
      if (!mine) return;
      switch (res.reason) {
        case 'off': {
          const bits = [res.good.pulse ? 'PULSE OK' : 'PULSE OUT OF RANGE', res.good.bp ? 'B.P. OK' : 'B.P. OUT OF RANGE'];
          return ctx.toast(`The teletype clatters: BED ${res.bed} · ${bits.join(' · ')} · PLEASE RECHECK`, 7000);
        }
        case 'not-clear': return ctx.toast(`The panel flashes ROOM NOT CLEAR. ${res.who} is still by the table: everyone into the booth, or out of the room.`, 6000);
        case 'wrong-tool': return ctx.toast(`Lucy: "NO! Not the ${TOOL_NAMES[res.tool].toLowerCase()}! Read my POSTER." (Step ${res.step + 1}.)`, 6000);
        case 'tray-wrong': return ctx.toast(`You go to seal the tray, and stop. That's not what the order says (${res.count} thing${res.count === 1 ? '' : 's'} on it). Everything comes back out: ${Math.ceil(res.left / 1000)} seconds before you can fold it again. Read the order.`, 7000);
        case 'tray-wait': return ctx.toast(`Still laying the tray out again. ${Math.ceil(res.left / 1000)} seconds.`, 3000);
        case 'card-wrong': return ctx.toast(`The reader buzzes and spits your card back. On its little screen: "${res.read || '(BLANK)'}" · NOT ON TODAY'S LIST`, 7000);
        case 'shut': {
          const v = VALVES[payload.valve];
          return ctx.toast(`The flaps are shut tight: Harold is ${res.phase === 'squeeze' ? 'SQUEEZING' : 'RELAXED'}. ${v.name[0].toUpperCase()}${v.name.slice(1)} opens when he ${v.open === 'squeeze' ? 'SQUEEZES (someone holds the lever)' : 'RELAXES (nobody on the lever)'}.`, 6000);
        }
        case 'blue': return ctx.toast('The flaps won\'t let you through: you\'re still BLUE. Only red blood goes down Harold\'s left side. Breathe in at the lungs first.', 6000);
        case 'not-ready': {
          const miss = [!res.parts.lamp && 'the big lamp on', !res.parts.incubator && 'the incubator warming', !res.parts.tray && 'the newborn tray on the instrument stand'].filter(Boolean);
          return ctx.toast(`Opal, over the intercom: "Not yet, honey! I still need ${miss.join(', and ')}."`, 6000);
        }
        case 'too-far':
          if (action === 'flap') return ctx.toast('Step right up to the flaps, from inside the room they lead out of.');
          return ctx.toast(REASONS['too-far']);
      }
      if (['hold-start', 'hold-end'].includes(action) && res.reason !== 'someone-else') return;
      return ctx.toast(REASONS[res.reason] ?? 'That didn\'t work.', 5000);
    }
    switch (action) {
      case 'intercom': if (res.fresh) { play('vs-buzz', null, { volume: 0.4 }); if (mine) ctx.toast(OPAL_FIRST, 16000); else ctx.toast(`${someone} got through to Opal. Her supervisor card is coming down the tube!`, 6000); setTimeout(() => play('vs-tube', [3.25, 1.2, 1.25], { volume: 1 }), 2500); } break;
      case 'insert': break;
      case 'round': play('vs-teletype', m.screens.nightingale, { volume: 0.6 }); ctx.toast(`The teletype: BED ${res.bed} · ${PATIENTS[res.bed].short.toUpperCase()} · RECORDED${res.ward ? ' · ROUND COMPLETE' : ''}`, 5000); break;
      case 'pump': play('vs-squeeze', unitAt(payload.bed), { volume: 0.6 }); break;
      case 'bp-valve': play('vs-hiss', unitAt(payload.bed), { volume: res.open ? 0.5 : 0.2 }); break;
      case 'take': play('vs-paper', null, { volume: 0.2, rate: 1.5 }); if (mine && res.item === 'supcard') ctx.toast('A brass capsule. Inside: Opal\'s supervisor card, "O. BRIGGS, R.N. · HEAD NURSE". Carry it to the Nightingale.', 6000); break;
      case 'place': play('vs-paper', null, { volume: 0.2 }); break;
      case 'expose': if (mine) ctx.toast(`BZZZT. The tube clunks. Developing: ${DEVELOP} seconds, then the film goes up on the light box.`, 5000); break;
      case 'lay': play('vs-paper', null, { volume: 0.2 }); break;
      case 'operate': {
        play(res.tool === 'scissors' ? 'vs-paper' : 'vs-squeak', EXAM_TABLE, { volume: 0.6 });
        const toy = TOYS[res.toy];
        if (res.tool === 'forceps') ctx.toast(res.found ? `${mine ? 'You' : someone} gently draw${mine ? '' : 's'} out... a brass key! "PHARMACY". Lucy claps: "I KNEW you were real doctors."` : `Out comes ${toy.inside}. Lucy: "Huh. Not that one."`, 6000);
        if (res.done) ctx.toast(res.toy === KEY_TOY || mine ? LUCY_LINES.done : `${someone} bandaged ${toy.short}. Lucy is delighted.`, 6000);
        break;
      }
      case 'unlock': ctx.toast(mine ? 'The key turns. The pharmacy\'s half door slides open. Smells of iodine and peppermint.' : `${someone} unlocked the pharmacy.`, 5000); break;
      case 'tray-add': play('vs-paper', TRAY_AT, { volume: 0.2, rate: 1.4 }); break;
      case 'seal': ctx.toast(mine ? 'You fold the cloth over the tray and pin it: NEWBORN · DELGADO. Now carry it to the delivery room.' : `${someone} sealed the newborn tray.`, 6000); break;
      case 'flap': if (mine) { ctx.teleport(res.to); play('vs-squeeze', null, { volume: 0.7, rate: 1.3 }); } break;
      case 'breathe': if (mine && res.fresh) ctx.toast('You breathe in, deep. Fresh air! You turn bright RED all over. Now you can go down Harold\'s left side.', 6000); break;
      case 'tin': if (res.fresh) { play('vs-paper', null, { volume: 0.5 }); if (mine) { ctx.toast(BERTIE_LINES.done, 5000); readPage(MANUAL.title, MANUAL.lines); } else ctx.toast(`${someone} found Bertie's treasure tin in Harold: the Nightingale's manual! (It's in the Pocket Guide now: B.)`, 7000); } break;
      case 'feed': ctx.toast(mine ? 'The reader whirs, the lamp turns green: "ADMITTED · DELGADO, R." The delivery-room doors slide apart.' : `${someone} fed Rosa's card into the reader. The delivery room is open!`, 6000); break;
      case 'stand': ctx.toast('The tray sits on the stand, gleaming.', 3000); break;
      case 'ready': break;
      case 'hint': {
        const hp = HINTS.find((x) => x.id === res.puzzle);
        if (!mine && hp) ctx.toast(`Opal's tip · ${hp.name}: ${hp.hints[res.level - 1]}`, 9000);
        play('vs-buzz', null, { volume: 0.3 });
        break;
      }
    }
  }

  function interact(obj) {
    const p = P();
    if (!p) return;
    const u = obj.userData;
    const held = carrying(p);
    switch (u.id) {
      case 'item': {
        const at = String(p.items[u.item]);
        if (at === 'stand') return;
        if (at === 'exam' && ITEMS[u.item].toy) return openSurgery();
        return act('take', { item: u.item });
      }
      case 'nightingale': if (held === 'supcard') return act('insert'); return openTeletype();
      case 'teletype': return openTeletype();
      case 'intercom': {
        if (!p.opal) return act('intercom');
        play('vs-buzz', null, { volume: 0.3 });
        if (p.delivery) return ctx.toast('Opal: "You opened my delivery room! Now: lamp on, incubator on, the tray on the stand. Then press READY by the door and I\'ll come running."', 8000);
        return ctx.toast(`Opal: "We're fine in here, honey. ${!p.card ? 'Did my card come down the tube? It goes in the Nightingale.' : 'Keep going, you\'re doing wonderfully. Press H if you want a tip from me."'}`, 7000);
      }
      case 'phone': play('vs-phone', null, { volume: 0.4, rate: 1.2 }); if (!p.ward) return ctx.toast('A dial tone, then a recorded voice: "Outside lines are reserved for physicians." Somebody will call, surely.', 5000); return readPage('The red phone', [DOCTOR_CALL]);
      case 'guides': return openGuide();
      case 'tube': if (p.items.supcard === 'tube') return act('take', { item: 'supcard' }); return ctx.toast(p.opal ? 'The tube station. A tag: "STATION 4 · ORBIT WING".' : 'The tube station\'s basket is empty. A tag: "STATION 4 · ORBIT WING".');
      case 'keypunch': return openKeypunch();
      case 'reader': {
        if (p.delivery) return;
        const card = cardDraft().v;
        if (!card.some((c) => c.length)) return ctx.toast('The reader wants a punched card. The keypunch is in the nurses\' station.', 5000);
        play('vs-reader', m.readerLamp, { volume: 0.6 });
        return act('feed', { card });
      }
      case 'chart': {
        const pt = PATIENTS[u.bed];
        return readPage(`Bed ${u.bed}`, pt ? [pt.name, `Age ${pt.age}`, pt.note, 'Round due: 10 PM. Pulse and B.P.'] : ['Empty, and made up with hospital corners. A note: "Ready for Monday!"']);
      }
      case 'patient': return openPatient(u.bed);
      case 'bulb': return act('pump', { bed: u.bed });
      case 'valve': return act('bp-valve', { bed: u.bed });
      case 'unit': if (isSteth(held)) return ctx.toast('You\'re the one with the stethoscope: stand by the patient\'s arm and listen. Your partner watches the column.', 5000); return openColumn(u.bed);
      case 'door': {
        if (doorOpen(p, u.door)) return;
        if (u.door === 'pharmacy') { if (held === 'key') return act('unlock'); return ctx.toast(REASONS['no-key'], 5000); }
        if (u.door === 'delivery') return ctx.toast('Sealed and sterile. A sign: "ADMISSION CARD REQUIRED · FEED IT TO THE READER".', 5000);
        if (u.door === 'labor') return ctx.toast('A round window, curtained. Opal\'s voice, soft: "Breathe, honey." Use the intercom beside the door.', 5000);
        return ctx.toast('A little light on the door glows red: SECURED BY NIGHTINGALE 7.', 4000);
      }
      case 'xtable': if (held && ITEMS[held].toy) return act('place'); return ctx.toast('The X-ray table. Lay patients on it (up to three), then clear the room and press EXPOSE in the booth.', 5000);
      case 'expose': play('vs-buzz', null, { volume: 0.3, rate: 1.5 }); return act('expose');
      case 'processor': return ctx.toast(p.film && hostNow() - p.film.at < DEVELOP * 1000 ? `Whirring away. ${Math.ceil((DEVELOP * 1000 - (hostNow() - p.film.at)) / 1000)} seconds left.` : 'The film processor, quiet. It smells of vinegar.');
      case 'lightbox': return openFilm();
      case 'examtable': if (held && ITEMS[held].toy) return act('lay'); return openSurgery();
      case 'kit': return openSurgery();
      case 'poster': return readPage('Lucy\'s poster', [TEDDY_POSTER]);
      case 'eyechart': return ctx.toast('You read the bottom line: "J U N I P E R". Very good eyesight, volunteer.');
      case 'scale': return ctx.toast('You step on. The weights slide... and the scale says you\'re a perfectly normal volunteer.');
      case 'tray': if (held && ITEMS[held].bottle) return act('tray-add'); return openTray();
      case 'order': return openOrder();
      case 'vending': return ctx.toast('The machine is out of everything except Lemon Chiffon Gum. It has Manny\'s dime.');
      case 'tv': return ctx.toast('The test pattern, and a soft tone. Channel 5 signs off at midnight.');
      case 'manny': { const l = MANNY_LINES[mannyLine % MANNY_LINES.length]; mannyLine++; return ctx.toast(l, 8000); }
      case 'elevator': return ctx.toast('OUT OF ORDER. "Since the fog," says a sticky note.');
      case 'vena': case 'harold-sign': return readPage('Harold the Heart', GUIDE.find((g) => g.title === 'Harold the Heart').lines);
      case 'lever': {
        if (holding || p.won) return;
        return ctx.request('hold-start', { target: 'lever' }).then((res) => {
          if (res?.ok) holding = true; else react('hold-start', {}, res, true);
        });
      }
      case 'flap': return act('flap', { valve: u.valve });
      case 'lungs': return act('breathe');
      case 'tin': if (p.manual) return readPage(MANUAL.title, MANUAL.lines); return act('tin');
      case 'exit': play('vs-lock', null, { volume: 0.3 }); return ctx.teleport([eye().x < 0 ? -5.2 : 5.2, 0, HEART.z1 + 1.2]);
      case 'lamp': if (!p.delivery) return; return act('lamp');
      case 'incubator': if (!p.delivery) return; return act('incubator');
      case 'stand': if (held === 'tray') return act('stand'); return ctx.toast('A chrome instrument stand. It\'s waiting for the newborn tray.');
      case 'ready': play('vs-buzz', null, { volume: 0.4 }); return act('ready');
    }
  }
  function release() {
    if (!holding) return;
    holding = false;
    ctx.request('hold-end', { target: 'lever' });
  }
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
    panelRefresh = null; livePanel = null;
    ctx.openPanel({ title, build, onKey, wide, onClose: () => { panelRefresh = null; livePanel = null; if (pulse) pulse = null; onClose?.(); } });
  };
  const canvas = (w, hh, drawFn, style = '') => {
    const c = h('canvas', { width: w, height: hh, style: `width:auto;max-width:100%;max-height:52vh;margin:0 auto;display:block;box-shadow:0 3px 10px rgba(0,0,0,0.25);${style}` });
    const g = c.getContext('2d');
    c.redraw = (...args) => drawFn(g, w, hh, ...args);
    c.redraw();
    document.fonts?.ready.then(() => c.redraw());
    return c;
  };
  const btn = (label, onClick, cls = '') => h('button', { type: 'button', class: cls, textContent: label, on: { click: onClick } });
  function readPage(title, lines) {
    play('vs-paper', null, { volume: 0.4 });
    open(title, (b) => b.append(h('div', { class: 'paper', textContent: lines.join('\n\n') })));
  }

  // The teletype, and the round (once the card is in)
  function openTeletype() {
    play('vs-teletype', null, { volume: 0.3 });
    open('Nightingale 7 · teletype', (b) => {
      const body = h('div');
      const drawIt = () => {
        const p = P();
        const typed = ctx.draft('round', Object.fromEntries(ROUND_BEDS.flatMap((bed) => ['pulse', 'sys', 'dia'].map((k) => [`${bed}-${k}`, '']))));
        const kids = [h('div', { class: 'screen-text', textContent: !p.card ? TELETYPE.lockout : !p.ward ? TELETYPE.round : TELETYPE.ward })];
        if (p.card && !p.ward) {
          const grid = h('div', { class: 'vs-round' }, h('b', { textContent: 'Bed' }), h('b', { textContent: 'Pulse' }), h('b', { textContent: 'B.P. top' }), h('b', { textContent: 'B.P. bottom' }));
          for (const bed of ROUND_BEDS) {
            if (p.round[bed]) { grid.append(h('span', { textContent: `${bed} · ${PATIENTS[bed].short}` }), h('span', { class: 'ok', textContent: 'RECORDED' }), h('span'), h('span')); continue; }
            const ins = ['pulse', 'sys', 'dia'].map((k) => typed.bind(h('input', { type: 'number', min: 0, max: 300, placeholder: k === 'pulse' ? '/min' : 'mm', 'data-k': k }), `${bed}-${k}`, { read: (el) => el.value }));
            const go = btn('Enter', () => {
              const [pulse2, sys, dia] = ins.map((i) => Number(i.value || NaN));
              act('round', { bed, pulse: pulse2, sys, dia });
            }, 'primary');
            grid.append(h('span', {}, `${bed} · ${PATIENTS[bed].short} `, go), ...ins);
          }
          kids.push(grid, h('p', { class: 'note', textContent: 'Pulse in beats a minute. Blood pressure: the top number over the bottom number, in mm of mercury. The Pocket Guide (B) explains both.' }));
        }
        body.replaceChildren(...kids);
      };
      drawIt();
      b.append(body);
      // keep half-typed numbers: only redraw when the round changes
      let key = JSON.stringify([P().card, P().ward, P().round]);
      panelRefresh = () => { const k2 = JSON.stringify([P().card, P().ward, P().round]); if (k2 !== key) { key = k2; drawIt(); } };
    }, { wide: true });
  }

  // A patient: say hello, take a pulse
  function openPatient(bed) {
    const pt = PATIENTS[bed];
    // what the patient says is heard by everyone at the bed
    const out = h('div', { class: 'paper' }), said = ctx.draft(`says:${bed}`, { n: -1 }, () => tell());
    const tell = () => { const { n } = said.v; out.textContent = bed === 1 ? PIKE_LINES[Math.max(0, n) % PIKE_LINES.length] : bed === 3 ? [LUCY_LINES.hello, ...(n > 0 ? [LUCY_LINES.key] : [])].join('\n\n') : [BERTIE_LINES.hello, ...(n > 0 ? [BERTIE_LINES.tin] : [])].join('\n\n'); };
    if (bed === 1) said.set({ n: said.v.n + 1 });
    tell();
    open(pt.name, (b) => {
      const count = h('div', { style: 'text-align:center;font:600 42px Oswald, sans-serif;margin:10px 0' });
      const heart = h('div', { style: 'text-align:center;font-size:44px;height:52px;transition:transform 0.08s' }, '♥');
      const startBtn = btn('Hold the wrist and count (15 seconds)', () => {
        pulse = { bed, from: performance.now(), next: 0.35 + Math.random() * 0.3 };
        startBtn.disabled = true;
      }, 'primary');
      const asks = [];
      if (bed === 3) asks.push(btn('Ask about the pharmacy key', () => { said.set({ n: 1 }); tell(); }));
      if (bed === 4) asks.push(btn('Ask about the robot\'s book', () => { said.set({ n: 1 }); tell(); }));
      livePanel = () => {
        if (pulse?.bed === bed) {
          const left = Math.max(0, PULSE_SECONDS - (performance.now() - pulse.from) / 1000);
          count.textContent = `${left.toFixed(1)} s`;
          heart.style.transform = performance.now() - (pulse.flash ?? 0) < 120 ? 'scale(1.35)' : 'scale(1)';
        } else if (startBtn.disabled) {
          count.textContent = 'Stop!';
          heart.style.transform = 'scale(1)';
          startBtn.disabled = false;
          startBtn.textContent = 'Count again';
        }
      };
      b.append(out, h('p', { class: 'note', textContent: 'Count the thumps you feel (and hear) in 15 seconds, then multiply by four. Only you can feel this pulse.' }), heart, count, h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;justify-content:center' }, startBtn, ...asks));
    });
  }

  // The mercury column at a wall unit (the one working the bulb sees it; the listener doesn't)
  function openColumn(bed) {
    play('vs-squeeze', null, { volume: 0.2 });
    open(`Bed ${bed} · the wall unit`, (b) => {
      const c = canvas(260, 620, (g, w, hh, v = 0, o = false) => drawMercury(g, w, hh, { value: v, open: o }), 'max-height:56vh');
      const read = h('div', { style: 'text-align:center;font:600 22px Oswald, sans-serif;margin:6px 0' });
      let shown = '';
      livePanel = () => {
        const cuff = P()?.cuffs[bed];
        const v = cuffPressure(cuff, hostNow());
        const k = `${Math.round(v)}|${cuff?.since != null}`;
        if (k === shown) return;
        shown = k;
        c.redraw(v, cuff?.since != null);
        read.textContent = `${Math.round(v)} mm`;
      };
      b.append(h('p', { class: 'note', textContent: 'Squeeze past 180, open the valve, and watch the column fall. Your partner with the stethoscope says "now" at the first thump and when they stop: read the column both times.' }),
        c, read,
        h('div', { style: 'display:flex;gap:8px;justify-content:center' },
          btn('Squeeze the bulb (+30)', () => act('pump', { bed }), 'primary'),
          btn('Open / shut the valve', () => act('bp-valve', { bed }))));
    }, { onKey: (e) => { if (e.code === 'Space') { act('pump', { bed }); return true; } if (e.code === 'KeyV') { act('bp-valve', { bed }); return true; } return false; } });
  }

  function openFilm() {
    const p = P();
    const ready = p.film && hostNow() - p.film.at >= DEVELOP * 1000;
    play('vs-paper', null, { volume: 0.3 });
    open('The light box', (b) => {
      b.append(canvas(900, 600, (g, w, hh) => drawFilm(g, w, hh, ready ? { toys: p.film.toys } : { blank: true }), 'max-height:58vh'));
      b.append(h('p', { class: 'note', textContent: ready ? `Film ${p.films}. Left to right: ${p.film.toys.map((k) => TOYS[k].short).join(', ')}.` : p.film ? 'Still developing.' : 'No film yet. Lay patients on the X-ray table, clear the room and press EXPOSE in the booth.' }));
    }, { wide: true });
  }

  // Lucy's teddy surgery: four tools, in her order
  function openSurgery() {
    play('vs-paper', null, { volume: 0.3 });
    open('Teddy surgery', (b) => {
      const body = h('div');
      const drawIt = () => {
        const p = P();
        const toy = Object.keys(p.items).find((k) => ITEMS[k].toy && p.items[k] === 'exam');
        const kids = [];
        if (!toy) kids.push(h('p', { textContent: 'The exam table is empty. Carry one of Lucy\'s patients here and lay it down (E on the table).' }));
        else {
          const step = p.surgery?.toy === toy ? p.surgery.step : 0;
          kids.push(h('p', { textContent: `On the table: ${TOYS[toy].name}. ${p.operated.includes(toy) ? 'All bandaged up!' : p.xrayed.includes(toy) ? 'X-rayed, so Lucy allows it.' : 'Not X-rayed yet! Lucy will not allow it.'}` }));
          if (!p.operated.includes(toy)) {
            kids.push(h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;justify-content:center' }, ...SURGERY.map((tool) => btn(TOOL_NAMES[tool], () => act('operate', { tool })))));
            if (step) kids.push(h('p', { class: 'note', textContent: `Done so far: ${SURGERY.slice(0, step).map((k) => TOOL_NAMES[k].toLowerCase()).join(', ')}.` }));
          }
          if (p.items.key === 'exam') kids.push(h('p', { textContent: 'The pharmacy key lies on the table, shiny.' }), btn('Take the key', () => act('take', { item: 'key' }), 'primary'));
          kids.push(btn(`Pick up ${TOYS[toy].short}`, () => act('take', { item: toy })));
        }
        kids.push(h('p', { class: 'note', textContent: 'Lucy watches from the doorway of your imagination, very strict. Her poster is on the wall.' }));
        body.replaceChildren(...kids);
      };
      drawIt();
      b.append(body);
      panelRefresh = drawIt;
    });
  }

  function openOrder() {
    play('vs-paper', null, { volume: 0.4 });
    open('Dr. Lindqvist\'s order', (b) => {
      b.append(canvas(640, 420, (g, w, hh) => drawOrder(g, w, hh, ORDER), 'max-height:50vh'));
      b.append(h('p', { class: 'note', textContent: 'His handwriting is famous. The Pocket Guide (B) has a page on prescriptions.' }));
    }, { wide: true });
  }
  function openTray() {
    play('vs-paper', null, { volume: 0.3 });
    open('The newborn tray', (b) => {
      const body = h('div');
      const drawIt = () => {
        const p = P();
        if (p.sealed) { body.replaceChildren(h('p', { textContent: p.items.tray === 'counter' ? 'Sealed and pinned: NEWBORN · DELGADO. Pick it up and carry it to the delivery room.' : 'Sealed and on its way.' })); return; }
        const on = inTray(p);
        body.replaceChildren(
          h('p', { textContent: on.length ? 'On the tray:' : 'An empty tray, lined with a clean cloth. Carry things from the shelves to it (one at a time).' }),
          ...on.map((k) => h('div', { style: 'display:flex;gap:8px;align-items:center;margin:4px 0' }, h('span', { style: 'flex:1', textContent: BOTTLES[k].label }), btn('Take back', () => act('take', { item: k })))),
          h('div', { style: 'margin-top:10px' }, btn('Seal the tray', () => act('seal'), 'primary')),
          h('p', { class: 'note', textContent: 'Seal it when it matches the doctor\'s order exactly: nothing missing, nothing extra.' }));
      };
      drawIt();
      b.append(body);
      panelRefresh = drawIt;
    });
  }

  // The keypunch: twelve rows, ten columns, click to punch
  function openKeypunch() {
    play('vs-punch', null, { volume: 0.4 });
    let drawIt = () => {};
    const punched = cardDraft(() => drawIt());
    open('The keypunch', (b) => {
      const card = h('div', { class: 'vs-card', style: `grid-template-columns: 34px repeat(${CARD_COLS}, 30px)` });
      drawIt = () => {
        const holes = punched.v;
        card.replaceChildren(h('span'), ...Array.from({ length: CARD_COLS }, (_, i) => h('span', { class: 'rowlabel', style: 'text-align:center;padding:0', textContent: String(i + 1) })));
        for (const row of CARD_ROWS) {
          card.append(h('span', { class: 'rowlabel', textContent: row }));
          for (let col = 0; col < CARD_COLS; col++) {
            const on = holes[col].includes(row);
            card.append(h('button', { type: 'button', class: on ? 'on' : '', textContent: row, on: { click: () => {
              const now = punched.v[col];
              punched.set({ [col]: on ? now.filter((r) => r !== row) : [...now, row] });
              play('vs-punch', null, { volume: 0.5, rate: 0.9 + Math.random() * 0.2 });
            } } }));
          }
        }
      };
      drawIt();
      b.append(h('p', { class: 'note', textContent: 'A blank card: columns 1 to 10 across, rows 12, 11, 0 to 9 down. Click to punch a hole (click again to patch it). You all punch the same card. Then any of you can feed it to the card reader by the delivery-room doors.' }),
        card, h('div', { style: 'margin-top:8px' }, btn('New blank card', () => punched.reset())));
    }, { wide: true });
  }

  // B: the Pocket Guide (and, once found, the Nightingale's manual)
  function openGuide() {
    play('vs-paper', null, { volume: 0.4 });
    const pages = () => [...GUIDE, ...(P()?.manual ? [{ title: MANUAL.title, lines: MANUAL.lines }] : [])];
    open('The Pocket Guide', (b) => {
      const body = h('div');
      const drawIt = () => {
        const list = pages();
        guidePage = Math.max(0, Math.min(list.length - 1, guidePage));
        const pg = list[guidePage];
        body.replaceChildren(
          h('div', { style: 'display:flex;gap:4px;flex-wrap:wrap;margin-bottom:8px' }, ...list.map((x, i) => btn(x.title.length > 22 ? `${x.title.slice(0, 20)}…` : x.title, () => { guidePage = i; drawIt(); }, i === guidePage ? 'primary' : ''))),
          h('div', { class: 'paper', textContent: `${pg.title}\n\n${pg.lines.join('\n\n')}` }));
      };
      drawIt();
      b.append(body);
      panelRefresh = drawIt;
    }, { wide: true, onKey: (e) => { if (e.code === 'ArrowRight') { guidePage++; panelRefresh?.(); return true; } if (e.code === 'ArrowLeft') { guidePage--; panelRefresh?.(); return true; } return false; } });
  }

  // H: Opal's tips, over the intercom
  function openHints() {
    play('vs-buzz', null, { volume: 0.3 });
    open('Opal\'s tips', (b) => {
      const list = h('div', { class: 'list' });
      const said = ctx.draft('hints', { text: 'Opal, over the intercom between contractions: "Stuck, honey? Pick one: a nudge, then a clue, then I\'ll just tell you." Everybody hears it, and the end card counts them.' }, () => { out.textContent = said.v.text; });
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
    background: '#dfe6e6',
    fog: null,
    bounds: [],
    interactables,
    // Opal and the gurney, coming through at the end
    movers: () => (finaleAt == null ? [] : [...[-0.65, 0, 0.65].map((k) => ({ x: m.gurney.position.x + Math.sin(m.gurney.rotation.y) * k, z: m.gurney.position.z + Math.cos(m.gurney.rotation.y) * k, r: 0.45, y1: 1.1 })), { x: m.npcs.opal.position.x, z: m.npcs.opal.position.z, r: 0.28 }]),
    named: { nightingale: m.screens.nightingale, heart: m.lungs, tray: m.trayFixture },
    lobbyView: { position: [-3.2, 2.1, 8.2], lookAt: [0.8, 1.4, 15] },
    intro: INTRO,
    help: 'WASD move · Shift sprint · Space jump · C crouch · E use (hold E on Harold\'s lever) · Q put down · B Pocket Guide · H Opal\'s tips · Enter chat · Esc menu',
    apply,
    prompt,
    interact,
    release,
    event(msg) { react(msg.action, msg.payload ?? {}, msg.result, false, whoName(msg.id)); },
    update,
    key(e) {
      if (e.code === 'KeyH') { if (P()) openHints(); return true; }
      if (e.code === 'KeyB') { if (P()) openGuide(); return true; }
      if (e.code === 'KeyQ') return dropIt();
      return false;
    },
    hud(s, now) {
      const p = s.puzzle;
      now ??= hostNow();
      let status;
      if (p.won) status = 'THE BABY\'S ON THE WAY!';
      else if (!s.startedAt) status = 'WAITING FOR ANOTHER VOLUNTEER';
      else {
        const mins = elapsedMinutes(s, now);
        status = `${clockText(START_CLOCK + mins)} · CONTRACTIONS ${apart(mins)} MIN APART`;
      }
      const held = carrying(p);
      let extra = '';
      // the listener's ears, and the column for whoever's at a wall unit
      if (isSteth(held)) {
        const bed = ROUND_BEDS.find((b) => near(armAt(b), 1.4));
        if (bed) extra = `Listening at ${PATIENTS[bed].short}'s arm: ${performance.now() - tapFlash < 160 ? '<b>THUMP</b>' : '…'} · `;
      } else {
        const bed = ROUND_BEDS.find((b) => near(unitAt(b), 1.2) && p.cuffs[b]);
        if (bed) extra = `Bed ${bed}'s column: <b>${Math.round(cuffPressure(p.cuffs[bed], now))}</b> mm · `;
      }
      if (p.red?.[me()] && myChamber()) extra += 'You\'re RED · ';
      const carry = held ? `Carrying: ${short(held)} · <kbd>Q</kbd> put down · ` : '';
      return { status, holding: `${extra}${carry}<kbd>B</kbd> guide · <kbd>H</kbd> Opal's tips` };
    },
    heldBy: (s, id) => m.items[heldBy(s.puzzle, id)],
    playerTag: (pl) => {
      const p = state?.puzzle;
      if (!p) return '';
      if (p.holds.lever?.id === pl.id) return ' · squeezing Harold';
      return p.red?.[pl.id] ? ' · red' : '';
    },
    ending(s) {
      const p = s.puzzle;
      const secs = Math.round((s.escapedAt - s.startedAt) / 1000);
      const n = p.hintCount;
      return {
        title: 'It\'s a girl!',
        lines: [
          'At ' + clockText(START_CLOCK + p.wonMinutes) + ', with the contractions ' + p.apartAt + ' minutes apart, Stella Delgado arrives: 7 lb 2 oz, and very loud about it.',
          { text: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, stat: true },
          p.roundTries ? `${p.roundTries} round${p.roundTries === 1 ? '' : 's'} sent back by the Nightingale.` : 'The Nightingale took every reading first time.',
          p.surgeryWrong ? `Lucy had to stop ${p.surgeryWrong} operation${p.surgeryWrong === 1 ? '' : 's'}.` : 'Lucy says you\'re the best doctors she\'s ever met.',
          n ? `${n} tip${n === 1 ? '' : 's'} from Opal` : 'No tips from Opal: "Volunteers? You\'re NURSES."',
          names() ? `The volunteers: ${names()}` : '',
          'Dr. Lindqvist arrives at dawn, with cake. Manny faints, very happily, into a paper bag.',
        ].filter(Boolean),
        delay: 12000,
      };
    },
    dispose() {
      stopLoops();
      release();
      root.traverse((o) => { o.geometry?.dispose(); });
    },
  };
}
void CUFF_MAX; void BP_REACH; void CHAMBERS; void drawText; void drawNightingale; void info;
