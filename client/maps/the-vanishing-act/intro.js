// The Vanishing Act's intro: how you got under the stage, and who's stalling for you upstairs.
import { storyboard } from '../../intro-clip.js';

export const INTRO = storyboard({
  title: { text: 'The Vanishing Act', sub: 'Aurum Theater, London · a matinee in 1931' },
  exposure: 1.25,
  waiting: { from: { at: [-3.6, 1.9, 3.2], look: [4, 1.2, -1.5] }, to: { at: [-2.4, 1.9, 3.4], look: [4.4, 1.2, -1.2] } },
  music: { bpm: 144, voice: 'reed', chords: 'C A7 D7 G7 C A7 D7 G7', tune: 'e5 . g5 e5 . c5 . . c#5 . e5 c#5 . a4 . . f#5 . a5 f#5 . d5 . . f5 - d5 - b4 - g4 . e5 . g5 e5 . c5 . . a5 - g5 - e5 - c#5 . d5 f#5 a5 . c6 - a5 . g5 - b5 - g5 - . .', drums: 'k.h.s.h.' },
  shots: [
    { seconds: 6.3, from: { at: [-6.4, 2.0, -9.6], look: [2.5, 1.7, -8.8], fov: 60 }, to: { at: [-4.6, 1.9, -9.2], look: [3, 2.0, -8.8], fov: 58 },
      say: 'For her last trick, the Marvelous Mirabel makes people from the audience vanish.' },
    { seconds: 4.2, from: { at: [1.9, 0.8, 2.6], look: [0, 2.8, 0.5], fov: 66 }, to: { at: [1.2, 0.7, 2.1], look: [0, 2.8, 0.5], fov: 62 },
      say: 'You put your hands up. Down through the trapdoor you went.' },
    { seconds: 4.8, from: { at: [-0.9, 1.8, 2.0], look: [-2.4, 0.9, 3.8], fov: 62 }, to: { at: [-1.3, 1.65, 2.3], look: [-2.4, 1.0, 3.8], fov: 56 },
      say: 'Henri should show you out. But he has the hiccups, and locked the door.' },
    { seconds: 5, from: { at: [1.4, 1.7, 0.4], look: [4.6, 1.3, -1.4], fov: 62 }, to: { at: [2.0, 1.6, -0.2], look: [4.6, 1.3, -1.4], fov: 56 },
      say: 'Mirabel is stalling with tricks, and she talks to you through the floor, in code.' },
    { seconds: 4.7, from: { at: [-2.2, 2.0, -8.2], look: [2.7, 1.2, -11.3], fov: 56 }, to: { at: [-1.2, 1.8, -8.9], look: [2.7, 1.25, -11.3], fov: 50 },
      say: 'Get back up into her golden cage before she runs out of tricks.' },
    { seconds: 5, from: { at: [3.6, 1.9, 3.0], look: [-1.5, 1.2, -1.5], fov: 68 }, to: 'you',
      say: 'Listen to what she says. The notepad on Henri\'s bench keeps every word.' },
  ],
  first: () => 'Start at Henri\'s bench: read the notepad, then find out what Mirabel means',
  story: [
    'The Marvelous Mirabel made you vanish from her golden cage, and now you\'re under the stage. Her stage manager Henri should have shown you out, but he has the hiccups and locked the back way.',
    'Your goal: get into the hidden compartment under the cage, turn the stage to Mirabel\'s mark and give the cue, so you can reappear before she runs out of tricks.',
    'She can\'t say so out loud, so she tells you what to do in code, through the floor. The notepad keeps her lines; her code book is in the props room.',
  ],
});
