// Dead Heat, the players' side: draws the Hotel Corvina from the room state, turns aiming and E
// into actions for the host (rules.js), and opens the close-up panels: the statements you hold
// (the casebook, B), the things in Room 104 you can dust, the print cards, the darkroom trays,
// the typewriter ribbon, the safe's boxes and the report for Lt. Ruiz. The design is
// design/maps/09-dead-heat.md.
import * as THREE from 'three';
import { audio } from '../../audio.js';
import { buildWorld, ROOM, DARK, LOBBY, ALCOVE } from './world.js';
import { registerSounds } from './sounds.js';
import { softSolids } from '../../drop.js';
import { drawPrint, drawCard, drawRibbon, drawPhoto, drawThermometer, drawClock, iceText, drawCorkboard } from './textures.js';
import {
  SUSPECTS, WEAPONS, TIMES, ANSWER, STATEMENTS, SURFACES, PRINT_CARDS, CARD_ORDER, DOCS, PHOTOS, RIBBON, DEV_CHOICES, STOP_CHOICES,
  FIX_CHOICES, FILM, SAFE_BOX, ICE_MINUTES, hintPuzzle, minutesText, nameOf,
} from './data.js';
import { availableHints, statementsOf, iceLeft, createPuzzle } from './rules.js';
import { INTRO } from './intro.js';

const START_MINUTES = 2 * 60 + 50; // the hotel's clocks say ten to three when the ice starts melting

const REASONS = {
  'no-brush': 'You need a brush and powder: the house detective\'s kit is on his desk, in the office behind the front desk.',
  'have-brush': 'You already have a brush.',
  'not-dusted': 'Dust it first.',
  'no-match': 'You hold the lift up against that card. The ridges don\'t line up.',
  'no-key': 'Locked. The key rack behind the front desk says the darkroom key was lent to Room 104.',
  'already-open': 'It\'s already open.',
  locked: 'The darkroom is locked.',
  'no-film': 'You need film to develop. Whitaker\'s camera is on his desk in 104.',
  'already-developed': 'The photographs are already hanging up to dry.',
  'bad-times': 'Set all three times first.',
  'no-ticket': 'Each box needs its claim ticket. You haven\'t got one.',
  'wrong-box': 'The clerk\'s rule: a box opens for its own ticket only. That isn\'t the number on the ticket.',
  incomplete: 'Ruiz needs all three: who, with what, and when.',
  finished: 'The case is closed.',
  'no-hint': 'The notebook has nothing more on that.',
};
const DESCRIBE = {
  glass: 'A champagne glass on the stand, a half-moon of lipstick on the rim. Its twin is clean and dry: never used.',
  bottle: 'A bottle of champagne, the \'42, standing in the melted ice. The foil isn\'t even broken.',
  pick: 'An ice pick lying across the top of the bucket. Little chips of ice melted round it hours ago.',
  knob: 'The inside doorknob of Room 104.',
  revolver: null, pills: null, lamp: null, // these have their own documents
};
const SURFACE_DOC = { revolver: 'revolver', pills: 'pills', lamp: 'lamp' };

