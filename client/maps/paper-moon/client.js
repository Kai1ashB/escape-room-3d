// Paper Moon, the players' side: draws the pop-up book from the room state, turns aiming and E
// into actions for the host (rules.js), opens the close-up panels (the basket's dials, the
// punch-out card, the tower clock, the folding table, the last page, ...), moves the fox along
// with the story and turns the afternoon into a moonlit night. The design is
// design/maps/04-paper-moon.md.
import * as THREE from 'three';
import { audio } from '../../audio.js';
import { buildWorld, makeItem, HOOK, SKY_MOON, HILL_Y, TOWER } from './world.js';
import { registerSounds } from './sounds.js';
import { softSolids } from '../../drop.js';
import {
  drawCard, drawKeyhole, drawClock, drawLineKey, drawDiagram, drawMoonPaper, drawLastPage, drawReply, drawNews, drawFlapInside,
} from './textures.js';
import {
  ITEMS, STORY, NOTES, FLAPS, HOUSES, LETTERS, STAMPS, FOLD_LINES, hintPuzzle, itemName, timeText,
} from './data.js';
import { heldBy, itemAt, delivered, availableHints, createPuzzle, stampsFound, LETTERBOXES } from './rules.js';
import { INTRO } from './intro.js';

const HAND = 2.5; // how far you can reach (m)
const TAKE_FROM = new Set(['basket', 'card', 'post-bag', 'letterbox-3', 'tower', 'fold-table']);
const PLACE = ['', 'THE MEADOW', 'THE VILLAGE', 'THE HILLTOP'];

const REASONS = {
  'hands-full': 'Your hands are full. Q puts back what you carry.',
  'empty-hands': "You're not carrying anything.",
  'wrong-item': "That doesn't go there.",
  'cant-take': "You can't take that.",
  'already-open': "It's already open.",
  'bad-code': 'Turn all three dials first.',
  'wrong-code': "The lid won't lift. Those aren't the right numbers.",
  'need-scissors': 'Solid lines are for cutting, but you need something to cut with.',
  'bad-key': 'Pick a key to cut out.',
  'already-cut': 'That key has already been cut out of the card: there is only a key-shaped hole left.',
  'key-out': 'One paper key at a time: try the one already cut out in the gate first.',
  'no-stamp': 'There is no stamp to see there yet.',
  'wrong-key': "The paper key won't turn: it's the wrong shape. It crumples in the lock.",
  'not-yet': 'Not yet.',
  'wrong-address': "The letterbox flap stays shut. This isn't the right house for that letter.",
  'clock-stuck': "The clock's hands are stuck fast. Someone in the village must know how it works.",
  'bad-time': 'Set both hands first.',
  'wrong-time': 'The hands spin back to twelve. That isn\'t moonrise.',
  'already-folded': 'The moon is already folded.',
  'no-paper': 'There is no paper on the folding table.',
  'bad-folds': 'Choose a line and a direction for all four folds.',
  crumpled: 'The paper crumples.',
  'already-risen': 'The moon is already up.',
  'empty-hook': "The tab won't pull: there's nothing on the hook.",
  'wrong-word': 'The ink fades again. That isn\'t the last word.',
  finished: 'The story is finished.',
  'no-hint': 'The bookworm has nothing to say about that yet.',
};

// The light through the story: afternoon, golden hour, dusk, and moonlight
const SKIES = {
  1: { hemi: ['#fff6e8', '#cfe6b8', 1.7], sun: ['#fff0d0', 2.6, [-8, 12, 10]], bg: '#bfe0ee' },
  2: { hemi: ['#ffe6c8', '#e8c9a8', 1.45], sun: ['#ffc27a', 2.5, [10, 7, 9]], bg: '#f5c9a0' },
  3: { hemi: ['#c9c8ff', '#8a7aa8', 1.15], sun: ['#ff9a7a', 1.3, [9, 4, 7]], bg: '#5b5a9a' },
  night: { hemi: ['#aab8ff', '#4a4a7a', 1.0], sun: ['#d6dcff', 1.1, [-2, 11, -3]], bg: '#2c3566' },
};
// Where the fox waits at each point in the story
const FOX = {
  1: { pos: [0.95, 0, 3.0], rot: 0 },
  2: { pos: [4.2, 0, -0.9], rot: Math.PI },
  3: { pos: [2.3, HILL_Y, -6.2], rot: 0 },
  end: { pos: [-3.85, HILL_Y, -6.4], rot: Math.PI },
};
const FOX_SAYS = {
  1: 'The little fox looks up at the empty sky, then at the gate into the village. Her ears droop.',
  2: 'The fox sniffs at the letterboxes. Nobody\'s house has a number.',
  3: 'The fox sits by the string that runs up into the sky, waiting.',
  night: 'The fox is staring up at the new moon, tail curled round her paws.',
  end: 'The fox is curled up asleep by her den. Home.',
};

