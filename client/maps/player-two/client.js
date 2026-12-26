// Player Two, the players' side: draws the Pixel Palace from the room state, turns aiming and
// E into actions for the host (rules.js), opens the close-up panels (MAXINE, STARFALL, the
// claw, the security monitor, ...) and plays the chiptune. The design is
// design/maps/02-player-two.md.
import * as THREE from 'three';
import { audio } from '../../audio.js';
import { playerColor } from '../../characters.js';
import { buildWorld, LF, clawCell, ZAP_RETURN, lambert, basic } from './world.js';
import { registerSounds } from './sounds.js';
import { softSolids } from '../../drop.js';
import { drawSideArt, drawMonitor, drawPoster, drawClawFront, drawStarfall } from './textures.js';
import {
  ITEMS, STORY, NOTES, CABINETS, DISKS, HIGH_SCORES, PILOTS, DEVKIT_PROMPT, SPRITE_SIZE, BLANK_SPRITE,
  KEYS_SECONDS, CLOCK_MINUTES, coreCell, clockText, diskById, itemName, hintPuzzle,
} from './data.js';
import { heldBy, itemAt, itemsAt, clawActive, availableHints, createPuzzle } from './rules.js';
import { INTRO } from './intro.js';

const HAND = 2.5; // how far you can reach (m)
const EYE = 1.6;

const REASONS = {
  'hands-full': 'Your hands are full. Q puts back what you carry.',
  'empty-hands': "You're not carrying anything.",
  'wrong-item': "That doesn't go there.",
  'tube-off': 'The tube has no power. MAXINE: INSERT PLAYER TWO.',
  'tube-full': 'Something is already waiting at the other end of the tube.',
  'panel-locked': 'The switch panel is locked. It needs a key.',
  'wrong-switches': 'MAXINE: ACCESS DENIED.',
  'coin-door-locked': 'The coin door is locked.',
  'still-tokens': 'You still have tokens.',
  'out-of-order': 'OUT OF ORDER · LOCKDOWN',
  'claw-empty': 'The claw machine is empty of anything you need.',
  'no-tokens': "Out of tokens. Oz kept spares in STARFALL's coin box.",
  'someone-else': 'Someone else is using that.',
  'claw-idle': 'Put a token in first.',
  lockdown: 'LOCKDOWN',
  'already-on': 'STARFALL already has a token.',
  busy: 'STARFALL is busy.',
  'wrong-password': 'DEV KIT: WRONG PASSWORD.',
  'not-yet': 'Not yet.',
  'already-turned': 'The keys are already turned.',
  'seat-taken': 'Someone is already on that stick.',
  'need-two': 'It takes two: one pilot on each stick.',
  'other-stick': "That's the other stick's job.",
  'already-compiled': 'Sector 8 is already loaded.',
  locked: 'Sealed. LOCKDOWN.',
  'cant-take': "You can't take that.",
  finished: 'GAME OVER · YOU WIN',
};

