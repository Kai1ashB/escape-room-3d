// Worst in Show's intro: a knitted hall, a contest nobody should want to win, and one loose thread.
import { storyboard } from '../../intro-clip.js';

export const INTRO = storyboard({
  title: { text: 'Worst in Show', sub: 'The Ugly Sweater Contest · Lower Purl, December 1976' },
  exposure: 1.15,
  waiting: { from: { at: [-6.4, 2.6, 7.6], look: [6.2, 1.7, 3.4] }, to: { at: [-7.4, 2.8, 6.0], look: [6.2, 1.7, 2.4] } },
  music: { bpm: 160, voice: 'bell', chords: 'F Dm Gm C F Bb C F', tune: 'c5 . f5 . a5 . c6 . a5 - f5 . d5 - . . bb5 . g5 . d5 . g5 . e5 - g5 . c6 - . . c6 . a5 . f5 . a5 . d6 - bb5 . f5 - . . e5 . g5 . bb5 . g5 . f5 - - - . . . .', drums: 'k.h.s.h.' },
  shots: [
    { seconds: 6.3, from: { at: [-9.6, 4.8, 9.6], look: [4, 1.2, -4], fov: 70 }, to: { at: [-7.2, 3.6, 8.6], look: [5, 1.4, -3], fov: 66 },
      say: 'In Lower Purl, the whole town knitted this hall. Walls and all.' },
    { seconds: 4.9, from: { at: [9.6, 2.2, 5.6], look: [12.7, 1.8, 3.2], fov: 60 }, to: { at: [10.2, 2.0, 5.0], look: [12.7, 1.8, 3.2], fov: 54 },
      say: 'Tonight is the Ugly Sweater Contest. This one has room for all of you.' },
    { seconds: 4.8, from: { at: [3.9, 1.9, -7.0], look: [6.6, 1.3, -9.7], fov: 58 }, to: { at: [4.4, 1.7, -7.5], look: [6.6, 1.3, -9.7], fov: 50 },
      say: 'The one to beat: Chester Fink. His sweater has a working chimney.' },
    { seconds: 4.8, from: { at: [-1.2, 1.9, 15.2], look: [-2.5, 1.5, 12.6], fov: 58 }, to: { at: [-1.6, 1.7, 14.6], look: [-2.5, 1.5, 12.6], fov: 50 },
      say: '“Nineteen times I\'ve come second! I\'m sick in bed. Win it for me!”', who: 'Aunt Bev, by tin can' },
    { seconds: 4.4, from: { at: [-2, 3.4, 4], look: [0, 1.3, 8.6], fov: 64 }, to: { at: [-1.2, 2.9, 4.6], look: [0, 1.3, 8.6], fov: 60 },
      say: 'Be ready for the judges at nine, with three perfect tens.' },
    { seconds: 4.8, from: { at: [0.2, 2.5, 18.9], look: [-3, 1.5, 14.6], fov: 68 }, to: 'you',
      say: 'And watch the walls. The hall has a loose thread, and it\'s coming undone.' },
  ],
  first: () => 'Start with the mittens on the wall: three of them have no partner',
  story: [
    'The whole town of Lower Purl knitted this hall, and tonight it holds the Ugly Sweater Contest. Aunt Bev has come second nineteen times. She\'s in bed with a cold, so you\'re her team.',
    'Your goal: finish the entry, one sweater with a neck hole for each of you, and get three perfect tens from the judges at nine.',
    'The first door is a big zipper with a code. After that, the jobs in the two sleeves can be done in any order, so split up. Bev helps by tin-can telephone, and her pattern book (B) has the rules.',
  ],
});
