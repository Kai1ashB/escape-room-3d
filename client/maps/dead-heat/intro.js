// Dead Heat's intro: the hottest night of the year, a columnist out cold, and a report to type.
import { storyboard } from '../../intro-clip.js';

export const INTRO = storyboard({
  title: { text: 'Dead Heat', sub: 'Hotel Corvina, Bay City · August 1951, 2:50 a.m.' },
  waiting: { from: { at: [-5.4, 1.75, 13.1], look: [3.5, 1.2, 5.5] }, to: { at: [-4, 1.75, 13.2], look: [3.8, 1.2, 5.6] } },
  music: { bpm: 92, voice: 'horn', chords: 'Dm6 Dm6 Gm6 A7 Dm6 Bb7 A7 Dm6', tune: 'a4 - - f4 - d4 . . . . f4 g#4 a4 - . . bb4 - - g4 - d4 . . c#5 - a4 - g4 - e4 . d5 - - a4 - f4 . . ab4 - f4 - d4 - bb4 - a4 - - g4 - e4 c#4 - d4 - - - - - . .', drums: 'h.shh.sh' },
  shots: [
    { seconds: 6.3, from: { at: [-6.2, 2.7, 13.2], look: [2.6, 1.2, 6.5], fov: 70 }, to: { at: [-3.6, 2.0, 12.6], look: [3.2, 1.2, 7], fov: 64 },
      say: 'The hottest night anybody can remember, and not a soul in this hotel is asleep.' },
    { seconds: 4.8, from: { at: [0, 1.7, 2.6], look: [0, 1.4, -14], fov: 62 }, to: { at: [0, 1.6, -3.2], look: [0.5, 1.4, -14], fov: 62 },
      say: 'In Room 104, gossip columnist Lyle Whitaker was knocked out cold.' },
    { seconds: 4.8, from: { at: [2.4, 1.9, -5.8], look: [6.4, 0.5, -9.6], fov: 66 }, to: { at: [3.2, 1.75, -6.4], look: [6.4, 0.5, -9.4], fov: 60 },
      say: 'He\'ll be fine. He just doesn\'t remember a thing after half past twelve.' },
    { seconds: 4.4, from: { at: [-3.2, 1.9, 10.4], look: [-6.6, 1.1, 8.4], fov: 60 }, to: { at: [-3.9, 1.7, 9.9], look: [-6.6, 1.1, 8.4], fov: 54 },
      say: 'Five suspects, all in the bar, until the ice runs out.' },
    { seconds: 4.8, from: { at: [9.6, 1.8, 8.6], look: [11.4, 0.95, 6.9], fov: 58 }, to: { at: [10.1, 1.6, 7.9], look: [11.4, 0.95, 6.9], fov: 52 },
      say: 'Type the lieutenant a report: who did it, with what, and when.' },
    { seconds: 4.9, from: { at: [3.8, 1.9, 12.9], look: [-1, 1.2, 8], fov: 66 }, to: 'you',
      say: 'Every one of you holds different statements. Press B, and compare notes.' },
  ],
  first: () => 'Start with your notebook (B): your statements are in it, and only you have them',
  story: [
    'Gossip columnist Lyle Whitaker was knocked out in Room 104 of the Hotel Corvina. He\'ll be fine, but he remembers nothing. You\'re the detectives, and Lieutenant Ruiz can\'t hold the five suspects for long.',
    'Your goal: work out who did it, with what and when, and type it up on the typewriter in the house detective\'s office before the ice in the bar runs out.',
    'Each of you holds different witness statements (B). Read them to each other. Then dust for prints, develop his film, and check who\'s telling the truth.',
  ],
});
