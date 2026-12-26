// Drawn In, the players' side: draws the Lantern House from the room state, turns aiming and
// E into actions for the host (rules.js), opens the close-up panels (the plan, the model, the
// gear wall, the light table, the title block, ...) and plays the pencil-and-paper sounds.
// The design is design/maps/03-drawn-in.md.
import * as THREE from 'three';
import { audio } from '../../audio.js';
import { buildWorld, makeItem, LANTERN, PEGS, RACK, gearRadius } from './world.js';
import { registerSounds } from './sounds.js';
import { softSolids } from '../../drop.js';
import { drawPlan, drawElevation, drawOverlay, drawTitleBlock, drawTicket } from './textures.js';
import {
  ITEMS, STORY, NOTES, FEATURES, MODEL_SCALE, PLAN_SCALE, GEAR_RACK, HOLD_SECONDS, CLOCK_MINUTES,
  cellAt, cellCenter, clockText, itemName, hintPuzzle,
} from './data.js';
import { heldBy, itemAt, itemsAt, overlaid, availableHints, createPuzzle, doorOpen } from './rules.js';
import { INTRO } from './intro.js';

const HAND = 2.5; // how far you can reach (m)
const EYE = 1.6;

const REASONS = {
  'hands-full': 'Your hands are full. Q puts back what you carry.',
  'empty-hands': "You're not carrying anything.",
  'wrong-item': "That doesn't go there.",
  'cant-take': "You can't take that.",
  'drawer-full': 'Something is already waiting at the other end of the drawer.',
  'already-open': 'The plan chest is already open.',
  'wrong-width': 'It doesn\'t fit. The dashed door flickers: wrong width.',
  'bad-width': 'Write a width in millimeters.',
  'already-inked': 'That is already inked.',
  'not-yet': 'Not yet.',
  'already-found': 'That board has already been lifted.',
  'bad-gears': "Those aren't gears from the rack.",
  'one-each': 'There is only one of each gear on the rack.',
  'no-crank': 'The crank is only a dashed outline: nobody has drawn this gear train yet.',
  'empty-peg': 'Every peg needs a gear before the crank will turn.',
  jammed: 'Clunk. The gears jam: they don\'t mesh.',
  'already-running': 'The clockwork is already running.',
  'bad-risers': 'Write a number of risers.',
  'wrong-risers': 'The dashed stair flickers. That many risers won\'t reach the gallery.',
  'wrong-date': 'The ink won\'t take. That isn\'t the date.',
  'already-approved': 'The title block is already approved.',
  'someone-else': 'Someone is already holding that.',
  'need-two': 'It takes two: one on the T-square, one on the pen.',
  finished: 'Sheet 03 is finished.',
};

