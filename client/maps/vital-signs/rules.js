// Vital Signs (map 13): the rules the host runs. Pure logic, no DOM or Three.js, so every puzzle is
// unit tested (test/vital-signs.test.js). The story and puzzle design are in
// design/maps/13-vital-signs.md; the words and numbers are in data.js.
//
// State (room.puzzle) is plain JSON, sent to everyone after each change:
//   started      the night starts when the second volunteer arrives (Rosa's clock with it)
//   opal         someone has talked to Opal (her supervisor card came down the tube)
//   card         the supervisor card is in the Nightingale; round[bed]: that bed's round is in
//   ward         the round is in: WARD MODE (the X-ray and exam rooms unlock)
//   cuffs[bed]   the wall unit's cuff: { at: mm of mercury, since: host ms the valve opened or null }
//   film         the last X-ray: { toys, at } (developed DEVELOP seconds after at); xrayed: toys seen
//   surgery      { toy, step } the operation on the exam table; operated: toys bandaged
//   pharmacy     unlocked; sealed: the newborn tray is made up
//   holds        { lever: { id, since } | null } someone holding Harold's SQUEEZE lever
//   red[id]      that player picked up air in Harold's lungs; manual: Bertie's tin is found
//   delivery     the delivery room is open; lamp, incubator: switched on
//   items[id]    where each thing is: 'supply', 'tube', 'lucy', 'shelf', 'tray', 'counter',
//                'slot:<n>' (on the X-ray table), 'exam' (on the exam table), 'stand',
//                'p:<player>', 'ground' (with ground[id] = [x, y, z]) or null (used up)
//   won          the baby's on the way; wonMinutes, apartAt: when, and how far apart
import { checkDrop } from '../../drop-rules.js';
import {
  ITEMS, PATIENTS, ROUND_BEDS, PULSE_TOL, BP_TOL, SQUEEZE, CUFF_MAX, BP_REACH, cuffPressure, unitAt,
  SLOTS, inBooth, DEVELOP, KEY_TOY, SURGERY, EXAM_TABLE, RIGHT_TRAY, TRAY_AT, VALVES, VALVE_REACH, PODIUM, CHAMBERS,
  LUNGS_AT, TIN_AT, NIGHTINGALE, STATION_REACH, TELETYPE_AT, SURNAME, cardFor, readCard, CARD_COLS, DELIVERY, DOORS,
  roomAt, chamberAt, apart, HINTS, isSteth, CARD_ROWS,
} from './data.js';
import { INTRO } from './intro.js';

export const info = Object.freeze({
  id: 'vital-signs',
  title: 'Vital Signs',
  look: 'clinic',
  difficulty: 8.5,
  minPlayers: 2,
  maxPlayers: 6,
  minutes: 55,
  intro: INTRO.seconds,
  blurb: 'May, 1961. Fog has rolled over Juniper Hill General, the new Orbit Wing\'s electronic brain has locked every door, and Rosa Delgado\'s baby is coming fast. You\'re the volunteers on your first night shift: take the round\'s pulses and blood pressures, X-ray a teddy, decode the doctor\'s scrawl and walk through a giant heart to get the delivery room ready in time. No medical know-how needed.',
});

export const HOLD_TARGETS = ['lever'];
export const NEAR = 2.6; // meters from your eyes to most things you use
const PODIUM_REACH = 3.4;
// (every reach here is feet to the middle of the thing, a little more than the crosshair can manage)

// Eye positions in the nurses' station, facing north (the Nightingale)
const SPAWNS = [[-2, 0.6], [0, 0.9], [2, 0.6], [-1, 1.7], [1, 1.7], [0, -0.4]].map(([x, z]) => ({ at: [x, 1.6, z], yaw: 0 }));

export function createPuzzle() {
  const items = {};
  for (const [id, it] of Object.entries(ITEMS)) items[id] = it.home;
  return {
    started: false,
    opal: false,
    card: false,
    round: { 1: false, 3: false, 4: false },
    roundTries: 0,
    ward: false,
    cuffs: { 1: null, 3: null, 4: null },
    film: null,
    films: 0,
    xrayed: [],
    surgery: null,
    operated: [],
    surgeryWrong: 0,
    pharmacy: false,
    sealed: false,
    trayTries: 0,
    trayWait: 0, // after a wrong tray, sealing waits until this (host ms)
    holds: { lever: null },
    red: {},
    manual: false,
    delivery: false,
    cardTries: 0,
    lamp: false,
    incubator: false,
    items,
    ground: {},
    won: false,
    wonMinutes: 0,
    apartAt: null,
    hints: {},
    hintCount: 0,
  };
}

