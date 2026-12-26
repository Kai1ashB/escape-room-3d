// Wing It's intro: the day everybody at the Soft Landing gets to go home, and a crow with other plans.
import { storyboard } from '../../intro-clip.js';

export const INTRO = storyboard({
  title: { text: 'Wing It', sub: 'Soft Landing Bird Rehabilitation Center, Kansas · April 2009' },
  waiting: { from: { at: [-1.4, 2.3, 13.2], look: [1.6, 1.55, 2] }, to: { at: [0.6, 2.4, 13.4], look: [0.6, 1.6, 2] } },
  music: { bpm: 112, voice: 'flute', chords: 'A D A E F#m D E A', tune: 'e5 . a5 . c#6 - b5 a5 f#5 . a5 . d6 - . . c#6 . b5 . a5 . e5 . g#5 - b5 - e5 - . . a5 . c#6 . f#6 - e6 . d6 . a5 . f#5 - . . e5 . g#5 . b5 . d6 . c#6 - a5 - . . . .' },
  shots: [
    { seconds: 6.3, from: { at: [-3.4, 3.4, 14.0], look: [3, 1.4, 2], fov: 70 }, to: { at: [-0.6, 2.5, 13.0], look: [1, 1.5, 1], fov: 66 },
      say: 'Everybody in this barn is all better now. And very, very bored.' },
    { seconds: 4.8, from: { at: [-2.6, 1.9, 3.6], look: [-5.1, 0.5, 1.1], fov: 58 }, to: { at: [-3.1, 1.6, 3.0], look: [-5.1, 0.5, 1.1], fov: 50 },
      say: 'The south wind is here. Today they can all fly home.' },
    { seconds: 4.8, from: { at: [-6.2, 2.1, 2.6], look: [-8.1, 1.8, 0.3], fov: 56 }, to: { at: [-6.8, 2.0, 1.9], look: [-8.1, 1.85, 0.3], fov: 48 },
      say: 'But Pockets, a crow who was never invited, undid every latch in the night.' },
    { seconds: 4.6, from: { at: [-0.4, 1.9, 12.2], look: [-1.9, 1.5, 10.4], fov: 54 }, to: { at: [-0.8, 1.75, 11.8], look: [-1.9, 1.5, 10.4], fov: 46 },
      say: '“June went up the road to count! It\'s you two! Good morning!”', who: 'The Professor' },
    { seconds: 4.7, from: { at: [3.6, 2.0, -4.6], look: [0, 1.8, -12], fov: 66 }, to: { at: [2.2, 2.0, -6.0], look: [0, 2.0, -14], fov: 64 },
      say: 'Find out who\'s who, get them ready, and open the last gate.' },
    { seconds: 4.8, from: { at: [2.4, 2.8, 14.0], look: [0, 1.2, 6], fov: 68 }, to: 'you',
      say: 'The wind drops within the hour. Look, listen, and tell each other everything.' },
  ],
  first: () => 'Start with June\'s letter on the stand, then see who\'s sitting on the wrong perch',
  story: [
    'Everybody at the Soft Landing is healthy again, and the south wind they need is finally here. June has gone up the road to count them as they fly over. But Pockets the crow has pulled every latch in the barn.',
    'Your goal: work out who\'s who, get everybody ready to fly, and send them off before the wind drops. The last to go are two young cranes who don\'t know yet that they\'re allowed to.',
    'There are exactly two of you, and most jobs need you in different places: one sees or hears something, the other one does it. The Professor gives hints, loudly.',
  ],
});
