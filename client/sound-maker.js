// Sounds made ahead of time. Every sound in the game is worked out by a bit of math when it's first
// heard, and a long one (a cabin full of people humming, a whole tune) would hold the picture up for a
// moment, just when something happens. So as soon as a map is there, all its sounds are made on a thread
// of their own (sound-worker.js) and handed over; one that's wanted sooner is still made on the spot.
import { audio } from './audio.js';
import { on } from './events.js';

const made = { id: null, buffers: new Map() }; // the last map's sounds, kept for when it starts over
let worker = null, broken = typeof Worker === 'undefined', started = false;

function ask(id) {
  if (broken) return;
  try {
    if (!worker) {
      worker = new Worker(new URL('./sound-worker.js', import.meta.url), { type: 'module' });
      worker.addEventListener('message', ({ data }) => take(data));
      worker.addEventListener('error', () => { broken = true; }); // (an older browser: sounds are made as they're needed)
    }
    worker.postMessage({ id, rate: audio.context.sampleRate });
  } catch { broken = true; }
}
function take({ id, name, channels }) {
  const ctx = audio.context;
  if (!ctx || !channels.length || (id !== null && id !== made.id)) return;
  const buffer = ctx.createBuffer(channels.length, channels[0].length, ctx.sampleRate);
  channels.forEach((c, i) => buffer.copyToChannel(c, i));
  if (id !== null) made.buffers.set(name, buffer);
  audio.fill(name, buffer);
}

// The sound engine starts with the first click or key press (audio.js, which hears of it first)
on('gesture', () => {
  if (started || !audio.started) return;
  started = true;
  ask(null);
  if (made.id) ask(made.id);
});
// A map was built (again): its sounds are registered afresh each time
on('map-changed', ({ map }) => {
  if (!map) return;
  if (map.id === made.id) { for (const [name, buffer] of made.buffers) audio.fill(name, buffer); return; }
  made.id = map.id;
  made.buffers.clear();
  if (started) ask(map.id);
});
