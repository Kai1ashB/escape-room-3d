import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, addPlayer, movePlayer, interact, roomFull } from '../client/rooms.js';
import { info, availableHints, skipTo, heldBy, wearing, isRight, doorOpen, ladderUp, pageNumber } from '../client/maps/kapow/rules.js';
import {
  TARGETS, START_SFX, SFX, LADDER_TOP, STRIKER, DECK_Y, TURNSTILE, DIAL, LETTY, HUSH, ANSWER, STRIP, WALL, TEA, PASSWORD, ZEP_ARRIVE,
  roomAt, PANELS, ENTRANCES, HINTS, ITEMS, pageAt,
} from '../client/maps/kapow/data.js';
import { mapById, MAP_IDS } from '../client/maps/index.js';
import { truckAt } from '../client/maps/kapow/route.js';

const MIN = 60000;
function setup(n = 2, t0 = 1000) {
  const room = createRoom('KAPOW', 'kapow', t0);
  const ids = ['a', 'b', 'c', 'd', 'e', 'f'].slice(0, n);
  ids.forEach((id, i) => addPlayer(room, id, id.toUpperCase(), undefined, undefined, t0 + i));
  const now = t0 + 5 * MIN;
  const go = (id, action, payload, at = now) => interact(room, id, action, payload, at);
  const put = (id, x, z, y = 1.6) => movePlayer(room, id, [x, y, z], 0, false);
  const near = (id, target) => { const a = TARGETS[target].at; put(id, a[0] + 0.3, a[2] + 0.3, target === 'cat' ? LADDER_TOP[1] + 1.6 : 1.6); };
  // carry a sound from one thing to another (peel, stick)
  const move = (id, from, to) => { near(id, from); assert.equal(go(id, 'peel', { target: from }).ok, true, `peel ${from}`); near(id, to); return go(id, 'stick', { target: to }); };
  return { room, p: room.puzzle, go, put, near, move, now };
}

test('the map is listed with its info', () => {
  assert.ok(MAP_IDS.includes('kapow'));
  assert.equal(mapById('kapow').info, info);
  assert.equal(info.look, 'comic');
  assert.deepEqual([info.minPlayers, info.maxPlayers, info.difficulty], [2, 6, 7]);
});

test('2 to 6: the issue starts with the second sidekick; everyone starts in the clubhouse', () => {
  const room = createRoom('KAPOW', 'kapow', 0);
  addPlayer(room, 'a', 'A', undefined, undefined, 10);
  assert.equal(room.puzzle.started, false);
  addPlayer(room, 'b', 'B', undefined, undefined, 20);
  assert.equal(room.startedAt, 20);
  for (const id of ['c', 'd', 'e', 'f']) addPlayer(room, id, id);
  assert.ok(roomFull(room));
  for (const pl of room.players.values()) assert.equal(roomAt(pl.position), 'hq');
});

test('the layout: panels apart, entrances on their borders, the zeppelin off the page', () => {
  const ks = Object.keys(PANELS);
  for (const a of ks) for (const b of ks) if (a < b) {
    const A = PANELS[a], B = PANELS[b];
    assert.ok(A.x1 <= B.x0 || B.x1 <= A.x0 || A.z1 <= B.z0 || B.z1 <= A.z0, `${a}/${b}`);
  }
  for (const [k, e] of Object.entries(ENTRANCES)) {
    const P = PANELS[k];
    const [lo, hi] = e.side === 'n' || e.side === 's' ? [P.x0, P.x1] : [P.z0, P.z1];
    assert.ok(e.a > lo && e.b < hi && e.b - e.a >= 1.5, k);
  }
  for (const [k, t] of Object.entries(TARGETS)) if (k !== 'marigold') assert.notEqual(roomAt(t.at), 'outside', k);
  assert.equal(roomAt(TARGETS.marigold.at), 'zeppelin');
  assert.equal(roomAt(ZEP_ARRIVE), 'zeppelin');
});

