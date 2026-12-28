// Red-Eye, the players' side: draws the airplane from the room state and turns aiming and E into
// actions for the host (rules.js). Runs what only you see and hear: the lightning (timed from the
// host's clock, so everyone sees the same flashes), the view out of a window, the radio compass's
// Morse and needle, the weather broadcast, climbing the ladders, sitting in a seat, the landing.
// Opens the close-ups: the breaker wall and chart, the fuel panel, the radios, the autopilot panel,
// Winnie's chart, the manifest, the flight bag, Theo's guide (B) and Mags on the interphone (H).
// The design is design/maps/15-red-eye.md.
import * as THREE from 'three';
import { audio } from '../../audio.js';
import { dropSpot, settled, softSolids } from '../../drop.js';
import { moments } from '../moments.js';
import { buildWorld, ITEM_SPOTS } from './world.js';
import { registerSounds } from './sounds.js';
import { drawRmi, drawChart, drawMorseCard, drawWindowView, drawBreakerChart } from './textures.js';
import {
  ITEMS, SEATS, BREAKER_ROWS, BREAKER_COLS, POPPED, NEEDED, FAULTS, BREAKER_NAMES, VALVES, containerAt, WINNIE_BAG,
  BEACONS, tuned, MORSE, bearing, PLANE, FIX, ADF_MIN, ADF_MAX, APPROACH, FLAP_STOPS, AUTOBRAKE_STOPS, HATCH_FWD, HATCH_FWD_DOWN, HATCH_FWD_UP,
  HATCH_AFT, HATCH_AFT_DOWN, HATCH_AFT_UP, NOSE_HANDLE, MANIFEST_LINES, PA_START, MAGS_HELLO, MAGS_LINES,
  WINNIE_HELLO, WINNIE_LINES, THEO_HELLO, THEO_LINES, PILOTS, JACKET_NOTE, PICKLE_LINES, ATIS, VHF_OTHER, APPROACH_CHART,
  PLACARD, GUIDE, GUIDE_BEARINGS, HINTS, ROOM_NAMES, roomAt, square, TANKS,
} from './data.js';
import {
  availableHints, createPuzzle, heldBy, powered, allBreakers, leakFixed, fuelLeft, gearDown, headingOk, WAIT,
} from './rules.js';
import { INTRO } from './intro.js';

const LID = -1.62; // how far an open hatch lid swings (it stands just past upright)
// a thing that lay on a hatch when it was opened is drawn beside the hole, not above it
function besideHatch(p, at) {
  for (const [open, [x, , z], r] of [[p.hatchFwd, HATCH_FWD, 0.5], [p.hatchAft, HATCH_AFT, 0.4]]) if (open && Math.abs(at[1]) < 0.6 && Math.abs(at[0] - x) < r + 0.1 && Math.abs(at[2] - z) < r + 0.1) return [at[0], at[1], z + r + 0.25];
  return at;
}

const REASONS = {
  'hands-full': 'Your hands are full. Put it down first (Q).',
  'too-far': 'Get a little closer.',
  'cant-take': 'You can\'t get at that.',
  locked: 'The flight bag is locked: three number wheels.',
  'empty-handed': 'You aren\'t carrying anything.',
  'not-that': 'That doesn\'t go there.',
  'no-card': 'The hatch has a card reader, its light red: CREW ONLY. Mags has a key card.',
  'no-tool': 'The hatch\'s lock is a square socket, flush with the floor. It wants a T-handle. There\'s a toolkit in the avionics bay.',
  'already-in': 'That breaker is already in. Only the popped ones (white collars) can be reset.',
  'no-xfeed': 'The crossfeed valve switches don\'t move: no power to the FUEL XFEED circuit.',
  'no-adf': 'The radio compass is dark: no power. Its breaker must be out.',
  'no-ap': 'The autopilot panel\'s windows are dark: AUTOPILOT B has no power.',
  'no-flaps': 'The flap lever moves, but nothing happens out on the wings: no power to the FLAP MOTOR.',
  'no-gear-power': 'The handle won\'t budge. A placard: GEAR ALT EXT CIRCUIT REQUIRED.',
  'no-chart': 'You need a chart to mark it on.',
  'seat-taken': 'That seat\'s taken.',
  'not-pilot': 'APP has to be pressed from a pilot\'s seat. Sit down first (E on the seat).',
  'no-hint': 'Mags has nothing more on that one.',
  'bad-number': 'That isn\'t a number.',
  finished: 'You\'re down. You did it.',
};
// The light on whoever walks about, room by room: from above, how strong, from behind, how strong
const PEOPLE_LIGHT = {
  galley: ['#ffe0b4', 1.9, '#ffd9a8', 0.6], aftgalley: ['#ffe0b4', 1.7, '#ffd9a8', 0.6], business: ['#e6c8ff', 0.8, '#a88aff', 0.9], stairs: ['#ffd6b0', 1.0, '#b49aff', 0.7], economy: ['#d8c4ff', 0.75, '#b88aff', 1.0],
  lounge: ['#ffd8b0', 1.0, '#a8b0ff', 0.7], crewrest: ['#ffcf9c', 0.9, '#9fb4ff', 0.5], cockpit: ['#a8ccff', 0.7, '#8fd0ff', 0.7],
  bay: ['#e8f1ff', 1.6, '#bcd4ff', 0.6], fwdhold: ['#e8f1ff', 1.3, '#bcd4ff', 0.6], afthold: ['#e8f1ff', 1.2, '#bcd4ff', 0.6],
};
const CABIN_MOMENTS = [
  'DING. The seat-belt sign flickers. The plane drops a few feet and the overhead bins rattle. Somebody laughs nervously.',
  'Lightning, close. For a second the whole cabin is daylight-white. A baby starts crying, then stops, fascinated.',
  'Mags, on the PA: "Folks, everything\'s under control. Keep those seat belts fastened. Pickle says hi." From below, faintly: woof.',
  'A long, rolling rumble of thunder. The wings flex. Somewhere a cup of coffee tips over.',
  'The cabin lights dim further, to save the battery. The tangerine path lights glow a little brighter on the floor.',
  'A passenger in 17C applauds quietly, to no one in particular. "For morale," she says.',
];

