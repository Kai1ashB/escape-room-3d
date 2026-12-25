import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RoomHost } from '../client/room-host.js';
import { MAPS } from '../client/maps/index.js';
import { FREQUENCY, HATCH_CODE, crosswordAnswer } from '../client/maps/golden-hour/data.js';
import { INTRO } from '../client/maps/golden-hour/intro.js';
import { shotAt, darkAt, lineAt, titleOn, clipLength, WORDS_A_SECOND } from '../client/intro-clip.js';

function setup({ map = 'golden-hour', intro = true, players = ['a', 'b'] } = {}) {
  const inbox = new Map(), timers = [];
  const deliver = (id, msg) => { if (!inbox.has(id)) inbox.set(id, []); inbox.get(id).push(structuredClone(msg)); };
  const host = new RoomHost('ABCDE', {
    map, intro, hostId: 'a',
    send: deliver,
    broadcast: (msg, except) => { for (const id of host.room.players.keys()) if (id !== except) deliver(id, msg); },
    later: (fn, ms) => timers.push({ fn, ms }),
  });
  for (const id of players) host.handle(id, { t: 'join', name: id });
  return { host, timers, last: (id, t = 'state') => inbox.get(id)?.filter((m) => m.t === t).at(-1), phase: () => host.room.intro?.phase };
}

test('the clip starts for everyone once all are ready, and the game when it ends', () => {
  const { host, timers, last, phase } = setup();
  assert.equal(last('b', 'welcome').state.intro.phase, 'waiting');
  assert.equal(host.room.startedAt, null);
  host.handle('a', { t: 'ready', ready: true });
  assert.deepEqual(last('b').state.intro.ready, ['a']);
  host.handle('a', { t: 'ready', ready: false }); // changed their mind
  host.handle('b', { t: 'ready', ready: true });
  assert.equal(phase(), 'waiting');
  host.handle('b', { t: 'interact', action: 'turn-disc', payload: { disc: 0 }, reqId: 1 });
  assert.equal(last('b', 'result').result.reason, 'not-started');
  const seat = [...host.room.players.get('b').position];
  host.handle('b', { t: 'move', position: [1, 1, 1], rotationY: 0 });
  assert.deepEqual(host.room.players.get('b').position, seat);
  host.handle('a', { t: 'ready', ready: true });
  assert.equal(phase(), 'clip');
  assert.ok(last('b').state.intro.at > Date.now());
  assert.equal(last('b').state.startedAt, null); // the sun waits too
  assert.ok(timers[0].ms >= INTRO.seconds * 1000);
  timers[0].fn();
  assert.equal(last('b').state.intro.phase, 'done');
  assert.ok(last('b').state.startedAt);
  assert.deepEqual([...host.room.players.values()].map((p) => p.side), ['lounge', 'booth']);
});

test('one player short, nobody starts; the host can go without the last one', () => {
  const { host, phase } = setup({ players: ['a'] });
  host.handle('a', { t: 'ready' });
  host.handle('a', { t: 'start-intro' });
  assert.equal(phase(), 'waiting');
  host.handle('b', { t: 'join', name: 'b' });
  host.handle('b', { t: 'start-intro' }); // only the host may
  assert.equal(phase(), 'waiting');
  host.handle('a', { t: 'start-intro' });
  assert.equal(phase(), 'clip');
});

test('the last one not ready leaves: the others start', () => {
  const { host, phase } = setup({ players: ['a', 'b', 'c'] });
  host.handle('a', { t: 'ready' });
  host.handle('b', { t: 'ready' });
  host.leave('c');
  assert.equal(phase(), 'clip');
});

test('the clip is skipped once everyone wants to, and its timer then does nothing', () => {
  const { host, timers, phase } = setup();
  host.handle('a', { t: 'start-intro' });
  host.handle('a', { t: 'skip-intro' });
  assert.equal(phase(), 'clip');
  host.handle('b', { t: 'skip-intro' });
  assert.equal(phase(), 'done');
  const at = host.room.startedAt;
  timers[0].fn();
  assert.equal(host.room.startedAt, at);
});

