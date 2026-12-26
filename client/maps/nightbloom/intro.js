// Nightbloom's intro: a garden that's locked till morning, a flower that opens for one night, and
// the lamp nobody has ever seen lit.
import { storyboard } from '../../intro-clip.js';

export const INTRO = storyboard({
  title: { text: 'Nightbloom', sub: 'The Hask Winter Garden, five past ten at night' },
  exposure: 2.6,
  waiting: { from: { at: [-4, 2.4, 10.5], look: [0, 6.5, -4] }, to: { at: [4, 2.4, 10.5], look: [0, 6.8, -4] } },
  music: { bpm: 72, voice: 'vibes', chords: 'Am7 Fmaj7 Dm7 E Am7 Fmaj7 Bm7 E', tune: 'e5 - - - c5 - b4 - a4 - - - . . c5 - d5 - - - f5 - e5 - g#4 - - - - - . . e5 - - - g5 - e5 - c5 - - - a4 - c5 - b4 - - - d5 - f#5 - e5 - - - - - . .' },
  shots: [
    { seconds: 6.6, from: { at: [-7, 2.0, 11], look: [0, 7.5, -4], fov: 72 }, to: { at: [-2.5, 2.4, 9], look: [0.4, 7.0, -4], fov: 66 },
      say: 'Ottilie Hask filled this palm house with colored glass. Her brother Anselm built it.' },
    { seconds: 5.2, from: { at: [2.9, 2.5, 3.6], look: [0, 1.6, 0], fov: 60 }, to: { at: [1.9, 2.2, 3.2], look: [0, 1.7, 0], fov: 54 },
      say: 'Its oldest plant flowers one night a year: tonight, until half past one.' },
    { seconds: 5.6, from: { at: [2.6, 7.6, 4.6], look: [0, 12.2, 0], fov: 58 }, to: { at: [1.4, 8.4, 3.6], look: [0, 12.4, 0], fov: 52 },
      say: 'In the dome hangs a lamp nobody has ever seen lit. Its glass wings are missing.' },
    { seconds: 5, from: { at: [1.3, 1.6, 4.9], look: [0, 0.6, 3.2], fov: 56 }, to: { at: [0.7, 1.4, 4.5], look: [0, 0.6, 3.2], fov: 48 },
      say: 'Ottilie left a letter for the garden\'s Night Keepers. That\'s you.' },
    { seconds: 5.2, from: { at: [-10.2, 1.8, 2.8], look: [-14.4, 1.7, -0.2], fov: 62 }, to: { at: [-11, 1.7, 1.8], look: [-14.4, 1.7, -0.2], fov: 56 },
      say: 'Find all eight wings, and light the lamp before the flower closes.' },
    { seconds: 5.4, from: { at: [7.6, 2.2, 8.4], look: [0, 1.6, 0], fov: 66 }, to: 'you',
      say: 'The storm has taken the power. Flashlights on (F), and look at everything by its light.' },
  ],
  first: () => 'Start with the keepers\' box, by the flower bed in the middle',
  story: [
    'The Hask Winter Garden is locked until morning, and the storm has cut the power. You\'re the Night Keepers, here for the one night its old cactus flowers.',
    'Your goal: find the eight glass wings of the Moth Lantern, hidden all over the garden, hang them, and light the lamp before the flower closes at half past one.',
    'It\'s a hard one: split up, use your flashlights (F), and look at glass both against the light and by it. Color matters, and sometimes it matters that somebody couldn\'t see it.',
  ],
});
