import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, addPlayer, removePlayer, interact } from '../client/rooms.js';
import { availableHints, heldBy, skipTo, info, itemsAt } from '../client/maps/player-two/rules.js';
import {
  SPRITE_P1, SPRITE_P2, SPRITE_ANSWER, CABINETS, SWITCH_ANSWER, CLAW_PRIZE, CLAW_SECONDS, PASSWORD,
  HIGH_SCORES, PILOTS, DISK_ORDER, NOTES, CORE, FIELD, FIELD_START, HEARTS, KEYS_SECONDS, HINT_PUZZLES,
  coreCell, coreCentre, clockText, DISKS,
} from '../client/maps/player-two/data.js';
import { mapById, MAP_IDS } from '../client/maps/index.js';

function setup(n = 2) {
  const room = createRoom('PIXL', 'player-two', 1000);
  const ids = [];
  for (let i = 0; i < n; i++) { ids.push(`p${i}`); addPlayer(room, `p${i}`, `P${i}`, undefined, undefined, 1000 + i); }
  const go = (id, action, payload, now = 5000) => interact(room, id, action, payload, now);
  return { room, p: room.puzzle, ids, go };
}
const ok = (r) => { assert.ok(r.ok, JSON.stringify(r)); return r; };
const no = (r, reason) => { assert.equal(r.ok, false, JSON.stringify(r)); assert.equal(r.reason, reason); };

// Shortest safe route through a grid from start to a goal character (breadth first)
function route(grid, start, goal, blocked) {
  const key = (x, y) => `${x},${y}`;
  const seen = new Map([[key(...start), null]]);
  const queue = [start];
  while (queue.length) {
    const [x, y] = queue.shift();
    if (grid[y][x] === goal) {
      const path = [];
      for (let k = key(x, y); k; k = seen.get(k)) path.unshift(k.split(',').map(Number));
      return path;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (ny < 0 || ny >= grid.length || nx < 0 || nx >= grid[0].length || seen.has(key(nx, ny)) || blocked.includes(grid[ny][nx])) continue;
      seen.set(key(nx, ny), key(x, y));
      queue.push([nx, ny]);
    }
  }
  return null;
}
const DIRS = { '1,0': 'right', '-1,0': 'left', '0,1': 'down', '0,-1': 'up' };

test('map registry: Player Two is a pixel map for 2-6 players, difficulty 7, about 45 minutes', () => {
  assert.ok(MAP_IDS.includes('player-two'));
  assert.equal(mapById('player-two').info.look, 'pixel');
  assert.deepEqual([info.difficulty, info.minPlayers, info.maxPlayers, info.minutes], [7, 2, 6, 45]);
});

test('the answers in the data hang together', () => {
  // The sprite is Player One's ship mirrored, and the mirror is different from the original
  assert.deepEqual(SPRITE_P2.map((r) => [...r].reverse().join('')), [...SPRITE_P1]);
  assert.notDeepEqual([...SPRITE_P2], [...SPRITE_P1]);
  assert.equal(SPRITE_ANSWER.length, 64);
  // Switches: oldest cabinet first; every year is different, and they don't already stand in order
  assert.equal(SWITCH_ANSWER, '10110101');
  assert.equal(new Set(CABINETS.map((c) => c.year)).size, 8);
  assert.notEqual(CABINETS.map((c) => (c.lit ? '1' : '0')).join(''), SWITCH_ANSWER, 'standing order is a trap');
  // The yellow pilots, best first, spell SPARK; alphabetical order doesn't
  assert.equal(PASSWORD, 'SPARK');
  const yellow = Object.keys(PILOTS).filter((k) => PILOTS[k] === 'stars').sort().map((k) => k[0]).join('');
  assert.notEqual(yellow, PASSWORD);
  assert.equal(HIGH_SCORES.length, 10);
  assert.ok(HIGH_SCORES.every(([who], i) => who in PILOTS && (i === 0 || HIGH_SCORES[i - 1][1] > HIGH_SCORES[i][1])));
  // The notebook dates put the disks in the build order
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  const WORDS = { music: 'tune', ship: 'ship', stars: 'starfield', lives: 'hearts' };
  const pages = NOTES.notebook.pages.map((t) => ({ month: MONTHS.indexOf(t.slice(0, 3)), disk: Object.keys(WORDS).find((d) => t.includes(WORDS[d])) }));
  assert.deepEqual(pages.sort((a, b) => a.month - b.month).map((x) => x.disk), DISK_ORDER);
  assert.equal(new Set(DISK_ORDER).size, 4);
  assert.deepEqual([...DISK_ORDER].sort(), DISKS.map((d) => d.id).sort());
});

