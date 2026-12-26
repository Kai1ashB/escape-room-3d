// Tray Tables Up's intro: a full plane, an empty galley and everything that's about to go wrong.
import { storyboard } from '../../intro-clip.js';

export const INTRO = storyboard({
  title: { text: 'Tray Tables Up', sub: 'Larkspur Air 214 to the islands · Saturday morning' },
  waiting: { from: { at: [0.1, 1.72, 6.4], look: [0, 1.05, -9] }, to: { at: [0.1, 1.72, 2.5], look: [0, 1.05, -10] } },
  music: { bpm: 138, voice: 'flute', chords: 'Bb Gm7 Cm7 F7 Bb Gm7 Cm7 F7', tune: 'd5 . f5 - bb5 . f5 . g5 - f5 . d5 - . . eb5 . g5 - c6 . g5 . a5 - f5 . c5 - . . d5 . f5 - bb5 . d6 . c6 - bb5 . g5 - . . eb5 . f5 . g5 . a5 . bb5 - - - . . . .', drums: 'k.hhs.hh' },
  shots: [
    { seconds: 6.3, from: { at: [0, 1.95, 6.2], look: [0, 1.0, -9], fov: 70 }, to: { at: [0, 1.75, 0.8], look: [0, 1.0, -9], fov: 66 },
      say: 'Fifty minutes over the sea, every seat taken, and you\'re the cabin crew.' },
    { seconds: 4.8, from: { at: [0, 1.8, -1.4], look: [0, 0.4, -5.2], fov: 60 }, to: { at: [0, 1.6, -2.2], look: [0, 0.4, -5.0], fov: 54 },
      say: 'An under-11 soccer team has left its bags in the aisle. All of them.' },
    { seconds: 4.6, from: { at: [0.5, 1.7, -11.7], look: [-1.4, 0.8, -13.5], fov: 60 }, to: { at: [0.1, 1.6, -12.1], look: [-1.4, 0.8, -13.5], fov: 54 },
      say: 'The special meals have lost their stickers. Six people can\'t just guess.' },
    { seconds: 4.8, from: { at: [0.4, 1.8, 5.4], look: [0.2, 0.9, 9.6], fov: 58 }, to: { at: [0.3, 1.7, 6.2], look: [0.3, 0.9, 9.6], fov: 54 },
      say: 'The back lavatory has said OCCUPIED for forty minutes. Nobody\'s in there.' },
    { seconds: 4.7, from: { at: [0, 1.7, -6.9], look: [-1.5, 1.3, -10], fov: 62 }, to: { at: [0, 1.65, -8.2], look: [-1.4, 1.2, -10.4], fov: 60 },
      say: 'And somebody on board turns ninety today. It\'s a surprise, so shh!' },
    { seconds: 4.8, from: (you) => (you?.position?.[2] > 0 ? { at: [0, 2.0, 3.6], look: [0, 1.2, 10], fov: 68 } : { at: [0, 2.0, -6.6], look: [0, 1.2, -13], fov: 68 }), to: 'you',
      say: 'Nothing is wrong with the airplane. Everything is wrong with the service.' },
  ],
  first: () => 'Start with the pile of bags in the aisle: every bin has to shut before you can leave',
  story: [
    'You\'re the cabin crew of Larkspur Air 214, and every seat is full. The airplane is perfectly fine. The service is a disaster.',
    'Your goal: get everybody to the islands happy: bags in the bins, doors armed, the right meals, the right change, a lost toy puffin found, and a big birthday kept secret until the moment comes.',
    'Half of you start in the forward galley and half at the back, and there\'s only one aisle. The captain on the PA says what\'s next. Dot\'s notebook in the forward galley has hints.',
  ],
});
