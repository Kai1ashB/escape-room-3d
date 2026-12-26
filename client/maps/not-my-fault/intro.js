// Not My Fault's intro: a brand-new island, two halves of one station, and a mountain about to open.
import { storyboard } from '../../intro-clip.js';

export const INTRO = storyboard({
  title: { text: 'Not My Fault', sub: 'Storr Island, the North Atlantic · August 1968' },
  waiting: { from: { at: [3.4, 2.5, 22.5], look: [0.4, 2.7, 6] }, to: { at: [1.2, 2.5, 23.2], look: [0.2, 2.7, 6] } },
  music: { bpm: 122, voice: 'reed', chords: 'D G D A Bm G A D', tune: 'a4 . d5 . f#5 . d5 . b4 . d5 . g5 - . . f#5 . a5 . f#5 . d5 . e5 - c#5 - a4 - . . d5 . f#5 . b5 . a5 . g5 . d5 . b4 - . . c#5 . e5 . a5 . g5 . f#5 - d5 - . . . .', drums: 'k.h.s.h.' },
  shots: [
    { seconds: 6.3, from: { at: [14, 9, 32], look: [0, 3, 0], fov: 66 }, to: { at: [7, 5.4, 28], look: [0, 3.2, 2], fov: 62 },
      say: 'Two years ago this island wasn\'t here. It sits right where the ground pulls apart.' },
    { seconds: 4.8, from: { at: [0, 3.2, 17.4], look: [0, 2.2, 8], fov: 64 }, to: { at: [0, 2.6, 15.4], look: [0, 2.2, 8], fov: 60 },
      say: 'So does this station. The yellow half is Ida\'s, the blue half is Bram\'s.' },
    { seconds: 4.8, from: { at: [21, 2.4, 25.5], look: [30, 1.8, 22], fov: 50 }, to: { at: [22.6, 2.3, 25], look: [30, 1.9, 22], fov: 44 },
      say: 'Brother and sister. They haven\'t spoken in thirty years, and they can\'t land.' },
    { seconds: 4.4, from: { at: [18.0, 6.0, -3], look: [34, 4.6, -24], fov: 66 }, to: { at: [19.0, 5.4, -6], look: [34, 4.6, -24], fov: 62 },
      say: 'The mountain opens this afternoon, and the lava is coming this way.' },
    { seconds: 4.4, from: { at: [10.6, 4.4, -20.4], look: [12.9, 2.6, -23.3], fov: 60 }, to: { at: [11.1, 4.1, -21.0], look: [12.9, 2.6, -23.3], fov: 54 },
      say: 'Find out where, and talk it into going somewhere else.' },
    { seconds: 5.3, from: { at: [4.2, 2.8, 23.8], look: [-1, 1.6, 12], fov: 68 }, to: 'you',
      say: 'It\'s slow, and nobody\'s in danger. First, wake the station up: jump, all together.' },
  ],
  first: () => 'Start at the round slab by the front door, all of you, and jump at the same time',
  story: [
    'Ida Storr says the continents move. Her brother Bram laughed, thirty years ago, and they haven\'t spoken since. By mistake they each built half of the same station, on a new island that sits exactly where the ground pulls apart. You\'re the summer crew.',
    'Your goal: find out where the mountain will open and which way the lava will run, then steer it past the station.',
    'Both professors are shouting from the mail boat, which can\'t land. You need both halves of the station, and what each of them knows. The lava is slow enough to walk away from.',
  ],
});
