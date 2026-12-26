// The Vanishing Act, the players' side: draws backstage at the Aurum Theater from the room state,
// turns aiming and E into actions for the host (rules.js), plays Mirabel's matinee overhead and
// shows her coded lines as she says them, and opens the close-ups: the notepad (N), Henri's code
// book, his chalkboard, the deck notes and the cards, the drawer and brake locks, the card lock,
// the cue light and Henri's notes (H). The design is design/maps/10-the-vanishing-act.md.
import * as THREE from 'three';
import { audio } from '../../audio.js';
import { softSolids } from '../../drop.js';
import { feetAt } from '../../movement-browser.js';
import { buildWorld, GEAR, REVOLVE, WINGS, PROPS } from './world.js';
import { registerSounds } from './sounds.js';
import { drawPage, drawChalkboard, drawCard, drawPlaybill, cardLabel } from './textures.js';
import {
  TRICKS, LINES, CODE_BOOK, DECK_NOTES, HINTS, TRUNKS, RANKS, SUITS, SUIT_NAMES, CUE_COLORS, CUE_SECONDS, JAM_SECONDS, MARK, TRICK_MINUTES,
  STAR, roomAt, cardAt,
} from './data.js';
import { availableHints, createPuzzle, trickNumber, trickName, linesHeard, jokesTold, jokeAt, info } from './rules.js';
import { INTRO } from './intro.js';

const REASONS = {
  'wrong-code': 'Click, clunk. It doesn\'t open.',
  'no-key': 'Locked. A card in the frame: "Miss Mirabel. Key with Henri, as always."',
  'wrong-side': 'Bolted on the other side. Somebody has to get round into the wings.',
  'brake-on': 'The crank won\'t budge: the revolve\'s brake is on. The brake box has a lock of four dials.',
  'from-inside': 'You knock from inside the trunk. Nothing happens: the trick needs someone outside to rap on the lid.',
  occupied: 'Someone\'s already in that trunk.',
  'already-in': 'You\'re already in a trunk.',
  empty: 'You rap on the lid. Nothing happens: nobody\'s inside either trunk.',
  'wrong-card': `Not the volunteer's card. The lock jams for ${JAM_SECONDS} seconds.`,
  incomplete: 'Set both: the rank and the suit.',
  locked: 'The compartment is shut. Its lock wants a playing card.',
  'not-everyone': 'You give the cord a little tug, then stop: not everybody is squeezed in yet. Mirabel can\'t make half of you reappear.',
  'no-cue': 'Nothing happens. Henri always works the cue light first: it\'s at the prompt corner in the wings.',
  finished: 'Ta-da! You did it.',
  'no-hint': 'Henri has nothing more to say about that.',
};
const COLOR_HEX = { red: '#ff3b3b', amber: '#ffb02e', green: '#3bd16b', blue: '#4a8dff' };

