// Golden Hour, the players' side: draws the apartment from the room state, turns aiming and E
// into actions for the host (rules.js), opens the close-up panels, and plays the map's
// sounds. The design is design/maps/01-golden-hour.md.
import * as THREE from 'three';
import { audio } from '../../audio.js';
import { buildWorld, ROOF } from './world.js';
import { createBiscuit } from './biscuit.js';
import { registerSounds } from './sounds.js';
import { softSolids } from '../../drop.js';
import { drawSongbookPage, polaroidTexture, sleeveTexture } from './textures.js';
import {
  DISCS, PARTS, SPEEDS, ITEMS, RECORDS, NOTES, STORY, CROSSWORD, MUSIC_BOX, DUET_SECONDS,
  recordById, itemName, hintPuzzle,
} from './data.js';
import { INTRO } from './intro.js';
import { heldBy, hatchContents, roofOpen, signalStrength, availableHints, createPuzzle } from './rules.js';

const SUN_MINUTES = 60; // the sun takes this long to reach the sea; then it waits
const HAND = 2.5; // how far you can reach (m)

const REASONS = {
  'hands-full': 'Your hands are full. Q puts back what you carry.',
  'hatch-locked': "The hatch is locked from the booth side.",
  'hatch-full': 'There is already something in the hatch.',
  'biscuit-on-case': 'Biscuit is asleep on the case.',
  'cover-locked': 'The cover is locked.',
  'wrong-item': "That doesn't go there.",
  'wrong-slot': "That tape has a different color and shape. Try another slot.",
  'player-busy': 'There is already a record on.',
  'biscuit-busy': 'Biscuit is busy.',
  'loft-closed': "You can't get up there yet.",
  'nothing-to-wind': 'Nothing to wind.',
  'someone-else': 'Someone else has that one.',
  'hatch-latched': 'The roof hatch is latched shut.',
  'hatch-shut': 'Someone has to hold the hatch open first.',
  'already-open': "It's already open.",
  'not-on-roof': 'The transmitter needs the roof hatch open.',
  'no-mix': 'Nothing to broadcast yet: the track is not mixed.',
  static: 'Just static. Wrong frequency?',
  'weak-signal': 'The signal is too weak. Where is the aerial pointing?',
  'empty-hands': "You're not carrying anything.",
  finished: "You're on air!",
};

