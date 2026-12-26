import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RoomHost } from '../client/room-host.js';
import { MAPS } from '../client/maps/index.js';
import { FREQUENCY, HATCH_CODE, crosswordAnswer } from '../client/maps/golden-hour/data.js';
import { INTRO } from '../client/maps/golden-hour/intro.js';
import { shotAt, darkAt, lineAt, titleOn, clipLength, storyboard, LONGEST, WORDS_A_SECOND } from '../client/intro-clip.js';
import { readScore, introMusic, VOICE_NAMES } from '../client/intro-music.js';

const CLIPS = Object.fromEntries(await Promise.all(Object.keys(MAPS).filter((id) => MAPS[id].info.intro).map(async (id) => [id, (await import(`../client/maps/${id}/intro.js`)).INTRO])));
// Everybody who can be watching: whatever their map gives them to tell them apart
const WATCHERS = [{}, ...['lounge', 'booth', 'arcade', 'lab', 'studio', 'workshop', 'post', 'smithy', 'office'].map((side) => ({ side })),
  { position: [0, 1.6, 9], rotationY: 0 }, { position: [0, 1.6, -9], rotationY: Math.PI }];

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
  host.handle('a', { t: 'new-game', map: 'practice' });
  assert.equal(host.room.intro, null);
  host.handle('a', { t: 'new-game', map: 'golden-hour' });
  assert.equal(phase(), 'waiting');
});

test('rooms that show no intros go straight in', () => {
  const { host } = setup({ intro: false });
  assert.equal(host.room.intro, null);
  assert.ok(host.room.startedAt);
});

test('every map but the practice room opens with a clip, and none of them drags on', () => {
  assert.deepEqual(Object.keys(MAPS).filter((id) => !CLIPS[id]), ['practice']);
  for (const [id, clip] of Object.entries(CLIPS)) {
    const { info } = MAPS[id];
    assert.ok(Math.abs(clipLength(clip) - clip.seconds) < 0.01, `${id}: the shots don't fill the clip`);
    assert.equal(info.intro, clip.seconds, id);
    assert.ok(clip.seconds >= 20 && clip.seconds <= LONGEST(info.difficulty), `${id}: ${clip.seconds} s`);
    assert.equal(clip.shots.at(-1).to, 'you', `${id}: it ends in your own eyes`);
    assert.equal(clip.title.text.toLowerCase(), info.title.toLowerCase(), id);
    assert.ok(clip.title.sub && clip.waiting.from && clip.waiting.to && clip.story.length >= 2, id);
  }
  assert.equal(LONGEST(8.5), 30);
  assert.equal(LONGEST(9), 35);
});

test('every caption can be read in time, one after the other, whoever is watching', () => {
  for (const [id, clip] of Object.entries(CLIPS)) {
    let end = 0;
    for (const l of clip.lines) {
      assert.ok(l.at >= end - 0.01, `${id}: "${l.text}" overlaps the one before`);
      end = l.at + l.seconds;
      for (const you of WATCHERS) {
        const text = typeof l.text === 'function' ? l.text(you) : l.text;
        assert.ok(text.split(' ').length / l.seconds <= WORDS_A_SECOND, `${id}: too fast to read: ${text}`);
        assert.ok(!/undefined|null/.test(text), `${id}: ${text}`);
      }
    }
    assert.ok(end <= clip.seconds, id);
    for (const you of WATCHERS) {
      assert.ok(clip.first(you).length > 20 && clip.first(you).length < 170 && !/undefined/.test(clip.first(you)), id);
      for (let t = 0; t <= clip.seconds; t += 0.5) {
        const { at, look, fov } = shotAt(clip, t, false, you);
        assert.ok([...at, ...look, fov].every(Number.isFinite), `${id} at ${t} s`);
      }
    }
  }
});

test('the clips give nothing away', () => {
  const words = JSON.stringify(INTRO) + INTRO.lines.at(-1).text({}) + INTRO.first({});
  for (const secret of [FREQUENCY, HATCH_CODE, crosswordAnswer(), 'ocean', 'Slow Tides']) assert.ok(!words.toLowerCase().includes(secret.toLowerCase()), secret);
});

