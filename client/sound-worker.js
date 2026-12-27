// The other end of sound-maker.js, on a thread of its own: works out the samples of every sound a map
// has (its sounds.js, all plain math) and sends them over one by one.
import { registerStarterSounds, samplesOf } from './audio-synth.js';

const MAPS = import.meta.glob('./maps/*/sounds.js');
let current; // the map that was asked for last (null: the sounds every map shares)

addEventListener('message', async ({ data: { id, rate } }) => {
  if (id !== null) current = id;
  const sounds = new Map();
  const list = { register(name, source) { if (typeof source === 'function') sounds.set(name, source); return list; } };
  if (id === null) registerStarterSounds(list);
  else (await MAPS[`./maps/${id}/sounds.js`]?.())?.registerSounds(list);
  for (const [name, source] of sounds) {
    await new Promise((next) => setTimeout(next)); // (hears of another map in between)
    if (id !== null && id !== current) return;
    let channels;
    try { channels = samplesOf(source, rate); } catch { continue; } // the page makes this one itself, and says what's wrong
    postMessage({ id, name, channels }, channels.map((c) => c.buffer));
  }
});
