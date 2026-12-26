// Player Two's intro: closing night at the Pixel Palace, and the game nobody has ever finished.
import { DISKS } from './data.js';
import { storyboard } from '../../intro-clip.js';

export const INTRO = storyboard({
  title: { text: 'Player Two', sub: 'Brightwater, 1989 · closing night' },
  waiting: { from: { at: [3.6, 1.9, 2.9], look: [-3.5, 1.4, -0.8] }, to: { at: [2.2, 1.8, 2.9], look: [-3.8, 1.4, -0.4] } },
  music: { bpm: 132, voice: 'chip', chords: 'Am F C G Am F G E', tune: 'a4 . c5 . e5 . c5 . a4 . c5 . f5 . e5 . g4 . c5 . e5 . g5 . d5 . b4 . g4 . b4 . a4 . c5 . e5 . a5 . f5 . e5 . c5 . a4 . b4 . d5 . g5 . d5 . e5 - g#4 - b4 - e5 -', drums: 'k.h.s.h.' },
  shots: [
    { seconds: 6.4, from: { at: [3.9, 2.3, 3.0], look: [-3, 1.0, -1.6], fov: 74 }, to: { at: [1.6, 1.9, 2.6], look: [-3.2, 1.2, -1.2], fov: 68 },
      say: 'The Pixel Palace closes for good tonight. You stayed behind to say goodbye.' },
    { seconds: 4.8, from: { at: [0.9, 4.9, 1.6], look: [-0.4, 5.0, -3.2], fov: 62 }, to: { at: [-0.1, 5.0, 0.2], look: [-0.5, 5.1, -3.2], fov: 58 },
      say: 'Then MAXINE, the computer that runs the building, locked every door.' },
    { seconds: 5, from: { at: [-0.9, 1.5, 1.3], look: [-4, 1.2, 0.05], fov: 60 }, to: { at: [-1.7, 1.45, 0.6], look: [-4, 1.25, 0.0], fov: 56 },
      say: 'She wants somebody to play STARFALL\'s secret last level. Nobody ever has.' },
    { seconds: 4.8, from: { at: [1.4, 1.5, 0.4], look: [2.4, 0.9, -3.6], fov: 62 }, to: { at: [0.2, 1.4, 0.2], look: [1.2, 0.9, -3.6], fov: 62 },
      say: 'It\'s on four floppy disks, hidden around the building.', chips: DISKS.map((d) => ({ text: `${d.symbol} ${d.name}`, color: d.color })) },
    { seconds: 4, from: { at: [-2.9, 1.7, 1.5], look: [-4, 1.0, 0], fov: 56 }, to: { at: [-2.7, 1.5, 0.3], look: [-4, 1.1, 0], fov: 50 },
      say: 'Find them, play it together, and you can go home.' },
    { seconds: 5, from: (you) => (you?.side === 'lab' ? { at: [3.4, 5.4, 2.8], look: [-1.6, 4.7, -2.6], fov: 68 } : { at: [3.6, 1.7, 1.6], look: [-3, 1.2, -1], fov: 68 }), to: 'you',
      say: (you) => (you?.side === 'lab'
        ? 'You\'re in the lab upstairs, others in the arcade. Each floor has half the clues.'
        : 'You\'re in the arcade, others in the lab. Each floor has half the clues.') },
  ],
  first: (you) => (you?.side === 'lab' ? "Start with MAXINE's big screen, and tell the arcade what you see" : 'Start with the letter taped to STARFALL, the cabinet by the west wall'),
  story: [
    'The Pixel Palace closes tonight, and MAXINE, the computer that runs the building, has locked you in. Oz Vance built her, and STARFALL too, the two-player game by the window.',
    'Your goal: find the four floppy disks of STARFALL\'s secret last level (ship, music, lives, stars), load them, and play it together, one stick each.',
    'Some of you start in the arcade and some in the lab upstairs. Talk all the time: each floor has half of every puzzle.',
  ],
});
