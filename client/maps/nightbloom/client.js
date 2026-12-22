// Nightbloom, the players' side: draws the Winter Garden from the room state, turns aiming and E
// into actions for the host (rules.js), and does everything flashlights do here: the lamps' moths on
// the ceiling, the plates read by red light, the kiln's tile where beams mix, the light table lit
// from below and read by Wood's glass, the glow-worms, the gallery panes' moths thrown on the
// mosaic and the numbers where they cross. Then the winch, the wings, the match, the Nocturne.
// The design is design/maps/08-nightbloom.md.
import * as THREE from 'three';
import { audio } from '../../audio.js';
import {
  buildWorld, makeItem, PANES, PLACE_AT, LANTERN, WINCH, PUMP, TILE, MIRROR, TABLE, BED, pointDir,
} from './world.js';
import { registerSounds } from './sounds.js';
import { drawPlate, drawLampThrow, drawPaneThrow, drawCrossing, drawKilnTile, drawCartoon, drawNocturne, drawSign, PAL, DISPLAY } from './textures.js';
import {
  COMPASS, COMPASS_NAMES, ITEMS, FILTERS, FLASHLIGHT_COLOR, WINGS, ROMAN, LAMPS, VALVE_PAINTS, QUEEN_PARTS, PUMP_SECONDS, WINCH_SECONDS,
  GAS_LOCK_SECONDS, BLOOM, ACTS, LETTER, INES_NOTE, FLASHLIGHT_CARD, CASE_CARD, PLATES_CARD, ANSELM_POSTCARD, GAS_CARD, GAS_SCRAP, GLAZE_CARD,
  LIGHT_TABLE_CARD, GROTTO_CARD, PUMP_CARD, STAIR_NOTE, QUEEN_PLAQUE, WINCH_CARD_PAIRS, MOTH_BOOK, HINTS, END_LINES, INES_REPLY, SIGNS,
} from './data.js';
import { heldBy, filterOf, availableHints, createPuzzle, clockMinutes, bloomAt, pumped, pairKey, info } from './rules.js';

const EYE = 1.6;
const HAND = 3.2; // how far you can walk from something you hold before you let go
const clamp01 = (k) => Math.max(0, Math.min(1, k));
const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const itemName = (id) => ITEMS[id]?.name ?? id;
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const wingOf = (id) => WINGS.find((w) => w.id === id);
// 10:05 PM from game minutes
function clockText(min) {
  const m = Math.floor(min) % (24 * 60);
  const h24 = Math.floor(m / 60), mm = m % 60;
  return `${((h24 + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${h24 >= 12 ? 'PM' : 'AM'}`;
}
// How open the Queen is (0 bud .. 1 full) at a game time
function bloomK(min) {
  const at = (h, m) => h * 60 + m;
  if (min < at(22, 40)) return 0.05;
  if (min < at(23, 40)) return 0.05 + 0.95 * ((min - at(22, 40)) / 60);
  if (min < at(24, 50)) return 1;
  if (min < at(25, 30)) return 1 - (min - at(24, 50)) / 40;
  return 0;
}

const REASONS = {
  'hands-full': 'Your hands are full. Q sets down what you carry.',
  'empty-hands': "You're not carrying anything.",
  'cant-take': "You can't take that.",
  'in-use': 'Someone is working the pump.',
  'wrong-item': "That doesn't go there.",
  'place-full': 'There\'s a wing in that gap already. Take it out first.',
  'bad-place': "That doesn't go there.",
  'not-a-filter': 'That isn\'t a filter.',
  'no-filter': 'There\'s no glass on your flashlight.',
  'already-open': "It's already open.",
  'bad-code': 'Set every dial first.',
  'wrong-code': 'The dials won\'t give. That isn\'t it.',
  locked: 'It\'s locked.',
  'already-on': 'The gas is already on.',
  'someone-else': 'Someone else has hold of that.',
  'no-handle': 'The pump has no handle. It lives in the cellar.',
  'need-two': 'It takes two: one on the brake, one on the handle.',
  'empty-frame': 'There\'s no use raising an empty frame: set the wings first.',
  'out-of-reach': 'The Lantern is up in the dome, out of reach.',
  'already-set': 'The wings are set fast now.',
  'already-lit': 'It\'s already burning.',
  'no-wings': 'Set all eight wings before you light it.',
  'no-gas': 'No gas reaches the burner: the Lantern\'s line is shut off in the cellar.',
  'no-hint': 'The moth book has nothing on that yet.',
  finished: 'The Lantern is lit.',
  'already-drained': 'The pool is already drained.',
};
const ITEM_NOTES = {
  'filter-red': 'A disc of red glass in a brass ring, clipped over your flashlight. By red light, red ink vanishes into the paper and green things go dark.',
  'filter-green': 'A disc of green glass in a brass ring. By green light, red things go dark, the way they looked to Anselm.',
  'filter-blue': 'A disc of blue glass in a brass ring.',
  'filter-violet': 'Wood\'s glass: a disc so dark a violet it\'s nearly black. By its light, uranium glass blazes green and hardly anything else shows at all.',
  'pump-handle': 'An iron bar with a wooden grip at each end: the handle for the grotto\'s pump.',
};

