import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MOVE, STAND_EYE, CROUCH_EYE, createBody, stepBody, nudge, requestJump, roomColliders, eyeHeight,
} from '../client/movement.js';
import { createRoom, addPlayer, movePlayer } from '../client/rooms.js';
import { RoomHost } from '../client/room-host.js';

const DT = 1 / 120;
const room = roomColliders(4, 3);
const box = (min, max) => ({ min, max });

// Run the controller for `seconds`, collecting events; `input` may be a function of time
function run(body, input, seconds, colliders = room, onStep) {
  const events = [];
  const n = Math.round(seconds / DT);
  for (let i = 0; i < n; i++) {
    const inp = typeof input === 'function' ? input(i * DT) : input;
    events.push(...stepBody(body, inp, DT, colliders));
    onStep?.(body);
  }
  return events;
}
const idle = { move: [0, 0] };
const types = (events) => events.map((e) => e.type);

test('standing still on the floor stays put with eye at 1.6 m', () => {
  const body = createBody([0, 0, 0]);
  const events = run(body, idle, 1);
  assert.deepEqual(events, []);
  assert.ok(body.grounded);
  assert.ok(Math.abs(body.pos[1]) < 1e-9);
  assert.equal(eyeHeight(body), STAND_EYE);
});

test('jump reaches the documented apex and comes back down', () => {
  const body = createBody([0, 0, 0]);
  requestJump(body);
  let apex = 0;
  const events = run(body, idle, 1.2, room, (b) => { apex = Math.max(apex, b.pos[1]); });
  const expected = MOVE.jumpSpeed ** 2 / (2 * MOVE.gravity);
  assert.ok(Math.abs(apex - expected) < 0.02, `apex ${apex} vs ${expected}`);
  assert.ok(apex > 1.05 && apex < 1.2, `apex ${apex} within the platform-friendly range`);
  assert.deepEqual(types(events), ['jump', 'land']);
  assert.ok(events[1].speed > 6, `landing speed ${events[1].speed}`);
  assert.ok(body.grounded && Math.abs(body.pos[1]) < 1e-9);
});

test('cannot jump in mid-air, and holding nothing does not repeat jumps', () => {
  const body = createBody([0, 0, 0]);
  requestJump(body);
  run(body, idle, 0.3);
  requestJump(body); // pressed again near the apex: too early to buffer
  const events = run(body, idle, 1);
  assert.deepEqual(types(events), ['land']);
});

test('jump buffering: pressing just before landing jumps on landing', () => {
  const body = createBody([0, 1.1, 0]); // falling from 1.1 m (≈0.32 s to land)
  run(body, idle, 0.22);
  assert.ok(!body.grounded);
  requestJump(body);
  const events = run(body, idle, 0.2);
  assert.deepEqual(types(events), ['land', 'jump']);
});

test('coyote time: a jump just after walking off an edge still works, later does not', () => {
  const ledge = [...room, box([-1, 0, -1], [1, 1, 1])];
  const offEdge = (extra) => {
    const body = createBody([0.9, 1, 0]);
    run(body, { move: [1, 0] }, 0.2, ledge); // walks off the +x edge (at x = 1.3)
    let t = 0;
    while (body.grounded) { stepBody(body, { move: [1, 0] }, DT, ledge); t += DT; assert.ok(t < 1); }
    run(body, { move: [1, 0] }, extra, ledge);
    requestJump(body);
    return types(run(body, idle, 0.05, ledge));
  };
  assert.deepEqual(offEdge(0.05), ['jump']);
  assert.deepEqual(offEdge(0.15), []); // still well above the floor, so no buffered jump yet either
});

test('lands on top of a box', () => {
  const crate = box([-0.5, 0, -0.5], [0.5, 0.9, 0.5]);
  const body = createBody([0, 1.15, 0]);
  const events = run(body, idle, 1, [...room, crate]);
  assert.deepEqual(types(events), ['land']);
  assert.ok(Math.abs(body.pos[1] - 0.9) < 1e-9, `feet at ${body.pos[1]}`);
});

