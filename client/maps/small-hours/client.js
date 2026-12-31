// Small Hours, the players' side: draws Juno's bedroom from the room state, turns aiming and E
// into actions for the host (rules.js), opens the close-ups (the zoetrope, the elevator's buttons,
// Gran's tin and album, the notes, the Night Mail's key), rides the Freight Elevator, bounces you off
// the pillow, plays the Good-Night Machine (the marble down the run, the train, the wheel, the
// gull, the house, the groove, the latch) and brings the dawn up at the window.
// The design is design/maps/07-small-hours.md.
import * as THREE from 'three';
import { audio } from '../../audio.js';
import { dropSpot, softSolids } from '../../drop.js';
import { feetAt } from '../../movement-browser.js';
import {
  buildWorld, makeItem, ROOM, LIFT, DESK, BED, BED_WALK, PILLOW, CHEST, TRACKS, BELL_AT, CUPS, DESK_PATH, HOUSE_PATH, ENGINE_AT, WAGON_AT, CORD, COTTAGE, SILL,
} from './world.js';
import { registerSounds } from './sounds.js';
import { drawFrame, drawPhoto, drawButton, drawHeightChart, drawRailway, drawNote, PAL, frameById } from './textures.js';
import {
  ITEMS, STORY, FRAMES, FRAME_IDS, LIFT_BUTTONS, BUTTON_NAMES, LUMPS, SET_SECONDS, FLIPPERS, ENDS, POINTS, POINT_NAMES,
  MAX_TURNS, ROOMS, ROOM_LABELS, SPOT_IDS, SPOT_NAMES, PIECES, PHOTO_YEARS, MACHINE, DAWN_MINUTES, skyName, hintPuzzle, itemName,
  runPath, STRETCHES,
} from './data.js';
import { heldBy, itemAt, availableHints, createPuzzle, houseRooms, info, LIFT_SECONDS, TEST_SECONDS, TRAIN_TEST_SECONDS } from './rules.js';
import { INTRO } from './intro.js';

const ACT = ['', 'LAMP-LIGHT', "GRAN'S TOYS", 'GOOD NIGHT'];
const EYE = 1.6;
const BOUNCE = 12; // how hard the pillow throws you (m/s up): enough for the windowsill
const cap = (s) => s[0].toUpperCase() + s.slice(1);
// 'the wave, moon and gull bells'
const bellList = (bells) => (!bells.length ? 'no bells at all' : `the ${bells.length === 1 ? bells[0] : `${bells.slice(0, -1).join(', ')} and ${bells.at(-1)}`} bell${bells.length === 1 ? '' : 's'}`);
const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const clamp01 = (k) => Math.max(0, Math.min(1, k));

