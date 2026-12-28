// Tray Tables Up, the players' side: draws the Wren from the room state and turns aiming and E into
// actions for the host (rules.js). Runs what only you see and hear: the view out of the windows,
// the cart rolling, the call lights, the cabin's chatter, the bumps, the birthday song. Opens the
// close-ups: the bins, the chiller, the duty-free cart, the lavatory door, the PA, the crew
// tablet's manifest, Dot's notebook (B) and her sticky notes (H).
// The design is design/maps/16-tray-tables-up.md.
import * as THREE from 'three';
import { audio } from '../../audio.js';
import { dropSpot, settled, softSolids } from '../../drop.js';
import { moments } from '../moments.js';
import { buildWorld, ITEM_SPOTS, servedSpot } from './world.js';
import { registerSounds } from './sounds.js';
import {
  ITEMS, SEATS, TRAYS, MEALS, MEAL_FOR, DINERS, REFUSALS, KIDS, NAMED, TEAM, KID_SEATS, MAE, SATO, SPILL_SEAT, BIRTHDAY_SEAT,
  PASSENGER_LINES, COACH_LINE, SATO_LINE, CAPTAIN_START, CAPTAIN_TAKEOFF, CAPTAIN_CRUISE, CAPTAIN_BUMPS, CAPTAIN_DESCENT,
  CAPTAIN_LANDED, BUMPS_SMOOTH, BUMPS_SPILL, NOTEBOOK_PAGES, HINTS, BAGS, BAG_IDS, turned, PACK_BINS, BIN_ROWS, BIN_COLS,
  CATALOG, TILL, TILL_VALUE, TILL_NAMES, RATE, PAID, PA_CHOICES, CAKE_TAG, FAULTS, FAULT_IDS, DOOR_IDS, CART_STOPS, SALE_STOP,
  SCHEDULE_MIN, BIN_JUNK, ROOM_NAMES, roomAt, PILE_AT, rowZ, DOORS,
} from './data.js';
import { availableHints, createPuzzle, heldBy, bagCells, binGrids, cartZ, doorDone, cruiseLeft } from './rules.js';
import { INTRO } from './intro.js';

const REASONS = {
  'hands-full': 'Your hands are full. Put it down first (Q).',
  'too-far': 'Get a little closer.',
  'cant-take': 'You can\'t get at that.',
  locked: 'The lavatory\'s locked: OCCUPIED.',
  'empty-handed': 'You aren\'t carrying anything.',
  'not-that': 'That doesn\'t go there.',
  'belts-on': 'Not yet: the seat-belt sign is on. That comes once we\'re up in the air.',
  shut: 'The bins are packed and latched.',
  'doesnt-fit': 'It doesn\'t fit there.',
  overlaps: 'Something\'s already in that space.',
  'in-flight': 'Not in flight! The doors stay armed until we\'re at the gate.',
  'already-armed': 'Already armed.',
  'already-disarmed': 'Already disarmed.',
  'not-armed': 'Nothing to cross-check: it isn\'t armed yet.',
  'not-disarmed': 'Nothing to cross-check: it isn\'t disarmed yet.',
  'already-checked': 'Already cross-checked.',
  'own-door': 'You set this door yourself. Dot\'s rule: a different crew member cross-checks it.',
  'not-mine': '"Sorry, that\'s not mine."',
  'already-served': '"I\'ve got mine, thank you!"',
  'no-thanks': '"No thanks, I\'m fine!"',
  'no-candle': 'The cake isn\'t ready yet: it needs its candle (the celebration kit), on the cake in the chiller.',
  'pa-first': 'Hold on: announce it first! Make the PA from the forward galley, then bring the cake.',
  'brake-on': 'The cart won\'t budge: the brake\'s on (the red pedal).',
  end: 'It can\'t go any further that way.',
  'cart-not-here': 'Push the cart up to Mr. Sato\'s row first.',
  'already-sold': 'Mr. Sato has his shopping.',
  'not-in-till': 'The till doesn\'t have that many.',
  'no-kit': 'You\'ll need the celebration kit for that.',
  'no-cake': 'The cake box needs to be in the chiller.',
  'already-done': 'Already done.',
  'team-bags': 'The Puffins\' bags. Packed tight; leave them be.',
  'sign-down': 'The slider is hidden under the LAVATORY sign. Lift the sign first.',
  'already-open': 'It\'s open.',
  'not-yet': 'That can wait until we start the descent.',
  'no-hint': 'Dot\'s notebook has nothing more on that one.',
  finished: 'LK 214 is at the gate. Lovely work.',
};
const FAULT_ACTION = { shade: 'Slide the shade up', table: 'Stow the tray table', recline: 'Ask them to bring the seat up', laptop: 'Ask them to put the laptop away', bag: 'Stow the bag under the seat', toy: 'Stow the toy airplane' };
const FAULT_DONE = {
  shade: 'Up goes the shade: sunshine and turquoise sea.',
  table: 'Click: the tray table folds up and latches.',
  recline: 'The man in 13B wakes up just enough to press the button. "Mm? Oh. Sorry." Upright.',
  laptop: '"Two more words... done!" The laptop goes under the seat in front.',
  bag: 'You slide the bag under the seat. The aisle\'s clear.',
  toy: 'Emi lands the toy airplane on her lap with a whoosh. "Landing too!"',
};
const MEAL_CODE = { '4A': 'VGML', '9D': 'NLML', '12F': 'DBML', '14C': 'FSML', '16C': 'CHML', '19F': 'GFML' };
const CABIN_MOMENTS = [
  'Somewhere a Puffin starts a chant: "PUF-FINS! PUF-FINS!" Coach Mensah\'s whistle cuts it short.',
  'Captain Whitaker, on the PA: "If you look out the right side, that\'s... more clouds. Lovely clouds."',
  'A baby giggles at the reading lights for a full minute.',
  'The grandma in 18B finishes a whole row of knitting and holds it up for her neighbor. Applause.',
  'The sun moves across the cabin as the Wren banks gently.',
];