export function createMap(ctx) {
  registerSounds(audio);
  const { root, interactables, m, anchors } = buildWorld();
  const camera = ctx.camera;

  // ---------- Light ----------
  root.add(new THREE.HemisphereLight('#d9c9ff', '#ffb08f', 1.4));
  const sun = new THREE.DirectionalLight('#ffb070', 3.0);
  sun.position.set(-14, 6, 0.5);
  sun.target.position.set(2, 0.8, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 40 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03; // no shadow acne (shimmering stripes), even with the sun this low
  root.add(sun, sun.target);
  const loungeLamp = new THREE.PointLight('#ffcf8a', 5, 9); // well below the ceiling, or it burns a white spot into it
  loungeLamp.position.set(0, 1.9, 0.6);
  const boothLamp = new THREE.PointLight('#ffb3d9', 4, 6);
  boothLamp.position.set(6.4, 2.0, 0);
  root.add(loungeLamp, boothLamp);

  // ---------- Biscuit ----------
  const biscuit = createBiscuit();
  root.add(biscuit.group);
  biscuit.group.traverse((o) => { if (o.isMesh) o.userData.part = true; });
  biscuit.group.userData.id = 'biscuit';
  interactables.push(biscuit.group);
  const BISCUIT_SPOTS = {
    sofa: { position: [-0.7, 0.57, 3.42], yaw: Math.PI / 2, pose: 'sleep' },
    playing: { position: [0.4, 0.02, 0.7], yaw: -0.6, pose: 'play' },
    'bass-case': { position: [3.25, 0.42, -3.35], yaw: Math.PI / 2, pose: 'sleep' },
    window: { position: [-3.84, 0.68, 1.7], yaw: -Math.PI / 2, pose: 'sit' },
    roof: { position: [5.9, ROOF, 1.3], yaw: -Math.PI / 2, pose: 'sit' },
  };

  // ---------- Things you carry ----------
  const itemMeshes = {};
  for (const id of Object.keys(ITEMS)) {
    const mesh = makeItem(id);
    Object.assign(mesh.userData, { id: 'item', item: id });
    root.add(mesh);
    interactables.push(mesh);
    itemMeshes[id] = mesh;
    if (id.startsWith('record:')) mesh.userData.hold = [0, Math.PI, 0]; // the side with the title toward you
  }

  // ---------- State ----------
  let state = null; // last room state
  let first = true;
  let holding = null; // the hold-E target this player is holding
  let duetAsked = 0;
  let panelRefresh = null; // redraws the open panel when the state changes
  let ended = 0; // seconds since going on air
  const sounds = { stems: new Map(), stemKey: '', record: null, recordKey: '', purr: null, musicBox: null, clock: null, mix: null, staticHiss: null };
  const P = () => state?.puzzle;
  const me = () => ctx.selfId();
  const carrying = () => (state && me() ? heldBy(P(), me()) : null);
  const at = (obj) => obj.getWorldPosition(new THREE.Vector3());
  const play = (name, where, opts = {}) => audio.play(name, { position: where ? (Array.isArray(where) ? where : at(where)) : undefined, ...opts });

  // Before any room state (behind the lobby): everything where the game starts
  {
    const start = createPuzzle();
    for (const [id, mesh] of Object.entries(itemMeshes)) placeItem(id, mesh, start.items[id]);
    m.discs.forEach((d, i) => d.rotation.set(0, Math.PI / 2, -(start.discs[i] * Math.PI) / 4));
    m.projectionTex.userData.redraw(start.discs, false);
    biscuit.place(BISCUIT_SPOTS.sofa);
    m.trapdoorOpen.visible = m.roofLidOpen.visible = m.musicBox.visible = m.pawPrints.visible = false;
  }

  // ---------- Drawing the state ----------
  function apply(next) {
    const prev = state;
    state = next;
    const p = next.puzzle, q = prev?.puzzle;
    const changed = (k) => !q || JSON.stringify(q[k]) !== JSON.stringify(p[k]);

    if (changed('discs') || changed('suncatcher')) {
      m.discs.forEach((d, i) => d.rotation.set(0, Math.PI / 2, -(p.discs[i] * Math.PI) / 4));
      m.projectionTex.userData.redraw(p.discs, p.suncatcher);
    }
    m.hatchLockLight.material.color.set(p.hatchOpen ? '#7cf2d6' : '#ff7eb6').multiplyScalar(2);
    if (!p.boothDoor || !q?.boothDoor) m.door.userData.collider = !p.boothDoor; // (open, it turns solid again once it stops: see update)
    m.trapdoor.visible = !p.trapdoor;
    m.trapdoorOpen.visible = p.trapdoor;
    const roofUp = roofOpen(p);
    m.roofLid.visible = !roofUp;
    m.roofLidOpen.visible = roofUp;
    m.roofHandle.visible = p.roofHatch !== 'propped';
    if (p.roofHatch === 'propped') { // the brick wedged against the open lid, so it's plain what holds it
      m.brick.position.set(7.22, ROOF + 0.05, 2.36);
      m.brick.rotation.y = 0;
    } else {
      m.brick.position.set(7.4, ROOF + 0.05, 2.1);
    }
    m.tempoTex.userData.redraw(p.tempo);
    m.bassCaseLid.rotation.x = p.items['tape-bass'] !== null ? -1.75 : 0; // swings back on its hinges
    m.boxes.forEach((b, i) => {
      b.flaps[0].rotation.z = p.boxes[i] ? 2.2 : 0;
      b.flaps[1].rotation.z = p.boxes[i] ? -2.2 : 0;
      b.flaps.forEach((f, k) => f.position.set((k ? 1 : -1) * (p.boxes[i] ? 0.25 : 0.125), p.boxes[i] ? 0.5 : 0.455, 0));
      b.tape.visible = !p.boxes[i];
    });
    m.musicBox.visible = p.boxes[MUSIC_BOX];
    m.pawPrints.visible = p.act >= 2 && !p.boxes[MUSIC_BOX];
    m.faderKnobs.forEach((k, i) => { k.position.z = 2.21 - (p.faders[i] / 10) * 0.32; });
    const onAir = p.act >= 2;
    m.onAirLight.intensity = onAir ? 14 : 0;
    m.onAirSign.material.color.set(onAir ? '#ffffff' : '#555555');
    m.onAirSign.material.emissive = new THREE.Color(onAir ? '#ff2a2a' : '#000000');
    m.onAirSign.material.emissiveIntensity = onAir ? 1.5 : 0;
    if (changed('speed')) redrawLabel(m.speedLabel, String(p.speed));
    m.meterTex.userData.redraw(signalStrength(p), p.freq, p.onAir);
    m.aerial.rotation.y = -(p.antenna * Math.PI) / 180;
    m.wheel.rotation.x = (p.antenna * Math.PI) / 90;
    // Things in their places
    for (const [id, mesh] of Object.entries(itemMeshes)) placeItem(id, mesh, p.items[id]);
    m.crateRecords.forEach((s, i) => { s.visible = p.items[`record:${RECORDS[i].id}`] === 'crate'; });
    // Biscuit
    const spot = BISCUIT_SPOTS[p.biscuit];
    if (first || !q) biscuit.place(spot);
    else if (q.biscuit !== p.biscuit) biscuit.walkTo(spot);

    if (q) stateSounds(q, p);
    syncLoops(p);
    if (p.onAir && !q?.onAir) startEnding(Boolean(q));
    first = false;
    panelRefresh?.();
  }

  function stateSounds(q, p) {
    if (!q.suncatcher && p.suncatcher) play('keypad-accept', m.projection, { volume: 0.8 });
    if (!q.hatchOpen && p.hatchOpen) play('gh-drawer', anchors.hatch);
    if (hatchContents(q) !== hatchContents(p)) play('gh-drawer', anchors.hatch, { volume: 0.7, rate: 1.2 });
    if (!q.cover && p.cover) play('gh-clunk', m.drum);
    if (q.items['tape-drums'] === null && p.items['tape-drums'] !== null) play('gh-clunk', m.drum, { rate: 1.4 });
    if (!q.boothDoor && p.boothDoor) {
      play('door-unlock', m.door, { volume: 1 });
      ctx.toast(p.doorGaveWay && p.act < 2 ? 'Nobody left on the other side · the booth door gives way' : 'The drums thump · the booth door rattles loose', 4000);
    }
    if (q.items['tape-keys'] === null && p.items['tape-keys'] !== null) {
      ['C', 'E', 'G', 'C5'].forEach((n, i) => play(`gh-piano-${n}`, anchors.piano, { delay: i * 0.12 }));
      ctx.toast('The piano lid pops up', 3000);
    }
    if (q.biscuit !== p.biscuit && p.biscuit === 'window') play('gh-meow', biscuit.group);
    if (q.biscuit === 'sofa' && p.biscuit === 'playing') play('gh-meow', biscuit.group, { rate: 1.2 });
    p.boxes.forEach((open, i) => { if (open && !q.boxes[i]) play('gh-drawer', m.boxes[i].group, { rate: 0.6, volume: 0.6 }); });
    if (q.items['tape-vocal'] === null && p.items['tape-vocal'] !== null) {
      play('gh-vocal', m.musicBox, { volume: 0.8 });
      ctx.toast('June hums Golden Hour · a drawer slides out of the music box', 4000);
    }
    if (!q.mix && p.mix) {
      play('gh-clunk', m.roofLid, { volume: 1, rate: 0.8 });
      ctx.toast('Golden Hour plays through the apartment · somewhere above, a latch clunks', 5000);
    }
    if (q.roofHatch !== 'propped' && p.roofHatch === 'propped') play('gh-clunk', m.roofLid);
    PARTS.forEach((part) => { if (q.items[`tape-${part.id}`] !== `deck-${part.id}` && p.items[`tape-${part.id}`] === `deck-${part.id}`) play('gh-clunk', anchors[`deck-${part.id}`], { rate: 1.8, volume: 0.6 }); });
  }

  // Ongoing sounds: Biscuit's purr, the clock, the music box, the record, the four parts
  function syncLoops(p) {
    sounds.clock ??= audio.emitter('clock-loop', { position: at(m.clockHands[0]), volume: 0.55, refDistance: 1.2 });
    const purring = p.biscuit === 'playing' && !p.onAir;
    if (purring && !sounds.purr) sounds.purr = audio.emitter('gh-purr', { position: at(biscuit.group).add(new THREE.Vector3(0, 0.2, 0)), volume: 0.9, refDistance: 1.2 });
    if (!purring && sounds.purr) { sounds.purr.stop(); sounds.purr = null; }
    const box = p.act >= 2 && p.items['tape-vocal'] === null && !p.onAir;
    if (box && !sounds.musicBox) sounds.musicBox = audio.emitter('gh-music-box', { position: [...anchors['music-box']], volume: 0.7, refDistance: 0.6, rolloffFactor: 1.6 });
    if (!box && sounds.musicBox) { sounds.musicBox.stop(); sounds.musicBox = null; }
    // The record player
    const recordKey = p.record && !p.onAir ? `${p.record}@${p.speed}` : '';
    if (recordKey !== sounds.recordKey) {
      sounds.record?.stop();
      sounds.record = null;
      sounds.recordKey = recordKey;
      if (recordKey) sounds.record = audio.emitter(`gh-record-${p.record}`, { position: [...anchors['record-player']], rate: p.speed / recordById(p.record).cut, volume: 0.8, refDistance: 1.5 });
    }
    // The four parts, from the speaker stack, at their fader levels (restarted together so they stay in time)
    const loaded = p.onAir ? [] : PARTS.filter((part) => p.items[`tape-${part.id}`] === `deck-${part.id}`).map((part) => part.id);
    const key = loaded.join();
    if (key !== sounds.stemKey) {
      for (const e of sounds.stems.values()) e.stop();
      sounds.stems.clear();
      sounds.stemKey = key;
      for (const part of loaded) sounds.stems.set(part, audio.emitter(`gh-${part}`, { position: [8.0, 1.2, 1.3], volume: 0, refDistance: 2.5, bus: 'music' }));
    }
    PARTS.forEach((part, i) => sounds.stems.get(part.id)?.setVolume(0.15 + (p.faders[i] / 10) * 0.85));
    // Radio static on the roof until the station is found
    const hiss = p.roofHatch === 'propped' && !p.onAir;
    if (hiss && !sounds.staticHiss) sounds.staticHiss = audio.emitter('gh-static', { position: [5.0, ROOF + 0.8, -1.0], volume: 0, refDistance: 1 });
    if (!hiss && sounds.staticHiss) { sounds.staticHiss.stop(); sounds.staticHiss = null; }
    sounds.staticHiss?.setVolume(0.5 * (1 - signalStrength(p)));
  }

  function stopLoops() {
    for (const k of ['purr', 'musicBox', 'clock', 'record', 'mix', 'staticHiss']) { sounds[k]?.stop(); sounds[k] = null; }
    for (const e of sounds.stems.values()) e.stop();
    sounds.stems.clear();
    sounds.stemKey = sounds.recordKey = '';
  }

  // ---------- The intro (intro.js has the words and the shots) ----------
  // A record from June's collection plays under it, and the town has its lights on
  let introMusic = null;
  function introStart() {
    introMusic = audio.emitter('gh-record-lantern-street', { bus: 'music', volume: 0 });
    m.townLights.visible = true;
  }
  function introUpdate(t) { introMusic?.setVolume(0.5 * Math.min(1, t / 2, Math.max(0, (INTRO.seconds - t) / 3))); }
  function introCue(name) {
    if (name === 'beep') audio.play('gh-beep', { volume: 0.25 });
    else if (name === 'parts') PARTS.forEach((_, i) => audio.play('gh-clunk', { volume: 0.35, delay: 0.5 + i * 0.55 }));
  }
  function introStop() {
    introMusic?.stop();
    introMusic = null;
    m.townLights.visible = ended > 0;
  }

  function startEnding(live) {
    ended = live ? 0.0001 : 30; // joined afterward: already night
    sounds.mix = audio.emitter('gh-mix', { volume: 0.9, bus: 'music' });
    m.townLights.visible = true;
  }

  // Where an item is drawn: its place, someone's hands, or nowhere (hidden, or in the crate)
  function placeItem(id, mesh, where) {
    mesh.visible = false;
    mesh.userData.reachable = false;
    if (!where) return;
    if (where.startsWith('p:')) {
      mesh.userData.holder = where.slice(2);
      if (mesh.userData.sleeve) mesh.userData.sleeve.visible = true;
      mesh.visible = mesh.userData.holder !== me();
      return;
    }
    mesh.userData.holder = null;
    if (where === 'crate') return;
    const pos = where === 'biscuit' ? at(biscuit.group).add(new THREE.Vector3(0.15, 0.05, 0.25)) : anchors[where] && new THREE.Vector3(...anchors[where]);
    if (!pos) return;
    mesh.position.copy(pos);
    mesh.rotation.set(0, 0, 0);
    mesh.scale.setScalar(1);
    if (where === 'record-player') mesh.userData.sleeve.visible = false;
    else if (mesh.userData.sleeve) mesh.userData.sleeve.visible = true;
    if (where.startsWith('deck-')) mesh.rotation.x = -Math.PI / 2;
    mesh.visible = true;
    mesh.userData.reachable = where !== 'drum-cover' && where !== 'biscuit' && !where.startsWith('deck-');
  }

  // ---------- Every frame ----------
  const clock = new THREE.Clock();
  function update(dt, s) {
    const t = clock.getElapsedTime();
    const now = new Date();
    m.clockHands[0].rotation.z = -((now.getHours() % 12) + now.getMinutes() / 60) * (Math.PI / 6);
    m.clockHands[1].rotation.z = -now.getMinutes() * (Math.PI / 30);
    m.clockHands[2].rotation.z = -now.getSeconds() * (Math.PI / 30);
    m.answeringLight.visible = Math.floor(t * 1.5) % 2 === 0;
    m.beacon.material.color.setScalar(Math.sin(t * 2) > 0.2 ? 4 : 0.5);
    const p = s?.puzzle;
    biscuit.update(dt, p?.biscuit === 'playing');
    if (p?.items['toy-mouse'] === 'biscuit') itemMeshes['toy-mouse'].position.copy(at(biscuit.group)).add(new THREE.Vector3(0.15, 0.05, 0.25));
    if (sounds.purr) sounds.purr.setPosition(at(biscuit.group).add(new THREE.Vector3(0, 0.2, 0)));
    // Things other players carry float beside them
    for (const mesh of Object.values(itemMeshes)) {
      const holder = mesh.userData.holder;
      if (!holder || holder === me()) continue;
      const other = ctx.others.get(holder);
      if (!other) { mesh.visible = false; continue; }
      mesh.visible = true;
      const yaw = other.mesh.rotation.y;
      mesh.position.copy(other.mesh.position).add(new THREE.Vector3(Math.cos(yaw) * 0.38 - Math.sin(yaw) * 0.15, 0.85, -Math.sin(yaw) * 0.38 - Math.cos(yaw) * 0.15));
      mesh.rotation.set(0, yaw + t * 0.8, 0);
    }
    // swing the booth door
    const doorTo = p?.boothDoor ? -1.6 : 0;
    if (Math.abs(doorTo - m.doorPivot.rotation.y) > 0.01) m.doorPivot.rotation.y += (doorTo - m.doorPivot.rotation.y) * Math.min(1, dt * 3);
    else if (p?.boothDoor) softSolids([m.door], () => ctx.emit?.('colliders-changed'));
    m.drumCover.rotation.x += ((p?.cover ? -1.7 : 0) - m.drumCover.rotation.x) * Math.min(1, dt * 4);
    m.pianoLid.rotation.x += ((p && p.items['tape-keys'] !== null ? -1.2 : 0) - m.pianoLid.rotation.x) * Math.min(1, dt * 4);
    if (sounds.stems.size) for (const r of m.reels) r.rotation.y += dt * 3;
    if (p) updateSky(dt, s, p);
    // Holding: let go when you walk away; the duet box checks itself once both keys are held long enough
    if (holding) {
      const target = interactables.find((o) => o.userData.target === holding || (holding === 'roof-hatch' && o.userData.id === 'roof-hatch'));
      if (target && at(target).distanceTo(camera.position) > HAND + 0.5) release();
      const [a, b] = [p?.holds['duet-left'], p?.holds['duet-right']];
      if (holding?.startsWith('duet') && a && b && a.id !== b.id && ctx.hostNow() - Math.max(a.since, b.since) >= DUET_SECONDS * 1000 && t - duetAsked > 0.5) {
        duetAsked = t;
        ctx.request('duet-check');
      }
    }
  }

  // The sun sinks with the clock (60 minutes to the sea), then waits; on air, it finally sets
  function updateSky(dt, s, p) {
    const elapsed = s.startedAt ? ctx.hostNow() - s.startedAt : 0;
    const k = Math.min(1, elapsed / (SUN_MINUTES * 60000));
    if (ended) ended += dt;
    const night = ended ? Math.min(1, ended / 12) : 0;
    const set = ended ? Math.min(1, ended / 8) : 0;
    const overtime = elapsed > SUN_MINUTES * 60000;
    // In the lounge window
    const { horizon } = m.windowY;
    m.sun.position.y = horizon + 0.12 + 0.6 * (1 - k) - set * 0.5;
    m.sun.material.color.setRGB(1.6, 1.5 - k * 0.35 - (overtime ? 0.2 : 0), 1.3 - k * 0.6);
    m.skyMat.color.setRGB(1 - night * 0.75, 1 - night * 0.8 - k * 0.08, 1 - night * 0.6 - k * 0.1);
    m.windowView.material.color.setScalar(1 - night * 0.5);
    // Outside (seen from the roof)
    const elevation = ((1 - k) * 9 + 0.6 - set * 6) * (Math.PI / 180);
    m.sky.sun.position.set(6 - 150 * Math.cos(elevation), 150 * Math.sin(elevation) - 1.5, -8);
    m.sky.sun.lookAt(6, 4, 0);
    if (night && Math.abs(night - (m.domeNight ?? -1)) > 0.02) { m.domeNight = night; m.domeTex.userData.redraw(night); }
    m.stars.material.opacity = Math.max(0, night - 0.3);
    m.seaMat.color.set('#ff9a8a').lerp(new THREE.Color('#1d1640'), night);
    // The sunlight itself
    sun.color.setRGB(1, 0.69 - k * 0.15, 0.44 - k * 0.2);
    sun.intensity = 3.0 * (1 - night * 0.9);
    for (const bulb of m.roofBulbs) bulb.material.color.setRGB(4 + night * 2, 3.3 + night * 2, 1.8 + night);
  }

  // ---------- What the crosshair says ----------
  function prompt(obj) {
    const p = P();
    if (!p) return '';
    const u = obj.userData;
    const held = carrying();
    switch (u.id) {
      case 'disc': return `E · Turn the ${DISCS[u.disc].name} disc`;
      case 'window': return 'E · Look out of the window';
      case 'hatch': {
        if (!p.hatchOpen) return u.side === 'booth' ? 'E · Unlock the hatch' : 'The hatch is locked from the booth side';
        const inside = hatchContents(p);
        if (held && !inside) return `E · Put the ${itemName(held)} in the hatch`;
        if (inside && !held) return `E · Take the ${itemName(inside)} from the hatch`;
        if (inside) return 'The hatch is full';
        return 'The hatch is empty';
      }
      case 'booth-door': return p.boothDoor ? '' : 'The booth door is stuck';
      case 'note': return 'E · Read';
      case 'piano': return 'E · Play the piano';
      case 'clock': return 'The clock ticks once a second';
      case 'answering': return 'E · Play the message';
      case 'phone': return "E · Call June's answering service (hints)";
      case 'record-player':
        if (held && ITEMS[held]?.record && !p.record) return `E · Put ${itemName(held)} on`;
        return p.record ? 'E · Record player' : 'An empty record player';
      case 'crate': return held && ITEMS[held]?.record ? `E · Put ${itemName(held)} back` : 'E · Look through the records';
      case 'bass-case': return ['sofa', 'playing', 'bass-case'].includes(p.biscuit) ? (p.biscuit === 'bass-case' ? 'Biscuit is asleep on the bass case' : 'A lilac bass case · it won’t open') : p.items['tape-bass'] === 'bass-case' ? (held ? `Hands full (${itemName(held)})` : `E · Take the ${itemName('tape-bass')}`) : 'An empty bass case';
      case 'biscuit':
        if (held === 'toy-mouse' && p.biscuit === 'sofa') return 'E · Give Biscuit his mouse';
        return 'E · Pet Biscuit';
      case 'polaroid': return 'E · Look at the polaroid';
      case 'deck': {
        const part = PARTS.find((x) => x.id === u.part);
        if (p.items[`tape-${u.part}`] === `deck-${u.part}`) return `${part.name} ${part.symbol} is loaded`;
        return held && ITEMS[held]?.part ? `E · Load the tape into the ${part.symbol} slot` : `The ${part.symbol} slot is empty`;
      }
      case 'mixer': return 'E · Use the faders';
      case 'cassette': return 'E · Play the cassette';
      case 'drum-machine':
        if (p.cover) return 'E · Set the tempo';
        return held === 'brass-key' ? 'E · Unlock the cover with the brass key' : 'The cover is locked · a little ● keyhole';
      case 'box':
        if (!p.boxes[u.box]) return 'E · Open the box';
        return u.box === MUSIC_BOX ? '' : 'Old jumpers and sheet music';
      case 'duet':
        if (p.items['tape-vocal'] !== null) return 'The music box has played its song';
        return holding === u.target ? 'Winding… keep holding' : `Hold E · Wind the ${u.target === 'duet-left' ? 'left' : 'right'} key`;
      case 'roof-hatch':
        if (p.roofHatch === 'latched') return 'The roof hatch is latched shut';
        if (p.roofHatch === 'propped') return '';
        return holding === 'roof-hatch' ? 'Holding the hatch open · keep holding' : 'Hold E · Hold the hatch open';
      case 'prop-brick':
        if (p.roofHatch === 'closed' && p.holds['roof-hatch'] && p.holds['roof-hatch'].id !== me()) return 'E · Prop the hatch open with the brick';
        return p.roofHatch === 'propped' ? 'The brick holds the hatch open' : 'A loose brick';
      case 'transmitter': return 'E · Use the transmitter';
      case 'crossword': return "E · Read June's crossword";
      case 'antenna-wheel': return 'E · Turn the aerial';
      case 'item': {
        if (!obj.userData.reachable) return '';
        const where = p.items[u.item];
        if (where === 'under-sofa' && camera.position.y > 1.25) return 'Something glints under the sofa · crouch (C) to reach it';
        if (where === 'bookcase-top' && camera.position.y < 2.2) return '';
        if (where === 'speakers' && camera.position.y < 1.95) return '';
        if (where === 'bass-case' && ['sofa', 'playing', 'bass-case'].includes(p.biscuit)) return '';
        if (where === 'record-player') return 'E · Record player'; // speed and "take it off" live in the panel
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
  // What happened, for whoever did it and (through 'acted' messages) for everyone else
  function react(action, payload, res, mine) {
    if (!res) return;
    if (!res.ok) {
      if (mine && res.reason !== 'keep-winding' && res.reason !== 'need-two') ctx.toast(REASONS[res.reason] ?? "That didn't work.");
      return;
    }
    switch (action) {
      case 'turn-disc': play('ui-click', m.discs[payload.disc], { volume: 0.7, rate: 1.4 }); break;
      case 'piano': play(`gh-piano-${payload.note}`, anchors.piano); break;
      case 'record-speed':
      case 'put':
        if (res.biscuit === 'grumble') { play('gh-grumble', biscuit.group); ctx.toast('Biscuit flicks an ear and grumbles. Not like that.', 3000); }
        else if (res.biscuit === 'ignores') { if (mine) ctx.toast("Biscuit doesn't even open an eye.", 2500); }
        else if (res.biscuit === 'leaves') ctx.toast('Biscuit perks up, stretches, and trots to the sunny window.', 4000);
        break;
      case 'hint': {
        const h = hintPuzzle(res.puzzle);
        if (!mine && h) ctx.toast(`June's answering service · ${h.name}: ${h.hints[res.level - 1]}`, 9000);
        play('gh-beep', m.answering, { volume: 0.4 });
        break;
      }
      case 'take': case 'put-back': if (mine) play('key-pickup', null, { volume: 0.5 }); break;
    }
  }

  function interact(obj) {
    const p = P();
    if (!p) return;
    const u = obj.userData;
    const held = carrying();
    switch (u.id) {
      case 'disc': return act('turn-disc', { disc: u.disc });
      case 'window': return openWindowView();
      case 'hatch':
        if (!p.hatchOpen) {
          if (u.side !== 'booth') return ctx.toast("It's locked from the booth side.");
          return ctx.openKeypad({ id: 'hatch', submit: async (code) => (await ctx.request('hatch-code', { code })).ok });
        }
        if (held && !hatchContents(p)) return act('put', { place: 'hatch' });
        if (hatchContents(p) && !held) return act('take', { item: hatchContents(p) });
        return ctx.toast(hatchContents(p) ? 'The hatch is full.' : 'The hatch is empty.');
      case 'booth-door': if (!p.boothDoor) { play('door-rattle', m.door); ctx.toast('It won’t budge. “It needs a good groove.”'); } return;
      case 'note': return readNote(NOTES[u.note]);
      case 'piano': return openPiano();
      case 'clock': return ctx.toast('Tick… tock… once a second.');
      case 'answering': play('gh-beep', m.answering, { volume: 0.5 }); return readStory('Answering machine · 1 message', STORY.answering);
      case 'phone': return openPhone();
      case 'record-player':
        if (held && ITEMS[held]?.record && !p.record) return act('put', { place: 'record-player' });
        if (p.record) return openRecordPlayer();
        return ctx.toast('An empty record player. The records are in the crate.');
      case 'crate':
        if (held && ITEMS[held]?.record) return act('put', { place: 'crate' });
        return openCrate();
      case 'bass-case':
        if (p.biscuit === 'bass-case') { play('gh-grumble', biscuit.group, { volume: 0.5, rate: 0.8 }); return ctx.toast("Biscuit's tail flicks. He's not moving. Maybe some music?"); }
        if (p.items['tape-bass'] === 'bass-case') return act('take', { item: 'tape-bass' }); // the whole open case will do, not just the tape
        return ctx.toast(['sofa', 'playing'].includes(p.biscuit) ? "It's latched, and Biscuit keeps an eye on it." : 'The case is open.');
      case 'biscuit':
        if (held === 'toy-mouse' && p.biscuit === 'sofa') return act('put', { place: 'biscuit' });
        play(p.biscuit === 'playing' ? 'gh-meow' : 'gh-grumble', biscuit.group, { volume: 0.5 });
        return ctx.toast(p.biscuit === 'sofa' ? 'Biscuit opens one eye. He looks… bored. Where is his toy?' : p.biscuit === 'playing' ? 'Purr. Purr. Purr.' : 'Biscuit headbutts your hand.');
      case 'polaroid': return openPicture('A polaroid on the booth wall', polaroidTexture().userData.canvas, NOTES.polaroid.text);
      case 'deck':
        if (held && ITEMS[held]?.part) return act('put', { place: `deck-${u.part}` });
        return;
      case 'mixer': return openFaders();
      case 'cassette': play('gh-beep', m.cassette, { volume: 0.3, rate: 0.5 }); return readStory('Cassette · side two', STORY.cassette);
      case 'drum-machine':
        if (!p.cover) return held === 'brass-key' ? act('put', { place: 'drum-cover' }) : ctx.toast('Locked. A little brass keyhole with a ● on it.');
        if (p.items['tape-drums'] === 'drum-machine' && !held) return act('take', { item: 'tape-drums' });
        return openTempo();
      case 'box':
        if (!p.boxes[u.box]) return act('open-box', { box: u.box });
        return;
      case 'duet':
      case 'roof-hatch': {
        const target = u.id === 'duet' ? u.target : 'roof-hatch';
        return ctx.request('hold-start', { target }).then((res) => {
          if (res.ok) { holding = target; play('gh-clunk', obj, { volume: 0.3, rate: 2 }); }
          else ctx.toast(REASONS[res.reason] ?? "It won't move.");
        });
      }
      case 'prop-brick': return act('prop-hatch');
      case 'transmitter': return openTransmitter();
      case 'antenna-wheel': return openWheel();
      case 'crossword': return openCrossword();
      case 'item': {
        if (!u.reachable) return;
        const where = p.items[u.item];
        if (where === 'under-sofa' && camera.position.y > 1.25) return ctx.toast("You can't reach it standing up. Crouch (C).");
        if (where === 'record-player') return openRecordPlayer();
        return act('take', { item: u.item });
      }
    }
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
      else if (k in el) el[k] = v;
      else el.setAttribute(k, v);
    }
    for (const kid of kids.flat()) if (kid != null) el.append(kid);
    return el;
  };
  // build(body) may set panelRefresh, to redraw the panel when the room state changes
  const open = (title, build, { onKey, wide = false } = {}) => {
    panelRefresh = null;
    ctx.openPanel({ title, build, onKey, wide, onClose: () => { panelRefresh = null; } });
  };

  function readNote(note) { open(note.title, (b) => b.append(h('div', { class: 'paper', textContent: note.text }))); }
  function readStory(title, lines) { open(title, (b) => lines.forEach((l) => b.append(h('p', { textContent: l })))); }
  function openPicture(title, canvas, caption) {
    open(title, (b) => {
      const img = h('canvas', { width: canvas.width, height: canvas.height });
      img.style.cssText = 'width:100%;border-radius:12px';
      img.getContext('2d').drawImage(canvas, 0, 0);
      b.append(img);
      if (caption) b.append(h('p', { textContent: caption }));
    });
  }
  function openWindowView() {
    const view = m.viewTex.userData.canvas;
    const c = document.createElement('canvas');
    c.width = view.width; c.height = view.height;
    const g = c.getContext('2d');
    const sky = g.createLinearGradient(0, 0, 0, c.height);
    sky.addColorStop(0, '#5b3f9e'); sky.addColorStop(0.45, '#ff7eb6'); sky.addColorStop(0.65, '#ffb067');
    g.fillStyle = sky; g.fillRect(0, 0, c.width, c.height);
    const k = state?.startedAt ? Math.min(1, (ctx.hostNow() - state.startedAt) / (SUN_MINUTES * 60000)) : 0;
    g.fillStyle = '#fff1b8';
    g.beginPath(); g.arc(c.width / 2, 400 - 40 - 220 * (1 - k), 60, 0, Math.PI * 2); g.fill();
    g.drawImage(view, 0, 0);
    open('Out of the window', (b) => {
      c.style.cssText = 'width:100%;border-radius:12px';
      b.append(c, h('p', { textContent: 'Port Amberly at golden hour: the harbor, the lighthouse, and the rooftops along the shore.' }));
    }, { wide: true });
  }
  function openPiano() {
    const keys = [['C', 'C'], ['D', 'D'], ['E', 'E'], ['F', 'F'], ['G', 'G'], ['A', 'A'], ['B', 'B'], ['C5', 'C']];
    const localPress = (n) => { play(`gh-piano-${n}`, anchors.piano); ctx.request('piano', { note: n === 'C5' ? 'C' : n }); };
    open('Piano', (b) => {
      b.append(h('p', { textContent: NOTES['piano-sticker'].text }));
      b.append(h('div', { class: 'row-buttons' }, keys.map(([n, l], i) => h('button', { textContent: `${l}`, title: `${i + 1}`, on: { click: () => localPress(n) } }))));
      b.append(h('p', { class: 'note', textContent: 'Click the keys, or press 1 to 8' }));
    }, { onKey: (e) => { const i = Number(e.key) - 1; if (i >= 0 && i < 8) { e.preventDefault(); localPress(keys[i][0]); } } });
  }
  function openTempo() {
    const dial = ctx.draft('tempo', () => ({ bpm: P().tempo }), () => { show.textContent = `${dial.v.bpm}`; });
    const show = h('div', { class: 'big', textContent: `${dial.v.bpm}` });
    const nudge = (d) => { dial.set({ bpm: Math.max(40, Math.min(200, dial.v.bpm + d)) }); play('ui-click', m.drum, { volume: 0.4, rate: 1.6 }); };
    const set = () => act('set-tempo', { bpm: dial.v.bpm }).then((r) => { if (r.ok && r.ejected) { ctx.toast('Click! The drum machine ejects a tape'); ctx.closePanel(); } else if (r.ok) ctx.toast(`Tempo set to ${dial.v.bpm}. Nothing happens.`); });
    open('Drum machine · tempo', (b) => {
      b.append(show, h('div', { class: 'row-buttons' },
        h('button', { textContent: '−10', on: { click: () => nudge(-10) } }), h('button', { textContent: '−1', on: { click: () => nudge(-1) } }),
        h('button', { textContent: '+1', on: { click: () => nudge(1) } }), h('button', { textContent: '+10', on: { click: () => nudge(10) } })),
      h('button', { class: 'primary', textContent: 'Set tempo', on: { click: set } }),
      h('p', { class: 'note', textContent: '← → change by 1 · ↑ ↓ by 10 · Enter sets it' }));
    }, { onKey: (e) => {
      const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: 10, ArrowDown: -10 }[e.key];
      if (d) { e.preventDefault(); nudge(d); } else if (e.key === 'Enter') { e.preventDefault(); set(); }
    } });
  }
  function openCrate() {
    open('Record crate', (b) => {
      b.append(h('p', { textContent: NOTES['crate-sign'].text }));
      const list = h('div', { class: 'list' });
      const draw = () => {
        list.replaceChildren(...RECORDS.filter((r) => P().items[`record:${r.id}`] === 'crate').map((r) => h('button', {
          on: { click: () => act('take', { item: `record:${r.id}` }).then((res) => { if (res.ok) ctx.closePanel(); }) },
        }, `${r.title}`, h('small', { textContent: r.artist }))));
        if (!list.children.length) list.append(h('p', { textContent: 'Empty.' }));
      };
      draw();
      b.append(list);
      panelRefresh = draw;
    });
  }
  function openRecordPlayer() {
    open('Record player', (b) => {
      const body = h('div');
      const draw = () => {
        const p = P();
        if (!p.record) { body.replaceChildren(h('p', { textContent: 'No record on.' })); return; }
        const rec = recordById(p.record);
        body.replaceChildren(
          h('p', { textContent: `On the platter: “${rec.title}”, ${rec.artist}` }),
          h('div', { class: 'row-buttons' }, SPEEDS.map((s) => h('button', { textContent: `${s} rpm`, class: s === p.speed ? 'primary' : '', on: { click: () => setSpeed(s) } }))),
          h('button', { textContent: 'Take the record off', on: { click: () => act('take', { item: `record:${rec.id}` }).then((r) => { if (r.ok) ctx.closePanel(); }) } }),
        );
      };
      draw();
      b.append(body);
      panelRefresh = draw;
    });
  }
  async function setSpeed(s) {
    for (let i = 0; i < 3 && P().speed !== s; i++) {
      const res = await act('record-speed');
      if (!res.ok || res.speed === s) break;
    }
  }
  function openFaders() {
    open('Mixing desk', (b) => {
      b.append(h('div', { class: 'paper', textContent: NOTES['mix-note'].text }));
      const row = h('div', { class: 'faders' });
      // where a fader is while somebody drags it (-1: where it was let go)
      const drag = ctx.draft('faders', PARTS.map(() => -1), () => panelRefresh?.());
      const at = (i) => (drag.v[i] >= 0 ? drag.v[i] : P().faders[i]);
      PARTS.forEach((part, i) => {
        const value = h('b', { textContent: `${at(i)}` });
        const input = h('input', { type: 'range', min: 0, max: 10, step: 1, value: at(i), on: {
          input: (e) => { value.textContent = e.target.value; drag.set({ [i]: Number(e.target.value) }); },
          change: (e) => act('set-fader', { ch: i, value: Number(e.target.value) }).then(() => drag.set({ [i]: -1 })),
        } });
        const loaded = P().items[`tape-${part.id}`] === `deck-${part.id}`;
        row.append(h('div', { class: 'fader' }, h('span', { textContent: part.symbol, style: `color:${part.color};font-size:22px` }), input, value, h('small', { textContent: loaded ? part.name : 'empty' })));
      });
      b.append(row);
      panelRefresh = () => {
        row.querySelectorAll('input').forEach((inp, i) => { inp.value = at(i); inp.nextSibling.textContent = `${at(i)}`; });
        if (P().mix) ctx.toast('The mix is right · Golden Hour plays through the apartment', 4000);
      };
    });
  }
  function openTransmitter() {
    const dial = ctx.draft('transmitter', () => P().freq.replace('.', '').split('').map(Number), () => panelRefresh?.());
    open('Transmitter · Dusk FM', (b) => {
      const freq = h('div', { class: 'big' });
      const meter = h('div');
      meter.style.cssText = 'height:16px;border-radius:8px;background:rgba(255,255,255,0.12);overflow:hidden';
      const bar = h('div');
      bar.style.cssText = 'height:100%;background:linear-gradient(90deg,#ff7eb6,#ffe08a,#7cf2d6);width:0';
      meter.append(bar);
      const draw = () => {
        const digits = dial.v;
        freq.textContent = `${digits[0]}${digits[1]}.${digits[2]}${digits[3]}`;
        bar.style.width = `${Math.round(signalStrength(P()) * 100)}%`;
      };
      const wheels = h('div', { class: 'row-buttons' }, dial.v.map((_, i) => h('div', { class: 'fader' },
        h('button', { textContent: '▲', on: { click: () => dial.set({ [i]: (dial.v[i] + 1) % 10 }) } }),
        h('button', { textContent: '▼', on: { click: () => dial.set({ [i]: (dial.v[i] + 9) % 10 }) } }),
      )));
      const tune = () => { const digits = dial.v; return act('set-freq', { value: `${digits[0]}${digits[1]}.${digits[2]}${digits[3]}` }); };
      draw();
      b.append(freq, wheels, h('button', { textContent: 'Tune', on: { click: tune } }), h('p', { class: 'note', textContent: 'Signal' }), meter,
        h('button', { class: 'primary', textContent: 'BROADCAST', on: { click: () => act('broadcast').then((r) => { if (r.ok) ctx.closePanel(); }) } }));
      panelRefresh = draw;
    });
  }
  function openWheel() {
    const turn = (dir) => { act('turn-antenna', { dir }); play('ui-click', [8.1, ROOF + 1, 0.55], { volume: 0.5, rate: 0.7 }); };
    open('Aerial wheel', (b) => {
      b.append(h('p', { textContent: 'A big brass wheel. The aerial on the mast swings round as you turn it.' }),
        h('div', { class: 'row-buttons' }, h('button', { textContent: '◀ Turn left', on: { click: () => turn(-1) } }), h('button', { textContent: 'Turn right ▶', on: { click: () => turn(1) } })),
        h('p', { class: 'note', textContent: '← → or A D to turn' }));
    }, { onKey: (e) => {
      if (e.key === 'ArrowLeft' || e.code === 'KeyA') { e.preventDefault(); turn(-1); }
      if (e.key === 'ArrowRight' || e.code === 'KeyD') { e.preventDefault(); turn(1); }
    } });
  }
  function openCrossword() {
    open(CROSSWORD.title, (b) => {
      b.append(h('p', { textContent: CROSSWORD.subtitle }));
      const grid = h('div');
      grid.style.cssText = 'display:grid;grid-template-columns:repeat(5,40px);gap:4px;justify-content:center';
      const filled = ctx.draft('crossword', CROSSWORD.rows.flatMap(() => ['', '', '', '', '']));
      CROSSWORD.rows.forEach((row, r) => {
        for (let k = 0; k < 5; k++) {
          const cell = h('input', { maxLength: 1, type: 'text' });
          cell.style.cssText = `width:40px;height:40px;padding:0;text-align:center;border-radius:6px;font-weight:700;text-transform:uppercase;background:${k === row.shade ? '#8f7bb8' : '#fdf6ea'};color:#3b2a5c`;
          filled.bind(cell, r * 5 + k);
          cell.addEventListener('input', () => { const next = cell.nextSibling; if (cell.value && next) next.focus(); });
          grid.append(cell);
        }
      });
      b.append(grid, h('ol', {}, CROSSWORD.rows.map((r) => h('li', { textContent: r.clue }))));
    });
  }
  function openPhone() {
    play('gh-beep', m.answering, { volume: 0.4, rate: 0.8 });
    open("June's answering service", (b) => {
      const body = h('div', { class: 'list' });
      const said = ctx.draft('phone', { text: '“You\'ve reached June. Stuck? Pick what you\'re stuck on.” (Hints are free. The end card counts them.)' }, () => { out.textContent = said.v.text; });
      const out = h('div', { class: 'paper', textContent: said.v.text });
      const draw = () => {
        const p = P();
        const ids = [...new Set([...availableHints(p), ...Object.keys(p.hints)])];
        body.replaceChildren(...ids.map((id) => {
          const hp = hintPuzzle(id);
          const used = p.hints[id] ?? 0;
          return h('button', { on: { click: () => act('hint', { puzzle: id }).then((r) => { if (r.ok) said.set({ text: `${hp.name} · ${r.level}/3: ${hp.hints[r.level - 1]}` }); }) } },
            hp.name, h('small', { textContent: used ? `${used} of 3 hints heard` : 'No hints yet' }));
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
    if (id === 'songbook-page') {
      const lit = P().act >= 2 && camera.position.distanceTo(new THREE.Vector3(...anchors['on-air'])) < 1.7;
      const c = document.createElement('canvas');
      c.width = 480; c.height = 640;
      drawSongbookPage(c.getContext('2d'), c.width, c.height, lit);
      return openPicture(lit ? 'The songbook page, under the red light' : 'A page from June’s songbook', c, lit ? 'In the red light, the red scribbles vanish.' : 'A mess of red and blue scribbles.');
    }
    if (item.record) {
      const r = recordById(item.record);
      return open(`“${r.title}”`, (b) => b.append(
        h('p', { textContent: r.artist }),
        h('div', { class: 'paper', textContent: `June's note on the sleeve: “${r.note}”` }),
        h('p', { textContent: `Etched in the run-out groove, very small: ${r.etching}` }),
      ));
    }
    if (item.part) {
      const part = PARTS.find((x) => x.id === item.part);
      return open(item.name, (b) => b.append(h('p', { textContent: `A cassette with a ${part.name.toLowerCase()} label: ${part.symbol}. It belongs in the four-track deck.` })));
    }
    return open(item.name, (b) => b.append(h('div', { class: 'paper', textContent: item.note ?? item.name })));
  }

  // ---------- Map object ----------
  return {
    root,
    background: '#2a1d45',
    bounds: [],
    interactables,
    named: { door: m.door, hatch: m.hatchDrawer, piano: m.pianoLid },
    lobbyView: { position: [-1.5, 1.7, 2.8], lookAt: [-3.8, 1.8, 0] },
    intro: { ...INTRO, start: introStart, cue: introCue, update: introUpdate, stop: introStop },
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
      if (p.onAir) status = 'On air · 47.21';
      else if (!s.startedAt) status = 'Waiting for a second player · the sun waits too';
      else {
        const secs = Math.max(0, Math.floor((hostNow - s.startedAt) / 1000));
        const clock = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
        status = secs > SUN_MINUTES * 60 ? `☀ ${clock} · the sun is waiting for you` : `☀ ${clock}`;
      }
      const held = carrying();
      const holdingText = held ? `Carrying <b>${escape(itemName(held))}</b> · <kbd>R</kbd> look · <kbd>Q</kbd> put back` : holding ? 'Holding… (keep E held)' : '';
      return { status, holding: holdingText };
    },
    heldBy: (s, id) => (id === me() ? itemMeshes[heldBy(s.puzzle, id)] : null), // (everybody else's is drawn by placeItem)
    playerTag: (p) => {
      const held = state && heldBy(state.puzzle, p.id);
      return held ? ` · ${itemName(held)}` : '';
    },
    ending(s) {
      const secs = Math.round((s.escapedAt - s.startedAt) / 1000);
      const n = s.puzzle.hintCount;
      return {
        title: 'On air!',
        lines: [
          'Golden Hour goes out on 47.21, every radio in Port Amberly crackles into life, and the sun finally slips into the sea.',
          { text: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, stat: true },
          n ? `${n} hint${n === 1 ? '' : 's'} from June's answering service` : 'No hints: June would be proud',
          'A postcard in the letterbox: “Heard you on the train. Knew you would. · J”',
        ],
        delay: 5000,
      };
    },
    dispose() {
      stopLoops();
      release();
    },
  };

  // ---------- Item meshes ----------
  function makeItem(id) {
    const g = new THREE.Group();
    const s = (geo, color, pos, opts) => { const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...opts })); mesh.castShadow = true; if (pos) mesh.position.set(...pos); g.add(mesh); return mesh; };
    const item = ITEMS[id];
    if (id === 'brass-key') {
      s(new THREE.TorusGeometry(0.025, 0.007, 6, 12), '#ffd36b', [0, 0.01, -0.04], { metalness: 0.6 }).rotation.x = Math.PI / 2;
      s(new THREE.BoxGeometry(0.012, 0.01, 0.08), '#ffd36b', [0, 0.01, 0.02], { metalness: 0.6 });
      s(new THREE.BoxGeometry(0.04, 0.003, 0.05), '#ffb067', [0.03, 0.005, -0.06]);
    } else if (id === 'toy-mouse') {
      s(new THREE.SphereGeometry(0.04, 8, 6), '#b8b0c8', [0, 0.03, 0]).scale.set(1, 0.8, 1.5);
      for (const x of [-0.02, 0.02]) s(new THREE.SphereGeometry(0.015, 6, 4), '#ff9fb6', [x, 0.06, 0.04]);
      s(new THREE.CylinderGeometry(0.004, 0.004, 0.1, 4), '#ff9fb6', [0, 0.02, -0.1]).rotation.x = Math.PI / 2;
    } else if (item.part) {
      const part = PARTS.find((x) => x.id === item.part);
      s(new THREE.BoxGeometry(0.1, 0.016, 0.065), '#2d1f4a', [0, 0.008, 0]);
      s(new THREE.BoxGeometry(0.08, 0.018, 0.035), part.color, [0, 0.009, -0.006], { emissive: part.color, emissiveIntensity: 0.4 });
    } else if (id === 'songbook-page') {
      s(new THREE.BoxGeometry(0.2, 0.03, 0.26), '#ff7eb6', [0, 0.015, 0]);
      s(new THREE.BoxGeometry(0.18, 0.036, 0.24), '#fdf6ea', [0.008, 0.015, 0]);
    } else if (item.record) {
      const i = RECORDS.findIndex((r) => r.id === item.record);
      g.userData.sleeve = s(new THREE.BoxGeometry(0.3, 0.3, 0.01), ['#ff7eb6', '#7cf2d6', '#c9a3ff', '#ffe08a', '#6b8cff', '#ff8c6b'][i % 6], [0, 0.15, 0]);
      const print = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshStandardMaterial({ map: sleeveTexture(RECORDS[i], i), roughness: 0.6 }));
      print.position.z = -0.006; print.rotation.y = Math.PI; print.raycast = () => {}; g.userData.sleeve.add(print); // the front of the sleeve
      const disc = s(new THREE.CylinderGeometry(0.145, 0.145, 0.004, 24), '#1d1433', [0, 0.004, 0]);
      disc.userData.vinyl = true;
      s(new THREE.CylinderGeometry(0.05, 0.05, 0.005, 16), '#ffb067', [0, 0.005, 0]);
    }
    return g;
  }
}

function redrawLabel(mesh, text) {
  const tex = mesh.material.map;
  const c = tex.userData.canvas.getContext('2d');
  const { width: w, height: hgt } = tex.userData.canvas;
  c.fillStyle = '#2d1f4a'; c.fillRect(0, 0, w, hgt);
  c.fillStyle = '#7cf2d6'; c.font = '700 160px Quicksand, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(text, w / 2, hgt / 2);
  tex.needsUpdate = true;
}

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
