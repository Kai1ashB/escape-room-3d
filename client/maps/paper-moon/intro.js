// Paper Moon's intro: the fox, the missing moon and how you got into the book.
import { storyboard } from '../../intro-clip.js';

export const INTRO = storyboard({
  title: { text: 'Paper Moon', sub: 'A pop-up story, just before bed' },
  waiting: { from: { at: [-1.2, 3.0, 7.7], look: [0, 1.6, -1] }, to: { at: [1.4, 2.8, 7.7], look: [0.2, 1.6, -1] } },
  music: { bpm: 96, beats: 3, voice: 'bell', chords: 'C Am F G C Am F G', tune: 'e5 - g5 . c6 - a5 - g5 . e5 - f5 - a5 . c6 - b5 - . . g5 . e5 - g5 . c6 - a5 - e5 . c5 - d5 - f5 . a5 - g5 - - - . .' },
  shots: [
    { seconds: 6.2, from: { at: [0, 3.6, 7.8], look: [0, 1.9, -2], fov: 66 }, to: { at: [0, 2.6, 6.4], look: [0.1, 1.9, -2], fov: 60 },
      say: 'You opened a bedtime book tonight, and the pages stood up around you.' },
    { seconds: 4.6, from: { at: [2.4, 1.0, 5.3], look: [0.8, 0.5, 3.0], fov: 52 }, to: { at: [1.8, 0.9, 5.0], look: [0.8, 0.5, 3.0], fov: 46 },
      say: 'This is the fox. The fox can\'t sleep, because the moon is gone.' },
    { seconds: 4.6, from: { at: [0.6, 3.6, -3.4], look: [0.4, 5.0, -8], fov: 66 }, to: { at: [0.2, 3.5, -4.2], look: [0.3, 5.2, -8], fov: 60 },
      say: 'A moth nibbled it clean out of the very last page.' },
    { seconds: 4.8, from: { at: [-5.6, 2.6, 1.4], look: [0.5, 1.2, -2.4], fov: 64 }, to: { at: [-3.2, 2.4, 1.5], look: [2.4, 1.5, -2.6], fov: 62 },
      say: 'Without a moon the story can\'t end, and you can\'t get out of it.' },
    { seconds: 4.8, from: { at: [-0.2, 3.7, -4.5], look: [-1.5, 2.5, -6.2], fov: 60 }, to: { at: [-0.6, 3.5, -4.7], look: [-1.5, 2.5, -6.0], fov: 54 },
      say: 'So go through the pages, fold a new moon, and write the last line.' },
    { seconds: 5, from: { at: [3.4, 2.2, 7.4], look: [-0.6, 1.0, 3.0], fov: 66 }, to: 'you',
      say: 'Lift the flaps, pull the tabs, and ask the bookworm when you\'re stuck.' },
  ],
  first: () => 'Start with the bookworm\'s note on the stand, right beside you',
  story: [
    'You\'re inside a pop-up bedtime book. A moth has nibbled the moon out of the last page, so the story can\'t end and the fox can\'t sleep.',
    'Your goal: go through the meadow, the village and the hilltop, fold a new paper moon, hang it up, and write the last word.',
    'Lift every flap. A solid line with scissors on it is for cutting; dashed lines are for folding. The bookworm on every page has hints.',
  ],
});
