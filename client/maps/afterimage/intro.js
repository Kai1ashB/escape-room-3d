// Afterimage's intro: a warm wet night in 2088, a tin friend on floor 88, and coats that remember.
import { storyboard } from '../../intro-clip.js';

export const INTRO = storyboard({
  title: { text: 'Afterimage', sub: 'Ninth and Halide · October 8, 2088, 10:40 p.m.' },
  waiting: { from: { at: [-5.6, 2.5, 7.4], look: [12, 4.6, -5] }, to: { at: [-6.4, 2.6, 5.4], look: [12, 5, -4] } },
  music: { bpm: 110, voice: 'synth', chords: 'Am F C G Am F Dm E', tune: 'a4 . c5 . e5 . a5 . g5 . f5 . c5 - . . e5 . g5 . c6 . g5 . d5 . b4 . d5 - . . a4 . c5 . e5 . a5 . c6 . a5 . f5 - . . d5 . f5 . a5 . d6 . b5 - g#5 - e5 - . .', drums: 'k.hhs.hk' },
  shots: [
    { seconds: 6.6, from: { at: [-6.4, 5.2, 9.0], look: [14, 9, -5], fov: 72 }, to: { at: [-4.8, 3.0, 6.4], look: [14, 6.4, -4], fov: 68 },
      say: 'For 31 years Amble walked people across this street: seven feet of tin, one white glove.' },
    { seconds: 5, from: { at: [0.4, 1.3, -4.4], look: [2.7, 0.4, -6.7], fov: 56 }, to: { at: [0.9, 1.0, -5.0], look: [2.7, 0.4, -6.7], fov: 46 },
      say: 'On Tuesday he stopped four lanes of traffic for a duck.' },
    { seconds: 5.8, from: { at: [39.4, 102.8, 3.6], look: [44, 102.0, -0.1], fov: 60 }, to: { at: [40.4, 102.4, 2.4], look: [44, 102.0, -0.1], fov: 52 },
      say: 'So Smooth Traffic took him up to floor 88. At midnight they set him back to the factory.' },
    { seconds: 5.2, from: { at: [-7.4, 2.2, -3.6], look: [-10.6, 1.8, -7.2], fov: 64 }, to: { at: [-8.0, 2.0, -4.4], look: [-10.6, 1.8, -7.2], fov: 58 },
      say: '“Everybody hear me? Good. Go up there and bring our Amble home.”', who: 'Nana Volt, on the radio' },
    { seconds: 6, from: { at: [-5.2, 3.6, 7.6], look: [1.5, 0, 2.5], fov: 62 }, to: { at: [-3.8, 3.1, 7.4], look: [1.8, 0, 2.5], fov: 56 },
      say: 'Your coat remembers you. Press F, move for eight seconds, and it does it again, in light.' },
    { seconds: 6.4, from: { at: [-7.6, 3.0, 2.6], look: [4, 2.4, -3], fov: 70 }, to: 'you',
      say: 'The tower believes every sign it reads. So change the signs, and it will let you in.' },
  ],
  first: () => 'Read Nana\'s notes in the bar, then look across the street at the eight signs',
  story: [
    'Amble walked people across Ninth and Halide for 31 years. Then he held up four lanes for a duck, and Smooth Traffic took him away. At midnight they set him back to the factory. Nana Volt has a plan, and a rack of coats.',
    'Your goal: get into the tower across the street, up to floor 88, free Amble, and walk him home before midnight.',
    'Press F, and for eight seconds your coat remembers what you do. Then it does it again, in light, over and over. An afterimage stands on plates and draws eyes, so four of you can be eight. Everything in the city repeats every eight seconds, too.',
  ],
});