test('somebody leaving during the clip never leaves one side of the glass empty', () => {
  const { host, timers } = setup({ players: ['a', 'b', 'c'] }); // a, c in the lounge, b in the booth
  host.handle('a', { t: 'start-intro' });
  host.leave('b');
  timers[0].fn();
  assert.deepEqual([...host.room.players.values()].map((p) => p.side), ['lounge', 'booth']);
  assert.ok(!host.room.puzzle.boothDoor);
  assert.ok(host.room.startedAt);
});

test('starting over goes straight in; another map with an intro waits again, one without starts', () => {
  const { host, timers, last, phase } = setup();
  host.handle('a', { t: 'start-intro' });
  host.handle('a', { t: 'new-game' }); // (they haven't seen it yet)
  assert.equal(phase(), 'waiting');
  timers[0].fn(); // the old game's clip
  assert.equal(phase(), 'waiting');
  host.handle('a', { t: 'start-intro' });
  timers[1].fn();
  host.handle('a', { t: 'new-game' });
  assert.equal(last('b', 'new-game').state.intro.phase, 'done');
  assert.ok(host.room.startedAt);
  host.handle('a', { t: 'new-game', map: 'player-two' });
  assert.equal(host.room.intro, null);
  host.handle('a', { t: 'new-game', map: 'golden-hour' });
  assert.equal(phase(), 'waiting');
});

test('rooms that show no intros go straight in', () => {
  const { host } = setup({ intro: false });
  assert.equal(host.room.intro, null);
  assert.ok(host.room.startedAt);
});

test('every clip fits its length, can be read in time and gives nothing away', () => {
  assert.deepEqual(Object.values(MAPS).filter((m) => m.info.intro).map((m) => m.info.id), ['golden-hour']);
  assert.equal(clipLength(INTRO), INTRO.seconds);
  assert.equal(MAPS['golden-hour'].info.intro, INTRO.seconds);
  let end = INTRO.title.at + INTRO.title.seconds;
  for (const l of INTRO.lines) {
    assert.ok(l.at >= end - 0.01, `"${l.text}" overlaps the one before`);
    end = l.at + l.seconds;
    for (const text of typeof l.text === 'function' ? [l.text({ side: 'lounge' }), l.text({ side: 'booth' })] : [l.text]) {
      assert.ok(text.split(' ').length / l.seconds <= WORDS_A_SECOND, `too fast to read: ${text}`);
    }
  }
  assert.ok(end <= INTRO.seconds);
  const words = JSON.stringify(INTRO) + INTRO.lines.at(-1).text({}) + INTRO.first({});
  for (const secret of [FREQUENCY, HATCH_CODE, crosswordAnswer(), 'ocean', 'Slow Tides']) assert.ok(!words.toLowerCase().includes(secret.toLowerCase()), secret);
});

test('shots follow each other, dip to black at the cuts, and end in your own eyes', () => {
  assert.equal(shotAt(INTRO, 0).index, 0);
  assert.deepEqual(shotAt(INTRO, 0).at, INTRO.shots[0].from.at);
  assert.equal(shotAt(INTRO, INTRO.shots[0].seconds).index, 1);
  assert.equal(shotAt(INTRO, INTRO.seconds).you, 1);
  assert.equal(darkAt(INTRO, INTRO.shots[0].seconds), 1);
  assert.equal(darkAt(INTRO, INTRO.shots[0].seconds / 2), 0);
  assert.equal(darkAt(INTRO, INTRO.seconds), 0);
  assert.deepEqual(shotAt(INTRO, 1, true).at, shotAt(INTRO, 9, true).at); // less motion: the camera holds still
  assert.equal(lineAt(INTRO, 0), -1);
  assert.equal(titleOn(INTRO, 2), true);
});