test('the Dark Core: there is a safe way to the pedestal, and the straight way in is zapped', () => {
  const entry = [CORE[5].indexOf('E'), 5];
  const safe = route(CORE, entry, 'P', ['#', 'z']);
  assert.ok(safe, 'a safe route exists');
  assert.equal(safe.length - 1, 14, 'the route in the hints is 14 steps');
  assert.ok(route(CORE, entry, 'P', ['#']).length < safe.length, 'walking straight over the zaps is shorter, so you need the monitor');
  // The route in the hint (facing in from the door: in = up the grid, right = east)
  const steps = { in: [0, -1], back: [0, 1], right: [1, 0], left: [-1, 0] };
  const hint = HINT_PUZZLES.find((h) => h.id === 'core').hints[2];
  let [x, y] = entry;
  for (const [, n, dir] of hint.matchAll(/(\d) (in|back|right|left)/g)) {
    for (let i = 0; i < Number(n); i++) { x += steps[dir][0]; y += steps[dir][1]; assert.ok(!'#z'.includes(CORE[y][x]), `hint step onto ${x},${y}`); }
  }
  assert.equal(CORE[y][x], 'P');
  // Cell lookup from world positions
  const [cx, cz] = coreCentre(...entry);
  assert.equal(coreCell(cx, cz).kind, 'E');
  assert.equal(coreCell(cx, cz + 2), null, 'outside the maze');
});

test('Sector 8: the gate can be reached, and the clock stops at 11:59', () => {
  const path = route(FIELD, [...FIELD_START], '8', ['#']);
  assert.ok(path && path.length > 20, 'a long-ish flight');
  assert.equal(clockText(0), '11:00 PM');
  assert.equal(clockText(23 * 60000 + 5000), '11:23 PM');
  assert.equal(clockText(3 * 3600000), '11:59 PM');
});

test('players alternate floors; the clock starts with the second; six is the most', () => {
  const room = createRoom('PIXL', 'player-two', 1000);
  addPlayer(room, 'a', 'A', 'ember', undefined, 2000);
  assert.equal(room.startedAt, null);
  addPlayer(room, 'b', 'B', 'sky', undefined, 3000);
  assert.equal(room.startedAt, 3000);
  for (const id of ['c', 'd', 'e', 'f']) addPlayer(room, id, id);
  const players = [...room.players.values()];
  assert.deepEqual(players.map((p) => p.side), ['arcade', 'lab', 'arcade', 'lab', 'arcade', 'lab']);
  assert.ok(players.filter((p) => p.side === 'lab').every((p) => p.position[1] > 4), 'the lab is upstairs');
  assert.ok(players.filter((p) => p.side === 'arcade').every((p) => p.position[1] < 2));
  assert.equal(new Set(players.map((p) => p.position.join())).size, 6, 'nobody spawns inside anyone');
  assert.equal(addPlayer(room, 'g', 'G'), null, 'six is the most');
});

