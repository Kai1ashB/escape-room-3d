// Nobody's feet are heard before the game has started: not in the waiting room, not under the intro
import { test } from 'node:test';
import assert from 'node:assert/strict';
import module from 'node:module';

// (style sheets are for the page: here they're empty modules)
module.registerHooks({ load: (url, context, next) => (url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : next(url, context)) });
globalThis.document ??= { getElementById: () => null };
const { audio } = await import('../client/audio.js');
const { emit } = await import('../client/events.js');
await import('../client/game-audio.js');

const played = [];
audio.play = (name) => { played.push(name); return null; };
audio.emitter = () => ({ stop() {}, setVolume() {}, setPosition() {} });

// Somebody walks for a second, and so do you
function walk(others) {
  played.length = 0;
  const { position } = others.get('bo').mesh;
  for (let i = 0; i < 60; i++) { position.x += 3 / 60; emit('tick', { dt: 1 / 60, others }); if (i % 20 === 0) emit('step', { sprinting: false, crouching: false }); }
  emit('jump', {});
  emit('land', { speed: 6 });
  return [...played];
}

test('no footsteps, jumps or landings while the picture or the intro is on', () => {
  const others = new Map([['bo', { mesh: { position: { x: 0, y: 0, z: 0 } } }]]);
  emit('game-enter', { world: {}, state: { map: 'practice' } });
  audio.quiet = true;
  assert.deepEqual(walk(others), []);
  audio.quiet = false;
  const heard = walk(others);
  assert.equal(heard.filter((n) => n.startsWith('step')).length, 6, heard.join(' ')); // three of yours, three of theirs
  assert.ok(heard.includes('jump') && heard.includes('land'));
});
