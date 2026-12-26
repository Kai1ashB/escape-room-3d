// Songlight, the players' side: draws Tethys Station and the reef from the room state, turns aiming
// and E into actions for the host (rules.js), fades the creatures' glows in and out, moves Lantern
// after whoever she follows, and opens the close-ups: Ines's board, the sonar, the gauge, the
// intake wheel, the computer's REEF GLOW meter and Ines's notes (H). At the end, Mira swims past.
// The design is design/maps/12-songlight.md.
import * as THREE from 'three';
import { audio } from '../../audio.js';
import { dropSpot, settled } from '../../drop.js';
import { buildWorld, PORTHOLE } from './world.js';
import { registerSounds } from './sounds.js';
import { drawBoard, drawSonar, drawGauge, drawWheel, drawBreaker, drawComputer, sonarSquare } from './textures.js';
import {
  ITEMS, CREATURES, REEF, PUMPS, VALVE, VALVE_RIGHT, pressure, GREEN, MAST, SOCKET, BEDS, HYDRO, FLOOR_Y, INSIDE_Y, DIVE_TO, CLIMB_TO, JELLIES, EARS, range,
  START_CLOCK, MIRA_PASS, miraKm, clockText, catchOf, INES_RADIO, COMPUTER_NOTE, DISKS, HINTS, GUS, roomAt, in2,
} from './data.js';
import { availableHints, createPuzzle, heldBy, lit, reefLit, elapsedMinutes, info } from './rules.js';
import { INTRO, reefAwake } from './intro.js';

const REASONS = {
  'too-far': 'Too far away. Get closer.',
  'too-dark': 'Too dark to see what you\'re doing. You need some light here.',
  'not-primed': 'The wheel won\'t budge. The pump isn\'t primed: someone has to hold PRIME inside.',
  stop: 'The wheel won\'t go any further that way.',
  powered: 'The intake is running nicely now. Best leave the wheel alone.',
  'someone-else': 'Someone else is already holding PRIME.',
  'hands-full': 'Your hands are full. Put something down first (Q).',
  'cant-take': 'You can\'t get at that.',
  'empty-handed': 'You aren\'t carrying anything.',
  inside: 'Nothing to hum to in here.',
  'no-pellets': 'The brittle stars are hungry. The shrimp pellets are in the galley.',
  'not-in-beds': 'Nothing to stir here: the plankton beds are farther south, past the mast.',
  'no-hydrophone': 'The hydrophone\'s socket. The hydrophone itself is buried in the plankton beds.',
  'no-power': 'The computer is dead. No power.',
  'no-signal': 'The recorder says NO SIGNAL: the hydrophone isn\'t plugged in at the mast.',
  finished: 'Mira\'s song is on tape!',
  'no-hint': 'Ines has no more notes about that.',
  'pip-asleep': 'A little moon jelly, curled up tight in the coral, fast asleep. Your humming doesn\'t even make her twitch. Moon jellies wake for each other...',
  'pip-shy': 'Pip peeks at Lantern, then at you, and hides her face. Lantern is already your friend: Pip wants one of her own. Your partner should hum to her.',
};