test('the ladder truck never drives through anything on its way to the park', () => {
  const H = 0.15, walls = { tree: [-15.35, 4.15, -14.65, 4.85], windmill: [-11.35, 5.75, -8.65, 7.4], fountain: [-10.8, 0.1, -8.6, 2.3], bench: [-17.58, 1.37, -16.93, 3.03] };
  for (const [k, b] of Object.entries(PANELS)) for (const [side, z] of [['n', b.z0], ['s', b.z1]]) {
    const e = ENTRANCES[k].side === side ? ENTRANCES[k] : null;
    (e ? [[b.x0 - H, e.a], [e.b, b.x1 + H]] : [[b.x0 - H, b.x1 + H]]).forEach(([p, q], i) => { walls[k + side + i] = [p, z - H, q, z + H]; });
    walls[`${k}w`] = [b.x0 - H, b.z0 - H, b.x0 + H, b.z1 + H]; walls[`${k}e`] = [b.x1 - H, b.z0 - H, b.x1 + H, b.z1 + H];
  }
  // the body and the ladder that sticks out in front, as turned rectangles: [half width, back, front]
  const apart = ([w, z0, z1], { x, z, h }, [ax, az, bx, bz]) => {
    const c = Math.cos(h), s = Math.sin(h), own = [[-w, z0], [w, z0], [w, z1], [-w, z1]].map(([a, b]) => [x + a * c + b * s, z - a * s + b * c]);
    const wall = [[ax, az], [bx, az], [bx, bz], [ax, bz]].map(([p, q]) => [(p - x) * c - (q - z) * s, (p - x) * s + (q - z) * c]);
    const lo = (l, k) => Math.min(...l.map((p) => p[k])), hi = (l, k) => Math.max(...l.map((p) => p[k]));
    return Math.max(ax - hi(own, 0), lo(own, 0) - bx, az - hi(own, 1), lo(own, 1) - bz, lo(wall, 0) - w, -w - hi(wall, 0), lo(wall, 1) - z1, z0 - hi(wall, 1));
  };
  for (let i = 0; i <= 400; i++) {
    const at = truckAt(i / 400);
    for (const [name, r] of Object.entries(walls)) for (const part of [[0.93, -1.82, 1.82], [0.36, 1.82, 2.74]]) assert.ok(apart(part, at, r) > 0.1, `${name} at ${i / 400}`);
  }
  assert.deepEqual([truckAt(1).x, truckAt(1).z, truckAt(1).h], [-11.3, 4.5, -Math.PI / 2]);
});

test('every leaked sound is on the wrong thing, and each belongs to exactly one thing', () => {
  for (const [target, sfx] of Object.entries(START_SFX)) assert.notEqual(TARGETS[target].right, sfx, target);
  const rights = Object.values(TARGETS).map((t) => t.right);
  assert.equal(new Set(rights).size, rights.length);
  for (const r of rights) assert.ok(SFX[r] && ITEMS[r].sfx);
  const p = setup().p;
  for (const [target, sfx] of Object.entries(START_SFX)) assert.equal(wearing(p, target), sfx);
  assert.equal(p.items.ow, 'striker');
});

test('the clubhouse: swap CREAK and RING; a thing with its own sound keeps it', () => {
  const s = setup();
  assert.deepEqual(availableHints(s.p), ['door']);
  s.near('a', 'phone');
  assert.equal(s.go('a', 'peel', { target: 'phone' }).sfx, 'creak');
  assert.equal(s.go('a', 'peel', { target: 'phone' }).reason, 'hands-full');
  s.put('a', -14, -8);
  assert.equal(s.go('a', 'stick', { target: 'door' }).reason, 'too-far');
  s.near('a', 'door');
  const r = s.go('a', 'stick', { target: 'door' });
  assert.equal(r.fixed, true);
  assert.equal(r.got, 'ring');
  assert.equal(heldBy(s.p, 'a'), 'ring');
  assert.ok(doorOpen(s.p));
  assert.equal(s.go('a', 'stick', { target: 'door' }).reason, 'keeps-it');
  s.near('a', 'phone');
  assert.equal(s.go('a', 'stick', { target: 'phone' }).fixed, true);
  assert.equal(heldBy(s.p, 'a'), null);
  assert.equal(s.go('a', 'peel', { target: 'phone' }).reason, 'keeps-it');
});