export const TRAY_WAIT = 20; // seconds to unpin and lay out the tray again after a wrong try
const fail = (reason, extra) => ({ ok: false, reason, ...extra });
const holder = (id) => `p:${id}`;
export const heldBy = (p, id) => Object.keys(p.items).find((k) => p.items[k] === holder(id)) ?? null;
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const r2 = (n) => Math.round(n * 100) / 100;
export const slotOf = (p, n) => Object.keys(p.items).find((k) => p.items[k] === `slot:${n}`) ?? null;
export const onTable = (p) => SLOTS.map((_, n) => slotOf(p, n)).filter(Boolean);
export const inTray = (p) => Object.keys(p.items).filter((k) => p.items[k] === 'tray');
export const squeezing = (p) => Boolean(p.holds.lever);
export const readyParts = (p) => ({ lamp: p.lamp, incubator: p.incubator, tray: p.items.tray === 'stand' });

export function elapsedMinutes(room, now) {
  return room.startedAt ? Math.max(0, (now - room.startedAt) / 60000) : 0;
}
// Is a door open right now?
export function doorOpen(p, k) {
  const lock = DOORS[k].lock;
  if (!lock) return true;
  if (lock === 'ward') return p.ward;
  if (lock === 'key') return p.pharmacy;
  if (lock === 'card') return p.delivery;
  return p.won; // the labor room opens when Opal wheels Rosa across
}

// Which puzzles Opal can help with right now
export function availableHints(p) {
  const open = {
    lockout: !p.card,
    round: p.card && !p.ward,
    toys: p.ward && !p.pharmacy,
    tray: p.pharmacy && !p.sealed,
    heart: !p.manual,
    card: p.ward && !p.delivery,
    ready: p.delivery && !p.won,
  };
  return HINTS.filter((h) => open[h.id]).map((h) => h.id);
}

// ---------- Joining and leaving ----------
export function spawn(room, player) {
  const others = [...room.players.values()].filter((o) => o.id !== player.id).length;
  const s = SPAWNS[others % SPAWNS.length];
  player.rotationY = s.yaw;
  return [...s.at];
}
export function onJoin(room, player, now = Date.now()) {
  const p = room.puzzle;
  if (!p.started && room.players.size >= info.minPlayers) {
    p.started = true;
    room.startedAt = now;
  }
}
// A leaving volunteer puts down what they carry and lets go of Harold's lever
export function onLeave(room, id, player) {
  const p = room.puzzle;
  const pos = player?.position ?? [0, 1.6, 4];
  for (const [item, where] of Object.entries(p.items)) {
    if (where !== holder(id)) continue;
    p.items[item] = 'ground';
    p.ground[item] = groundAt(pos);
  }
  if (p.holds.lever?.id === id) p.holds.lever = null;
  delete p.red[id];
}
const groundAt = (eye) => [r2(eye[0]), 0, r2(eye[2])];