test('a running jump gets onto a 1.0 m platform (and the 0.8 m desk)', () => {
  for (const top of [0.8, 1.0]) {
    const platform = box([-0.5, 0, -2], [0.5, top, -1]);
    const body = createBody([0, 0, 0]);
    run(body, { move: [0, -1] }, 0.6, [...room, platform]); // walk up to it (blocked at z = -0.7)
    assert.ok(Math.abs(body.pos[2] - -0.7) < 1e-9, `blocked at the side, z ${body.pos[2]}`);
    requestJump(body);
    run(body, { move: [0, -1] }, 0.5, [...room, platform]);
    run(body, idle, 0.5, [...room, platform]);
    assert.ok(body.grounded && Math.abs(body.pos[1] - top) < 1e-9, `on the ${top} m top: feet ${body.pos[1]}`);
  }
});

test('a box blocks walking into its side, and the walls stop you too', () => {
  const crate = box([1, 0, -1], [2, 1, 1]);
  const body = createBody([0, 0, 0]);
  run(body, { move: [1, 0] }, 1, [...room, crate]);
  assert.ok(Math.abs(body.pos[0] - (1 - MOVE.radius)) < 1e-9, `x ${body.pos[0]}`);
  assert.ok(Math.abs(body.pos[1]) < 1e-9);

  const walker = createBody([0, 0, 0]);
  run(walker, { move: [0, -1] }, 3);
  assert.ok(Math.abs(walker.pos[2] - (-4 + MOVE.radius)) < 1e-9, `z ${walker.pos[2]}`);
});

test('sliding along a wall keeps the other direction of motion', () => {
  const body = createBody([0, 0, 3.6]);
  run(body, { move: [Math.SQRT1_2, Math.SQRT1_2] }, 0.5);
  assert.ok(Math.abs(body.pos[2] - 3.7) < 1e-9);
  assert.ok(body.pos[0] > 0.8, `slid along x to ${body.pos[0]}`);
});

test('bumps head on the underside of a low beam', () => {
  const beam = box([-1, 2.2, -1], [1, 2.4, 1]);
  const body = createBody([0, 0, 0]);
  requestJump(body);
  let apex = 0;
  const events = run(body, idle, 1, [...room, beam], (b) => { apex = Math.max(apex, b.pos[1]); });
  assert.ok(Math.abs(apex - (2.2 - MOVE.standHeight)) < 1e-6, `apex ${apex}`);
  assert.deepEqual(types(events), ['jump', 'land']);
});

test('crouching lowers the eye smoothly to about 1.0 m and standing restores it', () => {
  const body = createBody([0, 0, 0]);
  stepBody(body, { move: [0, 0], crouch: true }, DT, room);
  const mid = eyeHeight(body);
  assert.ok(mid < STAND_EYE && mid > CROUCH_EYE, `transitions gradually (${mid})`);
  run(body, { move: [0, 0], crouch: true }, 0.5);
  assert.equal(eyeHeight(body), CROUCH_EYE);
  assert.ok(body.crouched);
  run(body, idle, 0.5);
  assert.equal(eyeHeight(body), STAND_EYE);
  assert.ok(!body.crouched);
});

test('cannot stand up under a low obstacle, stands once clear of it', () => {
  const shelf = box([-1, 1.4, -1], [1, 1.6, 1]);
  const body = createBody([2, 0, 0]);
  run(body, { move: [-1, 0], crouch: true }, 1.2, [...room, shelf]); // crawl under
  assert.ok(body.pos[0] < 0.5, `under the shelf at x ${body.pos[0]}`);
  run(body, idle, 1, [...room, shelf]); // let go of crouch
  assert.ok(body.pos[1] + body.height <= 1.4 + 1e-9, `head ${body.pos[1] + body.height} stays under 1.4`);
  assert.ok(body.crouched, 'still counts as crouched');
  // Sprinting is not allowed while stuck crouched either
  run(body, { move: [1, 0], sprint: true }, 0.05, [...room, shelf]);
  assert.ok(!body.sprinting);
  run(body, { move: [1, 0] }, 1.5, [...room, shelf]); // walk out
  run(body, idle, 0.5, [...room, shelf]);
  assert.equal(body.height, MOVE.standHeight);
  assert.ok(!body.crouched);
});

const distance = (input, seconds = 1) => {
  const body = createBody([-3, 0, 0]);
  run(body, input, seconds);
  return body.pos[0] + 3;
};

test('sprint is faster than walking, crouching is slower', () => {
  const walk = distance({ move: [1, 0] });
  const sprint = distance({ move: [1, 0], sprint: true });
  const crouch = distance({ move: [1, 0], crouch: true });
  assert.ok(walk > 2.7 && walk < 3, `walk ${walk}`);
  assert.ok(sprint > walk * 1.6, `sprint ${sprint} vs walk ${walk}`);
  assert.ok(crouch < walk * 0.6, `crouch ${crouch} vs walk ${walk}`);
});

