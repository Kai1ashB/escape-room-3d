// Ink & Tide's intro: Kaede's last exam, and the print nobody has made yet.
import { storyboard } from '../../intro-clip.js';

export const INTRO = storyboard({
  title: { text: 'Ink & Tide', sub: 'Kasumi Bay, the evening of Lantern Night' },
  waiting: { from: { at: [-3.6, 1.9, -0.7], look: [3.0, 1.1, -4.6] }, to: { at: [-2.4, 1.9, -0.7], look: [3.4, 1.1, -4.4] } },
  music: { bpm: 80, voice: 'pluck', pad: false, chords: 'Dm Am Bb Am Dm Am Gm Dm', tune: 'd5 . . a4 - . f4 . e4 - . . a4 - . . bb4 . a4 . f4 - . . e4 - - - . . . . d4 . f4 . a4 - d5 . e5 - . d5 . a4 - . bb4 . a4 . g4 - f4 . d4 - - - . . . .' },
  shots: [
    { seconds: 6.3, from: { at: [7.4, 2.4, 5.6], look: [16, 1.5, 9], fov: 66 }, to: { at: [4.6, 2.0, 4.6], look: [14, 1.2, 8], fov: 64 },
      say: 'In this house over the water lives Kaede Shiono, who prints pictures of the bay.' },
    { seconds: 5, from: { at: [-5.0, 1.7, -3.4], look: [-7.9, 1.6, -3.6], fov: 66 }, to: { at: [-5.0, 1.7, -2.4], look: [-7.9, 1.6, -2.6], fov: 66 },
      say: 'Her Eight Views are famous. Seven hang here. The eighth has never been printed.' },
    { seconds: 4.6, from: { at: [-0.9, 1.7, -1.6], look: [-0.7, 0.8, -3], fov: 58 }, to: { at: [-0.8, 1.45, -2.0], look: [-0.7, 0.8, -3], fov: 50 },
      say: '“Forty years you\'ve watched me work. Tonight, show me you were looking.”', who: 'Kaede' },
    { seconds: 4.8, from: { at: [-2.4, 1.8, 3.9], look: [-4.6, 0.9, 5.8], fov: 62 }, to: { at: [-3.2, 1.7, 4.0], look: [-4.6, 0.95, 5.8], fov: 56 },
      say: 'She has locked her apprentices in with everything they need. That\'s you.' },
    { seconds: 4.4, from: { at: [6.4, 1.9, 3.0], look: [9.4, -0.4, 5.4], fov: 64 }, to: { at: [6.8, 1.7, 3.6], look: [9.2, -0.4, 5.2], fov: 60 },
      say: 'Print the Eighth View before the tide on that pillar turns.' },
    { seconds: 4.9, from: { at: [3.6, 1.9, -1.0], look: [-1, 1.0, -4.2], fov: 68 }, to: 'you',
      say: 'Design it, carve it, print it: that takes all of you, in three rooms.' },
  ],
  first: () => 'Start with Kaede\'s letter on the press, right in front of you',
  story: [
    'Kaede Shiono is famous for her Eight Views of Kasumi Bay, but she has never printed the eighth. Tonight she has locked you, her apprentices, in her workshop: it\'s your last exam.',
    'Your goal: find the blocks, the colors, the paper and the seal, and print the Eighth View before the tide turns.',
    'You all start in the Print Room. The Carving Room and the Tide Deck are locked at first. Kaede\'s sketchbook in each room has hints.',
  ],
});
