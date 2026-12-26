// One Credit Short's intro: the last evening of school, and the surprise that forty-one years owe Leon.
import { storyboard } from '../../intro-clip.js';

export const INTRO = storyboard({
  title: { text: 'One Credit Short', sub: 'Tamarack High School · Friday, June 8, 2012, 7:40 p.m.' },
  waiting: { from: { at: [-9, 2.35, 7.4], look: [-9, 1.25, -6] }, to: { at: [-9, 2.35, 5.6], look: [-9, 1.3, -6] } },
  music: { bpm: 100, voice: 'reed', chords: 'C G Am F C G F G', tune: 'e5 . e5 d5 c5 . e5 . d5 . g4 . b4 - . . c5 . c5 b4 a4 . c5 . f5 - e5 . c5 - . . g5 . g5 e5 c5 . e5 . g5 . d5 . b4 - . . a4 . c5 . f5 . a5 . g5 - d5 - g4 - . .', drums: 'k.h.s.hh' },
  shots: [
    { seconds: 6.3, from: { at: [-9, 5.6, 9.4], look: [-9, 1.2, -5], fov: 66 }, to: { at: [-9, 4.9, 6.8], look: [-9, 1.2, -6], fov: 58 },
      say: 'You graduated today. So did a hundred others, in chairs that Leon set up.' },
    { seconds: 5, from: { at: [14.4, 1.8, 6.4], look: [18, 1.5, 5.8], fov: 54 }, to: { at: [15.3, 1.7, 6.2], look: [18, 1.55, 5.8], fov: 46 },
      say: 'He\'s mopped these halls since 1971, because he was one credit short himself.' },
    { seconds: 4.6, from: { at: [-26.0, 1.9, 0.9], look: [-28.9, 1.6, 0], fov: 56 }, to: { at: [-26.6, 1.8, 0.6], look: [-28.9, 1.6, 0], fov: 50 },
      say: 'Tonight is his last night. You think he should graduate, too.' },
    { seconds: 4.4, from: { at: [-14.2, 1.9, -13.6], look: [-17, 1.1, -17], fov: 58 }, to: { at: [-14.8, 1.7, -14.4], look: [-17, 1.15, -17], fov: 52 },
      say: 'The teachers left you everything it takes, each in their own room.' },
    { seconds: 4.6, from: { at: [-9, 1.7, 0.6], look: [-9, 1.6, -7], fov: 62 }, to: { at: [-9, 1.7, -1.4], look: [-9, 1.7, -7], fov: 58 },
      say: 'Get it all onto that stage. It\'s a surprise, so stay hidden.' },
    { seconds: 5.1, from: { at: [3.4, 2.4, 18.6], look: [-0.6, 1.4, 12.6], fov: 68 }, to: 'you',
      say: 'If he finds you, you get a cookie and a walk to the front door.' },
  ],
  first: () => 'Read the plan in the lobby, and find your own locker',
  story: [
    'Leon Applegate has set up the chairs for forty-one graduations, and never had his own: in 1971 he was one credit short. Tonight is his last night as janitor, and you, the senior class, have one prank left. It\'s a kind one.',
    'Your goal: collect everything a graduation needs, from a cake to a diploma, prove that he could have finished after all, and get it onto the stage in the Quad.',
    'Leon is on his last rounds with a flashlight and a pocketful of cookies. Stay out of his sight, hide in the tall lockers, and use the telephones to keep him busy. If he finds you, you only end up in the lobby.',
  ],
});
