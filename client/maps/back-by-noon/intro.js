// Back by Noon's intro: a town about to become a parking lot, and three arches nobody could explain.
import { storyboard } from '../../intro-clip.js';

const NOW = 600; // 2027 (the four years lie 200 meters apart)
export const INTRO = storyboard({
  title: { text: 'Back by Noon', sub: 'The town of Noon · Saturday, May 15, 2027' },
  waiting: { from: { at: [NOW + 4.2, 2.1, 12.6], look: [NOW - 5.4, 3.3, -9] }, to: { at: [NOW + 2.6, 2.1, 13.4], look: [NOW - 5, 3.4, -9] } },
  music: { bpm: 120, voice: 'bell', chords: 'F C Dm Bb F C Gm C', tune: 'c5 . f5 . a5 - f5 . g5 . e5 . c5 - . . d5 . f5 . a5 - d6 . c6 . bb5 . f5 - . . a5 . c6 . f6 - c6 . e6 . c6 . g5 - . . bb5 . g5 . d5 . g5 . c6 - g5 - e5 - . .', drums: 'k.h.k.h.' },
  shots: [
    { seconds: 6.6, from: { at: [NOW + 9, 4.6, 14], look: [NOW - 3, 4, -6], fov: 70 }, to: { at: [NOW + 5, 3.0, 13], look: [NOW - 3, 4.4, -6], fov: 66 },
      say: 'This is all that\'s left of a town called Noon. The shops are boarded up.' },
    { seconds: 5.4, from: { at: [NOW - 1.6, 1.9, 11.6], look: [NOW + 2.0, 1.5, 17], fov: 62 }, to: { at: [NOW - 0.6, 1.8, 12.4], look: [NOW + 2.0, 1.5, 17], fov: 56 },
      say: 'At twelve o\'clock Dot from County Paving turns it into a parking lot.' },
    { seconds: 5.4, from: { at: [NOW - 5.6, 2.0, -7.2], look: [NOW - 9.6, 1.9, -11.4], fov: 62 }, to: { at: [NOW - 6.4, 1.9, -8.0], look: [NOW - 9.8, 1.9, -11.6], fov: 56 },
      say: 'But the clockmaker who built the square left three brass arches in its corners.' },
    { seconds: 5.6, from: { at: [5.4, 2.4, 13.4], look: [-4, 3.4, -8], fov: 68 }, to: { at: [3.0, 2.2, 12.6], look: [-4, 3.6, -8], fov: 64 },
      say: 'They lead to the same square in 1907, 1947 and 1987.' },
    { seconds: 5.6, from: { at: [205.4, 2.4, 13.4], look: [196, 3.4, -8], fov: 68 }, to: { at: [203.0, 2.2, 12.6], look: [196, 3.6, -8], fov: 64 },
      say: 'Change something back then, and every year after it changes while you watch.' },
    { seconds: 6.2, from: { at: [NOW + 3.6, 2.8, 15.0], look: [NOW - 1.5, 2.6, 4], fov: 68 }, to: 'you',
      say: 'Give the town a better past, and be back by noon with a reason Dot can\'t argue with.' },
  ],
  first: () => 'Start with June\'s postcards on the porch: each arch needs one from the right year',
  story: [
    'Noon, the town, has been closing for a hundred years. At noon, the time, Dot from County Paving turns its square into Parking Lot 9. You\'re its last Historical Society, and you\'ve just found out what the clockmaker\'s arches are for.',
    'Your goal: change the town\'s past so it\'s alive today, and find one good reason why nobody may ever pave it. There are three, and any one will do.',
    'You can walk through time, but things can\'t: whatever you carry stays behind. What changes in 1907 runs down through 1947 and 1987 to today, so spread out over the years and talk. The looking glass (F) shows the spot you\'re on in another year.',
  ],
});