export function createMap(ctx) {
  registerSounds(audio);
  const { root, interactables, m, anchors } = buildWorld();
  const camera = ctx.camera;

  // ---------- Things you carry ----------
  const itemMeshes = {};
  for (const id of Object.keys(ITEMS)) {
    const mesh = makeItem(id);
    Object.assign(mesh.userData, { id: 'item', item: id });
    root.add(mesh);
    interactables.push(mesh);
    itemMeshes[id] = mesh;
  }
  const billboards = [];
  root.traverse((o) => { if (o.userData.billboard) billboards.push(o); });

  // ---------- State ----------
  let state = null;
  let holding = null; // the jamb this player is holding
  let doorAsked = 0;
  let panelRefresh = null;
  let ended = 0;
  let stairShown = 0, stairTimer = 0; // the stair is inked one step at a time
  let flicker = { a: 0, b: 0, stair: 0 }; // dashed things flicker at a wrong answer
  let elevationGlow = -1;
  const sounds = { sea: null, tick: null, box: null };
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
    redrawTags(start);
    m.titleBlock.userData.tex.userData.redraw({});
    m.lightTop.userData.tex.userData.redraw({});
    m.elevation.userData.tex.userData.redraw({});
    m.ticket.userData.tex.userData.redraw([]);
    m.clock.userData.tex.userData.redraw('5:00 AM');
    m.cabinetFace.userData.tex.userData.redraw('5:00 AM');
    placeGears(start.gears);
  }

  // ---------- Drawing the state ----------
  function apply(next) {
    const prev = state;
    state = next;
    const p = next.puzzle, q = prev?.puzzle;
    const changed = (k) => !q || JSON.stringify(q[k]) !== JSON.stringify(p[k]);
    const live = Boolean(q); // a change seen happening (not joining late)

    for (const id of ['a', 'b']) {
      const d = m[`door-${id}`];
      d.dash.visible = !p.doors[id];
      d.block.visible = d.ghost.visible = !doorOpen(p, id);
      d.pivot.visible = p.doors[id];
      if (!live && p.doors[id]) d.pivot.rotation.y = d.pivot.userData.open;
    }
    if (changed('doors') || changed('stair')) redrawTags(p);
    // the plan chest: the top drawer slides out once unlocked
    if (!live && p.chest) m.chestDrawer.position.x = 0.5;
    // the floor board at C8 and the loose-board search
    m.floor.visible = p.act >= 2 && p.items['brass-key'] === null && !p.won;
    m.board.visible = p.items['brass-key'] !== null;
    if (m.board.visible) { m.board.rotation.set(0.5, 0, 0); m.board.position.set(-2.5, 0.1, 2.3); }
    // the light table shows what's laid on it
    const sheets = itemsAt(p, 'light-table');
    if (changed('items')) m.lightTop.userData.tex.userData.redraw({ s1: sheets.includes('sheet-1'), s2: sheets.includes('sheet-2') });
    if (changed('gears')) placeGears(p.gears);
    // the crank inks in once the gear train's drawing is whole on the light table
    m.crank.visible = overlaid(p) || p.clockwork;
    m.crankDash.visible = !m.crank.visible;
    // the stair: all at once when joining late, else step by step (update)
    if (!live) showStair(p.stair ? m.steps.length : 0);
    // the lantern
    m.lanternGlow.visible = m.beam.visible = p.lit;
    if (changed('approved')) m.titleBlock.userData.tex.userData.redraw({ approved: p.approved });
    m.frontDash.visible = !p.approved && !p.frontDoor;
    m.frontLit.visible = p.approved && !p.frontDoor;
    m.frontBlock.visible = m.frontGhost.visible = !p.frontDoor;
    m.frontDoor.visible = p.frontDoor;
    if (!live && p.frontDoor) m.frontDoor.rotation.y = Math.PI / 2;
    if (!live && p.clockwork) m.cabinetDoor.rotation.y = -1.9;
    m.ticket.userData.tex.userData.redraw([p.doors.a, p.doors.b, p.stair, p.clockwork, p.lit, p.approved, p.won]);
    if (changed('lit')) { elevationGlow = -1; m.elevation.userData.tex.userData.redraw({ lit: p.lit, glow: 0 }); }
    for (const [id, mesh] of Object.entries(itemMeshes)) placeItem(id, mesh, p.items[id]);
    if (q) stateSounds(q, p);
    syncLoops(p);
    if (p.won && !q?.won) startEnding(Boolean(q));
    if (!p.approved && holding) holding = null;
    panelRefresh?.();
  }

  function redrawTags(p) {
    m.tagA.userData.tex.userData.redraw({ title: 'DOOR A · WIDTH', blank: '______ mm', done: p.doors.a, value: '800 mm' });
    m.tagB.userData.tex.userData.redraw({ title: 'DOOR B · WIDTH', blank: '______ mm', done: p.doors.b, value: '900 mm' });
    m.stairTag.userData.tex.userData.redraw({ title: 'STAIR · RISERS', blank: '____', done: p.stair, value: '15 × 180' });
  }
  function showStair(n) {
    stairShown = n;
    m.steps.forEach((s, i) => { s.visible = i < n; });
    const done = n >= m.steps.length;
    m.stairDash.visible = !done;
    m.stairBlock.visible = !done;
    m.stairRail.visible = done;
    ctx.emit?.('colliders-changed');
  }
  // The gears fitted on the pegs (the last set tried); the rest hang on the rack
  function placeGears(set) {
    m.gears.forEach((gear, i) => {
      const peg = set.indexOf(GEAR_RACK[i]);
      gear.position.set(...(peg >= 0 ? PEGS[peg] : RACK[i]));
      gear.position.z = peg >= 0 ? -4.9 : -4.915;
      gear.userData.peg = peg;
    });
  }

  function stateSounds(q, p) {
    for (const end of ['studio', 'workshop']) {
      const place = `drawer-${end}`;
      if (itemAt(p, place) && itemAt(q, place) !== itemAt(p, place) && q.items[itemAt(p, place)]?.startsWith('p:')) {
        play('bp-drawer', anchors[place].pos);
        if (p.act === 1) ctx.toast(`The drawer slides through: the ${itemName(itemAt(p, place))} is now on the ${end === 'studio' ? 'Studio' : 'Workshop'} side`, 3500);
      }
    }
    for (const id of ['a', 'b']) {
      if (!q.doors[id] && p.doors[id]) {
        play('bp-ink', m[`door-${id}`].block, { volume: 1 });
        play('bp-door', m[`door-${id}`].block, { volume: 0.6, delay: 0.6 });
        if (!p.doors.a || !p.doors.b) ctx.toast(`Door ${id.toUpperCase()} is inked and swings open`, 4000);
      }
    }
    if (q.act === 1 && p.act >= 2) {
      play('bp-chime', null, { volume: 0.7 });
      ctx.toast('Both doors are inked. The Hall is open · ACT 2 · THE LANTERN HOUSE', 6000);
    }
    if (!q.gaveWay && p.gaveWay && p.act === 1) ctx.toast('Nobody is left on one side: both dashed doors give way', 5000);
    if (q.items['brass-key'] === null && p.items['brass-key'] !== null) {
      play('bp-creak', anchors['floor-c8'].pos, { volume: 1 });
      play('bp-chime', anchors['floor-c8'].pos, { volume: 0.6, delay: 0.4 });
      ctx.toast('A board at C8 lifts: there is a little brass key under it!', 4500);
    }
    if (!q.chest && p.chest) { play('bp-drawer', m.chestLabel); ctx.toast('The plan chest unlocks: tracing sheet 1 is in the top drawer', 4500); }
    const s = (x) => itemsAt(x, 'light-table').length;
    if (s(q) < 2 && s(p) === 2) { play('bp-paper', m.lightTop); play('bp-chime', m.lightTop, { volume: 0.5, delay: 0.3 }); play('bp-ink', m.gearBoard, { volume: 0.8, delay: 1.2 }); ctx.toast('On the light table the two sheets line up: a gear train with its sizes · across the Hall, the gear wall\'s crank inks in', 6000); }
    else if (s(p) > s(q)) play('bp-paper', m.lightTop);
    if (changed2(q.gears, p.gears) && !p.clockwork && p.gears.every((g) => g !== null)) play('bp-jam', m.gearBoard);
    if (!q.clockwork && p.clockwork) {
      play('bp-gear', m.gearBoard, { volume: 1 });
      play('bp-chime', m.cabinetDoor, { volume: 0.6, delay: 0.5 });
      ctx.toast('The gears mesh and the clockwork runs · the clock cabinet springs open', 5000);
    }
    if (!q.stair && p.stair) { play('bp-ink', m.stairBlock, { volume: 1 }); ctx.toast('The stair is inked, step by step', 4000); }
    if (!q.lit && p.lit) {
      play('bp-chime', LANTERN, { volume: 0.8 });
      ctx.toast('The lens clicks into the ring. The lantern turns and its beam sweeps the Hall · ACT 3', 6000);
    }
    if (!q.approved && p.approved) {
      play('bp-stamp', m.titleBlock, { volume: 1 });
      ctx.toast('APPROVED. Down in the Hall, the front door\'s outline lights up', 6000);
    }
  }
  const changed2 = (a, b) => JSON.stringify(a) !== JSON.stringify(b);

  // Ongoing sounds: the sea, the clockwork, the lantern's music box
  function syncLoops(p) {
    sounds.sea ??= audio.emitter('bp-sea', { volume: 0.35, bus: 'music' });
    if (p.clockwork && !sounds.tick) sounds.tick = audio.emitter('bp-tick', { position: [4.3, 1.5, -4.6], volume: 0.5, refDistance: 1.5 });
    if (p.lit && !sounds.box) sounds.box = audio.emitter('bp-musicbox', { position: [LANTERN[0], LANTERN[1] + 0.7, LANTERN[2]], volume: 0.5, refDistance: 2.5, bus: 'music' });
    if (!p.clockwork && sounds.tick) { sounds.tick.stop(); sounds.tick = null; }
    if (!p.lit && sounds.box) { sounds.box.stop(); sounds.box = null; }
  }
  function stopLoops() { for (const k of Object.keys(sounds)) { sounds[k]?.stop(); sounds[k] = null; } }

  function startEnding(live) {
    ended = live ? 0.0001 : 30;
    if (live) {
      play('bp-ink', m.frontBlock, { volume: 1 });
      play('bp-door', m.frontBlock, { volume: 1, delay: 0.5 });
      play('bp-dawn', null, { volume: 0.9, delay: 0.8, bus: 'music' });
    }
  }

  // Where an item is drawn: its place, someone's hands, or nowhere
  function placeItem(id, mesh, where) {
    mesh.visible = false;
    mesh.userData.reachable = false;
    mesh.userData.holder = null;
    if (!where || where === 'light-table') return; // the light table shows the sheets in its drawing
    if (where.startsWith('p:')) { mesh.userData.holder = where.slice(2); mesh.visible = mesh.userData.holder !== me(); return; }
    const spot = anchors[where];
    if (!spot) return;
    mesh.position.set(...spot.pos);
    mesh.rotation.set(...spot.rot);
    mesh.visible = true;
    mesh.userData.reachable = where !== 'lantern' && where !== 'chest-lock';
  }

  // ---------- Every frame ----------
  const clock = new THREE.Clock();
  let slowTick = 0;
  const damp = (cur, target, rate, dt) => cur + (target - cur) * Math.min(1, dt * rate);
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
    if (!p) return;
    // Doors swing open once inked; the chest drawer slides out; the cabinet opens
    for (const id of ['a', 'b']) {
      const d = m[`door-${id}`];
      if (p.doors[id]) d.pivot.rotation.y = damp(d.pivot.rotation.y, d.pivot.userData.open, 2.5, dt);
      // a wrong width: the dashed outline flickers
      if (flicker[id] > 0) { flicker[id] -= dt; d.dash.visible = !p.doors[id] && Math.sin(t * 40) > 0; if (flicker[id] <= 0) d.dash.visible = !p.doors[id]; }
    }
    if (flicker.stair > 0) { flicker.stair -= dt; m.stairDash.visible = !p.stair && Math.sin(t * 40) > 0; if (flicker.stair <= 0) m.stairDash.visible = stairShown < m.steps.length; }
    m.chestDrawer.position.x = damp(m.chestDrawer.position.x, p.chest ? 0.5 : 0, 3, dt);
    m.cabinetDoor.rotation.y = damp(m.cabinetDoor.rotation.y, p.clockwork ? -1.9 : 0, 2, dt);
    // what has swung or slid open turns solid where it stops
    const rest = [];
    for (const id of ['a', 'b']) { const v = m[`door-${id}`].pivot; if (p.doors[id] && Math.abs(v.rotation.y - v.userData.open) < 0.02) rest.push(v.children[0]); }
    if (p.chest && m.chestDrawer.position.x > 0.495) rest.push(m.chestDrawer.children[0]);
    if (p.clockwork && m.cabinetDoor.rotation.y < -1.88) rest.push(m.cabinetDoor.children[0]);
    softSolids(rest, () => ctx.emit?.('colliders-changed'));
    // The stair inks itself one step at a time, from the bottom up
    if (p.stair && stairShown < m.steps.length && (stairTimer += dt) > 0.09) {
      stairTimer = 0;
      m.steps[stairShown].visible = true;
      stairShown++;
      play('bp-pencil', m.steps[stairShown - 1], { volume: 0.25, rate: 0.9 + stairShown * 0.03 });
      if (stairShown >= m.steps.length) showStair(stairShown);
    }
    // The clockwork: gears turn (each the other way, smaller ones faster), pendulum, crank
    if (p.clockwork) {
      for (const gear of m.gears) {
        if (gear.userData.peg < 0) continue;
        gear.rotation.z += (gear.userData.peg % 2 ? -1 : 1) * dt * (0.08 / gearRadius(gear.userData.diameter));
      }
      m.crank.rotation.z -= dt * 1.2;
      m.pendulum.rotation.z = Math.sin(t * Math.PI * 2 * 0.5) * 0.22;
    }
    // The lantern turns; the beam writes the date on the elevation as it passes
    if (p.lit) {
      m.beam.rotation.y = t * 0.55;
      const facing = (Math.cos(m.beam.rotation.y) + 1) / 2; // 1 when it points west, at the drawing
      const glow = Math.round(facing ** 6 * 10) / 10;
      if (glow !== elevationGlow) { elevationGlow = glow; m.elevation.userData.tex.userData.redraw({ lit: true, glow }); }
      m.lanternGlow.scale.setScalar(1 + Math.sin(t * 3) * 0.05);
    }
    // The front door swings out onto the dawn
    if (p.frontDoor) {
      m.frontDoor.rotation.y = damp(m.frontDoor.rotation.y, Math.PI / 2, 1.2, dt);
      m.outside.material.color.lerp(new THREE.Color('#fff4dc'), Math.min(1, dt * 0.8));
    }
    // Slower: the clocks
    slowTick += dt;
    if (slowTick > 0.5) {
      slowTick = 0;
      const text = s.startedAt ? clockText(elapsed()) : '5:00 AM';
      if (m.clock.userData.text !== text) {
        m.clock.userData.text = text;
        m.clock.userData.tex.userData.redraw(text);
        m.cabinetFace.userData.tex.userData.redraw(text);
      }
    }
    if (ended) ended += dt;
    // Holding a jamb: let go when you walk away; check once both have been held long enough
    if (holding) {
      const target = holding === 'square' ? m.square : m.pen;
      if (at(target).distanceTo(camera.position) > HAND + 0.5) release();
      const [a, b] = [p.holds.square, p.holds.pen];
      if (a && b && a.id !== b.id && ctx.hostNow() - Math.max(a.since, b.since) >= HOLD_SECONDS * 1000 && t - doorAsked > 0.5) {
        doorAsked = t;
        ctx.request('door-check');
      }
    }
  }

  // Where the crosshair meets the floor (for lifting boards)
  function aimedCell() {
    const dir = camera.getWorldDirection(new THREE.Vector3());
    if (dir.y > -0.2) return null;
    const k = -camera.position.y / dir.y;
    const x = camera.position.x + dir.x * k, z = camera.position.z + dir.z * k;
    if (z < 0.1) return null;
    return cellAt(x, z);
  }

  // ---------- What the crosshair says ----------
  function prompt(obj) {
    const p = P();
    if (!p) return '';
    const u = obj.userData;
    const held = carrying();
    switch (u.id) {
      case 'door':
        if (p.doors[u.door]) return '';
        return `E · Door ${u.door.toUpperCase()} · write its width (mm)`;
      case 'stair': return p.stair ? '' : 'E · The stair · how many risers?';
      case 'front-door':
        if (p.frontDoor) return '';
        return p.approved ? 'The front door · two hands: the T-square and the pen' : 'The front door · dashed: not drawn yet';
      case 'jamb': {
        const name = u.target === 'square' ? 'T-square' : 'pen';
        if (!p.approved) return `A ${name} hangs by the dashed front door`;
        if (holding === u.target) return `Holding the ${name}… keep E held`;
        const by = p.holds[u.target];
        if (by && by.id !== me()) return `Someone is holding the ${name}`;
        return `Hold E · ${u.target === 'square' ? 'Hold the T-square to the jamb' : 'Run the pen down the jamb'}`;
      }
      case 'drawer': {
        const here = itemAt(p, `drawer-${u.side}`);
        if (held) return `E · Send the ${itemName(held)} through the drawer`;
        return here ? `E · Take the ${itemName(here)} out of the drawer` : 'E · The pass-through drawer';
      }
      case 'plan': return held === 'scale-rule' ? 'E · Measure the plan with the scale rule' : 'E · Look at the plan';
      case 'model': return held === 'calipers' ? 'E · Measure the model with the calipers' : 'E · Look at the 1:20 model';
      case 'title-block': return p.approved ? 'The title block · APPROVED' : p.lit ? 'E · Date the title block' : 'E · Look at the title block';
      case 'chest':
        if (!p.chest) return held === 'brass-key' ? 'E · Unlock the plan chest' : 'The plan chest · locked';
        return itemAt(p, 'plan-chest') ? `E · Take the ${itemName(itemAt(p, 'plan-chest'))}` : 'The plan chest · open';
      case 'note': return 'E · Read Wren\'s note';
      case 'hall-note': return 'E · Read the margin note';
      case 'rules': return 'E · Read Wren\'s Rules';
      case 'ticket': return 'E · Read the job ticket';
      case 'elevation': return 'E · Look at the elevation';
      case 'pot': return 'E · Ask the margin (hints)';
      case 'pencil': return 'A door drawn in pencil';
      case 'gears': return p.clockwork ? 'The gear wall · the clockwork is running' : 'E · The gear wall';
      case 'cabinet':
        if (!p.clockwork) return 'The clock cabinet · locked, its pendulum still';
        return itemAt(p, 'clock-cabinet') ? `E · Take the ${itemName(itemAt(p, 'clock-cabinet'))}` : 'The clock cabinet · open';
      case 'light-table': return held === 'sheet-1' || held === 'sheet-2' ? `E · Lay the ${itemName(held)} on the light table` : 'E · Look at the light table';
      case 'lantern':
        if (p.lit) return 'The lantern · turning';
        return held === 'lens' ? 'E · Set the lens in the lantern' : 'The lantern · an empty lens ring';
      case 'clock': return `The clock says ${state.startedAt ? clockText(elapsed()) : '5:00 AM'}`;
      case 'floor': { const cell = aimedCell(); return cell ? `E · Lift the floor board at ${cell}` : ''; }
      case 'item': {
        if (!u.reachable) return '';
        // something waiting in the drawer: with full hands you're using the drawer
        const where = p.items[u.item];
        if (held && where?.startsWith('drawer-')) return `E · Send the ${itemName(held)} through the drawer`;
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
      if (!mine) return;
      if (['keep-holding', 'need-two', 'creak'].includes(res.reason)) return;
      ctx.toast(REASONS[res.reason] ?? "That didn't work.");
      if (['wrong-width', 'wrong-risers', 'wrong-date'].includes(res.reason)) play('bp-wrong', null, { volume: 0.6 });
      if (res.reason === 'wrong-width') flicker[payload.door] = 0.8;
      if (res.reason === 'wrong-risers') flicker.stair = 0.8;
      if (res.reason === 'jammed') play('bp-jam', m.gearBoard);
      return;
    }
    switch (action) {
      case 'hint': {
        const h = hintPuzzle(res.puzzle);
        if (!mine && h) ctx.toast(`From the margin · ${h.name}: ${h.hints[res.level - 1]}`, 9000);
        play('bp-hint', null, { volume: 0.5 });
        break;
      }
      case 'take': case 'put-back': if (mine) play('bp-paper', null, { volume: 0.4, rate: 1.4 }); break;
      case 'put': if (mine && payload.place === 'plan-chest') play('bp-gear', null, { volume: 0.4, rate: 1.6 }); break;
    }
  }

  function interact(obj) {
    const p = P();
    if (!p) return;
    const u = obj.userData;
    const held = carrying();
    switch (u.id) {
      case 'door': if (!p.doors[u.door]) openDoorTag(u.door); return;
      case 'stair': if (!p.stair) openStairTag(); return;
      case 'front-door':
        if (p.frontDoor) return;
        play('bp-pencil', m.frontBlock, { volume: 0.4 });
        return ctx.toast(p.approved ? 'A door needs two hands: one at the T-square, one at the pen. Hold E together.' : 'Only a dashed outline. Sheet 03 isn\'t approved yet.');
      case 'jamb':
        if (!p.approved) return ctx.toast(u.target === 'square' ? 'Wren\'s T-square. Not yet: the drawing isn\'t approved.' : 'Wren\'s drawing pen. Not yet: the drawing isn\'t approved.');
        return holdJamb(u.target);
      case 'drawer': {
        const here = itemAt(p, `drawer-${u.side}`);
        if (held) return act('put', { place: `drawer-${u.side}` });
        if (here) return act('take', { item: here });
        return readNote(NOTES.drawer);
      }
      case 'plan': return openMeasure('plan');
      case 'model': return openMeasure('model');
      case 'title-block': return openTitleBlock();
      case 'chest':
        if (!p.chest) {
          if (held === 'brass-key') return act('put', { place: 'plan-chest' });
          play('bp-creak', m.chestLabel, { volume: 0.3, rate: 2 });
          return ctx.toast('Locked. A little brass keyhole under a plate: PLAN CHEST.');
        }
        if (itemAt(p, 'plan-chest')) return act('take', { item: itemAt(p, 'plan-chest') });
        return ctx.toast('The drawers are empty now.');
      case 'note': return readLines('Wren\'s note', STORY.note);
      case 'hall-note': return readLines('A margin note in the Hall', STORY.hallNote);
      case 'rules': return readNote(NOTES.rules);
      case 'ticket': return openTicket();
      case 'elevation': return openElevation();
      case 'pot': return openHints();
      case 'pencil': play('bp-pencil', null, { volume: 0.4 }); return ctx.toast('Just pencil: one of Wren\'s old thoughts. Pencil is always wrong.');
      case 'gears': return p.clockwork ? ctx.toast('The gears turn and the clockwork ticks.') : openGears();
      case 'cabinet':
        if (!p.clockwork) { play('bp-creak', m.cabinetDoor, { volume: 0.3, rate: 2.2 }); return ctx.toast('Locked. The pendulum hangs still: the clockwork isn\'t running.'); }
        if (itemAt(p, 'clock-cabinet')) return act('take', { item: itemAt(p, 'clock-cabinet') });
        return ctx.toast('The clock cabinet is empty now.');
      case 'light-table':
        if (held === 'sheet-1' || held === 'sheet-2') return act('put', { place: 'light-table' });
        return openLightTable();
      case 'lantern':
        if (p.lit) return ctx.toast('The lantern turns. Watch where its beam goes.');
        if (held === 'lens') return act('put', { place: 'lantern' });
        return ctx.toast('An empty lens ring. The lamp needs its lens.');
      case 'clock': return ctx.toast(`${state.startedAt ? clockText(elapsed()) : '5:00 AM'} · the archive van comes at six`);
      case 'floor': {
        const cell = aimedCell();
        if (!cell) return;
        const [cx, cz] = cellCenter(cell);
        play('bp-creak', [cx, 0.1, cz], { volume: 0.6 });
        return act('pry', { cell }).then((r) => { if (!r.ok && r.reason === 'creak') ctx.toast(`The board at ${cell} creaks. Nothing under this one.`); });
      }
      case 'item': {
        if (!u.reachable) return;
        const where = p.items[u.item];
        if (held && where?.startsWith('drawer-')) return act('put', { place: where });
        return act('take', { item: u.item });
      }
    }
  }

  function holdJamb(target) {
    return ctx.request('hold-start', { target }).then((res) => {
      if (res.ok) { holding = target; play('bp-pencil', target === 'square' ? m.square : m.pen, { volume: 0.5 }); }
      else ctx.toast(REASONS[res.reason] ?? 'Not yet.');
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
  const canvas = (w, h2, draw, style = '') => {
    const c = h('canvas', { width: w, height: h2, style: `width:auto;max-width:100%;max-height:52vh;margin:0 auto;display:block;border:1.5px solid var(--ink, #eaf4ff);${style}` });
    const g = c.getContext('2d');
    c.redraw = (...args) => draw(g, w, h2, ...args);
    c.redraw();
    return c;
  };

  function readNote(note) { open(note.title, (b) => b.append(h('div', { class: 'paper', textContent: note.text }))); }
  function readLines(title, lines) { open(title, (b) => b.append(h('div', { class: 'paper', textContent: lines.join('\n\n') }))); }

  // A number to write on a tag: the door widths and the stair's risers
  function numberPanel(title, intro, placeholder, send, done) {
    open(title, (b) => {
      const input = h('input', { type: 'text', inputMode: 'numeric', maxLength: 6, placeholder, autocomplete: 'off', spellcheck: false, style: 'text-align:center;letter-spacing:6px;font-size:26px' });
      ctx.draft(`number:${title}`, { text: '' }).bind(input, 'text');
      const go = () => send(input.value).then((r) => { if (r.ok) ctx.closePanel(); else input.select(); });
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
      b.append(h('div', { class: 'paper', textContent: intro }), input, h('button', { type: 'button', class: 'primary', textContent: 'Ink it in', on: { click: go } }));
      setTimeout(() => input.focus(), 30);
      panelRefresh = () => { if (done()) ctx.closePanel(); };
    });
  }
  function openDoorTag(door) {
    const name = door === 'a' ? 'Door A · Studio to Hall' : 'Door B · Workshop to Hall';
    play('bp-pencil', null, { volume: 0.3 });
    numberPanel(name, `A dashed door with a tag: DOOR ${door.toUpperCase()} · WIDTH ______ mm.\nWrite its full-size width in millimeters and it will be inked in.`, 'mm', (v) => act('door', { door, mm: v }), () => P().doors[door]);
  }
  function openStairTag() {
    play('bp-pencil', null, { volume: 0.3 });
    numberPanel('The stair', 'A dashed stair up to the gallery with a tag: STAIR · RISERS ____.\nHow many risers does it take to climb to the gallery?', 'risers', (v) => act('stair', { risers: v }), () => P().stair);
  }

  // The plan and the model, with whatever you can measure them with
  function openMeasure(which) {
    const held = carrying();
    const plan = which === 'plan';
    const tool = plan ? 'scale-rule' : 'calipers';
    play('bp-paper', null, { volume: 0.4 });
    open(plan ? 'The plan · Sheet 03' : 'The 1:20 model', (b) => {
      b.append(canvas(1100, 760, (g, w, hh) => drawPlan(g, w, hh, { model: !plan })));
      // what whoever holds the tool reads off, for everyone looking on
      const read = ctx.draft(`measure:${which}`, { text: '' }, () => say());
      const out = h('div', { class: 'screen-text' });
      const say = () => { out.textContent = read.v.text || (plan ? 'SCALE RULE · on the 1:50 side. Pick something to measure.' : 'CALIPERS · Pick something to measure on the 1:20 model.'); out.hidden = held !== tool && !read.v.text; };
      say();
      if (held !== tool) {
        const why = held === (plan ? 'calipers' : 'scale-rule')
          ? (plan ? 'Calipers are for solid things, and this is a flat drawing.' : 'A scale rule is for lines on paper, and the model is solid.')
          : (plan ? 'To measure lines on paper you need a scale rule. Wren\'s is engraved STUDIO.' : 'To measure a solid model you need calipers. Wren\'s are engraved WORKSHOP.');
        b.append(h('p', { class: 'note', textContent: why }), out);
        return;
      }
      const list = h('div', { class: 'list' }, FEATURES.map((f) => h('button', { type: 'button', on: { click: () => {
        play('bp-pencil', null, { volume: 0.3, rate: 1.3 });
        const shown = plan ? f.plan : f.model;
        const reading = plan ? f.mm / PLAN_SCALE : f.mm / MODEL_SCALE;
        read.set({ text: shown
          ? `${f.name}\n${plan ? 'The scale rule' : 'The calipers'} read ${reading} mm on the ${plan ? 'plan (1:50)' : 'model (1:20)'}.`
          : `${f.name}\nYou can't measure it here: ${plan ? f.planNote : f.modelNote}.` });
      } } }, f.name)));
      b.append(out, list);
    }, { wide: true });
  }

  function openTitleBlock() {
    const p = P();
    play('bp-paper', null, { volume: 0.4 });
    open('The title block', (b) => {
      const c = canvas(840, 440, (g, w, hh) => drawTitleBlock(g, w, hh, { approved: P().approved }));
      b.append(c);
      if (p.approved) { b.append(h('p', { textContent: 'APPROVED. Now the front door.' })); return; }
      if (!p.lit) { b.append(h('p', { class: 'note', textContent: 'The DATE box is blank. Wren never wrote the date on this sheet; you\'ll have to find it somewhere in the house.' })); return; }
      const input = h('input', { type: 'text', inputMode: 'numeric', maxLength: 10, placeholder: 'DD MM YY', autocomplete: 'off', spellcheck: false, style: 'text-align:center;letter-spacing:6px;font-size:26px' });
      ctx.draft('title-date', { text: '' }).bind(input, 'text');
      const go = () => act('title', { date: input.value }).then((r) => { if (!r.ok) input.select(); });
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
      b.append(h('p', { textContent: 'The date the house was first drawn, six digits:' }), input, h('button', { type: 'button', class: 'primary', textContent: 'Date and approve', on: { click: go } }));
      panelRefresh = () => { if (P().approved) { c.redraw(); setTimeout(() => { if (c.isConnected) ctx.closePanel(); }, 900); } };
      setTimeout(() => input.focus(), 30);
    }, { wide: true });
  }

  function openGears() {
    let draw = () => {};
    const pegs = ctx.draft('gears', () => P().gears.map((d) => d ?? 0), () => draw()); // 0: nothing on it
    play('bp-gear', m.gearBoard, { volume: 0.3 });
    open('The gear wall', (b) => {
      b.append(h('p', { textContent: 'Four empty pegs, P1 to P4, and a rack of six brass gears, each stamped with its diameter (Ø). Fit one on each peg and turn the crank.' }));
      if (!overlaid(P())) b.append(h('p', { class: 'note', textContent: 'The crank is only a dashed outline. Nobody has drawn this gear train yet, so it won\'t turn.' }));
      const rows = h('div');
      draw = () => { const sel = pegs.v; rows.replaceChildren(...PEGS.map((_, i) => h('div', { style: 'display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:4px 0' },
        h('b', { textContent: `P${i + 1}`, style: 'min-width:34px' }),
        GEAR_RACK.map((d) => {
          const used = sel.indexOf(d);
          return h('button', { type: 'button', class: sel[i] === d ? 'primary' : '', disabled: used >= 0 && used !== i, style: 'min-width:64px;padding:8px 6px;margin:0', on: { click: () => {
            pegs.set({ [i]: pegs.v[i] === d ? 0 : d });
            play('bp-gear', null, { volume: 0.25, rate: 1.2 + d / 100 });
          } } }, `Ø${d}`);
        })))); };
      draw();
      b.append(rows, h('button', { type: 'button', class: 'primary', textContent: 'Turn the crank', on: { click: () => act('gears', { set: pegs.v.map((d) => d || null) }).then((r) => { if (r.ok) ctx.closePanel(); }) } }),
        h('p', { class: 'note', textContent: 'Click a size to fit it on a peg; click it again to take it off.' }));
      panelRefresh = () => { if (P().clockwork) ctx.closePanel(); };
    }, { wide: true });
  }

  function openLightTable() {
    play('bp-paper', null, { volume: 0.4 });
    open('The light table', (b) => {
      const c = canvas(880, 560, (g, w, hh) => { const on = itemsAt(P(), 'light-table'); drawOverlay(g, w, hh, { s1: on.includes('sheet-1'), s2: on.includes('sheet-2') }); });
      const note = h('p', { class: 'note' });
      const say = () => {
        const n = itemsAt(P(), 'light-table').length;
        note.textContent = n === 2 ? 'Both tracing sheets, one over the other: the drawing comes together.' : n ? 'One tracing sheet on its own. It needs the other one over it.' : 'A glass top lit from below. Tracing sheets laid here show through each other.';
      };
      say();
      b.append(c, note);
      panelRefresh = () => { c.redraw(); say(); };
    }, { wide: true });
  }

  function openElevation() {
    play('bp-paper', null, { volume: 0.4 });
    open(NOTES.elevation.title, (b) => {
      const c = canvas(1040, 640, (g, w, hh) => drawElevation(g, w, hh, { lit: P().lit, glow: P().lit ? 1 : 0 }));
      b.append(c, h('p', { class: 'note', textContent: P().lit ? 'Where the lantern\'s beam crosses the drawing, writing appears in light.' : NOTES.elevation.text }));
      panelRefresh = () => c.redraw();
    }, { wide: true });
  }

  function openTicket() {
    play('bp-paper', null, { volume: 0.4 });
    open('The job ticket', (b) => {
      const c = canvas(500, 720, (g, w, hh) => { const p = P(); drawTicket(g, w, hh, [p.doors.a, p.doors.b, p.stair, p.clockwork, p.lit, p.approved, p.won]); }, 'max-width:380px;margin:0 auto');
      b.append(c);
      panelRefresh = () => c.redraw();
    });
  }

  function openHints() {
    play('bp-hint', null, { volume: 0.4 });
    open('Ask the margin', (b) => {
      const body = h('div', { class: 'list' });
      const said = ctx.draft('hints', { text: 'A pencil pot. Pick what you\'re stuck on and the margin answers in Wren\'s hand: a nudge, then a clue, then the answer. Everyone sees it.\n(Hints are free. The end card counts them.)' }, () => { out.textContent = said.v.text; });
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

  function read(id) {
    if (!id) return ctx.toast('Your hands are empty.');
    const item = ITEMS[id];
    if (id === 'sheet-1' || id === 'sheet-2') {
      return open(item.name, (b) => b.append(canvas(880, 560, (g, w, hh) => drawOverlay(g, w, hh, { s1: id === 'sheet-1', s2: id === 'sheet-2', bg: '#fff1c9' })), h('p', { textContent: item.note })));
    }
    return open(item.name, (b) => b.append(h('div', { class: 'paper', textContent: item.note })));
  }

  return {
    root,
    background: '#1f5aa6',
    fog: new THREE.Fog('#1f5aa6', 9, 22),
    bounds: [],
    interactables,
    named: { door: m.frontBlock },
    lobbyView: { position: [-4.4, 2.3, 4.6], lookAt: [1.2, 2.0, 1.0] },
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
      if (p.won) status = 'DAWN · SHEET 03 APPROVED';
      else if (!s.startedAt) status = 'WAITING FOR A SECOND APPRENTICE';
      else {
        const ms = Math.max(0, hostNow - s.startedAt);
        status = ms >= CLOCK_MINUTES * 60000 ? `${clockText(ms)} · THE VAN IS LATE` : clockText(ms);
      }
      const held = carrying();
      const holdingText = held ? `Carrying <b>${escape(itemName(held))}</b> · <kbd>R</kbd> look · <kbd>Q</kbd> put back` : holding ? `Holding the ${holding === 'square' ? 'T-square' : 'pen'}… (keep E held)` : '';
      return { status, holding: holdingText };
    },
    heldBy: (s, id) => (id === me() ? itemMeshes[heldBy(s.puzzle, id)] : null), // (everybody else's is drawn by placeItem)
    playerTag: (pl) => {
      const p = state?.puzzle;
      if (!p) return '';
      const held = heldBy(p, pl.id);
      const hold = p.holds.square?.id === pl.id ? ' · T-square' : p.holds.pen?.id === pl.id ? ' · pen' : '';
      return `${held ? ` · ${itemName(held)}` : ''}${hold}`;
    },
    ending(s) {
      const secs = Math.round((s.escapedAt - s.startedAt) / 1000);
      const n = s.puzzle.hintCount;
      return {
        title: 'Sheet 03 · Approved',
        lines: [
          'The last line goes on and the front door swings open onto a white dawn over Gull Point.',
          { text: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, stat: true },
          n ? `${n} hint${n === 1 ? '' : 's'} from the margin` : 'No hints: a clean sheet',
          'Back in the studio, Sheet 03 lies finished on the table, with one new line in the margin: "Thank you. · W."',
        ],
        delay: 4500,
      };
    },
    dispose() {
      stopLoops();
      root.traverse((o) => { o.geometry?.dispose(); });
    },
  };
}

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