// ---------- Actions ----------
export function act(room, id, action, payload = {}, now = Date.now()) {
  const p = room.puzzle;
  if (p.won && action !== 'hint') return fail('finished');
  const me = room.players.get(id);
  const pos = me?.position;
  const where = pos ? roomAt(pos) : null;
  const far = (at, reach = NEAR) => Boolean(pos) && flat(pos, at) > reach;
  const carrying = heldBy(p, id);
  const atComputer = !pos || where === 'station' || flat(pos, NIGHTINGALE) <= STATION_REACH || flat(pos, TELETYPE_AT) <= 3.1;
  const inDelivery = !pos || where === 'delivery' || flat(pos, DELIVERY.ready) <= 3.2; // (the switches by the door work from the doorway too)
  switch (action) {
    // ----- 1 · Lockout: Opal's card down the tube, into the Nightingale -----
    case 'intercom': {
      if (p.opal) return { ok: true };
      p.opal = true;
      p.items.supcard = 'tube';
      return { ok: true, fresh: true };
    }
    case 'insert': {
      if (p.card) return { ok: true };
      if (carrying !== 'supcard') return fail('no-card');
      if (!atComputer) return fail('too-far');
      p.card = true;
      p.items.supcard = null;
      return { ok: true, fresh: true };
    }

    // ----- 2 · The round -----
    case 'pump': case 'bp-valve': {
      const bed = Number(payload.bed);
      if (!ROUND_BEDS.includes(bed)) return fail('no-such-bed');
      if (far(unitAt(bed), BP_REACH)) return fail('too-far');
      const c = p.cuffs[bed];
      const at = cuffPressure(c, now);
      if (action === 'pump') {
        p.cuffs[bed] = { at: Math.min(CUFF_MAX, Math.round(at) + SQUEEZE), since: null };
        return { ok: true, at: p.cuffs[bed].at };
      }
      if (!c || at <= 0) return fail('flat');
      p.cuffs[bed] = c.since == null ? { at, since: now } : { at: Math.round(at), since: null };
      return { ok: true, open: p.cuffs[bed].since != null };
    }
    case 'round': {
      if (!p.card) return fail('lockout');
      if (!atComputer) return fail('too-far');
      const bed = Number(payload.bed);
      const pt = PATIENTS[bed];
      if (!pt || !ROUND_BEDS.includes(bed)) return fail('no-such-bed');
      const pulse = Number(payload.pulse), sys = Number(payload.sys), dia = Number(payload.dia);
      if (![pulse, sys, dia].every(Number.isFinite)) return fail('incomplete');
      const good = { pulse: Math.abs(pulse - pt.pulse) <= PULSE_TOL, bp: Math.abs(sys - pt.sys) <= BP_TOL && Math.abs(dia - pt.dia) <= BP_TOL };
      if (!good.pulse || !good.bp) { p.roundTries++; return fail('off', { changed: true, bed, good }); }
      p.round[bed] = true;
      const fresh = !p.ward && ROUND_BEDS.every((b) => p.round[b]);
      if (fresh) {
        p.ward = true;
        for (const b of ROUND_BEDS) p.cuffs[b] = null;
      }
      return { ok: true, bed, ward: fresh };
    }

    // ----- Carrying things (one each) -----
    case 'take': {
      const item = String(payload.item);
      if (!(item in p.items)) return fail('no-such-item');
      if (carrying) return fail('hands-full', { carrying });
      const at = String(p.items[item]);
      if (!['supply', 'tube', 'lucy', 'shelf', 'tray', 'counter', 'exam', 'ground'].includes(at) && !at.startsWith('slot:')) return fail('cant-take');
      if (at === 'shelf' || at === 'tray' || at === 'counter') { if (!p.pharmacy) return fail('locked'); }
      if (at === 'tray' && p.sealed) return fail('sealed');
      if (at === 'exam' && p.surgery?.toy === item && p.surgery.step < SURGERY.length) return fail('mid-surgery');
      if (at === 'exam' && item === 'key' && p.surgery?.toy === KEY_TOY && p.surgery.step < 2) return fail('cant-take');
      p.items[item] = holder(id);
      delete p.ground[item];
      if (p.surgery?.toy === item) p.surgery = null;
      return { ok: true, item };
    }
    case 'drop': {
      if (!carrying) return fail('empty-handed');
      p.items[carrying] = 'ground';
      p.ground[carrying] = checkDrop(payload.at, pos) ?? groundAt(pos ?? [0, 1.6, 4]);
      return { ok: true, item: carrying };
    }

    // ----- 3 · Lucy's patients: the X-ray and the operation -----
    case 'place': {
      if (!carrying || !ITEMS[carrying].toy) return fail('no-patient');
      if (where && where !== 'xray') return fail('too-far');
      const n = Number.isInteger(payload.slot) && !slotOf(p, payload.slot) ? payload.slot : SLOTS.findIndex((_, k) => !slotOf(p, k));
      if (n < 0 || n >= SLOTS.length) return fail('table-full');
      p.items[carrying] = `slot:${n}`;
      return { ok: true, item: carrying, slot: n };
    }
    case 'expose': {
      if (!p.ward) return fail('locked');
      if (pos && !inBooth(pos)) return fail('not-in-booth');
      const toys = onTable(p);
      if (!toys.length) return fail('empty-table');
      if (p.film && now - p.film.at < DEVELOP * 1000) return fail('developing');
      for (const [oid, o] of room.players) {
        if (oid === id || !o.position) continue;
        if (roomAt(o.position) === 'xray' && !inBooth(o.position)) return fail('not-clear', { who: o.name ?? oid });
      }
      p.film = { toys, at: now };
      p.films++;
      for (const t of toys) if (!p.xrayed.includes(t)) p.xrayed.push(t);
      return { ok: true, toys };
    }
    case 'lay': {
      if (!carrying || !ITEMS[carrying].toy) return fail('no-patient');
      if (far(EXAM_TABLE, 4.6)) return fail('too-far');
      if (Object.keys(p.items).some((k) => ITEMS[k].toy && p.items[k] === 'exam')) return fail('table-full');
      p.items[carrying] = 'exam';
      p.surgery = null;
      return { ok: true, item: carrying };
    }
    case 'operate': {
      const toy = Object.keys(p.items).find((k) => ITEMS[k].toy && p.items[k] === 'exam');
      if (!toy) return fail('no-patient');
      if (far(EXAM_TABLE, 4.6)) return fail('too-far');
      if (!p.xrayed.includes(toy)) return fail('no-xray');
      const tool = String(payload.tool);
      if (!SURGERY.includes(tool)) return fail('no-such-tool');
      if (p.operated.includes(toy)) return fail('done');
      const step = p.surgery?.toy === toy ? p.surgery.step : 0;
      if (SURGERY[step] !== tool) { p.surgeryWrong++; return fail('wrong-tool', { changed: true, step, tool }); }
      p.surgery = { toy, step: step + 1 };
      const found = tool === 'forceps' && toy === KEY_TOY && p.items.key == null;
      if (found) p.items.key = 'exam';
      if (step + 1 === SURGERY.length) { p.operated.push(toy); p.surgery = null; }
      return { ok: true, toy, tool, found, done: step + 1 === SURGERY.length };
    }

    // ----- 4 · The pharmacy and the newborn tray -----
    case 'unlock': {
      if (p.pharmacy) return { ok: true };
      if (carrying !== 'key') return fail('no-key');
      if (pos && Math.hypot(pos[0] - DOORS.pharmacy.at, pos[2] - (DOORS.pharmacy.a + DOORS.pharmacy.b) / 2) > 3.4) return fail('too-far');
      p.pharmacy = true;
      p.items.key = null; // it stays in the lock
      return { ok: true, fresh: true };
    }
    case 'tray-add': {
      if (!p.pharmacy) return fail('locked');
      if (p.sealed) return fail('sealed');
      if (!carrying || !ITEMS[carrying].bottle) return fail('no-bottle');
      if (far(TRAY_AT, 3.3)) return fail('too-far');
      p.items[carrying] = 'tray';
      return { ok: true, item: carrying };
    }
    case 'seal': {
      if (p.sealed) return { ok: true };
      if (far(TRAY_AT, 3.3)) return fail('too-far');
      if (now < p.trayWait) return fail('tray-wait', { left: p.trayWait - now });
      const on = inTray(p);
      const right = on.filter((k) => RIGHT_TRAY.includes(k)).length;
      if (right !== RIGHT_TRAY.length || on.length !== RIGHT_TRAY.length) {
        p.trayTries++;
        p.trayWait = now + TRAY_WAIT * 1000;
        return fail('tray-wrong', { changed: true, count: on.length, left: TRAY_WAIT * 1000 });
      }
      p.sealed = true;
      for (const k of on) p.items[k] = null;
      p.items.tray = 'counter';
      return { ok: true, fresh: true };
    }

    // ----- 5 · Harold the Heart -----
    case 'hold-start': {
      if (payload.target !== 'lever') return fail('bad-target');
      if (far(PODIUM, PODIUM_REACH)) return fail('too-far');
      if (p.holds.lever && p.holds.lever.id !== id) return fail('someone-else');
      p.holds.lever = { id, since: now };
      return { ok: true };
    }
    case 'hold-end': {
      if (p.holds.lever?.id !== id) return fail('not-holding');
      p.holds.lever = null;
      return { ok: true };
    }
    case 'flap': {
      const k = String(payload.valve);
      const v = VALVES[k];
      if (!v) return fail('no-such-valve');
      if (pos && (chamberAt(pos) !== v.from || flat(pos, v.at) > VALVE_REACH)) return fail('too-far');
      const phase = squeezing(p) ? 'squeeze' : 'relax';
      if (phase !== v.open) return fail('shut', { phase });
      if (v.red && !p.red[id]) return fail('blue');
      if (k === 'aortic') delete p.red[id];
      return { ok: true, valve: k, to: v.to };
    }
    case 'breathe': {
      if (pos && (chamberAt(pos) !== 'lungs' || flat(pos, LUNGS_AT) > 4)) return fail('too-far');
      const fresh = !p.red[id];
      p.red[id] = true;
      return { ok: true, fresh };
    }
    case 'tin': {
      if (p.manual) return { ok: true };
      if (pos && (chamberAt(pos) !== 'lv' || flat(pos, TIN_AT) > NEAR)) return fail('too-far');
      p.manual = true;
      return { ok: true, fresh: true };
    }

    // ----- 6 · Rosa's card -----
    case 'feed': {
      if (p.delivery) return { ok: true };
      if (!p.ward) return fail('lockout');
      const reader = [DOORS.delivery.b + 0.5, 0, DOORS.delivery.at];
      if (far(reader, 3)) return fail('too-far');
      const card = Array.isArray(payload.card) ? payload.card.slice(0, CARD_COLS).map((c) => (Array.isArray(c) ? c.map(String).filter((r) => CARD_ROWS.includes(r)) : [])) : [];
      while (card.length < CARD_COLS) card.push([]);
      const want = cardFor(SURNAME);
      const same = card.every((c, i) => [...new Set(c)].sort().join(',') === want[i].join(','));
      if (!same) { p.cardTries++; return fail('card-wrong', { changed: true, read: readCard(card) }); }
      p.delivery = true;
      return { ok: true, fresh: true };
    }

    // ----- 7 · Ready -----
    case 'lamp': case 'incubator': {
      if (!p.delivery) return fail('locked');
      if (!inDelivery) return fail('too-far');
      p[action] = !p[action];
      return { ok: true, on: p[action] };
    }
    case 'stand': {
      if (!p.delivery) return fail('locked');
      if (carrying !== 'tray') return fail('no-tray');
      if (far(DELIVERY.stand, 3.2)) return fail('too-far');
      p.items.tray = 'stand';
      return { ok: true, fresh: true };
    }
    case 'ready': {
      if (!p.delivery) return fail('locked');
      if (!inDelivery) return fail('too-far');
      const parts = readyParts(p);
      if (!parts.lamp || !parts.incubator || !parts.tray) return fail('not-ready', { parts });
      const minutes = elapsedMinutes(room, now);
      p.won = true;
      p.wonMinutes = minutes;
      p.apartAt = apart(minutes);
      room.escapedAt = now;
      return { ok: true, won: true };
    }

    case 'hint': {
      const puzzle = String(payload.puzzle);
      if (!availableHints(p).includes(puzzle) && !(p.hints[puzzle] > 0)) return fail('no-hint');
      const used = p.hints[puzzle] ?? 0;
      if (used >= 3) return { ok: true, puzzle, level: 3 };
      p.hints[puzzle] = used + 1;
      p.hintCount++;
      return { ok: true, puzzle, level: used + 1 };
    }
  }
  return fail('unknown-action');
}

// ---------- Testing aid: jump to a later point with everything before it done ----------
// stage: 'round' (the card is in), 'ward' (the round too), 'pharmacy' (the key used too),
// 'tray' (the tray sealed, and Bertie's manual found), 'delivery' (the delivery room open too)
export function skipTo(room, stage, now = Date.now()) {
  const p = room.puzzle;
  p.started = true;
  room.startedAt = room.startedAt ?? now;
  p.opal = true; p.card = true; p.items.supcard = null;
  if (stage === 'round') return;
  for (const b of ROUND_BEDS) p.round[b] = true;
  p.ward = true;
  if (stage === 'ward') return;
  p.xrayed.push(KEY_TOY); p.operated.push(KEY_TOY); p.pharmacy = true; p.items.key = null;
  if (stage === 'pharmacy') return;
  for (const k of RIGHT_TRAY) p.items[k] = null;
  p.sealed = true; p.items.tray = 'counter'; p.manual = true;
  if (stage === 'tray') return;
  p.delivery = true;
}

export { CHAMBERS, isSteth, TIN_AT };