export function createMap(ctx) {
  registerSounds(audio);
  const { root, interactables, m } = buildWorld();

  // ---------- State ----------
  let state = null;
  let lastPuzzle = null;
  let panelRefresh = null;
  let toldStart = false;
  let shown = {};
  let finaleAt = null;
  let lastTick = 0;
  const cabinMoment = moments(CABIN_MOMENTS, { first: 120, every: 180 });
  let paxLine = 0;
  let bookPage = 0;
  const openUntil = {}; // bins opened for a look (coats and sun hats), closed again after a while
  const talked = new Set();
  const loops = {};
  const P = () => state?.puzzle;
  const me = () => ctx.selfId();
  const hostNow = () => ctx.hostNow?.() ?? Date.now();
  const eye = () => ctx.camera.position;
  const play = (name, where, opts = {}) => audio.play(name, { position: where ? (Array.isArray(where) ? where : where.getWorldPosition(new THREE.Vector3()).toArray()) : undefined, ...opts });
  const names = () => (state?.players ?? []).map((pl) => pl.name).join(', ');
  const whoName = (id) => state?.players?.find((pl) => pl.id === id)?.name;
  const carrying = (p = P()) => (p ? heldBy(p, me()) : null);
  const word = (id) => ITEMS[id]?.short ?? id;
  const flying = (p) => p.phase === 'cruise' || p.phase === 'descent';
  const who = (seat) => NAMED[seat] ?? (KID_SEATS.includes(seat) ? 'a Puffin' : 'a passenger');
  document.fonts?.ready.then(() => { shown = {}; if (P()) draw(P(), true); }).catch(() => {});

  // ---------- Drawing the state ----------
  function apply(next) {
    state = next;
    const p = next.puzzle, q = lastPuzzle;
    lastPuzzle = JSON.parse(JSON.stringify(p));
    draw(p, !q);
    if (q) stateChanges(q, p);
    if (next.startedAt && !toldStart) {
      toldStart = true;
      if (p.phase === 'boarding') setTimeout(() => { play('tt-chime', null, { volume: 0.7 }); ctx.toast(CAPTAIN_START, 12000); }, 1200);
    }
    syncLoops();
    panelRefresh?.();
  }
  const once = (key, value, fn) => { const k = JSON.stringify(value); if (shown[key] !== k) { shown[key] = k; fn(); } };
  const needsCall = (p, seat) => {
    if (p.phase !== 'cruise') return false;
    if (MEAL_FOR[seat]) return !p.served[seat];
    if (seat === SATO) return !p.sale;
    if (seat === MAE) return !p.puffinBack;
    if (seat === SPILL_SEAT) return p.bumpsResult === 'spill' && !p.napkins;
    return false;
  };
  function lidOpen(p, bin) {
    if (PACK_BINS.includes(bin)) return !p.binsShut;
    if (bin === '9L' && p.binOpen) return true;
    return (openUntil[bin] ?? 0) > performance.now();
  }
  function draw(p, snap) {
    m.pile.visible = !p.binsShut;
    for (const [id, lid] of Object.entries(m.lids)) {
      const open = lidOpen(p, id);
      lid.userData.target = open ? Math.sign(lid.position.x) * -1.25 : 0;
      if (snap) lid.rotation.z = lid.userData.target;
      if (m.binStuff[id] && !PACK_BINS.includes(id)) m.binStuff[id].visible = open;
    }
    // the doors
    for (const d of DOOR_IDS) {
      const door = p.doors[d], md = m.doors[d];
      once(`door${d}`, door, () => md.placard.userData.tex.userData.redraw({ armed: door.armed, checked: doorDone(p, d) || (door.checked && p.phase !== 'landed') }));
      md.girt.position.y = door.armed ? 0.05 : 0.25;
      md.lever.rotation.z = door.armed ? -1.2 : 0;
    }
    // the cart, the boiler, the lavatory
    m.cart.userData.z = cartZ(p);
    if (m.cartBlock.position.z !== cartZ(p)) { m.cartBlock.position.z = cartZ(p); if (!snap) m.cartBlock.userData.collider = false; ctx.emit?.('colliders-changed'); }
    if (snap) m.cart.position.z = cartZ(p);
    m.brakePedal.material.color.set(p.brake ? '#e0473a' : '#4cc38a');
    m.boilerLamp.material.color.set(p.boiler ? '#ff5a3a' : '#3a4048');
    m.boilerSwitch.rotation.x = p.boiler ? 0 : 0.6;
    m.lavDoor.userData.target = p.lav.open ? 1.5 : 0;
    if (snap) m.lavDoor.rotation.y = m.lavDoor.userData.target;
    once('lav', p.lav.open, () => m.lavSign.userData.tex.userData.redraw({ vacant: p.lav.open }));
    m.lavFlap.rotation.x = p.lav.lifted ? -1.4 : 0;
    m.lavSlider.position.x = p.lav.open ? 0.39 : 0.31;
    m.lavSlider.material.color.set(p.lav.open ? '#4cc38a' : '#e0473a');
    // call lights
    for (const [seat, o] of Object.entries(m.calls)) { const on = needsCall(p, seat); o.material.emissiveIntensity = on ? 2.2 : 0; o.material.color.set(on ? '#ffb547' : '#e9eef4'); }
    // faults (the cabin check)
    for (const f of FAULT_IDS) {
      const on = p.phase === 'descent' && !p.faults.includes(f);
      m.faults[f].visible = on;
    }
    m.recline.rotation.x = p.phase === 'descent' && !p.faults.includes('recline') ? 0.5 : 0.1;
    // the window view
    once('view', p.phase, () => { m.view.userData.redraw({ phase: p.phase }); m.look.man.value = p.phase === 'boarding' ? 1 : 0; });
    // the carried things (and the tray tables under what's been served)
    const laid = new Set();
    for (const [id, o] of Object.entries(m.items)) {
      const at = String(p.items[id]);
      o.visible = true;
      if (at.startsWith('p:') || at === 'chiller' || at === 'used') { o.visible = false; continue; }
      if (at === 'ground') { const g = settled(p.ground[id] ?? [0, 0, 0]); o.position.set(g[0], g[1] + 0.01, g[2]); continue; }
      if (at === 'pile') { o.position.set(0, p.binsShut ? 0.01 : ITEM_SPOTS.pile[1], ITEM_SPOTS.pile[2]); continue; }
      if (at === 'lav') { o.visible = p.lav.open; o.position.set(...ITEM_SPOTS.lav); continue; }
      if (at === 'bin') { o.visible = p.binOpen; o.position.set(...ITEM_SPOTS.bin); continue; }
      if (at === 'aft') { o.position.set(...ITEM_SPOTS.aft); continue; }
      if (at === 'served') {
        const seat = TRAYS.includes(id) ? Object.keys(p.served).find((s) => p.served[s] === id) : { puffin: MAE, cake: BIRTHDAY_SEAT, napkins: SPILL_SEAT }[id];
        // (one thing on a table at a time, and it's all cleared away before landing)
        if (!seat || (id !== 'puffin' && p.phase !== 'cruise') || (TRAYS.includes(id) && seat === BIRTHDAY_SEAT && p.items.cake === 'served')) { o.visible = false; continue; }
        const [x, y, z] = servedSpot(seat);
        if (id === 'puffin') o.position.set(x + 0.015, 0.645, z + 0.095); // hugged against Mae's tummy
        else if (id === 'napkins') o.position.set(x, 0.62, z + 0.15);
        else o.position.set(x, id === 'cake' ? 0.728 : y, z);
        if (m.tables[seat]) laid.add(seat);
        continue;
      }
      o.visible = false;
    }
    for (const [seat, t] of Object.entries(m.tables)) { t.down.visible = laid.has(seat); t.up.visible = !laid.has(seat) && !(m.faults.table.visible && seat === FAULTS.table.seat); }
    m.candle.visible = p.cakeLit; m.box.visible = !p.cakeLit; m.crowns.visible = p.birthday;
  }

  function stateChanges(q, p) {
    const mine = (x) => x === me();
    if (!q.binsShut && p.binsShut) { play('tt-latch', null, { volume: 0.7 }); ctx.toast('The last bag slides in, and click, click, click: the three bins latch shut. The aisle is clear!', 8000); }
    for (const d of DOOR_IDS) {
      const a = q.doors[d], b = p.doors[d];
      if (a.armed !== b.armed) play('tt-girt', m.doors[d].girt, { volume: 0.8 });
      if (!a.checked && b.checked) play('tt-ping', m.doors[d].girt, { volume: 0.5 });
    }
    if (q.phase === 'boarding' && p.phase === 'cruise') {
      play('tt-chime', null, { volume: 0.8 });
      ctx.toast(CAPTAIN_TAKEOFF, 11000);
      takeoffAt = performance.now();
      setTimeout(() => { play('tt-chime', null, { volume: 0.6 }); ctx.toast(CAPTAIN_CRUISE, 10000); for (let k = 0; k < 6; k++) setTimeout(() => play('tt-ping', null, { volume: 0.35 }), 600 + k * 260); }, 14000);
    }
    if (!q.sale && p.sale) {
      play('tt-coins', null, { volume: 0.7 });
      setTimeout(() => { play('tt-chime', null, { volume: 0.8 }); ctx.toast(CAPTAIN_BUMPS, 10000); }, 2500);
    }
    if (!q.bumpsResult && p.bumpsResult) {
      play('tt-bumps', null, { volume: 0.9 });
      bumpUntil = performance.now() + 3500;
      if (p.bumpsResult === 'spill') { setTimeout(() => play('tt-splash', null, { volume: 0.8 }), 1200); ctx.toast(BUMPS_SPILL, 10000); }
      else { setTimeout(() => play('tt-cheer', null, { volume: 0.5 }), 1500); ctx.toast(BUMPS_SMOOTH, 9000); }
    }
    if (!q.puffinBack && p.puffinBack) { play('tt-cheer', null, { volume: 0.5 }); ctx.toast('Mae squeezes Pebble so hard his beak squeaks. "You FOUND him!" The whole row claps.', 8000); }
    if (!q.lav.open && p.lav.open) { play('tt-latch', null, { volume: 0.6 }); ctx.toast('Click: VACANT. The door swings open on an empty lavatory. The two people waiting cheer quietly. In the little cabinet: the crew\'s celebration kit!', 9000); }
    if (!q.cakeLit && p.cakeLit) ctx.toast('An LED candle on the cake, glowing, and a stack of paper crowns. Now: announce it, then deliver it.', 8000);
    if (!q.pa && p.pa) { play('tt-chime', null, { volume: 0.8 }); ctx.toast('DING. "Ladies and gentlemen, a very special passenger is flying with us today. Arthur Bell, in 12F, is NINETY YEARS OLD!" The cabin gasps and turns. Bring the cake!', 11000); }
    if (!q.birthday && p.birthday) {
      play('tt-sing', null, { volume: 0.8 });
      ctx.toast('The whole cabin sings. Mr. Bell puts on a paper crown, blows at the LED candle (it doesn\'t go out; he laughs), and out come the crowns for everybody around him. Fiona and little Arthur cheer the loudest, all the way from row 16.', 12000);
    }
    if (q.phase === 'cruise' && p.phase === 'descent') setTimeout(() => { play('tt-chime', null, { volume: 0.8 }); ctx.toast(CAPTAIN_DESCENT, 10000); }, p.birthday && !q.birthday ? 9000 : 500);
    if (q.phase === 'descent' && p.phase === 'landed') { finaleAt = performance.now(); }
    if (!q.won && p.won) { play('tt-tada', null, { volume: 0.8 }); setTimeout(() => play('tt-latch', [DOORS.L1[0], 1.1, DOORS.L1[2]], { volume: 1 }), 600); ctx.toast('All four doors disarmed and cross-checked. The front door opens on warm island air and sunshine. "Thank you! Bye! Thank you!"', 10000); }
    // fusses by someone else
    if (p.fusses > q.fusses && p.fussLog.length > q.fussLog.length) {
      const what = p.fussLog[p.fussLog.length - 1];
      if (what === 'coffee on 14A') return;
      play('tt-oops', null, { volume: 0.35 });
    }
    void mine;
  }
  let bumpUntil = 0;
  let takeoffAt = 0;

  // ----- Loops -----
  function syncLoops() {
    if (loops.engines) return;
    loops.engines = audio.emitter('tt-engines', { volume: 0.25 });
    loops.chatter = audio.emitter('tt-chatter', { position: [0, 1.2, 0], volume: 0.35 });
  }
  function stopLoops() { for (const l of Object.values(loops)) l?.stop(); for (const k of Object.keys(loops)) delete loops[k]; }

  // ---------- Every frame ----------
  let t = 0;
  const damp = (cur, target, rate, dt) => cur + (target - cur) * Math.min(1, dt * rate);
  function update(dt, s) {
    t = ctx.time?.(dt) ?? t + dt;
    const p = s?.puzzle;
    if (!p) return;
    // lids, the lavatory door, the cart
    for (const [id, lid] of Object.entries(m.lids)) {
      const target = lidOpen(p, id) ? Math.sign(lid.position.x) * -1.25 : 0;
      lid.rotation.z = damp(lid.rotation.z, target, 5, dt);
      if (m.binStuff[id] && !PACK_BINS.includes(id)) m.binStuff[id].visible = Math.abs(lid.rotation.z) > 0.2;
    }
    if (m.lavDoor.userData.target) softSolids([m.lavOpenBlock], () => ctx.emit?.('colliders-changed'));
    m.lavDoor.rotation.y = damp(m.lavDoor.rotation.y, m.lavDoor.userData.target ?? 0, 4, dt);
    m.cart.position.z = damp(m.cart.position.z, m.cart.userData.z ?? m.cart.position.z, 3, dt);
    softSolids([m.cartBlock], () => ctx.emit?.('colliders-changed')); // solid at its new stop once you're clear of it
    m.flame.scale.y = 1.6 + Math.sin(t * 17) * 0.2;
    if (m.faults.toy.visible) { const pl = m.faults.toy.userData.plane; pl.position.y = 0.25 + Math.sin(t * 2.4) * 0.12; pl.rotation.z = Math.sin(t * 2.4 + 1) * 0.5; pl.position.x = Math.sin(t * 1.2) * 0.12; }
    // the clouds drift past, then the islands
    m.look.go.value = p.phase === 'cruise' ? (t * 0.004) % 1 : p.phase === 'descent' ? (t * 0.0085) % 1 : 0;
    m.look.beat.value = t % 1000;
    // the bumps: the whole airplane shakes for a few seconds
    const left = (bumpUntil - performance.now()) / 1000;
    root.position.y = left > 0 ? (Math.sin(left * 23) * 0.6 + Math.sin(left * 37 + 1) * 0.4) * 0.014 * Math.min(1, left * 2) : 0;
    // the bumps come when the host's clock says so: any crew member's client nudges the host
    if (p.bumps && !p.bumpsResult && hostNow() > p.bumps + 200 && performance.now() - lastTick > 1500) { lastTick = performance.now(); ctx.request('tick', {}); }
    // little things in the cabin
    if (s.startedAt && flying(p) && !p.won) {
      const line = cabinMoment(t, s.startedAt); if (line) ctx.toast(line, 7000);
    }
    if (finaleAt != null) finale((performance.now() - finaleAt) / 1000);
    // the job's done: the front left door swings out, and there are the islands
    m.arrival.open(p.won ? Math.min(1, Math.max(0, (hostNow() - s.escapedAt - 700) / 2800)) : 0, t);
  }

  // ---------- The landing ----------
  function finale(el) {
    const steps = finale.done ??= new Set();
    const at = (k, sec, fn) => { if (el >= sec && !steps.has(k)) { steps.add(k); fn(); } };
    at('final', 0, () => ctx.toast('Cabin secure. Out of the window the sea turns from blue to turquoise to sand...', 6000));
    at('touch', 5, () => { play('tt-touchdown', null, { volume: 0.9 }); bumpUntil = performance.now() + 1200; });
    at('gate', 8, () => { play('tt-chime', null, { volume: 0.8 }); play('tt-cheer', null, { volume: 0.5 }); ctx.toast(CAPTAIN_LANDED, 10000); });
    if (el > 12) finaleAt = null;
  }

  // ---------- What the crosshair says ----------
  // the cabin check: a passenger's in the way of most things, so their seat stands in for what's wrong there
  const faultHere = (p, seat) => (p.phase === 'descent' ? FAULT_IDS.find((f) => FAULTS[f].seat === seat && !p.faults.includes(f)) : null);
  function seatPrompt(p, seat) {
    const wrong = faultHere(p, seat);
    if (wrong) return `E · ${FAULT_ACTION[wrong]} (${seat})`;
    const held = carrying(p);
    const name = NAMED[seat];
    const label = `${seat}${name ? ` · ${name.split(',')[0]}` : ''}`;
    if (held) return `E · Give ${word(held)} to ${label}`;
    return `E · Talk to ${label}`;
  }
  function prompt(obj) {
    const p = P();
    if (!p) return '';
    const u = obj.userData;
    const held = carrying(p);
    switch (u.id) {
      case 'seat': return seatPrompt(p, u.seat);
      case 'bin':
        if (PACK_BINS.includes(u.bin) && !p.binsShut) return `E · Bin ${u.bin}: pack the Puffins' bags`;
        return `E · Open bin ${u.bin}`;
      case 'pile': return 'E · The Puffins\' bags: pack the bins';
      case 'item': {
        const at = String(p.items[u.item]);
        if (at === 'served') return u.item === 'cake' ? 'Grandpa Arthur\'s cake' : u.item === 'puffin' ? 'Pebble, home with Mae' : ITEMS[u.item].name;
        return held ? ITEMS[u.item].name : `E · Take ${ITEMS[u.item].name}`;
      }
      case 'door': {
        const d = p.doors[u.door];
        const target = p.phase !== 'landed';
        if (flying(p)) return `Door ${u.door}: ARMED for the flight`;
        if (d.armed !== target) return `E · ${target ? 'Arm' : 'Disarm'} door ${u.door}`;
        if (d.checked) return `Door ${u.door}: ${target ? 'armed' : 'disarmed'} and cross-checked ✓`;
        if (d.by === me()) return `Door ${u.door}: ${target ? 'armed' : 'disarmed'} by you. A crewmate cross-checks it.`;
        return `E · Cross-check door ${u.door}`;
      }
      case 'chiller': return held === 'cake' || TRAYS.includes(held) ? `E · Put ${word(held)} in the chiller` : held === 'kit' ? 'E · The chiller: decorate the cake' : 'E · Open the chiller';
      case 'boiler': return `E · Switch the hot water ${p.boiler ? 'off' : 'on'}`;
      case 'tablet': return 'E · The crew tablet (passenger manifest)';
      case 'notebook': return 'E · Dot\'s notebook';
      case 'pa': return 'E · The PA handset';
      case 'cockpit': return 'The flight deck door (locked)';
      case 'cart': return `E · The duty-free cart${p.brake ? ' (brake on)' : ''}`;
      case 'lav': return p.lav.open ? (p.items.kit === 'lav' ? 'E · Take the celebration kit' : 'The back lavatory: VACANT') : 'E · The back lavatory: OCCUPIED';
      case 'waiter': return 'E · Talk to the people waiting';
      case 'fault': return `E · ${FAULT_ACTION[u.fault]} (${FAULTS[u.fault].seat})`;
      case 'window': return 'E · Look out the window';
    }
    return '';
  }

  // ---------- Pressing E ----------
  async function act(action, payload) {
    const res = await ctx.request(action, payload);
    react(action, payload ?? {}, res, true);
    return res;
  }
  function interact(obj) {
    const p = P();
    if (!p) return;
    const u = obj.userData;
    const held = carrying(p);
    switch (u.id) {
      case 'seat': if (faultHere(p, u.seat)) return act('fix', { fault: faultHere(p, u.seat) }); if (held) return act('serve', { seat: u.seat }); return talk(u.seat);
      case 'bin':
        if (PACK_BINS.includes(u.bin) && !p.binsShut) return openBins();
        return act('bin', { bin: u.bin });
      case 'pile': return openBins();
      case 'item': {
        const at = String(p.items[u.item]);
        if (at === 'served') return;
        return act('take', { item: u.item });
      }
      case 'door': {
        const d = p.doors[u.door];
        const target = p.phase !== 'landed';
        if (flying(p)) return ctx.toast(REASONS['in-flight'], 5000);
        if (d.armed !== target) return act('door', { door: u.door });
        if (d.checked) return;
        return act('check', { door: u.door });
      }
      case 'chiller':
        if (held === 'cake' || TRAYS.includes(held)) return act('stow');
        return openChiller();
      case 'boiler': return act('boiler');
      case 'tablet': return openManifest();
      case 'notebook': return openNotebook();
      case 'pa': return openPa();
      case 'cockpit': return ctx.toast(flying(p) ? 'A knock, and Captain Whitaker\'s voice: "All good up here! How\'s it going back there? Don\'t tell me. You\'ve got this."' : '"Morning, crew!" Captain Whitaker, through the door. "Shut the bins, stow the you-know-what, arm the doors, and we\'re off."', 7000);
      case 'cart': return openCart();
      case 'lav':
        if (p.lav.open && p.items.kit === 'lav') return act('take', { item: 'kit' });
        if (p.lav.open) return ctx.toast('An empty lavatory, sparkling clean. Someone left a sign: PLEASE JIGGLE THE LOCK.', 5000);
        return openLav();
      case 'waiter': return ctx.toast(p.lav.open ? '"Thank you SO much. We\'d have waited till the islands."' : '"It\'s said OCCUPIED since we boarded. Nobody\'s come out. Nobody\'s gone in, either. We\'re a little worried."', 7000);
      case 'fault': return act('fix', { fault: u.fault });
      case 'window': return ctx.toast({
        boarding: 'Port Ellery\'s little terminal, a baggage cart and a man in an orange vest waving his arms at someone.',
        cruise: 'A whole sea of clouds below, white as whipped cream, and the sun on the wing.',
        descent: 'The clouds have opened: turquoise water, a ring of sand, and the Larkspur Islands getting bigger.',
        landed: 'Palm trees and a pink terminal: LARKSPUR ISLANDS.',
      }[p.phase], 6000);
    }
  }
  function release() {}

  // what passengers say when you talk to them
  function talk(seat) {
    const p = P();
    const name = NAMED[seat];
    const lead = name ? `${seat}, ${name}: ` : `${seat}: `;
    const say = (text, ms = 8000) => { play('tt-paper', null, { volume: 0.15, rate: 1.6 }); ctx.toast(`${lead}${text}`, ms); };
    if (p.phase === 'boarding') {
      if (seat === '9C') return say(COACH_LINE.replace(/^Coach Ama Mensah, /, ''), 9000);
      if (KID_SEATS.includes(seat)) return say('"Are we there yet? Is that the airplane? Are we IN the airplane?"');
      return say(`"${PASSENGER_LINES[paxLine++ % PASSENGER_LINES.length]}"`);
    }
    if (p.phase === 'landed') return say('"Thank you, that was lovely!"');
    if (p.phase === 'descent') {
      if (seat === '13B') return say('Snoring softly. His seat is leaning way back.');
      return say(KID_SEATS.includes(seat) ? '"Are we landing? Can I see the islands?"' : '"Is that the islands? Oh, it\'s beautiful."');
    }
    // cruise
    if (DINERS[seat]) {
      if (p.served[seat]) return say(seat === BIRTHDAY_SEAT && !p.birthday ? '"Delicious, thank you. Is my granddaughter behaving back there?"' : '"Perfect, thank you!"');
      talked.add(seat);
      return say(`"${DINERS[seat].want}" (Special meal: ${MEAL_CODE[seat]}.)`, 10000);
    }
    if (seat === SATO) return say(p.sale ? '"Thank you! Emi will love the airplane."' : SATO_LINE, 12000);
    if (seat === SPILL_SEAT) return say(p.bumpsResult === 'spill' && !p.napkins ? '"I\'m fine, really, it was barely warm. Could I trouble you for some napkins?"' : '"Smooth flight! Smoother than my last one."');
    if (seat === MAE) return say(p.puffinBack ? '"Pebble says THANK YOU."' : `"${KIDS[MAE].says}"`, 9000);
    if (KIDS[seat]) {
      if (p.puffinBack) return say('"Did Mae get Pebble back? Good. I wasn\'t worried."');
      return say(`"${KIDS[seat].says}"`, 9000);
    }
    if (seat === '9C') return say(COACH_LINE.replace(/^Coach Ama Mensah, /, ''), 9000);
    if (seat === '16B') return say(p.birthday ? '"He LOVED it. Thank you."' : '"Is the cake safe?" she whispers. "Don\'t let Grandpa see it! It\'s from me and Arthur."', 9000);
    if (seat === '15E') return say('"Neeeeoww!" She flies her new toy... no, she doesn\'t have one yet. She flies her hand instead.');
    if (seat === '13B') return say('Fast asleep. Snoring very gently.');
    if (seat === '17D') return say('Typing very, very fast. "Two minutes! Sorry! Deadline!"');
    if (TEAM.includes(seat)) return say(['"PUFFINS!"', '"Are there sharks at the islands?"', '"Coach says we have to be quiet. I\'m being quiet."', '"I scored two goals last week. Well, one. Well, nearly one."'][paxLine++ % 4]);
    return say(`"${PASSENGER_LINES[paxLine++ % PASSENGER_LINES.length]}"`);
  }

  function react(action, payload, res, mine, someone = 'Someone') {
    if (!res) return;
    const p = P();
    if (res.bumped && !mine) { /* stateChanges tells the bumps */ }
    if (!res.ok) {
      if (!mine) {
        if (res.reason === 'refused' || res.reason === 'wrong-change' || res.reason === 'wrong-items' || res.reason === 'wrong-arthur') play('tt-oops', null, { volume: 0.3 });
        if (res.reason === 'just-coats' && payload.bin) { openUntil[payload.bin] = performance.now() + 3500; play('tt-lid', m.lids[payload.bin], { volume: 0.6 }); }
        return;
      }
      switch (res.reason) {
        case 'refused': {
          play('tt-oops', null, { volume: 0.5 });
          const why = REFUSALS[res.seat]?.[res.tray] ?? 'not for me';
          return ctx.toast(`${res.seat}, ${NAMED[res.seat]}, lifting the lid of tray ${res.tray}: "Oh dear, ${why}. I can't have that one." (A fuss.)`, 9000);
        }
        case 'just-coats':
          openUntil[res.bin] = performance.now() + 3500;
          play('tt-lid', m.lids[res.bin], { volume: 0.7 });
          return ctx.toast(`Bin ${res.bin}: ${BIN_JUNK[(res.bin.charCodeAt(0) + res.bin.length) % BIN_JUNK.length]} No puffin.${res.changed ? ' (A fuss: "Hey, that\'s MY bin!")' : ''}`, 6000);
        case 'wrong-items': play('tt-oops', null, { volume: 0.5 }); return ctx.toast('Mr. Sato peers into the bag. "Hmm, no, that\'s not what I asked for. The blue one, in the ROUND bottle. And the airplane." (A fuss.)', 9000);
        case 'wrong-change': play('tt-oops', null, { volume: 0.5 }); return ctx.toast(`Mr. Sato counts it twice. "${res.crowns} crowns? That doesn't seem right..." He hands it back. (A fuss.)`, 9000);
        case 'wrong-arthur': play('tt-oops', null, { volume: 0.5 }); return ctx.toast(res.seat === '16B' ? 'The whole cabin turns to 16B. Fiona Bell goes pink: "It\'s not MY birthday!" (A fuss.)' : 'The whole cabin turns to 16C, and little Arthur Bell, age 9, stands on his seat to take a bow. "It\'s not my birthday... but THANK YOU!" (A fuss. The other Arthur Bell is the one turning 90.)', 10000);
        case 'someone-in-way': return ctx.toast(`${res.who ?? 'Someone'} is in the way of the cart.`, 5000);
        case 'hands-full': return ctx.toast(`You're carrying ${ITEMS[res.carrying]?.name ?? 'something'}. Put it down first (Q).`, 5000);
        case 'too-far': if (action === 'cart' || action === 'brake' || action === 'sell') return ctx.toast('Stand right next to the cart.', 4000); break;
      }
      return ctx.toast(REASONS[res.reason] ?? 'That didn\'t work.', 6000);
    }
    switch (action) {
      case 'take':
        play('tt-paper', null, { volume: 0.4 });
        if (!mine) break;
        if (res.item === 'cake') ctx.toast(`A white cake box tied with a coral ribbon. The tag: "${CAKE_TAG}"`, 11000);
        else if (res.item === 'kit') ctx.toast('The celebration kit: an LED candle that flickers like a real one, and a stack of paper crowns.', 7000);
        else if (res.item === 'puffin') ctx.toast('Pebble the puffin: a little squashed, very loved, one eye slightly loose. Mae\'s in 5C.', 7000);
        else if (res.item === 'napkins') ctx.toast('A pack of napkins. For whoever needs them.', 4000);
        else ctx.toast(`${ITEMS[res.item].name[0].toUpperCase()}${ITEMS[res.item].name.slice(1)}. Who's it for?`, 4000);
        break;
      case 'drop': play('tt-paper', null, { volume: 0.3 }); break;
      case 'stow': play('tt-latch', null, { volume: 0.4 }); if (mine && res.item === 'cake') ctx.toast('The cake box goes in the chiller, safe and cool, out of sight.', 6000); break;
      case 'pack': case 'unpack': play('tt-lid', null, { volume: 0.25, rate: 1.5 }); break;
      case 'door': if (mine) ctx.toast(res.armed ? `Door ${res.door}: ARMED. The girt bar clips to the floor. Now someone else cross-checks it.` : `Door ${res.door}: DISARMED. Someone else cross-checks it.`, 6000); break;
      case 'check': if (mine) ctx.toast(`"Door ${res.door}, cross-checked!"`, 4000); break;
      case 'serve':
        play('tt-ping', null, { volume: 0.4 });
        if (!mine) { if (res.served) ctx.toast(`${someone} served ${res.seat}, ${NAMED[res.seat]}. "Perfect, thank you!"`, 5000); break; }
        if (res.served) ctx.toast(`${res.seat}, ${NAMED[res.seat]}, peeks under lid ${res.tray}: "Oh, that's exactly right. Thank you!"`, 7000);
        if (res.napkins) ctx.toast('Mr. Ruiz mops up with a grin. "Thanks! Lukewarm coffee: the best kind for this."', 7000);
        break;
      case 'brake': play('tt-latch', m.cart, { volume: 0.5 }); break;
      case 'cart':
        play('tt-cart', m.cart, { volume: 0.7 });
        if (mine && res.pull) { const e = eye(); ctx.teleport([0, e.y - 1.6, Math.min(9.4, e.z + res.dz)]); }
        if (mine && res.stop === CART_STOPS[SALE_STOP].id && !P().sale) ctx.toast('Row 15. Mr. Sato waves: the cart\'s here.', 4000);
        break;
      case 'sell': if (mine) { ctx.closePanel(); ctx.toast('Mr. Sato counts his change, nods and bows. "Perfect. Thank you!" Emi gets the airplane straight away.', 8000); } break;
      case 'boiler': play('tt-latch', m.boilerLamp, { volume: 0.5 }); if (mine) ctx.toast(res.boiler ? 'The hot water\'s on.' : 'The hot water\'s off.', 3000); break;
      case 'decorate': if (mine) ctx.closePanel(); break;
      case 'pa': if (mine) ctx.closePanel(); break;
      case 'bin':
        play('tt-lid', m.lids[res.bin], { volume: 0.7 });
        if (mine && res.found) ctx.toast('Bin 9L: coats, a sun hat... and, tucked behind them, a small black-and-white puffin with an orange beak. Pebble!', 8000);
        break;
      case 'lav':
        if (res.knock) { play('tt-knock', m.lavDoor, { volume: 0.8 }); if (mine) ctx.toast(res.open ? 'Nobody\'s there.' : 'Knock, knock... Nothing. Not a sound. OCCUPIED, though.', 5000); }
        if (res.lifted !== undefined) play('tt-latch', m.lavDoor, { volume: 0.3, rate: 1.4 });
        if (res.open && !res.knock && mine) ctx.closePanel();
        break;
      case 'fix': play('tt-latch', null, { volume: 0.4 }); if (mine) ctx.toast(FAULT_DONE[res.fault], 5000); break;
      case 'hint': {
        const hp = HINTS.find((x) => x.id === res.puzzle);
        if (!mine && hp) ctx.toast(`Dot's notebook · ${hp.name}: ${hp.hints[res.level - 1]}`, 10000);
        play('tt-paper', null, { volume: 0.3 });
        break;
      }
    }
    void p;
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
  const fill = (el, ...kids) => el.replaceChildren(...kids.flat().filter((k) => k != null));
  // Q: set down what you carry on a clear spot in front of you
  function dropIt() {
    const at = dropSpot({ map: { root, interactables }, camera: ctx.camera, avoid: Object.values(m.items) });
    if (!at) return ctx.toast('No room to put it down here. Try a step away', 2500);
    return act('drop', { at });
  }

  const open = (title, build, { onKey, wide = false, onClose } = {}) => {
    panelRefresh = null;
    ctx.openPanel({ title, build, onKey, wide, onClose: () => { panelRefresh = null; onClose?.(); } });
  };
  const btn = (label, onClick, cls = '') => h('button', { type: 'button', class: cls, textContent: label, on: { click: onClick } });

  // ----- The bins: pack the Puffins' bags -----
  function shapeEl(bag, r = 0) {
    const cells = turned(BAGS[bag].cells, r);
    const rows = Math.max(...cells.map(([a]) => a)) + 1, cols = Math.max(...cells.map(([, b]) => b)) + 1;
    const el = h('div', { class: 'tt-shape', style: `grid-template-columns:repeat(${cols},14px);grid-template-rows:repeat(${rows},14px)` });
    for (let a = 0; a < rows; a++) for (let b = 0; b < cols; b++) el.append(h('i', { style: cells.some(([x, y]) => x === a && y === b) ? `background:${BAGS[bag].color}` : '' }));
    return el;
  }
  function openBins() {
    let drawIt = () => {};
    const hand = ctx.hand('bins', () => drawIt()); // [the bag, its turn]
    const turn = () => { if (hand.v) hand.set([hand.v[0], (hand.v[1] + 1) % 4]); };
    play('tt-lid', null, { volume: 0.4 });
    open('The bins over rows 7 and 8', (b) => {
      const body = h('div', { style: 'display:flex;flex-direction:column;gap:12px' });
      drawIt = () => {
        const p = P();
        if (p.binsShut) { fill(body, h('div', { class: 'paper', textContent: 'All three bins are packed and latched. The aisle\'s clear.' })); return; }
        const grids = binGrids(p);
        const loose = BAG_IDS.filter((x) => !p.bags[x]);
        const [pick, rot] = hand.v && !p.bags[hand.v[0]] ? hand.v : [null, 0];
        fill(body,
          h('div', { class: 'screen-text', textContent: 'Three bins left, each 5 spaces long and 2 deep. Pick a bag, then click where its top-left goes. R (or the button) turns it. Click a packed bag to take it out again. The cake box can\'t go in a bin: it\'s fragile.' }),
          h('div', { class: 'tt-bins' }, ...PACK_BINS.map((bin) => h('div', { class: 'tt-bin' }, `Bin ${bin}`, h('div', { class: 'tt-grid' },
            ...grids[bin].flatMap((row, r) => row.map((cell, c) => h('button', {
              type: 'button', title: cell ? BAGS[cell].name : '', style: cell ? `background:${BAGS[cell].color}` : '',
              on: { click: () => {
                /* the picked bag may go where its empty corner lies over a packed one; otherwise a packed bag comes out */ const free = pick && bagCells(pick, r, c, rot)?.every(([a, b2]) => !grids[bin][a][b2]);
                if (cell && !free) { const { rot: was } = p.bags[cell]; act('unpack', { bag: cell }).then((res) => { if (res?.ok) hand.set([cell, was]); }); return; }
                if (!pick) return ctx.toast('Pick a bag first.', 3000);
                act('pack', { bag: pick, bin, r, c, rot }).then((res) => { if (res?.ok) hand.set(null); });
              } },
            }))))))),
          h('div', { class: 'tt-bags' }, ...loose.map((bag) => hand.mark(h('div', { class: `tt-bag${pick === bag ? ' on' : ''}`, on: { click: () => hand.set([bag, pick === bag ? rot : 0]) } },
            shapeEl(bag, pick === bag ? rot : 0), h('small', { textContent: BAGS[bag].name.replace(/^(a|the) /, '') })), (v) => v[0] === bag))),
          h('div', { class: 'tt-row' },
            btn('Turn (R)', turn),
            p.items.cake === 'pile' ? btn('Take the cake box', () => act('take', { item: 'cake' }).then((r) => { if (r?.ok) ctx.closePanel(); }), 'primary') : null,
            h('small', { textContent: `${loose.length} bag${loose.length === 1 ? '' : 's'} left` })),
        );
      };
      drawIt(); b.append(body); panelRefresh = drawIt;
    }, { wide: true, onKey: (e) => { if (e.code === 'KeyR') { turn(); return true; } return false; } });
  }

  // ----- The chiller -----
  function openChiller() {
    play('tt-latch', null, { volume: 0.4 });
    let drawIt = () => {};
    const lids = ctx.draft('lids', Array(7).fill(false), () => drawIt()); // peeked under, by number
    open('The chiller', (b) => {
      const body = h('div', { class: 'list', style: 'max-height:60vh' });
      drawIt = () => {
        const p = P();
        const held = carrying(p);
        const rows = [], peeked = lids.v;
        rows.push(h('div', { class: 'screen-text', textContent: 'Six special meals, lids numbered 1 to 6. The caterer forgot the stickers. Peek under a lid to see what\'s on it.' }));
        for (const t of TRAYS) {
          if (p.items[t] !== 'chiller') continue;
          const n = +t.slice(4);
          rows.push(h('div', { class: 'tt-tray' },
            h('div', {}, h('b', { textContent: `Lid ${n}` }), h('br'), h('small', { textContent: peeked[n] ? MEALS[n].join(', ') : '(lid on)' })),
            h('div', {}, peeked[n] ? null : btn('Peek', () => lids.set({ [n]: true })), btn('Take', () => act('take', { item: t }).then((r) => { if (r?.ok) ctx.closePanel(); }), 'primary'))));
        }
        const served = Object.keys(p.served).length;
        if (served) rows.push(h('small', { textContent: `${served} of 6 special meals served.` }));
        if (p.items.cake === 'chiller') {
          rows.push(h('div', { class: 'tt-tray' },
            h('div', {}, h('b', { textContent: p.cakeLit ? 'The birthday cake (candle on!)' : 'The cake box' }), h('br'), h('small', { textContent: CAKE_TAG })),
            h('div', {},
              held === 'kit' && !p.cakeLit ? btn('Put the candle on it', () => act('decorate'), 'primary') : null,
              btn('Take', () => act('take', { item: 'cake' }).then((r) => { if (r?.ok) ctx.closePanel(); })))));
        }
        if (held === 'cake' || TRAYS.includes(held)) rows.push(btn(`Put ${word(held)} back in`, () => act('stow'), 'primary'));
        fill(body, rows);
      };
      drawIt(); b.append(body); panelRefresh = drawIt;
    }, { wide: true });
  }

  // ----- The duty-free cart -----
  function openCart() {
    let drawIt = () => {};
    const sale = ctx.draft('sale', { ...Object.fromEntries(CATALOG.map((it) => [`bag-${it.id}`, false])), ...Object.fromEntries(Object.keys(TILL).map((k) => [`coin-${k}`, 0])) }, () => drawIt());
    play('tt-latch', null, { volume: 0.3 });
    open('The duty-free cart', (b) => {
      const body = h('div', { style: 'display:flex;flex-direction:column;gap:10px' });
      drawIt = () => {
        const p = P(), s = sale.v;
        const inBag = (id) => s[`bag-${id}`], coins = (k) => s[`coin-${k}`];
        const stop = CART_STOPS[p.cart].id;
        const parts = [
          h('div', { class: 'screen-text', textContent: `The cart is ${stop === 'aft' ? 'parked in the back galley' : `beside row ${stop}`}. Brake: ${p.brake ? 'ON' : 'off'}. It rolls one stop at a time (back galley, rows 18, 15, 12, 9, 6, 3), and nobody gets past it. If it rolls toward you, you walk backward with it.` }),
          h('div', { class: 'tt-row' },
            btn(p.brake ? 'Release the brake' : 'Brake on', () => act('brake')),
            btn('Roll toward the nose ▲', () => act('cart', { dir: 'fwd' })),
            btn('Roll toward the tail ▼', () => act('cart', { dir: 'back' }))),
        ];
        if (p.cart === SALE_STOP && !p.sale && flying(p)) {
          const crowns = Object.keys(TILL).reduce((sum, k) => sum + coins(k) * TILL_VALUE[k], 0);
          parts.push(
            h('div', { class: 'paper', textContent: `Mr. Sato, 15D: "The blue perfume in the round bottle, and the little toy airplane for my niece." He hands you a $${PAID.usd} bill and ${PAID.crowns} Larkspur crowns. ($1 = ${RATE} crowns. Change is given in crowns.)` }),
            h('b', { textContent: 'Into the bag:' }),
            h('div', { class: 'list', style: 'max-height:none' }, ...CATALOG.map((it) => h('button', { type: 'button', class: inBag(it.id) ? 'on' : '', on: { click: () => sale.set({ [`bag-${it.id}`]: !inBag(it.id) }) } },
              `${inBag(it.id) ? '☑' : '☐'} ${it.name}`, h('small', { textContent: `$${it.usd}` })))),
            h('b', { textContent: 'Change from the till:' }),
            h('div', { class: 'tt-row' }, ...Object.keys(TILL).map((k) => h('span', { class: 'tt-coin' },
              btn('−', () => sale.set({ [`coin-${k}`]: Math.max(0, coins(k) - 1) })),
              h('b', { textContent: String(coins(k)) }), `${TILL_NAMES[k]} (${TILL[k]} in the till)`,
              btn('+', () => sale.set({ [`coin-${k}`]: Math.min(TILL[k], coins(k) + 1) }))))),
            h('div', { class: 'tt-row' }, h('span', { class: 'tt-total', textContent: `Change: ${crowns} crowns` }),
              btn('Hand it over', () => act('sell', { items: CATALOG.map((it) => it.id).filter(inBag), change: Object.fromEntries(Object.keys(TILL).map((k) => [k, coins(k)])) }), 'primary')),
          );
        } else if (p.sale) parts.push(h('small', { textContent: 'Mr. Sato has his shopping.' }));
        else parts.push(h('small', { textContent: 'Mr. Sato in 15D wants to buy something. Push the cart up to his row.' }));
        fill(body, parts);
      };
      drawIt(); b.append(body); panelRefresh = drawIt;
    }, { wide: true });
  }

  // ----- The lavatory door -----
  function openLav() {
    open('The back lavatory', (b) => {
      const body = h('div', { style: 'display:flex;flex-direction:column;gap:10px' });
      const drawIt = () => {
        const p = P();
        fill(body,
          h('div', { class: 'screen-text', textContent: p.lav.open ? 'VACANT. The door\'s open.' : `A little sign on the door says LAVATORY, and under it a red window: OCCUPIED.${p.lav.lifted ? '\n\nThe LAVATORY sign is flipped up. Underneath: a little slider, set to OCCUPIED.' : ''}` }),
          h('div', { class: 'tt-row' },
            btn('Knock', () => act('lav', { step: 'knock' })),
            btn(p.lav.lifted ? 'Put the sign back down' : 'Lift the LAVATORY sign', () => act('lav', { step: 'lift' })),
            p.lav.lifted ? btn('Slide it to VACANT', () => act('lav', { step: 'slide' }), 'primary') : null));
      };
      drawIt(); b.append(body); panelRefresh = drawIt;
    });
  }

  // ----- The PA -----
  function openPa() {
    open('The PA', (b) => {
      const p = P();
      const out = h('div', { class: 'list' });
      fill(out,
        h('div', { class: 'screen-text', textContent: 'Everyone on board hears what you say. A birthday announcement: who\'s it for?' }),
        ...PA_CHOICES.map((c) => btn(`"Happy birthday to ${c.line}, in ${c.seat}!"`, () => act('pa', { seat: c.seat }))),
        btn('"Welcome aboard, everyone! Sit back and enjoy the sunshine."', () => { ctx.closePanel(); ctx.show('welcome'); }));
      b.append(out);
      void p;
    });
  }

  // ----- The crew tablet: the passenger manifest -----
  const SURNAMES = ['ADEYEMI', 'ALVAREZ', 'BAKER', 'BRENNAN', 'CHEN', 'COSTA', 'DIAZ', 'DUBOIS', 'EKSTROM', 'FARAH', 'FISCHER', 'GARCIA', 'GRAY', 'HALL', 'HUANG', 'IVANOV', 'JENSEN', 'KAPOOR', 'KHAN', 'KIM', 'LARSEN', 'LOPEZ', 'MARTIN', 'MORENO', 'MURPHY', 'NAKAMURA', 'NGUYEN', 'NOVAK', 'OKAFOR', 'OLSEN', 'PATEL', 'PEREZ', 'QUINN', 'REYES', 'ROSSI', 'SANTOS', 'SILVA', 'SINGH', 'TANAKA', 'TORRES', 'VARGAS', 'WALSH', 'WEBER', 'WILSON', 'YILMAZ', 'ZHANG'];
  const FIRST = ['ALEX', 'AMARA', 'BEN', 'CARLA', 'DAVID', 'ELENA', 'FELIX', 'GRACE', 'HUGO', 'ISLA', 'JAMES', 'KEIKO', 'LUCA', 'MAYA', 'NOAH', 'OLIVIA', 'PEDRO', 'RUTH', 'SAM', 'TARA', 'URSULA', 'VICTOR', 'WENDY', 'YUSUF', 'ZARA'];
  const KID_FIRST = ['MILO', 'NORA', 'OSCAR', 'RUBY', 'SOL', 'TESS', 'ELI', 'IVY', 'KAI', 'LILA', 'BO', 'JUNE'];
  const FIXED = {
    '4A': 'DUARTE/INES MS', '9D': 'ASANTE/KWAME MR', '12F': 'BELL/ARTHUR MR', '14C': 'KOBAYASHI/HANA MS', '16C': 'BELL/ARTHUR MSTR', '19F': 'OCONNELL/LIAM MR',
    '16B': 'BELL/FIONA MS', '15D': 'SATO/HARUTO MR', '15E': 'SATO/EMI MISS', '14A': 'RUIZ/RAY MR', '9C': 'MENSAH/AMA MS', '5C': 'PARK/MAE MISS',
    '8E': 'OYELARAN/JONAH MSTR', '11E': 'RAO/PRIYA MISS', '11B': 'FINCH/LEO MSTR', '9A': 'HART/ZOE MISS',
  };
  let manifestLines = null;
  function manifest() {
    if (manifestLines) return manifestLines;
    const out = [];
    let k = 0;
    for (const seat of Object.keys(SEATS)) {
      k++;
      let name = FIXED[seat];
      if (!name) {
        const kid = KID_SEATS.includes(seat);
        const sur = SURNAMES[(k * 17) % SURNAMES.length];
        const first = kid ? KID_FIRST[(k * 5) % KID_FIRST.length] : FIRST[(k * 7) % FIRST.length];
        name = `${sur}/${first} ${kid ? (k % 2 ? 'MSTR' : 'MISS') : ['MR', 'MS', 'MRS'][k % 3]}`;
      }
      out.push([name, seat, MEAL_CODE[seat] ?? '']);
    }
    out.sort((a, b) => a[0].localeCompare(b[0]));
    manifestLines = out.map(([n, s, c]) => `${n.padEnd(24)} ${s.padStart(3)}  ${c}`);
    return manifestLines;
  }
  function openManifest() {
    play('tt-ping', null, { volume: 0.3 });
    open('Crew tablet · LK 214 manifest', (b) => {
      const search = ctx.draft('manifest', { q: '' }, () => drawIt());
      const filter = search.bind(h('input', { type: 'text', placeholder: 'Search a name or seat', style: 'width:100%;box-sizing:border-box;margin:4px 0' }), 'q');
      const list = h('div', { class: 'tt-mono', style: 'max-width:100%;box-sizing:border-box;overflow-x:auto' });
      const drawIt = () => { const q = search.v.q.trim().toUpperCase(); list.textContent = manifest().filter((l) => !q || l.includes(q)).join('\n') || 'No match.'; };
      filter.addEventListener('input', () => drawIt());
      filter.addEventListener('keydown', (e) => e.stopPropagation());
      b.append(h('div', { class: 'screen-text', textContent: 'Port Ellery → Larkspur Islands · Sat Jun 14 · 120 / 120 boarded. Special meal codes on the right.' }), filter, list);
      drawIt();
    }, { wide: true });
  }

  // ----- Dot's notebook (B) -----
  function openNotebook() {
    play('tt-paper', null, { volume: 0.4 });
    open('Dot\'s notebook', (b) => {
      const body = h('div');
      const drawIt = () => {
        bookPage = Math.max(0, Math.min(NOTEBOOK_PAGES.length - 1, bookPage));
        const pg = NOTEBOOK_PAGES[bookPage];
        fill(body,
          h('div', { style: 'display:flex;gap:4px;flex-wrap:wrap;margin-bottom:8px' }, ...NOTEBOOK_PAGES.map((x, i) => btn(x.title, () => { bookPage = i; drawIt(); }, i === bookPage ? 'primary' : ''))),
          h('div', { class: 'paper', textContent: `${pg.title}\n\n${pg.lines.join('\n\n')}` }));
      };
      drawIt(); b.append(body); panelRefresh = drawIt;
    }, { wide: true, onKey: (e) => { if (e.code === 'ArrowRight') { bookPage++; panelRefresh?.(); return true; } if (e.code === 'ArrowLeft') { bookPage--; panelRefresh?.(); return true; } return false; } });
  }

  // ----- H: Dot's sticky notes (hints) -----
  function openHints() {
    play('tt-paper', null, { volume: 0.3 });
    open('Dot\'s sticky notes', (b) => {
      const list = h('div', { class: 'list' });
      const said = ctx.draft('hints', { text: 'Tucked in the back of Dot\'s notebook: sticky notes, three per job, from a nudge to the answer. Everybody sees the ones you read, and the end card counts them.' }, () => { out.textContent = said.v.text; });
      const out = h('div', { class: 'screen-text', textContent: said.v.text });
      const drawIt = () => {
        const p = P();
        const ids = [...new Set([...availableHints(p), ...Object.keys(p.hints)])];
        list.replaceChildren(...ids.map((id) => {
          const hp = HINTS.find((x) => x.id === id), used = p.hints[id] ?? 0;
          return h('button', { type: 'button', on: { click: () => act('hint', { puzzle: id }).then((r) => { if (r?.ok) said.set({ text: `${hp.name} · ${r.level}/3\n${hp.hints[r.level - 1]}` }); }) } },
            hp.name, h('small', { textContent: used ? `${used} of 3 notes read` : 'No notes read yet' }));
        }));
      };
      drawIt(); b.append(out, list); panelRefresh = drawIt;
    });
  }

  draw(createPuzzle(), true);

  // ---------- HUD ----------
  const clock = (min) => { const total = 9 * 60 + 10 + Math.floor(min); return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')} a.m.`; };
  function status(s, now) {
    const p = s.puzzle;
    if (p.won) return 'LK 214 · AT THE GATE · LARKSPUR ISLANDS';
    if (!s.startedAt) return `WAITING FOR CREW · ${s.players?.length ?? 0} OF 2`;
    if (p.phase === 'boarding') {
      const doors = DOOR_IDS.filter((d) => doorDone(p, d)).length;
      return `LK 214 · BOARDING · BINS ${p.binsShut ? '✓' : '✗'} · FRAGILE BOX ${p.items.cake === 'chiller' ? '✓' : '✗'} · DOORS ${doors}/4`;
    }
    const min = Math.max(0, Math.min(99, ((p.landedAt ?? now) - p.takeoffAt) / 60000));
    const at = `${clock(min)} · ARRIVING ${clock(SCHEDULE_MIN)}`;
    if (p.phase === 'cruise') {
      if (p.bumps && !p.bumpsResult) { const left = Math.max(0, Math.ceil((p.bumps - now) / 1000)); return `BUMPS IN 0:${String(left).padStart(2, '0')} · CART ${p.cart === 0 ? '✓' : '✗'} BRAKE ${p.brake ? '✓' : '✗'} HOT WATER ${p.boiler ? 'ON' : 'OFF'}`; }
      const left = cruiseLeft(p);
      return `LK 214 · ${at} · ${left.length} JOB${left.length === 1 ? '' : 'S'} LEFT`;
    }
    if (p.phase === 'descent') return `LK 214 · DESCENT · CABIN CHECK ${p.faults.length}/6`;
    const doors = DOOR_IDS.filter((d) => doorDone(p, d)).length;
    return `LK 214 · AT THE GATE · DISARM DOORS ${doors}/4`;
  }

  return {
    root,
    background: '#cfeaff',
    fog: null,
    bounds: [],
    interactables,
    named: { cart: m.cart, pile: m.pile },
    lobbyView: { position: [0.1, 1.72, 6.4], lookAt: [0, 1.05, -9] },
    intro: INTRO,
    help: 'WASD move · Shift sprint · Space jump · C crouch · E use · Q put down · B Dot\'s notebook · H sticky notes (hints) · Enter chat · Esc menu',
    apply,
    show(name) { if (name === 'welcome') { play('tt-chime', null, { volume: 0.6 }); ctx.toast('DING. "Welcome aboard, everyone!" A few people wave. The Puffins cheer, because they cheer at everything.', 6000); } },
    prompt,
    interact,
    release,
    event(msg) { react(msg.action, msg.payload ?? {}, msg.result, false, whoName(msg.id)); },
    update,
    key(e) {
      if (e.code === 'KeyH') { if (P()) openHints(); return true; }
      if (e.code === 'KeyB') { if (P()) openNotebook(); return true; }
      if (e.code === 'KeyQ') { const p = P(); if (!p || !carrying(p)) return false; dropIt(); return true; }
      return false;
    },
    hud(s, now) {
      now ??= hostNow();
      const p = s.puzzle;
      const held = carrying(p);
      const carry = held ? `Carrying: ${word(held)} · <kbd>Q</kbd> put down · ` : '';
      return { status: status(s, now), holding: `${carry}${ROOM_NAMES[roomAt(eye().toArray())] ?? ''} · <kbd>B</kbd> Dot's notebook · <kbd>H</kbd> notes` };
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
      const flight = Math.round(((p.landedAt ?? s.escapedAt) - p.takeoffAt) / 60000);
      const diff = flight - SCHEDULE_MIN;
      const n = p.hintCount;
      return {
        title: 'LK 214 is on the ground',
        lines: [
          diff < 0 ? `Landed ${-diff} minute${diff === -1 ? '' : 's'} early.` : diff === 0 ? 'Landed right on time, 10:00 on the dot.' : `Landed ${diff} minute${diff === 1 ? '' : 's'} late. ("Headwinds," says Captain Whitaker.)`,
          { text: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, stat: true },
          p.fusses ? `${p.fusses} fuss${p.fusses === 1 ? '' : 'es'}: ${p.fussLog.join(', ')}.` : 'Not one fuss. Dot would be so proud.',
          n ? `${n} of Dot's sticky notes read` : 'Not one sticky note read. "Who trained you? Oh. I did."',
          names() ? `The cabin crew: ${names()}` : '',
          'Thank-you notes on the galley counter: "Best flight ever!" (Mae, and Pebble). "Lovely change, very good math." (H. Sato). "I am 90 and I cried at a cake." (Arthur Bell). "PUFFINS!" (the Puffins).',
        ].filter(Boolean),
        delay: 14000,
      };
    },
    dispose() {
      stopLoops();
      root.traverse((o) => { o.geometry?.dispose(); });
    },
  };
}
