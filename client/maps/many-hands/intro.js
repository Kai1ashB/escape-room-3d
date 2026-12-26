// Many Hands's intro: Win's promise, the box that opens every sixty years, and the three o'clock rain.
import { storyboard } from '../../intro-clip.js';

export const INTRO = storyboard({
  title: { text: 'Many Hands', sub: 'A valley far from anywhere · June 1972' },
  waiting: { from: { at: [-3.6, 2.4, 17.5], look: [0.5, 2.2, 8] }, to: { at: [-1.6, 2.4, 18.4], look: [0.7, 2.2, 8] } },
  music: { bpm: 108, voice: 'pluck', chords: 'G Em C D G Em Am D', tune: 'd5 . b4 d5 . g5 . d5 b4 . g4 b4 . e5 . b4 c5 . e5 g5 . e5 . c5 a4 . d5 f#5 . a5 - . g5 . d5 g5 . b5 . g5 e5 . b4 e5 . g5 . e5 c5 . e5 a5 . g5 . e5 f#5 - d5 - . . . .', drums: 'k.hhk.s.' },
  shots: [
    { seconds: 6.3, from: { at: [7.5, 7.5, 24], look: [-0.5, 1.8, 6], fov: 62 }, to: { at: [2.5, 4.6, 21], look: [-0.2, 2.2, 6], fov: 60 },
      say: 'The people who built this hall left one custom behind, and no treasure at all.' },
    { seconds: 5, from: { at: [3.4, 2.1, 5.2], look: [0, 0.7, 1], fov: 66 }, to: { at: [2.4, 1.9, 4.4], look: [0, 0.7, 1], fov: 62 },
      say: 'Every sixty years, visitors open the Gift Box, take one gift and leave another.' },
    { seconds: 4.6, from: { at: [0.9, 1.9, 29.6], look: [3.2, 1.0, 32.4], fov: 58 }, to: { at: [1.6, 1.7, 30.4], look: [3.2, 1.0, 32.4], fov: 50 },
      say: 'Win Marlowe was seven last time. She promised she\'d be back.' },
    { seconds: 4.6, from: { at: [-0.6, 1.7, 30.2], look: [1.8, 0.3, 31.7], fov: 58 }, to: { at: [0.2, 1.4, 30.6], look: [1.8, 0.3, 31.7], fov: 50 },
      say: 'Her knee won\'t take the climb, so she\'s sending you, with peach jam.' },
    { seconds: 4.6, from: { at: [-15.4, 2.2, 4.4], look: [-17.8, 2.8, 0.8], fov: 60 }, to: { at: [-15.9, 2.5, 3.4], look: [-17.8, 3.0, 0.2], fov: 54 },
      say: 'Watch out for the monkeys. They take things, and they bargain.' },
    { seconds: 4.9, from: { at: [3.6, 2.4, 21.6], look: [-1.5, 1.8, 11], fov: 66 }, to: 'you',
      say: 'Leave the jam in the Box, and be back before three, when it rains.' },
  ],
  first: () => 'Start at the big gate: its dials count in hands, and the wall on your left shows how',
  story: [
    'Every sixty years, visitors open the Gift Box in the Hall of Many Hands, take the gift inside and leave one of their own. Win Marlowe was seven the last time. Now she waits at the river, and you go in her place with a jar of peach jam.',
    'Your goal: get into the Hall, open the Gift Box, leave the jam, and be back across the river before the three o\'clock rain.',
    'There\'s a grove, a tower full of monkeys and the water terraces to explore, so split up. Win\'s diary (N) helps, though not everything in it is right.',
  ],
});