const REASONS = {
  'hands-full': 'Your hands are full. Q sets down what you carry.',
  'empty-hands': "You're not carrying anything.",
  'wrong-item': "That doesn't go there.",
  'cant-take': "You can't take that.",
  'place-full': "Something's already there.",
  'bad-place': "That doesn't go there.",
  'already-open': "It's already open.",
  'bad-code': 'Press all four buttons.',
  'wrong-code': 'The buttons pop back out. The elevator stays put: that isn\'t how Gran pressed them.',
  locked: 'The elevator won\'t move until its buttons are pressed the right way.',
  moving: 'The elevator is moving. Wait for it.',
  'already-there': "It's already here.",
  'no-lump': 'Put a lump of clay in the press first.',
  setting: 'The sugar is setting. Count to twenty.',
  'nothing-setting': 'Nothing in the press yet.',
  'still-setting': 'Not yet: the sugar is still soft.',
  busy: 'The machine is running. Watch!',
  rolling: 'The spare marble is still rolling.',
  'no-key': 'The Night Mail has no key. Its keyhole is shaped like a butterfly.',
  'fully-wound': 'The key won\'t turn any further.',
  running: 'The Night Mail is still running.',
  'not-wound': 'Wind the key first.',
  'wont-fit': 'It doesn\'t fit the Night Mail\'s keyhole (that one\'s a butterfly).',
  shut: 'The chest is shut fast.',
  'no-hint': 'Pip has nothing to say about that yet.',
  finished: 'Everyone\'s safe in the chest.',
};
const ITEM_NOTES = {
  pip: 'Pip: an old clay sailor, gone gray at the knees, with a crack down his side. Gran made him. He knows every one of her toys (H to ask him).',
  'lump-coin': 'A lump of clay with a coin pressed into it.',
  'lump-door': 'A lump of clay with a big front-door key pressed into it.',
  'lump-butterfly': 'A lump of clay pressed with a little key whose bow is shaped like a butterfly.',
  'sugar-key': 'A pink sugar key with a butterfly bow, hard as glass. It smells of strawberries.',
  'sugar-coin': 'A sugar coin. It looks delicious; it opens nothing.',
  'sugar-door': 'A sugar front-door key, far too big for anything here.',
  gull: 'Gran\'s clay gull, white with gray wings, a hole in his beak just the size of a marble. He belongs on Gull Cottage\'s roof.',
  trunk: 'A little steamer trunk for the dolls\' house.', horse: 'A dolls\'-house rocking horse.', bed: 'A dolls\'-house bed.',
  crib: 'A dolls\'-house crib, with a pink frame.', table: 'The dolls\'-house kitchen table.', dresser: 'The dolls\'-house dresser, with three plates.',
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
    if (['gull', 'horse', 'dresser'].includes(id)) mesh.userData.hold = [0, 2.7, 0]; // (they face away from you otherwise)
  }
  // the dolls'-house furniture is solid where it stands
  const pieceSolids = PIECES.map((id) => {
    const b = new THREE.Box3(), mesh = itemMeshes[id];
    mesh.traverse((o) => { if (o.isMesh && o.material.visible !== false) b.union(new THREE.Box3().setFromObject(o)); });
    const size = b.getSize(new THREE.Vector3());
    const o = new THREE.Mesh(new THREE.BoxGeometry(size.x * 0.9, size.y, size.z * 0.9), new THREE.MeshBasicMaterial({ visible: false }));
    b.getCenter(o.position);
    o.raycast = () => {};
    mesh.add(o);
    mesh.userData.solid = o;
    return o;
  });
  // a hitbox on the chest's floor (from inside, the outer one can't be aimed at)
  {
    const o = new THREE.Mesh(new THREE.BoxGeometry(CHEST.x1 - CHEST.x0 - 0.8, 0.2, CHEST.z1 - CHEST.z0 - 0.8), new THREE.MeshBasicMaterial({ visible: false }));
    o.position.set((CHEST.x0 + CHEST.x1) / 2, CHEST.floor + 0.3, (CHEST.z0 + CHEST.z1) / 2);
    o.userData.id = 'chest';
    root.add(o); interactables.push(o);
  }

  // ---------- Paths the marble and the train follow ----------
  const polyline = (pts) => {
    const v = pts.map((p) => new THREE.Vector3(...p));
    const cum = [0];
    for (let i = 1; i < v.length; i++) cum.push(cum[i - 1] + v[i].distanceTo(v[i - 1]));
    const length = cum[cum.length - 1];
    return {
      points: v, length,
      at(d) {
        if (d <= 0) return v[0].clone();
        if (d >= length) return v[v.length - 1].clone();
        let i = 1;
        while (cum[i] < d) i++;
        return v[i - 1].clone().lerp(v[i], (d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1));
      },
      // how far along the nearest corner to a point is
      distTo(p) { let best = 0, bd = Infinity; v.forEach((q, i) => { const dd = q.distanceTo(p); if (dd < bd) { bd = dd; best = cum[i]; } }); return best; },
    };
  };
  const runXYZ = (id) => TRACKS[id].pts.map(([z, y]) => [TRACKS[id].x, y, z]);
  const WAGON_TOP = [WAGON_AT[0], 1.15, WAGON_AT[1]];
  // the run's path for a set of flippers: from `from` (the desk's gutter, or the run's top) to its end
  function runLine(path, fromDesk) {
    const pts = fromDesk ? [...DESK_PATH] : [];
    pts.push(...runXYZ('start'));
    for (const t of path.tracks) pts.push(...runXYZ(t).slice(1));
    if (path.end === 'cup') {
      const last = pts[pts.length - 1];
      const cup = CUPS.cup.reduce((a, b) => (Math.abs(b[0] - last[2]) < Math.abs(a[0] - last[2]) ? b : a));
      pts.push([-16.3, cup[1] - 0.05, cup[0]]);
    } else pts.push(WAGON_TOP);
    const line = polyline(pts);
    // when each bell on the way is passed
    line.bells = path.bells.map((b) => ({ bell: b, d: line.distTo(new THREE.Vector3(-16.3, BELL_AT[b][1] - 0.35, BELL_AT[b][0])) }));
    return line;
  }
  // The Night Mail's route: Run's End → the first points' branch → the Lighthouse → a siding
  const lineLen = (id) => m.lines[id].getLength();
  function route(points) {
    const parts = [['runs', points.p1]];
    if (points.p1 !== 'tunnel') parts.push(['lighthouse'], [points.p2]);
    const segs = parts.map((ids) => ({ ids, len: ids.reduce((a, id) => a + lineLen(id), 0) }));
    const total = segs.reduce((a, s) => a + s.len, 0);
    const stretchesIn = [STRETCHES[points.p1], STRETCHES.lighthouse, STRETCHES[points.p2]];
    const pointAt = (d) => {
      d = Math.max(0, Math.min(total - 0.001, d));
      for (const id of parts.flat()) {
        const L = lineLen(id);
        if (d <= L) return { pos: m.lines[id].getPointAt(d / L), tan: m.lines[id].getTangentAt(d / L) };
        d -= L;
      }
      const last = parts.flat().at(-1);
      return { pos: m.lines[last].getPointAt(1), tan: m.lines[last].getTangentAt(1) };
    };
    // how far along the route the engine's middle is after `s` stretches
    const d0 = ENGINE_AT[0] - WAGON_AT[0] + 0.6; // where it starts (2.8 along)
    const raw = (s) => {
      let d = 0;
      for (let i = 0; i < segs.length; i++) {
        const n = stretchesIn[i];
        if (s <= n) return d + segs[i].len * (s / n);
        d += segs[i].len; s -= n;
      }
      return total;
    };
    const engineAt = (s) => d0 + raw(s) * ((total - 1.25 - d0) / total);
    return { pointAt, engineAt, total };
  }

  // ---------- State ----------
  let state = null;
  let lastPuzzle = null;
  let panelRefresh = null;
  let liftY = LIFT.high, riding = false, lost = 0;
  let lidShown = false, trainStill = false;
  const trainWas = new THREE.Vector3(), trainSolids = [m.trainBlock, m.wagonBlock];
  let insideSent = null, insideAsked = 0, bouncedAt = -9;
  let announced = 0, tested = 0, trained = 0;
  let skyStep = -1, clockMin = -1, alarmRung = false;
  let spinUntil = 0;
  const rung = new Set();
  const sounds = { night: null, birds: null, roll: null, train: null };
  const P = () => state?.puzzle;
  const me = () => ctx.selfId();
  const carrying = () => (state && me() ? heldBy(P(), me()) : null);
  const at = (obj) => obj.getWorldPosition(new THREE.Vector3());
  const play = (name, where, opts = {}) => audio.play(name, { position: where ? (Array.isArray(where) ? where : where.isVector3 ? where.toArray() : at(where).toArray()) : undefined, ...opts });
  const elapsed = () => (state?.startedAt ? Math.max(0, ctx.hostNow() - state.startedAt) : 0);
  const dawnK = () => elapsed() / (DAWN_MINUTES * 60000);
  const names = () => (state?.players ?? []).map((pl) => pl.name).filter(Boolean).join(', ');
  const feet = () => camera.position.y - (ctx.isCrouching?.() ? 1.0 : EYE);
  const stageStart = Object.fromEntries(MACHINE.map(([n], i) => [n, MACHINE.slice(0, i).reduce((a, [, d]) => a + d, 0)]));
  const stageLen = Object.fromEntries(MACHINE);

  // Before any room state (behind the lobby): the room as it starts
  {
    const start = createPuzzle();
    for (const [id, mesh] of Object.entries(itemMeshes)) placeItem(id, mesh, start);
    drawFlips(start); drawPoints(start); drawHouse(start);
  }

  // ---------- Drawing the state ----------
  function apply(next) {
    state = next;
    const p = next.puzzle, q = lastPuzzle;
    lastPuzzle = JSON.parse(JSON.stringify(p));
    const live = Boolean(q);
    for (const [id, mesh] of Object.entries(itemMeshes)) placeItem(id, mesh, p);
    drawFlips(p);
    drawPoints(p);
    drawHouse(p);
    if (!live) {
      liftY = p.lift.at === 'top' ? LIFT.high : LIFT.low;
      setLift(liftY);
      // don't replay old runs on joining
      announced = p.machine?.n ?? 0;
      tested = p.testRun?.n ?? 0;
      trained = p.trainRun?.n ?? 0;
    }
    if (q) stateSounds(q, p);
    syncLoops();
    panelRefresh?.();
  }

  function stateSounds(q, p) {
    if (!q.lift.open && p.lift.open) {
      play('sh-ding', m.liftPanel, { volume: 0.9 });
      ctx.toast('Shell, moon, heart, star: the buttons stay down and the elevator\'s gate swings open. Step in and ride it down', 6500);
    }
    if (q.lift.at !== p.lift.at) play('sh-lift', m.lift, { volume: 0.8 });
    if (q.act < 2 && p.act >= 2) ctx.toast('Down on the floorboards: Gran\'s toys, as big as houses · ACT 2 · GRAN\'S TOYS', 7000);
    if (!q.press && p.press) play('sh-press', m.press, { volume: 0.9 });
    if (q.press && !p.press) play('sh-pop', m.press, { volume: 0.9 });
    if (JSON.stringify(q.flips) !== JSON.stringify(p.flips)) play('sh-flipper', m.flippers[p.flips.findIndex((f, i) => f !== q.flips[i])] ?? null, { volume: 0.8 });
    if (JSON.stringify(q.points) !== JSON.stringify(p.points)) {
      const k = Object.keys(p.points).find((x) => p.points[x] !== q.points[x]);
      play('sh-points', m.points[k]?.group, { volume: 0.9 });
    }
    if (p.turns > q.turns) play('sh-wind', m.engine, { volume: 0.9 });
    if (q.items['sugar-key'] !== 'engine' && p.items['sugar-key'] === 'engine') {
      play('sh-wind', m.engine, { volume: 0.8 });
      ctx.toast('The sugar key slides into the Night Mail\'s side. It turns!', 4500);
    }
    if (q.items.gull !== 'perch' && p.items.gull === 'perch') {
      play('sh-gull', m.perch, { volume: 0.9 });
      ctx.toast('The gull settles on his perch on Gull Cottage\'s roof, beak open to the waterwheel', 5000);
    }
    for (const room of ROOMS) {
      const was = houseRooms(q)[room], now = houseRooms(p)[room];
      if (!was && now) {
        play('sh-whirr', m.trapdoors[room], { volume: 0.9 });
        ctx.toast(`Something clicks under ${ROOM_LABELS[room]}'s floor: its trapdoor swings open`, 5000);
      }
    }
    if (p.inside.length > q.inside.length) play('sh-thump', null, { volume: 0.5 });
    if (!q.won && p.won) {
      play('sh-ending', null, { volume: 0.9, bus: 'music' });
      ctx.toast('The lid comes down softly. Dark, and warm, and safe', 6000);
    }
  }

  function syncLoops() {
    if (!sounds.night) sounds.night = audio.emitter('sh-night', { volume: 0.5, bus: 'music' });
  }
  function stopLoops() { for (const k of Object.keys(sounds)) { sounds[k]?.stop(); sounds[k] = null; } }

  // Where an item is drawn: its place, someone's hands, or nowhere
  function placeItem(id, mesh, p) {
    const where = p.items[id];
    if (mesh.userData.solid && mesh.userData.at !== where + p.dropped?.[id]) { mesh.userData.at = where + p.dropped?.[id]; mesh.userData.solid.userData.collider = false; }
    mesh.visible = false;
    mesh.userData.reachable = false;
    mesh.userData.via = null;
    mesh.userData.holder = null;
    if (!where) return;
    if (where.startsWith('p:')) { mesh.userData.holder = where.slice(2); mesh.visible = mesh.userData.holder !== me(); return; }
    const dropped = p.dropped?.[id];
    if (dropped && ['desk', 'floor', 'bed', 'set'].includes(where)) {
      mesh.position.set(...dropped);
      mesh.rotation.set(0, (id.length * 1.7) % (Math.PI * 2), 0);
    } else {
      const spots = anchors[where];
      if (!spots) return;
      const here = Object.keys(p.items).filter((k) => p.items[k] === where);
      const spot = spots[Math.min(here.indexOf(id), spots.length - 1)];
      mesh.position.set(...spot.pos);
      mesh.rotation.set(...spot.rot);
    }
    if (where === 'press' && p.press) { mesh.visible = false; return; } // under the lid
    mesh.visible = true;
    mesh.userData.reachable = true;
    if (SPOT_IDS.includes(where)) mesh.userData.via = { id: 'spot', spot: where };
    else if (['press', 'engine', 'perch', 'chest'].includes(where)) mesh.userData.via = { id: where };
  }
  function drawFlips(p) {
    p.flips.forEach((right, i) => {
      m.flippers[i].userData.target = right ? Math.PI - 0.6 : 0.6;
      const l = m.levers[i];
      l.arm.rotation.x = right ? -0.45 : 0.45;
      if (l.sign.userData.right !== right) { l.sign.userData.right = right; l.sign.userData.tex.userData.redraw(right); }
    });
  }
  function drawPoints(p) {
    for (const [k, pt] of Object.entries(m.points)) {
      const to = p.points[k];
      const second = POINTS[k].options.indexOf(to) === 1;
      pt.arm.rotation.z = second ? -0.45 : 0.45;
      pt.blade.rotation.y = (k === 'p1' ? 1 : -1) * (second ? 0.35 : -0.35);
      if (pt.sign.userData.to !== to) { pt.sign.userData.to = to; pt.sign.userData.tex.userData.redraw(POINT_NAMES[to].replace(/^the /, '').toUpperCase()); }
    }
  }
  function drawHouse(p) {
    const rooms = houseRooms(p);
    for (const room of ROOMS) m.trapdoors[room].userData.open = rooms[room];
    for (const spot of SPOT_IDS) m.spots[spot].visible = !p.house[spot];
  }
  function setLift(y) {
    m.lift.position.y = Math.max(0.03, y); // its floor lies on the floorboards, not in them
    const top = LIFT.high + 3.2;
    m.liftRope.position.set(m.lift.position.x, (y + 1.6 + top) / 2, m.lift.position.z);
    m.liftRope.scale.y = Math.max(0.01, top - y - 1.6);
    m.liftWheel.rotation.x = y * 1.5;
  }
  const liftSolid = (gate, on) => {
    if (gate.userData.collider === on) return;
    if (on) return softSolids([gate], () => ctx.emit?.('colliders-changed')); // (once you're clear of it)
    gate.userData.collider = false;
    ctx.emit?.('colliders-changed');
  };
  // Nobody's left where they can't get back from: down on the floor with the elevator still locked, or outside the room
  function rescue(p, dt) {
    const f = feetAt();
    if (!f) return;
    const out = f[0] < ROOM.x0 - 0.1 || f[0] > ROOM.x1 + 0.1 || f[2] < ROOM.z0 - 0.1 || f[2] > ROOM.z1 + 0.1 || f[1] < -0.5 || f[1] > ROOM.h - 0.5;
    const early = !p.lift.open && f[1] < DESK.top - 0.5;
    lost = out || early ? lost + dt : 0;
    if (lost < 0.4) return;
    lost = 0;
    ctx.teleport(p.lift.at === 'bottom' ? [-11.2, 0.05, LIFT.z1 + 1.2] : [-13.3, DESK.top + 0.02, -9.1]);
    ctx.toast(p.lift.at === 'bottom' ? 'Whoops! Back on the floorboards' : 'Whoops! Back up on the desk', 3000);
  }
  const onLift = () => {
    const c = camera.position;
    return c.x > LIFT.x0 - 0.1 && c.x < LIFT.x1 + 0.1 && c.z > LIFT.z0 - 0.1 && c.z < LIFT.z1 + 0.1 && Math.abs(feet() - liftY) < 0.45;
  };

  // ---------- The machine's timeline ----------
  // What the Good-Night Machine is showing `t` seconds after the cord was pulled
  function machineView(mc, t) {
    const out = { marble: null, train: null, stage: null, open: false };
    const path = { bells: mc.bells, end: mc.end, tracks: mc.tracks?.length ? mc.tracks : runPath([true, false, false, true]).tracks };
    const stopAt = mc.stop;
    const order = ['cord', 'run', 'train', 'wheel', 'gull', 'attic', 'bedroom', 'kitchen', 'groove', 'latch'];
    const lastStage = { run: 'run', train: 'train', gull: 'gull', attic: 'attic', bedroom: 'bedroom', kitchen: 'kitchen', latch: 'latch' }[stopAt];
    const stage = [...order].reverse().find((n) => t >= stageStart[n]) ?? 'cord';
    const idx = Math.min(order.indexOf(stage), order.indexOf(lastStage));
    const s = order[idx];
    const local = t - stageStart[s], k = clamp01(local / stageLen[s]);
    out.stage = s;
    const trainRes = mc.train ?? { stop: 'cottage', reached: 5, need: 5, siding: 'cottage' };
    const finalTrain = s === 'train' || order.indexOf(s) > order.indexOf('train');
    if (order.indexOf(s) >= order.indexOf('train')) out.train = trainView(mc.points, trainRes, s === 'train' ? local : 99, false);
    switch (s) {
      case 'cord': out.marble = new THREE.Vector3(...DESK_PATH[0]).add(new THREE.Vector3(0, 0.05 - k * 0.05, 0)); break;
      case 'run': {
        const line = runLine(path, true);
        const d = line.length * ease(Math.min(1, local / (stageLen.run - 0.6)));
        out.marble = line.at(d);
        out.bells = line.bells.filter((b) => b.d <= d).map((b) => b.bell);
        out.runEnd = path.end;
        break;
      }
      case 'train': out.marble = out.train ? out.train.wagon.clone().add(new THREE.Vector3(0, 0.95, 0)) : new THREE.Vector3(...WAGON_TOP); break;
      default: {
        const p = polyline(HOUSE_PATH[s === 'gull' && stopAt === 'gull' ? 'wheel' : s]);
        if (s === 'gull' && stopAt === 'gull') {
          // no gull: it rolls down the chute, off the empty perch and onto the floor
          const fall = polyline([...HOUSE_PATH.gull.slice(0, 3), [7.4, 0.5, 9.0]]);
          out.marble = fall.at(fall.length * ease(k));
        } else if (stopAt === s && ROOMS.includes(s)) {
          // a room that isn't right: its trapdoor stays shut and the marble sits on it
          const pts = HOUSE_PATH[s];
          out.marble = polyline(pts.slice(0, 2)).at(polyline(pts.slice(0, 2)).length * ease(k * 1.5));
        } else out.marble = p.at(p.length * ease(k));
        if (s === 'latch' && k >= 1) out.open = true;
      }
    }
    void finalTrain;
    return out;
  }
  // The train `t` seconds into a run that ends as `res` (back home at the end of a test)
  function trainView(points, res, t, returning) {
    const r = route(points.p1 === 'tunnel' ? { ...points } : points);
    const target = res.stop === 'still' || res.stop === 'no-key' ? 0 : res.stop === 'tunnel' ? 1 : res.reached;
    const travel = 0.6 + target * 1.0;
    let s;
    if (t < 0.6) s = 0;
    else if (t < 0.6 + travel) s = target * ease((t - 0.6) / travel);
    else s = target;
    if (returning) {
      const back = TRAIN_TEST_SECONDS - 1.8;
      if (t > back) s = target * (1 - ease((t - back) / 1.6));
    }
    const ed = r.engineAt(s), wd = Math.max(0.05, ed - 2.2);
    const e = r.pointAt(ed), w = r.pointAt(wd);
    const moving = t >= 0.6 && (t < 0.6 + travel || (returning && t > TRAIN_TEST_SECONDS - 1.8 && t < TRAIN_TEST_SECONDS));
    const bumped = res.stop === 'spilled' && t >= 0.6 + travel;
    return { engine: e.pos, engineTan: e.tan, wagon: w.pos, wagonTan: w.tan, moving, bumped, arrived: t >= 0.6 + travel, home: s === 0 };
  }
  function placeTrain(v) {
    const yaw = (tan) => Math.atan2(-tan.z, tan.x);
    m.engine.position.set(v.engine.x, 0.32, v.engine.z);
    m.engine.rotation.set(0, yaw(v.engineTan), 0);
    m.wagon.position.set(v.wagon.x, 0.32, v.wagon.z);
    m.wagon.rotation.set(v.bumped ? 0.6 : 0, yaw(v.wagonTan), 0);
  }

  // ---------- Every frame ----------
  const clock = new THREE.Clock();
  const damp = (cur, target, rate, dt) => cur + (target - cur) * Math.min(1, dt * rate);
  function update(dt, s) {
    const t = clock.getElapsedTime();
    const p = s?.puzzle;
    const now = ctx.hostNow();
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
    // The room breathes: Juno sleeping, the mobile turning, the fairy lights, the lighthouse
    m.junoBody.scale.y = 1.3 + Math.sin(t * 1.1) * 0.04;
    m.juno.rotation.z = Math.sin(t * 0.3) * 0.03;
    m.mobile.rotation.y = t * 0.12;
    m.fairy.forEach((b, i) => { b.material.emissiveIntensity = 1.1 + Math.sin(t * 1.7 + i * 1.3) * 0.5; });
    m.lighthouseLamp.material.emissiveIntensity = 1.4 + Math.sin(t * 1.2) * 0.4;
    m.dog.scale.y = 1 + Math.sin(t * 1.6) * 0.03;
    for (const fl of m.flippers) fl.rotation.x = damp(fl.rotation.x, fl.userData.target ?? 0.6, 10, dt);
    if (!p) return;
    // The dawn at the window, and Juno's clock
    dawn();
    // The elevator: glides between the desk and the floor; it carries whoever stands in it
    {
      const target = p.lift.at === 'top' ? LIFT.high : LIFT.low;
      if (Math.abs(liftY - target) > 0.001) {
        const from = p.lift.at === 'top' ? LIFT.low : LIFT.high;
        const k = clamp01((now - p.lift.movedAt) / ((LIFT_SECONDS - 0.4) * 1000));
        const wasOn = riding || onLift(), down = target < from;
        liftY = from + (target - from) * ease(k);
        setLift(liftY);
        if (wasOn) {
          riding = true;
          const c = camera.position;
          ctx.teleport([Math.max(LIFT.x0 + 0.42, Math.min(LIFT.x1 - 0.4, c.x)), liftY + 0.02, Math.max(LIFT.z0 + 0.38, Math.min(LIFT.z1 - 0.42, c.z))]); // inside the rails
        } else if (down) { // nobody stays under it: you're nudged out to the front
          const f = feetAt();
          if (f && f[0] > LIFT.x0 - 0.3 && f[0] < LIFT.x1 + 0.3 && f[2] > LIFT.z0 - 0.3 && f[2] < LIFT.z1 + 0.3 && f[1] < liftY - 0.3 && f[1] + 2.2 > liftY - 0.3) ctx.teleport([Math.max(LIFT.x0, Math.min(LIFT.x1 - 0.4, f[0])), f[1], LIFT.z1 + 0.5]);
        }
        ctx.emit?.('colliders-changed');
        if (k >= 1) { liftY = target; setLift(liftY); riding = false; ctx.emit?.('colliders-changed'); }
      }
      // Its gates: the desk's only opens with the cage standing there, the cage's front only on the floor
      const still = Math.abs(liftY - target) <= 0.001, up = still && p.lift.at === 'top', below = still && p.lift.at === 'bottom';
      m.liftBars.visible = !below;
      liftSolid(m.liftGate, !(up && p.lift.open));
      liftSolid(m.liftFront, !below);
      liftSolid(m.liftBack, !still);
      rescue(p, dt);
    }
    // The sugar press's lid; the zoetrope's drum
    m.pressLid.rotation.z = damp(m.pressLid.rotation.z, p.press ? 0 : 1.9, 6, dt);
    m.drum.rotation.y += dt * (now < spinUntil ? 9 : 0.2);
    // The trapdoors open in rooms that are right
    for (const room of ROOMS) { const d = m.trapdoors[room]; d.rotation.z = damp(d.rotation.z, d.userData.open ? 1.5 : 0, 4, dt);
      // solid while it stands open (once you're clear of it)
      const up = d.userData.open && d.rotation.z > 1.45;
      if (!up && d.userData.flap.userData.collider) { d.userData.flap.userData.collider = false; ctx.emit?.('colliders-changed'); }
    }
    softSolids(ROOMS.filter((r) => m.trapdoors[r].userData.open && m.trapdoors[r].rotation.z > 1.45).map((r) => m.trapdoors[r].userData.flap), () => ctx.emit?.('colliders-changed'));
    // The bounce: jump off the pillow and it throws you up (to the windowsill)
    {
      const c = camera.position, f = feet();
      if (c.x > PILLOW.x0 && c.x < PILLOW.x1 && c.z > PILLOW.z0 && c.z < PILLOW.z1 && f > BED.top - 0.2 && f < BED.top + 1.25 && (ctx.velocity?.()[1] ?? 0) > 3 && t - bouncedAt > 0.5) {
        bouncedAt = t;
        ctx.launch?.(BOUNCE);
        play('sh-boing', m.pillow, { volume: 0.9 });
      }
      m.pillow.scale.y = damp(m.pillow.scale.y, t - bouncedAt < 0.15 ? 0.5 : 1, 12, dt);
    }
    // The chest: are you in it?
    {
      const c = camera.position;
      const inside = p.chestOpen && lidShown && c.x > CHEST.x0 + 0.2 && c.x < CHEST.x1 - 0.2 && c.z > CHEST.z0 + 0.2 && c.z < CHEST.z1 - 0.2 && feet() < 2.6;
      if (inside !== Boolean(p.inside.includes(me())) && insideSent !== inside && t - insideAsked > 0.5) {
        insideAsked = t; insideSent = inside;
        ctx.request('in-chest', { inside }).then((r) => {
          insideSent = null;
          if (r?.ok && inside && !r.won) ctx.toast(p.items.pip === 'chest' ? 'Down on Gran\'s blanket, next to her old clay family. Wait for the others' : 'Down on Gran\'s blanket. Is Pip in here too?', 4500);
        });
      }
    }
    machine(p, now, t, dt);
  }

  // The marble run's test, the train's test and the machine itself
  function machine(p, now, t, dt) {
    const mc = p.machine;
    const mt = mc ? (now - mc.at) / 1000 : Infinity;
    const running = mc && mt < mc.seconds;
    let view = null;
    if (running) view = machineView(mc, mt);
    // the marble: on the lamp's base unless it's on its way (or the chest is open)
    if (view?.marble) m.marble.position.copy(view.marble);
    else if (p.chestOpen && mc) m.marble.position.set(...HOUSE_PATH.latch.at(-1));
    else m.marble.position.set(DESK_PATH[0][0], DESK_PATH[0][1], DESK_PATH[0][2]);
    m.cordBead.position.y = damp(m.cordBead.position.y, CORD[1] - DESK.top - 3.7 - (running && mt < 0.6 ? 0.5 : 0), 10, dt);
    // the bells ring as it passes
    const ring = (who, bells, key) => bells.forEach((b, i) => {
      const id = `${key}:${i}`;
      if (rung.has(id)) return;
      rung.add(id);
      play(`sh-bell-${b}`, m.bells[b].group, { volume: 1 });
      m.bells[b].hit = t;
    });
    if (view?.bells) ring('m', view.bells, `m${mc.n}`);
    for (const b of Object.values(m.bells)) b.group.rotation.x = b.hit && t - b.hit < 1 ? Math.sin((t - b.hit) * 25) * 0.4 * (1 - (t - b.hit)) : 0;
    // the spare marble's test
    const tr = p.testRun;
    const tt = tr ? (now - tr.at) / 1000 : Infinity;
    if (tr && tt < TEST_SECONDS) {
      const line = runLine({ bells: tr.bells, end: tr.end, tracks: tr.tracks }, false);
      const d = line.length * ease(Math.min(1, tt / (TEST_SECONDS - 1.2)));
      m.spare.visible = true;
      m.spare.position.copy(line.at(d));
      ring('t', line.bells.filter((b) => b.d <= d).map((b) => b.bell), `t${tr.n}`);
      if (tr.n > tested && tt > TEST_SECONDS - 1.3) {
        tested = tr.n;
        play(tr.end === 'cup' ? 'sh-plop' : 'sh-clink', m.spare, { volume: 0.8 });
        ctx.toast(`The spare marble rings ${bellList(tr.bells)} and ends in ${ENDS[tr.end]}`, 5500);
      }
    } else m.spare.visible = false;
    // the train: the machine's run, a test run, or at home
    let tv = null;
    if (view?.train) tv = view.train;
    else if (p.chestOpen && mc) tv = trainView(mc.points, mc.train ?? { stop: 'cottage', reached: 5 }, 99, false);
    else if (p.trainRun && (now - p.trainRun.at) / 1000 < TRAIN_TEST_SECONDS) {
      const run = p.trainRun, rt = (now - run.at) / 1000;
      tv = trainView(run.points, run, rt, true);
      if (run.n > trained && tv.arrived) {
        trained = run.n;
        trainSay(run, true);
      }
    }
    if (tv) placeTrain(tv);
    else placeTrain({ engine: new THREE.Vector3(ENGINE_AT[0], 0, ENGINE_AT[1]), engineTan: new THREE.Vector3(1, 0, 0), wagon: new THREE.Vector3(WAGON_AT[0], 0, WAGON_AT[1]), wagonTan: new THREE.Vector3(1, 0, 0) });
    // solid wherever they've stopped, once you're clear; not while they run
    const still = m.engine.position.distanceTo(trainWas) < 0.002;
    trainWas.copy(m.engine.position);
    if (still !== trainStill) { trainStill = still; if (!still) { for (const o of trainSolids) o.userData.collider = false; ctx.emit?.('colliders-changed'); } }
    if (still) softSolids(trainSolids, () => ctx.emit?.('colliders-changed'));
    const trainMoving = Boolean(tv?.moving);
    if (trainMoving && !sounds.train) { sounds.train = audio.emitter('sh-train', { position: m.engine.position.toArray(), volume: 0.8 }); play('sh-whistle', m.engine, { volume: 0.7 }); }
    if (!trainMoving && sounds.train) { sounds.train.stop(); sounds.train = null; if (tv?.bumped) play('sh-buffers', m.engine, { volume: 0.9 }); }
    sounds.train?.setPosition?.(m.engine.position.toArray());
    // the marble rolling
    const rolling = (running && ['run', 'wheel', 'gull', 'attic', 'bedroom', 'kitchen', 'groove'].includes(view?.stage)) || (tr && tt < TEST_SECONDS - 1.2);
    if (rolling && !sounds.roll) sounds.roll = audio.emitter('sh-roll', { position: m.marble.position.toArray(), volume: 0.7 });
    if (!rolling && sounds.roll) { sounds.roll.stop(); sounds.roll = null; }
    sounds.roll?.setPosition?.((tr && tt < TEST_SECONDS ? m.spare : m.marble).position.toArray());
    softSolids(pieceSolids, () => ctx.emit?.('colliders-changed'));
    // the wheel turns while it's lifting; the gull nods; the lid lifts at the end
    m.wheel.rotation.z += dt * (view?.stage === 'wheel' ? 1.2 : 0.08);
    if (itemMeshes.gull.visible && p.items.gull === 'perch') itemMeshes.gull.rotation.x = view?.stage === 'gull' ? Math.sin(t * 8) * 0.35 : 0;
    const lidOpen = p.chestOpen && (!running || view?.open);
    m.lid.rotation.x = damp(m.lid.rotation.x, lidOpen ? 1.95 : 0, 2.5, dt);
    m.family.forEach((f, i) => { f.rotation.x = damp(f.rotation.x, lidOpen ? 0 : -1.35, 1.5 - i * 0.2, dt); f.position.y = damp(f.position.y, lidOpen ? CHEST.floor + 0.25 : CHEST.floor + 0.45, 2, dt); });
    if (lidOpen) softSolids([m.familyBlock], () => ctx.emit?.('colliders-changed'));
    if (lidOpen !== lidShown) {
      lidShown = lidOpen;
      m.lidBlocker.visible = !lidOpen;
      m.lidUpBlocker.visible = lidOpen;
      ctx.emit?.('colliders-changed');
      if (lidOpen && mc && mc.n > announced - 1 && mt < mc.seconds + 5) { play('sh-latch', m.latch, { volume: 1 }); }
    }
    // the sounds along the way, and what happened, once the marble stops
    if (running && view) {
      const key = `${mc.n}:${view.stage}`;
      if (!rung.has(key)) {
        rung.add(key);
        if (view.stage === 'cord') play('sh-cord', m.cordBead, { volume: 0.9 });
        if (view.stage === 'wheel') play('sh-wheel', m.wheel, { volume: 0.8 });
        if (view.stage === 'gull' && mc.stop !== 'gull') play('sh-gull', m.perch, { volume: 0.9 });
        if (['attic', 'bedroom', 'kitchen'].includes(view.stage)) play('sh-clink', m.marble, { volume: 0.6 });
      }
    }
    if (mc && mc.n > announced && mt >= mc.seconds - 2.5) {
      announced = mc.n;
      machineSay(mc);
    }
  }
  function trainSay(run, test) {
    const where = { tunnel: 'into the Tunnel and stops, nose to nose with Biscuit, who doesn\'t wake', short: `${run.reached} stretch${run.reached === 1 ? '' : 'es'} and runs down short of ${POINT_NAMES[run.siding]}`, spilled: `all the way to ${POINT_NAMES[run.siding]}, bumps the buffers hard and tips the wagon over`, toybox: 'into the Toy Box siding and stops gently at the buffers', cottage: 'over the Bridge, past the Lighthouse and stops gently at Gull Cottage\'s buffers', still: 'nowhere: it isn\'t wound' }[run.stop];
    if (test) ctx.toast(`${test ? 'Test run: ' : ''}the Night Mail runs ${where}`, 6000);
    return where;
  }
  function machineSay(mc) {
    const bells = bellList(mc.bells);
    const say = {
      run: mc.end === 'cup' ? `The marble rings ${bells} and drops into the catch cup. The run didn't sing Gran's song` : `The marble rings ${bells} on its way down: not Gran's song. The Night Mail doesn't move`,
      train: !mc.train || mc.train.stop === 'no-key' ? 'The marble drops into the wagon, but the Night Mail has no key' : mc.train.stop === 'still' ? 'The marble drops into the wagon, but the Night Mail isn\'t wound' : `The marble drops into the wagon and the Night Mail runs ${trainSay(mc.train, false)}`,
      gull: 'The waterwheel lifts the marble to the roof, but there\'s no gull on the perch: it rolls off the eave',
      attic: 'Down the chimney into the attic… and the marble stops: the attic\'s trapdoor stays shut',
      bedroom: 'Through the attic and down to the bedroom… where the trapdoor stays shut',
      kitchen: 'Attic, bedroom, down to the kitchen… and the kitchen\'s trapdoor stays shut',
      latch: 'Out of the back door, along the groove: tap. The latch clicks and the lid of Gran\'s chest lifts',
    }[mc.stop];
    if (mc.stop === 'latch') ctx.toast(`${say} · ACT 3 · GOOD NIGHT`, 8000);
    else { ctx.toast(`${say}. The toys put themselves back, ready to go again`, 7000); play('sh-wrong', null, { volume: 0.4 }); }
  }

  // The dawn: the sky through the window, the light, the clock, the birds
  function dawn() {
    const k = Math.min(1.1, dawnK());
    const step = Math.floor(k * 50);
    if (step !== skyStep) {
      skyStep = step;
      const kk = Math.min(1, k);
      m.skyTex.userData.redraw(kk);
      m.moon.color.set('#c9d4ff').lerp(new THREE.Color('#ffd2b0'), kk);
      m.moon.intensity = 0.8 + kk * 0.8;
      m.hemi.intensity = 0.95 + kk * 0.3;
      m.lampLight.color.set('#ffd9a8');
    }
    const minutes = Math.floor(Math.min(1, k) * 240);
    if (minutes !== clockMin) { clockMin = minutes; m.clockTex.userData.redraw(minutes); }
    if (k >= 0.8 && !sounds.birds) sounds.birds = audio.emitter('sh-birds', { position: [4, 11, -14.5], volume: 0.6 });
    if (k >= 1 && !alarmRung && state?.startedAt) {
      alarmRung = true;
      if (!P().won) {
        play('sh-alarm', m.clock, { volume: 0.9 });
        ctx.toast('Juno\'s alarm rings. She turns over and pulls the duvet over her head: a few more minutes', 6000);
      }
    }
  }

  // ---------- What the crosshair says ----------
  function prompt(obj) {
    const p = P();
    if (!p) return '';
    const u = obj.userData.via ?? obj.userData;
    const held = carrying();
    const now = ctx.hostNow();
    const busy = p.machine && now < p.machine.at + p.machine.seconds * 1000;
    switch (u.id) {
      case 'cord': return p.chestOpen ? 'The lamp\'s pull cord' : busy ? 'The machine is running…' : 'E · Pull the lamp\'s cord (starts the Good-Night Machine)';
      case 'tin': return 'E · Gran\'s tin';
      case 'zoetrope': return 'E · The zoetrope (and its eight frames)';
      case 'sketchbook': return 'E · Juno\'s sketchbook';
      case 'railway': return 'E · Juno\'s drawing on the cork board';
      case 'lift-panel': return p.lift.open ? `E · Send the elevator ${p.lift.at === 'top' ? 'down' : 'up'}` : 'E · The Freight Elevator\'s buttons';
      case 'lift-call': return p.lift.open ? (p.lift.at === 'bottom' ? 'The elevator is here' : 'E · Call the elevator down') : 'The elevator\'s call button (the elevator is locked)';
      case 'lift-cage': return p.lift.open ? `${onLift() ? 'E · Ride the elevator' : 'Step in to ride the elevator'} ${p.lift.at === 'top' ? 'down' : 'up'}` : 'The Freight Elevator (locked)';
      case 'press': {
        if (p.press) {
          const left = Math.ceil((p.press.at + SET_SECONDS * 1000 - now) / 1000);
          return left > 0 ? `The sugar is setting… ${left}` : 'E · Open the press';
        }
        const lump = itemAt(p, 'press');
        if (held && LUMPS[held]) return lump ? 'There\'s already a lump in the press' : `E · Put ${itemName(held)} in the press`;
        if (lump) return held ? `${cap(itemName(lump))} is in the press` : 'E · Pour in the sugar and shut the lid';
        return 'Gran\'s sugar press';
      }
      case 'press-tray': { const it = itemAt(p, 'press-tray'); return it ? (held ? `Hands full (${itemName(held)})` : `E · Pick up ${itemName(it)}`) : 'The press\'s tray'; }
      case 'sugar': return 'A jar of sugar sticks';
      case 'flipper': return `E · Flip lever ${u.n + 1} (it tips ${p.flips[u.n] ? 'right' : 'left'})`;
      case 'test-run': return busy ? 'The machine is running…' : 'E · TEST: send the spare marble down the run';
      case 'run-tag': case 'engine-tag': case 'gull-note': case 'cottage-sign': return 'E · Read the note';
      case 'points': return `E · Throw ${POINTS[u.points].name} (set to ${POINT_NAMES[p.points[u.points]]})`;
      case 'engine': {
        if (held === 'sugar-key') return 'E · Fit the sugar key into the Night Mail';
        if (held?.startsWith('sugar-')) return `E · Try ${itemName(held)} in the keyhole`;
        if (p.items['sugar-key'] !== 'engine') return 'The Night Mail (its keyhole is empty: butterfly-shaped)';
        return `E · The Night Mail's key (wound ${p.turns} turn${p.turns === 1 ? '' : 's'})`;
      }
      case 'test-train': return 'E · TEST RUN: send the empty train off and back';
      case 'album': return 'E · Gran\'s photo album';
      case 'music-box': return 'E · Open the music box';
      case 'spot': {
        const piece = p.house[u.spot];
        if (held && PIECES.includes(held)) return piece ? `${cap(SPOT_NAMES[u.spot])} · taken` : `E · Set ${itemName(held)} down ${SPOT_NAMES[u.spot]}`;
        if (piece) return held ? `Hands full (${itemName(held)})` : `E · Pick up ${itemName(piece)}`;
        return `An empty spot ${SPOT_NAMES[u.spot]}`;
      }
      case 'perch': return held === 'gull' ? 'E · Set the gull on his perch' : p.items.gull === 'perch' ? 'The gull on his perch' : 'The gull\'s perch (empty)';
      case 'chart': return 'E · Juno\'s height chart';
      case 'clock': return 'E · Juno\'s alarm clock';
      case 'chest': {
        if (insideChest()) return held ? `E · Set ${itemName(held)} down in the chest` : 'E · Climb out (back onto the bed)';
        if (!p.chestOpen || !lidShown) return 'E · Gran\'s sea chest';
        return held ? `E · Put ${itemName(held)} in the chest` : 'Gran\'s chest is open: climb in from the bed';
      }
      case 'item': {
        if (!u.reachable) return '';
        return held ? `Hands full (${itemName(held)})` : `E · Pick up ${itemName(u.item)}`;
      }
    }
    return '';
  }
  const insideChest = () => { const c = camera.position; return c.x > CHEST.x0 && c.x < CHEST.x1 && c.z > CHEST.z0 && c.z < CHEST.z1 && feet() < 3; };

  // ---------- Using things ----------
  async function act(action, payload) {
    const res = await ctx.request(action, payload);
    react(action, payload ?? {}, res, true);
    return res;
  }
  function react(action, payload, res, mine) {
    if (!res) return;
    if (!res.ok) {
      if (!mine || res.reason === 'stopped') return;
      if (res.reason === 'still-setting') return ctx.toast(`Not yet: the sugar is still soft (${res.left}s).`);
      ctx.toast(REASONS[res.reason] ?? "That didn't work.");
      if (['wrong-code', 'wont-fit'].includes(res.reason)) play('sh-wrong', null, { volume: 0.6 });
      return;
    }
    switch (action) {
      case 'hint': {
        const h = hintPuzzle(res.puzzle);
        if (!mine && h) ctx.toast(`Pip · ${h.name}: ${h.hints[res.level - 1]}`, 9000);
        play('sh-hint', null, { volume: 0.5 });
        break;
      }
      case 'take':
        if (mine) play('sh-thump', null, { volume: 0.5, rate: 1.2 });
        if (mine && res.item === 'pip') ctx.toast('Pip, in your arms: "Mind the crack. Ask me anything about Gran\'s toys (H)."', 5500);
        break;
      case 'put-back': case 'put': if (mine) play('sh-thump', null, { volume: 0.5 }); break;
      case 'open-press':
        if (mine) ctx.toast(res.made === 'sugar-key' ? 'The lid lifts: a pink sugar key with a butterfly bow, set hard' : `The lid lifts: ${itemName(res.made)}. Delicious, and no use at all`, 5000);
        break;
      case 'pour': if (mine) ctx.toast('Sugar sticks over the warm lamp, poured, lid down. Count to twenty…', 4000); break;
      case 'lift-code': break;
    }
  }

  function interact(obj) {
    const p = P();
    if (!p) return;
    const u = obj.userData.via ?? obj.userData;
    const held = carrying();
    switch (u.id) {
      case 'cord': return p.chestOpen ? ctx.toast('The chest is open. Climb in!') : act('cord');
      case 'tin': return openTin();
      case 'zoetrope': return openZoetrope();
      case 'sketchbook': return openNote('Juno\'s sketchbook', STORY.sketchbook, { hand: true, ruled: true });
      case 'railway': return openPicture('Juno\'s drawing of the Night Mail', 1100, 840, drawRailway, STORY.railway[1]);
      case 'lift-panel':
        if (!p.lift.open) return openLift();
        return act('lift', { to: p.lift.at === 'top' ? 'bottom' : 'top' });
      case 'lift-call': return p.lift.open ? act('lift', { to: 'bottom' }) : ctx.toast('The call button clicks, but the elevator stays at the top of the desk: it\'s locked till its buttons are pressed the right way.', 5500);
      case 'lift-cage': return p.lift.open ? onLift() ? act('lift') : ctx.toast('Step in first, then press E', 2500) : ctx.toast('The elevator\'s gate is shut. The button panel is on its post by the desk\'s edge.');
      case 'press': {
        if (p.press) return act('open-press');
        const lump = itemAt(p, 'press');
        if (held && LUMPS[held]) return act('put', { place: 'press' });
        if (held) return ctx.toast('Only the lumps of clay go in the press.');
        if (lump) return act('pour');
        return openNote('Gran\'s sugar press', [STORY.press]);
      }
      case 'press-tray': { const it = itemAt(p, 'press-tray'); if (it && !held) return act('take', { item: it }); return ctx.toast(it ? REASONS['hands-full'] : 'The press\'s tray, where the sugar things come out.'); }
      case 'sugar': return ctx.toast('A jar of sugar sticks in every color. They melt in the warm cap of the lamp and pour into the press.', 5000);
      case 'flipper': return act('flip', { n: u.n });
      case 'test-run': return act('test-run');
      case 'run-tag': return openNote('A tag on the marble run', [STORY.runTag], { hand: true });
      case 'engine-tag': return openNote('A tag by the Night Mail', [STORY.engineTag], { hand: true });
      case 'gull-note': return openNote('A note by the gull', [STORY.gullNote], { hand: true });
      case 'cottage-sign': return openNote('A sign by Gull Cottage', [STORY.cottageSign], { hand: true });
      case 'points': return act('points', { points: u.points });
      case 'engine':
        if (held?.startsWith('sugar-')) return act('put', { place: 'engine' });
        if (held) return ctx.toast(REASONS['wrong-item']);
        if (p.items['sugar-key'] !== 'engine') return ctx.toast('The Night Mail, a clockwork engine with a wagon. Its key is missing: the keyhole on its side is shaped like a butterfly.', 5500);
        return openEngine();
      case 'test-train': return act('test-train');
      case 'album': return openAlbum();
      case 'music-box': return openMusicBox();
      case 'spot': {
        const piece = p.house[u.spot];
        if (held && PIECES.includes(held)) return piece ? ctx.toast(REASONS['place-full']) : act('put', { place: u.spot });
        if (held) return ctx.toast('Only the dolls\'-house furniture goes there.');
        if (piece) return act('take', { item: piece });
        return undefined;
      }
      case 'perch':
        if (held === 'gull') return act('put', { place: 'perch' });
        if (p.items.gull === 'perch' && !held) return act('take', { item: 'gull' });
        return ctx.toast('An empty perch on the cottage\'s roof, at the top of the waterwheel\'s chute. Something with a beak belongs here.', 5000);
      case 'chart': return openPicture('Juno\'s height chart', 300, 900, drawHeightChart, 'Pencil lines on the door frame, one every birthday.');
      case 'clock': {
        const mins = Math.floor(Math.min(1, dawnK()) * 240);
        return ctx.toast(`Juno's alarm clock says ${3 + Math.floor(mins / 60)}:${String(mins % 60).padStart(2, '0')}. The alarm hand is at seven.`, 4500);
      }
      case 'chest': {
        if (insideChest()) {
          if (held) return act('put', { place: 'chest' });
          ctx.teleport([11.0, BED_WALK + 0.05, -1.0]);
          return act('in-chest', { inside: false });
        }
        if (p.chestOpen && lidShown && held) return act('put', { place: 'chest' });
        return openNote('Gran\'s sea chest', [STORY.chest, `Taped to it, Mom's note: "${STORY.mom}"`]);
      }
      case 'item':
        if (!u.reachable) return;
        return act('take', { item: u.item });
    }
  }

  // Nothing's left where the Night Mail runs, or in the elevator's shaft
  const linePts = Object.values(m.lines).flatMap((c) => c.getSpacedPoints(Math.ceil(c.getLength() * 2)));
  const inShaft = (x, z) => x > LIFT.x0 - 0.3 && x < LIFT.x1 + 0.3 && z > LIFT.z0 - 0.3 && z < LIFT.z1 + 0.3;
  const offTheLine = (x, y, z) => !inShaft(x, z) && (y > 0.9 || !linePts.some((p) => Math.hypot(p.x - x, p.z - z) < 1));
  // Q: set down what you carry where you stand, on whatever's there
  function setDown() {
    const held = carrying();
    if (!held) return;
    const c = camera.position, f = feet();
    const onDesk = c.x > DESK.x0 && c.x < DESK.x1 && c.z > DESK.z0 && c.z < DESK.z1 && Math.abs(f - DESK.top) < 0.3;
    const onBed = c.x > BED.x0 && c.x < BED.x1 && c.z > BED.z0 && c.z < BED.z1 && f > BED.top - 0.2 && f < BED_WALK + 0.3;
    if (insideChest() && P().chestOpen) return act('put', { place: 'chest' });
    const at = dropSpot({ map: { root, interactables }, camera, half: PIECES.includes(held) ? 0.6 : 0.26, avoid: Object.values(itemMeshes), allowed: offTheLine });
    const home = anchors[ITEMS[held].home]?.[0]?.pos;
    if (!at && home && Math.hypot(home[0] - c.x, home[1] - c.y + 1, home[2] - c.z) < 3) return act('put-back'); // where it came from is right here
    if (!at) return ctx.toast('No room to put it down here. Try a step away', 2500);
    return act('put', { place: onDesk ? 'desk' : onBed ? 'bed' : at[1] < 0.45 ? 'floor' : 'set', at: [at[0], at[1] + 0.02, at[2]] });
  }
  // Where something lies, in words (Pip knows where everybody left things)
  const LANDMARKS = [[-13.5, -2.5, 'Run\'s End'], [-5.2, -5.6, 'the tunnel'], [13.4, 3, 'the chest'], [-15, 10, 'the bookshelf'], [4, 8, 'Gull Cottage'], [0, 0, 'the middle of the rug'], [9, -6, 'the bed'], [4, -12, 'the window']];
  function whereLies([x, y, z]) {
    if (x > COTTAGE.x0 - 0.2 && x < COTTAGE.x1 + 0.2 && z > COTTAGE.z0 - 0.2) return y > COTTAGE.eaves ? 'on Gull Cottage\'s roof' : `in Gull Cottage's ${y > COTTAGE.attic - 0.3 ? 'attic' : y > COTTAGE.first - 0.3 ? 'bedroom' : 'kitchen'}`;
    const over = (b, top) => x > b.x0 && x < b.x1 && z > b.z0 - 0.2 && z < b.z1 && y > top - 0.3;
    if (over(DESK, DESK.top)) return 'on the desk';
    if (over(SILL, SILL.top)) return 'on the window sill';
    if (over(BED, BED.top)) return 'on the bed';
    const [, , name] = LANDMARKS.reduce((a, b) => (Math.hypot(b[0] - x, b[1] - z) < Math.hypot(a[0] - x, a[1] - z) ? b : a));
    return y < 0.7 ? `on the floor by ${name}` : `up on something by ${name}`;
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
  const canvas = (w, hh, draw, style = '') => {
    const c = h('canvas', { width: w, height: hh, style: `width:auto;max-width:100%;max-height:56vh;margin:0 auto;display:block;border-radius:14px;box-shadow:0 6px 0 rgba(61,43,79,0.18);${style}` });
    const g = c.getContext('2d');
    c.redraw = (...args) => draw(g, w, hh, ...args);
    c.redraw();
    document.fonts?.ready.then(() => c.redraw());
    return c;
  };
  function openPicture(title, w, hh, draw, note) {
    play('sh-page', null, { volume: 0.4 });
    open(title, (b) => {
      b.append(canvas(w, hh, draw));
      if (note) b.append(h('p', { class: 'note', textContent: note }));
    }, { wide: w / hh > 1.1 });
  }
  function openNote(title, texts, { hand = false, ruled = false } = {}) {
    play('sh-page', null, { volume: 0.4 });
    open(title, (b) => b.append(h('div', { class: 'paper', style: hand ? 'font-family:"Patrick Hand",cursive;font-size:1.25em' : '', textContent: texts.join('\n\n') })));
    void ruled;
  }
  function openTin() {
    play('sh-page', null, { volume: 0.4 });
    open('Gran\'s tin', (b) => {
      b.append(h('div', { class: 'paper', textContent: `Inside the lid, in Gran's hand: "${STORY.tin[0]}"\n${STORY.tin[1]} ${STORY.tin[2]}` }),
        canvas(900, 760, (g, w, hh) => drawNote(g, w, hh, { title: STORY.plan[0], texts: STORY.plan.slice(1), hand: true, size: 34, color: '#eef4ff' }), 'max-height:50vh'));
    }, { wide: true });
  }

  // The zoetrope: put the eight frames in the drum, then spin it
  function openZoetrope() {
    play('sh-whirr', m.zoetrope, { volume: 0.4 });
    let draw = () => {}, view = null;
    const pick = ctx.hand('zoetrope', () => draw());
    openDrum = (order) => { if (view?.isConnected) spin(order, view); };
    open('The zoetrope', (b) => {
      draw = () => {
        const p = P();
        const order = [...p.zoetrope];
        const loose = FRAME_IDS.filter((f) => !order.includes(f));
        const frameCanvas = (id, extra = '') => canvas(240, 200, (g, w, hh) => drawFrame(g, w, hh, frameById(id)), `max-height:none;width:108px;box-shadow:none;${extra}`);
        const send = (next) => act('zoetrope', { order: next });
        const slots = h('div', { style: 'display:grid;grid-template-columns:repeat(4,auto);justify-content:center;gap:8px;margin:8px 0' }, order.map((f, i) => h('button', {
          type: 'button', style: 'margin:0;padding:4px;display:flex;flex-direction:column;align-items:center;gap:2px;min-height:96px;min-width:116px', 'aria-label': `slot ${i + 1}`,
          on: { click: () => { const next = [...order]; if (pick.v) { const from = next.indexOf(pick.v); if (from >= 0) next[from] = null; next[i] = pick.v; pick.set(null); send(next); } else if (f) { next[i] = null; send(next); } } },
        }, f ? frameCanvas(f) : h('div', { textContent: 'empty', style: 'height:90px;display:flex;align-items:center;opacity:.6' }), h('small', { textContent: `slot ${i + 1}` }))));
        const tray = h('div', { style: 'display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:8px 0' }, loose.map((f) => pick.mark(h('button', {
          type: 'button', style: `margin:0;padding:4px;${pick.v === f ? 'outline:4px solid #7f70ff' : ''}`, 'aria-label': `frame ${f}`,
          on: { click: () => pick.set(pick.v === f ? null : f) },
        }, frameCanvas(f)), f)));
        const full = order.every(Boolean);
        if (!view || JSON.stringify(order) !== view.dataset.order) view = h('div', { style: 'display:flex;justify-content:center;margin:6px 0', 'data-order': JSON.stringify(order) });
        b.replaceChildren(h('div', { class: 'paper', textContent: 'The zoetrope\'s strip has come out of its drum: eight frames of Gran, in clay, at the Freight Elevator\'s buttons. Click a loose frame, then a slot to put it there (click a full slot to take it out). Then spin the drum and watch through the slits.' }),
          ...[slots, loose.length ? h('div', { textContent: 'On the desk:', style: 'text-align:center;font-weight:600' }) : null, tray,
            h('button', { type: 'button', class: 'primary', disabled: !full, textContent: full ? 'Spin the drum' : 'Fill every slot to spin it', on: { click: () => ctx.show('spin', { order }) } }), view].filter(Boolean));
      };
      draw();
      panelRefresh = draw;
    }, { wide: true });
  }
  let openDrum = null; // shows the frames go round in the open panel
  function show(name, { order }) {
    if (name === 'spin' && Array.isArray(order) && order.length && order.every((id) => FRAME_IDS.includes(id))) {
      play('sh-whirr', m.zoetrope, { volume: 0.7 });
      spinUntil = ctx.hostNow() + 6000;
      openDrum?.(order);
    }
    if (name === 'music-box') {
      play('sh-musicbox', m.musicBox, { volume: 0.8 });
      m.musicLid.rotation.x = -1.9;
      setTimeout(() => { m.musicLid.rotation.x = -1.2; }, 10500);
    }
  }
  function spin(order, view) {
    const c = canvas(480, 400, (g, w, hh, i = 0) => drawFrame(g, w, hh, frameById(order[i % order.length])), 'max-height:34vh');
    view.replaceChildren(c);
    let i = 0;
    const timer = setInterval(() => {
      if (!c.isConnected || i >= order.length * 3) { clearInterval(timer); return; }
      c.redraw(++i);
    }, 360);
  }

  // The elevator's buttons: press four
  function openLift() {
    let draw = () => {};
    const buttons = ctx.draft('lift', { pressed: [] }, () => draw());
    play('sh-button', null, { volume: 0.4 });
    open('The Freight Elevator', (b) => {
      draw = () => {
        const { pressed } = buttons.v;
        const row = h('div', { style: 'display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin:12px 0' }, LIFT_BUTTONS.map((btn) => h('button', {
          type: 'button', style: 'margin:0;padding:6px;display:flex;flex-direction:column;align-items:center;gap:2px', 'aria-label': BUTTON_NAMES[btn],
          on: { click: () => {
            const next = [...buttons.v.pressed, btn];
            if (next.length > 4) return; // the four of them are being tried
            buttons.set({ pressed: next }); play('sh-button', null, { volume: 0.6 });
            if (next.length === 4) act('lift-code', { buttons: next }).then((r) => { if (r.ok) ctx.closePanel(); else buttons.reset(); });
          } },
        }, canvas(120, 120, (g, w, hh) => { g.clearRect(0, 0, w, hh); drawButton(g, w / 2, hh / 2, w * 0.36, btn, pressed.includes(btn)); }, 'max-height:none;width:86px;box-shadow:none'), h('small', { textContent: BUTTON_NAMES[btn] }))));
        b.replaceChildren(h('div', { class: 'paper', textContent: `Four big buttons on a post, and a tag tied to it: "${STORY.liftTag}"` }), row,
          h('p', { class: 'note', textContent: pressed.length ? `Pressed: ${pressed.map((x) => BUTTON_NAMES[x]).join(', ')}` : 'Press the four buttons in order.' }));
      };
      draw();
      panelRefresh = () => { if (P().lift.open) ctx.closePanel(); };
    });
  }

  // The Night Mail's key: wind it, let it run down, or try it
  function openEngine() {
    play('sh-wind', m.engine, { volume: 0.4 });
    open('The Night Mail', (b) => {
      const draw = () => {
        const p = P();
        b.replaceChildren(h('div', { class: 'paper', textContent: `The sugar key stands in the engine's side. Its tag: "${STORY.engineTag}"` }),
          h('div', { textContent: `Wound: ${p.turns} turn${p.turns === 1 ? '' : 's'} (of ${MAX_TURNS} at most)`, style: 'text-align:center;font-size:1.3em;font-weight:700;margin:10px 0' }),
          h('div', { style: 'display:flex;justify-content:center;gap:8px;flex-wrap:wrap' },
            h('button', { type: 'button', class: 'primary', textContent: 'Wind one turn', on: { click: () => act('wind') } }),
            h('button', { type: 'button', textContent: 'Let it run down (0)', on: { click: () => act('unwind') } }),
            h('button', { type: 'button', textContent: 'Test run', on: { click: () => act('test-train').then((r) => { if (r.ok) ctx.closePanel(); }) } })),
          h('p', { class: 'note', textContent: `Points: ${POINT_NAMES[p.points.p1]}, then ${POINT_NAMES[p.points.p2]}. A test run sends the empty train off and back (and runs the spring down). Pulling the lamp's cord runs it for real.` }));
      };
      draw();
      panelRefresh = draw;
    });
  }

  function openAlbum() {
    play('sh-page', null, { volume: 0.5 });
    open('Gran\'s photo album', (b) => {
      b.append(h('div', { class: 'paper', textContent: 'Gull Cottage, Gran\'s real house by the sea, photographed cut open like the dolls\' house, one summer at a time.' }),
        h('div', { style: 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:8px 0' }, PHOTO_YEARS.map((y) => canvas(560, 520, (g, w, hh) => drawPhoto(g, w, hh, y), 'max-height:28vh;box-shadow:0 4px 0 rgba(61,43,79,0.18)'))));
    }, { wide: true });
  }
  function openMusicBox() {
    ctx.show('music-box');
    open('The music box', (b) => b.append(h('div', { class: 'paper', style: 'font-family:"Patrick Hand",cursive;font-size:1.35em;text-align:center', textContent: STORY.musicBox.join('\n') }),
      h('p', { class: 'note', textContent: 'A tiny brass drum turns and plucks the tune.' })));
  }

  function openHints() {
    play('sh-hint', null, { volume: 0.5 });
    open('Ask Pip', (b) => {
      const body = h('div', { class: 'list' });
      const about = h('p', { class: 'note' });
      const said = ctx.draft('hints', { text: 'Pip knew all of Gran\'s toys. Pick what you\'re stuck on: a nudge, then a clue, then the answer, for everyone.\n(Hints are free. The end card counts them.)' }, () => { out.textContent = said.v.text; });
      const out = h('div', { class: 'screen-text', textContent: said.v.text });
      const draw = () => {
        const p = P();
        const left = Object.keys(p.dropped).filter((id) => ['desk', 'floor', 'bed', 'set'].includes(p.items[id]));
        about.textContent = left.length ? `Left lying about: ${left.map((id) => `${itemName(id)} (${whereLies(p.dropped[id])})`).join(', ')}.` : '';
        const ids = [...new Set([...availableHints(p), ...Object.keys(p.hints)])];
        body.replaceChildren(...ids.map((id) => {
          const hp = hintPuzzle(id);
          const used = p.hints[id] ?? 0;
          return h('button', { type: 'button', on: { click: () => act('hint', { puzzle: id }).then((r) => { if (r.ok) said.set({ text: `${hp.name} · ${r.level}/3\n${hp.hints[r.level - 1]}` }); }) } },
            hp.name, h('small', { textContent: used ? `${used} of 3 hints seen` : 'No hints yet' }));
        }));
      };
      draw();
      b.append(out, body, about);
      panelRefresh = draw;
    });
  }

  // R: look at what you carry
  function read(id) {
    if (!id) return ctx.toast('Your hands are empty.');
    play('sh-page', null, { volume: 0.3 });
    return open(cap(itemName(id)), (b) => b.append(h('div', { class: 'paper', textContent: ITEM_NOTES[id] ?? '' })));
  }
  void FRAMES; void FLIPPERS; void info; void PAL;

  return {
    root,
    background: '#2d2f6b',
    bounds: [],
    interactables,
    // the toy train shoulders you off the track while it runs
    movers: () => (trainStill ? [] : [[m.engine, 0.52, 0.62, 2.5], [m.wagon, 0.36, 0.55, 1.22]].flatMap(([g, d, r, y1]) => [-d, d].map((k) => ({ x: g.position.x + Math.cos(g.rotation.y) * k, z: g.position.z - Math.sin(g.rotation.y) * k, r, y1 })))),
    named: { lamp: m.cordBead },
    lobbyView: { position: [1.5, 9.5, 7.5], lookAt: [-8, 4.5, -8] },
    intro: INTRO,
    help: 'WASD move · Shift sprint · Space jump (bounce on the pillow!) · C crouch · E use · R look at what you carry · Q set it down · H ask Pip · Enter chat · Esc menu',
    apply,
    show,
    prompt,
    interact,
    release() {},
    event(msg) { react(msg.action, msg.payload ?? {}, msg.result, false); },
    update,
    key(e) {
      if (e.code === 'KeyR') { read(carrying()); return true; }
      if (e.code === 'KeyQ') { setDown(); return true; }
      if (e.code === 'KeyH') { if (P()) openHints(); return true; }
      return false;
    },
    hud(s, hostNow) {
      const p = s.puzzle;
      let status;
      if (p.won) status = 'SAFE IN THE CHEST';
      else if (!s.startedAt) status = ACT[p.act];
      else {
        const k = Math.max(0, hostNow - s.startedAt) / (DAWN_MINUTES * 60000);
        status = `${skyName(Math.min(1, k))} · ${ACT[p.act]}`;
      }
      const held = carrying();
      const holding = held ? `Carrying <b>${escape(itemName(held))}</b> · <kbd>R</kbd> look · <kbd>Q</kbd> set down` : '';
      return { status, holding };
    },
    heldBy: (s, id, inView) => (inView || id === me() ? itemMeshes[heldBy(s.puzzle, id)] : null), // (everybody else's is drawn by placeItem)
    playerTag: (pl) => {
      const p = state?.puzzle;
      if (!p) return '';
      const held = heldBy(p, pl.id);
      return `${held ? ` · ${itemName(held)}` : ''}${p.inside.includes(pl.id) ? ' · in the chest' : ''}`;
    },
    ending(s) {
      const secs = Math.round((s.escapedAt - s.startedAt) / 1000);
      const n = s.puzzle.hintCount;
      const beforeDawn = s.escapedAt - s.startedAt < DAWN_MINUTES * 60000;
      return {
        title: 'Small Hours',
        lines: [
          'Everyone in the chest, Pip in the middle, the lid down.',
          { text: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, stat: true },
          beforeDawn ? 'In before Juno\'s alarm' : 'In after the alarm (Juno slept through it anyway)',
          n ? `${n} hint${n === 1 ? '' : 's'} from Pip` : 'No hints: Gran would be proud',
          names() ? STORY.ending.replace('the clay people', names()) : STORY.ending,
          `Pip: "${STORY.pipEnding}"`,
        ],
        delay: 5000,
      };
    },
    dispose() {
      stopLoops();
      root.traverse((o) => { o.geometry?.dispose(); });
    },
  };
}

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
