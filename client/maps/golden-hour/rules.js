// Golden Hour (map 1): the rules the host runs. Pure logic, no DOM or Three.js, so every
// puzzle is unit tested (test/golden-hour.test.js). The story and the puzzle design are in
// design/maps/01-golden-hour.md; the words and answers are in data.js.
//
// State (room.puzzle) is plain JSON, sent to every player after each change:
//   act               1 (split by the glass) → 2 (booth door open) → 3 (all four tapes in)
//   started           the clock starts when the second player arrives
//   items[id]         where each carryable thing is: a place name, 'p:<playerId>' when
//                     someone carries it, or null while it's still hidden
//   ...one field per puzzle (see createPuzzle)
//
// Actions are { action, payload } from a player; act() returns { ok, reason?, ... }.
import {
  HATCH_CODE, TEMPO, MELODY, FAVORITE, FAVORITE_SPEED, MUSIC_BOX, DUET_SECONDS, MIX,
  FREQUENCY, LIGHTHOUSE_BEARING, ANTENNA_STEP, ANTENNA_TOLERANCE, DISCS, PARTS, SPEEDS, ITEMS,
  HINT_PUZZLES, recordById,
} from './data.js';
import { INTRO } from './intro.js';

export const info = Object.freeze({
  id: 'golden-hour',
  title: 'Golden Hour',
  look: 'lofi',
  difficulty: 8,
  minPlayers: 2,
  maxPlayers: 6,
  minutes: 45,
  intro: INTRO.seconds,
  blurb: "Finish June's last track and put Dusk FM on air before the sun touches the sea.",
});

// Eye positions (feet + 1.6 m). Act 1 splits the team between the lounge and the booth.
const SPAWNS = {
  lounge: [[0, 1.6, 1.6], [1, 1.6, 2.2], [-1, 1.6, 2.2]],
  booth: [[6.3, 1.6, 0.4], [7.1, 1.6, 0.9], [5.5, 1.6, 0.9]],
};
export const HOLD_TARGETS = ['duet-left', 'duet-right', 'roof-hatch'];
export const BOXES = 9;
// Places where things can be put down (and the item each accepts, if only one)
const TAKE_FROM = new Set(['under-sofa', 'speakers', 'drum-machine', 'piano', 'bass-case', 'music-box', 'bookcase-top', 'crate', 'hatch', 'record-player']);

export function createPuzzle() {
  const items = {};
  for (const [id, item] of Object.entries(ITEMS)) items[id] = id.startsWith('tape-') ? null : item.home;
  return {
    act: 1,
    started: false,
    discs: DISCS.map((d) => d.start),
    suncatcher: false,
    hatchOpen: false,
    items,
    cover: false, // the drum machine's cover (opened with the brass key)
    biscuit: 'sofa', // sofa → playing (purring) → bass-case → window → roof
    tempo: 120,
    boothDoor: false,
    trapdoor: false,
    piano: 0, // notes of the melody played so far
    record: null, // record on the record player
    speed: 33,
    boxes: Array(BOXES).fill(false),
    holds: Object.fromEntries(HOLD_TARGETS.map((t) => [t, null])),
    faders: [4, 4, 4, 4], // not one of the answers, so no fader starts out right
    mix: false,
    roofHatch: 'latched', // latched → closed (after the mix) → propped
    freq: '00.00',
    antenna: 70,
    onAir: false,
    hints: {},
    hintCount: 0,
  };
}

// ---------- Small helpers ----------
const holder = (id) => `p:${id}`;
export const heldBy = (puzzle, playerId) => Object.keys(puzzle.items).find((k) => puzzle.items[k] === holder(playerId)) ?? null;
export const inDeck = (puzzle, part) => puzzle.items[`tape-${part}`] === `deck-${part}`;
export const allInDeck = (puzzle) => PARTS.every((p) => inDeck(puzzle, p.id));
export const hatchContents = (puzzle) => Object.keys(puzzle.items).find((k) => puzzle.items[k] === 'hatch') ?? null;
export const roofOpen = (puzzle) => puzzle.roofHatch === 'propped' || (puzzle.roofHatch === 'closed' && Boolean(puzzle.holds['roof-hatch']));
const fail = (reason, extra) => ({ ok: false, reason, ...extra });

// How strong the transmitter's signal is (0..1): needs the right frequency, then peaks with
// the aerial pointing at the lighthouse.
export function signalStrength(puzzle) {
  const diff = ((puzzle.antenna - LIGHTHOUSE_BEARING + 540) % 360) - 180;
  const aim = Math.max(0, Math.cos((diff * Math.PI) / 180)) ** 6;
  return puzzle.freq === FREQUENCY ? 0.05 + 0.95 * aim : 0.04 * aim;
}
export const aimedAtLighthouse = (puzzle) => Math.abs(((puzzle.antenna - LIGHTHOUSE_BEARING + 540) % 360) - 180) <= ANTENNA_TOLERANCE;