test('a full two-player run, start to finish', () => {
  const { room, p, go } = setup(2);
  const [A, L] = ['p0', 'p1']; // arcade, lab
  assert.equal(room.players.get(A).side, 'arcade');
  assert.equal(room.players.get(L).side, 'lab');
  assert.deepEqual(availableHints(p), ['sprite']);

  // Act 1 · Draw Player Two: drawing Player One (not mirrored) is wrong
  const p1bits = SPRITE_P1.map((r) => [...r].map((c) => (c === '#' ? 1 : 0)).join('')).join('');
  const wrong = go(L, 'sprite', { bits: p1bits });
  no(wrong, 'wrong-sprite');
  assert.ok(wrong.wrong > 0);
  no(go(A, 'put', { place: 'tube-arcade' }), 'empty-hands');
  ok(go(L, 'sprite', { bits: SPRITE_ANSWER }));
  assert.ok(p.tube);

  // Lost and found: swap the keys through the tube
  ok(go(A, 'take', { item: 'switch-key' }));
  ok(go(L, 'take', { item: 'coin-key' }));
  ok(go(A, 'put', { place: 'tube-arcade' }));
  assert.equal(p.items['switch-key'], 'tube-lab');
  no(go(L, 'put', { place: 'switch-panel' }), 'wrong-item');
  no(go(L, 'take', { item: 'switch-key' }), 'hands-full');
  ok(go(L, 'put', { place: 'tube-lab' }));
  assert.equal(p.items['coin-key'], 'tube-arcade');
  ok(go(L, 'take', { item: 'switch-key' }));
  no(go(L, 'put', { place: 'tube-lab' }), 'tube-full'); // the arcade end still has the coin key in it
  ok(go(A, 'take', { item: 'coin-key' }));
  no(go(L, 'set-switches', { bits: SWITCH_ANSWER }), 'panel-locked');
  ok(go(L, 'put', { place: 'switch-panel' }));
  ok(go(A, 'put', { place: 'coin-door' }));
  assert.equal(p.tokens, 3);
  assert.deepEqual(availableHints(p), ['switches']);

  // Bits and bytes: the standing order is wrong, the year order is right
  no(go(L, 'set-switches', { bits: CABINETS.map((c) => (c.lit ? '1' : '0')).join('') }), 'wrong-switches');
  no(go(A, 'claw-start'), 'out-of-order');
  ok(go(L, 'set-switches', { bits: SWITCH_ANSWER }));
  assert.equal(p.act, 2);
  assert.ok(p.stairs && !p.lockdown);
  assert.equal(p.items['disk-ship'], 'disk-tray');
  assert.equal(p.starfall, 'attract');

  // Act 2 · The claw: a miss costs a token; only the operator can steer; time runs out
  ok(go(A, 'claw-start', {}, 10000));
  no(go(L, 'claw-move', { dx: 1 }, 10100), 'someone-else');
  ok(go(A, 'claw-move', { dx: 1 }, 10200));
  const miss = ok(go(A, 'claw-drop', {}, 10300));
  assert.equal(miss.won, false);
  assert.equal(p.tokens, 2);
  ok(go(A, 'claw-start', {}, 20000));
  no(go(A, 'claw-move', { dx: 1 }, 20000 + CLAW_SECONDS * 1000 + 1), 'claw-idle');
  ok(go(A, 'claw-drop', {}, 20000 + CLAW_SECONDS * 1000 + 500)); // the screen drops it when time is up
  assert.equal(p.tokens, 1);
  ok(go(A, 'claw-start', {}, 60000));
  for (let i = 0; i < CLAW_PRIZE.x + 3; i++) ok(go(A, 'claw-move', { dx: 1 }, 60100)); // stops at the edge
  assert.equal(p.claw.x, 4);
  ok(go(A, 'claw-move', { dx: -1 }, 60200));
  for (let i = 0; i < CLAW_PRIZE.z; i++) ok(go(A, 'claw-move', { dz: 1 }, 60300));
  const win = ok(go(A, 'claw-drop', {}, 60400));
  assert.ok(win.won);
  assert.equal(p.items['disk-music'], 'claw-chute');
  no(go(A, 'claw-start', {}, 70000), 'claw-empty');
  assert.equal(p.tokens, 0);

  // High score: out of tokens until the coin box is checked again
  no(go(A, 'starfall-token'), 'no-tokens');
  ok(go(A, 'refill'));
  no(go(A, 'refill'), 'still-tokens');
  ok(go(A, 'starfall-token'));
  assert.equal(p.starfall, 'scores');
  no(go(L, 'password', { word: 'AKPRS' }), 'wrong-password');
  ok(go(L, 'password', { word: ' spark ' }));
  assert.equal(p.items['disk-stars'], 'devkit');

  // The Dark Core: zaps just count; the disk is on the pedestal
  ok(go(A, 'zap'));
  assert.equal(p.zaps, 1);
  ok(go(A, 'take', { item: 'disk-lives' }));
  assert.equal(heldBy(p, A), 'disk-lives');

  // Act 3 · Build order: a wrong disk ejects everything into the tray
  ok(go(L, 'take', { item: 'disk-ship' }));
  const eject = ok(go(L, 'put', { place: 'drive' }));
  assert.ok(eject.ejected);
  assert.equal(p.items['disk-ship'], 'disk-tray');
  for (const d of DISK_ORDER) {
    const item = `disk-${d}`;
    const who = heldBy(p, A) === item ? A : L;
    if (heldBy(p, who) !== item) ok(go(who, 'take', { item }));
    ok(go(who, 'put', { place: 'drive' }));
  }
  assert.ok(p.compiled);
  assert.equal(p.act, 3);
  assert.deepEqual(availableHints(p), ['keys']);

  // Two keys: one player can't hold both; two players for two seconds
  ok(go(A, 'hold-start', { target: 'key-arcade' }, 100000));
  ok(go(A, 'hold-start', { target: 'key-lab' }, 100100)); // moves their hand to the other key
  assert.equal(p.holds['key-arcade'], null);
  no(go(A, 'keys-check', {}, 103000), 'need-two');
  ok(go(A, 'hold-start', { target: 'key-arcade' }, 104000));
  ok(go(L, 'hold-start', { target: 'key-lab' }, 104000));
  no(go(L, 'keys-check', {}, 104500), 'keep-holding');
  ok(go(L, 'keys-check', {}, 104000 + KEYS_SECONDS * 1000));
  assert.ok(p.keysTurned);
  assert.equal(p.starfall, 'sector8');

  // Sector 8: one stick each; crashing loses a heart and goes back to the checkpoint
  ok(go(A, 'seat', { seat: 1 }));
  no(go(A, 'fly', { dir: 'up' }), 'need-two');
  no(go(L, 'seat', { seat: 1 }), 'seat-taken');
  ok(go(L, 'seat', { seat: 2 }));
  no(go(L, 'fly', { dir: 'right' }), 'other-stick');
  const crash = ok(go(A, 'fly', { dir: 'right' })); // asteroid straight ahead of the start
  assert.ok(crash.crash);
  assert.equal(p.ship.hearts, HEARTS - 1);
  assert.deepEqual([p.ship.x, p.ship.y], FIELD_START);
  const path = route(FIELD, [...FIELD_START], '8', ['#']);
  let last;
  for (let i = 1; i < path.length; i++) {
    const dir = DIRS[`${path[i][0] - path[i - 1][0]},${path[i][1] - path[i - 1][1]}`];
    last = ok(go(dir === 'left' || dir === 'right' ? A : L, 'fly', { dir }, 200000));
  }
  assert.ok(last.won);
  assert.ok(p.won);
  assert.equal(room.escapedAt, 200000);
  no(go(A, 'fly', { dir: 'left' }), 'finished');
});

