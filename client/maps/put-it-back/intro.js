// Put It Back's intro: a stolen spoon, a form in triplicate, and a vault to leave exactly as it was.
import { storyboard } from '../../intro-clip.js';

export const INTRO = storyboard({
  title: { text: 'Put It Back', sub: 'Sorrel Canyon · October 1926, ten in the morning' },
  waiting: { from: { at: [3.4, 2.3, 13.4], look: [-1.6, 3.5, 0] }, to: { at: [1.4, 2.2, 14.2], look: [-1.0, 3.3, 0] } },
  music: { bpm: 132, voice: 'horn', chords: 'Am Am Dm E Am F E Am', tune: 'e4 . a4 . c5 . b4 a4 e5 - - c5 a4 - . . f5 . e5 . d5 . a4 . b4 - g#4 - e4 - . . e4 . a4 . c5 . e5 . f5 - - e5 c5 - a4 . g#4 . b4 . d5 . c5 b4 a4 - - - . . . .', drums: 'k..ks.h.' },
  shots: [
    { seconds: 6.6, from: { at: [9, 6.4, 23], look: [-1.5, 2.4, 2], fov: 68 }, to: { at: [4.4, 3.4, 19], look: [-1, 2.8, 1], fov: 64 },
      say: 'In 1911 a famous adventurer stole a golden spoon from this vault, and wrote a best seller.' },
    { seconds: 5.2, from: { at: [-3.0, 2.0, 15.2], look: [-4.7, 0.9, 13.0], fov: 56 }, to: { at: [-3.5, 1.75, 14.5], look: [-4.7, 0.9, 13.0], fov: 48 },
      say: 'You\'re from the museum\'s Department of Returns. You\'ve come to put it back.' },
    { seconds: 5.6, from: { at: [5.0, 2.3, -14.6], look: [-2, 2.2, -24], fov: 68 }, to: { at: [3.4, 2.1, -16.2], look: [-2, 2.0, -24], fov: 64 },
      say: '“Return the object. Leave the place as it was found.” That\'s what the form says.', who: 'Form 7, in triplicate' },
    { seconds: 5.4, from: { at: [-11.0, 2.2, -5.4], look: [-14.6, 2.3, -8.6], fov: 62 }, to: { at: [-11.6, 2.1, -6.0], look: [-14.6, 2.3, -8.6], fov: 58 },
      say: 'It was found full of traps. So wind every one of them up again.' },
    { seconds: 5.6, from: { at: [-2.6, 2.4, 5.2], look: [-6.4, 2.0, 0], fov: 60 }, to: { at: [-3.6, 2.2, 4.2], look: [-6.4, 2.0, 0], fov: 54 },
      say: 'The instructions are carved on the walls, in a language nobody can read. Yet.' },
    { seconds: 6.4, from: { at: [-3.8, 2.6, 24.0], look: [0.5, 1.8, 10], fov: 68 }, to: 'you',
      say: 'Work the words out from the pictures. The traps are rude, but none of them hurts.' },
  ],
  first: () => 'Start with the pictures by the door: which signs keep turning up with the same thing?',
  story: [
    'In 1911 Buck Halloran stole a golden spoon out of Orrun\'s vault, and set off every trap on his way. You work for the museum\'s Department of Returns, and you\'re here to give the spoon back.',
    'Your goal: get in, set the three traps again, put the spoon on its pedestal, and leave everything exactly as it was found.',
    'Every sign in here is in Orrun\'s own language. Work it out together from the pictures: guesses in the notebook (B) are shared with the whole team. Halloran\'s book translates everything too, always wrong.',
  ],
});