test('every map waits for its clip, then starts with everybody in it', () => {
  const NAMES = 'abcdefghij';
  for (const [id, { info }] of Object.entries(MAPS)) {
    if (!info.intro) continue;
    const { host, timers, last, phase } = setup({ map: id, players: [...NAMES.slice(0, info.minPlayers)] });
    assert.equal(phase(), 'waiting', id);
    assert.equal(host.room.startedAt, null, `${id}: its clock ran already`);
    host.handle('a', { t: 'start-intro' });
    assert.equal(phase(), 'clip', id);
    if (info.maxPlayers > info.minPlayers) { host.handle('z', { t: 'join', name: 'z' }); assert.ok(last('z', 'welcome'), `${id}: somebody came in during the clip`); }
    timers[0].fn();
    assert.equal(phase(), 'done', id);
    assert.ok(host.room.startedAt, `${id}: nobody started its clock`);
    for (const p of host.room.players.values()) assert.ok(p.position.every(Number.isFinite), id);
    structuredClone(last('a').state);
    host.leave('a');
  }
});

test('shots follow each other, dip to black at the cuts, and end in your own eyes', () => {
  assert.equal(shotAt(INTRO, 0).index, 0);
  assert.deepEqual(shotAt(INTRO, 0).at, INTRO.shots[0].from.at);
  assert.equal(shotAt(INTRO, INTRO.shots[0].seconds).index, 1);
  assert.equal(shotAt(INTRO, INTRO.seconds).you, 1);
  assert.equal(darkAt(INTRO, INTRO.shots[0].seconds), 1);
  assert.equal(darkAt(INTRO, INTRO.shots[0].seconds / 2), 0);
  assert.equal(darkAt(INTRO, INTRO.seconds), 0);
  assert.deepEqual(shotAt(INTRO, 1, true).at, shotAt(INTRO, 5, true).at); // less motion: the camera holds still
  assert.equal(lineAt(INTRO, 0), -1);
  assert.equal(titleOn(INTRO, 2), true);
});

test('a storyboard keeps each caption with its shot, and the title over the first one', () => {
  const still = { at: [0, 0, 0], look: [0, 0, -1] };
  const clip = storyboard({ title: { text: 'T' }, shots: [{ seconds: 6, from: still, to: still, say: 'One' }, { seconds: 4, from: still, to: still }, { seconds: 5, from: (you) => ({ ...still, at: [you?.side === 'b' ? 5 : 1, 0, 0] }), to: 'you', say: 'Two', who: 'Me' }] });
  assert.equal(clip.seconds, 15);
  assert.deepEqual(clip.lines.map((l) => [l.text, l.at, l.who]), [['One', 1.2, undefined], ['Two', 10.3, 'Me']]);
  assert.ok(clip.lines[0].at + clip.lines[0].seconds < 6 && clip.lines[1].at + clip.lines[1].seconds < 15);
  assert.ok(titleOn(clip, 1) && titleOn(clip, 5) && !titleOn(clip, 6));
  assert.equal(shotAt(clip, 10).at[0], 1); // where you start decides what you see
  assert.equal(shotAt(clip, 10, false, { side: 'b' }).at[0], 5);
});

test('every clip has a tune of its own that plays, and loops without a gap', () => {
  const tunes = new Set();
  for (const [id, { music }] of Object.entries(CLIPS)) {
    if (!music) { assert.equal(id, 'golden-hour'); continue; } // (it has its own record)
    assert.ok(VOICE_NAMES.includes(music.voice), id);
    assert.doesNotThrow(() => readScore(music), id);
    tunes.add(music.tune);
  }
  assert.equal(tunes.size, Object.keys(CLIPS).length - 1);
  const data = introMusic(CLIPS['paper-moon'].music)(8000);
  assert.ok(data.length > 8000 * 5);
  assert.ok(data.every((v) => Number.isFinite(v) && Math.abs(v) <= 1));
});
