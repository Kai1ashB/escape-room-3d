// Take With Tea's intro: a first day at work, a doctor who is a teapot, and a visitor expected.
import { storyboard } from '../../intro-clip.js';

export const INTRO = storyboard({
  title: { text: 'Take With Tea', sub: 'Number 9, Foxglove Square, London · February 1886' },
  waiting: { from: { at: [2.5, 1.95, 9.0], look: [-0.9, 1.25, 1.2] }, to: { at: [1.2, 1.95, 9.2], look: [-0.9, 1.25, 1.2] } },
  music: { bpm: 126, voice: 'piano', beats: 3, chords: 'G D7 G C G Am D7 G', tune: 'b4 . d5 . g5 - f#5 . a5 . c5 - b4 . d5 . g5 - e5 . g5 . c6 - b5 . g5 . d5 - c5 . e5 . a5 - f#5 . e5 . d5 - g5 - - . . .' },
  shots: [
    { seconds: 6.3, from: { at: [3.6, 2.3, 8.8], look: [-1.5, 1.2, 1], fov: 68 }, to: { at: [1.4, 2.0, 8.8], look: [-0.8, 1.2, 1.5], fov: 64 },
      say: 'It\'s your first day as assistants to the brilliant Dr. Philippa Thistlewood.' },
    { seconds: 5, from: { at: [1.3, 1.6, 7.0], look: [0, 1.0, 5.3], fov: 54 }, to: { at: [0.8, 1.4, 6.5], look: [0, 1.0, 5.3], fov: 46 },
      say: '“On the table, dear. I drank my own potion. Now I\'m a teapot.”', who: 'Dr. Thistlewood' },
    { seconds: 4.8, from: { at: [-0.8, 1.7, 3.4], look: [-2.1, 1.1, 1.7], fov: 56 }, to: { at: [-1.1, 1.55, 3.0], look: [-2.1, 1.15, 1.7], fov: 48 },
      say: 'Crisp, the clockwork butler, only opens the laboratory for people with manners.' },
    { seconds: 4.6, from: { at: [-1.4, 2.4, -9.2], look: [-6, 1.6, -2], fov: 68 }, to: { at: [-2.4, 2.1, -8.4], look: [-6, 1.6, -1.5], fov: 64 },
      say: 'Get in there, learn her recipes, and brew the antidote.' },
    { seconds: 4.4, from: { at: [1.6, 1.8, 7.0], look: [0, 1.6, 10], fov: 58 }, to: { at: [1.0, 1.7, 7.6], look: [0, 1.6, 10], fov: 52 },
      say: 'And Lady Pym of the Society may call at any moment.' },
    { seconds: 4.9, from: { at: [-3.4, 2.2, 8.4], look: [0, 1.0, 4], fov: 68 }, to: 'you',
      say: 'If she does, this has to look like a parlor. Just a parlor.' },
  ],
  first: () => 'Say hello to the teapot, then help Crisp with his tray',
  story: [
    'Dr. Thistlewood brews things nobody believes in. Last night she tried one herself, and now she\'s a teapot: well, warm, and talking. You\'re her new assistants, and it\'s your first day.',
    'Your goal: get into the laboratory, find out what she drank, brew the antidote, and turn her back before the tea goes cold.',
    'Potions do things to whoever drinks them, for a little while, and you\'ll need that. Whatever happens, Lady Pym of the Society for Proper Science must never see anything but a parlor.',
  ],
});