// Which puzzles the hint phone can help with right now
export function availableHints(p) {
  const found = (part) => p.items[`tape-${part}`] !== null;
  const open = {
    suncatcher: !p.suncatcher,
    hatch: p.suncatcher && !p.hatchOpen,
    search: p.act === 1 && p.hatchOpen && (!p.cover || p.biscuit === 'sofa'),
    tempo: p.act === 1 && p.hatchOpen && (p.cover || p.biscuit !== 'sofa'),
    keys: p.act >= 2 && !found('keys'),
    bass: p.act >= 2 && !found('bass'),
    vocal: p.act >= 2 && !found('vocal'),
    mix: p.act >= 2 && found('keys') && found('bass') && found('vocal') && !p.mix,
    roof: p.mix && p.roofHatch !== 'propped',
    broadcast: p.roofHatch === 'propped' && !p.onAir,
  };
  return HINT_PUZZLES.filter((h) => open[h.id]).map((h) => h.id);
}

// ---------- Joining and leaving ----------
// Players alternate sides while the booth door is shut: whichever side has fewer people
export function spawn(room, player) {
  const p = room.puzzle;
  const count = (side) => [...room.players.values()].filter((o) => o.id !== player.id && o.side === side).length;
  const side = p.act >= 2 || count('lounge') <= count('booth') ? 'lounge' : 'booth';
  player.side = side;
  player.rotationY = -Math.PI / 2; // facing east: the lounge looks at the glass, the booth at its back wall
  const spots = SPAWNS[side];
  return [...spots[count(side) % spots.length]];
}

// The clock (and the sun) start when there are two of you
export function onJoin(room, player, now = Date.now()) {
  const p = room.puzzle;
  if (!p.started && room.players.size >= 2) {
    p.started = true;
    room.startedAt = now;
  }
}

// Whatever a leaving player carried goes back where it came from; their holds let go
export function onLeave(room, id) {
  const p = room.puzzle;
  for (const [item, at] of Object.entries(p.items)) if (at === holder(id)) p.items[item] = ITEMS[item].home;
  for (const t of HOLD_TARGETS) if (p.holds[t]?.id === id) p.holds[t] = null;
  // Before Act 2 the booth door is stuck: if everyone on one side of the glass has gone, the
  // others could never reach it, so the door gives way
  if (p.act < 2 && !p.boothDoor && room.players.size > 0) {
    const sides = new Set([...room.players.values()].map((o) => o.side));
    if (!sides.has('lounge') || !sides.has('booth')) { p.boothDoor = true; p.doorGaveWay = true; }
  }
}

