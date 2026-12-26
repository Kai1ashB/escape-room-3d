// Vital Signs's intro: a baby on the way, a computer that has locked every door, and you.
import { storyboard } from '../../intro-clip.js';

export const INTRO = storyboard({
  title: { text: 'Vital Signs', sub: 'Juniper Hill General Hospital · a foggy night in May 1961' },
  waiting: { from: { at: [3.4, 2.2, 4.4], look: [-1.6, 1.2, -2] }, to: { at: [1.6, 2.1, 4.6], look: [-1.8, 1.2, -2] } },
  music: { bpm: 126, voice: 'vibes', chords: 'Fmaj7 Dm7 Gm7 C7 Fmaj7 Bb6 Gm7 C7', tune: 'a5 . c6 . a5 f5 . . d5 . f5 . a5 - . . bb5 . a5 . g5 d5 . . e5 . g5 . bb5 - . . a5 . c6 . e6 - c6 . d6 . bb5 . g5 - . . f5 . g5 . bb5 . d6 . c6 - - - . . . .', drums: 'h.hhh.hh' },
  shots: [
    { seconds: 6.3, from: { at: [1.2, 2.2, 9.6], look: [-3, 1.0, -2], fov: 70 }, to: { at: [2.0, 2.2, 4.9], look: [-2.4, 1.1, -2], fov: 66 },
      say: 'A quiet first night shift. Then the fog rolled in, and the lights flickered.' },
    { seconds: 4.8, from: { at: [-0.4, 1.8, 1.4], look: [-1.2, 1.4, -2], fov: 62 }, to: { at: [-0.9, 1.6, 0.5], look: [-1.2, 1.35, -2], fov: 58 },
      say: 'The hospital\'s electronic brain restarted, and locked every door on the floor.' },
    { seconds: 4.8, from: { at: [3.0, 1.8, -3.6], look: [1.0, 1.4, -5.8], fov: 60 }, to: { at: [2.4, 1.7, -3.9], look: [1.0, 1.4, -5.8], fov: 54 },
      say: 'Rosa is in the labor room with Nurse Opal. The baby is coming fast.' },
    { seconds: 4.6, from: { at: [10.2, 1.9, 10.2], look: [12.8, 1.0, 8.6], fov: 58 }, to: { at: [10.7, 1.7, 9.8], look: [12.8, 1.0, 8.6], fov: 52 },
      say: 'Her husband is no use, and the doctor is stuck in the fog.' },
    { seconds: 4.6, from: { at: [1.9, 1.9, -3.4], look: [5, 1.75, -5.5], fov: 62 }, to: { at: [2.8, 1.8, -3.6], look: [5, 1.75, -5.5], fov: 58 },
      say: 'So it\'s up to you: get the delivery room open and ready.' },
    { seconds: 4.9, from: { at: [3.2, 2.0, 0.9], look: [-2.4, 1.2, -1.6], fov: 68 }, to: 'you',
      say: 'No medical know-how needed. The Pocket Guide (B) explains everything.' },
  ],
  first: () => 'Start with the intercom on the desk: Opal has something for you',
  story: [
    'You\'re the volunteers on your first night shift. The hospital\'s electronic brain, the Nightingale 7, has locked every door, the doctor is stuck in the fog, and Rosa Delgado\'s baby is coming fast.',
    'Your goal: do the night round, convince the Nightingale to unlock the doors, and get the delivery room ready in time.',
    'No medical know-how needed: the Pocket Guide (B) explains it all. Talk to Opal on the intercom, and to the patients. They want to help.',
  ],
});
