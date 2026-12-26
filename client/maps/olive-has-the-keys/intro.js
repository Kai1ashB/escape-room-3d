// Olive Has the Keys' intro: an aquarium at night, an empty tank, and a pizza getting cold.
import { storyboard } from '../../intro-clip.js';

export const INTRO = storyboard({
  title: { text: 'Olive Has the Keys', sub: 'Harbor Street Aquarium · a rainy night in November 2011' },
  waiting: { from: { at: [-3.4, 1.9, 7.6], look: [1.5, 2.2, -4] }, to: { at: [3, 1.9, 7.6], look: [-1.5, 2.2, -4] } },
  music: { bpm: 88, voice: 'bell', chords: 'D A Bm G D A G A', tune: 'f#4 . a4 d5 - . c#5 . e5 - c#5 . b4 . d5 - . f#5 . d5 b4 - . g4 b4 . d5 . a4 - . .' },
  exposure: 1.15,
  shots: [
    { seconds: 6, from: { at: [5.5, 3.6, 7.4], look: [0, 2.4, 0], fov: 62 }, to: { at: [-1.5, 2.6, 7.2], look: [0, 2.4, 0], fov: 58 }, say: 'At night the aquarium belongs to the ones who live there.' },
    { seconds: 4.8, from: { at: [-3.2, 1.9, -22.6], look: [-8, 1.9, -24.2], fov: 58 }, to: { at: [-4.8, 1.8, -23.4], look: [-8, 1.9, -24.2], fov: 52 }, say: 'Olive the octopus has her own tank. Tonight it\'s empty.' },
    { seconds: 4.8, from: { at: [3.4, 1.9, 4.2], look: [5.7, 1.3, 7.4], fov: 50 }, to: { at: [4.1, 1.8, 4.8], look: [5.7, 1.35, 7.4], fov: 44 }, say: '“She took my keys. She does that when she\'s bored.”', who: 'Gil, the night guard' },
    { seconds: 4.4, from: { at: [1.2, 1.7, 5.4], look: [0.2, 1.4, 12], fov: 56 }, to: { at: [0.4, 1.6, 6.8], look: [0.1, 1.35, 12], fov: 50 }, say: 'The doors are locked, and the pizza is outside.' },
    { seconds: 4.6, from: { at: [0, 2.4, 8.2], look: [0, 2.2, -6], fov: 64 }, to: 'you', say: 'Find Olive, make her want to come home, and get the keys.' },
  ],
  first: () => 'Start at Gil\'s ticket desk: the note taped to it is about the night lock',
  story: [
    'The Harbor Street Aquarium closes at eight. You stayed to help Gil, the night guard, with the last bit of cleaning. Now it\'s half past nine, it\'s raining, the pizza is at the door, and nobody can open it: Olive the octopus has slipped out of her tank and taken the keys along.',
    'Your goal: find Olive, get her tank just the way she likes it, and get the keys back.',
    'This is a good one for your first or second escape room. The little floating lights show what you can do next, H asks Gil for a hint, and nobody here is in a hurry except the pizza.',
  ],
});