test('no sprinting while crouched', () => {
  const crouch = distance({ move: [1, 0], crouch: true });
  const both = distance({ move: [1, 0], crouch: true, sprint: true });
  assert.ok(Math.abs(both - crouch) < 1e-9, `crouch+sprint ${both} vs crouch ${crouch}`);
});

test('diagonal input is not faster than straight', () => {
  const body = createBody([0, 0, 0]);
  run(body, { move: [1, 1] }, 0.5);
  const d = Math.hypot(body.pos[0], body.pos[2]);
  assert.ok(d < 1.5 + 1e-6, `diagonal ${d}`);
});

test('footsteps follow a natural cadence and stop when standing still', () => {
  const walk = run(createBody([-3, 0, 0]), { move: [1, 0] }, 2).filter((e) => e.type === 'step');
  assert.ok(walk.length >= 4 && walk.length <= 5, `${walk.length} steps in 2 s of walking`);
  assert.ok(walk.every((e) => e.sprinting === false && e.crouching === false));
  const sprint = run(createBody([-3, 0, 0]), { move: [1, 0], sprint: true }, 1.2).filter((e) => e.type === 'step');
  assert.ok(sprint.length >= 3, `${sprint.length} steps in 1.2 s of sprinting`);
  assert.ok(sprint.every((e) => e.sprinting));
  const crouch = run(createBody([-3, 0, 0]), { move: [1, 0], crouch: true }, 2).filter((e) => e.type === 'step');
  assert.ok(crouch.length >= 3 && crouch.every((e) => e.crouching));
  assert.equal(run(createBody(), idle, 2).length, 0);
  // No footsteps in the air
  const air = createBody([-3, 0, 0]);
  requestJump(air);
  const jumpEvents = run(air, { move: [1, 0] }, 0.6);
  assert.deepEqual(types(jumpEvents), ['jump']);
});

// ---------- Network: crouching travels in move messages ----------
test('movePlayer accepts a boolean crouching and rejects anything else', () => {
  const r = createRoom('ABC');
  addPlayer(r, 'a', 'A');
  assert.equal(movePlayer(r, 'a', [0, 1, 0], 0, true).crouching, true);
  assert.equal(movePlayer(r, 'a', [0, 1.6, 0], 0, false).crouching, false);
  movePlayer(r, 'a', [0, 1, 0], 0, true);
  assert.equal(movePlayer(r, 'a', [0, 1, 1], 0).crouching, true, 'left out: unchanged');
  for (const bad of ['yes', 1, null, {}]) {
    assert.equal(movePlayer(r, 'a', [9, 9, 9], 0, bad), null, `rejects ${JSON.stringify(bad)}`);
  }
  assert.deepEqual(r.players.get('a').position, [0, 1, 1]);
});

test('the room host broadcasts crouching to the other players', () => {
  const inbox = [];
  const host = new RoomHost('ABCDE', {
    send: () => {},
    broadcast: (msg, except) => { if (except !== 'a') inbox.push(msg); }, // what Ann receives
  });
  host.handle('a', { t: 'join', name: 'Ann' });
  host.handle('b', { t: 'join', name: 'Bo' });
  host.handle('b', { t: 'move', position: [1, 1, 1], rotationY: 0, crouching: true });
  const moved = inbox.filter((m) => m.t === 'moved').at(-1);
  assert.equal(moved.player.crouching, true);
  host.handle('b', { t: 'move', position: [1, 1, 1], rotationY: 0, crouching: 'nope' });
  assert.equal(inbox.filter((m) => m.t === 'moved').length, 1, 'invalid move not broadcast');
});

