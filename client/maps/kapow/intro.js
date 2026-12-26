// KAPOW!'s intro: SIDEKICKS WANTED, and a city with all its sounds in the wrong places.
import { storyboard } from '../../intro-clip.js';

export const INTRO = storyboard({
  title: { text: 'KAPOW!', sub: 'The Mighty Marigold · issue 51' },
  waiting: { from: { at: [-6, 13, 19], look: [0, 0, -2] }, to: { at: [6, 12, 19], look: [0, 0, -2] } },
  music: { bpm: 152, voice: 'horn', chords: 'C C F G C Am F G', tune: 'g4 . c5 . e5 . g5 . . g5 e5 c5 g5 - - . a5 . a5 . f5 . c5 . b4 . d5 . g5 - . . e5 . e5 g5 . c6 . . a5 . c6 a5 . e5 . . f5 . a5 . c6 - a5 . b5 . g5 . d5 - . .', drums: 'k.s.k.sh' },
  shots: [
    { seconds: 6.3, from: { at: [11, 17, 23], look: [0, 0, -3], fov: 66 }, to: { at: [-3, 11, 16], look: [-3, 0, -4], fov: 62 },
      say: 'The ad in the comic said SIDEKICKS WANTED. You answered it. ZWOOP, you\'re in the comic!' },
    { seconds: 4.8, from: { at: [-15.4, 1.8, -8.6], look: [-13, 1.2, -7.6], fov: 60 }, to: { at: [-14.9, 1.7, -8.4], look: [-13, 1.25, -7.6], fov: 52 },
      say: '“You\'re hired! I\'d fly over and shake hands, but my WHOOSH is gone.”', who: 'The Mighty Marigold' },
    { seconds: 4.8, from: { at: [-2.4, 2.4, 30.2], look: [3.6, 1.4, 31.4], fov: 62 }, to: { at: [-0.8, 2.2, 30.2], look: [3.6, 1.4, 31.3], fov: 58 },
      say: 'Professor Hush wants to nap, so he vacuumed up every sound in the city.' },
    { seconds: 4.6, from: { at: [-14.2, 1.7, -10.2], look: [-15.6, 1.2, -11.8], fov: 58 }, to: { at: [-14.6, 1.6, -10.6], look: [-15.6, 1.2, -11.8], fov: 50 },
      say: 'The leftovers landed on the wrong things. This phone goes CREAK.' },
    { seconds: 4.7, from: { at: [-17, 4.4, 17], look: [0, 4.4, 30], fov: 62 }, to: { at: [-13.6, 4, 18.6], look: [0, 4.4, 30], fov: 58 },
      say: 'Put the sounds back, get up to his airship, and turn the machine around.' },
    { seconds: 4.8, from: { at: [-17.2, 2.4, -7.6], look: [-13.4, 1.2, -11], fov: 68 }, to: 'you',
      say: 'Peel a sound off with E, carry it, and stick it where it belongs.' },
  ],
  first: () => 'Talk to Marigold, then listen: which thing in here is making the wrong noise?',
  story: [
    'You answered an ad for sidekicks and landed inside the comic. Professor Hush has vacuumed up every sound effect in Bright City, and the leftovers are stuck to the wrong things. Without her WHOOSH and her POW, Marigold can only talk.',
    'Your goal: put the sounds back where they belong, get up to the Quiet Zeppelin, and turn the Hush-O-Matic around before the issue runs out of pages.',
    'Peel a sound off (E), carry it, and stick it on something else. You start in panel 1, Marigold\'s clubhouse. Letty in panel 5 knows what every sound belongs to.',
  ],
});