// ---------- Actions ----------
export function act(room, id, action, payload = {}, now = Date.now()) {
  const p = room.puzzle;
  if (p.onAir && action !== 'hint') return fail('finished');
  const carrying = heldBy(p, id);
  switch (action) {
    // ----- Act 1 -----
    case 'turn-disc': {
      const d = Number(payload.disc);
      if (!(d >= 0 && d < DISCS.length)) return fail('bad-disc');
      p.discs[d] = (p.discs[d] + 1) % 8;
      if (!p.suncatcher && DISCS.every((disc, i) => p.discs[i] === disc.target)) p.suncatcher = true;
      return { ok: true, solved: p.suncatcher };
    }
    case 'hatch-code':
      if (p.hatchOpen) return fail('already-open');
      if (String(payload.code) !== HATCH_CODE) return fail('wrong-code');
      p.hatchOpen = true;
      return { ok: true };

    case 'take': {
      const item = String(payload.item);
      if (!(item in p.items)) return fail('no-such-item');
      if (carrying) return fail('hands-full', { carrying });
      const at = p.items[item];
      if (!TAKE_FROM.has(at)) return fail('cant-take');
      if (at === 'hatch' && !p.hatchOpen) return fail('hatch-locked');
      if (at === 'bass-case' && ['sofa', 'playing', 'bass-case'].includes(p.biscuit)) return fail('biscuit-on-case');
      if (at === 'record-player') p.record = null;
      p.items[item] = holder(id);
      return { ok: true, item };
    }
    case 'put-back': {
      if (!carrying) return fail('empty-hands');
      p.items[carrying] = ITEMS[carrying].home;
      return { ok: true, item: carrying };
    }
    case 'put': return put(room, id, carrying, String(payload.place), now);

    case 'set-tempo': {
      if (!p.cover) return fail('cover-locked');
      const bpm = Math.round(Number(payload.bpm));
      if (!(bpm >= 40 && bpm <= 200)) return fail('bad-tempo');
      p.tempo = bpm;
      if (bpm === TEMPO && p.items['tape-drums'] === null) {
        p.items['tape-drums'] = 'drum-machine';
        return { ok: true, ejected: true };
      }
      return { ok: true, ejected: false };
    }

    // ----- Act 2 -----
    case 'piano': {
      const note = String(payload.note).replace(/\d/g, '').toUpperCase();
      if (!'CDEFGAB'.includes(note) || note.length !== 1) return fail('bad-note');
      if (note === MELODY[p.piano]) p.piano++;
      else p.piano = note === MELODY[0] ? 1 : 0;
      if (p.piano === MELODY.length) {
        p.piano = 0;
        if (p.items['tape-keys'] === null) {
          p.items['tape-keys'] = 'piano';
          return { ok: true, solved: true };
        }
      }
      return { ok: true, solved: false, progress: p.piano };
    }
    case 'record-speed': {
      p.speed = SPEEDS[(SPEEDS.indexOf(p.speed) + 1) % SPEEDS.length];
      return { ok: true, speed: p.speed, ...biscuitListens(p) };
    }
    case 'open-box': {
      const b = Number(payload.box);
      if (!(b >= 0 && b < BOXES)) return fail('bad-box');
      if (p.act < 2) return fail('loft-closed');
      p.boxes[b] = true;
      return { ok: true, musicBox: b === MUSIC_BOX };
    }
    case 'hold-start': {
      const target = String(payload.target);
      if (!HOLD_TARGETS.includes(target)) return fail('bad-target');
      if (target.startsWith('duet') && (!p.boxes[MUSIC_BOX] || p.items['tape-vocal'] !== null)) return fail('nothing-to-wind');
      if (target === 'roof-hatch' && p.roofHatch === 'latched') return fail('hatch-latched');
      if (target === 'roof-hatch' && p.roofHatch === 'propped') return fail('already-open');
      if (p.holds[target] && p.holds[target].id !== id) return fail('someone-else');
      for (const t of HOLD_TARGETS) if (p.holds[t]?.id === id) p.holds[t] = null; // one thing at a time
      p.holds[target] = { id, since: now };
      return { ok: true };
    }
    case 'hold-end': {
      const target = String(payload.target);
      if (!HOLD_TARGETS.includes(target)) return fail('bad-target');
      if (p.holds[target]?.id !== id) return fail('not-holding');
      p.holds[target] = null;
      return { ok: true };
    }
    case 'duet-check': {
      const [a, b] = [p.holds['duet-left'], p.holds['duet-right']];
      if (p.items['tape-vocal'] !== null) return fail('already-wound');
      if (!a || !b) return fail('need-two');
      if (a.id === b.id) return fail('need-two');
      const since = Math.max(a.since, b.since);
      if (now - since < DUET_SECONDS * 1000 - 300) return fail('keep-winding', { left: DUET_SECONDS * 1000 - (now - since) });
      p.items['tape-vocal'] = 'music-box';
      p.holds['duet-left'] = p.holds['duet-right'] = null;
      return { ok: true };
    }

    // ----- Act 3 -----
    case 'set-fader': {
      const ch = Number(payload.ch), value = Math.round(Number(payload.value));
      if (!(ch >= 0 && ch < 4) || !(value >= 0 && value <= 10)) return fail('bad-fader');
      p.faders[ch] = value;
      return { ok: true, ...checkMix(p) };
    }
    case 'prop-hatch': {
      if (p.roofHatch === 'propped') return fail('already-open');
      if (p.roofHatch !== 'closed' || !p.holds['roof-hatch'] || p.holds['roof-hatch'].id === id) return fail('hatch-shut');
      p.roofHatch = 'propped';
      p.holds['roof-hatch'] = null;
      return { ok: true };
    }
    case 'set-freq': {
      const value = String(payload.value);
      if (!/^\d\d\.\d\d$/.test(value)) return fail('bad-frequency');
      p.freq = value;
      return { ok: true };
    }
    case 'turn-antenna': {
      const dir = Math.sign(Number(payload.dir)) || 1;
      p.antenna = (p.antenna + dir * ANTENNA_STEP + 360) % 360;
      return { ok: true, antenna: p.antenna };
    }
    case 'broadcast': {
      if (p.roofHatch !== 'propped') return fail('not-on-roof');
      if (!allInDeck(p) || !p.mix) return fail('no-mix');
      if (p.freq !== FREQUENCY) return fail('static');
      if (!aimedAtLighthouse(p)) return fail('weak-signal');
      p.onAir = true;
      p.biscuit = 'roof';
      room.escapedAt = now;
      return { ok: true };
    }

    case 'hint': {
      const puzzle = String(payload.puzzle);
      if (!availableHints(p).includes(puzzle) && !(p.hints[puzzle] > 0)) return fail('no-hint');
      const level = Math.min(3, (p.hints[puzzle] ?? 0) + 1);
      if (level === p.hints[puzzle]) return { ok: true, puzzle, level }; // no more to give: repeat the answer
      p.hints[puzzle] = level;
      p.hintCount++;
      return { ok: true, puzzle, level };
    }

    default:
      return fail('unknown-action');
  }
}