test('stairs: walking up steps of 0.3 m and back down, without jumping', () => {
  const floor = { min: [-20, -1, -20], max: [20, 0, 20] };
  // Five steps, each 0.3 m higher and 0.35 m deeper, then a landing at 1.5 m
  const stairs = [0, 1, 2, 3, 4].map((i) => ({ min: [-1, 0, -1 - (i + 1) * 0.35], max: [1, (i + 1) * 0.3, -1 - i * 0.35] }));
  stairs.push({ min: [-1, 0, -6], max: [1, 1.5, -2.75] });
  const colliders = [floor, ...stairs];
  const body = createBody([0, 0, 0]);
  const events = [];
  for (let i = 0; i < 120 && body.pos[2] > -4; i++) events.push(...stepBody(body, { move: [0, -1] }, 1 / 60, colliders));
  assert.ok(Math.abs(body.pos[1] - 1.5) < 0.01, `on the landing (feet at ${body.pos[1].toFixed(2)})`);
  assert.ok(!events.some((e) => e.type === 'jump'), 'no jumping needed');
  for (let i = 0; i < 160 && body.pos[2] < 0.5; i++) events.push(...stepBody(body, { move: [0, 1] }, 1 / 60, colliders));
  assert.ok(Math.abs(body.pos[1]) < 0.01, 'back down on the floor');
  assert.ok(!events.some((e) => e.type === 'land'), 'stepped down rather than falling off each step');
});

test('stairs at the full 0.35 m step (rounding errors in the heights still count as 0.35)', () => {
  const floor = { min: [-20, -1, -20], max: [20, 0, 20] };
  // Golden Hour's booth stairs: 9 steps of 0.35 m, 0.3 m deep, up to the loft at 3.15 m
  const stairs = Array.from({ length: 9 }, (_, i) => ({ min: [-0.5, 0, -1 - (i + 1) * 0.3], max: [0.5, 0.35 * (i + 1), -1 - i * 0.3] }));
  stairs.push({ min: [-0.5, 0, -6], max: [0.5, 3.15, -3.7] });
  const body = createBody([0, 0, 0]);
  for (let i = 0; i < 240 && body.pos[2] > -4.5; i++) stepBody(body, { move: [0, -1] }, 1 / 60, [floor, ...stairs]);
  assert.ok(Math.abs(body.pos[1] - 3.15) < 0.01, `at the top (feet at ${body.pos[1].toFixed(2)})`);
});

test('step-up stops at 0.35 m: the 0.8 m desk still blocks', () => {
  const colliders = [{ min: [-20, -1, -20], max: [20, 0, 20] }, { min: [-1, 0, -2], max: [1, 0.4, -1] }, { min: [-1, 0, -5], max: [1, 0.8, -4] }];
  const low = createBody([0, 0, 0]);
  for (let i = 0; i < 60; i++) stepBody(low, { move: [0, -1] }, 1 / 60, colliders);
  assert.ok(low.pos[2] > -0.71 && low.pos[1] < 0.01, 'a 0.4 m block is too high to step onto');
});

test('without gravity you swim where you look, glide to a stop, and slide along walls', () => {
  const body = createBody([0, 1, 0]);
  const up = run(body, { float: true, wish: [0, 0, 0] }, 1, []);
  assert.equal(up.length, 0);
  assert.equal(body.pos[1], 1, 'nothing pulls you down');
  run(body, { float: true, wish: [0, 0.6, -0.8] }, 2, []);
  assert.ok(Math.abs(Math.hypot(...body.vel) - MOVE.floatSpeed) < 0.05);
  assert.ok(body.pos[1] > 4 && body.pos[2] < -4);
  run(body, { float: true, wish: [0, 0, 0] }, 2, []);
  assert.ok(Math.hypot(...body.vel) < 0.02, 'glides to a stop');
  const inside = createBody([0, 0.5, 0]);
  run(inside, { float: true, wish: [1, 1, 0.2], sprint: true }, 3);
  assert.ok(inside.pos[0] <= 4 - MOVE.radius + 1e-3 && inside.pos[1] + MOVE.standHeight <= 3 + 1e-3, 'the walls and the ceiling hold');
  assert.ok(inside.pos[2] > 1, 'and you slide along them');
  // the floor's magnets come on: you drop, and walk again
  run(inside, { move: [0, 0] }, 1);
  assert.ok(inside.grounded && inside.pos[1] < 0.01);
});