test('the loop of three: Kitbag is out of reach until the bell rings; then she drops the pass', () => {
  const s = setup();
  s.near('a', 'cat');
  assert.equal(s.go('a', 'peel', { target: 'cat' }).reason, 'too-high');
  assert.equal(s.move('a', 'bell', 'windmill').got, 'clang');
  s.near('a', 'bell');
  assert.equal(s.go('a', 'stick', { target: 'bell' }).fixed, true);
  assert.ok(ladderUp(s.p));
  // from the ground you still can't reach her; from the basket you can
  s.put('a', TARGETS.cat.at[0] + 0.5, TARGETS.cat.at[2]);
  assert.equal(s.go('a', 'peel', { target: 'cat' }).reason, 'too-far');
  assert.equal(s.move('a', 'cat', 'windmill').fixed, true);
  assert.equal(heldBy(s.p, 'a'), 'meow');
  s.near('a', 'cat');
  assert.equal(s.go('a', 'stick', { target: 'cat' }).fixed, true);
  assert.equal(s.p.items.pass, 'park');
  s.put('a', -13.8, 6);
  assert.equal(s.go('a', 'take', { item: 'pass' }).ok, true);
  s.put('a', TURNSTILE[0], TURNSTILE[2] + 1);
  assert.equal(s.go('a', 'gate').fresh, true);
  assert.equal(s.p.items.pass, null);
});

test('the funfair: BOING to bounce up, the OW only from the deck, and only into the thought bubble', () => {
  const s = setup();
  s.put('b', STRIKER[0], STRIKER[2] + 0.5);
  assert.equal(s.go('b', 'take', { item: 'ow' }).reason, 'too-high');
  s.put('b', STRIKER[0], STRIKER[2] + 0.5, DECK_Y + 1.6);
  assert.equal(s.go('b', 'take', { item: 'ow' }).ok, true);
  s.near('b', 'bubble');
  s.go('b', 'drop');
  s.move('a', 'trampoline', 'bubble');
  assert.equal(s.go('a', 'stick', { target: 'bubble' }).reason, 'not-a-thought');
  s.near('a', 'hydrant');
  assert.equal(s.go('a', 'peel', { target: 'hydrant' }).reason, 'hands-full'); // holding the SPLASH
  assert.equal(s.go('a', 'stick', { target: 'hydrant' }).fixed, true);
  assert.equal(heldBy(s.p, 'a'), 'boing');
  s.near('a', 'trampoline');
  assert.equal(s.go('a', 'stick', { target: 'trampoline' }).fixed, true);
  s.near('b', 'bubble');
  s.go('b', 'take', { item: 'ow' });
  assert.equal(s.go('b', 'stick', { target: 'bubble' }).fixed, true);
});

test('the elevator: power, a clean dial, then PILLOW', () => {
  const s = setup();
  s.put('a', DIAL[0] - 0.5, DIAL[2]);
  assert.equal(s.go('a', 'password', { word: PASSWORD }).reason, 'no-power');
  skipTo(s.room, 'city');
  assert.ok(isRight(s.p, 'windmill') && isRight(s.p, 'hydrant'));
  assert.equal(s.go('a', 'password', { word: 'PILLAR' }).reason, 'wrong-word');
  assert.equal(s.p.dialTries, 1);
  assert.equal(s.go('a', 'password', { word: 'pil low' }).fresh, true);
  assert.equal(s.p.elevator, true);
});

