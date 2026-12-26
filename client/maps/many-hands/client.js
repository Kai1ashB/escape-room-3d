// Many Hands, the players' side: draws the Hall of Many Hands from the room state, turns aiming
// and E into actions for the host (rules.js) and opens the close-ups: the hand-number dials on the
// gate and the Gift Box, the market frieze and the lintel, the east wall's key, the council table,
// the basin marks, the monkeys' nooks, Win's 1912 diary (N) and her walkie-talkie (H).
// The design is design/maps/11-many-hands.md.
import * as THREE from 'three';
import { audio } from '../../audio.js';
import { dropSpot, settled } from '../../drop.js';
import { solidBoxes } from '../../movement-browser.js';
import { buildWorld } from './world.js';
import { registerSounds } from './sounds.js';
import {
  drawHand, drawNumber, drawMarket, drawLintel, drawKey, drawTableTop, drawMark, drawWinPicture, drawStone, TRADE_PICTURES, INK,
} from './textures.js';
import {
  ITEMS, MONKEYS, GIFTS, MARKET, GATE, BOX, JARS, BASIN_NAMES, GATE_WAYS, gateLabel, TRADES, TRADE_NAMES, HAND_SEATS, RULES,
  TABLE, seatAt, terraceY, STEPS, PLACES, WIN, DIARY, HINTS, BASKET_NOTE, WIN_LINES, START_CLOCK, RAIN_MINUTES, clockText,
  NODES, fillResult, GATES, WATER_WAIT, FINISH, inBox, SULK_SECONDS, PARROT_WALL, RIVER,
} from './data.js';
import { availableHints, createPuzzle, heldBy, monkeyHas, seatOf, giftsIn, elapsedMinutes, weather, info } from './rules.js';
import { INTRO } from './intro.js';

const REASONS = {
  incomplete: 'Set every hand first.',
  'wrong-count': 'The stones grind, then settle back. Not the right counts.',
  'hands-full': 'Your hands are full. Put something down first (Q).',
  'cant-take': 'You can\'t get at that.',
  'empty-handed': 'You aren\'t carrying anything.',
  'their-hands-full': 'Their hands are full.',
  'too-far': 'Too far away. Get closer.',
  'no-one': 'Nobody close enough to hand it to.',
  sulking: 'It\'s still sulking, with its back to you.',
  'no-whistle': 'You\'d need something to make a noise with.',
  'no-parrots': 'Not here: the parrots live on the grove\'s far wall.',
  closed: 'The terraces are through the Hall. The gate is still shut.',
  awake: 'The water runs evenly now. Best leave the gates alone.',
  draining: 'The basins are still draining.',
  'no-socket': 'That seat has no socket.',
  'no-hand': 'An empty socket shaped like a hand.',
  'wrong-socket': 'It doesn\'t fit. Every stone hand has its own seat.',
  taken: 'Someone\'s already sitting there.',
  done: 'The council is over.',
  sunk: 'The middle of the table is shut.',
  'wrong-code': 'The box\'s dials click round and stop. It stays shut.',
  shut: 'The Gift Box is shut.',
  'not-a-gift': 'That isn\'t one of the gifts. Win packed three: the jam, the whistle and the little clay hand.',
  'not-yet': 'Win: "Not yet! Have you filled the Gift Box?"',
  finished: 'You\'re home!',
  'no-hint': 'Win has nothing more to say about that.',
};