export function createMap(ctx) {
  registerSounds(audio);
  const { root, interactables, m } = buildWorld();

  // ---------- State ----------
  let state = null;
  let lastPuzzle = null;
  let panelRefresh = null;
  let panelTick = null;
  let toldStart = false;
  let magsLine = -1, winnieLine = -1, theoLine = -1, pickleLine = 0;
  let shown = {};
  let finaleAt = null;
  let roomLit = false; const tint = new THREE.Color();
  let mySeat = null;
  let lastFlashSlot = -1;
  const cabinMoment = moments(CABIN_MOMENTS, { first: 150, every: 200 });
  let needle = 90;
  let lastMorse = -1;
  let checkResult = null;
  let chartMode = 'plot';
  const loops = {};
  const P = () => state?.puzzle;
  const me = () => ctx.selfId();
  const hostNow = () => ctx.hostNow?.() ?? Date.now();
  const eye = () => ctx.camera.position;
  const play = (name, where, opts = {}) => audio.play(name, { position: where ? (Array.isArray(where) ? where : where.getWorldPosition(new THREE.Vector3()).toArray()) : undefined, ...opts });
  const names = () => (state?.players ?? []).map((pl) => pl.name).join(', ');
  const whoName = (id) => state?.players?.find((pl) => pl.id === id)?.name;
  const carrying = (p = P()) => (p ? heldBy(p, me()) : null);
  const myRoom = () => roomAt(eye().toArray());
  const word = (id) => ITEMS[id]?.short ?? id;

  // ---------- Drawing the state ----------
  function apply(next) {
    state = next;
    const p = next.puzzle, q = lastPuzzle;
    lastPuzzle = JSON.parse(JSON.stringify(p));
    draw(p, !q);
    if (q) stateChanges(q, p);
    if (next.startedAt && !toldStart) {
      toldStart = true;
      setTimeout(() => { play('re-chime', null, { volume: 0.7 }); ctx.toast(PA_START, 11000); }, 1200);
    }
    mySeat = p.seats[me()] ?? null;
    syncLoops();
    panelRefresh?.();
  }
  const once = (key, value, fn) => { const k = JSON.stringify(value); if (shown[key] !== k) { shown[key] = k; fn(); } };
  function eicasLines(p) {
    const out = [];
    if (p.won) return [{ text: 'AUTOLAND · LAND 3', color: '#58e08a' }];
    for (const n of Object.values(FAULTS)) out.push(`${n} FAULT`);
    out.push({ text: 'ELEC ON BATTERY · SHED GALLEY + IFE', color: '#7fdcff' });
    for (const [c, n] of Object.entries(NEEDED)) if (!p.breakers.includes(c)) out.push({ text: `${n} OFF`, color: '#e6ecf2' });
    if (powered(p, 'xfeed') && !leakFixed(p)) out.push('FUEL LEAK SUSPECTED · TANK UNKNOWN');
    if (leakFixed(p)) out.push({ text: 'FUEL CONFIG OK', color: '#58e08a' });
    if (gearDown(p)) out.push({ text: 'GEAR DOWN · 3 GREEN', color: '#58e08a' });
    if (p.app.length) out.push({ text: `APP: ${p.app.join(' · ')}`, color: '#ff8a6a' });
    return out;
  }
  function draw(p, snap) {
    // the hatches
    m.holeFwd.visible = p.hatchFwd;
    m.guardFwd.visible = p.hatchFwd;
    if (!p.hatchFwd) m.guardFwd.userData.wall.userData.collider = false;
    m.readerLamp.material.color.set(p.hatchFwd ? '#3dff7a' : '#ff3a2a');
    m.holeAft.visible = p.hatchAft;
    m.guardAft.visible = p.hatchAft;
    if (!p.hatchAft) m.guardAft.userData.wall.userData.collider = false;
    m.socketHandle.visible = p.items.thandle === 'aft';
    if (snap) { m.hatchFwd.rotation.x = p.hatchFwd ? LID : 0; m.hatchAft.rotation.x = p.hatchAft ? LID : 0; }
    // panels and screens
    once('breakers', p.breakers, () => m.breakers.userData.tex.userData.redraw({ pushed: p.breakers }));
    once('eicas', eicasLines(p), () => m.eicas.userData.tex.userData.redraw({ lines: eicasLines(p) }));
    once('mcp', [p.mcp, powered(p, 'apB'), p.won], () => m.mcp.userData.tex.userData.redraw({ mcp: powered(p, 'apB') ? p.mcp : null, armed: p.won }));
    once('fuel', [p.fuel, powered(p, 'xfeed')], () => m.fuel.userData.tex.userData.redraw({ fuel: p.fuel, xfeed: powered(p, 'xfeed') }));
    once('adf', [p.adf, powered(p, 'adf')], () => m.adf.userData.tex.userData.redraw({ value: `${p.adf} kHz`, dark: !powered(p, 'adf') }));
    once('vhf', p.vhf, () => m.vhf.userData.tex.userData.redraw({ value: p.vhf.toFixed(3) }));
    m.flapLever.position.z = -26.36 + FLAP_STOPS.indexOf(p.flaps) * 0.055;
    m.abKnob.rotation.y = -AUTOBRAKE_STOPS.indexOf(p.autobrake) * 0.5 + 1.2;
    // the containers
    for (const [id, c] of Object.entries(m.containers)) {
      const open = p.open.includes(id);
      c.door.scale.y = open ? 0.12 : 1;
      once(`door${id}`, open, () => c.door.userData.tex.userData.redraw({ open }));
      c.door.position.y = open ? -2.4 + 1.48 : c.home;
      c.inside.visible = open;
      c.hit.visible = !open;
    }
    m.bagLid.rotation.x = p.bagOpen ? -1.2 : 0;
    m.bagLid.position.z = p.bagOpen ? -0.1 : 0;
    m.chartSheet.visible = p.items.chartcase === 'table';
    m.approachOnYoke.visible = p.items.approach === 'yoke';
    m.cardHand.visible = p.items.card === 'mags';
    // the carried things, where they rest
    for (const [id, o] of Object.entries(m.items)) {
      const at = String(p.items[id]);
      o.visible = true;
      if (at.startsWith('p:') || at === 'mags' || at === 'yoke' || (id === 'chartcase' && at === 'table')) { o.visible = false; continue; }
      if (at === 'ground') { const g = settled(besideHatch(p, p.ground[id] ?? [0, 0, 0])); o.position.set(g[0], g[1] + 0.04, g[2]); continue; }
      if (at === 'bag') { o.visible = p.open.includes(WINNIE_BAG); o.position.set(...ITEM_SPOTS.bag); continue; }
      if (at === 'flightbag') { o.visible = p.bagOpen; }
      const spot = ITEM_SPOTS[at];
      if (spot) o.position.set(...spot); else o.visible = false;
    }
    if (p.items.thandle === 'aft') m.items.thandle.visible = false;
    // the gear handles and viewers
    for (const k of ['left', 'right']) m.handles[k].position.z = p.mains ? 0.12 : 0;
    m.handles.nose.position.z = p.nose ? 0.12 : 0;
    for (const k of ['left', 'right']) m.viewers[k].material.emissive.set(p.mains ? '#2a8a4a' : '#203a5a');
    m.viewers.nose.material.emissive.set(p.nose ? '#2a8a4a' : '#203a5a');
  }

  function stateChanges(q, p) {
    if (p.breakerTrips > q.breakerTrips) {
      play('re-trip', [-2.4, -1.3, -25.3], { volume: 1 });
      setTimeout(() => play('re-caution', null, { volume: 0.5 }), 500);
    }
    if (!q.hatchFwd && p.hatchFwd) play('re-hatch', [0, 0, -25.6], { volume: 0.9 });
    if (!q.hatchAft && p.hatchAft) play('re-hatch', [1.45, 0, 12.6], { volume: 0.9 });
    if (!q.mains && p.mains) { play('re-gear', [0, -1, 7], { volume: 1 }); ctx.toast('THUNK... CLUNK. Both main gear legs drop out of their bays and lock. You feel it through the floor. Now the nose gear!', 8000); }
    if (!q.nose && p.nose) { play('re-gear', [0, -1.5, -27], { volume: 1 }); ctx.toast('CLUNK. The nose gear is down and locked. The EICAS: GEAR DOWN · 3 GREEN.', 7000); }
    if (!leakFixed(q) && leakFixed(p)) ctx.toast('The EICAS: FUEL CONFIG OK. The fuel gauge steadies. The leak is stopped.', 7000);
    if (!q.fix && p.fix) ctx.toast('Winnie, over the interphone, delighted: "E4? That\'s us. Now the heading. The plotter, dear."', 8000);
    if (!q.won && p.won) finaleAt = performance.now();
    if (p.flaps !== q.flaps && powered(p, 'flaps')) play('re-gear', [0, 0, 4], { volume: 0.25, rate: 1.6 });
    // the plane banks toward Kestrel when the heading comes right
    if (headingOk(p.mcp.hdg) && !headingOk(q.mcp.hdg) && p.fix) {
      play('re-chime', null, { volume: 0.4 });
      ctx.toast('The plane leans into a long, slow turn. Out of the windows the lightning swings round to the other side. Heading 144: Kestrel Island, about 35 minutes.', 9000);
      bankUntil = performance.now() + 12000;
    }
  }
  let bankUntil = 0;

  // ----- Loops -----
  function syncLoops() {
    if (loops.engines) return;
    loops.engines = audio.emitter('re-engines', { volume: 0.32 });
    loops.rain = audio.emitter('re-rain', { volume: 0.12 });
    loops.hum = audio.emitter('re-hum', { position: [0, 4.0, -26.6], volume: 0.4 });
    loops.static = audio.emitter('re-static', { position: [0, 3.6, -26.8], volume: 0 });
    loops.atis = audio.emitter('re-atis', { position: [0.1, 3.6, -26.8], volume: 0 });
  }
  function stopLoops() { for (const l of Object.values(loops)) l?.stop(); for (const k of Object.keys(loops)) delete loops[k]; }

  // ---------- Lightning (from the host's clock: everyone sees the same flashes) ----------
  const hash = (n) => { let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967296; };
  const SLOT = 2000;
  function flashNow(now = hostNow()) {
    const slot = Math.floor(now / SLOT), h = hash(slot);
    if (h >= 0.32) return { f: 0, slot };
    const start = slot * SLOT + h * 2500;
    const t = (now - start) / 1000;
    const f = t < 0 ? 0 : t < 0.07 ? 1 : t < 0.13 ? 0.15 : t < 0.26 ? 0.85 : t < 0.4 ? 0.3 * (1 - (t - 0.26) / 0.14) : 0;
    return { f, slot: f > 0 ? slot : -1 };
  }

  // ---------- The radio compass: Morse from the host's clock ----------
  function morseTimeline(id) {
    const out = [];
    let t = 0;
    for (const ch of id) {
      for (const sym of MORSE[ch]) { const d = sym === '.' ? 0.1 : 0.3; out.push([t, d, sym]); t += d + 0.1; }
      t += 0.25;
    }
    return { marks: out, length: t };
  }
  const CYCLE = 6; // seconds between identifications
  function morseAt(id, now = hostNow()) {
    const { marks } = morseTimeline(id);
    const t = (now / 1000) % CYCLE;
    const idx = marks.findIndex(([s, d]) => t >= s && t < s + d);
    return { on: idx >= 0, idx, cycle: Math.floor(now / 1000 / CYCLE) };
  }
  function needleTarget(p, now) {
    if (!powered(p, 'adf')) return null;
    const id = tuned(p.adf);
    if (!id) return 90 + Math.sin(now / 900) * 4;
    if (!BEACONS[id].at) return (200 + Math.sin(now / 700) * 80 + Math.sin(now / 230) * 30 + 360) % 360;
    return bearing(PLANE, BEACONS[id].at) + Math.sin(now / 500) * 1.2;
  }

  // ---------- Every frame ----------
  let t = 0;
  const damp = (cur, target, rate, dt) => cur + (target - cur) * Math.min(1, dt * rate);
  const v3 = new THREE.Vector3();
  let rmiAt = 0;
  function update(dt, s) {
    t = ctx.time?.(dt) ?? t + dt;
    m.decks.attach();
    const cam = ctx.camera.position;
    for (const z of m.zz) { z.getWorldPosition(v3); z.rotation.y = Math.atan2(cam.x - v3.x, cam.z - v3.z); z.position.y = (z.userData.home ??= z.position.y) + Math.sin(t * 1.3) * 0.03; }
    const p = s?.puzzle;
    // turbulence: the whole airplane sways a little (more in a turn, a lot on landing)
    const bank = performance.now() < bankUntil ? Math.sin(((bankUntil - performance.now()) / 12000) * Math.PI) * 0.02 : 0;
    root.rotation.z = Math.sin(t * 0.7) * 0.003 + Math.sin(t * 2.3) * 0.0015 + bank;
    root.position.y = Math.sin(t * 1.9) * 0.006;
    // lightning
    const now = hostNow();
    const { f, slot } = flashNow(now);
    m.flash.intensity = f * 0.8; // (a flash you notice, not one that hurts)
    { // whoever walks about is lit like the room you're looking from
      const L = PEOPLE_LIGHT[roomAt(cam.toArray())], k = roomLit ? Math.min(1, dt * 5) : 1; roomLit = true;
      m.key.color.lerp(tint.set(L[0]), k); m.key.intensity += (L[1] - m.key.intensity) * k; m.rim.color.lerp(tint.set(L[2]), k); m.rim.intensity += (L[3] - m.rim.intensity) * k;
    }
    m.light.uFlash.value = f * 0.65; m.sky.uFlash.value = f; m.sky.uTime.value = t % 3600; m.sky.uBank.value = bank * 6;
    if (slot >= 0) m.sky.uWhere.value = (hash(slot + 11) * 2 - 1) * Math.PI;
    if (slot >= 0 && slot !== lastFlashSlot) { lastFlashSlot = slot; const d = 500 + hash(slot + 7) * 1500; setTimeout(() => play('re-thunder', null, { volume: 0.35 + hash(slot + 3) * 0.3 }), d); }
    m.sky.uRun.value = (m.sky.uRun.value + dt * m.sky.uWind.value) % 3600; // the rain streams back only as fast as you're going
    if (!p) return;
    m.sky.uLeak.value = leakFixed(p) ? 0 : 1;
    { // the way down, seen from every window: the cloud, the runway's lights, rolling to a stop
      const el = finaleAt != null ? (performance.now() - finaleAt) / 1000 : p.won ? 60 : 0, roll = Math.max(0, Math.min(4.5, el - 15));
      m.sky.uLand.value = Math.min(60, el); m.sky.uGone.value = 70 * Math.min(15, el) + 70 * (roll - (roll * roll) / 9);
      m.sky.uWind.value = 1 - roll / 4.5;
    }
    // the hatches swing
    m.hatchFwd.rotation.x = damp(m.hatchFwd.rotation.x, p.hatchFwd ? LID : 0, 4, dt);
    m.hatchAft.rotation.x = damp(m.hatchAft.rotation.x, p.hatchAft ? LID : 0, 4, dt);
    // Pickle wags, the pilots snore
    m.npcs.pickle.rotation.y = -Math.PI / 2 + 0.3 + Math.sin(t * 9) * 0.03; m.pickleTail.rotation.y = Math.sin(t * 13) * 0.7; m.pickleHead.rotation.x = Math.sin(t * 0.7) * 0.16;
    m.quilts.forEach((q, i) => { q.scale.y = 1 + Math.sin(t * 1.1 + i * 1.7) * 0.02; });
    m.npcs.mags.rotation.y = Math.PI / 2 + 0.5 + Math.sin(t * 0.4) * 0.15;
    // the cockpit's screens (only redrawn when you're close)
    const here = myRoom();
    if (here === 'cockpit' || here === 'crewrest' || here === 'lounge') {
      const target = needleTarget(p, now);
      if (target != null) needle = damp(needle, target + (Math.abs(target - needle) > 180 ? (target > needle ? -360 : 360) : 0), 2.5, dt);
      needle = (needle + 360) % 360;
      const id = powered(p, 'adf') ? tuned(p.adf) : null;
      const mo = id ? morseAt(id, now) : { on: false };
      if (performance.now() - rmiAt > 60) {
        rmiAt = performance.now();
        m.rmi.userData.tex.userData.redraw({ deg: target == null ? null : needle, lamp: mo.on, khz: powered(p, 'adf') ? p.adf : null, dark: !powered(p, 'adf') });
      }
      // Morse in your ears, if you're in the cockpit
      if (id && here === 'cockpit' && mo.on) {
        const key = `${mo.cycle}:${mo.idx}`;
        if (key !== lastMorse) { lastMorse = key; const sym = morseTimeline(id).marks[mo.idx][2]; play(sym === '.' ? 're-dit' : 're-dah', null, { volume: 0.5 }); }
      }
      const off = powered(p, 'adf') ? Math.min(...Object.values(BEACONS).map((b) => Math.abs(b.khz - p.adf))) : 99;
      loops.static?.setVolume(here === 'cockpit' && powered(p, 'adf') ? (off <= 2 ? 0.05 : off <= 6 ? 0.18 : 0.3) : 0);
      loops.atis?.setVolume(here === 'cockpit' && Math.abs(p.vhf - APPROACH.atis) < 0.01 ? 0.5 : 0);
    } else { loops.static?.setVolume(0); loops.atis?.setVolume(0); }
    // getting up out of your seat (its row turns solid again once you're clear of it)
    const changed = () => ctx.emit?.('colliders-changed'); softSolids(m.rows, changed);
    // an open hatch stops you once you're clear of it (and of the window row beside the rear one, which has no other way out)
    const aft = m.guardAft.userData.wall, inRow = cam.y > 0.5 && cam.y < 2.4 && cam.x > HATCH_AFT[0] + 0.4 && Math.abs(cam.z - HATCH_AFT[2] - 0.1) < 0.6;
    if (!inRow) softSolids([m.guardFwd.userData.wall, aft], changed); else if (aft.userData.collider) { aft.userData.collider = false; changed(); }
    if (mySeat && !p.won) {
      const st = SEATS[mySeat];
      if (st && (Math.hypot(cam.x - st.at[0], cam.z - st.at[2]) > 0.75 || Math.abs(cam.y - 1.6 - st.at[1]) > 1)) { mySeat = null; act('stand'); }
    }
    // little things that happen in the cabin
    if (s.startedAt && !p.won) {
      const line = cabinMoment(t, s.startedAt); if (line) { play('re-chime', null, { volume: 0.4 }); ctx.toast(line, 8000); }
      if (Math.random() < dt / 9 && (here === 'crewrest')) play('re-snore', [0, 3.4, -22.9], { volume: 0.5 });
      if (Math.random() < dt / 25 && (here === 'fwdhold' || here === 'bay')) play('re-woof', [1.7, -2.1, -21], { volume: 0.6 });
    }
    panelTick?.(dt);
    if (finaleAt != null) finale((performance.now() - finaleAt) / 1000);
  }

  // ---------- The landing ----------
  function finale(el) {
    const steps = finale.done ??= new Set();
    const at = (k, sec, fn) => { if (el >= sec && !steps.has(k)) { steps.add(k); fn(); } };
    at('armed', 0, () => { play('re-armed', null, { volume: 0.8 }); ctx.toast('APPROACH ARMED. LOC... G/S... The autopilot captures the beam and the nose dips. You\'re going down to Kestrel.', 8000); });
    at('pa', 4, () => { play('re-chime', null, { volume: 0.7 }); ctx.toast('Mags, on the PA, very calm: "Cabin crew, seats for landing. Everyone: heads down, stay down."', 7000); });
    at('cloud', 9, () => ctx.toast('Rain hammers the windows. Then, out of the cloud: rows of lights, rushing up. The lighthouse sweeps past.', 7000));
    at('flare', 13, () => ctx.toast('"FIFTY... FORTY... THIRTY... TWENTY... TEN..."', 4000));
    at('touch', 15, () => { play('re-touchdown', null, { volume: 1 }); ctx.toast('THUMP. The wheels hit, the brakes bite, the engines roar in reverse...', 6000); });
    at('stop', 19, () => { play('re-applause', null, { volume: 0.9 }); ctx.toast('...and the A-900 rolls to a stop on Kestrel Island\'s runway. The whole cabin cheers.', 8000); });
    const shake = el >= 15 && el < 17 ? (Math.sin(el * 23) * 0.6 + Math.sin(el * 37 + 1) * 0.4) * 0.014 * Math.min(1, (17 - el) * 1.5) : el < 15 ? Math.sin(el * 3) * 0.006 : 0;
    root.position.y = shake;
    if (el > 30) finaleAt = null;
  }

  // ---------- What the crosshair says ----------
  function prompt(obj) {
    const p = P();
    if (!p) return '';
    const u = obj.userData;
    const held = carrying(p);
    switch (u.id) {
      case 'mags': return 'E · Talk to Mags, the purser';
      case 'winnie': return 'E · Talk to Winnie (2A)';
      case 'theo': return 'E · Talk to Theo';
      case 'pilot': return u.who === 'capt' ? 'Captain Okafor, asleep on oxygen' : 'First Officer Rao, asleep on oxygen';
      case 'pickle': return 'E · Pickle the corgi';
      case 'manifest': return 'E · Read the baggage manifest';
      case 'hatch':
        if (u.which === 'fwd') return p.hatchFwd ? 'E · Climb down to the avionics bay' : held === 'card' ? 'E · Swipe the crew card' : 'The floor hatch: CREW ONLY (card reader)';
        return p.hatchAft ? 'E · Climb down to the aft hold' : held === 'thandle' ? 'E · Open the hatch with the T-handle' : 'The aft cargo hatch (square socket)';
      case 'ladder-down': return `E · Climb down to ${u.which === 'fwd' ? 'the avionics bay' : 'the aft hold'}`;
      case 'ladder-up': return 'E · Climb up to the cabin';
      case 'interphone': return 'E · Call Mags (hints)';
      case 'seat': {
        if (mySeat === u.seat) return 'Braced. Walk away to get up.';
        const other = Object.entries(p.seats).find(([id, st]) => st === u.seat && id !== me());
        if (other) return `${u.seat === 'capt' ? 'Captain\'s seat' : u.seat === 'fo' ? 'First officer\'s seat' : `Seat ${u.seat}`}: ${whoName(other[0]) ?? 'taken'}`;
        return `E · Sit ${u.seat === 'capt' ? 'in the captain\'s seat' : u.seat === 'fo' ? 'in the first officer\'s seat' : `in ${u.seat}`} (brace)`;
      }
      case 'window': return 'E · Look out the window';
      case 'viewer': return 'E · Look through the gear viewer';
      case 'toolkit': return p.items.thandle === 'toolkit' ? 'E · Take the T-handle' : 'The toolkit';
      case 'breakers': return 'E · The breaker wall (P6)';
      case 'breakerchart': return 'E · Read the breaker chart';
      case 'placard': return `The placard: ${PLACARD.split('·')[1]?.trim() ?? ''}`;
      case 'eicas': return 'E · The EICAS screen';
      case 'rmi': case 'adf': return 'E · The radio compass (ADF)';
      case 'vhf': return 'E · The VHF radio';
      case 'mcp': case 'flaps': case 'autobrake': return 'E · The autopilot panel, flaps and autobrake';
      case 'fuel': return 'E · The fuel panel';
      case 'chart': return held === 'chartcase' ? 'E · Unroll Winnie\'s chart on the chart table' : p.items.chartcase === 'table' ? 'E · Winnie\'s chart' : 'The chart table';
      case 'yoke': return held === 'approach' ? 'E · Clip the approach chart on the yoke' : p.items.approach === 'yoke' ? 'E · Read the approach chart' : 'The captain\'s yoke (a chart clip)';
      case 'jacket': return 'E · The captain\'s jacket';
      case 'flightbag': return p.bagOpen ? (p.items.approach === 'flightbag' ? 'E · Take the approach chart' : 'The flight bag, open') : 'E · The captain\'s flight bag (locked)';
      case 'container': return p.open.includes(u.container) ? `E · Close AKE ${u.container}` : `E · Open AKE ${u.container}`;
      case 'bag': return `A ${u.bag.split(' (')[0]}`;
      case 'winniebag': return p.items.chartcase === 'bag' ? 'E · Winnie\'s green tartan suitcase: take the chart case' : 'Winnie\'s green tartan suitcase';
      case 'gear': return `E · Pull the ${u.handle} gear release`;
      case 'item': {
        const at = String(p.items[u.item]);
        if (u.item === 'card' && at === 'reader') return 'The crew card, in the reader';
        return held ? ITEMS[u.item].short : `E · Take ${ITEMS[u.item].name}`;
      }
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
      case 'mags': return openMags();
      case 'winnie': {
        if (winnieLine < 0) { winnieLine = 0; return readPage('Winifred Hale, 2A', WINNIE_HELLO); }
        return ctx.toast(WINNIE_LINES[winnieLine++ % WINNIE_LINES.length], 9000);
      }
      case 'theo': {
        if (theoLine < 0) { theoLine = 0; return readPage('Theo, upper deck', THEO_HELLO); }
        return ctx.toast(THEO_LINES[theoLine++ % THEO_LINES.length], 8000);
      }
      case 'pilot': play('re-snore', obj, { volume: 0.5 }); return ctx.toast(PILOTS[u.who], 9000);
      case 'pickle': play('re-woof', obj, { volume: 0.8 }); return ctx.toast(PICKLE_LINES[pickleLine++ % PICKLE_LINES.length], 5000);
      case 'manifest': return readPage('Baggage manifest', MANIFEST_LINES, true);
      case 'hatch': {
        const open = u.which === 'fwd' ? p.hatchFwd : p.hatchAft;
        if (open) return climb(u.which, 'down');
        return act('hatch', { which: u.which });
      }
      case 'ladder-down': return climb(u.which, 'down');
      case 'ladder-up': return climb(u.which, 'up');
      case 'interphone': return openHints();
      case 'seat': {
        if (mySeat === u.seat) return;
        return act('sit', { seat: u.seat });
      }
      case 'window': return openWindow(u.side);
      case 'viewer': {
        const down = u.which === 'nose' ? p.nose : p.mains;
        return ctx.toast(down ? 'Through the little lens: the gear leg, its painted stripes lined up. DOWN AND LOCKED.' : 'Through the little lens: the dark gear bay, the wheels tucked up. The stripes don\'t line up: NOT DOWN.', 6000);
      }
      case 'toolkit': if (p.items.thandle === 'toolkit') return act('take', { item: 'thandle' }); return ctx.toast('The toolkit: wrenches, a flashlight with dead batteries, a roll of speed tape.', 5000);
      case 'breakers': return openBreakers();
      case 'breakerchart': return openBreakerChart();
      case 'placard': return ctx.toast(PLACARD, 7000);
      case 'eicas': return openEicas();
      case 'rmi': case 'adf': return openAdf();
      case 'vhf': return openVhf();
      case 'mcp': case 'flaps': case 'autobrake': return openMcp();
      case 'fuel': return openFuel();
      case 'chart': {
        if (held === 'chartcase') return act('place', { spot: 'table' });
        if (p.items.chartcase === 'table') return openChart();
        return ctx.toast('A fold-out chart table. Empty. The flight computers usually do the navigating.', 5000);
      }
      case 'yoke': {
        if (held === 'approach') return act('place', { spot: 'yoke' });
        if (p.items.approach === 'yoke') return openApproach(true);
        return ctx.toast('The captain\'s yoke. There\'s a little clip on it for a chart.', 4000);
      }
      case 'jacket': return readPage('The captain\'s jacket', ['Four gold stripes on each sleeve. A name tag: CAPT. A. OKAFOR.', JACKET_NOTE]);
      case 'flightbag': {
        if (!p.bagOpen) return openFlightBag();
        if (p.items.approach === 'flightbag') return act('take', { item: 'approach' });
        return ctx.toast('The flight bag: a spare tie, granola bars, a photo of two kids and a dog. The charts are gone.', 5000);
      }
      case 'container': return act('container', { id: u.container });
      case 'bag': return ctx.toast(`${cap(u.bag)}. Not Winnie's.`, 6000);
      case 'winniebag': if (p.items.chartcase === 'bag') return act('take', { item: 'chartcase' }); return ctx.toast('Winnie\'s suitcase. Knitting, a cardigan, a tin of mints. The chart case is gone.', 5000);
      case 'gear': return act('gear', { handle: u.handle });
      case 'item': {
        if (u.item === 'card' && p.items.card === 'reader') return;
        return act('take', { item: u.item });
      }
    }
  }
  function release() {}
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  function climb(which, dir) {
    const p = P();
    if (which === 'fwd' && !p.hatchFwd) return;
    if (which === 'aft' && !p.hatchAft) return;
    play('re-hatch', null, { volume: 0.35, rate: 1.5 });
    const to = which === 'fwd' ? (dir === 'down' ? HATCH_FWD_DOWN : HATCH_FWD_UP) : (dir === 'down' ? HATCH_AFT_DOWN : HATCH_AFT_UP);
    ctx.teleport([to[0], to[1] + 0.05, to[2]]);
    if (dir === 'down') setTimeout(() => ctx.toast(which === 'fwd' ? 'Down the ladder into the avionics bay: racks of humming boxes, a smell like burnt toast, and a whole wall of circuit breakers.' : 'Down into the aft hold. Cold, loud, the wing box humming in front of you. A cargo net down the middle, a red handle on each side of it.', 7000), 300);
  }
  function react(action, payload, res, mine, who) {
    if (!res) return;
    const someone = who ?? 'Someone';
    if (!res.ok) {
      if (!mine) {
        if (res.reason === 'tripped') ctx.toast(`BANG! ${someone} reset ${BREAKER_NAMES[payload.code] ?? 'a breaker'} and the whole bank tripped again. Every breaker pushed in so far popped back out.`, 8000);
        if (res.reason === 'not-ready') ctx.toast(`${someone} pressed APP. The EICAS: ${res.missing.join(' · ')}`, 10000);
        return;
      }
      switch (res.reason) {
        case 'bank-hot': return ctx.toast(`The bank is still hot from that trip. Give it ${Math.ceil(res.left / 1000)} seconds to cool.`, 3000);
        case 'winnie-busy': return ctx.toast(`Winnie: "Let me check those lines first, dear." (${Math.ceil(res.left / 1000)} seconds.)`, 3000);
        case 'bag-stuck': return ctx.toast(`The brass wheels are stuck fast. They'll loosen in ${Math.ceil(res.left / 1000)} seconds.`, 3000);
        case 'tripped': return ctx.toast(`BANG! ${BREAKER_NAMES[payload.code]} (${payload.code}): the whole bank trips. Every breaker you'd pushed in pops back out. Theo's checklist said not that one. (The bank needs ${WAIT.bank} seconds to cool.)`, 9000);
        case 'wrong-square': return ctx.toast(`Winnie, on the interphone: "${res.square}? Hmm. Do the lines really cross there? Draw all three."`, 7000);
        case 'wrong-code': play('re-click', null, { volume: 0.4 }); return ctx.toast('Click, click, click. The bag stays locked, and the brass wheels stick for a moment.', 4000);
        case 'mains-first': play('re-swing', [NOSE_HANDLE[0], NOSE_HANDLE[1], NOSE_HANDLE[2]], { volume: 0.8 }); return ctx.toast('The handle gives, the nose gear drops... and swings back up with a groan. Theo\'s guide: mains first, always.', 7000);
        case 'not-ready': play('re-caution', null, { volume: 0.6 }); return ctx.toast(`APP won't arm. The EICAS: ${res.missing.join(' · ')}`, 11000);
        case 'hands-full': return ctx.toast(`You're carrying ${ITEMS[res.carrying]?.name ?? 'something'}. Put it down first (Q).`, 5000);
      }
      return ctx.toast(REASONS[res.reason] ?? 'That didn\'t work.', 6000);
    }
    switch (action) {
      case 'take':
        play('re-paper', null, { volume: 0.5 });
        if (!mine) break;
        if (res.item === 'card') ctx.toast('Mags presses her key card into your hand: "The hatch is right there by your feet."', 6000);
        if (res.item === 'thandle') ctx.toast('A steel T-handle with a square tip. Somewhere there\'s a square socket waiting for it.', 6000);
        if (res.item === 'chartcase') ctx.toast('Winnie\'s chart case: a leather tube, scuffed and loved. Inside: a rolled chart, a plotter, a Morse card. It goes on the chart table in the cockpit.', 8000);
        if (res.item === 'approach') openApproach(false);
        break;
      case 'drop': play('re-paper', null, { volume: 0.3 }); break;
      case 'place':
        play('re-paper', null, { volume: 0.6 });
        if (res.spot === 'table') { ctx.toast(mine ? 'You unroll Winnie\'s chart on the chart table and pin the corners. E to work on it.' : `${someone} unrolled Winnie's chart on the cockpit's chart table.`, 7000); if (mine) setTimeout(openChart, 400); }
        if (res.spot === 'yoke') ctx.toast(mine ? 'The approach chart goes in the clip on the captain\'s yoke.' : `${someone} clipped the Kestrel approach chart on the captain's yoke.`, 6000);
        break;
      case 'hatch':
        if (res.fresh) ctx.toast(mine ? (res.which === 'fwd' ? 'BEEP. The reader turns green, keeps the card, and the hatch unlatches. A ladder leads down into the dark. (E to climb down.)' : 'The T-handle turns with a clunk and the hatch swings up. Cold air, a ladder down to the aft hold.') : `${someone} opened the ${res.which === 'fwd' ? 'galley\'s floor hatch' : 'aft cargo hatch'}.`, 7000);
        break;
      case 'breaker':
        play('re-breaker', [-2.5, -1.3, -25.3], { volume: 0.7 });
        if (mine && res.in && allBreakers(P())) ctx.toast('The six are in. Somewhere above, screens flicker back to life.', 6000);
        break;
      case 'fuel': play('re-click', null, { volume: 0.5 }); break;
      case 'fuelcheck': play('re-caution', null, { volume: 0.3 }); checkResult = res.status; panelRefresh?.(); break;
      case 'container': play('re-container', containerAt(res.id), { volume: 0.7 }); break;
      case 'adf': case 'vhf': case 'mcp': case 'autobrake': play('re-click', null, { volume: 0.35 }); break;
      case 'flaps': play('re-click', null, { volume: 0.5 }); break;
      case 'bagcode': if (res.fresh) { play('re-click', null, { volume: 0.6 }); if (mine) { ctx.closePanel(); ctx.toast('8... 2... 4. Click! The flight bag opens. On top: the Kestrel Island charts. (E to take the approach chart.)', 7000); } } break;
      case 'fix': break;
      case 'gear':
        play('re-click', null, { volume: 0.6 });
        if (res.half && mine) { play('re-swing', null, { volume: 0.6 }); ctx.toast(`You pull the ${res.handle} handle. Through the floor, a gear leg drops... and starts to swing back up. The other one has to go at the same moment! Count it down together.`, 8000); }
        break;
      case 'sit': {
        if (!mine) break;
        mySeat = res.seat;
        const st = SEATS[res.seat];
        const row = seatBlock(st.at);
        if (row) { row.userData.collider = false; ctx.emit?.('colliders-changed'); }
        ctx.teleport([st.at[0], st.at[1] + 0.02, st.at[2]]);
        play('re-click', null, { volume: 0.4 });
        ctx.toast(st.pilot ? `You sit in the ${res.seat === 'capt' ? 'captain\'s' : 'first officer\'s'} seat and buckle the harness. Your hands are nowhere near the yoke. Good. Press APP on the autopilot panel when everyone's braced.` : `You sit in ${res.seat}, buckle up and brace. Walk away to get up.`, 7000);
        break;
      }
      case 'stand': break;
      case 'hint': {
        const hp = HINTS.find((x) => x.id === res.puzzle);
        if (!mine && hp) ctx.toast(`Mags, on the interphone · ${hp.name}: ${hp.hints[res.level - 1]}`, 10000);
        play('re-chime', null, { volume: 0.2, rate: 1.4 });
        break;
      }
    }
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
  // the solid block round a seat
  const seatBlock = (at) => m.rows.find((o) => {
    const { width, height, depth } = o.geometry.parameters, d = o.position;
    return Math.abs(at[0] - d.x) < width / 2 && Math.abs(at[2] - d.z) < depth / 2 && Math.abs(at[1] + height / 2 - d.y) < 0.3;
  });
  // Q: set down what you carry on a clear spot in front of you
  function dropIt() {
    const at = dropSpot({ map: { root, interactables }, camera: ctx.camera, avoid: Object.values(m.items) });
    if (!at) return ctx.toast('No room to put it down here. Try a step away', 2500);
    return act('drop', { at });
  }

  const open = (title, build, { onKey, wide = false, onClose } = {}) => {
    panelRefresh = null; panelTick = null;
    ctx.openPanel({ title, build, onKey, wide, onClose: () => { panelRefresh = null; panelTick = null; onClose?.(); } });
  };
  const btn = (label, onClick, cls = '') => h('button', { type: 'button', class: cls, textContent: label, on: { click: onClick } });
  function readPage(title, lines, mono = false) {
    play('re-paper', null, { volume: 0.4 });
    open(title, (b) => b.append(h('div', { class: mono ? 'screen-text' : 'paper', textContent: lines.join(mono ? '\n' : '\n\n') })), { wide: mono });
  }
  const fmtFuel = (n) => (n >= 0 ? `${Math.floor(n)} MIN` : 'RESERVE');

  // Mags in the galley
  function openMags() {
    const p = P();
    if (magsLine < 0 || p.items.card === 'mags') {
      magsLine = Math.max(0, magsLine);
      play('re-paper', null, { volume: 0.3 });
      return open('Mags, the purser', (b) => {
        const body = h('div');
        const drawIt = () => {
          const q = P();
          fill(body, h('div', { class: 'paper', textContent: MAGS_HELLO.join('\n\n') }),
            h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin-top:10px' },
              q.items.card === 'mags' ? btn('Take the crew key card', () => act('take', { item: 'card' }).then((r) => { if (r?.ok) ctx.closePanel(); }), 'primary') : null,
              btn('Ask for help (H)', () => openHints())));
        };
        drawIt(); b.append(body); panelRefresh = drawIt;
      });
    }
    return ctx.toast(MAGS_LINES[magsLine++ % MAGS_LINES.length], 8000);
  }

  // The breaker wall: rows A to H, columns 1 to 10
  function openBreakers() {
    play('re-click', null, { volume: 0.3 });
    open('P6 circuit breakers', (b) => {
      const grid = h('div', { class: 're-grid', style: `grid-template-columns: 26px repeat(${BREAKER_COLS}, 1fr)` });
      const drawIt = () => {
        const p = P();
        const cells = [h('div'), ...Array.from({ length: BREAKER_COLS }, (_, i) => h('div', { textContent: String(i + 1) }))];
        for (const r of BREAKER_ROWS) {
          cells.push(h('div', { textContent: r }));
          for (let c = 1; c <= BREAKER_COLS; c++) {
            const code = `${r}${c}`;
            const out = POPPED.includes(code) && !p.breakers.includes(code);
            cells.push(btn(out ? 'OUT' : code, () => act('breaker', { code }), out ? 'out' : ''));
          }
        }
        grid.replaceChildren(...cells);
      };
      drawIt();
      b.append(h('div', { class: 'paper', textContent: 'Eighty breakers, labeled only by row and column. The popped ones stick out, showing a white collar (OUT). Click one to push it in, or to pull it back out. What each one IS is on the chart in the cockpit.' }), grid);
      panelRefresh = drawIt;
    }, { wide: true });
  }
  function openBreakerChart() {
    play('re-paper', null, { volume: 0.4 });
    open('Circuit breaker chart (P6)', (b) => {
      const c = h('canvas', { width: 1200, height: 760, style: 'width:100%;height:auto' });
      const g = c.getContext('2d');
      drawBreakerChart(g, 1200, 760);
      document.fonts?.ready.then(() => drawBreakerChart(g, 1200, 760));
      b.append(c);
    }, { wide: true });
  }
  function openEicas() {
    open('EICAS', (b) => {
      const box = h('div', { class: 're-eicas' });
      const drawIt = () => { box.textContent = eicasLines(P()).map((l) => (typeof l === 'string' ? l : l.text)).join('\n'); };
      drawIt();
      b.append(h('div', { class: 'paper', textContent: 'Engine Indicating and Crew Alerting System: the airplane\'s list of what\'s wrong.' }), box);
      panelRefresh = drawIt;
    });
  }

  // The fuel panel
  function openFuel() {
    play('re-click', null, { volume: 0.3 });
    checkResult = null;
    open('Fuel panel', (b) => {
      const body = h('div', { class: 're-panel' });
      const drawIt = () => {
        const p = P();
        const sw = (k, label) => btn(`${label}\n${k.startsWith('x') ? (p.fuel[k] ? 'OPEN' : 'CLOSED') : (p.fuel[k] ? 'ON' : 'OFF')}`, () => act('fuel', { switch: k }), `re-sw${p.fuel[k] ? (k.startsWith('x') ? ' open' : ' on') : ''}`);
        fill(body,
          h('div', { class: 're-label', textContent: `TANKS (LEFT TO RIGHT): ${TANKS.join(' | ')}` }),
          h('div', { class: 're-row' }, h('span', { class: 're-label', textContent: 'PUMPS' }), sw('m1', 'MAIN 1'), sw('m2', 'MAIN 2'), sw('c1', 'CTR L'), sw('c2', 'CTR R'), sw('m3', 'MAIN 3'), sw('m4', 'MAIN 4')),
          h('div', { class: 're-row' }, h('span', { class: 're-label', textContent: powered(p, 'xfeed') ? 'XFEED' : 'XFEED (NO POWER)' }), ...VALVES.map((k) => sw(k, `XFEED ${k[1]}`))),
          h('div', { class: 're-row' }, btn('CHECK', () => act('fuelcheck'), 'primary'), h('span', { class: 're-label', textContent: `FUEL ${fmtFuel(fuelLeft(state, hostNow()))}${leakFixed(p) ? '' : ' · BURNING FAST'}` })),
          checkResult ? h('div', { class: 're-eicas', textContent: checkResult.join('\n') }) : null,
        );
        for (const el of body.querySelectorAll('.re-sw')) el.style.whiteSpace = 'pre';
      };
      drawIt(); b.append(body); panelRefresh = drawIt;
    }, { wide: true });
  }

  // The radio compass: frequency, the RMI, the IDENT lamp
  function openAdf() {
    open('Radio compass (ADF) · RMI', (b) => {
      const body = h('div', { class: 're-panel' });
      const c = h('canvas', { width: 360, height: 360, style: 'width:min(300px,60vw);height:auto;display:block;margin:6px auto' });
      const g = c.getContext('2d');
      const win = h('span', { class: 're-win' });
      const input = h('input', { type: 'text', placeholder: 'kHz', maxLength: 3, on: { keydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); set(Number(input.value)); } } } });
      ctx.draft('adf', { khz: '' }).bind(input, 'khz');
      const set = (khz) => { if (Number.isFinite(khz)) act('adf', { khz }); };
      const drawIt = () => {
        const p = P();
        win.textContent = powered(p, 'adf') ? `${p.adf}` : '---';
      };
      const step = (d) => btn(`${d > 0 ? '+' : ''}${d}`, () => set(P().adf + d));
      body.append(
        h('div', { class: 're-row' }, h('span', { class: 're-label', textContent: 'ADF kHz' }), win, step(-10), step(-1), step(1), step(10), input, btn('Tune', () => set(Number(input.value)), 'primary')),
        c,
        h('div', { class: 're-label', textContent: `Tunes ${ADF_MIN} to ${ADF_MAX} kHz. When a beacon comes in, its call letters play in Morse (and blink the IDENT lamp), and the needle points at it.` }),
      );
      b.append(body);
      drawIt(); panelRefresh = drawIt;
      panelTick = () => {
        const p = P();
        const id = powered(p, 'adf') ? tuned(p.adf) : null;
        const mo = id ? morseAt(id) : { on: false };
        const target = needleTarget(p, hostNow());
        drawRmi(g, 360, 360, { deg: target == null ? null : needle, lamp: mo.on, khz: powered(p, 'adf') ? p.adf : null, dark: !powered(p, 'adf') });
      };
    });
  }

  // The VHF radio: tune Kestrel's weather broadcast
  function openVhf() {
    open('VHF 1', (b) => {
      const body = h('div', { class: 're-panel' });
      const win = h('span', { class: 're-win' });
      const heard = h('div', { class: 're-eicas', style: 'color:#cfe6ff' });
      const input = h('input', { type: 'text', placeholder: 'MHz', maxLength: 7, on: { keydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); set(Number(input.value)); } } } });
      ctx.draft('vhf', { mhz: '' }).bind(input, 'mhz');
      const set = (mhz) => { if (Number.isFinite(mhz)) act('vhf', { mhz }); };
      const drawIt = () => {
        const p = P();
        win.textContent = p.vhf.toFixed(3);
        heard.textContent = Math.abs(p.vhf - APPROACH.atis) < 0.01 ? `A flat, automatic voice, crackly and far away:\n\n"${ATIS}"` : `You hear: ${VHF_OTHER[Math.floor(p.vhf * 40) % VHF_OTHER.length]}`;
      };
      const step = (d, l) => btn(l, () => set(+(P().vhf + d).toFixed(3)));
      body.append(h('div', { class: 're-row' }, h('span', { class: 're-label', textContent: 'VHF MHz' }), win, step(-1, '-1'), step(-0.025, '-.025'), step(0.025, '+.025'), step(1, '+1'), input, btn('Tune', () => set(Number(input.value)), 'primary')), heard);
      b.append(body);
      drawIt(); panelRefresh = drawIt;
    });
  }

  // The autopilot panel (MCP), flaps and autobrake, and APP
  function openMcp() {
    open('Autopilot panel · flaps · autobrake', (b) => {
      const body = h('div', { class: 're-panel' });
      const inputs = {};
      const typed = ctx.draft('mcp', { nav: '', crs: '', hdg: '', alt: '', baro: '' });
      const enter = (k) => { act('mcp', { field: k, value: Number(typed.v[k]) }); typed.set({ [k]: '' }); inputs[k].value = ''; };
      const drawIt = () => {
        const p = P();
        const on = powered(p, 'apB');
        const field = (k, label, steps) => {
          const inp = inputs[k] ?? (inputs[k] = typed.bind(h('input', { type: 'text', maxLength: 6, placeholder: label, on: { keydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); enter(k); } } } }), k));
          return h('div', { class: 're-row' },
            h('span', { class: 're-label', textContent: label }),
            h('span', { class: 're-win', textContent: on ? (k === 'nav' ? p.mcp.nav.toFixed(2) : k === 'crs' || k === 'hdg' ? String(p.mcp[k]).padStart(3, '0') : String(p.mcp[k])) : '---' }),
            ...steps.map((d) => btn(`${d > 0 ? '+' : ''}${d}`, () => act('mcp', { field: k, value: +(p.mcp[k] + d).toFixed(2) }))),
            inp, btn('Set', () => enter(k)));
        };
        fill(body,
          on ? null : h('div', { class: 're-eicas', textContent: 'MCP DARK · AUTOPILOT B: NO POWER' }),
          field('nav', 'NAV', [-1, -0.05, 0.05, 1]),
          field('crs', 'COURSE', [-10, -1, 1, 10]),
          field('hdg', 'HDG', [-10, -1, 1, 10]),
          field('alt', 'ALT', [-1000, -100, 100, 1000]),
          field('baro', 'BARO', [-10, -1, 1, 10]),
          h('div', { class: 're-row' }, h('span', { class: 're-label', textContent: 'FLAPS' }), ...FLAP_STOPS.map((v) => btn(String(v), () => act('flaps', { value: v }), p.flaps === v ? 'primary' : ''))),
          h('div', { class: 're-row' }, h('span', { class: 're-label', textContent: 'AUTOBRAKE' }), ...AUTOBRAKE_STOPS.map((v) => btn(String(v), () => act('autobrake', { value: v }), p.autobrake === v ? 'primary' : ''))),
          h('div', { class: 're-row' }, btn('APP', () => act('app'), 'primary'), h('span', { class: 're-label', textContent: SEATS[mySeat]?.pilot ? 'You\'re in a pilot\'s seat.' : 'APP: press it from a pilot\'s seat.' })),
          p.app.length ? h('div', { class: 're-eicas', textContent: `LAST APP: ${p.app.join('\n')}` }) : null,
        );
      };
      drawIt(); b.append(body); panelRefresh = drawIt;
    }, { wide: true });
  }

  // Winnie's chart: bearing lines, the plotter, mark our square
  function openChart() {
    play('re-paper', null, { volume: 0.5 });
    let paint = () => {};
    const marks = ctx.draft('chart', { FAR: null, GNB: null, CRV: null, plot: [] }, () => paint()); // the pencil lines, and the plotter's two points
    const degrees = ctx.draft('chart-degrees', { FAR: '', GNB: '', CRV: '' });
    open('Winnie\'s chart', (b) => {
      const W = 600;
      const c = h('canvas', { width: W, height: W });
      const g = c.getContext('2d');
      let hover = null;
      const read = h('div', { class: 're-eicas', style: 'color:#18202c;background:#fbf3df' });
      paint = () => {
        const { plot, ...lines } = marks.v;
        drawChart(g, W, W, { lines: Object.fromEntries(Object.entries(lines).filter(([, d]) => Number.isFinite(d))), mark: P().fix ? FIX : null, plot, hover: chartMode === 'mark' ? hover : null });
        if (chartMode === 'mark') { read.textContent = 'Click the square where we are.'; return; }
        if (plot.length < 2) { read.textContent = plot.length ? 'PLOTTER: click a second point.' : ''; return; }
        const nm = Math.round(Math.hypot(plot[1][0] - plot[0][0], plot[1][1] - plot[0][1]) * 60);
        read.textContent = `PLOTTER: from ${square(plot[0])} to ${square(plot[1])}\nBEARING ${String(bearing(plot[0], plot[1])).padStart(3, '0')}° · ${nm} NM (about ${Math.round(nm / 8)} min)`;
      };
      const at = (e) => { const r = c.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 10, ((e.clientY - r.top) / r.height) * 10]; };
      c.addEventListener('mousemove', (e) => { hover = at(e); if (chartMode === 'mark') paint(); });
      c.addEventListener('click', (e) => {
        const pt = at(e);
        if (chartMode === 'mark') { act('fix', { square: square(pt) }).then(() => paint()); return; }
        const { plot } = marks.v;
        marks.set({ plot: plot.length >= 2 ? [pt] : [...plot, pt] });
      });
      const lineRow = (id) => {
        const inp = degrees.bind(h('input', { type: 'text', maxLength: 3, placeholder: 'deg' }), id);
        const go = () => { const d = Number(inp.value); if (inp.value === '') marks.set({ [id]: null }); else if (Number.isFinite(d)) marks.set({ [id]: ((Math.round(d) % 360) + 360) % 360 }); };
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
        return h('div', { class: 're-row' }, h('span', { class: 're-label', textContent: `${id} ${BEACONS[id].name}` }), inp, btn('Draw', go));
      };
      const modeBtns = h('div', { class: 're-row' });
      const drawModes = () => modeBtns.replaceChildren(
        btn('Plotter', () => { chartMode = 'plot'; drawModes(); paint(); }, chartMode === 'plot' ? 'primary' : ''),
        btn('Mark our square', () => { chartMode = 'mark'; drawModes(); paint(); }, chartMode === 'mark' ? 'primary' : ''));
      drawModes();
      b.append(h('div', { class: 're-chart' }, c, h('div', { class: 're-side' },
        h('div', { class: 'paper', textContent: 'Draw each beacon\'s bearing line (from the radio compass\'s needle) through it. Everybody at the table draws on the same chart.' }),
        lineRow('FAR'), lineRow('GNB'), lineRow('CRV'),
        modeBtns, read,
        h('div', { class: 're-row' }, btn('Morse card', openMorse), btn('Winnie\'s notes', () => readPage(GUIDE_BEARINGS.title, GUIDE_BEARINGS.lines)), P().items.chartcase === 'table' && !carrying() ? btn('Take the chart case', () => act('take', { item: 'chartcase' }).then((r) => { if (r?.ok) ctx.closePanel(); })) : null))));
      paint();
      document.fonts?.ready.then(paint);
      panelRefresh = paint;
    }, { wide: true });
  }
  function openMorse() {
    open('Winnie\'s Morse card', (b) => {
      const c = h('canvas', { width: 600, height: 420, style: 'width:100%;height:auto' });
      drawMorseCard(c.getContext('2d'), 600, 420);
      document.fonts?.ready.then(() => drawMorseCard(c.getContext('2d'), 600, 420));
      b.append(c, h('div', { class: 'paper', textContent: '· is a short beep (dit), – a long one (dah). Letters are separated by a pause.' }));
    }, { wide: true });
  }
  function openApproach(onYoke) {
    play('re-paper', null, { volume: 0.5 });
    open('Kestrel Island · ILS RWY 26', (b) => b.append(h('div', { class: 'paper', textContent: APPROACH_CHART.join('\n\n') }),
      onYoke && !carrying() ? btn('Take it off the clip', () => act('take', { item: 'approach' }).then((r) => { if (r?.ok) ctx.closePanel(); })) : h('div', { class: 'note', textContent: onYoke ? '' : 'Clip it on the captain\'s yoke in the cockpit (E), so everyone can read it.' })));
  }
  function openFlightBag() {
    play('re-click', null, { volume: 0.4 });
    let drawIt = () => {};
    const wheels = ctx.draft('flight-bag', ['0', '0', '0'], () => drawIt());
    open('The captain\'s flight bag', (b) => {
      const row = h('div', { class: 're-row', style: 'justify-content:center' });
      drawIt = () => row.replaceChildren(...wheels.v.map((d, i) => h('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:4px' },
        btn('▲', () => wheels.set({ [i]: String((Number(d) + 1) % 10) })),
        h('span', { class: 're-win', textContent: d, style: 'min-width:54px' }),
        btn('▼', () => wheels.set({ [i]: String((Number(d) + 9) % 10) })))));
      drawIt();
      b.append(h('div', { class: 'paper', textContent: 'A black flight bag, monogrammed A.O. Three brass number wheels. A luggage tag: "IF FOUND, RETURN TO CAPT. OKAFOR. CONTENTS: CHARTS, SNACKS."' }), row,
        h('div', { class: 're-row', style: 'justify-content:center' }, btn('Try it', () => act('bagcode', { code: wheels.v.join('') }), 'primary')));
      panelRefresh = drawIt;
    }, { onKey: (e) => { if (/^Digit[0-9]$/.test(e.code)) { wheels.set([...wheels.v.slice(1), e.code.slice(5)]); return true; } if (e.code === 'Enter') { act('bagcode', { code: wheels.v.join('') }); return true; } return false; } });
  }

  // The view out of a window: the storm, the wing, the lightning
  function openWindow(side) {
    const z = eye().z;
    const row = Math.round((z + 8) / 0.95 + 10);
    const over = z > -1.5 && z < 9.5 ? Math.max(0, Math.min(1, (z + 1.5) / 11)) : null;
    open(`The view from row ${row <= 2 ? (z < -20.5 ? 1 : 2) : Math.max(10, Math.min(40, row))}, ${side > 0 ? 'right' : 'left'} side`, (b) => {
      const c = h('canvas', { width: 720, height: 460, style: 'display:block;margin:0 auto;width:min(100%, 104vh);height:auto' });
      const g = c.getContext('2d');
      b.append(c, h('div', { class: 'paper', textContent: over == null ? 'Black cloud, rain streaming sideways, and every few seconds the lightning. No wing from here: it\'s further back, over rows 19 to 30.' : `The ${side > 0 ? 'right' : 'left'} wing, out in the dark, its engines thrumming. You can only really see it when the lightning flashes.` }));
      panelTick = () => {
        const { f } = flashNow();
        drawWindowView(g, 720, 460, { side, over, flash: f, leak: !leakFixed(P()), t: performance.now() / 1000, landing: finaleAt != null ? Math.max(0, ((performance.now() - finaleAt) / 1000 - 9) / 4) : 0 });
      };
    }, { wide: true });
  }

  // B: Theo's Spotter's Guide
  let bookPage = 0;
  function openGuide() {
    play('re-paper', null, { volume: 0.4 });
    const pages = () => [...GUIDE, ...(P()?.items.chartcase === 'table' || String(P()?.items.chartcase).startsWith('p:') ? [GUIDE_BEARINGS] : [])];
    open('The Spotter\'s Guide to the A-900', (b) => {
      const body = h('div');
      const drawIt = () => {
        const list = pages();
        bookPage = Math.max(0, Math.min(list.length - 1, bookPage));
        const pg = list[bookPage];
        fill(body,
          h('div', { style: 'display:flex;gap:4px;flex-wrap:wrap;margin-bottom:8px' }, ...list.map((x, i) => btn(x.title, () => { bookPage = i; drawIt(); }, i === bookPage ? 'primary' : ''))),
          h('div', { class: 'paper', textContent: `${pg.title}\n\n${pg.lines.join('\n\n')}` }));
      };
      drawIt(); b.append(body); panelRefresh = drawIt;
    }, { wide: true, onKey: (e) => { if (e.code === 'ArrowRight') { bookPage++; panelRefresh?.(); return true; } if (e.code === 'ArrowLeft') { bookPage--; panelRefresh?.(); return true; } return false; } });
  }

  // H: Mags on the interphone
  function openHints() {
    play('re-chime', null, { volume: 0.3, rate: 1.4 });
    open('Interphone · Mags', (b) => {
      const list = h('div', { class: 'list' });
      const said = ctx.draft('hints', { text: 'Ding-ding. Mags picks up: "Galley. Talk to me. I can nudge you, give you a clue, or just tell you." Everybody hears it, and the end card counts them.' }, () => { out.textContent = said.v.text; });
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
      drawIt(); b.append(out, list); panelRefresh = drawIt;
    });
  }

  draw(createPuzzle(), true);

  return {
    root,
    background: '#05080e',
    fog: null,
    bounds: [],
    interactables,
    named: { hatch: m.hatchFwd, eicas: m.eicas },
    lobbyView: { position: [1.45, 1.7, 17], lookAt: [-0.3, 1.05, -6] },
    intro: INTRO,
    help: 'WASD move · Shift sprint · Space jump · C crouch · E use · Q put down · B Theo\'s guide · H call Mags (hints) · Enter chat · Esc menu',
    apply,
    prompt,
    interact,
    release,
    event(msg) { react(msg.action, msg.payload ?? {}, msg.result, false, whoName(msg.id)); },
    update,
    key(e) {
      if (e.code === 'KeyH') { if (P()) openHints(); return true; }
      if (e.code === 'KeyB') { if (P()) openGuide(); return true; }
      if (e.code === 'KeyQ') { const p = P(); if (!p || !carrying(p)) return false; dropIt(); return true; }
      return false;
    },
    hud(s, now) {
      const p = s.puzzle;
      now ??= hostNow();
      let status;
      if (p.won) status = 'LANDED · KESTREL ISLAND';
      else if (!s.startedAt) status = `WAITING FOR VOLUNTEERS · ${s.players?.length ?? 0} OF 4`;
      else status = `AURORA 88 · FUEL ${fmtFuel(fuelLeft(s, now))}${leakFixed(p) ? '' : ' · LEAKING'} · ${ROOM_NAMES[myRoom()]?.toUpperCase() ?? ''}`;
      const held = carrying(p);
      const carry = held ? `Carrying: ${word(held)} · <kbd>Q</kbd> put down · ` : '';
      const seat = mySeat ? `Braced in ${mySeat === 'capt' ? 'the captain\'s seat' : mySeat === 'fo' ? 'the F/O\'s seat' : mySeat} · ` : '';
      return { status, holding: `${seat}${carry}<kbd>B</kbd> Theo's guide · <kbd>H</kbd> Mags` };
    },
    heldBy: (s, id) => m.items[heldBy(s.puzzle, id)],
    playerTag: (pl) => {
      const p = state?.puzzle;
      if (!p) return '';
      const held = heldBy(p, pl.id);
      const seat = p.seats[pl.id];
      return `${held ? ` · ${word(held)}` : ''}${seat ? ` · seat ${seat === 'capt' ? 'CAPT' : seat === 'fo' ? 'F/O' : seat}` : ''}`;
    },
    ending(s) {
      const p = s.puzzle;
      const secs = Math.round((s.escapedAt - s.startedAt) / 1000);
      const n = p.hintCount;
      return {
        title: 'Welcome to Kestrel Island',
        lines: [
          p.wonFuel >= 0 ? `Aurora 88 is down, with ${p.wonFuel} minute${p.wonFuel === 1 ? '' : 's'} of fuel to spare.` : 'Aurora 88 is down, on the very last of its reserve fuel.',
          { text: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, stat: true },
          p.breakerTrips ? `The breaker bank tripped ${p.breakerTrips} time${p.breakerTrips === 1 ? '' : 's'}.` : 'Not one breaker tripped.',
          p.appTries ? `APP said no ${p.appTries} time${p.appTries === 1 ? '' : 's'} before it said yes.` : 'APP armed the first time.',
          n ? `${n} call${n === 1 ? '' : 's'} to Mags on the interphone` : 'No calls to Mags. "Who ARE you people?"',
          names() ? `The volunteers: ${names()}` : '',
          'By breakfast, Captain Okafor and First Officer Rao are sitting up in Kestrel\'s little hospital, eating toast, very confused and very grateful. Winnie gets her chart case back. Theo gets his book signed again, by both of them. Pickle gets a sausage.',
        ].filter(Boolean),
        delay: 21000,
      };
    },
    dispose() {
      stopLoops();
      m.decks.dispose();
      root.traverse((o) => { o.geometry?.dispose(); });
    },
  };
}