export function createMap(ctx) {
  registerSounds(audio);
  const { root, interactables, m } = buildWorld();

  root.add(new THREE.HemisphereLight('#ffe9c8', '#2a2018', 0.55));

  // ---------- State ----------
  let state = null;
  let lastPuzzle = null;
  let panelRefresh = null;
  let lastTrick = null;
  let lastJokes = 0;
  let aimed = null;
  let laughShown = 0;
  let cueOnSince = null;
  let leaving = false;
  let aimedAt = -1;
  const loops = [];
  const P = () => state?.puzzle;
  const me = () => ctx.selfId();
  const hostNow = () => ctx.hostNow?.() ?? Date.now();
  const play = (name, where, opts = {}) => audio.play(name, { position: where ? (Array.isArray(where) ? where : where.getWorldPosition(new THREE.Vector3()).toArray()) : undefined, ...opts });
  const names = () => (state?.players ?? []).map((pl) => pl.name).join(', ');
  const whoName = (id) => state?.players?.find((pl) => pl.id === id)?.name;
  const myTrunk = (p = P()) => (p ? Object.keys(p.trunks).find((t) => p.trunks[t] === me()) ?? null : null);
  const doorSolids = (door) => { const out = []; door.traverse((o) => { if (o.userData.collider) out.push(o); }); return out; };
  // Am I inside a trunk's walls (whoever it belongs to)?
  const inTrunk = (tk) => { const f = feetAt(); if (!f) return false; const [x, z] = TRUNKS[tk].at; return Math.abs(f[0] - x) < 0.5 && Math.abs(f[2] - z) < 0.48 && f[1] < 2; };
  const myPos = () => [ctx.camera.position.x, ctx.camera.position.z];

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
  function draw(p, snap, q) {
    if (snap) {
      m.compDoor.rotation.y = p.compartment ? -Math.PI : 0;
      m.wingsDoor.rotation.y = p.bolt ? -Math.PI : 0;
      m.dressDoor.rotation.y = p.dressing ? Math.PI : 0;
    }
    m.bolt.position.x = p.bolt ? 0.95 : (m.bolt.userData.x0 ??= m.bolt.position.x);
    m.brake.rotation.z = p.brake ? -0.35 : 0.35;
    for (const col of CUE_COLORS) {
      const on = p.cue && p.cue.color === col && hostNow() < p.cue.until;
      m.cueLamps[col].material.color.set(on ? new THREE.Color(COLOR_HEX[col]).multiplyScalar(2.2) : { red: '#3a0d0d', amber: '#3a2a0a', green: '#0d2a14', blue: '#0d1a3a' }[col]);
    }
    if (!q || q.compartment !== p.compartment || q.bolt !== p.bolt || q.dressing !== p.dressing) ctx.emit?.('colliders-changed');
  }

  function stateChanges(q, p) {
    if (!q.drawer && p.drawer) play('va-drawer', m.drawer);
    if (!q.bolt && p.bolt) play('va-bolt', m.wingsDoor);
    if (!q.dressing && p.dressing) play('va-lock', m.dressDoor);
    if (!q.brake && p.brake) play('va-lock', m.brake, { rate: 0.8 });
    if (!q.compartment && p.compartment) play('va-lock', m.compDoor);
    if (q.revolve !== p.revolve) play('va-crank', m.crank);
    // the trunks: who went in, and the trick itself
    for (const t of Object.keys(TRUNKS)) if (q.trunks[t] !== p.trunks[t]) play('va-lid', m.trunks[t], { volume: 0.7 });
    const was = Object.keys(q.trunks).find((t) => q.trunks[t] === me());
    const now = myTrunk(p);
    // stepping in: put me inside straight away, before the walk-out check can see me outside it
    if (!was && now) { const [x, z] = TRUNKS[now].at; ctx.teleport([x, 0, z]); }
    if (was && now && was !== now) {
      const [x, z] = TRUNKS[now].at;
      ctx.teleport([x, 0, z]);
      play('va-whoosh', null, { volume: 0.9 });
      ctx.toast(`Three raps, a whoosh, and the floor tips you sideways... You step out of ${TRUNKS[now].name}. Ta-da!`, 6000);
    }
    if (!q.cue && p.cue || (q.cue && p.cue && q.cue.until !== p.cue.until)) { play('va-cue', m.cuePanel); cueOnSince = hostNow(); }
    if (p.wrong > q.wrong) {
      play('va-laugh', null, { volume: 0.9 });
      setTimeout(() => play('va-gasp', null, { volume: 0.5 }), 200);
    }
    if (!q.won && p.won) {
      play('va-tada', null, { volume: 1 });
      setTimeout(() => play('va-applause', null, { volume: 1 }), 900);
      setTimeout(() => play('va-applause', null, { volume: 0.8 }), 4200);
    }
  }

  // The matinee overhead, and the work lights' hum
  function syncLoops() {
    if (loops.length) return;
    loops.push(audio.emitter('va-house', { volume: 0.5 }));
    loops.push(audio.emitter('va-hum', { position: [0, 2.2, 0], volume: 0.4, refDistance: 2, maxDistance: 10 }));
  }
  function stopLoops() { for (const l of loops) l?.stop(); loops.length = 0; }

  // ---------- Mirabel's tricks and her lines through the floor ----------
  let lastHeard = null; // how many of her lines have come in
  const lineFor = (heard, n) => heard[(n - 1) % heard.length] ?? null; // which one she says again
  function sayLine(line, ms = 15000) {
    play('va-gasp', null, { volume: 0.3 });
    ctx.toast(`MIRABEL (through the floor): "${line.text}"`, ms);
  }
  function tickShow(s) {
    const p = s.puzzle;
    if (!s.startedAt || p.won) return;
    const now = hostNow();
    const n = trickNumber(s, now);
    const heard = linesHeard(s, now);
    // a new line, because of something you did or because its trick has come
    const fresh = lastHeard != null && heard.length > lastHeard ? heard.at(-1) : null;
    if (fresh && n === lastTrick) setTimeout(() => { if (!P()?.won) sayLine(fresh); }, 5200); // (once the news of what you did has been read)
    lastHeard = heard.length;
    if (lastTrick == null) {
      lastJokes = jokesTold(s, now);
      // the show just started: the first trick (and her first line) as it happens; joining mid-show: no fanfare
      lastTrick = now - s.startedAt < 20000 ? 0 : n;
      if (lastTrick) return;
    }
    if (n !== lastTrick) {
      const prev = lastTrick;
      lastTrick = n;
      if (n <= TRICKS.length) {
        if (prev >= 1) play('va-applause', null, { volume: 0.6 });
        const line = fresh ?? lineFor(heard, n);
        setTimeout(() => {
          ctx.toast(`Overhead: "And now, ladies and gentlemen... ${title(TRICKS[n - 1])}!"`, 5000);
          if (line) setTimeout(() => sayLine(line), 5500);
        }, 1500);
      }
    }
    const j = jokesTold(s, now);
    if (j > lastJokes) {
      lastJokes = j;
      play('va-laugh', null, { volume: 0.5 });
      ctx.toast(`MIRABEL, out of tricks: "${jokeAt(j - 1)}"`, 8000);
    }
  }
  const title = (t) => t.toLowerCase().replace(/(^|[\s-])\w/g, (c) => c.toUpperCase());

  // ---------- Every frame ----------
  const damp = (cur, target, rate, dt) => cur + (target - cur) * Math.min(1, dt * rate);
  let turned = 0; // the revolve's angle, counting whole turns
  let t = 0;
  function update(dt, s) {
    t += dt;
    const p = s?.puzzle;
    if (!p) return;
    tickShow(s);
    // a door isn't solid while it swings; it is again, where it stands, once it's still and you're clear of it
    for (const [door, to] of [[m.compDoor, p.compartment ? -Math.PI : 0], [m.wingsDoor, p.bolt ? -Math.PI : 0], [m.dressDoor, p.dressing ? Math.PI : 0]]) {
      door.rotation.y = damp(door.rotation.y, to, 3, dt);
      const parts = (door.userData.solids ??= doorSolids(door)), changed = () => ctx.emit?.('colliders-changed');
      if (Math.abs(door.rotation.y - to) > 0.02) {
        if (parts.some((o) => o.userData.collider)) { for (const o of parts) o.userData.collider = false; changed(); }
        continue;
      }
      door.rotation.y = to;
      if (parts.some((o) => !o.userData.collider)) { door.updateMatrixWorld(true); softSolids(parts, changed); }
    }
    m.drawer.position.z = damp(m.drawer.position.z, (m.drawer.userData.z0 ??= m.drawer.position.z) - (p.drawer ? 0.3 : 0), 4, dt);
    // the gearwheel and the revolve turn to the angle the host says, the short way round (345 to 0 is
    // one step, not a whole turn back); the wheel turns so that number comes up under the pointer
    turned += ((((p.revolve - turned) % 360) + 540) % 360) - 180;
    const target = (turned * Math.PI) / 180;
    m.gear.rotation.x = damp(m.gear.rotation.x, -target, 3, dt);
    m.revolve.rotation.y = damp(m.revolve.rotation.y, -target, 2, dt);
    m.crank.rotation.x = damp(m.crank.rotation.x, -target * 4, 4, dt);
    // the trunks' doors shut while someone's inside
    for (const tk of Object.keys(TRUNKS)) {
      m.trunks[tk].rotation.y = damp(m.trunks[tk].rotation.y, p.trunks[tk] ? 0 : -1.9, 5, dt);
      const { open, shut } = m.trunkSolids[tk], taken = Boolean(p.trunks[tk]);
      const [on, off] = taken ? [shut, open] : [open, shut];
      const changed = () => ctx.emit?.('colliders-changed');
      if (off.userData.collider) { off.userData.collider = false; changed(); }
      // The shut door never holds anyone in: it's open to whoever is inside, whether the trunk is
      // theirs, they were swapped in behind a door that was already shut, or they were standing in it
      if (taken && inTrunk(tk)) { if (shut.userData.collider) { shut.userData.collider = false; changed(); } }
      else softSolids([on], changed);
    }
    // Mirabel sways through her patter; at the end the silk flies off the cage
    m.mirabel.rotation.y = Math.sin(t * 0.7) * 0.4 - Math.PI / 2;
    m.mirabel.position.y = Math.abs(Math.sin(t * 1.4)) * 0.03;
    m.silk.position.y = damp(m.silk.position.y, p.won ? 9 : 1.5, 1.2, dt);
    // the cue lamps: only while the cue is live
    const live = p.cue && hostNow() < p.cue.until;
    for (const col of CUE_COLORS) {
      const on = live && p.cue.color === col;
      m.cueLamps[col].material.color.set(on ? new THREE.Color(COLOR_HEX[col]).multiplyScalar(1.6 + 0.6 * Math.sin(t * 8)) : { red: '#3a0d0d', amber: '#3a2a0a', green: '#0d2a14', blue: '#0d1a3a' }[col]);
    }
    m.cueLight.intensity = live ? 3 : 0;
    if (live) m.cueLight.color.set(COLOR_HEX[p.cue.color]);
    // leaving a trunk by walking out of it
    const mine = myTrunk(p);
    if (mine && !leaving) {
      const [x, z] = TRUNKS[mine].at, [px, pz] = myPos();
      if (Math.hypot(px - x, pz - z) > 0.85) { leaving = true; act('trunk-out').finally(() => { leaving = false; }); }
    }
    // a laugh from the stalls
    if (p.laughUntil > hostNow() && laughShown !== p.laughUntil) laughShown = p.laughUntil;
  }

  // ---------- What the crosshair says ----------
  function prompt(obj) {
    const p = P();
    if (!p) return '';
    aimed = obj; aimedAt = t;
    const u = obj.userData;
    switch (u.id) {
      case 'trap': return 'The trapdoor you fell through · shut, far out of reach';
      case 'mattress': return 'E · The mattress you landed on';
      case 'drawer': return p.drawer ? 'E · Henri\'s drawer · open' : 'E · Henri\'s bench drawer · a lock of three dials';
      case 'notepad': return 'E · The notepad (what Mirabel has said) · N';
      case 'chalkboard': return 'E · Henri\'s chalkboard of cues';
      case 'gear': return `E · The revolve's gearwheel · ${p.revolve}°`;
      case 'crank': return p.brake ? `E · Turn the crank (+15°) · Q turns it back · now ${p.revolve}°` : 'E · The crank · the brake is on';
      case 'brake': return p.brake ? 'The brake · off' : 'E · The revolve\'s brake · a lock of four dials';
      case 'comp-door': return p.compartment ? '' : 'E · The cage compartment · a card lock';
      case 'cord': return 'E · Pull the cord: Ta-da!';
      case 'props': return 'E · Racks of props';
      case 'dovecote': return 'E · A dovecote';
      case 'codebook': return 'E · Read Henri\'s code book';
      case 'deck-notes': return 'E · Read Mirabel\'s notes on her stack';
      case 'deck': return 'E · The spilled deck';
      case 'card': return 'E · A playing card on the floor';
      case 'trunk': {
        const tk = u.trunk;
        if (myTrunk(p) === tk) return 'Inside the trunk · walk out to climb out';
        if (p.trunks[tk]) return `E · Rap three times on the lid (${whoName(p.trunks[tk]) ?? 'someone'} is inside)`;
        if (myTrunk(p)) return '';
        return 'E · Climb into the trunk';
      }
      case 'wings-door': {
        if (p.bolt) return '';
        const side = roomAt(myPos());
        return side === 'wings' ? 'E · Slide the bolt' : 'The door to the wings · bolted on the other side';
      }
      case 'cue': return `E · Cue light: ${u.color.toUpperCase()}`;
      case 'prompt-book': return 'E · The prompt book';
      case 'gap': return 'E · Peek through the curtain';
      case 'dress-door': return p.dressing ? '' : (p.drawer ? 'E · Unlock the dressing room (Henri\'s key)' : 'Mirabel\'s dressing room · locked');
      case 'mirror': return 'E · The mirror';
      case 'costumes': return 'E · Mirabel\'s costumes';
      case 'star': return 'E · A little gold star on the floor';
      case 'streaks': return 'E · Gold streaks';
    }
    return '';
  }

  // ---------- Using things ----------
  async function act(action, payload) {
    const res = await ctx.request(action, payload);
    react(action, payload ?? {}, res, true);
    return res;
  }
  function react(action, payload, res, mine, who) {
    if (!res) return;
    if (!res.ok) {
      if (res.reason === 'wrong-mark' || res.reason === 'wrong-light') {
        const why = res.reason === 'wrong-mark' ? 'The revolve swings the cage round to the wrong spot' : 'The pit band plays the wrong music for that cue';
        return ctx.toast(`${why}. The silk comes off an EMPTY cage. The audience roars with laughter. Mirabel: "A little TOO vanished!" She buys another minute: try again in ${Math.ceil(res.left / 1000)} seconds.`, 9000);
      }
      if (!mine) return;
      if (res.reason === 'jammed') return ctx.toast(`The lock is still jammed. Give it ${Math.ceil(res.left / 1000)} seconds.`);
      if (res.reason === 'laughing') return ctx.toast(`The audience is still laughing. Give it ${Math.ceil(res.left / 1000)} seconds.`);
      if (['wrong-code', 'wrong-card'].includes(res.reason)) play('va-wrong', null, { volume: 0.4 });
      if (action === 'trunk-out') return;
      return ctx.toast(REASONS[res.reason] ?? 'That didn\'t work.', 5000);
    }
    switch (action) {
      case 'drawer': if (res.fresh) ctx.toast(mine ? 'The drawer slides open. Inside: a brass key on a gold star fob, "DRESSING ROOM".' : `${who ?? 'Someone'} opened Henri's drawer: the dressing-room key.`, 5000); break;
      case 'trunk-in': if (mine) { ctx.toast('You step into the trunk and the door swings shut. Dark, and smells of mothballs. Someone needs to rap on the lid.', 6000); } break;
      case 'rap': play('va-rap', null, { volume: 0.9 }); break;
      case 'bolt': ctx.toast(mine ? 'You slide the bolt. The props-room door swings open.' : `${who ?? 'Someone'} unbolted the door between the props room and the wings.`, 4500); break;
      case 'dressing': if (res.fresh) ctx.toast(mine ? 'Henri\'s key turns. Mirabel\'s dressing room: lacquer, gold, a mirror ringed with bulbs.' : `${who ?? 'Someone'} unlocked Mirabel's dressing room.`, 5000); break;
      case 'brake': if (res.fresh) ctx.toast(mine ? 'The dials line up and the brake lever drops: the revolve is free.' : `${who ?? 'Someone'} released the revolve's brake.`, 5000); break;
      case 'card': if (res.fresh) ctx.toast(mine ? 'The Two of Spades. The lock clicks and the compartment door swings open.' : `${who ?? 'Someone'} opened the cage compartment.`, 5000); break;
      case 'cue': ctx.toast(`${mine ? 'You flick' : `${who ?? 'Someone'} flicked`} the cue light to ${String(payload.color).toUpperCase()}. You have ${CUE_SECONDS} seconds: everyone into the compartment, then pull the cord!`, 7000); break;
      case 'hint': {
        const h = HINTS.find((x) => x.id === res.puzzle);
        if (!mine && h) ctx.toast(`Henri's note · ${h.name}: ${h.hints[res.level - 1]}`, 9000);
        play('va-hiccup', null, { volume: 0.5 });
        break;
      }
    }
  }

  function interact(obj) {
    const p = P();
    if (!p) return;
    const u = obj.userData;
    switch (u.id) {
      case 'trap': return ctx.toast('The trap you dropped through. It\'s shut tight, and far too high to reach.');
      case 'mattress': return ctx.toast('A big striped mattress, still dented where you all landed. Under it, a forgotten rubber chicken.');
      case 'drawer': if (p.drawer) return ctx.toast('Henri\'s drawer, open. Pencils, a bottle of hiccup drops, and nothing else.'); return ctx.openKeypad({ id: 'drawer', length: 3, submit: async (code) => (await act('drawer', { code }))?.ok ?? false });
      case 'notepad': return openNotepad();
      case 'chalkboard': return openChalkboard();
      case 'gear': return ctx.toast(`The revolve's gearwheel. The pointer at the top reads ${p.revolve}°. The crank turns it 15° at a time.`);
      case 'crank': if (!p.brake) return ctx.toast(REASONS['brake-on'], 5000); return act('crank', { dir: 1 });
      case 'brake': if (p.brake) return ctx.toast('The brake is off. The crank will turn the revolve now.'); return ctx.openKeypad({ id: 'brake', length: 4, submit: async (code) => (await act('brake', { code }))?.ok ?? false });
      case 'comp-door': if (!p.compartment) return openCardLock(); return;
      case 'cord': play('va-paper', null, { volume: 0.2 }); return act('cord');
      case 'props': return ctx.toast('Gold linking rings, top hats with false bottoms, swords that bend if you look at them. Lovely, and no help at all.');
      case 'dovecote': return ctx.toast('A dovecote, empty. A card inside: "Mirabel works with silk flowers now. Much tidier."');
      case 'codebook': return readPage('Henri\'s code book', CODE_BOOK);
      case 'deck-notes': return readPage('Mirabel\'s notes', DECK_NOTES);
      case 'deck': return ctx.toast('The rest of the deck, spilled face down in a heap. Somebody\'s going to have to stack it again before tomorrow.');
      case 'card': return openCard(u.n);
      case 'trunk': {
        const tk = u.trunk;
        if (myTrunk(p) === tk) return ctx.toast('Inside the trunk. Walk out to climb out.');
        if (p.trunks[tk]) return act('rap', { trunk: tk });
        if (myTrunk(p)) return;
        return act('trunk-in', { trunk: tk });
      }
      case 'wings-door': if (p.bolt) return; return act('bolt');
      case 'cue': return act('cue', { color: u.color });
      case 'prompt-book': return readPage('The prompt book', ['Matinee. All as rehearsed.', 'Volunteers: down the trap at "Ta-da!"; walk them up the back way; up again in the cage at Q31.', 'Q31: revolve to the mark on the board, cue light as on the board. She lifts the silk when the light\'s been on a while. Keep them in the compartment till then!']);
      case 'gap': return peek();
      case 'dress-door': if (p.dressing) return; if (!p.drawer) return ctx.toast(REASONS['no-key']); return act('dressing');
      case 'mirror': return ctx.toast('A mirror ringed with bulbs. Lipstick on the glass: "Break a leg, darlings! M."');
      case 'costumes': return ctx.toast('Tailcoats in garnet, jade and gold, all with very deep pockets.');
      case 'star': {
        const [x, z] = myPos();
        const on = Math.hypot(x - STAR.at[0], z - STAR.at[1]) < STAR.radius + 0.15;
        return ctx.toast(on ? 'Chalked beside it: "where I take my bow". From here, the room looks very different. Look around.' : 'A little gold star on the floor, chalked beside it: "where I take my bow".', 5000);
      }
      case 'streaks': return ctx.toast('Gold streaks across the walls, the floor and the ceiling, at odd angles. They don\'t look like anything... from here.');
    }
  }

  function peek() {
    const s = state;
    const now = hostNow();
    const name = trickName(s, now);
    if (P().won) return ctx.toast('The stage is a blizzard of gold confetti, and there you all are in the cage.');
    if (!s.startedAt) return ctx.toast('The stage, bright as day. Mirabel is chatting with the front row, waiting for all her volunteers.');
    if (!name) return ctx.toast('Mirabel is out of tricks and telling jokes. The audience is loving it, for now.');
    return ctx.toast(`Through the gap: Mirabel in her garnet tailcoat, doing ${title(name)}. The golden cage sits on the revolve, covered in silk. A sea of faces in the stalls.`, 6000);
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
  const open = (title2, build, { onKey, wide = false, onClose } = {}) => {
    panelRefresh = null;
    ctx.openPanel({ title: title2, build, onKey, wide, onClose: () => { panelRefresh = null; onClose?.(); } });
  };
  const canvas = (w, hh, drawFn, style = '') => {
    const c = h('canvas', { width: w, height: hh, style: `width:auto;max-width:100%;max-height:52vh;margin:0 auto;display:block;box-shadow:0 3px 10px rgba(0,0,0,0.35);${style}` });
    const g = c.getContext('2d');
    c.redraw = (...args) => drawFn(g, w, hh, ...args);
    c.redraw();
    document.fonts?.ready.then(() => c.redraw());
    return c;
  };
  const btn = (label, onClick, cls = '') => h('button', { type: 'button', class: cls, textContent: label, on: { click: onClick } });
  function readPage(title2, lines) {
    play('va-paper', null, { volume: 0.4 });
    open(title2, (b) => b.append(h('div', { class: 'paper', textContent: lines.join('\n\n') })));
  }

  // N: everything Mirabel has said to you through the floor
  function openNotepad() {
    play('va-paper', null, { volume: 0.4 });
    open('The notepad', (b) => {
      const body = h('div');
      const drawIt = () => {
        const s = state;
        const heard = s?.startedAt ? linesHeard(s, hostNow()) : [];
        body.replaceChildren(
          h('p', { class: 'note', textContent: 'Henri\'s notepad by the bench. Whatever Mirabel says that starts "Henri, are you listening?" gets written down here, for all of you.' }),
          ...(heard.length ? heard.map((l, i) => h('div', { class: 'paper', style: 'margin:6px 0' }, h('b', { textContent: `Line ${i + 1}` }), '\n\n', l.text))
            : [h('p', { textContent: s?.startedAt ? 'Nothing yet.' : 'Nothing yet. The show starts when all the volunteers are here.' })]),
          heard.length < LINES.length ? h('p', { class: 'note', textContent: 'She has more to say once you get further.' }) : '');
      };
      drawIt();
      b.append(body);
      panelRefresh = drawIt;
    }, { wide: true });
  }
  function openChalkboard() {
    play('va-paper', null, { volume: 0.3 });
    open('Henri\'s chalkboard', (b) => b.append(canvas(1000, 690, drawChalkboard)), { wide: true });
  }
  function openCard(n) {
    play('va-paper', null, { volume: 0.3, rate: 1.4 });
    const { rank, suit } = cardAt(n);
    open('A playing card', (b) => {
      b.append(h('div', { style: 'display:flex;gap:14px;justify-content:center;flex-wrap:wrap' },
        h('div', { style: 'text-align:center' }, canvas(250, 350, (g, w, hh) => drawCard(g, w, hh, { rank, suit }), 'max-width:170px'), h('p', { class: 'note', style: 'margin-top:10px', textContent: 'The face' })),
        h('div', { style: 'text-align:center' }, canvas(250, 350, (g, w, hh) => drawCard(g, w, hh, { n, back: true }), 'max-width:170px'), h('p', { class: 'note', style: 'margin-top:10px', textContent: 'The back, penciled' }))),
      h('p', { textContent: `The ${cardLabel(rank, suit)}. On the back, in pencil: ${n}.` }));
    });
  }
  // The compartment's card lock: a rank and a suit
  function openCardLock() {
    play('va-lock', null, { volume: 0.3 });
    let drawIt = () => {};
    const lock = ctx.draft('card-lock', { rank: 'A', suit: 'clubs' }, () => drawIt());
    open('The card lock', (b) => {
      const set = btn('Set it', () => act('card', lock.v).then((r) => { if (r?.ok) setTimeout(() => ctx.closePanel(), 700); }), 'primary');
      const face = canvas(250, 350, (g, w, hh) => drawCard(g, w, hh, lock.v), 'max-width:150px');
      const ranks = h('div', { style: 'display:flex;flex-wrap:wrap;gap:4px;justify-content:center' });
      const suits = h('div', { style: 'display:flex;flex-wrap:wrap;gap:4px;justify-content:center;margin:6px 0' });
      drawIt = () => {
        const { rank, suit } = lock.v;
        face.redraw();
        ranks.replaceChildren(...RANKS.map((r) => btn(r, () => lock.set({ rank: r }), r === rank ? 'primary' : '')));
        suits.replaceChildren(...SUITS.map((s2) => btn(SUIT_NAMES[s2], () => lock.set({ suit: s2 }), s2 === suit ? 'primary' : '')));
      };
      drawIt();
      b.append(h('p', { class: 'note', textContent: 'A gold lock shaped like a playing card. "Set the volunteer\'s card," it says.' }), face, ranks, suits, set);
      // jammed after a wrong card: the button counts down, for everyone at the lock
      const jam = () => {
        const left = Math.ceil(((P()?.jamUntil ?? 0) - hostNow()) / 1000);
        set.disabled = left > 0;
        set.textContent = left > 0 ? `Jammed · ${left} s` : 'Set it';
      };
      const timer = setInterval(() => { if (set.isConnected) jam(); else clearInterval(timer); }, 250);
      panelRefresh = jam;
      jam();
    });
  }
  // H: Henri's notes, slipped under the door
  function openHints() {
    play('va-hiccup', null, { volume: 0.4 });
    open('Henri\'s notes', (b) => {
      const list = h('div', { class: 'list' });
      const said = ctx.draft('hints', { text: 'Henri, back with his water and still hiccupping, slides notes under the door. Pick a puzzle: a nudge, then a clue, then the answer. Everybody sees it, and the end card counts them.' }, () => { out.textContent = said.v.text; });
      const out = h('div', { class: 'screen-text', textContent: said.v.text });
      const drawIt = () => {
        const p = P();
        const ids = [...new Set([...availableHints(p, state, hostNow()), ...Object.keys(p.hints)])];
        list.replaceChildren(...ids.map((id) => {
          const hp = HINTS.find((x) => x.id === id), used = p.hints[id] ?? 0;
          return h('button', { type: 'button', on: { click: () => act('hint', { puzzle: id }).then((r) => { if (r?.ok) said.set({ text: `${hp.name} · ${r.level}/3\n${hp.hints[r.level - 1]}` }); }) } },
            hp.name, h('small', { textContent: used ? `${used} of 3 notes seen` : 'No notes yet' }));
        }));
      };
      drawIt();
      b.append(out, list);
      panelRefresh = drawIt;
    });
  }

  return {
    root,
    background: '#060507',
    fog: null,
    bounds: [],
    interactables,
    named: { trunk: m.trunks.a, door: m.wingsDoor },
    lobbyView: { position: [-11.0, 1.9, -5.0], lookAt: [-4.0, 1.2, -10.0] },
    intro: INTRO,
    help: 'WASD move · Shift sprint · Space jump · C crouch · E use · N notepad · H Henri\'s notes · Enter chat · Esc menu',
    apply,
    prompt,
    interact,
    release() {},
    event(msg) { react(msg.action, msg.payload ?? {}, msg.result, false, whoName(msg.id)); },
    update,
    key(e) {
      if (e.code === 'KeyN') { if (P()) openNotepad(); return true; }
      if (e.code === 'KeyH') { if (P()) openHints(); return true; }
      if (e.code === 'KeyQ' && t - aimedAt < 0.3 && aimed?.userData.id === 'crank' && P()?.brake) { act('crank', { dir: -1 }); return true; }
      return false;
    },
    hud(s, now) {
      const p = s.puzzle;
      now ??= hostNow();
      let status;
      if (p.won) status = 'TA-DA!';
      else if (!s.startedAt) {
        const need = info.minPlayers - (s.players?.length ?? 0);
        status = `WAITING FOR ${need > 0 ? need : 'THE'} MORE VOLUNTEER${need === 1 ? '' : 'S'}`;
      } else {
        const n = trickNumber(s, now);
        status = n <= TRICKS.length ? `MIRABEL'S ON TRICK ${n} OF ${TRICKS.length} · ${TRICKS[n - 1]}` : `MIRABEL IS TELLING JOKES · ${jokesTold(s, now)} SO FAR`;
        if (p.cue && now < p.cue.until) status += ` · CUE ${p.cue.color.toUpperCase()} · ${Math.ceil((p.cue.until - now) / 1000)}s`;
        if (now < p.laughUntil) status += ' · THE AUDIENCE IS LAUGHING';
      }
      const inside = myTrunk(p) ? 'In a trunk · ' : '';
      return { status, holding: `${inside}<kbd>N</kbd> notepad · <kbd>H</kbd> Henri's notes` };
    },
    playerTag: (pl) => {
      const p = state?.puzzle;
      if (!p) return '';
      return Object.values(p.trunks).includes(pl.id) ? ' · in a trunk' : '';
    },
    ending(s) {
      const p = s.puzzle;
      const secs = Math.round((s.escapedAt - s.startedAt) / 1000);
      const tricks = Math.min(TRICKS.length, Math.floor(secs / 60 / TRICK_MINUTES) + 1);
      const n = p.hintCount;
      return {
        title: 'Ta-da!',
        lines: [
          'The silk comes off, and there you all are in the golden cage. 1,200 people on their feet.',
          { text: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, stat: true },
          p.jokes ? `Mirabel ran out of tricks and had to tell ${p.jokes} joke${p.jokes === 1 ? '' : 's'}. The audience thought it was part of the act.` : `Mirabel needed ${tricks} of her ${TRICKS.length} tricks to cover for you.`,
          p.wrong ? `${p.wrong} empty cage${p.wrong === 1 ? '' : 's'} first. "A little TOO vanished!"` : 'Not one empty cage. Henri would be proud.',
          n ? `${n} note${n === 1 ? '' : 's'} from Henri` : 'No notes from Henri: hic!',
          names() ? `The volunteers: ${names()}` : '',
          'Mirabel takes her bow with you, and slips you each a gold star. "Same time tomorrow, darlings?"',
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
void GEAR; void REVOLVE; void WINGS; void PROPS; void MARK; void drawPage; void drawPlaybill;