export function createMap(ctx) {
  registerSounds(audio);
  const { root, interactables, m } = buildWorld();

  // ---------- State ----------
  let state = null;
  let lastPuzzle = null;
  let panelRefresh = null;
  let standing = false;
  let waterShow = null; // { start, result, open } the last time the spring ran
  let rainOn = false;
  let shakeT = 0, parrotT = 0;
  let gateSliding = false, gateT = 0;
  const loops = [];
  const P = () => state?.puzzle;
  const me = () => ctx.selfId();
  const hostNow = () => ctx.hostNow?.() ?? Date.now();
  const play = (name, where, opts = {}) => audio.play(name, { position: where ? (Array.isArray(where) ? where : where.getWorldPosition(new THREE.Vector3()).toArray()) : undefined, ...opts });
  const whoName = (id) => state?.players?.find((pl) => pl.id === id)?.name;
  const names = () => (state?.players ?? []).map((pl) => pl.name).join(', ');
  const myPos = () => [ctx.camera.position.x, ctx.camera.position.z];
  const carrying = (p = P()) => (p ? heldBy(p, me()) : null);
  const short = (id) => ITEMS[id]?.short ?? id;
  const lower = (id) => ITEMS[id]?.name ?? id;
  const mkName = (id) => MONKEYS[id].name;
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const nearChildSeat = () => { const [x, z] = seatAt(TRADES.indexOf('child')); const [px, pz] = myPos(); return Math.hypot(px - x, pz - z) < 0.75; };

  draw(createPuzzle(), true);

  // ---------- Drawing the state ----------
  function apply(next) {
    state = next;
    const p = next.puzzle, q = lastPuzzle;
    lastPuzzle = JSON.parse(JSON.stringify(p));
    draw(p, !q, q);
    if (q) stateChanges(q, p);
    syncLoops();
    panelRefresh?.();
  }
  // How high the ground is under a spot (the tower's steps, the terraces)
  function floorY(x, z) {
    const s = STEPS.find((b) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1);
    if (s) return s.top;
    if (x > -10 && x < 10 && z < -8) return terraceY(z) + (z < -13.4 && z > -14 ? 0.3 : 0);
    return 0;
  }
  // Where a dropped thing rests: on the highest solid top under the spot that's below the eye of
  // whoever put it down (a table, a step, a stepping stone), else the ground; never under the river
  function restY(x, z, eye) {
    let y = floorY(x, z);
    if (Number.isFinite(eye)) for (const c of solidBoxes()) if (x > c.min[0] && x < c.max[0] && z > c.min[2] && z < c.max[2] && c.max[1] <= eye - 0.5 && c.max[1] > y) y = c.max[1];
    if (z > RIVER.z0 - 0.3 && z < RIVER.z1 + 0.3) y = Math.max(y, 0.06);
    return y;
  }
  function placeItems(p) {
    for (const [id, g] of Object.entries(m.items)) {
      const at = p.items[id];
      g.visible = true;
      g.rotation.set(0, 0, 0);
      if (at == null || at.startsWith('p:')) { g.visible = false; continue; }
      if (at === 'basket') { const o = { jam: [-0.12, 0.12, -0.05], whistle: [0.1, 0.14, 0.08], clayhand: [0.12, 0.18, -0.1], scarf: [-0.05, 0.24, 0.1] }[id] ?? [0, 0.2, 0]; g.position.set(WIN.basket[0] + o[0], o[1], WIN.basket[1] + o[2]); }
      else if (at === 'well') g.position.set(PLACES.well[0], 0.04, PLACES.well[2]);
      else if (at === 'bucket') g.position.set(PLACES.well[0], 1.0, PLACES.well[2]);
      else if (at === 'tree') g.position.set(PLACES.tree[0] + 0.9, 0.02, PLACES.tree[2] + 0.6);
      else if (at === 'parrots') g.position.set(PLACES.parrots[0], 0.02, PLACES.parrots[2]);
      else if (at === 'box') { g.position.set(TABLE.x + (GIFTS.indexOf(id) - 1) * 0.16, 1.0, TABLE.z); g.visible = Boolean(p.box); g.scale.setScalar(0.7); continue; }
      else if (at === 'ground') { const [x, z, eye, y] = p.ground[id] ?? [0, 16]; const [, top] = settled([x, y ?? restY(x, z, eye), z]); g.position.set(x, top + 0.01, z); }
      else if (at.startsWith('m:')) {
        const mk = MONKEYS[at.slice(2)], mg = m.monkeys[at.slice(2)];
        const fwd = new THREE.Vector3(Math.sin(mg.rotation.y), 0, Math.cos(mg.rotation.y));
        g.position.set(mk.at[0] + fwd.x * 0.22, mk.at[1] + 0.18, mk.at[2] + fwd.z * 0.22);
        g.rotation.y = mg.rotation.y;
      } else if (at.startsWith('seat:')) {
        const [x, z] = seatAt(TRADES.indexOf(at.slice(5)));
        g.position.set(x, 0.92, z);
        g.rotation.y = Math.atan2(TABLE.x - x, TABLE.z - z);
      }
      g.scale.setScalar(1);
    }
  }
  function draw(p, snap, q) {
    placeItems(p);
    if (snap) {
      for (const d of m.gateDoors) d.position.x = d.userData.x0 + (p.gate ? d.userData.side * 1.55 : 0);
      m.giftBox.position.y = p.council ? 0.78 : 0.3;
      m.lid.position.x = p.council ? 0.9 : 0;
      m.boxLid.rotation.x = p.box ? -1.9 : 0;
      m.well.bucket.position.y = p.bucket ? 1.0 : 0.15;
    }
    m.inlayMat.emissiveIntensity = p.awake ? 1.6 : 0;
    m.inlayMat.color.set(p.awake ? '#3fd0c4' : '#8c7250');
    for (const g of GATES) {
      const s = m.sluices[g];
      s.board.position.y = p.gates[g] ? 0.55 : 0.2;
    }
    if (p.awake) for (const g of Object.keys(m.channels)) m.channels[g].water.visible = g === 'a' || p.gates[g];
    if (p.awake) { for (const b of Object.values(m.basins)) { b.water.scale.y = 0.5; b.water.position.y = 0.3; } for (const pool of Object.values(m.pools)) pool.visible = true; }
    m.springFall.visible = Boolean(p.awake || waterShow);
    if (!q || q.gate !== p.gate) ctx.emit?.('colliders-changed');
  }

  function stateChanges(q, p) {
    if (!q.gate && p.gate) { play('mh-grind', m.gateDoors[0]); setTimeout(() => play('mh-chime', m.gateDoors[0], { volume: 0.6 }), 1400); }
    for (const [id, at] of Object.entries(p.items)) {
      const was = q.items[id];
      if (was === at) continue;
      if (String(at).startsWith('m:') && String(was).startsWith('p:')) play('mh-happy', m.monkeys[at.slice(2)]);
      if (id === 'mango' && was === null) { play('mh-thud', m.items.mango); }
      if (id === 'feather' && was === null) play('mh-parrots', m.parrots, { volume: 0.9 });
      if (String(at).startsWith('seat:')) play('mh-clack', m.items[id], { rate: 0.7 });
    }
    for (const [mk, until] of Object.entries(p.sulks)) if (until !== q.sulks[mk]) play('mh-sulk', m.monkeys[mk]);
    if (p.shakes !== q.shakes || (q.items.mango === null && p.items.mango !== null)) { shakeT = 0.8; play('mh-rustle', m.treeTop); }
    if (!q.bucket && p.bucket) play('mh-creak', m.well.roller);
    for (const g of GATES) if (p.gates[g] !== q.gates[g]) play('mh-clack', m.sluices[g].board);
    // the spring ran: show the water going where the gates send it
    if (p.water && JSON.stringify(p.water) !== JSON.stringify(q.water)) {
      const open = GATES.filter((g) => p.gates[g]);
      waterShow = { start: performance.now() / 1000, result: fillResult(open), open };
      play('mh-splash', m.spring, { volume: 0.6 });
      if (p.awake) setTimeout(() => { play('mh-chime', null, { volume: 0.8 }); }, 2500);
    }
    if (!q.awake && p.awake) ctx.toast('The water reaches all four marks at once. A low hum, and every turquoise line in the Hall lights up: the Hall is awake.', 7000);
    if (p.councilWrong > q.councilWrong) { play('mh-dud', m.table); ctx.toast('The table shudders... and stops. Some of the carvings on the rim stay dark.', 6000); }
    if (!q.council && p.council) {
      play('mh-grind', m.table, { volume: 1 });
      setTimeout(() => play('mh-chime', m.table), 2000);
      ctx.toast('The table turns a full circle with a deep grind. The middle slides aside, and a carved stone box rises out of it: the Gift Box!', 7000);
    }
    if (!q.box && p.box) { play('mh-grind', m.giftBox, { rate: 1.6, volume: 0.6 }); }
    if (!q.gifted && p.gifted) { play('mh-chime', m.giftBox); ctx.toast(`All three gifts are in. Now everybody back across the ford for Win's photo! (${WIN_LINES.gifted.replace('Win: ', '')})`, 8000); }
    if (!q.won && p.won) { play('mh-shutter', null, { volume: 0.9 }); setTimeout(() => play('mh-chime', null), 500); }
    // the auto stand-up: someone sat me down, keep me on my seat
    const was = seatOf(q, me()), now = seatOf(p, me());
    if (!was && now) { const [x, z] = seatAt(TRADES.indexOf(now)); ctx.teleport([x, 0.31, z]); }
    if (was && !now && p.council) ctx.toast('Everyone gets up as the table starts to turn.', 4000);
  }

  function syncLoops() {
    if (loops.length) return;
    loops.push(audio.emitter('mh-jungle', { volume: 0.45 }));
    loops.push(audio.emitter('mh-river', { position: [0, 0.1, 27.5], volume: 0.7, refDistance: 3, maxDistance: 22 }));
    loops.push(audio.emitter('mh-stream', { position: [0, 1.4, -22], volume: 0.5, refDistance: 2, maxDistance: 14 }));
  }
  function stopLoops() { for (const l of loops) l?.stop(); loops.length = 0; }

  // ---------- Every frame ----------
  const damp = (cur, target, rate, dt) => cur + (target - cur) * Math.min(1, dt * rate);
  let t = 0;
  function update(dt, s) {
    t += dt;
    const p = s?.puzzle;
    m.river.material.map.offset.x = (t * 0.03) % 1;
    m.river.material.map.offset.y = (t * 0.02) % 1;
    m.dust.rotation.y = t * 0.03; m.dust.position.y = Math.sin(t * 0.4) * 0.05;
    if (!p) return;
    let gateGap = 0;
    for (const d of m.gateDoors) {
      const want = d.userData.x0 + (p.gate ? d.userData.side * 1.55 : 0);
      d.position.x = damp(d.position.x, want, 1.2, dt);
      gateGap = Math.max(gateGap, Math.abs(want - d.position.x));
    }
    // the doors are solid: while they slide, the way through follows them (a few times a second,
    // and once more when they've stopped), not just the moment the gate was set
    if (gateGap > 0.003 || gateSliding) {
      gateSliding = gateGap > 0.003;
      if ((gateT += dt) > 0.25 || !gateSliding) { gateT = 0; ctx.emit?.('colliders-changed'); }
    }
    m.giftBox.position.y = damp(m.giftBox.position.y, p.council ? 0.78 : 0.3, 1, dt);
    m.lid.position.x = damp(m.lid.position.x, p.council ? 0.9 : 0, 1.5, dt);
    m.tableTop.rotation.y = damp(m.tableTop.rotation.y, p.council ? Math.PI * 2 : 0, 0.8, dt);
    m.boxLid.rotation.x = damp(m.boxLid.rotation.x, p.box ? -1.9 : 0, 3, dt);
    m.well.bucket.position.y = damp(m.well.bucket.position.y, p.bucket ? 1.0 : 0.15, 2, dt);
    m.well.roller.rotation.x += p.bucket && m.well.bucket.position.y < 0.95 ? dt * 6 : 0;
    m.well.rope.scale.y = Math.max(0.05, 1.45 - m.well.bucket.position.y);
    m.well.rope.position.y = 1.6 - m.well.rope.scale.y / 2;
    if (p.items.bead === 'bucket') m.items.bead.position.y = m.well.bucket.position.y + 0.05;
    m.leverArm.rotation.x = damp(m.leverArm.rotation.x, p.awake || (waterShow && t < 999) ? 0.5 : -0.5, 3, dt);
    // the monkeys: a little bob, and their backs turned while they sulk
    const now = hostNow();
    for (const [id, g] of Object.entries(m.monkeys)) {
      const sulking = now < (p.sulks[id] ?? 0);
      g.rotation.y = damp(g.rotation.y, g.userData.yaw0 + (sulking ? Math.PI : 0), 4, dt);
      g.userData.body.position.y = Math.abs(Math.sin(t * (id === 'sleepy' ? 0.8 : 2.2) + id.length)) * (id === 'sleepy' ? 0.01 : 0.04);
      const it = monkeyHas(p, id);
      if (it) { const mk = MONKEYS[id], fwd = new THREE.Vector3(Math.sin(g.rotation.y), 0, Math.cos(g.rotation.y)); m.items[it].position.set(mk.at[0] + fwd.x * 0.22, mk.at[1] + 0.18 + g.userData.body.position.y, mk.at[2] + fwd.z * 0.22); m.items[it].rotation.y = g.rotation.y; }
    }
    m.winModel?.update(dt); // Win breathes and blinks in her chair
    // the mango tree shakes, the parrots flap
    if (shakeT > 0) { shakeT -= dt; m.treeTop.rotation.z = Math.sin(t * 40) * 0.03 * shakeT; }
    if (parrotT > 0) { parrotT -= dt; m.parrots.position.x = Math.sin(t * 50) * 0.02 * parrotT; }
    // the water show after the spring is opened
    if (waterShow && !p.awake) tickWater(p);
    // the three o'clock rain
    const mins = s.startedAt ? elapsedMinutes(s, now) : 0;
    const raining = Boolean(s.startedAt) && mins >= RAIN_MINUTES && !p.won;
    if (raining !== rainOn) {
      rainOn = raining;
      m.rain.visible = raining;
      m.lights.sun.intensity = raining ? 0.9 : 3.4;
      m.lights.hemi.intensity = raining ? 0.7 : 0.9;
      m.shaft.visible = !raining;
      if (raining) { loops.push(audio.emitter('mh-rain', { volume: 0.55 })); ctx.toast('A rumble of thunder, and down it comes: the three o\'clock rain. Win will be waiting with towels.', 6000); }
    }
    if (rainOn) { m.rain.position.y = -((t * 14) % 9); m.rain.position.x = ctx.camera.position.x - 4; m.rain.position.z = ctx.camera.position.z - 4; }
    // walking away from your seat stands you up
    const mine = seatOf(p, me());
    if (mine && !standing) {
      const [x, z] = seatAt(TRADES.indexOf(mine)), [px, pz] = myPos();
      if (Math.hypot(px - x, pz - z) > 0.8) { standing = true; act('stand').finally(() => { standing = false; }); }
    }
  }
  function tickWater(p) {
    const el = performance.now() / 1000 - waterShow.start;
    const { result } = waterShow;
    if (el > WATER_WAIT) {
      waterShow = null;
      for (const c of Object.values(m.channels)) c.water.visible = false;
      for (const b of Object.values(m.basins)) { b.water.scale.y = 0.001; b.water.position.y = 0.046; }
      for (const pool of Object.values(m.pools)) pool.visible = false;
      m.springFall.visible = false;
      return;
    }
    m.springFall.visible = el < WATER_WAIT - 3;
    const f = result.f ?? {};
    for (const [g, c] of Object.entries(m.channels)) {
      const flowing = g === 'a' || (p.gates[g] && waterShow.open.includes(g));
      c.water.visible = flowing && el > 0.3 && el < WATER_WAIT - 3;
    }
    for (const pool of Object.values(m.pools)) pool.visible = el > 0.5 && el < WATER_WAIT - 3;
    // basins fill in step, the first one to its mark overflows; then they drain
    const total = Object.values(JARS).reduce((a, b) => a + b, 0);
    const times = Object.fromEntries(Object.keys(JARS).map((b) => [b, f[b] ? JARS[b] / (f[b] * total) : Infinity]));
    const first = Math.min(...Object.values(times));
    for (const [b, bs] of Object.entries(m.basins)) {
      const fill = result.brim ? 0 : Math.min(1, first / times[b]);
      const grow = Math.min(1, Math.max(0, (el - 1.2) / 4));
      const drain = el > WATER_WAIT - 4 ? Math.max(0, (WATER_WAIT - el) / 4) : 1;
      const level = Math.max(0.001, 0.5 * fill * grow * drain);
      bs.water.scale.y = level; bs.water.position.y = 0.046 + level / 2;
    }
  }

  // ---------- What the crosshair says ----------
  function prompt(obj) {
    const p = P();
    if (!p) return '';
    const u = obj.userData;
    const held = carrying(p);
    switch (u.id) {
      case 'item': {
        const at = p.items[u.item];
        if (String(at).startsWith('m:')) return monkeyPrompt(at.slice(2), held);
        if (String(at).startsWith('seat:')) return `${cap(lower(u.item))}, home in its seat`;
        if (at === 'box') return 'Inside the Gift Box';
        if (at === 'well') return 'Something glints at the bottom of the dry well, far out of reach';
        return held ? `${short(u.item)} · your hands are full` : `E · Pick up ${lower(u.item)}`;
      }
      case 'basket': return 'E · Win\'s basket';
      case 'win': return 'E · Talk to Win';
      case 'camera': return p.gifted ? 'E · Take the photo (everyone across the ford!)' : 'Win\'s camera, on its tripod';
      case 'jeep': return 'E · The jeep';
      case 'market': return 'E · The market frieze';
      case 'lintel': return 'E · The baskets over the gate';
      case 'key': return 'E · The east wall\'s carvings';
      case 'gate': return p.gate ? 'The gate stands open' : 'E · The gate\'s dials: three pairs of stone hands';
      case 'monkey': return monkeyPrompt(u.monkey, held);
      case 'nook': { const n = cap(mkName(u.monkey)); return `E · ${n}${n.endsWith('s') ? "'" : "'s"} nook`; }
      case 'tree': return p.items.mango === null ? 'E · Shake the mango tree' : 'The mango tree';
      case 'parrots': return held === 'whistle' ? 'E · Blow the clay whistle' : 'The parrot wall: a racket of parrots';
      case 'windlass': return p.bucket ? 'The dry well · the bucket is up' : 'E · Wind up the well bucket';
      case 'sluice': return `E · Sluice gate: ${gateLabel(u.gate)} · ${p.gates[u.gate] ? 'OPEN' : 'SHUT'}`;
      case 'spring': {
        if (p.awake) return 'The spring runs, the Hall is awake';
        if (p.water && hostNow() < p.water.until) return `The basins are draining · ${Math.ceil((p.water.until - hostNow()) / 1000)}s`;
        return 'E · Pull the spring\'s lever';
      }
      case 'basin': return `E · The ${BASIN_NAMES[u.basin]} · its mark`;
      case 'socket': {
        const placed = p.items[`hand-${u.trade}`] === `seat:${u.trade}`;
        if (placed) return `A seat carved with ${TRADE_PICTURES[u.trade]} · its stone hand is home`;
        if (held?.startsWith('hand-')) return `E · Set ${lower(held)} in the seat carved with ${TRADE_PICTURES[u.trade]}`;
        return `A seat carved with ${TRADE_PICTURES[u.trade]} · an empty socket shaped like a hand`;
      }
      case 'seat': {
        const who = p.seats[u.trade];
        if (who === me()) return `You're sitting in the seat carved with ${TRADE_PICTURES[u.trade]} · walk away to stand`;
        if (who) return `${whoName(who) ?? 'Someone'} is sitting in the seat carved with ${TRADE_PICTURES[u.trade]}`;
        if (p.council) return `A seat carved with ${TRADE_PICTURES[u.trade]}`;
        return `E · Sit in the seat carved with ${TRADE_PICTURES[u.trade]}`;
      }
      case 'table': return nearChildSeat() ? 'E · Look under the table\'s edge' : 'E · The council table';
      case 'box': {
        if (!p.council) return '';
        if (!p.box) return 'E · The Gift Box · four pairs of hand dials';
        if (held && GIFTS.includes(held)) return `E · Put ${lower(held)} in the Gift Box`;
        return 'E · Look in the Gift Box';
      }
    }
    return '';
  }
  function monkeyPrompt(id, held) {
    const p = P(), mk = MONKEYS[id];
    if (hostNow() < (p.sulks[id] ?? 0)) return `${cap(mk.name)} is sulking with its back to you`;
    if (held) return `E · Offer ${lower(held)} to ${mk.name}`;
    const it = monkeyHas(p, id);
    return `${cap(mk.name)}, ${mk.look}${it ? ` · holding ${lower(it)}` : ''}`;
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
      if (res.reason === 'uneven') {
        const r = res;
        if (r.brim) return ctx.toast('The water hits a fork with every way out shut and brims over onto the steps. Every basin stays empty.', 8000);
        const over = r.overflow.map((b) => `the ${BASIN_NAMES[b]}`).join(' and ');
        const shortB = r.short.map((b) => `the ${BASIN_NAMES[b]}`).join(', ');
        return ctx.toast(`The water runs down... ${cap(over)} reach${r.overflow.length === 1 ? 'es' : ''} the mark first and spill${r.overflow.length === 1 ? 's' : ''} over. ${shortB ? `${cap(shortB)} fell short.` : ''}${r.drain ? ' Some of it ran away down the drain.' : ''} The basins drain away again.`, 10000);
      }
      if (res.reason === 'shudder') return;
      if (!mine) return;
      if (res.reason === 'not-wanted') {
        const mk = MONKEYS[payload.monkey];
        return ctx.toast(`${cap(mk.name)} sniffs ${lower(res.item)}, pushes it back at you and turns its back in a huff. It'll sulk for ${SULK_SECONDS} seconds.`, 6000);
      }
      if (res.reason === 'sulking') return ctx.toast(`${cap(MONKEYS[payload.monkey].name)} is still sulking. Give it ${Math.ceil(res.left / 1000)} seconds.`);
      if (res.reason === 'draining') return ctx.toast(`The basins are still draining. Give it ${Math.ceil(res.left / 1000)} seconds.`);
      if (res.reason === 'missing') return ctx.toast(WIN_LINES.missing(res.out), 6000);
      if (res.reason === 'wrong-count') { play('mh-dud', m.dials); return ctx.toast(`The stones grind, then settle back. ${res.right ? `${res.right === 1 ? 'One count looked' : `${res.right} counts looked`} right.` : 'None of the counts looked right.'}`, 6000); }
      if (res.reason === 'wrong-code') play('mh-dud', m.giftBox);
      return ctx.toast(REASONS[res.reason] ?? 'That didn\'t work.', 5000);
    }
    switch (action) {
      case 'gate': if (res.fresh) ctx.toast(mine ? 'The stone hands click into place. With a long grind, the gate slides open: the Hall of Many Hands!' : `${someone} set the gate's dials. It slides open!`, 6000); break;
      case 'take': if (mine) ctx.toast(`You pick up ${lower(res.item)}.`, 2500); break;
      case 'drop': if (mine) ctx.toast(`You put down ${lower(res.item)}.`, 2500); break;
      case 'give': if (mine) ctx.toast(`You hand ${lower(res.item)} to ${whoName(res.to) ?? 'them'}.`, 3000); else if (res.to === me()) ctx.toast(`${someone} hands you ${lower(res.item)}.`, 3000); break;
      case 'offer': {
        const mk = MONKEYS[payload.monkey];
        if (mine) ctx.toast(`${cap(mk.name)} snatches ${lower(res.gave)}, chatters happily${res.got ? ` and drops ${lower(res.got)} into your hands` : ''}.`, 6000);
        else if (res.got?.startsWith('hand-')) ctx.toast(`${someone} traded with ${mk.name}: ${lower(res.got)}!`, 4000);
        break;
      }
      case 'whistle':
        play('mh-whistle', null, { volume: 0.8 });
        parrotT = 2;
        setTimeout(() => play('mh-parrots', m.parrots), 300);
        if (mine) ctx.toast(res.feather ? 'You blow the little clay whistle. Every parrot on the wall shouts at once, and a long green feather comes spinning down.' : 'The parrots shout back at you. No more feathers fall.', 6000);
        break;
      case 'shake': if (mine) ctx.toast(res.mango ? 'One more shake, and THUMP: a ripe mango drops into the grass.' : res.ripe === false ? 'The leaves rustle. No more ripe mangoes for now.' : 'The branches sway. The mangoes wobble... Shake again!', 3500); break;
      case 'bucket': if (mine && res.fresh) ctx.toast('The windlass creaks round. Up comes the bucket, and in it, glinting: a turquoise bead!', 6000); break;
      case 'spring': break;
      case 'place-hand': if (mine) ctx.toast(`The stone hand slides into its socket with a satisfying clunk.${res.shudder ? '' : ''}`, 3000); break;
      case 'sit': if (mine && !res.council) ctx.toast('You sit down. Walk away to stand up.', 2500); break;
      case 'box': if (res.fresh) ctx.toast(mine ? 'The hand dials click, and the lid of the Gift Box swings up. Inside: a child\'s drawing, a pressed orchid and a letter in big round writing.' : `${someone} opened the Gift Box!`, 7000); break;
      case 'put-gift': if (mine) ctx.toast(`You lay ${lower(res.item)} in the Gift Box.${res.gifted ? '' : ` (${3 - giftsIn(P()).length} to go)`}`, 3500); break;
      case 'hint': {
        const h = HINTS.find((x) => x.id === res.puzzle);
        if (!mine && h) ctx.toast(`Win, over the walkie-talkie · ${h.name}: ${h.hints[res.level - 1]}`, 9000);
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
        const at = p.items[u.item];
        if (String(at).startsWith('m:')) return monkeyUse(at.slice(2), held);
        if (at === 'well') return ctx.toast('Right at the bottom of the dry well, something turquoise glints. Much too deep to reach. The bucket might do it.');
        if (String(at).startsWith('seat:') || at === 'box') return;
        return act('take', { item: u.item });
      }
      case 'basket': play('mh-rustle', m.basket, { volume: 0.3 }); return ctx.toast(BASKET_NOTE, 7000);
      case 'win': return openWin();
      case 'camera': return act('photo');
      case 'jeep': return ctx.toast('Win\'s old jeep, mud to the doors. A sticker on the back: "I brake for monkeys".');
      case 'market': return picture('The market frieze', 1400, 416, (g, w, h) => drawMarket(g, w, h, MARKET), 'A carved market: baskets of fruit, and beside each basket its count, carved in hands.');
      case 'lintel': return picture('Over the gate', 1200, 246, (g, w, h) => drawLintel(g, w, h, GATE), 'Three carved baskets of fruit over the gate. No counts beside these ones.');
      case 'key': return picture('The east wall', 1400, 512, drawKey, 'Four little scenes, each under one of the pictures from the council table\'s rim. The vines have only just come off them.');
      case 'gate': if (p.gate) return; return openDials('The gate\'s dials', GATE.length, 'Three pairs of stone hands under the lintel. Each pair is a top hand and a bottom hand: raise or lower their fingers.', (dials) => act('gate', { dials }));
      case 'monkey': return monkeyUse(u.monkey, held);
      case 'nook': return ctx.toast(MONKEYS[u.monkey].nook, 7000);
      case 'tree': if (p.items.mango !== null) return ctx.toast('A big old mango tree. There\'s a mango lying under it already.'); return act('shake');
      case 'parrots': if (held === 'whistle') return act('whistle'); return ctx.toast('Dozens of parrots on the wall\'s old ledges, red and blue and yellow, all talking at once. A few feathers in the grass, but all trodden to bits.', 5000);
      case 'windlass': if (p.bucket) return ctx.toast('The bucket hangs at the top of the well.'); return act('bucket');
      case 'sluice': return act('flip', { gate: u.gate });
      case 'spring': if (p.awake) return; return act('spring');
      case 'basin': return picture(`The ${BASIN_NAMES[u.basin]}`, 256, 142, (g, w, h) => drawMark(g, w, h, JARS[u.basin]), `A stone basin with a carved ${({ W: 'turtle', X: 'frog', Y: 'heron', Z: 'fish' })[u.basin]} on its rim, and a mark: a number in hands, and a little jar.`);
      case 'socket': {
        if (p.items[`hand-${u.trade}`] === `seat:${u.trade}`) return;
        if (held?.startsWith('hand-')) return act('place-hand', { seat: u.trade });
        return ctx.toast(`A pedestal for the ${TRADE_NAMES[u.trade]}... a seat carved with ${TRADE_PICTURES[u.trade]}. In the top, an empty socket shaped like a hand.`, 5000);
      }
      case 'seat': {
        const who = p.seats[u.trade];
        if (who || p.council) return;
        return act('sit', { seat: u.trade });
      }
      case 'table': return nearChildSeat() ? openScratches() : openTable();
      case 'box': {
        if (!p.council) return;
        if (!p.box) return openDials('The Gift Box', BOX.length, 'Four pairs of little hand dials on the box\'s front, and carved over them: a child with her hands up.', (dials) => act('box', { dials }));
        if (held && GIFTS.includes(held)) return act('put-gift');
        return openBox();
      }
    }
  }
  function monkeyUse(id, held) {
    if (held) return act('offer', { monkey: id });
    play('mh-chatter', m.monkeys[id], { volume: 0.7 });
    const it = monkeyHas(P(), id);
    return ctx.toast(`${cap(MONKEYS[id].name)}: ${MONKEYS[id].look}.${it ? ` It's clutching ${lower(it)} and won't let go. Maybe a swap?` : ''}`, 5000);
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
  const canvas = (w, hh, drawFn, style = '') => {
    const c = h('canvas', { width: w, height: hh, style: `width:auto;max-width:100%;max-height:56vh;margin:0 auto;display:block;box-shadow:0 3px 10px rgba(0,0,0,0.3);border-radius:6px;${style}` });
    const g = c.getContext('2d');
    c.redraw = (...args) => drawFn(g, w, hh, ...args);
    c.redraw();
    document.fonts?.ready.then(() => c.redraw());
    return c;
  };
  const btn = (label, onClick, cls = '') => h('button', { type: 'button', class: cls, textContent: label, on: { click: onClick } });
  function picture(title, w, hh, drawFn, note) {
    play('mh-rustle', null, { volume: 0.15 });
    open(title, (b) => b.append(h('p', { class: 'note', textContent: note }), canvas(w, hh, drawFn)), { wide: w > 600 });
  }
  // Pairs of hand dials (top counts fives, bottom ones), for the gate and the Gift Box
  function openDials(title, count, note, submit) {
    play('mh-clack', null, { volume: 0.3 });
    let drawIt = () => {};
    const stones = ctx.draft(`hands:${title}`, Array(count * 2).fill(0), () => drawIt()); // top, bottom, top, bottom...
    const dials = () => Array.from({ length: count }, (_, i) => stones.v.slice(i * 2, i * 2 + 2));
    const turn = (at, by) => { stones.set({ [at]: (stones.v[at] + by) % 5 }); play('mh-clack', null, { volume: 0.2, rate: 1.5 }); };
    open(title, (b) => {
      const row = h('div', { style: 'display:flex;gap:14px;justify-content:center;flex-wrap:wrap;margin:8px 0' });
      drawIt = () => {
        row.replaceChildren(...dials().map((d, i) => {
          const pic = canvas(120, 230, (g, w, hh) => {
            drawStone(g, w, hh, '#d9bd8e', 120 + i);
            g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, hh - 8);
            g.beginPath(); g.moveTo(14, hh / 2); g.lineTo(w - 14, hh / 2); g.stroke();
            drawHand(g, w / 2, hh * 0.27, 80, d[0]); drawHand(g, w / 2, hh * 0.75, 80, d[1]);
          }, 'max-width:100px;max-height:30vh;width:auto;box-shadow:none'); // (short screens: the pairs shrink to fit)
          const ctl = (k, label) => h('div', { style: 'display:flex;gap:4px;justify-content:center;align-items:center' },
            btn('−', () => turn(i * 2 + k, 4)),
            h('small', { textContent: label }),
            btn('+', () => turn(i * 2 + k, 1)));
          return h('div', { style: 'text-align:center' }, ctl(0, 'top'), pic, ctl(1, 'bottom'));
        }));
      };
      drawIt();
      b.append(h('p', { class: 'note', textContent: note }), row,
        btn('Push the stones home', () => submit(dials()).then((r) => { if (r?.ok) setTimeout(() => ctx.closePanel(), 600); }), 'primary'));
    }, { wide: count >= 3 }); // all the pairs in one row, so the button stays on screen
  }
  function openTable() {
    play('mh-rustle', null, { volume: 0.15 });
    open('The council table', (b) => b.append(
      h('p', { class: 'note', textContent: 'Round the rim, the ten trades, one by each seat. In the middle, four carved lines of pictures. Carved round the edge: EIGHT SIT AT THE COUNCIL. The four stone hands keep their own seats; four of you fill the others, and two stay empty.' }),
      canvas(1024, 1024, (g, w, hh) => drawTableTop(g, w, hh, TRADES, RULES), 'max-height:58vh')), { wide: true });
  }
  function openScratches() {
    play('mh-rustle', null, { volume: 0.2 });
    open('Under the table\'s edge', (b) => b.append(
      h('p', { class: 'note', textContent: 'You duck your head under the rim by the Child\'s seat. Scratched into the stone, in neat capitals:' }),
      h('div', { class: 'paper', textContent: 'MARLOWE, JUNE 1912.\n\nTO OPEN THE BOX:\nWIN\'S AGE, THE SEATS, THE MONKEYS, THE HANDS.\n\n(in hands, Lumari style!)' })));
  }
  function openBox() {
    open('The Gift Box', (b) => {
      const p = P();
      const inside = giftsIn(p).map(lower);
      b.append(
        h('div', { style: 'display:flex;gap:16px;flex-wrap:wrap;justify-content:center' },
          h('div', { style: 'text-align:center;max-width:260px' }, canvas(600, 420, drawWinPicture, 'max-width:240px'), h('p', { class: 'note', textContent: 'Win\'s drawing, 1912' })),
          h('div', { class: 'paper', style: 'max-width:320px', textContent: 'To the next ones.\n\nI am 7. My name is Winifred Marlowe but everyone says Win. We came all the way from Ohio. I have left you my best drawing and an orchid I pressed in Father\'s book.\n\nPlease leave something nice for the next ones. And please give the monkeys my regards. One of them has my hat.\n\nYour friend, Win' })),
        h('p', { textContent: `A pressed orchid, pale pink, flat as paper. ${inside.length ? `And now: ${inside.join(', ')}.` : 'Win\'s three gifts go in here: the jam, the whistle and the little clay hand.'}` }));
    }, { wide: true });
  }
  function openWin() {
    const p = P();
    const line = p.gifted ? WIN_LINES.gifted : state.startedAt ? WIN_LINES.waiting : WIN_LINES.start;
    open('Win Marlowe', (b) => {
      b.append(h('p', { textContent: line }),
        h('p', { class: 'note', textContent: 'Her diary from 1912 is open on her lap. N reads it any time (she gave you all a typed copy). H calls her on the walkie-talkie for help.' }),
        btn('Read the diary', () => openDiary()),
        p.gifted ? btn('Take the photo', () => act('photo').then((r) => { if (r?.ok) ctx.closePanel(); }), 'primary') : '');
    });
  }
  function openDiary() {
    play('mh-rustle', null, { volume: 0.2 });
    let page = 0;
    open('Win\'s diary, 1912', (b) => {
      const body = h('div');
      const drawIt = () => {
        const d = DIARY[page];
        body.replaceChildren(
          h('div', { class: 'paper', style: 'min-height:180px' }, h('b', { textContent: d.title }), '\n\n', d.text, d.note ? h('p', { class: 'note', style: 'margin-top:12px', textContent: `In blue ballpoint, 1972: ${d.note}` }) : ''),
          h('div', { style: 'display:flex;justify-content:space-between;margin-top:8px' },
            btn('‹ Back', () => { page = (page + DIARY.length - 1) % DIARY.length; drawIt(); }),
            h('small', { textContent: `Page ${page + 1} of ${DIARY.length}` }),
            btn('Next ›', () => { page = (page + 1) % DIARY.length; drawIt(); })));
      };
      drawIt();
      b.append(body);
    }, { onKey: (e) => { if (e.code === 'ArrowRight') { page = (page + 1) % DIARY.length; } else if (e.code === 'ArrowLeft') { page = (page + DIARY.length - 1) % DIARY.length; } else return false; panelRefresh?.(); return true; } });
  }
  function openHints() {
    play('mh-clack', null, { volume: 0.3, rate: 2 });
    open('Win, on the walkie-talkie', (b) => {
      const list = h('div', { class: 'list' });
      const said = ctx.draft('hints', { text: '"Win here, over! Stuck? I\'ll tell you what I remember." Pick a puzzle: a nudge, then a clue, then the answer. Everybody hears it, and the end card counts them.' }, () => { out.textContent = said.v.text; });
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
  // Q: hand what you carry to the nearest player in front of you, or put it down
  function dropOrGive() {
    const p = P();
    if (!p || !carrying(p)) return false;
    const cam = ctx.camera, fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
    let best = null, bestD = 2.2;
    for (const pl of state.players ?? []) {
      if (pl.id === me() || heldBy(p, pl.id)) continue;
      const d = new THREE.Vector3(pl.position[0] - cam.position.x, 0, pl.position[2] - cam.position.z);
      const dist = d.length();
      if (dist < bestD && d.normalize().dot(new THREE.Vector3(fwd.x, 0, fwd.z).normalize()) > 0.8) { best = pl; bestD = dist; }
    }
    if (best) act('give', { to: best.id }); else {
      const at = dropSpot({ map: { root, interactables }, camera: cam, avoid: Object.values(m.items) });
      if (at) act('drop', { at }); else ctx.toast('No room to put it down here. Try a step away', 2500);
    }
    return true;
  }

  return {
    root,
    background: '#9fd3f2',
    fog: new THREE.Fog('#e3dcc0', 40, 120),
    bounds: [],
    interactables,
    named: { win: m.win, gate: m.dials, table: m.table, spring: m.spring },
    lobbyView: { position: [-3.6, 2.4, 17.5], lookAt: [0.5, 2.2, 8] },
    intro: INTRO,
    help: 'WASD move · Shift sprint · Space jump · C crouch · E use · Q put down or hand over · N Win\'s diary · H walkie-talkie · Enter chat · Esc menu',
    apply,
    prompt,
    interact,
    release() {},
    event(msg) { react(msg.action, msg.payload ?? {}, msg.result, false, whoName(msg.id)); },
    update,
    key(e) {
      if (e.code === 'KeyN') { if (P()) openDiary(); return true; }
      if (e.code === 'KeyH') { if (P()) openHints(); return true; }
      if (e.code === 'KeyQ') return dropOrGive();
      return false;
    },
    hud(s, now) {
      const p = s.puzzle;
      now ??= hostNow();
      let status;
      if (p.won) status = 'HOME ACROSS THE FORD!';
      else if (!s.startedAt) {
        const need = info.minPlayers - (s.players?.length ?? 0);
        status = `WIN IS WAITING FOR ${need > 0 ? need : 'THE'} MORE EXPLORER${need === 1 ? '' : 'S'}`;
      } else {
        const mins = elapsedMinutes(s, now);
        const clock = clockText(START_CLOCK + mins);
        status = mins < RAIN_MINUTES ? `${clock} · THE RAIN COMES AT 3:00` : `${clock} · IT'S RAINING`;
        if (p.gifted) status += ' · EVERYONE BACK ACROSS THE FORD';
      }
      const held = carrying(p);
      const carry = held ? `Carrying: ${short(held)} · <kbd>Q</kbd> put down · ` : '';
      return { status, holding: `${carry}<kbd>N</kbd> diary · <kbd>H</kbd> walkie-talkie` };
    },
    heldBy: (s, id) => m.items[heldBy(s.puzzle, id)],
    playerTag: (pl) => {
      const p = state?.puzzle;
      if (!p) return '';
      const it = heldBy(p, pl.id);
      return it ? ` · ${short(it)}` : '';
    },
    ending(s) {
      const p = s.puzzle;
      const secs = Math.round((s.escapedAt - s.startedAt) / 1000);
      const w = weather(secs / 60);
      const n = p.hintCount;
      return {
        title: { dry: 'Home before the rain!', damp: 'Home, a little damp', soaked: 'Home, soaked to the skin' }[w],
        lines: [
          'Win lines you all up by the jeep, sets the timer on her camera and hobbles into the picture. Click.',
          { text: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, stat: true },
          `Back across the ford at ${clockText(START_CLOCK + secs / 60)}. ${{ dry: 'Not a drop on you.', damp: 'The rain caught you on the stepping stones.', soaked: 'The rain caught you good and proper. Win had towels.' }[w]}`,
          `${p.trades} trade${p.trades === 1 ? '' : 's'} with the monkeys. ${p.waterWrong ? `${p.waterWrong} overflowing basin${p.waterWrong === 1 ? '' : 's'} before the water came out even.` : 'The water came out even the first time!'}`,
          p.councilWrong ? `The table shuddered ${p.councilWrong} time${p.councilWrong === 1 ? '' : 's'} before it turned.` : 'The council sat right the first time.',
          n ? `${n} tip${n === 1 ? '' : 's'} from Win over the walkie-talkie` : 'No tips from Win: she\'s very impressed.',
          names() ? `The explorers: ${names()}` : '',
          'Win reads her own letter from 1912, twice, and laughs until she cries. "One of them still has my hat, you know."',
        ].filter(Boolean),
        delay: 4500,
      };
    },
    dispose() {
      stopLoops();
      root.traverse((o) => { o.geometry?.dispose(); });
    },
  };
}
void FINISH; void inBox; void NODES; void GATE_WAYS; void HAND_SEATS; void PARROT_WALL; void drawNumber;