export function createMap(ctx) {
  registerSounds(audio);
  const { root, interactables, m } = buildWorld();
  const camera = ctx.camera;

  // ---------- Light ----------
  const hemi = new THREE.HemisphereLight('#d8d8d8', '#3a3a3a', 0.75);
  root.add(hemi);

  // ---------- State ----------
  let state = null;
  let lastPuzzle = null;
  let panelRefresh = null;
  let ended = 0;
  let clockShown = -1;
  const loops = [];
  const P = () => state?.puzzle;
  const me = () => ctx.selfId();
  const hasBrush = () => Boolean(P()?.brushes.includes(me()));
  const play = (name, where, opts = {}) => audio.play(name, { position: where ? (Array.isArray(where) ? where : where.getWorldPosition(new THREE.Vector3()).toArray()) : undefined, ...opts });
  const hostNow = () => ctx.hostNow?.() ?? Date.now();
  const names = () => (state?.players ?? []).map((pl) => pl.name).join(', ');
  // The hotel's time: ten to three when the ice starts, then real minutes
  const hotelMinutes = () => START_MINUTES + (state?.startedAt ? Math.floor((hostNow() - state.startedAt) / 60000) : 0);
  const hotelTime = () => { const t = hotelMinutes() % (24 * 60), h = Math.floor(t / 60), mm = t % 60; return `${h % 12 || 12}:${String(mm).padStart(2, '0')} a.m.`; };

  // Before any room state (behind the lobby): the hotel as it starts
  draw(createPuzzle(), true);

  // ---------- Drawing the state ----------
  function apply(next) {
    state = next;
    const p = next.puzzle, q = lastPuzzle;
    lastPuzzle = JSON.parse(JSON.stringify(p));
    draw(p, !q, q);
    if (q) stateSounds(q, p);
    if (p.won && !q?.won) ended = q ? 0.0001 : 30;
    syncLoops();
    panelRefresh?.();
  }
  function draw(p, snap, q) {
    for (const [id, d] of Object.entries(m.dust)) d.visible = Boolean(p.dusted[id]);
    m.brushes.forEach((b, i) => { b.visible = i >= p.brushes.length; });
    m.photos.visible = p.developed;
    if (!p.darkroom || !q?.darkroom) m.darkLeaf.userData.collider = !p.darkroom; // (open, it turns solid again once it stops: see update)
    if (snap) {
      m.boxDoors[SAFE_BOX].rotation.y = p.box ? -1.6 : 0;
      m.darkDoor.rotation.y = p.darkroom ? 1.5 : 0;
    }
    if (!q || q.darkroom !== p.darkroom) ctx.emit?.('colliders-changed');
  }

  function stateSounds(q, p) {
    if (!q.darkroom && p.darkroom) play('dh-key', m.darkDoor);
    if (!q.box && p.box) play('dh-drawer', m.boxDoors[SAFE_BOX]);
    if (!q.developed && p.developed) play('dh-found', null, { volume: 0.6 });
    if (p.brushes.length > q.brushes.length) play('dh-drawer', m.brushes[0], { volume: 0.4, rate: 1.4 });
  }

  // Ongoing sounds: the city at night, the fans, the ice machine's hum
  function syncLoops() {
    if (loops.length) return;
    loops.push(audio.emitter('dh-night', { volume: 0.35 }));
    for (const f of m.fans) loops.push(audio.emitter('dh-fan', { position: f.getWorldPosition(new THREE.Vector3()).toArray(), volume: 0.45, refDistance: 1.5, maxDistance: 9 }));
    loops.push(audio.emitter('dh-hum', { position: [(ALCOVE.x0 + ALCOVE.x1) / 2, 0.8, (ALCOVE.z0 + ALCOVE.z1) / 2], volume: 0.5, refDistance: 1, maxDistance: 8 }));
  }
  function stopLoops() { for (const l of loops) l?.stop(); loops.length = 0; }

  // ---------- Every frame ----------
  const damp = (cur, target, rate, dt) => cur + (target - cur) * Math.min(1, dt * rate);
  function update(dt, s) {
    for (const f of m.fans) f.rotation.y += dt * 4.2;
    m.ruizModel.update(dt); // he breathes and blinks
    const p = s?.puzzle;
    if (!p) return;
    // the darkroom door swings open; box 23's little door opens
    m.darkDoor.rotation.y = damp(m.darkDoor.rotation.y, p.darkroom ? 1.5 : 0, 3, dt);
    if (p.darkroom && m.darkDoor.rotation.y > 1.48) softSolids([m.darkLeaf], () => ctx.emit?.('colliders-changed'));
    m.boxDoors[SAFE_BOX].rotation.y = damp(m.boxDoors[SAFE_BOX].rotation.y, p.box ? -1.6 : 0, 4, dt);
    // the ice in the bar's bucket melts away
    const left = iceLeft(s, hostNow());
    const k = left == null ? 1 : left / ICE_MINUTES;
    m.ice.scale.set(0.6 + 0.4 * k, Math.max(0.02, k), 0.6 + 0.4 * k);
    m.ice.visible = k > 0.01;
    // the corridor clock keeps the hotel's time
    const mins = hotelMinutes();
    if (mins !== clockShown) { clockShown = mins; redrawClock(Math.floor(mins / 60) % 12, mins % 60); }
    if (ended) ended += dt;
  }
  function redrawClock(hh, mm) {
    const c = m.clockTex.userData.canvas;
    drawClock(c.getContext('2d'), c.width, c.height, hh, mm, { cage: true });
    m.clockTex.needsUpdate = true;
  }

  // ---------- What the crosshair says ----------
  function prompt(obj) {
    const p = P();
    if (!p) return '';
    const u = obj.userData;
    switch (u.id) {
      case 'ruiz': return 'E · Lt. Ruiz';
      case 'note': return 'E · Read the note from Lt. Ruiz';
      case 'register': return 'E · Read the hotel register';
      case 'service': return 'E · Read the room-service log';
      case 'keys': return 'E · Look at the key rack';
      case 'boxes': return u.box === SAFE_BOX && p.box ? 'Box 23 · open' : u.box === SAFE_BOX && p.jacket ? 'E · Open box 23 with the claim ticket' : `E · The guests' valuables · box ${u.box}`;
      case 'bucket': return 'E · The bar\'s ice bucket';
      case 'front-door': return 'The front doors · police outside';
      case 'kit': return hasBrush() ? 'The powder kit' : 'E · Take a brush from the powder kit';
      case 'notebook': return 'E · The house detective\'s notebook (hunches)';
      case 'typewriter': return 'E · Type your report for Lt. Ruiz';
      case 'cork': return 'E · Look at the print cards';
      case 'door': return `Room ${u.room}`;
      case 'ice': return 'E · The ice machine';
      case 'cclock': return 'E · The corridor clock';
      case 'alley': return 'The alley door';
      case 'surface': {
        const s = SURFACES[u.surface];
        if (p.dusted[u.surface]) return `E · Look at ${s.name}${s.print ? (p.matched[u.surface] ? ' · matched' : ' · a lifted print') : ''}`;
        return hasBrush() ? `E · Look at ${s.name} · dust for prints` : `E · Look at ${s.name}`;
      }
      case 'look': return `E · ${DOCS[u.doc].title}`;
      case 'jacket': return 'E · Search the wardrobe';
      case 'camera': return p.film ? 'Whitaker\'s camera · empty' : 'E · Whitaker\'s camera';
      case 'ribbon': return 'E · Wind through the typewriter ribbon';
      case 'darkroom-door': return p.darkroom ? '' : p.jacket ? 'E · Unlock the darkroom' : 'The darkroom · locked';
      case 'trays': return p.developed ? 'The trays' : 'E · Develop the film';
      case 'chart': return 'E · Read the chart';
      case 'thermometer': return 'E · Read the thermometer';
      case 'line': return 'E · Look at the photographs';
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
      if (res.reason === 'wrong-report') {
        play('dh-tear', null, { volume: 0.8 });
        return ctx.toast(mine ? 'Ruiz reads it, sighs, and tears it in half. "This wouldn\'t get past a night court judge." He won\'t read another for a minute.' : `${who ?? 'Someone'} sent Ruiz a report. He tore it in half. He won't read another for a minute.`, 7000);
      }
      if (['no-match', 'match-wait'].includes(res.reason)) {
        if (res.reason === 'no-match') play('dh-wrong', null, { volume: 0.4 });
        return mine ? ctx.toast(`The lift smudges when the ridges don't line up. Let the powder settle for ${Math.ceil(res.left / 1000)} seconds before trying another card.`, 5000) : null;
      }
      if (['over', 'under', 'milky'].includes(res.reason)) {
        play('dh-wrong', null, { volume: 0.5 });
        const how = { over: 'The negatives come out nearly black: overdeveloped.', under: 'The negatives come out thin and gray: nothing you could print. Underdeveloped.', milky: 'The prints come up, then go milky as you watch: not fixed long enough.' }[res.reason];
        return mine ? ctx.toast(`${how} You load the spare roll: give it ${Math.round(res.left / 1000)} seconds.`, 7000) : null;
      }
      if (!mine) return;
      if (res.reason === 'torn-up') return ctx.toast(`Ruiz is still fanning himself with the last one. Give him ${Math.ceil(res.left / 1000)} seconds.`);
      if (res.reason === 'reloading') return ctx.toast(`Still loading the spare roll: ${Math.ceil(res.left / 1000)} seconds.`);
      ctx.toast(REASONS[res.reason] ?? 'That didn\'t work.', 5000);
      if (res.reason === 'wrong-box') play('dh-wrong', null, { volume: 0.4 });
      return;
    }
    switch (action) {
      case 'brush': if (mine) ctx.toast('You take a squirrel-hair brush and a jar of gray powder from the kit.', 3500); break;
      case 'dust': play('dh-brush', null, { volume: mine ? 0.7 : 0.3 }); break;
      case 'match': if (res.fresh) { play('dh-found', null, { volume: 0.4 }); if (!mine) ctx.toast(`${who ?? 'Someone'} matched the print on ${SURFACES[payload.surface].name}: ${PRINT_CARDS[res.who].name}.`, 5000); } break;
      case 'unlock': if (mine) ctx.toast('The darkroom key turns. Mind the light.', 3500); else ctx.toast(`${who ?? 'Someone'} unlocked the darkroom.`, 3500); break;
      case 'develop': ctx.toast(mine ? 'Developer, stop, fixer: four pictures come up out of nothing. You hang them on the line.' : `${who ?? 'Someone'} developed Whitaker's film. The photos are on the line in the darkroom.`, 6000); break;
      case 'box': if (res.fresh) { ctx.toast(mine ? 'The ticket matches: box 23 opens. Inside, a little black ledger.' : `${who ?? 'Someone'} opened box 23 in the hotel safe.`, 5000); } break;
      case 'jacket':
        if (mine && res.fresh) ctx.toast('You found the darkroom key and claim ticket 23. The darkroom is at the end of the hall; box 23 is behind the front desk.', 6500);
        else if (!mine && res.fresh) ctx.toast(`${who ?? 'Someone'} found the darkroom key and claim ticket 23.`, 4500);
        break;
      case 'film': if (!mine && res.fresh) ctx.toast(`${who ?? 'Someone'} took the film out of Whitaker's camera.`, 4500); break;
      case 'hint': {
        const h = hintPuzzle(res.puzzle);
        if (!mine && h) ctx.toast(`Hunch · ${h.name}: ${h.hints[res.level - 1]}`, 9000);
        play('dh-hint', null, { volume: 0.5 });
        break;
      }
      case 'report': play('dh-stamp', null, { volume: 0.9 }); break;
    }
  }
  const whoName = (id) => state?.players?.find((pl) => pl.id === id)?.name;

  function interact(obj) {
    const p = P();
    if (!p) return;
    const u = obj.userData;
    switch (u.id) {
      case 'ruiz': return ctx.toast(ruizSays(p), 7000);
      case 'note': return readDoc('ruiz');
      case 'register': return readDoc('register');
      case 'service': return readDoc('service');
      case 'keys': return readDoc('keys');
      case 'boxes': {
        if (u.box === SAFE_BOX && p.box) return readDoc('ledger');
        play('dh-key', obj, { volume: 0.3, rate: 1.4 });
        return act('box', { box: u.box }).then((r) => { if (r?.ok) setTimeout(() => readDoc('ledger'), 500); });
      }
      case 'bucket': {
        play('dh-ice', obj, { volume: 0.6 });
        const left = iceLeft(state, hostNow());
        if (left == null) return ctx.toast('A silver bucket of ice on the bar. The manager is pouring cold drinks on the house until it runs out.');
        return ctx.toast(left > 0 ? `About ${Math.ceil(left)} minutes of ice left. When it's gone, the guests walk out into the heat.` : 'The bucket is just water now. The guests have gone home; Ruiz will have to pick your culprit up in the morning.', 5000);
      }
      case 'front-door': return ctx.toast('Locked, with police tape across. Ruiz\'s car is at the curb outside, a patrolman asleep in it.');
      case 'kit': if (hasBrush()) return ctx.toast('A leather case of jars and brushes. You already have a brush.'); return act('brush');
      case 'notebook': return openHints();
      case 'typewriter': return openReport();
      case 'cork': return openCork();
      case 'door': play('dh-key', obj, { volume: 0.25, rate: 0.7 }); return ctx.toast(`Room ${u.room}. Locked.${u.room === 102 || u.room === 106 ? ' A DO NOT DISTURB card on the knob.' : ''} Its guest is in the bar with Ruiz.`);
      case 'ice': return readDoc('ice');
      case 'cclock': return ctx.toast(`An electric clock in a wire cage above the ice machine. It says ${hotelTime()}`);
      case 'alley': return ctx.toast('The alley door. Taped shut by the police: they\'ve been over the alley already. It\'s how you\'d leave without passing the front desk.', 5000);
      case 'surface': return openSurface(u.surface);
      case 'look': return readDoc(u.doc);
      case 'jacket': play('dh-drawer', obj, { volume: 0.5 }); return act('jacket').then((r) => { if (r?.ok) readDoc('jacket'); });
      case 'camera': return act('film').then((r) => { if (r?.ok) readDoc('camera'); });
      case 'ribbon': return openRibbon();
      case 'darkroom-door':
        if (p.darkroom) return;
        return act('unlock');
      case 'trays': return p.developed ? openPhotos() : openDevelop();
      case 'chart': return readDoc('chart');
      case 'thermometer': return readDoc('thermometer', (b) => b.prepend(canvas(100, 330, drawThermometer, 'max-width:90px')));
      case 'line': return openPhotos();
    }
  }

  function ruizSays(p) {
    if (p.won) return 'Ruiz has his hat on. "Nice work. I\'ll be at 102 if anybody wants me."';
    const now = hostNow();
    if (now < p.tornUntil) return `Ruiz is fanning himself with the halves of your last report. "Give me ${Math.ceil((p.tornUntil - now) / 1000)} seconds and something that holds water."`;
    const left = iceLeft(state, now);
    if (left === 0) return '"They\'ve gone home, the lot of them. Type it up anyway: I can knock on doors in the morning."';
    if (!state?.startedAt) return '"Waiting on your partner? I can wait. The ice can\'t."';
    return '"Who, with what, and when. Type it up on the house dick\'s machine in the office and I\'ll read it. And don\'t touch anything in 104 without powder on your brush."';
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
    const c = h('canvas', { width: w, height: hh, style: `width:auto;max-width:100%;max-height:50vh;margin:0 auto;display:block;box-shadow:0 3px 10px rgba(0,0,0,0.35);${style}` });
    const g = c.getContext('2d');
    c.redraw = (...args) => drawFn(g, w, hh, ...args);
    c.redraw();
    document.fonts?.ready.then(() => c.redraw());
    return c;
  };
  const btn = (text, onClick, cls = '') => h('button', { type: 'button', class: cls, textContent: text, on: { click: onClick } });
  const paper = (lines) => h('div', { class: 'paper', textContent: lines.join('\n\n') });

  function readDoc(doc, extra) {
    const d = DOCS[doc];
    play('dh-paper', null, { volume: 0.4 });
    if (!P().seen.includes(doc)) act('read', { doc });
    open(d.title, (b) => { b.append(paper(d.lines)); extra?.(b); }, { wide: d.lines.join('').length > 700 });
  }

  // Something in Room 104: what it is, the powder, the lift and whose it is
  function openSurface(id) {
    const s = SURFACES[id];
    const doc = SURFACE_DOC[id];
    if (doc && !P().seen.includes(doc)) act('read', { doc });
    open(s.name[0].toUpperCase() + s.name.slice(1), (b) => {
      const body = h('div');
      b.append(body);
      const draw = () => {
        const p = P();
        const kids = [paper(doc ? DOCS[doc].lines : [DESCRIBE[id]])];
        if (!p.dusted[id]) {
          kids.push(hasBrush()
            ? btn('Dust it for prints', () => act('dust', { surface: id }), 'primary')
            : h('p', { class: 'note', textContent: 'To dust it you need a brush and powder from the house detective\'s kit (the office, behind the front desk).' }));
        } else {
          kids.push(h('p', { textContent: s.found }));
          if (s.print) {
            kids.push(canvas(300, 300, (g, w, hh) => drawPrint(g, w, hh, { who: s.print, turn: s.turn, lift: true, seed: id.length * 7 }), 'max-width:240px'));
            if (p.matched[id]) kids.push(h('p', { class: 'big', textContent: PRINT_CARDS[p.matched[id]].name }));
            else {
              const wait = Math.max(0, p.matchUntil - hostNow());
              kids.push(h('p', { class: wait ? 'status' : 'note', textContent: wait
                ? `The powder is settling after a bad comparison. Try again in ${Math.ceil(wait / 1000)} seconds.`
                : 'The lift is partial and turned. Compare it with the print cards on the office corkboard (pattern, which way a loop opens, how fine the ridges are, scars). Whose is it?' }));
              kids.push(h('div', { style: 'display:flex;flex-wrap:wrap;gap:4px;justify-content:center' },
                CARD_ORDER.map((who) => {
                  const choice = btn(PRINT_CARDS[who].name, () => act('match', { surface: id, who }));
                  choice.disabled = wait > 0;
                  return choice;
                })));
              if (wait) setTimeout(() => { if (document.body.contains(body)) draw(); }, wait);
            }
          }
        }
        body.replaceChildren(...kids);
      };
      draw();
      panelRefresh = draw;
    }, { wide: true });
  }

  function openCork() {
    play('dh-paper', null, { volume: 0.3 });
    open('The print cards', (b) => {
      b.append(h('p', { class: 'note', textContent: 'The house detective printed everybody tonight before Ruiz arrived, and the hospital sent Whitaker\'s.' }));
      b.append(h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px;justify-content:center' },
        CARD_ORDER.map((who) => canvas(200, 290, (g, w, hh) => drawCard(g, w, hh, who), 'max-width:140px;margin:0'))));
    }, { wide: true });
    void drawCorkboard;
  }

  function openRibbon() {
    play('dh-paper', null, { volume: 0.3 });
    if (!P().seen.includes('ribbon')) act('read', { doc: 'ribbon' });
    const COUNT = 16;
    open('The typewriter ribbon', (b) => {
      let from = 0;
      const c = canvas(900, 140, (g, w, hh) => drawRibbon(g, w, hh, from, COUNT), 'max-height:none');
      const slider = h('input', { type: 'range', min: 0, max: RIBBON.length - COUNT, value: 0, style: 'width:100%' });
      const reel = ctx.draft('ribbon', { from: 0 }, () => { from = reel.v.from; c.redraw(); });
      reel.bind(slider, 'from');
      if ((from = reel.v.from)) c.redraw();
      b.append(paper(DOCS.ribbon.lines), c, slider, h('p', { class: 'note', textContent: 'Drag to wind the ribbon through. Every letter is there, in order: where do the words break?' }));
    }, { wide: true, onKey: (e) => { if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') return true; return false; } });
  }

  function openDevelop() {
    const p = P();
    if (!p.film) return ctx.toast(REASONS['no-film'], 5000);
    play('dh-slosh', m.trays[1], { volume: 0.4 });
    let draw = () => {};
    const trays = ctx.draft('trays', { dev: null, stop: null, fix: null }, () => draw());
    open('Developing the film', (b) => {
      b.append(h('p', { textContent: `The film from Whitaker's camera: ${FILM}. Three trays under the red safelight, left to right: the developer, the stop bath, the fixer. Set how long the film stays in each.` }));
      const rows = h('div');
      const status = h('p', { class: 'status' });
      const row = (key, label, choices) => h('div', { style: 'display:flex;flex-wrap:wrap;gap:4px;align-items:center;justify-content:center;margin:6px 0' },
        h('b', { textContent: label, style: 'min-width:110px' }),
        choices.map((v) => btn(minutesText(v), () => { trays.set({ [key]: v }); play('dh-paper', null, { volume: 0.15, rate: 2 }); }, trays.v[key] === v ? 'primary' : '')));
      draw = () => {
        rows.replaceChildren(row('dev', 'Developer', DEV_CHOICES), row('stop', 'Stop bath', STOP_CHOICES), row('fix', 'Fixer', FIX_CHOICES));
        const left = P().reloadUntil - hostNow();
        status.textContent = left > 0 ? `Loading the spare roll: ${Math.ceil(left / 1000)} seconds.` : '';
      };
      draw();
      const tick = setInterval(() => { if (!document.body.contains(status)) return clearInterval(tick); const left = P().reloadUntil - hostNow(); status.textContent = left > 0 ? `Loading the spare roll: ${Math.ceil(left / 1000)} seconds.` : ''; }, 500);
      b.append(rows, status, btn('Develop', () => {
        const set = trays.v;
        if (set.dev == null || set.stop == null || set.fix == null) return ctx.toast(REASONS['bad-times']);
        play('dh-slosh', m.trays[1], { volume: 0.8 });
        act('develop', set).then((r) => { if (r?.ok) { ctx.closePanel(); setTimeout(openPhotos, 600); } });
      }, 'primary'));
      b.append(h('p', { class: 'note', textContent: 'The photographer\'s chart is on the wall to your left; the thermometer is clipped to the developer tray.' }));
      panelRefresh = () => { if (P().developed) { ctx.closePanel(); setTimeout(openPhotos, 600); } };
    }, { wide: true });
  }

  function openPhotos() {
    play('dh-paper', null, { volume: 0.3 });
    if (!P().seen.includes('photos') && P().developed) act('read', { doc: 'photos' });
    open('Whitaker\'s photographs', (b) => {
      const grid = h('div', { style: 'display:flex;flex-wrap:wrap;gap:10px;justify-content:center' });
      for (const ph of PHOTOS) {
        grid.append(h('div', { style: 'width:220px;text-align:center' },
          canvas(300, 360, (g, w, hh) => drawPhoto(g, w, hh, ph.id), 'max-width:220px'),
          h('p', { class: 'note', textContent: `${ph.scene} On the back: "${ph.back}"`, style: 'font-size:14px;line-height:1.3' })));
      }
      b.append(grid);
    }, { wide: true });
  }

  function openReport() {
    let draw = () => {};
    const sheet = ctx.draft('report', { suspect: '', weapon: '', time: '' }, () => draw());
    play('dh-type', null, { volume: 0.4 });
    open('Report for Lt. Ruiz', (b) => {
      const body = h('div');
      draw = () => {
        const p = P(), pick = sheet.v;
        if (p.won) {
          body.replaceChildren(paper([`WHO: ${nameOf(SUSPECTS, p.report.suspect)}`, `WITH WHAT: ${nameOf(WEAPONS, p.report.weapon)}`, `WHEN: ${p.report.time}`, 'Ruiz read it twice and put his hat on.']));
          return;
        }
        const col = (label, items, key) => h('div', { style: 'flex:1;min-width:180px' },
          h('b', { textContent: label }),
          h('div', { class: 'list', style: 'max-height:34vh' }, items.map(([id, text]) => btn(text, () => { sheet.set({ [key]: id }); play('dh-type', null, { volume: 0.15, rate: 1.6 }); }, pick[key] === id ? 'on' : ''))));
        const left = p.tornUntil - hostNow();
        body.replaceChildren(
          h('p', { textContent: 'The house detective\'s typewriter. One sheet, one carbon. Ruiz needs all three.' }),
          h('div', { style: 'display:flex;gap:10px;flex-wrap:wrap' },
            col('WHO', SUSPECTS.map((s) => [s.id, s.name]), 'suspect'),
            col('WITH WHAT', WEAPONS.map((w) => [w.id, w.name]), 'weapon'),
            col('WHEN', TIMES.map((t) => [t, t]), 'time')),
          left > 0 ? h('p', { class: 'status', textContent: `Ruiz won't read another for ${Math.ceil(left / 1000)} seconds.` }) : '',
          btn('Type it up and send it to Ruiz', () => {
            if (!pick.suspect || !pick.weapon || !pick.time) return ctx.toast(REASONS.incomplete);
            play('dh-type', null, { volume: 0.8 });
            act('report', pick).then((r) => { if (r?.ok) setTimeout(() => ctx.closePanel(), 900); else draw(); });
          }, 'primary'),
          p.wrong ? h('p', { class: 'note', textContent: `Reports torn up so far: ${p.wrong}.` }) : '');
      };
      draw();
      b.append(body);
      panelRefresh = draw;
    }, { wide: true });
  }

  function openHints() {
    play('dh-hint', null, { volume: 0.4 });
    open('The house detective\'s notebook', (b) => {
      const list = h('div', { class: 'list' });
      const said = ctx.draft('hints', { text: 'Hunches, in a cramped pencil hand. Pick a puzzle: a nudge, then a clue, then the answer. Everybody hears it, and the end card counts them.' }, () => { out.textContent = said.v.text; });
      const out = h('div', { class: 'screen-text', textContent: said.v.text });
      const draw = () => {
        const p = P();
        const ids = [...new Set([...availableHints(p), ...Object.keys(p.hints)])];
        list.replaceChildren(...ids.map((id) => {
          const hp = hintPuzzle(id), used = p.hints[id] ?? 0;
          return h('button', { type: 'button', on: { click: () => act('hint', { puzzle: id }).then((r) => { if (r?.ok) said.set({ text: `${hp.name} · ${r.level}/3\n${hp.hints[r.level - 1]}` }); }) } },
            hp.name, h('small', { textContent: used ? `${used} of 3 hunches seen` : 'No hunches yet' }));
        }));
      };
      draw();
      b.append(out, list);
      panelRefresh = draw;
    });
  }

  // B: the casebook. Your statements (no one else can see them), then everything found
  function openCasebook() {
    const p = P();
    if (!p) return;
    play('dh-paper', null, { volume: 0.4 });
    let page = 'statements';
    open('Casebook', (b) => {
      const tabs = h('div', { style: 'display:flex;flex-wrap:wrap;gap:4px;justify-content:center' });
      const body = h('div');
      const draw = () => {
        const q = P();
        const pages = { statements: 'Your statements', evidence: 'Evidence', prints: 'Prints', photos: 'Photos' };
        tabs.replaceChildren(...Object.entries(pages).map(([k, label]) => btn(label, () => { page = k; draw(); }, page === k ? 'primary' : '')));
        if (page === 'statements') {
          const mine = statementsOf(q, me()).map((id) => STATEMENTS.find((s) => s.id === id));
          const holders = (state?.players ?? []).length;
          body.replaceChildren(
            h('p', { class: 'note', textContent: holders > 1 ? `The sergeant's statements are dealt between the ${holders} of you. Only you can see these ${mine.length}: read them out.` : 'You hold every statement.' }),
            ...mine.map((s) => h('div', { class: 'paper', style: 'margin:6px 0' }, h('b', { textContent: `${s.who}, ${s.role}` }), '\n\n', s.lines.join('\n\n'))));
        } else if (page === 'evidence') {
          const docs = q.seen.filter((d) => DOCS[d]);
          body.replaceChildren(...docs.map((d) => h('details', { style: 'margin:4px 0' }, h('summary', { textContent: DOCS[d].title, style: 'cursor:pointer;font-weight:700' }), paper(DOCS[d].lines))),
            docs.length < Object.keys(DOCS).length ? h('p', { class: 'note', textContent: 'What anybody has read goes in here, for all of you.' }) : '');
        } else if (page === 'prints') {
          const rows = Object.keys(SURFACES).filter((s) => q.dusted[s]).map((s) => {
            const sf = SURFACES[s];
            const text = sf.clean ? 'wiped clean: no prints at all' : sf.smear ? 'smeared: nothing usable' : q.matched[s] ? PRINT_CARDS[q.matched[s]].name : 'a print, not matched yet';
            return h('p', {}, h('b', { textContent: `${sf.name[0].toUpperCase()}${sf.name.slice(1)}: ` }), text);
          });
          body.replaceChildren(...(rows.length ? rows : [h('p', { class: 'note', textContent: 'Nothing dusted yet.' })]));
        } else {
          body.replaceChildren(q.developed
            ? h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px;justify-content:center' }, PHOTOS.map((ph) => h('div', { style: 'width:200px;text-align:center' }, canvas(300, 360, (g, w, hh) => drawPhoto(g, w, hh, ph.id), 'max-width:200px'), h('p', { class: 'note', textContent: `"${ph.back}"`, style: 'font-size:14px' }))))
            : h('p', { class: 'note', textContent: 'No photographs yet. Whitaker\'s camera still has its film in it, and the hotel has a darkroom.' }));
        }
      };
      draw();
      b.append(tabs, body);
      panelRefresh = draw;
    }, { wide: true });
  }

  return {
    root,
    background: '#0c0c0c',
    fog: null,
    bounds: [],
    interactables,
    named: { door: m.darkLeaf },
    lobbyView: { position: [-5.4, 1.75, 13.1], lookAt: [3.5, 1.2, 5.5] },
    intro: INTRO,
    help: 'WASD move · Shift sprint · Space jump · C crouch · E use · B casebook · H hunches · Enter chat · Esc menu',
    apply,
    prompt,
    interact,
    release() {},
    event(msg) { react(msg.action, msg.payload ?? {}, msg.result, false, whoName(msg.id)); },
    update,
    key(e) {
      if (e.code === 'KeyB') { openCasebook(); return true; }
      if (e.code === 'KeyH') { if (P()) openHints(); return true; }
      return false;
    },
    hud(s, now) {
      const p = s.puzzle;
      let status;
      if (p.won) status = 'CASE CLOSED';
      else if (!p.started) status = 'WAITING FOR A SECOND DETECTIVE';
      else {
        const left = iceLeft(s, now ?? hostNow());
        status = left > 0 ? `ICE ${iceText(left)} · ${Math.ceil(left)} MIN · ${hotelTime().toUpperCase()}` : `THE ICE IS GONE · ${hotelTime().toUpperCase()}`;
        const torn = p.tornUntil - (now ?? hostNow());
        if (torn > 0) status += ` · RUIZ READS AGAIN IN ${Math.ceil(torn / 1000)}s`;
      }
      const n = statementsOf(p, me()).length;
      const holding = `${hasBrush() ? 'Brush and powder · ' : ''}<kbd>B</kbd> casebook${n ? ` (${n} statement${n === 1 ? '' : 's'} only you hold)` : ''} · <kbd>H</kbd> hunches`;
      return { status, holding };
    },
    heldBy: (s, id) => m.brushes[s.puzzle.brushes.indexOf(id)],
    playerTag: (pl) => {
      const p = state?.puzzle;
      if (!p) return '';
      const n = statementsOf(p, pl.id).length;
      return `${n ? ` · ${n} statement${n === 1 ? '' : 's'}` : ''}${p.brushes.includes(pl.id) ? ' · brush' : ''}`;
    },
    ending(s) {
      const p = s.puzzle;
      const secs = Math.round((s.escapedAt - s.startedAt) / 1000);
      const iceHeld = secs <= ICE_MINUTES * 60;
      const n = p.hintCount;
      return {
        title: 'Case Closed',
        lines: [
          `${nameOf(SUSPECTS, ANSWER.suspect)}, with ${nameOf(WEAPONS, ANSWER.weapon)}, at ${ANSWER.time}`,
          { text: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, stat: true },
          iceHeld ? 'The ice held. Ruiz walked across the bar and asked the Councilman to finish his drink.' : 'The ice was long gone, and so were the guests. Ruiz knocked on the door of 102 at breakfast.',
          p.wrong ? `${p.wrong} report${p.wrong === 1 ? '' : 's'} torn up first` : 'Ruiz took the first report you sent him',
          p.matchWrong ? `${p.matchWrong} fingerprint comparison${p.matchWrong === 1 ? '' : 's'} smudged the powder` : '',
          n ? `${n} hunch${n === 1 ? '' : 'es'} from the notebook` : 'No hunches: the house dick could learn a thing or two',
          names() ? `Detectives: ${names()}` : '',
          'Lyle Whitaker woke up at St. Vincent\'s with a sore head and a column to write. For once, he left your names out of it.',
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
void ROOM; void DARK; void LOBBY;