export function createMap(ctx) {
  registerSounds(audio);
  const { root, interactables, m, anchors } = buildWorld();
  const camera = ctx.camera;

  // ---------- Light ----------
  const hemi = new THREE.HemisphereLight(...SKIES[1].hemi);
  const sun = new THREE.DirectionalLight(SKIES[1].sun[0], SKIES[1].sun[1]);
  sun.position.set(...SKIES[1].sun[2]);
  sun.target.position.set(0, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 45 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  root.add(hemi, sun, sun.target);
  const sky = { hemiSky: new THREE.Color(), hemiGround: new THREE.Color(), sun: new THREE.Color(), bg: new THREE.Color(SKIES[1].bg), pos: new THREE.Vector3(), target: SKIES[1] };

  // ---------- Things you carry ----------
  const itemMeshes = {};
  for (const id of Object.keys(ITEMS)) {
    const mesh = makeItem(id);
    Object.assign(mesh.userData, { id: 'item', item: id });
    root.add(mesh);
    interactables.push(mesh);
    itemMeshes[id] = mesh;
    if (/^(letter|diagram|hoot|moon)/.test(id)) mesh.userData.hold = [0.8, 0, 0]; // tipped up, so you see what's on it
  }
  const billboards = [];
  root.traverse((o) => { if (o.userData.billboard) billboards.push(o); });

  // ---------- State ----------
  let state = null;
  let lastPuzzle = null;
  let panelRefresh = null;
  let ended = 0;
  let stepsShown = 0, stepTimer = 0;
  let rising = -1; // seconds into the moon going up the string (-1: not rising)
  let crumple = 0; // the paper on the folding table shakes after a wrong fold
  let foxTarget = FOX[1];
  const sounds = { day: null, night: null, lullaby: null };
  const P = () => state?.puzzle;
  const me = () => ctx.selfId();
  const carrying = () => (state && me() ? heldBy(P(), me()) : null);
  const at = (obj) => obj.getWorldPosition(new THREE.Vector3());
  const play = (name, where, opts = {}) => audio.play(name, { position: where ? (Array.isArray(where) ? where : at(where)) : undefined, ...opts });
  const tex = (mesh) => mesh.userData.tex.userData;

  // Before any room state (behind the lobby): the book as it starts
  {
    const start = createPuzzle();
    for (const [id, mesh] of Object.entries(itemMeshes)) placeItem(id, mesh, start);
    tex(m.clock).redraw(start.clock);
    tex(m.lastPage).redraw({});
    tex(m.sky).redraw({ moon: false });
    placeFox(FOX[1], true);
  }

  // ---------- Drawing the state ----------
  function apply(next) {
    state = next;
    // (a copy of the last puzzle: on the host the room's own objects are changed in place)
    const p = next.puzzle, q = lastPuzzle;
    lastPuzzle = JSON.parse(JSON.stringify(p));
    const changed = (k) => !q || JSON.stringify(q[k]) !== JSON.stringify(p[k]);
    const live = Boolean(q); // a change seen happening (not joining late)

    // Act 1: the flaps, the basket, the card and the gate
    if (!live) for (const f of FLAPS) { m.flaps[f.id].pivot.rotation.x = p.flaps[f.id] ? -2.0 : 0; m.flaps[f.id].inside.visible = p.flaps[f.id]; }
    if (!live && p.basket) m.basketLid.rotation.x = -1.9;
    if (changed('cutKeys') || changed('gate')) tex(m.card).redraw({ cut: p.cutKeys });
    if (p.keyShape) itemMeshes['paper-key'].userData.keyFace.userData.tex.userData.redraw(p.keyShape);
    if (changed('gate')) {
      tex(m.keyhole).redraw({ open: p.gate });
      m.gateBlock.visible = !p.gate;
      ctx.emit?.('colliders-changed');
    }
    if (!live && p.gate) m.gatePivot.rotation.y = -1.7;
    // Act 2: the mail, the clock and the tower
    const done = delivered(p).map((id) => LETTERS[id].house);
    m.flags.forEach((flag, i) => { if (!live) flag.rotation.x = done.includes(i + 1) ? 0 : Math.PI / 2; });
    HOUSES.forEach((house) => { m[`neighbor${house.n}`].visible = done.includes(house.n); });
    if (changed('clock')) tex(m.clock).redraw(p.clock);
    if (changed('tower')) {
      m.towerBlock.visible = !p.tower;
      ctx.emit?.('colliders-changed');
    }
    if (!live) {
      m.towerDoor.rotation.y = p.tower ? 1.6 : 0;
      showSteps(p.tower ? m.steps.length : 0);
    }
    // Act 3: the moon, the sky and the last page
    if (changed('risen')) tex(m.sky).redraw({ moon: p.risen });
    if (!live || !p.risen) { m.skyMoon.visible = p.risen; placeSkyMoon(p.risen ? 1 : 0); }
    if (changed('risen') || changed('won')) tex(m.lastPage).redraw({ lit: p.risen, word: p.won ? 'HOME' : '', closed: p.won });
    for (const [id, mesh] of Object.entries(itemMeshes)) placeItem(id, mesh, p);
    sky.target = p.risen ? SKIES.night : SKIES[p.act];
    if (!live) snapSky();
    placeFox(foxSpot(p), !live);
    if (q) stateSounds(q, p);
    syncLoops(p);
    if (p.won && !q?.won) startEnding(live);
    panelRefresh?.();
  }

  function foxSpot(p) { return p.won ? FOX.end : FOX[p.act]; }
  function placeFox(spot, snap) {
    foxTarget = spot;
    if (snap) { m.fox.position.set(...spot.pos); m.fox.rotation.y = spot.rot; }
  }
  function placeSkyMoon(k) {
    const a = new THREE.Vector3(...HOOK), b = new THREE.Vector3(SKY_MOON[0], SKY_MOON[1], SKY_MOON[2] + 0.05);
    m.skyMoon.position.lerpVectors(a, b, k);
    m.skyMoon.scale.setScalar(0.25 + 0.75 * k);
    m.moonLight.intensity = k >= 1 ? 9 : k * 6;
  }
  function showSteps(n) {
    stepsShown = n;
    m.steps.forEach((s, i) => { s.visible = i < n; });
    const up = n >= m.steps.length;
    m.stairFlat.visible = n === 0;
    m.stairTag.visible = n === 0; // the "folded" label goes once the stair starts to rise
    ctx.emit?.('colliders-changed');
    void up;
  }
  function snapSky() {
    const t = sky.target;
    hemi.color.set(t.hemi[0]); hemi.groundColor.set(t.hemi[1]); hemi.intensity = t.hemi[2];
    sun.color.set(t.sun[0]); sun.intensity = t.sun[1]; sun.position.set(...t.sun[2]);
    sky.bg.set(t.bg);
    if (ctx.scene?.background?.isColor) ctx.scene.background.copy(sky.bg);
  }

  function stateSounds(q, p) {
    for (const f of FLAPS) if (q.flaps[f.id] !== p.flaps[f.id]) play('pm-flap', m.flaps[f.id].pivot, { rate: p.flaps[f.id] ? 1 : 0.85 });
    if (!q.basket && p.basket) {
      play('pm-chime', m.basketLid);
      ctx.toast('Click, click, click: the basket\'s lid lifts. Inside, a pair of little paper scissors, and something gold glints under the lid.', 6000);
    }
    if (q.keyShape !== p.keyShape && p.keyShape && p.items['paper-key']) play('pm-snip', m.card);
    if (!q.gate && p.gate) {
      play('pm-gate', m.gatePivot, { volume: 1 });
      play('pm-chime', m.gatePivot, { volume: 0.6, delay: 0.7 });
      ctx.toast('The paper key turns and the gate swings open · ACT 2 · THE VILLAGE. Something gold glints on the back of the padlock.', 7000);
    }
    const dq = delivered(q), dp = delivered(p);
    for (const id of dp) if (!dq.includes(id)) {
      const n = LETTERS[id].house;
      play('pm-post', m.flags[n - 1]);
      if (!p.post) ctx.toast(`A face pops up at the window and the flag goes up: ${LETTERS[id].to} has her letter`.replace('Professor Hoot has her', 'Professor Hoot has his').replace('Mr. Wick has her', 'Mr. Wick has his'), 4500);
    }
    if (!q.post && p.post) {
      play('pm-chime', null, { volume: 0.7, delay: 0.4 });
      ctx.toast('All the mail is delivered and every window lights up. There\'s something in the blue letterbox: a reply, with a gold stamp on it!', 6500);
    }
    if (!q.tower && p.tower) {
      play('pm-bell', m.clock, { volume: 1 });
      play('pm-popup', m.steps[0], { volume: 0.9, delay: 1.6 });
      ctx.toast('The clock strikes moonrise. The tower door swings open, and along the west wall a stair pops up to the hilltop · ACT 3. Something gold glints inside the tower.', 8000);
    }
    if (!q.folded && p.folded) {
      play('pm-paper', m.foldTable, { volume: 1 });
      play('pm-chime', m.foldTable, { volume: 0.7, delay: 0.4 });
      ctx.toast('Fold, fold, fold, fold: a crescent moon, silver and new', 5000);
    }
    if (q.items.moon !== 'hook' && p.items.moon === 'hook') play('pm-paper', HOOK);
    if (!q.risen && p.risen) {
      rising = 0;
      m.skyMoon.visible = true;
      play('pm-moonrise', null, { volume: 0.9, bus: 'music' });
      ctx.toast('The tab slides down and the moon climbs its string, up into the night-sky page', 6000);
    }
  }

  // Ongoing sounds: the meadow by day, crickets at dusk, the lullaby under the moon
  function syncLoops(p) {
    const night = p.act >= 3;
    if (!night && !sounds.day) sounds.day = audio.emitter('pm-meadow', { volume: 0.4, bus: 'music' });
    if (night && sounds.day) { sounds.day.stop(); sounds.day = null; }
    if (night && !sounds.night) sounds.night = audio.emitter('pm-night', { volume: 0.3, bus: 'music' });
    if (p.risen && !sounds.lullaby) sounds.lullaby = audio.emitter('pm-lullaby', { volume: 0.45, bus: 'music' });
    if (!p.risen && sounds.lullaby) { sounds.lullaby.stop(); sounds.lullaby = null; }
  }
  function stopLoops() { for (const k of Object.keys(sounds)) { sounds[k]?.stop(); sounds[k] = null; } }

  function startEnding(live) {
    ended = live ? 0.0001 : 30;
    if (live) play('pm-close', null, { volume: 0.9, bus: 'music' });
  }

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
    if (!spots) return; // in a letterbox, in the lock, up in the sky
    const here = Object.keys(p.items).filter((k) => p.items[k] === where);
    const spot = spots[Math.min(here.indexOf(id), spots.length - 1)];
    mesh.position.set(...spot.pos);
    mesh.rotation.set(...spot.rot);
    mesh.visible = !(where === 'basket' && !p.basket);
    mesh.userData.reachable = TAKE_FROM.has(where) && where !== 'post-bag'; // the bag lists its letters
    // An item lying on the folding table or in the blue letterbox acts as that place does (and the
  // moon on its hook, hanging in front of the tab, as the tab)
    mesh.userData.via = where === 'fold-table' ? { id: 'fold-table' } : where === 'letterbox-3' ? { id: 'letterbox', house: 3 } : where === 'hook' ? { id: 'tab' } : null;
  }

  // ---------- Every frame ----------
  const clock = new THREE.Clock();
  const damp = (cur, target, rate, dt) => cur + (target - cur) * Math.min(1, dt * rate);
  const tmp = new THREE.Color();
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
    for (const b of billboards) { const w = at(b); b.rotation.y = Math.atan2(camera.position.x - w.x, camera.position.z - w.z); }
    // The light eases from one time of day to the next
    const k = Math.min(1, dt * 0.6), T = sky.target;
    hemi.color.lerp(tmp.set(T.hemi[0]), k); hemi.groundColor.lerp(tmp.set(T.hemi[1]), k);
    hemi.intensity = damp(hemi.intensity, T.hemi[2], 0.6, dt);
    sun.color.lerp(tmp.set(T.sun[0]), k); sun.intensity = damp(sun.intensity, T.sun[1], 0.6, dt);
    sun.position.lerp(sky.pos.set(...T.sun[2]), k);
    sky.bg.lerp(tmp.set(T.bg), k);
    if (ctx.scene?.background?.isColor) ctx.scene.background.copy(sky.bg);
    // The paper sun turns slowly; the fox breathes
    m.sun.rotation.z = t * 0.1;
    m.foxBody.scale.y = 1.3 * (1 + Math.sin(t * 2.2) * 0.015);
    if (!p) return;
    // The fox trots to where the story has got to (a hop at a time)
    {
      const target = new THREE.Vector3(...foxTarget.pos), d = target.distanceTo(m.fox.position);
      if (d > 0.02) {
        const step = Math.min(d, dt * 2.2);
        m.fox.position.add(target.clone().sub(m.fox.position).setY(0).normalize().multiplyScalar(step));
        m.fox.position.y = damp(m.fox.position.y, foxTarget.pos[1], 1.2, dt) + (d > 0.1 ? Math.abs(Math.sin(t * 9)) * 0.08 : 0);
        if (d < 0.5 || Math.abs(m.fox.position.y - foxTarget.pos[1]) < 0.01) m.fox.position.y = d < 0.1 ? foxTarget.pos[1] : m.fox.position.y;
        if (d > 3) m.fox.position.copy(target); // too far to trot (another page): she's simply there
      }
      m.fox.rotation.y = damp(m.fox.rotation.y, foxTarget.rot, 3, dt);
    }
    // Flaps lift and fall; the basket lid opens; the gate and the tower door swing
    for (const f of FLAPS) {
      const pv = m.flaps[f.id].pivot;
      pv.rotation.x = damp(pv.rotation.x, p.flaps[f.id] ? -2.0 : 0, 6, dt);
      const inside = m.flaps[f.id].inside;
      inside.visible = p.flaps[f.id] || pv.rotation.x < -0.05;
      // the creature's card springs up as the flap lifts (a little overshoot, like a pop-up)
      const t = inside.userData.pop = p.flaps[f.id] ? Math.min(1, (inside.userData.pop ?? 0) + dt * 2.4) : 0;
      const e = 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2; // ease out, with a bounce past 1
      inside.scale.setScalar(p.flaps[f.id] ? 0.55 + 0.45 * e : 1);
    }
    m.basketLid.rotation.x = damp(m.basketLid.rotation.x, p.basket ? -1.9 : 0, 3, dt);
    m.gatePivot.rotation.y = damp(m.gatePivot.rotation.y, p.gate ? -1.7 : 0, 2, dt);
    m.towerDoor.rotation.y = damp(m.towerDoor.rotation.y, p.tower ? 1.6 : 0, 2, dt);
    // what has swung open turns solid where it stops, and so does the fox when she sits
    const rest = [];
    if (p.gate && m.gatePivot.rotation.y < -1.68) rest.push(m.gateLeaf);
    if (p.tower && m.towerDoor.rotation.y > 1.58) rest.push(m.towerLeaf);
    if (m.fox.position.distanceTo(new THREE.Vector3(...foxTarget.pos)) < 0.03) rest.push(m.foxSolid);
    else if (m.foxSolid.userData.collider) { m.foxSolid.userData.collider = false; ctx.emit?.('colliders-changed'); }
    softSolids(rest, () => ctx.emit?.('colliders-changed'));
    m.towerLamp.intensity = damp(m.towerLamp.intensity, p.tower ? 3 : 0, 2, dt);
    const done = delivered(p).map((id) => LETTERS[id].house);
    m.flags.forEach((flag, i) => { flag.rotation.x = damp(flag.rotation.x, done.includes(i + 1) ? 0 : Math.PI / 2, 4, dt); });
    for (const w of m.windows) w.mesh.material.emissiveIntensity = damp(w.mesh.material.emissiveIntensity, p.post || done.includes(w.house) ? 0.9 : 0, 2, dt);
    for (const lamp of m.lamps) lamp.material.emissiveIntensity = p.act >= 3 ? 0.9 + Math.sin(t * 2 + lamp.position.x) * 0.1 : 0.3;
    // The stair pops up one step at a time once the tower opens
    if (p.tower && stepsShown < m.steps.length && (stepTimer += dt) > 0.12) {
      stepTimer = 0;
      showSteps(stepsShown + 1);
    }
    // A wrong fold: the paper on the table shivers
    if (crumple > 0) {
      crumple -= dt;
      const mp = itemMeshes['moon-paper'];
      if (mp.visible) mp.rotation.z = Math.sin(t * 50) * 0.15 * crumple;
    }
    // The moon climbs its string
    if (rising >= 0) {
      rising += dt;
      const k2 = Math.min(1, rising / 4.5);
      placeSkyMoon(1 - (1 - k2) ** 3);
      if (k2 >= 1) rising = -1;
    } else if (p.risen) {
      m.skyMoon.rotation.z = Math.sin(t * 0.5) * 0.04;
    }
    if (ended) ended += dt;
  }

  // ---------- What the crosshair says ----------
  function prompt(obj) {
    const p = P();
    if (!p) return '';
    const u = obj.userData.via ?? obj.userData;
    const held = carrying();
    switch (u.id) {
      case 'letter': return 'E · Read the bookworm\'s note';
      case 'page': return `E · Read page ${u.page === 2 ? 3 : 1} of the story`;
      case 'flap': { const f = FLAPS.find((x) => x.id === u.flap); return p.flaps[u.flap] ? `E · Look under ${f.name} · E again to lower it` : `E · Lift ${f.name}`; }
      case 'basket':
        if (!p.basket) return 'E · The picnic basket · a three-dial lock';
        return itemAt(p, 'basket') ? `E · Take the ${itemName(itemAt(p, 'basket'))}` : 'The picnic basket · open';
      case 'card':
        if (held === 'scissors' && !p.gate) return 'E · Cut out a key';
        return 'E · Look at the punch-out card';
      case 'gate':
        if (p.gate) return '';
        return held === 'paper-key' ? 'E · Try the paper key in the padlock' : 'E · Look at the padlock through the gate';
      case 'worm': return 'E · Ask the bookworm (hints)';
      case 'news': return 'E · Read the Village News';
      case 'post-bag': {
        if (held && held in LETTERS) return `E · Put the ${itemName(held)} back in the mailbag`;
        const n = Object.values(p.items).filter((w) => w === 'post-bag').length;
        return n ? `E · The mailbag · ${n} letter${n === 1 ? '' : 's'}` : 'The mailbag · empty';
      }
      case 'house': { const h = HOUSES[u.house - 1]; return `A house with a ${h.door} door`; }
      case 'letterbox': {
        const h = HOUSES[u.house - 1];
        if (held && held in LETTERS) return `E · Post the ${itemName(held)} in the ${h.door} letterbox`;
        if (u.house === 3 && itemAt(p, 'letterbox-3')) return `E · Take ${itemName(itemAt(p, 'letterbox-3'))}`;
        return done(p, u.house) ? `The ${h.door} letterbox · its flag is up` : `The ${h.door} letterbox`;
      }
      case 'clock':
        if (p.tower) return `The tower clock · ${timeText(p.clock.hour, p.clock.minute)}, moonrise`;
        return 'E · Set the tower clock';
      case 'tower-door': return p.tower ? '' : 'The tower door · locked';
      case 'stamp': return 'E · A little gold stamp';
      case 'stair': return p.tower ? '' : 'The pop-up stair · folded flat';
      case 'fold-table':
        if (held === 'moon-paper') return 'E · Lay the silver paper on the folding table';
        if (itemAt(p, 'fold-table') === 'moon-paper') return 'E · Fold the silver paper';
        if (itemAt(p, 'fold-table') === 'moon') return held ? `Hands full (${itemName(held)})` : 'E · Take the paper moon';
        return 'The folding table';
      case 'hook':
        if (held === 'moon') return 'E · Hang the moon on the hook';
        return p.items.moon === 'hook' ? 'The moon hangs on the hook' : 'A little hook on a string into the sky';
      case 'tab': return p.risen ? '' : 'E · Pull the MOONRISE tab';
      case 'last-page': return p.won ? 'The End' : 'E · Read the last page';
      case 'den': return 'The fox\'s den';
      case 'fox': return 'E · The little fox';
      case 'item': {
        if (!u.reachable) return '';
        return held ? `Hands full (${itemName(held)})` : `E · Take the ${itemName(u.item)}`;
      }
    }
    return '';
  }
  const done = (p, house) => delivered(p).some((id) => LETTERS[id].house === house);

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
      if (res.reason === 'crumpled') {
        crumple = 1;
        play('pm-crumple', m.foldTable);
        return ctx.toast(res.right ? `The first ${res.right === 1 ? 'fold works' : `${res.right} folds work`}, then the paper crumples. You smooth it flat to try again.` : 'The very first fold goes wrong and the paper crumples. You smooth it flat to try again.', 5000);
      }
      ctx.toast(REASONS[res.reason] ?? "That didn't work.");
      if (['wrong-code', 'wrong-time', 'wrong-word', 'wrong-address', 'empty-hook'].includes(res.reason)) play('pm-wrong', null, { volume: 0.6 });
      if (res.reason === 'wrong-key') play('pm-crumple', m.gatePivot);
      return;
    }
    switch (action) {
      case 'hint': {
        const h = hintPuzzle(res.puzzle);
        if (!mine && h) ctx.toast(`The bookworm · ${h.name}: ${h.hints[res.level - 1]}`, 9000);
        play('pm-hint', null, { volume: 0.5 });
        break;
      }
      case 'take': case 'put-back': if (mine) play('pm-paper', null, { volume: 0.4, rate: 1.4 }); break;
      case 'cut': if (mine) ctx.toast(`Snip, snip, snip: you cut out key ${res.key}`, 3500); break;
      case 'clock': break;
      case 'put': if (mine && payload.place === 'post-bag') play('pm-paper', null, { volume: 0.4 }); break;
    }
  }

  function interact(obj) {
    const p = P();
    if (!p) return;
    const u = obj.userData.via ?? obj.userData;
    const held = carrying();
    switch (u.id) {
      case 'letter': play('pm-paper', null, { volume: 0.4 }); return open('A note from the bookworm', (b) => b.append(h('div', { class: 'paper', textContent: STORY.letter.join('\n\n') }), canvas(800, 360, drawLineKey, 'max-width:400px;margin-top:10px')), { wide: true });
      case 'page': play('pm-paper', null, { volume: 0.4 }); return u.page === 2 ? readLines('Fox and the Paper Moon · page 3', STORY.page2) : readLines('Fox and the Paper Moon · page 1', STORY.page1.slice(1));
      case 'flap': return act('flap', { flap: u.flap }).then((r) => { if (r?.ok && r.up) setTimeout(() => peekFlap(u.flap), 350); });
      case 'basket':
        if (!p.basket) return openDials();
        if (itemAt(p, 'basket')) return act('take', { item: itemAt(p, 'basket') });
        return ctx.toast('The basket is empty now. Something gold glints under the lid.');
      case 'card':
        if (held === 'scissors' && !p.gate) return openCard(true);
        return openCard(false);
      case 'gate':
        if (p.gate) return;
        if (held === 'paper-key') return act('put', { place: 'gate' });
        return openKeyhole();
      case 'worm': return openHints();
      case 'news': play('pm-paper', null, { volume: 0.4 }); return openNews();
      case 'post-bag': {
        if (held && held in LETTERS) return act('put', { place: 'post-bag' });
        if (held) return ctx.toast(REASONS['hands-full']);
        const inBag = Object.keys(p.items).filter((k) => p.items[k] === 'post-bag');
        if (inBag.length === 1) return act('take', { item: inBag[0] });
        if (inBag.length) return openBag();
        return ctx.toast('The mailbag is empty.');
      }
      case 'house': {
        const h = HOUSES[u.house - 1];
        play('pm-paper', null, { volume: 0.25, rate: 1.6 });
        return ctx.toast(`A paper house with a ${h.door} door and ${h.feature}. No number, no name.${done(p, h.n) ? ' Someone waves from the window.' : ''}`, 4500);
      }
      case 'letterbox': {
        if (held && held in LETTERS) return act('put', { place: `letterbox-${u.house}` });
        if (u.house === 3 && itemAt(p, 'letterbox-3')) return act('take', { item: itemAt(p, 'letterbox-3') });
        if (held) return ctx.toast('Only letters go in a letterbox.');
        return ctx.toast(done(p, u.house) ? 'The flag is up: a letter has been delivered here.' : (p.gate ? 'An empty letterbox, its flag down.' : 'Not yet.'));
      }
      case 'clock':
        if (p.tower) return ctx.toast('The clock says half past eight: moonrise.');
        if (!p.post) { play('pm-click', m.clock, { rate: 0.6 }); return ctx.toast(REASONS['clock-stuck']); }
        return openClock();
      case 'tower-door':
        if (p.tower) return;
        play('pm-click', m.towerDoor, { rate: 0.5 });
        return ctx.toast('Locked. A little brass plate says: OPENS AT MOONRISE.');
      case 'stamp': return lookAtStamp(u.stamp);
      case 'stair':
        if (p.tower) return;
        return ctx.toast('A pop-up stair, folded flat against the page. It\'ll spring up when the book is ready.');
      case 'fold-table':
        if (held === 'moon-paper') return act('put', { place: 'fold-table' });
        if (itemAt(p, 'fold-table') === 'moon-paper') return openFold();
        if (itemAt(p, 'fold-table') === 'moon' && !held) return act('take', { item: 'moon' });
        return ctx.toast(p.folded ? 'The folding table, with a few silver scraps.' : 'The folding table. Nothing on it yet.');
      case 'hook':
        if (held === 'moon') return act('put', { place: 'hook' });
        return ctx.toast(p.items.moon === 'hook' ? 'The moon hangs on the hook. Now the tab.' : 'A little hook on a string that runs all the way up to the dotted moon in the sky.');
      case 'tab':
        if (p.risen) return;
        play('pm-paper', m.tab, { volume: 0.5 });
        return act('moonrise');
      case 'last-page': return openLastPage();
      case 'den': return ctx.toast(p.won ? 'The fox is home, fast asleep.' : 'The fox\'s den, a paper burrow in the hill. Empty: she\'s out looking for the moon.');
      case 'fox': return ctx.toast(p.won ? FOX_SAYS.end : p.risen ? FOX_SAYS.night : FOX_SAYS[p.act], 5000);
      case 'item':
        if (!u.reachable) return;
        return act('take', { item: u.item });
    }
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
  const open = (title, build, { onKey, wide = false, onClose, watch } = {}) => {
    panelRefresh = null;
    ctx.openPanel({ title, build, onKey, wide, watch, onClose: () => { panelRefresh = null; onClose?.(); } });
  };
  // A drawing on a canvas, shown full width
  const canvas = (w, hh, draw, style = '') => {
    const c = h('canvas', { width: w, height: hh, style: `width:auto;max-width:100%;max-height:50vh;margin:0 auto;display:block;border-radius:10px;box-shadow:0 3px 10px rgba(74,52,40,0.18);${style}` });
    const g = c.getContext('2d');
    c.redraw = (...args) => draw(g, w, hh, ...args);
    c.redraw();
    document.fonts?.ready.then(() => c.redraw());
    return c;
  };
  function readLines(title, lines) { open(title, (b) => b.append(h('div', { class: 'paper', textContent: lines.join('\n\n') }))); }

  function peekFlap(id) {
    const f = FLAPS.find((x) => x.id === id);
    ctx.toast(`Under ${f.name}: a ${f.creature} holding up a ${f.number}`, 3500);
  }

  function openNews() {
    open('Village News', (b) => {
      b.append(canvas(720, 800, drawNews, 'max-width:420px'));
      b.append(h('div', { class: 'paper', textContent: STORY.news.slice(1).map((t) => `• ${t}`).join('\n') }));
    }, { wide: true });
  }

  // The mailbag: pick a letter out
  function openBag() {
    play('pm-paper', null, { volume: 0.4 });
    open('The mailbag', (b) => {
      b.append(h('p', { textContent: 'Four letters, addressed by name only: no house numbers. Take one to deliver.' }));
      const list = h('div', { class: 'list' });
      const draw = () => {
        const inBag = Object.keys(P().items).filter((k) => P().items[k] === 'post-bag');
        if (!inBag.length) return ctx.closePanel();
        list.replaceChildren(...inBag.map((id) => h('button', { type: 'button', on: { click: () => act('take', { item: id }).then((r) => { if (r.ok) ctx.closePanel(); }) } }, `To ${LETTERS[id].to}`, h('small', { textContent: ITEMS[id].note }))));
      };
      draw();
      b.append(list);
      panelRefresh = draw;
    });
  }

  // The basket's three dials (buttons, or type the digits)
  function openDials() {
    let typed = 0, draw = () => {};
    const code = ctx.draft('basket', [0, 0, 0], () => draw());
    const go = () => act('basket', { code: code.v.join('') }).then((r) => { if (r.ok) ctx.closePanel(); });
    play('pm-click', m.basketLid);
    open('The picnic basket', (b) => {
      b.append(h('div', { class: 'paper', textContent: `A wicker picnic basket with a three-dial lock. A paper tag on the handle says:\n"${STORY.basketTag}"` }));
      const row = h('div', { style: 'display:flex;justify-content:center;gap:18px;margin:10px 0' });
      const turn = (i, by) => { code.set({ [i]: (code.v[i] + by + 10) % 10 }); play('pm-click', null, { volume: 0.4 }); };
      draw = () => row.replaceChildren(...code.v.map((d, i) => h('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:4px' },
        h('button', { type: 'button', style: 'min-width:56px;margin:0', textContent: '▲', 'aria-label': `dial ${i + 1} up`, on: { click: () => turn(i, 1) } }),
        h('div', { class: 'dial', textContent: String(d), style: 'font-size:40px;min-width:56px;text-align:center;font-weight:800' }),
        h('button', { type: 'button', style: 'min-width:56px;margin:0', textContent: '▼', 'aria-label': `dial ${i + 1} down`, on: { click: () => turn(i, -1) } }))));
      draw();
      b.append(row, h('button', { type: 'button', class: 'primary', textContent: 'Lift the lid', on: { click: go } }),
        h('p', { class: 'note', textContent: 'Click the arrows, or type the three numbers.' }));
      panelRefresh = () => { if (P().basket) ctx.closePanel(); };
    }, { onKey: (e) => {
      const n = /^(Digit|Numpad)(\d)$/.exec(e.code);
      if (n) { code.set({ [typed % 3]: Number(n[2]) }); typed++; play('pm-click', null, { volume: 0.4 }); }
      else if (e.code === 'Enter') go();
    } });
  }

  // A gold stamp: it only goes on the stamp list once someone has looked at it
  function lookAtStamp(i) {
    play('pm-paper', null, { volume: 0.25, rate: 1.8 });
    return act('stamp', { stamp: i }).then((r) => { if (r?.ok) ctx.toast(`${NOTES.stamp(STAMPS[i])}${r.fresh ? ' · added to the stamps up top' : ''}`, 4000); });
  }

  // The punch-out card: look at it, or cut a key out with the scissors
  function openCard(cutting) {
    play('pm-paper', null, { volume: 0.4 });
    open('The punch-out card', (b) => {
      const c = canvas(900, 1100, (g, w, hh) => drawCard(g, w, hh, { cut: P().cutKeys }), 'max-width:360px');
      b.append(c);
      if (!cutting) {
        b.append(h('p', { class: 'note', textContent: P().gate ? 'The key that opened the gate came from here.' : 'Four keys printed in solid outlines, each marked with scissors: they are cut lines. You need something to cut with.' }));
        return;
      }
      b.append(h('p', { textContent: 'Which key will you cut out? (Paper keys only work once: a wrong one crumples in the lock.)' }),
        h('div', { style: 'display:flex;gap:8px;justify-content:center;flex-wrap:wrap' }, [1, 2, 3, 4].map((n) => h('button', { type: 'button', class: 'primary', style: 'min-width:110px', disabled: P().cutKeys.includes(n), textContent: P().cutKeys.includes(n) ? `Key ${n} · cut out` : `Cut out key ${n}`, on: { click: () => act('cut', { key: n }).then((r) => { if (r.ok) { play('pm-snip', m.card); ctx.closePanel(); } }) } }))));
    }, { wide: true, watch: () => [P().cutKeys, P().gate] });
  }

  function openKeyhole() {
    play('pm-paper', null, { volume: 0.3 });
    open('The gate\'s padlock', (b) => {
      b.append(canvas(840, 560, (g, w, hh) => drawKeyhole(g, w, hh, { open: P().gate }), 'max-width:520px'));
      b.append(h('div', { class: 'paper', textContent: NOTES.gate }));
    }, { wide: true });
  }

  // The tower clock: set the hour and the minutes, then let it strike
  function openClock() {
    let draw = () => {};
    const hands = ctx.draft('clock', () => ({ hour: P().clock.hour, minute: P().clock.minute }), () => draw());
    play('pm-click', m.clock);
    open('The tower clock', (b) => {
      const c = canvas(520, 520, (g, w, hh) => drawClock(g, w, hh, hands.v), 'max-width:240px;box-shadow:none');
      b.append(c, h('p', { textContent: 'A clock of paper wheels, like a volvelle. Set the hands to moonrise and it will strike.' }));
      const hours = h('div', { style: 'display:flex;flex-wrap:wrap;gap:4px;justify-content:center;margin:4px 0' });
      const mins = h('div', { style: 'display:flex;flex-wrap:wrap;gap:4px;justify-content:center;margin:4px 0' });
      draw = () => {
        const set = hands.v;
        c.redraw();
        hours.replaceChildren(h('b', { textContent: 'Hour', style: 'min-width:60px;align-self:center' }), ...Array.from({ length: 12 }, (_, i) => i + 1).map((n) => h('button', { type: 'button', class: set.hour === n ? 'primary' : '', style: 'min-width:44px;padding:6px;margin:0', textContent: String(n), on: { click: () => { hands.set({ hour: n }); play('pm-click', null, { volume: 0.4 }); } } })));
        mins.replaceChildren(h('b', { textContent: 'Minutes', style: 'min-width:60px;align-self:center' }), ...Array.from({ length: 12 }, (_, i) => i * 5).map((n) => h('button', { type: 'button', class: set.minute === n ? 'primary' : '', style: 'min-width:44px;padding:6px;margin:0', textContent: String(n).padStart(2, '0'), on: { click: () => { hands.set({ minute: n }); play('pm-click', null, { volume: 0.4, rate: 1.2 }); } } })));
      };
      draw();
      b.append(hours, mins, h('button', { type: 'button', class: 'primary', textContent: 'Let it strike', on: { click: () => act('clock', hands.v).then((r) => { if (r.ok) ctx.closePanel(); }) } }));
      panelRefresh = () => { if (P().tower) ctx.closePanel(); };
    }, { wide: true });
  }

  // The folding table: four folds, each a line and a direction
  function openFold() {
    let draw = () => {};
    const folds = ctx.draft('folds', { line0: '', line1: '', line2: '', line3: '', up0: false, up1: false, up2: false, up3: false }, () => draw()); // up: a mountain fold
    const steps = () => { const v = folds.v; return [0, 1, 2, 3].map((i) => ({ line: v[`line${i}`] || null, type: v[`up${i}`] ? 'mountain' : 'valley' })); };
    play('pm-paper', m.foldTable, { volume: 0.5 });
    open('The folding table', (b) => {
      const top = h('div', { style: 'display:flex;gap:12px;justify-content:center;flex-wrap:wrap;align-items:flex-start' });
      top.append(canvas(480, 480, drawMoonPaper, 'max-width:220px;box-shadow:none'));
      if (carrying() === 'diagram') top.append(canvas(720, 960, drawDiagram, 'max-width:300px'));
      b.append(top);
      if (carrying() !== 'diagram') b.append(h('p', { class: 'note', textContent: 'The silver square has six faint lines, A to F. The fold diagram would help: carry it here and it shows beside the paper.' }));
      const rows = h('div');
      draw = () => rows.replaceChildren(...steps().map((s, i) => h('div', { style: 'display:flex;align-items:center;gap:4px;flex-wrap:wrap;margin:4px 0;justify-content:center' },
        h('b', { textContent: `Fold ${i + 1}`, style: 'min-width:62px' }),
        FOLD_LINES.map((L) => h('button', { type: 'button', class: s.line === L ? 'primary' : '', style: 'min-width:40px;padding:6px;margin:0', textContent: L, on: { click: () => { folds.set({ [`line${i}`]: s.line === L ? '' : L }); play('pm-paper', null, { volume: 0.2, rate: 1.8 }); } } })),
        h('button', { type: 'button', style: 'min-width:150px;padding:6px;margin:0 0 0 8px', textContent: s.type === 'valley' ? '– – –  valley fold' : '–·–·  mountain fold', on: { click: () => { folds.set({ [`up${i}`]: s.type === 'valley' }); play('pm-paper', null, { volume: 0.2, rate: 1.5 }); } } }))));
      draw();
      b.append(rows, h('button', { type: 'button', class: 'primary', textContent: 'Fold it', on: { click: () => act('fold', { steps: steps() }).then((r) => { if (r.ok) ctx.closePanel(); }) } }),
        h('p', { class: 'note', textContent: 'A valley fold (dashes) comes toward you; a mountain fold (dash-dot) goes away. Fold lines are never cut.' }));
      panelRefresh = () => { if (P().folded) ctx.closePanel(); };
    }, { wide: true });
  }

  function openLastPage() {
    play('pm-paper', null, { volume: 0.4 });
    const done = P().won;
    open('The last page', (b) => {
      const c = canvas(900, 660, (g, w, hh) => { const p = P(); drawLastPage(g, w, hh, { lit: p.risen, word: p.won ? 'HOME' : '', closed: p.won }); }, 'max-width:560px');
      b.append(c);
      const p = P();
      if (p.won) { b.append(h('p', { textContent: 'The End.' })); if (!done) setTimeout(() => { if (c.isConnected) ctx.closePanel(); }, 1200); return; }
      const found = stampsFound(p).map((f, i) => (f ? `${STAMPS[i].letter} (p.${STAMPS[i].page})` : null)).filter(Boolean);
      b.append(h('p', { class: 'note', textContent: found.length ? `Gold stamps you've found: ${found.join(' · ')}` : 'No gold stamps found yet.' }));
      if (!p.risen) { b.append(h('p', { class: 'note', textContent: 'The last line is unfinished: four empty spaces, the ink too faint to write in. It needs moonlight.' })); return; }
      const input = h('input', { type: 'text', maxLength: 8, placeholder: '_ _ _ _', autocomplete: 'off', spellcheck: false, style: 'text-align:center;letter-spacing:10px;font-size:28px;text-transform:uppercase' });
      const go = () => act('last', { word: input.value }).then((r) => { if (!r.ok) input.select(); });
      ctx.draft('last-word', { word: '' }).bind(input, 'word');
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
      b.append(h('p', { textContent: 'Write the last word:' }), input, h('button', { type: 'button', class: 'primary', textContent: 'Write it', on: { click: go } }));
      setTimeout(() => input.focus(), 30);
    }, { wide: true, watch: () => [P().risen, P().won, stampsFound(P())] });
  }

  function openHints() {
    play('pm-hint', null, { volume: 0.4 });
    open('Ask the bookworm', (b) => {
      const body = h('div', { class: 'list' });
      const said = ctx.draft('hints', { text: 'A bookworm in little round glasses pokes out of a book. "Stuck? Tell me where, and I\'ll give you a nudge, then a clue, then the answer. Everyone hears it."\n(Hints are free. The end page counts them.)' }, () => { out.textContent = said.v.text; });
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
    play('pm-paper', null, { volume: 0.4 });
    if (id === 'hoot-reply') { act('stamp', { stamp: 2 }).then((r) => { if (r?.fresh) ctx.toast(`${NOTES.stamp(STAMPS[2])} · added to the stamps up top`, 4000); }); return open(item.name, (b) => b.append(canvas(630, 810, drawReply, 'max-width:380px'), h('div', { class: 'paper', textContent: STORY.reply.slice(0, -1).join('\n\n') })), { wide: true }); }
    if (id === 'diagram') return open(item.name, (b) => b.append(canvas(720, 960, drawDiagram, 'max-width:420px'), h('p', { textContent: item.note })), { wide: true });
    if (id === 'moon-paper') return open(item.name, (b) => b.append(canvas(480, 480, drawMoonPaper, 'max-width:260px'), h('p', { textContent: item.note })));
    if (id === 'paper-key') return open(item.name, (b) => b.append(h('div', { class: 'paper', textContent: `Key ${P().keyShape ?? '?'}, cut from the punch-out card.` })));
    return open(item.name, (b) => b.append(h('div', { class: 'paper', textContent: item.note })));
  }
  void drawFlapInside; void LETTERBOXES; void TOWER;

  return {
    root,
    background: SKIES[1].bg,
    fog: null,
    bounds: [],
    interactables,
    named: { door: m.gateBlock },
    lobbyView: { position: [0, 3.0, 7.6], lookAt: [0, 1.6, -1] },
    intro: INTRO,
    help: 'WASD move · Shift sprint · Space jump · C crouch · E use · R look at what you carry · Q put it back · Enter chat · Esc menu',
    apply,
    prompt,
    interact,
    release() {},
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
      if (p.won) status = 'THE END';
      else if (!s.startedAt) status = PLACE[p.act];
      else {
        const secs = Math.max(0, Math.floor((hostNow - s.startedAt) / 1000));
        status = `${p.risen ? 'MOONRISE' : PLACE[p.act]} · ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
      }
      const stamps = stampsFound(p).map((f, i) => (f ? STAMPS[i].letter : '_')).join(' ');
      if (!p.won && stampsFound(p).some(Boolean)) status += ` · STAMPS ${stamps}`;
      const held = carrying();
      const holdingText = held ? `Carrying <b>${escape(itemName(held))}</b> · <kbd>R</kbd> look · <kbd>Q</kbd> put back` : '';
      return { status, holding: holdingText };
    },
    heldBy: (s, id) => (id === me() ? itemMeshes[heldBy(s.puzzle, id)] : null), // (everybody else's is drawn by placeItem)
    playerTag: (pl) => {
      const p = state?.puzzle;
      if (!p) return '';
      const held = heldBy(p, pl.id);
      return held ? ` · ${itemName(held)}` : '';
    },
    ending(s) {
      const secs = Math.round((s.escapedAt - s.startedAt) / 1000);
      const n = s.puzzle.hintCount;
      return {
        title: 'The End',
        lines: [
          'And under her paper moon, the little fox was finally HOME.',
          { text: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, stat: true },
          n ? `${n} hint${n === 1 ? '' : 's'} from the bookworm` : 'No hints: the bookworm slept through it',
          'The book closes softly. The bookworm pokes out of the spine: "Not a moth in sight. Thank you, reader. Sleep well."',
        ],
        delay: 4000,
      };
    },
    dispose() {
      stopLoops();
      root.traverse((o) => { o.geometry?.dispose(); });
    },
  };
}

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