test('crashing three times is FREE PLAY: back to the start with full hearts', () => {
  const { room, p, go } = setup(2);
  skipTo(room, 'sector8');
  ok(go('p0', 'seat', { seat: 1 }));
  ok(go('p1', 'seat', { seat: 2 }));
  ok(go('p1', 'fly', { dir: 'up' }));
  ok(go('p1', 'fly', { dir: 'up' }));
  ok(go('p1', 'fly', { dir: 'up' }));
  ok(go('p0', 'fly', { dir: 'right' }));
  ok(go('p0', 'fly', { dir: 'right' }));
  for (let i = 0; i < HEARTS - 1; i++) assert.ok(ok(go('p0', 'fly', { dir: 'right' })).crash); // (3,0) is an asteroid
  const over = ok(go('p0', 'fly', { dir: 'right' }));
  assert.ok(over.gameOver);
  assert.deepEqual([p.ship.x, p.ship.y, p.ship.hearts], [...FIELD_START, HEARTS]);
  no(go('p0', 'fly', { dir: 'left' }), 'edge');
  // Leaving frees the seat
  removePlayer(room, 'p1');
  assert.equal(p.seats[2], null);
});

test('checkpoints: crashing after a star goes back to the star', () => {
  const { room, p, go } = setup(2);
  skipTo(room, 'sector8');
  ok(go('p0', 'seat', { seat: 1 }));
  ok(go('p1', 'seat', { seat: 2 }));
  const path = route(FIELD, [...FIELD_START], '*', ['#']);
  for (let i = 1; i < path.length; i++) {
    const dir = DIRS[`${path[i][0] - path[i - 1][0]},${path[i][1] - path[i - 1][1]}`];
    ok(go(dir === 'left' || dir === 'right' ? 'p0' : 'p1', 'fly', { dir }));
  }
  const star = [p.ship.x, p.ship.y];
  assert.deepEqual(p.ship.check, star);
  ok(go('p0', 'fly', { dir: 'right' })); // (8,0) is an asteroid
  assert.deepEqual([p.ship.x, p.ship.y], star);
});