test('the silent manual: the wall order resolves to red, blue, green, yellow; a wrong lever resets', () => {
  const byTrue = Object.entries(WALL).sort((a, b) => a[1] - b[1]).map(([k]) => k);
  assert.deepEqual(byTrue, ['B', 'F', 'D', 'A', 'C', 'E']);
  assert.deepEqual(STRIP.map((x) => x.act).filter((a) => ['red', 'blue', 'yellow', 'green'].includes(a)), ANSWER);
  for (let i = 1; i < TEA.length; i++) assert.ok(TEA[i] < TEA[i - 1]);
  const s = setup();
  skipTo(s.room, 'zeppelin');
  s.put('a', 0, 30);
  assert.equal(s.go('a', 'lever', { color: 'red' }).step, 1);
  assert.equal(s.go('a', 'lever', { color: 'red' }).reason, 'lever-down');
  assert.equal(s.go('a', 'lever', { color: 'green' }).step, 2); // nothing gives the wrong one away yet
  s.go('a', 'lever', { color: 'blue' });
  const wrong = s.go('a', 'lever', { color: 'yellow' });
  assert.equal(wrong.reason, 'pfft');
  assert.equal(wrong.changed, true);
  assert.deepEqual(s.p.levers, []);
  assert.equal(s.go('a', 'lever', { color: 'red' }).reason, 'lever-jam');
  s.p.leverJam = 0;
  s.put('b', 13, 3);
  assert.equal(s.go('b', 'lever', { color: 'red' }).reason, 'too-far');
  let r;
  for (const c of ANSWER) r = s.go('a', 'lever', { color: c });
  assert.equal(r.reversed, true);
  assert.equal(s.p.items.pow, 'tank');
});

test('reversing sends every city sound home, even ones still on the wrong things', () => {
  const s = setup();
  s.p.elevator = true;
  s.put('a', 0, 30);
  for (const c of ANSWER) s.go('a', 'lever', { color: c });
  for (const t of Object.keys(START_SFX)) assert.ok(isRight(s.p, t), t);
  assert.equal(s.p.items.pass, 'park');
});

test('KAPOW: earmuffs on the Professor first, then the POW on Marigold', () => {
  const s = setup();
  s.put('a', LETTY[0], LETTY[2] - 1);
  assert.equal(s.go('a', 'letty').item, 'earmuffs');
  s.put('b', LETTY[0], LETTY[2] - 1);
  assert.equal(s.go('b', 'letty').reason, 'given');
  skipTo(s.room, 'reversed');
  s.put('b', 3, 29.8);
  assert.equal(s.go('b', 'take', { item: 'pow' }).ok, true);
  s.put('b', TARGETS.marigold.at[0], TARGETS.marigold.at[2] - 0.5);
  assert.equal(s.go('b', 'stick', { target: 'marigold' }).reason, 'wake');
  s.put('a', HUSH[0] + 0.5, HUSH[2] - 0.5);
  assert.equal(s.go('a', 'muffs').fresh, true);
  const r = s.go('b', 'stick', { target: 'marigold' });
  assert.equal(r.won, true);
  assert.ok(s.room.escapedAt);
  assert.equal(s.go('a', 'lever', { color: 'red' }).reason, 'finished');
});

test('pages turn every two minutes; hints follow the story; dropping things up high lands them below', () => {
  assert.equal(pageAt(0), 1);
  assert.equal(pageAt(3.9), 2);
  const s = setup();
  assert.equal(pageNumber(s.room, s.room.startedAt + 47 * MIN), 24);
  assert.equal(HINTS.length, 7);
  for (const h of HINTS) assert.equal(h.hints.length, 3);
  skipTo(s.room, 'out');
  assert.ok(availableHints(s.p).includes('loop'));
  s.put('a', STRIKER[0], STRIKER[2], DECK_Y + 1.6);
  s.go('a', 'take', { item: 'ow' });
  s.go('a', 'drop');
  assert.equal(s.p.ground.ow[1], 0);
  assert.ok(Math.hypot(s.p.ground.ow[0] - STRIKER[0], s.p.ground.ow[2] - STRIKER[2]) > 1.5);
  assert.equal(s.go('a', 'hint', { puzzle: 'manual' }).reason, 'no-hint');
  assert.equal(s.go('a', 'hint', { puzzle: 'loop' }).level, 1);
});