test('rolling ground: you stand on it, walk up and down it, and land on it', () => {
  const groundAt = (x) => 2 + Math.sin(x / 4) * 1.5, body = createBody([0, 5, 0]);
  const run = (n, input) => { const out = []; for (let i = 0; i < n; i++) out.push(...stepBody(body, { groundAt, ...input }, 1 / 60, [])); return out; };
  assert.ok(run(90, {}).some((e) => e.type === 'land'));
  assert.equal(body.pos[1], groundAt(0)); assert.ok(body.grounded);
  for (let i = 0; i < 600; i++) { run(1, { move: [1, 0], sprint: true }); assert.ok(body.grounded, `on the ground at x ${body.pos[0]}`); assert.ok(Math.abs(body.pos[1] - groundAt(body.pos[0])) < 0.02); }
  requestJump(body); run(8, {}); assert.ok(body.pos[1] > groundAt(body.pos[0]) + 0.5); run(60, {}); assert.ok(body.grounded);
});

test('rolling ground: a wall still stops you, and a deck over a slope can be stood on', () => {
  const groundAt = (x) => 1 + Math.max(0, x) * 0.4, wall = { min: [3, -2, -5], max: [4, 9, 5] }, body = createBody([0, 1, 0]);
  for (let i = 0; i < 240; i++) stepBody(body, { groundAt, move: [1, 0] }, 1 / 60, [wall]);
  assert.ok(Math.abs(body.pos[0] - 2.7) < 0.01);
  const deck = { min: [-3, 2.8, -1], max: [0, 3, 1] }, b2 = createBody([-1, 3.4, 0]);
  for (let i = 0; i < 60; i++) stepBody(b2, { groundAt }, 1 / 60, [deck]);
  assert.ok(Math.abs(b2.pos[1] - 3) < 0.01);
});

test('things that move push you aside, never through a wall, and you can\'t run through them', () => {
  const truck = [{ x: 0, z: 0, r: 0.9, y1: 1.4 }];
  const body = createBody([-3, 0, 0.05]);
  let deepest = 9;
  for (let i = 0; i < 120; i++) {
    stepBody(body, { move: [1, 0], sprint: true }, 1 / 60, room);
    nudge(body, truck, 1 / 60, room);
    deepest = Math.min(deepest, Math.hypot(body.pos[0], body.pos[2]));
  }
  assert.ok(deepest > 1.1, `got as close as ${deepest}`);
  const by = createBody([-0.4, 0, 0]), wall = [...room, { min: [-1.2, 0, -5], max: [-0.8, 3, 5] }];
  for (let i = 0; i < 60; i++) nudge(by, truck, 1 / 60, wall);
  assert.ok(by.pos[0] >= -0.51, 'stays on this side of the wall');
  const up = createBody([0.2, 1.4, 0]);
  assert.equal(nudge(up, truck, 1 / 60, room), false, 'standing on top is left alone');
});

test('weightless, you slide round a slim bar instead of stopping dead, but not through a wall', () => {
  const go = (colliders, x = 0, wish = [0, 0, 1]) => { const b = createBody([x, 0, -2]); run(b, { float: true, wish }, 3, colliders); return b.pos; };
  const post = box([-0.08, -3, -0.08], [0.08, 5, 0.08]), beam = box([-5, 0.8, -0.08], [5, 0.96, 0.08]);
  for (const x of [0, 0.2, -0.3]) assert.ok(go([post], x)[2] > 3, `past the post from ${x}`);
  assert.ok(go([beam])[2] > 3); // under it or over it
  assert.ok(go([post, beam])[2] > 3); // a joint
  assert.ok(go([post, box([0.08, -3, -1], [0.3, 5, 0.5])], 0.02)[2] > 3); // one side's shut: the other way round
  const wall = box([-5, -5, 0], [5, 5, 0.2]), at = go([wall]);
  assert.ok(at[2] < -0.29 && Math.abs(at[0]) < 1e-6 && Math.abs(at[1]) < 1e-6);
  assert.ok(go([post, wall])[2] < 0);
});

test('a floor that came up a little into your feet lifts you onto it, never out at its far edge', () => {
  const floor = { min: [-3, -1, -20], max: [3, 0.02, 20] }, box = { min: [0.31, 0, -5], max: [1, 1, 5] }; // 2 cm up, and a tall box at your side
  const body = createBody([0.01, 0, 0]);
  for (let i = 0; i < 60; i++) stepBody(body, { move: [0.6, -0.8] }, 1 / 60, [box, floor]);
  assert.ok(Math.abs(body.pos[1] - 0.02) < 1e-3, `on the floor: ${body.pos}`);
  assert.ok(body.pos[0] > -0.05 && body.pos[0] < 0.02, `still beside the box: ${body.pos}`);
  assert.ok(body.pos[2] < -1.5, `walked on: ${body.pos}`);
});
