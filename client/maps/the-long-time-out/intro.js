// The Long Time-Out's intro: four seconds left since 1962, and the only referee who never gave up.
import { storyboard } from '../../intro-clip.js';

export const INTRO = storyboard({
  title: { text: 'The Long Time-Out', sub: 'Pickerel Falls, Wisconsin · Saturday, January 23, 1993' },
  waiting: { from: { at: [-0.6, 2.35, 5.4], look: [7.4, 2.75, -5.6] }, to: { at: [-2.4, 2.35, 5.0], look: [7.4, 2.75, -5.2] } },
  music: { bpm: 116, voice: 'horn', chords: 'Eb Bb Cm Ab Eb Bb Ab Bb', tune: 'g4 . bb4 . eb5 - . g5 f5 . d5 . bb4 - . . c5 . eb5 . g5 - . eb5 c5 . eb5 . ab5 - . . g5 . eb5 . bb5 - . g5 f5 . d5 . f5 - . . ab5 . c6 . ab5 . eb5 . f5 - bb5 - f5 - . .', drums: 'k.k.s...' },
  shots: [
    { seconds: 6.3, from: { at: [-9.4, 4.4, 6.6], look: [5, 2.0, -4], fov: 68 }, to: { at: [-6.4, 3.4, 6.0], look: [6, 2.2, -4.6], fov: 64 },
      say: 'January 1962, the town final. Four seconds left, time-out... and every light went out.' },
    { seconds: 4.8, from: { at: [-13.9, 2.1, 1.3], look: [-17.0, 1.55, -1.9], fov: 62 }, to: { at: [-14.2, 1.95, 0.6], look: [-17.0, 1.5, -2.0], fov: 57 },
      say: 'Somebody had plugged in one coffee percolator too many.' },
    { seconds: 4.8, from: { at: [-1.2, 1.9, -4.6], look: [-3.4, 1.4, -8.3], fov: 58 }, to: { at: [-1.9, 1.8, -5.6], look: [-3.4, 1.4, -8.3], fov: 50 },
      say: 'Mr. Blevins never started the clock again. That was thirty-one years ago.' },
    { seconds: 4.6, from: { at: [2.6, 3.6, 1.6], look: [0, 5.5, -10], fov: 58 }, to: { at: [1.6, 4.0, -0.6], look: [0, 5.6, -10], fov: 50 },
      say: 'Rule 5, Section 12: everything has to be as it was.' },
    { seconds: 4.6, from: { at: [3.2, 3.4, 4.6], look: [10.6, 2.9, -0.4], fov: 64 }, to: { at: [4.6, 3.1, 3.4], look: [10.8, 2.9, -0.4], fov: 60 },
      say: 'Find the five, the score, the ball and the play.' },
    { seconds: 4.9, from: { at: [0.4, 2.3, 20.4], look: [-3, 1.6, 15.6], fov: 68 }, to: 'you',
      say: 'Both teams are on the bus. Then somebody has to play those four seconds.' },
  ],
  first: () => 'Start with the five hooks: whose shirt goes where? The cards tell you',
  story: [
    'In 1962 the lights went out four seconds before the end of the town final, and nobody could agree on anything. So Mr. Blevins, who has never bent a rule, kept it a time-out. It\'s 1993. You\'re the kids with the key, and both old teams are on their way.',
    'Your goal: put everything back exactly as it was: the five players, the score, the ball and the play. Then play the last four seconds.',
    'Anything round can be thrown: hold the mouse button (or F), watch the dots, let go. After the locker room there\'s plenty to do in any order.',
  ],
});
