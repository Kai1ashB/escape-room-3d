// The Sealed Move's intro: the last game for the title, an envelope with nothing in it, and two people
// who've never said a word to each other.
import { storyboard } from '../../intro-clip.js';

const white = (you) => (you?.position?.[2] ?? 1) > 0; // White's second starts on the south side
export const INTRO = storyboard({
  title: { text: 'The Sealed Move', sub: 'Grand Hotel Zwischenzug · October 17, 1965, 8:55 a.m.' },
  waiting: { from: { at: [4.6, 2.9, 10.0], look: [-2.2, 1.0, -3] }, to: { at: [6.2, 3.1, 7.6], look: [-2.4, 1.0, -2.4] } },
  music: { bpm: 88, voice: 'piano', chords: 'Gm Eb Cm D Gm Bb Cm D7', tune: 'd5 - - bb4 g4 - a4 bb4 g4 - - . eb5 - d5 c5 eb5 - - c5 g4 - c5 - d5 - c5 a4 f#4 - . . d5 - - g5 f5 - eb5 d5 bb4 - - . f5 - d5 - eb5 - - d5 c5 - g4 - a4 - f#4 - d4 - . .', drums: 'h...h...' },
  shots: [
    { seconds: 6.3, from: { at: [6.4, 4.6, 8.6], look: [-2, 0.8, -1], fov: 68 }, to: { at: [3.4, 3.2, 9.4], look: [-1.4, 1.0, -2], fov: 64 },
      say: 'Twenty-three games, dead level. The last one stopped last night, halfway through.' },
    { seconds: 5, from: { at: [-13.9, 1.85, 1.9], look: [-13.05, 1.66, 0], fov: 52 }, to: { at: [-13.5, 1.8, 1.3], look: [-13.0, 1.66, 0], fov: 44 },
      say: 'The next move was sealed in an envelope. This morning the sheet inside is blank.' },
    { seconds: 4.4, from: { at: [5.6, 2.2, 1.6], look: [9.2, 2.3, 3.0], fov: 60 }, to: { at: [6.2, 2.3, 2.2], look: [9.2, 2.35, 3.1], fov: 54 },
      say: 'At ten the audience comes in. No move by then, no match.' },
    { seconds: 4.8, from: { at: [0, 3.4, 5.4], look: [0, 2.4, -6.5], fov: 64 }, to: { at: [0, 3.0, 2.8], look: [0, 2.3, -6.5], fov: 62 },
      say: 'Chess split in two in 1931, and the two sides haven\'t spoken since.' },
    { seconds: 4.4, from: { at: [-5.0, 3.2, 5.6], look: [0.8, 0.9, 0.2], fov: 62 }, to: { at: [-4.2, 2.9, 4.8], look: [1.2, 0.9, 0], fov: 58 },
      say: 'You\'re the two seconds, one from each. Find the missing move.' },
    { seconds: 5.1, from: (you) => (white(you) ? { at: [-2.4, 2.6, 9.6], look: [2, 1.2, 0], fov: 68 } : { at: [2.4, 2.6, -9.6], look: [-2, 1.2, 0], fov: 68 }), to: 'you',
      say: (you) => (white(you) ? 'You\'re White\'s second, across from Black\'s. You may only touch the white pieces.' : 'You\'re Black\'s second, across from White\'s. You may only touch the black pieces.') },
  ],
  first: (you) => `Read the notice next to the board, and say hello across it: the other second has the ${white(you) ? 'black' : 'white'} pieces`,
  story: [
    'The last game for the chess title is on hold, and the sealed move that should start it again is a blank sheet of paper. You\'re the two seconds, the players\' right hands: one of you is White\'s, the other is Black\'s.',
    'Your goal: find out what the next move was meant to be before the audience comes in at ten.',
    'There are exactly two of you, each with your own half of the hall. White\'s second only touches white pieces, Black\'s only black ones, and you even write moves down differently. Anything chess you need to know is explained.',
  ],
});
