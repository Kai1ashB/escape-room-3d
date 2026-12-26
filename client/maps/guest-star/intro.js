// Guest Star's intro: a house that opens like a flower, a visitor in the sky, and the only one still up.
import { storyboard } from '../../intro-clip.js';

export const INTRO = storyboard({
  title: { text: 'Guest Star', sub: 'The House of the Open Flower · a clear night in June 1456' },
  waiting: { from: { at: [4.9, 2.5, 5.2], look: [-3.2, 1.5, -5.4] }, to: { at: [3.2, 2.5, 5.4], look: [-3.6, 1.6, -5.2] } },
  music: { bpm: 84, voice: 'pluck', beats: 3, chords: 'D A Bm G D G Em A', tune: 'f#5 - a5 - d6 . c#6 - a5 - e5 . d5 - f#5 - b5 . b5 - a5 g5 d5 . f#5 - a5 - d6 . g5 - b5 - d6 . e6 - d6 b5 g5 . a5 - - - . .' },
  shots: [
    { seconds: 6.3, from: { at: [4.6, 1.6, 4.4], look: [-1, 5.2, -2], fov: 68 }, to: { at: [2.6, 1.9, 4.8], look: [-1, 4.4, -3], fov: 66 },
      say: 'Linus the tilemaker built a house with a roof of eight wooden petals.' },
    { seconds: 5, from: { at: [-1.5, 1.5, 3.6], look: [1.2, 5.6, -0.6], fov: 60 }, to: { at: [-1.1, 1.5, 3.1], look: [0.8, 5.8, -0.6], fov: 54 },
      say: 'It opens for one visitor: a star with long hair, back after a lifetime.' },
    { seconds: 4.6, from: { at: [3.2, 1.8, -3.0], look: [5.2, 1.2, -5.4], fov: 60 }, to: { at: [3.6, 1.7, -3.4], look: [5.2, 1.2, -5.4], fov: 52 },
      say: 'She\'s up there tonight, only until the candle burns down.' },
    { seconds: 4.4, from: { at: [-2.0, 1.7, -2.2], look: [-5.6, 1.3, -5.6], fov: 62 }, to: { at: [-2.5, 1.6, -2.7], look: [-5.6, 1.3, -5.6], fov: 58 },
      say: 'But Linus lay down for a nap, and the house folded shut.' },
    { seconds: 4.8, from: { at: [-2.6, 1.6, 3.4], look: [-4.9, 0.8, 4.7], fov: 56 }, to: { at: [-3.0, 1.45, 3.6], look: [-4.9, 0.8, 4.7], fov: 48 },
      say: '“He\'s in the last room. Will you help me wake him up?”', who: 'Posy, eight years old' },
    { seconds: 4.9, from: { at: [3.4, 3.0, 5.4], look: [-1, 0.4, -1], fov: 70 }, to: 'you',
      say: 'Put the rooms right, wake Linus, and open the roof before she\'s gone.' },
  ],
  first: () => 'Start with the star floor: some of its stars have gone out',
  story: [
    'Old Linus built the House of the Open Flower for one night: tonight, when a star with long hair comes back after a lifetime. But he fell asleep in the last room, and the house folded itself shut around him.',
    'Your goal: put the rooms right, bring the light to the last door, wake Linus, and pull the roof open before the candle burns down.',
    'You start together in the hall. After the first puzzle four doors open at once, so split up. The house book on its stand explains every rule. Posy is eight, and knows more than she lets on.',
  ],
});