// Putting what you carry somewhere
function put(room, id, carrying, place, now) {
  const p = room.puzzle;
  if (!carrying) return fail('empty-hands');
  switch (place) {
    case 'hatch':
      if (!p.hatchOpen) return fail('hatch-locked');
      if (hatchContents(p)) return fail('hatch-full');
      p.items[carrying] = 'hatch';
      return { ok: true };

    case 'drum-cover':
      if (carrying !== 'brass-key') return fail('wrong-item');
      p.items['brass-key'] = 'drum-cover';
      p.cover = true;
      return { ok: true };

    case 'biscuit':
      if (carrying !== 'toy-mouse') return fail('wrong-item');
      if (p.biscuit !== 'sofa') return fail('biscuit-busy');
      p.items['toy-mouse'] = 'biscuit';
      p.biscuit = 'playing';
      return { ok: true };

    case 'record-player': {
      const record = ITEMS[carrying]?.record;
      if (!record) return fail('wrong-item');
      if (p.record) return fail('player-busy');
      p.items[carrying] = 'record-player';
      p.record = record;
      return { ok: true, ...biscuitListens(p) };
    }
    case 'crate':
      if (!ITEMS[carrying]?.record) return fail('wrong-item');
      p.items[carrying] = 'crate';
      return { ok: true };

    default: {
      const part = /^deck-(drums|keys|bass|vocal)$/.exec(place)?.[1];
      if (!part) return fail('bad-place');
      const tapePart = ITEMS[carrying]?.part;
      if (!tapePart) return fail('wrong-item');
      if (tapePart !== part) return fail('wrong-slot', { part: tapePart });
      p.items[carrying] = place;
      if (part === 'drums' && p.act === 1) startAct2(p);
      if (allInDeck(p)) p.act = 3;
      return { ok: true, ...checkMix(p) };
    }
  }
}

// The drums' thump shakes the stuck booth door (and the loft trapdoor) loose
function startAct2(p) {
  p.act = 2;
  p.boothDoor = true;
  p.trapdoor = true;
  p.biscuit = 'bass-case'; // he's had his fun; nap time on the bass case
}

// Biscuit reacts to whatever's on the record player
function biscuitListens(p) {
  if (!p.record || p.biscuit !== 'bass-case') return {};
  if (p.record === FAVORITE && p.speed === FAVORITE_SPEED) {
    p.biscuit = 'window';
    p.items['tape-bass'] = 'bass-case';
    return { biscuit: 'leaves' };
  }
  if (p.record === FAVORITE) return { biscuit: 'grumble' };
  return { biscuit: recordById(p.record)?.id === 'biscuit-blues' ? 'grumble' : 'ignores' };
}

function checkMix(p) {
  if (p.mix || !allInDeck(p)) return {};
  if (MIX.every((v, i) => p.faders[i] === v)) {
    p.mix = true;
    p.roofHatch = 'closed';
    return { mixed: true };
  }
  return {};
}

// ---------- Testing aid: jump to a later point with everything before it done ----------
// stage: 'act2' (booth door open), 'act3' (all four tapes in the deck), 'roof' (mixed, hatch propped)
export function skipTo(room, stage, now = Date.now()) {
  const p = room.puzzle;
  if (!p.started) { p.started = true; room.startedAt = now; }
  p.discs = DISCS.map((d) => d.target);
  p.suncatcher = true;
  p.hatchOpen = true;
  p.cover = true;
  p.items['brass-key'] = 'drum-cover';
  p.items['toy-mouse'] = 'biscuit';
  p.tempo = TEMPO;
  p.items['tape-drums'] = 'deck-drums';
  if (p.act < 2) startAct2(p);
  if (stage === 'act2') return;
  for (const part of ['keys', 'bass', 'vocal']) p.items[`tape-${part}`] = `deck-${part}`;
  p.biscuit = 'window';
  p.boxes[MUSIC_BOX] = true;
  p.act = 3;
  if (stage === 'act3') return;
  p.faders = [...MIX];
  p.mix = true;
  p.roofHatch = 'propped';
}
