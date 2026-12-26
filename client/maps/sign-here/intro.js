// Sign Here's intro: a dark yard, a line of cars, and somebody who has waited thirty years for this.
import { storyboard } from '../../intro-clip.js';

export const INTRO = storyboard({
  title: { text: 'Sign Here', sub: 'Dot\'s Sign Yard, Highway 9 · a warm night in June 1994' },
  waiting: { from: { at: [0, 2.4, 11.5], look: [0, 2.6, -12] }, to: { at: [-1.2, 2.2, 10.5], look: [0.5, 2.8, -12] } },
  music: { bpm: 96, voice: 'pluck', chords: 'C Am F G C Am F G', tune: 'e4 g4 c5 . b4 g4 - . a4 c5 e5 . d5 - . . c5 a4 f4 . a4 c5 - . b4 d5 g5 . d5 - . .' },
  exposure: 1.15,
  shots: [
    { seconds: 6.6, from: { at: [0, 7.5, 19], look: [0, 1.5, -6], fov: 62 }, to: { at: [0, 5.2, 14], look: [0, 2.2, -10], fov: 58 }, say: 'When a town throws out its old neon signs, Dot goes and gets them.' },
    { seconds: 4.6, from: { at: [-7, 3.2, 1], look: [-13.6, 3.2, -4], fov: 58 }, to: { at: [-8, 2.8, -1.4], look: [-13.6, 3.4, -4], fov: 52 }, say: 'She has fifty years of them out here. A rooster. A diver.' },
    { seconds: 4.6, from: { at: [2.5, 2.4, -17], look: [0.8, 1.2, -27], fov: 60 }, to: { at: [-1.5, 2.2, -16], look: [0.8, 1.1, -27], fov: 54 }, say: 'Tonight people can come and see them. They\'re already in line.' },
    { seconds: 4.4, from: { at: [1.4, 1.9, 7.2], look: [3.3, 1.3, 4.4], fov: 46 }, to: { at: [1.9, 1.7, 6.6], look: [3.3, 1.3, 4.4], fov: 40 }, say: '“Small problem. Nothing works.”', who: 'Dot' },
    { seconds: 4.8, from: { at: [0, 3, 12.4], look: [0, 2, -12], fov: 66 }, to: 'you', say: 'Light the signs, find the magic word, and open the gate.' },
  ],
  first: () => 'Start behind you: pull the cord on the red generator',
  story: [
    'Dot Larkin is 78, and she has saved every neon sign that anybody ever threw away along Highway 9. Tonight, for the first time, people can come and see them. The cars are waiting at the gate, and the whole yard is dark.',
    'Your goal: get the power on, light the signs one by one, and open the gate.',
    'New to escape rooms? This one is for you. The little floating lights show what you can do next, H asks Dot for a hint, and nothing can go wrong. Take your time.',
  ],
});