export function createMap(ctx) {
  registerSounds(audio);
  const { root, interactables, m, anchors } = buildWorld();
  const camera = ctx.camera;
  const CORE_X = m.coreDoor.position.x; // where the core door sits shut

  // ---------- Light: a sky-blue fill, and one straight-down light per floor for crisp shadows ----------
  root.add(new THREE.HemisphereLight('#e9e6ff', '#3b3f72', 1.7));
  const floorLight = (y, depth, color) => {
    const l = new THREE.DirectionalLight(color, 1.1);
    l.position.set(0.5, y, -3);
    l.target.position.set(0.5, y - 1, -3);
    l.castShadow = true;
    l.shadow.camera.up.set(0, 0, -1); // looking straight down
    Object.assign(l.shadow.camera, { left: -7, right: 7, top: 8, bottom: -8, near: 0.05, far: depth });
    l.shadow.mapSize.set(2048, 2048);
    l.shadow.bias = -0.0005;
    l.shadow.normalBias = 0.02;
    root.add(l, l.target);
    return l;
  };
  floorLight(3.1, 3.4, '#fff4d6'); // the arcade (and the core and stairs): stops under the lab floor
  floorLight(LF + 2.95, 3.1, '#fff4d6'); // the lab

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
  let first = true;
  let holding = null; // the key this player is holding turned
  let keysAsked = 0;
  let panelRefresh = null; // redraws the open panel when the room state changes
  let thinkUntil = 0; // until when MAXINE's tape reels spin
  let panelTimer = 0; // an interval some panels use (the claw's clock, the monitor)
  let seated = false; // in the STARFALL panel with a stick
  let zapAt = 0;
  let ended = 0;
  let clawDrop = 0; // the claw's drop animation (seconds left)
  let autoDropped = 0;
  const sounds = { arcade: null, hum: null, tune: null };
  const P = () => state?.puzzle;
  const me = () => ctx.selfId();
  const carrying = () => (state && me() ? heldBy(P(), me()) : null);
  const at = (obj) => obj.getWorldPosition(new THREE.Vector3());
  const play = (name, where, opts = {}) => audio.play(name, { position: where ? (Array.isArray(where) ? where : at(where)) : undefined, ...opts });
  const elapsed = () => (state?.startedAt ? ctx.hostNow() - state.startedAt : 0);

  // Before any room state (behind the lobby): everything where the game starts
  {
    const start = createPuzzle();
    for (const [id, mesh] of Object.entries(itemMeshes)) placeItem(id, mesh, start.items[id]);
    m.starfallTex.userData.redraw(start, 0);
    m.maxineTex.userData.redraw(start, 0);
    m.monitorTex.userData.redraw([], 0);
  }

  // ---------- Drawing the state ----------
  function apply(next) {
    const prev = state;
    state = next;
    const p = next.puzzle, q = prev?.puzzle;
    const changed = (k) => !q || JSON.stringify(q[k]) !== JSON.stringify(p[k]);
    if (q && JSON.stringify(q) !== JSON.stringify(p)) thinkUntil = clock.getElapsedTime() + 4; // MAXINE's reels spin while she thinks

    if (!p.stairs || !q?.stairs) m.stairDoor.userData.collider = !p.stairs; // (open, it turns solid again once it stops: see update)
    m.stairSign.visible = !p.stairs;
    m.coreDoor.userData.collider = p.lockdown;
    // MAXINE lights the marquees once the switch panel is on; all of them once the lockdown lifts
    m.marquees.forEach((mq, i) => {
      const lit = !p.lockdown || (p.switchPanel && CABINETS[i].lit);
      mq.material[4] = lit ? mq.userData.lit : mq.userData.dark;
    });
    m.switches.forEach((sw, i) => { sw.rotation.x = p.switches[i] === '1' ? -0.6 : 0.6; });
    m.switchKey.visible = p.switchPanel;
    m.coinKey.visible = p.coinDoor;
    for (const end of ['arcade', 'lab']) m[`tubeLamp-${end}`].material.color.set(p.tube ? '#39ff88' : '#ff6b6b');
    m.driveLights.forEach((l, i) => l.material.color.set(p.drive[i] ? diskById(p.drive[i]).color : '#333344'));
    if (changed('starfall') || changed('ship')) m.starfallTex.userData.redraw(p, clock.getElapsedTime());
    m.maxineTex.userData.redraw(p, clock.getElapsedTime());
    m.shutter.userData.collider = !p.won;
    for (const [id, mesh] of Object.entries(itemMeshes)) placeItem(id, mesh, p.items[id]);
    if (q) stateSounds(q, p);
    syncLoops(p);
    if (p.won && !q?.won) startEnding(Boolean(q));
    if (!p.keysTurned && seated) seated = false;
    first = false;
    panelRefresh?.();
  }

  function stateSounds(q, p) {
    if (!q.tube && p.tube) { play('p2-accept', m.maxine); ctx.toast('MAXINE: PLAYER TWO ACCEPTED · TUBE ONLINE', 4000); }
    if (!q.switchPanel && p.switchPanel) { play('p2-clunk', m.switchKey); ctx.toast('The switch panel hums · downstairs, some marquees light up', 4500); }
    if (!q.coinDoor && p.coinDoor) { play('p2-coin', m.coinDoor); ctx.toast('The coin door swings open · tokens!', 3000); }
    if (q.tokens < p.tokens && q.coinDoor) play('p2-coin', m.coinDoor, { rate: 0.9 });
    if (q.lockdown && !p.lockdown) {
      play('door-unlock', m.stairDoor, { volume: 1 });
      play('p2-accept', m.maxine, { rate: 0.8 });
      ctx.toast('LOCKDOWN LIFTED · the stairs and the Dark Core open · MAXINE ejects a disk', 5000);
    } else if (!q.stairs && p.stairs) {
      play('door-unlock', m.stairDoor, { volume: 1 });
      ctx.toast(p.stairsGaveWay ? 'MAXINE: PLAYER MISSING · OPENING THE STAIRS' : 'The stair door unlocks', 4500);
    }
    for (const end of ['arcade', 'lab']) {
      const place = `tube-${end}`;
      if (itemAt(q, place) !== itemAt(p, place) && itemAt(p, place)) { play('p2-whoosh', anchors[place]); m.capsule.userData.run = { to: end, t: 0 }; }
    }
    if (q.items['disk-music'] === null && p.items['disk-music'] !== null) { play('p2-prize', anchors['claw-chute']); ctx.toast('The claw grabs the MUSIC ◆ disk!', 4000); }
    if (!q.stars && p.stars) { play('p2-accept', m.devkit); ctx.toast('DEV KIT: ★ UNLOCKED · out slides the STARS disk', 4000); }
    if (q.starfall !== p.starfall && p.starfall === 'scores') play('p2-coin', m.starfallScreen);
    if (p.drive.length > q.drive.length) play('p2-clunk', anchors['disk-tray'], { rate: 1.5 });
    if (q.drive.length && !p.drive.length) { play('p2-error', m.maxine); ctx.toast('MAXINE: LOAD ERROR · NOT THE ORDER THEY WERE MADE · disks ejected', 4500); }
    if (!q.compiled && p.compiled) { play('p2-accept', m.maxine); ctx.toast('MAXINE: SECTOR 8 COMPILED · PLAYER ONE, PLAYER TWO: TURN YOUR KEYS', 6000); }
    if (!q.keysTurned && p.keysTurned) { play('p2-coin', m.starfallScreen); ctx.toast('STARFALL boots SECTOR 8 · one pilot on each stick', 5000); }
    if (q.zaps < p.zaps) play('p2-zap', ZAP_RETURN, { volume: 0.4 });
  }

  // Ongoing sounds: the arcade, MAXINE's servers, STARFALL's tune
  function syncLoops(p) {
    sounds.arcade ??= audio.emitter('p2-arcade', { position: [1.5, 1.4, -1.5], volume: 0.35, refDistance: 3 });
    sounds.hum ??= audio.emitter('p2-hum', { position: [-2, 1.2, -7], volume: 0.6, refDistance: 1.5 });
    const tuneOn = p.starfall !== 'lockdown';
    if (tuneOn && !sounds.tune) sounds.tune = audio.emitter('p2-tune', { position: [-4.0, 1.5, 0], volume: 0.55, refDistance: 1.6, bus: 'music' });
    if (!tuneOn && sounds.tune) { sounds.tune.stop(); sounds.tune = null; }
  }
  function stopLoops() { for (const k of Object.keys(sounds)) { sounds[k]?.stop(); sounds[k] = null; } }

  function startEnding(live) {
    ended = live ? 0.0001 : 30;
    if (live) play('p2-fanfare', m.starfallScreen, { volume: 1 });
    m.starfallTex.userData.redraw(P(), 0);
  }

  // Where an item is drawn: its place, someone's hands, or nowhere
  function placeItem(id, mesh, where) {
    mesh.visible = false;
    mesh.userData.reachable = false;
    mesh.rotation.set(0, 0, 0, 'XYZ');
    mesh.scale.setScalar(1);
    if (id === 'disk-music' && where === null) { // still in the claw machine: seen through the glass, out of reach
      mesh.userData.holder = null;
      const [x, y, z] = anchors['claw-prize'];
      mesh.position.set(x, y, z);
      mesh.rotation.set(-0.75, -Math.PI / 4, 0, 'YXZ'); // tilted up on top of a plush, its face to the side window
      mesh.scale.setScalar(1.4);
      mesh.visible = true;
      return;
    }
    if (!where || where === 'drive' || where === 'switch-panel' || where === 'coin-door') { mesh.userData.holder = null; return; }
    if (where.startsWith('p:')) { mesh.userData.holder = where.slice(2); mesh.visible = mesh.userData.holder !== me(); return; }
    mesh.userData.holder = null;
    const spot = anchors[where];
    if (!spot) return;
    mesh.position.set(...spot);
    if (where === 'disk-tray') mesh.position.x += (DISKS.findIndex((d) => d.id === ITEMS[id].disk) - 1.5) * 0.22;
    mesh.visible = true;
    mesh.userData.reachable = true;
  }

  // ---------- Every frame ----------
  const clock = new THREE.Clock();
  let slowTick = 0;
  function update(dt, s) {
    const t = clock.getElapsedTime();
    const p = s?.puzzle;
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
    // Doors
    const stairTarget = p?.stairs ? -1.6 : 0;
    m.stairPivot.rotation.y += (stairTarget - m.stairPivot.rotation.y) * Math.min(1, dt * 3);
    if (p?.stairs && m.stairPivot.rotation.y < -1.58) softSolids([m.stairDoor], () => ctx.emit?.('colliders-changed'));
    const coreTarget = p && !p.lockdown ? 0.97 : 0;
    m.coreDoor.position.x += (CORE_X + coreTarget - m.coreDoor.position.x) * Math.min(1, dt * 2.5);
    // At midnight it rolls right up into the wall above the opening (bottom edge at 2.65)
    m.shutter.position.y += ((p?.won ? 3.95 : 1.3) - m.shutter.position.y) * Math.min(1, dt * (p?.won ? 0.6 : 3));
    // The claw follows the state; a drop lowers it and lifts it again
    if (p) {
      const [cx, cz] = clawCell(p.claw.x, p.claw.z);
      m.claw.position.x += (cx - m.claw.position.x) * Math.min(1, dt * 8);
      m.claw.position.z += (cz - m.claw.position.z) * Math.min(1, dt * 8);
    }
    if (clawDrop > 0) clawDrop = Math.max(0, clawDrop - dt);
    const down = clawDrop > 0 ? Math.sin((1 - clawDrop / 1.2) * Math.PI) * 0.75 : 0;
    m.claw.position.y = 1.75 - down;
    // The cable runs from the head up to the rail (1.87), whatever the drop
    const cable = 1.87 - m.claw.position.y;
    m.clawCable.scale.y = cable;
    m.clawCable.position.y = cable / 2;
    for (const prong of m.clawProngs) prong.rotation.set(Math.sin(prong.userData.angle) * (clawDrop > 0.5 ? 0.6 : 0.2), 0, -Math.cos(prong.userData.angle) * (clawDrop > 0.5 ? 0.6 : 0.2));
    // The tube capsule whooshes between floors
    const run = m.capsule.userData.run;
    if (run) {
      run.t += dt / 0.8;
      m.capsule.visible = run.t < 1;
      const y0 = run.to === 'lab' ? 1.2 : LF + 1.2, y1 = run.to === 'lab' ? LF + 1.2 : 1.2;
      m.capsule.position.y = y0 + (y1 - y0) * Math.min(1, run.t);
      if (run.t >= 1) m.capsule.userData.run = null;
    }
    // Spinning reels and blinking lights
    if (p?.won || t < thinkUntil) for (const r of m.reels) r.rotation.y += dt * (p?.won ? 2.5 : 1.2);
    m.blinken.forEach((led, i) => led.material.color.copy(led.userData.color).multiplyScalar(Math.sin(t * (1.3 + (i % 5) * 0.7) + i) > 0.2 ? 1 : 0.2));
    for (const [i, led] of m.coreLeds.entries()) led.visible = Math.sin(t * (0.8 + (i % 7) * 0.5) + i * 1.7) > -0.3;
    // Slower: screens, clock, monitor
    slowTick += dt;
    if (slowTick > 0.25) {
      slowTick = 0;
      if (p && ['attract', 'credits'].includes(p.starfall)) m.starfallTex.userData.redraw(p, t);
      if (p && !p.tube) m.maxineTex.userData.redraw(p, t);
      m.monitorTex.userData.redraw(coreDots(), t);
      const text = s?.startedAt ? clockText(elapsed()) : '11:00 PM';
      if (m.clockTex.userData.text !== text) { m.clockTex.userData.text = text; m.clockTex.userData.redraw(text); }
    }
    if (ended) ended += dt;
    if (p) zapCheck(p);
    // Holding a key: let go when you walk away; check once both keys have been held long enough
    if (holding) {
      const target = holding === 'key-lab' ? m.switchKey : m.coinKey;
      if (at(target).distanceTo(camera.position) > HAND + 0.5) release();
      const [a, b] = [p?.holds['key-lab'], p?.holds['key-arcade']];
      if (a && b && a.id !== b.id && ctx.hostNow() - Math.max(a.since, b.since) >= KEYS_SECONDS * 1000 && t - keysAsked > 0.5) {
        keysAsked = t;
        ctx.request('keys-check');
      }
    }
  }
  // Stepping on a zap tile in the Dark Core sends you back to the door
  function zapCheck(p) {
    if (p.lockdown || !me()) return;
    const feet = camera.position.y - (ctx.isCrouching?.() ? 1.0 : EYE);
    if (feet > 1) return;
    const cell = coreCell(camera.position.x, camera.position.z);
    if (!cell || cell.kind !== 'z' || performance.now() - zapAt < 1500) return;
    zapAt = performance.now();
    play('p2-zap', null, { volume: 0.9 });
    ctx.teleport?.(ZAP_RETURN);
    ctx.toast('ZAP! MAXINE sends you back to the door', 2500);
    ctx.request('zap');
  }

  // Where everyone is in the Dark Core, for the security monitor
  function coreDots() {
    const out = [];
    for (const player of state?.players ?? []) {
      const pos = player.id === me() ? camera.position : ctx.others.get(player.id)?.mesh.position;
      if (!pos) continue;
      if (player.id === me() ? pos.y > 2.6 : pos.y > 1) continue;
      const cell = coreCell(pos.x, pos.z);
      if (!cell) continue;
      out.push({ c: cell.c + ((pos.x + 5) % 1), r: cell.r + ((pos.z + 10) % 1), color: playerColor(player) });
    }
    return out;
  }

  // ---------- What the crosshair says ----------
  function prompt(obj) {
    const p = P();
    if (!p) return '';
    const u = obj.userData;
    const held = carrying();
    switch (u.id) {
      case 'stair-door': return p.stairs ? '' : 'The stair door is sealed · LOCKDOWN';
      case 'core-door': return p.lockdown ? 'DARK CORE · sealed' : '';
      case 'cabinet': {
        const cab = CABINETS[u.cab];
        const lit = !p.lockdown || (p.switchPanel && cab.lit);
        return `${cab.name} · plaque: bought ${cab.year} · marquee ${lit ? 'lit' : 'dark'}`;
      }
      case 'starfall': return 'E · STARFALL';
      case 'stick':
        if (!p.keysTurned) return `${u.seat === 1 ? 'Player One' : 'Player Two'} stick`;
        return p.seats[u.seat] && p.seats[u.seat] !== me() ? 'Someone is on this stick' : `E · Take the ${u.seat === 1 ? 'left stick (Player One)' : 'right stick (Player Two)'}`;
      case 'side-art': return 'E · Look at the side art';
      case 'coin-door':
        if (p.compiled && !p.keysTurned) return holding === 'key-arcade' ? 'Holding the key turned · keep holding' : 'Hold E · Turn the coin-door key';
        if (!p.coinDoor) return held === 'coin-key' ? 'E · Unlock the coin door' : 'The coin door is locked · STARFALL · COIN DOOR';
        return p.tokens > 0 ? `Coin box · ${p.tokens} token${p.tokens === 1 ? '' : 's'} left` : 'E · Grab more tokens from the coin box';
      case 'letter': return "E · Read Oz's letter";
      case 'claw': return 'E · Claw-O-Matic';
      case 'lost-found': return 'A lost-and-found box';
      case 'counter': return p.items['switch-key'] === 'lost-found' ? 'The prize counter · something glints underneath' : 'The prize counter';
      case 'notebook': return "E · Read Oz's notebook";
      case 'help': return 'E · HELP.EXE (hints)';
      case 'tube': {
        const here = itemAt(p, `tube-${u.end}`);
        if (!p.tube) return 'Ticket tube · no power';
        if (held) return here ? 'The tube station is full' : `E · Send the ${itemName(held)} ${u.end === 'arcade' ? 'up' : 'down'} the tube`;
        return here ? `E · Take the ${itemName(here)} out of the tube` : 'Ticket tube · empty';
      }
      case 'shutter': return p.won ? '' : 'The front shutter · locked until closing time';
      case 'clock': return `The clock says ${state.startedAt ? clockText(elapsed()) : '11:00 PM'}`;
      case 'maxine': return p.tube ? 'E · MAXINE' : 'E · Draw Player Two';
      case 'switch-panel':
        if (p.compiled && !p.keysTurned) return holding === 'key-lab' ? 'Holding the key turned · keep holding' : 'Hold E · Turn the switch key';
        if (!p.switchPanel) return held === 'switch-key' ? 'E · Put the switch key in' : 'Switch panel · locked · MAXINE · SWITCHES';
        return p.lockdown ? 'E · Set the switches' : 'Switch panel';
      case 'drive':
        if (held && ITEMS[held].disk) return `E · Load the ${itemName(held)}`;
        return `Disk drive · ${p.drive.length} of 4 loaded`;
      case 'disk-tray': return held && ITEMS[held].disk ? `E · Put the ${itemName(held)} in the tray` : 'Disk tray';
      case 'printout': return "E · Read MAXINE's printout";
      case 'sketch': return "E · Look at Dot's sketch";
      case 'wiring': return 'E · Read the wiring chart';
      case 'devkit': return 'E · DEV KIT';
      case 'monitor': return 'E · Security monitor';
      case 'poster': return 'E · Look at the poster';
      case 'item': {
        if (!u.reachable) return '';
        const where = p.items[u.item];
        if (where === 'lost-found' && camera.position.y > 1.25) return 'Something glints under the counter · crouch (C) to reach it';
        if (where === 'shelf-top' && camera.position.y < LF + 2.0) return '';
        if (where === 'core-pedestal' && p.lockdown) return '';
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
      if (mine && !['keep-holding', 'need-two', 'wrong-sprite'].includes(res.reason)) {
        ctx.toast(REASONS[res.reason] ?? "That didn't work.");
        if (['wrong-switches', 'wrong-password', 'no-tokens'].includes(res.reason)) play('p2-error', null, { volume: 0.6 });
      }
      return;
    }
    switch (action) {
      case 'claw-move': play('p2-claw', m.claw, { volume: 0.5 }); break;
      case 'claw-drop':
        clawDrop = 1.2;
        play('p2-drop', m.claw);
        if (!res.won && mine) setTimeout(() => ctx.toast('The claw grabs a plush… and drops it.', 2500), 900);
        break;
      case 'claw-start': case 'starfall-token': play('p2-coin', action === 'claw-start' ? m.claw : m.starfallScreen); break;
      case 'fly':
        if (res.crash) { play('p2-crash', m.starfallScreen); if (mine || seated) ctx.toast(res.gameOver ? 'GAME OVER · FREE PLAY · back to the start' : 'CRASH! Back to the last star', 2000); }
        else play('p2-step', m.starfallScreen, { volume: 0.6, rate: res.checkpoint ? 1.5 : 1 });
        break;
      case 'hint': {
        const h = hintPuzzle(res.puzzle);
        if (!mine && h) ctx.toast(`HELP.EXE · ${h.name}: ${h.hints[res.level - 1]}`, 9000);
        play('p2-blip', null, { volume: 0.4 });
        break;
      }
      case 'take': case 'put-back': if (mine) play('key-pickup', null, { volume: 0.5 }); break;
      case 'put': if (mine && payload.place === 'drive' && res.ok && !res.ejected) play('p2-clunk', anchors['disk-tray'], { rate: 1.5 }); break;
    }
  }

  function interact(obj) {
    const p = P();
    if (!p) return;
    const u = obj.userData;
    const held = carrying();
    switch (u.id) {
      case 'stair-door': if (!p.stairs) { play('door-rattle', m.stairDoor); ctx.toast('Sealed. The little screen on it says LOCKDOWN.'); } return;
      case 'core-door': if (p.lockdown) { play('p2-error', m.coreDoor, { volume: 0.5 }); ctx.toast('DARK CORE · SEALED'); } return;
      case 'cabinet': {
        const cab = CABINETS[u.cab];
        play('p2-blip', obj, { volume: 0.4, rate: 0.7 + u.cab * 0.08 });
        return ctx.toast(`${cab.name} · BOUGHT ${cab.year}`, 2500);
      }
      case 'starfall': return openStarfall();
      case 'stick':
        if (p.keysTurned && !p.won) return openStarfall(u.seat);
        return openStarfall();
      case 'side-art': return openPicture('STARFALL · side art', (g, w, h) => drawSideArt(g, w, h), 112, 200, 'Player One\'s ship, nose to the right. Player Two\'s sticker has been peeled off.');
      case 'coin-door':
        if (p.compiled && !p.keysTurned) return holdKey('key-arcade');
        if (!p.coinDoor) return held === 'coin-key' ? act('put', { place: 'coin-door' }) : ctx.toast('Locked. A little keyhole marked STARFALL · COIN DOOR.');
        if (p.tokens <= 0) return act('refill').then((r) => { if (r.ok) ctx.toast(`Oz's spare tokens: ${r.tokens} more`); });
        return ctx.toast(`${p.tokens} token${p.tokens === 1 ? '' : 's'} left in the coin box.`);
      case 'letter': return readStory("Oz's letter", STORY.letter);
      case 'claw': return openClaw();
      case 'lost-found': return ctx.toast('Gloves, a yo-yo, three odd socks…');
      case 'counter': return ctx.toast(p.items['switch-key'] === 'lost-found' ? 'Something glints in the lost-and-found box underneath. Crouch (C).' : 'Prizes for tickets. Nothing you need.');
      case 'notebook': return readNotebook();
      case 'help': return openHelp();
      case 'tube': {
        const here = itemAt(p, `tube-${u.end}`);
        if (held) return act('put', { place: `tube-${u.end}` });
        if (here) return act('take', { item: here });
        return ctx.toast(p.tube ? 'The tube is empty.' : 'No power. The lamp is red.');
      }
      case 'shutter': play('door-rattle', m.shutter); return ctx.toast('Locked. MAXINE opens it at closing time.');
      case 'clock': return ctx.toast(`${state.startedAt ? clockText(elapsed()) : '11:00 PM'} · the Palace closes at midnight`);
      case 'maxine': return p.tube ? openMaxine() : openSprite();
      case 'switch-panel':
        if (p.compiled && !p.keysTurned) return holdKey('key-lab');
        if (!p.switchPanel) return held === 'switch-key' ? act('put', { place: 'switch-panel' }) : ctx.toast('Locked. A little keyhole marked MAXINE · SWITCHES.');
        if (p.lockdown) return openSwitches();
        return ctx.toast('LOCKDOWN LIFTED. The switches did their job.');
      case 'drive':
        if (held && ITEMS[held].disk) return act('put', { place: 'drive' });
        return ctx.toast(p.compiled ? 'SECTOR 8 is loaded.' : 'MAXINE: LOAD THE DISKS IN THE ORDER THEY WERE MADE.');
      case 'disk-tray':
        if (held && ITEMS[held].disk) return act('put', { place: 'disk-tray' });
        return ctx.toast(itemsAt(p, 'disk-tray').length ? 'Take a disk from the tray.' : 'The disk tray is empty.');
      case 'printout': return readStory("MAXINE's printout", STORY.printout, true);
      case 'sketch': return readNote(NOTES.sketch);
      case 'wiring': return readNote(NOTES.wiring);
      case 'devkit': return openDevkit();
      case 'monitor': return openMonitor();
      case 'poster': return openPoster();
      case 'item': {
        if (!u.reachable) return;
        const where = p.items[u.item];
        if (where === 'lost-found' && camera.position.y > 1.25) return ctx.toast("You can't reach under there standing up. Crouch (C).");
        if (where === 'shelf-top' && camera.position.y < LF + 2.0) return ctx.toast("It's too high. Climb on something?");
        return act('take', { item: u.item });
      }
    }
  }

  function holdKey(target) {
    return ctx.request('hold-start', { target }).then((res) => {
      if (res.ok) { holding = target; play('p2-clunk', target === 'key-lab' ? m.switchKey : m.coinKey, { volume: 0.5, rate: 1.6 }); }
      else ctx.toast(REASONS[res.reason] ?? "It won't turn.");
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
    clearInterval(panelTimer);
    ctx.openPanel({ title, build, onKey, wide, onClose: () => { panelRefresh = null; clearInterval(panelTimer); onClose?.(); } });
  };
  // A pixel canvas shown big with hard edges
  const pixelCanvas = (w, h2, draw) => {
    const c = h('canvas', { width: w, height: h2, style: 'width:100%;image-rendering:pixelated;display:block' });
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    const redraw = (...args) => draw(g, w, h2, ...args);
    redraw();
    c.redraw = redraw;
    return c;
  };

  function readNote(note) { open(note.title, (b) => b.append(h('div', { class: 'paper', textContent: note.text }))); }
  function readStory(title, lines, screen = false) {
    open(title, (b) => b.append(screen ? h('div', { class: 'screen-text', textContent: lines.join('\n\n') }) : h('div', { class: 'paper', textContent: lines.join('\n\n') })));
  }
  function readNotebook() {
    open(NOTES.notebook.title, (b) => {
      b.append(h('p', { textContent: 'Four loose pages, tucked in any old how:' }));
      for (const page of NOTES.notebook.pages) b.append(h('div', { class: 'paper', textContent: page }));
    });
  }
  function openPicture(title, draw, w, h2, caption) {
    open(title, (b) => {
      const c = pixelCanvas(w, h2, draw);
      c.style.cssText = 'height:min(60vh,520px);width:auto;margin:0 auto;image-rendering:pixelated;display:block';
      b.append(c);
      if (caption) b.append(h('p', { textContent: caption }));
    });
  }
  function openPoster() {
    open(NOTES.poster.title, (b) => {
      const c = pixelCanvas(96, 172, drawPoster);
      c.style.cssText = 'height:min(48vh,440px);width:auto;margin:0 auto;image-rendering:pixelated;display:block';
      b.append(c, h('p', { textContent: NOTES.poster.text }));
      b.append(h('div', { class: 'paper', textContent: Object.keys(PILOTS).sort().map((who) => { const d = diskById(PILOTS[who]); return `${who} · ${d.symbol} ${d.name} squad`; }).join('\n') }));
    });
  }

  // MAXINE: the sprite editor (Act 1)
  function openSprite() {
    let paint = () => {};
    const bits = ctx.draft('sprite', () => [...(P().sprite ?? BLANK_SPRITE)], () => paint());
    const said = ctx.draft('sprite-note', { text: 'Click squares to fill them in.' }, () => paint());
    open('MAXINE · DRAW PLAYER TWO', (b) => {
      b.append(h('div', { class: 'screen-text', textContent: 'LOCKDOWN. INSERT PLAYER TWO.\nDRAW PLAYER TWO\'S SHIP, THEN SEND IT.' }));
      const grid = h('div', { style: `display:grid;grid-template-columns:repeat(${SPRITE_SIZE},34px);gap:3px;justify-content:center;background:#0b1a16;padding:10px` });
      const cells = bits.v.map((v, i) => {
        const cell = h('button', { type: 'button', title: `row ${Math.floor(i / SPRITE_SIZE) + 1}, column ${(i % SPRITE_SIZE) + 1}`, style: 'width:34px;height:34px;padding:0;margin:0;box-shadow:none;border-radius:0', on: { click: () => { bits.set({ [i]: bits.v[i] === '1' ? '0' : '1' }); play('p2-blip', null, { volume: 0.25, rate: bits.v[i] === '1' ? 1.2 : 0.8 }); } } });
        grid.append(cell);
        return cell;
      });
      const result = h('p', { class: 'note' });
      paint = () => { const on = bits.v; cells.forEach((c, i) => { c.style.background = on[i] === '1' ? '#7dffb0' : '#0f2a20'; }); result.textContent = said.v.text; };
      paint();
      panelRefresh = () => { if (P().tube) ctx.closePanel(); };
      b.append(grid, h('div', { class: 'row-buttons' },
        h('button', { type: 'button', textContent: 'Clear', on: { click: () => bits.set([...BLANK_SPRITE]) } }),
        h('button', { type: 'button', class: 'primary', textContent: 'Send to MAXINE', on: { click: async () => {
          const res = await act('sprite', { bits: bits.v.join('') });
          if (res.ok) ctx.closePanel();
          else if (res.reason === 'wrong-sprite') { play('p2-error', m.maxine, { volume: 0.7 }); said.set({ text: `MAXINE: THAT IS NOT PLAYER TWO. (${res.wrong} square${res.wrong === 1 ? '' : 's'} off)` }); }
        } } })), result);
    });
  }
  function openMaxine() {
    open('MAXINE', (b) => {
      const c = pixelCanvas(160, 96, (g, w, hh) => drawMaxineSafe(g, w, hh));
      b.append(c);
      panelRefresh = () => c.redraw();
    });
  }
  const drawMaxineSafe = (g, w, hh) => { m.maxineTex.userData.redraw(P(), clock.getElapsedTime()); g.drawImage(m.maxineTex.userData.canvas, 0, 0, w, hh); };

  function openSwitches() {
    let draw = () => {};
    const bits = ctx.draft('switches', () => [...P().switches], () => draw());
    const flip = (i) => { bits.set({ [i]: bits.v[i] === '1' ? '0' : '1' }); play('p2-blip', null, { volume: 0.3 }); };
    const send = () => act('set-switches', { bits: bits.v.join('') }).then((r) => { if (r.ok) ctx.closePanel(); });
    open('MAXINE · SWITCH PANEL', (b) => {
      b.append(h('p', { textContent: 'Eight toggle switches, numbered 1 to 8 from the left.' }));
      const row = h('div', { class: 'row-buttons' });
      draw = () => row.replaceChildren(...bits.v.map((v, i) => h('button', { type: 'button', class: v === '1' ? 'primary' : '', style: 'min-width:58px', on: { click: () => flip(i) } },
        `${i + 1}`, h('br'), v === '1' ? 'UP' : 'down')));
      draw();
      b.append(row, h('button', { type: 'button', class: 'primary', textContent: 'ENTER', on: { click: send } }),
        h('p', { class: 'note', textContent: 'Keys 1 to 8 flip the switches · Enter sends them' }));
      panelRefresh = () => { if (!P().lockdown) ctx.closePanel(); };
    }, { onKey: (e) => {
      const i = Number(e.key) - 1;
      if (i >= 0 && i < 8) { e.preventDefault(); flip(i); }
      if (e.key === 'Enter') { e.preventDefault(); send(); }
    } });
  }

  function openDevkit() {
    const p = P();
    open('DEV KIT', (b) => {
      if (p.lockdown) { b.append(h('div', { class: 'screen-text', textContent: 'LOCKDOWN.\nDEV KIT OFFLINE.' })); return; }
      if (p.stars) { b.append(h('div', { class: 'screen-text', textContent: '★ UNLOCKED.\nSTARS DISK EJECTED.' })); return; }
      const input = h('input', { type: 'text', maxLength: 8, placeholder: '_____', autocomplete: 'off', spellcheck: false, style: 'text-transform:uppercase;text-align:center;letter-spacing:8px' });
      ctx.draft('devkit', { word: '' }).bind(input, 'word');
      const send = () => act('password', { word: input.value }).then((r) => { if (r.ok) ctx.closePanel(); else input.select(); });
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); send(); } });
      b.append(h('div', { class: 'screen-text', textContent: `SECTOR 8 · STARS DISK\n${DEVKIT_PROMPT}\nPASSWORD:` }), input,
        h('button', { type: 'button', class: 'primary', textContent: 'ENTER', on: { click: send } }));
      setTimeout(() => input.focus(), 30);
      panelRefresh = () => { if (P().stars) ctx.closePanel(); };
    });
  }

  function openMonitor() {
    open('Security monitor · Dark Core', (b) => {
      const c = pixelCanvas(96, 80, (g, w, hh) => drawMonitor(g, w, hh, coreDots(), clock.getElapsedTime()));
      c.style.cssText = 'width:min(100%,520px);margin:0 auto;image-rendering:pixelated;display:block';
      b.append(c, h('p', { textContent: 'MAXINE\'s camera looks down on the server maze: racks in green, zap tiles in red, the LIVES disk on its pedestal, and a dot for everyone inside. The door is at the bottom.' }));
      panelTimer = setInterval(() => c.redraw(), 150);
    }, { wide: false });
  }

  // The claw machine
  function openClaw() {
    open('Claw-O-Matic', (b) => {
      const info = h('div', { class: 'screen-text' });
      const front = pixelCanvas(96, 72, (g, w, hh) => drawClawFront(g, w, hh, P().claw));
      front.style.cssText = 'width:min(100%,360px);margin:0 auto;image-rendering:pixelated;display:block';
      const controls = h('div', { class: 'row-buttons' },
        h('button', { type: 'button', textContent: '◀', title: 'left (A)', on: { click: () => move(-1, 0) } }),
        h('button', { type: 'button', textContent: '▲ in', title: 'in, away from you (W)', on: { click: () => move(0, 1) } }),
        h('button', { type: 'button', textContent: '▼ out', title: 'out, toward you (S)', on: { click: () => move(0, -1) } }),
        h('button', { type: 'button', textContent: '▶', title: 'right (D)', on: { click: () => move(1, 0) } }),
      );
      const drop = h('button', { type: 'button', class: 'primary', textContent: 'DROP', on: { click: () => doDrop() } });
      const start = h('button', { type: 'button', class: 'primary', textContent: 'Insert a token', on: { click: () => act('claw-start') } });
      b.append(h('div', { class: 'paper', textContent: NOTES.claw.text }), info, front, controls, drop, start,
        h('p', { class: 'note', textContent: 'A D move left and right · W S move in and out · Space drops' }));
      const draw = () => {
        const p = P();
        const mine = clawActive(p, ctx.hostNow()) && p.claw.by === me();
        const busy = clawActive(p, ctx.hostNow()) && p.claw.by !== me();
        const left = Math.max(0, Math.ceil((p.claw.until - ctx.hostNow()) / 1000));
        info.textContent = p.items['disk-music'] !== null ? 'YOU WON THE MUSIC ◆ DISK!' : mine ? `TIME ${left}` : busy ? 'SOMEONE ELSE IS PLAYING' : p.lockdown ? 'OUT OF ORDER · LOCKDOWN' : `TOKENS: ${p.tokens}`;
        controls.hidden = drop.hidden = !mine;
        start.hidden = mine || busy || p.items['disk-music'] !== null || p.lockdown;
        front.redraw();
        // Time's up: the claw drops by itself
        if (p.claw.by === me() && p.claw.until > 0 && ctx.hostNow() > p.claw.until && autoDropped !== p.claw.until) { autoDropped = p.claw.until; doDrop(); }
      };
      draw();
      panelRefresh = draw;
      panelTimer = setInterval(draw, 250);
    }, { onKey: (e) => {
      const d = { KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0], KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1] }[e.code];
      if (d) { e.preventDefault(); move(...d); }
      if (e.code === 'Space' || e.key === 'Enter') { e.preventDefault(); doDrop(); }
    } });
    function move(dx, dz) { if (P().claw.by === me()) act('claw-move', { dx, dz }); }
    function doDrop() { if (P().claw.by === me()) act('claw-drop'); }
  }

  // STARFALL: lockdown screen, attract mode, high scores, and Sector 8 with two sticks
  function openStarfall(seat = 0) {
    const p0 = P();
    if (seat && p0.keysTurned && !p0.won) act('seat', { seat }).then((r) => { if (r.ok) seated = true; });
    open('STARFALL', (b) => {
      const screen = pixelCanvas(128, 96, (g, w, hh) => drawStarfall(g, w, hh, P(), clock.getElapsedTime()));
      screen.style.cssText = 'width:min(100%,560px);margin:0 auto;image-rendering:pixelated;display:block';
      const body = h('div', { style: 'display:flex;flex-direction:column;gap:8px' });
      b.append(screen, body);
      const draw = () => {
        const p = P();
        screen.redraw();
        const kids = [];
        if (p.starfall === 'lockdown') kids.push(h('p', { textContent: 'LOCKDOWN · INSERT PLAYER TWO. The coin slot is shut.' }));
        else if (p.starfall === 'attract') kids.push(h('button', { type: 'button', class: 'primary', textContent: `Insert a token (${p.tokens} left)`, on: { click: () => act('starfall-token') } }));
        else if (p.starfall === 'scores') kids.push(h('div', { class: 'screen-text', textContent: `HIGH SCORES\n${HIGH_SCORES.map(([who, score], i) => `${String(i + 1).padStart(2, ' ')}  ${who}  ${String(score).padStart(6, '0')}`).join('\n')}` }));
        else if (p.starfall === 'sector8') {
          const mySeat = p.seats[1] === me() ? 1 : p.seats[2] === me() ? 2 : 0;
          const name = (s) => state.players.find((x) => x.id === p.seats[s])?.name ?? 'empty';
          kids.push(h('p', { textContent: `Left stick (Player One, ← →): ${name(1)} · Right stick (Player Two, ↑ ↓): ${name(2)}` }));
          if (!mySeat) kids.push(h('div', { class: 'row-buttons' },
            h('button', { type: 'button', textContent: 'Take the left stick', disabled: Boolean(p.seats[1]), on: { click: () => act('seat', { seat: 1 }).then((r) => { if (r.ok) seated = true; }) } }),
            h('button', { type: 'button', textContent: 'Take the right stick', disabled: Boolean(p.seats[2]), on: { click: () => act('seat', { seat: 2 }).then((r) => { if (r.ok) seated = true; }) } })));
          else {
            const btn = (label, dir) => h('button', { type: 'button', textContent: label, on: { click: () => act('fly', { dir }) } });
            kids.push(h('div', { class: 'row-buttons' }, mySeat === 1 ? [btn('◀ left', 'left'), btn('right ▶', 'right')] : [btn('▲ up', 'up'), btn('▼ down', 'down')]));
            kids.push(h('p', { class: 'note', textContent: mySeat === 1 ? 'You steer left and right: A D or ← →. Call out what you need!' : 'You steer up and down: W S or ↑ ↓. Call out what you need!' }));
          }
        } else kids.push(h('div', { class: 'screen-text', textContent: 'SECTOR 8 CLEARED.\nFOR DOT, MY PLAYER TWO. · OZ' }));
        body.replaceChildren(...kids);
      };
      draw();
      panelRefresh = draw;
      panelTimer = setInterval(() => screen.redraw(), 250);
    }, {
      wide: false,
      onKey: (e) => {
        const p = P();
        if (p.starfall !== 'sector8') return;
        const dir = { KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down' }[e.code];
        if (!dir || e.repeat) return;
        e.preventDefault();
        act('fly', { dir });
      },
      onClose: () => { if (seated) { seated = false; ctx.request('unseat'); } },
    });
  }

  function openHelp() {
    play('p2-blip', null, { volume: 0.4 });
    open('HELP.EXE', (b) => {
      const body = h('div', { class: 'list' });
      const said = ctx.draft('help', { text: 'MAXINE HELP SYSTEM. PICK WHAT YOU ARE STUCK ON.\n(HINTS ARE FREE. THE END CARD COUNTS THEM.)' }, () => { out.textContent = said.v.text; });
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

  // R: look closely at what you carry
  function read(id) {
    if (!id) return ctx.toast('Your hands are empty.');
    const item = ITEMS[id];
    if (item.disk) {
      const d = diskById(item.disk);
      return open(item.name, (b) => b.append(h('div', { class: 'paper', textContent: `A 3½-inch floppy disk with a ${d.name} label in ${d.symbol} colors.\nHandwritten on it: SECTOR 8 · ${d.name}` })));
    }
    return open(item.name, (b) => b.append(h('div', { class: 'paper', textContent: item.note ?? item.name })));
  }

  // ---------- The carryable things ----------
  function makeItem(id) {
    const g = new THREE.Group();
    const s = (geo, color, pos) => { const o = new THREE.Mesh(geo, lambert(color)); o.position.set(...pos); o.castShadow = true; g.add(o); return o; };
    const item = ITEMS[id];
    if (item.disk) {
      const d = diskById(item.disk);
      s(new THREE.BoxGeometry(0.12, 0.01, 0.12), d.color, [0, 0.005, 0]);
      s(new THREE.BoxGeometry(0.06, 0.016, 0.035), '#8d99ae', [0, 0.008, -0.04]);
      s(new THREE.BoxGeometry(0.09, 0.016, 0.05), '#fdf0d5', [0, 0.008, 0.03]);
    } else {
      const tag = id === 'switch-key' ? '#7b5cff' : '#ff6b6b';
      s(new THREE.BoxGeometry(0.03, 0.012, 0.09), id === 'switch-key' ? '#c9d2e6' : '#ffd23f', [0, 0.006, 0]);
      s(new THREE.BoxGeometry(0.05, 0.012, 0.03), id === 'switch-key' ? '#c9d2e6' : '#ffd23f', [0, 0.006, -0.05]);
      s(new THREE.BoxGeometry(0.07, 0.008, 0.05), tag, [0, 0.004, 0.07]);
    }
    // A slightly bigger invisible box makes small things easy to aim at
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.2), basic('#000000', { visible: false }));
    hit.position.y = 0.03;
    g.add(hit);
    return g;
  }

  // ---------- Map object ----------
  return {
    root,
    background: '#1b1e34',
    bounds: [],
    interactables,
    named: { door: m.stairDoor, hatch: m.coinDoor },
    lobbyView: { position: [3.2, 1.7, 2.6], lookAt: [-3.5, 1.3, -0.8] },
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
      if (p.won) status = 'MIDNIGHT · SECTOR 8 CLEARED';
      else if (!s.startedAt) status = 'WAITING FOR PLAYER TWO';
      else {
        const ms = Math.max(0, hostNow - s.startedAt);
        status = ms >= CLOCK_MINUTES * 60000 ? `${clockText(ms)} · MIDNIGHT WAITS FOR YOU` : clockText(ms);
      }
      const held = carrying();
      const holdingText = held ? `Carrying <b>${escape(itemName(held))}</b> · <kbd>R</kbd> look · <kbd>Q</kbd> put back` : holding ? 'Holding the key turned… (keep E held)' : '';
      return { status, holding: holdingText };
    },
    heldBy: (s, id) => (id === me() ? itemMeshes[heldBy(s.puzzle, id)] : null), // (everybody else's is drawn by placeItem)
    playerTag: (pl) => {
      const p = state?.puzzle;
      if (!p) return '';
      const held = heldBy(p, pl.id);
      const seat = p.seats[1] === pl.id ? ' · 1P' : p.seats[2] === pl.id ? ' · 2P' : '';
      return `${held ? ` · ${itemName(held)}` : ''}${seat}`;
    },
    ending(s) {
      const secs = Math.round((s.escapedAt - s.startedAt) / 1000);
      const n = s.puzzle.hintCount;
      return {
        title: 'Sector 8 cleared!',
        lines: [
          'The ship flies through the 8 gate. STARFALL plays a credit nobody has seen before: FOR DOT, MY PLAYER TWO. · OZ',
          { text: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, stat: true },
          n ? `${n} hint${n === 1 ? '' : 's'} from HELP.EXE` : 'No hints: a perfect run',
          'MAXINE: GOODNIGHT, PLAYER TWO. The shutter rolls up onto Dial Street at midnight.',
        ],
        delay: 4500,
      };
    },
    dispose() {
      stopLoops();
      clearInterval(panelTimer);
      root.traverse((o) => { o.geometry?.dispose(); });
    },
  };
}

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