export function createMap(ctx) {
  registerSounds(audio);
  const { root, interactables, bounds, m } = buildWorld();
  const camera = ctx.camera;
  const flashlights = ctx.flashlights;
  let state = null, last = null, panelRefresh = null;
  let holding = null, checkAt = 0, flash = 0, nextFlash = 6, wonShown = 0;
  const sounds = { storm: null, falls: null, winch: null };
  const P = () => state?.puzzle;
  const me = () => ctx.selfId();
  const carrying = () => (state && me() ? heldBy(P(), me()) : null);
  const myFilter = () => (state && me() ? filterOf(P(), me()) : null);
  const at = (obj) => obj.getWorldPosition(new THREE.Vector3());
  const play = (name, where, opts = {}) => audio.play(name, { position: where ? (Array.isArray(where) ? where : where.isVector3 ? where.toArray() : at(where).toArray()) : undefined, ...opts });
  const feet = () => camera.position.y - (ctx.isCrouching?.() ? 1.0 : EYE);
  const names = () => (state?.players ?? []).map((pl) => pl.name).filter(Boolean).join(', ');
  const minutes = () => (state ? clockMinutes(state, ctx.hostNow()) : 22 * 60 + 5);
  const wingsFound = (p) => WINGS.filter((w) => p.items[w.id]).length;

  // ---------- Things you carry ----------
  const itemMeshes = {};
  for (const id of Object.keys(ITEMS)) {
    const mesh = makeItem(id);
    Object.assign(mesh.userData, { id: 'item', item: id });
    root.add(mesh);
    interactables.push(mesh);
    itemMeshes[id] = mesh;
  }

  // ---------- Pictures thrown by light ----------
  // the gallery panes' moths on the floor, and the numbers where two cross
  const paneThrows = Object.fromEntries(COMPASS.map((pt) => {
    const tex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; drawPaneThrow(c.getContext('2d'), 256, 256, { point: pt }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0.9 });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    mesh.rotation.x = -Math.PI / 2; mesh.visible = false; mesh.raycast = () => {}; mesh.renderOrder = 3;
    root.add(mesh);
    return [pt, { mesh, mat, hit: null, size: 0 }];
  }));
  const digitTex = Array.from({ length: 10 }, (_, n) => { const c = document.createElement('canvas'); c.width = c.height = 256; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.userData.draw = () => { drawCrossing(c.getContext('2d'), 256, 256, { n }); t.needsUpdate = true; }; t.userData.draw(); return t; });
  document.fonts?.ready.then(() => digitTex.forEach((t) => t.userData.draw())).catch(() => {});
  const crossings = Array.from({ length: 4 }, () => {
    const mat = new THREE.MeshBasicMaterial({ map: digitTex[0], transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), mat);
    mesh.rotation.x = -Math.PI / 2; mesh.visible = false; mesh.raycast = () => {}; mesh.renderOrder = 4;
    root.add(mesh);
    return { mesh, mat };
  });
  m.nocturneTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 1024; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const draw = () => { drawNocturne(c.getContext('2d'), 1024, 1024); t.needsUpdate = true; }; draw(); document.fonts?.ready.then(draw).catch(() => {}); return t; })();
  m.nocturneMat.map = m.nocturneTex;

  // ---------- Drawing the state ----------
  let drawnKey = '';
  // Things that depend on each game's answers: drawn once per game
  function drawAnswers(p) {
    const key = JSON.stringify([p.lamps, p.plates, p.glow.shells, p.table]);
    if (key === drawnKey) return;
    drawnKey = key;
    for (const l of LAMPS) {
      const L = m.lamps[l.id];
      L.label.userData.redraw(p.lamps[l.id].cat);
      if (!L.throwTex) {
        const c = document.createElement('canvas'); c.width = c.height = 512;
        L.throwTex = new THREE.CanvasTexture(c); L.throwTex.colorSpace = THREE.SRGBColorSpace; L.throwCanvas = c;
        L.throwMat.map = L.throwTex;
      }
      drawLampThrow(L.throwCanvas.getContext('2d'), 512, 512, { spots: p.lamps[l.id].spots, motif: l.id, seed: l.id.length });
      L.throwTex.needsUpdate = true;
    }
    p.plates.forEach((pl, i) => {
      const P2 = m.plates[i];
      const draw = (tex, light) => { const c = tex.userData.canvas; drawPlate(c.getContext('2d'), c.width, c.height, { ...pl, light, seed: i + 1 }); tex.needsUpdate = true; };
      draw(P2.whiteTex, 'white'); draw(P2.redTex, 'red');
      document.fonts?.ready.then(() => { draw(P2.whiteTex, 'white'); draw(P2.redTex, 'red'); }).catch(() => {});
    });
    m.shells.forEach((s, i) => s.numTex.userData.redraw(p.glow.shells[i]));
    tileKey = ''; cartoonKey = '';
  }

  // Where an item is drawn: its place, someone's hands, the lantern, the floor, or nowhere
  function placeItem(id, mesh, p) {
    const where = p.items[id];
    Object.assign(mesh.userData, { reachable: false, holder: null, onLantern: null, onPump: false });
    mesh.visible = false;
    if (!where || where.startsWith('f:')) return;
    if (where.startsWith('p:')) { mesh.userData.holder = where.slice(2); mesh.visible = mesh.userData.holder !== me(); return; }
    mesh.visible = true;
    mesh.rotation.set(0, 0, 0);
    if (where === 'floor') {
      const d = p.dropped[id] ?? [0, 0, 0];
      mesh.position.set(d[0], d[1] + (FILTERS[id] ? 0.016 : id === 'pump-handle' ? 0.04 : 0.025), d[2]);
      mesh.rotation.y = (id.length * 1.7) % (Math.PI * 2);
      if (!FILTERS[id] && id !== 'pump-handle') mesh.rotation.set(-Math.PI / 2, 0, (id.length * 1.7) % (Math.PI * 2)); // a wing lies flat
      mesh.userData.reachable = true;
      return;
    }
    if (where === 'crown' || where.startsWith('slot-')) { mesh.userData.onLantern = where; mesh.userData.reachable = p.lantern.at === 'down' && (where === 'crown' || !p.lantern.set); return; }
    if (where === 'pump') { mesh.userData.onPump = true; return; }
    const pos = PLACE_AT[where]?.[id];
    if (!pos) { mesh.visible = false; return; }
    mesh.position.set(...pos);
    if (WINGS.some((w) => w.id === id)) mesh.rotation.set(-Math.PI / 2, 0, 0); // a wing lies flat on its glass
    if (where === 'pool') mesh.rotation.set(-Math.PI / 2, 0, id.length);
    mesh.userData.reachable = true;
  }

  function apply(next) {
    state = next;
    const p = next.puzzle, q = last;
    last = JSON.parse(JSON.stringify(p));
    const live = Boolean(q);
    drawAnswers(p);
    for (const [id, mesh] of Object.entries(itemMeshes)) placeItem(id, mesh, p);
    // the case, the hatch, the workshop door, the cellar
    m.caseLid.rotation.x = p.caseOpen ? -1.9 : 0;
    m.hatchLeaves.forEach(({ pivot, s }) => { pivot.rotation.z = p.hatch ? -s * (Math.PI / 2) * 0.98 : 0; });
    m.atelierDoor.rotation.y = p.atelier ? -Math.PI / 2 * 0.96 : 0;
    m.stairGate.rotation.y = p.stair.open ? -Math.PI / 2 * 0.95 : 0;
    m.valves.forEach((v, i) => {
      v.mat.color.set(VALVE_PAINTS[p.valves.paints[i]].color);
      v.wheel.rotation.x = p.valves.open[i] ? Math.PI / 2 : 0;
      v.flag.visible = p.valves.open[i];
    });
    m.cupboardDoor.rotation.y = p.gas ? Math.PI / 2 * 0.95 : 0;
    m.gaugeNeedle.rotation.x = p.gas ? -1.2 : 0.9;
    m.kilnDrawer.position.x = -29 + 1.3 + (p.kiln.open ? 0.5 : 0);
    m.lockLid.rotation.x = p.panes.open ? -1.8 : 0;
    m.poolHit.visible = !p.glow.drained;
    m.grottoBlock.visible = !p.pump.open; // nobody gets into the grotto until the gate is all the way up
    m.lanternParts.flame.visible = p.lantern.lit;
    if (live) {
      if (!q.hatch && p.hatch || !q.atelier && p.atelier || !q.stair.open && p.stair.open || !q.pump.open && p.pump.open) ctx.emit?.('colliders-changed');
      announce(q, p);
    } else ctx.emit?.('colliders-changed');
    if (holding && p.holds[holding]?.id !== me()) holding = null;
    panelRefresh?.();
  }

  // What everyone hears and reads when something changes
  function announce(q, p) {
    const say = (text, ms = 6000) => ctx.toast(text, ms);
    if (!q.started && p.started) { say('A second keeper is here. Under the dome, the Queen of the Night has begun to open. 10:05 PM', 7000); play('nb-chime', null, { volume: 0.5 }); }
    if (!q.caseOpen && p.caseOpen) { say('The filter case\'s lid springs up: red, green and blue glass, and the first of the Lantern\'s wings'); play('nb-unlock', m.caseLid, { volume: 0.7 }); }
    if (!q.hatch && p.hatch) { say(`The cellar hatch\'s leaves swing up: Anselm's numbers. Something glints on the top step · ACT 2 · ${ACTS[2]}`, 8000); play('nb-unlock', [0, 0, -7], { volume: 0.8 }); }
    if (!q.atelier && p.atelier) { say('The workshop door swings in: Ottilie\'s dragonflies', 5000); play('nb-unlock', [-14, 1.2, 0], { volume: 0.8 }); }
    if (!q.gas && p.gas) { say('Gas hisses up the Lantern\'s line, and the pipe cupboard clicks open', 7000); play('nb-hiss', [9.5, -2.5, -6], { volume: 0.8 }); }
    if (!q.kiln.open && p.kiln.open) { say('The kiln\'s drawer slides out: a disc of glass so dark a violet it\'s nearly black, and a wing', 7000); play('nb-unlock', m.kilnDrawer, { volume: 0.7 }); }
    if (!q.pump.open && p.pump.open) { say('The pool sinks and the grotto gate grinds up', 5000); play('nb-water', [23, 0, 0], { volume: 0.8 }); }
    if (q.glow.pressed.length < p.glow.pressed.length && !p.glow.drained) play('nb-chime', m.shells[0].shell, { volume: 0.45, rate: 1 + p.glow.pressed.length * 0.12 });
    if (!q.glow.drained && p.glow.drained) { say('Somewhere under the pool a sluice opens and the water drains away. Two wings lie on the bottom', 7000); play('nb-water', [23, 0, 0], { volume: 1, rate: 0.8 }); }
    if (!q.stair.open && p.stair.open) { say(`The stair gate swings open: twenty steps up to the gallery · ACT 3 · ${ACTS[3]}`, 8000); play('nb-unlock', [5.7, 1.2, -14], { volume: 0.8 }); }
    if (!q.panes.open && p.panes.open) { say('The winch\'s lock box opens: a wing. Now the brake and the handle, together', 7000); play('nb-unlock', WINCH.box, { volume: 0.7 }); }
    if (q.lantern.at !== p.lantern.at) {
      if (p.lantern.at === 'down') say(`The Moth Lantern comes down out of the dark and hangs over the Queen. Its crown holds the last wing · ${ACTS[4]}`, 8000);
      else if (!p.won) say('The Lantern rises back into the dome, dark. It has to be lit while it\'s down.', 7000);
      play('nb-clunk', m.lantern, { volume: 0.8 });
    }
    if (!q.lantern.set && p.lantern.set) { say('The frame closes with a click: every wing in its place. Now light it, and raise it', 7000); play('nb-chime', m.lantern, { volume: 0.7 }); }
    if (!q.lantern.lit && p.lantern.lit) { say('A match, the burner, a soft whump: the Lantern is burning. Wind it up to the dome!', 7000); play('nb-match', m.lantern, { volume: 0.9 }); }
    if (!q.won && p.won) { play('nb-ending', null, { volume: 0.9, bus: 'music' }); say('The Lantern reaches the dome, and the dome fills with light', 8000); }
  }

  // ---------- Every frame ----------
  const tmp = new THREE.Vector3();
  let tileKey = '', cartoonKey = '', t = 0;
  function update(dt) {
    t += dt;
    const p = P();
    const now = ctx.hostNow();
    // the storm: lightning now and then (it clears when the Lantern is lit)
    if (!p?.won) {
      nextFlash -= dt;
      if (nextFlash < 0) { flash = 1; nextFlash = 14 + Math.random() * 22; setTimeout(() => play('nb-thunder', null, { volume: 0.55, bus: 'music' }), 600 + Math.random() * 1500); }
    }
    flash = Math.max(0, flash - dt * 3.5);
    const flicker = flash > 0 ? flash * (0.6 + Math.sin(t * 60) * 0.4) : 0;
    m.hemi.intensity = 1.0 + flicker * 2.5;
    m.moon.intensity = (p?.won ? 1.0 : 0.5) + flicker * 3;
    for (const mat of m.windowMats) mat.emissiveIntensity = 0.22 + flicker * 1.2;
    m.dome.material.emissiveIntensity = (p?.won ? 0.4 : 0.28) + flicker * 0.9;
    m.fallTex.offset.y = (m.fallTex.offset.y + dt * 0.9) % 1; // a growing offset slides the picture down
    // the Queen opens as the clock runs
    const min = minutes();
    m.queen.userData.open(p?.started ? bloomK(min) : 0.05);
    m.queen.userData.moths.forEach((mo, i) => { const a = t * (0.9 + i * 0.3) + i * 3; mo.position.set(Math.cos(a) * 0.7, 1.2 + Math.sin(a * 1.7) * 0.2, Math.sin(a) * 0.7); mo.rotation.y = -a; mo.children.forEach((w, k) => { w.rotation.y = (k ? -1 : 1) * Math.sin(t * 18 + i) * 0.7; }); });
    if (!p) return;

    // ----- The Lantern on its winch -----
    const from = p.lantern.at === 'up' ? LANTERN.up : LANTERN.down, to = p.lantern.at === 'up' ? LANTERN.down : LANTERN.up;
    const b = p.holds.brake, c = p.holds.crank;
    const winding = b && c && b.id !== c.id;
    let y = from;
    if (winding) {
      const since = Math.max(b.since, c.since, p.lantern.movedAt);
      const k = clamp01((now - since) / (WINCH_SECONDS * 1000));
      y = from + (to - from) * ease(k);
      m.crank.rotation.x = -k * 40;
      m.drum.rotation.x = -k * 40;
      if ((holding === 'brake' || holding === 'crank') && k >= 1 && t > checkAt) { checkAt = t + 0.7; act('winch-check'); }
      if (!sounds.winch) sounds.winch = audio.emitter('nb-ratchet', { position: [2, 7.8, -13.6], volume: 0.5 });
    } else if (sounds.winch) { sounds.winch.stop(); sounds.winch = null; }
    m.brake.rotation.x = b ? -0.35 : 0.35;
    const L = m.lantern;
    L.position.y += (y - L.position.y) * Math.min(1, dt * (winding ? 20 : 3));
    L.rotation.y = Math.sin(t * 0.3) * 0.02;
    const top = L.position.y + LANTERN.h / 2 + 0.46;
    m.cable.position.set(0, (top + m.cableTop.y) / 2, 0);
    m.cable.scale.y = Math.max(0.01, m.cableTop.y - top);
    // the flame, and its light
    const lit = p.lantern.lit;
    const glowK = p.won ? clamp01((now - p.wonAt) / 6000) : 0;
    m.lanternLight.position.copy(L.position);
    m.lanternLight.intensity = lit ? (p.won ? 40 + glowK * 260 : 18) * (0.92 + Math.sin(t * 9) * 0.05 + Math.sin(t * 23) * 0.03) : 0;
    if (lit) m.lanternParts.flame.scale.set(1, 1.8 + Math.sin(t * 13) * 0.15, 1);
    m.nocturne.visible = p.won;
    m.nocturneMat.opacity = glowK * 0.95;
    // things set in the Lantern ride with it
    for (const [id, mesh] of Object.entries(itemMeshes)) {
      const on = mesh.userData.onLantern;
      if (!on) continue;
      if (on === 'crown') { mesh.position.copy(L.position).add(L.userData.crownAt); mesh.rotation.set(0, t * 0.3, 0); continue; }
      const pt = on.slice(5), d = pointDir(pt);
      mesh.position.copy(L.position).addScaledVector(d, LANTERN.r * 0.92);
      mesh.rotation.set(0, Math.atan2(d.x, d.z), 0);
    }

    // ----- The pump and the grotto gate -----
    const pumpedS = p.pump.open ? PUMP_SECONDS : pumped(p, now);
    const pk = clamp01(pumpedS / PUMP_SECONDS);
    const pumping = !p.pump.open && (p.holds['pump-a'] || p.holds['pump-b']);
    m.pumpPivot.rotation.x = pumping ? Math.sin(t * (p.holds['pump-a'] && p.holds['pump-b'] ? 9 : 5)) * 0.35 : 0;
    const handle = itemMeshes['pump-handle'];
    if (handle.userData.onPump) { handle.visible = true; handle.position.copy(m.pumpPivot.position); handle.rotation.set(m.pumpPivot.rotation.x, 0, 0); }
    // while pumping the gate strains up a hand's width at most (still shut); it lifts once the pump is done
    const gateY = p.pump.open ? 3.0 : pk * 0.25;
    m.grottoGate.position.y += (gateY - m.grottoGate.position.y) * Math.min(1, dt * 4);
    const water = p.glow.drained ? -0.6 : 0.2 - pk * 0.25;
    m.water.position.y += (water - m.water.position.y) * Math.min(1, dt * 0.8);
    m.water.visible = m.water.position.y > -0.27;
    if (pumping && Math.floor(t * 1.6) !== Math.floor((t - dt) * 1.6)) play('nb-pump', m.pumpPivot, { volume: 0.4, rate: 0.9 + Math.random() * 0.2 });
    if ((holding === 'pump-a' || holding === 'pump-b') && !p.pump.open && pumpedS >= PUMP_SECONDS && t > checkAt) { checkAt = t + 0.7; act('pump-check'); }
    // let go when you walk away from what you hold
    if (holding) {
      const spot = holding === 'brake' ? new THREE.Vector3(...WINCH.brake) : holding === 'crank' ? new THREE.Vector3(...WINCH.crank) : m.pumpPivot.position;
      if (spot.distanceTo(camera.position) > HAND) release();
    }

    // ----- What the flashlights show -----
    dtNow = dt;
    reveal(p);

    // other keepers carry things in front of them
    for (const mesh of Object.values(itemMeshes)) {
      const holder = mesh.userData.holder;
      if (!holder || holder === me()) continue;
      const other = ctx.others.get(holder);
      if (!other) { mesh.visible = false; continue; }
      mesh.visible = true;
      const yaw = other.mesh.rotation.y;
      mesh.position.copy(other.mesh.position).add(tmp.set(Math.cos(yaw) * 0.32 - Math.sin(yaw) * 0.25, 0.95, -Math.sin(yaw) * 0.32 - Math.cos(yaw) * 0.25));
      mesh.rotation.set(0, yaw, 0);
    }
    syncLoops(p);
  }

  // Everything the beams reveal, worked out each frame from where every flashlight points
  const best = (point, opts) => flashlights.lit(point, opts)[0]?.strength ?? 0;
  let dtNow = 0;
  function reveal(p) {
    const beams = flashlights.beams;
    // the lamps: a beam pointing up into a shade throws its moth on the ceiling
    for (const l of LAMPS) {
      const L = m.lamps[l.id];
      let s = 0, color = null;
      for (const { beam, strength } of flashlights.lit(L.shade, { angle: 0.5, range: 3 })) {
        if (beam.origin.y < L.shade.y - 0.06 && beam.dir.y > 0.3 && strength > s) { s = strength; color = beam.color; }
      }
      // the picture lingers a few seconds after the beam leaves (long enough to look up at it)
      L.throwMat.opacity = Math.max(Math.min(1, s * 1.6), L.throwMat.opacity - dtNow * 0.22);
      L.throwMesh.visible = L.throwMat.opacity > 0.02;
      if (color) L.throwMat.color.set(color).lerp(new THREE.Color('#ffffff'), 0.4);
    }
    // the plates: by red light the red dots wash out and Anselm's number shows
    for (const pl of m.plates) {
      const r = best(pl.center, { filter: 'red', range: 9 });
      pl.red.material.opacity = clamp01(r * 2.2);
    }
    // the kiln's test tile: where beams of two colors meet, a number fired in the glaze
    {
      const r = best(TILE.center, { filter: 'red', range: 9 }), g = best(TILE.center, { filter: 'green', range: 9 }), bl = best(TILE.center, { filter: 'blue', range: 9 });
      const on = (v) => v > 0.12;
      const mix = (a, b2, off) => (on(a) && on(b2) && !on(off) ? Math.min(1, Math.min(a, b2) * 2) : 0);
      const mixes = { gold: mix(r, g, bl), rose: mix(r, bl, g), sea: mix(g, bl, r) };
      const key = Object.values(mixes).map((v) => Math.round(v * 8)).join();
      if (key !== tileKey) { tileKey = key; m.tileTex.userData.redraw({ kiln: p.kiln, mixes }); }
      m.tile.material.emissiveIntensity = Math.max(...Object.values(mixes)) * 0.6;
      m.tileMixes = mixes;
    }
    // the light table: lit from below by the mirror, its signs glowing under Wood's glass
    {
      const lit = best(MIRROR, { angle: 0.3, range: 7 });
      const topPt = tmp.set(TABLE.x, TABLE.top, TABLE.z);
      const uv = Math.max(best(MIRROR, { filter: 'violet', angle: 0.3, range: 7 }), best(topPt, { filter: 'violet', range: 7 }));
      const lk = Math.round(clamp01(lit * 1.8) * 6), uk = Math.round(clamp01(uv * 1.8) * 6);
      const key = `${lk},${uk}`;
      if (key !== cartoonKey) { cartoonKey = key; m.cartoonTex.userData.redraw({ table: p.table, lit: lk / 6, uv: uk / 6 }); }
      m.tableTop.material.emissiveIntensity = (lk / 6) * 0.9 + (uk / 6) * 0.4;
      m.tableLight = { lit: lk / 6, uv: uk / 6 };
    }
    // the glow-worms: uranium glass blazes under Wood's glass
    m.shells.forEach((s, i) => {
      const v = best(s.at, { filter: 'violet', range: 10 });
      const trueGlow = p.glow.spots.includes(i);
      // the true ones blaze, with a halo that shows whatever your own flashlight or graphics
      // setting (and lingers a moment after the beam); the ordinary ones go dark
      s.glow = Math.max(trueGlow ? clamp01(v * 2) : 0, (s.glow ?? 0) - dtNow * 0.6);
      s.beadMat.emissive.set(s.glow > 0.02 ? PAL.uranium : '#9be07a');
      s.beadMat.emissiveIntensity = s.glow > 0.02 ? 0.25 + s.glow * 2.75 : 0.25 * (1 - clamp01(v * 2) * 0.8);
      s.halo.material.opacity = s.glow * 0.9;
      s.halo.visible = s.glow > 0.02;
    });
    {
      const v = best(m.sampleAt, { filter: 'violet', range: 8 });
      m.sampleMat.emissiveIntensity = v * 2.4;
    }
    // the gallery panes: each beam through a pane throws its moth on the floor below
    const hits = [];
    for (const pt of COMPASS) {
      const T = paneThrows[pt];
      T.mesh.visible = false; T.hit = null;
      for (const beam of beams) {
        if (!flashlights.through(beam, PANES[pt])) continue;
        if (beam.dir.y > -0.12) continue;
        const s = -beam.origin.y / beam.dir.y;
        const hit = beam.origin.clone().addScaledVector(beam.dir, s);
        if (Math.abs(hit.x) > 13.8 || Math.abs(hit.z) > 13.8) continue;
        const onBed = Math.hypot(hit.x, hit.z) < BED.r;
        hit.y = onBed ? BED.h + 0.02 : 0.03;
        const size = Math.max(1.6, PANES[pt].center.distanceTo(hit) * 0.5);
        T.mesh.position.copy(hit); T.mesh.scale.set(size, size, 1);
        T.mesh.rotation.z = Math.atan2(PANES[pt].normal.x, PANES[pt].normal.z) + Math.PI;
        T.mat.color.set(beam.color);
        T.mesh.visible = true; T.hit = hit; T.size = size;
        hits.push(pt);
        break;
      }
    }
    // where two moths overlap, the mosaic's number for that pair lights up
    let used = 0;
    for (let i = 0; i < hits.length; i++) for (let j = i + 1; j < hits.length; j++) {
      const A = paneThrows[hits[i]], B = paneThrows[hits[j]];
      if (A.hit.distanceTo(B.hit) > (A.size + B.size) * 0.5 || used >= crossings.length) continue;
      const X = crossings[used++];
      X.mesh.position.copy(A.hit).add(B.hit).multiplyScalar(0.5).setY(Math.max(A.hit.y, B.hit.y) + 0.01);
      X.mat.map = digitTex[p.panes.crossings[pairKey(hits[i], hits[j])]];
      X.mesh.visible = true;
    }
    for (let k = used; k < crossings.length; k++) crossings[k].mesh.visible = false;
  }

  function syncLoops(p) {
    if (!sounds.storm) sounds.storm = audio.emitter('nb-rain', { volume: 0.5, bus: 'music' });
    if (!sounds.falls) sounds.falls = audio.emitter('nb-falls', { position: [31, 2, -9], volume: 0.7 });
    void p;
  }
  function stopLoops() { for (const k of Object.keys(sounds)) { sounds[k]?.stop(); sounds[k] = null; } }

  // ---------- Prompts ----------
  function holdText(p, target, verb) {
    const h = p.holds[target];
    if (h?.id === me()) return `Holding… (keep E held to ${verb})`;
    if (h) return `${nameOf(h.id)} is on it`;
    return `Hold E · ${cap(verb)}`;
  }
  const nameOf = (id) => (state?.players ?? []).find((pl) => pl.id === id)?.name ?? 'Someone';
  function prompt(obj) {
    const p = P();
    if (!p) return '';
    const u = obj.userData;
    const held = carrying();
    switch (u.id) {
      case 'item': {
        if (u.onPump) return '';
        if (!u.reachable) return u.onLantern ? 'Out of reach' : '';
        if (held) return `Hands full (${itemName(held)})`;
        if (FILTERS[u.item]) return `E · Take ${itemName(u.item)} and clip it on your flashlight`;
        return `E · Pick up ${itemName(u.item)}`;
      }
      case 'keepers-box': return 'E · The keepers\' box: letters, matches, a card about flashlights';
      case 'plaque': return 'E · Read the Queen\'s plaque';
      case 'lamp': return `${cap(LAMPS.find((l) => l.id === u.lamp).name)} · no power. Shine a flashlight up into its shade`;
      case 'lamp-label': return `Cat. No. ${p.lamps[u.lamp].cat} · ${cap(LAMPS.find((l) => l.id === u.lamp).name)}`;
      case 'case': return p.caseOpen ? 'E · Read the card in the filter case\'s lid' : 'E · The filter case: a four-dial lock';
      case 'plate': return 'E · Look closely at the plates';
      case 'plates-card': return 'E · Read the museum card';
      case 'postcard': return 'E · Read the postcard';
      case 'night-gates': return 'The night gates: locked till six';
      case 'hatch': return p.hatch ? 'The cellar hatch is open' : 'E · The cellar hatch: a lock of three moth dials';
      case 'atelier-door': return p.atelier ? 'The workshop door is open' : 'E · The workshop door: a lock of two dragonfly dials';
      case 'valve': return p.gas ? 'The gas is on' : `E · Valve ${ROMAN[u.n]}: ${p.valves.open[u.n] ? 'open (turn it shut)' : 'shut (turn it open)'}`;
      case 'gas-lever': return p.gas ? 'The Lantern\'s line is open' : 'E · Try the line';
      case 'gas-card': return 'E · Read Anselm\'s card';
      case 'gas-scrap': return 'E · Read the scrap of paper';
      case 'pipe-cupboard': return p.gas ? 'The pipe cupboard' : 'The pipe cupboard: shut fast';
      case 'clockwork': return 'The clockwork for the night gates, stopped till six';
      case 'kiln': return 'Ottilie\'s kiln, long cold';
      case 'kiln-drawer': return p.kiln.open ? 'The kiln\'s drawer is open' : 'E · The kiln\'s drawer: a two-number dial';
      case 'kiln-tile': return 'E · Look at the white test tile';
      case 'glaze-card': return 'E · Read the glaze card';
      case 'samples': return 'Uranium glass samples';
      case 'light-table': return 'E · Look at the light table';
      case 'mirror': return 'A dusty mirror under the table, tilted to the side';
      case 'pump-card': return 'E · Read the sign';
      case 'grotto-gate': return p.pump.open ? 'The grotto gate is up' : 'The grotto gate, chained to the pump';
      case 'pump-a': case 'pump-b': {
        if (p.pump.open) return 'The pump: the pool is down';
        if (!p.pump.fitted) return held === 'pump-handle' ? 'E · Fit the handle on the pump' : 'The pump has no handle';
        return holdText(p, u.id, 'pump');
      }
      case 'pool': return p.pump.open ? 'The pool, half drained. Its sluice opens somewhere else' : 'The grotto pool, full to the brim';
      case 'grotto-card': return 'E · Read the card';
      case 'shell': return p.glow.drained ? 'A carved shell' : p.pump.open ? `E · Press shell ${p.glow.shells[u.spot]}` : `Shell ${p.glow.shells[u.spot]}`;
      case 'stair-gate': return p.stair.open ? 'The stair gate is open' : 'E · The stair gate: four moth dials';
      case 'pane': return `The ${COMPASS_NAMES[u.point]} pane (${u.point}): a moth etched in the glass. Crouch and shine a flashlight down through it`;
      case 'winch-box': return p.panes.open ? 'The winch\'s lock box' : 'E · The winch\'s lock: three dials';
      case 'winch-card': return 'E · Read the winch card';
      case 'brake': return p.panes.open ? holdText(p, 'brake', 'hold the brake off') : 'The brake lever: locked';
      case 'crank': return p.panes.open ? holdText(p, 'crank', 'wind') : 'The winch handle: locked';
      case 'slot': {
        if (p.lantern.at !== 'down') return 'Out of reach';
        const w = p.lantern.slots[u.point];
        if (p.lantern.set) return p.lantern.lit ? 'The Lantern is burning. Wind it up to the dome!' : 'E · Strike one of Ines\'s matches and light the burner';
        if (held?.startsWith('wing-')) return w ? `${u.point}: ${itemName(w)} is in this gap` : `E · Set ${itemName(held)} in the ${u.point} gap`;
        if (w) return held ? `Hands full (${itemName(held)})` : `E · Take ${itemName(w)} out of the ${u.point} gap`;
        if (!held && p.items['wing-8'] === 'crown') return 'E · Reach up to the crown and take Wing VIII';
        return `The ${u.point} gap (${COMPASS_NAMES[u.point]})`;
      }
      case 'crown':
        if (p.lantern.at !== 'down') return 'Out of reach';
        if (p.items['wing-8'] === 'crown') return held ? `Hands full (${itemName(held)})` : 'E · Take Wing VIII from the Lantern\'s crown';
        return 'The Lantern\'s crown';
      case 'burner': {
        if (p.lantern.at !== 'down') return 'Out of reach';
        if (p.lantern.lit) return 'The burner is lit';
        return 'E · Strike one of Ines\'s matches and light the burner';
      }
      case 'lantern':
        if (p.lantern.at === 'down' && !held && p.items['wing-8'] === 'crown') return 'E · Reach up to the crown and take Wing VIII';
        return p.lantern.at === 'down' ? 'The Moth Lantern' : 'The Moth Lantern, up in the dark';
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
      if (['keep-pumping', 'keep-winding', 'not-holding'].includes(res.reason)) return;
      if (res.reason === 'resetting') return ctx.toast(`The line's safety cock is still resetting (${res.left}s).`);
      if (res.reason === 'knock') { play('nb-knock', [9.7, -2.5, -7], { volume: 0.8 }); return ctx.toast(`The pipes knock and the safety cock trips: nothing reaches the line. It resets in ${GAS_LOCK_SECONDS} seconds.`, 6000); }
      if (res.reason === 'wrong-shell') { play('nb-wrong', null, { volume: 0.5 }); return ctx.toast(res.changed ? 'The shell clicks back out, and so do the others: start again from the top.' : 'The shell clicks back out.', 4500); }
      if (res.reason === 'wrong-code' && res.mix) return ctx.toast(`The dial won't give. (That's the ${res.mix === 'rose' ? 'rose' : 'sea-blue'} glaze's number.)`, 5000);
      if (action === 'winch-check' && res.reason === 'empty-frame') { release(); return ctx.toast(REASONS['empty-frame']); }
      ctx.toast(REASONS[res.reason] ?? "That didn't work.");
      if (res.reason === 'wrong-code') play('nb-wrong', null, { volume: 0.5 });
      return;
    }
    switch (action) {
      case 'hint': {
        const h = HINTS.find((x) => x.id === res.puzzle);
        if (!mine && h) ctx.toast(`Moth book · ${h.name}: ${h.hints[res.level - 1]}`, 9000);
        play('nb-page', null, { volume: 0.4 });
        break;
      }
      case 'take':
        if (mine) {
          play('nb-glass', null, { volume: 0.5 });
          if (FILTERS[res.item]) act('fit');
          else if (res.item.startsWith('wing-')) ctx.toast(`${itemName(res.item)}: a ${wingOf(res.item).sign} stamped on its brass edge. ${wingsFound(P())} of 8 found`, 5000);
        }
        break;
      case 'fit':
        if (mine) ctx.toast(`${cap(itemName(res.filter))} is clipped over your flashlight${res.off ? `; ${itemName(res.off)} came off into your hands (Q sets it down)` : ''}. Q takes it off.`, 5500);
        break;
      case 'unfit': if (mine) ctx.toast(`You unclip ${itemName(res.filter)}: it's in your hands now. Q sets it down.`, 4500); break;
      case 'drop': case 'put-back': if (mine) play('nb-glass', null, { volume: 0.35, rate: 0.8 }); break;
      case 'valve': play('nb-valve', [9.55, -2.55, -10.2 + payload.n * 1.1], { volume: 0.6 }); break;
      case 'shell': if (mine && !res.drained) ctx.toast(`The shell sinks in and stays down (${res.pressed})`, 2500); break;
      case 'slot':
        play('nb-glass', m.lantern, { volume: 0.6 });
        if (res.full && !res.set) ctx.toast(`All eight gaps are full, but the frame won't close: ${res.right} of 8 wings are in their right places.`, 6500);
        break;
      case 'fit-handle': if (mine) ctx.toast('The handle drops onto the pump. Hold E on an end to pump; two can pump together.', 5000); break;
    }
  }
  // Hold E on something (the pump's ends, the brake, the handle); let go to stop
  function hold(target) {
    return ctx.request('hold-start', { target }).then((res) => {
      if (res?.ok) { holding = target; if (target === 'crank' || target === 'brake') play('nb-clunk', target === 'brake' ? WINCH.brake : WINCH.crank, { volume: 0.4, rate: 1.4 }); }
      else react('hold-start', { target }, res, true);
    });
  }
  function release() {
    if (!holding) return;
    const target = holding;
    holding = null;
    ctx.request('hold-end', { target });
  }

  function interact(obj) {
    const p = P();
    if (!p) return;
    const u = obj.userData;
    const held = carrying();
    switch (u.id) {
      case 'item':
        if (u.onPump || !u.reachable) return;
        return act('take', { item: u.item });
      case 'keepers-box': return openKeepersBox();
      case 'plaque': return openPlaque();
      case 'lamp': return ctx.toast(`${cap(LAMPS.find((l) => l.id === u.lamp).name)}: leaded glass on a bronze stem, dark with the power off.`, 4500);
      case 'lamp-label': return ctx.toast(`Stamped on the base: Cat. No. ${p.lamps[u.lamp].cat}, ${LAMPS.find((l) => l.id === u.lamp).name.replace('the ', '')}`, 4500);
      case 'case':
        if (p.caseOpen) return openNote('Ottilie\'s filter case', [CASE_CARD]);
        return keypad(4, 'case');
      case 'plate': return openPlates();
      case 'plates-card': return openNote('A museum card', [PLATES_CARD]);
      case 'postcard': return openNote('A postcard, pinned to the lightbox', [ANSELM_POSTCARD], { hand: true });
      case 'night-gates': return ctx.toast('The night gates are locked till six in the morning. The storm beats on the glass beyond.', 4500);
      case 'hatch': return p.hatch ? ctx.toast('The hatch is open: steps go down into the cellar.') : keypad(3, 'hatch', 'Three moth dials on a brass plate. Anselm\'s numbers, the postcard says.');
      case 'atelier-door': return p.atelier ? ctx.toast('The workshop door is open.') : keypad(2, 'atelier');
      case 'valve': return p.gas ? ctx.toast('The gas is on. Leave the valves be.') : act('valve', { n: u.n });
      case 'gas-lever':
        if (p.gas) return ctx.toast('The Lantern\'s line is open.');
        play('nb-clunk', m.gasLever, { volume: 0.5 });
        return act('gas');
      case 'gas-card': return openNote('Anselm\'s card', [GAS_CARD], { hand: true });
      case 'gas-scrap': return openNote('A scrap in Ottilie\'s hand', [GAS_SCRAP], { hand: true });
      case 'pipe-cupboard': return ctx.toast(p.gas ? 'The pipe cupboard.' : 'The pipe cupboard is shut fast. It opens with the gas, says a plate on it.');
      case 'clockwork': return ctx.toast('The clockwork for the night gates. It opens them at six; nothing will make it hurry.', 4500);
      case 'kiln': return ctx.toast('Ottilie\'s kiln, long cold. A drawer on its side has a dial.', 4000);
      case 'kiln-drawer': return p.kiln.open ? ctx.toast('The drawer is open.') : keypad(2, 'kiln');
      case 'kiln-tile': return openTile();
      case 'glaze-card': return openNote('The glaze card', [GLAZE_CARD]);
      case 'samples': return ctx.toast('A tray of uranium glass samples. The label: "glows under Wood\'s glass".', 4500);
      case 'light-table': case 'mirror': return openTable();
      case 'pump-card': return openNote('A sign by the gate', [PUMP_CARD]);
      case 'grotto-gate': return ctx.toast(p.pump.open ? 'The gate is up.' : 'The gate is chained to the pump beside it.');
      case 'pump-a': case 'pump-b':
        if (p.pump.open) return ctx.toast('The pool is down and the gate is up.');
        if (!p.pump.fitted) return held === 'pump-handle' ? act('fit-handle') : ctx.toast(REASONS['no-handle']);
        return hold(u.id);
      case 'pool': return ctx.toast(p.pump.open ? 'The pool is half down. Its sluice must open from somewhere else.' : 'The pool is full. Something glints on the bottom, too deep to see.', 4500);
      case 'grotto-card': return openNote('A card in the grotto', [GROTTO_CARD], { hand: true });
      case 'shell':
        if (p.glow.drained) return ctx.toast('The pool has drained.');
        if (!p.pump.open) return ctx.toast('Shell ' + p.glow.shells[u.spot] + '.');
        play('nb-shell', m.shells[u.spot].shell, { volume: 0.6 });
        return act('shell', { n: p.glow.shells[u.spot] });
      case 'stair-gate': return p.stair.open ? ctx.toast('The gate is open.') : openStair();
      case 'pane': return ctx.toast(`The ${COMPASS_NAMES[u.point]} pane: a moth etched in pale glass. Crouch at the rail (C) and shine a flashlight down through it: its moth lands on the floor where you aim.`, 6000);
      case 'winch-box': return p.panes.open ? ctx.toast('The lock box is open.') : keypad(3, 'winch-lock', 'Three dials on the winch\'s lock box.');
      case 'winch-card': return openNote('The winch card', [WINCH_CARD_PAIRS(p.panes.pairs)]);
      case 'brake': case 'crank':
        if (!p.panes.open) return ctx.toast('The winch is locked.');
        if (p.won) return undefined;
        return hold(u.id);
      case 'slot': {
        if (p.lantern.at !== 'down') return ctx.toast(REASONS['out-of-reach']);
        if (p.lantern.set) return p.lantern.lit ? ctx.toast('It\'s burning. Now the winch: brake and handle, together.') : act('light');
        const w = p.lantern.slots[u.point];
        if (held?.startsWith('wing-')) return act('slot', { point: u.point });
        if (w && !held) return act('take', { item: w });
        if (held) return ctx.toast(REASONS['wrong-item']);
        if (p.items['wing-8'] === 'crown') return act('take', { item: 'wing-8' });
        return ctx.toast(`The ${COMPASS_NAMES[u.point]} gap. A wing goes here.`);
      }
      case 'crown': if (p.items['wing-8'] === 'crown' && p.lantern.at === 'down') return act('take', { item: 'wing-8' }); return undefined;
      case 'burner': return p.lantern.lit ? undefined : act('light');
      case 'lantern':
        if (p.lantern.at === 'down' && !held && p.items['wing-8'] === 'crown') return act('take', { item: 'wing-8' });
        return ctx.toast(p.lantern.at === 'down' ? 'The Moth Lantern: eight gaps in a brass frame, the top bar marked N, a burner inside.' : REASONS['out-of-reach'], 4500);
    }
    return undefined;
  }
  function keypad(length, action, intro) {
    if (intro) ctx.toast(intro, 4000);
    play('nb-click', null, { volume: 0.4 });
    ctx.openKeypad({ length, submit: async (code) => (await act(action, { code })).ok });
  }

  // Where a thing set down comes to rest: half a meter ahead, short of any wall, on top of
  // whatever is under that spot (floor, step, table), so it never sinks out of sight
  const dropRay = new THREE.Raycaster();
  const solidHit = (from, dir, far) => {
    dropRay.set(from, dir); dropRay.far = far;
    for (const h of dropRay.intersectObject(root, true)) {
      const o = h.object;
      if (!o.isMesh || o.material?.visible === false || o.material?.transparent) continue;
      let shown = true; for (let q = o; q; q = q.parent) { if (!q.visible || Object.values(itemMeshes).includes(q)) { shown = false; break; } }
      if (shown) return h;
    }
    return null;
  };
  function dropSpot() {
    const c = camera.position, f = feet();
    const dir = new THREE.Vector3(); camera.getWorldDirection(dir); dir.y = 0; dir.normalize();
    const from = new THREE.Vector3(c.x, f + 0.3, c.z);
    const wall = solidHit(from, dir, 0.8);
    const reach = wall ? Math.max(0, wall.distance - 0.3) : 0.5;
    const spot = from.addScaledVector(dir, reach);
    spot.y = c.y + 0.1;
    const below = solidHit(spot, new THREE.Vector3(0, -1, 0), c.y - f + 1.5);
    return [spot.x, below ? below.point.y + 0.01 : f + 0.01, spot.z];
  }

  // Q: set down what you carry at your feet (or take the glass off your flashlight)
  function setDown() {
    const held = carrying();
    if (!held) { if (myFilter()) act('unfit'); return; }
    act('drop', { at: dropSpot() });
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
    const c = h('canvas', { width: w, height: hh, style: `width:auto;max-width:100%;max-height:52vh;margin:0 auto;display:block;border:3px solid #0a0a0c;border-radius:6px;${style}` });
    const g = c.getContext('2d');
    c.redraw = (...args) => draw(g, w, hh, ...args);
    c.redraw();
    document.fonts?.ready.then(() => c.redraw()).catch(() => {});
    return c;
  };
  // a canvas drawn again and again while it's on screen (things the flashlights change)
  const live = (c, every = 150) => { const timer = setInterval(() => { if (!c.isConnected) { clearInterval(timer); return; } c.redraw(); }, every); return c; };
  function openNote(title, texts, { hand = false } = {}) {
    play('nb-page', null, { volume: 0.4 });
    open(title, (b) => b.append(h('div', { class: 'paper', style: hand ? 'font-style:italic' : '', textContent: texts.join('\n\n') })));
  }
  function openKeepersBox() {
    play('nb-page', null, { volume: 0.4 });
    open('The keepers\' box', (b) => {
      b.append(h('div', { class: 'paper', textContent: LETTER }),
        h('div', { class: 'paper', style: 'font-style:italic', textContent: INES_NOTE }),
        h('div', { class: 'paper', textContent: FLASHLIGHT_CARD }),
        h('p', { class: 'note', textContent: 'Also in the box: a book of matches, its cover inked "NOT in the glasshouse. Ines means it."' }));
    }, { wide: true });
  }
  function openPlaque() {
    play('nb-page', null, { volume: 0.4 });
    open('The Queen\'s plaque', (b) => b.append(h('div', { class: 'paper', textContent: `${QUEEN_PLAQUE}\n\nWhat to look for: ${Object.values(QUEEN_PARTS).map((x) => x.says).join('; ')}.` })));
  }
  // The six plates, as they look right now (by red light where a red beam falls on them)
  function openPlates() {
    play('nb-glass', null, { volume: 0.3 });
    open('Ottilie\'s color plates', (b) => {
      const p = P();
      const row = h('div', { style: 'display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:8px 0' });
      p.plates.forEach((pl, i) => {
        const c = canvas(256, 256, (g, w, hh) => drawPlate(g, w, hh, { ...pl, light: m.plates[i].red.material.opacity > 0.5 ? 'red' : 'white', seed: i + 1 }), 'max-height:22vh;border:none');
        let shown = null;
        c.redraw = ((orig) => () => { const now = m.plates[i].red.material.opacity > 0.5; if (now !== shown) { shown = now; orig(); } })(c.redraw);
        row.append(h('div', { style: 'text-align:center' }, live(c, 200), h('small', { textContent: `Plate ${i + 1}${pl.mark ? ` · a ${pl.mark} on the rim` : ''}` })));
      });
      b.append(h('div', { class: 'paper', textContent: PLATES_CARD }), row, h('p', { class: 'note', textContent: 'The lightbox shines through them. A flashlight shone on a plate changes how it looks here.' }));
    }, { wide: true });
  }
  function openTile() {
    play('nb-glass', null, { volume: 0.3 });
    open('The test tile', (b) => {
      const c = canvas(512, 512, (g, w, hh) => drawKilnTile(g, w, hh, { kiln: P().kiln, mixes: m.tileMixes ?? {} }), 'max-height:40vh');
      b.append(live(c), h('div', { class: 'paper', textContent: GLAZE_CARD }));
    });
  }
  function openTable() {
    play('nb-page', null, { volume: 0.3 });
    open('The light table', (b) => {
      const c = canvas(1024, 680, (g, w, hh) => drawCartoon(g, w, hh, { table: P().table, ...(m.tableLight ?? { lit: 0, uv: 0 }) }), 'max-height:44vh');
      b.append(live(c, 200), h('div', { class: 'paper', style: 'font-style:italic', textContent: LIGHT_TABLE_CARD }),
        h('p', { class: 'note', textContent: 'A thick vellum cartoon on frosted glass, a mirror under it. It shows what the flashlights on it show.' }));
    }, { wide: true });
  }
  // The stair gate: four moth dials, each turned to light or dark, for four of the Queen's parts
  function openStair() {
    const p = P();
    const set = p.stair.parts.map(() => null);
    play('nb-click', null, { volume: 0.4 });
    open('The stair gate', (b) => {
      const draw = () => {
        const row = h('div', { style: 'display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin:12px 0' }, p.stair.parts.map((part, i) => h('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:6px' },
          h('div', { textContent: `Her ${QUEEN_PARTS[part].name}`, style: 'font-weight:600' }),
          h('button', { type: 'button', style: `min-width:110px;margin:0;${set[i] === 'dark' ? 'background:#14121c;color:#efe3c4' : set[i] === 'light' ? 'background:#efe3c4;color:#14121c' : ''}`, textContent: set[i] ? cap(set[i]) : '· · ·', 'aria-label': `dial ${i + 1}`,
            on: { click: () => { set[i] = set[i] === 'light' ? 'dark' : 'light'; play('nb-click', null, { volume: 0.4 }); draw(); } } }))));
        b.replaceChildren(h('div', { class: 'paper', textContent: `Four moth-shaped dials, each turning between LIGHT and DARK, a part of the Queen engraved over each. A note tied to the bars, in Anselm's hand: "${STAIR_NOTE}"` }), row,
          h('button', { type: 'button', class: 'primary', disabled: set.some((s) => !s), textContent: set.some((s) => !s) ? 'Turn every dial' : 'Try the gate', on: { click: () => act('stair', { shades: set }).then((r) => { if (r.ok) ctx.closePanel(); }) } }));
      };
      draw();
      panelRefresh = () => { if (P().stair.open) ctx.closePanel(); };
    });
  }
  function openHints() {
    play('nb-page', null, { volume: 0.5 });
    open('The moth book', (b) => {
      const body = h('div', { class: 'list' });
      const out = h('div', { class: 'screen-text', textContent: `${MOTH_BOOK}\nPick what you're stuck on: a nudge, then a clue, then the answer, for everyone.` });
      const draw = () => {
        const p = P();
        const ids = [...new Set([...availableHints(p), ...Object.keys(p.hints)])];
        body.replaceChildren(...ids.map((id) => {
          const hp = HINTS.find((x) => x.id === id);
          const used = p.hints[id] ?? 0;
          return h('button', { type: 'button', on: { click: () => act('hint', { puzzle: id }).then((r) => { if (r.ok) out.textContent = `${hp.name} · ${r.level}/3\n${hp.hints[r.level - 1]}`; }) } },
            hp.name, h('small', { textContent: used ? `${used} of 3 hints read` : 'No hints yet' }));
        }));
      };
      draw();
      b.append(out, body);
      panelRefresh = draw;
    });
  }
  // R: look at what you carry (or the glass on your flashlight)
  function read() {
    const id = carrying() ?? myFilter();
    if (!id) return ctx.toast('Your hands are empty, and your flashlight is bare.');
    play('nb-page', null, { volume: 0.3 });
    const w = wingOf(id);
    if (!w) return open(cap(itemName(id)), (b) => b.append(h('div', { class: 'paper', textContent: ITEM_NOTES[id] ?? '' })));
    return open(itemName(id), (b) => b.append(
      canvas(256, 256, (g, ww, hh) => { g.fillStyle = '#14121c'; g.fillRect(0, 0, ww, hh); g.save(); g.translate(ww / 2, hh / 2); drawSign(g, w.sign, ww * 0.3, PAL.brass); g.restore(); }, 'max-height:24vh'),
      h('div', { class: 'paper', textContent: `${itemName(id)}: a curved piece of leaded glass, a quarter of a moth's wing, in a brass edge. Stamped on the edge: a ${w.sign}.` })));
  }

  // Before any room state (behind the lobby): the garden as it starts
  {
    const start = createPuzzle();
    drawAnswers(start);
    for (const [id, mesh] of Object.entries(itemMeshes)) placeItem(id, mesh, start);
    m.valves.forEach((v, i) => v.mat.color.set(VALVE_PAINTS[start.valves.paints[i]].color));
  }
  void SIGNS; void BLOOM; void DISPLAY; void info;

  return {
    root,
    background: '#05060c',
    fog: new THREE.Fog('#05060c', 30, 80),
    bounds,
    interactables,
    named: { lantern: m.lantern },
    // for tests: what the flashlights show right now, and what lies along your aim
    debug: {
      throws: () => Object.fromEntries(COMPASS.map((pt) => [pt, paneThrows[pt].mesh.visible])),
      crossings: () => crossings.filter((x) => x.mesh.visible).map((x) => digitTex.indexOf(x.mat.map)),
      lamps: () => Object.fromEntries(LAMPS.map((l) => [l.id, +m.lamps[l.id].throwMat.opacity.toFixed(2)])),
      tile: () => m.tileMixes, table: () => m.tableLight,
      plates: () => m.plates.map((x) => +x.red.material.opacity.toFixed(2)),
      beads: () => m.shells.map((x) => +x.beadMat.emissiveIntensity.toFixed(2)),
      lantern: () => +m.lantern.position.y.toFixed(2),
      // every interactable, tried from all round at arm's length: the ones no line of sight reaches
      // (something drawn over them catches the crosshair first)
      aimAudit() {
        const rc = new THREE.Raycaster(); rc.far = 2.5;
        const shown = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
        const key = (u) => JSON.stringify([u.id, u.spot, u.point, u.n, u.item, u.lamp]);
        const bad = [];
        const seen = new Set();
        for (const o of interactables) {
          const k = key(o.userData);
          if (seen.has(k) || !shown(o)) continue;
          const c = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
          let okay = false;
          for (let e = -1; e <= 1 && !okay; e++) for (let a = 0; a < 12 && !okay; a++) {
            const dir = new THREE.Vector3(Math.sin(a * Math.PI / 6) * Math.cos(e * 0.45), Math.sin(e * 0.45), Math.cos(a * Math.PI / 6) * Math.cos(e * 0.45));
            rc.set(c.clone().addScaledVector(dir, 1.4), dir.clone().negate());
            for (const { object } of rc.intersectObject(root, true)) {
              if (!shown(object) || object.isLine || object.isPoints) continue;
              let q = object;
              while (q && !interactables.includes(q)) q = q.parent;
              if (!q && object.material?.visible === false && !object.userData.blocksAim) continue;
              if (q && key(q.userData) === k) okay = true;
              break;
            }
          }
          if (okay) seen.add(k);
        }
        for (const o of interactables) { const k = key(o.userData); if (!seen.has(k) && shown(o) && !bad.includes(k)) bad.push(k); }
        return bad;
      },
      ray() {
        const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(0, 0), camera); rc.far = 3;
        return rc.intersectObject(root, true).slice(0, 5).map(({ object, distance }) => ({ d: +distance.toFixed(2), id: object.userData.id ?? null, merged: object.userData.merged ?? null, unseen: object.material?.visible === false, block: Boolean(object.userData.blocksAim), type: object.geometry?.type, box: (() => { const b = new THREE.Box3().setFromObject(object); return [...b.min.toArray(), ...b.max.toArray()].map((v) => +v.toFixed(2)); })() }));
      },
    },
    lobbyView: { position: [0, 2.2, 10.5], lookAt: [0, 6.5, -4] },
    flashlights: { color: FLASHLIGHT_COLOR, strength: 1 },
    flashlightColor(s, id) {
      const f = s?.puzzle ? filterOf(s.puzzle, id) : null;
      return f ? { color: FILTERS[f].color, filter: FILTERS[f].filter } : { color: FLASHLIGHT_COLOR, filter: null };
    },
    help: 'WASD move · Shift sprint · Space jump · C crouch · F flashlight · E use (hold on some) · R look at what you carry · Q set it down (or take the glass off your flashlight) · H moth book · Enter chat · Esc menu',
    apply,
    prompt,
    interact,
    release,
    event(msg) {
      if (msg.type === 'flashlight') { play('nb-click', null, { volume: 0.25, rate: msg.on ? 1.2 : 0.9 }); return; }
      react(msg.action, msg.payload ?? {}, msg.result, false);
    },
    update,
    key(e) {
      if (e.code === 'KeyR') { read(); return true; }
      if (e.code === 'KeyQ') { setDown(); return true; }
      if (e.code === 'KeyH') { if (P()) openHints(); return true; }
      return false;
    },
    hud(s) {
      const p = s.puzzle;
      let status;
      if (p.won) status = 'THE LANTERN IS LIT';
      else if (!p.started) status = 'WAITING FOR A SECOND KEEPER';
      else status = `${clockText(minutes())} · ${bloomAt(minutes()).name} · WINGS ${wingsFound(p)}/8`;
      const held = carrying(), f = myFilter();
      const glass = f ? ` · flashlight: <b>${escape(FILTERS[f].name)}</b>` : '';
      const holdingText = held ? `Carrying <b>${escape(itemName(held))}</b> · <kbd>R</kbd> look · <kbd>Q</kbd> set down${glass}`
        : holding ? `Holding on… (keep <kbd>E</kbd> held)${glass}` : f ? `Flashlight: <b>${escape(FILTERS[f].name)}</b> · <kbd>Q</kbd> take it off` : '';
      return { status, holding: holdingText };
    },
    playerTag: (pl) => {
      const p = state?.puzzle;
      if (!p) return '';
      const held = heldBy(p, pl.id), f = filterOf(p, pl.id);
      const hold = Object.keys(p.holds).find((k) => p.holds[k]?.id === pl.id);
      return `${f ? ` · ${FILTERS[f].filter}` : ''}${held ? ` · ${itemName(held)}` : ''}${hold ? ` · ${hold.startsWith('pump') ? 'pump' : hold}` : ''}`;
    },
    ending(s) {
      const p = s.puzzle;
      const secs = Math.round((s.escapedAt - s.startedAt) / 1000);
      const litMin = clockMinutes(s, p.litAt || s.escapedAt);
      const stage = bloomAt(clockMinutes(s, s.escapedAt)).name;
      const line = { 'IN BUD': END_LINES.bud, OPENING: END_LINES.opening, 'IN FULL BLOOM': END_LINES.open, CLOSING: END_LINES.closing, CLOSED: END_LINES.closed }[stage];
      const n = p.hintCount;
      return {
        title: 'Nightbloom',
        lines: [
          'The Moth Lantern, lit at last: two children in a night garden, a lamp held up, moths in a ring, across the whole dome. FOR ANSELM, WHO SAW BY MOONLIGHT.',
          { text: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, stat: true },
          `Lit at ${clockText(litMin)}. ${line}`,
          n ? `${n} hint${n === 1 ? '' : 's'} from the moth book` : 'No hints: Ottilie would be proud',
          names() ? `Keepers: ${names()}` : '',
          INES_REPLY,
        ].filter(Boolean),
        delay: 9000,
      };
    },
    dispose() {
      stopLoops();
      release();
      root.traverse((o) => { o.geometry?.dispose(); });
    },
  };
}

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