export function createMap(ctx) {
  registerSounds(audio);
  const { root, interactables, m } = buildWorld();

  // ---------- State ----------
  let state = null;
  let lastPuzzle = null;
  let panelRefresh = null;
  let holding = false;
  let humming = 0;
  let toldRadio = false;
  let miraT = -1;
  const loops = {};
  const P = () => state?.puzzle;
  const me = () => ctx.selfId();
  const hostNow = () => ctx.hostNow?.() ?? Date.now();
  const play = (name, where, opts = {}) => audio.play(name, { position: where ? (Array.isArray(where) ? where : where.getWorldPosition(new THREE.Vector3()).toArray()) : undefined, ...opts });
  const whoName = (id) => state?.players?.find((pl) => pl.id === id)?.name;
  const names = () => (state?.players ?? []).map((pl) => pl.name).join(' and ');
  const eye = () => ctx.camera.position;
  const inside = () => eye().y > INSIDE_Y;
  const carrying = (p = P()) => (p ? heldBy(p, me()) : null);
  const lower = (id) => ITEMS[id]?.name ?? id;
  const short = (id) => ITEMS[id]?.short ?? id;
  const labLit = (p) => p.combs || p.power;
  const near = (a, r) => Math.hypot(eye().x - a[0], eye().z - a[2]) <= r;
  // can I see what I'm doing out here? (the teal glow at the wheel, or Lantern with me)
  const lanternWithMe = (p) => JELLIES.some((k) => p[k] === me()) && !inside();
  // where everyone is right now: you from your own eyes, the others from their live moves (the
  // room state only carries positions from the last time someone did something)
  const live = (s) => (s?.players ?? []).map((pl) => {
    if (pl.id === me()) return { ...pl, position: eye().toArray(), rotationY: undefined, self: true };
    const o = ctx.others?.get(pl.id);
    return o ? { ...pl, position: [o.mesh.position.x, o.eyeY ?? pl.position?.[1] ?? 0, o.mesh.position.z], rotationY: o.yaw } : pl;
  });

  let gaugeNeedle = -1, breakerKey = '';
  draw(createPuzzle(), true);

  // ---------- Drawing the state ----------
  function apply(next) {
    state = next;
    const p = next.puzzle, q = lastPuzzle;
    lastPuzzle = JSON.parse(JSON.stringify(p));
    draw(p, !q, q);
    if (q) stateChanges(q, p);
    if (p.started && !toldRadio) { toldRadio = true; setTimeout(() => { play('sl-radio', m.lamp, { volume: 0.5 }); ctx.toast(INES_RADIO, 14000); }, 1200); }
    syncLoops(p);
    panelRefresh?.();
  }
  function placeItems(p) {
    for (const [id, g] of Object.entries(m.items)) {
      const at = p.items[id];
      g.visible = true;
      g.rotation.set(0, 0, 0);
      if (at == null || String(at).startsWith('p:')) { g.visible = false; continue; }
      if (at === 'galley') g.position.set(5.55, FLOOR_Y + 0.94, -2.2);
      else if (at === 'sand') { g.position.set(HYDRO[0], 0.02, HYDRO[1]); g.rotation.z = 0.5; }
      else if (at === 'mast') { g.position.set(SOCKET[0], SOCKET[1] - 0.1, SOCKET[2] - 0.2); }
      else if (at === 'ground') { const [x, y, z] = settled(p.ground[id] ?? [0, 0, 6]); g.position.set(x, y + 0.01, z); }
    }
  }
  function draw(p) {
    placeItems(p);
    m.wheel.rotation.z = -(p.valve / 11) * Math.PI * 1.5;
    const needle = p.holds?.prime ? pressure(p.valve) : 0;
    if (needle !== gaugeNeedle) { gaugeNeedle = needle; m.gauge.userData.tex.userData.redraw(needle); }
    const bk = `${p.power}`;
    if (bk !== breakerKey) { breakerKey = bk; m.breaker.userData.tex.userData.redraw({ power: p.power, low: !p.power }); }
    for (const l of m.lights.night) l.intensity = p.power ? 2.2 : 0;
    m.lights.screens.intensity = p.power ? 1.4 : 0;
    m.primeButton.material.color.set(p.holds?.prime ? '#ff9a7a' : '#ff3a2a');
    // too dark to read means too dark to read: the board and the disk shelf stay black until the
    // lab is lit, the galley poster until the power is back
    for (const [o, on] of [[m.board, labLit(p)], [m.disks, labLit(p)], [m.poster, p.power]]) o.material.color.set(on ? '#ffffff' : '#050607');
  }

  function stateChanges(q, p) {
    if (!q.combs && p.combs) { play('sl-glow', m.combs[2]); ctx.toast('The bubbles rise, the comb jellies wake, and ripples of rainbow light run down their sides. The lab glows! Now you can read Ines\'s board.', 7000); }
    else if (p.pumps > q.pumps) play('sl-pump', m.combs[2], { volume: 0.7 });
    if (q.valve !== p.valve) play('sl-click', m.wheel, { volume: 0.9 });
    if (p.breakerWrong > q.breakerWrong) play('sl-dud', m.breaker);
    if (!q.power && p.power) {
      play('sl-clunk', m.breaker);
      setTimeout(() => play('sl-glow', null, { volume: 0.5 }), 500);
      ctx.toast('CLUNK. The pumps cough, then purr. Dim red night lights come on all over the station, and the sonar and the computer flicker awake.', 7000);
    }
    if (!q.stars && p.stars) { play('sl-glow', m.creatures.stars.group); ctx.toast('The brittle stars gobble the pellets and light up, one by one, all the way to the top of the mast. Its socket glows in the green.', 7000); }
    for (const k of JELLIES) {
      const name = CREATURES[k].name;
      if (!q[`${k}Awake`] && p[`${k}Awake`]) play('sl-glow', m.creatures[k].group, { volume: 0.7 });
      if (k === 'pip' && !q.pipAwake && p.pipAwake) ctx.toast(`Lantern bobs down to the coral and pulses, and a little bell lights up pink in answer: Pip is awake! She drifts after ${p.pip === me() ? 'you' : whoName(p.pip) ?? 'your partner'}. One moon jelly each.`, 7000);
      else if (q[k] !== p[k] && p[k] === me()) ctx.toast(`${name} pulses softly and drifts after you, lighting up the sand around you.`, 5000);
      else if (q[k] === me() && p[k] !== me()) ctx.toast(p[k] ? `${name} drifts off after ${whoName(p[k]) ?? 'your partner'}.` : `${name} drifts back home.`, 4000);
    }
    for (const k of ['teal', 'pink']) if (p.glow[k] > q.glow[k]) play('sl-glow', m.creatures[k].group, { volume: 0.8 });
    if (p.glow.plankton > q.glow.plankton) play('sl-glow', CREATURES.plankton.at, { volume: 0.6 });
    if (!q.found && p.found) play('sl-dig', [HYDRO[0], 0.2, HYDRO[1]]);
    if (!q.plugged && p.plugged) { play('sl-clunk', SOCKET); ctx.toast('The hydrophone clicks into its socket. Inside, the computer says SIGNAL. All that\'s left is Mira.', 7000); }
    if (p.recordTries > q.recordTries) play('sl-dud', m.screens.computer);
    if (!q.won && p.won) startMira();
  }

  function syncLoops(p) {
    if (!loops.ocean) loops.ocean = audio.emitter('sl-ocean', { volume: 0.5 });
    if (p.combs && !loops.bubbles) loops.bubbles = audio.emitter('sl-bubbles', { position: CREATURES.combs.at, volume: 0.5, refDistance: 1.5, maxDistance: 8 });
    if (p.power && !loops.machines) loops.machines = audio.emitter('sl-machines', { position: [-3.8, FLOOR_Y + 0.8, -3.4], volume: 0.5, refDistance: 2, maxDistance: 12 });
  }
  function stopLoops() { for (const k of Object.keys(loops)) { loops[k]?.stop(); delete loops[k]; } }

  // ---------- Every frame ----------
  const damp = (cur, target, rate, dt) => cur + (target - cur) * Math.min(1, dt * rate);
  let t = 0, pingT = 0, screenT = 0;
  let dreaming = false; // most of the intro shows the reef awake
  const v = new THREE.Vector3();
  function update(dt, s) {
    t += dt;
    const p = s?.puzzle;
    m.snow.visible = !inside(); m.snow.position.y = -((t * 0.15) % 2); m.snow.position.x = eye().x; m.snow.position.z = eye().z; m.snow.rotation.y = t * 0.01;
    m.marker.visible = Math.sin(t * 2) > 0.6;
    // Gus: a slow, curious loop round the intake
    const ga = t * 0.15;
    m.gus.position.set(GUS[0] + Math.cos(ga) * 1.6, GUS[1] + Math.sin(t * 0.6) * 0.15, GUS[2] + Math.sin(ga) * 1.6);
    m.gus.rotation.y = -ga - Math.PI / 2 + Math.PI / 2;
    m.gus.children[0].rotation.y = Math.sin(t * 3) * 0.06;
    const now = hostNow();
    // the creatures' glows: up when lit, fading out over their last few seconds (and, in the
    // lobby's preview and in the intro before anyone has dived, the whole reef glowing)
    const level = (k) => {
      if (!p || dreaming || s.intro?.phase === 'waiting') return 1;
      if (!lit(p, k, now)) return 0;
      const end = p.glow[k];
      return end ? Math.min(1, (end - now) / 4000 + 0.25) : 1;
    };
    for (const k of ['teal', 'pink', 'stars', 'plankton', ...JELLIES]) {
      const c = m.creatures[k], target = level(k);
      c.l = damp(c.l ?? 0, target, target > (c.l ?? 0) ? 3 : 1.5, dt);
      const pulse = 1 + Math.sin(t * 2.2 + k.length) * 0.08;
      if (k === 'plankton') { c.mat.opacity = c.l; c.light.intensity = c.l * 40; continue; }
      c.mat.color.copy(c.color).multiplyScalar(0.12 + c.l * 1.6 * pulse);
      c.light.intensity = c.l * (k === 'lantern' ? 12 : k === 'pip' ? 9 : k === 'stars' ? 18 : 30) * pulse;
      if (c.ringMat) c.ringMat.color.set(c.rings).multiplyScalar(0.3 + c.l * 1.3);
    }
    if (!p) return;
    // the comb jellies' rainbow ripple
    m.lights.combs.intensity = damp(m.lights.combs.intensity, p.combs ? 3 : 0, 2, dt);
    if (p.combs) m.combMat.color.setHSL((t * 0.25) % 1, 0.9, 0.6).multiplyScalar(1.5);
    for (const [i, g] of m.combs.entries()) { g.position.y += Math.sin(t * 1.3 + i) * 0.0008; g.rotation.y = t * 0.3 + i; }
    // Lantern and Pip: bobbing at home, or following someone (wherever they are right now)
    const players = live(s);
    for (const [j, k] of JELLIES.entries()) {
      const c = m.creatures[k], lg = c.group;
      let home = CREATURES[k].at;
      const pl = p[k] ? players.find((x) => x.id === p[k]) : null;
      if (pl?.position && pl.position[1] <= INSIDE_Y) {
        // a little ahead of them, off to the side (Lantern right, Pip left) and up above eye level
        const fwd = pl.self ? ctx.camera.getWorldDirection(v).setY(0).normalize() : v.set(-Math.sin(pl.rotationY ?? 0), 0, -Math.cos(pl.rotationY ?? 0));
        const side = j === 0 ? 1.3 : -1.1;
        home = [pl.position[0] + fwd.x * 0.9 - fwd.z * side, pl.position[1] + (j === 0 ? 0.9 : 0.6), pl.position[2] + fwd.z * 0.9 + fwd.x * side];
      }
      lg.position.x = damp(lg.position.x, home[0], 1.6, dt);
      lg.position.y = damp(lg.position.y, home[1] + Math.sin(t * 1.4 + j) * 0.12, 1.6, dt);
      lg.position.z = damp(lg.position.z, home[2], 1.6, dt);
      const b = t * (2.6 + j * 0.7);
      c.bell.scale.set(1 + Math.sin(b) * 0.08, 0.6 - Math.sin(b) * 0.06, 1 + Math.sin(b) * 0.08);
      for (const [i, tt] of c.tentacles.entries()) tt.rotation.z = Math.sin(t * 1.5 + i + j) * 0.15;
    }
    // the pump handle
    m.pumpHandle.rotation.x = damp(m.pumpHandle.rotation.x, 0, 4, dt);
    // the hydrophone's beacon pings from the sand until someone digs it up
    pingT -= dt;
    if (pingT <= 0) {
      pingT = 2.6;
      if (!p.found) play('sl-ping', [HYDRO[0], 0.3, HYDRO[1]], { volume: 0.9, refDistance: 1.5, maxDistance: 14 });
    }
    if (m.beacon) m.beacon.visible = !p.plugged && Math.sin(t * 5) > 0;
    // the screens
    screenT -= dt;
    if (screenT <= 0) {
      screenT = 0.12;
      if (p.power) m.screens.sonar.userData.tex.userData.redraw(sonarData(s, p));
      m.screens.computer.userData.tex.userData.redraw(computerData(s, p, now));
    }
    // PRIME: let go when you walk away
    if (holding && (roomAt(eye().toArray()) !== 'engine')) release();
    // Mira swims past the porthole
    if (miraT >= 0) tickMira(dt);
  }
  const outsiders = (s) => live(s).filter((pl) => pl.position && pl.position[1] <= INSIDE_Y);
  // the beacon pings every 2.6 s, heard by the west leg and the east leg in turn; its ring fades
  const PING = 2.6;
  const lastPing = () => { const k = Math.floor(t / PING); return { ear: k % 2 ? 'east' : 'west', fresh: 1 - (t % PING) / PING }; };
  function sonarData(s, p) {
    const ping = lastPing();
    return {
      on: p.power, sweep: (t * 0.9) % (Math.PI * 2),
      rings: p.found ? [] : [{ ear: ping.ear, r: range(ping.ear, HYDRO), fresh: ping.fresh }],
      divers: outsiders(s).map((pl) => ({ x: pl.position[0], z: pl.position[2], name: pl.name, color: pl.color })),
    };
  }
  function computerData(s, p, now) {
    return { on: p.power, signal: p.plugged, lights: p.plugged ? reefLit(p, now) : [], km: s?.startedAt ? miraKm(elapsedMinutes(s, now)) : null, recorded: p.won };
  }
  function startMira() {
    miraT = 0;
    m.mira.visible = true;
    play('sl-whale', [PORTHOLE.x, PORTHOLE.y, PORTHOLE.z + 8], { volume: 1, refDistance: 12, maxDistance: 80 });
    ctx.toast('Out of the dark comes a shape bigger than the station... Mira! She glides right past the porthole, singing, and the whole bay sparkles as she goes.', 9000);
  }
  function tickMira(dt) {
    miraT += dt;
    const u = miraT / 18;
    m.mira.position.set(-36 + u * 72, 4 + Math.sin(u * Math.PI) * 0.8, PORTHOLE.z + 8);
    m.mira.rotation.z = Math.sin(miraT * 0.5) * 0.05;
    m.flukes.rotation.z = Math.sin(miraT * 1.2) * 0.3;
    m.creatures.plankton.mat.opacity = Math.max(m.creatures.plankton.mat.opacity, 0.8);
    if (u > 1) { miraT = -1; m.mira.visible = false; }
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
        if (at === 'mast') return 'The hydrophone, plugged into the mast';
        return held ? `${short(u.item)} · your hands are full` : `E · Pick up ${lower(u.item)}`;
      }
      case 'pool': return 'E · Dive into the moon pool';
      case 'ladder': return 'E · Climb the ladder into the station';
      case 'radio': return 'E · The radio';
      case 'rack': return 'The dive rack';
      case 'pump': return p.combs ? 'The tank\'s hand pump · the bubbler runs on its own' : `E · Pump the tank's bubbler${p.pumps ? ` (${p.pumps}/${PUMPS})` : ''}`;
      case 'board': return labLit(p) ? 'E · Ines\'s board' : 'A whiteboard · too dark to read';
      case 'sonar': return p.power ? 'E · The sonar screen' : 'The sonar screen · dead (no power)';
      case 'computer': return p.power ? 'E · The computer · RECORD' : 'The computer · dead (no power)';
      case 'disks': return labLit(p) ? 'E · The disk shelf' : 'A shelf · too dark to read';
      case 'porthole': return 'E · Look out of the porthole';
      case 'bunks': return 'The bunks';
      case 'kettle': return 'E · The kettle';
      case 'poster': return p.power ? 'E · A poster' : 'A poster · too dark to see';
      case 'breaker': return p.power ? 'The main breaker · ON' : 'E · Reset the main breaker';
      case 'gauge': return 'E · The intake gauge';
      case 'prime': return p.power ? 'PRIME · the pump is running' : holding ? 'Holding PRIME (let go of E to release)' : p.holds.prime ? `${whoName(p.holds.prime.id) ?? 'Someone'} is holding PRIME` : 'E (hold) · PRIME the pump';
      case 'valve': {
        if (p.power) return 'The intake wheel · running nicely';
        if (!lit(p, 'teal', hostNow()) && !lanternWithMe(p)) return 'Something metal on the leg · too dark to see';
        return 'E · The intake wheel';
      }
      case 'anemones': {
        const k = u.who;
        if (lit(p, k, hostNow())) return `E · Hum again to ${CREATURES[k].name} (glowing ${Math.ceil(Math.max(0, p.glow[k] - hostNow()) / 1000)}s more)`;
        return `E · Hum to ${CREATURES[k].name}`;
      }
      case 'lantern': {
        if (p.lantern === me()) return 'Lantern, drifting along with you';
        return `E · Hum to Lantern${p.lanternAwake ? ' (she\'ll follow you)' : ', the sleepy moon jelly'}`;
      }
      case 'pip': {
        if (p.pip === me()) return 'Pip, drifting along with you';
        return p.pipAwake ? 'E · Hum to Pip (she\'ll follow you)' : 'E · Hum to the little moon jelly, asleep in the coral';
      }
      case 'mast': {
        if (held === 'tin' && !p.stars) return 'E · Feed the brittle stars';
        if (held === 'hydrophone' && !p.plugged) return p.stars ? 'E · Plug the hydrophone into the socket' : 'The mast · too dark to find the socket';
        if (p.stars) return p.plugged ? 'The mast · glowing, the hydrophone plugged in' : 'The mast · its brittle stars glowing';
        return 'The hydrophone mast · pitch dark';
      }
      case 'beds': return 'E · Stir up the plankton';
      case 'gus': return 'E · Gus the grouper';
    }
    return '';
  }
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  // ---------- Using things ----------
  async function act(action, payload) {
    const res = await ctx.request(action, payload);
    react(action, payload ?? {}, res, true);
    return res;
  }
  function react(action, payload, res, mine, who) {
    if (!res) return;
    const someone = who ?? 'Your partner';
    if (!res.ok) {
      if (!mine) return;
      if (res.reason === 'low-pressure') return ctx.toast(`The breaker snaps straight back to OFF. LOW INTAKE PRESSURE. ${res.needle >= GREEN[0] ? 'Too much pressure now!' : 'The pump needs more water.'}`, 5000);
      if (res.reason === 'dim') return ctx.toast(`The recorder beeps: REEF GLOW ${res.on.length}/${REEF.length}. Mira won't come that close to a dark reef. ${res.on.length ? `Lit: ${res.on.join(', ')}.` : ''}`, 6000);
      return ctx.toast(REASONS[res.reason] ?? 'That didn\'t work.', 5000);
    }
    switch (action) {
      case 'take': if (mine) ctx.toast(`You pick up ${lower(res.item)}.`, 2500); break;
      case 'drop': if (mine) ctx.toast(`You put down ${lower(res.item)}.`, 2500); break;
      case 'pump': if (mine && !res.combs) { m.pumpHandle.rotation.x = 0.6; ctx.toast(`Squeak, gush. A few bubbles rise. (${res.pumps}/${PUMPS})`, 2000); } break;
      case 'hum': {
        const c = CREATURES[res.who];
        if (!mine) { play('sl-hum', JELLIES.includes(res.who) ? m.creatures[res.who].group : c.at, { volume: 0.7 }); break; }
        if (res.who === 'lantern') { if (res.fresh) ctx.toast('You hum a little tune. Lantern\'s bell pulses, glows pale blue and pink, and she drifts over to you.', 6000); }
        else if (res.who === 'pip') break;
        else ctx.toast(`You hum, and ${c.name} unfurl and glow ${res.who === 'teal' ? 'a bright teal' : 'hot pink'}. They'll stay lit for ${c.lasts} seconds.`, 5000);
        break;
      }
      case 'stir':
        play('sl-dig', null, { volume: 0.4 });
        if (mine) ctx.toast(res.found ? 'The plankton swirls up in a blue sparkle, and in the glow: a yellow shape half buried in the sand. The hydrophone!' : 'You stir the sand. The plankton swirls up and glows blue for a few seconds. No hydrophone right here.', 5000);
        break;
      case 'breaker': break;
      case 'record': break;
      case 'hint': {
        const h = HINTS.find((x) => x.id === res.puzzle);
        if (!mine && h) ctx.toast(`Ines's notes · ${h.name}: ${h.hints[res.level - 1]}`, 9000);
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
      case 'item': if (p.items[u.item] === 'mast') return; return act('take', { item: u.item });
      case 'pool':
        play('sl-splash', m.pool);
        ctx.teleport(DIVE_TO);
        return ctx.toast(held ? `Splash! Down through the moon pool with ${lower(held)}. The ladder takes you back up.` : 'Splash! Down through the moon pool onto the sand. It\'s very dark out here. The ladder takes you back up.', 4000);
      case 'ladder': play('sl-ladder', null); ctx.teleport(CLIMB_TO); return;
      case 'radio': play('sl-radio', obj, { volume: 0.5 }); return ctx.toast(`${INES_RADIO.replace('Ines, on the radio, through a lot of crackle:', 'You play back the last message:')}`, 12000);
      case 'rack': return ctx.toast('Two wetsuits and two pairs of fins. You won\'t need them: the station\'s night suits keep you warm and breathing, and the lamps on them are glow-in-the-dark only.');
      case 'pump': if (p.combs) return; return act('pump');
      case 'board': if (!labLit(p)) return ctx.toast('A whiteboard covered in writing, but it\'s far too dark to read. The lab tank is right there: something in it might help.'); return openBoard();
      case 'sonar': if (!p.power) return ctx.toast('The sonar screen is dead. No power.'); return openSonar();
      case 'computer': if (!p.power) return ctx.toast('The computer is dead. No power.'); return openComputer();
      case 'disks': if (!labLit(p)) return; return ctx.toast(DISKS, 8000);
      case 'porthole': return ctx.toast(portholeView(p), 7000);
      case 'bunks': return ctx.toast('Two bunks, neatly made. Someone has left a paperback about whales on the top one.');
      case 'kettle': return ctx.toast(p.power ? 'The kettle, warming up. Hot cocoa later, once Mira\'s on tape.' : 'The kettle is stone cold. No power.');
      case 'poster': if (!p.power) return; return ctx.toast('GLOW COUNT · DARK NIGHT · DEC 14, 1997. "Lights off, eyes open!" A moon jelly smiles out of the poster.');
      case 'breaker': if (p.power) return; return act('breaker');
      case 'gauge': return openGauge();
      case 'prime': {
        if (p.power || holding) return;
        return ctx.request('hold-start', { target: 'prime' }).then((res) => {
          if (res?.ok) { holding = true; play('sl-click', m.primeButton, { volume: 0.6 }); }
          else ctx.toast(REASONS[res?.reason] ?? 'It won\'t press.');
        });
      }
      case 'valve': {
        if (p.power) return;
        if (!lit(p, 'teal', hostNow()) && !lanternWithMe(p)) return ctx.toast('You can feel a big metal wheel on the leg, but it\'s far too dark to see it. Something around here glows if you ask it nicely.');
        return openWheel();
      }
      case 'anemones': return hum(u.who);
      case 'lantern': if (p.lantern === me()) return; return hum('lantern');
      case 'pip': if (p.pip === me()) return; return hum('pip');
      case 'mast': {
        if (held === 'tin' && !p.stars) return act('feed');
        if (held === 'hydrophone' && !p.plugged) return act('plug');
        if (!p.stars) return ctx.toast('A tall metal mast. You can just make out little arms all over it, curled up tight. Brittle stars, fast asleep.', 5000);
        return ctx.toast(p.plugged ? 'The brittle stars glow all the way up the mast, and the hydrophone sits in its socket.' : 'The brittle stars glow green all the way up the mast. There\'s a yellow socket at waist height, empty.', 5000);
      }
      case 'beds': if (inside()) return; return act('stir');
      case 'gus': return ctx.toast('Gus the grouper, as big as an armchair, looks at you with enormous, friendly eyes. He doesn\'t look a bit sorry about the intake.', 5000);
    }
  }
  function hum(who) {
    if (inside()) return;
    if (t - humming < 1.5) return;
    humming = t;
    const at = JELLIES.includes(who) ? m.creatures[who].group : CREATURES[who].at;
    play('sl-hum', at, { volume: 0.8 });
    setTimeout(() => act('hum', { who }), 1100);
  }
  function release() {
    if (!holding) return;
    holding = false;
    ctx.request('hold-end', { target: 'prime' });
  }
  function portholeView(p) {
    const now = hostNow();
    const seen = [];
    if (lit(p, 'stars', now)) seen.push('the brittle stars glowing green up the mast');
    if (lit(p, 'plankton', now)) seen.push('a blue sparkle over the plankton beds');
    if (lit(p, 'pink', now)) seen.push('a pink glow off to the east');
    if (lit(p, 'teal', now)) seen.push('a teal glow behind the station');
    if (p.lanternAwake) seen.push('Lantern\'s soft pale light');
    if (p.pipAwake) seen.push('a tiny pink bell bobbing along: Pip');
    return seen.length ? `Through the big porthole, out over the reef: ${seen.join(', ')}.` : 'Through the big porthole: inky dark water, and a few specks of marine snow drifting down. You can\'t see the reef at all.';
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
  const open = (title, build, { onKey, wide = false, onClose } = {}) => {
    panelRefresh = null;
    ctx.openPanel({ title, build, onKey, wide, onClose: () => { panelRefresh = null; stopTicker(); onClose?.(); } });
  };
  const canvas = (w, hh, drawFn, style = '') => {
    const c = h('canvas', { width: w, height: hh, style: `width:auto;max-width:100%;max-height:58vh;margin:0 auto;display:block;${style}` });
    const g = c.getContext('2d');
    c.redraw = (...args) => drawFn(g, w, hh, ...args);
    c.redraw();
    document.fonts?.ready.then(() => c.redraw());
    return c;
  };
  const btn = (label, onClick, cls = '') => h('button', { type: 'button', class: cls, textContent: label, on: { click: onClick } });
  let ticker = null;
  const tick = (fn, ms = 120) => { stopTicker(); ticker = setInterval(fn, ms); };
  function stopTicker() { if (ticker) clearInterval(ticker); ticker = null; }

  function openBoard() {
    open('Ines\'s board', (b) => b.append(canvas(1500, 1000, drawBoard, 'max-height:62vh')), { wide: true });
  }
  function openSonar() {
    open('The sonar', (b) => {
      const c = canvas(640, 640, (g, w, hh, d) => drawSonar(g, w, hh, d ?? { on: true }), 'max-height:56vh');
      const read = h('div', { class: 'screen-text', style: 'margin-top:8px' });
      const refresh = () => {
        const p = P();
        c.redraw(sonarData(state, p));
        const divers = outsiders(state);
        const ping = lastPing();
        const beacon = p.found ? 'the beacon has gone quiet (found!)' : `PING heard at the ${ping.ear.toUpperCase()} LEG · range ${range(ping.ear, HYDRO).toFixed(1)} m`;
        const where = (d) => sonarSquare(d.position[0], d.position[2]) ?? (d.position[2] < 4 ? 'by the station, north of the grid' : 'off the grid');
        read.textContent = `${divers.length ? divers.map((d) => `${d.name}: ${where(d)}`).join(' · ') : 'Nobody outside.'}\n${beacon} · squares are 2 m · A–L west to east, 1–12 north to south`;
      };
      refresh();
      b.append(h('p', { class: 'note', textContent: 'The reef south of the station, from above. Dots are whoever is outside (arrows at the edge: off the grid). The yellow ring is how far the hydrophone\'s ping is from the leg that heard it; the two legs take turns.' }), c, read);
      tick(refresh);
    });
  }
  function openGauge() {
    open('The intake gauge', (b) => {
      const c = canvas(400, 400, (g, w, hh, n) => drawGauge(g, w, hh, n ?? 0), 'max-width:300px');
      const note = h('div', { class: 'screen-text', style: 'margin-top:8px' });
      const refresh = () => {
        const p = P(), n = p.holds.prime ? pressure(p.valve) : 0;
        c.redraw(p.power ? 72 : n);
        note.textContent = p.power ? 'Steady in the green. The pump is running.' : p.holds.prime ? `PRIME held: the needle reads ${n}. Green is ${GREEN[0]} to ${GREEN[1]}.` : 'The needle lies at zero. It only reads while PRIME is held.';
      };
      refresh();
      b.append(c, note, h('p', { class: 'note', textContent: 'Tip: hold PRIME (E) right next to this gauge, and read it from there.' }));
      tick(refresh, 150);
    });
  }
  function openWheel() {
    open('The intake wheel', (b) => {
      const c = canvas(400, 400, (g, w, hh, turn) => drawWheel(g, w, hh, turn ?? 0), 'max-width:280px');
      const note = h('p', { class: 'note' });
      const refresh = () => { const p = P(); c.redraw(p.valve); note.textContent = `A big red wheel with twelve notches, from SHUT to OPEN. It's on notch ${p.valve + 1} of 12. ${p.holds.prime ? 'It feels loose: the pump is primed.' : 'It\'s stiff as anything.'}`; };
      refresh();
      b.append(c, note, h('div', { style: 'display:flex;gap:10px;justify-content:center' },
        btn('◀ Toward SHUT', () => act('turn', { dir: -1 })),
        btn('Toward OPEN ▶', () => act('turn', { dir: 1 }))));
      panelRefresh = refresh;
      tick(refresh, 250);
    });
  }
  function openComputer() {
    open('The song recorder', (b) => {
      const c = canvas(640, 400, (g, w, hh, d) => drawComputer(g, w, hh, d ?? { on: true }), 'max-height:42vh');
      const refresh = () => c.redraw(computerData(state, P(), hostNow()));
      refresh();
      b.append(h('div', { class: 'paper', style: 'max-width:520px;margin:0 auto 8px', textContent: COMPUTER_NOTE }), c,
        h('div', { style: 'display:flex;justify-content:center;margin-top:8px' }, btn('● RECORD', () => act('record').then((r) => { if (r?.ok) setTimeout(() => ctx.closePanel(), 800); }), 'primary')));
      tick(refresh, 150);
    }, { wide: true });
  }
  function openHints() {
    play('sl-click', null, { volume: 0.3 });
    open('Ines\'s notes', (b) => {
      const list = h('div', { class: 'list' });
      const said = ctx.draft('hints', { text: 'Ines left a stack of index cards for the night crew: "Stuck? Pick one: a nudge, then a clue, then the answer. You both see it, and the log counts them."' }, () => { out.textContent = said.v.text; });
      const out = h('div', { class: 'screen-text', textContent: said.v.text });
      const drawIt = () => {
        const p = P();
        const ids = [...new Set([...availableHints(p), ...Object.keys(p.hints)])];
        list.replaceChildren(...ids.map((id) => {
          const hp = HINTS.find((x) => x.id === id), used = p.hints[id] ?? 0;
          return h('button', { type: 'button', on: { click: () => act('hint', { puzzle: id }).then((r) => { if (r?.ok) said.set({ text: `${hp.name} · ${r.level}/3\n${hp.hints[r.level - 1]}` }); }) } },
            hp.name, h('small', { textContent: used ? `${used} of 3 cards read` : 'No cards read yet' }));
        }));
      };
      drawIt();
      b.append(out, list);
      panelRefresh = drawIt;
    });
  }
  function dropIt() {
    const p = P();
    if (!p || !carrying(p)) return false;
    const at = dropSpot({ map: { root, interactables }, camera: ctx.camera, avoid: Object.values(m.items) });
    if (!at) { ctx.toast('No room to put it down here. Try a step away', 2500); return true; }
    act('drop', { at });
    return true;
  }

  return {
    root,
    background: '#010812',
    fog: new THREE.FogExp2('#04182c', 0.05),
    bounds: [],
    interactables,
    named: { tank: m.combs[0], breaker: m.breaker, mast: m.creatures.stars.group, porthole: m.porthole },
    lobbyView: { position: [7.5, 2.2, 13.5], lookAt: [0, 2.6, 2] },
    intro: { ...INTRO, update(at) { dreaming = reefAwake(at); }, stop() { dreaming = false; } },
    help: 'WASD move · Shift sprint · Space jump · C crouch · E use (hold E on PRIME) · Q put down · H Ines\'s notes · Enter chat · Esc menu',
    apply,
    prompt,
    interact,
    release,
    event(msg) { react(msg.action, msg.payload ?? {}, msg.result, false, whoName(msg.id)); },
    update,
    key(e) {
      if (e.code === 'KeyH') { if (P()) openHints(); return true; }
      if (e.code === 'KeyQ') return dropIt();
      return false;
    },
    hud(s, now) {
      const p = s.puzzle;
      now ??= hostNow();
      let status;
      if (p.won) status = 'MIRA\'S SONG IS ON TAPE!';
      else if (!s.startedAt) status = 'WAITING FOR YOUR NIGHT-SHIFT PARTNER';
      else {
        const mins = elapsedMinutes(s, now);
        status = `${clockText(START_CLOCK + mins)} · MIRA ${miraKm(mins).toFixed(1)} KM ${mins < MIRA_PASS ? 'AND CLOSING' : 'AND HEADING SOUTH'}`;
      }
      const held = carrying(p);
      const carry = held ? `Carrying: ${short(held)} · <kbd>Q</kbd> put down · ` : '';
      return { status, holding: `${carry}<kbd>H</kbd> Ines's notes` };
    },
    heldBy: (s, id) => m.items[heldBy(s.puzzle, id)],
    playerTag: (pl) => {
      const p = state?.puzzle;
      if (!p) return '';
      const it = heldBy(p, pl.id);
      return `${it ? ` · ${short(it)}` : ''}${p.lantern === pl.id ? ' · with Lantern' : ''}${p.pip === pl.id ? ' · with Pip' : ''}`;
    },
    ending(s) {
      const p = s.puzzle;
      const secs = Math.round((s.escapedAt - s.startedAt) / 1000);
      const km = p.km ?? miraKm(secs / 60);
      const got = catchOf(km);
      const n = p.hintCount;
      return {
        title: { every: 'Every note!', most: 'Most of the song', faint: 'Faint, but she\'s there' }[got],
        lines: [
          'The tape spins. Mira\'s song fills the lab, low and long and very, very loud.',
          { text: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, stat: true },
          `Recorded at ${clockText(START_CLOCK + secs / 60)}, with Mira ${km.toFixed(1)} km from the station. ${{ every: 'Right by the porthole: you caught every note.', most: 'Close enough to catch most of it.', faint: 'A long way off, but you can hear her.' }[got]}`,
          p.breakerWrong ? `The breaker snapped back ${p.breakerWrong} time${p.breakerWrong === 1 ? '' : 's'} before the pumps ran.` : 'The pumps ran first time.',
          p.recordTries ? `${p.recordTries} tr${p.recordTries === 1 ? 'y' : 'ies'} at RECORD before the whole reef was glowing.` : 'The whole reef lit up on the first try!',
          n ? `${n} of Ines's note cards read` : 'Not one of Ines\'s note cards: she\'s going to be very impressed.',
          names() ? `The night crew: ${names()}` : '',
          'Ines, on the radio at last: "Is that her? Oh, that\'s beautiful. Put the kettle on, you two."',
        ].filter(Boolean),
        delay: 9000,
      };
    },
    dispose() {
      stopLoops();
      stopTicker();
      root.traverse((o) => { o.geometry?.dispose(); });
    },
  };
}
void VALVE; void VALVE_RIGHT; void MAST; void BEDS; void in2; void FLOOR_Y; void info; void EARS;
