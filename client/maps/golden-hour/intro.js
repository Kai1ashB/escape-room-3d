// Golden Hour's intro: who June is, why you're in the apartment and what to do, before the clock
// starts. Pure data (see intro-clip.js); client.js adds the music and the lights.
// Nothing here may give a puzzle away: no station number, no "ocean", no tapes' hiding places.
import { PARTS } from './data.js';

export const INTRO = {
  seconds: 47,
  title: { at: 1.2, seconds: 4.6, text: 'Golden Hour', sub: 'Port Amberly, shortly before sunset' },
  // Behind the waiting room: the town from the water, back and forth
  waiting: { from: { at: [-54, 9, 12], look: [6, 9, -12], fov: 46 }, to: { at: [-48, 8, -4], look: [6, 9, -14], fov: 46 } },
  shots: [
    { seconds: 11, from: { at: [-92, 14, 9], look: [4, 9, 4], fov: 48 }, to: { at: [-34, 8, 7], look: [5, 5, 0], fov: 48 } },
    { seconds: 6.5, from: { at: [7.9, 6.3, -2.1], look: [3.6, 5.5, -0.2] }, to: { at: [6.9, 6.1, -2.1], look: [-2, 5.6, 0.6] } },
    { seconds: 4.5, from: { at: [-1.6, 1.5, -0.6], look: [1.7, 1.05, -3.8] }, to: { at: [-0.4, 1.45, -1.5], look: [1.8, 1.05, -3.8] } },
    { seconds: 4, from: { at: [-0.1, 1.05, 2.45], look: [-0.66, 0.78, 3.5], fov: 50 }, to: { at: [-0.45, 1.0, 2.5], look: [-0.72, 0.76, 3.5], fov: 46 } },
    { seconds: 7, from: { at: [1.5, 1.3, 2.3], look: [2.2, 0.66, 3.5], fov: 60 }, to: { at: [1.95, 1.0, 2.85], look: [2.16, 0.66, 3.5], fov: 50 } },
    { seconds: 7, from: { at: [6.9, 1.7, 0.7], look: [6.5, 0.95, 2.1], fov: 62 }, to: { at: [6.0, 1.6, 0.8], look: [6.1, 0.95, 2.1], fov: 58 } },
    { seconds: 7, from: { at: [1.9, 1.6, -0.6], look: [7, 1.35, 0.1] }, to: 'you' },
  ],
  lines: [
    { at: 5.8, seconds: 4.9, text: 'Every evening, the whole harbor tunes in to a secret radio station: Dusk FM.' },
    { at: 11.3, seconds: 5.9, text: 'It plays from a rooftop on Lantern Street. The sun sets slowly here, because it likes to listen.' },
    { at: 17.8, seconds: 4.0, text: 'June Vale runs it, with a piano and a lot of old records.' },
    { at: 22.2, seconds: 3.5, text: 'This morning June left on a train. Biscuit stayed.' },
    { at: 26.3, seconds: 6.4, who: 'June', cue: 'beep', text: '“Tonight\'s set is ready, all but the last song. It\'s a duet. I left it for my listeners to finish.”' },
    { at: 33.3, seconds: 6.4, cue: 'parts', text: 'The song is in four parts, hidden around the apartment. Find them, mix them, and broadcast from the roof before sunset.', chips: PARTS.map((p) => ({ text: `${p.symbol} ${p.name}`, color: p.color })) },
    { at: 40.2, seconds: 6.5, text: (you) => (you?.side === 'booth'
      ? 'You climbed the fire escape into the booth. Its door is stuck, so talk to your friends through the glass.'
      : 'You came in the front door. The booth door is stuck, so talk to your friends through the glass.') },
  ],
  // What to do first, once you can move
  first: (you) => (you?.side === 'booth' ? "Start with June's cassette on the mixing desk" : 'Start with the blinking answering machine by the sofa'),
  // The same again in the pause menu, to look up later
  story: [
    'June Vale runs Dusk FM, a secret radio station, from this rooftop apartment. June has left town, and tonight\'s last song isn\'t finished.',
    'Your goal: find the four parts of the song (drums, keys, bass, vocal), mix them in the booth, and broadcast from the roof before the sun touches the sea.',
    'Some of you start in the lounge and some in the recording booth. The door between you is stuck at first: work together through the glass.',
  ],
};
