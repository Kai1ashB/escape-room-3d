// Hollow Pine's intro: a dark beacon, a coach on its way up, and three snowed-in buildings.
import { storyboard } from '../../intro-clip.js';

export const INTRO = storyboard({
  title: { text: 'Hollow Pine', sub: 'Widow\'s Pass, a snowy night in 1887' },
  waiting: { from: { at: [-3.4, 1.9, 2.6], look: [1.0, 2.9, -5.5] }, to: { at: [-2.2, 1.9, 2.9], look: [1.2, 2.9, -5.5] } },
  music: { bpm: 76, voice: 'strings', chords: 'Dm Bb F C Dm Gm A Dm', tune: 'd4 - - - f4 - a4 - bb4 - - a4 - - f4 - a4 - - - c5 - a4 - g4 - - - - - . . d5 - - - c5 - a4 - bb4 - - a4 - - g4 - e4 - - - a4 - c#5 - d5 - - - - - . .' },
  shots: [
    { seconds: 6.3, from: { at: [3.8, 5.6, 3.6], look: [-0.6, 2.4, -5], fov: 66 }, to: { at: [-2.6, 2.4, 3.2], look: [0.8, 3.0, -5.5], fov: 64 },
      say: 'For thirty years, the lamp in this tower showed the coaches the way over the pass.' },
    { seconds: 4.2, from: { at: [0.9, 1.7, -1.4], look: [0, 1.4, -4], fov: 58 }, to: { at: [0.3, 1.6, -2.0], look: [0, 1.3, -4], fov: 52 },
      say: 'Now it\'s dark, behind three padlocks with three different keys.' },
    { seconds: 4.8, from: { at: [9.0, 1.7, 1.2], look: [10.6, 1.1, -0.6], fov: 58 }, to: { at: [9.6, 1.5, 0.5], look: [10.6, 1.05, -0.6], fov: 52 },
      say: 'And the last coach of the year is climbing up through the storm.' },
    { seconds: 4.6, from: { at: [0.8, 1.8, 7.0], look: [0, 1.8, 9.9], fov: 60 }, to: { at: [0.2, 1.8, 7.7], look: [-0.1, 1.85, 9.9], fov: 54 },
      say: 'Without the light, it will miss the turn at the fork.' },
    { seconds: 4.4, from: { at: [1.4, 5.3, -6.2], look: [-0.2, 3.7, -8.6], fov: 62 }, to: { at: [0.9, 5.1, -6.5], look: [-0.1, 3.7, -8.6], fov: 56 },
      say: 'Find the three keys and light the beacon before the coach gets there.' },
    { seconds: 5.7, from: (you) => ({ smithy: { at: [-10.2, 2.2, 3.4], look: [-7, 1.1, -2.6] }, office: { at: [10.3, 2.2, 3.4], look: [7.4, 1.1, -3] } })[you?.side] ?? { at: [-4, 2.2, 9.3], look: [2.6, 1.2, 5.6] }, to: 'you',
      say: (you) => `You're in the ${({ smithy: 'Smithy', office: 'Telegraph Office' })[you?.side] ?? 'Trading Post'}. Every door needs clues from the other two buildings.` },
  ],
  first: (you) => `Start with Agnes's note on the wall, then look at the lock on ${({ smithy: 'the Smithy', office: 'the Office' })[you?.side] ?? 'the Post'}'s door and tell the others what it wants`,
  story: [
    'Agnes Thorne kept the beacon at Hollow Pine, so that coaches could find the turning in the dark. She put three padlocks on the tower and gave one key each to herself and her two quarreling brothers.',
    'Your goal: get out of the three snowed-in buildings, find the three keys (iron, brass and silver), and light the beacon before the last coach reaches the fork.',
    'You start in three groups: the Trading Post, the Smithy and the Telegraph Office. No door opens without clues from the other two buildings, so keep talking.',
  ],
});