test('leaving: carried things go back, holds and the claw let go', () => {
  const { room, p, go } = setup(3);
  ok(go('p1', 'sprite', { bits: SPRITE_ANSWER }));
  ok(go('p1', 'take', { item: 'coin-key' }));
  removePlayer(room, 'p1');
  assert.equal(p.items['coin-key'], 'shelf-top');
  skipTo(room, 'act2');
  ok(go('p0', 'claw-start', {}, 1000));
  removePlayer(room, 'p0');
  assert.equal(p.claw.until, 0);
  ok(go('p2', 'take', { item: 'disk-ship' }));
  removePlayer(room, 'p2');
  assert.equal(p.items['disk-ship'], 'disk-tray');
});

test('during the lockdown, if one floor empties, MAXINE opens the stairs (the puzzles still work)', () => {
  const { room, p, go } = setup(3); // arcade, lab, arcade
  removePlayer(room, 'p1');
  assert.ok(p.stairs && p.stairsGaveWay);
  assert.ok(p.lockdown, 'the lockdown itself is still on');
  assert.equal(p.act, 1);
  // The arcade player walks up and does the lab's part too
  ok(go('p0', 'sprite', { bits: SPRITE_ANSWER }));
  ok(go('p0', 'take', { item: 'switch-key' }));
  ok(go('p0', 'put', { place: 'switch-panel' }));
  ok(go('p0', 'set-switches', { bits: SWITCH_ANSWER }));
  assert.equal(p.act, 2);
  assert.equal(p.items['disk-ship'], 'disk-tray');
  // Late joiners start in the arcade
  assert.equal(addPlayer(room, 'z', 'Z').side, 'arcade');
});

test('one player in a room never opens anything by leaving', () => {
  const { room, p } = setup(1);
  removePlayer(room, 'p0');
  assert.equal(p.stairs, false);
});

test('hints: three levels each, counted once; nothing for puzzles not open yet', () => {
  const { room, p, go } = setup(2);
  no(go('p0', 'hint', { puzzle: 'claw' }), 'no-hint');
  for (let i = 1; i <= 3; i++) assert.equal(ok(go('p0', 'hint', { puzzle: 'sprite' })).level, i);
  assert.equal(ok(go('p1', 'hint', { puzzle: 'sprite' })).level, 3);
  assert.equal(p.hintCount, 3);
  skipTo(room, 'act2');
  assert.deepEqual(availableHints(p), ['claw', 'core', 'highscore']);
  ok(go('p0', 'hint', { puzzle: 'sprite' })); // still there to re-read
  for (const h of HINT_PUZZLES) assert.equal(h.hints.length, 3, h.id);
});

test('skip stages', () => {
  for (const [stage, act] of [['act2', 2], ['act3', 3], ['sector8', 3]]) {
    const { room, p } = setup(2);
    skipTo(room, stage);
    assert.equal(p.act, act, stage);
    assert.ok(p.started && room.startedAt);
  }
  const { room, p } = setup(2);
  skipTo(room, 'act3');
  assert.deepEqual(itemsAt(p, 'drive').length, 4);
  assert.equal(p.compiled, true);
});
